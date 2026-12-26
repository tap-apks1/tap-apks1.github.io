;(function(){try{if(typeof window==='undefined')return;window.__nexoraSrc=window.__nexoraSrc||{q:[],reg:function(c,g,s,n){this.q.push(['reg',c,g,s,n]);},regObj:function(g,n){this.q.push(['obj',g,n]);},block:function(){return false;}};window.__nexoraSrcBlock=function(c){try{return !!(window.__nexoraSrc&&window.__nexoraSrc.block&&window.__nexoraSrc.block(c));}catch(e){return false;}};window.__nexoraSpeedMul=window.__nexoraSpeedMul||function(v){try{if(window.__nexoraSrcBlock('speed')&&typeof v==='number'&&isFinite(v)&&v>0&&v<1000){window.__nexoraSpeedMulAt=Date.now();return v*((window.__NEXORA_MOD_CONFIG__||{}).speedMultiplier||1.5);}}catch(e){}return v;};}catch(e){}})();
// Chapter: Up the Mountain and Off It (rio). A little red rack train climbs steeply through the morning rainforest (the camper IN the
// carriage at an open window, Moss on the seat beside him with his head out), parrots, toucans and marmosets in the trees, a stone
// viaduct, mist; a scarlet macaw lands on the camper's arm at the window. At the top, a terrace at the feet of the giant statue with
// its arms open over the bay (whole statue framed from its plinth to its head as the camper comes up), tourists, a samba busker, a
// snack kiosk where a marmoset steals a cheese roll and Moss gets it back, an old man's panama hat that blows off. Then a jungle path to
// a wooden launch ramp: the instructor clips Moss onto the camper's pack (a little harness) and gives a thumbs-up, the camper runs down
// the ramp and lifts off under a bright blue hang glider: hands on the control bar, lying in the harness, Moss sitting on his back with
// his ears flapping, over the canopy toward the great granite dome and the beach at sunset, macaws flying alongside (the signature),
// the city lights coming on; a landing on the beach and a walk along the sand.
// Art: art/rio (artgen/jobs_rio*.json via mk_jobs_rio.py, artgen/cut_rio.py). Everything visible is painted; shaders add light, mist, wind.
// Shared hooks used: W.drive, W.bar, W.camIn {sit, bench, speed, glide}, W.dogIn {harness, wind}, W.dogCtl, def.cam, def.backPan.
// Shared additions for this chapter (gated, chars3d.js): Camper3D s.glide (glidePose: run with the hands on the uprights, then lie in
// the harness with the hands on the base bar), strapRings (the harness straps on the camper and on Moss: s.glide.harness, s.harness).
import * as PT from './paint.js';
import { THREE, U, Sprites } from './gfx.js';
import { audio } from './audio.js';
import { bits } from './kit.js';
import { touch, notice, Pool } from './life.js';
const sin = Math.sin, cos = Math.cos, abs = Math.abs, exp = Math.exp, PI = Math.PI;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), lerp = (a, b, t) => a + (b - a) * t;
const sm = (t) => t * t * (3 - 2 * t), sstep = (a, b, x) => sm(clamp((x - a) / (b - a), 0, 1)), ease = (dt, r) => 1 - exp(-dt * r);
const v3 = PT.v3;

// ------------------------------------------------------------------ the layout (metres)
const LEN = 476, START = 3, END = 466;
// a smooth curve through points (Hermite, like the cable chapter's)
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
// the rack railway's rail line: the valley station, the steep climb (a viaduct over a gorge), the top station
const RAIL = curve([[-80, -0.9], [17, -0.9], [24, -0.6], [32, 1.4], [50, 6.6], [66, 11.4], [84, 16.6], [102, 22.0], [112, 24.4], [118, 25.1], [123, 25.2], [200, 25.2]]);
const railSlope = (x) => (RAIL(x + 0.05) - RAIL(x - 0.05)) / 0.1;
// the carriage painting (art/rio/train.png): measured on it, fractions of its width / height from its top left
const CARL = 11;                       // its length in metres
const TR = { bog: [0.26, 0.724], door: 0.855, floor: 0.618, sill: 0.455, top: 0.28, win: [0.235, 0.362, 0.489, 0.615, 0.742, 0.855] };
let CARH = CARL * 0.45;                // its height (set from the painting's aspect at build)
const DOORF = 0.9;                     // the door's floor above the rail (where the platforms are)
const CAR0 = 14, CAR1 = 120.5;         // the carriage's middle while it waits below, where it stops on top
const SEATU = 0.482, MOSSU = 0.612;    // the camper's window and Moss's, along the carriage
const SEATDX = (SEATU - 0.5) * CARL, MOSSDX = (MOSSU - 0.5) * CARL, DOORDX = (TR.door - 0.5) * CARL;
const SEAT0 = CAR0 + SEATDX, SEAT1 = CAR1 + SEATDX;
const DOORV = 0.818, DOOR = [0.804, 0.896, 0.22, 0.818];                   // the door's sill (the body's bottom edge) on the painting
const floorV = (u) => lerp(TR.floor, DOORV, sstep(TR.door - 0.13, TR.door - 0.03, u));   // inside: the floor steps up to the door
const TOPY = RAIL(CAR1) + DOORF;       // the top station's platform
// the walk on top: up a ramped path to the terrace, the terrace, the jungle path, the launch ramp
const TERY = TOPY + 2.8, TER0 = 132, TER1 = 186;
const STATX = 154;                     // the middle of the terrace's view (the statue itself stands far off on its own summit: SUM)
const KIOSKX = 161, BUSKX = 149.5, HATX = 177.5;
const BENCHX = 5.95, BENCHY = 0.43;    // the valley platform's bench (painted on the station): where the cat sits
// the launch ramp (art/rio/rp0.png, measured: its deck starts 0.28 across the painting, 0.34 down, and rises to its free end 0.97 across,
// 0.01 down; a little platform with a rail before it): drawn RPW wide, its deck from RAMP0 (RAMPY0) up to its lip at RAMP1 (RAMPY1)
const RPW = 14, RPH = RPW * 639 / 2000, RAMP0 = 199, RAMP1 = RAMP0 + 0.69 * RPW, GX0 = RAMP0 + 0.55;
const RAMPY0 = TERY - 1.2, RAMPY1 = RAMPY0 + 0.33 * RPH;
function walkY(x) {
  if (x < 124) return TOPY;
  // (owner r15b: from the platform a flight of stone steps climbs to the terrace: the walk rises with the steps)
  if (x < TER0) return lerp(TOPY, TERY, sstep(125.0, 130.4, x));
  if (x < TER1) return TERY;
  if (x < RAMP0) return lerp(TERY, RAMPY0, sstep(TER1 + 1, RAMP0 - 0.23 * RPW, x)) + 0.12 * sin(x * 0.7) * sstep(TER1, TER1 + 3, x) * (1 - sstep(RAMP0 - 6, RAMP0 - 0.23 * RPW, x));
  return lerp(RAMPY0, RAMPY1, clamp((x - RAMP0) / (RAMP1 - RAMP0), 0, 1));
}
// the flight: from the ramp's lip, a slow glide down to the beach
const LIFT = RAMP1, LANDX = 437, STOPX = 442.5;
// the gorge under the viaduct on the climb: how far down (0..1) the ground has dropped at x
const VIA = [52, 80], GDIP = (x) => sstep(VIA[0] - 1, VIA[0] + 6, x) * (1 - sstep(VIA[1] - 6, VIA[1] + 1, x));
const GLIDE = curve([[LIFT, RAMPY1], [216, RAMPY1 + 0.5], [240, RAMPY1 - 1.0], [290, RAMPY1 - 6.5], [340, RAMPY1 - 13.5], [385, 10.2], [412, 4.6], [428, 1.6], [LANDX, 0.0], [520, 0.0]]);
// the ground under the flight (where the canopy's crowns stand)
const LOWT = curve([[RAMP1 - 2, RAMPY1 - 1.0], [RAMP1 + 4, RAMPY1 - 6.5], [225, 14.5], [270, 10.0], [320, 5.4], [360, 2.6], [392, 0.8], [408, 0.2], [520, 0.0]]);
export function rioGround(x) {
  if (x <= SEAT0) return 0;
  if (x < SEAT1) return RAIL(x - SEATDX) + DOORF;
  if (x <= LIFT) return walkY(x);
  return x >= LANDX ? 0 : Math.max(0, GLIDE(x));
}

// state the def's hooks read (one chapter at a time)
const ST = { W: null, S: null, ph: 0, est: 0, push: 0, sig: 0, wide: 0, macaw: 0, close: 0 };
function rioCam(x) {
  const asp = ST.W && ST.W.gfx ? ST.W.gfx.cam.aspect : 1.7, tall = asp < 1;
  if (ST.ph >= 1 && ST.ph <= 4) {   // in the carriage
    if (ST.macaw > 0.01) return { zoom: lerp(1.02, tall ? 0.62 : 0.6, ST.macaw), lift: lerp(0.5, -0.1, ST.macaw), dx: lerp(0, -0.9, ST.macaw) };
    return { zoom: x < SEAT0 + 6 ? 1.12 : 1.02, lift: 0.5 };
  }
  if (ST.ph >= 7 && ST.ph <= 9) {   // flying
    if (ST.ph === 7) return { zoom: 1.25, lift: -0.2 };
    // framed on the glider itself (the sail's middle is ~0.9 m behind the camper), not on the walk's lead: whole on every screen. at: how
    // far the frame looks past the glider (a share of the half-width; 0 on a phone: there the 5.8 m sail needs the whole width)
    const S = ST.S, hw = (z) => 20 * z * Math.tan(PI / 12) * asp, nz = Math.max(1, 4.5 / hw(1));
    // (the camera eases after its target at 1.5/s, so at flying speed it trails by speed / 1.5: that much more ahead keeps the glider where it is meant to be)
    const lag = S ? Math.max(0, S.vel || 0) / 1.5 : 0;
    // (owner r15: the glider now flies nose first, so the sail's middle is ~0.9 m behind the camper)
    const fr = (zoom, at, lift, c = -0.9) => { const zf = zoom * nz, m = 0.45 * hw(zf), lead = S ? clamp(S.lead || 0, -m, m) : 0; return [zoom, lift, c + at * hw(zf) - lead + lag]; };
    const base = x > 418 ? fr(lerp(tall ? 1.07 : 1.36, 1.0, sstep(418, 436, x)), tall ? 0 : 0.15, lerp(-1.1, 0.4, sstep(418, 436, x))) : fr(tall ? 1.07 : 1.36, tall ? 0 : 0.2, -1.1);
    // (on a phone the signature frames the pair, not the whole sail: the camper and Moss in the harness read in two seconds, the sail tips go)
    // (owner r15f: the flight camera stands ~30 % further out: the glider no longer fills the frame)
    const sig = tall ? fr(0.59, 0, -0.55, -0.35) : fr(0.81, 0.06, -0.55), wide = fr(tall ? 1.5 : 1.8, tall ? 0 : 0.25, -2.4);
    const k = ST.sig > 0.01 ? ST.sig : 0, kw = ST.wide > 0.01 && !k ? ST.wide : 0, to = k ? sig : wide, kk = k || kw;
    return { zoom: lerp(base[0], to[0], kk), lift: lerp(base[1], to[1], kk), dx: lerp(base[2], to[2], kk) };
  }
  if (x < 11) return { zoom: 1.2, lift: 2.4 };                        // the opening: the jungle valley, the little station, the red train
  if (ST.ph === 0) return { zoom: 1.05, lift: 0.6 };
  if (ST.close) {   // the clip-in: framed on the camper's back, where the instructor buckles Moss in (whatever the walk's lead was)
    const S = ST.S, hw = (z) => 20 * z * Math.tan(PI / 12) * asp, nz = Math.max(1, 4.5 / hw(1)), zm = tall ? 0.5 : 0.6, m = 0.45 * hw(zm * nz), lead = S ? clamp(S.lead || 0, -m, m) : 0;
    return { zoom: zm, lift: tall ? 0.2 : 0.05, dx: -0.2 - lead };
  }
  if (x > RAMP0 - 6 && ST.ph <= 6) return tall ? { zoom: 0.72, lift: 0.7 } : { zoom: 0.92, lift: 0.75 };
  if (x > 430) return tall ? { zoom: 0.75, lift: 0.7 } : { zoom: 0.88, lift: 0.75 };
  if (x > TER0 && x < TER1 + 4) {
    if (ST.mm > 0.01 && ST.S) {   // the marmoset: in close on the kiosk and the chase (the far statue barely moves when the camera comes in)
      const S = ST.S, hw = (z) => 20 * z * Math.tan(PI / 12) * asp, nz = Math.max(1, 4.5 / hw(1)), zm = tall ? 0.78 : 0.66, m = 0.45 * hw(zm * nz), lead = clamp(S.lead || 0, -m, m), keep = 0.85 * hw(zm * nz);
      // (the camper stays at least 20 % inside the frame: the camera may lean toward the chase only so far)
      const want = clamp(ST.mmX - x, -keep, keep);
      return { zoom: lerp(tall ? 0.7 : 0.9, zm, ST.mm), lift: lerp(tall ? 2.3 : 0.85, tall ? 1.6 : 0.35, ST.mm), dx: (want - lead) * ST.mm };
    }
    // (on a phone the camera stands higher over the terrace: the near wall drops in frame faster than the far summit, so the statue's peak shows above the balustrade)
    return tall ? { zoom: 0.7, lift: 2.3 } : { zoom: 0.9, lift: 0.85 };
  }
  return tall ? { zoom: 0.8, lift: 0.8 } : { zoom: 1.12, lift: 1.1 };
}

// ------------------------------------------------------------------ painted figures: always ONE opaque painting (no cross-fade ghost). A pose change
// is a little settle: the figure dips a few percent, the painting is swapped at the bottom of the dip, and it springs back
class Fig {
  constructor(W, L, poses, hM, x, y, o = {}) {
    this.L = L; this.ids = {}; this.cur = poses[0]; this.vis = poses[0]; this.x = x; this.y = y; this.flip = !!o.flip; this.a = 1; this.t = Math.random() * 6; this.br = o.breath !== undefined ? o.breath : 0.008; this.u = 1; this.bob = 0;
    const k = hM / ((W.man.meta[poses[0]] || {}).oh || W.man.sprites[poses[0]][1]);   // one scale for every pose (the first pose stands hM tall)
    for (const n of poses) { const m = W.man.meta[n] || { foot: 0.5, oh: W.man.sprites[n][1] }, h = m.oh * k; this.ids[n] = { i: L.put(n, x, y, h, { ax: o.flip ? 1 - m.foot : m.foot, ay: 0, flip: !!o.flip, alpha: n === poses[0] ? 1 : 0, root: o.root || 0.02, bright: o.bright || 1, dz: o.dz || 0 }), h, w: h * W.F(n).aspect }; }
    this.dz = o.dz || 0; this.z = L.z + this.dz;
    if (o.shadow !== false) this.sh = L.put('shadow', x, y + 0.02, 0.12, { w: (o.shW || 0.8), ay: 0.5, mode: 3, alpha: 0.42, dz: this.dz - 0.01 });
    W.ticks.push((S, dt) => this.tick(dt));
  }
  set(n) { if (!this.ids[n] || n === this.cur) return; this.cur = n; if (this.u >= 1) this.u = 0; }
  tick(dt) {
    this.t += dt; const s = this.L.s;
    if (this.u < 1) { this.u = Math.min(1, this.u + dt / 0.26); if (this.u >= 0.45 && this.vis !== this.cur) { s.look(this.ids[this.vis].i, 0); this.vis = this.cur; } }
    else if (this.vis !== this.cur) this.u = 0;
    const dip = this.u < 1 ? sin(PI * this.u) : 0, b = (1 + this.br * sin(this.t * 1.7)) * (1 - 0.045 * dip), d = this.ids[this.vis];
    s.look(d.i, this.a); s.size(d.i, d.w * (1 + 0.025 * dip) * (2 - (1 + this.br * sin(this.t * 1.7))), d.h * b); s.move(d.i, this.x, this.y + this.bob, this.z); s.rot(d.i, 0.008 * sin(this.t * 0.6 + 1) * (this.flip ? -1 : 1));
    if (this.sh !== undefined) { s.move(this.sh, this.x, this.y + 0.02, this.z - 0.01); s.look(this.sh, 0.42 * this.a); }
  }
  move(x, y) { this.x = x; this.y = y; }
}

// ------------------------------------------------------------------ the hang-gliding instructor: a Tripo model rigged and animated in Blender
// (art/rio/instr.glb, made by artgen/char3d/rio/bl_instr_rig.py + bl_instr_clips.py; clips idle, buckle, cheer, wave), rendered like the
// hut keeper in the cable-car chapter. The painted figure (pc4-pc7) stands in only if the model cannot load
let ISRC = null;
async function loadInstr(W) {
  let C3; try { C3 = await import('./chars3d.js'); } catch (e) { console.warn('rio: chars3d missing', e); return null; }
  if (!C3.ART3D.renderer) C3.ART3D.renderer = W.gfx.r;
  if (!ISRC) {
    const { GLTFLoader } = await import('../vendor/GLTFLoader.js');
    let g = null;
    for (let i = 0; i < 4 && !g; i++) { try { g = await new GLTFLoader().loadAsync('art/rio/instr.glb' + (i ? '?r=' + i : '')); } catch (e) { await new Promise((r) => setTimeout(r, 300 * (i + 1))); } }
    if (!g) { console.info('rio: instr.glb not there, painted instructor'); return null; }
    ISRC = C3.prep3D(g); ISRC.clips = g.animations;
  }
  return { C3, src: ISRC };
}
const IF = [-0.85, 0.95, -0.08, 1.95], IS = 260;     // her render frame (m) and pixels a metre
// (owner: an adult standing right beside the camper must read as one: she is drawn 1.13x, a little taller than him)
const ISC = 1.13;
function instrClass(C3) {
  return class Instr3D extends C3.Actor3D {
    constructor(src) {
      super();
      this.setup(src, Math.round((IF[1] - IF[0]) * IS / 2) * 2, Math.round((IF[3] - IF[2]) * IS), IS, Math.round(-IF[0] * IS), Math.round(IF[3] * IS));
      this.setPivot(0, 0);
      this.mixer = new THREE.AnimationMixer(this.rig.root); this.act = {}; this.dur = {}; this.w = {}; this.ct = {};
      for (const c of src.clips) { const a = this.mixer.clipAction(c); a.play(); a.setEffectiveWeight(0); a.timeScale = 0; this.act[c.name] = a; this.dur[c.name] = c.duration; this.w[c.name] = c.name === 'idle' ? 1 : 0; this.ct[c.name] = 0; }
      this.t = 0; this.cur = 'idle'; this.turn = -0.5;
      this.update({ dt: 0, clip: 'idle' });
    }
    // s: {dt, clip}: each clip starts from its beginning when it comes up; they blend over ~0.3 s
    update(s) {
      const dt = s.dt || 0; this.t += dt;
      const want = this.act[s.clip] ? s.clip : 'idle';
      if (want !== this.cur) { this.cur = want; if (this.w[want] < 0.05) this.ct[want] = 0; }
      let tot = 0;
      for (const k in this.act) { this.w[k] = lerp(this.w[k], k === want ? 1 : 0, dt ? ease(dt, 7) : 1); if (this.w[k] > 0.001) this.ct[k] += dt; tot += this.w[k]; }
      for (const k in this.act) { const a = this.act[k]; a.setEffectiveWeight(this.w[k] / (tot || 1)); a.time = this.ct[k] % this.dur[k]; }
      this.mixer.update(0);
      this.pivot.rotation.set(0, this.turn, 0);
      this.scene.updateMatrixWorld(true);
      this.draw();
    }
  };
}

// ------------------------------------------------------------------ build
async function rioBuild(W) {
  const R = W.R, g = W.ground, rnd = (a, b) => a + R() * (b - a);
  Object.assign(ST, { W, S: null, ph: 0, est: 0, push: 0, sig: 0, wide: 0, macaw: 0, close: 0, mm: 0, mmX: undefined });
  W.camIn = null; W.dogIn = null;
  await W.loadArt('rio');
  W.common();
  bits(W);
  const F = (n) => W.F(n), asp = (n) => F(n).aspect, M = (n) => W.man.meta[n] || { foot: 0.5, oh: W.man.sprites[n][1] };
  const sfx = (n, o) => { try { audio.sfx(n, o); } catch (e) { /* not ready */ } };
  // a moment's sound: ~7 dB over the old level, and the beds and the music dip under it for a second and a half (so the moments land above the bed)
  // (B_SA.dip: seconds the terrace's beds step right back, for the gust that takes the hat)
  const B_SA = { dip: 0 };
  // (the score steps back only a little under a moment (k >= 0.72) and comes back in two stages, so no hole opens and no swell follows)
  const DK = { t: 0, back: null }; const mom = (n, o, k = 0.8, hold = 2.2) => { DK.t = 1; const kk = Math.max(0.72, k); try { audio.musicDuck(kk, hold + 2); } catch (e) { /* not ready */ } DK.back = { at: hold, k: kk }; sfx(n, Object.assign({}, o, { g: Math.min(7, (o.g || 0.5) * 3.2) })); };
  // a strip of painting laid end to end along a base line (soft-ended strips overlap: no straight seams)
  const lay = (L, names, x0, x1, base, h, o = {}) => { const r = PT.rng(o.seed || 5); let x = x0; const out = [];
    while (x < x1) { const nm = names[(r() * names.length) | 0], hh = o.fixed ? h : h * (0.9 + r() * 0.2), w = hh * asp(nm), cx = x + w * 0.5;
      if (o.clip && out.length && x + w > x1) break;   // (o.clip: whole strips only, none running past x1)
      let rot = 0, sk = 0; if (o.lean) { const e = w * 0.35, sl = (base(cx + e) - base(cx - e)) / (2 * e); rot = Math.atan(sl) * 0.92; sk = o.nosk ? 0 : Math.abs(sl) * w * 0.22; }
      out.push(L.put(nm, cx, base(cx) - hh * (o.sink || 0) - sk, hh, { ay: 0, flip: o.noflip ? false : r() < 0.5, root: o.root || 0, rot, bright: (o.bright || 1) * (o.fixed ? 1 : 0.94 + r() * 0.1), drift: o.drift || 0, fog: o.fog || 0, leaf: o.leaf })); x += w * (o.step || 0.62) * (0.92 + r() * 0.12); }
    return out; };
  const feather = (n, pg, k = 0.12, kb = 0, as, ins = 0) => { const img = W.imgs[n]; if (!img) return; const ph = img.height, pw = img.width;
    W.def(as || n, pw, ph, (c, w, hh) => { c.drawImage(img, 0, 0, w, hh); c.globalCompositeOperation = 'destination-out'; c.fillStyle = '#000'; if (ins > 0) { c.fillRect(0, 0, w * ins, hh); c.fillRect(w * (1 - ins), 0, w * ins, hh); }
      for (const [x0, x1] of [[w * ins, w * (ins + k)], [w * (1 - ins), w * (1 - ins - k)]]) { const gr = c.createLinearGradient(x0, 0, x1, 0); gr.addColorStop(0, 'rgba(0,0,0,1)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = gr; c.fillRect(Math.min(x0, x1), 0, Math.abs(x1 - x0), hh); }
      if (kb > 0) { const gr = c.createLinearGradient(0, hh, 0, hh * (1 - kb)); gr.addColorStop(0, 'rgba(0,0,0,1)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = gr; c.fillRect(0, hh * (1 - kb), w, hh * kb); } }, 1, pg); };

  // ---- page 1: the jungle and the railway
  const TREES = ['tr0', 'tr1', 'tr2', 'tr3', 'tr4', 'tr7', 'tr9'].map((n) => W.art(n, 520, { leaf: 0.3 }));
  const BLOOM = ['tr5', 'tr6'].map((n) => W.art(n, 420, { leaf: 0.3 })); W.art('tr8', 420, { leaf: 0.2 });
  const UND = ['ud0', 'ud1', 'ud2', 'ud3', 'ud5', 'ud6', 'ud9', 'ud10', 'ud12', 'ud13'].map((n) => W.art(n, 220, { leaf: 0.25 }));
  const ROCK = ['ud7', 'ud8', 'ud15'].map((n) => W.art(n, 200)); W.art('ud4', 200); W.art('ud11', 220); W.art('ud14', 200);
  W.art('sta', 900);
  // the stone face of the station platform (the station painting's own base, cut off it), laid along the platforms' near edges
  { const im = W.imgs.sta, sx = 0.01 * im.width, sw = 0.64 * im.width, sy = 0.873 * im.height, sh = im.height - sy, ph = 110, pw = Math.round(sw * ph / sh);
    W.def('plat', pw, ph, (c, w, h) => { c.drawImage(im, sx, sy, sw, sh, 0, 0, w, h); c.globalCompositeOperation = 'destination-out'; for (const [x0, x1] of [[0, w * 0.06], [w, w * 0.94]]) { const gr = c.createLinearGradient(x0, 0, x1, 0); gr.addColorStop(0, 'rgba(0,0,0,1)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = gr; c.fillRect(Math.min(x0, x1), 0, Math.abs(x1 - x0), h); } }); }
  // (owner r15c: the walls run on down out of frame: their stone courses alone (no cap), cut off the same paintings, stacked under them)
  { const im = W.imgs.sta, sx = 0.01 * im.width, sw = 0.64 * im.width, sy = 0.873 * im.height + 0.36 * (im.height - 0.873 * im.height), sh = 0.58 * (im.height - 0.873 * im.height), ph = 80, pw = Math.round(sw * ph / sh);
    W.def('platB', pw, ph, (c, w, h) => { c.drawImage(im, sx, sy, sw, sh, 0, 0, w, h); c.globalCompositeOperation = 'destination-out'; for (const [x0, x1] of [[0, w * 0.06], [w, w * 0.94]]) { const gr = c.createLinearGradient(x0, 0, x1, 0); gr.addColorStop(0, 'rgba(0,0,0,1)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = gr; c.fillRect(Math.min(x0, x1), 0, Math.abs(x1 - x0), h); } }); }
  ['bp0', 'bp1', 'bp2', 'bp3', 'bp4', 'bp5', 'bp6', 'bp7', 'bp8', 'bp9', 'bp10', 'bp11'].forEach((n) => W.art(n, 150));
  ['sm0', 'sm1', 'sm2', 'sm3', 'sm4', 'sm5', 'sm6', 'sm7', 'sm8', 'sm9', 'sm10', 'sm11', 'sm12'].forEach((n) => W.art(n, 120));
  // (owner r15: the marmoset's run and its climb up the lamp post, frame by frame)
  ['mm0', 'mm1', 'mm2', 'mm3', 'mm4', 'mm6', 'mm7', 'mm8'].forEach((n) => W.art(n, 150));
  await W.breathe();
  // ---- page 2: the carriage, the track, the people on board, the birds in flight
  const trIm = W.imgs.train; CARH = CARL * trIm.height / trIm.width;
  W.art('train', 760, { page: 2 });
  // its door (DOOR: fractions of the painting) cut out as its own leaf: it swings in when the carriage stands at a platform
  { const tw = Math.round(760 * trIm.width / trIm.height), [u0, u1, v0, v1] = DOOR;
    // (owner r15: the painted running gear is cut off the near side; the wheels, the cog and the bogie frames are their own painted parts, so they turn)
    W.def('trainH', tw, 760, (c, w, h) => { c.drawImage(trIm, 0, 0, w, h); c.clearRect(u0 * w, v0 * h, (u1 - u0) * w, (v1 - v0) * h + 2); c.clearRect(0.135 * w, 0.815 * h, 0.67 * w, 0.2 * h); c.clearRect(0.8 * w, 0.877 * h, 0.04 * w, 0.2 * h); }, 1, 2);
    W.def('trainDoor', Math.round((u1 - u0) * tw), Math.round((v1 - v0) * 760), (c, w, h) => c.drawImage(trIm, u0 * trIm.width, v0 * trIm.height, (u1 - u0) * trIm.width, (v1 - v0) * trIm.height, 0, 0, w, h), 1, 2); }
  // the carriage's inside, painted (art/rio/train_in.png, cut to the outside painting's box): its far wall with its windows, the benches, the
  // roof lining; drawn behind the riders, so they sit between the far wall and the near wall
  W.art('train_in', 760, { page: 2, as: 'trainIn' });
  ['trk0'].forEach((n) => W.art(n, 300, { page: 2 }));
  // the viaduct painting cut into a kit: one arch span between two pier centres (u 0.2785-0.3885, below the deck), one pier shaft
  // (u 0.254-0.303) to stand over each seam and reach down the gorge, and the deck band (its parapet, rows 0.007-0.22)
  { const im = W.imgs.trk1, iw = im.width, ih = im.height, U0 = 0.2785, U1 = 0.3885;
    W.def('trkarch', 200, 276, (c, w, h) => c.drawImage(im, U0 * iw, 0.007 * ih, (U1 - U0) * iw, 0.963 * ih, 0, 0, w, h), 1, 2);
    W.def('trkpier', 72, 150, (c, w, h) => c.drawImage(im, 0.259 * iw, 0.3 * ih, 0.04 * iw, 0.62 * ih, 0, 0, w, h), 1, 2);
    W.def('trkshaft', 72, 92, (c, w, h) => c.drawImage(im, 0.259 * iw, 0.45 * ih, 0.04 * iw, 0.38 * ih, 0, 0, w, h), 1, 2);
    W.def('trkdeck', 220, 46, (c, w, h) => c.drawImage(im, U0 * iw, 0.007 * ih, (U1 - U0) * iw, 0.213 * ih, 0, 0, w, h), 1, 2); } feather('trk2', 2, 0.1, 0.0);
  ['pd0', 'pd1', 'pd2', 'pd3', 'pd4', 'pd5', 'pd6', 'pd7'].forEach((n) => W.art(n, 200, { page: 2 })); W.art('mh1', 300, { page: 2 }); W.art('mh7', 300, { page: 2 });
  ['bf0', 'bf1', 'bf2', 'bf3', 'bf4', 'bf5', 'bf6', 'bf8', 'bf9', 'bf10', 'bf11', 'bf12'].forEach((n) => W.art(n, 130, { page: 2 }));
  // (owner r15) the running gear's parts; the new flight cycles (scarlet and blue macaws, 8 frames each; the toucan and the green parakeet, 6 each) and the perched birds
  ['tp0', 'tp1', 'tp2', 'tp3'].forEach((n) => W.art(n, 200, { page: 2 }));
  for (let k = 0; k < 8; k++) { W.art('mc' + k, 130, { page: 2 }); W.art('mb' + k, 130, { page: 2 }); W.art('hy' + k, 130, { page: 2 }); }
  // (owner r15f: a hyacinth macaw and a scarlet ibis join the flight)
  for (let k = 0; k < 6; k++) W.art('ib' + k, 120, { page: 2 });
  for (let k = 0; k < 12; k++) W.art('tc' + k, 110, { page: 2 });
  for (let k = 0; k < 7; k++) W.art('pr' + k, 150, { page: 2 });
  ['pc0', 'pc1', 'pc2', 'pc3', 'pc4', 'pc5', 'pc6', 'pc7'].forEach((n) => W.art(n, 300, { page: 2 }));
  await W.breathe();
  // ---- page 3: the summit: the statue, the terrace, its people
  // (the summit painting at 1500 px tall; its forested foot fades out at the sides and the bottom into the haze)
  { const im = W.imgs.summit, ph = 1500, pw = Math.round(im.width * ph / im.height);
    W.def('summit', pw, ph, (c, w, h) => { c.drawImage(im, 0, 0, w, h); c.globalCompositeOperation = 'destination-out';
      for (const [x0, x1] of [[0, w * 0.12], [w, w * 0.88]]) { const gr = c.createLinearGradient(x0, 0, x1, 0); gr.addColorStop(0, 'rgba(0,0,0,1)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = gr; c.fillRect(Math.min(x0, x1), h * 0.45, Math.abs(x1 - x0), h * 0.55); }
      const gb = c.createLinearGradient(0, h, 0, h * 0.68); gb.addColorStop(0, 'rgba(0,0,0,1)'); gb.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = gb; c.fillRect(0, h * 0.68, w, h * 0.32); }, 1, 3); }
  feather('ter0', 3, 0.012); feather('ter1', 3, 0.05); feather('ter2', 3, 0.08);
  { const im = W.imgs.ter1; if (im) W.def('ter1B', im.width, Math.round(im.height * 0.42), (c, w, h) => { c.drawImage(im, 0, im.height * 0.16, im.width, im.height * 0.42, 0, 0, w, h); c.globalCompositeOperation = 'destination-out'; for (const [x0, x1] of [[0, w * 0.05], [w, w * 0.95]]) { const gr = c.createLinearGradient(x0, 0, x1, 0); gr.addColorStop(0, 'rgba(0,0,0,1)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = gr; c.fillRect(Math.min(x0, x1), 0, Math.abs(x1 - x0), h); } }, 1, 3); }
  ['stb2', 'stb3', 'stb4', 'stb5', 'stb6'].forEach((n) => W.art(n, 360, { page: 3 })); W.art('stb1', 420, { page: 3 });
  ['pa0', 'pa1', 'pa2', 'pa3', 'pa4', 'pa5', 'pa6', 'pa7', 'pb0', 'pb1', 'pb2', 'pb3', 'pb4', 'pb5', 'pb6'].forEach((n) => W.art(n, 300, { page: 3 }));
  ['bt0', 'bt1', 'bt2', 'bt7', 'bt3', 'bt4', 'bt5'].forEach((n) => W.art(n, 90, { page: 3 }));
  // (round 13 critic: the tourists copying the statue, a guide, a family with a balloon, a selfie, pigeons)
  ['pe0', 'pe1', 'pe2', 'pe3', 'pe4', 'pe5'].forEach((n) => W.art(n, 280, { page: 3 })); W.art('pe6', 150, { page: 3 }); ['pe8', 'pe9', 'pe10'].forEach((n) => W.art(n, 110, { page: 3 }));
  ['rp1', 'rp2', 'rp3', 'rp4', 'rp5'].forEach((n) => W.art(n, 420, { page: 3 }));
  // (the ramp painting's backing of under-ramp foliage is a box: its left side and its foot fade out, so no straight edge shows over the hill)
  { const im = W.imgs.rp0, ph = 420, pw = Math.round(im.width * ph / im.height);
    W.def('rp0', pw, ph, (c, w, h) => { c.drawImage(im, 0, 0, w, h); c.globalCompositeOperation = 'destination-out';
      const gl = c.createLinearGradient(0, 0, w * 0.3, 0); gl.addColorStop(0, 'rgba(0,0,0,1)'); gl.addColorStop(0.25, 'rgba(0,0,0,0.85)'); gl.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = gl; c.fillRect(0, 0, w * 0.3, h);
      const gb = c.createLinearGradient(0, h, 0, h * 0.62); gb.addColorStop(0, 'rgba(0,0,0,1)'); gb.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = gb; c.fillRect(0, h * 0.62, w, h * 0.38);
      // (owner v22: the fade also took the wood: the platform, its rails and posts read see-through over the dirt; they are painted back
      // solid (the painting's own wood, inside its outline measured on rp0), so only the foliage and earth round them still fade)
      const WOOD = [[0.047, 0.313], [0.063, 0.313], [0.063, 0.341], [0.093, 0.341], [0.093, 0.207], [0.3, 0.207], [0.3, 0.54], [0.25, 0.54], [0.25, 0.62], [0.2275, 0.62], [0.2275, 0.54], [0.221, 0.54], [0.221, 0.62], [0.204, 0.62], [0.204, 0.54], [0.063, 0.54], [0.063, 0.567], [0.047, 0.567]];
      c.globalCompositeOperation = 'source-over'; c.save(); c.beginPath(); WOOD.forEach(([u, v], k) => (k ? c.lineTo(u * w, v * h) : c.moveTo(u * w, v * h))); c.closePath(); c.clip(); c.drawImage(im, 0, 0, w, h); c.restore(); }, 1, 3); }
  await W.breathe();
  // ---- page 4: the flight: the canopy, the crowns, the glider, the city and the beach
  feather('jst0', 5, 0.06, 0.25); feather('jst1', 5, 0.05, 0.3); feather('jst2', 5, 0.05, 0.3);
  // the rainforest canopy under the flight (art/rio/cg0-2: deep varied greens, palms, flowering crowns, only their tops in the sunset):
  // each strip's painted haze stops ~1 % in from its ends, so that is cut off whole before the feather (no strip end shows as a straight edge)
  feather('cg0', 4, 0.07, 0.1, undefined, 0.012); feather('cg1', 4, 0.07, 0, undefined, 0.014); feather('cg2', 4, 0.07, 0, undefined, 0.014);
  ['cr0', 'cr1', 'cr2', 'cr3', 'cr4', 'cr5', 'cr6', 'cr7', 'cr8'].forEach((n) => W.art(n, 300, { page: 4, leaf: 0.25 }));
  W.art('glider', 820, { page: 4 });
  feather('city', 6, 0.04, 0.22); { const im = W.imgs.sea; if (im) { const ph = 260, pw = Math.round(im.width * 0.7 * ph / (im.height * 0.7) * 1);
    // (the whole sea painting, its misty top fading into the backdrop's own sea: one opaque layer from the far water down to the surf)
    W.def('sea', Math.round(im.width * ph / im.height), ph, (c, w, h) => { c.drawImage(im, 0, 0, w, h); c.globalCompositeOperation = 'destination-out';
      for (const [x0, x1] of [[0, w * 0.1], [w, w * 0.9]]) { const gr = c.createLinearGradient(x0, 0, x1, 0); gr.addColorStop(0, 'rgba(0,0,0,1)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = gr; c.fillRect(Math.min(x0, x1), 0, Math.abs(x1 - x0), h); }
      const gt = c.createLinearGradient(0, 0, 0, h * 0.05); gt.addColorStop(0, 'rgba(0,0,0,1)'); gt.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = gt; c.fillRect(0, 0, w, h * 0.05); }, 1, 6); void pw; } } feather('sh0', 6, 0.12); feather('sh1', 6, 0.03);
  ['sh2', 'sh3', 'sh4', 'sh5', 'sh6', 'sh7', 'sh8'].forEach((n) => W.art(n, 300, { page: 6 }));
  // (owner r15: one sea from the flight to the sand, in the bay's own lavender: the far swell to the horizon, the rolling breakers, the wash on
  // the sand; surfers on real wave faces; the beach's evening life) on their own page
  // (each strip soft at its ends and at its top: the far one fades into the backdrop's own sea below its horizon, each nearer one into the one behind)
  // (the far strip's painted sky band, above its horizon, is cut away first)
  // (lead r15b: a crisp, saturated, opaque sea: each painting is drawn with more colour and contrast, and the far swell deepens toward the
  // horizon (a soft multiply over its upper rows that eases off again just under its top, where it melts into the bay of the backdrop))
  const SEAF = { se0: 'saturate(1.2) contrast(1.12)', se1: 'saturate(1.1) contrast(1.22)', se2: 'saturate(1.2) contrast(1.12)' };
  for (const [n, kt, k0] of [['se0', 0.44, 0.27], ['se1', 0.42, 0.3], ['se2', 0.24, 0]]) { const im = W.imgs[n]; if (!im) continue; W.def(n, im.width, im.height, (c, w, h) => { c.filter = SEAF[n]; c.drawImage(im, 0, 0, w, h); c.filter = 'none';
    // (lead r15c: no seam where the bay painting ends: the breakers' far water is tinted to the bay's own warm lavender (sampled off the bay at
    // the waterline), fading back to the painting's colour by the crests, and their top edge is cut ragged and soft, so no straight line survives)
    if (n === 'se1') { c.globalCompositeOperation = 'source-atop'; const gd = c.createLinearGradient(0, h * 0.16, 0, h * 0.5); gd.addColorStop(0, 'rgba(176,129,144,0.92)'); gd.addColorStop(0.45, 'rgba(172,128,146,0.55)'); gd.addColorStop(1, 'rgba(172,128,146,0)'); c.fillStyle = gd; c.fillRect(0, h * 0.16, w, h * 0.34); c.globalCompositeOperation = 'source-over'; }
    if (n === 'se0') { c.globalCompositeOperation = 'multiply'; const gd = c.createLinearGradient(0, h * k0, 0, h); gd.addColorStop(0, '#ece8fa'); gd.addColorStop(0.3, '#c4bce8'); gd.addColorStop(0.75, '#ffffff'); gd.addColorStop(1, '#ffffff'); c.fillStyle = gd; c.fillRect(0, h * k0, w, h * (1 - k0)); }
    c.globalCompositeOperation = 'destination-out';
    for (const [x0, x1] of [[0, w * 0.08], [w, w * 0.92]]) { const g = c.createLinearGradient(x0, 0, x1, 0); g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(Math.min(x0, x1), 0, Math.abs(x1 - x0), h); }
    if (n === 'se1') { for (let x = 0; x < w; x += 2) { const t0 = k0 + 0.03 * (0.5 + 0.5 * sin(x * 0.011 + 1.3) * sin(x * 0.0037)) + 0.008 * sin(x * 0.047 + 0.6), t1 = t0 + 0.08;
        c.fillStyle = '#000'; c.fillRect(x, 0, 2, h * t0); const gx = c.createLinearGradient(0, h * t0, 0, h * t1); gx.addColorStop(0, 'rgba(0,0,0,1)'); gx.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = gx; c.fillRect(x, h * t0, 2, h * (t1 - t0)); } }
    else {     c.fillStyle = '#000'; c.fillRect(0, 0, w, h * k0); const g = c.createLinearGradient(0, h * k0, 0, h * kt); g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(0, h * k0, w, h * (kt - k0)); } }, 1, 8); }
  // (the surf paintings are squares of water: each fades out to all four sides, so it sits in the sea with no edge)
  // (lead r15b: solid in the middle, the same colour treatment as the breakers they ride on; only their outer rim fades)
  for (const n of ['sf0', 'sf1', 'sf2', 'sf3', 'sf4']) { const im = W.imgs[n]; if (!im) continue; W.def(n + 's', Math.round(300 * im.width / im.height), 300, (c, w, h) => { c.filter = 'saturate(1.12) contrast(1.15)'; c.drawImage(im, 0, 0, w, h); c.filter = 'none'; c.globalCompositeOperation = 'destination-in';
    c.save(); c.translate(w / 2, h * 0.52); c.scale(1, h / w); const r = w * 0.5, g = c.createRadialGradient(0, 0, r * 0.62, 0, 0, r); g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(-w, -w, 2 * w, 2 * w); c.restore(); }, 1, 8); }
  ['bl0', 'bl1', 'bl2', 'bl3', 'bl4', 'bl5', 'bl6', 'bl7', 'bl8', 'bl9', 'bl10'].forEach((n) => W.art(n, 240, { page: 8 }));
  ['bb0', 'bb1', 'bb2', 'bb3', 'bb4', 'bb5', 'bb6', 'bb7', 'bb8', 'bb9', 'bb10', 'bb11'].forEach((n) => W.art(n, 260, { page: 6 }));
  // (round 13 critic: the station's passengers, the ramp's pilots, the beach's life; the sky's far gliders, the kite and the gulls)
  ['pf0', 'pf2', 'pf4', 'pf5', 'pf7', 'pf8', 'pf9', 'pf10', 'pf11', 'pf12'].forEach((n) => W.art(n, 240, { page: 7 }));
  ['sk0', 'sk1', 'sk2', 'sk3', 'sk4', 'sk6', 'sk7', 'sk8', 'sk9'].forEach((n) => W.art(n, 150, { page: 7 }));
  W.art('fall', 900, { page: 5 });

  await W.breathe();

  // ================================================================ the sky: the jungle valley in the morning; the bay at sunset (from the summit on)
  const bd = W.backdrop({ a: W.tex.back, b: W.tex.back2, aspect: W.man.back.back[0] / W.man.back.back[1], sun: [0.88, 0.8], zoom: 1.16, vo: 0.0, sky: [0.62, 0.98, 0.006, 0.01], haze: [0.3, 0.45, 0.06, 0] });

  // ================================================================ far layers: the jungle mountains (valley) ...
  const TERR = (x) => (x < 125 ? RAIL(x) - 1.5 : x < RAMP1 ? lerp(RAIL(124) - 1.5, RAMPY1 - 2.5, sstep(125, RAMP1, x)) : LOWT(x));
  { const L = W.layer(-160, { fog: 0.3, cap: 30, page: 5 }); const [a0, b0] = W.span(-160); lay(L, ['jst0'], a0, Math.min(b0, 360), (x) => -12 + TERR(x) * 0.25 - 26 * sstep(150, 240, x), 30, { seed: 3, step: 0.66 }); }   // (owner r15e: it ends before the beach, where the low camera saw one crown of it as a grey puff over the breakers) (sunk out of sight under the flight: its fogged foot lay as a flat mauve band behind the pair)
  // (the far valley haze stays over the valley and the climb: over the flight it lay as a flat mauve band between the canopy rows)
  W.mist(-140, -8, 10, { range: [-60, 205], alpha: 0.3, scale: 0.012, speed: 0.004, glow: 0.3, tint: [1, 0.98, 0.94] });
  { const L = W.layer(-70, { fog: 0.18, cap: 60, page: 5 }); const [a0, b0] = W.span(-70); lay(L, ['jst1'], a0, Math.min(b0, 230), (x) => TERR(x) * 0.6 - 7, 10, { seed: 7, step: 0.6 }); }
  W.mist(-60, -4, 12, { range: [-40, 160], alpha: 0.3, scale: 0.02, speed: 0.006, glow: 0.25, tint: [1, 1, 0.96] });
  // ... and the canopy far below the flight
  W.ridge({ z: -120.2, fn: (x) => LOWT(x) * 0.5 - 5 + 0.6 - 9 * sstep(370, 386, x), x0: 150, x1: 388, top: v3('#2a3a2a'), bot: v3('#1a241c'), gradH: 6, fog: 0.12, grain: 0.06, ns: 0.03, mist: 0.04, mistH: 4 });   // (the far forest floor: dark canopy shadow, not a mauve plateau)
  { const L = W.layer(-120, { fog: 0.12, cap: 40, page: 4 }); lay(L, ['cg0'], 150, 432, (x) => LOWT(x) * 0.5 - 5, 12, { seed: 21, step: 0.6, clip: true }); }   // (taller and further along: the backdrop's own foreground showed under the far rows as a flat mauve band)
  // (the probe showed the flat strip under the pair is the -120.2 forest floor between the far row and the -48 row: two more crown rows,
  // between them, cover it, so crowns overlap crowns from the far canopy down to the near one)
  { const L = W.layer(-96, { fog: 0.1, cap: 60, page: 4 }); lay(L, ['cg0', 'cg1'], 160, 432, (x) => LOWT(x) * 0.58 - 6.5, 12, { seed: 22, step: 0.5, clip: true, bright: 0.95 }); }
  { const L = W.layer(-72, { fog: 0.08, cap: 60, page: 4 }); lay(L, ['cg1', 'cg0'], 175, 420, (x) => LOWT(x) * 0.68 - 6.6, 12, { seed: 24, step: 0.5, clip: true, bright: 0.95 }); }
  // ================================================================ the statue on its summit (art/rio/summit.png: the statue, its platform, the forested
  // granite peak under it, one painting), far off behind the terrace: whole from its head to the peak's flanks for the whole stay on top,
  // above the captions' band, its foot lost in the haze. So far away it barely slides as the camera walks (SUMK), then drifts off behind
  const SUMZ = -60, SUMH = 40, SUMY = TERY + 9.8 - SUMH;
  const SUM = W.layer(SUMZ, { fog: 0.03, cap: 2, dynamic: true, page: 3 }), sumI = SUM.put('summit', 0, -99, SUMH, { ax: 0.5, ay: 0, root: 0, alpha: 0 });
  // other gliders and paragliders far off over the bay during the flight (they drift on the evening air)
  const FARG = W.layer(-58, { fog: 0.12, cap: 6, dynamic: true, page: 7 }), farG = [['sk0', 'sk1', 262, 3.6, 0.8], ['sk2', 'sk3', 296, 5.0, 1.1], ['sk4', null, 330, 2.6, 0.9]].map(([a, b, x, dy, v]) => ({ a: FARG.put(a, x, -99, a === 'sk4' ? 2.0 : 2.4, { ax: 0.5, ay: 0.5 }), b: b ? FARG.put(b, x, -99, 1.0, { ax: 0.5, ay: 1 }) : null, x, dy, v, ph: R() * 6 }));
  W.mist(SUMZ + 1.5, TERY - 16, TERY - 3.5, { range: [96, 215], alpha: 0.32, scale: 0.02, speed: 0.004, glow: 0.35, tint: [1, 0.97, 0.94] });
  // (the city along the coast behind the far canopy: it shows only above the crowns and on the coast past their end, never between rows)
  // the city along the coast far below the end of the flight, its foot behind the canopy (its lights come on as the glider passes over: CITYL)
  { const L = W.layer(-52, { fog: 0.1, cap: 20, page: 6 }); lay(L, ['city'], 300, 386, (x) => LOWT(x) * 0.8 - 13, 16, { seed: 63, step: 0.88, noflip: true, clip: true }); }
  const CITYL = W.layer(-51.8, { cap: 90, dynamic: true }), cityL = [];
  { const r2 = PT.rng(65); for (let k = 0; k < 76; k++) { const x = 306 + r2() * 78, y = LOWT(x) * 0.8 - 4.5 + 2.2 + r2() * 4.2; cityL.push({ i: CITYL.put(k % 3 ? 'glowA' : 'glow', x, y, 0.9 + r2() * 1.0, { ax: 0.5, ay: 0.5, mode: 1, alpha: 0 }), x, th: r2(), a: 0.55 + r2() * 0.4 }); } }
  // (the forest floor under the far crowns: dark canopy shadow wherever the crowns leave a gap, never the backdrop's own foreground)
  W.ridge({ z: -48.2, fn: (x) => LOWT(x) * 0.8 + 1.6 - 10 * sstep(376, 391, x) - 22 * (1 - sstep(214, 232, x)), x0: 196, x1: 392, top: v3('#2a3a2a'), bot: v3('#18241a'), gradH: 6, fog: 0.14, grain: 0.06, ns: 0.03, mist: 0.04, mistH: 4 });
  { const L = W.layer(-48, { fog: 0.12, cap: 60, page: 4 }); lay(L, ['cg1'], 190, 400, (x) => LOWT(x) * 0.8 - 5.2, 10.5, { seed: 23, step: 0.55, clip: true }); }   // (taller and lower: its foot covers the forest floor's top everywhere)
  W.toFront();

  // ================================================================ the mountainside under the railway
  const terr = (z, fn, o = {}) => W.ridge({ z, fn, top: v3(o.top || '#3e5a34'), bot: v3(o.bot || '#1e2e1c'), gradH: 5, fog: o.fog || 0, gtex: W.tex.ground, gtexS: o.gtexS || 0.14, gdark: 0.5, grain: 0.06, ns: 0.05, slopeK: 0.6, edge: 0.3, mist: o.mist || 0.12, mistH: 10, crestAO: 0.25, x0: o.x0, x1: o.x1 });
  const flank = (x) => TERR(x) + 4.5 + 2.2 * sin(x * 0.05 + 1);
  terr(-14, flank, { fog: 0.08, mist: 0.12, x1: 122 });
  { const L = W.layer(-13.6, { fog: 0.08, cap: 140 }); W.scatter(L, [...TREES, ...BLOOM], -40, 104, [3.2, 6.5], [4.2, 7], flank, { sink: 0.12, vary: 0.2, shadow: 0, avoid: [[-30, 30]], o: { leaf: 0.3 } }); }
  // a waterfall up the gorge behind the viaduct, between the trees (art/rio/fall.png: a mossy cliff with its fall): the painted water slides
  // down inside its own shape, spray and mist at its foot
  // (in a gap in the trees: the macaws' trees stand either side of it)
  { const FX = 64.8, FZ = -11, FH = 18, fy = TERR(FX) - 2.5; const L = W.layer(FZ, { fog: 0.1, cap: 2, page: 5 }); L.put('fall', FX, fy, FH, { root: 0 });
    W.cascade('fall', FX, fy, FZ + 0.05, FH, { yr: [0.13, 0.755], cx: [0.511, 0.511], hw: [0.012, 0.009], bend: 0.004, fog: 0.1, speed: 0.6, len: 0.05 });
    W.spray(FX, fy + FH * 0.1, FZ + 0.1, 5.5, 4.5, { alpha: 0.5, fog: 0.1, up: 0.07, col: [0.96, 0.97, 0.94] });
    W.mist(FZ + 0.3, fy, fy + 6, { range: [FX - 9, FX + 9], alpha: 0.42, scale: 0.05, speed: 0.02, glow: 0.3 }); }
  W.mist(-10, -2, 30, { range: [-30, 125], alpha: 0.22, scale: 0.03, speed: 0.008, glow: 0.3, tint: [1, 1, 0.97], fn: TERR });
  // (round the valley station it comes up to the platform's level, so the big station trees stand on ground, not on the mist)
  terr(-4, (x) => TERR(x) + 0.6 + 1.9 * (1 - sstep(24, 34, x)) - 9 * GDIP(x), { x1: 128 });
  { const L = W.layer(-3.7, { cap: 520 });
    W.scatter(L, TREES, -30, 124, [2.8, 6], [5, 8.5], (x) => TERR(x) + 0.6, { sink: 0.04, vary: 0.2, shadow: 0.2, avoid: [[2, 22], [VIA[0], VIA[1]]], o: { leaf: 0.3 } });   // (none in the gorge: they stood on air)
    W.scatter(L, UND, -30, 124, [0.9, 2.2], [0.8, 1.6], (x) => TERR(x) + 0.6, { sink: 0.1, vary: 0.15, shadow: 0.18, avoid: [[-2, 24], [VIA[0], VIA[1]]], o: { leaf: 0.2 } }); }

  // ================================================================ the valley station (behind the platform)
  { const L = W.layer(-3.0, { cap: 40 }), sh = 6.8;
    L.put('sta', 3.2, -1.05, sh, { root: 0.02, bright: 0.98 });
    for (const [n, x, h, fl] of [['tr1', -4.5, 8.2, false], ['tr4', -1.2, 4.2, true], ['tr0', 22.5, 9.5, false], ['tr3', 19.6, 5.2, true]]) L.put(n, x, -0.15, h, { flip: fl, leaf: 0.3, contact: 0.7, gy: 0.0, dz: -0.3 });
    // (owner r15: no gap of background under the palm left of the station or between the big tree's roots: a dense bank of undergrowth along
    // the back of the platform's earth, both sides of the station, the trees' feet set in it)
    { const LB = W.layer(-3.02, { cap: 60, page: 2 }); lay(LB, ['trk2'], -34, 1.2, () => -0.95, 1.45, { seed: 51, step: 0.55, fixed: true }); lay(LB, ['trk2'], 12.8, 33, () => -0.9, 1.35, { seed: 53, step: 0.55, fixed: true }); }
    for (const [n, x, h, fl] of [['ud5', -5.6, 1.5, false], ['ud3', -3.6, 1.2, true], ['ud10', -1.6, 1.1, false], ['ud12', -7.4, 1.3, true]]) L.put(n, x, -0.35, h, { contact: 0.5, root: 0.04, leaf: 0.25, flip: fl, dz: 0.06 });
    // (ferns round the big trees' roots)
    for (const [n, x, h] of [['ud2', 21.4, 1.3], ['ud5', 23.6, 1.5], ['ud0', 18.9, 1.1], ['ud13', 19.9, 0.95], ['ud10', 20.7, 1.0], ['ud3', 22.4, 0.9], ['ud12', 24.7, 1.1], ['ud9', 25.6, 1.0], ['ud6', 26.5, 1.2]]) L.put(n, x, -0.3, h, { contact: 0.5, root: 0.04, leaf: 0.25, dz: 0.05 }); }

  // ================================================================ birds and marmosets in the trees along the railway (all perched on branches)
  // (owner r15: every perched bird grips a real branch of its tree: the big tree's two long side limbs, measured on its painting (u, v from its
  // top left), the bird's own grip row (PRA: from its foot up, a share of its height) on the limb's top; a scarlet macaw now and then preens
  // or leans out to squawk, a toucan tips its bill up)
  const perched = [];
  const PT_ = W.layer(-3.62, { cap: 30 });
  const PERCH = W.layer(-3.5, { cap: 40, dynamic: true, page: 2 });
  const PRA = { pr0: 0.565, pr1: 0.51, pr2: 0.5, pr3: 0.495, pr4: 0.27, pr5: 0.2, pr6: 0.38 }, PRH = { pr0: 0.9, pr1: 0.8, pr2: 0.5, pr3: 0.85, pr4: 0.55, pr5: 0.65, pr6: 0.36 };
  const LIMB = [[0.215, 0.418], [0.80, 0.392]];
  for (const [x, fl, set, lb] of [[30, false, ['pr0', 'pr1', 'pr2'], 1], [41, true, ['pr4', 'pr5'], 0], [47.5, false, ['pr6'], 0], [81, true, ['pr3'], 1], [88, true, ['pr0', 'pr2', 'pr1'], 0], [96, false, ['pr6'], 1], [104, false, ['pr4', 'pr5'], 1]]) {
    const gy = TERR(x) + 0.6, th = 11, tx = x + (fl ? -0.9 : 0.9), ty = gy - 0.3, tw = th * asp('tr0'); PT_.put('tr0', tx, ty, th, { flip: fl, leaf: 0.3, contact: 0.6, gy: gy + 0.02 });
    const [u, v] = LIMB[lb], bx = tx + (u - 0.5) * tw * (fl ? -1 : 1), by = ty + (1 - v) * th, bf = (u < 0.5) !== fl;
    perched.push({ i: PERCH.put(set[0], bx, by - PRA[set[0]] * PRH[set[0]], PRH[set[0]], { ay: 0, flip: bf }), x: bx, y: by, set, cur: set[0], fl: bf, t: R() * 6, nx: 2 + R() * 4 }); }
  const MARM = W.layer(-3.45, { cap: 8, dynamic: true });
  // blue morpho butterflies drifting over the undergrowth beside the line and by the terrace's flowers (wings beating: open, half, shut)
  const MO = W.layer(-1.4, { cap: 10, dynamic: true }), morphs = [];
  for (const [x, dy] of [[28, 1.4], [44, 2.0], [61, 1.6], [83, 2.2], [99, 1.5], [136, 1.2], [160, 1.6], [181, 1.3]]) morphs.push({ x, y0: (x < 125 ? RAIL(x) + 0.4 : TERY) + dy, i: MO.put('sm6', x, -99, 0.22, { ax: 0.5, ay: 0.5 }), ph: R() * 6 });
  const FB = { L: W.layer(-5, { cap: 6, dynamic: true, page: 2 }), ids: [] }; for (let j = 0; j < 5; j++) FB.ids.push(FB.L.put('bf8', 0, -99, 0.42, { ax: 0.5, ay: 0.5 }));
  // marmosets clinging to the trunks of big trees (each tree put in first, the marmoset on its bark in front of it)
  for (const x of [36, 84.5, 92]) PT_.put('tr0', x + 0.35, TERR(x) + 0.3, 9.5, { leaf: 0.3, contact: 0.6, gy: TERR(x) + 0.62 });
  const marmT = [[36, 3.0, 'sm4'], [84.5, 3.4, 'sm4'], [92, 2.8, 'sm4']].map(([x, dy, n]) => ({ x, y: TERR(x) + 0.6 + dy, n, i: MARM.put(n, x + 0.2, TERR(x) + 0.6 + dy, 0.5, { ay: 0, flip: false }) }));

  // ================================================================ the track: its viaduct over the gorge, the rails up the mountain
  // the viaduct (its own layer, behind the track bank: where the gorge's sides rise the bank buries the piers' feet)
  const VK = W.layer(-0.5, { cap: 120, page: 2 });
  // (one structure seen side on: arch spans 3 m wide between pier centres, each with its own stonework up to the rails at its lower end, so
  // the crown always shows under the deck pieces turned to the rails' slope; a pier shaft over every seam, stacked down to the gorge floor, its foot in the mist)
  { const SW = 3.0, DH = 0.62, floor = (x) => RAIL(x) - 0.28 - 10 * GDIP(x), xs = []; for (let x = VIA[0] + 0.5; x <= VIA[1] - 0.5; x += SW) xs.push(x);
    const AH = SW * (0.963 * 438) / (0.11 * 2800), PW = SW * 0.048 / 0.11, PH = PW * (0.62 * 438) / (0.04 * 2800), SH = PW * (0.38 * 438) / (0.04 * 2800);
    for (let k = 0; k < xs.length - 1; k++) { const a = xs[k], b = xs[k + 1], cx = (a + b) / 2, th = Math.atan((RAIL(b) - RAIL(a)) / SW), top = RAIL(a) - 0.06;
      VK.put('trkarch', cx, top - AH, AH, { w: SW * 1.01, ay: 0, root: 0 }); }
    for (const x of xs) { const t0 = RAIL(x) - 0.06 - DH / cos(0.29) - 0.1, f = floor(x) - 0.4; if (t0 - f < 0.5) continue; let y = t0 - PH; VK.put('trkpier', x, y, PH, { w: PW, ay: 0, root: 0 }); while (y > f) { y -= SH * 0.96; VK.put('trkshaft', x, y, SH, { w: PW, ay: 0, root: 0 }); } }
    for (let k = 0; k < xs.length - 1; k++) { const a = xs[k], b = xs[k + 1], cx = (a + b) / 2, th = Math.atan((RAIL(b) - RAIL(a)) / SW); VK.put('trkdeck', cx, RAIL(cx) - 0.06, DH, { w: SW * 1.04, ax: 0.5, ay: 1, rot: th, root: 0 }); }
    W.mist(-0.3, -1.2, 3.2, { range: [VIA[0] + 1, VIA[1] - 1], alpha: 0.55, scale: 0.05, speed: 0.012, glow: 0.3, tint: [1, 1, 0.98], fn: floor }); }
  // the earth bank rising from the track to the top station's platform, behind the rails (made before them: the rails draw over it)
  W.groundRidge({ floorX: 1, z: -1.6, fn: (x) => (x < CAR1 - 6.4 ? lerp(RAIL(x) - 0.7, TOPY, sstep(CAR1 - 24, CAR1 - 6.4, x)) : walkY(x)), x0: 88, x1: 126.5, step: 0.25, top: v3('#8a7a62'), bot: v3('#3a3026'), gradH: 2.4, gtex: W.tex.ground, ptex: W.tex.ground, gtexS: 0.36, gdark: 0.55, grain: 0.05, ns: 0.1, path: 0.2, crestAO: 0.2, edge: 0.05, slopeK: 0.5 });
  W.ridge({ z: -0.45, fn: (x) => RAIL(x) - 0.28 - 10 * GDIP(x) - 6 * sstep(119, 124, x), x0: 16, x1: 124, top: v3('#4a3a28'), bot: v3('#1e2a18'), gradH: 3, gtex: W.tex.ground, gtexS: 0.2, gdark: 0.55, grain: 0.06, ns: 0.05, slopeK: 0.5, edge: 0.25, crestAO: 0.3, mist: 0.1, mistH: 6 });
  const TRB = W.layer(-0.25, { cap: 200, page: 2 });
  // the stone viaduct (the gorge under it: its piers stand down in the jungle)
  // the rails: their top on the rail line
  // (owner r15: one continuous rack railway under the wheels from the valley station to the summit and over the viaduct: the painted
  // track (two rails, the rack between them, sleepers, the ballast bed) cut in 1.6 m pieces with soft ends, each turned to the rail's own
  // slope about its near rail, which runs on the rail line, so the wheels stand on it at every x)
  // (owner r15b: no visible joints: the painted track repeats every sleeper (PER: its period on the painting, ~81 px of 309, measured by
  // autocorrelation), so every piece is eight sleepers long and the pieces step on by six: where two overlap they show the same sleepers
  // and rack teeth in the same place, and the soft crossfade between them disappears)
  { const im = W.imgs.trk0, iw = im.width, ih = im.height, TH = 1.0, NR = 0.647, PER = 81.3 * iw / 2800, ph = 300, PL = TH * 8 * PER / ih * (309 / 309), pw = Math.round(ph * 8 * PER / ih);
    const cuts = [0, 1, 2, 3].map((k) => (40 * iw / 2800) + k * 8 * PER);
    cuts.forEach((sx, k) => W.def('trkP' + k, pw, ph, (c, w, h) => { c.drawImage(im, sx, 0, 8 * PER, ih, 0, 0, w, h); c.globalCompositeOperation = 'destination-out';
      for (const [x0, x1] of [[0, w * 0.25], [w, w * 0.75]]) { const gr = c.createLinearGradient(x0, 0, x1, 0); gr.addColorStop(0, 'rgba(0,0,0,1)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = gr; c.fillRect(Math.min(x0, x1), 0, Math.abs(x1 - x0), h); } }, 1, 2));
    const r2 = PT.rng(33); let k = 0;
    for (let x = -20, th = 0; x < CAR1 + 3.2; x += PL * 0.75 * cos(th)) { th = Math.atan(railSlope(x)); TRB.put('trkP' + ((k++ + ((r2() * 2) | 0)) % cuts.length), x, RAIL(x), TH, { ax: 0.5, ay: 1 - NR, rot: th, root: 0 }); } }
  // the bank of jungle along the track's near side (low: it never covers the windows)
  { const L = W.layer(1.6, { cap: 120, page: 2 }); lay(L, ['trk2'], 18, VIA[0] + 1, (x) => RAIL(x) - 2.2, 1.9, { seed: 35, step: 0.55, lean: true, clip: true }); lay(L, ['trk2'], VIA[1] - 1, 121, (x) => RAIL(x) - 2.2 - 3 * sstep(116, 124, x), 1.9, { seed: 36, step: 0.55, lean: true }); }
  // (plants standing on the gorge's sides where the bank slopes down to the viaduct, at both ends)
  { const L = W.layer(-0.4, { cap: 24 }), r2 = PT.rng(57), bank = (x) => RAIL(x) - 0.28 - 10 * GDIP(x);
    for (const [a, b] of [[VIA[0] - 1, VIA[0] + 5], [VIA[1] - 5, VIA[1] + 1]]) for (let x = a; x < b; x += 0.9 + r2() * 0.8) { const dpt = 10 * GDIP(x), h = Math.min(1.1 + r2() * 0.8, dpt * 0.7); if (dpt > 1.4) L.put(UND[(r2() * UND.length) | 0], x, bank(x) - 0.15, h, { root: 0.04, flip: r2() < 0.5, leaf: 0.25, contact: 0.4 }); } }

  // the canopy right under the flight: rows of crowns, the near ones passing close under the glider
  W.ridge({ z: -12.2, fn: (x) => LOWT(x) - 3.6 + 0.6 - 14 * sstep(388, 403, x), x0: RAMP1 + 12, x1: 404, top: v3('#2e4228'), bot: v3('#141e14'), gtex: W.tex.ground, gtexS: 0.08, gdark: 0.35, gradH: 6, fog: 0.08, grain: 0.06, ns: 0.03, mist: 0.06, mistH: 5 });
  { const L = W.layer(-12, { fog: 0.05, cap: 80, page: 4 }); lay(L, ['cg1'], RAMP1 - 6, 404, (x) => LOWT(x) - 3.6, 10.5, { seed: 25, step: 0.55, clip: true, bright: 0.9 }); }
  // (a middle row of crowns between the near row and the far one: without it the backdrop painting's own foreground slope showed between them
  // as a flat mauve band behind the pair)
  // (two more crown rows between the -12 row and the -7 row: from the glider's height the rows part by depth, and the -12.2 ridge's face showed
  // as a flat green strip between them; crowns now overlap crowns all the way down)
  { const L = W.layer(-10, { fog: 0.045, cap: 60, page: 4 }); lay(L, ['cg2', 'cg1'], RAMP1 + 4, 400, (x) => LOWT(x) - 5.2 - 12 * sstep(378, 396, x), 11, { seed: 28, step: 0.5, clip: true, bright: 0.92 }); }
  { const L = W.layer(-8.5, { fog: 0.04, cap: 60, page: 4 }); lay(L, ['cg1', 'cg2'], RAMP1 + 3, 398, (x) => LOWT(x) - 5.8 - 12 * sstep(378, 396, x), 11, { seed: 29, step: 0.5, clip: true, bright: 0.94 }); }
  W.ridge({ z: -7.2, fn: (x) => LOWT(x) - 2.6 + 2.6 + 0.4 * sin(x * 0.7) * sin(x * 0.19) - 22 * sstep(380, 396, x), x0: RAMP1, x1: 400, top: v3('#1e2c1a'), bot: v3('#121a10'), gtex: W.tex.ground, gtexS: 0.08, gdark: 0.7, gradH: 4, fog: 0.04, grain: 0.06, ns: 0.03 });
  { const L = W.layer(-7, { fog: 0.03, cap: 40, page: 4 }); lay(L, ['cg2', 'cg1'], RAMP1 + 2, 396, (x) => LOWT(x) - 4.2 - 12 * sstep(378, 396, x), 11, { seed: 26, step: 0.5, clip: true, bright: 0.95 }); }
  // (a row of single crowns over the join between the middle row's foot and the near ridge: no flat plane, no straight line)
  { const L = W.layer(-5, { fog: 0.02, cap: 70, page: 4 }), r2 = PT.rng(41); for (let x = RAMP1 + 8; x < 392; x += 1.9 + r2() * 1.6) L.put(['cr0', 'cr1', 'cr2', 'cr3', 'cr5', 'cr6', 'cr8'][(r2() * 7) | 0], x, LOWT(x) - 1.6 + r2() * 0.8, 6.6 + r2() * 2.2, { flip: r2() < 0.5, leaf: 0.25, root: 0 }); }
  // (the near row stands 2 m higher than before: its crowns overlap the middle row's foot, so no plane or far city shows between the rows)
  W.ridge({ z: -3.2, fn: (x) => LOWT(x) + 0.8 + 0.5 * sin(x * 0.9) * sin(x * 0.23) - 20 * sstep(378, 394, x), x0: RAMP1 + 12, x1: 398, top: v3('#22321e'), bot: v3('#121a10'), gtex: W.tex.ground, gtexS: 0.1, gdark: 0.5, gradH: 6, fog: 0.02, grain: 0.06, ns: 0.03 });
  { const L = W.layer(-3, { cap: 120, page: 4 }); lay(L, ['cg2'], RAMP1 - 4, 400, (x) => LOWT(x) + 0.6 - 2.1 * (1 - sstep(RAMP1 + 4, RAMP1 + 14, x)) - 12 * sstep(378, 396, x), 9.0, { seed: 27, step: 0.5, clip: true });
    const r2 = PT.rng(29); for (let x = RAMP1 + 14; x < 360; x += 4 + r2() * 6) { const n = ['cr0', 'cr1', 'cr2', 'cr3', 'cr5', 'cr6', 'cr8'][(r2() * 7) | 0], h = 5 + r2() * 2.5; L.put(n, x, LOWT(x) + 2.4 + r2() * 1.0, h, { flip: r2() < 0.5, leaf: 0.25, root: 0 }); } }
  // the city at the foot of the hills, under the end of the flight (its lights come on as the glider passes over: CITYL), the sea behind the beach
  // (owner r15: one sea, the bay's own lavender, from the far swell up to the horizon down to the wash on the sand: three painted strips at
  // three depths, the breakers rolling and the wash running up and back; surfers on the faces of real waves)
  const SEA = { far: W.layer(-13, { fog: 0, cap: 12, page: 8 }), roll: W.layer(-10, { fog: 0, cap: 24, dynamic: true, page: 8 }), surf: W.layer(-9.9, { cap: 6, dynamic: true, page: 8 }), wash: W.layer(-7, { cap: 28, dynamic: true, page: 8 }), ri: [], wi: [] };
  // (lead r15b: no separate far strip: its soft painted swell read as a haze band; the backdrop's own bay is the far sea, the breakers' calm
  // upper water rises to meet it and hides the join)
  for (let x = 372, k = 0; x < LEN + 50; x += 4.0 * asp('se1') * 0.72, k++) SEA.ri.push({ i: SEA.roll.put('se1', x, -99, 4.0, { ay: 0, flip: k % 2 === 1 }), x, k });
  for (let x = 372, k = 0; x < LEN + 50; x += 1.7 * asp('se2') * 0.72, k++) SEA.wi.push({ i: SEA.wash.put('se2', x, -99, 1.7, { ay: 0, flip: k % 2 === 0 }), x, k });
  // the surfers: two riding the faces of their waves along the breakers, a boy on a bodyboard in the white water, one sitting on his board
  // out beyond them, one paddling out (x: where it starts, v: m/s, h: the painting's height, y: its foot)
  const surf = [{ n: 'sf0s', x: 446, v: 0.9, h: 2.9, y: -1.25, r: [438, 476] }, { n: 'sf1s', x: 462, v: 0.75, h: 2.8, y: -1.2, r: [442, 478] }, { n: 'sf2s', x: 454, v: 0.5, h: 1.9, y: -1.3, r: [444, 472] }];
  // (owner r15d: the sitting and paddling surfers are gone: out beyond the breakers their squares of painted water floated on the open sea)
  for (const u of surf) u.i = SEA.surf.put(u.n, u.x, -99, u.h, { ax: 0.5, ay: 0, alpha: 0 });
  W.def('kline', 16, 4, (c, w, h) => { c.fillStyle = 'rgba(40,30,30,0.75)'; c.fillRect(0, 1, w, 2); }, 1, 7);
  W.def('fball', 48, 48, (c, w, h) => { c.fillStyle = '#f6f2ea'; c.beginPath(); c.arc(24, 24, 21, 0, 7); c.fill(); c.fillStyle = '#2a2a2e'; for (const [x, y, r] of [[24, 24, 7], [10, 15, 5], [38, 15, 5], [13, 37, 5], [35, 37, 5]]) { c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); } c.strokeStyle = 'rgba(0,0,0,.35)'; c.lineWidth = 2; c.beginPath(); c.arc(24, 24, 21, 0, 7); c.stroke(); }, 1, 7);
  const SKY = W.layer(-6, { cap: 6, dynamic: true, page: 7 });
  const gulls = [0, 1, 2].map((k) => ({ i: SKY.put('sk7', 0, -99, 0.42, { ax: 0.5, ay: 0.5 }), cx: 446 + k * 8, cy: 5.5 + k * 1.2, r: 5 + k * 1.5, w: 0.25 + k * 0.06, ph: k * 2.1 }));
  // (trees along the avenue where the canopy's ridges drop away to the beach: no straight ridge end shows)
  { const L = W.layer(-2.9, { cap: 16, page: 4 }), r2 = PT.rng(43); for (let x = 379; x < 405; x += 2.2 + r2() * 1.4) L.put(['cr0', 'cr2', 'cr3', 'cr6', 'cr8'][(r2() * 5) | 0], x, Math.max(0, LOWT(x)) - 0.6, 5.5 + r2() * 1.6, { flip: r2() < 0.5, leaf: 0.25, root: 0.02 }); }
  // (dry sand runs back to the waterline at the depth where the beach's people and things stand)
  { const r = W.groundRidge({ floorX: 1, z: -5.2, fn: () => 0.0, x0: 340, x1: LEN + 40, step: 0.5, top: v3('#d8b88a'), bot: v3('#7a5a40'), gradH: 1.2, gtex: W.tex.sand, ptex: W.tex.sand, gtexS: 0.3, gdark: 0.6, grain: 0.05, ns: 0.1, path: 0, crestAO: 0.1, edge: 0.05, slopeK: 0.3 }); }
  // (owner r15: the beach rebuilt: big props fewer and smaller, nothing standing in front of anyone it should be behind; from the landing:
  // surfboards, a capoeira game with its berimbau player and a ring of people sitting on the sand watching, the coconut seller in the open
  // with his cart, a corn seller, children at a sand castle, an old couple walking barefoot, a girl running with her kite, a lifeguard on his
  // chair, a little dog digging; two lads passing a ball at the far end; every adult at or above the camper's height for his depth)
  const BK = W.layer(-3.6, { cap: 12, page: 6 });
  for (const [n, x, h, fl] of [['bb0', 471.5, 3.1, false], ['bb2', 425, 6, true], ['bb2', 478.5, 6.4, false]]) BK.put(n, x, -0.06, h, { contact: 0.6, root: 0.04, flip: fl });
  const FV = W.layer(-3.2, { cap: 8, dynamic: true, page: 7 });
  const fvA = new Fig(W, FV, ['pf10', 'pf9'], 2.06, 468.0, -0.04, { dz: 0 }), fvB = new Fig(W, FV, ['pf10', 'pf9'], 2.06, 473.4, -0.04, { dz: 0.01, flip: true }), ballI = FV.put('fball', 0, -99, 0.24, { ax: 0.5, ay: 0.5 });
  let LIFE;try{__nexoraSrc.reg('god',function(){return LIFE;},function(v){LIFE=/*nexora*/v;},'LIFE');}catch(e){}LIFE=W.layer(-2.8, { cap: 24, dynamic: true, page: 8 });
  const lp = (n, x, h, o = {}) => LIFE.put(n, x, -0.05, h, Object.assign({ ax: (W.man.meta[n] || { foot: 0.5 }).foot, ay: 0, contact: 0.55, root: 0.03 }, o));
  const capo = { a: lp('bl0', 449.6, 1.95), b: lp('bl1', 451.3, 1.55, { flip: true }), g: lp('bl2', 452.9, 2.2, { flip: true }) };
  lp('bl9', 463.6, 2.75, { flip: true });
  const corn = { i: lp('bl7', 458.5, 2.3, { flip: false }), x: 458.5, v: -0.32, ph: 0 };
  const old2 = { i: lp('bl4', 466, 2.2, { flip: true }), x: 466, v: -0.38 };
  const NEAR = W.layer(-1.7, { cap: 16, dynamic: true, page: 8 });
  const np = (n, x, h, o = {}) => NEAR.put(n, x, -0.05, h, Object.assign({ ax: (W.man.meta[n] || { foot: 0.5 }).foot, ay: 0, contact: 0.55, root: 0.03 }, o));
  const kid = { i: np('bl5', 454, 1.25, {}), x: 454, v: 0.9, k: NEAR.put('bl6', 454, -99, 0.85, { ax: 0.5, ay: 0.5 }) };
  const KL = NEAR.put('kline', 0, -99, 0.025, { ax: 0, ay: 0.5, w: 1 });
  np('bl3', 461.0, 1.05); np('bl10', 443.4, 0.62);
  { const L = W.layer(-2.3, { cap: 8, page: 6 }); for (const [n, x, h, fl] of [['bb5', 444.6, 1.9, false], ['bb4', 446.9, 1.35, true], ['bb1', 456.6, 2.3, false], ['bb10', 457.6, 1.0, true]]) L.put(n, x, -0.06, h, { contact: n === 'bb1' ? 0.4 : 0.7, root: 0.04, flip: fl }); }
  // (the watchers sit in front of the capoeira, to its right: none of the players stands in front of them)
  { const L = W.layer(-2.0, { cap: 4, page: 6 }); L.put('bb6', 454.4, -0.06, 1.0, { contact: 0.3, root: 0.04 }); }
  const vend = { L: W.layer(-1.95, { cap: 2, dynamic: true, page: 7 }), x: 445.0, v: 0.4, ph: 0 }; vend.i = vend.L.put('pf11', 445.0, -0.04, 2.38, { ax: (W.man.meta.pf11 || { foot: 0.5 }).foot, ay: 0 });
  // (its second ground along x: on the ridge's own uniforms; gtex2 in the options would switch on the thaw mask instead)
  { const r = W.groundRidge({ floorX: 1, z: -1.6, fn: (x) => Math.max(0, LOWT(x)), x0: 336, x1: LEN + 30, step: 0.25, top: v3('#d8b88a'), bot: v3('#7a5a40'), gradH: 2.4, gtex: W.tex.ground, xBlend: [398, 410], ptex: W.tex.sand, gtexS: 0.3, gdark: 0.6, grain: 0.05, ns: 0.1, path: 0, crestAO: 0.12, edge: 0.05, slopeK: 0.3 }); r.u.uGTex2.value = W.tex.sand; r.u.uPTex2.value = W.tex.sand; }
  // the promenade where the city meets the beach: its wave-mosaic pavement, palms and old lamps; then the beach life at dusk
  { const L = W.layer(-2.6, { cap: 40, page: 6 }); lay(L, ['sh0'], 388, 425.4, (x) => Math.max(0, LOWT(x)) - 0.55, 0.62, { seed: 69, step: 0.82, noflip: true, fixed: true, lean: true, clip: true });
    for (const [n, x, h] of [['sh5', 398.5, 6.2], ['sh2', 403, 3.4], ['sh6', 407.5, 5.8], ['sh3', 412, 3.4], ['sh5', 416.5, 6.4], ['sh6', 424.6, 6.0]]) L.put(n, x, Math.max(0, LOWT(x)) - 0.08, h, { contact: 0.6, root: 0.03, flip: x > 410 }); }

  // ================================================================ the summit: the statue (behind everything on the terrace), the terrace
  // the terrace's far edge (rock and jungle falling away to the bay), the balustrade in the open spans either side of the statue
  { const L = W.layer(-3.2, { cap: 40, page: 3 });
    // (owner r15: from the terrace's own start: before it the strip hung over the slope with the sky under it)
    lay(L, ['ter2'], TER0 - 2.5, TER1 + 14, (x) => walkY(x) - 1.5, 1.8, { seed: 41, step: 0.6, leaf: 0.2 });
    // (whole pieces only, one unbroken run along the terrace: the statue stands far off behind it on its own summit)
  }
  // (owner r15b: getting off the train, nothing shows behind the climb: the terrace's stone wall runs on down behind it to the platform)
  { const L = W.layer(-2.35, { cap: 12, page: 3 }), h = 2.2, w = h * asp('ter1'); for (let x = 121.5 + w / 2; x < TER0 + w / 2; x += 0.9 * w) L.put('ter1', x, TERY - 2.15, h, { ay: 0, root: 0 }); }
  // (owner r15: the paving runs on back to the balustrade, and the balustrade stands on it, just behind the terrace's back row of people:
  // no strip of plants under its foot)
  { const r = W.groundRidge({ floorX: 1, z: -2.25, fn: (x) => walkY(x), x0: TER0 - 1.5, x1: TER1 + 1.0, step: 0.25, top: v3('#8a7a62'), bot: v3('#3a3026'), gradH: 2.4, gtex: W.tex.ground, ptex: W.tex.ground, xBlend: [126, 131], gtexS: 0.36, gdark: 0.55, grain: 0.05, ns: 0.1, path: 0, crestAO: 0.25, edge: 0.05, slopeK: 0.5 }); r.u.uGTex2.value = W.tex.paving; r.u.uPTex2.value = W.tex.paving;
    const L = W.layer(-2.28, { cap: 40, page: 3 });
    const bw = 1.05 * asp('ter0'); for (const [a, b] of [[TER0 - 1, TER1 + 0.8]]) { const n = Math.max(1, Math.floor((b - a) / (bw * 0.94))); for (let k = 0; k < n; k++) L.put('ter0', a + bw * 0.94 * k + bw / 2, TERY - 0.02, 1.05, { ay: 0, root: 0 }); } }
  // the terrace floor and the ground everywhere we walk
  // (its second ground along x: on the ridge's own uniforms; gtex2 in the options would switch on the thaw mask instead)
  // (past the platform's end it runs on under the start of the climb, just behind the rails, and sinks away behind the near bank: no cut end)
  { const r = W.groundRidge({ floorX: 1, z: -1.6, fn: (x) => lerp(0, RAIL(x) + 0.25, sstep(21, 27, x)) - 4 * sstep(33, 40, x), x0: -40, x1: 27, step: 0.25, xBlend: [126, 131], top: v3('#8a7a62'), bot: v3('#3a3026'), gradH: 2.4, gtex: W.tex.ground, ptex: W.tex.ground, gtexS: 0.36, gdark: 0.55, grain: 0.05, ns: 0.1, path: 0.2, crestAO: 0.2, edge: 0.05, slopeK: 0.5 }); r.u.uGTex2.value = W.tex.paving; r.u.uPTex2.value = W.tex.paving; }
  // (owner r15 / lead: the floor is laid slope-exact only where the camera looks down on it; where the climb's bank rises above the lens the
  // camera's rays never meet it, so from the platform's end on the bank is an upright painted face of the same earth)
  W.ridge({ z: -1.6, fn: (x) => lerp(0, RAIL(x) + 0.25, sstep(21, 27, x)) - 4 * sstep(33, 40, x), x0: 25.5, x1: 40, top: v3('#7a5a3a'), bot: v3('#3a2a1c'), gradH: 2.4, gtex: W.tex.ground, gtexS: 0.3, gdark: 0.55, grain: 0.05, ns: 0.08, slopeK: 0.5, edge: 0.12, crestAO: 0.25 });
  // (its second ground along x: on the ridge's own uniforms; gtex2 in the options would switch on the thaw mask instead)
  // (left of the platform an earth bank rises from the track's bank to the platform's top: no cut block in the sky)
  { const r = W.groundRidge({ floorX: 1, z: -1.6, fn: (x) => walkY(x), x0: 124, x1: TER1 + 1.2, step: 0.25, top: v3('#8a7a62'), bot: v3('#3a3026'), gradH: 2.4, gtex: W.tex.ground, ptex: W.tex.ground, xBlend: [126, 131], gtexS: 0.36, gdark: 0.55, grain: 0.05, ns: 0.1, path: 0.2, crestAO: 0.2, edge: 0.05, slopeK: 0.5 }); r.u.uGTex2.value = W.tex.paving; r.u.uPTex2.value = W.tex.paving; }
  // the jungle path from the terrace to the ramp: plain earth
  // (past the path's end it runs on under the ramp's platform and falls away down the hillside into the canopy below the flight)
  const hill = (x) => { const e = RAMP0 - 0.23 * RPW + 0.6; return x < e ? walkY(x) : lerp(walkY(e) - 3.3 * sstep(e, e + 6, x), LOWT(x) - 1.2, sstep(e + 7, e + 20, x)) - 30 * sstep(e + 17, e + 23, x); };
  W.groundRidge({ floorX: 1, z: -1.6, fn: hill, x0: TER1 + 0.6, x1: RAMP0 + 24, step: 0.25, top: v3('#8a7a62'), bot: v3('#3a3026'), gradH: 2.4, gtex: W.tex.ground, ptex: W.tex.ground, gtexS: 0.36, gdark: 0.55, grain: 0.05, ns: 0.1, path: 0.2, crestAO: 0.2, edge: 0.05, slopeK: 0.5 });
  // an earth bank behind the platform's end, just in front of the big station trees: their roots end in soil, not in the valley's haze
  W.ridge({ z: -3.15, fn: (x) => 0.14 + 0.08 * sin(x * 1.3) - 1.6 * (1 - sstep(16.5, 18.5, x)), x0: 16.5, x1: 31, top: v3('#4a3a26'), bot: v3('#2a2418'), gradH: 1.5, gtex: W.tex.ground, gtexS: 0.3, gdark: 0.5, grain: 0.06, ns: 0.05, edge: 0.2, crestAO: 0.3 });
  // undergrowth and rocks on the valley floor's rise under the start of the climb (it read as a bare mound)
  { const L = W.layer(-1.45, { cap: 40 }), r2 = PT.rng(83), vf = (x) => lerp(0, RAIL(x) + 0.25, sstep(21, 27, x)) - 4 * sstep(33, 40, x);
    for (let x = 23.5; x < 37; x += 1.1 + r2() * 1.3) { const rock = r2() < 0.25; L.put(rock ? ROCK[(r2() * ROCK.length) | 0] : UND[(r2() * UND.length) | 0], x, vf(x) - 0.12, rock ? 0.5 + r2() * 0.4 : 0.9 + r2() * 0.8, { contact: 0.5, root: 0.04, flip: r2() < 0.5, leaf: 0.25 }); } }
  // undergrowth on the top station's bank and down the hillside under the ramp (so neither reads as bare earth)
  { const L = W.layer(-1.35, { cap: 60 }), r2 = PT.rng(77), bank = (x) => lerp(RAIL(x) - 0.7, TOPY, sstep(CAR1 - 24, CAR1 - 6.4, x));
    // (planting over the join where the terrace's paving meets the earth path)
    for (const x of [TER1 + 0.2, TER1 + 1.1]) L.put(UND[(r2() * UND.length) | 0], x, walkY(x) - 0.12, 1.0 + r2() * 0.4, { root: 0.04, flip: r2() < 0.5, leaf: 0.25 });
    for (const x of [96.5, 98.6, 100.4, 102.5, 104.5, 105.9, 107.2, 108.5, 109.6, 110.8, 111.8, 112.8, 113.6]) { const rock = r2() < 0.22; L.put(rock ? ROCK[(r2() * ROCK.length) | 0] : UND[(r2() * UND.length) | 0], x, bank(x) - 0.08, rock ? 0.5 + r2() * 0.4 : 1.0 + r2() * 0.8, { contact: 0.5, root: 0.04, flip: r2() < 0.5, leaf: 0.25 }); }
    const LC = W.layer(-1.3, { cap: 20, page: 4 });
    for (let x = RAMP0 - 2; x < RAMP0 + 24; x += 1.6 + r2() * 1.6) { if (x < RAMP0 + 6) L.put(UND[(r2() * UND.length) | 0], x, hill(x) - 0.15, 1.3 + r2() * 0.8, { flip: r2() < 0.5, leaf: 0.25, root: 0.03 }); else LC.put(['cr0', 'cr2', 'cr3', 'cr6', 'cr8'][(r2() * 5) | 0], x, hill(x) - 0.4, 3.2 + r2() * 1.6, { flip: r2() < 0.5, leaf: 0.25, root: 0.03 }); } }
  // (owner r15b: a painted flight of stone steps with its balustrade climbs from the top platform to the terrace)
  { const L = W.layer(-1.05, { cap: 4, page: 3 }), h = 3.41; L.put('stb1', 125.0 + 0.5 * h * asp('stb1'), TOPY - 0.1 * h, h, { ay: 0, root: 0, contact: 0.5, gy: TOPY + 0.02 }); }
  // the terrace's front wall (its cap at the walkers' feet)
  // (whole pieces of one height on one base, overlapping a tenth; the last one set to end at the terrace's end, so the wall never runs on past it)
  // (owner r15c: and it runs on down out of the frame's bottom, course under course, behind its own foot planting: no bare ground under it)
  { const L = W.layer(0.6, { cap: 140, page: 3 }), h = 2.2, w = h * asp('ter1'), a = TER0 - 2, b = TER1 + 1.2, n = Math.max(1, Math.ceil((b - a - w) / (0.9 * w)) + 1), hb = h * 0.42;
    for (let r = 0; r < 9; r++) for (let k = 0; k < n; k++) { const cx = (k === n - 1 ? b - w / 2 : a + w / 2 + k * 0.9 * w) - (r % 2) * 0.37 * w * (k === n - 1 ? 0 : 1); L.put('ter1B', cx, TERY - 2.15 + 0.35 - (r + 1) * hb * 0.97, hb, { ay: 0, root: 0, flip: (r + k) % 2 === 1 }); }
    for (let k = 0; k < n; k++) { const cx = k === n - 1 ? b - w / 2 : a + w / 2 + k * 0.9 * w; L.put('ter1', cx, TERY - 2.15, h, { ay: 0, root: 0 }); } }

  // ================================================================ the summit's life
  // (the kiosk's keeper stands beside her stall, a little nearer)
  const TL = W.layer(-1.9, { cap: 64, dynamic: true, page: 3 });
  // the kiosk and its keeper (she stands behind the counter); a lamp and the viewer by the balustrade
  // (its cabinet stands on the paving: its foot just behind the floor's edge)
  TL.put('stb2', KIOSKX, TERY - 0.22, 2.7, { contact: 0.9, root: 0.02 });
  TL.put('stb3', KIOSKX + 3.0, TERY - 0.04, 3.2, { contact: 0.5, root: 0.02 }); TL.put('stb3', STATX - 10.5, TERY - 0.04, 3.2, { contact: 0.5, root: 0.02, flip: true });
  TL.put('stb4', 184.5, TERY - 0.04, 1.35, { contact: 0.7, root: 0.02 }); TL.put('stb6', 135.6, TERY - 0.04, 1.5, { contact: 0.8, root: 0.02 });
  const KPL = W.layer(-1.7, { cap: 12, dynamic: true, page: 3 });
  const lady = new Fig(W, KPL, ['pb3', 'pb4', 'pb5', 'pb6'], 2.16, KIOSKX - 1.75, TERY - 0.14, { flip: false });
  const busk = new Fig(W, TL, ['pb0', 'pb1', 'pb2'], 2.12, BUSKX, TERY - 0.14, { dz: 0.4, breath: 0.006 });
  const tour = [new Fig(W, TL, ['pa0'], 2.04, 168.8, TERY - 0.14, { dz: 0.2 }), new Fig(W, TL, ['pa1'], 2.03, 171.4, TERY - 0.14, { dz: 0.3, flip: true }),
    new Fig(W, TL, ['pa6'], 1.98, 175.4, TERY - 0.14, { dz: 0.1 }), new Fig(W, TL, ['pa7'], 1.9, 182.6, TERY - 0.14, { dz: 0.25 }), new Fig(W, TL, ['pa5'], 2.06, 134.6, TERY - 0.14, { dz: 0.35, flip: true })];
  // Grandpa's line come true: three tourists with their arms out like the statue behind them, a friend crouching for the photo; a guide with
  // his little flag; a dad and his boy with a red balloon; a couple's selfie
  const pose = [new Fig(W, TL, ['pe0'], 2.12, 141.0, TERY - 0.14, { dz: 0.3 }), new Fig(W, TL, ['pe2'], 1.42, 142.5, TERY - 0.14, { dz: 0.35 }), new Fig(W, TL, ['pe1'], 2.06, 144.75, TERY - 0.14, { dz: 0.3 }),
    new Fig(W, TL, ['pe3'], 1.56, 146.9, TERY - 0.14, { dz: 0.4, flip: true }), new Fig(W, TL, ['pe4'], 2.1, 137.6, TERY - 0.14, { dz: 0.2 }), new Fig(W, TL, ['pe5'], 2.14, 152.4, TERY - 0.14, { dz: 0.25 })];
  W.def('bstr', 8, 4, (c, w, h) => { c.fillStyle = 'rgba(250,245,235,0.9)'; c.fillRect(0, 1, w, 2); }, 1, 3);
  const TLD = W.layer(-1.6, { cap: 10, dynamic: true, page: 3 }), bstI = TLD.put('bstr', 0, -99, 0.012, { ax: 0, ay: 0.5, w: 1 }), balI = TLD.put('pe6', 0, -99, 1.1, { ax: 0.5, ay: 0 });
  // pigeons pecking on the paving; Moss or the camper comes close and they clatter up and away over the balustrade
  const pigs = [[153.6, 0.6], [154.4, 0.75], [155.1, 0.55], [183.4, 0.65]].map(([x, d]) => ({ x0: x, x, y: TERY, d, st: 0, t: R() * 3, i: TLD.put('pe8', x, TERY, 0.3, { ax: 0.5, ay: 0 }) }));
  const old = new Fig(W, TL, ['pa2', 'pa3', 'pa4'], 2.12, HATX, TERY - 0.14, { dz: 0.5, flip: true });
  const HATL = W.layer(-1.35, { cap: 2, dynamic: true, page: 3 }), hatI = HATL.put('bt1', 0, -99, 0.3, { ax: 0.5, ay: 0.5 });
  const SNK = W.layer(-1.0, { cap: 4, dynamic: true, page: 3 }), snkI = SNK.put('bt0', 0, -99, 0.15, { ax: 0.5, ay: 0.5, alpha: 0 });
  const MK = W.layer(-1.5, { cap: 2, dynamic: true }), mkI = MK.put('sm1', 0, -99, 0.42, { ax: 0.5, ay: 0, alpha: 0 });

  // ================================================================ the ramp, the instructor, the glider
  // at the ramp: a pilot folding his glider on the path, a second instructor squinting up at the windsock, a flyer in his harness waiting his
  // turn (in front of the path's ridge, standing on its top; made before the ramp, left of its painting)
  // (owner r15: both on the open earth just behind the walk, out of the bushes on the crest; the floor under them is laid slope-exact)
  { const L = W.layer(-0.8, { cap: 8, page: 7 }); const p = (n, x, h, fl) => L.put(n, x, walkY(x) - 0.03, h, { ax: (W.man.meta[n] || { foot: 0.5 }).foot, ay: 0, flip: fl, root: 0.02, contact: 0.6, gy: walkY(x) + 0.02 });
    p('pf4', RAMP0 - 7.6, 1.25, false); p('pf5', RAMP0 - 4.4, 2.26, false); }
  const RL = W.layer(-1.1, { cap: 20, dynamic: true, page: 3 });
  // (the windsock by the ramp; no thatched hut: from every camera on the walk-up the statue's foot sat on its roof)
  { const L = W.layer(-2.2, { cap: 10, page: 3 }); L.put('rp2', RAMP0 - 2.6, walkY(RAMP0 - 2.6) - 0.04, 3.4, { contact: 0.3, root: 0.02 }); L.put('rp5', RAMP0 - 9.5, walkY(RAMP0 - 9.5) - 0.3, 1.8, { contact: 0.7, root: 0.1 }); }
  // the ramp: its deck carries the walkers from RAMP0 to RAMP1 (measured on rp0: the deck's top runs from 0.33 up the painting at its left to 0.05 at its right end)
  RL.put('rp0', RAMP0 - 0.28 * RPW + RPW / 2, RAMPY0 - 0.66 * RPH, RPH, { root: 0 });
  // the macaws that fly with the glider, beyond it (made before it, so its sail hides the ones behind it): behind its tail and ahead of its nose
  const FLOCK = W.layer(-0.6, { cap: 16, dynamic: true, page: 2 });
  const flock = []; for (let k = 0; k < 7; k++) flock.push({ i: FLOCK.put('mc0', 0, -99, 0.9, { ax: 0.5, ay: 0.5 }), sp: ['r', 'r', 'b', 'r', 't', 'b', 'g'][k], ph: R() * 6, dx: [-5.6, -4.7, -6.4, 2.9, 3.8, 4.8, -7.2][k], dy: [1.0, 2.4, 0.4, 1.6, 0.6, 2.8, 1.8][k], z: 0, k: 0.85 + R() * 0.3 });
  // (owner r15f: more birds where he marked them, as seen in the close flight frame: a second toucan low left over the canopy, three scarlet
  // ibises high in the middle of the sky, a hyacinth macaw high on the right and another low in the canopy under the pair)
  // (owner v22: the top ibis flew into the one under it: it is gone; its random draws are still taken, so every other bird keeps its phase)
  for (const [sp, dx, dy] of [['t', -4.1, -0.5], ['i', 0.2, 3.05], ['i', -0.8, 2.7], ['i', 1.2, 2.6], ['h', 3.1, 3.6], ['h', -2.0, -1.9]]) { if (sp === 'i' && dy > 3) { R(); R(); continue; }
    flock.push({ i: FLOCK.put('mc0', 0, -99, 0.9, { ax: 0.5, ay: 0.5 }), sp, ph: R() * 6, dx, dy, z: 0, k: 0.9 + R() * 0.2 }); }
  const GL = W.layer(-0.15, { cap: 6, dynamic: true, page: 4 });
  const GLW = 5.8, GLH = GLW / asp('glider');
  // (owner r15: the painting's nose is on its left, so it flew tail first; the glider is drawn mirrored, nose ahead, and every point on it
  // is the painting's point mirrored: GK0.. are measured on the painting, GK.. on the mirrored sprite)
  const GK0 = [0.306, 0.357], GB0 = [0.301, 0.975], GBL0 = [0.211, 0.978], GBR0 = [0.392, 0.972];   // the keel's hang point, the base bar's middle and ends (fractions of the painting)
  const MXF = (f) => [1 - f[0], f[1]], GK = MXF(GK0), GB = MXF(GB0), GBL = MXF(GBL0), GBR = MXF(GBR0);
  { const im = W.imgs.glider, ph = 820, pw = Math.round(im.width * ph / im.height);
    W.def('gliderM', pw, ph, (c, w, h) => { c.save(); c.translate(w, 0); c.scale(-1, 1); c.drawImage(im, 0, 0, w, h); c.restore(); }, 1, 4); }
  const glI = GL.put('gliderM', 0, -99, GLH, { ax: GK[0], ay: 1 - GK[1], root: 0 });
  // the hang strap (keel to harness) and Moss's tether (his harness to the camper's): painted rope pieces drawn as thin lines
  // the hang strap (keel to the harness) and Moss's tether (his harness to the camper's): webbing, drawn over the camper where it meets him
  const web = (c, w, h, a, b, e) => { const gr = c.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, a); gr.addColorStop(0.5, b); gr.addColorStop(1, e); c.fillStyle = gr; c.fillRect(0, 1, w, h - 2); c.fillStyle = 'rgba(255,255,255,0.18)'; for (let x = 2; x < w; x += 6) c.fillRect(x, 2, 3, 1); };
  W.def('strap', 64, 10, (c, w, h) => web(c, w, h, '#5a78a8', '#2e4470', '#1a2848'), 1, 4);
  W.def('tether', 64, 10, (c, w, h) => web(c, w, h, '#6aa8ff', '#2a64d8', '#163a8a'), 1, 4);
  const STR = W.layer(-0.1, { cap: 3, dynamic: true, page: 4 }), strI = STR.put('strap', 0, -99, 0.07, { ax: 0, ay: 0.5, w: 1 });
  W.def('ringM', 40, 40, (c, w, h) => { c.lineWidth = 7; c.strokeStyle = '#3a3a40'; c.beginPath(); c.arc(w / 2, h / 2, 13, 0, 7); c.stroke(); c.lineWidth = 4; c.strokeStyle = '#d8dce4'; c.beginPath(); c.arc(w / 2, h / 2, 13, 3.6, 6.6); c.stroke(); }, 1, 4);
  const TET = W.layer(-0.09, { cap: 8, dynamic: true, page: 4 }), tetS = [0, 1, 2, 3, 4, 5].map(() => TET.put('tether', 0, -99, 0.035, { ax: 0, ay: 0.5, w: 1 })), tetR = [0, 1].map(() => TET.put('ringM', 0, -99, 0.075, { ax: 0.5, ay: 0.5 }));

  // ================================================================ the flight's world: the city's edge, the beach, the sea, the great dome
  // the conductor on the valley platform
  // the valley platform's passengers: a mother and her little girl waiting, a fruit seller, a cat on the bench
  const PSL = W.layer(-0.9, { cap: 6, dynamic: true, page: 7 });
  const pax0 = [new Fig(W, PSL, ['pf0'], 1.9, 1.1, 0, { dz: 0 }), new Fig(W, PSL, ['pf2'], 0.42, BENCHX, BENCHY, { dz: -0.1, shadow: false })];
  const cond = new Fig(W, W.layer(-0.8, { cap: 8, dynamic: true, page: 2 }), ['pc0', 'pc1', 'pc2', 'pc3'], 1.96, 7.0, 0, { dz: 0 });

  // ================================================================ the actors: the carriage's inside, the riders, its near side
  const CBK = W.layer(-0.06, { cap: 12, dynamic: true, page: 2 });
  const carBi = CBK.put('trainIn', CAR0, 0, CARH, { ax: 0.5, ay: 0, root: 0 });
  const doorI = CBK.put('trainDoor', 0, -99, (DOOR[3] - DOOR[2]) * CARH, { ax: 0, ay: 0, root: 0 });
  // people at the other windows (seated: their seat on the carriage floor; the near wall hides their legs)
  const PAX = [['pd0', 0.362, 1.28, false], ['pd2', 0.235, 1.0, false], ['pd5', 0.742, 1.22, false]].map(([n, u, h, fl]) => ({ n, u, h, i: CBK.put(n, 0, -99, h, { ax: M(n).foot, ay: 0 }) }));
  W.actors();
  STR.s.mesh.renderOrder = W.camperS.mesh.renderOrder + 0.3;   // (the straps meet the camper's back on top of him, under Moss)
  TET.s.mesh.renderOrder = W.dogFront.mesh.renderOrder + 0.15;   // (Moss's tether runs over his flank from the ring on his back)
  // the instructor stands on the far side of the camper, at his back (she buckles Moss's harness to his pack from there): drawn behind
  // him, so Moss on the pack stays in full view while she works
  const INL = W.layer(-0.35, { cap: 8, dynamic: true, page: 2 });
  // (she stands at the camper's back, close enough that her hands meet the harness on his pack)
  const IX = GX0 - 1.38;
  const instr = new Fig(W, INL, ['pc4', 'pc5', 'pc6', 'pc7'], 1.68 * ISC, IX, walkY(IX), { dz: 0 });
  // the rigged instructor (the painted one stays hidden once she has loaded); her clip follows the painted pose the story asks for
  const IZ = INL.z, ISH = INL.put('shadow', IX, walkY(IX) + 0.02, 0.12 * ISC, { w: 0.85 * ISC, ay: 0.5, mode: 3, alpha: 0, dz: -0.01 });
  const iSp = W.keep(new Sprites(null, 1, true, null)); W.add(iSp.mesh);
  INL.s.mesh.renderOrder = iSp.mesh.renderOrder = W.camperS.mesh.renderOrder - 0.25;
  iSp.add({ u0: 0, v0: 0, u1: 1, v1: 1, aspect: (IF[1] - IF[0]) / (IF[3] - IF[2]) }, IX, -99, IZ, IF[3] - IF[2], { alpha: 0, mode: 3 });
  let IG;try{__nexoraSrc.regObj(function(){return IG;},'IG');}catch(e){}IG={ gd: null };
  loadInstr(W).then((r) => { if (W.disposed || !r) return; try { const Cls = instrClass(r.C3); IG.gd = new Cls(r.src); iSp.mat.uniforms.uTex.value = IG.gd.tex; W.keep({ dispose: () => IG.gd && IG.gd.dispose() }); instr.a = 0; } catch (e) { console.warn('rio: instructor failed', e); } });
  W.ticks.push((S, dt) => { if (!IG.gd) return; const y = walkY(IX);
    IG.gd.update({ dt, clip: { pc4: 'idle', pc5: 'buckle', pc6: 'cheer', pc7: 'wave' }[instr.cur] || 'idle' }); IG.gd.setWorld(IX, y, IZ, 1);
    // (during the buckle she leans in from her feet toward the pack, ~14 deg, so her hands reach the buckle while her face stays behind Moss)
    IG.lean = lerp(IG.lean || 0, instr.cur === 'pc5' ? 1 : 0, ease(dt, 3.5));
    iSp.set(0, IG.gd.frame, IX, y + IF[2] * ISC, IZ, (IF[3] - IF[2]) * ISC, { rot: -0.3 * IG.lean, ax: -IF[0] / (IF[1] - IF[0]), ay: 0, mode: 3, bright: 1, alpha: 1 }); INL.s.look(ISH, 0.42); });
  W.puffs(['fog0', 'fog1'], 24);
  // the glider's near upright and the near half of its base bar, cut from its own painting, drawn over the camper and Moss
  { const im = W.imgs.glider, gw = im.width, gh = im.height, ph = 820, pw = Math.round(gw * ph / gh);
    W.def('gliderF', pw, ph, (c, w, h) => { c.save(); c.translate(w, 0); c.scale(-1, 1); c.beginPath(); const k = 0.014, GK = GK0, GB = GB0, GBL = GBL0;
      c.moveTo((GK[0] - k) * w, (GK[1] + 0.03) * h); c.lineTo((GK[0] + k * 0.6) * w, (GK[1] + 0.03) * h); c.lineTo((GBL[0] + k) * w, (GBL[1] - 0.03) * h); c.lineTo((GB[0] + 0.01) * w, (GB[1] - 0.03) * h); c.lineTo((GB[0] + 0.01) * w, h); c.lineTo((GBL[0] - 0.02) * w, h); c.lineTo((GBL[0] - 0.02) * w, (GBL[1] - 0.04) * h); c.closePath(); c.clip(); c.drawImage(im, 0, 0, w, h); c.restore(); }, 1, 4); }
  const GLF = W.layer(0.05, { cap: 2, dynamic: true, page: 4 }), glFI = GLF.put('gliderF', 0, -99, GLH, { ax: GK[0], ay: 1 - GK[1], root: 0 });
  // (over the camper, but under Moss: his head stays in view in front of the near upright)
  GLF.s.mesh.renderOrder = W.dogFront.mesh.renderOrder - 0.1;
  // the running gear (owner r15): four wheels and the cog under the floor, turning with the distance run; the bogie frames and the cog's
  // housing over them; all drawn just under the near side (see the tick)
  const WHR = 0.395, GRR = 0.52, WHL = W.layer(0.0, { cap: 8, dynamic: true, page: 2 }), BOGL = W.layer(0.01, { cap: 4, dynamic: true, page: 2 });
  const WU = [0.189, 0.334, 0.644, 0.79], WV = 0.913, whI = WU.map(() => WHL.put('tp0', 0, -99, 2 * WHR, { ax: 0.5, ay: 0.5, root: 0 })), grI = WHL.put('tp1', 0, -99, 2 * GRR, { ax: 0.5, ay: 0.5, root: 0 });
  const BGW = (WU[1] - WU[0]) * CARL / 0.69, BGH = BGW * 299 / 900, bgI = [0, 1].map(() => BOGL.put('tp2', 0, -99, BGH, { ax: 0.5, ay: 0.3, root: 0 })), hsI = BOGL.put('tp3', 0, -99, 0.5, { ax: 0.5, ay: 1, root: 0 });
  const CFR = W.layer(0.02, { cap: 8, dynamic: true, page: 2 });
  const carFi = CFR.put('trainH', CAR0, 0, CARH, { ax: 0.5, ay: 0, root: 0 });
  // the platforms' stone faces, in front of the track: their tops just under the walkers' feet (drawn over the carriage's wheels)
  const PF = W.layer(0.7, { cap: 160, page: 1 });
  lay(PF, ['plat'], -24, 22.6, () => -0.05 - 0.86, 0.86, { seed: 71, step: 0.88, noflip: true, fixed: true });
  // (the terrace's front wall ends in planting at both ends, where the earth path meets the paving: no square-cut wall end)
  { const L = W.layer(0.8, { cap: 10 }); L.put('ud7', TER1 + 1.0, TERY - 2.45, 2.7, { root: 0.03, flip: true }); L.put('ud8', TER0 - 2.1, TOPY - 0.25, 1.6, { root: 0.03 }); for (const [n, x, h, fl] of [['ud3', TER1 + 1.3, 1.5, false], ['ud6', TER1 + 2.4, 1.2, true], ['ud9', TER0 - 2.6, 1.4, true], ['ud1', TER0 - 1.5, 1.2, false]]) L.put(n, x, walkY(x) - 0.75, h, { root: 0.03, leaf: 0.25, flip: fl }); }
  // (a lip of ferns and stones along the foot of the valley platform: the bare earth under it filled the bottom of a phone's frame)
  { const L = W.layer(1.2, { cap: 40 }), r2 = PT.rng(97); for (let x = -14; x < 23; x += 1.2 + r2() * 1.1) { const rock = r2() < 0.2; L.put(rock ? ROCK[(r2() * ROCK.length) | 0] : UND[(r2() * UND.length) | 0], x, -1.75 - r2() * 0.3, rock ? 0.6 + r2() * 0.4 : 1.0 + r2() * 0.6, { root: 0.04, flip: r2() < 0.5, leaf: 0.25, bright: 0.8 }); } }
  // (the valley platform's end dressed with a bush where it meets the track's bank)
  { const L = W.layer(0.75, { cap: 6 }); L.put('ud1', 22.9, -0.95, 1.5, { root: 0.03, leaf: 0.25 }); L.put('ud12', 24.0, -0.8, 1.2, { root: 0.03, leaf: 0.25, flip: true }); L.put('ud7', 23.4, -1.55, 1.4, { root: 0.03 }); L.put('ud5', 25.2, -1.3, 1.7, { root: 0.03, leaf: 0.25 }); }
  // (owner r15: the top platform's stone face starts at the door, so it no longer hides the carriage's wheels on the rack)
  // (owner r15c: and from the door to the terrace wall it runs on down out of frame, course under course: no bare earth under it)
  for (let r = 11; r >= 0; r--) lay(PF, ['platB'], CAR1 + DOORDX - 0.9 + (r % 2) * 0.35, 130.6, () => TOPY - 0.91 + 0.12 - (r + 1) * 0.5 * 0.97, 0.5, { seed: 80 + r, step: 0.88, noflip: true, fixed: true });
  lay(PF, ['plat'], CAR1 + DOORDX - 0.9, 130.6, () => TOPY - 0.05 - 0.86, 0.86, { seed: 73, step: 0.88, noflip: true, fixed: true });
  // where a point painted on the carriage (fractions of the painting from its top left) is in the world
  const C = { x: CAR0, v: 0, th: 0, by: 0, bv: 0, y: RAIL(CAR0) };
  const carPt = (u, v) => { const lx = (u - 0.5) * CARL, ly = (1 - v) * CARH, c = cos(C.th), s = sin(C.th); return [C.x + lx * c - ly * s, C.y + C.by + lx * s + ly * c]; };
  // the floor inside under a world x (steps up to the door's sill near the door)
  const floorAt = (x) => { const u = (x - C.x) / CARL + 0.5; return carPt(u, floorV(u)); };

  // ================================================================ near things in front of the walk
  // a sand castle in front of the walk on the beach
  { const L = W.layer(0.9, { cap: 4, page: 6 }); L.put('bb11', 450.6, -0.05, 0.75, { contact: 0.8, root: 0.05 }); }
  { const L = W.layer(3.5, { cap: 60 }); const r2 = PT.rng(91); for (let x = 26; x < 118; x += 7 + r2() * 9) { const n = TREES[(r2() * TREES.length) | 0]; L.put(n, x, RAIL(x) - 6.5, 7 + r2() * 3, { flip: r2() < 0.5, leaf: 0.35, bright: 0.72 }); } }

  // ================================================================ the story's machinery
  const H = { mossSeat: 0.62 };
  const setPh = (p) => { ST.ph = p; };
  const init = (S) => { if (H.init) return; H.init = true;
    if (S.px > LIFT + 1 && S.px < STOPX - 1) { setPh(8); H.prone = 1; H.flying = true; H.gv = 6.2; H.clip = 1; H.gl = 1; H.onPack = true; H.estDone = true; }
    else if (S.px >= STOPX - 1) { setPh(10); H.down = true; }
    else if (S.px > SEAT1 + 0.5) { setPh(5); C.x = CAR1; H.out = true; H.mossOut = true; if (S.px > STATX) H.estDone = true; }
    else if (S.px > SEAT0 + 0.5) { setPh(3); C.x = S.px - SEATDX; C.v = 2.6; W.camIn = { sit: true, bench: 0.45, speed: 0 }; } };
  ST.H = H;
  W.drive = (S, Wd, dt, want) => {
    init(S);
    if (ST.ph >= 2 && ST.ph <= 4) {
      let tv = 0;
      if (ST.ph === 3) { const cx = S.px - SEATDX; tv = cx < 24 ? 1.2 : cx < 112 ? 2.7 : Math.max(0.25, 2.7 * Math.min(1, (CAR1 - cx) / 6)); if (ST.macaw > 0.3) tv = Math.min(tv, 1.4); if (cx >= CAR1 - 0.004) tv = 0; }
      C.v = lerp(C.v, tv, ease(dt, tv > C.v ? 0.8 : 1.6)); if (ST.ph === 3 && S.px - SEATDX >= CAR1 - 0.004) C.v = 0;
      S.vel = ST.ph === 3 ? C.v : 0; S.facing = 1; return true;
    }
    if (ST.ph === 7) { H.gv = lerp(H.gv || 0, 4.4, ease(dt, 2.2)); S.vel = H.gv; S.facing = 1; return true; }
    if (ST.ph === 8) { const top = want > 0 ? 7.0 : want < 0 ? 4.6 : 5.8; H.gv = lerp(H.gv || 5.5, ST.sig > 0.3 ? Math.min(top, 5.2) : top, ease(dt, 0.6)); S.vel = H.gv; S.facing = 1; return true; }
    if (ST.ph === 9) { const left = STOPX - S.px; H.gv = Math.min(H.gv, Math.max(0, Math.sqrt(2 * 2.2 * Math.max(0, left)))); S.vel = H.gv; S.facing = 1; return true; }
    return false;
  };
  W.bar = (S, nx) => {
    init(S);
    if (ST.ph === 0) return Math.min(nx, CAR0 + DOORDX - 0.35);
    if (ST.ph === 1 || ST.ph === 2) return S.px;
    if (ST.ph === 3) return Math.min(nx, SEAT1);
    if (ST.ph === 4) return S.px;
    if (ST.ph === 5) return Math.min(Math.max(nx, CAR1 + DOORDX + 1.2), H.atRamp ? GX0 + 0.02 : RAMP0 + 1.8);
    if (ST.ph === 6) return S.px;
    if (ST.ph === 10) return Math.max(nx, STOPX - 0.02);
    return nx;
  };

  // ---- the moments
  const board = W.interact({ x: CAR0 + DOORDX - 0.2, r: 1.6, hint: 'climb aboard', y: 3.7, when: () => ST.ph === 0, onAct: (S) => { setPh(1); H.bt = 0; S.busy = 1; mom('ri_bell', { g: 0.7 }, 0.85, 2.4); } });
  const armAct = W.interact({ x: () => (ST.S ? ST.S.px : 0), r: 99, hint: 'hold out your arm', y: 99, when: () => ST.ph === 3 && H.mac && H.mac.st === 1 && !H.mac.arm, onAct: (S) => { H.mac.arm = true; H.mac.st = 2; H.mac.t = 0; } });
  // (the prompt sits high in the clear sky over the camper, above the statue's head: never across the monument, on a phone either)
  const marmAct = W.interact({ x: () => (ST.S ? Math.min(ST.S.px, KIOSKX - 2) : KIOSKX - 2), r: 12, y: TERY + (W.gfx.cam.aspect < 1 ? 9.4 : 2.55), hint: 'send Moss after it', when: () => ST.ph === 5 && H.mm && H.mm.st === 1 && ST.S && abs(ST.S.px - KIOSKX) < 7, onAct: (S) => { H.mm.st = 2; H.mm.t = 0; S.busy = Math.max(S.busy || 0, 2.4); S.dogBark = true; mom('ri_marmoset', { g: 0.5 }); } });
  const hatAct = W.interact({ x: () => (H.hat ? H.hat.x : HATX + 3), r: 0.9, y: TERY + (W.gfx.cam.aspect < 1 ? 2.5 : 7.1), hint: 'pick up the hat', when: () => H.hat && H.hat.st === 2, onAct: (S) => { H.hat.st = 3; H.hat.t = 0; touch(S, H.hat.x, { busy: 1.2, reach: 0, kneel: 1.0 }); } });
  const giveAct = W.interact({ x: HATX - 1.25, r: 0.25, auto: true, when: () => H.hat && H.hat.st === 4, onAct: (S) => { H.hat.st = 5; H.hat.t = 0; S.busy = 1.6; S.busyX = HATX; S.facing = 1; S.vel = 0; } });
  // (owner r15) the coin binocular at the terrace's far end (stb4): SPACE (or a tap) to look through it at the statue, a painted close-up in
  // the twin circles; the view blinks in, drifts a little, and SPACE, a tap, Escape or walking off puts it away (it also closes by itself)
  const BX = 184.5, BIN = { on: false, t: 0, el: null, lock: 0 };
  const binoBuild = () => { if (BIN.el) return BIN.el; const el = document.createElement('div'); el.id = 'rioBino';
    el.style.cssText = 'position:fixed;inset:0;z-index:40;background:#000;opacity:0;pointer-events:none;transition:opacity .25s ease';
    const ring = 'radial-gradient(circle 37vmin at calc(50% - 26vmin) 50%, #000 0, #000 93%, transparent 100%), radial-gradient(circle 37vmin at calc(50% + 26vmin) 50%, #000 0, #000 93%, transparent 100%)';
    el.innerHTML = '<div class="v" style="position:absolute;inset:0;background:url(art/rio/binoc.jpg) no-repeat;background-size:auto 98vmin;background-position:50% calc(50% + 7.8vmin);-webkit-mask-image:' + ring + ';mask-image:' + ring + ';transform:scale(1.06);transition:transform 14s linear"></div>'
      + '<div class="p" style="position:absolute;inset:0;pointer-events:none;background:radial-gradient(ellipse at 50% 50%, transparent 55%, rgba(0,0,0,.55) 100%);opacity:.6"></div>'
      + '<div class="k" style="position:absolute;inset:0;background:#000;opacity:1;transition:opacity .3s ease"></div>';
    el.addEventListener('pointerdown', (e) => { e.stopPropagation(); e.preventDefault(); binoClose(); });
    document.body.appendChild(el); BIN.el = el; return el; };
  const binoOpen = () => { const el = binoBuild(); BIN.on = true; BIN.t = 0; el.style.pointerEvents = 'auto'; el.style.opacity = 1; const k = el.querySelector('.k'), v = el.querySelector('.v'); k.style.transition = 'none'; k.style.opacity = 1;
    requestAnimationFrame(() => { k.style.transition = 'opacity .3s ease'; k.style.opacity = 0; v.style.transform = 'scale(1.0) translateX(-1.5%)'; }); sfx('ri_buckle', { g: 0.5 }); binAct.hint = 'look away'; };
  const binoClose = () => { if (!BIN.on) return; BIN.on = false; BIN.lock = 0.5; const el = BIN.el; if (el) { el.style.opacity = 0; el.style.pointerEvents = 'none'; const v = el.querySelector('.v'); v.style.transition = 'none'; v.style.transform = 'scale(1.06)'; requestAnimationFrame(() => { v.style.transition = 'transform 14s linear'; }); } binAct.hint = 'look'; };
  const binAct = W.interact({ x: BX, r: 1.5, y: TERY + (W.gfx.cam.aspect < 1 ? 2.6 : 2.45), hint: 'look', once: false, again: 0.35, when: () => ST.ph === 5 && BIN.lock <= 0, onAct: () => (BIN.on ? binoClose() : binoOpen()) });
  const binoKey = (e) => { if (BIN.on && e.key === 'Escape') binoClose(); };
  window.addEventListener('keydown', binoKey);
  W.keep({ dispose: () => { window.removeEventListener('keydown', binoKey); if (BIN.el) BIN.el.remove(); BIN.el = null; } });
  W.ticks.push((S, dt) => { if (BIN.lock > 0) BIN.lock -= dt; if (!BIN.on) return; BIN.t += dt; const p = BIN.el && BIN.el.querySelector('.p'); if (p) p.style.opacity = 0.55 + 0.15 * sin(BIN.t * 1.7);
    if (abs(S.px - BX) > 1.8 || BIN.t > 18 || ST.ph !== 5) binoClose(); });
  const readyAct = W.interact({ x: GX0 - 0.2, r: 1.6, y: RAMPY0 + 7.2, hint: 'get ready', when: () => ST.ph === 5 && H.atRamp, onAct: (S) => { setPh(6); H.ct = 0; } });
  const runAct = W.interact({ x: GX0 - 1.3, r: 3, y: RAMPY0 + 5.4, hint: 'run and jump', when: () => ST.ph === 6 && H.onPack && H.ct > H.bk + 2.2, onAct: (S) => { setPh(7); H.gv = 0.5; mom('ri_launch', { g: 0.65 }, 0.8, 3); mom('ri_whoosh', { g: 0.35 }, 0.8, 3); B_SA.dip = 1.2; } });
  // seated, space gives Moss a scratch behind the ears
  W.interact({ x: () => (ST.S ? ST.S.px : 0), r: 99, when: () => ST.ph >= 1 && ST.ph <= 4 && !(H.mac && H.mac.st === 1), once: false, again: 1.6, onAct: (S) => { if (ST.ph >= 2) { S.reachT = 1.0; notice(S, S.px + 1.3, 1.6, 0); } } });

  // ================================================================ Moss
  const mvDog = (d, tx, dt, sp, tz) => { const dx = tx - d.x, ad = abs(dx); if (tz !== undefined) d.z = lerp(d.z, tz, ease(dt, 4));
    if (ad < 0.06) { d.speed=(window.__nexoraSpeedMul?__nexoraSpeedMul(d.animSpeed = lerp(d.speed || 0, 0, ease(dt, 10))):(d.animSpeed = lerp(d.speed || 0, 0, ease(dt, 10)))); return true; }
    const v = Math.min(sp, Math.sqrt(2 * 4 * ad) + 0.25); d.speed=(window.__nexoraSpeedMul?__nexoraSpeedMul(d.animSpeed = lerp(d.speed || 0, v, ease(dt, 8))):(d.animSpeed = lerp(d.speed || 0, v, ease(dt, 8)))); d.facing = dx > 0 ? 1 : -1; d.x += Math.sign(dx) * Math.min(ad, d.speed * dt); return false; };
  const DG = { hop: -1, x0: 0, y0: 0, x1: 0, y1: 0, dur: 0.5, h: 0.35 };
  const hop = (d, x1, y1, dur = 0.5, h = 0.35) => { Object.assign(DG, { hop: 0, x0: d.x, y0: d.y, x1, y1, dur, h }); ST.S.dogJump = true; };
  const camW = (S, p) => [S.px + p[0], S.py + p[1]];   // the camper's frame (he faces right) to the world
  W.dogCtl = (S, d, dt) => {
    ST.S = S; d.lie = false; d.sniff = false;
    if (DG.hop >= 0) {
      DG.hop = Math.min(1, DG.hop + dt / DG.dur);
      // (DG.crouch: a share of the hop spent crouched before leaving the ground; he lands into a sit)
      const cr = DG.crouch || 0, q = cr > 0 ? Math.max(0, (DG.hop - cr) / (1 - cr)) : DG.hop, u = sm(q);
      if (DG.follow) { const p = DG.follow(); DG.x1 = p[0]; DG.y1 = p[1]; }
      d.x = lerp(DG.x0, DG.x1, u); d.y = lerp(DG.y0, DG.y1, u) + sin(PI * q) * DG.h; d.speed=(window.__nexoraSpeedMul?__nexoraSpeedMul(d.animSpeed = 0):(d.animSpeed = 0)); d.sit = cr > 0 && (DG.hop < cr || q > 0.72); d.facing = DG.x1 >= DG.x0 ? 1 : -1;
      if (DG.hop >= 1) { DG.hop = -1; DG.follow = null; DG.crouch = 0; if (DG.done) { const f = DG.done; DG.done = null; f(); } }
      return true;
    }
    if (ST.ph === 0) {
      if (S.px < SEAT0 - 6) return false;
      const done = mvDog(d, CAR0 + DOORDX + 0.8, dt, 3.2, 0.2); d.y = g(d.x); d.sit = done && d.speed < 0.2; if (done) d.facing = -1; d.wag = 0.7; return true;
    }
    if (ST.ph >= 1 && ST.ph <= 4) {
      // in the carriage: he hops in at the door, trots along inside to the window seat in front of the camper, and sits up on it
      // (in through the door after the camper, along the floor to the seat, up onto it; out again at the top the same way)
      if (ST.ph === 1 && !H.mossSat) {
        if (H.bt < 0.8) { mvDog(d, C.x + DOORDX + 0.5, dt, 2.4, 0.2); d.y = floorAt(d.x)[1]; d.sit = false; return true; }
        if (!H.mossIn) { mvDog(d, C.x + MOSSDX + 0.25, dt, 2.2, 0.05); d.y = floorAt(d.x)[1]; d.sit = false; if (abs(d.x - (C.x + MOSSDX + 0.25)) < 0.08 && H.bt > 1.6) { H.mossIn = true; hop(d, C.x + MOSSDX, floorAt(C.x + MOSSDX)[1] + H.mossSeat, 0.42, 0.25); DG.done = () => { H.mossSat = true; }; } return true; }
        return true; }
      if (ST.ph === 4 && H.doorsOpen && H.up) {
        if (!H.mossDown1) { H.mossDown1 = true; hop(d, C.x + MOSSDX + 0.3, floorAt(C.x + MOSSDX + 0.3)[1], 0.4, 0.2); return true; }
        const tx = H.at > 2.2 ? CAR1 + DOORDX + 1.8 : C.x + DOORDX + 0.2, done = mvDog(d, tx, dt, 2.4, 0.2); d.y = d.x > C.x + DOORDX + 0.25 ? TOPY : floorAt(d.x)[1]; d.sit = done && H.at > 2.2; d.wag = 0.8; if (d.x > C.x + DOORDX + 1.0) H.mossOut = true; return true; }
      // (his seat in the carriage's own frame: the seat height along the car's up, so on the steep climb he stays at his window)
      { const sp = carPt(MOSSU, floorV(MOSSU)); d.x = sp[0] - sin(C.th) * H.mossSeat; d.y = sp[1] + cos(C.th) * H.mossSeat; }
      d.facing = 1; d.speed=(window.__nexoraSpeedMul?__nexoraSpeedMul(d.animSpeed = 0):(d.animSpeed = 0)); d.z = 0.0;
      const mac = H.mac && H.mac.st >= 1 && H.mac.st <= 3;
      d.sit = true; d.alert = mac || H.parrots > 0; d.wag = mac ? 0.9 : 0.5; d.pant = C.v > 2;
      return true;
    }
    if (ST.ph === 5 && H.hat && H.hat.st === 7 && !H.hat.given) {   // the hat left behind: Moss fetches it to the old man
      const h = H.hat;
      if (!h.inMouth) { const done = mvDog(d, h.x + 0.35, dt, 4.2, 0.2); d.y = g(d.x); d.sit = false; d.alert = true; d.wag = 1; if (done) { d.facing = -1; h.inMouth = true; if (W.dog.setCarry) W.dog.setCarry({ tex: hatTex, h: 0.2, ox: 0, oy: 0 }); } return true; }
      const done = mvDog(d, HATX - 0.75, dt, 2.6, 0.25); d.y = g(d.x); d.sit = done; d.wag = 1; if (done) { d.facing = 1; h.given = true; h.t2 = 0; if (W.dog.setCarry) W.dog.setCarry(null); old.set('pa4'); mom('ri_oldlaugh', { g: 1.2 }, 0.3, 3); B_SA.dip = 2.5; } return true; }
    if (ST.ph === 5 && H.mm && H.mm.st <= 1 && abs(S.px - KIOSKX) < 9) {   // the steal: Moss comes to heel and watches it
      const done = mvDog(d, S.px + 0.9, dt, 3.4, 0.25); d.y = g(d.x); d.sit = done && d.speed < 0.2; d.alert = true; d.wag = 0.6; if (done) d.facing = 1; return true; }
    if (ST.ph === 5 && H.mm && H.mm.st >= 2 && H.mm.st <= 4) {   // after the marmoset
      const m = H.mm, mx = m.x;
      if (m.st === 2) { mvDog(d, Math.min(mx - 0.6, m.tx - 0.3), dt, 5.2, 0.3); d.y = g(d.x); d.sit = false; d.alert = true; d.wag = 1; d.pant = true; if ((m.t % 0.9) < dt) S.dogBark = true; return true; }
      if (m.st === 3) { const done = mvDog(d, m.tx - 0.3, dt, 3, 0.3); d.y = g(d.x); d.sit = done; d.alert = true; d.wag = 1; d.facing = 1; return true; }
      if (m.st === 4) { const done = mvDog(d, KIOSKX - 0.95, dt, 2.6, 0.3); d.y = g(d.x); d.sit = done; d.wag = 1; if (done) d.facing = -1; return true; }
    }
    if (ST.ph === 6 && (H.ct <= 2.0 || !H.mossHeel)) { const done = mvDog(d, S.px - 0.75, dt, abs(d.x - S.px) > 4 ? 6.5 : 3.6, 0.25); d.y = g(d.x); d.sit = done && d.speed < 0.2; d.wag = 0.9; if (done) { H.mossHeel = true; d.facing = 1; } return true; }
    if (ST.ph === 6 && H.ct > 2.0 && !H.onPack) {   // the clip-in: up onto the camper's pack while he kneels
      if (!H.packHop) { H.packHop = true; hop(d, S.px - 0.6, S.py + 0.9, 0.75, 0.35); DG.crouch = 0.25; DG.follow = () => { const c = W.camper, p = c.glR ? camW(S, [c.glR.top[0] - 0.09, c.glR.top[1] - 0.05]) : [S.px - 0.45, S.py + 0.8]; return p; }; DG.done = () => { H.onPack = true; H.bk = H.ct; }; return true; }
      return true;
    }
    if (ST.ph === 10 && !H.mossDown && (H.dn || 0) > 0.9) {
      if (!H.mossHop3) { H.mossHop3 = true; hop(d, S.px + 1.0, g(S.px + 1.0), 0.55, 0.45); DG.done = () => { H.mossDown = true; H.down = true; }; }
      return true;
    }
    if (H.onPack && ST.ph >= 6 && !H.down) {   // on the pack: sitting on top of it standing; on its back when the camper lies in the harness
      const c = W.camper, gr = c.glR; if (gr) { const p = [lerp(gr.top[0], gr.out[0], H.prone || 0), lerp(gr.top[1], gr.out[1], H.prone || 0)], up = 1 - Math.min(1, (H.prone || 0) / 0.45); H.mBk = lerp(H.mBk === undefined ? 1 : H.mBk, ST.ph >= 6 ? up : 0, ease(1 / 30, 4)); d.x = S.px + p[0] - 0.09 * H.mBk; d.y = S.py + p[1] - 0.05 * H.mBk; }
      // (lying in the harness he lies flat along the camper's back, low, chin forward into the wind; standing he sits on the pack)
      const lie = (H.prone || 0) > 0.45;
      // (drawn over the camper either way: on the pack's top behind his head he hid behind the head and the upright at the clip-in)
      d.z = 0.12; d.facing = 1; d.speed=(window.__nexoraSpeedMul?__nexoraSpeedMul(d.animSpeed = 0):(d.animSpeed = 0)); d.sit = !lie; d.lie = lie; d.alert = ST.ph >= 7; d.wag = ST.ph === 8 ? 0.4 : 0.5; d.pant = ST.ph === 8;
      return true;
    }
    return false;
  };

  // ================================================================ every frame
  const SND = {};
  H.cfrO = CFR.s.mesh.renderOrder; H.cbkO = CBK.s.mesh.renderOrder;
  W.dbgRio = () => ({ C, H, ST });
  W.keep({ dispose: () => { document.body.classList.remove('riocap'); if (ST.S) ST.S.capTop = false; } });
  let gust = 0;
  W.ticks.push((S, dt, T) => {
    ST.S = S; init(S);
    if (!H.cap) { H.cap = true; S.capTop = true; document.body.classList.add('riocap'); }
    const c = W.camper, d = S.dog;
    // ---- the carriage
    if (ST.ph === 0) { C.x = CAR0; if (S.px > SEAT0 - 9 && !H.bell0) { H.bell0 = true; } }
    if (ST.ph === 1) {
      H.bt += dt; S.busy = Math.max(S.busy, 0.2); S.vel = 0;
      // he walks to the door and steps in (the platform is level with the door), then along inside to his seat and sits
      // he walks in at the door, along inside to his seat (facing back down the carriage), turns round, and sits
      const tx = H.bt < 1.0 ? CAR0 + DOORDX - 0.15 : SEAT0, dx = tx - S.px, v = Math.min(1.5, Math.sqrt(2 * 2.5 * abs(dx)));
      if (H.bt < 2.6) { S.px += Math.sign(dx) * Math.min(abs(dx), v * dt); if (abs(dx) > 0.05) S.facing = dx > 0 ? 1 : -1; }
      W.camIn = H.bt > 3.0 ? { sit: true, bench: 0.45, speed: 0 } : { speed: abs(dx) > 0.05 ? v : 0, face: H.bt > 2.6 ? 1 : S.facing };
      if (H.bt > 2.6) S.facing = 1;
      if (H.bt > 3.8 && H.mossSat) { setPh(2); C.dep = 0; S.px = SEAT0; S.facing = 1; }
    }
    if (ST.ph === 2) { C.dep += dt; S.facing = 1; W.camIn = { sit: true, bench: 0.45, speed: 0 }; if (C.dep > 1.1 && !H.wave0) { H.wave0 = true; cond.set('pc1'); mom('ri_bell', { g: 0.4 }, 0.8, 2.2); } if (C.dep > 2.4) { setPh(3); mom('ri_depart', { g: 0.75 }, 0.75, 3); } }
    if (ST.ph === 3) { C.x = S.px - SEATDX; W.camIn = Object.assign({ sit: true, bench: 0.45, speed: 0 }, H.mac && H.mac.arm && H.mac.st >= 2 && H.mac.st <= 3 ? { reachUp: 0.55, reachUpH: 1.1 } : null);
      if (C.x >= CAR1 - 0.005 && C.v < 0.02) { setPh(4); H.at = 0; mom('ri_arrive', { g: 1.0 }, 0.75, 3); mom('ri_bell', { g: 0.85 }, 0.75, 3); B_SA.dip = 1.8; } }
    if (ST.ph === 4) {
      C.x = CAR1; H.at += dt;
      if (H.at > 0.6) H.doorsOpen = true;
      if (H.at > 0.9 && !H.up) { H.up = true; W.camIn = { speed: 0 }; }
      if (H.at > 1.3) { const tx = CAR1 + DOORDX + 1.3, dx = tx - S.px, v = Math.min(1.5, Math.sqrt(2 * 2.5 * abs(dx))); S.px += Math.min(dx, v * dt); W.camIn = { speed: dx > 0.05 ? v : 0 }; S.facing = 1; }
      if (!H.out && S.px > CAR1 + DOORDX + 0.05 && !H.stepSnd) { H.stepSnd = true; mom('ri_tamb', { g: 0.45 }, 0.5, 2.4); B_SA.dip = 1; }
      H.out = S.px > CAR1 + DOORDX + 0.05;
      if (H.at > 2.5 && S.px > CAR1 + DOORDX + 1.25 && H.mossOut) { setPh(5); W.camIn = null; }
    }
    // the carriage on its rails: both bogies on the rail line, a little bounce on the rack
    if (ST.ph >= 2 && ST.ph <= 4) { const kick = C.v > 0.2 ? 0.006 * sin(T * 21) * Math.min(1, C.v / 2) : 0; C.bv += (-60 * C.by - 6 * C.bv) * Math.min(dt, 0.033) + kick; C.by += C.bv * Math.min(dt, 0.033); }
    { const xa = C.x + (TR.bog[0] - 0.5) * CARL, xb = C.x + (TR.bog[1] - 0.5) * CARL; C.th = Math.atan2(RAIL(xb) - RAIL(xa), xb - xa); C.y = (RAIL(xa) + RAIL(xb)) / 2 - (C.th * 0) ; }
    { const inside = (ST.ph === 1 && H.bt > 0.55) || ST.ph === 2 || ST.ph === 3 || (ST.ph === 4 && !H.out);
      CFR.s.mesh.renderOrder = inside ? H.cfrO : H.cbkO + 0.3; PF.s.mesh.renderOrder = CFR.s.mesh.renderOrder + 0.02; }
    for (const [L, i] of [[CBK, carBi], [CFR, carFi]]) { L.s.move(i, C.x, C.y + C.by, L === CBK ? -0.06 : 0.02); L.s.rot(i, C.th); }
    // the running gear: the wheels turn by the distance run along the rail (clockwise going up), the cog on the rack twice as fast as its size asks
    { C.run = (C.run || 0) + (C.lx === undefined ? 0 : (C.x - C.lx) / Math.max(0.5, cos(C.th))); C.lx = C.x;
      WHL.s.mesh.renderOrder = CFR.s.mesh.renderOrder - 0.02; BOGL.s.mesh.renderOrder = CFR.s.mesh.renderOrder - 0.01;
      WU.forEach((u, k) => { const [x, y] = carPt(u, WV); WHL.s.move(whI[k], x, y); WHL.s.rot(whI[k], -C.run / WHR + k * 0.7); });
      { const [x, y] = carPt(0.437, 0.84); WHL.s.move(grI, x, y); WHL.s.rot(grI, -C.run / GRR); }
      [0, 1].forEach((k) => { const [x, y] = carPt((WU[2 * k] + WU[2 * k + 1]) / 2, WV); BOGL.s.move(bgI[k], x, y); BOGL.s.rot(bgI[k], C.th); });
      { const [x, y] = carPt(0.553, 0.813); BOGL.s.move(hsI, x, y); BOGL.s.rot(hsI, C.th); BOGL.s.size(hsI, 0.62 * 436 / 302, 0.62); } }
    // the door swings in (seen edge-on it narrows toward its hinge and falls into shadow) while the carriage stands at a platform
    { const want = (ST.ph === 0 && S.px > SEAT0 - 10) || ST.ph === 1 || (ST.ph === 2 && C.dep < 1.0) || (ST.ph === 4 && H.at > 0.4) || ST.ph >= 5 ? 1 : 0;
      H.door = lerp(H.door || 0, want, ease(dt, want ? 3.5 : 4.5)); const k = sm(H.door), [x, y] = carPt(DOOR[0], DOOR[3]);
      CBK.s.move(doorI, x, y, -0.05); CBK.s.rot(doorI, C.th); CBK.s.size(doorI, (DOOR[1] - DOOR[0]) * CARL * (1 - 0.82 * k), (DOOR[3] - DOOR[2]) * CARH); CBK.s.look(doorI, 1, 1 - 0.45 * k);
      if (want && !H.dsnd && k > 0.05) { H.dsnd = true; } if (!want) H.dsnd = false; }
    PAX.forEach((p) => { const [x, y] = carPt(p.u, TR.floor); CBK.s.move(p.i, x, y - 0.02); CBK.s.rot(p.i, C.th); });
    // the riders in the carriage
    H.mossSeat = 0.62;
    if (ST.ph >= 1 && ST.ph <= 4) {
      const inside = ST.ph >= 2 || (ST.ph === 1 && H.bt > 0.3) || (ST.ph === 4 && !H.out);
      if (inside) { const [fx, fy] = floorAt(S.px); W.camperS.move(0, fx, fy, 0); W.camperS.rot(0, C.th); }
      W.shadows.s.look(0, inside ? 0 : 0.8); W.shadows.s.look(1, H.mossIn ? 0 : 0.7);
      for (const s of [W.dogBack, W.dogFront]) s.rot(0, H.mossIn && !H.mossOut ? C.th : 0);
    }
    // ---- the macaw at the window (one rides alongside in the trees, lands on the arm held out)
    if (ST.ph === 3 && !H.mac && C.x > 54) { H.mac = { st: 0, t: 0, x: C.x + 9, y: carPt(SEATU, TR.top)[1] + 2.5 }; mom('ri_macaw', { g: 0.15 }, 0.75, 2.6); B_SA.dip = 0.3; notice(S, C.x + 6, 3, 2); }
    if (H.mac) macawTick(S, dt, T);
    ST.macaw = lerp(ST.macaw, H.mac && H.mac.st >= 1 && H.mac.st <= 3 ? 1 : 0, ease(dt, 1.4));
    // ---- birds and marmosets along the line: alive on their branches
    for (const b of perched) { b.t += dt;
      if (b.set.length > 1 && b.t > b.nx) { b.nx = b.t + (b.cur === b.set[0] ? 1.2 + R() * 1.2 : 2.5 + R() * 4); b.cur = b.cur === b.set[0] ? b.set[1 + ((R() * (b.set.length - 1)) | 0)] : b.set[0]; PERCH.s.frame(b.i, F(b.cur), b.fl); PERCH.s.size(b.i, PRH[b.cur] * asp(b.cur), PRH[b.cur]); }
      PERCH.s.move(b.i, b.x, b.y - PRA[b.cur] * PRH[b.cur] + 0.008 * sin(b.t * 2.1)); }
    H.parrots = Math.max(0, (H.parrots || 0) - dt);
    for (const m of morphs) { if (abs(m.x - S.px) > 30) continue; const ph = (T * 2.6 + m.ph) % 1, fr = ph < 0.4 ? 'sm6' : ph < 0.7 ? 'sm7' : 'sm8';
      MO.s.frame(m.i, F(fr), cos(T * 0.23 + m.ph) < 0); MO.s.size(m.i, 0.24 * asp(fr), 0.24); MO.s.move(m.i, m.x + 1.6 * sin(T * 0.23 + m.ph), m.y0 + 0.5 * sin(T * 0.41 + m.ph * 2) + 0.1 * sin(T * 2.6 + m.ph)); }
    // a little flock of parakeets crossing in front of the hills every so often during the ride (Moss watches them go)
    if (ST.ph === 3) { H.fbT = (H.fbT === undefined ? 4 : H.fbT) - dt; if (H.fbT <= 0) { H.fbT = 9 + Math.random() * 6; H.fb = { t: 0, x: C.x - 8, y: C.y + 5.5 + Math.random() * 2 }; H.parrots = 3; sfx('ri_parrots', { g: 0.3, pan: -0.3 }); } }
    if (H.fb) { H.fb.t += dt; const k = H.fb.t; for (let j = 0; j < FB.ids.length; j++) { const ph = (T * 2.4 + j * 0.37) % 1, fr = 'tc' + (6 + [0, 1, 2, 4, 3, 2][(ph * 6) | 0]), fh = 0.42 * M(fr).oh / 703; FB.L.s.frame(FB.ids[j], F(fr), false); FB.L.s.size(FB.ids[j], fh * asp(fr), fh); FB.L.s.move(FB.ids[j], H.fb.x + k * 6.5 + j * 0.7 - (j % 2) * 0.3, H.fb.y + sin(k * 2 + j) * 0.3 + j * 0.25 + k * 0.6); FB.L.s.look(FB.ids[j], 1); } if (k > 5.6) { H.fb = null; for (const id of FB.ids) FB.L.s.move(id, 0, -99); } }
    // the city's lights come on, one by one, as the glider comes over it
    { const on = sstep(330, 372, S.px); for (const l of cityL) { const a = sstep(l.th * 0.8, l.th * 0.8 + 0.2, on) * l.a; CITYL.s.look(l.i, a * (0.9 + 0.1 * sin(T * 3 + l.x))); } }
    // ---- the statue far off: (owner r15b) it never slides: one fixed place on its own far layer (z SUMZ), so it only moves as far things
    // do, by parallax, the same at every step; it is switched on and off only while it is out of frame (its place: right of the terrace's
    // middle, so it is still out of frame when the walker steps off the train, and on a phone's narrow frame nearer the middle)
    { const tall = W.gfx.cam.aspect < 1, cx = S.camX !== undefined ? S.camX : S.px, sk = tall ? 0.74 : 1;
      if (H.sumTall !== tall) { H.sumTall = tall; SUM.s.size(sumI, SUMH * sk * asp('summit'), SUMH * sk); SUM.s.move(sumI, tall ? 157 : 166, SUMY + 5 + (tall ? -1.2 + SUMH * (1 - sk) : 0)); }
      SUM.s.look(sumI, cx > 100 && cx < 262 ? 1 : 0); }
    // ---- the terrace's balloon (it bobs on its string from the boy's hand) and its pigeons
    if (abs(S.px - 155) < 40) {
      const b = pose[5], w = b.ids.pe5.w, hx = b.x + (0.965 - (W.man.meta.pe5 || { foot: 0.5 }).foot) * w, hy = b.y + 0.5;
      // (it floats ~0.6 m over his hand on its string; the painting's own short string end hangs from it)
      const bx = hx + 0.12 + 0.07 * sin(T * 0.9), by = hy + 0.62 + 0.04 * sin(T * 1.3); TLD.s.move(balI, bx, by); TLD.s.rot(balI, 0.06 * sin(T * 0.9 + 0.5));
      TLD.s.move(bstI, hx, hy); TLD.s.size(bstI, Math.hypot(bx - hx, by + 0.05 - hy), 0.012); TLD.s.rot(bstI, Math.atan2(by + 0.05 - hy, bx - hx));
      for (const p of pigs) { p.t += dt;
        if (p.st === 0) { const near = abs(S.dog.x - p.x) < 1.8 || abs(S.px - p.x) < 1.1; TLD.s.frame(p.i, F('pe8'), p.d < 0.65); TLD.s.size(p.i, 0.3 * asp('pe8'), 0.3); TLD.s.move(p.i, p.x + 0.04 * sin(p.t * 0.7), p.y - 0.015 * abs(sin(p.t * 3.1))); TLD.s.look(p.i, 1);
          if (near) { p.st = 1; p.t = 0; if (!H.pigSnd) { H.pigSnd = true; sfx('ri_flap', { g: 0.45 }); } } }
        else if (p.st === 1) { const k = p.t / 2.6, fr = (p.t * 9 + p.d * 7) % 1 < 0.5 ? 'pe9' : 'pe10'; TLD.s.frame(p.i, F(fr), false); TLD.s.size(p.i, 0.38 * asp(fr) * (1 - 0.5 * k), 0.38 * (1 - 0.5 * k)); TLD.s.move(p.i, p.x + k * (14 + p.d * 6), p.y + 0.3 + k * (9 + p.d * 4)); TLD.s.look(p.i, 1); if (k >= 1) { p.st = 2; p.t = 0; TLD.s.look(p.i, 0); } }
        else if (p.st === 2 && p.t > 14 && abs(S.px - p.x0) > 9) { p.st = 0; p.t = 0; } } }
    // ---- the other gliders far off over the bay
    if (S.px > 200 && S.px < 380) for (const g2 of farG) { g2.x += g2.v * dt; const y = GLIDE(Math.min(g2.x, 420)) + g2.dy + 0.4 * sin(T * 0.3 + g2.ph); FARG.s.move(g2.a, g2.x, y); FARG.s.rot(g2.a, 0.05 * sin(T * 0.4 + g2.ph)); if (g2.b) { FARG.s.move(g2.b, g2.x + 0.05 * sin(T * 0.5 + g2.ph), y - 0.2); } }
    // ---- the beach's life (and its sea, seen from the end of the flight)
    if (S.px > 360) {
      // the sea: the breakers roll in (each strip drifts a little along and lifts), the wash runs up the sand and back
      // (lead r15b: the swell visibly breathes: each breaker strip rolls along, lifts and swells taller on a ~6 s beat, the strips out of step)
      for (const r of SEA.ri) { const q = sin(T * 1.05 + r.k * 1.3); SEA.roll.s.move(r.i, r.x + 0.9 * sin(T * 0.42 + r.k * 1.9), -0.75 + 0.12 * q); SEA.roll.s.size(r.i, 4.0 * asp('se1'), 4.0 * (1 + 0.06 * q)); }
      for (const w of SEA.wi) { const q = sin(T * 0.75 + w.k * 2.3); SEA.wash.s.move(w.i, w.x + 0.45 * sin(T * 0.3 + w.k), -0.95 + 0.26 * q); SEA.wash.s.look(w.i, 1, 0.84 + 0.16 * q); }
      // the surfers ride along their waves and fade in and out at the ends of their run
      for (const u of surf) { if (u.v) { u.x += u.v * dt; if (u.x > u.r[1]) u.x = u.r[0]; } const e = u.v ? Math.min(sstep(u.r[0], u.r[0] + 3, u.x), 1 - sstep(u.r[1] - 3, u.r[1], u.x)) : 1;
        SEA.surf.s.move(u.i, u.x, u.y + 0.08 * sin(T * 0.8 + u.x * 0.3)); SEA.surf.s.rot(u.i, 0.03 * sin(T * 1.1 + u.x)); SEA.surf.s.look(u.i, e); }
      for (const g2 of gulls) { const a = T * g2.w + g2.ph, fr = sin(T * 6 + g2.ph) > 0.3 ? 'sk8' : sin(T * 6 + g2.ph) < -0.3 ? 'sk9' : 'sk7'; SKY.s.frame(g2.i, F(fr), cos(a) > 0); SKY.s.size(g2.i, 0.42 * asp(fr), 0.42); SKY.s.move(g2.i, g2.cx + g2.r * sin(a), g2.cy + 0.6 * sin(a * 2)); }
      // the ball passed to and fro between the two lads at the far end
      { const P = 2.6, u = (T % P) / P, toB = u < 0.5, k = toB ? u * 2 : (u - 0.5) * 2, xa = fvA.x + 0.4, xb = fvB.x - 0.4, bx = toB ? lerp(xa, xb, k) : lerp(xb, xa, k), by = 1.1 + 2.6 * sin(PI * k);
        FV.s.move(ballI, bx, by); FV.s.rot(ballI, T * 6); FV.s.look(ballI, k > 0.08 && k < 0.92 ? 1 : 0); fvA.set(!toB && k > 0.9 || toB && k < 0.1 ? 'pf9' : 'pf10'); fvB.set(toB && k > 0.9 || !toB && k < 0.1 ? 'pf9' : 'pf10'); }
      // the capoeira: the two sway in the ginga, one wheels over, the other ducks under; the berimbau player sways with the beat
      { const g = T * 2.2; LIFE.s.rot(capo.a, 0.12 * sin(g)); LIFE.s.move(capo.a, 449.6 + 0.25 * sin(g * 0.5), -0.05 + 0.05 * abs(sin(g))); LIFE.s.rot(capo.b, -0.08 * sin(g + 1)); LIFE.s.move(capo.b, 451.3 - 0.2 * sin(g * 0.5 + 0.6), -0.05); LIFE.s.rot(capo.g, 0.035 * sin(T * 4.4)); }
      // the corn seller and the old couple stroll; the girl runs with her kite up on its line
      { corn.x += corn.v * dt; if (corn.x < 458.2 || corn.x > 463) corn.v = -corn.v; LIFE.s.move(corn.i, corn.x, -0.05 + 0.01 * abs(sin(corn.x * 9))); LIFE.s.frame(corn.i, F('bl7'), corn.v > 0); }
      { old2.x += old2.v * dt; if (old2.x < 452) old2.x = 470; LIFE.s.move(old2.i, old2.x, -0.05 + 0.012 * abs(sin(old2.x * 6))); LIFE.s.look(old2.i, Math.min(sstep(452, 454, old2.x), 1 - sstep(468, 470, old2.x))); }
      { kid.x += kid.v * dt; if (kid.x > 466) kid.x = 451; const e = Math.min(sstep(451, 452.5, kid.x), 1 - sstep(464.5, 466, kid.x)); NEAR.s.move(kid.i, kid.x, -0.05 + 0.06 * abs(sin(kid.x * 5))); NEAR.s.look(kid.i, e);
        const kx = kid.x - 2.2 + 0.4 * sin(T * 0.7), ky = 4.6 + 0.4 * sin(T * 0.9); NEAR.s.move(kid.k, kx, ky); NEAR.s.rot(kid.k, 0.2 * sin(T * 1.3)); NEAR.s.look(kid.k, e);
        const a = [kx + 0.05, ky - 0.25], b = [kid.x + 0.25, 0.95]; NEAR.s.move(KL, b[0], b[1]); NEAR.s.size(KL, Math.hypot(a[0] - b[0], a[1] - b[1]), 0.025); NEAR.s.rot(KL, Math.atan2(a[1] - b[1], a[0] - b[0])); NEAR.s.look(KL, e * 0.8); }
      // the coconut seller: up and down by his cart, in the open, his feet stepping (two paintings)
      { vend.x += vend.v * dt; if (vend.x > 448.4 || vend.x < 443.8) vend.v = -vend.v; vend.ph += abs(vend.v) * dt * 1.6; const n = (vend.ph % 1) < 0.5 ? 'pf11' : 'pf12', h = 2.38; vend.L.s.frame(vend.i, F(n), vend.v < 0); vend.L.s.size(vend.i, h * asp(n), h); vend.L.s.move(vend.i, vend.x, -0.04 + 0.01 * abs(sin(vend.ph * PI * 2))); }
    }
    // ---- the summit
    if (ST.ph >= 5) summitTick(S, dt, T);
    // ---- the clip-in, the launch, the flight, the landing
    flightTick(S, dt, T);
    // ---- the light: morning in the jungle, gold on top, the sunset over the flight
    // (the morning valley's painting has the statue far off on its peak: it has gone before the near summit comes in, so there is never two)
    // (owner r15d: on the sand the view is at eye level: past the flight's end the far painting behind the bay is swapped for the beach's own
    // (the open sea to a low horizon, the sun on it), and the bay dissolves into it while the glider comes down to land; its sun glow follows)
    if (S.px < 300) { if (bd.u.uA.value !== W.tex.back) { bd.u.uA.value = W.tex.back; bd.o.sun = [0.88, 0.8]; } bd.u.uMix.value = sstep(84, 118, S.px); }
    else { if (bd.u.uA.value !== W.tex.back3) bd.u.uA.value = W.tex.back3; const k = sstep(419, 435.5, S.px); bd.u.uMix.value = 1 - k; bd.o.sun = k > 0.5 ? [0.68, 0.64] : [0.88, 0.8]; }
    // ---- sound beds
    // (every one-shot preloaded with the beds: the game skips a sound that has not loaded yet, so moments played silent)
    if (audio.ready && !SND.pre) { SND.pre = true; try { audio.sfxLoad(['ri_bell', 'ri_depart', 'ri_arrive', 'ri_tamb', 'ri_macaw', 'ri_flap', 'ri_parrots', 'ri_marmoset', 'ri_gasp', 'ri_laughw', 'ri_gust', 'ri_whoosh', 'ri_oldlaugh', 'ri_buckle', 'ri_launch', 'ri_land', 'ri_cheer', 'ri_toucan']); } catch (e) { /* not ready */ } }
    if (audio.ready && !SND.beds) { SND.beds = { j: audio.bed('ri_jungle', { rev: 0.05 }), tr: audio.bed('ri_train', { rev: 0.02 }), te: audio.bed('ri_terrace', { rev: 0.04 }), w: audio.bed('ri_wind', { rev: 0.02 }), b: audio.bed('ri_beach', { rev: 0.04 }), sa: audio.bed('ri_samba', { rev: 0.06 }) }; }
    DK.t = Math.max(0, DK.t - dt / 1.5); B_SA.dip = Math.max(0, B_SA.dip - dt);
    if (DK.back) { DK.back.at -= dt; if (DK.back.at <= 0) { try { audio.musicDuck(lerp(DK.back.k, 1, 0.55), 0.8); } catch (e) { /* not ready */ } DK.back = null; } }
    if (SND.beds) { const B = SND.beds, x = S.px, fl = ST.ph >= 7 && ST.ph <= 9, dk = 1 - 0.4 * sm(Math.min(1, DK.t * 1.6));
      B.j.set(dk * (1 - 0.3 * Math.min(1, B_SA.dip)) * (0.7 * (1 - sstep(118, 132, x)) + 0.25 * sstep(186, 196, x) * (1 - sstep(205, 215, x))));
      B.tr.set(ST.ph >= 2 && ST.ph <= 4 ? dk * (1 - 0.3 * Math.min(1, B_SA.dip)) * 0.8 * Math.min(1, C.v / 1.5 + 0.25) : 0); B.tr.rate && B.tr.rate(0.85 + 0.15 * Math.min(1, C.v / 2.7));
      B.te.set(dk * (1 - 0.3 * Math.min(1, B_SA.dip)) * sstep(122, 134, x) * (1 - sstep(184, 196, x)) * 0.8);
      B.w.set(fl ? dk * (1 - 0.3 * Math.min(1, B_SA.dip)) * (0.55 + 0.25 * Math.min(1, (H.gv || 0) / 7)) : 0, 0, ST.sig > 0.3 ? 1400 : 4000);
      B.b.set(dk * (1 - 0.3 * Math.min(1, B_SA.dip)) * sstep(395, 425, x) * 0.85);
      B.sa.set(dk * (1 - 0.3 * Math.min(1, B_SA.dip)) * Math.max(0, 1 - abs(x - BUSKX) / 16) * 0.75, clamp((BUSKX - x) / 12, -0.8, 0.8)); }
  });

  // ---------------------------------------------------------------- the macaw at the window
  const MCL = W.layer(0.01, { cap: 2, dynamic: true, page: 2 }), mcI = MCL.put('bf0', 0, -99, 0.9, { ax: 0.5, ay: 0.5 });
  MCL.s.mesh.renderOrder = CFR.s.mesh.renderOrder + 0.1;
  function macawTick(S, dt, T) {
    const m = H.mac, c = W.camper; m.t += dt;
    const an = floorAt(S.px), hw = c.hand ? [an[0] + c.hand[0] * cos(C.th) - c.hand[1] * sin(C.th), an[1] + c.hand[0] * sin(C.th) + c.hand[1] * cos(C.th)] : null;
    // outside the carriage it flies in front of its wall; perched on the hand in the window it is inside, behind the window frame
    MCL.s.mesh.renderOrder = m.st === 3 || (m.st === 2 && m.t > 0.7) ? CFR.s.mesh.renderOrder - 0.05 : CFR.s.mesh.renderOrder + 0.1;
    const sill = carPt(SEATU + 0.06, TR.sill);
    // (owner r15b: a big bird beats slowly: the eight-frame cycle at ~2.2 beats a second, drawn about its head so the body holds still)
    const MHD = [0.47, 0.51, 0.72, 0.86, 0.86, 0.55, 0.5, 0.75];
    const fly = (x, y, k) => { const q = ((T * 2.2 * 7) | 0) % 7, fr = 'mc' + q, h = 1.05 * k * M(fr).oh / 1459, w = h * asp(fr); MCL.s.frame(mcI, F(fr), false); MCL.s.size(mcI, w, h); MCL.s.move(mcI, x - 0.4 * w, y - (MHD[q] - 0.5) * h); MCL.s.rot(mcI, 0); };
    const sit = (x, y, fr) => { const hm = 0.82; MCL.s.frame(mcI, F(fr), false); MCL.s.size(mcI, hm * asp(fr), hm); MCL.s.move(mcI, x + 0.02, y - hm * 0.02); MCL.s.rot(mcI, C.th); };
    // st 0: flying in alongside, st 1: hovering by the window (the prompt), st 2: landing on the arm, st 3: perched, st 4: off again
    if (m.st === 0) { const k = sm(Math.min(1, m.t / 2.2)); fly(lerp(m.x, sill[0] + 0.9, k), lerp(m.y, sill[1] + 0.7, k) + 0.1 * sin(T * 3), 1); if (m.t > 2.2) { m.st = 1; m.t = 0; } }
    else if (m.st === 1) { fly(sill[0] + 0.9 + 0.12 * sin(T * 1.7), sill[1] + 0.7 + 0.1 * sin(T * 2.3), 1); if (m.t > 6) { m.st = 4; m.t = 0; } }
    else if (m.st === 2) { const k = sm(Math.min(1, m.t / 0.9)), tx = hw ? hw[0] + 0.14 : sill[0], ty = hw ? hw[1] + 0.02 : sill[1]; if (k < 1) fly(lerp(sill[0] + 0.9, tx, k), lerp(sill[1] + 0.7, ty + 0.3, k), 1); else sit(tx, ty, 'mh1');
      if (m.t > 0.9 && !m.landed) { m.landed = true; mom('ri_flap', { g: 0.22 }, 0.7); S.dogBark = false; notice(S, tx, 3, 3); } if (m.t > 1.2) { m.st = 3; m.t = 0; } }
    else if (m.st === 3) { const tx = hw ? hw[0] + 0.14 : sill[0], ty = hw ? hw[1] + 0.02 : sill[1]; sit(tx, ty, m.t > 1.6 && m.t < 3.4 ? 'mh7' : 'mh1'); if (m.t > 1.5 && !m.sq) { m.sq = true; mom('ri_macaw', { g: 0.33 }, 0.7); } if (m.t > 5) { m.st = 4; m.t = 0; mom('ri_flap', { g: 0.4 }); } }
    else if (m.st === 4) { const k = m.t / 2.5; fly(sill[0] + 0.9 + k * 9, sill[1] + 0.8 + k * 4, 1); if (k >= 1) { m.st = 5; MCL.s.move(mcI, 0, -99); } }
  }

  // ---------------------------------------------------------------- the summit
  function summitTick(S, dt, T) {
    const x = S.px;
    // the busker's beat: he swaps between his two playing poses with the samba, laughs at the end of a phrase
    { const ph = (T / 3.2) % 1; busk.set(ph < 0.45 ? 'pb0' : ph < 0.9 ? 'pb1' : 'pb2'); busk.bob = 0.02 * abs(sin(T * PI * 2.1)); }
    // the marmoset at the kiosk
    if (!H.mm && x > KIOSKX - 9 && x < KIOSKX + 9) H.mm = { st: 0, t: 0, x: KIOSKX + 0.9, y: TERY + 1.05, tx: KIOSKX + 3.05 };
    if (H.mm) marmTick(S, dt, T);
    // (the camera comes in on the steal and the chase, between the camper and the marmoset)
    { const on = H.mm && H.mm.st <= 4 && !(H.mm.st === 4 && H.mm.back && H.mm.t2 > 2.5) && abs(x - KIOSKX) < 10; ST.mm = lerp(ST.mm || 0, on ? 1 : 0, ease(dt, on ? 1.2 : 0.8)); if (H.mm) ST.mmX = lerp(ST.mmX === undefined ? H.mm.x : ST.mmX, (x + (H.mm.st >= 2 && H.mm.st <= 3 ? H.mm.x : KIOSKX + 0.6)) / 2, ease(dt, 2)); }
    // the old man's hat
    if (!H.hat && x > HATX - 9) { H.hat = { st: 0, t: 0, x: HEAD[0], y: HEAD[1], r: 0 }; H.hatO = HATL.s.mesh.renderOrder; }
    if (H.hat) hatTick(S, dt, T);
    if (x > RAMP0 - 2 && !H.atRamp) H.atRamp = true;
    ST.close = H.close || 0;
  }
  const breadTex = (() => { const t = new THREE.Texture(W.imgs.bt7); t.needsUpdate = true; t.premultiplyAlpha = true; t.colorSpace = THREE.NoColorSpace; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; W.keep({ dispose: () => t.dispose() }); return t; })();
  function marmTick(S, dt, T) {
    const m = H.mm; m.t += dt;
    // (owner r15b: one animal, one size: each painting's height set so her head is the same ~0.22 m in every pose, at the stall and on the lamp)
    const SMH = { sm0: 0.5, sm2: 0.41, sm4: 0.5, sm5: 0.57 };
    const put = (n, x, y, k = 1, fl = false) => { const h = (SMH[n] || 0.62) * k; MK.s.frame(mkI, F(n), fl); MK.s.size(mkI, h * asp(n), h); MK.s.move(mkI, x, y); MK.s.look(mkI, 1); };
    // (a painted frame at its own scale; ax: where on it the post or the paw line is, as a share of its width from the left)
    const MMS = 1.1 * 0.62 / 1060, putM = (n, x, y, ax) => { const h = M(n).oh * MMS, w = h * asp(n); MK.s.frame(mkI, F(n), false); MK.s.size(mkI, w, h); MK.s.move(mkI, x + (0.5 - ax) * w, y); MK.s.look(mkI, 1); };
    // st 0: it creeps along the counter and snatches a roll (the lady gasps), st 1: it sits eating (prompt), st 2: chased along the terrace
    // and up the lamp post (stb3 left of the statue), st 3: it drops the roll, Moss catches it, st 4: back to the kiosk, the lady laughs
    if (m.st === 0) { put(m.t < 1.4 ? 'sm2' : 'sm5', KIOSKX + 0.9 - 0.4 * Math.min(1, m.t / 1.4), TERY + 1.02); if (m.t > 1.4 && !m.grab) { m.grab = true; S.busy = Math.max(S.busy || 0, 1.6); lady.set('pb4'); mom('ri_marmoset', { g: 0.28 }, 0.85); mom('ri_gasp', { g: 0.45 }); notice(S, KIOSKX + 0.5, 3, 3); } if (m.t > 2.4) { m.st = 1; m.t = 0; } }
    else if (m.st === 1) { if (!m.free) { m.free = true; S.busy = 0; } put('sm5', KIOSKX + 0.5, TERY + 1.02); if (m.t > 9) { m.st = 2; m.t = 0; m.self = true; } }
    // (owner r15: a real run and climb: it bounds along the paving (leap, gather, push) and goes up the post hand over hand, its back to us,
    // gripping the post on its left; MMS: metres per pixel of the painted frames, so every frame keeps the animal's size)
    else if (m.st === 2) { const k = Math.min(1.0, m.t / 2.6), run = k < 0.6;
      if (run) { const q = (m.t * 9) | 0, n = ['mm6', 'mm7', 'mm8', 'mm7'][q % 4], mx = lerp(KIOSKX + 0.5, m.tx - 0.25, k / 0.6); m.x = mx; putM(n, mx, TERY - 0.02 + (n === 'mm7' ? 0 : 0.06 + 0.06 * abs(sin(m.t * 14))), 0.5); }
      else { const kc = (k - 0.6) / 0.4, up = sm(kc) * 1.9, n = 'mm' + [0, 1, 2, 3, 4][((m.t * 7) | 0) % 5]; m.x = m.tx; putM(n, m.tx, TERY - 0.25 + up, 0.72); }
      if (m.t > 2.6) { m.st = 3; m.t = 0; } }
    else if (m.st === 3) { putM(m.t % 1.6 < 0.8 ? 'mm1' : 'mm3', m.tx, TERY - 0.25 + 1.9, 0.72); const ty = TERY + 1.9 - 4 * Math.max(0, m.t - 1.2) ** 2 * 3; SNK.s.look(snkI, m.t > 1.2 && !m.self ? 1 : 0); SNK.s.move(snkI, m.tx - 0.15, Math.max(ty, S.dog.y + 0.45));
      if (m.t > 1.2 && !m.drop) { m.drop = true; mom('ri_marmoset', { g: 0.4 }); }
      if (m.t > 2.0) { m.st = m.self ? 5 : 4; m.t = 0; SNK.s.look(snkI, 0); if (!m.self && W.dog.setCarry) { W.dog.setCarry({ tex: breadTex, h: 0.12, ox: 0, oy: 0 }); } } }
    else if (m.st === 4) { put('sm0', m.tx + 0.1, TERY + 2.0); if (abs(S.dog.x - (KIOSKX - 0.95)) < 0.2 && !m.back) { m.back = true; lady.set('pb5'); mom('ri_laughw', { g: 0.5 }); if (W.dog.setCarry) W.dog.setCarry(null); m.t2 = 0; } if (m.back) { m.t2 += dt; if (m.t2 > 2.5) lady.set('pb6'); if (m.t2 > 5) { lady.set('pb3'); m.st = 5; } } }
    else if (m.st === 5) { put('sm0', m.tx + 0.1, TERY + 2.0); }
  }
  const hatTex = (() => { const t = new THREE.Texture(W.imgs.bt1); t.needsUpdate = true; t.premultiplyAlpha = true; t.colorSpace = THREE.NoColorSpace; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; W.keep({ dispose: () => t.dispose() }); return t; })();
  const HEAD = [HATX - 0.07, TERY - 0.14 + 1.62 * 2.12 / 1.72];   // where the hat sits on the old man's head (he faces left, toward the path)
  function hatTick(S, dt, T) {
    const h = H.hat, c = W.camper; h.t += dt;
    const handW = () => (c.hand ? [S.px + c.hand[0] * S.facing, S.py + c.hand[1]] : [S.px + 0.3 * S.facing, S.py + 1.0]);
    // st 0 on his head; 1 a gust lifts it off and tumbles it back along the path; 2 it lies there (the prompt); 3 picked up; 4 carried (given back
    // on walking up to him); 5 put back on his head, he tips it with a big smile; 7 walked past it: Moss fetches it to him
    if (h.st === 0) { HATL.s.look(hatI, 0); if (S.px > HATX - 7) { h.st = 1; h.t = 0; old.set('pa3'); mom('ri_gust', { g: 1.0 }, 0.75, 3); mom('ri_whoosh', { g: 0.45 }, 0.45, 3); B_SA.dip = 1.6; notice(S, HATX - 2, 3, 2); } }
    if (h.st === 1) { const k = Math.min(1, h.t / 1.5); h.x = lerp(HEAD[0], HATX - 2.8, k); h.y = lerp(HEAD[1], TERY + 0.07, sm(k)) + sin(PI * k) * 0.8; h.r -= dt * 6;
      HATL.s.look(hatI, 1); HATL.s.frame(hatI, F(k < 0.85 ? 'bt2' : 'bt1'), false); HATL.s.move(hatI, h.x, h.y); HATL.s.rot(hatI, k < 1 ? h.r : 0); if (k >= 1) { h.st = 2; h.t = 0; HATL.s.rot(hatI, 0); } }
    if (h.st === 2) { HATL.s.move(hatI, h.x + 0.02 * sin(h.t * 2.3), TERY + 0.07); HATL.s.rot(hatI, 0.04 * sin(h.t * 2.3)); if (S.px > h.x + 1.8) { h.st = 7; h.t = 0; } }
    if (h.st === 3) { const hw = handW(), k = sstep(0.45, 0.95, h.t); HATL.s.move(hatI, lerp(h.x, hw[0], k), lerp(TERY + 0.07, hw[1], k)); HATL.s.rot(hatI, 0); if (h.t > 1.15) { h.st = 4; h.t = 0; } }
    if (h.st === 4) { const hw = handW(); HATL.s.move(hatI, hw[0], hw[1]); }
    if (h.st === 5) { W.camIn = { reachUp: h.t < 1.15 ? 1 : 0 }; const hw = handW(), k = sstep(0.4, 1.0, h.t);
      HATL.s.move(hatI, lerp(hw[0], HEAD[0], k), lerp(hw[1], HEAD[1], k)); if (h.t > 1.0 && !h.on) { h.on = true; old.set('pa4'); mom('ri_oldlaugh', { g: 1.2 }, 0.3, 3); B_SA.dip = 2.5; }
      if (h.t > 1.13) HATL.s.look(hatI, 0); if (h.t > 1.6) W.camIn = null; if (h.t > 5) { h.st = 6; old.set('pa2'); } }
    if (h.st === 7) { HATL.s.look(hatI, h.inMouth ? 0 : 1); if (h.given && h.t2 !== undefined) { h.t2 += dt; if (h.t2 > 4.5) { h.st = 6; old.set('pa2'); } } }
    // the hat in his hand is drawn over the camper; lying on the floor it is behind him
    HATL.s.mesh.renderOrder = h.st === 3 || h.st === 4 || h.st === 5 ? W.dogFront.mesh.renderOrder + 0.2 : H.hatO;
  }

  // ---------------------------------------------------------------- the clip-in, the run, the flight, the landing
  const sigX = [296, 345], wideX = [352, 386];
  const glWorld = (S, hc, pitch) => { // the glider's keel at the camper's frame point hc, turned by pitch
    return { kx: S.px + hc[0], ky: S.py + hc[1], pitch }; };
  const glPt = (G, f) => { const lx = (f[0] - GK[0]) * GLW, ly = -(f[1] - GK[1]) * GLH, c = cos(G.pitch), s = sin(G.pitch); return [G.kx + lx * c - ly * s, G.ky + lx * s + ly * c]; };
  // Moss's tether: from the D-ring on the top of his harness (his back, live from his pose) to a ring on the camper's harness by the pack's
  // shoulder strap; a short soft strap that sags between them and shivers in the wind
  const tether = (S, gr, T, on) => {
    if (!on || !gr || !W.dog.petPts) { for (const i of tetS) TET.s.look(i, 0); for (const i of tetR) TET.s.look(i, 0); return; }
    const P = W.dog.petPts.back, f = S.dog.facing || 1, a = [S.dog.x + P[0] * f, S.dog.y + P[1] - 0.04];
    const cp = [lerp(gr.pack[0], gr.shN[0], 0.55), lerp(gr.pack[1], gr.shN[1], 0.55)], b = [S.px + cp[0], S.py + cp[1]];
    const air = ST.ph >= 7 ? 1 : 0, L = Math.hypot(b[0] - a[0], b[1] - a[1]), sag = 0.26 + 0.95 * L + (0.07 * sin(T * 5.1) + 0.025 * sin(T * 13.7)) * air;
    const mid = [(a[0] + b[0]) / 2 - (0.06 * sin(T * 3.3) + 0.03) * air, (a[1] + b[1]) / 2 - sag], q = (u) => [lerp(lerp(a[0], mid[0], u), lerp(mid[0], b[0], u), u), lerp(lerp(a[1], mid[1], u), lerp(mid[1], b[1], u), u)];
    for (let k = 0; k < 6; k++) { const p0 = q(k / 6), p1 = q((k + 1) / 6); TET.s.move(tetS[k], p0[0], p0[1]); TET.s.size(tetS[k], Math.hypot(p1[0] - p0[0], p1[1] - p0[1]) + 0.01, 0.035); TET.s.rot(tetS[k], Math.atan2(p1[1] - p0[1], p1[0] - p0[0])); TET.s.look(tetS[k], on); }
    TET.s.move(tetR[0], a[0], a[1]); TET.s.move(tetR[1], b[0], b[1]); TET.s.look(tetR[0], on); TET.s.look(tetR[1], on);
  };
  // (owner r15g: depth in the flock: a few birds close to the lens, big, soft (their paintings stored small, so they read out of focus) and
  // fast across the frame as the glider overtakes them; a few far off over the bay, small, hazy and slow; the mid flock round the glider between)
  { const NB = ['mc0', 'mc1', 'mc2', 'mc3', 'mc4', 'mc5', 'mc6', 'mc7', 'hy0', 'hy1', 'hy2', 'hy3', 'hy4', 'hy5', 'hy6', 'hy7', 'tc0', 'tc1', 'tc2', 'tc3', 'tc4', 'tc5'];
    for (const n of NB) { const im = W.imgs[n]; if (!im) continue; const ph = 300, pw = Math.round(im.width * ph / im.height); W.def('N' + n, pw, ph, (c, w, h) => c.drawImage(im, 0, 0, w, h), 0.42, 10); } }
  const NEARB = W.layer(5.5, { cap: 4, dynamic: true, page: 10 }), FARB = W.layer(-30, { fog: 0.3, cap: 6, dynamic: true, page: 2 });
  // (sp: kind; vy: where on the screen it crosses (from the bottom); vb: its own speed, slower than the glider's, so it is overtaken; k: size)
  const nearB = [{ sp: 'r', vy: 0.2, vb: 1.5, sz: 1.9, k: 0.4, t0: 0 }, { sp: 'h', vy: 0.23, vb: 2.2, sz: 2.0, k: 0.4, t0: 3.2 }, { sp: 't', vy: 0.16, vb: 1.0, sz: 2.3, k: 0.4, t0: 6.6 }].map((b) => Object.assign(b, { i: NEARB.put('Nmc0', 0, -99, 1, { ax: 0.5, ay: 0.5 }), ph: R() * 6, x: null, y: 0, wait: b.t0 }));
  const farB = [0, 1, 2, 3, 4].map((k) => ({ sp: k % 2 ? 'b' : 'r', i: FARB.put('mc0', 0, -99, 1, { ax: 0.5, ay: 0.5 }), ph: R() * 6, k: 0.9 + R() * 0.3, vy: [0.62, 0.66, 0.58, 0.7, 0.6][k], du: [0.1, 0.28, 0.55, 0.75, 0.9][k], x: null, y: 0 }));
  // (owner r15h: big visitors for the empty corners of the close flight frame, each a different bird: a great egret upper left, a blue-and-gold
  // macaw upper middle (under the caption while it shows), a frigatebird by the sun, a pair of green parakeets low right over the canopy)
  for (let k = 0; k < 6; k++) { W.art('eg' + k, 150, { page: 10 }); W.art('fb' + k, 150, { page: 10 }); }
  for (const n of ['mb0', 'mb1', 'mb2', 'mb3', 'mb4', 'mb5', 'mb6', 'mb7', 'tc6', 'tc7', 'tc8', 'tc9', 'tc10', 'tc11']) { const im = W.imgs[n]; if (!im) continue; const ph = 150, pw = Math.round(im.width * ph / im.height); W.def('V' + n, pw, ph, (c, w, h) => c.drawImage(im, 0, 0, w, h), 1, 10); }
  const VISL = W.layer(2.0, { cap: 6, dynamic: true, page: 10 });
  const VHD = { eg0: [0.9, 0.33], eg1: [0.9, 0.48], eg2: [0.89, 0.9], eg3: [0.9, 0.66], eg4: [0.89, 0.89], eg5: [0.9, 0.72], fb0: [0.91, 0.61], fb1: [0.89, 0.52], fb2: [0.92, 0.61], fb3: [0.9, 0.72], fb4: [0.89, 0.57], fb5: [0.89, 0.47],
    mb0: [0.9, 0.44], mb1: [0.9, 0.52], mb2: [0.9, 0.65], mb3: [0.9, 0.89], mb4: [0.9, 0.87], mb5: [0.9, 0.53], mb6: [0.9, 0.5], mb7: [0.9, 0.47], tc6: [0.87, 0.37], tc7: [0.89, 0.37], tc8: [0.91, 0.69], tc9: [0.91, 0.8], tc10: [0.92, 0.87], tc11: [0.91, 0.69] };
  // (cyc: wingbeat frames in order, gl: the glide frame, rate: beats a second, glide: share of the time spent gliding, oh: the reference frame's raw height;
  // u, v: the corner it visits (desktop, then phone), fr: its height as a share of the frame's, t0: when in the 8 s round it comes)
  const VSP = { e: { pre: 'eg', cyc: [0, 1, 3, 4, 2, 1], gl: 5, rate: 0.9, glide: 0.35, oh: 1314, v: '' }, f: { pre: 'fb', cyc: [0, 1, 2, 3, 2, 1], gl: 5, rate: 0.5, glide: 0.65, oh: 1260, v: '' },
    b: { pre: 'mb', cyc: [0, 1, 2, 3, 4, 5, 6], gl: 7, rate: 1.1, glide: 0.35, oh: 1436, v: 'V' }, g: { pre: 'tc', cyc: [6, 7, 8, 10, 9, 8], gl: 11, rate: 2.0, glide: 0.15, oh: 703, v: 'V' } };
  // (owner v22: the egret popped up in its corner: every visitor now flies in from beyond its nearest frame edge (ed: l, r or t) and back out
  // through it; nothing fades in or out inside the frame; each comes 0.9 s earlier, so it is in its corner when it was fully faded up before)
  const visit = [{ sp: 'e', u: [0.11, 0.2], v: [0.79, 0.78], fr: 0.17, t0: -0.9, ed: 'l' }, { sp: 'b', u: [0.47, 0.52], v: [0.89, 0.9], fr: 0.15, t0: 1.1, cap: true, ed: 't' }, { sp: 'f', u: [0.86, 0.82], v: [0.83, 0.8], fr: 0.17, t0: 3.1, ed: 'r' },
    { sp: 'g', u: [0.8, 0.76], v: [0.37, 0.3], fr: 0.11, t0: 4.5, ed: 'r' }, { sp: 'g', u: [0.87, 0.85], v: [0.33, 0.27], fr: 0.1, t0: 4.75, ed: 'r' }].map((b) => Object.assign(b, { i: VISL.put('eg0', 0, -99, 1, { ax: 0.5, ay: 0.5, alpha: 0 }), ph: R() * 6, vc: null }));
  const FLOCKF = W.layer(1.2, { cap: 4, dynamic: true, page: 2 });
  const flockF = []; for (let k = 0; k < 2; k++) flockF.push({ i: FLOCKF.put('mb0', 0, -99, 1.1, { ax: 0.5, ay: 0.5 }), sp: k ? 'r' : 'b', ph: R() * 6, dx: 3.6 + k * 1.7, dy: -1.6 - k * 0.45, k: 1.15 });   // (ahead and below the pair: never across their faces)
  W.dbgRioBirds = () => ({ FLOCK, flock, FLOCKF, flockF, NEARB, nearB, FARB, farB, VISL, visit });   // (r19 probe: the flight's birds)
  H.prone = H.prone || 0;
  function flightTick(S, dt, T) {
    const c = W.camper, x = S.px;
    // ---- the glider's place and the camper's pose
    if (ST.ph === 6) {
      H.ct += dt; S.vel = 0; H.close = H.ct > 0.15 ? 1 : 0;
      if (!H.hintOff) { H.hintOff = true; const hi = document.getElementById('hint'); if (hi) hi.style.opacity = 0; }
      if (H.ct < 0.6) S.px = lerp(S.px, GX0, ease(dt, 5));
      // kneel while Moss hops up and the instructor buckles his harness, then up with the glider
      const bk = H.onPack ? H.bk : 99;
      S.kneelT = H.ct > 0.3 && H.ct < bk + 1.4 ? 0.2 : 0;
      // (the beat waits at 2.0 until Moss is at heel: he never flies in from afar)
      if (H.ct > 2.0 && !H.mossHeel) H.ct = 2.0;
      if (!H.onPack) instr.set('pc4');
      else if (H.ct < bk + 1.3) instr.set('pc5');
      if (H.onPack && H.ct > bk + 0.75 && !H.buck) { H.buck = true; mom('ri_buckle', { g: 0.65 }, 0.9, 1.2); }
      if (H.onPack && H.ct > bk + 1.4) instr.set('pc6');
      H.gl = sstep(bk + 1.4, bk + 2.4, H.ct);
    }
    if (ST.ph === 7) {
      if (x >= LIFT) { setPh(8); H.flying = true; H.t8 = 0; mom('ri_whoosh', { g: 0.28 }, 0.85); B_SA.dip = 1; instr.set('pc7'); W.ctlHint = true; }
    }
    if (ST.ph === 8) {
      H.t8 = (H.t8 || 0) + dt; H.prone = Math.min(1, H.prone + dt / 1.3);
      if (x >= 426) { setPh(9); mom('ri_whoosh', { g: 0.17 }, 0.75); }
    }
    if (ST.ph === 9) { H.prone = Math.max(0, H.prone - dt / 1.0); if (x >= LANDX - 0.2 && !H.touch) { H.touch = true; mom('ri_land', { g: 0.7 }, 0.4, 3); B_SA.dip = 2; } if (H.gv < 0.05 && x > LANDX) { setPh(10); H.dn = 0; mom('ri_cheer', { g: 1.9 }, 0.3, 3.5); B_SA.dip = 2.6; } }
    if (ST.ph === 10) { H.dn = (H.dn || 0) + dt; H.gl = 1 - sstep(0.8, 2.0, H.dn); S.kneelT = H.dn > 0.2 && H.dn < 1.4 ? 0.2 : 0; if (H.dn < 2.3) { S.busy = Math.max(S.busy, 0.1); S.vel = 0; } }
    const flying = ST.ph >= 7 && ST.ph <= 9, gw = ST.ph === 6 ? H.gl : ST.ph === 10 ? H.gl : flying ? 1 : 0;
    // the keel: resting on its bar on the deck before; over his head lifted; above his back flying
    const pr = sm(H.prone || 0), hcU = [0.3, 2.28], hcP = [0.2, 2.42], pitch = flying ? 0.04 * sin(T * 0.7) + 0.02 * sin(T * 1.9) + (ST.ph === 9 ? 0.16 * (1 - pr) : 0) : 0;
    let G;
    if (ST.ph < 6 || (ST.ph === 6 && gw <= 0)) G = { kx: GX0 + 0.1, ky: RAMPY0 + 0.0 + (GB[1] - GK[1]) * GLH * 1 - 0.02 + (RAMPY1 - RAMPY0) * ((GX0 - RAMP0) / (RAMP1 - RAMP0)), pitch: -0.05 };
    else if (ST.ph === 10 && gw <= 0) G = H.restG || (H.restG = { kx: STOPX - 1.3, ky: (GB[1] - GK[1]) * GLH - 0.02, pitch: 0.0 });
    else { const hc = [lerp(hcU[0], hcP[0], pr), lerp(hcU[1], hcP[1], pr)]; const base = glWorld(S, hc, pitch);
      if (ST.ph === 6 || ST.ph === 10) { const rest = ST.ph === 6 ? { kx: GX0 + 0.1, ky: RAMPY0 + (GB[1] - GK[1]) * GLH - 0.02 + (RAMPY1 - RAMPY0) * ((GX0 - RAMP0) / (RAMP1 - RAMP0)), pitch: -0.05 } : { kx: STOPX - 1.3, ky: (GB[1] - GK[1]) * GLH - 0.02, pitch: 0 }; const k = sm(gw); G = { kx: lerp(rest.kx, base.kx, k), ky: lerp(rest.ky, base.ky, k), pitch: lerp(rest.pitch, base.pitch, k) }; if (ST.ph === 10) H.restG = rest; }
      else G = base; }
    GL.s.move(glI, G.kx, G.ky); GL.s.rot(glI, G.pitch); GLF.s.move(glFI, G.kx, G.ky); GLF.s.rot(glFI, G.pitch);
    // the hands: on the uprights at the shoulders standing, on the base bar's middle lying in the harness (both relative to the camper's frame)
    if (gw > 0.001 || ST.ph === 6 || (ST.ph === 10 && !H.down)) {
      const up = (f0, f1, y) => { const a = glPt(G, f0), b = glPt(G, f1), t = clamp((a[1] - y) / Math.max(0.01, a[1] - b[1]), 0, 1); return [lerp(a[0], b[0], t), lerp(a[1], b[1], t)]; };
      // (the near hand holds the upright below his shoulder: raised to it, his arm hid his face on the run)
      const shY = S.py + 1.42, uN = up(GK, GBL, S.py + 1.12), uF = up(GK, GBR, shY);
      const bm = glPt(G, GB), bl = glPt(G, GBL), br = glPt(G, GBR);
      const gN = [lerp(uN[0], lerp(bm[0], bl[0], 0.18), pr), lerp(uN[1], bm[1] + 0.03, pr)], gF = [lerp(uF[0], lerp(bm[0], br[0], 0.18), pr), lerp(uF[1], bm[1] + 0.03, pr)];
      W.camIn = { speed: ST.ph === 7 ? S.vel : ST.ph === 9 && H.touch ? S.vel : ST.ph === 6 || ST.ph === 10 ? 0 : flying ? 0 : 0,
        glide: { w: Math.max(gw, 0.002), prone: pr, grip: [gN[0] - S.px, gN[1] - S.py], gripF: [gF[0] - S.px, gF[1] - S.py], sway: flying ? 1 : 0, look: ST.sig > 0.5 ? 0.3 : 0, harness: H.onPack || ST.ph >= 7 }, wind: flying ? 1 : 0 };
      // the hang strap from the keel to the harness, Moss's tether from his harness to the camper's
      const gr = c.glR;
      if (gr && (H.onPack || flying)) { const a = [G.kx, G.ky], b = [S.px + gr.hang[0], S.py + gr.hang[1]]; STR.s.move(strI, a[0], a[1]); STR.s.size(strI, Math.hypot(b[0] - a[0], b[1] - a[1]), 0.07); STR.s.rot(strI, Math.atan2(b[1] - a[1], b[0] - a[0])); STR.s.look(strI, gw);
        tether(S, gr, T, H.onPack && !H.down && !DG.follow ? 1 : 0); }
      else { STR.s.look(strI, 0); tether(S, null, T, 0); }
    } else { STR.s.look(strI, 0); tether(S, null, T, 0); if (ST.ph === 6 || ST.ph === 10) W.camIn = null; }
    W.dogIn = H.onPack && !H.down ? { harness: true, wind: flying ? 1.7 : 0.2 } : null;
    // no shadows in the air; Moss sits on the pack: none for him either
    if (ST.ph >= 6) { W.shadows.s.look(0, flying && x > LIFT + 0.3 ? 0 : 0.8); W.shadows.s.look(1, H.onPack && !H.down ? 0 : 0.7); }
    // the signature: the macaws join the glider; the camera comes in close beside the pair; then wide as the city lights come on
    ST.sig = lerp(ST.sig, flying && x > sigX[0] && x < sigX[1] ? 1 : 0, ease(dt, x > sigX[0] && x < sigX[1] ? 0.7 : 0.9));
    ST.wide = lerp(ST.wide, flying && x > wideX[0] && x < wideX[1] ? 1 : 0, ease(dt, 0.6));
    const fk = flying ? sstep(sigX[0] - 22, sigX[0] - 8, x) * (1 - sstep(wideX[1] - 4, wideX[1] + 10, x)) : 0;
    // (on a phone the macaws fly closer in round the pair, inside its narrow frame)
    const FK = W.gfx.cam.aspect < 1 ? 0.5 : 1;
    // (owner r15: smooth flight cycles: the macaws' eight frames, the toucan's and the parakeet's six; a glide now and then on the macaws' level frame)
    const flap = (b) => { const fast = b.sp === 'g' ? 2.4 : b.sp === 't' ? 1.6 : b.sp === 'i' ? 1.4 : b.sp === 'h' ? 1.05 : 1.15, ph = (T * (fast + b.k * 0.2) + b.ph) % 1, glide = b.sp !== 'g' && sin(T * 0.45 + b.ph) > 0.2;
      if (b.sp === 'r' || b.sp === 'b') return (b.sp === 'r' ? 'mc' : 'mb') + (glide ? 7 : (ph * 7) | 0);
      if (b.sp === 'h') return 'hy' + (glide ? 2 : [0, 2, 3, 4, 7, 5, 6, 1][(ph * 8) | 0]);
      if (b.sp === 'i') return 'ib' + (glide ? 5 : [0, 4, 2, 3, 4, 1][(ph * 6) | 0]);
      return 'tc' + ((b.sp === 'g' ? 6 : 0) + (glide ? 5 : [0, 1, 2, 4, 3, 2][(ph * 6) | 0])); };
    // (each frame drawn about its bird's head, measured on the paintings (from its left, from its foot), and at its own painted scale, so the
    // body stays put while the wings beat; BSZ: the wings-up frame's height, OHR: that frame's raw height)
    const BSZ = { r: 1.15, b: 1.15, t: 0.62, g: 0.42, h: 1.25, i: 0.95 }, OHR = { r: 1459, b: 1436, t: 840, g: 703, h: 1528, i: 1389 };
    const HD = { mc0: [0.9, 0.47], mc1: [0.9, 0.51], mc2: [0.9, 0.72], mc3: [0.9, 0.86], mc4: [0.9, 0.86], mc5: [0.9, 0.55], mc6: [0.9, 0.5], mc7: [0.9, 0.75],
      mb0: [0.9, 0.44], mb1: [0.9, 0.52], mb2: [0.9, 0.65], mb3: [0.9, 0.89], mb4: [0.9, 0.87], mb5: [0.9, 0.53], mb6: [0.9, 0.5], mb7: [0.9, 0.47],
      tc0: [0.68, 0.4], tc1: [0.63, 0.37], tc2: [0.61, 0.64], tc3: [0.62, 0.76], tc4: [0.61, 0.76], tc5: [0.61, 0.74], tc6: [0.87, 0.37], tc7: [0.89, 0.37], tc8: [0.91, 0.69], tc9: [0.91, 0.8], tc10: [0.92, 0.87], tc11: [0.91, 0.69],
      hy0: [0.9, 0.48], hy1: [0.91, 0.48], hy2: [0.91, 0.65], hy3: [0.91, 0.61], hy4: [0.89, 0.71], hy5: [0.91, 0.55], hy6: [0.9, 0.47], hy7: [0.89, 0.7],
      ib0: [0.91, 0.42], ib1: [0.91, 0.44], ib2: [0.9, 0.71], ib3: [0.9, 0.74], ib4: [0.91, 0.6], ib5: [0.91, 0.59] };
    const bird = (L, b, fr, hx, hy, k) => { const h = k * BSZ[b.sp] * M(fr).oh / OHR[b.sp], w = h * asp(fr), d = HD[fr] || [0.5, 0.5]; L.frame(b.i, F(fr), false); L.size(b.i, w, h); L.move(b.i, hx - (d[0] - 0.5) * w, hy - (d[1] - 0.5) * h); L.look(b.i, 1); };
    for (const b of flock) { const L = FLOCK.s; if (fk < 0.01) { L.move(b.i, 0, -99); continue; } const fr = flap(b);
      const bx = S.px + b.dx * FK + 0.6 * sin(T * 0.37 + b.ph) - (1 - fk) * 30, by = S.py + 1.1 + b.dy + 0.35 * sin(T * 0.53 + b.ph); bird(L, b, fr, bx, by, 0.82 * b.k); }
    for (const b of flockF) { const L = FLOCKF.s; const on = flying ? sstep(sigX[0] - 4, sigX[0] + 6, x) * (1 - sstep(sigX[1] - 2, sigX[1] + 8, x)) : 0; if (on < 0.01) { L.move(b.i, 0, -99); continue; } const fr = flap(b);
      bird(L, b, fr, S.px + 0.45 + (b.dx - 0.45) * FK + 0.4 * sin(T * 0.41 + b.ph) - (1 - on) * 24, S.py + 1.1 + b.dy + 0.25 * sin(T * 0.61 + b.ph), 1.05 * b.k); }
    // ---- depth: the near birds sweep across the frame (re-entering on the right after a pause), the far ones drift slowly over the bay
    { const on = flying ? sstep(LIFT + 8, LIFT + 16, x) * (1 - sstep(408, 416, x)) : 0, G = W.gfx, tall = G.cam.aspect < 1;
      const place = (L, b, fr, base, z, sz) => { const h = sz * BSZ[b.sp === 'h' ? 'h' : b.sp === 't' ? 't' : 'r'] * M(base).oh / OHR[b.sp === 'h' ? 'h' : b.sp === 't' ? 't' : 'r'], w = h * asp(base), d = HD[base] || [0.5, 0.5]; L.frame(b.i, F(fr), false); L.size(b.i, w, h); return [w, h, d]; };
      // (owner v22: a near bird came in from the edge still half see-through while the flight's birds faded up: now it is always solid, and
      // one already crossing finishes its pass out of the frame however the flight goes on, rather than fading out in the middle of it)
      for (const b of nearB) { const L = NEARB.s; if (b.x === null && on < 0.01) { L.move(b.i, 0, -99); b.wait = b.t0; continue; }
        if (b.x === null) { b.wait -= dt; if (b.wait > 0) { L.move(b.i, 0, -99); continue; } const u0 = G.project(S.camX, S.py, NEARB.z)[0], du = G.project(S.camX + 1, S.py, NEARB.z)[0] - u0;
          // (owner v22: on a phone it sets off wholly past the right edge: there the near birds are so big that the tail showed at 1.18)
          const fr0 = flap(b), pw = place(L, b, 'N' + fr0, fr0, NEARB.z, b.sz); b.x = S.camX + ((tall ? Math.max(1.18, 1.03 + 1.15 * pw[2][0] * pw[0] * du) : 1.18) - u0) / du; b.y = S.py; }
        b.x += b.vb * dt;
        const p = G.project(b.x, b.y, NEARB.z), dv = G.project(b.x, b.y + 1, NEARB.z)[1] - p[1]; b.y += ((tall ? b.vy * 0.8 : b.vy) + 0.012 * sin(T * 0.9 + b.ph) - p[1]) / dv * Math.min(1, dt * 4);
        if (p[0] < -0.25) { b.x = null; b.wait = 7 + R() * 5; L.move(b.i, 0, -99); continue; }
        const base = flap(b), [w, h, d] = place(L, b, 'N' + base, base, NEARB.z, b.sz); L.move(b.i, b.x - (d[0] - 0.5) * w, b.y - (d[1] - 0.5) * h); L.look(b.i, 1); }
      // (owner v22: the far specks over the bay came in over a second just after take-off: now a slow fade over 20 m (~3 s) while every eye is
      // on the glider leaving the ramp, and out again as slowly before the beach; they drift too slowly to fly in from an edge)
      const onF = flying ? sstep(LIFT + 6, LIFT + 26, x) * (1 - sstep(396, 416, x)) : 0;
      for (const b of farB) { const L = FARB.s; if (onF < 0.01) { L.move(b.i, 0, -99); b.x = null; continue; }
        if (b.x === null) { const u0 = G.project(S.camX, S.py, FARB.z)[0], du = G.project(S.camX + 1, S.py, FARB.z)[0] - u0; b.x = S.camX + (b.du - u0) / du; b.y = S.py + 6; }
        b.x += 5.6 * dt;
        const p = G.project(b.x, b.y, FARB.z), dv = G.project(b.x, b.y + 1, FARB.z)[1] - p[1]; b.y += (b.vy + 0.01 * sin(T * 0.6 + b.ph) - p[1]) / dv * Math.min(1, dt * 2);
        if (p[0] < -0.08) { const du = G.project(b.x + 1, b.y, FARB.z)[0] - p[0]; b.x += 1.15 / du; }
        const fr = flap(b), [w, h, d] = place(L, b, fr, fr, FARB.z, 0.75 * b.k); L.move(b.i, b.x - (d[0] - 0.5) * w, b.y - (d[1] - 0.5) * h); L.look(b.i, onF * 0.85); } }
    // ---- the visitors: each glides slowly through its corner of the close frame (leftward, as the glider overtakes it), then is gone till its next turn
    { const on = flying ? sm(ST.sig) : 0, G = W.gfx, tall = G.cam.aspect < 1, st = document.getElementById('story');
      const capOn = !!(st && st.textContent.trim() && parseFloat(getComputedStyle(st).opacity) > 0.05);
      const c0 = G.project(S.camX, S.py, VISL.z), dux = G.project(S.camX + 1, S.py, VISL.z)[0] - c0[0], dvy = G.project(S.camX, S.py + 1, VISL.z)[1] - c0[1];
      for (const b of visit) { const L = VISL.s; if (on < 0.01) { L.look(b.i, 0); L.move(b.i, 0, -99); continue; }
        // (a: how far in from its edge it is: it slides in over 1.8 s, glides its corner, slides back out; as the close frame ends it leaves early)
        const sp = VSP[b.sp], P = 8, tb = ((T - b.t0) % P + P) % P, life = 6.4, a = tb < life ? Math.min(sstep(0, 1.8, tb), 1 - sstep(life - 1.8, life, tb), on) : 0;
        if (a <= 0) { L.look(b.i, 0); L.move(b.i, 0, -99); continue; }
        const vt = (tall ? b.v[1] : b.v[0]) - (b.cap && capOn ? (tall ? 0.22 : 0.2) : 0); b.vc = b.vc === null ? vt : lerp(b.vc, vt, ease(dt, 1.5));
        const u = (tall ? b.u[1] : b.u[0]) + (tall ? 0.07 : 0.09) * (1 - 2 * tb / life), v = b.vc + 0.012 * sin(T * 0.8 + b.ph);
        const ph = (T * sp.rate + b.ph) % 1, gl = sin(T * 0.35 + b.ph) > 1 - 2 * sp.glide, n = sp.pre + (gl ? sp.gl : sp.cyc[(ph * sp.cyc.length) | 0]);
        const h = (b.fr * (tall ? 0.62 : 1)) / dvy * M(n).oh / sp.oh, w = h * asp(n), d = VHD[n] || [0.5, 0.5];
        // (out: the shift that puts its widest frame wholly past the edge, in frame units; the head is at (u, v), d its place in the painting)
        const n0 = sp.pre + sp.gl, h0 = (b.fr * (tall ? 0.62 : 1)) * M(n0).oh / sp.oh, wu = h0 / dvy * asp(n0) * dux * 1.25, hv = h0 * 1.25, k = 1 - a;
        const out = b.ed === 'l' ? -(u + wu + 0.03) : b.ed === 'r' ? 1.03 - u + wu : 1.03 - v + hv, uu = b.ed === 't' ? u : u + out * k, vv = b.ed === 't' ? v + out * k : v;
        L.frame(b.i, F(sp.v + n), false); L.size(b.i, w, h); L.move(b.i, S.camX + (uu - c0[0]) / dux - (d[0] - 0.5) * w, S.py + (vv - c0[1]) / dvy - (d[1] - 0.5) * h); L.look(b.i, 1); } }
    if (flying && x > sigX[0] - 10 && !H.sq) { H.sq = true; mom('ri_parrots', { g: 0.3 }, 0.85, 5); sfx('ri_macaw', { g: 0.2, at: 0.35 }); B_SA.dip = 1; }
  }
}

export const rioDef = {
  id: 'rio', cardInk: 'white', num: 'XXVII', title: 'Up the Mountain', sub: 'and off it', len: LEN, start: START, min: 1.5, end: END, endKind: 'walk',
  audio: Math.max(0, audio.biomeNames.indexOf('Up the Mountain')), surface: 'dirt', seed: 281,
  surfaceAt: (x) => (x < 20 ? 'wood' : x < 126 ? 'wood' : x < TER1 ? 'rock' : x < RAMP0 ? 'dirt' : x < LIFT ? 'wood' : 'sand'),
  look: { sunZ: -0.55, key: 0.22, rim: 0.6, rays: 0.4, dof: 0, cir: 0, con: 1.05, vig: 0.3, cook: 0.5, cookS: 0.05, cookV: [0.006, 0.002], cookC: [0.12, 0.1, 0.04] },
  fade: '#ffb27a', fadeIn: '#2e4a34', windAmt: 0.3,
  ground: rioGround, cam: rioCam,
  // the controls while flying (the game asks again when the glider leaves the ramp: W.ctlHint)
  rideHint: (touch) => (ST.ph >= 7 && ST.ph <= 9 ? (touch ? 'hold right to glide faster' : 'hold  →  to glide faster   ·   ←  to float') : null),
  // (one continuous pan: the morning painting's drift, then while it dissolves into the sunset one (x 84-118) a hermite ease to the
  // sunset's own start, same value and slope at both joins; it jumped a whole painting at x 120)
  backPan: (cx) => { const a = 0.2 + 0.55 * 96 / 120, sa = 0.55 / 120, sb = 0.3 / 330;
    if (cx <= 96) return 0.2 + sa * Math.max(0, cx);
    if (cx >= 120) return lerp(0.25, 0.55, clamp((cx - 120) / 330, 0, 1));
    const t = (cx - 96) / 24, t2 = t * t, t3 = t2 * t, L = 24; return (2 * t3 - 3 * t2 + 1) * a + (t3 - 2 * t2 + t) * sa * L + (-2 * t3 + 3 * t2) * 0.25 + (t3 - t2) * sb * L; },
  P: { light: '#ffe8bc', shade: '#1c2a2a', dir: 1,
    pine: ['#183020', '#28502e', '#4a7a40', '#9ac070'], leaf: ['#1c3a22', '#2e5a2e', '#5a8a3c', '#b0d070'], trunk: ['#3a2a1e', '#7a5a3a'],
    rock: ['#4a4a44', '#7a786c', '#b8b0a0'], grass: ['#2e5a2a', '#5a8a3a', '#a8c868'], moss: '#6a9a3a', snow: ['#9fb8d8', '#d8e6f2', '#ffffff'], cloud: ['#fff4e0', '#c0c8c8'] },
  // morning in the rainforest, gold on the summit, the sunset over the flight, dusk on the beach
  keys: [
    { at: 0, top: '#7aa8cc', mid: '#d8e4d8', bot: '#f4e6c4', sun: [0.88, 0.8], discC: '#fffbe8', sunR: 0.0001, glow: 0, sat: 1.04, tint: [1.0, 1.01, 0.98], sunC: '#fff0c8', fog: '#cfdcc8', amb: [0.96, 0.99, 0.94], bloom: 0.98, wind: 0.8, backMix: 0, rays: 0.55, rim: 0.6, key: 0.24 },
    { at: 0.22, top: '#7aa8cc', mid: '#e0e6d0', bot: '#f6e2b8', sun: [0.88, 0.8], discC: '#fffbe8', sunR: 0.0001, glow: 0, sat: 1.05, tint: [1.01, 1.0, 0.97], sunC: '#ffe8bc', fog: '#d8dcc0', amb: [1.0, 0.99, 0.92], bloom: 1.0, wind: 0.8, backMix: 0, rays: 0.5, rim: 0.7, key: 0.28 },
    { at: 0.3, top: '#6a9ccc', mid: '#e8d8b4', bot: '#f6d4a0', sun: [0.88, 0.62], discC: '#fff6e0', sunR: 0.0001, glow: 0, sat: 1.07, tint: [1.03, 0.99, 0.94], sunC: '#ffd494', fog: '#ecd2a8', amb: [1.04, 0.97, 0.88], bloom: 1.04, wind: 0.6, backMix: 1, rays: 0.45, rim: 0.95, key: 0.34 },
    { at: 0.42, top: '#5a7ab4', mid: '#e8b890', bot: '#f6b47c', sun: [0.8, 0.5], discC: '#fff0d8', sunR: 0.0001, glow: 0, sat: 1.09, tint: [1.05, 0.97, 0.92], sunC: '#ffb874', fog: '#e8b088', amb: [1.04, 0.92, 0.84], bloom: 1.08, wind: 0.6, backMix: 1, rays: 0.4, rim: 1.05, key: 0.32 },
    { at: 0.7, top: '#4a5a9a', mid: '#e09a84', bot: '#f6a46c', sun: [0.8, 0.5], discC: '#fff0d8', sunR: 0.0001, glow: 0, sat: 1.1, tint: [1.05, 0.96, 0.94], sunC: '#ffa064', fog: '#d8907c', amb: [0.98, 0.86, 0.84], bloom: 1.14, wind: 0.7, backMix: 1, rays: 0.45, rim: 1.1, key: 0.28 },
    // (lead r15b: a clear evening on the beach: less bloom and fewer light shafts over the sea and the people)
    { at: 0.86, top: '#3e4c82', mid: '#c4848a', bot: '#f09a6c', sun: [0.8, 0.5], discC: '#fff0d8', sunR: 0.0001, glow: 0, sat: 1.1, tint: [1.03, 0.96, 0.97], sunC: '#ff9a66', fog: '#a07888', amb: [0.94, 0.84, 0.88], bloom: 1.04, wind: 0.6, backMix: 1, rays: 0.14, rim: 1.0, key: 0.24 },
    // (owner r15d: the bay painting gives way to the beach's eye-level sea while the glider lands: backMix 1 -> 0 between x 419 and 436)
    { at: 0.88, top: '#3e4c82', mid: '#c4848a', bot: '#f09a6c', sun: [0.8, 0.5], discC: '#fff0d8', sunR: 0.0001, glow: 0, sat: 1.1, tint: [1.03, 0.96, 0.97], sunC: '#ff9a66', fog: '#a07888', amb: [0.94, 0.84, 0.88], bloom: 1.04, wind: 0.6, backMix: 1, rays: 0.14, rim: 1.0, key: 0.24 },
    { at: 0.916, top: '#34406e', mid: '#b47a84', bot: '#e8906a', sun: [0.8, 0.5], discC: '#fff0d8', sunR: 0.0001, glow: 0, sat: 1.1, tint: [1.02, 0.95, 0.98], sunC: '#ff9468', fog: '#8a6a80', amb: [0.9, 0.8, 0.86], bloom: 1.04, wind: 0.6, backMix: 0, rays: 0.12, rim: 0.9, key: 0.2 },
    { at: 1, top: '#34406e', mid: '#b47a84', bot: '#e8906a', sun: [0.8, 0.5], discC: '#fff0d8', sunR: 0.0001, glow: 0, sat: 1.1, tint: [1.02, 0.95, 0.98], sunC: '#ff9468', fog: '#8a6a80', amb: [0.9, 0.8, 0.86], bloom: 1.04, wind: 0.6, backMix: 0, rays: 0.12, rim: 0.9, key: 0.2 },
  ],
  story: [
    { x: 4, text: 'Grandpa’s map has a little red train drawn straight up a jungle mountain. Next to it he wrote: say hello to the parrots for me.', dur: 9 },
    { x: 70, text: 'He says the parrots up here argue all day long, like old friends. They really do.', dur: 8 },
    { x: 137, text: 'Grandpa stood up here once with his arms out like the statue. He said the whole city looked like it was being hugged.', dur: 9 },
    { x: 212, text: 'At the bottom of the page, in red ink: if you’re brave, don’t take the train back down.', dur: 8 },
    { x: 318, text: 'Grandpa, we’re flying. Moss is flying!', dur: 7 },
    { x: 447, text: 'Sand in my boots and the whole city lighting up. Somewhere past all those lights, the road home.', dur: 9 },
  ],
  build: rioBuild,
};
