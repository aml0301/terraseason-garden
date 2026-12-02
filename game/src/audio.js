// Tiny WebAudio synth: no audio files, no network. Silent until first input.
let ctx = null;
function ensure() {
  if (!ctx) { try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { ctx = null; } }
  if (ctx && ctx.state === 'suspended') ctx.resume();
  return ctx;
}
function tone(freq, dur, type, gain, slide) {
  const c = ensure(); if (!c) return;
  const o = c.createOscillator(), g = c.createGain();
  o.type = type; o.frequency.value = freq;
  if (slide) o.frequency.exponentialRampToValueAtTime(slide, c.currentTime + dur);
  g.gain.setValueAtTime(gain, c.currentTime);
  g.gain.exponentialRampToValueAtTime(0.001, c.currentTime + dur);
  o.connect(g).connect(c.destination); o.start(); o.stop(c.currentTime + dur);
}
export const sfx = {
  plant() { tone(320, 0.12, 'triangle', 0.12, 520); },
  water() { tone(700, 0.25, 'sine', 0.1, 300); },
  harvest() { tone(523, 0.1, 'square', 0.08); setTimeout(() => tone(784, 0.14, 'square', 0.08), 80); },
  denied() { tone(160, 0.15, 'sawtooth', 0.06); },
  day() { tone(392, 0.15, 'triangle', 0.1); setTimeout(() => tone(587, 0.2, 'triangle', 0.1), 120); },
};
