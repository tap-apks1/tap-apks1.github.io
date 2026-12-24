// Riding model. Fixed 120 Hz steps, four ground contacts, ballistic air with assisted tricks. No rendering in here.
import * as THREE from '../vendor/three.module.min.js';
import { cxAt, hAt, wAt, iceAt, slopeAt, roughAt, JUMPS, CAVE, FINISH, clamp, ss } from './course.js';
const G = 9.81, V3 = THREE.Vector3, UP = new V3(0, 1, 0);
export const STEP = 1 / 120;
const ease = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
const gapOf = d => JUMPS.find(j => j.gap && d > j.d - 2 && d < j.d + j.gap + 2);

export class Ride {
  constructor(B, solids) {
    this.B = B; this.solids = solids || new Map(); this.on = () => {};
    this.pos = new V3(); this.vel = new V3(); this.q = new THREE.Quaternion(); this.w = new V3(); this.n = new V3(0, 1, 0);
    this.fwd = new V3(0, 0, -1); this.reset(6, 0);
  }
  reset(d, v = 0, u = 0) {
    this.ice = 0; this.base = null; this.u = u; this.done = [];
    this.d = d; const x = cxAt(d) + u; this.pos.set(x, this.B.height(x, -d), -d); this.yaw = Math.atan(slopeAt(d)); this.fwd.set(Math.sin(this.yaw), 0, -Math.cos(this.yaw));
    this.B.normal(x, -d, this.n); this.vel.copy(this.fwd).addScaledVector(this.n, -this.fwd.dot(this.n)).normalize().multiplyScalar(v);
    this.air = false; this.airT = 0; this.steer = 0; this.lean = 0; this.squat = 0; this.preload = 0; this.trick = null; this.trickSpin = 0; this.state = 'ride'; this.stateT = 0; this.slip = 0; this.load = 1; this.boost = this.boost ?? .35; this.boosting = false; this.thr = 0; this.brk = 0; this.gy = this.pos.y; this.maxAir = 0; this.launch = null; this.safe = 0; this.contact = 1; this.rpm = 0; this.powder = 0; this.imp = 0;
    this.w.set(0, 0, 0); this.align(1);
  }
  frame(yaw, n, out) { // orientation from heading and surface normal
    const f = new V3(Math.sin(yaw), 0, -Math.cos(yaw)), z = f.clone().addScaledVector(n, -f.dot(n)).normalize().negate(), x = new V3().crossVectors(n, z).normalize(); return out.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, n, z));
  }
  align(k) { const t = this.frame(this.yaw, this.n, new THREE.Quaternion()); t.multiply(new THREE.Quaternion().setFromAxisAngle(new V3(0, 0, 1), -this.lean)); this.q.slerp(t, k); }
  ground() { // average plane under skis and track
    const s = Math.sin(this.yaw), c = -Math.cos(this.yaw), { x, z } = this.pos, h = this.B.height, a = h(x + s * 1.05 - c * .46, z + c * 1.05 + s * .46), b = h(x + s * 1.05 + c * .46, z + c * 1.05 - s * .46), e = h(x - s * .85 - c * .2, z - c * .85 + s * .2), f = h(x - s * .85 + c * .2, z - c * .85 - s * .2);
    const fr = (a + b) / 2, re = (e + f) / 2, pitch = (fr - re) / 1.9, roll = ((b - a) / .92 * .6 + (f - e) / .4 * .4); // c is negative along -z, so b is the left ski when heading down the course
    this.n.set(-s * pitch - c * roll, 1, -c * pitch + s * roll).normalize(); return Math.max((fr + re) / 2, h(x, z) - .05);
  }
  airtime() { // time to ground along the current arc
    const p = this.pos.clone(), v = this.vel.clone(); for (let t = 0; t < 6; t += .05) { p.addScaledVector(v, .05); v.y -= G * .05; if (p.y < this.B.height(p.x, p.z)) return t; } return 6;
  }
  step(i, dt) {
    this.stateT += dt; const d = this.d = -this.pos.z, u = this.pos.x - cxAt(d), v = this.vel.length(); this.u = u;
    if (this.state === 'crash') return this.tumble(dt);
    if (this.state === 'done') i = { thr: 0, brk: 1, steer: clamp(-u * .08 - (this.yaw - Math.atan(slopeAt(d))) * 2, -1, 1) };
    this.steer = ease(this.steer, i.steer, 8.5, dt); this.thr = ease(this.thr, i.thr, 10, dt); this.brk = ease(this.brk, i.brk, 12, dt);
    const ice = this.ice = clamp(iceAt(d), 0, 1) * (Math.abs(u) < wAt(d) + 6 ? 1 : .3), inCav = d > CAVE[0] && d < CAVE[1];
    this.powder = clamp(roughAt(d) * .8 + ss(3, 14, Math.abs(u)) * .5, 0, 1.2) * (1 - ice);
    const gy = this.ground(), dh = (this.B.height(this.pos.x + this.vel.x * .02, this.pos.z + this.vel.z * .02) - this.B.height(this.pos.x, this.pos.z)) / .02, depth = gy - this.pos.y, closing = dh - this.vel.y;
    const touching = depth > -.06 && !(this.air && this.vel.y > dh + 1.2);
    const spd = v; this.fwd.set(Math.sin(this.yaw), 0, -Math.cos(this.yaw));
    this.boosting = !!i.boost && this.boost > 0 && this.state === 'ride' && this.go; if (this.boosting) this.boost = Math.max(0, this.boost - dt * .30);
    if (touching) {
      if (this.air) this.land(closing);
      if (this.state === 'crash') return;
      this.contact = ease(this.contact, 1, 20, dt); this.airT = 0;
      // suspension: pushes only, and carries the slope's share of gravity
      const N = clamp(G * .985 + depth * 260 + closing * 24, 0, 90); this.vel.addScaledVector(this.n, N * dt); this.load = N / G;
      if (this.pos.y < gy - .16) { this.pos.y = gy - .16; const vn = this.vel.dot(this.n); if (vn < 0) this.vel.addScaledVector(this.n, -vn); }
      // drive and drag along the surface
      const f = this.fwd.clone().addScaledVector(this.n, -this.fwd.dot(this.n)).normalize(), along = this.vel.dot(f), side = new V3().crossVectors(f, this.n).normalize(), lat = this.vel.dot(side);
      const top = 45; let a = this.go ? this.thr * 10.5 * Math.max(0, 1 - (along / top) ** 2) * (1 - ice * .35) : 0; if (this.boosting) a += 9.5 * (1 - (along / 62) ** 2);
      a -= Math.sign(along) * (.0021 * along * along + (.5 + .85 * this.powder) * Math.min(1, Math.abs(along)) + this.brk * (9 - 6 * ice) * Math.min(1, Math.abs(along)));
      if (!this.go) a -= along * 8; this.vel.addScaledVector(f, a * dt);
      const drift = clamp(this.brk * Math.abs(this.steer) * ss(8, 20, spd), 0, 1), grip = (3.9 - .9 * this.powder) * (1 - .74 * ice) * (1 - .45 * drift), dl = lat * (1 - Math.exp(-grip * dt)); this.vel.addScaledVector(side, -dl); this.vel.addScaledVector(f, Math.abs(dl) * .55 * Math.sign(along)); // carving gives most of the sideways speed back
      const rate = Math.min(1.75, 14.5 / Math.max(along, 1)) * (1 + .55 * drift) * ss(0, 5, Math.abs(along)) * Math.sign(along || 1); this.yawRate = ease(this.yawRate || 0, this.steer * rate, 7 - 3 * ice, dt); this.yaw += this.yawRate * dt; this.slip = lat;
      // a nudge back toward the way you are travelling keeps slides catchable
      if (spd > 6) { let e = Math.atan2(this.vel.x, -this.vel.z) - this.yaw; e = Math.atan2(Math.sin(e), Math.cos(e)); this.yaw += e * (.7 + .5 * ice) * dt; }
      this.lean = ease(this.lean, clamp(this.steer * (.20 + .24 * ss(6, 30, spd)) + this.yawRate * .10, -.62, .62), 7, dt); this.align(1 - Math.exp(-14 * dt));
      this.preload = i.jump ? Math.min(1, this.preload + dt * 2.6) : this.preload; if (!i.jump && this.preload > .02) { if (this.go) { const j = 1.6 + 3.2 * this.preload; this.vel.y += j; this.pos.y += .07; this.on('hop', j); this.takeoff(); } this.preload = 0; }
      if (!i.jump) this.preload = 0;
      if (this.state === 'ride' && Math.abs(u) < wAt(d) + 6 && !gapOf(d) && !inCav) this.safe = d;
      if (Math.abs(this.steer) > .55 && spd > 17) this.boost = Math.min(1, this.boost + dt * .035 * (1 + this.powder));
    } else {
      if (!this.air) this.takeoff(); this.airT += dt; this.contact = ease(this.contact, 0, 22, dt); this.load = 0; this.maxAir = Math.max(this.maxAir, this.pos.y - gy);
      if (this.boosting) this.vel.addScaledVector(this.fwd, 3.2 * dt); this.vel.x += this.steer * 2.6 * dt * Math.cos(this.yaw); this.vel.z += this.steer * 2.6 * dt * Math.sin(this.yaw); this.vel.multiplyScalar(1 - .012 * dt);
      if (i.trick && !this.trick) this.startTrick(i.trick);
      const go = new THREE.Quaternion(), px = this.pos.x + this.vel.x * .5, pz = this.pos.z + this.vel.z * .5, n = this.B.normal(px, pz, new V3(), 2.5), vh = Math.hypot(this.vel.x, this.vel.z), path = Math.atan2(this.vel.y, vh), land = ss(9, 1.5, this.pos.y - gy), vy = Math.atan2(this.vel.x, -this.vel.z);
      let e = Math.atan2(Math.sin(vy - this.yaw), Math.cos(vy - this.yaw)); this.yaw += e * 1.4 * dt + this.steer * .55 * dt;
      const nose = clamp(path * .55 + .07 - this.brk * -.32 - this.thr * .02, -.42, .55), na = new V3(-Math.sin(this.yaw) * Math.tan(nose), 1, Math.cos(this.yaw) * Math.tan(nose)).normalize().lerp(n, land * .8).normalize();
      this.frame(this.yaw, na, go); this.lean = ease(this.lean, this.steer * .42, 5, dt); go.multiply(new THREE.Quaternion().setFromAxisAngle(new V3(0, 0, 1), -this.lean));
      this.base = this.base || this.q.clone(); this.base.slerp(go, 1 - Math.exp(-3.6 * dt));
      if (this.trick) { const t = this.trick; t.t += dt; const k = clamp(t.t / t.T, 0, 1), s = k * k * (3 - 2 * k), a = s * t.turns * 2 * Math.PI; t.done = k; this.q.copy(this.base).multiply(new THREE.Quaternion().setFromAxisAngle(t.axis, a)); if (k >= 1) { this.trick.over = true; } } else this.q.copy(this.base);
    }
    this.vel.y -= G * dt; this.pos.addScaledVector(this.vel, dt); this.imp *= Math.exp(-6 * dt); this.rpm = ease(this.rpm, clamp(.16 + (this.air ? this.thr * .95 : this.thr * .35 + spd / 52) + (this.boosting ? .15 : 0), 0, 1.15), this.air ? 6 : 4, dt);
    this.hits(u, spd, inCav);
    const g = gapOf(d); if (g && this.pos.y < hAt(d) - Math.min(8, g.dep * .55)) return this.crash('Fell short', g.d - 150);
    if (this.pos.y < hAt(d) - 46 || Math.abs(u) > wAt(d) + 230) return this.crash('Off the mountain');
    if (d > FINISH && this.state === 'ride') { this.state = 'done'; this.stateT = 0; this.on('finish'); }
  }
  takeoff() { this.air = true; this.airT = 0; this.maxAir = 0; this.launch = this.pos.clone(); this.base = this.q.clone(); this.trick = null; this.done = []; this.on('takeoff'); }
  startTrick(k) {
    const T = this.airtime(); if (T < .75) return; const def = { flip: ['Backflip', [1, 0, 0], 1], spin: ['360', [0, 1, 0], 1], roll: ['Barrel roll', [0, 0, 1], 1], grab: ['Superman', [1, 0, 0], 0] }[k]; if (!def) return;
    if (k === 'grab' && this.done.includes('Superman')) return; const turns = k !== 'grab' && T > 2.9 ? 2 : 1; this.trick = { kind: k, name: (turns > 1 ? (k === 'spin' ? '720' : 'Double ' + def[0].toLowerCase()) : def[0]), axis: new V3(...def[1]), turns: def[2] * turns, T: clamp(T * .80, .7, 1.25 * turns), t: 0, done: 0 }; this.on('trick', this.trick);
  }
  land(closing) {
    this.air = false; const up = new V3(0, 1, 0).applyQuaternion(this.q), off = Math.acos(clamp(up.dot(this.n), -1, 1)), fw = new V3(0, 0, -1).applyQuaternion(this.q), hv = new V3(this.vel.x, 0, this.vel.z).normalize(), yawOff = Math.acos(clamp(fw.setY(0).normalize().dot(hv), -1, 1)), t = this.trick, bad = t && t.kind !== 'grab' && t.done < .97 && (off > .95 || (t.kind === 'spin' && yawOff > 1.1));
    const jump = this.launch ? Math.hypot(this.pos.x - this.launch.x, this.pos.z - this.launch.z) : 0; this.imp = clamp(closing / 14, 0, 1.4);
    if (bad || off > 1.25) return this.crash('Lost it');
    if (closing > 21) return this.crash('Too heavy');
    this.vel.multiplyScalar(1 - clamp((closing - 5) * .010, 0, .16)); this.on('land', { closing, T: this.airT, jump, trick: t && (t.done > .8 || t.over) ? t.name : null, kind: t?.kind }); this.trick = null; this.base = null; this.lean *= .5;
  }
  hits(u, spd, cave) {
    const { x, z } = this.pos;
    if (cave) { const lim = wAt(this.d) + 3.2, a = Math.abs(u); if (a > lim) { const s = Math.sign(u), k = slopeAt(this.d), nx = -s / Math.hypot(1, k), nz = -s * k / Math.hypot(1, k), vn = this.vel.x * nx + this.vel.z * nz; this.pos.x -= s * (a - lim); if (vn < 0) { if (vn < -15) return this.crash('Into the ice'); this.vel.x -= nx * vn * 1.35; this.vel.z -= nz * vn * 1.35; this.on('scrape', -vn); } } }
    const b = Math.floor(-z / 16); for (let k = b - 1; k <= b + 1; k++) for (const o of this.solids.get(k) || []) {
      const dx = x - o.x, dz = z - o.z, R = o.r + .55, q = dx * dx + dz * dz; if (q > R * R || this.pos.y > o.y + o.h) continue; const l = Math.sqrt(q) || 1, nx = dx / l, nz = dz / l, vn = this.vel.x * nx + this.vel.z * nz; this.pos.x += nx * (R - l); this.pos.z += nz * (R - l);
      if (vn < 0) { if (vn < -10.5 && !o.soft) return this.crash(o.what || 'Hit a tree'); this.vel.x -= nx * vn * 1.4; this.vel.z -= nz * vn * 1.4; this.vel.multiplyScalar(.93); this.on('scrape', -vn); }
    }
  }
  crash(why, back) {
    if (this.state !== 'ride') { if (this.state === 'done') return; return; } this.state = 'crash'; this.stateT = 0; this.back = back; this.trick = null; this.why = why; this.boosting = false; this.w.set((Math.random() - .3) * 7 - 3, (Math.random() - .5) * 7, (Math.random() - .5) * 9); if (this.vel.y < 3) this.vel.y = 3 + Math.random() * 2; this.vel.x *= .62; this.vel.z *= .62; this.boost *= .5; this.on('crash', why);
  }
  tumble(dt) {
    this.vel.y -= G * dt; this.pos.addScaledVector(this.vel, dt); const w = this.w.length(); if (w > .01) this.q.premultiply(new THREE.Quaternion().setFromAxisAngle(this.w.clone().normalize(), w * dt)); const g = this.B.height(this.pos.x, this.pos.z) + .25;
    if (this.pos.y < g) { this.pos.y = g; if (this.vel.y < -2) this.on('thud', -this.vel.y); this.vel.y = Math.abs(this.vel.y) * .28; this.vel.x *= .90; this.vel.z *= .90; this.w.multiplyScalar(.78); } this.air = true; this.d = -this.pos.z;
    if (this.stateT > 1.7) { const d = Math.max(4, this.back ?? this.safe - 6); this.on('respawn', d); this.reset(d, 13); }
  }
}

// a rider that follows the line by itself: attract mode and automated play-testing
export function pilot(r, o = {}) {
  const v = r.vel.length(), d0 = r.d; r.pt = (r.pt || 0) + 1;
  if (r.pt % 8 === 1 || r.want === undefined) { // pick the clearest lateral lane every few steps
    const W = Math.min(16, wAt(d0 + 30) - 1.6), pref = o.line ? o.line(d0 + 40) : 0, obs = [], b = Math.floor(d0 / 16), hor = Math.max(60, v * 3.2); for (let k = b; k <= b + Math.ceil(hor / 16); k++) for (const s of r.solids.get(k) || []) { const d = -s.z; if (d > d0 + 1 && d < d0 + hor) obs.push([d - d0, s.x - cxAt(d), s.r]); }
    const J = JUMPS.find(j => j.d > d0 && j.d - d0 < 150); let best = 1e9, bu = 0; for (let u = -W; u <= W; u += .8) { let c = Math.abs(u - pref) * .16 + Math.abs(u - r.u) * .10 + Math.abs(u - (r.want ?? 0)) * .12; if (J && Math.abs(u - J.u) > J.w - 3) c += J.gap ? 40 : 1.5; for (const [q, ou, or] of obs) { const t = clamp(q / (12 + v * .9), 0, 1), at = r.u + (u - r.u) * t, g = Math.abs(at - ou) - or - 1.1; if (g < 1.6) c += (1.6 - g) * 14 * (1.25 - q / hor); } if (c < best) { best = c; bu = u; } } r.want = bu;
  }
  const look = 8 + v * .62, x = cxAt(d0 + look) + r.want, want = Math.atan2(x - r.pos.x, look); let e = want - Math.atan2(r.vel.x, -r.vel.z) * .5 - r.yaw * .5; e = Math.atan2(Math.sin(e), Math.cos(e)); const steer = clamp(e * 3.6 - (r.yawRate || 0) * .42, -1, 1);
  const curve = Math.abs(slopeAt(d0 + v * 1.1) - slopeAt(d0)) * v, gapAhead = JUMPS.some(j => j.gap && j.d - d0 > 0 && j.d - d0 < 170);
  return { steer, thr: v > (o.top || 38) && !gapAhead ? .1 : 1, brk: gapAhead ? 0 : v > (o.top || 38) + 6 ? .5 : curve > 13 ? .35 : 0, boost: gapAhead && v < 36, jump: false, trick: o.tricks && r.air && r.airT > .12 && r.airT < .3 ? o.tricks(r) : null };
}
