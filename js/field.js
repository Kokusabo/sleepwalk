/* field.js - the dream is seen only as letters. A small painted picture is read cell by
 * cell: how bright a cell is picks its letter, and where an edge runs through it the
 * letter follows the edge ( | - / \ _ ), the way ASCII art is drawn by hand. A candle
 * lights what is near it; whatever is bright enough glows by itself. Going from one place
 * to the next, the letters of the new place come through the old ones: one by one, as
 * rain from the top, as a ring from the candle, or column by column. Then the letters
 * bloom, the copy grains, the edges darken, and now and then the eyes close. */
import * as THREE from '../vendor/three.module.min.js';

export const RAMP = " .'`,:;-~+=*oxa%#@";
const EDGES = "|-/\\_";
export const MODES = ['decode', 'rain', 'candle', 'columns'];

const VERT = 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
const H1 = 'float h1(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }';

const ASCII = `
precision highp float;
uniform sampler2D tA, tB, tAtlas;
uniform vec2 uRes, uCell, uAspect;
uniform float uN, uRampN, uTime, uAmb, uLightAmt, uScramble, uMelt, uP, uMode, uSeed;
uniform vec3 uLight;
uniform vec4 uRipple;
${H1}
vec3 pick(sampler2D t, vec2 uv) { return texture2D(t, clamp(uv, 0.001, 0.999)).rgb; }
float lum(vec3 c) { return dot(c, vec3(0.3, 0.5, 0.2)); }
vec3 light(vec3 sc, vec2 cuv) {
  vec2 dl = (cuv - uLight.xy) * uAspect;
  float lit = uAmb + uLightAmt * exp(-dot(dl, dl) / (uLight.z * uLight.z));
  vec3 c = sc * lit * vec3(1.0, 0.93, 1.0);
  c = c / (1.0 + max(c - 0.75, 0.0) * 1.2);           // a bright thing in the light keeps its drawing
  return c + max(sc - 0.68, 0.0) * 2.2;
}
void main() {
  vec2 px = gl_FragCoord.xy;
  float col = floor(px.x / uCell.x);
  px.y += uMelt * uCell.y * floor(h1(vec2(col, floor(uTime * 3.0))) * 6.0);
  vec2 cell = floor(px / uCell);
  vec2 cuv = (cell + 0.5) * uCell / uRes, o = uCell / uRes * 0.25, one = uCell / uRes;

  // which place this letter belongs to while one turns into the next
  float thr;
  int mode = int(uMode + 0.5);
  if (mode == 1) thr = (1.0 - cuv.y) * 0.75 + h1(vec2(col, uSeed)) * 0.25;
  else if (mode == 2) thr = clamp(length((cuv - uLight.xy) * uAspect) / 1.1, 0.0, 1.0) * 0.82 + h1(cell + uSeed) * 0.18;
  else if (mode == 3) thr = h1(vec2(col, uSeed + 3.0)) * 0.85 + h1(cell) * 0.15;
  else thr = h1(cell + uSeed);
  float e = 0.07, q = uP * (1.0 + 2.0 * e) - e, edge = 1.0 - smoothstep(0.0, e, abs(q - thr));
  bool useB = q > thr;

  vec3 sc, sl, sr, su, sd;
  if (useB) {
    sc = (pick(tB, cuv - o) + pick(tB, cuv + o) + pick(tB, cuv + vec2(o.x, -o.y)) + pick(tB, cuv + vec2(-o.x, o.y))) * 0.25;
    sl = pick(tB, cuv + vec2(-one.x, o.y)) + pick(tB, cuv + vec2(-one.x, -o.y)); sr = pick(tB, cuv + vec2(one.x, o.y)) + pick(tB, cuv + vec2(one.x, -o.y));
    su = pick(tB, cuv + vec2(o.x, one.y)) + pick(tB, cuv + vec2(-o.x, one.y)); sd = pick(tB, cuv + vec2(o.x, -one.y)) + pick(tB, cuv + vec2(-o.x, -one.y));
  } else {
    sc = (pick(tA, cuv - o) + pick(tA, cuv + o) + pick(tA, cuv + vec2(o.x, -o.y)) + pick(tA, cuv + vec2(-o.x, o.y))) * 0.25;
    sl = pick(tA, cuv + vec2(-one.x, o.y)) + pick(tA, cuv + vec2(-one.x, -o.y)); sr = pick(tA, cuv + vec2(one.x, o.y)) + pick(tA, cuv + vec2(one.x, -o.y));
    su = pick(tA, cuv + vec2(o.x, one.y)) + pick(tA, cuv + vec2(-o.x, one.y)); sd = pick(tA, cuv + vec2(o.x, -one.y)) + pick(tA, cuv + vec2(-o.x, -one.y));
  }
  vec3 c = light(sc, cuv);
  float L = lum(c);

  // letters by brightness; along edges, letters that follow the edge
  float g = floor(clamp(L * 1.15, 0.0, 0.999) * uRampN);
  float gx = (lum(sr) - lum(sl)) * 0.5, gy = (lum(su) - lum(sd)) * 0.5, mag = length(vec2(gx, gy));
  // only real contours, and only where there is light enough to see them
  if (mag > 0.15 && L > 0.11 && mag > lum(sc) * 0.35) {
    float a = mod(atan(gy, gx) + 3.14159, 3.14159);
    float k;
    if (a < 0.39 || a > 2.75) k = 0.0;
    else if (a > 1.18 && a < 1.96) k = lum(su) > lum(sd) ? 4.0 : 1.0;
    else if (a <= 1.18) k = 3.0;
    else k = 2.0;
    g = uRampN + k;
    c *= 1.25;
    L = lum(c);
  }
  // letters that change their minds: a few always, many at the seam between two places
  float tick = floor(uTime * 9.0);
  float rd = length((cuv - uRipple.xy) * uAspect), ring = smoothstep(0.05, 0.0, abs(rd - uRipple.z * 0.7)) * uRipple.w;
  if (L > 0.02 && h1(cell + tick) < uScramble + ring) g = 1.0 + floor(h1(cell * 1.3 + tick + 3.1) * (uRampN - 1.0));
  if (edge > 0.01 && h1(cell * 2.1 + tick) < edge) { g = 2.0 + floor(h1(cell + tick * 1.7) * (uRampN - 2.0)); c = max(c, vec3(0.62, 0.45, 0.9) * edge); L = lum(c); }

  vec2 lp = fract(px / uCell);
  float m = texture2D(tAtlas, vec2((g + lp.x) / uN, lp.y)).r;
  vec3 hue = c / max(max(c.r, max(c.g, c.b)), 0.002);
  vec3 ink = mix(hue * (0.3 + L * 1.6), vec3(1.0, 0.95, 1.0), smoothstep(0.75, 1.4, L));
  vec3 bg = vec3(0.016, 0.008, 0.04) + c * 0.08;
  gl_FragColor = vec4(bg + ink * m, 1.0);
}`;

const BLUR = `
precision highp float;
uniform sampler2D tSrc;
uniform vec2 uTexel;
void main() {
  vec2 uv = gl_FragCoord.xy * uTexel;
  vec3 s = vec3(0.0); float w = 0.0;
  for (int i = -3; i <= 3; i++) for (int j = -3; j <= 3; j++) {
    float k = exp(-float(i * i + j * j) / 5.0);
    s += texture2D(tSrc, uv + vec2(float(i), float(j)) * uTexel * 1.6).rgb * k; w += k;
  }
  gl_FragColor = vec4(s / w, 1.0);
}`;

const FINAL = `
precision highp float;
uniform sampler2D tA, tB;
uniform vec2 uRes;
uniform float uTime, uGlitch, uLids, uBloom, uGrain;
${H1}
void main() {
  vec2 uv = gl_FragCoord.xy / uRes;
  if (uGlitch > 0.001) {
    float row = floor(uv.y * 30.0), tk = floor(uTime * 14.0);
    uv.x += step(0.82, h1(vec2(row, tk))) * (h1(vec2(row, tk + 1.0)) - 0.5) * 0.07 * uGlitch;
  }
  vec2 ca = (uv - 0.5) * 0.005;
  vec3 col = vec3(texture2D(tA, uv + ca).r, texture2D(tA, uv).g, texture2D(tA, uv - ca).b);
  col += texture2D(tB, uv).rgb * uBloom * vec3(1.0, 0.82, 1.12);
  col += (h1(gl_FragCoord.xy + fract(uTime * 7.3) * 91.0) - 0.5) * uGrain;
  float v = length((uv - 0.5) * vec2(1.0, 0.8));
  col *= 1.0 - smoothstep(0.35, 0.95, v) * 0.6;
  float e = abs(uv.y - 0.5) * 2.0, lid = smoothstep(1.0 - uLids - 0.1, 1.0 - uLids + 0.02, e);
  col *= 1.0 - lid;
  gl_FragColor = vec4(col, 1.0);
}`;

function canvasTex(c) {
  const t = new THREE.CanvasTexture(c);
  t.minFilter = t.magFilter = THREE.LinearFilter; t.generateMipmaps = false; t.colorSpace = THREE.NoColorSpace;
  return t;
}

export function createField(renderer) {
  const texs = [null, null];
  const atlasCanvas = document.createElement('canvas');
  const atlas = new THREE.CanvasTexture(atlasCanvas);
  atlas.minFilter = atlas.magFilter = THREE.LinearFilter; atlas.generateMipmaps = false;
  const rtA = new THREE.WebGLRenderTarget(4, 4, { depthBuffer: false }), rtB = new THREE.WebGLRenderTarget(4, 4, { depthBuffer: false });
  const GLYPHS = RAMP + EDGES;
  const A = {
    tA: { value: null }, tB: { value: null }, tAtlas: { value: atlas }, uRes: { value: new THREE.Vector2(1, 1) }, uCell: { value: new THREE.Vector2(8, 13) },
    uAspect: { value: new THREE.Vector2(1, 1) }, uN: { value: GLYPHS.length }, uRampN: { value: RAMP.length }, uTime: { value: 0 }, uAmb: { value: 0.25 }, uLightAmt: { value: 1.2 },
    uScramble: { value: 0.004 }, uMelt: { value: 0 }, uP: { value: 0 }, uMode: { value: 0 }, uSeed: { value: 0 },
    uLight: { value: new THREE.Vector3(0.5, 0.5, 0.3) }, uRipple: { value: new THREE.Vector4(0.5, 0.5, 0, 0) }
  };
  const B = { tSrc: { value: rtA.texture }, uTexel: { value: new THREE.Vector2(1, 1) } };
  const F = { tA: { value: rtA.texture }, tB: { value: rtB.texture }, uRes: { value: new THREE.Vector2(1, 1) }, uTime: { value: 0 }, uGlitch: { value: 0 }, uLids: { value: 0 }, uBloom: { value: 0.9 }, uGrain: { value: 0.05 } };
  const quad = function (frag, U) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: U, vertexShader: VERT, fragmentShader: frag, depthTest: false, depthWrite: false }));
    m.frustumCulled = false; const s = new THREE.Scene(); s.add(m); return s;
  };
  const sA = quad(ASCII, A), sB = quad(BLUR, B), sF = quad(FINAL, F), cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), size = new THREE.Vector2();

  function buildAtlas(cw, ch) {
    atlasCanvas.width = Math.round(cw) * GLYPHS.length; atlasCanvas.height = Math.round(ch);
    const x = atlasCanvas.getContext('2d');
    x.clearRect(0, 0, atlasCanvas.width, atlasCanvas.height);
    x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.font = Math.round(ch * 0.9) + 'px "IBM Plex Mono", monospace';
    for (let i = 0; i < GLYPHS.length; i++) x.fillText(GLYPHS[i], (i + 0.5) * Math.round(cw), ch * 0.54);
    atlas.dispose(); atlas.needsUpdate = true;
  }

  return {
    ascii: A, final: F,
    // the two painted pictures the letters are read from: where you are, and where you are going
    source: function (k, canvasEl, fresh) {
      const t = texs[k];
      if (!fresh && t && t.image === canvasEl) { t.needsUpdate = true; return; }
      if (t) t.dispose();
      texs[k] = canvasTex(canvasEl);
      (k ? A.tB : A.tA).value = texs[k];
    },
    size: function (cellCss) {
      renderer.getDrawingBufferSize(size);
      const dpr = renderer.getPixelRatio(), ch = Math.round(cellCss * dpr), cw = Math.round(ch * 0.6);
      rtA.setSize(size.x, size.y); rtB.setSize(Math.max(4, Math.round(size.x / 4)), Math.max(4, Math.round(size.y / 4)));
      A.uRes.value.copy(size); A.uCell.value.set(cw, ch); A.uAspect.value.set(size.x / size.y, 1);
      B.uTexel.value.set(1 / rtB.width, 1 / rtB.height);
      F.uRes.value.copy(size);
      buildAtlas(cw, ch);
    },
    render: function () {
      renderer.setRenderTarget(rtA); renderer.render(sA, cam);
      renderer.setRenderTarget(rtB); renderer.render(sB, cam);
      renderer.setRenderTarget(null); renderer.render(sF, cam);
    }
  };
}
