"use client";

/** Sons curtos gerados com WebAudio (sem arquivos) + vibração. Mudo por padrão. */
let ctx: AudioContext | null = null;

function tone(freq: number, dur: number, when = 0, type: OscillatorType = "sine", gain = 0.06) {
  try {
    ctx ??= new AudioContext();
    const t = ctx.currentTime + when;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, t);
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(ctx.destination);
    o.start(t);
    o.stop(t + dur);
  } catch {}
}

export const sfx = {
  tick: (on: boolean) => on && tone(1200, 0.03, 0, "square", 0.02),
  win: (on: boolean) => on && [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.18, i * 0.09, "triangle")),
  lose: (on: boolean) => on && [330, 262].forEach((f, i) => tone(f, 0.22, i * 0.15, "sine")),
  open: (on: boolean) => on && tone(220, 0.25, 0, "sawtooth", 0.03),
};

export function vibrate(pattern: number | number[]) {
  try {
    navigator.vibrate?.(pattern);
  } catch {}
}

export async function confetti(colors = ["#8B5CF6", "#F5B83D", "#34D399", "#FFFFFF"]) {
  const { default: c } = await import("canvas-confetti");
  c({ particleCount: 90, spread: 75, origin: { y: 0.6 }, colors, disableForReducedMotion: true });
}
