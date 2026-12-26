// Chapter V: Lantern Peak. A snowy climb under the northern lights, built from painted art.
import * as PT from './paint.js';
import { CAMZ } from './world.js';
import { U } from './gfx.js';
import { fogs, strew, bokeh, banks, row, flock } from './kit.js';
import { Pool, hopper, post, hung, touch } from './life.js';
import { audio } from './audio.js';
const { v3 } = PT;
const sin = Math.sin, exp = Math.exp, clamp = (v, a, b) => (v < a ? a : v > b ? b : v), sm = (t) => t * t * (3 - 2 * t);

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

export async function ridgeBuild(W) {
  const g = W.ground, R = W.R, LEN = W.len;
  await W.loadArt('aurora');
  W.common();
  const pines = ['ap0', 'ap1', 'ap2', 'ap3'].map((n) => W.art(n, 1000, { leaf: -0.7 }));
  const bough = ['ab0', 'ab1', 'ab2'].map((n) => W.art(n, 800, { leaf: -0.8 }));
  await W.breathe();
  W.art('cabin', 900); W.art('sum0', 700, { as: 'flags', leaf: -1.8 }); W.art('sum1', 0, { as: 'lantern' }); W.art('xpitS', 0, { as: 'firepit' }); W.art('xpitSf', 0, { as: 'firepitF' }); W.art('sum3', 0, { as: 'log' });
  const au = []; const auLeaf = [0, 0, 0, -0.6, -0.6, -0.5, 0, 0, 0, 0];
  for (let i = 0; i < 10; i++) au.push(W.art('au' + i, 0, { leaf: auLeaf[i] }));
  const as = []; for (let i = 0; i < 13; i++) as.push(W.art('as' + i, 0, { leaf: i < 5 ? -0.8 : i < 8 ? 0 : -0.6 }));
  const fgLow = ['fg0', 'fg2', 'fg3'].map((n) => W.art(n, 0, { scale: 0.3, as: n + 'b', leaf: -0.5 })), fgHang = [W.art('fg1', 0, { scale: 0.26, as: 'fg1b', leaf: -0.8 })];
  W.def('snowP', 32, 32, (c, w, h) => PT.softDot(c, w, h, '#ffffff', 0.95));
  W.def('mote', 32, 32, (c, w, h) => PT.softDot(c, w, h, '#ffe2b0', 1));
  { const page = W.lifePage(); ['xhaS', 'xhaL'].forEach((n) => W.art(n, 240, { page })); ['xfxS', 'xfxT'].forEach((n) => W.art(n, 280, { page })); W.art('xpost', 460, { page }); W.art('xbell', 240, { page }); ['xspS', 'xspU', 'xspD'].forEach((n) => W.art(n, 130, { page })); }
  const boulders = [au[0], au[1], au[2]], bushes = [au[3], au[4]], grass = as.slice(0, 5), mounds = as.slice(5, 8), saplings = as.slice(8, 12);
  await W.breathe();
  const trunk = ['trunk0', 'trunk1', 'trunk2'].map((n) => W.art(n, 1900, { page: 2 }));
  await W.breathe();
  W.art('bank', 940, { page: 2 });
  await W.breathe();
  W.art('range', 1000, { page: 3 }); W.art('bank', 520, { page: 3, as: 'bankS' });
  await W.breathe();

  const lakeY = 1.2, LX0 = 38, LX1 = 102;
  // ---------------- painted night sky, the living aurora over it, then the painted range
  W.backdrop({ a: W.tex.back, aspect: W.man.back.back[0] / W.man.back.back[1], sun: [0.3, 1.4], zoom: 1.04, vo: 0.1, sky: [-0.2, -0.1, 0, 0], twinkle: 0.8 });
  const RG = W.layer(-520, { fog: 0.12, cap: 8, page: 3 });
  // as the road climbs, the far range sinks toward the horizon, and from the top a sea of cloud lies below
  W.ticks.push((S) => { RG.s.mesh.position.y = -55 * Math.min(1, Math.max(0, (S.camX - 96) / 62)) ** 1.3; });
  for (let i = -2; i < 4; i++) { const k = (i + 6) % 3; RG.put('range', i * 300 + 60 + k * 37, -38 - k * 9, 160 + k * 22, { flip: i % 2 === 0, bright: 0.94 + k * 0.05 }); }   // each copy of the range sits at its own height and width, so the peaks never line up
  W.mist(-420, -30, 70, { alpha: 0.32, scale: 0.0035, speed: 0.002, glow: 0 });
  W.mist(-300, -30, 2, { range: [126, 300], alpha: 0.9, scale: 0.008, speed: 0.004, glow: 0, tint: [1.05, 1.08, 1.2] });   // cloud sea below the summit
  const s2 = (x) => 2.5 + x * 0.03 + 2.2 * sin(x * 0.02 + 0.6) + 0.9 * sin(x * 0.056);
  const snow = (o) => W.ridge({ top: v3('#d6e4f6'), bot: v3('#7f9ccc'), gradH: 6, gtex: W.tex.ground, gtexS: 0.1, gdark: 0.8, grain: 0.04, ns: 0.03, mist: 0.1, mistH: 10, spark: 0.3, ...o });
  // the far shore: drifts shaded blue toward the ice, mottled and banded so it reads as snow, not a flat strip
  snow({ z: -74, fn: (x) => s2(x) - 0.2, fog: 0.08, top: v3('#c4d4ec'), bot: v3('#4d6696'), gradH: 4.2, gdark: 0.55, alt: 0.45, altC: v3('#8ea6d0'), band: 0.35, slopeK: 0.8, spark: 0.4 });
  row(W, -73.6, s2, 0.12, pines, [5, 12], [6, 10], { cluster: 0.05 });
  banks(W, 'bankS', -73.4, s2, 0.1, 5.4, { page: 3, sink: 0.76 });
  await W.breathe();

  // ---------------- frozen lake, then the near slopes around it
  W.toFront();
  W.makeWater({ x0: LX0 - 12, x1: LX1 + 12, y: lakeY, zFar: -66, zNear: -7.6, deep: [0.1, 0.17, 0.3], glint: 0.35, calm: 0.3, ice: 0.7, stretch: 3.4, off: 0.1 });
  W.mist(-65, lakeY - 0.6, lakeY + 5.5, { range: [LX0 - 34, LX1 + 34], alpha: 0.42, scale: 0.035, speed: 0.012, glow: 0 });   // ice fog lying along the far shore (thick enough to soften where the shore strips meet)
  // a loose row of snowy pines and boulders along that shore, some in clumps, so it never reads as ruled bands (own dice: the rest of the chapter keeps its layout)
  { const FSH = W.layer(-64, { fog: 0.11, cap: 120 }), R2 = PT.rng(977); let x = LX0 - 30 + R2() * 4;
    while (x < LX1 + 30) {
      const n = R2() < 0.38 ? 2 + ((R2() * 3) | 0) : 1;
      for (let k = 0; k < n; k++) { FSH.put(pines[(R2() * 4) | 0], x, lakeY - 0.3, 5 + R2() * 4, { root: 0.12, flip: R2() < 0.5, sway: 0.003, bright: 0.88 + R2() * 0.16 }); if (R2() < 0.4) FSH.put(boulders[(R2() * 3) | 0], x + 1.4 + R2() * 2, lakeY - 0.3, 1.2 + R2() * 1.5, { root: 0.12, flip: R2() < 0.5 }); x += 1.5 + R2() * 2.4; }
      x += 4 + R2() * 12;
    }
    // drifts heaped along the water's edge in front of them: the far edge of the ice is broken by snow, never one ruled line
    const FSD = W.layer(-63.4, { fog: 0.1, cap: 90 }); x = LX0 - 32;
    while (x < LX1 + 32) {
      const n = 2 + ((R2() * 4) | 0);
      for (let k = 0; k < n; k++) { const b = R2() < 0.22; FSD.put(b ? boulders[(R2() * 3) | 0] : mounds[(R2() * 3) | 0], x, lakeY - 0.4 - R2() * 0.2, b ? 0.7 + R2() * 0.6 : 0.6 + R2() * 0.8 + (k === 1 ? 0.4 : 0), { root: 0.12, flip: R2() < 0.5, bright: 0.68 + R2() * 0.16 }); x += 0.7 + R2() * 1.1; }
      x += 2.5 + R2() * 6;
    }
  }
  const edge = (f) => (x) => { const k = x < 70 ? clamp((LX0 - x) / 16, 0, 1) : clamp((x - LX1) / 16, 0, 1); return lakeY - 0.4 + (f(x) - lakeY + 0.4) * sm(k); };
  const s3 = edge((x) => g(x) + 3.4 + 1.4 * sin(x * 0.034 + 4)), s4 = edge((x) => g(x) + 1.3 + 0.4 * sin(x * 0.07 + 1));
  // the bank strips of a slope band end at the lake with their painted edge exactly where a heap of snowy rocks stands over it
  // (strips that simply ran out showed a straight cut and their flat top over the shore rocks)
  const bandTo = (L, name, fn, h, from, to, dir) => {
    const f = W.F(name); let x = from, first = true;
    while (dir < 0 ? x > to : x < to) {
      const hh = h * (0.9 + R() * 0.25), w = hh * f.aspect, cx = first ? from + dir * w * 0.5 : x, e = w * 0.35, sl = (fn(cx + e) - fn(cx - e)) / (2 * e), rot = Math.atan(sl) * 0.92;
      L.put(name, cx, fn(cx) - hh * 0.64 - Math.abs(sl) * w * 0.22, hh, { flip: R() < 0.5, bright: 0.9 + R() * 0.15, root: 0.22, rot });
      x = cx + dir * w * (0.55 + R() * 0.1); first = false;
    }
  };
  const EL = LX0 - 2, ER = LX1 + 3;
  const twoBands = (z, fn, fog, bankName, bankH, bankPage, gap, hr) => {
    // the slopes' snow stops at the ice line: its body below it (drawn after the lake) stood over the ice as a pale panel with
    // a straight end where the slope runs into the lake
    snow({ z, fn: (x) => fn(x) - 0.2, fog: fog * 0.5, x1: LX0 + 1, bottom: lakeY - 0.62 }); snow({ z, fn: (x) => fn(x) - 0.2, fog: fog * 0.5, x0: LX1 - 1, bottom: lakeY - 0.62 });
    const L = row(W, z + 0.2, fn, fog, pines, gap, hr, { avoid: [[LX0 - 9, LX1 + 9], [144, 182]] });
    const [a, b] = W.span(z), BL = W.layer(z + 0.3, { fog, cap: 260, page: bankPage });
    bandTo(BL, bankName, fn, bankH * 1.2, EL, a, -1); bandTo(BL, bankName, fn, bankH * 1.2, ER, b, 1);   // deep, soft-bottomed strips: no straight lower edge
    const C = W.layer(z + 0.36, { fog, cap: 20 });   // the rock heaps at the strips' lake ends, drawn over them
    for (const [x, hh] of [[EL - 0.9, 3.2], [EL + 0.8, 2.6], [ER + 0.9, 3.2], [ER - 0.8, 2.6]]) C.put(boulders[(R() * 3) | 0], x, lakeY - 0.5, hh + R() * 0.6, { flip: R() < 0.5, root: 0.1 });
    for (const x of [EL + 2.0, ER - 2.0]) C.put(mounds[(R() * 3) | 0], x, lakeY - 0.45, 1.0 + R() * 0.4, { flip: R() < 0.5, root: 0.12 });
    return C;
  };
  const L3 = twoBands(-34, s3, 0.12, 'bankS', 4.6, 3, [4, 10], [11, 18]);
  for (const x of [LX0 - 5, LX1 + 6]) L3.put(boulders[(R() * 3) | 0], x, lakeY - 0.5, 3 + R(), {});
  for (const x of [LX0, LX1]) W.mist(-33.4, lakeY - 5, lakeY + 7, { range: [x - 15, x + 15], alpha: 1, scale: 0.03, speed: 0.012, glow: 0 });   // fog banks where the slopes meet the ice
  const L4 = twoBands(-16, s4, 0.05, 'bank', 3.2, 2, [7, 16], [14, 20]);
  for (const x of [LX0 - 6, LX1 + 5]) L4.put(boulders[(R() * 3) | 0], x, lakeY - 0.5, 2.4 + R(), {});
  for (const x of [LX0, LX1]) W.mist(-15.4, lakeY - 3, lakeY + 4.5, { range: [x - 13, x + 13], alpha: 1, scale: 0.05, speed: 0.02, glow: 0 });
  L4.put(au[6], 30, s4(30) - 0.2, 5.5, {}); L4.put(au[5], 109, s4(109) - 0.2, 6, { flip: true });
  ['vcairn', 'vsnag', 'vscree'].forEach((n) => W.art(n, 700, { page: 3 }));
  await W.breathe();

  // ---------------- the snow we walk on
  const zF = -7.4;
  W.mist(zF - 1.5, -0.6, 4.5, { fn: g, alpha: 0.24, scale: 0.05, speed: 0.06, glow: 0 });
  W.groundRidge({ z: zF, fn: g, step: 0.25, top: v3('#f0f6fd'), bot: v3('#7d9ac8'), gradH: 3.4, gtex: W.tex.ground, ptex: W.tex.path, gtexS: 0.22, gdark: 0.6, grain: 0.04, ns: 0.11, path: 0.17, spark: 0.5, slopeK: 0 });
  const floorY = (x, z) => g(x) + (z < zF && (x < LX0 || x > LX1) ? 1.2 * clamp((zF - z) / 8.6, 0, 1) : 0);
  const UG = W.layer(-6, { cap: 400 });
  strew(W, UG, 190, -24, LEN + 24, -15, -1.3, (R, x, z) => { if (z < -7.6 && x > LX0 - 4 && x < LX1 + 4) return null; const k = R(); return k < 0.24 ? { n: boulders[(R() * 3) | 0], h: 0.5 + R() * 0.9 } : k < 0.44 ? { n: saplings[(R() * 4) | 0], h: 1.0 + R() * 1.6, sway: 0.006, sink: 0.02 } : k < 0.62 ? { n: bushes[(R() * 2) | 0], h: 0.7 + R() * 0.6, sway: 0.01 } : k < 0.8 ? { n: mounds[(R() * 3) | 0], h: 0.3 + R() * 0.35 } : { n: grass[(R() * 5) | 0], h: 0.45 + R() * 0.3, sway: 0.07 }; }, floorY);
  // each giant trunk goes on up through a second length of its own bark: on a tall (portrait) frame the painting's top, where it
  // fades out under a green glow of painted aurora, showed inside the frame with the sky's aurora band behind it. The length is
  // cut from the trunk painting below its glow, feathered at both ends so it melts into the trunk it stands on.
  const trunkUp = trunk.map((n, i) => { const im = W.imgs['trunk' + i], y0 = 0.16, k = 0.5; return W.def(n + 'up', im.width, im.height * k, (c, w, h) => {
    c.drawImage(im, 0, im.height * y0, im.width, im.height * k, 0, 0, w, h); c.globalCompositeOperation = 'destination-in';
    const gr = c.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(0.1, 'rgba(0,0,0,1)'); gr.addColorStop(0.72, 'rgba(0,0,0,1)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
    c.fillStyle = gr; c.fillRect(0, 0, w, h); c.globalCompositeOperation = 'source-over'; }, 0.45, 2) && n + 'up'; });
  const T6 = W.layer(-6.6, { cap: 60, page: 2 }), BG = W.layer(-6.3, { cap: 60 });
  const hungL = (L, list) => (n, x, y, h, q) => { list.push({ i: L.put(n, x, y, h, q), x, y, w: h * W.F(n).aspect * 0.5 + 0.1 }); };
  const bgL = [], bgH = hungL(BG, bgL);
  let tP = -1, tN = 0; const R3 = PT.rng(313);   // a second bough hangs from each trunk's top: on a tall (portrait) frame the trunk ended in the open sky
  for (let x = -22 + R() * 8; x < LEN + 26; x += 17 + R() * 15) { if ((x > LX0 - 3 && x < LX1 + 3) || (x > 107 && x < 127) || (x > 148 && x < 174)) continue; tP = (tP + 1 + (R() < 0.5 ? 1 : 0)) % 3; const th = 15 * (0.88 + R() * 0.24); const fl6 = (tN++ % 2) === 1, br6 = 0.9 + R() * 0.14; T6.put(trunk[tP], x, g(x) - 0.3, th, { flip: fl6, bright: br6 }); T6.put(trunkUp[tP], x, g(x) - 0.3 + th * 0.8, th * 0.5, { flip: fl6, bright: br6, root: 0 }); bgH(bough[(R3() * 3) | 0], x + (R3() - 0.5) * 1.2, g(x) - 0.3 + th * 1.27, 6.2 + R3() * 1.2, { ay: 1, sway: -0.012, flip: R3() < 0.5 }); bgH(bough[(R() * 3) | 0], x + (R() - 0.5) * 2, g(x) + 11.2 + R() * 0.8, 5 + R() * 1.2, { ay: 1, sway: -0.016, flip: R() < 0.5 }); }
  hangFromTop(W, BG, -6.3, 0.4, bgL);
  // cabin
  const CX = 117, cy = g(CX);
  const CB = W.layer(-5.2, { cap: 30 });
  CB.put('cabin', CX, cy - 0.2, 4.8, { bright: 0.8, contact: 1.05, gy: cy + 0.03, root: 0.05 });
  CB.put('glowA', CX + 0.9, cy + 0.15, 1.3, { w: 5.5, ax: 0.5, ay: 0.5, mode: 1, alpha: 0.22, dz: 1.4 });   // window light spilling onto the snow
  W.light(CX + 1.3, cy + 1.3, -3.4, [1, 0.74, 0.4], 1.5, 5, 0.06);
  CB.put('glow', CX + 1.25, cy + 1.5, 4.4, { ax: 0.5, ay: 0.5, mode: 1, alpha: 0.26, phase: 2 });
  CB.put(au[9], 108.5, g(108.5) - 0.05, 1.6, { dz: 1.2, contact: 0.8, gy: g(108.5) + 0.02, root: 0.06 });
  { const BR = W.layer(-2.9, { cap: 12, page: 3 }); for (const [n, x, h, fl, dz] of [['vscree', 56, 2.6, false, -0.6], ['vsnag', 76, 4.6, true, -1.4], ['vcairn', 92, 2.2, false, -0.3], ['vscree', 138, 3.0, true, -1.0], ['vsnag', 147, 5.2, false, -1.8]]) BR.put(n, x, g(x) - h * 0.04, h, { flip: fl, dz, contact: 0.95, gy: g(x) + 0.03, root: 0.06 }); }   // things to climb past
  // the carving by the door: the one place on the road that remembers him
  let carveT = 0, leanT = 0;
  W.ticks.push((S, dt) => { if (leanT > 0) { leanT -= dt; if (leanT <= 0 && !S.ending) S.pet = Math.max(S.pet || 0, 2.4); }   // the hand on the letters first; then a pat for Moss, who has been leaning on a leg
    if (carveT > 0) { carveT -= dt; if (carveT <= 0) { const el = document.getElementById('story'); el.textContent = 'The letters were worn soft. I traced them anyway. Moss leaned on my leg until I was done.'; el.style.opacity = 1; S.storyT = 8; S.storyX = S.px; } } });
  W.interact({ x: CX - 0.6, r: 1.05, hint: 'touch the carving', y: cy + 2.4, z: -3.4, onAct: (S) => {
    touch(S, CX - 0.6, { busy: 2.0, reach: 1.9, alert: 0 }); leanT = 2.0;   // a long reach to the letters by the door, then Moss gets his pat
    carveT = Math.max(0.01, S.storyT > 0 ? S.storyT - 0.6 : 0.01);   // let the cabin line finish first
  } });
  W.particles({ n: 22, kind: 1, follow: false, x0: CX + 1.5, box: [0.7, 6, 0.2], y0: cy + 4.5, z0: -5.2, vel: [0.25, 0.5], wob: [0.3, 0, 0.7], size: [0.5, 1.3], col: [0.7, 0.76, 0.86], alpha: 0.16, rise: 1 });
  // summit: prayer flags with lanterns, cairn, fire
  const SX = 162.6, sy = g(SX);
  const SM = W.layer(-2.4, { cap: 80 });
  // the two strings are one painting: the second is mirrored, a little smaller and dimmer, so the summit's long-held shot never shows the same flags twice
  const FLG = [{ x: 157.2, h: 4.6, flip: false, br: 0.8 }, { x: 166.4, h: 4.25, flip: true, br: 0.74 }];
  for (const f of FLG) SM.put('flags', f.x, g(f.x) - 0.15, f.h, { sway: 0.006, dz: -0.6, bright: f.br, root: 0.05, flip: f.flip });
  // the lanterns on the flag lines hang dark until somebody lights the first; then the flame goes down the line as you walk under them
  const lans = [];
  { const im = W.imgs.sum1, clip = (name, rx, ry, bl) => W.def(name, im.width, im.height, (c, w, h) => { c.drawImage(im, 0, 0, w, h); c.globalCompositeOperation = 'destination-in'; c.filter = `blur(${bl}px)`; c.beginPath(); c.ellipse(w * 0.515, h * 0.47, w * rx, h * ry, 0, 0, 6.3); c.rect(w * 0.475, 0, w * 0.075, h * 0.22); c.fill(); });
    clip('lanternOff', 0.185, 0.275, 4);   // the same painted lantern without its halo: how it hangs before it is lit
    clip('lanternOn', 0.25, 0.265, 6); }   // lit: body and halo, without the patch of lit snow painted under it (it would hang in the air)
  // three lanterns hung on the top line of each pair of posts, the middle one lower where the line sags. The line's height is
  // read off the painting (art/aurora/sum0.png, 1400 x 1006 px: [u px, v px] along the top rope), so each hook sits on it
  const ROPE = [[95, 135], [150, 180], [210, 222], [300, 275], [390, 310], [450, 330], [530, 352], [600, 365], [690, 370], [770, 365], [850, 355], [920, 345], [1000, 325], [1090, 285], [1190, 225], [1300, 95]];
  const ropeV = (px) => { for (let k = 1; k < ROPE.length; k++) if (px <= ROPE[k][0]) { const [a, b] = [ROPE[k - 1], ROPE[k]], t = (px - a[0]) / (b[0] - a[0]); return a[1] + (b[1] - a[1]) * t; } return ROPE[ROPE.length - 1][1]; };
  const FDZ = -0.6;
  for (let i = 0; i < 6; i++) {
    const F = FLG[i < 3 ? 0 : 1], fx = F.x, FH = F.h, FW = FH * 1400 / 1006, u = [0.2, 0.5, 0.8][i % 3], x = fx + (u - 0.5) * FW, top = g(fx) - 0.15 + FH * (1 - ropeV((F.flip ? 1 - u : u) * 1400) / 1006) - 0.02, y = top - 0.42;
    lans.push({ x, y, t: -1, lit: false, gi: SM.put('glowA', x, y - 0.1, 1.6, { ax: 0.5, ay: 0.5, mode: 1, alpha: 0, phase: i * 1.7, dz: FDZ + 0.02 }), oi: SM.put('lanternOff', x, top, 0.9, { sway: -0.05, ay: 1, phase: i, bright: 0.5, dz: FDZ + 0.04 }), li: SM.put('lanternOn', x, top, 0.9, { mode: 3, sway: -0.05, ay: 1, phase: i, alpha: 0, dz: FDZ + 0.05 }), l: W.light(x, y - 0.1, -2.4 + FDZ + 0.2, [1, 0.68, 0.34], 0, 3, 0.1) });
  }
  const SP = new Pool(W, -2.3, 40, 'mote', 1);
  const lightUp = (k) => { const n = lans[k]; if (n.lit) return; n.lit = true; n.t = 0; SP.emit(n.x, n.y + 0.05, { n: 9, spread: 0.2, up: 1.0, vs: 1.1, grav: -0.8, size: 0.07, life: 1.2, alpha: 1, drag: 1.2, wob: 0.2 }); };
  W.interact({ x: lans[0].x, r: 0.95, hint: 'light the lantern', y: lans[0].y + 0.95, z: -2.4, when: (S) => !S.ending, onAct: (S) => { touch(S, lans[0].x, { busy: 1.0, reach: 1.2 }); lightUp(0); } });
  for (let k = 1; k < 6; k++) W.interact({ x: lans[k].x, r: 0.8, auto: true, when: () => lans[k - 1].lit, onAct: () => lightUp(k) });
  let chain = 2.2;
  W.ticks.push((S, dt) => {
    for (const n of lans) if (n.t >= 0 && n.t < 2.5) { n.t += dt; const k = clamp(n.t / 0.5, 0, 1), fl = 1 + 1.5 * exp(-n.t * 3) * k; SM.s.look(n.gi, 0.24 * k * fl); SM.s.look(n.li, k); SM.s.look(n.oi, 1 - k); n.l.i = 0.7 * k * fl; }
    if (S.ending) { chain -= dt; if (chain < 0) { chain = 0.85; for (let k = 0; k < 6; k++) if (!lans[k].lit) { lightUp(k); break; } } }   // at the top, whatever is still dark catches, one after another
  });
  SM.put(au[8], 165.4, g(165.4) - 0.08, 1.5, { dz: -1, contact: 1, gy: g(165.4) + 0.02, root: 0.06 });
  const CP = W.layer(-1.3, { cap: 20 });
  CP.put('log', SX - 1.3, g(SX - 1.3) - 0.08, 0.6, { dz: -0.35, contact: 1.05, gy: g(SX - 1.3) + 0.02 });
  // r10: the ring painted from a low eye, so it lies flat on the snow (the old one, painted from above, stood up like a card)
  CP.put('firepit', SX, sy - 0.08, 0.72, { root: 0.1, bright: 0.8, contact: 1.15, gy: sy + 0.02 });
  CP.put('glow', SX, sy + 0.9, 6.5, { ax: 0.5, ay: 0.5, mode: 1, alpha: 0.1, phase: 1 });
  W.fire(SX, sy + 0.12, -1.3, 1.2, 1.8);
  W.layer(-1.25, { cap: 1 }).put('firepitF', SX, sy - 0.08, 0.72 * 137 / 290, { root: 0.1, bright: 0.8 });
  W.layer(-1.6, { cap: 1 }).put('glow', SX, sy + 0.02, 1.0, { w: 6, ax: 0.5, ay: 0.5, mode: 1, alpha: 0.2, phase: 2 });   // a warm pool of firelight on the snow   // stones and logs in front of the flames' foot
  W.light(SX, sy + 0.7, -1.2, [1, 0.6, 0.26], 1.0, 5.5, 0.2);   // (at 1.25 with a strong flicker the seated pair blew out for moments, Moss melting into the coat)
  CP.put('glow', SX + 0.15, sy + 0.6, 2.0, { ax: 0.5, ay: 0.5, mode: 1, alpha: 0.25, phase: 4 });
  // seated at the top, the screen's bloom (1.1 at dawn, over a field of white snow) washed the pair out: Moss went a pale cream that
  // melted into the yellow coat. As the camera draws in, the bloom eases down to about a third; the aurora and the lanterns still glow.
  W.ticks.push((S) => { if (S.ending && S.push > 0.001) W.gfx.post.uBloom.value *= 1 - 0.68 * clamp(S.push, 0, 1); });
  // a phone frame (portrait) held the seated pair at mid-height over a wide band of blank snow: the camera rises a little as it draws in,
  // so the pair sit lower and the sky over them (the payoff) gets the room. main.js reads def.pushLift (0 on landscape).
  W.d.pushLift = (asp) => clamp((1 - asp) / 0.55, 0, 1) * 0.9;
  // lying beside the seated camper, Moss pushed his muzzle into the coat (one glowing blob at play size): at the top he lies a little further off
  W.d.restGap = 0.95;
  W.particles({ n: 26, kind: 0, follow: false, x0: SX, box: [1.6, 4.6, 0.4], y0: sy + 0.5, z0: -1.4, vel: [0.1, 1.2], wob: [0.35, 0, 2], size: [0.05, 0.11], col: [1, 0.6, 0.2], alpha: 0.9, rise: 1 });
  // footprints
  const FP = W.layer(-0.1, { cap: 90, dynamic: true });
  for (let i = 0; i < 90; i++) FP.put('shadow', 0, -99, 0.085, { w: 0.27, ay: 0.5, mode: 3, alpha: 0 });
  let fk = 0;
  // the summit's 'Lantern Peak.' fades out where it is when the ending begins: it used to jump from the bottom of the screen to the
  // top band as the seated ending took the captions up (the move waits for no caption showing, but a caption fading out counts as gone)
  let peakOut = false;
  W.ticks.push((S) => { const el = document.getElementById('story'); if (!el) return;
    if (S.ending && !peakOut && el.textContent === 'Lantern Peak.') { if (el.style.opacity !== '0') { el.style.opacity = 0; S.storyT = -99; } if (parseFloat(getComputedStyle(el).opacity) > 0.02) document.body.classList.remove('seated'); else peakOut = true; }
    if (!S.ending) peakOut = false; });
  W.ticks.push((S) => {
    if (W.camper.stepped) { const i = fk++ % 90; FP.s.move(i, S.px - S.facing * 0.12, S.py + 0.012, (fk % 2 ? 0.13 : -0.13)); FP.s.look(i, 0.5); }
    if (W.dog.stepped) { const i = fk++ % 90; FP.s.move(i, S.dog.x, S.dog.y + 0.012, S.dog.z + (fk % 2 ? 0.08 : -0.08)); FP.s.look(i, 0.28); FP.s.size(i, 0.14, 0.05); }
    S.auroraBoost = 1 + clamp((S.endT || 0) / 10, 0, 1) * (S.ending ? 0.35 : 0);
  });
  W.tufts(grass.concat(mounds), -24, LEN + 24, [-7.1, -0.9], 150, [0.35, 0.7], { sway: 0.06 });
  // ---------------- life along the far edge of the path
  const snowPuff = (x, y) => W.puff(x, y + 0.04, { n: 3, size: 0.12, grow: 1.5, up: 0.9, spread: 0.8, life: 0.55, alpha: 0.75, grav: -3, z: -0.5 });
  // an arctic hare; snow buntings feeding in a berry bush; a white fox that goes ahead up the hill and waits
  hopper(W, { x: 24, z: -0.76, h: 0.5, sit: ['xhaS', 'hareSit'], leap: ['xhaL', 0.34], face: 1, notice: 10, flee: 5.2, speed: 6, hopL: 1.15, hopH: 0.34, runs: [7, 11], bark: true, k: 1.4, fade: 3, land: snowPuff, bright: 0.96, shA: 0.9 });
  const NP = W.layer(-0.86, { cap: 8, dynamic: true });
  NP.put(as[12], 50, g(50) - 0.06, 1.15, { root: 0.12, sway: 0.01 });
  flock(W, -0.84, 50, g(50) + 0.42, 6, { spread: 0.9, perch: 0.55, size: 0.24, trigger: 4.6, page: 9, bright: 0.5 });
  hopper(W, { x: 128.5, z: -0.76, h: 0.62, sit: ['xfxS', 'foxSit'], alert: ['xfxT', 'foxStand', 0.52], leap: ['xfxT', 0.52, 'foxStand'], trot: true, face: -1, notice: 11, flee: 5.6, speed: 3.5, hopL: 1.4, hopH: 0, runs: [8, 8, 9], k: 1.2, tailK: 0.25, fade: 3, land: snowPuff, shW: 0.85, shA: 0.9, bright: 0.96 });
  // snowy saplings by the path shed their load when brushed; and a bell on the ranger's post
  const saps = [[33, 0], [71, 2], [138, 1]].map(([x, k]) => { const h = 1.45 + k * 0.12, i = NP.put(saplings[k], x, g(x) - 0.05, h, { root: 0.1 }), sw = hung(W, NP, i, { k: 55, c: 3.5, wind: 0 }); return { x, h, sw }; });
  for (const s of saps) W.interact({ x: s.x, r: 0.6, auto: true, dog: true, onAct: (S) => {
    s.sw.kick(1.1 * (S.facing || 1));
    W.puff(s.x, g(s.x) + s.h * 0.7, { n: 14, size: 0.15, grow: 0.6, up: -0.5, spread: 1.3, life: 0.62, alpha: 0.95, grav: -4.2, z: -0.6 });
    W.puff(s.x, g(s.x) + s.h * 0.45, { n: 5, size: 0.34, grow: 2, up: 0.2, spread: 0.9, life: 1.3, alpha: 0.32, grav: -0.5, z: -0.6 });
    if (Math.abs(S.dog.x - s.x) < 1.3) S.dogShake = true;
  } });
  const bell = post(W, 111.4, -0.84, { item: 'xbell' });
  W.interact({ x: bell.x, r: 1.6, hint: 'ring the bell', y: bell.y + 0.45, z: -0.84, once: false, again: 2.4, onAct: (S) => {
    bell.swing.kick(2.3 * (S.px > bell.hx ? -1 : 1)); touch(S, bell.hx, { busy: 0.7, reach: 0.9 }); audio.ringBell(); S.dogJump = true; S.dogBark = true;
    W.puff(bell.hx - 0.3, bell.y + 0.1, { n: 8, size: 0.1, grow: 0.5, up: -0.2, spread: 1.4, life: 0.8, alpha: 0.9, grav: -3, z: -0.6 });
  } });
  W.actors();
  W.mist(1.5, -0.25, 1.7, { fn: g, alpha: 0.2, scale: 0.08, speed: 0.1, glow: 0 });   // spindrift streaming past the boots
  W.puffs(['snowP'], 70);
  let breath = 1;
  W.ticks.push((S, dt, T) => {
    if (W.camper.stepped) W.puff(S.px - S.facing * 0.1, S.py + 0.05, { n: 3, size: 0.11, grow: 1.4, up: 0.9, vx: -S.facing * 0.5, spread: 0.9, life: 0.6, alpha: 0.75, grav: -3 });
    if (W.dog.stepped && S.dog.speed > 2.5) W.puff(S.dog.x, S.dog.y + 0.05, { n: 2, size: 0.09, grow: 1.4, up: 0.8, spread: 0.8, life: 0.5, alpha: 0.7, grav: -3, z: S.dog.z + 0.2 });
    breath -= dt; if (breath < 0) { breath = 2.4; W.puff(S.px + S.facing * 0.26, S.py + (S.sitting ? 1.0 : 1.5), { n: 1, size: 0.14, grow: 2.6, up: 0.16, vx: S.facing * 0.35, spread: 0.1, life: 1.5, alpha: 0.26, grav: 0.1 }); W.puff(S.dog.x + S.dog.facing * 0.4, S.dog.y + 0.62, { n: 1, size: 0.09, grow: 2.4, up: 0.14, vx: S.dog.facing * 0.3, spread: 0.1, life: 1.2, alpha: 0.22, grav: 0.1, z: S.dog.z + 0.2 }); }
    const v = U.uAmb.value; v.x += 0.04 * sin(T * 0.23 + 2); v.y += 0.06 * sin(T * 0.37); v.z += 0.03 * sin(T * 0.29 + 4);
  });
  W.tufts(grass.concat(mounds), -24, LEN + 24, [0.9, 5.8], 120, [0.35, 0.65], { sway: 0.06, bright: 0.95 });
  // ---------------- near bank + soft foreground
  const gB = (x) => g(x) - 0.03, climbK = (x) => (x > 98 ? Math.max(0, g(x) - g(98)) * 0.5 : 0);   // climbK: how far the camera lags the road on the climb (def.climb)
  // on the climb the near bank sinks as the camera lags (like the soft foreground below), or it rose over Moss's legs and paws
  const gN = (x) => gB(x) - Math.min(0.55, climbK(x) * 0.9);
  W.ridge({ z: 6, fn: gN, step: 0.25, top: v3('#a9c0e4'), bot: v3('#33486e'), gradH: 2.2, gtex: W.tex.ground, gtexS: 0.3, gdark: 0.2, grain: 0.04, ns: 0.2, spark: 0.4 });   // dark below the bank strips: on the climb the camera sees under them, and no pale band may show
  // a second, lower row of the same bank behind the first: on the climb and at the top the camera looks down past the first
  // row's soft lower edge, and there must be snow there, not a flat band
  const NB3 = banks(W, 'bank', 5.99, (x) => gN(x) - 2.45, 0, 3.0, { page: 2, bright: 0.34, sink: 0.62, root: 0.3, range: [-12, LEN + 12] });   // and a third, lowest, for the tallest phone frames
  const NB2 = banks(W, 'bank', 6.02, (x) => gN(x) - 1.25, 0, 3.0, { page: 2, bright: 0.42, sink: 0.62, root: 0.3, range: [-12, LEN + 12] });   // (all the way: on a tall phone screen the camera sees under the first row everywhere, and the frame's foot was an empty murky band)
  const NB = banks(W, 'bank', 6.05, gN, 0, 3.0, { page: 2, bright: 0.62, sink: 0.68, root: 0.3, range: [-12, LEN + 12] });
  // the soft foreground: on the climb the camera rises only half as fast as the road (def.climb), so the rocks sink by the
  // other half, or their bases would float up into the frame over the near bank
  const NF = W.layer(10, { cap: 200 });
  W.scatter(NF, fgLow, -6, LEN + 6, [9, 22], [1.1, 2.0], (x) => g(x) - 1.3 - climbK(x) * 1.25, { sway: 0.05, avoid: [[139, 172]], o: { bright: 0.8 } });   // (none on the last climb: a near fir stood over the camper's legs)
  const nfL = [], nfH = hungL(NF, nfL);
  for (let x = 16; x < LEN; x += 30 + R() * 16) { if (x > 150 && x < 172) continue; nfH(fgHang[0], x, g(x) + 9.0 + R() * 0.3, 2.6 + R() * 0.9, { sway: -0.03, ay: 1, flip: R() < 0.5, bright: 0.7 }); }   // hung high, so only the tips dip into the top of the frame (lower, a black clump floated in the sky over the peaks)
  hangFromTop(W, NF, 10, 3.3, nfL);
  W.ticks.push((S) => { const k = S.push || 0; NB.s.mesh.position.y = NB2.s.mesh.position.y = NB3.s.mesh.position.y = -1.5 * k; NF.s.mesh.position.y = -2.2 * k; });   // at the summit fire the near foreground drops away, so the sky and the pair fill the frame
  // ---------------- air
  bokeh(W, [0.7, 1, 0.9], 14, 0.06);
  W.particles({ n: 320, kind: 1, box: [90, 34, 60], y0: -4, z0: -76, vel: [-0.8, -1.3], wob: [0.8, 0.2, 0.6], size: [0.12, 0.3], col: [0.9, 0.95, 1], alpha: 0.5 });
  W.particles({ n: 340, kind: 1, box: [46, 13, 17], y0: -0.5, z0: -10, vel: [-0.55, -1.0], wob: [0.45, 0.1, 0.8], size: [0.035, 0.09], col: [1, 1, 1], alpha: 0.85 });
  W.particles({ n: 40, kind: 1, box: [30, 8, 4], y0: -1, z0: 6.5, vel: [-0.9, -1.4], wob: [0.4, 0.1, 0.9], size: [0.06, 0.12], col: [1, 1, 1], alpha: 0.5 });
}
