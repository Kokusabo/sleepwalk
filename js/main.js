/* main.js - sleepwalk: a violet night made of letters. You hold a candle (the cursor, or
 * your finger) and walk down through a dream, one place at a time: roses, eyes in the
 * bushes, a gate, an angel, candles, a photocopy, the moon, stairs. Scroll or swipe to go
 * deeper, and the next place comes through the letters of this one; hold still to make a
 * rose grow where the light is. */
import * as THREE from '../vendor/three.module.min.js';
import { createWorld } from './world.js?v=15';
import { createField, MODES } from './field.js?v=10';
import * as sound from './sound.js?v=2';

const $ = function (s) { return document.querySelector(s); };
const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const clock = function () { return performance.now() / 1000; };
const rand = function (a, b) { return a + Math.random() * (b - a); };
const smooth = function (x) { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
const touchy = window.matchMedia('(hover: none)').matches;

/* ---- sound and the way out ---- */
const sndBtn = $('#snd'), wake = $('#wake'), away = $('#away');
function showSound(on) { sndBtn.setAttribute('aria-pressed', on ? 'true' : 'false'); sndBtn.textContent = on ? 'sound' : 'no sound'; }
sndBtn.addEventListener('click', function () { showSound(sound.toggle()); });
wake.addEventListener('click', function () { const open = away.classList.toggle('on'); wake.setAttribute('aria-expanded', open ? 'true' : 'false'); });

const view = $('#view');
let renderer = null;
try { renderer = new THREE.WebGLRenderer({ canvas: view, antialias: false, powerPreference: 'high-performance' }); } catch (e) { renderer = null; }
if (!renderer) document.documentElement.classList.add('no-gl');
else run();

function run() {
  const field = createField(renderer), A = field.ascii, F = field.final;
  const picA = document.createElement('canvas'), picB = document.createElement('canvas'), xa = picA.getContext('2d'), xb = picB.getContext('2d');
  const visit = (Math.random() * 1e9) | 0, world = createWorld(visit);
  let W = 1, H = 1, U = 1, small = false;
  function size() {
    small = window.innerWidth < 700;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(window.innerWidth, window.innerHeight, false);
    const div = small ? 3 : 4;
    [picA, picB].forEach(function (c) { c.width = Math.max(32, Math.round(window.innerWidth / div)); c.height = Math.max(32, Math.round(window.innerHeight / div)); });
    W = picA.width; H = picA.height;
    // on a tall screen things are drawn larger than its width alone would allow, so they are not lost
    U = W < H ? Math.min(W * 1.4, H * 0.8) : Math.min(W, H * 1.25);
    field.source(0, picA, true); field.source(1, picB, true);
    field.size(small ? 8 : 11);
    if (typeof segs !== 'undefined' && segs.length) field.cracks(segs);
  }

  /* ---- where you are: one place at a time, and the way between two ---- */
  let pos = 0, target = 0, vel = 0, rest = 0, gesture = false, lastWheel = -1, started = false, startedAt = 0;
  let near = 0, arrivedAt = 0;
  const light = { x: 0.5, y: 0.45, tx: 0.5, ty: 0.45, lastMove: -10 };
  function setLight(cx, cy) { light.tx = cx / window.innerWidth; light.ty = 1 - cy / window.innerHeight; light.lastMove = clock(); }
  let moved = false;
  const hint = $('#hint');
  function seen() { if (!moved && target > 0.3) { moved = true; hint.classList.remove('on'); } }
  function nudge(dv) {
    if (!started) return;
    if (!gesture || clock() - lastWheel > 0.25) { gesture = true; rest = Math.round(pos); }
    target = Math.max(0, target + dv); lastWheel = clock(); seen();
  }
  function step(n) { if (!started) return; gesture = false; target = Math.max(0, Math.round(target) + n); seen(); }
  // when a push ends, settle on a place: the next one if you pushed at all
  function settle() {
    gesture = false;
    const d = target - rest;
    let n = Math.round(target);
    if (Math.abs(d) > 0.12 && n === rest) n = rest + Math.sign(d);
    target = Math.max(0, n);
  }

  window.addEventListener('wheel', function (e) { e.preventDefault(); nudge(Math.max(-2, Math.min(2, e.deltaY * (e.deltaMode === 1 ? 0.05 : 0.0016)))); }, { passive: false });
  window.addEventListener('keydown', function (e) {
    if (e.key === 'ArrowDown' || e.key === 'PageDown' || e.key === ' ') { e.preventDefault(); step(1); }
    if (e.key === 'ArrowUp' || e.key === 'PageUp') { e.preventDefault(); step(-1); }
  });

  let drag = null, holdTimer = 0, ripple = { x: 0.5, y: 0.5, t: -10, a: 0 };
  function isUI(el) { return el && el.closest && el.closest('a, button, .away, .lids'); }
  function rippleAt(cx, cy, a) { ripple = { x: cx / window.innerWidth, y: 1 - cy / window.innerHeight, t: clock(), a: a }; }
  view.addEventListener('pointerdown', function (e) {
    if (!started || isUI(e.target)) return;
    setLight(e.clientX, e.clientY);
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY, t0: target, lt: clock(), ly: e.clientY, v: 0, moved: false, touch: e.pointerType !== 'mouse' };
    if (drag.touch) { gesture = true; rest = Math.round(pos); }
    clearTimeout(holdTimer);
    holdTimer = setTimeout(function () {
      if (!drag || drag.moved) return;
      world.plant(near, drag.x / window.innerWidth, drag.y / window.innerHeight, clock());
      rippleAt(drag.x, drag.y, 0.5); sound.bloom();
    }, 420);
  });
  window.addEventListener('pointermove', function (e) {
    if (e.pointerType === 'mouse' || (drag && drag.id === e.pointerId)) setLight(e.clientX, e.clientY);
    if (!drag || drag.id !== e.pointerId) return;
    if (Math.hypot(e.clientX - drag.x, e.clientY - drag.y) > 12) drag.moved = true;
    if (drag.touch && drag.moved) {
      const now = clock();
      target = Math.max(0, drag.t0 + (drag.y - e.clientY) / window.innerHeight * 1.5); lastWheel = now; seen();
      drag.v = (drag.ly - e.clientY) / window.innerHeight / Math.max(0.008, now - drag.lt); drag.ly = e.clientY; drag.lt = now;
    }
  });
  window.addEventListener('pointerup', function (e) {
    if (!drag || drag.id !== e.pointerId) return;
    clearTimeout(holdTimer);
    if (drag.touch && drag.moved) { if (Math.abs(drag.v) > 0.8 && Math.round(target) === rest) target = rest + Math.sign(drag.v); settle(); }
    else if (drag.touch) gesture = false;
    if (!drag.moved && clock() - drag.lt < 0.35) { rippleAt(e.clientX, e.clientY, 0.35); if (!knock(e.clientX, e.clientY)) sound.tick(); }
    drag = null;
  });
  window.addEventListener('pointercancel', function () { clearTimeout(holdTimer); drag = null; if (gesture) settle(); });
  view.addEventListener('contextmenu', function (e) { e.preventDefault(); });
  view.addEventListener('touchmove', function (e) { e.preventDefault(); }, { passive: false });

  /* ---- the words of each place ---- */
  const words = $('#words'), live = new Map(), SLOTS = ['bl', 'br', 'tl', 'bc', 'tr'];
  function textFor(p) {
    const box = document.createElement('div');
    box.className = 'tx s-' + (p.i === 0 ? 'bc' : SLOTS[p.i % SLOTS.length]);
    if (p.line[0]) { const l = document.createElement('p'); l.className = 'line'; l.textContent = p.line[0]; box.appendChild(l); }
    if (p.line[1]) { const n = document.createElement('p'); n.className = 'note'; n.textContent = p.line[1]; box.appendChild(n); }
    words.appendChild(box);
    return box;
  }
  function updateWords(t) {
    const lo = Math.max(0, Math.floor(pos)), hi = lo + 1;
    for (let i = lo; i <= hi; i++) {
      const p = world.place(i);
      if (!live.has(i)) live.set(i, textFor(p));
      const k = smooth(1 - Math.abs(pos - i) / 0.45) * (i === near ? smooth((t - arrivedAt - 0.3) / 1.2) : 1), box = live.get(i);
      box.style.opacity = k.toFixed(3);
      box.style.letterSpacing = ((1 - k) * 0.5).toFixed(3) + 'em';
      box.style.filter = k < 0.98 ? 'blur(' + ((1 - k) * 6).toFixed(1) + 'px)' : '';
    }
    live.forEach(function (b, i) { if (i < lo || i > hi) { b.remove(); live.delete(i); } });
  }

  /* ---- now and then, something: a tape slip, letters melting, a blink, the candle guttering ---- */
  const EVENTS = { glitch: 0.45, melt: 1.4, scramble: 1.1, gutter: 1.8, blink: 0.5, ripple: 1.5 };
  const CALM = ['blink', 'gutter'];
  let evName = '', evT0 = -1, nextEvent = rand(9, 14);
  function happen(n, t) { evName = n; evT0 = t; if (n === 'ripple') ripple = { x: rand(0.2, 0.8), y: rand(0.25, 0.75), t: t, a: 0.4 }; if (n === 'glitch') sound.slip(); }

  /* ---- opening: you close your eyes ---- */
  const lids = $('#lids');
  // opening your eyes: dark, then half open, a blink, then open
  function lidAt(k) {
    if (k < 0.9) return 1;
    if (k < 1.7) return 1 - 0.62 * smooth((k - 0.9) / 0.8);
    if (k < 2.0) return 0.38 + 0.54 * smooth((k - 1.7) / 0.3);
    if (k < 3.4) return 0.92 * (1 - smooth((k - 2.0) / 1.4));
    return 0;
  }
  let lidT0 = -1;

  /* ---- a secret: knock on the glass too many times, and it breaks ---- */
  let knocks = [], crack = 0, crackShown = 0, crackT = -10, fallT0 = -1, segs = [];
  const broke = $('#broke');
  // a crack runs from a point to the edge of the screen, jagged, now and then splitting off another
  function crackRun(x, y, ang, len, depth) {
    const asp = window.innerWidth / window.innerHeight, step = 0.035;
    let a = ang, gone = 0;
    while (gone < len) {
      a += (Math.random() - 0.5) * 0.18; if (Math.random() < 0.18) a += (Math.random() < 0.5 ? -1 : 1) * (0.3 + Math.random() * 0.4);   // straight, then a sharp turn
      const st = step * (0.8 + Math.random() * 1.2), nx = x + Math.cos(a) * st / asp, ny = y + Math.sin(a) * st;
      segs.push({ x0: x, y0: y, x1: nx, y1: ny, thick: depth === 0 && Math.random() < 0.55, under: Math.random() < 0.3 });
      x = nx; y = ny; gone += st;
      if (x < -0.02 || x > 1.02 || y < -0.02 || y > 1.02) break;
      if (depth < 2 && Math.random() < (depth ? 0.05 : 0.1)) crackRun(x, y, a + (Math.random() < 0.5 ? -1 : 1) * (0.5 + Math.random() * 0.6), len * (0.25 + Math.random() * 0.3), depth + 1);
    }
  }
  function impact(x, y, n) { const a0 = Math.random() * TAU2; for (let i = 0; i < n; i++) crackRun(x, y, a0 + i * TAU2 / n + (Math.random() - 0.5) * 0.8, 3, 0); field.cracks(segs); }
  const TAU2 = Math.PI * 2;
  function knock(cx, cy) {
    if (!started || fallT0 >= 0) return false;
    const t = clock();
    knocks.push(t); knocks = knocks.filter(function (a) { return t - a < 2.4; });
    if (crack === 0 && knocks.length < 7) return false;
    const u = cx / window.innerWidth, v = cy / window.innerHeight;
    if (crack === 0) { segs = []; impact(u, v, 3); crack = 0.42; sound.crack(1); }
    else { crack = Math.min(1.2, crack + 0.1); if (Math.random() < 0.45) impact(u, v, 1); sound.crack(0.55); }
    crackT = t;
    if (crack >= 1.2) { fallT0 = t; sound.shatter(); }
    return true;
  }
  function begin() {
    if (started) return;
    started = true; startedAt = clock(); lidT0 = startedAt; arrivedAt = startedAt + 3;
    sound.start(); showSound(sound.isOn());
    lids.classList.add('gone');
    setTimeout(function () { lids.hidden = true; }, 1000);
    setTimeout(function () { hint.classList.add('on'); }, 3400);
  }
  $('#close').addEventListener('click', begin);
  if (touchy) hint.textContent = 'swipe up to go deeper · hold to grow a rose';

  if (/[?&]debug\b/.test(location.search)) {
    window.__sleep = {
      begin: begin, at: function (i) { pos = target = i; vel = 0; gesture = false; }, to: function (i) { target = i; gesture = false; },
      light: function (x, y) { light.x = light.tx = x; light.y = light.ty = y; light.lastMove = clock() + 1e6; }, event: function (n) { happen(n, clock()); },
      plant: function (u, v) { world.plant(near, u, v, clock()); }, knock: function (x, y) { return knock(x, y); }, crack: function () { return crack; }, fall: function () { return fallT0 < 0 ? -1 : clock() - fallT0; }, type: function (i) { return world.place(i).type; }, pos: function () { return pos; }, age: function (a) { arrivedAt = clock() - a; }
    };
  }

  /* ---- every frame ---- */
  let last = clock();
  const stamp = $('#stamp');
  function frame() {
    const t = clock(), dt = Math.min(0.05, t - last); last = t;
    if (gesture && !drag && t - lastWheel > 0.18) settle();
    // a slow spring: going from one place to the next takes about a breath
    const k = 26; vel += ((target - pos) * k - vel * 2 * Math.sqrt(k)) * dt; pos += vel * dt;
    if (pos < 0) { pos = 0; vel = 0; }
    const ia = Math.floor(pos + 1e-4), frac = Math.max(0, pos - ia), p = smooth(frac);
    const n2 = Math.round(pos);
    if (n2 !== near) { near = n2; arrivedAt = t; }

    // the candle follows lazily; left alone, it wanders
    if (t - light.lastMove > (touchy ? 2.5 : 8)) { light.tx = 0.5 + Math.sin(t * 0.21) * 0.28 + Math.sin(t * 0.53) * 0.06; light.ty = 0.48 + Math.sin(t * 0.17 + 1) * 0.2; }
    light.x += (light.tx - light.x) * (1 - Math.exp(-dt * 4.5)); light.y += (light.ty - light.y) * (1 - Math.exp(-dt * 4.5));

    if (started && evT0 < 0 && t > startedAt + nextEvent && p < 0.01) { const pool = reduced ? CALM : Object.keys(EVENTS); happen(pool[Math.floor(Math.random() * pool.length)], t); nextEvent = t - startedAt + rand(10, 18); }
    let ev = 0;
    if (evT0 >= 0) { const kk = (t - evT0) / EVENTS[evName]; ev = kk >= 1 ? 0 : Math.sin(Math.PI * kk); if (kk >= 1) evT0 = -1; }
    const e = function (n) { return evT0 >= 0 && evName === n ? ev : 0; };

    // the two pictures: where you are (drifting up as you leave), and where you are going (rising into place)
    const env = { U: U, dt: dt, lx: light.x * W, ly: (1 - light.y) * H };
    env.age = near === ia ? t - arrivedAt : 0;
    world.draw(ia, xa, W, H, -p * H * 0.16, t, env);
    field.source(0, picA);
    if (p > 0.001) {
      env.age = near === ia + 1 ? t - arrivedAt : 0;
      world.draw(ia + 1, xb, W, H, (1 - p) * H * 0.16, t, env);
      field.source(1, picB);
    }
    A.uP.value = p;
    A.uMode.value = reduced ? 0 : (Math.floor(ia * 2.618 + (visit % 7)) % MODES.length);
    A.uSeed.value = (ia * 13.7) % 97;

    const flick = 0.93 + 0.05 * Math.sin(t * 7.3) + 0.04 * Math.sin(t * 13.1 + 1) + (Math.random() - 0.5) * 0.03;
    A.uLight.value.set(light.x, light.y, (small ? 0.36 : 0.3) * flick);
    A.uLightAmt.value = 1.05 * (1 - e('gutter') * 0.75);
    A.uAmb.value = 0.24 + 0.04 * Math.sin(t * 0.3);
    A.uTime.value = t;
    A.uScramble.value = (reduced ? 0.001 : 0.004) + e('scramble') * 0.08;
    A.uMelt.value = reduced ? 0 : e('melt');
    const ra = t - ripple.t;
    A.uRipple.value.set(ripple.x, ripple.y, ra, ra < 1.6 ? ripple.a * (1 - ra / 1.6) : 0);
    F.uTime.value = t;
    // the broken glass: it cracks, it spreads; left alone it grows back; pushed too far, it falls
    let dark = 0;
    if (fallT0 >= 0) {
      const k = t - fallT0;
      A.uDrop.value = smooth(k / 1.5);
      dark = smooth((k - 1.0) / 0.6) * (1 - smooth((k - 4.6) / 0.4));
      broke.classList.toggle('on', k > 1.5 && k < 4.4);
      document.documentElement.classList.toggle('broken', k > 1.0 && k < 4.8);
      if (k > 5) { fallT0 = -1; crack = 0; crackShown = 0; knocks = []; segs = []; A.uDrop.value = 0; lidT0 = t - 0.9; }
    } else if (crack > 0 && t - crackT > 6) { crack = Math.max(0, crack - dt * 0.12); }
    crackShown += (crack - crackShown) * (1 - Math.exp(-dt * 14));
    F.uShatter.value = Math.min(1, crackShown); F.uDark.value = dark;
    A.uCrackAmt.value = Math.min(1, crackShown * 2.4) * (fallT0 >= 0 ? 1 : 1);
    const burst = Math.exp(-(t - crackT) * 7) * (crack > 0 ? 1.1 : 0) + (fallT0 >= 0 ? 0.7 : 0);
    F.uGlitch.value = Math.max(e('glitch'), burst);
    A.uScramble.value += burst * 0.25;
    let lid = e('blink');
    if (lidT0 >= 0) { const kk = t - lidT0; lid = Math.max(lid, lidAt(kk)); if (kk > 3.4) lidT0 = -1; }
    F.uLids.value = started ? lid : 0;
    F.uBloom.value = 0.85 + 0.1 * Math.sin(t * 0.4) + Math.sin(Math.PI * p) * 0.25 + (lidT0 >= 0 ? lid * 0.8 : 0);
    field.render();

    updateWords(t);
    const depth = pos * 9.5, mins = Math.floor((t - startedAt) / 60), secs = Math.floor((t - startedAt) % 60);
    const st = started ? 'asleep ' + String(mins).padStart(2, '0') + ':' + String(secs).padStart(2, '0') + '  ·  depth ' + depth.toFixed(0) + ' m' : '';
    if (stamp.textContent !== st) stamp.textContent = st;
    requestAnimationFrame(frame);
  }
  window.addEventListener('resize', size);
  Promise.all([document.fonts.load('400 20px "IBM Plex Mono"'), document.fonts.load('400 40px "Instrument Serif"')]).catch(function () {}).then(function () {
    size();
    document.documentElement.classList.add('ready');
    requestAnimationFrame(frame);
  });
}
