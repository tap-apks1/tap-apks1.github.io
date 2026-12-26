;(function(){try{if(typeof window==='undefined')return;window.__nexoraSrc=window.__nexoraSrc||{q:[],reg:function(c,g,s,n){this.q.push(['reg',c,g,s,n]);},regObj:function(g,n){this.q.push(['obj',g,n]);},block:function(){return false;}};window.__nexoraSrcBlock=function(c){try{return !!(window.__nexoraSrc&&window.__nexoraSrc.block&&window.__nexoraSrc.block(c));}catch(e){return false;}};window.__nexoraSpeedMul=window.__nexoraSpeedMul||function(v){try{if(window.__nexoraSrcBlock('speed')&&typeof v==='number'&&isFinite(v)&&v>0&&v<1000){window.__nexoraSpeedMulAt=Date.now();return v*((window.__NEXORA_MOD_CONFIG__||{}).speedMultiplier||1.5);}}catch(e){}return v;};}catch(e){}})();
// Chapter: Above the Clouds (clouds). Blue dawn in a deep alpine valley: a little wooden valley station, an old operator with his
// mug, and a small red cable car waiting in the shed. The camper and Moss step in and sit (seen through the windows: Moss on the
// bench at the front window), the doors slide shut, and the cabin rides the steel cable up the mountain, swaying on its hanger,
// clunking over the pylons, the valley and its village shrinking below; a family going down passes and waves. Moss fogs his window
// and the camper draws a heart in it. Then the cabin climbs into the cloud: everything goes white, the cable runs off into nothing,
// a pylon looms past, and the cabin breaks out above the cloud sea into the sunrise, peaks standing out of it like islands (the
// signature). At the top station they step out onto a ridge above the clouds: an old hut with prayer flags snapping in the wind,
// the hut keeper's tea, a string of flags that comes loose, a kid goat that wants to play with Moss, yaks, choughs, an eagle, and a
// bell at the end of the ridge rung so it carries all the way down.
// Art: art/clouds (artgen/jobs_clouds*.json, artgen/cut_clouds.py, then artgen/clouds_fix.py). Everything visible is painted; the
// shaders here only add the fog (two veils), glass sheen and mist on the windows.
// Engine hooks used (all already shared, nothing new in the shared files): W.drive (the cabin drives the walker while they ride),
// W.camIn {sit, speed, wave, reachUp}, W.dogCtl (Moss in the cabin and in his moments), W.bar, def.cam, def.backPan. The riders are
// placed by placeActors as usual and then moved here (seat height, the cabin's swing) in the chapter's tick.
import * as PT from './paint.js';
import { THREE, U, PREMULT, Sprites } from './gfx.js';
import { audio } from './audio.js';
import { bits } from './kit.js';
import { touch, notice, Pool, hung } from './life.js';
const { v3 } = PT;
const sin = Math.sin, cos = Math.cos, abs = Math.abs, exp = Math.exp, PI = Math.PI;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), lerp = (a, b, t) => a + (b - a) * t;
const sm = (t) => t * t * (3 - 2 * t), sstep = (a, b, x) => sm(clamp((x - a) / (b - a), 0, 1)), ease = (dt, r) => 1 - exp(-dt * r), frac = (x) => x - Math.floor(x);

// ------------------------------------------------------------------ the layout (metres)
const LEN = 252, START = 3.5, END = 243;
// the cabin painting (art/clouds/cabin*.png, 968 x 1200): 255 px a metre; its grip's pivot (on the cable) at px (520, 67)
const PXM = 255, CABH = 1200 / PXM, PIVU = 520 / 968, PIVV = 1 - 67 / 1200;
const loc = (px, py) => [(px - 520) / PXM, (67 - py) / PXM];          // painting px -> metres from the pivot
const GRIPH = (1100 - 67) / PXM;                                       // the floor 4.05 m under the cable
const SEAT = (1100 - 935) / PXM;                                       // the bench's seat over the floor
const LIFT = SEAT - 0.2;                                               // the seated camper (s.bench = LIFT): the hip joint at the seat, boots on the floor
const SEATDX = -0.5, MOSSDX = 0.86, DOORDX = loc(486, 0)[0];          // the camper's place, Moss's, the door's middle (from the pivot)
const HOLE = [loc(304, 0)[0], loc(668, 0)[0]];                        // the door opening, across
const CAB0 = 19, GRAB = 24, DETACH = 136, CAB1 = 140, TOPY = 46;       // the cabin waits at CAB0, grips the cable at GRAB, lets go at DETACH, stops at CAB1
const PYL = [50, 78, 106];
const CT = 37;                                                         // the top of the cloud sea
const SWAPX = 111;                                                     // deep in the white: the valley is put away and the world above the cloud is put out
const PAINT_ANG = Math.atan2(82, 295);                                 // the grip's wheels are painted on a cable rising at this angle

// the mountainside under the cable (smooth through these points)
function curve(P) {
  return (x) => {
    if (x <= P[0][0]) return P[0][1]; if (x >= P[P.length - 1][0]) return P[P.length - 1][1];
    let i = 0; while (x > P[i + 1][0]) i++;
    const p0 = P[Math.max(0, i - 1)], p1 = P[i], p2 = P[i + 1], p3 = P[Math.min(P.length - 1, i + 2)], t = (x - p1[0]) / (p2[0] - p1[0]);
    const m1 = (p2[1] - p0[1]) / (p2[0] - p0[0]) * (p2[0] - p1[0]), m2 = (p3[1] - p1[1]) / (p3[0] - p1[0]) * (p2[0] - p1[0]);
    const t2 = t * t, t3 = t2 * t;
    return (2 * t3 - 3 * t2 + 1) * p1[1] + (t3 - 2 * t2 + t) * m1 + (-2 * t3 + 3 * t2) * p2[1] + (t3 - t2) * m2;
  };
}
const TERR = curve([[-80, -1.0], [-20, -0.8], [10, -0.6], [24, -0.45], [36, -0.4], [50, 0.0], [63, 4.6], [78, 12.6], [92, 18.4], [106, 26.5], [116, 29.6], [124, 33.5], [130, 38.5], [134, 43.2], [138, 44.8], [150, 45.2], [300, 45.2]]);
// pylon heights (painted towers at 108 px a metre; the cable runs over the wheels' tops, 122 px under each tower's top), feet sunk 0.3 m
const PYH = [(1400 - 122) / 108, (1160 - 122) / 108, (940 - 122) / 108], PYN = ['py0', 'py1', 'py2'];
const SUP = [[GRAB, 0], ...PYL.map((x, i) => [x, TERR(x) + PYH[i] - 0.22 - GRIPH]), [DETACH, TOPY]];   // (the rope on the tops of the sheave wheels, not through their hubs)   // the cabin floor's height at each support
const SAG = 0.9;
function cableFloor(x) {   // the cabin floor's height with its grip at x (the cable's own height is GRIPH more)
  if (x <= GRAB) return 0; if (x >= DETACH) return TOPY;
  let i = 0; while (x > SUP[i + 1][0]) i++;
  const [xa, ya] = SUP[i], [xb, yb] = SUP[i + 1], L = xb - xa, u = (x - xa) / L;
  let y = ya + (yb - ya) * u - SAG * L / 28 * 4 * u * (1 - u);
  // over a tower the rope lies along the row of sheave wheels (level across the train), bending onto it at either end
  for (let k = 1; k <= PYL.length; k++) { const d = Math.abs(x - SUP[k][0]); if (d < 2.5) y = lerp(y, SUP[k][1], 1 - sstep(1.0, 2.5, d)); }
  // and it eases level into the top station over the last metres, so it meets the station's rope with no kink
  if (x > DETACH - 3) y = lerp(y, TOPY, sstep(DETACH - 3, DETACH, x));
  return y;
}
// the far (down) line: the same towers, but it hangs lower between them (the critic saw the family's cabin pass exactly behind ours, so
// they seemed to sit inside it); in the span where the cabins meet it sags 6.6 m more, so their grip passes under our floor with sky between
const BSAGA = [1.2, 6.6, 1.5, 1.2];
function backFloor(x) {
  if (x <= GRAB || x >= DETACH) return cableFloor(x);
  let i = 0; while (x > SUP[i + 1][0]) i++;
  const u = (x - SUP[i][0]) / (SUP[i + 1][0] - SUP[i][0]);
  return cableFloor(x) - BSAGA[i] * 4 * u * (1 - u);
}
function cableSlope(x) {
  if (x <= GRAB || x >= DETACH) return 0;
  let i = 0; while (x > SUP[i + 1][0]) i++;
  const [xa, ya] = SUP[i], [xb, yb] = SUP[i + 1], L = xb - xa, u = (x - xa) / L;
  // (numerically, so it follows the level stretch over each tower)
  return (cableFloor(x + 0.05) - cableFloor(x - 0.05)) / 0.1;
}
// the walk on the ridge, past the top station
function ridgeY(x) { return TOPY + 1.2 * sstep(147, 161, x) - 0.55 * sstep(178, 190, x) + 2.0 * sstep(206, 225, x) - 1.1 * sstep(238, 252, x) + 0.1 * sin(x * 0.41) * sstep(147, 152, x); }
const SEAT0 = CAB0 + SEATDX, SEAT1 = CAB1 + SEATDX;
export function cloudsGround(x) {
  if (x <= SEAT0) return 0;
  if (x >= SEAT1) return ridgeY(x);
  return cableFloor(x - SEATDX);
}
const BSEAT = 0.44, KTIE = 1.47, ROOFCAL = 0.16;   // ROOFCAL: the painted roof's top edge renders ~0.14 m under its alpha outline (measured magnified)   // the bench seat's height; the height of the keeper's hands when she ties a knot (tie clip)
const HUTX = 168, BENCHX = 163.6, FLAGX = 187, GOATX = 199, YAKX = 214, BELLX = 230.5;

// state the def's hooks read (one chapter at a time)
const ST = { W: null, S: null, ph: 0, fog: 0, wide: 0, push: 0, close: 0, goat: 0 };
function cloudsCam(x) {
  const asp = ST.W && ST.W.gfx ? ST.W.gfx.cam.aspect : 1.7, tall = asp < 1 ? 1.15 : 1;
  if (ST.ph >= 2 && ST.ph <= 4) {   // riding
    const cx = x - SEATDX;
    // the family's cabin passing below: drawn back and down a little so both cabins are in the frame
    if ((ST.fam || 0) > 0.02 && !(ST.push > 0.01)) return { zoom: lerp(1.18, asp < 1 ? 1.1 : 1.42, ST.fam) * tall, lift: lerp(-0.2, -3.2, ST.fam) };
    // (on a phone the breakout pulls back less: the riders in the windows must stay readable)
    if (ST.wide > 0.01) return asp < 1 ? { zoom: lerp(0.78, 1.05, ST.wide), lift: lerp(0.2, 0.7, ST.wide) } : { zoom: lerp(1.0, 1.62, ST.wide) * tall, lift: lerp(0.45, 1.25, ST.wide) };   // the breakout: drawn far back over the cloud sea
    if (ST.push > 0.01) return { zoom: lerp(1.18 * tall, asp < 1 ? 0.62 : 0.4, ST.push), lift: lerp(-0.2, -1.15, ST.push) };   // in at the window: Moss's nose on the glass, the heart
    if (cx < GRAB + 2) return { zoom: 1.0 * tall, lift: 0.45 };
    if (ST.fog > 0.05) return { zoom: lerp(1.18, 0.94, ST.fog) * tall, lift: lerp(-0.2, 0.2, ST.fog) };
    return { zoom: 1.18 * tall, lift: -0.2 };
  }
  if (x < SEAT0 + 1 && asp < 1) return { zoom: 0.75, lift: 0.2 };   // (phone: the opening and the walk to the cabin, closer)
  if (x < 12) return { zoom: 1.16, lift: 0.95 };                       // the opening: the valley, its village, the station
  if (x < SEAT0 + 1) return { zoom: 1.02, lift: 0.55 };                // the cabin in the shed
  if (x < SEAT1 + 6) return asp < 1 ? (ST.ph === 4 ? { zoom: 0.75, lift: 0 } : { zoom: 0.62, lift: 0.3 }) : { zoom: 1.12, lift: 0.6 };
  // the hut keeper's bench; in closer while she ties the string and pours (her hands, the cup, the string must read)
  if (abs(x - BENCHX) < 4.5) return ST.close ? (asp < 1 ? { zoom: 0.34, lift: -0.5, dx: -0.5 } : { zoom: 0.45, lift: -0.8, dx: -1.0 }) : asp < 1 ? { zoom: 0.52, lift: 0.3 } : { zoom: 0.8, lift: 0.35 };
  // in close at the bell (the bell, its rope and Moss's howl must read), and while Moss and the kid goat play
  if (x > BELLX - 4 && x < BELLX + 2.5) return asp < 1 ? { zoom: 0.56, lift: -0.6 } : { zoom: 0.76, lift: -1.3 };
  if (ST.goat) return asp < 1 ? { zoom: 0.5, lift: -0.6, dx: clamp(ST.goatDx || 0, -0.6, 0.6) } : { zoom: 0.74, lift: -1.3, dx: ST.goatDx || 0 };
  if (x >= BELLX + 3) return asp < 1 ? { zoom: 0.9, lift: 0.9 } : { zoom: 1.28, lift: 1.2 };   // the last look over the cloud sea
  // the ridge walk; on a phone closer, so the walkers, the goats and the yaks read (the critic saw them ~70 px tall in a thin strip)
  if (x > 145 && asp < 1) return { zoom: 0.58, lift: -0.25 };
  // the ridge walk: the camera low enough that the cloud sea under the path's lip fills the bottom of the frame
  return { zoom: 1.14, lift: -1.0 };
}

// ------------------------------------------------------------------ painted figures: always ONE opaque painting (no cross-fade ghost). A pose change is a
// little settle: the figure dips a few percent, the painting is swapped at the bottom of the dip, and it springs back; between changes it breathes
// and sways a touch about its feet
class Fig {
  constructor(W, L, poses, k, x, y, o = {}) {
    this.L = L; this.ids = {}; this.cur = poses[0]; this.vis = poses[0]; this.x = x; this.y = y; this.flip = !!o.flip; this.tilt = o.tilt || 0; this.a = 1; this.t = Math.random() * 6; this.br = o.breath !== undefined ? o.breath : 0.008; this.u = 1;
    for (const n of poses) { const m = W.man.meta[n] || { foot: 0.5, oh: W.man.sprites[n][1] }, h = m.oh * k; this.ids[n] = { i: L.put(n, x, y, h, { ax: o.flip ? 1 - m.foot : m.foot, ay: 0, flip: !!o.flip, alpha: n === poses[0] ? 1 : 0, root: o.root || 0.02, bright: o.bright || 1, dz: o.dz || 0 }), h, w: h * W.F(n).aspect }; }
    this.dz = o.dz || 0; this.z = L.z + this.dz;
    W.ticks.push((S, dt) => this.tick(dt));
  }
  set(n) { if (!this.ids[n] || n === this.cur) return; this.cur = n; if (this.u >= 1) this.u = 0; }
  tick(dt) {
    this.t += dt; const s = this.L.s;
    if (this.u < 1) { this.u = Math.min(1, this.u + dt / 0.26); if (this.u >= 0.45 && this.vis !== this.cur) { s.look(this.ids[this.vis].i, 0); this.vis = this.cur; } }
    else if (this.vis !== this.cur) this.u = 0;
    const dip = this.u < 1 ? Math.sin(PI * this.u) : 0, b = (1 + this.br * sin(this.t * 1.7)) * (1 - 0.045 * dip), d = this.ids[this.vis];
    s.look(d.i, this.a); s.size(d.i, d.w * (1 + 0.025 * dip) * (2 - (1 + this.br * sin(this.t * 1.7))), d.h * b); s.move(d.i, this.x, this.y, this.z); s.rot(d.i, this.tilt + 0.008 * sin(this.t * 0.6 + 1) * (this.flip ? -1 : 1));
  }
  move(x, y) { this.x = x; this.y = y; }
}

// ------------------------------------------------------------------ the hut keeper: a Tripo model rigged and animated in Blender (art/clouds/keeper.glb, made by
// artgen/char3d/clouds/bl_keeper_rig.py + bl_keeper_clips.py; clips idle, tie, laugh, pour, offer, sip, wave), rendered like the gondolier
let KSRC = null;
async function loadKeeper(W) {
  let C3; try { C3 = await import('./chars3d.js'); } catch (e) { console.warn('clouds: chars3d missing', e); return null; }
  if (!C3.ART3D.renderer) C3.ART3D.renderer = W.gfx.r;
  if (!KSRC) {
    const { GLTFLoader } = await import('../vendor/GLTFLoader.js');
    let g = null;
    for (let i = 0; i < 5 && !g; i++) { try { g = await new GLTFLoader().loadAsync('art/clouds/keeper.glb' + (i ? '?r=' + i : '')); } catch (e) { await new Promise((r) => setTimeout(r, 300 * (i + 1))); } }
    if (!g) { console.warn('clouds: keeper.glb missing'); return null; }
    KSRC = C3.prep3D(g); KSRC.clips = g.animations;
  }
  return { C3, src: KSRC };
}
const KF = [-0.85, 0.85, -0.08, 1.95], KS = 260;     // her render frame (m) and pixels a metre
function keeperClass(C3) {
  return class Keeper3D extends C3.Actor3D {
    constructor(src) {
      super();
      this.setup(src, Math.round((KF[1] - KF[0]) * KS / 2) * 2, Math.round((KF[3] - KF[2]) * KS), KS, Math.round(-KF[0] * KS), Math.round(KF[3] * KS));
      this.setPivot(0, 0);
      this.mixer = new THREE.AnimationMixer(this.rig.root); this.act = {}; this.dur = {}; this.w = {}; this.ct = {};
      for (const c of src.clips) { const a = this.mixer.clipAction(c); a.play(); a.setEffectiveWeight(0); a.timeScale = 0; this.act[c.name] = a; this.dur[c.name] = c.duration; this.w[c.name] = c.name === 'idle' ? 1 : 0; this.ct[c.name] = 0; }
      this.bone = {}; this.rig.mesh.skeleton.bones.forEach((b) => { this.bone[b.name] = b; });
      this.t = 0; this.cur = 'idle'; this.turn = PI + 0.45; this.v = new THREE.Vector3(); this.hL = [0.3, 0.9]; this.hR = [0.3, 0.9];
      this.update({ dt: 0, clip: 'idle' });
    }
    // s: {dt, clip}: the clip she is doing (each starts from its beginning when it comes up, and they blend over ~0.3 s)
    update(s) {
      const dt = s.dt || 0; this.t += dt;
      const want = this.act[s.clip] ? s.clip : 'idle';
      if (want !== this.cur) { this.cur = want; if (this.w[want] < 0.05) this.ct[want] = 0; }
      let tot = 0;
      for (const k in this.act) { this.w[k] = lerp(this.w[k], k === want ? 1 : 0, dt ? ease(dt, 7) : 1); if (this.w[k] > 0.001) this.ct[k] += dt; tot += this.w[k]; }
      for (const k in this.act) { const a = this.act[k]; a.setEffectiveWeight(this.w[k] / (tot || 1)); a.time = this.ct[k] % this.dur[k]; }
      this.mixer.update(0);
      this.pivot.rotation.set(0, this.turn, 0);            // she faces left, toward the path she watches, turned a little to us
      this.scene.updateMatrixWorld(true);
      const gp = (b, o) => { if (!b) return; this.v.set(0, 0.07, 0); b.localToWorld(this.v); o[0] = this.v.x; o[1] = this.v.y; };
      gp(this.bone.hand_L, this.hL); gp(this.bone.hand_R, this.hR);
      this.draw();
    }
  };
}

// ------------------------------------------------------------------ the fog: a sheet of drifting white that stands across the view (back: solid; front: thin, clear round the cabin)
const VEIL_FS = `
uniform sampler2D uNoise; uniform float uTime, uA, uFront, uS, uWarm; uniform vec3 uC, uW, uSunC; uniform vec2 uRes, uCen, uSun;
varying vec3 vW;
void main(){
  vec2 p = vW.xy * uS + vec2(-uTime * .012, uTime * .004);
  float n = texture2D(uNoise, p).r * .55 + texture2D(uNoise, p * 2.7 + vec2(.37, .11) + vec2(-uTime * .02, 0.)).g * .3 + texture2D(uNoise, p * 6.3 + vec2(.7, .2)).b * .15;
  vec2 sp = gl_FragCoord.xy / uRes, d = sp - uCen; d.x *= uRes.x / uRes.y;
  vec2 ds = sp - uSun; ds.x *= uRes.x / uRes.y;
  float a;
  if (uFront > .5) { float far = smoothstep(.17, .5, length(d)); a = uA * smoothstep(.3, .78, n) * mix(.0, .85, far); }
  else a = uA * clamp(.9 + (n - .5) * .45, 0., 1.);
  vec3 c = mix(uC, uW, uWarm) * (.94 + .1 * n + .05 * sp.y) + uSunC * exp(-dot(ds, ds) * 4.) * .35 * uWarm;
  gl_FragColor = vec4(c * a, a);
}`;
class Veil {
  constructor(z, front, scale) {
    this.u = { uNoise: U.uNoise, uTime: U.uTime, uRes: U.uRes, uSunC: U.uSunC, uA: { value: 0 }, uFront: { value: front ? 1 : 0 }, uS: { value: scale }, uWarm: { value: 0 },
      uC: { value: new THREE.Vector3(0.93, 0.95, 0.97) }, uW: { value: new THREE.Vector3(1.0, 0.97, 0.9) }, uCen: { value: new THREE.Vector2(0.5, 0.5) }, uSun: { value: new THREE.Vector2(0.7, 0.6) } };
    this.mat = new THREE.ShaderMaterial({ vertexShader: 'varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }', fragmentShader: VEIL_FS, uniforms: this.u, ...PREMULT });
    this.geo = new THREE.PlaneGeometry(420, 300); this.mesh = new THREE.Mesh(this.geo, this.mat); this.mesh.position.z = z; this.mesh.frustumCulled = false; this.mesh.visible = false;
  }
  dispose() { this.geo.dispose(); this.mat.dispose(); }
}

// ------------------------------------------------------------------ build
async function cloudsBuild(W) {
  const R = W.R, g = W.ground, rnd = (a, b) => a + R() * (b - a);
  Object.assign(ST, { W, S: null, ph: 0, fog: 0, wide: 0, push: 0, close: 0, goat: 0 });
  W.camIn = null; W.dogIn = null;
  await W.loadArt('clouds');
  W.common();
  bits(W);
  const F = (n) => W.F(n), asp = (n) => F(n).aspect;
  const GA = [], GB = [];   // the valley's meshes (put away in the white), the world above the cloud (put out in the white)
  const inA = (L) => { GA.push(L.s ? L.s.mesh : L.mesh); return L; }, inB = (L) => { GB.push(L.s ? L.s.mesh : L.mesh); return L; };

  // ---- page 1: the valley
  W.art('sta', 0);
  const TREES = ['tr0', 'tr1', 'tr2', 'tr3', 'tr5', 'tr6', 'tr7'].map((n) => W.art(n, 480, { leaf: 0.35 })); W.art('tr4', 380);
  const ROCKS = ['rk0', 'rk1', 'rk2', 'rk3', 'rk4', 'rk6', 'rk7'].map((n) => W.art(n, 260));
  W.art('dk0', 300); W.art('dk2', 200);
  ['pa0', 'pa1', 'pa3'].forEach((n) => W.art(n, 330));
  await W.breathe();
  // ---- page 2: the cabins, their riders' things, the cables and towers
  const im = W.imgs, cw = 968, chh = 1200, armX = (y) => 520 + (y - 67) * 0.41;
  const noGrip = (src) => (c, w, h) => { c.drawImage(src, 0, 0, w, h); const k = w / cw; c.save(); c.globalCompositeOperation = 'destination-out'; c.beginPath();
    // the grip's plate and wheels go (the grip is its own sprite, turned to the cable); the hanger arm under the plate stays
    c.moveTo(0, 0); c.lineTo(w, 0); c.lineTo(w, 134 * k); c.lineTo((armX(134) + 26) * k, 134 * k); c.lineTo((armX(70) + 26) * k, 70 * k); c.lineTo((armX(70) - 26) * k, 70 * k); c.lineTo((armX(134) - 26) * k, 134 * k); c.lineTo((armX(150) - 26) * k, 150 * k); c.lineTo(0, 150 * k); c.closePath(); c.fill(); c.restore(); };
  const CPX = 1000;   // the cabin's pixel height in the atlas
  W.def('cabB', cw * CPX / chh, CPX, noGrip(im.cabin_in), 1, 2);
  W.def('cabF', cw * CPX / chh, CPX, noGrip(im.cabinF), 1, 2);
  W.def('cabG', 380, 135, (c) => { c.drawImage(im.cabin, 320, 0, 380, 135, 0, 0, 380, 135); c.globalCompositeOperation = 'destination-out'; c.beginPath(); c.moveTo(armX(100) - 30 - 320, 100); c.lineTo(armX(100) + 30 - 320, 100); c.lineTo(armX(135) + 30 - 320, 135); c.lineTo(armX(135) - 30 - 320, 135); c.closePath(); c.fill(); }, 1, 2);
  W.art('doorL', 433, { page: 2 }); W.art('doorR', 433, { page: 2 });
  // the glass: a faint cool sheen in every pane (and a whiter mist for the cloud), from the painting's own window holes
  const glass = (src, x0, y0, sw, sh, mist, skip) => (c, w, h) => {
    const t = document.createElement('canvas'); t.width = sw; t.height = sh; const tc = t.getContext('2d', { willReadFrequently: true }); tc.drawImage(src, x0, y0, sw, sh, 0, 0, sw, sh);
    const d = tc.getImageData(0, 0, sw, sh), o = tc.createImageData(sw, sh), A = d.data, O = o.data;
    // a pane: a see-through pixel with paint on its left and right in the same row and above and below in the same column
    const opq = (x, y) => A[(y * sw + x) * 4 + 3] > 140;
    const L = new Int32Array(sw * sh).fill(-1), Rr = new Int32Array(sw * sh).fill(-1);
    for (let y = 0; y < sh; y++) { let l = -1; for (let x = 0; x < sw; x++) { if (opq(x, y)) l = x; L[y * sw + x] = l; } let r = -1; for (let x = sw - 1; x >= 0; x--) { if (opq(x, y)) r = x; Rr[y * sw + x] = r; } }
    const up = new Int32Array(sw * sh).fill(-1), dn = new Int32Array(sw * sh).fill(-1);
    for (let x = 0; x < sw; x++) { let u = -1; for (let y = 0; y < sh; y++) { if (opq(x, y)) u = y; up[y * sw + x] = u; } let v = -1; for (let y = sh - 1; y >= 0; y--) { if (opq(x, y)) v = y; dn[y * sw + x] = v; } }
    for (let y = 0; y < sh; y++) for (let x = 0; x < sw; x++) {
      const i = y * sw + x; if (skip && skip(x + x0, y + y0)) continue; if (opq(x, y) || L[i] < 0 || Rr[i] < 0 || up[i] < 0 || dn[i] < 0) continue;
      if (x - L[i] > 260 || Rr[i] - x > 260 || y - up[i] > 340 || dn[i] - y > 340) continue;   // only closed panes, not the open air round the cabin
      const e = Math.min(x - L[i], Rr[i] - x, y - up[i], dn[i] - y), edge = Math.min(1, e / 6);
      const gx = x + x0, gy = y + y0, st = 0.5 + 0.5 * sin((gx + gy * 0.55) * 0.045), st2 = 0.5 + 0.5 * sin((gx - gy * 0.3) * 0.11 + 1.3);
      let a, r = 236, gg = 244, b = 252;
      if (mist) { const nz = 0.5 + 0.25 * sin(gx * 0.07 + sin(gy * 0.05) * 2) + 0.25 * sin(gy * 0.09 + sin(gx * 0.04) * 2); a = (0.5 + 0.28 * nz) * edge; r = 240; gg = 244; b = 248; }
      else a = (0.05 + 0.12 * Math.pow(st, 6) + 0.05 * st2 * st) * edge;
      O[i * 4] = r * a; O[i * 4 + 1] = gg * a; O[i * 4 + 2] = b * a; O[i * 4 + 3] = 255 * a;
    }
    // (premultiplied: stored as straight colour for the canvas)
    for (let i = 0; i < sw * sh; i++) { const a = O[i * 4 + 3] / 255; if (a > 0) { O[i * 4] /= a; O[i * 4 + 1] /= a; O[i * 4 + 2] /= a; } }
    tc.putImageData(o, 0, 0); c.drawImage(t, 0, 0, w, h);
  };
  const GS = 0.5;   // glass at half resolution (it is soft anyway)
  let shellSkip;try{__nexoraSrc.reg('ammo',function(){return shellSkip;},function(v){shellSkip=/*nexora*/v;},'shellSkip');}catch(e){}shellSkip=(x, y) => y < 560 || y > 1140 || (x >= 300 && x <= 672 && y >= 600);
  for (const [nm, src, x0, y0, sw, sh, sk] of [['gF', im.cabinF, 0, 0, 968, 1200, shellSkip], ['gL', im.cabin, 304, 606, 184, 520, null], ['gR', im.cabin, 488, 606, 180, 520, null]]) {
    W.def(nm, sw * GS, sh * GS, glass(src, x0, y0, sw, sh, false, sk), 1, 2); W.def(nm + 'm', sw * GS, sh * GS, glass(src, x0, y0, sw, sh, true, sk), 1, 2);
  }
  await W.breathe();
  W.art('cv1', 880, { page: 2 });
  ['pa4', 'pa5', 'pa6', 'pa7'].forEach((n) => W.art(n, 300, { page: 2 }));
  ['bt4', 'bt5', 'bt6'].forEach((n) => W.art(n, 200, { page: 2 }));
  W.art('cb2', 60, { page: 2 });
  PYN.forEach((n) => W.art(n, 820, { page: 2 }));
  W.def('glowW2', 128, 128, (c, w, h) => PT.glow(c, w, h, '#ffffff'), 1, 2);
  W.def('steam', 48, 48, (c, w, h) => PT.softDot(c, w, h, '#ffffff', 0.7), 1, 2);
  await W.breathe();
  // ---- page 3: the top: station, hut, keeper, animals, flags, bell
  // round 12 enrich (artgen/jobs_clouds_life.json, cut by cut_clouds.py lfa lfb lfc): valley things on page 1, ridge things on page 2
  ['lfa0', 'lfa1', 'lfa2', 'lfa3', 'lfa4', 'lfa5', 'lfa6', 'lfa7', 'lfd0', 'lfd1', 'lfd4', 'lfd5', 'lfd6', 'lfd7'].forEach((n) => W.art(n, 260));
  ['lfe0', 'lfe1', 'lfe2', 'lfe3', 'lfe4', 'lfe5', 'lfe6'].forEach((n) => W.art(n, 300, { page: 2 }));
  ['ykw0', 'ykw1', 'ykw2', 'ykw3', 'ykw4', 'ykw5'].forEach((n) => W.art(n, 300, { page: 2 }));
  ['lfb0', 'lfb1', 'lfb2', 'lfb3', 'lfb4', 'lfb5', 'lfb6', 'lfc0', 'lfc1', 'lfc2', 'lfc3', 'lfc4', 'lfc5', 'lfc6'].forEach((n) => W.art(n, 300, { page: 2 }));
  W.art('stb', 0, { page: 3 }); W.art('hu0', 820, { page: 3 }); W.art('bellframe', 420, { page: 3 }); W.art('bt11', 140, { page: 3 });
  ['hu1', 'hu2', 'hu3', 'hu5'].forEach((n) => W.art(n, 360, { page: 3 }));
  ['kp0', 'kp1', 'kp2', 'kp3', 'kp4', 'kp5', 'kp6', 'kp7'].forEach((n) => W.art(n, 330, { page: 3 }));
  ['gt0', 'gt1', 'gt2', 'gt3', 'gt5', 'gt6', 'gt7', 'gt8', 'gt9'].forEach((n) => W.art(n, 240, { page: 3 }));
  ['yk0', 'yk1', 'yk2', 'yk3', 'yk4', 'yk5', 'yk6', 'yk7', 'yk8'].forEach((n) => W.art(n, 200, { page: 3 }));
  for (let i = 0; i < 30; i++) W.art('fl' + i, 110, { page: 3 });
  W.art('fl30', 0, { page: 3 }); W.art('fl31', 0, { page: 3 }); W.art('fl32', 110, { page: 3 }); W.art('fl33', 110, { page: 3 });
  ['bt0', 'bt1', 'bt3'].forEach((n) => W.art(n, 150, { page: 3 }));
  W.art('dk1', 220, { page: 3 });
  W.def('glowA3', 128, 128, (c, w, h) => PT.glow(c, w, h, '#ffa850'), 1, 3);
  W.def('steam3', 48, 48, (c, w, h) => PT.softDot(c, w, h, '#ffffff', 0.7), 1, 3);
  await W.breathe();
  // ---- page 4: the cloud sea, the peaks, the ridge
  // the long strips laid end to end: their cut ends feathered away, so one never shows a straight edge over the next
  const feather = (n, h, pg, k = 0.14, kb = 0, as) => { const img = W.imgs[n], ph = h || img.height, pw = Math.round(img.width * ph / img.height);
    W.def(as || n, pw, ph, (c, w, hh) => { c.drawImage(img, 0, 0, w, hh); c.globalCompositeOperation = 'destination-out'; for (const [x0, x1] of [[0, w * k], [w, w * (1 - k)]]) { const gr = c.createLinearGradient(x0, 0, x1, 0); gr.addColorStop(0, 'rgba(0,0,0,1)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = gr; c.fillRect(Math.min(x0, x1), 0, Math.abs(x1 - x0), hh); }
      if (kb > 0) { const gr = c.createLinearGradient(0, hh, 0, hh * (1 - kb)); gr.addColorStop(0, 'rgba(0,0,0,1)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = gr; c.fillRect(0, hh * (1 - kb), w, hh * kb); } }, 1, pg); };
  ['cs0', 'cs1', 'cs2'].forEach((n) => feather(n, 0, 4, 0.1, 0.3));
  // the far forest strips: soft at the sides and soft-footed (from the climbing cabin the camera looks down past their bottoms: a hard
  // straight cut showed right across the frame)
  ['far0', 'far1'].forEach((n) => feather(n, 0, undefined, 0.07, 0.4));
  ['rg0', 'rg1', 'rg2'].forEach((n) => feather(n, 200, 4, 0.16));
  // (soft-footed, for the path's edges; wide soft ends: narrow ones left straight light bands across the path)
  ['rg0', 'rg2'].forEach((n) => feather(n, 220, 4, 0.32, 0.45, n + 'b'));
  ['pk0', 'pk1', 'pk2', 'pk3'].forEach((n) => W.art(n, 600, { page: 4 }));
  const CTOPS = ['ct0', 'ct1', 'ct2', 'ct3', 'ct4', 'ct5', 'ct6', 'ct7'].map((n) => W.art(n, 300, { page: 4 }));
  // (the same billows with a long soft foot: where they lie on the sea below the ridge no flat bottom edge shows)
  const CTF = ['ct0', 'ct1', 'ct2', 'ct3', 'ct4', 'ct5', 'ct6', 'ct7'].map((n) => { feather(n, 300, 4, 0.1, 0.55, n + 'f'); return n + 'f'; });
  const SROCK = ['rs0', 'rs1', 'rs2', 'rs3', 'rs5', 'rs6', 'rs7', 'rs8', 'rs9'].map((n) => W.art(n, 240, { page: 4 })); W.art('rs4', 240, { page: 4 });
  await W.breathe();

  // ================================================================ the sky: the valley at dawn, then (in the white) the cloud sea at sunrise
  const bd = W.backdrop({ a: W.tex.back, b: W.tex.back2, aspect: W.man.back.back[0] / W.man.back.back[1], sun: [0.92, 0.78], zoom: 1.24, vo: -0.06, sky: [0.74, 0.98, 0.006, 0.01], haze: [0.3, 0.5, 0.08, 0] });
  // a strip of painting laid end to end along a base line
  const lay = (L, names, x0, x1, base, h, o = {}) => { const r = PT.rng(o.seed || 5); let x = x0; const out = [];
    while (x < x1) { const nm = names[(r() * names.length) | 0], hh = h * (0.9 + r() * 0.2), w = hh * asp(nm), cx = x + w * 0.5;
      let rot = 0, sk = 0; if (o.lean) { const e = w * 0.35, sl = (base(cx + e) - base(cx - e)) / (2 * e); rot = Math.atan(sl) * 0.92; sk = Math.abs(sl) * w * 0.22; }
      out.push(L.put(nm, cx, base(cx) - hh * (o.sink || 0) - sk, hh, { ay: 0, flip: r() < 0.5, root: o.root || 0, rot, bright: (o.bright || 1) * (0.94 + r() * 0.1), drift: o.drift || 0, fog: o.fog || 0 })); x += w * (o.step || 0.62) * (0.92 + r() * 0.12); }
    return out; };
  // ---- the valley, far (group A)
  { const [a0, b0] = W.span(-170); lay(inA(W.layer(-170, { fog: 0.35, cap: 30 })), ['far0'], a0, b0, () => -16, 24, { seed: 3, step: 0.7 }); }
  inA(W.mist(-150, -16, 2, { alpha: 0.3, scale: 0.01, speed: 0.004, glow: 0.2, tint: [0.86, 0.9, 1.0] }));
  { const [a0, b0] = W.span(-95); lay(inA(W.layer(-95, { fog: 0.22, cap: 30 })), ['far1'], a0, b0, () => -11, 15, { seed: 7, step: 0.7 }); }
  inA(W.mist(-85, -11, -2, { alpha: 0.28, scale: 0.02, speed: 0.006, glow: 0.2, tint: [0.88, 0.92, 1.0] }));
  // (owner v3.1 0:20: the far2 fir strip laid here read as a pale band pasted over the painted valley under the gondola: its soft foot
  // ghosted into the backdrop's forest, it slid against the painting, and its sunrise-lit end repeated as pink and orange firs. The
  // backdrop already paints this forest, so the strip is gone; the empty layer stays only as the draw-order mark for the far things)
  const FAR2L = inA(W.layer(-45, { fog: 0.12, cap: 1 }));
  // the cloud deck over the valley, seen from under it (thin wisps; the backdrop carries the rest)
  inA(W.mist(-60, 22, 34, { alpha: 0.32, scale: 0.012, speed: 0.004, glow: 0.3, tint: [0.92, 0.95, 1.0] }));
  // ---- the cloud sea (group B): far rows of painted cloud tops to the horizon, the peaks standing out of them
  const SEA = (z, h, fog, seed, base, names = ['cs0', 'cs1', 'cs2'], o = {}) => { const [a0, b0] = W.span(z, 40); return lay(inB(W.layer(z, { fog, cap: 80, page: 4 })), names, a0, b0, () => base, h, { seed, step: 0.58, drift: o.drift, bright: o.bright }); };
  SEA(-420, 22, 0.32, 21, CT - 16, ['cs0', 'cs1']);
  { const L = inB(W.layer(-300, { fog: 0.22, cap: 12, page: 4 })); for (const [n, x, h, fl] of [['pk0', 60, 52, false], ['pk2', 175, 36, true], ['pk3', 300, 42, false], ['pk1', -40, 58, true], ['pk2', 420, 34, false]]) L.put(n, x, CT - h * 0.42, h, { flip: fl, root: 0.25 }); }
  SEA(-260, 14, 0.24, 23, CT - 9, ['cs1', 'cs2'], { drift: 0 });
  { const L = inB(W.layer(-150, { fog: 0.14, cap: 12, page: 4 })); for (const [n, x, h, fl] of [['pk3', 95, 24, true], ['pk2', 205, 20, false], ['pk0', 268, 28, true]]) L.put(n, x, CT - h * 0.45, h, { flip: fl, root: 0.3 }); }
  SEA(-140, 10, 0.12, 25, CT - 6.5, ['cs1', 'cs2'], { drift: 0 });
  inB(W.mist(-130, CT - 3, CT + 4, { alpha: 0.35, scale: 0.015, speed: 0.006, glow: 0.8, tint: [1.05, 1.0, 0.95] }));
  // single billows drifting on the sea, nearer
  { const L = inB(W.layer(-70, { fog: 0.06, cap: 40, page: 4 })), r2 = PT.rng(41); for (let x = 60; x < LEN + 60; x += 9 + r2() * 12) { const n = CTOPS[(r2() * CTOPS.length) | 0], h = 4 + r2() * 4; L.put(n, x, CT - h * 0.5 + r2() * 1.5, h, { flip: r2() < 0.5, drift: 0, bright: 1.02 }); } }
  SEA(-60, 7, 0.05, 27, CT - 4.2, ['cs2', 'cs1'], { drift: 0 });
  W.toFront();

  // ================================================================ the mountainside under the cable (group A)
  const terr = (z, fn, o = {}) => W.ridge({ z, fn, top: v3(o.top || '#46606e'), bot: v3(o.bot || '#1e3040'), gradH: 6, fog: o.fog || 0, gtex: W.tex.slope, gtexS: o.gtexS || 0.12, gdark: 0.5, grain: 0.06, ns: 0.05, slopeK: 0.6, edge: 0.3, mist: o.mist || 0.15, mistH: 14, crestAO: 0.25 });
  const flank = (x) => TERR(x) + lerp(-9, 6, sstep(26, 72, x)) + 2.5 * sin(x * 0.05 + 1) * sstep(26, 72, x);
  inA(terr(-16, flank, { fog: 0.1, mist: 0.3 }));
  { const L = inA(W.layer(-15.6, { fog: 0.1, cap: 260 })); W.scatter(L, TREES, -60, 150, [1.2, 3.2], [3.2, 5.2], flank, { sink: 0.16, vary: 0.25, shadow: 0, o: { leaf: 0.3 } }); }
  inA(W.mist(-12, -2, 40, { alpha: 0.18, scale: 0.03, speed: 0.008, glow: 0.3, tint: [0.88, 0.92, 1.0], fn: TERR }));
  inA(terr(-3.2, TERR, { gtexS: 0.18 }));
  { const L = inA(W.layer(-2.9, { cap: 320 }));
    W.scatter(L, ROCKS, -40, 132, [3, 8], [0.5, 1.4], TERR, { sink: 0.25, vary: 0.2, shadow: 0.22, avoid: [[4, 24.5], ...PYL.map((x) => [x - 2.5, x + 2.5])] });
    W.scatter(L, TREES, -40, 128, [1.4, 3.6], [2.6, 4.8], TERR, { sink: 0.12, vary: 0.25, shadow: 0.2, avoid: [[4.5, 24.5], ...PYL.map((x) => [x - 2.2, x + 2.2])], o: { leaf: 0.3 } }); }
  // the cloud's underside starts to wrap the mountain as it climbs
  inA(W.mist(-4, 16, 30, { range: [44, 150], alpha: 0.36, scale: 0.035, speed: 0.012, glow: 0.2, tint: [1, 1, 1.02] }));

  // ================================================================ the valley station (group A)
  { const L = inA(W.layer(-2.4, { cap: 30 })), sh = 1072 / 125;
    L.put('sta', CAB0 - 0.14, -(1072 - 846) / 125, sh, { ax: 0.775, root: 0.02, bright: 0.96 });
    // (owner 34: the two past the platform's end stood on nothing; they stand on the mountainside's crest behind its near face now)
    for (const [n, x, h, fl] of [['tr1', 3.5, 4.6, false], ['tr0', 1.2, 5.6, true], ['tr5', 25.8, 5.0, false], ['tr3', 27.6, 3.8, true], ['tr6', -1.6, 3.2, false]]) { const y = x > 24 ? TERR(x) - 0.12 : -0.15; L.put(n, x, y, h, { flip: fl, leaf: 0.3, contact: 0.8, gy: y + 0.17, dz: x > 24 ? -0.55 : -0.3 }); }
    W.light(9.4, 1.5, -2.0, [1, 0.7, 0.4], 0.8, 4, 0.08); W.light(8.2, 3.7, -2.0, [1, 0.7, 0.4], 0.5, 3.4, 0.08);
    L.put('glowA', 9.35, 1.5, 1.8, { ax: 0.5, ay: 0.5, mode: 1, alpha: 0.32, phase: 2 }); L.put('glowA', 7.6, 3.85, 1.4, { ax: 0.5, ay: 0.5, mode: 1, alpha: 0.22, phase: 3 }); L.put('glowA', 12.1, 3.9, 1.3, { ax: 0.5, ay: 0.5, mode: 1, alpha: 0.24, phase: 4 }); }
  // chimney smoke
  const SMOKE = new Pool(W, -2.3, 26, 'fog0', 0); GA.push(SMOKE.L.s.mesh);

  // ================================================================ the top: the summit rocks rising out of the cloud, the station, the ridge (group B)
  inB(W.ridge({ z: -3.4, fn: (x) => lerp(TERR(x) - 1.6, ridgeY(x) - 0.3, sstep(137, 142, x)), x0: 100, x1: LEN + 40, top: v3('#9a8270'), bot: v3('#4a3e40'), gradH: 4, gtex: W.tex.ground, gtexS: 0.16, gdark: 0.5, grain: 0.06, ns: 0.05, slopeK: 0.8, edge: 0.3, crestAO: 0.2 }));
  // the ridge behind the path: rock and golden grass, rising and falling, snow in its hollows
  const back1 = (x) => ridgeY(x) + 2.4 + 0.7 * sin(x * 0.045 + 0.4);
  // (its west end stands behind the top station's shed; the strips' straight feet go under the ridge's own crest)
  { const L = inB(W.layer(-9.3, { cap: 80, page: 4, fog: 0.05 })); lay(L, ['rg0', 'rg1', 'rg2'], 141, LEN + 60, (x) => back1(x) - 1.3, 1.9, { seed: 51, step: 0.5, lean: true });
    inB(W.ridge({ z: -9, fn: (x) => back1(x) - 0.7, x0: 142, x1: LEN + 60, top: v3('#a88a6c'), bot: v3('#5a4844'), gradH: 5, gtex: W.tex.ground, gtexS: 0.12, gdark: 0.55, grain: 0.05, ns: 0.04, slopeK: 0.9, edge: 0.45, fog: 0.05 })); }
  // (owner 2026-11-28) the ridge's floor carried back to the slope's foot: the same flat ground as the path (it projects to the same plane), so
  // the rocks, the yaks, the herder and the hut's yard between the path and the slope stand on real ground at their own depth
  inB(W.groundRidge({ floorX: 1, z: -8.9, fn: ridgeY, x0: 146, x1: LEN + 30, step: 0.25, top: v3('#a8906e'), bot: v3('#5a4c44'), gradH: 2.4, gtex: W.tex.ground, ptex: W.tex.ground, gtexS: 0.38, gdark: 0.55, grain: 0.05, ns: 0.1, path: 0, crestAO: 0.25, edge: 0.05, slopeK: 0.5 }));
  { const L = inB(W.layer(-6, { cap: 60, page: 4 })), r2 = PT.rng(53); for (let x = 140; x < LEN + 20; x += 3 + r2() * 7) { if (abs(x - HUTX) < 11 || abs(x - YAKX) < 4) continue; const n = SROCK[(r2() * (SROCK.length - 1)) | 0], h = 0.7 + r2() * 1.1; L.put(n, x, ridgeY(x) - h * 0.06, h, { flip: r2() < 0.5, contact: 0.7, gy: ridgeY(x) + 0.02, root: 0.08 }); } }
  // the summit's crags, from the cloud tops up under the station (painted rocks, the near ones lit gold)
  { const L = inB(W.layer(-2.9, { cap: 30, page: 4 })), r2 = PT.rng(57);
    for (const [n, x, h, fl] of [['rs1', 117.5, 7.5, false], ['rs0', 122.5, 8.5, true], ['rs2', 126.8, 9.5, false], ['rs0', 131.2, 10.5, false], ['rs1', 135.6, 9.5, true], ['rs6', 129, 6.5, false], ['rs2', 140.5, 8, true], ['rs0', 144.5, 7, false]]) L.put(n, x, Math.min(TERR(x), TOPY - 1) - h * 0.62, h, { flip: fl, root: 0, bright: 0.98 + r2() * 0.06 }); }
  { const L = inB(W.layer(-3.05, { cap: 12, page: 4 })); for (const [n, x, h, fl] of [['rs0', 127.5, 7, true], ['rs1', 133, 8, false], ['rs2', 138.5, 8.5, true], ['rs0', 144, 7.5, false], ['rs1', 149.5, 7, true]]) L.put(n, x, CT - 4.5, h, { flip: fl, root: 0, bright: 0.92 }); }
  // the top station on its rocks: its shed holds the cabin at CAB1
  { const L = inB(W.layer(-1.9, { cap: 6, page: 3 })), sh = 1138 / 150; L.put('stb', CAB1 - 0.14, TOPY - (1138 - 719) / 150, sh, { ax: 0.2655, root: 0.02 }); W.light(146.4, TOPY + 1.4, -1.5, [1, 0.72, 0.42], 0.5, 3, 0.06); }

  // ---- the hut and its yard (group B)
  const hy = ridgeY(HUTX), HUTW = 5.6 * 1500 / 1298;   // the hut painting hu0 is 1500 x 1298, drawn 5.6 m tall from hy - 0.2
  // the top of the roof in hu0 at a point v down the painting (its outline, measured from the png's alpha): where a bird stands on it
  const roofTop = (v) => hy - 0.2 + 5.6 * (1 - v) - ROOFCAL;
  { const L = inB(W.layer(-3.0, { cap: 30, page: 3 }));
    L.put('hu0', HUTX, hy - 0.2, 5.6, { contact: 1.0, root: 0.03, gy: hy + 0.02 });
    L.put('hu3', HUTX + 4.3, ridgeY(HUTX + 4.3) - 0.08, 1.7, { contact: 0.8, root: 0.04 });
    L.put('glowA3', HUTX - 0.42, hy + 2.55, 1.6, { ax: 0.5, ay: 0.5, mode: 1, alpha: 0.28, phase: 1 });
    W.light(HUTX - 0.4, hy + 2.5, -2.6, [1, 0.72, 0.42], 0.7, 3.4, 0.1);
    L.put('hu5', HUTX + 7.4, ridgeY(HUTX + 7.4) - 0.06, 1.0, { contact: 0.9, root: 0.04 }); }
  const SMOKE2 = new Pool(W, -2.95, 22, 'steam3', 0, 3); GB.push(SMOKE2.L.s.mesh);
  // the bench by the door where the keeper sits
  { const L = inB(W.layer(-1.35, { cap: 4, page: 3 })); L.put('hu2', BENCHX, ridgeY(BENCHX) - 0.05, 0.98, { contact: 0.8, root: 0.04 }); }

  // ================================================================ the floors we walk on
  // past the platform's end, the mountainside under the cable, seen from above as the cabin climbs (drawn first: the platform's planks lie over its start)
  // (owner 2026-11-28: projected as a floor it stood in vertical streaks and slid uphill where the slope rose above the lens; with floorX the
  // floor is painted where the camera's ray meets the slope itself)
  // (owner r2: it reaches back to the mountainside's face at z -3.2, and lies on the same line, so slope and floor are one surface)
  inA(W.groundRidge({ floorX: 1, z: -3.12, fn: (x) => lerp(-0.12, TERR(x), sstep(23.6, 27.5, x)), x0: 23.4, x1: 116, step: 0.3, top: v3('#4c5a62'), bot: v3('#243038'), gradH: 2.4, gtex: W.tex.slope, ptex: W.tex.slope, gtexS: 0.3, gdark: 0.55, grain: 0.05, ns: 0.1, path: 0, crestAO: 0.15, edge: 0.08, slopeK: 0.4 }));
  // the valley: a grassy bank, then the station's planks (to the end of the platform)
  inA(W.groundRidge({ z: -1.6, fn: () => 0, x0: -40, x1: 24.6, step: 0.25, top: v3('#55606a'), bot: v3('#2a3038'), gradH: 2.4, gtex: W.tex.slope, gtex2: W.tex.planks, ptex: W.tex.slope, xBlend: [4.8, 6.6], gtexS: 0.4, gdark: 0.55, grain: 0.05, ns: 0.1, path: 0, crestAO: 0.15, edge: 0.05, slopeK: 0 }));
  // the top: the station's deck, then the stony path along the ridge
  const topFloor = inB(W.groundRidge({ floorX: 1, z: -1.6, fn: ridgeY, x0: 149.3, x1: LEN + 30, step: 0.25, top: v3('#b0987c'), bot: v3('#5a4c44'), gradH: 2.4, gtex: W.tex.ground, ptex: W.tex.ground, gtexS: 0.38, gdark: 0.55, grain: 0.05, ns: 0.1, path: 0.32, crestAO: 0.2, edge: 0.05, slopeK: 0.5 }));

  // the platforms' near edges: their plank tops at the walkers' feet
  const DK0L = inA(W.layer(0.55, { cap: 6 })); { const L = DK0L; L.put('dk0', 11.2, -1.18, 1.3, { ay: 0, root: 0 }); L.put('dk0', 20.0, -1.18, 1.3, { ay: 0, root: 0, flip: true }); }
  // where the platform ends: boulders and a spruce over the step down to the mountainside
  { const L = inA(W.layer(0.75, { cap: 6 })); L.put('rk7', 25.4, -1.25, 1.7, { root: 0.05, contact: 0.8, gy: -0.3 }); L.put('rk3', 24.3, -1.35, 1.25, { root: 0.05, flip: true }); L.put('tr6', 26.6, -1.0, 3.4, { leaf: 0.3, root: 0.04 }); }
  const DK1L = inB(W.layer(0.55, { cap: 6, page: 3 })); { const L = DK1L; L.put('dk1', 140.2, TOPY - 0.92, 1.12, { ay: 0, root: 0 }); L.put('dk1', 146.8, TOPY - 0.92, 1.12, { ay: 0, root: 0, flip: true }); }
  { const L = inB(W.layer(0.3, { cap: 8, page: 4 })); for (const [n, x, h, fl] of [['rs1', 134.4, 3.6, false]]) L.put(n, x, TOPY - h * 0.78, h, { flip: fl, root: 0 }); }
  // where the station's deck ends and the ridge path begins: a crag hides the floor's end
  { const L = inB(W.layer(-1.25, { cap: 4, page: 4 })); L.put('rs2', 149.4, TOPY + 0.3 - 5.4, 5.4, { root: 0 }); L.put('rs0', 151.6, TOPY + 0.1 - 3.2, 3.2, { root: 0, flip: true }); }
  // the path's far edge: golden grass and rock (soft-footed strips) between the path and the rocks behind
  { const L = inB(W.layer(-1.05, { cap: 60, page: 4 })); lay(L, ['rg0b', 'rg2b'], 149, LEN + 20, (x) => ridgeY(x) - 0.55, 1.15, { seed: 71, step: 0.55, lean: true, bright: 0.95 }); }
  // the ridge is a knife-edge: just under the walkers' line its near side drops away as a dark rock face, and below it the cloud
  // sea fills the lower view and rolls out to the far sea, a few crags standing out of it. The face and the clouds are carried along
  // the camera's ray each frame, so they keep their place under the walking line on screen at any zoom, framing or screen shape;
  // both are made before the actors, so nothing here covers the walkers; and every billow is kept under the lowest bit of path
  // near it, so nothing ever sits on the path or stands on a cloud
  const KN = { lip: [], sea: [] };
  { const L = inB(W.layer(2.2, { cap: 330, dynamic: true, page: 4 })), r2 = PT.rng(173); KN.SL = L;
    // (crags first, then the rows from the top down: each lower, nearer row covers the flat bottoms of the row above it)
    for (const x of [170, 197, 214, 236]) { const n = SROCK[(r2() * SROCK.length) | 0], h = 1.6 + r2() * 1.2; KN.sea.push({ x, d: 0.75, i: L.put(n, x, -99, h, { ay: 1, flip: r2() < 0.5, bright: 0.85 }) }); }
    for (let x = 139; x < LEN + 34; x += 1.1 + r2() * 1.1) { const n = CTF[(r2() * CTF.length) | 0], h = 1.2 + r2() * 1.0; KN.sea.push({ x, d: 0.42 + r2() * 0.3, i: L.put(n, x, -99, h, { ay: 1, flip: r2() < 0.5, bright: 1.05, drift: 0 }) }); }
    for (let x = 138; x < LEN + 34; x += 1.3 + r2() * 1.2) { const n = CTF[(r2() * CTF.length) | 0], h = 1.5 + r2() * 1.2; KN.sea.push({ x, d: 0.95 + r2() * 0.35, i: L.put(n, x, -99, h, { ay: 1, flip: r2() < 0.5, bright: 1.02, drift: 0 }) }); }
    for (let x = 138; x < LEN + 34; x += 1.8 + r2() * 1.4) { const n = r2() < 0.5 ? 'cs2' : 'cs1', h = 4.2 + r2() * 1.0; KN.sea.push({ x, d: 1.5 + r2() * 0.4, i: L.put(n, x, -99, h, { ay: 1, flip: r2() < 0.5, bright: 1.0, drift: 0 }) }); }
    for (let x = 138; x < LEN + 34; x += 2.0 + r2() * 1.4) { const n = r2() < 0.5 ? 'cs2' : 'cs1', h = 5.2 + r2() * 1.2; KN.sea.push({ x, d: 2.4 + r2() * 0.5, i: L.put(n, x, -99, h, { ay: 1, flip: r2() < 0.5, bright: 0.98, drift: 0 }) }); } }
  // (owner r2: rocks floating over the cloud line) the lip is only a few low boulders, far apart; each sits with its foot in a billow
  // of the front cloud row (made below for it), so none hangs over air; between them the cloud itself is the edge of the land
  { const L = inB(W.layer(0.7, { cap: 80, dynamic: true, page: 4 })), r2 = PT.rng(177); KN.LL = L;
    for (let x = 147; x < LEN + 24; x += 2.6 + r2() * 3.2) { const n = SROCK[(r2() * SROCK.length) | 0], h = 0.38 + r2() * 0.3; KN.lip.push({ x, h, d: 0.06 + r2() * 0.06, i: L.put(n, x, -99, h, { ay: 1, flip: r2() < 0.5, bright: 0.62 + r2() * 0.12 }) }); } }
  KN.LL.s.mesh.renderOrder = KN.SL.s.mesh.renderOrder + 0.01;
  // (owner 2026-11-28) the cloud is the front layer: a row of billows drawn over the lower half of the rock lip, so the land ends in
  // cloud instead of the cloud running under it; their tops stay well under the walking line
  KN.front = [];
  // (lead r14: not a fence of equal billows) three overlapping rows of soft-footed billows of mixed size: big ones lower down, smaller
  // ones nearer and higher, here and there rising over the rock lip (never to the walking line), with gaps; their feet melt into the sea
  { const L = inB(W.layer(1.3, { cap: 260, dynamic: true, page: 4 })), r2 = PT.rng(181); KN.FL = L;
    const row = (x0, step, hmin, hvar, dmin, dvar, skip, br) => { for (let x = x0; x < LEN + 30; x += step[0] + r2() * step[1]) { if (r2() < skip) continue; const n = CTF[(r2() * CTF.length) | 0], h = hmin + r2() * r2() * hvar; KN.front.push({ x, d: dmin + r2() * dvar, i: L.put(n, x, -99, h, { ay: 1, flip: r2() < 0.5, bright: br * (0.96 + r2() * 0.08), drift: 0 }) }); } };
    row(136.3, [1.6, 2.2], 1.8, 1.8, 0.75, 0.55, 0.12, 1.0);
    row(137.1, [1.0, 1.9], 1.0, 1.4, 0.42, 0.45, 0.2, 1.04);
    row(137.6, [1.3, 3.2], 0.55, 0.9, 0.12, 0.32, 0.35, 1.07);
    // a billow in front of every lip boulder, its top across the boulder's middle: the boulder's foot is always in cloud
    for (const r of KN.lip) { const n = CTF[(r2() * CTF.length) | 0], h = 0.8 + r2() * 0.5; KN.front.push({ x: r.x + (r2() - 0.5) * 0.25, d: r.d + r.h * (0.42 + r2() * 0.1), i: L.put(n, r.x, -99, h, { ay: 1, flip: r2() < 0.5, bright: 1.05, drift: 0 }) }); } }
  KN.FL.s.mesh.renderOrder = KN.LL.s.mesh.renderOrder + 0.01;
  // the lowest the path gets within a couple of metres (where it dips, the clouds stay under the dip)
  const pathLow = (x) => Math.min(ridgeY(x - 2), ridgeY(x - 1), ridgeY(x), ridgeY(x + 1), ridgeY(x + 2));
  W.ticks.push((S, dt, T) => {
    if (!(S.px > SWAPX) || !ST.carry) return;
    const cx = W.gfx.cam.position.x;
    for (const it of KN.sea) { if (Math.abs(it.x - cx) > 34) { KN.SL.s.move(it.i, it.x, -99); continue; } const q = ST.carry(it.x, pathLow(it.x) - it.d, 0, 2.2); KN.SL.s.move(it.i, q[0] + 0.18 * sin(T * 0.13 + it.x * 0.7), q[1] + 0.04 * sin(T * 0.21 + it.x)); }
    for (const it of KN.lip) { if (Math.abs(it.x - cx) > 34) { KN.LL.s.move(it.i, it.x, -99); continue; } const q = ST.carry(it.x, ridgeY(it.x) - it.d, 0, 0.7); KN.LL.s.move(it.i, q[0], q[1]); }
    for (const it of KN.front) { if (Math.abs(it.x - cx) > 34) { KN.FL.s.move(it.i, it.x, -99); continue; } const q = ST.carry(it.x, pathLow(it.x) - it.d, 0, 1.3); KN.FL.s.move(it.i, q[0] + 0.12 * sin(T * 0.15 + it.x), q[1] + 0.03 * sin(T * 0.23 + it.x)); }
  });
  // ================================================================ people and animals up top (group B)
  const KX = BENCHX + 0.6, KY = ridgeY(BENCHX + 0.6), KZ = -1.1, TEAX = KX - 0.8, TIEX = KX - 1.25, CUPS = [BENCHX + 0.12, ridgeY(BENCHX) + BSEAT + 0.02], KREST = [BENCHX + 0.14 + 0.02, ridgeY(BENCHX) + BSEAT + 0.223];   // (the kettle hangs from its handle: this is the handle when it stands on the seat)
  // goats on the slope above the path, yaks grazing behind
  const GL = inB(W.layer(-2.2, { cap: 30, dynamic: true, page: 3 }));
  const gsh = GL.put('shadow', GOATX + 2.2, 0, 0.12, { w: 1.3, ay: 0.5, mode: 3, alpha: 0.4 });
  const mom = new Fig(W, GL, ['gt1', 'gt0', 'gt2', 'gt3'], 1.25 / 1173, GOATX + 2.2, ridgeY(GOATX + 2.2) + 0.02, { flip: true, breath: 0.006 });
  const ksh = GL.put('shadow', GOATX, 0, 0.09, { w: 0.8, ay: 0.5, mode: 3, alpha: 0.4 });
  const kid = new Fig(W, GL, ['gt5', 'gt6', 'gt7', 'gt8', 'gt9'], 0.66 / 820, GOATX, ridgeY(GOATX) + 0.02, { flip: true, breath: 0.01 });
  const YL = inB(W.layer(-4.4, { cap: 20, dynamic: true, page: 3 }));
  const yak1 = new Fig(W, YL, ['yk1', 'yk0', 'yk2'], 1.55 / 1087, YAKX, ridgeY(YAKX) + 0.01, { breath: 0.005 });
  const yak2 = new Fig(W, YL, ['yk0', 'yk1'], 1.62 / 1087, YAKX + 4.6, ridgeY(YAKX + 4.6) + 0.01, { flip: true, breath: 0.005 });
  YL.put('shadow', YAKX, yak1.y + 0.02, 0.2, { w: 2.2, ay: 0.5, mode: 3, alpha: 0.55 }); YL.put('shadow', YAKX + 4.6, yak2.y + 0.02, 0.2, { w: 2.0, ay: 0.5, mode: 3, alpha: 0.55 });

  // ---- prayer flags: strings between poles and the hut's roof; each flag swings and flaps with the gusts running along the string
  const FLH = 0.46;
  const FLC = [[0, 10, 20, 25], [2, 12, 21, 26], [4, 14, 22, 27], [6, 16, 23, 28], [8, 18, 24, 29]];   // per colour: hanging A, hanging B, streaming, curling
  const FLAGL = inB(W.layer(-1.9, { cap: 260, dynamic: true, page: 3 }));
  const ropeF = F('fl30');
  const strings = [];
  const poleAt = (x, z, len = 3.3) => { const y = ridgeY(x); FLAGL.put('fl33', x, y - 0.25, len / asp('fl33'), { w: len, rot: PI / 2, ax: 0.02, ay: 0.5, dz: z - 0.005 }); FLAGL.put('shadow', x, y + 0.02, 0.1, { w: 0.6, ay: 0.5, mode: 3, alpha: 0.4, dz: z - 0.01 }); return [x, y + len - 0.35]; };
  const string = (a, b, n, sag, z, o = {}) => {
    const s = { a: a.slice(), b: b.slice(), b0: b.slice(), sag, z, n, flags: [], rope: [], loose: 0, ph: R() * 6, ...o };
    for (let k = 0; k < 16; k++) s.rope.push(FLAGL.put('fl30', 0, -99, 0.05, { ax: 0, ay: 0.5, dz: z + 0.01, root: 0 }));
    for (let k = 0; k < n; k++) { const c = FLC[(k + (o.c0 || 0)) % 5]; s.flags.push({ c, i: FLAGL.put('fl' + c[0], 0, -99, FLH, { ax: 0.5, ay: 0.97, dz: z, root: 0 }), sw: 0, sv: 0, fr: -1, k }); }
    strings.push(s); return s;
  };
  const roof = [HUTX + HUTW * (0.324 - 0.5), hy - 0.2 + 5.6 * (1 - 0.075)];   // round the chimney pipe, just under its cap (hu0: the cap at 0.324 across, 0.04 down)
  const pL = poleAt(HUTX - 11, -2.4), pM = poleAt(FLAGX - 7.5, -2.2), pA = poleAt(FLAGX - 7, -1.3), pR = poleAt(FLAGX, -1.3), pR2 = poleAt(FLAGX + 9.5, -2.0);
  string(pL, roof, 13, 0.7, -2.38);
  string(roof, pM, 13, 0.8, -2.2, { c0: 3 });
  string(pA, pR, 9, 0.4, -1.3, { c0: 2 });
  // the low string by the keeper's bench, that comes loose (she ties it back while the camper holds it)
  const pB1 = poleAt(BENCHX - 5.4, -1.45, KTIE + 0.35), pB2 = poleAt(KX - 0.22, -1.45, KTIE + 0.35);
  const loose = string(pB1, pB2, 7, 0.18, -1.45, { c0: 1 });
  // the keeper and her kettle and cup: made after the flag strings so she draws in front of the low string she ties
  const KP = inB(W.layer(-1.15, { cap: 20, dynamic: true, page: 3 }));
  // (the painted keeper: shown only if the 3D model cannot load)
  const keeper = new Fig(W, KP, ['kp0', 'kp4', 'kp1', 'kp2', 'kp3', 'kp5', 'kp6', 'kp7'], 1.52 / 1503, KX, KY + 0.02, { flip: true }); keeper.a = 0;
  KP.put('shadow', KX, KY + 0.02, 0.14, { w: 0.9, ay: 0.5, mode: 3, alpha: 0.45 });
  const kSp = inB(W.keep(new Sprites(null, 1, true, null))); W.add(kSp.mesh);
  kSp.add({ u0: 0, v0: 0, u1: 1, v1: 1, aspect: (KF[1] - KF[0]) / (KF[3] - KF[2]) }, KX, -99, KZ, KF[3] - KF[2], { alpha: 0, mode: 3 });
  const KPROP = inB(W.layer(KZ + 0.06, { cap: 4, dynamic: true, page: 3 }));
  const kPot = KPROP.put('bt1', 0, -99, 0.24, { ax: 0.6, ay: 0.93, alpha: 0 }), kCup = KPROP.put('bt0', 0, -99, 0.1, { ax: 0.5, ay: 0.2, alpha: 0 });
  let K;try{__nexoraSrc.regObj(function(){return K;},'K');}catch(e){}K={ gd: null, clip: 'idle', t: 0, x: KX, y: KY };
  loadKeeper(W).then((r) => { if (W.disposed) return; if (!r) { keeper.a = 1; return; } try { const Cls = keeperClass(r.C3); K.gd = new Cls(r.src); kSp.mat.uniforms.uTex.value = K.gd.tex; W.keep({ dispose: () => K.gd && K.gd.dispose() }); } catch (e) { keeper.a = 1; console.warn('clouds: keeper failed', e); } });
  W.dbgKeeper = K;   // (test hook)
  // a point painted at depth z, carried along the camera ray onto the riders' plane (z 0): the height there that lines up with it on screen
  const v0 = new THREE.Vector3(), v1 = new THREE.Vector3();
  const carry = (x, y, z, zTo = 0) => { const cam = W.gfx.cam; v0.set(x, y, z).project(cam); v1.set(v0.x, v0.y, 0.5).unproject(cam).sub(cam.position); const k = (zTo - cam.position.z) / v1.z; return [cam.position.x + v1.x * k, cam.position.y + v1.y * k]; };
  const seatOnPlane = (x, y, z) => carry(x, y, z)[1];
  ST.carry = carry;
  // (owner v3.2 0:29: the eagle over the cloud sea just disappeared) a bird comes on and goes off only while it is wholly out of the
  // picture: offScr says whether a sprite (half-size h) at x, y in the plane z is clear of the frame; gate flips a flyer's shown state
  // to what is wanted only at such a moment
  const offScr = (x, y, z, h) => { if (!W.gfx || !W.gfx.cam) return true; const a = W.gfx.project(x - h, y - h, z), b = W.gfx.project(x + h, y + h, z); return Math.max(a[0], b[0]) < -0.01 || Math.min(a[0], b[0]) > 1.01 || Math.max(a[1], b[1]) < -0.01 || Math.min(a[1], b[1]) > 1.01; };
  const gate = (st, want, off) => { if (want !== st.on && off) st.on = want; return st.on; };
  string([pR[0], pR[1] - 0.05], pR2, 12, 0.6, -2.0, { c0: 4 });
  // more along the station's rocks
  { const a = poleAt(150.5, -1.95), b = [CAB1 + 4.2, TOPY + 3.7]; string(b, a, 9, 0.35, -1.95, { c0: 1 }); }

  // ---- the bell on the knoll at the end of the ridge
  const BL = inB(W.layer(-1.7, { cap: 12, dynamic: true, page: 3 })), by0 = ridgeY(BELLX);
  BL.put('bellframe', BELLX, by0 - 0.12, 2.3, { contact: 0.9, root: 0.03, gy: by0 + 0.02 });
  // the bell hangs from the painted iron hook under the roof (its curl at 0.69 across, 0.35 down the bellframe painting)
  const bellH = 2.3 / 900, bellHook = [BELLX + (0.69 - 0.5) * 884 * bellH, by0 - 0.12 + (900 - 0.35 * 900) * bellH];
  const bellI = BL.put('bt11', bellHook[0], bellHook[1], 0.5, { ax: 0.5, ay: 0.93 });
  const bell = hung(W, BL, bellI, { k: 22, c: 0.55, wind: 0.015 });
  // a short pull rope from the bell's mouth, with a knot: the camper reaches out, takes its end and tugs (2.5D: his hand and the rope's
  // end are lined up on screen, carried along the camera ray between their depths)
  const bellRope = [0, 1, 2].map(() => BL.put('fl30', 0, -99, 0.065, { ax: 0, ay: 0.5, bright: 0.55 })), BRL = 0.34;
  const RW = inB(W.layer(-30, { cap: 1, dynamic: true, page: 3 })), rwI = RW.put('glowA3', BELLX + 4, -99, 4, { ax: 0.5, ay: 0.5, mode: 1, alpha: 0 });

  // ================================================================ the towers and the cables (always there)
  const TW = W.layer(-0.35, { cap: 12, page: 2 });
  PYL.forEach((x, i) => { const hh = [1400, 1160, 940][i] / 108; const foot = TERR(x) - 0.3;
    TW.put(PYN[i], x, foot, hh, { contact: 1.1, gy: TERR(x) + 0.02, root: 0.04 }); });
  const WHEEL = [CAB0 - 0.14 + (0.583 - 0.775) * 2000 / 125, -(1072 - 846) / 125 + (1 - 0.45) * 1072 / 125];   // the bullwheel's top, on the station painting
  const cablePts = (fl = cableFloor) => { const pts = []; for (let k = 0; k <= 6; k++) { const u = k / 6, x = lerp(WHEEL[0], 18.6, u); pts.push([x, lerp(WHEEL[1], GRIPH, sm(u))]); } for (let x = GRAB - 1.5; x < DETACH - 3.01; x += 1) pts.push([x, fl(x) + GRIPH]); for (let x = DETACH - 3; x <= DETACH + 0.01; x += 0.5) pts.push([x, fl(x) + GRIPH]); pts.push([CAB1 + 0.9, TOPY + GRIPH]); pts.push([CAB1 + 2.6, TOPY + GRIPH - 0.6]); return pts; };
  const CB = W.layer(-0.02, { cap: 300, page: 2 }), CBB = W.layer(-2.0, { cap: 300, page: 2, fog: 0.03 });
  const ropeLine = (L, pts, th, dy, br) => { for (let k = 0; k < pts.length - 1; k++) { const [x0, y0] = pts[k], [x1, y1] = pts[k + 1], len = Math.hypot(x1 - x0, y1 - y0); L.put('cb2', x0, y0 + dy, th, { w: len + 0.03, ax: 0, ay: 0.5, rot: Math.atan2(y1 - y0, x1 - x0), root: 0, bright: br }); } };
  // one rope per line, through the grips' wheels (a second rope above them read as a cable floating over the grip)
  ropeLine(CB, cablePts(), 0.08, 0, 0.95);
  ropeLine(CBB, cablePts(backFloor), 0.075, 0.0, 0.85);

  // ---- the family's cabin going down on the far line (group A): green, with a dad, a girl and her grandma at the windows
  const FAM = inA(W.layer(-2.05, { cap: 12, dynamic: true, page: 2, bright: 0.95 }));
  const famK = 1.72 / 1499, fam = {};
  for (const [n, dx] of [['pa4', -0.95], ['pa5', 0.1], ['pa6', 0.1], ['pa7', 1.0]]) { const m = W.man.meta[n]; fam[n] = FAM.put(n, 0, -99, m.oh * famK, { ax: m.foot, ay: 0, alpha: n === 'pa6' ? 0 : 1 }); fam[n + 'dx'] = dx; }
  const famCab = FAM.put('cv1', 0, -99, 1100 / 225, { ax: 454 / 845, ay: 1 - 60 / 1100 }), FAMFL = (1012 - 60) / 225;   // (its pivot and floor measured on its painting)
  const famW = { k5: 1, k6: 0 };

  // ================================================================ the fog behind the cabin
  const VB = new Veil(-2.6, false, 0.03); W.keep(VB); W.add(VB.mesh);
  // the sun flaring as the cabin clears the cloud (pinned to the sun, behind the cabin: it stays solid against the light)
  const FLARE = W.sunGlow(-60, 34, 0, 'glowW');
  // in the white: cloud masses standing about the cable, darker behind the cabin, lighter wisps in front (made below); fixed in the world, so as the
  // cabin climbs they slide down and back past it
  const FOGB = W.layer(-2.2, { cap: 30, page: 4, dynamic: true }), fogIds = [];
  { const r2 = PT.rng(131); for (let x = 93; x < 126; x += 2.2 + r2() * 2.6) { const n = CTOPS[(r2() * CTOPS.length) | 0], h = 3.5 + r2() * 3.5; fogIds.push([FOGB, FOGB.put(n, x, cableFloor(x) + GRIPH * 0.4 + (r2() - 0.4) * 7, h, { ax: 0.5, ay: 0.5, flip: r2() < 0.5, bright: 0.96 + r2() * 0.08, alpha: 0, drift: -0.08 }), 0.5]); } }
  // the top of the cloud, just behind the cabin: as the cabin climbs out, its surface drops past the windows and falls away below (group B)
  const NEARC = inB(W.layer(-1.6, { cap: 70, page: 4 })), nearIds = [];
  { const L = NEARC, r2 = PT.rng(77);
    nearIds.push(...lay(L, ['cs2', 'cs1'], 96, 150, () => CT - 4.6, 5.0, { seed: 61, step: 0.55, bright: 1.1, drift: 0 }));
    nearIds.push(...lay(L, ['cs2'], 92, 154, () => CT - 9.2, 6.0, { seed: 67, step: 0.5, bright: 1.02, drift: 0 }));
    for (let x = 104; x < 150; x += 3.2 + r2() * 3.5) { const n = CTOPS[(r2() * CTOPS.length) | 0], h = 2.2 + r2() * 2.4; nearIds.push(L.put(n, x, CT - h * 0.55 + r2() * 0.8, h, { flip: r2() < 0.5, drift: 0, bright: 1.1 })); } }

  // the near rope draws over the back fog veil, the cloud masses and the cloud top (it is in front of them all): in the white it stays,
  // fogged by the front veil, so the cabin always hangs from it
  CB.s.mesh.renderOrder = NEARC.s.mesh.renderOrder + 0.01;
  // the towers too draw over the back veil (under the cloud masses, fogged by the front veil): the third looms dark out of the white
  TW.s.mesh.renderOrder = VB.mesh.renderOrder + 0.005;
  // ================================================================ the cabin: its inside (behind the riders), then the riders, then its near side
  const CBK = W.layer(0, { cap: 4, dynamic: true, page: 2 });
  const cabBi = CBK.put('cabB', CAB0, 0, CABH, { ax: PIVU, ay: PIVV, root: 0 });
  W.actors();
  W.puffs(['fog0', 'fog1'], 30);
  const CFR = W.layer(0, { cap: 20, dynamic: true, page: 2 });
  const cabFi = CFR.put('cabF', CAB0, 0, CABH, { ax: PIVU, ay: PIVV, root: 0 });
  const doorH = 520 / PXM, dL = { i: CFR.put('doorL', 0, 0, doorH, { ax: 0.5, ay: 0.5 }), c: loc(396, 866) }, dR = { i: CFR.put('doorR', 0, 0, doorH, { ax: 0.5, ay: 0.5 }), c: loc(578, 866) };
  const glF = CFR.put('gF', 0, 0, CABH, { ax: PIVU, ay: PIVV, mode: 3, alpha: 1 }), glFm = CFR.put('gFm', 0, 0, CABH, { ax: PIVU, ay: PIVV, mode: 3, alpha: 0 });
  dL.g = CFR.put('gL', 0, 0, doorH, { ax: 0.5, ay: 0.5, mode: 3 }); dL.gm = CFR.put('gLm', 0, 0, doorH, { ax: 0.5, ay: 0.5, mode: 3, alpha: 0 });
  dR.g = CFR.put('gR', 0, 0, doorH, { ax: 0.5, ay: 0.5, mode: 3 }); dR.gm = CFR.put('gRm', 0, 0, doorH, { ax: 0.5, ay: 0.5, mode: 3, alpha: 0 });
  // breath on the glass: Moss's nose spot, the camper's heart, Moss's paw
  const fogM = CFR.put('bt6', 0, -99, 0.44, { ax: 0.5, ay: 0.5, mode: 3, alpha: 0 }), fogC = CFR.put('bt6', 0, -99, 0.56, { ax: 0.5, ay: 0.5, mode: 3, alpha: 0 });
  const heart = CFR.put('bt4', 0, -99, 0.56, { ax: 0.5, ay: 0.5, mode: 3, alpha: 0 }), paw = CFR.put('bt5', 0, -99, 0.44, { ax: 0.5, ay: 0.5, mode: 3, alpha: 0 });
  const gripI = CFR.put('cabG', 0, 0, 135 / PXM, { ax: 200 / 380, ay: 1 - 67 / 135 });
  const CFRorder = CFR.s.mesh.renderOrder, CFRbehind = CBK.s.mesh.renderOrder + 0.5;
  // (owner v3.3: getting off, they seemed to walk on the cabin) the platforms' near plank edges stand in front of the cabin (z 0.55), but
  // were drawn under it, so the cabin's lower body hung over the deck and the walkers' feet seemed to tread on it. They are drawn just
  // over the cabin's near shell now, wherever the shell is: over the cabin always, under the walkers once they are out in front of it
  const deckOver = () => { const o = CFR.s.mesh.renderOrder + 0.01; DK0L.s.mesh.renderOrder = o; DK1L.s.mesh.renderOrder = o; };
  let shellBehind;try{__nexoraSrc.reg('ammo',function(){return shellBehind;},function(v){shellBehind=/*nexora*/v;},'shellBehind');}catch(e){}shellBehind=(b) => { CFR.s.mesh.renderOrder = b ? CFRbehind : CFRorder; deckOver(); };
  shellBehind(true);

  // ================================================================ near things: the platforms' edges, the operator, cloud tops in front, spruces
  const BEHIND = [], behind = (L) => { BEHIND.push(L.s.mesh); return L; };
  const OPL = behind(inA(W.layer(-0.75, { cap: 8, dynamic: true })));
  const op = new Fig(W, OPL, ['pa3', 'pa0', 'pa1'], 1.78 / 1470, 15.5, 0.02, { breath: 0.007 });
  OPL.put('shadow', 15.5, 0.03, 0.12, { w: 0.9, ay: 0.5, mode: 3, alpha: 0.4 });
  const STEAM = new Pool(W, -0.7, 16, 'fog1', 0);  GA.push(STEAM.L.s.mesh); BEHIND.push(STEAM.L.s.mesh);
  // ================================================================ life (the critic's enrich ideas): every piece painted, grounded,
  // off the walking line and clear of the focal points
  const kOf = (n, h) => h / ((W.man.meta[n] && W.man.meta[n].oh) || W.man.sprites[n][1]);
  const LF = {};
  // the valley station: a luggage cart with milk churns by the platform steps, a churn, a few fence posts and ferns on the near lip,
  // and a grey cat on the steps who turns to watch Moss go by (group A)
  { const L = behind(inA(W.layer(-0.6, { cap: 10 }))); L.put('lfa0', 13.2, 0.0, 1.0, { contact: 0.8, gy: 0.02 }); L.put('lfa1', 14.25, 0.0, 0.62, { contact: 0.8, gy: 0.02 }); }
  { const L = inA(W.layer(0.7, { cap: 10 })); L.put('lfa2', 1.6, -0.06, 1.05, { contact: 0.6, gy: 0.0 }); L.put('lfa3', 4.6, -0.08, 0.7, { leaf: 0.4 }); L.put('lfa3', 3.4, -0.08, 0.6, { leaf: 0.4, flip: true }); }
  { const L = behind(inA(W.layer(-0.85, { cap: 4, dynamic: true }))); LF.cat = new Fig(W, L, ['lfa4', 'lfa5'], kOf('lfa4', 0.42), 12.0, 0.02, { breath: 0.01 }); L.put('shadow', 12.0, 0.03, 0.05, { w: 0.4, ay: 0.5, mode: 3, alpha: 0.4 }); }
  // cows with bells grazing the meadow under the second tower (group A), leaning into the slope, the downhill hooves sunk a little
  { const L = behind(inA(W.layer(-1.45, { cap: 6, dynamic: true }))); LF.cows = [[73.2, 'lfa6', false], [76.8, 'lfa7', true]].map(([x, n, fl]) => { const y = TERR(x); L.put('shadow', x, y + 0.02, 0.14, { w: 1.4, ay: 0.5, mode: 3, alpha: 0.62 }); return { x, n, m: n === 'lfa6' ? 'lfa7' : 'lfa6', f: new Fig(W, L, [n, n === 'lfa6' ? 'lfa7' : 'lfa6'], kOf(n, 1.35), x, y - 0.06, { flip: fl, breath: 0.006, tilt: 0.4 * Math.atan((TERR(x + 0.5) - TERR(x - 0.5))) }), t: R() * 9 }; }); }
  // a little flock crossing under the cabin in the valley, and two choughs flitting past the windows in the white (group A)
  const FLK = behind(inA(W.layer(-6, { cap: 8, dynamic: true, page: 3, fog: 0.15 }))), flock = [0, 1, 2, 3, 4].map((k) => ({ i: FLK.put('yk5', 0, -99, 0.3, { ax: 0.5, ay: 0.5, flip: true }), dx: k * 0.7 + (k % 2) * 0.2, dy: (k % 3) * 0.35, ph: k * 1.3 }));
  const MST = inA(W.layer(1.2, { cap: 2, dynamic: true, page: 3 })), mistBirds = [0, 1].map((k) => ({ i: MST.put('yk5', 0, -99, 0.36, { ax: 0.5, ay: 0.5 }), ph: k * 0.6 }));
  // the top station: an attendant who opens up, waves the riders out; supplies for the hut waiting on the deck (group B)
  { const L = behind(inB(W.layer(-0.45, { cap: 6, dynamic: true, page: 2 }))); LF.att = new Fig(W, L, ['lfb4', 'lfb5', 'lfb6'], kOf('lfb4', 1.62), CAB1 + 2.55, TOPY + 0.02, { flip: true, breath: 0.008 }); L.put('shadow', CAB1 + 2.55, TOPY + 0.03, 0.1, { w: 0.6, ay: 0.5, mode: 3, alpha: 0.4 }); }
  { const L = behind(inB(W.layer(-0.8, { cap: 3, page: 2 }))); L.put('lfc0', CAB1 + 3.6, TOPY + 0.0, 0.7, { contact: 0.8, gy: TOPY + 0.02 }); }
  // a herder with two loaded yaks coming the other way along the back of the ridge (group B)
  const HRD = behind(inB(W.layer(-3.2, { cap: 12, dynamic: true, page: 2 })));
  LF.hrd = { x: 216, on: false, done: false, nod: 0, man: new Fig(W, HRD, ['lfb0', 'lfb1', 'lfb2'], kOf('lfb0', 1.8), 216, -99, { flip: true, breath: 0.004 }),
    // (owner r2: they walk, not slide) a six-frame painted walk cycle, the frame stepped by the distance walked, with a slight bob
    yaks: [0, 1].map((k) => { const h = k ? 1.42 : 1.6, i = HRD.put('ykw0', 0, -99, h, { ax: 0.5, ay: 0, flip: true, bright: k ? 0.86 : 1 }); return { i, h, k, a: 1, d: k * 0.37, move(x, y) { this.x = x; this.y = y; } }; }), sh: [0, 1, 2].map(() => HRD.put('shadow', 0, -99, 0.1, { w: 1, ay: 0.5, mode: 3, alpha: 0.35 })) };
  // (the ground at z -3.2: between the path's edge, z -1.6, and the back slope's foot, z -9)
  const hrdY = (x) => ridgeY(x) + 0.01;
  // the hut yard: sacks and a prayer wheel at the porch, a washing line with a red blanket and socks between the hut and the woodpile,
  // a ginger cat asleep on the steps who wakes and washes when Moss comes by (group B)
  { const L = behind(inB(W.layer(-2.85, { cap: 10, page: 2 }))), hyy = ridgeY(HUTX);
    L.put('lfc0', HUTX + 2.7, ridgeY(HUTX + 2.7) - 0.04, 0.72, { contact: 0.7, gy: ridgeY(HUTX + 2.7) + 0.02 });
    L.put('lfc1', HUTX + 3.55, ridgeY(HUTX + 3.55) - 0.04, 0.95, { contact: 0.6, gy: ridgeY(HUTX + 3.55) + 0.02 });
    const lw = 1.25, lx = HUTX + 5.2, ly = ridgeY(lx); L.put('lfc2', lx, ly + 1.62 - 1.0 * 0.92, 1.0 * 1.0, { ay: 0, w: lw });
    // (its two poles: the flag-pole painting lives on page 3)
    const LP = behind(inB(W.layer(-2.86, { cap: 4, page: 3 })));
    for (const px of [lx - lw * 0.5, lx + lw * 0.5]) { LP.put('fl33', px, ridgeY(px) - 0.15, 1.85 / asp('fl33'), { w: 1.85, rot: PI / 2, ax: 0.02, ay: 0.5 }); LP.put('shadow', px, ridgeY(px) + 0.02, 0.06, { w: 0.3, ay: 0.5, mode: 3, alpha: 0.4 }); } }
  { const L = behind(inB(W.layer(-2.9, { cap: 3, dynamic: true, page: 2 }))); LF.hcat = new Fig(W, L, ['lfc5', 'lfc6'], kOf('lfc5', 0.3), HUTX + 1.95, ridgeY(HUTX) + 0.32, { breath: 0.012 }); }
  // the bell knoll: a cairn wound with white scarves, and a scarf tied to the bell frame's post, streaming in the wind (group B)
  { const L = behind(inB(W.layer(-1.95, { cap: 3, page: 2 }))); L.put('lfc3', BELLX - 2.3, ridgeY(BELLX - 2.3) - 0.05, 0.95, { contact: 0.8, gy: ridgeY(BELLX - 2.3) + 0.02 }); }
  const SCF = behind(inB(W.layer(-1.72, { cap: 1, dynamic: true, page: 2 }))), scarf = SCF.put('lfc4', BELLX + 0.76, ridgeY(BELLX) - 0.12 + 0.66 * 2.3, 0.42, { ax: 0.06, ay: 0.86 });   // (on the right post, streaming away from the ringer)
  // over the cloud sea: the cabin's soft shadow sliding on the cloud tops below it, and two choughs wheeling far out (group B)
  const CSH = behind(inB(W.layer(-1.58, { cap: 1, dynamic: true, page: 4 }))), cabSh = CSH.put('shadow', 0, -99, 0.7, { w: 3.6, ay: 0.5, mode: 3, alpha: 0 });
  const SEAB = behind(inB(W.layer(-20, { cap: 2, dynamic: true, page: 3, fog: 0.08 }))), seaBirds = [0, 1].map((k) => ({ i: SEAB.put('yk5', 0, -99, 0.42, { ax: 0.5, ay: 0.5 }), ph: k * PI }));
  // round 2 (critA2 enrich): a traveller waiting on the valley platform with her suitcase, checking her watch (group A)
  { const L = behind(inA(W.layer(-0.78, { cap: 3, dynamic: true }))); LF.trav = new Fig(W, L, ['lfd0', 'lfd1'], kOf('lfd0', 1.62), 10.4, 0.02, { breath: 0.008 }); L.put('shadow', 10.4, 0.03, 0.1, { w: 0.6, ay: 0.5, mode: 3, alpha: 0.45 }); }
  // a paraglider drifting over the valley, and a V of geese crossing it (group A)
  const PG = inA(W.layer(-38, { cap: 4, dynamic: true, fog: 0.12 })), pgW = PG.put('lfd4', 0, -99, 1.1, { ax: 0.5, ay: 0.5 }), pgP = PG.put('lfd5', 0, -99, 0.8, { ax: 0.5, ay: 1 });
  const PGL = inA(W.layer(-38.01, { cap: 2, dynamic: true, page: 3, fog: 0.12 })), pgLines = [0, 1].map(() => PGL.put('fl30', 0, -99, 0.02, { ax: 0, ay: 0.5, alpha: 0.7 }));
  const GSE = inA(W.layer(-26, { cap: 5, dynamic: true, fog: 0.1 })), geese = [0, 1, 2, 3, 4].map((k) => ({ i: GSE.put('lfd6', 0, -99, 0.55, { ax: 0.5, ay: 0.5 }), dx: Math.abs(k - 2) * 1.1, dy: -Math.abs(k - 2) * 0.55, ph: k * 0.7 }));
  // a far cable line across the valley with its own tiny cabin creeping up (group A)
  const FAR = inA(W.layer(-75, { cap: 70, dynamic: true, page: 2, fog: 0.25 })), farA = [-20, -4], farB = [170, 40];
  { const n = 30; for (let k = 0; k < n; k++) { const u0 = k / n, u1 = (k + 1) / n, y = (u) => lerp(farA[1], farB[1], u) - 4 * u * (1 - u) * 3, x0 = lerp(farA[0], farB[0], u0), x1 = lerp(farA[0], farB[0], u1); FAR.put('cb2', x0, y(u0), 0.12, { w: Math.hypot(x1 - x0, y(u1) - y(u0)) + 0.05, ax: 0, ay: 0.5, rot: Math.atan2(y(u1) - y(u0), x1 - x0), bright: 0.8 }); } }
  const farCab = FAR.put('cv1', 0, -99, 2.6, { ax: 454 / 845, ay: 0.95, bright: 0.85 });
  // trekkers coming the other way on the long ridge: they stop, he waves, she raises her thermos, and they walk on (group B)
  const TRK = behind(inB(W.layer(-0.7, { cap: 6, dynamic: true, page: 2 })));
  LF.trk = { x: 236, on: false, done: false, hi: 0, a: new Fig(W, TRK, ['lfe1', 'lfe0'], kOf('lfe0', 1.68), 236, -99, { flip: true, breath: 0.005 }), b: new Fig(W, TRK, ['lfe3', 'lfe2'], kOf('lfe2', 1.6), 237.2, -99, { flip: true, breath: 0.005 }), sh: [0, 1].map(() => TRK.put('shadow', 0, -99, 0.1, { w: 0.6, ay: 0.5, mode: 3, alpha: 0.45 })) };
  // a couple waiting on the top station's deck for the cabin down; she points out the cabin coming up (group B)
  { const L = behind(inB(W.layer(-0.75, { cap: 7, dynamic: true, page: 2 }))); LF.cpl = { m: new Fig(W, L, ['lfe4'], kOf('lfe4', 1.72), CAB1 + 4.7, TOPY + 0.02, { flip: true, breath: 0.006 }), w: new Fig(W, L, ['lfe6', 'lfe5'], kOf('lfe6', 1.62), CAB1 + 5.35, TOPY + 0.02, { flip: true, breath: 0.006 }) };
    L.put('shadow', CAB1 + 4.7, TOPY + 0.03, 0.1, { w: 0.6, ay: 0.5, mode: 3, alpha: 0.45 }); L.put('shadow', CAB1 + 5.35, TOPY + 0.03, 0.1, { w: 0.6, ay: 0.5, mode: 3, alpha: 0.45 }); }
  W.ticks.push((S, dt, T) => {
    const above = S.px > SWAPX;
    if (!above) {
      LF.trav.set(frac(T / 7) < 0.25 ? 'lfd1' : 'lfd0');
      // the paraglider: a slow drift across the valley, sinking gently
      const pu = frac(T / 140), px0 = -10 + pu * 160, py0 = 30 - pu * 8 + 0.6 * sin(T * 0.4), on = S.px > 20 && S.px < 108;
      PG.s.move(pgW, px0, py0 + 1.8); PG.s.rot(pgW, 0.06 * sin(T * 0.5)); PG.s.move(pgP, px0 + 0.1, py0); PG.s.look(pgW, on ? 1 : 0); PG.s.look(pgP, on ? 1 : 0);
      [-0.95, 0.95].forEach((d, k) => { const ax = px0 + d, ay = py0 + 1.65, bx = px0 + 0.1, by = py0 - 0.15; PGL.s.move(pgLines[k], ax, ay); PGL.s.rot(pgLines[k], Math.atan2(by - ay, bx - ax)); PGL.s.size(pgLines[k], Math.hypot(bx - ax, by - ay), 0.02); PGL.s.look(pgLines[k], on ? 0.7 : 0); });
      // the geese: a V crossing right to left every so often
      // (owner v3.2: no bird blinks out in frame) the V flies on until it is out of the picture before it goes round again, and it is
      // put on or taken off only out of the picture
      const GS = H.gs || (H.gs = { u: frac(T / 55), on: false }); GS.u += dt / 55;
      const gAt = () => [130 - GS.u * 150, 24 + 3 * sin(Math.min(GS.u, 1) * 3)], gOff = () => { const [x, y] = gAt(); return geese.every((g) => offScr(x + g.dx, y + g.dy, -26, 0.6)); };
      if (GS.u >= 1 && gOff()) { GS.u -= 1; if (!gOff()) GS.on = false; }
      const [gx, gy] = gAt(), gon = gate(GS, S.px > 26 && S.px < 108, gOff());
      for (const g of geese) { GSE.s.move(g.i, gx + g.dx, gy + g.dy + 0.12 * sin(T * 3 + g.ph)); GSE.s.frame(g.i, F(frac(T * 1.6 + g.ph) < 0.5 ? 'lfd6' : 'lfd7'), true); GSE.s.look(g.i, gon ? 1 : 0); }
      // the far cabin creeps up its line
      const fu = frac(T / 180); FAR.s.move(farCab, lerp(farA[0], farB[0], fu), lerp(farA[1], farB[1], fu) - 12 * fu * (1 - fu) - 0.1);
      return;
    }
    // the couple: she points at the cabin as it comes in, then waits with her hands folded
    LF.cpl.w.set(ST.ph === 3 && S.px > 128 ? 'lfe5' : 'lfe6');
    // the trekkers
    const tk = LF.trk;
    if (!tk.on && S.px > 206) tk.on = true;
    if (tk.on && !tk.done) {
      // (owner 2026-11-28) the player is asked to wave as they come into view; the camper waves, and they stop and wave back
      if (tk.waveT !== undefined && tk.waveT >= 0) { tk.waveT += dt; if (tk.waveT < 2.2) { W.camIn = { wave: true }; S.busy = 0.2; S.facing = 1; } else if (tk.waveT < 2.4) W.camIn = null; if (tk.waveT > 0.7 && tk.hi === 0) { tk.hi = 3.4; sfx('cl_hello', { g: 0.35, rate: 1.1 }); } if (tk.waveT > 2.4) tk.waveT = -1; }
      const d = tk.x - S.px; if (d < 2.6 && tk.hi === 0) { tk.hi = 3.2; notice(S, tk.x, 3, 1.5); }
      if (tk.hi > 0) tk.hi = Math.max(-1, tk.hi - dt);
      const walking = !(tk.hi > 0); if (walking) tk.x -= 0.95 * dt;
      const yA = ridgeY(tk.x) + 0.0, yB = ridgeY(tk.x + 1.2);
      tk.a.set(walking ? 'lfe1' : 'lfe0'); tk.b.set(walking ? 'lfe3' : 'lfe2');
      tk.a.move(tk.x, yA + (walking ? 0.015 * Math.abs(sin(T * 4.5)) : 0)); tk.b.move(tk.x + 1.2, yB + (walking ? 0.015 * Math.abs(sin(T * 4.5 + 1)) : 0));
      TRK.s.move(tk.sh[0], tk.x, yA + 0.02); TRK.s.move(tk.sh[1], tk.x + 1.2, yB + 0.02);
      if (tk.x < 176) { tk.done = true; tk.a.a = 0; tk.b.a = 0; tk.sh.forEach((i) => TRK.s.look(i, 0)); }
    }
  });
  W.interact({ x: () => LF.trk.x - 4.5, r: 3.2, hint: 'wave', when: () => ST.ph === 5 && LF.trk.on && !LF.trk.done && LF.trk.hi === 0 && LF.trk.waveT === undefined && LF.trk.x - (ST.S ? ST.S.px : 0) > 3.2, onAct: (S) => { LF.trk.waveT = 0; notice(S, LF.trk.x, 3, 1.5); } });
  W.dbgLife = LF;   // (test hook)
  // draw order (layers draw in the order they are made): the far valley things made down here go back among the far valley layers
  // (the far line just before the far forest strip, the paraglider and the geese just after it, under the mountainside and everything
  // near); and every figure and prop standing behind the walkers' line goes in before the walkers and their shadows
  { const f2 = FAR2L.s.mesh.renderOrder; FAR.s.mesh.renderOrder = f2 - 0.5; PG.s.mesh.renderOrder = f2 + 0.1; PGL.s.mesh.renderOrder = f2 + 0.11; GSE.s.mesh.renderOrder = f2 + 0.2;
    const base = Math.min(W.shadows.s.mesh.renderOrder, W.camperS.mesh.renderOrder, W.dogBack.mesh.renderOrder, W.dogFront.mesh.renderOrder);
    BEHIND.forEach((m, k) => { m.renderOrder = base - 0.9 + k * 0.001; }); }
  W.ticks.push((S, dt, T) => {
    const dg = S.dog, above = S.px > SWAPX;
    if (!above) {
      // the station cat watches Moss go by
      LF.cat.set(dg && dg.x > 12.3 && dg.x < 15.5 ? 'lfa5' : 'lfa4');
      for (const c of LF.cows) { c.t += dt; c.f.set(frac(c.t / 9) < 0.7 ? c.n : c.m); }
      // the flock: crosses right to left under the cabin while it rides the lower valley
      // (owner v3.2) like the geese: on round again, shown or taken off, only out of the picture
      const FLs = H.fl || (H.fl = { u: frac(T / 40), on: false }); FLs.u += dt / 40;
      const fy0 = cableFloor(Math.max(GRAB, Math.min(DETACH, S.px))) - 6.5, fOff = () => flock.every((b) => offScr(78 - FLs.u * 96 + b.dx, fy0 + b.dy, -6, 0.4));
      if (FLs.u >= 1 && fOff()) { FLs.u -= 1; if (!fOff()) FLs.on = false; }
      const fx0 = 78 - FLs.u * 96, fc = gate(FLs, ST.ph === 3 && S.px > 34 && S.px < 70, fOff());
      for (const b of flock) { const x = fx0 + b.dx, y = fy0 + b.dy + 0.15 * sin(T * 3 + b.ph); FLK.s.move(b.i, x, y); FLK.s.frame(b.i, F(frac(T * 4 + b.ph) < 0.5 ? 'yk5' : 'yk4'), true); FLK.s.look(b.i, fc ? 1 : 0); }
      // in the white: two choughs flit past the windows, right to left
      // (owner v3.2) they come in from beyond the frame and fly on out of it; shown and taken off only out of the picture
      const mu = (S.px - 104) / 3.2, MB = H.mb || (H.mb = { on: false });
      const mAt = (b) => { const u = mu - b.ph * 0.15; return [S.px + 6 - 12 * u, cableFloor(S.px) + 1.6 + 0.5 * sin(u * 7 + b.ph) - b.ph * 0.6]; };
      const mon = gate(MB, ST.ph === 3 && mu > -2.5 && mu < 2.2, mistBirds.every((b) => { const p = mAt(b); return offScr(p[0], p[1], 1.2, 0.4); }));
      for (const b of mistBirds) { const p = mAt(b); MST.s.move(b.i, p[0], p[1]); MST.s.frame(b.i, F(frac(T * 5 + b.ph) < 0.5 ? 'yk5' : 'yk4'), true); MST.s.look(b.i, mon ? 0.9 : 0); }
      return;
    }
    // the cabin's shadow on the cloud tops, and the choughs far out over the sea
    const sh = ST.ph === 3 && S.px > 118 ? sstep(118, 124, S.px) * (1 - sstep(132, 136, S.px)) : 0;
    CSH.s.move(cabSh, S.px - 2.2, CT - 0.4); CSH.s.look(cabSh, 0.22 * sh);
    for (const b of seaBirds) { const a = T * 0.35 + b.ph; SEAB.s.move(b.i, S.px + 9 + 7 * Math.cos(a), TOPY + 13 + 1.5 * sin(a)); SEAB.s.frame(b.i, F(frac(T * 3 + b.ph) < 0.5 ? 'yk5' : 'yk7'), sin(a) > 0); SEAB.s.look(b.i, ST.ph >= 3 ? 1 : 0); }
    // the attendant: pulls at the doors as they open, waves the riders out, then stands by
    const att = LF.att; if (ST.ph === 4) att.set(H.at > 0.1 && H.at < 1.3 ? 'lfb5' : H.swapOut ? 'lfb6' : 'lfb4'); else if (ST.ph === 5) att.set(S.px < CAB1 + 6 && H.out ? 'lfb6' : 'lfb4'); else att.set('lfb4');
    // the herder and his yaks: they set off toward us as we come along the ridge; he nods as he passes; they walk on out of sight
    const hd = LF.hrd;
    if (!hd.on && S.px > 183) hd.on = true;
    if (hd.on && !hd.done) {
      const near = abs(hd.x - S.px) < 2.2; if (near && hd.nod === 0) { hd.nod = 1.6; notice(S, hd.x, 2.4, 1.2); sfx('cl_yak', { g: 0.3 }); }
      if (hd.nod > 0) hd.nod = Math.max(-1, hd.nod - dt);
      const walking = !(hd.nod > 0); if (walking) hd.x -= 0.85 * dt;
      hd.man.set(!walking ? 'lfb2' : frac(T * 1.3) < 0.5 ? 'lfb0' : 'lfb1'); hd.man.move(hd.x, hrdY(hd.x));
      hd.yaks.forEach((y, k) => { const yx = hd.x + 2.2 + k * 2.6;
        // one stride (six frames) per 1.5 m walked; a standing yak keeps the frame with all four hooves down
        const st = frac((216 - hd.x) / 1.5 + y.d), fi = walking ? Math.floor(st * 6) % 6 : 0, bob = walking ? 0.03 * Math.abs(sin(st * 2 * PI)) : 0, fn = 'ykw' + fi;
        if (y.fi !== fi) { y.fi = fi; HRD.s.frame(y.i, F(fn), true); HRD.s.size(y.i, y.h * asp(fn), y.h); }
        HRD.s.move(y.i, yx, hrdY(yx) - 0.04 + bob); HRD.s.look(y.i, y.a); });
      [hd.x, hd.x + 2.2, hd.x + 4.8].forEach((x, k) => HRD.s.move(hd.sh[k], x, hrdY(x) + 0.02));
      if (hd.x < 150) { hd.done = true; hd.man.a = 0; hd.yaks.forEach((y) => { y.a = 0; HRD.s.look(y.i, 0); }); hd.sh.forEach((i) => HRD.s.look(i, 0)); }
    }
    // the hut cat wakes and washes when Moss comes by; the bell frame's scarf streams in the wind
    LF.hcat.set(dg && abs(dg.x - (HUTX + 1.95)) < 3 ? 'lfc6' : 'lfc5');
    SCF.s.rot(scarf, -0.15 + 0.12 * sin(T * 2.3) + 0.06 * sin(T * 5.1));
  });
  // the ridge path's near side: stones in the grass, and its grassy rocky lip
  { const L = inB(W.layer(0.9, { cap: 80, page: 4 })), r2 = PT.rng(97), small = ['rs3', 'rs7', 'rs8', 'rs5'];
    for (let x = 151; x < LEN + 16; x += 2.2 + r2() * 4.5) { const n = small[(r2() * small.length) | 0], h = 0.22 + r2() * 0.3, z = r2() * 1.4; L.put(n, x, ridgeY(x) - h * 0.25, h, { dz: z, flip: r2() < 0.5, contact: 0.7, root: 0.1, bright: 0.95 }); } }
  // spruce tops passing close under the cabin as it leaves the valley (group A)
  { const L = inA(W.layer(4.5, { cap: 30 })), r2 = PT.rng(91); for (let x = 31; x < 118; x += 5 + r2() * 7) { const TS = TREES.filter((q) => q !== 'tr2'), n = TS[(r2() * TS.length) | 0], h = 8 + r2() * 3; L.put(n, x, Math.min(TERR(x) - 6.2, cableFloor(x) - 11.8), h, { flip: r2() < 0.5, leaf: 0.35, bright: 0.8, root: 0.35 }); } }   // (owner 35/37: only their tops pass under the cabin; their feet never show, so they never stand on nothing)
  // choughs on the hut's roof; the eagle over the cloud sea
  const CH = inB(W.layer(-2.9, { cap: 8, dynamic: true, page: 3 })), choughs = [];
  // where each one perches: three on the flag ropes from the chimney (in a gap between flags; they ride its sag and sway), one on the
  // roof ridge (a small contact shadow under its feet). yk3 stands on its toes at 0.57 across, 0.13 up; the rope runs through the
  // curled toes at 0.155 up; yk4 (wings up, legs down) has its toes at 0.61, 0.03
  // (one on the ridge's right end, 0.75 across, the one stretch of ridge clear of the hanging flags: near the chimney the flags hang over it)
  const PERCH = [{ s: 0, u: (9 + 1.2) / 13.4 }, { s: 1, u: (2 + 1.2) / 13.4 }, { s: 0, u: (6 + 1.2) / 13.4 }, { x: HUTX + (0.75 - 0.5) * HUTW, v: 0.158 }];
  const chSh = PERCH.map(() => CH.put('shadow', 0, -99, 0.035, { w: 0.15, ay: 0.5, mode: 3, alpha: 0 }));
  PERCH.forEach((p, k) => choughs.push({ p, sh: chSh[k], x: 0, y: -99, z: -2.9, flip: k % 2 === 1, i: CH.put('yk3', 0, -99, 0.36, { ax: 0.57, ay: 0.13, flip: k % 2 === 1 }), st: 0, t: 0, vx: 0, vy: 0, ph: R() * 6, hop: rnd(1, 5) }));
  const perchAt = (b) => { const p = b.p; if (p.s !== undefined) { const s = strings[p.s], q = s.P ? s.P(p.u) : [lerp(s.a[0], s.b[0], p.u), lerp(s.a[1], s.b[1], p.u) - s.sag * 4 * p.u * (1 - p.u)]; return [q[0], q[1], s.z + 0.005, 1]; } return [p.x, roofTop(p.v), -2.98, 0]; };
  W.dbgBirds = { choughs, hx: HUTX, hy, strings };   // (test hook)
  const chPose = (b, fn, ax, ay, h) => { CH.s.frame(b.i, F(fn), b.flip); CH.s.size(b.i, h * asp(fn), h); CH.s.aSize[b.i * 4 + 2] = b.flip ? 1 - ax : ax; CH.s.aSize[b.i * 4 + 3] = ay; CH.s.at[1].needsUpdate = true; };
  const EG = inB(W.layer(-40, { cap: 2, dynamic: true, page: 3, fog: 0.08 })), eagle = EG.put('yk7', 0, -99, 1.2, { ax: 0.5, ay: 0.5 });
  const SP = new Pool(W, 0.4, 24, 'steam3', 0, 3);   // steam from a cup
  const CUPL = W.layer(0.25, { cap: 2, dynamic: true, page: 3 }), cupK = CUPL.put('bt0', 0, -99, 0.12, { ax: 0.5, ay: 0.1, alpha: 0 });
  { const FOGF = W.layer(1.8, { cap: 20, page: 4, dynamic: true }), r2 = PT.rng(137); for (let x = 95; x < 125; x += 3 + r2() * 3.5) { const n = CTOPS[(r2() * CTOPS.length) | 0], h = 2.2 + r2() * 1.8; const side = r2() < 0.5 ? -1 : 1; fogIds.push([FOGF, FOGF.put(n, x, cableFloor(x) + GRIPH * 0.4 + side * (6.2 + r2() * 3), h, { ax: 0.5, ay: 0.5, flip: r2() < 0.5, bright: 1.06, alpha: 0, drift: -0.12 }), 0.4]); } }
  // the eagle that sweeps low past the cabin as it comes in to the top station
  const EG2 = inB(W.layer(-3.6, { cap: 1, dynamic: true, page: 3 })), eagle2 = EG2.put('yk8', 0, -99, 1.3, { ax: 0.5, ay: 0.5, alpha: 0 });
  // (it is behind the cabin's line: drawn under the near rope and the grip, over the cloud top below)
  EG2.s.mesh.renderOrder = NEARC.s.mesh.renderOrder + 0.005;
  // ================================================================ the fog in front
  const VF = new Veil(5.5, true, 0.06); W.keep(VF); W.add(VF.mesh);
  for (const m of GB) m.visible = false;

  // ================================================================ the ride
  const C = { x: CAB0, v: 0, a: 0, th: 0, om: 0, by: 0, bv: 0, t: 0, dep: -1, door: 1, doorT: 1, lastX: CAB0 };
  const H = {};   // what has happened
  // phases: 0 walking up, 1 boarding, 2 seated in the valley station, 3 riding, 4 arrived (doors open, getting out), 5 walking on top
  const setPh = (p) => { ST.ph = p; };
  const sfx = (n, o) => { try { audio.sfx(n, o); } catch (e) { /* not ready */ } };
  // loaded part-way (tests, the chapter menu never does): seated in the cabin already, or up on the ridge
  const init = (S) => { if (H.init) return; H.init = true; if (S.px > SEAT1 + 0.5) { setPh(5); C.x = CAB1; H.mossOut = true; H.out = true; } else if (S.px > SEAT0 + 0.5) { setPh(3); C.x = S.px - SEATDX; C.lastX = C.x; C.v = 2.5; C.door = C.doorT = 0; DG.onBench = true; shellBehind(false); W.camIn = { sit: true, speed: 0 }; if (W.camper) W.camper.sit = 1; } };
  W.drive = (S, Wd, dt, want) => {
    init(S);
    if (ST.ph < 2 || ST.ph > 4 || (ST.ph === 4 && H.stood)) return false;
    const cx = S.px - SEATDX;
    let tv = 0;
    if (ST.ph === 3) {
      if (cx < GRAB) tv = 1.1; else if (Math.abs(cx - 66) < 4.5 || (H.waved && (H.joy || 0) < 3.5)) tv = 1.1; else if (cx < 129) tv = 2.75; else if (cx < DETACH) tv = lerp(2.75, 1.3, sstep(129, DETACH, cx)); else tv = Math.max(0.3, 1.3 * Math.min(1, (CAB1 - cx) / 2.2));
      if (cx >= CAB1 - 0.004) { tv = 0; }
    }
    const v0 = C.v; C.v = lerp(C.v, tv, ease(dt, tv > C.v ? 0.75 : 1.4)); if (ST.ph === 3 && cx >= CAB1 - 0.004) C.v = 0;
    C.a = dt > 0 ? (C.v - v0) / dt : 0;
    S.vel = C.v; S.facing = 1;
    return true;
  };
  W.bar = (S, nx) => {
    init(S);
    if (ST.ph === 0) return Math.min(nx, SEAT0 + 0.02);
    if (ST.ph === 1 || ST.ph === 2) return SEAT0;
    if (ST.ph === 3) return Math.min(nx, SEAT1);
    // (stood up, he walks to the doorway; he comes out in front of the cabin through it, H.out)
    if (ST.ph === 4) return clamp(nx, SEAT1 - 0.02, H.out ? 999 : H.stood ? CAB1 + DOORDX + 0.25 : SEAT1 + 0.02);
    return Math.max(nx, SEAT1 + 1.6);
  };
  // boarding
  const board = W.interact({ x: CAB0 + DOORDX, r: 1.4, hint: 'step aboard', y: 3.6, when: () => ST.ph === 0 && C.door > 0.9, onAct: (S) => { setPh(1); H.bt = 0; S.busy = 1; notice(S, CAB0 + 1, 1.5, 0); } });
  // Moss fogs his window, the camper draws a heart
  const drawAct = W.interact({ x: () => (ST.S ? ST.S.px : 0), r: 99, hint: 'draw a heart', y: 99, when: () => ST.ph === 3 && H.fogM === 1 && !H.drawn, onAct: (S) => { H.drawn = true; H.drawing = 0; sfx('cl_squeak', { g: 0.5 }); } });
  const waveAct = W.interact({ x: () => (ST.S ? ST.S.px : 0), r: 99, hint: 'wave', y: 99, when: () => ST.ph === 3 && H.famNear && !H.waved, onAct: (S) => { H.waved = true; H.waveT = 2.6; H.joy = 0; sfx('cl_hello', { g: 0.5 }); S.dogBark = true; } });
  // up top
  const teaAct = W.interact({ x: TEAX, r: 1.3, hint: 'share her tea', when: () => ST.ph === 5 && !H.tea && (!loose.gone || (H.tied && H.tied.t > 5.5)), onAct: (S) => { H.tea = { t: 0 }; S.busy = 1; } });
  const tieAct = W.interact({ x: TIEX, r: 1.1, hint: 'catch the flags', y: pB2[1] + 0.4, when: () => loose.loose > 0.5 && !H.tied, onAct: (S) => { H.tied = { t: 0 }; touch(S, TIEX + 0.6, { busy: 1.8, reach: 0 }); } });
  const goatAct = W.interact({ x: GOATX - 0.5, r: 2.4, hint: 'let Moss say hello', when: () => ST.ph === 5 && H.kidSt === 1, onAct: (S) => { H.kidSt = 2; H.kt = 0; } });
  const bellSpot = () => (ST.carry && W.gfx ? ST.carry(bellHook[0], bellHook[1] - 0.465 - BRL, -1.7)[0] - 0.62 : BELLX);   // where he stands to take the rope
  const bellAct = W.interact({ x: bellSpot, r: 1.1, hint: 'ring the bell', y: by0 + 2.9, once: false, again: 3.5, when: () => ST.ph === 5, onAct: (S) => { touch(S, bellHook[0], { busy: 1.8, reach: 1.6 }); H.ring = 0; H.ringX = bellSpot(); H.rung = (H.rung || 0) + 1; } });
  H.kidSt = 0;
  // in the cabin, space never kneels to pet: a scratch behind Moss's ears from the seat
  W.interact({ x: () => (ST.S ? ST.S.px : 0), r: 99, when: () => ST.ph >= 1 && ST.ph <= 4 && !H.drawing, once: false, again: 1.6, onAct: (S) => { if (ST.ph >= 2) { S.reachT = 1.0; notice(S, S.px + 1.3, 1.6, 0); H.scratch = 1.4; } } });

  // ================================================================ Moss in the cabin and in his moments
  const mvDog = (d, tx, dt, sp, tz) => { const dx = tx - d.x, ad = abs(dx); if (tz !== undefined) d.z = lerp(d.z, tz, ease(dt, 4));
    if (ad < 0.06) { d.speed=(window.__nexoraSpeedMul?__nexoraSpeedMul(d.animSpeed = lerp(d.speed || 0, 0, ease(dt, 10))):(d.animSpeed = lerp(d.speed || 0, 0, ease(dt, 10)))); return true; }
    const v = Math.min(sp, Math.sqrt(2 * 4 * ad) + 0.25); d.speed=(window.__nexoraSpeedMul?__nexoraSpeedMul(d.animSpeed = lerp(d.speed || 0, v, ease(dt, 8))):(d.animSpeed = lerp(d.speed || 0, v, ease(dt, 8)))); d.facing = dx > 0 ? 1 : -1; d.x += Math.sign(dx) * Math.min(ad, d.speed * dt); return false; };
  const DG = { hop: -1, hx0: 0, hy0: 0, hx1: 0, hy1: 0, onBench: false };
  W.dogCtl = (S, d, dt) => {
    const cx = C.x, fl = cableFloor(cx);
    d.lie = false; d.sniff = false;
    if (ST.ph === 0) {
      if (S.px < SEAT0 - 5 || C.door < 0.5) return false;
      // (owner 2026-11-28) he goes in through the door and hops up onto the bench inside, behind the glass, to wait for the camper
      if (DG.onBench) { d.x = CAB0 + MOSSDX; d.y = SEAT; d.facing = -1; d.sit = true; d.speed=(window.__nexoraSpeedMul?__nexoraSpeedMul(d.animSpeed = 0):(d.animSpeed = 0)); d.wag = 0.7; d.alert = false; return true; }
      if (DG.hop < 0) { const done = mvDog(d, CAB0 + DOORDX + 0.35, dt, 3.2, 0.1); d.y = 0; d.sit = false; d.wag = 0.7; d.alert = false; if (done) { DG.hop = 0; DG.hx0 = d.x; DG.hy0 = 0; DG.hx1 = CAB0 + MOSSDX; DG.hy1 = SEAT; S.dogJump = true; } return true; }
    }
    if (DG.hop >= 0) {   // a hop up onto the bench, or down off it
      DG.hop = Math.min(1, DG.hop + dt / 0.5); const u = sm(DG.hop);
      d.x = lerp(DG.hx0, DG.hx1, u); d.y = lerp(DG.hy0, DG.hy1, u) + sin(PI * DG.hop) * 0.32; d.speed=(window.__nexoraSpeedMul?__nexoraSpeedMul(d.animSpeed = 0):(d.animSpeed = 0)); d.sit = false; d.facing = DG.hx1 >= DG.hx0 ? 1 : -1;
      if (DG.hop >= 1) { DG.hop = -1; DG.onBench = DG.hy1 > fl + 0.1; }
      return true;
    }
    const hop = (x1, y1) => { DG.hop = 0; DG.hx0 = d.x; DG.hy0 = d.y; DG.hx1 = x1; DG.hy1 = y1; S.dogJump = true; C.om += (x1 > cx ? -1 : 1) * 0.015; };
    if (ST.ph === 1) {
      d.alert = false; d.wag = 0.8;
      if (H.bt < 0.35 && !DG.onBench) { mvDog(d, cx + DOORDX + 0.35, dt, 2.2, 0); d.y = 0; d.sit = false; return true; }
      if (!DG.onBench) { hop(cx + MOSSDX, fl + SEAT); return true; }
      d.x = cx + MOSSDX; d.y = fl + SEAT; d.facing = 1; d.sit = true; d.speed=(window.__nexoraSpeedMul?__nexoraSpeedMul(d.animSpeed = 0):(d.animSpeed = 0)); return true;
    }
    if (ST.ph === 2 || ST.ph === 3 || (ST.ph === 4 && !H.mossOut)) {
      if (ST.ph === 4 && H.doorsOpen && DG.onBench) { hop(cx + DOORDX + 0.05, fl); return true; }
      // (he waits in the door opening, not over the slid-back right door panel)
      if (ST.ph === 4 && !DG.onBench) { d.x = cx + DOORDX + 0.05; d.y = fl; d.sit = false; d.facing = 1; d.speed=(window.__nexoraSpeedMul?__nexoraSpeedMul(d.animSpeed = 0):(d.animSpeed = 0)); d.wag = 1;
        // (owner v3.3) once the camper is in the doorway, Moss hops down out of the door onto the deck in front of it
        if (H.swapOut) { H.mossOut = true; const hx = cx + DOORDX + 0.85; hop(hx, g(hx)); } return true; }
      d.x = cx + MOSSDX; d.y = fl + SEAT; d.facing = 1; d.speed=(window.__nexoraSpeedMul?__nexoraSpeedMul(d.animSpeed = 0):(d.animSpeed = 0)); d.z = 0;
      const nose = H.fogM === 1 || H.fogM === 0.5 || (H.out2 > 0);   // up with his nose to the glass
      d.sit = !nose; d.alert = nose || ST.fog > 0.3 || H.burst > 0; d.wag = H.drawn && H.drawT < 4 ? 1 : H.burst > 0 ? 0.9 : 0.45; d.pant = H.burst > 0;
      return true;
    }
    if (ST.ph === 4 && H.mossOut && S.px < SEAT1 + 1.2) { const done = mvDog(d, CAB1 + 2.2, dt, 2.6, 0.2); d.y = g(d.x); d.sit = done; d.wag = 0.8; return true; }
    // the kid goat
    if (H.kidSt === 2 || H.kidSt === 3) {
      const kt = H.kt; const kx = kid.x;
      if (kt < 1.2) { mvDog(d, kx - 0.85, dt, 2.6, -1.0); d.y = g(d.x); d.sit = false; d.alert = true; d.wag = 0.8; d.sniff = kt > 0.8; return true; }
      if (kt < 2.4) { d.y = g(d.x); d.sniff = true; d.wag = 1; d.facing = 1; return true; }
      if (kt < 6.2) { const tx = kx - 0.9 + sin((kt - 2.4) * 2.6 - 0.9) * 1.0; mvDog(d, tx, dt, 3.4, -1.0); d.y = g(d.x); d.sit = false; d.wag = 1; d.pant = true; if ((kt % 1.3) < dt) S.dogPlayT = 0.7; return true; }
      if (kt < 7.5) { d.y = g(d.x); d.sit = true; d.wag = 1; d.facing = 1; return true; }
      return false;
    }
    // tea: Moss lies by the keeper's feet
    if (H.tea && H.tea.t < 11) { mvDog(d, TEAX - 0.75, dt, 2, 0.35); d.y = g(d.x); d.lie = H.tea.t > 2.5; d.sit = !d.lie; d.facing = 1; d.wag = 0.6; return true; }
    return false;
  };

  // ================================================================ every frame
  const SND = {};
  W.dbgClouds = () => ({ C, H, ST, VB, VF, bd });
  const rot2 = (x, y, a) => [x * cos(a) - y * sin(a), x * sin(a) + y * cos(a)];
  const tmpV = new THREE.Vector3();
  let gust = 0, gustT = 4;
  W.ticks.push((S, dt, T) => {
    ST.S = S;
    init(S);
    const fl0 = cableFloor(C.x);
    // ---- the phases
    if (ST.ph === 0) {
      C.x = CAB0; C.door = lerp(C.door, S.px > SEAT0 - 9 ? 1 : 0.999, ease(dt, 3));
      if (!H.doorSnd && S.px > SEAT0 - 9) { H.doorSnd = true; }
    }
    if (ST.ph === 1) {
      H.bt += dt; S.busy = Math.max(S.busy, 0.2); S.vel = 0;
      if (!H.swapIn && H.bt > 0.4) { H.swapIn = true; shellBehind(false); }
      if (H.bt > 0.55) { W.camIn = { sit: true, bench: LIFT, speed: 0 }; }
      if (H.bt > 1.9) { setPh(2); C.dep = 0; H.seatT = 0; }
    }
    if (ST.ph === 2) {
      C.dep += dt; W.camIn = { sit: true, bench: LIFT, speed: 0 }; S.busy = 0;
      if (C.dep > 0.6 && C.door > 0.5) { C.doorT = 0; if (!H.dclose) { H.dclose = true; sfx('cl_doors', { g: 0.7, rate: 0.95 }); } }
      if (C.dep > 1.4) op.set('pa1');
      if (C.dep > 2.9) { setPh(3); sfx('cl_depart', { g: 0.75 }); C.om -= 0.03; }
    }
    if (ST.ph === 3) {
      const cx = S.px - SEATDX; C.x = cx; W.camIn = Object.assign({ sit: true, bench: LIFT, speed: 0 }, H.waveT > 0 ? { wave: true } : null);
      if (cx >= CAB1 - 0.005 && C.v < 0.02) { setPh(4); H.at = 0; }
    }
    if (ST.ph === 4) {
      C.x = CAB1; H.at += dt;
      if (H.at > 0.35 && !H.dopen) { H.dopen = true; C.doorT = 1; sfx('cl_doors', { g: 0.7 }); }
      H.doorsOpen = C.door > 0.85;
      if (H.doorsOpen && !H.stood && H.at > 1.2) { H.stood = true; W.camIn = { bench: LIFT }; }
      if (H.stood && !H.out) W.camIn = { bench: LIFT };
      else if (!H.stood) W.camIn = { sit: true, bench: LIFT, speed: 0 };
      // they come out in front of the cabin only through the door: the camper in the opening, Moss waiting in it
      if (H.stood && !H.swapOut && !DG.onBench && DG.hop < 0 && H.at > 1.5 && abs(S.px - (CAB1 + DOORDX)) < 0.32) { H.swapOut = true; shellBehind(true); H.out = true; }
      // (until both are in the doorway, he waits at it)
      if (!H.swapOut && S.px > CAB1 + DOORDX + 0.25) { S.px = CAB1 + DOORDX + 0.25; S.vel = 0; }
      if (S.px > SEAT1 + 1.5 && H.mossOut) setPh(5);
    }
    if (ST.ph >= 1 && ST.ph <= 4) S.pet = 0;
    // ---- the doors
    C.door = lerp(C.door, C.doorT, ease(dt, 2.6));
    // ---- the swing on the hanger, and the cable's bounce over the towers
    const cxn = C.x;
    if (ST.ph >= 2) {
      for (const px of [GRAB, ...PYL, DETACH]) if ((C.lastX - px) * (cxn - px) <= 0 && C.lastX !== cxn) { C.om += px === GRAB ? -0.025 : px === DETACH ? 0.03 : 0.055; sfx(px === GRAB || px === DETACH ? 'cl_arrive' : 'cl_pylon', { g: px === GRAB ? 0.45 : px === DETACH ? 0.65 : 0.55, rev: 0.1 }); if (px !== GRAB && px !== DETACH) { H.lastPyl = px; } }
      const wind = (ST.ph === 3 ? 0.012 : 0.004) * (sin(T * 0.53) + 0.6 * sin(T * 1.31 + 1)) + (ST.fog > 0 ? 0 : 0);
      const st = Math.min(dt, 0.033);
      C.om += (-3.0 * C.th - 0.45 * C.om - 0.095 * C.a + wind) * st; C.th += C.om * st;
      C.bv += (-38 * C.by - 2.6 * C.bv) * st; C.by += C.bv * st;
      if (C.x > DETACH - 1.5) { const k = sstep(DETACH - 1.5, DETACH, C.x); C.by *= 1 - k; C.bv *= 1 - k; }
    } else { C.th = lerp(C.th, 0, ease(dt, 2)); }
    C.lastX = cxn;
    // ---- where everything of the cabin is
    const gy0 = cableFloor(cxn) + GRIPH + C.by, gx0 = cxn, th = C.th;
    C.gy = gy0;   // (test hook: the grip's pivot height)
    const P = (lx, ly) => { const [rx, ry] = rot2(lx, ly, th); return [gx0 + rx, gy0 + ry]; };
    CBK.s.move(cabBi, gx0, gy0, 0); CBK.s.rot(cabBi, th);
    CFR.s.move(cabFi, gx0, gy0, 0); CFR.s.rot(cabFi, th);
    CFR.s.move(glF, gx0, gy0, 0); CFR.s.rot(glF, th); CFR.s.move(glFm, gx0, gy0, 0); CFR.s.rot(glFm, th);
    const slide = sm(C.door) * 0.64;
    for (const [D, sgn] of [[dL, -1], [dR, 1]]) { const [x, y] = P(D.c[0] + sgn * slide, D.c[1]); for (const i of [D.i, D.g, D.gm]) { CFR.s.move(i, x, y, 0); CFR.s.rot(i, th); } }
    CFR.s.move(gripI, gx0, gy0, 0); CFR.s.rot(gripI, Math.atan(cableSlope(cxn)) - PAINT_ANG);
    // (owner 2026-11-28) Moss waiting for the camper sits INSIDE the cabin, behind its glass: once he is through the door he is drawn
    // between the cabin's inside and its near shell (the camper, still on the platform, stays in front of the shell)
    { const d = S.dog, inside = ST.ph === 0 && d && d.x > CAB0 + DOORDX - 0.15 && d.x < CAB0 + 1.6;
      if (!H.dogOrd) H.dogOrd = [W.dogBack.mesh.renderOrder, W.dogFront.mesh.renderOrder];
      const want = inside ? [CBK.s.mesh.renderOrder + 0.2, CBK.s.mesh.renderOrder + 0.21] : H.dogOrd;
      if (W.dogBack.mesh.renderOrder !== want[0]) { W.dogBack.mesh.renderOrder = want[0]; W.dogFront.mesh.renderOrder = want[1]; } }
    // the riders, moved with the cabin (their seat, its swing)
    if (ST.ph >= 1 && ST.ph <= 4) {
      // (seated on the bench pose, s.bench: his boots stay on the cabin floor, so no lift)
      const c = W.camper, fl = cableFloor(cxn), lift = 0;
      const [cxp, cyp] = P(S.px - cxn, fl + lift - (gy0 - C.by));
      W.camperS.move(0, cxp, cyp + C.by * 0, 0); W.camperS.rot(0, th); W.camperS.look(0, 1, 1.0);
      const d = S.dog, [dxp, dyp] = P(d.x - cxn, d.y - (gy0 - C.by));
      for (const s of [W.dogBack, W.dogFront]) { s.move(0, dxp, dyp); s.rot(0, th); }
      W.dogFront.look(0, d.z < 0 ? 0 : 1, 1.0); W.dogBack.look(0, d.z < 0 ? 1 : 0, 1.0);
      W.shadows.s.look(0, ST.ph === 1 && H.bt < 0.6 ? 0.8 : 0); W.shadows.s.look(1, DG.onBench || DG.hop >= 0 ? 0 : 0.7);
    } else { W.shadows.s.look(0, 0.8); W.shadows.s.look(1, 0.7); }
    drawAct.y = waveAct.y = cableFloor(cxn) + 5.0;
    // ---- the fog: how deep in the cloud the cabin is
    const flc = cableFloor(cxn), fogK = ST.ph >= 2 && ST.ph <= 3 ? sstep(23.5, 29.5, flc) * (1 - sstep(34.0, 36.8, flc)) : 0, warm = sstep(29.5, 35.5, flc);
    ST.fog = fogK;
    VB.mesh.visible = VF.mesh.visible = fogK > 0.002 && !W.dbgNoVeil;
    const cam = W.gfx.cam;
    for (const v of [VB, VF]) { v.mesh.position.x = cam.position.x; v.mesh.position.y = cam.position.y; v.u.uWarm.value = warm; v.u.uSun.value.copy(U.uSunScr.value); }
    VB.u.uA.value = Math.min(1, fogK * 1.08); VF.u.uA.value = fogK * 0.85;
    // the cloud's top, just behind the cabin, comes out of the white as soon as it is put out, a mass looming above; then the cabin climbs past it
    { const k = S.px > SWAPX ? (ST.ph === 3 ? sstep(31.2, 33.5, flc) * (1 - 0.35 * sstep(0.3, 0.9, fogK)) : 1) : 0; if (abs(k - (H.nearK === undefined ? -1 : H.nearK)) > 0.004) { H.nearK = k; for (const i of nearIds) NEARC.s.look(i, k); } }
    { const p = W.gfx.project(gx0 - 0.1, gy0 - 2.4, 0); VF.u.uCen.value.set(p[0], p[1]); }
    // the windows mist over in the cloud
    const mist = sstep(0.3, 0.8, fogK) * (H.burst > 0 ? Math.max(0, 1 - H.burstT / 3.5) : 1);
    H.mist = lerp(H.mist || 0, ST.ph >= 2 && ST.ph <= 3 ? Math.max(mist, fogK > 0.5 ? 1 : 0) * (cxn > 120 ? Math.max(0, 1 - (cxn - 120) / 3) : 1) : 0, ease(dt, 2.6));
    CFR.s.look(glFm, H.mist * 0.85); CFR.s.look(dL.gm, H.mist * 0.85); CFR.s.look(dR.gm, H.mist * 0.85);
    // ---- the valley is put away in the white, and the world above the cloud put out
    const above = S.px > SWAPX;
    // the ridge path's floor is only drawn once the camera is up above it (from below, a floor plane reads as a dark slab under the rocks)
    if (above) topFloor.mesh.visible = W.gfx.cam.position.y > TOPY + 2.4;
    if (above !== H.above) { H.above = above; for (const m of GA) m.visible = !above; for (const m of GB) m.visible = above; }
    // the backdrop: the valley sinks as the cabin climbs; the cloud sea's painting comes in the white
    { const k = sstep(0, 26, flc); bd.o.vo = above ? 0.02 : lerp(-0.06, 0.1, k); bd.u.uVo.value = bd.o.vo; bd.o.sun = above ? [0.655, 0.57] : [0.92, 0.78]; }
    // ---- the breakout
    // in the white the score sinks away (musicDuck), so the breakout comes back over it with the swell of the ridge bed
    if (!H.duck && ST.ph === 3 && fogK > 0.85) { H.duck = true; try { if (audio.musicDuck) audio.musicDuck(0.22, 3.4); } catch (e) { /* not ready */ } }
    if (!H.burstOn && above && flc > 35.6 && ST.ph === 3) { H.burstOn = true; H.burst = 1; H.burstT = 0; sfx('cl_eagle', { g: 0.3, rev: 0.5 }); notice(S, S.px + 6, 4, 4); S.dogBark = true; }
    if (H.burst > 0) { H.burstT += dt; if (H.burstT > 9) H.burst = 0; }
    { const fa = sstep(0.5, 1, fogK); if (abs(fa - (H.fogA === undefined ? -1 : H.fogA)) > 0.004) { H.fogA = fa; for (const [L, i, b] of fogIds) L.s.look(i, fa * b); } }
    // the sun flares as the cabin clears the cloud, then settles to a soft glow
    { const bt = H.burstOn ? H.burstT || 0 : 0, f = H.burstOn ? (H.burst > 0 ? sstep(0, 0.5, bt) * (0.42 - 0.3 * sstep(0.6, 5, bt)) + 0.12 * sstep(0.6, 5, bt) : 0.1) : 0;
      FLARE.L.s.look(FLARE.i, above ? f : 0); }
    // the eagle over the cloud sea as the cabin nears the top station
    // (owner v3.4: it still flew through the station) it keeps to the high open sky: its path is laid on the screen itself, from beyond
    // the left edge up through the sky over the far peaks to beyond the top edge left of the station's roof (the owner's boxes), and
    // carried back each frame onto its plane z -3.6. Laid on the screen, it can never pass the station, the ropes or the cabin, at any
    // framing or screen shape; it comes on and goes off only beyond the frame, with no fade
    const EGZ = -3.6, EGP = [[-0.2, 0.5], [0.18, 0.66], [0.41, 0.76], [0.53, 0.85], [0.64, 1.18]];   // (screen x, screen y from the bottom)
    const EGL = []; { let acc = 0; EGL.push(0); for (let k = 1; k < EGP.length; k++) { acc += Math.hypot(EGP[k][0] - EGP[k - 1][0], EGP[k][1] - EGP[k - 1][1]); EGL.push(acc); } }
    const egScr = (u) => { const s = u * EGL[EGL.length - 1]; let k = 1; while (k < EGP.length - 1 && EGL[k] < s) k++;
      const t = (s - EGL[k - 1]) / (EGL[k] - EGL[k - 1]), P0 = EGP[Math.max(0, k - 2)], P1 = EGP[k - 1], P2 = EGP[k], P3 = EGP[Math.min(EGP.length - 1, k + 1)];
      if (t > 1 || t < 0) return [lerp(P1[0], P2[0], t), lerp(P1[1], P2[1], t)];   // (beyond the ends: straight on)
      const cr = (a, b, c, d) => 0.5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (-a + 3 * b - 3 * c + d) * t * t * t);
      return [cr(P0[0], P1[0], P2[0], P3[0]), cr(P0[1], P1[1], P2[1], P3[1])]; };
    const scrAt = (sx, sy) => { const cam = W.gfx.cam; v0.set(sx * 2 - 1, sy * 2 - 1, 0.5).unproject(cam).sub(cam.position); const k = (EGZ - cam.position.z) / v0.z; return [cam.position.x + v0.x * k, cam.position.y + v0.y * k]; };
    if (ST.ph === 3 && H.burstOn && S.px > 125 && H.egT === undefined) { let u0 = 0; while (u0 > -1 && !offScr(...scrAt(...egScr(u0)), EGZ, 1.4)) u0 -= 0.02; H.egT = u0 * 6.5; H.eg0 = u0; sfx('cl_eagle', { g: 0.4, rev: 0.4, pan: -0.3 }); }
    if (H.egT !== undefined && !H.egDone) { H.egT += dt; const u = H.egT / 6.5, sp = egScr(u), sq = egScr(u + 0.02), [ex, ey] = scrAt(sp[0], sp[1]), fn = frac(H.egT * 0.7) < 0.75 ? 'yk7' : 'yk8';
      EG2.s.frame(eagle2, F(fn), false); EG2.s.size(eagle2, 1.4 * asp(fn), 1.4); EG2.s.move(eagle2, ex, ey); EG2.s.rot(eagle2, clamp(0.5 * Math.atan2((sq[1] - sp[1]) * W.gfx.h, (sq[0] - sp[0]) * W.gfx.w), -0.35, 0.35));
      if (u > 1 && (offScr(ex, ey, EGZ, 1.4) || u > 3)) { H.egDone = true; EG2.s.look(eagle2, 0); } else EG2.s.look(eagle2, 1); }
    // in at the window for Moss's breath and the heart
    { const want = !((ST.fam || 0) > 0.05) && ST.ph === 3 && (H.fogM === 0.5 || H.fogM === 1 || (H.drawn && (H.drawT || 0) < 7.5)) ? 1 : 0; ST.push = lerp(ST.push, want, ease(dt, want ? 1.1 : 0.9)); }
    CFR.s.look(glF, 1 - 0.75 * ST.push); CFR.s.look(dL.g, 1 - 0.75 * ST.push); CFR.s.look(dR.g, 1 - 0.75 * ST.push);
    ST.wide = lerp(ST.wide, ST.ph === 3 && H.burstOn && S.px < DETACH - 3 ? 1 : 0, ease(dt, H.burstOn && ST.ph === 3 && S.px < DETACH - 3 ? 0.8 : 1.0));
    S.raysK = H.burst > 0 ? 0.8 + 0.2 * sstep(1.5, 5, H.burstT) : undefined;
    // ---- Moss's breath on the glass, the heart, the paw
    {
      const cxr = cxn;
      if (H.fogM === undefined && ST.ph === 3 && cxr > 31 && cxr < 60) { H.fogM = 0.5; H.fmT = 0; sfx('cl_sniff', { g: 0.45 }); }
      if (H.fogM === 0.5) { H.fmT += dt; if (H.fmT > 1.2) { H.fogM = 1; H.fmT = 0; } }
      if (H.fogM === 1) { H.fmT += dt; if (!H.drawn && H.fmT > 7.5) { H.fogM = 2; H.fmT = 0; } if (H.drawn) { H.fogM = 2; H.fmT = 0; } }
      if (H.fogM === 2) H.fmT += dt;
      const mossA = 0.66 * (H.fogM === 0.5 ? sstep(0.2, 1.2, H.fmT) : H.fogM === 1 ? 1 : H.fogM === 2 ? (H.drawn ? 1 - sstep(10, 16, H.fmT) : 1 - sstep(0, 3, H.fmT)) : 0);
      const breath = 0.85 + 0.15 * sin(T * 2.2);
      const mp = P(MOSSDX + 0.42, -GRIPH + SEAT + 0.47);
      CFR.s.move(fogM, mp[0], mp[1], 0); CFR.s.look(fogM, mossA * (H.fogM === 1 ? breath : 1) * (1 - (H.pawA || 0)));
      if (H.drawn) {
        H.drawT = (H.drawT || 0) + dt; const t = H.drawT;
        if (t < 2.2) { S.reachT = Math.max(S.reachT, 0.2); notice(S, S.px + 0.6, 0.4, 0); }
        H.drawing = t < 2.4 ? 1 : 0;
        if (t > 0.5 && t < 0.6) sfx('cl_squeak', { g: 0.36, rate: 1.1 });
        if (t > 2.6 && !H.pawed) { H.pawed = true; sfx('cl_squeak', { g: 0.3, rate: 0.8 }); S.dogBark = true; }
        if (t > 3.2 && t < 3.3) notice(S, S.dog.x, 2.2, 0);
        let hp;try{__nexoraSrc.reg('god',function(){return hp;},function(v){hp=/*nexora*/v;},'hp');}catch(e){}hp=P(SEATDX + 0.62, -GRIPH + SEAT + 0.6), a = (t < 0.5 ? sstep(0, 0.5, t) : 1) * (1 - sstep(9, 14, t)) * 0.6;
        CFR.s.move(fogC, hp[0], hp[1], 0); CFR.s.look(fogC, a * (1 - sstep(0.8, 2.1, t)));
        CFR.s.move(heart, hp[0], hp[1], 0); CFR.s.look(heart, a * sstep(0.7, 2.0, t));
        H.pawA = sstep(2.6, 3.2, t) * (1 - sstep(9, 14, t)); CFR.s.move(paw, mp[0], mp[1], 0); CFR.s.look(paw, H.pawA * 0.7);
      }
    }
    // ---- the family going down: they come into view, wave, she jumps for joy when we wave back
    {
      const MEET = 66, fx = 2 * MEET - cxn, rel = fx - cxn, near = ST.ph === 3 && rel > -6 && rel < 24;   // (both cabins on the one cable loop: theirs comes down at our speed; we see them coming from far up the line)
      // (the wave is offered only once their whole cabin is on screen; the camera drops to take both cabins in as they pass)
      const pf = W.gfx.project(fx, backFloor(fx) + GRIPH - 2.6, -2.05), pa = W.gfx.project(fx - 2.2, backFloor(fx) + GRIPH - 2.6, -2.05), pb = W.gfx.project(fx + 2.2, backFloor(fx) + GRIPH - 2.6, -2.05), inF = pa[0] > 0.04 && pb[0] < 0.96 && pf[1] > 0.14 && pf[1] < 0.88;
      H.famNear = near && rel > -3 && rel < 20 && inF;
      ST.fam = lerp(ST.fam || 0, ST.ph === 3 && ((rel > -6 && rel < 24) || (H.waved && (H.joy || 0) < 3.8)) ? 1 : 0, ease(dt, 2.4)); ST.famW = H.waved ? 1 : 0;
      if (ST.ph === 3 && rel > -30 && rel < 40) {
        const fgy = backFloor(fx) + GRIPH + 0.02, fth = 0.02 * sin(T * 0.9);
        FAM.s.move(famCab, fx, fgy); FAM.s.rot(famCab, fth);
        const ffl = fgy - FAMFL;
        if (!H.famHi && rel < 18) { H.famHi = true; sfx('cl_hello', { g: 0.3, rate: 1.05, lp: 2500 }); }
        if (H.waved) { H.joy += dt; } if (!H.waved && !H.autoWave && rel < 1) { H.autoWave = true; H.waveT = 2.2; }
        famW.k6 = lerp(famW.k6, H.waved && H.joy < 3.5 ? 1 : 0, ease(dt, 6)); famW.k5 = 1 - famW.k6;
        for (const n of ['pa4', 'pa5', 'pa6', 'pa7']) { const hop = n === 'pa6' ? abs(sin(H.joy * 6)) * 0.08 * famW.k6 : 0; FAM.s.move(fam[n], fx + fam[n + 'dx'], ffl - 0.05 + hop); }
        FAM.s.look(fam.pa5, famW.k5); FAM.s.look(fam.pa6, famW.k6);
        FAM.s.look(famCab, 1);
      } else { for (const i of [famCab, fam.pa4, fam.pa5, fam.pa6, fam.pa7]) FAM.s.move(i, 0, -99); }
    }
    if (H.waveT > 0) H.waveT -= dt;
    if (H.scratch > 0) { H.scratch -= dt; W.dogIn = { alert: false, lookAt: -0.8 }; if (H.scratch <= 0) W.dogIn = null; }
    // ---- the operator: his tea, then he waves them off
    if (ST.ph === 0) op.set(S.px > 10.5 ? 'pa0' : 'pa3');
    if (frac(T * 0.7) < dt * 0.7 && op.cur === 'pa3') STEAM.emit(15.5 + 0.38, 1.25, { n: 1, size: 0.16, up: 0.25, grav: 0.05, vx: 0.05, life: 2.2, alpha: 0.28, grow: 1.2 });
    if (frac(T * 0.55) < dt * 0.55 && !above) SMOKE.emit(CAB0 - 0.14 - 0.775 * 16 + 4.35, 7.6, { n: 1, size: 0.6, up: 0.4, grav: 0.04, vx: 0.25, life: 5, alpha: 0.22, grow: 2.2 });
    if (frac(T * 0.5) < dt * 0.5 && above) SMOKE2.emit(HUTX + 1.22, hy + 5.95, { n: 1, size: 0.5, up: 0.4, grav: 0.03, vx: 0.35, life: 4.5, alpha: 0.22, grow: 2.0 });
    // ---- the wind on the ridge: gusts run along the strings
    gustT -= dt; if (gustT < 0) { gustT = 4 + Math.random() * 5; gust = 1; if (above && S.px > 140 && Math.random() < 0.5) sfx('cl_flags', { g: 0.25, pan: 0.2 }); }
    gust = Math.max(0, gust - dt * 0.45);
    if (above) {
      // the loose string: a gust takes its end off the pole as we come near
      // a gust takes the near end of the low string by the bench off its pole as we come; the end flaps down by the pole until
      // the camper catches it and holds it up, and the keeper takes it and knots it back (or knots it herself if we walk on)
      if (!loose.gone && ST.ph === 5 && S.px > KX - 12) { loose.gone = true; loose.lt = 0; sfx('cl_flags', { g: 0.7 }); notice(S, pB2[0], 3, 2.5); gust = 1; K.clip = 'wave'; K.t = 2.0; }
      const flyE = [pB2[0] - 1.15 + 0.22 * sin(T * 3.1), pB2[1] - 0.75 + 0.18 * sin(T * 4.3 + 1)];
      const kHand = K.gd ? [KX + (K.gd.hL[0] + K.gd.hR[0]) / 2, KY + (K.gd.hL[1] + K.gd.hR[1]) / 2] : [pB2[0], pB2[1]];
      const cHand = W.camper && W.camper.hand ? [S.px + (W.camper.hand[0] + 0.03) * S.facing, S.py + W.camper.hand[1] + 0.08] : [S.px + 0.3, S.py + 1.9];
      if (loose.gone) { loose.lt += dt; loose.loose = H.tied ? 1 - sstep(H.tied.self ? 0.6 : 1.7, H.tied.self ? 2.4 : 3.4, H.tied.t) : Math.min(1, loose.lt / 0.8); }
      if (!H.tied && loose.gone && (S.px > KX + 4 || loose.lt > 22)) H.tied = { t: 0, self: true };
      loose.end = null;
      if (loose.gone && !H.tied) loose.end = flyE;
      if (H.tied) {
        const t = (H.tied.t += dt), sf = H.tied.self, mix2 = (a, b, u) => [lerp(a[0], b[0], u), lerp(a[1], b[1], u)];
        if (sf) loose.end = t < 0.6 ? mix2(flyE, kHand, sstep(0, 0.6, t)) : t < 2.4 ? kHand : mix2(kHand, pB2, sstep(2.4, 2.7, t));
        else loose.end = t < 0.45 ? mix2(flyE, cHand, sstep(0, 0.45, t)) : t < 1.3 ? cHand : t < 1.7 ? mix2(cHand, kHand, sstep(1.3, 1.7, t)) : t < 3.4 ? kHand : mix2(kHand, pB2, sstep(3.4, 3.7, t));
        if (!sf && t < 1.45) { W.camIn = { reachUp: 1 }; S.busy = 0.2; S.facing = 1; } else if (!sf && t < 1.6) W.camIn = null;
        if (t > 3.7) loose.end = null;
        const tieA = sf ? 0 : 0.6, tieB = sf ? 2.4 : 3.4;
        if (t > tieA && t < tieB) K.clip = 'tie';
        if (t > tieB - 0.3 && !H.tiedSnd) { H.tiedSnd = true; sfx('cl_tie', { g: 0.6 }); }
        if (!sf && t > tieB && !H.tiedLaugh) { H.tiedLaugh = true; K.clip = 'laugh'; K.t = 2.4; sfx('cl_laugh', { g: 0.45 }); notice(S, KX, 2.5, 0); }
      }
      for (const s of strings) {
        const L = s.loose || 0;
        // the loose end flies downwind (to the right and up), whipping
        const bx = s.end ? s.end[0] : lerp(s.b0[0], s.a[0] + 7.5 + sin(T * 3.1) * 0.6, L), byy = s.end ? s.end[1] : lerp(s.b0[1], s.a[1] + 0.4 + sin(T * 4.3) * 0.5, L);
        s.b[0] = bx; s.b[1] = byy;
        const n = 16, sway = 0.06 * sin(T * 0.9 + s.ph) + 0.12 * gust;
        const pt = (u) => { const x = lerp(s.a[0], s.b[0], u), y = lerp(s.a[1], s.b[1], u) - s.sag * (1 - L * 0.85) * 4 * u * (1 - u) + sway * 4 * u * (1 - u) + (L > 0 ? 0.25 * sin(u * 9 - T * 9) * u * L : 0); return [x, y]; };
        s.P = pt;   // (the choughs perched on it ride the same curve)
        for (let k = 0; k < n; k++) { const [x0, y0] = pt(k / n), [x1, y1] = pt((k + 1) / n); FLAGL.s.move(s.rope[k], x0, y0, s.z + 0.01); FLAGL.s.rot(s.rope[k], Math.atan2(y1 - y0, x1 - x0)); FLAGL.s.size(s.rope[k], Math.hypot(x1 - x0, y1 - y0) + 0.02, 0.045); }
        for (const f of s.flags) {
          const u = (f.k + 0.7) / (s.n + 0.4), [x, y] = pt(u);
          const wl = gust * (0.5 + 0.5 * sin(u * 6 - T * 3 + s.ph)) + L, gw = clamp(wl, 0, 1);
          // (only the two hanging paintings: the streaming and curling ones hold the cloth by one corner)
          const kind = Math.floor(T * (2 + 7 * gw) + f.k * 0.37) % 2;
          if (kind !== f.fr) { f.fr = kind; FLAGL.s.frame(f.i, F('fl' + f.c[kind])); f.asp = F('fl' + f.c[kind]).aspect; }
          f.sv += (-(f.sw - (0.25 * gw + 0.08 * sin(T * 1.7 + f.k))) * 30 - f.sv * 3.5) * Math.min(dt, 0.033); f.sw += f.sv * Math.min(dt, 0.033);
          // sewn along the top: the top edge lies along the rope (both corners on it) and the wind swings the cloth about the rope,
          // which from the side reads as the flag shortening and lengthening
          const [xa, ya] = pt(u - 0.012), [xb, yb] = pt(u + 0.012), sl = Math.atan2(yb - ya, xb - xa);
          FLAGL.s.size(f.i, FLH * f.asp, FLH * (1 - 0.32 * clamp(abs(f.sw) * 1.6, 0, 1)));
          FLAGL.s.move(f.i, x, y, s.z); FLAGL.s.rot(f.i, sl);
        }
      }
      // ---- the keeper: she stands by her bench; she ties the flags back; she pours for us and hands us the cup; she laughs; she waves us on
      ST.goat = H.kidSt === 2 || H.kidSt === 3 ? 1 : 0;
      if (ST.goat && S.dog) ST.goatDx = clamp((S.dog.x + kid.x) / 2 - S.px, -1.5, 3);
      ST.close = (H.tied && !H.tied.self && H.tied.t < 6.2) || (H.tea && !H.tea.done && H.tea.t < 10.4) ? 1 : 0;
      K.t = Math.max(0, K.t - dt); if (K.t <= 0 && !(H.tied && H.tied.t < (H.tied.self ? 2.4 : 3.4))) K.clip = 'idle';
      let pot = KREST, potR = 0, cupA = 0, cupP = null;
      if (H.tea && !H.tea.done) {
        const t = (H.tea.t += dt); S.busy = t < 9.6 ? 0.2 : 0; if (t < 9.6) S.facing = 1;
        // (he steps to his place first, a pace short of her, so her pour and the offered cup are in view)
        if (t < 0.7) S.px = lerp(S.px, KX - 0.95, ease(dt, 8));
        if (t < 2.6) K.clip = 'pour'; else if (t < 3.9) K.clip = 'offer'; else if (t > 5.0 && t < 7.4) K.clip = 'laugh'; else if (t > 10.2 && t < 12.6) K.clip = 'wave';
        if (t > 0.5 && !H.pour) { H.pour = true; sfx('cl_pour', { g: 0.6 }); }
        if (t > 5.0 && !H.teaLaugh) { H.teaLaugh = true; sfx('cl_laugh', { g: 0.4 }); }
        // he sits down on her bench (s.bench: the hip joint at the seat as the painting shows it from here: the bench stands 1.35 m
        // behind his plane, so the seat's screen height is carried forward onto his plane), boots on the ground
        // (first he steps over to the bench: the seat's point, carried onto his plane, is where his hips go)
        const seatQ = carry(BENCHX - 0.45, ridgeY(BENCHX) + BSEAT, -1.35);
        if (t > 3.75 && t < 4.3) { S.px = lerp(S.px, seatQ[0] + 0.13, ease(dt, 8)); S.facing = 1; }
        // (owner r2: the cup rests on his open hand, palm flat and up: chars3d s.palmUp)
        if (t > 2.4 && t < 9.6) { W.camIn = t > 4.1 ? { sit: true, speed: 0, bench: Math.max(0.15, seatQ[1] - S.py - 0.1), palmUp: 1 } : t > 2.9 ? { palmUp: 1 } : null; } else if (t >= 9.6 && t < 9.8) W.camIn = null;
        const gd = K.gd, hl = gd ? [KX + gd.hL[0], KY + gd.hL[1]] : [KX - 0.4, KY + 1.0], hr = gd ? [KX + gd.hR[0], KY + gd.hR[1]] : [KX - 0.3, KY + 1.1];
        // the kettle: off the bench into her far hand, tipped over the cup, and back
        const w = sstep(0, 0.45, t);
        H.potHeld = true;
        pot = [lerp(KREST[0], hr[0], w), lerp(KREST[1], hr[1], w)]; potR = t > 0.45 && t < 2.15 ? 0.55 * (0.5 - 0.5 * Math.cos(2 * PI * (t - 0.4) / 2.4)) : 0;
        // the cup: in her near hand, held out, into the camper's hand, steaming
        // (owner 2026-11-28) the cup sits in his fingers, upright: the hand point is his wrist, so it goes a palm further along the reach
        const c = W.camper, CO = W.dbgCupOff || [0.2, -0.015], hh = c && c.hand ? [S.px + (c.hand[0] + CO[0]) * S.facing, S.py + c.hand[1] + CO[1]] : [S.px + 0.3, S.py + 0.9];
        // ... and, once he is sat, set down on the seat beside him, still steaming (the seat point carried onto the cup's own plane)
        const cs = carry(CUPS[0], CUPS[1], -1.04, 0.25);
        cupP = t < 3.3 ? hl : t < 3.75 ? [lerp(hl[0], hh[0], sstep(3.3, 3.75, t)), lerp(hl[1], hh[1], sstep(3.3, 3.75, t))] : hh;
        H.tea.onBench = false;
        cupA = t < 9.8 ? Math.min(1, t / 0.2) : 0;
        if (t > 1.0 && t < 9.8 && frac(T * 2.5) < dt * 2.5) SP.emit(cupP[0], cupP[1] + 0.12, { n: 1, size: 0.06, up: 0.25, grav: 0.02, vx: 0.05, life: 1.6, alpha: 0.35, grow: 1.6, dz: 0.1 });
        if (t > 3 && !H.teaLine) { H.teaLine = true; notice(S, KX, 3, 0); }
        if (t < 2.6) notice(S, KX, 0.3, 0);
        // (he reaches for the cup, then holds it at his chest: the hand stays where the cup is drawn)
        // (he reaches for the cup and keeps it in his hand, held out over his knees, until he stands)
        if (t > 2.9 && t < 9.6) S.reachT = 0.6;
        if (t > 12.6) H.tea = { t: 99, done: true };
      }
      // (after the tea she keeps the kettle in her far hand: it never floats back to the bench on its own)
      if (H.potHeld && !(H.tea && !H.tea.done)) pot = K.gd ? [KX + K.gd.hR[0], KY + K.gd.hR[1]] : [KX - 0.3, KY + 1.0];
      // her own steaming kettle on the bench; the cup in front of the riders once it is the camper's
      KPROP.s.move(kPot, pot[0], pot[1]); KPROP.s.rot(kPot, potR); KPROP.s.look(kPot, 1);
      if (cupP) { const onB = H.tea.onBench, mine = H.tea.t > 3.6 && !onB, Lc = mine ? CUPL : KPROP, id = mine ? cupK : kCup; if (onB) KPROP.s.move(kCup, CUPS[0], CUPS[1]); else Lc.s.move(id, cupP[0], cupP[1]); Lc.s.look(id, cupA); (mine ? KPROP : CUPL).s.look(mine ? kCup : cupK, 0); }
      else { KPROP.s.look(kCup, 0); CUPL.s.look(cupK, 0); }
      if (!(H.tea && !H.tea.done) && frac(T * 0.6) < dt * 0.6) SP.emit(pot[0] - 0.2, pot[1] - 0.04, { n: 1, size: 0.05, up: 0.2, grav: 0.02, vx: 0.06, life: 1.4, alpha: 0.22, grow: 1.6 });
      // the painted fallback follows the same beats
      keeper.set({ idle: 'kp0', pour: 'kp1', offer: 'kp2', laugh: 'kp3', tie: 'kp3', wave: 'kp5' }[K.clip] || 'kp0');
      if (K.gd) {
        K.gd.update({ dt, clip: K.clip }); K.gd.setWorld(KX, KY, KZ, 1);
        kSp.set(0, K.gd.frame, KX, KY + KF[2], KZ, KF[3] - KF[2], { ax: -KF[0] / (KF[1] - KF[0]), ay: 0, mode: 3, bright: 1, alpha: 1 });
      }
      // ---- the kid goat and Moss
      if (H.kidSt === 0 && S.px > GOATX - 9) { H.kidSt = 1; H.kt = 0; kid.set('gt5'); sfx('cl_kid', { g: 0.4 }); }
      H.kt = (H.kt || 0) + dt;
      if (H.kidSt === 1) { kid.set(frac(H.kt * 0.3) < 0.7 ? 'gt5' : 'gt8'); if (S.px > GOATX + 5 || H.kt > 14) { H.kidSt = 4; kid.set('gt9'); } }
      if (H.kidSt === 2) {
        const kt = H.kt, base = GOATX;
        if (kt < 1.2) kid.set('gt7');
        else if (kt < 2.4) kid.set('gt8');
        else if (kt < 6.2) { const ph = frac((kt - 2.4) / 1.25); kid.set(ph < 0.55 ? 'gt6' : 'gt7'); kid.move(base + sin((kt - 2.4) * 2.6) * 1.1, ridgeY(kid.x) + 0.02 + (ph < 0.55 ? sin(PI * ph / 0.55) * 0.35 : 0)); if (abs(ph - 0.05) < dt) sfx('cl_kid', { g: 0.3, rate: 1 + Math.random() * 0.1 }); }
        else if (kt < 7.5) { kid.set('gt5'); kid.move(lerp(kid.x, base + 1.4, ease(dt, 3)), ridgeY(kid.x) + 0.02); }
        else { H.kidSt = 3; kid.set('gt7'); }
      }
      if (H.kidSt === 3) { kid.move(lerp(kid.x, GOATX + 1.6, ease(dt, 1.5)), ridgeY(kid.x) + 0.02); if (abs(kid.x - GOATX - 1.6) < 0.1) { H.kidSt = 4; kid.set('gt9'); mom.set('gt3'); sfx('cl_goat', { g: 0.4 }); } }
      GL.s.move(ksh, kid.x, ridgeY(kid.x) + 0.02); GL.s.move(gsh, mom.x, ridgeY(mom.x) + 0.02);
      if (H.kidSt < 4) mom.set(frac(T * 0.08) < 0.7 ? 'gt1' : 'gt2');
      // yaks graze, lift their heads, take a step
      const rung = H.ringAt !== undefined ? T - H.ringAt : 99;
      // (at the bell's ring both lift their heads and look)
      yak1.set(rung < 5 || frac(T * 0.05) >= 0.62 ? 'yk0' : 'yk1'); yak2.set(rung < 5.4 || frac(T * 0.06 + 0.4) < 0.5 ? 'yk0' : 'yk1');
      // Moss answers the bell with a howl; a ring of light runs out over the cloud sea below
      if (rung > 0.5 && rung < 3.3) { W.dogIn = { alert: true, howl: true }; H.howling = true; } else if (H.howling) { H.howling = false; W.dogIn = null; }
      { const u = clamp(rung / 3.2, 0, 1); RW.s.move(rwI, BELLX + 4, CT + 0.6); RW.s.size(rwI, 4 + 46 * u, (4 + 46 * u) * 0.22); RW.s.look(rwI, rung < 3.2 ? 0.55 * Math.sin(PI * u) : 0); }
      if (!H.yak && abs(S.px - YAKX) < 6) { H.yak = true; sfx('cl_yak', { g: 0.5 }); }
      // the choughs lift off as we pass (their toes leave the rope or the ridge at that instant), wheel round, and come back down onto
      // the same spot (toes meet it exactly as they land); perched, they ride the rope as it sways
      for (const b of choughs) {
        const P = perchAt(b);
        if (b.st === 0 && S.px > HUTX - 4.5) { b.st = 1; b.t = 0; b.vx = 1.4 + Math.random() * 1.6; b.vy = 1.8 + Math.random() * 1.2; b.x = P[0]; b.y = P[1]; b.z = P[2]; b.flip = false; if (!H.chough) { H.chough = true; sfx('cl_chough', { g: 0.5 }); } }
        if (b.st === 0 || b.st === 3) {
          if (b.pose !== 'sit') { b.pose = 'sit'; chPose(b, 'yk3', 0.57, P[3] ? 0.155 : 0.13, 0.36); }
          b.hop -= dt; if (b.hop < 0) { b.hop = 2 + Math.random() * 5; b.flip = Math.random() < 0.5; b.pose = ''; }
          b.x = P[0]; b.y = P[1]; b.z = P[2];
          CH.s.move(b.sh, P[0], P[1] + 0.01, P[2] + 0.002); CH.s.look(b.sh, P[3] ? 0 : 0.65);
        } else {
          b.t += dt; CH.s.look(b.sh, 0);
          let legs = false;
          if (b.st === 1) {
            b.x += b.vx * dt; b.y += b.vy * dt; b.vy -= dt * 0.6; b.vx += sin(b.t * 0.8 + b.ph) * dt * 0.6; legs = b.t < 0.3;
            if (b.t > 6) { b.st = 2; b.t = 0; b.sx = b.x; b.sy = b.y; }
          } else {
            // home along an arc onto the live perch: at u = 1 the toes are on it
            const u = sstep(0, 3.6, b.t);
            b.x = lerp(b.sx, P[0], u); b.y = lerp(b.sy, P[1], u) + sin(PI * u) * 0.9 * (1 - u); b.z = lerp(b.z, P[2], u);
            b.vx = P[0] - b.sx; legs = u > 0.86;
            if (b.t >= 3.6) { b.st = 3; b.pose = ''; b.x = P[0]; b.y = P[1]; b.z = P[2]; }
          }
          if (b.st !== 3) {
            b.flip = b.vx < 0;
            const fn = legs ? 'yk4' : frac(T * 5 + b.ph) < 0.5 ? 'yk5' : 'yk4';
            const key = fn + (legs ? 'L' : '') + b.flip; if (b.pose !== key) { b.pose = key; legs ? chPose(b, 'yk4', 0.61, 0.03, 0.42) : chPose(b, fn, 0.55, 0.12, 0.42); }
          }
        }
        CH.s.move(b.i, b.x, b.y, b.z);
      }
      // the eagle, circling slowly far out over the cloud sea
      { const a = T * 0.11, ex = 196 + cos(a) * 48, ey = TOPY + 12 + sin(a * 2) * 2.5, fn = frac(T * 0.06) < 0.8 ? 'yk7' : 'yk8';
        EG.s.frame(eagle, F(fn), sin(a) > 0); EG.s.size(eagle, 1.5 * asp(fn), 1.5); EG.s.move(eagle, ex, ey); EG.s.rot(eagle, 0.12 * cos(a)); }
      // the bell
      // the pull rope: from the bell's mouth (swinging with it); while he rings, its end is in his hand
      { const a = bell.a, bl = 0.5 * 0.93, top = [bellHook[0] + bl * Math.sin(a), bellHook[1] - bl * Math.cos(a)];
        let end = [top[0] + 0.03 * sin(T * 1.3), top[1] - BRL];
        const rg = H.ring !== undefined && H.ring >= 0 ? sstep(0.05, 0.3, H.ring) * (1 - sstep(1.35, 1.6, H.ring)) : 0;
        if (rg > 0 && W.camper && W.camper.hand) { const hx = S.px + (W.camper.hand[0] + 0.07) * S.facing, hy2 = S.py + W.camper.hand[1] - 0.02, q = carry(hx, hy2, 0, -1.7); end = [lerp(end[0], q[0], rg), lerp(end[1], q[1], rg)]; }
        for (let k = 0; k < 3; k++) { const u0 = k / 3, u1 = (k + 1) / 3, sg = (u) => 0.04 * Math.sin(PI * u) * (1 - rg); const x0 = lerp(top[0], end[0], u0) + sg(u0), y0 = lerp(top[1], end[1], u0), x1 = lerp(top[0], end[0], u1) + sg(u1), y1 = lerp(top[1], end[1], u1);
          BL.s.move(bellRope[k], x0, y0); BL.s.rot(bellRope[k], Math.atan2(y1 - y0, x1 - x0)); BL.s.size(bellRope[k], Math.hypot(x1 - x0, y1 - y0) + 0.01, 0.065); } }
      // (he steps into place first: his reaching hand meets the rope's end)
      if (H.ring !== undefined && H.ring >= 0 && H.ring < 0.4 && H.ringX !== undefined) { S.px = lerp(S.px, H.ringX, ease(dt, 9)); S.facing = 1; }
      if (H.ring !== undefined && H.ring >= 0) { H.ring += dt; if (H.ring > 0.45 && !H.rang) { H.rang = true; bell.kick(3.2); sfx('cl_bell', { g: 0.36, rev: 0.8 }); S.dogBark = true; S.dogAlert = 3; H.ringAt = T; } if (H.ring > 1.7) { H.ring = -1; H.rang = false; if (H.rung === 1) sfx('cl_eagle', { g: 0.35, rev: 0.6, at: 1.4 }); } }
    }
    // ---- sound beds
    if (audio.ready && !SND.beds) { const a = audio.bed('cl_valley', { rev: 0.05 }), b = audio.bed('cl_cabin', { rev: 0.02 }), c = audio.bed('cl_fog', { rev: 0.1 }), d = audio.bed('cl_ridge', { rev: 0.05 });
      if (a && b && c && d) { SND.beds = { a, b, c, d }; W.keep({ dispose: () => { a.stop(0.6); b.stop(0.6); c.stop(0.6); d.stop(0.6); } }); audio.sfxLoad(['cl_pylon', 'cl_depart', 'cl_doors', 'cl_arrive', 'cl_flags', 'cl_goat', 'cl_kid', 'cl_yak', 'cl_bell', 'cl_pour', 'cl_chough', 'cl_eagle', 'cl_squeak', 'cl_sniff', 'cl_hello', 'cl_laugh', 'cl_tie']); } }
    if (SND.beds) { const B = SND.beds, inC = ST.ph >= 2 && ST.ph <= 4 ? 1 : 0;
      B.a.set(0.55 * (1 - sstep(10, 26, flc * inC)) * (above ? 0 : 1)); B.b.set(inC * (C.v > 0.2 ? 0.55 : 0.25), 0, 2400); B.c.set(0.6 * fogK); const sw = H.burstOn ? sstep(0, 0.8, H.burstT || 0) * (1 - sstep(3, 6.5, H.burstT || 0)) : 0;
      // (the breakout swells the high ridge bed for a few seconds: a lift of ~4 LU over the ride)
      B.d.set(above ? 0.5 * (ST.ph === 5 ? 1 : 0.55) + 2.6 * sw : 0); B.c.set(0.36 * fogK * (1 - 0.7 * sw)); }
    // the captions sit at the top while we ride (at the bottom they lay over the cabin)
    // captions at the top while riding, and over the opening and the ridge walk (at the bottom they sat over the walkers' feet)
    S.capTop = (ST.ph >= 2 && ST.ph <= 4) || (!S.ending && (S.px < 13 || S.px > 170));
    if (!H.capK) { H.capK = true; W.keep({ dispose: () => { S.capTop = false; const h = document.getElementById('hint'); if (h) { h.style.bottom = ''; h.dataset.cl = ''; } } }); }
    // (on a phone on the ridge the controls pill sits up over the sky, off the cloud sea)
    { const h = document.getElementById('hint'), up = S.px > 146 && W.gfx.cam.aspect < 1; if (h && (h.dataset.cl === '1') !== up) { h.dataset.cl = up ? '1' : ''; h.style.bottom = up ? '76%' : ''; } }
  });
}

// ------------------------------------------------------------------ the chapter
export const cloudsDef = {
  id: 'clouds', cardInk: 'brown', num: 'XXII', title: 'Above the Clouds', sub: 'a little red cable car', len: LEN, start: START, min: 1.5, end: END, endKind: 'walk',
  audio: Math.max(0, audio.biomeNames.indexOf('Above the Clouds')), surface: 'wood', seed: 223,
  surfaceAt: (x) => (x < 6 ? 'dirt' : x < 25 ? 'wood' : x < 148 ? 'wood' : 'rock'),
  look: { sunZ: -0.55, key: 0.2, rim: 0.6, rays: 0.4, dof: 0, cir: 0, con: 1.05, vig: 0.32, cook: 0, cookS: 0.05, cookV: [0.006, 0.002], cookC: [0.12, 0.1, 0.04] },
  fade: '#ffe6bc', fadeIn: '#24324e', windAmt: 0.35,
  ground: cloudsGround, cam: cloudsCam,
  // (portrait screens: where the path is held, from the bottom; on the ridge high, so the cloud sea fills the lower part of the screen)
  portraitY: (x) => (x > 146 ? 0.56 : 0.28),
  backPan: (cx) => (cx < SWAPX ? lerp(0.42, 0.55, clamp(cx / 110, 0, 1)) : lerp(0.3, 0.62, clamp((cx - 110) / 140, 0, 1))),
  P: { light: '#ffe2b0', shade: '#1e2a3e', dir: 1,
    pine: ['#18283a', '#284054', '#4a6a74', '#8aa8a0'], leaf: ['#1e3a30', '#2e5a44', '#5a8a5a', '#a8c878'], trunk: ['#2a2420', '#6a5440'],
    rock: ['#3a4450', '#64707a', '#a8b0b0'], grass: ['#2e4a3a', '#4e7a50', '#9ab870'], moss: '#6a8a4a', snow: ['#9fb8d8', '#d8e6f2', '#ffffff'], cloud: ['#fff2dc', '#a8b4c8'] },
  // blue dawn in the valley, brighter as we climb, white in the cloud, the sunrise above it, a gold morning on the ridge
  keys: [
    { at: 0, backTint: [1, 1, 1], top: '#22365e', mid: '#4a6a9a', bot: '#c8a890', sun: [0.92, 0.78], discC: '#ffffff', sunR: 0.0001, glow: 0, sat: 1.02, tint: [0.97, 0.99, 1.05], sunC: '#f2c8a0', fog: '#7c90b4', amb: [0.72, 0.78, 0.94], bloom: 1.0, wind: 0.4, backMix: 0, rays: 0.0, rim: 0.4, key: 0.12, cook: 0 },
    { at: 0.1, backTint: [1, 1, 1], top: '#22365e', mid: '#4a6a9a', bot: '#c8a890', sun: [0.92, 0.78], discC: '#ffffff', sunR: 0.0001, glow: 0, sat: 1.03, tint: [0.98, 0.99, 1.04], sunC: '#f4c8a0', fog: '#8296b8', amb: [0.76, 0.8, 0.94], bloom: 1.0, wind: 0.4, backMix: 0, rays: 0.0, rim: 0.42, key: 0.13, cook: 0 },
    { at: 0.3, backTint: [1, 1, 1], top: '#2a426c', mid: '#5a7aa8', bot: '#d8b49a', sun: [0.92, 0.78], discC: '#ffffff', sunR: 0.0001, glow: 0, sat: 1.04, tint: [0.99, 0.99, 1.03], sunC: '#f6cca4', fog: '#a2b2cc', amb: [0.84, 0.86, 0.96], bloom: 1.02, wind: 0.45, backMix: 0, rays: 0.0, rim: 0.5, key: 0.16, cook: 0 },
    { at: 0.4, backTint: [1, 1, 1], top: '#c8d0d8', mid: '#e0e4e8', bot: '#eef0f0', sun: [0.92, 0.78], discC: '#ffffff', sunR: 0.0001, glow: 0, sat: 0.96, tint: [1.0, 1.0, 1.02], sunC: '#f8e4cc', fog: '#e6eaee', amb: [0.98, 1.0, 1.04], bloom: 1.08, wind: 0.5, backMix: 0, rays: 0.0, rim: 0.3, key: 0.12, cook: 0 },
    { at: 0.445, backTint: [1, 1, 1], top: '#c8d0d8', mid: '#e0e4e8', bot: '#eef0f0', sun: [0.655, 0.57], discC: '#ffffff', sunR: 0.0001, glow: 0, sat: 0.98, tint: [1.02, 1.0, 0.99], sunC: '#ffe8c8', fog: '#f2eee6', amb: [1.04, 1.02, 1.0], bloom: 1.1, wind: 0.5, backMix: 1, rays: 0.0, rim: 0.4, key: 0.16, cook: 0 },
    { at: 0.49, backTint: [1, 1, 1], top: '#3a78c4', mid: '#9cc4e4', bot: '#ffe0b0', sun: [0.655, 0.57], discC: '#fffaf0', sunR: 0.0001, glow: 0, sat: 1.12, tint: [1.04, 1.0, 0.95], sunC: '#ffcc84', fog: '#f4d8b6', amb: [1.04, 0.97, 0.9], bloom: 1.02, wind: 0.5, backMix: 1, rays: 0.8, rim: 1.25, key: 0.55, cook: 0 },
    { at: 0.62, top: '#3a78c4', mid: '#9cc4e4', bot: '#ffe8c0', sun: [0.655, 0.57], discC: '#fffaf0', sunR: 0.0001, glow: 0, sat: 1.1, tint: [1.03, 1.0, 0.96], sunC: '#ffd494', fog: '#ecd8bc', amb: [1.04, 0.99, 0.92], bloom: 1.02, wind: 0.6, backMix: 1, rays: 0.42, rim: 1.0, key: 0.5, cook: 0, backTint: [0.9, 0.9, 0.94] },
    { at: 1, top: '#3a78c4', mid: '#a8cce8', bot: '#fff0d0', sun: [0.655, 0.57], discC: '#fffaf0', sunR: 0.0001, glow: 0, sat: 1.08, tint: [1.02, 1.0, 0.97], sunC: '#ffdca4', fog: '#e4d6c4', amb: [1.03, 1.0, 0.95], bloom: 0.98, wind: 0.6, backMix: 1, rays: 0.32, rim: 0.9, key: 0.48, cook: 0, backTint: [0.88, 0.89, 0.94] },
  ],
  story: [
    { x: 4.5, text: 'Grandpa’s map has a little red box on a line going straight up a mountain. Next to it he wrote: wait for the clouds.', dur: 9 },
    { x: 92, text: 'Then everything went white. Grandpa told me about this part. Just wait, he said.', dur: 8 },
    { x: 127.5, text: 'He was right. Above the clouds the sun was already up, and the whole world was a sea.', dur: 9 },
    { x: 172, text: 'The lady at the hut remembered Grandpa. She said he drank three cups of her tea and still didn’t want to go down.', dur: 9 },
    { x: 234, text: 'Grandpa says you can hear this bell all the way down in the valley. I rang it so he’d know we’re on our way.', dur: 9 },
  ],
  build: cloudsBuild,
};
