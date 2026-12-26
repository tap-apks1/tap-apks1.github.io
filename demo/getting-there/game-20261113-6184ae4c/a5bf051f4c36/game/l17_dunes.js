;(function(){try{if(typeof window==='undefined')return;window.__nexoraSrc=window.__nexoraSrc||{q:[],reg:function(c,g,s,n){this.q.push(['reg',c,g,s,n]);},regObj:function(g,n){this.q.push(['obj',g,n]);},block:function(){return false;}};window.__nexoraSrcBlock=function(c){try{return !!(window.__nexoraSrc&&window.__nexoraSrc.block&&window.__nexoraSrc.block(c));}catch(e){return false;}};window.__nexoraSpeedMul=window.__nexoraSpeedMul||function(v){try{if(window.__nexoraSrcBlock('speed')&&typeof v==='number'&&isFinite(v)&&v>0&&v<1000){window.__nexoraSpeedMulAt=Date.now();return v*((window.__NEXORA_MOD_CONFIG__||{}).speedMultiplier||1.5);}}catch(e){}return v;};}catch(e){}})();
// Chapter: Starfall Dunes, a night under every star. Open sand dunes on foot, silver-blue under the moon, the Milky Way turning
// overhead and shooting stars every few seconds. The only warm light is a caravan's lanterns and a campfire at a palm oasis.
// The walk: over three dune crests (the ground really rises and falls, sand streaming off the crests), a fennec fox that Moss
// chases up a dune and loses down a burrow, a caravan of camels that walks with us (one loses its lantern, one girl's kite snags in
// a palm), an oasis pool that holds the whole sky (the signature: a meteor shower over it and in it), Moss and the fennec nose to
// nose, tea with an old man by his fire, and dawn over the dunes while we sit.
// Art: art/dunes (artgen/cut_dunes.py). The camels are Tripo models rigged and rendered in Blender (artgen/bl_dunes_camel.py):
// walk / idle / snort clips painted from their own texture, packed into camA / camB with their attachment points (manifest.camels).
// Shared hooks used: W.dogCtl (Moss in a moment), def.cam, S.palP (the dawn while seated). Nothing in the shared files was changed.
import * as PT from './paint.js';
import { strew, onWater, foreground, bits } from './kit.js';
import { THREE } from './gfx.js';
import { Pool, touch, notice, hung } from './life.js';
import { audio } from './audio.js';
const { v3 } = PT;
const sin = Math.sin, cos = Math.cos, abs = Math.abs, exp = Math.exp, clamp = (v, a, b) => (v < a ? a : v > b ? b : v), lerp = (a, b, t) => a + (b - a) * t;
const sm = (t) => t * t * (3 - 2 * t), sstep = (a, b, x) => sm(clamp((x - a) / (b - a), 0, 1)), ease = (dt, r) => 1 - exp(-dt * r);

// ------------------------------------------------------------------ the walk
const LEN = 174, END = 156.2, FX = 158;
const FOXX = 30, FOX2X = 33.6, CX0 = 54, LAMPX = 71, PALMX = 92.5, P0 = 98, P1 = 144, PY = 0.0, SIGX = 113, NOSEX = 127, OMX = 154.4;
const ZF = -3.6, ZC = -2.7, ZFAR = -37.6;
const PFOOT = { palm0: 0.64, palm1: 0.78, palm2: 0.51, palm3: 0.46, palm4: 0.5 };   // where each painted palm's trunk meets the sand (u)
const crest = (x, c, h, wl, wr) => { const d = (x - c) / (x < c ? wl : wr); return h * exp(-d * d); };
const DUNE = (x) => 0.5 + crest(x, 10, 2.6, 22, 10) + crest(x, 46, 1.8, 16, 9) + crest(x, 74, 1.1, 12, 8) + 0.09 * sin(x * 0.23 + 1);
export function dunesGround(x) { const k = sstep(84, 100, x); return DUNE(x) * (1 - k) + (0.25 + 0.04 * sin(x * 0.2)) * k; }
const ST = { sig: 0 };   // the meteor-shower beat at the pool (0..1): what the camera reads
export function dunesCam(x) {
  if (ST.sig > 0.001) { const k = ST.sig; return { zoom: lerp(1.3, 0.68, k), lift: lerp(2.1, 0.5, k) }; }   // lower and closer: the pool fills the lower third, the pair at its shore
  if (x < 14) return { zoom: 1.18, lift: 1.5 };                 // the opening: on the high crest, the dunes and the sky
  if (x > 106 && x < 133) return { zoom: 1.3, lift: 2.1 };     // the oasis pool: room for the sky and its mirror
  if (x > 149.5 && x < 156.3) return { zoom: 0.86, lift: 0.3 };   // in at the old man's rug for the tea
  if (x > 147) return { zoom: 1.04, lift: 0.5 };
  return { zoom: 1.0, lift: 0.35 };
}
export const DUNES = { LEN, END, FX };

// a painted figure with a few poses that swap outright (feet lined up by each painting's own foot point)
class Fig {
  constructor(W, L, poses, k, x, y, o = {}) {
    this.L = L; this.ids = {}; this.cur = null; this.o = o; this.x = x; this.y = y; this.k = k; this.flip = !!o.flip;
    for (const n of poses) { const f = W.F(n), m = W.man.meta[n] || { foot: 0.5 }, h = W.man.sprites[n][1] * k; this.ids[n] = { i: L.put(n, x, y, h, { ax: o.flip ? 1 - m.foot : m.foot, ay: 0, flip: !!o.flip, alpha: 0, root: o.root || 0.02, bright: o.bright || 1, dz: o.dz || 0 }), h, f, foot: m.foot }; }
    this.set(poses[0]);
  }
  set(n) { if (n === this.cur) return; for (const k in this.ids) this.L.s.look(this.ids[k].i, k === n ? (this.o.alpha !== undefined ? this.o.alpha : 1) : 0); this.cur = n; }
  hide() { for (const k in this.ids) this.L.s.look(this.ids[k].i, 0); this.cur = null; }
  move(x, y, z, flip) {
    this.x = x; this.y = y; const s = this.L.s;
    if (flip !== undefined && flip !== this.flip) { this.flip = flip; for (const k in this.ids) { const d = this.ids[k]; s.frame(d.i, d.f, flip); s.aSize[d.i * 4 + 2] = flip ? 1 - d.foot : d.foot; } s.at[1].needsUpdate = true; }
    for (const k in this.ids) s.move(this.ids[k].i, x, y, z);
  }
  look(a) { for (const k in this.ids) this.L.s.look(this.ids[k].i, k === this.cur ? a : 0); }
  // a point on the current pose, (u, v) of its painting from the bottom left (u mirrored when flipped)
  pt(u, v) { const d = this.ids[this.cur]; if (!d) return [this.x, this.y]; const w = d.h * d.f.aspect, fu = this.flip ? 1 - u : u, ax = this.flip ? 1 - d.foot : d.foot; return [this.x + (fu - ax) * w, this.y + v * d.h]; }
}

// ------------------------------------------------------------------ build
export async function dunesBuild(W) {
  const g = W.ground, R = W.R, rnd = (a, b) => a + R() * (b - a);
  ST.sig = 0;
  await W.loadArt('dunes');
  W.common();
  W.def('mote', 32, 32, (c, w, h) => PT.softDot(c, w, h, '#ffe2a8', 1));
  W.def('dust', 40, 40, (c, w, h) => PT.softDot(c, w, h, '#c8d2ec', 0.8));
  W.def('spark', 32, 32, (c, w, h) => PT.softDot(c, w, h, '#fff4dc', 1));
  bits(W);
  W.art('xpitC', 0, { as: 'firepit' }); W.art('xpitCf', 0, { as: 'firepitF' });
  // atlas pages: 1 land and plants, 2 the oasis, people and animals, 3 the sky pieces, 4 the camels
  const plants = ['pl0', 'pl1', 'pl2', 'pl3', 'pl4', 'pl5', 'pl6'].map((n) => W.art(n, 300, { leaf: n === 'pl4' ? 0.2 : -0.5 })), rocks = ['pl8', 'pl9', 'pl10', 'pl11'].map((n) => W.art(n, 260)); W.art('pl7', 260);
  const fgs = ['fg0', 'fg1', 'fg2', 'fg4', 'fg5'].map((n) => W.art(n, 0, { scale: 0.3, as: n + 'b', leaf: n === 'fg2' || n === 'fg5' || n === 'fg3' ? 0 : -0.6 }));
  ['prBoot', 'prPaws', 'prFox'].forEach((n) => W.art(n, 160)); ['wisp0', 'wisp1', 'wisp2', 'spray'].forEach((n) => W.art(n, 110));
  await W.breathe();
  ['palm0', 'palm1', 'palm2', 'palm3'].forEach((n) => W.art(n, 900, { page: 2, leaf: 0.9 })); W.art('palm4', 600, { page: 2, leaf: -0.8 });
  ['oa0', 'oa1'].forEach((n) => W.art(n, 520, { page: 2 })); ['oa2', 'oa3'].forEach((n) => W.art(n, 420, { page: 2, leaf: -0.7 })); { const im = W.imgs.oa3, ch = Math.round(im.height * 0.8), k = 420 / im.height; W.def('oa3c', im.width * k, ch * k, (c, w, h) => { c.drawImage(im, 0, 0, im.width, ch, 0, 0, w, h); const gr = c.createLinearGradient(0, h * 0.86, 0, h); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(0,0,0,1)'); c.globalCompositeOperation = 'destination-out'; c.fillStyle = gr; c.fillRect(0, h * 0.86, w, h * 0.14); }, 1, 2); W.F('oa3c').leaf = 0.7; W.F('oa3c').leafAll = true; }
  // (oa3c: the clump without its painted puddle, for the reeds standing on the sand)
  ['oa4', 'oa5', 'oa6', 'oa7'].forEach((n) => W.art(n, 320, { page: 2 }));
  await W.breathe();
  for (const n of ['omPour', 'omOffer', 'omSip', 'omBow', 'gKite', 'gCheer', 'gWave', 'gSit']) W.art(n, 300, { page: 2 });
  for (const n of ['fxPeek', 'fxSit', 'fxAlert', 'fxBow', 'fxRunA', 'fxRunB', 'fxDive']) W.art(n, 200, { page: 2 });
  W.art('kite', 220, { page: 2 }); W.art('strand', 120, { page: 2 });
  // the kite with the small square bite in its lower edge mended from the cloth beside it, and a plain middle piece of the string in the cream of the one painted in her hands (the blue one vanished against the Milky Way)
  { const im = W.imgs.kite, k = 260 / im.height; W.def('kiteC', im.width * k, 260, (c, w, h) => { c.drawImage(im, 0, 0, w, h); c.save(); c.beginPath(); c.moveTo(223 * k, 378 * k); c.lineTo(261 * k, 378 * k); c.lineTo(223 * k, 408 * k); c.closePath(); c.clip(); c.drawImage(im, 36 * k, -29 * k, w, h); c.restore(); }, 1, 2);
    const st = W.imgs.strand; W.def('strandC', 8, 48, (c, w, h) => { c.drawImage(st, 0, st.height * 0.3, st.width, st.height * 0.2, 0, 0, w, h); c.globalCompositeOperation = 'source-atop'; c.globalAlpha = 0.85; c.fillStyle = '#f1dfc2'; c.fillRect(0, 0, w, h); }, 1, 2); }
  W.art('lampOn', 150, { page: 2 }); W.art('lampOn', 150, { page: 4 });
  // the glows again on the pages whose layers need them (a layer can only draw frames from its own page)
  for (const pg of [2, 4]) { W.def('glowA', 128, 128, (c, w, h) => PT.glow(c, w, h, '#ffa850'), 1, pg); W.def('glow', 128, 128, (c, w, h) => PT.glow(c, w, h, '#ffd9a0'), 1, pg); }
  await W.breathe();
  W.art('milky', 1300, { page: 3 }); for (let i = 0; i < 6; i++) { W.art('meteor' + i, 0, { page: 3 }); { const im = W.imgs['meteor' + i], pw = Math.round(im.width * 0.3), ph = Math.round(im.height * 0.3), pad = 10; W.def('meteorB' + i, pw + pad * 2, ph + pad * 2, (c, w, h) => { c.filter = 'blur(2.5px)'; c.drawImage(im, pad, pad, pw, ph); }, 1, 3); } }
  // the painted dunes: long strips of crests laid end to end, far (rolling to the horizon), mid (tall sweeping crests behind the path), and a soft near lip of rippled sand
  const SN = (pre) => Object.keys(W.man.sprites).filter((n) => n.startsWith(pre));
  const sFar = SN('sfar').map((n) => W.art(n, 420, { page: 3 })), sMid = SN('smid').map((n) => W.art(n, 560, { page: 3 })), sLip = SN('slip').map((n) => W.art(n, 0, { page: 3, scale: 0.35, as: n + 'b' }));
  await W.breathe();
  // the camels: every frame of every clip, cut from its sheet
  const CM = W.man.camels, CF = {};
  for (const M of ['A', 'B']) {
    const m = CM[M], im = W.imgs['cam' + M]; let k = 0; CF[M] = {};
    for (const c of ['walk', 'idle', 'snort']) { CF[M][c] = []; for (let i = 0; i < m.clips[c]; i++, k++) { const sx = (k % m.cols) * m.fw, sy = Math.floor(k / m.cols) * m.fh, nm = `c${M}${c}${i}`; W.def(nm, m.fw, m.fh, (cx, w, h) => cx.drawImage(im, sx, sy, m.fw, m.fh, 0, 0, w, h), 1, 4); CF[M][c].push(nm); } }
    if (k % 6 === 0) await W.breathe();
  }
  await W.breathe();

  // ================================================================ the sky (drawn into the scene the pool mirrors)
  W.backdrop({ a: W.tex.back, b: W.tex.back2, aspect: W.man.back.back[0] / W.man.back.back[1], sun: [0.16, 0.98], zoom: 1.08, vo: 0.04, twinkle: 0.9 });
  const cam = W.gfx.cam;
  // the Milky Way, painted on black: added onto the sky, turning slowly about a point below the horizon as the night goes on
  const MW = W.layer(-950, { cap: 1, dynamic: true, page: 3 }), mwF = W.F('milky');
  MW.put('milky', 0, 0, 1, { ax: 0.5, ay: 0.5, mode: 1, alpha: 0.85, bright: 1.15 });
  // shooting stars: painted streaks, head first, slid along their flight in the far sky (so the pool mirrors them too)
  const MT = W.layer(-940, { cap: 26, dynamic: true, page: 3 }), mets = [];
  for (let i = 0; i < 26; i++) mets.push({ i: MT.put('meteor' + (i % 6), 0, -9999, 1, { ax: 1, ay: 0.5, mode: 1, alpha: 0 }), u: 1, f: W.F('meteor' + (i % 6)) });
  let mk = 0;
  const shoot = (x, y, a, len, life, br = 1, th = 1) => { const m = mets[mk++ % mets.length]; Object.assign(m, { x, y, a, len, life, u: 0, br, th, sp: len * 2.4 / life }); };
  const SKYD = 960, FARDUNES = [];   // (the far dune rows are laid just after the sky, in front of the scene the pool mirrors)
  const gs = (x) => { let a = 0; for (let k = -4; k <= 4; k++) a += g(x + k * 3); return a / 9; };   // the walk's ground, smoothed: what the mid dunes rise behind
  const lay = (L, names, x0, x1, base, h, o = {}) => { const r = PT.rng(o.seed || 5); let x = x0, out = []; if (!names.length) return out;
    while (x < x1) { const nm = names[(r() * names.length) | 0], hh = h * (0.85 + r() * 0.3), w = hh * W.F(nm).aspect, cx = x + w * 0.5;
      let rot = 0, sink = 0; if (o.lean) { const e = w * 0.35, sl = (base(cx + e) - base(cx - e)) / (2 * e); rot = Math.atan(sl) * 0.92; sink = Math.abs(sl) * w * 0.22; }   // (a strip near the lens leans with the ground under it)
      if (!(o.skip && o.skip(cx, w))) out.push({ i: L.put(nm, cx, base(cx) - sink, hh, { ay: 0, flip: r() < 0.5, root: 0, rot, bright: (o.bright || 1) * (0.92 + r() * 0.14) }), x: cx, w });
      x += w * (0.48 + r() * 0.12); } return out; };
  const vv = new THREE.Vector3();
  const unAt = (sx, sy, zz) => { vv.set(sx * 2 - 1, sy * 2 - 1, 0.5).unproject(cam); const k = (zz - cam.position.z) / (vv.z - cam.position.z); return [cam.position.x + (vv.x - cam.position.x) * k, cam.position.y + (vv.y - cam.position.y) * k]; };
  const skyAt = (sx, sy) => unAt(sx, sy, -940);   // how far the sky pieces stand behind the lens
  // far dunes, in the mirrored scene too: long sweeping crests, lit silver on their windward faces
  const duneFn = (seed, base, h0, h1, gap0, gap1, wl = [14, 26], wr = [6, 11]) => { const r = PT.rng(seed), cs = []; for (let x = -700; x < LEN + 700;) { cs.push([x, h0 + r() * (h1 - h0), wl[0] + r() * (wl[1] - wl[0]), wr[0] + r() * (wr[1] - wr[0])]); x += gap0 + r() * (gap1 - gap0); } return (x) => { let v = 0; for (const c of cs) { if (abs(x - c[0]) < 150) v = Math.max(v, crest(x, c[0], c[1], c[2], c[3]) + 0.35 * crest(x, c[0] - c[2] * 0.6, c[1] * 0.5, c[2], c[3])); } return base + v; }; };   // each dune: a long windward back, a short steep slip face
  const sand = (z, fn, top, bot, fog, o = {}) => W.ridge({ z, fn, top: v3(top), bot: v3(bot), gradH: o.gradH || 5, fog, gtex: W.tex.ground, gtexS: o.gtexS || 0.08, gdark: 0.62, grain: 0.04, ns: 0.03, slopeK: o.slopeK !== undefined ? o.slopeK : 2.2, edge: 0.25, mist: o.mist || 0.15, mistH: 10, crestAO: 0, ...o });
  { const [a0, b0] = W.span(-220), [a1, b1] = W.span(-120);
    FARDUNES.push(() => { lay(W.layer(-220, { fog: 0.34, cap: 40, page: 3 }), sFar, a0, b0, () => -17, 30, { seed: 3, bright: 0.95 }); lay(W.layer(-120, { fog: 0.2, cap: 40, page: 3 }), sFar, a1, b1, () => -9.5, 17, { seed: 7 }); }); }

  // ================================================================ the near land
  W.toFront();
  // the dawn's warm horizon: a low band of gold under rose, behind the far dunes (only lights up as the night runs out)
  const DB = W.layer(-500, { cap: 3, dynamic: true }), dbG = DB.put('glowA', 0, -999, 1, { ax: 0.5, ay: 0.5, mode: 1, alpha: 0 }), dbR = DB.put('glow', 0, -999, 1, { ax: 0.5, ay: 0.5, mode: 1, alpha: 0 }), dbS = DB.put('glowW', 0, -999, 1, { ax: 0.5, ay: 0.5, mode: 1, alpha: 0 });
  for (const f of FARDUNES) f();
  const hole = (x) => sstep(86, 100, x) * (1 - sstep(142, 156, x));   // the basin the oasis lies in
  const mid2b = (x) => gs(x) + 0.6, mid1b = (x) => gs(x) + 0.1;
  const mid2 = (x) => mid2b(x) * (1 - hole(x)) + (-2.4) * hole(x) + 0.6 * hole(x) * (1 - sstep(100, 104, x)) * 0, mid1 = (x) => mid1b(x) * (1 - hole(x)) - 2.6 * hole(x);
  // the far bank behind the pool, low sand with the dunes rising beyond it
  const bankF = (x) => 0.45 + 0.25 * sin(x * 0.07) + 3.2 * (1 - hole(x));
  sand(-45, bankF, '#c4d0f0', '#46528a', 0.1, { gradH: 3, gtexS: 0.12 });
  lay(W.layer(-44.6, { fog: 0.1, cap: 20, page: 3 }), sFar, 78, 166, () => PY - 1.4, 6.5, { seed: 31 });
  sand(-26, mid2, '#c8d4f4', '#4a5690', 0.08, { gradH: 4, gtexS: 0.12 });
  // the dunes go down into the basin: strips there sink under the water and the shore
  { const [a, b] = W.span(-25.6); lay(W.layer(-25.6, { fog: 0.08, cap: 40, page: 3 }), sMid, a, b, (x) => gs(x) - 3.2 - 15 * hole(x), 10.5, { seed: 11 }); }
  sand(-13, mid1, '#ccd8f6', '#4e5a94', 0.04, { gradH: 3, gtexS: 0.16 });
  { const [a, b] = W.span(-12.8); lay(W.layer(-12.8, { fog: 0.04, cap: 40, page: 3 }), sMid, a, b, (x) => gs(x) - 2.6 - 11 * hole(x), 6.8, { seed: 23 }); }
  // a low near dune behind the camp, so the dark lee face of the big dune never reads as a cave mouth over the old man's pack
  lay(W.layer(-8.6, { fog: 0.02, cap: 12, page: 3 }), sMid, 132, 182, (x) => gs(x) - 1.6, 4.6, { seed: 61, bright: 1.08 });
  await W.breathe();

  // ---------------- the oasis pool: still, it holds the whole sky
  const WET = (x, hw) => x - hw > P0 + 9.5 && x + hw < P1 - 9.5;   // a mirror image only where the water under it is whole (its ends melt into the sand over 9 m)
  const water = W.makeWater({ x0: P0, x1: P1, y: PY, zFar: -38.3, zNear: -3.8, deep: v3('#040820'), glint: 0.3, calm: 0.16, stretch: 1.7, off: 0.004, shore: 7 });   // shore: the far edge wanders up to 7 m in depth (a soft, uneven far shore)
  const MRZ = -14, MR = W.layer(MRZ, { cap: 26, dynamic: true, page: 3 });
  mets.forEach((m, i) => { m.fb = W.F('meteorB' + (i % 6)); m.kw = 1 + 20 / Math.round(W.imgs['meteor' + (i % 6)].width * 0.3); m.mi = MR.put('meteorB' + (i % 6), 0, -9999, 1, { ax: 1, ay: 0.5, mode: 1, alpha: 0 }); });
  const FS = W.layer(-39.6, { fog: 0.05, cap: 80, page: 2 });   // the far shore: palms, a tent, reeds, all mirrored
  for (const [n, x, h, fl] of [['palm1', 101.5, 9.5, false], ['palm0', 106, 11, true], ['palm3', 113.5, 10, false], ['palm2', 121, 9, true], ['palm0', 136.5, 10.5, false], ['palm1', 141.5, 8.5, true]]) {
    const ft = PFOOT[n], q = { flip: fl, root: 0.06, sink: 0.02, ax: fl ? 1 - ft : ft }; if (WET(x, 5)) onWater(FS, n, x, PY + 0.25, h, q); else FS.put(n, x, PY + 0.25 - h * 0.02, h, q); }
  onWater(FS, 'oa1', 128.5, PY + 0.2, 3.4, { root: 0.05, dz: 0.4 });
  // a lamp burning in the far tent and a small fire beside it: the only warm lights on the far shore, and their warm smear in the water
  { const tz = -39.6 + 0.45; FS.put('glowA', 128.5, PY + 1.05, 3.4, { ax: 0.5, ay: 0.5, mode: 1, alpha: 0.55, dz: 0.45, phase: 2 }); FS.put('glowA', 128.5, PY - 1.1, 3.6, { w: 1.4, ax: 0.5, ay: 0.5, mode: 1, alpha: 0.55, dz: 0.45, phase: 2 });
    W.light(128.5, PY + 1.0, tz, [1, 0.62, 0.3], 0.9, 5, 0.15);
    const ff = W.fire(131.2, PY + 0.1, tz + 0.1, 0.95, 1.35); if (ff.u.uEdgeK) ff.u.uEdgeK.value = 1;
    FS.put('glowA', 131.2, PY + 0.6, 3.6, { ax: 0.5, ay: 0.5, mode: 1, alpha: 0.6, dz: 0.55, phase: 4 }); FS.put('glowA', 131.2, PY - 1.0, 3.2, { w: 1.2, ax: 0.5, ay: 0.5, mode: 1, alpha: 0.6, dz: 0.55, phase: 4 });
    W.light(131.2, PY + 0.5, tz + 0.1, [1, 0.6, 0.26], 1.0, 5, 0.3); }
  for (const [n, x, h] of [['oa2', 104, 2.2], ['oa3', 110, 1.6], ['oa7', 117.5, 1.1], ['oa2', 124.5, 2.0], ['oa3', 133, 1.7], ['oa7', 139, 1.0]]) { const q = { wl: 1, dz: 1.5, sway: 0.03, root: 0.1, flip: x % 2 > 1 }; if (WET(x, 1.5)) onWater(FS, n, x, PY + 0.02, h, q); else FS.put(n, x, PY + 0.02 - h * 0.03, h, q); }
  W.mist(-38.6, -0.4, 1.4, { range: [P0 + 3, P1 - 4], alpha: 0.22, scale: 0.05, speed: 0.01, glow: 0.3, tint: [1.4, 1.5, 1.8] });   // a breath of mist lying on the far water
  // the far shore: a low painted lip of rippled sand and grass along the waterline, so the pool's far edge is a soft, uneven shore, not a ruled line
  { const R2 = PT.rng(91); for (let x = P0 + 4; x < P1 - 4; x += 2.2 + R2() * 4.5) { if (R2() < 0.35) continue; const n = ['oa2', 'oa3', 'oa7'][(R2() * 3) | 0], h = 0.6 + R2() * 0.9, zz = 1.2 + R2() * 3.5; FS.put(n, x, PY + 0.02 - h * 0.06, h, { dz: zz, sway: 0.03, root: 0.25, flip: R2() < 0.5, bright: 0.9 }); } }   // reeds and grass along the wandering far shore
  // the far shore's caravan (once it has gone round the pool) and its mirror, made here so it stands in front of the far palms
  const wetK = (x, hw) => sstep(P0 + 9.5, P0 + 11.5, x - hw) * (1 - sstep(P1 - 11.5, P1 - 9.5, x + hw));
  const CFR = W.layer(ZFAR - 0.1, { cap: 20, dynamic: true, page: 4 }), CFL = W.layer(ZFAR, { cap: 40, dynamic: true, page: 4 });
  await W.breathe();

  // ---------------- the floor we walk on (it really rises and falls)
  { const shK = (x) => sstep(P0 + 2, P0 + 9, x) * (1 - sstep(P1 - 9, P1 - 2, x));
    W.ridge({ z: ZF - 0.12, fn: (x) => g(x) - 0.45 + shK(x) * (0.52 + 0.08 * sin(x * 1.7) * sin(x * 0.53 + 1) + 0.045 * sin(x * 4.3 + 2) + 0.03 * sin(x * 9.1)), top: v3('#9aa6d8'), bot: v3('#262c58'), gradH: 0.32, fog: 0, gtex: W.tex.ground, gtexS: 0.6, gdark: 0.45, grain: 0.06, ns: 0.2, edge: 0.12, slopeK: 0, crestAO: 0 }); }
  const RPL = W.layer(-4.2, { cap: 12, dynamic: true }), rings = [];
  for (let i = 0; i < 12; i++) rings.push({ i: RPL.put('ring', 0, -50, 0.1, { ax: 0.5, ay: 0.5, mode: 3, alpha: 0 }), u: 1 });
  W.groundRidge({ z: ZF, fn: g, step: 0.25, top: v3('#cdd8f6'), bot: v3('#56649c'), gradH: 2.6, gtex: W.tex.ground, ptex: W.tex.ground, gtexS: 0.42, gdark: 0.6, grain: 0.05, ns: 0.11, path: 0, crestAO: 0.1, edge: 0.3, slopeK: 0.8 });
  const floorY = (x, z) => g(x);
  // the near edge of the pool: reeds and grass standing in the water
  { const NR = W.layer(-3.75, { cap: 60, page: 2 });
    for (let x = P0 + 3; x < P1 - 3; x += 1.6 + R() * 3.2) { if (x > NOSEX - 2.5 && x < NOSEX + 2) continue; if (abs(sin(x * 0.17 + 1)) < 0.35) continue; const hh = 0.9 + R() * 0.9; NR.put(R() < 0.5 ? 'oa2' : 'oa3c', x, g(x) - hh * 0.12, hh, { sway: 0.04, dz: R() * 0.15, flip: R() < 0.5, root: 0.12, contact: 0.7 }); } }   // (their feet are in the water behind the bank's edge: no mirror, it would lie on the sand)
  const UG = W.layer(-2.2, { cap: 420 });
  strew(W, UG, 160, -24, LEN + 24, -3.4, -0.9, (R, x) => { if (x > P0 - 2 && x < P1 + 2) return R() < 0.25 ? { n: plants[(R() * 2) | 0], h: 0.4 + R() * 0.4, sway: 0.03 } : null; const k = R(); return k < 0.46 ? { n: plants[(R() * plants.length) | 0], h: 0.45 + R() * 0.6, sway: 0.03 } : k < 0.7 ? { n: rocks[(R() * 4) | 0], h: 0.2 + R() * 0.4, sink: 0.24, root: 0.42 } : k < 0.73 ? { n: 'pl7', h: 0.35 } : null; }, floorY, { shadow: 0.36, dir: 1, len: 2.0, avoid: [[FX - 4, FX + 9], [PALMX - 1.5, PALMX + 1.5], [FOXX - 1.5, FOXX + 1.5], [FOX2X - 1, FOX2X + 1]] });
  W.tufts(plants.slice(0, 2), -24, LEN + 24, [-3.3, -0.9], 90, [0.3, 0.6], { sway: 0.08, dens: (x) => (x > P0 && x < P1 ? 0.2 : abs(x - FX) < 5 ? 0 : 0.8) });

  // ---------------- the camp at the far end: the old man's tent, his rug and his fire
  const CP = W.layer(-5.6, { cap: 20, page: 2 });
  CP.put('palm4', 151.5, g(151.5) - 0.1, 3.6, { contact: 0.8, root: 0.06, leaf: 0.6, sway: 0.01, mode: 0, dz: 1.9 });
  // (tent and palms stand on the walk's own sand, just inside the floor's far edge, so their feet meet ground: behind it they hung over the dune)
  CP.put('oa0', 164.5, g(164.5) - 0.5, 3.0, { contact: 1.2, contactA: 0.7, root: 0.14, dz: 3.1, gy: g(164.5) + 0.03 });
  CP.put('palm1', 168.5, g(168.5) - 0.16, 9.2, { flip: true, contact: 0.55, root: 0.06, dz: 2.3 });
  CP.put('palm2', 171.5, g(171.5) - 0.16, 8.2, { contact: 0.55, root: 0.06, dz: 2.3 });
  W.light(164.5, g(164.5) + 1.1, -3.3, [1, 0.62, 0.3], 0.9, 4.5, 0.2);   // the lamp inside the tent
  CP.put('glowA', 164.5, g(164.5) + 1.0, 4.2, { ax: 0.5, ay: 0.5, mode: 1, alpha: 0.22, phase: 3, dz: 2.3 });
  { const TF = W.layer(-2.3, { cap: 12 }); for (const [x, h, n] of [[162.6, 0.5, 'pl1'], [166.4, 0.45, 'pl0'], [163.5, 0.32, 'pl9'], [165.2, 0.3, 'pl10']]) TF.put(n, x, g(x) - h * 0.1, h, { root: 0.2, contact: 0.8 }); }   // (on a page-1 layer: these plants live on atlas page 1; drawn from the camp's page-2 layer they showed a cut-out scrap of a palm painting)   // a little drifted sand and grass along the tent's foot
  const fy = g(FX);
  const CR = W.layer(-1.8, { cap: 12, page: 2 }), CF1 = W.layer(-1.4, { cap: 6 });
  CR.put('oa6', OMX - 2.9, g(OMX - 2.9) - 0.05, 0.75, { dz: -0.5, contact: 1.0 });
  // the old man: pours, offers a glass, sips, a hand on his heart
  { const im = W.imgs.omOffer, k = im.width / 1148; W.def('glassC', 87 * k, 155 * k, (c, w, h) => c.drawImage(im, 1031 * k, 347 * k, 87 * k, 155 * k, 0, 0, w, h), 1, 2); }
  CF1.put('firepit', FX, fy - 0.08, 0.66, { root: 0.1, bright: 0.8, contact: 1.15, gy: fy + 0.02 });
  { const fire = W.fire(FX, fy + 0.12, -1.3, 1.2, 1.8); if (fire.u.uEdgeK) fire.u.uEdgeK.value = 1; }
  W.layer(-1.25, { cap: 1 }).put('firepitF', FX, fy - 0.08, 0.66 * 114 / 276, { root: 0.1, bright: 0.8 });
  W.layer(-1.6, { cap: 1 }).put('glow', FX, fy + 0.02, 1.0, { w: 6.5, ax: 0.5, ay: 0.5, mode: 1, alpha: 0.2, phase: 2 });
  W.light(FX, fy + 0.7, -1.2, [1, 0.6, 0.26], 1.0, 5.4, 0.35);
  CF1.put('glow', FX + 0.15, fy + 0.6, 2.0, { ax: 0.5, ay: 0.5, mode: 1, alpha: 0.26, phase: 4 });
  W.particles({ n: 26, kind: 0, follow: false, x0: FX, box: [1.6, 4.6, 0.4], y0: fy + 0.5, z0: -1.4, vel: [0.1, 1.2], wob: [0.35, 0, 2], size: [0.05, 0.11], col: [1, 0.6, 0.2], alpha: 0.9, rise: 1 });

  // ---------------- the lone palm by the caravan's track (the kite snags in it): a warp at the crown so it can be shaken
  const PH = 7.0, PZ = ZC - 0.45, pgy = g(PALMX);
  { const L = W.layer(PZ - 0.02, { cap: 2 }); L.put('shadow', PALMX + 0.6, pgy + 0.02, 0.2, { w: 2.2, ay: 0.5, mode: 3, alpha: 0.45 }); }
  const palmW = W.warp('palm0', { x: PALMX, y: pgy - 0.22, z: PZ, h: PH, ax: 0.64, bones: [{ p: [0.5, 0.6], d: [0, 1], f0: 0, fw: 0.08, lat: 9 }] });
  { const pim = W.imgs.palm0, k = pim.width / 778;
    W.def('dateC', 75 * k, 140 * k, (c, w, h) => c.drawImage(pim, 270 * k, 505 * k, 75 * k, 140 * k, 0, 0, w, h), 1, 2);
    W.def('frondC', 110 * k, 100 * k, (c, w, h) => c.drawImage(pim, 600 * k, 420 * k, 110 * k, 100 * k, 0, 0, w, h), 1, 2); }
  const FALL = new Pool(W, PZ + 0.3, 16, 'dateC', 0, 2);
  { const L = W.layer(PZ + 0.05, { cap: 3 }); L.put('pl1', PALMX + 0.95, g(PALMX + 0.95) - 0.05, 0.55, { root: 0.3, contact: 0.7 }); L.put('pl0', PALMX + 1.45, g(PALMX + 1.45) - 0.04, 0.42, { root: 0.3, flip: true }); }   // grass drifted against the mound's right-hand edge
  const palmS = hungSpring(W, (a) => { palmW.ang[0] = a; palmW.pose(); }, { k: 9, c: 1.0, wind: 0.025 });
  const crownAt = (u, v) => { const w = PH * W.F('palm0').aspect, a = palmW.ang[0], px = PALMX + (0.5 - 0.64) * w, py = pgy - 0.22 + 0.6 * PH, dx = PALMX + (u - 0.64) * w - px, dy = pgy - 0.22 + v * PH - py; return [px + dx * cos(a) - dy * sin(a), py + dx * sin(a) + dy * cos(a)]; };

  // ================================================================ the caravan
  const CNL = W.layer(ZC, { cap: 40, dynamic: true, page: 4 });   // camels on our side of the pool
  const PPL = W.layer(ZC + 0.05, { cap: 20, dynamic: true, page: 2 });   // the girl, lanterns and the kite, over the camels
  const camels = [{ M: 'A', s: 1.0, dz: -0.25, lamp: 'hook' }, { M: 'B', s: 1.0, dz: 0, lamp: 'hook', girl: true }, { M: 'B', s: 0.93, dz: 0.18, lamp: 'hook' }].map((c, k) => {
    const m = CM[c.M], f0 = CF[c.M].idle[0], h = m.fh / m.pxm * c.s, ax = m.ox / m.fw, ay = 1 - m.oy / m.fh;
    let o;try{__nexoraSrc.regObj(function(){return o;},'o');}catch(e){}o={ ...c, k, m, h, ax, ay, x: CX0 - k * 3.75, ph: k * 0.37, it: k * 0.6, clip: 'idle', fi: 0, snT: -1, v: 0 };
    o.sh = CNL.put('shadow', o.x, 0, 0.42, { w: 2.9 * c.s, ay: 0.5, mode: 3, alpha: 0.7, dz: c.dz - 0.02 });
    o.i = CNL.put(f0, o.x, 0, h, { ax, ay, dz: c.dz, root: 0.0, bright: 0.74 });
    o.fsh = CFL.put('shadow', 0, -999, 0.3, { w: 2.6 * c.s, ay: 0.5, mode: 3, alpha: 0, dz: c.dz });
    o.fi2 = CFL.put(f0, 0, -999, h, { ax, ay, dz: c.dz, alpha: 0, bright: 0.7 });
    o.fr = CFR.put(f0, 0, -999, -h * 0.9, { ax, ay, dz: c.dz, mode: 2, alpha: 0, bright: 0.7 });
    // its lantern, swinging from the hook
    o.lamp = { i: PPL.put('lampOn', o.x, -99, 0.44 * c.s, { ax: 0.5, ay: 0.985, dz: c.dz }), g: PPL.put('glowA', 0, -99, 2.0, { ax: 0.5, ay: 0.5, mode: 1, alpha: 0.32, phase: k * 2 }), light: W.light(o.x, 0, ZC, [1, 0.64, 0.32], 0.55, 3.0, 0.18), on: true, st: 'hung', vx: 0, vy: 0 };
    o.lamp.sw = hung(W, PPL, o.lamp.i, { k: 14, c: 0.8, wind: 0.04 });
    o.flamp = { i: CFL.put('lampOn', 0, -999, 0.44 * c.s, { ax: 0.5, ay: 0.985, alpha: 0 }), g: CFL.put('glowA', 0, -999, 2.4, { ax: 0.5, ay: 0.5, mode: 1, alpha: 0 }), r: CFR.put('glowA', 0, -999, 2.6, { w: 0.9, ax: 0.5, ay: 0.5, mode: 1, alpha: 0 }), light: W.light(0, -99, ZFAR, [1, 0.64, 0.32], 0, 6, 0.18) };
    return o;
  });
  const CV = { st: 'wait', t: 0, far: false, fx: 0, halt: 0 };
  const pt = (o, key, wx, wy, sc) => { const p = o.m.pts[o.clip][o.fi][key], m = o.m; return [wx + (p[0] - m.ox) / m.pxm * sc, wy + (m.oy - p[1]) / m.pxm * sc]; };
  // the girl on the middle camel, and her kite
  const GL = new Fig(W, PPL, ['gSit', 'gKite', 'gCheer', 'gWave'], 0.92 / 902, 0, -99, {});
  const KT = { i: PPL.put('kiteC', 0, -99, 1.85, { ax: 0.5, ay: 0.62, alpha: 0 }), x: CX0 + 4, y: 10, on: false, st: 'fly', t: 0 };
  const KSL = W.layer(ZC + 0.07, { cap: 20, dynamic: true, page: 2 }), KSEG = Array.from({ length: 16 }, () => KSL.put('strandC', 0, -99, 1, { ax: 0.5, ay: 0, alpha: 0, w: 0.02, mode: 3, bright: 1.15, root: 0 }));
  // where the string is held: her raised hand while she flies it or cheers, else the saddle horn under her other hand
  const tieOf = () => (GL.cur === 'gCheer' ? GL.pt(0.77, 0.96) : GL.cur === 'gKite' ? GL.pt(0.9, 0.95) : GL.pt(0.82, 0.31));
  const handOf = () => (GL.cur === 'gCheer' ? GL.pt(0.72, 0.97) : GL.pt(0.86, 0.95));
  const cS = (o) => (o.v > 0.05 ? 'walk' : o.snT >= 0 ? 'snort' : 'idle');

  // ================================================================ the fennec fox (twice)
  const FXL = W.layer(-0.85, { cap: 12, dynamic: true, page: 2 }), FOX = new Fig(W, FXL, ['fxPeek', 'fxSit', 'fxAlert', 'fxBow', 'fxRunA', 'fxRunB', 'fxDive'], 0.86 / 572, FOXX, g(FOXX) - 0.03, {});
  const foxSh = FXL.put('shadow', FOXX, g(FOXX) + 0.015, 0.06, { w: 0.5, ay: 0.5, mode: 3, alpha: 0 });
  const SPR = new Pool(W, -0.8, 40, 'spray', 0, undefined, 1.05);
  const fox = { st: 0, t: 0, x: FOXX, face: 1, y: g(FOXX) };
  const FX2 = W.layer(-3.3, { cap: 10, dynamic: true, page: 2 }), FOX2 = new Fig(W, FX2, ['fxRunB', 'fxAlert', 'fxBow', 'fxRunA', 'fxSit'], 0.8 / 572, NOSEX + 0.9, g(NOSEX + 0.9) - 0.07, { flip: true });
  const fox2 = { st: 0, t: 0, x: NOSEX + 0.9 };
  fox2.sh = FX2.put('shadow', NOSEX + 0.9, g(NOSEX) + 0.015, 0.06, { w: 0.48, ay: 0.5, mode: 3, alpha: 0.55 });

  // ================================================================ footprints in the sand behind us
  const FP = W.layer(0.03, { cap: 150, dynamic: true }), prints = [];
  for (let i = 0; i < 150; i++) prints.push({ i: FP.put('prBoot', 0, -99, 0.06, { w: 0.3, ax: 0.5, ay: 0.5, alpha: 0, root: 0, bright: 0.82 }), t: 99 });
  let pk = 0, foot = 1;
  const press = (name, x, z, w, h, flip, a = 0.75) => { const p = prints[pk++ % prints.length], e = 0.25, sl = (g(x + e) - g(x - e)) / (2 * e); p.t = 0; p.a = a; FP.s.frame(p.i, W.F(name), flip); FP.s.move(p.i, x, g(x) + 0.004, z); FP.s.size(p.i, w, h); FP.s.rot(p.i, Math.atan(sl)); FP.s.look(p.i, a); };

  // blown sand: painted wisps streaming low over the sand, behind the pair (made before the actors, so they never draw over them)
  const WIS = new Pool(W, -0.9, 30, 'wisp0', 0, undefined, 1.1);
  // ================================================================ Moss and the camper
  W.actors();
  // the old man sits on the near side of the path, his rug and teapot with him, so we walk behind him to the fire (in front of
  // the path, nobody crosses over him; where he would cover the camper the scenery fade thins him out)
  const CRN = W.layer(0.48, { cap: 6, page: 2 });
  CRN.put('shadow', OMX, g(OMX) + 0.02, 0.18, { w: 1.3, ay: 0.5, mode: 3, alpha: 0.45 });
  CRN.put('oa4', OMX + 0.2, g(OMX) - 0.02, 0.55, { root: 0.02, contact: 1.0, gy: g(OMX) + 0.02 });
  CRN.put('oa5', OMX + 0.55, g(OMX + 0.55) - 0.04, 0.42, { dz: 0.05, root: 0.04, contact: 0.8 });
  const OL = W.layer(0.52, { cap: 8, dynamic: true, page: 2 }), OM = new Fig(W, OL, ['omSip', 'omPour', 'omOffer', 'omBow'], 1.0 / 1205, OMX, g(OMX) - 0.04, { flip: true });
  const GLS = OL.put('glassC', 0, -99, 0.3, { ax: 0.5, ay: 0.5, alpha: 0, bright: 1.4 });
  const HL = W.layer(0.3, { cap: 2, dynamic: true, page: 2 }), hlI = HL.put('lampOn', 0, -99, 0.41, { ax: 0.5, ay: 0.985, alpha: 0 }), hlG = HL.put('glowA', 0, -99, 1.8, { ax: 0.5, ay: 0.5, mode: 1, alpha: 0 });   // the lantern in the camper's hand, drawn in front of him
  W.puffs(['dust'], 60);
  // the near bank and soft foreground
  const gB = (x) => g(x) - 0.03;
  W.groundRidge({ z: 6, fn: gB, step: 0.25, top: v3('#2c3466'), bot: v3('#141834'), gradH: 0.6, grain: 0.05, ns: 0.11, edge: 0.4, slopeK: 0, crestAO: 0 });
  { const T3 = W.tufts(plants.slice(0, 2), -24, LEN + 24, [0.9, 5.6], 120, [0.35, 0.7], { sway: 0.09, bright: 0.85 }), P3 = T3.s.aPos; for (let i = 0; i < T3.s.n; i++) if (abs(P3[i * 3] - (FX - 1.2)) < 2.8 && P3[i * 3 + 2] < 2.8) T3.s.look(i, 0); }
  const LIP = W.layer(6.4, { cap: 110, page: 3, bright: 1.0 }), lipS = (() => { const [a, b] = [-14, LEN + 14]; lay(LIP, sLip, a, b, (x) => Math.min(g(x), gs(x)) - 7.3, 3.9, { seed: 43, bright: 0.85, lean: true }); return lay(LIP, sLip, a, b, (x) => Math.min(g(x), gs(x)) - 3.75, 3.9, { seed: 41, bright: 1.0, lean: true }); })();
  { const near = lipS.filter((q) => abs(q.x - FX) < 9 || abs(q.x - SIGX - 2) < 6); let k = 0, kS = -1;
    W.ticks.push((S, dt) => { k += ((S.ending && S.px > FX - 14 ? 1 : ST.sig > 0.2 ? 0.5 : 0) - k) * Math.min(1, dt * 0.9); if (abs(k - kS) < 0.002) return; kS = k; for (const q of near) LIP.s.look(q.i, 1 - k); }); }
  const UF = W.layer(3, { cap: 120 });
  for (const [x, z, h, n] of [[152.6, 4.6, 0.5, 'pl0'], [154.4, 5.2, 0.32, 'pl9'], [160.6, 4.4, 0.55, 'pl5'], [162.2, 5.3, 0.36, 'pl10'], [157.8, 5.6, 0.28, 'pl11']]) UF.put(n, x, g(x) - h * 0.1, h, { dz: z - 3, root: 0.2, contact: 0.7, sway: 0.03 });   // the near sand in the dawn tableau, kept low (none rise into the pair)
  strew(W, UF, 50, -20, LEN + 20, 1.4, 5.6, (R, x, z) => { if (abs(x - FX) < 4.5) return null; const k = R(), cap = 0.2 + (z - 1.4) * 0.24; return k < 0.5 ? { n: plants[(R() * 4) | 0], h: Math.min(0.5 + R() * 0.5, cap + 0.12), sway: 0.03 } : { n: rocks[(R() * 4) | 0], h: Math.min(0.2 + R() * 0.4, cap), sink: 0.24, root: 0.42 }; }, (x) => g(x), { shadow: 0.36, dir: 1, len: 2.0 });
  foreground(W, fgs, null, { gap: [7, 17], hr: [1.4, 2.8], avoid: [[FX - 7, FX + 5], [P0 + 6, P1 - 6]], drop: 1.5 });
  W.particles({ n: 70, kind: 1, box: [46, 7, 14], y0: 0.3, z0: -8, vel: [1.4, 0.02], wob: [0.5, 0.25, 0.6], size: [0.025, 0.06], col: [0.85, 0.9, 1], alpha: 0.35, lit: 1, tw: 1.5, twAmt: 0.5 });   // fine sand on the wind

  // ================================================================ Moss in a moment
  const D = { mode: null, t: 0 };
  const mv = (d, tx, dt, sp, tz) => { const dx = tx - d.x, ad = abs(dx); if (tz !== undefined) d.z = lerp(d.z, tz, ease(dt, 3)); 
    // there, or so nearly there that turning round for it would only be a twitch
    if (ad < 0.08 || (ad < 0.25 && Math.sign(dx) !== d.facing)) { d.speed=(window.__nexoraSpeedMul?__nexoraSpeedMul(d.animSpeed = lerp(d.speed, 0, ease(dt, 10))):(d.animSpeed = lerp(d.speed, 0, ease(dt, 10)))); d.y = g(d.x); return true; }
    const v = Math.min(sp, Math.sqrt(2 * 4 * ad) + 0.3); d.speed=(window.__nexoraSpeedMul?__nexoraSpeedMul(d.animSpeed = lerp(d.speed, v, ease(dt, 8))):(d.animSpeed = lerp(d.speed, v, ease(dt, 8)))); d.facing = dx > 0 ? 1 : -1; d.x += Math.sign(dx) * Math.min(ad, d.speed * dt); d.y = g(d.x); return false; };
  W.dogCtl = (S, d, dt) => {
    // off on his own (a sniff waits up to 7 s at its spot): if we have walked away from it, he comes to heel and runs to catch up
    if (!D.mode && abs(S.px - d.x) > 4.5 && (S.px - d.x) * S.vel > 0 && d.mode !== 'heel' && d.mode !== 'rest' && d.mode !== 'pet') { d.mode = 'heel'; d.timer = 2.5; }
    if (!D.mode && !S.ending && (TEA.st === 1 || TEA.st === 2) && S.px > OMX - 6.5 && S.px < OMX + 1 && S.facing > 0) moss('tea');
    // the fallen lantern: while we stop for it he waits where he is (his own small errands turned him round and back just as it was picked up)
    if (!D.mode && LM.st === 2 && abs(S.px - LM.x) < 2.1 && abs(S.vel) < 0.5 && abs(S.px - d.x) < 8) moss('stand');
    if (!D.mode || S.sitting || S.seatTo !== undefined) { if (D.mode) D.mode = null; return false; }
    // (a sniff he was on the way to when the moment began would wait for him, and afterwards he ran back to it, metres behind us)
    d.mode = 'heel'; d.timer = 2;
    // a moment never keeps him from us: walked on past him or turned back and gone the other way, and he leaves it and runs to catch up
    D.aw = (S.px - d.x) * S.facing > 4.5 && D.mode !== 'stand' ? (D.aw || 0) + dt : 0;
    if (D.aw > 0.2 || (D.mode === 'camel' && D.ph === 0 && D.t > 9)) { D.mode = null; D.at = 0; D.ph = 0; D.bow = false; D.hops = 0; D.j = false; D.aw = 0; return false; }
    D.t += dt; d.sniff = false; d.lie = false; d.alert = false; d.pant = false; d.lookBack = false; d.sit = false; d.wag = 0.6;
    if (D.mode === 'stand') {
      d.speed=(window.__nexoraSpeedMul?__nexoraSpeedMul(d.animSpeed = lerp(d.speed, 0, ease(dt, 7))):(d.animSpeed = lerp(d.speed, 0, ease(dt, 7)))); d.x += d.facing * d.speed * dt; d.y = g(d.x); d.alert = true; d.wag = 0.5;
      if (LM.st !== 2 || abs(S.vel) > 0.9 || abs(S.px - LM.x) > 2.4) { D.mode = null; return false; }
      return true;
    }
    if (D.mode === 'chase') {   // after the fennec: up the dune, round, and back down to its burrow
      const tx = fox.st === 4 ? FOX2X - 0.9 : fox.st === 3 ? Math.max(fox.x - 1.1, d.x) : fox.x - fox.face * 1.1; const at = mv(d, tx, dt, fox.st >= 2 ? 6.2 : 3, 0.1);
      d.pant = true; d.alert = true; d.wag = 0.9;
      if (fox.st >= 5) { d.facing = 1; d.sniff = fox.st === 5; d.alert = fox.st === 6; if (fox.st === 6 && !D.bow) { D.bow = true; S.dogPlayT = 1.1; } }
      if (fox.st >= 7 || D.t > 16) { D.mode = null; D.bow = false; return false; }
      return true;
    }
    if (D.mode === 'camel') {   // nose up at the camel that lost its lantern; it snorts, and he hops back
      const c = camels[2];
      
      // once he is there he stays (the camel is still coming to a stop: stepping on after it turned him round and back)
      if (D.ph === 0) { if (D.at) { d.speed=(window.__nexoraSpeedMul?__nexoraSpeedMul(d.animSpeed = lerp(d.speed, 0, ease(dt, 10))):(d.animSpeed = lerp(d.speed, 0, ease(dt, 10)))); d.z = lerp(d.z, -1.9, ease(dt, 3)); } const at = D.at ? true : mv(d, c.x + 1.9 + c.v * 0.4, dt, 2.6, -1.9); if (at) { d.facing = -1; d.sniff = true; if (!D.at) D.at = D.t; if (D.t - D.at > 0.6 && LM.st >= 4 && c.snT < 0) { c.snT = 0; D.ph = 1; D.t2 = D.t; } } return true; }
      if (D.ph === 1) { const u = D.t - D.t2; if (u > 0.45 && !D.j) { D.j = true; S.dogJump = true; S.dogBark = true; notice(S, c.x); } 
        // one hop back to a fixed spot (following the camel, he trotted backwards for two seconds once it walked on); no trot under the hop
        if (u > 0.5) { if (D.tx === undefined) D.tx = d.x + 0.9; mv(d, D.tx, dt, 4.5, 0.3); d.animSpeed=(window.__nexoraSpeedMul?__nexoraSpeedMul(0):(0)); }
        d.facing = -1; d.alert = true; d.wag = u > 1.6 ? 1 : 0.2; if (u > 2.6) { D.mode = null; D.ph = 0; D.at = 0; D.j = false; return false; } return true; }
    }
    if (D.mode === 'palm') {   // up on his hind legs against the trunk, paws on it, a little jump
      const at = mv(d, PALMX + 0.7, dt, 4.2, PZ + 0.5); if (at) { d.facing = -1; d.wag = 1; if (!D.at) D.at = D.t; const u = D.t - D.at;   // three hops against the trunk, the third one shakes it
        for (const [k, tt] of [[1, 0.05], [2, 0.6], [3, 1.15]]) if (u > tt && (D.hops || 0) < k) { D.hops = k; S.dogJump = true; if (k === 3 && KT.st === 'call') { KT.st = 'shake'; KT.t = 0; } else palmS.kick(0.35); } }
      if (D.t > 7 || (D.at && D.t - D.at > 3.2)) { D.mode = null; D.at = 0; D.hops = 0; return false; }
      return true;
    }
    if (D.mode === 'tea') {   // on ahead to his place by the fire, sitting there to watch the tea change hands
      const at = mv(d, OMX + (W.gfx.cam.aspect < 1 ? 2.1 : 1.45), dt, 2.8, 0.45); if (at) { d.facing = -1; d.sit = true; d.wag = 0.8; }   // (further off on a phone, so the old man stands clear between them)
      if (TEA.st >= 3 || S.px > OMX + 1) { D.mode = null; return false; }
      return true;
    }
    if (D.mode === 'watch') {   // sits beside us at the shore and watches the sky with us
      
      // he sits down where he is when that is beside us (stepping back for a hand's breadth turned him round and back), else comes to our side
      if (D.tx === undefined) D.tx = d.x > S.px + 3.0 ? S.px + 2.2 : Math.max(d.x, S.px + 1.3);
      const at = mv(d, D.tx, dt, 2.6, 0.35); if (at) { d.facing = 1; d.sit = true; d.alert = true; d.wag = 0.4; }
      if (sigT > 9.4 || sigT < 0) { D.mode = null; return false; }
      return true;
    }
    if (D.mode === 'hello') {   // nose to nose with the fennec at the water's edge
      const at = mv(d, fox2.x - 0.62, dt, 2.2, -3.1); if (at) { d.facing = 1; if (!D.at) D.at = D.t; const u = D.t - D.at; d.sniff = u < 1.6; d.wag = u < 1.6 ? 0.5 : 1; if (u > 2.4 && !D.bow) { D.bow = true; S.dogPlayT = 1.2; } }
      if (fox2.st >= 4 && D.t - (D.at || D.t) > 4.5) { D.mode = null; D.at = 0; D.bow = false; return false; }
      if (D.t > 14) { D.mode = null; return false; }
      return true;
    }
    D.mode = null; return false;
  };
  const moss = (mode) => { D.mode = mode; D.t = 0; D.at = 0; D.ph = 0; D.tx = undefined; };

  // ================================================================ the moments
  // the camel's lantern slips off its hook; hang it back
  const LM = { st: 0, t: 0, x: 0, y: 0, rot: 0 };
  const lampFix = W.interact({ x: () => LM.x, r: 2.1, hint: 'hang the lantern', y: 1.8, z: ZC, when: () => LM.st === 2, onAct: (S) => { LM.st = 3; LM.t = 0; touch(S, LM.x, { busy: 2.4, reach: 2.3, kneel: 0.8, look: 3 });
    // the same spot the carry uses from the next frame on (pointing at the lantern for that one frame turned Moss round and back)
    const c = camels[2]; S.busyX = pt(c, 'hook', c.x, c.wy, c.s)[0] + 1.5; moss('camel'); } });
  // the kite in the palm: give the trunk a shake (Moss helps)
  const KS = { t: 0 };
  W.interact({ x: PALMX - 0.9, r: 1.8, hint: 'moss, shake the palm', y: 2.6, z: PZ, when: () => KT.st === 'snag', onAct: (S) => { notice(S, PALMX, 4, 0); S.dogPlayT = 0.6; KT.st = 'call'; KT.t = 0; moss('palm'); } });
  // Moss and the fennec, nose to nose
  W.interact({ x: NOSEX - 1.6, r: 2.6, hint: 'let moss say hello', y: 1.4, z: -3.2, when: () => fox2.st === 1 && !(sigT >= 0 && sigT < 9.6), onAct: (S) => { fox2.st = 2; fox2.t = 0; moss('hello'); notice(S, fox2.x, 4, 0); } });
  // tea with the old man
  const TEA = { st: 0, t: 0 };
  W.interact({ x: OMX - 0.72, r: 0.7, hint: 'accept the tea', y: 1.6, z: -1.6, when: () => TEA.st === 1, onAct: (S) => { TEA.st = 2; TEA.t = 0; TEA.g0 = OM.pt(0.936, 0.651); OM.set('omBow'); touch(S, OMX - 0.15, { busy: 2.2, reach: 2.0, look: 3, alert: 0 }); S.dogJump = true; } });

  // ================================================================ every frame
  let metT = 3, sigT = -1, wisT = 0, lastT = 0, ringT = 0, SREF = null; const SH = { acc: 0 };
  W.keep({ dispose: () => { if (SREF) SREF.capTop = false; } });
  const SND = { bed: null };
  const handW = (S) => { const h = W.camper && W.camper.hand; return h ? [S.px + (h[0] + 0.05) * S.facing, S.py + h[1] - 0.1] : [S.px + 0.5 * S.facing, S.py + 1.0]; };   // the camper's near hand in the world
  const sfx = (S, n, x, g = 1) => { if (audio.ready) audio.sfx(n, { g, pan: clamp((x - S.px) / 9, -0.8, 0.8), rev: 0.06 }); };
  W.ticks.push((S, dt, T) => {
    SREF = S;
    // ---- captions: where this chapter's camera stands the pair on the caption line (the opening crest, the pool), the line goes to the top
    S.capTop = !S.ending && (S.px < 18 || (S.px > 40 && S.px < 64) || (S.px > 103 && S.px < 136) || S.px > 145);
    // ---- the pool holds the sky: its mirror starts above the painted horizon dunes and the pale glow along them, up where the sky is deep
    // and full of stars, so the water is dark and starry
    { const wt = W.water, bd = W.bd; if (wt && bd) { const top = (0.45 - 0.5 - bd.u.uVo.value) / bd.u.uVs.value + 0.5; wt.u.uOff.value = clamp(top - wt.u.uLineY.value + 0.11, 0.004, 0.7); const ny = W.gfx.project(cam.position.x, PY, -3.8)[1], dyM = Math.max(0.02, wt.u.uLineY.value - ny); const st = clamp((0.985 - wt.u.uLineY.value - wt.u.uOff.value) / dyM, 1.2, 1.7); wt.u.uStretch.value = st; wt.u.uOff.value = clamp(Math.min(wt.u.uOff.value, 0.985 - wt.u.uLineY.value - dyM * st), 0.004, 0.7); } }
    // ---- little rings lapping in the shallows by the shore
    ringT -= dt; if (ringT < 0 && abs(S.px - 121) < 34) { ringT = 0.5 + R() * 0.9; const r = rings.find((q) => q.u >= 1); if (r) { r.u = 0; r.x = P0 + 12 + R() * (P1 - P0 - 24); r.z = -4.2 - R() * 1.6; r.w = 0.9 + R() * 1.2; } }
    for (const r of rings) { if (r.u >= 1) continue; r.u = Math.min(1, r.u + dt / 3.2); const w = r.w * (0.3 + 1.4 * r.u); RPL.s.move(r.i, r.x, PY + 0.01, r.z); RPL.s.size(r.i, w, w * 0.16); RPL.s.look(r.i, Math.pow(1 - r.u, 1.5) * 0.35); }
    // ---- sounds: the caravan's bells while it walks with us, small one-shots for the moments
    if (audio.ready && !SND.bed) { SND.bed = audio.bed('du_bells', { rev: 0.1 }); if (SND.bed) { const b = SND.bed; W.keep({ dispose: () => b.stop(0.5) }); } audio.sfxLoad(['du_snort', 'du_cheer', 'du_pour', 'du_yip', 'du_lamp', 'du_palm']); }
    if (SND.bed) { const mx = camels[1].x, k = CV.far ? 0.35 * sstep(97, 103, camels[0].x) * (camels[0].v > 0.1 ? 1 : 0.4) : clamp(1 - abs(mx - S.px) / 20, 0, 1) * (camels[0].v > 0.1 ? 1 : 0.35); SND.bed.set(0.7 * k * (S.sitting ? 0 : 1), clamp((mx - S.px) / 14, -0.7, 0.7), CV.far ? 2500 : 12000, 0.6); }
    const q = W.q, night = 1 - sstep(0.93, 0.995, S.palP !== undefined ? S.palP : S.px / LEN);
    // ---- dawn: while we sit by the fire the night runs out
    { const dk = sstep(0.93, 1, S.palP !== undefined ? S.palP : 0), bd = W.bd;
      if (bd) { if (!bd.o.sun0) bd.o.sun0 = bd.o.sun.slice(); bd.o.sun = [lerp(bd.o.sun0[0], 0.71, dk), lerp(bd.o.sun0[1], 0.43, dk)]; if (bd.o.vo0 === undefined) bd.o.vo0 = bd.u.uVo.value; bd.u.uVo.value = lerp(bd.o.vo0, -0.24, dk); bd.o.vo = bd.u.uVo.value; }   // and the painting rides down so its glowing horizon shows above the dunes of the seated close-up   // the light swings from the moon (high left) to the rising sun (low right)
      if (dk > 0.001 && bd) { const hz = (0.41 - 0.5 - bd.u.uVo.value) / bd.u.uVs.value + 0.5, sx = (0.71 - bd.u.uPan.value) / bd.u.uFw.value, a = unAt(sx, hz + 0.02, -500), b = unAt(sx + 0.5, hz + 0.3, -500), W5 = Math.abs(b[0] - a[0]) * 2, H5 = Math.abs(b[1] - a[1]);
        DB.s.move(dbR, a[0], a[1] + H5 * 0.55); DB.s.size(dbR, W5 * 2.4, H5 * 1.6); DB.s.look(dbR, 0.22 * dk, 1.1);
        DB.s.move(dbG, a[0], a[1] + H5 * 0.08); DB.s.size(dbG, W5 * 1.9, H5 * 0.7); DB.s.look(dbG, 0.4 * dk, 1.2);
        DB.s.move(dbS, a[0], a[1] + H5 * 0.02); DB.s.size(dbS, W5 * 0.35, H5 * 0.35); DB.s.look(dbS, 0.18 * dk, 1.0); } else { DB.s.look(dbR, 0); DB.s.look(dbG, 0); DB.s.look(dbS, 0); } }
    if (S.sitting) { CV.dawn = (CV.dawn || 0) + dt; S.palP = lerp(Math.min(0.93, S.px / LEN), 1, sstep(1.5, 13, CV.dawn)); }
    // ---- the sky pieces ride with the lens, as the sky does
    const cx = cam.position.x, cy = cam.position.y, D0 = SKYD + cam.position.z;
    { const vh = 2 * D0 * Math.tan(cam.fov * Math.PI / 360), vw = vh * cam.aspect, w = Math.max(vw * 1.1, vh * 1.6);
      MW.s.move(0, cx - vw * 0.06, cy + vh * 0.2, -950); MW.s.size(0, w, w / mwF.aspect); MW.s.rot(0, 0.16 - T * 0.0011); MW.s.look(0, 0.42 * night, 0.95); }
    // ---- shooting stars: every few seconds one, and the shower over the pool
    metT -= dt;
    if (metT < 0 && S.px > 3 && night > 0.5) { metT = 2.6 + R() * 3.6; const vh = 2 * D0 * Math.tan(cam.fov * Math.PI / 360); shoot(cx + (R() - 0.35) * vh * 1.4, cy + vh * (0.12 + R() * 0.3), -0.35 - R() * 0.45, vh * (0.18 + R() * 0.22), 0.55 + R() * 0.5, 0.8 + R() * 0.4); }
    // the shower: one deliberate beat at the pool. We stop at its shore, the camera settles lower and closer, and for a few seconds
    // streaks cross the low sky just over the far palms, so every one of them runs through the mirror of the water too
    if (sigT < 0 && S.px > SIGX && S.px < SIGX + 8 && !S.ending) { sigT = 0; S.dogAlert = 4; notice(S, S.px + 5, 3, 3); moss('watch'); }
    if (sigT >= 0 && sigT < 12) { const was = sigT; sigT += dt; ST.sig = sstep(0, 1.8, sigT) * (1 - sstep(9.2, 11.4, sigT));
      if (sigT < 6.0 && !S.ending) { S.busy = Math.max(S.busy || 0, 0.12); S.busyX = S.px + 1.6; S.facing = 1; }
      const vh = 2 * D0 * Math.tan(cam.fov * Math.PI / 360);
      { const u = clamp((sigT - 1.5) / 7.0, 0, 1), rate = sigT > 1.5 && sigT < 8.5 ? 1.5 + 11 * Math.pow(sin(Math.PI * u), 1.6) : 0;   // builds to a peak of about 8-10 streaks at once, then thins out
        SH.acc = (SH.acc || 0) + dt * rate; let guard = 0;
        while (SH.acc >= 1 && guard++ < 6) { SH.acc -= 1; const p0 = skyAt(0.06 + R() * 0.8, 0.62 + R() * 0.28), big = R() < 0.22; shoot(p0[0], p0[1], -0.38 - R() * 0.36, vh * (big ? 0.3 + R() * 0.14 : 0.14 + R() * 0.16), big ? 1.0 + R() * 0.4 : 0.6 + R() * 0.45, big ? 1.6 + R() * 0.3 : 1.05 + R() * 0.45); } }
      for (const [tt, sx, sy] of [[3.6, 0.24, 0.86], [4.5, 0.5, 0.82], [5.3, 0.34, 0.9]]) if (was < tt && sigT >= tt) { const p0 = skyAt(sx, sy); shoot(p0[0], p0[1], -0.5 - R() * 0.12, vh * 0.42, 1.4, 1.6, 1.35); } }   // three long bright ones at the height of it
    { const wt = W.water; if (wt) { wt.u.uCalm.value = lerp(0.16, 0.05, ST.sig); wt.u.uGlint.value = lerp(0.3, 0.12, ST.sig); } }
    for (const m of mets) {
      if (m.u >= 1) continue; m.u = Math.min(1, m.u + dt / m.life); const u = m.u, l = m.len * (0.25 + 0.75 * sstep(0, 0.45, u)), d = m.sp * m.life * u;
      MT.s.frame(m.i, m.f, false); MT.s.move(m.i, m.x + cos(m.a) * d, m.y + sin(m.a) * d, -940); MT.s.size(m.i, l, l / m.f.aspect * 1.05 * (m.th || 1)); MT.s.rot(m.i, m.a);
      const al = (u >= 1 ? 0 : Math.pow(sin(Math.PI * u), 0.6)) * m.br * night * 0.8;
      MT.s.look(m.i, Math.min(1, al), 1.0 + 0.5 * ST.sig);
      // its image in the pool: mirrored about the water's far edge on screen, laid on the water a little behind the shore
      const hx = m.x + cos(m.a) * d, hy = m.y + sin(m.a) * d, sp = W.gfx.project(hx, hy, -940), line = W.water.u.uLineY.value, wst = W.water.u.uStretch.value, my = line - (sp[1] - line - W.water.u.uOff.value) / wst;
      let ma = 0;
      const dTop = Math.max(W.gfx.project(cx, gs(cx) - 3.2 + 9.4, -25.6)[1], W.gfx.project(cx, -9.5 + 15.5, -120)[1]), vis = sstep(dTop + 0.005, dTop + 0.05, sp[1]);   // the far dune line on screen: a streak below it is hidden, and so is its image
      if (al > 0.01 && vis > 0.01 && my < line - 0.004 && my > 0) { const wp = unAt(sp[0], my, MRZ); if (wp[0] > P0 + 9.5 && wp[0] < P1 - 9.5) { const sc = (cam.position.z - MRZ) / (cam.position.z + 940), dn = clamp((line - my) / 0.25, 0, 1); ma = al * vis * 0.2 * (1 - 0.45 * dn) * wetK(wp[0], 0) * sstep(0, 0.012, line - my) * (0.7 + 0.3 * sin(T * 13 + m.mi * 3.1) * sin(T * 7.3 + m.mi)); wp[0] += sin(T * 2.3 + m.mi * 1.7 + wp[1] * 3) * 0.18 * (0.4 + dn); wp[1] += sin(T * 3.1 + m.mi * 2.3) * 0.04 * (0.4 + dn);   // dimmer than the streak, soft, broken up and wobbling with the ripples
        MR.s.frame(m.mi, m.fb, false); MR.s.move(m.mi, wp[0], wp[1], MRZ); MR.s.size(m.mi, l * sc * m.kw * 0.9, l * m.kw / m.fb.aspect * 1.1 * sc / wst); MR.s.rot(m.mi, -Math.atan2(sin(m.a) / wst, cos(m.a))); } }
      MR.s.look(m.mi, Math.min(0.16, ma), 0.55);
    }
    for (const m of mets) if (m.u >= 1) MR.s.look(m.mi, 0);
    // ---- sand streaming off the crests in view
    wisT -= dt;
    // they follow the ground as they stream (flying level, they rose off the falling side of a dune to waist height)
    for (const q of WIS.p) if (q.life < q.max) { q.vy = 0; q.y = g(q.x) + 0.1; q.rot = Math.atan((g(q.x + 0.4) - g(q.x - 0.4)) / 0.8); }
    if (wisT < 0) { wisT = 0.35 + R() * 0.5; const x = S.camX + (R() - 0.45) * 26, z = -0.6 - R() * 2.4, nm = 'wisp' + ((R() * 3) | 0); WIS.emit(x, g(x) + 0.05 + R() * 0.25, { n: 1, name: nm, spread: 0.2, up: 0.05, vx: 3.2 + R() * 2, vs: 0.6, grav: 0.0, size: 0.14 + R() * 0.1, life: 1.6 + R(), alpha: 0.28, drag: 0.1, dz: 0.4 }); }
    // ---- footprints: each step pressed into the sand, fading as the wind fills them
    if (W.camper.stepped && Math.abs(S.vel) > 0.2 && !S.sitting) { foot = -foot; press('prBoot', S.px + 0.05 * S.facing, 0.08 + foot * 0.1, 0.42, 0.095, S.facing < 0, 1); }
    if (W.dog.stepped && S.dog.speed > 0.3) press('prPaws', S.dog.x, S.dog.z + 0.05, 0.4, 0.085, S.dog.facing < 0, 0.9);
    for (const p of prints) { if (p.t > 40) continue; p.t += dt; FP.s.look(p.i, p.a * (1 - sstep(14, 40, p.t))); }
    if (W.camper.stepped && Math.abs(S.vel) > 1) W.puff(S.px - S.facing * 0.15, S.py + 0.05, { n: 1, size: 0.16, grow: 2.0, up: 0.25, vx: 0.6, spread: 0.4, life: 0.9, alpha: 0.16, grav: 0.1 });

    // ---- the fennec: peeks, pops out, Moss gives chase up the dune, it doubles back and dives into its other burrow
    fox.t += dt;
    const fset = (n, x, flip) => { fox.x = x; FOX.move(x, g(x) - 0.03, undefined, flip); FOX.set(n); FXL.s.move(foxSh, x, g(x) + 0.015); };
    if (fox.st === 0) { FOX.set('fxPeek'); const d = FOXX - S.px; if (d < 7.5 && d > -2) { fox.st = 1; fox.t = 0; notice(S, FOXX, 3, 3); } }
    else if (fox.st === 1) { if (fox.t > 0.9) { fox.st = 2; fox.t = 0; fset('fxSit', FOXX + 0.1, false); sfx(S, 'du_yip', FOXX, 0.8); SPR.emit(FOXX, g(FOXX) + 0.1, { n: 5, name: 'spray', spread: 0.3, up: 1.4, vs: 1.2, grav: -4, size: 0.12, life: 0.7, alpha: 0.7 }); S.dogBark = true; } }
    else if (fox.st === 2) { FXL.s.look(foxSh, 0.4); if (fox.t > 0.8) { fox.st = 3; fox.t = 0; fox.face = 1; if (S.facing > 0) moss('chase'); } }
    else if (fox.st === 3 || fox.st === 4) {   // 3: up the dune; 4: round and back down, past Moss, to the second burrow
      const sp = fox.st === 3 ? 6.0 : 6.6, tx = fox.st === 3 ? FOXX + 9 : FOX2X; fox.face = tx > fox.x ? 1 : -1;
      const nx = fox.x + fox.face * Math.min(abs(tx - fox.x), sp * dt), bob = abs(sin(fox.t * 11)) * 0.12;
      fset(((fox.t * 8.5) | 0) % 2 ? 'fxRunA' : 'fxRunB', nx, fox.face < 0); FOX.move(nx, g(nx) - 0.03 + bob);
      if (abs(nx - tx) < 0.05) { if (fox.st === 3) { fox.st = 4; fox.t = 0; } else { fox.st = 5; fox.t = 0; fset('fxDive', FOX2X, true); sfx(S, 'du_yip', FOX2X, 0.6); SPR.emit(FOX2X, g(FOX2X) + 0.1, { n: 8, name: 'spray', spread: 0.3, up: 1.8, vs: 1.6, grav: -4, size: 0.14, life: 0.8, alpha: 0.8 }); } }
    } else if (fox.st === 5) { if (fox.t > 0.55) { FOX.hide(); FXL.s.look(foxSh, 0); } if (fox.t > 2.6) { fox.st = 6; fox.t = 0; fset('fxPeek', FOX2X, true); } }   // gone: Moss sniffs at the hole... then its ears come up again, out of reach
    else if (fox.st === 6) { if (fox.t > 2.8) { fox.st = 7; FOX.hide(); } }

    // ---- the caravan
    const near = !CV.far;
    const lead = camels[0];
    const pv = Math.max(0, S.vel || 0);
    // come in beside or ahead of it (a chapter started in the middle): it is a little way on, not where we stand
    if (CV.st === 'wait' && !CV.placed) { CV.placed = true; if (S.px > 44 && S.px < 62) for (const o of camels) o.x = S.px + 12 - o.k * 3.75; }
    if (CV.st === 'wait') { if (lead.x - S.px < 15) { GL.set('gWave'); } if (lead.x - S.px < 10.5 + pv * 0.8) { CV.st = 'walk'; GL.set('gKite'); KT.on = true; } }
    let want = 0;
    if (CV.st === 'walk') { const gp = camels[2].x - S.px; want = gp < 2.6 ? Math.max(2.2, pv + 0.9) : gp < 3.3 ? Math.max(1.6, pv + 0.15) : gp < 7 ? Math.max(1.05, pv * 0.7) : gp < 9.5 ? 0.4 : 0; }   // the caravan keeps a few steps ahead of us (its last camel 3-7 m in front), waits if we fall behind: we walk behind it, never across it
    if (CV.st === 'leave') want = Math.max(3.4, pv + 1.0);   // the camels smell the water and hurry on ahead
    if (CV.halt > 0) { CV.halt -= dt; want = 0; }
    if (CV.st === 'walk' && LM.st === 0 && camels[2].x > LAMPX) { LM.st = 1; LM.t = 0; }
    if (CV.st === 'walk' && LM.st >= 1 && LM.st <= 3 && (camels[2].x > LAMPX + 3.4 || LM.st === 3)) CV.st = 'hold';
    if (CV.st === 'walk' && KT.st === 'fly' && KT.on && camels[1].x > PALMX + 7.2) { camels[1].snT = 0;   // the whole caravan has passed the palm: it stands clear behind the last camel
      KT.st = 'snag'; KT.t = 0; CV.st = 'hold2'; GL.set('gSit'); notice(S, PALMX, 3, 2); }
    for (const o of camels) {
      o.v = lerp(o.v, want, ease(dt, want > 2.1 ? 3.6 : 2.2)); if (o.v < 0.02 && want === 0) o.v = 0;
      if (near) {
        const tx = o.k ? camels[o.k - 1].x - 3.75 * (o.k === 2 ? 0.97 : 1) : null;
        if (o.k) o.x += Math.max(0, Math.min(o.v * dt * 1.15, tx - o.x)); else o.x += o.v * dt;
      }
      if (o.v > 0.05) { o.ph = (o.ph + o.v * dt / (o.m.stride * o.s)) % 1; o.clip = 'walk'; o.fi = Math.floor(o.ph * o.m.clips.walk) % o.m.clips.walk; }
      else if (o.snT >= 0) { o.snT += dt; o.clip = 'snort'; o.fi = Math.min(o.m.clips.snort - 1, Math.floor(o.snT * 11)); if (o.snT > 1.35) o.snT = -1;
        if (o.snT > 0.45 && !o.puffed) { o.puffed = true; sfx(S, 'du_snort', o.x, 0.9); const n = pt(o, 'nose', o.x, g(o.x), o.s); W.puff(n[0], n[1], { n: 6, size: 0.2, grow: 2.5, up: 0.2, vx: 1.0, spread: 0.4, life: 1.1, alpha: 0.3, grav: -0.2, z: ZC + 0.3 }); } }
      else { o.it += dt; o.clip = 'idle'; o.fi = Math.floor(o.it * 7) % o.m.clips.idle; }
      const nm = CF[o.M][o.clip][o.fi], f = W.F(nm);
      if (near) {
        const e = 1.2, sl = (g(o.x + e) - g(o.x - e)) / (2 * e), rot = Math.atan(sl) * 0.7, y = g(o.x) - 0.03;
        CNL.s.frame(o.i, f, false); CNL.s.move(o.i, o.x, y); CNL.s.rot(o.i, rot); CNL.s.move(o.sh, o.x, g(o.x) + 0.02);
        o.wy = y; o.rot = rot;
      } else {
        const y = PY + 0.22, fa = sstep(98.7, 99.0, o.x); CFL.s.look(o.fi2, fa); CFL.s.look(o.fsh, 0.4 * fa); CFR.s.look(o.fr, 0.36 * fa * wetK(o.x, 1.8)); CFL.s.look(o.flamp.i, fa); CFL.s.look(o.flamp.g, 0.55 * fa); CFR.s.look(o.flamp.r, 0.42 * fa * wetK(o.x, 0.4)); CFL.s.frame(o.fi2, f, false); CFL.s.move(o.fi2, o.x, y); CFR.s.frame(o.fr, f, false); CFR.s.move(o.fr, o.x, PY - 0.02);
        CFL.s.move(o.fsh, o.x, y + 0.01); o.wy = y; o.rot = 0;
      }
      // the lantern on its hook (or lying in the sand)
      const hk = pt(o, 'hook', o.x, o.wy, o.s), L = o.lamp;
      if (near) {
        if (L.st === 'hung') { const vx = (hk[0] - (L.hx || hk[0])) / Math.max(dt, 1e-3); L.sw.kick(-(vx - (L.hvx || 0)) * 0.04); L.hvx = vx; L.hx = hk[0]; PPL.s.move(L.i, hk[0], hk[1] + 0.02); PPL.s.move(L.g, hk[0], hk[1] - 0.24); L.light.x = hk[0]; L.light.y = hk[1] - 0.25; L.light.z = ZC + 0.3; }
      } else {
        const F2 = o.flamp; CFL.s.move(F2.i, hk[0], hk[1] + 0.02); CFL.s.move(F2.g, hk[0], hk[1] - 0.24); CFR.s.move(F2.r, hk[0], 2 * PY - (hk[1] - 0.24) - 0.05);
        CFL.s.rot(F2.i, 0.06 * sin(T * 1.7 + o.k)); F2.light.x = hk[0]; F2.light.y = hk[1]; F2.light.i = 0.5 * sstep(98.6, 99.6, o.x);
      }
      if (o.girl) { const st = pt(o, 'seat', o.x, o.wy, o.s); if (near) { GL.move(st[0] + 0.05, st[1] - 0.16, ZC + 0.04); } }
    }
    // the lantern slips: drops into the sand, still burning; the caravan stops for it
    { const c = camels[2], Lp = c.lamp;
      if (LM.st === 1) { LM.t += dt; if (LM.t > 0.6 && Lp.st === 'hung') { Lp.st = 'fall'; LM.x = Lp.hx; LM.y = Lp.light.y + 0.25; Lp.vy = 0.6; Lp.vx = -1.3; Lp.rv = -2.4; Lp.rot = 0; notice(S, LM.x, 3, 2); GL.set('gSit'); }
        if (Lp.st === 'fall') { Lp.vy -= 9.8 * dt; LM.x += Lp.vx * dt; LM.y += Lp.vy * dt; Lp.rot += Lp.rv * dt; const gy = g(LM.x) + 0.12; if (LM.y < gy) { LM.y = gy; Lp.st = 'down'; LM.st = 2; LM.roll = 0.7; Lp.rot = 1.35; sfx(S, 'du_lamp', LM.x, 0.9); SPR.emit(LM.x, gy, { n: 5, name: 'spray', spread: 0.3, up: 1.0, vs: 1.2, grav: -4, size: 0.1, life: 0.6, alpha: 0.6 }); }
          PPL.s.move(Lp.i, LM.x, LM.y + 0.2, ZC + 0.6); PPL.s.rot(Lp.i, Lp.rot); PPL.s.move(Lp.g, LM.x, LM.y, ZC + 0.6); Lp.light.x = LM.x; Lp.light.y = LM.y; Lp.light.z = ZC + 0.6; } }
      if (LM.st === 2 && LM.roll > 0) { const st = Math.min(dt, LM.roll); LM.roll -= st; LM.x -= 2.1 * st * (LM.roll / 0.7 + 0.2); }   // it rolls back a little way on the sand, out from under the camel
      if (LM.st === 2) { PPL.s.move(Lp.i, LM.x + 0.2, LM.y + 0.03, ZC + 0.6); PPL.s.rot(Lp.i, 1.35 + 0.02 * sin(T * 3)); PPL.s.move(Lp.g, LM.x, LM.y, ZC + 0.6); 
        // walked on past it: the caravan moves off ahead of us and the lantern stays burning in the sand
        if (S.px > LM.x + 2.1 && S.vel > 0.2) { LM.st = 5; if (CV.st === 'hold') CV.st = 'walk'; for (const o of camels) o.v = Math.max(o.v, Math.min(pv, 2)); GL.set('gKite'); } }
      if (LM.st === 3 && !LM.auto) { LM.t += dt; const hk = pt(c, 'hook', c.x, c.wy, c.s), hd = handW(S), stand = hk[0] - 0.42; let lx = hd[0], ly = hd[1], rot = 0, lz = ZC + 2.7;
        S.busy = Math.max(S.busy || 0, 0.2); S.busyX = hk[0] + 1.5;
        if (!LM.ph) { const k = sstep(0.25, 0.75, LM.t); lx = lerp(LM.x + 0.2, hd[0], k); ly = lerp(LM.y + 0.03, hd[1], k); rot = lerp(1.35, 0, k); lz = ZC + 0.6 + 2.1 * k; if (LM.t > 0.95) { LM.ph = 1; LM.t1 = 0; if (D.mode !== 'camel') moss('camel'); } }   // picked up from the sand; Moss goes ahead to the camel
        else if (LM.ph === 1) { LM.t1 += dt; S.auto = stand > S.px ? 1 : -1; if (Math.abs(stand - S.px) < 0.12 || LM.t1 > 4) { S.auto = 0; S.vel = 0; LM.ph = 2; LM.t2 = 0; } }   // carried to the camel
        else { LM.t2 += dt; W.camIn = { reachUp: 1 }; S.facing = 1; const k = sstep(0.5, 0.75, LM.t2), uw = (W.camper && W.camper.upW) || sstep(0, 0.4, LM.t2), ux = lerp(hd[0], S.px + 0.3, uw), uy = lerp(hd[1], S.py + 1.9, uw); lx = lerp(ux, hk[0], k); ly = lerp(uy, hk[1], k); lz = lerp(ZC + 2.7, ZC + 0.02, k);   // reached up and hung
          if (LM.t2 > 0.75 && Lp.st !== 'hung') { Lp.st = 'hung'; Lp.hx = hk[0]; Lp.sw.kick(1.8); sfx(S, 'du_lamp', hk[0], 0.5); }
          if (LM.t2 > 1.3) { W.camIn = null; LM.st = 4; LM.t = 0; GL.set('gWave'); } }
        const inHand = LM.ph >= 1 && !(LM.ph === 2 && LM.t2 > 0.62);
        HL.s.look(hlI, inHand && Lp.st !== 'hung' ? 1 : 0); HL.s.look(hlG, inHand && Lp.st !== 'hung' ? 0.3 : 0); if (inHand) { HL.s.move(hlI, lx, ly); HL.s.move(hlG, lx, ly - 0.25); HL.s.rot(hlI, 0.05 * sin(T * 4)); }
        PPL.s.look(Lp.i, inHand ? 0 : 1); PPL.s.look(Lp.g, inHand ? 0 : 0.32);
        if (Lp.st !== 'hung') { PPL.s.move(Lp.i, lx, ly, lz); PPL.s.rot(Lp.i, rot); PPL.s.move(Lp.g, lx, ly - 0.25, lz); Lp.light.x = lx; Lp.light.y = ly - 0.25; Lp.light.z = lz; } }
      // hung: the camel snorts at Moss, then the caravan sets off; we wait for the last camel to draw ahead and fall in behind it
      if (LM.st === 4) { LM.t += dt; if (((LM.t > 1.9 && (c.snT < 0 || LM.t > 3.6)) || S.px > c.x + 0.4 || pv > 0.4) && CV.st === 'hold') { CV.st = 'walk'; GL.set('gKite'); }
        if (!LM.clear) { if (c.x - S.px > 1.75 || LM.t > 6) LM.clear = true; else { S.busy = Math.max(S.busy || 0, 0.12); S.busyX = c.x + 1.5; S.facing = 1; } } } }
    // the kite: rides the wind on its string, snags in the palm, is shaken free and flies up into the stars
    { KT.t += dt; const hd = handOf(); let tx, ty;
      if (KT.st === 'fly' || KT.st === 'free') { const L2 = KT.st === 'free' ? lerp(5.2, 11, sstep(0.6, 4, KT.t)) : 5.2; tx = hd[0] + L2 * 0.46 + sin(T * 0.7) * 0.5; ty = hd[1] + L2 * 0.74 + sin(T * 1.3) * 0.3 + sin(T * 3.1) * 0.1; }
      else { const c = crownAt(0.68, 0.7); tx = c[0]; ty = c[1]; }
      if (KT.st === 'shake' && KT.t > 0.15) { if (!KS.k) { KS.k = 1; palmS.kick(1.9); sfx(S, 'du_palm', PALMX, 0.9); const c0 = crownAt(0.5, 0.66); FALL.emit(c0[0], c0[1], { n: 5, name: 'dateC', spread: 1.6, sy: 0.6, up: 0.4, vs: 1.4, grav: -9, size: 0.34, life: 1.1, alpha: 1, spin: 6, drag: 0.2 }); FALL.emit(c0[0], c0[1] + 0.6, { n: 6, name: 'frondC', spread: 3.0, sy: 1.0, up: 0.6, vs: 1.6, grav: -1.4, size: 0.55, life: 2.6, alpha: 0.95, spin: 2.5, drag: 1.4, wob: 0.8, wind: 0.6 }); W.puff(PALMX, pgy + PH * 0.7, { n: 6, size: 0.4, grow: 1, up: -0.4, spread: 2.5, life: 1.4, alpha: 0.18, grav: -0.5, z: PZ + 0.3 }); } if (KT.t > 1.1) { KT.st = 'free'; KT.t = 0; GL.set('gCheer'); sfx(S, 'du_cheer', GL.x, 0.85); notice(S, tx, 3, 0); } }
      if (KT.st === 'fly' && KT.on && !CV.far && S.px > PALMX + 3) { KT.st = 'snag'; CV.st = 'hold2'; GL.set('gSit'); }   // walked on past the palm before the kite ever reached it: it snags and is shaken free by a gust all the same, so the caravan goes on
      if ((KT.st === 'snag' || KT.st === 'call') && S.px > PALMX + 1.1) { KT.st = 'shake'; KT.t = 0.45; KS.k = 0; KT.auto = true; }   // walked on: a gust shakes it free anyway
      if (KT.st === 'free' && (KT.t > 2.6 || KT.auto || S.px > PALMX + 1.1) && CV.st === 'hold2') { CV.st = 'leave'; GL.set('gWave'); }
      if (KT.st === 'free' && KT.t > 5.5 && GL.cur === 'gWave') GL.set('gKite');
      if (KT.st === 'call' && D.mode !== 'palm' && KT.t > 1) { KT.st = 'snag'; KT.t = 0; }
      const stuck = KT.st === 'snag' || KT.st === 'call'; KT.x = lerp(KT.x, tx, ease(dt, stuck ? 3 : 2.4)); KT.y = lerp(KT.y, ty, ease(dt, stuck ? 3 : 2.4));
      const on = KT.on && near, ka = on ? 1 : 0, wob = stuck ? 0.5 + 0.15 * sin(T * 9) : 0.25 * sin(T * 1.9) + 0.1 * sin(T * 5.3);
      PPL.s.move(KT.i, KT.x, KT.y, ZC + 0.05); PPL.s.rot(KT.i, wob); PPL.s.look(KT.i, ka * (KT.st === 'free' ? 1 - sstep(4, 7, KT.t) * 0.3 : 1));
      // the string: from where it is held to the knot of the bridle on the kite's face, with a slight sag (slack when it is caught)
      const a = tieOf(), kx = KT.x + 0.0975 * cos(wob) - 0.08 * sin(wob), ky = KT.y + 0.0975 * sin(wob) + 0.08 * cos(wob), ln = Math.hypot(kx - a[0], ky - a[1]);
      const sag = ln * (stuck ? 0.12 : 0.062 + 0.012 * sin(T * 0.9)), N = KSEG.length, px = 2 * (cam.position.z - ZC) * Math.tan(cam.fov * Math.PI / 360) / 720;
      for (let k = 0; k < N; k++) { const u0 = k / N, u1 = (k + 1.06) / N, yy = (u) => lerp(a[1], ky, u) - sag * 4 * u * (1 - u), x0 = lerp(a[0], kx, u0), x1 = lerp(a[0], kx, u1), y0 = yy(u0), y1 = yy(u1);
        KSL.s.move(KSEG[k], x0, y0, ZC + 0.07); KSL.s.size(KSEG[k], Math.max(0.016, px * 1.5), Math.hypot(x1 - x0, y1 - y0)); KSL.s.rot(KSEG[k], Math.atan2(y1 - y0, x1 - x0) - Math.PI / 2); KSL.s.look(KSEG[k], ka * 0.68 * (KT.st === 'free' ? 1 - sstep(4, 7, KT.t) * 0.3 : 1)); }
      if (KS.k && KT.st !== 'shake') KS.k = 0; }
    // the caravan goes on ahead round the pool; it is next seen along the far shore, lanterns and all, in the water too
    const halfW = (cam.position.z - ZC) * Math.tan(cam.fov * Math.PI / 360) * cam.aspect;
    if (near && CV.st === 'leave' && camels[2].x - 2 > cam.position.x + halfW + 0.5) {
      CV.far = true; CV.st = 'far'; KT.on = false; GL.hide();
      for (const o of camels) { CNL.s.look(o.i, 0); CNL.s.look(o.sh, 0); PPL.s.look(o.lamp.i, 0); PPL.s.look(o.lamp.g, 0); o.lamp.light.i = 0; o.x = 96 - o.k * 3.9; o.v = 0;
        CFL.s.look(o.fi2, 0.92); CFL.s.look(o.fsh, 0.4); CFR.s.look(o.fr, 0.36); CFL.s.look(o.flamp.i, 1); CFL.s.look(o.flamp.g, 0.55); CFR.s.look(o.flamp.r, 0.42); }
    }
    if (CV.far) { const lead2 = camels[0], go = S.px > 99 && lead2.x < 134;   // round the far shore: a brisk walk until the line is in view over the water, then slow, and a halt by the far palms
      for (const o of camels) { const tgt = go ? (lead2.x > 114 ? 0.9 : 1.9) : 0; o.v = lerp(o.v, tgt, ease(dt, 1.5)); if (o.v < 0.02 && !go) o.v = 0; o.x += o.v * dt; } }
    // ---- the second fennec: drinking at the water's edge when we come; nose to nose with Moss; then off along the shore
    fox2.t += dt;
    if (fox2.st === 0) { FOX2.set('fxRunB'); if (S.px > NOSEX - 9) { fox2.st = 1; fox2.t = 0; } }
    else if (fox2.st === 1) { FOX2.set(sin(fox2.t * 0.9) > 0.85 ? 'fxAlert' : 'fxRunB'); if (S.px > NOSEX + 7) { fox2.st = 4; fox2.t = 0; } }
    else if (fox2.st === 2) { if (!fox2.yip && D.at) { fox2.yip = true; sfx(S, 'du_yip', fox2.x, 0.6); } FOX2.set('fxAlert'); if (D.at && D.t - D.at > 0.4) { fox2.st = 3; fox2.t = 0; } else if (D.mode !== 'hello' && fox2.t > 0.5) { fox2.st = 4; fox2.t = 0; } }
    else if (fox2.st === 3) { FOX2.set(fox2.t > 1.9 && fox2.t < 3.0 ? 'fxBow' : fox2.t >= 3.0 ? 'fxSit' : 'fxAlert'); if (fox2.t > 4.4) { fox2.st = 4; fox2.t = 0; } }
    else if (fox2.st === 4) { const nx = fox2.x + dt * 4.2; fox2.x = nx; FOX2.move(nx, g(nx) - 0.03 + abs(sin(fox2.t * 11)) * 0.1, -3.3, false); FOX2.set(((fox2.t * 8.5) | 0) % 2 ? 'fxRunA' : 'fxRunB');
      if (fox2.t > 2.2) FOX2.look(Math.max(0, 1 - (fox2.t - 2.2) / 0.5));
      FX2.s.move(fox2.sh, nx, g(nx) + 0.015); FX2.s.look(fox2.sh, 0.35 * Math.max(0, 1 - (fox2.t - 2.2) / 0.5));
      if (fox2.t > 2.8) { fox2.st = 5; FOX2.hide(); FX2.s.look(fox2.sh, 0); } }
    // ---- the old man's tea: he pours as we come, holds a glass out, a hand on his heart when it is taken
    TEA.t += dt;
    if (TEA.st === 0) { OM.set(S.px > OMX - 11 ? 'omPour' : 'omSip'); if (S.px > OMX - 11 && !TEA.poured) { TEA.poured = true; sfx(S, 'du_pour', OMX, 0.4); } if (S.px > OMX - 6.5 && TEA.t > 0) { TEA.st = 1; TEA.t = 0; } }
    else if (TEA.st === 1) { if (!S.ending && S.px > OMX - 2.2 && S.px < OMX + 0.4) S.idle = 0;   // (while the glass is held out to us, standing still never starts the walk to the seat)
      OM.set('omOffer'); if (S.ending || S.px > OMX + 0.4) { TEA.st = 3; TEA.t = 0; } }
    else if (TEA.st === 2) {   // the glass goes from his hand to ours, he puts a hand on his heart; we carry it on to the fire
      const hd = handW(S), u = sstep(0.1, 0.65, TEA.t), gx = TEA.t < 0.65 ? lerp(TEA.g0[0], hd[0], u) : hd[0], gy = TEA.t < 0.65 ? lerp(TEA.g0[1], hd[1], u) + sin(u * Math.PI) * 0.05 : hd[1];
      OL.s.move(GLS, gx, gy + 0.03, 0.3); OL.s.look(GLS, 1); OM.set('omBow');
      if (TEA.t > 2.4) { TEA.st = 3; TEA.t = 0; OL.s.look(GLS, 0); } }
    else { if (!TEA.turned) { TEA.turned = true; OM.move(OMX, g(OMX) - 0.04, undefined, false); } OM.set(S.sitting && S.seatT > 6 && sin(T * 0.4) > 0.6 ? 'omPour' : 'omSip'); }
    lastT = T;
  });
  // the palm's crown, on a spring (life.js hung() drives a sprite; this one drives a warp bone)
  function hungSpring(W2, set, o) { const h = { a: 0, v: 0, k: o.k, c: o.c, wind: o.wind, ph: 1.3 }; h.kick = (v) => { h.v += v; }; W2.ticks.push((S, dt, T) => { const st = Math.min(dt, 0.033); h.v += (-h.k * h.a - h.c * h.v) * st; h.a += h.v * st; set(h.a + h.wind * sin(T * 0.9 + h.ph) * (0.6 + 0.4 * sin(T * 0.31))); }); return h; }
}
