// 3D camper and Moss: Tripo models with a hand-fitted skeleton, posed in code every frame and rendered
// side-on into their own render targets, so the game can show them on a quad exactly like the 2D puppets.
// Drop-in for chars.js: same fields (tex, frame, wM, hM, ay, lantern, lanternPos, stepped, ...), same update(s).
import { THREE, U } from './gfx.js';
import { GLTFLoader } from '../vendor/GLTFLoader.js';
import { clone as cloneSkinned } from '../vendor/SkeletonUtils.js';

const TAU = Math.PI * 2;
const lerp = (a, b, t) => a + (b - a) * t;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const sstep = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const frac = (x) => x - Math.floor(x);
const ease = (dt, r) => 1 - Math.exp(-dt * r);
// polynomial smooth minimum (never above the true minimum)
const smin = (a, b, k) => { const h = clamp(0.5 + 0.5 * (b - a) / k, 0, 1); return lerp(b, a, h) - k * h * (1 - h); };
const herm = (p0, p1, m0, m1, u) => { const u2 = u * u, u3 = u2 * u; return (2 * u3 - 3 * u2 + 1) * p0 + (u3 - 2 * u2 + u) * m0 + (-2 * u3 + 3 * u2) * p1 + (u3 - u2) * m1; };

// two-bone IK in the picture plane (same maths as the puppets). Returns [jointX, jointY, endX, endY]
function ik(ax, ay, bx, by, l1, l2, bend) {
  let dx = bx - ax, dy = by - ay, d = Math.hypot(dx, dy) || 1e-4; const max = l1 + l2 - 1e-4, min = Math.abs(l1 - l2) + 1e-4;
  if (d > max) { dx *= max / d; dy *= max / d; d = max; } else if (d < min) { dx *= min / d; dy *= min / d; d = min; }
  const a = (l1 * l1 - l2 * l2 + d * d) / (2 * d), hh = Math.sqrt(Math.max(0, l1 * l1 - a * a));
  return [ax + dx * a / d + (-dy / d) * hh * bend, ay + dy * a / d + (dx / d) * hh * bend, ax + dx, ay + dy];
}

const AX = new THREE.Vector3(1, 0, 0), AY = new THREE.Vector3(0, 1, 0), AZ = new THREE.Vector3(0, 0, 1);
// small per-frame quaternion pool
const QP = []; let qi = 0;
const Q = () => { if (qi >= QP.length) QP.push(new THREE.Quaternion()); return QP[qi++].identity(); };
const qz = (a) => Q().setFromAxisAngle(AZ, a);
const qx = (a) => Q().setFromAxisAngle(AX, a);
const qy = (a) => Q().setFromAxisAngle(AY, a);
const qm = (a, b) => Q().multiplyQuaternions(a, b);
const V = new THREE.Vector3(), V2 = new THREE.Vector3();
const VP = []; let vi = 0;
const Vn = (x = 0, y = 0, z = 0) => { if (vi >= VP.length) VP.push(new THREE.Vector3()); return VP[vi++].set(x, y, z); };
// smooth curve through keyed rows [w, x, y, z] (w rising from 0 to 1), written into out[0..2]
function keyed(K, w, out) {
  let i = 0; while (i < K.length - 2 && w > K[i + 1][0]) i++;
  const a = K[i], b = K[i + 1], h = b[0] - a[0], t = clamp((w - a[0]) / h, 0, 1), p = K[i - 1] || a, n = K[i + 2] || b;
  for (let c = 1; c <= 3; c++) out[c - 1] = herm(a[c], b[c], (b[c] - p[c]) / (b[0] - p[0]) * h, (n[c] - a[c]) / (n[0] - a[0]) * h, t);
  return out;
}

// something that picks a new value every few seconds and drifts to it (idle glances, fidgets, twitches)
class Whim {
  constructor(min, max, rate = 3) { this.min = min; this.max = max; this.rate = rate; this.t = min * Math.random(); this.to = [0, 0, 0]; this.v = [0, 0, 0]; this.n = 0; }
  step(dt, pick, on = 1) {
    this.t -= dt;
    if (this.t <= 0) { this.t = this.min + Math.random() * (this.max - this.min); this.to = pick(); this.n++; }
    const k = ease(dt, this.rate); for (let i = 0; i < 3; i++) this.v[i] = lerp(this.v[i], (this.to[i] || 0) * on, k);
    return this.v;
  }
}
const pickOf = (list) => list[(Math.random() * list.length) | 0];
// critically damped spring: no snap at the start, no long crawl at the end (w: about 4.7 / settling time)
class Spring {
  constructor(x = 0) { this.x = x; this.v = 0; }
  step(T, w, dt) {
    const n = Math.max(1, Math.ceil(dt / 0.012)), h = dt / n;
    for (let i = 0; i < n; i++) { this.v += (w * w * (T - this.x) - 2 * w * this.v) * h; this.x += this.v * h; }
    return this.x;
  }
}
// a damped spring that may swing (zeta < 1): packs, hulls
function swing(o, T, w, z, dt) {
  const n = Math.max(1, Math.ceil(dt / 0.012)), h = dt / n;
  for (let i = 0; i < n; i++) { o.v += (w * w * (T - o.x) - 2 * z * w * o.v) * h; o.x += o.v * h; }
  return o.x;
}

// ------------------------------------------------------------------ assets
export const ART3D = { ready: false, renderer: null, hiker: null, dog: null, paddle: null };
const NEAR_ARM = ['upper_arm_R', 'forearm_R', 'hand_R'], FAR_FORE = ['forearm_L', 'hand_L'];

function prep(gltf) {
  const scene = gltf.scene; let mesh = null;
  scene.traverse((o) => { if (o.isSkinnedMesh) mesh = o; });
  const tex = mesh.material.map;
  tex.colorSpace = THREE.NoColorSpace;          // the game works in display space, like its painted sprites
  tex.anisotropy = 4; tex.generateMipmaps = true; tex.minFilter = THREE.LinearMipmapLinearFilter; tex.magFilter = THREE.LinearFilter; tex.needsUpdate = true;
  // which vertices belong to the near arm / far forearm (drawn again in front of the canoe hull)
  const g = mesh.geometry, si = g.attributes.skinIndex, sw = g.attributes.skinWeight, n = si.count, part = new Float32Array(n * 2);
  const names = mesh.skeleton.bones.map((b) => b.name);
  const A = new Set(NEAR_ARM.map((b) => names.indexOf(b))), B = new Set(FAR_FORE.map((b) => names.indexOf(b)));
  for (let i = 0; i < n; i++) for (let k = 0; k < 4; k++) {
    const j = si.getComponent(i, k), w = sw.getComponent(i, k);
    if (A.has(j)) part[i * 2] += w; if (B.has(j)) part[i * 2 + 1] += w;
  }
  g.setAttribute('aPart', new THREE.BufferAttribute(part, 2));
  return { scene, tex };
}

// renderer: the game's WebGLRenderer (gfx.r). Resolves true when both models are ready.
// o.base: folder of hiker.glb and dog.glb; o.paddle: painted paddle cut-out for the canoe (optional)
export async function loadChars3D(renderer, o = {}) {
  ART3D.renderer = renderer;
  if (ART3D.ready) return true;
  const L = new GLTFLoader(), base = o.base || 'art/chars3d/';
  // a small local server drops requests now and then: try each file a few times, backing off
  const get = async (url) => {
    let err;
    for (let i = 0; i < 5; i++) {
      try { return await L.loadAsync(url + (i ? '?retry=' + i : '')); } catch (e) { err = e; await new Promise((r) => setTimeout(r, 250 * (i + 1) * (i + 1))); }
    }
    throw err;
  };
  try {
    const [h, d] = await Promise.all([get(base + 'hiker.glb'), get(base + 'dog.glb')]);
    ART3D.hiker = prep(h); ART3D.dog = prep(d); ART3D.ready = true;
  } catch (e) { console.warn('chars3d: models missing', e); ART3D.ready = false; }
  try {
    const TL = new THREE.TextureLoader(), url = o.paddle || 'art/lake/paddle.webp';
    let t = null;
    for (let i = 0; i < 5 && !t; i++) { try { t = await TL.loadAsync(url + (i ? '?retry=' + i : '')); } catch (e) { if (i === 4) throw e; await new Promise((r) => setTimeout(r, 250 * (i + 1) * (i + 1))); } }
    t.premultiplyAlpha = true; t.colorSpace = THREE.NoColorSpace; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; ART3D.paddle = t;
  } catch (e) { ART3D.paddle = null; }
  return ART3D.ready;
}

// ------------------------------------------------------------------ painted shading (matches SPR_FS / LIGHTS in gfx.js)
const VS = `
#include <common>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
attribute vec2 aPart;
uniform float uLine, uLineZ; uniform vec2 uBias;
varying vec2 vUv; varying vec3 vN; varying vec3 vP; varying vec2 vPart;
void main(){
  vUv = uv; vPart = aPart;
  #include <beginnormal_vertex>
  #include <morphnormal_vertex>
  #include <skinbase_vertex>
  #include <skinnormal_vertex>
  #include <begin_vertex>
  #include <morphtarget_vertex>
  #include <skinning_vertex>
  transformed += normalize(objectNormal) * uLine;
  vec4 wp = modelMatrix * vec4(transformed, 1.);
  vN = normalize(mat3(modelMatrix) * objectNormal); vP = wp.xyz;
  gl_Position = projectionMatrix * viewMatrix * wp;
  gl_Position.z -= dot(aPart, uBias) * .1005 * gl_Position.w;   // metres towards the camera, in depth only (the view is orthographic)
  gl_Position.z += uLineZ * .1005 * gl_Position.w;               // the ink pass pushed back: only the true silhouette shows, never creases at the joints
}`;
const FS = `
uniform sampler2D map; uniform vec3 uAmb, uSunC, uSunDir, uWorld, uCol; uniform float uSunK, uRimK, uFace, uLit, uLine, uPart, uFlat, uEmis, uAlpha, uInk;
uniform vec4 uLP[4]; uniform vec4 uLC[4]; uniform vec4 uOwn;
varying vec2 vUv; varying vec3 vN; varying vec3 vP; varying vec2 vPart;
vec3 pointLights(vec3 wp, vec3 N){
  vec3 pl = vec3(0.);
  if (uLC[0].a + uLC[1].a + uLC[2].a + uLC[3].a < .002) return pl;
  for (int i = 0; i < 4; i++) {
    vec3 d = uLP[i].xyz - wp; float d2 = dot(d.xy, d.xy) + d.z * d.z * .6;
    float q = 1. + d2 * uLP[i].w; float att = min(uLC[i].a / (q * q), .62);    // a full-res model shows a near light far harder than a sprite would
    float nl = clamp(dot(N, normalize(vec3(d.xy, 1.1))) * .7 + .45, 0., 1.);
    // the lantern in this character's own hand: a warm wrap on the side that faces it, capped, so the painted
    // colours keep their value and form instead of washing out (it hangs a hand's length from the body)
    if (uOwn.w > 0. && distance(uLP[i].xyz, uOwn.xyz) < .35) { float wr = clamp(dot(N, normalize(d)) * .5 + .5, 0., 1.); att = min(att, .5) * uOwn.w; nl = (.12 + .88 * wr * wr) * .65; }
    else {
      // a fire beside the character: the side and edges that face it catch a warm rim (more headroom than the front fill)
      float rimF = pow(clamp(1. - abs(N.z), 0., 1.), 1.6) * clamp(dot(N.xy, normalize(d.xy + 1e-4)), 0., 1.);
      pl += uLC[i].rgb * min(uLC[i].a / (q * q), 1.1) * rimF * 0.85;
    }
    pl += uLC[i].rgb * att * nl;
  }
  return pl / (1. + dot(pl, vec3(.3333)) * .8);     // soft knee, as the sprites
}
void main(){
  if (uPart > .5 && vPart.x + (uPart > 1.5 ? vPart.y : 0.) < .5) discard;
  vec4 t = uFlat > .5 ? vec4(uCol, 1.) : texture2D(map, vUv);
  if (uFlat > 1.5) { t = texture2D(map, vUv); if (t.a < .004) discard; }      // painted cut-out (canoe hull), premultiplied
  vec3 N = normalize(vN); if (!gl_FrontFacing) N = -N;
  if (uFlat > 1.5) N = vec3(0., 0., 1.);
  N.x *= uFace;                                                  // the quad is mirrored when the character faces left
  vec3 wp = uWorld + vec3(vP.x * uFace, vP.y, vP.z);
  vec3 col = t.rgb;
  if (uLit > .5) {
    float ndl = dot(N, uSunDir);
    vec3 la = uAmb * (.84 + .2 * N.y) + uSunC * uSunK * smoothstep(-.15, .85, ndl);
    // rim on the sun side: only the thin band where the form turns away, like the sprites' edge normals
    float rim = pow(clamp(1. - N.z, 0., 1.), 3.) * clamp(dot(N.xy, normalize(uSunDir.xy + 1e-4)) * 1.25 + .1, 0., 1.);
    col = t.rgb * la + uSunC * t.a * rim * uRimK * .8;
    col += t.rgb * pointLights(wp, N);
  }
  if (uLine > 0.) col *= uInk;                                   // contour: the local colour, deepened
  col = mix(col, uCol, uEmis);
  gl_FragColor = vec4(col, t.a) * uAlpha;
}`;

function makeMat(o = {}) {
  return new THREE.ShaderMaterial({
    vertexShader: VS, fragmentShader: FS, side: o.side !== undefined ? o.side : THREE.DoubleSide,
    transparent: !!o.blend, depthTest: o.depth !== false, depthWrite: o.depth !== false,
    blending: o.blend ? THREE.CustomBlending : THREE.NoBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor,
    uniforms: {
      map: { value: o.map || null }, uCol: { value: new THREE.Vector3(...(o.col || [1, 1, 1])) }, uFlat: { value: o.flat || 0 }, uEmis: { value: o.emis || 0 }, uAlpha: { value: 1 },
      uLine: { value: o.line || 0 }, uLineZ: { value: o.lineZ || 0 }, uInk: { value: o.ink !== undefined ? o.ink : 0.36 }, uPart: { value: 0 }, uBias: o.uBias || { value: new THREE.Vector2() }, uOwn: o.uOwn || { value: new THREE.Vector4() }, uLit: o.uLit, uFace: o.uFace, uWorld: o.uWorld,
      uAmb: U.uAmb, uSunC: U.uSunC, uSunDir: U.uSunDir, uSunK: U.uSunK, uRimK: U.uRimK, uLP: U.uLP, uLC: U.uLC,
    },
  });
}

// ------------------------------------------------------------------ rig: world-space delta rotations over the rest pose
class Rig {
  constructor(src) {
    this.root = cloneSkinned(src.scene); this.root.updateMatrixWorld(true);
    this.list = []; this.b = {}; this.mesh = null;
    this.root.traverse((o) => {
      if (o.isSkinnedMesh) this.mesh = o;
      if (!o.isBone) return;
      const r = { name: o.name, bone: o, parent: o.parent && o.parent.isBone ? this.b[o.parent.name] : null, rp: new THREE.Vector3(), rq: new THREE.Quaternion(), lp: o.position.clone(),
        D: new THREE.Quaternion(), set: false, R: new THREE.Quaternion(), wq: new THREE.Quaternion(), sh: new THREE.Vector3(), shifted: false };
      o.getWorldPosition(r.rp); o.getWorldQuaternion(r.rq);
      this.list.push(r); this.b[o.name] = r;
    });
    this.rootB = this.list.find((r) => !r.parent); this.rootPos = this.rootB.rp.clone();
    this.mesh.frustumCulled = false;
  }
  begin() { for (const r of this.list) { r.set = false; r.shifted = false; } }
  rot(name, q) { const r = this.b[name]; r.D.copy(q); r.set = true; }
  shift(name, x, y, z = 0) { const r = this.b[name]; r.sh.set(x, y, z); r.shifted = true; }
  Dof(r) { while (r && !r.set) r = r.parent; return r ? r.D : null; }
  // posed world position of a joint, from what has been set so far
  pos(name, out) {
    const r = this.b[name];
    if (!r.parent) return out.copy(this.rootPos);
    this.pos(r.parent.name, out);
    V2.copy(r.rp).sub(r.parent.rp); const d = this.Dof(r.parent); if (d) V2.applyQuaternion(d);
    out.add(V2); if (r.shifted) out.add(r.sh);
    return out;
  }
  rest(name) { return this.b[name].rp; }
  // rest direction and length from a joint to another, optionally pre-rotated
  dir(a, b, pre, out) { out.copy(this.b[b].rp).sub(this.b[a].rp); if (pre) out.applyQuaternion(pre); return out; }
  apply() {
    for (const r of this.list) {
      const p = r.parent;
      if (r.set) r.R.copy(r.D); else if (p) r.R.copy(p.R); else r.R.identity();
      r.wq.multiplyQuaternions(r.R, r.rq);
      if (p) {
        r.bone.quaternion.copy(p.wq).invert().multiply(r.wq);
        if (r.shifted) { V.copy(r.sh).applyQuaternion(Q().copy(p.wq).invert()); r.bone.position.copy(r.lp).add(V); } else r.bone.position.copy(r.lp);
      } else { r.bone.quaternion.copy(r.wq); r.bone.position.copy(this.rootPos); }
    }
  }
}

// ------------------------------------------------------------------ shared: scene, camera, target
class Actor3D {
  setup(src, W, H, S, OX, OY) {
    this.S = S; this.W = W; this.H = H; this.OX = OX; this.OY = OY;
    this.wM = W / S; this.hM = H / S; this.ay = (H - OY) / H;
    this.frame = { u0: 0, v0: 0, u1: 1, v1: 1, aspect: W / H };
    this.rt = new THREE.WebGLRenderTarget(W, H, { samples: 4, depthBuffer: true, stencilBuffer: false });
    const t = this.rt.texture; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.colorSpace = THREE.NoColorSpace;
    this.tex = t; this.tex.premultiplyAlpha = true;
    this.scene = new THREE.Scene();
    const x0 = -OX / S, y0 = -(H - OY) / S;
    this.cam = new THREE.OrthographicCamera(x0, x0 + W / S, y0 + H / S, y0, 0.1, 20); this.cam.position.set(0, 0, 8); this.cam.lookAt(0, 0, 0); this.cam.updateMatrixWorld();
    this.uLit = { value: 1 }; this.uFace = { value: 1 }; this.uWorld = { value: new THREE.Vector3() }; this.uBias = { value: new THREE.Vector2() }; this.uOwn = { value: new THREE.Vector4() };
    this.rig = new Rig(src);
    const sh = { uLit: this.uLit, uFace: this.uFace, uWorld: this.uWorld, uBias: this.uBias, uOwn: this.uOwn };
    this.sh = sh;
    this.mat = makeMat({ map: src.tex, ...sh });
    this.rig.mesh.material = this.mat;
    // inked contour: the same skinned mesh pushed out along its normals, back faces only
    this.lineMat = makeMat({ map: src.tex, side: THREE.BackSide, line: 0.0045, ...sh });
    this.line = new THREE.SkinnedMesh(this.rig.mesh.geometry, this.lineMat); this.line.bind(this.rig.mesh.skeleton, this.rig.mesh.bindMatrix); this.line.frustumCulled = false;
    this.rig.mesh.parent.add(this.line);
    // pivot (turning round, the canoe's pitch and roll) > inner (offset back) > the model and what it holds
    this.pivot = new THREE.Group(); this.inner = new THREE.Group(); this.pivot.add(this.inner); this.inner.add(this.rig.root); this.scene.add(this.pivot);
    this.trash = [this.mat, this.lineMat];
    this.light = '#fff0c8'; this.shade = '#14223a';     // accepted for parity with the puppets; the shader lights instead
  }
  get lit() { return this.uLit.value > 0.5; }
  set lit(v) { this.uLit.value = v ? 1 : 0; }           // false: plain albedo, for a caller that lights the quad itself
  // where the character stands in the level (for the lantern and campfire light) and which way it faces
  setWorld(x, y, z = 0, facing = 1) { this.uWorld.value.set(x, y, z); this.uFace.value = facing < 0 ? -1 : 1; }
  draw(passes) {
    const r = ART3D.renderer; if (!r) return;
    const prevT = r.getRenderTarget(), prevA = r.getClearAlpha(), prevAuto = r.autoClear; r.getClearColor(this._cc || (this._cc = new THREE.Color()));
    r.autoClear = false; r.setRenderTarget(this.rt); r.setClearColor(0x000000, 0); r.clear(true, true, false);
    if (passes) passes(r); else r.render(this.scene, this.cam);
    r.setRenderTarget(prevT); r.setClearColor(this._cc, prevA); r.autoClear = prevAuto;
  }
  setPivot(x, y) { this.pivot.position.set(x, y, 0); this.inner.position.set(-x, -y, 0); }
  dispose() { this.rt.dispose(); if (this.rig.mesh.skeleton) this.rig.mesh.skeleton.dispose(); for (const m of this.trash) m.dispose && m.dispose(); }
}

// ------------------------------------------------------------------ camper
export class Camper3D extends Actor3D {
  constructor(boatImg) {
    super();
    this.boat = !!boatImg; this.boatImg = boatImg;
    // same metres framing as the puppet canvas (160 px/m, feet line 440/512 down), at twice the pixels
    // (a longer hull than the canoe's, the gondola: a frame wide enough for all of it, so its near side is lit one way end to end)
    const bwP = this.boat ? Math.max(2048, Math.ceil(((boatImg.w || 4.9) / 2 + Math.abs(boatImg.dx || 0) + 0.3) * 640 / 64) * 64) : 1024;
    this.passenger = !!(boatImg && boatImg.passenger); this.seatDX = (boatImg && boatImg.seatDX) || 0; this.seatDY = (boatImg && boatImg.seatDY) || 0;
    // the karst raft (l20_karst.js, boatImg.pole): the camper stands and poles; a taller frame holds the raised pole
    this.poler = !!(boatImg && boatImg.pole);
    this.setup(xmasOn() ? ART3D.xmas.hiker : ART3D.hiker, bwP, this.poler ? 1536 : 1024, 320, bwP / 2, this.poler ? 1300 : 880);   // (X1) outfit 'xmas': the sweater copy
    this.phase = 0; this.gait = 0; this.sit = 0; this.kneel = 0; this.t = 0; this.lantern = 0; this.pad = 0; this.padPh = 0.6; this.look = 0;
    this.lanternPos = [0, 1]; this.blade = [0, 0]; this.bladeWet = false; this.stepped = 0; this.strokeHit = false; this.cold = 0; this.hand = [0, 1];
    this.amp = 0; this.run = 0; this.v = 0; this.bladeSide = 1; this.acc = 0; this.reach = 0; this.lookW = 0; this.lookL = 1;
    this.gaze = new Whim(2.2, 5.5, 2.2); this.fid = { t: 4 + Math.random() * 4, u: 1, kind: 'look', dur: 2 }; this.warm = { t: 3, u: 1 };
    this.turnT = 1; this._dt = 1 / 60; this.hipC = null; this.settleK = new Spring(1);
    this.odo = 0; this.feet = [{ anch: null, x: undefined, lift: 0 }, { anch: null, x: undefined, lift: 0 }]; this.settle = null; this.stillT = 0;
    this.turnU = 1; this.turnPend = false; this.faceL = undefined; this.sitUp = false; this.knUp = false;
    this.pack = { x: 0, v: 0 }; this.petW = 0; this.petPts = null; this.strokeT = 0; this.strokePh = 0;
    this.boatPitch = 0; this.boatRoll = 0; this.pullFrac = Camper3D.PULL; this.padRate = Camper3D.PAD_RATE; this.hp = { x: 0, v: 0 }; this.hr = { x: 0, v: 0 }; this.lastSide = 1;
    const R = this.rig, K = this.K = {};
    K.hips = R.rest('hips').clone();
    K.l1 = Math.hypot(R.rest('shin_R').x - R.rest('thigh_R').x, R.rest('shin_R').y - R.rest('thigh_R').y);
    K.l2 = Math.hypot(R.rest('foot_R').x - R.rest('shin_R').x, R.rest('foot_R').y - R.rest('shin_R').y);
    K.ank = R.rest('foot_R').y; K.ankX = R.rest('foot_R').x - K.hips.x; K.reach = (K.l1 + K.l2) * 0.996;
    K.heel = 0.075; K.ball = 0.13;
    const ang = (a, b) => { const d = R.dir(a, b, null, V); return Math.atan2(d.y, d.x); };
    K.aThigh = ang('thigh_R', 'shin_R'); K.aShin = ang('shin_R', 'foot_R');
    // arms: fold the A-pose down to the sides first (about the forward axis), then swing in the picture plane
    K.arm = {};
    for (const s of ['R', 'L']) {
      const d = R.dir('upper_arm_' + s, 'hand_' + s, null, V), out = Math.atan2(d.z, -d.y), keep = (s === 'R' ? 1 : -1) * 0.13;
      const pre = new THREE.Quaternion().setFromAxisAngle(AX, out - keep);
      const u = R.dir('upper_arm_' + s, 'forearm_' + s, pre, new THREE.Vector3()), f = R.dir('forearm_' + s, 'hand_' + s, pre, new THREE.Vector3());
      const r1 = R.dir('upper_arm_' + s, 'forearm_' + s, null, new THREE.Vector3()), r2 = R.dir('forearm_' + s, 'hand_' + s, null, new THREE.Vector3());
      K.arm[s] = { pre, l1: Math.hypot(u.x, u.y), l2: Math.hypot(f.x, f.y), a1: Math.atan2(u.y, u.x), a2: Math.atan2(f.y, f.x), L1: r1.length(), L2: r2.length(), r1: r1.normalize(), r2: r2.normalize() };
    }
    this.buildLantern();
    if (this.boat) { this.buildBoat(); this.setPivot(0, 0.1); } else this.setPivot(0.06, 0);
    if (xmasOn()) xmasCamper(this);   // (X1) the bobble hat's pompom
    this.pose(); this.render();
  }
  buildLantern() {
    const g = new THREE.Group(), sh = this.sh, add = (geo, col, emis, x, y, z) => { const m = new THREE.Mesh(geo, makeMat({ flat: 1, col, emis, ...sh })); m.position.set(x, y, z || 0); g.add(m); this.trash.push(m.material, geo); return m; };
    const dark = [0.16, 0.14, 0.13];
    add(new THREE.TorusGeometry(0.03, 0.006, 6, 14), dark, 0, 0, -0.035);                       // bail
    add(new THREE.CylinderGeometry(0.022, 0.05, 0.035, 10), dark, 0, 0, -0.085);                // cap
    add(new THREE.CylinderGeometry(0.043, 0.043, 0.13, 12), [1.0, 0.80, 0.44], 1, 0, -0.165);   // glass, glowing
    add(new THREE.CylinderGeometry(0.012, 0.018, 0.07, 8), [1.0, 0.97, 0.86], 1, 0, -0.175, 0.0); // flame core
    add(new THREE.CylinderGeometry(0.052, 0.058, 0.03, 10), dark, 0, 0, -0.245);                // base
    for (const a of [0.6, 2.2, 3.8, 5.4]) add(new THREE.CylinderGeometry(0.0045, 0.0045, 0.135, 4), dark, 0, Math.cos(a) * 0.046, -0.165, Math.sin(a) * 0.046);
    g.visible = false; this.lanternG = g; this.inner.add(g);
  }
  // ---- the karst raft's bamboo pole (gated on boatImg.pole = {tex, L, th, deck, depth}): a painted cut-out laid along the shaft,
  // the top end at x 0, the wet tip at x L
  buildPole() {
    const pl = this.boatImg.pole, geo = new THREE.PlaneGeometry(pl.L, pl.th || 0.055); geo.translate(pl.L / 2, 0, 0);
    const m = new THREE.Mesh(geo, makeMat({ map: pl.tex, flat: 2, blend: true, ...this.sh })); m.matrixAutoUpdate = false; m.renderOrder = 3; m.frustumCulled = false;
    this.pole = m; this.inner.add(m); this.trash.push(geo, m.material);
    this.poleTip = [0.42, -1]; this.poleWet = true; this.poleHit = false; this.poleThrust = 0; this.poleSeg = 0;
    this.poleUpdate({}, 0);
  }
  // one stroke: plant (the tip goes down beside the raft to the river bed), push (the tip holds on the bed while the raft slides on: the
  // hands go down the pole and the body leans into it), recover (the pole is drawn up out of the water and swung forward, dripping).
  // s.paddling: poling wanted; s.poleV: the raft's speed (m/s); s.poleAim: [x, y] where the tip should reach (character space), with
  // s.poleAimW (0..1) easing it in (hooking something out of the water, handing something across on the tip)
  poleUpdate(s, dt) {
    const P = this.pk || (this.pk = { seg: 0, u: 1, tipX: 0.42, tip: [0.42, -1, 0.62], g: [0.3, 1.42, 0.3], lean: 0.06, hx: -0.04, dip: 0, heel: 0, aimW: 0, thrust: 0, tipY: 0 });
    const pl = this.boatImg.pole, k = Camper3D.POLE, Wy = -(this.lift || 0), bed = Wy - (pl.depth || 1.05), v = Math.max(0, +s.poleV || 0), go = !!s.paddling;
    // (karst owner pass: grips kept in front of the chest; window.__poleDbg overrides them in a test)
    const DB = typeof window !== 'undefined' && window.__poleDbg, G0 = (DB && DB.G0) || [0.21, 1.17, 0.12], G1 = (DB && DB.G1) || [0.37, 1.06, 0.14], GU = (DB && DB.GU) || [0.23, 1.32, 0.12], o = [0, 0, 0];
    const prevY = P.tip[1];
    if (P.seg === 0) { if (P.u < 1) P.u = Math.min(1, P.u + dt / k.plant); else if (go) { P.seg = 1; P.u = 0; P.tipX = P.tip[0]; } }
    else if (P.seg === 1) { P.tipX -= v * dt; P.u = Math.min(1, P.u + dt * Math.max(1 / k.push, v / k.travel)); if (P.u >= 1 || P.tipX < -k.reachBack) { P.seg = 2; P.u = 0; P.s0 = { tip: P.tip.slice(), g: P.g.slice(), lean: P.lean, hx: P.hx, dip: P.dip, heel: P.heel }; } }
    else { P.u = Math.min(1, P.u + dt / k.rec); if (P.u >= 1) { P.seg = 0; P.u = 0; } }
    const u = P.u, e = sstep(0, 1, u);
    let tip, g, lean, hx, dip, heel;
    if (P.seg === 0) { tip = [lerp(0.5, 0.42, e), lerp(Wy + 0.12, bed, sstep(0, 0.85, u)), 0.62]; g = G0; lean = 0.06; hx = -0.04; dip = 0.012 * Math.sin(Math.PI * u); heel = 0; }
    else if (P.seg === 1) { tip = [P.tipX, bed, 0.62]; g = [lerp(G0[0], G1[0], e), lerp(G0[1], G1[1], e), lerp(G0[2], G1[2], e)]; lean = lerp(0.06, 0.4, e); hx = lerp(-0.04, 0.1, e); dip = lerp(0, 0.07, e); heel = sstep(0.4, 1, u); }
    else {
      const a = P.s0; keyed([[0, a.tip[0], a.tip[1], 0.62], [0.3, a.tip[0] * 0.72 + 0.08, Wy + 0.05, 0.62], [0.66, 0.22, Wy + 0.32, 0.6], [1, 0.5, Wy + 0.12, 0.62]], u, o); tip = o.slice();
      keyed([[0, a.g[0], a.g[1], a.g[2]], [0.45, GU[0], GU[1], GU[2]], [1, G0[0], G0[1], G0[2]]], u, o); g = o.slice();
      lean = lerp(a.lean, 0.06, e); hx = lerp(a.hx, -0.04, e); dip = lerp(a.dip, 0, e); heel = lerp(a.heel, 0, sstep(0, 0.5, u));
    }
    // reaching out with the tip to a point the chapter gives
    const aw = P.aimW = lerp(P.aimW, s.poleAim ? clamp(s.poleAimW !== undefined ? +s.poleAimW : 1, 0, 1) : 0, ease(dt, 4.5));
    if (s.poleAim) P.aim = [s.poleAim[0], s.poleAim[1]];
    if (aw > 0.001 && P.aim) {
      const ga = [0.3, 1.28, 0.12], w = sstep(0, 1, aw);
      tip = [lerp(tip[0], P.aim[0], w), lerp(tip[1], P.aim[1], w), lerp(tip[2], 0.55, w)]; g = [lerp(g[0], ga[0], w), lerp(g[1], ga[1], w), lerp(g[2], ga[2], w)];
      lean = lerp(lean, 0.16, w); hx = lerp(hx, 0.03, w); dip = lerp(dip, 0.035, w); heel = lerp(heel, 0, w);
    }
    Object.assign(P, { tip, g, lean, hx, dip, heel });
    P.thrust = P.seg === 1 ? Math.sin(Math.PI * u) * (1 - aw) : 0;
    this.poleThrust = P.thrust; this.poleSeg = P.seg; this.poleU = u;
    this.poleHit = prevY > Wy && tip[1] <= Wy;                       // the tip goes in (a splash)
    this.poleOut = prevY <= Wy && tip[1] > Wy;                        // the tip comes out (drips)
    this.strokeHit = false; this.stepped = 0; this.pad = 0;
    // the raft answers the push: its bow lifts a little and it rolls toward the pole
    this.boatPitch = swing(this.hp, 0.012 * P.thrust, 6, 0.8, dt) + (s.ground || 0);
    this.boatRoll = swing(this.hr, 0.008 * P.thrust, 4.5, 0.35, dt);
  }
  // standing on the deck: feet apart, the near foot forward; the hips go forward and down with the push
  poleStance(K, breath) {
    const P = this.pk, D = this.boatImg.pole.deck || 0.2, hx = P.hx, jy = D + K.ank + K.reach * 0.995 - 0.05 - P.dip + breath * 0.004;
    const fN = [hx + 0.2 - 0.04 * P.heel, D + K.ank, 0.05, 0], fF = [hx - 0.3 - 0.02 * P.heel, D + K.ank + 0.025 * P.heel, -0.3 * P.heel, 0];
    const lean = P.lean;
    return { hx, jy, lean: lean * 0.55, sLean: lean * 0.85, cLean: lean + breath * 0.01, bYaw: -0.26 - 0.08 * P.heel, bRoll: 0.02, fN, fF };
  }
  // both hands on the shaft; the far (left) hand crosses the chest to the upper grip. Returns [near hand, far hand]
  poleArms(R, K) {
    const P = this.pk, L = this.boatImg.pole.L, sR = R.pos('upper_arm_R', Vn()), sL = R.pos('upper_arm_L', Vn());
    const tip = Vn(P.tip[0], P.tip[1], P.tip[2]), g = Vn(P.g[0], P.g[1], P.g[2]);
    const d = Vn().copy(g).sub(tip); let dl = d.length(); d.normalize();
    if (dl > L - 0.35) { tip.copy(g).addScaledVector(d, -(L - 0.35)); dl = L - 0.35; }
    const top = Vn().copy(tip).addScaledVector(d, L);
    const reach = (s, sh, gp) => {
      const A = K.arm[s], gg = Vn().copy(gp), to = Vn().copy(gg).sub(sh), gl = to.length() || 1e-4; gg.addScaledVector(to, -((typeof window !== 'undefined' && window.__poleDbg && window.__poleDbg.palm) || -0.025) / gl);   // (the shaft runs through the palm: these mitten hands read as holding it)
      const n = Vn().copy(gg).sub(sh), dist = clamp(n.length(), 0.14, A.L1 + A.L2 - 0.004); n.normalize();
      const a = (A.L1 * A.L1 - A.L2 * A.L2 + dist * dist) / (2 * dist), h = Math.sqrt(Math.max(0, A.L1 * A.L1 - a * a));
      const DB = typeof window !== 'undefined' && window.__poleDbg, pv = DB && DB[s === 'R' ? 'pR' : 'pL'], pole = pv ? Vn(pv[0], pv[1], pv[2]) : s === 'R' ? Vn(-0.3, -1, 0.6) : Vn(-0.5, -0.6, -1); pole.addScaledVector(n, -pole.dot(n)).normalize();
      const el = Vn().copy(sh).addScaledVector(n, a).addScaledVector(pole, h), u1 = Vn().copy(el).sub(sh).normalize(), u2 = Vn().copy(sh).addScaledVector(n, dist).sub(el).normalize();
      const q1 = Q().setFromUnitVectors(A.r1, u1), q2 = qm(Q().setFromUnitVectors(Vn().copy(A.r2).applyQuaternion(q1), u2), q1);
      R.rot('upper_arm_' + s, q1); R.rot('forearm_' + s, q2);
      // (the fist turned across the shaft, pointing forward and a little down, as a hand closed round a pole does; not along the forearm)
      const hd = (DB && DB.hd) || [1, -0.25, 0], hv = Vn(hd[0], hd[1], hd[2]).normalize(), roll = DB && DB.roll !== undefined ? DB.roll : 0;
      const qh = qm(Q().setFromAxisAngle(hv, roll), Q().setFromUnitVectors(A.r2, hv));
      // (index 4: the palm centre in 3D, a palm's length along the fist from the wrist: the pole is laid through it)
      const palm = Vn().copy(sh).addScaledVector(n, dist).addScaledVector(hv, DB && DB.hp !== undefined ? DB.hp : 0.09);
      return [sh.x + n.x * dist, sh.y + n.y * dist, 0, qh, palm];
    };
    // a hand that cannot reach its grip slides along the shaft toward the other hand: it never lets go of the pole
    const grip = (s, sh, s0, s1) => { const A = K.arm[s], lim = A.L1 + A.L2 + 0.06; let bt = s1, bd = 1e9; for (let i = 0; i <= 24; i++) { const t = s0 + (s1 - s0) * i / 24, dd = Vn().copy(g).addScaledVector(d, t).distanceTo(sh); if (dd <= lim) { bt = t; break; } if (dd < bd) { bd = dd; bt = t; } }
      const k = 'gs' + s; P[k] = P[k] === undefined ? bt : P[k] + (bt - P[k]) * 0.3; return Vn().copy(g).addScaledVector(d, P[k]); };
    const DB = typeof window !== 'undefined' && window.__poleDbg, plo = this.boatImg.pole, gl = (DB && DB.gL) || plo.gL || [0.14, 0.06], gr = (DB && DB.gR) || plo.gR || [0.0, 0.06];
    // (karst r23, owner: "he does it with two hands but lets it go with one hand for the last bit") pl.release: the upper (far) hand lets
    // go late in the push, hangs free at his side, and takes the shaft again as the pole comes up in the recovery; rw: how far it has let go
    // (karst r24, owner: the reaching left hand went up through his head and warped on the pull) pl.oneHand: he poles with the near hand
    // alone; the far arm hangs at his far side, behind his body, and never takes the shaft
    const one = !!plo.oneHand, rw = one ? 1 : plo.release ? (P.seg === 1 ? sstep(0.6, 0.85, P.u) : P.seg === 2 ? 1 - sstep(0.2, 0.55, P.u) : 0) * (1 - sstep(0, 0.3, P.aimW || 0)) : 0;
    const gpL0 = grip('L', sL, gl[0], gl[1]), free = one ? Vn(sL.x - 0.03, sL.y - 0.5, sL.z - 0.05) : Vn(sL.x + 0.1, sL.y - 0.5, sL.z + 0.06), gpL = rw > 0 ? Vn().copy(gpL0).lerp(free, sstep(0, 1, rw)) : gpL0;
    const gpR = grip('R', sR, gr[0], gr[1]), far = reach('L', sL, gpL), hand = reach('R', sR, gpR);
    this.poleRelease = rw;
    // (test only: window.__poleDbg.rec records the shoulders, grips, wrists and arm lengths of the last frame)
    if (DB && DB.rec) DB.out = { sL: sL.toArray(), sR: sR.toArray(), gL: gpL.toArray(), gR: gpR.toArray(), wL: far.slice(0, 2), wR: hand.slice(0, 2), tip: tip.toArray(), top: top.toArray(), aL: [K.arm.L.L1, K.arm.L.L2], aR: [K.arm.R.L1, K.arm.R.L2] };
    this.uBias.value.set(0, 0.3);
    // the pole is driven by the hands: its line runs through both palm centres (a hair in front of them, so it crosses the fists),
    // from a hand's breadth above the top hand down into the river; while the tip reaches for something (the hat) the planned line wins
    { const pR = hand[4], pL2 = far[4], dd = Vn().copy(pL2).sub(pR); if (rw > 0.001) { const dp = Vn().copy(d); if (dd.length() > 0.04) { dd.normalize(); if (dd.y < 0) dd.multiplyScalar(-1); } else dd.copy(dp); dd.lerp(dp, sstep(0, 0.6, rw)).multiplyScalar(0.5); }
      if (dd.length() > 0.04) { dd.normalize(); if (dd.y < 0) dd.multiplyScalar(-1);
        // (the tip keeps the stroke's own height: planted on the bed in the push, lifted clear of the water in the swing forward; the shaft
        // lies just in front of the body and both fists, and just behind the near side of the raft, which hides it below the deck)
        if (dd.y < 0.3) { dd.y = 0.3; dd.normalize(); }
        const zP = DB && DB.pz !== undefined ? DB.pz : Camper3D.HULL_Z - 0.04, k2 = Vn().copy(pR).addScaledVector(dd, (tip.y - pR.y) / dd.y); k2.z = zP; const t2 = Vn().copy(k2).addScaledVector(dd, L);
        const w = 1 - sstep(0, 0.3, P.aimW || 0); top.lerp(t2, w); tip.lerp(k2, w); } }
    const X = Vn().copy(tip).sub(top).normalize(), Y = Vn(-X.y, X.x, 0); if (Y.lengthSq() < 1e-6) Y.set(0, 1, 0); Y.normalize(); const Z = Vn().crossVectors(X, Y);
    // (the pole is drawn over the camper, in front of both fists and the body; below the deck its line is cut at the near logs' top edge,
    // which reads exactly as the shaft passing down behind them into the river)
    { const cutY = this.boatImg.pole.cut !== undefined ? this.boatImg.pole.cut : (this.boatImg.pole.deck || 0.2) - 0.02, dy = top.y - tip.y, vis = dy > 1e-3 && tip.y < cutY ? clamp((top.y - cutY) / dy, 0.05, 1) : 1;
      this.pole.material.depthTest = false; this.pole.renderOrder = 3; X.multiplyScalar(vis); }
    this.pole.matrix.makeBasis(X, Y, Z).setPosition(top); this.pole.matrixWorldNeedsUpdate = true;
    // (where it meets the water: the splash and the drips; while reaching, the tip itself)
    { const Wy = -(this.lift || 0), dy = top.y - tip.y, u = dy > 1e-3 ? clamp((top.y - Wy) / dy, 0, 1) : 1, wx = top.x + (tip.x - top.x) * u, aw2 = sstep(0, 0.3, P.aimW || 0);
      this.poleTipW = [lerp(wx, tip.x, aw2), lerp(Wy, tip.y, aw2)]; }
    this.poleTip = this.poleTipW; this.poleTop = [top.x, top.y]; this.poleWet = tip.y < -(this.lift || 0); this.blade = [tip.x, -(this.lift || 0)];
    return [hand, far];
  }
  buildBoat() {
    const im = this.boatImg, sh = this.sh;
    const t = new THREE.CanvasTexture(im); t.premultiplyAlpha = true; t.colorSpace = THREE.NoColorSpace; t.generateMipmaps = false; t.minFilter = t.magFilter = THREE.LinearFilter;
    const bw = im.w || 4.9, bh = bw * im.height / im.width, hdx = im.dx || 0;
    // the painted hull stands on the near gunwale's plane: what is inside the canoe or beyond it is hidden by depth,
    // the paddle and hands outside the near gunwale stay in front
    const hull = new THREE.Mesh(new THREE.PlaneGeometry(bw, bh), makeMat({ map: t, flat: 2, blend: true, ...sh }));
    // im.top: the painting's top edge above the waterline (taller with its upswept ends)
    hull.position.set(hdx, (im.top || 0.62) - bh / 2, Camper3D.HULL_Z); hull.renderOrder = 2; this.hull = hull; this.inner.add(hull);
    if (im.full) {
      // boatImg is only the near side of the hull (the world draws the whole painted canoe behind the camper and Moss): the full
      // hull stands here in depth only, on the far gunwale's plane, so a far-side paddle still goes down behind the canoe
      const ft = new THREE.CanvasTexture(im.full); ft.premultiplyAlpha = true; ft.colorSpace = THREE.NoColorSpace; ft.generateMipmaps = false; ft.minFilter = ft.magFilter = THREE.LinearFilter;
      const back = new THREE.Mesh(new THREE.PlaneGeometry(bw, bh), makeMat({ map: ft, flat: 2, ...sh })); back.material.colorWrite = false;
      back.position.set(hdx, (im.top || 0.62) - bh / 2, Camper3D.HULL_ZB); back.renderOrder = -1; this.inner.add(back); this.trash.push(ft, back.material, back.geometry);
    }
    this.PL = 1.16;
    let pm;
    if (ART3D.paddle) {
      // the painted paddle: grip at the left end of the image, blade at the right
      const im = ART3D.paddle.image, ph = this.PL * im.height / im.width * 1.04, geo = new THREE.PlaneGeometry(this.PL * 1.04, ph); geo.translate(this.PL * 0.5, 0, 0);
      pm = new THREE.Mesh(geo, makeMat({ map: ART3D.paddle, flat: 2, blend: true, ...sh })); this.trash.push(geo, pm.material);
    } else {
      pm = new THREE.Group(); const mk = (geo, col) => { const m = new THREE.Mesh(geo, makeMat({ flat: 1, col, ...sh })); this.trash.push(geo, m.material); pm.add(m); return m; };
      mk(new THREE.BoxGeometry(this.PL - 0.3, 0.03, 0.03), [0.73, 0.55, 0.35]).position.x = (this.PL - 0.3) / 2; mk(new THREE.BoxGeometry(0.36, 0.13, 0.022), [0.63, 0.29, 0.2]).position.x = this.PL - 0.18;
    }
    pm.matrixAutoUpdate = false; this.paddle = pm; this.inner.add(pm); pm.visible = !this.passenger;   // a passenger (the gondola) holds no paddle
    if (this.poler) { pm.visible = false; this.buildPole(); }
    this.trash.push(t, hull.material, hull.geometry);
    // nothing is drawn below the waterline (the game mirrors the texture for the reflection). im.lift: the world floats the canoe
    // that high, so in this frame the water stands lift below the hull's painted waterline row (y 0)
    this.lift = im.lift || 0;
    const y0 = Math.round(this.H - this.OY + (0.02 - this.lift) * this.S);
    this.rt.scissor.set(0, y0, this.W, this.H - y0); this.rt.scissorTest = true;
  }
  // s: {dt, speed (m/s along facing, >= 0), sit, kneel, lantern, paddling, lookUp}
  //  + optional {reach, lookAt, face (+1/-1: the facing the game wants; the turn is animated),
  //              pet {neck: [x, y], back: [x, y]} (the dog's petting points: world x offset and height from the camper's feet)}
  update(s) {
    const dt = s.dt; this.t += dt; this._dt = dt;
    this.awayW = s.away || 0;   // (india, gated: only l25_india.js passes it) turned to walk away from the camera, read in pose()
    if (s.toCamC) this.awayW = -clamp(+s.toCamC, 0, 0.75);   // (own1218, gated: only l36_xworld.js passes s.toCamC 0..0.75) turned toward the camera instead
    const sp = this.sp || (this.sp = { sit: new Spring(this.sit), kneel: new Spring(this.kneel), lantern: new Spring(this.lantern), reach: new Spring(this.reach), look: new Spring(this.look), lookW: new Spring(this.lookW), pad: new Spring(this.pad), pet: new Spring(0), trail: new Spring(0) });
    const vRaw = this.boat ? 0 : Math.max(0, s.speed || 0), v0 = this.v;
    this.v = lerp(this.v, vRaw, ease(dt, 20));
    this.acc = lerp(this.acc, (this.v - v0) / Math.max(dt, 1e-3), ease(dt, 9));
    this.odo += vRaw * dt;
    // turning round: the game mirrors the quad at once, so the model starts turned away and swings round through facing the camera
    const want = this.boat ? 1 : (s.face !== undefined ? (s.face < 0 ? -1 : 1) : this.uFace.value);
    if (this.faceL === undefined) this.faceL = want;
    if (want !== this.faceL && this.turnEase && this.turnPend) { this.faceL = want; this.turnU = 1; this.turnT = 9; this.turnPend = false; }   // (turnEase, gated: see Dog3D)
    if (want !== this.faceL) { this.faceL = want; this.turnU = 0; this.turnT = 0; this.turnPend = true; for (const F of this.feet) F.anch = null; this.settle = null; }
    if (this.turnPend && this.sit < 0.3 && this.kneel < 0.3) this.turnPend = false;
    // the head leads by 0.06 s, then the body pivots
    if (!this.turnPend && this.turnU < 1) { this.turnT += dt; this.turnU = clamp((this.turnT - 0.06) / Camper3D.TURN, 0, 1); }
    this.turning = this.turnPend || this.turnU < 1;
    // state weights on critically damped springs; the pose stages each move from them
    const tSit = s.sit ? 1 : 0, tKn = s.kneel && !this.turning ? 1 : 0;
    if (tSit !== this._tSit) { this.sitUp = tSit < sp.sit.x; this._tSit = tSit; }
    if (tKn !== this._tKn) { this.knUp = tKn < sp.kneel.x; this._tKn = tKn; }
    // (x1c16, gated: only l36_xworld.js sets this.knEase (1/s)) the kneel's down/up stage curves blend over time when it turns round mid-way (a short crouch let go at ~0.7 lifted the hips 3 cm and threw the torso in one frame)
    if (this.knEase > 0) this.kUpW = lerp(this.kUpW === undefined ? (this.knUp ? 1 : 0) : this.kUpW, this.knUp ? 1 : 0, ease(dt, this.knEase));
    this.sit = clamp(sp.sit.step(tSit, 5, dt), 0, 1); this.kneel = clamp(sp.kneel.step(tKn, tKn ? 7 : 4.5, dt), 0, 1);
    this.lantern = clamp(sp.lantern.step(s.lantern ? 1 : 0, 4, dt), 0, 1);
    this.reach = clamp(sp.reach.step(s.reach === true ? 1 : +s.reach || 0, 10, dt), 0, 1);
    // optional: the near hand up overhead (s.reachUp 0..1: to catch something, to hand it up), or waving (s.wave)
    this.upW = lerp(this.upW || 0, clamp(+s.reachUp || 0, 0, 1), ease(dt, 7));
    // (lavender) optional s.reachUpH 0..1: the raised hand flung out and up in front of him (a joyful wave), clear of the face and the hat
    this.upH = lerp(this.upH || 0, clamp(+s.reachUpH || 0, -0.4, 1.2), ease(dt, 9));
    // (x1c16, gated: only l36_xworld.js passes s.waveK 0..1: the wave's own ramp; switched on at 1 the hand set off at full speed)
 this.waveW = lerp(this.waveW || 0, s.waveK !== undefined ? clamp(+s.waveK || 0, 0, 1) : s.wave ? 1 : 0, ease(dt, s.waveK !== undefined ? 12 : 5));
    this.look = clamp(sp.look.step(s.lookUpK !== undefined ? clamp(+s.lookUpK || 0, 0, 1) : s.lookUp ? 1 : 0, 2.2, dt), 0, 1);   // (X2b, optional: only l35_xsleigh.js passes lookUpK 0..1: how far up)
    this.doze = lerp(this.doze || 0, clamp(+s.doze || 0, 0, 1), ease(dt, s.doze ? 1.2 : 2.2));     // optional: asleep where he sits, head dropped
    this.windS = lerp(this.windS || 0, clamp(+s.wind || 0, -1, 1) * (1 + clamp(+s.gustW || 0, 0, 1)), ease(dt, s.gustW ? 6 : 2.5));   // (lavender s.gustW 0..1: a gust's hard whip on top)                  // optional: wind in world x (+ blows to the right); the scarf streams with it
    this.steps = typeof s.steps === 'function' ? s.steps : null;                                      // optional: floor height (m) under a point dx (world m) from the feet, relative to them (stairs)
    // optional s.stairLift (clock r14): 0..1 scales how early the swinging foot rises to the next tread and its 6 cm hop; 1 = unchanged
    this.stairLift = s.stairLift !== undefined ? clamp(+s.stairLift, 0, 1) : 1;
    this.leanIn = lerp(this.leanIn || 0, clamp(+s.lean || 0, -0.4, 0.4), ease(dt, 3));               // optional: extra forward lean (radians), e.g. into a gale
    // (x1c2, gated: only l34_xworkshop.js passes s.stoop) kneeling, the chest bent further forward over the front knee (radians)
    this.stoop = lerp(this.stoop || 0, clamp(+s.stoop || 0, 0, 0.6), ease(dt, 5));
    // optional s.bench (with s.sit, clouds): sitting on a seat this high (m) above the feet's floor: the hips on the seat, sitting up,
    // knees bent, the boots on the floor in front (0 = the sit-on-the-ground pose)
    this.benchH = clamp(+s.bench || 0, 0, 0.7);
    // optional s.palmUp (0..1, clouds): the near hand turned palm up and flat, as if something rests on it (a cup); default off
    this.palmW = lerp(this.palmW || 0, clamp(+s.palmUp || 0, 0, 1), ease(dt, 8));
    // optional s.grip (0..1, karst poler only): both mitten hands close into fists (the model's 'grip' shape key); default 0, nothing changes
    { const mi = this.rig && this.rig.mesh && this.rig.mesh.morphTargetDictionary, gk = mi ? mi.grip : undefined;
      if (gk !== undefined) { this.gripW = lerp(this.gripW || 0, clamp(+s.grip || 0, 0, 1), dt ? ease(dt, 6) : 1); this.rig.mesh.morphTargetInfluences[gk] = this.gripW;
        // (the ink pass is its own mesh on the same geometry: it closes its hands too, or the open hands' dark shell showed round the fists)
        if (this.line && this.line.morphTargetInfluences) this.line.morphTargetInfluences[gk] = this.gripW; } }
    // optional (egypt): s.boatSeat {hy, fx, fy}, a passenger sitting up on a thwart (see the boat block in pose()); nothing changes without it
    this.bseat = s.boatSeat && typeof s.boatSeat === 'object' ? s.boatSeat : null;
    // optional (lavender): s.bike, a bicycle ridden: seat, pedals, grips (see the bike block in pose()); nothing changes without it
    this.bike = s.bike && typeof s.bike === 'object' && s.bike.bb ? s.bike : null;
    // optional (rio): s.glide, hanging under a hang glider (see glidePose); nothing changes without it
    this.glide = s.glide && typeof s.glide === 'object' ? s.glide : null;
    // optional (lanterns, gated: only l32_lanterns.js passes it): s.hold2 {w 0..1, n [dx, dy], f [dx, dy]}: both wrists to these points,
    // each given from its own shoulder in this rig's frame (holding a sky lantern up by its rim); nothing changes without it
    this.hold2 = s.hold2 && typeof s.hold2 === 'object' && s.hold2.n && s.hold2.f ? s.hold2 : null;
    if (!this.glide && this.glR) { this.glR = null; this.setPivot(0.06, 0); }
    if (this.hnM) for (const m of this.hnM) m.visible = !!(this.glide && this.glide.harness);
    const la = typeof s.lookAt === 'number' && isFinite(s.lookAt);
    this.lookW = clamp(sp.lookW.step(la ? 1 : 0, 6, dt), 0, 1); if (la) this.lookL = s.lookAt * this.faceL;
    // petting: the dog's neck and back in the camper's own frame; one stroke along the back every 1.1 s
    const pt = s.pet && s.pet.neck && s.pet.back ? s.pet : null;
    if (pt) this.petPts = { neck: [pt.neck[0] * this.faceL, pt.neck[1]], back: [pt.back[0] * this.faceL, pt.back[1]], face: pt.face ? [pt.face[0] * this.faceL, pt.face[1]] : null };
    this.petW = clamp(sp.pet.step(pt && !this.turning ? 1 : 0, 6, dt), 0, 1);
    // canoe: a hand trailed in the water over the near gunwale (s.trail: true while it lasts); eased in and out
    this.trailW = this.boat ? clamp(sp.trail.step(s.trail ? 1 : 0, 4.5, dt), 0, 1) : 0;
    if (this.petW > 0.01) this.strokeT += dt; else this.strokeT = 0;
    this.strokePh = frac(this.strokeT / 1.1);
    // idle life: where the eyes wander, and a small fidget every 5-10 s
    const still = this.amp < 0.06 && !this.boat, plain = still && !s.sit && !s.kneel && this.reach < 0.1 && !this.turning;
    this.gaze.step(dt, () => pickOf(still ? [[0, 0], [0, 0], [-0.08, -0.3], [-0.85, 0.02], [-0.5, -0.12], [0.12, 0.2], [-0.25, 0.1]] : [[0, 0], [0, 0], [0, 0], [-0.3, -0.06], [-0.1, -0.16]]), this.sit > 0.5 ? 0.6 : 1);
    const f = this.fid;
    if (f.u < 1) f.u = Math.min(1, f.u + dt / f.dur); else if (plain) { f.t -= dt; if (f.t <= 0) { f.t = 5 + Math.random() * 5; f.u = 0; f.kind = pickOf(this.lantern > 0.3 ? ['look', 'brow2'] : ['straps', 'rub', 'brow', 'look']); f.dur = (f.kind === 'look' ? 2.6 : 2.1) * (0.6 + 0.8 * Math.random()); } }
    // (x1c16, gated by this.knEase: l36_xworld.js only) a fidget cut short fades out over 0.4 s instead of being dropped (the hand fell ~19 cm in a frame)
    if (this.knEase > 0) { if (!plain && f.u < 1 && f.fw === undefined) f.fw = 1; if (f.fw !== undefined) { f.fw = Math.max(0, f.fw - dt / 0.4); if (f.u >= 1 || f.fw <= 0) { f.u = 1; f.fw = undefined; } } }
    else if (!plain && f.u < 1) f.u = Math.min(1, f.u + dt * 3);          // drop it at once when the walk starts
    // (on a bicycle: no fidgets with the hands, they stay on the grips)
    if (this.bike && this.bike.w > 0.2) { if (f.u < 1) f.u = Math.min(1, f.u + dt * 3); f.t = Math.max(f.t, 2); }
    const wm = this.warm;
    if (wm.u < 1) wm.u = Math.min(1, wm.u + dt / 3.4); else if (this.sit > 0.9 && !s.lookUp && this.petW < 0.1 && !(this.doze > 0.3)) { wm.t -= dt; if (wm.t <= 0) { wm.t = 4 + Math.random() * 5; wm.u = 0; } }
    if (this.poler) this.poleUpdate(s, dt);
    else if (this.boat) {
      // releasing at speed: the blade is left trailing in the water as a brace and the torso leans back
      this.brace = lerp(this.brace || 0, s.brace && !s.paddling ? 1 : 0, ease(dt, 6));
      this.pad = clamp(sp.pad.step((s.paddling || s.brace) && !this.passenger ? 1 : 0, 3.5, dt), 0, 1);
      const prev = this.padPh, PULL = Camper3D.PULL;
      // a press starts with a pull: a recovery that was resting is hurried through to the catch
      if (s.paddling && !this.wasPaddling && frac(this.padPh) > PULL) this.hurry = true;
      this.wasPaddling = !!s.paddling;
      if (!this.passenger && (s.paddling || frac(this.padPh) < PULL + 0.02)) this.padPh += dt * Camper3D.PAD_RATE * (this.hurry ? 3.2 : 1);
      if (this.hurry && frac(this.padPh) < PULL) this.hurry = false;
      this.strokeHit = frac(prev) > 0.9 && frac(this.padPh) < 0.2;
      this.stepped = 0;
      // the hull answers the stroke: the bow lifts a little with each surge, it rolls towards the paddle while the blade
      // pulls, and rocks once when the paddle changes sides
      const p = frac(this.padPh), th = (p < PULL ? Math.sin(Math.PI * p / PULL) : 0) * this.pad;
      if (this.bladeSide !== this.lastSide) { this.hr.v += 0.06 * this.bladeSide; this.lastSide = this.bladeSide; }
      this.boatPitch = swing(this.hp, 0.03 * th, 6, 0.8, dt) + (s.ground || 0);   // s.ground: the bow lifted by a beach it runs onto
      this.boatRoll = swing(this.hr, 0.022 * th * this.bladeSide, 4.5, 0.35, dt);
    } else {
      this.gait = lerp(this.gait, clamp(vRaw / 2.4, 0, 1.6), ease(dt, 8));
      this.run = lerp(this.run, sstep(2.7, 3.5, vRaw), ease(dt, 6));
      // stopping: the step under way is finished first (the planted foot is held where it stands), then the stride shrinks
      const duty = this.duty(this.v), inSt = (p) => frac(p) < duty, both = inSt(this.phase) && inSt(this.phase + 0.5);
      const ampT = sstep(0.05, 0.6, vRaw);
      this.amp = lerp(this.amp, ampT, ease(dt, ampT > this.amp ? 8 : both ? 7 : 0.4));
      const prev = this.phase;
      let rate = vRaw / this.cycle(Math.max(this.v, 0.3));
      if (vRaw < 0.3 && !both && this.amp > 0.03) rate = Math.max(rate, 1.5);
      this.phase += dt * rate;
      this.stepped = Math.floor(prev * 2) !== Math.floor(this.phase * 2) && this.amp > 0.3 ? 1 : 0;
      // standing: after a moment, a foot that ended up far from an easy stance takes one small settling step
      const idleNow = vRaw < 0.05 && this.amp < 0.15 && both && !this.turning;
      this.stillT = idleNow ? this.stillT + dt : 0;
      if (this.settle) {
        this.settle.u += dt / this.settle.dur;
        if (this.settle.u >= 1) { const F = this.feet[this.settle.i]; F.anch = this.odo + this.settle.to; F.x = this.settle.to; this.settle = null; this.stepped = 1; }
      } else if (this.stillT > 0.2 && this.sit < 0.05 && this.kneel < 0.05) {
        const K = this.K, tg = [K.ankX + 0.035 + 0.07, K.ankX - 0.035 - 0.05];
        let bi = -1, be = 0.06;
        for (let i = 0; i < 2; i++) { const F = this.feet[i]; if (F.x === undefined) continue; const e = Math.abs(F.x - tg[i]); if (e > be) { be = e; bi = i; } }
        if (bi >= 0) this.settle = { i: bi, from: this.feet[bi].x, to: tg[bi], u: 0, dur: 0.3 + be * 0.4 };
      }
      // the pack swings forward when the walk stops (and back when it starts), then settles
      swing(this.pack, clamp(-this.acc * 0.025, -0.28, 0.28) * (1 - this.sit) * (1 - this.kneel), 10, 0.32, dt);
    }
    // (lavender: on the bicycle no settling steps, no footsteps)
    if (this.bike && this.bike.w > 0.2) { this.stepped = 0; this.settle = null; this.stillT = 0; }
    this.pose(); this.render();
  }
  // ground covered by one full cycle (two steps). The planted foot travels back exactly as fast as the ground.
  // (A walk up to about 2.6 m/s, both feet down for a moment at every step; then a run with both feet in the air between steps.)
  duty(v) { return v < 2.6 ? lerp(0.64, 0.56, sstep(0.8, 2.4, v)) : lerp(0.56, 0.34, sstep(2.6, 3.6, v)); }
  sweep(v) { return Math.min(0.3 + 0.13 * v, 0.6); }
  cycle(v) { return this.sweep(v) / this.duty(v) * Camper3D.STRIDE; }
  // ankle target of one leg at cycle position p: [x, y, footPitch, air(0..1)]
  foot(p, off) {
    const K = this.K, amp = this.amp, run = this.run, v = this.v;
    p = frac(p);
    const duty = this.duty(v), sw = this.sweep(v) * amp, c = K.ankX + off - 0.07 * run * amp, af = c + sw * 0.5, ab = c - sw * 0.5;
    const ts = lerp(0.3, 0.12, run) * amp, to = lerp(0.62, 0.95, run) * amp;
    const place = (cx, pitch) => {           // foot rolls over the heel (toes up) or the ball (heel up); the contact point stays put
      const piv = pitch > 0 ? cx - K.heel : cx + K.ball, dx = cx - piv, dy = K.ank, cs = Math.cos(pitch), sn = Math.sin(pitch);
      return [piv + dx * cs - dy * sn, dx * sn + dy * cs];
    };
    if (p < duty) {
      const u = p / duty, cx = lerp(af, ab, u), pitch = ts * (1 - sstep(0, 0.2, u)) - to * sstep(0.5, 1, u), a = place(cx, pitch);
      return [a[0], a[1], pitch, 0];
    }
    const u = (p - duty) / (1 - duty), a0 = place(ab, -to), a1 = place(af, ts), m = -sw / duty * (1 - duty) * 0.55;
    const x = herm(a0[0], a1[0], m, m, u), lift = lerp(0.075, 0.2, run) * amp;
    const y = lerp(a0[1], a1[1], sstep(0, 1, u)) + lift * Math.sin(Math.PI * Math.pow(u, lerp(1, 0.72, run)));
    const pitch = lerp(-to, ts, sstep(0.15, 0.95, u)) - run * amp * 0.35 * Math.sin(Math.PI * u);
    return [x, y, pitch, Math.sin(Math.PI * u)];
  }
  // the walk cycle's foot, held to the ground while it is planted (no slide when the body slows or stops), and
  // blended from where it really lifted off while it swings. i: 0 near (right) foot, 1 far
  footA(i, p, off) {
    const F = this.feet[i], K = this.K, pr = this.foot(p, off), duty = this.duty(this.v), q = frac(p), c = K.ankX + off;
    let x = pr[0], y = pr[1], pitch = pr[2];
    if (q < duty) {
      if (F.anch === null) F.anch = this.odo + (F.x !== undefined ? F.x : x);
      x = F.anch - this.odo;
      if (x > c + 0.5 || x < c - 0.5) { x = clamp(x, c - 0.5, c + 0.5); F.anch = this.odo + x; }
    } else {
      if (F.anch !== null) { F.lift = (F.anch - this.odo) - x; F.anch = null; }
      const u = (q - duty) / (1 - duty);
      x += F.lift * (1 - sstep(0, 0.8, u));
      y = Math.max(y, K.ank + 0.035 * Math.sin(Math.PI * u) * clamp(Math.abs(F.lift) / 0.05 + this.amp * 3, 0, 1));
    }
    const st = this.settle;
    if (st && st.i === i) { const e = sstep(0, 1, st.u); x = lerp(st.from, st.to, e); y = K.ank + 0.045 * Math.sin(Math.PI * st.u); pitch = 0.12 * Math.sin(Math.PI * st.u); }
    // optional s.steps (a staircase): each foot stands on the tread under it; a swinging foot rises (or drops) from the
    // tread it left to the one it will land on early in the swing, so it clears the nosing
    const G = this.steps;
    if (G) {
      const fw = this.faceL || 1;
      if (q < duty || (st && st.i === i)) { F.gw = this.odo + x; y += G(x * fw); }
      else {
        const u = (q - duty) / (1 - duty), land = c + this.sweep(this.v) * this.amp * 0.5 + (1 - duty) * this.cycle(this.v) * (1 - u);
        const g0 = G(((F.gw !== undefined ? F.gw : this.odo + x) - this.odo) * fw), g1 = G(land * fw);
        const kL = this.stairLift === undefined ? 1 : this.stairLift;
        y += lerp(g0, g1, kL === 1 ? sstep(0.05, 0.6, u) : sstep(0.05 + 0.35 * (1 - kL), 0.6 + 0.3 * (1 - kL), u)) + (Math.abs(g1 - g0) > 0.02 ? 0.06 * kL * Math.sin(Math.PI * u) : 0);
      }
    }
    F.x = x;
    return [x, y, pitch, pr[3]];
  }
  pose() {
    qi = 0; vi = 0;
    const R = this.rig, K = this.K, t = this.t, ph = this.phase, amp = this.amp, run = this.run, sit = this.sit, kn = this.kneel, lan = this.lantern, look = this.look, boat = this.boat, pad = this.pad;
    const up = 1 - Math.max(sit, kn);             // how much of the standing/walking body is in play
    const breath = Math.sin(t * 1.6), idle = 1 - amp;
    R.begin();
    // ---- feet (character space: x forward from the body axis, y up from the ground)
    // staged moves. Sitting down: lean out over the feet, lower the hips with the feet planted, then lean back and let the
    // feet slide out. Standing up: feet in first, lean over them with a hand on the knee, push up.
    // Kneeling: the front foot steps forward, the back foot lifts on an arc and goes back, the hips drop, then the torso and arm.
    const sUp = this.sitUp, kUp = this.knUp;
    const sFeet = sUp ? sstep(0.45, 1, sit) : sstep(0.62, 1, sit), sHip = sUp ? sstep(0, 0.72, sit) : sstep(0.06, 0.78, sit), sBack = sstep(0.55, 1, sit);
    const sMid = Math.sin(Math.PI * sit) * (sUp ? 1 : 0.7);
    const kE = this.knEase > 0, kU = kE ? this.kUpW : 0, kB = (a, b) => (kE ? lerp(b, a, kU) : kUp ? a : b);
    const kN = kB(sstep(0, 0.25, kn), sstep(0, 0.35, kn)), kF = kB(sstep(0.1, 0.5, kn), sstep(0.15, 0.55, kn));
    const kHip = kB(sstep(0.25, 0.95, kn), sstep(0.25, 0.85, kn)), kTorso = sstep(0.45, 1, kn), kMid = Math.sin(Math.PI * kn) * kB(1, 0.4);
    let fN = this.footA(0, ph, 0.035), fF = this.footA(1, ph + 0.5, -0.035);
    const tP = this.turnPend || this.turnU >= 1 ? 0 : Math.sin(Math.PI * this.turnU), tH = this.turnPend || this.turnT > 0.06 + Camper3D.TURN + 0.1 ? 0 : Math.sin(Math.PI * clamp(this.turnT / (Camper3D.TURN + 0.12), 0, 1));
    fF[1] += 0.03 * tP * (1 - amp);
    const mixF = (f, x, y, pitch, w) => [lerp(f[0], x, w), lerp(f[1], y, w), lerp(f[2], pitch, w), f[3] * (1 - w)];
    // idle contrapposto: the weight drifts from leg to leg; the free leg eases its heel up and bends its knee
    const wgt = (Math.sin(t * 0.41) + 0.6 * Math.sin(t * 0.173 + 1.3)) / 1.6 * (1 - amp) * (1 - Math.max(sit, kn)) * this.settleK.step(this.settle ? 0.3 : 1, 10, this._dt);
    fN[1] += 0.022 * Math.max(0, -wgt); fN[2] -= 0.22 * Math.max(0, -wgt); fF[1] += 0.022 * Math.max(0, wgt); fF[2] -= 0.22 * Math.max(0, wgt);
    const bkF = clamp((this.benchH || 0) / 0.6, 0, 1);   // on a bench (s.bench) the feet stand under the knees, not out in front
    fN = mixF(fN, 0.36 - 0.14 * bkF, K.ank, 0.1, sFeet); fF = mixF(fF, 0.27 - 0.14 * bkF, K.ank, 0.1, sFeet);
    fN = mixF(fN, 0.31, K.ank, 0, kN); fN[1] += 0.06 * Math.sin(Math.PI * kN);
    fF = mixF(fF, -0.3, 0.062, -2.95, kF); fF[1] += 0.08 * Math.sin(Math.PI * kF);     // back knee on the ground, shin and boot laid out behind, sole up
    // ---- pelvis
    // idle: the weight drifts from leg to leg (two slow beats that never line up), the chest breathes
    const drift = wgt * 1.6, rch = this.reach;
    const fid = this.fid, fe = fid.u < 1 ? sstep(0, 0.22, fid.u) * (1 - sstep(0.74, 1, fid.u)) * (fid.fw !== undefined ? sstep(0, 1, fid.fw) : 1) : 0, fk = fid.kind;
    const we = this.warm.u < 1 ? sstep(0, 0.2, this.warm.u) * (1 - sstep(0.8, 1, this.warm.u)) * sit : 0;
    // gaze: idle wandering, a look at something the game points out, the dog while petting
    const lk = this.lookW, lb = this.lookL < 0;
    // (turnEase, gated) ahead / behind and near / far come over in ~0.25 s when the look goes to something else or he walks past it (they switched in one frame: the head 5 cm, both hands 9 cm)
    const le = this.turnEase, lkE = (v, q) => (v === undefined || lk < 0.02 ? q : lerp(v, q, ease(this._dt || 0.016, 10)));
    if (le) { this.lkBk = lkE(this.lkBk, lb ? 1 : 0); this.lkNr = lkE(this.lkNr, Math.abs(this.lookL) < 1.6 ? 1 : 0); }
    const lbW = le ? this.lkBk : lb ? 1 : 0, lnW = le ? this.lkNr : Math.abs(this.lookL) < 1.6 ? 1 : 0;
    // fidgets move the whole body: [chest lean, head pitch, weight forward]
    const fB = fe > 0 ? ({ straps: [-0.05, 0.12, 0], rub: [0.07, 0.26, 0.01], brow: [-0.05, -0.12, -0.01], brow2: [-0.05, -0.12, -0.01], look: [-0.07, 0, -0.02] }[fk] || [0, 0, 0]) : [0, 0, 0];
    const pw = this.petW;
    let gYaw = this.gaze.v[0] * (1 - kn) * (1 - pw) * (boat ? 0.4 : 1), gPit = this.gaze.v[1] * (1 - kn) * (1 - pw) + (fk === 'look' ? -0.34 * fe : 0) + fB[1] * fe + 0.24 * pw;
    gYaw = lerp(gYaw, lerp(-0.16, -clamp(0.55 + Math.abs(this.lookL) * 0.2, 0.55, 1.1), lbW), lk); gPit = lerp(gPit, lerp(lerp(0.02, 0.16, lnW), 0.04, lbW), lk);
    const tw = lerp(-0.06, -0.3, lbW) * lk + gYaw * 0.18;                 // the shoulders follow the eyes a little
    let hx = 0.025 * drift + fB[2] * fe, lean = 0.02 + 0.03 * Math.min(this.gait, 1) + 0.1 * run + clamp(this.acc * 0.02, -0.1, 0.14) * up + 0.1 * rch, sLean, cLean;
    let hy = K.ank + K.reach - 0.004 - 0.04 * run * amp + breath * 0.008 * idle - clamp(-this.acc, 0, 14) * 0.0022 * up - 0.02 * rch;      // hip joint height, standing tall (dips as the walk stops)
    hy += run * amp * 0.035 * -Math.cos(TAU * 2 * (ph - this.duty(this.v) * 0.5));    // running: lowest over the planted foot, highest in the air
    hy -= (1 - run) * amp * (0.035 + 0.02 * Math.cos(TAU * 2 * ph));                   // walking: a designed dip at each double support
    const yaw = Math.cos(TAU * ph) * 0.16 * amp * up, roll = Math.sin(TAU * ph) * 0.035 * amp * up + 0.044 * drift;
    sLean = lean + 0.02 + 0.02 * run; cLean = sLean + 0.03 + breath * 0.032 * (1 - 0.6 * amp) + 0.03 * run + 0.05 * we + fB[0] * fe + 0.25 * pw * sit;
    hx = lerp(hx, -0.13, sstep(0.45, 1, sHip)); lean = lerp(lean, -0.3 * (1 - clamp((this.benchH || 0) / 0.4, 0, 1)) + 0.05 * clamp((this.benchH || 0) / 0.4, 0, 1), sBack) + 0.55 * sMid + 0.12 * pw * sit; sLean = lerp(sLean, -0.02, sBack) + 0.3 * sMid; cLean = lerp(cLean, 0.14, sBack) + 0.18 * sMid;
    hx = lerp(hx, 0.04, kHip); lean = lerp(lean, 0.3, kTorso) + 0.3 * kMid; sLean = lerp(sLean, 0.46, kTorso) + 0.15 * kMid; cLean = lerp(cLean, 0.56, kTorso);
    if (this.leanIn) { const li = this.leanIn * up; lean += li * 0.5; sLean += li * 0.7; cLean += li; hx += li * 0.06; }   // optional s.lean: bent into a gale
    if (this.stoop > 0.001) { const so = this.stoop * kn; lean += so * 0.4; sLean += so * 0.7; cLean += so; }
    const dz = this.doze || 0, dzB = Math.sin(t * 0.75);                       // dozing: slumped over the knees, slow deep breaths
    cLean += dz * (0.34 + 0.035 * dzB); sLean += 0.12 * dz; gYaw *= 1 - dz; gPit *= 1 - dz;
    let jy = lerp(lerp(hy, 0.2 + (this.benchH || 0), sHip), 0.385, kHip);
    let st = null, bYaw = 0, bRoll = 0;
    if (this.poler) ({ hx, jy, lean, sLean, cLean, bYaw, bRoll, fN, fF } = this.poleStance(K, breath));
    else if (boat) {
      st = this.stroke(); vi = 0;
      const lb = lerp(0.04 + breath * 0.008, st.lean, pad);
      bYaw = lerp(-0.08 * st.sig, st.yaw, pad); bRoll = 0.05 * st.sig * pad;
      const br = (this.brace || 0) * 0.1;
      // seated down in the canoe, not on it: the hip joint at the seat (below the near gunwale), heels on the floor well
      // forward, knees up just over the gunwale; with the boatImg near hull in front, the hull hides the seat and lower legs
      const sk = this.boatImg && this.boatImg.full ? 1 : 0;
      hx = -1.25 + this.seatDX; jy = 0.4 - Camper3D.SEAT_DROP * sk + this.seatDY; lean = lb * 0.45 - 0.05 - br + 0.06 * sk; sLean = lb * 0.8 - br; cLean = lb - br;
      // trailing a hand: bent forward and over toward the near gunwale, the head following the hand down
      const trw = sstep(0, 1, this.trailW || 0); lean += 0.3 * trw; sLean += 0.5 * trw; cLean += 0.62 * trw; bRoll += 0.45 * trw; bYaw -= 0.15 * trw; jy -= 0.13 * trw;   // and slides down off the seat onto a knee, low against the gunwale
      fN = [hx + 0.42 + 0.3 * sk, 0.3 - 0.27 * sk, 0.2 - 0.25 * sk, 1]; fF = [hx + 0.36 + 0.28 * sk, 0.3 - 0.27 * sk, 0.2 - 0.25 * sk, 1];
      // (egypt, gated on s.boatSeat {hy, fx, fy}) a passenger sitting up on a thwart: the hips on the plank at hy over the frame's origin,
      // the boots on the boat's floor at fy under the knees (fx ahead of the hips), sitting upright
      const bs = this.bseat;
      if (bs) { jy = bs.hy; lean = 0.03 + (lb - 0.04) * 0.3 - br; sLean = 0.01; cLean = 0.03; fN = [hx + bs.fx, bs.fy, -0.03, 1]; fF = [hx + bs.fx - 0.07, bs.fy, -0.03, 1]; }
    }
    // ---- optional s.bike (lavender, gated: only a chapter that passes it). bk: {w (0..1), hip [x, y] (the hip joint over the saddle),
    // bb [x, y] (the crank's centre), r (crank length), a (the near crank's angle, radians, 0 = forward; the far one is opposite),
    // lean, push (0..1: pedalling effort, rocks the pelvis), grip / gripF [x, y] (near / far handlebar grip), down (0..1: the near foot
    // off its pedal and set down on the ground at downX, the seat slid forward off the saddle), off (0..1: the far leg stepped through the
    // low frame to the near side, standing beside the bicycle), offZ (m toward the camera at the end of the step)}. The balls of the feet
    // ride the pedals: the heel drops over the top of the stroke and the toes point down through the bottom (ankling)
    const bk = this.bike, bw = bk ? clamp(bk.w || 0, 0, 1) : 0;
    let bkZ = 0, bkRock = 0;
    if (bw > 0.001) {
      const b = bk.bb, r = bk.r || 0.17, dn = sstep(0, 1, clamp(bk.down || 0, 0, 1)), of = clamp(bk.off || 0, 0, 1);
      const onPedal = (a) => { const p = -0.08 + 0.17 * Math.sin(a + 0.3), bx = b[0] + r * Math.cos(a), by = b[1] + r * Math.sin(a) + 0.03, cs = Math.cos(p), sn = Math.sin(p);
        return [bx - K.ball * cs - K.ank * sn, by - K.ball * sn + K.ank * cs, p, 0]; };
      let pN = onPedal(bk.a || 0), pF = onPedal((bk.a || 0) + Math.PI);
      const dnX = bk.downX !== undefined ? bk.downX : b[0] + 0.3, stand = K.ank + Math.sqrt(Math.max(0.01, K.reach * K.reach * 0.955 - 0.0049));
      // the near foot: off its pedal on a small arc, down flat on the ground
      const dl = Math.sin(Math.PI * dn) * 0.08;
      pN = [lerp(pN[0], dnX, dn), lerp(pN[1], K.ank, dn) + dl, lerp(pN[2], 0, dn), 0];
      // the far foot steps through: up off its pedal, the knee high over the low frame, down beside the near foot
      if (of > 0.001) { const k = sstep(0.05, 0.95, of), up = Math.sin(Math.PI * sstep(0, 1, of)); pF = [lerp(pF[0], dnX - 0.27, k) + 0.12 * up, lerp(pF[1], K.ank, k) + 0.34 * up, lerp(pF[2], 0, k) - 0.35 * up, 0]; }
      // the seat: on the saddle; with a foot down it slides forward off it, standing over the low frame
      const sx = lerp(bk.hip[0], dnX - 0.08 - 0.06 * of, dn), sy = lerp(bk.hip[1], Math.min(bk.hip[1], stand), dn);
      const ln = lerp(bk.lean !== undefined ? bk.lean : 0.36, 0.06, dn), ps = (bk.push || 0) * (1 - dn);
      hx = lerp(hx, sx, bw); jy = lerp(jy, sy - 0.006 * ps * Math.abs(Math.sin(bk.a || 0)), bw);
      lean = lerp(lean, ln, bw); sLean = lerp(sLean, ln * 0.78, bw); cLean = lerp(cLean, ln * 0.72 + 0.018 * ps * Math.sin(2 * (bk.a || 0)) + breath * 0.012, bw);
      gPit -= bw * ln * 0.3;   // the head up, eyes on the road ahead
      fN = [lerp(fN[0], pN[0], bw), lerp(fN[1], pN[1], bw), lerp(fN[2], pN[2], bw), fN[3] * (1 - bw)];
      fF = [lerp(fF[0], pF[0], bw), lerp(fF[1], pF[1], bw), lerp(fF[2], pF[2], bw), fF[3] * (1 - bw)];
      bkZ = (bk.offZ !== undefined ? bk.offZ : 0.32) * sstep(0.3, 0.7, of) * bw;
      bkRock = 0.05 * ps * Math.sin(bk.a || 0) * bw;
    }
    // (lavender) the bicycle's painted parts carried in this frame, depth-tested against the body (see bikeMesh)
    if (this.bkM || (bk && bk.parts)) this.bikeMesh(bk);
    const dH = K.hips.y - R.rest('thigh_R').y;
    R.rootPos.set(hx, jy + dH - 0.015 * tP * (1 - amp), boat ? 0 : 0.02 * drift);
    if (bkZ) R.rootPos.z += bkZ;
    R.rot('hips', qm(qz(-lean), qm(qy(boat ? bYaw * 0.2 : yaw - 0.3 * tP), qx(boat ? bRoll * 0.4 : roll))));
    if (bkRock) R.rot('hips', qm(qx(bkRock), R.b.hips.D));
    // the pelvis never rides higher than the planted legs can reach (this is what makes the walk rise and fall)
    if (!boat) {
      const jN = R.pos('thigh_R', V), nx = jN.x, ny = jN.y, jF = R.pos('thigh_L', V), fx = jF.x, fy = jF.y;
      const allow = (f, jx) => f[1] + Math.sqrt(Math.max(1e-4, K.reach * K.reach - (f[0] - jx) * (f[0] - jx))) + 0.3 * f[3];
      const y = smin(smin(ny, allow(fN, nx), 0.02), allow(fF, fx) + (ny - fy), 0.02);
      // the reach correction goes through a stiff spring, so it can never snap from frame to frame
      if (!this.hipC) this.hipC = new Spring(y - ny);
      R.rootPos.y += this.hipC.step(y - ny, 25, this._dt);
    }
    // ---- spine, head
    R.rot('spine', qm(qz(-sLean), qm(qy(boat ? bYaw * 0.6 : yaw * 0.2 + tw * 0.5), qx(-roll * 0.5))));
    const chestQ = boat ? qm(qz(-cLean), qm(qy(bYaw), qx(bRoll))) : qm(qz(-cLean), qm(qy(-yaw * 0.85 + tw), qx(-roll)));
    R.rot('chest', chestQ);
    if (bkRock) R.rot('chest', qm(qx(-bkRock * 0.5), R.b.chest.D));
    // the head: nods with each step, follows the eyes, tips towards the dog when petting it
    const hLean = cLean * 0.3 - look * 0.42 + Math.sin(t * 0.5) * 0.02 - sit * 0.05 + (boat ? 0 : kn * 0.2) + Math.sin(ph * TAU * 2 + 0.4) * 0.03 * amp + gPit * (1 - look) + 0.1 * sit * we + dz * (0.95 + 0.05 * dzB);
    const glance = -0.1 - yaw * 0.25 + bYaw * 0.3 + gYaw + 0.55 * tH, tilt = kn * 0.16 + Math.sin(t * 0.23 + 1) * 0.03 * idle + 0.22 * dz;
    R.rot('neck', qm(qz(-(cLean * 0.6 + hLean * 0.4)), qy(glance * 0.4)));
    R.rot('head', qm(qz(-hLean), qm(qy(glance), qx(tilt))));
    // ---- pack, cup, scarf: follow the chest, a beat late
    const bob = Math.sin(ph * TAU * 2 + 0.6) * amp;
    const pa = this.pack.x;
    R.rot('pack', boat ? chestQ : qm(qz(-cLean + bob * 0.02 * (1 + run) - pa), qy(-yaw * 0.6)));
    R.shift('pack', 0.03 * pa, bob * 0.016 * (1 + run * 1.5) + (fk === 'straps' ? 0.03 * fe * Math.abs(Math.sin(fid.u * 9)) : 0));
    R.rot('cup', qm(qz(Math.sin(ph * TAU * 2) * 0.38 * amp - pa * 1.4 + Math.sin(t * 1.3) * 0.04 + (boat ? pad * 0.08 * Math.sin(this.padPh * TAU) : 0)), qx(Math.cos(ph * TAU * 2) * 0.12 * amp)));
    const wS = (this.windS || 0) * this.faceL, wA = Math.abs(wS);   // wind along the facing: the scarf trails it, fluttering
    R.rot('scarf', qz(0.02 + Math.sin(ph * TAU * 2 + 1.2) * 0.07 * amp + 0.05 * Math.min(this.gait, 1.2) + Math.sin(t * 1.1) * 0.012 + kn * 0.12 - sit * 0.1 + (wS * (wS < 0 ? 0.5 : 0.85) + wA * (0.34 * Math.sin(t * 8.3) * (0.6 + 0.4 * Math.sin(t * 2.7)) + 0.1 * Math.sin(t * 19.1))) * Math.min(1, wA * 3)));   // it streams with the wind and whips about in it
    // ---- legs
    const leg = (s, f) => {
      const j = R.pos('thigh_' + s, V), k = ik(j.x, j.y, f[0], f[1], K.l1, K.l2, 1);
      R.rot('thigh_' + s, qz(Math.atan2(k[1] - j.y, k[0] - j.x) - K.aThigh));
      R.rot('shin_' + s, qz(Math.atan2(k[3] - k[1], k[2] - k[0]) - K.aShin));
      R.rot('foot_' + s, qz(f[2]));
      return k;
    };
    const kneeF = leg('L', fF), kneeN = leg('R', fN);
    // ---- arms
    const swing = -Math.cos(ph * TAU) * lerp(lerp(0.3, 0.56, sstep(0.8, 2.6, this.v)), 0.78, run) * amp;
    const arm = (s, sw, target, bendK) => {
      const A = K.arm[s], sh = R.pos('upper_arm_' + s, V), sx = sh.x, sy = sh.y, L = A.l1 + A.l2;
      let hxx, hyy;
      { const a = sw + 0.05 + cLean * 0.4, r = L * (bendK !== undefined ? bendK : lerp(0.985 - 0.07 * clamp(sw, 0, 1), 0.8, run * amp)); hxx = sx + Math.sin(a) * r; hyy = sy - Math.cos(a) * r; }
      if (target) for (const [tx, ty, w] of target) { hxx = lerp(hxx, tx, w); hyy = lerp(hyy, ty, w); }
      const k = ik(sx, sy, hxx, hyy, A.l1, A.l2, -1);
      const q1 = qm(qz(Math.atan2(k[1] - sy, k[0] - sx) - A.a1), A.pre), fa = Math.atan2(k[3] - k[1], k[2] - k[0]), q2 = qm(qz(fa - A.a2), A.pre);
      R.rot('upper_arm_' + s, q1); R.rot('forearm_' + s, q2);
      return [k[2], k[3], fa, q2];
    };
    let hand, far;
    if (this.poler) [hand, far] = this.poleArms(R, K);
    else if (boat && !this.passenger) {
      // both hands on the shaft, reached for in depth as well: T is the top grip, the blade tip lies PL along dir
      const sR = R.pos('upper_arm_R', Vn()), sL = R.pos('upper_arm_L', Vn()), sig = st.sig, PL = this.PL;
      const rest = 1 - pad, d = Vn(lerp(st.dir[0], 0.72, rest), lerp(st.dir[1], -0.18, rest), lerp(st.dir[2], 0.67 * sig, rest)).normalize();
      // near-side strokes: the far (left) hand on the top grip stays down at the chest and out in front, never across the face
      const nt = Math.max(0, sig) * pad;
      const T = Vn((sR.x + sL.x) / 2 + lerp(st.off[0], 0.2, rest) + Camper3D.NEAR_TOP[0] * nt, (sR.y + sL.y) / 2 + lerp(st.off[1], -0.28, rest) + (this.boatImg && this.boatImg.full ? 0.1 * pad : 0) - Camper3D.NEAR_TOP[1] * nt, (sR.z + sL.z) / 2 + lerp(st.off[2], -0.05 * sig, rest));
      const B = Vn().copy(d).multiplyScalar(PL).add(T);
      this.blade = [B.x, B.y]; this.bladeSide = sig >= 0 ? 1 : -1; this.bladeWet = pad > 0.5 && (frac(this.padPh) < Camper3D.PULL || this.brace > 0.5);
      const reach = (s, sh, slot, off) => {
        const A = K.arm[s], g = Vn().copy(d).multiplyScalar(lerp(Math.min(slot, 0.25), slot, pad)).add(T); g.x -= off * 0.06; g.y += off * 0.05;
        const to = Vn().copy(g).sub(sh), gl = to.length() || 1e-4; g.addScaledVector(to, -0.075 / gl);                       // the wrist stops a palm short of the shaft
        const n = Vn().copy(g).sub(sh), dist = clamp(n.length(), 0.14, A.L1 + A.L2 - 0.004); n.normalize();
        const a = (A.L1 * A.L1 - A.L2 * A.L2 + dist * dist) / (2 * dist), h = Math.sqrt(Math.max(0, A.L1 * A.L1 - a * a));
        const pole = Vn(0.15, -1, (s === 'R' ? 1 : -1) * 0.4); pole.addScaledVector(n, -pole.dot(n)).normalize();              // elbows hang down and a little out
        const el = Vn().copy(sh).addScaledVector(n, a).addScaledVector(pole, h), u1 = Vn().copy(el).sub(sh).normalize(), u2 = Vn().copy(sh).addScaledVector(n, dist).sub(el).normalize();
        const q1 = Q().setFromUnitVectors(A.r1, u1), q2 = qm(Q().setFromUnitVectors(Vn().copy(A.r2).applyQuaternion(q1), u2), q1);
        R.rot('upper_arm_' + s, q1); R.rot('forearm_' + s, q2);
        return [sh.x + n.x * dist, sh.y + n.y * dist, 0, q2];
      };
      far = reach('L', sL, st.gL, st.liftL); hand = reach('R', sR, st.gR, st.liftR);
      const trw = sstep(0, 1, this.trailW || 0);
      if (trw > 0.001) {
        // the near hand leaves the paddle (laid across the lap in the far hand) and goes down past the near gunwale into the
        // water, a little forward of the hip; it drifts with a slow sway. The wrist sits a hand's length above the surface
        const A = K.arm.R, sw = Math.sin(t * 1.9) * 0.025, g = Vn(sR.x + 0.16 + sw, 0.06 - (this.lift || 0) + Math.sin(t * 1.3) * 0.012, Camper3D.HULL_Z + 0.12);   // (lift: the water stands that much below this frame's y 0)
        const n = Vn().copy(g).sub(sR), dist = clamp(n.length(), 0.14, A.L1 + A.L2 - 0.004); n.normalize();
        const a = (A.L1 * A.L1 - A.L2 * A.L2 + dist * dist) / (2 * dist), h = Math.sqrt(Math.max(0, A.L1 * A.L1 - a * a));
        const pole = Vn(-0.35, 0.1, 1); pole.addScaledVector(n, -pole.dot(n)).normalize();                     // the elbow out over the water, a little back
        const el = Vn().copy(sR).addScaledVector(n, a).addScaledVector(pole, h), u1 = Vn().copy(el).sub(sR).normalize(), u2 = Vn().copy(sR).addScaledVector(n, dist).sub(el).normalize();
        const q1 = Q().setFromUnitVectors(A.r1, u1), q2 = qm(Q().setFromUnitVectors(Vn().copy(A.r2).applyQuaternion(q1), u2), q1);
        const bU = R.b.upper_arm_R.D, bF = R.b.forearm_R.D;
        R.rot('upper_arm_R', Q().copy(bU).slerp(q1, trw)); const qf = Q().copy(bF).slerp(q2, trw); R.rot('forearm_R', qf);
        hand = [lerp(hand[0], sR.x + n.x * dist, trw), lerp(hand[1], sR.y + n.y * dist, trw), 0, qf];
        // where the fingers meet the water, in the camper's frame (the chapter lights the plankton there)
        this.trailHand = [g.x + 0.05, 0, g.z];
      } else this.trailHand = null;
      // the arm that crosses the chest to the top grip is drawn in front of the chest
      this.uBias.value.set(Math.max(0.3 * Math.max(0, -sig) * pad, 0.3 * trw), 0.3 * Math.max(0, sig) * pad);
      // the paddle: a painted cut-out turned to lie along the shaft
      const X = d, Y = Vn(-d.y, d.x, 0); if (Y.lengthSq() < 1e-6) Y.set(0, 1, 0); Y.normalize(); const Z = Vn().crossVectors(X, Y);
      this.paddle.matrix.makeBasis(X, Y, Z).setPosition(T); this.paddle.matrixWorldNeedsUpdate = true;
      this.paddle.renderOrder = sig >= 0 ? 3 : 1; this.paddle.traverse((m) => { m.renderOrder = this.paddle.renderOrder; });
    } else {
      // far arm swings against the near one; sitting it rests on the far knee
      const sh = R.pos('upper_arm_R', V), sx = sh.x, sy = sh.y, rub = Math.sin(t * 10) * 0.025, hd = R.pos('head', Vn()), hdx = hd.x, hdy = hd.y;
      // fidgets and fire-warming: [x, y, weight] targets laid over the swing, last one wins
      const tN = [], tF = [];
      if (fe > 0) {
        if (fk === 'straps') { tN.push([sx + 0.17, sy - 0.1 + 0.02 * Math.sin(fid.u * 9), fe]); tF.push([sx + 0.15, sy - 0.12 + 0.02 * Math.sin(fid.u * 9), fe]); }
        else if (fk === 'rub') { tN.push([sx + 0.25 + rub, sy - 0.3, fe]); tF.push([sx + 0.25 - rub, sy - 0.31, fe]); }
        else if (fk === 'brow') tN.push([hdx + 0.21 + 0.03 * Math.sin(fid.u * 14), hdy + 0.04, fe]);           // the back of the hand across the brow
        else if (fk === 'brow2') tF.push([hdx + 0.19 + 0.03 * Math.sin(fid.u * 14), hdy + 0.04, fe]);
      }
      if (we > 0) { tN.push([sx + 0.37 + rub * 0.6, sy - 0.14, we]); tF.push([sx + 0.35 - rub * 0.6, sy - 0.17, we]); }
      // petting: the near hand strokes along the dog's back from the neck, presses, lifts on the way back
      let pet = [R.rootPos.x + 0.5 + Math.sin(t * 5.5) * 0.07, 0.47 - Math.cos(t * 5.5) * 0.028];
      if (this.petPts) {
        const nk = this.petPts.neck, bk = this.petPts.back, q = this.strokePh, out = q < 0.62;
        const u = out ? sstep(0, 1, q / 0.62) : 1 - sstep(0, 1, (q - 0.62) / 0.38);
        const dx = bk[0] - nk[0], dy = bk[1] - nk[1], Ll = Math.hypot(dx, dy) || 1;
        pet = [nk[0] + dx * 0.15 + dx / Ll * 0.16 * u, nk[1] + dy * 0.15 + dy / Ll * 0.16 * u + 0.05 + (out ? 0 : 0.05 * Math.sin(Math.PI * (q - 0.62) / 0.38))];
        const fc = this.petPts.face;
        if (fc) {
          // the palm lands on his brow, over the face, and strokes back over the crown to behind the ears, then lifts and comes round again;
          // the target is the wrist, a palm's length short of the point along the reach, so the hand itself lies on the head
          const ex = nk[0], ey = nk[1] - 0.02, px = lerp(fc[0], ex, u), py = lerp(fc[1], ey, u) + (out ? 0.012 * Math.sin(Math.PI * u) : 0.07 * Math.sin(Math.PI * (q - 0.62) / 0.38));
          const sh = R.pos('upper_arm_R', V), ddx = px - sh.x, ddy = py - sh.y, dl = Math.hypot(ddx, ddy) || 1;
          pet = [px - ddx / dl * 0.085, py - ddy / dl * 0.085];
        }
      }
      const pk = this.petPts ? Math.max(kn, sit) * pw : kn;
      const pg = this.passenger ? 1 : 0, uw = this.upW || 0, wv = this.waveW || 0;   // a passenger (the gondola): hands in the lap
      far = arm('L', -swing * up + 0.0, [[kneeF[0] - 0.02, kneeF[1] + 0.1, Math.max(sit, sMid * sUp, pg)], [R.rootPos.x + 0.2, 0.42, kn * 0.8], ...tF]);
      // (optional this.reachAt [x, y], gated: only l19_market.js sets it, for the bells: where the reaching wrist goes, in this rig's frame)
      hand = arm('R', swing * up * (1 - lan * 0.75), [
        [sx + 0.27, sy - 0.2 + Math.sin(ph * TAU * 2) * 0.008 * amp, lan * (1 - sit * 0.5)],
        [kneeN[0] + 0.0, kneeN[1] + 0.11, sit * (1 - lan * 0.6)],
        [pet[0], pet[1], pk],
        [kneeN[0] + 0.05, kneeN[1] + 0.09, kn * lan * (this.petPts ? 1 - pw : 1)],                 // kneeling with the lantern: the back of the wrist on the knee
        [kneeN[0] + 0.02, kneeN[1] + 0.1, Math.max(kMid * (kE ? kU : kUp), sMid * sUp)],          // a hand on the knee to get up
        [kneeN[0] + 0.02, kneeN[1] + 0.11, pg],
        ...tN, this.reachAt ? [this.reachAt[0], this.reachAt[1], rch] : [sx + 0.37, sy - 0.26, rch],
        [sx + 0.24 + 0.2 * (this.upH || 0), sy + 0.52 - 0.14 * (this.upH || 0), uw], [sx + 0.12 + 0.08 * Math.sin(t * 8.5), sy + 0.5 + 0.03 * Math.sin(t * 17), wv * (1 - uw)],
      ]);
    }
    if (bw > 0.001 && bk.grip) {
      // on the bicycle (s.bike): the fists round the grips, the wrist a palm short of the grip along the reach; the near hand may still
      // reach up or wave (s.reachUp / s.wave) and comes back to its grip after
      const gp = (s, g) => { const sh = R.pos('upper_arm_' + s, Vn()), dx = g[0] - sh.x, dy = g[1] - sh.y, d = Math.hypot(dx, dy) || 1; return [g[0] - dx / d * 0.07, g[1] - dy / d * 0.07]; };
      const gN = gp('R', bk.grip), gF = gp('L', bk.gripF || bk.grip), hw = bw * (1 - Math.max(this.upW || 0, this.waveW || 0));
      far = arm('L', 0, [[far[0], far[1], 1], [gF[0], gF[1], bw]]);
      hand = arm('R', 0, [[hand[0], hand[1], 1], [gN[0], gN[1], hw]]);
    }
    // ---- optional s.hold2 (lanterns, gated): both hands up on a held thing's rim, eased in by its weight
    // (own1219c, gated: only l36_xworld.js passes hold2.wf) the far hand's own weight (the near one eats a cookie, the far one rubs his tummy)
    if (this.hold2 && ((this.hold2.w || 0) > 0.001 || (this.hold2.wf || 0) > 0.001)) {
      const h2 = this.hold2, w2 = clamp(+h2.w || 0, 0, 1), wF = h2.wf !== undefined ? clamp(+h2.wf, 0, 1) : w2, sN = R.pos('upper_arm_R', Vn()), sF = R.pos('upper_arm_L', Vn());
      far = arm('L', 0, [[far[0], far[1], 1], [sF.x + h2.f[0], sF.y + h2.f[1], wF]]);
      hand = arm('R', 0, [[hand[0], hand[1], 1], [sN.x + h2.n[0], sN.y + h2.n[1], w2]]);
    }
    // ---- optional s.glide (rio, gated: only l28_rio.js passes it): hanging under a hang glider (see glidePose)
    if (this.glide && (this.glide.w || 0) > 0.001) [hand, far] = this.glidePose(R, K, leg, arm, fN, fF, hand, far, t, breath);
    // (clouds, s.palmUp) the near hand rolled about the forearm so the palm faces up and lies flat (default off: nothing changes)
    const pw2 = this.palmW || 0, palmQ = pw2 > 0.001 ? Q().setFromAxisAngle(Vn(Math.cos(hand[2]), Math.sin(hand[2]), 0).normalize(), Camper3D.PALM_ROLL * pw2) : null;
    R.rot('hand_R', palmQ ? qm(palmQ, qm(qz(lan * 0.25 + kn * 0.3), hand[3])) : qm(qz(lan * 0.25 + kn * 0.3), hand[3])); R.rot('hand_L', far[3]);
    this.hand = [hand[0], hand[1]];
    // ---- lantern hanging from the near hand
    const lg = this.lanternG;
    if (!boat && lan > 0.02) {
      const sw = Math.sin(ph * TAU * 2 + 0.5) * 0.25 * amp + Math.sin(t * 1.9) * 0.05, fa = hand[2], gx = hand[0] + Math.cos(fa) * 0.085, gy = hand[1] + Math.sin(fa) * 0.085 - 0.02;
      const hz = R.pos('hand_R', V).z + 0.0;
      lg.visible = true; lg.position.set(gx, gy, hz); lg.rotation.set(0, 0.5, sw); lg.scale.setScalar(Math.min(1, lan * 2));
      this.lanternPos = [gx + Math.sin(sw) * 0.165, gy - Math.cos(sw) * 0.165];
    } else lg.visible = false;
    const W0 = this.uWorld.value; this.uOwn.value.set(W0.x + this.lanternPos[0] * this.uFace.value, W0.y + this.lanternPos[1], 0.25, lan > 0.02 && !boat ? 1 : 0);
    // (india, gated: only l25_india.js passes s.away, 0..1) turned to walk away from the camera, into the picture (a quarter turn about up)
    this.awayK = this.awayW || this.awayK ? lerp(this.awayK || 0, clamp(+this.awayW || 0, this.awayW < 0 ? -0.75 : 0, 1), ease(this._dt || 0.016, 3.5)) : 0;
    if (boat) this.pivot.rotation.set(this.boatRoll, 0, this.boatPitch);
    else this.pivot.rotation.set(0, (this.turnPend ? -Math.PI : -Math.PI * (1 - sstep(0, 1, this.turnU))) + this.awayK * Math.PI * 0.5 * (this.faceL < 0 ? -1 : 1), 0);
    if (this.turnEase && !boat) this.pivot.position.x = 0.06 * (this.turnPend ? -1 : 2 * sstep(0, 1, this.turnU) - 1);   // (gated, see Dog3D: 12 cm here)
    if (this.glide && this.glR) this.pivot.rotation.z = this.glR.th;   // (rio) the body laid over in the harness
    R.apply();
    if (this.xm) this.xm.step(this, this._dt || 1 / 60);   // (X1) outfit 'xmas': the pompom's spring
  }
  // one paddle stroke per cycle of padPh: 0..PULL (0.6) the blade pulls through the water, the rest it is carried forward.
  // After every Camper3D.SWITCH strokes the paddle is lifted across the bow to the other side of the canoe.
  // Returns shaft direction, top grip offset from the chest, torso lean and twist, where each hand holds the shaft.
  stroke() {
    const P = this.padPh, p = frac(P), n = Math.floor(P), N = Camper3D.SWITCH, side = (k) => (N > 0 && Math.floor(k / N) % 2 ? -1 : 1);
    const s0 = side(n), s1 = side(n + 1), o = this._st || (this._st = { dir: [0, 0, 0], off: [0, 0, 0] });
    const dC = (s) => [0.34, -0.92, 0.2 * s], dE = (s) => [-0.5, -0.84, 0.2 * s], LOW = 0.4, TY = -0.11;
    // torso twist at the catch and at the exit: open to the camera on the near side, close to profile on the far side (so the reaching arm stays in view)
    const yC = (s) => (s > 0 ? -0.3 : 0.12), yE = (s) => (s > 0 ? -0.65 : 0.34);
    let top = 0, low = LOW, lift = 0;
    o.sig = s0;
    const PULL = Camper3D.PULL;
    if (p < PULL) {                                  // catch to exit
      const u = p / PULL, e = 1 - (1 - u) * (1 - u), a = dC(s0), b = dE(s0);     // a quick catch, easing out to the exit
      for (let i = 0; i < 3; i++) o.dir[i] = lerp(a[i], b[i], e);
      o.off[0] = lerp(0.18, 0.16, e) + (s0 < 0 ? 0.07 : 0); o.off[1] = TY; o.off[2] = 0.28 * s0;
      o.lean = lerp(0.36, -0.05, e); o.yaw = lerp(yC(s0), yE(s0), e);
    } else {
      const w = (p - PULL) / (1 - PULL), e = sstep(0, 1, w);
      o.lean = lerp(-0.05, 0.36, e);
      if (s1 === s0) {                               // the blade slices out to the side and is carried forward low over the water
        keyed([[0, ...dE(s0)], [0.5, -0.05, -0.55, 0.83 * s0], [1, ...dC(s0)]], w, o.dir);
        keyed([[0, 0.16, TY, 0.28 * s0], [0.5, 0.24, -0.2, 0], [1, 0.18, TY, 0.28 * s0]], w, o.off);
        o.yaw = lerp(yE(s0), yC(s0), e);
      } else {                                       // change of sides: out, up and over the bow, down to the catch on the other side
        keyed([[0, ...dE(s0)], [0.2, -0.15, -0.45, 0.88 * s0], [0.5, 0.93, 0.32, 0], [0.8, 0.45, -0.45, 0.77 * s1], [1, ...dC(s1)]], w, o.dir);
        keyed([[0, 0.16, TY, 0.28 * s0], [0.5, 0.2, -0.26, 0], [1, 0.18, TY, 0.28 * s1]], w, o.off);
        o.yaw = lerp(yE(s0), yC(s1), e); o.sig = lerp(s0, s1, sstep(0.3, 0.7, w));
        // the lower hand slides up to the grip, the top hand lets go and takes the shaft below it
        low = LOW - 0.24 * sstep(0.1, 0.4, w) - 0.16 * sstep(0.5, 0.7, w); top = LOW * sstep(0.45, 0.85, w); lift = Math.sin(Math.PI * clamp((w - 0.45) / 0.4, 0, 1));
      }
    }
    // on a near-side stroke the far (left) hand is on top
    if (s0 > 0) { o.gL = top; o.gR = low; o.liftL = lift; o.liftR = 0; } else { o.gR = top; o.gL = low; o.liftR = lift; o.liftL = 0; }
    return o;
  }
  // (lavender, gated on s.bike.parts) the bicycle as painted cut-outs standing in this frame at their own depths, so the body hides what
  // is behind it and covers nothing in front (the far leg goes behind the frame and the chain case, the near leg in front of the cranks).
  // bk.parts: [{key, tex, w, h (m), pu, pv (the pivot, fractions of the picture from its top left), z (m, + toward the camera), ro (draw order)}]
  // (built once per list); bk.at: {key: [x, y, rot, alpha]} (character space; a key left out is hidden); bk.vis (0: all hidden)
  bikeMesh(bk) {
    const P = bk && bk.parts;
    if (P && this.bkP !== P) {
      for (const k in this.bkM || {}) { const m = this.bkM[k]; this.inner.remove(m); m.geometry.dispose(); m.material.dispose(); }
      this.bkM = {}; this.bkP = P;
      for (const p of P) {
        const geo = new THREE.PlaneGeometry(p.w, p.h); geo.translate(p.w * (0.5 - p.pu), p.h * (p.pv - 0.5), 0);
        const m = new THREE.Mesh(geo, makeMat({ map: p.tex, flat: 2, blend: true, ...this.sh })); m.matrixAutoUpdate = false; m.frustumCulled = false; m.renderOrder = p.ro || 2; m.visible = false;
        m.userData.z = p.z || 0; this.inner.add(m); this.bkM[p.key] = m; this.trash.push(geo, m.material);
      }
    }
    const at = bk && bk.at, on = !!(P && at && (bk.vis === undefined || bk.vis > 0));
    for (const k in this.bkM || {}) {
      const m = this.bkM[k], q = on ? at[k] : null;
      if (!q) { m.visible = false; continue; }
      m.visible = true; m.matrix.makeRotationZ(q[2] || 0).setPosition(q[0], q[1], m.userData.z); m.matrixWorldNeedsUpdate = true;
      m.material.uniforms.uAlpha.value = q[3] !== undefined ? q[3] : 1;
    }
  }
  // (rio, gated on s.glide) hanging under a hang glider. gl: {w (0..1), prone (0..1: 0 standing / running with the hands on the uprights,
  // 1 lying in the harness), grip / gripF [x, y] (near / far hand targets, character space: after the body's turn), ang (radians the body
  // lies over at prone 1, default 1.42), pitch (radians, + head up), sway (0..1: the legs swing), look (-1..1: the head down / up),
  // harness (true: the straps round chest, waist and thighs)}. The body turns about P (the harness's hang, near the waist). Returns
  // [near hand, far hand]; sets this.glR {th, P, pack, top, out, hang} (character space) for the chapter to hang the glider and Moss on
  glidePose(R, K, leg, arm, fN, fF, hand, far, t, breath) {
    const gl = this.glide, gw = clamp(gl.w || 0, 0, 1), pr = sstep(0, 1, clamp(gl.prone || 0, 0, 1)) * gw;
    const th = -pr * (gl.ang !== undefined ? gl.ang : 1.42) + (gl.pitch || 0) * gw, P = Camper3D.GLIDE_P;
    this.setPivot(P[0], P[1]);
    if (gl.harness && !this.hnM) this.hnM = strapRings(this, Camper3D.HARNESS);
    const dH = K.hips.y - R.rest('thigh_R').y, jyP = K.ank + K.reach - 0.03;
    R.rootPos.x = lerp(R.rootPos.x, 0, pr); R.rootPos.y = lerp(R.rootPos.y, jyP + dH, pr); R.rootPos.z = lerp(R.rootPos.z, 0, pr);
    // lying in the harness: the back arched a little, the head lifted to look ahead (absolute turns, as everywhere in the rig)
    const lk = clamp(gl.look || 0, -1, 1), sw = clamp(gl.sway || 0, 0, 1);
    const blend = (name, q) => { const b = R.b[name], c = b.set ? Q().copy(b.D) : Q(); R.rot(name, c.slerp(q, pr)); };
    blend('hips', qz(0.04)); blend('spine', qz(0.12 + breath * 0.01)); blend('chest', qz(0.22 + breath * 0.02));
    blend('neck', qz(0.72 + 0.16 * lk)); blend('head', qm(qz(1.12 + 0.24 * lk + 0.03 * Math.sin(t * 0.7)), qy(0.12 * Math.sin(t * 0.31))));
    blend('pack', qz(0.2)); blend('scarf', qz(0.5 + 0.12 * Math.sin(t * 7.3) * sw));
    // the legs hang together from the harness, knees a little bent, toes trailing; they swing gently in the air
    const s1 = Math.sin(t * 1.6) * 0.035 * sw, s2 = Math.sin(t * 1.6 + 1.1) * 0.035 * sw;
    const pN = [K.ankX + 0.02 + s1, K.ank + 0.13, 0.42, 0], pF = [K.ankX - 0.07 + s2, K.ank + 0.17, 0.5, 0];
    const mix = (a, b) => [lerp(a[0], b[0], pr), lerp(a[1], b[1], pr), lerp(a[2], b[2], pr), a[3] * (1 - pr)];
    leg('L', mix(fF, pF)); leg('R', mix(fN, pN));
    // the hands: on the uprights while running, on the base bar flying (the wrist a palm short of the bar, along the reach)
    const cs = Math.cos(th), sn = Math.sin(th);
    const toM = (c) => { const dx = c[0] - P[0], dy = c[1] - P[1]; return [P[0] + dx * cs + dy * sn, P[1] - dx * sn + dy * cs]; };
    const toC = (m) => { const dx = m[0] - P[0], dy = m[1] - P[1]; return [P[0] + dx * cs - dy * sn, P[1] + dx * sn + dy * cs]; };
    const gp = (s, g) => { const sh = R.pos('upper_arm_' + s, Vn()), m = toM(g), dx = m[0] - sh.x, dy = m[1] - sh.y, d = Math.hypot(dx, dy) || 1; return [m[0] - dx / d * 0.07, m[1] - dy / d * 0.07]; };
    if (gl.grip) { const gN = gp('R', gl.grip), gF = gp('L', gl.gripF || gl.grip);
      far = arm('L', 0, [[far[0], far[1], 1], [gF[0], gF[1], gw]]); hand = arm('R', 0, [[hand[0], hand[1], 1], [gN[0], gN[1], gw]]); }
    const pk = R.pos('pack', Vn()), C = Camper3D.GLIDE_PACK;
    this.glR = { th, P, pack: toC([pk.x, pk.y]), top: toC([pk.x + C.top[0], pk.y + C.top[1]]), out: toC([pk.x + C.out[0], pk.y + C.out[1]]), hang: toC(C.hang), shN: toC([R.pos('upper_arm_R', V).x, V.y]) };
    return [hand, far];
  }
  render() { this.draw(); }
}
// (rio) the glide: the body's turning point, Moss's seat on the pack (offsets from the pack bone, model space: on its top standing, on its
// outer face lying), the harness's hang point; the straps (strapRings)
Camper3D.GLIDE_P = [0, 1.02];
Camper3D.GLIDE_PACK = { top: [-0.02, 0.3], out: [-0.24, 0.04], hang: [-0.15, 1.15] };
Camper3D.HARNESS = [
  { bone: 'chest', axis: ['spine', 'neck'], from: ['chest', 'spine'], off: 0.0, slab: 0.03, th: 0.028, col: [0.16, 0.2, 0.32], grow: 1.08 },
  { bone: 'hips', axis: ['hips', 'spine'], from: ['hips', 'spine'], off: 0.04, slab: 0.03, th: 0.034, col: [0.16, 0.2, 0.32], grow: 1.07 },
  { bone: 'thigh_R', axis: ['thigh_R', 'shin_R'], from: ['thigh_R'], off: 0.07, slab: 0.025, th: 0.026, col: [0.16, 0.2, 0.32], grow: 1.1 },
  { bone: 'thigh_L', axis: ['thigh_L', 'shin_L'], from: ['thigh_L'], off: 0.07, slab: 0.025, th: 0.026, col: [0.16, 0.2, 0.32], grow: 1.1 },
];
// (rio) straps round a rigged body, carried by its bones: each ring lies across the axis between two bones, through a point off
// (fraction of that bone-to-bone length) past r.bone, sized round the vertices near that plane that the bones in r.from carry.
// Measured in the model's bind space, so a ring sits on the body in any pose. Returns the ring meshes (made visible by the caller)
function strapRings(A, rings) {
  const mesh = A.rig.mesh, geo = mesh.geometry, pos = geo.attributes.position, si = geo.attributes.skinIndex, swt = geo.attributes.skinWeight, sk = mesh.skeleton, out = [];
  const bi = (n) => sk.bones.findIndex((b) => b.name === n);
  const bp = (i) => new THREE.Vector3().setFromMatrixPosition(Q4().copy(sk.boneInverses[i]).invert());
  const v = new THREE.Vector3(), d = new THREE.Vector3();
  for (const r of rings) {
    const ib = bi(r.bone), i0 = bi(r.axis[0]), i1 = bi(r.axis[1]); if (ib < 0 || i0 < 0 || i1 < 0) continue;
    const a0 = bp(i0), a1 = bp(i1), ax = a1.clone().sub(a0), L = ax.length(); ax.normalize();
    const c = bp(ib).addScaledVector(ax, (r.off || 0) * L);
    const e1 = Math.abs(ax.y) < 0.8 ? new THREE.Vector3(0, 1, 0) : new THREE.Vector3(1, 0, 0); e1.addScaledVector(ax, -e1.dot(ax)).normalize(); const e2 = new THREE.Vector3().crossVectors(ax, e1);
    const own = new Set(r.from.map(bi)), slab = (r.slab || 0.03) * (L > 0 ? 1 : 1);
    let m1 = 1e9, M1 = -1e9, m2 = 1e9, M2 = -1e9, n = 0; const P1 = [], P2 = [];
    for (let i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos, i).applyMatrix4(mesh.bindMatrix); d.copy(v).sub(c);
      if (Math.abs(d.dot(ax)) > slab) continue;
      let bw = -1, bk = -1; for (let k = 0; k < 4; k++) { const w = swt.getComponent(i, k); if (w > bw) { bw = w; bk = si.getComponent(i, k); } }
      if (!own.has(bk)) continue;
      const p1 = d.dot(e1), p2 = d.dot(e2); m1 = Math.min(m1, p1); M1 = Math.max(M1, p1); m2 = Math.min(m2, p2); M2 = Math.max(M2, p2); n++; P1.push(p1); P2.push(p2);
    }
    if (n < 8) continue;
    // (r.pct: the body's own girth, without the fur tufts and stray vertices at the slab's edge that stood the strap up off his back)
    if (r.pct) { const q = (A, f) => A[Math.min(A.length - 1, Math.max(0, Math.round(f * (A.length - 1))))]; P1.sort((a, b) => a - b); P2.sort((a, b) => a - b); m1 = q(P1, r.pct); M1 = q(P1, 1 - r.pct); m2 = q(P2, r.pct); M2 = q(P2, 1 - r.pct); }
    const g = r.grow || 1.06, r1 = (M1 - m1) / 2 * g, r2 = (M2 - m2) / 2 * g, rA = (r1 + r2) / 2;
    const cen = c.clone().addScaledVector(e1, (m1 + M1) / 2).addScaledVector(e2, (m2 + M2) / 2);
    const T = Q4().makeBasis(e1.clone().multiplyScalar(r1), e2.clone().multiplyScalar(r2), ax.clone().multiplyScalar(rA)).setPosition(cen);
    const tg = new THREE.TorusGeometry(1, (r.th || 0.03) / rA, 6, 32), m = new THREE.Mesh(tg, makeMat({ flat: 1, col: r.col || [0.2, 0.2, 0.25], ...A.sh }));
    m.matrixAutoUpdate = false; m.matrix.copy(Q4().copy(sk.boneInverses[ib]).multiply(T)); m.frustumCulled = false; m.visible = false;
    sk.bones[ib].add(m); A.trash.push(tg, m.material); out.push(m);
    // (r.ring: a metal D-ring standing up on the strap's top, in the plane of the body's axis, where a tether clips on)
    if (r.ring) { const rr = r.ring, Tr = Q4().makeBasis(ax.clone().multiplyScalar(rr), e1.clone().multiplyScalar(rr), e2.clone().multiplyScalar(rr)).setPosition(cen.clone().addScaledVector(e1, r1 + rr * 0.55));
      const rg = new THREE.TorusGeometry(1, 0.28, 6, 20), rm = new THREE.Mesh(rg, makeMat({ flat: 1, col: [0.78, 0.8, 0.84], ...A.sh }));
      rm.matrixAutoUpdate = false; rm.matrix.copy(Q4().copy(sk.boneInverses[ib]).multiply(Tr)); rm.frustumCulled = false; rm.visible = false;
      sk.bones[ib].add(rm); A.trash.push(rg, rm.material); out.push(rm); }
  }
  return out;
}
const Q4 = () => new THREE.Matrix4();

// 1: the planted foot holds the ground exactly. Above 1 the steps get longer and calmer, and the feet slide by that much
// The planted foot is held to the ground, so above 1 this lengthens the step rather than sliding it (1.32: about 2.9 steps/s at 1.6 m/s, hips moving ~6 cm).
Camper3D.STRIDE = 1.32;
Camper3D.FEATURES = ['reach', 'lookAt', 'face', 'pet'];
// canoe: strokes on one side before the paddle changes sides (0: always the near side); depth of the near gunwale's plane
Camper3D.PALM_ROLL = 1.69;   // (clouds s.palmUp) the forearm roll that turns the near palm up
Camper3D.SWITCH = 3; Camper3D.HULL_Z = 0.34; Camper3D.HULL_ZB = -0.5; Camper3D.SEAT_DROP = 0.24; Camper3D.NEAR_TOP = [0.07, 0.16];
// share of the paddle cycle spent pulling; seconds to turn round
Camper3D.PULL = 0.42; Camper3D.TURN = 0.22; Camper3D.PAD_RATE = 0.7;
// the karst raft's pole stroke: seconds to plant, least seconds to push, metres the raft slides per push, how far back the tip may get, seconds to recover
Camper3D.POLE = { plant: 0.34, push: 1.25, travel: 2.1, reachBack: 2.0, rec: 1.0 };

const DROP_DN = 12, DROP_UP = 9;   // how fast (1/s) the body gives way to a stretched leg, and comes back up
// ------------------------------------------------------------------ dog
export class Dog3D extends Actor3D {
  constructor() {
    super();
    const q = Dog3D.RES || 1;   // render-target scale (a close camera can ask for more pixels); the framing in metres is the same
    this.setup(xmasOn() ? ART3D.xmas.dog : ART3D.dog, Math.round(896 * q), Math.round(576 * q), 384 * q, Math.round(448 * q), Math.round(488 * q));
    this.lineMat.uniforms.uLineZ.value = Dog3D.LINE_Z;
    this.phase = 0; this.gait = 0; this.run = 0; this.sit = 0; this.sniff = 0; this.t = 0; this.wag = 0.3; this.bark = 0; this.pant = 0; this.alert = 0; this.lie = 0;
    this.stepped = 0; this.wind = 0; this.v = 0; this.amp = 0; this.trot = 0; this.wagPh = 0;
    this.tongue = 0; this.play = 0; this.shakeU = 1; this.jumpU = 1; this.lookW = 0; this.lookL = 1; this.pet = 0; this.rest = 14 + Math.random() * 14;
    this.gaze = new Whim(1.8, 4.5, 3.2); this.ears = [{ t: 1, v: 0 }, { t: 2.3, v: 0 }];
    this.turnU = 1; this.turnPend = false; this.faceL = undefined; this.tilt = 0; this.strokeW = 0; this.strokePh = 0; this.petPts = { neck: [0.25, 0.6], back: [-0.05, 0.55] };
    this.setPivot(-0.05, 0);
    const R = this.rig, K = this.K = {};
    const len = (a, b) => { const d = R.dir(a, b, null, V); return Math.hypot(d.x, d.y); }, ang = (a, b) => { const d = R.dir(a, b, null, V); return Math.atan2(d.y, d.x); };
    K.hips = R.rest('hips').clone();
    K.f1 = len('f_upper_R', 'f_lower_R'); K.f2 = len('f_lower_R', 'f_paw_R'); K.af1 = ang('f_upper_R', 'f_lower_R'); K.af2 = ang('f_lower_R', 'f_paw_R');
    K.h1 = len('h_thigh_R', 'h_shank_R'); K.h2 = len('h_shank_R', 'h_paw_R'); K.ah1 = ang('h_thigh_R', 'h_shank_R'); K.ah2 = ang('h_shank_R', 'h_paw_R');
    K.wrist = R.rest('f_paw_R').clone(); K.hock = R.rest('h_paw_R').clone();
    K.toe = new THREE.Vector3(-0.32, 0.03, 0); K.hm = Math.hypot(K.toe.x - K.hock.x, K.toe.y - K.hock.y); K.am = Math.atan2(K.toe.y - K.hock.y, K.toe.x - K.hock.x);
    K.fReach = (K.f1 + K.f2) * 0.992; K.hReach = (K.h1 + K.h2) * 0.985;
    if (xmasOn()) xmasDog(this);   // (X1) collar, bell, Santa hat
    this.pose(); this.draw();
  }
  cycle(v, run) { return lerp(lerp(0.44, 0.66, clamp(v / 2.4, 0, 1)), 0.9 + 0.1 * v, run); }
  // s: {dt, speed, sit, sniff, wag (0..1), bark (trigger), alert, lie, pant, wind}
  //  + optional {shake (trigger), play, lookAt, jump (trigger), face (+1/-1, animated turn), stroke (0..1 phase of the camper's
  //              petting stroke while being petted), tilt (radians: the canoe's pitch under a dog sitting in the bow)}
  update(s) {
    const dt = s.dt; this.t += dt; const k = (r) => ease(dt, r), v = Math.max(0, s.speed || 0);
    this.odo = (this.odo || 0) + v * dt; this.dtL = dt;   // ground covered, for the planted paws
    this.toCamW = s.toCam || 0; this._dtC = dt;
    this.awayW = s.away || 0;   // (india, gated: only l25_india.js passes it) turned to walk away from the camera
    const sp = this.sp || (this.sp = { sit: new Spring(this.sit), lie: new Spring(this.lie), sniff: new Spring(this.sniff), play: new Spring(this.play), pet: new Spring(this.pet), alert: new Spring(this.alert), stroke: new Spring(0) });
    // turning round: stand up first, then a 0.3 s turn through facing the camera with the spine curving into it
    const want = s.face !== undefined ? (s.face < 0 ? -1 : 1) : this.uFace.value;
    if (this.faceL === undefined) this.faceL = want;
    // (optional this.turnEase, gated: only l35_xsleigh.js sets it, here and on the camper: a turn still waiting for him to stand up is simply dropped if he is to face the old way after all)
    if (want !== this.faceL && this.turnEase && this.turnPend) { this.faceL = want; this.turnU = 1; this.turnPend = false; }
    if (want !== this.faceL) { this.faceL = want; const mid = !this.turnPend && this.turnU < 1; this.turnU = mid ? 1 - this.turnU : 0; this.turnPend = !mid; }   // (changing his mind half-way: he turns back from where he is)
    if (this.turnPend && this.sit < 0.25 && this.lie < 0.25) this.turnPend = false;
    if (!this.turnPend && this.turnU < 1) this.turnU = Math.min(1, this.turnU + dt / 0.32);
    this.turning = this.turnPend || this.turnU < 1;
    this.tilt = s.tilt || 0;
    // optional (rio): s.harness, a little harness round his chest and middle (strapRings); off without it
    if (s.harness && !this.hnM) this.hnM = strapRings(this, Dog3D.HARNESS);
    if (this.hnM) for (const m of this.hnM) m.visible = !!s.harness;
    this.steps = typeof s.steps === 'function' ? s.steps : null;   // optional: floor height under a point dx (world m) from the feet, relative to them (stairs)
    this.v = lerp(this.v, v, k(12));
    this.gait = lerp(this.gait, clamp(v / 1.6, 0, 1), k(9));
    this.amp = lerp(this.amp, sstep(0.04, 0.6, v), k(9));
    this.trot = lerp(this.trot, sstep(0.9, 1.9, v), k(6));
    this.run = lerp(this.run, clamp((v - 3.1) / 1.7, 0, 1), k(5));
    const prev = this.phase;
    this.phase += dt * v / (this.cycle(this.v, this.run) * Math.max(this.amp, 0.15));   // planted paws move exactly with the ground
    if (this.amp < 0.04) this.phase = lerp(this.phase, Math.round(this.phase) + 0.1, k(3));
    this.stepped = Math.floor(prev * 2) !== Math.floor(this.phase * 2) && this.gait > 0.3 ? 1 : 0;
    const hold = this.turnPend;
    this.sit = clamp(sp.sit.step(s.sit && !hold ? 1 : 0, 6, dt), 0, 1); this.sniff = clamp(sp.sniff.step(s.sniff ? 1 : 0, 6, dt), 0, 1);
    this.lie = clamp(sp.lie.step(s.lie && !hold ? 1 : 0, 3.5, dt), 0, 1);
    this.alert = clamp(sp.alert.step(s.alert ? 1 : 0, 7, dt), 0, 1); this.wag = lerp(this.wag, s.wag !== undefined ? s.wag : 0.3, k(4));
    const st = typeof s.stroke === 'number' && isFinite(s.stroke);
    this.strokeW = clamp(sp.stroke.step(st ? 1 : 0, 5, dt), 0, 1); if (st) this.strokePh = s.stroke;
    this.pant = lerp(this.pant, s.pant ? 1 : 0, k(3)); this.wind = lerp(this.wind, s.wind || 0, k(3)); this.tongue = lerp(this.tongue, s.pant ? 1 : 0, k(4));
    // (optional this.barkRise seconds, gated: only l35_xsleigh.js sets it: the bark's head lift and open mouth ease in over that time, not in one frame)
    if (s.bark) { if (this.barkRise > 0) this.barkU = 0; else this.bark = 1; }
    if (this.barkRise > 0 && this.barkU < 1) { this.barkU = Math.min(1, this.barkU + dt / this.barkRise); const q = this.barkU; this.bark = Math.max(this.bark, q * q * (3 - 2 * q)); } else this.bark = Math.max(0, this.bark - dt * 3.2);
    this.howl = lerp(this.howl || 0, s.howl ? 1 : 0, 1 - Math.exp(-dt * (s.howl ? 3.5 : 2.5)));   // optional s.howl: head thrown up, muzzle to the sky, mouth open (singing along)
    // optional (lavender): s.nose 0..1, nose up into the wind, sniffing it; s.sneeze (trigger): the head tips back, then snaps down with a snort
    this.nose = lerp(this.nose || 0, clamp(+s.nose || 0, 0, 1), 1 - Math.exp(-dt * 3));
    if (s.sneeze && !(this.snzU < 1)) this.snzU = 0;
    if (this.snzU < 1) { const u0 = this.snzU; this.snzU = Math.min(1, this.snzU + dt / 0.95); if (u0 < 0.4 && this.snzU >= 0.4) this.bark = Math.max(this.bark, 0.8); }
    // optional inputs
    this.play = clamp(sp.play.step(s.play && !hold ? 1 : 0, 6, dt), 0, 1);
    if (s.shake && this.shakeU >= 1) this.shakeU = 0; if (this.shakeU < 1) this.shakeU = Math.min(1, this.shakeU + dt / 0.9);
    if (s.jump && this.jumpU >= 1) this.jumpU = 0; if (this.jumpU < 1) this.jumpU = Math.min(1, this.jumpU + dt / 0.45);
    // a played dog (dogplay.js): air = vertical speed (m/s) while off the ground, land = trigger, carry = something held in the jaw
    const air = typeof s.air === 'number' && isFinite(s.air);
    this.airW = lerp(this.airW || 0, air ? 1 : 0, k(air ? 11 : 14)); if (air) this.airV = lerp(this.airV || 0, clamp(s.air / 5, -1, 1), k(12));
    if (s.land) { this.landU = 0; this.landD = s.land === 'up' ? 0.13 : 0.3; } if (this.landU !== undefined && this.landU < 1) this.landU = Math.min(1, this.landU + dt / (this.landD || 0.3));   // land: true (a landing) or 'up' (gathering for a jump)
    if (s.carry !== undefined || this._carry) this.setCarry(s.carry || null);
    const la = typeof s.lookAt === 'number' && isFinite(s.lookAt);
    if (s.lookSide !== undefined || this.lookW < 0.02) this.lookSide = s.lookSide || 1;   // (xworkshop, gated: only l34_doors.js passes it) which side he looks round to: 1 toward the camera's side, below 0 the far side
    this.lookW = lerp(this.lookW, la ? 1 : 0, k(5)); if (la) this.lookL = s.lookAt * this.uFace.value;
    // looking behind or ahead: the head swings over, never flips (the target passing him, or a turn changing which side it is on)
    this.lookB = this.lookW < 0.05 ? (this.lookL < 0 ? 1 : 0) : lerp(this.lookB === undefined ? (this.lookL < 0 ? 1 : 0) : this.lookB, this.lookL < 0 ? 1 : 0, k(8));
    this.pet = clamp(sp.pet.step((s.sit && (s.wag || 0) > 0.85) || st ? 1 : 0, 4, dt), 0, 1);
    // idle life: glances (up at the camper, nose to the wind), head tilts, ear flicks, now and then a shake
    const still = this.amp < 0.06, busy = s.sniff || s.lie || this.play > 0.3;
    this.gaze.step(dt, () => pickOf(still ? [[0, 0, 0], [0, 0, 0], [-0.75, 0.32, 0], [-0.35, 0.2, 0.28], [0, 0.4, 0], [-0.2, 0.05, -0.3], [0.1, -0.1, 0]] : [[0, 0, 0], [0, 0, 0], [-0.3, 0.1, 0]]), busy ? 0.25 : 1);
    for (const e of this.ears) { e.t -= dt; e.v = Math.max(0, e.v - dt * 5); if (e.t <= 0) { e.t = 0.8 + Math.random() * 4; e.v = 1; } }
    if (still && !busy && !s.sit && this.shakeU >= 1) { this.rest -= dt; if (this.rest <= 0) { this.rest = 18 + Math.random() * 22; this.shakeU = 0; } }
    this.wagPh += dt * (7 + Math.max(this.wag, this.play, this.pet) * 9);
    this.pose(); this.draw();
  }
  // contact point of one paw: [x offset from its stance centre, lift, air(0..1), swing u]
  paw(p, duty, sweep, lift) {
    p = frac(p);
    if (p < duty) return [lerp(sweep * 0.5, -sweep * 0.5, p / duty), 0, 0, 0];
    const u = (p - duty) / (1 - duty), m = -sweep / duty * (1 - duty) * 0.5;
    return [herm(-sweep * 0.5, sweep * 0.5, m, m, u), lift * Math.sin(Math.PI * Math.pow(u, 0.85)), Math.sin(Math.PI * u), u];
  }
  pose() {
    qi = 0; vi = 0;
    const R = this.rig, K = this.K, t = this.t, ph = this.phase, g = this.gait, amp = this.amp, run = this.run, trot = this.trot, sn = this.sniff, bark = this.bark, al = this.alert;
    // a turn starts as the old picture seen from behind (the quad is mirrored and the model spun at once), so what leans toward the
    // camera must lean away at that moment: side-to-side angles and the near/far legs start mirrored and come back over the turn
    const mz = this.turnPend ? -1 : this.turnU < 1 ? -Math.cos(Math.PI * sstep(0, 1, this.turnU)) : 1, swp = mz < 0;
    // sitting and lying fold in order: the rear goes down first, then the front; getting up, the front rises first
    const lieA = sstep(0, 0.55, this.lie), lie = sstep(0.45, 1, this.lie), rear = Math.max(this.sit, lieA);
    const wR = sstep(0, 0.75, rear) * (1 - lie), wF = sstep(0.3, 1, rear) * (1 - lie), stand = 1 - Math.max(rear, lie), down = Math.max(sstep(0, 0.75, rear), lie);
    const v = this.v, breath = Math.sin(t * (1.9 + this.pant * 9)), pl = this.play * stand, pet = this.pet;
    const ju = this.jumpU, hop = ju < 1 ? Math.sin(Math.PI * ju) : 0, jp = ju < 1 ? Math.sin(TAU * ju) : 0;
    const su = this.shakeU, se = su < 1 ? Math.sin(Math.PI * su) : 0, sp = su * 40;                    // a shake runs from the nose to the tail
    const shk = (lag) => se * Math.sin(sp - lag);
    R.begin();
    // ---- gait timing: walk (four beats) -> trot (diagonal pairs) -> bounding run
    const duty = lerp(lerp(0.64, 0.5, trot), 0.27, run), L = this.cycle(v, run), sweep = duty * L * amp;
    const pHR = ph, pHL = ph + lerp(0.5, 0.12, run), pFR = ph + lerp(lerp(0.25, 0.5, trot), 0.56, run), pFL = ph + lerp(lerp(0.75, 1.0, trot), 1.44, run);
    const liftF = lerp(0.06, 0.12, run) * amp, liftH = lerp(0.05, 0.11, run) * amp;
    // ---- body
    const bobT = -Math.cos(ph * TAU * 2) * 0.014 * g * (1 - run);
    const gp = Math.sin(TAU * (ph - 0.08)) * 0.16 * run * amp, flex = Math.cos(TAU * (ph - 0.93)) * 0.27 * run * amp, gy = Math.sin(TAU * (ph - 0.2)) * 0.04 * run * amp;
    let hx = K.hips.x + 0.012 * shk(1.2), hy = K.hips.y - 0.006 - 0.025 * se + bobT + gy + breath * 0.003 * (1 - amp) + 0.15 * hop, pH = gp + flex * 0.6 + 0.2 * jp, pS = gp + 0.1 * jp, pC = gp - flex * 0.5 - 0.06 * jp;
    const sx = (Math.sin(t * 0.5) + 0.5 * Math.sin(t * 0.21 + 2)) * 0.01 * stand * (1 - amp);
    hx += sx; pH -= sn * 0.3 * stand; pS -= sn * 0.38 * stand; pC -= sn * 0.46 * stand;
    pH += bark * 0.06 * stand; pC += bark * 0.05;
    // in the air: the body follows the arc (nose up rising, down falling); a hard landing dips through the chest
    const aw = this.airW || 0, av = this.airV || 0, lnd = this.landU !== undefined && this.landU < 1 ? Math.sin(Math.PI * this.landU) : 0;
    hy -= 0.075 * lnd; pH += aw * 0.32 * av - 0.08 * lnd; pS += aw * 0.14 * av; pC += aw * 0.08 * av - 0.07 * lnd;
    pH -= 0.4 * pl; pS -= 0.46 * pl; pC -= 0.5 * pl; hx -= 0.03 * pl;                                  // play bow: chest to the ground, rear in the air
    const wsum = stand + wR + lie, m3 = (a, b, c, w) => (a * (wsum - w - lie) + b * w + c * lie) / wsum;
    hx = m3(hx, Dog3D.SIT_X + 0.03 * pet, -0.27, wR); hy = m3(hy, 0.2, 0.19, wR); pH = m3(pH, 0.82, 0.1, wR); pS = m3(pS, 0.72 - 0.05 * pet, 0.05, wF); pC = m3(pC, 0.46 + bark * 0.05 - 0.06 * pet, 0.02 + bark * 0.04, wF);
    R.rootPos.set(hx, hy, 0);
    const roll = mz * Math.sin(ph * TAU) * 0.035 * amp * (1 - run), wig = mz * Math.sin(this.wagPh) * (0.06 * pet + 0.05 * pl + 0.05 * this.wag * (1 - amp) * stand + 0.02 * this.wag * (1 - amp));
    const tc = this.turnPend ? 0 : Math.sin(Math.PI * this.turnU);               // the spine curves into a turn
    const lkb = mz * this.lookW * (this.lookB || 0) * (this.lookSide || 1);
    R.rot('hips', qm(qz(pH), qm(qy(wig + 0.25 * tc + 0.08 * lkb), qx(roll - 0.5 * shk(2.2))))); R.rot('spine', qm(qz(pS), qx(0.55 * shk(1.4)))); R.rot('chest', qm(qz(pC + breath * 0.02), qm(qy(-wig * 0.5 + 0.12 * shk(0.7) - 0.2 * tc - 0.25 * lkb), qx(-roll + 0.65 * shk(0.7)))));
    // ---- paw targets
    const tuck = 0.07 * hop, plantOK = stand > 0.6 && !this.turning && aw < 0.2 && pl < 0.3 && hop < 0.05 && !(this.shakeU < 1);
    // standing still the paws are a little staggered; sitting, the front paws stay planted and the body tips back over them,
    // the hind paws take one small lifted step in under the hips; lying, the front paws walk out
    // (optional this.legEase, gated: only the four Christmas chapters set it) half-way through a turn the near and far legs trade places in the
    // step cycle; they change over while he faces the camera (~0.13 s) instead of in one frame (both front paws jumped 20-25 cm there)
    const lgk = this.legEase && !this.turnPend && this.turnU < 1 ? (swp ? 1 - sstep(-0.85, 0.85, mz) : sstep(-0.85, 0.85, mz)) : 1, trade = (q, po, lift) => { if (lgk < 1) { const q2 = this.paw(po, duty, sweep, lift); for (let i = 0; i < 4; i++) q[i] = lerp(q2[i], q[i], lgk); } return q; };
    const front = (s, p, po) => {
      const l = swp ? (s === 'R' ? 'L' : 'R') : s;
      const q = trade(this.paw(p, duty, sweep, liftF), po, liftF), sh = R.pos('f_upper_' + s, V), stg = lerp(l === 'R' ? -0.018 : 0.022, l === 'R' ? 0.022 : -0.018, lgk) * (1 - amp);
      let x = K.wrist.x + 0.01 + 0.05 * run * amp + q[0] + stg, y = K.wrist.y + q[1] + 0.15 * hop + tuck;
      x = this.plant('F' + l, x, q, plantOK); y += this.plantLift;   // a planted paw holds its ground while the gait changes under it
      x += aw * (0.09 + 0.1 * Math.max(0, -av)) * (s === 'R' ? 1 : 0.8); y += aw * (0.05 + 0.17 * Math.max(0, av)) * (s === 'R' ? 1 : 0.85);   // in the air: tucked up rising, reaching for the ground falling
      const fs = sstep(0.5, 1, wF);                 // late in the sit, a short lifted step back under the shoulders
      x = lerp(x, sh.x + 0.03, fs); y += 0.03 * Math.sin(Math.PI * fs);
      x = lerp(x, sh.x + 0.25, lie); y = lerp(y, 0.04, lie) + 0.035 * Math.sin(Math.PI * lie);
      x = lerp(x, sh.x + 0.2 + (s === 'R' ? 0.03 : 0), pl); y = lerp(y, 0.05, pl);
      if (this.steps) y += this.stepAt(x, q);   // optional s.steps: the paw stands on the stair tread under it
      return [x, y, Math.max(q[2] * stand, hop), q[3], sh.x, sh.y];
    };
    const hind = (s, p, po) => {
      const l = swp ? (s === 'R' ? 'L' : 'R') : s;
      const q = trade(this.paw(p, duty, sweep, liftH), po, liftH), hp = R.pos('h_thigh_' + s, V), stg = lerp(l === 'R' ? 0.014 : -0.016, l === 'R' ? -0.016 : 0.014, lgk) * (1 - amp);
      let x = K.toe.x - 0.02 * run * amp + q[0] + stg, y = K.toe.y + q[1] + 0.15 * hop + tuck;
      x = this.plant('H' + l, x, q, plantOK); y += this.plantLift;
      x -= aw * 0.15 * Math.max(0, av) * (s === 'R' ? 1 : 0.85); y += aw * (0.04 + 0.13 * Math.max(0, -av));                                // pushed off behind rising, tucked under falling
      let am = K.am - q[2] * (0.5 + 0.4 * run) * amp - 0.5 * hop;                 // the hock follows through behind on push-off, tucks under in the swing
      const dn = sstep(0, 1, down);
      x = lerp(x, Dog3D.SIT_X + Dog3D.SIT_TOE, dn); y = lerp(y, 0.03, down) + 0.04 * Math.sin(Math.PI * sstep(0.05, 0.7, down)); am = lerp(am, -0.16, down);
      if (this.steps) y += this.stepAt(x, q);
      return [x - Math.cos(am) * K.hm, y - Math.sin(am) * K.hm, Math.max(q[2] * stand, hop), am, hp.x, hp.y];
    };
    const tFR = front('R', swp ? pFL : pFR, swp ? pFR : pFL), tFL = front('L', swp ? pFR : pFL, swp ? pFL : pFR), tHR = hind('R', swp ? pHL : pHR, swp ? pHR : pHL), tHL = hind('L', swp ? pHR : pHL, swp ? pHL : pHR);
    // the body never rides higher than the planted legs can reach
    const allow = (f, reach) => f[1] + Math.sqrt(Math.max(1e-4, reach * reach - (f[0] - f[4]) * (f[0] - f[4]))) + 0.25 * f[2] - f[5];
    // (it sinks and rises over a few frames: the limit lets go the moment a stretched paw lifts, which read as a one-frame dip)
    const dropT = Math.min(0, allow(tFR, K.fReach), allow(tFL, K.fReach), allow(tHR, K.hReach), allow(tHL, K.hReach)), dk = this.dtL || 1 / 60;
    this.drop = this.drop === undefined ? dropT : lerp(this.drop, dropT, ease(dk, dropT < this.drop ? DROP_DN : DROP_UP));
    R.rootPos.y += this.drop;
    // ---- legs
    const fleg = (s, f) => {
      const j = R.pos('f_upper_' + s, V), k = ik(j.x, j.y, f[0], f[1], K.f1, K.f2, -1);
      R.rot('f_upper_' + s, qz(Math.atan2(k[1] - j.y, k[0] - j.x) - K.af1));
      R.rot('f_lower_' + s, qz(Math.atan2(k[3] - k[1], k[2] - k[0]) - K.af2));
      R.rot('f_paw_' + s, qz(-Math.sin(Math.PI * f[3]) * (0.9 + 0.5 * run) * amp * stand + lie * 0.5 + pl * 0.5 - hop * 0.6));
    };
    const hleg = (s, f) => {
      const j = R.pos('h_thigh_' + s, V), k = ik(j.x, j.y, f[0], f[1], K.h1, K.h2, 1);
      R.rot('h_thigh_' + s, qz(Math.atan2(k[1] - j.y, k[0] - j.x) - K.ah1));
      R.rot('h_shank_' + s, qz(Math.atan2(k[3] - k[1], k[2] - k[0]) - K.ah2));
      R.rot('h_paw_' + s, qz(f[3] - K.am));
    };
    fleg('L', tFL); hleg('L', tHL); fleg('R', tFR); hleg('R', tHR);
    // ---- neck, head: the eyes wander, follow what the game points at, lift to the hand that pets
    if (this.turnEase) { const q = Math.abs(this.lookL) < 2.6 ? 1 : 0; this.lkNr = this.lkNr === undefined || this.lookW < 0.02 ? q : lerp(this.lkNr, q, ease(this._dtC || 0.016, 10)); }   // (gated, see the camper's lkNr)
    const lk = this.lookW, lb = this.lookB || 0, gz = this.gaze.v, quiet = (1 - sn) * (1 - lie * 0.7);
    const sw = this.strokeW, lean = sw * (0.5 + 0.5 * Math.cos(TAU * this.strokePh));     // pushes up into the hand as each stroke starts
    let gYaw = gz[0] * quiet * (1 - sw), gPit = gz[1] * quiet * (1 - sw), gTilt = gz[2] * quiet * (1 - sw) + 0.2 * pet * Math.sin(t * 1.3) + 0.12 * sw;
    gYaw = lerp(gYaw, lerp(-0.12, -1.8 * (this.lookSide || 1), lb), lk); gPit = lerp(gPit, lerp(this.turnEase ? lerp(0.06, 0.34, this.lkNr) : Math.abs(this.lookL) < 2.6 ? 0.34 : 0.06, 0.22, lb), lk) + 0.2 * pet + 0.3 * pl;
    const scent = gz[1] > 0.3 && gz[0] > -0.2 ? Math.sin(t * 11) * 0.02 : 0;
    const hb = Math.sin(ph * TAU * 2 + 1) * 0.03 * g * (1 - run), pantB = this.pant * Math.sin(t * 13) * 0.012;
    const hw = this.howl || 0; gYaw *= 1 - hw; gPit *= 1 - hw; gTilt *= 1 - hw;
    if (this.nose > 0.002 || this.snzU < 1) { const nz = this.nose || 0, su = this.snzU < 1 ? this.snzU : 1, up = sstep(0, 0.38, su) * (1 - sstep(0.38, 0.46, su)), dn = sstep(0.38, 0.47, su) * (1 - sstep(0.55, 1, su));   // (lavender) s.nose / s.sneeze
      gYaw *= 1 - nz * 0.7; gPit = lerp(gPit, 0.42 + Math.sin(t * 10.5) * 0.025, nz) + 0.38 * up - 0.62 * dn; gTilt *= 1 - nz * 0.5; }
    const nA = hw * 0.95 + al * 0.14 + wF * 0.16 - sn * 1.3 - lie * 0.5 + bark * 0.22 + hb + gp * 0.4 + run * amp * -0.12 + Math.sin(t * 0.7) * 0.02 * (1 - amp) + gPit * 0.5 + 0.35 * pl + 0.12 * hop + 0.16 * lean;
    const hA = hw * 0.75 + al * 0.07 - sn * (0.95 + Math.sin(t * 9) * 0.04) - lie * 0.14 + bark * 0.4 - hb * 0.5 + pantB + this.pant * 0.06 + gPit * 0.5 + scent + 0.1 * hop + 0.14 * lean;
    const turn = mz * (-0.12 * (1 - sn) + gYaw) - 0.45 * tc, hq = qm(qz(hA - 0.12 * se), qm(qy(turn + 0.35 * shk(0.3)), qx(mz * gTilt + 1.0 * shk(0))));
    R.rot('neck', qm(qz(nA), qm(qy(turn * 0.45), qx(0.25 * shk(0.4))))); R.rot('head', hq);
    // mouth: a bark snaps it open and shut with the head jerk; panting holds it half open, tongue out over the lower lip
    const bu = 1 - bark, ob = bark > 0 ? (this.barkRise > 0 ? (this.barkU < 1 ? sstep(0.2, 1, this.barkU) : 1) : sstep(0, 0.14, bu)) * (1 - sstep(0.5, 0.92, bu)) : 0, to = this.tongue;
    const open = Math.max(ob * 0.38, this.pant * (0.24 + 0.05 * Math.sin(t * 13)), hw * (0.3 + 0.06 * Math.sin(t * 4.3)));
    const jq = qm(hq, qz(-open - (this._carry ? 0.09 : 0))); R.rot('jaw', jq);
    if (R.b.tongue) {
      const tq = qm(jq, qz(-0.06 * to)), sv = Vn(0.05 * to, 0.019 * to, 0).applyQuaternion(jq);
      R.rot('tongue', tq); R.shift('tongue', sv.x, sv.y, sv.z);
      R.rot('tongue2', qm(tq, qz(-(1.2 + 0.14 * Math.sin(t * 13 + 0.7)) * to)));
    }
    // ears: flick on their own, trail the trot and the wind, flap in a shake
    const lag = Math.sin(ph * TAU * 2 + 2.2) * 0.12 * g * (1 - run);
    const earW = 0.3 * se + Math.sin(t * 2.1) * 0.03 + this.wind * Math.sin(t * 11) * 0.14 - this.wind * 0.18 - al * 0.1 + bark * 0.22 + lie * 0.12 + run * amp * 0.2 + lag - 0.14 * hop + 0.1 * pet + 0.28 * sw + 0.3 * Math.abs(lkb);
    const E = this.ears, flick = (e) => Math.sin(e.v * e.v * 9) * 0.3 * e.v;
    R.rot('ear_R', qm(hq, qm(qz(earW + flick(E[0])), qx(0.7 * shk(-0.3))))); R.rot('ear_L', qm(hq, qm(qz(earW * 0.8 + flick(E[1]) + this.wind * Math.sin(t * 13 + 1) * 0.06 + 0.3 * se), qx(0.7 * shk(-0.3)))));
    // ---- tail: carried over the back; the wag starts at the root and runs out to the tip
    const w = Math.max(this.wag, pl, pet * 1.2), wa = 0.1 + 0.55 * w, wp = this.wagPh;
    const tailDown = lie * 0.75 + sn * 0.3 * stand - al * 0.12 + run * amp * 0.25 + this.wind * 0.1 - 0.3 * pl - 0.2 * hop + Math.sin(ph * TAU * 2 + 2.6) * 0.07 * g, tr = pH * 0.6 + tailDown;
    R.rot('tail1', qm(qz(tr), qm(qx(mz * Math.sin(wp) * wa * 0.4 + 0.5 * shk(2.8)), qz(Math.cos(wp) * wa * 0.42 + 0.25 * shk(2.8)))));
    R.rot('tail2', qm(qz(pH * 0.6 + tailDown * 1.3), qm(qx(mz * Math.sin(wp - 0.8) * wa * 0.8 + 0.7 * shk(3.3)), qz(Math.cos(wp - 0.8) * wa * 0.95 + this.wind * Math.sin(t * 9) * 0.05))));
    R.rot('tail3', qm(qz(pH * 0.6 + tailDown * 1.5), qm(qx(mz * Math.sin(wp - 1.6) * wa * 1.1 + 0.9 * shk(3.8)), qz(Math.cos(wp - 1.6) * wa * 1.05 + this.wind * Math.sin(t * 9 + 1) * 0.08))));
    // where a hand would stroke: the top of the neck and the middle of the back (model space, the dog's own facing)
    const nk = R.pos('neck', Vn()), bk = R.pos('spine', Vn());
    this.petPts.neck[0] = nk.x + 0.02; this.petPts.neck[1] = nk.y + 0.1; this.petPts.back[0] = bk.x; this.petPts.back[1] = bk.y + 0.11;
    // the mouth: where the jaw holds things (model space, the dog's own facing: world x = dog x + mouth[0] * facing)
    if (R.b.jaw) {
      const m = Vn().copy(Dog3D.MOUTH).applyQuaternion(jq).add(R.pos('jaw', Vn()));
      this.mouth = this.mouth || [0, 0]; this.mouth[0] = m.x; this.mouth[1] = m.y;
      this.mouthA = Math.atan2(2 * (jq.w * jq.z + jq.x * jq.y), 1 - 2 * (jq.y * jq.y + jq.z * jq.z));
      if (this.carryM) { const c = this._carry || {}; this.carryM.position.set(m.x, m.y, Dog3D.MOUTH_Z); this.carryM.rotation.set(0, 0, this.mouthA + (c.rot || 0)); }
    }
    // toCam (0..1, monarch chapter only via W.dogIn): turn three-quarters toward the camera, so his face shows (a butterfly on his nose)
    this.toCamK = lerp(this.toCamK || 0, this.toCamW || 0, ease(this._dtC || 0.016, 3));
    this.awayK = this.awayW || this.awayK ? lerp(this.awayK || 0, this.awayW || 0, ease(this._dtC || 0.016, 3.5)) : 0;
    this.pivot.rotation.set(0, (this.turnPend ? -Math.PI : -Math.PI * (1 - sstep(0, 1, this.turnU))) + this.toCamK * (this.faceL < 0 ? 1 : -1) * Dog3D.TO_CAM + this.awayK * Math.PI * 0.5 * (this.faceL < 0 ? -1 : 1), this.tilt);
    // (turnEase) the turn's axis lies 5 cm off his middle, so the mirrored quad drew him 10 cm further on in the turn's first frame: the axis starts mirrored too and comes over with the turn
    if (this.turnEase) this.pivot.position.x = -0.05 * (this.turnPend ? -1 : 2 * sstep(0, 1, this.turnU) - 1);
    R.apply();
    if (this.xm) this.xm.step(this, this.dtL || 1 / 60);   // (X1) outfit 'xmas': the bell and the hat's springs
  }
}
Dog3D.FEATURES = ['shake', 'play', 'lookAt', 'jump', 'face', 'stroke', 'tilt'];
Dog3D.TO_CAM = 0.95;   // radians a full toCam turns him toward the camera
// sitting: where the hips settle (x, metres from the feet anchor) and how far ahead of them the hind toes are set
Dog3D.SIT_X = -0.22; Dog3D.SIT_TOE = 0.08;
Dog3D.prototype.plant = function (key, x, q, ok) {
  // a paw on the ground stays where it stands while the body moves over it (no skating when the gait slows, stops or
  // changes); lifted, the difference it carries eases out over the swing, with a little lift if it has to move while standing
  const A = this.anch || (this.anch = {}), a = A[key] || (A[key] = { x: null, off: 0 }), dt = this.dtL || 1 / 60;
  this.plantLift = 0; if (!(this.odo >= 0)) this.odo = 0;
  if (ok && q[2] === 0) {
    if (a.x === null) a.x = this.odo + x + a.off;
    let px = a.x - this.odo; const e = px - x;
    if (Math.abs(e) > 0.09) { px = x + Math.sign(e) * 0.09; a.x = this.odo + px; }
    a.off = px - x; return px;
  }
  if (a.x !== null) { a.off = (a.x - this.odo) - x; a.x = null; }
  a.off *= Math.exp(-dt * (ok ? 7 : 12));
  if (ok && this.amp < 0.3) this.plantLift = Math.min(0.035, Math.abs(a.off) * 0.7);
  return x + a.off;
};
// stairs (s.steps): the tread height under a paw; a swinging paw looks a little ahead so it lifts over the nosing before it gets there
Dog3D.prototype.stepAt = function (x, q) {
  const G = this.steps, f = this.faceL || 1, a = q && q[2] > 0 ? 0.1 * (1 - q[3]) : 0;
  return a > 0 ? Math.max(G(x * f), G((x + a) * f)) : G(x * f);
};
Dog3D.RES = 1; Dog3D.LINE_Z = 0.035;   // render-target scale; how far (m) the ink pass sits behind the fur, so creases at the joints never show ink
// carry: something held in the jaw. c: a THREE.Texture (a painted cut-out, premultiplied), {tex, w, h, ox, oy, rot}
// (metres; ox, oy: where the bite is, from the picture's centre; rot: radians), or any THREE.Object3D; null lets go.
// The same object stays held until a different one is passed. Its place follows this.mouth / this.mouthA.
Dog3D.MOUTH = new THREE.Vector3(0.09, -0.035, 0); Dog3D.MOUTH_Z = 0.13;
Dog3D.prototype.setCarry = function (c) {
  if (c === this._carry) return;
  if (this.carryM) { this.inner.remove(this.carryM); if (this._carryOwn) for (const o of this._carryOwn) o.dispose(); this.carryM = null; this._carryOwn = null; }
  this._carry = c; if (!c) return;
  let m;
  if (c.isObject3D) m = c;
  else {
    const tex = c.isTexture ? c : c.tex, im = tex.image || {}, h = c.h || 0.16, w = c.w || h * ((im.width || 1) / (im.height || 1));
    const geo = new THREE.PlaneGeometry(w, h); geo.translate(-(c.ox || 0), -(c.oy || 0), 0);
    const mat = makeMat({ map: tex, flat: 2, blend: true, depth: false, ...this.sh });
    m = new THREE.Mesh(geo, mat); m.renderOrder = 5; this._carryOwn = [geo, mat];
  }
  m.frustumCulled = false; this.carryM = m; this.inner.add(m);
};
Dog3D.FEATURES.push('air', 'land', 'carry');
Camper3D.FEATURES.push('doze');

// for chapters that bring their own rigged character (the water city's gondolier, l15_venice.js)
// (rio) Moss's harness: a band behind his front legs (with the D-ring his tether clips to) and one round his middle; cobalt webbing, so it reads on his orange coat
Dog3D.HARNESS = [
  { bone: 'chest', axis: ['hips', 'chest'], from: ['chest', 'spine'], off: 0.12, slab: 0.03, th: 0.03, col: [0.12, 0.36, 0.9], grow: 1.1, pct: 0.05, ring: 0.034 },
  { bone: 'spine', axis: ['hips', 'chest'], from: ['spine', 'chest', 'hips'], off: 0.1, slab: 0.03, th: 0.03, col: [0.12, 0.36, 0.9], grow: 1.1, pct: 0.05 },
];
// ------------------------------------------------------------------ (X1 costume builder) the Christmas look, outfit 'xmas' (owner pick B)
// Only for chapters whose def sets outfit: 'xmas' (main.js calls setOutfit(def.outfit) before each chapter's world is made); every other
// chapter gets exactly the models and code paths it had. The camper wears hiker_xmas.glb (hiker.glb with the knit sweater and bobble hat
// painted on, same mesh, rig and UVs) and a cream pompom on a spring; Moss is dog_xmas.glb (the bandana taken off) with a braided collar
// skinned to his neck, a gold bell swinging from it, and a Santa hat on his head bone whose tip flops on a spring.
// Parts: art/chars3d/xmas_props.glb (artgen/char3d/xmas/props.py).
const xmasOn = () => ART3D.outfit === 'xmas' && !!ART3D.xmas;
export async function setOutfit(o) {
  ART3D.outfit = o === 'xmas' ? 'xmas' : null;
  if (!ART3D.outfit) return false;
  if (!ART3D.xmasP) ART3D.xmasP = loadXmas();
  await ART3D.xmasP;
  return !!ART3D.xmas;
}
// which camper: 'studio' (the Tripo Studio model on hiker.glb's skeleton, artgen/char3d/xmas/fit_studio_camper.py) or 'retex' (hiker.glb
// repainted, bake_hiker.py). ?xcam= picks one for a side-by-side.
const XQ = (k) => { try { return new URLSearchParams(location.search).get(k); } catch (e) { return null; } };
const XCAM = XQ('xcam') || 'studio', XMOSS = XQ('xmoss') || 'studio';   // ?xmoss=retex: dog_xmas.glb + the props' hat, collar and bell
async function loadXmas() {
  const L = new GLTFLoader(), base = 'art/chars3d/';
  const get = async (url) => { let err; for (let i = 0; i < 5; i++) { try { return await L.loadAsync(url + (i ? '?retry=' + i : '')); } catch (e) { err = e; await new Promise((r) => setTimeout(r, 250 * (i + 1) * (i + 1))); } } throw err; };
  try {
    const [h, d, p] = await Promise.all([get(base + (XCAM === 'retex' ? 'hiker_xmas.glb' : 'hiker_xmas_studio.glb')), get(base + (XMOSS === 'retex' ? 'dog_xmas.glb' : 'dog_xmas_studio.glb')), get(base + 'xmas_props.glb')]);
    // the Studio Moss brings his own hat and bell (separate meshes: they get springs), his collar is part of him
    let mossS = null; const take = (n) => { const o = d.scene.getObjectByName(n); if (!o) return null; const m = o.isMesh ? o : o.children.find((c) => c.isMesh); o.removeFromParent(); if (!m) return null; const t = m.material.map; if (t) { t.colorSpace = THREE.NoColorSpace; t.needsUpdate = true; } return { geo: m.geometry, ex: o.userData || {}, tex: t }; };
    { const hs = take('santa_hat_s'), bs = take('bell_s'); if (hs && bs) { hs.rest0 = hs.geo.attributes.position.array.slice(); hs.restN = hs.geo.attributes.normal.array.slice(); mossS = { hat: hs, bell: bs }; } }
    // the Studio camper brings its own pompom (a separate mesh, taken out of the scene so the rig does not draw it unparented)
    let camPom = null; const po = h.scene.getObjectByName('pompom');
    if (po) { const m = po.isMesh ? po : po.children.find((c) => c.isMesh); if (m) { const t = m.material.map; if (t) { t.colorSpace = THREE.NoColorSpace; t.needsUpdate = true; } camPom = { geo: m.geometry, ex: po.userData || m.userData || {}, tex: t }; } po.removeFromParent(); }
    const parts = {}; let tex = null;
    p.scene.traverse((o) => { if (o.isMesh) { parts[o.name] = { geo: o.geometry, ex: o.userData || {} }; tex = tex || o.material.map; } });
    for (const n of ['santa_hat', 'collar', 'bell', 'pompom']) if (!parts[n]) throw new Error('xmas_props: no ' + n);
    tex.colorSpace = THREE.NoColorSpace; tex.anisotropy = 4; tex.generateMipmaps = true; tex.minFilter = THREE.LinearMipmapLinearFilter; tex.needsUpdate = true;
    const hat = parts.santa_hat; hat.place = new THREE.Matrix4().fromArray(hat.ex.place); hat.rest0 = hat.geo.attributes.position.array.slice(); hat.restN = hat.geo.attributes.normal.array.slice();
    ART3D.xmas = { hiker: prep(h), dog: prep(d), parts, tex, camPom, mossS };
  } catch (e) { console.warn('chars3d: Christmas outfit missing, the usual look is used', e); ART3D.xmas = null; }
}
// a prop drawn like the character: painted shading and the inked contour (its own copies of the actor's shared uniforms)
function xmasMesh(A, geo, skinned, tex) {
  const X = ART3D.xmas, mat = makeMat({ map: tex || X.tex, ...A.sh }), lineMat = makeMat({ map: tex || X.tex, side: THREE.BackSide, line: 0.0045, ...A.sh });
  lineMat.uniforms.uLineZ.value = A.lineMat.uniforms.uLineZ.value;
  const mk = (m) => { const o = skinned ? new THREE.SkinnedMesh(geo, m) : new THREE.Mesh(geo, m); o.frustumCulled = false; if (skinned) o.bind(A.rig.mesh.skeleton, A.rig.mesh.bindMatrix); return o; };
  const g = new THREE.Group(); g.add(mk(mat), mk(lineMat)); A.trash.push(mat, lineMat);
  return g;
}
// a group riding on a bone: placed in model (rig root) space by M at rest, then carried by the bone
function onBone(A, bone, M) {
  const r = A.rig.b[bone], g = new THREE.Group(); g.matrixAutoUpdate = false;
  const rest = new THREE.Matrix4().compose(r.rp, r.rq, new THREE.Vector3(1, 1, 1));
  g.matrix.copy(rest.invert().multiply(M)); r.bone.add(g); return g;
}
// a 2D damped spring toward a target (the hat's bend, the pompom's tilt)
function spring2(s, tx, tz, w, z, dt) {
  const n = Math.max(1, Math.ceil(dt / 0.008)), h = dt / n;
  for (let i = 0; i < n; i++) { s.vx += (w * w * (tx - s.x) - 2 * z * w * s.vx) * h; s.vz += (w * w * (tz - s.z) - 2 * z * w * s.vz) * h; s.x += s.vx * h; s.z += s.vz * h; }
}
// how the bone's frame is being pushed: the felt 'down' (gravity minus the acceleration of point p), in the frame q, metres/s^2
function feltDown(st, p, q, dt) {
  const v = st.v || (st.v = new THREE.Vector3()), pp = st.p || (st.p = p.clone()), a = st.a || (st.a = new THREE.Vector3());
  if (dt > 0) { const nv = V2.copy(p).sub(pp).divideScalar(dt); a.lerp(Vn().copy(nv).sub(v).divideScalar(dt), 1 - Math.exp(-dt * 30)); v.copy(nv); }
  pp.copy(p);
  return Vn(-a.x, -9.8 - a.y, -a.z).applyQuaternion(Q().copy(q).invert());
}
const posedQ = (r) => Q().copy(r.wq).multiply(Q().copy(r.rq).invert());   // a bone's turn from its rest, model space
const posedP = (R, name, p, out) => { const r = R.b[name]; return out.copy(p).sub(r.rp).applyQuaternion(posedQ(r)).add(R.pos(name, Vn())); };
// the camper: the pompom on the bobble hat, on a spring about its foot at the crown
function xmasCamper(A) {
  const X = ART3D.xmas, P = X.camPom || X.parts.pompom, c = P.ex.place;
  const g = onBone(A, 'head', new THREE.Matrix4().makeTranslation(c[0], c[1], c[2]));
  const m = xmasMesh(A, P.geo, false, P.tex); g.add(m);
  A.xm = { m, crown: new THREE.Vector3(c[0], c[1], c[2]), pr: X.camPom ? 0.058 : 0.054, s: { x: 0, z: 0, vx: 0, vz: 0 }, fd: {},
    step(A, dt) {
      const R = A.rig, hq = posedQ(R.b.head), p = posedP(R, 'head', this.crown, Vn());
      const e = feltDown(this.fd, p, hq, dt);
      // the pompom leans with the felt down (a stop, a turn of the head), never more than ~20 degrees
      const tx = clamp(-e.x / 9.8 * 0.9, -0.34, 0.34), tz = clamp(-e.z / 9.8 * 0.9, -0.34, 0.34);
      spring2(this.s, tx, tz, 13, 0.3, dt);
      const ax = clamp(this.s.x, -0.38, 0.38), az = clamp(this.s.z, -0.38, 0.38);
      this.m.quaternion.setFromEuler(new THREE.Euler(-az, 0, ax));
      if (ART3D.dbg) this.clear(A);
    },
    // (tests only, ART3D.dbg) the gap between the pompom and the bedroll, metres (ART3D.dbgMin keeps the smallest seen)
    clear(A) {
      const R = A.rig, g = A.rig.mesh.geometry;
      if (!this.roll) { const pos = g.attributes.position, si = g.attributes.skinIndex, sw = g.attributes.skinWeight, pk = A.rig.mesh.skeleton.bones.findIndex((b) => b.name === 'pack'); this.roll = [];
        for (let i = 0; i < pos.count; i += 2) if (si.getComponent(i, 0) === pk && sw.getComponent(i, 0) > 0.9 && pos.getY(i) > 1.3) this.roll.push(new THREE.Vector3().fromBufferAttribute(pos, i)); }
      const c = posedP(R, 'head', V2.set(this.crown.x, this.crown.y + this.pr, this.crown.z), Vn()), pq = posedQ(R.b.pack), pp = R.pos('pack', Vn()), rp = R.b.pack.rp;
      let m = 9; for (const v of this.roll) { const w = Vn().copy(v).sub(rp).applyQuaternion(pq).add(pp); m = Math.min(m, w.distanceTo(c)); vi = Math.max(0, vi - 1); }
      this.gap = m - this.pr * 1.22; ART3D.dbgMin = Math.min(ART3D.dbgMin === undefined ? 9 : ART3D.dbgMin, this.gap);
    } };
}
// Moss: the collar (skinned), the bell (a pendulum from the collar), the Santa hat (its tip bent along the hat on a spring)
function xmasDog(A) {
  if (ART3D.xmas.mossS) return xmasDogS(A);
  const X = ART3D.xmas, H = X.parts.santa_hat, C = X.parts.collar, B = X.parts.bell;
  A.rig.mesh.parent.add(xmasMesh(A, C.geo, true));
  const bell = xmasMesh(A, B.geo, false); A.rig.root.add(bell);
  const hg = H.geo.clone(); A.trash.push(hg);
  const hat = xmasMesh(A, hg, false); onBone(A, 'head', H.place).add(hat);
  // the collar vertex the bell hangs from, and its skin
  const ai = C.ex.anchor, si = C.geo.attributes.skinIndex, sw = C.geo.attributes.skinWeight, bones = A.rig.mesh.skeleton.bones;
  const anc = { p: new THREE.Vector3().fromBufferAttribute(C.geo.attributes.position, ai), j: [0, 1, 2, 3].map((k) => [bones[si.getComponent(ai, k)].name, sw.getComponent(ai, k)]).filter((x) => x[1] > 0) };
  const rest = H.ex.rest, d0 = Math.hypot(rest[1], rest[2]);
  A.xm = { bell, hg, anc, hat: { x: rest[0] * rest[1] / d0, z: rest[0] * rest[2] / d0, vx: 0, vz: 0 }, b0: [rest[0] * rest[1] / d0, rest[0] * rest[2] / d0],
    bq: H.place, hd: {}, bd: {}, bth: 0, bw: 0, ring: 0,
    step(A, dt) {
      const R = A.rig;
      // ---- the bell: its loop follows the skinned collar point; it swings under the felt down, never back into his chest
      const ap = Vn(); for (const [n, w] of this.anc.j) ap.addScaledVector(posedP(R, n, this.anc.p, Vn()), w);
      const e = feltDown(this.bd, ap, Q(), dt), eq = Math.atan2(e.x, -e.y), g = Math.hypot(e.x, e.y), L = 0.034;
      const n = Math.max(1, Math.ceil(dt / 0.006)), h = dt / n;
      for (let i = 0; i < n; i++) { this.bw += (-(g / L) * Math.sin(this.bth - eq) - 7 * this.bw) * h; this.bth += this.bw * h; }
      if (this.bth < -0.22) { this.bth = -0.22; if (this.bw < 0) this.bw *= -0.3; }       // its back swing stops at the fur of his chest
      if (this.bth > 1.0) { this.bth = 1.0; if (this.bw > 0) this.bw *= -0.3; }
      // the bell's own swing reads as a ring (main.js / a chapter may listen: A.bellRing counts up on each lively swing)
      const sp = Math.abs(this.bw); if (sp > 6 && !this.lv) { this.ring++; this.lv = true; } else if (sp < 2) this.lv = false;
      A.bellRing = this.ring;
      this.bell.position.copy(ap); this.bell.rotation.set(0, 0, this.bth);
      // ---- the hat: bend vector (radians, in the hat's own xz) springs toward its rest flop pushed by the felt down
      const hr = R.b.head, hq = posedQ(hr);
      const tipQ = Q().copy(hq).multiply(Q().setFromRotationMatrix(this.bq));
      const base = posedP(R, 'head', V2.setFromMatrixPosition(this.bq), Vn());
      const f = feltDown(this.hd, base, tipQ, dt);
      const kx = f.x / 9.8 - this.f0[0], kz = f.z / 9.8 - this.f0[1], ky = f.y / 9.8 - this.f0[2];
      const tx = this.b0[0] + clamp(kx * 0.9 + this.b0[0] * -ky * 0.25, -0.6, 0.6), tz = this.b0[1] + clamp(kz * 0.9 + this.b0[1] * -ky * 0.25, -0.6, 0.6);
      spring2(this.hat, tx, tz, 11, 0.3, dt);
      this.bend(this.hat.x, this.hat.z);
    },
    // the hat's foot stays put; up its length it curls along (dx, dz) by angle th * s^1.6
    bend(bx, bz) {
      const th = Math.hypot(bx, bz) || 1e-4, dx = bx / th, dz = bz / th, px = -dz, pz = dx;    // d: the bend's direction, p: across it
      if (Math.abs(th - (this.thL || 0)) < 1e-4 && Math.abs(dx - (this.dxL || 0)) < 1e-4) return;
      this.thL = th; this.dxL = dx;
      const HH = H.ex.height, N = 48, cx = this.cx || (this.cx = new Float32Array(N + 1)), cy = this.cy || (this.cy = new Float32Array(N + 1));
      cx[0] = 0; cy[0] = 0;
      for (let i = 1; i <= N; i++) { const a = th * Math.pow((i - 0.5) / N, 1.6); cx[i] = cx[i - 1] + Math.sin(a) * HH / N; cy[i] = cy[i - 1] + Math.cos(a) * HH / N; }
      const P0 = H.rest0, N0 = H.restN, bend = this.hg.attributes._bend.array, pos = this.hg.attributes.position.array, nor = this.hg.attributes.normal.array;
      for (let v = 0, k = 0; v < bend.length; v++, k += 3) {
        const s = Math.min(1, Math.max(0, bend[v])), u = s * N, i0 = Math.min(N - 1, Math.floor(u)), fr = u - i0;
        const Cx = cx[i0] + (cx[i0 + 1] - cx[i0]) * fr, Cy = cy[i0] + (cy[i0 + 1] - cy[i0]) * fr;
        const a = th * Math.pow(s, 1.6), sa = Math.sin(a), ca = Math.cos(a);
        const x = P0[k], y = P0[k + 1], z = P0[k + 2], along = y - s * HH, ra = x * dx + z * dz, rp = x * px + z * pz;
        // centreline (in the d-up plane) + tangent * along + normal * ra + across * rp
        const t1 = sa, t2 = ca, n1 = ca, n2 = -sa;
        const hx = Cx + t1 * along + n1 * ra, hy = Cy + t2 * along + n2 * ra;
        pos[k] = dx * hx + px * rp; pos[k + 1] = hy; pos[k + 2] = dz * hx + pz * rp;
        const nx = N0[k], ny = N0[k + 1], nz = N0[k + 2], nd = nx * dx + nz * dz, np = nx * px + nz * pz;
        const mx = t1 * ny + n1 * nd, my = t2 * ny + n2 * nd;
        nor[k] = dx * mx + px * np; nor[k + 1] = my; nor[k + 2] = dz * mx + pz * np;
      }
      this.hg.attributes.position.needsUpdate = true; this.hg.attributes.normal.needsUpdate = true;
    } };
  // the felt down at rest in the hat's frame (so standing still is the rest flop)
  { const q = Q().setFromRotationMatrix(H.place).invert(), f = Vn(0, -9.8, 0).applyQuaternion(q); A.xm.f0 = [f.x / 9.8, f.z / 9.8, f.y / 9.8]; }
  A.xm.bend(A.xm.hat.x, A.xm.hat.z);
}
// the Studio Moss: his collar is part of his skinned mesh; the hat bends about its brim (each vertex turns by the spring's angle times its
// _bend weight, so the brim stays on his head and the tip swings most); the bell is a pendulum from the point of the collar it hangs on
function xmasDogS(A) {
  const X = ART3D.xmas, H = X.mossS.hat, Bl = X.mossS.bell, hp = H.ex.pivot, bp = Bl.ex.pivot;
  const hg = H.geo.clone(); A.trash.push(hg);
  const hat = xmasMesh(A, hg, false, H.tex); onBone(A, 'head', new THREE.Matrix4().makeTranslation(hp[0], hp[1], hp[2])).add(hat);
  const bell = xmasMesh(A, Bl.geo, false, Bl.tex); A.rig.root.add(bell);
  // the bell's hanging point rides the collar: the skin of the body vertex nearest to it
  const g = A.rig.mesh.geometry, pos = g.attributes.position, si = g.attributes.skinIndex, sw = g.attributes.skinWeight, bones = A.rig.mesh.skeleton.bones, bpv = new THREE.Vector3(bp[0], bp[1], bp[2]);
  let bi = 0, bd = 9; for (let i = 0; i < pos.count; i++) { const d = V.fromBufferAttribute(pos, i).distanceToSquared(bpv); if (d < bd) { bd = d; bi = i; } }
  const anc = { p: bpv, j: [0, 1, 2, 3].map((k) => [bones[si.getComponent(bi, k)].name, sw.getComponent(bi, k)]).filter((x) => x[1] > 0) };
  A.xm = { bell, hg, anc, hs: { x: 0, z: 0, vx: 0, vz: 0 }, hd: {}, bd: {}, bth: 0, bw: 0, ring: 0, hp: new THREE.Vector3(hp[0], hp[1], hp[2]),
    step(A, dt) {
      const R = A.rig;
      const ap = Vn(); for (const [n, w] of this.anc.j) ap.addScaledVector(posedP(R, n, this.anc.p, Vn()), w);
      const e = feltDown(this.bd, ap, Q(), dt), eq = Math.atan2(e.x, -e.y), gg = Math.hypot(e.x, e.y), L = 0.03;
      const n = Math.max(1, Math.ceil(dt / 0.006)), h = dt / n;
      for (let i = 0; i < n; i++) { this.bw += (-(gg / L) * Math.sin(this.bth - eq) - 7 * this.bw) * h; this.bth += this.bw * h; }
      if (this.bth < -0.22) { this.bth = -0.22; if (this.bw < 0) this.bw *= -0.3; }
      if (this.bth > 1.0) { this.bth = 1.0; if (this.bw > 0) this.bw *= -0.3; }
      const sp = Math.abs(this.bw); if (sp > 6 && !this.lv) { this.ring++; this.lv = true; } else if (sp < 2) this.lv = false;
      A.bellRing = this.ring;
      this.bell.position.copy(ap); this.bell.rotation.set(0, 0, this.bth);
      // the hat: the felt down in the head's frame tilts its tip (rest: none)
      const hq = posedQ(R.b.head), f = feltDown(this.hd, posedP(R, 'head', this.hp, Vn()), hq, dt);
      spring2(this.hs, clamp(-f.x / 9.8 * 0.7, -0.4, 0.4), clamp(-f.z / 9.8 * 0.7, -0.4, 0.4), 10, 0.3, dt);
      this.tilt(clamp(this.hs.x, -0.45, 0.45), clamp(this.hs.z, -0.45, 0.45));
    },
    tilt(ax, az) {
      if (Math.abs(ax - (this.axL || 0)) < 1e-4 && Math.abs(az - (this.azL || 0)) < 1e-4) return; this.axL = ax; this.azL = az;
      const P0 = H.rest0, N0 = H.restN, wv = this.hg.attributes._bend.array, pos = this.hg.attributes.position.array, nor = this.hg.attributes.normal.array, e = new THREE.Euler(), q = new THREE.Quaternion(), v = new THREE.Vector3();
      for (let i = 0, k = 0; i < wv.length; i++, k += 3) {
        const w = wv[i]; e.set(-az * w, 0, ax * w); q.setFromEuler(e);
        v.set(P0[k], P0[k + 1], P0[k + 2]).applyQuaternion(q); pos[k] = v.x; pos[k + 1] = v.y; pos[k + 2] = v.z;
        v.set(N0[k], N0[k + 1], N0[k + 2]).applyQuaternion(q); nor[k] = v.x; nor[k + 1] = v.y; nor[k + 2] = v.z;
      }
      this.hg.attributes.position.needsUpdate = true; this.hg.attributes.normal.needsUpdate = true;
    } };
}
export { Actor3D, makeMat, prep as prep3D };
