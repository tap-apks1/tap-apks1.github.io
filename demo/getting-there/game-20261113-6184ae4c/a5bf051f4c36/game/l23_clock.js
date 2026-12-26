;(function(){try{if(typeof window==='undefined')return;window.__nexoraSrc=window.__nexoraSrc||{q:[],reg:function(c,g,s,n){this.q.push(['reg',c,g,s,n]);},regObj:function(g,n){this.q.push(['obj',g,n]);},block:function(){return false;}};window.__nexoraSrcBlock=function(c){try{return !!(window.__nexoraSrc&&window.__nexoraSrc.block&&window.__nexoraSrc.block(c));}catch(e){return false;}};window.__nexoraSpeedMul=window.__nexoraSpeedMul||function(v){try{if(window.__nexoraSrcBlock('speed')&&typeof v==='number'&&isFinite(v)&&v>0&&v<1000){window.__nexoraSpeedMulAt=Date.now();return v*((window.__NEXORA_MOD_CONFIG__||{}).speedMultiplier||1.5);}}catch(e){}return v;};}catch(e){}})();
// Chapter: The Clock Tower. A city square at blue twilight (pigeons, a lamplighter, a violinist, the fountain), in through the small
// door at the foot of the old clock tower, and up inside it, past brass and iron wheels that all turn together on the pendulum's
// beat, to the back of the great glowing clock face just as the hour strikes: the bell swings, the tower shakes, the pigeons burst.
//
// A vertical chapter, built like the lighthouse (l13_storm.js): the path is a list of segments (SEGS). Outside, one walk across the
// square. Inside, each storey's wooden gallery is crossed left to right, then a flight climbs right to left in front of the gallery
// edge to the storey above; the top gallery runs on to the clock face and the chapter's end. World x stays the walker's x; which
// segment they are on (ST.seg) decides the ground. Shared hooks used (all main.js, all gated on this chapter's world):
//   W.bar, W.routeWant, W.speedK, W.camIn {steps}, W.dogIn {steps, tilt}, W.dogCtl; def.camRock is this chapter's own camera.
// Every wheel turns on one master clock: the going train jumps forward on each beat of the pendulum (with a little recoil) and creeps
// between, each wheel at the speed its tooth count gives it against its neighbour (gears() below), so meshing teeth stay meshed.
import * as PT from './paint.js';
import { U, THREE, Sprites } from './gfx.js';
import { CAMZ } from './world.js';
import { audio } from './audio.js';
import { touch, notice } from './life.js';
import { bits } from './kit.js';
const sin = Math.sin, cos = Math.cos, abs = Math.abs, PI = Math.PI, TAU = PI * 2;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), lerp = (a, b, t) => a + (b - a) * t;
const sm = (t) => t * t * (3 - 2 * t), sstep = (a, b, x) => sm(clamp((x - a) / (b - a), 0, 1)), ease = (dt, r) => 1 - Math.exp(-dt * r);
const frac = (v) => v - Math.floor(v);

// ------------------------------------------------------------------ the place (metres)
const START = 5, TX = 50.5;                       // the walk across the square begins; the tower's middle
const TK = 3.75 / 370, TH = 4000 * TK;            // the tower painting: its door is 370 px tall, 3.75 m (the tower 40.5 m, 10.3 m wide, its face 6.3 m)
const DOOR = TX - 12 * TK;                        // the door's middle
const IX0 = 59.4;                                 // inside: the west wall with the door (the room runs to the east wall at WALLR)
const WALLL = 59.1, WALLR = 74.3;                 // the inner faces of the tower's walls, drawn in section at the frame's sides
const STEP = 0.19, SPX = STEP / 63.2;             // a stair's rise; metres per pixel of the painted flight (63.2 px a step)
const NST = 5, H = 16 * STEP;                     // flights up to the clock face; a storey's height (3.04 m)
const XS = 67.6;                                  // the foot of every flight; each climbs leftwards
const X0F = XS + 0.25, XE = X0F - 1851 * SPX - 0.05;   // where the painting's left edge (its foot) stands; the top of a flight
const YK = (k) => k * H;
const DIALR = 3.4, DIALX = 69.9, DIALY = YK(NST) + 0.35 + DIALR;   // the back of the clock face (6.8 m across, as it is outside)
const BELLX = 64.2, BELLY = YK(NST) + 4.62;                       // the great bell's axle
const STRIKEX = DIALX - 2.0, END = DIALX + 3.3, LEN = END + 3;
const ST = { phase: 'out', seg: 0, snap: true, palP: 0, strike: 0, struck: false };
let SEGS = [], TOWER0 = 1, TOWER1 = 1;
const sqG = (x) => 0.03 * sin(x * 0.21 + 1) + 0.02 * sin(x * 0.083);
export function clockGround(x) { const g = SEGS[ST.seg]; return g ? g.y(x) : sqG(x); }
// the treads of the painted flight (art/clock meta st0.treads: [left px, right px, top px]): the foot of each tread stands 50 px under
// its back edge; the floor is a step under the lowest
const TREADS = [];
function treadH(g, x) {
  if (g.kind !== 'flight') return g.y(x);
  if (x >= XS - 0.12) return g.Y0;
  if (x <= XE + 0.04) return g.Y1;
  let best = 0, bd = 9;
  for (const t of TREADS) { const d = x < t.x0 ? t.x0 - x : x > t.x1 ? x - t.x1 : 0; if (d < bd) { bd = d; best = t.h; } }
  return g.Y0 + best;
}

// ------------------------------------------------------------------ camera: the square, then up the tower storey by storey, the clock face
const C = { x: 0, y: 0, z: 1, shake: 0 };
export function clockCam(S, W, gfx, dt) {
  const cam = gfx.cam, asp = gfx.w / gfx.h, th = Math.tan(cam.fov * Math.PI / 360), hw1 = CAMZ * th * asp;
  let tx, ty, tz;
  if (ST.phase === 'out') {
    // the opening: the whole square and the whole tower; then down to the pair; at the tower's foot, looking up to its face
    // (a tall phone frame has no room for the wide square: it starts on the pair)
    const near = asp < 1 ? 1 : sstep(START + 0.8, START + 7.5, S.px), up = sstep(TX - 17, TX - 8.5, S.px);
    tz = lerp(Math.max(4.05, 40 / hw1), Math.max(1, 4.6 / hw1), near); tx = lerp(27.5, S.px + 2.2, near); ty = lerp(20.6, S.py + 2.55, near);
    // (at its foot the whole tower is in frame, spire to door: owner rule, a building is shown whole)
    tz = lerp(tz, asp < 1 ? 14.5 / (CAMZ * th) : Math.max((TH + 3.4) / (2 * CAMZ * th), 6.4 / hw1), up); tx = lerp(tx, TX - (asp < 1 ? 0.3 : 1.5), up * (asp < 1 ? 1 : 0.85)); ty = lerp(ty, asp < 1 ? 10.45 : TH / 2 - 1.1, up);   // (a phone: door to clock face, the pair clear of the bottom edge)
    if (asp < 1) { tx = lerp(tx, S.px + 0.6, near * (1 - up)); ty = lerp(ty, S.py + 1.9 + 0.28 * CAMZ * tz * th, near * (1 - up)); }
    // the last metres: in again to about a third of the tower, so the door swinging open and the pair stepping in fill the lower frame
    // (on a phone the ground sits higher, clear of the controls hint)
    const dn = asp < 1 ? sstep(TX - 7.5, TX - 2.6, S.px) : sstep(TX - 5.2, TX - 1.4, S.px);
    if (dn > 0) { const zc = Math.max(7.4 / (CAMZ * th), 3.3 / hw1), hh = CAMZ * zc * th;
      tz = lerp(tz, zc, dn); ty = lerp(ty, hh * (asp < 1 ? 0.5 : 0.68), dn); tx = lerp(tx, DOOR - (asp < 1 ? 0.2 : 0.9), dn); }
    if (asp < 1) tx = Math.min(tx, S.px + CAMZ * tz * th * asp - 1.1);   // (a phone frame is narrow: the pair never leaves it on the way to the tower)
    ST.dn = dn;
  } else {
    const top = ST.seg === TOWER1, k = top ? sstep(XS - 1, STRIKEX, S.px) : 0;
    tx = lerp((WALLL + WALLR) / 2, S.px, 0.3); ty = Math.max(S.py + 1.8, 4.1); tz = Math.max(0.98, 4.7 / hw1) * (asp < 1 ? 0.85 : 1);   // (a phone: a little closer, the pair was hard to find)
    ST.inT = (ST.inT || 0) + dt; if (asp < 1) { tx = clamp(tx, S.px - 1.6, S.px + 1.6); tz *= lerp(0.72, 1, sstep(2.5, 5, ST.inT)); ty = Math.min(ty, S.py + CAMZ * tz * th * 0.5); }   // (their feet a quarter up the frame, clear of the controls hint)
    if (top) { const need = Math.max((DIALR + 1.75) / (CAMZ * th), (asp < 1 ? DIALR + 0.4 : 7.2) / hw1); tx = lerp(tx, asp < 1 ? DIALX : 67.4, k); ty = lerp(ty, DIALY - 0.25, k); tz = lerp(tz, Math.max(0.95, need), k); }
    // the strike: in close as the minute hand reaches twelve, the pair dark against the glowing glass (about a third of the frame), the bell
    // swinging over them; out again once the last stroke has rung
    if (ST.strike > 0) { const s = sm(clamp((ST.strikeT || 0) / 2.4, 0, 1)) * (1 - sstep(11.2, 13.6, ST.strikeT || 0)), cz = Math.max(0.5, Math.max((asp < 1 ? 3.55 : 6.6) / hw1, asp < 1 ? 0 : 3.95 / (CAMZ * th))) * (1 - (asp < 1 ? 0.1 : 0.035) * clamp(((ST.strikeT || 0) - 2.4) / 9, 0, 1));
      tx = lerp(tx, asp < 1 ? DIALX - 0.6 : DIALX - 1.9 + 0.3 * clamp(((ST.strikeT || 0) - 2.4) / 9, 0, 1), s); ty = lerp(ty, asp < 1 ? YK(NST) + 3.4 : DIALY - 0.35, s); tz = lerp(tz, cz, s); }
  }
  if (ST.phase === 'in' && ST.closeT !== undefined) ty += 0.65 * sstep(0, 1.5, S.t - ST.closeT);   // (the closing line sits over the roof, not over the bright XII)
  ST.fk = lerp(ST.fk || 0, ST.focus ? 1 : 0, ease(dt, 1.4));
  if (ST.fk > 0.001 && (ST.focus || ST.lastF)) { const f = ST.focus || ST.lastF, q = sm(ST.fk); ST.lastF = f; tx = lerp(tx, f.x, q); ty = lerp(ty, f.y, q); tz = lerp(tz, Math.max(f.z, (asp < 1 ? (f.w || 3.0) : 5.2) / hw1), q); }
  if (ST.phase === 'in') ty = Math.max(ty, (asp < 1 ? -2.0 : -0.85) + CAMZ * tz * th * 0.97);   // (a phone may show a band of the dark under the floor: the pair above the controls hint)
  if (ST.snap) { C.x = tx; C.y = ty; C.z = tz; ST.snap = false; }
  const k = ST.phase === 'in' ? 2.2 : 1.3;
  C.x = lerp(C.x, tx, ease(dt, k)); C.y = lerp(C.y, ty, ease(dt, k * 1.15)); C.z = lerp(C.z, tz, ease(dt, ST.phase === 'out' ? 0.75 + 0.9 * (ST.dn || 0) : 1.1));
  C.shake = Math.max(0, C.shake - dt * 1.7);
  const sh = C.shake * C.shake * 0.05, t = S.t;
  cam.position.set(C.x + sh * sin(t * 41), C.y + 0.5 * C.z + sh * sin(t * 33 + 1) + sin(t * 0.6) * 0.025, CAMZ * C.z);
  cam.lookAt(C.x, C.y, 0); cam.rotation.z += sh * 0.035 * sin(t * 27);
  cam.updateMatrixWorld();
  S.camX = C.x; S.camGY = C.y - 1.5;
}

// ------------------------------------------------------------------ a painted person or animal: poses crossfade, feet on one line
const MREF = { ll2n: ['ll3', 1.66], ll4n: ['ll3', 1.66], ll5n: ['ll3', 1.66], ea: ['ea2', 1.5], ll: ['ll3', 1.66], fa: ['fa0', 1.74], fb: ['fb3', 1.8], mk: ['mk1', 1.52], mb: ['mb5', 1.52], ct: ['ct2', 0.6], pg: ['pg0', 0.3] };
function HT(W, n) { const p = n.replace(/\d+$/, ''), m = W.man.meta[n], r = MREF[p]; if (!m || !r) return 1; return m.oh * r[1] / W.man.meta[r[0]].oh; }
class Fig {
  constructor(W, L, poses, x, y, o = {}) {
    this.W = W; this.L = L; this.x = x; this.y = y; this.o = o; this.k = 0; this.flip = !!o.flip; this.poses = poses;
    if (o.shadow !== false) { const w0 = Math.min(2.4, HT(W, poses[0]) * W.F(poses[0]).aspect * (o.s || 1) * 0.72); this.sh = [L.put('shadow', x, y + 0.02, 0.13, { w: w0, ay: 0.5, mode: 3, alpha: 0.42 }), L.put('shadow', x, y + 0.012, 0.06, { w: w0 * 0.55, ay: 0.5, mode: 3, alpha: 0.42 })]; }
    this.ids = poses.map((n, i) => { const m = W.man.meta[n], foot = m ? m.foot : 0.5; return L.put(n, x, y, HT(W, n) * (o.s || 1), { ax: this.flip ? 1 - foot : foot, ay: 0, flip: this.flip, root: 0.02, alpha: i ? 0 : 1, bright: o.bright || 1 }); });
    this.from = -1; this.u = 1; this.xf = o.xf !== undefined ? o.xf : 0.28; (W._ckFigs = W._ckFigs || []).push(this);
  }
  set(k) { if (k === this.k) return;
    const vis = this.u < 1 && this.from >= 0 && this.u < 0.5 ? this.from : this.k, other = vis === this.k ? this.from : this.k;
    if (other >= 0 && other !== k && other !== vis) this.L.s.look(this.ids[other], 0);
    if (vis === k) { this.k = k; this.from = -1; this.u = 1; this.apply(); return; }
    this.from = vis; this.k = k; this.u = 0; this.apply(); }
  step(dt) { if (this.u >= 1) return; this.u = Math.min(1, this.u + dt / this.xf); this.apply(); if (this.u >= 1) { if (this.from >= 0 && this.from !== this.k) this.L.s.look(this.ids[this.from], 0); this.from = -1; } }
  apply() { const a = this.o.alpha !== undefined ? this.o.alpha : 1, u = this.u;
    this.L.s.look(this.ids[this.k], a * (u >= 1 ? 1 : sm(Math.min(1, u / 0.6))));
    if (this.from >= 0 && this.from !== this.k) this.L.s.look(this.ids[this.from], a * (1 - sm(clamp((u - 0.4) / 0.6, 0, 1)))); }
  place(x, y, face) {
    this.x = x; this.y = y; const fl = face !== undefined ? face < 0 : this.flip;
    this.ids.forEach((id, i) => { const n = this.poses[i], m = this.W.man.meta[n], foot = m ? m.foot : 0.5; if (fl !== this.flip) { this.L.s.frame(id, this.W.F(n), fl); this.L.s.aSize[id * 4 + 2] = fl ? 1 - foot : foot; this.L.s.at[1].needsUpdate = true; } this.L.s.move(id, x, y); });
    this.flip = fl; if (this.sh) { this.L.s.move(this.sh[0], x, y + 0.02); this.L.s.move(this.sh[1], x, y + 0.012); }
  }
  rot(r) { for (const id of this.ids) this.L.s.rot(id, r); }
  alpha(a) { this.o.alpha = a; this.apply(); if (this.sh) { this.L.s.look(this.sh[0], 0.42 * a); this.L.s.look(this.sh[1], 0.42 * a); } }
}

// ------------------------------------------------------------------ pigeons: potter, peck and coo on a perch line; startle up and land again
// nearby, or (gone) fly off for good. Frames: pg0 stand, pg1 peck, pg2 step, pg4 puffed, pg5 coo, pg6/pg7 wings up/down, pg8 away
const PIG_CYC = ['pf0', 'pf1', 'pf2', 'pf3', 'pf4', 'pf5', 'pf6'], PIG_BODY = 0.233, PIG_BY = 0.144;   // (the body: 0.233 m long, its centre 0.144 m up)
class Pigeon {
  constructor(W, L, x, y, o = {}) {
    this.W = W; this.L = L; this.x = x; this.y = y; this.y0 = y; this.o = o; this.face = o.face || (W.R() < 0.5 ? 1 : -1); this.st = 'idle'; this.t = W.R() * 3; this.nx = 1 + W.R() * 3; this.fr = 'pg0';
    this.i = L.put('pg0', x, y, HT(W, 'pg0'), { ax: 0.5, ay: 0.03, flip: this.face < 0, root: 0 }); this.vx = 0; this.vy = 0; this.z = L.z; this.ph = W.R() * 6;
    this.range = o.range || [x - 1.5, x + 1.5]; this.yAt = o.yAt || (() => this.y0);
    (W._ckPigs = W._ckPigs || []).push(this);
  }
  // (owner r14: flight is a painted 8-frame cycle, pf0..pf7. Every frame is sized so the bird's BODY is the same size as the standing
  // bird's and anchored at the body's centre, held where the standing bird's body is: no scale jumps, no pops between frames)
  pose(n, f = this.face) { const W = this.W, fm = W.F(n), m = W.man.meta[n], s = this.L.s; this.fr = n; let h, ax = 0.5, ay = 0.03;
    if (n.charCodeAt(1) === 102 && m && m.bodyw) { h = W.man.sprites[n][1] * PIG_BODY / m.bodyw; ax = f < 0 ? 1 - m.bx : m.bx; ay = m.by - PIG_BY / h; } else h = HT(W, n);
    s.frame(this.i, fm, f < 0); s.size(this.i, h * fm.aspect, h); if (s.aSize[this.i * 4 + 2] !== ax || s.aSize[this.i * 4 + 3] !== ay) { s.aSize[this.i * 4 + 2] = ax; s.aSize[this.i * 4 + 3] = ay; s.at[1].needsUpdate = true; } }
  flap(t) { return PIG_CYC[Math.floor(frac(t * this.fq + this.fph) * PIG_CYC.length)]; }
  // (owner r14: a group no longer goes up as one block: each bird reacts a moment apart, beats its wings at its own rate, flies its own arc
  // and lands on its own spot, a bird's length clear of the others)
  scare(o = {}) { if (this.st === 'fly' || this.st === 'gone') return; const R = () => this.W.R(); this.st = 'fly'; this.t = 0; this.away = !!o.away;
    const d = o.dir || (R() < 0.5 ? 1 : -1); this.face = d; this.vx = d * (1.6 + R() * 2.2) * (o.k || 1); this.vy = 2.3 + R() * 1.6; this.vz = o.vz ? o.vz * (0.4 + R()) : 0;
    this.dl = o.now ? 0 : R() * 0.32; this.fq = 4.6 + R() * 1.6; this.fph = R(); this.dur = 1.25 + R() * 0.95; this.arc = 0.5 + R() * 0.95; this.sw = (R() - 0.5) * 0.5; this.gl = 0.5 + R() * 0.25; this.rot = 0; this.fx0 = 0;
    this.land = null;
    if (!o.away) { const L = (this.W._ckLand = (this.W._ckLand || []).filter((q) => q.p !== this && q.t > (performance.now() / 1000)));
      let best = this.x + d * (1.5 + R() * 2.5);
      for (let k = 0; k < 8; k++) { const c = clamp(this.x + d * (1.2 + R() * 2.9), this.range[0], this.range[1]); if (!L.some((q) => abs(q.x - c) < 0.26)) { best = c; break; } best = c; }
      this.land = clamp(best, this.range[0], this.range[1]); L.push({ p: this, x: this.land, t: (performance.now() / 1000) + 4 }); } }
  bank(a) { this.rot = lerp(this.rot, a, 0.25); this.L.s.rot(this.i, this.rot * (this.face < 0 ? -1 : 1)); }
  tick(dt, T) {
    const s = this.L.s; this.t += dt;
    if (this.st === 'gone' || this.st === 'still') return;
    if (this.st === 'fly') {
      if (this.dl > 0) { this.dl -= dt; this.t = 0; if (this.fr === 'pg1' || this.fr === 'pg5') this.pose('pg0'); return; }   // (a beat of its own before it goes)
      if (!this.fq) { this.fq = 5; this.fph = 0; }
      const beat = this.flap(this.t);   // (a steady wingbeat of its own: 4.6-6.2 beats a second, every frame of the cycle in turn)
      if (this.land === null) {   // off for good: bursts of wingbeats, then a glide on spread wings; up and away, some toward the lens
        const cyc = frac(this.t / (0.95 + (this.fph || 0) * 0.5)), glide = this.t > 0.7 && cyc > 1 - (this.gl || 0.5) * 0.6;
        this.vy += dt * (glide ? -0.7 : 0.9); this.vy = clamp(this.vy, -0.6, 3.6);
        this.x += this.vx * dt; this.y += this.vy * dt; this.z = Math.min(this.z + (this.vz || 0) * dt, 11);
        this.pose(glide ? 'pf2' : beat); this.bank(clamp(Math.atan2(this.vy, abs(this.vx) + 0.5) * 0.45, -0.3, 0.35));
        s.move(this.i, this.x, this.y + sin(this.t * 3.1 + (this.fph || 0) * 6) * 0.05, this.z);
        const a = clamp((5 - this.t) / 1.5, 0, 1); s.look(this.i, a); if (a <= 0) { this.st = 'gone'; }
        return;
      }
      // a short flight up and back down to a new place on the perch: wingbeats up, a glide over the top, a flare of the wings to land
      const ty = this.yAt(this.land), dur = this.dur || 1.6, u = clamp(this.t / dur, 0, 1);
      if (!this.fx0) { this.fx0 = this.x; this.fy0 = this.y; }
      const e = sm(u), x1 = lerp(this.fx0, this.land, e) + (this.sw || 0) * sin(PI * u), y1 = lerp(this.fy0, ty, e) + Math.pow(sin(PI * u), 0.8) * ((this.arc || 0.9) + abs(this.land - this.fx0) * 0.1);
      const vy = (y1 - this.y) / Math.max(dt, 1e-3), vx = (x1 - this.x) / Math.max(dt, 1e-3); this.x = x1; this.y = y1;
      this.face = Math.sign(this.land - this.fx0) || this.face;
      this.pose(u > 0.84 ? 'pf7' : u < 0.08 ? 'pf0' : u > 0.5 && u < Math.min(0.8, (this.gl || 0.6) + 0.22) ? 'pf2' : beat);   // (take-off on raised wings, a glide over the top, the landing flare)
      this.bank(u > 0.86 ? 0.25 : clamp(Math.atan2(vy, abs(vx) + 0.6) * 0.5, -0.35, 0.35)); s.move(this.i, this.x, this.y);
      if (u >= 1) { this.st = 'idle'; this.fx0 = 0; this.t = 0; this.nx = 0.6 + this.W.R(); this.pose('pg0'); this.rot = 0; s.rot(this.i, 0); this.y = ty; s.move(this.i, this.x, this.y); }
      return;
    }
    if (this.st === 'hop') {   // a little step along the perch
      const u = clamp(this.t / 0.26, 0, 1); this.x = lerp(this.hx0, this.hx1, u); this.y = this.yAt(this.x) + sin(PI * u) * 0.05; s.move(this.i, this.x, this.y);
      if (u >= 1) { this.st = 'idle'; this.t = 0; this.nx = 0.4 + this.W.R() * 1.6; this.pose('pg0'); }
      return;
    }
    // idle: now and then peck, coo, puff up, turn round or step
    if (this.t > this.nx) {
      const r = this.W.R(); this.t = 0;
      if (this.fr !== 'pg0') { this.pose('pg0'); this.nx = 0.5 + this.W.R() * 2; return; }
      if (r < (this.o.peck !== undefined ? this.o.peck : 0.35)) { this.pose('pg1'); this.nx = 0.25 + this.W.R() * 0.35; }
      else if (r < 0.5) { this.face = -this.face; this.pose('pg0'); this.nx = 1 + this.W.R() * 2; }
      else if (r < 0.7) { const nx = clamp(this.x + this.face * (0.12 + this.W.R() * 0.18), this.range[0], this.range[1]); if (abs(nx - this.x) > 0.05) { this.st = 'hop'; this.hx0 = this.x; this.hx1 = nx; this.pose('pg2'); } else { this.face = -this.face; this.pose('pg0'); } this.nx = 1; }
      else if (r < 0.8) { this.pose('pg5'); this.nx = 0.6 + this.W.R() * 0.6; }
      else if (r < 0.88) { this.pose('pg4'); this.nx = 2 + this.W.R() * 3; }
      else this.nx = 1 + this.W.R() * 2.5;
    }
  }
}

// ------------------------------------------------------------------ the wheels. A chain: each wheel meshes with the one before it (th: the
// direction from that one's centre, world radians) or shares its axle (same: true). p: the tooth pitch along the pitch circle (m), the
// same for every wheel of one chain, so the teeth match; a wheel's painted size follows from its tooth count. k: how fast the first
// wheel turns against the master clock. meta per wheel (artgen/cut_clock.py gear_true): teeth, rp (pitch radius, a fraction of the
// half width), ph (a tooth tip's angle, unrotated). A tenth of a pitch of backlash: the painted tips are a little fat, and at the
// bare pitch distance they rubbed (checked by compositing the paintings through a turn)
const GEARS = [];
function chain(W, L, x, y, p, items, o = {}) {
  let prev = null; const out = [];
  for (const it of items) {
    const m = W.man.meta[it.n] || { teeth: 12, rp: 0.9, ph: 0 }, N = m.teeth, rp = m.rp;
    const h = it.h || p * N / (PI * rp);
    let g;
    if (!prev) g = { x, y, N, ratio: o.k || 1, a0: it.a0 || 0 };
    else if (it.same) g = { x: prev.x, y: prev.y, N, ratio: prev.ratio, a0: it.a0 || 0 };
    else {
      const d = p * (prev.N + N) / TAU + 0.1 * p, th = it.th, gx = prev.x + cos(th) * d, gy = prev.y + sin(th) * d;
      const pm = W.man.meta[prev.n], e = ((pm.ph + prev.a0 - th) % (TAU / prev.N) + TAU / prev.N) % (TAU / prev.N);
      g = { x: gx, y: gy, N, ratio: -prev.ratio * prev.N / N, a0: th + PI + PI / N - m.ph - e * prev.N / N };
    }
    g.n = it.n; g.h = h; g.train = o.train || 'go'; g.L = L; g.z = o.dz || 0;
    g.i = L.put(it.as || it.n, g.x, g.y, h, { ax: 0.5, ay: 0.5, rot: g.a0, root: 0, bright: it.bright !== undefined ? it.bright : (o.bright || 1), fog: o.fog || 0, dz: (o.dz || 0) + (it.dz || 0) });
    GEARS.push(g); out.push(g); prev = g;
  }
  return out;
}

// ------------------------------------------------------------------ the clockmaker: a Tripo model rigged in Blender (art/clock/maker.glb,
// artgen/char3d/bl_clock_rig.py + bl_clock_clips.py: clips idle, examine, startle, offer, laugh, point, wave), rendered like the gondolier.
// A pose change is a weight crossfade between clips (never a swap); 'startle' plays once and holds its last pose
let MSRC = null;
async function loadMaker(W) {
  let C3; try { C3 = await import('./chars3d.js'); } catch (e) { console.warn('clock: chars3d missing', e); return null; }
  if (!C3.ART3D.renderer) C3.ART3D.renderer = W.gfx.r;
  if (!MSRC) {
    const { GLTFLoader } = await import('../vendor/GLTFLoader.js');
    let g = null;
    for (let i = 0; i < 5 && !g; i++) { try { g = await new GLTFLoader().loadAsync('art/clock/maker.glb' + (i ? '?r=' + i : '')); } catch (e) { await new Promise((r) => setTimeout(r, 300 * (i + 1))); } }
    if (!g) { console.warn('clock: maker.glb missing'); return null; }
    MSRC = C3.prep3D(g); MSRC.clips = g.animations;
  }
  return { C3, src: MSRC };
}
const MF = [-0.85, 0.85, -0.06, 1.62], MS = 300;     // his render frame (m) and pixels a metre
function makerClass(C3) {
  return class Maker3D extends C3.Actor3D {
    constructor(src) {
      super();
      this.setup(src, Math.round((MF[1] - MF[0]) * MS / 2) * 2, Math.round((MF[3] - MF[2]) * MS), MS, Math.round(-MF[0] * MS), Math.round(MF[3] * MS));
      this.setPivot(0, 0);
      this.mixer = new THREE.AnimationMixer(this.rig.root); this.act = {}; this.dur = {}; this.w = {};
      for (const c of src.clips) { const a = this.mixer.clipAction(c); a.play(); a.setEffectiveWeight(0); a.timeScale = 0; this.act[c.name] = a; this.dur[c.name] = c.duration; this.w[c.name] = c.name === 'examine' ? 1 : 0; }
      this.bone = {}; this.rig.mesh.skeleton.bones.forEach((b) => { this.bone[b.name] = b; });
      this.t = 0; this.pose = 'examine'; this.pt = 0; this.v = new THREE.Vector3(); this.hand = [0.3, 1.0];
      this.update({ dt: 0, pose: 'examine' });
    }
    // s: {dt, pose}
    update(s) {
      const dt = s.dt || 0; this.t += dt;
      if (s.pose && s.pose !== this.pose && this.act[s.pose]) { this.pose = s.pose; this.pt = 0; }
      this.pt += dt;
      let tot = 0; for (const k in this.act) { this.w[k] = lerp(this.w[k], k === this.pose ? 1 : 0, dt ? ease(dt, 6.5) : 1); tot += this.w[k]; }
      for (const k in this.act) { const a = this.act[k], D = this.dur[k]; a.setEffectiveWeight(this.w[k] / (tot || 1)); a.time = k === 'startle' ? Math.min(k === this.pose ? this.pt : D, D - 1e-4) : this.t % D; }
      this.mixer.update(0);
      this.pivot.rotation.set(0, -0.35, 0);            // a little toward us, so his face reads
      this.scene.updateMatrixWorld(true);
      // the point: the right arm out straight, forward and up along the flight (the clip's own point went to his cap); a head shake after
      const PS = this.pointSide || 'L', wp = this.w.point || 0, ua = this.bone['upper_arm_' + PS], fa = this.bone['forearm_' + PS];
      if (wp > 0.01 && ua && fa) {
        const D = (this.pointD || new THREE.Vector3(0.55, 0.78, 0.3))   // (the near arm, straight out toward the flight: checked on a magnified frame)
       .clone().normalize().applyQuaternion(this.pivot.quaternion), pq = new THREE.Quaternion(); ua.parent.getWorldQuaternion(pq);
        const qL = pq.invert().multiply(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), D));
        ua.quaternion.slerp(qL, wp); fa.quaternion.slerp(new THREE.Quaternion(), wp * 0.9); this.scene.updateMatrixWorld(true); }
      if (this.shakeT > 0 && this.bone.head) { this.shakeT = Math.max(0, this.shakeT - dt); const k = Math.min(1, this.shakeT * 2) * Math.min(1, (1.3 - this.shakeT) * 4);
        this.bone.head.quaternion.multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), 0.32 * k * sin(this.t * 11))); this.scene.updateMatrixWorld(true); }
      const b = this.bone.hand_R; if (b) { this.v.set(0, 0.075, 0.02);   // (the palm: along the hand bone)
        b.localToWorld(this.v); this.hand[0] = this.v.x; this.hand[1] = this.v.y; }
      this.draw();
    }
  };
}

// ------------------------------------------------------------------ the chapter's sounds: recorded (art/sfx ck_*) beds and one-shots
function clockSound() {
  const A = { beds: null };
  A.sfx = (n, o) => { try { return audio.sfx(n, o); } catch (e) { return false; } };
  A.init = () => {
    if (A.beds || !audio.ready) return;
    const sq = audio.bed('ck_square', { rev: 0.05 }), ins = audio.bed('ck_inside', { rev: 0.1 }), vi = audio.bed('ck_violin', { rev: 0.12 }), wh = audio.bed('ck_whir', { rev: 0.1 });
    if (!sq || !ins || !vi || !wh) { for (const b of [sq, ins, vi, wh]) if (b) b.stop(0.1); return; }
    A.beds = { sq, ins, vi, wh };
    audio.sfxLoad(['ck_tick', 'ck_tock', 'ck_bell', 'ck_qbell', 'ck_warn', 'ck_jam', 'ck_free', 'ck_pigeons', 'ck_coo', 'ck_door', 'ck_lamp', 'ck_pole', 'ck_clink']);
  };
  A.stop = () => { if (A.beds) for (const k in A.beds) A.beds[k].stop(0.6); A.beds = null; };
  return A;
}

// ------------------------------------------------------------------ build
export async function clockBuild(W) {
  const R = W.R, rnd = (a, b) => a + R() * (b - a);
  GEARS.length = 0; TREADS.length = 0; ST.phase = 'out'; ST.seg = 0; ST.snap = true; ST.palP = 0; ST.strike = 0; ST.struck = false; ST.strikeT = 0; ST.cut = false;
  await W.loadArt('clock');
  W.common();
  W.def('mote', 32, 32, (c, w, h) => PT.softDot(c, w, h, '#ffe2b0', 1));
  W.def('moteB', 32, 32, (c, w, h) => PT.softDot(c, w, h, '#cfdcff', 1));
  W._ckFigs = []; W._ckPigs = [];
  // ---- atlas: 1 people, birds, the cat, small things; 2 the wheels; 3 the clock face, bells, mechanism, square props; 4 the inside
  // walls, stairs, galleries, timber; 5 the tower and the houses outside
  for (const n of ['ll0', 'll1', 'll2n', 'll3', 'll4n', 'll5n', 'fa0', 'fa1', 'fa2', 'fa3', 'fa4', 'fa5', 'fa6', 'fa7', 'fb3', 'fb4', 'fb5', 'fb6', 'fb7']) W.art(n, 340);
  for (const n of ['mk0', 'mk1', 'mk2', 'mk3', 'mk4', 'mk5', 'mb0', 'mb1', 'mb2', 'mb5']) W.art(n, 360);
  for (let i = 0; i <= 7; i++) { const im = W.imgs['pf' + i]; if (im) W.def('pf' + i, im.width, im.height, (c, ww, hh) => { c.filter = 'saturate(0.5) brightness(0.95)'; c.drawImage(im, 0, 0, ww, hh); }); }
  for (let i = 0; i <= 8; i++) { const im = W.imgs['pg' + i], h = 110, w = Math.round(im.width * h / im.height); W.def('pg' + i, w, h, (c, ww, hh) => { c.filter = i >= 6 ? 'saturate(0.38) contrast(1.18) brightness(0.92)' : 'saturate(0.45) brightness(0.96)';   // (wings: more contrast, so a bird in flight reads as one)
        c.drawImage(im, 0, 0, ww, hh); }); }
  for (let i = 0; i <= 7; i++) W.art('ct' + i, 170);
  W.art('bt0', 120); for (const n of ['bt1', 'bt2', 'bt3', 'bt4', 'bt8']) W.art(n, 200); W.art('bt5', 240); W.art('bt6', 430); W.art('bt7', 260); W.art('bt9', 220);
  W.art('hd2', 90);
  bits(W);
  await W.breathe();
  for (const n of ['ga0', 'ga1', 'ga2', 'ga3', 'ga4', 'ga5']) W.art(n, 640, { page: 2 });
  for (const n of ['gb0', 'gb1', 'gb5']) W.art(n, 520, { page: 2 });
  for (const n of ['gb2', 'gb6', 'gb7', 'gb8']) W.art(n, 380, { page: 2 });
  for (const n of ['gb3', 'gb4', 'mc5']) W.art(n, 260, { page: 2 });
  // the round-12 enrich: the keeper's boy, each gallery's clutter, the rod to the hands, the carving; on the square a boy with a hoop,
  // chimney smoke, a washing line
  for (const [n, h] of [['ep0', 60], ['ep1', 200], ['ep2', 300], ['ep3', 160], ['ep4', 180], ['ep5', 160], ['ep6', 160], ['ep7', 300], ['ep9', 200], ['ep11', 220]]) W.art(n, h, { page: 2 });
  for (let i = 0; i <= 5; i++) W.art('ea' + i, 300, { page: 2 });
  W.art('fb1', 300, { page: 2 }); W.art('fb2', 150, { page: 2 });
  W.def('smoke2', 64, 64, (c, w, h) => PT.softDot(c, w, h, '#b8bcd0', 1), 1, 2);
  W.def('glowA2', 128, 128, (c, w, h) => PT.glow(c, w, h, '#ffb060'), 1, 2);
  await W.breathe();
  W.art('dial', 1800, { page: 3 }); W.art('cf0', 420, { page: 3 }); W.art('hd0', 190, { page: 3 }); W.art('hd1', 240, { page: 3 }); W.art('mc5', 200, { page: 3, as: 'mc5c' });
  W.art('bl0', 620, { page: 3 }); W.art('bl1', 380, { page: 3 }); W.art('bl2', 220, { page: 3 }); W.art('bl3', 170, { page: 3 });
  W.art('mc0', 300, { page: 3 }); W.art('mc1', 330, { page: 3 }); W.art('mc2', 330, { page: 3 }); W.art('mc3', 330, { page: 3 }); W.art('mc4', 200, { page: 3 });
  W.art('mc6', 330, { page: 3 }); W.art('mc7', 330, { page: 3 }); W.art('mc8', 760, { page: 3 });
  W.art('pr0', 560, { page: 3 }); W.art('pr1', 560, { page: 3 }); for (const n of ['pr2', 'pr3', 'pr4', 'pr5', 'pr6', 'pr7']) W.art(n, 400, { page: 3 });
  await W.breathe();
  W.art('wl0', 1150, { page: 4 }); W.art('wl1', 1150, { page: 4 }); W.art('wl2', 1150, { page: 4 });
  W.art('fr0', 190, { page: 4 }); W.art('fr1', 160, { page: 4 }); W.art('fr3', 900, { page: 4 }); W.art('fr4', 480, { page: 4 }); W.art('fr5', 250, { page: 4 }); W.art('fr6', 420, { page: 4 });
  W.art('fr2', 440, { page: 4 }); W.art('fr7', 440, { page: 4 });
  // the flight, its foot cut away under the floor line (the stringer ran on down through the gallery it stands on)
  { const im = W.imgs.st0, s = 1000 / im.height; W.def('flight', Math.round(im.width * s), 1000, (c, w, h) => { c.drawImage(im, 0, 0, w, h); c.clearRect(0, Math.round((999 + 18) * s), w, h); }, 1, 4); }
  // the gallery: the planked deck and its edge beam (the legs of the painting left off; posts carry it)
  { const im = W.imgs.st2, cut = 405 / 634; W.def('deck', 1700, Math.round(1700 * im.height * cut / im.width), (c, w, h) => { c.drawImage(im, 0, 0, im.width, im.height * cut, 0, 0, w, h);
      c.globalCompositeOperation = 'destination-in'; const g = c.createLinearGradient(0, 0, w, 0); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(0.07, 'rgba(0,0,0,1)'); g.addColorStop(0.93, 'rgba(0,0,0,1)'); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(0, 0, w, h); }, 1, 4); }
  { const fl = W.F('flight').canvas; W.def('flightB', fl.width, fl.height, (c, w, h) => { c.filter = 'sepia(0.25) saturate(0.8) brightness(0.84) hue-rotate(-6deg)'; c.drawImage(fl, 0, 0, w, h); }, 1, 4); }
  await W.breathe();
  W.art('tower', 2600, { page: 5 });
  for (const n of ['sf0', 'sf1', 'sf2', 'sf3']) W.art(n, 340);
  for (const n of ['ho0', 'ho1', 'ho2', 'ho3']) W.art(n, 900, { page: 5 });
  // the tower's door, cut from its painting: the leaf (it swings open, anchored at its hinge) and the opening behind it (the warm inside)
  {
    const tw = W.imgs.tower, s = 2600 / tw.height, bi = W.tex.backin && W.tex.backin.image;
    const DX0 = 388, DX1 = 602, DY0 = 3548, DY1 = 3928, ARC = (c, k) => { c.beginPath(); c.moveTo(0, (DY1 - DY0) * k); c.lineTo(0, 108 * k); c.arc((DX1 - DX0) / 2 * k, 108 * k, (DX1 - DX0) / 2 * k, PI, 0); c.lineTo((DX1 - DX0) * k, (DY1 - DY0) * k); c.closePath(); };
    const dw = Math.round((DX1 - DX0) * s), dh = Math.round((DY1 - DY0) * s);
    W.def('dLeaf', dw, dh, (c, w, h) => { c.save(); ARC(c, s); c.clip(); c.drawImage(tw, DX0, DY0, DX1 - DX0, DY1 - DY0, 0, 0, w, h); c.restore(); }, 1, 5);
    W.def('dOpen', dw, dh, (c, w, h) => { c.save(); ARC(c, s); c.clip(); c.fillStyle = '#140c08'; c.fillRect(0, 0, w, h);
      if (bi) { c.globalAlpha = 0.75; c.drawImage(bi, bi.width * 0.38, bi.height * 0.78, bi.width * 0.26, bi.height * 0.2, 0, 0, w, h); }
      c.globalAlpha = 1; const g = c.createLinearGradient(0, 0, w, 0); g.addColorStop(0, 'rgba(10,6,4,.8)'); g.addColorStop(0.3, 'rgba(10,6,4,.1)'); g.addColorStop(1, 'rgba(10,6,4,.55)'); c.fillStyle = g; c.fillRect(0, 0, w, h); c.restore(); }, 1, 5);
    ST.door = { w: (DX1 - DX0) * TK, h: (DY1 - DY0) * TK, x0: TX - (1015 / 2 - DX0) * TK, y0: (4000 - DY1) * TK - 0.06 };
  }
  // the tower's walls, cut through (a band of its own stonework, darkened toward the cut faces)
  { const tw = W.imgs.tower, k = 0.5; W.def('wallS', Math.round(280 * k), Math.round(800 * k), (c, w, h) => { c.drawImage(tw, 90, 2700, 280, 800, 0, 0, w, h);
      for (const [x0, d] of [[0, 1], [w, -1]]) { const g = c.createLinearGradient(x0, 0, x0 + d * w * 0.35, 0); g.addColorStop(0, 'rgba(18,10,6,0.72)'); g.addColorStop(1, 'rgba(18,10,6,0)'); c.fillStyle = g; c.fillRect(Math.min(x0, x0 + d * w * 0.35), 0, w * 0.35, h); } }, 1, 5); }
  // (the plaza's furniture in one row under the tower and the houses)
  // (owner r14: the trees' grates stood up off the cobbles, painted from higher up than this camera looks. The painting is split at the
  // grate: the grate is drawn as flat as the square lies in this view (plant() below), the tree above it stands in its ring)
  const TREE = { sp0: { g0: 1158, g1: 1305, yc: 1242, gw: 431 }, sp1: { g0: 1129, g1: 1275, yc: 1196, gw: 432 } };
  for (const n of ['sp0', 'sp1']) { const im = W.imgs[n], T = TREE[n], k = 600 / im.height;
    const ft = W.def(n + 'T', Math.round(im.width * k), Math.round(T.g0 * k), (c, w, h) => c.drawImage(im, 0, 0, im.width, T.g0, 0, 0, w, h), 1, 5); ft.leaf = 0.35;
    W.def(n + 'G', Math.round(im.width * k), Math.max(8, Math.round((T.g1 - T.g0) * k)), (c, w, h) => c.drawImage(im, 0, T.g0, im.width, T.g1 - T.g0, 0, 0, w, h), 1, 5); }
  const TREES = [];
  const plant = (L, n, x, z, h, o = {}) => { const T = TREE[n], im = W.imgs[n], s = h / im.height, w = im.width * s, gy = sqG(x), fl = !!o.flip, b = o.bright || 1, dz = z - L.z;
    const sh = L.put('shadow', x, gy, 0.1, { w: w * 0.6, ay: 0.5, mode: 3, alpha: 0.4, dz, root: 0 });
    const gi = L.put(n + 'G', x, gy, (T.g1 - T.g0) * s, { w, ax: 0.5, ay: (T.g1 - T.yc) / (T.g1 - T.g0), root: 0, dz, flip: fl, bright: b * 0.92 });
    const ti = L.put(n + 'T', x, gy, T.g0 * s, { w, ax: 0.5, ay: 0, root: 0, dz, flip: fl, sway: o.sway, bright: b });
    TREES.push({ L, sh, gi, ti, x, z, gy, w, hg: (T.g1 - T.g0) * s, q0: (T.g1 - T.g0) / T.gw, top: (T.yc - T.g0) / (T.g1 - T.g0) }); };
  // each frame: the grate as flat as the ground lies seen from this camera (its height on screen = its depth x the view's slope), the
  // tree's foot in its ring; tied to the same ground point, so nothing slides as the camera moves
  W.ticks.push(() => { const c = W.gfx.cam.position; for (const t of TREES) { const q = clamp((c.y - t.gy) / Math.max(1, c.z - t.z), 0.02, 0.6), hd = t.hg * q / t.q0;
    t.L.s.size(t.gi, t.w, hd); t.L.s.size(t.sh, t.w * 0.62, hd * 1.15); t.L.s.move(t.ti, t.x, t.gy + hd * t.top - 0.01); } }); W.art('sp2', 380, { page: 5 }); W.art('sp3', 380, { page: 5 }); W.art('sp4', 240, { page: 5 });
  W.art('sp5', 200, { page: 5, leaf: -0.15 }); W.art('sp6', 200, { page: 5 }); W.art('sp7', 110, { page: 5 }); { const im = W.imgs.sp8; if (im) W.def('sp8f', 300, Math.round(300 * im.height / im.width), (c, w, h) => { c.drawImage(im, 0, 0, w, h); c.globalCompositeOperation = 'destination-in';
    c.save(); c.translate(w / 2, h / 2); c.scale(1, h / w); const g = c.createRadialGradient(0, 0, 0, 0, 0, w / 2); g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(0.5, 'rgba(0,0,0,0.95)'); g.addColorStop(0.82, 'rgba(0,0,0,0.4)'); g.addColorStop(1, 'rgba(0,0,0,0)');
    c.fillStyle = g; c.fillRect(-w / 2, -w / 2, w, w); c.restore(); }, 1, 5);
    // (the same puddle with no lamp in it: artgen-baked sp8n, the open water painted over the reflection)
    const im2 = W.imgs.sp8n; if (im2) W.def('sp8n', 300, Math.round(300 * im2.height / im2.width), (c, w, h) => { c.drawImage(im2, 0, 0, w, h); c.globalCompositeOperation = 'destination-in';
      c.save(); c.translate(w / 2, h / 2); c.scale(1, h / w); const g = c.createRadialGradient(0, 0, 0, 0, 0, w / 2); g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(0.5, 'rgba(0,0,0,0.95)'); g.addColorStop(0.82, 'rgba(0,0,0,0.4)'); g.addColorStop(1, 'rgba(0,0,0,0)');
      c.fillStyle = g; c.fillRect(-w / 2, -w / 2, w, w); c.restore(); }, 1, 5); }
  // (plain stonework between the tower's windows, mirrored into a 2 x 2 tile so it repeats without a seam)
  { const tw = W.imgs.tower; W.def('wallP', 450, 206, (c, w, h) => { for (let fy = 0; fy < 2; fy++) for (let fx = 0; fx < 2; fx++) { c.save(); c.translate(fx ? w : 0, fy ? h : 0); c.scale(fx ? -1 : 1, fy ? -1 : 1);   // (the lower block mirrored: the painting's light falls the same way at every seam)
     
      c.drawImage(tw, 160, 3296, 300, 138, 0, 0, w / 2, h / 2); c.restore(); } }, 1, 4); }
  W.def('glowA5', 128, 128, (c, w, h) => PT.glow(c, w, h, '#ffb060'), 1, 5);
  W.def('glowA4', 128, 128, (c, w, h) => PT.glow(c, w, h, '#ffb060'), 1, 4);
  W.def('glowB3', 128, 128, (c, w, h) => PT.glow(c, w, h, '#ffd08a'), 1, 3);
  W.def('glowA3', 128, 128, (c, w, h) => PT.glow(c, w, h, '#ffa850'), 1, 3);
  W.def('beam4', 96, 384, (c, w, h) => PT.beam(c, w, h, '#ffd9a0'), 1, 4);
  W.def('mote3', 32, 32, (c, w, h) => PT.softDot(c, w, h, '#ffe2b0', 1), 1, 3);
  await W.breathe();

  // ---- the path. Outside: one walk across the square to the door. Inside: storey 0's floor, then flight / gallery up to the face
  for (const [a, b, y] of W.man.meta.st0.treads) {
    const t = TREADS.find((q) => abs(q.yp - y) < 6); const x0 = X0F - b * SPX, x1 = X0F - a * SPX;
    if (t) { t.x0 = Math.min(t.x0, x0); t.x1 = Math.max(t.x1, x1); } else TREADS.push({ x0, x1, yp: y, h: (999 - y - 50) * SPX });
  }
  SEGS = [{ kind: 'out', a: START - 3, b: DOOR, dir: 1, y: sqG }];
  TOWER0 = SEGS.length;
  SEGS.push({ kind: 'deck', k: 0, a: IX0 + 1.2, b: XS, dir: 1, Y: 0, y: () => 0, inTower: true });
  for (let k = 0; k < NST; k++) {
    const Y0 = YK(k), Y1 = YK(k + 1), n = 16, run = (XS - XE) / (n - 1), r = H / n;
    const fl = { kind: 'flight', k, a: XS, b: XE, dir: -1, Y0, Y1, inTower: true };
    fl.y0 = (x) => { const u = clamp((XS - x) / run, 0, n - 1); const f = u < 1 ? 1.5 * sm(u) : u > n - 2 ? n - 1.5 + 1.5 * sm(u - (n - 2)) : u + 0.5; return Y0 + r * f; };
    // (owner r14 knee: the camper's hips ride a little higher on a flight, so the leg reaching for the next tread lifts its knee less;
    // her feet still stand on the treads. Moss and the cat walk the plain line y0)
    fl.y = (x) => { const u = clamp((XS - x) / run, 0, n - 1), hu = (ST.tune && ST.tune.hu) || 0; return fl.y0(x) + hu * sm(clamp(Math.min(u, n - 1 - u) / 1.4, 0, 1)); };
    SEGS.push(fl);
    SEGS.push({ kind: 'deck', k: k + 1, a: XE, b: k + 1 === NST ? END + 2 : XS, dir: 1, Y: Y1, y: () => Y1, inTower: true });
  }
  TOWER1 = SEGS.length - 1;
  let s0 = 0; for (let i = TOWER0; i <= TOWER1; i++) { const g = SEGS[i]; g.L = abs(g.b - g.a); g.s0 = s0; s0 += g.L; }
  const segOf = (kind, k) => SEGS.findIndex((g) => g.kind === kind && g.k === k);

  const INT = [], EXT = [];
  const reg = (arr, L) => { arr.push(L.s ? L.s.mesh : L.mesh || L); return L; };

  // ================================================================ OUTSIDE: the square at blue twilight
  W.backdrop({ a: W.tex.back, aspect: W.man.back.back[0] / W.man.back.back[1], sun: [0.62, 0.56], zoom: 1.04, vo: 0.17, sky: [0.66, 0.98, 0.012, 0.01], twinkle: 0.5, haze: [0.52, 0.6, 0.18, 0] });
  W.toFront();
  // the far side of the plaza, 17 m back: whole houses at their true size (half as tall on screen as the near row, their roofs rising
  // behind it); in the middle the plaza ends at a stone balustrade with plane trees, open to the city and the river below (see SQ)
  const zF = -18.6;   // the cobbles run right back to the far side of the plaza
  reg(EXT, W.groundRidge({ z: zF, fn: sqG, floorX: 1, x0: -70, x1: TX + 75, step: 0.25, top: PT.v3('#7c7e92'), bot: PT.v3('#34364c'), gradH: 6, gtex: W.tex.ground, ptex: W.tex.path || W.tex.ground, gtexS: 0.3, gdark: 0.62, grain: 0.04, ns: 0.1, path: 0.3, crestAO: 0.2, slopeK: 0, spark: 0.35, edge: 0.03 }));
  { const FAR = reg(EXT, W.layer(-17.2, { cap: 70, page: 5, fog: 0.16 })), FG2 = reg(EXT, W.layer(-17.1, { cap: 60, page: 5 })), names = ['ho0', 'ho3', 'ho1', 'ho2'];
    for (let x = -40, j = 0; x < 118; x += 6.1 + R() * 0.8, j++) { if (x > 11.5 && x < 31.5) continue;
      const n = names[j % 4], h = 11.4 + R() * 1.6; FAR.put(n, x, sqG(x) - 0.12, h, { flip: R() < 0.5, root: 0.02, contact: 0.6, gy: sqG(x) + 0.03, bright: 0.84 });
      for (let k = 0; k < 2; k++) FG2.put('glowA5', x + (R() - 0.5) * h * 0.25, h * (0.18 + k * 0.28), h * 0.2, { ax: 0.5, ay: 0.5, mode: 1, alpha: 0.12, phase: R() * 9 }); } }
  { const FB = reg(EXT, W.layer(-16.9, { cap: 30, page: 5, fog: 0.12 }));
    for (let x = 11.4, j = 0; x < 32; x += 3.5, j++) FB.put('sp6', x + 1.8, sqG(x) - 0.06, 1.15, { root: 0.02, contact: 0.4, gy: sqG(x) + 0.03, flip: j % 2 === 1, bright: 0.86 }); }
  // (owner r14: the two trees by the balustrade stand on the square in front of it, not behind it)
  { const FBT = reg(EXT, W.layer(-15.9, { cap: 8, page: 5, dynamic: true, fog: 0.12 }));
    for (const [x, h] of [[16.0, 7.6], [25.4, 7.0]]) plant(FBT, x < 20 ? 'sp0' : 'sp1', x, -15.9, h, { sway: 0.03, bright: 0.86 }); }
  // the houses round the square, their windows lit
  const HO = reg(EXT, W.layer(-8.6, { cap: 24, page: 5, fog: 0.06 }));
  const houses = [[-3.4, 'ho2', true, 10.6], [3.1, 'ho3', false, 11.6], [9.4, 'ho2', false, 10.4], [33.4, 'ho1', false, 10.8], [39.6, 'ho0', false, 11.4], [61.2, 'ho3', true, 11.2], [67.6, 'ho2', false, 10.5], [74.3, 'ho0', true, 11.2]];
  for (const [x, n, f, h] of houses) HO.put(n, x, sqG(x) - 0.18, h, { flip: f, root: 0.02, contact: 0.7, gy: sqG(x) + 0.03 });
  const HG = reg(EXT, W.layer(-8.5, { cap: 40, page: 5 }));
  const winGlow = [];
  for (const [x, n, f, h] of houses) for (let k = 0; k < 3; k++) winGlow.push(HG.put('glowA5', x + (R() - 0.5) * h * 0.25, sqG(x) + h * (0.14 + k * 0.24), h * 0.22, { ax: 0.5, ay: 0.5, mode: 1, alpha: 0.16, phase: R() * 9 }));
  await W.breathe();
  // the tower, standing forward into the square; its door can open
  const TL = reg(EXT, W.layer(-1.3, { cap: 12, page: 5, dynamic: true }));
  TL.put('tower', TX, -0.06, TH, { root: 0.02, contact: 1.0, gy: 0.04 });
  const D = ST.door;
  const dOpenI = TL.put('dOpen', D.x0 + D.w / 2, D.y0, D.h, { ax: 0.5, ay: 0, root: 0, alpha: 0 });
  const dLeafI = TL.put('dLeaf', D.x0, D.y0, D.h, { ax: 0, ay: 0, root: 0 });
  const doorLamp = TL.put('glowA5', TX + 232 * TK, (4000 - 3615) * TK, 2.2, { ax: 0.5, ay: 0.5, mode: 1, alpha: 0.35 });
  W.light(TX + 232 * TK, (4000 - 3615) * TK, -0.9, [1, 0.72, 0.4], 1.0, 4.2, 0.06);
  const doorL = W.light(D.x0 + D.w / 2, 1.2, -0.8, [1, 0.62, 0.32], 0, 3);
  // the tower's face, repainted clean (its painted hands stood at six already): its own hands, driven by the same clock as the inside's,
  // stand a few minutes before the hour on the way in
  const TF = reg(EXT, W.layer(-1.29, { cap: 4, page: 3, dynamic: true })), TW = TH * 1015 / 4000, FC = [TX + (493 / 1015 - 0.5) * TW, -0.06 + (1 - 2045 / 4000) * TH], FK = 3.14 / DIALR;
  TF.put('cf0', FC[0], FC[1], 6.3, { ax: 0.5, ay: 0.5, root: 0, bright: 0.98 });
  const OH = { min: TF.put('hd0', FC[0], FC[1], 3.55 * FK * 249 / 1500, { w: 3.55 * FK, ax: 290 / 1500, ay: 0.5, root: 0, bright: 0.42 }), hr: TF.put('hd1', FC[0], FC[1], 2.6 * FK * 334 / 1028, { w: 2.6 * FK, ax: 255 / 1028, ay: 0.49, root: 0, bright: 0.42 }) };
  W.ticks.push(() => { if (ST.phase !== 'out') return; const m = HANDS.m - 4.2; TF.s.rot(OH.min, PI / 2 - (m / 60) * TAU); TF.s.rot(OH.hr, PI / 2 - ((5 + m / 60) / 12) * TAU); });
  // street furniture and people
  const TRL = reg(EXT, W.layer(-3.9, { cap: 16, page: 5, dynamic: true }));
  plant(TRL, 'sp0', 1.2, -4.4, 7.4, { sway: 0.03 }); plant(TRL, 'sp1', 15.0, -4.8, 7.0, { sway: 0.03 }); plant(TRL, 'sp0', 29.4, -5.0, 7.2, { sway: 0.03, flip: true }); plant(TRL, 'sp1', 59.4, -3.6, 7.0, { sway: 0.03 });
  const SQ = reg(EXT, W.layer(-3.9, { cap: 40, page: 5 }));
  { const put = (n, x, z, h, o = {}) => SQ.put(n, x, sqG(x) - 0.06, h, { root: 0.02, contact: o.c || 0.8, gy: sqG(x) + 0.03, dz: z + 3.9, ...o });
    put('sp2', 4.6, -3.4, 2.5); put('sp4', 6.35, -3.0, 1.05, { c: 0.6 }); put('sp3', 9.3, -3.6, 1.9); }
  const PR = reg(EXT, W.layer(-2.6, { cap: 60, page: 3, dynamic: true }));
  const lamp = (x, lit, z) => { const g = sqG(x), h = 3.7; const a = PR.put('pr0', x, g - 0.05, h, { root: 0.02, contact: 0.5, gy: g + 0.03, dz: z + 2.6, alpha: lit ? 0 : 1 }); const b = PR.put('pr1', x, g - 0.05, h, { root: 0.02, dz: z + 2.6, alpha: lit ? 1 : 0 }); return { x, a, b, y: g + h * 0.9, z }; };
  const lamps = [lamp(7.2, true, -0.9), lamp(19.4, true, -1.5), lamp(30.3, false, -1.05), lamp(44.0, true, -0.5)];
  PR.put('pr3', 23.6, sqG(23.6) - 0.08, 1.7, { root: 0.04, contact: 0.8, gy: sqG(23.6) + 0.03, dz: 0.2 });
  PR.put('pr2', 36.7, sqG(36.7) - 0.04, 0.98, { root: 0.04, contact: 0.8, gy: sqG(36.7) + 0.03, dz: -0.6 });
  PR.put('pr5', 35.3, sqG(35.3) - 0.04, 1.02, { root: 0.04, contact: 0.8, gy: sqG(35.3) + 0.03, dz: -0.4 });
  PR.put('pr2', 19.9, sqG(19.9) - 0.04, 0.98, { root: 0.04, contact: 0.8, gy: sqG(19.9) + 0.03, dz: -0.6 });
  PR.put('pr6', 39.4, sqG(39.4) - 0.04, 1.45, { root: 0.04, contact: 0.8, gy: sqG(39.4) + 0.03, dz: -0.85 });   // (in front of the strollers' lane)
  PR.put('pr4', 43.2, sqG(43.2) - 0.04, 1.45, { root: 0.04, contact: 0.8, gy: sqG(45.6) + 0.03, dz: -0.4, flip: true });
  PR.put('pr7', 57.2, sqG(57.2) - 0.04, 1.2, { root: 0.04, contact: 0.8, gy: sqG(57.2) + 0.03, dz: 1.2 });
  const lampLights = lamps.map((l) => { const li = W.light(l.x, l.y - 0.2, l.z, [1, 0.74, 0.42], 0, 4.2, 0.05); return li; });
  const LG = reg(EXT, W.layer(-0.4, { cap: 12, page: 3, dynamic: true }));
  const lampGlow = lamps.map((l) => LG.put('glowA3', l.x, l.y, 1.9, { ax: 0.5, ay: 0.5, mode: 1, alpha: 0, dz: l.z + 0.2 }));
  const lampPool = lamps.map((l) => LG.put('glowA3', l.x, sqG(l.x) + 0.04, 0.55, { w: 4.2, ax: 0.5, ay: 0.5, mode: 1, alpha: 0, dz: l.z + 0.15 }));
  lamps.forEach((l, i) => { const on = PR.s.aLook[l.b * 4 + 2] > 0.5; l.on = on ? 1 : 0; lampLights[i].i = on ? 1.1 : 0; LG.s.look(lampGlow[i], on ? 0.34 : 0); });
  await W.breathe();
  // people of the square (page 1)
  const PE = reg(EXT, W.layer(-2.2, { cap: 120, dynamic: true }));
  // (owner r14 sizes, on screen against the camper: standing adults ~1.04 of him, seated adults ~0.84, the hoop boy ~0.62)
  const lady = new Fig(W, PE, ['fa2', 'fa3'], 13.2, sqG(13.2) - 0.02, { xf: 0.35, s: 1.13 });
  const fiddler = new Fig(W, PE, ['fa4', 'fa5'], 27.3, sqG(27.3) - 0.02, { flip: true, xf: 0.3, s: 1.16 });
  const couple = new Fig(W, PE, ['sf0', 'sf1'], 33.2, sqG(33.2) - 0.02, { xf: 0.4, s: 1.64 });   // (they and their table were half size)
  const roaster = new Fig(W, PE, ['sf2', 'sf3'], 10.7, sqG(10.7) - 0.02, { flip: true, xf: 0.35, s: 1.94 });
  PE.put('ct0', 19.75, sqG(19.9) + 0.42, 0.26, { root: 0, bright: 0.95, dz: -1.0 });   // (at the bench's own depth: it stays on the seat as the camera moves)
  const reader = new Fig(W, PE, ['fb7'], 36.9, sqG(36.9) + 0.0, { shadow: false, s: 1.03 });
  const seller = new Fig(W, PE, ['fb5', 'fb6'], 42.0, sqG(42.0) - 0.02, { flip: true, s: 1.2 });
  // strollers far across the square: they walk in steps (each pose held while the planted foot stays put, the swap on the stride)
  // (owner r14: their lane runs in front of the plane trees and their grates, z -4.05; drawn just after the trees, so the kiosk, the cart,
  // the benches, the fountain, the cafe and the lamps, all nearer, still stand in front of them)
  const PW = reg(EXT, W.layer(-4.05, { cap: 20, dynamic: true, fog: 0.05 })); PW.s.mesh.renderOrder = TRL.s.mesh.renderOrder + 0.5;
  const walkers = [{ f: new Fig(W, PW, ['fa0', 'fa1'], 2, sqG(2), { xf: 0.18, s: 1.22 }), x: 2, v: 0.66, stride: 0.8, x0: -6, x1: 44 },
    { f: new Fig(W, PW, ['fa6', 'fa7'], 30, sqG(30), { xf: 0.18, s: 1.22 }), x: 30, v: 0.76, stride: 0.78, x0: -6, x1: 44 },
    { f: new Fig(W, PW, ['fb3', 'fb4'], 43, sqG(43), { xf: 0.18, s: 1.2, flip: true }), x: 43, v: -0.9, stride: 0.93, x0: -6, x1: 44 }];
  // the lamplighter, reaching his pole up to the one lamp still dark
  const LLX = 31.25;
  const PL = reg(EXT, W.layer(-1.2, { cap: 30, dynamic: true }));
  const LLS = 1.08, lit = new Fig(W, PL, ['ll2n', 'll3', 'll4n', 'll5n'], LLX, sqG(LLX) - 0.02, { flip: true, xf: 0.35, s: LLS });
  const POLE = { L: PL, i: PL.put('hd2', LLX - 0.5, 0.06, 0.306, { ax: 0.04, ay: 0.5, root: 0, alpha: 0, w: 2.5 }), st: 0, x: 0, y: 0, a: 0, t: 0 };
  // pigeons on the cobbles: by the old lady's crumbs, by the lamplighter, by the fountain
  const PG = reg(EXT, W.layer(-1.0, { cap: 40, dynamic: true }));
  const pigs = [];
  for (const [x0, n, z] of [[14.6, 5, -1.6], [33.6, 6, -0.3], [21.2, 4, 0.6], [47.6, 4, -0.6], [8.6, 4, 5.6], [25.4, 5, 5.0], [41.2, 3, 5.4]]) for (let i = 0; i < n; i++) { const x = x0 + (R() - 0.5) * 2.4, p = new Pigeon(W, PG, x, sqG(x) - 0.01, { range: [x0 - 2.5, x0 + 2.5], yAt: sqG, peck: 0.5 }); PG.s.aPos[p.i * 3 + 2] = PG.z + z + (R() - 0.5) * 0.5; p.z = PG.z + z; p.group = x0; pigs.push(p); }
  // a boy bowling a hoop round the fountain: he runs through the pigeons (that is what puts them up) and slows to look at Moss
  const KL = reg(EXT, W.layer(-3.6, { cap: 6, page: 2, dynamic: true })); KL.s.mesh.renderOrder = PR.s.mesh.renderOrder - 0.5;   // (behind the lamps, benches and fountain)
  const KID = { x: 15.2, face: 1, v: 0, ph: 0, f: new Fig(W, KL, ['fb1'], 15.2, sqG(15.2) - 0.02, { s: 0.98 }), h: KL.put('fb2', 15.7, sqG(15.7), 0.7, { ax: 0.5, ay: 0, root: 0.01, contact: 0.5, gy: sqG(15.7) + 0.02 }) };
  W.ticks.push((S, dt, T) => {
    if (ST.phase !== 'out') return;
    const nearD = abs(S.dog.x - KID.x) < 2.6, vT = nearD ? 0.7 : 2.0; KID.v = lerp(KID.v, vT, ease(dt, 3));
    if (KID.x > 25.2 && KID.face > 0) KID.face = -1; else if (KID.x < 13.5 && KID.face < 0) KID.face = 1;
    KID.x += KID.face * KID.v * dt; KID.ph += dt * KID.v * 4.2;
    const y = sqG(KID.x) - 0.02 + 0.035 * abs(sin(KID.ph)); KID.f.place(KID.x, y, nearD ? Math.sign(S.dog.x - KID.x) || KID.face : KID.face);
    const hx = KID.x + KID.face * 0.95; KL.s.move(KID.h, hx, sqG(hx) + 0.012 * abs(sin(KID.ph * 1.3))); KL.s.rot(KID.h, 0.07 * sin(KID.ph * 0.8));
    for (const p of pigs) if ((p.st === 'idle' || p.st === 'hop') && abs(p.x - hx) < 0.7 && abs(p.z + 3.6) < 2.8) p.scare({ dir: KID.face });
  });
  // smoke from the chimneys round the square, drifting off downwind
  { const SM = reg(EXT, W.layer(-8.75, { cap: 60, page: 2, dynamic: true, fog: 0.06 })), CHIM = { ho0: [0.687, 0.06], ho2: [0.78, 0.02], ho3: [0.873, 0.02] }, puffs = []; W._ckSmoke = { puffs, SM };
    for (const [x, n, fl, h] of houses) { const c = CHIM[n]; if (!c) continue; const w = h * W.F(n).aspect, cx = x + (c[0] - 0.5) * w * (fl ? -1 : 1), cy = sqG(x) - 0.18 + h * (1 - c[1]) - 0.15, ph = R();
      for (let i = 0; i < 6; i++) puffs.push({ cx, cy, ph: ph + i / 6, s: R() * 6, i: SM.put('smoke2', cx, cy, 0.4, { ax: 0.5, ay: 0.5, root: 0, alpha: 0, mode: 3 }) }); }
    W.ticks.push((S, dt, T) => { if (ST.phase !== 'out') return; for (const p of puffs) { const u = frac(T / 7 + p.ph);
      SM.s.move(p.i, p.cx + 1.3 * u * u + 0.12 * sin(T * 0.6 + p.s), p.cy + 3.0 * u); const z = 0.5 + 2.1 * u; SM.s.size(p.i, z, z); SM.s.look(p.i, 0.42 * sstep(0, 0.1, u) * (1 - sstep(0.4, 1, u))); } }); }
  // swifts wheeling round the spire at dusk, far behind the tower
  { const SWO = reg(EXT, W.layer(-12, { cap: 10, dynamic: true, fog: 0.1 })), sw = [];
    for (let i = 0; i < 9; i++) sw.push({ i: SWO.put('pg6', TX, 30, 0.32, { ax: 0.5, ay: 0.5, root: 0, bright: 0.14 }), rx: rnd(4, 9), ry: rnd(1.2, 3.2), cy: rnd(27, 37), per: rnd(5.5, 9), ph: R() * TAU, f: R() * 6 });
    W.ticks.push((S, dt, T) => { if (ST.phase !== 'out') return; for (const b of sw) { const a = b.ph + TAU * T / b.per, x = TX + b.rx * cos(a), y = b.cy + b.ry * sin(a * 2) * 0.5;
      SWO.s.frame(b.i, W.F(frac(T * 9 + b.f) < 0.5 ? 'pg6' : 'pg7'), -sin(a) < 0); SWO.s.move(b.i, x, y); } }); }
  // washing strung across between two of the houses, stirring
  { const WS = reg(EXT, W.layer(-8.5, { cap: 2, page: 2, dynamic: true, fog: 0.04 })), wl = WS.put('ep11', 36.35, 6.6, 1.55, { ax: 0.5, ay: 1, root: 0, bright: 0.8 });
    W.ticks.push((S, dt, T) => { if (ST.phase === 'out') WS.s.rot(wl, 0.018 * sin(T * 1.1) + 0.008 * sin(T * 2.7)); }); }
  await W.breathe();

  // ================================================================ INSIDE: the tower
  // far: the dim interior painted from below the floor to the roof, twice side by side (mirrored), and darkness round it
  const BI = reg(INT, W.layer(-15, { cap: 4, tex: W.tex.backin, fog: 0.12, bright: 0.72 }));
  { const f = { u0: 0.002, u1: 0.998, v0: 0.002, v1: 0.998, aspect: 1600 / 2867 }, hh = 46, ww = hh * f.aspect;
    for (const [dx, fl] of [[0, false], [-ww + 0.05, true], [ww - 0.05, true]]) BI.s.add(f, (WALLL + WALLR) / 2 + dx, -12, -15, hh, { ax: 0.5, ay: 0, root: 0, flip: fl, fog: 0.12, bright: 0.72 }); }
  // the walls: a window, a lamp bracket with a rope, a round window over a shelf of tools
  const WL = reg(INT, W.layer(-6.2, { cap: 16, page: 4, fog: 0.1 }));
  for (const [x, y, n, f, h] of [[61.3, -1.2, 'wl1', false, 9.4], [72.4, -0.6, 'wl0', true, 9.4], [61.0, 8.0, 'wl0', false, 9.4], [72.6, 8.6, 'wl2', false, 9.4], [61.2, 17.0, 'wl2', true, 9.4], [72.4, 17.8, 'wl1', true, 9.4]]) WL.put(n, x, y, h, { root: 0, bright: 0.86, flip: f });
  // the great wheels on the far wall, half in shadow
  const GF = reg(INT, W.layer(-5.0, { cap: 30, page: 2, dynamic: true, fog: 0.2 }));
  chain(W, GF, 62.6, 3.6, 0.62, [{ n: 'ga0' }, { n: 'gb6', th: -0.55 }], { k: 0.8, bright: 0.66, fog: 0.2 });
  chain(W, GF, 71.2, 9.4, 0.62, [{ n: 'ga2' }, { n: 'gb3', th: PI - 0.35 }], { k: -0.7, bright: 0.66, fog: 0.2 });
  chain(W, GF, 61.6, 14.4, 0.58, [{ n: 'ga5' }, { n: 'ga3', th: 0.3 }, { n: 'gb6', th: -1.1 }], { k: 0.9, bright: 0.66, fog: 0.2 });
  chain(W, GF, 61.4, 20.6, 0.58, [{ n: 'gb0' }, { n: 'gb4', th: 2.2 }], { k: -0.6, bright: 0.6, fog: 0.2 });
  // light falling in from the high windows, dust turning in it
  const BM = reg(INT, W.layer(-3.2, { cap: 14, page: 4, dynamic: true }));
  const beams = [];
  for (const [x, y, h, r, a] of [[60.6, 7.6, 9, -0.55, 0.11], [73.2, 9.2, 8, 0.5, 0.09], [60.9, 16.6, 10, -0.6, 0.12], [73.4, 19.4, 9, 0.52, 0.1]]) beams.push({ i: BM.put('beam4', x, y, h, { w: 2.3, ay: 1, rot: r, mode: 1, alpha: a, phase: R() * 20 }), a, ph: R() * 6 });
  await W.breathe();
  // the iron train climbing the right wall, and brass wheels on the left
  const GM = reg(INT, W.layer(-2.6, { cap: 30, page: 2, dynamic: true, fog: 0.05 }));
  chain(W, GM, 71.6, 2.6, 0.42, [{ n: 'gb0' }, { n: 'gb4', th: 2.25 }, { n: 'gb1', same: true, dz: -0.01 }, { n: 'gb3', th: 1.15 }], { k: 0.5, bright: 0.82 });
  chain(W, GM, 61.5, 7.6, 0.3, [{ n: 'gb5' }, { n: 'gb3', th: -0.25 }], { k: -0.9, bright: 0.85 });
  chain(W, GM, 72.0, 13.4, 0.36, [{ n: 'ga1' }, { n: 'gb6', th: PI + 0.55 }], { k: 0.6, bright: 0.85 });
  // the weights on their chains, down the right side, and the chains' pulleys up at the movement
  const WT = reg(INT, W.layer(-1.9, { cap: 120, page: 3, dynamic: true }));
  const CH = 0.62;
  // (their pulleys ride on the movement's iron bar)
  const weights = [{ x: 72.75, top: YK(3) + 3.0, y: 1.5, n: 'mc2', h: 1.55, v: 0.0004 }, { x: 73.5, top: YK(3) + 3.0, y: 3.9, n: 'mc3', h: 1.6, v: 0 }];
  for (const w of weights) {
    w.links = []; for (let i = 0; i < 18; i++) w.links.push(WT.put('mc6', w.x, 0, CH, { ax: 0.5, ay: 0, root: 0 }));
    w.i = WT.put(w.n, w.x, w.y, w.h, { ax: 0.5, ay: 0, root: 0 });
    w.pul = WT.put('mc5c', w.x, w.top, 0.5, { ax: 0.5, ay: 0.5, root: 0 });
  }
  await W.breathe();
  // ---- the movement on storey 3: the iron frame, the pendulum hanging through the floor, the escapement, the going and strike trains
  const Y3 = YK(3), PIV = { x: 71.0, y: Y3 + 2.95 };
  const MV = reg(INT, W.layer(-1.25, { cap: 40, page: 3, dynamic: true }));
  const PEND = { L: MV, rod: MV.put('mc8', PIV.x, PIV.y, 4.6, { ax: 0.5, ay: 1, root: 0 }), len: 4.6 };
  PEND.bob = MV.put('mc0', PIV.x, PIV.y - 4.6, 1.05, { ax: 0.5, ay: 0.5, root: 0 });
  const FRM = reg(INT, W.layer(-1.2, { cap: 12, page: 4 }));
  FRM.put('fr4', 68.9, Y3 + 0.02, 2.9, { root: 0, contact: 0.8, gy: Y3 + 0.1 }); FRM.put('fr4', 73.3, Y3 + 0.02, 2.9, { root: 0, contact: 0.8, gy: Y3 + 0.1, flip: true });
  FRM.put('fr1', 71.1, Y3 + 3.0, 0.62, { w: 4.9, ax: 0.5, ay: 0.5, root: 0 });
  const GV = reg(INT, W.layer(-1.15, { cap: 30, page: 2, dynamic: true }));
  // (the wheels the escape pinion drives lie behind the escape wheel: drawn first)
  chain(W, GV, PIV.x, Y3 + 1.95, 0.13, [{ n: 'gb3', h: 0.5 }, { n: 'gb5', th: -2.4 }, { n: 'gb6', th: -0.9 }], { k: 2.4, train: 'go' }).forEach((g, j) => { if (j === 0) { g.L.s.look(g.i, 0); } });
  const esc = chain(W, GV, PIV.x, Y3 + 1.95, 0.155, [{ n: 'gb2' }, { n: 'gb3', same: true, h: 0.5 }], { k: 2.4, train: 'esc' });
  const ANCH = MV.put('mc1', PIV.x, PIV.y - 0.02, 1.0, { ax: 0.5, ay: 0.55, root: 0 });
  // the strike train: a wheel, its pinion, and the fly (an air brake) on the pinion's axle, just over the gallery by the stairs
  const strikeG = chain(W, GV, 69.15, Y3 + 1.45, 0.24, [{ n: 'ga4' }, { n: 'gb4', th: 2.55 }], { k: 1, train: 'strike' });
  const FLY = { x: strikeG[1].x, y: strikeG[1].y };
  const flyG = chain(W, GV, FLY.x, FLY.y, 0.2, [{ n: 'gb8', h: 1.05 }], { k: strikeG[1].ratio, train: 'strike' });
  await W.breathe();

  // ---- the galleries, their posts, the flights
  const PO = reg(INT, W.layer(-0.35, { cap: 60, page: 4 }));
  for (let k = 1; k <= NST; k++) {
    const yb = YK(k - 1) + 0.28, yt = YK(k) - 0.25, hp = yt - yb;
    const xs = k === 3 ? [XE - 1.0, XS + 1.05, 73.5] : k === NST ? [XE - 1.0, XS + 1.05, 72.2] : [XE - 1.0, XS + 1.05];
    for (const x of xs) PO.put('fr3', x, yb, hp, { w: 0.42, ax: 0.5, ay: 0, root: 0, bright: 0.9 });
    if (k < NST) PO.put('fr6', XE - 0.5, yb + 0.2, hp * 0.7, { ax: 0, ay: 0, root: 0, bright: 0.85, flip: true });
  }
  const DK = reg(INT, W.layer(-0.05, { cap: 80, page: 4 }));
  const deckAt = (x0, x1, Y) => { const tw = 5.0, th = tw / W.F('deck').aspect, top = Y + 0.47; for (let x = x0, j = 0; x < x1 - 0.05; x += tw * 0.78, j++) DK.put('deck', Math.max(x0 + tw / 2, Math.min(x + tw / 2, x1 - tw / 2)), top - th, th, { w: tw, ax: 0.5, ay: 0, root: 0, flip: j % 2 === 1, bright: 0.95 }); };
  deckAt(WALLL - 0.8, WALLR + 0.8, 0);
  for (let k = 1; k <= NST; k++) deckAt(XE - 1.35, k === 3 ? WALLR - 0.2 : k === NST ? WALLR + 0.8 : XS + 1.35, YK(k));
  // the dark under the ground floor's boards
  reg(INT, W.ridge({ z: -0.06, fn: () => -0.36, x0: IX0 - 6, x1: 90, top: PT.v3('#2a1a12'), bot: PT.v3('#0c0806'), gradH: 2, fog: 0, grain: 0.05, ns: 0.02 }));
  const FL = reg(INT, W.layer(0.0, { cap: 12, page: 4 }));
  for (let k = 0; k < NST; k++) {
    const f = W.F('flight'), hh = 1271 * SPX, ww = hh * f.aspect;
    FL.put('shadow', XS - 0.1, YK(k) + 0.03, 0.14, { w: 1.1, ay: 0.5, mode: 3, alpha: 0.45 });
    if (k !== 2) FL.put(k % 3 === 1 ? 'flightB' : 'flight', X0F, YK(k) - (1271 - 999) * SPX, hh, { w: ww, ax: 1, ay: 0, flip: true, root: 0, bright: [0.98, 1.04, 0.9, 1.1, 0.95][k] });
  }
  // (no two flights alike next to each other: the middle one is old, weathered wood, a third painting of the same stair, on its own page)
  { const fl = W.F('flight').canvas; W.def('flightC', fl.width, fl.height, (c, w, h) => { c.filter = 'saturate(0.62) contrast(1.12) brightness(0.86) hue-rotate(12deg)'; c.drawImage(fl, 0, 0, w, h); }, 1, 2);
    const FL2 = reg(INT, W.layer(0.0, { cap: 2, page: 2 })); FL2.s.mesh.renderOrder = FL.s.mesh.renderOrder + 0.1;
    const f = W.F('flight'), hh = 1271 * SPX, ww = hh * f.aspect; FL2.put('flightC', X0F, YK(2) - (1271 - 999) * SPX, hh, { w: ww, ax: 1, ay: 0, flip: true, root: 0, bright: 0.96 }); }
  // (and each flight its own things hung on the stringer: a coil of rope, spare wheels on a nail, a grease pail on a hook)
  { const FX = reg(INT, W.layer(-0.2, { cap: 6, page: 2 })); FX.s.mesh.renderOrder = FL.s.mesh.renderOrder + 0.2;
    for (const [k, n, x, dy, h] of [[0, 'ep3', 64.3, 1.42, 0.3], [1, 'ep5', 63.6, 1.85, 0.34], [3, 'ep6', 64.6, 1.3, 0.3], [4, 'ep3', 63.3, 1.95, 0.26]]) FX.put(n, x, YK(k) + dy, h, { ax: 0.5, ay: 1, root: 0, bright: 0.85 }); }
  await W.breathe();

  // the walls in section at the room's sides; beyond them, the city at dusk
  let CPm = null;
  { const CP = reg(INT, W.layer(0.055, { cap: 160, page: 4 })), pw = 6.0, ph = pw * 206 / 450; CPm = CP.s.mesh;
    for (const [x0, x1, d] of [[WALLL - 0.45, WALLL - 13, -1], [WALLR + 0.45, WALLR + 13, 1]]) for (let x = x0; d * (x - x1) < 0; x += d * pw * 0.998) for (let y = -1.8; y < YK(NST) + 13; y += ph * 0.998)
      CP.put('wallP', x + d * pw / 2, y, ph, { w: pw, ax: 0.5, ay: 0, root: 0, bright: 0.6 }); }
  { const CW = reg(INT, W.layer(0.06, { cap: 40, page: 5 })), th = 1.2 * 800 / 280;
    for (const [x, f] of [[WALLL - 0.6, false], [WALLR + 0.6, true]]) for (let y = -1.6, j = 0; y < YK(NST) + 12; y += th * 0.98, j++) CW.put('wallS', x + (f ? -0.4 : 0.4), y, th, { w: 0.42, ax: 0.5, ay: 0, root: 0, flip: f, bright: 0.7 }); }
  // ---- storey 0: the door in, the clockmaker's bench
  const DR = reg(INT, W.layer(-0.7, { cap: 6, page: 4, dynamic: true })); DR.s.mesh.renderOrder = CPm.renderOrder - 0.5;   // (the cut wall covers the porch's edge)
  const inOpen = DR.put('fr7', IX0 + 0.75, -0.05, 2.95, { root: 0, alpha: 1 }), inShut = DR.put('fr2', IX0 + 0.75, -0.05, 2.95, { root: 0, alpha: 0 });
  const doorIn = W.light(IX0 + 0.75, 1.4, -0.4, [0.55, 0.68, 1], 0.9, 3.4);
  const BN = reg(INT, W.layer(-0.95, { cap: 20, page: 1 }));
  BN.put('bt7', XE - 1.0, 1.86, 1.0, { root: 0 });   // the tool board, hung on the post
  BN.put('bt6', 62.6, -0.04, 1.62, { root: 0.02, contact: 0.9, gy: 0.05 });
  BN.put('bt9', 65.9, -0.03, 0.62, { root: 0.02, contact: 0.8, gy: 0.05, dz: 0.3 });
  BN.put('bt8', 67.0, -0.03, 0.42, { root: 0.02, contact: 0.8, gy: 0.05, dz: 0.4 });
  const benchL = W.light(63.25, 1.55, -0.7, [1, 0.7, 0.38], 1.2, 3.6, 0.05);
  // the lanterns, one a storey
  const LN = reg(INT, W.layer(-0.5, { cap: 20, page: 1, dynamic: true }));
  const LNG = reg(INT, W.layer(-0.45, { cap: 20, page: 3, dynamic: true }));
  const lanterns = [];
  // each hangs on its hook right under the gallery above (clear of the stairs)
  for (const [x, y] of [[68.4, YK(1) - 0.38], [61.45, YK(2) - 0.38], [68.4, YK(3) - 0.38], [61.45, YK(4) - 0.38], [68.4, YK(5) - 0.38]]) {
    const i = LN.put('bt5', x, y, 0.56, { ax: 0.5, ay: 0.98, root: 0 });
    lanterns.push({ x, y: y - 0.34, i, g: LNG.put('glowA3', x, y - 0.34, 1.6, { ax: 0.5, ay: 0.5, mode: 1, alpha: 0.32 }), l: W.light(x, y - 0.34, -0.3, [1, 0.72, 0.4], 1.0, 3.8, 0.07), a: 0, v: 0, ph: R() * 6 });
  }
  // ---- the clock face and the belfry, at the top
  const Y5 = YK(NST);
  const DL = reg(INT, W.layer(-1.7, { cap: 16, page: 3, dynamic: true }));
  DL.put('dial', DIALX, DIALY, DIALR * 2, { ax: 0.5, ay: 0.5, root: 0 });
  const HANDS = { min: DL.put('hd0', DIALX, DIALY, 3.55 * 249 / 1500, { w: 3.55, ax: 290 / 1500, ay: 0.5, root: 0, bright: 1.0 }), hr: DL.put('hd1', DIALX, DIALY, 2.6 * 334 / 1028, { w: 2.6, ax: 255 / 1028, ay: 0.49, root: 0, bright: 1.0 }), m: 57.5, mT: 57.5 };
  const DG = reg(INT, W.layer(-1.6, { cap: 110, page: 3, dynamic: true }));
  const dialGlow = [];
  for (let k = 0; k < 12; k++) { const a = k * TAU / 12; dialGlow.push(DG.put('glowB3', DIALX + cos(a) * DIALR * 0.82, DIALY + sin(a) * DIALR * 0.82, 1.3, { ax: 0.5, ay: 0.5, mode: 1, alpha: 0.12, phase: k })); }
  const dialHalo = DG.put('glowB3', DIALX, DIALY, DIALR * 3.2, { ax: 0.5, ay: 0.5, mode: 1, alpha: 0.12 });
  const dialL = W.light(DIALX, DIALY - 1.2, -0.8, [0.78, 0.82, 1.0], 1.2, 7, 0);
  const dialL2 = W.light(DIALX - 2.6, Y5 + 1.8, -0.5, [1, 0.78, 0.5], 0.9, 5, 0.03);
  const INL = new Set([benchL, doorIn, dialL, dialL2, ...lanterns.map((q) => q.l)]), DLK = { k: 1 };
  // the bells: the great bell in its frame over the gallery, two small chime bells, and the fly of the striking train up in the roof
  const BF = reg(INT, W.layer(-1.0, { cap: 16, page: 4 }));
  BF.put('fr0', BELLX, BELLY + 0.42, 0.5, { w: 4.6, ax: 0.5, ay: 0.5, root: 0, bright: 0.85 });
  for (const x of [BELLX - 1.85, BELLX + 1.85]) BF.put('fr3', x, Y5 + 0.3, BELLY + 0.7 - Y5 - 0.3, { w: 0.45, ax: 0.5, ay: 0, root: 0, bright: 0.85 });
  BF.put('fr0', (DIALX - DIALR + WALLR) / 2 + 0.2, DIALY + 1.35, 0.44, { w: WALLR - DIALX + DIALR + 0.6, ax: 0.5, ay: 0.5, root: 0, bright: 0.92 });   // the beam across the clock face, the pigeons' perch
  BF.put('fr5', WALLL + 0.35, Y5 + 4.9, 0.8, { root: 0 });
  const BL = reg(INT, W.layer(-0.9, { cap: 32, page: 3, dynamic: true }));
  const BELL = { i: BL.put('bl0', BELLX, BELLY, 2.95, { ax: 0.5, ay: 0.87, root: 0 }), a: 0, v: 0 };
  const QB = [{ i: BL.put('bl1', WALLL + 0.73, Y5 + 5.6, 1.1, { ax: 0.5, ay: 0.95, root: 0 }), a: 0, v: 0 }, { i: BL.put('bl2', DIALX - DIALR + 0.7, DIALY + 1.15, 0.7, { ax: 0.5, ay: 0.98, root: 0, dz: -0.05 }), a: 0, v: 0 }];
  const GT = reg(INT, W.layer(-1.05, { cap: 10, page: 2, dynamic: true }));
  // (the striking train's wheel turns on an axle through the bell frame's left post, its fly out to the left)
  const topStrike = chain(W, GT, BELLX - 1.85, Y5 + 3.6, 0.22, [{ n: 'ga5' }, { n: 'gb3', th: PI - 0.3 }], { k: 0.8, train: 'strike' });
  chain(W, GT, topStrike[1].x, topStrike[1].y, 0.2, [{ n: 'gb8', h: 1.0 }], { k: topStrike[1].ratio, train: 'strike' });
  const TOPCH = { x: WALLR - 0.55, top: DIALY + 1.35, links: [], pul: 0 };
  for (let i = 0; i < 20; i++) TOPCH.links.push(BL.put('mc6', TOPCH.x, 0, CH, { ax: 0.5, ay: 1, root: 0, dz: -0.2 }));
  TOPCH.pul = GT.put('mc5', TOPCH.x - 0.3, TOPCH.top, 0.62, { ax: 0.5, ay: 0.5, root: 0 });
  await W.breathe();

  // ---- the city through the glass wakes at six: at each stroke one more street of windows and lamps lights up, spreading out from the
  // river; a lit boat drifts down it, and a skein of swifts crosses the glass after the pigeons. (Points in the dial painting's own 800 px frame)
  const dP = (u, v) => [DIALX + (u - 400) / 400 * DIALR, DIALY - (v - 400) / 400 * DIALR];
  const STREETS = [[392, 440, 300, 456], [468, 468, 560, 455], [330, 518, 222, 500], [452, 530, 590, 506], [332, 588, 232, 562], [470, 582, 560, 560]].map(([u0, v0, u1, v1]) => {
    const pts = []; for (let i = 0; i < 7; i++) { const u = i / 6, [x, y] = dP(lerp(u0, u1, u) + rnd(-5, 5), lerp(v0, v1, u) + rnd(-7, 7)); pts.push({ x, y, i: DG.put('glowA3', x, y, rnd(0.18, 0.26), { ax: 0.5, ay: 0.5, mode: 1, alpha: 0 }), c: DG.put('mote3', x, y, rnd(0.05, 0.075), { ax: 0.5, ay: 0.5, mode: 3, alpha: 0 }), on: -1, ph: R() * 9 }); }
    return pts; });
  const RIVER = [[505, 425], [470, 446], [440, 472], [414, 502], [388, 532], [356, 562]].map(([u, v]) => dP(u, v));
  const BOAT = { i: DG.put('glowA3', 0, -99, 0.12, { ax: 0.5, ay: 0.5, mode: 1, alpha: 0 }), r: DG.put('glowA3', 0, -99, 0.2, { w: 0.05, ax: 0.5, ay: 1, mode: 1, alpha: 0 }), u: 0.08 };
  const SWL = reg(INT, W.layer(-1.65, { cap: 22, dynamic: true })), swifts = [], sqPuff = [];
  for (let i = 0; i < 9; i++) { const [x, y] = dP(rnd(300, 520), rnd(548, 600)); sqPuff.push({ i: SWL.put('pg6', x, y, 0.05, { ax: 0.5, ay: 0.5, root: 0, alpha: 0, bright: 0.22 }), x, y, d: R() * 0.8, vx: rnd(-0.25, 0.25), ph: R() * 6 }); }
  for (let i = 0; i < 10; i++) swifts.push({ i: SWL.put('pg6', 0, -99, 0.12, { ax: 0.5, ay: 0.5, root: 0, alpha: 0, bright: 0.12 }), dx: -(i % 5) * 0.32 - (i > 4 ? 0.16 : 0) + rnd(-0.06, 0.06), dy: (i % 5) * 0.11 * (i > 4 ? -1 : 1) + rnd(-0.04, 0.04), ph: R() * 6 });
  W.ticks.push((S, dt, T) => {
    if (ST.phase !== 'in' || ST.seg < TOWER1 - 2) return;
    const t = ST.strike ? ST.strikeT : -1;
    STREETS.forEach((pts, k) => { const t0 = BONG0 + k * BONGD + 0.15; pts.forEach((p, j) => { const on = t >= t0 + j * 0.11; if (on && p.on < 0) p.on = T;
      const a = p.on < 0 ? 0 : sstep(0, 0.3, T - p.on) * (0.88 + 0.12 * sin(T * 2.1 + p.ph)); DG.s.look(p.i, 0.75 * a); DG.s.look(p.c, a); }); });
    // the boat: a lantern sliding down the river, its light trembling in the water under it
    BOAT.u = (BOAT.u + dt / 70) % 1; { const f = BOAT.u * (RIVER.length - 1), k = Math.min(RIVER.length - 2, Math.floor(f)), q = f - k, x = lerp(RIVER[k][0], RIVER[k + 1][0], q), y = lerp(RIVER[k][1], RIVER[k + 1][1], q), a = sstep(0, 0.06, BOAT.u) * (1 - sstep(0.9, 1, BOAT.u));
      DG.s.move(BOAT.i, x, y); DG.s.look(BOAT.i, 0.6 * a); DG.s.move(BOAT.r, x, y - 0.02); DG.s.look(BOAT.r, (0.22 + 0.06 * sin(T * 5)) * a); }
    // the swifts: across the glass after the pigeons burst, and back once the last stroke has died away
    for (const [t0, d] of [[BONG0 + 3.2, -1], [BONG0 + BONGD * NB + 2.4, 1]]) { const u = (t - t0) / 3.6; if (u < -0.05 || u > 1.05) continue;
      for (const w of swifts) { const x = DIALX - d * (DIALR + 0.6) + d * u * (2 * DIALR + 1.2) + w.dx * -d, y = DIALY + 0.55 + w.dy + 0.25 * sin(u * 5 + w.ph * 0.3), r = Math.hypot(x - DIALX, y - DIALY);
        SWL.s.frame(w.i, W.F(frac(T * 11 + w.ph) < 0.5 ? 'pg6' : 'pg7'), d < 0); SWL.s.move(w.i, x, y); SWL.s.look(w.i, 0.85 * clamp((DIALR * 0.93 - r) / 0.35, 0, 1)); } }
    if (t < 0 || (t > BONG0 + 7.0 && t < BONG0 + BONGD * NB + 2.3)) for (const w of swifts) SWL.s.look(w.i, 0);
    // the pigeons of the square below go up too at the first stroke: a puff of specks rising in the glass
    for (const p of sqPuff) { const u = (t - BONG0 - 0.3 - p.d) / 3.2; if (u < 0 || u > 1) { SWL.s.look(p.i, 0); continue; }
      SWL.s.frame(p.i, W.F(frac(T * 10 + p.ph) < 0.5 ? 'pg6' : 'pg7'), p.vx < 0); SWL.s.move(p.i, p.x + p.vx * u * 3, p.y + 1.1 * u + 0.15 * u * u); SWL.s.look(p.i, 0.8 * sstep(0, 0.1, u) * (1 - sstep(0.7, 1, u))); }
  });

  // ---- the drive rod: up from the movement's frame to the hands, a bevel pair at each end; it steps round with the going train
  // (draw order is creation order: the lower rod goes in just before the posts and galleries, so their boards cover it; the part above the
  // top gallery goes in just after the face's glow, over the glass and under the bell frame and the walkers)
  const RD = reg(INT, W.layer(-1.3, { cap: 16, page: 2, dynamic: true })), RDU = reg(INT, W.layer(-1.3, { cap: 10, page: 2, dynamic: true }));
  RD.s.mesh.renderOrder = PO.s.mesh.renderOrder - 0.5; RDU.s.mesh.renderOrder = DG.s.mesh.renderOrder + 0.5;
  const ROD = { x: DIALX, y0: Y3 + 3.12 + 0.36, ym: Y5 + 0.4, y1: DIALY - 0.3, segs: [] };
  RD.put('ep1', ROD.x, Y3 + 3.12, -0.42, { ax: 0.5, ay: 0, root: 0, bright: 0.9 });   // (flipped: its shaft points up)
  for (const [L0, a, b, n] of [[RD, ROD.y0, ROD.ym + 0.1, 2], [RDU, ROD.ym, ROD.y1, 2]]) { const L = (b - a) / n; for (let k = 0; k < n; k++) { const y = a + k * L;
      ROD.segs.push({ L0, y, L, g: [0, PI].map(() => L0.put('glowA2', ROD.x, y + L / 2, L * 0.9, { w: 0.03, ax: 0.5, ay: 0.5, mode: 1, alpha: 0 })) });
      L0.put('ep0', ROD.x, y, 0.3, { w: L + 0.02, ax: 0, ay: 0.5, rot: PI / 2, root: 0, bright: 0.85 }); } }
  W.ticks.push(() => { if (ST.phase !== 'in') return; const a = (CK.Mg || 0) * 3.2;
    for (const sg of ROD.segs) sg.g.forEach((id, j) => { const b = a + j * PI; sg.L0.s.move(id, ROD.x + 0.022 * sin(b), sg.y + sg.L / 2); sg.L0.s.look(id, 0.42 * Math.max(0, cos(b))); }); });

  // ---- each gallery its own clutter (kept back off the walk line)
  const CLU = reg(INT, W.layer(-0.3, { cap: 20, page: 2 }));
  { const put = (n, x, Y, h, o = {}) => CLU.put(n, x, Y - 0.03, h, { root: 0.02, contact: 0.8, gy: Y + 0.02, bright: 0.9, ...o });
    put('ep3', 63.4, YK(1), 0.36); put('ep4', 66.1, YK(1), 0.56);
    put('ep6', 67.55, YK(2), 0.36); put('ep7', 61.75, YK(2), 1.25, { contact: 0.5 });
    put('ep5', 63.7, YK(3), 0.44); put('ep2', 61.85, YK(3), 2.25, { contact: 0.5, bright: 0.82 });
    put('ep9', 64.1, YK(4), 0.62);
  }
  // Grandpa's initials cut into the bell frame's post by the face (a decal of the carved letters, drawn over the post)
  { const im = W.imgs.ep8; if (im) W.def('carve2', 190, 98, (c, w, h) => { c.drawImage(im, 155, 62, 190, 98, 0, 0, w, h); c.globalCompositeOperation = 'destination-in';
      c.save(); c.translate(w / 2, h / 2); c.scale(1, h / w); const g = c.createRadialGradient(0, 0, 0, 0, 0, w / 2); g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(0.62, 'rgba(0,0,0,0.9)'); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(-w / 2, -w / 2, w, w); c.restore(); }, 1, 2);
    const CV = reg(INT, W.layer(-0.99, { cap: 2, page: 2 })); CV.s.mesh.renderOrder = BF.s.mesh.renderOrder + 0.5;
    CV.put('carve2', BELLX + 1.85, Y5 + 0.9, 0.24, { w: 0.44, ax: 0.5, ay: 0.5, root: 0, bright: 1.15, alpha: 0.95 }); }
  { const cg = LNG.put('glowA3', 63.93, YK(4) + 0.55, 0.5, { ax: 0.5, ay: 0.5, mode: 1, alpha: 0.2 }); W.ticks.push((S, dt, T) => LNG.s.look(cg, 0.18 + 0.04 * sin(T * 7.3) * sin(T * 3.1))); }

  // ---- the keeper's boy on storey 2, oiling the wheel's teeth: he waves as the pair climbs past, jumps at the strike train's judder
  { const m = W.man.meta.gb6, p = 1.0 * PI * m.rp / m.teeth; chain(W, GM, 69.25, YK(2) + 1.5, p, [{ n: 'gb6', h: 1.0 }, { n: 'gb3', th: 0.95 }], { k: 1.3, bright: 0.86 }); }
  const AP = reg(INT, W.layer(-0.32, { cap: 10, page: 2, dynamic: true }));
  const APX = 68.6, apprentice = new Fig(W, AP, ['ea0', 'ea1', 'ea2', 'ea3', 'ea4', 'ea5'], APX, YK(2) - 0.02, { xf: 0.2, bright: 0.95, s: 1.07 });
  const APP = { st: 'oil', t: 0, waved: false, jud: 0 };
  W.ticks.push((S, dt, T) => {
    if (ST.phase !== 'in') return;
    APP.t += dt; apprentice.step(dt);
    const jud = (NEST.jud || 0) > 0.9 ? 1 : 0; if (jud && !APP.jud && abs(S.py - YK(2)) < 7 && APP.st !== 'rest') { APP.st = 'startle'; APP.t = 0; } APP.jud = jud;
    if (APP.st === 'oil') { apprentice.set(frac(T / 2.8) < 0.55 ? 0 : 1);
      if (!APP.waved && abs(S.py - YK(2)) < 1.4 && abs(S.px - APX) < 5.2) { APP.waved = true; APP.st = 'wave'; APP.t = 0; notice(S, APX, 1.8, 1.2); say('Grandpa worked up here one summer as a boy, oiling the wheels. He says the whole tower breathes with the pendulum.', 9); }
      if (ST.freed && S.py > YK(3) + 2) { APP.st = 'rest'; } }
    else if (APP.st === 'wave') { apprentice.set(2); if (APP.t > 2.0) APP.st = 'oil'; }
    else if (APP.st === 'startle') { apprentice.set(APP.t < 0.85 ? 3 : 4); apprentice.place(APX, YK(2) - 0.02 + 0.08 * sin(PI * clamp(APP.t / 0.4, 0, 1))); if (APP.t > 2.6) APP.st = 'oil'; }
    else apprentice.set(5);
  });

  // ---- people and animals inside: the clockmaker, the tower cat, pigeons on the beams
  // (he stands past the foot of the stairs, off the walking line: the pair turn up the flight before they reach him, so nobody passes through anybody)
  const MKX = 68.45, MKZ = -0.3;
  const NP = reg(INT, W.layer(-0.4, { cap: 60, dynamic: true }));
  const maker = new Fig(W, NP, ['mk0', 'mk1', 'mk2', 'mk3', 'mk4', 'mk5', 'mb1', 'mb2', 'mb5'], MKX, -0.03, { flip: true, xf: 0.3 });
  const mSp = reg(INT, W.keep(new Sprites(null, 1, true, null))); W.add(mSp.mesh); mSp.add({ u0: 0, v0: 0, u1: 1, v1: 1, aspect: (MF[1] - MF[0]) / (MF[3] - MF[2]) }, MKX, 0, MKZ, MF[3] - MF[2], { alpha: 0, mode: 3 }); mSp.mesh.renderOrder = FL.s.mesh.renderOrder + 0.5;   // (over the floor and the stair painting behind him, under the walkers)
  const GLY = reg(INT, W.layer(-0.38, { cap: 2, dynamic: true }));
  const GEAR = { i: GLY.put('bt0', MKX - 0.4, 1.12, 0.17, { ax: 0.5, ay: 0.5, root: 0, alpha: 0, bright: 1.55 }), st: 0, x: 0, y: 0, a: 0, vx: 0, vy: 0, t: 0, flat: 0 };
  const M3 = { gd: null, pose: 'examine' }, MP = ['examine', 'startle', 'laugh', 'idle', 'offer', 'point', 'wave', 'examine', 'idle'];
  { const mset = maker.set.bind(maker); maker.set = (k) => { mset(k); M3.pose = MP[k] || 'idle'; }; }
  loadMaker(W).then((r) => { if (!r || W.disposed) return; try { const Cls = makerClass(r.C3); M3.gd = new Cls(r.src); mSp.mat.uniforms.uTex.value = M3.gd.tex; W.keep({ dispose: () => M3.gd && M3.gd.dispose() });
    maker.alpha(0); if (maker.sh) { NP.s.look(maker.sh[0], 0.42); NP.s.look(maker.sh[1], 0.42); } } catch (e) { console.warn('clock: maker failed', e); } });
  // (his hand is 1.3 m back; the gear is drawn nearer, so it goes where his hand is seen: along the ray from the camera)
  const MKS = 1.1, mHand = () => { const h = M3.gd ? [MKX - M3.gd.hand[0] * MKS, M3.gd.hand[1] * MKS] : [MKX - 0.37, 1.01], c = W.gfx.cam.position, k = (c.z + 0.38) / (c.z - MKZ); return [c.x + (h[0] - c.x) * k + 0.08, c.y + (h[1] - c.y) * k + 0.12]; };   // (+ the palm's centre, measured on a magnified give)
  const CAT = { f: new Fig(W, NP, ['ct0', 'ct1', 'ct2', 'ct3', 'ct6', 'ct4', 'ct5', 'ct7'], XS + 0.62, YK(1) - 0.02, { flip: true, xf: 0.14, bright: 1.12 }), st: 0, t: 0, x: XS + 0.62, seg: 0, s: 0 };   // (owner r14: on the open boards past the flight's foot, not against its stringer)
  const NEST = { i: NP.put('bt3', FLY.x - 0.08, FLY.y + 0.02, 0.32, { ax: 0.5, ay: 0.5, root: 0 }), st: 0, x: FLY.x - 0.08, y: FLY.y + 0.02, t: 0 };
  const PERCH = { x0: 66.0, x1: 67.3, y: Y3 + 2.02 };
  BF.put('fr1', (PERCH.x0 - 0.3 + XS + 1.05) / 2, PERCH.y - 0.12, 0.3, { w: XS + 1.05 - PERCH.x0 + 0.3, ax: 0.5, ay: 0.5, root: 0 });   // the perch: an iron bar out from the post
  const PGI = reg(INT, W.layer(-0.85, { cap: 30, dynamic: true }));
  const nestPig = new Pigeon(W, PGI, NEST.x + 0.05, NEST.y + 0.06, { range: [NEST.x, NEST.x + 0.1], peck: 0 }); nestPig.pose('pg4');
  const beamY = DIALY + 1.35 + 0.2, topPigs = [];
  for (const x of [67.0, 67.7, 68.9, 71.4, 72.3, 73.4]) topPigs.push(new Pigeon(W, PGI, x, beamY, { range: [66.6, 73.8], peck: 0.05 }));
  for (const x of [BELLX - 1.6, BELLX - 1.0, BELLX + 1.4]) topPigs.push(new Pigeon(W, PGI, x, BELLY + 0.66, { range: [BELLX - 2.1, BELLX + 2.1], peck: 0.05 }));
  const deckPigs = []; for (const x of [STRIKEX + 1.4, STRIKEX + 1.9, STRIKEX + 2.6, STRIKEX + 3.1, STRIKEX - 2.2, STRIKEX - 1.6]) { const p = new Pigeon(W, PGI, x, Y5 + 0.08, { range: [x - 0.4, x + 0.4], peck: 0.45 }); deckPigs.push(p); }
  W.ticks.push((S, dt, T) => { if (ST.phase === 'in' && ST.seg >= TOWER1 - 1) for (const p of deckPigs) { if (p.st === 'idle' && ST.seg === TOWER1 && (abs(p.x - S.px) < 0.65 || abs(p.x - S.dog.x) < 0.65)) { p.range = [p.x - 1.4, p.x + 1.4]; p.scare({ dir: Math.sign(p.x - (abs(p.x - S.px) < 0.65 ? S.px : S.dog.x)) || 1 }); } p.tick(dt, T); } });
  const PGF = reg(INT, W.layer(-0.6, { cap: 20, dynamic: true })), louvre = [];
  const rimY = (x) => DIALY + Math.sqrt(Math.max(0, (DIALR - 0.05) ** 2 - (x - DIALX) ** 2));
  for (let i = 0; i < 11; i++) { const x = DIALX + (i - 5) * 0.42 + rnd(-0.12, 0.12), p = new Pigeon(W, PGF, x, rimY(x), { peck: 0.05, range: [x - 0.25, x + 0.25], yAt: rimY }); p.z = -0.6 - R() * 0.8; PGF.s.aPos[p.i * 3 + 2] = p.z; louvre.push(p); }
  W.ticks.push((S, dt, T) => { if (ST.phase === 'in') for (const p of louvre) p.tick(dt, T); });
  for (const x of [63.4, 64.75, 66.8]) topPigs.push(new Pigeon(W, PGI, x, YK(4) + 0.12, { range: [61.4, 68.4], peck: x === 64.75 ? 0.65 : 0.3 }));
  const PFL = reg(INT, W.layer(-0.5, { cap: 30, dynamic: true })), flock = [];
  for (let i = 0; i < 28; i++) { const src = i % 3, x = src === 0 ? rnd(BELLX - 2.0, BELLX + 2.0) : src === 1 ? rnd(66.6, 73.6) : rnd(DIALX - 2.4, DIALX + 2.4),
      y = src === 0 ? BELLY + 0.66 : src === 1 ? beamY : rimY(x) + 0.05, p = new Pigeon(W, PFL, x, y, { peck: 0 });
    p.st = 'still'; PFL.s.look(p.i, 0); p.sx = x; p.sy = y; p.src = src; flock.push(p); }
  W.ticks.push((S, dt, T) => { if (ST.phase !== 'in') return; for (const p of flock) { if (p.d !== undefined) { p.d -= dt; if (p.d <= 0) { p.d = undefined; p.st = 'idle'; p.x = p.sx; p.y = p.sy; p.z = -0.5 - R() * 0.6; PFL.s.move(p.i, p.x, p.y, p.z); PFL.s.look(p.i, 1);
      p.scare({ away: true, dir: p.x < STRIKEX + 1 ? -1 : 1, k: 0.4 + R() * 0.5, vz: 0.8 + R() * 2.4 }); p.vy = -(0.9 + R() * 1.6); p.t = -1.2; } } p.tick(dt, T); } });
  await W.breathe();

  // ================================================================ the walkers, and what is drawn over them
  { const LV = reg(EXT, W.layer(-1.4, { cap: 110 })); const lv = ['xleaf0', 'xleaf1', 'xleaf2', 'xleaf3'];
    for (let i = 0; i < 100; i++) { const x = rnd(-2, 58), z = rnd(-3.2, 7.5); if (abs(z) < 0.5 && R() < 0.7) continue; LV.put(lv[i % 4], x, sqG(x) + 0.01, 0.11, { ax: 0.5, ay: 0.2, rot: rnd(-1.4, 1.4), root: 0, dz: z + 1.4, bright: 0.8 + R() * 0.2, alpha: 0.9 }); } }
  W.actors({});
  const GH = reg(INT, W.layer(0.5, { cap: 2, dynamic: true })); GH.put('bt0', 0, -99, 0.2, { ax: 0.5, ay: 0.5, root: 0, alpha: 0, bright: 1.55 });   // (bright brass: it reads against the big wheel behind)
  W.ticks.push(() => { const inH = ST.phase === 'in' && GEAR.st >= 1 && GEAR.st <= 4; if (inH !== GEAR.inH) { GEAR.inH = inH; const a = inH ? GLY : GH, b = inH ? GH : GLY, i = GEAR.i;
      b.s.aPos.set(a.s.aPos.slice(i * 3, i * 3 + 3), i * 3); b.s.at[0].needsUpdate = true; b.s.look(i, inH || GEAR.st === 5 ? 1 : 0); a.s.look(i, 0); } });
  { const LP = reg(EXT, W.layer(1.2, { cap: 36, page: 5 }));
    for (const [x, z, n] of [[7.4, 4.3, 'sp8f'], [19.6, 4.6, 'sp8f'], [44.2, 4.3, 'sp8f'], [27.6, 4.3, 'sp8n'], [31.0, 6.6, 'sp8n'], [12.8, 6.9, 'sp8n'], [38.6, 6.2, 'sp8n']]) LP.put(n, x, sqG(x) - 0.03, 0.27, { w: 2.1, ax: 0.5, ay: 0.3, root: 0, alpha: 0.92, dz: z });
    // (owner r14: parked against the crates' left side, on their ground line and at their depth, its basket to them; the flower box clear of it)
    LP.put('sp4', 22.52, sqG(22.52) - 0.04, 1.0, { root: 0.03, contact: 0.95, contactA: 0.6, gy: sqG(22.52) + 0.02, dz: 7.15, rot: -0.045, bright: 0.84 });
    for (const x of [12.2, 35.8, 47.4]) LP.put('sp7', x, sqG(x) - 0.02, 0.17, { w: 1.0, ax: 0.5, ay: 0.3, root: 0, dz: 3.3 });
    for (const x of [3.2, 10.8, 20.2, 29.2, 33.8, 43.6, 52.6]) LP.put('sp5', x, sqG(x) - 0.05, 0.62, { root: 0.04, contact: 0.7, gy: sqG(x) + 0.02, dz: 5.8, sway: 0.015, bright: 0.86 }); }
  { const NL = reg(EXT, W.layer(1.25, { cap: 12, page: 3 })), N2 = reg(EXT, W.layer(1.25, { cap: 12, page: 2 }));   // the near cobbles: crates, sacks, a coil of rope
    for (const [x, z, h, f] of [[23.9, 7.1, 1.2, false], [45.7, 6.5, 1.15, true], [8.2, 7.4, 1.05, true]]) NL.put('pr7', x, sqG(x) - 0.04, h, { root: 0.04, contact: 0.9, gy: sqG(x) + 0.03, dz: z, flip: f, bright: 0.8 });
    for (const [x, n, z, h] of [[12.1, 'ep4', 6.6, 0.6], [34.8, 'ep3', 6.0, 0.34], [29.6, 'ep4', 7.4, 0.55]]) N2.put(n, x, sqG(x) - 0.03, h, { root: 0.03, contact: 0.85, gy: sqG(x) + 0.03, dz: z, bright: 0.8 }); }
  W.puffs(['mote', 'mote'], 60);
  // dust in the lamplight, and the pigeons' feathers at the strike
  const dust = reg(INT, W.particles({ n: 70, kind: 0, box: [26, 14, 6], y0: 1.2, z0: -1.2, vel: [0.04, 0.03], wob: [0.18, 0.12, 0.25], size: [0.02, 0.05], col: [1, 0.86, 0.6], alpha: 0.5, tw: 0.6, twAmt: 0.5, seed: 23 }));
  const FALL = reg(INT, W.layer(0.4, { cap: 50, page: 3, dynamic: true }));
  const falls = []; for (let i = 0; i < 50; i++) falls.push({ i: FALL.put('mote3', 0, -99, 0.05, { ax: 0.5, ay: 0.5, alpha: 0 }), life: 9, max: 1 });
  const dustFall = (x0, x1, y, n) => { for (let k = 0; k < n; k++) { const p = falls[(dustFall.k = ((dustFall.k || 0) + 1) % falls.length)]; p.x = rnd(x0, x1); p.y = y - rnd(0, 1.5); p.vy = -rnd(0.3, 0.8); p.vx = rnd(-0.12, 0.12); p.life = 0; p.max = rnd(2.5, 4.5); p.s = rnd(0.06, 0.13); } };
  W.ticks.push((S, dt, T) => { for (const p of falls) { if (p.life >= p.max) continue; p.life += dt; p.vy -= dt * 0.25; p.x += (p.vx + sin(T * 2 + p.s * 90) * 0.08) * dt; p.y += p.vy * dt; const u = p.life / p.max; FALL.s.move(p.i, p.x, p.y); FALL.s.size(p.i, p.s, p.s); FALL.s.look(p.i, u >= 1 ? 0 : 0.55 * Math.min(1, u * 6) * (1 - u)); } });
  // the square's soft blossoms at the lens are left out; the doorway's warm spill on the cobbles
  const SP = reg(EXT, W.layer(0.3, { cap: 4, page: 5, dynamic: true }));
  const doorSpill = SP.put('glowA5', D.x0 + D.w / 2, 0.15, 2.6, { w: 4.2, ax: 0.5, ay: 0.5, mode: 1, alpha: 0 });

  // ================================================================ visibility: outside or inside
  const show = () => { const inT = ST.phase === 'in'; for (const m of INT) m.visible = inT; for (const m of EXT) m.visible = !inT; if (W.bd) W.bd.mesh.visible = !inT; W.sky.mesh.visible = !inT; };
  show();

  // ================================================================ the path's rules (main.js hooks)
  let S0 = null;
  function routeS(i, x) { const g = SEGS[i]; return g.s0 + (x - g.a) * g.dir; }
  function atS(s) { for (let i = TOWER0; i <= TOWER1; i++) { const g = SEGS[i]; if (s <= g.s0 + g.L || i === TOWER1) return [i, g.a + clamp(s - g.s0, 0, g.L) * g.dir]; } return [TOWER0, SEGS[TOWER0].a]; }
  W.bar = (S, nx) => {
    S0 = S; if (ST.cut) return S.px;
    const g = SEGS[ST.seg], u = (nx - g.a) * g.dir;
    if (ST.phase === 'out') {
      if (nx > DOOR - 0.25) { if (!ST.doorOpen) openDoor(S); return Math.min(nx, DOOR - (ST.doorU > 0.8 ? 0 : 0.25)); }
      // (the lamplighter's hand-over: she waits a good step off him until the lamp is lit; they never overlap)
      if (POLE.st >= 3 && (POLE.st < 4 || POLE.t < 2.6) && S.px <= LLX - 1.25 && nx > LLX - 1.25) return Math.max(S.px, LLX - 1.25);
      return nx; }
    // (owner r14: the gear slipped as they came in, easy to miss. It waits until the camera has settled inside; until it drops, the walker
    // stops a few steps short of the clockmaker)
    if (ST.seg === TOWER0 && GEAR.st === 0 && nx > MKX - 4.0) return Math.max(Math.min(S.px, MKX - 4.0), Math.min(nx, MKX - 4.0));
    // (carrying the clockmaker's gear: at the foot of the stairs she gives it back before she climbs, prompt or no prompt)
    if (ST.seg === TOWER0 && (GEAR.st === 3 || GEAR.st === 4) && nx > XS - 0.2) { if (GEAR.st === 4 && !(S.busy > 0)) { touch(S, MKX, { busy: 1.6, reach: 1.2, look: 3 }); GEAR.st = 5; GEAR.t = 0; } return Math.max(Math.min(S.px, XS - 0.2), Math.min(nx, XS - 0.2)); }
    if (u > g.L) { if (ST.seg < TOWER1) ST.seg++; return g.b; }
    if (u < 0) { if (ST.seg > TOWER0) ST.seg--; return g.a; }
    return nx;
  };
  // (owner r14: going up a flight took the arrow pointing away from it. Now Up / W always climb and Down / S always go down; on a flight
  // the arrow in the stair's own direction climbs and the other goes down; on a gallery left and right are left and right. A key keeps the
  // meaning it had when it was pressed while it stays held, so holding one key walks on round a landing instead of turning back on it)
  W.routeWant = (S, want, inp, keys) => {
    const g = SEGS[ST.seg]; if (!g || !g.inTower) { ST.hk = {}; return want; }
    const H = ST.hk || (ST.hk = {});
    for (const k of ['r', 'l']) { if (!inp[k]) H[k] = undefined; else if (H[k] === undefined) H[k] = (k === 'r' ? 1 : -1) * g.dir; }
    if (S.pet > 0 || S.busy > 0) return 0;
    const f = (keys.ArrowUp || keys.KeyW ? 1 : 0) - (keys.ArrowDown || keys.KeyS ? 1 : 0) + (inp.r ? H.r : 0) + (inp.l ? H.l : 0);
    return Math.sign(f) * g.dir;
  };
  W.speedK = (S) => { const g = SEGS[ST.seg]; if (g.kind === 'flight') return ST.tune.sp; if (ST.seg === TOWER1 && ST.strike > 0 && !ST.struck) return 0.3; return 1; };
  const camSteps = (dx) => { const g = SEGS[ST.seg], x = S0.px + dx; if (g.kind !== 'flight') return treadH(g, x) - S0.py; const t = treadH(g, x), b = lerp(t, g.y0(x), ST.tune.bl); return (ST.tune.as ? Math.max(t, b) : b) - S0.py; };   // (owner r14: a subtler step-up)
  ST.tune = { sp: 0.5, bl: 0.55, hu: 0, dt: 0.85, as: 1, sl: 0.5 };   // (the stair walk: speed on a flight, how far the feet's tread heights ease toward the slope)
  W.camIn = { steps: null };
  W.dogIn = null;

  // ================================================================ sound
  const SND = clockSound(); W.keep({ dispose: () => { SND.stop(); { const h = document.getElementById('hint'); if (h && /climbs/.test(h.textContent)) h.style.opacity = 0; } document.body.classList.remove('capshade'); document.body.classList.remove('ckprompt'); if (S0) { S0.capTop = false; S0.charBright = 1; } } });
  const sfx = SND.sfx;

  // ================================================================ the master clock: the pendulum's beat drives every wheel
  const BEAT = 2.0, PA = 0.07, RAD = 0.08;   // a beat (s); the pendulum's swing (rad); what a ratio-1 wheel turns in a beat
  const CK = { t: 0.37, n: -1, strikeV: 0, strikeA: 0 };
  const goingM = (t) => { const n = Math.floor(t / BEAT), u = t / BEAT - n, v = clamp(u / 0.18, 0, 1); return n + 0.22 * u + 0.78 * (1 - (1 - v) * (1 - v) * (1 - v)) - 0.045 * sin(PI * clamp((u - 0.1) / 0.26, 0, 1)); };
  const escM = (t) => { const n = Math.floor(t / BEAT), u = t / BEAT - n, v = clamp(u / 0.07, 0, 1); return n + sm(v) - 0.06 * sin(PI * clamp((u - 0.05) / 0.2, 0, 1)) * (1 - u); };
  let mT = 0;
  W.ticks.push((S, dt, T) => {
    S0 = S; SND.init();
    CK.t += dt; const n = Math.floor(CK.t / BEAT);
    const Mg = goingM(CK.t) * RAD, Me = escM(CK.t) * (PI / 26) / 2.4; CK.Mg = Mg;
    CK.strikeA += CK.strikeV * dt;
    for (const g of GEARS) { const M = g.train === 'strike' ? CK.strikeA : g.train === 'esc' ? Me : Mg; g.L.s.rot(g.i, g.a0 + g.ratio * M); }
    // a jammed fly: the strike train strains against the nest now and then, a judder
    if (NEST.st === 0 && ST.phase === 'in' && !ST.strike) { NEST.jt = (NEST.jt || 6) - dt; if (NEST.jt < 0 && abs(S.py - Y3) < 4) { NEST.jt = 7 + R() * 3; NEST.jud = 1; sfx('ck_jam', { g: 0.45 }); nestPig.pose('pg5'); } }
    if (NEST.jud > 0) { NEST.jud = Math.max(0, NEST.jud - dt * 0.9); const j = sin(NEST.jud * 40) * 0.05 * NEST.jud; for (const g of [...strikeG, ...flyG]) g.L.s.rot(g.i, g.a0 + g.ratio * (CK.strikeA + j)); }
    // the pendulum swings, the anchor rocks with it; a tick at each end of the swing
    const th = PA * cos(PI * CK.t / BEAT);
    MV.s.rot(PEND.rod, th); MV.s.move(PEND.bob, PIV.x + sin(th) * PEND.len, PIV.y - cos(th) * PEND.len); MV.s.rot(PEND.bob, th);
    MV.s.rot(ANCH, th * 0.9);
    if (n !== CK.n) { CK.n = n; if (ST.phase === 'in' && S.state === 'play') { const d = Math.hypot(S.px - PIV.x, S.py - PIV.y); sfx(n % 2 ? 'ck_tock' : 'ck_tick', { g: clamp(0.3 + 0.9 * Math.exp(-d / 7), 0, 1.1), pan: clamp((PIV.x - S.px) / 10, -0.6, 0.6) }); }
      // the minute hand: a small jump on each beat while the walker comes up to the face, then the last one to the hour
      if (ST.phase === 'in') { const top = ST.seg >= TOWER1 - 1; HANDS.mT = ST.strike ? 60 : top ? Math.min(59.6, HANDS.mT + 0.25) : 57.5 + 0.15 * (ST.seg - TOWER0) / (TOWER1 - TOWER0); }
      mT = 0; }
    mT += dt;
    // the hands (seen from inside, the clock turns backwards): a jerk forward on the beat with a little bounce
    HANDS.m = lerp(HANDS.m, HANDS.mT, ease(dt, 14)) ; const bo = 0.008 * Math.exp(-mT * 9) * sin(mT * 40);
    DL.s.rot(HANDS.min, PI / 2 + (HANDS.m / 60) * TAU + bo); DL.s.rot(HANDS.hr, PI / 2 + ((5 + HANDS.m / 60) / 12) * TAU + bo * 0.3);
    // the weights' chains (the links move with the weight) and the pulleys
    for (const w of weights) {
      w.y -= w.v * dt * (w.n === 'mc3' && ST.strike ? 400 : 1);
      if (w.y < 0.3) w.y = 0.3;
      WT.s.move(w.i, w.x, w.y);
      const y0 = w.y + w.h * 0.96; w.links.forEach((id, i) => { const y = y0 + i * CH * 0.92; WT.s.move(id, w.x, y); WT.s.look(id, y + CH > w.top ? 0 : 1); });
      WT.s.rot(w.pul, -w.y / 0.25);
    }
    { const v = ST.strike && !ST.struckEnd ? 1 : 0; TOPCH.off = (TOPCH.off || 0) + CK.strikeV * 0.12 * dt; const k = frac(TOPCH.off / (CH * 0.92)) * CH * 0.92; TOPCH.links.forEach((id, i) => { const y = TOPCH.top - 0.25 - i * CH * 0.92 + k; BL.s.move(id, TOPCH.x, y); BL.s.look(id, y > TOPCH.top - 0.2 ? 0 : 1); }); GT.s.rot(TOPCH.pul, -TOPCH.off / 0.3); void v; }
    // the lanterns sway on their hooks, the lamp flames breathe
    for (const l of lanterns) { l.v += (-14 * l.a - 0.8 * l.v) * dt + (C.shake > 0.1 ? (R() - 0.5) * C.shake * 0.6 : 0); l.a += l.v * dt; const a = l.a + 0.025 * sin(T * 0.9 + l.ph); LN.s.rot(l.i, a); const fl = 0.85 + 0.15 * sin(T * 9 + l.ph) * sin(T * 3.7 + l.ph); LNG.s.move(l.g, l.x + sin(a) * 0.34, l.y + 0.34 - cos(a) * 0.34); LNG.s.look(l.g, 0.3 * fl); }
    for (const b of beams) BM.s.look(b.i, b.a * (0.75 + 0.25 * sin(T * 0.21 + b.ph)));
  });

  // ================================================================ the square: the people's small lives
  W.ticks.push((S, dt, T) => {
    for (const f of W._ckFigs) f.step(dt);
    if (ST.phase !== 'out') return;
    for (const p of pigs) p.tick(dt, T);
    lady.set(frac(T / 3.6) < 0.4 ? 0 : 1);
    if (frac(T / 3.6) < 0.05 && (lady.tossT || 0) < T - 1) { lady.tossT = T; for (const p of pigs) if (p.group === 14.6 && p.st === 'idle' && R() < 0.5) { p.face = Math.sign(13.6 - p.x) || 1; p.pose('pg1'); p.t = 0; p.nx = 0.5; } }
    fiddler.set(frac(T / 1.04) < 0.5 ? 0 : 1);
    couple.set(frac(T / 7.3) < 0.3 ? 1 : 0); roaster.set(abs(S.px - 10.7) < 3.2 ? 0 : (frac(T / 2.6) < 0.5 ? 1 : 1));
    seller.set(abs(S.px - 42.0) < 3.4 ? 1 : 0);
    for (const w of walkers) {
      // stepping: the figure moves only while the near foot swings (the first 70 % of each step), so the planted foot never slides far
      w.ph = (w.ph || 0) + abs(w.v) * dt / w.stride; const u = frac(w.ph), k = Math.floor(w.ph) % 2;
      w.x += w.v * dt * (u < 0.7 ? 1.3 : 0.3);
      if (w.x > w.x1) w.x = w.x0; if (w.x < w.x0) w.x = w.x1;
      w.f.set(k); w.f.place(w.x, sqG(w.x) + sin(PI * u) * 0.025, w.v < 0 ? -1 : 1);
      const e = Math.min(w.x - w.x0, w.x1 - w.x); w.f.alpha(clamp(e / 2.5, 0, 1));
    }
    // pigeons scatter from Moss and the walker, then settle again
    for (const p of pigs) { if (p.st !== 'idle' && p.st !== 'hop') continue; const dd = Math.min(abs(p.x - S.dog.x) * (S.dog.speed > 1.5 ? 0.6 : 1.2), abs(p.x - S.px) * 1.6); if (dd < 1.1) { p.scare({ dir: Math.sign(p.x - S.dog.x) || 1 }); if (R() < 0.5) sfx('ck_pigeons', { g: 0.25, pan: clamp((p.x - S.px) / 8, -0.7, 0.7), rate: 1.1 }); } }
    // the sounds of the square: the fountain and voices; the violin by the fiddler; the lamps breathe
    if (SND.beds) { SND.beds.sq.set(1.4, 0, 16000, 0.4); const dv = abs(S.px - 27.3); SND.beds.vi.set(1.4 * Math.exp(-dv / 9), clamp((27.3 - S.px) / 12, -0.8, 0.8), 9000, 0.3); SND.beds.ins.set(0, 0, 4000, 0.4); }
    lamps.forEach((l, i) => { LG.s.look(lampGlow[i], l.on * (0.3 + 0.04 * sin(T * 7 + i))); LG.s.look(lampPool[i], l.on * (0.2 + 0.02 * sin(T * 7 + i))); });
    for (const g of winGlow) HG.s.look(g, 0.15 + 0.03 * sin(T * 0.7 + g));
  });

  // ================================================================ moments
  W.ticks.push(() => document.body.classList.toggle('ckprompt', ST.phase === 'in'));
  W.ticks.push((S) => { if (ST.phase === 'in' && S.storyT > -30 && S.storyT <= 0) { document.getElementById('story').style.opacity = 0; S.storyT = -99; }
    if (ST.pointCap !== undefined && ST.seg > TOWER0 + 1 - 1 && ST.seg !== TOWER0 && S.t - ST.pointCap > 2.5) { ST.pointCap = undefined; if (S.storyT > -30) { document.getElementById('story').style.opacity = 0; S.storyT = -99; } }   // (the point's line leaves with the pair as they climb: it sat over the keeper's boy)
    if (ST.struck && ST.closeT !== undefined && S.t - ST.closeT > 6.8 && S.px > END - 2.5 && S.storyT > -30) { document.getElementById('story').style.opacity = 0; S.storyT = -99; } });
  const say = (t, d = 8) => { const el = document.getElementById('story'); el.textContent = t; el.style.opacity = 1; if (S0) { S0.storyT = d; S0.storyX = S0.px; } audio.chime(); };
  const hint = (t, d) => { const el = document.getElementById('hint'); el.textContent = t; el.style.opacity = 0.85; ST.hintT = d; };
  const TOUCH = typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches;
  const timers = []; const after = (t, f) => timers.push({ t, f });
  const handAt = (S) => { const c = W.camper, hd = (c && c.hand) || [0.32, 1.0]; return [S.px + hd[0] * S.facing, S.py + hd[1]]; };
  const onSeg = (kind, k) => { const g = SEGS[ST.seg]; return g && g.kind === kind && g.k === k; };

  // ---------------- 1. the lamplighter's pole: the pigeons burst up round him, he starts, his pole clatters down; pick it up and hand it
  // back, he lights his lamp and tips his cap
  const LLAMP = lamps[2];
  W.ticks.push((S, dt, T) => {
    if (ST.phase !== 'out') return;
    POLE.t += dt;
    // (one pole, the long hooked sprite, from start to end: the painted poses have theirs taken out. Where his hands are, per pose, in the
    // painting's own frame (fractions, unflipped); he faces left)
    const g0 = sqG(LLX) - 0.02, P2 = (n, u, v) => { const h = HT(W, n) * LLS, w = h * W.F(n).aspect, ft = W.man.meta[n].foot; return [LLX + (ft - u) * w, g0 + (1 - v) * h]; };
    const dir = (a) => [cos(a), sin(a)], wrapA = (x) => x - TAU * Math.round(x / TAU);
    const at = (F, a, d) => {
      if (POLE.aP === undefined) POLE.aP = a;
      const da = wrapA(a - POLE.aP), mx = 3.2 * Math.max(dt, 1 / 120); a = POLE.aP + clamp(da, -mx, mx); POLE.aP = a;
      const e = dir(a), gF = sqG(F[0]) + 0.03, room = Math.max(0.02, F[1] - gF);
      if (e[1] > 0.02) d = Math.min(d, room / e[1]);   // (the grip end, below the hand, stays on or above the cobbles)
      if (e[1] < -0.02) d = Math.max(d, 2.4 - room / -e[1]);   // (so does the hook end when it points down)
      PL.s.move(POLE.i, F[0] - d * e[0], F[1] - d * e[1]); PL.s.rot(POLE.i, a); PL.s.look(POLE.i, 1); };
    const Hup = P2('ll2n', 0.757, 0.124), Bup = P2('ll2n', 0.472, 0.988), aUp = Math.atan2(Hup[1] - Bup[1], Hup[0] - Bup[0]);
    const Lh = P2('ll3', 0.905, 0.593), F4 = P2('ll4n', 0.782, 0.467), F5 = P2('ll5n', 0.818, 0.466), HP = [Hup, Lh, F4, F5];
    // (where his holding hand is drawn right now: between two poses it moves with their crossfade, so the pole never snaps away from it)
    const handNow = () => { const k = lit.k, f = lit.from; if (f < 0 || f === k || lit.u >= 1) return HP[k]; const w = sm(clamp(lit.u, 0, 1)); return [lerp(HP[f][0], HP[k][0], w), lerp(HP[f][1], HP[k][1], w)]; }, aHold = PI / 2 + 0.08, dHold = (F4[1] - g0 - 0.06) / sin(aHold);
    if (POLE.st === 0) {   // reaching up, trying for the wick
      lit.set(0); PL.s.move(POLE.i, Bup[0], Bup[1] + 0.03); PL.s.rot(POLE.i, aUp); PL.s.look(POLE.i, 1); POLE.aP = aUp;
      if (S.px > LLX - 7.4) { POLE.st = 1; POLE.t = 0; for (const p of pigs) if (p.group === 33.6) p.scare({ dir: 1, k: 1.3 }); sfx('ck_pigeons', { g: 0.6, pan: 0.2 }); notice(S, LLX + 1, 2.5, 2.5); }
    } else if (POLE.st === 1) {   // the start; the pole topples over its foot toward the cobbles and clatters down
      if (POLE.t > 0.2) lit.set(1);
      const u = clamp((POLE.t - 0.15) / 0.8, 0, 1), bx = Bup[0];
      PL.s.look(POLE.i, 1); PL.s.move(POLE.i, bx, sqG(bx) + 0.03); PL.s.rot(POLE.i, lerp(aUp, PI - 0.04, u * u) + (u >= 1 ? 0.02 * sin(POLE.t * 30) * Math.exp(-(POLE.t - 0.95) * 8) : 0)); POLE.aP = PI - 0.04;
      if (u >= 1 && !POLE.clat) { POLE.clat = true; sfx('ck_pole', { g: 0.7, pan: clamp((bx - S.px) / 8, -0.6, 0.6) }); S.dogAlert = 2; }
      if (POLE.t > 1.2) { POLE.st = 2; POLE.x = bx; }
    } else if (POLE.st === 3) {   // lifted where the hand took it, carried angled back over the shoulder; held out along a line to his open
      // hand, he closes on it, the camper lets go, and he stands it up beside him: always held by one of them
      const hd = handAt(S), bx = POLE.x;
      if (POLE.u === undefined) POLE.u = clamp(bx - hd[0], 0.35, 1.8);   // how far along from its grip end the hand took hold
      const lift = sm(clamp(POLE.t / 0.45, 0, 1)), thC = PI - 0.55;
      if (POLE.t < 1.3) { const th = lerp(PI - 0.04, thC, lift), hx = lerp(bx - POLE.u, hd[0], lift), hy = lerp(sqG(bx) + 0.03, hd[1], lift); at([hx, hy], th, POLE.u); }
      else if (POLE.t < 1.8) {   // held out to him grip end first, still sloped back over her shoulder: its foot comes to his open hand
        lit.set(1); const k = sm(clamp((POLE.t - 1.3) / 0.45, 0, 1)), a = lerp(thC, 2.3, k);
        if (!POLE.A0) POLE.A0 = [hd[0] - POLE.u * cos(thC), hd[1] - POLE.u * sin(thC)];
        at([lerp(POLE.A0[0], Lh[0], k), lerp(POLE.A0[1], Lh[1], k)], a, 0); POLE.aL = a; }
      else {   // his fist on its foot: he stands it up, his grip sliding up to its middle, the long part rising away from his face
        lit.set(2); const k = sm(clamp((POLE.t - 1.85) / 0.6, 0, 1)), F = handNow();
        at(F, POLE.aL + wrapA(aHold - POLE.aL) * k, dHold * k); }
      if (POLE.t >= 2.5) { POLE.st = 4; POLE.t = 0; lit.set(2); }
    } else if (POLE.st === 4) {   // he raises it to the lamp head in both hands; the wick takes as the hook touches it; down again; he tips his cap
      const tip = [LLAMP.x + 0.02, LLAMP.y - 0.2], aT = Math.atan2(tip[1] - Hup[1], tip[0] - Hup[0]), Lp = 2.4, dT = Lp - Math.hypot(tip[0] - Hup[0], tip[1] - Hup[1]);
      const up = sm(clamp((POLE.t - 0.15) / 0.95, 0, 1)) * (1 - sm(clamp((POLE.t - 1.9) / 0.6, 0, 1)));
      lit.set(POLE.t < 0.1 || POLE.t > 2.45 ? (POLE.t > 2.9 ? 3 : 2) : 0);
      const F = handNow();
      at(F, lerp(aHold, aT, up), lerp(dHold, dT, up));
      if (POLE.t > 1.1 && !LLAMP.on) { LLAMP.on = 1; PR.s.look(LLAMP.a, 0); PR.s.look(LLAMP.b, 1); lampLights[2].i = 1.1; sfx('ck_lamp', { g: 0.9 }); W.puff(LLAMP.x, LLAMP.y + 0.1, { n: 4, name: 'mote', size: 0.12, up: 0.3, life: 0.8, alpha: 0.5 }); }
      if (POLE.t > 5.0) { lit.set(2); POLE.st = 5; }
    } else if (POLE.st === 5) { at(handNow(), aHold, dHold); }
    if (LLAMP.on && LLAMP.on < 1) LLAMP.on = 1;
  });
  W.interact({ x: () => (POLE.st === 2 ? POLE.x - 1.05 : -999), r: 1.6, hint: 'pick up the pole', when: () => ST.phase === 'out' && POLE.st === 2,
    onAct: (S) => { touch(S, POLE.x - 1.05, { kneel: 1.0, busy: 3.2, reach: 3.1, look: 3 }); POLE.st = 3; POLE.t = -1.0; POLE.u = undefined; after(1.0, () => { S.facing = 1; }); PL.s.look(POLE.i, 1); } });
  // skipped: he picks it up himself once the walker has gone on
  W.ticks.push((S) => { if (ST.phase === 'out' && POLE.st === 2 && S.px > LLX + 4.5) { POLE.st = 4; POLE.t = 0; PL.s.look(POLE.i, 0); lit.set(2); } });
  // (POLE.t starts below 0 for the kneel: the pole waits on the cobbles until the hand is down there)
  W.ticks.push((S) => { if (POLE.st === 3 && POLE.t < 0) { PL.s.move(POLE.i, POLE.x, sqG(POLE.x) + 0.03); PL.s.rot(POLE.i, PI - 0.04); } });

  // ---------------- the door: it swings open as we come to it; we step into the warm dark
  ST.doorU = 0;
  const openDoor = (S) => { ST.doorOpen = true; sfx('ck_door', { g: 0.7 }); notice(S, DOOR, 1.5, 0); };
  W.ticks.push((S, dt) => {
    if (ST.phase !== 'out') return;
    if (ST.doorOpen) ST.doorU = Math.min(1, ST.doorU + dt / 1.1);
    const u = sm(ST.doorU); TL.s.size(dLeafI, D.w * lerp(1, 0.2, u), D.h); TL.s.look(dOpenI, u > 0.02 ? 1 : 0); TL.s.look(dLeafI, 1, lerp(1, 0.62, u));
    SP.s.look(doorSpill, 0.22 * u); doorL.i = 1.1 * u;
    if (ST.doorU >= 1 && S.px > DOOR - 0.15 && !ST.cut) goIn(S);
  });
  const goIn = (S) => {
    ST.cut = true; S.fadeTo = 1; S.fadeRate = 1.6; W.gfx.post.uFadeC.value.set(0.09, 0.05, 0.03);
    after(0.75, () => {
      ST.phase = 'in'; ST.inT = 0; ST.seg = TOWER0; S.px = IX0 + 1.3; S.py = 0; S.vel = 0; S.facing = 1; ST.snap = true; S.dog.x = S.px + 0.9; S.dog.y = 0; DOG.s = routeS(TOWER0, S.dog.x); show();
      ST.cut = false; S.fadeTo = 0; S.fadeRate = 0.9;
      after(2.4, () => { ST.shutT = 0; doorIn.b0 = 0; sfx('ck_door', { g: 0.45, rate: 0.9 }); });
    });
  };

  W.ticks.push((S, dt) => { if (ST.shutT === undefined || ST.shutT > 1) return; ST.shutT += dt / 0.55; const u = sm(clamp(ST.shutT, 0, 1)); DR.s.look(inShut, Math.min(1, u * 1.6)); DR.s.look(inOpen, 1 - sm(clamp((u - 0.35) / 0.65, 0, 1))); });

  // ---------------- 2. the clockmaker's gear: it slips from his fingers, rolls away across the boards; find it and give it back
  const GS = () => (GEAR.st >= 1 && GEAR.st <= 4 ? GH : GLY);
  W.ticks.push((S, dt, T) => {
    if (ST.phase !== 'in') return;
    GEAR.t += dt;
    if (GEAR.st === 0) { maker.set(0); if (S.px > MKX - 4.7 && ST.seg === TOWER0 && (ST.inT || 0) > 3.3) { GEAR.st = 1; GEAR.t = 0; sfx('ck_clink', { g: 0.4, rate: 1.25 }); S.dogAlert = 2.5; { const h = mHand(); GEAR.x = h[0]; GEAR.y = h[1]; } GEAR.vx = -2.3; GEAR.vy = 0.3; GS().s.look(GEAR.i, 1); after(0.12, () => maker.set(1)); notice(S, MKX, 2, 2); S.busy = Math.max(S.busy, 2.8); S.busyX = MKX; S.lockLen = 2.8; } }
    else if (GEAR.st === 1) {   // falls, bounces, rolls on its rim, wobbles down flat
      const r = 0.085;
      if (GEAR.y > r + 0.001 || GEAR.vy > 0) { GEAR.vy -= 9.8 * dt; GEAR.y += GEAR.vy * dt; GEAR.x += GEAR.vx * dt; if (GEAR.y <= r) { GEAR.y = r; if (abs(GEAR.vy) > 0.6) { GEAR.vy = -GEAR.vy * 0.35; sfx('ck_clink', { g: 0.55 }); } else GEAR.vy = 0; } }
      else { GEAR.vx *= 1 - dt * 1.5; GEAR.x += GEAR.vx * dt; }
      GEAR.a -= GEAR.vx * dt / r;
      if (abs(GEAR.vx) < 0.2 && GEAR.y <= r + 0.001) { GEAR.vx *= 1 - dt * 4; GEAR.flat = Math.min(1, GEAR.flat + dt * 2.2); }
      const fl = GEAR.flat, wob = fl > 0 && fl < 1 ? sin(fl * 26) * 0.08 * (1 - fl) : 0;
      GS().s.move(GEAR.i, GEAR.x, lerp(GEAR.y, 0.03, fl)); GS().s.size(GEAR.i, 0.17, 0.17 * lerp(1, 0.32, fl)); GS().s.rot(GEAR.i, GEAR.a * (1 - fl) + wob);
      if (GEAR.t > 1.6) maker.set(4);
      if (fl >= 1) { GEAR.st = 2; GEAR.t = 0; }
    } else if (GEAR.st === 4) {   // still in her hand until she gives it back
      const hd = handAt(S); GS().s.move(GEAR.i, hd[0], hd[1] - 0.01); GS().s.size(GEAR.i, 0.26, 0.26); GS().s.rot(GEAR.i, sin(S.t * 2) * 0.4);
    } else if (GEAR.st === 3) {   // in the camper's hand
      const hd = handAt(S); GS().s.move(GEAR.i, hd[0], hd[1] - 0.01); GS().s.size(GEAR.i, 0.26, 0.26); GS().s.rot(GEAR.i, sin(S.t * 2) * 0.4);
      if (GEAR.t > 1.3) { GEAR.st = 4; GEAR.t = 0; }
    } else if (GEAR.st === 5) {   // across to his palm: he takes it, laughs, gives a thumbs up, then points up the stairs
      const u = clamp(GEAR.t / 0.8, 0, 1), hd = handAt(S); { const mh = mHand(); GS().s.move(GEAR.i, lerp(hd[0], mh[0], sm(u)), lerp(hd[1], mh[1], sm(u)) + sin(PI * u) * 0.12); }
      if (GEAR.t < 0.2) maker.set(4);
      if (u >= 1 && !GEAR.took && GEAR.t > 1.1) { GEAR.took = true; GS().s.look(GEAR.i, 0); maker.set(0); }   // (0.3 s in his closing hand before the swap)
      if (u >= 1 && !GEAR.took) { const mh = mHand(); GS().s.move(GEAR.i, mh[0], mh[1]); }
      if (GEAR.t > 1.7 && GEAR.t < 4.2) maker.set(2);   // (each pose only in its own window: the wave used to override the point every frame)
      if (GEAR.t > 6.9 && !GEAR.sh) { GEAR.sh = true; if (M3.gd) M3.gd.shakeT = 1.3; maker.set(3); }
      if (GEAR.t > 4.2 && !GEAR.pt) { GEAR.pt = true; maker.set(5); notice(S, XS - 2.5, 2, 0); say('He pointed up the stairs and shook his head. The hour bell had been sticking all week.', 5.5); ST.pointCap = S.t; }
      if (GEAR.t > 8.5) { maker.set(7); GEAR.st = 6; }
    }
    // skipped: he picks it up himself when we have climbed away
    if ((GEAR.st === 2 || GEAR.st === 1) && ST.seg > TOWER0 + 1) { GEAR.st = 6; GS().s.look(GEAR.i, 0); maker.set(7); }
  });
  W.interact({ x: () => GEAR.x, r: 1.4, hint: 'pick up the gear', when: () => ST.phase === 'in' && GEAR.st === 2 && ST.seg === TOWER0,
    onAct: (S) => { touch(S, GEAR.x, { kneel: 1.0, busy: 1.4, reach: 1.1 }); after(0.75, () => { GEAR.st = 3; GEAR.t = 0; }); } });
  W.interact({ x: XS - 0.15, r: 0.7, hint: 'give it back', when: () => ST.phase === 'in' && GEAR.st === 4 && ST.seg === TOWER0,
    onAct: (S) => { touch(S, MKX, { busy: 1.6, reach: 1.2, look: 3 }); GEAR.st = 5; GEAR.t = 0; } });

  // Grandpa's carving in the old beam by the face: a hand run over it
  W.interact({ x: BELLX + 1.5, r: 0.9, hint: 'look at the carving', y: Y5 + 1.9, when: () => ST.phase === 'in' && ST.seg === TOWER1 && !ST.strike && !ST.carved,
    onAct: (S) => { ST.carved = true; touch(S, BELLX + 1.85, { busy: 2.8, reach: 2.6, look: 2.6 }); S.dogAlert = 1.5;
      after(0.6, () => say('Cut into the post by the bell, small and crooked: two letters and a heart. Grandpa was fourteen that summer.', 7)); } });
  // the clockmaker comes up the last flight while the hour strikes, and tips his cap to them once it is done
  // (placed at the stair head while the close-up cannot see it; as the camera pulls back he steps in from the edge, a little bob in each step)
  W.ticks.push(() => { if (ST.strike && ST.strikeT > 4.6 && !M3.up) { M3.up = true; M3.x = 60.15; M3.y = Y5; M3.face = 1; maker.set(3); maker.place(60.15, Y5 - 0.03, 1); }
    if (M3.up && !M3.tip) { const u = clamp((ST.strikeT - 11.4) / 2.0, 0, 1); M3.x = lerp(60.15, 62.05, sm(u)); M3.y = Y5 + (u > 0 && u < 1 ? 0.025 * abs(sin(u * PI * 5)) : 0); maker.place(M3.x, Y5 - 0.03, 1); }
    if (M3.up && ST.strikeT > 13.2 && !M3.tip) { M3.tip = true; maker.set(6); after(2.6, () => maker.set(3)); } });
  W.ticks.push((S, dt) => {
    if (ST.phase !== 'in' || !M3.gd) return;
    const gd = M3.gd, mx = M3.x || MKX, my = M3.y || 0, fr = M3.face || -1; gd.update({ dt, pose: M3.pose }); gd.setWorld(mx, my, MKZ, fr);
    mSp.set(0, gd.frame, mx, my + MF[2] * MKS, MKZ, (MF[3] - MF[2]) * MKS, { ax: fr < 0 ? 1 + MF[0] / (MF[1] - MF[0]) : -MF[0] / (MF[1] - MF[0]), ay: 0, mode: 3, flip: fr < 0, bright: S.charBright || 1, alpha: 1 });
    if ((GEAR.st === 0 && M3.pose === 'examine') || (GEAR.took && (M3.pose === 'examine' || M3.pose === 'laugh'))) {   // (in his hand until he pockets it for the wave)
      const h = mHand(); GLY.s.look(GEAR.i, 1); GLY.s.move(GEAR.i, h[0], h[1] + 0.03); GLY.s.size(GEAR.i, 0.2, 0.2); GLY.s.rot(GEAR.i, sin(S.t * 1.7) * 0.8); }
    else if (GEAR.took) GLY.s.look(GEAR.i, 0);
  });

  // ---------------- 3. the stuck strike: a pigeon's nest is wedged in the fly; free it, then set the nest on the beam for her
  W.ticks.push((S, dt, T) => {
    if (ST.phase !== 'in') return;
    nestPig.tick(dt, T); NEST.t += dt;
    if (NEST.st === 0) { PGI.s.move(nestPig.i, NEST.x + 0.04, NEST.y + 0.08 + (NEST.jud || 0) * 0.02); }
    if (NEST.st === 1) {   // pulled out into the camper's raised hand; she flutters up and round, and back to the beam
      const hd = handAt(S); NEST.x = hd[0]; NEST.y = hd[1] + 0.08; NP.s.move(NEST.i, NEST.x, NEST.y);
      if (NEST.t > 0.1 && !NEST.flew) { NEST.flew = true; nestPig.range = [PERCH.x0 + 0.2, PERCH.x1 - 0.2]; nestPig.yAt = () => PERCH.y; nestPig.scare({ dir: -1 }); nestPig.land = PERCH.x0 + 0.25; sfx('ck_pigeons', { g: 0.35, rate: 1.2 }); }
      if (NEST.t > 1.25) { NEST.st = 2; NEST.t = 0; S.facing = -1; S.busy = Math.max(S.busy, 1.6); S.busyX = PERCH.x1 - 0.4; W.camIn.reachUp = 1; }
    } else if (NEST.st === 2) {   // set down on the beam beside her
      const u = clamp((NEST.t - 0.35) / 0.7, 0, 1), hd = handAt(S); NP.s.move(NEST.i, lerp(hd[0], PERCH.x1 - 0.45, sm(u)), lerp(hd[1] + 0.08, PERCH.y + 0.1, sm(u)));
      if (u >= 1) { NEST.st = 3; NEST.t = 0; after(0.35, () => { W.camIn.reachUp = 0; }); }
    } else if (NEST.st === 3) {   // she hops along onto it, settles, and coos
      if (NEST.t > 0.6 && !NEST.hop) { NEST.hop = true; nestPig.st = 'hop'; nestPig.t = 0; nestPig.hx0 = nestPig.x; nestPig.hx1 = PERCH.x1 - 0.42; nestPig.pose('pg2', 1); nestPig.face = 1; nestPig.range = [PERCH.x1 - 0.42, PERCH.x1 - 0.42]; }
      if (NEST.t > 1.3 && !NEST.sat) { NEST.sat = true; nestPig.pose('pg4'); nestPig.st = 'still'; PGI.s.move(nestPig.i, PERCH.x1 - 0.42, PERCH.y + 0.14); sfx('ck_coo', { g: 0.6 }); notice(S, PERCH.x1 - 0.4, 2.5, 2); }
      if (NEST.sat && NEST.t > 3.6 && !NEST.coo2) { NEST.coo2 = true; sfx('ck_coo', { g: 0.4, rate: 1.05 }); nestPig.pose('pg5'); after(0.8, () => nestPig.pose('pg4')); }
    }
    // skipped: once we are a storey above, she pulls the nest out herself and makes do on the beam
    if (NEST.st === 0 && ST.seg >= segOf('deck', 4)) { NEST.st = 3; NEST.t = 1.7; NEST.hop = NEST.sat = true; NP.s.move(NEST.i, PERCH.x0 + 0.55, PERCH.y + 0.1); nestPig.st = 'still'; nestPig.pose('pg4'); PGI.s.move(nestPig.i, PERCH.x0 + 0.58, PERCH.y + 0.14); ST.freed = true; }
  });
  W.interact({ x: XS - 0.2, r: 1.5, hint: 'free the wheel', y: Y3 + 2.4, when: () => ST.phase === 'in' && NEST.st === 0 && (onSeg('deck', 3) || (onSeg('flight', 3) && S0.px > XS - 1.0)),
    onAct: (S) => { touch(S, FLY.x, { busy: 3.4, reach: 0, look: 2.5 }); S.facing = 1; W.camIn.reachUp = 1; after(0.55, () => { NEST.st = 1; NEST.t = 0; sfx('ck_free', { g: 0.7 }); CK.strikeV = 9; ST.freed = true; after(0.9, () => { CK.strikeV = 0; sfx('ck_warn', { g: 0.4, rate: 1.2 }); }); }); } });
  // walked off with it (a fresh arrow cancels the touch): the nest goes onto the beam all the same
  W.ticks.push((S) => { if ((NEST.st === 1 || NEST.st === 2) && !(S.busy > 0) && NEST.t > 0.3) { NEST.st = 3; NEST.t = 0.6; NP.s.move(NEST.i, PERCH.x1 - 0.45, PERCH.y + 0.1); W.camIn.reachUp = 0; } });

  // ---------------- Moss and the tower cat (Moss's own moment, on storey 1), then the cat runs on up ahead
  const DOG = { s: 0, v: 0, seg: TOWER0, t: 0, mode: null, ahead: 1.3 };
  const dogSteps = (dx) => { const d = S0.dog, g = SEGS[DOG.seg]; return treadH(g, d.x + dx) - d.y + (g.kind === 'flight' ? 0.018 : 0); };
  const CATX = CAT.x, CATSEG = segOf('deck', 1);
  // ---- the tower cat in 3D (the shared Cat3D, owner r14): she loafs on the boards past the flight's foot; Moss noses in, she sits up and
  // touches noses with him, has a long stretch, then climbs the flight ahead of the pair and loafs again just off its head. Until it has
  // loaded (or if it fails) the painted cat lies there and stays.
  const C3 = { c: null, x: CATX, y: YK(1), face: -1, ph: 0, sh: NP.put('shadow', CATX, YK(1) + 0.01, 0.05, { w: 0.5, ay: 0.5, mode: 3, alpha: 0, root: 0 }) };
  import('./cat3d.js').then(async (m) => { if (!(await m.loadCat3D(W.gfx.r)) || W.disposed) return; const c = m.catSprite(W, { z: -0.22 });
    c.L.s.mesh.renderOrder = NP.s.mesh.renderOrder + 0.1; reg(INT, c.L); C3.c = c; C3.m = m; CAT.f.alpha(0); }).catch((e) => console.warn('clock: cat3d failed', e));
  const catStep = (g, x0) => (dx) => treadH(g, x0 + dx) - (g.y0 || g.y)(x0) + (g.kind === 'flight' ? 0.015 : 0);
  W.ticks.push((S, dt) => {
    const c = C3.c; if (!c) return; if (ST.phase !== 'in') { c.hide(); NP.s.look(C3.sh, 0); return; }
    const d = S.dog, fl = SEGS[CATSEG + 1], top = YK(2), sp = 0.9;
    let s = { dt, speed: 0 }, g = null;
    if (CAT.st <= 1) {   // loafing; when Moss has come to her: an eye on him, up to sit, a nose touch, then sitting looking at him
      const u = DOG.atCat ? DOG.t - DOG.atCat : -1, nose = { x: d.x + 0.34 * (d.facing || 1) - C3.x, y: d.y + 0.33 };
      if (CAT.st === 0 || u < 0) s = { dt, lie: 'loaf', lookAt: abs(d.x - C3.x) < 3 ? d.x - C3.x : undefined };
      else if (u < 1.0) s = { dt, lie: 'loaf', lookAt: d.x - C3.x };
      else if (u < 2.0) s = { dt, sit: true, lookAt: d.x - C3.x };
      else if (u < 4.2) s = { dt, sit: true, greet: nose };
      else s = { dt, sit: true, lookAt: d.x - C3.x, tailUp: 0.7 };
    } else if (CAT.st === 2) {   // the stretch, then off she goes
      s = { dt, stretch: !C3.str }; C3.str = true; if (CAT.t > 3.3 && !c.cat.busy) { CAT.st = 3; CAT.t = 0; C3.ph = 0; }
    } else if (CAT.st === 3) {
      if (C3.ph === 0) { C3.x = Math.max(XS, C3.x - sp * dt); C3.face = -1; C3.y = YK(1); s = { dt, speed: sp }; if (C3.x <= XS) C3.ph = 1; }   // to the foot of the flight
      else if (C3.ph === 1) { g = fl; const gap = ST.seg === CATSEG + 1 && S.px < C3.x ? S.px + 1.1 : -99; C3.x = Math.max(XE, gap, C3.x - sp * dt); C3.face = -1; C3.y = g.y0(C3.x); s = { dt, speed: C3.x > gap + 0.02 || gap < 0 ? sp : 0, steps: catStep(g, C3.x) }; if (C3.x <= XE) C3.ph = 2; }   // (a step behind the camper if she is on the flight first: never under her feet)   // up the treads
      else { C3.x = Math.max(XE - 0.65, C3.x - sp * 0.8 * dt); C3.face = -1; C3.y = top; s = { dt, speed: sp * 0.8 }; if (C3.x <= XE - 0.65) { CAT.st = 6; CAT.t = 0; } }   // off the landing, aside
    } else {   // loafing again by the landing, watching the pair come up
      s = { dt, lie: CAT.t > 1.2 ? 'loaf' : false, sit: CAT.t <= 1.2, lookAt: abs(S.px - C3.x) < 3 && abs(S.py - C3.y) < 2 ? S.px - C3.x : undefined };
    }
    c.tick(s, C3.x, C3.y, -0.22, C3.face, { bright: S.charBright || 1 });
    NP.s.move(C3.sh, C3.x, C3.y + 0.012); NP.s.look(C3.sh, g ? 0 : 0.34);
  });
  W.ticks.push((S, dt, T) => {
    if (ST.phase !== 'in') return;
    CAT.t += dt; const f = CAT.f;
    if (CAT.st === 0) { f.set(0); if (ST.seg >= CATSEG && ST.seg <= CATSEG + 1 && S.px > XE + 0.4 && ST.seg === CATSEG) { CAT.st = 1; CAT.t = 0; DOG.mode = 'cat'; DOG.t = 0; } }
    else if (CAT.st === 1) {   // Moss noses in; one eye opens, she sits up, bats his nose twice
      if (DOG.atCat) { const u = DOG.t - DOG.atCat; f.set(u < 0.9 ? 0 : u < 2.0 ? 1 : (u > 2.9 && u < 3.3) || (u > 3.6 && u < 4.0) ? 3 : 2); }
      if (CAT.t > 9 || (DOG.atCat && DOG.t - DOG.atCat > 5.4)) { CAT.st = 2; CAT.t = 0; }
    } else if (CAT.st === 2) {   // the painted cat (no 3D): a long stretch, then she curls up again where she was and stays
      if (!C3.c) { f.xf = 0.3; f.set(CAT.t < 1.5 ? 4 : 0); if (CAT.t > 1.5) { CAT.st = 6; CAT.t = 0; } }
    } else if (CAT.st === 6) { f.set(0);
    } else if (CAT.st === 3 && !C3.c) {
      CAT.s += dt * 1.25; const [i, x] = atS(CAT.s), g = SEGS[i];
      const ph = Math.floor(CAT.s / 0.34) % 2; f.xf = 0.04; f.set(5 + ph); f.place(x, g.y(x) - 0.02, g.dir); CAT.x = x;
      f.rot(g.kind === 'flight' ? -Math.atan(H / (XS - XE)) * 0.8 : 0);
      if (i >= CATSEG + 3) { f.alpha(clamp(1 - (CAT.s - routeS(CATSEG + 3, XS)) / 1.2, 0, 1)); }
      if (i >= CATSEG + 3 && CAT.s - routeS(CATSEG + 3, XS) > 1.3) { CAT.st = 4; f.rot(0); f.alpha(0); }
    } else if (CAT.st === 4 && ST.seg >= TOWER1 - 1) {   // waiting at the top by the clock face, watching the pigeons
      CAT.st = 5; f.xf = 0.14; f.place(WALLR - 1.1, Y5 - 0.02, -1); f.set(2); f.alpha(1);
    }
    if (ST.strike && CAT.st === 5 && ST.strikeT > 2.9 && ST.strikeT < 5.5) f.set(7); else if (CAT.st === 5 && ST.strikeT > 5.5) f.set(frac(T / 7) < 0.15 ? 3 : 2);
  });
  const mv = (d, tx, dt, sp) => { const dx = tx - d.x, ad = abs(dx); const v = ad > 0.04 ? Math.min(sp, Math.sqrt(2 * 3 * ad) + 0.2) : 0; d.speed=(window.__nexoraSpeedMul?__nexoraSpeedMul(lerp(d.speed, v, ease(dt, 8))):(lerp(d.speed, v, ease(dt, 8)))); if (ad > 0.03) { d.facing = Math.sign(dx); d.x += Math.sign(dx) * Math.min(ad, d.speed * dt); } d.animSpeed=(window.__nexoraSpeedMul?__nexoraSpeedMul(d.speed):(d.speed)); return ad < 0.06; };
  void mv;
  W.dogCtl = (S, d, dt) => {
    S0 = S; DOG.t += dt;
    if (ST.phase === 'out') {
      W.dogIn = null;
      // (by the lamplighter he never stops inside the man's legs: he waits a step to the side of him)
      if (POLE.st >= 1 && POLE.st <= 4 && abs(S.px - LLX) < 3.4) { d.sniff = d.lie = d.lookBack = d.pant = d.bark = false;
        const away = S.px < LLX ? -1 : 1; let tx = S.px + 0.95 * away; if (abs(tx - LLX) < 0.9) tx = LLX + 0.9 * away;
        const a2 = mv(d, tx, dt, 3.2); d.y = sqG(d.x); d.z = lerp(d.z, 0.38, ease(dt, 3)); d.sit = a2 && abs(S.vel) < 0.3; d.wag = 0.6; if (a2) d.facing = Math.sign(LLX - d.x) || 1; return true; }
      if (S.px < TX - 11 && !ST.doorOpen) { DOG.outK = 0; return false; }
      d.sniff = d.lie = d.lookBack = d.pant = d.bark = false;
      const dx0 = D.x0 + D.w / 2, open = ST.doorU || 0;
      if (open < 0.45) { const at = mv(d, Math.min(S.px + 1.0, DOOR + 0.55), dt, 3.4); d.y = sqG(d.x); d.z = lerp(d.z, 0.3, ease(dt, 3));
        d.sit = at && abs(S.vel) < 0.3 && S.px > DOOR - 0.6; d.wag = at ? 0.8 : 0.4; d.alert = d.sit && open > 0; if (at) d.facing = open > 0 ? -1 : 1; }
      else {   // in through the open door: a hop up onto the sill, and on into the warm dark
        if (!DOG.hop) { DOG.hop = 1; DOG.hx = d.x; DOG.ht = 0; S.dogJump = true; }
        DOG.ht += dt; const u = clamp(DOG.ht / 0.55, 0, 1), y1 = D.y0;
        d.facing = Math.sign(dx0 + 0.25 - DOG.hx) || 1; d.x = lerp(DOG.hx, dx0 + 0.25, sm(u)); d.y = lerp(sqG(DOG.hx), y1, sm(u)) + 0.28 * sin(PI * u);
        d.z = lerp(d.z, -1.15, ease(dt, 4)); d.speed=(window.__nexoraSpeedMul?__nexoraSpeedMul(d.animSpeed = u < 1 ? 2.2 : 0.6):(d.animSpeed = u < 1 ? 2.2 : 0.6)); d.sit = false; d.wag = 0.7;
        if (u >= 1) { d.x = Math.min(d.x + dt * 0.5, dx0 + 0.6); }
      }
      return true;
    }
    d.sniff = false; d.lie = false; d.lookBack = false; d.pant = false; d.bark = false;
    const sw = routeS(ST.seg, S.px), gs = SEGS[ST.seg], fr = S.facing * (gs.dir || 1);
    let ts, still = false;
    const onFl = gs.kind === 'flight' || (SEGS[DOG.seg] && SEGS[DOG.seg].kind === 'flight');
    if (DOG.mode === 'cat') { ts = routeS(CATSEG, CATX - 0.8); if (DOG.t > 9 || ST.seg > CATSEG + 1 || CAT.st >= 2) { if (CAT.st >= 2 && !DOG.shook) { DOG.shook = true; S.dogShake = true; } if (CAT.st >= 3 || DOG.t > 9) DOG.mode = null; } }
    else if (S.pet > 0) ts = sw + (onFl ? 1.05 : 0.8) * fr;
    else if (ST.strike && ST.seg === TOWER1) ts = routeS(TOWER1, Math.max(S.px + 0.9, STRIKEX - 0.6));
    else if (ST.seg === TOWER1 && abs(S.px - (BELLX + 1.4)) < 1.4 && abs(S.vel) < 0.3) ts = routeS(TOWER1, S.px - 0.85);   // (he keeps off Grandpa's carving while they look at it)
    else { const mvR = Math.sign(S.vel) * (gs.dir || 1); if (abs(S.vel) > 0.3) DOG.ahead = (onFl ? 1.75 : 1.3) * mvR; ts = sw + (abs(S.vel) > 0.3 ? DOG.ahead : Math.sign(DOG.ahead) * (onFl ? 1.6 : 0.95));
      if ((DOG.s - sw) * (ts - sw) < 0 && abs(DOG.s - sw) < 2.4) ts = sw + Math.sign(DOG.s - sw) * (onFl ? 1.5 : 1.0); }   // (on the stairs he stays on his own side of the camper, a full step clear: no passing through the legs; he overtakes on the next gallery)
    // the path doubles back at every landing: a place a little ahead along it can stand right over the camper; he goes on until clear
    if (DOG.mode !== 'cat') { const dir = Math.sign(ts - sw) || 1, t0 = ts; for (let k = 0; k < 40; k++) { const [i2, x2] = atS(ts); if (i2 === ST.seg || abs(x2 - S.px) >= (onFl ? 1.3 : 1.0)) break; ts += 0.1 * dir; }
      // (at a landing turn that would send him up the stairs over the camper's head: he waits a step behind instead, until the camper has turned)
      if (gs.kind === 'deck' && abs(ts - t0) > 0.35 && SEGS[atS(ts)[0]].kind === 'flight') ts = sw - 1.1 * dir; }
    ts = clamp(ts, 0, SEGS[TOWER1].s0 + SEGS[TOWER1].L);
    const ds = ts - DOG.s, vT = Math.sign(ds) * Math.min(DOG.mode ? 2.6 : 4.4, Math.sqrt(2 * 5 * abs(ds)));
    DOG.v = abs(ds) < 0.03 ? 0 : lerp(DOG.v, vT, ease(dt, 8)); DOG.s += DOG.v * dt; if ((ts - DOG.s) * ds < 0) { DOG.s = ts; DOG.v = 0; }
    const [i, x] = atS(DOG.s), g = SEGS[i]; DOG.seg = i;
    d.x = x; d.y = (g.y0 || g.y)(x); d.speed=(window.__nexoraSpeedMul?__nexoraSpeedMul(d.animSpeed = abs(DOG.v)):(d.animSpeed = abs(DOG.v)));
    if (abs(DOG.v) > 0.15) d.facing = Math.sign(DOG.v) * g.dir || d.facing;
    still = abs(DOG.v) < 0.2;
    d.z = lerp(d.z, g.kind === 'flight' ? -0.1 : S.pet > 0 ? -0.3 : 0.38, ease(dt, 3));
    W.dogIn = { steps: dogSteps, tilt: g.kind === 'flight' ? Math.atan(H / (XS - XE)) * ST.tune.dt * (d.facing === g.dir ? 1 : -1) * (still ? 0.6 : 1) * sstep(0.15, 0.7, abs(x - g.a)) * sstep(0.15, 0.7, abs(x - g.b)) : 0 };
    d.sit = false; d.wag = 0.35; d.alert = false;
    if (DOG.mode === 'cat' && still && abs(d.x - (CATX - 0.8)) < 0.1) { if (!DOG.held && ST.seg === CATSEG) { DOG.held = true; S.busy = Math.max(S.busy, 4.6); S.busyX = CATX; notice(S, CATX, 4.6, 0); }
      if (!DOG.atCat) DOG.atCat = DOG.t; const u = DOG.t - DOG.atCat; d.facing = 1;
      d.sniff = u < 2.1; d.wag = u < 2.9 ? 0.55 : 0.15; d.alert = u > 2.0 && u < 2.9;
      if (u > 3.0 && !DOG.jumped) { DOG.jumped = true; if (abs(S.px - d.x) > 1.0) S.dogJump = true; }
      W.dogIn = { ...W.dogIn, lookAt: CATX - d.x };
    } else if (S.pet > 0 && abs(d.x - S.px) < 1.2) { d.facing = Math.sign(S.px - d.x) || d.facing; d.sit = true; d.wag = 1; }
    else if (ST.strike && ST.seg === TOWER1 && still) { d.facing = 1; d.sit = ST.strikeT > 6; d.alert = ST.strikeT > 2.6 && ST.strikeT < 6; d.wag = ST.strikeT > 8 ? 0.7 : 0.1; W.dogIn = { ...W.dogIn, lookAt: DIALX - d.x }; }
    else { d.sit = still && DOG.t > 2 && !(abs(S.vel) > 0.3); d.wag = still ? 0.6 : 0.3; if (abs(d.x - S.px) > 0.4 && still) d.facing = Math.sign(S.px - d.x); }
    // (the gear: Moss's head goes to it as it falls and rolls)
    if (ST.seg === TOWER0 && (GEAR.st === 1 || GEAR.st === 2) && GEAR.t < 3) { W.dogIn = { ...(W.dogIn || {}), lookAt: GEAR.x - d.x }; d.alert = GEAR.st === 1 || GEAR.t < 1.2; d.sit = false; }
    if (S.dogBark) { d.bark = true; audio.bark(); S.dogBark = false; }
    return true;
  };

  // ---------------- the camera draws in on each little scene while it plays (and lets go when the walker moves on)
  W.ticks.push((S) => {
    let f = null;
    if (ST.phase === 'out' && POLE.st >= 1 && POLE.st <= 4 && abs(S.px - LLX) < 6) f = { x: LLX - 1.3, y: 1.95, z: 0.82 };
    else if (ST.phase === 'in' && ST.seg === TOWER0 && GEAR.st >= 1 && GEAR.st <= 5 && abs(S.px - MKX) < 4.5) { f = { x: (S.px + MKX) / 2 - 0.2, y: 1.45, z: 0.74, w: 3.0 + Math.max(0, abs(MKX - S.px) / 2 - 2.3) + 0.4 }; if (GEAR.st === 1) S.lookX = GEAR.x; }
    else if (ST.phase === 'in' && CAT.st === 1 && DOG.atCat && ST.seg === CATSEG) f = { x: (S.px + CATX) / 2, y: YK(1) + 1.35, z: 0.7 };
    else if (ST.phase === 'in' && NEST.st >= 1 && NEST.st <= 3 && NEST.t < 3.2 && onSeg('deck', 3)) f = { x: FLY.x - 0.9, y: Y3 + 1.6, z: 0.76 };
    ST.focus = f;
  });

  // ---------------- 4. the hour strikes (the signature): the warning lever drops, the chime bells, then six on the great bell, swinging; the
  // whole tower shakes, dust sifts down, the pigeons burst off their beams past the glowing face
  const BONG0 = 2.2, BONGD = 1.6, NB = 6;
  W.ticks.push((S, dt, T) => {
    if (ST.phase !== 'in') return;
    if (!ST.strike && ST.seg === TOWER1 && S.px > STRIKEX && S.state === 'play') {
      ST.strike = 1; ST.strikeT = 0; ST.bong = 0; ST.q = 0; sfx('ck_warn', { g: 0.8 }); C.shake = 0.35; HANDS.mT = 60; audio.setMusicFar(0.85);
      S.busy = 13.4; S.busyX = DIALX; S.lockLen = 13.4; document.getElementById('story').style.opacity = 0; S.storyT = -99;
      if (!ST.freed) { ST.freed = true; NEST.st = 3; NEST.t = 9; }
    }
    if (ST.strike) {
      ST.strikeT += dt; const t = ST.strikeT;
      CK.strikeV = t < 0.3 ? 0 : t < BONG0 + BONGD * NB ? lerp(CK.strikeV, 16, ease(dt, 3)) : lerp(CK.strikeV, 0, ease(dt, 0.8));
      if (SND.beds) SND.beds.wh.set(clamp(CK.strikeV / 16, 0, 1) * 0.55, 0.2, 12000, 0.2);
      // the four chime notes
      const qt = [0.3, 0.7, 1.1, 1.5], qr = [1.0, 0.84, 0.94, 0.75];
      if (ST.q < 4 && t > qt[ST.q]) { const b = QB[ST.q % 2]; b.v += 1.6; sfx('ck_qbell', { g: 0.55, rate: qr[ST.q], pan: ST.q % 2 ? 0.3 : -0.5, rev: 0.2 }); ST.q++; }
      // the great bell swings up, and its clapper strikes at each end of the swing
      const env = sstep(BONG0 - 1.2, BONG0, t) * (1 - sstep(BONG0 + BONGD * (NB - 0.5), BONG0 + BONGD * NB + 4, t));
      BELL.a = 0.42 * env * sin(PI * (t - BONG0) / BONGD + PI / 2);
      if (ST.bong < NB && t > BONG0 + ST.bong * BONGD) {
        const k = ST.bong; ST.bong++;
        sfx('ck_bell', { g: (k === 0 ? 1.4 : 1.2) - k * 0.03, pan: -0.25, rev: 0.25 }); audio.musicDuck(0.2, 4); S.lookX = DIALX - 1; S.lookT = Math.max(S.lookT || 0, 2.4);
        C.shake = Math.max(C.shake, 0.95 - k * 0.09); ST.flash = 1;
        dustFall(STRIKEX - 5, STRIKEX + 5, Y5 + 6.2, 16); dustFall(BELLX - 1.5, BELLX + 1.5, BELLY + 0.6, 6);
        for (const l of lanterns) l.v += (R() - 0.5) * 0.9;
        if (k === 0) { for (const p of topPigs) p.scare({ away: true, dir: p.x < 70 ? -1 : 1, k: 1.4, vz: 1.6 }); for (const p of deckPigs) { p.scare({ away: true, dir: R() < 0.55 ? -1 : 1, k: 0.9, vz: 8 }); p.vy = 0.9 + R() * 1.2; } sfx('ck_pigeons', { g: 0.6 }); W.camIn.lookUp = true; for (const p of louvre) { p.st = 'idle'; p.scare({ away: true, dir: R() < 0.6 ? 1 : -1, k: 1.1, vz: 7.5 }); p.vy = 0.5 + R() * 1.1; } }
        if (k === 0) flock.forEach((p, j) => { p.d = j * 0.045 + R() * 0.5; });
        if (k === 1) S.dogBark = true;
      }
      if (t > BONG0 + BONGD * (NB - 1) + 1.0 && !ST.struck) { ST.struck = true; W.camIn.lookUp = false; audio.setMusicFar(0);
        after(1.0, () => { say('Six o’clock. Grandpa said the best seat in the city is right here, behind the glass, with the whole town keeping time below.', 10); ST.closeT = S0.t; S0.busy = Math.max(S0.busy || 0, 6.8); S0.busyX = S0.px; S0.lockLen = 6.8; }); }
    } else BELL.a = lerp(BELL.a, 0, ease(dt, 2));
    BL.s.rot(BELL.i, BELL.a);
    for (const b of QB) { b.v += (-30 * b.a - 1.2 * b.v) * dt; b.a += b.v * dt; BL.s.rot(b.i, b.a * 0.2); }
    // the face's glow: a slow breath, and a pulse with every stroke
    ST.flash = Math.max(0, (ST.flash || 0) - dt * 1.4);
    const gk = 1 + 0.6 * ST.flash + 0.06 * sin(T * 0.8);
    dialGlow.forEach((i, j) => DG.s.look(i, 0.11 * gk * (0.85 + 0.15 * sin(T * 1.3 + j))));
    DG.s.look(dialHalo, 0.1 * gk); DLK.k = gk;
    if (ST.flash > 0) W.gfx.post.uBloom.value += 0.35 * ST.flash * ST.flash;
    { const t = ST.strike ? ST.strikeT : 0, sil = ST.strike ? sm(clamp(t / 2.4, 0, 1)) * (1 - sstep(11.2, 13.6, t)) : 0; S.charBright = 1 - 0.8 * sil; }
    for (const p of topPigs) p.tick(dt, T);
  });

  // ---------------- the inside's sound beds, and the lights nearest the walker (by height too: storeys stack)
  W.ticks.push((S, dt) => {
    if (ST.phase !== 'in') return;
    if (SND.beds) { SND.beds.sq.set(0.06 * sstep(10, 0, S.py), 0, 900, 0.6); SND.beds.vi.set(0, 0, 4000, 0.4); SND.beds.ins.set(2.9 * (ST.seg >= TOWER1 - 1 ? 0.6 : 1) * (1 - 0.6 * sstep(0.55, 0.95, ST.flash || 0) - 0.2 * (ST.flash || 0)), 0, 14000, 0.6); }   // (quieter up top: the hour has room to land)
  });

  // ---------------- palette, hints, timers, the walker's inputs
  W.ticks.push((S, dt, T) => {
    for (let i = timers.length - 1; i >= 0; i--) { timers[i].t -= dt; if (timers[i].t <= 0) timers.splice(i, 1)[0].f(); }
    if (ST.hintT > 0) { ST.hintT -= dt; if (ST.hintT <= 0) document.getElementById('hint').style.opacity = 0; }
    const g = SEGS[ST.seg];
    if (g.kind === 'flight' && !ST.climbHint) { ST.climbHint = true; hint(TOUCH ? 'hold  ←  up the stairs  ·  →  back down' : '↑ / W  or  ←  climbs  ·  ↓ / S  goes down', 5); }
    const pT = ST.phase === 'out' ? 0 : ST.seg === TOWER1 ? lerp(0.5, 1, sstep(XS, STRIKEX, S.px)) : 0.5;
    ST.palP = ST.snapPal ? pT : lerp(ST.palP, pT, ease(dt, 1.5)); ST.snapPal = false; S.palP = ST.palP;
    W.camIn.steps = ST.phase === 'in' ? camSteps : null; W.camIn.stairLift = ST.phase === 'in' ? ST.tune.sl : 1;   // (owner r14: a lower knee on the steep treads, chars3d s.stairLift)
    // inside, the caption goes to the top of the frame (along the bottom it lay over the clockmaker's bench and the galleries)
    S.capTop = true; document.body.classList.add('capshade');
    // the lights: only the four nearest the walker by x count, so a light on another storey (or outside) must step aside: a light at
    // nothing is moved far away, so it never takes a slot from a lit one
    for (const l of W.lights) {
      if (l.x0 === undefined) { l.x0 = l.x; l.y0 = l.y; l.b0 = l.i; l.inside = INL.has(l); }
      if (l === doorL || lampLights.includes(l)) { l.x = l.i > 0.0005 && ST.phase === 'out' ? l.x0 : l.x0 + 9000; continue; }
      const k = l.inside ? (ST.phase === 'in' ? sstep(6.5, 3.5, abs(l.y0 - S.py - 1)) : 0) : (ST.phase === 'out' ? 1 : 0);
      l.i = l.b0 * k; l.x = l.i > 0.0005 ? l.x0 : l.x0 + 9000;
      if (l === dialL) l.i *= DLK.k;
    }
  });

  // test hooks: jump along the path (W.clock.go(seg, x)), or straight inside
  W.clock = { ST, SEGS, GEARS, CK, POLE, GEAR, NEST, CAT, C3, DOG, HANDS, KID, APP, M3, maker, lit, LLX, PLs: PL.s, pigs, walkers, NPC: { lady, fiddler, couple, roaster, reader, seller }, segOf,
    go: (i, x) => { const S = S0, g = SEGS[i]; ST.phase = g.inTower ? 'in' : 'out'; ST.seg = i; S.px = x !== undefined ? x : g.a; S.py = g.y(S.px); S.vel = 0; ST.snap = true; ST.snapPal = true; if (g.inTower) { DOG.s = routeS(i, S.px) + 0.9; } S.dog.x = S.px + 0.9; show(); },
    inside: () => { const S = S0; ST.doorU = 1; ST.doorOpen = true; goIn(S); } };
  W.ticks.push((S) => { S0 = S; });
}

// ------------------------------------------------------------------ the chapter
export const clockDef = {
  // a city by its river at blue twilight, between the alpine country and the mountain forest of the butterflies
  id: 'clock', num: 'XXII', title: 'The Clock Tower', sub: 'up to the hour', len: LEN, start: START, min: START - 2.5, end: END, endKind: 'walk', cardInk: 'white',
  audio: Math.max(0, audio.biomeNames.indexOf('Clock Tower')), surface: 'rock', surfaceAt: () => (ST.phase === 'in' ? 'wood' : 'rock'), seed: 113,
  look: { sunZ: -0.5, key: 0.16, rim: 0.5, rays: 0, dof: 0, cir: 0, con: 1.06, vig: 0.4, lightK: 1.0, cook: 0.3, cookS: 0.05, cookV: [0.004, 0.002], cookC: [0.06, 0.04, 0.02] }, fade: '#1a2036', fadeIn: '#1c2240', windAmt: 0.15,
  ground: clockGround, camRock: clockCam,
  P: { light: '#ffd8a6', shade: '#18203a', dir: 1,
    pine: ['#1c2a30', '#2a4040', '#4f6a5a', '#8aa080'], leaf: ['#22302a', '#3a5038', '#6a8048', '#b0c070'], trunk: ['#241c1c', '#6a5040'],
    rock: ['#2a2e3a', '#4a5260', '#8a90a0'], grass: ['#2a3a34', '#4a5a48', '#8a9a70'], moss: '#5a6a48', snow: ['#7f9fc5', '#c5d8ea', '#f6faff'], cloud: ['#8a90b0', '#2a2e4a'] },
  // blue twilight in the square; amber lamplight in the tower; at the face, the lamplight with the city's blue coming through the glass
  keys: [
    { at: 0, top: '#1e2a5a', mid: '#4a5a90', bot: '#e8a884', sun: [0.62, 0.56], discC: '#000000', sunR: 0.0001, glow: 0, sat: 1.06, tint: [0.99, 0.99, 1.03], sunC: '#ffb07a', fog: '#3e4878', amb: [0.7, 0.72, 0.95], bloom: 1.12, wind: 0.3, backMix: 0, rays: 0, rim: 0.45, key: 0.16 },
    { at: 0.5, top: '#1a1410', mid: '#2a1c14', bot: '#3a2618', sun: [0.3, 0.8], discC: '#000000', sunR: 0.0001, glow: 0, sat: 1.05, tint: [1.03, 1.0, 0.95], sunC: '#ffc890', fog: '#3a2618', amb: [0.86, 0.72, 0.58], bloom: 0.75, wind: 0.1, backMix: 0, rays: 0, rim: 0.35, key: 0.2 },
    { at: 1, top: '#1a1410', mid: '#2a1c14', bot: '#3a2618', sun: [0.7, 0.6], discC: '#000000', sunR: 0.0001, glow: 0, sat: 1.07, tint: [1.0, 1.0, 1.0], sunC: '#d8e0ff', fog: '#2e2834', amb: [0.84, 0.78, 0.8], bloom: 1.05, wind: 0.1, backMix: 0, rays: 0, rim: 0.6, key: 0.24 },
  ],
  story: [{ x: START + 1, text: 'Grandpa’s map has a clock drawn over this square, and a note in his hand: be up there when it strikes six.', dur: 9 }],
  build: clockBuild,
};
