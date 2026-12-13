// Synthesized battle sounds — select tick, march step, sword clang,
// bow shot, heal chime, victory horn. No audio files.

let ctx = null;
export function wakeAudio() {
  if (!ctx) { try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { ctx = null; } }
  if (ctx && ctx.state === 'suspended') ctx.resume();
}

function tone(freq, dur, type = 'sine', gain = 0.1, slideTo = null, delay = 0) {
  if (!ctx) return;
  const t = ctx.currentTime + delay;
  const osc = ctx.createOscillator(), g = ctx.createGain();
  osc.type = type; osc.frequency.setValueAtTime(freq, t);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
  g.gain.setValueAtTime(gain, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  osc.connect(g).connect(ctx.destination);
  osc.start(t); osc.stop(t + dur);
}

export const sfx = {
  select() { tone(880, 0.06, 'sine', 0.06); },
  move()   { tone(220, 0.09, 'triangle', 0.09, 160); tone(220, 0.09, 'triangle', 0.09, 160, 0.11); },
  attack() { tone(1400, 0.14, 'sawtooth', 0.07, 500); tone(320, 0.18, 'square', 0.06, 140, 0.03); },
  heal()   { [659, 880, 1174].forEach((f, i) => tone(f, 0.2, 'sine', 0.09, null, i * 0.09)); },
  wait()   { tone(520, 0.08, 'sine', 0.05); },
  turn()   { tone(392, 0.16, 'triangle', 0.1); tone(523, 0.22, 'triangle', 0.1, null, 0.13); },
  victory(){ [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.34, 'triangle', 0.12, null, i * 0.14)); },
  defeat() { [392, 330, 262].forEach((f, i) => tone(f, 0.4, 'triangle', 0.11, null, i * 0.2)); },
};
