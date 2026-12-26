;(function(){try{if(typeof window==='undefined')return;window.__nexoraSrc=window.__nexoraSrc||{q:[],reg:function(c,g,s,n){this.q.push(['reg',c,g,s,n]);},regObj:function(g,n){this.q.push(['obj',g,n]);},block:function(){return false;}};window.__nexoraSrcBlock=function(c){try{return !!(window.__nexoraSrc&&window.__nexoraSrc.block&&window.__nexoraSrc.block(c));}catch(e){return false;}};window.__nexoraSpeedMul=window.__nexoraSpeedMul||function(v){try{if(window.__nexoraSrcBlock('speed')&&typeof v==='number'&&isFinite(v)&&v>0&&v<1000){window.__nexoraSpeedMulAt=Date.now();return v*((window.__NEXORA_MOD_CONFIG__||{}).speedMultiplier||1.5);}}catch(e){}return v;};}catch(e){}})();
// Chapter: Winterglass. The high pass the day before Lantern Peak, locked in frozen stillness. Grandpa's lantern carries
// summer: inside its light the same place is shown in high summer. Every painted thing is a matched pair (a summer painting
// and the same painting repainted as deep winter), drawn as sprite modes 11 / 12, masked in world space by U.uThaw (gfx.js).
// The lantern can be set down (it keeps its circle of summer) and picked up again; Moss can carry it in his mouth.
import * as PT from './paint.js';
import { U, THREE } from './gfx.js';
import { audio } from './audio.js';
import { touch, notice, hopper, Pool } from './life.js';
const { v3 } = PT;
const sin = Math.sin, cos = Math.cos, clamp = (v, a, b) => (v < a ? a : v > b ? b : v), sm = (t) => t * t * (3 - 2 * t), lerp = (a, b, t) => a + (b - a) * t;
const sstep = (a, b, x) => sm(clamp((x - a) / (b - a), 0, 1));

// ---------------------------------------------------------------- the land (shared with the chapter definition in levels.js)
export const LY = -0.75, LX0 = 76, LX1 = 98;                // the frozen lake the path crosses
const WX = 30, TX = 54, RX = 72.6, MX = 123.3, BX = 128.2, SHX = 152;   // ice gate, bird tree, lake stone, meadow stone, rose arch, shelter lantern
const base = (x) => 0.45 * sin(x * 0.043 + 0.3) + 0.22 * sin(x * 0.12 + 1) + 0.6 * sstep(136, 160, x);
export function thawGround(x) {
  const k = x < 87 ? sstep(LX0 - 6, LX0, x) : 1 - sstep(LX1, LX1 + 6, x);
  return base(x) + (LY - base(x)) * k;
}
// state the definition reads: the footstep surface and the camera
const ST = { summer: 0, carry: false, view: 0 };
export const thawSurface = () => (ST.summer > 0.5 ? 'grass' : 'snow');
export function thawCam(x) {
  if (ST.carry) return { zoom: 1.3, lift: 0.7 };
  if (x < 16) return { zoom: 1.18, lift: 1.3 };
  if (x > 47 && x < 60) return { zoom: 1.16, lift: 1.6 };
  return { zoom: 1, lift: 0 };
}

// the same mask the shaders draw (THAW_GLSL), without the ragged noise: used to decide what is open and what is not
const TP = [0.07, 0.18, 0.42], RH = 6.5;   // reach behind / in front per metre of depth, edge width; the radius of the carried lantern's summer
function thawJS(SRC, x, y, z) {
  let m = 0;
  for (const s of SRC) { if (s.R <= 0) continue; const dz = z - s.z, r = Math.hypot(x - s.x, (y - s.y) * 0.8) + (dz < 0 ? -dz * TP[0] : dz * TP[1]); m = Math.max(m, 1 - sstep(s.R * (1 - TP[2]), s.R, r)); }
  return m;
}

export async function thawBuild(W) {
  const g = W.ground, R = W.R, LEN = W.len;
  ST.summer = 0; ST.carry = false;
  await W.loadArt('thaw');
  W.common();
  // ---- art: every pair is a summer painting (…s) and its winter twin (…w), the same size and place
  const P2 = (n, h, o = {}) => { W.art(n + 's', h, { page: o.page, leaf: o.leaf, scale: o.scale }); W.art(n + 'w', h, { page: o.page, scale: o.scale }); return n; };
  // page 1: props, plants, lake things, the ice gate, foreground
  ['pr0', 'pr1', 'pr3'].forEach((n) => W.art(n, 360)); ['pr4', 'pr5', 'pr6', 'pr7'].forEach((n) => W.art(n, 200));
  const grass = [0, 1, 2].map((i) => P2('pl' + i, 0, { leaf: -0.7 })), flowers = [3, 4, 5, 6, 7].map((i) => P2('pl' + i, 0, { leaf: -0.6 })), fern = P2('pl8', 0, { leaf: -0.6 }), juniper = P2('pl9', 0, { leaf: -0.4 });
  const rocks = [10, 11, 12].map((i) => P2('pl' + i)), boulder = P2('pl13');
  const stones = [0, 1, 2, 3, 4, 5, 6].map((i) => P2('lk' + i, 0)), reeds = [8, 9].map((i) => P2('lk' + i, 0, { leaf: -0.7 })), shoreRock = [P2('lk10'), P2('lk7')], crowfoot = P2('lk11', 0, { leaf: -0.4 });
  await W.breathe();
  P2('fa0', 900); P2('fa1', 1000);
  const fgs = [0, 1, 2, 3].map((i) => P2('fg' + i, 0, { scale: 0.32, leaf: i === 1 || i === 3 ? -0.6 : 0 }));
  { const page = W.lifePage(); ['xhaS', 'xhaL'].forEach((n) => W.art(n, 240, { page })); ['xfxS', 'xfxT'].forEach((n) => W.art(n, 280, { page })); ['xspS', 'xspU', 'xspD'].forEach((n) => W.art(n, 130, { page })); ['xbf0', 'xbf1', 'xbf2', 'xbf3'].forEach((n) => W.art(n, 90, { page })); ['xleaf0', 'xleaf1', 'xpetal0', 'xpetal1'].forEach((n) => W.art(n, 72, { page })); }
  W.def('mote', 32, 32, (c, w, h) => PT.softDot(c, w, h, '#fff1c8', 1));
  W.def('snowP', 32, 32, (c, w, h) => PT.softDot(c, w, h, '#ffffff', 0.95));
  W.def('steam', 48, 48, (c, w, h) => PT.softDot(c, w, h, '#f4f8ff', 0.7));
  W.def('drip', 24, 24, (c, w, h) => PT.softDot(c, w, h, '#e8f4ff', 1));
  await W.breathe();
  // page 2: trees, the great ash, the rose arch
  const trees = [0, 1, 3].map((i) => P2('tr' + i, 1000, { page: 2, leaf: -0.6 })), twisted = P2('tr2', 700, { page: 2, leaf: -0.5 });
  await W.breathe();
  P2('ash', 1500, { page: 2, leaf: 0.8 });
  await W.breathe();
  P2('briar', 1000, { page: 2, leaf: -0.5 });
  await W.breathe();
  // page 3: the long meadow-bank strips, the mid-distance slopes, the shelter
  W.art('banks', 900, { page: 3, leaf: -0.4 }); W.art('huts', 1000, { page: 3 }); W.art('bankw', 900, { page: 3 }); W.art('hutw', 1000, { page: 3 });
  W.art('hills', 900, { page: 3 }); W.art('benchs', 340, { page: 3 }); W.art('hillw', 900, { page: 3 }); W.art('benchw', 340, { page: 3 });
  await W.breathe();

  // one painted thing, twice: winter first, then summer over it; the shader shows each only on its side of the edge
  const pp = (L, n, x, y, h, q = {}) => { const { sway = 0, ...r } = q; L.put(n + 'w', x, y, h, { ...r, mode: 12, leaf: 0 }); return L.put(n + 's', x, y, h, { ...r, contact: 0, mode: 11, sway }); };
  const pick = (a) => a[(R() * a.length) | 0];
  const ridge = (o) => W.ridge({ top: v3('#e4eefa'), bot: v3('#8aa2cc'), topS: v3('#7fae4e'), botS: v3('#3e5a2c'), gradH: 6, gtex: W.tex.ground, gtex2: W.tex.groundS, gtexS: 0.12, gdark: 0.72, grain: 0.04, ns: 0.03, mist: 0.12, mistH: 10, spark: 0.35, ...o });
  // meadow-bank strips laid end to end along a crest, each one a pair
  const banksP = (z, fn, fog, h, o = {}) => {
    const f = W.F('banks'), w = h * f.aspect, L = W.layer(z + 0.3, { fog, cap: 200, page: 3 }); const [a, b] = o.range || W.span(z);
    for (let x = a; x < b; x += w * (0.55 + R() * 0.1)) {
      if (o.skip && o.skip(x)) continue;
      const hh = h * (0.9 + R() * 0.25), e = w * 0.35, sl = (fn(x + e) - fn(x - e)) / (2 * e), rot = Math.atan(sl) * 0.92;
      pp(L, 'bank', x, fn(x) - hh * (o.sink !== undefined ? o.sink : 0.5) - Math.abs(sl) * w * 0.22, hh, { flip: R() < 0.5, bright: (o.bright || 1) * (0.9 + R() * 0.15), root: o.root || 0, rot });
    }
    return L;
  };
  const rowP = (z, fn, fog, names, gap, hr, o = {}) => {
    const L = W.layer(z, { fog, cap: 300, page: 2 }); const [a, b] = o.range || W.span(z); let x = a + R() * gap[0];
    while (x < b) { if (!(o.avoid && o.avoid.some(([p, q]) => x > p && x < q))) { const h = hr[0] + R() * (hr[1] - hr[0]); pp(L, pick(names), x, fn(x) - h * 0.03, h, { flip: R() < 0.5, root: 0.1, bright: 0.9 + R() * 0.14, sway: 0.004 }); } x += gap[0] + R() * (gap[1] - gap[0]); }
    return L;
  };

  // ================================================================ the far land
  W.backdrop({ a: W.tex.back, b: W.tex.back2, aspect: W.man.back.back[0] / W.man.back.back[1], sun: [0.93, 0.97], zoom: 1.05, vo: 0.04, sky: [0.66, 0.92, 0.006, 0.012], haze: [0.28, 0.42, 0.25, 0] });
  // the mid-distance slopes: the painted backdrop's nearer parts, as a pair (only a large summer reaches them, and faintly)
  { const HL = W.layer(-120, { fog: 0.16, cap: 20, page: 3 }), hw = 34 * W.F('hills').aspect; for (let k = -1; k < 7; k++) pp(HL, 'hill', -40 + k * hw * 0.8, -15 - (k % 3) * 2.2, 34 + (k % 2) * 4, { flip: k % 2 === 0, root: 0.1, bright: 0.95 + (k % 3) * 0.03 }); }
  W.mist(-100, -16, 4, { alpha: 0.42, scale: 0.008, speed: 0.003, glow: 0.3, tint: [1.02, 1.04, 1.1] });
  // far shore of the lake, behind the water (the water reflects it)
  const f1 = (x) => 1.2 + 1.4 * sin(x * 0.025 + 1.4) + 0.6 * sin(x * 0.07);
  ridge({ z: -48, fn: (x) => f1(x) - 0.2, fog: 0.14, gradH: 4 });
  rowP(-47.6, f1, 0.14, trees.concat(twisted), [4, 11], [6, 10], { range: [LX0 - 30, LX1 + 30] });
  banksP(-47.5, f1, 0.12, 3.6, { sink: 0.7, range: [LX0 - 40, LX1 + 40] });
  await W.breathe();

  // ================================================================ the slopes beside the path (open over the lake)
  W.toFront();
  const gap = [LX0 - 7, LX1 + 7], open = (x) => x > gap[0] && x < gap[1];
  const f2 = (x) => g(x) + 3.0 + 1.3 * sin(x * 0.034 + 4), f3 = (x) => g(x) + 1.2 + 0.4 * sin(x * 0.07 + 1);
  const shoreLate = [];   // the boulders at the lake's ends and their fog: drawn again after the lake (see below)
  // the slopes run down into the lake at its ends (two ridges cut off at the gap showed their straight ends as pale panels)
  const sink = (f) => (x) => { const w = x < 87 ? sstep(gap[0] - 4, gap[0] + 4, x) : 1 - sstep(gap[1] - 4, gap[1] + 4, x); return f(x) + (LY - 0.7 - f(x)) * w; };
  for (const [z, fn0, fog, bh, th] of [[-30, f2, 0.1, 4.2, [9, 15]], [-15, f3, 0.05, 3.2, [11, 17]]]) {
    const fn = sink(fn0);
    ridge({ z, fn: (x) => fn(x) - 0.2, fog: fog * 0.5 });
    rowP(z + 0.2, fn, fog, trees, [6, 15], th, { avoid: [[-30, z < -20 ? 4 : 22], [gap[0] - 2, gap[1] + 2], [144, 166]] });
    banksP(z + 0.3, fn, fog, bh, { sink: 0.62, root: 0.2, skip: (x) => x > gap[0] - 3 && x < gap[1] + 3 });
    const BL = W.layer(z + 0.6, { fog, cap: 12, page: 1 });
    for (const x of [gap[0] - 2, gap[0] + 1.5, gap[1] - 1.5, gap[1] + 2]) pp(BL, pick([boulder, ...shoreRock]), x, LY - 0.4, 2.4 + R() * 1.6, { flip: R() < 0.5, root: 0.12 });
    shoreLate.push(BL.s.mesh);
    for (const x of [gap[0], gap[1]]) shoreLate.push(W.mist(z + 0.7, LY - 3, LY + 4.5, { range: [x - 12, x + 12], alpha: 0.9, scale: 0.045, speed: 0.015, glow: 0, thaw: -1 }).mesh);
  }
  await W.breathe();

  // ================================================================ the ground we walk on, and the lake
  const zF = -7.4;
  W.mist(zF - 1.5, -0.6, 4, { fn: g, alpha: 0.2, scale: 0.05, speed: 0.05, glow: 0, thaw: -1 });
  W.groundRidge({ z: zF, fn: g, step: 0.25, top: v3('#f2f7fd'), bot: v3('#86a0cc'), topS: v3('#8cbf58'), botS: v3('#4a6a34'), gradH: 3.4, gtex: W.tex.ground, ptex: W.tex.path, gtex2: W.tex.groundS, ptex2: W.tex.pathS, gtexS: 0.22, gdark: 0.62, grain: 0.04, ns: 0.11, path: 0.2, spark: 0.5, slopeK: 0, crestAO: 0.12 });
  { const wt = W.makeWater({ x0: LX0 - 3.5, x1: LX1 + 3.5, y: LY, zFar: -46, zNear: 7, deep: [0.08, 0.26, 0.3], glint: 0.6, calm: 0.6, ice: 0.92, stretch: 3, off: 0.08, thaw: true }), m = wt.mat, k = '  vec3 col = mix(refl, uDeep, .16 + .34*dn);';
    // the thawed water reads as water all the way out to the melt's edge: the far part of the pool mirrored the white shore and
    // haze, so only a near band looked wet and its far edge was the reflection's straight horizon line, with a streaked white strip
    // above it (this one water's own shader, patched here: no other chapter is touched)
    // and the melt reaches out across the ice the way it does over the ground: farther behind the lantern than in front, with a
    // ragged noisy rim in depth too (a round melt seen this low flattened to a straight-edged band across the lake)
    const fn = `float thawL(vec3 w){
  float m = 0.;
  for (int i = 0; i < 2; i++) {
    vec4 L = uThaw[i]; if (L.w <= 0.) continue;
    vec2 d = w.xz - L.xz;
    float n = thN(w.xz * vec2(.5, .3) + vec2(uThawP.w * .05, uThawP.w * .03)) * .62 + thN(w.xz * vec2(1.6, .9) + vec2(-uThawP.w * .04, 3.1)) * .38;
    float R = L.w * .92 * (.7 + .6 * n);
    m = max(m, smoothstep(R, R * (1. - uThawP.z), length(vec2(d.x, d.y * (d.y < 0. ? .3 : 1.1)))));
  }
  return m;
}
`, v = 'varying vec3 vW;\nvoid main(){';
    if (m.fragmentShader.includes(k) && m.fragmentShader.includes(v) && m.fragmentShader.includes('float thW = thawW(vW)')) { m.fragmentShader = m.fragmentShader.replace(v, fn + v).replace('float thW = thawW(vW)', 'float thW = thawL(vW)').replace(k, k + '\n  col = mix(col, uDeep * 1.2 + vec3(.04, .07, .09), thW * .62 * (1. - dn * .7) * (.7 + .6 * vnoise(vec2(vW.x * .45 + 2., vW.z * 1.3))));'); m.needsUpdate = true; } }
  W.mist(-44, LY - 0.4, LY + 4, { range: [LX0 - 16, LX1 + 16], alpha: 0.32, scale: 0.035, speed: 0.01, glow: 0, thaw: -1 });   // ice fog along the far shore
  // the shore boulders stand ON the ice: the lake (and its far fog) reaches far behind them, and drawn over them it cut them
  // off with the lake's far edge as a ghostly band. They (and their fogs) now draw after the lake, in their old order
  for (const m of shoreLate) m.renderOrder = W.order++;
  const floorY = (x, z) => g(x) + (z < zF ? 1.0 * clamp((zF - z) / 8.6, 0, 1) : 0);
  // stone and plant pairs strewn over the snowfield behind the path
  const strewP = (L, n, x0, x1, z0, z1, choose, yFn, o = {}) => {
    const arr = [];
    for (let i = 0; i < n; i++) { const x = x0 + R() * (x1 - x0), z = z0 + R() * (z1 - z0), p = choose(x, z); if (p) arr.push([x, z, p]); }
    arr.sort((a, b) => a[1] - b[1]);
    // every cast shadow first, then the things: a near rock's shadow laid after a farther rock darkened that rock with a blue smudge
    if (o.shadow) for (const [x, z, p] of arr) L.s.add(W.F('shadow'), x - p.h * 0.4, yFn(x, z) + 0.01, z - 0.002, p.h * 0.17, { w: p.h * 1.7, ay: 0.5, mode: 3, alpha: o.shadow });
    for (const [x, z, p] of arr) { const y = yFn(x, z); pp(L, p.n, x, y - p.h * (p.sink || 0.06), p.h, { dz: z - L.z, flip: R() < 0.5, sway: p.sway || 0, bright: 0.88 + R() * 0.2, root: p.root !== undefined ? p.root : 0.16 }); }
  };
  const onLakeBack = (x, z) => z < zF && x > LX0 - 4 && x < LX1 + 4;
  const busy = (x) => Math.abs(x - WX) < 3.5 || (x > LX0 - 1 && x < LX1 + 1) || Math.abs(x - BX) < 3.6 || (x > SHX - 4 && x < SHX + 6);
  { const UG = W.layer(-6, { cap: 760 });
    strewP(UG, 240, -24, LEN + 24, -15, -1.4, (x, z) => { if (onLakeBack(x, z)) return null; const k = R(); return k < 0.22 ? { n: pick(rocks), h: 0.5 + R() * 0.7 } : k < 0.34 ? { n: boulder, h: 0.8 + R() * 0.8 } : k < 0.5 ? { n: juniper, h: 0.6 + R() * 0.5, sway: 0.01 } : k < 0.64 ? { n: fern, h: 0.5 + R() * 0.4, sway: 0.03 } : k < 0.82 ? { n: pick(flowers), h: 0.35 + R() * 0.3, sway: 0.05 } : { n: pick(grass), h: 0.45 + R() * 0.3, sway: 0.07 }; }, floorY, { shadow: 0.18 }); }
  // tall trees standing back from the path
  const crowns = [];   // the tall trees' x and height: thaw drips fall only from their branches
  { const T6 = W.layer(-6.6, { cap: 80, page: 2 });
    for (let x = -18 + R() * 6; x < LEN + 20; x += 11 + R() * 12) { if ((x > LX0 - 4 && x < LX1 + 4) || Math.abs(x - TX) < 7 || Math.abs(x - SHX - 2) < 6 || Math.abs(x - BX) < 5) continue; const h = 9 + R() * 4.5; crowns.push([x, h]); T6.put('shadow', x - 0.3, g(x) + 0.02, -6.62, 0.5, { w: h * 0.4, ay: 0.5, mode: 3, alpha: 0.3 }); pp(T6, pick(trees), x, g(x) - 0.25, h, { flip: R() < 0.5, root: 0.08, sway: 0.004 }); } }
  await W.breathe();

  // ================================================================ beat 1: the ice gate. A frozen fall bars the path; in the light it is a curtain to walk behind
  const wy = g(WX);
  { const GB = W.layer(-1.9, { cap: 24 });
    pp(GB, 'fa0', WX - 0.4, wy - 0.4, 5.2, { root: 0.06, contact: 1, gy: wy + 0.02 });
    pp(GB, 'fa0', WX + 3.6, wy - 0.5, 4.4, { flip: true, root: 0.06, bright: 0.9 });
    pp(GB, boulder, WX - 3.0, g(WX - 3.0) - 0.15, 2.3, { dz: 0.3, root: 0.1, contact: 1, flip: true }); pp(GB, boulder, WX - 3.9, g(WX - 3.9) - 0.1, 1.3, { dz: 0.6, root: 0.1, contact: 1 }); }   // fallen rock against the cliff's broken left end
  // ================================================================ beat 2: the great ash, its crown full of birds glazed in ice
  const ty = g(TX), AH = 8.6, AW = AH * W.F('ashs').aspect;
  { const AT = W.layer(-3.2, { cap: 4, page: 2 }); AT.put('shadow', TX - 0.4, ty + 0.02, -3.21, 0.8, { w: 7, ay: 0.5, mode: 3, alpha: 0.42 }); pp(AT, 'ash', TX, ty - 0.3, AH, { root: 0.04, sway: 0.002 }); }
  const perch = [[0.24, 0.62], [0.37, 0.79], [0.56, 0.87], [0.71, 0.71], [0.84, 0.56], [0.49, 0.66], [0.31, 0.5]];
  const GBL = W.layer(-3.15, { cap: 10, dynamic: true }), LBL = W.layer(-3.14, { cap: 10, dynamic: true, page: 9 });
  const birds = perch.map(([u, v], k) => { const x = TX + (u - 0.5) * AW, y = ty - 0.3 + v * AH; const gl = 'pr' + (4 + (k % 4)); return { x, y, x0: x, y0: y, vx: 0, vy: 0, ph: R() * 6, gi: GBL.put(gl, x, y - 0.03, 0.5, { ax: 0.5, ay: 0.05, flip: k % 2 === 1, mode: 12 }), li: LBL.put('xspS', x, y, 0.42, { ax: 0.5, ay: 0.08, flip: k % 2 === 1, mode: 11 }) }; });
  let woke = 0;
  await W.breathe();

  // ================================================================ beat 3: the lake. Stepping stones that only summer shows
  const stoneXs = []; for (let x = LX0 + 1.4; x < LX1 - 0.8; x += 2.35 + R() * 0.3) stoneXs.push(x);
  { const SL = W.layer(0.15, { cap: 70 });
    stoneXs.forEach((x, k) => { const n = stones[k % stones.length], h = 0.34 + R() * 0.06; SL.put(n + 'w', x, LY - 0.06, h, { mode: 12, alpha: 0.55, flip: k % 2 === 1, bright: 0.95 }); SL.put(n + 's', x, LY - h * 0.45, h, { mode: 11, flip: k % 2 === 1 }); SL.put(n + 's', x, LY + 0.01, -h * 0.5, { mode: 11, alpha: 0.3, bright: 0.7, flip: k % 2 === 1 }); });
    // reeds and crowfoot at the shores, rocks where the land meets the ice
    for (const x of [LX0 - 1.2, LX0 + 0.4, LX1 - 0.3, LX1 + 1.1]) pp(SL, pick(reeds), x, LY - 0.08, 1.0 + R() * 0.3, { dz: -1.1, flip: R() < 0.5, sway: 0.05, root: 0.1 });
    pp(SL, crowfoot, LX0 + 4, LY - 0.03, 0.45, { dz: -0.7 }); pp(SL, crowfoot, LX1 - 5, LY - 0.03, 0.4, { dz: -1.4, flip: true });
    pp(SL, shoreRock[0], LX0 - 2.6, g(LX0 - 2.6) - 0.1, 0.9, { dz: -1.4, root: 0.1, contact: 0.9 }); pp(SL, shoreRock[1], LX1 + 2.8, g(LX1 + 2.8) - 0.1, 0.8, { dz: -1.2, root: 0.1, contact: 0.9, flip: true }); }
  // ================================================================ beat 4: a frozen meadow, and a briar of wild roses glazed shut across the way
  // ---- the stones where the lantern can be set down, the shelter
  const ry = g(RX), my = g(MX);
  { const HT = W.layer(-2.7, { cap: 8, page: 3 }), hx = SHX + 3.2, hy = g(hx);
    // the summer hut and bench are painted standing higher in their frames than their winter twins (whose snow reaches the frame's foot):
    // each summer copy is set down by that much, so neither floats when the summer reaches it
    const ppDown = (n, x, y, h, q, dn) => { HT.put(n + 'w', x, y, h, { ...q, mode: 12, leaf: 0 }); HT.put(n + 's', x, y - h * dn, h, { ...q, contact: 0, mode: 11 }); };
    ppDown('hut', hx, hy - 0.25, 3.9, { root: 0.05, contact: 1.1, gy: hy + 0.03 }, 0.085);
    // the bench stands against the hut's wall under its window: beside the fire seat (where the pair sit on the ground) it looked like a seat the camper had missed
    ppDown('bench', hx + 1.5, g(hx + 1.5) - 0.08, 0.62, { dz: 1.0, root: 0.06, contact: 1, gy: g(hx + 1.5) + 0.02 }, 0.24); }
  // grass, flowers and stones along the far edge of the path: so the edge of summer is read right at the walker's feet
  const tuftsP = (z0, z1, n, hr, o = {}) => { const L = W.layer((z0 + z1) / 2, { cap: n * 2 + 8 }); strewP(L, n, -20, LEN + 20, z0, z1, (x) => (o.avoid && o.avoid(x) ? null : R() < 0.6 ? { n: pick(grass), h: hr[0] + R() * (hr[1] - hr[0]), sway: 0.07, root: 0.35 } : R() < 0.75 ? { n: pick(flowers), h: hr[0] * 0.8 + R() * (hr[1] - hr[0]) * 0.7, sway: 0.06, root: 0.3 } : { n: pick(rocks), h: 0.25 + R() * 0.25, root: 0.2 }), (x) => g(x) - 0.03); return L; };
  tuftsP(-7, -0.9, 260, [0.35, 0.7], { avoid: (x) => (x > LX0 - 1 && x < LX1 + 1) || (x > SHX + 0.6 && x < SHX + 6) });
  { const RK = W.layer(-0.4, { cap: 12 });
    RK.put('pr3', RX, ry - 0.06, 0.24, { contact: 1.1, gy: ry + 0.02, root: 0.1 }); RK.put('pr3', MX, my - 0.06, 0.22, { contact: 1.1, gy: my + 0.02, root: 0.1, flip: true });
    pp(RK, boulder, SHX + 0.66, g(SHX + 0.66) - 0.08, 0.62, { contact: 1.1, gy: g(SHX + 0.66) + 0.02, root: 0.1, dz: -0.32 }); }   // a rock by the shelter door for the lantern to stand on tonight
  tuftsP(-0.62, -0.32, 160, [0.3, 0.55], { avoid: (x) => (x > LX0 - 1 && x < LX1 + 1) || Math.abs(x - WX) < 2 });
  // the placed lantern (painted), its halo and its light
  const PL = W.layer(-0.32, { cap: 4, dynamic: true });
  const plGlow = PL.put('glowA', 0, -99, 2.6, { ax: 0.5, ay: 0.5, mode: 1, alpha: 0 }), plLan = PL.put('pr0', 0, -99, 0.42, { ax: 0.5, ay: 0, alpha: 0 }), plCore = PL.put('glow', 0, -99, 0.7, { ax: 0.5, ay: 0.5, mode: 1, alpha: 0 });
  const pLight = W.light(-999, 0, -0.3, [1, 0.72, 0.38], 0, 4.6, 0.12);
  // life: a snow hare, a white fox further on
  const snowPuff = (x, y) => W.puff(x, y + 0.04, { n: 3, size: 0.12, grow: 1.5, up: 0.9, spread: 0.8, life: 0.55, alpha: 0.7, grav: -3, z: -0.5 });
  hopper(W, { x: 41, z: -0.78, h: 0.5, sit: ['xhaS', 'hareSit'], leap: ['xhaL', 0.34], face: 1, notice: 9, flee: 5, speed: 6, hopL: 1.15, hopH: 0.34, runs: [7, 11], bark: true, k: 1.4, fade: 3, land: snowPuff, bright: 0.98, shA: 0.8 });
  hopper(W, { x: 140, z: -0.78, h: 0.62, sit: ['xfxS', 'foxSit'], alert: ['xfxT', 'foxStand', 0.52], leap: ['xfxT', 0.52, 'foxStand'], trot: true, face: -1, notice: 11, flee: 5.6, speed: 3.5, hopL: 1.4, hopH: 0, runs: [8, 9], k: 1.2, tailK: 0.25, fade: 3, land: snowPuff, shW: 0.85, shA: 0.8, bright: 0.98 });
  // footprints in the snow
  const FP = W.layer(-0.1, { cap: 90, dynamic: true });
  for (let i = 0; i < 90; i++) FP.put('shadow', 0, -99, 0.085, { w: 0.27, ay: 0.5, mode: 3, alpha: 0 });
  let fk = 0;

  // ================================================================ the camper and Moss
  W.actors();
  W.puffs(['steam', 'snowP'], 90);
  // the lantern in Moss's mouth
  const DL = W.layer(0.7, { cap: 3, dynamic: true });
  const dGlow = DL.put('glowA', 0, -99, 2.4, { ax: 0.5, ay: 0.5, mode: 1, alpha: 0 }), dLan = DL.put('pr1', 0, -99, 0.4, { ax: 0.62, ay: 0.97, alpha: 0 });
  // ---- in front of the walker: the ice gate's front, its fall, the rose arch
  // its pillars thin over Moss as over the camper, through a rounder hole of their own: the shared one sits low on his body and
  // his head and back were hidden behind the left pillar while the camper a step behind showed through it
  const occD = new THREE.Vector4(-9, -9, 0.01, 0.01);
  { const GF = W.layer(0.9, { cap: 4 }); pp(GF, 'fa1', WX, wy - 0.35, 5.6, { root: 0.04 }); GF.s.mesh.material.uniforms.uOccB = { value: occD }; }
  const fall = W.cascade('fa1s', WX, wy - 0.35, 0.91, 5.6, { yr: [0.03, 0.83], cx: [0.44, 0.44], hw: [0.16, 0.15], speed: 0.8, len: 0.06, thaw: 1 });
  // walking behind the thawed fall: the painted rock in front already thins round the walker (as all foreground does); the running water
  // now does too, so the camper never vanishes behind it (this one cascade's own shader, patched here: no other chapter is touched)
  { const m = fall.mat, fs = m.fragmentShader, end = 'gl_FragColor = vec4(c * a, a);';
    if (fs.includes(end)) { m.uniforms.uOccA = U.uOccA; m.uniforms.uOccB = { value: occD }; m.uniforms.uRes = U.uRes;
      m.fragmentShader = 'uniform vec4 uOccA, uOccB; uniform vec2 uRes;\n' + fs.replace(end, '{ vec2 sp = gl_FragCoord.xy / uRes; float oa = 1. - smoothstep(.7, 1.15, length((sp - uOccA.xy) / uOccA.zw)), ob = 1. - smoothstep(.7, 1.15, length((sp - uOccB.xy) / uOccB.zw)); a *= 1. - .8 * max(oa, ob); }\n  ' + end);
      m.needsUpdate = true; }
    // the cascade's quad stops at the painted lip: above it (vfx clamps t to 1) the water column showed as a grey box against the sky
    const pa = fall.geo.attributes.position, uv = fall.geo.attributes.uv, y0 = pa.getY(0), y1 = pa.getY(2), k = 0.875;
    pa.setY(2, y0 + (y1 - y0) * k); pa.setY(3, y0 + (y1 - y0) * k); uv.setY(2, k); uv.setY(3, k); pa.needsUpdate = uv.needsUpdate = true; }
  W.spray(WX - 0.1, wy - 0.3, 1.0, 2.4, 1.6, { alpha: 0.5, thaw: 1 });
  // the roses are frozen too deep for a light that passes by: they only bloom open (a slow crossfade) in the summer of a lantern left to settle in the meadow
  const BR = W.layer(0.62, { cap: 4, page: 2 }), brS = BR.put('briars', BX, g(BX) - 0.2, 3.5, { root: 0.06, sway: 0.004, alpha: 0 }), brW = BR.put('briarw', BX, g(BX) - 0.2, 3.5, { root: 0.06 });
  let bloom = 0, bloomed = false;
  tuftsP(0.9, 5.8, 200, [0.35, 0.7], { avoid: (x) => (x > LX0 - 1 && x < LX1 + 1) || Math.abs(x - WX) < 3 || Math.abs(x - BX) < 3 });
  // near bank and soft foreground
  const gB = (x) => g(x) - 0.03;
  W.ridge({ z: 6, fn: gB, step: 0.25, top: v3('#b4c8e6'), bot: v3('#3c5078'), topS: v3('#5d8a3a'), botS: v3('#22341c'), gradH: 1.5, gtex: W.tex.ground, gtex2: W.tex.groundS, gtexS: 0.3, gdark: 0.42, grain: 0.04, ns: 0.2, spark: 0.4 });
  // seated at the shelter the camera pushes in low and sees the floor right up to the near bank, where it is only a smooth dark
  // band: a dense fringe of grass and flowers stands along the bank's crest there, on the winter / summer pairs like the rest
  { const L = W.layer(5.9, { cap: 180 }), arr = [], R2 = PT.rng(4242);   // own dice: the rest of the layout stays as it was
    for (let x = SHX - 16; x < SHX + 12; x += 0.22 + R2() * 0.3) { const k = R2(); arr.push([x, 5.55 + R2() * 0.4, k < 0.62 ? { n: grass[(R2() * grass.length) | 0], h: 0.55 + R2() * 0.4, sway: 0.07 } : k < 0.9 ? { n: flowers[(R2() * flowers.length) | 0], h: 0.45 + R2() * 0.35, sway: 0.06 } : { n: fern, h: 0.55 + R2() * 0.3, sway: 0.04 }]); }
    arr.sort((a, b) => a[1] - b[1]);
    for (const [x, z, p] of arr) pp(L, p.n, x, gB(x) - p.h * 0.42, p.h * 1.3, { dz: z - 5.9, flip: R2() < 0.5, sway: p.sway, bright: 0.72 + R2() * 0.18, root: 0.3 }); }
  banksP(6.05, gB, 0, 5.2, { bright: 0.62, sink: 0.8, range: [-12, LEN + 12] });
  const FG = W.layer(10, { cap: 120 });
  { let x = -6 + R() * 6;
    while (x < LEN + 6) { if (!(x > SHX - 5 && x < SHX + 4)) { const k = R(); if (k < 0.75) { const n = pick([fgs[0], fgs[2], fgs[3]]), h = 1.3 + R() * 1.1; pp(FG, n, x, g(x) - 1.3, h, { flip: R() < 0.5, sway: n === fgs[3] ? 0.04 : 0, bright: 0.8 }); } else { R(); R(); }   // (no hanging larch sprig: with no tree above it, it hung in the open sky as a black cut-out)
      } x += 9 + R() * 14; } }
  // ---- air: glittering diamond dust in the cold; in the summer, pollen, seeds and butterflies
  W.particles({ n: 260, kind: 0, box: [46, 12, 16], y0: -0.5, z0: -10, vel: [-0.18, -0.12], wob: [0.4, 0.2, 0.5], size: [0.03, 0.07], col: [1, 1, 1], alpha: 0.9, tw: 2.4, twAmt: 1, thaw: -1 });
  W.particles({ n: 60, kind: 1, box: [36, 9, 6], y0: -0.5, z0: 3, vel: [-0.12, -0.1], wob: [0.3, 0.1, 0.6], size: [0.05, 0.1], col: [1, 1, 1], alpha: 0.6, thaw: -1 });
  W.particles({ n: 140, kind: 0, box: [40, 7, 12], y0: -0.3, z0: -6, vel: [0.12, 0.05], wob: [0.5, 0.3, 0.6], size: [0.03, 0.06], col: [1, 0.86, 0.5], alpha: 0.75, tw: 1.4, twAmt: 0.6, thaw: 1 });
  W.particles({ n: 24, kind: 7, bits: ['xbf0', 'xbf1', 'xbf2', 'xbf3'], box: [40, 3, 8], y0: 0.3, z0: -3, vel: [0.25, 0.02], wob: [1.4, 0.6, 0.7], size: [0.16, 0.24], alpha: 1, thaw: 1 });
  W.particles({ n: 30, kind: 6, bits: ['xpetal0', 'xpetal1', 'xleaf0', 'xleaf1'], box: [40, 7, 10], y0: -0.5, z0: -4, vel: [0.35, -0.25], wob: [0.6, 0.3, 0.8], size: [0.08, 0.14], alpha: 1, thaw: 1 });
  const DR = new Pool(W, 0.4, 40, 'drip', 0);
  await W.breathe();

  // ================================================================ the lantern: where it is, how far its summer reaches
  // L: the lantern itself (source 0 of U.uThaw); G: a summer it has just left, shrinking away (source 1)
  const L = { mode: 'hand', x: 0, y: 0, z: 0.25, R: RH, Rt: RH, spot: null, boost: 0, set: 0 }, G = { x: 0, y: -999, z: 0, R: 0, R0: 0 };
  const SRC = [L, G];
  const SPOTS = { lake: { x: RX, R: 3.0, y: () => ry + 0.18 }, meadow: { x: MX, R: 11.5, y: () => my + 0.16 }, shelter: { x: SHX + 0.62, R: 8.6, y: () => g(SHX + 0.62) + 0.6, z: -0.7 } };   // on the rock a little past where Moss curls up, so he never hides it
  const say = (t, d = 8) => { const el = document.getElementById('story'); el.textContent = t; el.style.opacity = 1; S0.storyT = d; S0.storyX = S0.px; audio.chime(); };
  let S0 = null;
  const leave = () => { G.x = L.x; G.y = L.y; G.z = L.z; G.R = G.R0 = L.R; G.slow = L.mode === 'placed' && L.spot === 'meadow'; };   // the summer it leaves lingers a moment, then shrinks away
  const place = (S, kind) => { const sp = SPOTS[kind]; leave(); L.mode = 'placed'; L.spot = kind; L.x = sp.x; L.y = sp.y(); L.z = sp.z || -0.3; L.R = 1.4; L.Rt = sp.R; S.lantern = false; if (W.camper.sp && W.camper.sp.lantern) W.camper.sp.lantern.x = 0;
    PL.s.move(plLan, L.x, L.y - 0.14, L.z); PL.s.look(plLan, 1); PL.s.move(plGlow, L.x, L.y + 0.08); PL.s.move(plCore, L.x, L.y + 0.08);
    for (let k = 0; k < 10; k++) W.puff(L.x + (R() - 0.5) * 1.4, g(L.x) + 0.05, { n: 1, name: 'steam', size: 0.3, grow: 2, up: 0.5, spread: 0.8, life: 1.6, alpha: 0.3, grav: 0.2, z: -0.2 }); };
  const takeUp = (S) => { leave(); L.mode = 'hand'; L.spot = null; L.R = Math.min(L.R, RH); L.Rt = RH; S.lantern = true; if (W.camper.sp && W.camper.sp.lantern) W.camper.sp.lantern.x = 1; PL.s.look(plLan, 0); };
  // walk back to a stone, kneel, set it down
  let goTo = null;
  const setDown = (kind) => (S) => { goTo = { x: SPOTS[kind].x + 0.55, kind, t: 0 }; };
  // setting it down: offered over the stone, or over the walker where the way is barred (they are walked back to the stone);
  // never in between, never once the beat is done or the walker is past it
  const atStone = (sx, barX) => () => (S0 && S0.px > barX - 1.4 ? S0.px : sx + 0.5);
  const nearStone = (S, sx, barX) => Math.abs(S.px - sx - 0.5) < 1.5 || (S.px > barX - 1.4 && S.px <= barX + 0.05);
  W.interact({ x: atStone(RX, LX0 - 0.3), r: 1.5, hint: 'set the lantern down', once: false, again: 1, when: (S) => L.mode === 'hand' && !goTo && !lakeDone && !S.ending && nearStone(S, RX, LX0 - 0.3), onAct: setDown('lake') });
  W.interact({ x: atStone(MX, BX - 3.5), r: 1.5, hint: 'set the lantern down', once: false, again: 1, when: (S) => L.mode === 'hand' && !goTo && !meadowDone && !S.ending && nearStone(S, MX, BX - 3.5), onAct: setDown('meadow') });
  W.interact({ x: () => L.x, r: 1.3, hint: 'take the lantern', once: false, again: 1.5, when: (S) => L.mode === 'placed' && L.spot !== 'shelter' && !S.ending && D.mode === 'guard', onAct: (S) => { touch(S, L.x, { busy: 1.0, reach: 0.8, kneel: 0.9 }); setTimeout0(0.45, () => takeUp(S)); } });
  // ---- calling Moss from the far side: he fetches it in his mouth
  let lakeDone = false, meadowDone = false;
  W.interact({ x: () => S0 ? S0.px : 0, r: 1, hint: 'call Moss', once: false, again: 3, when: (S) => L.mode === 'placed' && D.mode === 'guard' && ((L.spot === 'lake' && S.px > LX1 + 0.3) || (L.spot === 'meadow' && S.px > BX + 2.6)), onAct: (S) => { D.mode = 'fetch'; D.t = 0; S.dogBark = true; notice(S, L.x, 2.5, 0); S.lookT = 1.6; } });
  W.interact({ x: () => (S0 ? S0.dog.x : 0), r: 1.6, hint: 'take the lantern', when: (S) => D.mode === 'give', once: false, again: 1, onAct: (S) => takeFromMoss(S) });
  // ---- lifting it high at the great ash
  W.interact({ x: TX - 0.3, r: 2.4, hint: 'lift the lantern', when: (S) => L.mode === 'hand' && !woke && !S.ending, onAct: (S) => { touch(S, TX, { busy: 2.0, reach: 2.0, alert: 0 }); L.boost = 4.2; S.lookT = 3; S.lookX = TX; } });

  // ================================================================ Moss: guards the lantern where it is set down, fetches it when called
  const D = { mode: null, t: 0, i: 0, hx: 0, side: 1 }, LK = { on: false, from: 0, to: 0, t: 0, y0: 0 };
  const takeFromMoss = (S) => { touch(S, S.dog.x, { busy: 1.0, reach: 0.9, kneel: 0.9 }); D.mode = 'took'; D.t = 0; setTimeout0(0.45, () => { L.mode = 'hand'; L.Rt = RH; S.lantern = true; DL.s.look(dLan, 0); DL.s.look(dGlow, 0); S.dogJump = true; if (L.spot === 'lake' && !lakeDone) { lakeDone = true; setTimeout0(1.2, () => say('Moss brought it across the way he brings everything: proud, and a little wet.')); } if (L.spot === 'meadow') meadowDone = true; L.spot = null; }); };
  const timers = [];
  function setTimeout0(t, f) { timers.push({ t, f }); }
  const mv = (d, tx, dt, sp, yFn) => { const dx = tx - d.x, ad = Math.abs(dx); let v = ad > 0.04 ? Math.min(sp, Math.sqrt(2 * 3 * ad) + 0.2) : 0; d.speed=(window.__nexoraSpeedMul?__nexoraSpeedMul(lerp(d.speed, v, 1 - Math.exp(-dt * 8))):(lerp(d.speed, v, 1 - Math.exp(-dt * 8)))); if (ad > 0.03) { d.facing = Math.sign(dx); d.x += Math.sign(dx) * Math.min(ad, d.speed * dt); } d.animSpeed=(window.__nexoraSpeedMul?__nexoraSpeedMul(d.speed):(d.speed)); d.y = (yFn || g)(d.x); return ad < 0.06; };
  W.dogCtl = (S, d, dt) => {
    S0 = S;
    if (D.mode === 'took') { D.t += dt; if (D.t > 0.8) { D.mode = null; d.sit = false; return false; } d.speed=(window.__nexoraSpeedMul?__nexoraSpeedMul(0):(0)); d.animSpeed=(window.__nexoraSpeedMul?__nexoraSpeedMul(0):(0)); d.sit = true; d.wag = 1; return true; }
    if (L.mode === 'placed' && L.spot !== 'shelter' && D.mode === null) D.mode = 'guard';
    if (D.mode === 'guard' && L.mode !== 'placed') D.mode = null;
    if (!D.mode && S.px > LX0 - 0.2 && S.px < LX1 + 0.2) {
      // the walker out on the lake with Moss loose (no beat puts them there, but a jump in can): he keeps to the stones, never the open water
      const want = S.px + (S.facing || 1) * 1.3; let best = null;   // a stone of his own, never the walker's
      for (const x of stoneXs) if (Math.abs(x - S.px) > 0.7 && (best === null || Math.abs(x - want) < Math.abs(best - want))) best = x;
      if (!LK.on) { LK.on = true; LK.from = d.x; LK.to = best; LK.t = 0; LK.y0 = d.y; }
      if (LK.t > 0.66 && best !== LK.to) { LK.from = LK.to; LK.to = best; LK.t = 0; LK.y0 = LY + 0.1; }
      LK.t += dt; const u = clamp(LK.t / 0.5, 0, 1), far = Math.abs(LK.to - LK.from) > 0.3;
      d.x = lerp(LK.from, LK.to, sm(u)); d.y = lerp(LK.y0, LY + 0.1, u) + (far ? 0.42 * sin(Math.PI * u) : 0); d.z = lerp(d.z, 0.2, 1 - Math.exp(-dt * 6));
      if (u < 1 && far) { d.facing = Math.sign(LK.to - LK.from); d.speed=(window.__nexoraSpeedMul?__nexoraSpeedMul(d.animSpeed = 2.6):(d.animSpeed = 2.6)); d.sit = false; } else { d.speed=(window.__nexoraSpeedMul?__nexoraSpeedMul(d.animSpeed = 0):(d.animSpeed = 0)); d.facing = Math.sign(S.px - d.x) || 1; d.sit = LK.t > 1.6; }
      return true;
    }
    LK.on = false;
    // the rose arch still frozen: Moss waits at its edge, nose to the roses, instead of trotting into the painted bush
    // (in it, the scenery fade over the characters left his head half-ghosted in the briars)
    if (!D.mode && bloom < 0.6 && d.x > BX - 3.25 && d.x < BX + 1 && S.px < BX - 2 && S.px > BX - 6.5 && !(S.pet > 0) && !S.ending) {
      d.sniff = false; d.lie = false; d.alert = false; d.pant = false; d.lookBack = false;
      const at = mv(d, BX - 3.05, dt, 3); d.z = lerp(d.z, 0.35, 1 - Math.exp(-dt * 3));
      if (at) { d.speed=(window.__nexoraSpeedMul?__nexoraSpeedMul(d.animSpeed = 0):(d.animSpeed = 0)); d.facing = 1; d.sniff = Math.abs(S.px - d.x) < 2.5; d.wag = 0.4; d.sit = false; }
      return true;
    }
    if (!D.mode) return false;
    d.sniff = false; d.lie = false; d.alert = false; d.pant = false; d.lookBack = false;
    if (D.mode === 'guard') {        // sit beside the lantern, on the walker's side, and watch them go
      const side = (S.px >= L.x ? 1 : -1) * (Math.abs(S.px - L.x) < 1.8 ? -1 : 1), tx = L.x + side * 0.75, at = mv(d, tx, dt, 4.2);   // (while the camper kneels right there, the far side: on his side Moss sat inside his silhouette)
      d.z = lerp(d.z, 0.3, 1 - Math.exp(-dt * 3));
      if (at && d.speed < 0.2) { d.facing = Math.sign(S.px - d.x) || 1; d.sit = true; d.wag = Math.abs(S.px - d.x) < 3 ? 0.7 : 0.3; d.alert = Math.abs(S.px - d.x) > 5; } else d.sit = false;
      return true;
    }
    if (D.mode === 'fetch') {        // up, nose down to the bail, and it is his
      d.sit = false; const tx = L.x - 0.45 * (S.px > L.x ? -1 : 1);
      if (mv(d, tx, dt, 3.5)) { D.t += dt; d.sniff = D.t < 0.55; d.facing = Math.sign(L.x - d.x) || 1; if (D.t > 0.6) { leave(); L.mode = 'dog'; L.R = L.Rt = 3.6; PL.s.look(plLan, 0); D.mode = 'carry'; D.t = 0; D.i = -1; S.dogBark = false; ST.carry = L.spot === 'lake'; } }
      return true;
    }
    if (D.mode === 'carry') {
      d.z = lerp(d.z, L.spot === 'lake' ? 0.2 : 0.5, 1 - Math.exp(-dt * 3)); d.pant = true; d.wag = 0.8;
      const target = S.px - 1.0;
      if (L.spot === 'lake' && D.i < stoneXs.length) {
        // to the shore, then stone to stone: a short arc for each, with a breath on every stone
        if (D.i === -1) { if (mv(d, LX0 - 0.4, dt, 3.6)) { D.i = 0; D.t = 0; D.hx = d.x; } return true; }
        const to = D.i < stoneXs.length ? stoneXs[D.i] : LX1 + 0.6, T = 0.5, u = clamp(D.t / T, 0, 1); D.t += dt;
        const y0 = D.i === 0 ? g(D.hx) : LY + 0.1, y1 = LY + 0.1;
        d.x = lerp(D.hx, to, sm(u)); d.y = lerp(y0, y1, u) + 0.42 * Math.sin(Math.PI * u); d.facing = 1; d.speed=(window.__nexoraSpeedMul?__nexoraSpeedMul(d.animSpeed = u < 1 ? 2.6 : 0):(d.animSpeed = u < 1 ? 2.6 : 0));
        if (D.t > T + 0.16) { D.hx = to; D.i++; D.t = 0; S.dogJump = true; W.puff(to, LY + 0.05, { n: 4, name: 'steam', size: 0.12, grow: 1.4, up: 0.6, spread: 0.5, life: 0.7, alpha: 0.4, grav: -1, z: 0.3 }); }
        if (D.i === stoneXs.length) { D.hx = d.x; D.i = stoneXs.length + 1; D.t = 0; }
        return true;
      }
      if (D.i === stoneXs.length + 1) { const u = clamp(D.t / 0.5, 0, 1); D.t += dt; d.x = lerp(D.hx, LX1 + 0.9, sm(u)); d.y = lerp(LY + 0.1, g(LX1 + 0.9), u) + 0.4 * Math.sin(Math.PI * u); d.speed=(window.__nexoraSpeedMul?__nexoraSpeedMul(d.animSpeed = 2.4):(d.animSpeed = 2.4)); if (u >= 1) D.i++; return true; }
      if (mv(d, target, dt, 4.6)) { D.mode = 'give'; D.t = 0; ST.carry = false; }
      return true;
    }
    if (D.mode === 'give') {         // sits in front of the walker, lantern held up, tail going
      D.t += dt; mv(d, S.px - 0.95 * (S.facing || 1), dt, 2); d.facing = Math.sign(S.px - d.x) || 1; d.sit = d.speed < 0.2; d.wag = 1; d.z = lerp(d.z, 0.45, 1 - Math.exp(-dt * 3));
      if (D.t > 3.5 && !(S.busy > 0)) takeFromMoss(S);
      return true;
    }
    return false;
  };
  // ---- obstacles: the frozen gate, the lake while the lantern is in hand, the rose arch until it blooms
  const zones = [
    { a: WX - 1.8, b: WX + 1.8, shut: () => thawJS(SRC, WX, wy + 1.6, 0.9) < 0.5 },
    { a: LX0 - 0.3, b: LX1 + 0.3, shut: () => L.mode === 'hand', first: true },
    { a: BX - 3.5, b: BX + 2.4, shut: () => bloom < 0.6 },
    { a: LX1 + 6, b: LX1 + 6.01, shut: () => L.mode === 'placed' && L.spot === 'lake', leave: true },
    { a: BX + 8, b: BX + 8.01, shut: () => L.mode === 'placed' && L.spot === 'meadow', leave: true },
  ];
  let leftTold = 0;
  let lakeTold = false, briarTold = false;
  W.bar = (S, nx) => {
    for (const z of zones) {
      if (!z.shut()) continue;
      if (S.px <= z.a + 1e-3 && nx > z.a) { nx = z.a; if (z === zones[1] && !lakeTold) { lakeTold = true; say('The ice would only hold me while it stayed winter.'); } if (z === zones[2] && !briarTold) { briarTold = true; say('The roses had frozen shut. The little light I carried was not enough to open them.', 8); } if (z.leave && S.t - leftTold > 12) { leftTold = S.t; say('Not without Grandpa’s lantern. Moss knew it too.', 6); } }
      else if (S.px >= z.b - 1e-3 && nx < z.b) nx = z.b;
    }
    return nx;
  };

  // ================================================================ every frame
  let lanTex = null, wrapped = null;
  const carryIn = () => (L.mode === 'dog' ? (lanTex || (lanTex = (() => { const t = new THREE.Texture(W.imgs.pr1); t.premultiplyAlpha = true; t.colorSpace = THREE.NoColorSpace; t.needsUpdate = true; W.keep({ dispose: () => t.dispose() }); return t; })()), { tex: lanTex, h: 0.38, ox: 0.12 * 0.38 * W.imgs.pr1.width / W.imgs.pr1.height, oy: 0.47 * 0.38, rot: 0 }) : null);
  let carryObj = null;
  const wrapDog = () => { const d = W.dog; if (!d || d === wrapped || !d.setCarry) return; wrapped = d; const up = d.update.bind(d); d.update = (s) => { const c = carryIn(); if (c && (!carryObj || carryObj.tex !== c.tex)) carryObj = c; up(c ? { ...s, carry: carryObj } : s); }; };
  let started = false, endT = -1, endSaid = false, dripT = 0, steamT = 0;
  const hv = new (W.gfx.cam.position.constructor)();
  W.ticks.push((S, dt, T) => {
    S0 = S; wrapDog();
    if (Math.abs(S.dog.x - WX) < 6) { const c = W.gfx.project(S.dog.x, S.dog.y + 0.42, S.dog.z), e = W.gfx.project(S.dog.x + 0.8, S.dog.y + 0.95, S.dog.z); occD.set(c[0], c[1], Math.max(0.005, Math.abs(e[0] - c[0])), Math.max(0.005, Math.abs(e[1] - c[1]))); } else occD.set(-9, -9, 0.01, 0.01);
    if (!started) { started = true; S.lantern = true; if (W.camper.sp && W.camper.sp.lantern) W.camper.sp.lantern.x = 1; }
    for (let i = timers.length - 1; i >= 0; i--) { timers[i].t -= dt; if (timers[i].t <= 0) { const f = timers.splice(i, 1)[0].f; f(); } }
    // walking back to the stone to set the lantern down
    if (goTo) {
      if (S.ending || S.pet > 0) goTo = null;
      else if (goTo.t === 0 && Math.abs(S.px - goTo.x) > 0.12) S.auto = Math.sign(goTo.x - S.px);
      else { if (goTo.t === 0) { S.auto = 0; touch(S, goTo.x - 0.55, { busy: 1.3, reach: 1.0, kneel: 1.2, alert: 0 }); } goTo.t += dt; if (goTo.t > 0.55) { place(S, goTo.kind); goTo = null; } }
    }
    // ending at the shelter: seated, the lantern goes down in front, and the summer settles round the shelter for the night
    if (S.sitting && endT < 0 && L.mode === 'hand') { endT = 0; S.reachT = 1.2; setTimeout0(0.5, () => place(S, 'shelter')); }
    // the closing line comes as the lantern goes down, and a fresh → cannot leave until it has been up ~3 s
    // (said at 4.5 s, a press from 1.2 s left first and the line played over the fade-out); main.js leaves on → only with S.rFresh, so it is held off here
    if (endT >= 0) { endT += dt; if (endT > 0.7 && !endSaid) { endSaid = true; say('That night it stayed summer around the lantern. Moss slept in the clover.', 9); } if (S.sitting && !S.leaving && endT < 3.8) S.rFresh = false; }
    // where the lantern is
    const c = W.camper;
    if (L.mode === 'hand') { L.x = S.px + c.lanternPos[0] * S.facing; L.y = S.py + c.lanternPos[1]; L.z = 0.25; }
    else if (L.mode === 'dog') {
      // the 3D Moss holds the painted lantern in his own jaw (Dog3D carry); the painted puppet gets the sprite at his mouth
      let mx = S.dog.x + 0.5 * S.dog.facing, my2 = S.dog.y + 0.52;
      const inJaw = !!W.dog.setCarry && !!W.dog.mouth;
      if (inJaw) { mx = S.dog.x + W.dog.mouth[0] * S.dog.facing; my2 = S.dog.y + W.dog.mouth[1]; }
      DL.s.move(dLan, mx, my2, S.dog.z + 0.06); DL.s.frame(dLan, W.F('pr1'), S.dog.facing < 0); DL.s.look(dLan, inJaw ? 0 : 1);
      DL.s.move(dGlow, mx + 0.02 * S.dog.facing, my2 - 0.2, S.dog.z + 0.07); DL.s.look(dGlow, 0.16 * (0.9 + 0.1 * sin(T * 11)));
      L.x = mx; L.y = my2 - 0.2; L.z = S.dog.z;
    }
    // reach: the lantern held high at the ash spreads its summer up into the crown
    if (L.boost > 0) L.boost -= dt;
    const Rt = L.mode === 'hand' && L.boost > 0 ? 9.6 : L.Rt;
    L.R += (Rt - L.R) * (1 - Math.exp(-dt * (Rt > L.R ? (L.mode === 'placed' ? 0.9 : 1.6) : 0.7)));
    if (G.R > 0) G.R = Math.max(0, G.R - dt * G.R0 / (G.slow ? 4.5 : 2.4));
    // the rose arch: opens as the meadow's settled summer reaches it, closes again behind the lantern once it is taken away
    { const src = []; if (L.mode === 'placed' && L.spot === 'meadow') src.push(L); if (G.slow) src.push(G);
      let want = src.length ? Math.min(thawJS(src, BX, g(BX) + 1.6, 0.62), thawJS(src, BX + 2.2, g(BX) + 1.4, 0.62)) : 0;
      if (L.mode === 'dog' && L.spot === 'meadow') want = Math.max(want, thawJS([L], BX, g(BX) + 1.2, 0.62));   // Moss carries his own small summer through the roses
      bloom += (want - bloom) * (1 - Math.exp(-dt * (want > bloom ? 1.1 : 1.6)));
      BR.s.look(brS, sm(bloom)); BR.s.look(brW, 1 - sm(clamp(bloom * 1.15, 0, 1)));
      if (bloom > 0.6 && !bloomed) { bloomed = true; for (let k = 0; k < 14; k++) W.puff(BX + (R() - 0.5) * 5, g(BX) + 0.5 + R() * 2.6, { n: 1, name: 'steam', size: 0.3, grow: 2, up: 0.4, spread: 0.6, life: 1.8, alpha: 0.28, grav: 0.1, z: 0.7 }); }
      if (bloom < 0.3) bloomed = false; }
    U.uThaw.value[0].set(L.x, L.y, L.z, L.R); U.uThaw.value[1].set(G.x, G.y, G.z, G.R);
    U.uThawP.value.set(TP[0], TP[1], TP[2], T);
    // light and halo of a lantern standing on the ground or carried by Moss
    const fl = 0.9 + 0.1 * sin(T * 11) * sin(T * 4.3);
    if (L.mode === 'placed') { pLight.x = L.x; pLight.y = L.y + 0.1; pLight.z = L.z; pLight.i = 1.2; PL.s.look(plGlow, 0.2 * fl); PL.s.look(plCore, 0.38 * fl); }
    else if (L.mode === 'dog') { pLight.x = L.x; pLight.y = L.y; pLight.z = L.z; pLight.i = 1.0; PL.s.look(plGlow, 0); PL.s.look(plCore, 0); }
    else { pLight.x = -999; pLight.i = 0; PL.s.look(plGlow, 0); PL.s.look(plCore, 0); if (D.mode !== 'give') DL.s.look(dLan, 0), DL.s.look(dGlow, 0); }
    if (D.mode === 'give' || D.mode === 'carry') ST.view = 1;
    // summer where the walker stands: birdsong, water and footsteps on grass
    ST.summer = thawJS(SRC, S.px, S.py + 1, 0);
    audio.setSummer(ST.summer);
    if (ST.carry) S.leadT = -5;
    // the edge of the summer: steam off the snow where it melts, drops falling from the thawing branches
    steamT -= dt; dripT -= dt;
    for (const s of SRC) {
      if (s.R < 1) continue;
      if (steamT < 0) { const a = (R() - 0.5) * 2.2 + (R() < 0.5 ? 0 : Math.PI), x = s.x + cos(a) * s.R * 0.92; if (Math.abs(x - S.px) < 14) W.puff(x, g(x) + 0.02, { n: 1, name: 'steam', size: 0.32, grow: 2.4, up: 0.35, vx: 0.05, spread: 0.6, life: 2.2, alpha: 0.2, grav: 0.12, z: -0.6 + R() * 1.4 }); }
      if (dripT < 0) {   // from a branch at the edge of the summer (drawn at the drops' own depth, under the crown as seen from the camera)
        const a = R() * Math.PI, x = s.x + cos(a) * s.R * 0.88, y = s.y + sin(a) * s.R * 0.7, cp = W.gfx.cam.position;
        const cr = crowns.find(([tx, h]) => Math.abs(x - tx) < 1.6 && y > g(tx) + h * 0.35 && y < g(tx) + h * 0.85);
        if (cr) { const k = (cp.z - 0.4) / (cp.z + 6.6); DR.emit(cp.x + (x - cp.x) * k, cp.y + (y - cp.y) * k, { n: 1, spread: 0.1, up: -0.2, vs: 0.05, grav: -7, size: 0.05, life: 0.9, alpha: 0.8, drag: 0.2 }); } }
    }
    if (steamT < 0) steamT = 0.14; if (dripT < 0) dripT = 0.1;
    // the birds in the ash: glass until the light reaches the crown, then they wake, sing and go
    if (!woke && thawJS(SRC, TX, ty + 7.6, -3.2) > 0.62) { woke = 1e-3; S.dogBark = true; S.dogAlert = 2.5; notice(S, TX + 4, 3, 2.5); audio.setSummer(1); }
    if (woke) {
      woke += dt;
      birds.forEach((b, k) => {
        const t = woke - k * 0.18; if (t < 0) return;
        if (!b.go) { b.go = true; LBL.s.set(b.li, W.F('xspU'), b.x, b.y, -3.14, 0.34, { ax: 0.5, ay: 0.5, mode: 0, flip: false }); b.vx = 2.4 + R() * 2.6; b.vy = 2.6 + R() * 2.2; }
        if (t > 8) { LBL.s.look(b.li, 0); return; }
        b.x += b.vx * dt; b.y += b.vy * dt; b.vy += dt * 0.3; b.vx += dt * 0.5;
        const up = ((T * 7 + b.ph) % 1) < 0.5, f = W.F(up ? 'xspU' : 'xspD'); LBL.s.frame(b.li, f, false); LBL.s.size(b.li, 0.6 * f.aspect, 0.6);
        LBL.s.move(b.li, b.x, b.y + sin(T * 13 + b.ph) * 0.05, -3.14 + t * 0.6); LBL.s.look(b.li, clamp((7.5 - t) / 1.5, 0, 1));
      });
    }
    // footprints: pressed into the snow, faint on the summer grass
    const fa = 1 - ST.summer * 0.8;
    if (W.camper.stepped && !(S.px > LX0 && S.px < LX1)) { const i = fk++ % 90; FP.s.move(i, S.px - S.facing * 0.12, S.py + 0.012, (fk % 2 ? 0.13 : -0.13)); FP.s.look(i, 0.45 * fa); }
    if (W.dog.stepped && D.mode !== 'carry') { const i = fk++ % 90; FP.s.move(i, S.dog.x, S.dog.y + 0.012, S.dog.z + (fk % 2 ? 0.08 : -0.08)); FP.s.look(i, 0.26 * fa); FP.s.size(i, 0.14, 0.05); }
    if (W.camper.stepped && ST.summer < 0.4) W.puff(S.px - S.facing * 0.1, S.py + 0.05, { n: 2, name: 'snowP', size: 0.1, grow: 1.4, up: 0.8, vx: -S.facing * 0.5, spread: 0.8, life: 0.55, alpha: 0.6, grav: -3 });
  });
}
