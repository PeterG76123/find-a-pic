import { View } from './view.js';
import { TARGET_INFO } from './kit.js';
import { modelIcon } from './world.js';
import { officeLevel } from './levels/office.js';
import { xmasLevel } from './levels/xmas.js';
import { shopLevel } from './levels/shop.js';
import { schoolLevel } from './levels/school.js';
import { hospitalLevel } from './levels/hospital.js';
import { apartmentsLevel } from './levels/apartments.js';
import { sfx, setSound, soundOn, unlockAudio } from './audio.js';
import { ZOOM_STAGES, ZOOM_COMING, ALL_STAGES } from './zoom.js';
import { LAYOUT_URLS, LAYOUT_TOTALS } from './layouts-index.js';
import { replayLayout } from './layout.js';
import { getEdited } from './editstore.js';
import { initEditor, showEditorMenu } from './editor.js';

const LEVELS = [xmasLevel, officeLevel, shopLevel, schoolLevel, hospitalLevel, apartmentsLevel];
const HINTS = 3, PENALTY = 5, AD_HINTS = 3, AD_SECONDS = 5;
const $ = (id) => document.getElementById(id);

const store = {
  get(k, d) { try { const v = localStorage.getItem('fap.' + k); return v ? JSON.parse(v) : d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem('fap.' + k, JSON.stringify(v)); } catch { /* ignore */ } },
  del(k) { try { localStorage.removeItem('fap.' + k); } catch { /* ignore */ } },
};

// Saved games outlive changes to the picture: a save from an older version of a level keeps
// its time, hints and how many of each object were found; those objects are then marked
// found again in the new picture. Saves and best times from old level ids are moved over.
function loadSave(lv) {
  for (const old of lv.oldIds || []) {
    const os = store.get('save.' + old, null);
    if (os && !store.get('save.' + lv.id, null)) {
      // old saves only list object numbers: objects were numbered round-robin by type
      os.byType = {};
      for (const id of os.found) { const t = lv.targets[id % lv.targets.length]; os.byType[t] = (os.byType[t] || 0) + 1; }
      os.v = 0;
      store.set('save.' + lv.id, os);
    }
    store.del('save.' + old);
    const ob = store.get('best.' + old, null), nb = store.get('best.' + lv.id, null);
    if (ob && (!nb || ob.time < nb.time)) store.set('best.' + lv.id, ob);
    store.del('best.' + old);
  }
  return store.get('save.' + lv.id, null);
}

let view;
try {
  view = new View($('view'), $('fx'));
} catch (e) {
  document.querySelector('#s-loading .loader').textContent = 'Sorry, this game needs WebGL, which this browser has turned off.';
  throw e;
}
let current = null; // the level scene currently built

// Icons are rendered from the same 3D models as the objects in the picture.
const iconCache = new Map();
function icon(type, w, h, seed = 7, rot = TARGET_INFO[type].icon.rot) {
  const key = `${type}:${w}x${h}:${seed}:${rot}`;
  if (!iconCache.has(key)) iconCache.set(key, modelIcon(view.gl, type, rot, w, h, seed));
  const src = iconCache.get(key), cv = document.createElement('canvas');
  cv.width = w; cv.height = h;
  cv.getContext('2d').drawImage(src, 0, 0);
  return cv;
}
// In the Zoom journey, the stage just left stays built (hidden), so going back is quick.
let spare = null; // { i, scene }
function dropSpare() { if (spare) { spare.scene.world.dispose(); spare = null; } }
function setScene(scene) {
  if (current && current !== scene) current.world.dispose();
  if (spare && spare.scene === scene) spare = null;
  current = scene;
  view.setScene(scene);
}
let state = 'loading';
let game = null;
// The Zoom journey in progress (null for the ordinary pictures). Every stage is built from
// its seed. cur: the stage being played; open: the deepest stage unlocked (finding 3 sets
// of a stage opens the next one, and the player can zoom in and out between all the open
// ones). states[i]: each stage's progress, like a saved game; results[i]: finished stages.
// Hints are shared by the whole journey.
let journey = null;
const ZFMT = 3, OPEN_AT = 3;
let travelling = false;
const ZSAVE = 'zoom.save';
const stageName = (i, seed = journey?.seed) => (ZOOM_STAGES[i].title && seed != null ? ZOOM_STAGES[i].title(seed) : ZOOM_STAGES[i].name);

// ------------------------------------------------------------------ screens
function show(id) {
  document.querySelectorAll('.screen').forEach((s) => s.classList.toggle('hidden', s.id !== id));
}
// Keeps the picture clear of the HUD: its top buttons and the counter bar.
function updateInsets() {
  if (state === 'editor') { view.setInsets(60, 86); return; }
  if (state !== 'play') { view.setInsets(0, 0); return; }
  const top = $('btnPause').getBoundingClientRect().bottom + 6;
  const bar = $('chips').getBoundingClientRect();
  view.setInsets(top, Math.max(0, view.sh - bar.top + 6));
}
addEventListener('resize', () => setTimeout(updateInsets, 50));

function setState(s) {
  state = s;
  setTimeout(updateInsets, 0);
  if (s !== 'play') document.getElementById('peek')?.classList.add('hidden');
  $('hud').classList.toggle('hidden', s !== 'play');
  view.inputEnabled = s === 'play';
}

const fmt = (sec) => {
  sec = Math.floor(sec);
  const h = Math.floor(sec / 3600), m = Math.floor(sec / 60) % 60, s = sec % 60;
  return (h ? h + ':' + String(m).padStart(2, '0') : m) + ':' + String(s).padStart(2, '0');
};
const starsFor = (sec, lv) => { const [s3, s2] = lv.stars || [15 * 60, 25 * 60]; return sec <= s3 ? 3 : sec <= s2 ? 2 : 1; };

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
  $('btnEditor').classList.toggle('hidden', !editorOn());
  view.attract = true;
  refreshSoundButtons();
  show('s-title');
}

// Menu picture of each level. Making one means building that level (about a second), so
// they are kept on the device, per level version.
function levelThumb(lv) {
  if (lv.thumb) return lv.thumb;
  const key = `thumb.${lv.id}.${lv.version}`;
  const url = store.get(key, null);
  const img = document.createElement('canvas');
  img.width = 560; img.height = 312;
  if (url) {
    const im = new Image();
    im.onload = () => img.getContext('2d').drawImage(im, 0, 0, img.width, img.height);
    im.src = url;
  } else {
    const prev = current;
    if (!current || current.level !== lv) setScene(buildLevel(lv, 20261216));
    const shot = view.thumbnail(560, Math.round(560 * current.H / current.W));
    img.height = shot.height;
    img.getContext('2d').drawImage(shot, 0, 0);
    try { store.set(key, img.toDataURL('image/jpeg', 0.82)); } catch { /* full */ }
    void prev;
  }
  lv.thumb = img;
  return img;
}
// Every level has a fixed layout (the same picture for every player, made in the level
// editor); a level without one is generated from its seed.
const layouts = new Map();
const JOURNEY_SEED = 17; // the zoom stages' layouts were made from this seed
export const editorOn = () => store.get('editor', false);
// Nothing here may wait for ever: a slow connection or a stuck storage request falls back
// (to the copy saved for offline play, or to building the picture from its code).
const withTimeout = (p, ms, fallback = null) => Promise.race([p, new Promise((r) => setTimeout(() => r(fallback), ms))]);
const editedCopies = new WeakSet();
async function ensureLayout(lv, publishedOnly = false) {
  if (!publishedOnly && layouts.has(lv.id)) return layouts.get(lv.id);
  let L = null;
  if (!publishedOnly && editorOn()) { // the editor's own unpublished changes
    L = await withTimeout(getEdited(lv.id).catch(() => null), 4000);
    if (L) editedCopies.add(L);
  }
  if (!L && LAYOUT_URLS[lv.id]) L = await fetchLayout(LAYOUT_URLS[lv.id]);
  layouts.set(lv.id, L);
  return L;
}
async function fetchLayout(url) {
  const ac = typeof AbortController === 'function' ? new AbortController() : null;
  const timer = setTimeout(() => ac?.abort(), 15000);
  try {
    const r = await fetch(url, { cache: 'no-cache', signal: ac?.signal });
    if (r.ok) return await r.json();
  } catch { /* offline, or too slow */ } finally { clearTimeout(timer); }
  try { const r = await caches.match(url, { ignoreSearch: true }); if (r) return await r.json(); } catch { /* none saved */ }
  return null;
}
function buildLevel(lv, seed) {
  const L = layouts.get(lv.id);
  const scene = L ? replayLayout(view.gl, L) : lv.build(view.gl, seed);
  scene.level = lv;
  return scene;
}
// buildLevel, but a layout that will not build (a damaged edited copy, say) is not the end:
// the published layout is tried next, then building the picture from its code.
async function buildSafe(lv, seed) {
  try { return buildLevel(lv, seed); } catch (e) { reportError(e, 'build ' + lv.id); }
  if (editedCopies.has(layouts.get(lv.id))) {
    await ensureLayout(lv, true);
    try { return buildLevel(lv, seed); } catch (e) { reportError(e, 'build published ' + lv.id); }
  }
  layouts.set(lv.id, null);
  return buildLevel(lv, seed);
}

// Errors are kept (the last 10) and shown briefly, so a tester can say what went wrong.
function reportError(err, where = '') {
  console.error(where, err);
  const msg = String((err && (err.message || err)) || 'unknown').slice(0, 160);
  const log = store.get('errors', []);
  log.push({ t: new Date().toISOString(), where, msg, stage: journey ? ZOOM_STAGES[journey.cur]?.id : game?.level?.id });
  store.set('errors', log.slice(-10));
  return msg;
}
let lastErrToast = 0;
function errorToast(err, where) {
  const msg = reportError(err, where);
  if (performance.now() - lastErrToast > 8000) { lastErrToast = performance.now(); toast('⚠ Something went wrong: ' + msg, 5000); }
}
addEventListener('error', (e) => { if (e.error || e.message) errorToast(e.error || e.message, 'page'); });
addEventListener('unhandledrejection', (e) => errorToast(e.reason, 'promise'));

function buildLevelList() {
  const list = $('levelList');
  list.innerHTML = '';
  let allStars = 0;
  LEVELS.forEach((lv, i) => {
    const save = loadSave(lv);
    const best = store.get('best.' + lv.id, null);
    if (best) allStars += best.stars;
    const card = document.createElement('div');
    card.className = 'level-card';
    card.appendChild(levelThumb(lv));
    const num = document.createElement('div');
    num.className = 'num'; num.textContent = i + 1;
    card.appendChild(num);
    const info = document.createElement('div');
    info.className = 'info';
    const total = levelTotal(lv), found = save ? Math.min(total, save.found.length) : 0; // (a save from an older picture may hold more)
    const stars = [1, 2, 3].map((k) => `<span class="${best && k <= best.stars ? 'on' : 'off'}">★</span>`).join('');
    info.innerHTML = `<h3>${lv.name}</h3><p>${lv.blurb} ${lv.targets.length} sets, ${total} things to find.</p>`
      + `<div><span class="stars3">${stars}</span>${best ? `<span class="best">Best ${fmt(best.time)}</span>` : ''}</div>`;
    if (save) {
      info.insertAdjacentHTML('beforeend', `<div class="prog"><div style="width:${Math.round(100 * found / total)}%"></div></div>`);
    }
    const row = document.createElement('div');
    row.className = 'row';
    if (save) {
      row.append(mkBtn(`Continue (${found}/${total})`, 'go', () => startGame(lv, save)));
      row.append(mkBtn('New', 'ghost', () => newGame(lv, found, 's-levels')));
    } else {
      row.append(mkBtn('Play', 'go', () => startGame(lv, null)));
    }
    info.appendChild(row);
    card.appendChild(info);
    list.appendChild(card);
  });
  for (const name of COMING.filter((n) => !LEVELS.some((l) => l.name === n))) {
    const more = document.createElement('div');
    more.className = 'level-card locked';
    more.innerHTML = `<div class="soon">🔒</div><div class="info"><h3>${name}</h3><p>Coming soon</p></div>`;
    list.appendChild(more);
  }
  $('levelsSub').textContent = `${allStars} of ${LEVELS.length * 3} stars`;
}
// Pictures on the way (shown locked in the level list).
const COMING = ['Supermarket', 'School', 'Hospital', 'Apartments'];

function mkBtn(label, cls, fn) {
  const b = document.createElement('button');
  b.className = 'btn ' + cls;
  b.textContent = label;
  b.addEventListener('click', () => { sfx.click(); fn(); });
  return b;
}

// Asks before progress is erased. Going back shows the screen the player came from, just as
// they left it.
let wipe = null; // { from, top, at, erase } while asking
const thingsFound = (n) => `the ${n} ${n === 1 ? 'thing' : 'things'} you've found so far`;
function askWipe(from, text, erase) {
  $('wipeText').textContent = text;
  wipe = { from, top: $(from).scrollTop, at: performance.now(), erase };
  show('s-wipe');
}
function keepProgress() { if (wipe) { show(wipe.from); $(wipe.from).scrollTop = wipe.top; } wipe = null; }
function wipeProgress() { const { erase } = wipe; wipe = null; erase(); }

// Starts an ordinary picture again, asking first if anything has been found in it.
function newGame(level, found, from) {
  const erase = () => { store.del('save.' + level.id); startGame(level, null); };
  if (!found) { erase(); return; }
  askWipe(from, `This erases your progress in ${level.name}: ${thingsFound(found)}.`, erase);
}

// ------------------------------------------------------------------ game
// The player is leaving the picture. Anything still flying to its counter must not act on the
// screen they go to, and a picture whose last thing was just tapped counts as finished.
function leaveGame() {
  if (!game || game.left) return;
  if (!journey && game.found >= game.total) recordWin();
  game.left = true;
}

function startGame(level, save, seedIn = null) {
  leaveGame();
  show('s-loading');
  setState('loading');
  $('stageBanner').classList.add('hidden');
  setTimeout(async () => {
    try {
      const seed = seedIn ?? (save ? save.seed : (Math.random() * 1e9) >>> 0);
      await ensureLayout(level);
      dropSpare();
      if (current) { current.world.dispose(); current = null; }
      const scene = await buildSafe(level, seed);
      view.attract = false;
      setScene(scene);
      beginGame(level, seed, scene, save);
    } catch (e) {
      errorToast(e, 'start ' + level.id);
      journey = null; travelling = false;
      goTitle();
    }
  }, 40);
}

// Sets up play on a picture that has been built (and is on screen).
function beginGame(level, seed, scene, save, quiet = false) {
    // taps always belong to the game while playing (the level editor borrows them)
    view.onTap = gameTap; view.onDragStart = view.onDragMove = view.onDragEnd = null; view.sel = null;
    // a picture kept from earlier is reset first (its found objects are marked again below)
    for (const t of scene.targets) if (t.found) { t.found = false; t.mesh.visible = true; }
    const counts = Object.fromEntries(level.targets.map((t) => [t, 0]));
    // how many of each type there are to find (as placed in this picture)
    const need = Object.fromEntries(level.targets.map((t) => [t, scene.targets.filter((o) => o.type === t).length]));
    game = {
      level, seed, scene, counts, need, shown: { ...counts }, shownTotal: 0, lineup: [],
      found: 0, total: scene.targets.length,
      elapsed: save?.elapsed || 0,
      mistakes: save?.mistakes || 0,
      hintsLeft: journey ? journey.hints : save ? save.hintsLeft : HINTS,
      adHints: journey ? journey.adHints : save?.adHints || 0,
      lastSave: 0,
      ended: !!save?.done, // its win has been shown (see presentWin)
    };
    const markFound = (t) => { t.found = true; t.mesh.visible = false; game.found++; counts[t.type]++; game.shown[t.type]++; game.shownTotal++; };
    if (save?.done) {
      for (const t of scene.targets) markFound(t);
    } else if (save && save.v === level.version) {
      for (const id of save.found) { const t = scene.targets[id]; if (t && !t.found) markFound(t); }
    } else if (save?.byType) {
      // the picture changed since this save: mark the same number of each type found
      for (const [type, n] of Object.entries(save.byType)) {
        let left = n;
        for (const t of scene.targets) if (left > 0 && t.type === type && !t.found) { markFound(t); left--; }
      }
    }
    // the sets on the list: the first unfinished ones, in order
    for (let i = 0; i < (level.active || level.targets.length); i++) game.lineup.push(nextSet());
    view.dirty = true;
    buildHud();
    if (journey) { journey.states[journey.cur] = { ...(save || {}), seen: true }; updateDoor(); updateNav(); }
    if (quiet) { show(null); setState('play'); updateHud(); catchUpSoon(); return; }
    buildIntro(!!save && save.found?.length > 0);
    show('s-intro');
    setState('intro');
}

// Next set to put on the list: the first one not finished and not already on it.
function nextSet() {
  return game.level.targets.find((t) => game.shown[t] < game.need[t] && !game.lineup.includes(t)) || null;
}
const onList = (type) => game.lineup.includes(type) && game.counts[type] < game.need[type];

function buildIntro(resuming) {
  const lv = game.level;
  $('introTitle').textContent = journey ? stageName(journey.cur) : lv.name;
  const sets = lv.targets.length;
  if (game.ended) resuming = true;
  $('introSub').textContent = game.ended ? 'You\'ve found everything here. Zoom in or out to visit the other stages.' : resuming ? `You've found ${game.found} of ${game.total}. Keep going!`
    : journey ? `Stage ${journey.cur + 1} of the Zoom journey: ${sets} sets, ${game.total} things in all. Finish ${OPEN_AT} sets to open the next stage.`
      : `Find these first. Finish a set and the next one takes its place: ${sets} sets, ${game.total} things in all.`;
  $('introTargets').classList.toggle('five', game.lineup.length === 5);
  $('btnStart').textContent = resuming ? 'Continue' : 'Start';
  const box = $('introTargets');
  box.innerHTML = '';
  for (const t of game.lineup) {
    if (!t) continue;
    const d = document.createElement('div');
    d.appendChild(icon(t, 140, 140));
    d.append(`${game.need[t]} ${TARGET_INFO[t].label.toLowerCase()}`);
    box.appendChild(d);
  }
  const later = lv.targets.filter((t) => !game.lineup.includes(t) && game.shown[t] < game.need[t]);
  const next = $('introNext');
  next.innerHTML = '';
  if (later.length) {
    next.append('Then: ');
    for (const t of later) { const c = icon(t, 72, 72); c.title = TARGET_INFO[t].label; next.appendChild(c); }
  }
}

function buildHud() {
  const chips = $('chips');
  chips.innerHTML = '';
  chips.classList.toggle('five', game.lineup.length === 5);
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  game.lineup.forEach((t, i) => {
    const chip = document.createElement('div');
    chip.className = 'chip';
    chip.id = 'chip-' + i;
    chip.addEventListener('click', () => { if (chip.dataset.type) { sfx.click(); showPeek(chip.dataset.type); } });
    chips.appendChild(chip);
    setChip(i, t, dpr);
  });
  $('totalMax').textContent = game.total;
  updateHud();
}
// Puts object type t (or nothing) in counter slot i.
function setChip(i, t, dpr = Math.min(window.devicePixelRatio || 1, 2)) {
  const chip = $('chip-' + i);
  chip.innerHTML = '';
  chip.dataset.type = t || '';
  chip.title = t ? TARGET_INFO[t].label : '';
  if (t) chip.appendChild(icon(t, Math.round(76 * dpr), Math.round(60 * dpr)));
  else { const e = document.createElement('div'); e.className = 'empty'; e.textContent = '★'; chip.appendChild(e); }
  const n = document.createElement('div');
  n.className = 'n';
  chip.appendChild(n);
}
const chipOf = (type) => $('chip-' + game.lineup.indexOf(type));

// A big look at one object type, with a few of the colours it comes in.
function showPeek(type) {
  if (state !== 'play') return;
  const dpr = Math.min(window.devicePixelRatio || 1, 2), info = TARGET_INFO[type];
  $('peekTitle').textContent = info.label;
  const big = $('peekBig'); big.innerHTML = '';
  big.appendChild(icon(type, Math.round(240 * dpr), Math.round(240 * dpr)));
  const vars = $('peekVars'); vars.innerHTML = '';
  for (const seed of [11, 23, 42, 57]) vars.appendChild(icon(type, Math.round(70 * dpr), Math.round(70 * dpr), seed, info.icon.rot + (seed % 3 - 1) * 0.6));
  $('peekNote').textContent = `Found ${game.shown[type]} of ${game.need[type]}. They come in different colours and can be turned any way.`;
  $('peek').classList.remove('hidden');
}
function hidePeek() { $('peek').classList.add('hidden'); }
$('peek').addEventListener('click', (e) => { if (e.target.id === 'peek' || e.target.id === 'peekClose') { sfx.click(); hidePeek(); } });

function updateHud() {
  game.lineup.forEach((t, i) => {
    const chip = $('chip-' + i);
    chip.querySelector('.n').textContent = t ? `${game.shown[t]}/${game.need[t]}` : 'Done';
    chip.classList.toggle('done', !t || game.shown[t] >= game.need[t]);
  });
  $('total').textContent = game.shownTotal;
  $('hintCount').textContent = game.hintsLeft > 0 ? game.hintsLeft : '+';
  $('btnHint').classList.toggle('empty', game.hintsLeft <= 0);
  $('timer').textContent = fmt(game.elapsed);
}

function saveGame() {
  if (!game || (game.found >= game.total && !journey)) return;
  if (journey && journey.states[journey.cur]?.done) { journey.hints = game.hintsLeft; journey.adHints = game.adHints; store.set(ZSAVE, journey); return; }
  const found = game.scene.targets.filter((t) => t.found), byType = {};
  for (const t of found) byType[t.type] = (byType[t.type] || 0) + 1;
  if (journey) {
    journey.states[journey.cur] = { v: game.level.version, found: found.map((t) => t.id), byType, elapsed: game.elapsed, mistakes: game.mistakes, seen: true };
    journey.hints = game.hintsLeft; journey.adHints = game.adHints;
    store.set(ZSAVE, journey);
    return;
  }
  store.set('save.' + game.level.id, {
    v: game.level.version, seed: game.seed,
    found: found.map((t) => t.id), byType,
    elapsed: game.elapsed, mistakes: game.mistakes, hintsLeft: game.hintsLeft, adHints: game.adHints,
  });
}

const gameTap = (sx, sy) => {
  if (state !== 'play' || game.win) return; // (nothing counts after the last thing is found)
  const [px, py] = view.toWorld(sx, sy);
  if (px < 0 || py < 0 || px > game.scene.W || py > game.scene.H) return;
  const t = view.pickTarget(sx, sy);
  if (t) {
    // anything to find counts, even from a set that isn't on the list yet: it flies to the
    // total instead of a counter, and that set starts with it already found
    const g = game, listed = onList(t.type);
    t.found = true;
    game.found++;
    game.counts[t.type]++;
    view.addPop(t);
    if (view.hint && view.hint.t === t) view.hint = null;
    // The object lifts out of the picture and flies down into its counter.
    const chip = listed ? chipOf(t.type) : $('totalPill');
    const r = chip.getBoundingClientRect();
    const done = game.found >= game.total;
    const setDone = game.counts[t.type] === game.need[t.type];
    view.flyAway(t, r.left + r.width * (listed ? 0.36 : 0.5), r.top + r.height * (listed ? 0.45 : 0.5), () => {
      if (game !== g || g.left) return; // the player has gone to another screen
      game.shown[t.type]++;
      game.shownTotal++;
      chip.classList.remove('bump'); void chip.offsetWidth; chip.classList.add('bump');
      updateHud();
      if (!listed && !setDone && !done) toast(`${TARGET_INFO[t.type].label}: ${game.shown[t.type]} of ${game.need[t.type]} found early!`, 1500);
      if (setDone && !listed) {
        // a whole set found before it came up: it never needs to come up at all
        view.fireworks(r.left + r.width / 2, r.bottom + 30);
        if (!done) { sfx.set(); toast(`All ${TARGET_INFO[t.type].label.toLowerCase()} found!`, 1500); if (journey) setTimeout(checkUnlock, 1700); }
      } else if (setDone) {
        // celebrate, then the next set takes this one's place (play carries on throughout)
        const cr = chip.getBoundingClientRect();
        view.fireworks(cr.left + cr.width / 2, cr.top);
        if (!done) {
          sfx.set();
          toast(`All ${TARGET_INFO[t.type].label.toLowerCase()} found!`, 1500);
          setTimeout(() => swapSet(t.type), 1300);
          if (journey) setTimeout(checkUnlock, 1700);
        }
      }
      if (done) presentWin();
    });
    sfx.found();
    // the win is kept straight away, in case the game is closed before it has been shown
    if (done) { if (journey) recordStage(); else recordWin(); } else saveGame();
    return;
  }
  game.mistakes++;
  game.elapsed += PENALTY;
  view.addMiss(sx, sy, `+${PENALTY}s`);
  sfx.miss();
  updateHud();
};

view.onTap = gameTap;

function swapSet(type) {
  if (!game) return;
  const i = game.lineup.indexOf(type);
  if (i < 0) return;
  game.lineup[i] = null;
  const nt = nextSet();
  game.lineup[i] = nt;
  setChip(i, nt);
  const chip = $('chip-' + i);
  chip.classList.remove('swap'); void chip.offsetWidth; chip.classList.add('swap');
  updateHud();
  if (nt) { toast(`Next up: ${game.need[nt]} ${TARGET_INFO[nt].label.toLowerCase()}!`, 1800); sfx.hint(); }
}

function useHint() {
  if (state !== 'play' || !game || game.win) return;
  if (game.hintsLeft <= 0) { offerAd(); return; }
  const left = game.scene.targets.filter((t) => !t.found && onList(t.type));
  if (!left.length) return;
  let best = left[0], bd = Infinity;
  for (const t of left) {
    const d = Math.hypot((t.box[0] + t.box[2]) / 2 - view.cx, (t.box[1] + t.box[3]) / 2 - view.cy);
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

// Out of hints: offer an ad for more. The ad itself is only a placeholder for now.
function offerAd() {
  setState('ad');
  $('adAsk').classList.remove('hidden');
  $('adPlay').classList.add('hidden');
  show('s-ad');
}
function playAd() {
  $('adAsk').classList.add('hidden');
  $('adPlay').classList.remove('hidden');
  const t0 = performance.now(), bar = $('adBar'), count = $('adCount');
  const step = () => {
    if (state !== 'ad') return;
    const k = Math.min(1, (performance.now() - t0) / (AD_SECONDS * 1000));
    bar.style.width = (k * 100) + '%';
    count.textContent = Math.max(1, Math.ceil(AD_SECONDS * (1 - k)));
    if (k < 1) { requestAnimationFrame(step); return; }
    game.hintsLeft += AD_HINTS;
    game.adHints = (game.adHints || 0) + AD_HINTS;
    saveGame();
    setState('play');
    show(null);
    updateHud();
    sfx.set();
    toast(`+${AD_HINTS} hints!`);
  };
  requestAnimationFrame(step);
}

// Keeps the time and stars of a finished ordinary picture (once), and clears its save.
function recordWin() {
  if (game.win) return game.win;
  store.del('save.' + game.level.id);
  const time = game.elapsed, stars = starsFor(time, game.level);
  const prev = store.get('best.' + game.level.id, null);
  const isBest = !prev || time < prev.time;
  if (isBest) store.set('best.' + game.level.id, { time, stars });
  game.win = { time, stars, isBest, prev, best: isBest ? { time, stars } : prev };
  return game.win;
}

// Shows the win once the last thing has landed, but only while the player is in the picture:
// if it lands behind the pause screen, the win waits until they resume.
function presentWin() {
  if (!game || game.left || game.ended || state !== 'play' || game.shownTotal < game.total) return;
  game.ended = true;
  sfx.win();
  finish();
}
function resume() { setState('play'); show(null); updateHud(); presentWin(); catchUpSoon(); }

function finish() {
  if (journey) { stageDone(); return; }
  setState('done');
  const g = game, { time, stars, isBest, prev, best } = recordWin();
  setTimeout(() => {
    if (game !== g || g.left) return; // the player went to the menu meanwhile
    $('stars').innerHTML = [1, 2, 3].map((i) => `<span class="${i <= stars ? 'on' : 'off'}">★</span>`).join('');
    $('dTime').textContent = fmt(time);
    $('dMiss').textContent = game.mistakes;
    $('dHints').textContent = HINTS + (game.adHints || 0) - game.hintsLeft;
    $('dBest').textContent = fmt(best.time);
    $('newBest').classList.toggle('hidden', !(isBest && prev));
    view.zoomFit();
    show('s-done');
  }, 1300);
}

function pause() {
  if (state !== 'play') return;
  setState('pause');
  $('pauseInfo').textContent = `${journey ? stageName(journey.cur) + ': ' : ''}Found ${game.found} of ${game.total} · ${fmt(game.elapsed)}`;
  refreshSoundButtons();
  saveGame();
  show('s-pause');
}

// ------------------------------------------------------------------ the Zoom journey
// Stage after stage, each one inside the last: the galaxy, one of its planets, a country of
// it, and on down. Finding 3 sets of a stage opens the next: zoom right into its glowing
// marker to dive in, and zoom out past the whole picture to go back out. Each stage keeps
// its own progress, time and stars.
// A zoom stage's best time, if it was set on the stage as it is now (the stages were made
// much bigger in version 2, so older times don't count).
function zoomBest(st) {
  const b = store.get('best.' + st.id, null);
  return b && (b.v || 1) >= (st.bestFrom ?? st.version) ? b : null;
}
// How many things there are to find in a picture: counted from its layout (the loaded one, or
// the count tools/stamp.mjs wrote), because a few pictures hold less than perType aims for.
function levelTotal(lv) {
  const L = layouts.get(lv.id);
  if (L) return L.targets.filter(Boolean).length;
  // (null: its layout would not load, so the picture is built from its code, which uses perType)
  return (L === null ? null : LAYOUT_TOTALS[lv.id]) ?? lv.targets.reduce((n, t) => n + (typeof lv.perType === 'number' ? lv.perType : lv.perType[t]), 0);
}
const foundIn = (st, i) => (st?.done ? levelTotal(ZOOM_STAGES[i]) : Math.min(levelTotal(ZOOM_STAGES[i]), st?.v === ZOOM_STAGES[i].version ? st.found?.length || 0 : Object.values(st?.byType || {}).reduce((a, b) => a + b, 0)));

// The saved journey, if any. Journeys saved before stages could be travelled freely (one
// stage at a time) are turned into the new kind.
function loadJourney() {
  const s = store.get(ZSAVE, null);
  if (!s) return null;
  const last = ZOOM_STAGES.length - 1;
  s.seed = JOURNEY_SEED; // every journey is the same fixed set of pictures now
  if (s.fmt === ZFMT) {
    s.open = Math.min(s.open, last); s.cur = Math.min(s.cur, s.open);
    s.states = s.states || []; s.results = s.results || [];
    return s;
  }
  if (!ZOOM_STAGES[s.stage]) return null;
  const j = { fmt: ZFMT, seed: s.seed, cur: s.stage, open: s.stage, hints: s.hintsLeft ?? HINTS, adHints: s.adHints || 0, states: [], results: s.results || [] };
  for (let i = 0; i < s.stage; i++) j.states[i] = { done: true, seen: true };
  j.states[s.stage] = { v: s.v, found: s.found || [], byType: s.byType || {}, elapsed: s.elapsed || 0, mistakes: s.mistakes || 0, seen: (s.found || []).length > 0 };
  return j;
}

function buildZoomMenu() {
  const save = loadJourney();
  const list = $('zoomStages');
  list.innerHTML = '';
  ZOOM_STAGES.forEach((st, i) => {
    const best = zoomBest(st);
    const li = document.createElement('li');
    const locked = save ? i > save.open : i > 0;
    li.className = save && save.cur === i ? 'here' : locked ? 'locked' : '';
    const stars = [1, 2, 3].map((k) => `<span class="${best && k <= best.stars ? 'on' : 'off'}">★</span>`).join('');
    const prog = save && !locked && save.states[i] ? ` <span class="zprog">${save.states[i].done ? '✓ done' : `${foundIn(save.states[i], i)}/${levelTotal(st)}`}</span>` : '';
    li.innerHTML = `<b>${locked ? '🔒' : i + 1}</b><div><h3>${st.short}${prog}</h3><p>${st.blurb}</p></div><div class="zs"><span class="stars3">${stars}</span>${best ? `<span class="best">${fmt(best.time)}</span>` : ''}</div>`;
    list.appendChild(li);
  });
  if (ZOOM_COMING.length) {
    const more = document.createElement('li');
    more.className = 'soon';
    more.innerHTML = `<b>…</b><div><h3>Coming next</h3><p>${ZOOM_COMING.join(' → ')}</p></div>`;
    list.appendChild(more);
  }
  const btns = $('zoomBtns');
  btns.innerHTML = '';
  if (save) {
    const st = ZOOM_STAGES[save.cur];
    btns.append(mkBtn(`Continue: ${st.short} (${foundIn(save.states[save.cur], save.cur)}/${levelTotal(st)})`, 'big go', () => startJourney(loadJourney())));
    btns.append(mkBtn('New journey', '', () => newJourney(save, 's-zoom')));
  } else {
    btns.append(mkBtn('Start the journey', 'big go', () => startJourney(null)));
  }
}

// Starting the journey again erases every stage's progress, so the player is asked first
// (unless there is nothing to lose).
function newJourney(j, from) {
  const found = j.states.reduce((n, st, i) => n + foundIn(st, i), 0);
  const erase = () => { store.del(ZSAVE); startJourney(null); };
  if (!found && !j.open) { erase(); return; }
  askWipe(from, j.open
    ? `This erases your whole Zoom Journey: the ${j.open + 1} stages you've opened and everything you've found in them.`
    : `This erases your Zoom Journey: ${thingsFound(found)}.`, erase);
}

function startJourney(save) {
  journey = save || { fmt: ZFMT, seed: JOURNEY_SEED, cur: 0, open: 0, hints: HINTS, adHints: 0, states: [], results: [] };
  store.set(ZSAVE, journey);
  const st = journey.states[journey.cur];
  startGame(ZOOM_STAGES[journey.cur], st || null, journey.seed);
}

const setsDone = () => game.level.targets.filter((t) => game.counts[t] >= game.need[t]).length;
// The glowing way into the next stage, once it is open.
function updateDoor() {
  const nx = ZOOM_STAGES[journey.cur + 1];
  view.setDoor(nx && journey.open > journey.cur && current?.home ? { ...current.home, label: `Zoom in: ${nx.short}` } : null);
}
// The up and down buttons beside the zoom buttons.
function updateNav() {
  const up = journey && journey.cur > 0, down = journey && journey.open > journey.cur;
  $('zUp').classList.toggle('hidden', !up);
  $('zDown').classList.toggle('hidden', !down);
  if (up) $('zUp').title = `Zoom out to ${ZOOM_STAGES[journey.cur - 1].short}`;
  if (down) $('zDown').title = `Zoom into ${ZOOM_STAGES[journey.cur + 1].short}`;
}
// Opens the next stage once this one has 3 sets finished.
function checkUnlock() {
  if (!journey || !game || journey.open > journey.cur || !ZOOM_STAGES[journey.cur + 1]) return;
  if (setsDone() < OPEN_AT && game.found < game.total) return;
  journey.open = journey.cur + 1;
  saveGame();
  updateDoor(); updateNav();
  sfx.win();
  const nx = ZOOM_STAGES[journey.open];
  toast(`🔓 ${nx.short} is open! Zoom right into the glowing ring to visit it, or keep finding here.`, 4200);
  // show where it is
  const h = current.home;
  if (h && state === 'play') view.flyTo(h.u, h.v, Math.max(view.zMin, Math.min(view.z, view.zMin * 3)), 900);
}

// Opening the next stage happens a moment after the tap that earns it (once the object has
// landed), and so does showing the end of the journey. A player who left the stage or closed
// the game in that moment gets that step here when they are back in a stage. (It also finishes
// a stage from an older save that has everything found but was never marked done.)
function catchUpSoon() {
  const g = game;
  if (!journey) return;
  setTimeout(() => {
    if (!journey || game !== g || state !== 'play' || travelling) return;
    if (!g.ended && g.shownTotal >= g.total) presentWin();
    else if (journey.ending) { setState('done'); showJourneyDone(); }
    else if (!journey.states[journey.cur]?.done) checkUnlock();
  }, 2000); // (after the pull-back from a deeper stage)
}

// Goes to stage i (the next one in, or the last one out), with a dive or a pull-back.
let travelId = 0;
function goStage(i) {
  if (!journey || travelling || !ZOOM_STAGES[i] || i > journey.open || i === journey.cur) return;
  travelling = true;
  const id = ++travelId;
  saveGame();
  hidePeek();
  setState('travel');
  $('chips').classList.add('hidden');
  const from = journey.cur, lv = ZOOM_STAGES[i];
  const st = journey.states[i] || null;
  const cur = current;
  if (i > from) toast(`Zooming into ${stageName(i)}…`, 2500);
  // If anything goes wrong on the way (or it takes far too long), the player is put back
  // where they were, able to play, and told, instead of being left with a dead screen.
  const fail = (err) => {
    if (id !== travelId || !travelling) return;
    travelId++;
    clearTimeout(watchdog);
    const msg = reportError(err, 'go to ' + lv.id);
    if (view.diving || view.rising) { view.diving = null; view.rising = null; view.inkMul = 1; }
    if (current === cur) { cur.world.setVisible(true); view.setScene(cur); updateDoor(); }
    travelling = false;
    $('chips').classList.remove('hidden');
    setState('play'); updateNav(); updateHud(); presentWin();
    toast(`⚠ Couldn't open ${lv.short} (${msg}). Try again; if it keeps happening, close and reopen the app.`, 7000);
  };
  const watchdog = setTimeout(() => fail(new Error('it took too long')), 60000);
  setTimeout(async () => {
    try {
      await ensureLayout(lv);
      if (id !== travelId) return;
      let scene = spare && spare.i === i ? spare.scene : null;
      if (!scene) {
        // build it now (hidden), so the move itself runs smoothly
        dropSpare();
        cur.world.setVisible(false);
        try { scene = await buildSafe(lv, journey.seed); } finally { cur.world.setVisible(true); }
        scene.world.setVisible(false);
      } else spare = null;
      if (id !== travelId) { scene.world.dispose(); return; }
      view.dirty = true;
      const arrive = () => {
        if (id !== travelId) { scene.world.dispose(); return; }
        clearTimeout(watchdog);
        scene.world.setVisible(true);
        cur.world.setVisible(false);
        spare = { i: from, scene: cur };
        current = scene;
        view.setScene(scene);
        journey.cur = i;
        store.set(ZSAVE, journey);
        $('chips').classList.remove('hidden');
        travelling = false;
        try { beginGame(lv, journey.seed, scene, st, !!st?.seen); } catch (e) {
          // the picture is here but play didn't start properly: start it plainly
          errorToast(e, 'begin ' + lv.id);
          show(null); setState('play');
        }
      };
      if (i > from) view.dive(cur.home, scene, arrive);
      else view.diveOut(scene, () => { arrive(); view.rising && (view.rising.x1 = view.centreFor(view.zMin)[0], view.rising.y1 = view.centreFor(view.zMin)[1]); });
    } catch (e) { fail(e); }
  }, 60);
}
view.onEdge = (dir) => {
  if (state !== 'play' || !journey || travelling) return;
  if (dir === 'in') goStage(journey.cur + 1);
  else if (journey.cur > 0) goStage(journey.cur - 1);
};

// Keeps a finished stage's time and stars (once), marks it done and opens the next one.
function recordStage() {
  if (game.win) return game.win;
  const lv = game.level, time = game.elapsed, stars = starsFor(time, lv), i = journey.cur;
  journey.results[i] = { time, stars, mistakes: game.mistakes, hints: HINTS + (game.adHints || 0) - game.hintsLeft };
  journey.states[i] = { done: true, seen: true };
  if (ZOOM_STAGES[i + 1]) journey.open = Math.max(journey.open, i + 1);
  journey.hints = Math.max(HINTS, game.hintsLeft); journey.adHints = game.adHints;
  // the journey is over, but the player hasn't seen its last screen yet
  if (ZOOM_STAGES.every((_, k) => journey.states[k]?.done)) journey.ending = true;
  store.set(ZSAVE, journey);
  const prev = zoomBest(lv);
  if (!prev || time < prev.time) store.set('best.' + lv.id, { time, stars, v: lv.version });
  game.win = { time, stars };
  return game.win;
}

// A stage is done: show its stars, then go on to the next stage that isn't finished.
function stageDone() {
  setState('done');
  const g = game, i = journey.cur, { time, stars } = recordStage(), allDone = !!journey.ending;
  const here = () => journey && game === g && !g.left; // (not if the player left, even if they came back)
  const next = ZOOM_STAGES[i + 1] && !journey.states[i + 1]?.done ? i + 1 : -1;
  const banner = $('stageBanner');
  $('sbTitle').textContent = `${stageName(i)}: all found!`;
  $('sbStars').innerHTML = [1, 2, 3].map((k) => `<span class="${k <= stars ? 'on' : 'off'}">★</span>`).join('');
  $('sbTime').textContent = fmt(time);
  $('sbNext').textContent = allDone ? '' : next >= 0 ? `Zooming in to ${stageName(next)}…` : 'Zoom in or out to the stages still to finish.';
  setTimeout(() => { if (!here()) return; banner.classList.remove('hidden'); if (next >= 0) view.flyTo(...view.centreFor(view.zMin), view.zMin, 1100); updateDoor(); updateNav(); }, 900);
  if (allDone) { setTimeout(() => { if (here()) showJourneyDone(); }, 2600); return; }
  if (next < 0) { setTimeout(() => { if (here()) { banner.classList.add('hidden'); setState('play'); } }, 4000); return; }
  setTimeout(() => { if (here()) { banner.classList.add('hidden'); goStage(next); } }, 3000);
}

function showJourneyDone() {
  delete journey.ending;
  store.del(ZSAVE);
  $('stageBanner').classList.add('hidden');
  const rows = $('zdRows');
  rows.innerHTML = '';
  let total = 0;
  journey.results.forEach((r, i) => {
    if (!r) return;
    total += r.time;
    const tr = document.createElement('tr');
    tr.innerHTML = `<td>${stageName(i)}</td><td class="stars3">${[1, 2, 3].map((k) => `<span class="${k <= r.stars ? 'on' : 'off'}">★</span>`).join('')}</td><td>${fmt(r.time)}</td>`;
    rows.appendChild(tr);
  });
  $('zdTotal').textContent = fmt(total);
  $('zdComing').textContent = ZOOM_COMING.length
    ? `Deeper stages are on the way: ${ZOOM_COMING.slice(0, 5).join(', ')}… all the way down to the ${ZOOM_COMING[ZOOM_COMING.length - 1].toLowerCase()} world!`
    : `From a whole galaxy down to the quantum world: you found all ${ZOOM_STAGES.reduce((n, st) => n + levelTotal(st), 0)}!`;
  view.setDoor(null);
  view.zoomFit();
  show('s-zdone');
}

// ------------------------------------------------------------------ moving progress
// Saves live in one browser. To play somewhere else (an in-app browser to the installed app),
// all progress goes into one code to copy, and is loaded from it on the other side.
const MOVE_SKIP = /^fap\.(thumb\.|ghToken|editor)/;
function copyProgress() {
  const data = {};
  for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k.startsWith('fap.') && !MOVE_SKIP.test(k)) data[k] = localStorage.getItem(k); }
  const code = 'FAP1:' + btoa(unescape(encodeURIComponent(JSON.stringify(data))));
  const ta = $('moveCode');
  ta.value = code;
  ta.focus(); ta.select();
  let ok = false;
  try { ok = document.execCommand('copy'); } catch { /* not allowed */ }
  if (navigator.clipboard) navigator.clipboard.writeText(code).then(() => { $('moveNote').textContent = 'Copied! Now open the game where you want to play, tap Move my progress, paste it in the box and tap Load.'; }).catch(() => {});
  $('moveNote').textContent = ok ? 'Copied! Now open the game where you want to play, tap Move my progress, paste it in the box and tap Load.' : 'Press and hold the code, choose Select all, then Copy.';
}
function pasteProgress() {
  const code = $('moveCode').value.trim();
  if (!code.startsWith('FAP1:')) { $('moveNote').textContent = 'That doesn\'t look like a progress code. Copy it again and paste the whole thing.'; return; }
  let data;
  try { data = JSON.parse(decodeURIComponent(escape(atob(code.slice(5))))); } catch { $('moveNote').textContent = 'That code is broken or cut short. Copy it again.'; return; }
  const n = Object.keys(data).length;
  if (!confirm(`Load this progress (${n} saved items)? Progress on this device will be replaced.`)) return;
  for (const k of Object.keys(localStorage)) if (k.startsWith('fap.') && !MOVE_SKIP.test(k)) localStorage.removeItem(k);
  for (const [k, v] of Object.entries(data)) if (k.startsWith('fap.') && !MOVE_SKIP.test(k)) localStorage.setItem(k, v);
  $('moveNote').textContent = 'Progress loaded!';
  setTimeout(() => location.reload(), 900);
}

// ------------------------------------------------------------------ wiring
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-act]');
  if (!b) return;
  unlockAudio();
  sfx.click();
  switch (b.dataset.act) {
    case 'play':
      // a level's menu picture may need building first (about a second each, once)
      if (LEVELS.every((lv) => lv.thumb)) { buildLevelList(); show('s-levels'); break; }
      show('s-loading');
      Promise.all(LEVELS.map(ensureLayout)).then(() => setTimeout(() => { buildLevelList(); show('s-levels'); }, 40));
      break;
    case 'howto': show('s-howto'); break;
    case 'editor': showEditorMenu(); break;
    case 'move': $('moveCode').value = ''; $('moveNote').textContent = ''; show('s-move'); break;
    case 'moveCopy': copyProgress(); break;
    case 'movePaste': pasteProgress(); break;
    case 'zoom': buildZoomMenu(); show('s-zoom'); break;
    case 'zoomGo': startJourney(loadJourney()); break;
    case 'zoomNew': store.del(ZSAVE); startJourney(null); break;
    case 'back': show('s-title'); break;
    case 'sound': setSound(!soundOn()); refreshSoundButtons(); break;
    case 'start': setState('play'); show(null); updateHud(); catchUpSoon(); break;
    case 'resume': resume(); break;
    case 'watchAd': playAd(); break;
    case 'restart':
      if (journey) { newJourney(journey, 's-pause'); break; }
      newGame(game.level, game.found, 's-pause'); break;
    case 'wipeNo': keepProgress(); break;
    // (a double tap on the button that asked must not answer it too)
    case 'wipeYes': if (wipe && performance.now() - wipe.at > 600) wipeProgress(); break;
    case 'again': startGame(game.level, null); break;
    case 'menu': saveGame(); leaveGame(); journey = null; travelling = false; dropSpare(); view.setDoor(null); updateNav(); $('chips').classList.remove('hidden'); $('stageBanner').classList.add('hidden'); goTitle(); break;
  }
});
$('btnPause').addEventListener('click', () => { sfx.click(); pause(); });
$('btnHint').addEventListener('click', () => { unlockAudio(); useHint(); });
$('zIn').addEventListener('click', () => view.zoomBy(1.8));
$('zOut').addEventListener('click', () => view.zoomBy(1 / 1.8));
$('zFit').addEventListener('click', () => view.zoomFit());
$('zUp').addEventListener('click', () => { sfx.click(); if (journey) goStage(journey.cur - 1); });
$('zDown').addEventListener('click', () => { sfx.click(); if (journey) goStage(journey.cur + 1); });
$('view').addEventListener('pointerdown', unlockAudio);

addEventListener('keydown', (e) => {
  if (wipe && !$('s-wipe').classList.contains('hidden')) { if (e.key === 'Escape') keepProgress(); return; }
  if (state !== 'play') { if (e.key === 'Escape' && state === 'pause') resume(); return; }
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
  if (state === 'play' && game && game.found < game.total && !document.hidden) {
    const before = Math.floor(game.elapsed);
    game.elapsed += dt;
    if (Math.floor(game.elapsed) !== before) $('timer').textContent = fmt(game.elapsed);
    if (now - game.lastSave > 10000) { game.lastSave = now; saveGame(); }
  }
}
requestAnimationFrame(tick);

// ------------------------------------------------------------------ boot
buildLogo();
setTimeout(async () => {
  await ensureLayout(LEVELS[0]);
  setScene(buildLevel(LEVELS[0], 20261216));
  goTitle();
}, 30);
// The level editor: switched on for this device by opening the game once with ?edit.
if (new URLSearchParams(location.search).has('edit')) store.set('editor', true);
initEditor({
  view, show, toast, setState, setScene, startGame, gameTap,
  levels: () => [...ALL_STAGES, ...LEVELS],
  useLayout: (id, L) => { if (L) layouts.set(id, L); else layouts.delete(id); },
  publishedLayout: (lv) => (LAYOUT_URLS[lv.id] ? fetch(LAYOUT_URLS[lv.id], { cache: 'no-cache' }).then((r) => (r.ok ? r.json() : null)).catch(() => null) : null),
});
// offline play: keep the game's files on the device
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});

// Handy for debugging from the browser console.
// Debug hook (console): fap.rebuild(seed) rebuilds the level picture with another seed.
window.fap = {
  view, get game() { return game; },
  rebuild(seed = 1, lv = current?.level || LEVELS[0]) { if (current) current.world.dispose(); current = null; const t = performance.now(); setScene(buildLevel(typeof lv === 'string' ? LEVELS.find((l) => l.id === lv) : lv, seed)); view.dirty = true; return Math.round(performance.now() - t); },
  levels: LEVELS,
  zoom: { stages: ZOOM_STAGES, all: ALL_STAGES, buildDef(st, seed = 1) { dropSpare(); if (current) current.world.dispose(); current = null; const t = performance.now(); setScene(buildLevel(st, seed)); view.dirty = true; return Math.round(performance.now() - t); }, get journey() { return journey; }, go: (i) => goStage(i), build(i = 0, seed = 1) { dropSpare(); if (current) current.world.dispose(); current = null; const t = performance.now(); journey = null; setScene(buildLevel(ZOOM_STAGES[i], seed)); view.dirty = true; return Math.round(performance.now() - t); } },
};
