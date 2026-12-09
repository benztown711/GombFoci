/** Kleine Klänge per WebAudio, ohne Audiodateien (plattform: Ladezeit) */
let ctx: AudioContext | null = null;
let enabled = true;

export function setSound(on: boolean): void {
  enabled = on;
}

/** Muss nach einer Nutzeraktion aufgerufen werden (iOS) */
export function unlockAudio(): void {
  if (!ctx) {
    const AC =
      window.AudioContext ??
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') void ctx.resume();
}

function tone(freq: number, dur: number, type: OscillatorType, gain: number, delay = 0): void {
  if (!enabled || !ctx) return;
  const t0 = ctx.currentTime + delay;
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t0);
  g.gain.setValueAtTime(gain, t0);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  o.connect(g).connect(ctx.destination);
  o.start(t0);
  o.stop(t0 + dur + 0.02);
}

function noise(dur: number, gain: number, delay = 0, filter = 1200): void {
  if (!enabled || !ctx) return;
  const t0 = ctx.currentTime + delay;
  const buf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * dur), ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length);
  const src = ctx.createBufferSource();
  src.buffer = buf;
  const f = ctx.createBiquadFilter();
  f.type = 'bandpass';
  f.frequency.value = filter;
  const g = ctx.createGain();
  g.gain.value = gain;
  src.connect(f).connect(g).connect(ctx.destination);
  src.start(t0);
}

export const sfx = {
  flick: () => tone(900, 0.06, 'triangle', 0.25),
  clack: (speed: number) =>
    tone(1400 + Math.random() * 300, 0.04, 'square', Math.min(0.18, speed / 600)),
  whistle: () => {
    tone(2100, 0.18, 'sine', 0.15);
    tone(2350, 0.32, 'sine', 0.15, 0.2);
  },
  goal: () => {
    noise(1.6, 0.35, 0, 900);
    [523, 659, 784].forEach((f, i) => tone(f, 0.5, 'triangle', 0.12, 0.1 + i * 0.12));
  },
  foul: () => tone(300, 0.25, 'sawtooth', 0.12),
  beep: (last: boolean) => tone(last ? 1320 : 880, 0.09, 'sine', 0.12),
};
