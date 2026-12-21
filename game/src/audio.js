// audio.js — one job: synthesized WebAudio sounds (no audio files, no network).
// Everything is generated with oscillators/noise so the game ships zero media.

let ctx = null;
let muted = false;

function ac() {
  if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
  if (ctx.state === 'suspended') void ctx.resume();
  return ctx;
}

function tone(freq, dur, type = 'sine', gain = 0.12, when = 0, slideTo = null) {
  if (muted) return;
  try {
    const c = ac();
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, c.currentTime + when);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, c.currentTime + when + dur);
    g.gain.setValueAtTime(gain, c.currentTime + when);
    g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + when + dur);
    o.connect(g).connect(c.destination);
    o.start(c.currentTime + when);
    o.stop(c.currentTime + when + dur + 0.02);
  } catch (_) { /* audio is a garnish, never a blocker */ }
}

function noise(dur, gain = 0.08, when = 0, lowpass = 1200) {
  if (muted) return;
  try {
    const c = ac();
    const len = Math.floor(c.sampleRate * dur);
    const buf = c.createBuffer(1, len, c.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = c.createBufferSource();
    src.buffer = buf;
    const f = c.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.value = lowpass;
    const g = c.createGain();
    g.gain.value = gain;
    src.connect(f).connect(g).connect(c.destination);
    src.start(c.currentTime + when);
  } catch (_) { /* ignore */ }
}

export const sfx = {
  unlock() { ac(); },
  click() { tone(660, 0.06, 'square', 0.05); },
  pickup() { tone(520, 0.1, 'sine', 0.1); tone(780, 0.14, 'sine', 0.1, 0.08); },
  tick() { tone(1200, 0.03, 'square', 0.03); },
  error() { tone(180, 0.18, 'sawtooth', 0.07); },
  dialClick() { tone(440, 0.05, 'square', 0.06); },
  safeOpen() { tone(220, 0.3, 'triangle', 0.1, 0, 110); noise(0.35, 0.06, 0, 900); },
  bolt() { noise(0.18, 0.12, 0, 700); tone(140, 0.25, 'triangle', 0.12, 0.05, 70); },
  keyTurn() { tone(330, 0.12, 'square', 0.08); tone(330, 0.12, 'square', 0.08, 0.16); noise(0.2, 0.05, 0.3, 600); },
  doorCreak() { tone(90, 0.9, 'sawtooth', 0.05, 0, 160); noise(0.8, 0.04, 0, 500); },
  win() { [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.35, 'triangle', 0.11, i * 0.13)); },
  lose() { [392, 330, 262, 196].forEach((f, i) => tone(f, 0.4, 'triangle', 0.1, i * 0.18)); },
  hint() { tone(880, 0.12, 'sine', 0.08); tone(1175, 0.18, 'sine', 0.08, 0.1); },
};

export function setMuted(m) { muted = m; }
