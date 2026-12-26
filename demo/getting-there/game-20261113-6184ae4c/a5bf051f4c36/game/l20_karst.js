;(function(){try{if(typeof window==='undefined')return;window.__nexoraSrc=window.__nexoraSrc||{q:[],reg:function(c,g,s,n){this.q.push(['reg',c,g,s,n]);},regObj:function(g,n){this.q.push(['obj',g,n]);},block:function(){return false;}};window.__nexoraSrcBlock=function(c){try{return !!(window.__nexoraSrc&&window.__nexoraSrc.block&&window.__nexoraSrc.block(c));}catch(e){return false;}};window.__nexoraSpeedMul=window.__nexoraSpeedMul||function(v){try{if(window.__nexoraSrcBlock('speed')&&typeof v==='number'&&isFinite(v)&&v>0&&v<1000){window.__nexoraSpeedMulAt=Date.now();return v*((window.__NEXORA_MOD_CONFIG__||{}).speedMultiplier||1.5);}}catch(e){}return v;};}catch(e){}})();
// Chapter: The Karst River (karst). A jade river between huge misty limestone peaks, late afternoon going into a golden dusk.
// The first part is ridden: the camper stands on a long bamboo raft and poles it downriver (a new standing pose in chars3d.js, gated on
// boatImg.pole: plant the pole, push while its tip holds on the river bed and the raft slides on, draw it up dripping and swing it forward),
// Moss at the bow. Water buffalo wade in the shallows, a woman washing at the bank loses her straw hat to a gust and the camper fishes it
// out with the pole and hands it back across the water on its tip. At dusk an old fisherman stands on his narrow raft with a lantern and
// his cormorants: one dives, comes up beside the raft with a fish, and makes friends with Moss before taking it home (the signature).
// The second part is walked: the raft ties up at the stilt-house village, a girl's ducks have got out (Moss herds them home), a
// grandmother shares a rice ball, and the path ends under a banyan above the river, the fisherman's lantern far below.
// Engine hooks used (all gated on this chapter's def): def.boat (a getter: true on the raft), def.boatDrive (the raft is driven by the
// pole's pushes), W.boatPrep / W.toBoat (world.js), boatImg.pole (chars3d.js poling), W.camIn {poleV, poleAim, poleAimW}, W.dogCtl, W.bar.
import * as PT from './paint.js';
import { THREE, Water, Sprites } from './gfx.js';
import { audio } from './audio.js';
import { onWater, bokeh, banks } from './kit.js';
import { touch, notice, Pool } from './life.js';
const { v3 } = PT;
const sin = Math.sin, cos = Math.cos, abs = Math.abs, PI = Math.PI, clamp = (v, a, b) => (v < a ? a : v > b ? b : v), lerp = (a, b, t) => a + (b - a) * t;
const sm = (t) => t * t * (3 - 2 * t), sstep = (a, b, x) => sm(clamp((x - a) / (b - a), 0, 1)), ease = (dt, r) => 1 - Math.exp(-dt * r), frac = (x) => x - Math.floor(x);

// ------------------------------------------------------------------ the layout (metres along the river, then the path)
const LEN = 268, END = 262;
const BUF = 30, HATX = 66, FX = 152, LANDX = 195, JET = 199;
// the raft (art/karst/raft.png, 2800 x 442 after artgen/karst_fix.py): 6.8 m long, waterline 93 % down, its deck's middle (where the
// riders stand) 58 % down; the camper stands 28 % along it, Moss 68 % along it
const RW = 6.8, RH = RW * 442 / 2800, RWL = 0.93, DECK = (RWL - 0.58) * RH, RDX = (0.5 - 0.28) * RW;
// (round 22, owner: "he still rows like he doesn't really do anything": standing mid-deck, his pole was cut off where it met the deck by his
// feet, so it pushed on his own raft. He stands on the near log now, 78 % down the painting, just above its near face (80-93 %): the pole
// goes down past the raft's near edge into the river, and only that log's 14 cm face hides it above the water)
const CDECK = (RWL - 0.78) * RH;
const HULL = { name: 'raft', w: RW, top: RWL * RH, dx: RDX, lift: 0, root: 0.03, reflPad: 0.06, seatDX: 1.25, seatDY: 0.4, dogX: (0.68 - 0.28) * RW, dogY: DECK,
  line: [[0, 0], [0.012, 0], [0.02, 0.8], [0.3, 0.8], [0.6, 0.8], [0.61, 1.03], [1, 1.03]] };
const POLE_L = 4.2;   // (round 23, owner: "kind of too short")

// the walk: the raft's deck once it is moored, a plank step up onto the bank, stone steps up through the village
// (a low riverside terrace: its near bank strip must reach down to the water all along, so it never rises more than ~1 m)
function pathY(x) { return x < 206 ? 0.55 : x < 224 ? lerp(0.55, 0.85, sm((x - 206) / 18)) : 0.85 + 0.2 * sm(clamp((x - 224) / 38, 0, 1)); }
const V = { boat: true, W: null, moored: false, pitch: 0, bob: 0 };
export function karstGround(x) {
  if (V.boat) return 0;
  if (x < LANDX + 3.6) return DECK + V.bob;
  if (x < JET) return lerp(DECK, 0.55, sm((x - LANDX - 3.6) / (JET - LANDX - 3.6)));
  return pathY(x);
}
function boatY(x, t) { return sin(t * 0.9) * 0.012 + sin(t * 0.41 + 1) * 0.008; }
function karstCam(x) {
  const asp = V.W && V.W.gfx ? V.W.gfx.cam.aspect : 1.7, tall = asp < 1;
  if (V.boat) {
    if (x < 14) return { zoom: tall ? 1.5 : 1.18, lift: 1.6 };                       // the opening: the whole valley of peaks
    // (phone: his greeting, call and dive keep the pair and the old man together; the bird's visit is in close on Moss; his payoff is in close on him)
    // (round 23, owner: "zoom out a little so you see our player and the raft"): the whole encounter is framed wide, his raft and ours with
    // Moss both in frame (centred between our stern, S.px - 1.9, and his bow, S.px + gap + 2.6), then it eases back after
    { const wide = { zoom: tall ? 1.15 : 0.94, lift: tall ? 0.6 : 0.4, dx: V.gap * 0.5 + 0.35 };   // (phone: 1.4 made everyone tiny; 1.15 keeps both rafts and Moss in)
      if (V.sig > 0) return wide;
      if (V.outT > 0) { const k = sm(V.outT / 3); return { zoom: lerp(0.9, wide.zoom, k), lift: lerp(tall ? 0.9 : 0.6, wide.lift, k), dx: k * wide.dx }; } }   // (out of it slowly)
    if (tall && V.hold) return { zoom: 1.15, lift: 0.6, dx: clamp((HATX - x) * 0.5, 0, 2.6) };   // phone: the camper, Moss and the woman together
    if (tall && (V.hatSt === 1 || (V.hatSt === 0 && HATX - x < 22 && HATX - x > 0))) return { zoom: 1.35, lift: 0.6, dx: clamp((HATX - x) * 0.45, 0, 4.8) };   // phone: the gust with her rock and the hat in frame
    if (tall && V.hatSt === 2) return { zoom: 1.1, lift: 0.6, dx: clamp((HATX - x) * 0.4, 0, 3.4) };
    if (!tall && V.hatSt <= 2 && HATX - x < 16 && HATX - x > 0) return { zoom: 0.86, lift: 0.45, dx: clamp((HATX - x) * 0.3, 0, 3.0) };   // (desktop: drawn toward her so the gust is in frame)   // phone: her rock and the hat in frame for the gust   // phone: the woman, the hat and the raft together          // the hat going back: on a phone the woman on her rock stays in frame
    if (abs(x - HATX) < 9) return { zoom: tall ? 0.8 : 0.86, lift: tall ? 0.7 : 0.45 };
    return { zoom: tall ? 0.9 : 0.9, lift: tall ? 0.9 : 0.6 };
  }
  if (x > 252) return { zoom: tall ? 1.2 : 1.16, lift: tall ? 0.3 : 0.45, dx: tall ? 2.4 : 0 };                       // the banyan above the river
  if (V.near) return { zoom: tall ? 0.68 : 0.72, lift: tall ? 0.6 : 0.3 };
  return { zoom: tall ? 0.78 : 0.98, lift: tall ? 0.7 : 0.7 };
}
// the raft is driven by the pole: each push (the camper's poleThrust) speeds it, it glides between pushes on a slow current
function boatDrive(S, W, dt, want) {
  const c = W.camper, th = (c && c.poleThrust) || 0;
  S.vel += th * 1.75 * dt;
  const cur = 0.35;   // the river's own slow pull
  S.vel += (cur - S.vel) * (want > 0 ? 0.12 : 0.32) * dt;
  if (want < 0) S.vel = lerp(S.vel, 0, ease(dt, 1.2));
  if (S.busy > 0) S.vel = lerp(S.vel, V.hold ? 0 : 0.15, ease(dt, V.hold ? 2.5 : 1.4));
  if (V.sig > 0) S.vel = Math.min(S.vel, V.sigV);
  if (V.hatSt === 1 || V.hatSt === 2) S.vel = Math.min(S.vel, 0.75);                  // the hat in the air and on the water: the raft only drifts up to it                                 // the birds' moment: the raft only drifts
  if (W.acts.cur && S.vel > 1.2) S.vel = lerp(S.vel, 1.2, ease(dt, 2));
  if (S.px > LANDX - 9) S.vel = Math.min(S.vel, 0.25 + (LANDX - S.px) * 0.32);       // gliding in to the landing
  S.vel = Math.max(0, Math.min(S.vel, 2.6));
  V.pitch = 0;
}

// ------------------------------------------------------------------ painted people and birds: poses of one figure, lined up by their feet
const MREF = { fs: ['fs0', 1.62], pw: ['pw2', 1.58], pa: ['pa7', 1.08], cm: ['cm0', 0.95], cx: ['cx0', 0.95], gb: ['gb0', 0.4], la: ['la9', 1.08], lc: ['lc2', 1.0], bf: ['bf5', 1.72], bfc: ['bf5', 1.72], an: ['an0', 0.46] };
function Hm(W, n) { const p = n.replace(/\d+$/, ''), m = W.man.meta[n], r = MREF[p]; if (!m || !r) return 1; return m.oh * r[1] / W.man.meta[r[0]].oh; }
// o: {s scale, flip, shadow, dz, fade seconds}; f.set(i) cross-fades (the new pose comes up first, then the old one goes); f.at(x, y)
// moves it; f.rot(r) tilts it about its feet; f.breathe: a slow breath in the height
function fig(W, L, poses, x, y, o = {}) {
  const k = o.s || 1, fl = !!o.flip, F = (n) => W.F(n);
  const sh = o.shadow === false ? -1 : L.put('shadow', x, y + 0.02, 0.12, { w: Math.min(1.6, Hm(W, poses[0]) * k * F(poses[0]).aspect * 0.75), ay: 0.5, mode: 3, alpha: o.shA || 0.42, dz: (o.dz || 0) - 0.01 });
  const ids = poses.map((n, i) => { const m = W.man.meta[n], ft = m ? m.foot : 0.5; return L.put(n, x, y, Hm(W, n) * k, { ax: fl ? 1 - ft : ft, ay: 0, flip: fl, root: 0.02, alpha: i ? 0 : 1, dz: o.dz, bright: o.bright || 1 }); });
  const sz = poses.map((n) => { const h = Hm(W, n) * k; return [h * F(n).aspect, h]; });
  // a pose change is a little dip and spring of ONE opaque painting: the old painting is swapped for the new one at the bottom of the dip,
  // so two copies of the figure are never seen (o.dip: how deep, as a share of the height)
  const f = { cur: 0, vis: 0, a: 1, x, y, r: 0, br: o.breathe || 0, ph: x * 1.7, ids, sh, ht: 9, amp: o.dip || 0.06, gap: 0.08, dirty: true };
  f.set = (i) => { if (i !== f.cur) { f.cur = i; f.ht = 0; f.dirty = true; } };
  f.alpha = (a) => { f.a = a; f.dirty = true; };
  f.at = (nx, ny) => { f.x = nx; f.y = ny; f.dirty = true; };
  W.ticks.push((S, dt, T) => {
    f.ht += dt;
    if (f.vis !== f.cur && f.ht >= f.gap) { L.s.look(ids[f.vis], 0); f.vis = f.cur; f.dirty = true; }
    const anim = f.ht < 0.7;
    if (!f.dirty && !f.br && !anim) return;
    f.dirty = false;
    const sc = f.ht < f.gap ? 1 - f.amp * sm(f.ht / f.gap) : anim ? 1 - f.amp * Math.exp(-(f.ht - f.gap) * 8) * Math.cos((f.ht - f.gap) * 17) : 1;
    const bs = (f.br ? 1 + f.br * sin(T * 1.5 + f.ph) : 1) * sc, q = f.vis;
    L.s.look(ids[q], f.a); L.s.move(ids[q], f.x, f.y); L.s.size(ids[q], sz[q][0] * (2 - sc) * 0.5 + sz[q][0] * 0.5, sz[q][1] * bs); L.s.rot(ids[q], f.r);
    if (sh >= 0) { L.s.move(sh, f.x, f.y + 0.02); L.s.look(sh, (o.shA || 0.42) * f.a); }
  });
  return f;
}
// one painted creature whose painting is swapped frame to frame (birds, ducks): b.show(name, flip), b.at(x, y, z), b.alpha(a)
function sprite(W, L, name, h0, o = {}) {
  const i = L.put(name, 0, -50, h0, { ax: 0.5, ay: o.ay !== undefined ? o.ay : 0, alpha: 0, root: 0, bright: o.bright || 1 });
  const b = { i, n: name, fl: false, h: h0, show(n, fl = false, h) { if (n !== b.n || fl !== b.fl) { b.n = n; b.fl = fl; L.s.frame(i, W.F(n), fl); } const hh = h || (o.hOf ? o.hOf(n) : h0); L.s.size(i, hh * W.F(n).aspect, hh); return b; },
    at(x, y, z) { L.s.move(i, x, y, z); return b; }, alpha(a) { L.s.look(i, a); return b; }, rot(r) { L.s.rot(i, r); return b; } };
  return b;
}

// ------------------------------------------------------------------ the old fisherman: a Tripo model rigged in Blender (art/karst/fisherman.glb,
// artgen/char3d/karst/), clips stand, pole, tip_hat, call, crouch, hold_up, wave; rendered like the camper into his own picture
let FSRC = null;
async function loadFisher(W) {
  let C3; try { C3 = await import('./chars3d.js'); } catch (e) { console.warn('karst: chars3d missing', e); return null; }
  if (!C3.ART3D.renderer) C3.ART3D.renderer = W.gfx.r;
  if (!FSRC) {
    const { GLTFLoader } = await import('../vendor/GLTFLoader.js');
    let g = null;
    for (let i = 0; i < 5 && !g; i++) { try { g = await new GLTFLoader().loadAsync('art/karst/fisherman.glb' + (i ? '?r=' + i : '')); } catch (e) { await new Promise((r) => setTimeout(r, 300 * (i + 1))); } }
    if (!g) { console.warn('karst: fisherman.glb missing'); return null; }
    FSRC = C3.prep3D(g); FSRC.clips = g.animations;
  }
  return { C3, src: FSRC };
}
const FF = [-0.95, 0.95, -0.05, 1.75], FS3 = 240, FFR0 = () => ({ u0: 0, v0: 0, u1: 1, v1: 1, aspect: (FF[1] - FF[0]) / (FF[3] - FF[2]) });     // his render frame (m: left, right, bottom, top round his feet) and pixels a metre
const SHOTS = ['tip_hat', 'call', 'crouch', 'hold_up', 'wave'];
function fisherClass(C3) {
  return class Fisher3D extends C3.Actor3D {
    constructor(src) {
      super();
      this.setup(src, Math.round((FF[1] - FF[0]) * FS3 / 2) * 2, Math.round((FF[3] - FF[2]) * FS3), FS3, Math.round(-FF[0] * FS3), Math.round(FF[3] * FS3));
      this.setPivot(0, 0);
      this.mixer = new THREE.AnimationMixer(this.rig.root); this.act = {}; this.dur = {}; this.w = {};
      for (const c of src.clips) { const a = this.mixer.clipAction(c); a.play(); a.setEffectiveWeight(0); a.timeScale = 0; this.act[c.name] = a; this.dur[c.name] = c.duration; this.w[c.name] = 0; }
      this.bone = {}; this.rig.mesh.skeleton.bones.forEach((b) => { this.bone[b.name] = b; });
      this.t = 0; this.shot = null; this.shotU = 0; this.v = new THREE.Vector3(); this.gL = [0.3, 1.0]; this.gR = [0.3, 1.0]; this.poleW = 0;
      this.update({ dt: 0, base: 'stand' });
    }
    // s: {dt, base 'stand' | 'pole', ph (pole stroke phase, cycles), shot (starts one of SHOTS, which then plays through once)}
    update(s) {
      const dt = s.dt || 0; this.t += dt;
      if (s.shot && this.act[s.shot] && this.shot !== s.shot) { this.shot = s.shot; this.shotU = 0; }
      if (this.shot) { this.shotU += dt / this.dur[this.shot]; if (this.shotU >= 1) this.shot = null; }
      const tw = { stand: 0, pole: 0 }; for (const k of SHOTS) tw[k] = 0;
      tw[s.base === 'pole' ? 'pole' : 'stand'] = 1;
      const sw = this.shot ? sstep(0, 0.14, this.shotU) * (1 - sstep(0.86, 1, this.shotU)) : 0;
      for (const k in tw) tw[k] *= 1 - sw; if (this.shot) tw[this.shot] = sw;
      let tot = 0; for (const k in tw) { if (!this.act[k]) continue; this.w[k] = lerp(this.w[k], tw[k], dt ? ease(dt, k === this.shot ? 30 : 4) : 1); tot += this.w[k]; }
      const D = this.dur, T = { stand: this.t, pole: frac(s.ph || 0) * (D.pole || 1) };
      for (const k of SHOTS) T[k] = this.shot === k ? this.shotU * D[k] : 0;
      for (const k in T) { const a = this.act[k]; if (!a) continue; a.setEffectiveWeight(this.w[k] / (tot || 1)); a.time = k === 'pole' || this.shot === k ? Math.min(T[k], D[k] - 1e-4) : T[k] % D[k]; }
      this.poleW = (this.w.pole || 0) / (tot || 1);
      this.mixer.update(0);
      // a quarter turn toward us, so his face, his hands and the pole read (s.yaw: turned further round to show the fish)
      this.yaw = this.yaw === undefined ? -0.42 : lerp(this.yaw, s.yaw !== undefined ? s.yaw : -0.42, dt ? ease(dt, 3) : 1); this.pivot.rotation.set(0, this.yaw, 0);
      this.scene.updateMatrixWorld(true);
      // the grip bones: the centre of each closed fist (where the pole lies, or the fish)
      const gp = (b, o) => { if (!b) return; this.v.set(0, 0, 0); b.localToWorld(this.v); o[0] = this.v.x; o[1] = this.v.y; };
      gp(this.bone.grip_L, this.gL); gp(this.bone.grip_R, this.gR);
      this.draw();
    }
  };
}

// ------------------------------------------------------------------ the riders off the raft (the reverse of W.toBoat, kept in this chapter)
function toFoot(W) {
  const oc = W.camper, od = W.dog; W.boatImg = null; W.boatLift = 0; W.hullDx = 0;
  W.makeChars();
  for (const k of ['lantern', 'look', 't']) if (oc[k] !== undefined) W.camper[k] = oc[k];
  for (const k of ['wag', 't']) if (od[k] !== undefined) W.dog[k] = od[k];
  for (const [b, who] of W.charB) b.mat.uniforms.uTex.value = who === 'camper' ? W.camper.tex : W.dog.tex;
  for (const c of [oc, od]) { if (c.dispose) c.dispose(); else c.tex.dispose(); }
  for (const k of ['dogR', 'camperR']) if (W[k]) { W[k].mesh.visible = false; W[k] = null; }
  for (const k of ['hullR', 'hullB']) if (W[k]) { W[k].s.mesh.visible = false; W[k] = null; }
  W.shadows.s.look(0, 0.8); W.shadows.s.look(1, 0.7);
}

// ------------------------------------------------------------------ build
async function karstBuild(W) {
  const R = W.R, rnd = (a, b) => a + R() * (b - a);
  Object.assign(V, { boat: true, W, moored: false, pitch: 0, bob: 0, sig: 0, sigV: 2.6 });
  W.camIn = null;
  await W.loadArt('karst');
  W.common();
  // ---- art onto atlas pages: 1 peaks and banks, 2 people and animals, 3 boats, houses, 4 props, plants, bits
  for (const n of ['pkx0', 'pkx1', 'pkx2', 'pkx3', 'pqx0', 'pqx1', 'pqx2', 'pqx3']) W.art(n, 720);   // (r19: the peaks cut again with their own crag edges, no side fades)
  { const im = W.imgs.tl0, ph = 340; W.page().def('tl0', Math.round(im.width * ph / im.height), ph, (c, w, h) => c.drawImage(im, 0, 0, w, h), 1, true); }   // (flat: no relief bevel, which lit a pale rim at every seam)
  W.art('bk2', 300); for (const n of ['bn0', 'bn1']) W.art(n, 420);   // (r19: bn0/bn1 replace bk0, whose plant tops were faded out: the cliffs showed through them)
  await W.breathe();
  for (const n of ['fs0', 'fs1', 'fs2', 'fs3', 'fs4', 'fs5', 'fs7', 'fs8', 'pw0', 'pw1', 'pw2', 'pw3', 'pw5', 'pw6', 'pw7', 'pa0', 'pa1', 'pa2', 'pa3', 'pa4', 'pa5', 'pa6', 'pa7']) W.art(n, 330, { page: 2 });
  for (const n of ['cm0', 'cm1', 'cm2', 'cm3', 'cm4', 'cm5', 'cm6', 'cm7', 'cm8', 'cm9', 'cm10', 'cm11']) W.art(n, 170, { page: 2 });
  for (let i = 0; i < 12; i++) W.art('cx' + i, 190, { page: 2 });
  for (const n of ['bf0', 'bf1', 'bf2', 'bf3', 'bf4', 'bf5', 'bf6', 'bf7']) W.art(n, 260, { page: 2 });
  for (const n of ['bfc0', 'bfc1', 'bfc2', 'bfc3', 'bfc4']) W.art(n, 205, { page: 2 });   // (wading: the same paintings cut at the waterline)
  for (const n of ['an0', 'an1', 'an2', 'an3', 'an4', 'an5', 'an6', 'an7', 'an8', 'an9', 'an10', 'an11', 'an12', 'an13', 'an14']) W.art(n, 130, { page: 2 });
  await W.breathe();
  // (the raft's hull pieces go on the 2048 life page: at 330 px it was 2090 px wide, overflowed the page and its bow smeared)
  W.art('raft', 312, { page: 3 }); W.art('fraft', 330, { page: 3 }); W.art('pole', 40, { page: 3 });
  for (const n of ['va0', 'va1', 'va2', 'vb0', 'vb1', 'vb2']) W.art(n, 560, { page: 3 });
  await W.breathe();
  for (const n of ['pp0', 'pp1', 'pp2b', 'pp2f', 'pp3', 'pp4', 'pp5', 'pp6', 'pp8', 'pp9', 'pp10', 'pp11', 'pp12', 'pp13']) W.art(n, 300, { page: 4 });
  for (const n of ['pl0', 'pl1', 'pl2', 'pl3', 'pl4', 'pl5', 'pl6', 'pl7', 'pl8', 'pl9', 'pl10']) W.art(n, 380, { page: 4, leaf: n === 'pl0' || n === 'pl1' || n === 'pl2' || n === 'pl3' ? -0.35 : n === 'pl4' ? -0.5 : undefined });
  for (let i = 0; i < 13; i++) W.art('gb' + i, 120, { page: 4 });
  for (const [n, h, pg] of [['la0', 240, 3], ['la1', 220, 3], ['la2', 110, 3], ['la3', 130, 3], ['la6', 130, 3], ['la4', 150, 2], ['la5', 170, 2], ['la7', 170, 2], ['la8', 150, 2], ['la9', 160, 2], ['la11', 140, 2],
    ['lb0', 100, 4], ['lb1', 130, 4], ['lb2', 80, 2], ['lb3', 120, 4], ['lb4', 120, 4], ['lb5', 90, 4], ['lb6', 120, 4], ['lb7', 100, 4], ['lb9', 60, 2], ['lb10', 80, 2], ['lb11', 80, 2],
    ['lc0', 230, 3], ['lc1', 230, 3], ['lc2', 130, 2], ['lc3', 130, 2], ['lc4', 150, 2], ['lc5', 120, 2], ['lc6', 120, 2], ['lc7', 120, 2], ['lc8', 60, 2], ['lc9', 70, 2], ['lc10', 150, 2], ['lc11c', 100, 2], ['va0r', 71, 3]]) W.art(n, h, { page: pg });
  for (const n of ['bt0', 'bt1', 'bt2', 'bt3', 'bt4', 'bt5', 'bt6', 'bt7', 'bt8', 'bt9', 'bt10', 'bt11', 'bt12', 'bt13', 'bt14', 'bt16', 'bt18']) W.art(n, 110, { page: 4 });
  W.def('glowA3', 128, 128, (c, w, h) => PT.glow(c, w, h, '#ffa850'), 1, 3);
  // (the same glow on page 4, for the lantern layers there: a frame must come from its layer's own page)
  W.def('glowA4', 128, 128, (c, w, h) => PT.glow(c, w, h, '#ffa850'), 1, 4);
  W.def('spray', 32, 32, (c, w, h) => PT.softDot(c, w, h, '#ffffff', 0.9));
  W.boatPrep(HULL);                                    // the raft's pieces for the riders (world.js), from its painting
  await W.breathe();
  const F = (n) => W.F(n), asp = (n) => F(n).aspect;

  // ================================================================ sky, river, far peaks (the painted backdrop carries its own mirror image)
  W.backdrop({ a: W.tex.back, b: W.tex.back2 || W.tex.back, aspect: W.man.back.back[0] / W.man.back.back[1], sun: [0.6, 0.6], zoom: 1.08, vo: 0, haze: [0.4, 0.5, 0.3, 0], sky: [0.62, 0.95, 0.006, 0.01] });
  W.toFront();
  const [wx0, wx1] = W.span(-200);
  W.makeWater({ x0: wx0 - 200, x1: wx1 + 200, y: 0, zFar: -420, zNear: 60, deep: v3('#24564e'), glint: 0.8, calm: 0.85, stretch: 0.8 });
  // three ranks of peaks standing in the river, each its own depth (they slide past at their own pace), mist lying between them
  const PK = ['pkx0', 'pkx1', 'pkx2', 'pkx3', 'pqx0', 'pqx1', 'pqx2', 'pqx3'];
  const rank = (z, x0, x1, gap, hr, fog, bright, page) => { const L = W.layer(z, { cap: 40, fog }); let x = x0, k = Math.floor(R() * 8);
    while (x < x1) { const n = PK[k % 8], h = rnd(hr[0], hr[1]) * (n === 'pqx1' ? 0.75 : n === 'pqx0' ? 1.1 : 1), w = h * asp(n); x += w * 0.5; onWater(L, n, x, 0, h, { sink: 0.03, flip: R() < 0.5, bright: bright * (0.92 + R() * 0.1), root: 0 }); x += w * 0.5 + rnd(gap[0], gap[1]); k += 3; }
    return L; };
  rank(-230, -160, LEN + 200, [10, 50], [70, 100], 0.62, 0.95);
  W.mist(-190, -2, 16, { alpha: 0.42, scale: 0.008, speed: 0.004, glow: 0.8 });
  rank(-120, -90, LEN + 110, [14, 40], [40, 58], 0.4, 0.95);
  W.mist(-90, 0.5, 12, { alpha: 0.18, scale: 0.012, speed: 0.006, glow: 0.7 });
  rank(-55, -50, LEN + 50, [18, 45], [22, 32], 0.2, 0.96);
  // a loose line of egrets crossing between the peaks now and then, a black kite circling above one peak (they drift in the far mist)
  const SKY = W.layer(-46, { cap: 12, dynamic: true, page: 2, fog: 0.3 }), egs = [], kite = { i: 0 };
  for (let i = 0; i < 6; i++) egs.push({ i: SKY.put('an9', 0, -90, 0.9, { ax: 0.5, ay: 0.5, alpha: 0 }), dx: i * 2.1 + R() * 0.8, dy: (i % 2) * 1.1 + R() * 0.6, ph: R() * 6 });
  kite.i = SKY.put('lb10', 0, -90, 1.4, { ax: 0.5, ay: 0.5, alpha: 0 });
  const egH = [0, 1, 2, 3].map((i) => ({ i: SKY.put('an9', 0, -90, 0.5, { ax: 0.5, ay: 0.5, alpha: 0 }), ph: i * 1.7, dx: i * 2.4, dy: (i % 2) * 0.9 }));   // (egrets flying home to the banyan at dusk)
  W.mist(-42, 0.6, 5, { alpha: 0.07, scale: 0.018, speed: 0.008, glow: 0.6 });
  await W.breathe();

  // ================================================================ the far bank of our reach of the river (bamboo, banana, stones)
  const BANKZ = -13;
  // mist lying behind the far bank (drawn before the bank and its plants, so it never veils them)
  W.mist(BANKZ - 0.4, 2.6, 6.0, { alpha: 0.1, scale: 0.03, speed: 0.01, glow: 0.6 });
  // (round 19) the far shore's forest, an unbroken wall behind the bank: over the bank's low stretches the peaks' waterlines showed and they
  // seemed to float. Its lowest crowns stand 4.9 m, enough to hide every rank's foot from every camera on the river (measured on the pod);
  // the painting is cut to tile (artgen/karst_r19_banks.py), so copies run on end to end; it ends behind the big stilt house at 222.5
  { const L = W.layer(BANKZ - 0.6, { cap: 30, fog: 0.05 }), h = 6.3, w = h * asp('tl0');
    for (let x1 = 222.5; x1 > -60; x1 -= w - 0.02) L.put('tl0', x1 - w * 0.5, -0.05, h, { bright: 0.9, root: 0 }); }
  // bamboo clumps on that bank, standing just behind its front strip: the bank's stones and grass hide their root fans (they floated in front of it)
  { const L = W.layer(BANKZ - 0.25, { cap: 72, fog: 0.03, page: 4 });
    for (let x = 12; x < LANDX + 60; x += rnd(38, 60)) { if (abs(x - HATX) < 8 || abs(x - 104) < 9) continue; onWater(L, 'pl3', x, 0.3, rnd(6.5, 8.2), { sink: 0.06, flip: R() < 0.5, sway: 0.02, bright: 0.95 }); }
    for (let x = -8; x < LANDX + 60; x += rnd(14, 26)) { if (abs(x - HATX) < 6 || abs(x - 104) < 8) continue; const n = R() < 0.5 ? 'pl0' : 'pl1', h = rnd(5.5, 7.5); onWater(L, n, x, 0.3, h, { sink: 0.06, flip: R() < 0.5, sway: 0.03 }); } }
  // (round 19, owner: the plants on this bank were see-through: the old strip's canopies were cut flat in the painting and faded out
  // over their top half. bn0/bn1 are the same bank painted again with every plant whole, fully opaque)
  // (the old strip's draws from the chapter's random stream are still made and dropped, so everything placed after the bank stays put;
  // the new strip takes its sizes from a stream of its own)
  { let x = -30, k = 0; while (x < LANDX + 80) { const b2 = k % 5 === 1 || k % 5 === 4, h = b2 ? rnd(1.6, 2.1) : rnd(2.8, 3.4); x += h * (b2 ? 2938 : 2264) / 300 * 0.82; k++; } }
  // (each bn painting's right end runs its plants into the picture's edge: the next strip is the same painting mirrored, at the same
  // size, laid over that end, so the cut is always behind solid plants; the bare-sand ends meet the low reed strip bk2)
  { const L = W.layer(BANKZ, { cap: 60, fog: 0.03 }), R2 = PT.rng(1907), rnd2 = (a, b) => a + R2() * (b - a), SEQ = [['bn0', 0], ['bn0', 1], ['bk2', 0], ['bn1', 0], ['bn1', 1], ['bk2', 1]];
    let x = -30, k = 0, h = 0;
    while (x < LANDX + 80) { const [n, fl] = SEQ[k % 6]; if (n === 'bk2') h = rnd2(1.6, 2.1); else if (!fl) h = rnd2(4.8, 5.6); const w = h * asp(n);
      onWater(L, n, x + w * 0.5, 0, h, { sink: 0.04, flip: !!fl, bright: 0.95, root: 0 }); x += w * 0.82; k++; } }
  // a bamboo water wheel turning slowly on the far bank, its tubes tipping water into a trough on stilts
  const WX = 104, WHZ = -11.7, WHL = W.layer(WHZ, { cap: 8, dynamic: true, page: 3, fog: 0.06 }), fh = 2.6, fw = fh * asp('la1');
  onWater(WHL, 'la1', WX - fw * 0.3 + fw * 0.5, -0.05, fh, { sink: 0.02, dz: -0.05, bright: 0.92 });
  const WAX = [WX, -0.05 + fh * 0.8], WD = (WAX[1] + 0.45) * 2;
  const wheel = { p: [-1, 1].map((d) => { const i = WHL.put('pole', WAX[0] + d * (WD / 2 + 0.12), -0.3, 0.16, { w: WAX[1] + 0.45, ax: 0, ay: 0.5, bright: 0.7, dz: -0.06 }); WHL.s.rot(i, PI / 2); return i; }), w: WHL.put('la0', WAX[0], WAX[1], WD, { ax: 0.5, ay: 0.5, bright: 0.95 }), r: WHL.put('la0', WAX[0], -WAX[1], -WD, { ax: 0.5, ay: 0.5, mode: 2, alpha: 0.42, bright: 0.7 }), t: 0 };
  WHL.put('pole', WAX[0] - WD / 2 - 0.3, WAX[1], 0.14, { w: WD + 0.6, ax: 0, ay: 0.5, bright: 0.72, dz: 0.06 });   // (its axle beam, carried on an upright each side)
  await W.breathe();

  // other river traffic far out: a poler on a bamboo raft drifting down, a covered sampan crossing (each with its mirror image and a faint wake)
  const TRF = W.layer(-10.8, { cap: 8, dynamic: true, page: 3, fog: 0.1 }), traf = [
    { a: TRF.put('la3', 0, -50, 0.8, { ax: 0.5, ay: 0, root: 0.02 }), b: TRF.put('la6', 0, -50, 0.85, { ax: 0.5, ay: 0, alpha: 0, root: 0.02 }), r: TRF.put('la3', 0, -50, -0.7, { ax: 0.5, ay: 0, mode: 2, alpha: 0.35, bright: 0.7 }), x0: 66, v: 0.42, z: -8.2, k: 0 },
    { a: TRF.put('la2', 0, -50, 0.6, { ax: 0.5, ay: 0, root: 0.02 }), b: -1, r: TRF.put('la2', 0, -50, -0.5, { ax: 0.5, ay: 0, mode: 2, alpha: 0.35, bright: 0.7 }), x0: 140, v: -0.25, z: -11.6, k: 0 }];
  // (his raft far out on the river, its lantern lit, a long streak of light under it)
  // a woman sculling a covered sampan upriver across the opening, out on the water beyond the raft (two strokes of her oar)
  const OPS = W.layer(-5.6, { cap: 4, dynamic: true, page: 3, fog: 0 }), OPH = 2.1, ops = { a: OPS.put('lc0', 0, -50, OPH, { ax: 0.5, ay: 0, bright: 0.82, flip: true }), b: OPS.put('lc1', 0, -50, OPH, { ax: 0.5, ay: 0, bright: 0.82, flip: true, alpha: 0 }), r: OPS.put('lc0', 0, -50, -OPH * 0.75, { ax: 0.5, ay: 0, mode: 2, alpha: 0.3, bright: 0.55, flip: true }) };
  const FARR = W.layer(-17, { cap: 2, dynamic: true, fog: 0.08, page: 3 }), farR = [FARR.put('fraft', 0, -50, -1.0, { w: 4.6, mode: 2, alpha: 0, bright: 0.5 }), FARR.put('fraft', 0, -50, 1.12, { w: 4.6, alpha: 0, bright: 0.7 })];
  const FAR = W.layer(-16.9, { cap: 4, dynamic: true, fog: 0.02, page: 4 }), farG = FAR.put('glowA4', 0, -50, 5.0, { ax: 0.5, ay: 0.5, mode: 1, alpha: 0 }), farS = FAR.put('glowA4', 0, -50, 6.0, { ax: 0.5, ay: 0.5, mode: 1, alpha: 0, w: 0.9 }), farL = FAR.put('bt8', 0, -50, 0.58, { ax: 0.5, ay: 1, alpha: 0 });
  // (further out on the dusk river: fishing rafts with their lanterns lit, going home)
  const LRF = W.layer(-18.5, { cap: 12, dynamic: true, page: 3, fog: 0.12 }), LRG = W.layer(-18.4, { cap: 12, dynamic: true, page: 4, fog: 0.03 }), lrafts = [];
  for (const [x, z, v] of [[262, -12.2, -0.1], [271, -12.0, -0.07], [279, -12.4, -0.12]]) lrafts.push({ x, z, v, i: LRF.put(R() < 0.5 ? 'la3' : 'la6', x, -0.04, 1.6, { ax: 0.5, ay: 0, alpha: 0 }), r: LRF.put('la3', x, -0.02, -1.25, { ax: 0.5, ay: 0, mode: 2, alpha: 0, bright: 0.5 }), g: LRG.put('glowA4', x, 0.8, 2.6, { ax: 0.5, ay: 0.5, mode: 1, alpha: 0 }), s: LRG.put('glowA4', x, -0.6, 3.0, { ax: 0.5, ay: 0.5, mode: 1, alpha: 0, w: 0.35 }) });
  // ================================================================ water buffalo in the shallows, an egret on one's back, a boy on another
  const BZ = -9.5, BL = W.layer(BZ, { cap: 30, dynamic: true, page: 2, fog: 0.04 });
  // (round 21, owner: the lying buffalo with the egret sat on the far poler's raft as he overtook: it lies back near the start now, where
  // he passes it before he comes into view)
  const LX = BUF - 19;
  const herd = [];
  const buff = (x, z, poses, flip) => { const b = fig(W, BL, poses, x, 0.02, { dz: z - BZ, flip, shadow: false, fade: 0.5, breathe: 0.006 }); const r = BL.put(poses[0], x, -0.02, -Hm(W, poses[0]) * 0.8, { ax: 0.5, ay: 0, mode: 2, alpha: 0.32, bright: 0.7, dz: z - BZ - 0.01, flip }); b.refl = r; b.t = R() * 6; b.z = z; herd.push(b); return b; };
  buff(BUF - 4, -9.8, ['bfc0', 'bfc1'], false); buff(BUF + 1.5, -8.7, ['bfc2', 'bfc0'], true); buff(LX, -10.2, ['bf3'], false); buff(BUF + 9, -9.2, ['bfc4'], false);
  // a calf keeping close to the wading cow, its reflection under it
  const calf = fig(W, BL, ['lc11c'], BUF + 3.2, -0.03, { dz: -8.4 - BZ, shadow: false, breathe: 0.008, s: 0.74 }), calfR = BL.put('lc11c', BUF + 3.2, -0.04, -0.55, { ax: 0.5, ay: 0, mode: 2, alpha: 0.3, bright: 0.7, dz: -8.41 - BZ });
  const egret = { i: BL.put('an8', LX - 0.2, Hm(W, 'bf3') * 0.62, 0.62, { ax: 0.5, ay: 0, dz: -10.2 - BZ + 0.01 }) };
  // (the boy playing his flute on a buffalo wades along the far bank's foot: the water cuts its legs)
  // (round 21, owner: a ghost of the camper in the water behind him: it was this buffalo's painted mirror image, the boy upside down right
  // behind the camper as the raft passes; it has no mirror image now, only the rings round its legs)
  { const L = W.layer(-10.6, { cap: 4, page: 2 }); L.put('bfc3', BUF + 16, -0.02, Hm(W, 'bfc3'), { ax: 0.5, ay: 0, root: 0.02 }); }
  // (round 21, owner: a buffalo lay through the poler's raft: the raft is nearer than the herd, so it is drawn after them now)
  // the far poler (round 15, owner: the painted one was far too small and popped between two paintings): the rigged old man's model on a
  // small bamboo raft of his own, poling with the smooth 3D stroke, at true size for his depth; his pole drawn through his hands
  const P2 = { z: -7.2, w: 3.4, ph: 0 };   // (round 21: a metre nearer, well in front of the herd, so his raft never seems to carry one) P2.h = P2.w * 442 / 2800; P2.deck = (RWL - 0.58) * P2.h;
  const P2L = W.layer(P2.z - 0.1, { cap: 2, dynamic: true, page: 3, fog: 0.06 }), p2pole = [P2L.put('pole', 0, -50, 0.05, { w: 3.4, ax: 0, ay: 0.5, mode: 2, alpha: 0, bright: 0.5 }), P2L.put('pole', 0, -50, 0.05, { w: 3.4, ax: 0, ay: 0.5, alpha: 0, bright: 0.65 })];
  const P2R = W.layer(P2.z - 0.05, { cap: 2, dynamic: true, page: 3, fog: 0.06 }), p2raft = [P2R.put('raft', 0, -50, -P2.h * 0.85, { w: P2.w, ay: 0, mode: 2, alpha: 0, bright: 0.55 }), P2R.put('raft', 0, -50, P2.h, { w: P2.w, ay: 0, alpha: 0, bright: 0.85, root: 0.02 })];
  const fSp2 = W.keep(new Sprites(null, 2, true, null)); W.add(fSp2.mesh);
  fSp2.add(FFR0(), 0, -50, P2.z, -(FF[3] - FF[2]), { alpha: 0, mode: 2 }); fSp2.add(FFR0(), 0, -50, P2.z, FF[3] - FF[2], { alpha: 0, mode: 3 });
  // ripples
  const RP = W.layer(-0.3, { cap: 48, dynamic: true });
  const rings = []; for (let i = 0; i < 44; i++) rings.push({ i: RP.put('ring', 0, -50, 0.1, { ax: 0.5, ay: 0.5, mode: 3, alpha: 0 }), life: 1, x: 0, z: 0, w: 1, a: 0.5, sp: 2.6 });
  let rk = 0; const ripple = (x, z, w, a = 0.5, sp = 2.6) => { const r = rings[rk++ % rings.length]; r.life = 0; r.x = x; r.z = z; r.w = w; r.a = a; r.sp = sp; };
  await W.breathe();

  // ================================================================ the washerwoman's stone and her hat (moment 1)
  const WZ = -4.0, WL = W.layer(WZ - 0.2, { cap: 8, page: 4 });
  // (her washing rock is big enough to kneel and stand on: she is on it in every pose)
  onWater(WL, 'pp13', HATX - 0.2, 0, 1.35, { sink: 0.08, dz: 0.1 }); onWater(WL, 'pl8', HATX - 2.0, 0, 0.9, { sink: 0.4, dz: -0.1 }); onWater(WL, 'pl4', HATX + 1.6, 0, 1.5, { sink: 0.45, dz: -0.2, sway: 0.04 });
  const WP = W.layer(WZ, { cap: 12, dynamic: true, page: 2 });
  const WOY = 0.42, woman = fig(W, WP, ['pw0', 'pw1', 'pw2', 'pw3'], HATX - 0.4, WOY, { shadow: false, breathe: 0.004 });
  // her little girl beside her on the rock: she points after the hat when the gust takes it and claps when it comes back
  const GLX = HATX + 0.25, girlW = fig(W, WP, ['lc3', 'lc2'], GLX, WOY - 0.03, { shadow: false, breathe: 0.006, s: 0.95, dz: -0.08 });
  // the hat is drawn in one of two layers: behind the raft while it is out on the far side of it, in front of the raft once near
  const HLF = W.layer(-1.0, { cap: 2, dynamic: true, page: 4 });
  const hat = { st: 0, x: HATX + 0.2, y: 0.36, z: WZ + 0.1, t: 0, vx: 0, vz: 0, L: HLF, i: HLF.put('bt1', 0, -50, 0.26, { ax: 0.5, ay: 0.1, alpha: 0 }) };

  // ================================================================ a kingfisher on a reed, ducks paddling, an egret wading
  const KF = W.layer(-4.2, { cap: 4, dynamic: true, page: 4 }); onWater(KF, 'pl4', 109, 0, 1.6, { sink: 0.45, sway: 0.05 });
  const AL = W.layer(-4.1, { cap: 16, dynamic: true, page: 2 });
  const kfish = { st: 0, t: 0, b: sprite(W, AL, 'an13', 0.3) }; kfish.b.show('an13').at(109.1, 0.76, -4.1).alpha(1);
  const ducks = []; for (let i = 0; i < 4; i++) { const b = sprite(W, AL, 'an5', 0.4); b.show('an5', true).alpha(1); ducks.push({ b, x: 118 + i * 0.9 + R() * 0.4, z: -5 + R() * 0.8, ph: R() * 6 }); }
  const egr2 = sprite(W, AL, 'an8', 0.9); egr2.show('an8', true).at(128, -0.1, -10.6).alpha(1);
  await W.breathe();

  // ================================================================ the fisherman's raft, his lantern, his cormorants (the signature)
  const FZ = -4.2, FRW = 5.2, FRH = FRW / asp('fraft'), DECKY = FRH * (0.9 - 0.62);
  // his raft is anchored at FX until we come; then it glides up to meet us, drifts beside us through the birds' moment, and goes on upriver past us
  const FM = { x: FX, v: 0, all: 0, ph: 0 };
  const fdeck = (u) => [FM.x + (u - 0.5) * FRW, DECKY];   // a point on his deck (painting fraction along it)
  // (round 19) a point of the raft's painting (u along it, v down it) where it is drawn this frame: it bobs with FM.by and rocks by FM.rk
  // about its bottom middle, so a bird standing there rides it exactly
  const onRaft = (u, v) => { const dx = (u - 0.5) * FRW, h = FRH * (1 - v), r = FM.rk || 0; return [FM.x + dx - h * r, -FRH * 0.1 + (FM.by || 0) + h + dx * r]; };
  const PERCH = [0.6, 0.566], BASKET = [0.783, 0.49], HANDOFF = [0.23, 0.70];   // the perch bar's top, the basket lid (just in front of its crown, so the feet sit on it, not on its outline), the deck's back logs beside him
  // his pole: drawn behind the raft (its hull hides the shaft below the deck) and behind him; its mirror image in the river
  const FPL = W.layer(FZ - 0.1, { cap: 4, dynamic: true, page: 3 });
  const fpole = [FPL.put('pole', 0, -50, 0.05, { w: 3.4, ax: 0, ay: 0.5, mode: 2, alpha: 0, bright: 0.55 }), FPL.put('pole', 0, -50, 0.05, { w: 3.4, ax: 0, ay: 0.5, alpha: 0, bright: 0.7 })];
  const FL = W.layer(FZ - 0.05, { cap: 6, dynamic: true, page: 3 });
  const fr = { y: 0, ref: FL.put('fraft', FX, -0.02, -FRH * 0.85, { w: FRW, mode: 2, alpha: 0.42, bright: 0.65, root: 0.04 }), i: FL.put('fraft', FX, -FRH * 0.1, FRH, { w: FRW, root: 0.02 }) };
  // the old man himself (Fisher3D) and his mirror image; until the model is in, his painted poses stand in
  const fSp = W.keep(new Sprites(null, 2, true, null)); W.add(fSp.mesh);
  const FFR = { u0: 0, v0: 0, u1: 1, v1: 1, aspect: (FF[1] - FF[0]) / (FF[3] - FF[2]) };
  fSp.add(FFR, FX, -50, FZ, -(FF[3] - FF[2]), { alpha: 0, mode: 2 }); fSp.add(FFR, FX, -50, FZ, FF[3] - FF[2], { alpha: 0, mode: 3 });
  const G = { gd: null, base: 'pole', shot: null, fish: 0 };
  const FPEOPLE = W.layer(FZ, { cap: 20, dynamic: true, page: 2 });
  // (round 24, owner: he still floated once he had the fish) his soles stand on the middle of his deck, painting row 0.72, not on its back
  // edge (0.66): FSINK lowers both his 3D self and his painted poses from the old deck line DECKY
  const FSINK = DECKY - (FRH * (1 - 0.72) - FRH * 0.1);
  const FU = 0.36; let [fdx, fdy] = fdeck(FU); const fisher = fig(W, FPEOPLE, ['fs0', 'fs1', 'fs2', 'fs3', 'fs4', 'fs5', 'fs7', 'fs8'], fdx, fdy, { shadow: false, fade: 0.2, breathe: 0.005, bright: 0.9 });
  const fsR = FPEOPLE.put('fs4', fdx, -50, -Hm(W, 'fs4') * 0.9, { ax: W.man.meta.fs4.foot, ay: 0, mode: 2, alpha: 0, bright: 0.6 });   // (his painted hold-up's mirror image)
  loadFisher(W).then((r) => { if (!r || W.disposed) return; try { const Cls = fisherClass(r.C3); G.gd = new Cls(r.src); G.gd.mat.side = THREE.DoubleSide; G.gd.mat.needsUpdate = true; G.gd2 = new Cls(r.src); G.gd2.mat.side = THREE.DoubleSide; G.gd2.mat.needsUpdate = true; fSp2.mat.uniforms.uTex.value = G.gd2.tex; W.keep({ dispose: () => G.gd2 && G.gd2.dispose() }); fSp.mat.uniforms.uTex.value = G.gd.tex; W.keep({ dispose: () => G.gd && G.gd.dispose() }); fisher.alpha(0); } catch (e) { console.warn('karst: fisherman failed', e); } });
  // the lantern hangs from the hook on the bow post and swings; it is lit as he greets us: a warm pool on the water, a long wavering reflection
  const hookU = [0.172, 0.105], LAN = W.layer(FZ + 0.02, { cap: 8, dynamic: true, page: 4 });
  const lan = { a: 0, v: 0, k: 0, g: LAN.put('glowA4', 0, -50, 3.0, { ax: 0.5, ay: 0.5, mode: 1, alpha: 0 }), gr: LAN.put('glowA4', 0, -50, 3.4, { ax: 0.5, ay: 0.5, mode: 1, alpha: 0, w: 0.75 }), pool: LAN.put('glowA4', 0, -50, 0.7, { ax: 0.5, ay: 0.5, mode: 1, alpha: 0, w: 4.2 }) };
  lan.off = LAN.put('bt7', 0, -50, 0.5, { ax: 0.5, ay: 1 }); lan.on = LAN.put('bt8', 0, -50, 0.5, { ax: 0.5, ay: 1, alpha: 0 });   // (the lantern body drawn over its own glow)
  const lanLight = W.light(FX, 1.4, FZ + 0.4, [1, 0.66, 0.36], 0, 9, 0.08);
  // a painted bird: ONE opaque painting at a time; a new painting is swapped in at the bottom of a tiny squash and springs back (never two birds)
  const cmH = (n) => Hm(W, n) * 0.92;
  function xbird(L, z0) {
    // (round 19: anchored at each painting's own foot point, mirrored with the painting, and no root fade: the feet stand on the deck)
    const o = { id: L.put('cm0', 0, -50, 0.5, { ax: 0.5, ay: 0, alpha: 0, root: 0 }), n: '', fl: false, pn: '', pf: false, ht: 9, A: 1, x: 0, y: -50, z: z0, r: 0, sc: 1, L };
    o.show = (n, fl = false) => { if (o.pn === n && o.pf === fl) return o; o.pn = n; o.pf = fl; if (!o.n) { o.n = n; o.fl = fl; L.s.frame(o.id, F(n), fl); o.ht = 9; } else o.ht = 0; return o; };
    o.at = (x, y, z) => { o.x = x; o.y = y; if (z !== undefined) o.z = z; return o; };
    W.ticks.push((S, dt) => { o.ht += dt; if ((o.n !== o.pn || o.fl !== o.pf) && o.ht >= 0.045) { o.n = o.pn; o.fl = o.pf; L.s.frame(o.id, F(o.n), o.fl); }
      if (o.n) { const m = W.man.meta[o.n], ft = m ? m.foot : 0.5, rt = o.y < 0.12 ? 0.04 : 0; L.s.aSize[o.id * 4 + 2] = o.fl ? 1 - ft : ft; if (L.s.aFx[o.id * 3 + 2] !== rt) { L.s.aFx[o.id * 3 + 2] = rt; L.s.at[5].needsUpdate = true; } }   // (swimming: its foot melts into the water)
      L.s.look(o.id, o.n ? o.A : 0); if (!o.n) return;
      const sq = o.ht < 0.045 ? 1 - 0.05 * sm(o.ht / 0.045) : o.ht < 0.4 ? 1 - 0.05 * Math.exp(-(o.ht - 0.045) * 10) * Math.cos((o.ht - 0.045) * 22) : 1, h = cmH(o.n) * o.sc;
      L.s.size(o.id, h * asp(o.n) * (1.5 - sq * 0.5), h * sq); L.s.move(o.id, o.x, o.y, o.z); L.s.rot(o.id, o.r); });
    return o;
  }
  // two birds on his raft: the diver on the perch bar, one drying its wings at the bow
  const CL = W.layer(FZ + 0.03, { cap: 8, dynamic: true, page: 2 });
  const birdA = xbird(CL, FZ + 0.03), birdB = xbird(CL, FZ + 0.03); birdA.sc = 1.15; birdB.sc = 1.1;
  let perch = onRaft(...PERCH), bow = onRaft(...BASKET);   // (the bar between his rail posts; the crown of his basket's lid)
  birdA.show('cm0', true).at(perch[0], perch[1]); birdB.show('cm1', false).at(bow[0], bow[1]);
  // the fish in his hand, and thrown to the bird (behind our raft); the diver's dark shape under the water on the far side of our raft
  const FISHF = W.layer(FZ + 0.06, { cap: 2, dynamic: true, page: 4 }), fish = { i: FISHF.put('bt4', 0, -50, 0.16, { ax: 0.5, ay: 0.5, alpha: 0 }) };
  const UWF = W.layer(-1.0, { cap: 2, dynamic: true, page: 2 }), uwF = UWF.put('cx4', 0, -50, 0.3, { ax: 0.5, ay: 0.5, alpha: 0, bright: 0.25, flip: true, fog: 0.55 });
  const SIG = { st: 0, t: 0, x: 0, y: 0, z: 0, fl: false, booped: false };
  W.dbgKarst = { V, SIG, hat, G, FM, calf, herd, kfish };   // (test hook)
  W.dbgKarst.life = { traf, TRF, WHL, wheel, fw, fh, WAX };
  await W.breathe();

  // ================================================================ the village: the landing, the path, stilt houses, life
  // (the terrace runs back to z -6.2, past the stilt houses: everyone and everything on the back half of the path stands on earth, with the back
  // water beyond them; at -3.2 the river began right behind their heels and they all seemed to float on it)
  const VZ = -6.2;
  // two buffalo wading in the river behind the village, up to their bellies
  // (the back water behind the terrace: a covered sampan tied to the stilts, a woman rinsing greens on its stern, ducks, little paper lanterns)
  const BW = W.layer(-7.2, { cap: 24, dynamic: true, page: 3, fog: 0.04 });
  const samp = { x: 233.0, z: -7.6 }; samp.i = BW.put('la2', samp.x, -0.04, 1.05, { ax: 0.5, ay: 0, dz: 0.2, root: 0.02 }); samp.r = BW.put('la2', samp.x, -0.02, -0.9, { ax: 0.5, ay: 0, mode: 2, alpha: 0.38, bright: 0.65, dz: 0.2 });
  const BWP = W.layer(-6.95, { cap: 16, dynamic: true, page: 2, fog: 0.04 });
  const rinser = fig(W, BWP, ['la4'], samp.x + 1.1, 0.22, { shadow: false, breathe: 0.006, flip: false });
  const bwDucks = []; for (let i = 0; i < 3; i++) { const b = sprite(W, BWP, 'an5', 0.4); b.show('an5', i % 2 === 1).alpha(1); bwDucks.push({ b, x: 228 + i * 1.3, z: -7.6 + i * 0.2, ph: R() * 6, v: 0.14 + R() * 0.06 }); }
  const BWG = W.layer(-6.9, { cap: 40, dynamic: true, page: 4, fog: 0.03 }), floats = [];
  const flies = []; for (let i = 0; i < 18; i++) flies.push({ x: 249 + R() * 18, y: 0.5 + R() * 1.4, z: -5.4 - R() * 2.4, ph: R() * 9, i: BWG.put('glowA4', 0, -50, 0.22, { ax: 0.5, ay: 0.5, mode: 1, alpha: 0 }) });
  for (const [x, z] of [[247.2, -6.8], [250.8, -7.3], [254.6, -6.9], [258.2, -7.4]]) floats.push({ x, z, ph: R() * 6, i: BWG.put('lb5', x, -0.03, 0.34, { ax: 0.5, ay: 0, alpha: 0 }), g: BWG.put('glowA4', x, 0.15, 1.4, { ax: 0.5, ay: 0.5, mode: 1, alpha: 0 }), s: BWG.put('glowA4', x, -0.4, 1.2, { ax: 0.5, ay: 0.5, mode: 1, alpha: 0, w: 0.3 }) });
  { const L = W.layer(-8.5, { cap: 6, page: 2, fog: 0.05 }); for (const [x, n, fl] of [[230.2, 'bfc2', 0], [249.4, 'bfc0', 1]]) onWater(L, n, x, 0.02, Hm(W, n) * 0.95, { flip: !!fl, sink: 0, root: 0.02, ax: 0.5, ay: 0 }); }
  W.groundRidge({ z: VZ, floorX: 1, fn: (x) => (x < JET - 1.0 ? -20 : x < JET + 1.0 ? lerp(0.02, pathY(x), sm((x - JET + 1.0) / 2.0)) : pathY(x)), step: 0.2, top: v3('#9a8a70'), bot: v3('#4a4436'), gradH: 3, gtex: W.tex.ground, ptex: W.tex.ground, gtexS: 0.3, gdark: 0.45, grain: 0.05, ns: 0.08, path: 0, crestAO: 0.2, edge: 0.2, slopeK: 0 });
  // stilt houses behind the path, their posts going down below it
  { const L = W.layer(-5.6, { cap: 30, page: 3 });
    for (const [x, n, h, fl] of [[211, 'va1', 6.6, 0], [222.5, 'va0', 7.4, 0], [241, 'vb0', 8.2, 1], [255.5, 'va2', 7.0, 1]]) { L.put('shadow', x, pathY(x) + 0.02, 0.4, { w: h * asp(n) * 0.85, ay: 0.5, mode: 3, alpha: 0.4 }); L.put(n, x, pathY(x) - 0.35, h, { flip: !!fl, root: 0.02, bright: 0.95 }); } }
  // an old man smoking his long pipe on the big house's balcony, sitting behind its rail (the rail is a cut of the house painting laid back over him)
  const BHX = 222.5, BHH = 7.4, BHW = BHH * 1216 / 1248, BFL = pathY(BHX) - 0.35 + BHH * (1 - 755 / 1248);
  const BAL = W.layer(-5.575, { cap: 2, dynamic: true, page: 2 }), smoker = fig(W, BAL, ['lc10'], BHX - BHW * 0.12, BFL + 0.48, { shadow: false, breathe: 0.007, s: 1.3, bright: 0.92 });
  { const L = W.layer(-5.55, { cap: 1, page: 3 }); L.put('va0r', BHX + BHW * ((347 + 760) / 2 / 1216 - 0.5), BFL, BHH * 158 / 1248, { root: 0.02, bright: 0.95 }); }
  // a grassy fringe along the path's back edge, where the terrace meets the river behind it
  banks(W, 'bk2', VZ - 0.15, (x) => pathY(x) - 0.3, 0.03, 0.75, { range: [JET - 1.5, LEN + 10], sink: 0.4 });
  // the trodden earth of the path: tufts, clover, pebbles, a mossy rock along its back, flat stones, moss and leaves nearer the middle
  const GBX = (x) => abs(x - 209.6) < 1.2 || abs(x - 235.6) < 1.8 || (x > 212.6 && x < 222.5);   // (where people sit and the ducks run)
  { const L = W.layer(-2.7, { cap: 110, page: 4 }), back = ['gb0', 'gb1', 'gb2', 'gb9', 'gb10', 'gb12', 'gb0', 'gb3', 'gb11', 'gb1'];
    for (let x = JET + 1.2, k = 0; x < LEN + 6; x += rnd(1.1, 2.6), k++) { const n = back[(k * 7 + (R() * 3 | 0)) % back.length], z = -2.95 + R() * 0.5; if ((n === 'gb11' && R() < 0.6) || abs(x - 233.6) < 1.9 || abs(x - 250.2) < 1.5) continue;
      const h = Hm(W, n) * rnd(0.8, 1.15); L.put(n, x, pathY(x) - h * 0.12, h, { dz: z + 2.7, flip: R() < 0.5, root: 0.18, bright: 0.92 + R() * 0.12, contact: n === 'gb10' ? 0.8 : 0, gy: pathY(x) + 0.02, leaf: n === 'gb0' || n === 'gb12' || n === 'gb1' ? -0.3 : undefined }); } }
  // (the hut and the wayside shrine stand on the terrace itself, in front of its back edge, never out over the river)
  { const L = W.layer(-2.98, { cap: 8, page: 3 }); L.put('shadow', 233.6, pathY(233.6) + 0.02, 0.3, { w: 3.2, ay: 0.5, mode: 3, alpha: 0.45 }); L.put('vb1', 233.6, pathY(233.6) - 0.08, 2.9, { root: 0.02 }); L.put('vb2', 250.2, pathY(250.2) - 0.06, 2.1, { root: 0.02, contact: 0.8, gy: pathY(250.2) + 0.02 }); }
  // props along the path (far to near)
  const PP = W.layer(-2.4, { cap: 60, page: 4 }), pput = (n, x, h, o = {}) => PP.put(n, x, pathY(x) - 0.04, h, { contact: 0.9, gy: pathY(x) + 0.03, root: 0.03, ...o });
  pput('pp0', 207.5, 2.0); pput('pp1', 216.4, 2.2); pput('pp5', 226.2, 1.1); pput('pp4', 231.4, 0.95); pput('pp8', 246.2, 0.75); pput('pp11', 248.4, 2.0); pput('pp9', 237.6, 1.1); pput('pp12', 252.6, 0.85, { dz: 0.5 });
  pput('pl2', 219.5, 2.6, { leaf: 1 }); pput('pl10', 244.0, 1.2);
  pput('lb0', 213.0, 0.42, { dz: -0.3 }); pput('lb1', 227.9, 1.45, { dz: -0.3 }); pput('lb3', 245.3, 1.35, { dz: -0.2 }); pput('pp1', JET + 1.8, 2.0, { dz: -0.3 }); pput('lb0', 249.0, 0.38, { dz: -0.35, flip: true });
  const PEN = W.layer(-1.82, { cap: 4, page: 4 }); PEN.put('pp2b', 214.2, pathY(214.2) - 0.05, 0.9, { contact: 1, gy: pathY(214.2) + 0.03, root: 0.03 });
  // the banyan and the bench at the path's end, above the river
  { const L = W.layer(-2.0, { cap: 6, page: 4 }); L.put('pl3', 259.5, pathY(259.5) - 0.1, 6.2, { contact: 0.8, gy: pathY(259.5) + 0.02, root: 0.02 }); L.put('pp6', 257.6, pathY(257.6) - 0.03, 0.7, { contact: 1, gy: pathY(257.6) + 0.02, dz: 1.1 }); }
  const BYL = W.layer(-1.98, { cap: 6, dynamic: true, page: 4 }), byr = [[258.5, 3.3, 'lb4', 0.75], [260.7, 3.0, 'bt8', 0.4], [261.6, 3.5, 'lb4', 0.6]].map(([x, dy, n, h]) => ({ x, y: pathY(x) + dy, ph: R() * 6, i: BYL.put(n, x, pathY(x) + dy, h, { ax: 0.5, ay: 1 }) }));
  byr.g = BYL.put('glowA4', 260.7, pathY(260.7) + 2.75, 1.2, { ax: 0.5, ay: 0.5, mode: 1, alpha: 0 });
  // the near edge of the path: reeds and ginger along the water, and the river in front
  banks(W, 'bk2', 0.9, (x) => pathY(x) - 0.55, 0, 1.0, { range: [JET - 0.5, LEN + 10], sink: 0.55 });
  // (it starts well before the landing, its end melting into the river over 9 m, and its far edge wanders in depth: no straight seam on the water)
  const nearW = new Water({ x0: JET - 13, x1: wx1 + 200, y: 0, zFar: 1.5, zNear: 60, deep: v3('#24564e'), glint: 0.8, calm: 0.85, stretch: 0.8, shore: 1.6 }, null);
  W.keep(nearW); W.add(nearW.mesh); for (const k of ['uLineY', 'uSkyC', 'uBack']) nearW.u[k] = W.water.u[k];
  { const L = W.layer(2.2, { cap: 150, page: 4 }), edge = ['pl4', 'pl9', 'pl5', 'pl6', 'pl9', 'pl4', 'pl7'];
    for (let x = JET + 0.8, k = 0; x < LEN + 8; x += rnd(1.0, 2.4), k++) { const n = edge[(k * 3 + (R() * 2 | 0)) % edge.length], h = n === 'pl4' ? rnd(0.9, 1.4) : n === 'pl9' ? rnd(0.45, 0.65) : rnd(0.25, 0.4);
      onWater(L, n, x, -0.02, h, { dz: -0.5 + R() * 0.7, sink: n === 'pl5' || n === 'pl6' || n === 'pl7' ? 0.5 : 0.12, flip: R() < 0.5, sway: n === 'pl4' ? 0.05 : 0, bright: 0.72 + R() * 0.1 }); } }
  // the plank jetty from the raft's bow onto the bank
  // where the terrace begins: a mossy rock, reeds and ferns at the water, so its end is a bank and not a cut
  { const L = W.layer(-2.3, { cap: 10, page: 4 }); onWater(L, 'gb10', JET - 1.1, -0.02, 0.75, { sink: 0.1, dz: -0.4 }); L.put('gb10', JET + 1.7, pathY(JET + 1.7) - 0.08, 0.6, { dz: -0.2, contact: 0.8, gy: pathY(JET + 1.7) + 0.02, root: 0.1 }); onWater(L, 'pl4', JET - 1.5, -0.02, 1.7, { sink: 0.45, sway: 0.05, dz: 0.2 }); onWater(L, 'pl8', JET - 0.7, -0.02, 0.8, { sink: 0.15, dz: 0.8 }); }
  // a boy fishing from the mossy rock at the landing: he jumps up and waves the raft in
  const LKL = W.layer(-6.2, { cap: 6, dynamic: true, page: 2 }), kids = fig(W, LKL, ['lc6', 'lc7'], JET - 9.0, -0.06, { shadow: false, s: 0.9, dip: 0.03 }), kidsR = LKL.put('lc6', JET - 9.0, -0.03, -Hm(W, 'lc6') * 0.6, { ax: 0.5, ay: 0, mode: 2, alpha: 0.3, bright: 0.7 });
  const WSL = W.layer(-2.75, { cap: 4, dynamic: true, page: 2 }), washer = fig(W, WSL, ['lc4', 'lc5'], JET + 3.5, pathY(JET + 3.5), { dip: 0.02, shA: 0.3 });
  const BOYL = W.layer(-2.2, { cap: 6, dynamic: true, page: 2 }), boy = fig(W, BOYL, ['la8', 'la9', 'la11'], JET + 1.75, 0.92, { shadow: false, breathe: 0.005, dip: 0.05 });
  { const L = W.layer(-0.25, { cap: 4, page: 4 }); onWater(L, 'pp3', JET - 0.6, 0, 1.15, { sink: 0.28 }); }
  // reeds standing in the water at the corner where the river meets the landing's bank
  { const L = W.layer(1.9, { cap: 6, page: 4 }); onWater(L, 'pl4', JET - 0.4, -0.05, 1.5, { sink: 0.45, sway: 0.05, bright: 0.8 }); onWater(L, 'pl9', JET + 0.5, -0.05, 0.6, { sink: 0.15, bright: 0.8 }); }
  // lanterns hung along the path and the houses: they light as the dusk comes
  // (each hangs from the hook of a bamboo post planted beside the path)
  const LP = W.layer(-2.25, { cap: 24, page: 3 });
  for (const [x, dy] of [[205.2, 2.5], [212.6, 3.4], [219, 3.1], [224.8, 3.8], [231.4, 3.0], [239.4, 3.6], [245.6, 3.2], [253.2, 3.6]]) {
    const g = pathY(x), top = g + dy + 0.12; LP.put('shadow', x - 0.14, g + 0.02, 0.1, { w: 0.4, ay: 0.5, mode: 3, alpha: 0.4 });
    LP.put('pole', x - 0.14, g - 0.15, 0.07, { w: top - g + 0.15, ax: 0, ay: 0.5, rot: PI / 2, root: 0 }); LP.put('pole', x - 0.16, top - 0.02, 0.05, { w: 0.24, ax: 0, ay: 0.5, rot: 0.1, root: 0 }); }
  const LL = W.layer(-2.2, { cap: 40, dynamic: true, page: 4 }), lamps = [];
  for (const [x, dy, n] of [[205.2, 2.5, 'bt7'], [212.6, 3.4, 'bt9'], [219, 3.1, 'bt7'], [224.8, 3.8, 'bt9'], [231.4, 3.0, 'bt7'], [239.4, 3.6, 'bt7'], [245.6, 3.2, 'bt9'], [253.2, 3.6, 'bt7']]) {
    const y = pathY(x) + dy, lit = n === 'bt7' ? 'bt8' : 'bt10';
    const a = LL.put(n, x, y, 0.42, { ax: 0.5, ay: 1 }), b = LL.put(lit, x, y, 0.42, { ax: 0.5, ay: 1, alpha: 0 }), g = LL.put('glowA4', x, y - 0.22, 2.2, { ax: 0.5, ay: 0.5, mode: 1, alpha: 0, phase: x });
    lamps.push({ x, y, a, b, g, k: 0, sw: R() * 6, l: W.light(x, y - 0.2, -1.8, [1, 0.62, 0.32], 0, 5.5, 0.08) }); }
  // people and animals of the village
  const VP = W.layer(-1.4, { cap: 40, dynamic: true, page: 2 });
  const mender = fig(W, VP, ['pw5'], 209.6, pathY(209.6), { dz: -0.9, breathe: 0.006, flip: true });
  const peck = [[225.2, -0.55, 0], [226.3, -0.75, 1]].map(([x, dz, fl], i) => ({ x, x0: x, fl, t: i * 1.3, f: fig(W, VP, ['lc9', 'lc8'], x, pathY(x), { dz, s: 0.5, shA: 0.3, flip: !!fl, dip: 0.04 }) }));
  const mother = fig(W, VP, ['pw7'], 243.6, pathY(243.6), { dz: -1.2, breathe: 0.005 });
  // she sits on her stool facing the path we come along; Moss sits in front of her for the rice ball, the camper kneels behind him
  const GX = 235.6, granny = fig(W, VP, ['pa0', 'pa1', 'pa2', 'pa3'], GX, pathY(GX), { dz: -0.2, breathe: 0.006, fade: 0.2, flip: true });
  const girl = fig(W, VP, ['pa4', 'pa5', 'pa6', 'pa7'], 221.0, pathY(221.0), { dz: -0.6 });
  const hens = [sprite(W, VP, 'an11', 0.34), sprite(W, VP, 'an12', 0.42)]; hens[0].show('an11').at(229.2, pathY(229.2), -2.3).alpha(1); hens[1].show('an12', true).at(232.3, pathY(232.3), -2.4).alpha(1);
  const fiddler = fig(W, VP, ['la5', 'la7'], 256.2, pathY(256.2), { dz: -0.6, dip: 0.015, flip: true, shA: 0.35 });
  VP.put('lb2', 243.3, pathY(243.3) - 0.02, 0.3, { ax: 0.5, ay: 0, dz: -1.35, contact: 0.9, gy: pathY(243.3) + 0.02 });
  { const L = W.layer(-0.85, { cap: 40, page: 4 }), mid = ['gb4', 'gb5', 'gb7', 'gb3', 'gb5', 'gb2', 'gb4', 'gb7'];
    for (let x = JET + 2.0, k = 0; x < LEN + 4; x += rnd(2.2, 4.8), k++) { if (GBX(x)) continue; const n = mid[(k * 5 + (R() * 2 | 0)) % mid.length], h = Hm(W, n) * rnd(0.75, 1.05) * (n === 'gb2' ? 0.7 : 1);
      L.put(n, x, pathY(x) - h * 0.3, h, { dz: -0.35 + R() * 0.5, flip: R() < 0.5, root: 0.3, bright: 0.9 + R() * 0.1 }); } }
  { const L = W.layer(-0.2, { cap: 30, page: 4 });
    for (let x = JET + 1.6; x < LEN + 4; x += rnd(2.4, 4.2)) { if (GBX(x)) continue; const n = R() < 0.75 ? 'gb4' : 'gb5', h = Hm(W, n) * rnd(0.6, 0.8);
      L.put(n, x, pathY(x) - h * 0.42, h, { dz: -0.15 + R() * 0.25, flip: R() < 0.5, root: 0.35, bright: 0.85 + R() * 0.1 }); } }
  // the near half of the path: low tufts at its edge, pebbles, a patch of moss, fallen leaves, straw (off the walking line, nothing tall)
  { const L = W.layer(0.75, { cap: 40, page: 4 }), near = ['gb0', 'gb4', 'gb6', 'gb11', 'gb7', 'gb12', 'gb5', 'gb0', 'gb6'];
    for (let x = JET + 2.6, k = 0; x < LEN + 2; x += rnd(1.8, 3.6), k++) { if (abs(x - 235.6) < 1.5) continue; const n = near[(k * 4 + (R() * 3 | 0)) % near.length], tall = n === 'gb0' || n === 'gb12' || n === 'gb11', h = Hm(W, n) * (tall ? rnd(0.45, 0.6) : rnd(0.55, 0.8));
      L.put(n, x, pathY(x) - h * (tall ? 0.18 : 0.4), h, { dz: R() * 0.35, flip: R() < 0.5, root: tall ? 0.4 : 0.3, bright: 0.82 + R() * 0.1 }); }
    L.put('gb4', 226.4, pathY(226.4) - 0.04, 0.16, { dz: 0.2, root: 0.3, bright: 0.85 }); }
  pput('lb0', 240.6, 0.36, { dz: 1.6 });
  // the ducks out on the path (moment 3)
  const DK = W.layer(0.35, { cap: 12, dynamic: true, page: 2 }), dk = [];
  for (let i = 0; i < 5; i++) { const b = sprite(W, DK, 'an0', 0.42); dk.push({ b, x: 217.4 + i * 0.75, z: 0.35, home: [213.75 + (i % 3) * 0.3 + (i > 2 ? 0.15 : 0), -1.9 + (i > 2 ? 0.03 : 0)], ph: R() * 6, st: 0, vx: 0, sh: DK.put('shadow', 0, -50, 0.06, { w: 0.4, ay: 0.5, mode: 3, alpha: 0.3 }) }); }
  { const L = W.layer(-1.78, { cap: 2, page: 4 }); L.put('pp2f', 214.2, pathY(214.2) - 0.05, 0.9, { root: 0.03 }); }   // (the pen's front wall, drawn over the ducks inside it)
  const RB = W.layer(0.6, { cap: 2, dynamic: true, page: 4 }), rice = { i: RB.put('bt5', 0, -50, 0.16, { ax: 0.5, ay: 0.5, alpha: 0 }) };
  // the far lantern on the river below the end (the fisherman going home)
  await W.breathe();

  // the moored raft at the landing (shown once they are ashore, drawn behind the walkers), with the pole laid along its deck
  const MR = W.layer(-0.02, { cap: 4, dynamic: true, page: 9 });
  const mrB = MR.put('raftBack', LANDX + RDX, -0.02, W.hullDef.hm, { w: RW, ay: 0, root: 0.03, alpha: 0 }), mrR = MR.put('raftNearR', LANDX + RDX, 0.017, -W.hullDef.hm * 0.85, { w: RW * 1.12, ay: 0, mode: 2, alpha: 0, bright: 0.55, root: 0.03 });
  const MP = W.layer(-0.01, { cap: 2, dynamic: true, page: 3 }), mrPole = MP.put('pole', LANDX - 1.4, DECK + 0.05, 0.05, { w: POLE_L, ax: 0, ay: 0.5, alpha: 0, rot: 0.03 });

  // ================================================================ the riders
  W.actors({});
  W.puffs(['spray'], 40);
  { // the bamboo pole: a texture of its own for the camper's 3D frame (chars3d.js poling)
    const pt = new THREE.Texture(W.imgs.pole); pt.premultiplyAlpha = true; pt.colorSpace = THREE.NoColorSpace; pt.generateMipmaps = true; pt.minFilter = THREE.LinearMipmapLinearFilter; pt.needsUpdate = true; W.keep(pt);
    if (W.hullDef) W.hullDef.img.pole = { tex: pt, L: POLE_L, th: 0.06, deck: CDECK, depth: 1.05, cut: 0.01, gL: [0.46, 0.3], gR: [0.0, 0.04], oneHand: true };
    // (round 23, owner: the pole didn't reach the water and his fists sat on each other) cut: the shaft is drawn down to the water line, just
    // outside the near log he stands on; gL/gR: the upper hand 0.3-0.46 m above the lower one on the shaft; release: the upper hand lets go
    // for the last part of the push and takes the pole again on the recovery (chars3d.js, karst-only pole path)
    // (round 24, owner: the reaching left hand went through his head and warped: "one arm is fine") oneHand: he poles with the near hand
    // alone and the far arm hangs behind his body
  }
  W.toBoat();
  // drips off the pole, splashes, spray from the birds
  const DR = new Pool(W, 0.75, 40, 'bt16', 0, 4);
  // in front of the raft: the hat once it has drifted near, the diving bird, the fish
  const HLN = W.layer(0.08, { cap: 2, dynamic: true, page: 4 }), hatN = HLN.put('bt1', 0, -50, 0.26, { ax: 0.5, ay: 0.1, alpha: 0 });
  // the diver once it is near: its dark shape under the water, then the bird itself on the water beside Moss
  const DL = W.layer(0.7, { cap: 6, dynamic: true, page: 2 }), uwN = DL.put('cx4', 0, -50, 0.3, { ax: 0.5, ay: 0.5, alpha: 0, bright: 0.25, flip: true, fog: 0.55 }), diver = xbird(DL, 0.5); diver.sc = 1.3;
  // dragonflies skimming the water by the raft (they dart off when the pole comes down)
  const DFL = W.layer(0.9, { cap: 3, dynamic: true, page: 2 }), dfs = [0, 1].map((k) => ({ i: DFL.put('lb9', 0, -50, 0.12, { ax: 0.5, ay: 0.5, alpha: 0 }), k, x: 0, y: 0.6, ox: 2.5 + k * 3.2, flee: 0, ph: R() * 9 }));
  // (the hat's sprite: the far one until it comes round in front of the raft)
  const hatLayer = (near) => { const L = near ? HLN : HLF, i = near ? hatN : hat.i0; if (hat.L !== L) { hat.L.s.look(hat.i, 0); hat.L = L; hat.i = i; L.s.frame(i, F(hat.fr || 'bt0'), false); L.s.size(i, (hat.sz || 0.42) * asp(hat.fr || 'bt0'), hat.sz || 0.42); L.s.look(i, 1); } };
  hat.i0 = hat.i;
  // near foreground: reeds and lotus standing in the water by the lens, dark and soft (none over the fisherman's stretch: they hid the boop)
  { const L = W.layer(4.5, { cap: 60, page: 4 }); for (let x = 8; x < LANDX - 6; x += rnd(14, 26)) { const n = ['pl4', 'pl5', 'lb6', 'pl9', 'lb7', 'pl6'][(R() * 6) | 0], h = n === 'pl4' ? rnd(1.6, 2.2) : rnd(0.5, 0.8); if (x > 100 && x < 190) continue; onWater(L, n, x, -0.35, h, { sink: 0.12, bright: 0.62, sway: n === 'pl4' ? 0.05 : 0, flip: R() < 0.5 }); } }
  // the end: the old man's own raft drifts home below the banyan on the near water, his lantern lit, a bird on the bow; he waves up
  const ERW = 4.6, ERH = ERW / asp('fraft'), ERD = ERH * (0.9 - 0.62), ERZ = 3.4;
  const ER3 = W.layer(ERZ, { cap: 3, dynamic: true, page: 3 }), er = { r: ER3.put('fraft', 0, -50, -ERH * 0.85, { w: ERW, mode: 2, alpha: 0, bright: 0.5, root: 0.04 }), i: ER3.put('fraft', 0, -50, ERH, { w: ERW, alpha: 0, root: 0.02, bright: 0.8 }) }; er.p = ER3.put('pole', 0, -50, 0.06, { w: 1.55, ax: 0, ay: 0.5, alpha: 0, bright: 0.7 });
  const ER2 = W.layer(ERZ + 0.01, { cap: 6, dynamic: true, page: 2 }), erM = ['fs0', 'fs8'].map((n) => ER2.put(n, 0, -50, Hm(W, n) * 0.82, { ax: W.man.meta[n].foot, ay: 0, alpha: 0, root: 0.02, bright: 0.8 })), erB = ER2.put('cm0', 0, -50, 0.62, { ax: 0.5, ay: 0, alpha: 0, bright: 0.75, flip: true });
  const ER4 = W.layer(ERZ + 0.02, { cap: 4, dynamic: true, page: 4 }), erL = ER4.put('bt8', 0, -50, 0.4, { ax: 0.5, ay: 1, alpha: 0 }), erG = ER4.put('glowA4', 0, -50, 1.8, { ax: 0.5, ay: 0.5, mode: 1, alpha: 0 }), erS = ER4.put('glowA4', 0, -50, 2.4, { ax: 0.5, ay: 0.5, mode: 1, alpha: 0, w: 0.8 });
  { const L = W.layer(0.96, { cap: 2, page: 2 }); L.put('lb2', 226.4, pathY(226.4) + 0.06, 0.24, { contact: 0.8, gy: pathY(226.4) + 0.08 }); }   // (the cat asleep on its warm stone)
  const LTN = W.layer(ERZ + 0.4, { cap: 6, dynamic: true, page: 4 }), ltn = [0, 1].map((i) => ({ x0: 262 + i * 3.4, ph: i * 2.1, i: LTN.put('lb5', 0, -50, 0.3, { ax: 0.5, ay: 0, alpha: 0 }), g: LTN.put('glowA4', 0, -50, 1.0, { ax: 0.5, ay: 0.5, mode: 1, alpha: 0 }), r: LTN.put('glowA4', 0, -50, 1.1, { ax: 0.5, ay: 0.5, mode: 1, alpha: 0, w: 0.5 }) }));
  // air: egrets over the water, motes, soft lens bokeh
  W.particles({ n: 5, kind: 8, bits: ['an10', 'an9'], box: [120, 10, 40], y0: 12, z0: -40, vel: [1.4, 0], wob: [3, 1.5, 0.5], size: [0.6, 0.9], alpha: 0.85, col: [1, 1, 1], lit: 0.6 });
  W.particles({ n: 60, kind: 0, box: [50, 7, 20], y0: 0.8, z0: -10, vel: [0.08, 0.03], wob: [0.5, 0.3, 0.5], size: [0.04, 0.1], col: [1, 0.88, 0.62], alpha: 0.4, tw: 2, twAmt: 0.7 });
  bokeh(W, [1, 0.84, 0.6], 12, 0.06);

  // ================================================================ sound
  const beds = {};
  const sounds = () => { if (beds.ok || !audio.ready) return; beds.ok = true;
    audio.sfxLoad(['kr_river', 'kr_village', 'kr_pole_in', 'kr_pole_out', 'kr_creak', 'kr_buffalo', 'kr_gust', 'kr_plop', 'kr_thanks', 'kr_corm', 'kr_dive', 'kr_surface', 'kr_shake', 'kr_call', 'kr_laugh', 'kr_ducks', 'kr_kid', 'kr_granny', 'kr_munch', 'kr_bump', 'kr_lanterns']);
    beds.river = audio.bed('kr_river'); beds.village = audio.bed('kr_village'); };
  W.keep({ dispose: () => { for (const k of ['river', 'village']) if (beds[k]) beds[k].stop(0.8); if (W.S) W.S.capTop = false; } });
  const sfx = (n, o) => audio.sfx(n, o);

  // ================================================================ moments
  const H = { gust: false, land: null, ashore: false };
  const S0 = () => W.S || { px: 0, py: 0 };
  const cam = W.gfx.cam;
  // a point at depth z seen from the camera, carried onto the riders' plane (z 0): where the pole's tip must be to touch it on screen
  const onPlane = (x, y, z) => { const c = cam.position, k = c.z / (c.z - z); return [c.x + (x - c.x) * k, c.y + (y - c.y) * k]; };
  // 1. the hat: a gust takes it off her stone into the river; it drifts across toward the raft; fished out on the pole and handed back
  W.interact({ x: () => hat.x - 1.5, r: 1.6, hint: 'fish out the hat', y: 3.2, when: () => V.boat && hat.st === 2 && hat.z > 0.4 && hat.x - S0().px > 0.9 && hat.x - S0().px < 2.3, onAct: (S) => { hat.st = 3; hat.t = 0; S.busy = 6.5; notice(S, hat.x, 3, 1.5); } });
  // 2. Moss and the cormorant (Moss's own moment; he does it on his own if nobody asks)
  W.interact({ x: () => S0().px + 3, r: 9, hint: 'Moss says hello', y: 3.2, when: () => V.boat && SIG.st === 4 && SIG.t > 0.6, onAct: () => { SIG.st = 5; SIG.t = 0; } });
  // 3. the ducks; 4. the rice ball (see the walk below)
  const duckAct = W.interact({ x: 218.5, r: 3.2, hint: 'help round up the ducks', when: () => !V.boat && H.ducks === 1, onAct: (S) => { H.ducks = 2; H.dt = 0; touch(S, 218.5, { busy: 0.8, reach: 0.4 }); } });
  const riceAct = W.interact({ x: GX - 1.7, r: 0.9, hint: 'sit with the grandmother', when: () => !V.boat && !H.rice && H.ducks !== 2 && H.ducks !== 3, onAct: (S) => { H.rice = { t: 0 }; touch(S, GX, { busy: 5.2, kneel: 4.6, reach: 0 }); granny.set(1); } });
  // the landing
  W.interact({ x: LANDX + 2.0, r: 3.0, hint: 'step ashore', y: 3.0, when: () => V.boat && !H.land && S0().px > LANDX - 1.2, onAct: (S) => { H.land = { t: 0 }; S.busy = 3; } });
  // the moments lift out of the river bed: the music steps back for them (audio.musicDuck, opt-in)
  const duck = (k, hold) => { V.bedT = Math.max(V.bedT || 0, hold); try { if (audio.musicDuck) audio.musicDuck(Math.max(0.15, k - 0.15), hold); } catch (e) { /* no audio in a test */ } };
  W.bar = (S, nx) => (V.boat ? Math.min(nx, LANDX) : Math.min(Math.max(nx, LANDX - 1.2), H.ducks === 2 || H.ducks === 3 ? Math.max(S.px, 220.2) : 1e9));
  // Moss: the cormorant at the bow; the ducks; the rice ball
  W.dogCtl = (S, d, dt) => {
    if (V.boat) return false;
    const go = (tx, tz, vmax = 3.4) => { const dx = tx - d.x, ad = abs(dx), sp = ad > 0.08 ? Math.min(vmax, 0.8 + ad * 2.4) : 0; d.speed=(window.__nexoraSpeedMul?__nexoraSpeedMul(lerp(d.speed || 0, sp, ease(dt, 7))):(lerp(d.speed || 0, sp, ease(dt, 7)))); if (sp > 0.05) { d.facing = dx > 0 ? 1 : -1; d.x += Math.sign(dx) * Math.min(ad, d.speed * dt); } d.animSpeed=(window.__nexoraSpeedMul?__nexoraSpeedMul(d.speed):(d.speed)); d.z = lerp(d.z, tz, ease(dt, 3)); d.y = W.ground(d.x); d.sit = d.speed < 0.2; d.sniff = false; d.lie = false; return ad; };
    if (H.ducks === 2 || H.ducks === 3) { const tg = H.dogT !== undefined ? H.dogT : 220; go(tg, 0.55, 4.2); d.wag = 1; d.alert = true; d.pant = true; return true; }
    if (H.rice && H.rice.t < 5.2) { const ad = go(GX - 1.0, 0.25, 2.6); if (ad < 0.15) { d.facing = 1; d.sit = true; } d.wag = 1; d.alert = H.rice.t > 1 && H.rice.t < 3.5; d.pant = false; return true; }
    return false;
  };
  W.dogIn = null;

  // ================================================================ every frame
  let wakeT = 0, gustT = 0, creakT = 0;
  const camPole = { grip: 1 };   // (grip: both hands closed round the pole, the hiker model's grip shape key)
  W.ticks.push((S, dt, T) => {
    W.S = S; sounds(); S.capTop = !S.ending; V.near = !V.boat && (H.ducks === 2 || H.ducks === 3 || (H.rice && H.rice.t < 7));
    const c = W.camper, P = S.palP !== undefined ? S.palP : S.px / LEN, dusk = sstep(0.5, 0.82, P);
    // (the river and the village step back under a moment, with the music)
    V.bedT = Math.max(0, (V.bedT || 0) - dt); V.bedK = lerp(V.bedK === undefined ? 1 : V.bedK, V.bedT > 0 ? 0.6 : 1, ease(dt, V.bedT > 0 ? 4 : 0.8));
    if (beds.river) beds.river.set(V.bedK * (V.boat ? 0.75 : 0.32 + 0.2 * (1 - sstep(206, 230, S.px))));
    if (beds.village) beds.village.set(V.bedK * 0.7 * sstep(176, 200, S.px));
    // the camper's extra inputs: the raft's speed for the pole; an aim for the tip while a moment wants it
    if (V.boat) { camPole.poleV = Math.max(0, S.vel); W.camIn = camPole; }
    // ---- the pole in the water: splash going in, drips coming out, a creak on the push, rings round the planted tip
    if (V.boat && c && c.poleTip) {
      const tx = S.px + c.poleTip[0];
      if (c.poleHit) { ripple(tx, 0.62, 1.2, 0.5); W.puff(tx, 0.04, { n: 4, size: 0.05, grow: 0.4, up: 1.1, spread: 0.3, life: 0.45, alpha: 0.6, grav: -6, z: 0.65 }); sfx('kr_pole_in', { g: 0.5, rate: 0.95 + Math.random() * 0.1 }); }
      if (c.poleOut) { DR.emit(tx, 0.1, { n: 3, size: 0.03, up: 0.2, grav: -6, life: 0.7, spread: 0.06 }); sfx('kr_pole_out', { g: 0.35 }); }
      if (c.poleSeg === 2 && c.poleU < 0.6 && c.poleTip[1] > 0.02 && frac(T * 9) < dt * 9) DR.emit(tx, S.py + c.poleTip[1], { n: 1, size: 0.025, up: 0, grav: -7, life: 0.6, spread: 0.02 });
      if (c.poleSeg === 1) { creakT -= dt; if (creakT < 0 && c.poleU > 0.15) { creakT = 99; sfx('kr_creak', { g: 0.32, rate: 0.9 + Math.random() * 0.2 }); } if (c.poleWet && frac(T * 2.2) < dt * 2.2) ripple(tx, 0.62, 0.6, 0.3, 1.8); } else creakT = 0;
    }
    // the wake
    if (V.boat) { wakeT -= dt * abs(S.vel); if (wakeT < 0) { wakeT = 1.3; ripple(S.px - 2.1, 0.3, 2.2, 0.32); ripple(S.px + RDX + 3.5, -0.1, 1.6, 0.28); } }
    for (const r of rings) { if (r.life >= 1) continue; r.life = Math.min(1, r.life + dt / r.sp); const w = r.w * (0.35 + 1.9 * r.life); RP.s.move(r.i, r.x, 0.0, r.z); RP.s.size(r.i, w, w * 0.17); RP.s.look(r.i, Math.pow(1 - r.life, 1.4) * r.a); }

    // ---- the buffalo: heads go down to drink and up again, the wader moves on slowly
    for (let i = 0; i < herd.length; i++) { const b = herd[i]; b.t += dt;
      if (i === 0 && b.t > 7) { b.t = 0; b.set(b.cur ? 0 : 1); if (b.cur) ripple(b.x + 1.0, b.z + 0.2, 0.9, 0.3); }
      if (i === 1) { b.at(b.x - 0.12 * dt * (S.px > BUF - 30 ? 1 : 0), b.y); if (frac(T * 0.7) < dt * 0.7) ripple(b.x - 0.4, b.z, 1.4, 0.25); BL.s.move(b.refl, b.x, -0.02); if (b.t > 11) { b.t = 0; b.set(b.cur ? 0 : 1); } }
      if (i === 3 && frac(T * 0.3 + 0.5) < dt * 0.3) ripple(b.x, b.z + 0.1, 1.1, 0.2); }
    if (abs(S.px - BUF - 16) < 30 && frac(T * 0.45 + 0.2) < dt * 0.45) ripple(BUF + 16, -10.5, 1.4, 0.25);   // (rings round the rider's buffalo)
    if (!H.moo && S.px > BUF - 14) { H.moo = true; sfx('kr_buffalo', { g: 0.5, pan: -0.3, rev: 0.3 }); }
    if (!H.moo2 && S.px > BUF + 2) { H.moo2 = true; sfx('kr_buffalo', { g: 0.4, pan: 0.2, rev: 0.35, rate: 0.9 }); }
    // the calf keeps close to the wading cow; a tail flick now and then
    { const w = herd[1], cx = w.x + 1.7; calf.at(cx, -0.03 + sin(T * 1.1) * 0.006); calf.r = frac(T / 4.3) < 0.08 ? 0.012 * sin(T * 40) : 0; calf.dirty = true; BL.s.move(calfR, cx, -0.04); if (frac(T * 0.6) < dt * 0.6) ripple(cx, -8.3, 0.9, 0.3); }
    // the egret on the cow's back flaps up as the raft passes and settles again
    { let fr = 'an8', ey = 0; if (!H.egF && S.px > LX - 3) H.egF = 0.001; if (H.egF) { H.egF += dt; const t = H.egF; if (t < 2.4) { fr = frac(T * 5) < 0.5 ? 'an9' : 'an10'; ey = sin(sstep(0, 2.4, t) * PI) * 0.75; } }
      if (fr !== egret.fr) { egret.fr = fr; const h = fr === 'an8' ? 0.62 : 0.4; BL.s.frame(egret.i, F(fr), false); BL.s.size(egret.i, h * F(fr).aspect, h); }
      BL.s.move(egret.i, LX - 0.2 + sin(T * 0.3) * 0.02 + ey * 0.3, Hm(W, 'bf3') * 0.6 + abs(sin(T * 0.25)) * 0.01 + ey); }

    // ---- 1. the hat
    // (the gust: the hat lands clear of her rock, so our raft stops short of it)
    if (hat.st === 0) { hat.fr = 'bt1'; hat.sz = 0.3; hat.L.s.frame(hat.i, F('bt1'), false); hat.L.s.size(hat.i, 0.3 * asp('bt1'), 0.3); hat.L.s.move(hat.i, hat.x, hat.y, hat.z); hat.L.s.look(hat.i, 1); woman.r = 0.03 * sin(T * 3.2); woman.dirty = true;
      if (S.px > HATX - 11.2) { hat.st = 1; hat.t = 0; duck(0.35, 3.5); hat.d = Math.max(2.5, HATX + 0.2 - Math.min(HATX - 6.2, S.px + 2.8 + Math.max(0, S.vel) * 2.0)); sfx('kr_gust', { g: 0.96 }); notice(S, hat.x, 2.5, 1.5); W.particles && W.puff(hat.x, 0.5, { n: 6, size: 0.06, up: 0.6, spread: 1.2, life: 1.2, alpha: 0.4, grav: 0.3, z: hat.z }); } }
    if (hat.st === 1) { hat.t += dt; const u = Math.min(1, hat.t / 2.0); hat.x = HATX + 0.2 - hat.d * u; hat.y = 0.36 + sin(u * PI) * 1.2; hat.z = lerp(WZ + 0.1, 0.9, sm(u)); hat.L.s.rot(hat.i, -u * 2.4);
      if (hat.t > 0.3) woman.set(1);
      if (u >= 1) { hat.st = 2; hat.t = 0; hat.y = 0.02; hat.fr = 'bt0'; hat.sz = 0.42; hat.L.s.frame(hat.i, F('bt0'), false); hat.L.s.size(hat.i, 0.42 * asp('bt0'), 0.42); hat.L.s.rot(hat.i, 0); ripple(hat.x, hat.z, 0.9, 0.5); sfx('kr_plop', { g: 0.6 }); }
      hat.L.s.move(hat.i, hat.x, hat.y, hat.z); }
    hatLayer(((hat.st >= 1 && hat.st < 6) || hat.st === 7) && hat.z > 0.2);
    if (hat.st === 2) { hat.t += dt; hat.x += 0.3 * dt; hat.z = Math.min(1.0, hat.z + 0.95 * dt); hat.y = 0.0 + sin(T * 1.7) * 0.012; hat.L.s.move(hat.i, hat.x, hat.y, hat.z); hat.L.s.rot(hat.i, sin(T * 1.1) * 0.05); if (frac(T * 0.8) < dt * 0.8) ripple(hat.x, hat.z, 0.6, 0.25);
      // nobody fished it out: it drifts in to the bank and she wades for it herself
      if (S.px > hat.x + 1.5 || hat.t > 14) { hat.st = 7; hat.t = 0; hat.x0 = hat.x; hat.z0 = hat.z; } }
    // (nobody fished it out: it drifts in to her rock and she leans out over the water to take it)
    if (hat.st === 7) { hat.t += dt; woman.set(hat.t > 1.5 ? 0 : 1); const clear = hat.x > S.px + 5.4; hat.x = Math.min(HATX - 0.2, hat.x + (clear ? 1.2 : 1.9) * dt); if (clear || hat.x >= HATX - 0.3) hat.z = Math.max(WZ + 0.3, hat.z - 1.6 * dt); hat.L.s.move(hat.i, hat.x, sin(T * 1.7) * 0.012, hat.z); if (hat.z <= WZ + 0.31 && hat.x >= HATX - 0.3) { hat.st = 6; hat.t = 0; hat.L.s.look(hat.i, 0); woman.set(3); sfx('kr_thanks', { g: 0.72 }); } }
    V.hold = hat.st === 3 || hat.st === 4;   // (the raft holds still while the hat goes back)
    if (hat.st === 3) {   // the pole goes out to it, under it, and lifts it dripping
      hat.t += dt; const t = hat.t, rel = hat.x - S.px, py = S.py;
      if (t < 1.1) { camPole.poleAim = [rel, -0.02]; camPole.poleAimW = sstep(0, 0.9, t); hat.x += 0.15 * dt; hat.L.s.move(hat.i, hat.x, sin(T * 1.7) * 0.012, hat.z); }
      else {
        if (!hat.on) { hat.on = 1; hat.r0 = rel; hat.fr = 'bt2'; hat.sz = 0.36; hat.L.s.frame(hat.i, F('bt2'), false); hat.L.s.size(hat.i, 0.36 * asp('bt2'), 0.36); ripple(hat.x, hat.z, 1.0, 0.5); sfx('kr_pole_out', { g: 0.45 }); }
        // up out of the water on the tip, dripping; then a flick of the pole tosses it back across the water to her raised hands
        const up = sstep(1.1, 2.0, t), fl = sstep(2.0, 2.45, t);
        camPole.poleAim = [lerp(lerp(hat.r0, hat.r0 - 0.2, up), hat.r0 + 0.6, fl), lerp(lerp(-0.02, 1.8, up), 2.4, fl)]; camPole.poleAimW = 1; W.dogIn = t < 2.7 ? { lie: true, wag: 0.6, alert: true } : { sit: true, wag: 1, alert: true };
        if (!hat.fly && c && c.poleTip) { const hx = S.px + c.poleTip[0], hy = py + c.poleTip[1]; hat.x = hx; hat.L.s.move(hat.i, hx, hy - 0.04, 0.6); hat.L.s.rot(hat.i, 0.1 * sin(T * 3)); if (frac(T * 6) < dt * 6 && t < 2.2) DR.emit(hx, hy - 0.12, { n: 1, size: 0.025, up: 0, grav: -7, life: 0.6, spread: 0.05 });
          if (t > 2.38) { hat.fly = { x0: hx, y0: hy - 0.04, t: 0 }; sfx('kr_gust', { g: 0.4, rate: 1.4 }); } }
        if (hat.fly) { const f = hat.fly; f.t += dt; const u = Math.min(1, f.t / 1.5), e = sm(u), x = lerp(f.x0, HATX - 0.25, e), z = lerp(0.6, WZ + 0.05, e), y = lerp(f.y0, 1.42, e) + sin(u * PI) * 1.4;
          hat.x = x; hat.z = z; hat.L.s.move(hat.i, x, y + (WOY - 0.32), z); hat.L.s.rot(hat.i, -u * PI * 2); }
        if (t > 1.9) woman.set(1);
        if (hat.fly && hat.fly.t > 1.5) { hat.st = 4; hat.t = 0; hat.L.s.look(hat.i, 0); woman.set(2); sfx('kr_thanks', { g: 1.2 }); S.dogBark = true; }
      } }
    // the girl: points after the hat, claps (little hops) when it is back on her mother's head
    { const pt = hat.st === 1 || hat.st === 2 || (hat.st === 3 && !hat.fly); girlW.set(pt ? 1 : 0); const hop = hat.st === 4 && hat.t < 2.4 ? abs(sin(hat.t * 7)) * 0.06 : 0; girlW.at(GLX, WOY - 0.03 + hop); }
    if (hat.st === 4) { hat.t += dt; camPole.poleAimW = 1 - sstep(0, 0.9, hat.t); if (hat.t > 1.2 && W.dogIn && W.dogIn.sit) W.dogIn = null; if (hat.t > 0.9) { camPole.poleAim = null; } if (hat.t > 1.6 && woman.cur !== 3) woman.set(3); if (hat.t > 2.0) { hat.st = 6; S.busy = 0; } }

    // ---- the kingfisher darts off its reed across the water as the raft comes; ducks paddle; lights come on with the dusk
    if (kfish.st === 0 && S.px > 103) { kfish.st = 1; kfish.t = 0; }
    if (kfish.st === 1) { kfish.t += dt; const u = kfish.t / 1.6; kfish.b.show(frac(T * 9) < 0.5 ? 'an14' : 'an13', false, 0.32).at(109.1 + u * 14, 0.76 + sin(u * PI) * 0.9, -4.1 - u * 3).alpha(Math.max(0, 1 - sstep(0.7, 1, u))); if (u >= 1) kfish.st = 2; }
    for (const d of ducks) { d.x -= 0.18 * dt; const y = sin(T * 1.3 + d.ph) * 0.01; d.b.at(d.x, y - 0.02, d.z); if (frac(T * 0.5 + d.ph) < dt * 0.5) ripple(d.x + 0.2, d.z, 0.5, 0.22); }
    for (const l of lamps) { const want = dusk > 0.35 + (l.x - 205) * 0.004 ? 1 : 0; l.k = lerp(l.k, want, ease(dt, 1.2)); const sw = sin(T * 1.3 + l.sw) * 0.03; LL.s.look(l.a, l.k < 0.98 ? 1 : 0); LL.s.look(l.b, l.k); LL.s.look(l.g, 0.3 * l.k); LL.s.rot(l.a, sw); LL.s.rot(l.b, sw); l.l.i = 1.1 * l.k; }
    if (!H.chime && dusk > 0.5 && S.px > 186) { H.chime = true; sfx('kr_lanterns', { g: 0.35, rev: 0.4 }); }

    // ---- the fisherman: his raft glides up to us (he poles), drifts beside us through the birds' moment (he stands), then he poles home
    if (V.sigL && !V.sig) V.outT = 3; V.sigL = V.sig; V.outT = Math.max(0, (V.outT || 0) - dt);
    V.tall = W.gfx.cam.aspect < 1; V.gap = V.tall ? 7.2 : 9.4; V.fmd = FM.x - S.px; V.sst = SIG.st; V.stt = SIG.t; V.hatSt = hat.st;
    if (SIG.st === 0) { if (S.px > FX - 34) { const nx = Math.max(S.px + V.gap + 0.5, FM.x - 0.55 * dt); FM.v = (nx - FM.x) / Math.max(dt, 1e-4); FM.x = nx; } else FM.v = 0; }
    else if (SIG.st < 7) { FM.all += dt; const nx = FM.x + (S.px + V.gap - FM.x) * ease(dt, 0.7); FM.v = (nx - FM.x) / Math.max(dt, 1e-4); FM.x = nx; }
    else { FM.v = lerp(FM.v, Math.max(0, S.vel) + 1.3, ease(dt, 0.8)); FM.x += FM.v * dt; }   // (after the payoff he poles on downriver ahead of us, never across our raft)
    const poling = SIG.st === 0 ? FM.v < -0.1 : SIG.st >= 7 && S.t - (SIG.waved || 0) > 2.4;
    if (poling) FM.ph += dt / 2.6;
    FM.by = sin(T * 0.8 + 1) * 0.015; FM.rk = sin(T * 0.6) * 0.008;
    [fdx, fdy] = fdeck(FU); perch = onRaft(...PERCH); bow = onRaft(...BASKET);
    if (abs(FM.x - S.px) < 24 && frac(T / 0.9) < dt / 0.9) { const st = fdeck(0.06); W.puff(st[0], st[1] + 0.35, { n: 1, size: 0.05, grow: 1.8, up: 0.35, spread: 0.03, life: 2.4, alpha: 0.28, grav: 0.02, z: FZ - 0.05 }); }   // (a thread of smoke from his little stove at the stern)
    const by = FM.by, rk = FM.rk;
    FL.s.move(fr.ref, FM.x, -0.02); FL.s.move(fr.i, FM.x, -FRH * 0.1 + by); FL.s.rot(fr.i, rk); fisher.at(fdx, fdy + by - FSINK); fisher.r = rk;   // (round 23/24, owner: his painted hold-up floated: it stands where the 3D man stands)
    { const gd = G.gd, fx = fdx, fy = fdy + by - FSINK, h = FF[3] - FF[2], ax = 1 - -FF[0] / (FF[1] - FF[0]);
      let pA, pD;   // the pole: a point on its shaft (his far hand) and its direction down the shaft
      if (gd) {
        gd.update({ dt, base: poling ? 'pole' : 'stand', ph: FM.ph, shot: G.shot, yaw: SIG.up && !SIG.toss ? (W.dbgKarst && W.dbgKarst.yawUp !== undefined ? W.dbgKarst.yawUp : -0.42) : -0.42 }); G.shot = null;
        gd.setWorld(fx, fy, FZ, -1);
        const br = (S.charBright || 1) * (0.92 + 0.25 * lan.k);
        // (the hold-up is his painted pose, the fish high in his hand, facing us: dissolved in over 0.25 s, out at once at the toss)
        G.hu = SIG.toss ? 0 : lerp(G.hu || 0, SIG.up ? 1 : 0, ease(dt, 14)); const hu = G.hu; fisher.alpha(hu); FPEOPLE.s.move(fsR, fisher.x, -fisher.y - 0.02); FPEOPLE.s.look(fsR, 0.34 * hu);
        fSp.set(1, gd.frame, fx, fy + FF[2], FZ, h, { ax, ay: 0, mode: 3, bright: br, alpha: 1 - hu, flip: true });
        fSp.set(0, gd.frame, fx, -fy - FF[2] - 0.02, FZ, -h * 0.9, { ax, ay: 0, mode: 2, bright: 0.6, alpha: 0.34 * (1 - hu), flip: true });
        // (he faces left: his picture is mirrored, so a point x metres in front of him is x metres to the left)
        const W2 = (g) => [fx - g[0], fy + g[1]], gl = W2(gd.gL), gr = W2(gd.gR), foot = W2([0.627, -1.7]);
        const ds = [foot[0] - gl[0], foot[1] - gl[1]], dp = [gr[0] - gl[0], gr[1] - gl[1]], ls = Math.hypot(...ds) || 1, lp = Math.hypot(...dp) || 1, w = gd.poleW;
        pA = gl; pD = [lerp(ds[0] / ls, dp[0] / lp, w), lerp(ds[1] / ls, dp[1] / lp, w)]; const k = Math.hypot(...pD) || 1; pD = [pD[0] / k, pD[1] / k];
        G.hand = W2(gd.gR);
      } else { pA = [fx - 0.3, fy + 1.0]; pD = [-0.1, -1]; G.hand = [fx - 0.4, fy + 1.1]; }
      // from a hand's breadth above his grip down to the water (below it the river hides the rest); its mirror image under it
      if (pD[1] > -0.2) { pD[1] = -0.2; const k = Math.hypot(...pD); pD = [pD[0] / k, pD[1] / k]; }
      const top = [pA[0] - pD[0] * 0.55, pA[1] - pD[1] * 0.55], L = clamp((top[1] - 0.02) / -pD[1], 1.0, 4.2), r = Math.atan2(pD[1], pD[0]), th = 0.06;
      FPL.s.move(fpole[1], top[0], top[1], FZ - 0.1); FPL.s.size(fpole[1], L, th); FPL.s.rot(fpole[1], r); FPL.s.look(fpole[1], 1 - (G.hu || 0));
      FPL.s.move(fpole[0], top[0], -top[1], FZ - 0.1); FPL.s.size(fpole[0], L, -th); FPL.s.rot(fpole[0], -r); FPL.s.look(fpole[0], 0.3 * (1 - (G.hu || 0)));
      if (poling) { const tipX = top[0] + pD[0] * L; G.rip = (G.rip || 0) - dt; if (G.rip < 0) { G.rip = 0.6; ripple(tipX, FZ + 0.1, 0.9, 0.35); } } }
    // his lantern swings on its hook; lit as he greets us
    { const [hx, hy] = [FM.x + (hookU[0] - 0.5) * FRW, -FRH * 0.1 + by + FRH * (1 - hookU[1])];
      lan.v += (-lan.a * 6 - lan.v * 0.6 + (Math.random() - 0.5) * 0.4) * dt; lan.a += lan.v * dt;
      lan.k = lerp(lan.k, dusk > 0.15 || SIG.st >= 1 ? 1 : 0, ease(dt, SIG.st >= 1 ? 1.6 : 1));
      for (const id of [lan.off, lan.on]) { LAN.s.move(id, hx, hy); LAN.s.rot(id, lan.a); }
      const ly = hy - 0.32, lx = hx + sin(lan.a) * 0.32, fl = 0.92 + 0.08 * sin(T * 7.3) * sin(T * 3.1);
      LAN.s.look(lan.off, lan.k < 0.98 ? 1 : 0); LAN.s.look(lan.on, lan.k); LAN.s.move(lan.g, lx, ly - 0.08); LAN.s.look(lan.g, 0.5 * lan.k * fl);
      LAN.s.move(lan.gr, lx + sin(T * 1.7) * 0.04, -ly * 0.92); LAN.s.look(lan.gr, 0.55 * lan.k * fl); LAN.s.move(lan.pool, lx, 0.03); LAN.s.look(lan.pool, 0.38 * lan.k * fl);
      lanLight.x = lx; lanLight.y = ly; lanLight.i = 2.6 * lan.k * fl; }
    if (SIG.st < 2) birdA.at(perch[0], perch[1]);
    birdB.at(bow[0], bow[1]).show(SIG.up && !SIG.toss ? (frac(T * 1.6) < 0.5 ? 'cm10' : 'cm1') : frac(T * 0.07) < 0.6 ? 'cm1' : 'cm10', false);

    // ---- the signature: the old fisherman, his lantern and his birds
    SIG.t += dt;
    const bx = S.px + HULL.dogX + 1.25, bz = 0.85;   // in the water just ahead of Moss, on the near side of the raft
    const mossN = () => S.px + HULL.dogX + 0.55;     // (about where Moss's nose is when he leans over the edge)
    // (ashore before it is over, or a jump past him: he has already gone home upriver)
    if (!V.boat && SIG.st > 0 && SIG.st < 7) { SIG.st = 7; V.sig = 0; W.dogIn = null; diver.A = 0; FISHF.s.look(fish.i, 0); FM.x = Math.min(FM.x, S.px - 40); fisher.set(6); }
    if (SIG.st === 0 && S.px > FX + 15) { SIG.st = 7; FM.x = Math.min(FM.x, S.px - 40); fisher.set(6); birdA.A = 0; }
    if (SIG.st === 0 && V.boat && S.px > FX - 40 && FM.x - S.px < V.gap + 0.7) { SIG.st = 1; SIG.t = 0; V.sig = 1; V.sigV = 0.95; fisher.set(1); G.shot = 'tip_hat'; notice(S, FM.x, 3, 1.5); }   // he lifts his hat to us
    if (SIG.st === 1 && SIG.t > 2.4) { SIG.st = 2; SIG.t = 0; fisher.set(2); G.shot = 'call'; V.sig = 2; sfx('kr_call', { g: 1.4, rev: 0.3 }); }   // he calls to his bird
    if (SIG.st === 2) {   // it crouches, springs, arcs down and knifes in; races under the water to us (a dark shape, bubbles, a V of rings); bursts up with a fish
      const t = SIG.t, p0 = [perch[0], perch[1]], E = [Math.max(FM.x - FRW * 0.5 - 0.3, S.px + RDX + RW * 0.5 + 1.0), FZ + 1.4];   // (it goes in just past our bow: open water all the way to us)
      if (t < 0.45) birdA.show('cm2', true).at(p0[0], p0[1]);
      else if (t < 1.25) { const u = (t - 0.45) / 0.8, x = lerp(p0[0], E[0], u), y = lerp(p0[1], -0.05, u) + sin(u * PI) * 0.85, z = lerp(FZ + 0.03, E[1], u);
        birdA.show(u < 0.35 ? 'cx1' : u < 0.75 ? 'cx2' : 'cx3', true).at(x, u < 0.75 ? y : lerp(0.1, -0.18, (u - 0.75) / 0.25), z); birdA.r = u < 0.35 ? 0.15 : u < 0.75 ? lerp(0.15, 0.5, (u - 0.35) / 0.4) : 0;
        if (u > 0.8 && !SIG.in) { SIG.in = 1; duck(0.4, 6); ripple(E[0], E[1], 1.4, 0.8); W.puff(E[0], 0.05, { n: 12, size: 0.08, grow: 0.6, up: 2.4, spread: 0.45, life: 0.7, alpha: 0.8, grav: -7, z: E[1] }); DR.emit(E[0], 0.25, { n: 10, size: 0.035, up: 1.8, grav: -7, life: 0.8, spread: 0.4 }); sfx('kr_dive', { g: 1.57 }); } }
      else { birdA.A = Math.max(0, birdA.A - dt / 0.15); birdA.r = 0;
        // under the water: from the dive mark toward the camera and across to Moss, curving out and back
        const u = (t - 1.25) / 2.25, x = lerp(E[0] + 0.3 * sin(u * PI), bx, sstep(0.5, 1, u)), z = lerp(E[1], bz, sstep(0, 0.6, u)), near = z > -0.3, vis = 0.45 * sstep(1.25, 1.5, t) * (1 - sstep(3.35, 3.5, t));
        SIG.x = x; SIG.z = z;
        for (const [L, id, on] of [[UWF, uwF, !near], [DL, uwN, near]]) { L.s.move(id, x, -0.24 + sin(t * 9) * 0.01, z); L.s.size(id, 1.2 * asp('cx4') * 0.3, 0.3 * 1.2); L.s.rot(id, 0.05 * sin(t * 6)); L.s.look(id, on ? vis : 0); }
        if (frac(t * 4) < dt * 4 && u < 0.97) { ripple(x + 0.25, z - 0.12, 0.5, 0.4, 1.3); ripple(x + 0.25, z + 0.12, 0.5, 0.4, 1.3); }
        if (frac(t * 7) < dt * 7) DR.emit(x, -0.05, { n: 1, size: 0.022, up: 0.5, grav: 1.5, life: 0.4, spread: 0.05 });
        if (t > 3.5) { SIG.st = 3; SIG.t = 0; SIG.x = bx; SIG.z = bz; UWF.s.look(uwF, 0); DL.s.look(uwN, 0); diver.A = 1; diver.show('cx5', true).at(bx, -0.02, bz); fishSplash(bx, bz); sfx('kr_surface', { g: 1.6 }); S.dogBark = true; notice(S, bx, 3, 3); } } }
    if (SIG.st === 3) { const t = SIG.t; SIG.x = lerp(SIG.x, S.px + HULL.dogX + 1.15, ease(dt, 2)); diver.show(t < 0.55 ? 'cx5' : 'cx6', true).at(SIG.x, -0.02 + sin(T * 2.2) * 0.012, bz); if (frac(T * 0.9) < dt * 0.9) ripple(SIG.x, bz, 0.6, 0.3); if (t > 1.6) { SIG.st = 4; SIG.t = 0; } }
    if (SIG.st === 4) { SIG.x = lerp(SIG.x, S.px + HULL.dogX + 1.05, ease(dt, 2)); diver.show(frac(SIG.t * 0.35) < 0.6 ? 'cx6' : 'cm5', true).at(SIG.x, -0.02 + sin(T * 2.2) * 0.012, bz); W.dogIn = { alert: true, lookAt: 1 }; if (SIG.t > 4.2) { SIG.st = 5; SIG.t = 0; } }
    if (SIG.st === 5) {   // Moss leans down over the edge; the bird paddles up to him holding its fish high, they touch noses; it flaps and sprays him; Moss shakes too
      const t = SIG.t; SIG.x = lerp(SIG.x, mossN() + 0.45, ease(dt, 2.5));
      W.dogIn = t < 3.0 ? { sit: false, sniff: true, wag: 1, alert: false } : t < 4.4 ? { sit: false, shake: t > 3.2 && t < 3.3, wag: 0.8 } : { wag: 1, sit: true };
      const rise = t > 1.2 && t < 2.2 ? sin((t - 1.2) / 1.0 * PI) : 0;
      SIG.fo = lerp(SIG.fo || 0, t > 2.0 && t < 3.05 ? 0.6 : 0, ease(dt, 8));   // (it backs off a little to flap: its wings never cover Moss)
      diver.show(t > 2.2 && t < 2.95 ? 'cx5' : 'cx6', true).at(SIG.x - 0.12 * rise + SIG.fo, -0.02 + sin(T * 2.2) * 0.012 + 0.2 * rise, bz); diver.r = -0.12 * rise;
      if (t > 1.6 && !SIG.booped) { SIG.booped = true; duck(0.25, 4); S.dogBark = false; sfx('kr_corm', { g: 1.3 }); }
      if (t > 2.25 && !SIG.shook) { SIG.shook = true; for (let k = 0; k < 4; k++) W.puff(SIG.x - 0.2 * k, 0.2, { n: 6, size: 0.06, grow: 0.4, up: 2.0, spread: 0.5, life: 0.7, alpha: 0.75, grav: -6, z: bz });
        DR.emit(SIG.x - 0.2, 0.45, { n: 22, size: 0.035, up: 1.6, grav: -6, life: 0.9, spread: 0.45, vx: -1.4 }); ripple(SIG.x, bz, 1.1, 0.5); sfx('kr_shake', { g: 1.44 }); }
      if (t > 3.2 && !SIG.mshake) { SIG.mshake = true; S.dogBark = true; DR.emit(mossN() - 0.3, 0.7, { n: 14, size: 0.03, up: 1.4, grav: -6, life: 0.8, spread: 0.5 }); }
      if (t > 4.6) { SIG.st = 6; SIG.t = 0; W.dogIn = null; diver.r = 0; V.sig = 3; } }
    if (SIG.st === 6) {   // home with the fish: it swims back to his raft and hops up; he crouches and takes the fish, holds it up, laughs, gives it a small one
      const t = SIG.t, u = sstep(0, 3.0, t), dk = onRaft(...HANDOFF), home = [FM.x - FRW * 0.5 - 0.45, FZ + 0.4];   // (round 22: it swims up beside his raft's stern end and hops on from there; under the deck spot it seemed to swim through his near logs)
      const hb = z0 => (z0 < -0.35 ? birdA : diver);   // (behind our raft the far layer's bird carries on, so the raft and the riders hide it)
      // (home: along our near side past the bow first, then across open water to his raft, never through our raft)
      if (t < 3.0) { const bowX = S.px + RDX + RW * 0.5 + 1.4, p1 = sstep(0, 1.4, t), p2 = sstep(1.4, 3.0, t), x = p2 > 0 ? lerp(Math.max(bowX, SIG.x), home[0] - 0.2, p2) : lerp(SIG.x, Math.max(bowX, SIG.x), p1), z = lerp(bz, home[1], sstep(0.25, 1, p2)), b = hb(z); diver.A = b === diver ? 1 : 0; birdA.A = b === birdA ? 1 : 0; birdA.r = 0; b.show('cm5', false).at(x, -0.02 + sin(T * 2.2) * 0.012, z); if (frac(t * 1.6) < dt * 1.6) ripple(x - 0.3, z, 0.6, 0.3); SIG.hx = x; SIG.hz = z; }
      else if (t < 3.6) { const v = (t - 3.0) / 0.6; birdA.A = 1; diver.A = 0; birdA.show('cx1', false).at(lerp(SIG.hx, dk[0], v), lerp(0, dk[1], v) + sin(v * PI) * 0.5, lerp(SIG.hz, FZ + 0.04, v)); if (!SIG.hop) { SIG.hop = 1; ripple(SIG.hx, SIG.hz, 0.9, 0.5); sfx('kr_corm', { g: 0.64, rate: 1.1 }); } }
      else { birdA.at(dk[0], dk[1], FZ + 0.04);
        if (!SIG.crouch) { SIG.crouch = 1; G.shot = 'crouch'; fisher.set(3); }
        if (t < 4.75) birdA.show('cm8', false);
        else if (!G.fish && !SIG.toss) { G.fish = 1; birdA.show('cm0', false); }
        if (t > 6.4 && !SIG.up) { SIG.up = 1; duck(0.25, 5); G.shot = 'hold_up'; fisher.set(4); }
        if (t > 6.7 && !SIG.laugh) { SIG.laugh = 1; sfx('kr_laugh', { g: 1.5, rev: 0.3 }); }
        if (t > 9.2 && !SIG.toss) { SIG.toss = 1; G.hu = 0; fisher.alpha(0); for (const id of fisher.ids) FPEOPLE.s.look(id, 0); FPEOPLE.s.look(fsR, 0); G.fish = 2; G.tossT = 0; G.toss0 = G.hand.slice(); fisher.set(5); }
        if (G.fish === 2) { G.tossT += dt; const v = sstep(0, 0.6, G.tossT); FISHF.s.move(fish.i, lerp(G.toss0[0], dk[0] + 0.2, v), lerp(G.toss0[1], dk[1] + 0.55, v) + sin(v * PI) * 0.5, FZ + 0.06); FISHF.s.rot(fish.i, v * 6);
          if (v >= 1) { G.fish = 0; birdA.show('cx10', false); sfx('kr_munch', { g: 1.3, rate: 1.3 }); } }
        if (SIG.toss && G.fish === 0) birdA.show(t > 11.6 ? 'cm0' : t > 10.9 ? 'cm1' : 'cx10', false);
        if (t > 11.8) { SIG.st = 7; SIG.t = 0; V.sig = 0; fisher.set(7); } } }
    if (G.fish === 1 && G.hand) { FISHF.s.move(fish.i, G.hand[0] - 0.05, G.hand[1] + 0.06, FZ + 0.06); FISHF.s.rot(fish.i, 1.05); FISHF.s.look(fish.i, (G.hu || 0) > 0.5 ? 0 : 1); }
    else if (G.fish === 0) FISHF.s.look(fish.i, 0);
    if (SIG.st === 7) { const d = onRaft(...HANDOFF), q = [perch[0], perch[1]], v = sstep(0.3, 0.9, SIG.t);   // (it hops back up onto its perch bar)
      if (birdA.A > 0) { birdA.show(v > 0 && v < 1 ? 'cx1' : v >= 1 ? 'cm0' : 'cx11', v >= 1).at(lerp(d[0], q[0], v), lerp(d[1], q[1], v) + sin(v * PI) * 0.45, FZ + 0.03); } if (!SIG.waved && SIG.t > 0.4) { SIG.waved = S.t; G.shot = 'wave'; fisher.set(6); } }
    if (V.sig && SIG.st < 7 && FM.all > 50) V.sig = 0;   // (never holds the raft past him)
    function fishSplash(x, z) { ripple(x, z, 1.6, 0.8); W.puff(x, 0.05, { n: 14, size: 0.09, grow: 0.7, up: 2.6, spread: 0.55, life: 0.75, alpha: 0.85, grav: -7, z }); DR.emit(x, 0.3, { n: 16, size: 0.035, up: 1.9, grav: -7, life: 0.85, spread: 0.55 }); }

    // ---- river and village life (round 12 enrich)
    if (SIG.st >= 3 && SIG.st <= 5) { S.lookX = SIG.x; S.lookT = 0.4; }   // (the camper watches the bird with its fish)
    if (S.px < 40 || !G.opOff) { G.opOff = S.px >= 40; G.opT = (G.opT || 0) + dt; const x = 15 - G.opT * 0.45, a = 1 - sstep(28, 38, S.px), y = sin(T * 0.8) * 0.015, st = frac(G.opT / 2.4) < 0.5; OPS.s.move(ops.a, x, y - 0.1); OPS.s.look(ops.a, st ? a : 0); OPS.s.move(ops.b, x, y - 0.1); OPS.s.look(ops.b, st ? 0 : a); OPS.s.move(ops.r, x, -0.04); OPS.s.look(ops.r, 0.3 * a); OPS.s.rot(ops.a, sin(T * 0.8) * 0.006); OPS.s.rot(ops.b, sin(T * 0.8) * 0.006); if (a > 0.1 && frac(G.opT / 1.2) < dt / 1.2) ripple(x + 1.9, -5.4, 1.0, 0.3); }
    // the water wheel: one turn in 12 s; water tipping from its tubes at the top into the trough, a splash where its rim dips in
    { const a = -T * PI * 2 / 12; WHL.s.rot(wheel.w, a); WHL.s.rot(wheel.r, -a); wheel.t -= dt;
      if (abs(S.px - WX) < 32 && wheel.t < 0) { wheel.t = 0.65; ripple(WX + WD * 0.12, WHZ + 0.4, 1.5, 0.4); W.puff(WX + WD * 0.25, 0.05, { n: 2, size: 0.08, grow: 0.5, up: 0.9, spread: 0.3, life: 0.6, alpha: 0.45, grav: -5, z: WHZ + 0.3 });
        W.puff(WAX[0] + WD * 0.33, WAX[1] + WD * 0.33, { n: 2, size: 0.05, grow: 0.2, up: 0.1, spread: 0.06, life: 0.7, alpha: 0.5, grav: -6, z: WHZ + 0.1 }); } }
    // the far poler on his raft: the 3D man faces downriver (right); his pole from his far hand down past his near one into the river
    function poler2(x, y, a, dt) {
      for (const id of p2raft) P2R.s.look(id, 0); for (const id of p2pole) P2L.s.look(id, 0); fSp2.set(0, FFR0(), 0, -50, P2.z, 0.01, { alpha: 0 }); fSp2.set(1, FFR0(), 0, -50, P2.z, 0.01, { alpha: 0 });
      const gd = G.gd2; if (!gd || a < 0.01) return;
      P2.ph += dt / 2.8; const rk = sin(T * 0.6 + 1) * 0.006;
      P2R.s.move(p2raft[1], x, -(1 - RWL) * P2.h + y); P2R.s.look(p2raft[1], a); P2R.s.rot(p2raft[1], rk); P2R.s.move(p2raft[0], x, -0.02); P2R.s.look(p2raft[0], 0.4 * a);
      const fx = x - P2.w * 0.12, fy = P2.deck + y - 0.04, h = FF[3] - FF[2], ax = -FF[0] / (FF[1] - FF[0]);
      gd.update({ dt, base: 'pole', ph: P2.ph, yaw: -0.42 }); gd.setWorld(fx, fy, P2.z, 1);
      fSp2.set(1, gd.frame, fx, fy + FF[2], P2.z, h, { ax, ay: 0, mode: 3, bright: S.charBright || 1, alpha: a, fog: 0.06 });
      fSp2.set(0, gd.frame, fx, -fy - FF[2] - 0.02, P2.z, -h * 0.9, { ax, ay: 0, mode: 2, bright: 0.6, alpha: 0.32 * a });
      const W2 = (g) => [fx + g[0], fy + g[1]], gl = W2(gd.gL), gr = W2(gd.gR), foot = W2([0.627, -1.7]);
      const ds = [foot[0] - gl[0], foot[1] - gl[1]], dp = [gr[0] - gl[0], gr[1] - gl[1]], ls = Math.hypot(...ds) || 1, lp = Math.hypot(...dp) || 1, w = gd.poleW;
      let pD = [lerp(ds[0] / ls, dp[0] / lp, w), lerp(ds[1] / ls, dp[1] / lp, w)]; if (pD[1] > -0.2) pD[1] = -0.2; const k = Math.hypot(...pD) || 1; pD = [pD[0] / k, pD[1] / k];
      const top = [gl[0] - pD[0] * 0.55, gl[1] - pD[1] * 0.55], L = clamp((top[1] - 0.02) / -pD[1], 1.0, 4.2), r = Math.atan2(pD[1], pD[0]);
      P2L.s.move(p2pole[1], top[0], top[1], P2.z - 0.1); P2L.s.size(p2pole[1], L, 0.055); P2L.s.rot(p2pole[1], r); P2L.s.look(p2pole[1], a);
      P2L.s.move(p2pole[0], top[0], -top[1], P2.z - 0.1); P2L.s.size(p2pole[0], L, -0.055); P2L.s.rot(p2pole[0], -r); P2L.s.look(p2pole[0], 0.3 * a);
      if (frac(P2.ph) < dt / 2.8) ripple(top[0] + pD[0] * L, P2.z + 0.1, 0.8, 0.3);
    }
    // the far raft and the sampan (they move slower than we do, so we overtake them)
    for (let q = 0; q < traf.length; q++) { const tr = traf[q], x = q === 0 ? 75 + (S.px - 75) * 1.35 : tr.x0 - (S.px - 60) * 0.12 + 6, y = sin(T * 0.9 + q) * 0.012, a = 1 - sstep(70, 90, abs(x - S.px)), st = frac(T / 2.6 + q * 0.3) < 0.5;
      if (q === 0) { TRF.s.look(tr.a, 0); TRF.s.look(tr.b, 0); TRF.s.look(tr.r, 0); poler2(x, y, 1 - sstep(12, 16, abs(x - S.px)), dt); continue; }
      TRF.s.move(tr.a, x, y, tr.z); TRF.s.look(tr.a, a * (tr.b < 0 || st ? 1 : 0)); if (tr.b >= 0) { TRF.s.move(tr.b, x, y, tr.z); TRF.s.look(tr.b, a * (st ? 0 : 1)); }
      TRF.s.move(tr.r, x, -0.02, tr.z); TRF.s.look(tr.r, 0.35 * a); tr.k -= dt; if (tr.k < 0 && a > 0.5) { tr.k = 1.4; ripple(x + (q ? 1.2 : -1.6), tr.z + 0.3, 1.0, 0.22); } }
    // egrets crossing between the peaks twice on the way; a kite circling above
    { const fl = S.px < 70 ? (S.px - 16) / 26 : (S.px - 104) / 26, on = fl > 0 && fl < 1 && V.boat;
      for (const e of egs) { const x = S.px + 16 - fl * 34 + e.dx, y = 6.2 + e.dy + sin(T * 0.7 + e.ph) * 0.15, up = frac(T * 1.6 + e.ph * 0.2) < 0.5; SKY.s.frame(e.i, F(up ? 'an9' : 'an10'), true); SKY.s.move(e.i, x, y, -46); SKY.s.look(e.i, on ? sstep(0, 0.12, fl) * (1 - sstep(0.88, 1, fl)) : 0); }
      const ka = T * 0.22, kx = S.px + 8 + cos(ka) * 6, ky = 8.0 + sin(ka) * 1.0; SKY.s.frame(kite.i, F(frac(T * 0.4) < 0.5 ? 'lb10' : 'lb11'), -sin(ka) < 0); SKY.s.move(kite.i, kx, ky, -46); SKY.s.rot(kite.i, 0.12 * cos(ka)); SKY.s.look(kite.i, V.boat && S.px < 185 ? 0.9 : 0); }
    // dragonflies by the raft
    for (const d of dfs) { const on = V.boat && S.px < 186 && !V.sig; if (c && c.poleHit) d.flee = 1.2; d.flee = Math.max(0, d.flee - dt);
      const tx = S.px + d.ox + sin(T * 0.7 + d.ph) * 0.8 + d.flee * 4, ty = 0.55 + sin(T * 1.3 + d.ph) * 0.15 + d.flee * 1.2; d.x = lerp(d.x || tx, tx, ease(dt, d.flee ? 6 : 2.5)); d.y = lerp(d.y, ty, ease(dt, 3));
      DFL.s.move(d.i, d.x, d.y + (frac(T * 3 + d.ph) < 0.15 ? 0.02 : 0), 0.9); DFL.s.size(d.i, 0.14 * (0.92 + 0.08 * sin(T * 40 + d.ph)), 0.11); DFL.s.look(d.i, on ? 0.95 : 0); }
    // the back water behind the village: ducks paddling, the sampan rocking, floating lanterns lit as the dusk comes; the lantern rafts going home
    if (S.px > 196) {
      for (const d of bwDucks) { d.x += d.v * dt; if (d.x > 252) d.x = 226; d.b.at(d.x, -0.02 + sin(T * 1.4 + d.ph) * 0.01, d.z); if (frac(T * 0.6 + d.ph) < dt * 0.6) ripple(d.x - 0.2, d.z, 0.5, 0.2); }
      const rk = sin(T * 0.7) * 0.012; BW.s.rot(samp.i, rk); rinser.at(samp.x + 1.1, 0.22 + sin(T * 0.7) * 0.01); rinser.r = rk;
      for (const f of floats) { const y = -0.03 + sin(T * 1.1 + f.ph) * 0.012, a = sstep(0.25, 0.6, dusk); BWG.s.move(f.i, f.x + sin(T * 0.2 + f.ph) * 0.2, y, f.z); BWG.s.look(f.i, a); BWG.s.move(f.g, f.x + sin(T * 0.2 + f.ph) * 0.2, y + 0.18, f.z); BWG.s.look(f.g, 0.55 * a); BWG.s.move(f.s, f.x + sin(T * 0.2 + f.ph) * 0.2, -0.35, f.z); BWG.s.look(f.s, 0.4 * a); }
      for (const r of lrafts) { r.x += r.v * dt; const a = 0, y = sin(T * 0.8 + r.x) * 0.01; LRF.s.move(r.i, r.x, y - 0.04); LRF.s.look(r.i, a); LRF.s.move(r.r, r.x, -0.02); LRF.s.look(r.r, 0.3 * a);
        LRG.s.move(r.g, r.x - 0.1, y + 1.35); LRG.s.look(r.g, 0.7 * a); LRG.s.move(r.s, r.x - 0.1, -1.0); LRG.s.look(r.s, 0.45 * a); }
      // egrets flying home to roost in the banyan as the lanterns come on
      if (dusk > 0.45 && S.px > 236) { for (const e of egH) { const u = frac((T * 0.05) + e.ph * 0.13), x = 286 - u * 30 + e.dx, y = 11.5 - u * 3.0 + e.dy + sin(T * 0.8 + e.ph) * 0.2, up = frac(T * 1.5 + e.ph) < 0.5; SKY.s.frame(e.i, F(up ? 'an9' : 'an10'), true); SKY.s.size(e.i, 0.6 * F(up ? 'an9' : 'an10').aspect, 0.6); SKY.s.move(e.i, x, y, -40); SKY.s.look(e.i, 0.85 * sstep(0, 0.1, u) * (1 - sstep(0.85, 1, u))); } }
      // his pipe smoke
      if (abs(S.px - BHX) < 22 && frac(T / 1.7) < dt / 1.7) { const sh = Hm(W, 'lc10') * 1.3; W.puff(smoker.x + sh * 0.5, smoker.y + sh * 0.72, { n: 1, size: 0.05, grow: 1.6, up: 0.3, spread: 0.03, life: 2.2, alpha: 0.3, grav: 0.02, z: -5.5 }); }
      // cooking smoke from two roofs
      G.smk = (G.smk || 0) - dt; if (G.smk < 0) { G.smk = 0.5; for (const [x, y] of [[211.6, pathY(211) + 5.5], [222.0, pathY(222.5) + 6.2]]) if (abs(S.px - x) < 26) W.puff(x, y, { n: 1, size: 0.35, grow: 2.4, up: 0.42, spread: 0.12, life: 4.5, alpha: 0.13, grav: 0.02, z: -5.7 }); }
      for (const f of flies) { const a = sstep(244, 250, S.px) * sstep(0.5, 0.8, dusk) * (0.5 + 0.5 * sin(T * 2.3 + f.ph)); BWG.s.move(f.i, f.x + sin(T * 0.4 + f.ph) * 0.6, f.y + sin(T * 0.7 + f.ph * 1.3) * 0.25, f.z); BWG.s.look(f.i, 0.8 * a); }
      // steam from the grandmother's tea
      if (H.rice && H.rice.t > 3.5 && H.rice.t < 9 && frac(T * 2) < dt * 2) W.puff(GX - 0.45, pathY(GX) + 0.72, { n: 1, size: 0.06, grow: 1.2, up: 0.35, spread: 0.04, life: 1.6, alpha: 0.25, grav: 0.02, z: -1.5 });
      // the banyan's ribbons and its little lantern swing; the old man under it plays his fiddle
      for (const b of byr) BYL.s.rot(b.i, sin(T * 1.2 + b.ph) * 0.07); BYL.s.look(byr.g, 0.5 * dusk);
      fiddler.set(frac(T / 2.3) < 0.5 ? 0 : 1);
      if (H.ashore && !H.boyT) H.boyT = 0.01; if (H.boyT) { H.boyT += dt; boy.set(H.boyT < 2.5 ? 2 : 0); } }
    if (V.boat) boy.set(S.px > LANDX - 14 ? 1 : 0);
    // the landing: the washer's paddle comes down on the cloth; the children splash each other
    if (S.px > 160 && S.px < 232) { const wb = frac(T / 1.1); washer.set(wb < 0.55 ? 0 : 1); if (wb >= 0.55 && wb - dt / 1.1 < 0.55) { W.puff(JET + 3.0, pathY(JET + 3.0) + 0.08, { n: 3, size: 0.04, grow: 0.3, up: 0.8, spread: 0.25, life: 0.5, alpha: 0.6, grav: -5, z: -2.7 }); }
      const kb = frac(T / 1.5); kids.set(kb < 0.5 ? 0 : 1); if (kb >= 0.5 && kb - dt / 1.5 < 0.5) { W.puff(JET - 9.0, 0.35, { n: 6, size: 0.05, grow: 0.3, up: 1.4, spread: 0.4, life: 0.6, alpha: 0.7, grav: -6, z: -6.1 }); ripple(JET - 9.0, -6.0, 1.1, 0.35); } }
    // the hens peck, look up, take a step
    if (S.px > 205 && S.px < 250) for (const h of peck) { h.t += dt; const ph = frac(h.t / 2.6); h.f.set(ph < 0.62 ? 1 : 0); if (ph > 0.9) { h.x += (h.fl ? 0.12 : -0.12) * dt * 3; if (abs(h.x - h.x0) > 0.6) h.fl = !h.fl; } h.f.at(h.x, pathY(h.x)); }

    // ---- the landing: glide in, lay the pole along the deck, a moment's dip, and they step off onto the planks
    if (H.land && V.boat) { const L = H.land; L.t += dt; S.busy = Math.max(S.busy, 0.3); S.vel = lerp(S.vel, 0, ease(dt, 3));
      camPole.poleAim = [1.6, CDECK + 0.3]; camPole.poleAimW = sstep(0, 1, L.t);
      if (L.t > 0.6 && !L.bump) { L.bump = 1; sfx('kr_bump', { g: 0.7 }); }
      if (L.t > 1.7 && S.fadeTo !== 1) { S.fadeTo = 1; S.fadeRate = 18; W.gfx.post.uFadeC.value.set(0.1, 0.12, 0.1); }
      if (L.t > 1.7 && S.fade > 0.985) {
        toFoot(W); V.boat = false; V.moored = true; W.camIn = null; camPole.poleAim = null; S.px = H.jumpX || LANDX; H.jumpX = 0; S.vel = 0; S.busy = 0; S.py = karstGround(S.px); S.dog.x = S.px > LANDX + 1 ? S.px + 1.2 : LANDX + HULL.dogX; S.dog.y = karstGround(S.dog.x); S.dog.z = 0.1;
        MR.s.look(mrB, 1); MR.s.look(mrR, 0.5); MP.s.look(mrPole, 1); S.fadeTo = 0; S.fadeRate = 4; H.land = null; H.ashore = true; S.fadeRate = 7; } }
    if (!V.boat) { V.bob = sin(T * 0.9) * 0.01; MR.s.move(mrB, LANDX + RDX, -0.02 + V.bob); MR.s.move(mrR, LANDX + RDX, 0.017); MP.s.move(mrPole, LANDX - 1.4, DECK + 0.05 + V.bob); }
    // (a test jump past the landing goes ashore at once)
    // (the raft's bar holds S.px at the landing, but __g.go puts the camera 2.3 m past the target: that tells a jump from play)
    if (V.boat && !H.land && (S.px > LANDX + 0.5 || S.camX > LANDX + 7)) { H.jumpX = Math.max(LANDX, S.px, S.camX - 2.3); H.land = { t: 2 }; S.fade = 1; }

    // ---- 3. the ducks: the girl's ducks are out on the path; Moss rounds them up into their pen (on his own if nobody asks)
    if (!V.boat) {
      if (!H.ducks && S.px > 210.5) { H.ducks = 1; H.dt = 0; girl.set(0); sfx('kr_ducks', { g: 0.96 }); }
      if (H.ducks === 1) { H.dt += dt; if (H.dt > 9 || S.px > 219.5) { H.ducks = 2; H.dt = 0; } }
      if (H.ducks === 2) { H.dt += dt; if (H.dt < 0.1) { S.dogBark = true; duck(0.4, 5); sfx('kr_ducks', { g: 1.12, rate: 1.1 }); girl.set(1); } H.dogT = 220.3 - sstep(0.4, 3.6, H.dt) * 3.4 + sin(H.dt * 3) * 0.4; if (H.dt > 4.2) { H.ducks = 3; H.dt = 0; girl.set(2); sfx('kr_kid', { g: 0.7 }); } }
      if (H.ducks === 3) { H.dt += dt; H.dogT = 217.2; if (H.dt > 2.6) { girl.set(3); } if (H.dt > 3.2) { H.ducks = 4; H.dogT = undefined; } }
      for (let i = 0; i < dk.length; i++) { const d = dk[i]; const herding = H.ducks >= 2;
        let tx = d.x, tz = d.z;
        if (!H.ducks || H.ducks === 1) { tx = 217.4 + i * 0.75 + sin(T * 0.3 + d.ph) * 0.3; tz = 0.35; }
        else if (herding) { const del = sstep(0.3 + i * 0.25, 2.8 + i * 0.25, H.ducks === 2 ? H.dt : 9); tx = lerp(217.4 + i * 0.75, d.home[0], del); tz = lerp(0.35, d.home[1], del); }
        const vx = (tx - d.x) * 2.2, walking = abs(vx) > 0.08; d.x += vx * dt; d.z = lerp(d.z, tz, ease(dt, 2));
        const wk = walking ? frac(T * 4 + d.ph) < 0.5 : false, n = H.ducks === 2 && walking && i % 2 ? 'an3' : walking ? (wk ? 'an1' : 'an2') : (frac(T * 0.2 + d.ph) < 0.8 ? 'an0' : 'an7');
        // (inside the pen they stand on its floor as the painting shows it, up behind the front wall)
        const inP = sstep(-1.45, -1.85, d.z), y = pathY(d.x) + inP * 0.15 + (walking ? abs(sin(T * 8 + d.ph)) * 0.02 : 0);
        d.b.show(n, vx < 0, Hm(W, n) * 0.95).at(d.x, y, d.z).alpha(1); DK.s.move(d.sh, d.x, y + 0.01, d.z - 0.01); DK.s.look(d.sh, 0.3 * (1 - inP * 0.5)); }
      girl.at(lerp(221.0, 216.6, H.ducks >= 2 ? sstep(0, 3.2, H.ducks === 2 ? H.dt : 9) : 0), 0); girl.y = pathY(girl.x); girl.dirty = true;
      // (she faces the way she walks: going back to the pen she turns round, instead of sliding backwards)
      // (each painting faces its own way: the run looks left, the crouch right, the duck and the wave at us; a painting is mirrored only
      // when it would face away from where she is going)
      { const mv = girl.x - (girl.px === undefined ? girl.x : girl.px), d = mv < -0.002 ? -1 : mv > 0.002 ? 1 : girl.dir || -1; girl.px = girl.x;
        if (d !== girl.dir) { girl.dir = d; [['pa4', -1], ['pa5', 1], ['pa6', 0], ['pa7', 0]].forEach(([n, f], k) => VP.s.frame(girl.ids[k], F(n), f !== 0 && f !== d)); } }
      // ---- 4. the rice ball: she holds it out, Moss sits up very straight, she gives it to him; she laughs, pours the camper tea
      if (H.rice) { const r = H.rice; r.t += dt; S.lookX = GX; S.lookT = 0.4;
        const hand = [GX - 0.55, pathY(GX) + 0.62];
        if (r.t < 2.6) { RB.s.move(rice.i, hand[0], hand[1], 0.3); RB.s.look(rice.i, r.t > 0.2 ? 1 : 0); }
        else if (r.t < 3.2) { const u = (r.t - 2.6) / 0.6, d = S.dog; RB.s.move(rice.i, lerp(hand[0], d.x + 0.42 * d.facing, u), lerp(hand[1], d.y + 0.48, u) + sin(u * PI) * 0.15, 0.4); }
        else if (!r.ate) { r.ate = 1; RB.s.look(rice.i, 0); sfx('kr_munch', { g: 1.28 }); granny.set(3); sfx('kr_granny', { g: 0.75 }); }
        if (r.t > 4.4 && granny.cur === 3) granny.set(2);
        if (r.t > 7) { granny.set(0); } }
      else if (!H.riceSkip && S.px > 241) { H.riceSkip = true; granny.set(3); }
      // his raft going home below us: drifts upriver past the camper, he waves as he passes
      { const x = 269 - (S.px - 245) * 0.6, a = sstep(245, 248.5, S.px), y = sin(T * 0.8) * 0.012, wave = abs(x - S.px) < 4.5 && frac(T / 2.4) < 0.7;
        ER3.s.move(er.i, x, -ERH * 0.1 + y); ER3.s.look(er.i, a); ER3.s.move(er.r, x, -0.02); ER3.s.look(er.r, 0.4 * a); ER3.s.rot(er.i, sin(T * 0.6) * 0.008); ER3.s.move(er.p, x - ERW * 0.42, ERD - ERH * 0.1 + y - 0.05); ER3.s.rot(er.p, PI / 2 + 0.06); ER3.s.look(er.p, a);
        const mx = x - ERW * 0.14, dy = ERD - ERH * 0.1 + y; ER2.s.move(erM[0], mx, dy); ER2.s.look(erM[0], wave ? 0 : a); ER2.s.move(erM[1], mx, dy); ER2.s.look(erM[1], wave ? a : 0);
        ER2.s.move(erB, x + ERW * 0.3, dy - 0.02); ER2.s.look(erB, a);
        const lx = x - ERW * 0.42, fl = 0.9 + 0.1 * sin(T * 6.1) * sin(T * 2.3); ER4.s.move(erL, lx - 0.03, dy + 1.46); ER4.s.look(erL, a); ER4.s.move(erG, lx, dy + 1.12); ER4.s.look(erG, 0.6 * a * fl); ER4.s.move(erS, lx, -0.9); ER4.s.look(erS, 0.5 * a * fl);
        if (a > 0.3 && frac(T * 0.7) < dt * 0.7) ripple(x + ERW * 0.45, ERZ, 1.2, 0.3);
        if (a > 0.3 && frac(T / 0.9) < dt / 0.9) W.puff(x + ERW * 0.38, dy + 0.35, { n: 1, size: 0.05, grow: 1.8, up: 0.35, spread: 0.03, life: 2.4, alpha: 0.28, grav: 0.02, z: ERZ - 0.05 }); }
      for (const l of ltn) { const x = l.x0 - (S.px - 245) * 0.35 + sin(T * 0.3 + l.ph) * 0.2, a = sstep(246, 249, S.px), y = sin(T * 1.1 + l.ph) * 0.01; LTN.s.move(l.i, x, y - 0.03); LTN.s.look(l.i, a); LTN.s.move(l.g, x, y + 0.16); LTN.s.look(l.g, 0.35 * a); LTN.s.move(l.r, x, -0.2); LTN.s.look(l.r, 0.25 * a); }
      // the far lantern on the dark river
      { const fx = 266.8 - (S.px - 246) * 0.2, a = 0, fy = 0.04 + sin(T * 0.8) * 0.01; for (const id of farR) FARR.s.move(id, fx, id === farR[0] ? -0.02 : fy - 0.06); FARR.s.look(farR[0], 0.35 * a); FARR.s.look(farR[1], a);
        const lx = fx - 1.9, fl = 0.9 + 0.1 * sin(T * 6.1) * sin(T * 2.3); FAR.s.move(farL, lx, fy + 1.12); FAR.s.look(farL, a); FAR.s.move(farG, lx, fy + 0.85); FAR.s.look(farG, 0.9 * a * fl); FAR.s.move(farS, lx + sin(T * 1.4) * 0.03, -1.15); FAR.s.look(farS, 0.6 * a * fl); }
    }
    // the girl's pen gate: the ducks home, she waves
  });
}

// ------------------------------------------------------------------ the chapter
export const karstDef = {
  id: 'karst', cardInk: 'white', num: 'XIX', title: 'The Karst River', sub: 'a bamboo raft, between the peaks', len: LEN, start: 4, min: 3, end: END, endKind: 'walk',
  get boat() { return V.boat; }, boatLead: 1.6, boatDrive, boatY, boatPitch: () => V.pitch,
  boatHint: (touch) => (touch ? 'hold right to pole the raft' : 'hold  →  or  D  to pole the raft'),
  audio: Math.max(0, audio.biomeNames.indexOf('Karst River')), surface: 'rock', seed: 207,
  look: { sunZ: -0.6, key: 0.22, rim: 0.7, rays: 0.35, dof: 0, cir: 0, con: 1.05, vig: 0.32, lightK: 1, cook: 0.25, cookS: 0.05, cookV: [0.008, 0.002], cookC: [0.1, 0.1, 0.05] },
  shoreV: 0.37, fade: '#1e2a2a', fadeIn: '#e8e0c0', windAmt: 0.25,
  ground: karstGround, waterAt: () => 0.5, cam: karstCam,
  backPan: (cx) => clamp((cx + 20) / (LEN + 40), 0, 1),
  P: { light: '#ffe2b0', shade: '#1e3238', dir: 1,
    pine: ['#1e3a32', '#2e5a44', '#5a8a58', '#a8c078'], leaf: ['#24402c', '#3f6e38', '#7aa84c', '#c6d878'], trunk: ['#3a2c22', '#8a6a48'],
    rock: ['#5a605a', '#8e948a', '#d0d0c0'], grass: ['#3f6a38', '#6a9a48', '#b8d070'], moss: '#7aa04a', snow: ['#9fb8d8', '#d8e6f2', '#ffffff'], cloud: ['#fff0d0', '#b8b8c8'] },
  // late afternoon gold on the river, into an amber dusk at the fisherman, blue dusk with the lanterns in the village
  keys: [
    { at: 0, top: '#7aa8c8', mid: '#cfdcd0', bot: '#f2e2c0', sun: [0.62, 0.62], discC: '#fff6dc', sunR: 0.0001, glow: 0, sat: 1.04, tint: [1.0, 1.0, 0.97], sunC: '#ffe0a8', fog: '#d8dcc8', amb: [0.96, 0.99, 0.96], bloom: 1.0, wind: 0.5, backMix: 0, rays: 0.35, rim: 0.65, key: 0.22 },
    { at: 0.36, top: '#7aa8c8', mid: '#d8d8c0', bot: '#f6dcae', sun: [0.62, 0.62], discC: '#fff6dc', sunR: 0.0001, glow: 0, sat: 1.06, tint: [1.03, 0.99, 0.94], sunC: '#ffcc88', fog: '#e2d2b0', amb: [1.02, 0.97, 0.9], bloom: 1.05, wind: 0.45, backMix: 0.05, rays: 0.45, rim: 0.8, key: 0.22 },
    { at: 0.45, top: '#6a88b0', mid: '#e0b898', bot: '#f2b47c', sun: [0.6, 0.58], discC: '#fff0d8', sunR: 0.0001, glow: 0, sat: 1.07, tint: [1.04, 0.97, 0.94], sunC: '#ffb070', fog: '#d8a888', amb: [0.96, 0.88, 0.86], bloom: 1.12, wind: 0.4, backMix: 0.6, rays: 0.35, rim: 0.8, key: 0.18 },
    { at: 0.55, top: '#3e4c78', mid: '#b08a96', bot: '#e89a78', sun: [0.6, 0.58], discC: '#fff0d8', sunR: 0.0001, glow: 0, sat: 1.06, tint: [1.0, 0.95, 1.0], sunC: '#f08a78', fog: '#8a7890', amb: [0.8, 0.76, 0.9], bloom: 1.2, wind: 0.35, backMix: 1, rays: 0.2, rim: 0.6, key: 0.14 },
    { at: 1, top: '#2a3462', mid: '#7a6a8a', bot: '#c88470', sun: [0.6, 0.58], discC: '#fff0d8', sunR: 0.0001, glow: 0, sat: 1.05, tint: [0.98, 0.96, 1.03], sunC: '#d88a8a', fog: '#5e5a7e', amb: [0.68, 0.68, 0.88], bloom: 1.25, wind: 0.3, backMix: 1, rays: 0.12, rim: 0.5, key: 0.12 },
  ],
  story: [
    { x: 5, text: 'Grandpa’s map has this river drawn in green ink, with the mountains standing along it like old friends.', dur: 9 },
    { x: 84, text: 'He said the water here is so still you can see the sky twice. He was right.', dur: 8 },
    { x: 126, text: 'Grandpa once met a fisherman here who fished with birds. I always thought it was one of his stories.', dur: 9 },
    { x: 229, text: 'Grandpa says always say yes to tea. It is how you learn a place.', dur: 8 },
    { x: 250, text: 'By dusk the river turns to ink, like the green on his map, and one little lantern is going home on it.', dur: 9 },
  ],
  build: karstBuild,
};
