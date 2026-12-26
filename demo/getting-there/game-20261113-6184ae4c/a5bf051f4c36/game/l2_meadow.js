// Chapter II: Goldmeadow. Wildflower hills through a long afternoon, built from painted art.
import * as PT from './paint.js';
import { flock, bokeh, banks, fill, row, foreground, strew, bits } from './kit.js';
import { Critter } from './critters.js';
import { Pool, hopper, post, touch, notice } from './life.js';
import { audio } from './audio.js';
const { v3 } = PT;
const sin = Math.sin, exp = Math.exp, clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

const smoothstep01 = (v) => { v = Math.min(1, Math.max(0, v)); return v * v * (3 - 2 * v); };
// the lunch under the oak: the camera draws in on the pair while they eat (levels.js meadow cam reads this)
export const MEADOW_CAM = { lunch: 0, zoom: 0.55, lift: -0.9 };
export async function meadowBuild(W) {
  const g = W.ground, R = W.R, LEN = W.len;
  await W.loadArt('meadow');
  W.common();
  // ---- page 1
  W.art('mill0', 900); W.art('mill1', 900);
  const trees = [W.art('mt0', 900, { leaf: 1 }), W.art('mt2', 0, { leaf: -1 }), W.art('mt3', 0, { leaf: 1 }), W.art('vmaple', 700, { leaf: 1 }), W.art('vpoplar', 700, { leaf: -0.9 })], birch = W.art('mt1', 900, { leaf: 1 });
  W.art('vhay', 520, { page: 3 }); W.art('vcart', 460, { page: 3 }); W.art('xlunch', 240, { page: 3 });
  await W.breathe();
  const mb = []; for (let i = 0; i < 10; i++) mb.push(W.art('mb' + i, 0, { leaf: i < 5 ? 0.9 : 0 }));
  const mf = []; for (let i = 0; i < 13; i++) mf.push(W.art('mf' + i, 0, { leaf: i < 5 ? -0.8 : -0.7 }));
  const ma = []; for (let i = 0; i < 7; i++) ma.push(W.art('ma' + i));
  const fg = [0, 1, 2, 3, 4].map((i) => W.art('fg' + i, 0, { scale: 0.3, as: 'fg' + i + 'b', leaf: -0.6 }));
  bits(W);
  { const page = W.lifePage(); ['xrbS', 'xrbC', 'xrbL'].forEach((n) => W.art(n, 240, { page })); ['xdnA', 'xdnB'].forEach((n) => W.art(n, 300, { page })); W.art('xseed', 110, { page }); W.art('xpost', 460, { page }); W.art('xbell', 240, { page }); }
  ['#e8412f', '#fffaf0', '#f6cf3c', '#8a6ae0'].forEach((col, i) => W.def('pet' + i, 26, 26, (c, w, h) => PT.petal(c, w, h, col)));
  const bushes = mb.slice(0, 5), grass = mf.slice(0, 5), flowers = mf.slice(5);
  await W.breathe();
  // ---- page 2
  W.art('oak', 1500, { page: 2, leaf: 1 }); W.art('bank', 1000, { page: 2, leaf: 0.6 });
  await W.breathe();
  W.art('hill', 832, { page: 2 });
  await W.breathe();

  // ---------------- the painted valley
  W.backdrop({ a: W.tex.back, b: W.tex.back2, aspect: W.man.back.back[0] / W.man.back.back[1], sun: [0.9, 0.47], zoom: 1.08, vo: 0.03, sky: [0.6, 0.84, 0.016, 0.02], haze: [0.4, 0.62, 0.3, 0] });
  W.toFront();
  const BL = W.layer(-320, { fog: 0.1, cap: 4, dynamic: true });
  const bals = [[40, 66, 20, 4], [190, 92, 15, 5], [-70, 80, 13, 6]].map(([x, y, h, k]) => ({ x, y, i: BL.put(ma[k], x, y, h, {}), ph: k * 2.1, v: 0.35 + k * 0.05 }));
  W.ticks.push((S, dt, T) => { for (const b of bals) BL.s.move(b.i, b.x + T * b.v, b.y + sin(T * 0.2 + b.ph) * 3); });
  const h3 = (x) => 5 + 2.6 * sin(x * 0.022 + 0.6) + 1.0 * sin(x * 0.06), h4 = (x) => 3.0 + 1.6 * sin(x * 0.033 + 4) + 0.5 * sin(x * 0.09), h5 = (x) => g(x) + 1.2 + 0.5 * sin(x * 0.06 + 1);
  // far rolling hills with the windmill
  fill(W, -80, h3, '#86a850', '#5f8c44', 0.32);
  banks(W, 'hill', -79.9, h3, 0.32, 17, { page: 2, sink: 0.56 });
  const L3 = row(W, -79.6, (x) => h3(x) + 1.0, 0.3, trees, [16, 40], [8, 12], { cluster: 0.04 });
  const MX = 118, my = h3(MX) + 1.6;
  L3.put('mill0', MX, my, 13.5, { fog: 0.14, bright: 0.92 });
  const SL = W.layer(-79.4, { cap: 2, dynamic: true, fog: 0.14 });
  const sail = SL.put('mill1', MX + 0.16, my + 10.0, 15, { ax: 0.5, ay: 0.5, bright: 0.95 });
  W.ticks.push((S, dt, T) => SL.s.rot(sail, -T * 0.42));
  await W.breathe();
  // nearer hill with sheep
  fill(W, -34, h4, '#8fb24e', '#5f9040', 0.12);
  banks(W, 'hill', -33.9, h4, 0.12, 9.6, { page: 2, sink: 0.6 });
  const L4 = row(W, -33.6, (x) => h4(x) + 0.5, 0.11, trees.concat([birch]), [22, 42], [8, 11], { sway: 0.008, avoid: [[86, 142]] });
  { const [a, b] = W.span(-34); W.scatter(L4, bushes, a, b, [12, 26], [1.4, 2.3], (x) => h4(x) + 0.3, { sink: 0.3, sway: 0.012, shadow: 0.3, shadowW: 0.9 }); }
  W.mist(-60, -2, 10, { alpha: 0.22, scale: 0.02, speed: 0.01, glow: 0.3 });
  // the flock: each sheep nods, chews and shuffles on its own; two wander
  const sy = (x) => h4(x) - 0.6;
  const sheepF = [22, 26.5, 31, 80, 85, 88.5, 134].map((x, i) => { const k = i % 4; return { walk: i === 2 || i === 5, c: new Critter(W, ma[k], k < 2 ? 'sheepGraze' : 'sheepStand', { x, y: sy(x), z: -33 + i * 0.02, h: 1.5 + (i % 3) * 0.12, flip: i % 2 === 0, fog: 0.08 }) }; });
  W.ticks.push((S, dt, T) => { for (const s of sheepF) { if (s.walk && Math.sin(T * 0.13 + s.c.x) > 0.2) s.c.amble(dt, 0.22, sy); else s.c.idle(dt, 1.6); } });
  // meadow edge with the great oak
  fill(W, -16, h5, '#6f9a3c', '#3f6a2c', 0.04);
  { const SHL = W.layer(-15.9, { cap: 4 }); SHL.put('shadow', 64, h5(66) - 0.1, 1.6, { w: 17, ay: 0.5, mode: 3, alpha: 0.4 }); }
  const L5b = W.layer(-15.6, { fog: 0.04, cap: 8, page: 2 });
  L5b.put('oak', 66, h5(66) - 0.6, 16, { sway: 0.005 });
  let lunchT = 99, lunchX = 63, lunchCap = false;   // lunchCap: the lunch line sits in the top band (as at the fires), clear of the pair kneeling in the grass   // the picnic cloth: laid down as he kneels, packed up as he stands (drawn just before the pair, below)
  { let lunched = false; const say = (S, ate = true) => { if (lunched) return; lunched = true; const el = document.getElementById('story'); el.textContent = ate ? 'We ate lunch under the old oak. Moss had most of mine.' : 'We passed the old oak where Grandpa always stopped for lunch. Moss looked back at it twice.'; if (ate) { document.body.classList.add('seated'); lunchCap = true; } el.style.opacity = 1; S.storyT = 8; S.storyX = S.px; };   // walked on by: no lunch is claimed that never happened
    W.interact({ x: 63, r: 3, hint: 'share lunch with Moss', onAct: (S) => { touch(S, S.px + 0.6, { busy: 3.2, kneel: 3.0, reach: 1.0, alert: 0 }); S.dogJump = true; S.dogPlayT = 0; S.pet = Math.max(S.pet || 0, 2.4); say(S); lunchT = 0; lunchX = S.px + 1.45 * (S.facing || 1); } });
    W.ticks.push((S) => { if (!lunched && S.px > 72) say(S, false);
      if (lunchCap) { const el = document.getElementById('story'); if (el.style.opacity !== '0' || parseFloat(getComputedStyle(el).opacity) > 0.02) document.body.classList.add('seated'); else lunchCap = false; } }); }
  const L5 = row(W, -15.4, h5, 0.04, trees.concat([birch, birch]), [14, 30], [8.5, 12], { sway: 0.008, avoid: [[48, 86]] });
  { const [a, b] = W.span(-16); W.scatter(L5, bushes, a, b, [5, 13], [1.3, 2.3], h5, { sink: 0.12, sway: 0.015 }); }
  banks(W, 'bank', -15.2, h5, 0.04, 3.6, { page: 2, sink: 0.52 });
  await W.breathe();

  // ---------------- the meadow we walk through
  const zF = -7.4;
  W.groundRidge({ z: zF, fn: g, step: 0.25, top: v3('#b4dc58'), bot: v3('#4a8c36'), gradH: 3.3, gtex: W.tex.ground, ptex: W.tex.path, gtexS: 0.2, gdark: 0.5, grain: 0.05, ns: 0.11, path: 0.24, cloud: 0, crestAO: 0.25, slopeK: 0 });
  banks(W, 'bank', zF + 0.1, g, 0, 1.8, { page: 2, sink: 0.36, root: 0.4 });   // tall flowers along the far edge of the meadow floor
  { const R0 = W.R; W.R = PT.rng(5077); W.tufts(mf, -24, LEN + 24, [-7.28, -6.95], 520, [0.5, 1.05], { sway: 0.09, root: 0.3 }); W.R = R0; }   // a ragged hem of grass and flowers over the bank's foot, so the floor never meets it in a ruled line (own random stream: the rest of the layout is unchanged)
  const floorY = (x, z) => g(x) + (z < zF ? 1.2 * clamp((zF - z) / 8.6, 0, 1) : 0);
  const UG = W.layer(-6, { cap: 200 });
  strew(W, UG, 90, -24, LEN + 24, -15, -7.8, (R) => { const k = R(); return k < 0.7 ? { n: bushes[(R() * 5) | 0], h: 0.9 + R() * 0.9, sway: 0.02 } : { n: mb[5 + ((R() * 2) | 0)], h: 0.5 + R() * 0.6 }; }, floorY, { shadow: 0.3, dir: -1, len: 1.9 });
  const FE = W.layer(-5.2, { cap: 60 });
  for (let x = 16; x < 52; x += 1.82) FE.put(mb[7], x, g(x) - 0.06, 0.95, {});
  for (let x = 96; x < 124; x += 1.45) FE.put(mb[8], x, g(x) - 0.08, 0.95, {});
  FE.put(mb[9], 148.5, g(148.5) - 0.05, 1.6, { dz: 1.5 });
  const clump = (x, z) => 0.3 + 0.7 * Math.max(0, sin(x * 0.37 + z * 1.3) * sin(x * 0.083 + 2));
  const field = (x) => 0.25 + 0.75 * (0.5 + 0.5 * sin(x * 0.09) * sin(x * 0.023 + 1));
  W.tufts(grass, -24, LEN + 24, [-7.1, -0.8], 900, [0.55, 1.15], { dens: clump, sway: 0.09 });
  W.tufts(flowers, -24, LEN + 24, [-6.9, -0.9], 640, [0.5, 0.85], { dens: (x, z) => field(x, z) * (0.35 + 0.65 * Math.min(1, Math.abs(Math.sin(x * 0.09 + 2.1)) * 1.8)), sway: 0.1 });
  flock(W, -2.2, 38, g(38) + 0.5, 6, { spread: 4, hidden: true, size: 0.36 });
  flock(W, -2.8, 112, g(112) + 0.5, 8, { spread: 5, hidden: true, size: 0.36, bark: true });
  // ---------------- life along the path
  // dandelion clocks on both edges of the path: brushing past sends the seeds off on the wind
  const dand = [[44.6, -0.8], [46.3, 0.8], [47.7, -0.82], [49.4, 0.82], [50.6, -0.8], [136.4, 0.8], [137.8, -0.8], [139.5, 0.82], [141, -0.82]].map(([x, z], k) => ({ x, z, h: 0.62 + (k % 3) * 0.07, L: null, i: 0, flip: k % 2 === 1 }));
  const putD = (L, d) => { d.L = L; d.i = L.put('xdnA', d.x, g(d.x) - 0.03, d.h, { dz: d.z - L.z, flip: d.flip, sway: 0.05, root: 0.12 }); };
  const DB = W.layer(-0.8, { cap: 8, dynamic: true, page: 9 });
  dand.filter((d) => d.z < 0).forEach((d) => putD(DB, d));
  const petals = (x, y) => W.puff(x, y + 0.1, { n: 2, size: 0.07, grow: 0, up: 1.3, spread: 1.2, life: 1.3, alpha: 0.95, grav: -1.4, spin: 7, z: -0.5 });
  hopper(W, { x: 27.5, z: -0.76, h: 0.33, sit: ['xrbC', 'rabCrouch'], alert: ['xrbS', 'rabSit', 0.45], leap: ['xrbL', 0.3], face: 1, notice: 10.5, flee: 5.4, speed: 5.6, hopL: 1.05, hopH: 0.3, runs: [6, 8, 10], bark: true, k: 1.6, fade: 3, land: petals });
  hopper(W, { x: 127.6, z: -0.76, h: 0.45, sit: ['xrbS', 'rabSit'], leap: ['xrbL', 0.3], face: -1, notice: 9, flee: 4.4, speed: 5.8, hopL: 1.1, hopH: 0.32, runs: [11], k: 1.4, fade: 3, land: petals });
  // a bell on the old boundary post: ring it and the sparrows go up out of the grass
  const bell = post(W, 93.2, -0.84, { item: 'xbell' });
  const bellBirds = flock(W, -1.3, 97, g(97) + 0.45, 7, { spread: 5, hidden: true, size: 0.36, manual: true });
  // a step up to the hanging thing before the hand goes out, so the hand reaches IT (not the post a metre short of it)
  // (and a step BACK when he already stands under it: there his head covered the bell and the hand went out past it)
  const stepUp = (S, hx, then) => { const side = S.px <= hx ? -1 : 1, x = hx + side * 0.52, d = x - S.px, dir = Math.sign(d);
    if (Math.abs(d) < 0.15) { then(S); return; }
    S.auto = dir; let t = 0; const f = (S2, dt) => { t += dt; if ((S2.px - x) * dir >= -0.05 || t > 1.4) { S2.auto = 0; const k = W.ticks.indexOf(f); if (k >= 0) W.ticks.splice(k, 1); then(S2); } }; W.ticks.push(f); };
  W.interact({ x: bell.x, r: 1.6, hint: 'ring the bell', y: bell.y + 0.45, z: -0.84, once: false, again: 2.4, onAct: (S0) => stepUp(S0, bell.hx, (S) => {
    bell.swing.kick(2.3 * (S.px > bell.hx ? -1 : 1)); touch(S, bell.hx, { busy: 0.7, reach: 0.9 }); audio.ringBell(); S.dogJump = true; S.dogBark = true; bellBirds.go = true;
  }) });
  { const FM = W.layer(-2.6, { cap: 8, page: 3 }); FM.put('vhay', 34, g(34) - 0.12, 2.1, { contact: 1.05, gy: g(34) + 0.03, root: 0.06, dz: -0.6 }); FM.put('vcart', 38.2, g(38.2) - 0.06, 1.35, { contact: 0.9, gy: g(38.2) + 0.03, root: 0.04, dz: -0.2 }); FM.put('vhay', 118, g(118) - 0.12, 1.8, { contact: 1.05, gy: g(118) + 0.03, root: 0.06, flip: true, dz: -1.2 }); }   // a haystack and a cart left at the field's edge
  W.tufts(grass, -24, LEN + 24, [-0.62, -0.32], Math.round(LEN * 1.1), [0.4, 0.75], { sway: 0.09, root: 0.35 });   // the path's edge is never a ruled line: grass leans over it
  { const LU = W.layer(-0.2, { cap: 2, dynamic: true, page: 3 }), sh = LU.put('shadow', 0, -99, 0.11, { w: 0.74, ay: 0.5, mode: 3, alpha: 0 }), cl = LU.put('xlunch', 0, -99, 0.34, { ay: 0.12, alpha: 0, root: 0 });
    MEADOW_CAM.lunch = 0;
    W.ticks.push((S, dt) => { MEADOW_CAM.lunch = S.state === 'play' && lunchT < 60 && (lunchT < 4 || (S.storyT > 0 && Math.abs(S.px - lunchX) < 3.5)) ? 1 : 0; if (MEADOW_CAM.lunch) S.leadT = 0.75 * (lunchX > S.px ? 1 : -1);   /* frame the pair and the cloth between them, not the meadow ahead */ if (MEADOW_CAM.lunch === 0 && lunchT > 4) lunchT = 99; if (lunchT > 60) return; lunchT += dt; if (lunchT > 6) return; const k = Math.min(1, Math.max(0, (lunchT - 0.45) / 0.35)) * Math.min(1, Math.max(0, (3.6 - lunchT) / 0.5));
      const y = g(lunchX); LU.s.move(cl, lunchX, y, -0.2); LU.s.move(sh, lunchX, y + 0.01, -0.21); LU.s.look(cl, k); LU.s.look(sh, 0.45 * k); }); }   // the lunch the caption speaks of, on its cloth in the grass between them
  W.actors();
  W.puffs(['xpetal0', 'xpetal1', 'pet0', 'pet2']);
  const DF = W.layer(0.8, { cap: 8, dynamic: true, page: 9 });
  dand.filter((d) => d.z > 0).forEach((d) => putD(DF, d));
  hopper(W, { x: 129.2, z: 0.78, h: 0.33, sit: ['xrbC', 'rabCrouch'], alert: ['xrbS', 'rabSit', 0.45], leap: ['xrbL', 0.3], face: 1, notice: 10, flee: 5.6, speed: 5.4, hopL: 1.0, hopH: 0.28, runs: [6, 9], k: 1.6, fade: 3, land: petals });
  const SEED = new Pool(W, 0.86, 170, 'xseed', 0, 9, 1.3), GLN = new Pool(W, 0.87, 40, 'glowW', 1, undefined, 0.8), dnB = W.F('xdnB');
  for (const d of dand) W.interact({ x: d.x, r: 0.5, auto: true, dog: true, onAct: () => {
    d.L.s.frame(d.i, dnB, d.flip); d.L.s.size(d.i, d.h * dnB.aspect, d.h);
    const w = d.h * 0.815;
    GLN.emit(d.x, g(d.x) + d.h * 0.75, { n: 6, spread: 0.4, sy: 0.3, up: 0.6, vx: 0.6, vs: 1.2, wind: 0.75, grav: 0.08, size: 0.07, life: 4, alpha: 0.7, drag: 0.9, wob: 0.4 });
    for (const [u, v] of [[0.24, 0.66], [0.52, 0.86], [0.75, 0.66]]) SEED.emit(d.x + ((d.flip ? 1 - u : u) - 0.5) * w, g(d.x) + d.h * v, { n: 14, name: 'xseed', spread: 0.16, sy: 0.14, up: 0.8, vx: 0.5, vs: 1.6, wind: 0.75, grav: 0.1, size: 0.17, life: 7, alpha: 1, drag: 0.9, wob: 0.4, tilt: 1.2, spin: 0.9, dz: 0.3 });
  } });
  // a butterfly takes a liking to Moss for a little while
  const BF = W.layer(0.7, { cap: 1, dynamic: true }), bfA = W.F('xbf2').aspect, bf = { st: 0, t: 0, x: 0, y: 0, k: 0 };
  BF.put('xbf2', 0, -99, 0.16, { ax: 0.5, ay: 0.5, alpha: 0 });
  W.bfly = bf;
  W.ticks.push((S, dt, T) => {
    if (bf.st === 3) return;
    const d = S.dog;
    if (bf.st === 0) { if (S.px > 84 && S.px < 90 && !S.ending) { bf.st = 1; bf.t = 0; bf.x = d.x + 4.5; bf.y = d.y + 3.4; } return; }
    bf.t += dt; const leave = bf.t > 12;
    const tx = leave ? bf.x + 2.5 : d.x + d.facing * 0.46 + 0.28 * sin(T * 1.7), ty = leave ? bf.y + 1.6 : d.y + 0.66 + 0.15 * sin(T * 2.3 + 1) + 0.08 * sin(T * 5.1);
    const k = 1 - exp(-dt * (leave ? 0.7 : 2.4)); bf.x += (tx - bf.x) * k; bf.y += (ty - bf.y) * k;
    BF.s.move(0, bf.x, bf.y, d.z + 0.2); BF.s.size(0, 0.16 * bfA * (0.22 + 0.78 * Math.abs(sin(T * 12))), 0.16); BF.s.rot(0, 0.35 * sin(T * 3.1));
    BF.s.look(0, leave ? clamp(1 - (bf.t - 13.5) / 1.5, 0, 1) : clamp(bf.t / 0.8, 0, 1));
    if (!leave) {
      S.dogAlert = Math.max(S.dogAlert || 0, 0.3);
      if (bf.k === 0 && bf.t > 1.6) { bf.k = 1; S.dogPlayT = 2.6; notice(S, d.x, 3, 0); } else if (bf.k === 1 && bf.t > 5.2) { bf.k = 2; S.dogJump = true; } else if (bf.k === 2 && bf.t > 8) { bf.k = 3; S.dogPlayT = 2.2; }
    } else if (bf.t > 15) bf.st = 3;
  });
  W.ticks.push((S) => { if (W.camper.stepped) W.puff(S.px, S.py + 0.25, { n: 3, size: 0.08, grow: 0, up: 1.6, vx: -S.facing * 0.5 + 0.5, spread: 1.6, life: 1.7, alpha: 0.95, grav: -1.3, spin: 7 }); if (W.dog.stepped && Math.random() < 0.4) W.puff(S.dog.x, S.dog.y + 0.2, { n: 2, size: 0.07, grow: 0, up: 1.4, spread: 1.4, life: 1.5, alpha: 0.95, grav: -1.3, spin: 7, z: S.dog.z + 0.3 }); });
  const glade = (x) => 0.25 + 0.75 * smoothstep01(Math.abs(Math.sin(x * 0.12 + 0.7)) * 1.6 - 0.35);   // every so often the flowers give way to plain grass
  W.tufts(grass, -24, LEN + 24, [0.8, 5.8], 560, [0.5, 1.05], { dens: clump, sway: 0.09, bright: 0.86 });
  W.tufts(flowers, -24, LEN + 24, [0.9, 5.6], 380, [0.48, 0.8], { dens: (x) => field(x + 30) * glade(x), sway: 0.1, bright: 0.86 });
  // ---------------- near bank + soft foreground
  const gB = (x) => g(x) - 0.03;
  W.ridge({ z: 6, fn: gB, step: 0.25, top: v3('#3c7a30'), bot: v3('#173a22'), gradH: 1.4, gtex: W.tex.ground, gtexS: 0.35, gdark: 0.25, grain: 0.05, ns: 0.2 });
  banks(W, 'bank', 6.05, gB, 0, 3.0, { page: 2, bright: 0.55, sink: 0.68, range: [-12, LEN + 12] });
  { const R0 = W.R; W.R = PT.rng(6113); banks(W, 'bank', 6.12, (x) => gB(x) - 1.5, 0, 4.2, { page: 2, bright: 0.48, sink: 0.68, root: 0.3, range: [-12, LEN + 12] }); W.R = R0; }   // a second, lower row: a tall phone frame looks further down, and must find foliage there, not the bank's ruled foot (own random stream)
  foreground(W, fg, null, { gap: [2.4, 7], hr: [1.4, 2.6], bright: 0.75 });
  // ---------------- air
  W.particles({ n: 90, kind: 1, box: [46, 9, 15], y0: 0.3, z0: -9, vel: [0.7, 0.05], wob: [0.6, 0.5, 0.6], size: [0.03, 0.07], col: [1, 1, 0.95], alpha: 0.7, tw: 1.5, twAmt: 0.4 });
  W.particles({ n: 22, kind: 7, bits: ['xbf0', 'xbf1', 'xbf2', 'xbf3'], box: [44, 2.2, 9], y0: 0.3, z0: -5, vel: [0.12, 0], wob: [1.6, 0.6, 1.1], size: [0.1, 0.16], lit: 1 });
  W.particles({ n: 10, kind: 7, bits: ['xbf2', 'xbf3', 'xbf1', 'xdrag'], box: [44, 2, 6], y0: 0.4, z0: 2, vel: [-0.1, 0], wob: [1.4, 0.5, 1.3], size: [0.1, 0.15], lit: 1, seed: 19 });
  W.particles({ n: 26, kind: 6, bits: ['xpetal0', 'xpetal1', 'xpetal0', 'xleaf0'], box: [44, 9, 9], y0: 0.2, z0: -6, vel: [0.9, -0.35], wob: [0.7, 0.3, 0.9], size: [0.09, 0.16], lit: 1, seed: 5 });
  W.particles({ n: 5, kind: 8, bits: ['xspU', 'xspD'], box: [150, 14, 40], y0: 16, z0: -120, vel: [2.6, 0], wob: [3, 1.6, 0.5], size: [0.81, 1.37], alpha: 0.85, col: [0.36, 0.34, 0.38], lit: 0.4 });
  bokeh(W, [1, 0.97, 0.8], 18, 0.08);
}
