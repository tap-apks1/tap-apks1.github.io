// Chapter IV: Ember Canyon. Red rock desert from afterglow into a moonlit night, built from painted art.
import * as PT from './paint.js';
import { fogs, strew, flock, fill, row, foreground, bits } from './kit.js';
import { Critter } from './critters.js';
import { Pool, hopper, hung, touch, notice } from './life.js';
const { v3 } = PT;
const sin = Math.sin, exp = Math.exp, clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

export async function canyonBuild(W) {
  const g = W.ground, R = W.R, LEN = W.len;
  await W.loadArt('canyon');
  W.common();
  const spires = ['cs1', 'cs2', 'cs3', 'cs5'].map((n) => W.art(n, 800)), buttes = ['cs0', 'cs4'].map((n) => W.art(n));
  await W.breathe();
  const cp = []; const cpLeaf = [0, 0, 0, 0, -0.5, 0.2, 0.5, -0.8, -0.8, 0.8];
  for (let i = 0; i < 10; i++) cp.push(W.art('cp' + i, 0, { leaf: cpLeaf[i] }));
  const cm = []; for (let i = 0; i < 12; i++) cm.push(W.art('cm' + i, 0, { leaf: i < 4 ? -0.8 : i < 6 ? -0.7 : 0 }));
  W.art('cc0', 0, { as: 'log' }); W.art('cc1', 0, { as: 'coyote' }); W.art('xpitC', 0, { as: 'firepit' }); W.art('xpitCf', 0, { as: 'firepitF' }); W.art('cc3', 0, { as: 'bedroll' });
  const fg = [0, 1, 2, 3, 4].map((i) => W.art('fg' + i, 0, { scale: 0.3, as: 'fg' + i + 'b', leaf: -0.5 }));
  bits(W, { crow: true });
  { const page = W.lifePage(); ['xrbS', 'xrbC', 'xrbL'].forEach((n) => W.art(n, 240, { page })); ['xowS', 'xowU', 'xowD'].forEach((n) => W.art(n, 300, { page })); W.art('xliz', 150, { page }); W.art('xcfl', 170, { page }); W.art('xcbud', 150, { page }); W.art('xchime', 320, { page }); }
  W.def('mote', 32, 32, (c, w, h) => PT.softDot(c, w, h, '#ffeebf', 1));
  W.def('dust', 40, 40, (c, w, h) => PT.softDot(c, w, h, '#e8c8a0', 0.8));
  ['vjosh', 'vsag0', 'vsag1', 'vocot', 'vyucca'].forEach((n) => W.art(n, 560, { leaf: n === 'vocot' || n === 'vyucca' ? -0.5 : 0 }));
  const cacti = [cp[0], cp[1], cp[2], 'vjosh', 'vsag0', 'vsag1', 'vocot', 'vyucca'], sage = [cp[7], cp[8]], grass = [cm[0], cm[1], cm[2], cm[3]], rocks = [cm[6], cm[7], cm[8], cm[9]];
  await W.breathe();
  W.art('arch', 1300, { page: 2 });
  W.art('wall', 900, { page: 2 });
  await W.breathe();

  // ---------------- painted canyon land: dusk fading to a moonlit night
  W.backdrop({ a: W.tex.back, b: W.tex.back2, aspect: W.man.back.back[0] / W.man.back.back[1], sun: [0.867, 0.665], zoom: 1.08, vo: 0.03, sky: [0.62, 0.88, 0.01, 0.015], twinkle: 0.7, haze: [0.3, 0.6, 0.3, 0] });
  W.toFront();
  // twinkling stars and a shooting star over the painted sky
  const stars = W.particles({ n: 90, kind: 0, box: [520, 150, 10], y0: 80, z0: -900, vel: [0, 0], wob: [0, 0, 1], size: [1.6, 3.6], col: [0.9, 0.95, 1], alpha: 0, tw: 2.2, twAmt: 1 });
  const SS = W.layer(-900, { cap: 2, dynamic: true });
  const star = { i: SS.put('beam', 0, 0, 60, { w: 2.2, ay: 1, rot: 1.05, mode: 1, alpha: 0 }), t: 9, life: 1, x: 0, y: 0 };
  W.ticks.push((S, dt) => {
    stars.u.uAlpha.value = clamp((S.px - 30) / 70, 0, 1) * 0.9;
    star.t -= dt;
    if (star.t < 0 && S.px > 60) { star.t = 5 + R() * 8; star.life = 0; star.x = S.camX + (R() - 0.3) * 420; star.y = 250 + R() * 160; }
    if (star.life < 1) { star.life += dt / 0.8; const k = star.life; SS.s.move(star.i, star.x - k * 150, star.y - k * 86); SS.s.look(star.i, Math.sin(Math.min(1, k) * Math.PI) * 0.9); } else SS.s.look(star.i, 0);
  });
  const d2 = (x) => 3.4 + 1.8 * sin(x * 0.022 + 3) + 0.7 * sin(x * 0.06), d3 = (x) => 2 + 1.2 * sin(x * 0.035 + 0.5) + 0.4 * sin(x * 0.1), d4 = (x) => g(x) + 1.0 + 0.4 * sin(x * 0.07 + 2);
  const sand = (z, fn, fog, dark) => W.ridge({ z, fn, top: v3('#d48656'), bot: v3('#a8603f'), gradH: 10, fog, edge: 0.35, gtex: W.tex.ground, gtexS: 0.12, gdark: dark, grain: 0.05, ns: 0.03, mist: 0.2, mistH: 10 });
  W.mist(-130, -4, 16, { alpha: 0.4, scale: 0.009, speed: 0.004, glow: 0.5 });
  sand(-90, d2, 0.42, 0.6);
  const L2 = row(W, -89.5, d2, 0.4, spires, [12, 34], [10, 20], { cluster: 0.03, sway: 0 });
  { const [a, b] = W.span(-90); W.scatter(L2, buttes, a, b, [70, 120], [16, 24], d2, { sink: 0.06, sway: 0 }); }
  { const WL = W.layer(-88, { fog: 0.4, cap: 16, page: 2 }), [a, b] = W.span(-88), aw = W.F('wall').aspect; let k = 0; for (let x = a; x < b + 40; k++) { const h = 26 + (k % 3) * 3.5; WL.put('wall', x, d2(x) - 4.5, h, { flip: k % 2 === 0, root: 0.08, bright: 0.94 + (k % 2) * 0.08 }); x += h * aw * 0.62; } }   // one continuous far cliff: the paintings overlap so no end is ever in view
  sand(-40, d3, 0.3, 0.55);
  { const WL = W.layer(-39.8, { fog: 0.4, cap: 16, page: 2 }), [a, b] = W.span(-39.8), aw = W.F('wall').aspect; let k = 0; for (let x = a; x < b + 20; k++) { const h = 12.5 + (k % 3) * 2.2; if ((x < 100 || x > 140) && !(x > 8 && x < 24) && !(x > 38 && x < 54)) WL.put('wall', x, d3(x) - 3.4, h * 0.82, { flip: k % 2 === 1, root: 0.1, bright: 0.92 + (k % 3) * 0.05 }); x += h * aw * 0.6; } }
  const L3 = row(W, -39.5, d3, 0.28, spires, [26, 60], [8, 14], { sway: 0, avoid: [[104, 132]] });
  L3.put(buttes[1], 118, d3(118) - 1.2, 15, { flip: true });
  const coy = new Critter(W, 'coyote', 'coyote', { x: 116.2, y: d3(118) + 13.3, z: -39.4, h: 1.7, fog: 0.05 });
  W.ticks.push((S, dt, T) => { const hw = Math.max(0, Math.sin(T * 0.33)); coy.t += dt; coy.a.neck = -0.28 + 0.3 * hw + 0.03 * Math.sin(T * 7) * hw; coy.a.tail = 0.12 * Math.sin(T * 0.9); coy.push(); });
  W.mist(-39, -2, 5, { fn: d3, alpha: 0.2, scale: 0.03, speed: 0.012, glow: 0.4 });
  { const [a, b] = W.span(-40); W.scatter(L3, cacti, a, b, [10, 24], [5, 8], d3, { sink: 0.03, sway: 0, shadow: 0.3, shadowW: 0.5 }); W.scatter(L3, sage.concat(rocks), a, b, [5, 13], [1.2, 2.6], d3, { sink: 0.12 }); }
  await W.breathe();
  sand(-16, d4, 0.04, 0.5);
  const AR = W.layer(-15.6, { fog: 0.03, cap: 4, page: 2 });
  // the arches' painted feet end in a flat cut: set a little deeper with a longer fade, and fallen blocks, sage and drifted sand lie along each foot (below)
  AR.put('arch', 92, d4(92) - 0.85, 13.5, { root: 0.085, contact: 1.0, gy: d4(92) + 0.05, contactA: 0.5 }); AR.put('arch', 153, d4(153) - 0.85, 11.5, { flip: true, root: 0.085, contact: 1.0, gy: d4(153) + 0.05, contactA: 0.5 });
  flock(W, -15, 91, d4(91) + 5.5, 9, { spread: 5, perch: 3, hidden: true, size: 0.55, trigger: 7, dir: -1, up: 'xcrU', dn: 'xcrD', sit: 'xcrS' });
  const L4 = row(W, -15.4, d4, 0.03, cacti, [14, 30], [4.5, 6.5], { sway: 0, avoid: [[80, 104], [140, 164]], shadow: 0.4, shadowW: 0.5 });
  { const hs = (k) => { const s = Math.sin(k * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };   // its own little hash, so the rest of the canyon's random layout stays where it was
    let k = 0; const aw = W.F('arch').aspect;
    for (const [x0, h, flip] of [[92, 13.5, false], [153, 11.5, true]]) {
      const w = h * aw, legs = flip ? [[0, 0.36], [0.725, 0.99]] : [[0.01, 0.275], [0.64, 1.0]];
      for (const [u0, u1] of legs) { const a = x0 - w / 2 + u0 * w, b = x0 - w / 2 + u1 * w;
        for (let x = a - 0.3 + hs(k++) * 1.2; x < b + 0.3; x += 1.3 + hs(k++) * 2.2) {   // loose and uneven, a little in front of the foot and behind it, never a row
          const r = hs(k++), n = r < 0.4 ? rocks[(hs(k++) * 4) | 0] : r < 0.75 ? grass[(hs(k++) * 4) | 0] : sage[(hs(k++) * 2) | 0], hh = r < 0.4 ? 0.4 + hs(k++) * 1.1 : 0.5 + hs(k++) * 0.7;
          if (x > 147.4 && x < 151.4) continue;   // nothing standing up behind the camper's head as he sits by the fire
          L4.put(n, x, d4(x) - hh * 0.12, hh, { dz: -0.3 + hs(k++) * 1.3, flip: hs(k++) < 0.5, root: 0.14, bright: 0.86 + hs(k++) * 0.12 }); } } } }
  L4.put(cp[9], 41, d4(41) - 0.2, 5.5, {}); L4.put(cp[9], 124, d4(124) - 0.2, 5, { flip: true }); L4.put(cp[6], 62, d4(62) - 0.1, 3.4, {});
  { const [a, b] = W.span(-16); W.scatter(L4, rocks.concat(sage, [cp[3], cp[5]]), a, b, [4, 11], [1.1, 2.4], d4, { sink: 0.14 }); }
  await W.breathe();

  // ---------------- canyon floor
  const zF = -7.4;
  W.groundRidge({ z: zF, fn: g, step: 0.25, top: v3('#e8b274'), bot: v3('#8e5238'), gradH: 3.3, gtex: W.tex.ground, ptex: W.tex.path, gtexS: 0.28, gdark: 0.62, grain: 0.05, ns: 0.11, path: 0.25, crestAO: 0.16, edge: 0.3, slopeK: 0 });
  const floorY = (x, z) => g(x) + (z < zF ? 1.0 * clamp((zF - z) / 8.6, 0, 1) : 0);
  const UG = W.layer(-6, { cap: 400 });
  strew(W, UG, 150, -24, LEN + 24, -15, -1.4, (R) => { const k = R(); return k < 0.34 ? { n: sage[(R() * 2) | 0], h: 0.7 + R() * 0.7, sway: 0.02 } : k < 0.6 ? { n: rocks[(R() * 4) | 0], h: 0.3 + R() * 0.6 } : k < 0.76 ? { n: [cp[4], cp[5], cm[11]][(R() * 3) | 0], h: 0.7 + R() * 0.7, sway: 0.01 } : { n: [cm[4], cm[5]][(R() * 2) | 0], h: 0.4 + R() * 0.3, sway: 0.06 }; }, floorY, { shadow: 0.42, dir: -1, len: 2.1, avoid: [[144.6, 148.6], [148.6, 152.2]] });   // nothing under the bedroll, nor a pale sage growing out of the camper's head as he sits by the fire
  W.tufts(grass, -24, LEN + 24, [-7.1, -0.9], 190, [0.4, 0.8], { sway: 0.08 });
  // camp under the arch
  const FX = 151, fy = g(FX);
  const CP = W.layer(-1.3, { cap: 20 });
  CP.put('bedroll', 146.6, g(146.6) - 0.05, 0.42, { dz: -0.9, contact: 1.1, gy: g(146.6) + 0.02 });
  CP.put('log', FX - 1.3, g(FX - 1.3) - 0.08, 0.62, { dz: -0.35, contact: 1.05, gy: g(FX - 1.3) + 0.02 });   // right behind where the camper sits
  // r10: the ring painted from a low eye, so it lies flat on the sand (the old one, painted from above, stood up like a card)
  CP.put('firepit', FX, fy - 0.08, 0.66, { root: 0.1, bright: 0.8, contact: 1.15, gy: fy + 0.02 });
  CP.put('glow', FX, fy + 0.9, 7, { ax: 0.5, ay: 0.5, mode: 1, alpha: 0.11, phase: 1 });
  W.fire(FX, fy + 0.12, -1.3, 1.2, 1.8);
  W.layer(-1.25, { cap: 1 }).put('firepitF', FX, fy - 0.08, 0.66 * 114 / 276, { root: 0.1, bright: 0.8 });
  W.layer(-1.6, { cap: 1 }).put('glow', FX, fy + 0.02, 1.0, { w: 6.5, ax: 0.5, ay: 0.5, mode: 1, alpha: 0.2, phase: 2 });   // a warm pool of firelight lying on the sand   // stones and logs in front of the flames' foot
  W.light(FX, fy + 0.7, -1.2, [1, 0.6, 0.26], 1.25, 5.8, 0.35);
  CP.put('glow', FX + 0.15, fy + 0.6, 2.0, { ax: 0.5, ay: 0.5, mode: 1, alpha: 0.26, phase: 4 });
  W.particles({ n: 26, kind: 0, follow: false, x0: FX, box: [1.6, 4.6, 0.4], y0: fy + 0.5, z0: -1.4, vel: [0.1, 1.2], wob: [0.35, 0, 2], size: [0.05, 0.11], col: [1, 0.6, 0.2], alpha: 0.9, rise: 1 });
  // ---------------- life along the far edge of the path
  const NP = W.layer(-0.86, { cap: 12 }), SP = new Pool(W, -0.8, 50, 'mote', 1);
  // a lizard basking on a warm rock
  const LX = 30;
  NP.put(rocks[0], LX, g(LX) - 0.06, 0.44, { root: 0.12 }); NP.put(sage[0], LX - 0.75, g(LX - 0.75) - 0.05, 0.5, { sway: 0.02, root: 0.2 });
  hopper(W, { x: LX + 0.06, z: -0.82, h: 0.25, y: (x) => g(x) + 0.29 * clamp(1 - (Math.abs(x - LX) - 0.28) / 0.2, 0, 1), sit: ['xliz', 'lizard'], leap: ['xliz', 0.25], face: 1, notice: 6.5, flee: 3, speed: 4.4, hopL: 0.5, hopH: 0, runs: [3.2, 6], k: 2.2, tailK: 0.22, lift: 0.22, fade: 2, shW: 0.42, shA: 0.4 });
  // Grandpa's lantern: the player lights it (or it is lit for them a few steps on, so the beat is never lost)
  // (the chapter definition is shared, so nothing is written into it; the lantern is lit here instead)
  W.d.lantern = 0; const GLX = 56.5;
  W.ticks.push((S) => { if (!S.lantern && S.px > 61.5 && !S.ending) { touch(S, S.px + 0.4, { busy: 0.9, reach: 1.0, alert: 0 }); S.lantern = true; } });   // walked past it: the camper lights it anyway, a step before the line
  W.interact({ x: GLX, r: 2.2, hint: 'light grandpa’s lantern', when: (S) => !S.lantern, onAct: (S) => { touch(S, S.px + 0.4, { busy: 1.1, reach: 1.0, alert: 0 }); S.lantern = true; S.dogJump = true; } });
  // prickly pears whose buds open when the lantern comes by
  const pear = W.F(cp[3]), PH = 1.25, PW = PH * pear.aspect, budA = W.F('xcbud').aspect, flA = W.F('xcfl').aspect;
  const pears = [[66.5, -0.84, false, [0, 1, 2, 3]], [72.6, 1.1, true, [0, 1, 4]], [76.6, -0.84, true, [0, 2, 3, 4]]].map(([x, z, flip, pick]) => ({ x, z, flip, t: -1, buds: pick.map((k) => { const [u, v] = [[0.33, 0.96], [0.78, 0.8], [0.52, 0.6], [0.93, 0.7], [0.1, 0.72]][k]; return { x: x + ((flip ? 1 - u : u) - 0.5) * PW, y: g(x) - 0.06 + PH * v - 0.03, rot: (u - 0.5) * -0.7 * (flip ? -1 : 1), open: false }; }) }));
  const putPear = (L, B, p) => { L.put(cp[3], p.x, g(p.x) - 0.06, PH, { dz: p.z - L.z, flip: p.flip, root: 0.1 }); p.B = B; for (const b of p.buds) b.i = B.put('xcbud', b.x, b.y, 0.19, { ax: 0.6, ay: 0.05, rot: b.rot, dz: p.z + 0.01 - B.z }); };
  const BB = W.layer(-0.83, { cap: 10, dynamic: true, page: 9 });
  pears.filter((p) => p.z < 0).forEach((p) => putPear(NP, BB, p));
  for (const p of pears) W.interact({ x: p.x, r: 2.2, auto: true, when: (S) => S.lantern, onAct: (S) => { p.t = 0; notice(S, p.x, 3, 0); } });
  W.ticks.push((S, dt) => {
    for (const p of pears) {
      if (p.t < 0 || p.t > 4) continue; p.t += dt;
      p.buds.forEach((b, k) => {
        const u = clamp((p.t - 0.25 - k * 0.42) / 0.8, 0, 1); if (u <= 0) return;
        if (!b.open && u > 0.22) { b.open = true; p.B.s.frame(b.i, W.F('xcfl'), false); SP.emit(b.x, b.y + 0.16, { n: 5, spread: 0.2, up: 0.5, vs: 0.5, grav: 0.05, size: 0.05, life: 2.2, alpha: 0.9, drag: 1.5, wob: 0.15 }); }
        const h = b.open ? 0.3 * (0.45 + 0.55 * u + 0.22 * sin(u * 9.4) * (1 - u)) : 0.19 * (1 + 0.5 * u);
        p.B.s.size(b.i, h * (b.open ? flA : budA), h);
      });
    }
  });
  // an owl in a dead juniper: it watches the lantern come, then drops off its branch and sweeps away low over the path
  const OTX = 82, OX = OTX + 0.07 * 3.1 * W.F(cp[9]).aspect, OY = g(OTX) - 0.1 + 3.1 * 0.955;
  NP.put(cp[9], OTX, g(OTX) - 0.1, 3.1, { root: 0.05, dz: -1.1 });   // stands back from the path, so nobody walks through it
  const owlC = new Critter(W, 'xowS', 'owl', { x: OX, y: OY, z: -1.95, h: 0.62, shadow: false }), owl = { st: 0, t: 0 };
  // wind chimes somebody hung in another
  // (flipped, so its chimes hang from the branch on the near side: the camper reaches them clear of the tree; unflipped he stood inside its leaves)
  const JX = 105.6, chX = JX - 0.43 * 2.7 * W.F(cp[9]).aspect, chY = g(JX) - 0.1 + 2.7 * 0.69;
  NP.put(cp[9], JX, g(JX) - 0.1, 2.7, { root: 0.05, flip: true });
  const CH = W.layer(-0.85, { cap: 1, dynamic: true, page: 9 });
  const chime = hung(W, CH, CH.put('xchime', chX, chY, 0.72, { ax: 0.49, ay: 0.985 }), { k: 16, c: 0.7, wind: 0.06 });
  W.interact({ x: chX - 0.3, r: 1.6, hint: 'brush the chimes', y: chY + 0.55, z: -0.85, once: false, again: 2.2, onAct: (S) => {
    chime.kick(1.3 * (S.px > chX ? -1 : 1)); touch(S, chX, { busy: 0.7, reach: 0.9 }); S.dogPlayT = 2.2;
    SP.emit(chX, chY - 0.4, { n: 10, spread: 0.4, sy: 0.5, up: 0.5, vs: 0.8, grav: -0.1, size: 0.06, life: 1.6, alpha: 0.9, drag: 1.5, wob: 0.2 });
  } });
  // a cottontail out in the cool of the night
  hopper(W, { x: 121, z: -0.76, h: 0.33, sit: ['xrbC', 'rabCrouch'], alert: ['xrbS', 'rabSit', 0.45], leap: ['xrbL', 0.3], face: 1, notice: 9, flee: 4.6, speed: 5.8, hopL: 1.05, hopH: 0.3, runs: [6, 10], bark: true, k: 1.6, fade: 3,
    land: (x, y) => W.puff(x, y + 0.04, { n: 2, size: 0.14, grow: 2, up: 0.3, spread: 0.4, life: 0.8, alpha: 0.2, grav: 0.15, z: -0.5 }) });
  { const T2 = W.tufts(grass, -24, LEN + 24, [-0.62, -0.32], Math.round(LEN * 1.1), [0.3, 0.55], { sway: 0.09, root: 0.35 }), P2 = T2.s.aPos;   // the path's edge is never a ruled line: grass leans over it
    for (let i = 0; i < T2.s.n; i++) if (Math.abs(P2[i * 3] - (FX - 0.1)) < 1.6) T2.s.look(i, 0); }   // but none at the fire ring's feet: lit white by the flames it read as a plant growing out of the fire, over the seated camper's boot
  W.actors();
  W.mist(1.5, -0.2, 1.3, { fn: g, alpha: 0.12, scale: 0.08, speed: 0.05, glow: 0.2 });
  W.puffs(['dust'], 60);
  { const L = W.layer(0.8, { cap: 2 }), B = W.layer(0.81, { cap: 4, dynamic: true, page: 9 }); pears.filter((p) => p.z > 0).forEach((p) => putPear(L, B, p)); }
  const OF = W.layer(0.9, { cap: 1, dynamic: true, page: 9 }), owU = W.F('xowU'), owD = W.F('xowD');
  OF.put('xowU', 0, -99, 0.9, { ax: 0.5, ay: 0.5, alpha: 0 });
  W.ticks.push((S, dt) => {
    if (owl.st === 3) return;
    const d = OX - S.px;
    if (owl.st < 2) {
      owlC.idle(dt, owl.st ? 0.3 : 1.2);
      if (owl.st === 1) { owlC.a.neck += (clamp(d * 0.07, -0.32, 0.32) - owlC.a.neck) * 0.5; owlC.push(); }      // its head tilts after the light
      if (owl.st === 0 && Math.abs(d) < 10) { owl.st = 1; notice(S, OX, 3.5, 2.5); }
      else if (owl.st === 1 && Math.abs(d) < 1.9) { owl.st = 2; owl.t = 0; owlC.w.alpha = 0; S.dogBark = true; notice(S, OX + 5, 2.5, 2); }
      return;
    }
    owl.t += dt; const t = owl.t, up = (t * 3.1) % 1 < 0.5, f = up ? owU : owD, h = up ? 0.95 : 0.8;
    OF.s.frame(0, f, false); OF.s.size(0, h * f.aspect, h);
    OF.s.move(0, OX + 0.3 + t * (3.6 + t * 1.3), OY + 0.3 - 1.9 * sin(Math.min(1, t / 1.7) * Math.PI) + Math.max(0, t - 1.7) * (1.2 + t) + (up ? 0.06 : -0.04));
    OF.s.rot(0, 0.25 * Math.cos(Math.min(1, t / 1.7) * Math.PI) * -1); OF.s.look(0, clamp(1 - (t - 3.3) / 1, 0, 1) * clamp(t / 0.12, 0, 1));
    if (t > 4.4) owl.st = 3;
  });
  W.ticks.push((S) => { if (W.camper.stepped) W.puff(S.px - S.facing * 0.15, S.py + 0.06, { n: 2, size: 0.2, grow: 2.2, up: 0.3, vx: -S.facing * 0.3, spread: 0.5, life: 1.0, alpha: 0.2, grav: 0.15 }); if (W.dog.stepped && S.dog.speed > 3) W.puff(S.dog.x, S.dog.y + 0.05, { n: 1, size: 0.16, grow: 2.2, up: 0.3, spread: 0.4, life: 0.9, alpha: 0.2, grav: 0.15, z: S.dog.z + 0.2 }); });
  // tumbleweeds
  const TW = W.layer(1.6, { cap: 8, dynamic: true });
  const tw = {};
  const tws = [0, 1, 2].map((k) => {
    const t = { sh: TW.put('shadow', -50, 0, 0.09, { w: 0.62, ay: 0.5, mode: 3, alpha: 0, root: 0 }), i: TW.put(cm[10], -50, 0, 0.7, { ax: 0.5, ay: 0.5 }), x: 40 + k * 37, v: 2.4 + k * 0.8, ph: k * 2, air: false, y: 0, vx: 0, vy: 0 };
    // walk into one and it gets a boot: up and away, bouncing, before the wind takes it again
    W.interact({ x: () => t.x, r: 0.6, auto: true, once: false, again: 1.4, when: () => !t.air && !t.gone, onAct: (S) => {
      // a boot, and the wind takes it: it sails off out of sight instead of rolling straight back to be kicked again
      t.air = true; t.gone = true; t.y = 0.25; t.vy = 5.4; t.vx = S.facing * (6.5 + Math.abs(S.vel) * 1.2);
      if (!(S.t - (tw.lastPlay || -99) < 20)) { tw.lastPlay = S.t; S.dogPlayT = 1.6; notice(S, t.x + S.facing * 3, 1.6, 1.5); }   // Moss only gets excited about it once in a while

      W.puff(t.x, g(t.x) + 0.15, { n: 5, size: 0.24, grow: 2.4, up: 0.5, vx: t.vx * 0.2, spread: 0.8, life: 1.0, alpha: 0.25, grav: 0.2, z: 1.7 });
    } });
    return t;
  });
  const twShadow = (t, up) => { const k = Math.min(1, up / 1.6); TW.s.move(t.sh, t.x, g(t.x) + 0.02); TW.s.size(t.sh, 0.62 * (1 - 0.45 * k), 0.09 * (1 - 0.3 * k)); TW.s.look(t.sh, 0.42 * (1 - 0.75 * k)); };   // a soft shadow on the sand under every bounce, so none of them floats
  W.ticks.push((S, dt, T) => {
    for (const t of tws) {
      if (t.air && t.gone) {   // kicked: bounding away on the gust, light as paper, until it is out of sight; then it comes back much later from far ahead
        t.x += t.vx * dt; t.y += t.vy * dt; t.vy -= 5.2 * dt;
        if (t.y <= 0) { t.y = 0; t.vy = 2.6 + R() * 1.6; W.puff(t.x, g(t.x) + 0.1, { n: 2, size: 0.2, grow: 2.2, up: 0.3, spread: 0.5, life: 0.8, alpha: 0.18, grav: 0.15, z: 1.7 }); }
        if (Math.abs(t.x - S.camX) > 22) { t.air = false; t.gone = false; t.y = 0; t.x = S.camX + 45 + R() * 40; if (Math.abs(t.x - FX) < 8) t.x = FX + 30 + R() * 20; t.v = 2.2 + R() * 1.6; t.ph = -T * 2.4; }
        TW.s.move(t.i, t.x, g(t.x) + 0.34 + t.y); TW.s.rot(t.i, t.x * 2.6); twShadow(t, t.y); continue;
      }
      if (t.air) {
        t.x += t.vx * dt; t.y += t.vy * dt; t.vy -= 9.5 * dt; t.vx *= 1 - Math.min(1, dt * 0.5);
        if (t.y <= 0) { t.y = 0; if (t.vy < -1.6) { t.vy *= -0.48; W.puff(t.x, g(t.x) + 0.1, { n: 2, size: 0.2, grow: 2.2, up: 0.3, spread: 0.5, life: 0.8, alpha: 0.2, grav: 0.15, z: 1.7 }); } else { t.air = false; t.v = 2.2 + R() * 1.6; t.ph = -T * 2.4; } }
        TW.s.move(t.i, t.x, g(t.x) + 0.34 + t.y); TW.s.rot(t.i, t.x * 2.6); twShadow(t, t.y); continue;
      }
      const hold = (S.busy > 0 || S.kneelT > 0 || S.pet > 0) && t.x > S.px - 0.6 && t.x < S.px + 2.6;   // a lull while he kneels to pet Moss or reaches for something: one rolling through him read as passing through his legs
      if (!hold) t.x -= t.v * dt; if (t.x < S.camX - 18 || (Math.abs(t.x - FX) < 5.5 && S.px > FX - 14)) { t.x = S.camX + 17 + R() * 26; t.v = 2.2 + R() * 2; if (Math.abs(t.x - FX) < 8) t.x = FX + 30 + R() * 20; }   // never rolling through the campfire
      const hop = Math.abs(sin(T * 2.4 + t.ph)) * 0.35; TW.s.move(t.i, t.x, g(t.x) + 0.34 + hop); TW.s.rot(t.i, t.x * 2.6); twShadow(t, hop);
    }
  });
  { const T3 = W.tufts(grass, -24, LEN + 24, [0.9, 5.8], 170, [0.4, 0.75], { sway: 0.08, bright: 0.9 }), P3 = T3.s.aPos;   // none right in front of the fire seat: lit by the flames they blew out white over the pair
    for (let i = 0; i < T3.s.n; i++) if (Math.abs(P3[i * 3] - (FX - 1.2)) < 2.6 && P3[i * 3 + 2] < 2.6) T3.s.look(i, 0); }
  const UF = W.layer(3, { cap: 200 });
  strew(W, UF, 60, -20, LEN + 20, 1.4, 5.6, (R, x, z) => { if (Math.abs(x - FX) < 4.2) return null; const k = R(), cap = 0.2 + (z - 1.4) * 0.24; return k < 0.4 ? { n: sage[(R() * 2) | 0], h: Math.min(0.6 + R() * 0.5, cap + 0.12), sway: 0.02 } : { n: rocks[(R() * 4) | 0], h: Math.min(0.25 + R() * 0.45, cap) }; }, (x) => g(x), { shadow: 0.42, dir: -1, len: 2.1 });   // the nearer to the path, the lower: a big rock or sage just in front of the walkers covered their legs and paws (as if he stood in it)
  // ---------------- near bank + soft foreground
  // the near bank is painted as the same floor (mapped where the floor really lies, same paint and shade as the floor's near rows), so its
  // crest leaves no soft band across the sand; now the floor holds all the way to the lens, the ending needs no raised drift to hide it
  const gB = (x) => g(x) - 0.03;
  W.groundRidge({ z: 6, fn: gB, step: 0.25, top: v3('#e8b274'), bot: v3('#8e5238'), gradH: 0.05, gtex: W.tex.ground, ptex: W.tex.path, gtexS: 0.28, gdark: 0.62, grain: 0.05, ns: 0.11, edge: 0.4, slopeK: 0, crestAO: 0 });
  const FB = W.layer(6.05, { cap: 200, bright: 0.5 });
  W.scatter(FB, grass.concat(sage, rocks), -10, LEN + 10, [0.8, 3], [0.4, 1.0], gB, { sink: 0.12, sway: 0.04, vary: 0.3 });
  { const P = FB.s.aPos, ids = []; for (let i = 0; i < FB.s.n; i++) if (P[i * 3] > FX - 4 && P[i * 3] < FX + 2.2) ids.push(i);
    let k = 0, kSet = -1;
    W.ticks.push((S, dt) => {   // as the camera pushes in on the pair by the fire, the big soft plants right in front of them fade away (the ones framing the sides stay)
      k += ((S.ending && S.px > FX - 14 ? 1 : 0) - k) * Math.min(1, dt * 0.9);
      if (Math.abs(k - kSet) < 0.002) return; kSet = k;
      for (const i of ids) FB.s.look(i, 1 - k);
    }); }
  foreground(W, fg, null, { gap: [6, 17], hr: [1.6, 3.2], avoid: [[143, 158]], drop: 1.4 });   // set low enough that a soft rock at the lens never swallows the walkers' feet
  // ---------------- air
  W.particles({ n: 80, kind: 1, box: [46, 9, 16], y0: 0.2, z0: -10, vel: [-0.9, 0.03], wob: [0.6, 0.3, 0.5], size: [0.03, 0.07], col: [1, 0.85, 0.7], alpha: 0.35, lit: 1, tw: 1.5, twAmt: 0.5 });
  W.particles({ n: 6, kind: 8, bits: ['xcrU', 'xcrD'], box: [60, 7, 20], y0: 6, z0: -30, vel: [-3.5, 0], wob: [5, 2.5, 2.2], size: [0.65, 1.04], alpha: 0.9, col: [0.55, 0.5, 0.62], lit: 1 });
}
