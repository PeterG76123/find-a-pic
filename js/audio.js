// Tiny synthesised sound effects (no audio files needed).
let ac = null, master = null;
let enabled = localStorage.getItem('fap.sound') !== 'off';

export const soundOn = () => enabled;
export function setSound(on) {
  enabled = on;
  try { localStorage.setItem('fap.sound', on ? 'on' : 'off'); } catch { /* ignore */ }
}

function ctx() {
  if (!ac) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ac = new AC();
    master = ac.createGain(); master.gain.value = 0.6; master.connect(ac.destination);
  }
  if (ac.state === 'suspended') ac.resume();
  return ac;
}

// Call from a user gesture so mobile browsers allow audio.
export function unlockAudio() { if (enabled) ctx(); }

function tone(freq, at, dur, type = 'sine', vol = 0.2, slideTo = 0) {
  const a = ctx(); if (!a) return;
  const t = a.currentTime + at;
  const o = a.createOscillator(), g = a.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(master);
  o.start(t); o.stop(t + dur + 0.05);
}

export const sfx = {
  found() { if (!enabled) return; tone(988, 0, 0.12, 'triangle', 0.28); tone(1480, 0.07, 0.25, 'triangle', 0.24); },
  miss() { if (!enabled) return; tone(200, 0, 0.22, 'square', 0.07, 110); },
  set() { if (!enabled) return; [784, 988, 1175, 1568].forEach((f, i) => tone(f, i * 0.08, 0.22, 'triangle', 0.22)); },
  win() {
    if (!enabled) return;
    [523, 659, 784, 1047, 784, 1047, 1319].forEach((f, i) => tone(f, i * 0.12, i === 6 ? 0.7 : 0.2, 'triangle', 0.25));
  },
  hint() { if (!enabled) return; tone(660, 0, 0.5, 'sine', 0.18, 1320); tone(990, 0.1, 0.4, 'sine', 0.1, 1980); },
  click() { if (!enabled) return; tone(520, 0, 0.06, 'sine', 0.15); },
};
