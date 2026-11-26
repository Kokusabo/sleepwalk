/* angels.js - angels of stone, each in its own pose: praying, weeping into their hands,
 * holding up a wreath, sounding a trumpet, pointing at the sky, kneeling, or a small
 * cherub sitting with its chin in its hand. They are lit from the upper left, so every
 * part of them has a light side and a dark side; their wings are laid feather by feather,
 * their robes fall in folds, a mantle is thrown over one shoulder, they stand on pedestals
 * with a front, a side and a top; and the stone is grainy, cracked, and has moss on it.
 * And the graves round them: arches, crosses, obelisks. */
import { TAU, rng, canvas } from './paint.js?v=6';

export const POSES = ['pray', 'weep', 'wreath', 'trumpet', 'point', 'kneel', 'cherub'];
const LINE = '#07051a';
const DEEP = [30, 24, 74], LIGHT = [242, 236, 255];
function tone(v, a) {
  v = Math.max(0, Math.min(1, v));
  const c = DEEP.map(function (d, i) { return Math.round(d + (LIGHT[i] - d) * v); });
  return a === undefined ? 'rgb(' + c.join(',') + ')' : 'rgba(' + c.join(',') + ',' + a + ')';
}
const mid = function (a, b) { return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; };
// a soft line through points (through their midpoints, so every corner is rounded)
function smoothPath(x, pts, close) {
  const n = pts.length;
  x.beginPath();
  if (close) {
    const m0 = mid(pts[n - 1], pts[0]); x.moveTo(m0[0], m0[1]);
    for (let i = 0; i < n; i++) { const p = pts[i], m = mid(p, pts[(i + 1) % n]); x.quadraticCurveTo(p[0], p[1], m[0], m[1]); }
    x.closePath();
  } else {
    x.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < n - 1; i++) { const m = mid(pts[i], pts[i + 1]); x.quadraticCurveTo(pts[i][0], pts[i][1], m[0], m[1]); }
    x.lineTo(pts[n - 1][0], pts[n - 1][1]);
  }
}
function ink(x, w) { x.strokeStyle = LINE; x.lineWidth = w; x.lineJoin = 'round'; x.lineCap = 'round'; x.stroke(); }
// stone lit from the upper left: light at one edge, dark at the other
function stoneFill(x, x0, x1, y0, y1, lit) {
  const g = x.createLinearGradient(x0, y0, x1, y0 + (y1 - y0) * 0.3);
  g.addColorStop(0, tone(0.92 * lit)); g.addColorStop(0.3, tone(0.7 * lit)); g.addColorStop(0.7, tone(0.38 * lit)); g.addColorStop(1, tone(0.12 * lit));
  return g;
}
// a fold: a dark crease, and beside it the edge of cloth that catches the light
function crease(x, pts, w) {
  smoothPath(x, pts); x.strokeStyle = tone(0.03, 0.85); x.lineWidth = w; x.lineCap = 'round'; x.stroke();
  x.save(); x.translate(-w * 0.9, -w * 0.3); smoothPath(x, pts); x.strokeStyle = tone(1, 0.5); x.lineWidth = w * 0.6; x.stroke(); x.restore();
}
// an arm, a sleeve, a trumpet: a bent tube from a to b, wide w0 at a and w1 at b
function limb(x, a, c, b, w0, w1, lit) {
  const L = [], Rt = [], N = 16;
  for (let i = 0; i <= N; i++) {
    const t = i / N, u = 1 - t;
    const px = u * u * a[0] + 2 * u * t * c[0] + t * t * b[0], py = u * u * a[1] + 2 * u * t * c[1] + t * t * b[1];
    const dx = 2 * u * (c[0] - a[0]) + 2 * t * (b[0] - c[0]), dy = 2 * u * (c[1] - a[1]) + 2 * t * (b[1] - c[1]), l = Math.hypot(dx, dy) || 1;
    const nx = -dy / l, ny = dx / l, w = (w0 + (w1 - w0) * t) / 2;
    L.push([px + nx * w, py + ny * w]); Rt.push([px - nx * w, py - ny * w]);
  }
  const pts = L.concat(Rt.reverse());
  x.beginPath(); x.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) x.lineTo(pts[i][0], pts[i][1]); x.closePath();
  const m = [(a[0] + b[0] + c[0] * 2) / 4, (a[1] + b[1] + c[1] * 2) / 4], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1;
  let nx = -dy / l, ny = dx / l;
  if (nx + ny > 0) { nx = -nx; ny = -ny; }                       // the side that faces the light
  const ww = Math.max(w0, w1) * 0.6;
  const g = x.createLinearGradient(m[0] + nx * ww, m[1] + ny * ww, m[0] - nx * ww, m[1] - ny * ww);
  g.addColorStop(0, tone(0.95 * lit)); g.addColorStop(0.45, tone(0.6 * lit)); g.addColorStop(1, tone(0.16 * lit));
  x.fillStyle = g; x.fill(); ink(x, 4);
}
// an arm: the upper arm in its sleeve, the elbow, the forearm
function arm(x, S, E, Hd, lit, w) {
  w = w || 40;
  const bend = function (a, b, k) { const m = mid(a, b), dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1; return [m[0] - dy / l * k, m[1] + dx / l * k]; };
  limb(x, S, bend(S, E, 5), E, w, w * 0.84, lit);
  for (let i = 0; i < 3; i++) { const t = 0.3 + i * 0.2; crease(x, [[S[0] + (E[0] - S[0]) * t - 9, S[1] + (E[1] - S[1]) * t], [S[0] + (E[0] - S[0]) * (t + 0.08) + 9, S[1] + (E[1] - S[1]) * (t + 0.08)]], 2.4); }
  blob(x, E[0], E[1], w * 0.42, w * 0.42, 0, lit);
  limb(x, E, bend(E, Hd, -4), Hd, w * 0.8, w * 0.6, lit);
}
function blob(x, px, py, rx, ry, rot, lit) {
  x.save(); x.translate(px, py); x.rotate(rot);
  const g = x.createRadialGradient(-rx * 0.35, -ry * 0.35, 0, 0, 0, Math.max(rx, ry) * 1.05);
  g.addColorStop(0, tone(0.98 * lit)); g.addColorStop(0.55, tone(0.62 * lit)); g.addColorStop(1, tone(0.18 * lit));
  x.fillStyle = g; x.beginPath(); x.ellipse(0, 0, rx, ry, 0, 0, TAU); x.fill(); ink(x, 4);
  x.restore();
}
function hand(x, px, py, rx, ry, rot, lit) {
  blob(x, px, py, rx, ry, rot, lit);
  x.save(); x.translate(px, py); x.rotate(rot);
  x.strokeStyle = tone(0.05, 0.7); x.lineWidth = 1.6;
  for (let i = -1; i <= 1; i++) { x.beginPath(); x.moveTo(i * rx * 0.42, -ry * 0.92); x.lineTo(i * rx * 0.42, -ry * 0.15); x.stroke(); }
  x.restore();
}
function shade(x, px, py, rx, ry) { x.fillStyle = 'rgba(8,5,25,0.38)'; x.beginPath(); x.ellipse(px, py, rx || 42, ry || 16, 0, 0, TAU); x.fill(); }

/* ---- a head: bowed or raised, eyes closed, hair falling or curled, sometimes a halo ---- */
function head(x, hx, hy, s, tilt, o) {
  o = o || {};
  x.save(); x.translate(hx, hy); x.rotate(tilt);
  const rx = 30 * s, ry = 37 * s;
  if (o.halo) { x.beginPath(); x.ellipse(0, -ry * 1.22, rx * 1.4, rx * 0.34, 0, 0, TAU); x.strokeStyle = LINE; x.lineWidth = 9 * s; x.stroke(); x.strokeStyle = tone(1, 0.9); x.lineWidth = 5 * s; x.stroke(); }
  if (!o.curls) {                                                    // hair falling to the shoulders, behind
    smoothPath(x, [[-rx * 1.15, -ry * 0.3], [-rx * 1.3, ry * 0.8], [-rx * 0.8, ry * 1.4], [0, ry * 0.95], [rx * 0.8, ry * 1.4], [rx * 1.3, ry * 0.8], [rx * 1.15, -ry * 0.3], [0, -ry * 1.2]], true);
    x.fillStyle = stoneFill(x, -rx * 1.3, rx * 1.3, -ry, ry, 0.55); x.fill(); ink(x, 3);
    for (let i = 0; i < 5; i++) { const u = (i + 0.5) / 5 - 0.5; crease(x, [[u * rx * 2.2, ry * 0.1], [u * rx * 2.5, ry * 0.8], [u * rx * 2.2, ry * 1.25]], 2.2); }
  }
  const g = x.createRadialGradient(-rx * 0.35, -ry * 0.35, 0, 0, 0, ry * 1.05);
  g.addColorStop(0, tone(1)); g.addColorStop(0.55, tone(0.72)); g.addColorStop(1, tone(0.26));
  x.fillStyle = g; x.beginPath(); x.ellipse(0, 0, rx, ry, 0, 0, TAU); x.fill();
  x.save(); x.clip(); x.fillStyle = tone(0.03, 0.28); x.beginPath(); x.ellipse(rx * 0.55, ry * 0.15, rx * 0.55, ry * 0.95, 0, 0, TAU); x.fill(); x.restore();
  x.beginPath(); x.ellipse(0, 0, rx, ry, 0, 0, TAU); ink(x, 3.5);
  // closed eyes, the line of the nose, a small mouth
  x.strokeStyle = tone(0.05, 0.85); x.lineWidth = 2.4 * s; x.lineCap = 'round';
  [-1, 1].forEach(function (k) { x.beginPath(); x.arc(k * rx * 0.38, -ry * 0.04, rx * 0.22, 0.25, Math.PI - 0.25); x.stroke(); x.beginPath(); x.moveTo(k * rx * 0.58, -ry * 0.26); x.quadraticCurveTo(k * rx * 0.38, -ry * 0.38, k * rx * 0.16, -ry * 0.26); x.stroke(); });
  x.beginPath(); x.moveTo(rx * 0.04, -ry * 0.1); x.quadraticCurveTo(rx * 0.14, ry * 0.3, -rx * 0.04, ry * 0.36); x.stroke();
  x.beginPath(); x.moveTo(-rx * 0.18, ry * 0.58); x.quadraticCurveTo(0, ry * 0.65, rx * 0.18, ry * 0.58); x.stroke();
  // curls on top, each with its own light side
  const n = o.curls ? 16 : 11, span = o.curls ? 1.25 : 0.95;
  for (let i = 0; i < n; i++) {
    const a = Math.PI * (1.5 - span / 2) + i / (n - 1) * Math.PI * span, px = Math.cos(a) * rx * 0.95, py = Math.sin(a) * ry * 0.92 - ry * 0.05, r = (o.curls ? 11 : 9) * s;
    const cg = x.createRadialGradient(px - r * 0.4, py - r * 0.4, 0, px, py, r);
    cg.addColorStop(0, tone(0.85)); cg.addColorStop(1, tone(0.22));
    x.fillStyle = cg; x.beginPath(); x.arc(px, py, r, 0, TAU); x.fill(); ink(x, 2);
  }
  x.restore();
}

/* ---- wings: the whole shape first, then the long flight feathers, the inner ones, and
 * small feathers in rows along the top, like scales ---- */
const WINGS = {
  raised: { wrist: [175, -250], trail: Math.PI / 2 - 0.06, fan: 0.45, lp: 420, ls: 300 },
  spread: { wrist: [205, -95], trail: Math.PI / 2 - 0.3, fan: 0.75, lp: 240, ls: 220 },
  half: { wrist: [150, -175], trail: Math.PI / 2 - 0.1, fan: 0.55, lp: 360, ls: 270 },
  folded: { wrist: [95, -70], trail: Math.PI / 2 + 0.05, fan: 0.14, lp: 440, ls: 360 },
  cherub: { wrist: [62, -70], trail: Math.PI / 2 - 0.55, fan: 0.8, lp: 110, ls: 88 }
};
function feather(x, f, lit) {
  x.save(); x.translate(f.b[0], f.b[1]); x.rotate(f.a);
  const len = f.len, wid = f.wid;
  x.beginPath(); x.moveTo(0, -wid * 0.42);
  x.quadraticCurveTo(len * 0.5, -wid * 0.62, len, -wid * 0.06); x.quadraticCurveTo(len * 1.03, wid * 0.18, len * 0.9, wid * 0.34);
  x.quadraticCurveTo(len * 0.5, wid * 0.62, 0, wid * 0.42); x.closePath();
  const g = x.createLinearGradient(0, -wid / 2, 0, wid / 2);
  g.addColorStop(0, tone(0.95 * lit)); g.addColorStop(0.5, tone(0.6 * lit)); g.addColorStop(1, tone(0.22 * lit));
  x.fillStyle = g; x.fill(); ink(x, 2.6);
  x.strokeStyle = tone(1, 0.45); x.lineWidth = 1.4; x.beginPath(); x.moveTo(len * 0.04, 0); x.lineTo(len * 0.86, 0); x.stroke();
  x.restore();
}
function wing(x, sx, sy, side, o, lit) {
  x.save(); x.translate(sx, sy); x.scale(side, 1);
  const Wr = o.wrist, C = [Wr[0] * 0.25, Wr[1] * 0.9];
  const arm = function (t) { const u = 1 - t; return [2 * u * t * C[0] + t * t * Wr[0], 2 * u * t * C[1] + t * t * Wr[1]]; };
  const tip = function (f) { return [f.b[0] + Math.cos(f.a) * f.len, f.b[1] + Math.sin(f.a) * f.len]; };
  const prim = [], sec = [], nP = 8, nS = 9;
  for (let i = 0; i < nP; i++) { const u = i / (nP - 1); prim.push({ b: arm(1 - u * 0.22), a: o.trail - o.fan * (1 - u), len: o.lp * (1 - 0.22 * u), wid: o.lp * 0.13 }); }
  const innerY = tip(prim[nP - 1])[1];
  for (let i = 0; i < nS; i++) {
    const v = i / (nS - 1), b = arm(0.05 + 0.75 * v), a = o.trail + 0.12 * (1 - v);
    const want = o.ls * 0.8 + (innerY * 0.96 - o.ls * 0.8) * v;        // the trailing edge runs from the body to the flight feathers
    sec.push({ b: b, a: a, len: Math.max(o.ls * 0.35, (want - b[1]) / Math.max(0.3, Math.sin(a))), wid: o.ls * 0.21 });
  }
  const sil = [[0, 0]];
  for (let i = 0; i <= 10; i++) sil.push(arm(i / 10));
  prim.forEach(function (f) { sil.push(tip(f)); });
  for (let i = nS - 1; i >= 0; i--) sil.push(tip(sec[i]));
  x.beginPath(); sil.forEach(function (p, i) { if (i) x.lineTo(p[0], p[1]); else x.moveTo(p[0], p[1]); }); x.closePath();
  x.fillStyle = tone(0.1); x.fill(); ink(x, 8);
  x.save(); x.beginPath(); sil.forEach(function (p, i) { if (i) x.lineTo(p[0], p[1]); else x.moveTo(p[0], p[1]); }); x.closePath(); x.clip();
  prim.forEach(function (f, i) { feather(x, f, lit * (0.75 + 0.25 * i / nP)); });
  for (let i = nS - 1; i >= 0; i--) feather(x, sec[i], lit * (0.7 + 0.2 * i / nS));
  for (let r = 2; r >= 0; r--) {                                       // coverts, in rows from the arm down
    const n = 9 - r;
    for (let i = 0; i < n; i++) {
      const v = i / (n - 1), base = arm(0.04 + 0.86 * v), gap = o.ls * 0.15 * r;
      const b = [base[0] + Math.cos(o.trail) * gap, base[1] + Math.sin(o.trail) * gap], len = o.ls * (0.26 + 0.1 * r);
      feather(x, { b: b, a: o.trail - 0.15 * v, len: len, wid: len * 0.45 }, lit * (1.05 - r * 0.1));
    }
  }
  x.restore();
  x.beginPath(); sil.forEach(function (p, i) { if (i) x.lineTo(p[0], p[1]); else x.moveTo(p[0], p[1]); }); x.closePath(); ink(x, 5);
  // the leading edge of the wing, catching the light
  x.beginPath(); x.moveTo(0, 0); x.quadraticCurveTo(C[0], C[1], Wr[0], Wr[1]); ink(x, 9);
  x.save(); x.translate(-2, -3); x.beginPath(); x.moveTo(0, 0); x.quadraticCurveTo(C[0], C[1], Wr[0], Wr[1]); x.strokeStyle = tone(1, 0.75); x.lineWidth = 3.5; x.stroke(); x.restore();
  x.restore();
}

/* ---- robes and mantles ---- */
function neck(x, cx, sy) { x.fillStyle = stoneFill(x, cx - 16, cx + 16, sy - 30, sy + 6, 0.9); x.fillRect(cx - 15, sy - 36, 30, 42); x.strokeStyle = LINE; x.lineWidth = 3; x.strokeRect(cx - 15, sy - 36, 30, 42); }
function robe(x, R, cx, top, hem, h0, h1, lit) {
  const H = hem - top;
  const pts = [[cx - h0 * 0.45, top - 8], [cx - h0, top + 6], [cx - h0 * 1.12, top + H * 0.28], [cx - h1 * 0.88, top + H * 0.68], [cx - h1, hem - 4]];
  for (let i = 1; i < 8; i++) { const u = i / 8; pts.push([cx - h1 + u * 2 * h1, hem + 6 + Math.sin(u * TAU * 2 + R() * 0.6) * 7]); }
  pts.push([cx + h1, hem - 4], [cx + h1 * 0.88, top + H * 0.68], [cx + h0 * 1.12, top + H * 0.28], [cx + h0, top + 6], [cx + h0 * 0.45, top - 8]);
  smoothPath(x, pts, true);
  x.fillStyle = stoneFill(x, cx - h1, cx + h1, top, hem, lit); x.fill();
  x.save(); x.clip();
  for (let i = 0; i < 8; i++) {
    const u = (i + 0.5) / 8 - 0.5, x0 = cx + u * h0 * 1.4, x1 = cx + u * h1 * 2.1;
    crease(x, [[x0, top + H * (0.22 + R() * 0.12)], [(x0 + x1) / 2 + (R() - 0.5) * 14, top + H * 0.62], [x1, hem + 10]], 4.5);
  }
  x.fillStyle = tone(0.02, 0.55); x.fillRect(cx - h1 - 10, hem - 12, h1 * 2 + 20, 30);   // the hem turns under, in shadow
  const g = x.createLinearGradient(cx + h1 * 0.25, 0, cx + h1, 0); g.addColorStop(0, 'rgba(10,6,30,0)'); g.addColorStop(1, 'rgba(10,6,30,0.5)');
  x.fillStyle = g; x.fillRect(cx, top - 10, h1 + 12, H + 30);
  x.restore();
  smoothPath(x, pts, true); ink(x, 6);
}
function mantle(x, R, cx, top, hem, h0, h1, lit) {
  const H = hem - top;
  const pts = [[cx - h0 * 1.04, top + 4], [cx - h0 * 0.2, top + 2], [cx + h0 * 0.35, top + H * 0.12], [cx + h1 * 0.75, top + H * 0.42], [cx + h1 * 0.98, top + H * 0.6],
    [cx + h1 * 0.55, top + H * 0.65], [cx - h0 * 0.3, top + H * 0.46], [cx - h0 * 1.06, top + H * 0.3]];
  smoothPath(x, pts, true);
  x.fillStyle = stoneFill(x, cx - h0, cx + h1, top, top + H * 0.6, lit * 1.08); x.fill();
  x.save(); x.clip();
  for (let i = 0; i < 5; i++) { const u = (i + 1) / 6; crease(x, [[cx - h0 * 1.2, top + H * (0.04 + u * 0.3)], [cx + (R() - 0.5) * 10, top + H * (0.12 + u * 0.33)], [cx + h1 * 1.05, top + H * (0.36 + u * 0.3)]], 3.4); }
  x.restore();
  smoothPath(x, pts, true); ink(x, 5);
}

/* ---- pedestals and slabs of stone, with a front, a side and a top ---- */
function slab(x, x0, y0, w, h, d, lit) {
  lit = lit === undefined ? 1 : lit;
  x.lineWidth = 3; x.strokeStyle = LINE; x.lineJoin = 'round';
  x.beginPath(); x.moveTo(x0, y0); x.lineTo(x0 + d, y0 - d * 0.55); x.lineTo(x0 + w + d, y0 - d * 0.55); x.lineTo(x0 + w, y0); x.closePath(); x.fillStyle = tone(0.86 * lit); x.fill(); x.stroke();
  x.beginPath(); x.moveTo(x0 + w, y0); x.lineTo(x0 + w + d, y0 - d * 0.55); x.lineTo(x0 + w + d, y0 + h - d * 0.55); x.lineTo(x0 + w, y0 + h); x.closePath(); x.fillStyle = tone(0.14 * lit); x.fill(); x.stroke();
  const g = x.createLinearGradient(x0, 0, x0 + w, 0); g.addColorStop(0, tone(0.74 * lit)); g.addColorStop(1, tone(0.3 * lit));
  x.fillStyle = g; x.fillRect(x0, y0, w, h); x.strokeRect(x0, y0, w, h);
}
function pedestal(x, cx, top) {
  const w = 240, d = 34;
  slab(x, cx - w * 0.62, top + 168, w * 1.24, 34, d);
  slab(x, cx - w * 0.5, top + 34, w, 134, d);
  slab(x, cx - w * 0.6, top, w * 1.2, 34, d);
  x.strokeStyle = tone(0.05, 0.85); x.lineWidth = 3; x.strokeRect(cx - w * 0.38, top + 58, w * 0.76, 88);
  x.strokeStyle = tone(1, 0.4); x.lineWidth = 2; x.strokeRect(cx - w * 0.38 + 3, top + 61, w * 0.76, 88);
  for (let i = 0; i < 3; i++) { x.strokeStyle = tone(0.05, 0.75); x.lineWidth = 3; x.beginPath(); x.moveTo(cx - w * 0.26 + i * 8, top + 84 + i * 20); x.lineTo(cx + w * 0.26 - i * 16, top + 84 + i * 20); x.stroke(); }
}
// the stone gets old: grain, cracks, moss in the creases
function weather(x, R, W, H, cx, base, n) {
  x.save(); x.globalCompositeOperation = 'source-atop';
  for (let i = 0; i < (n || 900); i++) { const px = R() * W, py = R() * H, r = 2 + R() * 3; x.fillStyle = R() < 0.6 ? 'rgba(8,5,25,' + (0.06 + R() * 0.12) + ')' : 'rgba(236,230,255,' + (0.05 + R() * 0.1) + ')'; x.fillRect(px, py, r, r); }
  x.strokeStyle = 'rgba(6,4,20,0.85)'; x.lineWidth = 2;
  for (let i = 0; i < 6; i++) { let px = cx + (R() - 0.5) * 300, py = base - R() * 520; x.beginPath(); x.moveTo(px, py); for (let k = 0; k < 6; k++) { px += (R() - 0.5) * 30; py += 10 + R() * 22; x.lineTo(px, py); } x.stroke(); }
  for (let i = 0; i < 16; i++) { x.fillStyle = 'rgba(40,115,128,' + (0.15 + R() * 0.25) + ')'; x.beginPath(); x.ellipse(cx + (R() - 0.5) * 420, base + 40 - R() * 90 - (R() < 0.35 ? R() * 420 : 0), 10 + R() * 30, 6 + R() * 14, 0, 0, TAU); x.fill(); }
  x.restore();
}

/* ---- the poses ---- */
const STAND = 400;
function standing(x, R, cx, base, wings, front, wide) {
  const sy = base - STAND;
  if (wings) { wing(x, cx - 34, sy + 14, -1, WINGS[wings], 0.95); wing(x, cx + 34, sy + 14, 1, WINGS[wings], 0.62); }
  neck(x, cx, sy);
  robe(x, R, cx, sy, base, 58, wide || 116, 1);
  mantle(x, R, cx, sy, base, 58, wide || 116, 1);
  front(sy);
}
function wreath(x, px, py, r) {
  x.beginPath(); x.arc(px, py, r, 0, TAU); x.strokeStyle = LINE; x.lineWidth = 26; x.stroke(); x.strokeStyle = tone(0.4); x.lineWidth = 18; x.stroke();
  for (let i = 0; i < 26; i++) {
    const a = i / 26 * TAU, lit = 0.25 + 0.7 * (0.5 + 0.5 * Math.cos(a - 3.93));
    x.save(); x.translate(px + Math.cos(a) * r, py + Math.sin(a) * r); x.rotate(a + 0.9);
    x.beginPath(); x.ellipse(0, 0, 14, 6.5, 0, 0, TAU); x.fillStyle = tone(lit); x.fill(); ink(x, 2); x.restore();
  }
}
const BODY = {
  pray: function (x, R, cx, base) {
    standing(x, R, cx, base, 'raised', function (sy) {
      shade(x, cx + 6, sy + 10);
      arm(x, [cx - 52, sy + 18], [cx - 76, sy + 122], [cx - 12, sy + 94], 1);
      arm(x, [cx + 52, sy + 18], [cx + 76, sy + 122], [cx + 12, sy + 94], 0.68);
      head(x, cx + 3, sy - 52, 1.12, 0.12, { halo: true });
      hand(x, cx - 8, sy + 74, 11, 27, -0.12, 1); hand(x, cx + 8, sy + 74, 11, 27, 0.12, 0.72);
    });
  },
  weep: function (x, R, cx, base) {
    standing(x, R, cx, base, 'folded', function (sy) {
      head(x, cx - 2, sy - 34, 1.12, 0.38, {});
      arm(x, [cx - 52, sy + 18], [cx - 94, sy + 62], [cx - 22, sy - 24], 1);
      arm(x, [cx + 52, sy + 18], [cx + 92, sy + 66], [cx + 18, sy - 20], 0.68);
      hand(x, cx - 14, sy - 38, 17, 30, 0.45, 1); hand(x, cx + 12, sy - 34, 17, 30, -0.3, 0.72);
    });
  },
  wreath: function (x, R, cx, base) {
    standing(x, R, cx, base, 'spread', function (sy) {
      shade(x, cx + 4, sy + 10);
      head(x, cx, sy - 52, 1.12, -0.05, {});
      arm(x, [cx - 52, sy + 14], [cx - 102, sy - 70], [cx - 46, sy - 170], 1, 36);
      arm(x, [cx + 52, sy + 14], [cx + 102, sy - 70], [cx + 46, sy - 170], 0.68, 36);
      wreath(x, cx, sy - 215, 56);
      hand(x, cx - 44, sy - 178, 13, 19, -0.4, 1); hand(x, cx + 44, sy - 178, 13, 19, 0.4, 0.72);
    });
  },
  trumpet: function (x, R, cx, base) {
    standing(x, R, cx, base, 'raised', function (sy) {
      shade(x, cx + 6, sy + 10);
      arm(x, [cx - 52, sy + 18], [cx - 78, sy + 118], [cx - 72, sy + 210], 1);
      hand(x, cx - 72, sy + 222, 14, 21, 0.2, 1);
      head(x, cx + 6, sy - 52, 1.12, -0.32, {});
      limb(x, [cx + 28, sy - 40], [cx + 140, sy - 150], [cx + 248, sy - 262], 10, 17, 0.9);
      x.save(); x.translate(cx + 260, sy - 274); x.rotate(-0.78);
      x.beginPath(); x.ellipse(0, 0, 36, 19, 0, 0, TAU); x.fillStyle = stoneFill(x, -36, 36, -19, 19, 1); x.fill(); ink(x, 4);
      x.beginPath(); x.ellipse(3, 0, 22, 10, 0, 0, TAU); x.fillStyle = tone(0.04); x.fill(); x.restore();
      arm(x, [cx + 52, sy + 16], [cx + 124, sy - 14], [cx + 124, sy - 126], 0.7, 36);
      hand(x, cx + 124, sy - 138, 15, 19, 0.3, 0.8);
    });
  },
  point: function (x, R, cx, base) {
    standing(x, R, cx, base, 'half', function (sy) {
      shade(x, cx + 6, sy + 10);
      arm(x, [cx + 52, sy + 18], [cx + 78, sy + 120], [cx + 14, sy + 94], 0.68);
      hand(x, cx + 14, sy + 92, 20, 13, 0.2, 0.75);
      head(x, cx - 4, sy - 52, 1.12, -0.16, { halo: true });
      arm(x, [cx - 52, sy + 14], [cx - 104, sy - 76], [cx - 78, sy - 194], 1, 36);
      hand(x, cx - 76, sy - 206, 12, 19, -0.15, 1);
      limb(x, [cx - 78, sy - 220], [cx - 80, sy - 238], [cx - 81, sy - 256], 8, 6, 1);
    });
  },
  kneel: function (x, R, cx, base) {
    const sy = base - 290;
    wing(x, cx - 34, sy + 14, -1, WINGS.half, 0.95); wing(x, cx + 34, sy + 14, 1, WINGS.half, 0.62);
    neck(x, cx, sy);
    robe(x, R, cx, sy, base, 56, 150, 1); mantle(x, R, cx, sy, base, 56, 122, 1);
    shade(x, cx + 6, sy + 10);
    arm(x, [cx - 52, sy + 18], [cx - 76, sy + 120], [cx - 12, sy + 90], 1);
    arm(x, [cx + 52, sy + 18], [cx + 76, sy + 120], [cx + 12, sy + 90], 0.68);
    head(x, cx + 2, sy - 52, 1.12, 0.24, { halo: true });
    hand(x, cx - 8, sy + 70, 11, 27, -0.12, 1); hand(x, cx + 8, sy + 70, 11, 27, 0.12, 0.72);
  },
  cherub: function (x, R, cx, base) {
    wing(x, cx - 40, base - 178, -1, WINGS.cherub, 0.95); wing(x, cx + 40, base - 178, 1, WINGS.cherub, 0.62);
    blob(x, cx - 44, base - 36, 54, 30, 0.2, 1); blob(x, cx + 46, base - 34, 54, 30, -0.2, 0.7);       // the knees, drawn up
    blob(x, cx - 70, base - 8, 22, 14, 0, 0.9); blob(x, cx + 74, base - 6, 22, 14, 0, 0.6);           // the feet
    blob(x, cx, base - 118, 68, 86, 0, 1);                                                            // the round body
    x.strokeStyle = tone(0.05, 0.6); x.lineWidth = 3; x.beginPath(); x.arc(cx + 4, base - 92, 26, 0.3, Math.PI - 0.3); x.stroke();
    arm(x, [cx - 56, base - 168], [cx - 90, base - 112], [cx - 52, base - 64], 1, 32);
    hand(x, cx - 50, base - 56, 15, 18, 0.3, 1);
    head(x, cx - 4, base - 262, 1.6, 0.16, { curls: true });
    arm(x, [cx + 56, base - 168], [cx + 84, base - 112], [cx + 26, base - 198], 0.72, 32);
    hand(x, cx + 22, base - 208, 16, 21, 0.4, 0.8);
  }
};

/* ---- an angel: on a pedestal unless asked otherwise ---- */
export function angel(seed, o) {
  o = o || {};
  const R = rng(seed), pose = o.pose || POSES[Math.floor(R() * POSES.length)], s = o.scale || 0.5;
  const W = 900, H = 940, c = canvas(W * s, H * s), x = c.getContext('2d');
  x.scale(s, s); x.lineJoin = 'round'; x.lineCap = 'round';
  const cx = W / 2, ped = o.pedestal !== false, top = H - 220, base = ped ? top - 6 : H - 20;
  if (ped) pedestal(x, cx, top);
  BODY[pose](x, R, cx, base);
  weather(x, R, W, H, cx, base);
  c.pose = pose;
  return c;
}

/* ---- graves: an arched stone, a cross, an obelisk ---- */
export function grave(seed, kind) {
  const R = rng(seed), W = 240, H = 330, c = canvas(W, H), x = c.getContext('2d');
  kind = kind || ['arch', 'cross', 'obelisk', 'arch'][Math.floor(R() * 4)];
  const d = 18, cx = W / 2 - d / 2, bot = H - 14;
  x.lineJoin = 'round';
  slab(x, cx - 74, bot - 26, 148, 26, d, 0.85);
  if (kind === 'arch') {
    const w = 128, h = 200, x0 = cx - w / 2, y0 = bot - 26 - h, ry = y0 + w / 2;
    x.beginPath(); x.moveTo(x0 + w, ry); x.lineTo(x0 + w + d, ry - d * 0.55); x.lineTo(x0 + w + d, bot - 26 - d * 0.55); x.lineTo(x0 + w, bot - 26); x.closePath(); x.fillStyle = tone(0.12); x.fill(); ink(x, 3);
    x.beginPath(); x.arc(cx + d, ry - d * 0.55, w / 2, Math.PI, TAU); x.lineTo(x0 + w, ry); x.arc(cx, ry, w / 2, 0, Math.PI, true); x.closePath(); x.fillStyle = tone(0.8); x.fill(); ink(x, 3);
    x.beginPath(); x.moveTo(x0, bot - 26); x.lineTo(x0, ry); x.arc(cx, ry, w / 2, Math.PI, TAU); x.lineTo(x0 + w, bot - 26); x.closePath();
    const g = x.createLinearGradient(x0, 0, x0 + w, 0); g.addColorStop(0, tone(0.72)); g.addColorStop(1, tone(0.28)); x.fillStyle = g; x.fill(); ink(x, 4);
    x.strokeStyle = tone(0.04, 0.85); x.lineWidth = 6; x.beginPath(); x.moveTo(cx, ry - 30); x.lineTo(cx, ry + 30); x.moveTo(cx - 20, ry - 10); x.lineTo(cx + 20, ry - 10); x.stroke();
    x.lineWidth = 3; for (let i = 0; i < 3; i++) { x.beginPath(); x.moveTo(cx - 36 + i * 6, ry + 60 + i * 22); x.lineTo(cx + 36 - i * 10, ry + 60 + i * 22); x.stroke(); }
  } else if (kind === 'cross') {
    slab(x, cx - 15, bot - 26 - 240, 30, 240, d * 0.7);
    slab(x, cx - 64, bot - 26 - 200, 128, 28, d * 0.7);
    x.beginPath(); x.arc(cx, bot - 26 - 186, 44, 0, TAU); x.strokeStyle = LINE; x.lineWidth = 14; x.stroke(); x.strokeStyle = tone(0.6); x.lineWidth = 8; x.stroke();
  } else {
    const wb = 70, wt = 40, h = 230, y0 = bot - 26 - h;
    x.beginPath(); x.moveTo(cx + wb / 2, bot - 26); x.lineTo(cx + wb / 2 + d, bot - 26 - d * 0.55); x.lineTo(cx + wt / 2 + d * 0.7, y0 - d * 0.4); x.lineTo(cx + wt / 2, y0); x.closePath(); x.fillStyle = tone(0.12); x.fill(); ink(x, 3);
    x.beginPath(); x.moveTo(cx - wb / 2, bot - 26); x.lineTo(cx - wt / 2, y0); x.lineTo(cx + wt / 2, y0); x.lineTo(cx + wb / 2, bot - 26); x.closePath();
    const g = x.createLinearGradient(cx - wb / 2, 0, cx + wb / 2, 0); g.addColorStop(0, tone(0.75)); g.addColorStop(1, tone(0.3)); x.fillStyle = g; x.fill(); ink(x, 4);
    x.beginPath(); x.moveTo(cx - wt / 2, y0); x.lineTo(cx + d * 0.35, y0 - 46); x.lineTo(cx + wt / 2, y0); x.closePath(); x.fillStyle = tone(0.85); x.fill(); ink(x, 3);
    x.beginPath(); x.moveTo(cx + wt / 2, y0); x.lineTo(cx + d * 0.35, y0 - 46); x.lineTo(cx + wt / 2 + d * 0.7, y0 - d * 0.4); x.closePath(); x.fillStyle = tone(0.2); x.fill(); ink(x, 3);
  }
  weather(x, R, W, H, cx, bot - 60, 500);
  return c;
}

// a figure seen against the light: only its outline, filled with one colour
export function silhouette(src, color) {
  const c = canvas(src.width, src.height), x = c.getContext('2d');
  x.drawImage(src, 0, 0); x.globalCompositeOperation = 'source-in'; x.fillStyle = color; x.fillRect(0, 0, c.width, c.height);
  return c;
}
