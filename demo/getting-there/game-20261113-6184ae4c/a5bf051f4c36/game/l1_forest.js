// Chapter I: Hollow Pines. Old-growth forest at first light, built from painted art.
import * as PT from './paint.js';
import { CAMZ } from './world.js';
import { flock, bokeh, banks, bits } from './kit.js';
import { Critter } from './critters.js';
import { Pool, hopper, post, touch } from './life.js';
const { v3 } = PT;
const sin = Math.sin, exp = Math.exp, clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

// Hung pieces (boughs, moss beards) must hang from above the top of the frame at every aspect. A tall phone frame sees far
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

export async function forestBuild(W) {
  const g = W.ground, R = W.R, LEN = W.len;
  await W.loadArt('forest');
  W.common();
  // ---- atlas page 1: mid trees and all the small things (defined tallest first so they pack well)
  const pines = ['pine0', 'pine1', 'pine2', 'pine3', 'pineb0', 'pineb1', 'pineb2', 'pineb3'].map((n) => W.art(n, 1000, { leaf: 1 }));
  await W.breathe();
  const leafy = ['leafy0', 'leafy1', 'leafy2'].map((n) => W.art(n, 900, { leaf: 1 }));
  const bough = ['boughA', 'boughB', 'boughC'].map((n) => W.art(n, 800, { leaf: 1 }));
  await W.breathe();
  // r10: the fire ring painted from a low eye (art/common), and its front row of stones alone
  W.art('camp0', 0, { as: 'tent' }); W.art('xpitF', 0, { as: 'firepit' }); W.art('xpitFf', 0, { as: 'firepitF' }); W.art('camp3', 0, { as: 'sign' });
  ['deer0', 'deer3', 'deer4', 'deer5'].forEach((n) => W.art(n));
  const undLeaf = [-0.9, -0.9, -0.9, 0.9, 0, 0.9, 0.9, 0.9, 0, 0, 0, 0, 0];
  const und = []; for (let i = 0; i < 13; i++) und.push(W.art('und' + i, 0, { leaf: undLeaf[i] }));
  const sm = []; for (let i = 0; i < 13; i++) sm.push(W.art('sm' + i, 0, { leaf: i < 5 ? -0.7 : -0.6 }));
  const ferns = [und[0], und[1], und[2]], bushes = [und[3], und[5], und[6], und[7]], rocks = [und[4], und[8]], grass = [sm[0], sm[1], sm[2], sm[3], sm[4]], flowers = [sm[5], sm[6], sm[7], sm[8], sm[9], sm[10], sm[11]];
  bits(W);
  { const page = W.lifePage(); ['xsqS', 'xsqR', 'xrbS', 'xrbC', 'xrbL'].forEach((n) => W.art(n, 240, { page })); W.art('xpost', 460, { page }); W.art('xchime', 320, { page }); }
  W.def('rainbow', 256, 128, (c, w, h) => PT.rainbow(c, w, h));
  // soft-focus foreground copies
  const fg = ['fg0', 'fg1', 'fg2', 'fg3', 'fg4'].map((n) => W.art(n, 0, { scale: 0.3, as: n + 'b', leaf: -0.6 }));
  const fgBough = bough.map((n, i) => W.art(['boughA', 'boughB', 'boughC'][i], 800, { scale: 0.22, as: 'fgb' + i, leaf: 0.8 }));
  await W.breathe();
  // ---- page 2: giant trunks, stumps, undergrowth strip
  const trunk = ['trunk0', 'trunk1', 'trunk2'].map((n) => W.art(n, 1900, { page: 2 })).concat(['vtr0', 'vtr1', 'vtr2'].map((n) => W.art(n, 1500, { page: 4 })));
  await W.breathe();
  const stump = ['stump0', 'stump2', 'stump3'].map((n) => W.art(n, 1100, { page: 2 }));
  W.art('bank', 960, { page: 2, leaf: 0.6 });
  await W.breathe();
  // ---- page 3: the waterfall cliff
  W.art('cliff', 2300, { page: 3 });
  W.art('bank', 520, { page: 3, as: 'bankS', leaf: 0.5 });
  await W.breathe();

  // ---------------- the painted vista
  W.backdrop({ a: W.tex.back, aspect: W.man.back.back[0] / W.man.back.back[1], sun: [0.745, 0.69], zoom: 1.08, vo: 0.03, haze: [0.12, 0.62, 0.42, 0] });
  W.toFront();
  const fogL = (z, y, a, n) => { const L = W.layer(z, { fog: 1, cap: 60 }); const [x0, x1] = W.span(z); for (let i = 0; i < n; i++) { const x = x0 + (x1 - x0) * (i + R()) / n, h = (9 + R() * 8) * (1 + -z * 0.004); L.put('fog' + (i % 3), x, y - h * 0.4 + R() * 3, h, { alpha: a * (0.6 + R() * 0.5), drift: 0.12 + R() * 0.25, mode: 0 }); } };
  // a layer = solid earth fill, a painted undergrowth strip along its crest, trees standing in it
  const layer = (z, fn, fog, bankName, bankH, bankPage, trees, gap, hr, sc = {}) => {
    W.ridge({ z, fn: (x) => fn(x) - 0.2, top: v3('#1c2c24'), bot: v3('#121c1a'), gradH: 6, fog, grain: 0.06, ns: 0.03 });
    const T = W.layer(z + 0.1, { fog, cap: 400 }); const [a, b] = W.span(z);
    W.scatter(T, trees, a, b, gap, hr, fn, { sink: 0.03, vary: 0.12, sway: 0.004, ...sc });
    banks(W, bankName, z + 0.2, fn, fog, bankH, { page: bankPage, sink: 0.62 });
    return T;
  };
  const f3 = (x) => 3.4 + 1.6 * sin(x * 0.03 + 3) + 0.6 * sin(x * 0.085), f4 = (x) => 2.2 + 1.1 * sin(x * 0.04 + 1.5) + 0.3 * sin(x * 0.13), f5 = (x) => g(x) + 1.0 + 0.3 * sin(x * 0.07);
  const WX = 79;
  W.mist(-90, -6, 17, { alpha: 0.5, scale: 0.011, speed: 0.005, glow: 0.3 });
  layer(-58, f3, 0.5, 'bankS', 6.5, 3, pines, [4, 9], [13, 19]);
  W.sunGlow(-50, 60, 0.12);
  await W.breathe();
  // the waterfall cliff
  {
    const CL = W.layer(-44, { fog: 0.26, cap: 6, page: 3 });
    CL.put('cliff', WX, -1.5, 31, {});
    // the painted water falls: the same paint, sliding down inside its own shape, then spray and mist where it lands
    W.cascade('cliff', WX, -1.5, -43.95, 31, { yr: [0.035, 0.79], cx: [0.566, 0.528], hw: [0.042, 0.03], bend: 0.022, fog: 0.26, speed: 0.55, len: 0.05 });
    W.spray(WX + 1.3, 1.2, -43.9, 12, 9.5, { alpha: 0.58, fog: 0.26, up: 0.07, col: [0.96, 0.95, 0.88] });
    W.mist(-43.4, -1, 9.5, { range: [WX - 17, WX + 19], alpha: 0.6, scale: 0.05, speed: 0.02, glow: 0.3 });
    const T2 = W.layer(-43.2, { fog: 0.24, cap: 4 });
    T2.put('rainbow', WX + 5.5, 2, 9, { w: 18, mode: 1, alpha: 0.3, phase: 1 });
    W.particles({ n: 90, kind: 1, follow: false, x0: WX + 1.3, box: [8, 8, 2], y0: 1.5, z0: -43, vel: [0.3, 0.9], wob: [0.9, 0.2, 0.6], size: [0.25, 0.9], col: [0.95, 0.98, 1], alpha: 0.16, rise: 1 });
  }
  const beams = (z, n, a) => { const L = W.layer(z, { cap: 40 }); const [x0, x1] = W.span(z); for (let i = 0; i < n; i++) { const x = x0 + (x1 - x0) * (i + R() * 0.8) / n; L.put('beam', x, 17 + R() * 4, 22 + R() * 6, { w: 1.6 + R() * 3.4, ay: 1, rot: -0.5 - R() * 0.08, mode: 4, alpha: a * (0.5 + R() * 0.6), phase: R() * 20 }); } };
  const L4 = layer(-30, f4, 0.3, 'bankS', 4.4, 3, pines, [6, 13], [17, 24], { avoid: [[WX - 12, WX + 12]] });
  { const [a, b] = W.span(-30); W.scatter(L4, leafy, a, b, [18, 40], [9, 13], f4, { sink: 0.03, sway: 0.008, avoid: [[WX - 12, WX + 12]] }); }
  W.mist(-24, -1, 10, { alpha: 0.45, scale: 0.028, speed: 0.012, glow: 0.25 });
  beams(-21, 14, 0.2);
  const L5 = layer(-15, f5, 0.12, 'bank', 3.2, 2, pines, [8, 17], [21, 27], { avoid: [[WX - 8, WX + 8]] });
  { const [a, b] = W.span(-15); W.scatter(L5, leafy, a, b, [14, 30], [8, 11], f5, { sink: 0.03, sway: 0.01, avoid: [[WX - 8, WX + 8]] }); }
  await W.breathe();
  W.mist(-13.5, -1, 6.5, { alpha: 0.3, scale: 0.05, speed: 0.016, glow: 0.15 });
  // undergrowth: sorted far to near and split so nothing behind the deer or the giant trunks is ever drawn over them
  const ug = [];
  for (let i = 0; i < 300; i++) {
    const x = -24 + R() * (LEN + 48), z = -13.5 + R() * 11.6, k = R();
    const nm = k < 0.5 ? ferns[(R() * 3) | 0] : k < 0.76 ? bushes[(R() * 4) | 0] : k < 0.9 ? rocks[(R() * 2) | 0] : und[12];
    const h = k < 0.5 ? 0.8 + R() * 0.7 : k < 0.76 ? 1.0 + R() * 1.0 : k < 0.9 ? 0.5 + R() * 0.9 : 0.9 + R() * 0.4;
    if (z > -2.2 && k >= 0.5) continue;
    if (Math.abs(z + 6.6) < 0.5 || Math.abs(z + 10) < 0.4) continue;
    if (x > 45 && x < 59.5 && (z <= -10.4 || k >= 0.5 || h > 0.95 || z < -7.4)) continue;   // the deer glade stays open, and nothing floats on the bank behind it
    ug.push([nm, x, z, h, k, R() < 0.5, 0.85 + R() * 0.2]);
  }
  ug.sort((a, b) => a[2] - b[2]);
  const zFl = -7.4, floorY = (x, z) => g(x) + (z < zFl ? 1.0 * clamp((zFl - z) / 7.6, 0, 1) : 0);
  const ugPut = (L, z0, z1) => { for (const [nm, x, z, h, k, fl, br] of ug) if (z >= z0 && z < z1) { if (nm === und[12] && z < -8.6) continue;   // the stump painting only on the open floor: further back it peeks over the ferns as the same cut-off stump again and again
    if (nm === und[4] || nm === und[8]) { const w = h * W.F(nm).aspect * 0.8; L.s.add(L.fr('shadow'), x, floorY(x, z) + 0.01, z - 0.002, Math.min(0.5, w * 0.14), { w, ay: 0.5, mode: 3, alpha: 0.4 }); } L.s.add(W.F(nm), x, floorY(x, z) - h * 0.06, z, h, { flip: fl, sway: k < 0.76 ? 0.03 : 0, fog: clamp((-z - 6) / 80, 0, 0.1), bright: br, root: k < 0.76 ? 0.2 : 0.1 }); } };
  ugPut(W.layer(-12.5, { cap: 160 }), -99, -10);
  // deer on the slope between the two nearest tree rows
  { const L = W.layer(-10.6, { cap: 4 }); L.put('beam', 55.5, g(52) + 17, 19, { w: 7.5, ay: 1, rot: -0.5, mode: 4, alpha: 0.3, phase: 3 }); }
  const dy = (x) => g(x) + 0.62, lerp = (a, b, t) => a + (b - a) * t;
  const herd = [
    { c: new Critter(W, 'deer0', 'stagGraze', { x: 50, y: dy(50), z: -10, h: 1.7, flip: true, fog: 0.04, bright: 1.08 }), up: 1.2, alt: ['deer5', 'stagAlert', 2.45] },
    { c: new Critter(W, 'deer3', 'doeGraze', { x: 54, y: dy(54), z: -9.9, h: 1.5, flip: true, fog: 0.04, bright: 1.08 }), up: 1.15, d: 4.2, alt: ['deer4', 'doeAlert', 1.9] },
  ];
  herd.forEach((d) => { d.st = 0; d.t = 0; d.lift = 0; });
  W.ticks.push((S, dt) => {
    for (const d of herd) {
      const c = d.c, dist = c.x - S.px;
      if (d.st === 0) { c.idle(dt); if (dist < 17) { d.st = 1; S.dogAlert = 2.5; } }               // grazing
      else if (d.st === 1) {                                                                      // head comes up, ears and tail twitch
        // the head comes up a little, and mid-motion the painting changes to the painted alert pose: a grazing painting bent
        // far at the neck smears the throat, so it is never lifted more than a small nudge
        d.t1 = (d.t1 || 0) + dt;
        if (!d.sw1 && d.alt) { d.lift = Math.min(0.32, d.t1 * 1.5); c.idle(dt, 0.5, d.lift); if (d.t1 > 0.2) { d.sw1 = 1; c.swap(d.alt[0], d.alt[1], d.alt[2]); c.a.neck = 0; d.lift = 0; } }
        else c.idle(dt, 0.5, 0);
        if (dist < 9.5 + (d.d || 0)) { d.st = 2; d.t = 0; if (!d.d) S.dogBark = true; }
      } else if (d.st === 2) {                                                                    // wheels round
        // it rears and spins away: the turn happens behind the rear-up and a quick dip in opacity, never as a flat card flip
        d.t += dt; const u = Math.min(1, d.t / 0.34); c.idle(dt, 0, d.lift);
        c.w.rot = Math.sin(u * Math.PI) * 0.28 * (u < 0.5 ? -1 : 1); c.w.alpha = 1 - 0.3 * Math.pow(Math.sin(u * Math.PI), 2); c.w.u.uAnc.value.z = c.w.asp * (1 - 0.72 * Math.sin(u * Math.PI));
        if (u >= 0.5 && !d.sw) { d.sw = 1; c.face = 1; c.w.u.uFlip.value = 1; if (d.alt && !d.sw1) { d.sw1 = 1; c.swap(d.alt[0], d.alt[1], d.alt[2]); c.a.neck = 0; d.lift = 0; } }
        if (u >= 1) { d.st = 3; d.t = 0; c.face = 1; c.w.alpha = 1; c.w.rot = 0; c.w.u.uAnc.value.z = c.w.asp; }
      } else if (d.st === 3) { d.t += dt; c.gallop(dt, 9, dy); c.w.alpha = clamp(1 - (d.t - 1.8) / 1.2, 0, 1); }   // and bounds away
    }
  });

  // ---------------- the forest floor we walk on: a painted surface seen in perspective
  const zF = -7.4;
  W.groundRidge({ z: zF, fn: g, step: 0.25, top: v3('#4f8a3e'), bot: v3('#17362a'), gradH: 3.3, gtex: W.tex.ground, ptex: W.tex.path, gtexS: 0.3, gdark: 0.42, grain: 0.05, ns: 0.11, path: 0.26, dapple: 0.4, crestAO: 0.4, dapC: v3('#ffe9a0'), stripe: 0.1, slopeK: 0 });
  // a painted fringe of undergrowth along the far edge of the floor, so the ground never ends in a line
  banks(W, 'bank', zF + 0.1, g, 0, 1.9, { page: 2, sink: 0.36, root: 0.4, range: [-30, 45] }); banks(W, 'bank', zF + 0.1, g, 0, 1.9, { page: 2, sink: 0.36, root: 0.4, range: [59.5, LEN + 30] });
  banks(W, 'bank', zF + 0.1, g, 0, 1.05, { page: 2, sink: 0.4, root: 0.4, range: [44, 61] });   // a low fringe through the glade: hides the ground's far edge, leaves the deer in view
  ugPut(W.layer(-9, { cap: 200 }), -10, -6.6);
  { const L = W.layer(-9.5, { cap: 12 }); for (let i = 0; i < 9; i++) { const x = 47 + i * 1.3 + R() * 0.8; L.put(ferns[i % 3], x, dy(x) - 0.1, 0.45 + R() * 0.3, { flip: R() < 0.5, sway: 0.03 }); } }
  // giant trunks and stumps, with boughs reaching in from the canopy above
  const T6 = W.layer(-6.6, { cap: 80, page: 2 });
  const tx = []; for (let x = -24 + R() * 8; x < LEN + 26; x += 14 + R() * 12) if ((x < 96 || x > 114) && (x < 42 || x > 61)) tx.push(x);
  let tPrev = -1;   // giant trunks: never the same painting twice in a row, alternating sides, each a slightly different size; drawn 30% taller
  // than painted (bark stretches well), so a tall phone frame never sees a trunk's faded top ending in mid-air
  const T6b = W.layer(-6.6, { cap: 40, page: 4 });
  tx.forEach((x, i) => { if (i % 4 === 2) T6.put(stump[(R() * 3) | 0], x, g(x) - 0.3, 5.2 + R() * 1.2, { flip: R() < 0.5, root: 0.07, contact: 0.9, gy: g(x) + 0.02, contactA: 0.45 }); else { tPrev = (tPrev + 1 + ((R() * 3) | 0)) % 6; const th = 15.5 * (0.88 + R() * 0.24); (tPrev >= 3 ? T6b : T6).put(trunk[tPrev], x, g(x) - 0.3, th * 1.3, { w: th * W.F(trunk[tPrev]).aspect, contact: 0.75, gy: g(x) + 0.02, contactA: 0.45, flip: i % 2 === 1, root: 0.035, bright: 0.92 + R() * 0.14 }); } });
  const BG = W.layer(-6.3, { cap: 80 });
  const hungL = (L, list) => (n, x, y, h, q) => { list.push({ i: L.put(n, x, y, h, q), x, y, w: h * W.F(n).aspect * 0.5 + 0.1 }); };
  const bgL = [], bgH = hungL(BG, bgL);
  tx.forEach((x, i) => { if (i % 4 === 2) return; bgH(bough[(R() * 3) | 0], x + (R() - 0.5) * 2.4, g(x) + 11.2 + R() * 0.8, 5 + R() * 1.4, { ay: 1, sway: -0.016, flip: R() < 0.5 }); if (R() < 0.6) bgH(bough[(R() * 3) | 0], x + (R() - 0.5) * 5, g(x) + 12, 4.2, { ay: 1, sway: -0.02, flip: R() < 0.5, bright: 0.8 }); });
  hangFromTop(W, BG, -6.3, 0.4, bgL);
  // undergrowth in front of the trunks
  ugPut(W.layer(-6, { cap: 300 }), -6.6, 99);
  await W.breathe();
  const PR = W.layer(-3, { cap: 40 });
  PR.put(und[9], 31, g(31) - 0.1, 1.0, { dz: -1.2, contact: 0.9, gy: g(31) + 0.02 }); PR.put(und[10], 29.2, g(29.2) - 0.03, 0.42, { dz: -0.6 }); PR.put(und[11], 33.4, g(33.4) - 0.02, 0.4, { dz: 1.2, flip: true });
  PR.put(und[10], 84, g(84) - 0.03, 0.4, { dz: 0.8 }); PR.put(und[4], 72, g(72) - 0.12, 1.5, { dz: -1.5, contact: 0.9, gy: g(72) + 0.02 }); PR.put(und[9], 118, g(118) - 0.1, 0.95, { dz: -0.4, flip: true, contact: 0.9, gy: g(118) + 0.02 });
  const clearing = (x) => (x > 93 && x < 119 ? 1 : 0.16);
  const clump = (x, z) => 0.25 + 0.75 * Math.max(0, sin(x * 0.37 + z * 1.3) * sin(x * 0.083 + 2));
  W.tufts(grass, -24, LEN + 24, [-6.3, -0.8], 700, [0.5, 1.0], { dens: clump });
  W.tufts(flowers, -24, LEN + 24, [-6.2, -0.9], 520, [0.4, 0.7], { dens: clearing, sway: 0.09 });
  { const L = W.layer(-4.5, { cap: 20 }); for (let x = 14; x < LEN; x += 9 + R() * 14) L.put('beam', x, g(x) + 15 + R() * 3, 20 + R() * 5, { w: 2.5 + R() * 4, ay: 1, rot: -0.52 - R() * 0.06, mode: 4, alpha: 0.14 + R() * 0.1, phase: R() * 20 }); }
  const CP = W.layer(-2.2, { cap: 20 });
  CP.put('tent', 4.4, g(4.4) - 0.08, 2.1, { contact: 1, gy: g(4.4) + 0.02, root: 0.05 }); CP.put('firepit', 8.3, g(8.3) - 0.07, 0.54, { dz: 0.9, root: 0.1, contact: 1.05, gy: g(8.3) + 0.02 });
  CP.put('sign', 141, g(141) - 0.06, 1.6, { dz: -0.4, contact: 0.7, gy: g(141) + 0.02, root: 0.06 });
  W.particles({ n: 16, kind: 1, follow: false, x0: 8.3, box: [0.5, 3.6, 0.2], y0: g(8.3) + 0.3, z0: -1.3, vel: [0.12, 0.45], wob: [0.18, 0, 0.8], size: [0.35, 0.8], col: [0.82, 0.83, 0.8], alpha: 0.16, rise: 1 });
  flock(W, -2.6, 27, g(27) + 0.16, 7, { spread: 4, bark: true });
  flock(W, -3.2, 122, g(122) + 0.16, 6, { spread: 3 });
  // ---------------- life along the far edge of the path
  // last night's fire: stir the embers and they catch for a moment
  const EX = 8.3, ey = g(EX), emb = { t: 9 };
  const EG = W.layer(-1.28, { cap: 2, dynamic: true }); EG.put('glow', EX, ey + 0.3, 3.4, { ax: 0.5, ay: 0.5, mode: 1, alpha: 0 }); EG.put('glow', EX, ey + 0.22, 1.1, { ax: 0.5, ay: 0.5, mode: 1, alpha: 0 });
  const eFire = W.fire(EX, ey + 0.14, -1.27, 0.95, 1.45); eFire.u.uPow.value = 0;
  W.layer(-1.22, { cap: 1 }).put('firepitF', 8.3, g(8.3) - 0.07, 0.54 * 136 / 266, { root: 0.1 });   // the front stones in front of the flames' foot (the logs and the far stones stay behind them)
  const eLight = W.light(EX, ey + 0.4, -1.1, [1, 0.56, 0.22], 0, 4.6, 0.3);
  W.def('mote', 32, 32, (c, w, h) => PT.softDot(c, w, h, '#ffeebf', 1));
  const SP = new Pool(W, -0.82, 70, 'mote', 1);
  // the first press of space is always a pet: the embers only answer once Moss has had a scratch, or a little later
  let emberReady = false; W.ticks.push((S, dt, T) => { if (S.pet > 0 || T > 12) emberReady = true; });
  W.interact({ x: EX, r: 1.9, hint: 'stir the embers', y: ey + 1.75, z: -1.3, once: false, again: 5, when: () => emberReady, onAct: (S) => {
    emb.t = 0; touch(S, EX, { busy: 1.5, kneel: 1.7, reach: 1.3, alert: 0 }); S.dogPlayT = 2.5;
    SP.emit(EX, ey + 0.25, { n: 22, spread: 0.5, sy: 0.1, up: 2.3, vs: 1.3, grav: 0.5, size: 0.085, life: 1.7, alpha: 1, drag: 0.9, wob: 0.5 });
  } });
  W.ticks.push((S, dt, T) => {
    if (emb.t > 8) return; emb.t += dt;
    const k = clamp(emb.t / 0.35, 0, 1) * clamp(1 - (emb.t - 2.2) / 5, 0, 1), fl = 0.85 + 0.15 * sin(T * 13) * sin(T * 5.1);
    eFire.u.uPow.value = k * 0.85; eLight.i = k * 1.25; EG.s.look(0, k * 0.2 * fl); EG.s.look(1, k * 0.4 * fl);
    if (k > 0.3 && Math.random() < dt * 5) SP.emit(EX, ey + 0.3, { n: 1, spread: 0.4, sy: 0.1, up: 1.8, vs: 0.8, grav: 0.4, size: 0.075, life: 1.5, drag: 0.8, wob: 0.5 });
  });
  // a squirrel with an acorn on a stump; a cluster of toadstools; a rabbit in the flower clearing; a chime on the trail post
  const SX = 19.6, MX = 32.4, CX = 132.6;
  const NP = W.layer(-0.86, { cap: 16, dynamic: true });
  NP.put(und[12], SX, g(SX) - 0.07, 0.72, { root: 0.16 });
  NP.put(und[11], MX + 0.75, g(MX + 0.75) - 0.03, 0.34, { root: 0.14, flip: true });
  const mush = { i: NP.put(und[10], MX, g(MX) - 0.03, 0.5, { root: 0.12 }), t: 9, h: 0.5, w: 0.5 * W.F(und[10]).aspect };
  for (const [x, h] of [[SX - 0.55, 0.42], [SX + 0.5, 0.36], [MX - 0.5, 0.36], [MX + 1.2, 0.3], [CX - 0.35, 0.4]]) NP.put(ferns[(R() * 3) | 0], x, g(x) - 0.04, h, { flip: R() < 0.5, sway: 0.03, root: 0.2 });
  hopper(W, { x: SX + 0.02, z: -0.84, h: 0.46, y: (x) => g(x) + 0.52 * clamp(1 - (Math.abs(x - SX) - 0.25) / 0.2, 0, 1), sit: ['xsqS', 'sqSit'], leap: ['xsqR', 0.235], face: 1, notice: 8.5, flee: 4.2, speed: 5.4, hopL: 0.75, hopH: 0.2, runs: [5.5, 9], tailK: 0.22, k: 1.5, fade: 3, shW: 0.5 });
  W.interact({ x: MX, r: 1.5, hint: 'touch the toadstools', y: g(MX) + 1.05, z: -0.86, once: false, again: 3, onAct: (S) => {
    mush.t = 0; touch(S, MX, { busy: 1.2, kneel: 1.4 });
    SP.emit(MX - 0.03, g(MX) + 0.42, { n: 34, spread: 0.5, sy: 0.16, up: 0.75, vs: 0.9, grav: 0.07, size: 0.07, life: 4.2, alpha: 0.9, drag: 1.5, wob: 0.22 });
  } });
  W.ticks.push((S, dt) => {       // the caps dip and spring back
    if (mush.t > 2) return; mush.t += dt; const k = exp(-mush.t * 3.2) * sin(mush.t * 17) * 0.16;
    NP.s.size(mush.i, mush.w * (1 + k * 0.8), mush.h * (1 - k));
  });
  hopper(W, { x: 103.5, z: -0.76, h: 0.33, sit: ['xrbC', 'rabCrouch'], alert: ['xrbS', 'rabSit', 0.45], leap: ['xrbL', 0.3], face: 1, notice: 10.5, flee: 5.4, speed: 5.6, hopL: 1.05, hopH: 0.3, runs: [6, 7, 10], bark: true, k: 1.6, fade: 3 });
  const chime = post(W, CX, -0.84, { item: 'xchime' });
  // a step up to the hanging thing before the hand goes out, so the hand reaches IT (not the post a metre short of it)
  const stepUp = (S, hx, then) => { const dir = S.px <= hx ? 1 : -1, x = hx - dir * 0.6;
    if ((x - S.px) * dir < 0.25) { then(S); return; }
    S.auto = dir; let t = 0; const f = (S2, dt) => { t += dt; if ((S2.px - x) * dir >= -0.4 || t > 1.4) { S2.auto = 0; const k = W.ticks.indexOf(f); if (k >= 0) W.ticks.splice(k, 1); then(S2); } }; W.ticks.push(f); };
  W.interact({ x: chime.x, r: 1.6, hint: 'brush the chime', y: chime.y + 0.5, z: -0.84, once: false, again: 2.2, onAct: (S0) => stepUp(S0, chime.hx, (S) => {
    chime.swing.kick(1.3 * (S.px > chime.hx ? -1 : 1)); touch(S, chime.hx, { busy: 0.7, reach: 0.9 }); S.dogPlayT = 2.2;
    SP.emit(chime.hx, chime.y - 0.45, { n: 10, spread: 0.4, sy: 0.5, up: 0.5, vs: 0.8, grav: -0.1, size: 0.06, life: 1.6, alpha: 0.9, drag: 1.5, wob: 0.2 });
    W.puff(chime.hx, chime.y + 3.6, { n: 7, name: 'xleaf0', size: 0.11, grow: 0, up: -0.4, spread: 3.2, life: 4.5, alpha: 0.95, grav: -0.35, spin: 4, z: 0.3 });
  }) });
  W.tufts(grass, -24, LEN + 24, [-0.62, -0.32], Math.round(LEN * 1.1), [0.35, 0.65], { sway: 0.09, root: 0.35 });   // the path's edge is never a ruled line: grass leans over it
  W.actors();
  W.puffs(['xleaf0', 'xleaf1']);
  W.mist(1.2, -0.3, 1.5, { fn: g, alpha: 0.14, scale: 0.09, speed: 0.03, glow: 0.3 });
  W.ticks.push((S) => { if (W.camper.stepped && Math.random() < 0.5) W.puff(S.px - S.facing * 0.2, S.py + 0.05, { n: 2, size: 0.09, grow: 0, up: 1.1, vx: -S.facing * 0.6, spread: 1.2, life: 1.2, alpha: 0.9, grav: -1.6, spin: 6 }); });
  W.tufts(grass, -24, LEN + 24, [0.8, 5.8], 600, [0.5, 0.95], { bright: 0.9, dens: clump });
  W.tufts(flowers.concat(ferns), -24, LEN + 24, [0.9, 5.6], 380, [0.4, 0.7], { dens: (x) => clearing(x) + 0.12, sway: 0.09, bright: 0.9 });
  // ---------------- near bank + out-of-focus foreground
  const gB = (x) => g(x) - 0.03;
  W.ridge({ z: 6, fn: gB, step: 0.25, top: v3('#173426'), bot: v3('#081312'), gradH: 1.4, gtex: W.tex.ground, gtexS: 0.35, gdark: 0.2, grain: 0.05, ns: 0.2 });
  banks(W, 'bank', 6.05, gB, 0, 3.0, { page: 2, bright: 0.5, sink: 0.68, range: [-12, LEN + 12] });
  { const R0 = W.R; W.R = PT.rng(6113); banks(W, 'bank', 6.12, (x) => gB(x) - 1.5, 0, 4.2, { page: 2, bright: 0.42, sink: 0.68, root: 0.3, range: [-12, LEN + 12] }); W.R = R0; }   // a second, lower row: a tall phone frame looks further down, and must find foliage there, not the bank's ruled foot (own random stream)
  const FG = W.layer(10, { cap: 160 });
  W.scatter(FG, fg, -6, LEN + 6, [4, 10], [1.3, 2.3], (x) => g(x) - 1.1, { sway: 0.05 });
  const fgL = [], fgH = hungL(FG, fgL);
  for (let x = 16; x < LEN; x += 13 + R() * 14) { if (x > 68 && x < 90) continue; fgH(fgBough[(R() * 3) | 0], x, g(x) + 8.3 + R() * 0.3, 2.6 + R() * 0.9, { sway: -0.03, ay: 1, flip: R() < 0.5, bright: 0.55 }); }   // hung high, so only the tips dip into the top of the frame (lower, a whole bough dangled mid-frame from nothing)
  hangFromTop(W, FG, 10, 2.6, fgL);   // (16:9 keeps its tips-only look; a phone frame gets the same)
  // ---------------- air
  W.particles({ n: 260, kind: 0, box: [46, 11, 17], y0: 0.2, z0: -10, vel: [0.1, 0.04], wob: [0.5, 0.35, 0.5], size: [0.05, 0.15], col: [1, 0.93, 0.7], alpha: 0.8, tw: 2, twAmt: 0.75 });
  W.particles({ n: 34, kind: 6, bits: ['xleaf0', 'xleaf1', 'xleaf0', 'xleaf3'], box: [40, 12, 10], y0: 0, z0: -7, vel: [-0.45, -0.75], wob: [0.6, 0.2, 1], size: [0.12, 0.22], lit: 1 });
  W.particles({ n: 5, kind: 8, bits: ['xspU', 'xspD'], box: [130, 9, 30], y0: 15, z0: -110, vel: [1.8, 0], wob: [1.5, 0.9, 0.4], size: [0.89, 1.45], alpha: 0.8, col: [0.34, 0.37, 0.4], lit: 0.4 });
  W.particles({ n: 12, kind: 7, bits: ['xbf0', 'xbf1', 'xbf2', 'xbf3'], follow: false, x0: 105, box: [26, 1.8, 6], y0: g(105) + 0.3, z0: -4, vel: [0.08, 0], wob: [1.3, 0.5, 1.2], size: [0.1, 0.16], lit: 1 });
  bokeh(W, [1, 0.95, 0.75], 22, 0.09);
}
