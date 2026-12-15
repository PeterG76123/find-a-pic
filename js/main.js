import { View } from './view.js';
import { ART, drawIcon } from './art.js';
import { officeLevel } from './levels/office.js';
import { sfx, setSound, soundOn, unlockAudio } from './audio.js';

const LEVELS = [officeLevel];
const HINTS = 3, PENALTY = 5;
const $ = (id) => document.getElementById(id);

const store = {
  get(k, d) { try { const v = localStorage.getItem('fap.' + k); return v ? JSON.parse(v) : d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem('fap.' + k, JSON.stringify(v)); } catch { /* ignore */ } },
  del(k) { try { localStorage.removeItem('fap.' + k); } catch { /* ignore */ } },
};

const view = new View($('view'));
let state = 'loading';
let game = null;

// ------------------------------------------------------------------ screens
function show(id) {
  document.querySelectorAll('.screen').forEach((s) => s.classList.toggle('hidden', s.id !== id));
}
function setState(s) {
  state = s;
  $('hud').classList.toggle('hidden', s !== 'play');
  view.inputEnabled = s === 'play';
}

const fmt = (sec) => {
  sec = Math.floor(sec);
  const h = Math.floor(sec / 3600), m = Math.floor(sec / 60) % 60, s = sec % 60;
  return (h ? h + ':' + String(m).padStart(2, '0') : m) + ':' + String(s).padStart(2, '0');
};
const starsFor = (sec) => (sec <= 15 * 60 ? 3 : sec <= 25 * 60 ? 2 : 1);

function toast(text, ms = 1600) {
  const t = $('toast');
  t.textContent = text;
  t.classList.add('show');
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => t.classList.remove('show'), ms);
}

function refreshSoundButtons() {
  const label = 'Sound: ' + (soundOn() ? 'On' : 'Off');
  $('btnSoundTitle').textContent = label;
  $('btnSoundPause').textContent = label;
}

// ------------------------------------------------------------------ title & menus
function buildLogo() {
  const cols = ['#ec5b53', '#f59b3a', '#f8d34a', '#5cbf60', '#3fbab0', '#4f93e0', '#9b6ad6', '#f491b6', '#ec5b53', '#f59b3a'];
  const logo = document.querySelector('.logo');
  logo.innerHTML = '';
  [...'Find-a-Pic'].forEach((ch, i) => {
    const s = document.createElement('span');
    s.textContent = ch; s.style.color = cols[i % cols.length];
    logo.appendChild(s);
  });
}

function goTitle() {
  setState('title');
  view.attract = true;
  view.showFound = false;
  refreshSoundButtons();
  show('s-title');
}

function buildLevelList() {
  const list = $('levelList');
  list.innerHTML = '';
  for (const lv of LEVELS) {
    const save = store.get('save.' + lv.id, null);
    const best = store.get('best.' + lv.id, null);
    const card = document.createElement('div');
    card.className = 'level-card';
    const thumb = document.createElement('canvas');
    thumb.width = 560; thumb.height = Math.round(560 * view.cache.height / view.cache.width);
    thumb.getContext('2d').drawImage(view.cache, 0, 0, thumb.width, thumb.height);
    card.appendChild(thumb);
    if (best) {
      const b = document.createElement('div');
      b.className = 'best';
      b.textContent = '★'.repeat(best.stars) + ' ' + fmt(best.time);
      card.appendChild(b);
    }
    const info = document.createElement('div');
    info.className = 'info';
    const total = lv.targets.length * lv.perType;
    info.innerHTML = `<h3>${lv.name}</h3><p>${lv.blurb} Find ${total} hidden objects.</p>`;
    const row = document.createElement('div');
    row.className = 'row';
    if (save) {
      const n = save.found.length;
      row.append(mkBtn(`Continue (${n}/${total})`, 'go', () => startGame(lv, save)));
      row.append(mkBtn('New game', 'ghost', () => startGame(lv, null)));
    } else {
      row.append(mkBtn('Play', 'go', () => startGame(lv, null)));
    }
    info.appendChild(row);
    card.appendChild(info);
    list.appendChild(card);
  }
  const more = document.createElement('div');
  more.className = 'level-card locked';
  more.textContent = 'More pictures coming soon…';
  list.appendChild(more);
}

function mkBtn(label, cls, fn) {
  const b = document.createElement('button');
  b.className = 'btn ' + cls;
  b.textContent = label;
  b.addEventListener('click', () => { sfx.click(); fn(); });
  return b;
}

// ------------------------------------------------------------------ game
function startGame(level, save) {
  show('s-loading');
  setState('loading');
  setTimeout(() => {
    const seed = save ? save.seed : (Math.random() * 1e9) >>> 0;
    const scene = level.build(seed);
    view.attract = false;
    view.setScene(scene);
    view.showFound = true;
    const counts = Object.fromEntries(level.targets.map((t) => [t, 0]));
    game = {
      level, seed, scene, counts,
      found: 0, total: scene.targets.length,
      elapsed: save ? save.elapsed : 0,
      mistakes: save ? save.mistakes : 0,
      hintsLeft: save ? save.hintsLeft : HINTS,
      lastSave: 0,
    };
    if (save) for (const id of save.found) {
      const t = scene.targets[id];
      if (t && !t.found) { t.found = true; game.found++; counts[t.type]++; }
    }
    buildHud();
    buildIntro(!!save);
    show('s-intro');
    setState('intro');
  }, 40);
}

function buildIntro(resuming) {
  const lv = game.level;
  $('introTitle').textContent = lv.name;
  $('introSub').textContent = resuming ? `You've found ${game.found} of ${game.total}. Keep going!` : `Find ${lv.perType} of each:`;
  $('btnStart').textContent = resuming ? 'Continue' : 'Start';
  const box = $('introTargets');
  box.innerHTML = '';
  for (const t of lv.targets) {
    const d = document.createElement('div');
    const cv = document.createElement('canvas');
    cv.width = 140; cv.height = 140;
    drawIcon(cv, t);
    d.appendChild(cv);
    d.append(ART[t].label);
    box.appendChild(d);
  }
}

function buildHud() {
  const chips = $('chips');
  chips.innerHTML = '';
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  for (const t of game.level.targets) {
    const chip = document.createElement('div');
    chip.className = 'chip';
    chip.id = 'chip-' + t;
    chip.title = ART[t].label;
    const cv = document.createElement('canvas');
    cv.width = 54 * dpr; cv.height = 40 * dpr;
    drawIcon(cv, t);
    const n = document.createElement('div');
    n.className = 'n';
    chip.append(cv, n);
    chips.appendChild(chip);
  }
  $('totalMax').textContent = game.total;
  updateHud();
}

function updateHud() {
  for (const t of game.level.targets) {
    const chip = $('chip-' + t);
    chip.querySelector('.n').textContent = `${game.counts[t]}/${game.level.perType}`;
    chip.classList.toggle('done', game.counts[t] >= game.level.perType);
  }
  $('total').textContent = game.found;
  $('hintCount').textContent = game.hintsLeft;
  $('btnHint').classList.toggle('empty', game.hintsLeft <= 0);
  $('timer').textContent = fmt(game.elapsed);
}

function saveGame() {
  if (!game || game.found >= game.total) return;
  store.set('save.' + game.level.id, {
    seed: game.seed,
    found: game.scene.targets.filter((t) => t.found).map((t) => t.id),
    elapsed: game.elapsed, mistakes: game.mistakes, hintsLeft: game.hintsLeft,
  });
}

function hitTest(wx, wy, wantFound) {
  const z = view.z;
  let best = null, bestD = Infinity;
  for (const t of game.scene.targets) {
    if (t.found !== wantFound) continue;
    const a = t.art, dx = wx - t.x, dy = wy - t.y;
    const cs = Math.cos(-t.rot), sn = Math.sin(-t.rot);
    const lx = (dx * cs - dy * sn) / t.s, ly = (dx * sn + dy * cs) / t.s;
    // Generous when zoomed in, but tight when zoomed out so you can't find things by tapping blindly.
    const tol = Math.min(12 / z, 4) / t.s;
    const ex = Math.max(Math.abs(lx) - a.w / 2, 0);
    const ey = Math.max(ly, -a.h - ly, 0);
    const d = Math.hypot(ex, ey);
    if (d <= tol && d < bestD) { best = t; bestD = d; }
  }
  return best;
}

view.onTap = (wx, wy, sx, sy) => {
  if (state !== 'play') return;
  const t = hitTest(wx, wy, false);
  if (t) {
    t.found = true;
    game.found++;
    game.counts[t.type]++;
    view.addPop(t);
    if (view.hint && view.hint.t === t) view.hint = null;
    const chip = $('chip-' + t.type);
    chip.classList.remove('bump'); void chip.offsetWidth; chip.classList.add('bump');
    updateHud();
    if (game.found >= game.total) { sfx.win(); finish(); return; }
    if (game.counts[t.type] === game.level.perType) { sfx.set(); toast(`All ${ART[t.type].label.toLowerCase()} found!`); }
    else sfx.found();
    saveGame();
    return;
  }
  if (hitTest(wx, wy, true)) return; // tapped something already found: no penalty
  game.mistakes++;
  game.elapsed += PENALTY;
  view.addMiss(sx, sy, `+${PENALTY}s`);
  sfx.miss();
  updateHud();
};

function useHint() {
  if (state !== 'play' || !game || game.hintsLeft <= 0) return;
  const left = game.scene.targets.filter((t) => !t.found);
  if (!left.length) return;
  let best = left[0], bd = Infinity;
  for (const t of left) {
    const d = Math.hypot(t.x - view.cx, t.y - view.cy);
    if (d < bd) { bd = d; best = t; }
  }
  game.hintsLeft--;
  const size = Math.max(best.box[2] - best.box[0], best.box[3] - best.box[1]);
  const zt = Math.max(Math.min(view.z, 160 / size), 70 / size);
  view.flyTo((best.box[0] + best.box[2]) / 2, (best.box[1] + best.box[3]) / 2, zt, 900);
  view.setHint(best, 5);
  sfx.hint();
  updateHud();
  saveGame();
}

function finish() {
  setState('done');
  store.del('save.' + game.level.id);
  const time = game.elapsed, stars = starsFor(time);
  const prev = store.get('best.' + game.level.id, null);
  const isBest = !prev || time < prev.time;
  if (isBest) store.set('best.' + game.level.id, { time, stars });
  const best = isBest ? { time, stars } : prev;
  setTimeout(() => {
    $('stars').innerHTML = [1, 2, 3].map((i) => `<span class="${i <= stars ? 'on' : 'off'}">★</span>`).join('');
    $('dTime').textContent = fmt(time);
    $('dMiss').textContent = game.mistakes;
    $('dHints').textContent = HINTS - game.hintsLeft;
    $('dBest').textContent = fmt(best.time);
    $('newBest').classList.toggle('hidden', !(isBest && prev));
    view.zoomFit();
    show('s-done');
  }, 1300);
}

function pause() {
  if (state !== 'play') return;
  setState('pause');
  $('pauseInfo').textContent = `Found ${game.found} of ${game.total} · ${fmt(game.elapsed)}`;
  refreshSoundButtons();
  saveGame();
  show('s-pause');
}

// ------------------------------------------------------------------ wiring
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-act]');
  if (!b) return;
  unlockAudio();
  sfx.click();
  switch (b.dataset.act) {
    case 'play': buildLevelList(); show('s-levels'); break;
    case 'howto': show('s-howto'); break;
    case 'back': show('s-title'); break;
    case 'sound': setSound(!soundOn()); refreshSoundButtons(); break;
    case 'start': setState('play'); show(null); updateHud(); break;
    case 'resume': setState('play'); show(null); break;
    case 'restart': store.del('save.' + game.level.id); startGame(game.level, null); break;
    case 'again': startGame(game.level, null); break;
    case 'menu': saveGame(); goTitle(); break;
  }
});
$('btnPause').addEventListener('click', () => { sfx.click(); pause(); });
$('btnHint').addEventListener('click', () => { unlockAudio(); useHint(); });
$('zIn').addEventListener('click', () => view.zoomBy(1.8));
$('zOut').addEventListener('click', () => view.zoomBy(1 / 1.8));
$('zFit').addEventListener('click', () => view.zoomFit());
$('view').addEventListener('pointerdown', unlockAudio);

addEventListener('keydown', (e) => {
  if (state !== 'play') { if (e.key === 'Escape' && state === 'pause') { setState('play'); show(null); } return; }
  const step = 120 / view.z;
  switch (e.key) {
    case '+': case '=': view.zoomBy(1.6); break;
    case '-': case '_': view.zoomBy(1 / 1.6); break;
    case '0': view.zoomFit(); break;
    case 'ArrowLeft': view.flyTo(view.cx - step, view.cy, view.z, 150); break;
    case 'ArrowRight': view.flyTo(view.cx + step, view.cy, view.z, 150); break;
    case 'ArrowUp': view.flyTo(view.cx, view.cy - step, view.z, 150); break;
    case 'ArrowDown': view.flyTo(view.cx, view.cy + step, view.z, 150); break;
    case 'h': case 'H': useHint(); break;
    case 'Escape': case 'p': case 'P': pause(); break;
  }
});
document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });
document.addEventListener('gesturestart', (e) => e.preventDefault());

// Game clock
let lastTick = performance.now();
function tick(now) {
  requestAnimationFrame(tick);
  const dt = Math.min(1, (now - lastTick) / 1000);
  lastTick = now;
  if (state === 'play' && game && !document.hidden) {
    const before = Math.floor(game.elapsed);
    game.elapsed += dt;
    if (Math.floor(game.elapsed) !== before) $('timer').textContent = fmt(game.elapsed);
    if (now - game.lastSave > 10000) { game.lastSave = now; saveGame(); }
  }
}
requestAnimationFrame(tick);

// ------------------------------------------------------------------ boot
buildLogo();
setTimeout(() => {
  view.setScene(officeLevel.build(20261215));
  goTitle();
}, 30);
