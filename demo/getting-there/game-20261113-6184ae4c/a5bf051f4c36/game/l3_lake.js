// Chapter III: Mirror Lake. By canoe from sundown into dusk, built from painted art.
import * as PT from './paint.js';
import { U } from './gfx.js';
import { CAMZ } from './world.js';
import { fogs, onWater, bokeh, foreground, bits } from './kit.js';
import { Critter } from './critters.js';
import { post, touch, notice } from './life.js';
import { audio } from './audio.js';
const { v3 } = PT;
const sin = Math.sin, exp = Math.exp, clamp = (v, a, b) => (v < a ? a : v > b ? b : v), sstep = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

const lerp2 = (a, b, t) => a + (b - a) * t;

// (same rule as the forest) Hung pieces (boughs, moss beards, willow frond tips) must hang from above the top of the frame at every aspect. A tall phone frame sees far
// higher than 16:9 (the portrait pull-back), and there the whole piece and its cut top hung in the open sky. For each screen
// shape, every piece is hung (never lower than placed) so its top stays m above the highest the frame's top edge will reach on
// its layer's plane while the piece is in view: the camera is worked out for the walker at every point of the road, as main.js
// frames it (zoom/lift zones, the climb, the lead either way, the portrait hold that keeps the path 28 % up the screen).
// The pieces are set once per screen shape, so they never slide while in view; a turned screen starts over. A last guard still
// raises a piece in view whose top would show (none should); the push-in at the fire leaves them where they are.
function hangFromTop(W, L, z, m, list) {
  const cam = W.gfx.cam, d = W.d, a = cam.position.clone(), b = cam.position.clone(); let asp = 0;
  const at = (sx) => { a.set(sx, 1, 0.2).unproject(cam); b.set(sx, 1, 0.9).unproject(cam); const k = (z - a.z) / (b.z - a.z); return [a.x + (b.x - a.x) * k, a.y + (b.y - a.y) * k]; };
  for (const p of list) p.cy = p.y;
  (W.hung = W.hung || []).push(list);
  const gT = (x) => { const v = W.ground(x), c = d.climb; return c && x > c[0] ? v - (v - W.ground(c[0])) * c[1] : v; };
  const solve = () => {
    const tv = Math.tan(cam.fov * Math.PI / 360), hw1 = CAMZ * tv * cam.aspect, nz = Math.max(1, 4.5 / hw1), narrow = nz > 1.0001;
    for (const p of list) p.need = p.y;
    for (let px = (d.min || 0) - 2; px <= W.len + 2; px += 0.5) {
      const cz = d.cam ? d.cam(px) : null, zf = (cz ? cz.zoom : 1) * nz, lift = (cz && cz.lift) || 0, Zc = CAMZ * zf, th = Math.atan((0.45 - 0.35 * lift) / Zc), lm = Math.min(2.3, 0.45 * hw1 * zf), D = Zc - z;
      for (const lead of [-lm, 0, lm]) {
        const cx = px + lead, Y = narrow ? W.ground(px) - Zc * Math.tan(Math.atan(-0.44 * tv) - th) : gT(cx) + 3.05 + lift;
        const top = Y + D * Math.tan(Math.atan(tv) - th) + 0.08, hx = D * tv * cam.aspect * 1.08 + 0.3;
        for (const p of list) if (p.x + p.w > cx - hx && p.x - p.w < cx + hx && top + m > p.need) p.need = top + m;
      }
    }
    for (const p of list) if (Math.abs(p.need - p.cy) > 0.004) { p.cy = p.need; L.s.move(p.i, p.x, p.cy); }
  };
  W.ticks.push((S) => {
    if (cam.aspect !== asp) { asp = cam.aspect; solve(); }
    if ((S.push || 0) > 0.02 || S.sitting) return;
    const [xl, top] = at(-1), xr = at(1)[0], t = top + m;
    for (const p of list) { if (p.x + p.w < xl - 1 || p.x - p.w > xr + 1) continue; if (t > p.cy + 0.004) { W.hungBump = (W.hungBump || 0) + t - p.cy; p.cy = t; L.s.move(p.i, p.x, t); } }
  });
}

export async function lakeBuild(W) {
  const R = W.R, LEN = W.len;
  await W.loadArt('lake');
  W.common();
  const pines = ['lp0', 'lp1', 'lp2', 'lp3'].map((n) => W.art(n, 820, { leaf: -0.8 }));   // sized so page 1 never overflows (it wraps and paints over the glows)
  W.art('willow', 860, { leaf: -1 }); bits(W);
  { const page = W.lifePage(); ['xfrS', 'xfrL'].forEach((n) => W.art(n, 200, { page })); W.art('xdkS', 190, { page }); W.art('xdkL', 130, { page }); W.art('xswan', 280, { page }); W.art('xpost', 460, { page }); W.art('xbell', 240, { page }); }
  await W.breathe();
  const rocks = ['lr0', 'lr1', 'lr2'].map((n) => W.art(n)), boulders = ['lr3', 'lr4'].map((n) => W.art(n)); W.art('lr5');
  ['vis0', 'vis1', 'vis2'].forEach((n) => W.art(n, 540));
  const reeds = ['lw0', 'lw1', 'lw2', 'lw3', 'lw4', 'lw9', 'lw10', 'vrd0', 'vrd1', 'vrd2', 'vrd3', 'vrd4'].map((n) => W.art(n, n[0] === 'v' ? 430 : 0, { leaf: -0.9 })), lilies = ['lw5', 'lw6', 'lw7', 'lw8'].map((n) => W.art(n));
  W.art('canoe'); W.art('ld0', 0, { as: 'dock' }); W.art('ld1', 0, { as: 'lamp' }); W.art('ld2', 0, { as: 'lantA' }); W.art('ld3', 0, { as: 'lantB' });
  W.art('her0', 0, { as: 'herS' }); W.art('her1', 0, { as: 'herU' }); W.art('her2', 0, { as: 'herD' });
  const fgLow = ['fg1', 'fg2', 'fg3'].map((n) => W.art(n, 0, { scale: 0.3, as: n + 'b', leaf: -0.6 })), fgHang = [W.art('fg0', 0, { scale: 0.26, as: 'fg0b', leaf: -1 })];
  W.def('spray', 32, 32, (c, w, h) => PT.softDot(c, w, h, '#ffffff', 0.9));
  W.def('fish', 60, 26, (c, w, h) => { c.fillStyle = '#c8d4e4'; c.beginPath(); c.ellipse(w * 0.55, h * 0.5, w * 0.34, h * 0.3, 0, 0, 6.3); c.fill(); c.beginPath(); c.moveTo(w * 0.26, h * 0.5); c.lineTo(w * 0.04, h * 0.1); c.lineTo(w * 0.04, h * 0.9); c.fill(); c.fillStyle = '#7f8ea6'; c.beginPath(); c.ellipse(w * 0.55, h * 0.36, w * 0.3, h * 0.12, 0, 0, 6.3); c.fill(); });
  await W.breathe();

  // ---------------- the painted sunset: everything the water mirrors
  W.backdrop({ a: W.tex.back, b: W.tex.back2, aspect: W.man.back.back[0] / W.man.back.back[1], sun: [0.672, 0.475], zoom: 1.06, vo: 0, haze: [0.445, 0.56, 0.3, 0] });
  W.toFront();
  const [wx0, wx1] = W.span(-200);
  W.makeWater({ x0: wx0 - 200, x1: wx1 + 200, y: 0, zFar: -420, zNear: 60, deep: v3('#1d1c48'), glint: 1.0, calm: 1 });
  W.mist(-110, -1, 9, { alpha: 0.34, scale: 0.012, speed: 0.006, glow: 0.6 });
  const isle = (z, x, n, fog, scale) => {
    const L = W.layer(z, { fog, cap: 80 });
    onWater(L, rocks[(R() * 3) | 0], x, 0, 2.6 * scale, { w: 9 * scale, sink: 0.1 });
    for (let i = 0; i < n; i++) { const dx = (R() - 0.5) * 6.5 * scale, h = (8 + R() * 8) * scale * (1 - Math.abs(dx) / (7 * scale)); onWater(L, pines[(R() * 4) | 0], x + dx, 1.3 * scale, h, { sway: 0.004, flip: R() < 0.5, sink: 0 }); }
    onWater(L, rocks[(R() * 3) | 0], x + 4.5 * scale, 0, 1.6 * scale, { w: 5.5 * scale, sink: 0.1, flip: true });
  };
  isle(-84, 38, 7, 0.22, 1.5); isle(-80, 150, 8, 0.22, 1.6); isle(-52, 96, 6, 0.13, 1.2); isle(-46, 196, 6, 0.13, 1.1); isle(-30, 54, 5, 0.06, 1.0); isle(-26, 138, 4, 0.05, 0.9);
  await W.breathe();
  // willow on a spit of land, reeds and lilies
  const N1 = W.layer(-13, { fog: 0.02, cap: 440 });
  onWater(N1, 'vis1', 112, 0, 5.2, { sink: 0.14, leaf: 0.8 }); onWater(N1, 'vis0', 64, 0, 3.6, { sink: 0.14 }); onWater(N1, 'vis2', 150, 0, 4.4, { sink: 0.14, flip: true });   // islets of their own, so the willow isn't the only island
  for (const x of [22, 176]) { N1.put('willow', x, -0.02, -8.4, { mode: 2, alpha: 0.4, bright: 0.7 }); N1.put('willow', x, 0.55, 10.5, { sway: 0.006, flip: x > 100 }); onWater(N1, rocks[1], x, 0, 2.2, { w: 9, sink: 0.12 }); }   // the island is drawn over the willow's foot, so the trunk grows out of it
  for (let i = 0; i < 90; i++) { const x = -10 + R() * (LEN + 30), cl = sin(x * 0.11) * sin(x * 0.037 + 2); if (cl < 0.15) continue; onWater(N1, reeds[(R() * reeds.length) | 0], x, 0, 1.7 + R() * 1.4, { wl: 1, sway: 0.035, dz: R() * 6, flip: R() < 0.5 }); }
  const LP = W.layer(-5, { cap: 200 });
  for (let i = 0; i < 80; i++) { const x = -6 + R() * (LEN + 20), cl = sin(x * 0.09 + 1) * sin(x * 0.031); if (cl < 0.1) continue; LP.put(lilies[(R() * 4) | 0], x, -0.06, 0.4 + R() * 0.2, { dz: -1.3 - R() * 4.5, flip: R() < 0.5 }); }   // all of them well behind the canoe's track: nearer, their flowers peeked over the far gunwale as if they were in the boat
  // herons
  const HL = W.layer(-7.5, { cap: 8, dynamic: true });
  const herons = [58, 132].map((x) => { onWater(N1, boulders[0], x, 0, 0.9, { w: 2.2, dz: 5.4, sink: 0.25 }); return { x, y: 0.5, st: 0, t: 0, i: HL.put('herU', x, 0.5, 1.6, { alpha: 0 }), c: new Critter(W, 'herS', 'heron', { x, y: 0.5, z: -7.5, h: 1.6, shadow: false }) }; });
  W.mist(-7, -0.3, 2.6, { alpha: 0.2, scale: 0.05, speed: 0.02, glow: 0.7 });
  // floating lanterns
  const LN = W.layer(-4, { cap: 200, dynamic: true }), lanF = [];
  for (let i = 0; i < 34; i++) {
    const x = 142 + R() * 66, dz = -26 + R() * 23.4, nm = R() < 0.5 ? 'lantA' : 'lantB';
    if (x > 190.5) continue;   // (just behind the end dock they seemed to sit on its deck)
    const a = LN.put('glowA', x, -1.1, 2.8, { w: 0.55, ax: 0.5, ay: 0.5, dz, mode: 1, alpha: 0.32, phase: i * 2.1 });
    const b = LN.put(nm, x, -0.06, 0.62, { dz, mode: 3, sway: 0.02, phase: i });
    const c = LN.put('glowA', x, 0.3, 2.4, { ax: 0.5, ay: 0.5, dz, mode: 1, alpha: 0.4, phase: i * 2.1 });
    lanF.push({ x, z: -4 + dz, a, b, c, k: 1 });
    if (dz > -9) W.light(x, 0.35, -4 + dz, [1, 0.6, 0.28], 0.85, 3.4, 0.15);
  }
  // a far lantern that lines up on screen with the camper's or Moss's head thins away while they pass in front of it (it sat on the
  // camper's red hat like a paper crown)
  W.ticks.push((S, dt) => {
    const A = U.uOccA.value, B = U.uOccB.value, ek = 1 - Math.exp(-dt * 6);
    for (const l of lanF) {
      if (Math.abs(l.x - S.px) > 6) { if (l.k < 1) { l.k = 1; LN.s.look(l.a, 0.32); LN.s.look(l.b, 1); LN.s.look(l.c, 0.4); } continue; }
      const p = W.gfx.project(l.x, 0.2, l.z), q = (O) => Math.hypot((p[0] - O.x - O.z * 0.5) / (O.z * 1.4), (p[1] - O.y - O.w * 0.5) / (O.w * 0.95));
      const want = sstep(0.75, 1.25, Math.min(q(A), q(B)));
      l.k += (want - l.k) * ek; LN.s.look(l.a, 0.32 * l.k); LN.s.look(l.b, l.k); LN.s.look(l.c, 0.4 * l.k);
    }
  });
  // docks
  const DK = W.layer(-1.3, { cap: 40 });
  for (const x of [3, 197.5]) { const dz = x > 100 ? -1.6 : 0; DK.put('dock', x, 1.25, -1.7, { w: 7, mode: 2, alpha: 0.35, dz }); DK.put('dock', x, -0.6, 2.7, { w: 7, dz }); }
  for (const x of [6.4, 194.6, 200.4]) { W.light(x + 0.5, 3.0, -1.2, [1, 0.74, 0.4], 1.5, 5.5, 0.1); DK.put('lamp', x, 1.2, 2.9, {}); DK.put('glow', x + 0.5, 3.2, 5, { ax: 0.5, ay: 0.5, mode: 1, alpha: 0.5, phase: x }); DK.put('glow', x + 0.5, -1.4, 4, { w: 0.9, ax: 0.5, ay: 0.5, mode: 1, alpha: 0.35, phase: x }); }
  // ripples, fish
  const RP = W.layer(0.3, { cap: 40, dynamic: true });
  const rings = []; for (let i = 0; i < 36; i++) rings.push({ i: RP.put('ring', 0, -50, 0.1, { ax: 0.5, ay: 0.5, mode: 3, alpha: 0 }), life: 1, x: 0, z: 0, w: 1, a: 0.5 });
  let rk = 0; const ripple = (x, z, w, a = 0.5) => { const r = rings[rk++ % rings.length]; r.life = 0; r.x = x; r.z = z; r.w = w; r.a = a; };
  // ---------------- life on the water, between the far lilies and the canoe
  // a duck and her ducklings: they paddle ahead of the canoe for a while, then make for the reeds
  const DL = W.layer(-2.6, { cap: 8, dynamic: true, page: 9 });
  const ducks = [0, 1, 2, 3].map((k) => { const nm = k ? 'xdkL' : 'xdkS', h = k ? 0.28 : 0.56, x = 84 - (k ? 0.4 + k * 0.5 : 0); DL.put(nm, x, -0.02, -h * 0.8, { mode: 2, alpha: 0.4, bright: 0.75 }); return { x, z: -3.6, h, ph: k * 1.3, i: DL.put(nm, x, -h * 0.04, h, {}) }; });
  const fam = { st: 0, t: 0, v: 0.3, wake: 0, a: 1 };
  W.ticks.push((S, dt, T) => {
    if (fam.st === 3) return;
    const m = ducks[0], d = m.x - S.px, e = (r) => 1 - exp(-dt * r);
    if (fam.st === 0 && d < 10.5) { fam.st = 1; notice(S, m.x, 4, 3); }
    if (fam.st === 1 && d < 6.8) { fam.st = 2; fam.t = 0; S.dogBark = true; notice(S, m.x + 3, 3, 2); }
    fam.v += ((fam.st === 0 ? 0.3 : fam.st === 1 ? 2.3 : 3.6) - fam.v) * e(1.4); m.x += fam.v * dt;
    if (fam.st === 2) { fam.t += dt; m.z += (-8.5 - m.z) * e(0.7); fam.a = clamp(1 - (fam.t - 4.2) / 2, 0, 1); if (fam.a <= 0) fam.st = 3; }
    fam.wake -= dt * fam.v; if (fam.wake < 0) { fam.wake = 0.55; ripple(m.x - 0.25, m.z, 0.5 + fam.v * 0.25, 0.4 * fam.a); }
    for (let k = 0; k < 4; k++) {
      const b = ducks[k]; if (k) { const p = ducks[k - 1]; b.x += (p.x - (k === 1 ? 0.68 : 0.48) - b.x) * e(4); b.z += (p.z - b.z) * e(3); }
      const bob = sin(T * 2.3 + b.ph) * 0.012;
      DL.s.move(b.i, b.x, bob - b.h * 0.04, b.z); DL.s.rot(b.i, sin(T * 6.5 + b.ph) * 0.022 * Math.min(2, fam.v)); DL.s.look(b.i, fam.a);
      DL.s.move(b.i - 1, b.x, -0.02, b.z); DL.s.look(b.i - 1, 0.4 * fam.a);
    }
  });
  // frogs on lily pads: each one waits until the bow is nearly on it, then goes in with a plop
  // (on the near side of the canoe's track, made after the canoe so they draw in front of it, like the drifting lanterns: just behind
  // the hull at z -4 the pads met the far gunwale on screen and a frog seemed to sit in the boat, once on the camper's shoulder)
  let PD = null, FR = null, frogs = [];
  const frS = W.F('xfrS'), frL = W.F('xfrL');
  const makeFrogs = () => { PD = W.layer(2.55, { cap: 8 }); FR = W.layer(2.6, { cap: 8, dynamic: true, page: 9 });
    frogs = [[31, 2.75], [33.4, 3.15], [35.3, 2.7], [97.5, 2.8], [100, 3.2], [102.3, 2.7]].map(([x, z], k) => {
      PD.put(lilies[3], x, -0.07, 0.44, { dz: z - 0.03 - PD.z, flip: k % 2 === 1 });
      return { x, z, st: 0, t: 0, ph: k * 1.7, i: FR.put('xfrS', x + 0.04, 0.03, 0.4, { dz: z - FR.z }) };
    }); };
  W.ticks.push((S, dt, T) => {
    for (const f of frogs) {
      if (f.st === 2) continue;
      if (f.st === 0) {
        const k = 1 + 0.035 * sin(T * 3.1 + f.ph) * (0.5 + 0.5 * sin(T * 0.6 + f.ph)); FR.s.size(f.i, 0.4 * frS.aspect * (2 - k), 0.4 * k);
        if (f.x - S.px < 4.3 && f.x > S.px) { f.st = 1; f.t = 0; FR.s.frame(f.i, frL, false); FR.s.size(f.i, 0.44 * frL.aspect, 0.44); notice(S, f.x, 2, 2); }
        continue;
      }
      f.t += dt / 0.5; const u = Math.min(1, f.t), x = f.x + 0.04 + u * 1.3;
      FR.s.move(f.i, x, 0.03 + 0.6 * 4 * u * (1 - u) - 0.1 * u, f.z); FR.s.rot(f.i, 0.75 - 1.7 * u);
      if (u >= 1) { f.st = 2; FR.s.look(f.i, 0); ripple(x, f.z, 0.9, 0.65); ripple(x, f.z, 1.6, 0.4); W.puff(x, 0.06, { n: 5, size: 0.05, grow: 0.5, up: 1.5, spread: 0.9, life: 0.45, alpha: 0.75, grav: -6, z: f.z }); }
    }
  });
  // a swan among the lanterns: it glides along ahead of the bow for a stretch, then lets the canoe go by (out at -7.4: at -3, once the
  // canoe had passed it, its neck stood up behind the camper as if it were riding in the boat)
  const SWR = W.layer(-7.43, { cap: 1, dynamic: true, page: 9 }), sw = { x: 159, st: 0, t: 0, v: 0, wake: 0 };
  SWR.put('xswan', sw.x, -0.02, -0.76, { mode: 2, alpha: 0.42, bright: 0.75 });
  const swan = new Critter(W, 'xswan', 'swan', { x: sw.x, y: -0.045, z: -7.4, h: 0.95, bright: 1.05, shadow: false });
  W.ticks.push((S, dt, T) => {
    const d = sw.x - S.px;
    if (sw.st === 0 && d < 11) { sw.st = 1; notice(S, sw.x, 4, 3); }
    if (sw.st === 1 && d < 5.6) { sw.st = 2; sw.t = 0; }
    if (sw.st === 2) { sw.t += dt; if (sw.t > 11 || sw.x > 180) { sw.st = 3; sw.t = 0; } }
    if (sw.st < 3 && sw.lp !== undefined && Math.abs(S.px - sw.lp) > 1 && sw.x < S.px + 2.5) sw.x = S.px + 4.4;   // a jump of the canoe (the test hook) never lands it ahead of the swan: it always swims ahead of the bow
    sw.lp = S.px;
    // when it is done keeping company it does not let the canoe pass it (overtaken, it sat behind the camper's head, in the boat):
    // it swims on ahead and away out over the open water, smaller and smaller, and is gone
    const want = sw.st === 0 ? 0.1 : sw.st === 1 ? 0.6 : sw.st === 2 ? clamp((S.px + 4.4 - sw.x) * 1.2 + S.vel, 0.3, 3.5) : Math.max(2.4, S.vel + 0.9);
    sw.v += (want - sw.v) * (1 - exp(-dt * 1.3)); sw.x += sw.v * dt;
    const sz = sw.st === 3 ? -7.4 - 4.8 * clamp(sw.t / 5, 0, 1) ** 1.5 : -7.4, sa = sw.st === 3 ? clamp(1 - (sw.t - 3) / 2, 0, 1) : 1;
    if (sw.st === 3) sw.t += dt;
    swan.x = sw.x; swan.y = -0.045 + sin(T * 1.1) * 0.01; swan.w.u.uAlpha.value = sa; swan.idle(dt, 1.2, -0.05 * sw.v);
    if (sw.st === 0 && sin(swan.t * 0.31) > 0.95) { swan.a.neck = -0.55; swan.a.head = -0.5; swan.push(); }    // a dip of the head now and then
    swan.w.place(swan.x, swan.y, sz);
    SWR.s.move(0, sw.x, -0.02, sz - 0.03); SWR.s.look(0, 0.42 * sa);
    sw.wake -= dt * sw.v; if (sw.wake < 0 && sa > 0.05) { sw.wake = 0.7; ripple(sw.x - 0.5, sz, 0.9 + sw.v * 0.3, 0.4 * sa); }
  });
  // three lanterns have drifted in close (on the near side of the canoe's track, made after the canoe so they draw in front of it:
  // behind it they sat in the boat): a nudge sends one off across the water. And a bell on the old mooring post
  let nudge = [];
  const NZ = 4.1;   // (at 2.9 its top still came up over the hull under Moss)   // a clear stretch of water in front of the hull (at 1.2 a lantern sat on the bow, over the hull and Moss)
  const makeNudge = () => { const NL = W.layer(NZ, { cap: 9, dynamic: true }); nudge = [150.5, 164, 176.5].map((x, k) => {
    const o = { x, z: NZ, vx: 0, vz: 0, t: 99, rip: 0, L: NL, l: W.light(x, 0.35, NZ, [1, 0.6, 0.28], 0.85, 3.4, 0.15) };
    o.r = NL.put('glowA', x, -1.1, 2.8, { w: 0.55, ax: 0.5, ay: 0.5, mode: 1, alpha: 0.35, phase: k * 2.1 });
    o.i = NL.put(k % 2 ? 'lantA' : 'lantB', x, -0.06, 0.62, { mode: 3, phase: k });
    o.g = NL.put('glowA', x, 0.3, 2.4, { ax: 0.5, ay: 0.5, mode: 1, alpha: 0.45, phase: k * 2.1 });
    W.interact({ x: () => o.x - 0.6, r: 2.7, hint: 'nudge the lantern', y: 1.3, z: NZ, onAct: (S) => { o.t = 0; o.vx = 1.3 + S.vel * 0.6; o.vz = -0.12; touch(S, o.x, { busy: 0, reach: 1.3 }); ripple(o.x, o.z, 1.3, 0.6); } });
    return o;
  }); };
  const MZ = -10.2, moor = post(W, 118, MZ, { water: true, y: 0, h: 2.5, sink: 0.22, item: 'xbell' });   // far enough back that its foot in the water shows above the far gunwale (at -4.6 the hull hid it: a mast growing out of the canoe)
  W.interact({ x: moor.hx - 1.4, r: 1.6, hint: 'ring the bell', y: moor.y + 0.5, z: MZ, once: false, again: 2.5, onAct: (S) => { moor.swing.kick(4.2); touch(S, moor.hx, { busy: 0, reach: 1.1 }); audio.ringBell(); S.dogBark = true; ripple(118, MZ + 0.2, 1.2, 0.8); ripple(118, MZ + 0.2, 2.4, 0.55); ripple(118, MZ + 0.2, 3.6, 0.35); } });
  let trailT = 0;
  W.ticks.push((S, dt) => {
    for (const o of nudge) {
      if (o.t > 9) continue;
      o.t += dt; o.x += o.vx * dt; o.z += o.vz * dt; const dr = 1 - Math.min(1, dt * 0.45); o.vx *= dr; o.vz *= dr;
      const bob = exp(-o.t * 1.4) * sin(o.t * 9) * 0.05, fl = 1 + 1.3 * exp(-o.t * 1.2);
      const NL = o.L; NL.s.move(o.i, o.x, -0.06 + bob, o.z); NL.s.rot(o.i, exp(-o.t * 1.1) * sin(o.t * 7) * 0.13);
      NL.s.move(o.r, o.x, -0.9, o.z); NL.s.look(o.r, 0.35 * fl); NL.s.move(o.g, o.x, 0.3 + bob, o.z); NL.s.look(o.g, 0.45 * fl);
      o.l.x = o.x; o.l.z = o.z; o.l.i = 0.85 * fl;
      o.rip -= dt; if (o.rip < 0 && o.t < 5) { o.rip = 0.8; ripple(o.x - 0.2, o.z, 1.0, 0.4); }
    }
    // a hand trailed in the water (space, with nothing else in reach)
    if (S.trail > 0) { trailT -= dt; if (trailT < 0) { trailT = 0.2; { const th = W.camper && W.camper.trailHand; ripple(th ? S.px + th[0] : S.px + 0.55, th ? th[2] : 0.75, 0.55 + Math.abs(S.vel) * 0.12, 0.45); } } }
  });
  const FS = W.layer(-3, { cap: 2, dynamic: true }); const fish = { i: FS.put('fish', 0, -9, 0.22, { ax: 0.5, ay: 0.5, alpha: 0 }), t: 9, x: 0, z: 0 };
  let wakeT = 0, fishT = 3, flies = null;
  W.ticks.push((S, dt, T) => {
    if (S.splash) {   // the paddle bites: on far-side strokes the blade is hidden behind the hull, so only a ring spreads out from behind it
      S.splash = false; const bx = S.px + W.camper.blade[0];
      if (W.camper.bladeSide === -1) ripple(bx, -0.9, 1.5, 0.45);
      else { ripple(bx, 0.5, 1.5, 0.6); W.puff(bx, 0.1, { n: 6, size: 0.07, grow: 0.6, up: 1.8, vx: -0.8, spread: 1.6, life: 0.55, alpha: 0.75, grav: -6, z: 0.5 }); }
    }
    if (fish.t < 1) { fish.t += dt / 0.85; const u = Math.min(1, fish.t); FS.s.move(fish.i, fish.x + u * 1.1, Math.sin(u * Math.PI) * 0.85 - 0.05, fish.z); FS.s.rot(fish.i, 0.9 - u * 1.8); FS.s.look(fish.i, u >= 1 ? 0 : 1); if (u >= 1) { ripple(fish.x + 1.1, fish.z, 1.3, 0.55); W.puff(fish.x + 1.1, 0.1, { n: 5, size: 0.06, grow: 0.5, up: 1.4, spread: 1.4, life: 0.5, alpha: 0.7, grav: -6, z: fish.z }); } }
    wakeT -= dt * Math.abs(S.vel); if (wakeT < 0) { wakeT = 1.1; ripple(S.px - 2.2, 0.2, 2.2, 0.35); ripple(S.px + 2.3, -0.2, 1.6, 0.3); }
    fishT -= dt; if (fishT < 0) { fishT = 2.5 + R() * 5; const fx = S.px + 4 + R() * 14, fz = -9 + R() * 8; ripple(fx, fz, 1.2 + R(), 0.5); if (R() < 0.6) { fish.t = 0; fish.x = fx; fish.z = fz; } }
    for (const r of rings) { if (r.life >= 1) continue; r.life = Math.min(1, r.life + dt / 2.8); const w = r.w * (0.35 + 1.9 * r.life); RP.s.move(r.i, r.x, 0.0, r.z); RP.s.size(r.i, w, w * 0.17); RP.s.look(r.i, Math.pow(1 - r.life, 1.4) * r.a); }
    for (const h of herons) {
      const dist = h.x - S.px;
      if (h.st < 2) { const c = h.c; c.idle(dt, h.st ? 0.4 : 1.4); if (h.st) { c.a.neck = lerp2(c.a.neck, -0.22, 0.1); c.a.head = lerp2(c.a.head, 0.3, 0.1); c.push(); } else if (Math.sin(c.t * 0.37) > 0.93) { c.a.neck = 0.5 * Math.sin(c.t * 9); c.a.head = -0.4; c.push(); } }
      if (h.st === 0 && dist < 15) { h.st = 1; S.dogAlert = 3; }
      if (h.st === 1 && dist < 8) { h.st = 2; S.dogBark = true; ripple(h.x, -7.5, 1.6, 0.5); h.c.w.alpha = 0; }
      if (h.st === 2) { h.t += dt; h.x += dt * (2 + h.t * 2.2); h.y += dt * (0.5 + h.t * 0.9); HL.s.frame(h.i, W.F((h.t * 3.2) % 1 < 0.5 ? 'herU' : 'herD'), false); HL.s.size(h.i, 2.4, 2.2); HL.s.move(h.i, h.x, h.y + 0.6); HL.s.look(h.i, clamp(1 - (h.t - 4.5) / 1.5, 0, 1)); }
    }
    if (flies) flies.u.uAlpha.value = clamp((S.px - 95) / 55, 0, 1) * 0.9;
  });
  W.actors({ boat: true });
  W.puffs(['spray'], 50);
  makeNudge(); makeFrogs();
  // ---------------- near reeds and soft foreground
  const N2 = W.layer(3, { cap: 280, bright: 0.7 });
  for (let i = 0; i < 70; i++) { const x = -6 + R() * (LEN + 20), cl = sin(x * 0.13 + 4) * sin(x * 0.041 + 1); if (cl < 0.25) continue; const n = reeds[(R() * reeds.length) | 0], h0 = 1.4 + R() * 1.1, dz = 3 + R() * 3, hMax = 3.05 - 0.134 * (20 - (3 + dz)) - 0.08; onWater(N2, n, x, 0, Math.min(h0, hMax), { wl: 1, sway: 0.04, dz, flip: R() < 0.5 }); }   // nearer the lens (z 6-9) and no taller than keeps their tops under the canoe's gunwale on screen (camera ~3 m up, 20 m back): taller and closer, a clump hid the camper for metres at a time
  // (hangH: only the frond tips come into the top of the frame; at 3.4 they hung far down over the islands and the sun with no trunk in view)
  // the frond tips hang only where a willow stands in view (out over open water they read as foliage floating with no tree)
  { const FG = foreground(W, fgLow, null, { gap: [6, 18], hr: [2.4, 4], drop: 3.2 }); const fgL = []; for (const x of [17, 28, 171, 182]) { const y = W.ground(x) + 6.4 + R() * 0.3, h = 1.5 + R() * 0.9; fgL.push({ i: FG.put(fgHang[0], x, y, h, { sway: -0.03, ay: 1, flip: R() < 0.5, bright: 0.8 }), x, y, w: h * W.F(fgHang[0]).aspect * 0.5 + 0.1 }); } hangFromTop(W, FG, 10, 1.1, fgL); }
  // ---------------- air
  bokeh(W, [1, 0.7, 0.5], 16, 0.07);
  W.particles({ n: 9, kind: 7, bits: ['xdrag', 'xdrag', 'xbf1', 'xdrag'], box: [46, 1.6, 7], y0: 0.5, z0: -5, vel: [0.25, 0], wob: [2.2, 0.5, 1.6], size: [0.13, 0.18], lit: 1, seed: 3 });
  flies = W.particles({ n: 110, kind: 0, box: [50, 5, 22], y0: 0.3, z0: -16, vel: [0.05, 0.02], wob: [0.9, 0.6, 0.7], size: [0.12, 0.26], col: [0.95, 1, 0.5], alpha: 0, tw: 2.4, twAmt: 1 });
  W.particles({ n: 6, kind: 8, bits: ['xspU', 'xspD'], box: [160, 12, 40], y0: 16, z0: -140, vel: [2.2, 0], wob: [3, 1.5, 0.5], size: [0.89, 1.53], alpha: 0.85, col: [0.22, 0.2, 0.3], lit: 0.4 });
  W.particles({ n: 60, kind: 0, box: [50, 8, 20], y0: 0.5, z0: -12, vel: [0.1, 0.03], wob: [0.5, 0.3, 0.5], size: [0.04, 0.1], col: [1, 0.8, 0.6], alpha: 0.5, tw: 2, twAmt: 0.7 });
}
