// Reindeer Road's added magic (12-16, magXR). Rules in l34_zone.js: Z.layer('all', z, opts) for every layer, Z.R for chance, own art
// folder (art/xr_magic, cut by artgen/cut_xr_magic.py) and atlas page.
//   1 the fire fox (x 208-251): in northern legend an arctic fox sweeps the snow with its tail and the sparks become the northern lights. It
//     trots in to meet the pair, sweeps its tail once and the sparks become the aurora, then goes ahead, waits for them, looks back, and stands on the
//     last rise with its tail of light, past dark trail markers that light as it goes by. (A first glimpse of it between the trees at x ~50.)
//     Its trot is rigged from a painted puppet (artgen/fox_xr_magic.py): 24 frames picked by the ground covered, so its paws stay planted.
//   2 the ice lanterns (x 108-147): dark until the reindeer's bell passes, then one by one a string of lights grows along the lake, mirrored in
//     the ice; a boy on a kicksled lights the last three by hand. None lights before the caravan's signature is over.
//   3 the camp's tree (x 171): two children hang the last straw star, then its candles light from the bottom to the top.
//   4 the small living things: a herd between the birches, an owl that follows the sled with its head, snow sliding off the boughs,
//     big soft flakes near the lens, shadows moving inside the lit tents, juniper sparks from the fire.
// Nothing here changes the chapter: its state is only read (W.dbgXr: V the ride, H the moments, sg the caravan's hold, au the aurora's beat).
import * as PT from './paint.js';
import { Pool } from './life.js';
const sin = Math.sin, cos = Math.cos, abs = Math.abs, PI = Math.PI, clamp = (v, a, b) => (v < a ? a : v > b ? b : v), lerp = (a, b, t) => a + (b - a) * t;
const sstep = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }, ease = (dt, r) => 1 - Math.exp(-dt * r), frac = (x) => x - Math.floor(x);
const PG = 10, WY = -0.1, DEER = 3.1;   // the atlas page; the ice's level; the bell hangs this far ahead of the camper

export async function load(W, Z) {
  Z.ok = await Z.art(); if (!Z.ok) return;
  const P = W.page(PG), gl = (n, c) => P.def(n, 128, 128, (x, w, h) => PT.glow(x, w, h, c), 1, true);
  gl('mgA', '#ff7a1e'); gl('mgG', '#5cffa6'); gl('mgW', '#e8fbff'); gl('mgS', '#ffa040');
  // the rise with no relief of its own (the bevelled edge made a grey loaf of it), and two low drifts of the chapter's for its ends
  if (Z.imgs.rise) P.def('riseF', 1000, Math.round(1000 * Z.imgs.rise.height / Z.imgs.rise.width), (c, w, h) => c.drawImage(Z.imgs.rise, 0, 0, w, h), 1, true);
  for (const n of ['pl1', 'pl2']) { const im = W.imgs[n]; if (im) P.def('mdr' + n[2], 420, Math.round(420 * im.height / im.width), (c, w, h) => { c.drawImage(im, 0, 0, w, h); c.globalCompositeOperation = 'source-atop'; c.globalAlpha = 0.5; c.fillStyle = '#dfe6f0'; c.fillRect(0, 0, w, h); c.globalAlpha = 1; c.globalCompositeOperation = 'destination-out'; const g = c.createLinearGradient(0, h * 0.5, 0, h); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(0.9, 'rgba(0,0,0,1)'); c.fillStyle = g; c.fillRect(0, 0, w, h); }, 1, true); }
  // spruces of the chapter's own for the trees that shake their snow off
  for (const n of ['sp0', 'sp1', 'sp3']) { const im = W.imgs[n]; if (im) { const h = 480, w = Math.round(im.width * h / im.height); P.def('m' + n, w, h, (c) => c.drawImage(im, 0, 0, w, h), 1); } }
}

export function build(W, Z) {
  if (!Z.ok) return;
  const g = Z.g, M = Z.meta, F = (n) => W.F(n), asp = (n) => (F(n) || { aspect: 1 }).aspect, R = Z.R, rnd = (a, b) => a + R() * (b - a);
  const X = W.dbgXr || {}, XV = X.V || { ride: false }, XH = X.H || {}, sg = X.sg || { st: 9, t: 99 }, au = X.au || { st: 0, t: 0 };
  const LY = (z, o = {}) => { const L = Z.layer('all', z, { page: PG, dynamic: true, cap: 20, ...o }); L.z = z; return L; };
  // a Pool whose layer is slotted in by depth like every other
  const PW = { layer: (z, o) => Z.layer('all', z, o), ticks: W.ticks, F: W.F.bind(W) };
  const pool = (z, cap, name, mode = 0, bright = 1, round = false) => { const p = new Pool(PW, z, cap, name, mode, PG, bright); if (round) p.glow = false; return p; };   // (round: motes that float, not streaks of embers)
  const sfx = (n, o) => Z.sfx && Z.sfx(n, o);
  const near = (S, x, d = 26) => abs(x - S.camX) < d;
  const put = (L, n, x, y, o = {}) => { const m = M[n] || { m: 1, foot: 0.5 }; return L.put(n, x, y, (o.h || m.m), { ax: o.flip ? 1 - m.foot : m.foot, ay: 0, root: 0.02, ...o }); };
  const shade = (L, x, w, a = 0.4, dz = -0.01) => L.put('shadow', x, g(x) + 0.02, 0.12 + w * 0.03, { w, ay: 0.5, mode: 3, alpha: a, dz, root: 0 });
  const camW = (z) => { const c = W.gfx.cam; return (c.position.z - z) * Math.tan(c.fov * PI / 360) * c.aspect; };
  const D = { fox: null, lan: null, tree: null, kid: null, fl: null }; W.dbgMag = D;
  let T = 0;
  const bdl = X.K && X.K.BDL ? X.K.BDL.s.mesh : null, below = (L, k) => { if (bdl && L.s.mesh.renderOrder > bdl.renderOrder) L.s.mesh.renderOrder = bdl.renderOrder - k; return L; };   // (x2b, -9: their layer was made before the camp's)

  // a figure of several paintings: ONE opaque painting at a time (x2b: no ghost doubles); a change of pose is a small dip, the swap at its lowest, and a spring back
  // o: {H: {pose: metres}, flip, bright, dz, sh: shadow width, br: breathing, dip}
  function fig(L, names, x, y, z, o = {}) {
    const f = { x, y, z, cur: names[0], want: names[0], a: 1, rot: 0, br: o.br !== undefined ? o.br : 0.006, ph: R() * 6, bright: o.bright || 1, t: -1, dip: o.dip !== undefined ? o.dip : 0.05, gap: o.gap || 0.07 };
    f.sh = o.sh ? L.put('shadow', x, y + 0.02, 0.12 + o.sh * 0.03, { w: o.sh, ay: 0.5, mode: 3, alpha: 0.4, dz: (o.dz || 0) - 0.01, root: 0 }) : -1;
    f.it = names.map((n, i) => { const m = M[n], h = (o.H && o.H[n]) || m.m; return { n, h, w: h * asp(n), on: !i, i: L.put(n, x, y, h, { ax: o.flip ? 1 - m.foot : m.foot, ay: 0, flip: !!o.flip, root: o.root !== undefined ? o.root : 0.02, alpha: i ? 0 : 1, bright: f.bright, dz: o.dz || 0 }) }; });
    f.set = (n) => { if (n !== f.want && M[n]) { f.want = n; if (f.t < 0) f.t = 0; } };
    f.snap = (n) => { f.want = f.cur = n; f.t = -1; };
    f.tick = (dt) => { let d = 0;
      if (f.t >= 0) { f.t += dt; if (f.cur !== f.want && f.t >= f.gap) { f.cur = f.want; f.t = f.gap; } d = f.t < f.gap ? f.dip * sstep(0, f.gap, f.t) : f.dip * Math.exp(-(f.t - f.gap) * 9) * cos((f.t - f.gap) * 15); if (f.t > 0.6) f.t = -1; }
      const b = (1 + f.br * sin(T * 1.6 + f.ph)) * (1 - d);
      for (const q of f.it) { const c = q.n === f.cur; if (!c) { if (q.on) { q.on = false; L.s.look(q.i, 0); } continue; } q.on = true; L.s.look(q.i, f.a, f.bright); L.s.move(q.i, f.x, f.y, f.z); L.s.rot(q.i, f.rot); L.s.size(q.i, q.w * (1 + d * 0.5), q.h * b); }
      if (f.sh >= 0) { L.s.move(f.sh, f.x, f.y + 0.02, f.z - 0.01); L.s.look(f.sh, 0.4 * f.a); } };
    return f;
  }

  // ================================================================ the forest
  // ---- a small herd grazing between the birches: each moves its head and neck on its own slow beat (five painted turns of one painting)
  { const at = [[30.4, 'ha', -7.4, false, 1], [33.4, 'hb', -8.6, true, 1], [28.4, 'hd', -8.8, false, 0.98], [26.5, 'he', -6.3, false, 1], [34.9, 'hf', -6.3, false, 1], [52.2, 'hc', -10.4, true, 0.97], [55.2, 'hd', -9.2, true, 0.97]];
    const L = below(LY(-7.4, { cap: 20 }), 0.02);
    const A = at.sort((a, b) => a[2] - b[2]).map(([x, n, z, fl, br], k) => { const m = M[n + '2']; shade(L, x, m.m * asp(n + '2') * 0.8, 0.36, z + 7.39); return { x, n, fl, z, cur: 2, k, i: put(L, n + '2', x, g(x) - 0.05, { flip: fl, dz: z + 7.4, bright: br }) }; });
    W.ticks.push((S, dt) => { if (!near(S, 40, 45)) return; for (const a of A) {
      const gz = 'bdf'.includes(a.n[1]), t = T * (0.5 + 0.07 * a.k) + a.k * 2.1, u = gz ? (sin(t * 2.3) * 0.5 + 0.5) * 1.6 + (sstep(0.82, 1, sin(t * 0.31)) ? -0.4 : 1.2) : 2 + 2.2 * sin(t * 0.55) * sstep(-0.2, 0.5, sin(t * 0.23 + 1));
      a.u = lerp(a.u === undefined ? 2 : a.u, u, ease(dt, 3)); const k = clamp(Math.round(a.u), 0, 4);
      if (k !== a.cur && abs(a.u - a.cur) > 0.6) { a.cur = k; L.s.frame(a.i, F(a.n + k), a.fl); } } }); }

  // ---- the great grey owl on a broken birch: its head follows the sled, it blinks
  { const x = 45.0, L = LY(-3.4, { cap: 8 }), m = { ...M.owl0, m: M.owl0.m * 1.18 }; shade(L, x + 0.1, 0.7, 0.36); const i = L.put('owl0', x, g(x) - 0.1, m.m, { ax: m.foot, ay: 0, root: 0.03 }); L.put('puff', x + 0.02, g(x) - 0.1, 0.24, { w: 0.62, ax: 0.5, ay: 0, dz: 0.02, root: 0.25 });
    const o = { u: 0, cur: 0, bl: 0 }; D.owl = o;
    W.ticks.push((S, dt) => { if (!near(S, x)) return; const d = S.px + (XV.ride ? DEER * 0.6 : 0) - x; o.u = lerp(o.u, 2 + 2.2 * clamp(d / 2.6, -1, 1), ease(dt, 5)); let k = clamp(Math.round(o.u), 0, 4); if (abs(o.u - (o.hk === undefined ? -9 : o.hk)) < 0.62) k = o.hk; o.hk = k;
      const b = k === 2 && frac(T * 0.31 + 0.2) < 0.055; if (b) k = 5; if (k !== o.cur) { o.cur = k; L.s.frame(i, F('owl' + k), false); } }); }

  // ---- snow slides off a laden spruce as the bell passes (x2b: three, not five; a lump lets go from inside the boughs and comes down as soft powder in
  // puffs of every size, a thin veil of it between them, spreading toward the ground; glitter hangs in the low sun)
  { const at = [[17.2, 'msp1', -5.0, 4.6, 1], [26.2, 'msp0', -4.6, 5.6, 0], [38.2, 'msp3', -4.8, 5.2, 1], [47.0, 'msp1', -4.75, 4.9, 0], [60.6, 'msp0', -5.0, 5.8, 1]].filter((a) => F(a[1]));
    const L = below(LY(-4.7, { cap: 40 }), 0.015), G = pool(-4.2, 160, 'mgW', 1, 1, true), U = pool(-4.3, 70, 'puff', 0, 1.04);
    const A = at.map(([x, n, z, h, on]) => { shade(L, x + 0.2, h * 0.3, 0.36, z + 4.69); const w = h * asp(n), q = { x, z, h, w, on, t: -1, i: L.put(n, x, g(x) - 0.14, h, { dz: z + 4.7, root: 0.04, bright: x === 47.0 ? 0.8 : 1 }) }; if (on) { q.cu = L.put('powd', x, -99, 2, { ax: 0.5, ay: 1, alpha: 0, dz: z + 4.72, root: 0 }); q.lu = L.put('lump', x, -99, 0.5, { ax: 0.5, ay: 0.5, alpha: 0, dz: z + 4.73 }); } return q; });
    D.slides = A;
    W.ticks.push((S, dt) => { for (const a of A) { if (!a.on || !near(S, a.x)) continue;
      if (a.t < 0) { if (XV.ride && S.px + DEER > a.x - 2.2 && S.px + DEER < a.x + 1.5) { a.t = 0; a.n = 0; } else continue; }
      if (a.t > 8) continue; a.t += dt; const t = a.t, by = g(a.x) + a.h * 0.58, bx = a.x + a.w * 0.18, gy = g(bx) + 0.05, H = by - gy;
      const sw = t < 0.35 ? -0.018 * sstep(0, 0.35, t) : 0.03 * Math.exp(-(t - 0.35) * 1.5) * sin((t - 0.35) * 8) - 0.018 * Math.exp(-(t - 0.35) * 5); L.s.rot(a.i, sw); L.s.size(a.i, a.w, a.h * (1 + (t < 0.35 ? -0.012 * sstep(0, 0.35, t) : 0.016 * Math.exp(-(t - 0.35) * 1.4) * sin((t - 0.35) * 9))));
      const f = Math.max(0, t - 0.2), y = by - 2.3 * f * f, hit = Math.sqrt((H - 0.2) / 2.3) + 0.2, out = 0.35 * sstep(0, 0.5, f) * a.w * 0.3;
      // the lump slips out along the bough, small at first, and is gone in powder before it is half way down
      const ls = 0.26 + 0.3 * sstep(0, 0.4, t); L.s.move(a.lu, bx + out, y - 0.05); L.s.size(a.lu, ls * asp('lump') * 1.15, ls * 0.9); L.s.rot(a.lu, -f * 1.1); L.s.look(a.lu, sstep(0, 0.1, t) * (1 - sstep(0.35, 0.75, f)));
      // the powder: puffs of many sizes let go along the fall
      const fr = clamp((by - y) / H, 0, 1); while (a.n < 14 && a.n / 14 < fr + 0.02) { const u = a.n++ / 14; U.emit(bx + out + (R() - 0.5) * (0.35 + 0.9 * u), by - H * u * 0.9, { n: 1, name: R() < 0.7 ? 'puff' : 'lump', spread: 0.2, vx: 0.1, vs: 0.5, up: -0.5, grav: -1.2, size: 0.22 + 0.34 * u * (0.5 + R()), grow: 1.3, life: 1.3 + 0.7 * R(), alpha: 0.55 + 0.25 * R(), drag: 1.3, tilt: 0.8 }); }
      const ch = clamp(by - y + 0.2, 0.1, H + 0.15), ck = sstep(0.3, 0.8, t) * (1 - sstep(hit + 0.1, hit + 1.7, t)); L.s.move(a.cu, bx + out + 0.05, by + 0.15 - sstep(hit, hit + 1.7, t) * 0.6); L.s.size(a.cu, 1.5 + 0.5 * sstep(0.4, hit, t), ch); L.s.look(a.cu, ck * 0.45);
      if (!a.hit && t >= hit) { a.hit = 1; U.emit(bx + out, gy + 0.12, { n: 7, name: 'puff', spread: 1.2, sy: 0.12, vs: 1.3, up: 0.3, grav: -0.12, size: 0.5, grow: 1.1, life: 1.9, alpha: 0.7, drag: 2.2, dz: 0.1 }); }
      if (t > 0.4 && t < hit + 1.8 && (a.gt = (a.gt || 0) - dt) < 0) { a.gt = 0.06; G.emit(bx + out + 0.1, lerp(by + 0.3, gy, R() * 0.9), { n: 2, spread: 1.7, sy: 0.9, vx: 0.1, vs: 0.3, up: 0.0, grav: -0.06, size: 0.09, life: 3.4, alpha: 0.9, drag: 0.9, wob: 0.4 }); } } }); }

  // ---- big soft flakes close to the lens, falling slowly (none over the lake and the caravan); they come back, fewer, with the camp's dusk
  { const P1 = W.particles({ n: 46, kind: 6, bits: ['flk0', 'flk1', 'flk2'], lit: 0.75, box: [15, 8.5, 3.6], y0: -0.6, z0: 6.5, vel: [-0.16, -0.42], wob: [0.5, 0.12, 0.5], size: [0.06, 0.17], alpha: 0, seed: 91 });
    const P2 = W.particles({ n: 70, kind: 6, bits: ['flk0', 'flk1'], lit: 0.75, box: [24, 9, 6], y0: -0.4, z0: -3.5, vel: [-0.12, -0.36], wob: [0.4, 0.1, 0.5], size: [0.035, 0.075], alpha: 0, seed: 17 });
    W.ticks.push((S) => { const c = S.camX, hold = sg.st > 0 && sg.st < 9 && sg.t < 19, k = (1 - sstep(66, 82, c)) + sstep(150, 162, c) * (0.75 - 0.3 * (au.st > 0 ? 1 : 0)); const on = !hold && k > 0.01; P1.mesh.visible = P2.mesh.visible = on; P1.u.uAlpha.value = 0.85 * k; P2.u.uAlpha.value = 0.8 * k; }); }

  // ---- trail markers: an old post with a lit storm lantern at the bends in the forest (the same posts lead north at the end, below)
  const POST = []; const PL = LY(-3.0, { cap: 24 }), PG1 = LY(-2.98, { cap: 20 });
  const post = (x, z, lit, fl = false) => { const m = M.post, h = 1.9, w = h * asp('post'), y = g(x) - 0.06, ax = fl ? 1 - m.foot : m.foot, lx = x + ((fl ? 1 - m.lamp[0] : m.lamp[0]) - ax) * w, ly = y + m.lamp[1] * h;
    shade(PL, x, 0.9, 0.36, z + 2.99); const i = PL.put('post', x, y, h, { ax, ay: 0, flip: fl, dz: z + 3.0, root: 0.02 });
    const p = { x, z, i, lx, ly, k: lit ? 1 : 0, on: lit, t: 9, g1: PG1.put('mgA', lx, ly, 1, { ax: 0.5, ay: 0.5, mode: 1, alpha: 0, phase: x, dz: z + 3.0 }), g2: PG1.put('mgA', lx, ly, 1, { ax: 0.5, ay: 0.5, mode: 1, alpha: 0, phase: x + 2, dz: z + 3.01 }) }; POST.push(p); return p; };
  const flick = (ph) => 0.88 + 0.08 * sin(T * 7.3 + ph) + 0.06 * sin(T * 11.9 + ph * 2.3) * sin(T * 3.1 + ph);
  for (const [x, z, fl] of [[13.4, -3.0, false], [36.2, -3.2, false], [63.6, -3.0, false]]) post(x, z, true, fl);

  // ================================================================ the ice lanterns
  // on the ice: before the camp's land, between the caravan's line and the shore's lip, with their mirrors; on the snow: the boy's three
  const LAN = []; D.lan = LAN;
  const rg = (W.groundRidges || []).filter((r) => r.z0 > -20 && r.z0 < -2).map((r) => r.mesh.renderOrder), iceO = rg.length ? Math.min(...rg) : null;
  const under = (L, k) => { if (iceO !== null) L.s.mesh.renderOrder = iceO - 0.5 + k * 0.05; return L; };   // (the shore's lip and floor must be drawn over what stands on the ice)
  const IM = under(LY(-12.8, { cap: 40 }), 0), IL = under(LY(-12.6, { cap: 60 }), 1), SL = LY(-4.9, { cap: 150 });
  const lantern = (x, z, k, s, o = {}) => { const ic = 'ic' + k, il = 'il' + k, L = o.ice ? IL : SL, zb = L.z, y = o.ice ? WY - 0.02 : g(x) - 0.05, m = M[ic], h = m.m * s, w = h * asp(ic), fx = x + (m.fl[0] - 0.5) * w, fy = y + m.fl[1] * h;
    const q = { x, z, y, h, w, fx, fy, L, t: -1, on: false, ph: x * 1.3, ice: !!o.ice, by: o.by || 'bell', k };
    q.sh = L.put('shadow', x, y + 0.02, o.ice ? 0.34 : 0.14, { w: w * (o.ice ? 2.3 : 0.9), ay: 0.5, mode: 3, alpha: 0.3, dz: z - zb - 0.01, root: 0 });
    q.pool = L.put('mgA', x, y + 0.05, 0.5, { w: 3.0, ax: 0.5, ay: 0.5, mode: 1, alpha: 0, dz: z - zb - 0.005, phase: x });   // its light on the snow or the ice
    q.d = L.put(ic, x, y, h, { ax: 0.5, ay: 0, root: 0.02, dz: z - zb }); q.l = L.put(il, x, y, h, { ax: 0.5, ay: 0, root: 0.02, dz: z - zb + 0.002, alpha: 0, bright: 1.12 });
    if (k === 2) q.fl = L.put('flm1', fx, y + h * 0.16, 0.13, { ax: 0.5, ay: 0, dz: z - zb + 0.004, alpha: 0, bright: 1.5, root: 0 });
    q.g = L.put('mgA', fx, fy, 1.9, { ax: 0.5, ay: 0.5, mode: 1, alpha: 0, dz: z - zb + 0.006, phase: x }); q.gs = L.put('mgS', fx, fy, 0.5, { ax: 0.5, ay: 0.5, mode: 1, alpha: 0, dz: z - zb + 0.007, phase: x + 1 });
    if (o.ice) { q.md = IM.put(ic, x, WY, -h, { ax: 0.5, ay: 0, mode: 2, alpha: 0.4, dz: z - IM.z, root: 0 }); q.ml = IM.put(il, x, WY, -h, { ax: 0.5, ay: 0, mode: 2, alpha: 0, bright: 1.2, dz: z - IM.z + 0.002, root: 0 }); q.mg = IM.put('mgA', fx, 2 * WY - fy - 0.15, 1.7, { w: 0.8, ax: 0.5, ay: 0.5, mode: 1, alpha: 0, dz: z - IM.z + 0.004, phase: x }); }
    LAN.push(q); return q; };
  { const K = [1, 0, 3, 2, 0, 1, 3, 0, 2], xs = [119.4, 121.7, 124.2, 126.5, 129.0, 131.4]; xs.map((x, i) => [x, i % 2 ? -11.6 : -13.0, K[i], i % 2 ? 1.75 : 1.95]).sort((a, b) => a[1] - b[1]).forEach(([x, z, k, s]) => lantern(x, z, k, s, { ice: true })); }
  const KX = [142.6, 145.0, 147.4], KZ = -4.9, KXX = [...KX, 186.6]; KX.forEach((x, i) => lantern(x, KZ, [1, 3, 0][i], 1.15, { by: 'boy' }));
  // in the camp and along the way north: warm dots on the snow (the camp's are lit; the last ones light as the fox goes by)
  for (const [x, z, k, by] of [[157.6, -5.2, 0, 'lit'], [180.6, -5.4, 3, 'lit'], [186.6, -4.9, 0, 'boy'], [204.2, -5.0, 1, 'lit'], [208.6, -5.8, 2, 'lit'], [213.0, -5.2, 0, 'lit'], [229.2, -6.0, 0, 'fox'], [235.6, -6.2, 3, 'fox'], [238.2, -5.8, 1, 'fox'], [243.8, -6.2, 0, 'fox'], [251.4, -6.0, 3, 'fox'], [254.0, -6.2, 2, 'fox']]) lantern(x, z, k, 1.1, { by });
  const SPK = pool(-4.0, 60, 'mgS', 1, 1);   // a few sparks as each catches
  const light = (q, quick) => { if (q.on) return; q.on = true; q.t = quick ? 9 : 0; if (!quick) { SPK.emit(q.fx, q.fy, { n: 5, spread: 0.1, vs: 0.5, up: 0.7, grav: -0.2, size: 0.05, life: 1.3, alpha: 0.9, drag: 1.2 }); if (near({ camX: W.gfx.cam.position.x }, q.x, 12)) sfx('xr_bell', { g: 0.1 }); } };
  const lanTick = (S, dt, first) => {
    const bell = S.px + (XV.ride ? DEER : 0);   // (x2b: the ice lanterns stand there unlit from the start, farther along than the signature's frame reaches, and behind the riders' heads only as far dots)
    for (const q of LAN) {
      if (!q.on) { if (q.by === 'lit' || (first && S.px > q.x + 1 && q.by !== 'fox')) light(q, true); else if (q.by === 'bell' && sg.st >= 5 && bell > q.x) light(q, false); }
      if (!q.on) continue; q.t += dt; if (!near(S, q.x, 24)) continue;
      const a = sstep(0, 0.35, q.t), fl = flick(q.ph), k = a * fl * (1 + 0.9 * Math.exp(-Math.max(0, q.t - 0.2) * 3) * sstep(0, 0.2, q.t)), L = q.L, nt = 0.75 + 0.25 * sstep(160, 200, S.camX);
      L.s.look(q.l, a, 1.06 + 0.1 * fl); L.s.look(q.g, 0.24 * k * nt); L.s.look(q.gs, 0.16 * k); L.s.look(q.pool, 0.17 * k * nt); if (q.fl !== undefined) { L.s.look(q.fl, a, 1.5); L.s.size(q.fl, 0.14 * asp('flm1') * (1 + 0.06 * sin(T * 9 + q.ph)), 0.14 * (0.92 + 0.12 * fl)); }
      // (own1219c, owner: the lake's reflections) each mirror wavers in the frosted ice: it stretches and shrinks a little down the ice, sways a hair and shimmers, never in step
      if (q.ice) { const wv = 0.55 * sin(T * 1.7 + q.ph) + 0.45 * sin(T * 2.9 + q.ph * 1.9), sx = 0.035 * sin(T * 2.3 + q.ph * 2.3) + 0.015 * sin(T * 5.1 + q.ph), sh = 0.84 + 0.1 * sin(T * 4.3 + q.ph * 3.1) + 0.06 * sin(T * 7.7 + q.ph);
        IM.s.look(q.ml, 0.62 * a * sh); IM.s.look(q.md, 0.4 * (1 - a)); IM.s.look(q.mg, 0.3 * k * (0.85 + 0.15 * wv));
        for (const i of [q.md, q.ml]) { IM.s.move(i, q.x + sx, WY); IM.s.size(i, q.w * (1 + 0.04 * sin(T * 2.6 + q.ph)), -q.h * (1.03 + 0.07 * wv)); }
        IM.s.move(q.mg, q.fx + sx * 1.4, 2 * WY - q.fy - 0.15 - 0.08 * wv); IM.s.size(q.mg, 0.8 * (1 + 0.08 * sin(T * 3.1 + q.ph)), 1.7 * (1 + 0.14 * wv)); }
    } };

  // ---- the boy on the kicksled, who lights the last three by hand and waves
  { const L = LY(-4.7, { cap: 14 }), z = -4.7, gy = (x) => g(x) - 0.03, K0 = KX[0];
    const B = fig(L, ['kb1', 'kb0', 'kb2'], K0 - 1.05, gy(K0), z, { sh: 0.7, br: 0.008 }), E = fig(L, ['kse'], K0 - 2.0, gy(K0), z - 0.05, { br: 0, sh: 1.3 }), RD = fig(L, ['ks2', 'ks0', 'ks1'], K0 - 2.0, gy(K0), z, { br: 0, sh: 1.5, dip: 0.012, gap: 0.03 });
    B.a = 1; E.a = 1; RD.a = 0; const LG = L.put('mgA', K0, 0.6, 1.2, { ax: 0.5, ay: 0.5, mode: 1, alpha: 0, dz: 0.02 });
    const q = { st: 0, t: 0, n: 0, x: K0 - 2.0, B, E, RD }; D.kid = q; const lans = LAN.filter((l) => l.by === 'boy').sort((a, b) => a.x - b.x);
    // 0 waits at the first lantern (taper in hand); 1 bends and lights it; 2 steps back onto the sled; 3 rides to the next; 4 steps off; 5 done: waves, looks after them
    W.ticks.push((S, dt) => { if (!near(S, q.x, 34) && !(q.st === 5 && q.n === 2 && S.px > 177 && S.px < 186)) return; q.t += dt; const nx = (s) => { q.st = s; q.t = 0; };
      if (q.st === 0 && !q.go) { if (S.px > KX[2] + 12) { lans.slice(0, 3).forEach((l) => light(l, true)); if (S.px > 180) light(lans[3], true); q.n = 2; q.x = KX[2] - 2.0; B.x = KX[2] - 1.05; nx(5); } else if (S.px > K0 - 13 && sg.st >= 5) { q.go = true; nx(1); } }
      const lx = KXX[q.n];
      if (q.st === 1 && q.n && S.px < [0, 146.4, 149.3, 0][q.n]) { B.set('kb1'); q.t = 0; }   // (he lights the second as the sled has gone by him, the last while it stands at the camp: never hidden behind the team)
      else if (q.st === 1) { B.set('kb0'); if (q.t > 0.75) light(lans[q.n], false); if (q.t > 1.35) { if (q.n === 0 && S.px < K0 + 1.9) { const w = frac((q.t - 1.35) / 3.4) * 3.4; B.set(w < 2.2 ? 'kb2' : 'kb1'); B.rot = w < 2.2 ? 0.035 * sin(q.t * 7) * sstep(0.2, 0.6, w) * (1 - sstep(1.7, 2.2, w)) : 0; } else { B.rot = 0; if (q.n < 2) nx(2); else nx(5); } } }   // (x2b: the first candle catches in the clear; then he waves until the team has gone by)
      if (q.st === 2) { const u = sstep(0.1, 0.5, q.t); if (q.t < 0.05) B.snap('kb1'); B.x = lerp(lx - 1.05, q.x - 0.05, u); B.y = gy(B.x) + 0.12 * sin(PI * u); if (q.t > 0.5) { B.a = E.a = 0; RD.snap('ks2'); RD.a = 1; nx(3); } }
      if (q.st === 3) { const tx = KXX[q.n + 1] - 2.0, d = tx - q.x, v = Math.min(q.n === 2 ? 3.2 : 2.6, q.n === 2 ? 9 : 0.35 + q.t * 2.6, 0.25 + d * 1.9); q.x += Math.min(d, v * dt); const c = frac(q.t / 0.95); RD.set(d < 0.9 ? 'ks2' : c < 0.55 ? 'ks0' : 'ks2'); if (d < 0.03) { q.n++; B.x = q.x - 0.1; nx(4); } }
      if (q.st === 4) { const to = KXX[q.n] - 1.05, u = sstep(0.05, 0.5, q.t); if (RD.a) { RD.a = 0; B.snap('kb1'); B.a = E.a = 1; } B.x = lerp(q.x - 0.05, to, u); B.y = gy(B.x) + 0.12 * sin(PI * u); if (q.t > 0.65) nx(1); }
      // (later, when the pair walk past the second tent, he comes gliding into the camp behind them and lights the one by the lasso man)
      if (q.st === 5 && q.n === 2 && S.px > 178 && S.px < 185 && !lans[3].on && S.camX - camW(z) - 1.6 > KX[2] + 3) { q.x = S.camX - camW(z) - 1.6; B.a = E.a = 0; RD.a = 1; B.rot = 0; nx(3); }
      if (q.st === 5) { const w = frac(q.t / 6.5) * 6.5; B.set(q.t < 0.3 ? 'kb1' : w < 3.2 && abs(S.px - B.x) < 13 ? 'kb2' : 'kb1', 0.3); B.rot = w < 3.2 ? 0.035 * sin(q.t * 7) * sstep(0.3, 0.8, w) * (1 - sstep(2.6, 3.2, w)) : 0; }
      E.x = RD.x = q.x; E.y = gy(q.x); RD.y = gy(q.x); B.tick(dt); E.tick(dt); RD.tick(dt);
      const ea = Math.max(E.a, RD.a), m = E.a > 0.5 ? [0.28, 0.5] : [0.22, 0.52]; L.s.move(LG, q.x + m[0], gy(q.x) + m[1]); L.s.look(LG, 0.4 * ea * flick(3)); }); }

  // ================================================================ the camp's tree
  { const x = 171.3, z = -5.2, m = M.tree, h = m.m, w = h * asp('tree'), y = g(x) - 0.12, L = LY(z, { cap: 60 }), C = LY(z + 0.12, { cap: 12 }), at = (u, v) => [x + (u - m.foot) * w, y + v * h], q = { t: -1, st: 0, x }; D.tree = q;
    const halo = L.put('mgA', x, y + h * 0.5, 4.6, { ax: 0.5, ay: 0.5, mode: 1, alpha: 0, dz: -0.2 }), pl = L.put('mgA', x, y + 0.1, 0.9, { w: 4.6, ax: 0.5, ay: 0.5, mode: 1, alpha: 0, dz: -0.1 });
    L.put('shadow', x, y + 0.14, 0.3, { w: w * 0.9, ay: 0.5, mode: 3, alpha: 0.3, dz: -0.02, root: 0 }); const ti = L.put('tree', x, y, h, { ax: m.foot, ay: 0, root: 0.03 });
    const tp = at(...m.top), hg = at(...m.hang), star = L.put('star', tp[0], tp[1] + 0.1, 0.36, { ax: 0.5, ay: 0.5, dz: 0.01, root: 0 }), sg1 = L.put('mgS', tp[0], tp[1] + 0.1, 1.3, { ax: 0.5, ay: 0.5, mode: 1, alpha: 0, dz: 0.02 }), hs = L.put('star', hg[0], hg[1] - 0.1, 0.23, { ax: 0.5, ay: 0.5, dz: 0.03, alpha: 0, root: 0 });
    const ws = m.wicks.map((u, k) => ({ p: at(...u), k })).sort((a, b) => a.p[1] - b.p[1]).map((c, k) => ({ ...c, n: k, i: L.put('flm' + (k % 3), c.p[0], c.p[1] - 0.012, 0.085, { ax: 0.5, ay: 0.05, alpha: 0, bright: 1.5, dz: 0.04, root: 0 }), g: L.put('mgA', c.p[0], c.p[1] + 0.03, 0.62, { ax: 0.5, ay: 0.5, mode: 1, alpha: 0, dz: 0.05, phase: k }) }));
    put(C, 'basket', x - 2.35, g(x) - 0.04, { h: 0.34, ax: 0.5, dz: 0.05 }); put(C, 'berries', x + 1.2, g(x) - 0.03, { h: 0.27, ax: 0.5, dz: 0.1 });
    // the star in her mitten is exactly where it will hang: kt0's star lies 0.423 m to the right of the boy's boots
    const kx = hg[0] - 0.40, KF = fig(C, ['kt0', 'kt1', 'kt2', 'kt3'], kx, g(kx) - 0.03, z + 0.12, { sh: 0.9, br: 0.005 }); q.KF = KF;
    const tink = pool(z + 0.2, 40, 'mgS', 1, 1);
    W.ticks.push((S, dt) => { if (!near(S, x, 28)) return;
      if (q.t < 0) { if (!XV.ride && S.px > x - 6.9) q.t = S.px > x + 9 ? 99 : 0; } else q.t += dt;
      const t = q.t;
      if (t >= 0) { if (t < 0.7) KF.set('kt0'); else if (t < 1.8) KF.set('kt1'); else if (t < 3.9) KF.set('kt2'); else { const c = (t - 3.9) % 9; KF.set(c < 4.4 && abs(S.px - x) < 9 ? 'kt3' : 'kt2'); }
        KF.x = kx - 0.42 * sstep(1.75, 2.2, t); }
      L.s.look(hs, t > 0.77 ? 1 : 0); L.s.rot(hs, 0.12 * sin(T * 1.3) + 0.3 * Math.exp(-Math.max(0, t - 1) * 1.2) * sin(t * 5) * (t > 1 ? 1 : 0)); L.s.rot(star, 0.02 * sin(T * 0.8)); L.s.rot(ti, 0.004 * sin(T * 0.7));
      let on = 0; for (const c of ws) { const u = t - 1.2 - c.n * 0.185, a = t < 0 ? 0 : sstep(0, 0.3, u); on += a; const fl = flick(c.n * 1.7), pop = 1 + 0.8 * Math.exp(-Math.max(0, u) * 4) * sstep(0, 0.1, u); L.s.look(c.i, a, 1.5); L.s.size(c.i, 0.085 * asp('flm0') * (1 + 0.08 * sin(T * 8 + c.n)), 0.085 * (0.9 + 0.16 * fl) * pop); L.s.rot(c.i, 0.06 * sin(T * 2.3 + c.n)); L.s.look(c.g, 0.5 * a * fl * pop);
        if (a > 0 && !c.snd) { c.snd = 1; if (t < 20) tink.emit(c.p[0], c.p[1] + 0.05, { n: 2, spread: 0.06, vs: 0.3, up: 0.35, grav: -0.1, size: 0.04, life: 1.2, alpha: 0.8 }); } }
      on /= ws.length; const st = sstep(3.5, 4.0, t), fl = flick(9); L.s.look(halo, 0.42 * on * fl); L.s.look(pl, 0.4 * on * fl); L.s.look(star, 1, 1 + 0.5 * st); L.s.look(sg1, 0.62 * st * (0.85 + 0.15 * sin(T * 1.9)) * (1 + 0.8 * Math.exp(-Math.max(0, t - 3.8) * 2) * (t > 3.8 ? 1 : 0))); L.s.size(sg1, 1.5, 1.5);
      if (t > 3.6 && !q.snd && t < 20) { q.snd = 1; sfx('xr_bell', { g: 0.3 }); tink.emit(tp[0], tp[1] + 0.1, { n: 14, spread: 0.2, vs: 1.1, up: 0.5, grav: -0.35, size: 0.05, life: 2.2, alpha: 0.95, drag: 1.4 }); }
      KF.tick(dt); }); }

  // ================================================================ the tents: the light inside, and who moves in it
  { const L = LY(-10.1, { cap: 40 }), at = [   // tent x, its depth, [shadow, dx, height over the snow, metres, flip, how it moves]
      [162, -11.5, 1.9, [['sh_gran', -0.72, 0.34, 1.25, false, 'stir'], ['sh_girl', 0.28, 0.34, 1.15, true, 'nod']]],
      [177, -12.6, 1.6, [['sh_deer', -0.55, 0.85, 0.85, false, 'pup'], ['sh_wave', 0.72, 0.3, 1.1, true, 'nod']]],
      [192, -10.2, 1.7, []],
      [215, -11.4, 1.9, [['sh_deer', 0.5, 1.2, 0.9, true, 'pup'], ['sh_girl', -0.4, 0.34, 1.15, false, 'nod']]],
      [227, -13.0, 1.6, [['sh_gran', -0.5, 0.36, 1.0, false, 'stir'], ['sh_dog', 0.8, 0.3, 0.55, false, 'turn']]]];
    const A = at.map(([x, z, r, s], k) => ({ x, g: L.put('mgA', x, g(x) + (x === 192 ? 1.2 : 1.0), r * (x === 192 ? 2.5 : 1.5), { ax: 0.5, ay: 0.5, mode: 1, alpha: 0.3, dz: z + 10.2 + 0.3 }), s: s.map(([n, dx, dy, h, fl, mv], j) => ({ n, x: x + dx, y: g(x) + dy, h, fl, mv, p: k * 2.7 + j * 4.1, i: L.put(n, x + dx, g(x) + dy, h, { ax: 0.5, ay: 0, flip: fl, mode: 3, alpha: 0, dz: z + 10.1 + 0.35, root: 0 }) })) })); D.tents = A;
    W.ticks.push((S, dt) => { for (const a of A) { if (!near(S, a.x, 20)) continue; const fl = flick(a.x), dusk = 0.55 + 0.45 * sstep(150, 190, S.camX); L.s.look(a.g, (a.x === 192 ? 0.42 : 0.16) * fl * dusk);
      const by = sstep(8, 4, abs(S.px - a.x));
      for (const q of a.s) { const c = frac(T / 17 + q.p * 0.13), al = sstep(0, 0.08, c) * (1 - sstep(0.8, 0.9, c)), t = T + q.p; let x = q.x, y = q.y, r = 0, w = 1, hh = 1 + 0.02 * (fl - 0.9) * 8;
        if (q.mv === 'stir') { x += 0.05 * sin(t * 1.1); r = 0.03 * sin(t * 2.2); } else if (q.mv === 'nod') { x += 0.12 * sin(t * 0.45); r = 0.04 * sin(t * 1.3); } else if (q.mv === 'turn') { x += 0.16 * sin(t * 0.5); w = 1 - 0.1 * abs(cos(t * 0.5)); hh *= 1 - 0.14 * sstep(0.3, 0.8, sin(t * 0.21)); } else { x += 0.07 * sin(t * 0.8); r = 0.12 * sin(t * 1.7) * (0.35 + 0.65 * by); y += 0.06 * sin(t * 1.1); }
        if (a.x === 177) { q.j = lerp(q.j || 0, XH.dog && XH.dog.st === 2 ? 1 : 0, ease(dt, 4)); if (q.j > 0.003) { const j = abs(sin(T * 6.2 + q.p)) * q.j; y += (q.mv === 'nod' ? 0.2 : 0.12) * j; hh *= 1 - 0.05 * q.j + 0.07 * j; r += 0.07 * sin(T * 6.2 + q.p) * q.j; } }   // (x2c: they jump as the dogs run by)
        L.s.move(q.i, x, y); L.s.rot(q.i, r); L.s.size(q.i, q.h * asp(q.n) * w, q.h * hh); L.s.look(q.i, al * 0.9 * (0.7 + 0.3 * dusk)); } } }); }

  // ================================================================ (x2c) soft snow under the two dogs as they run
  { const U = pool(-2.12, 36, 'sfp0', 0, 1.35), V_ = pool(0.5, 36, 'sfp0', 0, 1.35), q = { a: null, b: null, da: 0, db: 0 }, land = (P, x, v, s) => { for (let k = 0; k < 3; k++) P.emit(x - Math.sign(v) * (0.12 + 0.2 * k), g(x) + 0.05, { n: 1, name: 'sfp' + ((R() * 3) | 0), spread: 0.12, sy: 0.03, vx: -Math.sign(v) * 0.35, vs: 0.3, up: 0.34, grav: -0.7, size: s * (0.7 + 0.5 * R()), grow: 1.1, life: 0.7, alpha: 0.75, drag: 1.8 }); };
    W.ticks.push((S, dt) => { const d = XH.dog; if (!d || d.st !== 2 || XH.dx === undefined || !S.dog) { q.a = q.b = null; return; }
      const va = q.a === null ? 0 : (XH.dx - q.a) / Math.max(dt, 1e-3), vb = q.b === null ? 0 : (S.dog.x - q.b) / Math.max(dt, 1e-3); q.a = XH.dx; q.b = S.dog.x;
      if (abs(va) > 1.4 && (q.da += abs(va) * dt) > 0.62) { q.da = 0; land(U, XH.dx, va, 0.18); } if (abs(vb) > 1.6 && (q.db += abs(vb) * dt) > 0.78) { q.db = 0; land(V_, S.dog.x, vb, 0.23); } }); }

  // ================================================================ juniper on the fire: gold sparks climb past the kettle, the highest stay like stars
  { const x = 196, z = -2.95, P1 = pool(z, 130, 'mgA', 1, 1.5), q = { t: 99, next: 5, cup: false, n: 0 }; D.jun = q;
    W.ticks.push((S, dt) => { if (XV.ride || !near(S, x, 16)) return; q.t += dt; q.next -= dt; const cp = XH.cup || { st: 0, t: 0 };
      if (cp.st === 2 && !cp.walk && cp.t > 2.5 && !q.cup) { q.cup = true; q.t = 0; q.big = 1; q.next = 16; } else if (q.next < 0 && cp.st !== 2 && abs(S.px - x) < 10) { q.next = 11 + R() * 5; q.t = 0; q.big = 0.5; }
      if (q.t < 1.5) { q.n += dt * 60 * q.big * (1 - q.t / 1.5); while (q.n > 1) { q.n--; P1.emit(x + 0.02, g(x) + 0.55, { n: 1, spread: 0.35, sy: 0.3, vx: -0.1, vs: 0.75, up: 2.1, grav: 0.12, size: 0.085, life: 4.4, alpha: 1, drag: 0.35, wob: 0.6 }); } } }); }

  // ================================================================ the fire fox (12-16; x2b: the light comes OUT of its tail, Moss and it nose to nose, the held last picture)
  // As the pair stop it trots in from the right over clean snow, stops face to face with them and sweeps its tail once: a flame stands on the tail's tip, a
  // ribbon of light grows out of the flame, and the sky opens (l33 holds its aurora, and the lens's draw back, for V.foxHold). Moss goes up to it (W.xrFoxMeet,
  // walked by l33): nose to nose, and it shakes out a few sparks. Then it goes ahead, waits once at MX, looks back until they are two or three metres off, trots
  // on and stands on the rise. When the pair stop for the last picture (W.xrFarewell, seconds) it sweeps once more: the light climbs to the map's little star.
  { const Q = 0.92, AY = 0.505, NZ = 1.6, MX = 228.6, RX = W.gfx.cam.aspect < 1 ? 247.6 : 248.8, RZ = 1.2, RW = 7.6, RH = 1.28, m0 = M.fx00, mt = M.ft00, NF = 24, NT = 13, SL = m0.stride * Q, NR = m0.near || [5, 16];   // (AY over a half: the sprite shader thins whatever stands nearer the lens than the pair unless it is anchored above its middle)
    const L = LY(2.4, { cap: 40 }), GL = LY(2.35, { cap: 4 }), FAR = below(LY(-4.65, { cap: 1 }), 0.012), oN = L.s.mesh.renderOrder, oG = GL.s.mesh.renderOrder, oF = FAR.s.mesh.renderOrder;
    // the rise at the end of the chapter: the chapter's own drift, as soft and as bright as the snow round it; the fox climbs its painted outline
    const R0 = LY(2.3, { cap: 8 }), rp = M.rise.prof, ry0 = g(RX) - 0.36, rise = (x) => { const u = (x - RX) / RW + 0.5; if (u <= 0 || u >= 1) return 0; const k = u * (rp.length - 1), i = Math.floor(k); return Math.max(0, ry0 + lerp(rp[i], rp[i + 1], k - i) * RH - g(x)); };
    R0.put('riseF', RX, ry0 + RH * AY, RH, { w: RW, ax: 0.5, ay: AY, dz: RZ - 2.31, root: 0.42, bright: 1.3 });
    if (F('mdr1')) for (const [dx, h, w, n, fl] of [[-2.9, 0.42, 2.9, 'mdr1', false], [2.75, 0.46, 3.1, 'mdr2', true], [0.5, 0.34, 3.6, 'mdr1', true]]) R0.put(n, RX + dx, g(RX + dx) - h * 0.42 + h * AY - (dx === 0.5 ? 0.05 : 0), h, { w, ax: 0.5, ay: AY, flip: fl, dz: RZ - 2.3, root: 0.4, bright: 1.24 });
    const dust = pool(2.44, 130, 'sfp0', 0, 1.55), SP_ = () => 'sfp' + ((R() * 3) | 0), soft = (x, y, z, n, o) => { for (let k = 0; k < n; k++) emitZ(dust, x, y, z, { ...o, n: 1, name: SP_() }); },   // (x2c: many small soft white puffs)
      spG = pool(2.5, 320, 'mgG', 1, 1.4, true), spW = pool(2.51, 110, 'mgW', 1, 1, true);
    const gi = GL.put('mgG', -999, -99, 3, { ax: 0.5, ay: 0.5, mode: 1, alpha: 0 });
    // ---- the light, rooted at the tail's tip: ribbons in normal blending (they show on snow and never burn out), a faint additive breath only high in the dark sky
    const BL = LY(2.36, { cap: 12 }), TL = LY(2.45, { cap: 8 });
    const AD = [0, 1].map((k) => BL.put('col' + k, -999, -99, 1, { ax: 0.5, ay: 0.1, mode: 1, alpha: 0, phase: k * 2, root: 0 })), RB = [0, 1, 2].map((k) => BL.put('rib' + k, -999, -99, 1, { ax: 0.5, ay: 0.004, mode: 3, alpha: 0, root: 0 }));
    const FL = [0, 1, 2].map((k) => TL.put('gfl' + k, -999, -99, 0.5, { ax: 0.5, ay: 0.1, mode: 3, alpha: 0, root: 0 })), T1 = TL.put('mgG', -999, -99, 1, { ax: 0.5, ay: 0.5, mode: 1, alpha: 0, phase: 1 }), T2 = TL.put('mgW', -999, -99, 1, { ax: 0.5, ay: 0.5, mode: 1, alpha: 0, phase: 2 });
    const sh = L.put('shadow', -999, -99, 0.16, { w: 1.25, ay: 0.5, mode: 3, alpha: 0, root: 0 });
    // the tail first (behind the body), then the same tail with the light in it; then the body's paintings
    const ti = L.put('ft06', -999, -99, mt.m, { ax: mt.root[0], ay: AY, alpha: 0, root: 0 }), tg = L.put('gt06', -999, -99, mt.m, { ax: mt.root[0], ay: AY, alpha: 0, root: 0, bright: 1.25 }), tyo = (AY - mt.root[1]) * mt.m * Q;
    const P = {}; for (const n of ['fx00', 'fxs', 'fxb', 'fxsit', 'fxsitl', 'fxfront']) P[n] = { n, m: M[n].m * Q, ft: M[n].foot, on: false, i: L.put(n, -999, -99, M[n].m, { ax: M[n].foot, ay: AY, alpha: 0, root: 0 }) };
    const tail = { fx00: m0.tail, fxs: m0.tail, fxb: M.fxb.tail };
    const f = { x: -999, z: NZ, v: 0, d: 0, pose: 'fxs', want: 'fxs', pt: -1, a: 0, st: 0, t: 0, tu: 6, sw: -1, dir: 1, hold: 0, push: 0, lk: 0, lh: 2, lkT: 0, lhT: 2, shake: 0, lean: 0, dip: 0 }; D.fox = f;
    const meet = W.xrFoxMeet = { on: false, done: false, x: 0, z: 1.3 }; W.xrFlare = 0;
    // ONE opaque fox at a time. set: a pose through a small dip (the swap at its lowest, a puff of snow if asked); snap: at once (where the two paintings match)
    const snap = (n) => { f.pose = f.want = n; f.pt = -1; };
    const set = (n, puff) => { if (n === f.want) return; f.want = n; f.pt = 0; f.puff = !!puff; };
    const turn = (d) => { if (d === f.dir) return; f.dir = d; for (const n in P) { if (n === 'fxfront') continue; const p = P[n], nm = p.fr || n; L.s.frame(p.i, F(nm), d < 0); L.s.aSize[p.i * 4 + 2] = d < 0 ? 1 - p.ft : p.ft; } const k = f.tk === undefined ? '06' : f.tk; for (const [i, b] of [[ti, 'ft'], [tg, 'gt']]) { L.s.frame(i, F(b + k), d < 0); L.s.aSize[i * 4 + 2] = d < 0 ? 1 - mt.root[0] : mt.root[0]; } L.s.at[1].needsUpdate = true; };
    const sweep = (big) => { f.sw = 0; f.big = big; f.lit = false; };
    const emitZ = (pl, x, y, z, o) => { const a = pl.k; pl.emit(x, y, o); for (let k = a; k < pl.k; k++) pl.p[k % pl.p.length].z += z - pl.z; };   // (a pool spreads round its own depth: put at the fox's)
    const surf = (x) => g(x) - 0.03 - 0.05 * sstep(0.2, 0.8, f.st === 'peek' ? 0 : rise(x)) + (f.st === 'peek' ? 0 : rise(x) * sstep(0, 0.12, rise(x)));
    const spark = (n, v, o = {}) => { for (let k = 0; k < n; k++) { const a = PI * (0.5 + (R() - 0.5) * (o.arc || 0.5)); emitZ(R() < 0.78 ? spG : spW, f.tip[0], f.tip[1], f.z + 0.03, { n: 1, spread: 0.05, vx: cos(a) * v * (0.4 + R() * 0.7), vs: 0.15, up: sin(a) * v * (0.6 + R() * 0.6), grav: o.g || 0.7, size: (o.s || 0.1) * (0.7 + 0.7 * R()), life: o.l || 4.6, alpha: 1, drag: 0.5, wob: 0.45 }); } };
    f.draw = (S, dt) => {
      // the change of pose
      let d = 0; if (f.pt >= 0) { f.pt += dt; const G = 0.07; if (f.pose !== f.want && f.pt >= G) { f.pose = f.want; f.pt = G; if (f.puff) soft(f.x, surf(f.x) + 0.14, f.z + 0.02, 20, { spread: 1.15, sy: 0.22, vs: 0.8, up: 0.42, grav: -0.3, size: 0.34, grow: 1.0, life: 1.05, alpha: 0.74, drag: 1.8 }); } d = f.pt < G ? 0.06 * sstep(0, G, f.pt) : 0.06 * Math.exp(-(f.pt - G) * 9) * cos((f.pt - G) * 14); if (f.pt > 0.6) f.pt = -1; }
      f.shake = Math.max(0, f.shake - dt); const sk = sstep(0, 0.2, f.shake) * sin(T * 46), y = surf(f.x), br = f.bright, dr = f.dir, X0 = f.x + dr * 0.09 * f.lean + 0.018 * sk, rB = -dr * 0.035 * f.lean + 0.035 * sk; let fr = 0;
      for (const n in P) { const p = P[n], on = n === f.pose; if (!on) { if (p.on) { p.on = false; L.s.look(p.i, 0); } continue; } p.on = true; let w = p.m * asp(n);
        if (n === 'fx00') { fr = ((Math.floor(f.d / SL * NF + 0.001) % NF) + NF) % NF; const nm = 'fx' + (fr < 10 ? '0' : '') + fr; if (nm !== p.fr) { p.fr = nm; L.s.frame(p.i, F(nm), dr < 0); } }
        const h = p.m * (n === 'fx00' ? 1 : 1 + 0.007 * sin(T * 2.1)) * (1 - d); L.s.move(p.i, X0, y + AY * h, f.z); L.s.look(p.i, f.a, br); L.s.size(p.i, w * (1 + d * 0.5), h); L.s.rot(p.i, rB); }
      const tl = tail[f.pose] ? 1 : 0, bb = f.pose === 'fx00' ? m0.bob[fr][0] : 0, tq = tail[f.pose] || tail.fxs, tx = tq[0] * Q, ty = (tq[1] + bb) * Q * (1 - d);
      // the tail: idles in a slow swing; a sweep brushes it low through the snow, then flicks it up, and it stays up while the light climbs out of it; on the rise it stands high
      f.tT = (f.tT || 0) + dt; let want = f.up ? 10.6 + 1.2 * sin(f.tT * 1.2) : 6 + 1.6 * sin(f.tT * (f.v > 0.3 ? 5.2 : 1.5)), rt = (f.up ? -0.34 : 0) + 0.05 * sin(f.tT * (f.up ? 1.2 : 2.1)), rate = f.up ? 3 : 7;
      if (f.sw >= 0) { const t = (f.sw += dt), A = 0.5, B = 0.85, H = f.big ? 2.5 : B + 0.35, C = H + 0.85; if (t < A) { want = 0; rate = 10; rt = 0.12 * sstep(0, A, t); } else if (t < B) { want = 12; rate = 17; rt = lerp(0.12, -0.55, sstep(A, B, t)); } else { want = lerp(12, f.up ? 10.6 : 6, sstep(H, C, t)); rt = lerp(-0.55, f.up ? -0.34 : 0, sstep(H, C, t)); if (t > C) f.sw = -1; } }
      f.tu = lerp(f.tu, want, ease(dt, rate)); f.rt = lerp(f.rt || 0, rt, ease(dt, f.sw >= 0 ? 14 : 4)); const k = clamp(Math.round(f.tu), 0, NT - 1), tn = (k < 10 ? '0' : '') + k; if (tn !== f.tk) { f.tk = tn; L.s.frame(ti, F('ft' + tn), dr < 0); L.s.frame(tg, F('gt' + tn), dr < 0); }
      const r0 = f.rt + sk * 0.12, cr = cos(r0), sr = sin(r0), ax = X0 + dr * (tx + 0.03), ay = y + ty; for (const i of [ti, tg]) { L.s.move(i, ax - dr * tyo * sr, ay + tyo * cr, f.z - 0.004); L.s.size(i, mt.m * Q * asp('ft06'), mt.m * Q); L.s.rot(i, dr * r0); } L.s.look(ti, f.a * tl, br); L.s.look(tg, f.a * tl * clamp(0.16 * f.glow + f.lk, 0, 1), 1.25);
      const tp = M['ft' + tn].tip, px = ax + dr * (tp[0] * cr - tp[1] * sr) * 0.9 * Q, py = ay + (tp[0] * sr + tp[1] * cr) * 0.9 * Q; f.tip = tl ? [px, py] : [f.x - dr * 0.5, y + 0.2];
      L.s.move(sh, f.x - dr * 0.05, y + 0.04, f.z - 0.01); L.s.look(sh, 0.42 * f.a); GL.s.move(gi, f.x - dr * 0.15, y + 0.42, f.z - 0.05); GL.s.size(gi, 3.2, 2.3); GL.s.look(gi, f.a * f.glow * (0.1 + 0.03 * sin(T * 1.7)));
      // ---- the sweep: snow brushed up, then the light catches on the tail's tip and climbs
      if (f.glow > 0.1 && f.sw >= 0) { const t = f.sw;
        if (t > 0.1 && t < 0.5 && (f.e1 = (f.e1 || 0) - dt) < 0) { f.e1 = 0.05; emitZ(dust, px, y + 0.08, f.z + 0.02, { n: 1, name: SP_(), spread: 0.2, vx: -0.5 * dr, vs: 0.3, up: 0.35, grav: -0.5, size: 0.13, grow: 1.5, life: 0.7, alpha: 0.42, drag: 1.5 }); }
        if (t >= 0.62 && !f.lit) { f.lit = true; if (f.big) { if (f.st !== 'peek') XV.foxHold = false; sfx('xr_bell', { g: 0.2 }); } spark(f.big ? 26 : 10, f.big ? 3.0 : 1.9, { arc: 0.9 }); }
        if (t >= 0.62 && t < (f.big ? 3.0 : 1.2)) { f.e2 = (f.e2 || 0) + dt * (f.big ? 60 : 22); while (f.e2 > 1) { f.e2--; spark(1, f.big ? 2.5 : 1.7, { arc: 0.34, g: 0.9 }); } f.lkT = f.big ? 1 : 0.7; f.lhT = f.big ? f.lhB || 10.5 : 3.6; }
        else if (t >= 1.2) { f.lkT = 0; f.lhT = f.big ? 12 : 4.2; } }
      else if (f.up) { f.lkT = 0.62; f.lhT = 5.2; if ((f.e5 = (f.e5 || 0) - dt) < 0) { f.e5 = 0.07; spark(1, 1.9, { arc: 0.3, g: 0.6, l: 3.6 }); } } else f.lkT = 0;
      if (f.v > 0.5 && f.glow > 0.1 && f.st !== 'peek' && (f.e3 = (f.e3 || 0) - dt) < 0) { f.e3 = 0.13; spark(1, 0.7, { arc: 0.9, g: 0.35, l: 2.4, s: 0.08 }); }
      if (!tl) f.lkT = 0; f.lk = lerp(f.lk, f.lkT, ease(dt, f.lkT > f.lk ? 6 : 1.7)); f.lh = lerp(f.lh, f.lhT, ease(dt, f.lhT > f.lh ? 1.5 : 0.8)); if (f.lk < 0.01 && !f.lkT) f.lh = 1.2;
      const lk = f.lk * f.a, H = f.lh, zt = f.z + 0.01, fk = flick(5), base = f.a * f.glow * tl * (f.st === 'peek' ? 0 : 1);
      RB.forEach((i, j) => { const h = H * [1, 0.78, 1.16][j] * (1 + 0.03 * sin(T * 1.1 + j * 2)), w = h * 0.395 * [0.62, 0.95, 0.8][j]; BL.s.move(i, f.tip[0], f.tip[1] - 0.02, f.z - 0.02); BL.s.size(i, w, h); BL.s.rot(i, -dr * 0.02 + (f.aim || 0) + [0, 0.05, -0.055][j] * (f.aim ? 0.5 : 1) + 0.018 * sin(T * 0.8 + j * 1.7)); BL.s.look(i, lk * [0.95, 0.55, 0.5][j] * (0.9 + 0.1 * sin(T * 2.2 + j * 2.1))); });
      AD.forEach((i, j) => { const h = H * [0.85, 1.05][j]; BL.s.move(i, f.tip[0] + [-0.1, 0.25][j] * H * 0.1 - sin(f.aim || 0) * H * 0.42, f.tip[1] + H * 0.42, f.z - 0.03); BL.s.size(i, H * [0.3, 0.42][j], h); BL.s.look(i, lk * sstep(5, 9, H) * 0.13); });
      FL.forEach((i, j) => { const h = [0.78, 0.6, 0.5][j] * (0.45 + 0.55 * f.lk) * (1 + 0.14 * sin(T * (9 + j * 2.3) + j * 2)); TL.s.move(i, f.tip[0] + [0, 0.07, -0.08][j], f.tip[1] - 0.03, zt); TL.s.size(i, h * asp('gfl' + j) * [0.8, 0.7, 0.7][j], h); TL.s.rot(i, [0, -0.2, 0.22][j] + 0.1 * sin(T * 5.1 + j * 2.4)); TL.s.look(i, sstep(0.06, 0.35, f.lk) * f.a * [0.95, 0.7, 0.65][j]); });
      TL.s.move(T1, f.tip[0], f.tip[1] + 0.05, zt); TL.s.size(T1, 0.55 + 0.75 * f.lk, 0.55 + 0.75 * f.lk); TL.s.look(T1, base * 0.22 * fk + lk * 0.55 * fk); TL.s.move(T2, f.tip[0], f.tip[1] + 0.03, zt); TL.s.size(T2, 0.2 + 0.28 * f.lk, 0.2 + 0.28 * f.lk); TL.s.look(T2, base * 0.2 * fk + lk * 0.75 * fk);
      W.xrFlare = f.big && f.sw > 1.1 ? sstep(1.1, 1.9, f.sw) * (1 - sstep(2.6, 3.3, f.sw)) : 0;
    };
    // trotting to tx (metres), slowing into the last step; it starts and ends on the frames of the trot whose legs stand as the standing fox's do; true when there
    const near_ = () => { const p = ((f.d / SL * NF) % NF + NF) % NF; return NR.some((q) => { const e = Math.abs(p - q - 0.5); return Math.min(e, NF - e) < 0.9; }); };
    // (slack: standing, it does not start again for a smaller move than this while its place only drifts with the frame's edge; for a place of its own, 0.06: halted 0.44 m short of it, it never got there)
    const trot = (tx, vmax, dt, slack = 0.7) => { const d = (tx - f.x) * f.dir; if (f.halt && d < slack) { f.v = 0; return d <= 0.06; }
      if (f.halt || f.pose !== 'fx00') { if (f.pose !== 'fxs') { if (f.want !== 'fxs') set('fxs', f.pose === 'fxsit' || f.pose === 'fxsitl'); return false; } f.halt = false; f.d = (NR[0] + 0.5) / NF * SL; snap('fx00'); }
      f.v = lerp(f.v, d > 0.03 ? Math.min(vmax, 0.35 + Math.max(0, d) * 2.4) : 0, ease(dt, 6)); const s = Math.min(Math.max(0, d), f.v * dt); f.x += s * f.dir; f.d += s;
      if (d <= 0.04) { if (near_()) { f.halt = true; f.v = 0; snap('fxs'); return true; } f.d += dt * SL * 0.9; } return false; };
    const gl = { x: 46.75, z: -4.62 };
    f.hide = () => { f.a = 0; f.x = -999; f.up = false; f.lk = f.lkT = 0; f.sw = -1; for (const i of [ti, tg, sh]) { L.s.move(i, -999, -99); L.s.look(i, 0); } GL.s.look(gi, 0); for (const i of [...RB, ...AD]) BL.s.look(i, 0); for (const i of [...FL, T1, T2]) TL.s.look(i, 0); for (const n in P) { P[n].on = false; L.s.move(P[n].i, -999, -99); L.s.look(P[n].i, 0); } };
    const order = (far) => { L.s.mesh.renderOrder = far ? oF : oN; GL.s.mesh.renderOrder = far ? oF - 0.001 : oG; };
    XV.foxK = 0; XV.foxNear = 0; XV.foxHold = true;   // (l33: the aurora and the lens wait for the sweep)
    const stand = (x, dir, pose) => { f.hide(); turn(dir); f.a = 1; f.x = x; f.v = 0; f.halt = true; snap(pose); };
    W.ticks.push((S, dt) => {
      const px = S.px, cam = W.gfx.cam, day = S.camX < 90 && !XV.night; f.t += dt; const fw = W.xrFarewell || 0;
      if (day) { XV.foxNear = 0; XV.foxK = 0; if (!near(S, gl.x, 20)) { if (f.st !== 0) { f.hide(); f.st = 0; } return; }
        // ---- the first glimpse: against the dark foot of a spruce; while the herder is still short of it, it looks round at us and flicks its tail once: three green sparks
        if (f.st !== 'peek') { order(true); f.st = 'peek'; f.z = gl.z; stand(gl.x, 1, 'fxb'); f.glow = 0; f.bright = 1.12; f.pk = 0; }
        if (px > gl.x - 10.6 && !f.pk) { f.pk = 1; f.big = false; f.sw = 0; f.lit = true; } if (f.pk === 1 && f.sw > 0.7) { f.pk = 2; sfx('xr_bell', { g: 0.14 }); for (let k = 0; k < 3; k++) emitZ(spG, f.tip[0], f.tip[1], f.z + 0.05, { n: 1, spread: 0.1, vx: (k - 1) * 0.35, vs: 0.1, up: 0.9, grav: 0.1, size: 0.2, life: 2.6, alpha: 1, drag: 0.8, wob: 0.3 }); }
        set(px > gl.x + 1.5 ? 'fxs' : 'fxb'); f.draw(S, dt); return; }
      if (f.st === 'peek') { f.hide(); f.st = 0; } order(false);
      f.bright = 1.34 - 0.14 * (XV.auG || 0); f.glow = 1; const hw = (z) => camW(z), LIM = (z) => cam.position.x + hw(z) * 0.76, ahead = f.x - px, dogA = S.dog ? f.x - S.dog.x : 9, ct = au.ct || 0;
      // ---- in from the right as the pair come to their place; it stops over against them, in the clear
      if (f.st === 0) { if (XV.ride || !(au.st >= 1 || (px > 208.1 && S.vel > 0.2))) return; f.z = NZ; f.t = 0;
        if (au.st >= 9 || px > 216) { f.st = px > RX - 8 ? 6 : 5; XV.foxHold = false; meet.done = true; stand(f.st === 6 ? RX : Math.max(MX, px + 3), 1, 'fxs'); }
        else { stand(cam.position.x + hw(NZ) + 0.9, -1, 'fx00'); f.halt = false; f.st = 1; f.v = 3.2; const tx = 214.3; f.d = (NR[0] + 0.5) / NF * SL - (f.x - tx) + 60 * SL; } }
      if (f.st === 1) { const tx = Math.min(214.3, Math.max(LIM(NZ) - 1.15, 212.4)); if ((trot(tx, 3.3, dt) || f.halt) && au.st >= 1) { f.st = 2; f.t = 0; } }
      // ---- one sweep of the tail: the flame stands on its tip, the ribbon climbs, the sky opens. Then Moss comes, nose to nose
      if (f.st === 2) { if (f.t > 0.3 && !f.gs) { f.gs = 1; sweep(true); }
        if (ct > 3.4 && !meet.done && !meet.on && au.st < 9) { meet.on = true; meet.x = f.x - (W.xrMossNose || 1.12); meet.z = 1.3; f.tm = 0; }
        if (meet.on) { const at = S.dog && abs(S.dog.x - meet.x) < 0.14; if (at || f.tm > 0) f.tm += dt; f.lean = lerp(f.lean, f.tm > 0.1 && f.tm < 1.25 ? 1 : 0, ease(dt, 5)); if (f.tm > 1.35 && !f.sk) { f.sk = 1; f.shake = 0.65; for (let k = 0; k < 16; k++) emitZ(R() < 0.7 ? spG : spW, f.x + (R() - 0.5) * 0.9, surf(f.x) + 0.25 + R() * 0.45, f.z + 0.04, { n: 1, spread: 0.05, vx: (R() - 0.5) * 1.6, vs: 0.2, up: 0.9, grav: 0.1, size: 0.1 + 0.06 * R(), life: 2.6, alpha: 1, drag: 1.1, wob: 0.4 }); soft(f.x, surf(f.x) + 0.35, f.z + 0.03, 12, { spread: 0.9, sy: 0.4, vs: 0.8, up: 0.3, grav: -0.4, size: 0.22, grow: 1.1, life: 0.9, alpha: 0.6, drag: 1.6 }); sfx('xr_bell', { g: 0.1 }); const q0 = LAN.find((q) => q.by === 'fox' && !q.on); if (q0) light(q0, false); }
          if (f.tm > 2.1 || au.st >= 9 || (f.tm === 0 && ct > 7.5)) { meet.on = false; meet.done = true; } }
        else f.lean = lerp(f.lean, 0, ease(dt, 6));
        if (au.st >= 9 && f.t > 1.5 && f.shake <= 0) { f.st = 3; f.t = 0; f.lean = 0; meet.on = false; meet.done = true; } }
      // ---- north: it turns through the front, then on to the next clear place, never out of the frame
      if (f.st === 3) { f.lean = 0; if (f.dir < 0) { set('fxfront', true); if (f.pose === 'fxfront' && f.t > 0.42) { turn(1); set('fxs', true); } } else if (f.t > 0.75) { if (f.sw < 0 && f.v > 1.5 && f.x > 219 && !f.s1) { f.s1 = 1; sweep(false); } const tx = Math.min(MX, LIM(f.z) - 0.6); if (trot(tx, ahead < 1.5 ? 4.3 : 3.4, dt, tx === MX ? 0.06 : 0.7) && f.x > MX - 0.08) { f.st = 4; f.t = 0; } } }
      // ---- the meeting: it sits, looks back, lets them come
      if (f.st === 4) { const late = ahead < 2.75 && f.t < 1.9; if (f.t > 0.25) set(f.t < (cam.aspect < 1 ? 0.7 : 1.1) ? 'fxsit' : 'fxsitl', f.pose === 'fxs'); if (ahead < 0.6 || (late && ahead < 1.9) || (f.t > 0.8 && dogA < 0.95) || (f.t > 1.9 && (ahead < 2.5 || (ahead < 4 && dogA < 1.2)))) { f.st = 5; f.t = 0; } }
      if (f.st >= 5 && f.x > RX - 2.4) f.up = true;   // (climbing it, the tail goes up and the light with it)
      // ---- and on, to the rise; for the last leg straight there, so it stands before the pair do
      // (12-16, fixXR11: it looks back only while its next place is near; asking for both poses in one frame it stood for ever, and the pair walked past it. Overtaken, it runs)
      if (f.st === 5) { if (f.t > 0.3) { const tx = f.x > 240 && px > (cam.aspect < 1 ? 241.4 : 240.4) ? RX : Math.min(RX, LIM(f.z) - 0.6), sl = tx === RX ? 0.06 : 0.7, far = tx - f.x >= sl, at = trot(tx, ahead < 1.5 ? 4.3 : f.x > 240 ? 3.7 : 3.3, dt, sl); if (f.halt && f.x < RX - 0.1 && !far) { f.hold += dt; if (f.hold > 0.5) set('fxb'); } else f.hold = 0; if (f.sw < 0 && f.v > 1.2 && f.x > 236 && f.x < 242 && !f.s2) { f.s2 = 1; sweep(false); } if (at && f.x > RX - 0.08) { f.st = 6; f.t = 0; } } }
      // ---- the last picture: it looks back; when the pair have stopped, one more great sweep, and the light goes up to the star; the last lanterns answer in turn
      if (f.st === 6) { f.up = true; if (f.t > 0.3) set('fxb'); if (fw > 0.35 && !f.s3) { f.s3 = 1; f.lhB = 13; sweep(true); sfx('xr_aurora', { g: 0.4 }); } if (f.s3) { f.lkT = Math.max(f.lkT, 0.85); f.lw = (f.lw || 0) + dt; if (f.lw > 1.25) f.lhK = 1; } if (f.lhK && f.sw < 0) { f.lkT = 0.9; f.lhT = 12; } }
      f.z = lerp(NZ, RZ, sstep(239, 245, f.x)); f.draw(S, dt); if (f.lhK && f.sw < 0) { f.lk = lerp(f.lk, 0.9, ease(dt, 5)); f.lh = lerp(f.lh, 12, ease(dt, 2)); }
      // the lens comes closer for the meeting and for the last picture; Moss keeps at heel near it (l33 reads both)
      const mk = f.st === 4 ? sstep(8, 5, ahead) : f.st === 5 && f.x < 234 ? 0.9 : f.st >= 5 && f.x > 240 ? sstep(236.5, 241.5, px) : 0; f.push = lerp(f.push, mk, ease(dt, 1.6)); XV.foxK = f.push; XV.foxNear = f.st >= 3 ? 1 : f.st >= 1 ? 0.4 : 0;
      if (f.st !== 1 && f.st !== 2) { const on = (o, j) => f.x > o.x - 0.3 || (f.s3 && f.lw > 0.9 + 0.28 * j); LAN.filter((q) => q.by === 'fox' && q.x > RX).forEach((q, j) => { q.j = j; }); for (const q of LAN) if (q.by === 'fox' && !q.on && on(q, q.j || 0)) light(q, false); for (const p of POST) if (!p.on && on(p, p.x > 252 ? 3 : 0)) { p.on = true; p.t = 0; SPK.emit(p.lx, p.ly, { n: 6, spread: 0.1, vs: 0.6, up: 0.6, grav: -0.2, size: 0.05, life: 1.4, alpha: 0.9 }); sfx('xr_bell', { g: 0.12 }); } }
    });
    for (const [x, z] of [[231.0, -6.4], [239.8, -6.6], [246.4, -6.4], [253.6, -6.2]]) post(x, z, false);

    // ================================================================ the map's little star (x2c: born over the dark hill once the sun has rolled out of the frame, with one bell, Moss lifting his nose to it; never in front of the sun), growing with the dusk; in the last picture it stands exactly over the fox
    { const zS = -60, SK = LY(zS, { cap: 6 }), far = (W.groundRidges || []).map((r) => r.mesh.renderOrder); SK.s.mesh.renderOrder = Math.min(...(far.length ? far : [0]), 0) - 1; if (W.bd && W.back && SK.s.mesh.parent) { SK.s.mesh.parent.remove(SK.s.mesh); W.back.add(SK.s.mesh); SK.s.mesh.renderOrder = W.bd.mesh.renderOrder + 8; }
      const h0 = SK.put('mgW', 0, 0, 1, { ax: 0.5, ay: 0.5, mode: 1, alpha: 0, phase: 1 }), c0 = SK.put('mgW', 0, 0, 1, { ax: 0.5, ay: 0.5, mode: 1, alpha: 0, phase: 2 }), c1 = SK.put('mgW', 0, 0, 1, { ax: 0.5, ay: 0.5, mode: 1, alpha: 0, phase: 3 }), c2 = SK.put('mgW', 0, 0, 1, { ax: 0.5, ay: 0.5, mode: 1, alpha: 0, phase: 4 }), q = { u: 0.8, born: false, t: 99, first: true }; D.star = q;
      const SUN = [2840, 956, 461];   // (the sun's disc in the sky paintings back and back3, pixels of 4096 x 1738: middle, middle, radius)
      W.ticks.push((S, dt) => { const cam = W.gfx.cam, tall = cam.aspect < 1, tf = Math.tan(cam.fov * PI / 360), p = cam.rotation.x, px = S.px, dusk = sstep(140, 205, S.camX), fin = f.st === 6 ? sstep(0, 2.2, f.lw || 0) : 0;
        // over the fox at the end: it drifts there while the pair walk the last metres
        const fu = f.st >= 5 && f.x > 240 ? 0.5 + (f.x - 0.15 - cam.position.x) / (2 * camW(f.z)) : null, tu = fu !== null ? clamp(fu, 0.5, 0.86) : 0.8; q.u = fu === null ? lerp(q.u, 0.8, ease(dt, 1)) : lerp(q.u, tu, ease(dt, 1.4)); const v = lerp(tall ? 0.2 : 0.2, tall ? 0.3 : 0.17, sstep(236, 244, px));
        const X = (q.u * 2 - 1) * tf * cam.aspect, Y = (1 - 2 * v) * tf, yy = Y * cos(p) + sin(p), zz = Y * sin(p) - cos(p), s = (cam.position.z - zS) / -zz, wx = cam.position.x + X * s, wy = cam.position.y + yy * s, U_ = 2 * (cam.position.z - zS) * tf;   // (U_: the frame's height out there, metres)
        // where the sun is: through the backdrop's own window; the night painting has none
        const bu = W.bd.u, night = W.tex.back2 && bu.uB.value === W.tex.back2 ? bu.uMix.value : 0, sunL = ((SUN[0] - SUN[2]) / 4096 - bu.uPan.value) / bu.uFw.value, ds = Math.hypot((bu.uPan.value + q.u * bu.uFw.value) * 4096 - SUN[0], (0.5 - (0.5 - v) * bu.uVs.value - bu.uVo.value) * 1738 - SUN[1]) / SUN[2], clear = Math.max(sstep(1.2, 1.6, ds), sstep(0.6, 1, night)); q.ds = ds; q.sunL = sunL;
        if (!q.born && (px > 116 || !XV.ride) && (sunL > 1.04 || night > 0.9)) { q.born = true; q.t = q.first || !XV.ride ? 99 : 0; if (!q.t) sfx('xr_bell', { g: 0.2 }); } q.first = false; if (q.born) q.t += dt;
        const bk = q.born ? sstep(0, 2, q.t) * (1 + 0.9 * sstep(0.9, 1.9, q.t) * (1 - sstep(2, 4.2, q.t))) : 0; if (q.born && q.t < 4.5 && XV.ride && W.dogIn) W.dogIn = { ...W.dogIn, nose: sstep(0.7, 1.4, q.t) * (1 - sstep(3.2, 4.2, q.t)) };
        const hold = bk * clear, tw = 0.86 + 0.1 * sin(T * 1.7) + 0.06 * sin(T * 4.3), a = Math.min(1.2, lerp(0.8, 0.95, dusk) * hold * tw), sz = U_ * lerp(0.019, 0.034, dusk) * (1 + 1.1 * fin) * (0.75 + 0.25 * bk);
        // the light of the last sweep leans to it
        if (f.st === 6 && f.s3 && f.tip) { const k = (cam.position.z - f.z) / -zz, dx = cam.position.x + X * k - f.tip[0], dy = cam.position.y + yy * k - f.tip[1]; f.aim = lerp(f.aim || 0, -Math.atan2(dx, dy), ease(dt, 1.6)); }
        for (const i of [h0, c0, c1, c2]) SK.s.move(i, wx, wy, zS); SK.s.size(h0, sz * 2.6, sz * 2.6); SK.s.look(h0, a * lerp(0.2, 0.42, dusk)); SK.s.size(c0, sz * 0.62, sz * 0.62); SK.s.look(c0, a); SK.s.size(c1, sz * lerp(1.6, 3.2, dusk), sz * 0.11); SK.s.size(c2, sz * 0.11, sz * lerp(1.8, 4.2, dusk)); SK.s.look(c1, a * 0.75); SK.s.look(c2, a * 0.75); }); } }

  // ================================================================ every frame: the clock, the lanterns, the posts
  let first = true;
  W.ticks.push((S, dt, T0) => { lanTick(S, dt, first); first = false;
    for (const p of POST) { if (!near(S, p.x, 22)) continue; p.t += dt; p.k = p.on ? Math.min(1, p.k + dt * 4) : 0; const k = p.k * flick(p.x) * (1 + 0.9 * Math.exp(-p.t * 2.6)), dk = 0.45 + 0.55 * sstep(150, 190, S.camX); PG1.s.look(p.g1, 0.42 * k * dk); PG1.s.size(p.g1, 2.4, 2.4); PG1.s.look(p.g2, 0.55 * k * dk); PG1.s.size(p.g2, 0.6, 0.6); PL.s.look(p.i, 1, p.on ? lerp(0.75, 1.08, p.k) : 0.75); } });
  W.ticks.unshift((S, dt, T0) => { T = T0 !== undefined ? T0 : T + dt; });
}
