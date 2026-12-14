// Lantern Tide — synthesized sound. No audio files: every splash, pluck
// and chime is built from oscillators and filtered noise with WebAudio.

let ctx = null;
let muted = false;

export function ensureAudio() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (AC) ctx = new AC();
  }
  if (ctx && ctx.state === "suspended") ctx.resume();
  return ctx;
}

export function toggleMute() {
  muted = !muted;
  return muted;
}
export function isMuted() { return muted; }

function tone(freq, dur, { type = "sine", gain = 0.12, slide = 0, delay = 0 } = {}) {
  if (!ctx || muted) return;
  const t0 = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const amp = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t0 + dur);
  amp.gain.setValueAtTime(0, t0);
  amp.gain.linearRampToValueAtTime(gain, t0 + 0.012);
  amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(amp).connect(ctx.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

function noiseBurst(dur, { gain = 0.1, freq = 900, q = 0.8, delay = 0 } = {}) {
  if (!ctx || muted) return;
  const t0 = ctx.currentTime + delay;
  const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = "bandpass";
  filter.frequency.value = freq;
  filter.Q.value = q;
  const amp = ctx.createGain();
  amp.gain.value = gain;
  src.connect(filter).connect(amp).connect(ctx.destination);
  src.start(t0);
}

export const sfx = {
  cast() { noiseBurst(0.35, { gain: 0.05, freq: 1600, q: 2 }); tone(620, 0.3, { slide: -260, gain: 0.03, type: "triangle" }); },
  plop() { tone(320, 0.18, { slide: -190, gain: 0.14 }); noiseBurst(0.16, { gain: 0.07, freq: 700 }); },
  nibble() { tone(880, 0.07, { gain: 0.05, type: "triangle" }); },
  bite() { tone(1175, 0.12, { gain: 0.12, type: "square" }); tone(1568, 0.16, { gain: 0.1, type: "square", delay: 0.09 }); noiseBurst(0.2, { gain: 0.1, freq: 1100 }); },
  reel() { noiseBurst(0.08, { gain: 0.025, freq: 2400, q: 4 }); },
  splash() { noiseBurst(0.4, { gain: 0.13, freq: 850 }); noiseBurst(0.3, { gain: 0.08, freq: 1500, delay: 0.06 }); },
  snap() { tone(1400, 0.1, { slide: -1100, gain: 0.12, type: "sawtooth" }); },
  coin() { tone(1320, 0.1, { gain: 0.08, type: "triangle" }); tone(1760, 0.22, { gain: 0.08, type: "triangle", delay: 0.07 }); },
  fanfare(rarity) {
    const base = [523, 587, 659, 784, 880];
    const notes = rarity >= 3 ? base.concat([1047, 1319]) : base.slice(0, 3 + rarity);
    notes.forEach((f, i) => tone(f, 0.34, { gain: 0.09, type: "triangle", delay: i * 0.09 }));
  },
  quest() { [784, 988, 1175].forEach((f, i) => tone(f, 0.3, { gain: 0.08, delay: i * 0.1 })); },
  click() { tone(740, 0.05, { gain: 0.04, type: "triangle" }); },
  deny() { tone(220, 0.16, { gain: 0.07, type: "square" }); },
};
