;(function(){try{if(typeof window==='undefined')return;window.__nexoraSrc=window.__nexoraSrc||{q:[],reg:function(c,g,s,n){this.q.push(['reg',c,g,s,n]);},regObj:function(g,n){this.q.push(['obj',g,n]);},block:function(){return false;}};window.__nexoraSrcBlock=function(c){try{return !!(window.__nexoraSrc&&window.__nexoraSrc.block&&window.__nexoraSrc.block(c));}catch(e){return false;}};window.__nexoraSpeedMul=window.__nexoraSpeedMul||function(v){try{if(window.__nexoraSrcBlock('speed')&&typeof v==='number'&&isFinite(v)&&v>0&&v<1000){window.__nexoraSpeedMulAt=Date.now();return v*((window.__NEXORA_MOD_CONFIG__||{}).speedMultiplier||1.5);}}catch(e){}return v;};}catch(e){}})();
// Chapter: Tuk-tuk to the Taj (india). Dawn to sunrise in old Agra.
// The first part is ridden: a green-and-yellow auto-rickshaw puttering through the old city's market lanes (spice cones, marigold
// garlands, a chai stall, brass pots, kites over the roofs), its friendly driver at the handlebar, the camper IN the back seat and Moss
// on its floor in front of the camper's knees, his head out of the open side. A holy white cow with painted horns stops it in the lane.
// The second part is walked: the tuk-tuk drops them at the red sandstone forecourt of the great gate; through the dark arch the Taj
// glows pink-gold at sunrise, and the pair walk in through the gate, away from us, along the long pool with the Taj in it.
// The driver and the cow are Tripo models rigged in Blender (artgen/char3d/india/: bl_in_driver_rig.py + bl_in_driver_clips.py,
// bl_in_cow.py; art/india/driver.glb, cow.glb) rendered into their own pictures each frame like the camper (chars3d Actor3D).
// Everything else is painted (artgen/cut_india.py, jobs_india*.json).
// Warm moments: chai for the driver (the chai-wallah's high pour, the camper passes the cup forward); the cow's banana; the flower
// seller's garland that slips off its hook; Moss's own: a langur steals Grandpa's map and Moss gets it back.
// Engine hooks (all gated on this chapter): W.drive (main.js: the tuk-tuk sets S.vel), def.rideHint, W.camIn {sit, bench, speed, away},
// W.dogIn {toCam, away}, W.dogCtl, W.bar, def.camRock (the walk in through the gate: this file sets the camera), chars3d s.away
// (the camper and Moss turned to walk away from the camera, into the picture). The riders' places are set here after placeActors.
import * as PT from './paint.js';
import { THREE, U, Sprites, NOISE } from './gfx.js';
import { audio } from './audio.js';
import { bokeh } from './kit.js';
import { touch, notice, Pool, hung } from './life.js';
const { v3 } = PT;
const sin = Math.sin, cos = Math.cos, abs = Math.abs, PI = Math.PI, clamp = (v, a, b) => (v < a ? a : v > b ? b : v), lerp = (a, b, t) => a + (b - a) * t;
const sm = (t) => t * t * (3 - 2 * t), sstep = (a, b, x) => sm(clamp((x - a) / (b - a), 0, 1)), ease = (dt, r) => 1 - Math.exp(-dt * r), frac = (x) => x - Math.floor(x);
const smoother = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * t * (t * (t * 6 - 15) + 10); };

// ------------------------------------------------------------------ the layout (metres along the road)
const LEN = 234, START = 5, CHAI = 36, COW = 80, HALT = 140, GLD = 151.5, MKX = 166, XT = 190;
// the gate: its south face (painted, art/india/gate.png) stands behind the forecourt's walk line; the dark hall behind it, its north arch, the
// garden, the long pool, the Taj far beyond
// (HT: the Taj painting's height, metres, minaret tops included: round 16's taller minarets and round 17's raised dome and kiosks made the painting 1804/1406 as tall, the
// building itself the same size)
const ZG = -3.2, HG = 18, ZH = -7.6, HH = 15, ZT = -150, HT = 28 * 1804 / 1406, ZF = -2.9;
// (round 14, the owner: the Taj far bigger, the centrepiece nearly filling the frame from the arch; whole on a phone too)
const TAJK = 1.8, TAJK_P = 0.42;
// (the share of a langur pose's height that is the tail hanging below where it sits: the seat goes on the parapet's coping)
const MKT = { mk0: 0.465, mk7: 0.47 };
const MKH = { mk0: 1.05, mk1: 0.62, mk2: 0.68, mk3: 0.55, mk4: 0.75, mk5: 0.78, mk6: 0.78, mk7: 0.42, mk8: 0.74, mk9: 0.7 };
// (its near end 5.4 m out from the hall's north arch: a wide paved platform there, so the pair cross it well clear of the water)
const POOL = { x0: XT - 3.3, x1: XT + 3.3, zn: -16, zf: ZT + 7 };
// the walk in: from the stand in front of the arch, into the picture along a path (metres walked along it = px - P0)
// (round 20, the owner: the camera stops at SH and holds; the pair walk on up the walk without it, SOFF metres, away toward the Taj, and the
// chapter ends there)
const P0 = XT - 1.9, SH = 24, SOFF = 16, PLEN = SH + SOFF, END = P0 + PLEN;
// the tuk-tuk painting (art/india/tuk.png, 3000 x 1801): TW metres long, its wheels on the road at its foot
// (the owner, round 15: the tuk-tuk at 80 %: the cab, its driver, and the camper and Moss inside it, all scaled together from the wheels'
// ground contact; on foot the camper and Moss are their own size again)
const TKS = 0.8;
const TW = 3.5 * TKS, TH = TW * 1801 / 3000;
const tu = (u) => (u - 0.5) * TW, tv = (v) => (1 - v) * TH;   // painting (u, v) -> metres from the tuk-tuk's centre and foot
// (Moss rides lying on the floor at the camper's feet, on the open near side, his head low: every hand-over between the camper and
// the driver passes well above him)
const FLOOR = tv(0.785), BENCH = tv(0.535), SEATX = tu(0.355), DOGX = tu(0.355) - 0.15 * TKS, DOGZ = 0.28;
// its near side: everything above this line is cut away (the bench, the driver's seat, the far side), the roof band is painted back
// (round 20, the owner: "you walk a little bit in India, and then you go into the tuk-tuk": the chapter opens on foot a few metres behind the
// parked tuk-tuk; round 21, his notes on it: the camper walks up beside the open side (BX2) and climbs in first, crouching in under the
// roof onto the bench; then Moss trots up and hops in through the opening onto the floor at his feet; each lands in the very place he
// rides in (no change of places as it drives off))
const WALK0 = START - 6, BX2 = START + 0.13 * TKS - 0.35;
const NEAR = [[0, 0], [0.25, 0], [0.252, 0.47], [0.28, 0.478], [0.305, 0.51], [0.325, 0.6], [0.338, 0.72], [0.352, 0.785], [0.37, 0.8], [0.497, 0.8], [0.5, 0.47], [0.57, 0.47], [0.572, 0.8], [0.668, 0.8], [0.672, 0.46], [0.703, 0.455], [0.706, 0.2], [0.712, 0], [1, 0]];
const WHEELS = [[0.137, 0.885, 0.0715], [0.886, 0.905, 0.0635]];   // u, v of each wheel's centre, its radius in u
const RIDE = 3.3;
// the lane's walkers: eight-frame walk cycles (artgen jobs_india6: wk_a..wk_f); [height m, metres a full cycle (two steps), speed m/s]
// (round 14, the owner's notes: twenty more painted walkers (jobs_india9/10), so the lanes never show two copies of one person)
const WSPEC = { wa: [1.6, 1.32, 0.95], wb: [1.64, 1.4, 1.05], wc: [1.12, 1.5, 2.3], wd: [1.58, 1.3, 0.85], we: [1.7, 1.38, 0.75], wf: [1.66, 1.34, 0.9], wg: [1.15, 1.0, 0.85], wj: [1.52, 1.12, 0.6], wi: [1.7, 1.45, 1.1],
  wk: [1.72, 1.34, 0.95], wl: [1.6, 1.22, 0.8], wm: [1.62, 0.98, 0.5], wn: [1.64, 1.3, 0.85], wo: [1.6, 1.3, 0.95], wp: [1.32, 1.1, 0.95], wq: [1.62, 1.12, 0.65], wr: [1.58, 1.2, 0.78], ws: [1.7, 1.42, 1.05], wt: [1.66, 1.28, 0.75],
  wu: [1.76, 1.26, 0.85], wv: [1.74, 1.36, 0.85], ww: [1.22, 1.06, 0.95], wx: [1.58, 1.24, 0.85], wy: [1.68, 1.36, 0.9], wz: [1.56, 1.24, 0.9], w1: [1.74, 1.3, 0.8], w2: [1.5, 0.92, 0.45], w3: [1.95, 1.12, 0.8], w4: [1.68, 1.3, 0.8] };
const WALKS = Object.keys(WSPEC);

// ------------------------------------------------------------------ the ground: the lanes roll a little, the forecourt and the garden are level
export function indiaGround(x) {
  return (0.16 * sin(x * 0.07 + 1) + 0.07 * sin(x * 0.21) + 0.03 * sin(x * 0.53)) * (1 - sstep(124, 138, x));
}
const g = indiaGround;
const slopeAt = (x, e = 1.0) => (g(x + e) - g(x - e)) / (2 * e);

// ------------------------------------------------------------------ the walk in through the gate: a path into the picture
// s: metres walked from the stand (P0, z 0). It bends into the arch, runs through the hall, comes out onto the platform, turns right
// onto the pool's near-end paving and round onto its east walk (outside the marble coping), along it toward the Taj. Returns [x, z, heading] (heading 0 = right, PI/2 = into the picture)
const WX = 5.2;
const PATHK = [[0, P0, 0], [1.0, P0 + 0.65, -0.35], [2.2, P0 + 0.95, -1.45], [5.6, P0 + 1.05, -4.85], [8.6, P0 + 1.15, -7.85], [10.6, XT - 0.15, -10.0], [12.8, XT + 0.2, -12.2], [14.6, XT + 1.6, -13.6], [16.5, XT + 3.4, -14.5], [18.4, XT + 4.8, -15.6], [20.2, XT + WX, -17.3],
  // (round 20: the east walk's line 0.6 m further out, so Moss beside the camper on the pool side walks on the stone, clear of the marble
  // coping, all the way up for the walk-off; a key every 4 m keeps the straight at one metre per metre walked)
  ...[24, 28, 32, 36, 40, 44, 48].map((q) => [q, XT + WX, -17.3 - (q - 20.2)])];
function pathAt(s) {
  s = clamp(s, 0, PLEN + 8); let i = 1; while (i < PATHK.length - 1 && PATHK[i][0] < s) i++;
  const a = PATHK[i - 1], b = PATHK[i], k = (s - a[0]) / Math.max(1e-6, b[0] - a[0]);
  const p = PATHK[Math.max(0, i - 2)], n = PATHK[Math.min(PATHK.length - 1, i + 1)];
  // a smooth curve through the keys (Catmull-Rom on x and z)
  const cr = (q0, q1, q2, q3, t) => 0.5 * (2 * q1 + (-q0 + q2) * t + (2 * q0 - 5 * q1 + 4 * q2 - q3) * t * t + (-q0 + 3 * q1 - 3 * q2 + q3) * t * t * t);
  const x = cr(p[1], a[1], b[1], n[1], k), z = cr(p[2], a[2], b[2], n[2], k);
  return [x, z];
}
function pathDir(s) { s = Math.min(s, PLEN + 7.6); const a = pathAt(s - 0.15), b = pathAt(s + 0.15); return Math.atan2(-(b[1] - a[1]), b[0] - a[0]); }   // 0: walking right, PI/2: walking into the picture

// ------------------------------------------------------------------ state the def's hooks read
const V = { W: null, S: null, ride: true, tx: 0, ty: 0, vel: 0, bump: 0, pitch: 0, wa: 0, cl: null, path: false, s: 0, cam: null, camK: 0, stop: 0 };
function indiaCam(x) {
  const asp = V.W && V.W.gfx ? V.W.gfx.cam.aspect : 1.7, tall = asp < 1;
  if (V.ride) {
    // (dx: the frame's middle from the rider: the lead ahead is about 2.3 m wide, about 1.2 m on a phone; close in, the camera comes down
    // (lift < 0) so the wheels stay in the frame)
    if (x < 12) return { zoom: tall ? 0.8 : 0.8, lift: 0.75 };                                    // the opening: the lane at dawn, the tuk-tuk waiting
    if (abs(x - CHAI) < 7 && V.chai && V.chai.st > 0 && V.chai.st < 9) return { zoom: tall ? 0.5 : 0.46, lift: tall ? 0.25 : -0.3, dx: tall ? -0.6 : -3.0 };   // the chai stop: the stall, the pour and the cab
    if (V.cow && V.cow.st > 0 && (V.cow.st < 5 || (V.cow.st === 5 && V.cow.t < 3.5))) return { zoom: tall ? 0.52 : 0.48, lift: tall ? 0.12 : -0.55, dx: tall ? 0.7 : -0.9 };   // the cow beside the cab (low enough that her hooves, nearer than the cab, stay in)
    // the stop and the climb-out: in close on the cab until the driver's goodbye is over
    if (x > HALT - 3 && (V.ride || V.climbing)) return { zoom: tall ? 0.55 : 0.7, lift: tall ? 0.25 : 0.1, dx: tall ? -0.4 : -1.8 };
    if (x > HALT - 14) return { zoom: tall ? 1.1 : 1.05, lift: 1.4 };                             // into the square: the Taj over the roofs
    return { zoom: tall ? 0.72 : 0.72, lift: 0.35 };
  }
  // the opening on foot: the lane wide, then in close on the cab as they come up to it and climb in (as at the climb-out)
  if (V.board) return V.bd && (V.bd.st >= 1 || x > BX2 - 2.5) ? { zoom: tall ? 0.55 : 0.5, lift: tall ? 0.25 : -0.1, dx: tall ? clamp(START - 0.2 - x, -1, 2.2) : clamp(START - 0.4 - x - 2.3, -2.5, 0) } : { zoom: 0.8, lift: 0.75 };
  if (V.climbing && x < HALT + 4) return { zoom: tall ? 0.55 : 0.7, lift: tall ? 0.25 : 0.1, dx: tall ? -0.4 : -1.8 };
  if (x > MKX - 6 && x < MKX + 4 && V.mk && V.mk.st > 0 && V.mk.st < 9) return { zoom: tall ? 0.7 : 0.75, lift: 0.6, dx: tall ? 0.2 : -0.6 };   // the langur on the wall
  if (x > GLD - 10 && x < GLD + 3 && V.gl && V.gl.st > 0 && V.gl.st !== 6) return { zoom: tall ? 0.7 : 0.75, lift: 0.5, dx: tall ? clamp(GLD + 0.4 - x, -1, 7) : clamp(GLD - 1.0 - x, -1.0, 4) };   // the garland stand
  // the whole gate as they come to it, its crown and both towers in the frame (on a phone too), held on its middle: the Taj shows in the arch
  if (x > MKX + 3) return { zoom: tall ? 3.6 : 2.45, lift: 7.4, dx: sstep(MKX + 3, MKX + 10, x) * (XT - 2.8 - x) };
  return { zoom: tall ? 0.8 : 0.95, lift: 0.75 };
}

// ------------------------------------------------------------------ painted figures: a pose change is a small dip and spring of ONE opaque painting,
// the old painting swapped for the new one at the bottom of the dip (never two copies of the figure at once). h: metres of the first pose;
// the others keep their painted scale (meta.oh). o: {flip, shadow, shA, dz, dip, breathe, bright, root}
function fig(W, L, poses, h, x, y, o = {}) {
  const F = (n) => W.F(n), m0 = W.man.meta[poses[0]], ref = m0 ? m0.oh : 1, fl = !!o.flip;
  const hs = poses.map((n) => { const m = W.man.meta[n]; return m ? h * m.oh / ref : h; });
  const sh = o.shadow === false ? -1 : L.put('shadow', x, y + 0.02, 0.12, { w: Math.min(1.6, hs[0] * F(poses[0]).aspect * 0.8 * (o.shW || 1)), ay: 0.5, mode: 3, alpha: o.shA || 0.42, dz: (o.dz || 0) - 0.01 });
  const ids = poses.map((n, i) => { const m = W.man.meta[n], ft = m ? m.foot : 0.5; return L.put(n, x, y, hs[i], { ax: fl ? 1 - ft : ft, ay: 0, flip: fl, root: o.root !== undefined ? o.root : 0.02, alpha: i ? 0 : 1, dz: o.dz, bright: o.bright || 1 }); });
  const sz = poses.map((n, i) => [hs[i] * F(n).aspect, hs[i]]);
  const f = { cur: 0, vis: 0, a: 1, x, y, r: 0, br: o.breathe !== undefined ? o.breathe : 0.006, ph: x * 1.7, ids, sh, ht: 9, amp: o.dip || 0.05, gap: 0.08, dirty: true, poses };
  // (test hook: every painted figure, its depth and height, for the size checks)
  f.z = L.z + (o.dz || 0); f.h0 = hs[0]; (W.figList = W.figList || []).push(f);
  f.set = (i) => { if (typeof i === 'string') i = poses.indexOf(i); if (i >= 0 && i !== f.cur) { f.cur = i; f.ht = 0; f.dirty = true; } };
  f.alpha = (a) => { f.a = a; f.dirty = true; };
  f.at = (nx, ny) => { f.x = nx; f.y = ny; f.dirty = true; };
  W.ticks.push((S, dt, T) => {
    f.ht += dt;
    if (f.vis !== f.cur && f.ht >= f.gap) { L.s.look(ids[f.vis], 0); f.vis = f.cur; f.dirty = true; }
    const anim = f.ht < 0.7;
    if (!f.dirty && !f.br && !anim) return;
    if (!f.dirty && !anim && abs(f.x - S.camX) > 26) return;
    f.dirty = false;
    const sc = f.ht < f.gap ? 1 - f.amp * sm(f.ht / f.gap) : anim ? 1 - f.amp * Math.exp(-(f.ht - f.gap) * 8) * cos((f.ht - f.gap) * 17) : 1;
    const bs = (f.br ? 1 + f.br * sin(T * 1.5 + f.ph) : 1) * sc, q = f.vis;
    L.s.look(ids[q], f.a); L.s.move(ids[q], f.x, f.y); L.s.size(ids[q], sz[q][0] * (2 - sc) * 0.5 + sz[q][0] * 0.5, sz[q][1] * bs); L.s.rot(ids[q], f.r);
    if (sh >= 0) { L.s.move(sh, f.x, f.y + 0.02); L.s.look(sh, (o.shA || 0.42) * f.a); }
  });
  return f;
}

// ------------------------------------------------------------------ the driver and the cow: Tripo models rigged in Blender, their clips played
// by a mixer and rendered side-on into their own pictures (as the gondolier and the hut keeper are)
const SRC = {};
async function loadRig(W, url) {
  let C3; try { C3 = await import('./chars3d.js'); } catch (e) { console.warn('india: chars3d missing', e); return null; }
  if (!C3.ART3D.renderer) C3.ART3D.renderer = W.gfx.r;
  if (!SRC[url]) {
    const { GLTFLoader } = await import('../vendor/GLTFLoader.js');
    let gl = null;
    for (let i = 0; i < 5 && !gl; i++) { try { gl = await new GLTFLoader().loadAsync(url + (i ? '?r=' + i : '')); } catch (e) { await new Promise((r) => setTimeout(r, 300 * (i + 1))); } }
    if (!gl) { console.warn('india: missing', url); return null; }
    SRC[url] = C3.prep3D(gl); SRC[url].clips = gl.animations;
  }
  return { C3, src: SRC[url] };
}
// F: the render frame [x0, x1, y0, y1] in metres around the model's origin; PX: pixels a metre; turn: about the up axis (0: faces right)
function rigClass(C3) {
  return class Rig3D extends C3.Actor3D {
    constructor(src, F, PX, turn) {
      super();
      this.F = F; this.setup(src, Math.round((F[1] - F[0]) * PX / 2) * 2, Math.round((F[3] - F[2]) * PX), PX, Math.round(-F[0] * PX), Math.round(F[3] * PX));
      this.setPivot(0, 0);
      this.mixer = new THREE.AnimationMixer(this.rig.root); this.act = {}; this.dur = {}; this.w = {}; this.ct = {};
      for (const c of src.clips) { const a = this.mixer.clipAction(c); a.play(); a.setEffectiveWeight(0); a.timeScale = 0; this.act[c.name] = a; this.dur[c.name] = c.duration; this.w[c.name] = 0; this.ct[c.name] = 0; }
      const first = this.act.drive ? 'drive' : this.act.idle ? 'idle' : src.clips[0].name; this.w[first] = 1; this.cur = first;
      this.bone = {}; this.rig.mesh.skeleton.bones.forEach((b) => { this.bone[b.name] = b; });
      this.t = 0; this.turn = turn || 0; this.v = new THREE.Vector3(); this.hL = [0.3, 0.9]; this.hR = [0.3, 0.9]; this.headP = [0, 1.5]; this.noseP = [1, 1];
      this.update({ dt: 0, clip: first });
    }
    // s: {dt, clip, time (0..1: this clip's place, for a walk driven by the ground covered), turn, fade (blend rate)}
    update(s) {
      const dt = s.dt || 0; this.t += dt;
      const want = this.act[s.clip] ? s.clip : this.cur;
      if (want !== this.cur) { this.cur = want; if (this.w[want] < 0.05) this.ct[want] = 0; }
      let tot = 0;
      for (const k in this.act) { this.w[k] = lerp(this.w[k], k === want ? 1 : 0, dt ? ease(dt, s.fade || 6) : 1); if (this.w[k] > 0.001) this.ct[k] += dt; tot += this.w[k]; }
      for (const k in this.act) {
        const a = this.act[k]; a.setEffectiveWeight(this.w[k] / (tot || 1));
        // (s.once: clips that play once and hold their last pose, also while fading out: a reach that looped back to its first frame mid-fade
        // snapped the driver's hand a metre in one frame)
        a.time = k === want && s.time !== undefined ? frac(s.time) * this.dur[k] : (s.hold && k === want) || (s.once && s.once[k]) ? Math.min(this.ct[k], this.dur[k] - 1e-3) : this.ct[k] % this.dur[k];
      }
      this.mixer.update(0);
      if (s.turn !== undefined) this.turn = s.turn;
      this.pivot.rotation.set(0, this.turn, 0);
      this.scene.updateMatrixWorld(true);
      const gp = (b, o, y = 0.07, x = 0) => { if (!b) return; this.v.set(x, y, 0); b.localToWorld(this.v); o[0] = this.v.x; o[1] = this.v.y; o[2] = this.v.z; };
      gp(this.bone.hand_L, this.hL); gp(this.bone.hand_R, this.hR); gp(this.bone.head, this.headP, 0.1);
      this.draw();
    }
  };
}

// ------------------------------------------------------------------ the garden's floor: one level painted plane from the gate to the Taj (lawns, the
// red sandstone walks along the pool, the white marble coping round it, the platform under the gate), lit and fogged like the ground
const FLOOR_FS = `
uniform sampler2D uLawn, uPave, uNoise; uniform vec3 uFogC, uAmb, uSunC; uniform float uXT, uZN, uZF, uPX; uniform vec4 uLP[4]; uniform vec4 uLC[4];
varying vec3 vW;
void main(){
  vec2 p = vW.xz; float dx = abs(p.x - uXT);
  // (west of the garden wall's line it is never seen from inside; from the lanes it showed through the square's gap)
  if (p.x < uXT - 24. && p.y > -40.) discard;
  float n = texture2D(uNoise, p * .09).r, n2 = texture2D(uNoise, p * .37 + .3).g, n3 = texture2D(uNoise, p * 1.3 + .7).b;
  vec3 lawn = mix(texture2D(uLawn, p * .23).rgb, texture2D(uLawn, p * .097 + .31).rgb, smoothstep(.35, .65, n));
  vec3 pave = mix(texture2D(uPave, vec2(p.x * .42, p.y * .42)).rgb, texture2D(uPave, vec2(p.x * .2 + .17, p.y * .2)).rgb, .35);
  // the walks: a wide red sandstone band each side of the pool, the cross path along the pool's near end, the platform under the gate
  float walk = 1. - smoothstep(uPX - .12, uPX + .12, dx + (n2 - .5) * .1);
  float plat = 1. - smoothstep(uZN + .2, uZN - .2, p.y + (n2 - .5) * .1);
  float cross = (1. - smoothstep(uZN - 2.6, uZN - 3.0, p.y)) * (1. - smoothstep(uZN + .1, uZN - .2, p.y) * 0.);
  float far = smoothstep(uZF + 3., uZF - 1., p.y);
  float pv = max(max(walk, plat), max(cross, far));
  vec3 col = mix(lawn, pave, pv);
  // the white marble coping round the pool
  float cope = smoothstep(3.25, 3.35, dx) * (1. - smoothstep(3.75, 3.85, dx + (n3 - .5) * .03)) * step(uZF, p.y) * step(p.y, uZN);
  vec3 marble = min(pave * vec3(1.12, 1.07, 1.05), vec3(.74)) * (.92 + .1 * n2) * (1. - .28 * step(.94, fract(p.y * .8))) * (1. - .22 * smoothstep(3.45, 3.3, dx));
  col = mix(col, marble, cope);
  // where lawn meets stone: a soft damp edge, a few blades over it
  float edge = exp(-pow((dx - uPX) * 5., 2.)) * (1. - plat);
  col *= 1. - .16 * edge * (.6 + .5 * n3);
  // lights (lamps, the glow from the hall), the morning light and the haze far off
  vec3 pl = vec3(0.);
  for (int i = 0; i < 4; i++) { vec3 d = uLP[i].xyz - vW; float q = 1. + dot(d, d) * uLP[i].w; pl += uLC[i].rgb * uLC[i].a / (q * q); }
  col = col * uAmb + col * uSunC * .14 + col * pl;
  float d = length(vW - cameraPosition);
  col = mix(col, uFogC, clamp((d - 26.) / 190., 0., .62));
  gl_FragColor = vec4(col, 1.);
}`;
class GardenFloor {
  constructor(tex, x0, x1, z0, z1) {
    const geo = new THREE.PlaneGeometry(x1 - x0, z0 - z1, 1, 1); geo.rotateX(-PI / 2); geo.translate((x0 + x1) / 2, -0.005, (z0 + z1) / 2);
    this.u = { uLawn: { value: tex.lawn }, uPave: { value: tex.paving }, uNoise: U.uNoise, uFogC: U.uFogC, uAmb: U.uAmb, uSunC: U.uSunC, uLP: U.uLP, uLC: U.uLC,
      uXT: { value: XT }, uZN: { value: POOL.zn }, uZF: { value: POOL.zf }, uPX: { value: 7.4 } };
    this.mat = new THREE.ShaderMaterial({ vertexShader: 'varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }', fragmentShader: FLOOR_FS, uniforms: this.u, depthTest: false, depthWrite: false });
    this.mesh = new THREE.Mesh(geo, this.mat); this.mesh.frustumCulled = false; this.geo = geo;
  }
  dispose() { this.geo.dispose(); this.mat.dispose(); }
}
// the hall's side walls and its vault (seen only while walking through it): dark red sandstone, the painted wall's own paint stretched along it
const WALL_FS = `
uniform sampler2D uT, uNoise; uniform vec3 uFogC, uAmb, uSunC; uniform float uDark; uniform vec4 uUV; varying vec2 vUv; varying vec3 vW;
void main(){
  vec3 c = texture2D(uT, uUV.xy + vUv * uUV.zw).rgb;
  float n = texture2D(uNoise, vW.yz * .3).r;
  c *= uDark * (.85 + .3 * n) * uAmb;
  gl_FragColor = vec4(c, 1.);
}`;
class Slab {
  constructor(tex, frame, w, h, dark) {
    const geo = new THREE.PlaneGeometry(w, h);
    this.u = { uT: { value: tex }, uNoise: U.uNoise, uFogC: U.uFogC, uAmb: U.uAmb, uSunC: U.uSunC, uDark: { value: dark }, uUV: { value: new THREE.Vector4(frame.u0, frame.v0, frame.u1 - frame.u0, frame.v1 - frame.v0) } };
    this.mat = new THREE.ShaderMaterial({ vertexShader: 'varying vec2 vUv; varying vec3 vW; void main(){ vUv = uv; vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }', fragmentShader: WALL_FS, uniforms: this.u, depthTest: false, depthWrite: false, side: THREE.DoubleSide });
    this.mesh = new THREE.Mesh(geo, this.mat); this.mesh.frustumCulled = false; this.geo = geo;
  }
  dispose() { this.geo.dispose(); this.mat.dispose(); }
}

// ------------------------------------------------------------------ the long pool: a still mirror with crisp marble edges (the shared water melts
// its ends over 9 m, for ponds; this pool is 6.6 m wide). It mirrors the near scene's picture of everything drawn before it (the garden,
// the Taj, the sky), set by the renderer as for the shared water (W.water.u.uBack)
const POOL_FS = NOISE + `
uniform sampler2D uBack; uniform vec2 uRes, uSunScr; uniform vec3 uDeep, uSunC, uFogC, uSkyC; uniform float uTime, uLineY; uniform vec2 uXr;
varying vec3 vW;
void main(){
  vec2 suv = gl_FragCoord.xy / uRes;
  float dy = max(uLineY - suv.y, 0.), dn = clamp(dy / max(uLineY, .001), 0., 1.);
  float n1 = vnoise(vec2(vW.x * .5 + uTime * .12, vW.z * .9 - uTime * .2)), n2 = vnoise(vec2(vW.x * 1.3 - uTime * .15, vW.z * 2.2 + uTime * .3));
  float amp = (.12 + dn * .5) * .55;
  vec2 ruv = vec2(suv.x + (n1 - .5) * .01 * amp + (n2 - .5) * .004 * amp, uLineY + dy * 1.0 + (n1 - .5) * .012 * amp);
  ruv.y = min(ruv.y, .998);
  vec3 refl = texture2D(uBack, ruv).rgb;
  vec3 col = mix(refl * .92, uDeep, .1 + .22 * dn);
  col = mix(col, uSkyC, .06 * (1. - dn));
  float gl = smoothstep(.78, .93, vnoise(vec2(vW.x * .8 + uTime * .2, vW.z * 3.4 + uTime * .5)));
  float path = exp(-pow((suv.x - uSunScr.x) / (.03 + dn * .12), 2.));
  col += uSunC * gl * (path * .8 + .03) * .5;
  col = mix(col, uFogC, .12 * smoothstep(.05, 0., dn));
  float xa = smoothstep(uXr.x, uXr.x + .12, vW.x) * smoothstep(uXr.y, uXr.y - .12, vW.x);
  gl_FragColor = vec4(col, xa);
}`;
class Pool2 {
  constructor(o) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([o.x0, o.y, o.zFar, o.x1, o.y, o.zFar, o.x1, o.y, o.zNear, o.x0, o.y, o.zNear]), 3)); g.setIndex([0, 2, 1, 0, 3, 2]);
    this.o = o;
    this.u = { uBack: { value: null }, uRes: U.uRes, uSunScr: U.uSunScr, uDeep: { value: new THREE.Vector3(...o.deep) }, uSunC: U.uSunC, uFogC: U.uFogC, uSkyC: { value: new THREE.Vector3(1, 1, 1) }, uTime: U.uTime, uLineY: { value: 0.4 }, uXr: { value: new THREE.Vector2(o.x0, o.x1) } };
    this.mat = new THREE.ShaderMaterial({ vertexShader: 'varying vec3 vW; void main(){ vW = position; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.); }', fragmentShader: POOL_FS, uniforms: this.u, depthTest: false, depthWrite: false, transparent: true, side: THREE.DoubleSide });
    this.mesh = new THREE.Mesh(g, this.mat); this.mesh.frustumCulled = false; this.geo = g;
  }
  dispose() { this.geo.dispose(); this.mat.dispose(); }
}

// ------------------------------------------------------------------ build
async function indiaScenery(W) {
  const R = W.R, rnd = (a, b) => a + R() * (b - a);
  Object.assign(V, { W, S: null, duck: 0, ride: false, board: true, tx: START - SEATX, ty: 0, vel: 0, bump: 0, pitch: 0, wa: 0, cl: null, path: false, s: 0, cam: null, camK: 0, stop: 0, chai: null, cow: null, gl: null, mk: null, off: false, pull: false, inT: 0 });
  W.camIn = null; W.dogIn = null;
  await W.loadArt('india');
  W.common();
  const F = (n) => W.F(n), asp = (n) => F(n).aspect;
  W.def('dust', 48, 48, (c, w, h) => PT.softDot(c, w, h, '#e8c89a', 0.5));
  W.def('steam', 48, 48, (c, w, h) => PT.softDot(c, w, h, '#fff4e6', 0.5));
  W.def('smoke', 48, 48, (c, w, h) => PT.softDot(c, w, h, '#c8bcb0', 0.45));
  W.def('spark', 32, 32, (c, w, h) => PT.softDot(c, w, h, '#ffe2a8', 1));
  // ---- atlas pages: 1 the lanes; 2 people, animals, small things; 3 the gate, the hall, the forecourt; 4 the tuk-tuk, the Taj, the garden
  for (const n of ['ha0', 'ha1', 'ha2', 'ha3', 'hb0', 'hb1', 'hb2', 'hb3']) W.art(n, 640);
  for (const n of ['sa0', 'sa1', 'sa2', 'sa3', 'sb0', 'sb1', 'sb2', 'sb3']) W.art(n, 380);
  for (const n of ['ca0', 'ca1', 'ca2', 'ca3', 'ca4', 'ca5', 'fg0', 'fg1', 'fg2', 'fg3', 'fg4', 'fg5', 'fg6']) W.art(n, 300);
  for (const n of ['aw0', 'aw1', 'aw2', 'aw3', 'aw4', 'aw5', 'aw6', 'aw7']) W.art(n, 200);
  W.art('rf0', 260); W.art('rf1', 300);
  for (const n of ['tr0', 'tr1', 'tr2']) W.art(n, 560, { leaf: n === 'tr2' ? 0.5 : -0.2 });
  await W.breathe();
  const PEOPLE = ['cs0', 'cs1', 'cs2', 'cs3', 'cs4', 'cs5', 'vd0', 'vd1', 'vd2', 'vd3', 'vd6', 'vd7', 'vd8', 'vd9', 'pp0', 'pp1', 'pp2', 'pp3', 'pp4', 'pp5', 'pp6', 'pp7', 'cp3', 'cp4', 'cp6', 'cp7', 'fw0', 'fw1', 'fw2', 'fw3', 'kd0', 'kd1', 'kd2', 'kd4', 'gp0', 'gp1', 'gp2', 'gp3', 'gp6', 'gp7', 'cy0', 'cy1', 'cy2', 'cy3'];
  for (const n of PEOPLE) W.art(n, 340, { page: 2 });
  for (const n of ['mk0', 'mk1', 'mk2', 'mk3', 'mk4', 'mk5', 'mk6', 'mk7', 'mk8', 'mk9']) W.art(n, 240, { page: 2 });
  for (const n of ['cw0', 'cw1', 'cw2', 'cw3']) W.art(n, 280, { page: 2 });
  // (round 14: the sweeper's sweep cycle, the milkman's new bicycle frames: whole wheels, the can and both legs)
  for (const n of ['sw0', 'sw1', 'sw2', 'sw3', 'sw4', 'sw5', 'sw6', 'sw7', 'cz0', 'cz1', 'cz2', 'cz3']) if (W.imgs[n]) W.art(n, 260, { page: 2 });
  for (const n of ['bd0', 'bd1', 'bd2', 'bd3', 'bd4', 'bd5', 'bd6', 'bd7', 'bd8', 'bd9', 'bd10', 'bd11', 'bd12', 'bd13', 'bd14']) W.art(n, 140, { page: 2 });
  for (const n of ['pr0', 'pr1', 'pr2', 'pr3', 'pr4', 'pr5', 'pr6', 'pr7', 'pr8', 'pr9', 'pr10', 'pr11', 'pr12', 'pr13', 'sb4']) W.art(n, 200, { page: 2 });
  // (round 13: the full-length forecourt visitors, the near-side market row, the cow's onlookers, rooftop life, the walkers, all on page 3)
  for (const n of ['fc0', 'fc1', 'fc2', 'fc3', 'fd0', 'fd1', 'fd2', 'fd3', 'rx0', 'rx1', 'rx2', 'rx3', 'rx4', 'ro0', 'ro1', 'ro2', 'ro3', 'sc0', 'cr0', 'cr1', 'cr2', 'cr3', 'cr4', 'cr5', 'cq0', 'cq1', 'cq2', 'cq3', 'cq4', 'pm0', 'pm1', 'pm2', 'pm3']) if (W.imgs[n]) W.art(n, 300, { page: 3 });
  for (const n of ['nr0', 'nr1', 'nr2', 'nr3', 'nr4']) if (W.imgs[n]) W.art(n, 280, { page: 3 });
  // (all the walkers on their own page, 5: page 3 had no room for twenty more cycles)
  for (const q of WALKS) for (let i = 0; i < 8; i++) if (W.imgs[q + i]) W.art(q + i, 230, { page: 5 });
  if (W.imgs.ro3) W.art('ro3', 200, { page: 2, as: 'ro3b' });
  for (const pg of [2, 3, 4]) { W.def('glowA', 128, 128, (c, w, h) => PT.glow(c, w, h, '#ffa850'), 1, pg); W.def('glow', 128, 128, (c, w, h) => PT.glow(c, w, h, '#ffd9a0'), 1, pg); W.def('steam', 48, 48, (c, w, h) => PT.softDot(c, w, h, '#fff4e6', 0.5), 1, pg); }
  await W.breathe();
  W.art('gate', 1100, { page: 3 });
  // the hall's far wall: only its middle (the north arch and the wall round it), so it never shows past the gate's own sides
  { const im = W.imgs.hall, hh = 900, sw = im.width * 0.5, ww = Math.round(sw * hh / im.height); W.def('hall', ww, hh, (c, w, h) => c.drawImage(im, im.width * 0.25, 0, sw, im.height, 0, 0, w, h), 1, 3); }
  W.art('ct0', 300, { page: 3 }); W.art('ct1', 120, { page: 3 }); W.art('ct2', 160, { page: 3 });
  await W.breathe();
  W.art('taj', 1100, { page: 4 }); W.art('ts0', 400, { page: 4 }); W.art('tuk', 900, { page: 4 });
  for (const n of ['gd0', 'gd1', 'gd5']) W.art(n, 640, { page: 4, leaf: -0.25 });
  for (const n of ['gd2', 'gd3']) W.art(n, 360, { page: 4, leaf: -0.3 });
  for (const n of ['gd4', 'gd6', 'gd7', 'gd8', 'gd9']) W.art(n, 200, { page: 4 });
  W.art('wh0', 220, { page: 4 }); W.art('wh2', 220, { page: 4 });
  // the tuk-tuk's inside, drawn behind the riders: the far side's canvas curtain (its own rear canvas, stretched across the open middle,
  // in shade) and a darker floor well under it, then the whole painting over it (its open side is see-through: there the inside shows)
  { const im = W.imgs.tuk, hh = 900, ww = Math.round(im.width * hh / im.height);
    W.def('tukIn', ww, hh, (c, w, h) => {
      c.save(); c.beginPath(); c.rect(0.24 * w, 0.1 * h, 0.5 * w, 0.72 * h); c.clip();
      c.drawImage(im, 0.04 * im.width, 0.1 * im.height, 0.2 * im.width, 0.36 * im.height, 0.24 * w, 0.1 * h, 0.5 * w, 0.72 * h);
      c.globalCompositeOperation = 'multiply'; const gr = c.createLinearGradient(0, 0.1 * h, 0, 0.82 * h); gr.addColorStop(0, 'rgb(120,92,70)'); gr.addColorStop(0.6, 'rgb(96,72,58)'); gr.addColorStop(1, 'rgb(52,40,36)'); c.fillStyle = gr; c.fillRect(0, 0, w, h); c.restore();
      c.drawImage(im, 0, 0, w, h);
    }, 1, 4); }
  // the tuk-tuk's near side alone (drawn over the riders): the painting with the inside cut away along NEAR, then its roof painted back
  { const im = W.imgs.tuk, hh = 900, ww = Math.round(im.width * hh / im.height);
    W.def('tukNear', ww, hh, (c, w, h) => {
      c.drawImage(im, 0, 0, w, h); c.save(); c.globalCompositeOperation = 'destination-out'; c.filter = 'blur(1.5px)'; c.beginPath(); c.moveTo(0, -10);
      for (const [u, v] of NEAR) c.lineTo(u * w, v <= 0 ? -10 : v * h); c.lineTo(w, -10); c.closePath(); c.fill(); c.restore();
      c.save(); c.beginPath(); c.rect(0.24 * w, 0, 0.52 * w, 0.128 * h); c.clip(); c.drawImage(im, 0, 0, w, h); c.restore();
    }, 1, 4); }
  await W.breathe();

  // ================================================================ the sky (the old city at dawn, then the garden at sunrise), the far city
  W.backdrop({ a: W.tex.back, b: W.tex.back2 || W.tex.back, aspect: W.man.back.back[0] / W.man.back.back[1], sun: [0.86, 0.36], zoom: 1.06, vo: 0.02, sky: [0.5, 0.98, 0.005, 0.01], haze: [0.26, 0.4, 0.22, 0] });
  // ---------------- the garden beyond the gate (all of it mirrored in the long pool): the Taj on its plinth, its mosque and its twin,
  // rows of trees along the garden walls, the lawns and walks, the cypress rows along the pool
  const TAJW = HT * asp('taj');
  { const L = W.layer(ZT - 30, { cap: 60, fog: 0.22, page: 1 });
    // far trees all along the garden's back, misty
    for (let x = XT - 140; x < XT + 140; x += rnd(9, 15)) { const n = R() < 0.7 ? 'tr0' : 'tr1', h = rnd(14, 19); L.put(n, x, -0.3, h, { flip: R() < 0.5, bright: 0.86, root: 0.05 }); } }
  // (a phone's frame is 14 degrees wide: from the garden the Taj, 28 m tall, cannot be whole in it; on a tall frame it stands a little smaller,
  // as if further off, so the pair and the whole monument fit together: tajLayer is resized by the frame's shape)
  const tajLayer = W.layer(ZT, { cap: 6, fog: 0.05, page: 4, dynamic: true });
  { const L = tajLayer;
    L.put('shadow', XT, 0.02, 1.2, { w: TAJW * 0.92, ay: 0.5, mode: 3, alpha: 0.35 });
    L.put('taj', XT, -0.2, HT, { root: 0.0, bright: 1.02 });
    const mw = 13, mh = mw / asp('ts0');
  }
  W.mist(ZT + 6, -1, 5, { range: [XT - 120, XT + 120], alpha: 0.32, scale: 0.02, speed: 0.006, glow: 0.4, tint: [1.12, 1.0, 1.02] });
  // the garden's side groves (left and right of the long garden, from the Taj back to the gate)
  const grove = [];
  // (three paintings, mixed, in two staggered rows each side, standing well inside the lawn so their roots are on it)
  for (let z = ZT + 8, q = 0; z < -18; z += rnd(5, 9), q++) for (const side of [-1, 1]) grove.push([XT + side * (q % 2 ? rnd(34, 42) : rnd(27, 33)), z, ['tr0', 'tr2', 'tr0', 'tr0'][(q + (side > 0 ? 1 : 0)) % 4], rnd(8, 14)]);
  // (an outer belt of trees along the garden's sides, closing the lawn's edge against the sky)
  for (let z = ZT + 4, q = 0; z < -16; z += rnd(6, 10), q++) for (const side of [-1, 1]) grove.push([XT + side * rnd(47, 58), z, ['tr0', 'tr0', 'tr2'][(q + (side > 0 ? 2 : 0)) % 3], rnd(10, 15)]);
  // (round 14, the owner: the broad trees on both lawns floated; the cypress rows are enough)
  grove.length = 0;
  const GF = new GardenFloor(W.tex, XT - 64, XT + 64, -0.6, ZT - 8); W.keep(GF); W.add(GF.mesh);
  // everything standing in the garden, far to near, on one page-4 layer (the people and birds on page 2, also far to near)
  const GL = W.layer(-60, { cap: 360, page: 4 }), GP = W.layer(-59.5, { cap: 60, dynamic: true, page: 2 }), GT = W.layer(-59.8, { cap: 220, page: 1 });
  const gput = [];
  // (no banyans here: their painting ends the hanging roots in a straight cut that read as trees on a shelf above the lawn)
  for (const [x, z, n, h] of grove) gput.push({ z, f: () => { GT.put('shadow', x + 0.4 * h, 0.01, 0.4, { dz: z - GT.z - 0.01, w: h * 0.9, ay: 0.5, mode: 3, alpha: 0.3 }); GT.put(n, x, -0.15, h, { dz: z - GT.z, flip: R() < 0.5, bright: 0.84, root: 0.04 }); } });
  // cypress rows along the walks, a clipped bush and an urn between them, a lamp now and then
  for (let z = POOL.zf + 6, k = 0; z < POOL.zn - 2; z += 5.2, k++) for (const side of [-1, 1]) {
    const x = XT + side * 8.6, n = ['gd0', 'gd1', 'gd5'][(k + (side > 0 ? 1 : 0)) % 3], h = n === 'gd5' ? 5.5 : n === 'gd0' ? 8.5 : 7.6;
    gput.push({ z, f: () => { GL.put('shadow', x - side * 0.1 + 1.6, 0.01, 0.35, { dz: z - GL.z - 0.01, w: h * 0.55, ay: 0.5, mode: 3, alpha: 0.35 }); GL.put(n, x, -0.12, h, { dz: z - GL.z, flip: (k + side) % 2 === 0, bright: 0.95, root: 0.04 }); } });
    if (k % 2 === 0) gput.push({ z: z - 2.6, f: () => { const zz = z - 2.6, n2 = k % 4 === 0 ? 'gd2' : 'gd9', h2 = n2 === 'gd2' ? 1.5 : 1.0; GL.put('shadow', x, 0.01, 0.2, { dz: zz - GL.z - 0.01, w: h2 * 1.2, ay: 0.5, mode: 3, alpha: 0.35 }); GL.put(n2, x - side * 0.4, -0.05, h2, { dz: zz - GL.z, root: 0.05, bright: 0.95 }); } });
  }
  // low flower beds along the inner edge of each lawn
  for (let z = POOL.zf + 4; z < POOL.zn - 1; z += 3.1) for (const side of [-1, 1]) gput.push({ z: z + 0.01, f: () => GL.put('gd6', XT + side * 7.9, -0.02, 0.42, { dz: z - GL.z, w: 1.9, root: 0.1, bright: 0.92, flip: R() < 0.5 }) });
  gput.sort((a, b) => a.z - b.z); for (const p of gput) p.f();
  // people in the garden: a woman in a red sari, an old man feeding pigeons, a grandmother
  // and her granddaughter pointing at the Taj, a photographer at his tripod (each on the lawn or a walk, far to near)
  // (round 20, the owner: the couple on the bench (gp0, the bench is in their painting) and the gardener with his hose (gp1) taken out: "they
// don't really fit")
  const gpl = [['gp7', XT + 5.7, -52, 1.55, true], ['gp2', XT - 5.6, -24, 1.66, false], ['gp6', XT + 12, -19, 1.6, true]];
  const gardenFolk = gpl.map(([n, x, z, h, fl]) => { const L = GP, sat = n === 'gp3'; L.put('shadow', x, 0.01, sat ? 0.2 : 0.12, { dz: z - L.z - 0.01, w: h * (sat ? 1.05 : 0.6), ay: 0.5, mode: 3, alpha: sat ? 0.6 : 0.4 }); return { i: L.put(n, x, sat ? -0.07 : -0.02, h, { dz: z - L.z, flip: fl, root: 0.02 }), n, x, z, h }; });
  // pigeons pecking round the old man's grain, a peacock on the lawn, a hoopoe on the walk
  if (false) { const L = GP; for (let i = 0; i < 6; i++) { const x = XT + 11 + rnd(-1.6, 1.6), z = -30 + rnd(-1.5, 1.5), n = R() < 0.5 ? 'bd0' : 'bd1'; L.put(n, x, -0.01, 0.26, { dz: z - L.z, flip: R() < 0.5, root: 0.03 }); }
    L.put('bd9', XT - 14, -0.02, 1.0, { dz: -46 - L.z, root: 0.03, flip: true }); L.put('bd8', XT + 5.4, -0.01, 0.3, { dz: -36 - L.z, root: 0.03 }); }
  // ---------------- the long pool: it holds the Taj and the sky
  W.mist(POOL.zf + 10, -0.5, 1.2, { range: [XT - 30, XT + 30], alpha: 0.18, scale: 0.05, speed: 0.008, glow: 0.4, tint: [1.15, 1.05, 1.08] });
  await W.breathe();

  // ================================================================ the near world (not in the pool's mirror)
  W.toFront();
  // the long pool: the near scene's first thing, so it mirrors everything of the garden drawn before it (and nothing nearer)
  { const pw = new Pool2({ x0: POOL.x0, x1: POOL.x1, y: -0.06, zFar: POOL.zf, zNear: POOL.zn, deep: v3('#3a4a72') }); W.keep(pw); W.add(pw.mesh); W.water = pw; }
  // the Taj far off over the roofs of the square (the lanes' own view of it: from there the garden's Taj stands outside the frame); it fades
  // before the forecourt, where the gate takes over
  const tajFar = W.layer(-100, { cap: 1, dynamic: true, page: 4, fog: 0.3 }); tajFar.put('taj', 133, -0.5, 34 * 1804 / 1406, { root: 0, bright: 0.98, alpha: 0 });
  // the old city's roofs over the lanes, far and nearer (they end before the forecourt: from the garden they are out of sight)
  const strip = (L, name, x0, x1, y, h, o = {}) => { const w = h * asp(name); for (let x = x0, k = 0; x < x1; x += w * (o.ov || 0.82), k++) L.put(name, x, typeof y === 'function' ? y(x) : y, h, { flip: k % 2 === 1, bright: (o.bright || 1) * (0.94 + R() * 0.1), root: 0 }); };
  { const L = W.layer(-48, { cap: 30, fog: 0.28 }); strip(L, 'rf0', -40, 165 - 7.5 * asp('rf0') * 0.5, -1.0, 7.5, { bright: 0.92 }); }
  { const L = W.layer(-26, { cap: 30, fog: 0.14 }); strip(L, 'rf1', -30, 140 - 8 * asp('rf1') * 0.5, -0.6, 8.0, { bright: 0.95 }); }
  W.mist(-40, 3, 8, { range: [-40, 150], alpha: 0.12, scale: 0.02, speed: 0.006, glow: 0.3, tint: [1.1, 1.0, 0.95] });
  // kites over the roofs (each on its painted string from a rooftop), and far birds
  const kites = [];
  W.art('aw6', 40, { page: 2, as: 'aw6s' });
  const kLayer = W.layer(-24, { cap: 40, dynamic: true, page: 2 });
  { const L = kLayer;
    for (const [x, y, h] of [[18, 13, 0.7], [44, 15.5, 0.6], [71, 12.5, 0.75], [96, 14.5, 0.65], [118, 16, 0.55]]) {
      const k = { x, y, h, ph: R() * 6, i: L.put('pr9', x, y, h, { ax: 0.5, ay: 0.5, root: 0 }), seg: [0, 1, 2, 3].map(() => L.put('aw6s', 0, -99, 0.03, { ax: 0, ay: 0.5, root: 0, bright: 0.7 })), ax: x - 7 - R() * 4, ay: 6.5 };
      kites.push(k); } }
  W.particles({ n: 8, kind: 8, bits: ['bd2', 'bd3'], box: [160, 8, 40], y0: 13, z0: -40, vel: [1.6, 0], wob: [3, 1.4, 0.6], size: [0.5, 0.7], alpha: 0.85, col: [1, 1, 1], lit: 0.6 });
  await W.breathe();

  // behind the square: an old red sandstone wall with trees over it, closing the gap past the last houses (the void and the lawn showed there); made before every nearer layer (layers draw in the order they are made)
  { const L = W.layer(-24, { cap: 6, page: 1 }); for (const [x, n, h, fl] of [[139, 'tr1', 10.5, false], [147, 'tr0', 9.5, true], [155, 'tr1', 11, true]]) L.put(n, x, -0.15, h, { flip: fl, root: 0.04, bright: 0.86 }); }
  { const L = W.layer(-16.8, { cap: 3, page: 3 }); L.put('ct0', 149, -0.05, 5.6, { bright: 0.84, root: 0.02, flip: true }); }
  // ================================================================ the walked floor: the lane's dust, red sandstone from the forecourt on
  // two floor sheets painting one floor (the same paint at the same place, so they meet without a seam): a deep one under the lanes (its
  // back edge behind the houses), a shallow one along the forecourt (its back edge at the gate's foot: the walk in passes over it, and from
  // the garden it is behind the camera)
  { const o = { step: 0.25, top: v3('#e6c79c'), bot: v3('#8a6a58'), gradH: 14, gtexS: 0.32, gdark: 1.0, grain: 0.05, ns: 0.1, path: 0.0, spark: 0.0, slopeK: 0, crestAO: 0.16, edge: 0.18 };
    for (const [z, x0, x1] of [[-16.5, -80, HALT + 12], [ZF, HALT - 2, XT + 80]]) {
      // (round 14: floorX, the shared slope-exact floor: the dust and paving painted where the camera ray meets the lane's own ground, no slide)
      const A = W.groundRidge({ ...o, z, x0, x1, fn: g, gtex: W.tex.ground, ptex: W.tex.ground, xBlend: [HALT + 1, HALT + 6], floorX: 1 });
      A.u.uGTex2.value = W.tex.paving; A.u.uPTex2.value = W.tex.paving; } }
  // ================================================================ the forecourt: its red sandstone arcade, the trees in front of it, the gate
  { const L = W.layer(-9.5, { cap: 12, page: 1 }); for (const [x, n, h, fl] of [[HALT + 4, 'tr0', 9.5, false], [HALT + 17, 'tr1', 10.5, true], [MKX + 6, 'tr0', 9, true]]) { L.put('shadow', x + 1, 0.02, 0.5, { w: h * 0.8, ay: 0.5, mode: 3, alpha: 0.4 }); L.put(n, x, -0.12, h, { flip: fl, root: 0.04, bright: 0.92 }); } }
  { const L = W.layer(ZG - 0.3, { cap: 20, page: 3 }); const h = 5.6, w = h * asp('ct0'); for (let x = XT - 14.6 - w * 0.45, k = 0; x > HALT + 1; x -= w * 0.96, k++) L.put('ct0', x, -0.05, h * (k % 3 === 1 ? 1.04 : 1), { bright: [0.92, 0.86, 0.97][k % 3], root: 0.02, flip: k % 2 === 1 }); }
  // the forecourt's north wall goes on east of the gate (the gate stands in it)
  { const L = W.layer(ZG - 0.25, { cap: 8, page: 3 }); const h = 5.6, w = h * asp('ct0'); for (let x = XT + 14.5 + w * 0.45, k = 0; x < XT + 70; x += w * 0.96, k++) L.put('ct0', x, -0.05, h, { bright: 0.92, root: 0.02 }); }
  // the hall behind the gate: its north wall (the arch to the garden), its side walls and vault (seen only on the way through)
  const HLL = W.layer(ZH, { cap: 4, dynamic: true, page: 3 });
  const hallH = HH, hallW = HH * asp('hall');
  HLL.put('hall', XT, -0.25, hallH, { root: 0, bright: 0.78 });
  const hallF = F('hall'), slabs = [];
  for (const side of [-1, 1]) { const s = new Slab(W.pageOf('hall').tex, { u0: hallF.u0, v0: hallF.v0, u1: hallF.u0 + (hallF.u1 - hallF.u0) * 0.2, v1: hallF.v1 }, ZG - ZH, 15, 0.24); s.mesh.rotation.y = side * PI / 2; s.mesh.position.set(XT + side * 4.6, 7.2, (ZG + ZH) / 2); W.keep(s); W.add(s.mesh); slabs.push(s); }
  { const s = new Slab(W.pageOf('hall').tex, { u0: hallF.u0, v0: hallF.v0, u1: hallF.u0 + (hallF.u1 - hallF.u0) * 0.2, v1: hallF.v0 + (hallF.v1 - hallF.v0) * 0.2 }, 9.2, ZG - ZH + 0.4, 0.18); s.mesh.rotation.x = PI / 2; s.mesh.position.set(XT, 12.5, (ZG + ZH) / 2); W.keep(s); W.add(s.mesh); slabs.push(s); }
  // its lanterns: a warm glow under each painted one; real light in the hall
  const HLG = W.layer(ZH + 0.1, { cap: 4, dynamic: true, page: 3 });
  const hallLamps = [-1, 1].map((sd) => { const x = XT + sd * hallW * 0.42, y = hallH * (1 - 0.64); return { x, y, i: HLG.put('glowA', x, y, 2.2, { ax: 0.5, ay: 0.5, mode: 1, alpha: 0.35, phase: sd * 3 }) }; });
  W.light(XT, 3.0, ZH + 1.2, [1, 0.72, 0.42], 0.7, 6, 0.08);
  // the gate's south face: red sandstone, the dark arch in its middle open through to the hall
  const GTL = W.layer(ZG, { cap: 6, dynamic: true, page: 3 });
  const gateW = HG * asp('gate');
  // (round 21, the owner's "little shade when entering the arc": one shadow the gate's whole width was drawn over the arch's opening too,
  // a dark see-through band laid over the bottoms of the hall's doors seen through it: now only under the two piers, the arch (u 0.39 to
  // 0.61 of the painting) left clear)
  for (const [u0, u1] of [[0.01, 0.39], [0.608, 0.99]]) GTL.put('shadow', XT + ((u0 + u1) / 2 - 0.5) * gateW, 0.03, 0.8, { w: (u1 - u0) * gateW, ay: 0.5, mode: 3, alpha: 0.45 });
  GTL.put('gate', XT, -0.12, HG, { root: 0.004, bright: 0.98 });
  // pigeons on its ledges; a langur sitting on the cornice beside the arch
  const GPG = W.layer(ZG + 0.12, { cap: 24, dynamic: true, page: 2 }), gatePig = [];
  // (they sit along the low parapet's white coping in the forecourt, and go up over the wall when the walker comes near)
  for (const dx of [-3.6, -2.9, -1.2, 2.2, 3.1, 3.9]) { const x = MKX + 1 + dx, y = 0.9; gatePig.push({ x, y, z: ZG + 0.12 + 0.82, x0: x, y0: y, vx: 0, vy: 0, st: 0, t: 0, d: R() * 0.6, tx: MKX - 4.5, i: GPG.put('bd0', x, y, 0.3, { ax: 0.5, ay: 0, flip: R() < 0.5, root: 0, dz: 0.82 }) }); }
  // more on the paving by the tourists, pecking (two paintings in turn), each going up as the walker comes to it
  for (const [x, zz] of [[175.6, -1.3], [176.3, -1.05], [177.1, -1.45], [180.8, -1.2], [181.5, -1.5]]) gatePig.push({ x, y: 0, z: zz, x0: x, y0: 0, vx: 0, vy: 0, st: 0, t: 0, d: R() * 0.3, tx: x - 2.4, pk: R() * 2, i: GPG.put('bd0', x, 0, 0.27, { ax: 0.5, ay: 0, flip: R() < 0.5, root: 0, dz: zz - (ZG + 0.12) }) });
  const gateMonk = null;
  await W.breathe();

  // ================================================================ the lanes: tall old houses on the far side, shops and stalls in front of them
  const houses = ['ha0', 'hb1', 'ha1', 'hb3', 'ha2', 'hb2', 'ha3', 'hb0'], HHt = { ha0: 9.5, ha1: 11, ha2: 9.8, ha3: 7.2, hb0: 7.4, hb1: 10.4, hb2: 8.6, hb3: 11.8 };
  { const L = W.layer(-15.5, { cap: 50, fog: 0.1 }); let k = 3;
    for (let x = -20; x < HALT - 12;) { const n = houses[k % houses.length], h = HHt[n] * (0.9 + R() * 0.15), w = h * asp(n); x += w * 0.42;
      L.put(n, x, g(x) - 0.3, h, { flip: R() < 0.5, bright: 0.82, root: 0.02 }); x += w * 0.42; k++; } }
  const roofs = [];
  // (washing lines on the terraces hang just behind the houses' parapets, which hide their lower ends: made before the houses)
  const RFB = W.layer(-9.12, { cap: 8, page: 3 });
  { const L = W.layer(-9.0, { cap: 60 }); let k = 5;
    for (let x = -14; x < HALT - 4;) { let n = houses[k % houses.length]; if (x > 104 && x < 126 && (n === 'hb3' || n === 'ha1' || n === 'hb1')) n = k % 2 ? 'ha3' : 'hb0';   // lower houses by the square: the Taj shows over them
      const h = HHt[n] * (0.84 + R() * 0.08), w = h * asp(n); x += w * 0.5;
      if (x > 108 && x < 120) { x += 9; }   // the open square with the banyan
      const fl = R() < 0.5 && n !== 'hb0';
      L.put('shadow', x, 0.03, 0.5, { w: w * 0.98, ay: 0.5, mode: 3, alpha: 0.45 }); L.put(n, x, g(x) - 0.25, h, { flip: fl, bright: 0.92, root: 0.02 }); roofs.push({ n, x, y: g(x) - 0.25, h, w, fl }); x += w * 0.5 + rnd(-0.3, 0.6); k++; } }
  { const L = W.layer(-6.4, { cap: 6 }); L.put('shadow', 114, 0.03, 0.6, { w: 9, ay: 0.5, mode: 3, alpha: 0.45 }); L.put('tr1', 114, g(114) - 0.15, 10.5, { root: 0.04, bright: 0.95 }); }
  await W.breathe();
  // stalls and carts along the far side of the lane (none at the chai stop: the chai stall is the tuk-tuk's side)
  // (round 14: the fryer-and-sweets-cabinet stall (sb2) is gone: its cabinet is painted standing further back than its fryer, so its legs
  // floated above the dust)
  const SL = W.layer(-5.2, { cap: 60 });
  const stall = (n, x, h, o = {}) => { const y = g(x); SL.put(n, x, y - h * 0.02, h, { dz: o.dz || 0, contact: 0.9, gy: y + 0.03, root: 0.02, flip: o.flip, bright: o.bright || 0.98 }); };
  stall('sa0', 14, 2.6); stall('ca0', 21.5, 1.7); stall('sa3', 27, 2.7, { flip: true }); stall('sb0', 47, 2.8); stall('sb1', 53.5, 2.4); stall('ca0', 60, 1.7);
  stall('sa1', 68, 2.8); stall('sa0', 95, 2.6, { flip: true }); stall('sb0', 8, 2.7, { flip: true }); stall('ca4', 29.4, 1.0); stall('sa3', 41, 2.6); stall('ca2', 74.5, 1.1); stall('sa1', 88.5, 2.7, { flip: true }); stall('ca3', 112.5, 0.9); stall('sa1', 120.5, 2.7, { flip: true }); stall('ca5', 136.5, 1.4); stall('ca1', 101, 1.9); stall('sb1', 106.5, 2.4, { flip: true }); stall('sa3', 127, 2.7); stall('ca2', 133, 1.1);
  // awnings hung over the shop fronts, festoons strung between the houses
  const FST = [];
  { const L = W.layer(-5.6, { cap: 30 }); /* (round 14: the striped awnings hung at mid-facade, on no shop opening, read as floating on the houses: gone) */
    for (const [n, x, y, h] of [['aw4', 58, 7.0, 0.8], ['aw5', 80, 6.6, 0.9], ['aw3', 90, 6.8, 0.9], ['aw4', 122, 6.3, 0.8]]) FST.push(L.put(n, x, g(x) + y, h, { root: 0, bright: 0.95, sway: 0.02 })); FST.L = L; }
  await W.breathe();

  // a big neem where the forecourt wall begins, its roots over the wall's end (made after the houses, the
  // stalls and the awnings, which are all farther: its trunk and crown were painted over by them)
  { const L = W.layer(-2.95, { cap: 3, page: 1 }); L.put('shadow', 144.6, 0.03, 0.5, { w: 7, ay: 0.5, mode: 3, alpha: 0.45 }); L.put('tr0', 144.2, -0.15, 9.2, { root: 0.04, bright: 0.95 }); }
  // the far kerb of the lane: a ragged edge of dust and petals, a low step along the forecourt
  { const L = W.layer(ZF + 0.05, { cap: 90, page: 3 }); const h = 0.34, w = h * asp('ct2'); for (let x = HALT + 2; x < XT + 26; x += w * 0.97) { if (abs(x - XT) < 6.2) continue; L.put('ct2', x, -0.2, h, { root: 0, bright: 0.9 }); } }
  await W.breathe();

  return { F, asp, rnd, strip, roofs, RFB, tajFar, tajLayer, TAJW, FST, kLayer, GTL, HLL, HLG, GPG, slabs, gatePig, gateMonk, hallLamps, gardenFolk, kites, SL, stall, GF };
}

async function indiaBuild(W) {
  const B = await indiaScenery(W);
  const { F, rnd, GTL, HLL, HLG, GPG, slabs, gatePig, gateMonk, kites, stall } = B;
  const R = W.R, asp = (n) => F(n).aspect;
  const S0 = () => W.S || { px: START, py: 0, vel: 0, t: 0, dog: { x: START, y: 0, z: 0 } };
  const sfx = (n, o) => audio.sfx(n, o);

  // (the far animals' layers are made before the people's: the people stand nearer and are drawn over them)
  // a cow lying in the shade of the banyan in the square, turning her head to watch them pass (one painting swapped for the other)
  const LCL = W.layer(-5.3, { cap: 4, dynamic: true, page: 2 });
  const lazy = fig(W, LCL, ['cw0', 'cw1'], 1.18, 111.5, g(111.5) - 0.02, { shA: 0.5, shW: 1.1, breathe: 0.01, dip: 0.025 });
  // langurs on the open ground at the lane's far side (where nobody stands; made before the people, who are nearer)
  { const L = W.layer(-4.9, { cap: 10, page: 2 }); for (const [n, x, h, fl] of [['mk8', 70.8, 0.62, false], ['mk5', 49.0, 0.72, true], ['mk9', 103.5, 0.6, true]]) { const y = g(x); L.put('shadow', x, y + 0.02, 0.1, { w: h * 0.9, ay: 0.5, mode: 3, alpha: 0.4 }); L.put(n, x, y - 0.01, h, { root: 0.02, flip: fl }); } }
  // the far walkers' lane, along the stall fronts (after the far animals, before the brown cow and the lane people, who stand nearer; its walkers are set up below)
  const WKF = W.layer(-4.85, { cap: 60, dynamic: true, page: 5 });
  // a brown cow eating leaves by the fruit cart, a calf by the shrine
  const BCL = W.layer(-4.0, { cap: 6, page: 2 });
  { BCL.put('shadow', 63, g(63) + 0.02, 0.18, { w: 2.2, ay: 0.5, mode: 3, alpha: 0.45 }); BCL.put('cw3', 63, g(63) - 0.03, 1.35, { root: 0.02 }); BCL.put('shadow', 85.5, g(85.5) + 0.02, 0.14, { w: 1.2, ay: 0.5, mode: 3, alpha: 0.4 }); BCL.put('cw2', 85.5, g(85.5) - 0.03, 0.98, { root: 0.02, flip: true }); }
  // two tuk-tuks parked at the square, waiting for fares (the ride's own painting, empty), and shoppers at the stall fronts (page 3), made
  // before the lane people, who stand nearer
  { const L = W.layer(-3.9, { cap: 6, page: 4 }); for (const [x, fl] of [[129.0, false], [132.9, true]]) { L.put('shadow', x, g(x) + 0.02, 0.45, { w: TW * 0.8, ay: 0.5, mode: 3, alpha: 0.3 }); L.put('tuk', x, g(x) - 0.02, TH, { w: TW, root: 0, flip: fl, bright: 0.93 }); } }
  const SHL = W.layer(-4.3, { cap: 60, dynamic: true, page: 3 });
  const shop = (n, x, h, o = {}) => (W.F(n) ? fig(W, SHL, [n], h, x, g(x) - 0.02, { dz: (o.z || -4.3) - SHL.z, ...o }) : null);
  const CRH = { cr0: 1.6, cr1: 1.68, cr2: 1.5, cr3: 1.72, cr4: 1.05, cr5: 1.66 };
  const nearV = [];   // (the near vendors' places: the people count of the checks)
  const shoppers = [[10.5, 'cr0'], [19.6, 'cr1'], [25.4, 'cr4'], [43.2, 'cr5'], [49.6, 'cr2'], [55.6, 'cr0', 1], [61.8, 'cr3'], [70.2, 'cr1'], [77.3, 'cr2', 1], [90.4, 'cr5', 1], [97.9, 'cr4'], [104.7, 'cr0'], [110.6, 'cr1'], [118.6, 'cr3'], [123.4, 'cr2'], [137.6, 'cr5'], [16.0, 'cr3', 1], [65.0, 'cr4', 1], [84.6, 'cr0', 1], [127.5, 'cr4']]
    .map(([x, n, fl]) => shop(n, x, CRH[n] * (0.96 + R() * 0.08), { flip: !!fl, z: -4.15 - R() * 0.3 })).filter(Boolean);
  // ================================================================ people of the lanes (between the stalls and the road), the forecourt's folk
  const PL = W.layer(-3.4, { cap: 120, dynamic: true, page: 2 });
  const person = (poses, x, z, h, o = {}) => fig(W, PL, poses, h, x, g(x) - 0.02, { dz: z - PL.z, ...o });
  // the lanes
  // (full-length paintings only: the half-figure vendors vd1..vd3, cut at the hem, stood sunk to the knees in the street)
  const folk = [
    person(['vd0'], 13.2, -3.9, 1.05), person(['pp1'], 58.5, -3.6, 1.66, { flip: true }), person(['pp2'], 63.5, -3.0, 1.32),
    person(['vd7'], 52.2, -3.6, 1.6), person(['pp6'], 74.5, -3.2, 1.62, { flip: true }), person(['vd8'], 92.6, -3.8, 1.2), person(['pp1'], 99.5, -3.0, 1.66, { flip: true }),
    person(['pp6'], 108.5, -3.7, 1.62), person(['pp0'], 121.5, -3.1, 1.6), person(['vd9'], 133.5, -3.6, 1.6),
    person(['kd4'], 28.6, -3.0, 0.95), person(['vd6'], 87.5, -3.4, 1.7, { flip: true }),
    person(['pp5'], 17.5, -3.9, 1.12),
    person(['pp0'], 96.5, -4.3, 1.6, { flip: true }),
  ];
  // the forecourt (on the paving in front of its arcade): a shoeshine boy, a family looking up at the gate (the girl on her father's
  // shoulders), the souvenir seller holding up a little white tomb beside his cart, the old street photographer with his box camera, the old
  // couple, a tour group with their guide's flag, a young woman taking a photo of the gate
  const CRT = W.layer(-3.3, { cap: 40, dynamic: true, page: 3 });
  // (round 16, the owner: no giants. Everyone at their real height; standing 3 m behind the camper, perspective makes them read a little
  // smaller than him, as it should)
  const cperson = (poses, x, z, h, o = {}) => (W.F(poses[0]) ? fig(W, CRT, poses, h, x, -0.02, { dz: z - CRT.z, ...o }) : null);
  const court = [cperson(['fc3'], 149.2, -3.1, 0.8), cperson(['fc0'], 156.8, -3.2, 2.2), cperson(['fd2'], 160.2, -3.25, 1.68), cperson(['fd1'], 161.9, -3.3, 1.9, { shW: 1.4 }),
    cperson(['fd3'], 171.4, -3.15, 1.72), cperson(['cr5'], 164.6, -3.1, 1.66), cperson(['cr3'], 143.4, -3.2, 1.72), cperson(['cr1'], 146.9, -3.25, 1.68, { flip: true }), cperson(['cq4'], 149.9, -3.15, 1.6, { flip: true }), cperson(['cr2'], 168.6, -3.2, 1.65, { flip: true }), cperson(['cr0'], 158.6, -3.25, 1.6, { flip: true }), cperson(['cr4'], 184.3, -3.0, 1.05, { flip: true }), cperson(['cr1'], 175.2, -3.1, 1.68), cperson(['fd0'], 177.0, -3.05, 1.72), cperson(['fc2'], 179.6, -3.0, 1.8), cperson(['fc1'], 182.4, -3.0, 1.62)].filter(Boolean);
  // children waving from a doorstep, a boy on a roof flying his kite (his kite is one of the kites above)
  const kidA = person(['kd0', 'kd1'], 41.5, -3.6, 1.0), kidB = person(['kd2'], 117, -3.5, 1.08, { flip: true });
  // the cow's onlookers across the lane: the shopkeeper laughing with his palms together, two children pointing, a man stepping round
  // her with his hands up (behind the line she walks off along, made before the walkers, who pass in front of them)
  const RXL = W.layer(-3.0, { cap: 10, dynamic: true, page: 3 });
  const rperson = (n, x, h, o = {}) => (W.F(n) ? fig(W, RXL, [n], h, x, g(x) - 0.02, { dz: (o.z || -3.35) - RXL.z, ...o }) : null);
  const onlook = [rperson('rx0', COW + 6.4, 1.66), rperson('rx1', COW + 5.0, 1.0, { z: -3.3 }), rperson('rx4', COW - 4.6, 1.68, { z: -3.4 })].filter(Boolean);
  // ---- the walkers: people going about the market morning both ways along the far half of the lane, each painting stepped with the ground
  // it covers (feet planted), held by its head (so the body never jitters between frames), coming round again out of sight
  const WKL = W.layer(-2.75, { cap: 60, dynamic: true, page: 5 });
  const headX = (n) => { const im = W.imgs[n]; if (!im) return 0.5; const cw = 48, ch = Math.max(8, Math.round(cw * im.height / im.width)), cv = document.createElement('canvas'); cv.width = cw; cv.height = ch;
    const c2 = cv.getContext('2d', { willReadFrequently: true }); c2.drawImage(im, 0, 0, cw, ch); const a = c2.getImageData(0, 0, cw, Math.max(2, Math.round(ch * 0.14))).data; let sx = 0, sw = 0;
    for (let j = 0; j < a.length / 4; j++) { const al = a[j * 4 + 3]; if (al > 120) { sx += (j % cw) * al; sw += al; } } return sw ? (sx / sw + 0.5) / cw : 0.5; };
  const walkers = [];
  // (sc: a size a little up or down, so one painting is never a twin of itself; L: the lane, far, middle or near; every walker at their real
  // height: no depth compensation, so nobody further back towers over the camper)
  const hxC = {};
  // (a walker's painting can change when it comes round again out of sight: setQ fits the walker to that painting's size, stride and pace)
  const setQ = (c, q) => { const fr = [0, 1, 2, 3, 4, 5, 6, 7].map((i) => q + i).filter((n) => W.F(n)); const [h0, stride0, v] = WSPEC[q], kN = 1, ref = W.man.meta[fr[0]].oh;
    c.q = q; c.fr = fr; c.h = h0 * c.sc * kN; c.stride = stride0 * c.sc * kN; c.v0 = v * c.vk; c.hs = fr.map((n) => c.h * W.man.meta[n].oh / ref); c.hx = hxC[q] || (hxC[q] = fr.map(headX)); c.fi = -1;
    // (round 22: the pose a walker stands in when stopped: the narrowest of its eight, legs together, never frozen mid-stride)
    { let bi = 0, ba = 99; fr.forEach((n, i) => { const a = W.F(n).aspect * W.man.meta[n].oh / ref; if (a < ba) { ba = a; bi = i; } }); c.fs = bi; }
    if (c.sh !== undefined) c.L.s.size(c.sh, c.h * (q === 'wf' ? 1.1 : q === 'wn' || q === 'w1' ? 0.75 : 0.42), 0.1); };
  const walker = (q, dir, x, vk = 1, L = WKL, sc = 1) => { if (!W.F(q + '0')) return null;
    const c = { dir, x, L, vk, sc, ph: R(), fi: -1, a: 1, br: 0.92 + R() * 0.1, dz: (R() - 0.5) * 0.08 };
    setQ(c, q); c.v = c.v0; c.vc = c.v0;
    c.sh = L.put('shadow', x, 0, 0.1, { w: c.h * 0.42, ay: 0.5, mode: 3, alpha: 0.4 }); setQ(c, q); c.i = L.put(c.fr[0], x, -99, c.h, { root: 0.02 }); walkers.push(c); return c; };
  // the lanes: every walker a different person (a painting is never on two walkers at once, in either lane); the near lane in the middle
  // of the road, the far one along the stall fronts; each walker its own depth in its lane, going each way a step apart
  { const pool = WALKS.filter((q) => W.F(q + '0') && q !== 'wc'); for (let i = pool.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [pool[i], pool[j]] = [pool[j], pool[i]]; }
    const near = [[1, 2], [-1, 9], [-1, 15], [1, -4], [1, -12], [-1, 26], [1, 30], [-1, 5], [1, 12], [-1, -8], [1, 23], [-1, -15]];
    const far = [[1, -16], [-1, -10], [1, -3], [-1, 4], [1, 10], [-1, 16], [1, 19], [-1, 25], [1, 31], [-1, 36], [1, 3]];
    let k = 0; for (const [d, x] of near) { if (k >= pool.length) break; walker(pool[k++], d, x, 0.92 + R() * 0.16, WKL, 0.96 + R() * 0.08); }
    for (const [d, x] of far) { if (k >= pool.length) break; walker(pool[k++], d, x, 0.92 + R() * 0.16, WKF, 0.95 + R() * 0.08); }
    // (the running schoolboy, one only)
    walker('wc', 1, 20, 1, WKL, 1); }
  await W.breathe();

  // the chai stall's regulars (an old man on his bench blowing on his cup, a man with his newspaper), the square's tuk-tuk drivers chatting
  // by their parked rides and a balloon seller
  const RGL = W.layer(-2.4, { cap: 12, dynamic: true, page: 3 });
  const reg = (n, x, h, z, o = {}) => (W.F(n) ? fig(W, RGL, [n], h, x, g(x) - 0.02, { dz: z - RGL.z, ...o }) : null);
  const benchMan = reg('cq0', CHAI - 6.6, 1.3, -2.25, { shW: 1.4 });
  // (round 15: the newspaper man's life loop, four painted poses (jobs_india12): reading, turning a page, looking up at the tuk-tuk, a sip)
  const paperMan = W.F('pm0') ? fig(W, RGL, ['pm0', 'pm1', 'pm2', 'pm3'], 1.7, CHAI - 2.7, g(CHAI - 2.7) - 0.02, { dz: -2.6 - RGL.z, dip: 0.02 }) : reg('cq1', CHAI - 2.7, 1.7, -2.6);
  const regs = [benchMan, paperMan, reg('cq3', 124.9, 1.72, -3.3), reg('cq2', 135.6, 2.6, -2.9, { breathe: 0.012 })];
  // ================================================================ the chai stall at the roadside (on the near side of the far kerb), its keeper
  const CHL = W.layer(-1.9, { cap: 12, dynamic: true, page: 1 });
  { const y = g(CHAI - 4.3); CHL.put('sa2', CHAI - 4.3, y - 0.03, 2.05, { contact: 0.9, gy: y + 0.03, root: 0.02 }); }
  const CWL = W.layer(-0.5, { cap: 14, dynamic: true, page: 2 });

  const cup = { x: 0, y: -99, a: 0 };
  // the milkman cycling past the other way (his four painted pedal phases, stepped with the ground he covers)
  // (round 21, the owner: he rode through the walkers, "stacked on top of the other ones": now in the near lane's rightward line, just
  // in front of it, and like any walker there he never rides into the one ahead going his way: he slows behind and keeps his distance)
  const CYL = W.layer(-2.5, { cap: 4, dynamic: true, page: 2 });
  const cyc = { x: 118, v: 2.3, ph: 0, h: 1.78, i: CYL.put(W.F('cz0') ? 'cz0' : 'cy0', 118, 0, 1.78, { flip: false, root: 0.01 }), sh: CYL.put('shadow', 118, 0, 0.1, { w: 1.6, ay: 0.5, mode: 3, alpha: 0.4 }), fi: -1 };
  // rooftop life: langurs sitting on the houses' parapets (found from each painting's own roof line: a level run of its top edge)
  const roofSpot = (r, want) => {
    const im = W.imgs[r.n]; if (!im) return null;
    const cw = 96, ch = Math.max(8, Math.round(cw * im.height / im.width)), cv = document.createElement('canvas'); cv.width = cw; cv.height = ch;
    const c2 = cv.getContext('2d', { willReadFrequently: true }); c2.drawImage(im, 0, 0, cw, ch); const a = c2.getImageData(0, 0, cw, ch).data;
    const solid = (i, j) => { const kk = Math.max(3, Math.round(ch * 0.05)); for (let q = 0; q < kk && j + q < ch; q++) if (a[((j + q) * cw + i) * 4 + 3] < 140) return false; return true; };
    const top = []; for (let i = 0; i < cw; i++) { let j = 0; while (j < ch && !(a[(j * cw + i) * 4 + 3] >= 140 && solid(i, j))) j++; top.push(j / ch); }
    let best = null;
    for (let i = 4; i < cw - 4; i++) { let ok = true; for (let d = -3; d <= 3; d++) if (abs(top[i + d] - top[i]) > 0.008) ok = false;
      if (!ok || top[i] > 0.5) continue; const u = r.fl ? 1 - i / cw : i / cw, sc = abs(u - want); if (!best || sc < best.sc) best = { sc, u, v: top[i] }; }
    return best ? { x: r.x + (best.u - 0.5) * r.w, y: r.y + (1 - best.v) * r.h } : null;
  };
  const roofPts = [];   // (where rooftop life was put: the grounding checks look at each)
  const roofAt = (x) => { let b = null; for (const r of B.roofs) if (!b || abs(r.x - x) < abs(b.x - x)) b = r; return b; };
  { const L = W.layer(-8.9, { cap: 16, page: 2 });
    for (const [x, n, h, fl, want] of []) {   // (round 14: the rooftop langurs read as sitting on air at the roofs' edges: none)
      const r = roofAt(x), sp = r && roofSpot(r, want); if (!sp) continue;
      L.put(n, sp.x, sp.y - 0.02, h, { root: 0, flip: fl, bright: 0.95 }); roofPts.push([n, sp.x, sp.y, -8.9]); } }
  // more rooftop life: a washing line on a terrace, boys flying kites from the roofs (their kites and strings on their own layer at the
  // boys' depth; only places checked magnified: a line or a figure on a painted rooftop tree or a mast reads as floating)
  const roofKites = [];
  const RFL = W.layer(-8.88, { cap: 12, page: 3 }), RFK = W.layer(-8.86, { cap: 24, dynamic: true, page: 2 });
  for (const [x, n, h, fl, want] of [[76, 'ro0', 1.4, true, 0.45], [64, 'ro2', 1.2, false, 0.4], [101, 'ro2', 1.2, true, 0.55]]) {
    if (!W.F(n)) continue; const r = roofAt(x), sp = r && roofSpot(r, want); if (!sp) continue;
    roofPts.push([n, sp.x, sp.y, -8.88]);
    if (n === 'ro0') { B.RFB.put(n, sp.x, sp.y - 0.55, h, { root: 0, flip: fl, bright: 0.93, ay: 0, sway: 0.01 }); continue; }
    RFL.put(n, sp.x, sp.y - 0.02, h, { root: 0.02, flip: fl, bright: 0.95 });
    if (n === 'ro2') { const d = fl ? -1 : 1, k = { hx: sp.x + d * 0.32, hy: sp.y + h * 0.5, x: sp.x + d * 4.5, y: sp.y + 7.5, ph: R() * 6, d };
      k.i = RFK.put('pr9', k.x, k.y, 0.55, { ax: 0.5, ay: 0.5, root: 0 }); k.seg = [0, 1, 2, 3, 4].map(() => RFK.put('aw6s', 0, -99, 0.03, { ax: 0, ay: 0.5, root: 0, bright: 0.7 })); roofKites.push(k); } }
  // the langur on the gate's cornice beside the arch, watching the pair come in (it turns its head to them)
  let gateLangur = null;
  // (the left wing's cornice: its top edge measured on the gate painting, level from u 0.22 to 0.26 at v 0.338)
  if (W.F('ro3b')) { const gw = HG * asp('gate'), sp = { x: XT + (0.245 - 0.5) * gw, y: -0.12 + (1 - 0.338) * HG };
    if (sp) roofPts.push(['ro3b', sp.x, sp.y, ZG + 0.12]);
    if (sp) gateLangur = { x: sp.x, y: sp.y - 0.03, fl: false, t: 9, i: GPG.put('ro3b', sp.x, sp.y - 0.03, 0.78, { ax: 0.5, ay: 0, root: 0 }) }; }
  await W.breathe();

  // ================================================================ the forecourt: the garland stand and its old flower seller; the low parapet with the langur
  const GSL = W.layer(-1.95, { cap: 8, dynamic: true, page: 1 });
  const standH = 2.15, standW = standH * asp('sb3');
  GSL.put('sb3', GLD, -0.03, standH, { contact: 0.9, gy: 0.03, root: 0.02 });
  const hook = { x: GLD + standW * (0.505 - 0.5), y: standH * (1 - 0.085) };
  const FWL = W.layer(-1.6, { cap: 10, dynamic: true, page: 2 });
  // (1.9 m: her layer is 1.6 m behind the walking line, so on screen she stands about the camper's height, as an adult beside him must)
  const flower = fig(W, FWL, ['fw0', 'fw1', 'fw2', 'fw3'], 1.9, GLD + 0.55, -0.02, { dip: 0.04 });
  const GAL = W.layer(-1.3, { cap: 6, dynamic: true, page: 2 });
  const gar = { st: 0, t: 0, x: hook.x, y: hook.y, r: 0, vx: 0, vy: 0, z: -1.3, hang: GAL.put('sb4', hook.x, hook.y, 1.05, { ax: 0.5, ay: 1, root: 0 }), coil: GAL.put('pr8', 0, -99, 0.3, { ax: 0.5, ay: 0.1, alpha: 0, root: 0 }), mari: GAL.put('pr10', 0, -99, 0.13, { ax: 0.5, ay: 0.5, alpha: 0, root: 0 }) };
  const garSw = hung(W, GAL, gar.hang, { k: 18, c: 1.2, wind: 0.015 });
  // the low parapet along the walk, a langur sitting on it in the sun
  const PRL = W.layer(-2.3, { cap: 4, page: 3 }); { const h = 0.95, w = h * asp('ct1'); PRL.put('shadow', MKX + 1, 0.03, 0.2, { w: w * 0.98, ay: 0.5, mode: 3, alpha: 0.4 }); PRL.put('ct1', MKX + 1, -0.03, h, { w: Math.min(w, 11), root: 0.02 }); }
  const MKL = W.layer(-2.1, { cap: 6, dynamic: true, page: 2 });
  const mk = { st: 0, t: 0, x: MKX + 1.6, y: 0.93, n: 'mk0', i: MKL.put('mk0', MKX + 1.6, 0.93 - 0.465 * 1.05, 1.05, { ax: 0.5, ay: 0, root: 0, flip: true }), map: MKL.put('pr6', 0, -99, 0.42, { ax: 0.5, ay: 0.5, alpha: 0, root: 0 }), mapA: 0 };
  const mkPose = (n, fl) => { if (n !== mk.n || fl !== mk.fl) { mk.n = n; mk.fl = fl; MKL.s.frame(mk.i, F(n), fl); } MKL.s.size(mk.i, MKH[n] * asp(n), MKH[n]); };
  mkPose('mk0', true);
  V.mk = mk; V.gl = gar;
  // the forecourt's foreground (in front of the parapet and the garland stand, behind the walking line): the sweeper pushing petals along,
  // a line of schoolchildren following their teacher toward the gate, round again unseen
  const WKC = W.layer(-1.25, { cap: 16, dynamic: true, page: 5 });
  const FCL = W.layer(-1.05, { cap: 6, dynamic: true, page: 2 });
  // (round 14: the sweeper's broom swept in an eight-frame cycle (jobs_india10 in_sweep), his feet planted, sized to the camper)
  const sweeper = W.F('sw0') ? { x: 160.6, ph: 0, fi: -1, h: 1.68, poses: ['sw0'], sh: FCL.put('shadow', 160.6, 0.02, 0.12, { w: 0.9, ay: 0.5, mode: 3, alpha: 0.42 }), i: FCL.put('sw0', 160.6, -0.02, 1.68, { ax: (W.man.meta.sw0 || { foot: 0.5 }).foot, ay: 0, root: 0.02 }) } : fig(W, FCL, ['cp3'], 1.62, 160.6, -0.02, { breathe: 0.008 });
  // (the school line waits off stage until the garland and the map are over, comes in from beyond the left of the frame and stops by the tour
  // group: it never walks through a moment and never fades in view)
  [['wd', 1.0], ['wg', 0.98], ['ww', 1.0], ['wp', 0.97], ['wz', 0.9]].forEach(([q, sc], k) => { const c = walker(q, 1, -60 - k, 0.95 * WSPEC.wd[2] / WSPEC[q][2], WKC, sc); if (c) { c.school = k; c.v0 = c.v; c.v = 0; c.vc = 0; } });
  await W.breathe();

  // ================================================================ the tuk-tuk: its whole painting behind the riders, the driver, the riders, its near side over them
  const TKB = W.layer(-0.04, { cap: 3, dynamic: true, page: 4 });
  const tkShadow = TKB.put('shadow', START, 0, 0.36, { w: TW * 0.82, ay: 0.5, mode: 3, alpha: 0.36 });
  const tkBack = TKB.put('tukIn', START, 0, TH, { w: TW, ay: 0, root: 0 });
  // the driver (rendered into his own picture) on his seat
  const DF = [-0.95, 0.95, 0.12, 2.12], DPX = 300;
  const DRV = W.keep(new Sprites(null, 1, true, null)); W.add(DRV.mesh);
  DRV.add({ u0: 0, v0: 0, u1: 1, v1: 1, aspect: (DF[1] - DF[0]) / (DF[3] - DF[2]) }, START, -99, -0.03, DF[3] - DF[2], { alpha: 0, mode: 3 });
  let drv;try{__nexoraSrc.regObj(function(){return drv;},'drv');}catch(e){}drv={ gd: null, clip: 'drive', t: 0, x: 0, y: 0, hold: null, hR: [0, 0], hL: [0, 0], nearL: false };
  loadRig(W, 'art/india/driver.glb').then((r) => { if (W.disposed || !r) return; try { const C = rigClass(r.C3); drv.gd = new C(r.src, DF, DPX, -0.22); DRV.mat.uniforms.uTex.value = drv.gd.tex; W.keep({ dispose: () => drv.gd && drv.gd.dispose() }); } catch (e) { console.warn('india: driver failed', e); } });
  // the cow (rendered into her own picture)
  const CF = [-1.5, 1.5, -0.06, 1.9], CPX = 210;
  const CWS = W.layer(0.95, { cap: 2, dynamic: true }), cowSh = CWS.put('shadow', 0, -99, 0.32, { w: 1.75, ay: 0.5, mode: 3, alpha: 0.48 });
  let cow;try{__nexoraSrc.regObj(function(){return cow;},'cow');}catch(e){}cow={ gd: null, st: 0, t: 0, x: COW + 15, z: 1.1, v: 0, ph: 0, clip: 'idle', turn: PI + 0.22, tm: 0, ban: 0 };
  V.cow = cow;
  W.actors({});
  W.puffs(['dust', 'steam', 'smoke'], 80);
  const COWL = W.keep(new Sprites(null, 1, true, null)); W.add(COWL.mesh);
  COWL.add({ u0: 0, v0: 0, u1: 1, v1: 1, aspect: (CF[1] - CF[0]) / (CF[3] - CF[2]) }, cow.x, -99, cow.z, CF[3] - CF[2], { alpha: 0, mode: 3 });
  loadRig(W, 'art/india/cow.glb').then((r) => { if (W.disposed || !r) return; try { const C = rigClass(r.C3); cow.gd = new C(r.src, CF, CPX, cow.turn); COWL.mat.uniforms.uTex.value = cow.gd.tex; W.keep({ dispose: () => cow.gd && cow.gd.dispose() }); } catch (e) { console.warn('india: cow failed', e); } });
  const TKN = W.layer(0.02, { cap: 2, dynamic: true, page: 4 });
  const tkNear = TKN.put('tukNear', START, 0, TH, { w: TW, ay: 0, root: 0 });
  const TKW = W.layer(0.03, { cap: 4, dynamic: true, page: 4 });
  const wheels = WHEELS.map(([u, v, r], k) => ({ u, v, r: r * TW, i: TKW.put(k ? 'wh2' : 'wh0', 0, -99, r * TW * 2.06, { ax: 0.5, ay: 0.5, root: 0 }) }));
  // the cow stands on the lane's near side, nearer than the tuk-tuk: she is drawn after its near side and its wheels (when she walks off
  // behind it, across to the far side, she is drawn before its inside instead: cowOrder)
  const cowOrd = { front: TKW.s.mesh.renderOrder + 0.5, back: TKB.s.mesh.renderOrder - 0.5, shF: CWS.s.mesh.renderOrder, shB: TKB.s.mesh.renderOrder - 0.51, cur: '' };
  const cowOrder = (k) => { if (k === cowOrd.cur) return; cowOrd.cur = k; COWL.mesh.renderOrder = k === 'back' ? cowOrd.back : cowOrd.front; CWS.s.mesh.renderOrder = k === 'back' ? cowOrd.shB : cowOrd.shF; };
  cowOrder('front');
  // the chai-wallah steps up to the cab's open side, in front of its rear canvas (nearer than the cab, clear of the riders): his reaching
  // arm and the cup in it are seen, and his cup comes within a hand of the camper's
  const CWN = W.layer(0.45, { cap: 14, dynamic: true, page: 2 });
  const chaiMan = fig(W, CWN, ['cs0', 'cs1', 'cs2', 'cs3', 'cs4', 'cs5'], 1.66, CHAI - 0.72, g(CHAI - 0.72) - 0.02, { dip: 0.04 });
  // a scooter that comes up behind the tuk-tuk at the cow and has to wait too (a tap of its horn), then overtakes behind it once she has
  // gone (drawn after the cow when she is behind the tuk-tuk, before the tuk-tuk)
  const SCL = W.layer(-1.4, { cap: 3, dynamic: true, page: 3 }); SCL.s.mesh.renderOrder = TKB.s.mesh.renderOrder - 0.3;
  const scoot = { st: 0, x: -99, v: 0, t: 0, h: 1.55, i: W.F('sc0') ? SCL.put('sc0', -99, -99, 1.55, { root: 0.01 }) : -1, sh: SCL.put('shadow', -99, -99, 0.12, { w: 1.7, ay: 0.5, mode: 3, alpha: 0.4 }) };
  // things carried: the banana, the map in the camper's hands
  const HL = W.layer(0.5, { cap: 8, dynamic: true, page: 2 });
  // (the banana has its own layer: while it is in the driver's hand it is drawn just under Moss, as that hand is, behind him)
  const BNL = W.layer(0.5, { cap: 2, dynamic: true, page: 2 });
  const ban = { i: BNL.put('pr3', 0, -99, 0.2, { ax: 0.5, ay: 0.5, alpha: 0, root: 0 }), a: 0, L: BNL, o0: BNL.s.mesh.renderOrder };
  const map = { i: HL.put('pr6', 0, -99, 0.46, { ax: 0.5, ay: 0.5, alpha: 0, root: 0 }), a: 0, n: 'pr6' };
  const mari = { i: HL.put('pr10', 0, -99, 0.12, { ax: 0.5, ay: 0.5, alpha: 0, root: 0 }), on: false };
  const cupI = HL.put('pr1', 0, -99, 0.16, { ax: 0.5, ay: 0.15, alpha: 0, root: 0 });
  await W.breathe();

  // ================================================================ the near side of the lane: spice bowls, baskets and sacks along the bottom of the frame,
  // awnings and festoons hanging in at the top (none in front of the forecourt or the gate)
  { const L = W.layer(2.2, { cap: 40 }); for (let x = -8; x < HALT - 6; x += rnd(7, 12)) { if (abs(x - CHAI) < 5 || abs(x - COW) < 6) continue; const n = ['fg0', 'fg1', 'fg2', 'fg3', 'fg4', 'fg6'][(R() * 6) | 0], h = rnd(0.55, 0.8); L.put('shadow', x, g(x) + 0.02, 0.2, { w: h * 1.3, ay: 0.5, mode: 3, alpha: 0.4 }); L.put(n, x, g(x) - 0.04, h, { bright: 0.74, root: 0.02, flip: R() < 0.5 }); } }
  // (the near awnings and festoons hanging in at the top: cut by the frame's top edge on a wide screen; a tall phone frame would show them
  // whole, hanging from nothing, so there they are hidden)
  const AWN = W.layer(4.0, { cap: 20 });
  { const L = AWN; for (let x = 6; x < HALT - 10; x += rnd(16, 26)) { const n = ['aw0', 'aw1', 'aw2', 'aw4', 'aw3'][(R() * 5) | 0], h = n[2] < '3' ? 1.2 : 0.7; L.put(n, x, g(x) + 6.3, h, { bright: 0.62, root: 0, sway: 0.02 }); } }
  // the near side of the lane: the low stalls of the market's other side, each vendor sitting at it (clear of the tuk-tuk's stops);
  // made after the tuk-tuk and the near props: they are the nearest things
  { const L = W.layer(3.2, { cap: 40, page: 3 }), nrH = { nr0: 0.95, nr1: 0.92, nr2: 0.82, nr3: 0.88, nr4: 0.88 }; let k = 0;
    for (let x = -7; x < HALT - 9; x += rnd(5.8, 8.6)) { if (abs(x - START) < 5 || abs(x - (CHAI - 1)) < 6.5 || abs(x - (COW + 1)) < 7) continue; const n = 'nr' + (k++ % 5); if (!W.F(n)) continue;
      const h = nrH[n] * (0.95 + R() * 0.1), y = g(x); L.put('shadow', x, y + 0.02, 0.3, { w: h * asp(n) * 0.95, ay: 0.5, mode: 3, alpha: 0.4 }); L.put(n, x, y - 0.03, h, { bright: 0.84, root: 0.02 }); nearV.push([x, 3.2, n === 'nr2' || n === 'nr4' ? 1 : 1]); } }
  // ---- the very front of the picture (seen on a tall phone frame, under the lane): low things on the ground close to the lens, never taller
  // than 0.45 m, so they stay under the cab's wheels from any camera: baskets and spice bowls, brass, sacks, a clay pot, marigold heads
  // scattered in the dust; on the forecourt only the fallen marigolds
  for (const [z, gap] of [[4.2, [1.6, 3.2]], [6.4, [1.2, 2.6]]]) {
    // (the marigolds on page 2 drawn first, the props on page 1 over them: a layer draws from one atlas page)
    const Lm = W.layer(z - 0.02, { cap: 420, page: 2 }), L = W.layer(z, { cap: 120 });
    for (let x = -10; x < XT + 40; x += rnd(gap[0], gap[1])) {
      const y = g(x), lane = x < HALT - 2;
      if (lane && R() < 0.62) { const n = ['fg0', 'fg1', 'fg2', 'fg3', 'fg4', 'fg6'][(R() * 6) | 0], h = rnd(0.28, 0.44);
        L.put('shadow', x, y + 0.01, 0.12, { w: h * 1.4, ay: 0.5, mode: 3, alpha: 0.35 }); L.put(n, x, y - 0.03, h, { bright: 0.7, root: 0.01, flip: R() < 0.5 }); }
      else for (let k = 0; k < 3; k++) Lm.put('pr10', x + rnd(-0.5, 0.5), y + 0.01, rnd(0.07, 0.11), { ay: 0.3, root: 0, bright: 0.85, dz: rnd(-0.4, 0.4) });
    } }
  // the air: dust and motes in the low sun, far pigeons, soft lens bokeh
  W.particles({ n: 140, kind: 0, box: [44, 6, 14], y0: 0.4, z0: -7, vel: [0.08, 0.02], wob: [0.4, 0.25, 0.4], size: [0.02, 0.06], col: [1, 0.86, 0.6], alpha: 0.4, tw: 2, twAmt: 0.7 });
  W.particles({ n: 6, kind: 8, bits: ['bd5', 'bd6'], box: [120, 5, 30], y0: 9, z0: -22, vel: [2.6, 0], wob: [4, 2, 0.6], size: [0.32, 0.45], alpha: 0.9, col: [1, 1, 1], lit: 0.6 });
  bokeh(W, [1, 0.82, 0.6], 10, 0.05);
  // (on a tall phone frame a near bokeh disc sits big and white over the paving in the lower corner, read as a lens smear: hidden there)
  const BOK = W.parts[W.parts.length - 1];
  const PET = new Pool(W, 0.3, 24, 'spark', 0, 2);
  await W.breathe();

  // (a test hook: people in the frame at the camera's place, each with its depth: two for the pair of drivers, the pair of children)
  const countPeople = (cx, cz, tanH) => { const pts = [];
    const add = (x, z, n = 1) => { if (abs(x - cx) < (cz - z) * tanH) pts.push(n); };
    for (const f of [...folk, ...court, ...shoppers, ...onlook]) if (f) add(f.x, -3.6, f.poses && (f.poses[0] === 'rx1' || f.poses[0] === 'fd0' || f.poses[0] === 'fc0') ? (f.poses[0] === 'fd0' ? 2 : f.poses[0] === 'fc0' ? 3 : 2) : 1);
    for (const f of regs) if (f) add(f.x, -2.5, f.poses[0] === 'cq3' ? 2 : 1);
    for (const f of [chaiMan, kidA, kidB, flower, sweeper]) if (f) add(f.x, -1.5);
    for (const c of walkers) if (c.a > 0.5) add(c.x, c.L.z);
    for (const v of nearV) add(v[0], v[1]);
    add(cyc.x, -2.6); if (scoot.st === 1 || scoot.st === 2) add(scoot.x, -1.4);
    return pts.reduce((a, b) => a + b, 0); };
  return { B, countPeople, folk, court, kidA, kidB, chaiMan, cup, CWL, cyc, CYL, lazy, gar, GAL, garSw, flower, hook, mk, MKL, mkPose, TKB, tkBack, tkShadow, DRV, drv, DF, COWL, CF, cow, CWS, cowSh, cowOrder, scoot, SCL, walkers, setQ, sweeper, FCL, WKL, WKF, onlook, benchMan, paperMan, AWN, BOK, roofKites, RFK, gateLangur, roofPts, TKN, tkNear, TKW, wheels, HL, ban, map, mari, cupI, PET, S0, sfx, GTL, HLL, HLG, GPG, slabs, gatePig, gateMonk, kites };
}

async function indiaRun(W) {
  const K = await indiaBuild(W);
  const { folk, kidA, kidB, chaiMan, cup, CWL, cyc, CYL, lazy, gar, GAL, garSw, flower, hook, mk, MKL, mkPose, TKB, tkBack, tkShadow, DRV, drv, DF, COWL, CF, cow, CWS, cowSh, TKN, tkNear, TKW, wheels, HL, ban, map, mari, PET, S0, sfx, GTL, HLL, HLG, GPG, slabs, gatePig, gateMonk, kites } = K;
  const F = (n) => W.F(n);

  // ================================================================ sound
  const beds = {};
  const sounds = () => { if (beds.ok || !audio.ready) return; beds.ok = true;
    audio.sfxLoad(['in_horn', 'in_rev', 'in_stop', 'in_pour', 'in_clack', 'in_moo', 'in_bell', 'in_munch', 'in_sip', 'in_laugh', 'in_monkey', 'in_flap', 'in_paper', 'in_granny', 'in_kids', 'in_temple', 'in_garland']);
    beds.eng = audio.bed('in_engine'); beds.mkt = audio.bed('in_market', { rev: 0.12 }); beds.gdn = audio.bed('in_garden', { rev: 0.15 }); beds.hall = audio.bed('in_hall', { rev: 0.4 }); };
  W.keep({ dispose: () => { if (W.camper) W.camper.reachAt = null; if (W.dog && V.dogHM0 !== undefined) { W.dog.hM = V.dogHM0; V.dogHM0 = undefined; } for (const k of ['eng', 'mkt', 'gdn', 'hall']) if (beds[k]) beds[k].stop(0.8); document.body.classList.remove('capshade'); if (W.S) { W.S.capTop = false; W.S.charBright = 1; W.S.auto = 0; } W.camIn = null; W.dogIn = null; } });

  // ================================================================ the ride: the tuk-tuk is driven by the held key; it stops by itself where the chapter
  // needs it (the chai stall, the cow, the forecourt)
  const H = { chai: { st: 0, t: 0 }, banana: null, climb: null, honk: 0, started: false, board: { st: 0, t: 0, done: false }, rideT0: 0 };
  V.chai = H.chai; V.bd = H.board;
  // the cow holds the tuk-tuk until she has crossed behind it (she walks off across its path, in front of its nose)
  const cowHold = () => cow.st > 0 && (cow.st < 5 || (cow.st === 5 && cow.z > -0.3));
  const stopAt = (S, x, tgt) => (S.px < x ? Math.min(tgt, Math.max(0.25, (x - S.px) * 0.85)) : 0);
  W.drive = (S, Wd, dt, want) => {
    if (!V.ride) return false;
    // (round 14: at the forecourt stop, still holding the way on for a second and a half also climbs out: a player who only ever walks
    // is never left waiting in the cab)
    if (!H.climb && abs(S.px - HALT) < 0.2 && S.vel < 0.1 && want > 0) { V.holdT = (V.holdT || 0) + dt; if (V.holdT > 1.5) { H.climb = { t: 0 }; V.holdT = 0; } } else V.holdT = 0;
    // passed a stop without it (a jump along the road: the chapter menu, a test): that moment is let go
    if (S.px > HALT + 0.5) { V.ride = false; H.chai.st = 9; cow.st = 6; H.climb = { t: 9, dogDone: true, done: true, out: true, parked: true, moved: 1, swap: 1 }; if (S.dog) { S.dog.mode = 'heel'; S.dog.timer = 4; S.dog.spot = S.px; } T.x = HALT - SEATX; T.z = -0.7; V.engOn = false; W.ctlHint = true; TKN.s.mesh.renderOrder = W.dogBack.mesh.renderOrder - 0.2; K.TKW.s.mesh.renderOrder = W.dogBack.mesh.renderOrder - 0.15; W.camIn = null; W.dogIn = null; W.shadows.s.look(0, 0.8); W.shadows.s.look(1, 0.7); return false; }
    if (H.chai.st < 9 && S.px > CHAI + 0.6) { if (H.chai.st >= 2) { cup.a = 0; H.drvClip = null; } H.chai.st = 9; }
    if (cow.st < 2 && S.px > COW + 0.6) cow.st = 6;
    let tgt = want > 0 ? RIDE : 0;
    if (H.chai.st < 9 && S.px > CHAI - 14) tgt = stopAt(S, CHAI, tgt);
    if (cowHold() && S.px > COW - 14) tgt = stopAt(S, COW, tgt);
    if (S.px > HALT - 14) tgt = stopAt(S, HALT, tgt);
    if (H.climb || !H.board.done) tgt = 0;
    S.vel = lerp(S.vel, tgt, ease(dt, tgt > S.vel ? 0.9 : 1.6));
    if (S.vel < 0.04 && tgt <= 0.25 && ((H.chai.st < 9 && abs(S.px - CHAI) < 0.12) || (cowHold() && abs(S.px - COW) < 0.12) || abs(S.px - HALT) < 0.12)) S.vel = 0;
    return true;
  };
  W.bar = (S, nx) => { if (V.board && S.px <= BX2 + 0.01) nx = Math.min(nx, BX2);
    if (V.ride) { if (H.chai.st < 9 && S.px <= CHAI + 0.01) nx = Math.min(nx, CHAI); if (cowHold() && S.px <= COW + 0.01) nx = Math.min(nx, COW); nx = Math.min(nx, HALT); }
    if (!V.ride && mk.st > 0 && mk.st < 7 && S.px <= MKX + 0.3) nx = Math.min(nx, MKX); return nx; };
  // the horn: space while riding (no other prompt in reach) asks the driver for a toot; children wave back
  W.interact({ x: () => S0().px + 40, r: 60, hint: null, once: false, again: 1.4, when: () => V.ride && !H.climb && !(W.acts.cur && W.acts.cur.hint), onAct: (S) => { H.honk = 1.0; sfx('in_horn', { g: 0.7, rate: 0.97 + Math.random() * 0.06 }); } });

  // ================================================================ moments
  // 1. chai: the chai-wallah's high pour; the cup is handed to the camper, who passes it forward to the driver
  const chaiAct = W.interact({ x: () => S0().px, r: 50, hint: 'pass the driver his chai', y: 3.2, when: () => H.chai.st === 3, onAct: () => { H.chai.st = 4; H.chai.t = 0; } });
  // 2. the cow: a banana from the driver's dashboard, held out to her
  const cowAct = W.interact({ x: () => S0().px, r: 50, hint: 'offer the cow a banana', y: 3.2, when: () => cow.st === 3 && H.banana === 2, onAct: () => { cow.st = 4; cow.t = 0; } });
  // 0. the start: climb in (as the climb-out's prompt; holding the way on for a second and a half there also climbs in)
  const inAct = W.interact({ x: () => S0().px, r: 50, hint: 'climb in', y: 3.2, when: (S) => V.board && H.board.st === 0 && S.px >= BX2 - 0.05 && abs(S.vel) < 0.1, onAct: () => { H.board.st = 1; H.board.t = 0; } });
  // 3. the stop at the forecourt: climb out
  const outAct = W.interact({ x: () => S0().px, r: 50, hint: 'climb out', y: 3.2, when: (S) => V.ride && abs(S.px - HALT) < 0.2 && S.vel < 0.1 && !H.climb, onAct: () => { H.climb = { t: 0 }; } });
  // 4. the garland that slipped off its hook
  const garAct = W.interact({ x: () => gar.x, r: 1.5, hint: 'hang the garland back up', y: 2.6, when: () => gar.st === 2, onAct: (S) => { gar.st = 3; gar.t = 0; touch(S, gar.x, { busy: 3.2, reach: 0.4, kneel: 1.1, look: 3 }); } });
  // 5. Grandpa's map, brought back by Moss
  const mapAct = W.interact({ x: () => S0().dog.x, r: 1.6, hint: 'take the map from Moss', y: 2.3, when: () => mk.st === 6, onAct: (S) => { mk.st = 7; mk.t = 0; touch(S, S.dog.x, { busy: 2.2, reach: 0.6, kneel: 1.8, look: 2 }); S.pet = 1.6; } });
  // (the walk-off: a press while they walk away is taken here, so it never stops them for a pat)
  W.interact({ x: () => S0().px, r: 50, hint: null, once: false, again: 0, when: () => !!V.off, onAct: () => {} });
  W.dbgIndia = { V, H, cow, gar, mk, drv, K };   // (test hook)

  // ================================================================ where things are on the tuk-tuk this frame
  const T = { x: START - SEATX, y: 0, z: 0, pitch: 0 };
  const tpt = (u, v) => { const dx = tu(u), dy = tv(v), c = cos(T.pitch), s = sin(T.pitch); return [T.x + dx * c - dy * s, T.y + dx * s + dy * c]; };
  const handW = (S) => { const c = W.camper, h = c && c.hand, k = V.kc || 1; return h ? [S.px + (V.ride || H.climb ? 0.13 * TKS : 0) + h[0] * S.facing * k, (V.ride ? T.y + FLOOR : S.py) + h[1] * k] : [S.px + 0.3, S.py + 1.0]; };

  // ================================================================ Moss: in the tuk-tuk; out of it; bringing the map; the walk in
  W.dogCtl = (S, d, dt) => {
    if (V.ride && !(H.climb && H.climb.t > 0.35)) {
      d.x = T.x + DOGX; d.y = T.y + FLOOR; d.z = T.z + DOGZ; d.facing = 1; d.speed=(window.__nexoraSpeedMul?__nexoraSpeedMul(d.animSpeed = 0):(d.animSpeed = 0)); d.sit = false; d.lie = true; d.sniff = false; d.wag = 0.3 + (S.vel > 1 ? 0.25 : 0); d.pant = S.vel > 2.2;
      return true; }
    if (H.climb && !H.climb.dogDone) {   // out first: a crouch, one hop down to the road toward us, a few steps on
      const c = H.climb, t = c.t, x0 = T.x + DOGX, y0 = T.y + FLOOR, x1 = x0 + 0.5, x2 = HALT + 2.4;
      d.facing = 1; d.lie = false; d.sniff = false; d.wag = 0.9;
      if (t < 0.7) { const u = sstep(0.35, 0.7, t); if (!c.hop && t > 0.35) { c.hop = 1; S.dogJump = true; } d.x = lerp(x0, x1, u); d.y = lerp(y0, 0, u) + 0.32 * sin(PI * u); d.z = lerp(T.z + DOGZ, 0.45, u); d.sit = t < 0.35; d.speed=(window.__nexoraSpeedMul?__nexoraSpeedMul(d.animSpeed = 0):(d.animSpeed = 0)); }
      else { const ad = abs(x2 - d.x); d.z = lerp(d.z, 0.45, ease(dt, 3)); if (ad > 0.05) { d.x += Math.sign(x2 - d.x) * Math.min(ad, 1.7 * dt); d.speed=(window.__nexoraSpeedMul?__nexoraSpeedMul(d.animSpeed = 1.7):(d.animSpeed = 1.7)); d.sit = false; } else { d.speed=(window.__nexoraSpeedMul?__nexoraSpeedMul(d.animSpeed = 0):(d.animSpeed = 0)); d.sit = true; c.dogDone = true;
        // (handed back to the engine at the camper's side: its own wander state is from before the ride, and a stale sniff or zoom spot
        // there sent him sprinting 40 m back down the lane)
        d.mode = 'heel'; d.timer = 4; d.spot = S.px; d.sn = 0; d.leash = false; d.leashT = 0; } d.y = g(d.x); }
      return true; }
    const go = (tx, tz, vmax = 2.6) => { const dx = tx - d.x, ad = abs(dx), sp = ad > 0.08 ? Math.min(vmax, 0.7 + ad * 2.0) : 0; d.speed=(window.__nexoraSpeedMul?__nexoraSpeedMul(lerp(d.speed || 0, sp, ease(dt, 6))):(lerp(d.speed || 0, sp, ease(dt, 6)))); if (sp > 0.05) { d.facing = dx > 0 ? 1 : -1; d.x += Math.sign(dx) * Math.min(ad, d.speed * dt); } d.animSpeed=(window.__nexoraSpeedMul?__nexoraSpeedMul(d.speed):(d.speed)); d.z = lerp(d.z, tz, ease(dt, 3)); d.y = g(d.x); d.sit = d.speed < 0.2; d.sniff = false; d.lie = false; return ad; };
    // the start: at his side up the lane, a little ahead; at the cab he trots to its tail, crouches, and hops in onto the floor (the
    // climb-out's hop, backward), and lies down
    if (V.board) { const b = H.board;
      // (at the camper's heel up the lane, a step behind; he waits there, sitting, while the camper climbs in)
      if (!b.dInit) { b.dInit = 1; if (S.px < BX2) { d.x = S.px - 0.7; d.z = 0.45; } }
      if (b.st <= 1) { go(S.px - 0.7, 0.45, 2.4); d.wag = 0.6; return true; }
      // then he trots up beside the opening, crouches and hops in through it (rising in front of the cab's side, over the sill, down onto
      // the floor behind it), and lies down where he rides
      // (he hops from in front of the middle of the opening, straight up and in over the sill; only once he is over it, inside, does he
      // settle back onto his place at the camper's feet, behind the cab's rear panel)
      const x0 = T.x + DOGX, y0 = T.y + FLOOR, z0 = T.z + DOGZ, xh = T.x + tu(0.435);
      if (!b.dog) { const ad = go(xh, 0.45, 1.8); d.wag = 0.9; if ((ad < 0.1 && (d.speed || 0) < 0.3) || b.t2 > 5) b.dog = { t: 0, x: d.x, z: d.z }; return true; }
      const dg = b.dog; dg.t += dt; const t = dg.t; d.facing = 1; d.sniff = false; d.wag = 0.9; d.speed=(window.__nexoraSpeedMul?__nexoraSpeedMul(d.animSpeed = 0):(d.animSpeed = 0));
      if (t < 0.35) { d.sit = true; d.lie = false; d.y = g(d.x); }
      else if (t < 0.75) { if (!dg.hop) { dg.hop = 1; S.dogJump = true; W.shadows.s.look(1, 0); } const u = sstep(0.35, 0.75, t); d.x = lerp(dg.x, x0, sstep(0.45, 1, u)); d.y = lerp(g(dg.x), y0, u) + 0.34 * sin(PI * u); d.z = lerp(dg.z, z0, u); d.sit = false; d.lie = false;
        // (over the top of the hop, he is in the cab: its near side is drawn over him from here)
        if (u > 0.42 && !dg.under) { dg.under = 1; TKN.s.mesh.renderOrder = V.tknO; TKW.s.mesh.renderOrder = V.tkwO; } }
      else { d.x = x0; d.y = y0; d.z = z0; d.sit = false; d.lie = true; dg.in = true; }
      return true; }
    // the garland, when nobody picked it up: he takes it in his mouth to the flower seller
    if (gar.st === 7) { const ad = go(gar.x - 0.25, -0.6, 2.2); d.wag = 1; if (ad < 0.12) { gar.st = 8; gar.t = 0; } return true; }
    if (gar.st === 8) { const ad = go(flower.x - 0.75, -0.8, 1.6); d.wag = 1; if (ad < 0.12) { d.facing = 1; d.sit = true; gar.st = 9; gar.t = 0; } return true; }
    if ((gar.st === 9 && gar.t < 1.9) || (gar.st === 4 && gar.viaM)) { d.sit = true; d.speed=(window.__nexoraSpeedMul?__nexoraSpeedMul(d.animSpeed = 0):(d.animSpeed = 0)); d.facing = 1; d.wag = 1; return true; }
    // the marigold for his collar: he sits for it in front of her
    if (gar.st === 5 && gar.t < 3.2) { const ad = go(flower.x - 1.0, -0.5, 2.0); d.wag = 1; if (ad < 0.12) { d.facing = 1; d.sit = true; } return true; }
    // the langur and the map: he barks, jumps at the wall, catches the falling map, brings it back and sits with it
    if (mk.st === 3) { const t = mk.t, wx = mk.x - 0.55; const ad = go(wx, -1.3, 3.0); d.alert = true; d.wag = 0.5; if (ad < 0.15) { d.facing = 1; d.sit = false; if (!mk.j1 && t > 0.5) { mk.j1 = 1; S.dogJump = true; S.dogBark = true; } if (!mk.j2 && t > 1.3) { mk.j2 = 1; S.dogJump = true; S.dogBark = true; } } return true; }
    if (mk.st === 4) { const ad = go(mk.fx - 0.42, -1.3, 1.6); d.alert = false; d.wag = 1; if (ad < 0.1) { d.facing = 1; d.speed=(window.__nexoraSpeedMul?__nexoraSpeedMul(d.animSpeed = 0):(d.animSpeed = 0)); d.sit = false; d.sniff = true; } return true; }
    if (mk.st === 5) { const tx = S.px + 0.75 * S.facing; const ad = go(tx, 0.25, 1.8); d.wag = 1; if (ad < 0.12) { d.facing = S.px > d.x ? 1 : -1; d.sit = true; mk.st = 6; mk.t = 0; } return true; }
    if (mk.st === 6 || (mk.st === 7 && mk.t < 1.0)) { d.sit = true; d.speed=(window.__nexoraSpeedMul?__nexoraSpeedMul(d.animSpeed = 0):(d.animSpeed = 0)); d.wag = 1; if (!mk.fc) mk.fc = S.px > d.x ? 1 : -1; d.facing = mk.fc; d.y = g(d.x); return true; }
    // on foot on the forecourt, between the moments: at heel, about 1.35 m ahead and a little nearer us
    if (!V.ride && H.climb && H.climb.dogDone && !V.path && S.px < P0) { go(S.px + 1.35 * S.facing, 0.45, 2.6); d.wag = 0.6; return true; }
    // the walk in through the gate: beside the camper, a step behind, turned with the path
    // (in his own lane: 0.6 m behind, 1 m to the camper's right, so from behind and from the side the two read apart, never one inside the other)
    // (on a tall phone frame he keeps closer, 0.55 m to the side and a step behind, so the narrow frame holds them both)
    // (beside him only while they walk into the picture; walking across it, as round the pool's near end, he drops in behind him along the
    // path instead, so the side step never puts him across the camper's legs; he never slides sideways faster than he walks)
    if (V.path) { const tl = W.gfx && W.gfx.cam.aspect < 1, h0 = pathDir(Math.max(0.2, V.s)), sh = clamp(abs(sin(h0)), 0, 1) ** 2, side = tl ? Math.max(0.35, sh) : Math.max(0.62, sh);
      const s = V.s - (tl ? 0.3 + 1.3 * (1 - sh) : 0.6) - (tl ? 0 : 0.9 * (1 - side)), p = pathAt(Math.max(0, s)), h = pathDir(Math.max(0.2, s)), lat = (tl ? -0.85 : -0.95) * side, ox = sin(h) * lat, oz = cos(h) * lat;
      const nx = p[0], nz = p[1] + oz;
      const sp = Math.max(0, S.vel) * (1 + 0.6 * clamp(s < 0 ? -s : 0, 0, 1));
      const mxs = (Math.max(0.4, sp) + 0.3) * dt, tx = nx + ox, tz = Math.min(0.3, nz);
      const far = Math.hypot(tx - d.x, tz - d.z), kf = far > 4 ? 10 : far > 2 ? 3 : 1;
      d.x += clamp(tx - d.x, -mxs, mxs) * kf; d.z += clamp(tz - d.z, -mxs, mxs) * kf; d.y = 0; d.facing = 1; d.speed=(window.__nexoraSpeedMul?__nexoraSpeedMul(d.animSpeed = sp):(d.animSpeed = sp)); d.sit = sp < 0.15; d.sniff = false; d.lie = false; d.wag = 0.5;
      return true; }
    return false;
  };

  // ================================================================ every frame
  let dustT = 0, smokeT = 0, honkWave = 0, steamT = 0, gpT = 0;
  W.ticks.push((S, dt, T0) => {
    W.S = S; V.S = S; sounds();
    const px = S.px;
    // started further on (a test, the chapter menu): on foot past the stop, or already at the walk in
    if (!H.started) { H.started = true;
      // (the opening on foot: the tuk-tuk at the kerb, its near side drawn behind the walkers, the shadows on)
      // (the tuk-tuk waits in the lane where it will ride, its near side drawn behind the two walking up beside it)
      if (V.board) { V.tknO = TKN.s.mesh.renderOrder; V.tkwO = TKW.s.mesh.renderOrder; T.z = 0; TKN.s.mesh.renderOrder = W.camperS.mesh.renderOrder - 0.2; TKW.s.mesh.renderOrder = W.camperS.mesh.renderOrder - 0.15;
        W.shadows.s.look(0, 0.8); W.shadows.s.look(1, 0.7); if (S.dog && px < BX2) { S.dog.x = px - 0.7; S.dog.z = 0.45; } }
      if (px > HALT + 0.5) { V.board = false; H.board.done = true; H.board.st = 9; V.ride = false; H.chai.st = 9; cow.st = 6; H.climb = { t: 9, dogDone: true, done: true, out: true, parked: true, moved: 1, swap: 1 }; if (S.dog) { S.dog.mode = 'heel'; S.dog.timer = 4; S.dog.spot = S.px; } T.x = HALT - SEATX; T.z = -0.7; V.engOn = false; W.ctlHint = true;
        TKN.s.mesh.renderOrder = W.dogBack.mesh.renderOrder - 0.2; TKW.s.mesh.renderOrder = W.dogBack.mesh.renderOrder - 0.15; W.camIn = null; W.dogIn = null; W.shadows.s.look(0, 0.8); W.shadows.s.look(1, 0.7); }
      if (px > MKX + 2) mk.st = 9;
      if (px > GLD + 2) gar.st = 6; }
    // the story lines at the top of the frame with a soft dark backing (never over the riders, the cow or the stalls)
    S.capTop = true; if (!document.body.classList.contains('capshade')) document.body.classList.add('capshade');
    // the map's line comes on the approach, the whole gate held low in the frame under it, and leaves before the push-in on the arch lifts the
    // gate's crown up under the caption (a line otherwise stays 8 s)
    if (S.storyI >= indiaDef.story.length && S.storyT > 0 && (S.px > P0 - 8.6 || (V.path && V.s > 0.6))) S.storyT = 0;
    // (no control hint over the pair's feet once they walk in)
    if (V.path || (V.camE || 0) > 0.5) { const hn = document.getElementById('hint'); if (hn && hn.style.opacity !== '0') hn.style.opacity = '0'; }
    // ---- the tuk-tuk: where it is, its bounce on the road, its engine shiver at rest, its wheels
    if (V.ride || !H.climb || !H.climb.done) {
      if (V.ride) T.x = px - SEATX;
      const v = V.ride ? S.vel : 0;
      V.ph = (V.ph || 0) + v * dt * 1.7;
      const idle = (V.engOn !== false ? 1 : 0) * (1 - clamp(v / 0.6, 0, 1));
      V.bump = 0.012 * clamp(v / 2, 0, 1) * abs(sin(V.ph * PI)) + 0.004 * idle * sin(T0 * 41) + 0.003 * sin(T0 * 23.3) * (v > 0.2 ? 1 : 0);
      T.pitch = Math.atan(slopeAt(T.x, 1.2)) * 0.85 + 0.004 * idle * sin(T0 * 37 + 1) + 0.006 * sin(V.ph * 1.9) * clamp(v / 2, 0, 1) - clamp((v - (V.lv || 0)) / Math.max(dt, 1e-3), -3, 3) * 0.004;
      V.lv = v; T.y = g(T.x) + V.bump;
      // pulls over to the kerb for the stop
      if (V.ride && px > HALT - 6) T.z = lerp(T.z, -0.7 * sstep(HALT - 6, HALT - 1, px), ease(dt, 4));
    }
    TKB.s.move(tkShadow, T.x + 0.05, g(T.x) + 0.02, T.z);
    TKB.s.move(tkBack, T.x, T.y, T.z - 0.04); TKB.s.rot(tkBack, T.pitch);
    TKN.s.move(tkNear, T.x, T.y, T.z + 0.02); TKN.s.rot(tkNear, T.pitch);
    V.wa = (V.wa || 0) - (V.ride ? S.vel : 0) * dt / 0.2;
    for (const w of wheels) { const p = tpt(w.u, w.v); TKW.s.move(w.i, p[0], p[1], T.z + 0.03); TKW.s.rot(w.i, V.wa * (w.r > 0.23 ? 1 : 1.12)); }
    // exhaust puffs from under the back when it pulls away; dust off the wheels
    if (V.ride && S.vel > 0.2) { dustT -= dt * S.vel; if (dustT < 0) { dustT = 0.9; const r = tpt(0.13, 0.99); W.puff(r[0], r[1] + 0.03, { name: 'dust', n: 2, size: 0.18, grow: 1.8, up: 0.25, vx: -0.5, spread: 0.3, life: 1.1, alpha: 0.32, grav: -0.1, z: T.z + 0.2 }); } }
    smokeT -= dt; const accel = V.ride && S.vel > 0.1 && S.vel < 2.6 && (S.input && S.input.r);
    if (smokeT < 0 && (accel || (V.engOn !== false && (V.ride || (H.climb && !H.climb.parked))))) { smokeT = accel ? 0.18 : 0.7; const r = tpt(0.02, 0.86); W.puff(r[0] - 0.05, r[1], { name: 'smoke', n: 1, size: accel ? 0.14 : 0.08, grow: 2.6, up: 0.18, vx: -0.4 - (V.ride ? S.vel * 0.3 : 0), spread: 0.06, life: 1.3, alpha: accel ? 0.22 : 0.1, grav: -0.05, z: T.z - 0.02 }); }
    // ---- the start: up to the tuk-tuk on foot; Moss hops in first; the camper walks up beside the open side, steps up into the cab (the
    // climb-out's step, backward: up off the road and into the picture, growing from his own size to the cab's 80 %) and sits down
    if (V.board) { const b = H.board;
      // (jumped past it: a test, the chapter menu: they are in their seats, the tuk-tuk on the road)
      if (b.st < 1 && px > BX2 + 1) { b.st = 5; b.done = true; V.board = false; V.ride = true; T.z = 0; TKN.s.mesh.renderOrder = V.tknO; TKW.s.mesh.renderOrder = V.tkwO; S.auto = 0; }
      else {
        if (b.st === 0) { if (px >= BX2 - 0.05 && S.input && S.input.r && abs(S.vel) < 0.1) { V.inT = (V.inT || 0) + dt; if (V.inT > 1.5) { b.st = 1; b.t = 0; V.inT = 0; } } else V.inT = 0; }
        if (b.st >= 1) { b.t += dt; S.busy = Math.max(S.busy, 0.2); S.busyX = S.px; }
        // (round 21, the owner: the driver's hands looked strange: his namaste close-up shows the rig's palms as smooth blobs; while they
        // board he waits as he drives, his hands on the handlebar, his eyes on the road)
        H.drvClip = null;
        // the camper climbs in: a hand on the frame, one foot up onto the floor, and he crouches in under the roof onto the bench (sitting
        // from the start of the climb, so his head is under the roof line before he is inside), shrinking to the cab's 80 %
        // (round 22, the owner: his head still clipped the roof: he crouches first, where he stands, bowing his head and shoulders, and only
        // then steps up and in, low, the bow kept until he is in under the roof; he lifts his head once seated)
        if (b.st === 1) { b.t1 = (b.t1 || 0) + dt; const c = W.camper, u = sstep(0.35, 1.25, b.t1);
          const cx = lerp(BX2, START + 0.13 * TKS, u), cy = lerp(g(BX2), T.y + FLOOR - 0.09 * TKS, u) + 0.1 * sin(PI * u), cz = lerp(0, T.z, u);
          W.camperS.set(0, c.frame, cx, cy, cz, c.hM * (V.kc || 1), { ay: c.ay, flip: false, bright: S.charBright || 1, mode: W.is3D ? 3 : 0 });
          if (c.setWorld) c.setWorld(cx, cy, cz, 1);
          W.camIn = { sit: 1, bench: (BENCH - FLOOR) / TKS, speed: 0, lean: 0.4 * (1 - sstep(0.9, 1.4, b.t1)), doze: b.t1 < 1.25 ? 1 : 0 }; S.facing = 1;
          if (b.t1 > 0.05) W.shadows.s.look(0, 0);
          // (half way in, the cab's near side is drawn over him; Moss, still on the road, stays in front of it)
          if (u > 0.5 && !b.swap) { b.swap = 1; TKN.s.mesh.renderOrder = W.dogFront.mesh.renderOrder - 0.2; TKW.s.mesh.renderOrder = W.dogFront.mesh.renderOrder - 0.15; }
          if (b.t1 >= 1.45) { b.st = 2; b.t2 = 0; S.px = START; S.vel = 0; } }
        // seated; Moss comes up and hops in (W.dogCtl); when he lies at the camper's feet they are off
        else if (b.st === 2) { b.t2 += dt; if (b.dog && b.dog.in && b.dog.t > 1.0) { b.st = 5; b.done = true; V.board = false; V.ride = true; S.busy = 0; H.drvClip = null; W.ctlHint = true; } } } }
    // ---- the riders: the camper on the bench, his place set after the world placed him (the engine knows him only as a walker)
    const c = W.camper, cm = W.is3D ? 3 : 0;
    // (their size in the cab, 80 %, growing to their own as they climb out: the camper while he steps down, Moss through his hop)
    { const cl = H.climb, b = H.board, bd = V.board && b.st < 5; V.kc = cl ? (cl.done ? 1 : lerp(TKS, 1, sstep(1.2, 1.8, cl.t))) : bd ? (b.st >= 1 ? lerp(1, TKS, sstep(0.35, 1.25, b.t1 || 0)) : 1) : (V.ride ? TKS : 1);
      const kd = cl ? (cl.done ? 1 : lerp(TKS, 1, sstep(0.35, 0.9, cl.t))) : bd ? (b.dog ? lerp(1, TKS, sstep(0.35, 0.7, b.dog.t)) : 1) : (V.ride ? TKS : 1);
      if (W.dog) { if (V.dogHM0 === undefined) V.dogHM0 = W.dog.hM; W.dog.hM = V.dogHM0 * kd; } }
    if (V.ride || (H.climb && !H.climb.out) || (V.board && H.board.st >= 2)) {
      const cx = px + 0.13 * TKS, cy = T.y + FLOOR - 0.09 * TKS * (H.climb && H.climb.t > 0.9 ? 0 : 1) + (H.climb ? H.climb.dy || 0 : 0), cz = T.z;
      W.camperS.set(0, c.frame, cx, cy, cz, c.hM * (V.kc || 1), { ay: c.ay, flip: false, bright: S.charBright || 1, mode: cm, rot: T.pitch * 0.8 });
      if (c.setWorld) c.setWorld(cx, cy, cz, 1);
      W.shadows.s.look(0, 0); if (!V.board) W.shadows.s.look(1, 0);
      W.camIn = H.climb && H.climb.t > 0.9 ? { sit: 0, bench: 0, speed: 0 } : { sit: 1, bench: (BENCH - FLOOR) / TKS, speed: 0, ...(H.camIn || null) };
      W.dogIn = V.ride && !(H.climb && H.climb.t > 0.35) ? { toCam: H.dogLook ? 0 : 0.7, wind: clamp(S.vel / 3.2, 0, 1), ...(H.dogIn || null) } : null;
    }
    // ---- the driver: on his seat, his clip chosen by what is happening
    { const sp = tpt(0.585, 0.575); drv.x = sp[0]; drv.y = sp[1] - 0.69 * TKS;
      let clip;try{__nexoraSrc.reg('ammo',function(){return clip;},function(v){clip=/*nexora*/v;},'clip');}catch(e){}clip=S.vel > 0.15 ? 'drive' : V.ride ? 'drive' : 'rest';
      // (round 21, the owner: no wave once it moves: his hands on the handlebar, his eyes on the road)
      if (H.honk > 0) { H.honk -= dt; clip = 'honk'; honkWave = 2.4; }
      if (H.drvClip) clip = H.drvClip;
      drv.clip = clip;
      if (drv.gd) { drv.gd.update({ dt, clip, once: { take: 1, hold: 1 }, fade: (cow.st === 4 && cow.t < 2) || H.banana === 1 || (H.chai.st >= 4 && H.chai.st <= 5 && H.chai.t < 5.6) ? 1.8 : 6 }); drv.gd.setWorld(drv.x, drv.y, T.z - 0.03, 1);
        DRV.set(0, drv.gd.frame, drv.x, drv.y + DF[2] * TKS, T.z - 0.03, (DF[3] - DF[2]) * TKS, { ax: -DF[0] / (DF[1] - DF[0]), ay: 0, mode: 3, bright: 1, alpha: 1, rot: T.pitch * 0.9 });
        drv.hR = [drv.x + drv.gd.hR[0] * TKS, drv.y + drv.gd.hR[1] * TKS]; drv.hL = [drv.x + drv.gd.hL[0] * TKS, drv.y + drv.gd.hL[1] * TKS];
        // (the hand on our side of him: a prop he holds out to the cow goes there, never on the hand his body hides)
        drv.nearL = (drv.gd.hL[2] || 0) > (drv.gd.hR[2] || 0); }
    }
    if (honkWave > 0) { honkWave -= dt; if (honkWave < 1.6 && !H.hk) { H.hk = 1; kidA.set(1); } if (honkWave <= 0) { H.hk = 0; kidA.set(0); } }
    // ---- beds: the engine, the market's murmur, the garden, the hall's air
    // (the engine and the market step back about 5 dB while the cow is at the cab, so her moo, munch and bell stand over them)
    const cowD = cow.st >= 2 && (cow.st < 4 || (cow.st === 4 && cow.t < 5.2)) ? (cow.st === 4 && cow.t > 3.4 ? 0.4 : 0.55) : 1;
    if (beds.eng) beds.eng.set(cowD * (V.engOn === false ? 0 : (V.ride || V.board || (H.climb && !H.climb.parked) ? 0.45 + 0.35 * clamp(S.vel / RIDE, 0, 1) : 0) * (1 - sstep(HALT + 6, HALT + 14, S.camX))));
    // (the market steps back while the garland slips and is hung again)
    // (on the forecourt the market carries on far behind, low: a bed under its moments, so a slip or a langur's snatch does not jump
    // out of near silence; it goes as they reach the gate)
    if (beds.mkt) beds.mkt.set(cowD * Math.max(0.7 * (1 - sstep(HALT - 6, HALT + 10, S.camX)), 0.32 * (1 - sstep(P0 - 3, P0 + 6, S.camX))) * (gar.st >= 1 && gar.st <= 5 ? 0.7 : 1));
    const inHall = V.path ? sstep(1.5, 3.5, V.s) * (1 - sstep(9.5, 12.5, V.s)) : 0;
    if (beds.hall) beds.hall.set(0.6 * inHall);
    if (beds.gdn) beds.gdn.set(0.75 * (V.path ? sstep(7, 14, V.s) : 0.25 * sstep(HALT + 10, P0, S.camX)));
  });
  return { H, T, tpt, handW, chaiAct, cowAct, outAct, garAct, mapAct };
}

async function indiaMoments(W) {
  const M = await indiaRun(W);
  const { H, T, tpt, handW } = M;
  const K = W.dbgIndia.K;
  const { scoot, SCL, walkers, setQ, sweeper, WKL, roofKites, RFK, gateLangur, benchMan, paperMan } = K;
  const { kidA, kidB, chaiMan, cup, CWL, cyc, CYL, lazy, gar, GAL, garSw, flower, hook, mk, MKL, mkPose, TKN, drv, COWL, CF, cow, CWS, cowSh, cowOrder, HL, ban, map, mari, PET, S0, sfx, GTL, HLL, HLG, GPG, slabs, gatePig, gateMonk, kites, folk } = K;
  const F = (n) => W.F(n);
  const lerp2 = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t)];
  let steamT = 0, kiteT = 0;
  W.ticks.push((S, dt, T0) => {
    const px = S.px, hand0 = handW(S), hand = [hand0[0] + 0.07 * S.facing, hand0[1] - 0.04];
    // (a hand-over with the driver: the camper's reaching wrist goes to the driver's hand, so the two hands meet)
    const reachTo = (q) => { const k = V.kc || 1; if (W.camper) W.camper.reachAt = [(q[0] - S.px - 0.13 * TKS) / k, (q[1] - T.y - FLOOR) / k]; S.reachT = Math.max(S.reachT, 0.2); };
    if (W.camper) W.camper.reachAt = null;
    // ================================================================ 1. chai
    const ch = H.chai;
    if (ch.st === 0 && V.ride && px > CHAI - 10) { ch.st = 1; ch.t = 0; chaiMan.set(3); notice(S, CHAI + 1, 2, 1.5); }   // he waves them in
    if (ch.st === 1 && abs(px - CHAI) < 0.15 && S.vel < 0.05) { ch.st = 2; ch.t = 0; chaiMan.set(1); sfx('in_stop', { g: 0.5 }); }
    if (ch.st >= 1 && ch.st < 9) ch.t += dt;
    // (through the chai stop Moss lies in profile, his head low and forward, never raised under the cup)
    if (ch.st >= 1 && ch.st < 9) { H.dogIn = { toCam: 0, lookAt: 1.2 }; H.dogLook = 1; } else if (ch.st === 9 && !ch.dg) { ch.dg = 1; H.dogIn = null; H.dogLook = 0; }
    if (ch.st === 2) {   // the high pour, then the cup held out to the camper, who reaches for it
      if (ch.t > 0.2 && !ch.p) { ch.p = 1; sfx('in_pour', { g: 0.85 }); }
      steamT -= dt; if (ch.t < 2.2 && steamT < 0) { steamT = 0.25; W.puff(chaiMan.x + 0.3, g(chaiMan.x) + 0.95, { name: 'steam', n: 1, size: 0.07, grow: 2.4, up: 0.3, vx: 0.05, spread: 0.06, life: 1.4, alpha: 0.28, grav: 0.1, z: 0.5 }); }
      // (only until the hand-over: set every frame after it, it fought the empty-hand pose and held his dip-swap from ever finishing)
      if (ch.t > 2.2 && ch.cv === undefined && chaiMan.cur !== 0 && chaiMan.cur !== 2) chaiMan.set(2);
      // (the cup painted in his hand (cs2: at u 0.92, v 0.24 of the painting) while he holds it out; as the camper's hand comes to it, his pose
      // changes and the cup is the prop, from that same point into the camper's hand, a hand's width, 0.3 s)
      // (he steps in toward the cab with it held out, till the painted cup is at the camper's reaching hand)
      if (ch.x0 === undefined) ch.x0 = chaiMan.x;
      if (ch.t > 2.2 && ch.cv === undefined) { const want = clamp(hand[0] - 0.48 - 0.02, ch.x0, ch.x0 + 0.6); chaiMan.at(lerp(chaiMan.x, want, ease(dt, 4)), g(ch.x0) - 0.02); }
      const off = [chaiMan.x + 0.48, g(chaiMan.x) + 1.26]; H.cupGap = Math.hypot(hand[0] - off[0], hand[1] - off[1]);
      if (ch.t > 2.3) { S.reachT = Math.max(S.reachT, 0.3); S.lookX = off[0]; S.lookT = Math.max(S.lookT, 0.3); }
      if (ch.t > 3.0 && (H.cupGap < 0.14 || ch.t > 3.8) && chaiMan.cur !== 0) chaiMan.set(0);
      // (the prop appears only on the frame his empty-handed painting is really shown: never two cups)
      if (chaiMan.cur === 0 && chaiMan.vis === 0 && ch.cv === undefined) ch.cv = ch.t;
      const u = ch.cv !== undefined ? sstep(ch.cv, ch.cv + 0.15, ch.t) : 0; cup.x = lerp(off[0], hand[0], u); cup.y = lerp(off[1], hand[1], u); cup.a = ch.cv !== undefined ? 1 : 0; cup.z = 0.5;
      if (ch.cv !== undefined && ch.t > ch.cv + 0.3) { ch.st = 3; ch.t = 0; W.ctlHint = false; } }
    // (back to his stall, a step)
    if (ch.st >= 3 && ch.st < 9 && ch.x0 !== undefined && abs(chaiMan.x - ch.x0) > 0.003) chaiMan.at(lerp(chaiMan.x, ch.x0, ease(dt, 3)), g(ch.x0) - 0.02);
    // (st 3: the cup held up at his chest, well above Moss's head)
    if (ch.st === 3) { reachTo([px + 0.42, T.y + BENCH + 0.5]); cup.x = hand[0]; cup.y = hand[1];
      if (ch.t > 6) { ch.st = 4; ch.t = 0; ch.self = 1; } }   // nobody passes it: the driver turns round for it himself
    if (ch.st === 4) {   // passed forward: the camper reaches, the driver turns and takes it in his right hand
      H.drvClip = 'take'; if (!ch.self) reachTo(drv.hR);
      // (in the camper's hand till the driver's is at it, then in his)
      { const gap = Math.hypot(drv.hR[0] - hand[0], drv.hR[1] - hand[1]); H.cupGap = gap; if (ch.tk === undefined && ch.t > 0.4 && (gap < 0.16 || ch.t > 1.3)) ch.tk = ch.t; }
      const u = ch.tk === undefined ? 0 : sstep(ch.tk, ch.tk + 0.12, ch.t); cup.x = lerp(hand[0], drv.hR[0], u); cup.y = lerp(hand[1], drv.hR[1], u); cup.z = 0.4;
      if (ch.tk !== undefined && ch.t > ch.tk + 0.3) { ch.st = 5; ch.t = 0; H.dogIn = null; H.dogLook = 0; } }
    if (ch.st === 5) {   // a long happy sip, a toast to the camper, the empty cup tossed into the chai-wallah's crate
      H.drvClip = ch.t < 3.0 ? 'sip' : ch.t < 4.8 ? 'toast' : ch.t < 5.6 ? 'back' : null;
      if (ch.t > 0.6 && !ch.sp) { ch.sp = 1; sfx('in_sip', { g: 1.3 }); }
      if (ch.t > 3.1 && !ch.l) { ch.l = 1; chaiMan.set(4); sfx('in_laugh', { g: 1.1 }); }
      if (ch.t < 5.6) { const k = ch.t < 0.8 ? ease(dt, 7) : 1; cup.x = lerp(cup.x, drv.hR[0], k); cup.y = lerp(cup.y, drv.hR[1], k); }
      else { const u = clamp((ch.t - 5.6) / 0.7, 0, 1), a = [drv.hR[0], drv.hR[1]], b = [CHAI - 4.0, g(CHAI - 4.0) + 1.15]; cup.x = lerp(a[0], b[0], u); cup.y = lerp(a[1], b[1], u) + 0.9 * sin(PI * u); cup.z = lerp(0.4, -1.9, u); if (u >= 1 && !ch.k) { ch.k = 1; sfx('in_clack', { g: 1.6 }); cup.a = 0; } }
      if (ch.t > 6.6) { ch.st = 9; H.drvClip = null; chaiMan.set(5); W.ctlHint = true; } }
    if (ch.st >= 2 && ch.st < 9 && cup.a > 0) { steamT -= dt; if (steamT < 0) { steamT = 0.35; W.puff(cup.x, cup.y + 0.1, { name: 'steam', n: 1, size: 0.05, grow: 2.2, up: 0.22, vx: -(S.vel || 0) * 0.3, spread: 0.03, life: 1.1, alpha: 0.22, grav: 0.08, z: (cup.z || 0) + 0.05 }); } }
    HL.s.move(K.cupI, cup.x, cup.y, cup.z !== undefined ? cup.z : 0.4); HL.s.look(K.cupI, cup.a);
    // ================================================================ 2. the holy cow
    if (cow.st === 0 && V.ride && px > COW - 22) { cow.st = 1; cow.t = 0; cow.x = COW + 12; }
    // (no control pill over her legs while she is at the cab; it comes back as she walks off)
    if (cow.st >= 1 && cow.st < 5 && abs(px - COW) < 3) { const hn = document.getElementById('hint'); if (hn && hn.style.opacity !== '0') hn.style.opacity = '0'; }
    if (cow.st >= 1) cow.t += dt;
    let walkV = 0;
    if (cow.st === 1) {   // she ambles down the lane toward them, along the tuk-tuk's near side; it stops, the driver toots, then shrugs and laughs
      const stopX = COW + 2.6; walkV = cow.x > stopX ? Math.min(1.05, (cow.x - stopX) * 0.8 + 0.1) : 0; cow.x -= walkV * dt;
      if (abs(px - COW) < 0.2 && S.vel < 0.05) { cow.w = (cow.w || 0) + dt; if (cow.w > 0.3 && !cow.h1) { cow.h1 = 1; H.honk = 0.9; sfx('in_horn', { g: 0.6 }); } if (cow.w > 1.6) H.drvClip = 'shrug'; }
      if (walkV < 0.02 && cow.x <= stopX + 0.05) { cow.st = 2; cow.t = 0; sfx('in_moo', { g: 0.5 }); H.drvClip = 'laugh'; notice(S, cow.x - 1, 3, 2); } }
    if (cow.st === 2) {   // she looks the camper over and sniffs at Moss; the driver hands back a banana from his dashboard
      if (cow.t > 1.6) H.drvClip = 'hold';
      if (cow.t > 1.2 && !H.banana) H.banana = 1;
      H.dogIn = { lookAt: cow.x - 1.0 - S.dog.x, toCam: 0, alert: cow.t < 2 }; H.dogLook = 1;
      if (cow.t > 3.6) { cow.st = 3; cow.t = 0; H.drvClip = null; } }
    if (H.banana === 1) {   // from his hand to the camper's
      H.bt = (H.bt || 0) + dt; ban.a = 1; if (H.bt > 0.4) reachTo(drv.hR);
      // (in his hand until the camper's reaching hand is at it, then in the camper's: a hand's width at most, 0.12 s)
      const gap = Math.hypot(drv.hR[0] - hand[0], drv.hR[1] - hand[1]); H.banGap = gap; if (H.bx === undefined && H.bt > 0.6 && (gap < 0.16 || H.bt > 1.9)) H.bx = H.bt;
      const u = H.bx === undefined ? 0 : sstep(H.bx, H.bx + 0.12, H.bt); ban.x = lerp(drv.hR[0], hand[0], u); ban.y = lerp(drv.hR[1], hand[1], u);
      if (H.bt > 0.6) S.reachT = Math.max(S.reachT, 0.2);
      if (H.bx !== undefined && H.bt > H.bx + 0.15) H.banana = 2; }
    if (H.banana === 2 && cow.st <= 3) { ban.x = hand[0]; ban.y = hand[1]; }
    if (cow.st === 3) { cow.clip = cow.t % 6 < 3 ? 'look' : 'sniff'; if (cow.t > 7) { cow.st = 4; cow.t = 0; } }   // (nobody offers it: she reaches for it herself)
    if (cow.st === 4) {   // held out at her: she reaches round, takes it, chews, tosses her head (the bell), and moos her thanks
      // (the camper holds it out of the cab's open side himself, and she steps back along the cab till her muzzle is at his hand and takes
      // it from his fingers: it is in a hand we see the whole time, never on the driver's hand his body hides)
      cow.clip = cow.t < 0.9 ? 'look' : cow.t < 2.9 ? 'eat' : cow.t < 3.9 ? 'chew' : 'nod';
      H.drvClip = cow.t < 4.8 ? null : H.drvClip;
      const mo = cow.gd && cow.gd.mouth, mouth = mo ? [cow.x + mo[0], mo[1] + g(cow.x)] : [cow.x - 1.1, 1.0];   // (her rig may arrive mid-moment)
      if (!cow.bit) { reachTo([px + 0.36, Math.max(T.y + FLOOR + 0.35, mouth[1] - 0.02)]); ban.x = hand[0]; ban.y = hand[1]; H.banGap = Math.hypot(mouth[0] - hand[0], mouth[1] - hand[1]);
        if (cow.t > 0.5) { if (cow.x0 === undefined) cow.x0 = cow.x;
          const want = clamp(cow.x + (hand[0] + 0.05 - mouth[0]), cow.x0 - 1.6, cow.x0), step = clamp(want - cow.x, -0.7 * dt, 0.7 * dt);
          walkV = abs(step) / Math.max(dt, 1e-3); cow.x += step;
          if ((Math.hypot(mouth[0] - hand[0], mouth[1] - hand[1]) < 0.09 && cow.t > 0.9) || cow.t > 4.0) cow.bit = cow.t; } }
      // (the last hand's width into her mouth as her lips close on it, then out of sight as her jaw closes)
      else { if (cow.t < cow.bit + 0.4) reachTo([px + 0.36, Math.max(T.y + FLOOR + 0.35, mouth[1] - 0.02)]); const u = sstep(cow.bit, cow.bit + 0.12, cow.t); ban.x = lerp(hand[0], mouth[0], u); ban.y = lerp(hand[1], mouth[1] - 0.03, u); if (cow.t > cow.bit + 0.3) ban.a = 0; }
      if (cow.bit && cow.t > cow.bit + 0.3 && !cow.mu) { cow.mu = 1; sfx('in_munch', { g: 2.0 }); }
      if (cow.t > 3.4 && !cow.dk) { cow.dk = 1; if (audio.musicDuck) audio.musicDuck(0.25, 2.6); }
      if (cow.t > 3.9 && !cow.be) { cow.be = 1; sfx('in_bell', { g: 2.2 }); }
      if (cow.t > 4.8 && !cow.mo) { cow.mo = 1; sfx('in_moo', { g: 1.0, rate: 1.05 }); H.drvClip = 'laugh'; for (const f of folk.slice(4, 7)) f.set(0); }
      if (cow.t > 5.8) { cow.st = 5; cow.t = 0; H.drvClip = null; H.dogIn = null; H.dogLook = 0; W.ctlHint = true; } }
    if (cow.st === 5) {   // she turns away from us (a slow turn on the spot, stepping), and ambles off across the lane to its far side, then along it
      const tt = smoother(0, 1.4, cow.t); cow.turn = lerp(PI + 0.22, 0.75, tt);
      if (cow.t < 1.4) { walkV = 0.35; cow.x += 0.12 * dt; }
      else { walkV = cow.z > -2.2 ? 1.0 : 0.85; const dz = cow.z > -2.2 ? 1 : 0; if (!dz && cow.turn > 0.06) cow.tz = lerp(cow.tz || 0.75, 0.05, ease(dt, 1.5)); const ang = dz ? 0.75 : cow.tz || 0.05;
        cow.turn = ang; cow.x += cos(ang) * walkV * dt; cow.z = Math.max(-2.2, cow.z - sin(ang) * walkV * dt); }
      if (cow.z < -0.3) cowOrder('back');
      if ((cow.x > S.camX + 16 && cow.t > 4) || cow.x > COW + 24 || cow.t > 16) { if (abs(cow.x - S.camX) > 12) { cow.st = 6; cowOrder('front'); } else cow.fade = (cow.fade || 1) - dt / 1.2; }
      if (cow.fade !== undefined && cow.fade <= 0) { cow.st = 6; cowOrder('front'); } }
    { const L = ban.L, behind = false;
      // (in the cab, whatever the camper or the driver holds is behind Moss, who lies nearest us on the floor; at her lips it is hers)
      const under = W.dogFront.mesh.renderOrder - 0.01;
      L.s.mesh.renderOrder = V.ride && !cow.bit ? under : ban.o0; if (HL.o0 === undefined) HL.o0 = HL.s.mesh.renderOrder; HL.s.mesh.renderOrder = V.ride ? under : HL.o0;
      L.s.move(ban.i, ban.x || 0, ban.y || -99, cow.bit ? cow.z + 0.05 : 0.45); L.s.look(ban.i, ban.a || 0); L.s.rot(ban.i, -0.6); }
    // her picture: the walk is stepped with the ground she covers (hooves planted), the rest of her clips play on their own
    if (cow.gd && cow.st > 0 && cow.st < 6) {
      if (walkV > 0.01) { cow.ph += (cow.st === 5 ? Math.max(walkV, 0.35) : walkV) * dt / 1.5; cow.gd.update({ dt, clip: 'walk', time: cow.ph, turn: cow.turn }); }
      else cow.gd.update({ dt, clip: cow.st >= 2 ? cow.clip || 'idle' : 'idle', turn: cow.turn, fade: 5, hold: cow.clip === 'eat' });
      cow.gd.mouth = cow.gd.mouth || [0, 1];
      { const b = cow.gd.bone.head; if (b) { cow.gd.v.set(0.17, 0.33, 0); b.localToWorld(cow.gd.v); cow.gd.mouth[0] = cow.gd.v.x; cow.gd.mouth[1] = cow.gd.v.y; } }
      const cy = g(cow.x); cow.gd.setWorld(cow.x, cy, cow.z, -1);
      const ca = cow.fade !== undefined ? clamp(cow.fade, 0, 1) : 1;
      COWL.set(0, cow.gd.frame, cow.x, cy + CF[2], cow.z, CF[3] - CF[2], { ax: -CF[0] / (CF[1] - CF[0]), ay: 0, mode: 3, bright: 1, alpha: ca });
      CWS.s.move(cowSh, cow.x - 0.05, cy + 0.02, cow.z - 0.02); CWS.s.look(cowSh, 0.48 * ca);
    } else if (cow.st === 6 || cow.st === 0) { COWL.set(0, { u0: 0, v0: 0, u1: 1, v1: 1, aspect: 1 }, cow.x, -99, cow.z, 0.1, { alpha: 0 }); CWS.s.look(cowSh, 0); }
    // ================================================================ 3. the stop: climbing out, the tuk-tuk parked, the driver's goodbye
    const cl = H.climb;
    V.climbing = !!(cl && !cl.done);
    // (busy at the cab: the engine keeps Moss to one side of S.busyX, which must be here, not wherever the last roadside touch was: a stale
    // busyX sent him sprinting 40 m back down the lane)
    if (cl && !cl.done) { cl.t += dt; S.busy = Math.max(S.busy, 0.2); S.busyX = S.px;
      if (!cl.snd) { cl.snd = 1; sfx('in_stop', { g: 0.9 }); }
      // the camper gets up (0.9 s), steps down off the floor toward us onto the road (0.5 s)
      if (cl.t > 1.2) { const u = sstep(1.2, 1.75, cl.t); cl.dy = -FLOOR * u + 0.12 * sin(PI * u); T.zc = lerp(T.z, 0, u); }
      if (cl.t > 0.35 && !cl.hopO) { cl.hopO = 1; TKN.s.mesh.renderOrder = W.dogFront.mesh.renderOrder - 0.2; K.TKW.s.mesh.renderOrder = W.dogFront.mesh.renderOrder - 0.15; }   // (still after the seated camper)
      if (cl.t > 1.5 && !cl.swap) { cl.swap = 1; TKN.s.mesh.renderOrder = W.dogBack.mesh.renderOrder - 0.2; K.TKW.s.mesh.renderOrder = W.dogBack.mesh.renderOrder - 0.15; }
      if (cl.t > 1.8 && !cl.out) { cl.out = true; V.ride = false; S.vel = 0; W.camIn = null; W.dogIn = null; W.shadows.s.look(0, 0.8); W.shadows.s.look(1, 0.7); W.ctlHint = true; }
      // (round 23, the owner: the driver's hands looked strange in his namaste and wave (the rig's palms are smooth mittens): his goodbye is
      // now a turn of his head and a smile to them, his hands on the handlebar, then eyes back on the road)
      if (cl.t > 2.2) { H.drvClip = cl.t < 4.4 ? 'back' : cl.t < 6.6 ? 'drive' : null; }
      if (cl.t > 7) { cl.done = true; cl.parked = true; H.drvClip = null; V.engOn = false; } }
    if (cl && cl.t <= 1.8 && cl.t > 1.2 && !cl.out) {
      const c = W.camper, cx = S.px + 0.13 * TKS + 0.35 * sstep(1.2, 1.75, cl.t), cy = T.y + FLOOR + cl.dy, cz = T.zc;
      W.camperS.set(0, c.frame, cx, cy, cz, c.hM * (V.kc || 1), { ay: c.ay, flip: false, bright: S.charBright || 1, mode: W.is3D ? 3 : 0 }); }
    if (cl && cl.out && !cl.moved) { cl.moved = 1; S.px += 0.35; }
    // ================================================================ 4. the garland
    if (gar.st === 0 && px > GLD + 5) gar.st = 6;   // (jumped past it)
    if (mk.st === 0 && px > MKX + 3) mk.st = 9;
    if (gar.st === 0 && !V.ride && px > GLD - 6.5) { gar.st = 1; gar.t = 0; gar.vy = 0; gar.vx = 0.3; sfx('in_garland', { g: 0.6, at: 0.55 }); }
    if (((gar.st >= 1 && gar.st <= 5) || gar.st >= 7) && px > GLD + 14) { gar.st = 6; if (gar.fx0 !== undefined) flower.at(gar.fx0, -0.02); GAL.s.look(gar.coil, 0); GAL.s.look(gar.mari, 0); GAL.s.look(gar.hang, 1); GAL.s.move(gar.hang, gar.hx || hook.x, hook.y, -1.3); GAL.s.rot(gar.hang, 0); }
    if (gar.st >= 1) gar.t += dt;
    if (gar.st === 1) {   // it slips off its hook and drops onto the paving; she gasps
      gar.vy -= 9.8 * dt; gar.y += gar.vy * dt; gar.x += gar.vx * dt; GAL.s.rot(gar.hang, -gar.vx * gar.t * 0.8);
      if (gar.t > 0.1 && flower.cur !== 3) flower.set(3);
      if (gar.y - 1.05 <= 0.02) { gar.st = 2; gar.t = 0; gar.y = 0.02; GAL.s.look(gar.hang, 0); GAL.s.move(gar.coil, gar.x, -0.02, -1.3); GAL.s.look(gar.coil, 1); notice(S, gar.x, 2, 1); }
      else GAL.s.move(gar.hang, gar.x, gar.y, -1.3); }
    if (gar.st === 2 && (gar.t > 7 || (px > gar.x + 4 && gar.t > 1.5))) { gar.st = 7; gar.t = 0; }   // nobody picks it up: Moss brings it to her
    if (gar.st === 3) {   // picked up (the coil becomes the strand in the hand), lifted up to the hook, hung; it swings
      if (gar.t > 0.7 && !gar.up) { gar.up = 1; GAL.s.look(gar.coil, 0); GAL.s.look(gar.hang, 1); }
      if (gar.t > 1.1) H.walkIn = { reachUp: gar.t < 2.6 ? 1 : 0 };
      const u = sstep(1.3, 2.3, gar.t), p = lerp2([hand[0], hand[1] + 0.55], [hook.x, hook.y], u);
      if (gar.up) { GAL.s.move(gar.hang, p[0], p[1], lerp(0.3, -1.3, u)); GAL.s.rot(gar.hang, 0); }
      if (gar.t > 2.4) { gar.st = 4; gar.t = 0; garSw.kick(1.4); H.walkIn = null; sfx('in_granny', { g: 0.7 }); flower.set(2); } }
    if (gar.st === 4 && gar.t > (gar.viaM ? 1.3 : 1.2)) { gar.st = 5; gar.t = 0; }
    if (gar.st === 9) { if (gar.t > 0.3 && gar.t < 0.95 && flower.cur !== 0) flower.set(0); if (gar.t >= 0.95 && flower.cur !== 1) flower.set(1); if (gar.t > 0.42 && !gar.hop) { gar.hop = 1; S.dogJump = true; }   // she takes it from Moss and hangs it herself
      // (from his jaws into her hands, lifted as she straightens: the coil rises from his mouth to her hands, and there it becomes the hanging
      // strand she lifts to the hook)
      const m = W.dog && W.dog.mouth, mx0 = m ? S.dog.x + m[0] * S.dog.facing : S.dog.x, my0 = m ? S.dog.y + m[1] - 0.08 : 0.4;
      // (he hops up to her with it and she takes it in her hands at her chest (the hands-together painting: 0.08 m left of her foot, 1.18 m
      // up); only then does she raise it)
      const chest = [flower.x - 0.08, 1.06];
      if (gar.t > 0.5 && (gar.t < 0.95 || flower.vis !== 1)) { const u0 = sstep(0.5, 0.8, gar.t); GAL.s.look(gar.coil, 1); GAL.s.look(gar.hang, 0); GAL.s.move(gar.coil, lerp(mx0, chest[0], u0), lerp(my0, chest[1], u0), -1.25); }
      // (then she carries it in her raised hands to its hook, a few short steps along the stand, and hangs it there)
      if (gar.fx0 === undefined) gar.fx0 = flower.x;
      if (gar.t >= 0.95 && flower.vis === 1) { gar.hx = hook.x + 0.68;
        GAL.s.look(gar.coil, 0); GAL.s.look(gar.hang, 1); GAL.s.move(gar.hang, lerp(flower.x + 0.34, gar.hx, sstep(1.3, 1.6, gar.t)), lerp(2.05, hook.y, sstep(1.3, 1.6, gar.t)), -1.3); GAL.s.rot(gar.hang, 0); }
      if (gar.t > 1.8) { gar.st = 4; gar.t = 0; gar.viaM = 1; garSw.kick(1.2); sfx('in_granny', { g: 0.7 }); flower.set(2); } }
    if (gar.st === 7 || gar.st === 8 || (gar.st === 9 && gar.t < 0.5)) {   // in Moss's mouth
      const m = W.dog && W.dog.mouth; if (m) { GAL.s.look(gar.coil, 1); GAL.s.move(gar.coil, S.dog.x + m[0] * S.dog.facing, S.dog.y + m[1] - 0.08, S.dog.z + 0.05); } }
    if (gar.st === 5) {   // she tucks a single marigold into Moss's collar
      // (while she holds it out, it is the flower painted in her hand; as she gives it, her pose changes and the flower is a sprite from her hand)
      if (gar.t < 1.6) { GAL.s.look(gar.mari, 0); }
      else if (gar.t < 2.4) { const n = neck(S); const u = sstep(1.66, 2.3, gar.t); GAL.s.move(gar.mari, lerp(flower.x - 0.61, n[0], u), lerp(1.24, n[1], u), -1.2); GAL.s.look(gar.mari, gar.t > 1.66 ? 1 : 0); if (flower.cur !== 0) flower.set(0); }
      else { GAL.s.look(gar.mari, 0); mari.on = true; gar.st = 6; S.dogShake = true; } }
    // (his collar flower: at his neck seen from the side; turned away from us his neck is behind his head, so it goes out of sight)
    if (mari.on) { const n = neck(S), ak = (W.dog && W.dog.awayK) || 0; HL.s.move(mari.i, n[0], n[1], S.dog.z + 0.08); HL.s.look(mari.i, clamp(1 - ak * 2.5, 0, 1)); }
    // ================================================================ 5. Grandpa's map and the langur
    // (walked on far past it, as after a jump along the walk: the moment is let go and Moss comes on)
    if (mk.st >= 1 && mk.st < 8 && px > MKX + 8) { mk.st = 9; map.a = 0; MKL.s.look(mk.map, 0); mkPose('mk7', true); mk.x = MKX + 1.4; mk.y = 0.93; MKL.s.move(mk.i, mk.x, mk.y - (MKT[mk.n] || 0) * MKH[mk.n], -2.1); }
    if (mk.st >= 1) mk.t += dt;
    if (mk.st === 0 && !V.ride && px > MKX - 1.4) { mk.st = 1; mk.t = 0; touch(S, MKX + 0.4, { busy: 2.6, reach: 2.6, look: 2.6, alert: 0 }); }
    if (mk.st === 1) {   // the map out, open in both hands
      map.a = Math.min(1, mk.t * 3); map.x = hand[0] + 0.05; map.y = hand[1] + 0.05; S.reachT = Math.max(S.reachT, 0.2); S.lookX = hand[0]; S.lookT = 0.3;
      if (mk.t > 2.4) { mk.st = 2; mk.t = 0; sfx('in_monkey', { g: 0.6 }); } }
    if (mk.st === 2) {   // the langur leaps down, snatches it, and is back up on the wall with it
      const a = [MKX + 1.6, 0.93], b = [map.x + 0.15, map.y - 0.35];
      if (mk.t < 0.55) { const u = sm(mk.t / 0.55); mk.x = lerp(a[0], b[0], u); mk.y = lerp(a[1], b[1], u) + 0.55 * sin(PI * u); mkPose('mk2', true); MKL.s.rot(mk.i, 0.3 * (1 - u)); }
      else if (mk.t < 1.25) { const u = sm((mk.t - 0.55) / 0.7); mk.x = lerp(b[0], a[0] - 0.2, u); mk.y = lerp(b[1], a[1], u) + 0.6 * sin(PI * u); mkPose('mk3', false); MKL.s.rot(mk.i, 0); if (!mk.sn) { mk.sn = 1; sfx('in_paper', { g: 0.95 }); S.dogAlert = 2; S.lookX = mk.x; S.lookT = 2; } map.x = mk.x + 0.35; map.y = mk.y + 0.4; }
      else { mk.st = 3; mk.t = 0; mkPose('mk1', true); mk.x = a[0] - 0.2; mk.y = a[1]; map.a = 0; MKL.s.look(mk.map, 0); }
      if (mk.t < 0.55) { map.x = hand[0] + 0.05; map.y = hand[1] + 0.05; } }
    if (mk.st === 3) { S.lookX = mk.x; S.lookT = Math.max(S.lookT, 0.3);   // he studies Grandpa's map (upside down); Moss barks and jumps at the wall; the langur startles and lets it fall
      if (mk.t > 1.9 && mk.n !== 'mk4') { mkPose('mk4', true); sfx('in_monkey', { g: 0.35, rate: 1.1 }); mk.fx = mk.x + 0.2; mk.mx = mk.x - 0.1; mk.my = mk.y + 0.4; mk.mv = 0; mk.mr = 0; map.a = 1; }
      if (mk.n === 'mk4') { mk.mv -= 3.2 * dt; mk.my += mk.mv * dt; mk.mx = lerp(mk.mx, mk.fx, ease(dt, 2)); mk.mr += dt * 2.4; map.x = mk.mx + 0.12 * sin(mk.t * 7); map.y = Math.max(0.08, mk.my); if (map.y <= 0.08) { mk.st = 4; mk.t = 0; } } }
    // (on the paving in front of him: he steps to it, his head goes down, and it comes up from the ground in his jaws)
    if (mk.st === 4) { const m = W.dog && W.dog.mouth; if (mk.t > 1) mkPose('mk6', true);
      if (mk.pk === undefined && abs(S.dog.x - (mk.fx - 0.42)) < 0.1) mk.pk = mk.t;
      const u = mk.pk === undefined || !m ? 0 : sstep(mk.pk + 0.45, mk.pk + 0.7, mk.t);
      map.x = lerp(mk.fx, m ? S.dog.x + (m[0] + 0.02) * S.dog.facing : mk.fx, u); map.y = lerp(0.06, m ? S.dog.y + m[1] - 0.02 : 0.06, u); mk.lu = u;
      if (u >= 1) { mk.st = 5; mk.t = 0; } }
    if (mk.st >= 5 && mk.st <= 7) { const m = W.dog && W.dog.mouth;
      // (held folded in his jaws, at his mouth. A sitting dog keeps his turn pending when his facing flips, so the rig still shows
      // the old side: the mouth's side follows the rig's turn, not the wanted facing)
      if (mk.st < 7 || mk.t < 0.9) { if (m) { const R3 = W.dog, mz = R3.turnPend ? -1 : R3.turnU < 1 ? -Math.cos(PI * sstep(0, 1, R3.turnU)) : 1; map.x = S.dog.x + (m[0] + 0.02) * S.dog.facing * mz; map.y = S.dog.y + m[1] - 0.02; } }
      else { const u = sstep(0.9, 1.2, mk.t), m = W.dog && W.dog.mouth, mx = m ? S.dog.x + (m[0] + 0.02) * S.dog.facing : hand[0], my = m ? S.dog.y + m[1] - 0.02 : hand[1]; map.x = lerp(mx, hand[0], u); map.y = lerp(my, hand[1], u); } }
    if (mk.st === 6 && mk.t > 4.5) { mk.st = 7; mk.t = 0; touch(S, S.dog.x, { busy: 2.2, reach: 0.6, kneel: 1.8, look: 2 }); S.pet = 1.6; }   // nobody takes it: he drops it at the camper's feet, picked up
    if (mk.st === 7) { if (mk.t > 1.6) { map.a = Math.max(0, 1 - (mk.t - 1.6) / 0.35); map.x = lerp(map.x, S.px - 0.1 * S.facing, ease(dt, 6)); map.y = lerp(map.y, S.py + 0.95, ease(dt, 6)); }   // folded away into a pocket
      if (mk.t > 2.2) { mk.st = 8; mk.t = 0; mkPose('mk7', true); mk.y = 0.93; } }
    if (mk.st >= 2 && mk.st < 9) { MKL.s.move(mk.i, mk.x, mk.y - (MKT[mk.n] || 0) * MKH[mk.n], -2.1); }
    // (in his jaws it is drawn at the depth of his muzzle (the rig's carry depth), not the parapet's: at another depth the phone's near,
    // steep camera showed it low and in front of his chin)
    { const mh = (mk.st >= 4 && mk.st < 7) || (mk.st === 7 && mk.t < 0.9) ? 0.18 : mk.st === 7 ? 0.18 : mk.st === 3 && mk.n === 'mk4' ? 0.18 : 0.46; if (mh !== map.h) { map.h = mh; HL.s.size(map.i, mh * F('pr6').aspect, mh); } }   // (folded small in Moss's mouth)
    HL.s.move(map.i, map.x || 0, map.y || -99, (mk.st >= 4 && mk.st < 7) || (mk.st === 7 && mk.t < 1.2) || (mk.st === 3 && mk.n === 'mk4') ? (mk.st >= 5 ? S.dog.z : -1.3) + 0.13 : 0.5); HL.s.look(map.i, map.a || 0); HL.s.rot(map.i, mk.st === 3 ? sin(mk.mr || 0) * 0.6 : mk.st === 4 ? 1.45 * S.dog.facing * (mk.lu || 0) + 0.1 * (1 - (mk.lu || 0)) : mk.st >= 5 && mk.st < 7 ? 1.45 * S.dog.facing : 0);
    // ================================================================ background life
    // the milkman's bicycle: his pedal phase stepped with the ground he covers, round the loop of the lane
    // (round 14: one way only, to the right at a steady pace; round again out of sight; never on into the forecourt)
    { const cz = W.F('cz0') ? 'cz' : 'cy', hw = (W.gfx.cam.position.z + 2.6) * Math.tan(W.gfx.cam.fov * PI / 360) * W.gfx.cam.aspect + 2.5;
      { let gap = 99, lead = null; for (const o of walkers) { if (o.L !== WKL || o.dir < 0 || o.school !== undefined || o.hid) continue; const d = o.x - cyc.x; if (d > -0.3 && d < gap) { gap = d; lead = o; } }
        const room = 2.0, tv = lead && gap < room + 4 ? Math.max(0, Math.min(cyc.v, lead.vc + (gap - room) * 0.6)) : cyc.v;
        cyc.vc = lerp(cyc.vc === undefined ? cyc.v : cyc.vc, tv, ease(dt, 5)); }
      cyc.x += cyc.vc * dt; let cw = false; if (cyc.x > S.camX + hw) { cyc.x = S.camX - hw - R0() * 4; cw = true; } else if (cyc.x < S.camX - hw - 6) { cyc.x = S.camX - hw - R0() * 2; cw = true; }
      // (round again out of sight in a clear gap of the rightward line, never in among its walkers)
      if (cw) { for (let tries = 0; tries < 8; tries++) { let clash = false; for (const o of walkers) if (o.L === WKL && o.dir > 0 && o.school === undefined && abs(o.x - cyc.x) < 2.6) clash = true; if (!clash) break; cyc.x -= 2.8; } cyc.vc = cyc.v; }
      const vis = cyc.x < HALT - 8 ? 1 : 0; if (vis !== cyc.vis) { cyc.vis = vis; CYL.s.look(cyc.i, vis); CYL.s.look(cyc.sh, 0.4 * vis); }
      cyc.ph += abs(cyc.vc) * dt / 2.1; const fi = Math.floor(frac(cyc.ph) * 4); if (fi !== cyc.fi) { cyc.fi = fi; CYL.s.frame(cyc.i, F(cz + fi), false); CYL.s.size(cyc.i, cyc.h * F(cz + fi).aspect, cyc.h); }
      CYL.s.move(cyc.i, cyc.x, g(cyc.x) - 0.01); CYL.s.move(cyc.sh, cyc.x, g(cyc.x) + 0.02); }
    // the sweeper sweeps (an eight-frame cycle, about one stroke a second, his feet planted on the paving)
    if (sweeper && sweeper.i !== undefined && abs(sweeper.x - S.camX) < 20) { sweeper.ph += dt * 0.95; const fi = Math.floor(frac(sweeper.ph) * 8); if (fi !== sweeper.fi) { sweeper.fi = fi; const n = 'sw' + fi, f = F(n); if (f) { K.FCL.s.set(sweeper.i, f, sweeper.x, -0.02, K.FCL.z, sweeper.h, { ax: (W.man.meta[n] || { foot: 0.5 }).foot, ay: 0, root: 0.02 }); } } }
    // the old man's tea steams in his hands
    // the newspaper man: reads, turns a page now and then, looks up at the tuk-tuk when it pulls in at the stall, sips his chai
    if (paperMan && paperMan.poses && paperMan.poses[0] === 'pm0' && abs(paperMan.x - S.camX) < 16) { const P = paperMan; P.lt = (P.lt || 0) + dt;
      const near = V.ride && abs(px - CHAI) < 3 && S.vel < 0.3, seq = [[0, 3.8], [1, 0.7], [0, 2.6], [3, 2.2], [0, 3.2], [1, 0.7]];
      if (near && !P.saw) { P.saw = 1; P.set(2); P.lt = 0; P.k = -1; }
      else if (P.k === -1) { if (P.lt > 2.6) { P.k = 0; P.lt = 0; P.set(0); } }
      else { P.k = P.k || 0; if (P.lt > seq[P.k][1]) { P.k = (P.k + 1) % seq.length; P.lt = 0; P.set(seq[P.k][0]); } } }
    if (benchMan && abs(benchMan.x - S.camX) < 12) { K.bmT = (K.bmT || 0) - dt; if (K.bmT < 0) { K.bmT = 0.7; W.puff(benchMan.x + 0.1, g(benchMan.x) + 0.92, { name: 'steam', n: 1, size: 0.05, grow: 2.2, up: 0.2, vx: 0.03, spread: 0.03, life: 1.2, alpha: 0.2, grav: 0.08, z: -2.2 }); } }
    // the walkers: on along the lane, round again out of sight (never on into the forecourt)
    const cam = W.gfx.cam, tanH = Math.tan(cam.fov * PI / 360) * cam.aspect;
    // (round 14, the owner's notes: smooth walkers. Each glides at an eased, steady pace with its cycle stepped to the ground it covers;
    // in its own lane a walker never walks into the one ahead of it going its way (it slows behind, a pace apart); walkers going each way
    // keep their own depth, so they pass in front of or behind each other, never through; they come round again only out of sight, and
    // then as somebody nobody else in the lanes is)
    const used = new Set(); for (const c of walkers) if (c.school === undefined && !c.hid) used.add(c.q);
    const gateClear = !V.ride && px > P0 - 16 && px < P0 + 14, GCX = XT - 0.5, GCW = 3.8;
    for (const c of walkers) {
      const L = c.L;
      if (c.school !== undefined) {
        if (!c.go && !V.ride && px > MKX + 0.5 && (gar.st === 0 || gar.st === 6) && (mk.st === 0 || mk.st >= 8)) { c.go = 1; c.x = Math.min(160, S.camX - (cam.position.z - c.L.z) * tanH - 1.2) - c.school * 0.9; c.v = c.v0 * 1.35; c.vc = c.v; }
        const stopX = 179.6 - c.school * 0.8;
        // (the line slows to a stop by the tour group, each child a pace behind the one ahead)
        // (round 22: as the pair come up to the arch, the line turns round and walks off to the left, out of the camera's way)
        if (gateClear && c.go && c.dir > 0) { c.vc = lerp(c.vc || 0, 0, ease(dt, 6)); c.tT = (c.tT || 0) + dt; if (c.tT > 0.35 + c.school * 0.25 && c.vc < 0.05) { c.dir = -1; c.vc = 0; } }
        else if (c.dir < 0) { c.vc = lerp(c.vc || 0, c.v0 * 1.1, ease(dt, 3)); c.x -= c.vc * dt; }
        else { const tv = c.go ? c.v * clamp((stopX - c.x) / 1.2, 0, 1) : 0; c.vc = lerp(c.vc || 0, tv, ease(dt, 3)); c.x = Math.min(c.x + c.vc * dt, c.go ? stopX : c.x); } }
      else {
        // the one ahead going the same way in the same lane: keep a pace and a half behind it, easing down to its speed
        let gap = 99, lead = null; for (const o of walkers) { if (o === c || o.L !== L || o.dir !== c.dir || o.school !== undefined) continue; const d = (o.x - c.x) * c.dir; if (d > 0 && d < gap) { gap = d; lead = o; } }
        // (the milkman's bicycle rides in the near lane's rightward line: walkers there keep behind it too)
        if (L === WKL && c.dir > 0 && cyc.vis) { const d = cyc.x - c.x; if (d > 0 && d < gap) { gap = d; lead = { vc: cyc.vc === undefined ? cyc.v : cyc.vc, h: 2.6 }; } }
        const room = 0.55 * (c.h + (lead ? lead.h : 0)) * 0.5 + 0.9;
        let tv = lead && gap < room + 1.2 ? Math.min(c.v0, lead.vc + (gap - room) * 0.8) : c.v0;
        // (round 22, the owner: the forecourt walkers no longer wait frozen at the edge of the camera's path: as the pair come up to the arch
        // everyone by the gate walks away from it, out of the scene, those left of the arch to the left, those right of it to the right; one
        // going the other way slows, turns round on the spot and goes; anybody who comes round again meanwhile stays out of sight)
        if (gateClear) {
          if (c.clr === undefined) c.clr = c.x < GCX + 1 ? -1 : 1;
          if (c.dir !== c.clr) { tv = 0; c.tT = (c.tT || 0) + dt; if (c.tT > 0.3 && c.vc < 0.05) { c.dz += c.dir > 0 ? 0.36 : -0.36; c.dir = c.clr; c.vc = 0; c.tT = 0; } }
          else tv = Math.max(tv, c.v0 * 1.15); }
        else { c.clr = undefined; c.gone = 0; }
        c.vc = lerp(c.vc === undefined ? c.v0 : c.vc, Math.max(0, tv), ease(dt, 2.2)); c.x += c.dir * c.vc * dt;
        // (round again out of sight at either side, never in the frame: a walker leaving one side comes back past the other, as a person
        // not in the lanes at that moment)
        const hw = (cam.position.z - L.z) * tanH + 1.6, off = Math.max(21, hw + 1.5), ahead = (c.x - S.camX) * c.dir;
        let wrap = false;
        if (ahead > off) { c.x = S.camX - c.dir * (off - 0.5 + R0() * 3); wrap = true; }
        else if (ahead < -off) { c.x = S.camX + c.dir * (off - 0.5 + R0() * 3); wrap = true; }
        else if (abs(c.x - S.camX) > hw && c.x > HALT - 6) { c.x = S.camX - off + 0.5 - R0() * 3; wrap = true; }
        if (wrap) {
          // (a free painting: nobody else in the lanes is this person)
          // (round 21, the owner: the man with the child on his shoulders (w3) is seen once, on the walk to the tuk-tuk: never chosen
          // again when a walker comes round, so he never turns up a second time later on, as at the cow)
          const free = WALKS.filter((q) => q !== 'wc' && q !== 'w3' && !used.has(q) && W.F(q + '0') && !(c.q === 'wc')); if (c.q !== 'wc' && free.length) { used.delete(c.q); const q = free[Math.floor(R0() * free.length)]; setQ(c, q); used.add(q); }
          // (not on top of anybody going its way: a little further out if so)
          for (let tries = 0; tries < 6; tries++) { let clash = false; for (const o of walkers) if (o !== c && o.L === L && o.dir === c.dir && abs(o.x - c.x) < 2.2) clash = true; if (L === WKL && c.dir > 0 && abs(cyc.x - c.x) < 2.6) clash = true; if (!clash) break; c.x -= c.dir * 2.4; }
          c.vc = c.v0; }
        if (wrap && gateClear) c.gone = 1;
        if (c.gone) { c.hid = 1; c.vc = 0; }
        else if (c.x > HALT - 6 && abs(c.x - S.camX) > hw) c.hid = 1; else if (abs(c.x - S.camX) > hw) c.hid = 0; }
      // (the cycle stepped with the ground it covers, the figure gliding smoothly between: no stutter of a planted foot jumping on)
      c.ph += c.vc * dt / c.stride; const n = c.fr.length, fi = c.vc > 0.05 ? Math.floor(frac(c.ph) * n) % n : c.fs || 0, nm = c.fr[fi];
      const xs = c.x, zl = L.z + (c.school !== undefined ? 0 : (c.dir > 0 ? 0.18 : -0.18) + c.dz), y = g(xs) - 0.02;
      const a = c.hid ? 0 : 1;
      if (fi !== c.fi || abs(a - c.a) > 0.01) { c.fi = fi; c.a = a; L.s.set(c.i, F(nm), xs, y, zl, c.hs[fi], { ax: c.dir > 0 ? c.hx[fi] : 1 - c.hx[fi], ay: 0, flip: c.dir < 0, root: 0.02, alpha: a, bright: c.br }); }
      else L.s.move(c.i, xs, y, zl);
      L.s.move(c.sh, xs + (c.q === 'wf' ? c.dir * 0.55 : 0), g(xs) + 0.015, zl - 0.01); L.s.look(c.sh, 0.4 * a); }
    // the scooter at the cow: up behind the tuk-tuk, a wait (a tap of its horn), then round behind it and away
    if (scoot.i >= 0) { const sc = scoot;
      if (sc.st === 0 && cow.st >= 1 && cow.st < 5 && V.ride) { sc.st = 1; sc.x = S.camX - 16; sc.v = 3.2; }
      if (sc.st === 1) { const stop = T.x - TW / 2 - 1.9; sc.v = lerp(sc.v, sc.x < stop ? Math.min(3.2, (stop - sc.x) * 0.9 + 0.2) : 0, ease(dt, 2)); sc.x = Math.min(sc.x + sc.v * dt, stop);
        sc.t += dt; if (cow.st === 3 && !sc.beep) { sc.beep = 1; sfx('in_horn', { g: 0.22, rate: 1.55 }); } if (cow.st === 4 && !sc.beep2) { sc.beep2 = 1; sfx('in_horn', { g: 0.18, rate: 1.6 }); }
        if (cow.st >= 5 && cow.z < -0.3 && S.vel > 0.6) sc.st = 2;
        if (cow.st >= 6 || !V.ride) { if (!V.ride || abs(sc.x - S.camX) > 14) { sc.st = 3; SCL.s.look(sc.i, 0); SCL.s.look(sc.sh, 0); } else sc.st = 2; } }   // (a jump along the road: gone with the moment)
      if (sc.st === 2) { sc.v = lerp(sc.v, 4.4, ease(dt, 0.8)); sc.x += sc.v * dt; if (sc.x > S.camX + 22 || !V.ride) { sc.st = 3; SCL.s.look(sc.i, 0); SCL.s.look(sc.sh, 0); } }
      if (sc.st === 1 || sc.st === 2) { const y = g(sc.x) + 0.006 * sin(S.t * 47); SCL.s.move(sc.i, sc.x, y, SCL.z); SCL.s.move(sc.sh, sc.x, g(sc.x) + 0.015, SCL.z - 0.01); SCL.s.look(sc.i, 1); SCL.s.look(sc.sh, 0.4); } }
    // the rooftop boys' kites
    for (const k of roofKites) { if (abs(k.x - S.camX) > 30) continue; const kx = k.x + 0.5 * sin(S.t * 0.55 + k.ph), ky = k.y + 0.35 * sin(S.t * 0.85 + k.ph * 2);
      RFK.s.move(k.i, kx, ky); RFK.s.rot(k.i, 0.15 * sin(S.t * 1.3 + k.ph));
      for (let q = 0; q < k.seg.length; q++) { const u0 = q / k.seg.length, u1 = (q + 1) / k.seg.length, sag = (u) => -0.9 * sin(PI * u);
        const a = [lerp(k.hx, kx, u0), lerp(k.hy, ky, u0) + sag(u0)], b = [lerp(k.hx, kx, u1), lerp(k.hy, ky, u1) + sag(u1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]);
        RFK.s.move(k.seg[q], a[0], a[1]); RFK.s.size(k.seg[q], l + 0.02, 0.02); RFK.s.rot(k.seg[q], Math.atan2(b[1] - a[1], b[0] - a[0])); RFK.s.look(k.seg[q], 0.7); } }
    // the gate's langur turns its head to the pair as they come to the arch (a small dip, the painting mirrored)
    if (gateLangur) { const gm = gateLangur, want = !V.ride && px > XT - 12 && px < P0 + 0.5;
      if (want !== gm.fl && gm.t > 2.5) { gm.fl = want; gm.t = 0; }
      gm.t += dt; const dip = gm.t < 0.09 ? 1 - 0.06 * sm(gm.t / 0.09) : 1 - 0.06 * Math.exp(-(gm.t - 0.09) * 9) * cos((gm.t - 0.09) * 18);
      if (gm.t >= 0.09 && gm.sf !== gm.fl) { gm.sf = gm.fl; GPG.s.frame(gm.i, F('ro3b'), gm.fl); }
      GPG.s.size(gm.i, 0.78 * F('ro3b').aspect, 0.78 * dip); }
    { const tl = W.gfx.cam.aspect < 1; if (K.AWN) K.AWN.s.mesh.visible = !tl; if (K.BOK) K.BOK.mesh.visible = !tl; { const FS = K.B.FST; if (FS && FS.L && K.fstT !== tl) { K.fstT = tl; for (const i of FS) FS.L.s.look(i, tl ? 0 : 1); } } // (the big Taj only from the gate on: from the forecourt it shows over the wall at its first size, clear of the caption there; it grows
    // while the gate stands in front of it on the approach)
    { const kk = tl ? TAJK_P : lerp(1, TAJK, sstep(0.25, 0.85, V.camE || 0)); if (abs(kk - (K.tajKc || 0)) > 0.0005) { K.tajKc = kk; K.tajL = undefined; } }
    if (tl !== K.tajL) { K.tajL = tl; const k = K.tajKc, L = K.B.tajLayer; V.tajK = k; L.s.size(0, K.B.TAJW * 0.92 * k, 1.2 * k); L.s.size(1, K.B.TAJW * k, HT * k); } }
    // (it goes during the climb-out, the camera pushed in on the cab: from the forecourt the real Taj takes over above the wall)
    { K.tajK = V.ride && !V.climbing ? 1 : Math.max(0, (K.tajK === undefined ? 1 : K.tajK) - dt / 2.5); const a = sstep(104, 112, S.camX) * K.tajK, tl = W.gfx.cam.aspect < 1; if (abs(a - (K.tajA || 0)) > 0.004) { K.tajA = a; K.B.tajFar.s.look(0, a); }
      if (tl !== K.tajTall) { K.tajTall = tl; const h = (tl ? 22 : 34) * 1804 / 1406; K.B.tajFar.s.size(0, h * W.F('taj').aspect, h); } }
    // the lazy cow turns her head to watch them pass
    if (abs(S.camX - lazy.x) < 9) lazy.set(px > lazy.x - 6 && px < lazy.x + 3 ? 1 : 0);
    // the kites sway on their strings, painted strings in four lengths
    kiteT += dt;
    for (const k of kites) { const kx = k.x + 0.6 * sin(kiteT * 0.5 + k.ph), ky = k.y + 0.4 * sin(kiteT * 0.8 + k.ph * 2);
      kitesMove(k, kx, ky); }
    // the gate's pigeons burst off as the pair come through the arch, and circle; the langur on the cornice turns to watch
    // (round 22, the owner: a pigeon flew into the camper and vanished: the paving's pigeons now go up and away to the left, back over the
    // forecourt, away from the pair walking right; they climb on until out of the frame and are let go only there)
    for (const p of gatePig) { if (p.st === 0 && !V.ride && px > p.tx) { p.st = 1; p.t = -p.d * 0.5; p.vx = p.y0 ? 0.6 + R0() * 2.2 : -(1.6 + R0() * 1.4); p.vy = 2.2 + R0() * 1.5; if (!p.y0 || !H.pig2) { if (p.y0) H.pig = 1; else H.pig2 = 1; sfx('in_flap', { g: p.y0 ? 0.5 : 0.4 }); } }
      if (p.st === 0 && p.pk !== undefined && abs(p.x - S.camX) < 14) { p.pk += dt; const f = Math.floor(p.pk / 0.55) % 3 === 1 ? 'bd1' : 'bd0'; if (f !== p.f) { p.f = f; GPG.s.frame(p.i, F(f), p.fl0 === undefined ? (p.fl0 = R0() < 0.5) : p.fl0); GPG.s.size(p.i, 0.27 * F(f).aspect, 0.27); } } }
    for (const p of gatePig) { if (p.st !== 1) continue; p.t += dt; if (p.t < 0) continue;
      const up = sstep(0, 0.35, p.t); p.vy = Math.max(1.4, p.vy - 0.6 * dt); p.x += p.vx * up * dt; p.y += p.vy * up * dt; const fl = Math.floor(p.t * 7) % 2, sz = lerp(0.3, 0.46, sstep(0, 0.25, p.t)); GPG.s.frame(p.i, F(fl ? 'bd2' : 'bd3'), p.vx < 0); GPG.s.move(p.i, p.x, p.y); GPG.s.size(p.i, sz * W.F('bd2').aspect, sz);
      if (p.t > 1.5) { const q = W.gfx.project(p.x, p.y, p.z), out = q[0] < -0.08 || q[0] > 1.08 || q[1] < -0.08 || q[1] > 1.08; if (out || p.t > 25) { p.st = 2; GPG.s.look(p.i, 0); } } }
  });
  const R0 = Math.random;
  const neck = (S) => { const d = W.dog, P = d && d.petPts; if (!P) return [S.dog.x, S.dog.y + 0.5]; const ak = d.awayK || 0; return [S.dog.x + P.neck[0] * S.dog.facing * (1 - ak) * 0.9, S.dog.y + P.neck[1] - 0.12]; };
  function kitesMove(k, kx, ky) {
    const L = kLayer; L.s.move(k.i, kx, ky); L.s.rot(k.i, 0.15 * sin(kiteT * 1.3 + k.ph));
    for (let q = 0; q < k.seg.length; q++) { const u0 = q / k.seg.length, u1 = (q + 1) / k.seg.length, sag = (u) => -1.2 * sin(PI * u);
      const a = [lerp(k.ax, kx, u0), lerp(k.ay, ky, u0) + sag(u0)], b = [lerp(k.ax, kx, u1), lerp(k.ay, ky, u1) + sag(u1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]);
      L.s.move(k.seg[q], a[0], a[1]); L.s.size(k.seg[q], l + 0.02, 0.025); L.s.rot(k.seg[q], Math.atan2(b[1] - a[1], b[0] - a[0])); L.s.look(k.seg[q], 0.75); } }
  const kLayer = K.B.kLayer;
  return M;
}

// ------------------------------------------------------------------ the walk in through the gate, and the camera that follows them through it
async function indiaBuildAll(W) {
  const M = await indiaMoments(W);
  const K = W.dbgIndia.K, { GTL, HLL, HLG, GPG, slabs } = K;
  let swapped = false;
  const order0 = { gt: GTL.s.mesh.renderOrder, hl: HLL.s.mesh.renderOrder, hg: HLG.s.mesh.renderOrder, pg: GPG.s.mesh.renderOrder, sl: slabs.map((s) => s.mesh.renderOrder) };
  W.ticks.push((S, dt) => {
    const H = M.H;
    // on foot: a reach up (the garland) and the walk in, turned away from us
    if (!V.ride && !(H.climb && !H.climb.out) && !(V.board && H.board.st >= 1)) {
      V.path = S.px > P0 - 0.02;
      V.s = Math.max(0, S.px - P0);
      // (round 20: the walk-off: from where the camera starts to stop, they walk on by themselves to the end, the key held or not)
      if (V.path && V.s >= SH - 3 && !V.off) V.off = true;
      if (V.off && !S.ending) S.auto = 1;
      // (the market and the music step back as the Taj fills the arch)
      if (V.path && !V.duck) { V.duck = 1; V.bellT = 0.6; if (audio.musicDuck) audio.musicDuck(0.4, 5); }
      if (V.bellT !== undefined && V.bellT > 0) { V.bellT -= dt; if (V.bellT <= 0) audio.sfx('in_temple', { g: 0.6 }); }
      if (V.path) {
        const p = pathAt(V.s), h = pathDir(Math.max(0.05, V.s)), away = clamp(h / (PI / 2), 0, 1) * (S.vel >= -0.05 ? 1 : 1);
        const c = W.camper, cm = W.is3D ? 3 : 0;
        // inside the hall the light falls: they go dark against the bright arch, and come out into the sunrise
        const dark = sstep(2.0, 4.0, V.s) * (1 - sstep(9.0, 12.0, V.s));
        S.charBright = 1 - 0.42 * dark;
        W.camperS.set(0, c.frame, p[0], 0, p[1], c.hM, { ay: c.ay, flip: S.facing < 0, bright: S.charBright, mode: cm });
        if (c.setWorld) c.setWorld(p[0], 0, p[1], S.facing);
        W.shadows.s.move(0, p[0], 0.0, p[1]); W.shadows.s.move(1, S.dog.x, 0.0, S.dog.z);
        { const nearer = S.dog.z > p[1] + 0.05; V.dbo = V.dbo === undefined ? W.dogBack.mesh.renderOrder : V.dbo;
          W.dogBack.mesh.renderOrder = nearer ? W.dogFront.mesh.renderOrder - 0.01 : V.dbo; }
        W.camIn = { away, ...(H.walkIn || null) }; W.dogIn = { away: clamp(pathDir(Math.max(0.05, V.s - 0.6)) / (PI / 2), 0, 1) };
        // once they are inside the arch, the gate's face and the hall are drawn over them
        const inside = p[1] < ZG + 0.15;
        if (inside !== swapped) { swapped = inside; const b = W.dogFront.mesh.renderOrder;
          if (inside) { HLL.s.mesh.renderOrder = b + 0.3; HLG.s.mesh.renderOrder = b + 0.31; slabs.forEach((s, i) => { s.mesh.renderOrder = b + 0.32 + i * 0.01; }); GTL.s.mesh.renderOrder = b + 0.4; GPG.s.mesh.renderOrder = b + 0.41; }
          else { HLL.s.mesh.renderOrder = order0.hl; HLG.s.mesh.renderOrder = order0.hg; slabs.forEach((s, i) => { s.mesh.renderOrder = order0.sl[i]; }); GTL.s.mesh.renderOrder = order0.gt; GPG.s.mesh.renderOrder = order0.pg; } }
      } else { if (V.dbo !== undefined) W.dogBack.mesh.renderOrder = V.dbo; S.charBright = 1; W.camIn = H.walkIn ? { ...H.walkIn } : null; if (!(V.mk && V.mk.st >= 3 && V.mk.st <= 7)) W.dogIn = null; }
    }
  });
  return M;
}
// the camera: the engine's until they come to the arch; then a slow push in on the arch with the Taj inside it; as they walk in it follows
// them through the dark hall, turned to keep them in the frame as they walk out round the pool's near end and away up its east walk,
// low at their eye height, the Taj and its reflection ahead of them
function indiaCamRock(S, W, gfx, dt) {
  const cam = gfx.cam, tall = cam.aspect < 1;
  // (the push in on the arch: over the last 6 m of the approach, about 4-5 s, eased in and out)
  const k0 = V.ride ? 0 : sstep(P0 - 6.5, P0 - 0.3, S.px);
  // a phone: the engine holds the road about 28 % up the tall frame, a band of bare dust under it; here the frame is raised (the picture moves
  // down) so the road sits about 18 % up and the houses fill the top
  if (tall && k0 < 1) { cam.position.y += 0.1 * 2 * Math.max(4, cam.position.z) * Math.tan(cam.fov * PI / 360) * (1 - k0); cam.updateMatrixWorld(); }
  // the approach to the gate: a low camera far back, the whole gate and its crown under the caption band, and (being low) the Taj whole
  // inside the arch, seen past the hall's north arch: from higher up the arch showed only the pool and the Taj's reflection
  const kE0 = V.ride ? 0 : sstep(MKX + 2, MKX + 6, S.px);
  V.camE = kE0 > (V.camE || 0) ? lerp(V.camE || 0, kE0, ease(dt, 1.2)) : kE0;
  { const KK = W.dbgIndia && W.dbgIndia.K; if (KK && !KK.HLL.s.mesh.visible && (k0 <= 0.001 || !tall)) { KK.HLL.s.mesh.visible = true; KK.HLG.s.mesh.visible = true; for (const sl of KK.slabs) sl.mesh.visible = true; } }
  if (k0 <= 0.001 && V.camE <= 0.001) { V.camK = 0; return; }
  const e = cam.position.clone(), d0 = cam.getWorldDirection(new THREE.Vector3());
  // (a wide screen: 58 m back, the gate low in the frame, its crown under the caption box's bottom (about 72 % up at 1280) with a margin,
  // the pair's feet just above the bottom edge)
  // (a phone holds the gate's middle from the start: the crown under the caption band, the whole gate 124 m back (nearer, the narrow
  // frame lost the pair off its left edge until the last few metres), tilted so the pair walk in about 22 % up the frame;
  // 3.2 m up, not 1.6: from eye height the paving's painted light patch, magnified on the near floor, sat as a big white blob at the bottom)
  // (a phone: the frame spans the whole gate (towers to x 207.2) and the pair walking in from its left, never on the edge: as far back as
  // that needs, tilted so their feet stay about 22 % up)
  const pl = Math.min(S.px - 2.5, XT - 17.4), ph = (XT + 17.2 - pl) / 2, th = Math.tan(cam.fov * PI / 360);
  const ez = tall ? Math.max(124, ph / (th * cam.aspect)) : 58.3, ey = tall ? 3.2 : 1.55, ex = tall ? pl + ph : XT - 0.5;
  const tth = -Math.atan2(ey, ez - 0.45) + Math.atan(0.56 * th), ty = tall ? ey + (ez + 3.2) * Math.tan(tth) : 14.65;
  const ePos = new THREE.Vector3(ex, ey, ez), eDir = new THREE.Vector3(0, ty - ey, ZG - ez).normalize();
  const kE = V.camE, pos = e.lerp(ePos, kE), dir = d0.lerp(eDir, kE).normalize();
  if (k0 <= 0.001) { V.camK = 0; cam.position.copy(pos); cam.lookAt(pos.clone().addScaledVector(dir, 100)); cam.updateMatrixWorld(); return; }
  // (round 20, the owner's notes on the walk in: the camera never loses them under the arch, never swoops over their heads: from the arch on
  // it is the view behind the pair, low, almost at the paving, looking up so the whole Taj stands over them; it rises slowly as they walk
  // out and up the pool; at the end it slows to a stop and holds while they walk on, away toward the Taj)
  // (sc: where the camera is along the walk: the pair's own place until SH - 3, then it eases to a stop at SH, never moving again)
  const s0 = V.s || 0, SD = 3, s = s0 < SH - SD ? s0 : SH - SD + SD * (1 - Math.exp(-(s0 - SH + SD) / SD)), p = pathAt(s), pr = pathAt(s0);
  // (Moss, as the camera sees him: carried back with the pair to where the camera holds them)
  const dgx = S.dog ? S.dog.x - (pr[0] - p[0]) : p[0], dgz = S.dog ? S.dog.z - (pr[1] - p[1]) : p[1];
  // how far back: about 8.5 m behind them at the arch, 7.5 m through the hall and round the pool's near end, then dropping back as they
  // walk up the walk (a phone further back at the arch, 14 m, so they stand below the Taj in its narrow frame, 8 m by the hall's end)
  const back = tall ? lerp(lerp(14, 8, sstep(3, 10, s)), 12, sstep(15, 24, s)) : lerp(lerp(8.5, 7.5, sstep(5, 11, s)), 13, sstep(14, 24, s));
  const cx0 = tall ? lerp(lerp(XT - 0.5, XT - 0.3, sstep(8, 12, s)), p[0] - 0.3, sstep(12.5, 15.5, s)) : lerp(lerp(XT - 0.5, XT + 0.8, sstep(8, 14, s)), p[0] - 0.45, sstep(13, 18, s));
  // low: 0.55 m up behind them through the gate and the hall (frog's eye), then rising slowly to about 1 m as they walk up the pool
  // (a phone: its Taj is drawn smaller (TAJK_P) and its frame is narrow, so from the paving the pair would stand in front of the whole
  // building: there the camera is at about 2.4 m, just high enough that the pair walk below the Taj's plinth, the Taj whole over them)
  const cy = tall ? lerp(lerp(3.0, 2.6, sstep(0, 8, s)), 2.8, sstep(14, 24, s)) : lerp(lerp(0.75, 0.55, sstep(0, 4, s)), 1.0, sstep(13, 24, s));
  // (never back inside the hall once out of it: the drop back stops a metre short of its north wall; free while they are still on
  // the forecourt or in the hall)
  const cz = Math.min(p[1], 0) + Math.min(back, Math.max(7.5, ZH - 1.2 - Math.min(p[1], 0)) + 30 * sstep(ZH - 2, ZH + 2, p[1]));
  // (a phone: a little right of that while they come out of the hall and turn right, so the camper is never cut)
  const cx = cx0 + (tall ? 0.3 * sstep(10.5, 12, s) * (1 - sstep(16, 17.5, s)) : 0);
  // (a phone: the camera, close behind the pair as they turn east, passes the hall's north wall beside its arch: that wall and its lamps,
  // and a side wall the camera is beyond, are not drawn while it is there, so it never shows the inside of a wall)
  { const KK = W.dbgIndia && W.dbgIndia.K; if (KK) { const inN = tall && cz < ZH + 1.2 && cz > ZH - 0.9 && abs(cx - XT) > 2.4;
    KK.HLL.s.mesh.visible = !inN; KK.HLG.s.mesh.visible = !inN; for (const sl of KK.slabs) sl.mesh.visible = !(tall && abs(cx - XT) > 4.1 && cz < ZG + 0.5 && cz > ZH - 0.9); } }
  const dist = Math.max(1.5, Math.hypot(p[0] - cx, p[1] - cz));
  // (the pair's middle: the camper and Moss beside him; Moss counts only when he is beside the camper, his weight fading with his distance)
  const dD = Math.hypot(dgx - p[0], dgz - p[1]), mw = (tall ? 0.3 : 0.5) * (1 - sstep(1.8, 3.0, dD)), mx = lerp(p[0], dgx, mw), mz = Math.min(lerp(p[1], dgz, mw), cz - 2);
  const yawT = Math.atan2(XT - cx, cz + 150), yawP = Math.atan2(mx - cx, cz - mz);
  // (on a phone it turns right round to them while they round the pool, then back toward the Taj as it comes in behind them on the walk)
  // (wide: the pair right of the middle, the Taj kept in; a phone has room for one: the pair until the camera is behind them on the walk)
  const yaw = lerp(yawT, yawP, tall ? lerp(0.85, 0.5, sstep(9, 12, s)) + 0.4 * sstep(10, 11.5, s) * (1 - sstep(15.5, 17.5, s)) + 0.12 * sstep(12, 13.5, s) * (1 - sstep(17, 19, s)) - 0.12 * sstep(13.5, 15, s) + 0.04 * sstep(17, 19, s) - 0.08 * sstep(18, 21, s) : lerp(lerp(0.8, 0.5, sstep(10, 13, s)), 0.12, sstep(13, 17, s)));
  // the tilt: their feet (the nearer of the two) a little above the frame's bottom, the Taj's finial under its top; the slack between the two
  // shared; if both cannot fit, the pair win (never cut at the bottom edge)
  const halfV = cam.fov * PI / 360, dN = Math.max(1.5, Math.min(dist, Math.hypot(dgx - cx, dgz - cz)));
  const feet = -Math.atan2(cy, dN), top = Math.atan2(HT * (V.tajK || 1) - cy, cz - ZT);
  const pF = feet + halfV * (1 - 2 * (tall ? 0.1 : 0.06)), pT = top - halfV * (1 - 2 * 0.025);
  const pit = pT <= pF ? (pT + pF) / 2 : pF;
  const dd = new THREE.Vector3(sin(yaw) * cos(pit), sin(pit), -cos(yaw) * cos(pit));
  // eased in from the approach camera (or the engine's, after a jump)
  V.camK = lerp(V.camK || 0, k0, ease(dt, 1.2));
  const k = V.camK;
  pos.lerp(new THREE.Vector3(cx, cy, cz), k);
  cam.position.copy(pos);
  cam.lookAt(pos.clone().addScaledVector(dir.lerp(dd, k).normalize(), 100)); cam.updateMatrixWorld();
}

// ------------------------------------------------------------------ the chapter
export const indiaDef = {
  id: 'india', cardInk: 'brown', num: 'XXIV', title: 'Tuk-tuk to the Taj', sub: 'through the old city, at sunrise', len: LEN, start: WALK0, min: WALK0 - 0.5, end: END, endKind: 'walk',
  rideHint: (tch) => (V.ride ? (tch ? 'hold right to ride   ·   tap: a toot of the horn' : 'hold  →  to ride   ·   space: a toot of the horn') : null),
  audio: Math.max(0, audio.biomeNames.indexOf('Agra Dawn')), surface: 'dirt', surfaceAt: (x) => (x > HALT + 2 ? 'rock' : 'dirt'), seed: 251,
  look: { sunZ: -0.5, key: 0.26, rim: 0.7, rays: 0.55, dof: 0, cir: 0, con: 1.05, vig: 0.32, cook: 0.5, cookS: 0.04, cookV: [0.008, 0.002], cookC: [0.12, 0.08, 0.04] },
  fade: '#f4c8a8', fadeIn: '#3a3050', windAmt: 0.25,
  ground: indiaGround, cam: indiaCam, camRock: indiaCamRock,
  backPan: (cx) => clamp((cx - 6) / (XT - 8), 0, 1),
  P: { light: '#ffe2b8', shade: '#3a2c48', dir: 1,
    pine: ['#24402c', '#3f6e38', '#7aa84c', '#c6d878'], leaf: ['#2a4a2c', '#4a7a3a', '#86ae4c', '#d2dc84'], trunk: ['#4a3426', '#9a7454'],
    rock: ['#8a5a48', '#b8806a', '#e8c0a0'], grass: ['#4a7a3a', '#7aa84c', '#c6d878'], moss: '#7aa04a', snow: ['#c8b8c8', '#efe0e0', '#ffffff'], cloud: ['#fff0e0', '#e0b8b0'] },
  // dawn in the lanes (lamps still lit, a rose-gold haze), the sun up over the roofs by the square, pink-gold sunrise over the garden
  keys: [
    { at: 0, top: '#7a9acc', mid: '#e8b8b0', bot: '#ffd8a8', sun: [0.86, 0.36], discC: '#fff4e0', sunR: 0.0001, glow: 0.25, sat: 1.05, tint: [1.02, 0.99, 0.98], sunC: '#ffcf9c', fog: '#e8c0b0', amb: [0.94, 0.88, 0.9], bloom: 1.0, wind: 0.5, backMix: 0, rays: 0.45, rim: 0.6, key: 0.22 },
    { at: 0.35, top: '#7a9acc', mid: '#ecc0a8', bot: '#ffdca0', sun: [0.86, 0.38], discC: '#fff4e0', sunR: 0.0001, glow: 0.3, sat: 1.07, tint: [1.03, 1.0, 0.96], sunC: '#ffd29a', fog: '#ecc6a8', amb: [1.0, 0.94, 0.88], bloom: 1.02, wind: 0.5, backMix: 0, rays: 0.55, rim: 0.7, key: 0.26 },
    { at: 0.58, top: '#86a2d0', mid: '#f0c4b0', bot: '#ffd6a4', sun: [0.86, 0.36], discC: '#fff4e0', sunR: 0.0001, glow: 0.35, sat: 1.07, tint: [1.03, 0.99, 0.97], sunC: '#ffc89c', fog: '#ecc0b0', amb: [1.0, 0.92, 0.9], bloom: 1.05, wind: 0.45, backMix: 0.45, rays: 0.55, rim: 0.75, key: 0.26 },
    { at: 0.78, top: '#8aa0d4', mid: '#f4bcb4', bot: '#ffd0a8', sun: [0.86, 0.33], discC: '#fff4e0', sunR: 0.0001, glow: 0.45, sat: 1.08, tint: [1.04, 0.98, 0.98], sunC: '#ffbe9c', fog: '#eebcb8', amb: [1.0, 0.9, 0.92], bloom: 1.1, wind: 0.4, backMix: 1, rays: 0.6, rim: 0.8, key: 0.26 },
    { at: 1, top: '#8aa0d4', mid: '#f4bcb4', bot: '#ffd0a8', sun: [0.86, 0.33], discC: '#fff4e0', sunR: 0.0001, glow: 0.5, sat: 1.08, tint: [1.04, 0.98, 0.98], sunC: '#ffbe9c', fog: '#eebcb8', amb: [1.0, 0.9, 0.92], bloom: 1.12, wind: 0.4, backMix: 1, rays: 0.6, rim: 0.8, key: 0.26 },
  ],
  story: [
    { x: 9, text: 'Grandpa’s map has a little green three-wheeler drawn on this page, and a note: the driver knows every cow in the old city by name.', dur: 9 },
    { x: COW - 14, text: 'Grandpa says here the cows have right of way. He says it’s a good rule for anywhere.', dur: 8 },
    { x: HALT + 4, text: 'He said: go at sunrise, when the marble is pink. By noon it’s white, and by moonlight it turns blue.', dur: 8 },
    // (the map's line as he pockets the map from Moss; the gate's line while the whole gate is held low under it, gone before the push in
    // on the arch lifts the crown: a line never sits over a monument)
    { x: MKX + 0.6, text: 'On his map he drew the great gate with the Taj inside its arch, tiny, like a secret.', dur: 6 },
    { x: XT - 17, text: 'A king built it for the one he loved. Grandpa says that’s the only reason anything this beautiful ever gets built.', dur: 7 },
  ],
  build: indiaBuildAll,
};
