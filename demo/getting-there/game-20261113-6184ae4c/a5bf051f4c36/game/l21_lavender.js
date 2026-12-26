;(function(){try{if(typeof window==='undefined')return;window.__nexoraSrc=window.__nexoraSrc||{q:[],reg:function(c,g,s,n){this.q.push(['reg',c,g,s,n]);},regObj:function(g,n){this.q.push(['obj',g,n]);},block:function(){return false;}};window.__nexoraSrcBlock=function(c){try{return !!(window.__nexoraSrc&&window.__nexoraSrc.block&&window.__nexoraSrc.block(c));}catch(e){return false;}};window.__nexoraSpeedMul=window.__nexoraSpeedMul||function(v){try{if(window.__nexoraSrcBlock('speed')&&typeof v==='number'&&isFinite(v)&&v>0&&v<1000){window.__nexoraSpeedMulAt=Date.now();return v*((window.__NEXORA_MOD_CONFIG__||{}).speedMultiplier||1.5);}}catch(e){}return v;};}catch(e){}})();
// Chapter: Lavender Hills (lavender). A summer afternoon going gold, in lavender country.
// The first part is ridden: the camper pedals an old cream step-through bicycle down a dusty lane, Moss sitting in the wicker basket on its
// front rack, ears blown back, nose up into the wind. Through the lavender rows past the beehives and a lavender picker (a gust takes her
// straw hat and drops it on Moss's head: hand it back), up through sunflowers taller than the camper, past the stone windmill on the
// crest, then freewheeling down the long hill as a gust rolls across the whole lavender valley toward us, every stem bending in one
// travelling wave, petals and bees lifting (the signature). At the foot of the hilltop village the bicycle is parked by the gate and the
// second part is walked: up the lane into the village fair (honey, lavender, bread, an accordion, an old couple dancing, a picnic).
// Warm moments: the picker's hat; Moss sneezing in the lavender with a bee that will not leave him alone; helping the beekeeper lift a
// hive lid (the bees swirl up, he shows the comb); the miller's flour sack that gets away from him.
// The bicycle is painted cut-outs carried in the camper's own 3D frame (chars3d.js s.bike.parts: wheels and cranks turning with the
// ground speed, the body hiding the far crank and covering the near one), the legs on the pedals (s.bike), the hands on the grips.
// Engine hooks used (all gated on this chapter): W.drive (main.js: the bicycle sets S.vel), def.rideHint (main.js: the riding controls),
// W.camIn {speed: 0, bike, reachUp, lookAt, wind}, W.dogCtl / W.dogIn {nose, sneeze, wind} (Moss in the basket), S.camRot / S.dogRot
// (the bicycle pitching on the hills), gfx U.uWave / U.uWaveD (the gust front bending every swaying sprite as it passes).
import * as PT from './paint.js';
import { THREE, U, Sprites } from './gfx.js';
import { CAMZ } from './world.js';
import { audio } from './audio.js';
import { banks, bokeh } from './kit.js';
import { touch, notice } from './life.js';
const { v3 } = PT;
const sin = Math.sin, cos = Math.cos, abs = Math.abs, PI = Math.PI, clamp = (v, a, b) => (v < a ? a : v > b ? b : v), lerp = (a, b, t) => a + (b - a) * t;
const sm = (t) => t * t * (3 - 2 * t), sstep = (a, b, x) => sm(clamp((x - a) / (b - a), 0, 1)), ease = (dt, r) => 1 - Math.exp(-dt * r), frac = (x) => x - Math.floor(x);

// ------------------------------------------------------------------ the layout (metres along the road)
const LEN = 300, START = 5, END = 293;
const UP0 = 42, CREST0 = 98, CREST1 = 112, DOWN1 = 168, GATE = 204, LANE1 = 232;
const PKX = 37, MILLX = 105, DONKX = 84, HIVEX = 240, SACKX = 266, SNZX = 216;
export function lavGround(x) {
  return 0.22 * sin(x * 0.11 + 0.4) * (1 - sstep(30, 46, x)) + 3.0 * sstep(UP0, CREST0, x) - 7.0 * sstep(CREST1, DOWN1, x)
    + 0.12 * sin(x * 0.07) * sstep(170, 190, x) * (1 - sstep(195, 203, x)) + 4.4 * sstep(GATE + 2, LANE1, x);
}
const g = lavGround;
const slopeAt = (x) => (g(x + 0.46) - g(x - 0.46)) / 0.92;

// ------------------------------------------------------------------ the bicycle (art/lavender/bkframe.png, its meta: hubs, bottom bracket, saddle, grips, rack)
// sized to the camper (his legs are 0.62 m): BS metres a picture pixel, the hubs BR over the road; character space x 0 is midway between the hubs
const BS = 0.00054, BR = 480 * BS, BX = (px) => (px - 1400) * BS, BY = (py) => (1385 - py) * BS + BR;
const BK = { rear: [BX(548), BR], front: [BX(2252), BR], bb: [BX(1248), BY(1447)], seat: [BX(950), BY(535)], grip: [BX(1570), BY(205)], gripF: [BX(1665), BY(120)], rack: [BX(2170), BY(800)] };
const CR = 0.13, DEV = 3.3;                         // crank length (m); metres the bicycle rolls for one turn of the cranks
const ARM0 = Math.atan2(-478, 105);                 // the crank arm's own direction in its picture (pivot -> pedal end)
const pedPitch = (a) => -0.08 + 0.17 * sin(a + 0.3); // the pedal follows the foot (chars3d's ankling)
const BASK = { w: 0.6, dx: 0.07, dy: -0.04 };       // the basket on the front rack: width (m), its centre over the rack, its bottom
const VMAX = 3.6, MOSS_K = 0.76;                                   // pedalling on the flat (m/s)

// ------------------------------------------------------------------ state the def's hooks read (one chapter at a time)
const V = { W: null, ride: true, a: 0, wa: 0, push: 0, down: 1, off: 0, w: 1, pedal: false, still: 0, dis: null, auto: null, gust: null, vis: 1, focus: null };
// the lead main.js will actually use this frame (its clamp keeps the walker inside a narrow frame), so a shift (dx) lands where meant
function leadNow(S, zoom) { const c = V.W.gfx.cam, hw = (z) => CAMZ * z * Math.tan(c.fov * PI / 360) * c.aspect, nz = Math.max(1, 4.5 / hw(1)), m = 0.45 * hw((S.zoom || zoom) * nz); return clamp(S.lead || 0, -m, m); }
function lavCam(x) {
  const asp = V.W && V.W.gfx ? V.W.gfx.cam.aspect : 1.7, tall = asp < 1, S = V.W && V.W.S;
  // the fair's moments (the hive, the sack): in close, centred between the camper and the one he helps
  if (V.focus) { const z = tall ? 0.48 : V.focus.z || 0.8; return { zoom: z, lift: tall ? -0.45 : V.focus.lift !== undefined ? V.focus.lift : -0.15, dx: S ? V.focus.c - x - leadNow(S, z) : 0 }; }
  if (x < 8) return tall ? { zoom: 0.62, lift: -0.3 } : { zoom: 0.86, lift: 0.5 };   // the opening: in close on the pair, then out over the rows
  if (x < 14) return tall ? { zoom: 0.8, lift: 0.3 } : { zoom: 1.04, lift: 0.85 };
  if (x > CREST0 - (tall ? 12 : 6) && x < CREST1 + 9) return tall ? { zoom: 1.3, lift: 1.6, dx: S ? MILLX + 0.4 - x - leadNow(S, 1.3) : 0 } : { zoom: 1.15, lift: 1.3 };  // the crest: the whole windmill, its sails in frame with margin
  // freewheeling down: close on the riders, the valley and the gust behind them; on a phone the frame leads the bicycle by as much as
  // the camera's follow lags at speed, so the whole bicycle, Moss and the camper's face stay in the middle of the narrow frame
  if (x >= CREST1 + 9 && x < DOWN1 - 6) return tall ? { zoom: 0.66, lift: -0.12, dx: S ? clamp(0.45 - leadNow(S, 0.66) + (S.vel || 0) / 1.5, -1.5, 3.5) : 0 } : { zoom: 0.5, lift: -0.78 };
  if (x > GATE - 8 && x < GATE + 3) return tall ? { zoom: 0.6, lift: -0.3 } : { zoom: 0.84, lift: 0.2 };     // parking by the gate
  if (x > END - 14) return { zoom: 1.1, lift: 0.8 };                      // the view at the end of the square
  if (x > GATE) return tall ? { zoom: 0.66, lift: -0.3 } : { zoom: 0.92, lift: 0.3 };   // the fair (a phone frame closer and lower: the people, not the sky)
  return tall ? { zoom: 0.6, lift: -0.5 } : { zoom: 0.88, lift: 0.3 };   // the ride (a phone frame closer: the riders and Moss, not a speck)
}

// ------------------------------------------------------------------ painted people: poses of one figure, lined up by their feet; a pose change cross-fades
function figure(W, L, poses, x, y, o = {}) {
  // o.flips: a flip per pose (the dancers keep their sides); o.ks: a scale per pose (poses painted on another sheet);
  // o.squeeze [amount, rate]: the accordion's bellows; o.step [metres, rate]: the dancers stepping to and fro
  const fl = !!o.flip, ref = W.man.meta[poses[0]].oh, K = (o.h || 1.72) / (o.refOh || ref);
  if (o.shadow !== false) L.put('shadow', x + (o.sdx || 0), y + 0.02, 0.13, { w: o.sw || 0.75, ay: 0.5, mode: 3, alpha: 0.45, dz: o.dz });
  const sz = [], ids = poses.map((n, i) => { const m = W.man.meta[n], h = m.oh * (o.ks ? o.ks[i] : K), ft = m.foot, f1 = o.flips ? !!o.flips[i] : fl; sz.push([h * W.F(n).aspect, h]); return L.put(n, x, y - 0.02, h, { ax: f1 ? 1 - ft : ft, ay: 0, flip: f1, root: 0.02, alpha: i ? 0 : 1, dz: o.dz, bright: o.bright || 1 }); });
  // always ONE opaque painting (never two cross-fading, which ghosts): a pose change is a small dip, the painting swapped at the bottom
  // of it, and a spring back up; between changes the figure breathes and its weight sways a little, so nobody stands frozen
  const f = { cur: 0, vis: 0, a: 1, ids, x, y, ht: 9, ph: Math.random() * 7 };
  f.set = (i) => { if (i === f.cur) return; f.cur = i; f.ht = 0; };
  f.alpha = (a) => { f.a = a; ids.forEach((id, j) => L.s.look(id, j === f.vis ? a : 0)); };
  W.ticks.push((S, dt, T) => {
    f.ht += dt; const G = 0.085;
    if (f.vis !== f.cur && f.ht >= G) { L.s.look(ids[f.vis], 0); f.vis = f.cur; L.s.look(ids[f.vis], f.a); }
    const dip = f.ht < G ? 0.055 * sm(f.ht / G) : 0.055 * Math.exp(-(f.ht - G) * 9) * cos((f.ht - G) * 21);
    const br = 1 + 0.006 * sin(T * 1.75 + f.ph) * (o.breath !== undefined ? o.breath : 1), sw = (o.sway !== undefined ? o.sway : 1) * 0.011 * sin(T * 0.62 + f.ph) * (fl ? -1 : 1);
    const sq = o.squeeze ? 1 + o.squeeze[0] * sin(T * o.squeeze[1] + f.ph) : 1;
    L.s.size(ids[f.vis], sz[f.vis][0] * (1 + dip * 0.35) * sq, sz[f.vis][1] * (1 - dip) * br * (2 - sq) ** 0.25); L.s.rot(ids[f.vis], sw);
    if (o.step) L.s.move(ids[f.vis], x + o.step[0] * sin(T * o.step[1] + f.ph), y - 0.02 + 0.012 * abs(sin(T * o.step[1] * 2 + f.ph)));
  });
  return f;
}

// ------------------------------------------------------------------ bees: painted, buzzing (two wing frames), each going after its own target
class Bees {
  constructor(W, z, n, page, sk = 1) {
    this.W = W; this.L = W.layer(z, { cap: n, dynamic: true, page }); this.b = [];
    for (let i = 0; i < n; i++) this.b.push({ i: this.L.put('an10', 0, -99, 0.11, { ax: 0.5, ay: 0.5, alpha: 0 }), x: 0, y: -99, z, vx: 0, vy: 0, a: 0, ta: 0, ph: Math.random() * 9, fl: 0, tgt: null, s: (0.13 + Math.random() * 0.03) * sk, fr: 0, sp: 1 });
    W.ticks.push((S, dt, T) => this.tick(dt, T));
  }
  // tgt(T, b) -> [x, y, z] where it wants to be; the bee wobbles round it
  send(k, tgt, o = {}) { const b = this.b[k]; b.tgt = tgt; b.ta = o.alpha !== undefined ? o.alpha : 1; b.sp = o.sp || 1; if (o.s) b.s = o.s; if (o.at) { b.x = o.at[0]; b.y = o.at[1]; b.z = o.at[2]; b.vx = b.vy = 0; } return b; }
  tick(dt, T) {
    const s = this.L.s;
    for (const b of this.b) {
      if (!b.tgt && b.a <= 0.001) continue;
      b.a = lerp(b.a, b.tgt ? b.ta : 0, ease(dt, 4));
      if (b.tgt) {
        const t = b.tgt(T, b), wx = sin(T * 3.1 + b.ph) * 0.18 + sin(T * 7.3 + b.ph * 2) * 0.05, wy = sin(T * 2.3 + b.ph * 1.7) * 0.12 + sin(T * 9.1 + b.ph) * 0.03;
        const ax = (t[0] + wx - b.x) * 14 * b.sp - b.vx * 4.2, ay = (t[1] + wy - b.y) * 14 * b.sp - b.vy * 4.2;
        b.vx += ax * dt; b.vy += ay * dt; b.z = lerp(b.z, t[2], ease(dt, 3));
      }
      b.x += b.vx * dt; b.y += b.vy * dt;
      if (abs(b.vx) > 0.15) b.fl = b.vx < 0;
      b.fr = frac(T * 26 + b.ph) < 0.5 ? 0 : 1;
      s.frame(b.i, this.W.F(b.fr ? 'an11' : 'an10'), b.fl); s.size(b.i, b.s * (b.fr ? 1.28 : 0.98), b.s); s.move(b.i, b.x, b.y, b.z); s.rot(b.i, clamp(b.vy * 0.15, -0.5, 0.5) * (b.fl ? -1 : 1)); s.look(b.i, b.a);
    }
  }
}

// ------------------------------------------------------------------ small painted motes (petals, florets, flour) with their own depth and drift
class Motes {
  constructor(W, z, cap, page) {
    this.W = W; this.L = W.layer(z, { cap, dynamic: true, page }); this.p = []; this.k = 0; this.live = 0;
    for (let i = 0; i < cap; i++) this.p.push({ i: this.L.put('bt13', 0, -99, 0.05, { ax: 0.5, ay: 0.5, alpha: 0 }), life: 1, max: 1 });
    W.ticks.push((S, dt, T) => { if (this.live) this.tick(dt, T); });
  }
  emit(x, y, z, o = {}) {
    const R = Math.random, p = this.p[this.k++ % this.p.length], nm = o.names[(R() * o.names.length) | 0], f = this.W.F(nm);
    Object.assign(p, { x, y, z, vx: (o.vx || 0) + (R() - 0.5) * (o.vs || 0.6), vy: (o.up || 0.8) * (0.5 + R()), vz: (o.vz || 0) * (0.5 + R()), life: 0, max: (o.life || 3) * (0.7 + R() * 0.6), s: (o.size || 0.06) * (0.7 + R() * 0.6), asp: f.aspect, rot: R() * 6, sp: (R() - 0.5) * (o.spin || 6), g: o.grav !== undefined ? o.grav : -0.35, ph: R() * 9, wob: o.wob || 0.5, a: o.alpha || 1, drag: o.drag || 0.6, tb: o.tumble !== undefined ? o.tumble : 1, gr: o.grow || 1 });
    this.L.s.frame(p.i, f, R() < 0.5); this.live = 1;
  }
  tick(dt, T) {
    const s = this.L.s; let any = 0;
    for (const p of this.p) {
      if (p.life >= p.max) continue; p.life += dt; const u = Math.min(1, p.life / p.max); any = 1;
      p.vy += p.g * dt; p.vx *= 1 - dt * p.drag; p.vy *= 1 - dt * p.drag * 0.6;
      p.x += (p.vx + sin(T * 2.1 + p.ph) * p.wob) * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.rot += p.sp * dt;
      const fl = 1 - p.tb * 0.45 * (1 - abs(sin(T * 5 + p.ph))), sz = p.s * (1 + (p.gr - 1) * u);   // tumbling: the petal turns edge-on and back
      s.move(p.i, p.x, p.y, p.z); s.size(p.i, sz * p.asp * fl, sz); s.rot(p.i, p.rot); s.look(p.i, u >= 1 ? 0 : p.a * Math.min(1, u * 6) * (1 - u * u));
    }
    this.live = any;
  }
}


// ------------------------------------------------------------------ the beekeeper and the miller: Tripo models rigged in Blender, with clips
// (art/lavender/keeper.glb: idle, lift, aside, comb, wave; miller.glb: carry, trip, empty, take, laugh; artgen/char3d/lavender/), rendered
// like the gondolier: the body in one picture, the near hand again in a second picture drawn over what he holds (so the lid, the comb and
// the sack lie in his hands, never pasted over his fingers)
const NSRC = {};
async function loadNPC(W, name) {
  let C3; try { C3 = await import('./chars3d.js'); } catch (e) { console.warn('lavender: chars3d missing', e); return null; }
  if (!C3.ART3D.renderer) C3.ART3D.renderer = W.gfx.r;
  if (!NSRC[name]) {
    const { GLTFLoader } = await import('../vendor/GLTFLoader.js');
    let gl = null;
    for (let i = 0; i < 5 && !gl; i++) { try { gl = await new GLTFLoader().loadAsync('art/lavender/' + name + '.glb' + (i ? '?r=' + i : '')); } catch (e) { await new Promise((r) => setTimeout(r, 300 * (i + 1))); } }
    if (!gl) { console.warn('lavender: ' + name + '.glb missing'); return null; }
    NSRC[name] = C3.prep3D(gl); NSRC[name].clips = gl.animations;
  }
  return { C3, src: NSRC[name] };
}
const NF = [-0.95, 0.95, -0.08, 2.12], NS = 250, NK = 1.15;   // NK: the rigged pair drawn 15 % up (they stand 1.35 m behind the camper; at 1.0 they read shorter than him)     // their render frame (m) and pixels a metre
function npcClass(C3) {
  return class NPC3D extends C3.Actor3D {
    constructor(src, yaw) {
      super();
      this.setup(src, Math.round((NF[1] - NF[0]) * NS / 2) * 2, Math.round((NF[3] - NF[2]) * NS), NS, Math.round(-NF[0] * NS), Math.round(NF[3] * NS));
      this.setPivot(0, 0); this.yaw = yaw;
      this.mixer = new THREE.AnimationMixer(this.rig.root); this.act = {}; this.dur = {};
      for (const c of src.clips) { const a = this.mixer.clipAction(c); a.play(); a.setEffectiveWeight(0); a.timeScale = 0; this.act[c.name] = a; this.dur[c.name] = c.duration; }
      this.bone = {}; this.rig.mesh.skeleton.bones.forEach((b) => { this.bone[b.name] = b; });
      this.cur = null; this.prev = null; this.t = 0; this.pt = 0; this.fade = 1; this.fd = 0.3; this.loop = true; this.ploop = true; this.gL = [0, 1]; this.gR = [0, 1]; this.v = new THREE.Vector3();
      this.props = {}; this.holdKey = null; this.holdMode = 'mid'; this.gL3 = new THREE.Vector3(); this.gR3 = new THREE.Vector3();
      this.play(src.clips[0].name); this.update(0);
    }
    // something held: a painted cut-out standing in his own 3D picture between his hands (the near hand in front of it, the far hand
    // behind it, by depth), so nothing is ever pasted over his fingers
    addProp(key, tex, w, h) { let geo;try{__nexoraSrc.regObj(function(){return geo;},'geo');}catch(e){}geo=new THREE.PlaneGeometry(w, h), m = new THREE.Mesh(geo, C3.makeMat({ map: tex, flat: 2, blend: true, ...this.sh })); m.visible = false; m.renderOrder = 2; m.frustumCulled = false; this.scene.add(m); this.trash.push(geo, m.material); this.props[key] = m; }
    hold(key, mode) { this.holdKey = key || null; this.holdMode = mode || 'mid'; for (const k in this.props) this.props[k].visible = k === this.holdKey; }
    // a clip: looping, or played once and held on its last frame (o.loop false); o.at (0..1) starts it part-way; a 0.3 s blend from the last one
    play(name, o = {}) {
      if (!this.act[name] || (name === this.cur && !o.again)) return;
      if (this.cur) { this.prev = this.cur; this.pt = this.ct(); this.ploop = this.loop; }
      this.cur = name; this.loop = o.loop !== undefined ? o.loop : true; this.t = (o.at || 0) * this.dur[name]; this.fade = this.prev ? 0 : 1; this.fd = o.fade || 0.3;
    }
    ct() { const d = this.dur[this.cur]; return this.loop ? this.t % d : Math.min(this.t, d - 1e-4); }
    get u() { return this.cur ? Math.min(1, this.t / this.dur[this.cur]) : 0; }
    update(dt) {
      this.t += dt; this.fade = Math.min(1, this.fade + dt / this.fd);
      const w = this.fade * this.fade * (3 - 2 * this.fade);
      for (const k in this.act) { const a = this.act[k]; a.setEffectiveWeight(k === this.cur ? w : k === this.prev ? 1 - w : 0); }
      this.act[this.cur].time = this.ct(); if (this.prev && w < 1) this.act[this.prev].time = this.pt;
      this.mixer.update(0);
      this.pivot.rotation.set(0, this.yaw, 0);
      this.scene.updateMatrixWorld(true);
      const gp = (b, o, o3) => { if (!b) return; o3.set(0, 0, 0); b.localToWorld(o3); o[0] = o3.x; o[1] = o3.y; };
      gp(this.bone.grip_L, this.gL, this.gL3); gp(this.bone.grip_R, this.gR, this.gR3);
      const pm = this.holdKey && this.props[this.holdKey];
      if (pm) { if (this.holdMode === 'L') pm.position.set(this.gL3.x, this.gL3.y - 0.06, this.gL3.z - 0.09); else { pm.position.copy(this.gL3).add(this.gR3).multiplyScalar(0.5); if (this.holdKey === 'comb') pm.position.z -= 0.07; } }   // (owner r14: the comb sits just behind his fingers, never through them)
      this.draw();
    }
  };
}

// ------------------------------------------------------------------ build
async function lavBuild(W) {
  const R = W.R, rnd = (a, b) => a + R() * (b - a), EX = {};
  Object.assign(V, { W, ride: true, a: -0.6, wa: 0, push: 0, down: 1, off: 0, w: 1, pedal: false, still: 1, dis: null, auto: null, gust: null, vis: 1, gustDone: false });
  W.camIn = null; W.dogIn = null;
  { const qx = +(new URLSearchParams(location.search).get('x') || 0); if (qx > GATE + 0.5) Object.assign(V, { ride: false, w: 0, vis: 0 }); }
  await W.loadArt('lavender');
  const npcLoad = Promise.all([loadNPC(W, 'keeper'), loadNPC(W, 'miller')]);   // the models load while the scene is put together
  W.common();
  // ---- art onto atlas pages: 1 the lavender and the small bits, 2 sunflowers, trees, the windmill and the village, 3 people, animals,
  // the fair, the bicycle; 4 the long far strips
  for (let i = 0; i < 12; i++) W.art('la' + i, 300, { leaf: i === 3 ? 0.6 : undefined });
  for (let i = 0; i < 6; i++) W.art('lf' + i, 420);
  for (const n of ['bt0', 'bt1', 'bt2', 'bt3', 'bt4', 'bt5', 'bt6', 'bt7', 'bt8', 'bt9', 'bt10', 'bt17']) W.art(n, 200);
  for (const n of ['bt11', 'bt12', 'bt13', 'bt14', 'bt15', 'bt16']) W.art(n, 0);
  W.def('dust', 48, 48, (c, w, h) => PT.softDot(c, w, h, '#ead6b0', 0.85));
  W.def('flour', 48, 48, (c, w, h) => PT.softDot(c, w, h, '#fbf6ec', 0.9));
  await W.breathe();
  for (let i = 0; i < 8; i++) W.art('sf' + i, 520, { page: 2 });
  for (let i = 0; i < 4; i++) W.art('tr' + i, 640, { page: 2, leaf: 0.5 });
  for (let i = 4; i < 10; i++) W.art('tr' + i, 420, { page: 2, leaf: i === 9 ? -0.5 : 0.7 });
  for (let i = 0; i < 6; i++) W.art('vg' + i, i === 2 ? 760 : i === 4 ? 300 : 560, { page: 2 });
  W.art('mt0', 860, { page: 2 }); W.art('ms0', 640, { page: 2 });
  await W.breathe();
  const PEOPLE = ['pa0', 'pa1', 'pa2', 'pa4', 'pa5', 'pa6', 'pb0', 'pb1', 'pb2', 'pb3', 'pb4', 'pb5', 'pb6', 'pb7', 'pc0', 'pc1', 'pc2', 'pc3', 'pc4', 'pc5', 'pc7', 'pk0', 'pk1', 'pk2', 'pk3', 'pk5', 'pk7'];
  for (const n of PEOPLE) W.art(n, 330, { page: 3 });
  for (let i = 0; i < 15; i++) W.art('an' + i, i === 10 || i === 11 ? 90 : 210, { page: 3 });
  for (let i = 0; i < 10; i++) W.art('fa' + i, 380, { page: 3 });
  for (const [n, h] of [['eh0', 360], ['eh1', 150], ['eh2', 200], ['eh3', 300]]) W.art(n, h, { page: 3 });   // the open hive and its lid, a torn sheet, the baker's cyclist
  W.art('bb1', 300, { page: 3 });
  W.art('bkframe', 640, { page: 3 }); W.art('bkwheel', 260, { page: 3 }); W.art('bkring', 90, { page: 3 }); W.art('bkarm', 90, { page: 3 }); W.art('bkpedal', 40, { page: 3 });
  // the basket's near wall alone (everything above its near rim cut away): drawn over Moss, so he sits IN it
  { const im = W.imgs.bb1, RIM = [[0, 58], [60, 72], [150, 88], [300, 97], [465, 100], [630, 98], [780, 90], [870, 72], [930, 42]];
    W.def('bbFront', 520, 300, (c, w, h) => { c.drawImage(im, 0, 0, w, h); const k = w / 930; c.globalCompositeOperation = 'destination-out'; c.filter = 'blur(1.2px)'; c.beginPath(); c.moveTo(-4, -4); for (const [x, y] of RIM) c.lineTo(x * k, (y + 4) * k); c.lineTo(w + 4, -4); c.closePath(); c.fill(); }, 1, 3); }
  await W.breathe();
  for (let i = 0; i < 4; i++) W.art('st' + i, 0, { page: 4 });
  // the far rows on the hills (their rows follow the hills; soft edges, so neighbouring pieces blend), the fair's bunting and lights
  W.art('fr0', 0, { page: 4 }); W.art('fr1', 0, { page: 4 });
  for (let i = 0; i < 5; i++) W.art('wr' + i, 0, { page: 4 });   // painted wind ribbons (the gust's visible air)
  for (const n of ['ed0', 'ed1', 'ed2', 'eb0']) W.art(n, 170, { page: 4 });
  // the enriching people and things: harvest crew, distillery, diners, the bench, bicycles at the gate, tractor, buzzard, washing
  // (each on the page of the layer it shares with older art: a layer draws from one atlas page)
  for (const [n, h, pg] of [['ec0', 420, 4], ['ea0', 150, 4], ['ea4', 150, 4], ['ea2', 220, 4], ['ew0', 240, 2], ['ec1', 300, 3], ['ec3', 330, 3], ['ec4', 330, 3], ['ec5', 260, 3], ['ec6', 240, 3], ['ea3', 280, 3], ['ea5', 260, 3], ['ea6', 240, 3], ['eb1', 330, 3], ['eb2', 330, 3], ['eb3', 160, 3], ['eb4', 150, 3], ['ef0', 420, 2], ['ef1', 300, 2], ['ef2', 200, 3], ['ef3', 300, 3], ['ef4', 300, 3], ['ef5', 260, 3], ['ef6', 130, 3], ['ef7', 120, 3], ['ef8', 260, 3], ['eg0', 120, 3], ['eg1', 100, 3], ['eg2', 110, 3], ['eg3', 80, 3], ['eg4', 70, 3], ['eg5', 90, 3], ['eg6', 80, 3], ['eg7', 80, 3], ['eg8', 80, 3], ['eg9', 120, 4], ['eg10', 120, 3]]) W.art(n, h, { page: pg });
  await W.breathe();
  const F = (n) => W.F(n), asp = (n) => F(n).aspect;

  // ================================================================ sky, far hills, the far village (the painted backdrop)
  W.backdrop({ a: W.tex.back, b: W.tex.back, aspect: W.man.back.back[0] / W.man.back.back[1], sun: [0.68, 0.62], zoom: 1.06, vo: 0.04, sky: [0.7, 0.98, 0.006, 0.01], haze: [0.36, 0.5, 0.06, 0] });
  W.toFront();
  const fill = (z, fn, top, bot, fog, x0, x1, o = {}) => W.ridge({ z, fn, x0, x1, top: v3(top), bot: v3(bot), gradH: 6, fog, grain: 0.06, ns: 0.03, gtex: W.tex.soil, gtexS: 0.06, gdark: 0.45, edge: 0.25, ...o });
  const strip = (L, name, x0, x1, h, yFn, o = {}) => { let k = 0; for (let x = x0; x < x1; k++) { const w = h * asp(name); L.put(name, x + w / 2, yFn(x + w / 2) - h * (o.sink || 0.2), h * (0.97 + R() * 0.06), { flip: k % 2 === 1, root: o.root || 0.04, bright: (o.bright || 1) * (0.95 + R() * 0.08) }); x += w * (o.step || 0.74); } };
  W.sunGlow(-60, 46, 0.045);
  W.mist(-80, -6, 10, { alpha: 0.07, scale: 0.01, speed: 0.004, glow: 0.3 });
  // ---------------- far: olive groves and lavender rows on the far slopes, a sunflower field by the windmill hill
  const fFar = (k, o) => (x) => g(x) * k + o;
  { const z = -62, fn = fFar(0.86, 0.9); fill(z - 0.5, (x) => fn(x) - 0.1, '#a98fb4', '#8a7aa0', 0.4, -60, LEN + 60); const L = W.layer(z, { fog: 0.38, cap: 40, page: 4 }); EX.st2L = L; strip(L, 'st2', -60, LEN + 60, 5.2, fn, { sink: 0.3 }); }
  { const z = -46, fn = fFar(0.9, 0.3); fill(z - 0.5, (x) => fn(x) - 0.1, '#9a7cb0', '#6e5a8c', 0.3, -50, LEN + 50); const L = W.layer(z, { fog: 0.28, cap: 60, page: 4 }); EX.frL = L;
    // overlapping pieces with feathered sides and bottoms: no box edges, the rows always running along the hills
    let k = 0; for (let x = -50; x < LEN + 50; k++) { const n = 'fr' + (k % 2), h = 6.0 * (0.96 + R() * 0.08), w = h * asp(n); L.put(n, x + w / 2, fn(x + w / 2) - h * 0.56, h, { root: 0.04, bright: 0.95 + R() * 0.06 }); x += w * 0.66; } }
  { const L = W.layer(-70, { fog: 0.3, cap: 1, dynamic: true, page: 4 }); EX.bl = { L, i: L.put('eg9', 92, 26, 2.6, { root: 0 }) }; }   // a far balloon (drawn before everything nearer)
  { const L = W.layer(-44.2, { fog: 0.26, cap: 4, page: 4 }), fn = fFar(0.9, 0.3); for (const [x, n] of [[296, 'fr0'], [307, 'fr1'], [316, 'fr0']]) { const h = 2.6, w = h * asp(n); L.put(n, x, fn(x) - 0.95, h, { root: 0.04 }); } }   // (rows in front of the far mills' feet)
  // the haze band: far rows on the nearer hills (so the middle distance carries fields, not a flat sheet)
  { const z = -34, fn = fFar(0.95, 0.05), L = W.layer(z, { fog: 0.24, cap: 60, page: 4 }); let k = 0; for (let x = -40; x < LEN + 40; k++) { const n = 'fr' + ((k + 1) % 2), h = 4.6 * (0.96 + R() * 0.08), w = h * asp(n); L.put(n, x + w / 2, fn(x + w / 2) - h * 0.58, h, { root: 0.04, bright: 0.97 + R() * 0.05 }); x += w * 0.64; } }
  // two far windmills on the hills past the village: their sails turning in the gold light at the end of the day
  const FM = W.layer(-44.5, { fog: 0.24, cap: 6, dynamic: true, page: 2 }), fmS = [];
  for (const [x, h] of [[298, 5.2], [309, 4.6]]) { const y = fFar(0.9, 0.3)(x) - 1.0; FM.put('mt0', x, y, h, { root: 0.02, bright: 1.05 }); const mw = h * asp('mt0'); fmS.push(FM.put('ms0', x + (0.657 - 0.5) * mw, y + (1 - 0.129) * h, h * 0.95, { ax: 0.5, ay: 0.5, root: 0, bright: 1.12 })); }
  W.mist(-30, -2, 6, { alpha: 0.06, scale: 0.02, speed: 0.007, glow: 0.35 });
  await W.breathe();
  // ---------------- the field's middle depths: lavender rows down the slopes, sunflowers by the windmill hill, poplars and cypresses
  const SUNF = (x) => x > 48.5 && x < 95.5;                                   // where the field is sunflowers
  // the windbreak, the farm's olives and the cypress pairs: built with the rows (each between the row behind it and the row in front),
  // so the nearer rows hide their painted soil, and a few lavender bushes in front of each foot
  const treesFar = () => {
  { const L = W.layer(-24.5, { fog: 0.24, cap: 60, page: 2 });
    for (const [a, b] of [[14, 30], [124, 136], [180, 198]]) for (let x = a; x < b; x += rnd(1.5, 2.4)) L.put('tr' + ((R() * 4) | 0), x, g(x) - 1.0, rnd(9, 12.5), { flip: R() < 0.5, sway: 0.006, root: 0.05 });
    EX.tb24 = []; for (const [a, b] of [[14, 30], [124, 136], [180, 198]]) for (let x = a; x < b; x += 0.9) EX.tb24.push(x); EX.tb24.push(133.5, 147);
    L.put('vg0', 140, g(140) - 0.3, 6.2, { root: 0.03, bright: 0.95 }); L.put('tr4', 133.5, g(133.5) - 0.85, 5.4, { sway: 0.008, root: 0.05 }); L.put('tr4', 147, g(147) - 0.8, 5.0, { sway: 0.008, root: 0.05, flip: true }); }
  { const L = W.layer(-24.2, { fog: 0.22, cap: 320 }); for (const x0 of EX.tb24) for (let k = -2; k <= 2; k++) { const x = x0 + k * 0.42 + rnd(-0.1, 0.1), n = 'la' + [0, 2, 4, 5, 6, 7][(R() * 6) | 0], h = rnd(0.7, 0.9); L.put(n, x, g(x) - 0.12, h, { flip: R() < 0.5, sway: 0.03, root: 0.2 }); } }   // (the trees' painted soil under rows of lavender)
  };
  const treesMid = () => {
  { const L = W.layer(-13.2, { fog: 0.12, cap: 30, page: 2 }); for (const x of [6, 9, 60, 63.5, 66.5, 150, 153, 156.5, 186, 190]) L.put('tr' + ((R() * 4) | 0), x, g(x) - 0.45, rnd(8, 10.5), { flip: R() < 0.5, sway: 0.007, root: 0.05 }); }
  { const L = W.layer(-12.9, { fog: 0.1, cap: 80 }); for (const x0 of [6, 9, 60, 63.5, 66.5, 150, 153, 156.5, 186, 190]) for (let k = -2; k <= 2; k++) { const x = x0 + k * 0.4 + rnd(-0.1, 0.1), n = 'la' + [0, 2, 4, 5, 6, 7][(R() * 6) | 0], h = rnd(0.7, 0.9); L.put(n, x, g(x) - 0.12, h, { flip: R() < 0.5, sway: 0.03, root: 0.2 }); } }
  };
  const ROWS = [-32, -27, -23, -19.6, -16.6, -14, -11.8, -10, -8.4];
  for (let r = 0; r < ROWS.length; r++) {
    const z = ROWS[r], fog = clamp(-z * 0.008, 0, 0.24), fn = (x) => g(x) - 0.05;
    fill(z - 0.3, (x) => fn(x) - 0.06, '#8c7262', '#5e4a46', fog, -30 + z, LEN + 30 - z, { gtexS: 0.12, edge: 0.3 });
    const L = W.layer(z, { fog, cap: 2400 });
    const tw = 0.82 + r * 0.02;
    for (let x = -26 + z; x < LEN + 26 - z;) {
      const village = x > GATE + 10;                                       // the hilltop: no field behind the houses' gardens
      if (village && z > -9) { x += 3; continue; }
      if (SUNF(x) && z > -21) { x += 1.1; continue; }                     // (the sunflower rows stand here)
      const n = 'la' + [0, 1, 2, 4, 5, 6, 7, 8, 9, 10, 11, 5][(R() * 12) | 0], h = rnd(0.62, 0.82) * tw, w = h * asp(n);
      L.put(n, x, fn(x) - h * 0.1, h, { flip: R() < 0.5, sway: z > -13 ? 0.018 + R() * 0.003 : 0.035 + R() * 0.02, root: 0.18, bright: 0.92 + R() * 0.14 });
      x += w * rnd(0.42, 0.58);
    }
    if (z === -23) {   // a horse and its cart of cut lavender creeping along a far track
      const L2 = W.layer(-21.6, { fog: 0.2, cap: 2, page: 3 }); L2.put('ef2', 9.5, g(9.5) - 0.1, 1.55, { root: 0.02 }); }   // (parked, waiting while the rows are cut)
    if (z === -27) {   // a farmer on a small red tractor crawling along the far lane: a second traveller on the road
      const L2 = W.layer(-25.2, { fog: 0.26, cap: 2, dynamic: true, page: 4 }); EX.tr = { L: L2, i: L2.put('ea2', 0, -99, 1.55, { flip: true, root: 0 }), x: -4 }; EX.trD = new Motes(W, -25.1, 24); }
    if (z === -27) treesFar();
    if (z === -16.6) {  // a farmhouse in the fields, its washing flapping on the line
      const L2 = W.layer(-16.2, { fog: 0.16, cap: 6, page: 2 }); L2.put('ef1', 41.5, g(41.5) - 0.3, 3.9, { root: 0.02 }); L2.put('ew0', 35.2, g(35.2) - 0.12, 1.85, { sway: 0.03, root: 0.5 });
      // a harvest line in the far rows: pickers bent over the lavender
      const L3 = W.layer(-16.0, { fog: 0.15, cap: 8, page: 3 }); for (const [n, x, h, fl] of [['ef8', 6.5, 1.4, 0], ['eb2', 12.8, 1.45, 1], ['ef8', 22.4, 1.35, 1], ['eb2', 29.6, 1.4, 0]]) L3.put(n, x, g(x) - 0.12, h, { flip: !!fl, root: 0.02 }); }
    if (z === -14) {    // the stone distillery on the flat below the hill, steam curling from its chimney
      const L2 = W.layer(-13.9, { fog: 0.14, cap: 4, page: 4 }); const dx = 173, dh = 4.0; L2.put('ec0', dx, g(dx) - 0.25, dh, { root: 0.02 });
      EX.st = { M: new Motes(W, -13.85, 40), x: dx + (0.84 - 0.5) * dh * asp('ec0'), y: g(dx) - 0.25 + dh * 0.96, t: 0 };
      treesMid();
      // a shepherd and his sheep crossing the valley floor
      const L3 = W.layer(-12.4, { fog: 0.12, cap: 4, page: 3 });
      for (const [n, x, h, fl] of [['ef7', 180.6, 0.7, 0], ['ef6', 182.0, 0.76, 1], ['ef7', 183.4, 0.68, 1]]) L3.put(n, x, g(x) - 0.08, h, { root: 0.02, flip: !!fl }); }   // (a few sheep grazing, still)
    if (z === -10) {    // on the descent: a farmer's wife by her washing line, caught by the gust
      const L4 = W.layer(-9.1, { fog: 0.08, cap: 2, page: 2 }); L4.put('ew0', 131.0, g(131.0) - 0.12, 1.7, { sway: 0.016, root: 0.5 });
      const L5 = W.layer(-9.0, { fog: 0.08, cap: 4, dynamic: true, page: 3 }); EX.fw = { L: L5, a: L5.put('ef3', 133.6, g(133.6) - 0.06, 1.62, { root: 0.02 }), b: L5.put('ef4', 133.6, g(133.6) - 0.06, 1.55, { root: 0.02, alpha: 0 }), t: -1 };
      // (and on the far side of the field) a mule and its cart loaded with cut lavender, waiting in the rows
      const L2 = W.layer(-9.4, { fog: 0.1, cap: 6, page: 3 }); L2.put('shadow', 165.8, g(165.8) + 0.02, 0.3, { w: 3.6, ay: 0.5, mode: 3, alpha: 0.4 }); L2.put('fa4', 165.0, g(165.0) - 0.05, 1.4, { flip: true, root: 0.03 }); L2.put('an1', 167.0, g(167.0) - 0.05, 1.32, { root: 0.03 }); }
  }
  // the sunflower field on the windmill's hill: dense rows, heads to the sun (taller than a person)
  for (const z of [-20, -17.4, -15, -12.8, -10.8]) { const L = W.layer(z + 0.1, { fog: clamp(-z * 0.01, 0, 0.2), cap: 160, page: 2 }), x0 = 44 + rnd(0, 6), x1 = 100 - rnd(0, 6); for (let x = x0; x < x1; x += rnd(0.8, 1.5)) { const e = Math.min(x - x0, x1 - x); if (e < 3 && R() < 0.5) continue; const n = 'sf' + ((R() * 8) | 0), h = rnd(1.75, 2.55) * (0.62 + 0.38 * sstep(0, 4, e)); L.put(n, x, g(x) - 0.12 - rnd(0, 0.25), h, { flip: R() < 0.5, sway: 0.012, root: 0.1, bright: 0.9 + R() * 0.14, dz: rnd(-0.4, 0.4) }); } }
  // poplars and cypresses: a windbreak, two lines by the farm, a few on the hill
  W.mist(-12.5, -1.5, 5, { alpha: 0.06, scale: 0.035, speed: 0.012, glow: 0.35, fn: g });
  await W.breathe();
  // ---------------- the windmill on the crest: its white tower, its sails turning slowly in the breeze
  const MZ = -8.0, MH = 8.6, mt = { x: MILLX, y: g(MILLX) - 0.35 };
  const MILL = W.layer(MZ, { cap: 6, dynamic: true, page: 2 });
  MILL.put('shadow', mt.x - 0.6, g(MILLX) + 0.02, 0.6, { w: 6.5, ay: 0.5, mode: 3, alpha: 0.45 });
  MILL.put('mt0', mt.x, mt.y, MH, { root: 0.02 });
  const mw = MH * asp('mt0'), hub = [mt.x + (0.657 - 0.5) * mw, mt.y + (1 - 0.129) * MH];
  const sails = MILL.put('ms0', hub[0], hub[1], 8.2, { ax: 0.5, ay: 0.5, root: 0 });
  let sailA = 0.3;
  const ML = W.layer(MZ + 0.3, { cap: 8, dynamic: true, page: 3 });
  ML.put('shadow', MILLX - 2.7, g(MILLX - 2.7) + 0.02, 0.2, { w: 1.4, ay: 0.5, mode: 3, alpha: 0.45 }); ML.put('ec5', MILLX - 2.7, g(MILLX - 2.7) - 0.03, 1.3, { root: 0.02 });
  EX.mh = [];
  for (const [x, n, fl] of [[MILLX + 0.6, 'an8', 1], [MILLX + 2.2, 'an7', 0], [MILLX + 3.0, 'an8', 0]]) EX.mh.push({ x, x0: x, n, fl: !!fl, t: rnd(0, 3), hop: 0, sh: ML.put('shadow', x, g(x) + 0.01, 0.05, { w: 0.4, ay: 0.5, mode: 3, alpha: 0.4 }), i: ML.put(n, x, g(x) - 0.02, n === 'an7' ? 0.5 : 0.44, { flip: !!fl, root: 0 }) });
  EX.fd = { M: new Motes(W, MZ + 0.35, 20), t: 0 };
  const BZ = W.layer(-22, { cap: 2, dynamic: true, page: 4 }); EX.bz = { i: BZ.put('ea0', MILLX, -99, 0.9, { ax: 0.5, ay: 0.5, root: 0 }), L: BZ, beat: 0 };
  await W.breathe();

  // ---------------- the floor: the dusty lane through the field, worn into two wheel ruts, the soil of the rows either side
  const zG = -6.5;
  W.groundRidge({ z: zG, fn: g, step: 0.25, top: v3('#b49274'), bot: v3('#5e4a3e'), gradH: 3.2, gtex: W.tex.soil, ptex: W.tex.ground, gtexS: 0.3, gdark: 0.45, grain: 0.05, ns: 0.1, path: 0.42, crestAO: 0.3, edge: 0.15, slopeK: 0, floorX: 1 });   // floorX (owner r14): the floor stays put under everything on the climbs
  for (const rg of [[-20, 90], [90, GATE + 6]]) banks(W, 'la1', zG + 0.1, (x) => g(x) - 0.05, 0.04, 0.7, { sink: 0.35, root: 0.25, range: rg });
  const HV = W.layer(-6.0, { cap: 12, dynamic: true, page: 3 });
  { const put = (n, x, h, o = {}) => HV.put(n, x, g(x) - 0.05, h, { root: 0.03, ...o }); put('eb2', 177.2, 1.42); put('ef8', 193.5, 1.45); }
  // (the walking harvest girl removed: a single painting sliding)
  // the near rows behind the lane (they stand on the floor) and, by the fair, the village's walls and houses
  const NROWS = [-5.4, -4.3, -3.3];
  for (let r = 0; r < NROWS.length; r++) {
    const z = NROWS[r], L = W.layer(z, { cap: 800 });
    for (let x = -20; x < GATE + 4;) {
      if (abs(x - PKX) < 1.6 && z > -4) { x += 1.6; continue; }             // the picker's gap
      if (x > 10.5 && x < 14.5 && z > -4.6) { x += 0.8; continue; }        // the beehives at the field's edge
      if (x > MILLX - 3.8 && x < MILLX + 3.0) { x += 0.8; continue; }      // the beaten yard before the mill's door (its donkey, its hens)
      if (SUNF(x) && r < 2) { x += 1.2; continue; }
      const n = 'la' + [0, 2, 4, 5, 6, 7, 8, 10, 11, 1][(R() * 10) | 0], h = rnd(0.78, 0.98), w = h * asp(n);
      L.put(n, x, g(x) - h * 0.08, h, { flip: R() < 0.5, sway: 0.0165 + R() * 0.002, root: 0.18, bright: 0.94 + R() * 0.12 });
      x += w * rnd(0.4, 0.55);
    }
  }
  // the gust's air: long soft white ribbons riding just ahead of the front across the valley (over the field, behind the riders)
  const WRL = W.layer(-5.0, { cap: 6, dynamic: true, page: 4 }); EX.wr = [];
  for (let k = 0; k < 5; k++) EX.wr.push({ n: 'wr' + k, i: WRL.put('wr' + k, 0, -99, 0.5, { ax: 0.5, ay: 0.5, root: 0, alpha: 0, mode: 3 }), dx: [-7, -2.5, 2, 6.5, 10][k], dy: [1.4, 2.6, 1.6, 2.0, 3.1][k], dz: [1.5, 4.5, 1.8, 3, 6][k], len: [7.5, 9, 6.5, 8, 10][k], ph: k * 1.7 });
  { const L = W.layer(-4.9, { cap: 1, dynamic: true, page: 3 }); EX.sht = { L, i: L.put('eh2', 0, -99, 0.5, { ax: 0.5, ay: 0.5, root: 0, alpha: 0 }), t: -1 }; }
  // sunflowers along the lane on the way up, taller than the camper on his bicycle
  // (the goats and the donkey: their layer comes before the lane sunflowers, so the near stalks pass in front of them)
  const AN = W.layer(-4.8, { cap: 12, dynamic: true, page: 3 });
  const goat1 = AN.put('an4', 21.5, g(21.5) - 0.03, 0.62, { contact: 0.9, gy: g(21.5) + 0.02, flip: true }), goat2 = AN.put('an3', 23.3, g(23.3) - 0.03, 0.78, { contact: 0.9, gy: g(23.3) + 0.02 });
  const donkA = AN.put('an1', DONKX, g(DONKX) - 0.03, 0.98, { contact: 1, gy: g(DONKX) + 0.02 }), donkB = AN.put('an2', DONKX, g(DONKX) - 0.03, 1.42, { alpha: 0 });
  // a boy running along inside the sunflower row with a pinwheel, his head bobbing between the stalks (E6)
  { const L = W.layer(-3.2, { cap: 2, dynamic: true, page: 3 }); EX.pw = { L, i: L.put('pb7', 0, -99, 1.15, { root: 0.02, alpha: 0 }), st: 9, x: 0 }; }
  const SFL = W.layer(-2.9, { cap: 60, page: 2, dynamic: true }), sfl = [];
  for (let x = 48; x < 97; x += rnd(1.3, 2.2)) { const n = 'sf' + ((R() * 8) | 0), h = rnd(2.2, 2.7); sfl.push({ x, h, w: h * asp(n), i: SFL.put(n, x, g(x) - 0.1, h, { flip: R() < 0.5, sway: 0.014, root: 0.1, contact: 0.6, gy: g(x) + 0.02 }) }); }
  const sfBees = new Bees(W, -2.8, 2, 3);
  const GF = W.layer(-2.85, { cap: 2, dynamic: true, page: 3 }); EX.gf = [8, 17].map((q) => ({ f: sfl[Math.min(q, sfl.length - 1)], i: GF.put('eg7', 0, -99, 0.16, { ax: 0.45, ay: 0.12, root: 0, alpha: 0 }), st: 0, t: 0 }));
  await W.breathe();
  // ---------------- the opening: beehives at the field's edge, the picker in her row
  { const L = W.layer(-4.6, { cap: 6, page: 3 }); L.put('fa7', 12.5, g(12.5) - 0.05, 0.95, { contact: 1, gy: g(12.5) + 0.02 }); }
  const PKL = W.layer(-2.3, { cap: 16, dynamic: true, page: 3 });
  const picker = figure(W, PKL, ['pa5', 'pk0', 'pk1', 'pk5', 'pk2', 'pk3', 'pk7', 'pa6'], PKX, g(PKX), { h: 1.78, refOh: 1478, flip: true, sw: 0.9 });
  // goats grazing in the rows, the donkey by its fence on the hill
  await W.breathe();

  // ---------------- the village on its hill: the gate, walls along the lane, houses round the square, the church; the fair
  const VZ = -2.6;
  { const L = W.layer(-12.5, { cap: 20, page: 2 }); L.put('vg2', 262, g(262) - 0.4, 11.5, { root: 0.02 }); L.put('tr0', 252, g(252) - 0.3, 10, { sway: 0.006 }); L.put('tr2', 275.5, g(275.5) - 0.3, 9.5, { sway: 0.006 }); L.put('tr1', 279, g(279) - 0.3, 10.5, { sway: 0.006 }); L.put('vg1', 241, g(241) - 0.35, 7.6, { root: 0.02 }); L.put('vg1', 290, g(290) - 0.35, 7.2, { root: 0.02, flip: true }); }
  const CP = W.layer(-12.3, { cap: 6, dynamic: true, page: 3 }); EX.cp = { L: CP, t: 6, b: [] }; for (let k = 0; k < 5; k++) EX.cp.b.push({ i: CP.put('eg5', 0, -99, 0.3, { ax: 0.5, ay: 0.5, root: 0, alpha: 0 }), ph: k * 1.3 + R(), r: 2.2 + R() * 1.5 });
  { const L = W.layer(-8.6, { cap: 20, page: 2 }); L.put('vg0', 230.5, g(230.5) - 0.35, 5.8, { root: 0.02 }); L.put('ef0', 251, g(251) - 0.3, 5.0, { root: 0.02 }); L.put('vg1', 270.5, g(270.5) - 0.35, 7.0, { root: 0.02 }); L.put('vg0', 283, g(283) - 0.35, 5.9, { root: 0.02 }); L.put('shadow', 266.9, g(266.9) + 0.02, 0.5, { w: 3.6, ay: 0.5, mode: 3, alpha: 0.5 }); L.put('tr4', 266.9, g(266.9) - 0.2, 4.3, { sway: 0.008 }); }
  { const L = W.layer(-7.0, { cap: 120 }); for (let x = GATE + 8; x < LEN + 10; x += rnd(1.1, 2.2)) { const n = ['la0', 'la3', 'la7', 'la11'][(R() * 4) | 0], h = rnd(0.55, 0.8); L.put(n, x, g(x) - 0.06, h, { flip: R() < 0.5, sway: 0.03, root: 0.2 }); } }
  // the fair's bunting and its string of lights, hung from house to house over the square, swaying a little in the breeze
  const BUN = []; const bunting = (z, list) => { const L = W.layer(z, { cap: 8, dynamic: true, page: 4 }); for (const [n, x, w, dy, fl] of list) { const h = w / asp(n); BUN.push({ L, x, y: g(x) + dy, i: L.put(n, x, g(x) + dy, h, { ax: 0.5, ay: 0.82, root: 0, flip: !!fl }), ph: R() * 6 }); } };
  { const L = W.layer(-6.4, { cap: 120, page: 2 }), wh = 0.55, ww = wh * asp('vg4'); for (let x = GATE + 30; x < LEN + 8; x += ww * 0.7) L.put('vg4', x, g(x) - 0.12, wh * (0.95 + R() * 0.1), { root: 0.04, flip: R() < 0.5, bright: 0.92 }); }   // (the square's back wall)
  // (owner r14) every strand tied at both ends to a wall at that wall's own depth: across a house front under its eaves, or from house to house
  bunting(-8.45, [['ed1', 230.5, 5.8, 3.7], ['ed2', 251, 6.4, 3.1, 1], ['ed1', 275.55, 7.4, 3.6], ['ed2', 283, 6.8, 3.7, 1]]);
  bunting(-12.35, [['eb0', 262, 6.4, 5.6]]);
  { const L = W.layer(-5.0, { cap: 4, page: 2 }); L.put('ew0', 223.6, g(223.6) - 0.1, 1.75, { sway: 0.03, root: 0.5 }); }
  // up the lane: cypresses, an olive, broom and grasses behind its wall
  { const L = W.layer(-4.4, { cap: 12, page: 2 }); for (const [n, x, h, fl] of [['tr2', 210.5, 8.5, 0], ['tr0', 212.2, 9.2, 1], ['tr7', 217.5, 1.5, 0], ['tr4', 221.5, 4.2, 1], ['tr9', 225.8, 1.3, 0], ['tr3', 227.4, 8.8, 0]]) L.put(n, x, g(x) - (h > 3 ? 0.25 : 0.1), h, { flip: !!fl, sway: h > 3 ? 0.006 : 0.03, root: 0.06, contact: h > 3 ? 0 : 0.8, gy: g(x) + 0.02 }); }
  // the gate's arch and the wall either side of it, the lane's walls up to the square
  { const L = W.layer(-3.4, { cap: 40, page: 2 }), wh = 0.9, ww = wh * asp('vg4');
    L.put('vg3', GATE + 3.2, g(GATE + 3.2) - 0.25, 4.3, { root: 0.02, contact: 1, gy: g(GATE + 3.2) + 0.03 });
    for (let x = GATE - 6; x < GATE + 0.6; x += ww * 0.8) L.put('vg4', x + ww / 2, g(x + ww / 2) - 0.07, wh, { root: 0.04, flip: R() < 0.5 });
    for (let x = GATE + 5.3; x < LANE1 + 1; x += ww * 0.62) { const xm = x + ww / 2, sl = Math.atan2(g(xm + ww * 0.4) - g(xm - ww * 0.4), ww * 0.8); L.put('vg4', xm, g(xm) - 0.26, wh, { root: 0.04, rot: sl * 0.95, flip: R() < 0.5 }); } }
  // the square: the houses' shade pooled at their feet, grass and sprigs of lavender in the beaten earth
  { const L = W.layer(-8.3, { cap: 8 }); for (const [x, w] of [[230.5, 9], [251, 8.6], [270.5, 4.4], [283, 9]]) L.put('shadow', x, g(x) + 0.02, 0.38, { w, ay: 0.5, mode: 3, alpha: 0.5 }); }
  W.tufts(['la3', 'bt6', 'la11', 'bt7'], LANE1 - 2, LEN + 6, [-7.5, -1.9], 140, [0.16, 0.42], { root: 0.3, sway: 0.05, bright: 0.92 });
  // the lane wall's far end: a broom bush grown against it
  { const L = W.layer(-3.3, { cap: 2, page: 2 }); L.put('tr7', GATE - 6.1, g(GATE - 6.1) - 0.08, 1.15, { root: 0.1, sway: 0.03, contact: 0.8, gy: g(GATE - 6.1) + 0.02 }); }
  const GL = W.layer(-3.2, { cap: 12, dynamic: true, page: 3 });
  GL.put('ea6', GATE - 4.3, g(GATE - 4.3) - 0.08, 1.0, { contact: 1.1, contactA: 0.8, gy: g(GATE - 4.3) + 0.015, root: 0.02 });
  GL.put('ea3', GATE - 2.0, g(GATE - 2.0) - 0.08, 1.28, { contact: 1.1, contactA: 0.8, gy: g(GATE - 2.0) + 0.015, root: 0.02 });
  { const x = 219.2, sl = Math.atan(slopeAt(x)), top = g(x) - 0.26 + 0.86; GL.put('shadow', x, top + 0.01, 0.05, { w: 0.55, ay: 0.5, mode: 3, alpha: 0.45, rot: sl }); EX.goat = GL.put('an3', x, top - 0.01, 0.6, { root: 0, rot: sl * 0.9 }); EX.goatY = top - 0.01; }
  { const L = W.layer(-2.0, { cap: 1, dynamic: true, page: 3 }); EX.cy = { L, i: L.put('eh3', 0, -99, 1.65, { root: 0, flip: true, alpha: 0 }), st: 9, x: 0, t: 0 }; }
  // the hay bales by the lane (in front of its wall, standing on the lane's edge), the rooster on top of them
  { const L = W.layer(-2.85, { cap: 4, page: 3 }); L.put('fa5', 225.2, g(225.2) - 0.04, 1.0, { contact: 1, gy: g(225.2) + 0.02, root: 0.03 }); L.put('an9', 225.6, g(225.2) - 0.04 + 0.76, 0.58, { root: 0 }); }
  // the fair's stalls and props (far to near), the fountain
  { const CD = W.layer(-5.6, { cap: 8, page: 3 }), p3 = (n, x, h, o = {}) => CD.put(n, x, g(x) - 0.09, h, { contact: 1.15, contactA: 0.78, gy: g(x) + 0.015, root: 0.03, ...o }); p3('an0', 263.4, 1.38, { flip: true }); p3('fa4', 265.1, 1.4); }
  const FA = W.layer(VZ - 1.2, { cap: 40, page: 3 }), put3 = (L, n, x, h, o = {}) => L.put(n, x, g(x) - 0.09, h, { contact: o.c !== undefined ? o.c : 1.15, contactA: 0.78, gy: g(x) + 0.015, root: 0.03, ...o });   // (owner r14: seated, no gap)
  { const L = W.layer(VZ - 1.6, { cap: 6, page: 2 }); put3(L, 'vg5', 258.5, 1.7); }
  put3(FA, 'fa0', 235.9, 2.4); put3(FA, 'fa1', 249.5, 2.45, { flip: true }); put3(FA, 'fa2', 272.5, 1.25);
  // at the end of the square: a long table of villagers raising their glasses
  { const L = W.layer(VZ - 0.75, { cap: 4, dynamic: true, page: 3 }); EX.din = L; L.put('shadow', 289.6, g(289.6) + 0.015, 0.34, { w: 3.4, ay: 0.5, mode: 3, alpha: 0.75 }); EX.dinI = L.put('ec1', 289.6, g(289.6) - 0.09, 1.42, { root: 0.02 }); }
  const HIVE = W.layer(-1.55, { cap: 8, dynamic: true, page: 3 });
  put3(HIVE, 'eh0', HIVEX, 0.95);
  const lidW = 0.54, lidH = lidW / asp('eh1'), lidX = HIVEX + 0.35, lidY = g(HIVEX) - 0.09 + 0.95 * 0.93 - 0.075;
  const lid = HIVE.put('eh1', lidX, lidY, lidH, { root: 0, w: lidW });
  await W.breathe();
  // the people of the fair
  const PL = W.layer(VZ - 0.3, { cap: 60, dynamic: true, page: 3 });
  const kH = 1.8 / W.man.meta.pb2.oh, kE = 1.8 / W.man.meta.ec4.oh;
  const honey = figure(W, PL, ['pb2', 'pb3', 'ec3', 'ec4'], 236.9, g(236.9), { dz: -0.9, flip: true, ks: [kH, kH, kE, kE] });
  const KL = W.layer(-1.35, { cap: 20, dynamic: true, page: 3 }), KX = lidX + 0.46, MX = SACKX + 1.9;
  const keeper = figure(W, KL, ['pa0', 'pa1', 'pa2', 'pa4'], KX, g(KX), { flip: true, h: 2.0, refOh: 1477 });
  const girl = figure(W, PL, ['pb6'], 247.4, g(247.4), { dz: -0.6, h: 1.12, sw: 0.5 });
  const accord = figure(W, PL, ['pb0'], 255.0, g(255.0), { h: 1.72, refOh: 1479, sw: 0.9, squeeze: [0.035, 3.3] });
  const dance = figure(W, PL, ['pb4', 'pb5'], 256.8, g(256.8), { dz: -0.8, flips: [true, false], h: 1.68, refOh: 1450, sway: 1.6, step: [0.09, 2.2] });
  const seller = figure(W, PL, ['ea5'], 279.8, g(279.8), { dz: -0.2, h: 1.08, sw: 0.7, breath: 1.5 });
  const miller = figure(W, KL, ['pc2', 'pc1', 'pc0', 'pc3'], MX, g(MX), { flip: true, h: 1.98, refOh: 1488 });
  // the rigged beekeeper and miller (drawn in these pictures once their models are in; the painted figures are their stand-ins until then)
  const NZ = -1.35, nfr = { u0: 0, v0: 0, u1: 1, v1: 1, aspect: (NF[1] - NF[0]) / (NF[3] - NF[2]) }, nay = -NF[2] / (NF[3] - NF[2]);
  const npcSp = (x) => { const sp = W.keep(new Sprites(null, 1, true, null)); W.add(sp.mesh); sp.add(nfr, x, g(x), NZ, (NF[3] - NF[2]) * NK, { ay: nay, alpha: 0, mode: 3, flip: true }); return sp; };
  const NPC = { k: { x: KX, sp: npcSp(KX), gd: null, fig: keeper }, m: { x: MX, sp: npcSp(MX), gd: null, fig: miller } };
  { const L = W.layer(VZ - 0.2, { cap: 10, page: 3 }); put3(L, 'fa8', 283.4, 0.5, { c: 0 }); put3(L, 'fa3', 276.6, 0.95); put3(L, 'fa6', 269.6, 0.9); }
  const PN = W.layer(VZ + 0.05, { cap: 20, dynamic: true, page: 3 });
  const gran = figure(W, PN, ['pc4'], 282.2, g(282.2), { h: 1.02, refOh: 1322, sw: 0.9 }), bread = figure(W, PN, ['pc5'], 285.1, g(285.1), { flip: true, h: 1.05, refOh: 1378, sw: 0.9 }), sitter = figure(W, PN, ['pc7'], 260.4, g(260.4), { dz: -0.3, h: 0.86, refOh: 1232, sw: 0.6 });
  // animals of the village: the donkey by the cart, cats, hens, the rooster on the hay
  const VA = W.layer(VZ - 0.9, { cap: 20, dynamic: true, page: 3 });
  VA.put('shadow', 229.1, g(229.1) + 0.585, 0.04, { w: 0.5, ay: 0.5, mode: 3, alpha: 0.45 }); const cat = VA.put('an6', 229.1, g(229.1) + 0.575, 0.3, { root: 0 }), cat2 = put3(VA, 'an5', 245.6, 0.48, { flip: true });
  const HEN = W.layer(VZ + 0.3, { cap: 10, dynamic: true, page: 3 }), hens = [];
  for (const [x, n, fl] of [[243.5, 'an8', 0], [244.6, 'an7', 1], [271.2, 'an8', 1]]) hens.push({ x, x0: x, n, fl: !!fl, t: rnd(0, 3), sh: HEN.put('shadow', x, g(x) + 0.01, 0.05, { w: 0.4, ay: 0.5, mode: 3, alpha: 0.4 }), i: HEN.put(n, x, g(x) - 0.02, n === 'an7' ? 0.5 : 0.44, { flip: !!fl, root: 0 }), hop: 0 });
  await W.breathe();
  // flowers in the verge by the lane and the square: lavender in pots and beds where Moss sneezes
  { const L = W.layer(-1.4, { cap: 40 }); for (const [x, n, h] of [[SNZX - 0.7, 'la5', 0.82], [SNZX + 0.45, 'la8', 0.76], [221.8, 'la0', 0.62], [244.1, 'la7', 0.55]]) L.put(n, x, g(x) - 0.05, h, { sway: 0.05, root: 0.2, contact: 0.7, gy: g(x) + 0.02 }); }

  // a boy running down the lane past the camper, laughing (once, as the camper starts up the lane)
  const KID = W.layer(-0.9, { cap: 3, dynamic: true, page: 3 }); EX.kid = { sh: KID.put('shadow', 0, -99, 0.05, { w: 0.4, ay: 0.5, mode: 3, alpha: 0 }), i: KID.put('ec6', 0, -99, 1.12, { root: 0, alpha: 0 }), st: 9, x: 233 };   // (cut: a single painting sliding)
  // ---------------- the parked bicycle (world sprites at the camper's plane: the same pieces, the same places as on the ride)
  const PB = W.layer(0, { cap: 12, dynamic: true, page: 3 });
  const pk = {};
  const pkPut = (k, n, h, ax, ay) => { pk[k] = PB.put(n, 0, -99, h, { ax, ay, alpha: 0, root: 0 }); };
  pkPut('sh', 'shadow', 0.2, 0.5, 0.5); pkPut('kick', 'bkarm', 0.3, 60 / 298, 1 - 62 / 591);
  pkPut('armF', 'bkarm', 591 * CR / 489, 60 / 298, 1 - 62 / 591); pkPut('pedF', 'bkpedal', 0.036, 0.5, 0.5);
  pkPut('wR', 'bkwheel', 897 * BR / 448, 450 / 900, 1 - 448 / 897); pkPut('wF', 'bkwheel', 897 * BR / 448, 450 / 900, 1 - 448 / 897);
  pkPut('frame', 'bkframe', 1630 * BS, 548 / 2400, 1 - 1385 / 1630); pkPut('ring', 'bkring', 321 * BS, 0.5, 0.5);
  pkPut('armN', 'bkarm', 591 * CR / 489, 60 / 298, 1 - 62 / 591); pkPut('pedN', 'bkpedal', 0.036, 0.5, 0.5); pkPut('bask', 'bb1', BASK.w * 537 / 930, 0.5, 0);
  PB.s.size(pk.sh, 1.5, 0.2);
  const parked = { on: 0, x: 0, y: 0, rot: 0, a: 0, wa: 0 };
  const placeParked = () => {
    const c = cos(parked.rot), s = sin(parked.rot), P = (q) => [parked.x + q[0] * c - q[1] * s, parked.y + q[0] * s + q[1] * c];
    const set = (k, q, r) => { const p = P(q); PB.s.move(pk[k], p[0], p[1]); PB.s.rot(pk[k], (r || 0) + parked.rot); PB.s.look(pk[k], parked.on); };
    set('wR', BK.rear, parked.wa); set('wF', BK.front, parked.wa); set('frame', BK.rear, 0); set('ring', BK.bb, parked.a);
    set('armN', BK.bb, parked.a - ARM0); set('armF', BK.bb, parked.a + PI - ARM0);
    set('pedN', [BK.bb[0] + CR * cos(parked.a), BK.bb[1] + CR * sin(parked.a)], pedPitch(parked.a)); set('pedF', [BK.bb[0] + CR * cos(parked.a + PI), BK.bb[1] + CR * sin(parked.a + PI)], pedPitch(parked.a + PI));
    set('bask', [BK.rack[0] + BASK.dx, BK.rack[1] + BASK.dy], 0); set('kick', [BK.bb[0] - 0.05, BK.bb[1]], -PI / 2 - 0.42 - ARM0);
    PB.s.move(pk.sh, parked.x, g(parked.x) + 0.01); PB.s.look(pk.sh, 0.55 * parked.on);
  };

  // ================================================================ the camper and Moss
  // the bicycle's pictures for the camper's 3D frame (chars3d.js bikeMesh)
  const tex = (n) => { const t = new THREE.Texture(W.imgs[n]); t.premultiplyAlpha = true; t.colorSpace = THREE.NoColorSpace; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.anisotropy = 4; t.needsUpdate = true; W.keep(t); return t; };
  const tw = tex('bkwheel'), ta = tex('bkarm'), tp = tex('bkpedal');
  const PARTS = [
    { key: 'wR', tex: tw, w: 900 * BR / 448, h: 897 * BR / 448, pu: 0.5, pv: 448 / 897, z: -0.02, ro: 1 }, { key: 'wF', tex: tw, w: 900 * BR / 448, h: 897 * BR / 448, pu: 0.5, pv: 448 / 897, z: -0.02, ro: 1 },
    { key: 'armF', tex: ta, w: 298 * CR / 489, h: 591 * CR / 489, pu: 60 / 298, pv: 62 / 591, z: -0.075, ro: 1 }, { key: 'pedF', tex: tp, w: 0.085, h: 0.036, pu: 0.5, pv: 0.5, z: -0.11, ro: 1 },
    { key: 'frame', tex: tex('bkframe'), w: 2400 * BS, h: 1630 * BS, pu: 548 / 2400, pv: 1385 / 1630, z: 0, ro: 2 },
    { key: 'ring', tex: tex('bkring'), w: 321 * BS, h: 321 * BS, pu: 0.5, pv: 0.5, z: 0.05, ro: 3 },
    { key: 'armN', tex: ta, w: 298 * CR / 489, h: 591 * CR / 489, pu: 60 / 298, pv: 62 / 591, z: 0.075, ro: 4 }, { key: 'pedN', tex: tp, w: 0.085, h: 0.036, pu: 0.5, pv: 0.5, z: 0.11, ro: 5 },
  ];
  const at = { wR: [BK.rear[0], BK.rear[1], 0, 1], wF: [BK.front[0], BK.front[1], 0, 1], frame: [BK.rear[0], BK.rear[1], 0, 1], ring: [BK.bb[0], BK.bb[1], 0, 1], armN: [BK.bb[0], BK.bb[1], 0, 1], armF: [BK.bb[0], BK.bb[1], 0, 1], pedN: [0, 0, 0, 1], pedF: [0, 0, 0, 1] };
  const bike = { w: 1, hip: [BK.seat[0] - 0.02, BK.seat[1] + 0.075], bb: BK.bb, r: CR, a: 0, lean: 0.36, push: 0, grip: BK.grip, gripF: BK.gripF, down: 1, off: 0, offZ: 0.34, downX: BK.bb[0] + 0.34, parts: PARTS, at, vis: 1 };
  const camB = { speed: 0, bike, wind: 0 };
  const poseBike = (alpha) => {
    const a = V.a, wa = V.wa; bike.a = a; bike.push = V.push; bike.down = V.down; bike.off = V.off; bike.w = V.w; bike.vis = alpha > 0.001 ? 1 : 0;
    at.wR[2] = at.wF[2] = wa; at.ring[2] = a; at.armN[2] = a - ARM0; at.armF[2] = a + PI - ARM0;
    at.pedN[0] = BK.bb[0] + CR * cos(a); at.pedN[1] = BK.bb[1] + CR * sin(a); at.pedN[2] = pedPitch(a);
    at.pedF[0] = BK.bb[0] + CR * cos(a + PI); at.pedF[1] = BK.bb[1] + CR * sin(a + PI); at.pedF[2] = pedPitch(a + PI);
    for (const k in at) at[k][3] = alpha;
  };
  // the basket and its near wall (Moss sits between them), drawn round the riders in the draw order
  const motesB = new Motes(W, -4, 320), beesB = new Bees(W, -3.6, 18, 3, 0.65);   // (behind the riders in the draw order)
  const BKL = W.layer(0, { cap: 4, dynamic: true, page: 3 });
  const bBack = BKL.put('bb1', 0, -99, BASK.w * 537 / 930, { ax: 0.5, ay: 0, root: 0 });
  W.actors({});
  const BKF = W.layer(0, { cap: 4, dynamic: true, page: 3 });
  const bFront = BKF.put('bbFront', 0, -99, BASK.w * 537 / 930, { ax: 0.5, ay: 0, root: 0, w: BASK.w });
  BKL.s.mesh.renderOrder = W.camperS.mesh.renderOrder + 0.5; BKF.s.mesh.renderOrder = W.dogFront.mesh.renderOrder + 0.5;
  // the hat on Moss, the things in hands (in front of the riders)
  const HAT = W.layer(0.05, { cap: 4, dynamic: true });
  HAT.s.mesh.renderOrder = W.dogFront.mesh.renderOrder + 0.6;
  const hat = { st: 0, t: 0, x: 0, y: -99, z: -2.3, rot: 0, i: HAT.put('bt2', 0, -99, 0.165, { ax: 0.5, ay: 0.22, alpha: 0, root: 0 }) };
  const sack = { st: 0, t: 0, x: 0, y: -99, i: HAT.put('bt5', 0, -99, 0.52, { ax: 0.5, ay: 0.05, alpha: 0, root: 0 }) };
  W.puffs(['dust', 'flour'], 60);
  const motesF = new Motes(W, 1.2, 90), bees = new Bees(W, 0.4, 2, 3, 0.95);
  // a farm dog that dashes out after the gust and runs beside the bicycle on the verge for a few metres (E5)
  { const L = W.layer(0.6, { cap: 2, dynamic: true, page: 3 }); EX.dg = { L, i: L.put('eg10', 0, -99, 0.42, { root: 0, alpha: 0 }), st: 9, x: 0, t: 0, v: 0 }; }
  const NL = W.layer(0.9, { cap: 24, dynamic: true, page: 3 }); EX.pg = [];
  for (const [n, x, h, fl] of [['eg0', 233.4, 0.4, 0], ['eg2', 245.3, 0.34, 1], ['eg1', 261.2, 0.32, 1], ['an6', 277.3, 0.22, 0], ['eg0', 286.6, 0.38, 1]]) NL.put(n, x, g(x) - 0.03, h, { contact: 1, gy: g(x) + 0.01, flip: !!fl, root: 0.02 });
  for (const [x, n, fl] of [[252.2, 'eg3', 0], [252.8, 'eg4', 1], [271.0, 'eg4', 0]]) EX.pg.push({ x, y: g(x) - 0.02, n, fl: !!fl, st: 0, t: 0, i: NL.put(n, x, g(x) - 0.02, n === 'eg3' ? 0.27 : 0.2, { root: 0, flip: !!fl }), sh: NL.put('shadow', x, g(x) + 0.01, 0.04, { w: 0.3, ay: 0.5, mode: 3, alpha: 0.35 }) });
  // wheel contact: two soft shadows under the tyres, and the whole bicycle's
  const WS = W.layer(-0.02, { cap: 3, dynamic: true });
  WS.s.mesh.renderOrder = W.dogBack.mesh.renderOrder - 0.5;
  const wsh = [WS.put('shadow', 0, -99, 0.06, { w: 0.36, ay: 0.5, mode: 3, alpha: 0 }), WS.put('shadow', 0, -99, 0.06, { w: 0.36, ay: 0.5, mode: 3, alpha: 0 }), WS.put('shadow', 0, -99, 0.16, { w: 1.6, ay: 0.5, mode: 3, alpha: 0 })];

  // ---------------- near the lens: a low row along the lane's near side, the near soil, soft dark lavender at the bottom of the frame
  { const L = W.layer(2.4, { cap: 1600 }); for (let x = -16; x < LEN + 10;) { const vil = x > GATE + 2; const n = vil ? ['la3', 'la7', 'la11'][(R() * 3) | 0] : ['la1', 'la9', 'la2', 'la6', 'la1'][(R() * 5) | 0], h = vil ? rnd(0.35, 0.5) : rnd(0.42, 0.58); L.put(n, x, g(x) - 0.16, h, { flip: R() < 0.5, sway: 0.0155, root: 0.25, bright: 0.95 }); x += h * asp(n) * rnd(0.5, 0.75); } }
  W.groundRidge({ z: 4.2, fn: (x) => g(x) - 0.02, step: 0.25, top: v3('#8c6e5a'), bot: v3('#3c2c28'), gradH: 0.01, gtex: W.tex.soil, gtexS: 0.32, gdark: 0.55, grain: 0.05, ns: 0.1, path: 0, crestAO: 0, edge: 0.05, slopeK: 0, floorX: 1 });
  // the near field below the lane's edge: lavender down to the lens (a tall phone frame sees far down into it)
  const NEAR = [];
  for (const rg of [[-16, 100], [100, 200], [200, LEN + 16]]) NEAR.push(banks(W, 'la9', 4.9, (x) => g(x) - 0.42, 0, 0.8, { bright: 0.78, sink: 0.25, root: 0.2, range: rg }));
  // (a tall phone frame sees further down: two more banks of lavender below, so its lower third is field, not bare soil)
  for (const rg of [[-16, 75], [75, 150], [150, 225], [225, LEN + 16]]) NEAR.push(banks(W, 'la9', 5.5, (x) => g(x) - 1.0, 0, 1.0, { bright: 0.66, sink: 0.25, root: 0.2, range: rg }));
  { const gB = (x) => g(x) - 0.05; for (const rg of [[-16, 140], [140, LEN + 16]]) NEAR.push(banks(W, 'lf1', 6.0, gB, 0, 1.5, { bright: 0.55, sink: 0.55, root: 0.2, range: rg })); }
  for (const rg of [[-16, 75], [75, 150], [150, 225], [225, LEN + 16]]) NEAR.push(banks(W, 'la9', 6.5, (x) => g(x) - 2.15, 0, 1.45, { bright: 0.52, sink: 0.25, root: 0.2, range: rg }));
  { const L = W.layer(7.0, { cap: 120, bright: 0.5 }); NEAR.push(L); for (let x = GATE + 2; x < LEN + 8; x += rnd(0.9, 1.6)) { const n = ['la9', 'lf1', 'la1', 'lf3'][(R() * 4) | 0], h = rnd(1.6, 2.2); L.put(n, x, g(x) - 2.35 - rnd(0, 0.3), h, { flip: R() < 0.5, sway: 0.05, root: 0.2 }); } }   // (the phone's foreground in the fair)
  { const FG = W.layer(9, { cap: 60, bright: 0.42 }); NEAR.push(FG); let x = -6; while (x < LEN + 6) { const n = 'lf' + ((R() * 6) | 0), h = rnd(1.6, 2.4); FG.put(n, x, g(x) - 1.1, h, { flip: R() < 0.5, sway: 0.05, root: 0.1 }); x += rnd(7, 13); } }
  // the freewheel's own foreground: tall stems along the near verge, close to the lens (shown only while the camera is in close)
  const LENS = W.layer(3.6, { cap: 140 }); LENS.s.mesh.visible = false;
  for (let x = CREST1; x < DOWN1 + 4; x += rnd(0.35, 0.8)) { const n = ['la0', 'la8', 'la10', 'la11', 'la5', 'la7'][(R() * 6) | 0], h = rnd(0.95, 1.35); LENS.put(n, x, g(x) - 0.62 - rnd(0, 0.25), h, { flip: R() < 0.5, sway: 0.0155, root: 0.22, bright: 0.8 + R() * 0.15 }); }
  // (and a lower bank of it for a tall phone frame, which sees down past the near verge while the camera is in close)
  const LENS2 = W.layer(3.9, { cap: 260, bright: 0.7 }); LENS2.s.mesh.visible = false;
  for (let x = CREST1; x < DOWN1 + 4; x += rnd(0.5, 0.9)) { const n = ['la9', 'la1', 'la9', 'la2'][(R() * 4) | 0], h = rnd(1.3, 1.8); LENS2.put(n, x, g(x) - 1.7 - rnd(0, 0.35), h, { flip: R() < 0.5, sway: 0.0145, root: 0.22, bright: 0.85 + R() * 0.1 }); }
  for (let x = CREST1; x < DOWN1 + 4; x += rnd(0.6, 1.0)) { const n = ['la9', 'la1', 'la9'][(R() * 3) | 0], h = rnd(1.3, 1.7); LENS2.put(n, x, g(x) - 2.55 - rnd(0, 0.3), h, { flip: R() < 0.5, sway: 0.014, root: 0.22, bright: 0.75 }); }
  const motesL = new Motes(W, 6.2, 70);
  // ---------------- air: swallows, motes in the gold, soft discs at the lens
  W.particles({ n: 7, kind: 8, bits: ['an12', 'an13'], box: [110, 9, 40], y0: 11, z0: -30, vel: [2.2, 0], wob: [3, 1.6, 0.6], size: [0.5, 0.75], alpha: 0.9, col: [1, 1, 1], lit: 0.6 });
  W.particles({ n: 9, kind: 8, bits: ['an12', 'an13', 'an14'], box: [70, 4, 16], y0: 4.5, z0: -16, vel: [3.4, 0], wob: [5, 2.6, 0.8], size: [0.34, 0.5], alpha: 0.95, col: [1, 1, 1], lit: 0.6 });
  W.particles({ n: 120, kind: 0, box: [44, 7, 16], y0: 0.6, z0: -9, vel: [0.1, 0.03], wob: [0.5, 0.3, 0.5], size: [0.03, 0.08], col: [1, 0.9, 0.62], alpha: 0.45, tw: 2, twAmt: 0.7 });
  bokeh(W, [1, 0.82, 0.6], 14, 0.07);
  await W.breathe();

  // ================================================================ sound: the field (bees, crickets), the fair, the wheels, the windmill
  const beds = {};
  const sounds = () => { if (beds.ok || !audio.ready) return; beds.ok = true;
    audio.sfxLoad(['lv_field', 'lv_fair', 'lv_wheel', 'lv_roll', 'lv_bell', 'lv_gust', 'lv_bees', 'lv_sneeze', 'lv_hat', 'lv_laugh', 'lv_thanks', 'lv_lid', 'lv_sack', 'lv_shake', 'lv_brake', 'lv_stand', 'lv_mill', 'lv_rooster', 'lv_donkey', 'lv_goat']);
    beds.field = audio.bed('lv_field'); beds.fair = audio.bed('lv_fair'); beds.roll = audio.bed('lv_roll'); beds.wheel = audio.bed('lv_wheel'); beds.mill = audio.bed('lv_mill', { rev: 0.1 }); };
  W.keep({ dispose: () => { for (const k of ['field', 'fair', 'roll', 'wheel', 'mill']) if (beds[k]) beds[k].stop(0.8); U.uWave.value.set(0, 4, 0, 0); document.body.classList.remove('lavcap'); document.body.classList.remove('capshade'); if (W.S) { W.S.camRot = 0; W.S.dogRot = 0; W.S.capTop = false; W.S.auto = 0; } } });
  const sfx = (n, o) => audio.sfx(n, o);

  // ================================================================ the bicycle: pedalled (held right), coasting, braking (left), freewheeling downhill
  W.drive = (S, Wd, dt, want) => {
    initAt(S);
    if (!V.ride) return false;
    const sl = slopeAt(S.px), busy = S.busy > 0 || !!V.dis;
    let pedal = want > 0 && !busy && !V.auto;
    // rolled to a spot by itself (handing the hat back): pedals gently there and stops
    if (V.auto) { const d = V.auto.to - S.px; pedal = d > 0.6 && S.vel < 1.2; if (d < 0.25 || V.auto.t > 6) { V.auto = null; } else V.auto.t += dt; if (d < 1.2) S.vel = Math.min(S.vel, Math.max(0.0, d * 1.4)); }
    const vtop = VMAX * (1 - clamp(sl * 2.2, 0, 0.45));
    if (pedal && S.vel < vtop) S.vel += Math.min(1.5, (vtop - S.vel) * 1.6 + 0.3) * dt;
    S.vel += -9.8 * Math.sin(Math.atan(sl)) * 0.62 * dt;                     // gravity along the slope
    S.vel -= (0.05 + 0.012 * S.vel) * S.vel * dt + (S.vel > 0.05 && !pedal ? 0.1 * dt : 0);   // rolling, air
    if (want < 0 || (busy && !V.auto)) S.vel -= (busy ? 1.6 + 0.8 * S.vel : 2.4) * dt;   // (busy: a soft stop, not a dead one)                  // the brakes
    if (Wd.acts.cur && Wd.acts.cur.hint && S.vel > 1.8 && !V.gust) S.vel = lerp(S.vel, 1.8, ease(dt, 1.6));   // something to answer in reach: slow down to answer it
    S.vel = clamp(S.vel, 0, 5.4);
    // the cranks: pushed round with the wheels while pedalling; freewheeling, the pedals come level and rest there
    V.pedal = pedal && S.vel < vtop + 0.6;
    if (V.pedal) V.a -= S.vel / DEV * 2 * PI * dt + (S.vel < 0.4 ? 1.2 * dt : 0);
    else { const tgt = Math.round(V.a / PI) * PI; V.a = lerp(V.a, tgt, ease(dt, 2.6)); }
    V.wa -= S.vel / BR * dt;
    V.push = lerp(V.push, V.pedal ? clamp(0.35 + Math.max(0, sl) * 5 + Math.max(0, vtop - S.vel) * 0.35, 0, 1) : 0, ease(dt, 4));
    // stopped: the near foot goes down on the road; off again as soon as it rolls
    V.still = S.vel < 0.12 && !pedal ? V.still + dt : 0;
    V.down = lerp(V.down, V.still > 0.25 || V.dis ? 1 : 0, ease(dt, V.still > 0.25 || V.dis ? 5 : 9));
    return true;
  };
  W.bar = (S, nx) => { initAt(S); return V.ride ? Math.min(nx, GATE - 0.2) : nx; };

  // ================================================================ moments
  const S0 = () => W.S || { px: 0, py: 0, dog: { x: 0, y: 0 } };
  const camF = { reachUp: 0 };   // (on foot: the hand rising with the hive's lid)
  const H = { hint: false, mill: false, roo: false, don: 0, goat: 0, bell: 0 };
  // started past the gate (a test, the chapter menu): on foot, the bicycle already parked there (checked before the first move)
  const initAt = (S) => { if (H.init) return; H.init = true; if (S.px > GATE + 0.5) { V.ride = false; V.w = 0; V.vis = 0; V.dis = { t: 9, parked: true, hop: 1 }; Object.assign(parked, { x: GATE - 0.2, y: g(GATE - 0.2), rot: 0, a: -0.4, wa: 0, on: 1 }); placeParked(); } };
  // the bell, any time on the bicycle (the action key while riding: there is no petting Moss in his basket)
  W.interact({ x: () => S0().px - 50, r: 99, once: false, again: 0.45, when: () => V.ride && !V.dis, onAct: (S) => { sfx('lv_bell', { g: 0.55 }); H.bell = S.t;
    if (abs(S.px - DONKX) < 9 && S.t - H.don > 6) { H.don = S.t; H.donT = 0.5; } else if (Math.random() < 0.6) S.dogBark = true; } });
  // 1. the picker's hat: a gust lifts it off her head, it comes tumbling across the lane and lands on Moss; hand it back
  const hatAct = W.interact({ x: PKX - 0.5, r: 4.8, hint: 'give back her hat', y: 2.6, when: () => hat.st === 2 && S0().px < PKX + 0.8, onAct: (S) => { hat.st = 3; hat.t = 0; S.busy = 4.2; notice(S, PKX, 4, 1); if (S.px < PKX - 1.35) V.auto = { to: PKX - 1.1, t: 0 }; } });
  // 2. the hive: the beekeeper's lid is stuck; lift it with him
  const hiveAct = W.interact({ x: lidX - 0.55, r: 1.25, hint: 'help lift the lid', y: 2.6, when: () => H.hive === 1, onAct: (S) => { H.hive = 2; H.hiveT = 0; if (NPC.k.gd) S.busy = 1.8; else touch(S, lidX - 0.05, { busy: 2.0, reach: 1.6, look: 3 }); } });
  // 3. the miller's sack: it gets away from him onto the lane; lift it back up to him
  const sackAct = W.interact({ x: () => sack.x - 0.4, r: 1.2, hint: 'lift the sack for him', y: 2.6, when: () => sack.st === 2, onAct: (S) => { sack.st = 3; sack.t = 0; touch(S, sack.x, { busy: 2.2, kneel: 1.1, reach: 1.8, look: 3 }); } });
  // parking the bicycle at the gate (it is parked anyway after a few seconds there)
  const parkAct = W.interact({ x: GATE - 0.8, r: 3.0, hint: 'park the bicycle', y: 1.25, when: () => V.ride && !V.dis && S0().vel < 1.2, onAct: () => { V.dis = { t: 0 }; } });
  W.def && null;

  // Moss: in the basket while riding (and out of it at the gate), after the bee by the lane
  const mossAt = (S, out) => { const r = S.camRot || 0, c = cos(r), s = sin(r), mx = BK.rack[0] + 0.15, my = BK.rack[1] - 0.02; out[0] = S.px + mx * c - my * s; out[1] = S.py + mx * s + my * c; return out; };
  const MP = [0, 0];
  const dogBk = { nose: 0, wind: 0, sneeze: false, lookAt: undefined, alert: false };
  W.dogCtl = (S, d, dt) => {
    if (V.ride && !(V.dis && V.dis.t > 0.75)) {
      mossAt(S, MP); d.x = MP[0]; d.y = MP[1]; d.z = 0; d.facing = 1; d.speed=(window.__nexoraSpeedMul?__nexoraSpeedMul(d.animSpeed = 0):(d.animSpeed = 0)); d.sit = true; d.lie = false; d.sniff = false;
      d.wag = 0;   // (owner r14: a wagging tail went through the basket; he sits still in it) d.alert = hat.st === 1 || (V.gust && V.gust.t < 3); d.pant = S.vel > 3.6 && !V.gust;
      S.dogRot = S.camRot || 0; return true;
    }
    S.dogRot = lerp(S.dogRot || 0, 0, ease(dt, 8));
    // the hop out of the basket, down onto the lane in front of the bicycle
    if (V.dis && V.dis.hop !== undefined && V.dis.hop < 1) { const u = V.dis.hop, x0 = V.dis.hx0, y0 = V.dis.hy0, x1 = GATE + 0.9, y1 = g(x1);
      d.x = lerp(x0, x1, u); d.y = lerp(y0, y1, u) + 0.55 * sin(PI * u); d.z = lerp(0, 0.4, u); d.facing = 1; d.speed=(window.__nexoraSpeedMul?__nexoraSpeedMul(d.animSpeed = 0):(d.animSpeed = 0)); d.sit = false; d.lie = false; d.sniff = false; d.wag = 0.8; d.alert = true; return true; }
    // 4. Moss's own: a sniff at the lavender by the lane, a sneeze, and a bee that circles his head
    if (H.snz && H.snz.st < 3) { const sn = H.snz, bx = SNZX - 0.1;
      const ad = abs(bx - d.x); if (sn.st === 0) { d.speed=(window.__nexoraSpeedMul?__nexoraSpeedMul(lerp(d.speed || 0, ad > 0.1 ? Math.min(3.2, 0.8 + ad * 2) : 0, ease(dt, 7))):(lerp(d.speed || 0, ad > 0.1 ? Math.min(3.2, 0.8 + ad * 2) : 0, ease(dt, 7)))); if (ad > 0.06) { d.facing = Math.sign(bx - d.x); d.x += d.facing * Math.min(ad, d.speed * dt); } d.animSpeed=(window.__nexoraSpeedMul?__nexoraSpeedMul(d.speed):(d.speed)); d.y = g(d.x); d.z = lerp(d.z, -0.55, ease(dt, 3)); d.sit = false; d.sniff = ad < 0.15; d.wag = 0.5; if (ad < 0.12) { sn.st = 1; sn.t = 0; } return true; }
      d.speed=(window.__nexoraSpeedMul?__nexoraSpeedMul(d.animSpeed = 0):(d.animSpeed = 0)); d.y = g(d.x); d.sniff = sn.st === 1 && sn.t < 1.0; d.sit = sn.st === 2 && sn.t > 2.2; d.wag = sn.st === 2 ? 1 : 0.5; d.alert = sn.st === 2; d.facing = 1; return true; }
    // the hive: he keeps well to the left of the camper while the bees are up (and snaps at them from there)
    if (H.hive >= 2 && H.hive < 9 && !V.ride && abs(S.px - HIVEX) < 4) { const tx = lidX - 2.5, ad = abs(tx - d.x); d.speed=(window.__nexoraSpeedMul?__nexoraSpeedMul(lerp(d.speed || 0, ad > 0.1 ? Math.min(3.0, 0.8 + ad * 2) : 0, ease(dt, 7))):(lerp(d.speed || 0, ad > 0.1 ? Math.min(3.0, 0.8 + ad * 2) : 0, ease(dt, 7)))); if (ad > 0.06) { d.facing = Math.sign(tx - d.x); d.x += d.facing * Math.min(ad, d.speed * dt); } d.animSpeed=(window.__nexoraSpeedMul?__nexoraSpeedMul(d.speed):(d.speed)); d.y = g(d.x); d.z = lerp(d.z, 0.35, ease(dt, 3)); d.sit = ad < 0.1 && !(H.duck > 0.4 && H.duck < 2.6); d.sniff = false; d.wag = 0.7; d.alert = true; if (d.speed < 0.2) d.facing = 1; return true; }
    // the flour: he jumps back from the thump, then shakes it off
    if (((sack.st >= 1 && sack.st < 3 && sack.t < 2.6) || sack.st === 3 || (sack.st >= 4 && abs(S.px - MX) < 3.5)) && S.px > SACKX - 6) { const tx = sack.st >= 3 ? S.px - 1.15 : sack.x - 1.9, ad = abs(tx - d.x); d.speed=(window.__nexoraSpeedMul?__nexoraSpeedMul(lerp(d.speed || 0, ad > 0.1 ? Math.min(3.0, 0.8 + ad * 2) : 0, ease(dt, 7))):(lerp(d.speed || 0, ad > 0.1 ? Math.min(3.0, 0.8 + ad * 2) : 0, ease(dt, 7)))); if (ad > 0.06) { d.facing = Math.sign(tx - d.x); d.x += d.facing * Math.min(ad, d.speed * dt); } d.animSpeed=(window.__nexoraSpeedMul?__nexoraSpeedMul(d.speed):(d.speed)); d.y = g(d.x); d.z = lerp(d.z, 0.4, ease(dt, 3)); d.sit = false; d.sniff = false; d.wag = 0.6; d.alert = true; if (d.speed < 0.2) d.facing = 1; return true; }
    return false;
  };

  // a whole layer faded through its sprites' own alpha (kept from when they were put), hidden when gone
  const layerFade = (L, a) => { const s = L.s; if (!s.base) s.base = Float32Array.from({ length: s.n }, (_, i) => s.aLook[i * 4 + 2]); for (let i = 0; i < s.n; i++) s.aLook[i * 4 + 2] = s.base[i] * a; s.at[4].needsUpdate = true; s.mesh.visible = a > 0.002; };
  // ================================================================ every frame
  let gust0 = null;
  W.ticks.push((S, dt, T) => {
    W.S = S; sounds();
    initAt(S);
    const P = S.px, fy = S.py, onBike = V.ride;
    // ---- the bicycle on the camper and in the world
    const sl = slopeAt(P), pitch = onBike ? Math.atan(sl) : 0;
    S.camRot = lerp(S.camRot || 0, onBike ? pitch : 0, ease(dt, 10));
    if (onBike || V.w > 0.001) {
      if (V.dis) {
        const D = V.dis; D.t += dt;
        if (D.t < 0.05 && !D.snd) { D.snd = 1; sfx('lv_brake', { g: 0.5 }); }
        if (D.t > 0.6 && D.hop === undefined) { mossAt(S, MP); D.hop = 0; D.hx0 = MP[0]; D.hy0 = MP[1]; S.dogBark = true; }
        if (D.hop !== undefined && D.hop < 1) { D.hop = Math.min(1, D.hop + dt / 0.62); if (D.hop >= 1) { S.dogShake = true; sfx('lv_shake', { g: 0.5 }); } }
        V.off = sstep(1.25, 2.15, D.t);
        if (D.t > 2.2 && !D.parked) { D.parked = true; sfx('lv_stand', { g: 0.7 }); Object.assign(parked, { x: P, y: fy, rot: S.camRot || 0, a: V.a, wa: V.wa }); }
        if (D.parked) { V.vis = Math.max(0, V.vis - dt / 0.25); parked.on = 1 - V.vis; placeParked(); }
        if (D.t > 2.35) V.w = Math.max(0, V.w - dt / 0.55);
        if (D.t > 2.4 && V.ride) { V.ride = false; W.ctlHint = true; }
      }
      poseBike(V.vis); camB.bike = bike; camB.wind = onBike ? -clamp(S.vel / 4.5 + (V.gust && V.gust.hit ? 0.6 : 0), 0, 1) : 0;
      W.camIn = camB;
    } else if (W.camIn === camB) W.camIn = null;
    { const close = (S.zoom || 1) < 0.72 && P > CREST1 && P < DOWN1 + 8, a0 = H.closeA === undefined ? (close ? 1 : 0) : H.closeA, a = clamp(a0 + (close ? dt : -dt) / 0.9, 0, 1);
      if (a !== H.closeA) { H.closeA = a; const e = sm(a); for (const L of NEAR) layerFade(L, 1 - e); layerFade(LENS, e); layerFade(LENS2, e); } }
    // the basket on its rack (and Moss in it), tilted with the bicycle
    { const r = S.camRot || 0, c = cos(r), s = sin(r), bx = BK.rack[0] + BASK.dx, by = BK.rack[1] + BASK.dy, x = P + bx * c - by * s, y = fy + bx * s + by * c, on = V.ride || (V.dis && !V.dis.parked) ? 1 : 0;
      BKL.s.move(bBack, x, y); BKL.s.rot(bBack, r); BKL.s.look(bBack, on * (W.is3D ? 1 : 1)); BKF.s.move(bFront, x, y); BKF.s.rot(bFront, r); BKF.s.look(bFront, on && !(V.dis && V.dis.hop >= 1) ? 1 : 0); }
    // Moss drawn a little smaller in the basket (it is a small basket for a dog), back to his size as he hops out
    { const hop = V.dis && V.dis.hop !== undefined ? sstep(0, 1, V.dis.hop) : 0, k = V.ride || (V.dis && hop < 1) ? lerp(MOSS_K, 1, hop) : 1; V.mk = k;
      if (k < 0.999) { const d = W.dog; for (const B of [W.dogBack, W.dogFront]) B.size(0, d.wM * k, d.hM * k); } }
    // the wheels' contact shadows and the bicycle's own
    { const on = onBike ? V.vis : 0, r = S.camRot || 0; for (const [i, q] of [[0, BK.rear], [1, BK.front]]) { const x = P + q[0] * cos(r); WS.s.move(wsh[i], x, g(x) + 0.008); WS.s.rot(wsh[i], Math.atan(slopeAt(x))); WS.s.look(wsh[i], 0.55 * on); } WS.s.move(wsh[2], P, g(P) + 0.01); WS.s.rot(wsh[2], Math.atan(slopeAt(P))); WS.s.look(wsh[2], 0.4 * on); if (onBike) { W.shadows.s.look(0, 0); W.shadows.s.look(1, 0); } else if (!H.shOn) { H.shOn = true; W.shadows.s.look(0, 0.8); W.shadows.s.look(1, 0.7); } }
    // 2D characters (no 3D frame to carry the bicycle): the parked pieces ride along under the camper instead
    if (!W.is3D && onBike) { Object.assign(parked, { x: P, y: fy, rot: S.camRot || 0, a: V.a, wa: V.wa, on: 1 }); placeParked(); }
    // dust off the back tyre at speed, a puff when the foot goes down
    if (onBike && S.vel > 2.2 && Math.random() < dt * (S.vel - 1.6) * 3) W.puff(P + BK.rear[0] - 0.2, g(P + BK.rear[0]) + 0.05, { n: 1, name: 'dust', spread: 0.3, vx: -0.4, up: 0.25, size: 0.16, grow: 2.2, life: 1.2, alpha: 0.32, grav: -0.05, z: 0.1 });
    // Moss in the basket: ears back, nose up into the wind; the scarf streams
    if (onBike && !(V.dis && V.dis.t > 0.75)) { dogBk.wind = clamp(S.vel / 4.2, 0, 1) + (V.gust && V.gust.t < 4 ? 0.4 : 0) + (dogBk.gust ? 0.9 : 0); dogBk.nose = clamp((S.vel - 1.2) / 2.5, 0, 1) * (hat.st === 2 ? 0.3 : 1); W.dogIn = dogBk; }
    else if (W.dogIn === dogBk) W.dogIn = null;
    // ---- sound: the field's hum, the tyres, the freewheel ticking when coasting, the fair, the windmill
    if (beds.field) beds.field.set(0.72 * (1 - sstep(GATE + 6, GATE + 24, P)) * (V.gust ? 0.55 : 1));
    if (beds.fair) beds.fair.set(0.8 * sstep(GATE + 8, GATE + 26, P));
    if (beds.roll) beds.roll.set(onBike ? clamp(S.vel / 3, 0, 1.2) * 0.7 : 0);
    if (beds.wheel) beds.wheel.set(onBike && !V.pedal && S.vel > 0.6 ? clamp(S.vel / 4, 0.2, 1) * 0.75 : 0);
    if (beds.mill) { const d = abs(P - MILLX); beds.mill.set(0.6 * (1 - sstep(6, 26, d)), clamp((MILLX - P) / 20, -0.7, 0.7)); }
    if (!H.roo && P > GATE + 12) { H.roo = true; sfx('lv_rooster', { g: 0.45, rev: 0.2, pan: -0.3 }); }
    if (!H.goat && abs(P - 22) < 6) { H.goat = 1; sfx('lv_goat', { g: 0.3, pan: 0.2 }); }
    // ---- the windmill's sails, the donkey, the goats, the hens, the dancers
    sailA -= dt * (0.28 + (V.gust && V.gust.t < 4 ? 0.25 * sin(PI * clamp(V.gust.t / 4, 0, 1)) : 0)); MILL.s.rot(sails, sailA);
    if (H.donT !== undefined) { H.donT -= dt; if (H.donT <= 0 && !H.donS) { H.donS = 1; sfx('lv_donkey', { g: 0.55, pan: clamp((DONKX - P) / 10, -0.7, 0.7) }); H.donB = 2.2; } }
    if (H.donB > 0) { H.donB -= dt; } const db = H.donB > 0 ? 1 : 0; AN.s.look(donkA, 1 - db); AN.s.look(donkB, db); if (H.donB <= 0 && H.donS) { H.donS = 0; H.donT = undefined; }
    AN.s.move(goat1, 21.5, g(21.5) - 0.03 + 0.008 * abs(sin(T * 1.7)));
    for (const h of hens) { h.t -= dt; if (h.t < 0) { h.t = 0.8 + Math.random() * 2.4; h.hop = 0.22; h.dx = (Math.random() - 0.5) * 0.5; if (abs(h.x + h.dx - h.x0) > 0.7) h.dx = -h.dx; h.fl = h.dx < 0 ? !(h.n === 'an8') : h.n === 'an8' ? false : true; }
      if (h.hop > 0) { h.hop -= dt; const u = 1 - h.hop / 0.22; h.x += h.dx * dt / 0.22; HEN.s.move(h.i, h.x, g(h.x) - 0.02 + 0.05 * sin(PI * u)); HEN.s.move(h.sh, h.x, g(h.x) + 0.01); } }
    dance.set(frac(T * 0.27) < 0.5 ? 0 : 1);
    // the honey woman: holds out a jar as he passes; ducks and laughs when the bees come up out of the hive
    if (H.duck !== undefined) { H.duck += dt; if (H.duck > 4.6) H.duck = undefined; }
    honey.set(H.duck !== undefined ? (H.duck < 1.9 ? 2 : 3) : abs(P - 236.9) < 3.2 && !onBike ? 1 : 0);
    // ---- 1. the hat
    if (hat.st === 0 && P > PKX - 12 && P < PKX + 2) { hat.st = 1; hat.t = 0; hat.x = PKX + 0.05; hat.y = g(PKX) + 1.78; hat.z = -2.3; picker.set(1); sfx('lv_hat', { g: 0.45 }); notice(S, PKX, 2.5, 2); gust0 = { t: 0, x: PKX }; }
    if (hat.st === 1) {
      hat.t += dt; const u = clamp(hat.t / 1.7, 0, 1); mossAt(S, MP); const tx = MP[0] + 0.06, ty = MP[1] + 0.47 + (W.dog.petPts ? 0 : 0);
      const bx = lerp(PKX + 0.05, tx, u) + sin(u * PI * 2) * 0.4, by = lerp(g(PKX) + 1.78, ty, u) + sin(u * PI) * 1.2;
      hat.x = lerp(bx, tx, sstep(0.55, 1, u)); hat.y = lerp(by, ty, sstep(0.55, 1, u)); hat.z = lerp(-2.3, 0, sstep(0, 0.9, u)); hat.rot = sin(hat.t * 6.5) * 0.7 * (1 - u) - 0.1;
      if (hat.t > 0.5) picker.set(2);
      if (u >= 1) { hat.st = 2; hat.t = 0; S.dogBark = true; notice(S, MP[0], 2.5, 1.5); }
    }
    if (hat.st === 2) { hat.t += dt; mossAt(S, MP); const mk = V.mk || 1, hx = W.dog.petPts ? MP[0] + (W.dog.petPts.neck[0] + 0.02) * mk : MP[0] + 0.21 * mk, hy = W.dog.petPts ? MP[1] + (W.dog.petPts.neck[1] + 0.13) * mk : MP[1] + 0.68 * mk;
      hat.x = lerp(hat.x, hx, ease(dt, 18)); hat.y = lerp(hat.y, hy, ease(dt, 18)); hat.z = 0; hat.rot = lerp(hat.rot, -0.34 + 0.05 * sin(T * 2.1), ease(dt, 8));
      if (hat.t > 1.2 && picker.cur === 2) picker.set(0 + 1);
      // skipped (rode on, or left a long while): Moss shakes it off and the wind takes it back to her
      if ((P > PKX + 7 || hat.t > 14) && !V.auto) { hat.st = 5; hat.t = 0; hat.x0 = hat.x; hat.y0 = hat.y; S.dogShake = true; }
    }
    if (hat.st === 3) { // handed back: the bike rolls up to her and stops, the camper lifts it off Moss and holds it out to her
      hat.t += dt; S.busy = Math.max(S.busy, 0.3); const c = W.camper, rdy = S.vel < 0.15 && !V.auto;
      // (still rolling up to her: the hat rides on Moss's head until the bicycle stops)
      if (!rdy) { hat.t = Math.min(hat.t, 0.01); mossAt(S, MP); const mk = V.mk || 1; hat.x = W.dog.petPts ? MP[0] + (W.dog.petPts.neck[0] + 0.02) * mk : MP[0] + 0.21 * mk; hat.y = W.dog.petPts ? MP[1] + (W.dog.petPts.neck[1] + 0.13) * mk : MP[1] + 0.68 * mk; hat.z = 0; }
      const hw = c.hand ? [S.px + c.hand[0], S.py + c.hand[1]] : [S.px + 0.2, S.py + 1.1];
      const k = sstep(0.15, 0.7, hat.t), k2 = sstep(1.0, 1.9, hat.t);
      camB.reachUp = 0.42 * sstep(0, 0.45, hat.t) * (1 - sstep(2.3, 2.9, hat.t)) + 0.25 * k2 * (1 - sstep(2.3, 2.9, hat.t)); camB.lookAt = hat.t < 0.9 ? 0.6 : PKX - S.px;
      if (hat.t < 1.0) { hat.x = lerp(hat.x, hw[0] + 0.05, ease(dt, 10 * k + 0.01)); hat.y = lerp(hat.y, hw[1] + 0.03, ease(dt, 10 * k + 0.01)); }
      else { const ex = PKX - 0.12, ey = g(PKX) + 1.41; hat.x = lerp(hw[0] + 0.05, ex, k2); hat.y = lerp(hw[1] + 0.03, ey, k2) + (0.18 + 0.25 * clamp(abs(ex - hw[0]) - 0.8, 0, 2)) * sin(PI * k2); hat.z = lerp(0, -2.3, k2); }
      hat.rot = lerp(hat.rot, 0, ease(dt, 5));
      if (hat.t > 1.75 && picker.cur < 3) { picker.set(3); sfx('lv_laugh', { g: 0.6 }); S.dogBark = true; }
      if (hat.t > 1.95) hat.vis = 0;
      if (hat.t > 3.2 && picker.cur === 3) picker.set(5);
      if (hat.t > 4.0 && picker.cur === 5) { picker.set(6); hat.st = 4; hat.t = 0; camB.reachUp = 0; camB.lookAt = undefined; }
    }
    if (hat.st === 4) { hat.t += dt; if (hat.t > 2.4 && picker.cur === 6) picker.set(7); }
    if (hat.st === 5) { hat.t += dt; const u = sstep(0, 2.2, hat.t), ex = PKX - 0.12, ey = g(PKX) + 1.41; hat.x = lerp(hat.x0, ex, u) - sin(u * PI) * 0.6; hat.y = lerp(hat.y0, ey, u) + sin(u * PI) * 1.4; hat.z = lerp(0, -2.3, u); hat.rot = sin(hat.t * 7) * 0.8 * (1 - u);
      if (u >= 1) { hat.st = 4; hat.t = 0; picker.set(3); sfx('lv_laugh', { g: 0.6 }); } }
    { const vis = hat.st === 1 || hat.st === 2 || hat.st === 5 || (hat.st === 3 && !(hat.vis === 0)) ? 1 : 0; HAT.s.move(hat.i, hat.x, hat.y, hat.z); HAT.s.rot(hat.i, hat.rot); HAT.s.look(hat.i, vis); }
    if (hat.st !== 3 && camB.lookAt !== undefined && !H.lookHold) camB.lookAt = undefined;
    // the small gust that took her hat: a ripple through the near rows
    if (gust0) { gust0.t += dt; const u = gust0.t / 1.6; if (u >= 1) gust0 = null; else if (!V.gust) { U.uWaveD.value.set(0.97, 0.24); U.uWave.value.set(0.97 * (PKX - 6 + 14 * u), 2.2, 0.45 * sin(PI * u), 0); } }
    // ---- the signature: the gust rolling across the whole valley as they freewheel down
    if (!V.gustDone && !V.gust && onBike && P > CREST1 + 11 && P < DOWN1 - 18) { V.gust = { t: 0, x: P }; sfx('lv_gust', { g: 1.25 }); audio.musicDuck && audio.musicDuck(0.4, 6); }
    if (V.gust) {
      const G = V.gust; G.t += dt; const D = 4.8, u = clamp(G.t / D, 0, 1), nx = 0.26, nz = 0.966;
      const zf = lerp(-24, 12, sstep(0, 1, u) * 0.35 + u * 0.65), str = 2.3 * sstep(0, 0.12, u) * (1 - sstep(0.82, 1, u));
      U.uWaveD.value.set(nx, nz); U.uWave.value.set(nx * (S.camX - 4) + nz * zf, 5.6, str, 0);
      for (const r of EX.wr) { const z = zf + r.dz, a = 0.6 * sstep(0, 0.6, G.t) * (1 - sstep(D - 0.3, D + 0.2, G.t)), x = S.camX + r.dx + G.t * 1.4 + 0.3 * sin(T * 2 + r.ph), f = W.F(r.n);
        WRL.s.size(r.i, r.len, r.len / f.aspect * 1.6); WRL.s.move(r.i, x, g(x) + r.dy * (z > -4 ? 0.8 : 1) + 0.15 * sin(T * 1.7 + r.ph), Math.min(z, -1.2)); WRL.s.rot(r.i, 0.04 * sin(T * 1.3 + r.ph)); WRL.s.look(r.i, a); }
      // petals and bees lift as the front passes each depth, across the frame
      const xc = S.camX, span = 14 + Math.max(0, -zf) * 0.9;
      if (zf < -0.8 && zf > -30) for (let k = 0; k < 4; k++) if (Math.random() < dt * 40) { const x = xc + (Math.random() - 0.5) * span * 2, z = zf + (Math.random() - 0.5) * 3; motesB.emit(x, g(x) + 0.5 + Math.random() * 0.6, Math.min(-0.6, z), { names: ['bt11', 'bt13', 'bt14', 'bt13'], up: 1.3, vx: 1.8, vs: 0.9, vz: 1.2, size: 0.17, life: 3.4, wob: 0.6, spin: 7, grav: -0.25 }); }
      if (zf > -3 && zf < 9) for (let k = 0; k < 2; k++) if (Math.random() < dt * 22) { const x = S.camX + (Math.random() - 0.75) * 5; motesL.emit(x, g(x) - 0.7 + Math.random() * 0.4, 5.2 + Math.random() * 1.0, { names: ['bt13', 'bt11', 'bt14', 'bt13'], up: 0.2, vx: 2.6, vs: 1.0, vz: 0.6, size: 0.05, life: 1.6, wob: 0.4, spin: 9, grav: -0.1, alpha: 1 }); }
      if (!G.hit && zf > -1.2) { G.hit = true; G.waveT = 1.9; sfx('lv_bell', { g: 0.5, at: 0.15 }); sfx('lv_gust', { g: 1.1, rate: 1.15 }); audio.musicDuck && audio.musicDuck(0.25, 5); S.dogBark = true;
        // the gust reaches the riders: a burst of lavender sprigs and florets streams past close to the lens
        for (let k = 0; k < 14; k++) { const x = S.camX - 6 + Math.random() * 7; motesL.emit(x, g(x) - 0.75 + Math.random() * 0.45, 4.6 + Math.random() * 1.2, { names: ['bt14', 'bt11', 'bt13', 'bt14'], up: 0.25, vx: 4.2, vs: 1.0, vz: 0.4, size: 0.05 + Math.random() * 0.04, life: 1.8, wob: 0.3, spin: 7, grav: -0.1, alpha: 1 }); } }
      camB.gustW = G.hit && G.waveT > -0.6 ? 0.7 : 0; dogBk.gust = G.hit && G.waveT > -0.6;
      if (G.waveT > 0) G.waveT -= dt; { const j = G.waveT > 0; camB.wave = false; camB.reachUp = j ? 0.89 + 0.025 * sin(T * 6) : 0; camB.reachUpH = j ? 1.2 : 0; camB.lookAt = undefined; camB.lookUp = j; camB.lean = j ? -0.12 : 0; }
      // (the arm out and up in front of him, the elbow a little bent, the hand grasping at the air, his face forward and lifted to the wind.
      // owner v33: kept forward of the shoulder, about 110 degrees from the body at most: higher, straight overhead, the rig's armpit tears)
      if (zf > -1 && zf < 8 && Math.random() < dt * 45) { const x = S.px + (Math.random() - 0.4) * 9; motesF.emit(x, g(x) + 0.4 + Math.random() * 0.6, 0.8 + Math.random() * 2.5, { names: ['bt11', 'bt13', 'bt14', 'bt13', 'bt15'], up: 1.1, vx: 2.4, vs: 0.9, vz: 0.6, size: 0.1, life: 2.8, wob: 0.7, spin: 8, grav: -0.3 }); }
      if (!G.bees && zf > -12) { G.bees = true; sfx('lv_bees', { g: 0.5 }); for (let k = 0; k < 8; k++) { const x0 = S.px - 6 + Math.random() * 12, z0 = -6 + Math.random() * 4, y0 = g(x0) + 0.4 + Math.random() * 0.5; const up = 0.8 + Math.random() * 1.6, dx = 2 + Math.random() * 3, t0 = G.t + Math.random() * 0.8, ph = Math.random() * 6; beesB.send(k, (TT, b) => { const w = clamp((G.t - t0) / 3.0, 0, 1); b.ta = sstep(0, 0.1, w) * (1 - sstep(0.7, 1, w)); return [x0 + dx * w + 0.5 * cos(TT * 3 + ph) * w, g(x0) + 0.4 + up * w + 0.3 * sin(TT * 2.5 + ph) * w, z0]; }, { at: [x0, y0, z0], sp: 0.6, s: 0.07 }); } }
      if (G.t > D + 0.2) { for (const r of EX.wr) WRL.s.look(r.i, 0); camB.gustW = 0; dogBk.gust = false; V.gust = null; V.gustDone = true; U.uWave.value.z = 0; camB.wave = false; camB.reachUp = 0; camB.reachUpH = 0; camB.lookAt = undefined; camB.lookUp = false; camB.lean = 0; for (const b of beesB.b) b.tgt = null; }
    }
    // ---- the crest, the windmill: a line; the descent's camera stays wide
    // ---- at the gate: parked anyway after a few seconds' wait there
    if (V.ride && !V.dis && P > GATE - 1.6 && S.vel < 0.1) { H.gateT = (H.gateT || 0) + dt; if (H.gateT > 4.5) V.dis = { t: 0 }; } else H.gateT = 0;
    // ---- 4. Moss's sneeze and the bee
    if (!H.snz && !V.ride && P > SNZX - 4.2 && P < SNZX + 3 && abs(S.dog.x - SNZX) < 6) H.snz = { st: 0, t: 0, T: 0 };
    if (H.snz && H.snz.st < 3) { const sn = H.snz; sn.t += dt; sn.T += dt;
      if (sn.st === 1 && sn.t > 1.05) { sn.st = 2; sn.t = 0; W.dogIn = { sneeze: true }; sfx('lv_sneeze', { g: 0.8 }); notice(S, SNZX, 3, 0);
        const d = S.dog; bees.send(0, (TT, b) => { const hx = d.x + (W.dog.mouth ? W.dog.mouth[0] * d.facing : 0.45), hy = d.y + (W.dog.mouth ? W.dog.mouth[1] : 0.5) + 0.1, o = sn.st === 2 && sn.t < 3.3 ? 1 : 0;
          return o ? [hx + 0.28 * cos(TT * 4.2), hy + 0.12 + 0.16 * sin(TT * 5.3), 0.3] : [hx + 2 + (sn.t - 3.3) * 2, hy + 1.5 + (sn.t - 3.3) * 1.5, 0.3]; }, { at: [SNZX + 0.1, g(SNZX) + 0.45, 0.2], sp: 1.2 }); }
      if (sn.st === 2) { if (sn.t > 0.12 && W.dogIn && W.dogIn.sneeze) W.dogIn = null; const bb = bees.b[0];
        if (sn.t > 0.5 && sn.t < 3.4) { W.dogIn = { lookAt: bb.x - S.dog.x, play: sn.t > 1.4 && sn.t < 2.4, alert: true }; }
        if (sn.t > 3.4 && W.dogIn && W.dogIn.lookAt !== undefined) W.dogIn = null;
        if (sn.t > 3.3) bb.ta = 1 - sstep(3.3, 4.6, sn.t);
        if (sn.t > 4.6) { sn.st = 3; bb.tgt = null; } }
      if (sn.T > 6.5 && sn.st < 3) { sn.st = 3; bees.b[0].tgt = null; if (W.dogIn && !W.dogIn.nose) W.dogIn = null; } }
    // ---- 2. the hive
    if (!H.hive && !V.ride && P > HIVEX - 7) { H.hive = 1; H.hiveT = 0; }
    const K3 = NPC.k.gd, M3 = NPC.m.gd;
    const gmid = (n, o) => { const d = n.gd; o[0] = n.x - NK * (d.gL[0] + d.gR[0]) / 2; o[1] = g(n.x) + NK * (d.gL[1] + d.gR[1]) / 2; return o; };
    if (K3) {
      const KN = NPC.k, GM = H.gm || (H.gm = [0, 0]);
      if (H.hive === 1) { H.hiveT += dt; if (H.hiveT > 9 || P > HIVEX + 5) { H.hive = 3; H.hiveT = 0; } }   // skipped: he manages it himself
      if (H.hive >= 2 && H.hive < 9) { H.hiveT += dt; const t = H.hiveT;
        if (!H.hp) { const d = lidX - 1.05 - P;
          if (H.hive === 2 && abs(d) > 0.06 && H.hiveT < 1.6) { S.auto = Math.sign(d); S.busy = Math.max(S.busy, 0.3); }
          else { if (H.hive === 2) { S.auto = 0; touch(S, lidX - 0.3, { busy: 2.6, reach: 2.2, look: 3 }); W.camIn = camF; } H.hp = 1; K3.play('lift', { loop: false }); } }
        if (W.camIn === camF) { camF.reachUp = K3.cur === 'lift' ? 0.35 * sstep(0.2, 0.36, K3.u) + 0.45 * sstep(0.36, 0.55, K3.u) * (1 - sstep(0.62, 0.8, K3.u)) : 0; if (K3.cur !== 'lift') W.camIn = null; }
        const ph = K3.cur, u = K3.u;
        if (ph === 'lift' && u > 0.36 && !H.lidS) { H.lidS = 1; if (H.duck === undefined) H.duck = 0; sfx('lv_lid', { g: 0.55 }); sfx('lv_bees', { g: 0.3, at: 0.3 });
          for (let q = 0; q < 12; q++) { const ph2 = q * 0.7, r0 = 0.15 + (q % 4) * 0.1, t0 = t; beesB.send(q, (TT, b) => { const w = clamp((H.hiveT - t0) / 4.5, 0, 1); b.ta = 1 - sstep(0.75, 1, w); return [lidX + r0 * 1.6 * cos(TT * 2.2 + ph2) * (0.4 + w), g(HIVEX) + 1.0 + w * 2.0 + 0.2 * sin(TT * 3 + ph2), -1.5 + 0.35 * sin(TT * 2.2 + ph2)]; }, { at: [lidX + (q % 3 - 1) * 0.15, g(HIVEX) + 0.95, -1.5], sp: 0.8 }); } }
        if (ph === 'lift' && u >= 1 && t > 2.8) K3.play('aside', { loop: false });
        if (ph === 'aside' && u >= 1) K3.play('comb', { loop: false });
        if (ph === 'comb' && u >= 1 && !H.waved) { H.waved = 1; K3.play('wave', { loop: false }); if (H.hive === 2) sfx('lv_thanks', { g: 0.8 }); }
        if (ph === 'wave' && u >= 1) { K3.play('comb', { loop: false, at: 1, fade: 0.4 }); H.hive = 9; }
        // the lid: in his hands from the moment they close on it, until he lets it go in front of him; then it slides down to lean on the hive
        const carry = (ph === 'lift' && u > 0.33) || (ph === 'aside' && u < 0.62);
        if (carry) { gmid(KN, GM); K3.hold('lid'); HIVE.s.look(lid, 0); H.lidAt = [GM[0], GM[1]]; }
        else if (H.lidAt && (ph !== 'lift')) { H.lidT = (H.lidT || 0) + dt; const e = sstep(0, 0.55, H.lidT), fx = lidX - 0.02, fy = g(lidX) - 0.035;
          HIVE.s.move(lid, lerp(H.lidAt[0], fx, e), lerp(H.lidAt[1] - lidH * 0.5, fy, e) + 0.12 * sin(PI * e)); HIVE.s.rot(lid, 0.15 * sin(PI * e)); HIVE.s.look(lid, 1); }
        // the comb, drawn out of the hive and held up before his chest (in his far hand while the near one waves)
        const cv = (ph === 'comb' && u > 0.33) || ph === 'wave';
        if (cv) K3.hold('comb', ph === 'wave' ? 'L' : 'mid'); else if (!carry) K3.hold(null);
        if (ph === 'lift' && u < 0.33) { HIVE.s.move(lid, lidX, lidY); HIVE.s.look(lid, 1); }
      }
      if (H.hive === 9) { K3.hold('comb'); for (let q = 0; q < 12; q++) if (beesB.b[q].tgt && H.hiveT > 12) beesB.b[q].tgt = null; H.hiveT += dt; }
    } else {
    if (H.hive === 1) { H.hiveT += dt; keeper.set(0); if (H.hiveT > 9 || P > HIVEX + 5) { H.hive = 3; H.hiveT = 0; } }   // skipped: he manages it himself
      if (H.hive >= 2 && H.hive < 9) { H.hiveT += dt; const t = H.hiveT, k = H.hive === 3 ? 0.6 : 0;
      const u = sstep(0.35 - k * 0.3, 1.0 - k * 0.3, t), wob = sin(t * 18) * 0.01 * (1 - u);
      HIVE.s.move(lid, lidX + 0.3 * u, lidY + 0.42 * u + wob); HIVE.s.rot(lid, -0.1 * u + wob * 3); HIVE.s.look(lid, t < 1.15 - k * 0.3 ? 1 : 0);
      if (t > 1.05 - k * 0.3 && keeper.cur === 0) { keeper.set(1); if (H.duck === undefined) H.duck = 0; sfx('lv_lid', { g: 0.55 }); sfx('lv_bees', { g: 0.3, at: 0.3 });
        for (let q = 0; q < 12; q++) { const ph = q * 0.7, r0 = 0.15 + (q % 4) * 0.1, t0 = t; beesB.send(q, (TT, b) => { const w = clamp((H.hiveT - t0) / 4.5, 0, 1); b.ta = 1 - sstep(0.75, 1, w); return [HIVEX - 0.3 + r0 * 1.6 * cos(TT * 2.2 + ph) * (0.4 + w), g(HIVEX) + 1.0 + w * 2.0 + 0.2 * sin(TT * 3 + ph), -1.5 + 0.35 * sin(TT * 2.2 + ph)]; }, { at: [HIVEX - 0.3 + (q % 3 - 1) * 0.15, g(HIVEX) + 0.95, -1.5], sp: 0.8 }); } }
      if (t > 2.6 - k && keeper.cur === 1) { keeper.set(2); if (H.hive === 2) S.dogBark = false; }
      if (t > 5.2 - k && keeper.cur === 2) { keeper.set(3); if (H.hive === 2) sfx('lv_thanks', { g: 0.8 }); }
      if (t > 8.5) { H.hive = 9; for (let q = 0; q < 12; q++) beesB.b[q].tgt = null; } }
    }
    // ---- 3. the sack
    if (M3) {
      const MN = NPC.m, GM = H.gm2 || (H.gm2 = [0, 0]);
      let held = sack.st === 0 || sack.st === 4 || sack.st === 7;
      if (sack.st === 0 && !V.ride && P > SACKX - 3.6) { sack.st = 1; sack.t = 0; M3.play('trip', { loop: false, fade: 0.15 }); }
      if (sack.st === 1) { sack.t += dt;
        if (M3.cur === 'trip' && M3.u < 0.34) { held = true; gmid(MN, GM); sack.x = GM[0]; sack.y = GM[1]; sack.z = NZ + 0.02; sack.x0 = sack.x; sack.y0 = sack.y; sack.ft = 0; }
        else { sack.ft += dt; const u = clamp(sack.ft / 0.6, 0, 1), x1 = SACKX + 0.1; sack.x = lerp(sack.x0, x1, u); sack.y = lerp(sack.y0, g(x1), u) + 0.5 * sin(PI * u); sack.rot = -2.4 * u; sack.z = lerp(NZ + 0.02, 0.05, u);
          if (u >= 1) { sack.st = 2; sack.t = 0; sack.rot = -1.45; sfx('lv_sack', { g: 0.6 }); if (EX.cp.t > 0) EX.cp.t = 0; for (let k = 0; k < 7; k++) W.puff(sack.x + (k - 3) * 0.1, g(sack.x) + 0.12, { n: 1, name: 'flour', spread: 0.6, up: 0.5, vx: (k - 3) * 0.25, size: 0.3, grow: 2.2, life: 1.6, alpha: 0.6, grav: -0.08, z: 0.2 }); notice(S, sack.x, 2.5, 2); } } }
      if (M3.cur === 'trip' && M3.u >= 1) M3.play('empty', { fade: 0.4 });
      if (sack.st === 2) { sack.t += dt; if (sack.t > 0.9 && !sack.shk) { sack.shk = 1; S.dogShake = true; sfx('lv_shake', { g: 0.55 }); for (let k = 0; k < 4; k++) W.puff(S.dog.x, S.dog.y + 0.4, { n: 1, name: 'flour', spread: 0.5, up: 0.4, size: 0.2, grow: 2, life: 1.2, alpha: 0.4, z: 0.4 }); }
        /* (skipped, it stays where it fell, the miller looking at it, until someone lifts it for him: nothing vanishes) */ }
      if (sack.st === 3) { sack.t += dt; S.busy = Math.max(S.busy, 0.3); const c = W.camper, hw = c.hand ? [S.px + c.hand[0] * S.facing, S.py + c.hand[1]] : [S.px + 0.3, S.py + 0.8];
        // lifted, then carried on up to him (an arm's length away) and handed over, hand to hand
        if (sack.t > 1.05 && sack.arr === undefined) { const d = MN.x - 1.2 - S.px; if (d > 0.05 && sack.t < 4) S.auto = 1; else { S.auto = 0; sack.arr = sack.t; S.reachT = 1.4; } }
        const ta = sack.arr !== undefined ? sack.arr : 99, tx = MN.x - 0.5, ty = g(MN.x) + 0.95, u1 = sstep(0.45, 1.0, sack.t), u2 = sstep(ta + 0.15, ta + 0.7, sack.t);
        if (sack.arr !== undefined && M3.cur !== 'take') M3.play('take', { loop: false });
        if (!sack.grab && (Math.hypot(hw[0] - sack.x, hw[1] - (g(sack.x) + 0.32)) < 0.14 || sack.t > 1.2)) { sack.grab = 1; sack.gt = sack.t; }
        if (u2 <= 0 && !sack.grab) { sack.y = g(sack.x); sack.rot = -1.45 + 0.06 * sin(sack.t * 9) * sstep(0.3, 0.6, sack.t); }
        else if (u2 <= 0) { const k = sstep(0, 0.35, sack.t - sack.gt); sack.x = lerp(sack.x, hw[0], ease(dt, 16)); sack.y = lerp(g(sack.x), hw[1] - 0.3, k); sack.rot = lerp(-1.45, -0.3, k); }
        // passed across between them, drawn in front of both, into the miller's hands; his own picture holds it once it is there
        else if (u2 < 1 || M3.cur !== 'take' || M3.u < 0.42) { gmid(MN, GM); const e = sm(u2); sack.z = 0.05; sack.x = lerp(hw[0], GM[0], e); sack.y = lerp(hw[1] - 0.3, GM[1] - 0.2, e) + 0.1 * sin(PI * e); sack.rot = lerp(-0.3, 0, e); }
        else { held = true; }
        if (M3.cur === 'take' && M3.u >= 1) { M3.play('laugh', { loop: false }); sfx('lv_thanks', { g: 0.8 }); sack.st = 4; sack.t = 0; } }
      if (sack.st === 6) { sack.t += dt; held = M3.u > 0.45; if (M3.u >= 1) { M3.play('carry'); sack.st = 7; } }
      if (sack.st === 4) { sack.t += dt; if (M3.cur === 'laugh' && M3.u >= 1) { M3.play('carry'); sack.st = 7; } }
      M3.hold(held ? 'sack' : null);
      const vis = !held && (sack.st >= 1 && sack.st <= 3) ? 1 : sack.st === 6 ? Math.max(0, 1 - sack.t / 0.35) : 0;
      HAT.s.move(sack.i, sack.x, sack.y, sack.z !== undefined ? sack.z : 0.05); HAT.s.rot(sack.i, sack.rot || 0); HAT.s.look(sack.i, vis);
    } else {
    if (sack.st === 0 && !V.ride && P > SACKX - 6.5) { sack.st = 1; sack.t = 0; miller.set(1); sack.x = SACKX + 1.5; sack.y = g(SACKX + 1.5) + 1.25; }
      if (sack.st === 1) { sack.t += dt; const u = clamp(sack.t / 0.75, 0, 1), x1 = SACKX + 0.1; sack.x = lerp(SACKX + 1.5, x1, u); sack.y = lerp(g(SACKX + 1.5) + 1.25, g(x1), u) + 0.6 * sin(PI * u); sack.rot = -2.4 * u; sack.z = lerp(-1.35, 0.05, u);
      if (u >= 1) { sack.st = 2; sack.t = 0; sack.rot = -1.45; sfx('lv_sack', { g: 0.6 }); if (EX.cp.t > 0) EX.cp.t = 0; for (let k = 0; k < 7; k++) W.puff(sack.x + (k - 3) * 0.1, g(sack.x) + 0.12, { n: 1, name: 'flour', spread: 0.6, up: 0.5, vx: (k - 3) * 0.25, size: 0.3, grow: 2.2, life: 1.6, alpha: 0.6, grav: -0.08, z: 0.2 }); notice(S, sack.x, 2.5, 2); } }
      if (sack.st === 2) { sack.t += dt; if (sack.t > 0.9 && !sack.shk) { sack.shk = 1; S.dogShake = true; sfx('lv_shake', { g: 0.55 }); for (let k = 0; k < 4; k++) W.puff(S.dog.x, S.dog.y + 0.4, { n: 1, name: 'flour', spread: 0.5, up: 0.4, size: 0.2, grow: 2, life: 1.2, alpha: 0.4, z: 0.4 }); }
      if (sack.t > 10 || P > SACKX + 6) { sack.st = 6; sack.t = 0; } }
      if (sack.st === 3) { sack.t += dt; const c = W.camper, hw = c.hand ? [S.px + c.hand[0] * S.facing, S.py + c.hand[1]] : [S.px + 0.3, S.py + 0.8];
      const u1 = sstep(0.45, 1.0, sack.t), u2 = sstep(1.1, 1.8, sack.t); if (u2 <= 0) { sack.x = lerp(sack.x, hw[0], u1 * ease(dt, 8)); sack.y = lerp(g(sack.x), hw[1] - 0.3, u1); sack.rot = lerp(-1.45, -0.3, u1); }
      else { sack.z = lerp(0.05, -1.35, u2); sack.x = lerp(hw[0], SACKX + 1.75, u2); sack.y = lerp(hw[1] - 0.3, g(SACKX + 1.9) + 0.65, u2) + 0.3 * sin(PI * u2); sack.rot = lerp(-0.3, 0, u2); }
      if (sack.t > 1.75 && miller.cur === 1) { miller.set(0); sfx('lv_thanks', { g: 0.8 }); }
      if (sack.t > 1.8) sack.st = 4;
      if (sack.t > 3.4 && miller.cur === 0) miller.set(3); }
      if (sack.st === 4) { sack.t += dt; if (sack.t > 3.4 && miller.cur === 0) miller.set(3); if (sack.t > 7 && miller.cur === 3) { miller.set(0); sack.st = 7; } }
      if (sack.st === 6) { sack.t += dt; if (sack.t > 0.3 && miller.cur === 1) miller.set(2); if (sack.t > 0.6) sack.st = 7; }
      { const vis = sack.st >= 1 && sack.st <= 3 ? 1 : sack.st === 6 ? Math.max(0, 1 - sack.t / 0.3) : 0; HAT.s.move(sack.i, sack.x, sack.y, sack.z !== undefined ? sack.z : 0.05); HAT.s.rot(sack.i, sack.rot || 0); HAT.s.look(sack.i, vis); }
    }
    // the rigged pair: their clips stepped and drawn, placed where they stand
    for (const k in NPC) { const n = NPC[k]; if (!n.gd) continue; const near = abs(n.x - S.camX) < 18; if (!near) continue;
      if (k === 'k' && H.hive === 1 && n.gd.cur !== 'idle') n.gd.play('idle');
      n.gd.setWorld(n.x, g(n.x), NZ, -1); n.gd.update(dt); n.sp.move(0, n.x, g(n.x), NZ); }
    // ---- the fair's moments framed close: between the camper and the one he helps
    { const hatF = hat.st >= 1 && hat.st <= 3 && P > PKX - 7 && P < PKX + 1.5, snzF = H.snz && H.snz.st < 3;
      if (hatF || snzF) { V.focus = V.focus || {}; V.focus.c = hatF ? (P + PKX) / 2 : (P + S.dog.x) / 2; V.focus.z = hatF ? 0.55 : 0.62; V.focus.lift = -0.15; } else { const fx = H.hive === 2 || (H.hive === 3 && abs(P - KX) < 5) ? KX : sack.st === 1 || sack.st === 3 || sack.st === 4 || (sack.st === 2 && abs(P - sack.x) < 4) ? MX : null;
      if (fx !== null && !V.ride) { V.focus = V.focus || {}; V.focus.c = (fx + P) / 2; V.focus.z = fx === MX ? 0.7 : 0.58; V.focus.lift = fx === MX ? 0.15 : -0.15; } else V.focus = null; } }
    // Moss snaps at the bees from a safe distance as they come up out of the hive
    { const on = H.duck !== undefined && H.duck > 0.5 && H.duck < 2.6 && !V.ride && !(H.snz && H.snz.st < 3);
      if (on) { const dI = H.dIn || (H.dIn = { play: true, alert: true }); dI.lookAt = lidX - S.dog.x; W.dogIn = dI; if (!H.snap) { H.snap = 1; S.dogBark = true; } } else if (H.dIn && W.dogIn === H.dIn) W.dogIn = null; }
    // ---- the life around the road (each only while near the camera)
    const nearC = (x, r) => abs(x - S.camX) < r;
    if (EX.fw && V.gust && EX.fw.t < 0) { const G = V.gust, u = clamp(G.t / 4.8, 0, 1), zf = lerp(-24, 12, sstep(0, 1, u) * 0.35 + u * 0.65); if (zf > -10.5) EX.fw.t = 0; }
    if (EX.fw && EX.fw.t >= 0 && EX.sht.t < 0) EX.sht.t = 0;
    if (EX.sht.t >= 0 && EX.sht.t < 3.2) { const q = EX.sht, f = W.F('eh2'); q.t += dt; const u = clamp(q.t / 3.0, 0, 1), x = lerp(131.2, S.camX + 9, u), z = lerp(-9, -2.2, sstep(0, 1, u)), y = g(x) + 1.0 + 1.6 * sin(PI * u) + 0.2 * sin(q.t * 7), hh = 0.55 + 0.15 * sin(q.t * 9);
      q.L.s.move(q.i, x, y, z); q.L.s.size(q.i, 1.3 * (0.8 + 0.2 * cos(q.t * 6)), hh); q.L.s.rot(q.i, 0.35 * sin(q.t * 4)); q.L.s.look(q.i, sstep(0, 0.2, q.t) * (1 - sstep(2.6, 3.1, q.t))); }
    if (EX.fw && EX.fw.t >= 0) { EX.fw.t += dt; const on = EX.fw.t < 3.2 ? 1 : 0; EX.fw.L.s.look(EX.fw.a, 1 - on); EX.fw.L.s.look(EX.fw.b, on); EX.fw.L.s.rot(EX.fw.b, on * 0.03 * sin(T * 9)); }
    if (EX.bl) EX.bl.L.s.move(EX.bl.i, 92 + T * 0.12, 26 + 0.4 * sin(T * 0.2));
    if (P > GATE + 28) { const c = EX.cp; c.t -= dt; const fly = c.t < 0 && c.t > -7; if (c.t < -7) c.t = 14 + Math.random() * 8;
      for (const b of c.b) { const u = clamp(-c.t / 7, 0, 1), a = (u * 2 * PI + b.ph), x = 261 + b.r * cos(a) * sin(PI * u) * 1.6 + (S.camX - 261) * 0.6 * sin(PI * u), y = g(262) + 6.2 + 3.2 * sin(PI * u) + 0.4 * sin(a * 2), fr = frac(T * 5 + b.ph) < 0.5;
        c.L.s.frame(b.i, W.F(fr ? 'eg5' : 'eg6'), cos(a) < 0); c.L.s.size(b.i, 0.3 * W.F(fr ? 'eg5' : 'eg6').aspect, 0.3); c.L.s.move(b.i, x, y); c.L.s.look(b.i, fly ? sstep(0, 0.08, u) * (1 - sstep(0.92, 1, u)) : 0); } }
    if (P > 40 && P < 104) for (const q of EX.gf) { const f = q.f, ft = W.F('eg7'), ff = W.F('eg8'), hx = f.x - sin(f.rot || 0) * f.h * 0.86, hy = g(f.x) - 0.1 + f.h * 0.88 * cos(f.rot || 0);
      if (q.st === 0 && (abs(P - f.x) < 1.4 || (S.t - (H.bell || -9) < 0.4 && abs(P - f.x) < 8))) { q.st = 1; q.t = 0; }
      if (q.st === 0) { GF.s.frame(q.i, ft, false); GF.s.size(q.i, 0.16 * ft.aspect, 0.16); GF.s.move(q.i, hx, hy); GF.s.look(q.i, 1); }
      else { q.t += dt; const u = clamp(q.t / 2.2, 0, 1); GF.s.frame(q.i, ff, false); GF.s.size(q.i, 0.17 * ff.aspect, 0.17); GF.s.move(q.i, hx + 2.5 * u, hy + 2.2 * u + 0.1 * sin(q.t * 18)); GF.s.look(q.i, 1 - sstep(0.7, 1, u)); if (q.t > 9) { q.st = 0; } } }
    for (const p of EX.pg) { if (!nearC(p.x, 16)) continue; if (p.st === 0 && abs(P - p.x) < 1.5) { p.st = 1; p.t = 0; }
      if (p.st === 1) { p.t += dt; const u = clamp(p.t / 1.6, 0, 1), f = W.F(frac(T * 8) < 0.5 ? 'eg5' : 'eg6'); NL.s.frame(p.i, f, p.fl); NL.s.size(p.i, 0.26 * f.aspect, 0.26); NL.s.move(p.i, p.x + (p.fl ? -1 : 1) * 2.2 * u, p.y + 2.4 * u * u + 0.15 * u); NL.s.look(p.i, 1 - sstep(0.75, 1, u)); NL.s.look(p.sh, 0.35 * (1 - sstep(0, 0.3, u))); if (p.t > 14 && abs(P - p.x) > 6) { p.st = 0; const f0 = W.F(p.n); NL.s.frame(p.i, f0, p.fl); NL.s.size(p.i, (p.n === 'eg3' ? 0.27 : 0.2) * f0.aspect, p.n === 'eg3' ? 0.27 : 0.2); NL.s.move(p.i, p.x, p.y); NL.s.look(p.i, 1); NL.s.look(p.sh, 0.35); } } }
    if (EX.tr && EX.tr.x < 80) { const t = EX.tr; t.x += dt * 0.55; t.L.s.move(t.i, t.x, g(t.x) - 0.05 + 0.01 * abs(sin(T * 9))); t.L.s.rot(t.i, 0.008 * sin(T * 7));
      if (Math.random() < dt * 2.5) EX.trD.emit(t.x - 0.9, g(t.x) + 0.12, -25.1, { names: ['dust'], up: 0.15, vx: -0.3, vs: 0.2, size: 0.35, grow: 2.4, life: 2.6, wob: 0.15, spin: 0.3, grav: 0.02, alpha: 0.3, tumble: 0 }); }
    if (EX.st && nearC(EX.st.x, 45)) { EX.st.t -= dt; if (EX.st.t < 0) { EX.st.t = 0.3; EX.st.M.emit(EX.st.x, EX.st.y, -13.85, { names: ['flour'], up: 0.4, vx: 0.3, vs: 0.12, size: 0.4, grow: 3.2, life: 4.2, wob: 0.2, spin: 0.2, grav: 0.02, alpha: 0.5, drag: 0.3, tumble: 0 }); } }
    if (nearC(MILLX, 26)) {
      for (const h of EX.mh) { h.t -= dt; if (h.t < 0) { h.t = 0.8 + Math.random() * 2.4; h.hop = 0.22; h.dx = (Math.random() - 0.5) * 0.5; if (abs(h.x + h.dx - h.x0) > 0.6) h.dx = -h.dx; h.fl = h.dx < 0 ? !(h.n === 'an8') : h.n === 'an8' ? false : true; }
        if (h.hop > 0) { h.hop -= dt; const u = 1 - h.hop / 0.22; h.x += h.dx * dt / 0.22; ML.s.move(h.i, h.x, g(h.x) - 0.02 + 0.05 * sin(PI * u)); ML.s.move(h.sh, h.x, g(h.x) + 0.01); } }
      EX.fd.t -= dt; if (EX.fd.t < 0) { EX.fd.t = 2.4 + Math.random() * 2; for (let k = 0; k < 3; k++) EX.fd.M.emit(MILLX - 0.4 + Math.random() * 0.3, g(MILLX) + 0.25 + Math.random() * 0.3, MZ + 0.35, { names: ['flour'], up: 0.25, vx: 0.35, vs: 0.2, size: 0.16, grow: 2.6, life: 2.2, wob: 0.2, spin: 0.3, grav: 0.01, alpha: 0.35, tumble: 0 }); }
      const b = EX.bz, a = T * 0.3, bx = MILLX + 7.5 * cos(a), by = g(MILLX) + 15 + 1.6 * sin(a * 2), left = sin(a) > 0; b.beat -= dt; if (b.beat < -5.2) b.beat = 0.5;
      const nm = b.beat > 0 ? 'ea4' : 'ea0', f = W.F(nm); b.L.s.frame(b.i, f, left); b.L.s.size(b.i, 0.9 * f.aspect, 0.9); b.L.s.move(b.i, bx, by); b.L.s.rot(b.i, 0.12 * cos(a) * (left ? -1 : 1)); }
    for (const b of BUN) if (nearC(b.x, 26)) { b.L.s.rot(b.i, 0.003 * sin(T * 0.9 + b.ph)); b.L.s.move(b.i, b.x, b.y + 0.008 * sin(T * 1.3 + b.ph)); }
    if (P > GATE + 40) fmS.forEach((i, k) => FM.s.rot(i, sailA * (0.85 + k * 0.2) + k));
    if (P > 40 && P < 104) {   // the sunflowers turn their heads to watch him go by
      for (const f of sfl) { const dx = f.x - P, w = sstep(9, 3.5, abs(dx)), tn = clamp(dx / 4, -1, 1) * w; f.rot = 0.075 * tn; SFL.s.rot(f.i, f.rot); SFL.s.size(f.i, f.w * (1 - 0.12 * abs(tn)), f.h * (1 - 0.02 * abs(tn))); }
      if (!H.sfb && P > 44) { H.sfb = 1; [5, 14].forEach((q, k) => { const f = sfl[Math.min(q, sfl.length - 1)], hx = f.x + 0.05, hy = g(f.x) - 0.1 + f.h * 0.86; sfBees.send(k, (TT) => [hx + 0.22 * cos(TT * 1.6 + k * 2), hy + 0.12 * sin(TT * 2.3 + k), -2.75], { at: [hx, hy, -2.75], sp: 0.7 }); }); }
      if (H.sfb === 1 && P > 100) { H.sfb = 2; for (const b of sfBees.b) b.tgt = null; } }
    { const k = EX.pw; if (k.st === 0 && P > 52 && P < 80 && V.ride) { k.st = 1; k.x = P + 13; k.t = 0; }
      if (k.st === 1) { k.x += dt * 2.6; k.t += dt; const a = sstep(0, 0.3, k.t) * (1 - sstep(93, 96, k.x)); k.L.s.move(k.i, k.x, g(k.x) - 0.04 + 0.05 * abs(sin(T * 9))); k.L.s.rot(k.i, 0.04 * sin(T * 9)); k.L.s.look(k.i, Math.min(1, a)); if (k.x > 96) { k.st = 2; k.L.s.look(k.i, 0); } } }
    { const d = EX.dg; if (d.st === 0 && V.gustDone && V.ride && P > 152 && P < 175) { d.st = 1; d.x = P - 5; d.t = 0; S.dogBark = true; }
      if (d.st >= 1 && d.st < 3) { d.t += dt; const tgt = d.st === 1 ? P + 0.9 : d.x; d.v = d.st === 1 ? clamp((tgt - d.x) * 2.5 + S.vel, 0, 7) : Math.max(0, d.v - dt * 4); d.x += d.v * dt; if (d.st === 1 && d.t > 4.5) d.st = 2; if (d.st === 2 && d.v <= 0 && abs(d.x - S.camX) > 14) { d.st = 3; d.L.s.look(d.i, 0); }
        const run = d.v > 0.3, sl = Math.atan(slopeAt(d.x)); d.L.s.move(d.i, d.x, g(d.x) - 0.02 + (run ? 0.05 * abs(sin(T * 14)) : 0)); d.L.s.rot(d.i, sl + (run ? 0.05 * sin(T * 14) : 0)); d.L.s.look(d.i, sstep(0, 0.4, d.t)); if (d.st === 1 && frac(d.t / 1.3) < dt / 1.3) S.dogBark = true; } }
    { const c = EX.cy; if (c.st === 0 && V.dis && V.dis.t > 0.4 && V.dis.t < 3) { c.st = 1; c.x = GATE + 6; c.t = 0; }
      if (c.st === 1) { c.t += dt; c.x -= dt * 2.6; const sl = Math.atan(slopeAt(c.x)); c.L.s.move(c.i, c.x, g(c.x) - 0.03 + 0.008 * sin(T * 11)); c.L.s.rot(c.i, sl); c.L.s.look(c.i, sstep(0, 0.4, c.t) * (1 - sstep(GATE - 12, GATE - 15, c.x))); if (!c.bell && c.x < S.px + 2) { c.bell = 1; sfx('lv_bell', { g: 0.35, rate: 1.2, pan: -0.2 }); } if (c.x < GATE - 15) { c.st = 2; c.L.s.look(c.i, 0); } } }
    if (EX.goat && nearC(219, 16)) GL.s.move(EX.goat, 219.2, EX.goatY + 0.006 * abs(sin(T * 2.3)));
    { const kd = EX.kid; if (kd.st === 0 && !V.ride && P > 211 && P < 226 && ((H.snz && H.snz.st >= 3) || P > SNZX + 3.5)) { kd.st = 1; kd.x = Math.min(234, P + 12.5); kd.t = 0; }
      if (kd.st === 1) { kd.t += dt; kd.x -= 2.5 * dt; KID.s.move(kd.i, kd.x, g(kd.x) - 0.02 + 0.05 * abs(sin(kd.t * 9))); KID.s.rot(kd.i, 0.04 * sin(kd.t * 9)); KID.s.move(kd.sh, kd.x, g(kd.x) + 0.01);
        const a = Math.min(1, kd.t / 0.4) * sstep(GATE - 0.5, GATE + 1.5, kd.x); KID.s.look(kd.i, a); KID.s.look(kd.sh, 0.4 * a);
        if (!kd.lf && abs(kd.x - P) < 1.2) { kd.lf = 1; sfx('lv_laugh', { g: 0.3, pan: 0 }); } if (kd.x < GATE - 0.6) { kd.st = 2; KID.s.look(kd.i, 0); KID.s.look(kd.sh, 0); } } }
    
    // ---- captions always on the top line, over their own soft backing (at the bottom they sat on the camper, the bicycle, his feet)
    S.capTop = true; if (!document.body.classList.contains('lavcap')) document.body.classList.add('lavcap');
    { const sh = false; if (sh !== H.capsh) { H.capsh = sh; document.body.classList.toggle('capshade', sh); } }
  });

  // a hint the first time Moss can be petted again (on foot)
  { const r = await npcLoad;
    for (const [k, q] of [['k', r[0]], ['m', r[1]]]) { if (!q || W.disposed) continue;
      try { const Cls = npcClass(q.C3), n = NPC[k]; n.gd = new Cls(q.src, -0.35); n.gd.play(k === 'k' ? 'idle' : 'carry', { fade: 0.01 }); n.sp.mat.uniforms.uTex.value = n.gd.tex; n.sp.look(0, 1); if (k === 'k') { n.gd.addProp('lid', tex('eh1'), lidW, lidH); n.gd.addProp('comb', tex('bt4'), 0.3 * W.imgs.bt4.width / W.imgs.bt4.height, 0.3); } else n.gd.addProp('sack', tex('bt5'), 0.46 * W.imgs.bt5.width / W.imgs.bt5.height, 0.46); n.fig.alpha(0); W.keep({ dispose: () => n.gd && n.gd.dispose() }); }
      catch (e) { console.warn('lavender: npc failed', e); } } }
  W.dbgLav = { V, H, hat, sack, parked, NPC, EX };   // (test hook)
}

// ------------------------------------------------------------------ the chapter
export const lavenderDef = {
  id: 'lavender', cardInk: 'brown', num: 'XXI', title: 'Lavender Hills', sub: 'by bicycle, to the fair', len: LEN, start: START, min: 3, end: END, endKind: 'walk',
  rideHint: (tch) => (V.ride && !(V.W && V.W.S && V.W.S.px > GATE + 0.5) ? (tch ? 'hold right to pedal   ·   tap to ring the bell' : 'hold  →  to pedal   ·   ←  brakes   ·   space rings the bell') : null),
  audio: Math.max(0, audio.biomeNames.indexOf('Lavender Hills')), surface: 'dirt', seed: 211,
  look: { sunZ: -0.55, key: 0.26, rim: 0.7, rays: 0.22, dof: 0, cir: 0, con: 1.1, vig: 0.3, lightK: 1, cook: 0.55, cookS: 0.05, cookV: [0.01, 0.003], cookC: [0.1, 0.07, 0.02] },
  fade: '#5a3e5c', fadeIn: '#f4d8a8', windAmt: 0.35,
  ground: lavGround, cam: lavCam,
  P: { light: '#ffe2a8', shade: '#3a2a4a', dir: 1,
    pine: ['#2a3a2a', '#3e5a34', '#6a8a48', '#a8c070'], leaf: ['#2b4a2a', '#4a7a34', '#88b048', '#d6e070'], trunk: ['#3a2c22', '#8a6a48'],
    rock: ['#7a6a60', '#a89280', '#e6d2b8'], grass: ['#6a7a38', '#9aa848', '#d2d070'], moss: '#86a24a', snow: ['#9fb8d8', '#d8e6f2', '#ffffff'], cloud: ['#ffe0b0', '#c8a0b8'] },
  // a warm summer afternoon going gold, then amber at the fair
  keys: [
    { at: 0, top: '#5aa0d0', mid: '#bcd8e0', bot: '#f8e4c0', sun: [0.7, 0.8], discC: '#ffffff', sunR: 0.0001, glow: 0, sat: 1.1, tint: [1.02, 1, 0.97], sunC: '#ffd690', fog: '#dcbfb2', amb: [1.02, 0.98, 0.95], bloom: 0.68, wind: 0.55, rays: 0.16, rim: 0.65, key: 0.26 , backTint: [0.95, 0.93, 0.98] },
    { at: 0.38, top: '#5aa0d0', mid: '#bcd8e0', bot: '#f8e4c0', sun: [0.7, 0.8], discC: '#ffffff', sunR: 0.0001, glow: 0, sat: 1.12, tint: [1.03, 0.99, 0.95], sunC: '#ffcc80', fog: '#d9b5ab', amb: [1.03, 0.96, 0.92], bloom: 0.72, wind: 0.6, rays: 0.20, rim: 0.72, key: 0.26 , backTint: [0.95, 0.93, 0.98] },
    { at: 0.68, top: '#5aa0d0', mid: '#bcd8e0', bot: '#f8e4c0', sun: [0.7, 0.8], discC: '#ffffff', sunR: 0.0001, glow: 0, sat: 1.12, tint: [1.04, 0.98, 0.93], sunC: '#ffbc6c', fog: '#d6a9a2', amb: [1.02, 0.93, 0.88], bloom: 0.76, wind: 0.5, rays: 0.23, rim: 0.78, key: 0.24 , backTint: [0.95, 0.93, 0.98] },
    { at: 1, top: '#5aa0d0', mid: '#bcd8e0', bot: '#f8e4c0', sun: [0.7, 0.8], discC: '#ffffff', sunR: 0.0001, glow: 0, sat: 1.12, tint: [1.05, 0.96, 0.92], sunC: '#ffaa60', fog: '#cf9b9a', amb: [0.98, 0.88, 0.86], bloom: 0.8, wind: 0.45, rays: 0.25, rim: 0.8, key: 0.22 , backTint: [0.95, 0.93, 0.98] },
  ],
  story: [
    { x: 6, text: 'Grandpa’s map has a pencil line through these hills, and one word written beside it: bicycle.', dur: 9 },
    { x: 58, text: 'He said the sunflowers turn to watch you go by. They did. Moss watched them back.' },
    { x: 117, text: 'Grandpa always says the best part of any hill is the other side.' },
    { x: 212, text: 'He came to this fair once, and swapped his pocketknife for a jar of honey. He still talks about that honey.', dur: 9 },
    { x: 281, text: 'We stayed until the windmills turned gold, then followed the pencil line on.' },
  ],
  build: lavBuild,
};
