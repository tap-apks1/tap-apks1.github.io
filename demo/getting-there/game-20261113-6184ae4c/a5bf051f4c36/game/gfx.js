// Getting there render engine: layered painterly diorama in real 3D depth.
// Everything is drawn back-to-front with no depth buffer, like paint on glass panes.
import * as THREE from '../vendor/three.module.js';
import { Packer } from './texpack.js';   // (engX) atlas pages become compressed textures once a chapter is built
THREE.ColorManagement.enabled = false;
export { THREE };

export const CAM_FOV = 30;

export const NOISE = `
float hash21(vec2 p){ vec3 p3 = fract(vec3(p.xyx)*.1031); p3 += dot(p3, p3.yzx+33.33); return fract((p3.x+p3.y)*p3.z); }
float vnoise(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(hash21(i),hash21(i+vec2(1,0)),f.x), mix(hash21(i+vec2(0,1)),hash21(i+vec2(1,1)),f.x), f.y); }
float fbm(vec2 p){ float a=.5, s=0.; for(int i=0;i<4;i++){ s+=a*vnoise(p); p=p*2.03+vec2(17.1,3.7); a*=.5; } return s; }
`;

// Uniforms every material shares (same object identity, so one write updates all).
export const U = {
  uTime: { value: 0 },
  uFogC: { value: new THREE.Vector3(1, 1, 1) },
  uAmb: { value: new THREE.Vector3(1, 1, 1) },
  uWind: { value: 1 },
  uActA: { value: new THREE.Vector3(0, 0, 0) },   // camper x, z, push strength
  uActB: { value: new THREE.Vector3(0, 0, 0) },   // dog
  uRes: { value: new THREE.Vector2(1, 1) },
  uNoise: { value: null },
  uSunScr: { value: new THREE.Vector2(0.7, 0.6) },
  uSunC: { value: new THREE.Vector3(1, 0.9, 0.7) },
  uSunDir: { value: new THREE.Vector3(0.4, 0.5, -0.6).normalize() },   // towards the light; z < 0 means it is behind the scene
  uSunK: { value: 0.3 }, uRimK: { value: 0.6 },
  uLP: { value: [0, 1, 2, 3].map(() => new THREE.Vector4(0, -999, 0, 1)) },   // point lights: xyz, 1/radius^2
  uLC: { value: [0, 1, 2, 3].map(() => new THREE.Vector4(0, 0, 0, 0)) },      // rgb, intensity
  uFlatN: { value: null },
  uCook: { value: new THREE.Vector4(0, 0.06, 0.004, 0.001) },   // moving light and shade: strength, scale (1/m), drift x, y
  uCookC: { value: new THREE.Vector3(0, 0, 0) },
  uFlame: { value: null },   // the painted flame strip (art/common/flames.png), once loaded
  uOccA: { value: new THREE.Vector4(-9, -9, 0.01, 0.01) },   // camper on screen: centre xy, half size xy (0..1 screen units)
  uOccB: { value: new THREE.Vector4(-9, -9, 0.01, 0.01) },   // the dog
  // thaw (Winterglass): up to two lights that carry summer, xyz + radius (0 = off); see THAW_GLSL
  uThaw: { value: [new THREE.Vector4(0, -999, 0, 0), new THREE.Vector4(0, -999, 0, 0)] },
  uThawP: { value: new THREE.Vector4(0.16, 0.22, 0.3, 0) },   // reach behind the light per metre of depth, in front of it, edge width, time
  // (lavender) a gust rolling across a field: front position (m along uWaveD), width (m), strength (0 = off, every other chapter), unused
  uWave: { value: new THREE.Vector4(0, 4, 0, 0) }, uWaveD: { value: new THREE.Vector2(0.3, 0.95) },
};

export const PREMULT = {
  transparent: true, depthTest: false, depthWrite: false,
  blending: THREE.CustomBlending, blendEquation: THREE.AddEquation,
  blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
  blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor,
};

function makeNoiseTex() {
  const N = 256, d = new Uint8Array(N * N * 4);
  const lat = (seed, cells) => {
    const g = new Float32Array(cells * cells);
    let a = seed;
    for (let i = 0; i < g.length; i++) { a = (a * 1664525 + 1013904223) >>> 0; g[i] = a / 4294967296; }
    return (x, y) => {
      const fx = x * cells / N, fy = y * cells / N;
      const ix = Math.floor(fx), iy = Math.floor(fy);
      let tx = fx - ix, ty = fy - iy; tx = tx * tx * (3 - 2 * tx); ty = ty * ty * (3 - 2 * ty);
      const i0 = ix % cells, i1 = (ix + 1) % cells, j0 = iy % cells, j1 = (iy + 1) % cells;
      return (g[j0 * cells + i0] * (1 - tx) + g[j0 * cells + i1] * tx) * (1 - ty) + (g[j1 * cells + i0] * (1 - tx) + g[j1 * cells + i1] * tx) * ty;
    };
  };
  const mk = (seed, base) => { const o = [lat(seed, base), lat(seed + 7, base * 2), lat(seed + 13, base * 4), lat(seed + 29, base * 8)]; return (x, y) => o[0](x, y) * 0.5 + o[1](x, y) * 0.26 + o[2](x, y) * 0.15 + o[3](x, y) * 0.09; };
  const r = mk(11, 4), g = mk(57, 8), b = mk(91, 32);
  let s = 12345;
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const i = (y * N + x) * 4;
    s = (s * 1664525 + 1013904223) >>> 0;
    d[i] = r(x, y) * 255; d[i + 1] = g(x, y) * 255; d[i + 2] = (b(x, y) * 0.6 + (s / 4294967296) * 0.4) * 255; d[i + 3] = 255;
  }
  const t = new THREE.DataTexture(d, N, N, THREE.RGBAFormat);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter;
  t.generateMipmaps = true; t.needsUpdate = true;
  return t;
}

// ------------------------------------------------------------------ atlas
// Phones and tablets (every iPhone and iPad, and any device whose main pointer is a finger) keep atlas pages at half size.
// iOS WebKit refuses new canvases once the live ones pass about a quarter of the tab's memory (a few hundred MB on an
// iPhone), and full-size pages took a chapter past that before its first frame (TES-4534). The renderer draws at most 1.5
// pixels per CSS pixel, so on a phone a half-size page still holds about a pixel per screen pixel. ?mem=full / ?mem=low.
export const LOWMEM = (() => {
  try {
    const q = new URLSearchParams(location.search).get('mem');
    if (q === 'full' || q === 'low') return q === 'low';
    const ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    return ios || (typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches);
  } catch (e) { return false; }
})();
// empty a canvas now: WebKit counts its pixels against the page's canvas budget until it is collected, which can be long after
export const freeCanvas = (c) => { if (c) c.width = c.height = 0; };
function boxBlur(src, w, h, r, passes) {
  let a = src, b = new Float32Array(w * h);
  for (let p = 0; p < passes; p++) {
    for (let y = 0; y < h; y++) { let acc = 0; const o = y * w; for (let x = -r; x < w; x++) { const xi = x + r; if (xi < w) acc += a[o + xi]; const xo = x - r - 1; if (xo >= 0) acc -= a[o + xo]; if (x >= 0) b[o + x] = acc / (2 * r + 1); } }
    for (let x = 0; x < w; x++) { let acc = 0; for (let y = -r; y < h; y++) { const yi = y + r; if (yi < h) acc += b[yi * w + x]; const yo = y - r - 1; if (yo >= 0) acc -= b[yo * w + x]; if (y >= 0) a[y * w + x] = acc / (2 * r + 1); } }
  }
  return a;
}
export { Packer };
Packer.half = LOWMEM;   // pages are already half size on phones: their relief is not halved once more when it is packed
export class Atlas {
  constructor(size = 4096) {
    this.k = LOWMEM ? 0.5 : 1;   // atlas pixels per painted pixel; margins and gaps scale with it, so a page packs as before
    size = Math.round(size * this.k); this.gap = Math.round(6 * this.k); this.m = Math.round(4 * this.k); this.kept = [];
    this.size = size;
    this.canvas = document.createElement('canvas');
    this.canvas.width = size; this.canvas.height = Math.min(size, 1024);   // (engX) grows with what is painted into it (grow), so a page never holds more than it needs
    this.ctx = this.canvas.getContext('2d');
    this.ctx.imageSmoothingQuality = 'high';
    this.x = this.m; this.y = this.m; this.rowH = 0; this.frames = {};
    const t = this._tex = new THREE.CanvasTexture(this.canvas);
    t.premultiplyAlpha = true;
    t.generateMipmaps = true;
    t.minFilter = THREE.LinearMipmapLinearFilter;
    t.magFilter = THREE.LinearFilter;
    t.anisotropy = 4;
    // companion relief map: every sprite gets bevelled normals from its own silhouette and brushwork
    // (relief at half resolution: plenty for lighting, 4x cheaper to bake; its canvas is made only when something needs it: see ncanvas)
    this.rel = []; this.ncv = null;
    this.ntex = new THREE.CanvasTexture(undefined);
    this.ntex.generateMipmaps = true; this.ntex.minFilter = THREE.LinearMipmapLinearFilter; this.ntex.magFilter = THREE.LinearFilter;
    t.onUpdate = () => { this.upT = t.version; }; this.ntex.onUpdate = () => { this.upN = this.ntex.version; };   // what the GPU holds (a page that could not be packed: see release)
  }
  has(name) { return !!this.frames[name]; }
  // (engX) whoever takes the page's texture for a shader of its own gets it whole: only the sprite shader knows a page cut to its filled height
  get tex() { this.whole = true; return this._tex; }
  // (engX) the chapter is built: the page moves into a packed texture, only as tall as it is filled, and its canvases are let go.
  // Returns false where the device cannot pack (the page then stays as it is). lite: half-size relief (phones)
  settle(pk, lite) {
    lite = lite && this.k === 1;   // (a half-size page keeps its whole relief)
    if (this.packed || !Object.keys(this.frames).length) return !!this.packed;
    const S = this.size, H = this.whole || this.wrapped ? S : Math.min(S, Math.ceil((this.y + this.rowH + 6) / 256) * 256);
    // both pictures of a page are packed, or neither: a page that went wrong is drawn from its own canvases, as before packing
    const plain = () => { pk.free(this._tex); return this.flat(); };
    if (!pk.ready()) return plain(); this.grow(H); if (!pk.relP) this.ncanvas;   // (no relief on the card here: made the old way)
    if (!pk.pack(this._tex, S, H, { free: true })) return plain();
    if (!(this.ncv ? pk.pack(this.ntex, S >> 1, H >> 1, { free: true, skip: lite ? 1 : 0 }) : pk.packRelief(this.ntex, S, H, this.rel, lite ? 1 : 0))) return plain();
    this.packed = pk; this.H = H; this._tex.vs = S / H;
    this.drop(); return true;
  }
  // a plain page (Direct3D, no format, packing gone wrong): it too is only as tall as it is filled (the sprite shader knows, uVS), unless some other shader has it
  flat() {
    this.ncanvas; const S = this.size, h = this.canvas.height;
    if (this.whole || this.wrapped || h >= S) this.grow(S); else { this.relief(h); this._tex.vs = S / h; this.cut = true; }
    this.fresh(); return false;
  }
  relief(h) { const o = this.ncv, c = this.ncv = document.createElement('canvas'), x = this.nc = c.getContext('2d', { willReadFrequently: true }); c.width = this.size >> 1; c.height = h >> 1; x.fillStyle = 'rgb(128,128,255)'; x.fillRect(0, 0, c.width, c.height); x.drawImage(o, 0, 0); this.ntex.image = c; freeCanvas(o); }
  fresh() { for (const t of [this._tex, this.ntex]) { t.dispose(); t.needsUpdate = true; } }   // (a texture's size is fixed once it is on the card)
  uncut() { this.cut = false; this._tex.vs = undefined; this.grow(this.size); this.relief(this.size); this.fresh(); }   // painted on in the middle of play: whole again first
  // a painting made after the page was packed: see Packer.amend
  amend(name, src, px, py, dw, dh, rel) {
    console.info('atlas: painted in the middle of play, the page is packed again (better made while the chapter is built):', name);
    const pk = this.packed, S = this.size, H = Math.max(this.H, Math.min(S, Math.ceil((py + dh + 6) / 256) * 256)), mk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }, c = mk(dw, dh), n = mk(Math.max(2, dw >> 1), Math.max(2, dh >> 1)), x = n.getContext('2d', { willReadFrequently: true });
    c.getContext('2d').drawImage(src, 0, 0, dw, dh); x.fillStyle = 'rgb(128,128,255)'; x.fillRect(0, 0, n.width, n.height); if (rel) { this.ncv = n; this.nc = x; this.bake(src, 0, 0, dw, dh); this.ncv = null; }
    pk.amend(this._tex, S, this.H, H, c, px, py, false); pk.amend(this.ntex, S >> 1, this.H >> 1, H >> 1, n, px >> 1, py >> 1, true); pk.endBatch(); this.H = H; this._tex.vs = S / H; this.parked = false;
  }
  grow(h) { if (this.canvas.height >= h) return; const o = this.canvas, c = document.createElement('canvas'); c.width = o.width; c.height = h; const x = c.getContext('2d'); x.drawImage(o, 0, 0); x.imageSmoothingQuality = 'high'; this.canvas = c; this.ctx = x; this._tex.image = c; o.width = o.height = 0; }
  drop() { for (const c of [this.canvas, this.ncv, this.scratch]) if (c) c.width = c.height = 0; for (const k in this.frames) { const q = Object.getOwnPropertyDescriptor(this.frames[k], 'canvas'); if (q && q.value) this.frames[k].canvas = null; } }
  // (engX) the relief is drawn by the graphics card when the page is packed (Packer.packRelief): until then only the places are noted down. A chapter that
  // paints in the relief itself (nctx), or a device that cannot pack, gets it made here as it always was
  get ncanvas() { if (!this.ncv) { const c = this.ncv = document.createElement('canvas'), h = this.size >> 1; c.width = c.height = h; this.nc = c.getContext('2d', { willReadFrequently: true }); this.nc.fillStyle = 'rgb(128,128,255)'; this.nc.fillRect(0, 0, h, h); this.ntex.image = c; this.ntex.needsUpdate = true; for (const q of this.rel) this.bake(this.canvas, ...q, q[0], q[1], q[2], q[3]); } return this.ncv; }
  get nctx() { this.ncanvas; return this.nc; }
  // a frame's own painting, full size (a few chapters paint on from it while they are built): cut out of the page when asked for
  own(f, px, py, dw, dh) { const at = this; Object.defineProperty(f, 'canvas', { enumerable: false, configurable: true, get() { if (at.packed) return null; const c = document.createElement('canvas'); c.width = dw; c.height = dh; c.getContext('2d').drawImage(at.canvas, px, py, dw, dh, 0, 0, dw, dh); Object.defineProperty(f, 'canvas', { value: c, writable: true, enumerable: false }); return c; } }); return f; }
  bake(src, px, py, fw, fh, sx = 0, sy = 0, sw = src.width, sh = src.height) {
    const w = Math.max(2, fw >> 1), h = Math.max(2, fh >> 1);
    if (!this.scratch) { this.scratch = document.createElement('canvas'); this.sctx = this.scratch.getContext('2d', { willReadFrequently: true }); }
    if (this.scratch.width < w || this.scratch.height < h) { this.scratch.width = Math.max(this.scratch.width, w); this.scratch.height = Math.max(this.scratch.height, h); }
    this.sctx.clearRect(0, 0, w, h); this.sctx.drawImage(src, sx, sy, sw, sh, 0, 0, w, h);
    const d = this.sctx.getImageData(0, 0, w, h).data, n = w * h, A = new Float32Array(n), Lm = new Float32Array(n);
    for (let i = 0; i < n; i++) { const a = d[i * 4 + 3] / 255; A[i] = a; Lm[i] = a * (d[i * 4] * 0.3 + d[i * 4 + 1] * 0.59 + d[i * 4 + 2] * 0.11) / 255; }
    const r = Math.max(1, Math.min(10, Math.round(Math.min(w, h) * 0.045)));
    const B = boxBlur(A, w, h, r, 2), D = boxBlur(Lm, w, h, 1, 1);
    const out = this.nctx.createImageData(w, h), o = out.data, S = r * 1.7, S2 = 2.6;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = y * w + x, xm = x > 0 ? i - 1 : i, xp = x < w - 1 ? i + 1 : i, ym = y > 0 ? i - w : i, yp = y < h - 1 ? i + w : i;
      const nx = -((B[xp] - B[xm]) * S + (D[xp] - D[xm]) * S2), ny = (B[yp] - B[ym]) * S + (D[yp] - D[ym]) * S2, l = 1 / Math.sqrt(nx * nx + ny * ny + 1);
      o[i * 4] = (nx * l * 0.5 + 0.5) * 255; o[i * 4 + 1] = (ny * l * 0.5 + 0.5) * 255; o[i * 4 + 2] = (l * 0.5 + 0.5) * 255; o[i * 4 + 3] = 255;
    }
    this.nctx.putImageData(out, px >> 1, py >> 1);
    this.ntex.needsUpdate = true;
  }
  // paint(ctx, w, h) draws at full res; scale < 1 stores it small (reads as out-of-focus when shown large)
  def(name, w, h, paint, scale = 1, flat = false) {
    if (this.frames[name]) return this.frames[name];
    if (this.cut) this.uncut();
    w = Math.round(w); h = Math.round(h);
    const tmp = document.createElement('canvas'); tmp.width = w; tmp.height = h;
    const c = tmp.getContext('2d');
    paint(c, w, h);
    const dw = Math.max(4, Math.round(w * scale * this.k)), dh = Math.max(4, Math.round(h * scale * this.k)), G = this.gap;
    // (lead r13) a piece wider or taller than the page itself smears silently (karst's raft bow): say so
    if (dw + 8 > this.size || dh + 8 > this.size) console.error('atlas too small for', name, dw + 'x' + dh, 'on a', this.size, 'px page: it will smear; place it smaller or on a bigger page');
    if (this.x + dw + G > this.size) { this.x = this.m; this.y += this.rowH + G; this.rowH = 0; }
    if (this.y + dh + G > this.size) { console.error('atlas full: wrapping over earlier sprites at', name); this.x = this.m; this.y = this.m; this.wrapped = true; }
    const px = this.x, py = this.y; if (!this.packed && py + dh + 6 > this.canvas.height) this.grow(Math.min(this.size, Math.ceil((py + dh + 6) / 1024) * 1024));
    let src = tmp;
    if (scale < 0.999) { // real blur first, so the small copy reads as soft focus instead of pixels
      const b = document.createElement('canvas'); b.width = w; b.height = h; const bc = b.getContext('2d');
      bc.filter = `blur(${(0.75 / scale).toFixed(1)}px)`; bc.drawImage(tmp, 0, 0); src = b;
    }
    if (this.packed) this.amend(name, src, px, py, dw, dh, !flat && scale > 0.5); else this.ctx.drawImage(src, px, py, dw, dh);
    if (!flat && scale > 0.5 && !this.packed) { if (!this.ncv && Atlas.pk && Atlas.pk.ok && Atlas.pk.relP) this.rel.push([px, py, dw, dh]); else { this.ncanvas; this.bake(src, px, py, dw, dh); } }
    this.x += dw + G; this.rowH = Math.max(this.rowH, dh);
    const S = this.size, e = 0.75;
    const f = { u0: (px + e) / S, u1: (px + dw - e) / S, v1: 1 - (py + e) / S, v0: 1 - (py + dh - e) / S, aspect: w / h };
    if (this.k < 1 || !(Atlas.pk && Atlas.pk.ok)) {   // phones, and wherever pages stay plain: no full-size painting is held; it is painted again only if something reads it (the canoe's hull). Not enumerable, so a copy of the frame doesn't paint it
      let kept = null;
      Object.defineProperty(f, 'canvas', { enumerable: false, configurable: true, get: () => {
        if (!kept || !kept.width) { kept = document.createElement('canvas'); kept.width = w; kept.height = h; paint(kept.getContext('2d'), w, h); this.kept.push(kept); }
        return kept;
      } });
      if (src !== tmp) freeCanvas(src);
      freeCanvas(tmp);
    } else if (dw === w && dh === h && !this.packed) { this.own(f, px, py, w, h); tmp.width = tmp.height = 0; } else f.canvas = tmp;
    this.frames[name] = f;
    if (!this.packed) this._tex.needsUpdate = true;
    return f;
  }
  dispose() { if (this.packed) { this.packed.free(this._tex); this.packed.free(this.ntex); } this._tex.dispose(); this.ntex.dispose(); this.drop(); for (const c of this.kept) freeCanvas(c); this.kept = []; }
  // the chapter is being left: a page that could not be packed, and that the GPU already holds (latest version), keeps drawing without its canvas
  release() { if (this.packed) return; if (this.upT === this._tex.version) freeCanvas(this.canvas); if (this.ncv && this.upN === this.ntex.version) freeCanvas(this.ncv); freeCanvas(this.scratch); }
}

// ------------------------------------------------------------------ sprites
export const LIGHTS = `
uniform vec4 uLP[4]; uniform vec4 uLC[4];
vec3 pointLights(vec3 wp, vec3 N){
  vec3 pl = vec3(0.);
  if (uLC[0].a + uLC[1].a + uLC[2].a + uLC[3].a < .002) return pl;   // daylight chapters skip the loop
  for (int i = 0; i < 4; i++) {
    vec3 d = uLP[i].xyz - wp; float d2 = dot(d.xy, d.xy) + d.z * d.z * .6;
    float q = 1. + d2 * uLP[i].w; float att = uLC[i].a / (q * q);
    float nl = clamp(dot(N, normalize(vec3(d.xy, 1.1))) * .7 + .45, 0., 1.);
    pl += uLC[i].rgb * att * nl;
  }
  return pl / (1. + dot(pl, vec3(.3333)) * .8);   // soft knee: nothing right beside a flame burns out to white
}`;
const COOKIE = `
uniform vec4 uCook; uniform vec3 uCookC;
// drifting light and shade shared by everything in the scene (canopy dapple, cloud shadow, aurora glow)
float cookie(vec3 w){
  if (uCook.x <= 0.) return .5;
  vec2 c = (w.xy + vec2(w.z * .5, -w.z * .2)) * uCook.y + uTime * uCook.zw;
  float n = texture2D(uNoise, c).r * .65 + texture2D(uNoise, c * 2.7 + .37).g * .35;
  return smoothstep(.36, .64, n);
}`;
// thaw mask: 1 inside a light that carries summer, 0 outside, with a soft ragged edge that slowly breathes.
// Depth counts too: what stands far behind the light is reached less (far layers thaw less, the range not at all).
export const THAW_GLSL = `
uniform vec4 uThaw[2]; uniform vec4 uThawP;
float thH(vec2 i){ vec3 p = fract(vec3(mod(i, 512.).xyx) * .1031); p += dot(p, p.yzx + 33.33); return fract((p.x + p.y) * p.z); }   // (no sin hash: at world x > 100 its precision broke the frost glitter into rows of dashes)
float thN(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(thH(i), thH(i + vec2(1., 0.)), f.x), mix(thH(i + vec2(0., 1.)), thH(i + vec2(1., 1.)), f.x), f.y); }
float thawAt(vec3 w){
  float m = 0.;
  for (int i = 0; i < 2; i++) {
    vec4 L = uThaw[i]; if (L.w <= 0.) continue;
    vec3 d = w - L.xyz;
    float r = length(vec2(d.x, d.y * .8)) + (d.z < 0. ? -d.z * uThawP.x : d.z * uThawP.y);
    float n = thN(w.xy * .42 + vec2(uThawP.w * .06, uThawP.w * .025)) * .62 + thN(w.xy * 1.35 + vec2(-uThawP.w * .05, 3.1)) * .38;
    float R = L.w * (.8 + .4 * n);
    m = max(m, smoothstep(R, R * (1. - uThawP.z), r));
  }
  return m;
}`;
const SPR_VS = `
attribute vec3 aPos; attribute vec4 aSize; attribute vec4 aUV; attribute vec4 aAnim; attribute vec4 aLook; attribute vec3 aFx;
uniform float uTime, uWind; uniform vec3 uActA, uActB;
varying vec2 vUv; varying vec4 vLook; varying float vPh; varying vec2 vUe; varying vec3 vW; varying vec3 vFR; varying vec2 vQ; varying vec3 vFx; varying float vHang;
uniform vec4 uWave; uniform vec2 uWaveD; varying float vWv; uniform float uVS;
float push(vec3 a, vec3 p){ float dx = p.x - a.x; return sign(dx) * exp(-dx*dx*2.6) * (1. - smoothstep(.5, 1.6, abs(p.z - a.y))) * a.z; }
void main(){
  vec2 q = position.xy;
  vec2 l = (q - aSize.zw) * aSize.xy;
  float c = cos(aAnim.z), s = sin(aAnim.z);
  l = vec2(l.x*c - l.y*s, l.x*s + l.y*c);
  vec3 p = aPos;
  p.x += aAnim.w * uTime;
  // wind: gust fronts roll across the land from the left with real lulls between; plants lean downwind in a gust
  // and only flutter around that lean, and their tips lag behind their bases
  float g0 = .5 + .5*sin(p.x*.07 - uTime*.55) * sin(p.x*.023 + uTime*.21);
  float gust = smoothstep(.3, 1., g0); gust *= gust;   // calm about a quarter of the time
  float amp = aAnim.x;
  float hq = amp >= 0. ? q.y : 1. - q.y;          // 0 at the rooted end, 1 at the free end
  float lag = hq * 1.3;
  float osc = sin(uTime*1.25 + aAnim.y - p.x*.25 - lag) + .4*sin(uTime*2.9 + aAnim.y*1.7 - lag*1.6);   // ripples travel downwind, with the gusts
  float sw = (gust * 1.1 + osc * (.05 + .55*gust)) * uWind;
  float k = hq*hq;
  l.x += sw * abs(amp) * aSize.y * k;
  if (amp > .045) l.x += (push(uActA, aPos) + push(uActB, aPos) * .7) * aSize.y * .5 * k;
  vWv = 0.;
  if (uWave.z > 0. && amp > .001) {   // (lavender) a gust front rolling across the field: the stems bow downwind as it passes, tips dipping, then spring back
    float wd = dot(vec2(aPos.x, aPos.z), uWaveD) - uWave.x, ww = uWave.y;
    float wv = exp(-wd * wd / (ww * ww)) - .4 * exp(-(wd + ww * 1.3) * (wd + ww * 1.3) / (ww * ww));
    float gw = smoothstep(.012, .03, amp), gh = sign(aSize.y) * min(abs(aSize.y), 1.6) * gw;
    l.x += wv * uWave.z * gh * k * .9; l.y -= max(wv, 0.) * uWave.z * gh * k * .32;
    vWv = wv * uWave.z * gw * (1. - .8 * smoothstep(2.6, 3.6, aPos.z));   // (signed: the crest shows pale undersides, the trough behind it a darker band, so the front reads as a moving wave)   // (near the lens the pale band is held down: it smeared white there)
  }
  // foliage: leaf masses ride the gust a little apart from one another; vertical motion kept small (flutter, not jelly)
  if (aFx.x > 0.) {
    vec2 wp = p.xy + l; float hh = abs(aSize.y);
    float f1 = sin(wp.x*.42 + wp.y*.31 - uTime*1.35 + aAnim.y*.7 - lag);
    float f2 = sin(wp.x*1.07 - wp.y*.83 + uTime*2.2 + aAnim.y*1.9);
    float f3 = sin(q.x*6.3 + q.y*4.1 - uTime*2.7 + aAnim.y*3.);
    float kk = smoothstep(.06, .75, hq) * aFx.x * uWind * (.15 + .85*gust);
    float side = abs(q.x - aSize.z) * 2.;
    float sc = (hh*.011 + .02) * 1.5;
    l.x += (gust * .7 + f1*.35 + f2*.15 + f3*.08) * sc * kk;
    l.y += (f2*.5 + f3*.5) * sc * kk * (.3 + .7*side) * .3;
  }
  p.xy += l;
  vUv = vec2(mix(aUV.x, aUV.z, q.x), mix(aUV.y, aUV.w, q.y));
  vUe = aUV.zw - aUV.xy; vQ = q; vFx = aFx; vHang = aSize.w;
  if (uVS != 1.) { vUv.y = 1. - (1. - vUv.y) * uVS; vUe.y *= uVS; }   // (engX) a page cut to its filled height (Atlas.settle)
  vLook = aLook; vPh = aAnim.y; vW = p;
  vFR = vec3(sign(aUV.z - aUV.x) * sign(aSize.x), c, s);
  gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.);
}`;
const SPR_FS = `
uniform sampler2D uTex, uNrm, uNoise; uniform vec3 uFogC, uAmb, uSunC, uSunDir; uniform float uTime, uSunK, uRimK, uWind; uniform vec4 uOccA, uOccB; uniform vec2 uRes;
varying vec2 vUv; varying vec4 vLook; varying float vPh; varying vec2 vUe; varying vec3 vW; varying vec3 vFR; varying vec2 vQ; varying vec3 vFx; varying float vHang;
varying float vWv;
` + LIGHTS + COOKIE + THAW_GLSL + `
void main(){
  vec2 uv = vUv; float mode = vLook.w;
  float thK = -1., thE = 0., thS = 0.;   // thaw pairs: mode 11 = the summer copy (shown inside the light), 12 = the winter copy (shown outside it)
  if (mode > 10.5 && mode < 12.5) { float m = thawAt(vW); thS = mode < 11.5 ? 1. : 0.; thK = mode < 11.5 ? m : 1. - m; thE = m * (1. - m) * 4.; mode = 0.; }
  if (mode > 1.5 && mode < 2.5) {   // reflection: slow, broad wavering that grows away from the waterline, not a fine zigzag
    float dd = clamp(vQ.y, 0., 1.);   // reflections are drawn upside down: q.y grows away from the waterline
    float wv = (texture2D(uNoise, vec2(vW.x * .03 + uTime * .01, vW.y * .35 - uTime * .04)).r - .5) * 1.6;
    uv.x += wv * vUe.x * .05 * (.35 + dd);
  }
  float leaf = 0.;
  if (vFx.x > 0. && mode < .5) {   // leaves flutter: the paint itself shivers where it is foliage, never on bark or stone
    vec4 t0 = texture2D(uTex, uv);
    leaf = mix(smoothstep(0., .07, (t0.g - t0.r * .95) / max(t0.a, .05)), 1., vFx.y) * vFx.x;
    vec2 nn = texture2D(uNoise, vW.xy * .23 + vQ * 1.3 + vec2(uTime * .21, -uTime * .15)).rg - .5;
    float ed = min(min(vQ.x, 1. - vQ.x), min(vQ.y, 1. - vQ.y));
    uv += nn * vUe * (.011 * leaf * smoothstep(0., .05, ed) * min(uWind, 1.6));
  }
  vec4 t = texture2D(uTex, uv);
  vec4 o;
  if (mode < .5) {
    vec3 nm = texture2D(uNrm, uv).xyz * 2. - 1.;
    nm.x *= vFR.x; nm.xy = vec2(nm.x*vFR.y - nm.y*vFR.z, nm.x*vFR.z + nm.y*vFR.y);
    vec3 N = normalize(vec3(nm.xy, max(nm.z, .12)));
    float ndl = dot(N, uSunDir);
    float ck = cookie(vW);
    vec3 la = uAmb * (.84 + .2 * N.y) * mix(1., .74 + .5 * ck, uCook.x) + uSunC * uSunK * smoothstep(-.15, .85, ndl) * mix(1., ck * 1.7, uCook.x);
    float rim = pow(clamp(1. - N.z, 0., 1.), 1.4) * clamp(dot(N.xy, normalize(uSunDir.xy + 1e-4)) * 1.25 + .1, 0., 1.);
    vec3 lit = t.rgb * la * vLook.y + uSunC * t.a * rim * uRimK * mix(1., .35 + 1.1 * ck, uCook.x);
    lit += t.rgb * uCookC * (ck * uCook.x);
    if (leaf > 0.) {   // light slipping through moving leaves
      float sh = texture2D(uNoise, vW.xy * .37 + vec2(uTime * .23, uTime * .08)).g;
      lit *= 1. + (sh - .5) * .34 * leaf;
      lit += uSunC * t.rgb * smoothstep(.66, .86, sh) * .45 * leaf * (uSunK + .15);
    }
    lit += t.rgb * pointLights(vW, N);
    if (vWv > .001) { vec3 pale = mix(vec3(dot(lit, vec3(.299, .587, .114))), lit, .5) * 1.3 + uSunC * t.a * .07; lit = mix(lit, pale, min(vWv, 1.) * .5); } else if (vWv < -.001) lit *= 1. - .38 * min(-vWv, 1.);   // (the bent stems show their pale silvery undersides)   // (lavender) the gust's bright band: the stems show their pale sides
    o = vec4(mix(lit, uFogC*t.a, vLook.x), t.a);
  } else if (mode < 1.5) o = vec4(t.rgb * vLook.y * (.82 + .18*sin(uTime*.9 + vPh*3.)), 0.);
  else if (mode < 2.5) o = vec4(mix(t.rgb * uAmb * vLook.y, uFogC*t.a, vLook.x), t.a);
  else if (mode < 3.5) o = vec4(t.rgb * vLook.y, t.a);
  else {   // light shaft: slow streaks slide across it and it breathes, so it never sits still
    float st = texture2D(uNoise, vec2(vQ.x * .9 + vPh * .37 + uTime * .007, vPh * .13)).r;
    float s2 = texture2D(uNoise, vec2(vQ.x * 2.3 - uTime * .012 + vPh, .5)).g;
    float k = .3 + 1.5 * smoothstep(.3, .75, st * .6 + s2 * .4);
    o = vec4(t.rgb * vLook.y * k * (.85 + .15 * sin(uTime * .6 + vPh * 3.)), 0.);
  }
  if (vFx.z > 0.) o *= smoothstep(0., vFx.z, vQ.y + (texture2D(uNoise, vW.xy * 1.7).g - .5) * vFx.z * .6);
  if (vW.z > .55 && mode < .5) {   // anything standing in front of the camper or Moss thins out where it covers them
    vec2 sp = gl_FragCoord.xy / uRes;
    float oa = 1. - smoothstep(.7, 1.15, length((sp - uOccA.xy) / uOccA.zw)), ob = 1. - smoothstep(.7, 1.15, length((sp - uOccB.xy) / uOccB.zw));
    o *= 1. - .85 * max(oa, ob) * (1. - vFx.y * 0.) * step(vHang, .5);
  }
  if (thK >= 0.) {   // the edge of the summer: a warm glow on the near side, frost crystals forming on the far side
    o *= thK;
    if (thS > .5) o.rgb += vec3(1., .8, .52) * thE * thE * .16 * o.a;
    else o.rgb += vec3(.86, .95, 1.) * thE * smoothstep(.72, .95, thN(vW.xy * 11. + vec2(0., uTime * .2))) * .9 * o.a;
  }
  gl_FragColor = o * vLook.z;
}`;

// NOTE (lead r13): the sprite shader ignores the mesh's model matrix, so setting this.mesh.position or .scale moves nothing.
// Move a layer by moving its sprites (add/move/set). Old dead offsets in aurora and market are left as they are on purpose:
// honouring the model matrix now would suddenly shift scenes the owner has already approved.
export class Sprites {
  constructor(tex, cap, dynamic = false, ntex = null) {
    this.cap = cap; this.n = 0; this.tex = tex;
    this.aPos = new Float32Array(cap * 3); this.aSize = new Float32Array(cap * 4);
    this.aUV = new Float32Array(cap * 4); this.aAnim = new Float32Array(cap * 4); this.aLook = new Float32Array(cap * 4); this.aFx = new Float32Array(cap * 3);
    const g = new THREE.InstancedBufferGeometry();
    // a small grid rather than one quad, so the wind can bend each sprite part by part
    const NX = dynamic ? 1 : 3, NY = dynamic ? 1 : 5, pp = [], ii = [];
    for (let j = 0; j <= NY; j++) for (let i = 0; i <= NX; i++) pp.push(i / NX, j / NY, 0);
    for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) { const a = j * (NX + 1) + i, b = a + 1, c = a + NX + 1, d = c + 1; ii.push(a, b, d, a, d, c); }
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pp), 3));
    g.setIndex(ii);
    const mk = (arr, n, name) => { const a = new THREE.InstancedBufferAttribute(arr, n); if (dynamic) a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(name, a); return a; };
    this.at = [mk(this.aPos, 3, 'aPos'), mk(this.aSize, 4, 'aSize'), mk(this.aUV, 4, 'aUV'), mk(this.aAnim, 4, 'aAnim'), mk(this.aLook, 4, 'aLook'), mk(this.aFx, 3, 'aFx')];
    g.instanceCount = 0;
    this.mat = new THREE.ShaderMaterial({ vertexShader: SPR_VS, fragmentShader: SPR_FS, ...PREMULT, side: THREE.DoubleSide,
      uniforms: { uTex: { value: tex }, uNrm: { value: ntex || U.uFlatN.value }, uNoise: U.uNoise, uCook: U.uCook, uCookC: U.uCookC, uOccA: U.uOccA, uOccB: U.uOccB, uRes: U.uRes, uTime: U.uTime, uWind: U.uWind, uFogC: U.uFogC, uAmb: U.uAmb, uSunC: U.uSunC, uSunDir: U.uSunDir, uSunK: U.uSunK, uRimK: U.uRimK, uLP: U.uLP, uLC: U.uLC, uActA: U.uActA, uActB: U.uActB, uThaw: U.uThaw, uThawP: U.uThawP, uWave: U.uWave, uWaveD: U.uWaveD } });
    { const u = this.mat.uniforms; u.uVS = { get value() { const t = u.uTex.value; return (t && t.vs) || 1; } }; }   // (follows uTex: some layers are handed a live 3D figure's texture later)
    this.mesh = new THREE.Mesh(g, this.mat); this.mesh.frustumCulled = false;
    this.geo = g;
  }
  // f: atlas frame {u0,v0,u1,v1,aspect}; h: height in metres. Returns the instance index.
  add(f, x, y, z, h, o = {}) {
    if (this.n >= this.cap) { console.warn('sprite batch full'); return this.n - 1; }
    const i = this.n++; this.geo.instanceCount = this.n;
    this.set(i, f, x, y, z, h, o);
    return i;
  }
  set(i, f, x, y, z, h, o = {}) {
    // (lead r13) a painting that isn't in the atlas (a wrong name, or not cut yet) is hidden and reported, instead of
    // throwing and stopping the whole chapter from loading
    if (!f) { if (!this.missWarn) { this.missWarn = 1; console.error('sprite frame missing: a painting placed here is not in the atlas (wrong name or not loaded); it is hidden'); } f = { u0: 0, v0: 0, u1: 0, v1: 0, aspect: 1 }; o = { ...o, w: 0, alpha: 0 }; }
    const w = o.w !== undefined ? o.w : Math.abs(h) * f.aspect;   // a reflection (negative h) flips vertically only
    this.aPos.set([x, y, z], i * 3);
    this.aSize.set([w, h, o.ax !== undefined ? o.ax : 0.5, o.ay !== undefined ? o.ay : 0], i * 4);
    if (o.flip) this.aUV.set([f.u1, f.v0, f.u0, f.v1], i * 4); else this.aUV.set([f.u0, f.v0, f.u1, f.v1], i * 4);
    this.aAnim.set([o.sway || 0, o.phase !== undefined ? o.phase : x * 1.37 + z, o.rot || 0, o.drift || 0], i * 4);
    this.aLook.set([o.fog || 0, o.bright !== undefined ? o.bright : 1, o.alpha !== undefined ? o.alpha : 1, o.mode || 0], i * 4);
    const lf = o.leaf !== undefined ? o.leaf : (f.leaf || 0);   // leaf: how much the foliage in this sprite stirs; negative = all of it is foliage (blossom, reeds)
    this.aFx.set([Math.abs(lf), lf < 0 || f.leafAll ? 1 : 0, o.root !== undefined ? o.root : (f.root || 0)], i * 3);   // root: share of the height over which the foot fades into the ground
    for (const a of this.at) a.needsUpdate = true;
  }
  move(i, x, y, z) { const p = this.aPos; p[i * 3] = x; p[i * 3 + 1] = y; if (z !== undefined) p[i * 3 + 2] = z; this.at[0].needsUpdate = true; }
  look(i, alpha, bright) { this.aLook[i * 4 + 2] = alpha; if (bright !== undefined) this.aLook[i * 4 + 1] = bright; this.at[4].needsUpdate = true; }
  rot(i, r) { this.aAnim[i * 4 + 2] = r; this.at[3].needsUpdate = true; }
  size(i, w, h) { this.aSize[i * 4] = w; this.aSize[i * 4 + 1] = h; this.at[1].needsUpdate = true; }
  frame(i, f, flip) { if (flip) this.aUV.set([f.u1, f.v0, f.u0, f.v1], i * 4); else this.aUV.set([f.u0, f.v0, f.u1, f.v1], i * 4); this.at[2].needsUpdate = true; }
  dispose() { this.geo.dispose(); this.mat.dispose(); }
}

// ------------------------------------------------------------------ ridges (hills, ground)
const RIDGE_VS = `
attribute float aTop; attribute float aSlope;
varying vec3 vP; varying float vTop; varying float vSlope;
void main(){ vP = position; vTop = aTop; vSlope = aSlope; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.); }`;
const RIDGE_FS = `
uniform vec3 uTopC, uBotC, uRimC, uFogC, uAmb, uDapC, uSunC;
uniform float uGradH, uRim, uRimW, uFog, uGrain, uMist, uMistH, uNS, uTime, uDapple, uCloud, uSpark, uBand;
uniform vec3 uPathC; uniform vec2 uPath;
uniform vec4 uLP[4]; uniform vec4 uLC[4]; uniform float uGk, uStripe, uAlt, uSlopeK, uEdge, uCrestAO;
uniform vec3 uAltC; varying float vSlope;
uniform sampler2D uGTex, uPTex; uniform float uGTexK, uGTexS, uGDark;
uniform sampler2D uNoise;
varying vec3 vP; varying float vTop; uniform float uPH;
uniform float uThawOn; uniform sampler2D uGTex2, uPTex2; uniform vec3 uTopS, uBotS; uniform vec2 uXB;
uniform float uFlX;   // (kyoto r14, opt-in o.floorX) a floor ridge on a slope: see the slope-exact floor below
uniform sampler2D uGTab; uniform vec3 uGTabR;   // (uFlX) the ridge's own ground line fn(x), tabled: x0, step, count
float gTab(float x){ float u = clamp((x - uGTabR.x) / uGTabR.y, 0., uGTabR.z - 1.001), i = floor(u); return mix(texture2D(uGTab, vec2((i + .5) / uGTabR.z, .5)).r, texture2D(uGTab, vec2((i + 1.5) / uGTabR.z, .5)).r, u - i); }
` + COOKIE + THAW_GLSL + `
void main(){
  float thM = 0.;   // Winterglass: summer ground inside the light (on a floor ridge, measured where the floor really lies: depth from the crest, x spread by perspective)
  if (uXB.y > uXB.x) { float wz = vP.z + (vTop - vP.y) * uGk, wx = uGk > 0. ? cameraPosition.x + (vP.x - cameraPosition.x) * (cameraPosition.z - wz) / (cameraPosition.z - vP.z) : vP.x; thM = smoothstep(uXB.x, uXB.y, wx + (texture2D(uNoise, vec2(wx, wz) * .21).r - .5) * (uXB.y - uXB.x) * .8); }   // o.xBlend: a second ground (uGTex2 ...) takes over along x (kyoto: earth path to stone)
  if (uThawOn > 0.) { float wz = vP.z + (vTop - vP.y) * uGk; thM = thawAt(vec3(uGk > 0. ? cameraPosition.x + (vP.x - cameraPosition.x) * (cameraPosition.z - wz) / (cameraPosition.z - vP.z) : vP.x, uGk > 0. ? vTop : vP.y, wz)); }
  float d = vTop - vP.y;
  // a floor ridge stands upright behind the walkers but paints the ground in front of them: find where on the real floor this pixel lies,
  // so the ground, the path and their light stay put under the feet as the camera moves (on the upright plane they slid like a sheet of glass)
  float fwz = vP.z + d * uGk, fwx = vP.x, fwy = vTop;
  if (uGk > 0.) {   // exact: the camera's ray through this pixel meets the floor (height vTop) at t of the way to the upright plane; it never reaches past the camera, so the near rows no longer smear when the camera pushes in
    float hc = cameraPosition.y - vTop, hp = cameraPosition.y - vP.y, t = hc > .02 && hp > .02 ? clamp(hc / hp, 0., 1.) : 1.;
    // uPH (set each frame by a chapter, e.g. the dog's): the floor is projected as one flat level under the camera, the same for every column. Seen from a dog's
    // eye a half-metre step is most of the camera's height: projected from each column's own crest, the paint stretched into long
    // smears on every ramp and stood in vertical streaks where the ground rose above the lens
    if (uPH > -90.) { hc = max(.05, cameraPosition.y - uPH); t = clamp(hc / max(hp, hc * .3), 0., 3.3); }
    // (uFlX, opt-in, kyoto r14) on a slope the floor under this pixel is not at the column's own crest height: the ray meets the ground
    // nearer the camera, where the ground is lower or higher. Taking the ground as a plane through the crest with the crest's own slope,
    // the floor (and its stones, path and light) stays put under the gate posts as the camera moves, instead of sliding up the hill
    if (uFlX > 0. && uPH < -90.) { float A = vSlope * (cameraPosition.x - vP.x), hcA = hc - A, hpA = hp - A; t = hcA > .02 && hpA > .02 ? clamp(hcA / hpA, 0., 1.) : 1.;
      // then exact on a curving ground (the foot and the top of a climb): a few Newton steps on the ground's own line, so the ray meets fn(x) itself
      if (hcA > .02 && hpA > .02) for (int k = 0; k < 4; k++) { float rx = vP.x - cameraPosition.x, gx = cameraPosition.x + t * rx, F = cameraPosition.y - t * hp - gTab(gx), dF = -hp - (gTab(gx + .25) - gTab(gx - .25)) * 2. * rx; t = clamp(t - F / dF, 0., 1.); } }
    fwz = cameraPosition.z + t * (vP.z - cameraPosition.z); fwx = cameraPosition.x + t * (vP.x - cameraPosition.x);
    // (uFlX) the depth below the crest, used by the path, the shading and the grit, measured on the real floor point (as a flat floor's
    // would be), so none of them flows with the camera either; and the earth-to-stone blend is laid along the real floor x
    // (measured from a fixed reference eye, 2.8 m up and 16 m out, not the live camera: a zoom or a rise of the camera never moves them over the stones)
    if (uFlX > 0.) { fwy = cameraPosition.y - t * hp; d = max(0., 2.8 * (fwz - vP.z) / max(.05, 16. - fwz)); if (uXB.y > uXB.x) thM = smoothstep(uXB.x, uXB.y, fwx + (texture2D(uNoise, vec2(fwx, fwz) * .21).r - .5) * (uXB.y - uXB.x) * .8); }
  }
  vec2 fp = uGk > 0. ? vec2(fwx, -fwz * 2.2) : vP.xy;
  vec4 n = texture2D(uNoise, fp * uNS);
  vec4 n2 = texture2D(uNoise, fp * uNS * 3.3 + .31);
  float g = smoothstep(0., uGradH, d + (n.r - .5) * uGradH * .7);
  vec3 col = mix(uTopC, uBotC, g);
  if (thM > 0.) col = mix(col, mix(uTopS, uBotS, g), thM);
  vec2 guv = vec2(fwx, uGk > 0. ? fwz : d * 1.6) * uGTexS;
  vec3 gsamp = vec3(0.);
  if (uGTexK > 0.) {   // two scales of the painted ground, traded by a slow noise, so the tile never repeats
    vec2 gq = guv * vec2(1.7, 1.);
    float gm = smoothstep(.36, .64, texture2D(uNoise, gq * .045 + .2).r);
    gsamp = mix(texture2D(uGTex, gq).rgb, texture2D(uGTex, gq * .47 + vec2(.37, .61)).rgb, gm);
    if (thM > 0.) gsamp = mix(gsamp, mix(texture2D(uGTex2, gq).rgb, texture2D(uGTex2, gq * .47 + vec2(.37, .61)).rgb, gm), thM);
    col = gsamp * mix(1., uGDark, g);
  }
  if (uAlt > 0.) { // broad painterly mottling: drifts of a second colour across the surface
    float mt = texture2D(uNoise, vec2(fwx * uNS * .33, d * uNS * 1.3 + .2)).r * .62 + texture2D(uNoise, vec2(fwx * uNS * 1.1 + .5, d * uNS * 3.6)).g * .38;
    col = mix(col, uAltC, uAlt * smoothstep(.44, .68, mt));
  }
  col *= 1. + clamp(-vSlope * uSlopeK, -.28, .34) * exp(-d / (uGradH * 1.5));
  col *= 1. + (n2.g - .5) * uGrain + (n.g - .5) * uGrain * .8;
  // brushy horizontal banding
  col *= 1. + uBand * (texture2D(uNoise, vec2(fwx * uNS * .25, d * uNS * 4.)).r - .5);
  col = mix(col, uRimC, uRim * exp(-d / uRimW) * (.6 + .8 * n2.r));
  if (uPath.y > 0.) {
    // a walked path: its width wanders, its edges are chewed by grass, the middle is worn pale, the margins stay damp
    float pw = texture2D(uNoise, vec2(fwx * .017, .77)).r - .5, pw2 = texture2D(uNoise, vec2(fwx * .061, .31)).g - .5;
    float pe = texture2D(uNoise, vec2(fwx * .23, d * 1.3)).g - .5, pf = texture2D(uNoise, vec2(fwx * .9, d * 4.1)).b - .5;
    float hw = uPath.y * (1.1 + pw * .9 + pw2 * .35);
    float sd = d - (uFlX > 0. ? 2.8 * -vP.z / 16. : uPath.x) + pw2 * uPath.y * .5, dd = abs(sd) + (pe * .5 + pf * .22) * uPath.y;
    float pm = smoothstep(hw, hw * .3, dd);
    vec3 pc = uGTexK > 0. ? mix(texture2D(uPTex, guv * vec2(2.1, 1.3)).rgb, texture2D(uPTex, guv * vec2(.93, .57) + .4).rgb, .5) * mix(1., uGDark, g) : uPathC * (.88 + .3 * n2.g);
    if (thM > 0. && uGTexK > 0.) pc = mix(pc, mix(texture2D(uPTex2, guv * vec2(2.1, 1.3)).rgb, texture2D(uPTex2, guv * vec2(.93, .57) + .4).rgb, .5) * mix(1., uGDark, g), thM);
    // worn ground, not a new material: the same soil, paler and packed, with the path's own paint mixed in, so it never reads as a glassy strip
    if (uGTexK > 0.) pc = mix(col * 1.12 + .015, pc, .74);
    float grit = texture2D(uNoise, vec2(fwx * 2.3, d * 9.)).r, grit2 = texture2D(uNoise, vec2(fwx * 6.1 + .3, d * 23.)).g;
    pc *= .9 + .14 * grit + .1 * smoothstep(.72, .8, grit2) - .1 * smoothstep(.2, .12, grit2);   // grit, a pale pebble, a dark pit
    float rw = hw * .11;   // two trodden lines where the feet go, a touch darker and smoother
    pc *= 1. - .09 * (exp(-pow((sd - hw * .34) / rw, 2.)) + exp(-pow((sd + hw * .3) / rw, 2.))) * (.6 + .4 * pw);
    pc *= mix(.86, 1.06, smoothstep(hw, 0., dd)) * (1. + pf * .1);
    col *= 1. - .14 * smoothstep(hw * 1.7, hw * 1.05, dd) * (1. - pm);   // the damp, trodden margin just outside it
    col = mix(col, pc, pm * .92);
  }
  if (uDapple > 0.) {
    float dT = uFlX > 0. ? 0. : uTime;   // (uFlX: the sun-dapple lies still on the stones, so the floor never seems to creep)
    float dp = texture2D(uNoise, vec2(fwx * .045 + dT * .003, d * .32 + sin(dT * .2 + fwx * .3) * .01)).r;
    dp = smoothstep(.5, .62, dp);
    col = mix(col, col * 1.2 + uDapC * .5, dp * uDapple);
  }
  if (uCloud > 0.) {
    float cs = texture2D(uNoise, vec2(fwx * .004 - uTime * .0035, .37)).r;
    col *= 1. - uCloud * smoothstep(.48, .62, cs);
  }
  if (uStripe > 0.) {
    float sx = fwx - d * 1.5;
    float sh = smoothstep(.5, .6, texture2D(uNoise, vec2(sx * .013, .21)).r * .65 + texture2D(uNoise, vec2(sx * .06, .63)).g * .35);
    col *= 1. - uStripe * sh * smoothstep(0., .25, d);
  }
  vec3 wp = vec3(fwx, uGk > 0. ? fwy : vP.y, fwz), pl = vec3(0.);   // (fwy: the crest height, or with uFlX the real floor height there)
  for (int i = 0; i < 4; i++) { vec3 dd = uLP[i].xyz - wp; float q = 1. + (dd.x * dd.x * 1.6 + dd.y * dd.y + dd.z * dd.z) * uLP[i].w; pl += uLC[i].rgb * uLC[i].a / (q * q); }
  pl /= 1. + dot(pl, vec3(.3333)) * .9;   // soft knee: snow and sand beside a fire stay painted, never white
  float ck = cookie(wp);
  col = col * uAmb * mix(1., .74 + .5 * ck, uCook.x) + col * (uSunC * .22 + uCookC) * (ck * uCook.x) + col * pl;
  if (uSpark > 0.) {
    float sp = texture2D(uNoise, fp * 2.7).b;
    float tw = texture2D(uNoise, fp * .9 + uTime * .02).g;
    col += uSunC * uSpark * (1. - thM) * smoothstep(.83, .9, sp) * smoothstep(.5, .7, tw);
  }
  col *= mix(1. - uCrestAO, 1., smoothstep(0., .7, d));   // shade under whatever grows along the crest
  if (uThawOn > 0.) { float te = thM * (1. - thM) * 4.; col += vec3(1., .8, .52) * te * te * .1 + vec3(.85, .95, 1.) * te * smoothstep(.74, .95, thN(vP.xy * 9. + vec2(0., uTime * .15))) * .5 * (1. - thM); }   // the edge: warm on the summer side, frost glittering on the winter side
  float fog = uFog + (1. - uFog) * uMist * smoothstep(0., uMistH, d);
  col = mix(col, uFogC, fog);
  float ea = uEdge > 0. ? smoothstep(0., uEdge, d - n2.g * uEdge * 1.4 - (n.r - .5) * uEdge) : 1.;   // a ragged brushed crest, never a ruled line
  gl_FragColor = vec4(col * ea, ea);
}`;

export class Ridge {
  // o: {z, x0, x1, step, fn(x)->y, bottom, top, bot, gradH, rim, rimC, rimW, fog, grain, mist, mistH, ns, dapple, dapC, cloud, spark, band}
  constructor(o) {
    const n = Math.ceil((o.x1 - o.x0) / o.step) + 1;
    const pos = new Float32Array(n * 2 * 3), top = new Float32Array(n * 2), slp = new Float32Array(n * 2), idx = [];
    for (let i = 0; i < n; i++) {
      const x = o.x0 + i * o.step, y = o.fn(x);
      pos.set([x, y, o.z, x, o.bottom, o.z], i * 6); top[i * 2] = y; top[i * 2 + 1] = y;
      const e = o.step * 2, sl = (o.fn(x + e) - o.fn(x - e)) / (2 * e); slp[i * 2] = sl; slp[i * 2 + 1] = sl;
      if (i < n - 1) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('aTop', new THREE.BufferAttribute(top, 1));
    g.setAttribute('aSlope', new THREE.BufferAttribute(slp, 1));
    g.setIndex(idx);
    const v = (c) => new THREE.Vector3(c[0], c[1], c[2]);
    this.u = {
      uTopC: { value: v(o.top) }, uBotC: { value: v(o.bot || o.top) }, uRimC: { value: v(o.rimC || o.top) }, uDapC: { value: v(o.dapC || [1, 0.9, 0.6]) },
      uGradH: { value: o.gradH || 4 }, uRim: { value: o.rim || 0 }, uRimW: { value: o.rimW || 0.3 }, uFog: { value: o.fog || 0 },
      uGrain: { value: o.grain !== undefined ? o.grain : 0.16 }, uMist: { value: o.mist || 0 }, uMistH: { value: o.mistH || 8 },
      uNS: { value: o.ns || 0.05 }, uPathC: { value: v(o.pathC || o.top) }, uPath: { value: new THREE.Vector2(0.5, o.path || 0) }, uDapple: { value: o.dapple || 0 }, uCloud: { value: o.cloud || 0 }, uSpark: { value: o.spark || 0 }, uBand: { value: o.band || 0 },
      uTime: U.uTime, uFogC: U.uFogC, uAmb: U.uAmb, uNoise: U.uNoise, uSunC: U.uSunC, uCook: U.uCook, uCookC: U.uCookC, uLP: U.uLP, uLC: U.uLC, uGk: { value: 0 }, uStripe: { value: o.stripe || 0 }, uGTex: { value: o.gtex || null }, uPTex: { value: o.ptex || o.gtex || null }, uGTexK: { value: o.gtex ? 1 : 0 }, uGTexS: { value: o.gtexS || 0.3 }, uGDark: { value: o.gdark !== undefined ? o.gdark : 0.5 }, uAlt: { value: o.alt || 0 }, uAltC: { value: v(o.altC || o.top) }, uSlopeK: { value: o.slopeK !== undefined ? o.slopeK : 0.5 },
      uPH: { value: -99 }, uFlX: { value: o.floorX || 0 }, uGTab: { value: null }, uGTabR: { value: new THREE.Vector3(0, 1, 2) }, uXB: { value: new THREE.Vector2(...(o.xBlend || [0, 0])) },   // set each frame by a chapter that projects its floor flat under the camera (see RIDGE_FS)
      uEdge: { value: o.edge !== undefined ? o.edge : Math.min(0.4, 0.1 + Math.max(0, -o.z) * 0.004) }, uCrestAO: { value: o.crestAO || 0 },
      // thaw (Winterglass): o.gtex2 / o.ptex2 / o.topS, o.botS are the summer ground, shown inside the lights in U.uThaw
      uThawOn: { value: o.gtex2 || o.topS ? 1 : 0 }, uGTex2: { value: o.gtex2 || o.gtex || null }, uPTex2: { value: o.ptex2 || o.gtex2 || o.ptex || o.gtex || null }, uTopS: { value: v(o.topS || o.top) }, uBotS: { value: v(o.botS || o.bot || o.top) }, uThaw: U.uThaw, uThawP: U.uThawP,
    };
    if (o.floorX) {   // (r14) the ground line tabled for the slope-exact floor: 0.25 m steps over the ridge's span (a float texture, read with its own lerp)
      const st = 0.25, nn = Math.min(16384, Math.ceil((o.x1 - o.x0) / st) + 2), tab = new Float32Array(nn); for (let i = 0; i < nn; i++) tab[i] = o.fn(o.x0 + i * st);
      const tx = new THREE.DataTexture(tab, nn, 1, THREE.RedFormat, THREE.FloatType); tx.minFilter = tx.magFilter = THREE.NearestFilter; tx.needsUpdate = true; this.gtab = tx;
      this.u.uGTab.value = tx; this.u.uGTabR.value.set(o.x0, st, nn); }
    this.mat = new THREE.ShaderMaterial({ vertexShader: RIDGE_VS, fragmentShader: RIDGE_FS, uniforms: this.u, ...PREMULT });
    this.mesh = new THREE.Mesh(g, this.mat); this.mesh.frustumCulled = false; this.geo = g;
  }
  dispose() { this.geo.dispose(); this.mat.dispose(); if (this.gtab) this.gtab.dispose(); }
}

// ------------------------------------------------------------------ grass blades
const GRASS_VS = `
attribute vec3 aPos; attribute vec4 aDim; attribute vec3 aCol;
uniform float uTime, uWind; uniform vec3 uActA, uActB;
varying vec3 vCol; varying float vT; varying vec3 vWp;
float push(vec3 a){ float dx = aPos.x - a.x; float nz = 1. - smoothstep(.5, 1.6, abs(aPos.z - a.y)); return sign(dx) * exp(-dx*dx*3.2) * nz * a.z; }
void main(){
  float t = position.y;
  float w = aDim.y * (1. - t*t*.92);
  float gust = .5 + .5*sin(aPos.x*.07 - uTime*.55) * sin(aPos.x*.023 + uTime*.21);
  float wind = (sin(uTime*1.7 - aPos.x*.45 + aDim.w) * .55 + sin(uTime*3.3 - aPos.x*1.3 + aDim.w*2.1) * .2 + gust * .9) * uWind * .32;
  float bend = aDim.z + wind + push(uActA) * 1.1 + push(uActB) * .8;
  vec3 p = aPos + vec3(position.x * w + bend * t * t * aDim.x, t * aDim.x * (1. - .28 * min(bend*bend, 1.6) * t), 0.);
  vCol = aCol; vT = t; vWp = p;
  gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.);
}`;
const GRASS_FS = `
uniform vec3 uBase, uFogC, uAmb, uSunC; uniform float uFog, uRimK;
uniform vec4 uLP[4]; uniform vec4 uLC[4];
varying vec3 vCol; varying float vT; varying vec3 vWp;
void main(){
  vec3 alb = mix(uBase, vCol, smoothstep(0., .85, vT));
  vec3 pl = vec3(0.);
  for (int i = 0; i < 4; i++) { vec3 dd = uLP[i].xyz - vWp; float q = 1. + dot(dd, dd) * uLP[i].w; pl += uLC[i].rgb * uLC[i].a / (q * q); }
  vec3 c = alb * uAmb + alb * pl + uSunC * uRimK * .16 * smoothstep(.55, 1., vT);
  gl_FragColor = vec4(mix(c, uFogC, uFog), 1.);
}`;
export class Grass {
  // blades: array of [x, y, z, h, w, lean, phase, r, g, b]
  constructor(blades, base, fog = 0) {
    const n = blades.length;
    const g = new THREE.InstancedBufferGeometry();
    const S = 4, pos = [], idx = [];
    for (let i = 0; i <= S; i++) { const t = i / S; pos.push(-0.5, t, 0, 0.5, t, 0); if (i < S) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } }
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3)); g.setIndex(idx);
    const aPos = new Float32Array(n * 3), aDim = new Float32Array(n * 4), aCol = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { const b = blades[i]; aPos.set([b[0], b[1], b[2]], i * 3); aDim.set([b[3], b[4], b[5], b[6]], i * 4); aCol.set([b[7], b[8], b[9]], i * 3); }
    g.setAttribute('aPos', new THREE.InstancedBufferAttribute(aPos, 3));
    g.setAttribute('aDim', new THREE.InstancedBufferAttribute(aDim, 4));
    g.setAttribute('aCol', new THREE.InstancedBufferAttribute(aCol, 3));
    g.instanceCount = n;
    this.mat = new THREE.ShaderMaterial({ vertexShader: GRASS_VS, fragmentShader: GRASS_FS, depthTest: false, depthWrite: false, transparent: true, blending: THREE.NoBlending, side: THREE.DoubleSide,
      uniforms: { uBase: { value: new THREE.Vector3(...base) }, uFog: { value: fog }, uTime: U.uTime, uWind: U.uWind, uActA: U.uActA, uActB: U.uActB, uFogC: U.uFogC, uAmb: U.uAmb, uSunC: U.uSunC, uRimK: U.uRimK, uLP: U.uLP, uLC: U.uLC } });
    this.mesh = new THREE.Mesh(g, this.mat); this.mesh.frustumCulled = false; this.geo = g;
  }
  dispose() { this.geo.dispose(); this.mat.dispose(); }
}

// ------------------------------------------------------------------ particles (stateless, wrap around the camera)
const PART_VS = `
attribute vec4 aSeed; attribute vec4 aR;
uniform float uTime, uKind, uTw, uTwAmt, uFrN; uniform vec3 uBox, uOrigin, uWob; uniform vec2 uVel, uSize; uniform vec4 uFr[4]; uniform vec4 uFa;
varying vec2 vQ; varying vec4 vR; varying float vTw; varying float vH; varying vec2 vT;
uniform float uThawSel; varying float vTh;
` + THAW_GLSL + `
void main(){
  vec3 b = aSeed.xyz * uBox;
  float t = uTime, sp = .6 + .8*aR.x;
  b.x += uVel.x*t*sp + sin(t*uWob.z*(.5+aR.y) + aR.z*6.283) * uWob.x;
  b.y += uVel.y*t*sp + cos(t*uWob.z*(.5+aR.z)*.8 + aR.w*6.283) * uWob.y;
  float ox = uOrigin.x - uBox.x*.5;
  vec3 w = vec3(ox + mod(b.x - ox, uBox.x), uOrigin.y + mod(b.y, uBox.y), uOrigin.z + b.z);
  float s = mix(uSize.x, uSize.y, aR.w);
  vec2 q = position.xy;
  vec2 l = q * s;
  if (uKind > 1.5 && uKind < 2.5) { // leaf / petal: tumble
    float a = t*(1.2 + aR.x*2.) + aR.y*6.283; float fl = cos(t*(2. + aR.z*3.) + aR.w*6.);
    l = vec2(l.x*fl, l.y*.55); l = vec2(l.x*cos(a) - l.y*sin(a), l.x*sin(a) + l.y*cos(a));
  }
  if (uKind > 3.5 && uKind < 5.5) { // birds, butterflies: face travel direction a little
    l.x *= 1.6;
  }
  vT = vec2(0.);
  if (uKind > 5.5) { // painted bits: a leaf that tumbles (6) or wings that beat (7)
    float bp = fract(t * (.22 + aR.w * .12) + aR.z), flapOn = smoothstep(.0, .08, bp) * (1. - smoothstep(.42, .5, bp));   // birds flap in bursts, then glide on held wings
    if (uKind > 7.5) w.y += (bp < .5 ? sin(bp / .5 * 3.1416) * .35 : -(bp - .5) / .5 * .25) * s * 2.;   // climbing on the beats, sinking a little in the glide
    float fi = uKind > 7.5 ? (flapOn > .5 ? (fract(t * (2.2 + aR.x * 1.6) + aR.y) < .5 ? 0. : 1.) : 0.) : floor(aR.z * uFrN * .999); vec4 fr = fi < .5 ? uFr[0] : fi < 1.5 ? uFr[1] : fi < 2.5 ? uFr[2] : uFr[3];
    float asp = fi < .5 ? uFa.x : fi < 1.5 ? uFa.y : fi < 2.5 ? uFa.z : uFa.w;
    vT = vec2(mix(fr.x, fr.z, uVel.x < 0. && uKind > 7.5 ? .5 - q.x : q.x + .5), mix(fr.y, fr.w, q.y + .5));
    l = vec2(q.x * asp, q.y) * s;
    if (uKind < 6.5) { float a = t*(.8 + aR.x*1.6) + aR.y*6.283; float fl = cos(t*(1.6 + aR.z*2.4) + aR.w*6.); l.x *= fl; l = vec2(l.x*cos(a) - l.y*sin(a), l.x*sin(a) + l.y*cos(a)); }
    else if (uKind > 7.5) { l.y += sin(t * (2.2 + aR.x * 1.6) * 6.283 + aR.y * 6.283) * s * .08 * flapOn; }   // painted bird: swaps wings-up and wings-down paintings, bobbing with each beat
    else { float fl = .1 + .9*abs(sin(t*(8. + aR.x*5.) + aR.y*30.)); l.x *= fl; float a = sin(t*uWob.z*(.5 + aR.y) + aR.z*6.283) * .6 - .3; l = vec2(l.x*cos(a) - l.y*sin(a), l.x*sin(a) + l.y*cos(a)); }
  }
  vTh = uThawSel > .5 ? thawAt(w) : uThawSel < -.5 ? 1. - thawAt(w) : 1.;   // thaw: 1 = only inside the summer lights, -1 = only outside them
  w.xy += l;
  vQ = q*2.; vR = aR; vH = mod(b.y, uBox.y) / uBox.y;
  vTw = mix(1., pow(.5 + .5*sin(t*uTw*(.5+aR.y) + aR.x*40.), 3.), uTwAmt);
  gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.);
}`;
const PART_FS = `
uniform float uKind, uAlpha, uTime; uniform vec3 uCol, uCol2, uFogC, uAmb; uniform float uLit, uRise; uniform sampler2D uTex;
varying vec2 vQ; varying vec4 vR; varying float vTw; varying float vH; varying vec2 vT;
varying float vTh;
void main(){
  float r = length(vQ);
  vec3 col = mix(uCol, uCol2, vR.z);
  col = mix(col, col*uAmb, uLit);
  vec4 o;
  if (uKind < .5) { float a = exp(-r*r*5.) + .5*exp(-r*r*40.); o = vec4(col*a, 0.); }
  else if (uKind < 1.5) { float a = smoothstep(1., .25, r); o = vec4(col*a, a); }
  else if (uKind < 2.5) { float a = smoothstep(1., .8, r); o = vec4(col*a, a); }
  else if (uKind > 5.5) { vec4 t = texture2D(uTex, vT); o = vec4(t.rgb * mix(vec3(1.), uAmb, uLit) * uCol, t.a); }
  else if (uKind < 4.5) { // bird: flapping V
    float fl = sin(uTime*(7. + vR.x*4.) + vR.y*30.);
    float y = vQ.y - abs(vQ.x)*(.15 + .75*fl) + .1;
    float a = smoothstep(.16, .06, abs(y)) * smoothstep(1., .8, abs(vQ.x));
    a = max(a, smoothstep(.2, .1, length(vQ*vec2(1.,1.6))));
    o = vec4(col*a, a);
  } else { // butterfly: two wings opening and closing
    float fl = .15 + .85*abs(sin(uTime*(9. + vR.x*5.) + vR.y*30.));
    vec2 p = vec2(abs(vQ.x)/fl, vQ.y);
    float a = smoothstep(.62, .5, length(p - vec2(.5,.15))) + smoothstep(.42, .32, length(p - vec2(.4,-.38)));
    a = clamp(a, 0., 1.);
    vec3 c2 = mix(col, col*.45, smoothstep(.3, .6, length(p - vec2(.45,.1))));
    o = vec4(c2*a, a);
  }
  gl_FragColor = o * uAlpha * vTw * mix(1., (1. - vH) * smoothstep(0., .12, vH), uRise) * vTh;
}`;
export class Particles {
  // o: {n, kind, box:[w,h,d], y0, z0, vel:[x,y], wob:[ax,ay,f], size:[a,b], col, col2, alpha, tw, twAmt, lit}
  constructor(o) {
    const n = o.n, g = new THREE.InstancedBufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-0.5, -0.5, 0, 0.5, -0.5, 0, 0.5, 0.5, 0, -0.5, 0.5, 0]), 3));
    g.setIndex([0, 1, 2, 0, 2, 3]);
    const a = new Float32Array(n * 4), b = new Float32Array(n * 4);
    let s = (o.seed || 7) >>> 0; const R = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
    for (let i = 0; i < n * 4; i++) { a[i] = R(); b[i] = R(); }
    g.setAttribute('aSeed', new THREE.InstancedBufferAttribute(a, 4)); g.setAttribute('aR', new THREE.InstancedBufferAttribute(b, 4));
    g.instanceCount = n;
    this.u = {
      uKind: { value: o.kind || 0 }, uBox: { value: new THREE.Vector3(...o.box) }, uOrigin: { value: new THREE.Vector3(0, o.y0 || 0, o.z0 || 0) },
      uVel: { value: new THREE.Vector2(...(o.vel || [0, 0])) }, uWob: { value: new THREE.Vector3(...(o.wob || [0, 0, 1])) }, uSize: { value: new THREE.Vector2(...o.size) },
      uCol: { value: new THREE.Vector3(...o.col) }, uCol2: { value: new THREE.Vector3(...(o.col2 || o.col)) }, uAlpha: { value: o.alpha !== undefined ? o.alpha : 1 },
      uTex: { value: o.tex || null }, uFrN: { value: (o.frames || []).length || 1 }, uFr: { value: [0, 1, 2, 3].map((i) => { const f = (o.frames || [])[i] || (o.frames || [])[0]; return f ? new THREE.Vector4(f.u0, f.v0, f.u1, f.v1) : new THREE.Vector4(); }) }, uFa: { value: new THREE.Vector4(...[0, 1, 2, 3].map((i) => { const f = (o.frames || [])[i] || (o.frames || [])[0]; return f ? f.aspect : 1; })) },
      uTw: { value: o.tw || 1 }, uTwAmt: { value: o.twAmt || 0 }, uLit: { value: o.lit || 0 }, uRise: { value: o.rise || 0 }, uTime: U.uTime, uFogC: U.uFogC, uAmb: U.uAmb, uThawSel: { value: o.thaw || 0 }, uThaw: U.uThaw, uThawP: U.uThawP,
    };
    this.mat = new THREE.ShaderMaterial({ vertexShader: PART_VS, fragmentShader: PART_FS, uniforms: this.u, ...PREMULT, side: THREE.DoubleSide });
    this.mesh = new THREE.Mesh(g, this.mat); this.mesh.frustumCulled = false; this.geo = g;
  }
  dispose() { this.geo.dispose(); this.mat.dispose(); }
}

// ------------------------------------------------------------------ fire
const FIRE_FS = NOISE + `
uniform float uTime, uPow; varying vec2 vUv;
// one tongue of flame: a teardrop that leans, flickers and frays on its own beat
float tongue(vec2 p, float off, float hgt, float wid, float ph){
  float t = uTime;
  float lean = (fbm(vec2(p.y * 1.4 - t * 1.7 + ph, ph * 3.1)) - .5) * .95 * p.y;
  float x = p.x - off + lean;
  float n = fbm(vec2(x * 3.1 + ph, p.y * 2.4 - t * (2.5 + ph * .3)));
  float h = hgt * (.78 + .22 * sin(t * (7. + ph * 2.) + ph * 5.)) * (.75 + .25 * uPow);
  float prof = wid * sqrt(max(0., 1. - p.y / h)) * smoothstep(-.03, .16, p.y);
  return (prof - abs(x)) / wid + (n - .5) * .7 * p.y;
}
void main(){
  vec2 p = vec2((vUv.x - .5) * 2., vUv.y);
  float sh = max(tongue(p, 0., .92, .46, 0.), max(tongue(p, -.26, .58, .32, 1.7), tongue(p, .24, .66, .3, 3.9)));
  // painted bands: deep red skirt, orange body, yellow heart, pale core
  float b1 = smoothstep(.0, .06, sh), b2 = smoothstep(.2, .26, sh), b3 = smoothstep(.42, .48, sh), b4 = smoothstep(.66, .72, sh);
  vec3 col = mix(vec3(.8, .16, .04), vec3(1., .46, .07), b2);
  col = mix(col, vec3(1., .8, .26), b3); col = mix(col, vec3(1., .97, .82), b4);
  float t = uTime;
  float sp = smoothstep(.84, .9, vnoise(vec2(p.x * 9. + 3., p.y * 7. - t * 5.5))) * smoothstep(.3, .7, p.y) * smoothstep(1., .78, p.y) * smoothstep(.8, .15, abs(p.x));
  float a = max(b1, sp * .9);
  col = mix(col, vec3(1., .78, .36), sp * (1. - b1));
  gl_FragColor = vec4(col * a, a * .92) * uPow;
}`;
// painted fire: three tongues taken from a strip of five painted flames, each one flowing up through noise,
// trading shape with the next painting and breathing in height on its own beat
const PFIRE_FS = `
uniform sampler2D uFl, uNoise; uniform float uTime, uPow, uSeed, uEdgeK; varying vec2 vUv;
vec4 flame(vec2 uv, float seed, float rate){
  if (uv.x < 0. || uv.x > 1. || uv.y < 0.) return vec4(0.);
  float t = uTime + seed * 7.13;
  vec2 n = texture2D(uNoise, vec2(uv.x * .9 + seed, uv.y * .7 - t * .55)).rg - .5;
  vec2 n2 = texture2D(uNoise, vec2(uv.x * 2.3 - seed, uv.y * 1.6 - t * 1.1)).gr - .5;
  float k = smoothstep(.05, .9, uv.y);
  uv.x += (n.x * .16 + n2.x * .06) * k + sin(t * 1.7 + uv.y * 3.) * .025 * k;
  uv.y += (n.y * .05 + n2.y * .03) * k;
  uv.y /= .86 + .14 * (.5 + .5 * sin(t * 6.1) * sin(t * 2.3 + 1.));
  if (uv.y > 1.) return vec4(0.);
  float ph = t * rate, i0 = mod(floor(ph), 5.), i1 = mod(i0 + 1., 5.), f = smoothstep(.15, .85, fract(ph));
  vec4 a = texture2D(uFl, vec2((clamp(uv.x, .01, .99) + i0) / 5., uv.y));
  vec4 b = texture2D(uFl, vec2((clamp(uv.x, .01, .99) + i1) / 5., uv.y));
  a.rgb *= a.a; b.rgb *= b.a;   // premultiply each frame before the cross-fade: a transparent frame's hidden dark colour must not bleed in (dark, black-edged tongues)
  // fade out at the painting's own side edges: clamped there, any paint in the cell's edge column (or the neighbour's, through the
  // mipmaps) was smeared up the whole tongue as a thin vertical red hairline beside the flames (r10, seen once the low fire rings stopped hiding the foot)
  return mix(a, b, f) * smoothstep(.0, .07, uv.x) * smoothstep(1., .93, uv.x) * mix(1., smoothstep(1., .9, uv.y) * smoothstep(.0, .05, uv.x) * smoothstep(1., .9, uv.x), uEdgeK);
}
void main(){
  vec2 p = vUv;
  vec4 col = vec4(0.);
  vec4 l = flame(vec2((p.x - .02) / .5, p.y / .62), uSeed + 1.7, 1.9);
  vec4 r = flame(vec2((p.x - .5) / .48, p.y / .7), uSeed + 3.1, 2.3);
  vec4 c = flame(vec2((p.x - .2) / .6, p.y / .98), uSeed, 1.6);
  col = l; col = r + col * (1. - r.a); col = c + col * (1. - c.a);
  col.rgb *= 1.05 + .1 * sin(uTime * 13. + uSeed) * sin(uTime * 5.3);
  col *= mix(1., smoothstep(1., .9, p.y) * smoothstep(1., .94, p.x) * smoothstep(0., .06, p.x), uEdgeK);   // uEdgeK (a chapter's choice, 0 = as before): fade at the quad's top and sides, so a tongue cut by its edge leaves no faint line
  gl_FragColor = col * uPow;
}`;
export class Fire {
  constructor(x, y, z, w = 1.3, h = 1.9) {
    const painted = !!U.uFlame.value;
    const W2 = painted ? w * 1.15 : w, H2 = painted ? h * 1.05 : h;
    const g = new THREE.PlaneGeometry(W2, H2); g.translate(x, y + H2 / 2 - (painted ? 0.05 : 0), z);
    this.u = { uTime: U.uTime, uPow: { value: 1 }, uFl: U.uFlame, uNoise: U.uNoise, uSeed: { value: (x * 0.37) % 5 }, uEdgeK: { value: 0 } };
    this.mat = new THREE.ShaderMaterial({ vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * viewMatrix * vec4(position,1.); }`, fragmentShader: painted ? PFIRE_FS : FIRE_FS, uniforms: this.u, ...PREMULT });
    this.mesh = new THREE.Mesh(g, this.mat); this.mesh.frustumCulled = false; this.geo = g;
  }
  dispose() { this.geo.dispose(); this.mat.dispose(); }
}

// ------------------------------------------------------------------ water (reflects everything drawn before it)
const WATER_FS = NOISE + `
uniform sampler2D uBack; uniform vec2 uRes, uSunScr; uniform vec3 uDeep, uSunC, uFogC, uSkyC; uniform float uTime, uLineY, uGlint, uCalm, uIce, uStretch, uOff; uniform vec2 uXr; uniform vec2 uShore;
varying vec3 vW;
void main(){
  vec2 suv = gl_FragCoord.xy / uRes;
  float dy = max(uLineY - suv.y, 0.);
  float dn = clamp(dy / max(uLineY, .001), 0., 1.);
  float t = uTime * (1. - uIce);
  float n1 = vnoise(vec2(vW.x*.35 + t*.2, vW.z*.8 - t*.3));
  float n2 = vnoise(vec2(vW.x*.9 - t*.25, vW.z*1.9 + t*.5));
  float amp = (.25 + dn*1.1) * uCalm;
  vec2 ruv = vec2(suv.x + (n1 - .5)*.022*amp + (n2 - .5)*.008*amp, uLineY + uOff + dy*uStretch + (n1 - .5)*.03*amp + (n2 - .5)*.014*amp);
  ruv.y = min(ruv.y, .999);
  vec3 refl = texture2D(uBack, ruv).rgb;
  if (uShore.x > 0.) refl = mix(refl, uDeep * 1.3, smoothstep(.93, 1.0, uLineY + uOff + dy * uStretch));   // (with uShore on) where the mirror runs out of picture at the frame top, fade to deep water instead of repeating its top row as streaks
  vec3 col = mix(refl, uDeep, .16 + .34*dn);
  col = mix(col, uSkyC, .1*(1. - dn));
  // long horizontal brush glints
  float gl = smoothstep(.72, .9, vnoise(vec2(vW.x*.6 + t*.25, vW.z*3.2 + t*.6)));
  float gl2 = smoothstep(.8, .94, vnoise(vec2(vW.x*.35 - t*.15, vW.z*6.5 - t*.4)));
  float path = exp(-pow((suv.x - uSunScr.x) / (.035 + dn*.16), 2.));
  col += uSunC * (gl*.5 + gl2*.3) * (path*1.4 + .04) * uGlint;
  col += uSunC * path * .18 * uGlint * (1. - dn*.5);
  // ice: frosted streaks and cracks
  if (uIce > 0.) {
    vec3 frost = vec3(.8, .89, 1.) * (length(uFogC) * .62 + .12);
    float fr = fbm(vec2(vW.x * .22, vW.z * .5));
    col = mix(col, frost, uIce * (.45 + .3 * fr));                       // frosted over: only a ghost of the mountains shows
    float drift = smoothstep(.5, .68, fbm(vec2(vW.x * .09 + 3., vW.z * .2)) + .12 * fbm(vec2(vW.x * .7, vW.z * 1.6)));
    col = mix(col, frost * 1.22, drift * uIce * .9);                      // wind-packed snow lying on the ice
    float cr = smoothstep(.018, .0, abs(fbm(vec2(vW.x * .3 + 4., vW.z * .75)) - .5)) * (1. - drift);
    col = mix(col, frost * .62, cr * uIce * .5);                          // dark hairline cracks
  }
  col = mix(col, uFogC, .5*smoothstep(.06, 0., dn));
  float xa = smoothstep(uXr.x, uXr.x + 9., vW.x + (vnoise(vec2(vW.z * .4, 3.)) - .5) * 5.) * smoothstep(uXr.y, uXr.y - 9., vW.x + (vnoise(vec2(vW.z * .4, 7.)) - .5) * 5.);   // the ends of a pond melt into the banks
  if (uShore.x > 0.) xa *= smoothstep(uShore.y, uShore.y + uShore.x * (.3 + .7 * vnoise(vec2(vW.x * .42, 1.7)) + .3 * vnoise(vec2(vW.x * 1.7, 4.1))), vW.z);   // uShore (a chapter's option, x 0 = off): the far edge of a pool wanders in depth, so its shore is never a ruled line
  gl_FragColor = vec4(col, xa);
}`;
// bioluminescent plankton (water option `bio`): a small pool of recent disturbances, each a soft streak or an opening ring
// in world xz with an age; they bloom quickly and fade over a few seconds, speckled like living grains of light.
// uBioP[i] = (x, z, age, life: > 0 streak or blob, < 0 ring); uBioQ[i] = streak: (half-length x, z, size, strength) | ring: (speed, width, start radius, strength)
export const BIO_N = 64;
const WATER_BIO_FS = WATER_FS.replace('  vec3 refl = texture2D(uBack, ruv).rgb;', `  vec3 refl = texture2D(uBack, ruv).rgb;
  { float rl = max(refl.r, max(refl.g, refl.b)); refl = mix(refl, mix(uDeep, uSkyC, .5) * 1.6, smoothstep(.4, .85, rl)); }   // a bright disc in the sky (the moon) is not mirrored whole: the glitter path stands for it (only darkened, it lay on the sea as a tan disc; it takes the night water's own blue)`).replace('uniform vec2 uXr;', `uniform vec2 uXr; uniform vec4 uBioP[${BIO_N}]; uniform vec4 uBioQ[${BIO_N}]; uniform vec3 uBioC; uniform float uBioK, uBioAmb;`).replace('  gl_FragColor = vec4(col, xa);', `
  {
    vec2 wp = vW.xz; float g = 0.;
    for (int i = 0; i < ${BIO_N}; i++) {
      vec4 P = uBioP[i]; float life = abs(P.w);
      if (P.w == 0. || P.z >= life) continue;
      vec4 Q = uBioQ[i]; vec2 d = (wp - P.xy) * vec2(1., .5); float a = P.z / life;   // depth is squashed on screen: spread it so a splash reads round
      float env = smoothstep(0., .16, P.z) * (1. - a) * (1. - a) * Q.w, k;
      if (P.w < 0.) { float R = Q.z + P.z * Q.x, w = Q.y * (1. + P.z * .5), r = length(d);
        k = exp(-pow((r - R) / w, 2.)) + .3 * exp(-r * r / (R * R + .02)) * (1. - a); }
      else { float L = length(Q.xy), s = Q.z * (1. + P.z * .45); vec2 dd = d;
        if (L > .001) { vec2 u = Q.xy / L; dd = vec2(max(abs(dot(d, u)) - L, 0.), dot(d, vec2(-u.y, u.x))); }
        k = exp(-dot(dd, dd) / (s * s)); }
      g += k * env;
    }
    float spk = .12 + 1.25 * smoothstep(.38, .86, vnoise(wp * vec2(3.1, 6.) + vec2(t * .12, -t * .09))) * (.55 + .45 * vnoise(wp * vec2(9., 15.) - t * .2));
    float dots = smoothstep(.6, .92, vnoise(wp * vec2(16., 27.) + vec2(t * .5, t * .3)));
    float bg = g * (spk + dots * 1.6) * 1.3; bg = bg / (1. + bg * .35);
    float amb = uBioAmb * smoothstep(.8, .97, vnoise(wp * vec2(2.2, 4.4) + vec2(t * .04, t * .07))) * dots * smoothstep(.02, .3, dn);
    col += uBioC * (bg + amb) * uBioK + vec3(.6, 1., .95) * bg * bg * .05 * uBioK;
  }
  gl_FragColor = vec4(col, xa);`);
// thawing ice (water option `thaw`): inside the lights in U.uThaw the frozen surface is open water again, with a bright slushy rim
// The ice opens as a round hole about the light, measured flat in xz with depth weighted up (the sprite mask, ragged in
// xy only, reached the lake's whole depth and drew a straight-sided slab); the reflection lookup eases toward the frame top
// instead of clamping to its last row (that drew vertical 'barcode' stripes in the near water).
const WATER_THAW_FS = WATER_FS.replace('uCalm, uIce, uStretch', 'uCalm, uIce0, uStretch').replace('  ruv.y = min(ruv.y, .999);', `  { float b = uLineY + uOff, sp = max(.985 - b, .01); ruv.y = b + sp * (1. - exp(-max(ruv.y - b, 0.) / sp)); }`).replace('varying vec3 vW;\nvoid main(){', THAW_GLSL + `
float thawW(vec3 w){
  float m = 0.;
  for (int i = 0; i < 2; i++) {
    vec4 L = uThaw[i]; if (L.w <= 0.) continue;
    vec2 d = w.xz - L.xz;
    float n = thN(w.xz * vec2(.55, 1.1) + vec2(uThawP.w * .05, uThawP.w * .03)) * .62 + thN(w.xz * vec2(1.7, 3.2) + vec2(-uThawP.w * .04, 3.1)) * .38;
    float R = L.w * .92 * (.78 + .44 * n);
    m = max(m, smoothstep(R, R * (1. - uThawP.z), length(vec2(d.x, d.y * 1.1))));
  }
  return m;
}
varying vec3 vW;
void main(){
  float thW = thawW(vW), uIce = uIce0 * (1. - thW);`).replace('  gl_FragColor = vec4(col, xa);', `  float thE = thW * (1. - thW) * 4.;
  col = mix(col, vec3(.88, .95, 1.) * (length(uFogC) * .6 + .2), thE * thE * .5 * (.6 + .4 * thN(vW.xz * vec2(1.4, 3.) + uTime * .1)));
  gl_FragColor = vec4(col, xa);`);
export class Water {
  // o: {x0, x1, y, zFar, zNear, deep, glint, calm, ice}
  constructor(o, backTex) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([o.x0, o.y, o.zFar, o.x1, o.y, o.zFar, o.x1, o.y, o.zNear, o.x0, o.y, o.zNear]), 3));
    g.setIndex([0, 2, 1, 0, 3, 2]);
    this.o = o;
    this.u = { uBack: { value: backTex }, uRes: U.uRes, uSunScr: U.uSunScr, uDeep: { value: new THREE.Vector3(...o.deep) }, uSunC: U.uSunC, uFogC: U.uFogC,
      uSkyC: { value: new THREE.Vector3(1, 1, 1) }, uTime: U.uTime, uLineY: { value: 0.4 }, uGlint: { value: o.glint !== undefined ? o.glint : 1 }, uCalm: { value: o.calm !== undefined ? o.calm : 1 }, uIce: { value: o.ice || 0 }, uStretch: { value: o.stretch || 0.92 }, uOff: { value: o.off || 0 }, uXr: { value: new THREE.Vector2(o.x0, o.x1) }, uShore: { value: new THREE.Vector2(o.shore || 0, o.zFar) } };
    if (o.thaw) Object.assign(this.u, { uIce0: this.u.uIce, uThaw: U.uThaw, uThawP: U.uThawP });
    if (o.bio) Object.assign(this.u, { uBioP: { value: Array.from({ length: BIO_N }, () => new THREE.Vector4(0, 0, 0, 0)) }, uBioQ: { value: Array.from({ length: BIO_N }, () => new THREE.Vector4(0, 0, 0, 0)) }, uBioC: { value: new THREE.Vector3(...(o.bio.col || [0.2, 1, 0.85])) }, uBioK: { value: o.bio.k !== undefined ? o.bio.k : 1 }, uBioAmb: { value: o.bio.amb || 0 } });
    this.mat = new THREE.ShaderMaterial({ vertexShader: `varying vec3 vW; void main(){ vW = position; gl_Position = projectionMatrix * viewMatrix * vec4(position,1.); }`, fragmentShader: o.bio ? WATER_BIO_FS : o.thaw ? WATER_THAW_FS : WATER_FS, uniforms: this.u, depthTest: false, depthWrite: false, transparent: true, blending: THREE.NormalBlending, side: THREE.DoubleSide });
    this.mesh = new THREE.Mesh(g, this.mat); this.mesh.frustumCulled = false; this.geo = g;
  }
  dispose() { this.geo.dispose(); this.mat.dispose(); }
}

// ------------------------------------------------------------------ sky
const SKY_FS = NOISE + `
uniform vec3 uTop, uMid, uBot, uSunC, uDiscC, uAurA, uAurB; uniform vec2 uSun, uRes;
uniform float uHor, uTime, uSunR, uGlow, uStars, uAurora, uMoon, uMilky, uScroll;
uniform float uCir; uniform vec3 uCirC;
varying vec2 vUv;
float stars(vec2 p, float n, float t){
  vec2 g = p*n, i = floor(g), f = fract(g);
  float h = hash21(i);
  vec2 c = vec2(hash21(i + 3.1), hash21(i + 7.7))*.7 + .15;
  float d = length(f - c);
  float b = pow(h, 9.);
  float tw = .65 + .35*sin(t*(1. + h*3.) + h*90.);
  return b * tw * smoothstep(.09, .0, d) * 6.;
}
float curtain(vec2 p, float t, float fi){
  float x = p.x*(1.1 + fi*.45) + fi*3.7;
  float wave = sin(x*1.3 + t*.13 + fi)*.1 + sin(x*2.9 - t*.09)*.045 + (fbm(vec2(x*.55, t*.04 + fi)) - .5)*.34;
  float y = p.y - (.3 + fi*.13 + wave);
  float body = smoothstep(-.012, .02, y) * exp(-max(y, 0.)*(4.2 - fi*.7));
  float rays = .45 + .55*vnoise(vec2(x*22. + t*.25, fi*7.));
  rays *= .55 + .45*vnoise(vec2(x*5. - t*.18, fi + 2.));
  return body * rays * (1. - fi*.22);
}
void main(){
  float asp = uRes.x / uRes.y;
  vec2 p = vec2(vUv.x*asp, vUv.y);
  float h = (vUv.y - uHor) / (1. - uHor);
  float wob = (fbm(vec2(p.x*1.4 + uScroll, vUv.y*5.)) - .5) * .09;
  float hh = clamp(h + wob, 0., 1.);
  vec3 col = mix(uBot, uMid, smoothstep(0., .42, hh));
  col = mix(col, uTop, smoothstep(.3, 1., hh));
  vec2 d = vec2((vUv.x - uSun.x)*asp, vUv.y - uSun.y);
  float r = length(d);
  if (uMilky > 0.) {
    vec2 mp = vec2(p.x*.8 + p.y*.9 + uScroll*.3, p.y - p.x*.55);
    float band = exp(-pow((mp.y - .25)*3.2, 2.));
    float cl = fbm(mp*3.) * fbm(mp*7. + 3.);
    col += uMilky * band * (vec3(.35,.4,.62)*cl*1.6 + vec3(.5,.3,.45)*pow(cl,2.)*2.2) * smoothstep(0., .4, h);
    col += uMilky * band * stars(p + 5., 190., uTime) * vec3(.9,.95,1.) * .8;
  }
  if (uStars > 0.) {
    float s = stars(p + vec2(uScroll*.02, 0.), 46., uTime) + stars(p + 9. + vec2(uScroll*.02, 0.), 95., uTime*1.3)*.7;
    col += uStars * s * vec3(1., .96, .9) * smoothstep(-.02, .35, h);
  }
  if (uAurora > 0.) {
    vec2 ap = vec2(p.x + uScroll*.15, h);
    float a = curtain(ap, uTime, 0.) + curtain(ap, uTime, 1.) + curtain(ap, uTime, 2.);
    vec3 ac = mix(uAurA, uAurB, smoothstep(.3, .95, h + (fbm(vec2(ap.x*2., uTime*.05)) - .5)*.3));
    col += ac * a * uAurora * 1.15;
    col += uAurA * uAurora * .1 * exp(-pow((h - .45)*2.4, 2.));
  }
  if (uCir > 0.) { // high brushed cloud, lit where it nears the sun
    vec2 cp = vec2(p.x * 1.1 + uScroll * 1.5 + uTime * .003, h * 2.6 / (.22 + h));
    float w1 = fbm(cp * vec2(1.2, 3.) + 4.);
    float c1 = fbm(cp * vec2(1.6, 5.5) + w1 * 1.6);
    float cm = smoothstep(.42, .78, c1) * smoothstep(0., .22, h);
    float edge = smoothstep(.42, .55, c1) - smoothstep(.6, .85, c1);
    vec3 cc = uCirC * (.7 + .3 * c1) + uSunC * (.5 * exp(-r * r * 2.5) + .35 * edge * exp(-r * 1.6));
    col = mix(col, cc, cm * uCir);
  }
  col += uSunC * uGlow * (exp(-r*r*7.) * .55 + exp(-r*14.) * .5);
  col += uSunC * uGlow * .35 * exp(-pow(max(h, 0.)*5., 1.2)) * exp(-pow((vUv.x - uSun.x)*1.6, 2.));
  float disc = smoothstep(uSunR, uSunR*.9, r);
  vec3 dc = uDiscC;
  if (uMoon > 0.) {
    float cr = fbm(d*26. + 3.);
    dc *= .82 + .3*cr;
    dc *= smoothstep(-.3, .9, 1. - length(d - vec2(-uSunR*.3, uSunR*.2))/uSunR*.6);
  }
  col = mix(col, dc, disc);
  gl_FragColor = vec4(col, 1.);
}`;
export class Sky {
  constructor() {
    const v = () => ({ value: new THREE.Vector3() });
    this.u = { uTop: v(), uMid: v(), uBot: v(), uSunC: v(), uDiscC: v(), uAurA: { value: new THREE.Vector3(0.25, 1, 0.62) }, uAurB: { value: new THREE.Vector3(0.62, 0.3, 0.95) },
      uSun: { value: new THREE.Vector2(0.7, 0.6) }, uRes: U.uRes, uHor: { value: 0.4 }, uTime: U.uTime, uSunR: { value: 0.05 }, uGlow: { value: 1 },
      uStars: { value: 0 }, uAurora: { value: 0 }, uMoon: { value: 0 }, uMilky: { value: 0 }, uScroll: { value: 0 }, uCir: { value: 0 }, uCirC: { value: new THREE.Vector3(1, 1, 1) } };
    this.mat = new THREE.ShaderMaterial({ vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }`, fragmentShader: SKY_FS, uniforms: this.u, depthTest: false, depthWrite: false });
    this.mesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.mat); this.mesh.frustumCulled = false; this.mesh.renderOrder = -1e6;
  }
  dispose() { this.mesh.geometry.dispose(); this.mat.dispose(); }
}

// ------------------------------------------------------------------ painted backdrop
export class Backdrop {
  // o: {a: texture, b?: texture, aspect, sun: [u, vFromBottom], zoom, vo}
  constructor(o) {
    this.o = o;
    // sky: [v0, v1, drift, cycles/s]: above v0..v1 (painting height from the bottom) the paint drifts sideways; twinkle: stars shimmer
    const sk = o.sky || [2, 3, 0, 0];
    const own = this.u = { uA: { value: o.a }, uB: { value: o.b || o.a }, uMix: { value: 0 }, uWipe: { value: 0 }, uFw: { value: 1 }, uPan: { value: 0 }, uVs: { value: 1 }, uVA: { get value() { const t = own.uA.value; return (t && t.vs) || 1; } }, uVB: { get value() { const t = own.uB.value; return (t && t.vs) || 1; } }, uVo: { value: o.vo || 0 }, uTint: { value: new THREE.Vector3(1, 1, 1) },
      uSky: { value: new THREE.Vector4(sk[0], sk[1], sk[2], sk[3] || 0.02) }, uTwk: { value: o.twinkle || 0 }, uHaze: { value: new THREE.Vector4(...(o.haze || [0, 0, 0, 0])) }, uTime: U.uTime, uNoise: U.uNoise, uFogC: U.uFogC, uSunC: U.uSunC, uSunScr: U.uSunScr };
    this.mat = new THREE.ShaderMaterial({ vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }`,
      fragmentShader: `uniform sampler2D uA, uB, uNoise; uniform float uVA, uVB, uMix, uWipe, uFw, uPan, uVs, uVo, uTime, uTwk; uniform vec3 uTint, uFogC, uSunC; uniform vec4 uSky, uHaze; uniform vec2 uSunScr; varying vec2 vUv;
        vec3 samp(vec2 uv){ uv = clamp(uv, vec2(.001), vec2(.999)); vec3 c = texture2D(uA, uVA == 1. ? uv : vec2(uv.x, 1. - (1. - uv.y) * uVA)).rgb; float m = uWipe > 0. ? smoothstep(0., 1., clamp((uMix * (1. + uWipe) - uv.y) / uWipe, 0., 1.)) : uMix; if (m > 0.) c = mix(c, texture2D(uB, uVB == 1. ? uv : vec2(uv.x, 1. - (1. - uv.y) * uVB)).rgb, m); return c; }
        void main(){
          vec2 uv = vec2(uPan + vUv.x * uFw, clamp((vUv.y - .5) * uVs + .5 + uVo, 0.002, 0.998));
          vec3 c;
          float sk = smoothstep(uSky.x, uSky.y, uv.y);
          if (sk > 0. && uSky.z > 0.) {   // clouds: the paint slides in two overlapping phases, so it drifts forever without smearing
            vec2 n = texture2D(uNoise, uv * vec2(2.2, 3.6) + uTime * .003).rg - .5;
            vec2 fl = (vec2(1., 0.) + n * vec2(.9, .7)) * uSky.z * sk;
            float ph = uTime * uSky.w, p1 = fract(ph), p2 = fract(ph + .5);
            c = mix(samp(uv - fl * (p2 - .5)), samp(uv - fl * (p1 - .5)), 1. - abs(2. * p1 - 1.));
          } else c = samp(uv);
          if (uTwk > 0.) { float l = max(c.r, max(c.g, c.b)); vec3 n1 = samp(uv + vec2(.0035, 0.)), n2 = samp(uv - vec2(.0035, 0.)), n3 = samp(uv + vec2(0., .006)), n4 = samp(uv - vec2(0., .006));
            float nb = (max(n1.r, max(n1.g, n1.b)) + max(n2.r, max(n2.g, n2.b)) + max(n3.r, max(n3.g, n3.b)) + max(n4.r, max(n4.g, n4.b))) * .25;
            float tw = texture2D(uNoise, uv * vec2(37., 21.) + uTime * vec2(.031, .017)).b; c *= 1. + uTwk * smoothstep(.07, .22, l - nb) * (tw - .45) * 3.; }
          if (uHaze.z > 0.) {   // a band of slow haze breathing along the horizon, lit where it nears the sun
            float hb = smoothstep(uHaze.x, (uHaze.x + uHaze.y) * .5, uv.y) * smoothstep(uHaze.y, (uHaze.x + uHaze.y) * .5, uv.y);
            float hn = texture2D(uNoise, vec2(uv.x * 1.6 - uTime * .004, uv.y * 5. + uTime * .0015)).r * .6 + texture2D(uNoise, vec2(uv.x * 4.1 + uTime * .006, uv.y * 11.)).g * .4;
            vec2 d = vUv - uSunScr; c = mix(c, uFogC + uSunC * .35 * exp(-dot(d, d) * 5.), hb * smoothstep(.3, .8, hn) * uHaze.z);
          }
          gl_FragColor = vec4(c * uTint, 1.);
        }`,
      uniforms: this.u, depthTest: false, depthWrite: false });
    this.mesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.mat); this.mesh.frustumCulled = false; this.mesh.renderOrder = -1e5;
  }
  // p: progress 0..1 through the level; returns the sun's place on screen
  update(p, screenAspect) {
    const o = this.o; let zoom = o.zoom || 1.06, fw = screenAspect / o.aspect / zoom;
    if (fw > 1) { zoom *= fw; fw = 1; }
    const pan = (1 - fw) * Math.min(1, Math.max(0, p)), vs = 1 / zoom;
    this.u.uFw.value = fw; this.u.uPan.value = pan; this.u.uVs.value = vs;
    const s = o.sun || [0.7, 0.7];
    return [(s[0] - pan) / fw, (s[1] - 0.5 - (o.vo || 0)) / vs + 0.5];
  }
  dispose() { this.mesh.geometry.dispose(); this.mat.dispose(); for (const t of [this.o.a, this.o.b]) if (t) t.dispose(); }
}

// ------------------------------------------------------------------ waterfall
const FALL_FS = NOISE + `
uniform float uTime, uFog; uniform vec3 uCol, uFogC, uAmb, uSunC; varying vec2 vUv;
void main(){
  float x = vUv.x, y = vUv.y;
  float wob = (fbm(vec2(y * 3., uTime * .3)) - .5) * .08;
  float edge = smoothstep(0., .2, x + wob) * smoothstep(1., .8, x + wob);
  float n = fbm(vec2(x * 7., y * 2.4 + uTime * 1.5)), n2 = fbm(vec2(x * 19. + 3., y * 6. + uTime * 2.7));
  float streak = smoothstep(.3, .78, n * .55 + n2 * .55);
  vec3 c = mix(uCol * (.62 + .2 * y), vec3(1.), streak * .9);
  c = mix(c, vec3(1.), smoothstep(.2, 0., y) * .85);
  float a = edge * (.82 + .18 * streak) * smoothstep(1.01, .96, y);
  c = c * (uAmb * .72 + uSunC * .2);
  c = mix(c, uFogC, uFog);
  gl_FragColor = vec4(c * a, a);
}`;
export class Fall {
  constructor(x, y0, y1, z, w, col, fog) {
    const g = new THREE.PlaneGeometry(w, y1 - y0); g.translate(x, (y0 + y1) / 2, z);
    this.u = { uTime: U.uTime, uFog: { value: fog || 0 }, uCol: { value: new THREE.Vector3(...col) }, uFogC: U.uFogC, uAmb: U.uAmb, uSunC: U.uSunC };
    this.mat = new THREE.ShaderMaterial({ vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * viewMatrix * vec4(position,1.); }`, fragmentShader: FALL_FS, uniforms: this.u, ...PREMULT });
    this.mesh = new THREE.Mesh(g, this.mat); this.mesh.frustumCulled = false; this.geo = g;
  }
  dispose() { this.geo.dispose(); this.mat.dispose(); }
}

// ------------------------------------------------------------------ renderer + post
const FS_VS = `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }`;
export class Gfx {
  constructor(canvas) {
    const r = this.r = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, powerPreference: 'high-performance' });
    r.outputColorSpace = THREE.LinearSRGBColorSpace; r.autoClear = false; r.setClearColor(0x000000, 1);
    this.cam = new THREE.PerspectiveCamera(CAM_FOV, 1, 0.5, 6000);
    U.uNoise.value = makeNoiseTex();
    const fn = new THREE.DataTexture(new Uint8Array([128, 128, 255, 255]), 1, 1, THREE.RGBAFormat); fn.needsUpdate = true; U.uFlatN.value = fn;
    this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), null); this.quad.frustumCulled = false;
    this.qscene = new THREE.Scene(); this.qscene.add(this.quad); this.qcam = new THREE.Camera();
    const M = (fs, u) => new THREE.ShaderMaterial({ vertexShader: FS_VS, fragmentShader: fs, uniforms: u, depthTest: false, depthWrite: false });
    this.mCopy = M(`uniform sampler2D uT; varying vec2 vUv; void main(){ gl_FragColor = texture2D(uT, vUv); }`, { uT: { value: null } });
    this.mBright = M(`uniform sampler2D uT; uniform vec2 uPx; uniform float uThr; varying vec2 vUv;
      void main(){ vec3 c = (texture2D(uT, vUv + uPx*vec2(-1,-1)).rgb + texture2D(uT, vUv + uPx*vec2(1,-1)).rgb + texture2D(uT, vUv + uPx*vec2(-1,1)).rgb + texture2D(uT, vUv + uPx*vec2(1,1)).rgb)*.25;
        float l = max(c.r, max(c.g, c.b)); float k = smoothstep(uThr, uThr + .3, l); gl_FragColor = vec4(c*k, 1.); }`, { uT: { value: null }, uPx: { value: new THREE.Vector2() }, uThr: { value: 0.72 } });
    this.mBlur = M(`uniform sampler2D uT; uniform vec2 uDir; varying vec2 vUv;
      void main(){ vec3 c = texture2D(uT, vUv).rgb*.2270; c += (texture2D(uT, vUv + uDir*1.385).rgb + texture2D(uT, vUv - uDir*1.385).rgb)*.3162; c += (texture2D(uT, vUv + uDir*3.231).rgb + texture2D(uT, vUv - uDir*3.231).rgb)*.0703; gl_FragColor = vec4(c, 1.); }`, { uT: { value: null }, uDir: { value: new THREE.Vector2() } });
    // light shafts: keep what is bright near the sun, then smear it away from the sun
    this.mMask = M(`uniform sampler2D uT; uniform vec2 uSun; uniform float uAsp, uThr; varying vec2 vUv;
      void main(){ vec3 c = texture2D(uT, vUv).rgb; float l = max(c.r, max(c.g, c.b)); vec2 d = (vUv - uSun) * vec2(uAsp, 1.);
        gl_FragColor = vec4(c * smoothstep(uThr, uThr + .22, l) * exp(-dot(d, d) * 1.6), 1.); }`, { uT: { value: null }, uSun: U.uSunScr, uAsp: { value: 1.78 }, uThr: { value: 0.6 } });
    this.mRays = M(`uniform sampler2D uT; uniform vec2 uSun; uniform float uLen; varying vec2 vUv;
      void main(){ vec2 d = (uSun - vUv) * uLen / 16.; vec2 uv = vUv; vec3 acc = vec3(0.); float w = 1., tw = 0.;
        for (int i = 0; i < 16; i++) { acc += texture2D(uT, uv).rgb * w; tw += w; w *= .94; uv += d; }
        gl_FragColor = vec4(acc / tw, 1.); }`, { uT: { value: null }, uSun: U.uSunScr, uLen: { value: 0.6 } });
    // painterly smoothing (Kuwahara): flattens noise into brush-like patches, keeps edges
    this.mPaint = M(`uniform sampler2D uT; uniform vec2 uPx; varying vec2 vUv;
      void main(){
        vec3 m0 = vec3(0.), m1 = vec3(0.), m2 = vec3(0.), m3 = vec3(0.), s0 = vec3(0.), s1 = vec3(0.), s2 = vec3(0.), s3 = vec3(0.);
        for (int j = 0; j <= 2; j++) for (int i = 0; i <= 2; i++) {
          vec2 o = vec2(float(i), float(j)) * uPx; vec3 c;
          c = texture2D(uT, vUv + o * vec2(-1., -1.)).rgb; m0 += c; s0 += c * c;
          c = texture2D(uT, vUv + o * vec2(1., -1.)).rgb; m1 += c; s1 += c * c;
          c = texture2D(uT, vUv + o * vec2(-1., 1.)).rgb; m2 += c; s2 += c * c;
          c = texture2D(uT, vUv + o).rgb; m3 += c; s3 += c * c;
        }
        m0 /= 9.; m1 /= 9.; m2 /= 9.; m3 /= 9.;
        float v0 = dot(abs(s0 / 9. - m0 * m0), vec3(1.)), v1 = dot(abs(s1 / 9. - m1 * m1), vec3(1.)), v2 = dot(abs(s2 / 9. - m2 * m2), vec3(1.)), v3 = dot(abs(s3 / 9. - m3 * m3), vec3(1.));
        vec3 c = m0; float v = v0;
        if (v1 < v) { v = v1; c = m1; } if (v2 < v) { v = v2; c = m2; } if (v3 < v) { c = m3; }
        gl_FragColor = vec4(c, 1.);
      }`, { uT: { value: null }, uPx: { value: new THREE.Vector2() } });
    this.mFinal = M(`uniform sampler2D uScene, uB1, uB2, uNoise, uRaysT; uniform vec2 uRes; uniform float uFade, uBloom, uWob, uSat, uCon, uVig, uGrain, uTime, uRays; uniform vec3 uFadeC, uTint;
      varying vec2 vUv;
      void main(){
        vec2 sp = vUv * uRes;
        vec2 pn = texture2D(uNoise, sp / 700.).rg + texture2D(uNoise, sp / 190.).gr * .5 - .75;
        vec2 uv = vUv + pn * uWob / uRes;
        vec3 c = texture2D(uScene, uv).rgb;
        vec3 ry = texture2D(uRaysT, vUv).rgb * uRays;
        c = 1. - (1. - c) * (1. - clamp(ry, 0., 1.));
        vec3 b = texture2D(uB1, vUv).rgb * .55 + texture2D(uB2, vUv).rgb * .75;
        c = 1. - (1. - c) * (1. - clamp(b * uBloom, 0., 1.));
        float l = dot(c, vec3(.299, .587, .114));
        c = mix(vec3(l), c, uSat);
        c = (c - .5) * uCon + .5;
        c *= uTint;
        vec2 q = vUv - .5; float v = smoothstep(.95, .3, length(q * vec2(1., 1.2)));
        c *= mix(1. - uVig, 1., v);
        float g = texture2D(uNoise, sp / 380.).b * .6 + texture2D(uNoise, sp / 97. + .5).b * .4;
        c *= 1. + (g - .5) * uGrain;
        c = mix(c, uFadeC, uFade);
        gl_FragColor = vec4(c, 1.);
      }`, { uScene: { value: null }, uB1: { value: null }, uB2: { value: null }, uRaysT: { value: null }, uRays: { value: 0 }, uNoise: U.uNoise, uRes: U.uRes, uTime: U.uTime,
      uFade: { value: 0 }, uFadeC: { value: new THREE.Vector3(0, 0, 0) }, uBloom: { value: 0.9 }, uWob: { value: 2.2 }, uSat: { value: 1.06 }, uCon: { value: 1.04 }, uVig: { value: 0.3 }, uGrain: { value: 0.11 }, uTint: { value: new THREE.Vector3(1, 1, 1) } });
    this.post = this.mFinal.uniforms;
    this.dof = 0; this.paint = 0;
    this.resize();
  }
  resize() {
    const pr = Math.min(window.devicePixelRatio || 1, this.prCap || 1.5);
    // one scale for both sides, so a small or reduced-quality buffer keeps the window's shape instead of being squeezed
    const iw = Math.max(1, window.innerWidth), ih = Math.max(1, window.innerHeight), up = Math.max(1, 320 / (iw * pr), 200 / (ih * pr));
    const w = Math.floor(iw * pr * up), h = Math.floor(ih * pr * up);
    this.r.setPixelRatio(1); this.r.setSize(w, h, false);
    this.w = w; this.h = h; U.uRes.value.set(w, h);
    this.cam.aspect = w / h; this.cam.updateProjectionMatrix();
    for (const k of ['rtBack', 'rtScene', 'rtA', 'rtB', 'rtC', 'rtD', 'rtR1', 'rtR2', 'rtK']) if (this[k]) this[k].dispose();
    const rt = (W, H, samples) => { const t = new THREE.WebGLRenderTarget(W, H, { samples, depthBuffer: false }); t.texture.minFilter = t.texture.magFilter = THREE.LinearFilter; t.texture.generateMipmaps = false; return t; };
    this.rtBack = rt(w, h, 4); this.rtScene = rt(w, h, 4); this.rtK = rt(w, h, 0);
    const w2 = w >> 1, h2 = h >> 1, w4 = w >> 3, h4 = h >> 3;
    this.rtA = rt(w2, h2, 0); this.rtB = rt(w2, h2, 0); this.rtC = rt(w4, h4, 0); this.rtD = rt(w4, h4, 0);
    this.rtR1 = rt(w >> 2, h >> 2, 0); this.rtR2 = rt(w >> 2, h >> 2, 0);
  }
  pass(mat, target) { this.quad.material = mat; this.r.setRenderTarget(target); this.r.render(this.qscene, this.qcam); }
  // every shader a chapter will draw with (its hidden places' too, and once the picture's own passes) is asked for in one go while the chapter's card is up, and
  // the chapter is drawn when the driver has them: built one by one at the first draw they froze the page, for many seconds on a weak Windows computer
  async shaders(level) {
    const r = this.r, list = [], t0 = performance.now(), wait = () => new Promise((res) => setTimeout(res, 25));
    try {
      if (!this.asked) { this.asked = true; const s = new THREE.Scene(); for (const m of [this.mCopy, this.mBright, this.mBlur, this.mMask, this.mRays, this.mPaint, this.mFinal]) s.add(new THREE.Mesh(this.quad.geometry, m)); list.push(...r.compile(s, this.qcam)); }
      for (const s of [level.back, level.front]) list.push(...r.compile(s, this.cam));
      const busy = (m) => { const p = r.properties.get(m).currentProgram; return !!p && !p.isReady(); };
      while (list.some(busy) && performance.now() - t0 < 60000) await wait();
    } catch (e) { console.info('shaders', e); }   // (whatever is missing is built at its first draw, as before)
    this.shaderMs = Math.round(performance.now() - t0);
  }
  // screen-space (0..1) position of a world point
  project(x, y, z) { const v = new THREE.Vector3(x, y, z).project(this.cam); return [v.x * 0.5 + 0.5, v.y * 0.5 + 0.5]; }
  render(level) {
    if (level.settle) level.settle();   // (engX) once per chapter, at its first drawn frame (under the card)
    if (Packer.lite && level.park) level.park(performance.now());
    const r = this.r, bl = this.mBlur.uniforms, cp = this.mCopy.uniforms;
    if (level.water || this.dof > 0) {
      r.setRenderTarget(this.rtBack); r.clear(); r.render(level.back, this.cam);
      let src = this.rtBack.texture;
      if (this.dof > 0) { // far panes go softly out of focus
        cp.uT.value = src; this.pass(this.mCopy, this.rtA);
        bl.uT.value = this.rtA.texture; bl.uDir.value.set(this.dof / this.w, 0); this.pass(this.mBlur, this.rtB);
        bl.uT.value = this.rtB.texture; bl.uDir.value.set(0, this.dof / this.h); this.pass(this.mBlur, this.rtA);
        src = this.rtA.texture;
      }
      cp.uT.value = src; this.pass(this.mCopy, this.rtScene);
      if (level.water) level.water.u.uBack.value = this.rtBack.texture;
      r.setRenderTarget(this.rtScene); r.render(level.front, this.cam);
    } else {
      r.setRenderTarget(this.rtScene); r.clear(); r.render(level.back, this.cam); r.render(level.front, this.cam);
    }
    let scene = this.rtScene.texture;
    if (this.paint > 0) { const k = this.mPaint.uniforms; k.uT.value = scene; k.uPx.value.set(this.paint / this.w, this.paint / this.h); this.pass(this.mPaint, this.rtK); scene = this.rtK.texture; }
    const f = this.mFinal.uniforms;
    if (f.uRays.value > 0.01) {
      const m = this.mMask.uniforms, ry = this.mRays.uniforms;
      m.uT.value = this.rtScene.texture; m.uAsp.value = this.w / this.h; this.pass(this.mMask, this.rtR1);
      ry.uT.value = this.rtR1.texture; ry.uLen.value = 0.7; this.pass(this.mRays, this.rtR2);
      ry.uT.value = this.rtR2.texture; ry.uLen.value = 0.3; this.pass(this.mRays, this.rtR1);
      ry.uT.value = this.rtR1.texture; ry.uLen.value = 0.12; this.pass(this.mRays, this.rtR2);
      f.uRaysT.value = this.rtR2.texture;
    } else f.uRaysT.value = this.rtR2.texture;
    const b = this.mBright.uniforms;
    b.uT.value = this.rtScene.texture; b.uPx.value.set(1 / this.w, 1 / this.h); this.pass(this.mBright, this.rtA);
    bl.uT.value = this.rtA.texture; bl.uDir.value.set(2 / this.w, 0); this.pass(this.mBlur, this.rtB);
    bl.uT.value = this.rtB.texture; bl.uDir.value.set(0, 2 / this.h); this.pass(this.mBlur, this.rtA);
    cp.uT.value = this.rtA.texture; this.pass(this.mCopy, this.rtC);
    bl.uT.value = this.rtC.texture; bl.uDir.value.set(8 / this.w, 0); this.pass(this.mBlur, this.rtD);
    bl.uT.value = this.rtD.texture; bl.uDir.value.set(0, 8 / this.h); this.pass(this.mBlur, this.rtC);
    bl.uT.value = this.rtC.texture; bl.uDir.value.set(12 / this.w, 0); this.pass(this.mBlur, this.rtD);
    bl.uT.value = this.rtD.texture; bl.uDir.value.set(0, 12 / this.h); this.pass(this.mBlur, this.rtC);
    f.uScene.value = scene; f.uB1.value = this.rtA.texture; f.uB2.value = this.rtC.texture;
    this.pass(this.mFinal, null);
  }
}
