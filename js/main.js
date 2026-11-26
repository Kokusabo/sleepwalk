/* main.js - sleepwalk: a violet night made of letters. You hold a candle (the cursor, or
 * your finger) and walk down through a dream: roses, eyes in the bushes, a gate, an angel,
 * candles, a photocopy, the moon, stairs. Scroll or swipe to go deeper; hold still to make
 * a rose grow where the light is. */
import * as THREE from '../vendor/three.module.min.js';
import { createWorld, SPAN } from './world.js?v=3';
import { createField } from './field.js?v=2';
import * as sound from './sound.js?v=1';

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

/* ---- the eye ---- */
const view = $('#view');
let renderer = null;
try { renderer = new THREE.WebGLRenderer({ canvas: view, antialias: false, powerPreference: 'high-performance' }); } catch (e) { renderer = null; }
if (!renderer) document.documentElement.classList.add('no-gl');
else run();

function run() {
  const field = createField(renderer), A = field.ascii, F = field.final;
  const pic = document.createElement('canvas'), px = pic.getContext('2d');
  const visit = (Math.random() * 1e9) | 0, world = createWorld(visit);
  let W = 1, H = 1, U = 1, small = false;
  function size() {
    small = window.innerWidth < 700;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(window.innerWidth, window.innerHeight, false);
    const div = small ? 3 : 4;
    pic.width = Math.max(32, Math.round(window.innerWidth / div)); pic.height = Math.max(32, Math.round(window.innerHeight / div));
    W = pic.width; H = pic.height; U = Math.min(W, H * 1.25);
    field.source(pic, true);
    field.size(small ? 8 : 11);
  }

  /* ---- where you are, and where the light is ---- */
  let cam = SPAN * 0.5, camT = cam, camV = 0, started = false, startedAt = 0;
  const light = { x: 0.5, y: 0.45, tx: 0.5, ty: 0.45, lastMove: -10 };
  function setLight(cx, cy) { light.tx = cx / window.innerWidth; light.ty = 1 - cy / window.innerHeight; light.lastMove = clock(); }
  function go(d) { if (!started) return; camT = Math.max(SPAN * 0.5 - 0.25, camT + d); seen(); }
  let moved = false;
  const hint = $('#hint');
  function seen() { if (!moved && camT > SPAN * 0.5 + 0.2) { moved = true; hint.classList.remove('on'); } }

  window.addEventListener('wheel', function (e) { e.preventDefault(); go(e.deltaY * (e.deltaMode === 1 ? 0.035 : 0.0011)); }, { passive: false });
  window.addEventListener('keydown', function (e) {
    if (e.key === 'ArrowDown' || e.key === 'PageDown' || e.key === ' ') { e.preventDefault(); go(0.55); }
    if (e.key === 'ArrowUp' || e.key === 'PageUp') { e.preventDefault(); go(-0.55); }
  });

  // touch: drag to go deeper; the light follows the finger. hold still: a rose grows there
  let drag = null, holdTimer = 0, ripple = { x: 0.5, y: 0.5, t: -10, a: 0 };
  function isUI(el) { return el && el.closest && el.closest('a, button, .away, .lids'); }
  function rippleAt(cx, cy, a) { ripple = { x: cx / window.innerWidth, y: 1 - cy / window.innerHeight, t: clock(), a: a }; }
  view.addEventListener('pointerdown', function (e) {
    if (!started || isUI(e.target)) return;
    setLight(e.clientX, e.clientY);
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY, last: e.clientY, lt: clock(), v: 0, moved: false, touch: e.pointerType !== 'mouse' };
    clearTimeout(holdTimer);
    holdTimer = setTimeout(function () {
      if (!drag || drag.moved) return;
      world.plant(drag.x / window.innerWidth, cam + (drag.y / window.innerHeight - 0.5), clock());
      rippleAt(drag.x, drag.y, 0.5); sound.bloom();
    }, 420);
  });
  window.addEventListener('pointermove', function (e) {
    if (e.pointerType === 'mouse' || (drag && drag.id === e.pointerId)) setLight(e.clientX, e.clientY);
    if (!drag || drag.id !== e.pointerId) return;
    if (Math.hypot(e.clientX - drag.x, e.clientY - drag.y) > 12) drag.moved = true;
    if (drag.touch && drag.moved) {
      const now = clock(), d = (drag.last - e.clientY) / window.innerHeight * 1.15;
      go(d); drag.v = d / Math.max(0.008, now - drag.lt); drag.last = e.clientY; drag.lt = now;
    }
  });
  window.addEventListener('pointerup', function (e) {
    if (!drag || drag.id !== e.pointerId) return;
    clearTimeout(holdTimer);
    if (drag.touch && drag.moved) camV = Math.max(-3, Math.min(3, drag.v)) * 0.35;
    else if (!drag.moved && clock() - drag.lt < 0.35) { rippleAt(e.clientX, e.clientY, 0.35); sound.tick(); }
    drag = null;
  });
  window.addEventListener('pointercancel', function () { clearTimeout(holdTimer); drag = null; });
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
  function updateWords() {
    const lo = Math.max(0, Math.floor((cam - 1) / SPAN)), hi = Math.floor((cam + 1) / SPAN);
    for (let i = lo; i <= hi; i++) {
      const p = world.place(i);
      if (!live.has(i)) live.set(i, textFor(p));
      const d = ((i + 0.5) * SPAN - cam), k = smooth(1 - Math.abs(d) / 0.42), box = live.get(i);
      box.style.opacity = k.toFixed(3);
      box.style.letterSpacing = ((1 - k) * 0.5).toFixed(3) + 'em';
      box.style.filter = k < 0.98 ? 'blur(' + ((1 - k) * 6).toFixed(1) + 'px)' : '';
    }
    live.forEach(function (b, i) { if (i < lo || i > hi) { b.remove(); live.delete(i); } });
  }

  /* ---- now and then, something: a tape slip, letters melting, a blink, the candle guttering ---- */
  const EVENTS = { glitch: 0.45, melt: 1.4, scramble: 1.1, gutter: 1.8, blink: 0.5, ripple: 1.5 };
  const CALM = ['blink', 'gutter'];
  let evName = '', evT0 = -1, nextEvent = rand(8, 13);
  function happen(n, t) { evName = n; evT0 = t; if (n === 'ripple') ripple = { x: rand(0.2, 0.8), y: rand(0.25, 0.75), t: t, a: 0.4 }; if (n === 'glitch') sound.slip(); }

  /* ---- opening: you close your eyes ---- */
  const lids = $('#lids');
  let lidT0 = -1;
  function begin() {
    if (started) return;
    started = true; startedAt = clock(); lidT0 = startedAt;
    sound.start(); showSound(sound.isOn());
    lids.classList.add('gone');
    setTimeout(function () { lids.hidden = true; hint.classList.add('on'); }, 1800);
  }
  $('#close').addEventListener('click', begin);
  if (touchy) hint.textContent = 'swipe down · hold to grow a rose';

  if (/[?&]debug\b/.test(location.search)) {
    window.__sleep = {
      begin: begin, go: function (y) { cam = camT = y; camV = 0; }, at: function (i) { cam = camT = (i + 0.5) * SPAN; camV = 0; },
      light: function (x, y) { light.x = light.tx = x; light.y = light.ty = y; }, event: function (n) { happen(n, clock()); },
      plant: function (u, v) { world.plant(u, cam + v - 0.5, clock()); }, type: function (i) { return world.place(i).type; }, cam: function () { return cam; }
    };
  }

  /* ---- every frame ---- */
  let last = clock();
  function frame() {
    const t = clock(), dt = Math.min(0.05, t - last); last = t;
    // walking: smooth, with a little drift after a swipe
    if (Math.abs(camV) > 0.001) { camT = Math.max(SPAN * 0.5 - 0.25, camT + camV * dt); camV *= Math.exp(-dt * 2.2); }
    cam += (camT - cam) * (1 - Math.exp(-dt * 3.2));
    // the candle follows lazily; left alone, it wanders
    if (t - light.lastMove > (touchy ? 2.5 : 8)) { light.tx = 0.5 + Math.sin(t * 0.21) * 0.28 + Math.sin(t * 0.53) * 0.06; light.ty = 0.48 + Math.sin(t * 0.17 + 1) * 0.2; }
    light.x += (light.tx - light.x) * (1 - Math.exp(-dt * 4.5)); light.y += (light.ty - light.y) * (1 - Math.exp(-dt * 4.5));

    if (started && evT0 < 0 && t > startedAt + nextEvent) { const pool = reduced ? CALM : Object.keys(EVENTS); happen(pool[Math.floor(Math.random() * pool.length)], t); nextEvent = t - startedAt + rand(9, 17); }
    let ev = 0;
    if (evT0 >= 0) { const k = (t - evT0) / EVENTS[evName]; ev = k >= 1 ? 0 : Math.sin(Math.PI * k); if (k >= 1) evT0 = -1; }
    const e = function (n) { return evT0 >= 0 && evName === n ? ev : 0; };

    // the picture the letters are read from
    world.draw(px, W, H, cam, t, { U: U, dt: dt, lx: light.x * W, ly: (1 - light.y) * H });
    field.source(pic);

    const flick = 0.93 + 0.05 * Math.sin(t * 7.3) + 0.04 * Math.sin(t * 13.1 + 1) + (Math.random() - 0.5) * 0.03;
    A.uLight.value.set(light.x, light.y, (small ? 0.36 : 0.3) * flick);
    A.uLightAmt.value = 1.25 * (1 - e('gutter') * 0.75);
    A.uAmb.value = 0.24 + 0.04 * Math.sin(t * 0.3);
    A.uTime.value = t;
    A.uScramble.value = (reduced ? 0.001 : 0.004) + e('scramble') * 0.08 + Math.min(0.05, Math.abs(cam - camT) * 0.05);
    A.uMelt.value = reduced ? 0 : e('melt');
    const ra = t - ripple.t;
    A.uRipple.value.set(ripple.x, ripple.y, ra, ra < 1.6 ? ripple.a * (1 - ra / 1.6) : 0);
    F.uTime.value = t;
    F.uGlitch.value = e('glitch') + Math.min(0.6, Math.abs(cam - camT) * 0.25);
    let lid = e('blink');
    if (lidT0 >= 0) { const k = (t - lidT0) / 2.6; lid = Math.max(lid, k < 0.35 ? smooth(k / 0.35) : 1 - smooth((k - 0.45) / 0.55)); if (k > 1) lidT0 = -1; }
    if (!started) lid = 0.0;
    F.uLids.value = lid;
    F.uBloom.value = 0.85 + 0.1 * Math.sin(t * 0.4);
    field.render();

    updateWords();
    const depth = Math.max(0, (cam - SPAN * 0.5) * 9.5), mins = Math.floor((t - startedAt) / 60), secs = Math.floor((t - startedAt) % 60);
    const st = started ? 'asleep ' + String(mins).padStart(2, '0') + ':' + String(secs).padStart(2, '0') + '  ·  depth ' + depth.toFixed(0) + ' m' : '';
    if (stamp.textContent !== st) stamp.textContent = st;
    requestAnimationFrame(frame);
  }
  const stamp = $('#stamp');
  window.addEventListener('resize', size);
  Promise.all([document.fonts.load('400 20px "IBM Plex Mono"'), document.fonts.load('400 40px "Instrument Serif"')]).catch(function () {}).then(function () {
    size();
    document.documentElement.classList.add('ready');
    requestAnimationFrame(frame);
  });
}
