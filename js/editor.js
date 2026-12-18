// The level editor (phone, tablet or computer; works offline). Opens any level or zoom
// stage's fixed layout, lets you select things in the picture and move, turn, resize, copy
// or delete them, add any model, and place the things to find. Changes are kept on this
// device straight away and published to the live game later (GitHub), or exported as a file.
import { THREE, projBox, RIGHT, UP, TARGET_BASE, GLOW_BASE } from './gl.js';
import { MODELS, TARGET_INFO, mulberry32 } from './kit.js';
import { replayLayout, bakeItem, addTarget, m12ToM4 } from './layout.js';
import { getEdited, putEdited, delEdited, listEdited, kvGet, kvSet } from './editstore.js';
import { sfx } from './audio.js';

const M4 = THREE.Matrix4, V3 = THREE.Vector3;
const REPO = 'PeterG76123/find-a-pic', BRANCH = 'main';
const $ = (id) => document.getElementById(id);
const I12 = [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0];
const r4 = (x) => Math.round(x * 10000) / 10000;
const toM12 = (M) => { const e = M.elements; return [e[0], e[1], e[2], e[4], e[5], e[6], e[8], e[9], e[10], e[12], e[13], e[14]].map(r4); };
const clone = (o) => JSON.parse(JSON.stringify(o));
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };

let ctx = null; // from main.js: view, levels, show, toast, setScene, startGame, useLayout, goTitle, setState
let E = null; // the level being edited: {lv, L, scene, liftd: Map, itemOf, sel, undo, dirty}

export function initEditor(c) {
  ctx = c;
  $('edBack').onclick = () => { click(); closeLevel(); };
  $('edUndo').onclick = () => { click(); undo(); };
  $('edMenu').onclick = () => { click(); openMenu(); };
  $('edAdd').onclick = () => { click(); openPalette(); };
  $('edTargets').onclick = () => { click(); openTargets(); };
  $('edAsk').onclick = () => { click(); openAsk(); };
  $('edPanelClose').onclick = () => { click(); closePanel(); };
  const act = { rotL: () => turn(-Math.PI / 12), rotR: () => turn(Math.PI / 12), smaller: () => resize(1 / 1.12), bigger: () => resize(1.12), up: () => raise(1), down: () => raise(-1), dup: duplicate, del: remove, done: () => select(null) };
  for (const b of document.querySelectorAll('#edBarSel [data-ed]')) b.onclick = () => { click(); act[b.dataset.ed](); };
  addEventListener('online', updateStatus); addEventListener('offline', updateStatus);
}
const click = () => sfx.click();

// ------------------------------------------------------------------ level list
export async function showEditorMenu() {
  const edited = new Set(await listEdited().catch(() => []));
  const list = $('edLevels');
  list.innerHTML = '';
  for (const lv of ctx.levels()) {
    const b = el('button', 'btn edlv');
    b.append(el('b', '', lv.short || lv.name), el('span', 'edtag', edited.has(lv.id) ? '✎ edited' : ''));
    b.onclick = () => { click(); openLevel(lv); };
    list.appendChild(b);
  }
  const q = (await kvGet('requests').catch(() => null)) || [];
  $('edMenuInfo').textContent = `${edited.size} level${edited.size === 1 ? '' : 's'} edited on this device · ${q.filter((r) => !r.sent).length} model requests waiting · ${navigator.onLine ? 'online' : 'offline'}`;
  ctx.show('s-editor');
}

async function openLevel(lv) {
  ctx.show('s-loading');
  await new Promise((r) => setTimeout(r, 30));
  let L = await getEdited(lv.id).catch(() => null);
  if (!L) { const pub = await ctx.publishedLayout(lv); L = pub ? clone(pub) : null; }
  if (!L) { ctx.toast('This level has no layout yet.'); showEditorMenu(); return; }
  const scene = replayLayout(ctx.view.gl, L);
  scene.level = lv;
  dropLifted();
  ctx.setScene(scene);
  E = { lv, L, scene, lifted: new Map(), itemOf: new Map(), sel: null, undo: [], saving: null };
  for (const wi of scene.world.items) if (wi.src && wi.src.li !== undefined) E.itemOf.set(wi.src.li, wi);
  ctx.setState('editor');
  ctx.show(null);
  $('ed').classList.remove('hidden');
  $('edName').textContent = lv.short || lv.name;
  const v = ctx.view;
  v.attract = false;
  v.inputEnabled = true;
  v.setInsets(60, 86);
  v.fit();
  v.onTap = onTap;
  v.onDragStart = dragStart; v.onDragMove = dragMove; v.onDragEnd = dragEnd;
  select(null);
  updateStatus();
}
// Things lifted out for editing are drawn on their own, outside the picture's merged meshes:
// they go when the editor lets go of the picture (or they would float over every later one).
function dropLifted() {
  if (!E) return;
  for (const l of E.lifted.values()) if (l.mesh) { E.scene.world.gl.scene.remove(l.mesh); l.mesh.geometry.dispose(); l.mesh = null; }
  E.lifted.clear();
}
function closeLevel() {
  if (!E) return;
  const v = ctx.view;
  select(null);
  dropLifted();
  v.onTap = ctx.gameTap; v.onDragStart = v.onDragMove = v.onDragEnd = null;
  $('ed').classList.add('hidden');
  closePanel();
  flushSave();
  E = null;
  showEditorMenu();
}

// ------------------------------------------------------------------ picking things
const pic = () => E.scene.pic;
function onTap(sx, sy) {
  if (!E) return;
  const v = ctx.view, [px, py] = v.toWorld(sx, sy), u = px + pic().u0, w = py + pic().v0;
  // things to find first, then things already moved, then the scenery under the finger
  const t = v.pickTarget(sx, sy);
  if (t) { select({ kind: 'target', li: t.li }); return; }
  for (const [key, l] of [...E.lifted].reverse()) { const b = l.pb; if (u >= b[0] && u <= b[2] && w >= b[1] && w <= b[3] && key.startsWith('i')) { select({ kind: 'item', li: l.li }); return; } }
  if (v.dirty) v.render();
  const dpr = v.dpr;
  const id = v.gl.pick(sx * dpr, sy * dpr, 6 * dpr, (i) => i > 0 && i < GLOW_BASE);
  if (!id) { select(null); return; }
  const P = pic(), area = (b) => (b[2] - b[0]) * (b[3] - b[1]), big = (P.u1 - P.u0) * (P.v1 - P.v0) * 0.3;
  let best = null;
  for (const wi of E.scene.world.items) {
    if (!wi.src || wi.src.li === undefined || !E.L.items[wi.src.li] || E.lifted.has('i' + wi.src.li)) continue;
    const span = GLOW_BASE - 2, inRange = ((id - wi.id0 + span) % span) <= ((wi.id1 - wi.id0 + span) % span);
    if (!inRange) continue;
    const b = wi.pb;
    if (u < b[0] - 2 || u > b[2] + 2 || w < b[1] - 2 || w > b[3] + 2 || area(b) > big) continue;
    if (!best || area(b) < area(best.pb)) best = wi;
  }
  select(best ? { kind: 'item', li: best.src.li } : null);
}

// The layout entry and its matrix for a selection.
const entry = (s) => (s.kind === 'target' ? E.L.targets[s.li] : E.L.items[s.li]);
const matOf = (it) => m12ToM4(it.raw ? it.mx || I12 : it.m);
function setMat(it, M) { if (it.raw) it.mx = toM12(M); else it.m = toM12(M); }

function select(s) {
  if (!E) return;
  E.sel = s;
  const v = ctx.view;
  $('edBarSel').classList.toggle('hidden', !s);
  $('edBarIdle').classList.toggle('hidden', !!s);
  if (!s) { v.sel = null; $('edInfo').textContent = 'Tap something to select it · drag the picture to look round'; v.dirty = true; return; }
  if (s.kind === 'item') lift(s.li);
  v.sel = boxOf(s);
  info();
  v.dirty = true;
}
function boxOf(s) {
  if (s.kind === 'target') { const t = E.scene.targets.find((x) => x && x.li === s.li); return t ? t.pbAbs : null; }
  return E.lifted.get('i' + s.li)?.pb || null;
}
function info() {
  const s = E.sel; if (!s) return;
  const it = entry(s);
  if (s.kind === 'target') {
    const t = E.scene.targets.find((x) => x && x.li === s.li);
    let vis = '';
    if (t) { const r = ctx.view.gl.measure([{ obj: t.mesh, box: t.pbAbs, base: t.base }])[0]; vis = r.alone ? ` · ${Math.round(100 * r.seen / r.alone)}% visible` : ''; }
    $('edInfo').textContent = `Thing to find: ${TARGET_INFO[it.n]?.label || it.n}${vis} (needs 50%+)`;
  } else $('edInfo').textContent = it.raw ? 'Hand-built piece (ground, wall or similar)' : `${it.n}${it.o && Object.keys(it.o).length ? ' · ' + Object.keys(it.o).slice(0, 3).join(', ') : ''}`;
}

// ------------------------------------------------------------------ moving things
// A scenery item being edited is taken out of its merged mesh and drawn on its own.
function lift(li) {
  const key = 'i' + li;
  if (E.lifted.has(key)) return E.lifted.get(key);
  const wi = E.itemOf.get(li);
  if (wi) collapse(wi);
  const l = { li, mesh: null, pb: null };
  E.lifted.set(key, l);
  rebuild(l);
  return l;
}
function collapse(wi) {
  const mesh = E.scene.world.chunkMesh.get(wi.gen + ':' + wi.chunk);
  if (!mesh || wi.hidden) return;
  const pos = mesh.geometry.attributes.position, a = pos.array;
  for (let k = wi.v0; k < wi.v1; k++) { a[k * 3] = a[wi.v0 * 3]; a[k * 3 + 1] = a[wi.v0 * 3 + 1]; a[k * 3 + 2] = a[wi.v0 * 3 + 2]; }
  pos.needsUpdate = true;
  wi.hidden = true;
}
function rebuild(l) {
  const it = E.L.items[l.li], w = E.scene.world;
  if (l.mesh) { w.gl.scene.remove(l.mesh); l.mesh.geometry.dispose(); l.mesh = null; }
  if (!it) return;
  const baked = bakeItem(it, E.scene.layoutGeo || new Map());
  if (!baked) return;
  l.mesh = w.targetMesh(baked, 1 + (l.li * 37) % (GLOW_BASE - 200));
  l.pb = projBox(baked.box);
  ctx.view.dirty = true;
}
function rebuildTarget(li) {
  const w = E.scene.world, i = E.scene.targets.findIndex((x) => x && x.li === li);
  if (i < 0) return;
  const t = E.scene.targets[i];
  w.gl.scene.remove(t.mesh); t.mesh.geometry.dispose();
  const nt = addTarget(w, E.L.targets[li], i, li);
  if (!nt) E.scene.targets.splice(i, 1);
  ctx.view.dirty = true;
}
function refresh(s) {
  if (s.kind === 'target') rebuildTarget(s.li); else rebuild(lift(s.li));
  if (E.sel && E.sel.kind === s.kind && E.sel.li === s.li) { ctx.view.sel = boxOf(s); info(); }
  ctx.view.dirty = true;
}
// Changes the selected thing with fn(entry), remembering how it was for undo.
function change(fn, s = E.sel) {
  if (!s) return;
  const list = s.kind === 'target' ? E.L.targets : E.L.items;
  E.undo.push({ s: { ...s }, before: list[s.li] ? clone(list[s.li]) : null });
  if (E.undo.length > 200) E.undo.shift();
  fn(list[s.li]);
  refresh(s);
  save();
}
function undo() {
  const u = E?.undo.pop();
  if (!u) { ctx.toast('Nothing to undo'); return; }
  const list = u.s.kind === 'target' ? E.L.targets : E.L.items;
  const was = list[u.s.li];
  list[u.s.li] = u.before;
  if (u.s.kind === 'target') {
    if (!was && u.before) { addTarget(E.scene.world, u.before, E.scene.targets.length, u.s.li); E.scene.targets = E.scene.world.targets; }
    else if (was && !u.before) removeTargetMesh(u.s.li);
    else rebuildTarget(u.s.li);
  } else rebuild(lift(u.s.li));
  select(u.before ? u.s : null);
  save();
}
// Moving on the level ground: a screen drag becomes a move across the floor (or, in space,
// across the plane the thing floats in).
function groundDelta(du, dv) {
  const a = RIGHT.x, b = RIGHT.z, c = -UP.x, d = -UP.z, det = a * d - b * c;
  return [(du * d - b * dv) / det, (a * dv - c * du) / det];
}
function dragStart(sx, sy) {
  if (!E?.sel) return false;
  const v = ctx.view, b = boxOf(E.sel); if (!b) return false;
  const P = pic(), [x0, y0] = v.toScreen(b[0] - P.u0, b[1] - P.v0), [x1, y1] = v.toScreen(b[2] - P.u0, b[3] - P.v0);
  if (sx < x0 - 18 || sx > x1 + 18 || sy < y0 - 18 || sy > y1 + 18) return false;
  const it = entry(E.sel);
  E.drag = { s: { ...E.sel }, before: clone(it), M0: matOf(it), du: 0, dv: 0, moved: false };
  return true;
}
function dragMove(dx, dy) {
  const d = E?.drag; if (!d) return;
  const v = ctx.view;
  d.du += dx / v.z; d.dv += dy / v.z; d.moved = true;
  if (d.raf) return;
  d.raf = requestAnimationFrame(() => {
    d.raf = 0;
    const [wx, wz] = groundDelta(d.du, d.dv);
    setMat(entry(d.s), new M4().makeTranslation(wx, 0, wz).multiply(d.M0));
    refresh(d.s);
  });
}
function dragEnd() {
  const d = E?.drag; if (!d) return;
  E.drag = null;
  if (d.raf) cancelAnimationFrame(d.raf);
  if (!d.moved) return;
  const [wx, wz] = groundDelta(d.du, d.dv);
  setMat(entry(d.s), new M4().makeTranslation(wx, 0, wz).multiply(d.M0));
  refresh(d.s);
  E.undo.push({ s: d.s, before: d.before });
  save();
}
const posOf = (M) => new V3().setFromMatrixPosition(M);
function about(M, op) { const p = posOf(M); return new M4().makeTranslation(p.x, p.y, p.z).multiply(op).multiply(new M4().makeTranslation(-p.x, -p.y, -p.z)).multiply(M); }
function turn(a) { change((it) => setMat(it, about(matOf(it), new M4().makeRotationY(a)))); }
function resize(k) { change((it) => setMat(it, about(matOf(it), new M4().makeScale(k, k, k)))); }
function raise(sgn) {
  const b = boxOf(E.sel); if (!b) return;
  const h = Math.max(0.5, (b[3] - b[1]) * 0.12);
  change((it) => setMat(it, new M4().makeTranslation(0, sgn * h, 0).multiply(matOf(it))));
}
function duplicate() {
  const s = E.sel; if (!s) return;
  const src = entry(s), b = boxOf(s), copy = clone(src);
  copy.s = (Math.random() * 4294967296) >>> 0;
  const [wx, wz] = groundDelta((b[2] - b[0]) * 0.8, 0);
  setMat(copy, new M4().makeTranslation(wx, 0, wz).multiply(matOf(src)));
  addEntry(s.kind, copy);
}
function addEntry(kind, it) {
  const list = kind === 'target' ? E.L.targets : E.L.items;
  list.push(it);
  const li = list.length - 1, s = { kind, li };
  E.undo.push({ s, before: null });
  if (kind === 'target') { addTarget(E.scene.world, it, E.scene.targets.length, li); E.scene.targets = E.scene.world.targets; ctx.view.dirty = true; }
  select(s);
  save();
}
function removeTargetMesh(li) {
  const i = E.scene.targets.findIndex((x) => x && x.li === li);
  if (i < 0) return;
  const t = E.scene.targets[i];
  E.scene.world.gl.scene.remove(t.mesh); t.mesh.geometry.dispose();
  E.scene.targets.splice(i, 1);
  ctx.view.dirty = true;
}
function remove() {
  const s = E.sel; if (!s) return;
  const list = s.kind === 'target' ? E.L.targets : E.L.items;
  E.undo.push({ s: { ...s }, before: clone(list[s.li]) });
  list[s.li] = null;
  if (s.kind === 'target') removeTargetMesh(s.li); else rebuild(lift(s.li));
  select(null);
  save();
}

// ------------------------------------------------------------------ adding things
// A spot in the middle of the view: on the floor of the thing nearest the middle.
function middleSpot() {
  const v = ctx.view, a = v.area, sx = v.sw / 2, sy = (a.y0 + a.y1) / 2;
  const [px, py] = v.toWorld(sx, sy), u = px + pic().u0, w = py + pic().v0;
  let y = 0, bd = Infinity;
  for (const [i, wi] of E.itemOf) { const it = E.L.items[i]; if (!it || it.raw) continue; const b = wi.pb, d = Math.hypot((b[0] + b[2]) / 2 - u, (b[1] + b[3]) / 2 - w); if (d < bd) { bd = d; y = it.m[10]; } }
  // world point at picture (u, w) at height y
  const p = new V3().addScaledVector(RIGHT, u).addScaledVector(UP, -w);
  const dir = new V3().crossVectors(RIGHT, UP).normalize();
  if (Math.abs(dir.y) > 1e-6) p.addScaledVector(dir, (y - p.y) / dir.y);
  return p;
}
function newEntry(name, target = false) {
  const p = middleSpot(), v = ctx.view;
  const it = { n: name, s: (Math.random() * 4294967296) >>> 0, m: I12.slice() };
  const baked = bakeItem(it, new Map());
  if (!baked) return null;
  const pb = projBox(baked.box), size = Math.max(pb[2] - pb[0], pb[3] - pb[1]) || 1;
  const k = Math.min(20, Math.max(0.02, (target ? 70 : 90) / v.z / size));
  it.m = toM12(new M4().makeTranslation(p.x, p.y, p.z).multiply(new M4().makeScale(k, k, k)));
  if (target) it.on = 'editor';
  return it;
}
let allModels = null;
function openPalette() {
  allModels ||= Object.keys(MODELS).sort((a, b) => a.localeCompare(b));
  const box = panel('Add a thing');
  const search = el('input', 'edsearch'); search.placeholder = 'Search models (tree, desk, planet, critter…)';
  const list = el('div', 'edlist');
  const draw = () => {
    const q = search.value.trim().toLowerCase();
    list.innerHTML = '';
    for (const n of allModels.filter((m) => !q || m.toLowerCase().includes(q)).slice(0, 160)) {
      const b = el('button', 'btn edrow', n);
      b.onclick = () => { click(); const it = newEntry(n); if (!it) { ctx.toast('That model needs extra settings'); return; } closePanel(); addEntry('item', it); };
      list.appendChild(b);
    }
  };
  search.oninput = draw;
  box.append(search, list);
  draw();
}
function openTargets() {
  const box = panel('Things to find');
  const lv = E.lv, counts = {};
  for (const t of E.L.targets) if (t) counts[t.n] = (counts[t.n] || 0) + 1;
  box.append(el('p', 'edhelp', 'Tap a type to add one in the middle of the view, then drag it into place. Each set should have 10–20; the counter shows how many are placed now.'));
  for (const type of lv.targets) {
    const want = typeof lv.perType === 'number' ? lv.perType : lv.perType[type];
    const b = el('button', 'btn edrow', `${TARGET_INFO[type]?.label || type}: ${counts[type] || 0} (aim ${want})`);
    b.onclick = () => { click(); const it = newEntry(type, true); closePanel(); addEntry('target', it); };
    box.appendChild(b);
  }
}

// ------------------------------------------------------------------ asking Claude for models
async function openAsk() {
  const box = panel('Ask Claude for a model');
  const q = (await kvGet('requests').catch(() => null)) || [];
  box.append(el('p', 'edhelp', 'Describe a new thing (or a change to the selected one). Requests wait on this device and are sent with your next Publish; Claude builds them in the project, and they appear in the Add list after the next update.'));
  const ta = el('textarea', 'edtext'); ta.placeholder = 'e.g. "A cute space whale with a jetpack, about the size of a rocket" or "make the selected tree an autumn tree"';
  const go = el('button', 'btn go', 'Add to requests');
  go.onclick = async () => {
    click();
    const text = ta.value.trim(); if (!text) return;
    const sel = E.sel ? entry(E.sel) : null;
    q.push({ text, level: E.lv.id, model: sel && !sel.raw ? sel.n : null, when: new Date().toISOString(), sent: false });
    await kvSet('requests', q);
    ctx.toast('Request saved. It will be sent when you publish.');
    closePanel();
  };
  box.append(ta, go);
  const waiting = q.filter((r) => !r.sent);
  if (waiting.length) { box.append(el('h4', '', 'Waiting to send')); for (const r of waiting) box.append(el('p', 'edreq', `${r.level}: ${r.text}`)); }
}

// ------------------------------------------------------------------ saving, publishing
function save() {
  if (!E) return;
  clearTimeout(E.saving);
  $('edSave').textContent = '…';
  E.saving = setTimeout(flushSave, 700);
}
function flushSave() {
  if (!E) return;
  clearTimeout(E.saving);
  const id = E.lv.id, L = E.L;
  putEdited(id, L).then(() => { if (E) $('edSave').textContent = '✓ saved'; ctx.useLayout(id, L); }).catch(() => { if (E) $('edSave').textContent = '⚠ not saved'; });
}
function updateStatus() { const s = $('edNet'); if (s) s.textContent = navigator.onLine ? '' : 'offline'; }
const compact = (L) => ({ ...L, items: L.items.filter(Boolean), targets: L.targets.filter(Boolean) });

function openMenu() {
  const box = panel('Level menu');
  const row = (label, fn, cls = '') => { const b = el('button', 'btn ' + cls, label); b.onclick = () => { click(); fn(); }; box.appendChild(b); };
  row('▶ Test play this level', testPlay, 'go');
  row('⬆ Publish all my changes', publish, 'zoom');
  row('Export changes to a file', exportFile);
  row('Import changes from a file', importFile);
  row('Undo all changes to this level', resetLevel, 'ghost');
  row('Settings (GitHub key)', openSettings, 'ghost');
}
function testPlay() {
  flushSave();
  const lv = E.lv;
  ctx.useLayout(lv.id, compact(E.L));
  closePanel();
  select(null);
  const v = ctx.view; v.onTap = ctx.gameTap; v.onDragStart = v.onDragMove = v.onDragEnd = null;
  $('ed').classList.add('hidden');
  E = null;
  ctx.startGame(lv, null);
}
async function resetLevel() {
  if (!confirm('Throw away every change to this level on this device?')) return;
  await delEdited(E.lv.id);
  const lv = E.lv;
  ctx.useLayout(lv.id, null);
  closePanel();
  E = null;
  $('ed').classList.add('hidden');
  openLevel(lv);
}
function openSettings() {
  const box = panel('Settings');
  box.append(el('p', 'edhelp', 'To publish from this device, paste a GitHub fine-grained token with "Contents: read and write" access to the find-a-pic repository only. It is stored on this device only.'));
  const inp = el('input', 'edsearch'); inp.type = 'password'; inp.placeholder = 'GitHub token'; inp.value = localStorage.getItem('fap.ghToken') || '';
  const ok = el('button', 'btn go', 'Save');
  ok.onclick = () => { click(); localStorage.setItem('fap.ghToken', inp.value.trim()); ctx.toast('Saved on this device'); closePanel(); };
  box.append(inp, ok);
}
async function exportFile() {
  flushSave();
  const ids = await listEdited(), out = { kind: 'find-a-pic-edits', when: new Date().toISOString(), layouts: {}, requests: (await kvGet('requests')) || [] };
  for (const id of ids) out.layouts[id] = compact(await getEdited(id));
  const a = el('a');
  a.href = URL.createObjectURL(new Blob([JSON.stringify(out)], { type: 'application/json' }));
  a.download = `find-a-pic-edits-${out.when.slice(0, 10)}.json`;
  document.body.appendChild(a); a.click(); a.remove();
}
function importFile() {
  const inp = el('input'); inp.type = 'file'; inp.accept = '.json,application/json';
  inp.onchange = async () => {
    const f = inp.files[0]; if (!f) return;
    try {
      const d = JSON.parse(await f.text());
      for (const [id, L] of Object.entries(d.layouts || {})) await putEdited(id, L);
      if (d.requests?.length) await kvSet('requests', d.requests);
      ctx.toast(`Imported ${Object.keys(d.layouts || {}).length} levels`);
      if (E) { const lv = E.lv; E = null; $('ed').classList.add('hidden'); closePanel(); openLevel(lv); }
    } catch { ctx.toast('That file could not be read'); }
  };
  inp.click();
}
// Publish: one commit with every edited layout (and the model requests) to the live game.
async function publish() {
  const token = localStorage.getItem('fap.ghToken');
  if (!navigator.onLine) { ctx.toast('You are offline: your changes are saved here and can be published later.', 3500); return; }
  if (!token) { openSettings(); return; }
  flushSave();
  const box = panel('Publishing…');
  const say = (t) => box.appendChild(el('p', 'edhelp', t));
  const api = async (path, opt = {}) => {
    const r = await fetch('https://api.github.com/repos/' + REPO + path, { ...opt, headers: { Authorization: 'Bearer ' + token, Accept: 'application/vnd.github+json', 'Content-Type': 'application/json' } });
    if (!r.ok) throw new Error(path + ': ' + r.status);
    return r.json();
  };
  try {
    const ids = await listEdited();
    const reqs = (await kvGet('requests')) || [];
    const fresh = reqs.filter((r) => !r.sent);
    if (!ids.length && !fresh.length) { say('Nothing to publish yet.'); return; }
    const ref = await api(`/git/ref/heads/${BRANCH}`), head = ref.object.sha;
    const commit = await api(`/git/commits/${head}`);
    const tree = [];
    for (const id of ids) {
      say('Uploading ' + id + '…');
      const blob = await api('/git/blobs', { method: 'POST', body: JSON.stringify({ content: JSON.stringify(compact(await getEdited(id))), encoding: 'utf-8' }) });
      tree.push({ path: `layouts/${id}.json`, mode: '100644', type: 'blob', sha: blob.sha });
    }
    if (fresh.length) {
      let old = [];
      try { const f = await api(`/contents/requests/model-requests.json?ref=${BRANCH}`); old = JSON.parse(decodeURIComponent(escape(atob(f.content.replace(/\n/g, ''))))); } catch { /* first one */ }
      const blob = await api('/git/blobs', { method: 'POST', body: JSON.stringify({ content: JSON.stringify([...old, ...fresh.map((r) => ({ ...r, sent: true }))], null, 2), encoding: 'utf-8' }) });
      tree.push({ path: 'requests/model-requests.json', mode: '100644', type: 'blob', sha: blob.sha });
    }
    const nt = await api('/git/trees', { method: 'POST', body: JSON.stringify({ base_tree: commit.tree.sha, tree }) });
    const nc = await api('/git/commits', { method: 'POST', body: JSON.stringify({ message: `Level editor: ${ids.join(', ') || 'model requests'}`, tree: nt.sha, parents: [head] }) });
    await api(`/git/refs/heads/${BRANCH}`, { method: 'PATCH', body: JSON.stringify({ sha: nc.sha }) });
    for (const r of fresh) r.sent = true;
    await kvSet('requests', reqs);
    say('Published! The live game updates in about two minutes.');
  } catch (e) {
    say('Could not publish: ' + e.message + '. Your changes are still saved on this device.');
  }
}

// ------------------------------------------------------------------ panels
function panel(title) {
  const p = $('edPanel'), body = $('edPanelBody');
  $('edPanelTitle').textContent = title;
  body.innerHTML = '';
  p.classList.remove('hidden');
  return body;
}
function closePanel() { $('edPanel').classList.add('hidden'); }
void TARGET_BASE; void mulberry32;
