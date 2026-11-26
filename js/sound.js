/* sound.js - what you hear asleep: a slow dark pad that changes chord every so often, a
 * music box somewhere in another room, the crackle of an old record, all in a big reverb.
 * Everything is made here, nothing is loaded. */
let ctx = null, master = null, dry = null, wet = null, on = true, started = false;

function impulse(seconds) {
  const n = Math.floor(ctx.sampleRate * seconds), b = ctx.createBuffer(2, n, ctx.sampleRate);
  for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 2.6); }
  return b;
}
const hz = function (m) { return 440 * Math.pow(2, (m - 69) / 12); };
// D minor, drifting: Dm9, Bbmaj7, Gm9, A7sus
const CHORDS = [[50, 57, 60, 64, 65], [46, 53, 57, 62, 65], [43, 50, 53, 57, 62], [45, 52, 55, 57, 62]];
const BOX = [74, 77, 81, 84, 86, 88, 69, 72];

function padChord(notes, t0, len) {
  notes.forEach(function (m, i) {
    [-7, 7].forEach(function (det) {
      const o = ctx.createOscillator(), f = ctx.createBiquadFilter(), g = ctx.createGain();
      o.type = i === 0 ? 'triangle' : 'sawtooth'; o.frequency.value = hz(m); o.detune.value = det + (Math.random() - 0.5) * 4;
      f.type = 'lowpass'; f.frequency.value = 520 + i * 60; f.Q.value = 0.6;
      const peak = (i === 0 ? 0.05 : 0.022);
      g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(peak, t0 + 4); g.gain.setValueAtTime(peak, t0 + len - 1); g.gain.linearRampToValueAtTime(0, t0 + len + 5);
      o.connect(f); f.connect(g); g.connect(dry); g.connect(wet);
      o.start(t0); o.stop(t0 + len + 5.5);
    });
  });
}
function musicBox(t0) {
  const m = BOX[Math.floor(Math.random() * BOX.length)];
  [[1, 0.09], [2, 0.025], [4.2, 0.008]].forEach(function (h) {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = 'sine'; o.frequency.value = hz(m) * h[0];
    g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(h[1], t0 + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, t0 + 2.8 / h[0] + 0.3);
    o.connect(g); g.connect(wet); g.connect(dry);
    o.start(t0); o.stop(t0 + 3.4);
  });
}
function crackle() {
  const n = ctx.sampleRate * 4, b = ctx.createBuffer(1, n, ctx.sampleRate), d = b.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = Math.random() < 0.0009 ? (Math.random() * 2 - 1) * 0.9 : (Math.random() * 2 - 1) * 0.012;
  const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
  s.buffer = b; s.loop = true; f.type = 'highpass'; f.frequency.value = 1200; g.gain.value = 0.05;
  s.connect(f); f.connect(g); g.connect(master); s.start();
}

let chordAt = 0, ci = 0, boxAt = 0;
function schedule() {
  if (!ctx) return;
  const now = ctx.currentTime;
  if (now > chordAt - 0.5) { padChord(CHORDS[ci % CHORDS.length], Math.max(now, chordAt), 11); chordAt = Math.max(now, chordAt) + 11; ci++; }
  if (now > boxAt) { musicBox(now + 0.05); if (Math.random() < 0.35) musicBox(now + 0.32); boxAt = now + 1.8 + Math.random() * 3.6; }
}

export function start() {
  if (started) { if (ctx && ctx.state !== 'running') ctx.resume(); return; }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  started = true;
  ctx = new AC();
  // a moment of silence to wake audio up on phones
  const s = ctx.createBufferSource(); s.buffer = ctx.createBuffer(1, 1, 22050); s.connect(ctx.destination); s.start(0);
  if (ctx.state !== 'running') ctx.resume();
  master = ctx.createGain(); master.gain.value = 0; master.connect(ctx.destination);
  master.gain.linearRampToValueAtTime(on ? 0.9 : 0, ctx.currentTime + 5);
  dry = ctx.createGain(); dry.gain.value = 0.55; dry.connect(master);
  const verb = ctx.createConvolver(); verb.buffer = impulse(4.5);
  wet = ctx.createGain(); wet.gain.value = 0.9; wet.connect(verb); verb.connect(master);
  crackle();
  chordAt = ctx.currentTime + 0.1; boxAt = ctx.currentTime + 3;
  setInterval(schedule, 250);
  document.addEventListener('visibilitychange', function () { if (!ctx) return; if (document.hidden) ctx.suspend(); else if (on) ctx.resume(); });
}
export function toggle() {
  on = !on;
  if (!started) { start(); return on; }
  if (ctx) { if (on && ctx.state !== 'running') ctx.resume(); master.gain.cancelScheduledValues(ctx.currentTime); master.gain.linearRampToValueAtTime(on ? 0.9 : 0, ctx.currentTime + 0.6); }
  return on;
}
export function isOn() { return on; }
// a rose opening: a soft chime
export function bloom() {
  if (!ctx || !on) return;
  const t = ctx.currentTime;
  [81, 86, 88].forEach(function (m, i) { const o = ctx.createOscillator(), g = ctx.createGain(); o.type = 'sine'; o.frequency.value = hz(m); g.gain.setValueAtTime(0, t + i * 0.09); g.gain.linearRampToValueAtTime(0.05, t + i * 0.09 + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + i * 0.09 + 2.2); o.connect(g); g.connect(wet); o.start(t + i * 0.09); o.stop(t + i * 0.09 + 2.4); });
}
// a touch: one small note
export function tick() {
  if (!ctx || !on) return;
  const t = ctx.currentTime, o = ctx.createOscillator(), g = ctx.createGain();
  o.type = 'triangle'; o.frequency.value = hz(BOX[Math.floor(Math.random() * 4)]);
  g.gain.setValueAtTime(0.04, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 1.2);
  o.connect(g); g.connect(wet); o.start(t); o.stop(t + 1.3);
}
// the tape slipping: a breath of noise
export function slip() {
  if (!ctx || !on) return;
  const t = ctx.currentTime, n = Math.floor(ctx.sampleRate * 0.4), b = ctx.createBuffer(1, n, ctx.sampleRate), d = b.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
  const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
  s.buffer = b; f.type = 'bandpass'; f.frequency.value = 2400; f.Q.value = 0.8; g.gain.value = 0.05;
  s.connect(f); f.connect(g); g.connect(master); s.start(t);
}

// glass: a crack, sharp and high, and the ringing of it
function noiseBurst(t, len, hp, gain, dest) {
  const n = Math.floor(ctx.sampleRate * len), b = ctx.createBuffer(1, n, ctx.sampleRate), d = b.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 3);
  const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
  s.buffer = b; f.type = 'highpass'; f.frequency.value = hp; g.gain.value = gain;
  s.connect(f); f.connect(g); g.connect(dest || master); s.start(t);
}
function ping(t, fr, gain, len) {
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = 'sine'; o.frequency.value = fr;
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(gain, t + 0.003); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
  o.connect(g); g.connect(wet); g.connect(dry); o.start(t); o.stop(t + len + 0.05);
}
export function crack(k) {
  if (!ctx || !on) return;
  const t = ctx.currentTime;
  noiseBurst(t, 0.14, 2200, 0.5 * k);
  for (let i = 0; i < 3 + Math.round(k * 3); i++) ping(t + Math.random() * 0.06, 2200 + Math.random() * 3800, 0.035 * k, 0.4 + Math.random() * 0.5);
}
// the whole pane giving way: a long rush, and pieces landing for a while after
export function shatter() {
  if (!ctx || !on) return;
  const t = ctx.currentTime;
  noiseBurst(t, 1.3, 900, 0.55);
  for (let i = 0; i < 26; i++) { const d = Math.pow(Math.random(), 1.6) * 1.6; ping(t + d, 1800 + Math.random() * 4800, 0.04 * (1 - d / 2), 0.3 + Math.random() * 0.6); if (Math.random() < 0.4) noiseBurst(t + d, 0.05, 3000, 0.15); }
}
