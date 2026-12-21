type SoundName = "tap" | "reveal" | "tick" | "elimination" | "victory" | "hide";

let ctx: AudioContext | null = null;

/** Creates or resumes the shared AudioContext. Must be called from a user gesture at least once. */
function getContext(): AudioContext | null {
  if (typeof window === "undefined") return null;
  const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctor) return null;
  if (!ctx) ctx = new Ctor();
  if (ctx.state === "suspended") void ctx.resume();
  return ctx;
}

function tone(
  c: AudioContext,
  opts: { freq: number; duration: number; type?: OscillatorType; gain?: number; when?: number; slideTo?: number },
) {
  const start = c.currentTime + (opts.when ?? 0);
  const osc = c.createOscillator();
  const amp = c.createGain();
  osc.type = opts.type ?? "sine";
  osc.frequency.setValueAtTime(opts.freq, start);
  if (opts.slideTo) osc.frequency.exponentialRampToValueAtTime(opts.slideTo, start + opts.duration);
  amp.gain.setValueAtTime(0.0001, start);
  amp.gain.exponentialRampToValueAtTime(opts.gain ?? 0.2, start + 0.01);
  amp.gain.exponentialRampToValueAtTime(0.0001, start + opts.duration);
  osc.connect(amp).connect(c.destination);
  osc.start(start);
  osc.stop(start + opts.duration + 0.02);
}

function noiseBurst(c: AudioContext, duration: number, gain: number, when = 0) {
  const length = Math.floor(c.sampleRate * duration);
  const buffer = c.createBuffer(1, length, c.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
  const src = c.createBufferSource();
  const amp = c.createGain();
  amp.gain.value = gain;
  src.buffer = buffer;
  src.connect(amp).connect(c.destination);
  src.start(c.currentTime + when);
}

const PLAYERS: Record<SoundName, (c: AudioContext) => void> = {
  tap: (c) => tone(c, { freq: 880, duration: 0.05, type: "triangle", gain: 0.12 }),
  hide: (c) => tone(c, { freq: 360, duration: 0.07, type: "sine", gain: 0.08 }),
  reveal: (c) => {
    tone(c, { freq: 440, duration: 0.18, type: "sine", gain: 0.16, slideTo: 880 });
    tone(c, { freq: 1320, duration: 0.25, type: "triangle", gain: 0.06, when: 0.08 });
  },
  tick: (c) => tone(c, { freq: 1900, duration: 0.04, type: "square", gain: 0.05 }),
  elimination: (c) => {
    tone(c, { freq: 220, duration: 0.6, type: "sawtooth", gain: 0.12, slideTo: 55 });
    noiseBurst(c, 0.25, 0.08, 0.05);
  },
  victory: (c) => {
    [523, 659, 784, 1046].forEach((f, i) =>
      tone(c, { freq: f, duration: 0.35, type: "triangle", gain: 0.16, when: i * 0.12 }),
    );
    tone(c, { freq: 523, duration: 1.2, type: "sine", gain: 0.1, when: 0.5 });
  },
};

/** Plays a named sound. No-ops when audio is unavailable or disabled by the caller. */
export function playSound(name: SoundName, enabled: boolean): void {
  if (!enabled) return;
  const c = getContext();
  if (!c) return;
  try {
    PLAYERS[name](c);
  } catch {
    // Audio is decorative; never let it break gameplay.
  }
}
