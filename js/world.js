/* world.js - the way down. The dream is one long fall through places stacked on top of
 * each other: a title in the clouds, a rose garden at dusk, one rose too big, eyes in the
 * bushes, a gate and its steps, an angel in the snow, candles, a photocopy, the moon, and
 * stairs going further down; then again, never the same twice. Everything here is painted
 * small and soft: the field turns it into letters. */
import { TAU, rng, rose, roseStem, leaf, bush, eye, gateFrame, gateDoor, candle, flame, glassPlate, moon, fog, stains, branches } from './paint.js?v=5';
import { angel, grave, silhouette, POSES } from './angels.js?v=3';

export const SPAN = 1.6;                        // how far a place's own sky reaches above and below the screen
const FIRST = ['field', 'bloom', 'eyes', 'gate', 'angel', 'candles', 'xerox', 'avenue', 'moon', 'stairs'];
const LINES = {
  title: ['', 'scroll down, slowly'],
  field: ['THE ROSES ARE AWAKE', 'nobody planted them'],
  bloom: ['TOO BIG TO BE A FLOWER', 'it opens when you look'],
  eyes: ['SOMEONE IS WATCHING THE GARDEN', 'hold the light closer'],
  gate: ['I LEFT THE GATE OPEN', 'for you, probably'],
  angel: ['WHO PUT THE ANGEL HERE', 'it was snowing inside'],
  candles: ['MAKE A WISH. DON’T TELL', 'the wax remembers'],
  xerox: ['A COPY OF A COPY OF A DREAM', 'page 17 of 17'],
  moon: ['THE MOON KEEPS THE LIGHTS ON', 'until you wake up'],
  avenue: ['THEY MOVE WHEN YOU LOOK AWAY', 'count them again'],
  stairs: ['GOING DOWN', 'mind the step'],
  more: [['STILL ASLEEP', 'do not wake me'], ['DEEPER', 'it gets softer here'], ['THE PETALS REMEMBER YOU', 'one of them is yours'],
    ['YOU WERE HERE LAST NIGHT', 'and the night before'], ['QUIETER NOW', 'listen'], ['DON’T WAKE ME', 'not yet'], ['THE GARDEN AT NIGHT', 'is the same garden']]
};

const smooth = function (x) { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
function img(x, c, cx, cy, wpx, rot, a) {
  const hpx = wpx * c.height / c.width;
  x.save(); x.translate(cx, cy); if (rot) x.rotate(rot); if (a !== undefined) x.globalAlpha = a;
  x.drawImage(c, -wpx / 2, -hpx / 2, wpx, hpx); x.restore();
}
// a vertical band of colour that fades to nothing at both ends
function band(x, w, y0, y1, cols, fade) {
  const g = x.createLinearGradient(0, y0, 0, y1), f = fade === undefined ? 0 : fade;
  if (f > 0) g.addColorStop(0, 'rgba(0,0,0,0)');
  cols.forEach(function (c, i) { g.addColorStop(f + (1 - 2 * f) * i / Math.max(1, cols.length - 1), c); });
  if (f > 0) g.addColorStop(1, 'rgba(0,0,0,0)');
  x.fillStyle = g; x.fillRect(0, y0, w, y1 - y0);
}
// a street lantern: a thin iron post, a lamp with glass and a roof of snow, and its light
function lantern(x, px, ground, U, t, k) {
  const ht = U * 0.42, ly = ground - ht, s = U * 0.05;
  x.fillStyle = '#0d0820';
  x.fillRect(px - U * 0.004, ly + s * 0.9, U * 0.008, ht - s * 0.9);                         // the post
  x.fillRect(px - U * 0.012, ground - U * 0.02, U * 0.024, U * 0.02);                       // its foot
  x.beginPath(); x.moveTo(px - s * 0.5, ly + s * 0.9); x.lineTo(px + s * 0.5, ly + s * 0.9); x.lineTo(px + s * 0.38, ly + s * 0.55); x.lineTo(px - s * 0.38, ly + s * 0.55); x.closePath(); x.fill();
  const g = x.createRadialGradient(px, ly, 0, px, ly, U * 0.12);
  g.addColorStop(0, 'rgba(255,240,255,0.9)'); g.addColorStop(0.25, 'rgba(230,200,255,0.5)'); g.addColorStop(1, 'rgba(200,160,255,0)');
  x.fillStyle = g; x.beginPath(); x.arc(px, ly, U * 0.12 * (0.95 + 0.05 * Math.sin(t * 3 + k)), 0, TAU); x.fill();
  x.fillStyle = '#fff3ff'; x.fillRect(px - s * 0.32, ly - s * 0.5, s * 0.64, s * 1.05);           // the glass, lit
  x.strokeStyle = '#0d0820'; x.lineWidth = Math.max(1, U * 0.004); x.strokeRect(px - s * 0.32, ly - s * 0.5, s * 0.64, s * 1.05);
  x.beginPath(); x.moveTo(px, ly - s * 0.5); x.lineTo(px, ly + s * 0.55); x.stroke();
  x.fillStyle = '#0d0820'; x.beginPath(); x.moveTo(px - s * 0.55, ly - s * 0.5); x.lineTo(px, ly - s * 1.05); x.lineTo(px + s * 0.55, ly - s * 0.5); x.closePath(); x.fill();   // the roof
  x.fillStyle = '#efe8ff'; x.beginPath(); x.ellipse(px, ly - s * 0.62, s * 0.5, s * 0.16, 0, Math.PI, TAU); x.fill();                                        // snow on it
}
const FOG = fog(128), FOGD = fog(128, 'rgba(120,90,220,0.4)');
function clouds(x, w, y, hh, t, seed, n, U, tone) {
  const R = rng(seed);
  for (let i = 0; i < n; i++) {
    const sp = 0.004 + R() * 0.01, u = ((R() + t * sp) % 1.3) - 0.15, s = U * (0.5 + R() * 0.9);
    x.save(); x.globalAlpha = 0.5 + R() * 0.5; x.drawImage(tone || FOG, u * w - s / 2, y + R() * hh - s * 0.25, s, s * 0.5); x.restore();
  }
}
// petals, snow, sparks: things that fall through a place
function falling(x, w, y0, y1, t, seed, n, kind, U) {
  const R = rng(seed);
  for (let i = 0; i < n; i++) {
    const sp = 0.03 + R() * 0.05, ph = R(), v = (ph + t * sp) % 1, px = (R() + Math.sin(t * (0.3 + R() * 0.4) + i) * 0.03) * w, py = y0 + v * (y1 - y0);
    if (kind === 'snow') { x.fillStyle = 'rgba(240,235,255,0.9)'; x.beginPath(); x.arc(px, py, U * (0.003 + R() * 0.005), 0, TAU); x.fill(); }
    else { x.save(); x.translate(px, py); x.rotate(t * (0.5 + R()) + i); x.fillStyle = R() < 0.5 ? '#ff9fe0' : '#d6a2ff'; x.beginPath(); x.ellipse(0, 0, U * 0.012, U * 0.006, 0, 0, TAU); x.fill(); x.restore(); }
  }
}

/* ---- the places ---- */
const MAKERS = {
  title: function (seed) {
    const roses = [0, 1, 2, 3].map(function (k) { return roseStem(seed + k, 150, k); }), b = bush(seed + 9, 520, 200, 0), mn = moon(seed, 160);
    return { draw: function (x, w, h, dy, t, env) {
      const U = env.U, cy = h / 2 + dy;
      band(x, w, cy - h * 0.8, cy + h * 0.8, ['#1a0c3c', '#3a1c74', '#2a1458', '#0d0620'], 0.02);
      img(x, mn, w * 0.78, cy - h * 0.36 + dy * -0.3, U * 0.32);
      clouds(x, w, cy - h * 0.55, h * 0.5, t, seed, 9, U);
      // the name, in letters spaced like a whisper
      const word = 'SLEEPWALK', sp = Math.min(U * 0.1, w * 0.86 / word.length), fs = sp * 1.25;
      x.save(); x.font = fs + 'px "Instrument Serif", serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
      for (let i = 0; i < word.length; i++) { x.globalAlpha = 0.75 + 0.25 * Math.sin(t * 0.7 + i * 0.8); x.fillStyle = '#f5e2ff'; x.fillText(word[i], w / 2 + (i - (word.length - 1) / 2) * sp, cy - h * 0.06 + Math.sin(t * 0.5 + i) * U * 0.004); }
      x.restore();
      img(x, b, w / 2, cy + h * 0.42, w * 1.1, 0, 0.6);
      const n = w > h ? 7 : 4;
      for (let i = 0; i < n; i++) { const u = (i + 0.5) / n, s = U * (0.16 + (i % 3) * 0.04); img(x, roses[i % 4], u * w, cy + h * 0.5 - s * 0.6 + (i % 2) * h * 0.05, s, Math.sin(t * 0.4 + i) * 0.06 + (u - 0.5) * 0.3); }
    } };
  },

  field: function (seed) {
    const R = rng(seed), roses = [0, 1, 2, 3, 4, 5].map(function (k) { return rose(seed * 3 + k, 160, k % 4); }), stems = [0, 1, 2, 3].map(function (k) { return roseStem(seed * 5 + k, 160, k); });
    const trees = bush(seed + 5, 700, 260, 2), rows = [bush(seed + 6, 700, 200, 0), bush(seed + 7, 700, 220, 1), bush(seed + 8, 700, 240, 0)];
    const items = [];
    for (let i = 0; i < 22; i++) { const d = Math.pow(R(), 0.6); items.push({ u: R(), d: d, r: Math.floor(R() * roses.length), ph: R() * 6 }); }
    items.sort(function (a, b) { return a.d - b.d; });
    return { draw: function (x, w, h, dy, t, env) {
      const U = env.U, cy = h / 2 + dy, top = cy - h * 0.8;
      band(x, w, top, top + h * 0.75, ['#6a48c0', '#4a2c95', '#24124f'], 0.05);
      clouds(x, w, top + h * 0.05, h * 0.25, t, seed, 7, U, FOGD);
      x.save(); x.globalAlpha = 0.95; img(x, trees, w / 2, cy - h * 0.18 + dy * -0.25, w * 1.3); x.restore();
      x.fillStyle = 'rgba(6,3,20,0.55)'; x.fillRect(0, cy - h * 0.2 + dy * -0.25, w, h);    // the trees go dark
      rows.forEach(function (b, k) { img(x, b, w / 2, cy + h * (0.0 + k * 0.17), w * (1.2 + k * 0.25), 0, 0.55 + k * 0.1); });
      items.forEach(function (it) {
        const py = cy - h * 0.08 + it.d * h * 0.5 + dy * (it.d * 0.3), s = U * (0.07 + it.d * 0.12);
        img(x, roses[it.r], it.u * w, py, s, Math.sin(t * 0.6 + it.ph) * 0.12);
      });
      const n = w > h ? 5 : 3;
      for (let i = 0; i < n; i++) { const u = (i + 0.5) / n + (i % 2 ? 0.04 : -0.04), s = U * (0.22 + (i % 2) * 0.05); img(x, stems[i % 4], u * w, cy + h * 0.55 - s * 0.7 + dy * 0.35, s, Math.sin(t * 0.5 + i * 2) * 0.05); }
      falling(x, w, top, top + SPAN * h, t, seed, 10, 'petal', U);
    } };
  },

  bloom: function (seed) {
    const R = rng(seed), big = rose(seed, 480, Math.floor(R() * 4)), others = [0, 1, 2, 3, 4, 5].map(function (k) { return rose(seed * 7 + k, 220, (k + 1) % 4); });
    const leaves = [0, 1, 2].map(function (k) { return leaf(seed + k, 160, k % 2); });
    const spots = [[-0.42, -0.3, 0.42], [0.4, -0.32, 0.38], [-0.38, 0.3, 0.46], [0.42, 0.28, 0.44], [0, -0.48, 0.32], [0.05, 0.5, 0.34]];
    return { draw: function (x, w, h, dy, t, env) {
      const U = env.U, cy = h / 2 + dy, near = smooth(env.age / 3);
      band(x, w, cy - h * 0.8, cy + h * 0.8, ['#0c0520', '#1e0d45', '#0c0520']);
      for (let i = 0; i < 10; i++) img(x, leaves[i % 3], w / 2 + Math.cos(i * 2.1) * U * 0.5, cy + Math.sin(i * 1.7) * U * 0.32, U * 0.35, i * 1.3 + Math.sin(t * 0.3 + i) * 0.05, 0.7);
      spots.forEach(function (s, k) { img(x, others[k], w / 2 + s[0] * Math.max(w, U) * 0.95, cy + s[1] * h * 0.9 + dy * 0.15, U * s[2], Math.sin(t * 0.25 + k) * 0.15); });
      img(x, big, w / 2, cy, U * (0.55 + 0.32 * near) * (1 + 0.02 * Math.sin(t * 0.8)), t * 0.05 + Math.sin(t * 0.3) * 0.1);
      falling(x, w, cy - h * 0.8, cy + h * 0.8, t, seed, 14, 'petal', U);
    } };
  },

  eyes: function (seed) {
    const R = rng(seed), b1 = bush(seed + 1, 700, 260, 0), b2 = bush(seed + 2, 700, 260, 2), roses = [0, 1, 2].map(function (k) { return rose(seed + k, 160, k); });
    const eyes = [];
    for (let i = 0; i < 11; i++) eyes.push({ u: 0.08 + R() * 0.84, v: -0.42 + R() * 0.8, s: 0.06 + R() * 0.07, open: 0, blink: -1, next: 2 + R() * 8, awake: R() < 0.3 });
    eyes.push({ u: 0.5, v: -0.12, s: 0.3, open: 0, blink: -1, next: 6, awake: true, big: true });
    return { draw: function (x, w, h, dy, t, env) {
      const U = env.U, cy = h / 2 + dy, dt = env.dt;
      band(x, w, cy - h * 0.8, cy + h * 0.8, ['#07031a', '#140a33', '#07031a']);
      img(x, b2, w / 2, cy - h * 0.25, w * 1.4, 0, 0.45); img(x, b1, w / 2, cy + h * 0.35, w * 1.4, 0, 0.7);
      for (let i = 0; i < 6; i++) img(x, roses[i % 3], w * (i + 0.5) / 6, cy + h * (0.32 + (i % 2) * 0.07), U * 0.15);
      const near = smooth((env.age - 0.6) / 2.5);
      eyes.forEach(function (e) {
        const ex = e.u * w, ey = cy + e.v * h, s = U * e.s;
        const dx = env.lx - ex, dyl = env.ly - ey, dist = Math.hypot(dx, dyl);
        // they open when the light comes close, or when they feel like it
        const want = (e.big ? near : (dist < U * 0.35 || (e.awake && near > 0.5) ? 1 : 0));
        e.open += (want - e.open) * Math.min(1, dt * (want > e.open ? 3 : 1.5));
        if (e.blink < 0 && t > e.next) { e.blink = t; e.next = t + 3 + Math.random() * 9; }
        let bl = 1;
        if (e.blink >= 0) { const k = (t - e.blink) / 0.35; bl = k < 0.5 ? 1 - k * 2 : (k - 0.5) * 2; if (k >= 1) e.blink = -1; }
        const L = Math.max(1, dist);
        eye(x, ex, ey, s, Math.max(-1, Math.min(1, dx / L * Math.min(1, L / (s * 2)))), Math.max(-1, Math.min(1, dyl / L * Math.min(1, L / (s * 2)))), e.open * Math.max(0, Math.min(1, bl)), e.open);
      });
    } };
  },

  gate: function (seed) {
    const frame = gateFrame(seed), door = gateDoor(seed), trees = bush(seed + 3, 500, 600, 2), br = branches(seed, 600, 500);
    const cherubs = [0, 1].map(function (k) { return angel(seed + 50 + k, { pose: 'cherub', scale: 0.3, pedestal: false }); });
    return { draw: function (x, w, h, dy, t, env) {
      const U = env.U, cy = h / 2 + dy, top = cy - h * 0.8;
      band(x, w, top, cy + h * 0.2, ['#d6c4ff', '#9a7ee6', '#5a3aa8', '#24124f'], 0.04);
      clouds(x, w, top + h * 0.05, h * 0.3, t, seed, 6, U, FOGD);
      img(x, trees, -w * 0.02, cy - h * 0.05, U * 0.75); img(x, trees, w * 1.02, cy - h * 0.08, U * 0.75);
      img(x, br, w * 0.15, cy - h * 0.3, U * 0.6, 0, 0.8);
      const gw = U * 0.8, gy = cy - h * 0.12, gh = gw * frame.height / frame.width;
      // its doors swing open as you come near
      const open = smooth((env.age - 1) / 3.5), dwd = gw * 190 / 640, dh = gw * 400 / 640, dtop = gy - gh / 2 + gh * 150 / 560;
      [-1, 1].forEach(function (side) {
        const hinge = w / 2 + side * gw * 180 / 640, sc = Math.cos(open * 1.35);
        x.save(); x.translate(hinge, dtop); x.scale(-side * Math.max(0.06, sc), 1);
        x.drawImage(door, 0, 0, dwd, dh); x.restore();
      });
      img(x, frame, w / 2, gy, gw);
      // a cherub on each pillar, keeping watch
      cherubs.forEach(function (c, k) {
        const cw = gw * 0.34, ch = cw * c.height / c.width, px = w / 2 + (k ? 1 : -1) * gw * 0.375, capTop = gy - gh / 2 + gh * 112 / 560;
        x.save(); if (!k) { x.translate(px, 0); x.scale(-1, 1); x.translate(-px, 0); }
        img(x, c, px, capTop - ch / 2 + ch * 20 / 940, cw); x.restore();
      });
      // the steps up to it
      for (let i = 0; i < 7; i++) {
        const k = i / 7, sy = gy + gh / 2 + i * U * 0.045, sw = gw * (0.62 + k * 0.7);
        x.fillStyle = 'rgb(' + (90 + i * 10) + ',' + (70 + i * 8) + ',' + (140 + i * 10) + ')'; x.fillRect(w / 2 - sw / 2, sy, sw, U * 0.018);
        x.fillStyle = '#1c1238'; x.fillRect(w / 2 - sw / 2, sy + U * 0.018, sw, U * 0.027);
      }
      x.strokeStyle = '#0e0820'; x.lineWidth = Math.max(1, U * 0.008);
      [-1, 1].forEach(function (s) { x.beginPath(); x.moveTo(w / 2 + s * gw * 0.32, gy + gh / 2 - U * 0.05); x.bezierCurveTo(w / 2 + s * gw * 0.4, gy + gh / 2 + U * 0.1, w / 2 + s * gw * 0.6, gy + gh / 2 + U * 0.2, w / 2 + s * gw * 0.68, gy + gh / 2 + U * 0.32); x.stroke(); });
    } };
  },

  angel: function (seed) {
    const R = rng(seed), standing = POSES.filter(function (p) { return p !== 'cherub'; });
    const main = angel(seed, { pose: standing[Math.floor(R() * standing.length)] });
    const far = [0, 1].map(function (k) { return angel(seed + 11 + k, { pose: POSES[Math.floor(R() * POSES.length)], scale: 0.3 }); });
    const graves = [0, 1, 2, 3, 4, 5].map(function (k) { return grave(seed + 30 + k); });
    const br = branches(seed + 1, 700, 600), ivy = bush(seed + 2, 260, 600, 1);
    return { draw: function (x, w, h, dy, t, env) {
      const U = env.U, cy = h / 2 + dy, top = cy - h * 0.8, bot = cy + h * 0.8, wide = w > h;
      band(x, w, top, bot, ['#12093a', '#4a36a0', '#3a2a88', '#0c0628']);
      const glow = x.createRadialGradient(w / 2, cy - h * 0.12, U * 0.12, w / 2, cy - h * 0.12, U * 0.8);
      glow.addColorStop(0, 'rgba(200,180,255,0.75)'); glow.addColorStop(0.5, 'rgba(150,120,235,0.5)'); glow.addColorStop(1, 'rgba(100,70,200,0)');
      x.fillStyle = glow; x.fillRect(0, top, w, bot - top);
      img(x, br, w * 0.08, cy - h * 0.28 + dy * -0.2, U * 0.75, 0, 0.9); img(x, br, w * 0.95, cy - h * 0.3 + dy * -0.2, U * 0.7, Math.PI * 0.05, 0.8);
      // further off, two more, half in the fog
      far.forEach(function (c, k) { img(x, c, w * (wide ? [0.2, 0.8][k] : [0.12, 0.88][k]), cy + h * 0.02, U * 0.34, 0, 0.75); });
      clouds(x, w, cy - h * 0.1, h * 0.25, t, seed + 4, 6, U, FOGD);
      // graves in the snow between
      graves.forEach(function (g, k) { const u = (k + 0.5) / graves.length, s2 = U * (0.11 + (k % 3) * 0.02); img(x, g, u * w + (k % 2 ? 1 : -1) * U * 0.03, cy + h * 0.2 - s2 * 0.2, s2, (R() - 0.5) * 0, 0.9); });
      img(x, ivy, w * 0.94, cy, U * 0.33);
      const ms = Math.min(U * 0.76, w * 0.95);
      img(x, main, w / 2, cy + h * 0.06, ms);
      x.globalCompositeOperation = 'lighter'; img(x, main, w / 2, cy + h * 0.06, ms, 0, 0.3); x.globalCompositeOperation = 'source-over';
      // two lanterns, still lit
      [0.06, 0.94].forEach(function (u, k) { lantern(x, w * u, cy + h * 0.36, U * (wide ? 1 : 0.8), t, k); });
      falling(x, w, top, bot, t, seed, 60, 'snow', U);
    } };
  },

  // an avenue of angels going away into the fog; when the light is not on them, they change
  avenue: function (seed) {
    const shapes = POSES.map(function (p, k) { return angel(seed + k * 7, { pose: p, scale: 0.3 }); });
    const statues = [];
    for (let i = 0; i < 10; i++) statues.push({ side: i % 2 ? 1 : -1, d: Math.floor(i / 2), pose: (i * 3 + seed) % shapes.length, swapped: 0 });
    const hedge = bush(seed + 3, 700, 200, 2);
    return { draw: function (x, w, h, dy, t, env) {
      const U = env.U, cy = h / 2 + dy, vy = cy - h * 0.14;
      band(x, w, cy - h * 0.8, cy + h * 0.8, ['#0a0520', '#2c1c66', '#160a38', '#07031a']);
      const g = x.createRadialGradient(w / 2, vy, 0, w / 2, vy, U * 0.45); g.addColorStop(0, 'rgba(240,225,255,0.95)'); g.addColorStop(0.35, 'rgba(190,160,255,0.45)'); g.addColorStop(1, 'rgba(120,90,220,0)');
      x.fillStyle = g; x.fillRect(0, vy - U * 0.5, w, U);
      // the path, pale, narrowing to the light
      x.fillStyle = 'rgba(150,130,220,0.35)'; x.beginPath(); x.moveTo(w / 2 - U * 0.02, vy + U * 0.02); x.lineTo(w / 2 + U * 0.02, vy + U * 0.02); x.lineTo(w / 2 + w * 0.4, cy + h * 0.5); x.lineTo(w / 2 - w * 0.4, cy + h * 0.5); x.closePath(); x.fill();
      img(x, hedge, w / 2, vy + U * 0.02, w * 1.2, 0, 0.45);
      for (let d = 4; d >= 0; d--) {
        statues.forEach(function (st) {
          if (st.d !== d) return;
          const f = 1 / (1 + d * 0.7), size = Math.min(U * 0.5, w * 0.46) * f, px = w / 2 + st.side * Math.min(w * 0.3, U * 0.36) * f, base = vy + (h * 0.66) * f;
          const c = shapes[st.pose], hh = size * c.height / c.width, cxp = px, cyp = base - hh * 0.5;
          // not lit: it may have moved, when you look again
          const far = Math.hypot(env.lx - cxp, env.ly - cyp) > U * 0.28;
          if (far && t - st.swapped > 5 && Math.random() < env.dt * 0.15) { st.pose = (st.pose + 1 + Math.floor(Math.random() * (shapes.length - 1))) % shapes.length; st.swapped = t; }
          x.save(); if (st.side < 0) { x.translate(cxp, 0); x.scale(-1, 1); x.translate(-cxp, 0); }
          img(x, c, cxp, cyp, size, 0, 1 - d * 0.1);
          x.globalCompositeOperation = 'lighter'; img(x, c, cxp, cyp, size, 0, 0.55 - d * 0.08); x.globalCompositeOperation = 'source-over';   // pale stone in the dark
          x.restore();
          if (st.side > 0) lantern(x, w / 2 + Math.min(w * 0.3, U * 0.36) * f * 0.55 * (d % 2 ? 1 : -1), base, U * f * 0.9, t, d);
        });
      }
      clouds(x, w, vy - h * 0.05, h * 0.3, t, seed, 7, U, FOGD);
      falling(x, w, cy - h * 0.8, cy + h * 0.8, t, seed, 12, 'petal', U);
    } };
  },

  candles: function (seed) {
    const R = rng(seed), plate = glassPlate(seed, 600, 300), cs = [0, 1, 2].map(function (k) { return { c: candle(seed + k, 70, 90 + R() * 70), u: [-0.16, 0.02, 0.17][k], v: [0.0, -0.06, 0.03][k] }; });
    return { draw: function (x, w, h, dy, t, env) {
      const U = env.U, cy = h / 2 + dy;
      band(x, w, cy - h * 0.8, cy + h * 0.8, ['#05020f', '#120926', '#05020f']);
      img(x, plate, w / 2, cy + h * 0.12, U * 0.95);
      cs.forEach(function (k, i) {
        const cw = U * 0.14, ch = cw * k.c.height / k.c.width, px = w / 2 + k.u * U, py = cy + k.v * U + h * 0.02;
        x.drawImage(k.c, px - cw / 2, py - ch / 2, cw, ch);
        x.globalCompositeOperation = 'lighter'; flame(x, px + cw * 0.02, py - ch / 2 + cw * 0.06, U * 0.05, t, seed + i); x.globalCompositeOperation = 'source-over';
      });
    } };
  },

  xerox: function (seed) {
    const s = stains(seed, 420, 420);
    return { draw: function (x, w, h, dy, t, env) {
      const U = env.U, cy = h / 2 + dy, jit = Math.floor(t * 5) % 7 === 0 ? 2 : 0;
      band(x, w, cy - h * 0.8, cy + h * 0.8, ['#0c0814', '#0c0814'], 0.1);
      x.save(); x.globalAlpha = smooth(1 - Math.abs(dy) / (h * 1.1)); img(x, s, w / 2 + jit, cy, Math.max(w, U * 1.1) * (1.02 + 0.02 * Math.sin(t * 0.2)), Math.sin(t * 0.07) * 0.03); x.restore();
    } };
  },

  moon: function (seed) {
    const lone = silhouette(angel(seed + 9, { pose: ['point', 'trumpet', 'weep'][seed % 3], scale: 0.3, pedestal: false }), '#0c0726');
    const m = moon(seed, 300), b = bush(seed + 1, 700, 240, 2), roses = [0, 1, 2].map(function (k) { return roseStem(seed + k * 5, 150, (k + 2) % 4); }), br = branches(seed + 3, 600, 500);
    return { draw: function (x, w, h, dy, t, env) {
      const U = env.U, cy = h / 2 + dy;
      band(x, w, cy - h * 0.8, cy + h * 0.8, ['#120830', '#2e1a6b', '#1a0d40', '#07031a']);
      img(x, m, w * 0.6, cy - h * 0.12 + dy * -0.4, U * 0.6);
      // a hill, and an angel on it, dark against the moon
      const hillY = cy + h * 0.2, hx = w * 0.6 - U * 0.16, ls = U * 0.27;
      x.fillStyle = '#0c0726'; x.beginPath(); x.ellipse(hx, hillY, U * 0.42, U * 0.1, 0, Math.PI, TAU); x.fill();
      img(x, lone, hx, hillY - U * 0.085 - ls * (lone.height / lone.width) * (0.5 - 20 / 940), ls);
      clouds(x, w, cy - h * 0.35, h * 0.45, t * 2, seed, 8, U, FOGD);
      img(x, br, w * 0.12, cy - h * 0.35, U * 0.7, 0, 0.95);
      img(x, b, w / 2, cy + h * 0.4, w * 1.3, 0, 0.6);
      const n = w > h ? 6 : 3;
      for (let i = 0; i < n; i++) { const s = U * (0.15 + (i % 2) * 0.04); img(x, roses[i % 3], w * (i + 0.5) / n, cy + h * 0.52 - s * 0.6, s, Math.sin(t * 0.5 + i) * 0.06); }
    } };
  },

  stairs: function (seed) {
    const ivy = bush(seed + 1, 300, 600, 0), guards = [angel(seed + 3, { pose: 'weep', scale: 0.3 }), angel(seed + 4, { pose: 'pray', scale: 0.3 })];
    return { draw: function (x, w, h, dy, t, env) {
      const U = env.U, cy = h / 2 + dy, vy = cy - h * 0.2;
      band(x, w, cy - h * 0.8, cy + h * 0.8, ['#05020f', '#0e0726', '#05020f']);
      // a doorway of light far below
      const g = x.createRadialGradient(w / 2, vy, 0, w / 2, vy, U * 0.25); g.addColorStop(0, 'rgba(235,215,255,0.9)'); g.addColorStop(1, 'rgba(160,120,255,0)');
      x.fillStyle = g; x.fillRect(w / 2 - U * 0.3, vy - U * 0.3, U * 0.6, U * 0.6);
      x.fillStyle = '#efe2ff'; x.fillRect(w / 2 - U * 0.035, vy - U * 0.06, U * 0.07, U * 0.1);
      
      // steps, from you down to it
      const n = 14, flow = (t * 0.25) % 1;
      for (let i = n; i >= 0; i--) {
        const k = (i + flow) / n, y = vy + Math.pow(k, 1.6) * h * 0.75, sw = U * 0.08 + k * w * 0.9, th = Math.max(1, k * U * 0.05);
        x.fillStyle = 'rgba(' + Math.round(60 + 70 * k) + ',' + Math.round(45 + 50 * k) + ',' + Math.round(110 + 80 * k) + ',1)';
        x.fillRect(w / 2 - sw / 2, y, sw, th * 0.45);
        x.fillStyle = '#0a0518'; x.fillRect(w / 2 - sw / 2, y + th * 0.45, sw, th * 0.55);
      }
      img(x, ivy, w * 0.06, cy, U * 0.3); img(x, ivy, w * 0.94, cy, U * 0.3);
      // two statues keep the top of the stairs, one each side
      guards.forEach(function (c, k) {
        const sz = Math.min(U * 0.5, w * 0.48), gx = w / 2 + (k ? 1 : -1) * Math.min(w * 0.36, U * 0.42), gy = cy + Math.min(h * 0.42, U * 0.6) - sz * (c.height / c.width) * 0.5;
        x.save(); if (!k) { x.translate(gx, 0); x.scale(-1, 1); x.translate(-gx, 0); }
        img(x, c, gx, gy, sz); x.globalCompositeOperation = 'lighter'; img(x, c, gx, gy, sz, 0, 0.3); x.restore();
      });
    } };
  }
};

export function createWorld(seed) {
  const R = rng(seed), order = ['title'].concat(FIRST);
  const cache = new Map(), blooms = [];
  let extra = 0;
  // after the first round, the places come back in another order, each painted anew
  function typeOf(i) {
    while (order.length <= i) {
      const deck = FIRST.slice();
      for (let k = deck.length - 1; k > 0; k--) { const j = Math.floor(R() * (k + 1)); const s = deck[k]; deck[k] = deck[j]; deck[j] = s; }
      if (deck[0] === order[order.length - 1]) deck.push(deck.shift());
      Array.prototype.push.apply(order, deck);
    }
    return order[i];
  }
  function place(i) {
    if (!cache.has(i)) {
      const type = typeOf(i), p = MAKERS[type](seed * 31 + i * 977);
      p.type = type; p.i = i;
      p.line = i < 11 ? LINES[type] : (i % 3 === 0 ? LINES.more[(extra++) % LINES.more.length] : LINES[type]);
      cache.set(i, p);
    }
    return cache.get(i);
  }
  return {
    place: place,
    // a rose grown where you held the light, in the place you were
    plant: function (i, u, v, t) { blooms.push({ i: i, u: u, v: v, born: t, c: roseStem(Math.floor(Math.random() * 1e9), 160), rot: (Math.random() - 0.5) * 0.4, s: 0.2 + Math.random() * 0.1 }); if (blooms.length > 14) blooms.shift(); },
    // one place, the whole screen, a little higher or lower while you pass through
    draw: function (i, x, w, h, drift, t, env) {
      x.globalAlpha = 1; x.globalCompositeOperation = 'source-over';
      x.fillStyle = '#05020f'; x.fillRect(0, 0, w, h);
      x.save(); place(i).draw(x, w, h, drift, t, env); x.restore();
      for (let k = blooms.length - 1; k >= 0; k--) {
        const b = blooms[k], age = t - b.born, g = smooth(age / 1.8) * (1 - smooth((age - 40) / 4));
        if (age > 44) { blooms.splice(k, 1); continue; }
        if (b.i !== i) continue;
        const s = env.U * b.s * (0.3 + 0.7 * g), hgt = s * 2.4;
        // it grows up out of the ground, its flower where you held the light
        img(x, b.c, b.u * w, b.v * h + drift + hgt * 0.32, s, b.rot + Math.sin(t * 0.5 + k) * 0.04, Math.min(1, g * 1.5));
      }
      cache.forEach(function (p, k) { if (k < i - 3 || k > i + 4) cache.delete(k); });
    }
  };
}
