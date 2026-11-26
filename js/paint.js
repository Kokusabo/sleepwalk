/* paint.js - everything in the dream is first painted, softly, on small hidden canvases;
 * the field reads it back as letters. Roses, leaves, bushes, eyes, an angel, a gate,
 * candles, glass, the moon, fog and the stains of a photocopy. */
export const TAU = Math.PI * 2;

export function rng(seed) {
  let s = (Math.imul((seed | 0) ^ 0x9e3779b9, 2654435761) >>> 0) || 1;
  return function () { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; };
}
export function canvas(w, h) {
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h));
  return c;
}

/* ---- a rose: rings of cupped petals, dark where they fold, light at their rims ---- */
const ROSE_TONES = [
  ['#ffc2ee', '#e866c6', '#9c2a88', '#3e0a3a'],   // pink
  ['#e7c4ff', '#b06cf0', '#6a2cb8', '#25094e'],   // lilac
  ['#ffc6dc', '#e9709f', '#a33266', '#45102a'],   // old rose
  ['#d6d4ff', '#8a84f0', '#4a3fc4', '#160f55']    // blue under a flash
];
export function rose(seed, size, tone) {
  const R = rng(seed), c = canvas(size, size), x = c.getContext('2d');
  const T = ROSE_TONES[tone === undefined ? Math.floor(R() * ROSE_TONES.length) : tone % ROSE_TONES.length];
  const cx = size / 2, cy = size * 0.5, rad = size * 0.4, lw = Math.max(1, size * 0.01);
  // leaves behind it, so it is a rose and not a ball
  const nl = 2 + Math.floor(R() * 3);
  for (let i = 0; i < nl; i++) {
    const L = leaf(seed * 5 + i, size * 0.46, R() < 0.7 ? 0 : 1), a = -0.6 + i * (TAU / nl) + (R() - 0.5) * 0.6 + Math.PI / 2;
    x.save(); x.translate(cx, cy); x.rotate(a); x.drawImage(L, rad * 0.55, -L.height / 2); x.restore();
  }
  x.save(); x.translate(cx, cy); x.scale(1, 0.86); x.translate(-cx, -cy);   // seen a little from the side
  const rings = size > 300 ? 6 : 4;
  for (let k = rings; k >= 1; k--) {
    const f = k / rings, n = 3 + k + Math.floor(R() * 3), rr = rad * (0.24 + 0.76 * f);
    for (let i = 0; i < n; i++) {
      const a = (i + R() * 0.7) / n * TAU + k * 1.37, out = 0.34 + R() * 0.2;
      const px = cx + Math.cos(a) * rr * out, py = cy + Math.sin(a) * rr * out;
      const w = rr * (0.55 + R() * 0.45), h = rr * (0.4 + R() * 0.3);
      x.save(); x.translate(px, py); x.rotate(a + Math.PI / 2 + (R() - 0.5) * 0.6);
      const g = x.createLinearGradient(0, h * 0.5, 0, -h * 0.5);
      g.addColorStop(0, T[3]); g.addColorStop(0.3, T[2]); g.addColorStop(0.75, T[1]); g.addColorStop(1, T[0]);
      x.fillStyle = g;
      x.beginPath(); x.ellipse(0, 0, w / 2, h / 2, 0, 0, TAU); x.fill();
      x.lineWidth = lw;
      x.strokeStyle = T[0]; x.globalAlpha = 0.9;                                   // the rim, catching light
      x.beginPath(); x.ellipse(0, 0, w / 2, h / 2, 0, Math.PI * 1.05, Math.PI * 1.95); x.stroke();
      x.strokeStyle = T[3]; x.globalAlpha = 0.45;                                  // the fold beneath
      x.beginPath(); x.ellipse(0, h * 0.1, w / 2 * 0.9, h / 2 * 0.8, 0, Math.PI * 0.2, Math.PI * 0.8); x.stroke();
      x.restore(); x.globalAlpha = 1;
    }
  }
  // the heart, wound tight, lighter at its edges
  const hg = x.createRadialGradient(cx, cy, 0, cx, cy, rad * 0.28);
  hg.addColorStop(0, T[2]); hg.addColorStop(0.6, T[1]); hg.addColorStop(1, T[0]);
  x.fillStyle = hg; x.beginPath(); x.arc(cx, cy, rad * 0.28, 0, TAU); x.fill();
  x.lineCap = 'round';
  for (let j = 0; j < 11; j++) {
    const a0 = j * 0.7 + R() * 0.3, r0 = rad * 0.024 * (j + 1.5);
    x.strokeStyle = j % 2 ? T[3] : T[0]; x.globalAlpha = j % 2 ? 0.55 : 0.8; x.lineWidth = lw * 1.2;
    x.beginPath(); x.arc(cx, cy, r0, a0, a0 + 2.3 + R() * 0.8); x.stroke();
  }
  x.globalAlpha = 1; x.restore();
  return c;
}

/* ---- a leaf, pointing right; and a bush made of many of them ---- */
const LEAF_TONES = [['#5b86ff', '#2b44b0', '#101a55'], ['#46b6c4', '#1f6a80', '#0b2a3a'], ['#8f7bff', '#4b33b8', '#1a0f50']];
export function leaf(seed, len, tone) {
  const R = rng(seed), T = LEAF_TONES[(tone === undefined ? Math.floor(R() * 2) : tone) % LEAF_TONES.length];
  const w = len, h = len * 0.46, c = canvas(w, h), x = c.getContext('2d');
  const g = x.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, T[0]); g.addColorStop(0.45, T[1]); g.addColorStop(1, T[2]);
  x.fillStyle = g;
  x.beginPath(); x.moveTo(1, h / 2);
  x.bezierCurveTo(w * 0.3, -h * 0.02, w * 0.72, h * 0.04, w - 1, h / 2);
  x.bezierCurveTo(w * 0.72, h * 0.96, w * 0.3, h * 1.02, 1, h / 2); x.fill();
  x.strokeStyle = T[0]; x.globalAlpha = 0.7; x.lineWidth = Math.max(1, len * 0.02);
  x.beginPath(); x.moveTo(2, h / 2); x.quadraticCurveTo(w * 0.5, h * 0.46, w * 0.92, h / 2); x.stroke();
  x.lineWidth = Math.max(1, len * 0.01);
  for (let i = 1; i < 6; i++) { const u = i / 6.5; x.beginPath(); x.moveTo(w * u, h * 0.49); x.lineTo(w * (u + 0.08), h * 0.2); x.moveTo(w * u, h * 0.51); x.lineTo(w * (u + 0.08), h * 0.8); x.stroke(); }
  x.globalAlpha = 1;
  return c;
}
export function bush(seed, w, h, tone) {
  const R = rng(seed), c = canvas(w, h), x = c.getContext('2d');
  const leaves = [0, 1, 2, 3, 4, 5].map(function (i) { return leaf(seed * 7 + i, 60 + i * 8, tone); });
  const n = Math.round(w * h / 900);
  for (let i = 0; i < n; i++) {
    const u = R(), v = Math.pow(R(), 0.7), px = u * w, py = h * (0.08 + 0.92 * v);
    // rounded top edge: fewer leaves high up at the sides
    const edge = h * (0.1 + 0.5 * Math.pow(Math.abs(u - 0.5) * 2, 2));
    if (py < edge) continue;
    const L = leaves[Math.floor(R() * leaves.length)], s = 0.4 + R() * 0.7;
    x.save(); x.translate(px, py); x.rotate(R() * TAU); x.globalAlpha = 0.55 + 0.45 * v;
    x.drawImage(L, -L.width * s / 2, -L.height * s / 2, L.width * s, L.height * s);
    x.restore();
  }
  x.globalAlpha = 1;
  return c;
}

/* ---- an eye: it opens, it looks at the light, it closes ---- */
export function eye(x, cx, cy, s, lookX, lookY, open, glow) {
  x.save(); x.translate(cx, cy);
  const w = s, h = s * 0.44 * Math.max(0, Math.min(1, open)), lw = Math.max(1, s * 0.035);
  x.lineCap = 'round';
  if (h < s * 0.03) {
    x.strokeStyle = '#b79cff'; x.lineWidth = lw;
    x.beginPath(); x.moveTo(-w / 2, 0); x.quadraticCurveTo(0, s * 0.12, w / 2, 0); x.stroke();
    for (let i = -2; i <= 2; i++) { const px = i * w * 0.16; x.beginPath(); x.moveTo(px, s * 0.06); x.lineTo(px * 1.15, s * 0.16); x.stroke(); }
    x.restore(); return;
  }
  x.beginPath(); x.moveTo(-w / 2, 0); x.quadraticCurveTo(0, -h * 1.2, w / 2, 0); x.quadraticCurveTo(0, h * 1.2, -w / 2, 0); x.closePath();
  const sg = x.createRadialGradient(0, 0, 0, 0, 0, w * 0.55);
  sg.addColorStop(0, '#f6eeff'); sg.addColorStop(0.6, '#c9b6ff'); sg.addColorStop(1, '#6a55b8');
  x.fillStyle = sg; x.fill();
  x.save(); x.clip();
  const ir = s * 0.2, ix = lookX * w * 0.2, iy = lookY * h * 0.3;
  const ig = x.createRadialGradient(ix, iy, 0, ix, iy, ir);
  ig.addColorStop(0, '#ffd2f6'); ig.addColorStop(0.35, '#d36cff'); ig.addColorStop(0.75, '#6b25c4'); ig.addColorStop(1, '#22084e');
  x.fillStyle = ig; x.beginPath(); x.arc(ix, iy, ir, 0, TAU); x.fill();
  x.fillStyle = '#0a0318'; x.beginPath(); x.arc(ix, iy, ir * (0.42 + 0.12 * (glow || 0)), 0, TAU); x.fill();
  x.fillStyle = '#ffffff'; x.beginPath(); x.arc(ix - ir * 0.35, iy - ir * 0.35, ir * 0.18, 0, TAU); x.fill();
  x.fillStyle = 'rgba(20,4,50,0.55)'; x.fillRect(-w / 2, -h * 1.2, w, h * 0.5);               // the shade of the lid
  x.restore();
  x.strokeStyle = '#2a0f5e'; x.lineWidth = lw;
  x.beginPath(); x.moveTo(-w / 2, 0); x.quadraticCurveTo(0, -h * 1.2, w / 2, 0); x.stroke();
  x.strokeStyle = '#b79cff'; x.lineWidth = lw * 0.8;
  for (let i = -3; i <= 3; i++) { const u = i / 3.4, px = u * w * 0.48, py = -h * 0.6 * (1 - u * u); x.beginPath(); x.moveTo(px, py); x.lineTo(px * 1.22, py - s * 0.12); x.stroke(); }
  x.restore();
}

/* ---- an angel of stone, wings raised: every feather laid on, row by row ---- */
function feather(x, px, py, len, wid, ang, fill, line) {
  x.save(); x.translate(px, py); x.rotate(ang);
  x.beginPath(); x.ellipse(len / 2, 0, len / 2, wid / 2, 0, 0, TAU);
  x.fillStyle = fill; x.fill();
  x.strokeStyle = line; x.lineWidth = 2.4; x.stroke();
  x.strokeStyle = 'rgba(215,205,255,0.4)'; x.lineWidth = 1.4; x.beginPath(); x.moveTo(len * 0.06, 0); x.lineTo(len * 0.9, 0); x.stroke();
  x.restore();
}
export function angel(seed) {
  const R = rng(seed), W = 740, H = 800, c = canvas(W, H), x = c.getContext('2d');
  const cx = W / 2, sy = H * 0.32, LINE = '#07051a';
  const stone = function (a, b, y0, y1) { const g = x.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, a); g.addColorStop(1, b); return g; };
  // the wings, raised: first their whole shape, then the feathers laid over it, the long ones first
  [-1, 1].forEach(function (side) {
    x.save(); x.translate(cx + side * 30, sy); x.scale(side, 1);
    x.beginPath(); x.moveTo(0, -4);
    x.bezierCurveTo(30, -150, 110, -250, 175, -248);
    x.bezierCurveTo(240, -240, 262, -150, 262, -40);
    x.bezierCurveTo(262, 80, 250, 200, 232, 300);
    x.bezierCurveTo(170, 250, 90, 190, 20, 150); x.closePath();
    x.fillStyle = stone('#5d559e', '#1e1950', -250, 300); x.fill();
    x.strokeStyle = LINE; x.lineWidth = 7; x.stroke();
    // flight feathers: hanging from the outer edge, longest at the tip
    for (let i = 0; i < 9; i++) {
      const u = i / 8, bx = 150 + u * 95, by = -200 + u * 120, len = 220 + u * 190;
      feather(x, bx, by, len, 46, 1.58 - u * 0.18, stone('#6f67b2', '#2a2462', by, by + len), LINE);
    }
    // the inner feathers, from the arm down
    for (let i = 0; i < 8; i++) {
      const u = i / 7, bx = 18 + u * 130, by = -20 - u * 190, len = 190 + u * 40;
      feather(x, bx, by, len, 44, 1.62 - u * 0.08, stone('#7c74bc', '#332c6e', by, by + len), LINE);
    }
    // small feathers along the top, in rows, like scales
    for (let r = 0; r < 3; r++) {
      const n = 6 + r;
      for (let i = 0; i < n; i++) {
        const u = i / (n - 1), bx = 14 + u * (200 - r * 18), by = -34 - Math.sin(u * 2.6) * (190 - r * 20) + r * 46, len = 70 + r * 24;
        feather(x, bx, by, len, 34 - r * 3, 1.5 - u * 0.25, stone('#938bcc', '#4a4290', by, by + len), LINE);
      }
    }
    x.restore();
  });
  // the robe, falling in folds to the ground
  x.beginPath(); x.moveTo(cx - 50, sy - 8); x.bezierCurveTo(cx - 66, sy + 120, cx - 96, sy + 300, cx - 104, sy + 400);
  x.quadraticCurveTo(cx, sy + 420, cx + 104, sy + 400); x.bezierCurveTo(cx + 96, sy + 300, cx + 66, sy + 120, cx + 50, sy - 8); x.closePath();
  x.fillStyle = stone('#8f86cc', '#2c2566', sy, sy + 400); x.fill();
  x.strokeStyle = LINE; x.lineWidth = 6; x.stroke();
  x.lineWidth = 3;
  for (let i = 0; i < 8; i++) {
    const u = (i + 0.5) / 8 - 0.5, bx = cx + u * 170;
    x.strokeStyle = 'rgba(20,14,50,0.75)'; x.beginPath(); x.moveTo(cx + u * 60, sy + 120 + R() * 30); x.bezierCurveTo(bx - 8, sy + 220, bx + 8, sy + 320, bx + u * 24, sy + 398); x.stroke();
    x.strokeStyle = 'rgba(200,190,255,0.35)'; x.beginPath(); x.moveTo(cx + u * 60 + 7, sy + 130 + R() * 30); x.bezierCurveTo(bx, sy + 230, bx + 14, sy + 320, bx + u * 24 + 7, sy + 396); x.stroke();
  }
  // hands together at the chest
  x.fillStyle = '#9d95d8'; x.strokeStyle = LINE; x.lineWidth = 3;
  x.beginPath(); x.ellipse(cx - 8, sy + 70, 14, 30, -0.25, 0, TAU); x.fill(); x.stroke();
  x.beginPath(); x.ellipse(cx + 8, sy + 70, 14, 30, 0.25, 0, TAU); x.fill(); x.stroke();
  x.lineWidth = 4; x.beginPath(); x.moveTo(cx - 44, sy + 30); x.quadraticCurveTo(cx - 40, sy + 92, cx - 14, sy + 98); x.moveTo(cx + 44, sy + 30); x.quadraticCurveTo(cx + 40, sy + 92, cx + 14, sy + 98); x.stroke();
  // the head, bowed, hair falling
  x.fillStyle = stone('#b8b0ea', '#6b62a8', sy - 100, sy - 10);
  x.beginPath(); x.ellipse(cx + 3, sy - 50, 30, 37, 0.14, 0, TAU); x.fill(); x.strokeStyle = LINE; x.lineWidth = 4; x.stroke();
  x.fillStyle = '#3a3274';
  x.beginPath(); x.ellipse(cx - 2, sy - 66, 35, 27, 0.12, Math.PI, TAU); x.fill();
  for (let i = 0; i < 8; i++) { x.beginPath(); x.arc(cx - 33 + i * 9, sy - 42 + Math.sin(i * 1.3) * 6, 7, 0, TAU); x.fill(); }
  x.strokeStyle = 'rgba(20,14,50,0.8)'; x.lineWidth = 2; x.beginPath(); x.moveTo(cx - 6, sy - 46); x.lineTo(cx + 4, sy - 44); x.moveTo(cx + 12, sy - 44); x.lineTo(cx + 22, sy - 46); x.stroke();
  // a halo, faint
  x.strokeStyle = 'rgba(240,230,255,0.7)'; x.lineWidth = 4; x.beginPath(); x.ellipse(cx + 2, sy - 96, 38, 9, 0.1, 0, TAU); x.stroke();
  // the pedestal
  const pg = x.createLinearGradient(cx - 130, 0, cx + 130, 0); pg.addColorStop(0, '#5a5298'); pg.addColorStop(1, '#141030');
  x.fillStyle = pg; x.fillRect(cx - 124, sy + 398, 248, 24); x.fillRect(cx - 104, sy + 422, 208, H - sy - 422);
  x.strokeStyle = LINE; x.lineWidth = 4; x.strokeRect(cx - 124, sy + 398, 248, 24); x.strokeRect(cx - 104, sy + 422, 208, H - sy - 424);
  return c;
}

/* ---- a rose on a long stem, with leaves and thorns, the way roses are drawn in letters ---- */
export function roseStem(seed, w, tone) {
  const R = rng(seed), h = Math.round(w * 2.4), c = canvas(w, h), x = c.getContext('2d');
  const head = rose(seed, Math.round(w * 0.9), tone), hx = w / 2, hy = w * 0.45;
  // the stem, curving a little
  const bend = (R() - 0.5) * w * 0.5;
  x.strokeStyle = '#1d3a7a'; x.lineWidth = Math.max(2, w * 0.045); x.lineCap = 'round';
  x.beginPath(); x.moveTo(hx, hy + w * 0.2); x.bezierCurveTo(hx + bend, h * 0.45, hx - bend * 0.6, h * 0.75, hx + bend * 0.3, h - 2); x.stroke();
  x.strokeStyle = '#3f6ad0'; x.lineWidth = Math.max(1, w * 0.015);
  x.beginPath(); x.moveTo(hx + 1, hy + w * 0.2); x.bezierCurveTo(hx + bend + 1, h * 0.45, hx - bend * 0.6 + 1, h * 0.75, hx + bend * 0.3 + 1, h - 2); x.stroke();
  // two leaves and a few thorns
  [[0.5, -1], [0.7, 1]].forEach(function (l, i) {
    const L = leaf(seed + i * 3, w * 0.55, i), ly = h * l[0];
    x.save(); x.translate(hx + bend * 0.2, ly); x.rotate(l[1] > 0 ? -0.5 : Math.PI + 0.5); x.drawImage(L, 0, -L.height / 2); x.restore();
  });
  x.fillStyle = '#16306a';
  for (let i = 0; i < 4; i++) { const ty = h * (0.35 + i * 0.13), tx = hx + bend * 0.25 + (i % 2 ? 1 : -1) * w * 0.025; x.beginPath(); x.moveTo(tx, ty); x.lineTo(tx + (i % 2 ? 1 : -1) * w * 0.06, ty - w * 0.03); x.lineTo(tx, ty - w * 0.05); x.fill(); }
  x.drawImage(head, hx - head.width / 2, hy - head.height / 2);
  return c;
}

/* ---- a gate: brick pillars, iron, scrolls; its doors are painted apart so they can open ---- */
const IRON = '#120a24';
function scroll(x, px, py, r, dir) { x.beginPath(); x.arc(px, py, r, 0, Math.PI * 1.6 * dir, dir < 0); x.stroke(); x.beginPath(); x.arc(px + r * 0.45 * dir, py, r * 0.45, Math.PI, Math.PI * 2.6); x.stroke(); }
export function gateFrame(seed) {
  const R = rng(seed), W = 640, H = 560, c = canvas(W, H), x = c.getContext('2d');
  [[30, 130], [510, 130]].forEach(function (p) {
    const g = x.createLinearGradient(p[0], 0, p[0] + 100, 0); g.addColorStop(0, '#6d3a72'); g.addColorStop(1, '#2a1238');
    x.fillStyle = g; x.fillRect(p[0], p[1], 100, H - p[1]);
    x.strokeStyle = 'rgba(15,5,25,0.55)'; x.lineWidth = 2;
    for (let y = p[1] + 14; y < H; y += 16) { x.beginPath(); x.moveTo(p[0], y); x.lineTo(p[0] + 100, y); x.stroke(); for (let bx = p[0] + ((y / 16) % 2 ? 0 : 25); bx < p[0] + 100; bx += 50) { x.beginPath(); x.moveTo(bx, y); x.lineTo(bx, y - 16); x.stroke(); } }
    x.fillStyle = '#3a1d4a'; x.fillRect(p[0] - 10, p[1] - 16, 120, 18);
    x.beginPath(); x.arc(p[0] + 50, p[1] - 34, 18, 0, TAU); x.fill();
  });
  x.strokeStyle = IRON; x.lineWidth = 6; x.lineCap = 'round';
  x.beginPath(); x.moveTo(130, 150); x.bezierCurveTo(200, 40, 440, 40, 510, 150); x.stroke();          // the arch
  x.lineWidth = 4;
  for (let i = 0; i < 9; i++) { const px = 160 + i * 40, top = 150 - Math.sin((i + 0.5) / 9 * Math.PI) * 78; x.beginPath(); x.moveTo(px, 150); x.lineTo(px, top + 6); x.stroke(); }
  scroll(x, 280, 95, 18, 1); scroll(x, 360, 95, 18, -1);
  x.beginPath(); x.arc(320, 70, 14, 0, TAU); x.stroke(); x.beginPath(); x.moveTo(320, 56); x.lineTo(320, 20); x.stroke();
  x.beginPath(); x.moveTo(306, 34); x.lineTo(320, 18); x.lineTo(334, 34); x.stroke();
  void R;
  return c;
}
export function gateDoor(seed) {
  const W = 190, H = 400, c = canvas(W, H), x = c.getContext('2d');
  x.strokeStyle = IRON; x.lineCap = 'round';
  x.lineWidth = 7; x.strokeRect(4, 4, W - 8, H - 8);
  x.lineWidth = 5; [70, 250].forEach(function (y) { x.beginPath(); x.moveTo(4, y); x.lineTo(W - 4, y); x.stroke(); });
  x.lineWidth = 4; for (let px = 22; px < W - 10; px += 21) { x.beginPath(); x.moveTo(px, 4); x.lineTo(px, H - 4); x.stroke(); }
  x.lineWidth = 3; for (let px = 32; px < W - 20; px += 42) { scroll(x, px, 38, 12, 1); scroll(x, px + 21, 38, 12, -1); }
  x.beginPath(); x.arc(W / 2, 160, 34, 0, TAU); x.stroke(); x.beginPath(); x.arc(W / 2, 160, 16, 0, TAU); x.stroke();
  return c;
}

/* ---- candles, softened, with wax run down them ---- */
export function candle(seed, w, h) {
  const R = rng(seed), c = canvas(w, h + w * 0.3), x = c.getContext('2d'), top = w * 0.18;
  const g = x.createLinearGradient(0, 0, w, 0);
  g.addColorStop(0, '#e3c6f2'); g.addColorStop(0.45, '#b994dc'); g.addColorStop(1, '#4f3590');
  x.fillStyle = g;
  x.beginPath(); x.moveTo(0, top);
  for (let i = 0; i <= 6; i++) x.lineTo(w * i / 6, top + (R() - 0.5) * w * 0.16 + (i % 3 === 0 ? -w * 0.1 : 0));
  x.lineTo(w, h); x.quadraticCurveTo(w / 2, h + w * 0.12, 0, h); x.closePath(); x.fill();
  x.fillStyle = 'rgba(240,215,255,0.75)';
  for (let i = 0; i < 4; i++) { const dx = R() * w, len = h * (0.15 + R() * 0.4); x.beginPath(); x.ellipse(dx, top + len / 2, w * 0.05, len / 2, 0, 0, TAU); x.fill(); }
  const pool = x.createRadialGradient(w / 2, top, 0, w / 2, top, w * 0.5); pool.addColorStop(0, '#fff2d8'); pool.addColorStop(1, 'rgba(255,220,240,0)');
  x.fillStyle = pool; x.beginPath(); x.ellipse(w / 2, top + w * 0.02, w * 0.42, w * 0.1, 0, 0, TAU); x.fill();
  x.strokeStyle = '#2a1830'; x.lineWidth = Math.max(1, w * 0.03); x.beginPath(); x.moveTo(w / 2, top); x.lineTo(w / 2 + w * 0.02, top - w * 0.12); x.stroke();
  return c;
}
export function flame(x, px, py, s, t, seed) {
  const f = 0.85 + 0.15 * Math.sin(t * 9 + seed) + 0.08 * Math.sin(t * 23 + seed * 3), sway = Math.sin(t * 2.3 + seed) * s * 0.08;
  const glow = x.createRadialGradient(px, py - s * 0.3, 0, px, py - s * 0.3, s * 3.2);
  glow.addColorStop(0, 'rgba(255,214,240,0.55)'); glow.addColorStop(1, 'rgba(255,200,240,0)');
  x.fillStyle = glow; x.beginPath(); x.arc(px, py - s * 0.3, s * 3.2, 0, TAU); x.fill();
  const g = x.createRadialGradient(px, py - s * 0.2, 0, px, py - s * 0.4, s * f);
  g.addColorStop(0, '#ffffff'); g.addColorStop(0.35, '#fff1c8'); g.addColorStop(0.8, '#ff9fd0'); g.addColorStop(1, 'rgba(255,120,200,0)');
  x.fillStyle = g;
  x.beginPath(); x.moveTo(px - s * 0.28, py); x.quadraticCurveTo(px - s * 0.32, py - s * 0.7, px + sway, py - s * 1.6 * f); x.quadraticCurveTo(px + s * 0.32, py - s * 0.7, px + s * 0.28, py); x.quadraticCurveTo(px, py + s * 0.18, px - s * 0.28, py); x.fill();
}
export function glassPlate(seed, w, h) {
  const R = rng(seed), c = canvas(w, h), x = c.getContext('2d');
  const pg = x.createRadialGradient(w / 2, h * 0.45, 0, w / 2, h / 2, w / 2);
  pg.addColorStop(0, '#2b2a5e'); pg.addColorStop(0.85, '#15143a'); pg.addColorStop(1, 'rgba(10,8,30,0)');
  x.fillStyle = pg; x.beginPath(); x.ellipse(w / 2, h / 2, w / 2, h / 2, 0, 0, TAU); x.fill();
  const tones = [['#bfe6ff', '#3f7fd0'], ['#a9ffd0', '#1f9a6a'], ['#e6d2ff', '#7b55d6'], ['#d8f2ff', '#5d8fb8']];
  for (let i = 0; i < 70; i++) {
    const a = R() * TAU, r = Math.sqrt(R()) * 0.46, bx = w / 2 + Math.cos(a) * r * w, by = h / 2 + Math.sin(a) * r * h, s = w * (0.022 + R() * 0.025), T = tones[Math.floor(R() * tones.length)];
    const g = x.createRadialGradient(bx - s * 0.3, by - s * 0.3, 0, bx, by, s);
    g.addColorStop(0, '#ffffff'); g.addColorStop(0.3, T[0]); g.addColorStop(1, T[1]);
    x.fillStyle = g; x.beginPath(); x.ellipse(bx, by, s, s * 0.8, 0, 0, TAU); x.fill();
  }
  return c;
}

/* ---- the moon, and soft fog ---- */
export function moon(seed, size) {
  const R = rng(seed), c = canvas(size, size), x = c.getContext('2d'), r = size * 0.42;
  const halo = x.createRadialGradient(size / 2, size / 2, r * 0.9, size / 2, size / 2, size / 2);
  halo.addColorStop(0, 'rgba(220,200,255,0.55)'); halo.addColorStop(1, 'rgba(200,170,255,0)');
  x.fillStyle = halo; x.fillRect(0, 0, size, size);
  const g = x.createRadialGradient(size * 0.42, size * 0.4, r * 0.1, size / 2, size / 2, r);
  g.addColorStop(0, '#fbf6ff'); g.addColorStop(0.7, '#e2d4ff'); g.addColorStop(1, '#b59ef0');
  x.fillStyle = g; x.beginPath(); x.arc(size / 2, size / 2, r, 0, TAU); x.fill();
  for (let i = 0; i < 16; i++) { const a = R() * TAU, d = Math.sqrt(R()) * r * 0.8, s = r * (0.05 + R() * 0.14); x.fillStyle = 'rgba(140,110,200,' + (0.15 + R() * 0.25) + ')'; x.beginPath(); x.arc(size / 2 + Math.cos(a) * d, size / 2 + Math.sin(a) * d, s, 0, TAU); x.fill(); }
  return c;
}
export function fog(size, tone) {
  const c = canvas(size, size), x = c.getContext('2d');
  const g = x.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  g.addColorStop(0, tone || 'rgba(190,160,255,0.35)'); g.addColorStop(1, 'rgba(190,160,255,0)');
  x.fillStyle = g; x.fillRect(0, 0, size, size);
  return c;
}

/* ---- the stains of a photocopy: blots, specks, arrows, a date ---- */
export function stains(seed, W, H) {
  const R = rng(seed), c = canvas(W, H), x = c.getContext('2d');
  x.fillStyle = '#0c0814'; x.fillRect(0, 0, W, H);
  const paper = x.createLinearGradient(0, 0, W * 0.45, 0); paper.addColorStop(0, '#f6efd8'); paper.addColorStop(1, 'rgba(246,239,216,0)');
  x.fillStyle = paper; x.fillRect(0, 0, W * 0.45, H);
  const tones = ['#ff7be6', '#c25bff', '#ffd1f5', '#8a4bff', '#ffe9a8'];
  for (let i = 0; i < 260; i++) {
    const cx = W * (0.2 + 0.7 * R()), cy = H * R(), r = W * (0.006 + Math.pow(R(), 3) * 0.08);
    if (Math.hypot((cx - W * 0.5) / W, (cy - H * 0.5) / H) > 0.45 + R() * 0.2) continue;
    x.fillStyle = tones[Math.floor(R() * tones.length)]; x.globalAlpha = 0.35 + R() * 0.6;
    x.beginPath(); x.arc(cx, cy, r, 0, TAU); x.fill();
  }
  // the photocopier's hardness: every pixel either ink or not
  const d = x.getImageData(0, 0, W, H), p = d.data;
  for (let i = 0; i < p.length; i += 4) { const n = R(); if (n < 0.08) { p[i] *= 0.3; p[i + 1] *= 0.3; p[i + 2] *= 0.3; } else if (n > 0.985) { p[i] = 255; p[i + 1] = 240; p[i + 2] = 255; } }
  x.putImageData(d, 0, 0);
  x.globalAlpha = 1; x.strokeStyle = '#e9d6ff'; x.fillStyle = '#e9d6ff'; x.lineWidth = Math.max(1, W * 0.003);
  for (let i = 0; i < 3; i++) {
    const ax = W * (0.2 + R() * 0.6), ay = H * (0.15 + R() * 0.7), dir = Math.floor(R() * 4), L = W * 0.08;
    const dx = [0, L, 0, -L][dir], dy = [L, 0, -L, 0][dir];
    x.beginPath(); x.moveTo(ax, ay); x.lineTo(ax + dx, ay + dy); x.stroke();
    x.beginPath(); x.moveTo(ax + dx, ay + dy); x.lineTo(ax + dx * 0.7 - dy * 0.2, ay + dy * 0.7 - dx * 0.2); x.lineTo(ax + dx * 0.7 + dy * 0.2, ay + dy * 0.7 + dx * 0.2); x.closePath(); x.stroke();
  }
  x.font = Math.round(W * 0.022) + 'px "IBM Plex Mono", monospace';
  x.fillText(String(1 + Math.floor(R() * 28)).padStart(2, '0') + '  ' + String(1 + Math.floor(R() * 12)).padStart(2, '0') + '  ' + String(Math.floor(R() * 30)).padStart(2, '0'), W * 0.8, H * 0.56);
  return c;
}

/* ---- boughs, bare, reaching in from one side: thick where they come in, bending and
 * drooping, splitting again and again until they end in fine twigs ---- */
export function branches(seed, W, H, right) {
  const R = rng(seed), c = canvas(W, H), x = c.getContext('2d');
  if (right) { x.translate(W, 0); x.scale(-1, 1); }
  x.strokeStyle = '#0b0620'; x.lineCap = 'round'; x.lineJoin = 'round';
  function grow(px, py, a, len, w, depth) {
    const steps = 5, bend = (R() - 0.5) * 0.6;
    let cx = px, cy = py, ang = a;
    for (let i = 0; i < steps; i++) {
      const nx = cx + Math.cos(ang) * len / steps, ny = cy + Math.sin(ang) * len / steps;
      x.lineWidth = Math.max(0.6, w * (1 - i / steps * 0.35));
      x.beginPath(); x.moveTo(cx, cy); x.lineTo(nx, ny); x.stroke();
      cx = nx; cy = ny; ang += bend / steps + (Math.PI / 2 - ang) * 0.025;     // and the weight of it pulls it down
    }
    if (depth >= 7 || w < 0.9) return;
    const kids = depth < 1 ? 2 : (R() < 0.65 ? 2 : 3);
    for (let k = 0; k < kids; k++) grow(cx, cy, ang + (k - (kids - 1) / 2) * (0.5 + R() * 0.35) + (R() - 0.5) * 0.3, len * (0.6 + R() * 0.2), w * 0.64, depth + 1);
    // small twigs along the way
    if (depth > 2 && R() < 0.8) { x.lineWidth = Math.max(0.6, w * 0.4); x.beginPath(); x.moveTo(cx, cy); x.lineTo(cx + Math.cos(ang - 1) * len * 0.25, cy + Math.sin(ang - 1) * len * 0.25); x.stroke(); }
  }
  grow(-8, H * (0.08 + R() * 0.12), 0.12 + R() * 0.25, W * 0.34, Math.max(6, W * 0.025), 0);
  if (R() < 0.7) grow(-8, H * (0.3 + R() * 0.2), -0.1 + R() * 0.2, W * 0.24, Math.max(4, W * 0.018), 1);
  return c;
}
