;(function(){try{if(typeof window==='undefined')return;window.__nexoraSrc=window.__nexoraSrc||{q:[],reg:function(c,g,s,n){this.q.push(['reg',c,g,s,n]);},regObj:function(g,n){this.q.push(['obj',g,n]);},block:function(){return false;}};window.__nexoraSrcBlock=function(c){try{return !!(window.__nexoraSrc&&window.__nexoraSrc.block&&window.__nexoraSrc.block(c));}catch(e){return false;}};window.__nexoraSpeedMul=window.__nexoraSpeedMul||function(v){try{if(window.__nexoraSrcBlock('speed')&&typeof v==='number'&&isFinite(v)&&v>0&&v<1000){window.__nexoraSpeedMulAt=Date.now();return v*((window.__NEXORA_MOD_CONFIG__||{}).speedMultiplier||1.5);}}catch(e){}return v;};}catch(e){}})();
// 3D cat: a Tripo tabby (art/chars3d/cat.glb, rig in artgen/char3d/cat/) posed in code every frame and rendered side-on into
// its own render target, exactly like Moss (chars3d.js Dog3D): the chapter draws cat.tex on a quad (Sprites, mode 3).
// Shared by every chapter with a cat (Egypt felucca + desert, the clock tower, ...). Does not change chars3d.js.
//
//   import { loadCat3D, Cat3D, CatFollow, catSprite } from './cat3d.js';
//   await loadCat3D(W.gfx.r);                 // once (W.gfx.r: the game's WebGLRenderer)
//   const C = catSprite(W, { z: 0.25 });      // a Cat3D on its own dynamic sprite layer: C.cat, C.L, C.draw(x, y, z, face)
//   every frame: C.tick({ dt, speed, sit, ... }, x, y, z, face);   (x, y: where its feet stand; face +1/-1)
//
// Model space: metres, +x the way the cat faces, +y up, feet anchor at (0, 0). World inputs (lookAt, greet, jump.dx, steps) are
// world x offsets from the cat's feet, signed in world x (like Dog3D.lookAt): the class turns them into its own facing.
import { THREE } from './gfx.js';
import { GLTFLoader } from '../vendor/GLTFLoader.js';
import { ART3D, Actor3D, prep3D } from './chars3d.js';

const TAU = Math.PI * 2, D2R = Math.PI / 180;
const lerp = (a, b, t) => a + (b - a) * t;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const sstep = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const frac = (x) => x - Math.floor(x);
const ease = (dt, r) => 1 - Math.exp(-dt * r);
const herm = (p0, p1, m0, m1, u) => { const u2 = u * u, u3 = u2 * u; return (2 * u3 - 3 * u2 + 1) * p0 + (u3 - 2 * u2 + u) * m0 + (-2 * u3 + 3 * u2) * p1 + (u3 - u2) * m1; };
const bump = (a, b, x) => (x <= a || x >= b ? 0 : Math.sin(Math.PI * (x - a) / (b - a)));
function ik(ax, ay, bx, by, l1, l2, bend) {
  let dx = bx - ax, dy = by - ay, d = Math.hypot(dx, dy) || 1e-4; const max = l1 + l2 - 1e-4, min = Math.abs(l1 - l2) + 1e-4;
  if (d > max) { dx *= max / d; dy *= max / d; d = max; } else if (d < min) { dx *= min / d; dy *= min / d; d = min; }
  const a = (l1 * l1 - l2 * l2 + d * d) / (2 * d), hh = Math.sqrt(Math.max(0, l1 * l1 - a * a));
  return [ax + dx * a / d + (-dy / d) * hh * bend, ay + dy * a / d + (dx / d) * hh * bend, ax + dx, ay + dy];
}
const AX = new THREE.Vector3(1, 0, 0), AY = new THREE.Vector3(0, 1, 0), AZ = new THREE.Vector3(0, 0, 1);
const QP = []; let qi = 0;
const Q = () => { if (qi >= QP.length) QP.push(new THREE.Quaternion()); return QP[qi++].identity(); };
const qz = (a) => Q().setFromAxisAngle(AZ, a), qx = (a) => Q().setFromAxisAngle(AX, a), qy = (a) => Q().setFromAxisAngle(AY, a);
const qm = (a, b) => Q().multiplyQuaternions(a, b);
const VP = []; let vi = 0;
const Vn = (x = 0, y = 0, z = 0) => { if (vi >= VP.length) VP.push(new THREE.Vector3()); return VP[vi++].set(x, y, z); };
class Spring {
  constructor(x = 0) { this.x = x; this.v = 0; }
  step(T, w, dt) { const n = Math.max(1, Math.ceil(dt / 0.012)), h = dt / n; for (let i = 0; i < n; i++) { this.v += (w * w * (T - this.x) - 2 * w * this.v) * h; this.x += this.v * h; } return this.x; }
}
class Whim {
  constructor(min, max, rate = 3) { this.min = min; this.max = max; this.rate = rate; this.t = min * Math.random(); this.to = [0, 0, 0]; this.v = [0, 0, 0]; }
  step(dt, pick, on = 1) {
    this.t -= dt; if (this.t <= 0) { this.t = this.min + Math.random() * (this.max - this.min); this.to = pick(); }
    const k = ease(dt, this.rate); for (let i = 0; i < 3; i++) this.v[i] = lerp(this.v[i], (this.to[i] || 0) * on, k); return this.v;
  }
}
const pickOf = (l) => l[(Math.random() * l.length) | 0];
// keyed rows [u, a, b, c, ...]: smooth (Hermite) curve through them, written into out
function keyed(K, u, out) {
  let i = 0; while (i < K.length - 2 && u > K[i + 1][0]) i++;
  const a = K[i], b = K[i + 1], h = b[0] - a[0], t = clamp((u - a[0]) / h, 0, 1), p = K[i - 1] || a, n = K[i + 2] || b;
  for (let c = 1; c < a.length; c++) out[c - 1] = herm(a[c], b[c], (b[c] - p[c]) / ((b[0] - p[0]) || 1) * h, (n[c] - a[c]) / ((n[0] - a[0]) || 1) * h, t);
  return out;
}
// tail shapes: per segment [angle in the picture plane (deg, 0 = forward, 90 = up, 180 = back), angle out towards the camera (deg)]
const TAILS = {
  low: [[-122, 0], [-104, 4], [-118, 8], [-150, 8], [-188, 4]],
  up: [[108, 0], [96, 0], [86, 0], [62, 0], [12, 0]],
  level: [[-158, 0], [-170, 2], [-178, 4], [-184, 4], [-190, 2]],
  sniff: [[-150, 0], [-166, 0], [-176, 2], [-182, 2], [-186, 0]],
  wrap: [[-112, 12], [-150, 58], [-60, 82], [0, 46], [16, 8]],
  loaf: [[-150, 14], [-170, 60], [-60, 82], [0, 42], [12, 6]],
  side: [[-172, 0], [-178, 0], [-182, 0], [-176, 0], [-166, 0]],
  bow: [[118, 0], [108, 0], [98, 0], [80, 0], [48, 0]],
  air: [[-168, 0], [-172, 0], [-176, 0], [-180, 0], [-184, 0]],
};
// rest tail tip (glTF space, from artgen/char3d/cat/rig_cat.py) and the paw toes (rig tails, not joints of the skinned skeleton)
const TAIL_TIP = [-0.270, 0.121, 0.062];
const TOE_F = { R: [0.186, 0.008], L: [0.191, 0.008] }, TOE_H = { R: [-0.060, 0.006], L: [-0.008, 0.006] };
const MOUTH = [0.252, 0.262, 0.014], NOSE = [0.271, 0.288, 0.014];
// params: 0 hx 1 hy 2 pH 3 pS 4 pC 5 slide | legs: 6.. FR(x,y,paw) FL HR(toeX,toeY,am) HL | head: 18 nA 19 hA | tail dirs 20..34
const NP = 35, PT = 20;

// ------------------------------------------------------------------ loading
export async function loadCat3D(renderer, o = {}) {
  if (renderer) ART3D.renderer = renderer;
  if (ART3D.cat) return true;
  const L = new GLTFLoader(), url = (o.base || 'art/chars3d/') + 'cat.glb';
  let err;
  for (let i = 0; i < 5; i++) {
    try { const g = await L.loadAsync(url + (i ? '?retry=' + i : '')); ART3D.cat = prep3D(g); return true; } catch (e) { err = e; await new Promise((r) => setTimeout(r, 250 * (i + 1) * (i + 1))); }
  }
  console.warn('cat3d: model missing', err); return false;
}

// ------------------------------------------------------------------ the cat
export class Cat3D extends Actor3D {
  constructor(o = {}) {
    super();
    const q = o.res || Cat3D.RES, S = 420 * q;
    // frame (metres round the feet, centred on them like Moss's so a mirrored quad keeps them in place): x -1..1, y -0.55..1.0,
    // room for a hop forward up to 0.7 m, up 0.55 m or down 0.55 m
    const FW = Math.round(2.0 * S / 16) * 16;
    this.setup(ART3D.cat, FW, Math.round(1.55 * S / 8) * 8, S, FW / 2, Math.round(1.0 * S));
    this.lineMat.uniforms.uLine.value = Cat3D.LINE; this.lineMat.uniforms.uLineZ.value = Cat3D.LINE_Z;
    this.setPivot(0, 0);
    const R = this.rig, K = this.K = {};
    const P2 = (n) => R.rest(n), ang = (a, b) => Math.atan2(b.y - a.y, b.x - a.x), len = (a, b) => Math.hypot(b.x - a.x, b.y - a.y);
    K.hips = P2('hips').clone();
    K.F = {}; K.H = {};
    for (const s of ['R', 'L']) {
      const sh = P2('f_upper_' + s), el = P2('f_lower_' + s), wr = P2('f_paw_' + s), hip = P2('h_thigh_' + s), kn = P2('h_shank_' + s), hk = P2('h_paw_' + s);
      const tf = TOE_F[s], th = TOE_H[s];
      K.F[s] = { l1: len(sh, el), l2: len(el, wr), a1: ang(sh, el), a2: ang(el, wr), wx: wr.x, wy: wr.y, sh: sh.clone() };
      K.H[s] = { l1: len(hip, kn), l2: len(kn, hk), a1: ang(hip, kn), a2: ang(kn, hk), hm: Math.hypot(th[0] - hk.x, th[1] - hk.y), am: Math.atan2(th[1] - hk.y, th[0] - hk.x), tx: th[0], ty: th[1], hip: hip.clone() };
      K.F[s].reach = (K.F[s].l1 + K.F[s].l2) * 0.992; K.H[s].reach = (K.H[s].l1 + K.H[s].l2) * 0.985;
    }
    K.FX = (K.F.R.wx + K.F.L.wx) / 2; K.FY = (K.F.R.wy + K.F.L.wy) / 2; K.HX = (TOE_H.R[0] + TOE_H.L[0]) / 2; K.HY = 0.007;
    // tail: rest directions and lengths of the five segments
    K.tail = [];
    for (let i = 1; i <= 5; i++) {
      const a = P2('tail' + i), b = i < 5 ? P2('tail' + (i + 1)) : new THREE.Vector3(...TAIL_TIP), d = b.clone().sub(a), l = d.length();
      K.tail.push({ dir: d.normalize(), len: l });
    }
    const hr = P2('head'), nr = P2('neck');
    K.mouth = new THREE.Vector3(MOUTH[0] - hr.x, MOUTH[1] - hr.y, MOUTH[2] - hr.z); K.nose = new THREE.Vector3(NOSE[0] - hr.x, NOSE[1] - hr.y, NOSE[2] - hr.z);
    K.neckNose = Math.atan2(NOSE[1] - nr.y, NOSE[0] - nr.x); K.neckNoseL = Math.hypot(NOSE[0] - nr.x, NOSE[1] - nr.y);
    // state
    this.t = 0; this.phase = 0; this.v = 0; this.gait = 0; this.amp = 0; this.trot = 0; this.run = 0; this.odo = 0; this.stepped = 0;
    this.sp = { sit: new Spring(0), lie: new Spring(0), side: new Spring(0), groom: new Spring(0), boat: new Spring(0), sniff: new Spring(0), greet: new Spring(0), look: new Spring(0), cam: new Spring(0), tup: new Spring(0.6), bal: new Spring(0), climb: new Spring(0) };
    this.Wt = { sit: 0, lie: 0, side: 0, groom: 0, boat: 0, sniff: 0, greet: 0, look: 0, cam: 0 };
    this.stretchU = 1; this.jumpU = 1; this.meowU = 1; this.flickU = 1; this.flickT = 2 + Math.random() * 3; this.groomT = 0;
    this.turnU = 1; this.turnPend = false; this.faceL = undefined; this.tilt = 0; this.lookL = 1; this.lookB = 0; this.lookY = null;
    this.gaze = new Whim(1.6, 4.2, 3); this.ears = [{ t: 1.2, v: 0 }, { t: 2.6, v: 0 }];
    this.greetT = [0.4, 0.3]; this.jump = null; this.off = [0, 0]; this.landed = null; this.busy = false;
    this.nose = [0.27, 0.29]; this.mouth = [0.25, 0.26];
    this.P = []; for (let i = 0; i < 8; i++) this.P.push(new Float64Array(NP));
    this.B = new Float64Array(NP);
    this.anch = {}; this.plantLift = 0; this.drop = 0;
    this.pose(); this.draw();
  }
  // ---------------------------------------------------------------- inputs
  // s: {dt, speed (m/s over the ground), face (+1/-1), sit, lie (true|'loaf'|'side'), groom, sniff, greet (world dx | {x, y}),
  //     lookAt (world dx), lookY (height of what it looks at, m above its feet), toCam (0..1), tailUp (0..1), stretch (trigger),
  //     jump (trigger {dx: world, dy}), meow (trigger), steps (fn(world dx) -> floor height), slope (radians), boat, tilt (radians)}
  update(s) {
    const dt = Math.min(0.1, s.dt || 1 / 60); this.t += dt; this.dtL = dt; const v = Math.max(0, +s.speed || 0), sp = this.sp, W = this.Wt;
    this.landed = null;
    // turning round: stand up first, then a quick turn through facing the camera (as Moss)
    const want = s.face !== undefined ? (s.face < 0 ? -1 : 1) : this.uFace.value;
    if (this.faceL === undefined) this.faceL = want;
    if (want !== this.faceL && !this.jump) { this.faceL = want; const mid = !this.turnPend && this.turnU < 1; this.turnU = mid ? 1 - this.turnU : 0; this.turnPend = !mid; }
    if (this.turnPend && W.sit < 0.3 && W.lie < 0.2) this.turnPend = false;
    if (!this.turnPend && this.turnU < 1) this.turnU = Math.min(1, this.turnU + dt / 0.28);
    this.turning = this.turnPend || this.turnU < 1;
    const f = this.faceL;
    this.tilt = lerp(this.tilt, +s.tilt || 0, ease(dt, 20));
    // the floor: stairs (s.steps, as Moss) or a slope
    this.steps = typeof s.steps === 'function' ? s.steps : (s.slope ? ((sl) => (dx) => dx * Math.tan(sl))(+s.slope) : null);
    // triggers
    if (s.jump && !this.jump) {
      const j = typeof s.jump === 'object' ? s.jump : { dx: 0.45 * f, dy: 0 };
      const dx = clamp((+j.dx || 0) * f, -0.1, 0.7), dy = clamp(+j.dy || 0, -0.55, 0.55);
      const air = 0.24 + 0.3 * Math.sqrt(Math.abs(dy) + 0.35 * Math.abs(dx));
      this.jump = { dx, dy, g: 0.2, a: air, l: 0.22, T: 0, h: 0.06 + 0.06 * Math.abs(dx) + (dy > 0 ? 0.26 * dy : 0.03) }; this.jumpU = 0;
    }
    if (s.stretch && this.stretchU >= 1 && !this.jump) this.stretchU = 0;
    if (s.meow && this.meowU >= 1) this.meowU = 0;
    if (this.stretchU < 1) this.stretchU = Math.min(1, this.stretchU + dt / Cat3D.STRETCH_T);
    if (this.meowU < 1) this.meowU = Math.min(1, this.meowU + dt / 0.7);
    if (this.jump) {
      const J = this.jump; J.T += dt; const tot = J.g + J.a + J.l; this.jumpU = Math.min(1, J.T / tot);
      if (J.T >= tot) { this.landed = [J.dx * f, J.dy]; this.jump = null; this.jumpU = 1; this.anch = {}; this.off[0] = this.off[1] = 0; this.drop = 0; }
    }
    const act = this.stretchU < 1 || !!this.jump; this.busy = act;
    // gait
    const moving = v > 0.03 && !this.jump;
    this.odo += (this.jump ? 0 : v) * dt;
    this.v = lerp(this.v, moving ? v : 0, ease(dt, 12));
    this.gait = lerp(this.gait, clamp(this.v / 1.4, 0, 1), ease(dt, 9));
    this.amp = lerp(this.amp, moving ? sstep(0.03, 0.4, v) : 0, ease(dt, 9));
    this.trot = lerp(this.trot, sstep(1.0, 1.9, this.v), ease(dt, 6));
    this.run = lerp(this.run, clamp((this.v - 2.4) / 1.3, 0, 1), ease(dt, 5));
    const prev = this.phase;
    this.phase += dt * this.v / (this.cycle(this.v, this.run) * Math.max(this.amp, 0.15));
    if (this.amp < 0.04) this.phase = lerp(this.phase, Math.round(this.phase) + 0.1, ease(dt, 3));
    this.stepped = Math.floor(prev * 2) !== Math.floor(this.phase * 2) && this.gait > 0.25 ? 1 : 0;
    // postures: moving or busy means standing; the rear goes down first, the front after; getting up, the front first
    const lieIn = s.lie === 'side' ? 2 : s.lie ? 1 : 0, still = !moving && !act && !this.turnPend;
    const sitT = still && (s.sit || lieIn || s.boat || s.groom || W.lie > 0.25) ? 1 : 0;
    W.sit = clamp(sp.sit.step(sitT, 6.5, dt), 0, 1);
    W.lie = clamp(sp.lie.step(still && lieIn && W.sit > 0.6 ? 1 : 0, 4, dt), 0, 1);
    W.side = clamp(sp.side.step(still && lieIn === 2 && W.lie > 0.7 ? 1 : 0, 3.2, dt), 0, 1);
    W.boat = clamp(sp.boat.step(s.boat ? 1 : 0, 5, dt), 0, 1);
    W.groom = clamp(sp.groom.step(still && s.groom && !lieIn && W.sit > 0.7 ? 1 : 0, 5, dt), 0, 1);
    W.sniff = clamp(sp.sniff.step(s.sniff && !act ? 1 : 0, 6, dt), 0, 1);
    if (W.groom > 0.01) this.groomT += dt; else this.groomT = 0;
    // greet: nose towards a point (world dx from the feet, height); lookAt / lookY
    const gr = s.greet !== undefined && s.greet !== null && s.greet !== false;
    if (gr) { const g = typeof s.greet === 'object' ? s.greet : { x: s.greet }; this.greetT[0] = (+g.x || 0) * f; this.greetT[1] = g.y !== undefined ? +g.y : 0.3; }
    W.greet = clamp(sp.greet.step(gr && !act ? 1 : 0, 5.5, dt), 0, 1);
    const la = typeof s.lookAt === 'number' && isFinite(s.lookAt);
    W.look = clamp(sp.look.step(la ? 1 : 0, 6, dt), 0, 1); if (la) this.lookL = s.lookAt * f;
    this.lookY = typeof s.lookY === 'number' ? s.lookY : null;
    this.lookB = lerp(this.lookB, this.lookL < 0 ? 1 : 0, ease(dt, 7));
    W.cam = clamp(sp.cam.step(+s.toCam || 0, 5, dt), 0, 1);
    // tail carriage: up (a happy walk, greeting) unless told; level at a trot or run
    const tu = s.tailUp !== undefined ? +s.tailUp : (gr ? 1 : 0.85 * sstep(0.05, 0.4, v) * (1 - sstep(1.2, 2.2, v)) + 0.2);
    this.tup = clamp(sp.tup.step(tu, 4, dt), 0, 1.2);
    // the boat: the body leans against the deck's pitch, a little late
    this.bal = sp.bal.step(-this.tilt, 6, dt);
    // idle life: glances, ear twitches, the tail tip flicks now and then
    const idle = this.amp < 0.06 && !act;
    this.gaze.step(dt, () => pickOf(idle ? [[0, 0, 0], [0, 0, 0], [0, 0.18, 0], [-0.35, 0.05, 0.12], [-0.6, 0.12, 0], [0.15, -0.08, 0], [0, 0.32, -0.15]] : [[0, 0, 0], [0, 0, 0], [-0.2, 0.05, 0]]), W.groom > 0.3 || W.greet > 0.3 ? 0 : 1);
    for (const e of this.ears) { e.t -= dt; e.v = Math.max(0, e.v - dt * 5.5); if (e.t <= 0) { e.t = 1.2 + Math.random() * 4.5; e.v = 1; } }
    this.flickT -= dt; if (this.flickT <= 0) { this.flickT = (W.sit > 0.5 ? 2.2 : 4) + Math.random() * 4; this.flickU = 0; }
    if (this.flickU < 1) this.flickU = Math.min(1, this.flickU + dt / 0.55);
    this.pose(); this.draw();
  }
  cycle(v, run) { return lerp(lerp(0.3, 0.44, clamp(v / 1.8, 0, 1)), 0.46 + 0.04 * v, run); }
  paw(p, duty, sweep, lift) {
    p = frac(p);
    if (p < duty) return [lerp(sweep * 0.5, -sweep * 0.5, p / duty), 0, 0, 0];
    const u = (p - duty) / (1 - duty), m = -sweep / duty * (1 - duty) * 0.5;
    return [herm(-sweep * 0.5, sweep * 0.5, m, m, u), lift * Math.sin(Math.PI * Math.pow(u, 0.85)), Math.sin(Math.PI * u), u];
  }
  plant(key, x, q, ok) {
    const A = this.anch, a = A[key] || (A[key] = { x: null, off: 0 }), dt = this.dtL || 1 / 60; this.plantLift = 0;
    if (ok && q[2] === 0) {
      if (a.x === null) a.x = this.odo + x + a.off;
      let px = a.x - this.odo; const e = px - x;
      if (Math.abs(e) > 0.06) { px = x + Math.sign(e) * 0.06; a.x = this.odo + px; }
      a.off = px - x; return px;
    }
    if (a.x !== null) { a.off = (a.x - this.odo) - x; a.x = null; }
    a.off *= Math.exp(-dt * (ok ? 7 : 12));
    if (ok && this.amp < 0.3) this.plantLift = Math.min(0.025, Math.abs(a.off) * 0.7);
    return x + a.off;
  }
  floorAt(x, q) {   // floor height under a model-space x (stairs / slope), a swinging paw looking a little ahead over the nosing
    const G = this.steps; if (!G) return 0; const f = this.faceL || 1, a = q && q[2] > 0 ? 0.07 * (1 - q[3]) : 0;
    return a > 0 ? Math.max(G(x * f), G((x + a) * f)) : G(x * f);
  }
  floorSm(x) { const G = this.steps, f = this.faceL || 1; return G ? (G((x - 0.05) * f) + G(x * f) + G((x + 0.05) * f)) / 3 : 0; }
  // ---------------------------------------------------------------- pose
  pose() {
    qi = 0; vi = 0;
    const R = this.rig, K = this.K, t = this.t, W = this.Wt, ph = this.phase, amp = this.amp, run = this.run, trot = this.trot, g = this.gait;
    const mz = this.turnPend ? -1 : this.turnU < 1 ? -Math.cos(Math.PI * sstep(0, 1, this.turnU)) : 1, swp = mz < 0;
    R.begin();
    const [Pst, Psit, Pboat, Ploaf, Pside, Pst2, Pjump] = this.P, B = this.B;
    // pose weights: stand | sit (plain / in a boat) | lie (loaf / on the side)
    const a = W.sit, b = W.lie, c = W.side, bt = W.boat;
    const w = [1 - a, a * (1 - b) * (1 - bt), a * (1 - b) * bt, a * b * (1 - c), a * b * c];
    const poses = [Pst, Psit, Pboat, Ploaf, Pside];
    const blend = (i0, i1) => { for (let i = i0; i < i1; i++) { let sum = 0; for (let k = 0; k < 5; k++) if (w[k] > 1e-5) sum += w[k] * poses[k][i]; B[i] = sum; } };
    const stretch = this.stretchU < 1 ? this.stretchU : -1, sw = stretch >= 0 ? sstep(0, 0.1, stretch) * (1 - sstep(0.9, 1, stretch)) : 0;
    const J = this.jump, ju = J ? J.T : 0;
    // ---- gait timing (walk: four beats; trot: diagonal pairs; run: bound)
    const duty = lerp(lerp(0.62, 0.5, trot), 0.3, run), L = this.cycle(this.v, run), sweep = duty * L * amp;
    const pHR = ph, pHL = ph + lerp(0.5, 0.1, run), pFR = ph + lerp(lerp(0.25, 0.5, trot), 0.58, run), pFL = ph + lerp(lerp(0.75, 1.0, trot), 1.42, run);
    const liftF = lerp(0.04, 0.075, run) * amp, liftH = lerp(0.035, 0.07, run) * amp;
    const breath = Math.sin(t * 2.4);
    // ---------------- body (per pose), then blended
    {
      const P = Pst, bob = -Math.cos(ph * TAU * 2) * 0.006 * g * (1 - run), gp = Math.sin(TAU * (ph - 0.08)) * 0.14 * run * amp, flex = Math.cos(TAU * (ph - 0.93)) * 0.24 * run * amp;
      const sway = (Math.sin(t * 0.45) + 0.5 * Math.sin(t * 0.19 + 2)) * 0.006 * (1 - amp);
      P[0] = K.hips.x + sway; P[1] = K.hips.y - 0.004 + bob + Math.sin(TAU * (ph - 0.2)) * 0.03 * run * amp + breath * 0.0015 * (1 - amp);
      P[2] = gp + flex * 0.6 - 0.04 * amp * (1 - run); P[3] = gp; P[4] = gp - flex * 0.5 + 0.03 * Math.sin(ph * TAU * 2 + 0.5) * g * (1 - run); P[5] = 0;
      P[18] = -0.12 * amp + gp * 0.3; P[19] = -0.04 * amp;
      // sit: rump down, chest high, the shoulders slide down the ribs so the front legs reach the ground straight
      const S = Psit; S[0] = Cat3D.SIT_X; S[1] = 0.072; S[2] = 0.95; S[3] = 0.82; S[4] = 0.66 + breath * 0.012; S[5] = 0.042; S[18] = 0.9; S[19] = 0.02;
      // in a boat: a lower, crouched sit, the body leaning against the deck's pitch
      const Bt = Pboat, bl = this.bal; Bt[0] = Cat3D.SIT_X + 0.01; Bt[1] = 0.066; Bt[2] = 0.78 + bl * 0.6; Bt[3] = 0.66 + bl * 0.5; Bt[4] = 0.5 + bl * 0.4 + breath * 0.012; Bt[5] = 0.03; Bt[18] = 0.8; Bt[19] = 0;
      // loaf: belly on the floor, every paw tucked under
      const Lf = Ploaf; Lf[0] = K.hips.x + 0.02; Lf[1] = 0.078; Lf[2] = 0.05; Lf[3] = 0; Lf[4] = -0.03 + breath * 0.01; Lf[5] = 0.022; Lf[18] = 0.38; Lf[19] = 0;
      // on the side (posed in the body's own frame; the whole model is rolled over by the pivot)
      // (the body's height in its own frame follows the roll, so the flank always rests on the floor while it rolls over)
      const phi = c * b * a * Cat3D.SIDE_ROLL, cp = Math.cos(phi), sp2 = Math.sin(phi);
      const Sd = Pside; Sd[0] = K.hips.x + 0.01; Sd[1] = Math.sqrt((0.075 * cp) ** 2 + (0.066 * sp2) ** 2) / Math.max(0.2, cp) + Cat3D.SIDE_Y; Sd[2] = 0.1; Sd[3] = 0.0; Sd[4] = -0.1 + breath * 0.015; Sd[5] = 0; Sd[18] = 0.08; Sd[19] = -0.12;
    }
    blend(0, 6); B[18] = 0; B[19] = 0; blend(18, 20);
    let hx = B[0], hy = B[1], pH = B[2], pS = B[3], pC = B[4], slide = B[5], nA = B[18], hA = B[19];
    // stretch: front paws walk out, chest down, rear up; then the body slides forward and the hind legs stretch out behind
    const SK = this.SK || (this.SK = [0, 0, 0, 0, 0, 0, 0, 0, 0]);
    if (sw > 0) {
      keyed(Cat3D.STRETCH, stretch, SK);   // [dx, dy, pH, pS, pC, front, hindLift, nA, hA]
      hx = lerp(hx, K.hips.x + SK[0], sw); hy = lerp(hy, K.hips.y + SK[1], sw); pH = lerp(pH, SK[2], sw); pS = lerp(pS, SK[3], sw); pC = lerp(pC, SK[4], sw); nA = lerp(nA, SK[7], sw); hA = lerp(hA, SK[8], sw);
    }
    // jump: gather (rear down), launch along the arc, land front first
    let jw = 0, jAir = 0, jLand = 0, jGat = 0, ua = 0, vAng = 0;
    if (J) {
      jw = 1; jGat = J.T < J.g ? sstep(0, J.g, J.T) : 1 - sstep(J.g, J.g + 0.08, J.T);
      ua = clamp((J.T - J.g) / J.a, 0, 1); jAir = J.T > J.g && J.T < J.g + J.a ? 1 : 0; jLand = J.T >= J.g + J.a ? bump(J.g + J.a, J.g + J.a + J.l, J.T) : 0;
      const ox = J.dx * sstep(0, 1, ua) , oy = J.dy * ua + J.h * 4 * ua * (1 - ua);
      const vx = J.dx, vy = J.dy + J.h * 4 * (1 - 2 * ua); vAng = clamp(Math.atan2(vy, Math.max(0.2, Math.abs(vx))), -0.9, 0.9);
      this.off[0] = ox; this.off[1] = oy;
      hx += ox; hy += oy - 0.035 * jGat - 0.03 * jLand; pH += 0.18 * jGat + vAng * 0.8 * jAir * bump(0, 1, ua) - 0.1 * jLand; pS += 0.1 * jGat + vAng * 0.6 * jAir * bump(0, 1, ua); pC += vAng * 0.45 * jAir * bump(0, 1, ua) - 0.12 * jLand;
      nA += -0.2 * jGat; hA += -0.15 * jGat - vAng * 0.3 * jAir;
    } else { this.off[0] = this.off[1] = 0; }
    // greet: lean in towards the other nose
    const gw = W.greet, gT = this.greetT;
    // climbing: the body pitched with the floor under the hind and front paws
    let pClimb = 0;
    if (this.steps && !J) {
      const gH = this.floorSm(K.hips.x + 0.02), gF = this.floorSm(K.FX - 0.01);
      pClimb = Math.atan2(gF - gH, K.FX - K.hips.x) * (1 - a); hy += lerp(gH, this.floorSm(hx), a);
      pH += pClimb; pS += pClimb; pC += pClimb * 0.9;
    }
    if (gw > 0) { const lean = clamp(gT[0] - 0.3, 0, 0.09) * gw * (1 - a * 0.6); hx += lean; hy += 0.01 * gw * (1 - a); pC += 0.06 * gw * (1 - a); }
    // sniff: front lowered, the nose to the ground
    const sn = W.sniff * (1 - a);
    pS -= 0.12 * sn; pC -= 0.22 * sn; nA -= 0.85 * W.sniff; hA -= 0.7 * W.sniff;
    R.rootPos.set(hx, hy, 0);
    const roll = mz * Math.sin(ph * TAU) * 0.03 * amp * (1 - run);
    const tc = this.turnPend ? 0 : Math.sin(Math.PI * this.turnU);
    const lkb = mz * W.look * this.lookB;
    R.rot('hips', qm(qz(pH), qm(qy(0.2 * tc + 0.06 * lkb), qx(roll))));
    R.rot('spine', qz(pS));
    R.rot('chest', qm(qz(pC + breath * 0.012 * (1 - a)), qm(qy(-0.18 * tc - 0.2 * lkb), qx(-roll * 1.3))));
    // ---------------- neck and head (world-absolute: the head keeps level whatever the body does)
    const gz = this.gaze.v, quiet = (1 - W.sniff) * (1 - W.groom);
    let yaw = Cat3D.HEAD_FWD + mz * (gz[0] * quiet), pitch = gz[1] * quiet * 0.6, tilt = mz * gz[2] * quiet;
    // look: ahead (with a height) or behind, over the near shoulder
    if (W.look > 0) {
      const lb = this.lookB, ly = this.lookY !== null ? clamp(Math.atan2(this.lookY - 0.3, Math.max(0.25, Math.abs(this.lookL))), -0.6, 1.0) : 0.12;
      yaw = lerp(yaw, lerp(Cat3D.HEAD_FWD, -1.75, lb), W.look); pitch = lerp(pitch, lerp(ly, 0.15, lb), W.look); nA += W.look * ly * 0.4 * (1 - lb);
    }
    yaw = lerp(yaw, -0.75, W.cam);
    let nk = nA - this.tilt * W.boat * 0.5 - pClimb * 0.3 + Math.sin(t * 0.6) * 0.02 * (1 - amp), hd = hA + pitch + (this.tilt ? -this.tilt * 0.95 : 0) + pClimb * 0.35;
    // meow: the head lifts, the chest heaves
    const mw = this.meowU < 1 ? bump(0, 1, this.meowU) : 0; nk += 0.12 * mw; hd += 0.28 * mw;
    // greet: the neck reaches, the nose aims at the other's nose
    if (gw > 0) {
      const n0 = R.pos('neck', Vn()), aim = Math.atan2(gT[1] - n0.y, gT[0] - n0.x), d = aim - K.neckNose;
      const ex = clamp(Math.hypot(gT[0] - n0.x, gT[1] - n0.y) - K.neckNoseL - 0.02, 0, 0.025) * gw; if (ex > 1e-4) R.shift('head', Math.cos(aim) * ex, Math.sin(aim) * ex, 0);   // the neck stretches
      nk = lerp(nk, d * 0.8, gw); hd = lerp(hd, d * 0.95 + 0.05 * Math.sin(t * 6) * bump(0.5, 1.0, gw), gw); yaw = lerp(yaw, Cat3D.HEAD_FWD - 0.1, gw); tilt *= 1 - gw;
    }
    // grooming: head down to the paw, licks; every few seconds a wipe over the face
    const gm = W.groom, gp = this.groomT % 3.4, wipe = gp > 2.3 ? bump(2.3, 3.4, gp) : 0, lick = gp < 2.3 ? Math.sin(t * 8.5) * sstep(0, 0.3, gp) * (1 - sstep(2.0, 2.3, gp)) : 0;
    if (gm > 0) { nk = lerp(nk, 0.35 - 0.15 * wipe, gm); hd = lerp(hd, -0.62 + 0.07 * lick - 0.35 * wipe, gm); yaw = lerp(yaw, Cat3D.HEAD_FWD - 0.45 - 0.2 * wipe, gm); tilt = lerp(tilt, 0.25 * wipe, gm); }
    // side: the head turned back up a little towards the camera so the face is not lost
    const roll3 = W.side * W.lie * a * Cat3D.SIDE_ROLL;
    const hq = qm(qz(hd), qm(qx(tilt - roll3 * 0.45), qy(yaw)));
    R.rot('neck', qm(qz(nk), qy((yaw - Cat3D.HEAD_FWD) * 0.35))); R.rot('head', hq);
    // ears: twitch on their own, back in a crouch on a rocking boat or in the air, forward when greeting
    const E = this.ears, flick = (e) => Math.sin(e.v * e.v * 9) * 0.35 * e.v;
    const back = 0.25 * clamp(Math.abs(this.tilt) * 6, 0, 1) * W.boat + 0.3 * jAir - 0.15 * gw + 0.2 * mw;
    R.rot('ear_R', qm(hq, qz(-back + flick(E[0])))); R.rot('ear_L', qm(hq, qz(-back * 0.9 + flick(E[1]))));
    // mouth and nose: where they are (model space), for grooming and for the chapter (nose touch)
    const hj = R.pos('head', Vn()), mo = Vn().copy(K.mouth).applyQuaternion(hq).add(hj), no = Vn().copy(K.nose).applyQuaternion(hq).add(hj);
    this.mouth[0] = mo.x; this.mouth[1] = mo.y; this.nose[0] = no.x; this.nose[1] = no.y;
    // ---------------- legs (per pose, reading the posed shoulders and hips), blended
    const plantOK = (1 - a) > 0.6 && !this.turning && !J && sw < 0.05;
    const sideIx = { R: 0, L: 1 }, scap = { R: 0, L: 0 }, airF = { R: 0, L: 0 }, airH = { R: 0, L: 0 };
    for (const s of ['R', 'L']) {
      const l = swp ? (s === 'R' ? 'L' : 'R') : s, o = 6 + sideIx[s] * 3, oh = 12 + sideIx[s] * 3;
      // stand (gait)
      const qF = this.paw(swp ? (s === 'R' ? pFL : pFR) : (s === 'R' ? pFR : pFL), duty, sweep, liftF);
      const stgF = (l === 'R' ? 0.014 : -0.012) * (1 - amp), cF = K.FX + 0.03 * run * amp + stgF;
      let x = cF + qF[0]; x = this.plant('F' + l, x, qF, plantOK);
      let y = K.FY + qF[1] + this.plantLift + this.floorAt(x, qF);
      Pst[o] = x; Pst[o + 1] = y; Pst[o + 2] = -Math.sin(Math.PI * qF[3]) * (0.9 + 0.5 * run) * amp;
      // the shoulder blade slides with the leg (a cat's stride is long for its legs): the shoulder joint follows the paw a little
      scap[s] = clamp(x - cF, -0.1, 0.1) * Cat3D.SCAP * (1 - a); airF[s] = qF[2];
      const qH = this.paw(swp ? (s === 'R' ? pHL : pHR) : (s === 'R' ? pHR : pHL), duty, sweep, liftH);
      const stgH = (l === 'R' ? -0.012 : 0.01) * (1 - amp), cH = K.HX - 0.02 * run * amp + stgH;
      let tx = cH + qH[0]; tx = this.plant('H' + l, tx, qH, plantOK);
      // the hock opens as the paw goes back (push-off), so the hind leg reaches without the body sinking
      airH[s] = qH[2];
      const push = qH[2] === 0 ? clamp((cH - tx) / 0.09, 0, 1) : 0;
      Pst[oh] = tx; Pst[oh + 1] = K.HY + qH[1] + this.plantLift + this.floorAt(tx, qH); Pst[oh + 2] = -0.96 - 0.42 * push * amp - qH[2] * (0.55 + 0.4 * run) * amp;
    }
    for (const s of ['R', 'L']) if (slide > 0 || scap[s]) R.shift('f_upper_' + s, scap[s], -slide - Math.abs(scap[s]) * 0.25, 0);
    const shJ = { R: R.pos('f_upper_R', Vn()), L: R.pos('f_upper_L', Vn()) }, hpJ = { R: R.pos('h_thigh_R', Vn()), L: R.pos('h_thigh_L', Vn()) };
    for (const s of ['R', 'L']) {
      const o = 6 + sideIx[s] * 3, oh = 12 + sideIx[s] * 3;
      // sit: front paws under the chest, hind legs folded flat under the haunch (metatarsus on the floor, toes forward)
      const sh = shJ[s], hp = hpJ[s];
      Psit[o] = sh.x + (s === 'R' ? 0.012 : 0.0); Psit[o + 1] = K.FY; Psit[o + 2] = 0;
      Psit[oh] = hp.x + Cat3D.SIT_TOE + (s === 'R' ? 0.006 : 0); Psit[oh + 1] = 0.008; Psit[oh + 2] = -0.22;
      Pboat[o] = sh.x + 0.03 + (s === 'R' ? 0.012 : 0); Pboat[o + 1] = K.FY; Pboat[o + 2] = 0.1;
      Pboat[oh] = hp.x + Cat3D.SIT_TOE + 0.01; Pboat[oh + 1] = 0.008; Pboat[oh + 2] = -0.2;
      // loaf: front paws curled under the chest, hind legs folded
      Ploaf[o] = sh.x + 0.022; Ploaf[o + 1] = 0.018; Ploaf[o + 2] = -1.5;
      Ploaf[oh] = hp.x + 0.05; Ploaf[oh + 1] = 0.008; Ploaf[oh + 2] = -0.15;
      // on the side (body frame, before the roll): legs loose and a little bent, front paws forward, hind paws back
      // (no paw below the floor at any point of the roll: world y = y cos(roll) - z sin(roll); near legs z +0.04, far legs -0.05)
      const rl = c * b * a * Cat3D.SIDE_ROLL, minY = (0.018 + (s === 'R' ? 0.04 : -0.05) * Math.sin(rl)) / Math.max(0.3, Math.cos(rl));
      Pside[o] = sh.x + 0.035 + (s === 'R' ? 0.03 : 0); Pside[o + 1] = Math.max(sh.y - 0.1, minY); Pside[o + 2] = 1.1;
      Pside[oh] = hp.x + 0.01 - (s === 'R' ? 0.035 : 0); Pside[oh + 1] = Math.max(hp.y - 0.115, minY); Pside[oh + 2] = -1.7;
    }
    blend(6, 18);
    // a hind paw sitting down takes a small lifted step in under the haunch
    const stepIn = 0.03 * bump(0.1, 0.9, a) * (1 - b); B[13] += stepIn; B[16] += stepIn * 0.8;
    // stretch: front paws walk out (lifted while they move), the near hind leg lifts and stretches out behind
    if (sw > 0) {
      const fr = SK[5], hl = SK[6], mvF = bump(0.02, 0.16, stretch) + bump(0.8, 0.94, stretch);
      for (const o of [6, 9]) { B[o] = lerp(B[o], K.FX + fr + (o === 6 ? 0.01 : -0.01), sw); B[o + 1] = lerp(B[o + 1], K.FY + 0.025 * mvF, sw); B[o + 2] = lerp(B[o + 2], 0.15 * bump(0.2, 0.6, stretch), sw); }
      for (const o of [12, 15]) { B[o] = lerp(B[o], K.HX + (o === 12 ? -0.008 : 0.008), sw); B[o + 1] = lerp(B[o + 1], K.HY, sw); B[o + 2] = lerp(B[o + 2], -0.96 - 0.5 * bump(0.5, 0.8, stretch), sw); }
      const hR = 12; B[hR] = lerp(B[hR], hpJ.R.x - 0.2, hl * sw); B[hR + 1] = lerp(B[hR + 1], 0.06, hl * sw); B[hR + 2] = lerp(B[hR + 2], -2.6, hl * sw);
    }
    // jump: legs gathered, then front reaching forward and hind pushed back, then front reaching for the landing, hind tucked
    if (J) {
      const ox = this.off[0], oy = this.off[1], land = sstep(0.45, 0.95, ua), early = 1 - sstep(0.05, 0.5, ua), gatF = jGat, landY = J.dy;
      for (const s of ['R', 'L']) {
        const o = 6 + sideIx[s] * 3, oh = 12 + sideIx[s] * 3, sh = shJ[s], hp = hpJ[s], st = s === 'R' ? 0.01 : -0.01;
        // before take-off: the paws on the take-off floor; after landing: on the landing floor (model space, before the commit)
        const preF = [K.FX + st + 0.01 * gatF, K.FY], postF = [J.dx + K.FX + st, landY + K.FY], preH = [K.HX - st, K.HY], postH = [J.dx + K.HX - st, landY + K.HY];
        let fx, fy, fp, tx, ty, am;
        if (J.T < J.g) { fx = preF[0]; fy = preF[1]; fp = 0; tx = preH[0]; ty = preH[1]; am = -0.96 + 0.3 * jGat; }
        else if (J.T < J.g + J.a) {
          // in the air: blend from reach-out (front up and forward, hind straight back) to the landing (front down to the floor, hind under)
          fx = lerp(sh.x + 0.13, postF[0], land); fy = lerp(sh.y - 0.04, Math.max(postF[1], sh.y - K.F[s].reach * 0.98), land) + 0.03 * early;
          fp = lerp(-1.1, 0.25, land);
          tx = lerp(hp.x - 0.16, hp.x + 0.02, sstep(0.25, 0.85, ua)); ty = lerp(hp.y - 0.1, hp.y - 0.12, ua); am = lerp(-2.6, -1.3, sstep(0.2, 0.9, ua));
          if (ua < 0.12) { const k = ua / 0.12; tx = lerp(preH[0], tx, k); ty = lerp(preH[1], ty, k); am = lerp(-0.96, am, k); }
        } else { fx = postF[0]; fy = postF[1]; fp = 0; const lh = sstep(0, 0.7, (J.T - J.g - J.a) / J.l); tx = lerp(hp.x + 0.02, postH[0], lh); ty = lerp(hp.y - 0.12, postH[1], lh); am = lerp(-1.3, -0.96, lh); }
        B[o] = fx; B[o + 1] = fy; B[o + 2] = fp; B[oh] = tx; B[oh + 1] = ty; B[oh + 2] = am;
      }
    }
    // greet: front paws stay; a sitting cat's front paws stay too. Grooming: the near front paw up to the mouth
    if (gm > 0) {
      const pxT = lerp(this.mouth[0] - 0.012, this.mouth[0] - 0.035, wipe), pyT = lerp(this.mouth[1] - 0.04, this.mouth[1] + 0.035, wipe);
      const o = swp ? 9 : 6; B[o] = lerp(B[o], pxT, gm); B[o + 1] = lerp(B[o + 1], pyT, gm); B[o + 2] = lerp(B[o + 2], 1.9 - 0.6 * wipe, gm);
    }
    // the body never rides higher than the planted legs can reach (standing only)
    if (!J && sw < 0.05) {
      const allow = (px, py, j, reach, air) => py + Math.sqrt(Math.max(1e-4, reach * reach - (px - j.x) * (px - j.x))) + 0.3 * air - j.y;   // (a lifted paw may fall short)
      let dropT = 0;
      for (const s of ['R', 'L']) { const o = 6 + sideIx[s] * 3, oh = 12 + sideIx[s] * 3; const am = B[oh + 2], hk = K.H[s];
        dropT = Math.min(dropT, allow(B[o], B[o + 1], shJ[s], K.F[s].reach, airF[s]), allow(B[oh] - Math.cos(am) * hk.hm, B[oh + 1] - Math.sin(am) * hk.hm, hpJ[s], hk.reach, airH[s])); }
      dropT *= 1 - a;
      this.drop = lerp(this.drop, dropT, ease(this.dtL || 1 / 60, dropT < this.drop ? 12 : 9));
      if (this.drop < -1e-4) { R.rootPos.y += this.drop; shJ.R = R.pos('f_upper_R', Vn()); shJ.L = R.pos('f_upper_L', Vn()); hpJ.R = R.pos('h_thigh_R', Vn()); hpJ.L = R.pos('h_thigh_L', Vn()); }
    } else this.drop = 0;
    for (const s of ['R', 'L']) {
      const o = 6 + sideIx[s] * 3, oh = 12 + sideIx[s] * 3, F = K.F[s], H = K.H[s];
      const j = shJ[s], k = ik(j.x, j.y, B[o], B[o + 1], F.l1, F.l2, -1);
      R.rot('f_upper_' + s, qz(Math.atan2(k[1] - j.y, k[0] - j.x) - F.a1)); R.rot('f_lower_' + s, qz(Math.atan2(k[3] - k[1], k[2] - k[0]) - F.a2)); R.rot('f_paw_' + s, qz(B[o + 2]));
      const am = B[oh + 2], hkx = B[oh] - Math.cos(am) * H.hm, hky = B[oh + 1] - Math.sin(am) * H.hm, jh = hpJ[s], kh = ik(jh.x, jh.y, hkx, hky, H.l1, H.l2, 1);
      R.rot('h_thigh_' + s, qz(Math.atan2(kh[1] - jh.y, kh[0] - jh.x) - H.a1)); R.rot('h_shank_' + s, qz(Math.atan2(kh[3] - kh[1], kh[2] - kh[0]) - H.a2)); R.rot('h_paw_' + s, qz(am - H.am));
    }
    // ---------------- tail: a shape per pose (directions), blended, animated, laid on the floor where it would go through it
    {
      const T = this.TD || (this.TD = Array.from({ length: 5 }, () => new THREE.Vector3()));
      for (const v of T) v.set(0, 0, 0);
      const swish = Math.sin(t * 1.3) * (0.5 + 0.5 * Math.sin(t * 0.31)), fl = this.flickU < 1 ? bump(0, 1, this.flickU) : 0, wv = Math.sin(t * 3.2);
      const tw = (name, wt, anim) => {
        if (wt < 1e-4) return; const S = TAILS[name];
        for (let i = 0; i < 5; i++) {
          let th = S[i][0], phi = S[i][1] * mz;
          if (anim === 'walk') { th += Math.sin(ph * TAU * 2 - i * 0.7) * 5 * g * (i + 1) / 5; phi += mz * swish * 6 * (i / 4); }
          if (anim === 'idle') { th += (i >= 3 ? 25 * fl * (i - 2) : 0) + (i >= 2 ? wv * 3 : 0); phi += mz * swish * 8 * (i / 4); }
          if (anim === 'sit') { th += i >= 3 ? 38 * fl * (i - 2) * 0.6 : 0; phi += mz * (i >= 2 ? Math.sin(t * 0.8) * 6 : 0); }
          if (anim === 'up') { th += i >= 3 ? Math.sin(t * 4.5 + i) * 4 + 20 * fl * (i - 2) * 0.5 : 0; }
          const c0 = Math.cos(phi * D2R); T[i].x += wt * c0 * Math.cos(th * D2R); T[i].y += wt * c0 * Math.sin(th * D2R); T[i].z += wt * Math.sin(phi * D2R);
        }
      };
      const st = (1 - a) * (1 - sw) * (1 - jw), up = clamp(this.tup, 0, 1);
      const lv = Math.max(trot, run) * amp;
      tw('low', st * (1 - up) * (1 - lv) * (1 - W.sniff), amp > 0.2 ? 'walk' : 'idle');
      tw('up', st * up * (1 - lv) * (1 - W.sniff), 'up');
      tw('level', st * lv * (1 - W.sniff), 'walk');
      tw('sniff', st * W.sniff, 'idle');
      tw('wrap', w[1] + w[2], 'sit'); tw('loaf', w[3], 'sit'); tw('side', w[4], 'idle');
      tw('bow', (1 - a) * sw, 'up'); tw('air', (1 - a) * jw, null);
      let p = R.pos('tail1', Vn());
      const floorOn = 1 - W.side * a * b, pc = pClimb * 0.7;
      for (let i = 0; i < 5; i++) {
        const d = T[i]; if (d.lengthSq() < 1e-8) d.copy(K.tail[i].dir); d.normalize();
        if (pc) { const c0 = Math.cos(pc), s0 = Math.sin(pc), x = d.x * c0 - d.y * s0; d.y = d.x * s0 + d.y * c0; d.x = x; }
        const Ln = K.tail[i].len, r = 0.011, fl0 = this.steps ? this.floorAt(p.x) : 0;
        if (floorOn > 0.5 && p.y + Ln * d.y < fl0 + r) {
          const ny = clamp((fl0 + r - p.y) / Ln, -1, 1), hz = Math.hypot(d.x, d.z) || 1, k2 = Math.sqrt(Math.max(0, 1 - ny * ny)) / hz;
          d.set(d.x * k2, ny, d.z * k2);
        }
        R.rot('tail' + (i + 1), Q().setFromUnitVectors(K.tail[i].dir, d));
        p = Vn().copy(p).addScaledVector(d, Ln);
      }
    }
    // pivot: the turn (through facing the camera), the boat's pitch, the roll onto the side
    const rollX = W.side * b * a * Cat3D.SIDE_ROLL;
    this.pivot.rotation.set(rollX, this.turnPend ? -Math.PI : -Math.PI * (1 - sstep(0, 1, this.turnU)), this.tilt);
    applyRig(R);
  }
}
// the skinning pass (as chars3d's Rig.apply, with this module's own scratch quaternion)
const QA = new THREE.Quaternion(), VA = new THREE.Vector3();
function applyRig(R) {
  for (const r of R.list) {
    const p = r.parent;
    if (r.set) r.R.copy(r.D); else if (p) r.R.copy(p.R); else r.R.identity();
    r.wq.multiplyQuaternions(r.R, r.rq);
    if (p) {
      r.bone.quaternion.copy(p.wq).invert().multiply(r.wq);
      if (r.shifted) { VA.copy(r.sh).applyQuaternion(QA.copy(p.wq).invert()); r.bone.position.copy(r.lp).add(VA); } else r.bone.position.copy(r.lp);
    } else { r.bone.quaternion.copy(r.wq); r.bone.position.copy(R.rootPos); }
  }
}
Cat3D.RES = 1;                 // render-target scale (420 px per metre at 1)
Cat3D.LINE = 0.0032; Cat3D.LINE_Z = 0.02;   // ink contour width (m), and how far behind the fur it sits
Cat3D.HEAD_FWD = 0.62;         // head yaw that looks ahead (the mesh's head is turned 41 deg towards the camera; 0.72 is straight profile)
Cat3D.SIT_X = -0.075; Cat3D.SIT_TOE = 0.032;   // sitting: where the hips settle; hind toes ahead of the hip joint
Cat3D.SIDE_Y = 0.012; Cat3D.SIDE_ROLL = -1.25;  // lying on the side: extra body height; roll (negative: belly to the camera)
Cat3D.STRETCH_T = 3.0;         // seconds of a stretch
Cat3D.SCAP = 0.4;             // share of a front paw's travel the shoulder blade follows
// stretch keys: [u, dx, dy, pH, pS, pC, front paws out, near hind leg lifted, neck, head]
Cat3D.STRETCH = [
  [0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
  [0.16, -0.01, 0, -0.06, -0.12, -0.2, 0.09, 0, -0.1, 0],
  [0.42, -0.03, -0.01, -0.22, -0.4, -0.58, 0.15, 0, 0.15, 0.32],
  [0.56, -0.02, -0.02, -0.2, -0.36, -0.52, 0.15, 0, 0.2, 0.36],
  [0.68, 0.07, -0.015, 0.0, 0.08, 0.14, 0.15, 0.6, 0.0, 0.0],
  [0.78, 0.075, -0.01, 0.02, 0.1, 0.16, 0.15, 1, 0.0, 0.0],
  [0.88, 0.02, 0, 0, 0.02, 0.04, 0.05, 0, 0, 0],
  [1, 0, 0, 0, 0, 0, 0, 0, 0, 0],
];
Cat3D.FEATURES = ['walk', 'trot', 'run', 'sit', 'lie', 'side', 'groom', 'stretch', 'sniff', 'greet', 'lookAt', 'lookY', 'toCam', 'jump', 'steps', 'slope', 'boat', 'tilt', 'meow', 'face', 'tailUp'];

// ------------------------------------------------------------------ follow: trail a target at a distance
// const F = new CatFollow(x0); each frame: const st = F.step(dt, targetX, targetFace); cat.update({ dt, speed: st.speed, face: st.face, sit: st.sit, lie: st.lie })
// st.x is where to draw the cat. o: {dist (m behind the target), slack (m before it sets off), max (m/s), acc (m/s^2), sitAfter, lieAfter (s still)}
export class CatFollow {
  constructor(x = 0, o = {}) { this.x = x; this.v = 0; this.face = 1; this.still = 0; this.go = false; this.o = { dist: 1.0, slack: 0.35, max: 3.4, acc: 5, sitAfter: 1.4, lieAfter: 14, ...o }; this.out = { x, speed: 0, face: 1, sit: false, lie: false }; }
  step(dt, tx, tFace = 1, o2) {
    const o = o2 ? { ...this.o, ...o2 } : this.o, goal = tx - o.dist * (tFace < 0 ? -1 : 1), e = goal - this.x, ae = Math.abs(e);
    if (!this.go && ae > o.slack) this.go = true;
    if (this.go && ae < 0.03) this.go = false;
    // speed to arrive without overshoot (v^2 = 2 a d), capped; a trot when far behind
    const want = this.go ? Math.min(o.max, Math.sqrt(2 * o.acc * 0.6 * ae), 0.6 + ae * 1.6) : 0;
    this.v += clamp(want - this.v, -o.acc * 1.6 * dt, o.acc * dt);
    if (this.v < 0.02 && !this.go) this.v = 0;
    const dir = Math.sign(e) || this.face;
    if (this.go && ae > 0.08) this.face = dir;
    this.x += dir * Math.min(this.v * dt, ae);
    this.still = this.v > 0.02 ? 0 : this.still + dt;
    const r = this.out; r.x = this.x; r.speed=(window.__nexoraSpeedMul?__nexoraSpeedMul(this.v):(this.v)); r.face = this.face; r.sit = this.still > o.sitAfter; r.lie = this.still > o.lieAfter ? 'loaf' : false;
    return r;
  }
}

// ------------------------------------------------------------------ a Cat3D on its own sprite layer of a chapter World
// const C = catSprite(W, { z, res }); each frame C.tick(state, x, y, z, face, { bright, alpha }) (setWorld + update + sprite). C.L.s.mesh.renderOrder sets its draw order.
export function catSprite(W, o = {}) {
  const cat = new Cat3D(o), L = W.layer(o.z || 0, { cap: 1, dynamic: true, tex: cat.tex }), z0 = o.z || 0;
  const i = L.s.add(cat.frame, 0, -50, z0, cat.hM, { ay: cat.ay, mode: 3 });
  W.trash.push({ dispose: () => cat.dispose() });
  return {
    cat, L, i,
    // one call per frame: where it stands (lights it there), its update, its sprite
    tick(s, x, y, z = z0, face = 1, q) { cat.setWorld(x, y, z, face); cat.update({ face, ...s }); this.draw(x, y, z, face, q); },
    draw(x, y, z = z0, face = 1, q = {}) { L.s.set(i, cat.frame, x, y, z, cat.hM, { ay: cat.ay, flip: face < 0, mode: 3, ...q }); },
    hide() { L.s.set(i, cat.frame, 0, -50, z0, cat.hM, { ay: cat.ay, mode: 3, alpha: 0 }); },
  };
}
