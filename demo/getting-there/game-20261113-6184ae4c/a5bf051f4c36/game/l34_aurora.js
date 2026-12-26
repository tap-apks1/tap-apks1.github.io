// Santa's Workshop, the yard's night: a painted starry sky and the northern lights as living light (owner note 5, 2026-12-17).
// The six curtains are made in Blender (artgen/aurora_bl): their folding sheets (a seamless 48 s loop of 96 shapes, art/xw_aurora/curtains.bin),
// their rays (glowing volumes rendered square on, rays.png) and the light they alone throw on a snowfield (light.png, 48 frames of the same loop).
// Here the sheets are drawn again as light, in their own wide view of the sky: four key shapes blended smoothly, so nothing steps at any frame rate.
//   await load()                                       (while the chapter loads)
//   const A = build(W, { horizon, pan, snow })          A.meshes.{sky, aurora, hills, drift, snow} (an array too: A.list), all hidden until shown
//   A.tick(dt, strength)                                every frame the yard (or the open door) shows
//   A.light()                                           { col, k, left, right }: the curtains' light now;  A.shine(U) puts it on every sprite
import { THREE, U } from './gfx.js';
const DIR = 'art/xw_aurora/', LOOP = 48, NC = 6, NS = 256, NT = 96, NL = 48, NV = 640;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), fr = (v) => v - Math.floor(v);
let ART = null;

const pic = (n) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error('aurora: ' + n)); i.src = DIR + n; });
export function load() {
  return ART || (ART = Promise.all([pic('sky.jpg'), pic('stars.webp'), pic('rays.webp'), pic('light.webp'), pic('hills.webp'), fetch(DIR + 'curtains.bin').then((r) => r.arrayBuffer()), fetch(DIR + 'aurora.json').then((r) => r.json())])
    .then(([sky, stars, rays, light, hills, bin, meta]) => ({ sky, stars, rays, light, hills, bin: new Uint16Array(bin), meta })));
}

const FULL = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }';
const DITHER = 'float dth(vec2 p){ return (fract(52.9829189 * fract(dot(p, vec2(.06711056, .00583715)))) - .5) / 255.; }';

// ---- the curtains: each point of a sheet from its four nearest key shapes (Catmull-Rom in time)
const CUR_VS = `
precision highp sampler2D;
uniform sampler2D uC; uniform float uT; uniform mat4 uVP; uniform vec3 uEye;
attribute vec4 aQ;   // place along it, 0 hem / 1 top, sheet (-1, 0, 1), curtain
varying vec4 vA, vB;
vec4 at0(int i, int k, int c){ return texelFetch(uC, ivec2(clamp(i, 0, ${NS - 1}), c * ${NT} + (k + ${NT * 2}) % ${NT}), 0); }
vec4 at(float x, int k, int c){ int i = int(floor(x)); float f = x - float(i); vec4 a = at0(i - 1, k, c), b = at0(i, k, c), d = at0(i + 1, k, c), e = at0(i + 2, k, c); return .5 * (2. * b + (d - a) * f + (2. * a - 5. * b + 4. * d - e) * f * f + (3. * b - a - 3. * d + e) * f * f * f); }
vec4 pt(float i, int k, float f, int c){ vec4 a = at(i, k - 1, c), b = at(i, k, c), d = at(i, k + 1, c), e = at(i, k + 2, c); return .5 * (2. * b + (d - a) * f + (2. * a - 5. * b + 4. * d - e) * f * f + (3. * b - a - 3. * d + e) * f * f * f); }
void main(){
  float i = aQ.x; int c = int(aQ.w + .5); float tk = uT * ${NT}.; int k = int(floor(tk)); float f = tk - float(k);
  vec4 P = pt(i, k, f, c), A = pt(i - .5, k, f, c), B = pt(i + .5, k, f, c);
  vec2 tg = normalize(B.xy - A.xy + vec2(1e-6)), n = vec2(-tg.y, tg.x);
  float d = length(P.xy) + .8; P.xy += n * aQ.z * d * .010;
  vec2 ey = normalize(P.xy - uEye.xy);
  int i0 = int(floor(i)); float u = mix(texelFetch(uC, ivec2(i0, ${NC * NT} + c), 0).r, texelFetch(uC, ivec2(min(i0 + 1, ${NS - 1}), ${NC * NT} + c), 0).r, i - float(i0));
  vA = vec4(u, aQ.y, max(P.z, 0.), dot(n, ey)); vB = vec4(d, aQ.z, float(c), aQ.x / ${NS - 1}.);
  vec3 w = vec3(P.xy, 1.) + vec3(.05, -.10, 1.) * (P.w * aQ.y) - uEye;   // (the rays lean toward one point high behind us, as they do)
  gl_Position = uVP * vec4(w, 1.);
}`;
const CUR_FS = `
uniform sampler2D uR; uniform float uT, uD; varying vec4 vA, vB;
vec3 ramp(float v){
  vec3 c = mix(vec3(.70, 1., .74), vec3(.25, .87, .58), smoothstep(0., .13, v));
  c = mix(c, vec3(.09, .62, .52), smoothstep(.10, .36, v)); c = mix(c, vec3(.26, .34, .58), smoothstep(.30, .52, v));
  return mix(c, vec3(.64, .22, .64), smoothstep(.42, .74, v));
}
void main(){
  float u = vA.x / 6. + vB.y * .013 + vB.z * .31, v = clamp(vA.y, 0., 1.), e = abs(vA.w);
  // two sets of rays pass through each other, slowly (uD: a clock of its own, eight loops long, or they flickered), and bundles of light run along the folds
  float a = texture2D(uR, vec2(u + uD * 2., v)).r, b = texture2D(uR, vec2(u * 1.31 - uD * 3. + .4, v)).g, s = texture2D(uR, vec2(u * .5 + uD * 2. + .2, v)).b;
  float run = texture2D(uR, vec2(u * .16 - uD * 7., .30)).b, run2 = texture2D(uR, vec2(u * .33 + uD * 9. + .6, .34)).b;
  a *= a; b *= b; s *= s;
  float ray = a * .62 + b * .55 + s * .42;
  // the lower hem is one smooth glowing line; the rays part only above it
  float hem = smoothstep(.015, .10, v) * exp(-max(v - .09, 0.) * 9.); ray = mix(ray, .30 * smoothstep(.015, .10, v) + .22 * s, exp(-v * v * 60.) * .8) + hem * .10;
  ray *= .36 + 1.1 * run * run + .4 * run2 * run2;
  // a slow brightening that travels along each curtain, from the hills to over our heads
  float pw = fract(vB.w - uT * (vB.z < .5 ? 4. : 3.) + vB.z * .37), pu = exp(-pow((pw - .5) / .15, 2.)); ray *= .82 + .70 * pu;
  // seen along the sheet it is deeper and shines more; at the very turn of a fold it melts away (no cut edge)
  // (where it is seen exactly edge on for a hair's breadth it must not go out: that drew thin dark combs across the light)
  float fe = fwidth(vA.w), k = mix(max(smoothstep(0., .55, e), .16), .50, clamp(fe * 5., 0., .9)), depth = k / (.34 + .66 * max(e, min(1., fe * 3.)));
  float l = ray * vA.z * depth * (vB.y == 0. ? .5 : .25) * exp(-v * 1.05) * smoothstep(1., .55, v);
  l = l > 0. ? min(l, 1.6) : 0.;
  float far = smoothstep(7., 30., vB.x); l *= 1. - .55 * far;
  vec3 c = mix(ramp(v), vec3(.12, .64, .52), far * .5);
  c = mix(c, vec3(.98, .36, .58), .55 * smoothstep(.75, 1.7, l * 2. * exp(v * 1.6)) * smoothstep(.16, .42, v));   // (rose where a fold shines most)
  gl_FragColor = vec4(c * l, l);
}`;

export function build(W, o = {}) {
  const gl = W.gfx.r, trash = [], keep = (x) => { trash.push(x); return x; };
  const ph = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1); ph.needsUpdate = true; keep(ph);
  const u = { uSky: { value: ph }, uStar: { value: ph }, uA: { value: ph }, uG: { value: ph }, uH: { value: ph }, uL: { value: ph }, uNoise: U.uNoise, uTime: U.uTime, uT: { value: 0 }, uK: { value: 0 },
    uHor: { value: 0.3 }, uPan: { value: 0.5 }, uAsp: { value: 1.78 }, uS: { value: 1 }, uPx: { value: new THREE.Vector2(1, 1) }, uStars: { value: o.stars === undefined ? 1 : o.stars }, uCol: { value: new THREE.Vector3() }, uDim: { value: o.hillDim || 0.52 }, uPlain: { value: o.plain || 0 } };
  const quad = keep(new THREE.PlaneGeometry(2, 2));
  const full = (fs, b = {}) => { const m = new THREE.Mesh(quad, keep(new THREE.ShaderMaterial({ vertexShader: FULL, fragmentShader: fs, uniforms: u, depthTest: false, depthWrite: false, ...b }))); m.frustumCulled = false; m.visible = false; return m; };
  // ---------------- the night: painted, its stars each with a pace of their own
  // (the sky's place on the screen: uHor the height of the hills' foot, uPan how far the view has turned, uS its size)
  const PLACE = 'uniform float uHor, uPan, uAsp, uS; vec2 sk(vec2 v){ return vec2(.5 + uPan + (v.x - .5) * uAsp * uS / 2.3563, (v.y - uHor) * uS + .035); }';
  const sky = full(`uniform sampler2D uSky, uStar, uNoise, uG; uniform float uTime, uStars, uK; varying vec2 vUv; ${PLACE} ${DITHER}
    void main(){ vec2 p = sk(vUv); p = vec2(1. - abs(1. - mod(p.x, 2.)), clamp(p.y, .003, .997));
      vec3 c = texture2D(uSky, p).rgb; float s = texture2D(uStar, p).r; s = s * sqrt(s);
      float q = texture2D(uNoise, p * vec2(23., 11.)).b, h = texture2D(uNoise, p * vec2(7.3, 3.1) + .31).g;
      float tw = .74 + .42 * sin(uTime * (1.1 + 2.6 * h) + q * 40.) * smoothstep(.15, .7, s + .25);
      c += s * tw * uStars * 1.5 * mix(vec3(.70, .84, 1.12), vec3(1.10, .96, .80), smoothstep(.44, .60, h));
      gl_FragColor = vec4(c + dth(gl_FragCoord.xy), 1.); }`);
  // ---------------- the lights, laid over the night from their own picture (drawn below at about half size, so they are soft as brushwork)
  const aurora = full(`uniform sampler2D uA, uG, uNoise; uniform float uK, uAsp; uniform vec2 uPx; varying vec2 vUv; ${DITHER}
    void main(){
      vec2 q = vec2(vUv.x * uAsp, vUv.y), n = texture2D(uNoise, q * vec2(2.6, .5)).rg + .5 * texture2D(uNoise, q * vec2(7., 1.1)).gr - .75;
      vec2 uv = vUv + n * vec2(.0035, .022);                                     // (a dry brush dragged down the rays)
      vec4 a = texture2D(uA, uv), g = texture2D(uG, vUv);
      vec3 c = a.rgb * 1.55 + g.rgb * 1.1; float l = a.a * 1.1 + g.a * .5;
      c *= uK; float m = max(c.r, max(c.g, c.b)), t = 1. - exp(-m * 1.38); c *= t * .90 / max(m, 1e-4); c += vec3(.16, .05, .10) * smoothstep(.62, .95, t);   // (its colour holds as it brightens; only the hottest folds pale)
      gl_FragColor = vec4(c + dth(gl_FragCoord.xy) * step(.004, c.g), clamp(1. - exp(-l * uK * 1.0), 0., .86)); }`,
    { transparent: true, premultipliedAlpha: true, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor });
  // ---------------- the far hills in front of them (snow under the same light, the plain shining back a soft image of it)
  const hills = full(`uniform sampler2D uH, uG; uniform float uDim, uK, uPlain; uniform sampler2D uNoise; uniform vec3 uCol; varying vec2 vUv; ${PLACE}
    void main(){ vec2 p = sk(vUv); float x = 1. - abs(1. - mod(.5 + (p.x - .5) * 1.12, 2.)), y = (vUv.y - uHor) * uS / .219 + .30; if (y > .99) discard;
      vec4 t = texture2D(uH, vec2(x, clamp(y, .012, .99))); float pl = smoothstep(.31, .27, y);
      vec3 gl0 = texture2D(uG, vec2(vUv.x, clamp(uHor + .10 + (uHor - vUv.y) * 2.2, 0., 1.))).rgb, gl1 = texture2D(uG, vec2(vUv.x, uHor + .25)).rgb;
      vec3 c = t.rgb * uDim * vec3(1.06, .88, .98);
      c += t.rgb * uK * (mix(gl1, gl0, pl) * .7 + uCol * .12);
      // (o.plain 1: no yard in front, the snowfield itself shows: blue-violet snow with the lights lying on it)
      if (uPlain > 0.) { float dz = max(uHor - vUv.y, 0.), n = texture2D(uNoise, vec2((vUv.x - .5) * uAsp / (.14 + dz) * .22 + uPan * 3., .35 / (.05 + dz))).r - .5; vec3 w = vec3(.36, .44, .70) * (1. + n * .34) + gl0 * vec3(.5, 1., .8) * .55 * uK * (.7 + n); c = mix(c, w, uPlain * smoothstep(.302, .290, y)); }
      gl_FragColor = vec4(c * t.a, t.a); }`, { transparent: true, premultipliedAlpha: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor });
  // ---------------- what they do to the snow: Blender's own light on a snowfield, laid on the yard and multiplied with what is painted there
  const g = o.ground || W.ground, SN = { x0: 262, x1: 372, z0: -18, z1: 12, span: 46, ...(o.snow || {}) };
  const sg = keep(new THREE.BufferGeometry()); { const p = [], ix = [], nx = Math.ceil((SN.x1 - SN.x0) / 2), nz = 6; for (let i = 0; i <= nx; i++) for (let j = 0; j <= nz; j++) { const x = SN.x0 + (SN.x1 - SN.x0) * i / nx, z = SN.z0 + (SN.z1 - SN.z0) * j / nz; p.push(x, g(x), z); if (i < nx && j < nz) { const a = i * (nz + 1) + j; ix.push(a, a + 1, a + nz + 1, a + 1, a + nz + 2, a + nz + 1); } } sg.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); sg.setIndex(ix); }
  const snow = new THREE.Mesh(sg, keep(new THREE.ShaderMaterial({ uniforms: { ...u, uSp: { value: new THREE.Vector4(1 / SN.span, SN.z0, 1 / (SN.z1 - SN.z0), o.snowK || 1) } }, depthTest: false, depthWrite: false, side: THREE.DoubleSide,
    transparent: true, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.DstColorFactor, blendDst: THREE.SrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor,
    vertexShader: 'varying vec3 vW; void main(){ vec3 p = position; p.z = min(p.z, max(cameraPosition.z - 1.2, uSp.y + .5)); vW = p; gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.); }'.replace('varying', 'uniform vec4 uSp; varying'),
    fragmentShader: `uniform sampler2D uL, uNoise; uniform float uT, uK; uniform vec4 uSp; varying vec3 vW;
      vec3 cell(float k, vec2 p){ k = mod(k, ${NL}.); vec2 c = vec2(mod(k, 8.), floor(k / 8.)); vec2 q = (c + clamp(p, vec2(.012, .024), vec2(.988, .976))) / vec2(8., 6.); vec3 t = texture2D(uL, q).rgb; return t * t; }
      void main(){ float x = vW.x * uSp.x, zz = (uSp.y - vW.z) * uSp.z + 1.; vec2 n = texture2D(uNoise, vW.xz * vec2(.021, .05)).rg - .5;
        vec2 p = vec2(1. - abs(1. - mod(x, 2.)), zz) + n * vec2(.16, .22); float k = uT * ${NL}., f = fract(k); k = floor(k);
        vec3 l = mix(cell(k, p), cell(k + 1., p), f), m = cell(k, vec2(.5));
        float i = l.g, b = smoothstep(.34, .86, i);                              // the soft moving pools of it
        vec3 c = l * (.04 + 1.3 * b) * vec3(.02, 1., .42);
        float w = uK * uSp.w; gl_FragColor = vec4(c * w * mix(.50, .16, smoothstep(.55, 1., zz)) + w * vec3(.0, .035, .085), 1. - w * .13); }` })));
  snow.frustumCulled = false; snow.visible = false;

  // ---------------- the far edge of the yard's snow, broken: low soft drifts along it, so the snowfield meets the dark hills in an uneven ridge
  const dg = keep(new THREE.BufferGeometry()), DH = 1.5, DB = 1.3; { const p = [], uv = [], ix = [], n = Math.ceil((SN.x1 - SN.x0 + 40) / 2); for (let i = 0; i <= n; i++) { const x = SN.x0 - 20 + 2 * i; p.push(x, g(x) - DB, SN.z0, x, g(x) + DH, SN.z0); uv.push(x, -DB, x, DH); if (i < n) { const a = i * 2; ix.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); } } dg.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); dg.setAttribute('aP', new THREE.Float32BufferAttribute(uv, 2)); dg.setIndex(ix); }
  const drift = new THREE.Mesh(dg, keep(new THREE.ShaderMaterial({ uniforms: { ...u, uAmb: U.uAmb, uC1: { value: new THREE.Vector3(...(o.driftTop || [0.42, 0.50, 0.74])) }, uC2: { value: new THREE.Vector3(...(o.driftLow || [0.48, 0.57, 0.80])) } }, depthTest: false, depthWrite: false, side: THREE.DoubleSide, transparent: true, premultipliedAlpha: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
    vertexShader: 'attribute vec2 aP; varying vec2 vP; void main(){ vP = aP; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.); }',
    fragmentShader: `uniform sampler2D uNoise; uniform vec3 uC1, uC2, uCol, uAmb; varying vec2 vP;
      float hh(float x, float k){ return k + .95 * (texture2D(uNoise, vec2(x * .0117 + k, .21 + k)).r - .46) * 2. + .24 * (texture2D(uNoise, vec2(x * .041, .63 + k)).g - .5); }
      void main(){ float px = fwidth(vP.y) * 1.2, a = hh(vP.x, .34), b = hh(vP.x * 1.3 + 40., .08); float m1 = smoothstep(-px, px, a - vP.y), m2 = smoothstep(-px, px, b - vP.y);
        float n = texture2D(uNoise, vec2(vP.x * .05, vP.y * .4)).r - .5;
        vec3 c = mix(uC1 * (.60 + .34 * exp(-max(a - vP.y, 0.) * 5.)), uC2 * (.82 + .22 * exp(-max(b - vP.y, 0.) * 4.)), m2) * (1. + n * .16); c *= uAmb * 1.12; c += c * uCol * .16;
        float al = max(m1, m2) * smoothstep(-${DB.toFixed(2)}, -.15, vP.y); gl_FragColor = vec4(c * al, al); }` })));
  drift.frustumCulled = false; drift.visible = false;

  // ---------------- the curtains' own picture: a wide view of the sky, its horizon on the hills
  const sc = new THREE.Scene(), cam = new THREE.Camera(), cu = { uC: { value: null }, uR: { value: ph }, uT: u.uT, uD: { value: 0 }, uVP: { value: new THREE.Matrix4() }, uEye: { value: new THREE.Vector3() } };
  { const q = [], ix = []; let n = 0; for (let c = 0; c < NC; c++) for (const sh of [-1, 0, 1]) { for (let i = 0; i < NV; i++) { const x = i / (NV - 1) * (NS - 1); q.push(x, 0, sh, c, x, 1, sh, c); if (i < NV - 1) { const a = n + i * 2; ix.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } } n += NV * 2; }
    const ge = keep(new THREE.BufferGeometry()); ge.setAttribute('aQ', new THREE.Float32BufferAttribute(q, 4)); ge.setIndex(ix);
    const m = new THREE.Mesh(ge, keep(new THREE.ShaderMaterial({ vertexShader: CUR_VS, fragmentShader: CUR_FS, uniforms: cu, side: THREE.DoubleSide, depthTest: false, depthWrite: false, transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor })));
    m.frustumCulled = false; sc.add(m); }
  const bq = new THREE.Mesh(quad, null), bs = new THREE.Scene(); bq.frustumCulled = false; bs.add(bq);
  const blur = keep(new THREE.ShaderMaterial({ vertexShader: FULL, uniforms: { uM: { value: null }, uD: { value: new THREE.Vector2() } }, depthTest: false, depthWrite: false,
    fragmentShader: 'uniform sampler2D uM; uniform vec2 uD; varying vec2 vUv; void main(){ vec4 c = texture2D(uM, vUv) * .2; for (int i = 1; i < 5; i++) { float f = float(i), w = .2 * exp(-f * f * .11); c += (texture2D(uM, vUv + uD * f) + texture2D(uM, vUv - uD * f)) * w; } gl_FragColor = c * .575; }' }));
  let rt = null, g1 = null, g2 = null, rw = 0, rh = 0;
  const size = () => { const w = Math.min(1024, Math.ceil(W.gfx.w * 0.5)), h = Math.ceil(w * W.gfx.h / W.gfx.w); if (rt && rw === w && rh === h) return; free(); rw = w; rh = h;
    const mk = (a, b, samples = 0) => { const t = new THREE.WebGLRenderTarget(a, b, { samples, depthBuffer: false, type: THREE.HalfFloatType }); t.texture.minFilter = t.texture.magFilter = THREE.LinearFilter; return t; };
    rt = mk(w, h, 4); g1 = mk(Math.ceil(w / 5), Math.ceil(h / 5)); g2 = mk(g1.width, g1.height); u.uA.value = rt.texture; u.uG.value = g1.texture; };
  const free = () => { for (const t of [rt, g1, g2]) if (t) t.dispose(); rt = g1 = g2 = null; };

  let lum = null, ready = false;
  const A = { ready: false, t: o.t0 || 0, d: o.t0 || 0, u, strength: 0, meshes: null, loop: LOOP };
  const tx = (im, f, s = {}) => { const t = keep(new THREE.Texture(im)); t.format = f || THREE.RGBAFormat; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; Object.assign(t, s); t.needsUpdate = true; return t; };
  load().then((a) => {
    if (A.gone) return;
    u.uSky.value = tx(a.sky); u.uStar.value = tx(a.stars, THREE.RedFormat); u.uH.value = tx(a.hills, THREE.RGBAFormat, { wrapS: THREE.ClampToEdgeWrapping });
    u.uL.value = tx(a.light, THREE.RGBAFormat, { generateMipmaps: false, minFilter: THREE.LinearFilter });
    cu.uR.value = tx(a.rays, THREE.RGBAFormat, { wrapS: THREE.RepeatWrapping, anisotropy: 4 });
    const d = new Uint16Array(NS * (NC * NT + NC) * 4); d.set(a.bin.subarray(0, NS * NC * NT * 4)); for (let i = 0; i < NS * NC; i++) d[(NS * NC * NT + i) * 4] = a.bin[NS * NC * NT * 4 + i];
    const c = keep(new THREE.DataTexture(d, NS, NC * NT + NC, THREE.RGBAFormat, THREE.HalfFloatType)); c.minFilter = c.magFilter = THREE.NearestFilter; c.needsUpdate = true; cu.uC.value = c;
    lum = a.meta.light; ready = A.ready = true; for (const t of [u.uSky, u.uStar, u.uH, u.uL, cu.uR, cu.uC]) gl.initTexture(t.value);
  }).catch((e) => console.warn(e.message));

  // dt: seconds; strength 0..1 (0: the bare starry night). Draws the curtains' picture: call it once a frame while any of the meshes shows
  const V = new THREE.Vector3(), Z = new THREE.Vector3(), M1 = new THREE.Matrix4(), M2 = new THREE.Matrix4();
  A.tick = (dt, strength = 1) => {
    A.t = fr(A.t + dt / LOOP); A.d = fr(A.d + dt / (LOOP * 8)); A.strength = strength; cu.uD.value = A.d; if (!ready) return; u.uT.value = A.t; u.uK.value = strength;
    const c = W.gfx.cam, asp = W.gfx.w / W.gfx.h, tall = clamp((1.2 - asp) / 0.7, 0, 1);
    // where the hills' foot stands on the screen: given, or the far edge of the yard's snow
    const hv = typeof o.horizon === 'function' ? o.horizon(c) : o.horizon !== undefined ? o.horizon : W.gfx.project(c.position.x, g(c.position.x), SN.z0)[1] - 0.006;
    const pan = o.pan ? o.pan(c) : clamp((c.position.x - 300) / 60, -1, 1);       // -1..1: how far along the yard the view stands
    u.uHor.value = hv; u.uAsp.value = asp; u.uPan.value = pan * 0.05 + (o.turn || 0); u.uS.value = o.size || 1.12; u.uPx.value.set(1 / W.gfx.w, 1 / W.gfx.h);
    size();
    { const F = (o.fov || 68) * (1 + 0.2 * tall) * Math.PI / 180, tn = Math.tan(F / 2), yh = 2 * hv - 1, pitch = Math.atan(-yh * tn), yaw = pan * 0.16, n = 0.02, f = 90;
      cu.uEye.value.set(pan * 0.55, -0.1 * (1 - Math.abs(pan)), 0);
      M1.set(1 / (tn * asp), 0, 0, 0, 0, 1 / tn, 0, 0, 0, 0, -(f + n) / (f - n), -2 * f * n / (f - n), 0, 0, -1, 0);
      // a camera looking along +y (turned by yaw), tipped up by pitch
      const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
      M2.set(cy, -sy, 0, 0, -sy * sp, -cy * sp, cp, 0, -sy * cp, -cy * cp, -sp, 0, 0, 0, 0, 1);
      cu.uVP.value.multiplyMatrices(M1, M2); }
    if (strength > 0.002) {
      const old = gl.getRenderTarget(), ac = gl.autoClear, ca = gl.getClearAlpha(); gl.autoClear = false; gl.setClearAlpha(0);
      gl.setRenderTarget(rt); gl.clear(); gl.render(sc, cam);
      const bu = blur.uniforms, pass = (src, dst, x, y) => { bq.material = blur; bu.uM.value = src.texture; bu.uD.value.set(x, y); gl.setRenderTarget(dst); gl.clear(); gl.render(bs, cam); }, px = 1 / g1.width, py = 1 / g1.height;
      pass(rt, g2, px, 0); pass(g2, g1, 0, py); pass(g1, g2, px * 2.6, 0); pass(g2, g1, 0, py * 2.6);
      gl.setRenderTarget(old); gl.setClearAlpha(ca); gl.autoClear = ac;
    }
    const L = A.light(); u.uCol.value.set(...L.col).multiplyScalar(L.k);
  };
  // the light of the curtains on the yard at loop time t (0..1; now when left out): its colour, its strength (about 1, times the strength given to tick)
  A.light = (t = A.t) => { if (!lum) return { col: [0.2, 0.9, 0.65], k: 0 }; const x = fr(t) * NL, i = Math.floor(x) % NL, f = x - Math.floor(x), a = lum[i], b = lum[(i + 1) % NL], c = [0, 1, 2].map((q) => a[q] + (b[q] - a[q]) * f), m = Math.max(...c); return { col: c.map((v) => v / m), k: m / 0.6 * A.strength }; };
  // the same light on every painted figure of the place (their own shader has room for it): call it from the tick, after the world's own
  A.shine = (k = 1) => { const L = A.light(), q = Math.min(1.2, L.k * k); U.uCook.value.x = Math.max(U.uCook.value.x, 0.3); U.uCookC.value.set(L.col[0] * 0.15 * q, L.col[1] * 0.34 * q, L.col[2] * 0.32 * q);
    U.uSunC.value.lerp(V.set(L.col[0] * 0.7, L.col[1], L.col[2] * 1.0), 0.75 * Math.min(1, q)); U.uSunDir.value.lerp(Z.set(0.12 * Math.sin(A.t * Math.PI * 8), 0.9, -0.4), Math.min(1, q)).normalize(); U.uRimK.value *= 1 + 0.5 * q; U.uSunK.value *= 1 - 0.55 * Math.min(1, q); };   // (from above: along the backs, the hats and the roofs)
  A.cue = (t = 0.27) => { A.t = A.d = fr(t); };   // the loop put at a fine moment (0.27: the next 12 s are its best), so a scripted shot always gets the same sky
  A.list = [sky, aurora, hills, drift, snow]; A.meshes = Object.assign(A.list.slice(), { sky, aurora, hills, drift, snow });
  A.show = (on) => { for (const m of A.list) m.visible = on; };
  A.dispose = () => { A.gone = true; free(); for (const x of trash) x.dispose(); };
  if (W.keep) W.keep(A);
  return A;
}
