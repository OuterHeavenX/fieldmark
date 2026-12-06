/** Tiny synthesized sound set (Web Audio). No audio files, respects mute. */
let ctx: AudioContext | null = null;
export let muted = false;
export function setMuted(m: boolean) { muted = m; }

function ac(): AudioContext | null {
  if (muted) return null;
  try {
    ctx ??= new (window.AudioContext || (window as any).webkitAudioContext)();
    if (ctx.state === 'suspended') void ctx.resume();
    return ctx;
  } catch { return null; }
}

function tone(freq: number, start: number, dur: number, type: OscillatorType = 'sine', vol = 0.12) {
  const c = ac(); if (!c) return;
  const o = c.createOscillator(); const g = c.createGain();
  o.type = type; o.frequency.value = freq;
  const t = c.currentTime + start;
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(c.destination);
  o.start(t); o.stop(t + dur + 0.05);
}

export const sfx = {
  tap() { tone(660, 0, 0.06, 'triangle', 0.05); },
  probe() { tone(520, 0, 0.08, 'square', 0.05); tone(780, 0.05, 0.1, 'triangle', 0.06); },
  hurt() { tone(160, 0, 0.18, 'sawtooth', 0.07); },
  brace() { tone(300, 0, 0.12, 'triangle', 0.08); tone(450, 0.06, 0.12, 'triangle', 0.06); },
  attune() { [523, 659, 784].forEach((f, i) => tone(f, i * 0.07, 0.25, 'sine', 0.07)); },
  capture() { [523, 659, 784, 1046].forEach((f, i) => tone(f, i * 0.09, 0.35, 'triangle', 0.08)); },
  fail() { tone(330, 0, 0.12, 'square', 0.05); tone(247, 0.1, 0.2, 'square', 0.05); },
  /** A happy little purr-chirp for petting. */
  pet() { [660, 880, 990].forEach((f, i) => tone(f, i * 0.07, 0.12, 'sine', 0.05)); },
  /** The rare-signal tell: three short chimes. */
  chimes() { [1318, 1318, 1318].forEach((f, i) => tone(f, i * 0.22, 0.14, 'sine', 0.06)); },
  /** Triumphant: a rising fanfare that lands on a bright major chord. */
  fanfare() {
    [[392, 0], [392, 0.12], [523, 0.24], [659, 0.42]].forEach(([f, t]) => tone(f, t, 0.16, 'square', 0.045));
    [523, 659, 784, 1046].forEach((f) => tone(f, 0.62, 0.9, 'triangle', 0.06));
    tone(1568, 0.66, 0.5, 'sine', 0.03);
  },
  levelUp() { [392, 523, 659, 784, 1046].forEach((f, i) => tone(f, i * 0.08, 0.3, 'triangle', 0.07)); },
};
