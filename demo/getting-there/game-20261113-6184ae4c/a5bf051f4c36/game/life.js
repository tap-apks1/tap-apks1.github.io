// Small lives and things to touch, shared by the chapters: painted animals from art/common that notice the walker,
// and painted props that answer a touch. Everything here is a few sprites and a tick; nothing allocates per frame.
import { Critter } from './critters.js';
const sin = Math.sin, exp = Math.exp, clamp = (v, a, b) => (v < a ? a : v > b ? b : v), lerp = (a, b, t) => a + (b - a) * t;

// the walker and the dog turn to look at something for a moment
export function notice(S, x, t = 2.5, alert = 2.5) { S.lookX = x; S.lookT = Math.max(S.lookT || 0, t); if (alert) S.dogAlert = Math.max(S.dogAlert || 0, alert); }

// the walker stops to touch something at x: a reach (and a kneel for low things), a glance, and the dog keeps clear of it
export function touch(S, x, o = {}) {
  S.busy = o.busy !== undefined ? o.busy : 1.1; S.busyX = x; S.reachT = o.reach !== undefined ? o.reach : 1.0; if (o.kneel) S.kneelT = o.kneel;
  if (Math.abs(S.px - x) > 0.25) S.facing = x > S.px ? 1 : -1;
  notice(S, x, o.look || 3, o.alert !== undefined ? o.alert : 2);
}

// a pool of small sprites thrown into the air: sparks, spores, seeds, snow. mode 1 = glowing
export class Pool {
  constructor(W, z, cap, name, mode = 0, page, bright = 1) {
    this.W = W; this.L = W.layer(z, { cap, dynamic: true, page }); this.p = []; this.glow = mode === 1; this.k = 0; this.z = z; this.live = 0;
    for (let i = 0; i < cap; i++) this.p.push({ i: this.L.put(name, 0, -99, 0.1, { ax: 0.5, ay: 0.5, alpha: 0, mode, bright }), life: 1, max: 1, x: 0, y: 0, z: 0, vx: 0, vy: 0, g: 0, s: 0.1, gr: 0, a: 1, rot: 0, sp: 0, dr: 1, wob: 0, ph: 0, asp: 1, wx: 0 });
    W.ticks.push((S, dt, T) => { if (this.live > 0) this.tick(dt, T); });
  }
  // o: {n, name, spread, sy, vx, vs, up, grav, size, grow, life, alpha, spin, tilt, drag, wob, wind, dz}
  emit(x, y, o = {}) {
    const n = o.n || 6, W = this.W, R = Math.random;
    for (let k = 0; k < n; k++) {
      const p = this.p[this.k++ % this.p.length], sp = o.spread !== undefined ? o.spread : 0.4;
      p.x = x + (R() - 0.5) * sp; p.y = y + (R() - 0.5) * (o.sy !== undefined ? o.sy : sp * 0.4); p.z = this.z + (o.dz || 0) * (R() - 0.5);
      p.vx = (o.vx || 0) + (R() - 0.5) * (o.vs !== undefined ? o.vs : 1); p.vy = (o.up !== undefined ? o.up : 1) * (0.4 + R() * 0.9); p.g = o.grav !== undefined ? o.grav : -1;
      p.s = (o.size || 0.06) * (0.6 + R() * 0.8); p.gr = o.grow || 0; p.max = (o.life || 1.4) * (0.6 + R() * 0.8); p.life = 0; p.a = o.alpha !== undefined ? o.alpha : 1;
      p.rot = (R() - 0.5) * (o.tilt !== undefined ? o.tilt : (o.spin ? 12 : 0)); p.sp = (R() - 0.5) * (o.spin || 0); p.wx = o.wind || 0; p.dr = o.drag !== undefined ? o.drag : 1.2; p.wob = o.wob || 0; p.ph = R() * 6;
      if (o.name) { const f = W.F(o.name); this.L.s.frame(p.i, f, R() < 0.5); p.asp = f.aspect; }
    }
    this.live = 1;
  }
  tick(dt, T) {
    const s = this.L.s; let any = 0;
    for (const p of this.p) {
      if (p.life >= p.max) continue;
      p.life += dt; const u = Math.min(1, p.life / p.max); any = 1;
      p.vy += p.g * dt; p.vx *= 1 - Math.min(1, dt * p.dr); p.vy *= 1 - Math.min(1, dt * p.dr * 0.5);
      p.x += (p.vx + p.wx + sin(T * 2.3 + p.ph) * p.wob) * dt; p.y += p.vy * dt; p.rot += p.sp * dt;
      const sz = p.s * (1 + p.gr * u);
      if (this.glow) {   // embers and motes: drawn as short streaks along their flight, and they flicker as they cool
        const vx = p.vx + p.wx, v = Math.hypot(vx, p.vy), st = 1 + Math.min(2.6, v * 0.9);
        s.move(p.i, p.x, p.y, p.z); s.size(p.i, sz * st, sz * (1 - 0.25 * Math.min(1, v * 0.5))); s.rot(p.i, Math.atan2(p.vy, vx));
        s.look(p.i, u >= 1 ? 0 : p.a * Math.min(1, u * 8) * (1 - u * u) * (0.72 + 0.28 * sin(T * 23 + p.ph * 7)));
        continue;
      }
      s.move(p.i, p.x, p.y, p.z); s.size(p.i, sz * p.asp, sz); s.rot(p.i, p.rot); s.look(p.i, u >= 1 ? 0 : p.a * Math.min(1, u * 8) * (1 - u * u));
    }
    this.live = any;
  }
}

// a small animal that sits, notices the walker, and bounds away in stages: it runs ahead, stops to look back, runs again, and is gone.
// o: {x, z, h, y(x), sit: [sprite, rig], alert: [sprite, rig, h], leap: [sprite, h, rig], trot (runs on its legs instead of bounding), face, notice, flee, speed, hopL, hopH, runs: [metres...],
//     land(x, y), bark, k (idle liveliness), tailK, lift, fog, bright, shadow}
const smooth01 = (v) => { v = v < 0 ? 0 : v > 1 ? 1 : v; return v * v * (3 - 2 * v); };
export function hopper(W, o) {
  // small animals are drawn a little larger than life, as an illustrator would, so they read in the wide shot
  const K = o.scale !== undefined ? o.scale : 1.45;
  o = { ...o, h: o.h * K, sit: [o.sit[0], o.sit[1], o.sit[2] ? o.sit[2] * K : undefined], alert: o.alert ? [o.alert[0], o.alert[1], o.alert[2] * K] : undefined,
    leap: [o.leap[0], o.leap[1] * K, o.leap[2]], shW: o.shW ? o.shW * K : undefined, hopH: o.hopH * 1.25, hopL: o.hopL * 1.2, bright: (o.bright || 1) * 1.06 };
  const yFn = o.y || W.ground, alertP = o.alert || [o.sit[0], o.sit[1], o.h], runs = o.runs || [7];
  const sh = o.shadow === false ? null : W.layer(o.z - 0.02, { cap: 1, dynamic: true }), shA = o.shA || 0.55, shW = o.shW || o.h * 1.5;
  if (sh) sh.put('shadow', o.x, yFn(o.x) + 0.012, shW * 0.2, { w: shW, ay: 0.5, mode: 3, alpha: shA });
  const c = new Critter(W, o.sit[0], o.sit[1], { x: o.x, y: yFn(o.x) - 0.015, z: o.z, h: o.h, flip: o.face < 0, fog: o.fog || 0, bright: o.bright || 1, shadow: false });
  const A = { c, st: 0, stage: 0, t: 0, u: 0, left: 0, lift: 0, dir: 1, gone: false, up: false };
  (W.life = W.life || []).push(A);
  const pose = (p, face) => { c.swap(p[0], p[1], p[2] || o.h); c.w.rot = 0; c.face = face; c.y = yFn(c.x) - 0.015; };
  W.ticks.push((S, dt) => {
    if (A.gone) return;
    const d = Math.abs(c.x - S.px), dd = W.d.boat ? 99 : Math.abs(c.x - S.dog.x);
    if (A.st === 0) {                                                  // at peace: nibbling, a tail flick, an ear turning
      c.idle(dt, o.k || 1); if (o.tailK !== undefined) { c.a.tail *= o.tailK; c.push(); }
      if (d < o.notice || A.scare) { A.st = 1; A.lift = 0; notice(S, c.x); if (!A.up) { pose(alertP, c.face); A.up = true; } }
    } else if (A.st === 1) {                                           // it has seen us: up on its haunches, very still
      A.lift = lerp(A.lift, o.lift !== undefined ? o.lift : 0.1, 1 - exp(-dt * 5)); c.idle(dt, 0.35, A.lift); if (o.tailK !== undefined) { c.a.tail *= o.tailK; c.push(); }
      if (d < o.flee || dd < 1.2 || A.scare) {   // A.scare: startled from afar (a bark)
        A.scare = false;
        A.st = 2; A.t = 0; A.u = 0; A.dir = c.x >= S.px ? 1 : -1; A.left = runs[Math.min(A.stage, runs.length - 1)]; A.last = A.stage >= runs.length - 1;
        pose([o.leap[0], o.leap[2] || 'none', o.leap[1]], A.dir); A.up = false;
        if (o.bark && A.stage === 0) S.dogBark = true; notice(S, c.x + A.dir * 4, 2);
      } else if (d > o.notice + 4 && A.stage === 0 && o.alert) { A.st = 0; pose(o.sit, c.face); A.up = false; }
    } else {                                                           // bounding away
      const T = o.hopL / o.speed; A.t += dt; A.u += dt / T; if (!o.trot) c.x += dt * o.speed * A.dir; A.left -= dt * o.speed;
      if (A.u >= 1) {
        A.u -= 1; if (o.land) o.land(c.x, yFn(c.x), A.dir);
        if (A.left <= 0 && !A.last) { A.st = 0; A.stage++; pose(alertP, -A.dir); A.up = true; c.push(); if (sh) { sh.s.move(0, c.x, yFn(c.x) + 0.012); sh.s.look(0, shA); } return; }
      }
      // each hop: an arc, then a moment of contact where the body squashes into the ground before pushing off again
      const u = A.u, ua = Math.min(1, u / 0.84), hop = o.hopH * 4 * ua * (1 - ua), squash = !o.trot && u > 0.84 ? 1 - 0.12 * Math.sin((u - 0.84) / 0.16 * Math.PI) : 1;
      c.w.height = c.h * squash; c.w.u.uAnc.value.z = c.w.asp / Math.sqrt(squash);   // squash keeps its volume: shorter and wider
      if (o.trot) { c.amble(dt, o.speed, yFn); c.y -= 0.015; } else { c.y = yFn(c.x) + hop - 0.015; if (o.hopH > 0) { const a0 = Math.atan(4 * o.hopH / o.hopL) * 0.7; c.w.rot = u <= 0.84 ? A.dir * Math.atan(4 * o.hopH / o.hopL * (1 - 2 * ua)) * 0.7 : A.dir * a0 * (-1 + 2 * smooth01((u - 0.84) / 0.16)); } else c.w.rot = sin(A.t * 12) * 0.03; }   // the body follows its arc, and turns from landing to take-off while on the ground
      if (A.last) { const a = clamp(1 - (A.left < 0 ? -A.left : 0) / (o.fade || 2.5), 0, 1); c.w.alpha = a; if (a <= 0) { A.gone = true; if (sh) sh.s.look(0, 0); return; } }
      c.push();
      if (sh) { sh.s.move(0, c.x, yFn(c.x) + 0.012); sh.s.look(0, shA * (1 - 0.6 * hop / Math.max(0.01, o.hopH)) * (A.last ? clamp(1 + A.left / (o.fade || 2.5), 0, 1) : 1)); }
    }
  });
  return A;
}

// something hung where it can swing: a bell, a chime, a lantern. L: a dynamic layer; i: the sprite, anchored at its top
export function hung(W, L, i, o = {}) {
  const h = { a: 0, v: 0, k: o.k || 26, c: o.c !== undefined ? o.c : 1.1, rest: o.rest || 0, wind: o.wind !== undefined ? o.wind : 0.02, ph: Math.random() * 6 };
  h.kick = (v) => { h.v += v; };
  W.ticks.push((S, dt, T) => {
    const st = Math.min(dt, 0.033);
    h.v += (-h.k * h.a - h.c * h.v) * st; h.a += h.v * st;
    L.s.rot(i, h.rest + h.a + h.wind * sin(T * 1.3 + h.ph) * (0.6 + 0.4 * sin(T * 0.37)));
  });
  return h;
}

// a weathered post with an iron bracket, and a bell or a chime hanging from its hook
export function post(W, x, z, o = {}) {
  const g = o.y !== undefined ? o.y : W.ground(x), h = o.h || 2.05, flip = !!o.flip, f = W.F('xpost'), w = h * f.aspect;
  const L = W.layer(z, { cap: 6, dynamic: true, fog: o.fog || 0, page: 9 });
  const hx = x + (flip ? -1 : 1) * (0.77 - 0.14) * w, hy = g - h * (o.sink || 0.04) + h * 0.625;      // the hook under the arm
  const ax = flip ? 0.86 : 0.14;
  if (o.water) L.put('xpost', x, g - 0.02, -h * 0.8, { ax, flip, mode: 2, alpha: 0.4, bright: 0.75 });
  L.put('xpost', x, g - h * (o.sink || 0.04), h, { ax, flip, root: o.water ? 0 : 0.1, bright: o.bright || 1, contact: o.water ? 0 : 2.2, gy: g + 0.02 });
  const item = o.item || 'xbell', ih = o.ih || (item === 'xbell' ? 0.8 : 0.76);
  const i = L.put(item, hx, hy + 0.02, ih, { ax: item === 'xbell' ? 0.55 : 0.49, ay: 0.985, bright: o.bright || 1 });
  const swing = hung(W, L, i, item === 'xbell' ? { k: 34, c: 0.9, wind: 0.012 } : { k: 16, c: 0.7, wind: 0.05 });
  return { L, swing, x: (x + hx) / 2, hx, y: hy, ih };   // x: where to stand to reach it; hx, y: the hook
}
