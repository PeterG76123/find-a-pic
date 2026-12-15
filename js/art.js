// Colouring-book style vector art.
// Every object is drawn in local units (about 1 unit = 1 cm) with its origin at the
// bottom-centre, using flat fills and dark ink outlines. Because the scene and the
// hidden objects are drawn by the same helpers, they share one consistent style and
// stay sharp at any zoom level.

export const INK = '#26232a';
export const TAU = Math.PI * 2;

export const COL = {
  red: '#ec5b53', orange: '#f59b3a', yellow: '#f8d34a', lime: '#a6d34f', green: '#5cbf60',
  leaf: '#62bd5f', leafD: '#3f9a4a', teal: '#3fbab0', sky: '#bfe6ff', blue: '#4f93e0',
  navy: '#3b5b9a', purple: '#9b6ad6', pink: '#f491b6', brown: '#a86b3c', tan: '#e3c08d',
  wood: '#d39a5f', woodD: '#a56d3d', grey: '#a3abb5', greyL: '#d5d9de', greyD: '#5b616b',
  dark: '#3d4148', white: '#fdfdfb', cream: '#fbf3dc', metal: '#cfd5dc', glass: '#cfeefc',
};

export function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// amt > 0 lightens toward white, amt < 0 darkens toward black.
export function tint(hex, amt) {
  const n = parseInt(hex.slice(1), 16);
  let r = n >> 16, g = (n >> 8) & 255, b = n & 255;
  if (amt >= 0) { r += (255 - r) * amt; g += (255 - g) * amt; b += (255 - b) * amt; }
  else { r *= 1 + amt; g *= 1 + amt; b *= 1 + amt; }
  return '#' + ((1 << 24) | (Math.round(r) << 16) | (Math.round(g) << 8) | Math.round(b)).toString(16).slice(1);
}

// ---------------------------------------------------------------- drawing helpers
let LWM = 1;
export function setLineScale(m) { LWM = m; }

export function fs(c, fill, lw) {
  if (fill) { c.fillStyle = fill; c.fill(); }
  if (lw) { c.lineWidth = lw * LWM; c.strokeStyle = INK; c.stroke(); }
}
export function rect(c, x, y, w, h, fill, lw) { c.beginPath(); c.rect(x, y, w, h); fs(c, fill, lw); }
function rrPath(c, x, y, w, h, r) {
  r = Math.max(0, Math.min(r, w / 2, h / 2));
  c.moveTo(x + r, y);
  c.arcTo(x + w, y, x + w, y + h, r);
  c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r);
  c.arcTo(x, y, x + w, y, r);
  c.closePath();
}
export function rrect(c, x, y, w, h, r, fill, lw) { c.beginPath(); rrPath(c, x, y, w, h, r); fs(c, fill, lw); }
export function circle(c, x, y, r, fill, lw) { c.beginPath(); c.arc(x, y, r, 0, TAU); fs(c, fill, lw); }
export function ellipse(c, x, y, rx, ry, fill, lw, rot = 0) { c.beginPath(); c.ellipse(x, y, rx, ry, rot, 0, TAU); fs(c, fill, lw); }
export function poly(c, p, fill, lw, close = true) {
  c.beginPath(); c.moveTo(p[0], p[1]);
  for (let i = 2; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]);
  if (close) c.closePath();
  fs(c, fill, lw);
}
export function line(c, p, lw, color = INK) {
  c.beginPath(); c.moveTo(p[0], p[1]);
  for (let i = 2; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]);
  c.lineWidth = lw * LWM; c.strokeStyle = color; c.stroke();
}
// A thick coloured stroke with an ink outline (lamp arms, poles, handles).
export function tube(c, p, width, color, lw) {
  c.beginPath(); c.moveTo(p[0], p[1]);
  for (let i = 2; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]);
  c.strokeStyle = INK; c.lineWidth = width + 2 * lw * LWM; c.stroke();
  c.strokeStyle = color; c.lineWidth = width; c.stroke();
}
// Union of circles with a single outline (clouds, bushes, tree canopies).
export function blob(c, circles, fill, lw) {
  c.beginPath();
  for (const [x, y, r] of circles) { c.moveTo(x + r, y); c.arc(x, y, r, 0, TAU); }
  if (lw) { c.lineWidth = lw * 2 * LWM; c.strokeStyle = INK; c.stroke(); }
  c.fillStyle = fill; c.fill();
}
// Elliptical ring with a hole (mug handle, scissor loops).
export function ring(c, x, y, rx, ry, irx, iry, fill, lw) {
  c.beginPath();
  c.moveTo(x + rx, y); c.ellipse(x, y, rx, ry, 0, 0, TAU);
  c.moveTo(x + irx, y); c.ellipse(x, y, irx, iry, 0, 0, TAU);
  c.fillStyle = fill; c.fill('evenodd');
  c.lineWidth = lw * LWM; c.strokeStyle = INK; c.stroke();
}
export function leaf(c, x, y, len, wid, ang, fill, lw) {
  c.save(); c.translate(x, y); c.rotate(ang);
  c.beginPath(); c.moveTo(0, 0);
  c.quadraticCurveTo(wid, -len * 0.45, 0, -len);
  c.quadraticCurveTo(-wid, -len * 0.45, 0, 0);
  c.closePath(); fs(c, fill, lw);
  line(c, [0, -len * 0.12, 0, -len * 0.78], lw * 0.6);
  c.restore();
}
export function heart(c, x, y, s, fill, lw) {
  c.beginPath(); c.moveTo(x, y + s * 0.9);
  c.bezierCurveTo(x - s * 1.4, y - s * 0.1, x - s * 0.7, y - s * 1.2, x, y - s * 0.45);
  c.bezierCurveTo(x + s * 0.7, y - s * 1.2, x + s * 1.4, y - s * 0.1, x, y + s * 0.9);
  c.closePath(); fs(c, fill, lw);
}
function star(c, x, y, r, fill, lw) {
  const p = [];
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * 0.45 : r;
    p.push(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
  }
  poly(c, p, fill, lw);
}
function clipRect(c, x, y, w, h) { c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip(); }
function outlinedText(c, text, x, y, size, fill, lw, colors) {
  c.font = `900 ${size}px "Arial Rounded MT Bold", "Trebuchet MS", Arial, sans-serif`;
  c.textBaseline = 'middle'; c.textAlign = 'left'; c.lineJoin = 'round';
  const w = c.measureText(text).width;
  let cx = x - w / 2;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i], cw = c.measureText(ch).width;
    c.lineWidth = lw * LWM; c.strokeStyle = INK; c.strokeText(ch, cx, y);
    c.fillStyle = colors ? colors[i % colors.length] : fill; c.fillText(ch, cx, y);
    cx += cw;
  }
}

// ---------------------------------------------------------------- registry
export const ART = {};
function def(name, w, h, draw, extra = {}) { ART[name] = { name, w, h, draw, ...extra }; }

const P = (...cols) => cols.map((m) => ({ m }));

// ================================================================ HIDDEN OBJECTS (targets)

def('stapler', 32, 13, (c, p) => {
  const lw = 0.7;
  rrect(c, -16, -3, 32, 3, 1.2, COL.dark, lw);
  rect(c, -11, -5.2, 25, 2.2, COL.metal, lw * 0.7);
  c.beginPath();
  c.moveTo(-15.5, -4.2); c.lineTo(-15.5, -9);
  c.quadraticCurveTo(-15, -12.6, -10.5, -12.6);
  c.lineTo(11, -12.2);
  c.quadraticCurveTo(16, -11.8, 16, -7.6);
  c.lineTo(16, -5.4); c.lineTo(-11, -5.2); c.closePath();
  fs(c, p.m, lw);
  rrect(c, -9, -11.4, 17, 1.6, 0.8, tint(p.m, 0.45), 0);
  circle(c, -12.5, -5, 2.1, COL.dark, lw);
  circle(c, -12.5, -5, 0.7, COL.metal, 0);
}, { pals: P(COL.red, COL.blue, COL.green, COL.purple, COL.orange, '#6a707b', COL.teal), label: 'Staplers' });

def('pen', 18, 3.4, (c, p) => {
  const lw = 0.45;
  poly(c, [6, -2.3, 9, -1.25, 6, -0.2], COL.metal, lw);
  rrect(c, -6, -2.5, 12.6, 2.5, 1.2, p.m, lw);
  rect(c, 2.6, -2.5, 3.4, 2.5, tint(p.m, -0.35), lw);
  rrect(c, -9, -2.7, 4.6, 2.7, 1.1, tint(p.m, -0.2), lw);
  rrect(c, -8.6, -3.35, 4.2, 0.9, 0.45, COL.metal, lw * 0.8);
}, { pals: P(COL.blue, COL.red, COL.green, COL.purple, COL.dark, COL.orange, COL.pink), label: 'Pens', lie: true });

def('keyboard', 44, 15, (c, p) => {
  const lw = 0.6;
  poly(c, [-22, 0, 22, 0, 20.5, -15, -20.5, -15], p.body, lw);
  const kw = 2.55, gap = 0.55;
  c.beginPath();
  for (let r = 0; r < 4; r++) {
    const y = -13.6 + r * 2.55;
    for (let k = 0; k < 12; k++) {
      const x = -18.6 + k * (kw + gap) + (r % 2) * 0.6;
      if (x + kw > 18.8) continue;
      c.rect(x, y, kw, 1.95);
    }
  }
  const y = -3.4;
  c.rect(-18.6, y, 3.4, 1.95); c.rect(-14.6, y, 3, 1.95); c.rect(-11, y, 17, 1.95);
  c.rect(6.6, y, 3, 1.95); c.rect(10.2, y, 3, 1.95); c.rect(13.8, y, 4.8, 1.95);
  fs(c, p.key, lw * 0.5);
}, {
  pals: [
    { body: '#4a4f58', key: '#8a919c' }, { body: COL.greyL, key: COL.white },
    { body: COL.blue, key: '#e8f1fb' }, { body: COL.pink, key: '#fff0f5' },
    { body: COL.green, key: '#eefbe9' }, { body: COL.white, key: COL.greyL },
  ], label: 'Keyboards',
});

def('scissors', 20, 9, (c, p) => {
  const lw = 0.5;
  poly(c, [-3.4, -5.4, 10, -0.8, -3.4, -3.4], COL.metal, lw);
  poly(c, [-3.4, -5.6, 10, -8.2, -3.4, -3.6], '#e9ecef', lw);
  ring(c, -6.4, -6.6, 3.4, 2.2, 2.0, 1.1, p.m, lw);
  ring(c, -6.4, -2.4, 3.4, 2.2, 2.0, 1.1, p.m, lw);
  circle(c, -1.4, -4.5, 0.8, COL.greyD, lw * 0.7);
}, { pals: P(COL.red, COL.orange, COL.blue, COL.green, COL.purple, COL.dark, COL.pink), label: 'Scissors', lie: true });

def('mug', 13, 12, (c, p) => {
  const lw = 0.55;
  ring(c, 3.5, -5.6, 2.8, 3.3, 1.4, 2.0, p.m, lw);
  c.beginPath();
  c.moveTo(-6.5, -10.6); c.lineTo(3.5, -10.6); c.lineTo(3.5, -1.6);
  c.quadraticCurveTo(3.5, 0, 1.9, 0); c.lineTo(-4.9, 0);
  c.quadraticCurveTo(-6.5, 0, -6.5, -1.6); c.closePath();
  fs(c, p.m, lw);
  ellipse(c, -1.5, -10.6, 5, 1.1, '#6b4226', lw);
  if (p.d === 'heart') heart(c, -1.5, -5.4, 2.1, p.a, lw * 0.8);
  else if (p.d === 'stripe') { rect(c, -6.5, -7.6, 10, 1.6, p.a, lw * 0.7); rect(c, -6.5, -4.6, 10, 1.6, p.a, lw * 0.7); }
  else { circle(c, -4, -6.5, 0.9, p.a, lw * 0.6); circle(c, -0.5, -4, 0.9, p.a, lw * 0.6); circle(c, 1.2, -7.6, 0.9, p.a, lw * 0.6); circle(c, -3.2, -2.6, 0.9, p.a, lw * 0.6); }
}, {
  pals: [
    { m: COL.white, a: COL.red, d: 'heart' }, { m: COL.blue, a: COL.white, d: 'stripe' },
    { m: COL.yellow, a: COL.orange, d: 'dots' }, { m: COL.red, a: COL.white, d: 'dots' },
    { m: COL.green, a: COL.yellow, d: 'stripe' }, { m: COL.purple, a: COL.pink, d: 'heart' },
  ], label: 'Mugs',
});

// ================================================================ DECOYS (look-alike clutter)

def('paperCup', 9, 11, (c, p) => {
  const lw = 0.5;
  poly(c, [-3.2, 0, 3.2, 0, 4.2, -9.6, -4.2, -9.6], COL.white, lw);
  poly(c, [-3.56, -3.5, 3.56, -3.5, 3.93, -7, -3.93, -7], p.m, lw);
  rrect(c, -4.6, -11, 9.2, 1.6, 0.6, COL.greyD, lw);
}, { pals: P(COL.brown, COL.green, COL.red, COL.teal) });

def('tapeDispenser', 22, 11, (c, p) => {
  const lw = 0.6;
  c.beginPath();
  c.moveTo(-11, 0); c.lineTo(11, 0); c.lineTo(11, -3); c.lineTo(7, -4);
  c.quadraticCurveTo(4, -11, -3, -10.5); c.quadraticCurveTo(-11, -10, -11, -4); c.closePath();
  fs(c, p.m, lw);
  poly(c, [1.2, -9.2, 10.5, -4.4, 10.5, -3.4, 1.6, -6.2], COL.cream, lw * 0.7);
  circle(c, -2.5, -6, 4.2, COL.cream, lw);
  circle(c, -2.5, -6, 2, COL.metal, lw);
  line(c, [9, -3.2, 9.5, -4.4, 10, -3.2, 10.5, -4.4, 11, -3.2], lw * 0.7);
}, { pals: P(COL.dark, COL.red, COL.blue, COL.teal) });

def('calculator', 12, 16, (c, p) => {
  const lw = 0.55;
  rrect(c, -6, -16, 12, 16, 1.4, p.m, lw);
  rect(c, -4.6, -14.6, 9.2, 3.6, '#b9d9a8', lw * 0.8);
  c.beginPath();
  for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) c.rect(-4.6 + k * 2.45, -9.6 + r * 2.3, 1.9, 1.7);
  fs(c, COL.white, lw * 0.5);
}, { pals: P(COL.dark, COL.greyD, COL.navy, COL.orange) });

def('pencil', 18, 2.6, (c, p) => {
  const lw = 0.45;
  poly(c, [5.5, -2.4, 9, -1.3, 5.5, -0.2], '#f1c99a', lw);
  poly(c, [7.8, -1.85, 9, -1.3, 7.8, -0.75], COL.dark, 0);
  rrect(c, -9, -2.4, 1.8, 2.2, 0.6, COL.pink, lw);
  rect(c, -7.6, -2.5, 1.4, 2.4, COL.metal, lw);
  rect(c, -6.3, -2.4, 11.8, 2.2, p.m, lw);
  line(c, [-6.3, -1.3, 5.5, -1.3], lw * 0.5);
}, { pals: P(COL.yellow, COL.yellow, COL.red, COL.green, COL.blue), lie: true });

def('ruler', 30, 3.2, (c, p) => {
  const lw = 0.5;
  rect(c, -15, -3.2, 30, 3.2, p.m, lw);
  c.beginPath();
  for (let i = 1; i < 30; i++) { const x = -15 + i, l = i % 5 === 0 ? 1.5 : 0.8; c.moveTo(x, -3.2); c.lineTo(x, -3.2 + l); }
  c.lineWidth = 0.22 * LWM; c.strokeStyle = INK; c.stroke();
}, { pals: P(COL.yellow, '#bfe9f5', COL.lime), lie: true });

def('paperStack', 22, 6, (c) => {
  const lw = 0.45;
  const off = [0.4, -0.6, 0.8, -0.3];
  for (let i = 0; i < 4; i++) rect(c, -10.6 + off[i], -1.4 * (i + 1), 21, 1.25, i % 2 ? COL.white : '#f0f0ea', lw);
});

def('book', 20, 4.6, (c, p) => {
  const lw = 0.5;
  rect(c, -9.4, -3.9, 19, 3.2, COL.cream, lw);
  line(c, [-8, -2.9, 9.4, -2.9], lw * 0.4);
  line(c, [-8, -1.8, 9.4, -1.8], lw * 0.4);
  rect(c, -10, -4.6, 20, 1, p.m, lw);
  rect(c, -10, -1, 20, 1, p.m, lw);
  rect(c, -10, -4.6, 1.6, 4.6, tint(p.m, -0.15), lw);
}, { pals: P(COL.red, COL.blue, COL.green, COL.purple, COL.orange, COL.navy) });

def('deskPhone', 20, 11, (c, p) => {
  const lw = 0.55;
  poly(c, [-10, 0, 10, 0, 8, -6.5, -8, -6.5], p.m, lw);
  rect(c, -6.5, -5, 5, 2.6, '#b9d9a8', lw * 0.7);
  c.beginPath();
  for (let r = 0; r < 3; r++) for (let k = 0; k < 3; k++) { const x = 2 + k * 1.8, y = -4.7 + r * 1.5; c.moveTo(x + 0.5, y); c.arc(x, y, 0.5, 0, TAU); }
  fs(c, COL.white, lw * 0.4);
  ellipse(c, -7.4, -8, 2.6, 2.1, p.m, lw);
  ellipse(c, 7.4, -8, 2.6, 2.1, p.m, lw);
  rrect(c, -7.5, -10.8, 15, 2.4, 1.2, p.m, lw);
}, { pals: P(COL.dark, COL.white, COL.red, COL.greyD) });

def('computerMouse', 8, 4.5, (c, p) => {
  const lw = 0.45;
  c.beginPath(); c.moveTo(-3.5, 0); c.quadraticCurveTo(-3.5, -4.4, 0, -4.4); c.quadraticCurveTo(3.5, -4.4, 3.5, 0); c.closePath();
  fs(c, p.m, lw);
  line(c, [0.5, -4.4, 0.5, -2.6], lw * 0.7);
  c.beginPath(); c.moveTo(3.4, -1); c.quadraticCurveTo(4.8, -2.6, 4, -4); c.lineWidth = 0.4 * LWM; c.strokeStyle = INK; c.stroke();
}, { pals: P(COL.greyL, COL.dark, COL.white, COL.blue) });

def('stickyNotes', 7.5, 3, (c, p) => {
  const lw = 0.45;
  rect(c, -3.75, -3, 7.5, 3, p.m, lw);
  line(c, [-3.75, -2, 3.75, -2], lw * 0.4);
  line(c, [-3.75, -1, 3.75, -1], lw * 0.4);
}, { pals: P(COL.yellow, COL.pink, COL.lime, COL.orange) });

def('envelope', 16, 10, (c, p) => {
  const lw = 0.5;
  rect(c, -8, -10, 16, 10, COL.white, lw);
  line(c, [-8, -10, 0, -4.5, 8, -10], lw);
  rect(c, 4.4, -9, 2.6, 3, p.m, lw * 0.6);
}, { pals: P(COL.red, COL.blue, COL.green) });

def('folder', 16, 13, (c, p) => {
  const lw = 0.5;
  poly(c, [-8, 0, 8, 0, 8, -11, -1, -11, -2.5, -12.6, -8, -12.6], tint(p.m, -0.12), lw);
  rect(c, -6.5, -11.6, 13, 6, COL.white, lw * 0.6);
  rect(c, -8, -9, 16, 9, p.m, lw);
}, { pals: P('#f1c96a', COL.blue, COL.red, COL.green) });

def('clipboard', 13, 17, (c) => {
  const lw = 0.5;
  rrect(c, -6.5, -16, 13, 16, 1, COL.woodD, lw);
  rect(c, -5.2, -14, 10.4, 12.8, COL.white, lw * 0.7);
  for (let i = 0; i < 4; i++) line(c, [-4, -11 + i * 2.5, 4, -11 + i * 2.5], lw * 0.5, '#7aa7d9');
  rrect(c, -3, -17, 6, 3, 0.8, COL.metal, lw);
});

def('glueStick', 4.5, 11, (c, p) => {
  const lw = 0.45;
  rrect(c, -2.25, -6.5, 4.5, 6.5, 0.6, COL.white, lw);
  rect(c, -2.25, -5, 4.5, 2.4, p.m, lw * 0.6);
  rrect(c, -2.25, -11, 4.5, 4.6, 1.2, p.m, lw);
}, { pals: P(COL.purple, COL.orange, COL.blue) });

def('apple', 9.4, 9, (c) => {
  const lw = 0.5;
  blob(c, [[-1.6, -3.4, 3], [1.6, -3.4, 3]], COL.red, lw);
  line(c, [0, -6, 0.5, -8.2], lw * 1.2, COL.woodD);
  ellipse(c, 2, -7.6, 1.5, 0.7, COL.green, lw * 0.7, -0.5);
});

def('banana', 16, 6, (c) => {
  const lw = 0.5;
  c.beginPath(); c.moveTo(-8, -4.5); c.quadraticCurveTo(0, 4, 8, -4.5); c.quadraticCurveTo(0, -1, -8, -4.5); c.closePath();
  fs(c, COL.yellow, lw);
  line(c, [-8, -4.5, -8.6, -5.7], lw * 1.6, COL.woodD);
  circle(c, 8, -4.5, 0.5, COL.woodD, 0);
});

def('smallPlant', 12, 17, (c, p) => {
  const lw = 0.5;
  leaf(c, 0, -6, 9, 4, -0.6, COL.leaf, lw);
  leaf(c, 0, -6, 9, 4, 0.6, COL.leaf, lw);
  leaf(c, 0, -6, 10.5, 4.4, 0, COL.leafD, lw);
  poly(c, [-3.6, 0, 3.6, 0, 4.4, -5.4, -4.4, -5.4], p.m, lw);
  rect(c, -5, -6.6, 10, 1.6, tint(p.m, -0.1), lw);
}, { pals: P('#d9784a', COL.blue, COL.white, COL.yellow) });

// ================================================================ FURNITURE & DECOR

def('desk', 160, 76, (c, p) => {
  const lw = 1.4;
  rect(c, -76, -71, 5, 71, p.d, lw);
  rect(c, -71, -71, 109, 22, tint(p.m, -0.1), lw);
  rect(c, 38, -71, 38, 71, p.m, lw);
  for (let i = 0; i < 3; i++) {
    rect(c, 41, -68 + i * 22.5, 32, 20, tint(p.m, 0.15), lw * 0.8);
    rrect(c, 51, -60 + i * 22.5, 12, 3, 1.5, COL.metal, lw * 0.7);
  }
  rrect(c, -80, -76, 160, 6, 1.5, tint(p.m, 0.1), lw);
}, {
  surfaces: [[-78, 78, -76]],
  pals: [{ m: COL.wood, d: COL.woodD }, { m: COL.white, d: COL.grey }, { m: '#9fc7e8', d: COL.greyD }, { m: '#e8d7b0', d: COL.woodD }],
});

def('bigDesk', 230, 80, (c, p) => {
  const lw = 1.5;
  rect(c, -110, -73, 50, 73, p.m, lw);
  rect(c, 60, -73, 50, 73, p.m, lw);
  for (const x of [-110, 60]) for (let i = 0; i < 3; i++) {
    rect(c, x + 4, -70 + i * 23.5, 42, 21, tint(p.m, 0.12), lw * 0.8);
    circle(c, x + 25, -59.5 + i * 23.5, 2.2, COL.yellow, lw * 0.7);
  }
  rect(c, -60, -73, 120, 40, tint(p.m, -0.12), lw);
  star(c, 0, -53, 9, COL.yellow, lw * 0.8);
  rrect(c, -115, -80, 230, 7, 2, tint(p.m, 0.18), lw);
}, { surfaces: [[-113, 113, -80]], pals: [{ m: '#9b5f35' }] });

def('officeChair', 56, 100, (c, p) => {
  const lw = 1.2;
  rect(c, -3, -46, 6, 28, COL.greyD, lw);
  rrect(c, -25, -18, 50, 5, 2.5, COL.dark, lw);
  for (const x of [-21, 0, 21]) { circle(c, x, -6, 5.5, COL.dark, lw); circle(c, x, -6, 2, COL.grey, 0); }
  rect(c, -3, -60, 6, 8, COL.greyD, lw);
  rrect(c, -20, -100, 40, 44, 9, p.m, lw);
  rrect(c, -14, -94, 28, 30, 6, tint(p.m, 0.18), 0);
  rrect(c, -25, -56, 50, 11, 5, p.m, lw);
}, { surfaces: [[-22, 22, -56]], pals: P(COL.blue, COL.red, COL.dark, COL.green, COL.purple, COL.orange, '#7b4a2e') });

def('simpleChair', 46, 92, (c, p) => {
  const lw = 1.2;
  rect(c, -18, -44, 5, 44, COL.woodD, lw);
  rect(c, 13, -44, 5, 44, COL.woodD, lw);
  rrect(c, -18, -92, 36, 30, 5, p.m, lw);
  rect(c, -4, -62, 8, 14, COL.woodD, lw);
  rrect(c, -22, -48, 44, 8, 3, p.m, lw);
}, { surfaces: [[-20, 20, -48]], pals: P(COL.red, COL.teal, COL.yellow, COL.blue) });

def('monitor', 56, 46, (c) => {
  const lw = 1.1;
  rrect(c, -12, -3, 24, 3, 1.5, COL.greyD, lw);
  rect(c, -3, -13, 6, 10, COL.greyD, lw);
  rrect(c, -28, -46, 56, 34, 2.5, COL.dark, lw);
  rect(c, -25, -43, 50, 28, '#9fd4f5', lw * 0.7);
  rect(c, -22, -40, 20, 12, COL.white, lw * 0.5);
  rect(c, 1, -40, 20, 5, COL.yellow, lw * 0.5);
  rect(c, 1, -33, 20, 5, COL.pink, lw * 0.5);
  rect(c, -22, -26, 43, 2.5, COL.blue, 0);
});

def('laptop', 40, 26, (c) => {
  const lw = 0.9;
  rrect(c, -16, -26, 32, 21, 1.5, COL.greyD, lw);
  rect(c, -13.5, -23.5, 27, 16, '#9fd4f5', lw * 0.6);
  circle(c, 0, -15.5, 3.5, COL.white, lw * 0.5);
  poly(c, [-20, 0, 20, 0, 17, -5, -17, -5], COL.greyL, lw);
});

def('deskLamp', 28, 42, (c, p) => {
  const lw = 1;
  ellipse(c, -4, -2, 9, 2.4, p.m, lw);
  tube(c, [-4, -3, 3, -21, -5, -33], 2.2, p.m, lw);
  circle(c, 3, -21, 2.2, COL.dark, lw * 0.8);
  ellipse(c, 2.5, -27.5, 5.5, 1.6, '#fff3a0', lw * 0.8, 0.5);
  poly(c, [-9, -38, -1, -41, 9, -30, 1, -25], p.m, lw);
}, { pals: P(COL.red, COL.teal, COL.yellow, COL.dark) });

function shelfBooks(c, r, x0, x1, y, maxH, lw) {
  const cols = [COL.red, COL.blue, COL.green, COL.yellow, COL.purple, COL.orange, COL.teal, COL.pink, COL.navy];
  let x = x0 + 1;
  while (x < x1 - 4) {
    if (r() < 0.18) { x += 8 + r() * 16; continue; }
    const w = 4 + r() * 4;
    if (x + w > x1 - 1) break;
    const h = Math.min(maxH - 3, maxH * 0.55 + r() * maxH * 0.35);
    const col = cols[Math.floor(r() * cols.length)];
    rect(c, x, y - h, w, h, col, lw);
    rect(c, x, y - h * 0.82, w, h * 0.08, tint(col, 0.55), 0);
    x += w;
  }
}

def('bookshelf', 90, 200, (c, p, seed) => {
  const lw = 1.4, r = mulberry32(seed);
  rect(c, -45, -200, 90, 200, p.m, lw);
  rect(c, -40, -196, 80, 188, tint(p.m, -0.3), lw);
  for (const y of [-56, -104, -152]) rect(c, -40, y, 80, 4, p.m, lw);
  for (const y of [-8, -56, -104, -152]) shelfBooks(c, r, -40, 40, y, 44, lw * 0.6);
}, { surfaces: [[-40, 40, -8], [-40, 40, -56], [-40, 40, -104], [-40, 40, -152], [-45, 45, -200]], pals: P(COL.wood, '#b07a4a') });

def('filingCabinet', 50, 132, (c, p) => {
  const lw = 1.3;
  rect(c, -25, -132, 50, 132, p.m, lw);
  for (let i = 0; i < 3; i++) {
    const y = -128 + i * 42.5;
    rrect(c, -21, y, 42, 39, 2, tint(p.m, 0.15), lw * 0.8);
    rrect(c, -9, y + 9, 18, 4, 2, COL.metal, lw * 0.7);
    rect(c, -6, y + 2.5, 12, 5, COL.white, lw * 0.5);
  }
}, { surfaces: [[-25, 25, -132]], pals: P(COL.grey, '#8fb3d9', '#b9c48a', COL.greyL) });

def('plant', 56, 120, (c, p) => {
  const lw = 1.2;
  const L = [[-1.15, 46], [1.15, 46], [-0.7, 62], [0.7, 62], [-0.25, 74], [0.3, 70], [0, 58]];
  L.forEach(([a, len], i) => leaf(c, 0, -40, len, 26, a, i % 2 ? COL.leaf : COL.leafD, lw));
  poly(c, [-17, 0, 17, 0, 21, -38, -21, -38], p.m, lw);
  rrect(c, -23, -44, 46, 8, 2, tint(p.m, -0.12), lw);
}, { pals: P('#d9784a', COL.white, COL.blue, COL.yellow, COL.teal) });

def('waterCooler', 40, 130, (c) => {
  const lw = 1.2;
  rect(c, -17, -90, 34, 90, COL.white, lw);
  rect(c, -12, -60, 24, 6, COL.greyL, lw * 0.7);
  rect(c, -8, -76, 5, 8, COL.blue, lw * 0.7);
  rect(c, 3, -76, 5, 8, COL.red, lw * 0.7);
  rect(c, -5, -94, 10, 5, COL.greyL, lw);
  rrect(c, -14, -128, 28, 36, 7, '#bfe3f7', lw);
  line(c, [-14, -116, 14, -116], lw * 0.6, '#6fb5dd');
  line(c, [-8, -124, -8, -98], lw * 0.8, COL.white);
});

def('copier', 100, 110, (c) => {
  const lw = 1.4;
  rect(c, -50, -70, 100, 70, COL.greyL, lw);
  rect(c, -46, -66, 92, 28, tint(COL.greyL, 0.3), lw * 0.7);
  rect(c, -46, -34, 92, 28, tint(COL.greyL, 0.3), lw * 0.7);
  rrect(c, -10, -55, 20, 4, 2, COL.greyD, lw * 0.6);
  rrect(c, -10, -23, 20, 4, 2, COL.greyD, lw * 0.6);
  rect(c, -48, -100, 96, 30, '#eceff2', lw);
  poly(c, [-48, -84, -64, -80, -64, -76, -48, -76], COL.greyL, lw);
  rect(c, 18, -96, 26, 10, COL.dark, lw * 0.7);
  circle(c, 24, -91, 1.8, COL.green, 0); circle(c, 30, -91, 1.8, COL.red, 0); circle(c, 36, -91, 1.8, COL.yellow, 0);
  rect(c, -50, -110, 100, 10, COL.grey, lw);
}, { surfaces: [[-50, 50, -110]] });

def('printer', 60, 34, (c) => {
  const lw = 1;
  rect(c, -14, -34, 28, 10, COL.white, lw * 0.7);
  rrect(c, -30, -26, 60, 26, 3, COL.greyL, lw);
  rect(c, -22, -12, 44, 4, COL.dark, lw * 0.7);
  circle(c, 22, -19, 1.8, COL.green, 0);
}, { surfaces: [[-30, -15, -26], [15, 30, -26]] });

def('sofa', 210, 85, (c, p) => {
  const lw = 1.5;
  rect(c, -95, -18, 8, 18, COL.woodD, lw);
  rect(c, 87, -18, 8, 18, COL.woodD, lw);
  rrect(c, -100, -85, 200, 45, 10, p.m, lw);
  rrect(c, -105, -50, 210, 32, 8, tint(p.m, -0.12), lw);
  for (const x of [-80, -26, 28]) rrect(c, x, -52, 52, 14, 5, tint(p.m, 0.12), lw);
  rrect(c, -108, -62, 24, 50, 10, p.m, lw);
  rrect(c, 84, -62, 24, 50, 10, p.m, lw);
}, { surfaces: [[-78, 78, -52], [-104, -88, -62], [88, 104, -62]], pals: P(COL.teal, COL.red, COL.purple, '#e2a03f') });

def('coffeeTable', 120, 42, (c, p) => {
  const lw = 1.3;
  rect(c, -54, -36, 6, 36, p.m, lw);
  rect(c, 48, -36, 6, 36, p.m, lw);
  rect(c, -50, -14, 100, 4, tint(p.m, 0.1), lw);
  rrect(c, -60, -42, 120, 6, 2, tint(p.m, 0.15), lw);
}, { surfaces: [[-58, 58, -42], [-47, 47, -14]], pals: P(COL.woodD) });

def('meetingTable', 520, 76, (c, p) => {
  const lw = 1.6;
  for (const x of [-160, 160]) {
    rect(c, x - 30, -6, 60, 6, tint(p.m, -0.2), lw);
    poly(c, [x - 14, -6, x + 14, -6, x + 8, -68, x - 8, -68], tint(p.m, -0.1), lw);
  }
  rrect(c, -260, -76, 520, 8, 3, p.m, lw);
}, { surfaces: [[-258, 258, -76]], pals: P(COL.wood) });

def('whiteboard', 220, 120, (c) => {
  const lw = 1.4;
  rect(c, -110, -120, 220, 112, COL.grey, lw);
  rect(c, -104, -114, 208, 100, COL.white, lw);
  rect(c, -90, -40, 14, 20, COL.red, lw * 0.6); rect(c, -72, -60, 14, 40, COL.blue, lw * 0.6); rect(c, -54, -50, 14, 30, COL.green, lw * 0.6);
  line(c, [-94, -20, -36, -20], lw * 0.8);
  c.beginPath();
  for (let i = 0; i < 4; i++) { const y = -98 + i * 14; c.moveTo(-20, y); for (let x = -20; x < 60 - i * 12; x += 6) c.quadraticCurveTo(x + 1.5, y - 3, x + 3, y), c.quadraticCurveTo(x + 4.5, y + 3, x + 6, y); }
  c.lineWidth = 1 * LWM; c.strokeStyle = COL.blue; c.stroke();
  c.beginPath(); c.ellipse(78, -78, 18, 12, 0.1, 0, TAU);
  c.strokeStyle = COL.red; c.lineWidth = 1.4 * LWM; c.stroke();
  rect(c, -95, -8, 190, 8, COL.greyL, lw);
}, { surfaces: [[-93, 93, -8]] });

def('clock', 46, 46, (c, p) => {
  const lw = 1.4;
  circle(c, 0, -23, 22, p.m, lw);
  circle(c, 0, -23, 17.5, COL.white, lw);
  c.beginPath();
  for (let i = 0; i < 12; i++) { const a = i / 12 * TAU, l = i % 3 === 0 ? 12.5 : 14.5; c.moveTo(Math.cos(a) * l, -23 + Math.sin(a) * l); c.lineTo(Math.cos(a) * 16, -23 + Math.sin(a) * 16); }
  c.lineWidth = 1 * LWM; c.strokeStyle = INK; c.stroke();
  line(c, [0, -23, 0, -36], lw * 1.1);
  line(c, [0, -23, 8, -18], lw * 1.1);
  circle(c, 0, -23, 1.6, COL.red, 0);
}, { pals: P(COL.red, COL.blue, COL.dark, COL.green) });

def('painting', 90, 70, (c, p, seed) => {
  const lw = 1.3, r = mulberry32(seed);
  rect(c, -45, -70, 90, 70, p.m, lw);
  clipRect(c, -39, -64, 78, 58);
  rect(c, -39, -64, 78, 58, COL.sky, 0);
  circle(c, 18 + r() * 10, -50, 8, COL.yellow, lw * 0.8);
  c.beginPath(); c.moveTo(-45, -6); c.quadraticCurveTo(-20 + r() * 10, -42, 10, -18); c.quadraticCurveTo(30, -34, 46, -10); c.lineTo(46, 0); c.lineTo(-45, 0); c.closePath();
  fs(c, COL.green, lw * 0.8);
  rect(c, -24, -26, 3, 10, COL.woodD, lw * 0.6); circle(c, -22.5, -30, 6, COL.leafD, lw * 0.6);
  c.restore();
  rect(c, -39, -64, 78, 58, null, lw);
}, { pals: P('#c9963c', COL.woodD, COL.dark) });

def('poster', 60, 80, (c, p) => {
  const lw = 1.2;
  rect(c, -30, -80, 60, 80, p.m, lw);
  poly(c, [-22, -18, -4, -52, 6, -36, 12, -44, 24, -18], COL.white, lw * 0.8);
  star(c, -10, -64, 6, COL.yellow, lw * 0.6);
  rect(c, -20, -12, 40, 4, COL.white, 0);
  circle(c, -25, -75, 1.6, COL.red, lw * 0.5); circle(c, 25, -75, 1.6, COL.red, lw * 0.5);
}, { pals: P(COL.purple, COL.teal, COL.orange, COL.navy) });

def('window', 170, 150, (c, p, seed) => {
  const lw = 1.5, r = mulberry32(seed);
  rect(c, -80, -150, 160, 138, COL.white, lw);
  clipRect(c, -72, -142, 144, 122);
  rect(c, -72, -142, 144, 122, COL.sky, 0);
  const cx = -40 + r() * 70, cy = -100 + r() * 30;
  blob(c, [[cx - 14, cy, 10], [cx, cy - 6, 13], [cx + 14, cy, 10]], COL.white, lw * 0.6);
  line(c, [-60, -60, -30, -130], 3, '#e3f5ff');
  line(c, [-48, -48, -26, -100], 2, '#e3f5ff');
  c.restore();
  rect(c, -72, -142, 144, 122, null, lw);
  rect(c, -3, -142, 6, 122, COL.white, lw * 0.8);
  rect(c, -72, -84, 144, 6, COL.white, lw * 0.8);
  rect(c, -90, -12, 180, 12, COL.white, lw);
}, { surfaces: [[-88, 88, -12]] });

def('ceilingLamp', 70, 60, (c, p) => {
  const lw = 1.2;
  line(c, [0, -60, 0, -24], lw);
  ellipse(c, 0, 1, 9, 3.5, '#fff3a0', lw * 0.8);
  c.beginPath(); c.ellipse(0, 0, 32, 26, 0, Math.PI, 0); c.closePath(); fs(c, p.m, lw);
  rect(c, -4, -30, 8, 5, COL.greyD, lw * 0.8);
}, { pals: P(COL.white, COL.orange, COL.teal, COL.red) });

def('kitchenCounter', 300, 112, (c, p) => {
  const lw = 1.4;
  rect(c, -146, -6, 292, 6, COL.dark, lw);
  rect(c, -150, -86, 300, 80, p.m, lw);
  for (let i = 0; i < 4; i++) {
    rrect(c, -146 + i * 74, -82, 70, 72, 3, tint(p.m, 0.15), lw * 0.8);
    rrect(c, -146 + i * 74 + (i % 2 ? 6 : 58), -60, 4, 18, 2, COL.metal, lw * 0.6);
  }
  rrect(c, -154, -92, 308, 7, 2, COL.grey, lw);
  rect(c, 20, -92, 60, 3, COL.metal, lw * 0.6);
  tube(c, [62, -92, 62, -110, 46, -110, 46, -104], 3, COL.metal, lw * 0.7);
}, { surfaces: [[-152, 152, -92]], pals: P('#7cc4b8', COL.white, '#e2a03f') });

def('upperCabinet', 300, 70, (c, p) => {
  const lw = 1.4;
  rect(c, -150, -70, 300, 70, p.m, lw);
  for (let i = 0; i < 4; i++) {
    rrect(c, -146 + i * 74, -66, 70, 62, 3, tint(p.m, 0.15), lw * 0.8);
    rrect(c, -146 + i * 74 + (i % 2 ? 6 : 58), -18, 4, 12, 2, COL.metal, lw * 0.6);
  }
}, { surfaces: [[-150, 150, -70]], pals: P('#7cc4b8', COL.white, '#e2a03f') });

def('fridge', 80, 185, (c) => {
  const lw = 1.4;
  rect(c, -34, -5, 10, 5, COL.dark, lw); rect(c, 24, -5, 10, 5, COL.dark, lw);
  rrect(c, -40, -185, 80, 180, 7, '#eef1f4', lw);
  line(c, [-40, -125, 40, -125], lw);
  rrect(c, 28, -170, 4.5, 32, 2, COL.metal, lw * 0.8);
  rrect(c, 28, -115, 4.5, 42, 2, COL.metal, lw * 0.8);
  circle(c, -20, -150, 4, COL.red, lw * 0.6);
  star(c, 0, -160, 5, COL.yellow, lw * 0.6);
  rect(c, -24, -110, 18, 22, COL.white, lw * 0.6);
  line(c, [-21, -104, -10, -104, -21, -99, -10, -99], lw * 0.4, COL.blue);
  heart(c, 5, -95, 4, COL.pink, lw * 0.6);
}, { surfaces: [[-38, 38, -185]] });

def('microwave', 54, 32, (c) => {
  const lw = 1.1;
  rrect(c, -27, -32, 54, 32, 3, COL.white, lw);
  rect(c, -23, -28, 32, 24, COL.dark, lw * 0.8);
  line(c, [-18, -10, -8, -24], 1.4, '#7b8594');
  rect(c, 13, -28, 10, 7, '#b9d9a8', lw * 0.6);
  for (let i = 0; i < 3; i++) circle(c, 18, -16 + i * 5, 1.6, COL.greyD, 0);
}, { surfaces: [[-27, 27, -32]] });

def('coffeeMachine', 32, 42, (c) => {
  const lw = 1.1;
  rect(c, -16, -42, 32, 10, COL.dark, lw);
  rect(c, 6, -32, 10, 28, COL.dark, lw);
  rect(c, -16, -4, 32, 4, COL.dark, lw);
  c.beginPath(); c.moveTo(-13, -24); c.lineTo(3, -24); c.lineTo(4, -6); c.quadraticCurveTo(-5, -2, -14, -6); c.closePath();
  fs(c, COL.glass, lw * 0.8);
  rect(c, -13.4, -14, 17, 7, '#6b4226', 0);
  rect(c, -15, -27, 20, 3, COL.dark, lw * 0.7);
  circle(c, 11, -24, 1.6, COL.red, 0);
});

def('fruitBowl', 36, 18, (c) => {
  const lw = 0.9;
  circle(c, -8, -10, 5.5, COL.orange, lw);
  circle(c, 5, -11, 5.5, COL.red, lw);
  circle(c, -1, -13, 5.5, COL.lime, lw);
  c.beginPath(); c.moveTo(-18, -9); c.quadraticCurveTo(-16, 0, 0, 0); c.quadraticCurveTo(16, 0, 18, -9); c.closePath();
  fs(c, COL.blue, lw);
});

def('vendingMachine', 96, 192, (c, p) => {
  const lw = 1.5;
  rect(c, -48, -192, 96, 192, p.m, lw);
  rect(c, -40, -178, 58, 130, '#2f4b72', lw);
  const snack = [COL.yellow, COL.orange, COL.green, COL.pink, COL.white, COL.purple, COL.teal];
  for (let r = 0; r < 5; r++) {
    rect(c, -40, -150 + r * 24, 58, 2, COL.metal, 0);
    for (let k = 0; k < 4; k++) rrect(c, -36 + k * 13.5, -168 + r * 24, 10, 16, 2, snack[(r * 4 + k) % snack.length], lw * 0.5);
  }
  rect(c, 24, -178, 18, 50, COL.dark, lw * 0.8);
  for (let i = 0; i < 6; i++) circle(c, 33, -168 + i * 7, 2, COL.white, 0);
  rect(c, -36, -38, 50, 20, COL.dark, lw);
  rect(c, 26, -110, 14, 20, COL.metal, lw * 0.7);
}, { surfaces: [[-48, 48, -192]], pals: P(COL.red) });

def('receptionDesk', 300, 110, (c, p) => {
  const lw = 1.6;
  rect(c, -145, -100, 290, 100, p.m, lw);
  rect(c, -145, -64, 290, 9, COL.yellow, lw * 0.8);
  circle(c, 0, -60, 20, COL.white, lw);
  star(c, 0, -61, 12, COL.orange, lw * 0.8);
  rrect(c, -150, -110, 300, 10, 4, COL.white, lw);
}, { surfaces: [[-148, 148, -110]], pals: P(COL.teal) });

def('door', 120, 224, (c, p) => {
  const lw = 1.6;
  rect(c, -60, -224, 120, 224, COL.white, lw);
  for (const x of [-52, 2]) {
    rect(c, x, -216, 50, 216, p.m, lw);
    rect(c, x + 8, -200, 34, 110, COL.glass, lw * 0.8);
    line(c, [x + 14, -130, x + 30, -190], 2, COL.white);
  }
  rrect(c, -10, -120, 4, 30, 2, COL.metal, lw * 0.7);
  rrect(c, 6, -120, 4, 30, 2, COL.metal, lw * 0.7);
}, { pals: P(COL.navy) });

def('logoSign', 230, 64, (c, p) => {
  const lw = 1.6;
  rrect(c, -115, -64, 230, 64, 14, p.m, lw);
  outlinedText(c, 'FIND-A-PIC CO.', 0, -31, 28, COL.white, 4);
}, { pals: P(COL.purple) });

def('coatRack', 60, 182, (c) => {
  const lw = 1.3;
  poly(c, [-24, 0, -3, -14, 3, -14, 24, 0], COL.woodD, lw);
  rect(c, -3, -172, 6, 160, COL.woodD, lw);
  tube(c, [-3, -160, -16, -168], 2.4, COL.woodD, lw * 0.8);
  tube(c, [3, -160, 16, -168], 2.4, COL.woodD, lw * 0.8);
  circle(c, 0, -174, 4, COL.woodD, lw);
  c.beginPath(); c.moveTo(-16, -166); c.lineTo(-26, -150); c.lineTo(-28, -88); c.lineTo(-6, -88); c.lineTo(-8, -150); c.closePath();
  fs(c, COL.red, lw);
  line(c, [-17, -150, -17, -95], lw * 0.6);
  ellipse(c, 16, -164, 12, 3, COL.dark, lw);
  rrect(c, 8, -178, 16, 14, 3, COL.dark, lw);
});

def('trashBin', 30, 42, (c, p) => {
  const lw = 1;
  poly(c, [-12, 0, 12, 0, 15, -36, -15, -36], p.m, lw);
  for (const x of [-6, 0, 6]) line(c, [x * 0.9, -4, x * 1.15, -32], lw * 0.6);
  rrect(c, -16.5, -41, 33, 5, 2, tint(p.m, -0.15), lw);
}, { surfaces: [[-15, 15, -41]], pals: P(COL.grey, COL.green, COL.blue) });

def('box', 52, 42, (c, p) => {
  const lw = 1.1;
  rect(c, -26, -42, 52, 42, p.m, lw);
  rect(c, -5, -42, 10, 16, tint(p.m, 0.35), lw * 0.6);
  line(c, [-26, -36, 26, -36], lw * 0.5);
  rect(c, 6, -20, 14, 10, COL.white, lw * 0.5);
}, { surfaces: [[-26, 26, -42]], pals: P('#d9a066', '#c99258', '#e3b07a') });

def('metalShelf', 160, 200, (c) => {
  const lw = 1.3;
  for (const y of [-10, -70, -130, -196]) rect(c, -80, y, 160, 4, COL.grey, lw);
  for (const x of [-80, 75]) rect(c, x, -200, 5, 200, COL.greyD, lw);
}, { surfaces: [[-75, 75, -10], [-75, 75, -70], [-75, 75, -130], [-80, 80, -196]] });

def('rug', 300, 10, (c, p) => {
  const lw = 1.2;
  ellipse(c, 0, -5, 150, 5, p.m, lw);
  c.beginPath(); c.ellipse(0, -5, 120, 3, 0, 0, TAU);
  c.strokeStyle = COL.white; c.lineWidth = 1.2 * LWM; c.stroke();
}, { pals: P(COL.red, COL.purple, COL.teal) });

def('globe', 36, 54, (c) => {
  const lw = 0.9;
  ellipse(c, 0, -2, 12, 2.5, COL.woodD, lw);
  rect(c, -1.5, -14, 3, 12, COL.woodD, lw);
  circle(c, 0, -33, 16, COL.blue, lw);
  blob(c, [[-6, -38, 5], [-2, -34, 4], [6, -26, 5]], COL.green, lw * 0.5);
  c.beginPath(); c.arc(0, -33, 19, Math.PI * 0.6, Math.PI * 1.85); c.lineWidth = 2 * LWM; c.strokeStyle = COL.woodD; c.stroke();
});

def('bookStack', 26, 16, (c) => {
  const lw = 0.8;
  rect(c, -12, -5, 24, 5, COL.red, lw);
  rect(c, -10, -10, 22, 5, COL.blue, lw);
  rect(c, -13, -15, 23, 5, COL.yellow, lw);
});

def('stairs', 220, 320, (c, p) => {
  const lw = 1.6;
  clipRect(c, -110, -320, 220, 320);
  const pts = [-110, 0];
  for (let i = 0; i < 10; i++) pts.push(-110 + i * 20, -28 * (i + 1), -90 + i * 20, -28 * (i + 1));
  pts.push(110, -280, 110, 0);
  poly(c, pts, p.m, lw);
  for (let i = 0; i < 10; i++) rect(c, -112 + i * 20, -28 * (i + 1), 22, 4, tint(p.m, 0.2), lw * 0.7);
  for (let i = 0; i < 10; i += 2) line(c, [-100 + i * 20, -28 * (i + 1), -100 + i * 20, -28 * (i + 1) - 50], lw * 1.2, COL.greyD);
  tube(c, [-100, -78, 100, -358], 3, COL.red, lw * 0.6);
  c.restore();
}, { surfaces: Array.from({ length: 10 }, (_, i) => [-109 + i * 20, -91 + i * 20, -28 * (i + 1)]), pals: P(COL.greyL) });

// ---------------------------------------------------------------- rooftop & outdoors

def('acUnit', 120, 72, (c) => {
  const lw = 1.4;
  rect(c, -52, -6, 10, 6, COL.dark, lw); rect(c, 42, -6, 10, 6, COL.dark, lw);
  rect(c, -60, -66, 120, 60, COL.greyL, lw);
  circle(c, -25, -36, 22, COL.grey, lw);
  for (let i = 0; i < 3; i++) { const a = i / 3 * TAU; ellipse(c, -25 + Math.cos(a) * 10, -36 + Math.sin(a) * 10, 10, 4, COL.white, lw * 0.6, a); }
  circle(c, -25, -36, 3, COL.dark, 0);
  for (let i = 0; i < 6; i++) line(c, [12, -56 + i * 8, 50, -56 + i * 8], lw * 0.7);
}, { surfaces: [[-58, 58, -66]] });

def('waterTank', 150, 182, (c) => {
  const lw = 1.5;
  for (const x of [-55, -20, 20, 55]) rect(c, x - 2.5, -72, 5, 72, COL.greyD, lw);
  line(c, [-55, -10, 55, -60, -55, -60, 55, -10], lw * 0.8, COL.greyD);
  rect(c, -62, -160, 124, 90, '#7fb7d9', lw);
  for (const y of [-140, -115, -90]) rect(c, -62, y, 124, 4, '#5f97bd', lw * 0.6);
  poly(c, [-68, -160, 68, -160, 0, -182], '#5f97bd', lw);
  for (let i = 0; i < 8; i++) line(c, [40, -160 + i * 11, 54, -160 + i * 11], lw * 0.6);
  line(c, [40, -160, 40, -72, 54, -72, 54, -160], lw * 0.8);
});

def('antenna', 60, 214, (c) => {
  const lw = 1.3;
  rect(c, -14, -8, 28, 8, COL.greyD, lw);
  rect(c, -3, -200, 6, 192, COL.grey, lw);
  rect(c, -25, -170, 50, 4, COL.grey, lw);
  rect(c, -18, -140, 36, 4, COL.grey, lw);
  rect(c, -12, -110, 24, 4, COL.grey, lw);
  circle(c, 0, -205, 6, COL.red, lw);
});

def('dish', 80, 92, (c) => {
  const lw = 1.3;
  rect(c, -12, -6, 24, 6, COL.greyD, lw);
  rect(c, -4, -42, 8, 36, COL.grey, lw);
  ellipse(c, 0, -62, 34, 16, COL.white, lw, -0.5);
  line(c, [0, -62, 20, -88], lw);
  circle(c, 20, -88, 3, COL.red, lw * 0.8);
});

def('roofShed', 150, 112, (c) => {
  const lw = 1.5;
  rect(c, -70, -100, 140, 100, COL.tan, lw);
  rect(c, -22, -82, 44, 82, COL.blue, lw);
  circle(c, 13, -42, 2.5, COL.yellow, lw * 0.6);
  rect(c, 34, -80, 24, 16, COL.greyL, lw * 0.8);
  rect(c, -75, -112, 150, 12, COL.greyD, lw);
}, { surfaces: [[-75, 75, -112]] });

def('roofSign', 440, 124, (c) => {
  const lw = 2;
  for (const x of [-170, 170]) { rect(c, x - 5, -44, 10, 44, COL.greyD, lw); }
  line(c, [-170, -4, -120, -40, -70, -4, -20, -40, 30, -4, 80, -40, 130, -4, 170, -40], lw * 0.8, COL.greyD);
  rrect(c, -220, -124, 440, 82, 12, COL.white, lw);
  outlinedText(c, 'FIND-A-PIC', 0, -83, 64, null, 7, [COL.red, COL.orange, COL.yellow, COL.green, COL.teal, COL.blue, COL.purple, COL.pink, COL.red, COL.orange]);
}, { surfaces: [[-215, 215, -124]] });

def('tree', 260, 360, (c, p, seed) => {
  const lw = 2.2;
  c.beginPath(); c.moveTo(-22, 0); c.quadraticCurveTo(-12, -60, -14, -150); c.lineTo(14, -150); c.quadraticCurveTo(12, -60, 22, 0); c.closePath();
  fs(c, COL.woodD, lw);
  blob(c, [[0, -230, 85], [-70, -190, 60], [70, -190, 60], [-45, -270, 60], [45, -275, 60], [0, -300, 55], [-90, -150, 40], [90, -150, 40]], p.leaf, lw);
  const r = mulberry32(seed);
  for (let i = 0; i < 12; i++) circle(c, (r() - 0.5) * 170, -170 - r() * 140, 7, p.dot, lw * 0.6);
}, { pals: [{ leaf: COL.leaf, dot: COL.red }, { leaf: '#56b56a', dot: COL.yellow }] });

def('bush', 140, 72, (c, p, seed) => {
  const lw = 1.8, r = mulberry32(seed);
  blob(c, [[-45, -30, 30], [0, -40, 40], [45, -30, 30]], COL.leaf, lw);
  for (let i = 0; i < 7; i++) { const x = (r() - 0.5) * 110, y = -16 - r() * 44; circle(c, x, y, 5, p.m, lw * 0.5); circle(c, x, y, 1.8, COL.yellow, 0); }
}, { pals: P(COL.pink, COL.white, COL.red) });

def('bench', 160, 70, (c, p) => {
  const lw = 1.5;
  rect(c, -68, -66, 5, 32, COL.dark, lw); rect(c, 63, -66, 5, 32, COL.dark, lw);
  rect(c, -70, -28, 8, 28, COL.dark, lw); rect(c, 62, -28, 8, 28, COL.dark, lw);
  rect(c, -78, -70, 156, 8, p.m, lw);
  rect(c, -78, -58, 156, 8, p.m, lw);
  rect(c, -80, -36, 160, 8, p.m, lw);
}, { surfaces: [[-78, 78, -36]], pals: P(COL.wood, COL.green) });

def('streetLamp', 60, 300, (c) => {
  const lw = 1.6;
  rect(c, -12, -14, 24, 14, COL.dark, lw);
  rect(c, -4, -262, 8, 250, COL.dark, lw);
  ellipse(c, 0, -258, 18, 8, '#fff3a0', lw);
  poly(c, [-22, -262, 22, -262, 10, -290, -10, -290], COL.dark, lw);
  circle(c, 0, -294, 4, COL.dark, lw);
});

def('mailbox', 44, 114, (c, p) => {
  const lw = 1.3;
  rect(c, -4, -72, 8, 72, COL.woodD, lw);
  c.beginPath(); c.moveTo(-20, -70); c.lineTo(-20, -92); c.arc(0, -92, 20, Math.PI, 0); c.lineTo(20, -70); c.closePath();
  fs(c, p.m, lw);
  rect(c, 20, -104, 3, 24, COL.red, lw * 0.7);
  rect(c, 23, -104, 10, 8, COL.red, lw * 0.7);
  rect(c, -10, -86, 20, 3, COL.dark, 0);
}, { pals: P(COL.blue) });

def('hydrant', 32, 48, (c) => {
  const lw = 1.2;
  rect(c, -12, -6, 24, 6, COL.red, lw);
  rrect(c, -9, -38, 18, 32, 3, COL.red, lw);
  rect(c, -15, -28, 6, 8, COL.red, lw); rect(c, 9, -28, 6, 8, COL.red, lw);
  c.beginPath(); c.arc(0, -38, 9, Math.PI, 0); c.closePath(); fs(c, COL.red, lw);
  rect(c, -2.5, -51, 5, 5, COL.red, lw);
  rect(c, -11, -40, 22, 4, tint(COL.red, -0.15), lw);
});

def('car', 290, 112, (c, p) => {
  const lw = 2;
  c.beginPath();
  c.moveTo(-140, -24); c.lineTo(-140, -52); c.quadraticCurveTo(-138, -62, -120, -64);
  c.lineTo(-80, -66); c.lineTo(-50, -104); c.quadraticCurveTo(-45, -110, -35, -110);
  c.lineTo(45, -110); c.quadraticCurveTo(55, -110, 62, -102); c.lineTo(95, -66);
  c.lineTo(128, -62); c.quadraticCurveTo(142, -60, 144, -46); c.lineTo(144, -24); c.closePath();
  fs(c, p.m, lw);
  poly(c, [-70, -68, -45, -100, -8, -100, -8, -68], COL.glass, lw);
  poly(c, [2, -68, 2, -100, 42, -100, 56, -96, 80, -68], COL.glass, lw);
  line(c, [-3, -66, -3, -28], lw * 0.8);
  rrect(c, -30, -58, 14, 4, 2, COL.metal, lw * 0.6);
  rrect(c, 20, -58, 14, 4, 2, COL.metal, lw * 0.6);
  ellipse(c, 138, -50, 5, 7, COL.yellow, lw * 0.8);
  rect(c, -142, -52, 6, 10, COL.red, lw * 0.8);
  rect(c, -144, -30, 290, 8, COL.greyD, lw);
  for (const x of [-85, 85]) { circle(c, x, -22, 22, COL.dark, lw); circle(c, x, -22, 10, COL.metal, lw * 0.8); }
}, { surfaces: [[-35, 45, -110]], pals: P(COL.red, COL.yellow, COL.teal, COL.blue) });

def('balloon', 140, 192, (c, p) => {
  const lw = 1.8;
  line(c, [-16, -56, -12, -28], lw * 0.7); line(c, [16, -56, 12, -28], lw * 0.7);
  c.beginPath(); c.moveTo(-16, -55); c.bezierCurveTo(-74, -95, -72, -190, 0, -190); c.bezierCurveTo(72, -190, 74, -95, 16, -55); c.closePath();
  fs(c, p.a, 0);
  c.save(); c.clip();
  rect(c, -46, -192, 18, 140, p.b, 0); rect(c, -9, -192, 18, 140, p.b, 0); rect(c, 28, -192, 18, 140, p.b, 0);
  c.restore();
  c.beginPath(); c.moveTo(-16, -55); c.bezierCurveTo(-74, -95, -72, -190, 0, -190); c.bezierCurveTo(72, -190, 74, -95, 16, -55); c.closePath();
  fs(c, null, lw);
  rrect(c, -14, -28, 28, 26, 3, COL.wood, lw);
  line(c, [-14, -18, 14, -18], lw * 0.5); line(c, [-14, -10, 14, -10], lw * 0.5);
}, { pals: [{ a: COL.red, b: COL.yellow }, { a: COL.blue, b: COL.white }] });

def('bird', 18, 8, (c) => {
  c.beginPath(); c.moveTo(-9, -6); c.quadraticCurveTo(-4, -9, 0, -3); c.quadraticCurveTo(4, -9, 9, -6);
  c.lineWidth = 1.6 * LWM; c.strokeStyle = INK; c.stroke();
});

def('cloud', 240, 130, (c, p, seed) => {
  const r = mulberry32(seed), circles = [];
  const n = 4 + Math.floor(r() * 3);
  for (let i = 0; i < n; i++) {
    const t = i / (n - 1), rad = 26 + Math.sin(t * Math.PI) * 26 + r() * 8;
    circles.push([-80 + t * 160, -rad - 2 + r() * 4, rad]);
  }
  blob(c, circles, COL.white, 2.2);
});

def('sun', 160, 160, (c) => {
  const lw = 2.5;
  c.save(); c.translate(0, -80);
  c.beginPath();
  for (let i = 0; i < 12; i++) {
    const a = i / 12 * TAU, a1 = a - 0.13, a2 = a + 0.13;
    c.moveTo(Math.cos(a1) * 52, Math.sin(a1) * 52); c.lineTo(Math.cos(a) * 78, Math.sin(a) * 78); c.lineTo(Math.cos(a2) * 52, Math.sin(a2) * 52); c.closePath();
  }
  fs(c, COL.orange, lw);
  circle(c, 0, 0, 50, COL.yellow, lw);
  circle(c, -16, -8, 4, INK, 0); circle(c, 16, -8, 4, INK, 0);
  c.beginPath(); c.arc(0, 4, 20, 0.2 * Math.PI, 0.8 * Math.PI); c.lineWidth = lw * LWM; c.strokeStyle = INK; c.stroke();
  c.restore();
});

// ---------------------------------------------------------------- icons for the HUD
export function drawIcon(cv, name, pal) {
  const a = ART[name], c = cv.getContext('2d');
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.clearRect(0, 0, cv.width, cv.height);
  const pad = 0.1, s = Math.min(cv.width * (1 - 2 * pad) / a.w, cv.height * (1 - 2 * pad) / a.h);
  c.translate(cv.width / 2, cv.height / 2 + (a.h * s) / 2);
  c.scale(s, s);
  c.lineJoin = 'round'; c.lineCap = 'round';
  setLineScale(Math.max(1, 1.6 / (s * 0.55)));
  a.draw(c, pal ?? (a.pals ? a.pals[0] : null), 1);
  setLineScale(1);
}
