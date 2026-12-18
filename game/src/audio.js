// Sound, synthesised with Web Audio: wind whooshes, paper flips, string snaps, and a little
// pentatonic bamboo-chime melody for the festival. No sound files are loaded.

let ctx = null;
let master = null;
let muted = false;
let musicTimer = null;

function ensure() {
  if (ctx) return ctx;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = 0.5;
  master.connect(ctx.destination);
  return ctx;
}

export function unlockAudio() {
  const c = ensure();
  if (c && c.state === 'suspended') c.resume();
}

export function toggleMute() {
  muted = !muted;
  if (master) master.gain.value = muted ? 0 : 0.5;
  return muted;
}

export const isMuted = () => muted;

function tone(freq, start, dur, type = 'sine', vol = 0.2, bend = 0) {
  const c = ensure();
  if (!c || muted) return;
  const t = c.currentTime + start;
  const o = c.createOscillator();
  const g = c.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  if (bend) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq * bend), t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(master);
  o.start(t);
  o.stop(t + dur + 0.05);
}

function noise(start, dur, freq, vol = 0.25, q = 1, sweep = 1) {
  const c = ensure();
  if (!c || muted) return;
  const t = c.currentTime + start;
  const len = Math.floor(c.sampleRate * dur);
  const buf = c.createBuffer(1, len, c.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
  const src = c.createBufferSource();
  src.buffer = buf;
  const f = c.createBiquadFilter();
  f.type = 'bandpass';
  f.frequency.setValueAtTime(freq, t);
  f.frequency.exponentialRampToValueAtTime(freq * sweep, t + dur);
  f.Q.value = q;
  const g = c.createGain();
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  src.connect(f).connect(g).connect(master);
  src.start(t);
}

export const sfx = {
  deal: (i = 0) => noise(i * 0.06, 0.12, 2400, 0.18, 1.5, 0.6),
  select: () => tone(880, 0, 0.08, 'triangle', 0.12),
  whoosh: () => noise(0, 0.35, 500, 0.3, 0.8, 4),
  flip: (i = 0) => { noise(i * 0.08, 0.06, 3000, 0.2, 2); tone(660, i * 0.08, 0.06, 'square', 0.05); },
  snap: (i = 0) => { noise(i * 0.12, 0.08, 5000, 0.35, 3); tone(1400, i * 0.12, 0.25, 'sawtooth', 0.08, 0.25); },
  hit: () => { tone(120, 0, 0.3, 'sine', 0.35, 0.5); noise(0, 0.15, 300, 0.25); },
  error: () => tone(180, 0, 0.18, 'square', 0.08, 0.8),
  combo: () => [0, 4, 7].forEach((n, i) => tone(660 * 2 ** (n / 12), i * 0.05, 0.2, 'triangle', 0.1)),
  win: () => [0, 2, 4, 7, 9, 12, 16].forEach((n, i) => tone(523 * 2 ** (n / 12), i * 0.11, 0.5, 'triangle', 0.16)),
  lose: () => [7, 4, 2, -3, -5].forEach((n, i) => tone(392 * 2 ** (n / 12), i * 0.2, 0.6, 'sine', 0.15, 0.97)),
};

// slendro-like five-note scale for the background chimes
const SCALE = [0, 2, 5, 7, 9];

export function startMusic() {
  if (musicTimer || !ensure()) return;
  let step = 0;
  musicTimer = setInterval(() => {
    if (muted || !ctx || ctx.state !== 'running') return;
    const n = SCALE[(step * 3 + (step >> 2)) % 5] + (step % 8 < 4 ? 0 : 12);
    tone(392 * 2 ** (n / 12), 0, 0.9, 'sine', 0.035);
    if (step % 4 === 0) tone(98 * 2 ** (SCALE[(step >> 2) % 5] / 12), 0, 1.4, 'triangle', 0.04);
    step++;
  }, 420);
}
