// Alle Effekte werden mit der Web Audio API erzeugt – keine Audiodateien nötig.

let ctx: AudioContext | null = null;
let master: GainNode;
let noiseBuffer: AudioBuffer;
let volume = 0.7;
let enabled = true;

export function configureSound(on: boolean, level: number) {
  enabled = on;
  volume = level;
  if (master) master.gain.value = volume;
}

/** Muss aus einer Nutzergeste heraus aufgerufen werden (iOS/Android). */
export function unlockSound() {
  if (!ctx) {
    ctx = new AudioContext();
    master = ctx.createGain();
    master.gain.value = volume;
    master.connect(ctx.destination);
    noiseBuffer = ctx.createBuffer(1, ctx.sampleRate * 0.4, ctx.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  }
  if (ctx.state !== 'running') void ctx.resume();
}

function envelope(at: number, peak: number, length: number) {
  const gain = ctx!.createGain();
  gain.gain.setValueAtTime(0.0001, at);
  gain.gain.exponentialRampToValueAtTime(peak, at + 0.006);
  gain.gain.exponentialRampToValueAtTime(0.0001, at + length);
  gain.connect(master);
  return gain;
}

function noise(delay: number, from: number, to: number, peak: number, length: number) {
  const at = ctx!.currentTime + delay;
  const source = ctx!.createBufferSource();
  source.buffer = noiseBuffer;
  const filter = ctx!.createBiquadFilter();
  filter.type = 'bandpass';
  filter.Q.value = 0.9;
  filter.frequency.setValueAtTime(from, at);
  filter.frequency.exponentialRampToValueAtTime(to, at + length);
  source.connect(filter).connect(envelope(at, peak, length));
  source.start(at);
  source.stop(at + length);
}

function tone(delay: number, type: OscillatorType, from: number, to: number, peak: number, length: number) {
  const at = ctx!.currentTime + delay;
  const osc = ctx!.createOscillator();
  osc.type = type;
  osc.frequency.setValueAtTime(from, at);
  osc.frequency.exponentialRampToValueAtTime(to, at + length);
  osc.connect(envelope(at, peak, length));
  osc.start(at);
  osc.stop(at + length);
}

const ready = () => enabled && ctx !== null;

export const sfx = {
  deal() {
    if (!ready()) return;
    for (let i = 0; i < 14; i++) noise(i * 0.045, 2600, 1100, 0.22, 0.06);
  },
  draw() {
    if (!ready()) return;
    noise(0, 1400, 4200, 0.3, 0.09);
  },
  recycle() {
    if (!ready()) return;
    for (let i = 0; i < 8; i++) noise(i * 0.028, 900 + i * 260, 2000 + i * 260, 0.18, 0.05);
  },
  place() {
    if (!ready()) return;
    noise(0, 2400, 700, 0.3, 0.07);
    tone(0, 'sine', 190, 90, 0.28, 0.08);
  },
  foundation(rank: number) {
    if (!ready()) return;
    const freq = 392 * 2 ** (rank / 12);
    noise(0, 2400, 900, 0.18, 0.05);
    tone(0.01, 'triangle', freq, freq, 0.25, 0.22);
    tone(0.01, 'sine', freq * 2, freq * 2, 0.08, 0.18);
  },
  invalid() {
    if (!ready()) return;
    tone(0, 'square', 150, 110, 0.07, 0.14);
  },
  hint() {
    if (!ready()) return;
    tone(0, 'sine', 880, 880, 0.14, 0.12);
    tone(0.1, 'sine', 1175, 1175, 0.14, 0.18);
  },
  click() {
    if (!ready()) return;
    tone(0, 'sine', 620, 420, 0.14, 0.05);
  },
  win() {
    if (!ready()) return;
    [523, 659, 784, 1047, 784, 1047, 1319].forEach((f, i) => {
      tone(i * 0.12, 'triangle', f, f, 0.26, i === 6 ? 0.9 : 0.2);
      tone(i * 0.12, 'sine', f / 2, f / 2, 0.12, 0.2);
    });
  },
};
