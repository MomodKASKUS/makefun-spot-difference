// Tiny WebAudio synth: no audio files, every sound is a few oscillators.
// The context is created lazily on the first user gesture (browser policy),
// and everything no-ops until then, so screenshots and autoplay stay silent.

let ctx = null;
let muted = false;

export function setMuted(value) { muted = value; }
export function isMuted() { return muted; }

export function unlockAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (AC) ctx = new AC();
}

function tone(freq, at, dur, type = 'sine', gain = 0.16) {
  if (!ctx || muted) return;
  const t0 = ctx.currentTime + at;
  const osc = ctx.createOscillator();
  const amp = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  amp.gain.setValueAtTime(0, t0);
  amp.gain.linearRampToValueAtTime(gain, t0 + 0.015);
  amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(amp).connect(ctx.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

export const sfx = {
  found(streak = 0) {
    // A rising two-note chime; longer streaks climb the scale.
    const base = 660 * Math.pow(2, Math.min(streak, 6) / 12);
    tone(base, 0, 0.22, 'sine', 0.18);
    tone(base * 1.5, 0.09, 0.3, 'sine', 0.16);
    tone(base * 2, 0.18, 0.34, 'triangle', 0.1);
  },
  wrong() {
    tone(196, 0, 0.18, 'square', 0.05);
    tone(147, 0.08, 0.24, 'square', 0.05);
  },
  hint() {
    tone(1180, 0, 0.16, 'sine', 0.1);
    tone(1560, 0.12, 0.24, 'sine', 0.09);
  },
  click() { tone(520, 0, 0.08, 'triangle', 0.08); },
  win() {
    [523, 659, 784, 1047, 784, 1047].forEach((f, i) => tone(f, i * 0.13, 0.42, 'triangle', 0.15));
  },
  lose() {
    [392, 330, 262].forEach((f, i) => tone(f, i * 0.18, 0.4, 'sine', 0.13));
  },
};
