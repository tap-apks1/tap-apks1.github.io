;(function(){try{if(typeof window==='undefined')return;window.__nexoraSrc=window.__nexoraSrc||{q:[],reg:function(c,g,s,n){this.q.push(['reg',c,g,s,n]);},regObj:function(g,n){this.q.push(['obj',g,n]);},block:function(){return false;}};window.__nexoraSrcBlock=function(c){try{return !!(window.__nexoraSrc&&window.__nexoraSrc.block&&window.__nexoraSrc.block(c));}catch(e){return false;}};window.__nexoraSpeedMul=window.__nexoraSpeedMul||function(v){try{if(window.__nexoraSrcBlock('speed')&&typeof v==='number'&&isFinite(v)&&v>0&&v<1000){window.__nexoraSpeedMulAt=Date.now();return v*((window.__NEXORA_MOD_CONFIG__||{}).speedMultiplier||1.5);}}catch(e){}return v;};}catch(e){}})();
// Chapter: The Donkey and the Lost City (machu). Dawn in the high cloud forest of the Andes, then the first sun on a city in the sky.
// The first part is ridden: at a little stone shelter at the foot of an old stone trail a guide in a red poncho waits with a small grey
// donkey; the camper climbs into its saddle (feet in the stirrups, reins in hand) and they ride up the switchbacks through the cloud
// forest, the guide walking ahead playing his pan flute with the lead rope tied at his waist, Moss trotting between them. Tree ferns,
// bromeliads, orchids, hummingbirds at the flowers, a porter coming down, a viscacha on a rock. Up into the cloud: everything goes white
// and quiet but the flute. Through the old stone gate on the crest the clouds part, and the stone city lies below in the first sun with
// its tall peak behind it (the signature). The second part is walked: down through the green terraces, llamas grazing, a baby llama,
// an old farmer, a condor overhead.
// The donkey and the guide are Tripo models rigged in Blender (artgen/char3d/machu/bl_mc_donkey.py, bl_mc_guide2.py) and posed here every
// frame: the donkey's four-beat walk is solved per leg with its hooves planted on the trail (two-bone IK, world-anchored contacts on the
// stepped stone, the body pitched with the slope); the guide, a grown man on his own skeleton, walks upright with planted feet the same
// way, his hands and the siku one rigid part modelled in the playing pose. The camper sits IN the saddle through chars3d's gated s.bike
// pose (hip on the seat, balls of the feet in the stirrups, fists on the reins), mounted and dismounted with its step-through moves.
// Warm moments: a carrot for the donkey when it stops for the lupins; the guide's woven bag tumbles down the steps and Moss brings it back
// (the guide plays him a tune, Moss sings along); a baby llama meets Moss; the old farmer's terrace stone lifted back into his wall.
// Engine hooks used (all already shared, gated on this chapter): W.drive (main.js: the donkey sets S.vel while ridden), def.rideHint,
// W.camIn {speed: 0, bike} (chars3d s.bike), W.dogCtl / W.dogIn, S.capTop + body.capshade, def.cam, def.backPan.
import * as PT from './paint.js';
import { THREE, U, Sprites } from './gfx.js';
import { audio } from './audio.js';
import { banks, bokeh, flock, bits } from './kit.js';
import { touch, notice, Pool } from './life.js';
const { v3 } = PT;
const sin = Math.sin, cos = Math.cos, abs = Math.abs, PI = Math.PI, clamp = (v, a, b) => (v < a ? a : v > b ? b : v), lerp = (a, b, t) => a + (b - a) * t;
const sm = (t) => t * t * (3 - 2 * t), sstep = (a, b, x) => sm(clamp((x - a) / (b - a), 0, 1)), ease = (dt, r) => 1 - Math.exp(-dt * r), frac = (x) => x - Math.floor(x);
const herm = (p0, p1, m0, m1, u) => { const u2 = u * u, u3 = u2 * u; return (2 * u3 - 3 * u2 + 1) * p0 + (u3 - 2 * u2 + u) * m0 + (-2 * u3 + 3 * u2) * p1 + (u3 - u2) * m1; };

// ------------------------------------------------------------------ the layout (metres along the trail)
const LEN = 214, START = 3.5, END = 206;
const MOUNTX = 9.4, CARX = 37, FLUTEX = 72.5, CLOUD0 = 79, GATEX = 104.5, SIGX = 111.5, DISMX = 126.5, LLAMAX = 147, STONEX = 170, CONDX = 186;
export const MACHU = { LEN, END };
// the trail: a gentle start at the shelter, the long climb in two pitches with flights of steps, the crest at the sun gate, a short
// descent to the upper terraces, then the terraces gently down to the far side
function base(x) {
  return 0.12 * sin(x * 0.31 + 0.5) * (1 - sstep(8, 15, x)) + 5.4 * sstep(12, 61, x) + 6.0 * sstep(57, 103, x) + 0.35 * sstep(99, 107, x)
    - 1.45 * sstep(109, 131, x) + 0.16 * sin(x * 0.23 + 1.1) * sstep(131, 141, x) - 0.7 * sstep(150, 204, x);
}
// stone steps: flat treads with a short rounded riser at the end of each
const FLIGHTS = [[44, 58, 0.78], [70, 95, 0.82], [113, 125, 0.9]];
function stepW(x) { let w = 0; for (const [a, b] of FLIGHTS) w = Math.max(w, sstep(a - 1.5, a, x) * (1 - sstep(b, b + 1.5, x))); return w; }
export function machuGround(x) {
  const w = stepW(x); if (w <= 0) return base(x);
  let T = 0.8; for (const [a, b, t] of FLIGHTS) if (x > a - 2 && x < b + 2) T = t;
  const q = Math.floor(x / T) * T, f = (x - q) / T, xq = q + T * sstep(0.8, 1, f);
  return lerp(base(x), base(xq), w);
}
const g = machuGround;
const slope = (x) => (base(x + 0.4) - base(x - 0.4)) / 0.8;

// ------------------------------------------------------------------ state the def's hooks read (one chapter at a time)
const M = { W: null, S: null, ride: false, mount: null, dis: null, sig: 0, sigT: -1, cloud: 0, mom: 0, momDX: 0, zoomK: 0 };
function machuCam(x) {
  const asp = M.W && M.W.gfx ? M.W.gfx.cam.aspect : 1.7, tall = asp < 1, S = M.S, lead = S ? S.lead || 0 : 0;
  let b;
  if (x < 14) b = { zoom: 0.86, lift: 0.45 };                                   // the shelter, the donkey waiting
  else if (x < CLOUD0) b = { zoom: 0.98, lift: 1.05 };                           // the climb: the rider, the guide, Moss, the forest around
  else if (x < GATEX - 2) b = { zoom: 0.86, lift: 0.4 };                         // in the cloud: close, the white all round
  else if (x < DISMX + 4) b = { zoom: 0.98, lift: 0.9 };
  else b = { zoom: 0.92, lift: 1.0 };                                           // the terraces
  // a phone held upright: main.js pulls a tall frame back ~1.8x; on the ride push in again so the rider, the guide and Moss fill it
  // (the frame sits a little ahead of the rider, so the guide walking 2.75 m in front stays inside it)
  if (tall) b = { zoom: b.zoom * (x < GATEX - 2 ? 0.6 : 0.7), lift: b.lift * 0.5, dx: x > MOUNTX + 1 && x < DISMX ? 1.15 : 0 };
  // a moment (the carrot, the flute, the baby llama, the stone, getting on and off): in close, centred on it (dx undoes the walking lead)
  if (M.mom > 0.001) { const k = sm(clamp(M.mom, 0, 1)); b = { zoom: lerp(b.zoom, tall ? 0.62 : 0.42, k), lift: lerp(b.lift, (tall ? -0.35 : -0.45) + (M.momLift || 0), k), dx: lerp(b.dx || 0, M.momDX - lead, k) }; }
  // the clouds part: the camera draws back and up over the city and its peak
  if (M.sig > 0.001) { const k = sm(M.sig), z = tall ? SIGZ.tall : SIGZ.wide; b = { zoom: lerp(b.zoom, z.zoom, k), lift: lerp(b.lift, z.lift, k), dx: lerp(b.dx || 0, z.dx, k) }; }
  return b;
}
// the signature's framing: the rider, the guide and Moss low on the left, the whole city and its peak filling the sky beyond them
const SIGZ = { wide: { zoom: 1.02, lift: 1.05, dx: 3.4 }, tall: { zoom: 0.62, lift: 0.7, dx: 0.8 } };
const machuPan = (camX) => 0.22 * clamp(camX / 100, 0, 1) + 0.55 * sstep(98, 118, camX) + 0.12 * sstep(130, 210, camX);

// ------------------------------------------------------------------ the rigged donkey (posed here every frame)
// model space (glTF): x forward, y up, z toward the camera. Joints from bl_mc_donkey.py
const DJ = { f: { sh: [0.16, 0.8], kn: [0.17, 0.3], fe: [0.19, 0.09], toe: [0.27, 0.01] }, h: { sh: [-0.45, 0.82], kn: [-0.57, 0.38], fe: [-0.52, 0.1], toe: [-0.45, 0.01] } };
const SEAT = [-0.115, 0.925], STIR = [-0.075, 0.43], RING = [0.63, 0.86], CHEEK = [0.66, 0.93], MUZ = [0.77, 0.86];   // saddle seat, near stirrup tread, halter ring, noseband, muzzle (rest)
const DF = [-1.05, 1.12, -0.42, 1.78], DS = 300;   // render frame (m) and pixels a metre
// the four-beat walk: near hind, near fore, far hind, far fore
const DPH = { hN: 0, fN: 0.25, hF: 0.5, fF: 0.75 };
// the donkey and (round 15) the riding llama: joints (from their rig scripts), render frame, the rider's seat, the halter's points, root
const DQ = { DJ, DF, DS, SEAT, STIR, RING, CHEEK, MUZ, root: [-0.5, 0.86], L: [0.7, 0.12], stir: true };
const LQ = { DJ: { f: { sh: [0.27, 0.76], kn: [0.29, 0.34], fe: [0.29, 0.08], toe: [0.35, 0.0] }, h: { sh: [-0.55, 0.8], kn: [-0.61, 0.38], fe: [-0.53, 0.08], toe: [-0.45, 0.0] } },
  DF: [-1.0, 1.05, -0.25, 2.0], DS: 260, SEAT: [-0.06, 1.12], STIR: [-0.06, 0.6], RING: [0.8, 1.42], CHEEK: [0.86, 1.5], MUZ: [0.92, 1.52], root: [-0.5, 0.95], L: [0.85, 0.15], stir: false };
// (the rider's seat offset: the mount's frame origin stands this far ahead of the camper's x)
const SX0 = -LQ.SEAT[0];
function donkeyClass(C3, SP = DQ) {
  const { DJ, DF, DS, SEAT, STIR, RING, CHEEK, MUZ } = SP, R0 = SP.root;
  const Q = () => new THREE.Quaternion(), V = () => new THREE.Vector3();
  const AX = new THREE.Vector3(1, 0, 0), AY = new THREE.Vector3(0, 1, 0), AZ = new THREE.Vector3(0, 0, 1);
  const qz = (a) => Q().setFromAxisAngle(AZ, a), qy = (a) => Q().setFromAxisAngle(AY, a), qx = (a) => Q().setFromAxisAngle(AX, a), qm = (a, b) => Q().multiplyQuaternions(a, b);
  const ik = (ax, ay, bx, by, l1, l2, bend) => {
    let dx = bx - ax, dy = by - ay, d = Math.hypot(dx, dy) || 1e-4; const mx = l1 + l2 - 1e-4, mn = abs(l1 - l2) + 1e-4;
    if (d > mx) { dx *= mx / d; dy *= mx / d; d = mx; } else if (d < mn) { dx *= mn / d; dy *= mn / d; d = mn; }
    const a = (l1 * l1 - l2 * l2 + d * d) / (2 * d), hh = Math.sqrt(Math.max(0, l1 * l1 - a * a));
    return [ax + dx * a / d + (-dy / d) * hh * bend, ay + dy * a / d + (dx / d) * hh * bend, ax + dx, ay + dy];
  };
  const ang = (a, b) => Math.atan2(b[1] - a[1], b[0] - a[0]), len = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]);
  return class Donkey3D extends C3.Actor3D {
    constructor(src) {
      super();
      this.setup(src, Math.round((DF[1] - DF[0]) * DS / 2) * 2, Math.round((DF[3] - DF[2]) * DS), DS, Math.round(-DF[0] * DS), Math.round(DF[3] * DS));
      this.lineMat.uniforms.uLineZ.value = 0.035;
      this.setPivot(0, 0);
      // the near stirrup again, alone, in a second picture drawn over the rider: so his boot stands IN the iron, not in front of it.
      // Its triangles: the near side under the barrel where the iron and the lower leather hang (rest pose); depth-tested against the donkey
      if (SP.stir) { const geo = this.rig.mesh.geometry, P = geo.attributes.position, n = P.count, on = new Uint8Array(n);
        for (let i = 0; i < n; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i); on[i] = z > 0.12 && y < 0.56 && y > 0.3 && x > -0.22 && x < 0.08 ? 1 : 0; }
        const ix = geo.index ? geo.index.array : Array.from({ length: n }, (_, i) => i), keep = [];
        for (let t = 0; t < ix.length; t += 3) if (on[ix[t]] && on[ix[t + 1]] && on[ix[t + 2]]) keep.push(ix[t], ix[t + 1], ix[t + 2]);
        const sg = new THREE.BufferGeometry(); for (const k in geo.attributes) sg.setAttribute(k, geo.attributes[k]); sg.setIndex(keep);
        const mk = (mat) => { const m = new THREE.SkinnedMesh(sg, mat); m.bind(this.rig.mesh.skeleton, this.rig.mesh.bindMatrix); m.frustumCulled = false; m.visible = false; this.rig.mesh.parent.add(m); return m; };
        this.stirM = [mk(this.mat), mk(this.lineMat)]; this.trash.push(sg);
        this.rt2 = new THREE.WebGLRenderTarget(this.W, this.H, { samples: 4, depthBuffer: true, stencilBuffer: false }); const t2 = this.rt2.texture;
        t2.generateMipmaps = true; t2.minFilter = THREE.LinearMipmapLinearFilter; t2.magFilter = THREE.LinearFilter; t2.colorSpace = THREE.NoColorSpace; t2.premultiplyAlpha = true; this.tex2 = t2; this.trash.push(this.rt2); }
      const K = this.K = {};
      for (const leg of ['f', 'h']) { const J = DJ[leg]; K[leg] = { l1: len(J.sh, J.kn), l2: len(J.kn, J.fe), au: ang(J.sh, J.kn), al: ang(J.kn, J.fe), af: ang(J.fe, J.toe), pv: [J.toe[0] - J.fe[0], J.toe[1] - J.fe[1]], lp: len(J.fe, J.toe) }; }
      this.legs = {}; for (const n of ['fN', 'fF', 'hN', 'hF']) this.legs[n] = { anch: null, off: 0, lx: 0, ly: 0, gl: 0, down: true, x: DJ[n[0]].toe[0], y: 0 };
      this.t = 0; this.ph = 0.1; this.odo = 0; this.v = 0; this.amp = 0; this.X = 0; this.drop = 0; this.hit = null;
      this.st = { pitch: 0, graze: 0, turn: 0, nod: 0, tail: { x: 0, v: 0 }, earN: 0, earF: 0, ears: [{ t: 1.2, v: 0 }, { t: 2.7, v: 0 }], chew: 0, lift: 0, look: 0, swish: { t: 3, u: 1 }, bray: 1, shake: 1 };
      this.seat = [0, 1]; this.stir = [0, 0.5]; this.ring = [0.6, 0.9]; this.cheek = [0.6, 0.9]; this.muz = [0.7, 0.9];
      this.update({ dt: 0, X: 0, v: 0, G: () => 0 });
    }
    draw() {
      super.draw();
      const r = C3.ART3D.renderer; if (!r || !this.rt2) { this.tex2 = this.tex2 || this.tex; return; }
      const prevT = r.getRenderTarget(), prevA = r.getClearAlpha(), prevAuto = r.autoClear; r.getClearColor(this._cc2 || (this._cc2 = new THREE.Color()));
      r.autoClear = false; r.setRenderTarget(this.rt2); r.setClearColor(0x000000, 0); r.clear(true, true, false);
      this.mat.colorWrite = this.lineMat.colorWrite = false; r.render(this.scene, this.cam); this.mat.colorWrite = this.lineMat.colorWrite = true;
      this.rig.mesh.visible = this.line.visible = false; for (const m of this.stirM) m.visible = true;
      r.render(this.scene, this.cam);
      this.rig.mesh.visible = this.line.visible = true; for (const m of this.stirM) m.visible = false;
      r.setRenderTarget(prevT); r.setClearColor(this._cc2, prevA); r.autoClear = prevAuto;
    }
    // s: {dt, X (world x of the frame's origin), v (m/s along +x), G (trail height at a world x), graze (0..1: head down eating), turn (0..1: head round
    //     to the rider), look (-1..1: ears forward to something ahead / back to the rider), chew (0..1), bray (trigger), shake (trigger)}
    update(s) {
      const dt = s.dt || 0, st = this.st; this.t += dt; this.X = s.X; this.G = s.G;
      const v = Math.max(0, s.v || 0); this.v = lerp(this.v, v, ease(dt, 10)); this.odo += v * dt;
      this.amp = lerp(this.amp, sstep(0.05, 0.5, v), ease(dt, v > this.amp ? 7 : 5));
      // ground covered per stride cycle: short, busy little steps (a long stride at his size read as a canter)
      this.L = SP.L[0] + SP.L[1] * Math.min(this.v, 2);
      const prev = this.ph;
      this.ph += dt * v / (this.L * Math.max(this.amp, 0.2));
      if (this.amp < 0.04) this.ph = lerp(this.ph, Math.round(this.ph * 2) / 2 + 0.1, ease(dt, 2));
      this.stepped = null;
      st.graze = lerp(st.graze, clamp(s.graze || 0, 0, 1), ease(dt, 2.4)); st.turn = lerp(st.turn, clamp(s.turn || 0, 0, 1), ease(dt, 2.6));
      st.look = lerp(st.look, clamp(s.look || 0, -1, 1), ease(dt, 4)); st.chew = lerp(st.chew, s.chew ? 1 : 0, ease(dt, 6));
      if (s.bray && st.bray >= 1) st.bray = 0; if (st.bray < 1) st.bray = Math.min(1, st.bray + dt / 2.2);
      if (s.shake && st.shake >= 1) st.shake = 0; if (st.shake < 1) st.shake = Math.min(1, st.shake + dt / 0.9);
      for (const e of st.ears) { e.t -= dt; e.v = Math.max(0, e.v - dt * 4.5); if (e.t <= 0) { e.t = 0.9 + Math.random() * 4.5; e.v = 1; } }
      if (st.swish.u < 1) st.swish.u = Math.min(1, st.swish.u + dt / 1.1); else { st.swish.t -= dt; if (st.swish.t <= 0) { st.swish.t = 2.5 + Math.random() * 5; st.swish.u = 0; } }
      this.pose(dt);
      this.draw();
    }
    // a hoof's contact point (model space, the toe) for leg n at its phase
    foot(n, dt) {
      const Lg = this.legs[n], J = DJ[n[0]], duty = 0.7, p = frac(this.ph + DPH[n]), ex = duty * this.L * this.amp, cx = J.toe[0] + (n[1] === 'N' ? 0.015 : -0.015) * (1 - this.amp);
      const gy = (wx) => this.G(wx) - this.G(this.X);
      if (p < duty) {
        const u = p / duty; let x = cx + ex * (0.5 - u);
        if (Lg.anch === null) { Lg.anch = this.X + x + Lg.off; if (!Lg.down && this.amp > 0.25) this.stepped = n; Lg.down = true; }
        let px = Lg.anch - this.X; const e = px - x;
        if (abs(e) > 0.1) { px = x + Math.sign(e) * 0.1; Lg.anch = this.X + px; }
        Lg.off = px - x; Lg.u = u;
        Lg.x = px; Lg.y = gy(this.X + px) + J.toe[1]; Lg.air = 0; Lg.bo = sstep(0.72, 1, u) * this.amp;   // break-over: the heel rises as the toe pushes off
        Lg.lx = Lg.x; Lg.ly = Lg.y;
        return Lg;
      }
      if (Lg.anch !== null) { Lg.off = (Lg.anch - this.X) - (cx + ex * -0.5); Lg.anch = null; Lg.down = false; }
      Lg.off *= Math.exp(-dt * 9);
      const u = (p - duty) / (1 - duty), e = sm(u), x0 = cx - ex * 0.5, x1 = cx + ex * 0.5, m = -ex / duty * (1 - duty) * 0.5;
      const x = herm(x0, x1, m, m, u) + Lg.off * (1 - e), y0 = Lg.ly, y1 = gy(this.X + x1) + J.toe[1];
      const lift = (n[0] === 'f' ? 0.15 : 0.12) * this.amp * Math.pow(sin(PI * u), n[0] === 'f' ? 0.7 : 0.9);
      Lg.x = x; Lg.y = lerp(y0, y1, sstep(0.05, 0.85, u)) + lift; Lg.air = sin(PI * u); Lg.u = u; Lg.bo = 0;
      Lg.flex = (n[0] === 'f' ? 1.35 : 0.85) * Math.pow(sin(PI * Math.min(1, u * 1.12)), 0.8) * this.amp;
      return Lg;
    }
    pose(dt) {
      const R = this.rig, K = this.K, st = this.st, t = this.t, amp = this.amp, ph = this.ph;
      R.begin();
      const ftoe = {}; for (const n of ['hN', 'fN', 'hF', 'fF']) ftoe[n] = this.foot(n, dt);
      // the body follows the ground under its fore and hind feet: pitched with the slope, lowest as each fore hoof lands
      const gy = (wx) => this.G(wx) - this.G(this.X);
      const gH = gy(this.X + DJ.h.toe[0]), gF = gy(this.X + DJ.f.toe[0]);
      const pitchT = Math.atan2(gF - gH, DJ.f.toe[0] - DJ.h.toe[0]);
      st.pitch = lerp(st.pitch, pitchT, ease(dt || 0.016, 7));
      const w2 = TAU2(ph), bob = -0.016 * amp * cos(w2) - 0.004 * amp * cos(w2 * 0.5 + 0.6), roll = 0.04 * amp * sin(TAU1(ph));
      const br = sin(t * 1.7) * 0.004 * (1 - amp), sk = st.shake < 1 ? sin(PI * st.shake) : 0;
      const pitch = st.pitch + 0.012 * amp * sin(w2 + 0.9) - 0.04 * st.graze;
      const root = [R0[0], R0[1] + lerp(gH, gF, (R0[0] - DJ.h.toe[0]) / (DJ.f.toe[0] - DJ.h.toe[0])) + bob + br - 0.03 * st.graze];
      // the body never rides higher than its planted legs reach (sinks over a few frames, never in one)
      const bodyQ = qm(qz(pitch), qx(roll + 0.06 * sk * sin(st.shake * 40)));
      const rp = (p) => { const c = cos(pitch), s2 = sin(pitch), dx = p[0] - R0[0], dy = p[1] - R0[1]; return [root[0] + dx * c - dy * s2, root[1] + dx * s2 + dy * c]; };
      let dropT = 0;
      for (const n of ['hN', 'fN', 'hF', 'fF']) { const J = DJ[n[0]], sh = rp(J.sh), Lg = ftoe[n], fe = [Lg.x - K[n[0]].pv[0], Lg.y - K[n[0]].pv[1]], reach = (K[n[0]].l1 + K[n[0]].l2) * 0.995, d = Math.hypot(fe[0] - sh[0], fe[1] - sh[1]); if (d > reach) dropT = Math.min(dropT, -(d - reach) * (Lg.air > 0.2 ? 0.2 : 1)); }
      this.drop = lerp(this.drop, dropT, ease(dt || 0.016, dropT < this.drop ? 14 : 8));
      root[1] += this.drop;
      R.rootPos.set(root[0], root[1], 0); R.rot(R.rootB.name, bodyQ);   // (the root bone: 'body' in Blender, renamed by the loader beside the mesh of the same name)
      // ---- legs: the toe on its contact, the pastern at its angle (flat on the stone, rolled over at break-over, folded back in the swing)
      for (const n of ['hF', 'fF', 'hN', 'fN']) {
        const k = K[n[0]], Lg = ftoe[n], front = n[0] === 'f';
        const sh = R.pos(n + 'u', new THREE.Vector3());
        const slopeA = Math.atan2(gy(this.X + Lg.x + 0.1) - gy(this.X + Lg.x - 0.1), 0.2) * (1 - Lg.air);
        const pa = k.af + slopeA - (Lg.bo || 0) * 0.55 - (Lg.flex || 0) * (Lg.air > 0 ? 1 : 0);
        const fe = [Lg.x - cos(pa) * k.lp, Lg.y - sin(pa) * k.lp];
        const j = ik(sh.x, sh.y, fe[0], fe[1], k.l1, k.l2, front ? 1 : -1);
        R.rot(n + 'u', qz(Math.atan2(j[1] - sh.y, j[0] - sh.x) - k.au));
        R.rot(n + 'l', qz(Math.atan2(j[3] - j[1], j[2] - j[0]) - k.al));
        R.rot(n + 'f', qz(pa - k.af));
      }
      // ---- neck and head: a nod with each fore step, down to the grass, round to the rider (toward the camera), a bray
      const bu = st.bray < 1 ? sin(PI * st.bray) : 0, gz = sm(st.graze), tu = sm(st.turn);
      const nod = 0.06 * amp * sin(w2 + 1.6) + sin(t * 0.6) * 0.015 * (1 - amp) + 0.05 * st.chew * sin(t * 9) * (1 - gz);
      // (each a world-space turn from the rest pose: grazing brings the neck right down, the head nearly vertical, the muzzle in the flowers)
      const n1 = pitch - 1.6 * gz - 0.05 * amp + nod * 0.6 + 0.25 * bu - 0.1 * tu, n2 = pitch - 1.76 * gz - 0.05 * amp + nod * 0.8 + 0.3 * bu - 0.2 * tu, hd = pitch - 0.84 * gz + nod + 0.06 * st.chew * sin(t * 11) - 0.3 * bu + 0.15 * tu;
      const yaw1 = -0.75 * tu, yaw2 = -1.45 * tu;   // (negative: round toward the camera, to the rider's near knee)
      R.rot('neck1', qm(qy(yaw1 * 0.4), qz(n1))); R.rot('neck2', qm(qy(yaw1), qz(n2)));
      const hq = qm(qy(yaw1 + yaw2), qm(qz(hd), qx(-0.25 * tu))); R.rot('head', hq);
      // ears: flick on their own, one forward to the flute ahead, back to the rider, flat back to bray, droop to graze
      const E = st.ears, fl = (e) => sin(e.v * e.v * 9) * 0.35 * e.v;
      const eN = 0.15 * st.look - 0.5 * bu + 0.3 * gz + fl(E[0]) + sin(t * 1.3) * 0.04, eF = -0.25 * st.look - 0.5 * bu + 0.3 * gz + fl(E[1]) + sin(t * 1.1 + 1) * 0.04;
      R.rot('earN', qm(hq, qm(qz(-eN), qx(0.12 + 0.2 * gz)))); R.rot('earF', qm(hq, qm(qz(-eF), qx(-0.12 - 0.2 * gz))));
      // tail: swings with the walk, swishes now and then, flicks with a shake
      const sw = st.swish.u < 1 ? sin(PI * st.swish.u) * sin(st.swish.u * 14) : 0;
      const tx = 0.12 * amp * sin(TAU1(ph) + 1.2) + 0.5 * sw + 0.4 * sk * sin(st.shake * 30);
      R.rot('tail', qm(bodyQ, qm(qx(tx), qz(0.04 * amp * sin(w2 + 2) + 0.12 * sw)))); R.rot('tail2', qm(bodyQ, qm(qx(tx * 1.6), qz(0.08 * amp * sin(w2 + 2.6) + 0.18 * sw))));
      R.apply();
      // where the rider sits, his stirrup, the halter's ring and the muzzle (model space)
      const bp = (p, out) => { const q = rp(p); out[0] = q[0]; out[1] = q[1]; return out; };
      bp(SEAT, this.seat); bp(STIR, this.stir); this.pitch = pitch;
      const hdp = (p, out) => { const v = new THREE.Vector3(p[0], p[1], 0).sub(R.rest('head')).applyQuaternion(hq).add(R.pos('head', new THREE.Vector3())); out[0] = v.x; out[1] = v.y; out[2] = v.z; return out; };
      hdp(RING, this.ring); hdp(CHEEK, this.cheek); hdp(MUZ, this.muz);
      this.toes = ftoe;
    }
  };
}
const TAU1 = (p) => 2 * PI * p, TAU2 = (p) => 4 * PI * p;
// the bird frames: [ax, ay of the beak tip, frame px w, h] (measured on the cut art), so every frame hangs from the same point
const BF = {"hb0": [0.992, 0.81, 382, 358], "hb1": [0.993, 0.97, 420, 298], "hb2": [0.827, 0.97, 347, 298], "hb3": [0.83, 0.973, 347, 298], "hb4": [0.992, 0.923, 397, 313], "hb5": [0.992, 0.81, 382, 357],
  "sb0": [0.997, 0.469, 295, 327], "sb1": [0.993, 0.487, 296, 314], "sb2": [0.997, 0.686, 318, 180], "sb3": [0.997, 0.857, 324, 256], "sb4": [0.994, 0.473, 323, 259], "sb5": [0.997, 0.769, 337, 156], "sb6": [0.994, 0.742, 340, 149]};
// a bird frame set at x, y (the beak tip), scaled so the reference frame (hb0 / sb0) is h0 m tall
function birdSet(L, i, W, n, x, y, z, h0, ref, o = {}) { const b = BF[n], r = BF[ref], h = h0 * b[3] / r[3], fl = !!o.flip;
  L.s.set(i, W.F(n), x, y, z, h, { ax: fl ? 1 - b[0] : b[0], ay: b[1], flip: fl, root: 0, alpha: o.alpha === undefined ? 1 : o.alpha, rot: o.rot || 0 }); }

// ------------------------------------------------------------------ the guide: his own model (Tripo + Blender, artgen/char3d/machu/bl_mc_guide2.py),
// a grown man 2.1 m to the top of his hat. Posed here every frame: the legs walk with planted feet on the trail and its steps; the
// forearms, the hands and the siku are one rigid part ('arms', modelled in the playing pose: the hands can never miss the pipes),
// swayed with his head while he plays and lowered to his chest when he stops; the poncho is part of the torso (it cannot tear)
const GF = [-0.85, 0.95, -0.1, 2.3], GSS = 240;
function guide2Class(C3) {
  const Q = () => new THREE.Quaternion(), V = () => new THREE.Vector3();
  const AX = new THREE.Vector3(1, 0, 0), AY = new THREE.Vector3(0, 1, 0), AZ = new THREE.Vector3(0, 0, 1);
  const qz = (a) => Q().setFromAxisAngle(AZ, a), qy = (a) => Q().setFromAxisAngle(AY, a), qx = (a) => Q().setFromAxisAngle(AX, a), qm = (a, b) => Q().multiplyQuaternions(a, b);
  const ik = (ax, ay, bx, by, l1, l2, bend) => {
    let dx = bx - ax, dy = by - ay, d = Math.hypot(dx, dy) || 1e-4; const mx = l1 + l2 - 1e-4, mn = abs(l1 - l2) + 1e-4;
    if (d > mx) { dx *= mx / d; dy *= mx / d; d = mx; } else if (d < mn) { dx *= mn / d; dy *= mn / d; d = mn; }
    const a = (l1 * l1 - l2 * l2 + d * d) / (2 * d), hh = Math.sqrt(Math.max(0, l1 * l1 - a * a));
    return [ax + dx * a / d + (-dy / d) * hh * bend, ay + dy * a / d + (dx / d) * hh * bend, ax + dx, ay + dy];
  };
  const herm = (a, b, ma, mb, t) => { const t2 = t * t, t3 = t2 * t; return (2 * t3 - 3 * t2 + 1) * a + (t3 - 2 * t2 + t) * ma + (-2 * t3 + 3 * t2) * b + (t3 - t2) * mb; };
  return class Guide3D extends C3.Actor3D {
    constructor(src) {
      super();
      this.setup(src, Math.round((GF[1] - GF[0]) * GSS / 2) * 2, Math.round((GF[3] - GF[2]) * GSS), GSS, Math.round(-GF[0] * GSS), Math.round(GF[3] * GSS));
      this.setPivot(0, 0);
      const R = this.rig, K = this.K = {};
      for (const s of ['L', 'R']) { const h = R.rest('thigh_' + s), k = R.rest('shin_' + s), a = R.rest('foot_' + s);
        K[s] = { l1: Math.hypot(k.x - h.x, k.y - h.y), l2: Math.hypot(a.x - k.x, a.y - k.y), au: Math.atan2(k.y - h.y, k.x - h.x), al: Math.atan2(a.y - k.y, a.x - k.x), ax: a.x, ay: a.y }; }
      this.hip0 = R.rest(R.rootB.name).y; this.reach = K.R.l1 + K.R.l2 + (R.rest('thigh_R').y - this.hip0);
      this.legs = { R: { anch: null, off: 0, ly: 0, y: 0 }, L: { anch: null, off: 0, ly: 0, y: 0 } };
      this.t = 0; this.ph = 0.1; this.od = 0; this.v = 0; this.amp = 0; this.L = 1; this.drop = 0; this.play = 0; this.low = 1; this.kn = 0; this.tc = 0; this.lk = 0; this.fc = 1;
      this.waist = [0, 1]; this.ank = { L: [0, 0], R: [0, 0] }; this.G = () => 0;
      this.update({ dt: 0, v: 0, G: () => 0 });
    }
    // s: {dt, v (m/s, along his facing), face (+1/-1: a change resets the planted feet), G (ground height at a model-space x, 0 under him),
    //     play (0..1: the siku at his lips; 0 lowers it to his chest), kneel (0..1), toCam (0..1: chest and head turned toward us), look (-1..1)}
    update(s) {
      const dt = s.dt || 0, v = Math.max(0, s.v || 0); this.t += dt; this.G = s.G || this.G;
      if ((s.face || 1) !== this.fc) { this.fc = s.face || 1; this.legs.R.anch = this.legs.L.anch = null; this.legs.R.off = this.legs.L.off = 0; }
      this.v = lerp(this.v, v, ease(dt, 8)); this.od += v * dt;
      this.amp = lerp(this.amp, sstep(0.05, 0.45, v), ease(dt, v > this.amp ? 6 : 5));
      // a calm upright walk: about 0.55 m a step, a little longer when he hurries
      this.L = 1.0 + 0.16 * Math.min(this.v, 1.8);
      this.ph += dt * v / (this.L * Math.max(this.amp, 0.25));
      if (this.amp < 0.04) this.ph = lerp(this.ph, Math.round(this.ph * 2) / 2 + 0.1, ease(dt, 2));
      this.play = lerp(this.play, clamp(+s.play || 0, 0, 1), ease(dt, 3.5)); this.kn = lerp(this.kn, clamp(+s.kneel || 0, 0, 1), ease(dt, 4));
      this.tc = lerp(this.tc, clamp(+s.toCam || 0, 0, 1), ease(dt, 2.5)); this.lk = lerp(this.lk, clamp(+s.look || 0, -1, 1), ease(dt, 3));
      this.pose(dt || 0.016);
      this.draw();
    }
    // the ankle of leg s at this phase (model space), from where its sole stands on the ground
    foot(s, dt) {
      const Lg = this.legs[s], k = this.K[s], duty = 0.62, p = frac(this.ph + (s === 'R' ? 0 : 0.5)), ex = duty * this.L * this.amp * 0.5, cx = k.ax + 0.03;
      const gy = this.G;
      if (p < duty) {
        const u = p / duty, x = cx + ex * (0.5 - u);
        if (Lg.anch === null) Lg.anch = this.od + x + Lg.off;
        let px = Lg.anch - this.od; const e = px - x; if (abs(e) > 0.08) { px = x + Math.sign(e) * 0.08; Lg.anch = this.od + px; }
        Lg.off = px - x;
        // heel-off at the end of the stance: the foot rolls over the toe
        const roll = sstep(0.72, 1, u) * this.amp * 0.45, sl = Math.atan2(gy(px + 0.12) - gy(px - 0.08), 0.2);
        Lg.x = px; Lg.y = gy(px) + k.ay + 0.2 * sin(roll); Lg.a = -sl * 0.8 + roll; Lg.air = 0; Lg.ly = Lg.y;
        return Lg;
      }
      if (Lg.anch !== null) { Lg.off = (Lg.anch - this.od) - (cx - ex * 0.5); Lg.anch = null; }
      Lg.off *= Math.exp(-dt * 9);
      const u = (p - duty) / (1 - duty), e = sm(u), x0 = cx - ex * 0.5, x1 = cx + ex * 0.5, m = -ex / duty * (1 - duty) * 0.5;
      const x = herm(x0, x1, m, m, u) + Lg.off * (1 - e), y1 = gy(x1) + k.ay;
      Lg.x = x; Lg.y = lerp(Lg.ly, y1, sstep(0.05, 0.85, u)) + 0.1 * this.amp * Math.pow(sin(PI * u), 0.8);
      // the toe hangs in the swing, the heel comes down first
      Lg.a = lerp(0.35 * this.amp, -0.12 * this.amp, sstep(0.2, 0.9, u)); Lg.air = sin(PI * u);
      return Lg;
    }
    pose(dt) {
      const R = this.rig, K = this.K, t = this.t, amp = this.amp, ph = this.ph, gy = this.G;
      R.begin();
      const fR = this.foot('R', dt), fL = this.foot('L', dt);
      // the hips over the feet, a little bob with each step, never higher than the planted legs reach (and down for a kneel)
      const w2 = 4 * PI * ph, bob = -0.014 * amp * cos(w2), g0 = (gy(-0.1) + gy(0.05)) * 0.5;
      let hy = this.hip0 - 0.012 + g0 + bob - 0.42 * sm(this.kn);
      const hx = -0.04 + 0.02 * amp;
      for (const f of [fR, fL]) { const dx = f.x - hx, lim = f.y + Math.sqrt(Math.max(1e-4, (this.reach * 0.985) ** 2 - dx * dx)); hy = Math.min(hy, lim + 0.004); }
      this.drop = lerp(this.drop || hy, hy, ease(dt, 14)); hy = this.drop;
      const sl = Math.atan2(gy(0.4) - gy(-0.4), 0.8);
      R.rootPos.set(hx, hy, 0);
      R.rot(R.rootB.name, qm(qy(0.07 * amp * sin(2 * PI * ph)), qz(-0.02 * amp * cos(w2))));
      for (const s of ['R', 'L']) {
        const k = K[s], f = s === 'R' ? fR : fL, h = R.pos('thigh_' + s, V());
        const a = ik(h.x, h.y, f.x, f.y, k.l1, k.l2, 1), b = ik(h.x, h.y, f.x, f.y, k.l1, k.l2, -1), j = a[0] > b[0] ? a : b;   // (the knee bends forward)
        R.rot('thigh_' + s, qz(Math.atan2(j[1] - h.y, j[0] - h.x) - k.au)); R.rot('shin_' + s, qz(Math.atan2(j[3] - j[1], j[2] - j[0]) - k.al)); R.rot('foot_' + s, qz(-f.a));
        this.ank[s][0] = f.x; this.ank[s][1] = f.y;
      }
      // upright: a touch forward going uphill; the chest and head turned a little toward us so his face and the siku read
      const lean = -0.03 - 0.12 * clamp(sl, 0, 0.6) - 0.25 * sm(this.kn), tw = -0.5 * this.tc, pl = sm(this.play);
      R.rot('spine', qm(qy(tw * 0.4), qz(lean * 0.6))); R.rot('chest', qm(qy(tw), qz(lean)));
      // playing: head and siku sway together as one (he breathes into the pipes); not playing: the head is free to look about
      const sw = qm(qy(tw + 0.05 * sin(t * 0.9) * pl + 0.5 * this.lk * (1 - pl)), qm(qz(lean + 0.04 * sin(t * 1.3) * pl - 0.06 * (1 - pl) * sm(this.kn)), qx(0.035 * sin(t * 0.8) * pl)));
      R.rot('head', sw); R.rot('neck', qm(qy(tw), qz(lean)));
      R.rot('arms', qm(qm(qy(tw), qz(lean + 0.04 * sin(t * 1.3) * pl)), qz(-0.62 * (1 - pl))));
      // the siku turns about the shoulders and the head about the neck: with a big turn toward us the pipes would leave his lips (round 4:
      // at his chin in the tune for Moss). While he plays, the arms part is shifted so the pipes' top stays exactly on his lower lip
      if (pl > 0.01) {
        const S0 = V().set(0.13, 1.84, 0), A = R.pos('arms', V()), Hd = R.pos('head', V());
        const sA = V().copy(S0).sub(R.rest('arms')).applyQuaternion(R.b.arms.D).add(A), sH = V().copy(S0).sub(R.rest('head')).applyQuaternion(R.b.head.D).add(Hd);
        R.shift('arms', (sH.x - sA.x) * pl, (sH.y - sA.y) * pl, (sH.z - sA.z) * pl); this.lipGap = sA.distanceTo(sH);
      }
      this.pivot.rotation.y = -0.1 * this.tc;
      R.apply();
      const w = R.pos(R.rootB.name, V()); this.waist[0] = w.x + 0.04; this.waist[1] = w.y + 0.05;
    }
  };
}
let SRC = null;
async function loadRigs(W) {
  let C3; try { C3 = await import('./chars3d.js'); } catch (e) { console.warn('machu: chars3d missing', e); return null; }
  if (!C3.ART3D.renderer) C3.ART3D.renderer = W.gfx.r;
  if (!SRC) {
    const { GLTFLoader } = await import('../vendor/GLTFLoader.js');
    const get = async (u) => { for (let i = 0; i < 5; i++) { try { return await new GLTFLoader().loadAsync(u + (i ? '?r=' + i : '')); } catch (e) { await new Promise((r) => setTimeout(r, 300 * (i + 1))); } } return null; };
    const [d, gd, ll] = await Promise.all([get('art/machu/donkey.glb'), get('art/machu/guide2.glb'), get('art/machu/llama.glb')]);
    if (!d || !gd || !ll) { console.warn('machu: rigs missing'); return null; }
    SRC = { donkey: C3.prep3D(d), guide: C3.prep3D(gd), llama: C3.prep3D(ll) };
  }
  return { C3, src: SRC };
}

// ------------------------------------------------------------------ painted people and animals: poses of one figure, lined up by their feet.
// A pose change is one opaque painting: a little dip, the painting swapped at the bottom of it, a spring back (never two crossfading)
const REF = { pp0: ['pp0', 1.5], pp1: ['pp0', 1.5], pp2: ['pp2', 1.62], pp3: ['pp3', 1.6], pp4: ['pp3', 1.6], pp5: ['pp3', 1.6], pp6: ['pp6', 1.18], pp7: ['pp7', 1.3],
  ow1: ['ow1', 1.45], pk0: ['pk0', 1.75], pk1: ['pk1', 1.75], by0: ['by0', 1.15], by1: ['by1', 1.15], hk0: ['hk0', 1.62], hk1: ['hk0', 1.62],
  lm0: ['lm0', 1.72], lm1: ['lm0', 1.72], lm2: ['lm0', 1.72], lm3: ['lm0', 1.72], lm8: ['lm0', 1.72], lm4: ['lm4', 0.98], lm5: ['lm4', 0.98], lm6: ['lm4', 0.98], lm7: ['lm4', 0.98] };
function H(W, n) { const m = W.man.meta[n], r = REF[n]; if (!m || !r) return 1; return m.oh * r[1] / W.man.meta[r[0]].oh; }
class Fig {
  constructor(W, L, poses, x, y, o = {}) {
    this.W = W; this.L = L; this.x = x; this.y = y; this.o = o; this.k = 0; this.vis = 0; this.flip = !!o.flip; this.poses = poses; this.t = 0; this.ht = 9; this.path = []; this.a = 1; this.dy = 0; this.lean = 0;
    if (o.shadow !== false) { const w0 = Math.min(2.4, H(W, poses[0]) * W.F(poses[0]).aspect * 0.7); this.sh = [L.put('shadow', x, y + 0.02, 0.12, { w: w0, ay: 0.5, mode: 3, alpha: 0.4 }), L.put('shadow', x, y + 0.012, 0.05, { w: w0 * 0.5, ay: 0.5, mode: 3, alpha: 0.4 })]; }
    this.ids = poses.map((n, i) => { const m = W.man.meta[n], foot = m ? m.foot : 0.5; return L.put(n, x, y, H(W, n), { ax: this.flip ? 1 - foot : foot, ay: 0, flip: this.flip, root: 0.02, alpha: i ? 0 : 1, bright: o.bright || 1 }); });
    this.ph = Math.random() * 6;
    W.ticks.push((S, dt) => this.step(dt));
  }
  set(k) { k = clamp(k, 0, this.poses.length - 1); if (k === this.k) return; this.k = k; this.ht = 0; this.path = [k]; }
  step(dt) {
    this.t += dt; this.ht += dt;
    if (this.path.length && this.ht > 0.09) { this.L.s.look(this.ids[this.vis], 0); this.vis = this.path.shift(); this.L.s.look(this.ids[this.vis], this.a); }
    const n = this.poses[this.vis], h = H(this.W, n), w = h * this.W.F(n).aspect, br = this.o.still ? 0 : 0.006 * sin(this.t * 1.5 + this.ph);
    const sc = this.ht < 0.09 ? 1 - 0.07 * sm(this.ht / 0.09) : this.ht < 0.8 ? 1 - 0.07 * Math.exp(-(this.ht - 0.09) * 8) * cos((this.ht - 0.09) * 18) : 1;
    this.L.s.size(this.ids[this.vis], w * (1 + br * 0.3), h * (sc + br)); this.L.s.move(this.ids[this.vis], this.x, this.y + this.dy); this.L.s.rot(this.ids[this.vis], this.lean);
  }
  alpha(a) { this.a = a; this.ids.forEach((id, j) => this.L.s.look(id, j === this.vis ? a : 0)); if (this.sh) for (const i of this.sh) this.L.s.look(i, 0.4 * a); }
  place(x, y, face) {
    this.x = x; this.y = y; const fl = face !== undefined ? face < 0 : this.flip;
    if (fl !== this.flip) this.ids.forEach((id, i) => { const n = this.poses[i], m = this.W.man.meta[n], foot = m ? m.foot : 0.5; this.L.s.frame(id, this.W.F(n), fl); this.L.s.aSize[id * 4 + 2] = fl ? 1 - foot : foot; this.L.s.at[1].needsUpdate = true; });
    this.flip = fl; if (this.sh) { this.L.s.move(this.sh[0], x, y + 0.02); this.L.s.move(this.sh[1], x, y + 0.012); }
  }
  // a point on the current painting (u across from its left edge as painted, v down from its top), in the world
  pt(u, v) { const n = this.poses[this.vis], h = H(this.W, n), w = h * this.W.F(n).aspect, m = this.W.man.meta[n], foot = m ? m.foot : 0.5; return [this.x + (this.flip ? -1 : 1) * (u - foot) * w, this.y + (1 - v) * h]; }
}

// a rope or a rein: a painted braid laid in short segments along a sagging curve between two points
class Rope {
  constructor(L, name, n, th) { this.L = L; this.f = L.fr(name); this.n = n; this.th = th; this.ids = []; for (let i = 0; i < n; i++) this.ids.push(L.put(name, 0, -99, th, { ax: 0, ay: 0.5, alpha: 0, root: 0 })); this.on = 0; }
  set(x0, y0, x1, y1, sag, z, a = 1) {
    const n = this.n, P = [];
    for (let i = 0; i <= n; i++) { const u = i / n; P.push([lerp(x0, x1, u), lerp(y0, y1, u) - sag * 4 * u * (1 - u)]); }
    for (let i = 0; i < n; i++) { const a0 = P[i], b0 = P[i + 1], l = Math.hypot(b0[0] - a0[0], b0[1] - a0[1]) * 1.06; this.L.s.set(this.ids[i], this.f, a0[0], a0[1], z, this.th, { w: l, ax: 0, ay: 0.5, rot: Math.atan2(b0[1] - a0[1], b0[0] - a0[0]), alpha: a, root: 0 }); }
  }
  hide() { for (const i of this.ids) this.L.s.look(i, 0); }
}

// ------------------------------------------------------------------ sounds
const sfx = (n, o) => { try { audio.sfx(n, o); } catch (e) { /* not loaded yet */ } };

// ------------------------------------------------------------------ build
async function machuBuild(W) {
  const R = W.R, rnd = (a, b) => a + R() * (b - a);
  Object.assign(M, { W, S: null, ride: false, mount: null, dis: null, sig: 0, sigT: -1, cloud: 0, mom: 0, momDX: 0 });
  W.camIn = null; W.dogIn = null;
  await W.loadArt('machu');
  W.common();
  const rigs = loadRigs(W);                       // the two models load while the scene is put together
  // ---- page 1: plants, foreground, small things
  for (let i = 0; i < 12; i++) W.art('pl' + i, 300, { leaf: [0, 1, 2, 3, 4, 5, 6, 9, 10].includes(i) ? -0.4 : undefined });
  for (let i = 0; i < 6; i++) W.art('fg' + i, 0, { scale: 0.3, as: 'fg' + i + 'f', leaf: -0.5 });
  for (const n of ['tea', 'bag', 'stone', 'sign', 'potato', 'blanket', 'jug', 'hat']) W.art(n, 180);
  bits(W);
  W.art('rope', 0); W.art('rein', 0);
  if (W.imgs.sv0) { for (let i = 0; i < 8; i++) if (W.imgs['sv' + i]) W.art('sv' + i, 150); } else for (let i = 0; i < 8; i++) if (W.imgs['st' + i]) W.art('st' + i, 150);
  for (let i = 0; i < 9; i++) W.art('bd' + i, i === 5 || i === 6 ? 300 : 150);
  // (round 14) a six-frame hummingbird hover and a seven-frame songbird flap, painted (raw/mc_birds3.png)
  if (W.imgs.hb0) { for (let i = 0; i < 6; i++) W.art('hb' + i, 110); for (let i = 0; i < 7; i++) W.art('sb' + i, 96); }
  W.def('mote', 32, 32, (c, w, h) => PT.softDot(c, w, h, '#fff2c8', 1));
  W.def('glowS', 128, 128, (c, w, h) => PT.glow(c, w, h, '#ffe2b0'));
  await W.breathe();
  // ---- page 2: trees, stonework, the gate, the terraces
  for (let i = 0; i < 6; i++) W.art('tr' + i, 900, { page: 2, leaf: 0.45 });
  for (let i = 0; i < 6; i++) W.art('wl' + i, 520, { page: 2 });
  W.art('gate', 900, { page: 2 });
  for (let i = 0; i < 6; i++) W.art('te' + i, i < 2 ? 300 : 420, { page: 2 });
  await W.breathe();
  // ---- page 3: the lost city, clouds, far ridges
  W.art('citadel', 1500, { page: 3 });
  for (let i = 0; i < 11; i++) W.art('cl' + i, i === 5 || i === 6 ? 300 : i >= 8 && i <= 9 ? 100 : 420, { page: 3 });
  for (let i = 0; i < 4; i++) W.art('rg' + i, 0, { page: 3 });
  for (let i = 0; i < 3; i++) if (W.imgs['ve' + i]) W.art('ve' + i, 220, { page: 5, leaf: -0.3 });
  // page 5 also: the farmed terraces (crop rows, storehouses, a woman hoeing, alpacas), the cairn in the cloud, the near-lens orchids and ferns
  if (W.imgs.t20) { W.art('t20', 240, { page: 5 }); W.art('t21', 240, { page: 5 }); W.art('t22', 220, { page: 5 }); W.art('t23', 260, { page: 5 }); W.art('t24', 260, { page: 5 }); W.art('t26', 260, { page: 5 }); W.art('t27', 200, { page: 5 }); }
  if (W.imgs.cairn) { W.art('cairn', 520, { page: 5 }); W.art('orch', 460, { page: 5, leaf: -0.35 }); }
  for (const i of [0, 1, 3, 5]) W.art('fg' + i, 0, { scale: 0.3, as: 'fg' + i + 'n', leaf: -0.5, page: 5 });
  await W.breathe();
  // ---- page 4: people, llamas, the flute
  for (const n of ['pp0', 'pp1', 'pp2', 'pp3', 'pp4', 'pp5', 'pp6', 'pp7']) W.art(n, 340, { page: 4 });
  for (let i = 0; i < 9; i++) W.art('lm' + i, 320, { page: 4 });
  W.art('flute', 0, { page: 4 }); W.art('carrot', 180, { page: 4 }); W.art('bag', 200, { page: 4, as: 'bag4' });
  for (const n of ['ow0', 'ow1', 'pk0', 'pk1', 'by0', 'by1', 'hk0', 'hk1']) if (W.imgs[n]) W.art(n, 320, { page: 4 });
  await W.breathe();
  const F = (n) => W.F(n), asp = (n) => F(n).aspect;

  // ================================================================ the sky: cloud forest valleys at dawn; above the clouds once through the gate
  W.backdrop({ a: W.tex.back, b: W.tex.back2, aspect: W.man.back.back[0] / W.man.back.back[1], sun: [0.86, 0.66], zoom: 1.08, vo: 0.03, sky: [0.66, 0.98, 0.004, 0.008], haze: [0.34, 0.5, 0.3, 0] });
  W.toFront();
  const ridge = (z, fn, top, bot, fog, o = {}) => W.ridge({ z, fn, top: v3(top), bot: v3(bot), gradH: 8, fog, grain: 0.06, ns: 0.03, gtex: W.tex.soil, gtexS: 0.05, gdark: 0.5, edge: 0.3, ...o });
  const strip = (L, name, x0, x1, h, yFn, o = {}) => { let k = 0; const w = h * asp(name); for (let x = x0; x < x1; k++) { L.put(name, x + w / 2, yFn(x + w / 2) - h * (o.sink || 0.1), h * (0.96 + R() * 0.08), { flip: k % 2 === 1, root: o.root || 0.05, bright: (o.bright || 1) * (0.94 + R() * 0.1) }); x += w * (o.step || 0.72); } };
  const MI = [];
  const mist = (z, y0, y1, o) => { const m = W.mist(z, y0, y1, o); m.a0 = o.alpha; MI.push(m); return m; };

  // ---------------- the lost city and its peak, far across the valley (hidden in the cloud until the gate)
  const CIT = { x: SIGX + 34, z: -150, h: 56 };
  const citL = W.layer(CIT.z, { fog: 0.12, cap: 4, dynamic: true, page: 3 });
  CIT.i = citL.put('citadel', CIT.x, -999, CIT.h, { root: 0, bright: 1.0, alpha: 0 });
  // the valley's own cloud sea round the city's foot
  // the cloud sea round the city's foot (kept under it on screen, as the city is: see the tick)
  const SEA = { L: W.layer(CIT.z + 6, { fog: 0.05, cap: 12, dynamic: true, page: 3 }), it: [] };
  for (let k = 0; k < 9; k++) SEA.it.push({ i: SEA.L.put(['cl7', 'cl10', 'cl5', 'cl6', 'cl10'][k % 5], 0, -999, 1, { ax: 0.5, ay: 0.25, flip: k % 2 === 1, root: 0, alpha: 0, bright: 1.03 }), u: (k + 0.5) / 9 + (R() - 0.5) * 0.05, s: 0.55 + R() * 0.3, n: ['cl7', 'cl10', 'cl5', 'cl6', 'cl10'][k % 5] });
  mist(-128, -4, 22, { alpha: 0.32, scale: 0.008, speed: 0.004, glow: 0.6, range: [-60, LEN + 140] });
  // ---------------- far ranges and the cloud forest across the valley
  // (round 14, owner: feel high up; fewer, cleaner layers) no far forest strips any more: the painted panorama of peaks and valleys
  // (back.jpg) is the view, with a sea of cloud far below the trail drifting in the valleys
  { const L = W.layer(-62, { fog: 0.06, cap: 100, page: 3, bright: 1.04 }); let k = 0;
    for (let x = 17; x < CLOUD0 + 30; x += rnd(3.8, 5.8), k++) { const n = ['cl5', 'cl6', 'cl8', 'cl9', 'cl5'][k % 5], h = n === 'cl8' || n === 'cl9' ? rnd(1.2, 1.8) : rnd(3.5, 5.5);
      L.put(n, x, base(x) * 0.55 - 9.4 + rnd(-0.5, 0.5) - h * 0.35, h, { root: 0, flip: R() < 0.5, ax: 0.5, ay: 0 }); } }
  // the far terraces under the city's side, seen once the cloud has gone
  // ---------------- the clouds that hide the city until the gate: a wall of cloud across the valley, and the white we ride into
  const CW = { L: W.layer(-40, { fog: 0.05, cap: 40, dynamic: true, page: 3 }), it: [] };
  for (let k = 0; k < 22; k++) { const x = SIGX - 18 + k * 4.2 + rnd(-1.5, 1.5), y = g(SIGX) - 8 + (k % 3) * 7 + rnd(-2, 2), h = rnd(13, 19), n = ['cl7', 'cl10', 'cl5', 'cl6', 'cl7'][(R() * 5) | 0];
    CW.it.push({ i: CW.L.put(n, x, y, h, { ax: 0.5, ay: 0.3, flip: R() < 0.5, root: 0, bright: 1.04 }), x, y, h, dir: x < SIGX + 30 ? -1 : 1, sp: rnd(0.7, 1.3) }); }
  // two condors soaring in the open sky over the mountains, there the moment the clouds part
  // (round 21, owner: both in the sky at once, up over Huayna Picchu, never on its face, never see-through: no haze, no fade in view)
  // (their heights a wingspan apart: when they pass each other they never merge into one shape)
  // u, v: where each one is on the screen when the clouds part (0..1, y up; vt in a tall frame, under the caption band); dir: the way it glides; sp: its glide speed (screens/s)
  // (at -38: in front of the cloud wall (-40), and made after it, so they are seen solid against the parting cloud, never faint through it)
  const RC = { z: -38, it: [] }; RC.L = W.layer(RC.z, { cap: 3, dynamic: true, fog: 0 });
  for (let k = 0; k < 2; k++) RC.it.push({ i: RC.L.put('bd5', 0, -999, 3.4, { ax: 0.5, ay: 0.5, root: 0, alpha: 0 }), ph: k * 2.3, g: 0, ox: 0, oy: 0, u: [0.11, 0.91][k], v: [0.745, 0.825][k], vt: [0.752, 0.81][k], dir: [1, -1][k], sp: [0.0105, 0.0085][k], s: [1, 0.82][k] });
  const COND = { L: W.layer(-30, { cap: 2, dynamic: true, fog: 0.04 }), x: CONDX + 40, y: g(CONDX) + 14, on: false, t: 0 }; COND.i = COND.L.put('bd5', COND.x, -99, 2.4, { ax: 0.5, ay: 0.5, root: 0, flip: true });
  { const L = W.layer(-34, { fog: 0.18, cap: 12, page: 3 }); strip(L, 'rg3', SIGX - 10, LEN + 40, 6.5, (x) => base(x) - 6.5, { step: 0.8 }); }
  await W.breathe();

  const VEIL = { L: W.layer(-14, { fog: 0, cap: 30, dynamic: true, page: 3 }), it: [] };
  for (let k = 0; k < 22; k++) { const x = CLOUD0 - 10 + k * 3.4 + rnd(-1, 1), h = rnd(7, 10); VEIL.it.push({ i: VEIL.L.put(['cl7', 'cl10', 'cl5'][(R() * 3) | 0], x, g(x) - 3 + rnd(-1, 2), h, { ax: 0.5, ay: 0.3, flip: R() < 0.5, root: 0, alpha: 0, bright: 1.05 }), x }); }
  // ---------------- the cloud forest behind the trail: tall mossy trees, tree ferns, palms, bamboo
  const zB = -9;
  ridge(zB - 0.5, (x) => base(x) * 0.95 - 1.2, '#3c5a3c', '#1e2c22', 0.12, { x0: -40, x1: LEN + 40 });
  { const L = W.layer(zB, { fog: 0.1, cap: 160, page: 2 });
    // (sparse along the opening climb, so the view opens to the peaks between the trunks)
    for (let x = -12; x < LEN + 12; x += x < CLOUD0 ? rnd(8, 14) : rnd(3.2, 6.5)) {
      if (x > GATEX + 1.5) continue;   // (past the gate the city stands over the terraces: nothing tall in front of it)
      const open = x > 100 && x < 214, n = open ? ['tr5', 'tr4', 'tr3'][(R() * 3) | 0] : ['tr0', 'tr1', 'tr2', 'tr3', 'tr4', 'tr0', 'tr2'][(R() * 7) | 0];
      if (open && R() < 0.55) continue;
      const h = { tr0: rnd(11, 14), tr1: rnd(10, 13), tr2: rnd(7, 9), tr3: rnd(10, 13), tr4: rnd(6, 8), tr5: rnd(4.5, 6) }[n];
      L.put(n, x, base(x) * 0.95 - 1.25 - h * 0.02, h, { flip: R() < 0.5, root: 0.05, sway: 0.006, bright: 0.88 + R() * 0.12 }); } }
  // ---------------- the terraces: the walls stepping up behind the path, thatched houses and roofless ruins above, llamas grazing
  // a higher tier behind: grass terraces with round thatched storehouses on them and two alpacas grazing (page 5)
  const FARMS = { hoe: null, alp: null };
  if (W.imgs.t20) {
    // the bank the tier stands on (no pale gap between the tiers), then the run of terraces (ends feathered, overlapping), then its storehouses
    ridge(-6.85, (x) => g(x) + 1.25, '#5d7a42', '#2c3c22', 0.03, { x0: 124, x1: LEN + 30, gtex: W.tex.grass, gtexS: 0.2, edge: 0.06 });
    { const LB = W.layer(-6.75, { cap: 8, fog: 0.03 }); for (const [n, x, h] of [['pl0', 124.6, 1.6], ['pl6', 125.8, 1.9], ['pl4', 127.2, 1.4], ['pl10', 128.4, 1.3]]) LB.put(n, x, g(x) + 0.9, h, { flip: R() < 0.5, root: 0.2, sway: 0.02, bright: 0.9 }); }
    const L = W.layer(-6.6, { cap: 40, page: 5, fog: 0.03 }), huts = [];
    for (let x = 129, k = 0; x < LEN + 12; k++) { const n = k % 3 === 1 ? 't21' : 't22', h = n === 't21' ? 1.35 : 1.25, w = h * asp(n), cx = x + w * 0.5, y = g(cx) + 0.95;
      L.put(n, cx, y, h, { root: 0.03, flip: R() < 0.5, bright: 0.92 });
      // (no storehouses on this tier: they stood in front of the city; the stone houses by the path carry the farm)
      if (k === 3) FARMS.alpY = [cx + 1.2, y + h * 0.8];
      x += w * 0.8; }
    { const LH = W.layer(-6.58, { cap: 48, page: 5, fog: 0.03 }); for (const [n, x, y, h, gy0] of huts) LH.put(n, x, y, h, { root: 0.03, flip: R() < 0.5, contact: 0.6, gy: gy0 }); }
    if (FARMS.alpY) { FARMS.alp = W.layer(-6.55, { cap: 2, dynamic: true, page: 5 }); FARMS.alpI = FARMS.alp.put('t27', FARMS.alpY[0], FARMS.alpY[1], 0.72, { root: 0, contact: 0.7, gy: FARMS.alpY[1] + 0.03 }); }
  }
  // the terraces right behind the path: old walls with grass, rows of potatoes, red and gold quinoa; a woman hoeing her potato row
  { const L2 = W.layer(-5.02, { cap: 30, page: 2 }), L5 = W.imgs.t20 ? W.layer(-5.0, { cap: 30, page: 5 }) : null;
    for (let x = 128, k = 0; x < LEN + 12; k++) {
      const n = !L5 ? ['te0', 'te1'][k % 2] : ['te0', 't20', 't21', 'te1', 't20'][k % 5], h = { te0: 2.2, te1: 2.2, t20: 1.45, t21: 1.55 }[n], w = h * asp(n);
      (n[1] === 'e' ? L2 : L5).put(n, x + w * 0.5, g(x + w * 0.5) - 0.35, h, { root: 0.03, flip: n[1] === 'e' && R() < 0.5 });
      if (n === 't20' && !FARMS.hoeX && L5) { const hx = x + w * 0.62; FARMS.hoeX = hx; FARMS.hoeY = g(x + w * 0.5) - 0.35 + h * 0.6; }
      x += w * 0.82; }
    if (FARMS.hoeX) { FARMS.hoe = W.layer(-4.98, { cap: 2, dynamic: true, page: 5 }); FARMS.hoeI = FARMS.hoe.put('t26', FARMS.hoeX, FARMS.hoeY, 1.05, { root: 0 }); } }
  await W.breathe();

  // ---------------- the bank above the trail: mossy walls, plants, the mid trees
  const zW = -4.6;
  ridge(zW - 0.3, (x) => g(x) + 0.35, '#4a6244', '#24301f', 0.04, { x0: -30, x1: LEN + 30, gtex: W.tex.soil, gtexS: 0.2 });
  const LL = W.layer(-4.6, { cap: 20, dynamic: true, page: 4 });
  // (round 15, owner: llamas floated) they stand on the bank's top behind the path (the ridge at g + 0.35), not against the terrace walls
  const LLS = [new Fig(W, LL, ['lm1', 'lm0'], 136, g(136) + 0.32, { flip: false }), new Fig(W, LL, ['lm8'], 158.5, g(158.5) + 0.32, { flip: true }), new Fig(W, LL, ['lm1', 'lm2'], 183.8, g(183.8) + 0.32, { flip: true })];
  for (const f of LLS) { f.nx = 4 + R() * 5; f.y0 = f.y; }
  { const L = W.layer(zW, { cap: 140, page: 2 });
    for (let x = -10; x < LEN + 10; x += x < CLOUD0 ? rnd(7, 12) : rnd(4.5, 8)) {
      if (abs(x - GATEX) < 5 || x > GATEX + 1.5) continue;
      const n = x < 140 ? ['tr2', 'tr0', 'tr3', 'tr1', 'tr4'][(R() * 5) | 0] : ['tr5', 'tr4'][(R() * 2) | 0], h = { tr0: rnd(9, 11), tr1: rnd(9, 11), tr2: rnd(6, 7.5), tr3: rnd(8, 10), tr4: rnd(5, 6.5), tr5: rnd(3.8, 5) }[n];
      // (stood on the bank's top behind the path, not in front of its face)
      L.put(n, x, g(x) + 0.3, h, { flip: R() < 0.5, root: 0.06, sway: 0.006, contact: 0.7, gy: g(x) + 0.36 }); } }
  // the old retaining walls of the trail (fitted stone, mossy), and the flights of stone steps seen side on
  { const L = W.layer(zW + 0.4, { cap: 80, page: 2 }); const wh = 1.35, ww = wh * asp('wl0');
    // (the tiles' ends are feathered in the cut and overlap a fifth, so the courses melt into each other; each end of the wall is
    // dressed with a clump of plants, never a straight cut in the air)
    let prev = null; M.wallEnds = []; M.wallJ = [];
    for (let x = 14; x < 132; x += ww * 0.7) { if (abs(x - GATEX) < 3) { if (prev !== null) { M.wallEnds.push(prev); prev = null; } continue; }
      if (prev === null) M.wallEnds.push(x + ww * 0.08);
      L.put('wl0', x + ww / 2, g(x + ww / 2) - 0.35, wh, { flip: R() < 0.5, root: 0.05, rot: Math.atan(slope(x + ww / 2)) * 0.85 }); prev = x + ww * 0.92; M.wallJ.push(x + ww * 0.9); }
    if (prev !== null) M.wallEnds.push(prev); }
  { const L = W.layer(zW + 0.5, { cap: 200 });
    // a moss tuft over each joint of the wall tiles (their mossy tops never line up exactly)
    for (const x of M.wallJ) L.put(R() < 0.5 ? 'pl11' : 'pl8', x, g(x) - 0.35 + 1.35 * 0.86, rnd(0.3, 0.42), { flip: R() < 0.5, root: 0.3, sway: 0.02 });
    for (const x of M.wallEnds) for (const [n, dx, h] of [['pl0', -0.25, 1.05], ['pl6', 0.25, 1.2], ['pl4', 0, 0.8]]) L.put(n, x + dx, g(x + dx) + 0.02, h, { flip: R() < 0.5, root: 0.2, sway: 0.03 }); }
  { const L = W.layer(zW + 0.6, { cap: 320 });
    for (let x = -8; x < LEN + 8; x += rnd(0.9, 2.1)) { const n = (x < 132 ? ['pl4', 'pl0', 'pl7', 'pl5', 'pl10', 'pl1', 'pl2', 'pl6', 'pl8', 'pl11'] : ['pl5', 'pl9', 'pl11', 'pl3', 'pl8', 'pl0'])[(R() * (x < 132 ? 10 : 6)) | 0];
      const h = { pl0: rnd(0.7, 1), pl1: rnd(0.5, 0.7), pl2: rnd(0.5, 0.7), pl3: rnd(0.4, 0.55), pl4: rnd(0.7, 1.0), pl5: rnd(0.55, 0.8), pl6: rnd(0.8, 1.1), pl7: rnd(0.6, 0.85), pl8: rnd(0.35, 0.5), pl9: rnd(0.6, 0.85), pl10: rnd(0.6, 0.9), pl11: rnd(0.3, 0.42) }[n];
      const solid = n === 'pl7' || n === 'pl8'; L.put(n, x, g(x) + 0.05 - h * 0.08, h, { flip: R() < 0.5, root: solid ? 0.08 : 0.22, sway: solid ? 0 : 0.03, contact: solid ? 0.8 : 0, gy: g(x) + 0.12 }); } }
  await W.breathe();

  // ---------------- hummingbirds at the flowers (whirring wing frames, darting from bloom to bloom), the condor over the terraces
  const HUM = { L: W.layer(-3.9, { cap: 6, dynamic: true }), b: [] };
  for (const [x, z] of [[19.5, 0], [47.5, 0], [143, 0]]) { const h = { x, y: g(x) + 1.2, hx: x, hy: g(x) + 1.2, t: R() * 5, ph: R() * 6, dir: 1, tt: 0, i: HUM.L.put('bd0', x, -99, 0.24, { ax: 0.5, ay: 0.5, root: 0 }), fl: 1 }; HUM.b.push(h); }
  // a little yellow bird on a bamboo culm by the trail, and the shelter's thin chimney smoke
  const YB = { L: W.layer(-4.05, { cap: 2, dynamic: true }), x: 26.4, y: g(26.4) + 1.55, t: 0, hop: 3 }; YB.i = YB.L.put('bd8', YB.x, YB.y, 0.32, { ax: 0.5, ay: 0.12, root: 0 });
  { const L = W.layer(-4.2, { cap: 3, page: 2 }); L.put('tr4', 26.6, g(26.6) + 0.15, 4.2, { root: 0.05, sway: 0.006, contact: 0.6, gy: g(26.6) + 0.3 }); }
  // ---------------- the trail itself: big worn flagstones, moss in the joints
  const zG = -3.2;
  // (floorX: the shared slope-exact floor, so the stones under the walkers never slide as the camera climbs)
  W.groundRidge({ z: zG, fn: g, floorX: 1, step: 0.1, top: v3('#7c7a6c'), bot: v3('#3a3a32'), gradH: 3.0, gtex: W.tex.grass, ptex: W.tex.ground, gtexS: 0.3, gdark: 0.42, grain: 0.05, ns: 0.08, path: 0.86, crestAO: 0.3, edge: 0.12, slopeK: 0 });
  if (W.imgs.ve0) banks(W, 've0', zG + 0.1, (x) => g(x) + 0.02, 0, 0.62, { page: 5, sink: 0.62, root: 0.2, range: [-20, LEN + 20] });
  await W.breathe();

  M.build = { citL, CIT, MI, rigs, CW, VEIL, COND, HUM, YB, LLS, SEA, FARMS, RC };
  await machuLife(W);
}

export const machuDef = {
  id: 'machu', cardInk: 'brown', num: 'XXVI', title: 'The Lost City', sub: 'by llama, into the clouds', len: LEN, start: START, min: 2.5, end: END, endKind: 'walk',
  rideHint: (tch) => (M.ride && !M.dis ? (tch ? 'hold right to ride on' : 'hold  →  to ride on   ·   ←  to stop') : null),
  audio: Math.max(0, audio.biomeNames.indexOf('Inca Trail')), surface: 'dirt', seed: 271,
  look: { sunZ: -0.55, key: 0.26, rim: 0.7, rays: 0.4, dof: 0, cir: 0, con: 1.08, vig: 0.3, lightK: 1, cook: 0.55, cookS: 0.05, cookV: [0.008, 0.002], cookC: [0.1, 0.08, 0.03] },
  fade: '#e8c89a', fadeIn: '#cfd8cc', windAmt: 0.3,
  ground: machuGround, cam: machuCam, backPan: machuPan,
  P: { light: '#ffe6b0', shade: '#1e2c34', dir: 1,
    pine: ['#1c3a2c', '#2c5a3c', '#5a8a50', '#a8c878'], leaf: ['#1e4028', '#3a6c34', '#78a848', '#c6d878'], trunk: ['#3a2c22', '#8a6a48'],
    rock: ['#4a4c48', '#7c7c70', '#b8b8a8'], grass: ['#3f6a38', '#6a9a48', '#b8d070'], moss: '#7aa04a', snow: ['#9fb8d8', '#d8e6f2', '#ffffff'], cloud: ['#fff6e0', '#b9c4c8'] },
  // dawn in the cloud forest; white inside the cloud; the first gold sun once the clouds part (S.palP is driven by the chapter)
  keys: [
    { at: 0, top: '#8fb8c8', mid: '#d8e4d4', bot: '#f6e2b8', sun: [0.86, 0.66], discC: '#fffbe8', sunR: 0.0001, glow: 0, sat: 1.04, tint: [0.99, 1.01, 1], sunC: '#ffe2a8', fog: '#cfdcd0', amb: [0.92, 0.98, 0.96], bloom: 0.92, wind: 0.6, backMix: 0, rays: 0.45, rim: 0.6, key: 0.24 },
    { at: 0.32, top: '#8fb8c8', mid: '#dce6d6', bot: '#f6e2b8', sun: [0.86, 0.66], discC: '#fffbe8', sunR: 0.0001, glow: 0, sat: 1.05, tint: [1, 1.01, 0.99], sunC: '#ffdca0', fog: '#d6e0d4', amb: [0.96, 0.99, 0.95], bloom: 0.95, wind: 0.6, backMix: 0, rays: 0.42, rim: 0.65, key: 0.25 },
    { at: 0.43, top: '#c8d4d6', mid: '#e8ecea', bot: '#eef0ea', sun: [0.86, 0.66], discC: '#ffffff', sunR: 0.0001, glow: 0, sat: 0.92, tint: [1, 1, 1.01], sunC: '#f4f0e4', fog: '#e8ecea', amb: [1.02, 1.03, 1.03], bloom: 0.85, wind: 0.3, backMix: 0, rays: 0.0, rim: 0.3, key: 0.12 },
    { at: 0.5, top: '#c8d4d6', mid: '#e8ecea', bot: '#eef0ea', sun: [0.86, 0.66], discC: '#ffffff', sunR: 0.0001, glow: 0, sat: 0.92, tint: [1, 1, 1.01], sunC: '#f4f0e4', fog: '#e8ecea', amb: [1.02, 1.03, 1.03], bloom: 0.85, wind: 0.3, backMix: 0, rays: 0.0, rim: 0.3, key: 0.12 },
    { at: 0.56, top: '#4a86c0', mid: '#cfe0e8', bot: '#ffe4b0', sun: [0.97, 0.9], discC: '#fffbe8', sunR: 0.0001, glow: 0, sat: 1.12, tint: [1.03, 1.0, 0.96], sunC: '#ffd08a', fog: '#e8dcc0', amb: [1.03, 1.0, 0.93], bloom: 0.96, wind: 0.5, backMix: 1, rays: 0.32, rim: 1.0, key: 0.34 },
    { at: 1, top: '#4a90c8', mid: '#d4e4e8', bot: '#ffeac0', sun: [0.95, 0.88], discC: '#fffbe8', sunR: 0.0001, glow: 0, sat: 1.1, tint: [1.03, 1.0, 0.96], sunC: '#ffe0a0', fog: '#e4dcc8', amb: [1.03, 1.01, 0.95], bloom: 0.96, wind: 0.5, backMix: 1, rays: 0.32, rim: 0.9, key: 0.32 },
  ],
  story: [
    { x: 5, text: 'Grandpa’s map ends in a cloud up here. Inside the cloud he drew a small question mark.', dur: 9 },
    { x: 24, text: 'The guide said the llama knows these steps better than any map. Grandpa would like that.', dur: 8 },
    { x: 86, text: 'Inside the cloud the whole mountain went quiet. Only the flute seemed to know the way.', dur: 8 },
    { x: 110.4, text: 'So that is what the question mark was hiding. A whole city, up in the sky.', dur: 9 },
    { x: 192, text: 'We left the llama and the donkey to their breakfast. On Grandpa’s map I rubbed out the question mark and drew the city in its place.', dur: 9 },
  ],
  build: machuBuild,
};


// ================================================================ life, the ride, the moments (split out of the build so it reads)
async function machuLife(W) {
  const R = W.R, rnd = (a, b) => a + R() * (b - a), F = (n) => W.F(n), asp = (n) => F(n).aspect, asp0 = asp;
  const { MI, citL, CIT, rigs, CW, VEIL, COND, HUM, YB, LLS, SEA, FARMS, RC } = M.build;
  const S0 = () => M.S || { px: START, py: 0, dog: { x: START + 1, y: 0 }, vel: 0 };


  const FOGN = [W.mist(-2.2, 0.3, 16, { alpha: 0, scale: 0.06, speed: 0.02, glow: 0.2, fn: base, range: [CLOUD0 - 20, GATEX + 40] })];
  const SMK = new Pool(W, -2.7, 18, 'mote', 0, 1, 1.0); SMK.tt = 0;
  // ---------------- the shelter at the foot of the trail, the woman spinning wool by its door, the potatoes and her jug
  const PB = W.layer(-2.2, { cap: 40, dynamic: true, page: 4 });
  // the apacheta in the cloud: a cairn of stones with faded cloth strips, flowers at its foot (travellers add a stone for luck)
  if (W.imgs.cairn) { const L = W.layer(-2.65, { cap: 2, page: 5 }); L.put('cairn', 90.5, g(90.5) - 0.06, 2.1, { root: 0.04, contact: 1.0, gy: g(90.5) + 0.03 }); }
  { const L = W.layer(-2.6, { cap: 10, page: 2 }); L.put('te2', 0.6, g(0.6) - 0.16, 3.1, { root: 0.03, contact: 1.3, gy: g(0.6) + 0.02 }); }
  { const L = W.layer(-2.3, { cap: 10 }); L.put('potato', 2.7, g(2.7) - 0.03, 0.42, { contact: 0.9, gy: g(2.7) + 0.02 }); L.put('jug', 3.3, g(3.3) - 0.02, 0.42, { contact: 0.9, gy: g(3.3) + 0.02 }); L.put('blanket', -1.6, g(-1.6) - 0.03, 0.45, { contact: 0.8, gy: g(-1.6) + 0.02 }); }
  const SPIN = new Fig(W, PB, ['pp0'], 4.6, g(4.6) - 0.03, { flip: false });
  // ---------------- along the climb: hikers resting by the cairn, a porter coming down, the viscacha on its rock, the trail sign
  { const L = W.layer(-2.45, { cap: 12, page: 2 }); L.put('wl4', 40.6, g(40.6) - 0.1, 0.95, { contact: 1.1, gy: g(40.6) + 0.02 }); L.put('wl3', 66.4, g(66.4) - 0.18, 1.25, { contact: 1.2, gy: g(66.4) + 0.02 }); L.put('wl3', 140.5, g(140.5) - 0.15, 1.1, { contact: 1.0, gy: g(140.5) + 0.03, flip: true }); }
  const HIKE = new Fig(W, PB, ['pp7'], 39.6, g(39.6) - 0.08, { flip: true });
  const VIS = { L: W.layer(-2.4, { cap: 2, dynamic: true }), x: 66.4, y: g(66.4) + 0.83 }; VIS.i = VIS.L.put('bd7', VIS.x, VIS.y, 0.5, { ax: 0.5, ay: 0.06, root: 0 });
  const PORT = new Fig(W, W.layer(-1.6, { cap: 4, dynamic: true, page: 4 }), ['pp2'], 34, g(34) - 0.03, { flip: true }); PORT.x0 = 34; PORT.st = 0;
  // ---------------- the terraces' stone houses and ruins along the back edge of the path (low under the city on screen, never in front of it)
  { const L = W.layer(-2.75, { cap: 20, page: 2 }); for (const [n, x, h, fl] of [['te3', 151, 2.5, false], ['te4', 163.5, 2.2, true], ['te2', 178, 2.3, true], ['wl5', 192, 1.8, false], ['te5', 199.5, 1.3, false]]) { const hw = h * asp(n) * 0.4, gl = Math.min(g(x - hw), g(x + hw));
    // (round 15: some houses floated on the slope) the lower corner of the ground under the house sets its base
    L.put(n, x, gl - 0.16, h, { root: 0.04, contact: 1.25, gy: gl + 0.02, flip: fl }); } }
  // ---------------- the gate on the crest
  { const L = W.layer(-1.9, { cap: 4, page: 2 }); L.put('gate', GATEX, g(GATEX) - 0.35, 4.4, { root: 0.04, contact: 1.0, gy: g(GATEX) + 0.05 }); }
  await W.breathe();

  // ---------------- the shadows of the donkey and the guide (on the stone, under the riders)
  const SH = W.layer(-0.06, { cap: 16, dynamic: true });
  const shB = SH.put('shadow', 0, -99, 0.3, { w: 1.6, ay: 0.5, mode: 3, alpha: 0 }), shH = ['fN', 'fF', 'hN', 'hF'].map(() => SH.put('shadow', 0, -99, 0.07, { w: 0.22, ay: 0.5, mode: 3, alpha: 0 }));
  const shG = SH.put('shadow', 0, -99, 0.18, { w: 0.8, ay: 0.5, mode: 3, alpha: 0 }), shF = SH.put('shadow', 0, -99, 0.06, { w: 0.42, ay: 0.5, mode: 3, alpha: 0 }), shP = SH.put('shadow', 0, -99, 0.1, { w: 0.62, ay: 0.5, mode: 3, alpha: 0 }), shPD = SH.put('shadow', 0, -99, 0.26, { w: 1.4, ay: 0.5, mode: 3, alpha: 0 });
  // the baby llama and its mother at the meeting place, the old farmer and his stone (on the path's back edge)
  const MAMA = new Fig(W, W.layer(-1.6, { cap: 8, dynamic: true, page: 4 }), ['lm1', 'lm2', 'lm3'], LLAMAX + 2.6, g(LLAMAX + 2.6) - 0.03, { flip: true });
  const BABY = new Fig(W, W.layer(-0.55, { cap: 10, dynamic: true, page: 4 }), ['lm4', 'lm5', 'lm6', 'lm7'], LLAMAX + 1.3, g(LLAMAX + 1.3) - 0.03, { flip: true });
  const FWALL = W.layer(-1.25, { cap: 6, page: 2 }); FWALL.put('wl0', STONEX + 0.6, g(STONEX + 0.6) - 0.1, 1.05, { root: 0.04, flip: true });
  // the stone once it is back in the wall's top course: drawn at the wall's depth, behind the farmer
  const STW = W.layer(-1.24, { cap: 2, dynamic: true }); const stoneW = STW.put('stone', STONEX + 0.45, -99, 0.34, { ax: 0.5, ay: 0, alpha: 0 });
  const FARM = new Fig(W, W.layer(-0.95, { cap: 8, dynamic: true, page: 4 }), ['pp3', 'pp4', 'pp5'], STONEX + 1.25, g(STONEX + 1.25) - 0.03, { flip: true });
  // the photographer at the viewpoint past the gate (she lowers her camera and points when the clouds part), a boy waving from the terrace
  // wall, an old woman and her pack llama resting on the way down
  const PHOTO = W.imgs.hk0 ? new Fig(W, W.layer(-1.45, { cap: 6, dynamic: true, page: 4 }), ['hk1'], SIGX - 1.7, g(SIGX - 1.7) - 0.05, { flip: false }) : null;
  const BOY = W.imgs.by0 ? new Fig(W, W.layer(-1.55, { cap: 6, dynamic: true, page: 4 }), ['by1'], DISMX + 5.2, g(DISMX + 5.2) - 0.05, { flip: true }) : null;
  const OWL = W.imgs.ow1 ? new Fig(W, W.layer(-1.9, { cap: 8, dynamic: true, page: 4 }), ['pk1'], 134.2, g(134.2) - 0.03, { flip: true }) : null;
  const OW = W.imgs.ow1 ? new Fig(W, W.layer(-1.85, { cap: 6, dynamic: true, page: 4 }), ['ow1'], 135.5, g(135.5) - 0.03, { flip: true }) : null;
  const GIRL = new Fig(W, W.layer(-1.5, { cap: 4, dynamic: true, page: 4 }), ['pp6'], 160.5, g(160.5) - 0.03, { flip: true });

  // ---------------- the white-out: a white veil over everything behind the trail's near edge (the trio and the near stones stay in colour)
  // (one sheet that follows the trail: its soft bottom edge sits on the far edge of the tread, so the ground they walk on stays)
  const WV = { n: 121 }; { const n = WV.n, pos = new Float32Array(n * 3 * 3), col = new Float32Array(n * 3 * 4), idx = [];
    for (let i = 0; i < n; i++) { for (let r = 0; r < 3; r++) { col.set([1, 1, 1, r === 0 ? 0 : 1], (i * 3 + r) * 4); }
      if (i < n - 1) for (let r = 0; r < 2; r++) { const a0 = i * 3 + r, a1 = a0 + 1, b0 = a0 + 3, b1 = b0 + 1; idx.push(a0, b0, a1, a1, b0, b1); } }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.BufferAttribute(col, 4)); geo.setIndex(idx);
    WV.mat = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, depthTest: false, opacity: 0, toneMapped: false });
    WV.mesh = new THREE.Mesh(geo, WV.mat); WV.mesh.frustumCulled = false; WV.mesh.visible = false; WV.geo = geo; W.add(WV.mesh); W.keep({ dispose: () => { geo.dispose(); WV.mat.dispose(); } }); }
  // ---------------- the stone steps under the hooves: each slab's front face is the riser at the hoof line (z just in front of the walkers),
  // its worn top sliver is the tread they stand on. Drawn before the walkers, so a hoof or a boot stands ON the slab, never behind it
  { const SV = W.imgs.sv0 ? ['sv0', 'sv1', 'sv2', 'sv3', 'sv4', 'sv5', 'sv6', 'sv7'] : ['st0', 'st1', 'st2', 'st3', 'st4', 'st5', 'st6', 'st7'];
    const topF = { sv3: 0.27, sv7: 0.27 }, L = W.layer(0.03, { cap: 440 }); let k = 0, prev = -1;
    for (const [a, b, T] of FLIGHTS) for (let q = Math.ceil(a / T) * T; q < b; q += T) {
      let j = (R() * SV.length) | 0; if (j === prev) j = (j + 3) % SV.length; prev = j; k++;
      const n = SV[j], tread = g(q + T * 0.4), w = T * rnd(1.1, 1.22), h = w / asp(n), tf = topF[n] || 0.02, hs = h * (1 - tf);
      const n2 = SV[(j + 2 + ((R() * 4) | 0)) % SV.length], w2 = T * 1.3, h2 = w2 / asp(n2), hs2 = h2 * (1 - (topF[n2] || 0.02));
      // (round 4) a third, darker course and a skirt of soil and grass under it: the flight's side goes down into the slope, so no
      // underside shows even in the close moment camera
      const n3 = SV[(j + 5) % SV.length], h3 = w2 / asp(n3), hs3 = h3 * (1 - (topF[n3] || 0.02)), y3 = tread + 0.16 * hs - hs - hs2 * 0.82 - hs3 * 0.8;
      L.put(n3, q + T * 0.55, y3, h3, { w: w2, root: 0.05, flip: R() < 0.5, bright: 0.42 + R() * 0.08 });
      L.put('pl11', q + T * 0.5, y3 - 0.06, rnd(0.3, 0.42), { w: w2 * 1.05, root: 0.25, flip: R() < 0.5, bright: 0.7 });
      L.put(n2, q + T * 0.5, tread + 0.16 * hs - hs - hs2 * 0.82, h2, { w: w2, root: 0.05, flip: R() < 0.5, bright: 0.58 + R() * 0.1 });
      L.put(n, q + T * 0.42 + rnd(-0.03, 0.03), tread + 0.16 * hs - hs, h, { w, root: 0.05, flip: R() < 0.5, bright: 0.86 + R() * 0.14 });
      // the riser's shadow on the stone course below
      L.put('shadow', q + T * 0.42, tread + 0.16 * hs - hs - 0.01, 0.06, { w: w * 0.95, ay: 0.5, mode: 3, alpha: 0.35, root: 0 });
      // a tuft or a fallen leaf on some joints, so the rows never read as one tile
      if (R() < 0.3) L.put(R() < 0.5 ? 'pl11' : 'pl8', q + T * 0.95, tread - 0.03, rnd(0.14, 0.22), { root: 0.3, flip: R() < 0.5, sway: 0.02 }); } }
  // ================================================================ the camper and Moss (and, drawn with them, the donkey and the guide)
  W.actors({});
  W.puffs(['mote'], 30);
  FOGN.push(W.mist(1.6, -1, 4.5, { alpha: 0, scale: 0.08, speed: 0.025, glow: 0.2, fn: base, range: [CLOUD0 - 20, GATEX + 40] }));
  const dSp = W.keep(new Sprites(null, 1, true, null)); W.add(dSp.mesh); dSp.mesh.renderOrder = W.camperS.mesh.renderOrder - 0.5;
  dSp.add({ u0: 0, v0: 0, u1: 1, v1: 1, aspect: (LQ.DF[1] - LQ.DF[0]) / (LQ.DF[3] - LQ.DF[2]) }, MOUNTX, -99, 0, LQ.DF[3] - LQ.DF[2], { alpha: 0, mode: 3 });
  // (round 15) the pack donkey, led behind the llama on a rope, nothing on its back but its own saddle
  const pSp = W.keep(new Sprites(null, 1, true, null)); W.add(pSp.mesh); pSp.mesh.renderOrder = W.camperS.mesh.renderOrder - 0.62;
  pSp.add({ u0: 0, v0: 0, u1: 1, v1: 1, aspect: (DF[1] - DF[0]) / (DF[3] - DF[2]) }, MOUNTX - 3, -99, 0, DF[3] - DF[2], { alpha: 0, mode: 3 });
  const sSp = W.keep(new Sprites(null, 1, true, null)); W.add(sSp.mesh); sSp.mesh.renderOrder = W.camperS.mesh.renderOrder + 0.2;
  sSp.add({ u0: 0, v0: 0, u1: 1, v1: 1, aspect: (DF[1] - DF[0]) / (DF[3] - DF[2]) }, MOUNTX, -99, 0, DF[3] - DF[2], { alpha: 0, mode: 3 });
  const gSp = W.keep(new Sprites(null, 1, true, null)); W.add(gSp.mesh); gSp.mesh.renderOrder = W.dogBack.mesh.renderOrder - 0.3;
  gSp.add({ u0: 0, v0: 0, u1: 1, v1: 1, aspect: 1 }, MOUNTX, -99, 0, 3.2, { alpha: 0, mode: 3 });
  const ROPE = W.layer(0.05, { cap: 30, dynamic: true }); ROPE.s.mesh.renderOrder = W.camperS.mesh.renderOrder - 0.45;
  const lead = new Rope(ROPE, 'rope', 10, 0.036), packRope = new Rope(ROPE, 'rope', 10, 0.03);
  const REIN = W.layer(0.15, { cap: 12, dynamic: true }); REIN.s.mesh.renderOrder = W.camperS.mesh.renderOrder + 0.3;
  const rein = new Rope(REIN, 'rein', 6, 0.034);
  // things in hands and in the air: the carrot, the falling flute, the stone, a puff of dust
  const HAND = W.layer(0.3, { cap: 8, dynamic: true, page: 4 }); HAND.s.mesh.renderOrder = W.camperS.mesh.renderOrder + 0.35; HAND.ro = HAND.s.mesh.renderOrder;
  const carrot = HAND.put('flute', 0, -99, 0.24, { ax: 0.5, ay: 0.5, alpha: 0 }); HAND.s.frame(carrot, F('carrot')); HAND.s.size(carrot, 0.24 * asp('carrot'), 0.24);
  const fluteW = HAND.put('flute', 0, -99, 0.2, { ax: 0.5, ay: 0.5, alpha: 0 });
  const STN = W.layer(-0.5, { cap: 4, dynamic: true }); const stoneSh = STN.put('shadow', STONEX + 0.5, g(STONEX + 0.5) + 0.02, 0.07, { w: 0.5, ay: 0.5, mode: 3, alpha: 0.5 }), stone = STN.put('stone', STONEX + 0.5, g(STONEX + 0.5) - 0.03, 0.36, { ax: 0.5, ay: 0 });
  const dust = new Pool(W, 0.4, 24, 'mote', 0, 1, 0.9);
  // the lupins and orchids the donkey stops for, on the near side of the path at his hoof line: his muzzle comes down into them
  { const L = W.layer(0.22, { cap: 6 }); L.put('pl9', CARX + 1.0, g(CARX + 1.0) - 0.06, 0.6, { root: 0.2, sway: 0.04 }); L.put('pl9', CARX + 1.38, g(CARX + 1.38) - 0.06, 0.48, { root: 0.2, sway: 0.04, flip: true }); L.put('pl3', CARX + 0.72, g(CARX + 0.72) - 0.05, 0.3, { root: 0.25, sway: 0.03 }); }
  let D = null, G = null, C3 = null, fluteTex = null, PD = null;
  rigs.then((r) => {
    if (!r || W.disposed) return;
    try {
      C3 = r.C3; const LC = donkeyClass(C3, LQ); D = M.D = new LC(r.src.llama); dSp.mat.uniforms.uTex.value = D.tex; sSp.mat.uniforms.uTex.value = D.tex2 || D.tex; W.keep({ dispose: () => D && D.dispose() });
      const DC = donkeyClass(C3); PD = M.PD = new DC(r.src.donkey); pSp.mat.uniforms.uTex.value = PD.tex; W.keep({ dispose: () => PD && PD.dispose() });
      const im = W.imgs.bag; fluteTex = new THREE.Texture(im); fluteTex.colorSpace = THREE.NoColorSpace; fluteTex.premultiplyAlpha = true; fluteTex.generateMipmaps = true; fluteTex.minFilter = THREE.LinearMipmapLinearFilter; fluteTex.needsUpdate = true; W.keep(fluteTex);
      const GC = guide2Class(C3); G = M.G = new GC(r.src.guide); gSp.mat.uniforms.uTex.value = G.tex; W.keep({ dispose: () => G && G.dispose() });
    } catch (e) { console.warn('machu: rigs failed', e); }
  });

  if (W.imgs.ve2) banks(W, 've2', 1.6, (x) => g(x) - 0.05, 0, 0.34, { page: 5, sink: 0.62, root: 0.15, range: [-20, LEN + 20] });
  // ---------------- near the lens: the trail's near lip, ferns and bromeliads, the near floor, soft plants, mossy boughs hung in from above
  { const L = W.layer(1.1, { cap: 260 }); for (let x = -8; x < LEN + 8; x += rnd(1.2, 2.6)) { const n = (x < 132 ? ['pl4', 'pl11', 'pl11', 'pl5', 'pl4'] : ['pl5', 'pl11', 'pl9', 'pl3'])[(R() * (x < 132 ? 5 : 4)) | 0], h = rnd(0.32, 0.55);
    L.put(n, x, g(x) - 0.08, h, { flip: R() < 0.5, root: 0.2, sway: 0.03, contact: n === 'pl8' ? 0.7 : 0, gy: g(x) - 0.02 }); } }
  // the cloud drifting past right in front of the lens
  FOGN.push(W.mist(3.2, -1.5, 6, { alpha: 0, scale: 0.05, speed: 0.05, glow: 0.15, fn: base, range: [CLOUD0 - 10, GATEX + 20] }));
  W.groundRidge({ z: 4.2, fn: (x) => g(x) - 0.02, floorX: 1, step: 0.1, top: v3('#4e6a40'), bot: v3('#1e2c1c'), gradH: 0.01, gtex: W.tex.grass, gtexS: 0.32, gdark: 0.55, grain: 0.05, ns: 0.1, path: 0, crestAO: 0, edge: 0.05, slopeK: 0 });
  if (W.imgs.ve1) banks(W, 've1', 3.4, (x) => g(x) - 0.55, 0, 0.7, { page: 5, sink: 0.5, root: 0.2, bright: 0.72, range: [-20, LEN + 20] });
  { const L = W.layer(5.0, { cap: 220, page: 5, bright: 0.62 }); const fn = ['fg0n', 'fg1n', 'fg3n', 'fg5n'];
    for (let x = -10; x < LEN + 10; x += rnd(1.2, 2.0)) { const o = W.imgs.orch && R() < 0.45, n = o ? 'orch' : fn[(R() * 4) | 0], h = o ? rnd(1.5, 1.9) : rnd(1.6, 2.1);
      L.put(n, x, g(x) - 0.72 - h, h, { flip: R() < 0.5, root: 0.1, sway: 0.03, bright: 0.85 + R() * 0.3 }); } }
  if (W.imgs.ve0) banks(W, 've0', 5.4, (x) => g(x) - 1.55, 0, 1.2, { page: 5, sink: 0.45, root: 0.2, bright: 0.55, range: [-20, LEN + 20] });
  { const L = W.layer(4.6, { cap: 200, bright: 0.6 }); for (let x = -10; x < LEN + 10; x += rnd(2.2, 5.5)) { const n = (x < 132 ? ['pl4', 'pl10', 'pl5', 'pl0', 'pl4', 'pl6'] : ['pl5', 'pl9', 'pl4', 'pl10', 'pl3'])[(R() * (x < 132 ? 6 : 5)) | 0]; L.put(n, x + rnd(-0.6, 0.6), g(x) - rnd(0.35, 0.7), rnd(0.6, 1.25), { flip: R() < 0.5, root: 0.25, sway: 0.04, bright: 0.85 + R() * 0.3 }); } }
  { const FG = W.layer(9, { cap: 60, bright: 0.45 }); let x = -6; while (x < LEN + 6) { if (abs(x - SIGX - 6) > 9) FG.put(['fg0f', 'fg3f', 'fg5f', 'fg1f'][(R() * 4) | 0], x, g(x) - 1.2, rnd(1.4, 2.2), { flip: R() < 0.5, sway: 0.04, root: 0.1 }); x += rnd(7, 13); } }
  const HB = { L: W.layer(7.5, { cap: 20, dynamic: true, bright: 0.5 }), items: [] };
  W.particles({ n: 120, kind: 0, box: [44, 10, 14], y0: 0.5, z0: -8, vel: [0.05, 0.02], wob: [0.5, 0.35, 0.5], size: [0.03, 0.08], col: [1, 0.95, 0.82], alpha: 0.4, tw: 2, twAmt: 0.7 });
  W.particles({ n: 5, kind: 8, bits: ['xspU', 'xspD'], box: [140, 10, 30], y0: 16, z0: -110, vel: [1.2, 0], wob: [1.5, 0.9, 0.4], size: [0.9, 1.4], alpha: 0.6, col: [0.3, 0.32, 0.36], lit: 0.4 });
  bokeh(W, [1, 0.92, 0.74], 12, 0.06);
  // the little brown birds on the trail: they hop about, then lift off as the riders come (a smooth seven-frame flap, each bird its own
  // phase; a glide now and then; they climb away and fade). The sitting pose is the kit's sparrow; the flight is the painted cycle
  if (W.imgs.sb0) {
    const FK = M.FK = { L: W.layer(-2.1, { cap: 6, dynamic: true }), b: [], st: 0, x0: 31 };
    for (let k = 0; k < 5; k++) { const x = 31 + (R() - 0.5) * 2.5; FK.b.push({ x, y: g(x) + 0.02, vx: 0, vy: 0, t: 0, ph: R() * 7, hop: R() * 4, ht: 0, hx: 0, gl: 0, i: FK.L.put('xspS', x, g(x) + 0.02, 0.22, { ax: 0.5, ay: 0.05, root: 0, flip: R() < 0.5 }) }); }
    W.ticks.push((S, dt, T) => {
      if (FK.st === 0 && abs(S.px - FK.x0) < 6.5) { FK.st = 1; S.dogBark = true; for (const q of FK.b) { q.vx = 1.6 + R() * 1.4; q.vy = 1.4 + R() * 0.9; } }
      if (FK.st === 0) { for (const q of FK.b) { q.hop -= dt; if (q.hop < 0) { q.hop = 1.2 + R() * 4; q.hx = (R() - 0.5) * 0.4; q.ht = 0.22; } if (q.ht > 0) { q.ht -= dt; q.x += q.hx * dt / 0.22; }
        FK.L.s.move(q.i, q.x, g(q.x) + 0.02 + (q.ht > 0 ? 0.05 * sin(PI * (1 - q.ht / 0.22)) : 0)); } return; }
      if (FK.st !== 1) return; let alive = false;
      for (const q of FK.b) { q.t += dt; if (q.t > 7) { FK.L.s.look(q.i, 0); continue; } alive = true;
        q.vy = lerp(q.vy, 0.55 + 0.25 * sin(q.t * 1.3 + q.ph), ease(dt, 1.2)); q.x += q.vx * dt; q.y += q.vy * dt;
        // flap for a while, then a short glide (wings held), then flap again
        q.gl -= dt; if (q.gl < -1.6 - (q.ph % 1)) q.gl = 0.45;
        const fr = q.gl > 0 ? 'sb6' : 'sb' + (((q.t * 14 + q.ph) | 0) % 7);
        birdSet(FK.L, q.i, W, fr, q.x, q.y, -2.1, 0.3, 'sb0', { alpha: clamp((6.8 - q.t) / 1.2, 0, 1), rot: 0.25 * Math.atan2(q.vy, q.vx) });
      }
      if (!alive) FK.st = 2; });
  } else flock(W, -2.1, 31, g(31) + 0.05, 5, { spread: 2.5, bark: true });
  await W.breathe();


  // ================================================================ sound
  const beds = {};
  const sounds = () => { if (beds.ok || !audio.ready) return; beds.ok = true;
    audio.sfxLoad(['mc_forest', 'mc_cloud', 'mc_summit', 'mc_hoof', 'mc_hoof2', 'mc_hoof3', 'mc_hoof4', 'mc_pad1', 'mc_pad2', 'mc_bray', 'mc_snort', 'mc_crunch', 'mc_flutefall', 'mc_laugh', 'mc_thanks', 'mc_stone', 'mc_llama', 'mc_spit', 'mc_condor', 'mc_humm', 'mc_reveal', 'mc_saddle', 'mc_flute_rise', 'mc_flute_tune']);
    beds.forest = audio.bed('mc_forest'); beds.cloud = audio.bed('mc_cloud'); beds.summit = audio.bed('mc_summit'); };
  W.keep({ dispose: () => { try { audio.setMusicFar(0); } catch (e) { /* audio not up */ } for (const k of ['forest', 'cloud', 'summit']) if (beds[k]) beds[k].stop(0.8); W.camIn = null; W.dogIn = null; document.body.classList.remove('capshade'); if (M.S) { M.S.capTop = false; M.S.palP = undefined; } M.ride = false; } });

  // ================================================================ the ride
  // st: wait (the donkey and guide at the shelter) -> come (the camper steps up beside the saddle) -> mount -> ride -> dis (climbing down) -> walk
  const RD = { st: 'wait', t: 0, X: MOUNTX + SX0, hipY: null, stopAt: null, graze: 0, turn: 0, look: 0, chew: 0, bray: false, gx: MOUNTX + 1.25, gz: 0, gface: -1, gv: 0, w: 0, down: 1, off: 1, arc: 0, lean: 0.1, grip: null, hr: 0, mossX: 0 };
  M.RD = RD; W.mc = M;   // (test hooks: W.mc.rideFrom(x) puts them in the saddle at x, the moments before it done)
  M.rideFrom = (x) => { const S = M.S; if (!S) return; S.px = x; S.py = g(x); S.camX = x + 2.3; S.camGY = g(S.camX); RD.st = 'ride'; RD.t = 0; RD.rideT = 3; RD.w = 1; RD.down = 0; RD.off = 0; RD.X = x + SX0; RD.gx = RD.X + 2.75; RD.hipY = null; M.ride = true; RD.stopAt = null; RD.auto = false; RD.graze = 0; RD.turn = 0; RD.chew = false; RD.look = 0; if (CAR.st === 1 || CAR.st === 2) CAR.st = 3; if (FL.st > 0 && FL.st < 9) { FL.st = 9; dogIn.carry = null; dogIn.howl = false; }
    if (x > CARX + 0.5) CAR.st = 3; if (x > FLUTEX + 0.5) FL.st = 9; if (x > GATEX + 1) { M.sigT = 20; M.sig = 0; } S.dog.x = RD.X + 1.75; };
  M.walkFrom = (x) => { const S = M.S; if (!S) return; RD.st = 'walk'; RD.stopAt = null; RD.auto = false; RD.graze = 0; RD.turn = 0; RD.w = 0; RD.X = DISMX + SX0; RD.gx = RD.X + 2.55; RD.gz = -0.75; M.ride = false; CAR.st = 3; FL.st = 9; M.sigT = 20; M.sig = 0; W.camIn = null; S.px = x; S.camX = x + 2.3; S.camGY = g(S.camX); S.dog.x = x + 1.2; };
  const camB = { speed: 0, bike: null };
  const bike = { w: 0, hip: [0, 1], bb: [0, 0.5], r: 0.001, a: 0.66, lean: 0.1, push: 0, grip: [0.3, 1.1], gripF: [0.32, 1.12], down: 1, off: 1, downX: 0.04, offZ: 0 };
  W.interact({ x: MOUNTX, r: 1.5, hint: 'climb onto the llama', y: g(MOUNTX) + 2.4, when: () => RD.st === 'wait' && !!D, onAct: (S) => { RD.st = 'come'; RD.t = 0; notice(S, RD.X + 0.6, 2, 0); } });
  W.drive = (S, Wd, dt, want) => {
    if (RD.st === 'wait' || RD.st === 'walk') return false;
    if (RD.st === 'come') { const d = MOUNTX - S.px; if (abs(d) < 0.06 || RD.t > 3) { S.px = MOUNTX; S.vel = 0; RD.st = 'mount'; RD.t = 0; } else S.vel = Math.sign(d) * Math.min(1.2, abs(d) * 3 + 0.25); return true; }
    if (RD.st !== 'ride') { S.vel = 0; return true; }
    const busy = S.busy > 0 || RD.hold;
    // a walk, never a trot: 1.3 m/s on the path, 1.05 on the stairs
    let vt = want > 0 && !busy ? lerp(1.3, 1.05, clamp(abs(slope(S.px)) / 0.6, 0, 1)) : 0;
    if (RD.stopAt !== null) { const d = RD.stopAt - S.px; vt = d <= 0.02 ? 0 : Math.min(vt || (RD.auto ? 1.2 : 0), Math.sqrt(2 * 1.4 * Math.max(0, d))); if (d <= 0.02) S.px = Math.max(S.px, RD.stopAt - 0.02); }
    S.vel = lerp(S.vel, vt, ease(dt, vt > S.vel ? 1.8 : 3.2));
    if (S.vel < 0.02) S.vel = 0;
    return true;
  };
  // (the walk is held left of the baby llama and its mother while they meet Moss, so both stay in view)
  W.bar = (S, nx) => (RD.st === 'ride' && RD.stopAt !== null ? Math.min(nx, RD.stopAt) : LLM.st >= 1 && LLM.st < 9 ? Math.min(nx, Math.max(S.px, LLAMAX - 0.6)) : nx);

  // ---------------- moment 1: the donkey stops for the lupins; a carrot gets him going
  const CAR = { st: 0, t: 0 };
  W.interact({ x: () => S0().px, r: 3, hint: 'a carrot for him', y: g(CARX) + 2.8, when: () => CAR.st === 1 && CAR.t > 1.2, onAct: (S) => { CAR.st = 2; CAR.t = 0; S.busy = 4.5; } });
  // ---------------- moment 2: the flute tumbles down the steps; Moss brings it back
  const FL = M.FL = { st: 0, t: 0, x: 0, y: 0, vx: 0, vy: 0, rot: 0, bounce: 0, land: 0 };
  W.interact({ x: () => S0().px, r: 4, hint: 'Moss, fetch it', y: g(FLUTEX) + 2.8, when: () => FL.st === 2, onAct: () => { FL.st = 3; FL.t = 0; } });
  // ---------------- moment 3: Moss meets the baby llama (his own moment: it happens as they come by)
  const LLM = { st: 0, t: 0 };
  W.interact({ x: LLAMAX, r: 1.2, auto: true, dog: true, when: () => RD.st === 'walk', onAct: () => { LLM.st = 1; LLM.t = 0; } });
  // ---------------- moment 4: the old farmer's stone
  const STO = { st: 0, t: 0 };
  W.interact({ x: STONEX - 0.3, r: 0.6, hint: 'help him lift the stone', when: () => RD.st === 'walk' && STO.st === 0, onAct: (S) => { STO.st = 1; STO.t = 0; touch(S, STONEX + 0.5, { busy: 3.4, reach: 3.0, kneel: 1.7, look: 4 }); } });

  // the place the Moss-moment points (shared by its parts)
  const dogTo = (S, d, dt, tx, sp = 3.2, z = 0.35) => { const dx = tx - d.x, ad = abs(dx); d.speed=(window.__nexoraSpeedMul?__nexoraSpeedMul(lerp(d.speed || 0, ad > 0.08 ? Math.min(sp, 0.8 + ad * 2) : 0, ease(dt, 7))):(lerp(d.speed || 0, ad > 0.08 ? Math.min(sp, 0.8 + ad * 2) : 0, ease(dt, 7)))); if (ad > 0.02) { d.facing = Math.sign(dx); d.x += Math.sign(dx) * Math.min(ad, d.speed * dt); } d.animSpeed=(window.__nexoraSpeedMul?__nexoraSpeedMul(d.speed):(d.speed)); d.z = lerp(d.z, z, ease(dt, 3)); d.y = g(d.x); return ad < 0.1; };
  const dogIn = { carry: null, howl: false, steps: null };
  let dogCtlOn = false;
  W.dogCtl = (S, d, dt) => {
    if (!dogCtlOn) return false;
    d.sit = false; d.sniff = false; d.lie = false; d.alert = false; d.pant = false; d.lookBack = false; d.wag = 0.5;
    if (FL.st >= 3 && FL.st <= 5) {
      if (FL.st === 3) { if (dogTo(S, d, dt, FL.x + 0.35, 4.2, 0.45)) { FL.st = 4; FL.t = 0; } }
      else if (FL.st === 4) { d.speed=(window.__nexoraSpeedMul?__nexoraSpeedMul(0):(0)); d.animSpeed=(window.__nexoraSpeedMul?__nexoraSpeedMul(0):(0)); d.sniff = FL.t < 0.35; if (FL.t > 0.45 && !dogIn.carry) { dogIn.carry = { tex: fluteTex, h: 0.3, ox: 0, oy: -0.08, rot: 0.2 }; FL.held = true; } if (FL.t > 0.75) { FL.st = 5; FL.t = 0; } }
      else if (FL.st === 5) { d.wag = 1; if (dogTo(S, d, dt, RD.gx - 0.62, 3.0, 0.4)) { d.facing = 1; d.speed=(window.__nexoraSpeedMul?__nexoraSpeedMul(0):(0)); d.animSpeed=(window.__nexoraSpeedMul?__nexoraSpeedMul(0):(0)); d.sit = true; } }
      return true;
    }
    if (FL.st === 6) { d.speed=(window.__nexoraSpeedMul?__nexoraSpeedMul(lerp(d.speed || 0, 0, ease(dt, 8))):(lerp(d.speed || 0, 0, ease(dt, 8)))); d.animSpeed=(window.__nexoraSpeedMul?__nexoraSpeedMul(d.speed):(d.speed)); d.facing = 1; d.wag = 1; d.sit = FL.t > 0.8 && FL.t < 1.6; d.y = g(d.x); return true; }
    if (LLM.st >= 1 && LLM.st < 9) {
      const bx = BABY.x; d.wag = 1;
      if (dogTo(S, d, dt, bx - 0.7, 2.4, -0.15)) { d.facing = 1; d.speed=(window.__nexoraSpeedMul?__nexoraSpeedMul(0):(0)); d.animSpeed=(window.__nexoraSpeedMul?__nexoraSpeedMul(0):(0)); d.sniff = LLM.t > 0.4 && LLM.t < 1.6; }
      return true;
    }
    // riding: Moss trots on the near side between the donkey's head and the guide, looks back up at the rider now and then
    const tx = RD.X + 1.75 + 0.12 * sin(RD.t * 0.4);
    dogTo(S, d, dt, tx, 3.4, 0.42);
    if (d.speed < 0.2) { d.facing = 1; d.lookBack = (RD.t % 7) > 4.5; d.sit = S.vel < 0.05 && RD.still > 2.5; }
    d.pant = S.vel > 0.8 && slope(d.x) > 0.08;
    return true;
  };

  // ================================================================ every frame
  const SND = { ph: 0, k: 0 };
  W.ticks.push((S, dt, T) => {
    M.S = S; sounds();
    RD.t += dt; RD.still = S.vel < 0.05 ? (RD.still || 0) + dt : 0; if (RD.st === 'ride') RD.rideT = (RD.rideT || 0) + dt;
    S.capTop = true; if (!document.body.classList.contains('capshade')) document.body.classList.add('capshade');
    // a caption shown at the bottom before the top line took over can keep an inline bottom (pushed up over the controls hint):
    // with the top line that would stretch its box down the frame and thin its backing to nothing (seen on the Mac). Clear it
    { const st = M.stEl || (M.stEl = document.getElementById('story')); if (st && st.style.bottom && document.body.classList.contains('seated')) st.style.bottom = ''; }
    // ---- the riding state machine
    const riding = RD.st === 'mount' || RD.st === 'ride' || RD.st === 'dis';
    if (RD.st === 'mount') {
      const t = RD.t;
      RD.w = sstep(0, 0.3, t); RD.down = 1 - sstep(0.25, 0.8, t); RD.off = 1 - sstep(0.5, 1.4, t); RD.arc = 0.16 * sin(PI * sstep(0.3, 1.35, t));
      if (t > 0.35 && !RD.snd) { RD.snd = 1; sfx('mc_saddle', { g: 0.8 }); }
      if (t > 1.7 && RD.snd === 1) { RD.snd = 2; sfx('mc_snort', { g: 0.5 }); }
      if (t > 2.2) { RD.st = 'ride'; RD.t = 0; M.ride = true; W.ctlHint = true; RD.snd = 0; }
    } else if (RD.st === 'dis') {
      const t = RD.t;
      RD.off = sstep(0.1, 1.0, t); RD.down = sstep(0.75, 1.5, t); RD.arc = 0.17 * sin(PI * sstep(0.05, 1.05, t)); RD.w = 1 - sstep(1.7, 2.2, t);
      if (t > 0.2 && !RD.snd) { RD.snd = 1; sfx('mc_saddle', { g: 0.7 }); }
      if (t > 2.25) { RD.st = 'walk'; M.ride = false; W.ctlHint = true; W.camIn = null; RD.w = 0; }
    }
    if (RD.st === 'ride') {
      RD.w = 1; RD.down = 0; RD.off = 0; RD.arc = 0;
      // the carrot moment
      if (CAR.st === 0 && S.px > CARX - 2.6) { CAR.st = 1; CAR.t = 0; RD.stopAt = CARX; RD.auto = true; }
      // the flute moment
      if (FL.st === 0 && S.px > FLUTEX - 0.5 && CAR.st >= 3) { FL.st = 1; FL.t = 0; RD.stopAt = S.px + 0.6; RD.auto = true; }
      // through the gate: stop at the viewpoint
      if (M.sigT < 0 && S.px > GATEX - 4 && RD.stopAt === null) { RD.stopAt = SIGX; RD.auto = false; }
      if (M.sigT < 0 && S.px > GATEX + 0.8) { M.sigT = 0; sfx('mc_reveal', { g: 1.0 }); sfx('mc_flute_rise', { g: 0.95, at: 1.2, rev: 0.25 }); sfx('mc_flute_tune', { g: 0.7, at: 6.7, rev: 0.3 }); try { audio.musicDuck(0.25, 5.5); } catch (e) { /* audio not up */ } }
      if (M.sigT >= 0 && M.sigT < 1e6) { M.sigT += dt; if (M.sigT > 9.5 && RD.stopAt === SIGX && abs(S.px - SIGX) < 0.1) RD.stopAt = null; }
      // the upper terraces: the guide stops the donkey and the camper climbs down
      if (S.px > DISMX - 6 && RD.stopAt === null && M.sigT > 9.5) { RD.stopAt = DISMX; RD.auto = true; }
      if (RD.stopAt === DISMX && abs(S.px - DISMX) < 0.05 && RD.still > 0.7) { RD.st = 'dis'; RD.t = 0; RD.snd = 0; }
    }
    // ---- the moments' clocks
    if (CAR.st === 1) {
      CAR.t += dt; RD.graze = abs(S.px - CARX) < 0.2 ? 1 : 0; RD.look = -0.3;
      if (CAR.t > 7) { CAR.st = 3; RD.stopAt = null; RD.graze = 0; RD.auto = false; RD.bray = true; sfx('mc_bray', { g: 0.6 }); }   // left alone, he finishes the lupins, brays, and walks on
      if (CAR.t > 1.5 && !CAR.sn) { CAR.sn = 1; sfx('mc_snort', { g: 0.55 }); }
    } else if (CAR.st === 2) {
      CAR.t += dt; const t = CAR.t;
      RD.graze = 1 - sstep(0.3, 1.0, t); RD.turn = sstep(0.8, 1.7, t) * (1 - sstep(3.2, 4.0, t)); RD.chew = t > 2.0 && t < 4.4;
      if (t > 1.9 && !CAR.cr) { CAR.cr = 1; sfx('mc_crunch', { g: 0.9 }); }
      if (t > 3.4 && !CAR.br) { CAR.br = 1; RD.bray = true; sfx('mc_bray', { g: 0.75 }); }
      if (t > 4.6) { CAR.st = 3; RD.stopAt = null; RD.auto = false; RD.turn = 0; RD.look = 0; }
    }
    if (FL.st > 0 && FL.st < 9) FL.t += dt;
    if (LLM.st > 0 && LLM.st < 9) LLM.t += dt;
    if (STO.st > 0 && STO.st < 9) STO.t += dt;
    // ---- the donkey: moved with the rider (or standing where it was left), its legs solved over the trail
    if (riding || RD.st === 'come') { if (RD.st !== 'come') RD.X = S.px + SX0; }
    if (D) {
      D.update({ dt, X: RD.X, v: RD.st === 'ride' ? S.vel : 0, G: g, graze: RD.st === 'walk' ? 1 : RD.graze, turn: RD.turn, look: RD.look + (RD.st === 'walk' ? 0 : 0.6 * (G && G.play > 0.5 ? 1 : 0)), chew: RD.chew || RD.st === 'walk', bray: RD.bray });
      RD.bray = false;
      if (D.stepped) { SND.k++; sfx(SND.k % 2 ? 'mc_pad1' : 'mc_pad2', { g: 0.45 + 0.15 * stepW(RD.X), rate: 0.95 + Math.random() * 0.1, lp: 2600 }); const L0 = D.toes[D.stepped]; if (L0) W.puff(RD.X + L0.x, g(RD.X + L0.x) + 0.02, { n: 2, size: 0.07, up: 0.12, alpha: 0.14, life: 0.7, spread: 0.12, z: D.stepped[1] === 'N' ? 0.15 : -0.1 }); }
      dSp.set(0, D.frame, RD.X, g(RD.X), 0, D.hM, { ax: -LQ.DF[0] / (LQ.DF[1] - LQ.DF[0]), ay: D.ay, mode: 3, bright: S.charBright || 1, alpha: 1 });
      sSp.set(0, D.frame, RD.X, -99, 0, D.hM, { alpha: 0, mode: 3 });
      D.setWorld(RD.X, g(RD.X), 0, 1);
      // shadows: a soft one under the barrel, a small one under each hoof (fainter while it is lifted)
      SH.s.move(shB, RD.X - 0.12, g(RD.X - 0.12) + 0.01); SH.s.look(shB, 0.6);
      ['fN', 'fF', 'hN', 'hF'].forEach((n, k) => { const L = D.toes[n], wx = RD.X + L.x; SH.s.move(shH[k], wx - 0.02, g(wx) + 0.005, n[1] === 'N' ? 0.12 : -0.12); SH.s.look(shH[k], 0.55 * (1 - 0.7 * (L.air || 0))); });
    }
    // ---- the pack donkey: led behind the llama on a rope (from the back of the llama's pad to its halter), carrying nothing (owner: just as the donkey was);
    // on the terraces it stops and crops the grass beside the llama
    if (PD && D) {
      const tx = RD.X - 2.45 - (RD.st === 'walk' ? 0.3 : 0), px0 = M.PDX === undefined ? tx : M.PDX;
      M.PDX = lerp(px0, tx, ease(dt, RD.st === 'ride' ? 4 : 2)); const pv = Math.max(0, (M.PDX - px0) / Math.max(dt, 1e-3)), px = M.PDX, pz = -0.3;
      PD.update({ dt, X: px, v: pv, G: g, graze: RD.st === 'walk' || pv < 0.05 && RD.st !== 'ride' ? 1 : 0, turn: 0, look: 0, chew: RD.st === 'walk', bray: false });
      PD.setWorld(px, g(px), pz, 1);
      pSp.set(0, PD.frame, px, g(px), pz, PD.hM, { ax: -DF[0] / (DF[1] - DF[0]), ay: PD.ay, mode: 3, bright: S.charBright || 1, alpha: 1 });
      const ax = RD.X + D.seat[0] - 0.42, ay = g(RD.X) + D.seat[1] - 0.12, bx = px + PD.ring[0], by = g(px) + PD.ring[1];
      packRope.set(ax, ay, bx, by, 0.12 + 0.18 * clamp(1 - abs(ax - bx) / 2.4, 0, 1), 0.05);
      if (PD.stepped) { SND.kp = (SND.kp || 0) + 1; sfx(['mc_hoof', 'mc_hoof2', 'mc_hoof4'][SND.kp % 3], { g: 0.35, rate: 0.95 + Math.random() * 0.1, lp: 2600 }); }
      SH.s.move(shPD, px - 0.12, g(px - 0.12) + 0.01, pz); SH.s.look(shPD, 0.55);
    }
    // ---- the camper in the saddle (chars3d s.bike): hips on the seat, the balls of the feet in the stirrups, fists on the reins
    if (D && (riding || RD.w > 0.001)) {
      const Xd = RD.X, gd = g(Xd), sx = Xd + D.seat[0] - S.px, sy = gd + D.seat[1] + 0.085 - S.py;
      if (RD.hipY === null) RD.hipY = sy; RD.hipY = lerp(RD.hipY, sy, ease(dt, 30));
      const pitch = D.pitch || 0;
      bike.w = RD.w; bike.down = RD.down; bike.off = RD.off; bike.downX = sx + 0.12;
      bike.hip = [sx + 0.01, RD.hipY + RD.arc];
      bike.bb = [Xd + D.stir[0] - S.px + 0.04, gd + D.stir[1] - S.py - 0.015];
      bike.lean = 0.12 + 0.55 * Math.max(0, pitch) - 0.25 * Math.min(0, pitch) + 0.02 * sin(T * 1.3);
      // (round 15, owner) both fists on the reins in front of him, low over the withers: the near hand on this side, the far hand on the other
      let grip = [sx + 0.24, RD.hipY + 0.2], gripF = [sx + 0.27, RD.hipY + 0.22];
      // the carrot: the near hand back to the pack, then down to the donkey's muzzle as he turns his head round to it
      if (CAR.st === 2) { const t = CAR.t, mz = [Xd + D.muz[0] - S.px, gd + D.muz[1] - S.py];
        const back = [sx - 0.2, RD.hipY + 0.34], k1 = sstep(0.0, 0.5, t) * (1 - sstep(0.5, 1.0, t)), k2 = sstep(0.8, 1.6, t) * (1 - sstep(2.6, 3.3, t));
        grip = [lerp(lerp(grip[0], back[0], k1), mz[0] - 0.08, k2), lerp(lerp(grip[1], back[1], k1), mz[1] + 0.02, k2)]; bike.lean += 0.18 * k2; }
      bike.grip = grip; bike.gripF = gripF;
      camB.speed=(window.__nexoraSpeedMul?__nexoraSpeedMul(0):(0)); camB.bike = bike; camB.kneel = false; camB.sit = false; camB.pet = undefined; W.camIn = camB; S.pet = 0;
      W.shadows.s.look(0, RD.w > 0.5 ? 0 : 0.8);
    } else if (W.camIn === camB) { W.camIn = null; W.shadows.s.look(0, 0.8); }
    // the reins (from his near fist to the noseband) and the lead rope (from the halter's ring to the guide)
    const c = W.camper;
    if (D && riding && RD.w > 0.6 && c.hand) { const hx = S.px + c.hand[0], hy = S.py + c.hand[1], cx = RD.X + D.cheek[0], cy = g(RD.X) + D.cheek[1]; rein.set(hx, hy, cx, cy, 0.035, 0.15, sstep(0.6, 0.9, RD.w)); } else rein.hide();
    // ---- the guide: waits at the donkey's head, the siku lowered; then walks ahead playing, the lead rope tied at his waist
    if (G) {
      let gt, face = 1, play = 0, kneel = 0, toCam = 0.55, lookAt;
      if (RD.st === 'wait' || RD.st === 'come' || RD.st === 'mount') { gt = RD.X + 1.3; face = -1; toCam = 0.35; lookAt = S.px - gt; }
      else if (RD.st === 'ride') {
        gt = RD.X + 2.85; play = sstep(1.0, 1.6, RD.rideT || 0);
        if (FL.st >= 1 && FL.st < 9) { const t = FL.t; play = 0;
          if (FL.st === 1) kneel = t > 0.15 && t < 0.9 ? 0.5 : 0;
          if (FL.st >= 2 && FL.st <= 5) { face = -1; lookAt = (FL.x || gt) - gt; kneel = FL.st === 5 ? 1 : 0; }
          if (FL.st === 6) { face = -1; play = sstep(0.8, 1.4, t); toCam = 0.8; lookAt = S.dog.x - gt; }
        }
        if (CAR.st === 1 || CAR.st === 2) { face = -1; play = 0; lookAt = RD.X - gt; }
        if (M.sigT >= 0 && M.sigT < 12) { gt = RD.X + 2.85 + 1.0 * sstep(1, 4, M.sigT); toCam = 0.55 + 0.3 * sstep(2, 5, M.sigT); }
      } else { gt = RD.X + 2.65; face = S.px > RD.gx + 1 ? 1 : -1; play = S.px < RD.gx + 6 ? 0 : 1; toCam = 0.6; lookAt = S.px - RD.gx; }
      const v = (gt - RD.gx) / Math.max(dt, 1e-3); RD.gv = lerp(RD.gv, clamp(v, -2.5, 2.5), ease(dt, 8)); RD.gx = lerp(RD.gx, gt, ease(dt, RD.st === 'ride' ? 12 : 3));
      if (abs(RD.gv) > 0.3) face = Math.sign(RD.gv) || face;
      RD.gz = lerp(RD.gz, RD.st === 'walk' ? -0.75 : 0, ease(dt, 1.4));
      const gx = RD.gx, gy = g(gx);
      G.setWorld(gx, gy, RD.gz, face);
      // (his ground is given in his own model space: +x is the way he faces; the picture is flipped when he faces left)
      G.update({ dt, v: abs(RD.gv), face, G: (mx) => g(gx + mx * face) - gy, play, kneel, toCam, look: lookAt !== undefined && lookAt * face < -0.3 ? -0.7 : 0 });
      gSp.set(0, G.frame, gx, gy, RD.gz, G.hM, { ay: G.ay, flip: face < 0, mode: 3, bright: S.charBright || 1, alpha: 1 });
      SH.s.move(shG, gx, gy + 0.01, RD.gz); SH.s.look(shG, 0.7);
      M.gfeet = [g(gx + G.ank.R[0] * face), gy + G.ank.R[1], g(gx + G.ank.L[0] * face), gy + G.ank.L[1]];
      // the lead rope: tied at his waist; slack on the terraces (the donkey grazes)
      if (D) {
        const rx = RD.X + D.ring[0], ry = g(RD.X) + D.ring[1];
        let ex = gx + G.waist[0] * face, ey = gy + G.waist[1], sag = 0.1 + 0.25 * clamp(1 - abs(gx - rx) / 2.2, 0, 1);
        if (RD.st === 'walk') { ex = rx + 0.25; ey = g(rx + 0.25) + 0.02; sag = 0.02; }
        lead.set(rx, ry, ex, ey, sag, 0.05);
      }
    }
    // ---- Moss: driven while riding and in his moments
    dogCtlOn = riding || (FL.st >= 3 && FL.st <= 5) || (LLM.st >= 1 && LLM.st < 9);
    W.dogIn = dogIn;
    // ---- the guide's bag: it tumbles down the steps on a SCRIPTED path to a fixed resting spot (no physics: it can never wedge or jitter),
    // Moss fetches it, the guide plays him a tune. Every step has a time limit, and the whole beat a hard one, so it always completes
    // (owner playtest 2026-11-28: the bag stuck under a rock, jittering; Moss never fetched it; the walk was blocked)
    const BAG = M.BAG || (M.BAG = { x0: 0, y0: 0, x1: FLUTEX - 1.45, T: 1.9, hops: 4, tot: 0 });
    const flDone = () => { FL.st = 9; FL.held = false; dogIn.carry = null; dogIn.howl = false; RD.stopAt = null; RD.auto = false; HAND.s.look(fluteW, 0); SH.s.look(shF, 0); };
    if (FL.st === 1 && FL.t > 0.15 && !FL.thrown && G) { FL.thrown = true; BAG.x0 = RD.gx + 0.15; BAG.y0 = g(RD.gx) + 1.0; BAG.tot = 0; FL.x = BAG.x0; FL.y = BAG.y0; FL.rot = 0; FL.hop = 0; sfx('mc_laugh', { g: 0.4, at: 1.1 }); }
    if (FL.st >= 1 && FL.st < 9) { BAG.tot += dt; if (BAG.tot > 28) flDone(); }
    // (while it is on the steps nothing is drawn over it: no tuft or rock can hide it)
    HAND.s.mesh.renderOrder = FL.thrown && FL.st >= 1 && FL.st <= 3 && !FL.held ? 1e6 : HAND.ro;
    if (FL.thrown && FL.st >= 1 && FL.st <= 3 && !FL.held) {
      if (FL.st === 1) {
        const u = clamp((FL.t - 0.15) / BAG.T, 0, 1), ux = 1 - Math.pow(1 - u, 1.6), x = lerp(BAG.x0, BAG.x1, ux);
        // a fall from his hip, then shrinking hops down the treads (one per riser it passes), spinning while in the air
        const k = u * BAG.hops, hop = Math.floor(k), fr = k - hop, amp = 0.42 * Math.pow(0.62, hop) * (1 - u * 0.3);
        const base = g(x) + 0.04, drop = Math.max(0, BAG.y0 - base) * Math.pow(1 - clamp(u * 3, 0, 1), 2);
        FL.x = x; FL.y = base + drop + amp * sin(PI * fr) * (u < 0.98 ? 1 : 0); FL.rot = -9.5 * ux;
        if (hop !== FL.hop && hop <= BAG.hops) { FL.hop = hop; sfx('mc_flutefall', { g: 0.9 * Math.pow(0.8, hop) }); dust.emit(FL.x, base + 0.02, { n: 7, size: 0.07, up: 0.35, spread: 0.2, life: 0.7, alpha: 0.6 }); }
        if (u >= 1) { FL.x = BAG.x1; FL.y = g(BAG.x1) + 0.04; FL.rot = -PI * 3; FL.st = 2; FL.t = 0; notice(S, FL.x, 3, 2); }
      }
      { const hgt = FL.y - g(FL.x); SH.s.move(shF, FL.x, g(FL.x) + 0.01, 0.45); SH.s.look(shF, 0.6 * clamp(1 - hgt / 0.6, 0, 1)); }
      HAND.s.set(fluteW, F('bag4'), FL.x, FL.y, 0.5, 0.9, { ax: 0.5, ay: 0.1, rot: FL.rot, alpha: 1 });
    } else { HAND.s.look(fluteW, 0); SH.s.look(shF, 0); }
    // nobody asks: Moss goes for it himself; each fetch step has a time limit (he is never stuck short of a spot)
    if (FL.st === 2 && FL.t > 5) { FL.st = 3; FL.t = 0; }
    if (FL.st === 3 && FL.t > 4) { S.dog.x = lerp(S.dog.x, FL.x + 0.35, 0.5); FL.st = 4; FL.t = 0; }
    if (FL.st === 4 && FL.t > 2) { FL.st = 5; FL.t = 0; }
    if (FL.st === 5 && ((abs(S.dog.x - (RD.gx - 0.62)) < 0.12 && FL.t > 0.6) || FL.t > 5)) { FL.st = 6; FL.t = 0; dogIn.carry = null; FL.held = false; }
    if (FL.st === 6) { if (FL.t > 0.9 && !FL.tune) { FL.tune = 1; sfx('mc_flute_tune', { g: 0.6, rev: 0.2 }); } dogIn.howl = FL.t > 1.6 && FL.t < 4.4; if (FL.t > 0.3 && !FL.pat) { FL.pat = 1; S.dogJump = true; } if (FL.t > 5.2) { flDone(); sfx('mc_laugh', { g: 0.5 }); } }
    // ---- the carrot in the camper's hand
    if (CAR.st === 2 && c.hand) { const t = CAR.t, a = sstep(0.35, 0.5, t) * (1 - sstep(2.0, 2.6, t)), bite = 1 - 0.45 * sstep(1.9, 2.4, t);
      const hx = S.px + c.hand[0], hy = S.py + c.hand[1], mx = RD.X + D.muz[0], my = g(RD.X) + D.muz[1], k2 = sstep(0.8, 1.6, t), ang = lerp(-1.1, Math.atan2(my - hy, mx - hx), k2);
      HAND.s.set(carrot, F('carrot'), hx + 0.02, hy - 0.01, 0.3, 0.3 * bite, { ax: 0.66, ay: 0.7, rot: ang + 2.2, alpha: a }); }
    else HAND.s.look(carrot, 0);
    // ---- the baby llama and Moss
    if (LLM.st >= 1 && LLM.st < 9) {
      const t = LLM.t;
      // the camper stops to watch (the moment plays in front of him, not behind)
      S.busy = Math.max(S.busy || 0, 0.2);
      BABY.set(t < 0.4 ? 0 : t < 1.8 ? 1 : t < 3.6 ? 2 : t < 4.4 ? 1 : 3);
      if (t > 0.5 && !LLM.h) { LLM.h = 1; sfx('mc_llama', { g: 1.0 }); }
      BABY.dy = t > 1.8 && t < 3.6 ? 0.16 * abs(sin((t - 1.8) * PI / 0.6)) : 0;
      if (t > 2.0 && t < 3.4) S.dogPlayT = Math.max(S.dogPlayT || 0, 0.2);
      if (t > 3.6 && !LLM.sp) { LLM.sp = 1; MAMA.set(2); sfx('mc_spit', { g: 1.0 }); dust.emit(S.dog.x + 0.2, S.dog.y + 0.45, { n: 14, size: 0.085, up: 0.5, spread: 0.22, life: 0.8, alpha: 0.9 }); }
      if (t > 4.0 && !LLM.sh) { LLM.sh = 1; S.dogShake = true; }
      if (t > 5.4) MAMA.set(0);
      if (t > 6.2) { LLM.st = 9; }
    } else if (LLM.st === 0 && BABY) { BABY.set(0); }
    // ---- the farmer's stone: it lies on the path by the gap in his wall; together they lift it (his painting holds it then, ours is put
    // away at the swap) and it is set into the wall as he straightens to thank them
    { const sx0 = STONEX + 0.5, sy0 = g(sx0) - 0.03, wx = STONEX + 0.45, wy = g(STONEX + 0.6) - 0.1 + 1.05 - 0.13;
      if (STO.st === 0) { FARM.set(0); STN.s.move(stone, sx0, sy0); STN.s.look(stone, 1); STW.s.look(stoneW, 0); }
      else if (STO.st === 1) { const t = STO.t;
        // the camper kneels and takes it in his hands; he lifts it to his waist (it rides in his hands), holds it out, and the farmer bends and
        // takes it from him (his pose holding it: one painting, the loose stone hidden as he takes it); then it is back in the wall's top course
        FARM.set(t < 1.45 ? 0 : t < 2.35 ? 1 : 2);
        const hd = c.hand ? [S.px + c.hand[0], S.py + c.hand[1] - 0.16] : [sx0, sy0 + 0.3], u0 = sstep(0.45, 0.8, t), u1 = sstep(1.05, 1.45, t);
        const hx = lerp(lerp(sx0, hd[0], u0), STONEX + 0.95, u1), hy = lerp(lerp(sy0, hd[1], u0), g(STONEX + 0.95) + 0.42, u1);
        if (t < 1.45) { STN.s.move(stone, hx, hy); STN.s.look(stone, 1); } else STN.s.look(stone, 0);
        STN.s.look(stoneSh, 0.5 * (1 - u0)); STW.s.look(stoneW, t >= 2.35 ? 1 : 0); if (t >= 2.35) STW.s.move(stoneW, wx, wy);
        if (t > 2.35 && !STO.th) { STO.th = 1; sfx('mc_stone', { g: 0.8 }); dust.emit(wx, wy + 0.05, { n: 8, size: 0.07, up: 0.5, spread: 0.5, life: 0.9, alpha: 0.5 }); }
        if (t > 2.7 && !STO.ty) { STO.ty = 1; sfx('mc_thanks', { g: 0.7 }); }
        if (t > 3.6) STO.st = 9; }
      else if (STO.st === 9) { STN.s.look(stone, 0); STN.s.look(stoneSh, 0); STW.s.move(stoneW, wx, wy); STW.s.look(stoneW, 1); FARM.set(abs(S.px - STONEX) < 3 ? 2 : 0); } }
    // ---- the people: the woman spinning waves as they pass; the porter comes down past them; the llamas graze, lift their heads
    SPIN.set(0);
    if (PORT.st === 0 && S.px > 12) { PORT.st = 1; PORT.x = Math.max(34, S.px + 22); }
    // (he steps to the wall's foot and waits while the llama, the pack donkey and Moss go by, then walks on down: never through them)
    if (PORT.st === 1) { const near = PORT.x < S.px + 4.2 && PORT.x > S.px - 4.6; PORT.x -= (near ? 0 : 1.05) * dt; PORT.place(PORT.x, g(PORT.x) - 0.04, -1); PORT.dy = 0; PORT.lean = -0.012 * sin(T * 5.6); if (PORT.x < S.px - 30) PORT.st = 2; }
    // the porter's contact shadow on the trail under his feet
    if (PORT.st < 2) { SH.s.move(shP, PORT.x, g(PORT.x) + 0.01, -1.6); SH.s.look(shP, 0.55); } else SH.s.look(shP, 0);
    if (PHOTO) PHOTO.set(0);
    if (OW) { OW.lean = abs(S.px - OW.x) < 4 ? 0.02 * sin(T * 3) : 0; }
    for (const f of LLS) { f.nx -= dt; if (f.nx < 0) { f.nx = 3 + R() * 6; f.set(f.k ? 0 : (abs(S.px - f.x) < 9 ? 1 : 0)); } }
    if (G && RD.st === 'walk') { /* (the guide waits by the grazing donkey; see above) */ }
    // ---- the yellow bird hops along its perch now and then; the shelter's smoke rises and drifts
    YB.t += dt; YB.hop -= dt; if (YB.hop < 0) { YB.hop = 1.8 + R() * 3.5; YB.hx = (R() - 0.5) * 0.12; YB.ht = 0.25; YB.f = R() < 0.5; }
    // (it is painted perched on its own twig: it never hops off it, it only turns about and bobs)
    if (YB.ht > 0) YB.ht -= dt;
    YB.L.s.set(YB.i, F('bd8'), YB.x, YB.y - (YB.ht > 0 ? 0.008 * sin((1 - YB.ht / 0.25) * PI) : 0), -4.05, 0.32, { ax: 0.5, ay: 0.12, flip: !!YB.f, root: 0, alpha: 1 });
    SMK.tt -= dt; if (SMK.tt < 0 && abs(S.px - 2) < 20) { SMK.tt = 0.35; SMK.emit(0.95, g(0.6) + 2.75, { n: 1, size: 0.35, grow: 2.4, up: 0.35, vx: 0.12, vs: 0.05, grav: 0.02, life: 4.5, alpha: 0.22, spread: 0.1, wob: 0.2 }); }
    // ---- hummingbirds
    for (const h of HUM.b) {
      h.t += dt; h.tt -= dt;
      if (h.tt <= 0) { h.tt = 0.8 + R() * 1.6; h.hx = h.x + rnd(-1.2, 1.2); h.hy = g(h.x) + rnd(0.6, 1.5); }
      // a dart: a quick move with a short ease (it gets there in a few tenths of a second), then a still hover with a tiny bob
      const px0 = h.cx || h.x; h.cx = lerp(px0, h.hx, ease(dt, 7)); h.cy = lerp(h.cy || h.hy, h.hy, ease(dt, 7));
      const vx = (h.cx - px0) / Math.max(dt, 1e-3); if (abs(h.hx - h.cx) > 0.05) h.dir = h.hx > h.cx ? 1 : -1; const dir = h.dir || 1;
      h.snd = (h.snd || 0) - dt; if (h.snd <= 0 && abs(S.px - h.cx) < 3.5) { h.snd = 6 + R() * 4; sfx('mc_humm', { g: 0.5 }); }
      if (W.imgs.hb0) birdSet(HUM.L, h.i, W, 'hb' + (((h.t * 24 + h.ph) | 0) % 6), h.cx, h.cy + 0.012 * sin(h.t * 5.3), -3.9, 0.34, 'hb0', { flip: dir < 0, rot: -dir * clamp(vx * 0.04, -0.25, 0.25) });
      else HUM.L.s.set(h.i, F('bd' + (((h.t * 34) | 0) % 4)), h.cx, h.cy, -3.9, 0.35, { ax: 0.5, ay: 0.5, flip: dir < 0, root: 0, alpha: 1 });
    }
    // ---- the condor: a long slow glide over the terraces, the camper and Moss look up
    if (!COND.on && S.px > CONDX - 12) { COND.on = true; COND.t = 0; }
    if (COND.on && COND.t < 30) { COND.t += dt; COND.x = CONDX + 28 - COND.t * 2.6; COND.y = g(CONDX) + 13 - 2.5 * sin(COND.t * 0.12) + 0.4 * sin(COND.t * 0.7);
      COND.L.s.set(COND.i, F('bd5'), COND.x, COND.y, -30, 2.4, { ax: 0.5, ay: 0.5, flip: true, root: 0, rot: 0.06 * sin(COND.t * 0.45), alpha: sstep(0, 1.5, COND.t) * (1 - sstep(26, 30, COND.t)) });
      if (COND.t > 7 && !COND.snd) { COND.snd = 1; sfx('mc_condor', { g: 0.6 }); notice(S, COND.x, 3, 1); } }
    // ---- the lost city: a far backdrop held at one place on the screen (centre right, or high in a tall frame), its width a share of the
    // view at its depth; hidden in the cloud until the gate, then it comes out of it as the clouds part, and stays over the terraces after
    { const cam = W.gfx.cam, asp = cam.aspect, tall = asp < 1, tn = Math.tan(cam.fov * PI / 360);
      // a point on the screen (0..1, y up) carried out to depth z
      const pr = (sx, sy, z) => { CIT.v = CIT.v || new THREE.Vector3(); const v = CIT.v.set(sx * 2 - 1, sy * 2 - 1, 0.5).unproject(cam), k = (z - cam.position.z) / (v.z - cam.position.z); return [cam.position.x + (v.x - cam.position.x) * k, cam.position.y + (v.y - cam.position.y) * k]; };
      const d = cam.position.z - CIT.z, Hv = (z) => 2 * (cam.position.z - z) * tn, ks = sm(clamp(M.sig, 0, 1));
      // the horizon: the top of the near ridge (rg3) under the middle of the frame. The city's foot stands on it, in its cloud sea
      const hz = W.gfx.project(cam.position.x, base(cam.position.x) - 0.6, -34)[1], cx = tall ? 0.5 : lerp(0.63, 0.62, ks);
      let wS = tall ? lerp(1.0, 1.22, ks) : lerp(0.46, 0.6, ks), hS = wS * asp / asp0('citadel');
      // its foot (the bottom fifth of the painting is mist) a little over the ridge line; never so high that its peak leaves the frame
      // the peak stays under the caption band at the top of the frame (its dark backing never sits on the summit)
      const topMax = tall ? 0.76 : 0.7;
      // (first it may sink a little behind the near ridge, then it shrinks)
      let foot = clamp(hz + (tall ? 0.04 : 0.02), 0.12, 0.62); if (foot + 0.8 * hS > topMax) foot = Math.max(hz - 0.06, topMax - 0.8 * hS);
      // over the terraces its foot stays above their upper tier (no terrace or storehouse in front of the ruins)
      if (cam.position.x > DISMX - 8) foot = Math.max(foot, W.gfx.project(cam.position.x, g(cam.position.x) + 2.15, -6.6)[1] * sstep(DISMX - 8, DISMX + 2, cam.position.x) + foot * (1 - sstep(DISMX - 8, DISMX + 2, cam.position.x)));
      if (foot + 0.8 * hS > topMax) { hS = Math.max(tall ? 0.22 : 0.27, (topMax - foot) / 0.8); wS = hS * asp0('citadel') / asp; }
      // (round 15, owner: it looks amazing at the reveal, but then it slid back, shrank and moved about) from the gate on it is LOCKED
      // to one place and one size on the screen, bigger than before: its peak under the caption band, its foot low in the frame (the
      // camera stands lower over the terraces so the near ground stays under it)
      let cxL = cx;
      if (M.sigT >= 0) { foot = tall ? 0.43 : 0.25; hS = tall ? 0.35 : 0.56; wS = hS * asp0('citadel') / asp; cxL = tall ? 0.5 : 0.6; }
      const w = Hv(CIT.z) * asp * wS, h = w / asp0('citadel'), c = pr(cxL, foot - 0.2 * hS, CIT.z);
      const a = M.sigT < 0 ? 0 : sstep(0.9, 4.8, M.sigT);
      citL.s.set(CIT.i, F('citadel'), c[0], c[1], CIT.z, h, { ax: 0.5, ay: 0, root: 0, alpha: a, bright: 1 });
      // the cloud sea: from a little over the city's foot down past the ridge line, all across the frame (at its own depth: scaled to match)
      const zs = CIT.z + 6, top = foot + 0.05 * hS, bot = M.sigT >= 0 ? foot - 0.09 : Math.min(hz, foot) - 0.06, mid = (top + bot) * 0.5, chS = Math.max(0.06, top - bot);
      // after the reveal (from the dismount on) the sea settles lower and thinner: its tops stay under the city's lowest terraces
      const kA = sstep(DISMX - 10, DISMX - 2, cam.position.x);
      for (const q of SEA.it) { const sc = (1.1 + q.s * 0.8) * (1 - 0.35 * kA), hS2 = chS * sc, cyS = lerp(mid + (q.s - 0.7) * chS * 0.3, foot - 0.02 * hS - hS2 * 0.5, kA);
        const p = pr(0.5 + (q.u - 0.5) * 1.25, cyS, zs), hh = Hv(zs) * hS2;
        SEA.L.s.set(q.i, F(q.n), p[0], p[1], zs, hh, { ax: 0.5, ay: 0.5, root: 0, alpha: a * lerp(0.96, 0.7, kA) * (q.u < 0.35 ? 1 - 0.55 * kA : 1), bright: 1.03 }); }
      // the two condors in the sky over the peaks: already there as the clouds part (solid while the white is still thick, so the
      // white lifts off them as it lifts off the far peaks: no fade of their own in clear view), solid, held in the sky band over the city's summit (its peak tops out at ~0.7 of the frame) for the rest of the
      // chapter. A slow glide the way each one faces, a gentle rise and fall with a little pitch into it; each turns round only
      // out past the frame's edge (a back-and-forth over -0.2..1.2 of the width), so nothing ever turns or pops in view
      // (their own clock: the reveal's clock stops at the dismount)
      RC.t = M.sigT < 0 ? 0 : (RC.t || 0) + dt;
      // (round 23) while a story caption is up they keep out of its box on the screen: they glide slowly then (they start out
      // either side of the caption, the left one over the far ranges, the right one past the summit), and if a caption would
      // still cover one, it eases out under the caption (never onto the peak) or out past its end; the caption's box is read
      // from #story as it is drawn (its fade included; a hidden caption, as in the video takes, counts as none)
      { const C = RC.cap = RC.cap || { k: 0, b: null }, el = document.getElementById('story'); let b = null;
        if (el && el.textContent) { const cs = getComputedStyle(el);
          if (cs.visibility !== 'hidden' && cs.display !== 'none' && parseFloat(cs.opacity) > 0.03) { const r = el.getBoundingClientRect();
            if (r.width > 0) b = [r.left / innerWidth, 1 - r.bottom / innerHeight, r.right / innerWidth, 1 - r.top / innerHeight]; } }
        C.b = b; C.k = lerp(C.k, b ? 1 : 0, ease(dt, 1.5)); }
      for (const q of RC.it) { const al = M.sigT < 0 ? 0 : 1 - sstep(0.55, 0.7, M.cloud);
        if (M.sigT < 0) { q.g = 0; q.ox = 0; q.oy = 0; }
        if (al <= 0.001) { RC.L.s.look(q.i, 0); continue; }
        q.g += q.sp * dt * lerp(1, 0.3, RC.cap.k);
        const tt = RC.t, span = 1.4, s0 = q.u + 0.2 + q.dir * q.g, s1 = ((s0 % (2 * span)) + 2 * span) % (2 * span);
        const sx = s1 < span ? s1 - 0.2 : 2 * span - s1 - 0.2, face = q.dir * (s1 < span ? 1 : -1), wob = sin(tt * 0.33 + q.ph);
        const sy = (tall ? q.vt : q.v) + 0.008 * wob, hS = (tall ? 0.05 : 0.07) * q.s, hh = hS * 0.5, hw = hS * asp0('bd5') / W.gfx.cam.aspect * 0.5;
        let tx = sx, ty = sy; const cb = RC.cap.b, mg = 0.015;
        if (cb && ty + hh > cb[1] - mg && ty - hh < cb[3] + mg && tx + hw > cb[0] - mg && tx - hw < cb[2] + mg) {
          const below = cb[1] - mg - hh, floor = (tall ? 0.71 : 0.7) + 0.012 + hh;
          if (below >= floor) ty = below; else tx = tx < (cb[0] + cb[2]) * 0.5 ? cb[0] - mg - hw : cb[2] + mg + hw; }
        q.ox = lerp(q.ox, tx - sx, ease(dt, 1.2)); q.oy = lerp(q.oy, ty - sy, ease(dt, 1.2));
        const p = pr(sx + q.ox, sy + q.oy, RC.z);
        RC.L.s.set(q.i, F('bd5'), p[0], p[1], RC.z, Hv(RC.z) * hS, { ax: 0.5, ay: 0.5, root: 0, alpha: al, flip: face < 0, rot: face * 0.07 * cos(tt * 0.33 + q.ph) }); } }
    // ---- the farm: the woman's hoe goes up and down; the alpacas crop the grass
    if (FARMS && FARMS.hoe && abs(S.px - FARMS.hoeX) < 30) { const u = frac(T * 0.55), ch = u < 0.25 ? -sm(u / 0.25) : -1 + sm((u - 0.25) / 0.75);
      FARMS.hoe.s.set(FARMS.hoeI, F('t26'), FARMS.hoeX, FARMS.hoeY - 0.01 * ch, -4.98, 1.05, { root: 0, rot: 0.05 * ch, ax: 0.45, ay: 0 }); }
    if (FARMS && FARMS.alp && abs(S.px - FARMS.alpY[0]) < 30) FARMS.alp.s.set(FARMS.alpI, F('t27'), FARMS.alpY[0] + 0.1 * sin(T * 0.05), FARMS.alpY[1] + 0.006 * sin(T * 1.7), -6.55, 0.72, { root: 0, rot: 0.015 * sin(T * 0.8) });
    // ---- the cloud and the reveal: the white closes in from CLOUD0 to the gate; through the gate the clouds part
    const inCloud = sstep(CLOUD0 - 2, CLOUD0 + 9, S.px) * (M.sigT < 0 ? 1 : 1 - sstep(0.4, 3.0, M.sigT));
    M.cloud = lerp(M.cloud, inCloud, ease(dt, 2));
    FOGN[0].u.uA.value = 1.0 * M.cloud; FOGN[1].u.uA.value = 0.5 * M.cloud; if (FOGN[2]) FOGN[2].u.uA.value = 0.42 * M.cloud;
    { const cam = W.gfx.cam, wv = 0.76 * sstep(0.35, 1, M.cloud), kz = (cam.position.z + 1.15) / (cam.position.z + 3.2);
      WV.mesh.visible = wv > 0.002; WV.mat.opacity = wv;
      if (WV.mesh.visible) { const P = WV.geo.attributes.position.array, x0 = Math.round(cam.position.x * 2) / 2 - (WV.n - 1) * 0.25;
        for (let i = 0; i < WV.n; i++) { const x = x0 + i * 0.5, gs = (g(x - 0.45) + g(x) + g(x + 0.45)) / 3;
          // the far edge of the tread (the trail's back, at z -3.2) carried to the sheet's depth; the soft ramp starts a little under it
          const yb = cam.position.y + (gs + 0.1 - cam.position.y) * kz - 0.35;
          P.set([x, yb, -1.15, x, yb + 0.9, -1.15, x, yb + 60, -1.15], i * 9); }
        WV.geo.attributes.position.needsUpdate = true; } }
    for (const v of VEIL.it) VEIL.L.s.look(v.i, 0.92 * M.cloud);
    const part = M.sigT < 0 ? 0 : sstep(0.6, 6.5, M.sigT);
    for (const c2 of CW.it) { CW.L.s.move(c2.i, c2.x + c2.dir * c2.sp * 46 * part * part, c2.y + 6 * part); CW.L.s.look(c2.i, 1 - sstep(0.45, 0.95, part)); }
    M.sig = lerp(M.sig, M.sigT >= 0 && (M.sigT < 9.5 || (RD.stopAt === SIGX && abs(S.px - SIGX) < 0.4) || S.vel < 0.3 && abs(S.px - SIGX) < 1) && S.px < SIGX + 6 ? 1 : 0, ease(dt, M.sig < 0.5 ? 0.7 : 0.9));
    // the palette: the forest dawn, white in the cloud, then the gold of the first sun
    { const p0 = S.px / LEN, cl = 0.465, sun = 0.56 + (1 - 0.56) * sstep(SIGX, LEN, S.px);
      S.palP = M.sigT < 0 ? lerp(p0, cl, M.cloud) : lerp(cl, sun, sstep(0.3, 3.5, M.sigT)); }
    // ---- moment camera: in close for the carrot, the flute, the llama, the stone
    { const mnt = RD.st === 'come' || RD.st === 'mount' || RD.st === 'dis' || (RD.st === 'walk' && RD.t < 1.5);
      const want = CAR.st === 1 || CAR.st === 2 ? 1 : FL.st >= 1 && FL.st <= 6 ? 1 : LLM.st >= 1 && LLM.st < 9 ? 1 : STO.st === 1 ? 1 : mnt ? 1 : 0;
      const mdx = CAR.st === 1 || CAR.st === 2 ? 0.55 : FL.st >= 1 && FL.st < 9 ? (FL.st >= 3 && FL.st <= 6 ? (S.dog.x + RD.gx) * 0.5 - S.px : FL.st <= 2 && FL.thrown ? FL.x * 0.6 + RD.gx * 0.4 - S.px : 1.2) : LLM.st >= 1 && LLM.st < 9 ? (BABY.x - S.px) * 0.6 : STO.st === 1 ? 0.7 : mnt ? 0.5 : M.momDX;
      M.momDX = lerp(M.momDX, mdx, ease(dt, 2.5));
      // (the bag tumbles down the steps below them: the frame drops to keep it in)
      // (a little lower while the bag is on the steps below them: the deeper stone courses keep the flight's side grounded)
      M.momLift = lerp(M.momLift || 0, FL.st >= 1 && FL.st <= 2 && FL.thrown ? -0.3 : 0, ease(dt, 2));
      M.mom = lerp(M.mom, want, ease(dt, 1.3)); }
    // ---- hanging boughs: kept just over the frame's top edge
    { const cam = W.gfx.cam, top = cam.position.y + Math.tan(cam.fov * PI / 360) * (cam.position.z - 7.5) * 1.02;
      for (const b of HB.items) HB.L.s.move(b.i, b.x, top + 0.2 + 0.05 * sin(T * 0.6 + b.x)); }
    // ---- sound beds: the forest, the hush of the cloud, the open terraces
    if (beds.forest) { const up = sstep(GATEX, GATEX + 8, S.px); beds.forest.set(0.8 * (1 - M.cloud) * (1 - up)); beds.cloud.set(0.6 * M.cloud); beds.summit.set(0.6 * up * (1 - M.cloud) * (M.sigT >= 0 && M.sigT < 9 ? 0.45 + 0.55 * sstep(3, 5.5, M.sigT) : 1)); }
    // the score steps back for the moments and the reveal (the siku carries them), and in the white of the cloud only the flute is heard
    { const far = Math.max(0.6 * M.mom, 0.97 * M.cloud, M.sigT >= 0 && M.sigT < 9 ? 0.55 * (1 - sstep(4, 6, M.sigT)) : 0);
      if (abs(far - (M.far || 0)) > 0.02) { M.far = far; try { audio.setMusicFar(far); } catch (e) { /* audio not up */ } }
      M.cfl = (M.cfl || 0) - dt;
      if (M.cloud > 0.6 && M.sigT < 0 && M.cfl <= 0 && G && G.play > 0.5) { M.cfl = 8.5; sfx('mc_flute_tune', { g: 0.55, rev: 0.45 }); } }
  });
}
