;(function(){try{if(typeof window==='undefined')return;window.__nexoraSrc=window.__nexoraSrc||{q:[],reg:function(c,g,s,n){this.q.push(['reg',c,g,s,n]);},regObj:function(g,n){this.q.push(['obj',g,n]);},block:function(){return false;}};window.__nexoraSrcBlock=function(c){try{return !!(window.__nexoraSrc&&window.__nexoraSrc.block&&window.__nexoraSrc.block(c));}catch(e){return false;}};window.__nexoraSpeedMul=window.__nexoraSpeedMul||function(v){try{if(window.__nexoraSrcBlock('speed')&&typeof v==='number'&&isFinite(v)&&v>0&&v<1000){window.__nexoraSpeedMulAt=Date.now();return v*((window.__NEXORA_MOD_CONFIG__||{}).speedMultiplier||1.5);}}catch(e){}return v;};}catch(e){}})();
// Chapter: Snow Market (market). Christmas Eve in the mountains, blue dusk going into a snowy night.
// The first part is ridden: a horse-drawn wooden sleigh (brass bells, a lantern, an old driver in a fur hat) through a snowy fir
// forest, out of the trees onto a crest where the whole village lies below and its lights come on street by street as the church bell
// rings and the snow starts to fall, then down the hill into the village. The second part is walked: the Christmas market (stalls,
// string lights, a carousel, the tree, chestnuts and cocoa) and the frozen pond with its skaters.
// The horse is a Tripo model rigged and rendered in Blender (artgen/bl_market_horse.py): trot / walk / idle / eat / chew / nod frames
// packed into art/market/horse.png with its harness points (manifest.horse). Everything else is painted (artgen/cut_market.py).
// Warm moments: cocoa from the driver on the ride; an apple for the horse; the gingerbread string that falls off a stall (Moss gets a
// biscuit); a little girl's scarf that blows out onto the ice. Moss's own: he slides helplessly on the pond.
// Engine hooks (all from this file, gated on this chapter): def.boat is a getter (the sleigh is ridden as a boat-mode vehicle: the
// camper seated IN it as a passenger, Moss in its back compartment with him), W.boatPrep / W.toBoat (world.js), def.boatDrive (the horse pulls),
// def.boatY / boatPitch (the sleigh on the snow, tilted with the hill), def.boatCamG (the camera follows the ground while riding),
// W.camIn, W.dogCtl, W.dogIn. The village's lights come on through the shared world-space reveal mask U.uThaw (sprite modes 11 / 12),
// reset when the chapter is left.
import * as PT from './paint.js';
import { U } from './gfx.js';
import { audio } from './audio.js';
import { bokeh } from './kit.js';
import { touch, notice, Pool, hung } from './life.js';
const { v3 } = PT;
const sin = Math.sin, cos = Math.cos, abs = Math.abs, PI = Math.PI, clamp = (v, a, b) => (v < a ? a : v > b ? b : v), lerp = (a, b, t) => a + (b - a) * t;
const sm = (t) => t * t * (3 - 2 * t), sstep = (a, b, x) => sm(clamp((x - a) / (b - a), 0, 1)), ease = (dt, r) => 1 - Math.exp(-dt * r), frac = (x) => x - Math.floor(x);
const smoother = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * t * (t * (t * 6 - 15) + 10); };

// ------------------------------------------------------------------ the layout (metres along the road)
const LEN = 280, START = 6, CREST = 92, HALT = 158, PX0 = 222, PX1 = 258, END = 268;
const DROP = 6.0, GY = 0.9 - DROP, ZI = -9.2;                    // the street lies this far below the crest
const zF = -4.2;                                      // the walked floor's back edge
// the sleigh painting (art/market/sleigh.png, 2400 x 988): SW metres long, runners on the snow at its foot
const SW = 3.9, SH = SW * 988 / 2400, HSC = 1.1;
// the seats: the camper in the high-backed rear seat; the driver up ON the red-cushioned box in the middle (his hips on the cushion, his
// boots down in the front footwell behind the near side; see DSU/DSH), alone; Moss in the back compartment with the camper, sitting on its
// floor just ahead of the curled armrest, the side wall in front of his body, his head and scarf over the dip in the rim
// (owner v2.2, 2026-11-29: Moss sat on a level below the hull's bottom edge, so his paws showed in the gap over the runners and he read as
// walking on the snow; dogY now keeps his paws above that edge: the hull's body starts 0.192 of its height over the runners' foot)
const HULL = { name: 'sleigh', w: SW, top: SH - 0.02, dx: 0, lift: 0, root: 0, passenger: true, seatDX: 0.08, seatDY: 0.84, dogX: -0.71, dogY: 0.37,
  // its near side: everything above this line is cut away (the rear seat's rim, the scroll, the driver's box, the footwell, the dash);
  // the swan-neck front and the outer edge of the high back stay whole
  // (owner 2026-11-28: the high back's outer edge is behind the camper too: whole, it covered his pack and he sat behind the seat)
  // (r21: the box is cut at its red cushion's top, 0.303: the thin see-through lid painted over it lay across the driver's coat as a pink haze)
  line: [[0, 0.6], [0.02, 0.45], [0.04, 0.3], [0.05, 0.27], [0.1, 0.27], [0.15, 0.29], [0.27, 0.31], [0.3, 0.335], [0.33, 0.44], [0.36, 0.5], [0.4, 0.52], [0.44, 0.5], [0.462, 0.32], [0.478, 0.303], [0.62, 0.303], [0.636, 0.36], [0.66, 0.46], [0.7, 0.52], [0.74, 0.51], [0.77, 0.42], [0.79, 0.33], [0.805, 0.28], [0.815, 0], [1, 0]] };
// the driver's seat: the top of the box's red cushion (fractions of the painting: u along it, its height over the runners' foot),
// the seat point under his hips in his paintings (DVS, up the painting; 30% in from his back), and where his hands' reins start
// relative to that point (DVR, m below the old reference: the reins leave the painting where they always did)
// (owner v3.2, 2026-11-30: at 0.565 / 0.69 his near knee rose over the box's front edge and he looked perched on it: moved back and down
// into the cushion, his knees now stay behind the box's near face)
const DSU = 0.525, DSH = 0.625, DVS = 0.3, DVR = 0.0911;
// where the two rein strands leave each driver painting (fractions of its height, upper and lower strand, measured at 96.5% of its width)
const RX = [[0.470, 0.368], [0.529, 0.384], [0.463, 0.365], [0.521, 0.442], [0.523, 0.450], [0.438, 0.364], [0.460, 0.384], [0.461, 0.384], [0.367, 0.367], [0.523, 0.444], [0.520, 0.439]];
const DOGB = 0.03;   // Moss's lift as he shifts forward at the bells (m)
const HDX = 3.45, AB = HALT + 6.6, RVX = HALT + 12.55;   // AB: the apple bucket by the horse's head                                      // the horse's body origin, ahead of the sleigh's reference point
const TROT = 3.4, WALKV = 1.5;

// the climb out of the sleigh at the stop: while it lasts, the floor under the camper is the sleigh's (inside, then up onto the dip in its
// side, then down to the snow in front); everything else on the ground never comes near this stretch
// (one step up onto the dip and straight down off the side: no walk along the rim; critS5)
const climbY = (x) => (x < HALT - 2.2 || x > HALT - 0.34 ? 0 : x < HALT - 0.8 ? 0.42 : x < HALT - 0.66 ? lerp(0.42, 0.84, sm((x - HALT + 0.8) / 0.14)) : lerp(0.84, 0, sm((x - HALT + 0.66) / 0.32)));
export function marketGround(x) {
  if (V.cl) return marketGround0(x) + climbY(x);
  return marketGround0(x);
}
function marketGround0(x) {
  const flat = Math.max(sstep(84, 96, x), sstep(PX0 - 5, PX0 - 1, x) * (1 - sstep(PX1 + 1, PX1 + 5, x)));
  const roll = (0.22 * sin(x * 0.07) + 0.12 * sin(x * 0.19 + 1)) * (1 - sstep(84, 96, x)) + 0.1 * sin(x * 0.11) * sstep(150, 160, x);
  return roll * (1 - flat * (x > 150 ? 1 : 0)) + 0.9 * sstep(66, 92, x) - DROP * smoother(98, 154, x);
}
const g = marketGround;
const slopeAt = (x, e = 1.2) => (g(x + e) - g(x - e)) / (2 * e);
// the pond's ice: a second floor over the snow; its far shore curves down to the near one at both ends
const pondFn = (x) => (x < PX0 - 1.0 || x > PX1 + 1.0 ? -30 : x < PX0 ? lerp(GY - 7, GY, sm(x - PX0 + 1)) : x > PX1 ? lerp(GY - 7, GY, sm(PX1 + 1 - x)) : GY);   // (each end is the pond's near-to-far shore: nearly upright on screen, dressed with drifts)
const onIce = (x) => x > PX0 + 0.4 && x < PX1 - 0.4;

// ------------------------------------------------------------------ state the def's hooks read
const V = { boat: true, W: null, lead: 1.4, pitch: 0, sig: 0, sigT: 0, bump: 0, ph: 0, halted: false };
function boatY(x) { return g(x) - 0.03 + V.bump; }
function marketCam(x) {
  const asp = V.W && V.W.gfx ? V.W.gfx.cam.aspect : 1.7, tall = asp < 1;
  if (V.boat) {
    // (a phone, all the way: no lead, the frame placed by dx: the sleigh and the horse whole in it, and at the crest the riders at the left
    // with the church and the village to their right)
    if (V.sig > 0 && V.sig < 3) { const k = sstep(1.5, 10, V.sigT); return tall ? { zoom: 2.4 - k * 0.1, lift: 0.85 - k * 0.15, dx: 7.15 } : { zoom: 1.34 - k * 0.24, lift: 2.1 - k * 0.5 }; }   // (a phone: pulled back and over toward the church, so the bell, the tree and the square are in the frame)
    if (V.bellsT > 0 || (tall && V.bellsCam)) return tall ? { zoom: 0.56, lift: 0.3, dx: 0.9 } : { zoom: 0.45, lift: 0.25 };   // (a phone holds the push-in a little longer: the zoom takes a second to come in)   // the bells: a push in on the sleigh for a moment   // the crest: the whole valley below, then a slow push toward it as the lights spread
    if (tall) return { zoom: x < 14 ? 1.04 : x > HALT - 10 ? 1.08 : x > CREST + 6 ? 1.12 : 1.02, lift: 0.6, dx: 2.75 };
    if (x < 14) return { zoom: 0.8, lift: 0.7 };
    if (x > HALT - 10) return { zoom: 0.9, lift: 0.55 };
    if (x > CREST + 6) return { zoom: 1.02, lift: 0.9 };
    return { zoom: 0.74, lift: 0.5 };
  }
  if (tall && V.apple) return { zoom: 0.64, lift: 0.45, dx: -1.15 };   // (a phone at the apple: the horse stands behind him, to the left; its head and body in the frame)
  if (tall) return { zoom: x > PX0 - 4 && x < PX1 + 2 ? 0.74 : 0.66, lift: 0.45, dx: V.msDx || 0 };   // a phone on foot: closer, the people larger, less empty snow
  if (x > PX0 - 4 && x < PX1 + 2) return { zoom: 1.08, lift: 0.75 };   // the pond: skaters behind, the far shore
  if (x > 194 && x < 206) return { zoom: 1.1, lift: 1.0 };              // the carousel and the tree
  if (x > 170 && x < 183) return { zoom: 0.86, lift: 0.45 };            // the gingerbread stall: close on the old woman and the string
  if (x > HALT - 2 && x < HALT + 10) return { zoom: 0.9, lift: 0.45 };  // the horse and the apple
  return { zoom: 1.0, lift: 0.6 };
}

// the horse pulls: held, it trots (a careful walk down the hill); let go, the driver reins in. At the crest he stops for the view
function boatDrive(S, W, dt, want) {
  let tgt = want > 0 ? TROT : 0;
  if (S.px > CREST + 4) tgt = Math.min(tgt, lerp(TROT, 1.55, sstep(CREST + 4, CREST + 10, S.px)));   // down the hill at a careful walk
  if (S.px > HALT - 10) tgt = Math.min(tgt, Math.max(0.45, 1.55 * (HALT - S.px) / 8));                  // and in to the trough, slowing
  if (S.px > HALT - 0.15) tgt = 0;
  if (V.sig === 1 || V.sig === 2) tgt = V.sigT < 11.5 ? 0 : tgt;
  if (V.sig === 0 && S.px > CREST - 9) tgt = Math.min(tgt, lerp(TROT, 0, sstep(CREST - 9, CREST - 1.5, S.px)));   // he slows to stop at the top
  if (V.cocoa) tgt = Math.min(tgt, 0.9);
  S.vel = lerp(S.vel, tgt, ease(dt, tgt > S.vel ? 0.85 : 1.25));
  // (SOFTLOCK fix, owner 2026-11-28: from a standstill near the trough or the crest the target is small and one frame's ease came to
  // under 0.02 m/s, which the walker zeroes every frame: the sleigh could never move off again. Held, it always gets going)
  if (tgt > 0 && S.vel < Math.min(tgt, 0.06)) S.vel = Math.min(tgt, 0.06);
  if (S.vel < 0.03 && tgt === 0) S.vel = 0;
}

// ------------------------------------------------------------------ painted figures: poses of one person, lined up by their feet
// h: metres of the first pose; the others keep their painted scale. A pose change: the new painting up first, then the old one down
function Fig(W, L, poses, h, x, y, o = {}) {
  const m0 = W.man.meta[poses[0]], ref = m0 ? m0.oh : 1;
  const hs = poses.map((n) => { const m = W.man.meta[n]; return m ? h * m.oh / ref : h; });
  const fl = !!o.flip;
  const f = { cur: 0, a: 1, x, y, z: L.z + (o.dz || 0), ids: [], w: poses.map((_, i) => (i ? 0 : 1)), ph: Math.random() * 6, live: o.live !== false, s: 1, rot: 0 };
  if (o.shadow !== false) f.sh = L.put('shadow', x, y + 0.015, 0.12, { w: Math.min(1.5, h * W.F(poses[0]).aspect * 0.75 * (o.shW || 1)), ay: 0.5, mode: 3, alpha: o.shA || 0.45, dz: o.dz });
  f.ax = poses.map((n) => { const m = W.man.meta[n], ft = m ? m.foot : 0.5; return fl ? 1 - ft : ft; });
  f.ids = poses.map((n, i) => L.put(n, x, y, hs[i], { ax: f.ax[i], ay: 0, flip: fl, root: o.root !== undefined ? o.root : 0.02, alpha: i ? 0 : 1, dz: o.dz, bright: o.bright || 1 }));
  f.hs = hs; f.L = L; f.nm = poses[0]; if (V.figs) V.figs.push(f);
  f.set = (i) => { f.cur = clamp(i, 0, poses.length - 1); };
  f.alpha = (a) => { f.a = a; for (let q = 0; q < f.ids.length; q++) L.s.look(f.ids[q], a * f.w[q]); if (f.sh !== undefined) L.s.look(f.sh, (o.shA || 0.45) * a); };
  f.move = (nx, ny, nz) => { f.x = nx; f.y = ny; if (nz !== undefined) f.z = nz; for (const id of f.ids) L.s.move(id, nx, ny, nz); if (f.sh !== undefined) L.s.move(f.sh, nx, ny + 0.015, nz !== undefined ? nz - 0.002 : undefined); };
  f.face = (flip) => { for (let q = 0; q < f.ids.length; q++) { L.s.frame(f.ids[q], W.F(poses[q]), flip); } };
  W.ticks.push((S, dt, T) => {
    let ch = false; const up = f.w[f.cur] >= 1;
    for (let q = 0; q < f.ids.length; q++) { const t = q === f.cur ? 1 : up ? 0 : f.w[q]; if (f.w[q] !== t) { f.w[q] = t > f.w[q] ? Math.min(1, f.w[q] + dt / (o.fade || 0.18)) : Math.max(0, f.w[q] - dt / (o.fade || 0.18)); ch = true; } }
    if (ch) for (let q = 0; q < f.ids.length; q++) L.s.look(f.ids[q], f.a * f.w[q]);
    // alive: a slow breath in the chest (the painting a hair taller), a little weight shift
    if (f.live && abs(f.x - S.camX) < 22) { const b = 1 + 0.007 * sin(T * 1.7 + f.ph); for (let q = 0; q < f.ids.length; q++) if (f.w[q] > 0) { L.s.size(f.ids[q], hs[q] * W.F(poses[q]).aspect * f.s, hs[q] * b * f.s); L.s.rot(f.ids[q], f.rot + 0.006 * sin(T * 0.6 + f.ph * 2)); } }
  });
  return f;
}

// the sleigh's screen box (V.sz, set each frame): szSpan gives the stretch of world x, at a background figure's depth and foot height,
// that lies inside it on screen (null when the feet there are not within the box's height: in front of the runners, or above its top)
function szSpan(x, y, z) {
  const Z = V.sz, gx = V.W && V.W.gfx; if (!Z || !gx || z > -0.2) return null;
  const p = gx.project(x, y, z), k = gx.project(x + 1, y, z)[0] - p[0]; if (!(k > 1e-6) || !(p[1] > Z.vb - 0.012 && p[1] < Z.vt)) return null;
  return [x + (Z.u0 - p[0]) / k, x + (Z.u1 - p[0]) / k];
}
// (test hook) every visible background figure standing inside the sleigh's screen box now: [name, x, z]
function szCheck(extra) {
  const out = [], hit = (nm, x, y, z, h) => { const sp = szSpan(x, y, z), hw = 0.22 * h; if (sp && x + hw > sp[0] && x - hw < sp[1]) out.push([nm, +x.toFixed(2), +z.toFixed(2)]); };
  for (const f of V.figs || []) if (f.a > 0.05 && f.w.some((w) => w > 0.05)) hit(f.nm, f.x, f.y, f.z, f.hs[f.cur] || 1.5);
  for (const e of extra || []) hit(...e);
  return out;
}

// ------------------------------------------------------------------ build
async function marketBuild(W) {
  const ZL = []; W.layer = function (z, o) { const L = Object.getPrototypeOf(this).layer.call(this, z, o); ZL.push(L); return L; };
  const R = W.R, rnd = (a, b) => a + R() * (b - a);
  Object.assign(V, { figs: [], sz: null, boat: true, W, lead: 1.4, pitch: 0, sig: 0, sigT: 0, bump: 0, ph: 0, halted: false, cocoa: false });
  W.camIn = null; W.dogIn = null;
  await W.loadArt('market');
  W.common();
  const F = (n) => W.F(n), asp = (n) => F(n).aspect;
  W.def('snowP', 32, 32, (c, w, h) => PT.softDot(c, w, h, '#ffffff', 0.95));
  W.def('breath', 48, 48, (c, w, h) => PT.softDot(c, w, h, '#eef3ff', 0.55));
  W.def('steam', 48, 48, (c, w, h) => PT.softDot(c, w, h, '#fff6ea', 0.5));
  W.def('spark', 32, 32, (c, w, h) => PT.softDot(c, w, h, '#ffe2a8', 1));
  // ---- atlas pages: 1 the forest, the land and the near snow; 2 people, animals, the driver; 3 the village's buildings and props;
  // 4 the village below (dark and lit); 5 the horse's frames
  for (const n of ['fa0', 'fa1', 'fa2', 'fa3', 'fa4']) W.art(n, 1000, { leaf: -0.12 });
  for (const n of ['fb0', 'fb1', 'fb3']) W.art(n, 420, { leaf: -0.15 });
  for (const n of ['fb2', 'fb4', 'fb5', 'fb6', 'fb7', 'fb8', 'fb9']) W.art(n, 360, { leaf: n === 'fb2' || n === 'fb4' || n === 'fb8' ? -0.25 : undefined });
  for (const n of ['tk0', 'tk1', 'tk2']) W.art(n, 1300, { page: 6 });
  // each giant trunk goes on up through a second length of its own bark (on a tall phone frame the painting's top edge showed):
  // cut from the bare top of the painting, feathered at both ends so it melts into the trunk it stands on and into the dusk
  for (const n of ['tk0', 'tk1', 'tk2']) { const im = W.imgs[n], k = 0.42, sh = Math.round(im.height * 0.3); W.def(n + 'up', Math.round(im.width * k), Math.round(sh * k * 1.4), (c, w, h) => { c.drawImage(im, 0, 0, im.width, sh, 0, 0, w, h); c.globalCompositeOperation = 'destination-in'; const gr = c.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(0.45, 'rgba(0,0,0,1)'); gr.addColorStop(0.9, 'rgba(0,0,0,1)'); gr.addColorStop(1, 'rgba(0,0,0,0.6)'); c.fillStyle = gr; c.fillRect(0, 0, w, h); }, 1, 6); }
  await W.breathe();
  for (const n of ['rg0', 'rg1', 'rg2', 'bn0', 'bn1', 'bn2', 'bn3']) W.art(n, 0, { page: 6, leaf: n === 'bn1' ? -0.2 : undefined });
  // the snow-bank strips with soft ends, so laid end to end they melt into each other (cut square, their ends showed as slab corners)
  for (const n of ['rg1', 'rg2']) { const im = W.imgs[n], w = im.width, h = im.height; W.def(n + 'f', w, h, (c, ww, hh) => { c.drawImage(im, 0, 0, ww, hh); c.globalCompositeOperation = 'destination-in'; const gr = c.createLinearGradient(0, 0, ww, 0); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(0.09, 'rgba(0,0,0,1)'); gr.addColorStop(0.91, 'rgba(0,0,0,1)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = gr; c.fillRect(0, 0, ww, hh); if (n === 'rg2') { const gv = c.createLinearGradient(0, 0, 0, hh); gv.addColorStop(0, 'rgba(0,0,0,0)'); gv.addColorStop(0.3, 'rgba(0,0,0,1)'); c.fillStyle = gv; c.fillRect(0, 0, ww, hh); } }, 1, 6); }   // (rg2's trees run into the painting's top edge: faded there too, or they end in a straight line that read as a pale box)
  for (const n of ['bn0', 'bn1', 'bn2', 'bn3']) { const im = W.imgs[n], k = 0.5, w = Math.round(im.width * k), h = Math.round(im.height * k); W.def(n + 'f', w, h, (c, ww, hh) => { c.drawImage(im, 0, 0, ww, hh); c.globalCompositeOperation = 'destination-in'; const gr = c.createLinearGradient(0, 0, ww, 0); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(0.14, 'rgba(0,0,0,1)'); gr.addColorStop(0.86, 'rgba(0,0,0,1)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = gr; c.fillRect(0, 0, ww, hh); const gv = c.createLinearGradient(0, 0, 0, hh); gv.addColorStop(0, 'rgba(0,0,0,1)'); gv.addColorStop(0.7, 'rgba(0,0,0,1)'); gv.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = gv; c.fillRect(0, 0, ww, hh); }, 1, 6); }
  for (const n of ['fg0', 'fg1', 'fg2']) W.art(n, 0, { scale: 0.45, as: n + 'b', leaf: -0.35 });
  // the hanging boughs with their top edge feathered away (a tall phone frame sees above where they are hung)
  for (const n of ['fg0', 'fg1', 'fg2']) { const im = W.imgs[n]; W.def(n + 'bt', im.width, im.height, (c, w, h) => { c.drawImage(im, 0, 0, w, h); c.globalCompositeOperation = 'destination-in'; const gr = c.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(0.35, 'rgba(0,0,0,1)'); c.fillStyle = gr; c.fillRect(0, 0, w, h); }, 0.45); }
  for (const n of ['fg3', 'fg4', 'fg5', 'fg6']) W.art(n, 0, { scale: 0.45, as: n + 'b', leaf: n === 'fg4' ? -0.6 : -0.3 });
  for (const n of ['pt0', 'pt1', 'pt2', 'pt3', 'pt5', 'pt6', 'pt7', 'pt8', 'pt9']) W.art(n, 0);
  // the runner and sled tracks with feathered ends (stamped end to end they read as one track, not a dashed line)
  for (const n of ['pt2', 'pt3']) { const im = W.imgs[n]; W.def(n + 'f', im.width, im.height, (c, w, h) => { c.drawImage(im, 0, 0, w, h); c.globalCompositeOperation = 'destination-in'; const gr = c.createLinearGradient(0, 0, w, 0); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(0.22, 'rgba(0,0,0,1)'); gr.addColorStop(0.78, 'rgba(0,0,0,1)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = gr; c.fillRect(0, 0, w, h); }); }
  ['xspS', 'xspU', 'xspD'].forEach((n) => W.art(n, 130));
  await W.breathe();
  const PEOPLE = ['dw0', 'dw2', 'dw5', 'dv0', 'dv1', 'dv2', 'dv3', 'dv4', 'dv5', 'dv6', 'dv7', 'pa0', 'pa1', 'pa2', 'pa3', 'pa4', 'pa5', 'pa6', 'pa7', 'pa8', 'pa9', 'kp0', 'kp1', 'kp2', 'kp3', 'kp4', 'kp5', 'kp6', 'kp7', 'kd0', 'kd1', 'kd2', 'kd3', 'kd4', 'kd5', 'kd6', 'kd7', 'sk0', 'sk1', 'sk2', 'sk3', 'sk4', 'sk5', 'sk6', 'sk7', 'sk9', 'sk10'];
  for (const n of PEOPLE) W.art(n, n.startsWith('dv') || n.startsWith('dw') ? 420 : 380, { page: 2 });
  for (const n of ['an0', 'an1', 'an2', 'an4', 'an5', 'an7', 'an8', 'an9']) W.art(n, 300, { page: 2 });
  for (const n of ['ch0', 'ch1', 'ch2', 'ch3']) W.art(n, 340, { page: 2 });
  for (const n of ['sc0', 'sc1', 'sc2', 'sc3', 'sc4']) W.art(n, 200, { page: 2 });
  for (const n of ['pr10', 'pr11', 'pr12', 'pr13', 'pr14']) W.art(n, 160, { page: 2 });
  for (const pg of [2, 3, 4]) { W.def('glowA', 128, 128, (c, w, h) => PT.glow(c, w, h, '#ffa850'), 1, pg); W.def('glow', 128, 128, (c, w, h) => PT.glow(c, w, h, '#ffd9a0'), 1, pg); W.def('spark', 32, 32, (c, w, h) => PT.softDot(c, w, h, '#ffe2a8', 1), 1, pg); }
  W.def('breath', 48, 48, (c, w, h) => PT.softDot(c, w, h, '#eef3ff', 0.55), 1, 2);
  await W.breathe();
  for (const n of ['hs0', 'hs1', 'hs2', 'hs3']) W.art(n, 900, { page: 3 });
  for (const n of ['st0', 'st1', 'st2', 'st3']) W.art(n, 640, { page: 3 });
  W.art('xtree', 1000, { page: 3, leaf: -0.08 }); W.art('carousel', 1000, { page: 3 });
  for (const n of ['pr0', 'pr1', 'pr2', 'pr3', 'pr4', 'pr5', 'pr6', 'pr7', 'pr8', 'pr9', 'pr15']) W.art(n, 340, { page: 3 });
  W.art('sleigh', 760, { page: 3 }); W.art('sleighIn', 760, { page: 3 });
  // the life added on the critic's enrich list (E1-E10): people and their things on page 2, animals, festoons and the soft foreground on page 4
  // (page 5 is the horse's own; each layer keeps all its frames on one page)
  for (const n of ['il0', 'il1', 'il2', 'il3', 'il4', 'il8', 'il9', 'sw0', 'sw1', 'sw2', 'sw4', 'sw5', 'vf0', 'vf1', 'vf2', 'vf3', 'vf4', 'vf5', 'vf6']) W.art(n, 300, { page: 2 });
  for (const n of ['il5', 'il6', 'il7', 'sw6', 'swd0', 'swd1', 'vf11', 'vf12']) W.art(n, 170, { page: 2 });
  for (const n of ['sw7', 'sw8', 'sw9', 'sw10', 'sw11', 'sw13', 'sw15', 'sw16']) W.art(n, 170, { page: 4 });
  for (const n of ['ex0', 'ex1', 'ex2', 'ex4', 'ex5', 'ex6']) W.art(n, 300, { page: 2 }); W.art('ex7', 120, { page: 2 });
  for (const n of ['sw12', 'sw14']) W.art(n, 64, { page: 4 });
  W.art('fbulb', 0, { page: 4 }); W.art('fwire', 0, { page: 4 });
  for (const n of ['an2', 'an3', 'an4', 'an5', 'an6']) { W.art(n, 200, { page: 4, as: n + 'e' }); W.man.meta[n + 'e'] = W.man.meta[n]; }
  for (const n of ['vf8', 'vf9', 'vf10', 'pr7']) { W.art(n, 0, { page: 4, scale: 0.5, as: n + 's' }); W.man.meta[n + 's'] = W.man.meta[n]; }
  await W.breathe();
  // the village below, dark and lit: one silhouette, so the lit copy only warms the windows inside it (flat: no relief bake)
  { const P4 = W.page(4); for (const n of ['vd', 'vl']) { const im = W.imgs[n], h = 1290, w = Math.round(im.width * h / im.height); P4.def(n, w, h, (c, ww, hh) => { c.drawImage(im, 0, 0, ww, hh); c.globalCompositeOperation = 'destination-in'; const gr = c.createLinearGradient(0, 0, ww, 0); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(0.02, 'rgba(0,0,0,1)'); gr.addColorStop(1, 'rgba(0,0,0,1)'); c.fillStyle = gr; c.fillRect(0, 0, ww, hh); }, 1, true);
      // the valley goes on past the painting's right edge: its right third mirrored (hills and houses, no church), softly ending far off to the right
      P4.def(n + 'm', 640, 645, (c, ww, hh) => { c.save(); c.translate(ww, 0); c.scale(-1, 1); c.drawImage(im, im.width * 0.65, 0, im.width * 0.35, im.height, 0, 0, ww, hh); c.restore(); c.globalCompositeOperation = 'destination-in'; const gr = c.createLinearGradient(0, 0, ww, 0); gr.addColorStop(0, 'rgba(0,0,0,1)'); gr.addColorStop(0.7, 'rgba(0,0,0,1)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = gr; c.fillRect(0, 0, ww, hh); }, 1, true); } }
  await W.breathe();
  // the horse: every frame of every clip, cut from its sheet onto a page of its own
  const HM = W.man.horse, HF = {};
  { const im = W.imgs.horse, P5 = W.page(5); let k = 0;
    for (const c of HM.order) { HF[c] = []; for (let i = 0; i < (HM.clips[c] || 0); i++, k++) { const sx = (k % HM.cols) * HM.fw, sy = Math.floor(k / HM.cols) * HM.fh, nm = `hz${c}${i}`; const f = P5.def(nm, HM.fw, HM.fh, (cx, w, h) => cx.drawImage(im, sx, sy, HM.fw, HM.fh, 0, 0, w, h), 1, true); delete f.canvas; HF[c].push(nm); }
      await W.breathe(); } }
  W.boatPrep(HULL);
  // the sleigh's near side alone (for the parked sleigh, drawn over its driver)
  { const n = W.hullDef && W.hullDef.img; if (n) W.def('sleighNear', 1700, Math.round(1700 * n.height / n.width), (c, w, h) => c.drawImage(n, 0, 0, w, h), 1, 3); }
  await W.breathe();

  // ================================================================ the sky, the far mountains, the valley
  W.backdrop({ a: W.tex.back, aspect: W.man.back.back[0] / W.man.back.back[1], sun: [0.93, 0.7], zoom: 1.06, vo: 0.03, twinkle: 0.7, sky: [0.75, 0.98, 0.004, 0.01], haze: [0.3, 0.46, 0.25, 0] });
  // the village in the valley: painted from above, so seen from the crest it lies below; it sinks as the road comes down into it (from
  // the street only its upper rows and the hills show over the houses)
  const VZ = -55, VW = 101, VH = VW * W.man.sprites.vd[1] / W.man.sprites.vd[0], VX = 104, VTOP = 22.7;   // (1.8 m lower than at first: from the crest the village lies below, not across a field)
  const VL = W.layer(VZ, { cap: 4, dynamic: true, page: 4, fog: 0.08 });
  const vd = VL.put('vd', VX, VTOP - VH, VH, { root: 0, mode: 0, bright: 0.74 }), vl = VL.put('vl', VX, VTOP - VH, VH, { root: 0, mode: 11, bright: 1.0 });
  { const mw = VW * 0.35, mx = VX + VW / 2 + mw / 2 - 0.05; VL.put('vdm', mx, VTOP - VH, VH, { w: mw, root: 0, mode: 0, bright: 0.74 }); VL.put('vlm', mx, VTOP - VH, VH, { w: mw, root: 0, mode: 11, bright: 1.0 }); }
  const CH = { x: VX + (0.572 - 0.5) * VW, y: VTOP - 0.45 * VH };   // the church tower
  // the lights of the village: a spark on each window as the light reaches it
  const VS = W.layer(VZ + 0.5, { cap: 100, dynamic: true, page: 4 }), vlights = [];
  { const pts = (W.man.village && W.man.village.lights || []).slice().sort((a, b) => b[2] - a[2]).slice(0, 80);
    for (const [u, v, gn] of pts) { const x = VX + (u - 0.5) * VW, y = VTOP - v * VH; vlights.push({ x, y, d: Math.hypot(x - CH.x, (y - CH.y) * 0.8), i: VS.put('glowA', x, y, 1.5 + gn / 90, { ax: 0.5, ay: 0.5, mode: 1, alpha: 0, phase: x * 3 }), k: 0, ph: R() * 6 }); } }
  // the farms on the far hillsides: their windows come on last, as the light spreads out of the valley
  for (const [u, v] of [[0.19, 0.31], [0.08, 0.36], [0.3, 0.27], [0.66, 0.29], [0.78, 0.33], [0.9, 0.36]]) { const x = VX + (u - 0.5) * VW, y = VTOP - v * VH; vlights.push({ x, y, d: Math.hypot(x - CH.x, (y - CH.y) * 0.8), i: VS.put('glowA', x, y, 1.1, { ax: 0.5, ay: 0.5, mode: 1, alpha: 0, phase: x * 3 }), k: 0, ph: R() * 6 }); }
  // the market square below the church: a warm pool of light when its lamps and the tree come on
  { const x = VX + (0.515 - 0.5) * VW, y = VTOP - 0.7 * VH; vlights.push({ x, y, d: Math.hypot(x - CH.x, (y - CH.y) * 0.8), i: VS.put('glowA', x, y, 13, { w: 22, ax: 0.5, ay: 0.5, mode: 1, alpha: 0, phase: 1 }), k: 0, ph: 0, big: 1 }); }
  // the church alone is lit before the bell (its windows' glow), so the valley starts properly dark
  const CHG = VS.put('glowA', CH.x, CH.y - 1.2, 3.2, { w: 2.2, ax: 0.5, ay: 0.5, mode: 1, alpha: 0.4, phase: 3 }); VS.put('spark', CH.x, CH.y - 0.4, 1.1, { ax: 0.5, ay: 0.5, mode: 1, alpha: 0.5, phase: 5 });
  // valley life: villagers with lanterns walking the painted roads to the church square once the light reaches them (each a tiny
  // warm dot with a walking bob); jackdaws lift off the tower at the first bell stroke and circle it once
  const VLF = W.layer(VZ + 0.6, { cap: 44, dynamic: true, page: 4 }), vwalk = [], jdaw = [];
  { const roads = [[[0.03, 0.752], [0.12, 0.762], [0.2, 0.772], [0.3, 0.782], [0.38, 0.772], [0.45, 0.742], [0.5, 0.708]], [[0.95, 0.662], [0.85, 0.642], [0.75, 0.622], [0.68, 0.612], [0.62, 0.622], [0.575, 0.648]], [[0.66, 0.822], [0.6, 0.812], [0.55, 0.792], [0.52, 0.745]]];
    for (const rd of roads) { const P = rd.map(([u, v]) => [VX + (u - 0.5) * VW, VTOP - v * VH]), cum = [0]; for (let i = 1; i < P.length; i++) cum.push(cum[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]));
      if (rd === roads[0]) vwalk.push({ P, cum, s: cum[cum.length - 1] * 0.15, v: 1.1, ph: 0, k: 0, sl: 1, i: VLF.put('spark', 0, -99, 0.9, { ax: 0.5, ay: 0.5, mode: 1, alpha: 0 }), h: VLF.put('glowA', 0, -99, 2.4, { ax: 0.5, ay: 0.5, mode: 1, alpha: 0 }) });   // (a sleigh and its lantern)
      const n = Math.round(cum[cum.length - 1] / 9) + 1; for (let i = 0; i < n; i++) vwalk.push({ P, cum, s: (i + R() * 0.6) / n * cum[cum.length - 1], v: 0.16 + R() * 0.12, ph: R() * 6, k: 0, i: VLF.put('spark', 0, -99, 0.6, { ax: 0.5, ay: 0.5, mode: 1, alpha: 0 }), h: VLF.put('glowA', 0, -99, 1.6, { ax: 0.5, ay: 0.5, mode: 1, alpha: 0 }) }); } }
  W.mist(-60, -20, -4, { alpha: 0.3, scale: 0.012, speed: 0.004, glow: 0.3, tint: [0.95, 1.0, 1.12] });
  await W.breathe();

  // ================================================================ the forest: far fir lines, tall firs, the giant trunks
  const FA0 = ['fa0', 'fa1', 'fa2', 'fa3', 'fa4'];
  const strip = (L, name, x0, x1, y, h, o = {}) => { const w = h * asp(name); for (let x = x0, k = 0; x < x1; x += w * (o.ov || 0.8), k++) L.put(name, x, typeof y === 'function' ? y(x) : y, h, { flip: k % 2 === 1, bright: (o.bright || 1) * (0.94 + R() * 0.1), root: 0 }); };
  { const L = W.layer(-48, { cap: 60, fog: 0.3, page: 6 }); strip(L, 'rg1f', -60, 92, (x) => g(x) - 3.6, 9.5, { bright: 0.9 }); strip(L, 'rg1f', 150, 330, (x) => GY - 5.0, 10, { bright: 0.85 }); }
  // the forest's edge on the left of the valley view: tall firs in front of the village painting's left side
  { const L = W.layer(-36, { cap: 60, fog: 0.22 }); for (let x = 26; x < 80; x += rnd(1.6, 2.8)) { const h = rnd(14, 20); L.put(FA0[(R() * 5) | 0], x, g(Math.min(x, 84)) - 4.5 - (x > 70 ? (x - 70) * 0.35 : 0), h, { flip: R() < 0.5, bright: 0.72 + R() * 0.1, root: 0 }); } }
  { const L = W.layer(-28, { cap: 40, fog: 0.16, page: 6 }); strip(L, 'rg2f', -40, 84, (x) => g(x) - 1.6, 7.5, { bright: 0.92 }); }
  W.mist(-22, -3, 6, { alpha: 0.3, scale: 0.02, speed: 0.008, glow: 0.2, range: [-40, 96], tint: [0.94, 1.0, 1.1] });
  // tall firs at the back of the forest, thinning toward the crest; a few on the slopes below it and behind the village houses
  const FA = ['fa0', 'fa1', 'fa2', 'fa3', 'fa4'];
  { const L = W.layer(-15, { cap: 320, fog: 0.12 });
    for (let x = -24; x < 330; x += rnd(2.2, 4.4)) {
      const dens = x < 72 ? 1 : x < 86 ? 0.45 : x < 104 ? 0 : x < 150 ? 0.32 : 0.55; if (R() > dens) continue;
      const z = rnd(-3, 3), h = rnd(13, 19) * (x > 150 ? 0.85 : 1), y = x > 98 && x < 150 ? g(x) - 1.2 - (x - 98) * 0.04 : g(x) - 0.4;
      L.put('shadow', x, y + 0.05, 0.4, { w: h * 0.22, ay: 0.5, mode: 3, alpha: 0.35, dz: z - 0.01 }); L.put(FA[(R() * 5) | 0], x, y, h, { dz: z, flip: R() < 0.5, bright: 0.82 + R() * 0.12, root: 0.03 }); } }
  await W.breathe();

  // ================================================================ the village: rows of houses behind the street, the descent's cottages
  const row14 = [], row24 = [], HS = { hs0: 10, hs1: 10.5, hs2: 7.2, hs3: 6.6 }, hlist = ['hs0', 'hs2', 'hs1', 'hs3', 'hs2', 'hs0', 'hs3', 'hs1'];
  const winLights = [];
  const house = (L, n, x, y, s, fl, br) => { const h = HS[n] * s; L.put('shadow', x, y + 0.1, 0.5, { w: h * asp(n) * 0.95, ay: 0.5, mode: 3, alpha: 0.4 }); L.put(n, x, y - h * 0.03, h, { flip: fl, bright: br, root: 0.03 }); return h; };
  { const L = W.layer(-24, { cap: 60, fog: 0.14, page: 3 }); let k = 0; for (let x = 132; x < 320; k++) { const n = hlist[(k + 3) % hlist.length], s = 0.92 + R() * 0.12, w = HS[n] * s * asp(n); x += w * 0.5; { const fl = R() < 0.5, y = g(Math.min(x, 154)) - 0.6; house(L, n, x, y, s, fl, 0.82); row24.push({ n, x, y: y - HS[n] * s * 0.03, h: HS[n] * s, fl, z: -24 }); } x += w * 0.5 + rnd(0.4, 2.6); } }
  { const L = W.layer(-14, { cap: 60, fog: 0.06, page: 3 }); let k = 0; for (let x = 140; x < 312; k++) { const n = hlist[k % hlist.length], s = 0.95 + R() * 0.1, w = HS[n] * s * asp(n); x += w * 0.5; if (x > 194 && x < 206) { x += 6; } const y = g(Math.min(x, 155)) - 0.25; house(L, n, x, y, s, k % 2 === 1, 0.92); row14.push({ n, x, y: y - HS[n] * s * 0.03, h: HS[n] * s, fl: k % 2 === 1, z: -14 }); winLights.push([x, y + HS[n] * s * 0.35]); x += w * 0.5 + rnd(1.5, 4.5); } }
  // (owner 2026-11-28: the houses hovered over the snow-bank line) each house row stands in its own drifts at its own depth: a bank of
  // snow along every house's foot, deep enough on screen to meet the walked floor's back edge, so no house floats over a gap
  for (const [rows, z, hb, fg] of [[row24, -23.94, 3.0, 0.14], [row14, -13.94, 1.7, 0.06]]) { const L = W.layer(z, { cap: 130, fog: fg, page: 6 }); let k = 0;
    for (const r of rows) { const hw = r.h * asp(r.n), w = hw * 1.3; for (const [dx, sc] of [[-0.28, 0.62], [0.28, 0.62], [0, 0.75]]) { const nm = ['bn0', 'bn3', 'bn2', 'bn1'][k++ % 4] + 'f', h = hb * (0.9 + R() * 0.15); L.put(nm, r.x + dx * hw, r.y + 0.32 - h * 0.86, h, { w: w * sc, flip: k % 2 === 1, bright: z < -20 ? 0.8 : 0.86, root: 0 }); } } }
  for (const [x, y] of winLights) W.light(x, y, -12, [1, 0.7, 0.4], 0.9, 9, 0.05);
  // the cottages on the way down
  { const L = W.layer(-8.7, { cap: 12, page: 3 }); house(L, 'hs3', 122, g(122) - 0.2, 0.95, false, 0.95); house(L, 'hs2', 136, g(136) - 0.25, 1.0, true, 0.95); W.light(124, g(122) + 2, -7, [1, 0.7, 0.4], 1.1, 7, 0.05); W.light(137, g(136) + 2, -7, [1, 0.7, 0.4], 1.1, 7, 0.05); }
  await W.breathe();

  // ================================================================ the walked floor: one deep sheet of snow from the road back to the trees (props,
  // stalls and people all stand on it), its ice at the pond blended in along the floor's own x, so the pond's ends are true receding
  // shorelines in perspective (two sheets, meeting on the ice, where they are alike)
  // (floorX: 1, lead r14 shared fix: the floor painted where the camera ray meets it, so nothing standing on it slides)
  { const o = { floorX: 1, z: ZI, step: 0.25, top: v3('#eef3fb'), bot: v3('#7a8cbf'), gradH: 7.4, gtexS: 0.22, gdark: 0.6, grain: 0.04, ns: 0.1, path: 0.2, spark: 0.55, slopeK: 0, crestAO: 0.12 };
    const A = W.groundRidge({ ...o, fn: g, x1: 240.5, gtex: W.tex.ground, ptex: W.tex.path, xBlend: [PX0 - 0.6, PX0 + 0.6] });
    const B = W.groundRidge({ ...o, fn: g, x0: 239.5, gtex: W.tex.ice, ptex: W.tex.ice, xBlend: [PX1 - 0.6, PX1 + 0.6] });
    A.u.uGTex2.value = W.tex.ice; A.u.uPTex2.value = W.tex.ice; B.u.uGTex2.value = W.tex.ground; B.u.uPTex2.value = W.tex.path; }
  // ================================================================ the forest floor: back trunks, small firs, logs, stumps, the far bank
  const TK = ['tk0', 'tk1', 'tk2'], trunks = [];
  { const L = W.layer(-8.5, { cap: 40, fog: 0.04, page: 6 });
    for (let x = -10, k = 0; x < 80; x += rnd(9, 15), k++) { const h = rnd(15, 18), y0 = g(x) - 0.5, fl = k % 2 === 1; L.put('shadow', x, g(x) + 0.05, 0.45, { w: 3.2, ay: 0.5, mode: 3, alpha: 0.45 }); L.put(TK[k % 3], x, y0, h, { flip: fl, bright: 0.78, root: 0.03 }); trunks.push({ x, fl, h, n: TK[k % 3] }); L.put(TK[k % 3] + 'up', x, y0 + h * 0.97, h * 0.42, { w: h * asp(TK[k % 3]), flip: fl, bright: 0.78, root: 0 }); } }
  { const L = W.layer(-6.5, { cap: 300 }), list = [];
    for (let i = 0; i < 130; i++) { const x = rnd(-12, 150), z = rnd(-7.5, -4.6); if (x > 86 && x < 108) continue; if (x > 118 && x < 141 && z > -6) continue; const k = R(); list.push([x, z, k]); }
    list.sort((a, b) => a[1] - b[1]);
    for (const [x, z, k] of list) {
      // (no snowy boulders along the ride: one behind the sleigh between the seats read as a sack of cargo in it; tufts there instead)
      const n = k < 0.3 ? 'fb1' : k < 0.48 ? 'fb0' : k < 0.58 ? 'fb3' : k < 0.66 ? 'fb8' : k < 0.72 ? 'fb5' : k < 0.78 ? 'fb6' : k < 0.86 ? 'fb8' : k < 0.93 ? 'fb2' : 'fb4';
      const h = { fb0: rnd(2.6, 4.2), fb1: rnd(1.6, 2.8), fb3: rnd(2.2, 3.2), fb7: rnd(0.8, 1.4), fb5: rnd(0.6, 0.8), fb6: rnd(0.6, 0.9), fb8: rnd(0.5, 0.8), fb2: rnd(1.1, 1.6), fb4: rnd(3.5, 5) }[n];
      if (x > 108 && n === 'fb4') continue;
      L.put('shadow', x, g(x) + 0.04, Math.min(0.4, h * 0.12), { w: h * asp(n) * 0.9, ay: 0.5, mode: 3, alpha: 0.36, dz: z - L.z - 0.01 });
      L.put(n, x, g(x) - h * 0.05, h, { dz: z - L.z, flip: R() < 0.5, bright: 0.86 + R() * 0.12, root: 0.05 }); } }
  // the forest's resident owl, high on a bough by the road, and two bullfinches on a rose-hip bush
  const OWL = W.layer(-5.0, { cap: 4, dynamic: true, page: 2 }), owl = { x: 31.5, y: g(31.5) + 3.6, st: 0, t: 0 };
  owl.a = OWL.put('an0', owl.x, owl.y, 1.05, { ax: 0.5, ay: 0.1, root: 0 }); owl.b = OWL.put('an1', owl.x, owl.y, 1.05 * W.man.meta.an1.oh / W.man.meta.an0.oh, { ax: 0.5, ay: 0.1, root: 0, alpha: 0 });
  { const L = W.layer(-4.6, { cap: 4 }); L.put('fb1', owl.x + 0.3, g(owl.x) - 0.1, 4.6, { flip: true, bright: 0.9, root: 0.04 }); }
  // the deer at the forest's edge (a doe, a fawn browsing)
  const DEER = W.layer(-11.0, { cap: 8, dynamic: true, page: 4 }), deer = { x: 61, st: 0, t: 0, k: 0 };
  { const x = deer.x, x2 = x + 1.9; DEER.put('shadow', x, g(x) + 0.03, 0.2, { w: 1.6, ay: 0.5, mode: 3, alpha: 0.4 }); DEER.put('shadow', x2, g(x2) + 0.03, 0.16, { w: 1.2, ay: 0.5, mode: 3, alpha: 0.4 });
    // (each pair is the same animal in two paintings, matched on body length: the head down grazing, the head up listening)
    deer.a0 = DEER.put('sw15', x + 0.12, g(x) - 0.08, 1.55 / asp('sw15'), { root: 0.03, bright: 0.86 }); deer.a1 = DEER.put('an2e', x, g(x) - 0.08, 1.75, { root: 0.03, bright: 0.86, alpha: 0 });
    deer.b0 = DEER.put('an4e', x2, g(x2) - 0.06, 1.1, { root: 0.03, bright: 0.86 }); deer.b1 = DEER.put('sw16', x2 - 0.1, g(x2) - 0.06, 0.82 / asp('sw16'), { root: 0.03, bright: 0.86, alpha: 0 }); }
  // the far bank of the road: drifts and dry grass along the floor's back edge
  { const L = W.layer(ZI + 0.15, { cap: 160, page: 6 }); for (let x = -16, k = 0; x < LEN + 20; k++) { const n = (x > 150 && x < 216 ? 'bn3' : ['bn0', 'bn1', 'bn2', 'bn3'][k % 4]) + 'f', h = rnd(0.6, 0.85), w = h * asp(n); if (!(x > PX0 - 6 && x < PX1 + 6)) L.put(n, x, g(x) - h * 0.34, h, { flip: k % 2 === 1, bright: 0.92, root: 0 }); x += w * 0.5; } }
  await W.breathe();

  // ================================================================ the market square's back: stalls, the tree, the carousel, the lamps
  const SQ = W.layer(-6.2, { cap: 40, page: 3 }), sq = (n, x, z, h, o = {}) => { const y = g(x); SQ.put(n, x, y - h * (o.sink || 0.03), h, { dz: z - SQ.z, contact: 1, gy: y + 0.03, root: 0.03, ...o }); };
  sq('xtree', 186, -7.6, 7.4, { sink: 0.02 });
  W.light(186, GY + 3.5, -6.5, [1, 0.72, 0.42], 1.0, 7, 0.08);
  // the tree's lights and the stalls' string lights twinkle (a soft glow over each painted bulb's place)
  const TW = W.layer(-4.9, { cap: 90, dynamic: true, page: 3 }), twink = [];
  { const tx = 186, ty = g(186), th = 7.4;
    for (let i = 0; i < 34; i++) { const v = 0.18 + R() * 0.7, half = (1 - v) * 0.36 * th * asp('xtree') * 0.95, x = tx + (R() * 2 - 1) * half, y = ty + v * th; twink.push({ i: TW.put('spark', x, y, 0.16 + R() * 0.08, { dz: -7.55 - TW.z, ax: 0.5, ay: 0.5, mode: 1, alpha: 0 }), ph: R() * 6, f: 0.6 + R() * 1.6, a: 0.55 }); }
    for (const [sx, sz, sw, sy] of [[176, -4.95, 3.3, 2.45], [193.5, -5.35, 3.3, 2.45], [207, -4.55, 3.3, 2.45]]) for (let i = 0; i < 9; i++) { const u = (i + 0.5) / 9 - 0.5, x = sx + u * sw * 1.05, y = g(sx) + sy - 0.25 * abs(u) * 2; twink.push({ i: TW.put('spark', x, y, 0.14, { dz: sz - TW.z, ax: 0.5, ay: 0.5, mode: 1, alpha: 0 }), ph: R() * 6, f: 0.4 + R(), a: 0.4 }); } }
  // the carousel turning: its horses go round the centre pole, the back half drawn behind the painting, the front half over it
  const CX = 200, CZ = -6.6, CHt = 6.4, CWd = CHt * asp('carousel');
  const CB = W.layer(CZ - 0.3, { cap: 8, dynamic: true, page: 2 }), CA = W.layer(CZ, { cap: 2, page: 3 }), CFt = W.layer(CZ + 0.3, { cap: 8, dynamic: true, page: 2 });
  CA.put('shadow', CX, g(CX) + 0.05, 0.6, { w: CWd * 0.9, ay: 0.5, mode: 3, alpha: 0.45 }); CA.put('carousel', CX, g(CX) - 0.05, CHt, { root: 0.02 });
  const cHorses = ['ch0', 'ch1', 'ch2', 'ch3'].map((n, k) => ({ n, k, th: k * PI / 2, b: CB.put(n, CX, -99, 2.4, { ax: 0.5, ay: 0, alpha: 0 }), f: CFt.put(n, CX, -99, 2.4, { ax: 0.5, ay: 0, alpha: 0 }) }));
  { const L = W.layer(-5.6, { cap: 20, page: 3 }); for (const [n, x, z, h] of [['st1', 193.5, -5.4, 3.3], ['st0', 176, -5.0, 3.3]]) { const y = g(x); L.put(n, x, y - 0.08, h, { dz: z - L.z, contact: 1, gy: y + 0.03, root: 0.03 }); } }
  await W.breathe();

  // ================================================================ the walked floor and the pond's ice
  // the pond's shores: drifts along its far edge, banked snow and reeds where it ends
  { const L = W.layer(ZI + 0.05, { cap: 60, page: 6 }); for (let x = PX0 - 1, k = 0; x < PX1 + 1; k++) { const n = (k % 2 ? 'bn0' : 'bn3') + 'f', h = 0.5, w = h * asp(n); L.put(n, x + w * 0.3, GY - h * 0.42, h, { flip: k % 2 === 1, bright: 0.95, root: 0 }); x += w * 0.5; }
  }
  // the pond's two ends: banked snow, drifts and dry reeds all down the shore from the far side toward the path
  const shore = (L, zs) => { for (const e of [PX0, PX1]) for (const z of zs) { const k = R(), n = k < 0.35 ? 'fb8' : k < 0.6 ? 'pt5' : k < 0.8 ? 'pt6' : 'fg4b', h = n === 'fb8' ? rnd(0.7, 1.0) : n === 'fg4b' ? rnd(1.1, 1.5) : rnd(0.5, 0.75), x = e + (e === PX0 ? -0.25 : 0.25) + rnd(-0.35, 0.35); L.put(n, x, GY - h * 0.12, h, { dz: z - L.z, flip: R() < 0.5, bright: 0.92, root: 0.06 }); } };
  { const L = W.layer(ZI + 0.08, { cap: 30 }); shore(L, [-8.8, -7.6, -6.3, -5.0, -3.7, -2.5]); }
  await W.breathe();

  // ================================================================ things beside the street (behind the walk line)
  const SB = W.layer(-2.6, { cap: 80, page: 3 }), sb = (n, x, z, h, o = {}) => { const y = g(x); return SB.put(n, x, y - h * (o.sink || 0.03), h, { dz: z - SB.z, contact: o.contact !== undefined ? o.contact : 1, gy: y + 0.03, root: 0.03, ...o }); };
  const lamps = [];
  const lamp = (x, z) => { const h = 3.5, y = g(x); sb('pr1', x, z, h, { contact: 0.6 }); const gl = SB.put('glowA', x, y + h * 0.86, 2.6, { dz: z - SB.z + 0.05, ax: 0.5, ay: 0.5, mode: 1, alpha: 0.32, phase: x }); lamps.push({ x, gl, l: W.light(x, y + h * 0.86, z - 0.6, [1, 0.72, 0.42], 0.75, 5, 0.06) }); };
  for (const [x, z] of [[128.5, -3.2], [146, -3.0], [165.8, -2.8], [174.0, -3.0], [182, -3.2], [188.6, -3.1], [196.5, -3.1], [203.8, -3.0], [211, -3.0], [PX0 - 3.2, -2.6], [PX1 + 2.6, -2.8], [266, -3.0]]) lamp(x, z);
  sb('pr5', 125, -2.2, 1.1); sb('pr5', 131.5, -2.3, 1.1, { flip: true }); sb('pr5', 141, -2.2, 1.1);
  sb('pr4', 169.5, -3.4, 1.65); sb('pr6', 171.2, -3.1, 1.15, { flip: true }); sb('pr8', 173.4, -3.6, 0.95); sb('pr7', 190.0, -3.8, 1.05);
  sb('pr8', 204.5, -3.9, 0.95, { flip: true }); sb('pr2', PX0 - 6.0, -2.4, 0.95); sb('pr2', PX1 + 4.6, -2.6, 0.95, { flip: true });
  { const L = W.layer(-2.0, { cap: 4 }), y = g(263.5); L.put('fb9', 263.5, y - 0.06, 2.0, { contact: 0.7, gy: y + 0.03, root: 0.03 }); }
  // the stalls along the walk: hot drinks, chestnuts
  { for (const [n, x, z, h] of [['st2', 207, -4.6, 3.3], ['st3', 214.2, -3.6, 2.85]]) sb(n, x, z, h, { sink: 0.02 }); }
  // the chestnut brazier's coals and the cocoa pots: glow, sparks, steam
  W.light(214.5, GY + 1.2, -3.0, [1, 0.55, 0.25], 1.1, 4.5, 0.2); W.light(207, GY + 1.6, -3.8, [1, 0.72, 0.42], 1.0, 5, 0.06); W.light(176, GY + 1.6, -4.0, [1, 0.72, 0.42], 1.0, 5, 0.06);
  const coal = SB.put('glowA', 214.0, g(214) + 1.25, 1.4, { dz: -3.4 - SB.z, ax: 0.5, ay: 0.5, mode: 1, alpha: 0.45, phase: 4 });
  // the fire basket at the pond
  const FB = { x: PX0 - 3.9, z: -1.9 };
  W.light(FB.x, g(FB.x) + 1.0, FB.z - 0.4, [1, 0.6, 0.28], 0.9, 4.5, 0.22);
  await W.breathe();

  // ================================================================ people
  const PL = W.layer(-3.4, { cap: 120, dynamic: true, page: 2 });
  const crowd = [], person = (poses, x, z, h, o = {}) => { const f = Fig(W, PL, poses, h, x, g(x), { dz: z - PL.z, ...o }); f.fl = !!o.flip; crowd.push(f); return f; };
  // round the tree and between the stalls
  person(['pa7'], 184.2, -5.0, 1.55); person(['pa9'], 188.3, -4.6, 1.95);
  person(['pa3'], 196.0, -4.8, 1.76); person(['pa8'], 203.7, -4.4, 1.62, { flip: true }); person(['pa5'], 211.8, -4.4, 1.72);
  // the keepers: gingerbread, cocoa, chestnuts
  const gran = person(['kp0', 'kp1', 'kp2', 'kp3'], 178.6, -3.7, 1.58, { flip: true });
  const cocoaG = person(['kp6', 'kp7'], 209.4, -3.5, 1.62, { flip: true });
  const nutMan = person(['kp4', 'kp5'], 216.4, -3.1, 1.76, { flip: true });
  // the little girl with the striped scarf, at the pond's edge
  const KDX = PX0 - 1.6, KDZ = -1.3, kid = Fig(W, PL, ['kd0', 'kd1', 'kd2', 'kd3', 'kd4', 'kd5', 'kd6', 'kd7'], 1.14, KDX, g(KDX), { dz: KDZ - PL.z, shA: 0.5 });
  // a cat in a crate by the gingerbread stall, a goat in a little pen, a raven on the fence on the way down
  { const L = W.layer(-3.9, { cap: 8, page: 2 }); L.put('shadow', 172.5, g(172.5) + 0.03, 0.2, { w: 1.0, ay: 0.5, mode: 3, alpha: 0.45 }); L.put('an7', 172.5, g(172.5) - 0.03, 0.95, { root: 0.02 });
    // (the raven's post stands in the market, past where the horse's nose stops: on the way down the hill the sleigh passed in front of it
    // and the bird sat on the driver's shoulder)
    L.put('shadow', RVX + 0.4, g(RVX + 0.4) + 0.03, 0.18, { w: 0.9, ay: 0.5, mode: 3, alpha: 0.4 }); L.put('an9', RVX, g(RVX) - 0.02, 1.15, { root: 0.02, flip: true });
    L.put('shadow', 160.8, g(160.8) + 0.03, 0.2, { w: 1.0, ay: 0.5, mode: 3, alpha: 0.4 }); }
  await W.breathe();

  // ================================================================ the skaters on the pond
  const SKL = W.layer(-5.0, { cap: 60, dynamic: true, page: 2 });
  const skaters = [
    { p: ['sk0', 'sk1'], h: 1.78, z: -6.4, v: 1.9, x: PX0 + 7 }, { p: ['sk2', 'sk3'], h: 1.7, z: -4.8, v: 1.6, x: PX0 + 22 },
    { p: ['sk4'], h: 1.72, z: -7.8, v: 0.8, x: PX0 + 14 }, { p: ['sk5'], h: 1.3, z: -3.8, v: 1.3, x: PX0 + 28 },
    { p: ['sk7'], h: 1.8, z: -7.2, v: 0.7, x: PX0 + 30, d: -1 }, { p: ['sk9'], h: 1.48, z: -5.6, v: 1.7, x: PX0 + 18, d: -1 },
  ].map((o, k) => {
    const dz = o.z - SKL.z, f = Fig(W, SKL, o.p, o.h, o.x, GY, { dz, shA: 0.3, live: true });
    // its mirror image in the ice
    o.r = o.p.map((n) => SKL.put(n, o.x, GY - 0.01, -o.h * W.man.meta[n].oh / W.man.meta[o.p[0]].oh * 0.75, { dz: dz - 0.01, ax: f.ax[0], ay: 0, mode: 2, alpha: 0, bright: 0.7, root: 0.4 }));
    return { ...o, f, d: o.d || 1, k, ph: R(), st: 'glide', t: 0, turn: 0, cv: o.v };
  });
  await W.breathe();

  // ================================================================ a living market: people walking between the stalls, children running, an old
  // couple waltzing by the carousel (painted cycles, one painting at a time, swapped in step with the ground they cover; anchored on the head)
  for (const n of ['wa0', 'wa1', 'wa2', 'wa3', 'rk0', 'rk1', 'rk2', 'rk3', 'rk4', 'rk5', 'rk6', 'rk7', 'rk8', 'rk9', 'rk10', 'rk11', 'dc0', 'dc1', 'dc2', 'dc3', 'dc4', 'dc5', 'dc6', 'dc7']) W.art(n, 340, { page: 2 });
  const WK = W.layer(-2.3, { cap: 24, dynamic: true, page: 2 });
  const cyc = (frames, h, z, v, dir, stride, x, o = {}) => { const ref = W.man.meta[frames[0]].oh, c = { frames, h, z, v, dir, stride, x, ph: o.ph || 0, fi: -1, hs: frames.map((n) => h * W.man.meta[n].oh / ref), bob: o.bob || 0.03, fps: o.fps };
    c.sh = WK.put('shadow', x, 0, 0.1, { w: h * 0.42, ay: 0.5, mode: 3, alpha: 0.42, dz: z - WK.z - 0.01 }); c.i = WK.put(frames[0], x, 0, h, { dz: z - WK.z, root: 0.02 }); return c; };
  const walkers = [cyc(['wa0', 'wa1', 'wa2', 'wa3'], 1.7, -2.3, 0.85, 1, 1.15, 170), cyc(['wa0', 'wa1', 'wa2', 'wa3'], 1.64, -2.9, 0.8, -1, 1.1, 205, { ph: 0.5 }),
    cyc(['rk0', 'rk1', 'rk2', 'rk3', 'rk4', 'rk5'], 1.12, -2.5, 2.3, 1, 1.25, 182, { bob: 0.05 }), cyc(['rk6', 'rk7', 'rk8', 'rk9', 'rk10', 'rk11'], 1.08, -2.65, 2.3, 1, 1.25, 180.4, { bob: 0.05, ph: 0.4 })];
  const dancers = cyc(['dc0', 'dc1', 'dc2', 'dc3', 'dc4', 'dc5', 'dc6', 'dc7'], 1.66, -4.3, 0, 1, 1, 206.0, { fps: 3.2, bob: 0.02 });
  // the fire basket at the pond (after the walkers: it stands in front of their path)
  { const L = W.layer(-1.9, { cap: 4, page: 3 }), y = g(FB.x); L.put('pr3', FB.x, y - 0.03, 1.15, { contact: 1, gy: y + 0.03, root: 0.03 }); }
  const FBF = W.fire(FB.x, g(FB.x) + 0.58, FB.z + 0.04, 0.5, 0.78); if (FBF.u.uEdgeK) FBF.u.uEdgeK.value = 1;   // its flames live
  const FBL = W.layer(-1.85, { cap: 2, dynamic: true }), fbGlow = FBL.put('glowA', FB.x, g(FB.x) + 0.95, 2.4, { ax: 0.5, ay: 0.5, mode: 1, alpha: 0.4, phase: 2 });
  await W.breathe();

  // ================================================================ the sleigh, the driver, the horse (parked and riding)
  const HZ = W.layer(-0.02, { cap: 8, dynamic: true, page: 5 });
  const HAX = HM.ox / HM.fw, HAY = 1 - HM.oy / HM.fh, HHT = HM.fh / HM.pxm * HSC;
  const HS2 = W.layer(-0.03, { cap: 2, dynamic: true }); const hShadow = HS2.put('shadow', 0, -99, 0.35, { w: 2.6, ay: 0.5, mode: 3, alpha: 0.55 });
  let horse;try{__nexoraSrc.regObj(function(){return horse;},'horse');}catch(e){}horse={ x: START + HDX, y: g(START + HDX), z: 0, clip: 'idle', fi: 0, it: 0, ph: 0, gait: 'walk', shot: null, sht: 0, i: HZ.put(HF.idle[0], START + HDX, g(START + HDX), HHT, { ax: HAX, ay: HAY, root: 0, bright: 0.95 }), br: 2, rot: 0 };
  const hpt = (key) => { const p = HM.pts[horse.clip][horse.fi][key], c = cos(horse.rot), s = sin(horse.rot), dx = (p[0] - HM.ox) / HM.pxm * HSC, dy = (HM.oy - p[1]) / HM.pxm * HSC; return [horse.x + dx * c - dy * s, horse.y + dx * s + dy * c]; };
  // the parked sleigh (after the ride): the whole painting, its driver, its near side over him
  const PK = W.layer(-1.9, { cap: 3, dynamic: true, page: 3 }); const pkBack = PK.put('sleigh', 0, -99, SH, { w: SW, ay: 0, root: 0.02, alpha: 0 }), pkIn = PK.put('sleighIn', 0, -99, SH, { w: SW, ay: 0, root: 0.02, alpha: 0 });
  const DVL = W.layer(-0.01, { cap: 16, dynamic: true, page: 2 });
  // the driver's paintings, whole: he sits up ON the box seat in the middle of the sleigh (its red cushion), so his boots hang into the
  // front footwell, behind the near side; nothing of them reaches the open gap above the runners
  // (owner v2.2, 2026-11-29: sunk into the footwell with his boots cut off, he read as standing behind the sleigh, not sitting in it)
  // His anchor is the seat under his hips: 30% in from his back, 30% up the painting
  const DVP = ['dv0', 'dv1', 'dv2', 'dv3', 'dv4', 'dv5', 'dv6', 'dv7', 'dw0', 'dw2', 'dw5'];   // (8: a sip from his own mug, 9: a chuckle on the reins, 10: laughing, a wave)
  const driver = Fig(W, DVL, DVP, 1.38, START, g(START), { shadow: false, live: false, fade: 0.3 });
  for (let q = 0; q < driver.ids.length; q++) { DVL.s.set(driver.ids[q], F(DVP[q]), START, 0, DVL.z, driver.hs[q], { ax: 0.3, ay: DVS, alpha: q ? 0 : 1, root: 0 }); }
  const PKN = W.layer(-1.85, { cap: 2, dynamic: true, page: 3 }); const pkNear = PKN.put('sleighNear', 0, -99, SH, { w: SW, ay: 0, root: 0.02, alpha: 0 });
  // the trough and the apple bucket where the sleigh stops; a lamp-lit post to tie to
  const TR = W.layer(-1.5, { cap: 8, page: 3 }); { const y = g(HALT + 7.6); TR.put('pr9', HALT + 7.6, y - 0.03, 0.75, { dz: -0.2, contact: 1, gy: y + 0.03, root: 0.03 }); TR.put('pr15', AB, g(AB) - 0.02, 0.6, { dz: 0.7, contact: 1, gy: g(AB) + 0.03, root: 0.03 }); }
  // the near shaft (the far one is hidden by the horse), the reins
  await W.breathe();

  // ================================================================ the riders
  W.actors({});
  W.puffs(['snowP', 'breath'], 70);
  // tracks pressed into the snow behind the sleigh and the horse (drawn just over the floor, under everything standing)
  const TRK = W.layer(0.04, { cap: 140, dynamic: true }); TRK.s.mesh.renderOrder = HZ.s.mesh.renderOrder - 0.5;
  const tracks = []; for (let i = 0; i < 140; i++) tracks.push({ i: TRK.put('pt2', 0, -99, 0.1, { ax: 0.5, ay: 0.5, alpha: 0, root: 0, bright: 0.85 }), t: 99 });
  let tk = 0; const press = (n, x, z, w, h, a) => { const p = tracks[tk++ % tracks.length]; p.t = 0; p.a = a; TRK.s.frame(p.i, F(n), false); TRK.s.move(p.i, x, g(x) + 0.006, z); TRK.s.size(p.i, w, h); TRK.s.rot(p.i, Math.atan(slopeAt(x, 0.5))); TRK.s.look(p.i, a); };
  // the near shaft and the reins, over the horse and the riders' near hull
  const RN = W.layer(0.25, { cap: 6, dynamic: true });
  const shaft = RN.put('pt0', 0, -99, 0.07, { ax: 0, ay: 0.5, root: 0, bright: 0.85 });
  const reins = [0, 1, 2, 3].map(() => RN.put('pt1', 0, -99, 0.03, { ax: 0, ay: 0.5, root: 0, bright: 0.8 }));
  const lantern = { g: RN.put('glowA', 0, -99, 2.2, { ax: 0.5, ay: 0.5, mode: 1, alpha: 0.4, phase: 1 }), l: W.light(0, -99, 0.4, [1, 0.7, 0.36], 0.2, 3.0, 0.14) };   // (softer: at full strength it washed out the driver sitting right by it)
  // carried things: the cocoa cup, the apple, the gingerbread string, the biscuit, the scarf
  const HL = W.layer(0.5, { cap: 10, dynamic: true, page: 2 });
  const cup = { i: HL.put('pr13', 0, -99, 0.26, { ax: 0.5, ay: 0.2, alpha: 0 }), st: 0, t: 0 };
  const apple = { i: HL.put('pr12', 0, -99, 0.2, { ax: 0.5, ay: 0.5, alpha: 0 }), st: 0, t: 0 };
  const bellG = HL.put('glowA', 0, -99, 0.9, { ax: 0.5, ay: 0.5, mode: 1, alpha: 0 });
  const bisc = { i: HL.put('pr14', 0, -99, 0.12, { ax: 0.5, ay: 0.5, alpha: 0 }), st: 0, t: 0 };
  const GBL = W.layer(-3.3, { cap: 2, dynamic: true, page: 2 }), gb = { i: GBL.put('pr10', 0, -99, 0.7, { ax: 0.5, ay: 0.9, alpha: 1, bright: 1.15 }), st: 0, t: 0, x: 0, y: 0, z: -4.9, rot: 0 };
  const SCL = W.layer(0.45, { cap: 2, dynamic: true, page: 2 }), scarf = { i: SCL.put('sc0', 0, -99, 0.3, { ax: 0.5, ay: 0.5, alpha: 0 }), st: 0, t: 0, x: 0, y: 0, z: -1.2, vx: 0, vy: 0, rot: 0, n: 'sc0' };
  // the near snow: drifts along the road's near edge, then soft-focus foreground firs, the giant trunks and boughs hanging into the frame
  { const L = W.layer(1.5, { cap: 160, page: 6 }); let k = 0;
    // in runs: none across the stop (the sleigh pulls in there) or over the pond (the ice comes right to the lens)
    for (const [a, b] of [[-16, 151], [161, PX0 + 1.5], [PX1 - 1.5, LEN + 20]]) { const h0 = 1.7, w0 = h0 * asp('bn0f'), n = Math.max(1, Math.ceil((b - a) / (w0 * 0.5))), st = (b - a - w0) / Math.max(1, n - 1);
      for (let q = 0; q < n; q++, k++) { const nm = ['bn0', 'bn3', 'bn2', 'bn1'][k % 4] + 'f', h = h0 * (0.92 + R() * 0.16), x = n > 1 ? a + w0 * 0.5 + q * st : (a + b) / 2; const sl = slopeAt(x, w0 * 0.3); L.put(nm, x, g(x) - h * 0.97 - abs(sl) * w0 * 0.12, h, { w: w0 * h / h0, flip: k % 2 === 1, bright: 0.84, root: 0, rot: Math.atan(sl) * 0.95 }); } } }
  { const L = W.layer(7.5, { cap: 120 }), low = ['fg3b', 'fg5b', 'fg6b', 'fg4b'];
    for (let x = -10; x < LEN + 10; x += rnd(4, 9)) { if ((x > 89 && x < 101) || (x > 150 && x < 164) || (x > PX0 - 2 && x < PX1 + 2)) continue; const n = low[(R() * (x > 150 ? 3 : 4)) | 0], h = rnd(1.4, 2.4); L.put(n, x, g(x) - 1.3, h, { flip: R() < 0.5, bright: 0.6, sway: 0.03 }); }
    // (the hanging boughs are hung from higher up: on a tall phone frame their top edge showed as a flat cut)
    for (let x = 14; x < 84; x += rnd(26, 40)) L.put(['fg0bt', 'fg1bt', 'fg2bt'][(R() * 3) | 0], x, g(x) + 12.0, rnd(6.8, 7.5), { ay: 1, flip: R() < 0.5, bright: 0.38, sway: -0.03 }); }
  // the air: falling snow (thin at first, thick from the moment the bell rings), motes of lamplight, soft lens bokeh
  const snowFar = W.particles({ n: 300, kind: 1, box: [110, 36, 60], y0: -4, z0: -55, vel: [-0.5, -1.1], wob: [0.7, 0.2, 0.6], size: [0.12, 0.28], col: [0.92, 0.95, 1], alpha: 0.18 });
  const snowMid = W.particles({ n: 360, kind: 1, box: [48, 14, 18], y0: -0.5, z0: -9, vel: [-0.45, -0.9], wob: [0.45, 0.1, 0.8], size: [0.035, 0.085], col: [1, 1, 1], alpha: 0.3 });
  const snowNear = W.particles({ n: 50, kind: 1, box: [32, 9, 4], y0: -1, z0: 6.5, vel: [-0.7, -1.2], wob: [0.4, 0.1, 0.9], size: [0.04, 0.075], col: [1, 1, 1], alpha: 0.09 });
  bokeh(W, [1, 0.8, 0.55], 12, 0.06);
  // falling clumps of snow from the boughs, glow sparks over the brazier
  const SPK = new Pool(W, -3.2, 30, 'spark', 1, 1), BSP = new Pool(W, 0.35, 20, 'spark', 1, 1);
  SPK.L.s.mesh.renderOrder = FBL.s.mesh.renderOrder + 0.5;   // (the brazier's sparks rise behind Moss and the people, with its glow, never over them)
  await W.breathe();

  // ---- the riders become sleigh riders: seated in it, Moss on the back compartment's floor; no mirror images on snow
  W.toBoat();
  for (const k of ['camperR', 'dogR']) { if (W[k]) { W[k].mesh.visible = false; W[k] = null; } }
  if (W.hullR) W.hullR.s.mesh.visible = false;
  { const base = W.dogBack.mesh.renderOrder; DVL.s.mesh.renderOrder = base - 0.1; }
  // the sleigh's inside (its far wall's inner face, the floor, the driver's bench): over the back of the hull, under the riders, so they sit
  // between the far wall and the near side
  const INB = W.layer(0, { cap: 1, dynamic: true, page: 3 }), inB = INB.put('sleighIn', 0, -99, SH, { w: SW, ay: 0, root: 0 }); INB.s.mesh.renderOrder = W.dogBack.mesh.renderOrder - 0.15;   // the driver: over the sleigh's back, under the riders' near hull
  // Moss's place in the back compartment follows the sleigh's tilt about its middle (the shared boat code lifts the dog for a bow ahead of the
  // middle; he sits behind it, so his height is corrected here, read each frame)
  if (W.boatImg) { const bi = W.boatImg; Object.defineProperty(bi, 'dogX', { configurable: true, get: () => HULL.dogX + 0.3 * (V.bellsK || 0) }); Object.defineProperty(bi, 'dogY', { configurable: true, get: () => HULL.dogY + DOGB * (V.bellsK || 0) - (1.3 - bi.dogX) * (W.camper && W.camper.boatPitch || 0) }); }
  // (at the bells Moss shifts forward in the dip, out from under the camper's reach to the strap; he stays down on the floor: lifted
  // 0.16 m with it, he rose like a dog standing up on nothing)
  const unBoat = () => {
    const oc = W.camper, od = W.dog; W.boatImg = null; W.boatLift = 0; W.hullDx = 0; W.makeChars();
    for (const k of ['lantern', 'look', 't']) if (oc[k] !== undefined) W.camper[k] = oc[k];
    for (const k of ['wag', 't']) if (od[k] !== undefined) W.dog[k] = od[k];
    for (const [b, who] of W.charB) b.mat.uniforms.uTex.value = who === 'camper' ? W.camper.tex : W.dog.tex;
    for (const c of [oc, od]) { if (c.dispose) c.dispose(); else c.tex.dispose(); }
    if (W.hullB) { W.hullB.s.mesh.visible = false; W.hullB = null; } if (W.hullR) { W.hullR.s.mesh.visible = false; W.hullR = null; }
    W.shadows.s.look(0, 0.8); W.shadows.s.look(1, 0.7);
    { const hi = document.getElementById('hint'); if (hi) hi.style.opacity = 0; }   // (the riding hint is done with)
  };

  // ================================================================ sound
  const beds = {};
  const sounds = () => { if (beds.ok || !audio.ready) return; beds.ok = true;
    audio.sfxLoad(['mk_bells1', 'mk_bells2', 'mk_hoof', 'mk_snort', 'mk_nicker', 'mk_munch', 'mk_church', 'mk_flop', 'mk_kid', 'mk_thanks', 'mk_chuckle', 'mk_owl', 'mk_crunch', 'mk_scrabble', 'mk_jackdaws', 'mk_sledkids', 'mk_shovel', 'mk_finch']);
    beds.wind = audio.bed('mk_wind'); beds.run = audio.bed('mk_runners'); beds.mkt = audio.bed('mk_market', { rev: 0.15 }); beds.org = audio.bed('mk_organ', { rev: 0.2 }); beds.sk = audio.bed('mk_skates'); beds.fire = audio.bed('mk_fire'); beds.carol = audio.bed('mk_carol', { rev: 0.25 }); };
  W.keep({ dispose: () => { for (const k of ['wind', 'run', 'mkt', 'org', 'sk', 'fire', 'carol']) if (beds[k]) beds[k].stop(0.8); U.uThaw.value[0].set(0, -999, 0, 0); U.uThaw.value[1].set(0, -999, 0, 0); document.body.classList.remove('capshade'); if (W.S) W.S.capTop = false; } });
  const sfx = (n, o) => audio.sfx(n, o);

  // ================================================================ moments
  const H = { board: null, cocoa: null, apple: null, down: null };
  const S0 = () => W.S || { px: 0, py: 0, vel: 0 };
  // 1. the ride: the driver turns with a tray of cocoa
  const cocoaAct = W.interact({ x: () => S0().px, r: 50, hint: 'ring the sleigh bells', y: 3, when: (S) => V.boat && !H.cocoa && S.px > 34 && S.px < 70 && V.sig === 0 && H.offer, onAct: (S) => { H.cocoa = { t: 0 }; V.cocoa = true; S.reachT = 1.2; } });
  // 2. the stop: climb down
  const downAct = W.interact({ x: () => S0().px, r: 50, hint: 'climb down', y: 3, when: (S) => V.boat && S.px > HALT - 0.4 && abs(S.vel) < 0.2 && !H.down, onAct: () => { H.down = { t: 0 }; } });
  // 3. an apple for the horse
  W.interact({ x: AB - 0.45, r: 1.3, hint: 'feed the horse', y: GY + 2.6, when: () => !V.boat && !H.apple && horse.shot === null, onAct: (S) => { H.apple = { t: 0 }; touch(S, AB, { busy: 1.0, reach: 0.8, kneel: 0.7, look: 1.2 }); } });
  // 4. the gingerbread string: hang it back
  const gbAct = W.interact({ x: () => gb.x, r: 1.5, hint: 'hang the gingerbread back up', y: GY + 2.7, when: () => gb.st === 2, onAct: (S) => { gb.st = 3; gb.t = 0; audio.musicDuck(0.4, 4); touch(S, gb.x, { busy: 3.0, reach: 0.4, kneel: 1.0, look: 3 }); } });
  // 5. the scarf on the ice
  const scAct = W.interact({ x: () => scarf.x, r: 1.4, hint: 'pick up the scarf', y: GY + 2.4, when: () => scarf.st === 2, onAct: (S) => { scarf.st = 3; scarf.t = 0; touch(S, scarf.x, { busy: 1.6, reach: 0.5, kneel: 1.2, look: 2 }); } });
  // 6. Moss on the ice: help him up
  const MS = { st: 0, t: 0, x: 0, v: 0, spin: 0 };
  const mossAct = W.interact({ x: () => MS.x, r: 2.6, hint: 'help Moss up', y: GY + 2.2, when: () => MS.st === 2, onAct: (S) => { MS.st = 3; MS.t = 0; touch(S, MS.x, { busy: 1.8, kneel: 1.6, reach: 0.6, look: 2 }); S.pet = 1.6; } });
  W.bar = (S, nx) => (V.boat && S.px <= HALT + 0.5 ? Math.min(nx, HALT) : nx);
  W.speedK = (S) => (V.cl ? 0.42 : onIce(S.px) ? 0.72 : 1);
  W.dbgMkt = { V, H, horse, gb, scarf, MS, kid, owl, VL, VS, CH, walkers, dancers };   // (test hook)

  // ================================================================ more life (the critic's enrich list E1-E10): everything painted, each thing on the floor
  // it stands on, kept off the walking line (in front of it only low on the ice and the foreground lip) and quiet beside the focal moments
  const EN = { cl: [], clT: 2.5 };
  const ref = (L, n, x, h, dz, o = {}) => L.put(n, x, GY - 0.01, -h * 0.75, { dz, ax: o.ax !== undefined ? o.ax : 0.5, ay: 0, mode: 2, alpha: 0, bright: 0.7, root: 0.4, flip: o.flip });
  // E4: the bullfinch pair on a rose-hip bush by the road; they flit up at the bells (or the sleigh going by) and settle again
  const BUL = W.layer(-4.5, { cap: 8, dynamic: true, page: 4 }), fin = { x: 47.5, st: 0, t: 0, idle: 2 };
  // the near verge of the road, between the sleigh and the lens: the people the sleigh passes on the way stand here, in front of it (behind
  // the road, everyone it passes lined up with its seats for a moment and read as a passenger)
  const RSL = W.layer(1.3, { cap: 8, dynamic: true, page: 2 });
  // (the man carrying his tree home is gone from the ride: on the near verge he covered the camper as the sleigh passed; lead r12, critS5)
  { const y = g(fin.x); BUL.put('shadow', fin.x, y + 0.03, 0.12, { w: 1.2, ay: 0.5, mode: 3, alpha: 0.35 }); BUL.put('sw13', fin.x, y - 0.06, 1.0, { root: 0.02, bright: 0.9 }); }
  fin.b = [[-0.22, 0.86, false, -1], [0.24, 0.72, true, 1]].map(([dx, dy, fl, side], i) => ({ dx, dy, fl, side, i, x: fin.x + dx, y: g(fin.x) + dy,
    p: BUL.put('an5e', fin.x + dx, g(fin.x) + dy, 0.3, { ax: 0.5, ay: 0.1, flip: fl, root: 0, bright: 0.95 }), f: BUL.put('an6e', fin.x + dx, g(fin.x) + dy, 0.34, { ax: 0.5, ay: 0.45, flip: fl, alpha: 0, root: 0, bright: 0.95 }) }));
  // E4: a red squirrel at the foot of the giant trunk by x 20 that races up it in bursts as the sleigh comes
  const tkr = trunks.reduce((a, b) => (abs(b.x - 20) < abs(a.x - 20) ? b : a)), tkx = tkr.x + (tkr.fl ? -1 : 1) * 0.1 * tkr.h * asp(tkr.n) + 0.35,   // (the bark's middle: 0.6 across its painting)
    SQL = W.layer(-8.38, { cap: 4, dynamic: true, page: 4 });
  const sqr = { st: 0, t: 0, x: tkx - 0.35, y: g(tkx) + 0.02, b: 0, sit: SQL.put('sw8', tkx - 0.85, -99, 0.42, { root: 0, bright: 0.85, alpha: 0 }), up: SQL.put('sw7', tkx - 0.35, g(tkx) + 1.3, 0.62, { ay: 0, root: 0, bright: 0.85 }) };
  // E10: a fox along the far edge of the trees on the way down, pausing to watch the sleigh; a hare by the road that bounds off as the horse comes
  const FXL = W.layer(-8.9, { cap: 6, dynamic: true, page: 4 }), fox = { st: 0, t: 0, x: 103, a: 0 };
  fox.tr = FXL.put('an3e', fox.x, g(fox.x), 0.5, { root: 0, bright: 0.82, alpha: 0 }); fox.si = FXL.put('sw9', fox.x, g(fox.x) - 0.02, 0.62, { root: 0, bright: 0.82, alpha: 0 }); fox.sh = FXL.put('shadow', fox.x, g(fox.x) + 0.02, 0.06, { w: 0.8, ay: 0.5, mode: 3, alpha: 0 });
  const HRL = W.layer(-2.4, { cap: 6, dynamic: true, page: 4 }), hare = { st: 0, t: 0, x: 117.5, z: -2.4, y: 0 };
  hare.g = HRL.put('sw11', hare.x, g(hare.x) - 0.02, 0.36, { root: 0, bright: 0.9 }); hare.s = HRL.put('sw10', hare.x, g(hare.x), 0.26, { root: 0, bright: 0.9, alpha: 0 }); hare.sh = HRL.put('shadow', hare.x, g(hare.x) + 0.02, 0.05, { w: 0.5, ay: 0.5, mode: 3, alpha: 0.35 });
  // E2: children sledging down beside the road as the sleigh comes down, one into a drift (up again, laughing); a father pulling a sled back up
  const SLD = W.layer(-5.6, { cap: 24, dynamic: true, page: 2 }), sleds = { st: 0, t: 0, list: [] };
  for (const [n, z, h, dv, dl] of [['sw2', -5.9, 0.98, 2.0, 0.9], ['sw1', -5.4, 0.95, 2.7, 1.7], ['sw0', -3.9, 0.66, 2.4, 0]]) sleds.list.push({ n, z, h, dv, dl, x: 0, v: 0, on: 0, i: SLD.put(n, 0, -99, h, { dz: z - SLD.z, root: 0, bright: 0.92, alpha: 0 }), sh: SLD.put('shadow', 0, -99, 0.06, { dz: z - SLD.z - 0.01, w: h * asp(n) * 0.8, ay: 0.5, mode: 3, alpha: 0 }) });
  // E2: the evening's sled tracks already pressed into the slope, one pair of runner lines down each lane
  { const TRS = W.layer(-5.65, { cap: 130 }); for (const z of [-3.9, -5.4, -5.9]) for (let x = 97 + z * 0.7; x < 141; x += 1.5 + R() * 0.3) TRS.put('pt2f', x, g(x) + 0.006, 0.07, { dz: z - TRS.z, w: 2.2 + R() * 0.6, ax: 0.5, ay: 0.5, root: 0, alpha: 0.42, bright: 0.85, rot: Math.atan(slopeAt(x, 0.6)) }); }
  const DRX = 139.2, DRZ = -3.9, d0 = W.man.meta.swd0, d1 = W.man.meta.swd1, dH = 0.95, dk = dH / d0.oh;   // the drift, its two paintings registered as painted
  // (its own layer at its own depth, owner 2026-11-28: in the sledders' layer the bushes in front drew over the child; the two paintings swap
  // at once under a puff of snow, never half see-through)
  const DRL = W.layer(DRZ + 0.02, { cap: 4, dynamic: true, page: 2 });
  const drift = { st: 0, t: 0, a: DRL.put('swd0', DRX, g(DRX) - 0.1, dH, { root: 0, bright: 0.92, alpha: 0 }), b: DRL.put('swd1', DRX + (d1.x0 + d1.ow / 2 - d0.x0 - d0.ow / 2) * dk, g(DRX) - 0.1 + (d0.y0 + d0.oh - d1.y0 - d1.oh) * dk, d1.oh * dk, { root: 0, bright: 0.92, alpha: 0 }) };
  const dad = Fig(W, RSL, ['sw4', 'sw5'], 1.72, 150, g(150), { shA: 0.35, fade: 0.07 }); dad.alpha(0); dad.d = 0;   // (up the near verge, in front of the sleigh)
  // E3: jackdaws off the church tower at the first stroke of the bell, once round it and back down
  const JDL = W.layer(VZ + 0.7, { cap: 12, dynamic: true, page: 4 }), jd = [];
  for (let i = 0; i < 8; i++) jd.push({ i: JDL.put('sw12', CH.x, -99, 1.0, { ax: 0.5, ay: 0.5, root: 0, alpha: 0, bright: 0.72 }), ph: i / 8 * PI * 2 + R() * 0.5, dl: i * 0.09 + R() * 0.15, r: 3.2 + R() * 2.2, ry: 0.4 + R() * 0.15, fl: R() * 6 });
  // E5: festoons of warm bulbs swagged lamp to lamp across the square (painted bulbs and wire along each sagging span), swaying, twinkling
  const FST = W.layer(-3.05, { cap: 330, dynamic: true, page: 4 }), spans = [];
  { const P = [[165.8, -2.8], [174.0, -3.0], [182, -3.2], [188.6, -3.1], [196.5, -3.1], [203.8, -3.0], [211, -3.0]].map(([x, z]) => [x, g(x) + 3.5 * 0.76, z]);
    for (let j = 0; j < P.length - 1; j++) { const [x0, y0, z0] = P[j], [x1, y1, z1] = P[j + 1], n = Math.max(6, Math.round(Math.hypot(x1 - x0, y1 - y0) / 0.42)), sp = { x0, y0, z0, x1, y1, z1, n, ph: R() * 6, w: [], b: [] };
      for (let i = 0; i < n; i++) sp.w.push(FST.put('fwire', 0, -99, 0.022, { ax: 0.5, ay: 0.5, root: 0, bright: 0.7, dz: lerp(z0, z1, (i + 0.5) / n) - FST.z }));
      for (let i = 1; i < n; i++) sp.b.push({ i: FST.put('fbulb', 0, -99, 0.21, { ax: 0.5, ay: 1, root: 0, bright: 1, dz: lerp(z0, z1, i / n) - FST.z + 0.01 }), gl: FST.put('glowA', 0, -99, 0.62, { ax: 0.5, ay: 0.5, mode: 1, alpha: 0, dz: lerp(z0, z1, i / n) - FST.z + 0.02 }), ph: R() * 6, f: 0.5 + R() * 1.5, u: i / n });
      spans.push(sp); } }
  // E6: life in the village windows (a woman lifting the curtain now and then, a candle on a sill), a man shovelling his step, chimney smoke
  const WIN = { hs0: [0.724, 0.783, 0.132, 0.089], hs1: [0.421, 0.48, 0.13, 0.098], hs3: [0.44, 0.694, 0.145, 0.183] };
  const WNL = W.layer(-13.96, { cap: 24, dynamic: true, page: 2, fog: 0.06 }), wins = [];
  for (const hh of row14) { const w = WIN[hh.n]; if (!w || hh.x < 150 || hh.x > 300) continue; const u = hh.fl ? 1 - w[0] : w[0], A = asp(hh.n), x = hh.x + (u - 0.5) * hh.h * A, y = hh.y + (1 - w[1]) * hh.h;
    const cand = wins.length % 3 === 1, nm = cand ? 'vf12' : 'vf11', ww = w[2] * hh.h * A * 1.22, wh = w[3] * hh.h * 1.22;
    wins.push({ cand, x, y, t: -R() * 9, i: WNL.put(nm, x, y, wh, { w: ww, ax: 0.5, ay: 0.5, root: 0, bright: 0.92, alpha: cand ? 1 : 0, flip: R() < 0.5 }), gl: cand ? WNL.put('glowA', x, y - wh * 0.2, wh * 0.9, { ax: 0.5, ay: 0.5, mode: 1, alpha: 0.3, phase: x }) : null, wh }); }
  const shov = { h: row14.find((hh) => hh.x > PX0 + 3 && hh.x < PX1 - 4) || row14.find((hh) => hh.x > PX0), t: 0, st: 0 };   // (behind the pond: no stall in front of his step)
  if (shov.h) { const hh = shov.h, A = asp(hh.n); shov.x0 = hh.x + (hh.fl ? -1 : 1) * 0.05 * hh.h * A + 0.3; shov.y = hh.y + 0.12; shov.f = Fig(W, WNL, ['vf2', 'vf3'], 1.72, shov.x0, shov.y, { dz: 0.08, shA: 0.3, fade: 0.1 }); }
  const chim = [...row14, ...row24].filter((hh) => hh.n === 'hs3').map((hh) => ({ x: hh.x + ((hh.fl ? 1 - 0.69 : 0.69) - 0.5) * hh.h * asp('hs3'), y: hh.y + (1 - 0.12) * hh.h, z: hh.z + 0.2, t: R() }));
  // E7: the closing beat: carol singers with a lantern by the last lamp, an old couple on the bench under a blanket who wave
  const CRL = W.layer(-3.1, { cap: 16, dynamic: true, page: 2 }), car = [];
  for (const [n, x, z, h] of [['vf4', 265.0, -3.35, 1.84], ['vf5', 266.75, -3.05, 1.22], ['vf6', 267.55, -3.25, 1.3]]) { const m = W.man.meta[n], A = asp(n);
    const c = { n, x, z, h, i: CRL.put(n, x, g(x) - 0.03, h, { dz: z - CRL.z, ax: 1 - m.foot, flip: true, root: 0.02, bright: 0.95 }), ph: car.length * 1.9 };
    CRL.put('shadow', x, g(x) + 0.02, 0.1, { dz: z - CRL.z - 0.01, w: h * A * 0.8, ay: 0.5, mode: 3, alpha: 0.4 });
    if (m.light) { const lx = x + (m.foot - m.light[0]) * h * A, ly = g(x) - 0.03 + (1 - m.light[1]) * h; c.gl = CRL.put('glowA', lx, ly, 1.3, { dz: z - CRL.z + 0.05, ax: 0.5, ay: 0.5, mode: 1, alpha: 0.45, phase: 2 }); W.light(lx, ly, z - 0.4, [1, 0.7, 0.38], 0.6, 4.0, 0.12); }
    car.push(c); }
  const CPL = W.layer(-2.58, { cap: 4, dynamic: true, page: 2 }), cpl = Fig(W, CPL, ['vf1', 'vf0'], 1.24, PX1 + 4.6, g(PX1 + 4.6) - 0.07, { shA: 0.3, fade: 0.25 }); cpl.wv = 0;   // (on the bench's seat, in front of it)
  // E8: the red-sweater skater stops and laughs at Moss's slide, the scarf girl giggles; her mother steps in when the scarf comes back
  const LGL = W.layer(-6.38, { cap: 4, dynamic: true, page: 2 }), lg = { t: 0, on: 0, i: LGL.put('il4', 0, -99, 1.8, { root: 0.02, alpha: 0 }), r: ref(LGL, 'il4', 0, 1.8, 0) };
  const MOL = W.layer(KDZ - 0.45, { cap: 6, dynamic: true, page: 2 }), mom = { st: 0, t: 0, x: KDX - 1.75 }, giggle = { t: 0, done: 0 };
  mom.f = Fig(W, MOL, ['il9', 'il8'], 1.66, mom.x, g(mom.x), { shA: 0.45, fade: 0.12 });   // (her standing painting reaches left: first to the fire basket's warmth, at the end mirrored onto the girl's shoulder)
  // E1: on the near ice, low in the frame: a girl pushing her little brother on a kick-sled, a grandfather teaching a toddler with a chair;
  // a dropped mitten, a pair of skates tied by the laces at the shore, a broom
  const NIL = W.layer(1.0, { cap: 20, dynamic: true, page: 2 }), NILB = W.layer(-1.1, { cap: 14, dynamic: true, page: 2 }), ice = [];   // (NILB: both pairs, behind the walk line: the kick-sled in front of the walk hid the camper's body as he overtook it; critS5)
  for (const [p, h, z, v, x, d] of [[['il0', 'il1'], 1.52, -1.45, 0.68, PX0 + 9, 1], [['il2', 'il3'], 1.74, -1.1, 0.42, PX1 - 9, -1]]) {
    const LL = z < 0 ? NILB : NIL, f = Fig(W, LL, p, h, x, GY, { dz: z - LL.z, shA: 0.3, fade: 0.1, flip: d < 0 }); ice.push({ p, h, z, v, x, d, f, L: LL, t: R() * 3, cv: v, r: p.map((n) => ref(LL, n, x, h * W.man.meta[n].oh / W.man.meta[p[0]].oh, z - LL.z - 0.01, { ax: f.ax[0], flip: d < 0 })) }); }
  { NIL.put('il5', 233.4, GY - 0.005, 0.14, { dz: 2.8 - NIL.z, root: 0, bright: 0.9 }); NIL.put('sw6', 239.8, GY - 0.01, 0.3, { dz: 3.0 - NIL.z, root: 0, bright: 0.9, flip: true }); NIL.put('shadow', 239.8, GY + 0.005, 0.05, { dz: 2.99 - NIL.z, w: 1.0, ay: 0.5, mode: 3, alpha: 0.3 });
    const a7 = asp('il7'), bh = 1.25 / Math.hypot(a7, 1); NIL.put('il7', 246.2, GY + 0.05, bh, { dz: 3.2 - NIL.z, ax: 0.5, ay: 0.5, rot: -Math.atan2(1, a7) * 0.97, root: 0, bright: 0.88 });
    NIL.put('il6', PX1 + 1.05, g(PX1 + 1.05) - 0.02, 0.32, { dz: 1.2 - NIL.z, root: 0, bright: 0.88 }); NIL.put('shadow', PX1 + 1.05, g(PX1 + 1.05) + 0.01, 0.05, { dz: 1.19 - NIL.z, w: 0.45, ay: 0.5, mode: 3, alpha: 0.35 }); }
  // E9: the foreground lip of the market dressed with soft dark festive things (a bundle of trees for sale, crates of fir, a sled with a
  // parcel, a lantern post in greenery), low, so they frame the square without reaching the walking line
  const FGP = W.layer(2.3, { cap: 12, page: 4 });
  for (const [n, x, h, fl] of [['vf8s', 167.5, 1.35, false], ['pr7s', 178.8, 0.95, true], ['vf10s', 187.4, 0.62, false], ['vf9s', 199.6, 1.3, false], ['vf8s', 211.0, 1.2, true]]) {
    const sink = n === 'vf10s' ? 0.42 : 0.88; FGP.put(n, x, g(x) - sink, h, { flip: fl, root: 0, bright: 0.4 });
    if (n === 'vf9s') { const m = W.man.meta.vf9, lx = x + (m.light[0] - 0.5) * h * asp(n) * (fl ? -1 : 1), ly = g(x) - sink + (1 - m.light[1]) * h; FGP.put('glowA', lx, ly, 0.9, { ax: 0.5, ay: 0.5, mode: 1, alpha: 0.5, phase: 4 }); FGP.put('spark', lx, ly, 0.3, { ax: 0.5, ay: 0.5, mode: 1, alpha: 0.6, phase: 6 }); } }

  // the new layers were made last: slot each one back into depth order, just under the first-made layer standing in front of it
  { delete W.layer; const mine = ZL.slice(ZL.indexOf(BUL));
    // (never under the ground sheets: a layer slotted before the floor was drawn would be painted over by it)
    const fl = Math.max(-1e9, ...(W.groundRidges || []).map((r) => (r.mesh ? r.mesh.renderOrder : -1e9)));
    for (const L of mine) { const front = ZL.filter((q) => mine.indexOf(q) < 0 && q.z > L.z).map((q) => q.s.mesh.renderOrder).filter((o) => o > fl); if (front.length) L.s.mesh.renderOrder = Math.max(fl + 0.01, Math.min(...front) - 0.02 - 0.001 * mine.indexOf(L)); } }
  { const st = document.createElement('style'); st.id = 'mk-hint-style'; st.textContent = 'body.mk-hint #hint{background:rgba(16,22,44,.8)!important;color:#f6eedc!important;padding:.5em 1.1em!important;border-radius:999px!important}body.mk-hint #reach{background:rgba(16,22,44,.86)!important}'; if (!document.getElementById('mk-hint-style')) document.head.appendChild(st); document.body.classList.add('mk-hint');
    W.keep({ dispose: () => { if (W.camper) W.camper.reachAt = null; document.body.classList.remove('mk-hint'); const e = document.getElementById('mk-hint-style'); if (e) e.remove(); } }); }
  // (owner 2026-11-28: a snow bank drawn over nearer firs, a deer over the forest floor...) every background layer between the far
  // walls and the actors is drawn strictly back to front by its depth: the same draw slots, handed out in depth order
  { const band = ZL.filter((L) => L.z > -12 && L.z < -0.2 && L !== GBL && L.s.mesh.renderOrder < W.dogBack.mesh.renderOrder);
    const ros = band.map((L) => L.s.mesh.renderOrder).sort((a, b) => a - b);
    band.slice().sort((a, b) => a.z - b.z || a.s.mesh.renderOrder - b.s.mesh.renderOrder).forEach((L, i) => { L.s.mesh.renderOrder = ros[i]; }); }
  // (the mother stands beside the fire basket, in front of its glow: drawn after it, the glow no longer washes her coat out)
  MOL.s.mesh.renderOrder = Math.max(MOL.s.mesh.renderOrder, FBL.s.mesh.renderOrder + 0.005);
  W.dbgEn = { sz: () => szCheck([...walkers.map((c) => ['w:' + c.frames[0], c.x, g(c.x), c.zz !== undefined ? c.zz : c.z, c.h]), ...sleds.list.filter((q) => q.on === 1 || (!q.on && q.x0 !== undefined)).map((q) => [q.n, q.x, g(q.x), q.z, q.h]), ['deer', deer.x, g(deer.x), -11, 1.5], ['fox', fox.x, g(fox.x), -8.9, 0.5], ['hare', hare.x, g(hare.x), hare.z, 0.4], ['raven', RVX, g(RVX), -3.9, 1.15]]), V, ZL, FBF, FBL, SPK, BSP, INB, DVL, driver, SLD, sqr, tkx, fin, deer, fox, hare, sleds, drift, dad, jd, spans, wins, shov, car, cpl, lg, mom, giggle, ice, EN };   // (test hook)
  // round 2 ideas: two children rolling a big snowball up to the snowman; on the pond's far side an old man ice-fishing and a curling pair
  const SNB = W.layer(-2.9, { cap: 4, dynamic: true, page: 2 }), snb = { st: 0, d: 0, x: 167.6 };   // (clear ground between the horse trough and the snowman)
  snb.f = Fig(W, SNB, ['ex0', 'ex1'], 1.2, snb.x, g(snb.x), { shA: 0.35, fade: 0.08 });
  const IC2 = W.layer(-8.0, { cap: 16, dynamic: true, page: 2 }), crl = { st: 0, t: 0, x0: 230.2, x1: 236.4, sx: 230.2 };
  const fisher = Fig(W, IC2, ['ex2'], 1.35, PX1 - 5.6, GY, { shA: 0.3 }); IC2.s.look(ref(IC2, 'ex2', PX1 - 5.6, 1.35, -0.01, { ax: fisher.ax[0] }), 0.2);
  const curler = Fig(W, IC2, ['ex4'], 1.05, crl.x0 - 1.1, GY, { shA: 0.3, dz: 0.1 }); curler.r = ref(IC2, 'ex4', crl.x0 - 1.1, 1.05, 0.09, { ax: curler.ax[0] });
  crl.stone = IC2.put('ex7', crl.sx, GY - 0.01, 0.3, { root: 0, alpha: 0 }); crl.sr = ref(IC2, 'ex7', crl.sx, 0.3, -0.01);
  const sweeper = Fig(W, IC2, ['ex5', 'ex6'], 1.72, crl.sx + 0.9, GY, { shA: 0.3, fade: 0.06, dz: 0.05 }); sweeper.r = ['ex5', 'ex6'].map((n) => ref(IC2, n, crl.sx + 0.9, 1.72, 0.04, { ax: sweeper.ax[0] }));
  for (const r of [curler.r]) IC2.s.look(r, 0.2);
  // (owner v3, 2026-11-30: these two layers were made after the depth slotting above, so they kept the last draw slots and the snowball
  // children were painted OVER Moss and the camper walking in front of them. Slot them into depth order too: just under the first
  // layer standing in front of each, never under the ground sheets, always under the actors)
  { const fl = Math.max(-1e9, ...(W.groundRidges || []).map((r) => (r.mesh ? r.mesh.renderOrder : -1e9))), act = W.dogBack.mesh.renderOrder;
    for (const L of [IC2, SNB]) { const front = ZL.filter((q) => q.z > L.z).map((q) => q.s.mesh.renderOrder).filter((o) => o > fl && o < act); L.s.mesh.renderOrder = Math.max(fl + 0.01, (front.length ? Math.min(...front) : act) - 0.015); } }
  W.dbgEn.lateL = [IC2, SNB];   // (test hook)
  W.ticks.push((S, dt, T) => {
    if (abs(S.camX - snb.x) < 24) { if (snb.st === 0 && !V.boat && S.px > 158) snb.st = 1;
      if (snb.st === 1) { const v = 0.22 * dt; snb.x += v; snb.d += v; snb.f.move(snb.x, g(snb.x)); snb.f.set(Math.floor(snb.d / 0.42) % 2); if (snb.x > 168.35) { snb.st = 2; snb.f.set(0); } } }
    if (abs(S.camX - 240) < 28) {
      if (crl.st === 0) { IC2.s.look(crl.stone, 0); if (!V.boat && S.px > PX0 - 1) { crl.st = 1; crl.t = 0; } }
      else { crl.t += dt; const u = crl.st === 1 ? clamp(crl.t / 5, 0, 1) : 1, e = 1 - (1 - u) * (1 - u); crl.sx = lerp(crl.x0, crl.x1, e);
        IC2.s.look(crl.stone, sstep(0, 0.2, crl.t)); IC2.s.move(crl.stone, crl.sx, GY - 0.01, IC2.z); IC2.s.move(crl.sr, crl.sx, GY - 0.012, IC2.z - 0.01); IC2.s.look(crl.sr, 0.2 * sstep(0, 0.2, crl.t));
        const sw = crl.st === 1 && u < 0.9, wx = crl.sx + 0.85; sweeper.move(wx, GY); sweeper.set(sw ? (frac(crl.t * 2.3) < 0.5 ? 0 : 1) : 0);
        for (let q = 0; q < 2; q++) { IC2.s.move(sweeper.r[q], wx, GY - 0.012, sweeper.z - 0.01); IC2.s.look(sweeper.r[q], 0.2 * sweeper.w[q]); }
        if (crl.st === 1 && u >= 1) crl.st = 2; } }
  });
  W.ticks.push((S, dt, T) => {
    const px = S.px, cx = S.camX, bells = H.cocoa && !H.cocoa.fin && H.cocoa.t > 0.45;
    // ---- the bullfinches
    if (abs(cx - fin.x) < 30) { if (fin.st === 0 && ((bells && abs(px - fin.x) < 12) || (V.boat && px > fin.x - 2.5))) { fin.st = 1; fin.t = 0; sfx('mk_finch', { g: 0.5, pan: clamp((fin.x - px) / 10, -0.8, 0.8) }); }
      if (fin.st === 1) fin.t += dt;
      fin.idle -= dt; const turn = fin.idle < 0; if (turn) fin.idle = 1.5 + Math.random() * 3;
      for (const b of fin.b) { const u = fin.st === 1 ? clamp((fin.t - b.i * 0.18) / 2.8, 0, 1) : 0, fly = u > 0 && u < 1;
        if (turn && !fly && Math.random() < 0.5) { b.fl = !b.fl; BUL.s.frame(b.p, F('an5e'), b.fl); }
        const ox = b.side * 1.5 * sin(PI * u) * (1 - 0.3 * u), oy = 1.7 * sin(PI * Math.min(1, u * 1.15)) + 0.012 * sin(T * 3 + b.i), vx = b.side * cos(PI * u);
        if (fly) { BUL.s.frame(b.f, F('an6e'), vx < 0); BUL.s.move(b.f, b.x + ox, b.y + oy, BUL.z); BUL.s.size(b.f, 0.34 * asp('an6e'), 0.34 * (0.72 + 0.28 * abs(sin(T * 26 + b.i)))); }
        BUL.s.look(b.f, fly ? 1 : 0); BUL.s.look(b.p, fly ? 0 : 1); if (!fly) BUL.s.move(b.p, b.x, b.y + (u >= 1 ? 0 : 0.008 * abs(sin(T * 2.2 + b.i * 2))), BUL.z); }
      if (fin.st === 1 && fin.t > 3.4) fin.st = 2; }
    // ---- the squirrel: a look, then up the trunk in quick bursts with pauses, out of the top of the picture
    if (abs(cx - tkx) < 26) { if (sqr.st === 0) { SQL.s.move(sqr.up, sqr.x, g(tkx) + 1.3, SQL.z); SQL.s.rot(sqr.up, frac(T * 0.4) < 0.1 ? 0.05 * sin(T * 40) : 0); } if (sqr.st === 0 && (px > tkx - 9 || bells)) { sqr.st = 1; sqr.t = 0; }
      if (sqr.st === 1) { sqr.t += dt; const t = sqr.t;
        if (t < 0.85) { SQL.s.rot(sqr.up, 0.06 * sin(t * 22) * (t < 0.5 ? 1 : 0)); sqr.b = 1.3; SQL.s.move(sqr.up, sqr.x, g(tkx) + 1.3, SQL.z); }
        else { const ph = (t - 0.85) % 0.9, run = ph < 0.42; if (run) sqr.b += 2.6 * dt; SQL.s.move(sqr.up, sqr.x + 0.03 * sin(t * 40) * (run ? 1 : 0), g(tkx) + sqr.b, SQL.z);
          SQL.s.size(sqr.up, 0.62 * asp('sw7') * (run ? 0.94 : 1), 0.62 * (run ? 1.06 + 0.05 * sin(t * 44) : 1)); SQL.s.rot(sqr.up, run ? 0 : 0.05 * sin(t * 18)); if (sqr.b > 9) { sqr.st = 2; SQL.s.look(sqr.up, 0); } } } }
    // ---- the deer lift their heads at the bells or as the sleigh comes near, ears flick, and go back to grazing
    if (abs(cx - deer.x) < 30) { if (deer.st === 0 && ((bells && abs(px - deer.x) < 15) || (V.boat && px > deer.x - 10))) { deer.st = 1; deer.t = 0; }
      if (deer.st === 1) { deer.t += dt; const up = deer.t > 0.15 && deer.t < 7 ? 1 : 0, up2 = deer.t > 0.45 && deer.t < 8 ? 1 : 0; deer.k = lerp(deer.k, up, ease(dt, 7)); deer.k2 = lerp(deer.k2 || 0, up2, ease(dt, 7));
        DEER.s.look(deer.a0, 1 - deer.k); DEER.s.look(deer.a1, deer.k); DEER.s.look(deer.b0, 1 - deer.k2); DEER.s.look(deer.b1, deer.k2);
        const fl = (deer.t > 1.6 && deer.t < 1.75) || (deer.t > 3.9 && deer.t < 4.02) ? 0.03 : 0; DEER.s.rot(deer.a1, fl); DEER.s.rot(deer.b1, (deer.t > 2.5 && deer.t < 2.62) ? -0.03 : 0);
        if (deer.t > 9) { deer.st = 2; } } }
    // ---- the fox: in from the left along the trees, sits to watch the sleigh go by, trots on
    if (fox.st > 0 || (V.sig >= 3 && px > 100 && px < 125)) if (fox.st < 4) { if (fox.st === 0) { fox.st = 1; fox.x = px - 3; fox.x0 = fox.x; }
      const step = (v) => { fox.x += v * dt; FXL.s.move(fox.tr, fox.x, g(fox.x) + 0.035 * abs(sin(T * 9.5)), FXL.z); FXL.s.size(fox.tr, 0.5 * asp('an3e'), 0.5 * (0.97 + 0.04 * abs(sin(T * 9.5)))); FXL.s.move(fox.sh, fox.x, g(fox.x) + 0.02, FXL.z - 0.01); };
      fox.a = Math.min(1, fox.a + dt);
      if (fox.st === 1) { step(2.6); FXL.s.look(fox.tr, fox.a); FXL.s.look(fox.sh, 0.3 * fox.a); if (fox.x > fox.x0 + 6) { fox.st = 2; fox.t = 0; } }
      else if (fox.st === 2) { fox.t += dt; const k = sstep(0, 0.3, fox.t) * (1 - sstep(1.9, 2.2, fox.t)); FXL.s.look(fox.tr, 1 - k); FXL.s.look(fox.si, k); FXL.s.move(fox.si, fox.x + 0.05, g(fox.x) - 0.02, FXL.z); if (fox.t > 2.2) fox.st = 3; }
      else if (fox.st === 3) { step(2.8); const out = 1 - sstep(fox.x0 + 14, fox.x0 + 17, fox.x); FXL.s.look(fox.tr, out); FXL.s.look(fox.sh, 0.3 * out); if (fox.x > fox.x0 + 17) fox.st = 4; } }
    // ---- the hare: sat by the road; off in long bounds back up the field as the horse comes
    if (abs(cx - hare.x) < 26 && hare.st < 2) { const hx = px + HDX;
      if (hare.st === 0) { HRL.s.move(hare.g, hare.x, g(hare.x) - 0.02 + 0.006 * sin(T * 7), HRL.z); if (hx > hare.x - 4.5) { hare.st = 1; hare.t = 0; } }
      else { hare.t += dt; const t = hare.t, ph = (t % 0.34) / 0.34, air = ph < 0.6; hare.x += 4.6 * dt; hare.z -= 2.0 * dt; const y = g(hare.x) + (air ? 0.3 * sin(PI * ph / 0.6) : 0), a = 1 - sstep(1.2, 1.6, t);
        HRL.s.move(hare.s, hare.x, y, hare.z); HRL.s.move(hare.g, hare.x, g(hare.x) - 0.02, hare.z); HRL.s.move(hare.sh, hare.x, g(hare.x) + 0.02, hare.z - 0.01);
        HRL.s.look(hare.s, air ? a : 0); HRL.s.look(hare.g, air ? 0 : a); HRL.s.look(hare.sh, 0.35 * a * (air ? 0.6 : 1)); if (t > 1.6) hare.st = 2; } }
    // ---- the sledging
    if (sleds.st === 0 && V.boat && px > 99 && px < 130) { sleds.st = 1; sleds.t = 0; sfx('mk_sledkids', { g: 0.4, pan: -0.4 }); dad.alpha(1); dad.move(cx + 15, g(cx + 15)); dad.d = 0; }
    if (sleds.st === 1) { sleds.t += dt;
      // the children wait on their sleds at the top of the run, ahead of the sleigh, and push off as it comes level, racing it down: always
      // ahead of its screen box, never behind its seats
      for (const s of sleds.list) { if (!s.on) { if (s.x0 === undefined) { s.x0 = cx + 15 + s.dl * 1.6; s.x = s.x0; s.v = 0; }
          const sp = szSpan(s.x, g(s.x), s.z), a = sstep(cx - 14, cx - 11.5, s.x) * (1 - sstep(cx + 12, cx + 15, s.x)), r = Math.atan(slopeAt(s.x, 0.8)) + 0.28;
          SLD.s.move(s.i, s.x, g(s.x) - 0.05, s.z); SLD.s.rot(s.i, r); SLD.s.look(s.i, a); SLD.s.move(s.sh, s.x, g(s.x) + 0.02, s.z - 0.01); SLD.s.look(s.sh, 0.3 * a);
          if ((sp && s.x - sp[1] < 2.2 + 0.3 * s.h) || s.x < cx + 3) { s.on = 1; s.v = 1.2; } continue; }
        if (s.on !== 1) continue; s.v = lerp(s.v, Math.max(S.vel, 1) + (s.n === 'sw0' && s.x > cx + 4.5 ? 0.1 : s.dv), ease(dt, 1.6)); s.x += s.v * dt;   // (the one who tumbles keeps in the picture)
        const sl = slopeAt(s.x, 0.8), r = Math.atan(sl) + 0.28, a = sstep(cx - 14, cx - 11.5, s.x) * (1 - sstep(cx + 12, cx + 15, s.x));
        SLD.s.move(s.i, s.x, g(s.x) - 0.05 + 0.01 * sin(T * 30 + s.dv), SLD.z + s.z - SLD.z); SLD.s.rot(s.i, r); SLD.s.look(s.i, a); SLD.s.move(s.sh, s.x, g(s.x) + 0.02, SLD.z + s.z - SLD.z - 0.01); SLD.s.look(s.sh, 0.3 * a);
        if (s.n === 'sw0' && s.x > DRX - 0.6 && drift.st === 0) { s.on = 2; SLD.s.look(s.i, 0); SLD.s.look(s.sh, 0); drift.st = 1; drift.t = 0; W.puff(DRX - 0.3, g(DRX) + 0.3, { name: 'snowP', n: 16, size: 0.12, grow: 1.8, up: 1.2, vx: 0.8, spread: 0.6, life: 1.3, alpha: 0.6, grav: -2.2, z: DRZ + 0.05 }); }
        if (s.x > LEN || (s.n !== 'sw0' && s.x > cx + 16)) { s.on = 2; SLD.s.look(s.i, 0); SLD.s.look(s.sh, 0); } }
      // the father, up the hill: one painted stride per ground covered, so his boots never skate
      if (dad.on !== 2) { const dx = 0.95 * dt; dad.d += dx; dad.move(dad.x - dx, g(dad.x - dx)); dad.set(Math.floor(dad.d / 0.62) % 2); if (dad.x < cx - 17) { dad.alpha(0); dad.on = 2; } }
      if (dad.on === 2 && sleds.list.every((q) => q.on === 2)) sleds.st = 2; }
    if (drift.st === 1) { drift.t += dt; const t = drift.t; DRL.s.look(drift.a, t < 1.95 ? 1 : 0); DRL.s.look(drift.b, t < 1.95 ? 0 : 1);
      if (t > 1.9 && !drift.up) { drift.up = 1; W.puff(DRX + 0.5, g(DRX) + 0.45, { name: 'snowP', n: 8, size: 0.09, grow: 1.6, up: 0.6, spread: 0.4, life: 1.0, alpha: 0.5, grav: -2, z: DRZ + 0.05 }); if (abs(DRX - px) < 14) sfx('mk_kid', { g: 0.35, rate: 1.15, pan: 0.3 }); } }
    // ---- snow clumps: one slips off a high bough every few seconds behind the sleigh, falls trailing powder, bursts on the snow below
    if (cx < 96) { EN.clT -= dt; if (EN.clT < 0) { EN.clT = 3 + Math.random() * 3; const x = cx + (Math.random() - 0.35) * 16, z = -6 - Math.random() * 3, y = g(x) + 4.5 + Math.random() * 3;
        W.puff(x, y, { name: 'snowP', n: 5, size: 0.08, grow: 1.4, up: 0.05, vx: 0.2, spread: 0.14, life: 0.8, alpha: 0.6, grav: -0.6, z }); EN.cl.push({ x, y, z, vy: 0, e: 0 }); } }
    for (let i = EN.cl.length - 1; i >= 0; i--) { const c = EN.cl[i]; c.vy -= 7.5 * dt; c.y += c.vy * dt; c.e -= dt;
      if (c.e < 0) { c.e = 0.045; W.puff(c.x, c.y, { name: 'snowP', n: 1, size: 0.15, grow: 1.3, up: 0, spread: 0.05, life: 0.3, alpha: 0.75, grav: 0, z: c.z }); }
      if (c.y < g(c.x) + 0.1) { W.puff(c.x, g(c.x) + 0.15, { name: 'snowP', n: 12, size: 0.13, grow: 1.9, up: 0.55, spread: 0.6, life: 1.3, alpha: 0.55, grav: -1.4, z: c.z }); if (abs(c.x - px) < 10) sfx('mk_flop', { g: 0.3, pan: clamp((c.x - px) / 10, -0.8, 0.8) }); EN.cl.splice(i, 1); } }
    // ---- the jackdaws round the tower
    JDL.s.mesh.position.y = VL.s.mesh.position.y;
    if (H.bell && V.sig >= 1 && cx < 150) { EN.jt = (EN.jt || 0) + dt; const t0 = EN.jt;
      for (const b of jd) { const t = t0 - b.dl; if (t < 0 || t > 9) { JDL.s.look(b.i, 0); continue; }
        const u = clamp(t / 8, 0, 1), th = b.ph + u * PI * 2, lift = sstep(0, 0.12, u) * (1 - sstep(0.85, 1, u)), cxw = CH.x + b.r * cos(th) * lift, cyw = VTOP - 0.27 * VH + (b.r * b.ry * sin(th) + 2.2) * lift;
        JDL.s.frame(b.i, F(frac(T * 7 + b.fl) < 0.5 ? 'sw12' : 'sw14'), -sin(th) < 0); JDL.s.move(b.i, cxw, cyw, JDL.z); JDL.s.look(b.i, sstep(0, 0.04, u) * (1 - sstep(0.94, 1, u))); }
      if (!EN.jsnd) { EN.jsnd = 1; sfx('mk_jackdaws', { g: 0.22, rev: 0.5 }); } }
    // ---- the festoons: the sag breathes in the air, each bulb twinkling
    if (cx > 150 && cx < 226) for (const sp of spans) { const sag = 0.42 + 0.035 * sin(T * 0.8 + sp.ph), pt = (u) => [lerp(sp.x0, sp.x1, u), lerp(sp.y0, sp.y1, u) - sag * 4 * u * (1 - u)];
      for (let i = 0; i < sp.n; i++) { const a = pt(i / sp.n), b = pt((i + 1) / sp.n); FST.s.move(sp.w[i], (a[0] + b[0]) / 2, (a[1] + b[1]) / 2); FST.s.size(sp.w[i], Math.hypot(b[0] - a[0], b[1] - a[1]) * 1.06, 0.022); FST.s.rot(sp.w[i], Math.atan2(b[1] - a[1], b[0] - a[0])); }
      for (const b of sp.b) { const p = pt(b.u); FST.s.move(b.i, p[0], p[1] + 0.012); FST.s.rot(b.i, 0.05 * sin(T * 1.3 + b.ph)); FST.s.move(b.gl, p[0], p[1] - 0.11); FST.s.look(b.gl, 0.5 + 0.2 * sin(T * b.f + b.ph)); } }
    // ---- the windows and the shoveller, the chimneys
    if (cx > 140) { for (const w of wins) { if (w.cand) { WNL.s.look(w.i, 1, 0.88 + 0.1 * sin(T * 11 + w.x) * sin(T * 3.7)); continue; }
        w.t += dt; const c = 14, t = ((w.t % c) + c) % c; WNL.s.look(w.i, sstep(0, 0.9, t) * (1 - sstep(4.6, 5.5, t))); }
      if (shov.f && abs(cx - shov.x0) < 30) { shov.t += dt; const t = shov.t % 2.6, f = shov.f;
        if (t < 1.25) { f.set(0); f.move(shov.x0 + 0.28 * sstep(0, 1.25, t), shov.y); } else if (t < 1.75) { f.set(1); if (!shov.toss) { shov.toss = 1; const tip = shov.x0 + 0.28 + 0.62 * 1.72 * asp('vf3') * 0.5; W.puff(tip, shov.y + 0.55, { name: 'snowP', n: 7, size: 0.08, grow: 1.6, up: 0.9, vx: 0.9, spread: 0.18, life: 0.9, alpha: 0.55, grav: -2.4, z: -13.8 }); if (abs(shov.x0 - px) < 12) sfx('mk_shovel', { g: 0.18, pan: clamp((shov.x0 - px) / 12, -0.8, 0.8) }); } }
        else { f.set(0); shov.toss = 0; f.move(shov.x0 + 0.28 * (1 - sstep(1.75, 2.6, t)), shov.y); } }
      EN.smT = (EN.smT || 0) - dt; if (EN.smT < 0) { EN.smT = 0.55; for (const c of chim) if (abs(c.x - cx) < 34) W.puff(c.x, c.y, { name: 'breath', n: 1, size: 0.35, grow: 3.2, up: 0.42, vx: -0.12, spread: 0.08, life: 3.6, alpha: 0.1, grav: 0.02, z: c.z }); } }
    // ---- the carol singers: swaying in time, breath on each line; the carol in the air near them; the old couple wave once
    if (cx > 240) { const bar = 60 / 116 * 3;
      for (const c of car) { const k = T / bar * PI * 2 + c.ph; CRL.s.rot(c.i, 0.014 * sin(k * 0.5)); c.bt = (c.bt || 0) - dt;
        if (c.bt < 0 && abs(c.x - cx) < 16) { c.bt = bar * (c.n === 'vf4' ? 0.5 : 1) * (0.9 + Math.random() * 0.2); const hx = c.x - 0.14 * (c.n === 'vf4' ? 2.6 : 1), hy = g(c.x) + c.h * 0.86; W.puff(hx, hy, { name: 'breath', n: 2, size: 0.05, grow: 2.2, up: 0.14, vx: -0.18, spread: 0.04, life: 1.2, alpha: 0.18, grav: 0.04, z: c.z + 0.05 }); } }
      if (!cpl.wv && px > PX1 + 1.2 && !V.boat) { cpl.wv = 1; cpl.set(1); EN.cw = 2.6; W.camIn = { wave: true }; H.waveT = 2.2; notice(S, PX1 + 4.6, 2.2, 1.5); }
      if (EN.cw > 0) { EN.cw -= dt; if (EN.cw <= 0) cpl.set(0); } }
    if (beds.carol) { const d = abs(cx - 266); beds.carol.set(0.6 * (1 - sstep(5, 24, d)), clamp((266 - cx) / 14, -0.7, 0.7)); }
    // ---- Moss and the falling snow: standing about, now and then he snaps at a flake (a hop, the flake gone in a tiny puff at his nose)
    if (!V.boat && !S.busy && abs(S.vel) < 0.1 && S.dog && (S.dog.speed || 0) < 0.1 && MS.st !== 1 && MS.st !== 2) { EN.snap = (EN.snap || 0) + dt; if (EN.snap > 6 + (EN.snapW || 0)) { EN.snap = 0; EN.snapW = Math.random() * 6; S.dogJump = true; const m = W.dog && W.dog.mouth; if (m) W.puff(S.dog.x + m[0] * S.dog.facing, S.dog.y + m[1] + 0.15, { name: 'snowP', n: 3, size: 0.03, grow: 1.2, up: 0.2, spread: 0.05, life: 0.5, alpha: 0.7, grav: -0.5, z: S.dog.z + 0.1 }); } } else EN.snap = 0;
    // ---- E8: the laugh at Moss's slide, the giggle; the mother at the scarf's return
    if (MS.st === 1 && !lg.on) { const k = skaters[0]; lg.on = 1; if (abs(k.x - MS.x0) < 14) { lg.t = 0; lg.k = k; k.hold = 2.6; const fl = MS.xt > k.x; LGL.s.frame(lg.i, F('il4'), fl); LGL.s.frame(lg.r, F('il4'), fl); } }
    if (lg.k && lg.t < 2.6) { const k = lg.k, f = k.f; lg.t += dt; const a = sstep(0, 0.25, lg.t) * (1 - sstep(2.3, 2.6, lg.t)); f.alpha(1 - a); for (const r of k.r) SKL.s.look(r, 0.22 * (1 - a));
      LGL.s.move(lg.i, k.x, GY + 0.015 * abs(sin(lg.t * 15)) * (lg.t < 1.8 ? 1 : 0), f.z + 0.01); LGL.s.look(lg.i, a); LGL.s.move(lg.r, k.x, GY - 0.01, f.z); LGL.s.look(lg.r, 0.22 * a); if (lg.t >= 2.6) { f.alpha(1); lg.k = null; } }
    if (MS.st === 1 && !giggle.done) { giggle.done = 1; giggle.t = 1.9; giggle.was = kid.cur; kid.set(scarf.st >= 4 ? 7 : 3); sfx('mk_kid', { g: 0.4, rate: 1.1 }); }
    if (giggle.t > 0) { giggle.t -= dt; kid.move(kid.x, g(kid.x) + 0.018 * abs(sin(giggle.t * 16))); if (giggle.t <= 0) { kid.move(kid.x, g(kid.x)); if (kid.cur === 3 || kid.cur === 7) kid.set(giggle.was); } }
    if (mom.st === 0 && scarf.st === 4 && scarf.gave) { mom.st = 1; mom.t = 0; mom.f.set(1); }
    if (mom.st === 1) { mom.t += dt; const u = sstep(0, 0.75, mom.t), x = lerp(KDX - 1.75, KDX - 0.62, u); mom.f.move(x, g(x) + 0.02 * abs(sin(mom.t * 9)) * (u < 1 ? 1 : 0)); if (mom.t > 0.75 && !mom.turned) { mom.turned = 1; mom.f.face(true); mom.f.set(0); } mom.f.rot = mom.t > 1.0 && mom.t < 2.2 ? 0.035 * sin((mom.t - 1.0) * PI * 3.3) : 0; if (mom.t > 2.4) mom.st = 2; }
    // ---- the near ice: glide, kick, turn at the shore (and short of the camper, so nobody crosses in front of the walk)
    for (const k of ice) { const f = k.f; k.t += dt; const lo = PX0 + 3.2, hi = PX1 - 3.2, ahead = k.d > 0 ? px - k.x : k.x - px, aheadM = k.d > 0 ? MS.x - k.x : k.x - MS.x, blocked = k.st !== 'turn' && ((!V.boat && onIce(px) && ahead > 0 && ahead < 4.2) || (MS.st >= 1 && MS.st <= 3 && aheadM > 0 && aheadM < 3.6));
      if (k.st !== 'turn') { const st = frac(k.t * 0.5); f.set(st < 0.5 ? 0 : 1); k.cv = k.v * (0.8 + 0.2 * sin(k.t * PI)); k.x += k.d * k.cv * dt; if ((k.d > 0 && k.x > hi) || (k.d < 0 && k.x < lo) || blocked) { k.st = 'turn'; k.tt = 0; } }
      else { k.tt += dt; k.x += k.d * k.cv * Math.max(0, 1 - k.tt / 0.9) * dt; if (k.tt > 0.9 && !k.fl2) { k.fl2 = 1; k.d = -k.d; f.face(k.d < 0); for (let q = 0; q < k.r.length; q++) k.L.s.frame(k.r[q], F(k.p[q]), k.d < 0); } if (k.tt > 1.4) { k.st = 'glide'; k.fl2 = 0; } }
      f.move(k.x, GY, f.z); for (let q = 0; q < k.r.length; q++) { k.L.s.move(k.r[q], k.x, GY - 0.01, f.z - 0.01); k.L.s.look(k.r[q], 0.22 * f.w[q]); } }
  });

  // Moss: scripted while sliding on the ice, fetching his biscuit, sniffing the horse, carrying the scarf
  W.dogCtl = (S, d, dt) => {
    if (V.boat) return false;
    // out of the back compartment: a moment's look, then one hop up out of it, over the dip in the near side just ahead of him (his paws
    // clear its rim), and down onto the snow in front of the sleigh; only there does he walk, on along its side and past its front
    // (r19: he hopped from his floor straight along a low arc, through the side wall, and stood up out of the hull's foot)
    if (H.cl && ((H.cl.dg || 0) < 2.9 || !H.cl.done)) { const c = H.cl; c.dg = (c.dg || 0) + dt; const t = c.dg, hf = g(HALT) - 0.05, x0 = HALT + HULL.dogX, y0 = hf + 0.02 + HULL.dogY, x1 = HALT + 0.35, y1 = g(x1), x2 = HALT + 2.0;   // (he waits past the curl, out of the lantern's glow)
      const xr = HALT + (0.4 - 0.5) * SW, yr = hf + 0.49 * SH + 0.07, ur = (xr - x0) / (x1 - x0), A = Math.max(0.3, (yr - lerp(y0, y1, ur)) / sin(PI * ur));   // the rim of the dip, his paws over it
      d.facing = 1; d.lie = false; d.sniff = false; d.wag = 0.8; d.alert = t < 0.5;
      if (t < 0.5) { d.x = x0; d.y = y0; d.z = -0.05; d.sit = true; d.speed=(window.__nexoraSpeedMul?__nexoraSpeedMul(d.animSpeed = 0):(d.animSpeed = 0)); }
      else if (t < 1.25) { const u = (t - 0.5) / 0.75; if (!c.hop) { c.hop = 1; S.dogJump = true; } d.sit = false; d.x = lerp(x0, x1, u); d.y = lerp(y0, y1, u) + A * sin(PI * u); d.z = u < ur ? -0.05 : 0.55; d.speed=(window.__nexoraSpeedMul?__nexoraSpeedMul(0):(0)); d.animSpeed=(window.__nexoraSpeedMul?__nexoraSpeedMul(0):(0)); }
      else { const ad = Math.abs(x2 - d.x); d.z = 0.55; if (ad > 0.05) { d.x += Math.sign(x2 - d.x) * Math.min(ad, 1.8 * dt); d.speed=(window.__nexoraSpeedMul?__nexoraSpeedMul(d.animSpeed = 1.8):(d.animSpeed = 1.8)); d.sit = false; } else { d.speed=(window.__nexoraSpeedMul?__nexoraSpeedMul(d.animSpeed = 0):(d.animSpeed = 0)); d.sit = true; } d.y = g(d.x); }
      return true; }
    // (then he is given back to the walk at heel: his roaming plan from before the ride sent him running 20 m back up the road)
    if (H.cl && !H.cl.rel) { H.cl.rel = 1; d.mode = 'heel'; d.timer = 2.5; }
    const go = (tx, tz, vmax = 2.6) => { const dx = tx - d.x, ad = abs(dx), sp = ad > 0.08 ? Math.min(vmax, 0.7 + ad * 2.0) : 0; d.speed=(window.__nexoraSpeedMul?__nexoraSpeedMul(lerp(d.speed || 0, sp, ease(dt, 6))):(lerp(d.speed || 0, sp, ease(dt, 6)))); if (sp > 0.05) { d.facing = dx > 0 ? 1 : -1; d.x += Math.sign(dx) * Math.min(ad, d.speed * dt); } d.animSpeed=(window.__nexoraSpeedMul?__nexoraSpeedMul(d.speed):(d.speed)); d.z = lerp(d.z, tz, ease(dt, 3)); d.y = g(d.x); d.sit = d.speed < 0.2; d.sniff = false; d.lie = false; return ad; };
    // the slide: onto the ice at a trot, the paws go, round he spins, down on his tummy, sliding to a stop
    if (MS.st === 1) { MS.t += dt; const u = Math.min(1, MS.t / 1.9); d.x = lerp(MS.x0, MS.xt, 1 - Math.pow(1 - u, 2.2)); d.y = g(d.x); d.z = lerp(d.z, 0.75, ease(dt, 2.5));
      d.animSpeed=(window.__nexoraSpeedMul?__nexoraSpeedMul(MS.t < 1.7 ? 4.2 : 0):(MS.t < 1.7 ? 4.2 : 0)); d.speed=(window.__nexoraSpeedMul?__nexoraSpeedMul(MS.t < 1.7 ? 0.6 : 0):(MS.t < 1.7 ? 0.6 : 0)); d.lie = MS.t > 1.55; d.sit = false; d.sniff = false; d.alert = MS.t < 1.6; d.pant = true;
      if (MS.t > 0.55 && MS.t < 1.5) { const k = Math.floor((MS.t - 0.55) / 0.3); d.facing = k % 2 ? -1 : 1; }
      if (MS.t > 1.5) d.facing = 1;
      MS.x = d.x; if (MS.t > 2.4) { MS.st = 2; MS.t = 0; } return true; }
    if (MS.st === 2) { MS.t += dt; d.lie = true; d.sit = false; d.speed=(window.__nexoraSpeedMul?__nexoraSpeedMul(d.animSpeed = 0):(d.animSpeed = 0)); d.y = g(d.x); MS.x = d.x; d.wag = 0.6;
      if (MS.t > 6 || S.px > d.x + 5) { MS.st = 3; MS.t = 0; } return true; }   // nobody comes: he gets up himself
    if (MS.st === 3) { MS.t += dt; d.lie = MS.t < 1.0; d.sit = MS.t >= 1.0 && MS.t < 1.6; d.y = g(d.x); d.speed=(window.__nexoraSpeedMul?__nexoraSpeedMul(0):(0)); d.animSpeed=(window.__nexoraSpeedMul?__nexoraSpeedMul(MS.t > 1.6 ? 1.8 : 0):(MS.t > 1.6 ? 1.8 : 0)); d.wag = 1;
      if (MS.t > 1.6) { d.x += 0.35 * dt; }
      if (MS.t > 2.4) { MS.st = 4; S.dogShake = true; } return true; }
    // the biscuit
    if (gb.st === 6) { const tx = gran.x + 0.55, ad = go(tx, -1.2, 2.4); d.wag = 1; d.alert = false; if (ad < 0.12) { d.facing = -1; d.sit = true; } return true; }
    if (gb.st === 7) { d.sit = true; d.speed=(window.__nexoraSpeedMul?__nexoraSpeedMul(d.animSpeed = 0):(d.animSpeed = 0)); d.wag = 1; d.facing = -1; d.y = g(d.x); return true; }
    // the horse's nose
    if (H.apple && H.apple.tt > 2.9 && H.apple.tt < 6.4) { const tt = H.apple.tt, nx = hpt('nose')[0] + (tt > 4.9 ? 0.85 : 0.45), ad = go(nx, 0.5, 2.0); d.sniff = ad < 0.2 && tt < 4.8; d.alert = tt > 4.8; d.wag = 0.8; if (ad < 0.12) d.facing = -1; return true; }
    // the scarf, when nobody picked it up
    if (scarf.st === 7) { const ad = go(scarf.x - 0.3, scarf.z + 0.1, 2.2); d.wag = 1; if (ad < 0.12) { scarf.st = 8; scarf.t = 0; } return true; }
    if (scarf.st === 8) { const ad = go(kid.x + 0.75, KDZ + 0.4, 1.6); d.wag = 1; if (ad < 0.12) { d.facing = -1; d.sit = true; scarf.st = 4; scarf.t = 0.6; kid.set(4); } return true; }
    return false;
  };

  // ================================================================ every frame
  let pbT = 1, flopT = 3, sprayT = 0, lastTX = START, lastHX = START, breathT = 1.5, owlT = 0, nutT = 0, steamT = 0;
  W.ticks.push((S, dt, T) => {
    W.S = S; sounds();
    // started past the crest or the stop (a test hook, the chapter menu): the valley already lit, the sleigh already left at the trough
    if (!H.started) { H.started = true; if (S.px > CREST + 2) { V.sig = 3; V.sigT = 12; } if (S.px > HALT + 0.5 && V.boat) { unBoat(); V.boat = false; H.downDone = 9; H.dv5 = 1; H.nick = 1; } }
    const px = S.px, gy = g(px);
    cocoaAct.y = downAct.y = S.py + 2.9;
    // the story lines sit at the top of the frame with a soft dark backing (at the bottom they ran over the sleigh, the horse and the camper,
    // white on snow); the riding hint goes once the reins are taken, and while the sleigh stops by itself at the crest
    S.capTop = true; if (!document.body.classList.contains('capshade')) document.body.classList.add('capshade');
    // (after the crest the riding hint comes back only for a player who has not ridden on: one still holding never sees it again)
    if (V.hintAsk > 0) { if (S.vel > 0.5) V.hintAsk = 0; else { V.hintAsk -= dt; if (V.hintAsk <= 0) W.ctlHint = true; } }
    if (V.boat) { V.heldT = S.vel > 0.6 ? (V.heldT || 0) + dt : V.heldT || 0; if ((V.heldT > 1.2 && V.sig === 0) || (V.sig === 1 || V.sig === 2)) { const hi = document.getElementById('hint'); if (hi && /ride/.test(hi.textContent || '') && parseFloat(hi.style.opacity || '0') > 0) hi.style.opacity = 0; } }
    if (!V.boat && S.t - (H.hintT || 0) > 0.5) { H.hintT = S.t; const hi = document.getElementById('hint'); if (hi && /ride/.test(hi.textContent || '') && parseFloat(hi.style.opacity || '0') > 0) hi.style.opacity = 0; }   // (a riding hint never stays on once on foot, as after a chapter-menu jump past the stop)
    // ---- beds: wind in the forest, runners while sliding, the market's murmur, the organ, the skates, the brazier
    // (ducked under the moments, so the bells, the church bell, the apple, the scarf and Moss's rescue stand out over them)
    const momentOn = V.bellsT > 0 || ((V.sig === 1 || V.sig === 2) && V.sigT < 5) || (H.apple && !H.apple.done) || scarf.st === 3 || scarf.st === 4 || MS.st === 3;
    V.duck = lerp(V.duck || 0, momentOn ? 1 : 0, ease(dt, momentOn ? 4 : 1.2)); const DK = 1 - 0.85 * V.duck;
    if (beds.wind) beds.wind.set((0.55 * (1 - sstep(140, 160, S.camX)) + 0.2) * DK);
    if (beds.run) beds.run.set((V.boat ? clamp(S.vel / TROT, 0, 1) * 0.6 : 0) * DK);
    if (beds.mkt) beds.mkt.set(0.75 * sstep(150, 166, S.camX) * (1 - sstep(PX0 + 4, PX0 + 20, S.camX)) * DK);
    if (beds.org) { const d = abs(S.camX - CX); beds.org.set(0.6 * (1 - sstep(4, 24, d)) * DK, clamp((CX - S.camX) / 14, -0.7, 0.7)); }
    if (beds.sk) beds.sk.set(0.55 * sstep(PX0 - 10, PX0 + 2, S.camX) * (1 - sstep(PX1, PX1 + 12, S.camX)) * DK);
    if (beds.fire) { const d = Math.min(abs(S.camX - FB.x), abs(S.camX - 214.2)); beds.fire.set(0.45 * (1 - sstep(3, 14, d)) * DK); }
    // ---- the riding: the sleigh's place, bump and pitch; the horse ahead of it; the driver on his box
    let sx, sy, pitch;
    if (V.boat) {
      V.ph += S.vel * dt / (horse.gait === 'trot' ? HM.stride.trot : HM.stride.walk);
      V.bump = (horse.gait === 'trot' ? 0.014 : 0.006) * clamp(S.vel / 2, 0, 1) * abs(sin(V.ph * PI * 2));
      V.pitch = Math.atan(slopeAt(px, 1.6)) * 0.9 + 0.006 * sin(V.ph * PI * 4) * clamp(S.vel / 2, 0, 1);
      sx = px; sy = S.py; pitch = W.camper.boatPitch || V.pitch;
      V.lead = W.gfx && W.gfx.cam.aspect < 1 ? 0 : V.sig > 0 && V.sig < 3 ? lerp(5.2, 4.4, sstep(1.5, 10, V.sigT)) : 1.4;   // (a phone: the frame is placed by the camera's dx)
    } else { sx = HALT; sy = marketGround0(HALT) - 0.03; pitch = Math.atan((marketGround0(HALT + 1.6) - marketGround0(HALT - 1.6)) / 3.2) * 0.9; }   // (the snow's own slope: while the camper climbs out, the ground fn carries his step up over the side, and the parked driver tipped forward with it)
    if (V.boat) { INB.s.move(inB, S.px + (W.hullDx || 0), S.py - 0.02, 0); INB.s.rot(inB, W.camper.boatPitch || 0); INB.s.look(inB, 1); } else INB.s.look(inB, 0);
    const hullPt = (u, v) => { const dx = (u - 0.5) * SW, dy = (1 - v) * SH, c = cos(pitch), s = sin(pitch); return [sx + dx * c - dy * s, sy + dx * s + dy * c]; };
    // ---- the sleigh's screen box: from its high back to the horse's nose, from the runners to 2 m up (the seat backs, the horse's back).
    // No background figure may stand inside it: with its legs hidden by the hull it reads as a passenger, or as standing on the horse
    { const gx = W.gfx, x0 = hullPt(0, 0.5)[0] - 0.15, x1 = sx + HDX + 1.45 * HSC + 0.75, a0 = gx.project(x0, sy, 0), b0 = gx.project(x1, sy, 0), t0 = gx.project(x0, sy + 2.05, 0);
      V.sz = b0[0] > -0.15 && a0[0] < 1.15 ? { u0: a0[0], u1: b0[0], vb: a0[1], vt: t0[1] } : null; }
    // the horse: its gait follows the speed (trot, a walk down the hill, standing); its frame follows the ground under it
    { const hx = sx + HDX, v = V.boat ? S.vel : 0;
      horse.x = hx; horse.rot = Math.atan(slopeAt(hx, 1.3)) * 0.75; horse.y = g(hx) - 0.03 + (V.boat ? V.bump * 0.4 : 0); horse.z = 0;
      if (horse.shot) { horse.sht += dt; const n = HM.clips[horse.shot], fi = Math.floor(horse.sht * 12); if (fi >= n) { horse.shot = horse.next || null; horse.next = null; horse.sht = 0; } else { horse.clip = horse.shot; horse.fi = fi; } }
      if (!horse.shot) {
        if (v > 0.12) { const want = v > (horse.gait === 'trot' ? 2.1 : 2.4) ? 'trot' : 'walk';
          if (want !== horse.gait && frac(horse.ph) < 0.06) horse.gait = want;
          horse.ph += v * dt / HM.stride[horse.gait]; horse.clip = horse.gait; horse.fi = Math.floor(frac(horse.ph) * HM.clips[horse.gait]) % HM.clips[horse.gait];
          // hooves on the snow and the bells in time with them
          const beats = Math.floor(horse.ph * 2); if (beats !== horse.lb) { horse.lb = beats; const tr = horse.gait === 'trot';
            sfx('mk_hoof', { g: 0.32 * clamp(v / 2, 0.4, 1), rate: 0.9 + Math.random() * 0.2 }); if ((tr || beats % 2 === 0) && !(V.bellsT > 0)) sfx(beats % 2 ? 'mk_bells1' : 'mk_bells2', { g: (tr ? 0.2 : 0.12) * clamp(v / 2.5, 0.5, 1), rate: 0.96 + Math.random() * 0.08 });
            if (tr) for (const fx of [-0.75, 0.55]) W.puff(hx + fx, horse.y + 0.08, { name: 'snowP', n: 3, size: 0.06, grow: 1.2, up: 0.9, vx: -0.6, spread: 0.3, life: 0.7, alpha: 0.55, grav: -3, z: 0.15 }); } }
        else { horse.it += dt; horse.clip = 'idle'; horse.fi = Math.floor(horse.it * 11) % HM.clips.idle; horse.gait = 'walk'; }
      }
      HZ.s.frame(horse.i, F(HF[horse.clip][horse.fi]), false); HZ.s.move(horse.i, hx, horse.y, horse.z); HZ.s.rot(horse.i, horse.rot);
      HS2.s.move(hShadow, hx + 0.1, g(hx) + 0.02, horse.z - 0.01);
      // its breath in the cold
      horse.br -= dt; if (horse.br < 0) { horse.br = (v > 1 ? 1.1 : 2.4) + Math.random() * 0.8; const n = hpt('nose'); W.puff(n[0] + 0.05, n[1] - 0.04, { name: 'breath', n: 4, size: 0.12, grow: 2.4, up: 0.12, vx: 0.35 - v * 0.6, spread: 0.12, life: 1.5, alpha: 0.2, grav: 0.05, z: horse.z + 0.1 }); }
      // the near shaft from the sleigh's front to the harness (the reins are drawn with the driver, below, once he is placed this frame)
      const a = hullPt(0.81, 0.5), pad = hpt('pad'), b = [pad[0] + 0.4, pad[1] - 0.3], L = Math.hypot(b[0] - a[0], b[1] - a[1]);
      RN.s.move(shaft, a[0], a[1], horse.z + 0.25); RN.s.size(shaft, L + 0.25, 0.075); RN.s.rot(shaft, Math.atan2(b[1] - a[1], b[0] - a[0])); RN.s.look(shaft, 1);
      // the sleigh's lantern: a warm glow and real light
      const lp = hullPt(0.84, 0.56), fl = 0.9 + 0.1 * sin(T * 11) * sin(T * 4.3);
      RN.s.move(lantern.g, lp[0], lp[1], horse.z + 0.3); RN.s.look(lantern.g, 0.2 * fl); lantern.l.x = lp[0]; lantern.l.y = lp[1]; lantern.l.z = horse.z + 1.0; }
    // the driver on his box (riding: over the hull behind the riders; parked: between the parked sleigh's back and its near side)
    // (owner v2.2, 2026-11-29: seated ON the red-cushioned box, his hips on its cushion, upper body over the side, as high as the camper;
    // the seat is his pivot, so the sleigh's tilt and his lean turn him about his hips, and a bump only settles him into the cushion)
    { const p = hullPt(DSU, 1 - (DSH * SH - 0.02) / SH);
      V.dvb = lerp(V.dvb || 0, V.boat ? V.bump * 1.3 : 0, ease(dt, 18)); V.dvl = lerp(V.dvl || 0, V.boat ? clamp((S.vel - (V.lv || 0)) / dt * 0.012, -0.05, 0.05) : 0, ease(dt, 3)); V.lv = S.vel;
      const flick = V.boat && S.vel > 0.3 ? 0.012 * sin(T * 2.3) : 0.006 * sin(T * 0.8); driver.move(p[0], p[1] - 0.5 * V.dvb, DVL.z); for (const id of driver.ids) DVL.s.rot(id, pitch - V.dvl + flick);
      // the reins: both strands run on from where they leave his painting (RX: measured on each pose, a little inside its right edge, so
      // the drawn rein overlaps the painted one) over the dash to the bit, following the horse
      // (owner v3.2, 2026-11-30: the painted reins ended in the air ahead of his hands; the drawn ones started at the dash, apart from them)
      { const q = driver.cur, hq = driver.hs[q], wq = hq * F(DVP[q]).aspect, rr = pitch - V.dvl + flick, c = cos(rr), s = sin(rr), ex = RX[q] || RX[0];
        const at = (f) => { const dx = (0.965 - 0.3) * wq, dy = (f - DVS) * hq; return [driver.x + dx * c - dy * s, driver.y + dx * s + dy * c]; };
        const eU = at(ex[0]), eL = at(ex[1]), bit = hpt('bit'), dash = hullPt(0.79, 0.3), sw = 0.01 * sin(T * 2.3);
        const over = (e, b, dy) => { const t = clamp((dash[0] - e[0]) / Math.max(0.05, b[0] - e[0]), 0, 1); return [dash[0], Math.max(dash[1] + 0.03 + dy, lerp(e[1], b[1], t) - 0.06 + dy) + sw]; };
        const bL = [bit[0] - 0.05, bit[1] - 0.05], mU = over(eU, bit, 0), mL = over(eL, bL, -0.04);
        const seg = (i, p0, p1, dz) => { const l = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]); RN.s.move(reins[i], p0[0], p0[1], horse.z + dz); RN.s.size(reins[i], l + 0.02, 0.028); RN.s.rot(reins[i], Math.atan2(p1[1] - p0[1], p1[0] - p0[0])); RN.s.look(reins[i], 1); };
        seg(0, eU, mU, 0.2); seg(1, mU, bit, 0.2); seg(2, eL, mL, 0.22); seg(3, mL, bL, 0.22); } }
    // parked at the stop: the sleigh stays on the road where it stopped (its painting and its near side in place of the riders' hull, the same
    // frame), the driver between them; while the camper climbs out, the near side is drawn over him so he is inside it
    const park = () => { if (H.parked) return; H.parked = true; const y = g(HALT) - 0.05; PK.s.move(pkBack, HALT, y, -0.03); PK.s.look(pkBack, 1); PK.s.rot(pkBack, pitch); PK.s.move(pkIn, HALT, y, -0.029); PK.s.look(pkIn, 1); PK.s.rot(pkIn, pitch); PKN.s.move(pkNear, HALT, y, 0.01); PKN.s.look(pkNear, 1); PKN.s.rot(pkNear, pitch);
      DVL.s.mesh.renderOrder = PK.s.mesh.renderOrder + 0.5; PKN.s.mesh.renderOrder = H.down ? W.camperS.mesh.renderOrder + 0.5 : DVL.s.mesh.renderOrder + 0.1; RN.s.mesh.renderOrder = PKN.s.mesh.renderOrder + 0.05; };
    // (r20: the near side goes over the camper only while he is still in the sleigh climbing out; a chapter started past the stop has no
    // climb, and the parked sleigh's side stayed drawn over the camper and Moss whenever they walked back past it)
    if (!V.boat && !H.parked) park();
    // ---- the sleigh: runner tracks, hoof prints, snow spray off the runners
    if (V.boat && S.vel > 0.2) {
      if (px - lastTX > 1.3) { lastTX = px; press('pt2f', px - 1.4, 0.12, 2.3 + Math.random() * 0.5, 0.11, 0.55); }
      const hb = px + HDX - 1.2; if (hb - lastHX > 1.15) { lastHX = hb; press('pt3f', hb, 0.12, 1.9 + Math.random() * 0.4, 0.1, 0.5); }
      sprayT -= dt * S.vel; if (sprayT < 0) { sprayT = 0.5; const r = hullPt(0.1, 0.98); W.puff(r[0], r[1] + 0.02, { name: 'snowP', n: 2, size: 0.05, grow: 1.4, up: 0.5, vx: -0.4, spread: 0.4, life: 0.7, alpha: 0.4, grav: -2, z: 0.2 }); }
    }
    for (const p of tracks) { if (p.t > 90) continue; p.t += dt; if (p.t > 60) TRK.s.look(p.i, p.a * (1 - sstep(60, 90, p.t))); }
    // ---- breath: the camper's and Moss's little clouds in the cold
    breathT -= dt; if (breathT < 0) { breathT = 2.3 + Math.random() * 1.2;
      const c = W.camper, hx = V.boat ? px - 1.25 + HULL.seatDX + 0.22 : px + 0.16 * S.facing, hy = V.boat ? S.py + 1.62 : S.py + 1.55 - (c && c.kneel ? 0.5 * c.kneel : 0);
      W.puff(hx, hy, { name: 'breath', n: 3, size: 0.07, grow: 2.2, up: 0.15, vx: (V.boat ? -S.vel * 0.5 : 0.15 * S.facing), spread: 0.06, life: 1.3, alpha: 0.16, grav: 0.04, z: 0.15 });
      const m = W.dog && W.dog.mouth; if (m) W.puff(S.dog.x + m[0] * S.dog.facing, S.dog.y + (V.boat ? 0 : 0) + m[1], { name: 'breath', n: 2, size: 0.05, grow: 2, up: 0.1, vx: (V.boat ? -S.vel * 0.5 : 0.1 * S.dog.facing), spread: 0.05, life: 1.1, alpha: 0.14, grav: 0.04, z: S.dog.z + 0.12 }); }
    // ---- Moss riding: the wind in his ears, nose up into the snow
    if (V.boat && !(H.cocoa && !H.cocoa.fin)) W.dogIn = V.sig > 0 && V.sig < 3 ? { lookAt: 6, alert: V.sigT < 6, wind: 0.2 } : null;
    // ---- the driver: reins, a tip of the hat at the start, a sip from his own mug, the bells, the view
    if (V.boat) {
      if (!H.hat && S.t > 1.2) { H.hat = 1; H.hatT = 0; }
      if (H.hat === 1) { H.hatT += dt; driver.set(H.hatT < 1.6 ? 5 : 0); if (H.hatT > 1.6) H.hat = 2; }
      else if (H.cocoa && !H.cocoa.fin) { /* the bells: set below */ }
      else if (V.sig > 0 && V.sig < 3) { driver.set(V.sigT < 2.2 ? 0 : V.sigT < 9.5 ? 6 : 10); }
      else if (px > 20 && px < 29) { driver.set(8); steamT -= dt; if (steamT < 0) { steamT = 0.4; const mx = driver.x + 0.41, my = driver.y + 0.5 - DVR; W.puff(mx, my, { name: 'breath', n: 1, size: 0.05, grow: 2.4, up: 0.25, vx: -S.vel * 0.4, spread: 0.03, life: 1.1, alpha: 0.2, grav: 0.1, z: 0.1 }); } }
      else driver.set(S.vel > 2 ? (frac(T * 0.12) < 0.8 ? 0 : 3) : frac(T * 0.09) < 0.7 ? 0 : 1);
      if (!H.offer && px > 36) H.offer = true;
    }
    // the bells: the camper leans forward and shakes the string of brass bells on the sleigh's side; they ring out, glinting; the old man
    // chuckles and waves, Moss barks along, the horse blows
    V.bellsK = lerp(V.bellsK || 0, V.bellsT > 0 ? 1 : 0, ease(dt, 5));
    if (H.cocoa && !H.cocoa.fin) { const c = H.cocoa; c.t += dt; V.bellsT = c.t < 3.4 ? 1 : 0; V.bellsCam = c.t < 4.4; driver.set(c.t < 0.7 ? 0 : c.t < 2.8 ? 9 : c.t < 4.2 ? 10 : 0);
      if (c.t < 1.5) { S.reachT = Math.max(S.reachT, 0.25); S.trail = Math.max(S.trail || 0, 0.25); } S.lookX = px - 0.6; S.lookT = Math.max(S.lookT, c.t < 1.4 ? 0.2 : 0);
      if (c.t > 0.45 && !c.r1) { c.r1 = 1; audio.musicDuck(0.35, 4); sfx('mk_bells1', { g: 1.4 }); sfx('mk_bells2', { g: 1.3, at: 0.14 }); sfx('mk_bells1', { g: 1.15, at: 0.3, rate: 1.06 }); sfx('mk_bells2', { g: 1.0, at: 0.52, rate: 0.96 }); S.dogBark = true; }
      // the hand on the bells' ribbon where it starts at the curled armrest, shaking it: the glints run from the hand down the string
      { const h = W.camper && W.camper.hand, hp = h ? [px + h[0], S.py + h[1]] : hullPt(0.3, 0.4), sh = c.t > 0.45 && c.t < 1.5 ? 0.025 * sin(c.t * 38) : 0; c.hp = hp;
        if (W.camper) { const tg = hullPt(0.302, 0.53); W.camper.reachAt = c.t < 1.65 ? [tg[0] - px + sh, tg[1] - S.py + 0.6 * sh] : null; }
        HL.s.move(bellG, hp[0] + sh, hp[1] - 0.05, 0.45); HL.s.size(bellG, 1.4, 1.4); HL.s.look(bellG, c.t > 0.45 ? (0.62 + 0.25 * abs(sin(c.t * 19))) * (1 - sstep(1.2, 2.0, c.t)) : 0); }
      if (c.t > 0.45 && c.t < 1.6) { c.gT = (c.gT || 0) - dt; if (c.gT < 0) { c.gT = 0.045; const B = [[0.29, 0.56], [0.31, 0.6], [0.33, 0.62], [0.37, 0.68], [0.42, 0.7], [0.47, 0.67]], b = B[(Math.random() * B.length) | 0], q = Math.random() < 0.3 && c.hp ? c.hp : hullPt(b[0], b[1]); BSP.emit(q[0], q[1], { n: 2, size: 0.09, up: 0.45, vs: 0.5, grav: 0.3, life: 0.7, dz: 0 }); } }
      if (c.t > 1.0 && !c.sn) { c.sn = 1; sfx('mk_snort', { g: 0.45 }); const n = hpt('nose'); W.puff(n[0], n[1], { name: 'breath', n: 5, size: 0.12, grow: 2.4, up: 0.1, vx: 0.3, spread: 0.12, life: 1.2, alpha: 0.24, grav: 0.05, z: 0.1 }); }
      if (c.t > 2.9 && !c.laugh) { c.laugh = 1; sfx('mk_chuckle', { g: 0.95 }); }
      W.dogIn = c.t > 0.4 && c.t < 2.6 ? { lookAt: 1.2, wind: clamp(S.vel / 3, 0, 1) } : null;
      if (c.t > 4.6) { c.fin = true; if (W.camper) W.camper.reachAt = null; V.cocoa = false; V.bellsT = 0; V.bellsCam = false; W.dogIn = null; } }
    // ---- the owl: it turns and lifts its wings as the bells come near
    if (owl.st === 0 && px > owl.x - 9) { owl.st = 1; owl.t = 0; sfx('mk_owl', { g: 0.5, pan: 0.2 }); notice(S, owl.x, 2.5, 1.5); }
    if (owl.st === 1) { owl.t += dt; const up = owl.t > 1.4 && owl.t < 3.4 ? 1 : 0; owlT = lerp(owlT, up, ease(dt, 7)); OWL.s.look(owl.a, owlT < 0.98 ? 1 : 0); OWL.s.look(owl.b, owlT); if (owl.t > 3.6) { owl.st = 2; OWL.s.look(owl.a, 1); OWL.s.look(owl.b, 0); } }
    // ---- the signature: out of the trees on the crest, the valley below; the bell rings and the lights come on street by street
    if (V.sig === 0 && V.boat && px > CREST - 2.5 && S.vel < 0.35) { V.sig = 1; V.sigT = 0; notice(S, CH.x, 10, 3); }
    if (V.sig === 1 || V.sig === 2) {
      V.sigT += dt; const t = V.sigT; S.lookX = CH.x; S.lookT = Math.max(S.lookT, 0.3);
      if (t > 1.0 && !H.bell) { H.bell = 1; audio.musicDuck(0.2, 8); sfx('mk_church', { g: 1.6, rev: 0.5 }); }
      { const st = t - 1.0, pk = st > 0 && st < 8.5 ? Math.exp(-(st % 1.55) * 2.6) : 0; VS.s.look(CHG, 0.4 + 0.45 * pk); }   // (the windows swell with each stroke)
      if (t > 1.6 && !H.bark) { H.bark = 1; S.dogBark = true; }
      if (t > 12.5) { V.sig = 3; V.hintAsk = 2.2; }
    }
    // the lights: a world-space reveal round the church tower, spreading out over the village
    { const t = V.sig >= 1 ? V.sigT : 0, Rr = V.sig >= 3 ? 400 : V.sig >= 1 ? 150 * smoother(1.3, 10.5, t) : 0;
      U.uThaw.value[0].set(CH.x, CH.y, VZ, Rr); U.uThaw.value[1].set(0, -999, 0, 0); U.uThawP.value.set(0.16, 0.22, 0.42, T);
      for (const l of vlights) { const want = Rr * 0.85 > l.d ? 1 : 0; if (want !== l.k || want) { l.k = lerp(l.k, want, ease(dt, 4)); VS.s.look(l.i, l.k * (V.va || 0) * (l.big ? 0.28 : 0.5 + 0.15 * sin(T * 2.1 + l.ph))); } }
      const sk = V.sig >= 3 ? 1 : V.sig >= 1 ? sstep(2.5, 9, t) : 0;
      snowFar.u.uAlpha.value = lerp(0.18, 0.5, sk); snowMid.u.uAlpha.value = lerp(0.3, 0.9, sk); snowNear.u.uAlpha.value = lerp(0.09, 0.28, sk); }
    // the village below sinks into the valley as the road comes down (from the street only its upper rows show over the houses)
    { const k = sstep(104, 160, S.camX), up = sstep(66, 90, S.camX), off = -19 * (1 - up) - 22 * k; VL.s.mesh.position.y = off; VS.s.mesh.position.y = off; VLF.s.mesh.position.y = off; V.va = 1; }
    // the lantern walkers: lit once the reveal has passed them, walking on to the square, looping back unseen
    if (S.camX > 60 && S.camX < 175) { const Rr = V.sig >= 3 ? 400 : V.sig >= 1 ? 150 * smoother(1.3, 10.5, V.sigT) : 0;
      for (const w of vwalk) { const L = w.cum[w.cum.length - 1]; w.s += w.v * dt; if (w.s > L) w.s -= L; let j = 1; while (j < w.cum.length - 1 && w.cum[j] < w.s) j++;
        const f = (w.s - w.cum[j - 1]) / (w.cum[j] - w.cum[j - 1]), x = lerp(w.P[j - 1][0], w.P[j][0], f), y = lerp(w.P[j - 1][1], w.P[j][1], f) + 0.06 * abs(sin(T * 4.2 + w.ph));
        const lit = Rr * 0.85 > Math.hypot(x - CH.x, (y - CH.y) * 0.8) ? 1 : 0, edge = sstep(0, 3, w.s) * (1 - sstep(L - 3, L, w.s)); w.k = lerp(w.k, lit, ease(dt, 3));
        const a = w.k * edge * (0.75 + 0.25 * sin(T * 9 + w.ph)); VLF.s.move(w.i, x, y, VLF.z); VLF.s.look(w.i, a); VLF.s.move(w.h, x, y, VLF.z); VLF.s.look(w.h, a * 0.85); } }
    // ---- the man with his tree waves as the sleigh goes by
    if (H.waveT > 0) { H.waveT -= dt; if (H.waveT <= 0 && W.camIn && W.camIn.wave) W.camIn = null; }
    // ---- the stop: climb down (a short dip to night), the sleigh pulled over by the trough
    // the stop: climbing out. The riders become walkers in place (the sleigh's painting takes over from their hull in the same frame); Moss
    // hops out of the back compartment over the dip first, then the camper gets up, steps along the sleigh's floor, up onto the dip and down
    // onto the snow. No cut, the camera keeps easing
    // (holding → at the trough also climbs down: the prompt is there, but a player who only walks must never be stuck in the sleigh)
    if (V.boat && !H.down && S.px > HALT - 0.4 && abs(S.vel) < 0.2 && S.input && S.input.r && !(V.sig === 1 || V.sig === 2)) { H.rHold = (H.rHold || 0) + dt; if (H.rHold > 0.9) H.down = { t: 0 }; } else H.rHold = 0;
    if (H.down && V.boat) { H.down.t = 0; unBoat(); V.boat = false; park(); V.cl = true; H.cl = { t: 0 };
      S.px = HALT - 1.17; S.vel = 0; S.facing = 1; S.kneelT = 0.75; S.busy = 2.0; S.lookX = HALT + 4; S.lookT = 2;
      S.dog.x = HALT + HULL.dogX; S.dog.y = g(HALT) - 0.03 + HULL.dogY; S.dog.z = -0.05; S.dog.facing = 1; }
    if (H.cl && !H.cl.done) { const c = H.cl; c.t += dt; S.busy = Math.max(S.busy, 0.2);
      // (down on the snow he walks on clear of the sleigh's side, past its front to the traces: standing beside the hull his boots lay on the
      // runner's line and he read as standing on the runner)
      if (c.t > 1.05) { S.auto = S.px < HALT + 2.15 ? 1 : 0; }
      if (!c.over && S.px > HALT - 0.66) { c.over = true; PKN.s.mesh.renderOrder = DVL.s.mesh.renderOrder + 0.1; RN.s.mesh.renderOrder = PKN.s.mesh.renderOrder + 0.05; }   // up on the dip: from here he is in front of the sleigh's side
      if (c.t > 1.05 && !S.auto) { c.done = true; V.cl = false; S.auto = 0; S.vel = 0; S.busy = 0; sfx('mk_crunch', { g: 0.6 }); H.downDone = 0; if (!c.over) { c.over = true; PKN.s.mesh.renderOrder = DVL.s.mesh.renderOrder + 0.1; RN.s.mesh.renderOrder = PKN.s.mesh.renderOrder + 0.05; } }
      if (c.t > 8) { c.done = true; V.cl = false; S.auto = 0; } }
    if (!V.boat && H.downDone !== undefined && H.downDone < 6) { H.downDone += dt; if (H.downDone > 1.0 && !H.nick) { H.nick = 1; horse.shot = 'nod'; horse.sht = 0; sfx('mk_snort', { g: 0.6 }); } }
    if (!V.boat && H.downDone > 1.5 && !H.dv5) { H.dv5 = 1; driver.set(5); H.dvT = 2.0; }
    if (H.dvT > 0) { H.dvT -= dt; if (H.dvT <= 0 && !(H.apple && H.apple.t < 8)) driver.set(0); }
    // ---- the apple: from the bucket, held out flat; the horse lowers its head, takes it, chews, nods; Moss comes to sniff its nose
    V.apple = !!(H.apple && !H.apple.done);
    if (H.apple && !H.apple.done) { const a = H.apple; a.t += dt; S.lookX = horse.x + 1.4; S.lookT = 0.3;
      const hand = W.camper && W.camper.hand ? [px + W.camper.hand[0] * S.facing + 0.04 * S.facing, S.py + W.camper.hand[1]] : [px - 0.4, S.py + 1.0];
      const nose = hpt('nose'), nx = HALT + HDX + 1.45 * HSC + 0.62;
      // picked from the bucket, a turn and a step to the horse's head, held out on the flat of the hand
      if (a.t > 0.95 && !a.turned) { a.turned = 1; S.facing = -1; }
      if (a.turned && !a.at) { S.auto = px > nx && a.t < 2.4 ? -1 : 0; S.busy = Math.max(S.busy, 0.3); if (!S.auto) { a.at = a.t; S.vel = 0; S.facing = -1; S.reachT = Math.max(S.reachT, 2.2); } }
      if (a.at && !a.eat && a.t > a.at + 0.35) { a.eat = 1; horse.shot = 'eat'; horse.sht = 0; horse.next = 'chew'; }
      let ap = a.t < 0.8 ? [AB, g(AB) + 0.5] : hand, shown = a.t > 0.45 ? 1 : 0;
      if (a.eat && !a.took && horse.clip === 'eat' && (Math.hypot(nose[0] - ap[0], nose[1] - ap[1]) < 0.3 || horse.fi > HM.clips.eat * 0.6)) { a.took = a.t; audio.musicDuck(0.18, 7); sfx('mk_crunch', { g: 3.3, rate: 1.3 }); W.puff(nose[0], nose[1], { name: 'breath', n: 6, size: 0.12, grow: 2.4, up: 0.12, vx: 0.25, spread: 0.1, life: 1.3, alpha: 0.26, grav: 0.05, z: 0.1 }); }
      if (a.took) { const u = sstep(0, 0.25, a.t - a.took); ap = lerp2(hand, nose, u); shown = 1 - sstep(0.2, 0.35, a.t - a.took); }
      HL.s.move(apple.i, ap[0], ap[1], 0.5); HL.s.look(apple.i, shown);
      const tt = a.took ? a.t - a.took : -1; a.tt = tt;
      if (tt > 0.4 && !a.mu) { a.mu = 1; sfx('mk_munch', { g: 4.0 }); }
      if (tt > 1.3 && !a.bl) { a.bl = 1; sfx('mk_snort', { g: 1.1, rate: 0.9 }); }
      if (tt > 2.0 && !a.nd) { a.nd = 1; horse.shot = 'nod'; horse.sht = 0; sfx('mk_nicker', { g: 3.8 }); driver.set(4); }
      // a step back to make room: Moss comes to say hello to the big nose
      if (tt > 2.4 && !a.back) { S.auto = px < nx + 0.85 && tt < 3.6 ? 1 : 0; if (!S.auto) { a.back = 1; S.vel = 0; S.facing = -1; } }
      if (tt > 4.8 && !a.sn) { a.sn = 1; horse.shot = 'chew'; horse.sht = 0; sfx('mk_snort', { g: 1.0 }); W.puff(nose[0], nose[1], { name: 'breath', n: 7, size: 0.13, grow: 2.6, up: 0.1, vx: 0.5, spread: 0.15, life: 1.4, alpha: 0.28, grav: 0.05, z: 0 }); S.dogJump = true; S.dogBark = true; }
      if (tt > 7.2 || a.t > 16) { driver.set(0); H.apple.done = true; S.auto = 0; S.busy = 0; } }   // (once: the moment ends, the walk and the look are free again)
    GBL.s.mesh.renderOrder = W.dogBack.mesh.renderOrder - 0.3;   // (the gingerbread string is behind the pair: never drawn over Moss or the camper)
    // ---- the gingerbread string: it slips off the stall's eave as the camper comes; hung back, the old woman gives Moss a biscuit
    { const ex = 176.9, ey = g(176.9) + 2.5;
      if (gb.st === 0) { gb.x = ex; gb.y = ey; gb.rot = 0; gran.set(1); if (px > 171.5) { gb.st = 1; gb.t = 0; gb.vy = 0; gran.set(0); notice(S, ex, 2.5, 2); sfx('mk_flop', { g: 0.35, rate: 1.5 }); } }
      if (gb.st === 1) { gb.t += dt; gb.vy -= 7 * dt; gb.y += gb.vy * dt; gb.x += 0.4 * dt; gb.rot = lerp(gb.rot, 0.5, ease(dt, 3)); gb.z = lerp(gb.z, -1.6, ease(dt, 3)); const fl = g(gb.x) + 0.1; if (gb.y < fl) { gb.y = fl; gb.st = 2; gb.t = 0; gb.rot = 0.05; gran.set(0); } }
      if (gb.st === 2) { gb.t += dt; if (gb.t > 7 || px > gb.x + 5) { gb.st = 9; gb.t = 0; } }
      if (gb.st === 3) { gb.t += dt; const c = W.camper, hand = c && c.hand ? [px + c.hand[0] * S.facing, S.py + c.hand[1]] : [px, S.py + 1];
        // (the string stays in his hand while he lifts it, then goes straight up from the hand onto the eave above it: its hook is the
        // point of the eave over his raised hand on screen, and it keeps its screen size all the way, so it never floats off on its own)
        const gx = W.gfx, kAt = (z) => gx.project(gb.x + 1, gb.y, z)[0] - gx.project(gb.x, gb.y, z)[0], at = (q, z) => { const p0 = gx.project(gb.x, gb.y, z), kx = gx.project(gb.x + 1, gb.y, z)[0] - p0[0], ky = gx.project(gb.x, gb.y + 1, z)[1] - p0[1]; return [gb.x + (q[0] - p0[0]) / kx, gb.y + (q[1] - p0[1]) / ky]; };
        if (gb.t < 1.0) { gb.x = lerp(gb.x, hand[0], ease(dt, 6)); gb.y = lerp(gb.y, hand[1] + 0.12, ease(dt, 6)); gb.rot = lerp(gb.rot, 0, ease(dt, 6)); gb.z = lerp(gb.z, -1.0, ease(dt, 6)); gb.sc = lerp(1, kAt(-4.9) / kAt(gb.z), sstep(0.5, 1.0, gb.t)); }
        else { W.camIn = { reachUp: gb.t < 2.45 ? 1 : 0 }; const hs = gx.project(hand[0], hand[1] + 0.1, 0);
          if (gb.t < 1.8) { gb.z = -1.0; const q = at(hs, gb.z); gb.x = q[0]; gb.y = q[1]; gb.hk = null; }
          else { if (!gb.hk) { const q = at(hs, -4.9); gb.hk = [clamp(q[0], 176.3, 177.7), ey]; }
            const u = sstep(1.8, 2.3, gb.t), ks = gx.project(gb.hk[0], gb.hk[1], -4.9), sc = [lerp(hs[0], ks[0], u), lerp(hs[1], ks[1], u)]; gb.z = lerp(-1.0, -4.9, u); const q = at(sc, gb.z); gb.x = q[0]; gb.y = q[1]; }
          gb.sc = kAt(-4.9) / kAt(gb.z); gb.rot = 0; }
        if (gb.t > 2.4) { gb.st = 5; gb.t = 0; W.camIn = null; gran.set(3); sfx('mk_thanks', { g: 1.12 }); } }
      if (gb.st === 9) { gb.t += dt; if (gb.t < 0.4) gran.set(2); const u = sstep(0.6, 2.0, gb.t); gb.x = lerp(gb.x, ex, u * 0.3); gb.y = lerp(gb.y, ey, u * 0.3); gb.z = lerp(gb.z, -4.9, u * 0.3); gb.rot = lerp(gb.rot, 0, u * 0.3); if (gb.t > 2.2) { gb.x = ex; gb.y = ey; gb.z = -4.9; gb.rot = 0; gb.st = 5; gb.t = 0; gran.set(1); } }
      if (gb.st === 5) { gb.t += dt; if (gb.t > 1.6) { gb.st = 6; gb.t = 0; gran.set(2); notice(S, gran.x, 2.5, 0); } }
      if (gb.st === 6) { gb.t += dt; const bh = [gran.x + 0.62, g(gran.x) + 0.75]; HL.s.move(bisc.i, bh[0], bh[1], -3.0); HL.s.look(bisc.i, 1); if (abs(S.dog.x - (gran.x + 0.55)) < 0.15 || gb.t > 5) { gb.st = 7; gb.t = 0; } }
      if (gb.st === 7) { gb.t += dt; const m = W.dog && W.dog.mouth, mp = m ? [S.dog.x + m[0] * S.dog.facing, S.dog.y + m[1]] : [S.dog.x - 0.4, S.dog.y + 0.5], u = sstep(0.1, 0.5, gb.t);
        HL.s.move(bisc.i, lerp(gran.x + 0.62, mp[0], u), lerp(g(gran.x) + 0.75, mp[1], u), lerp(-3.0, S.dog.z + 0.1, u)); HL.s.look(bisc.i, gb.t < 1.0 ? 1 : Math.max(0, 1 - (gb.t - 1.0) / 0.3));
        if (gb.t > 0.55 && !gb.mu) { gb.mu = 1; sfx('mk_munch', { g: 0.7, rate: 1.5 }); gran.set(3); }
        if (gb.t > 2.0) { gb.st = 8; gran.set(0); } }
      // lying on the snow it is seen flat (its hanging hearts squashed into a low line, its top edge just over the snow)
      { const lie = gb.st === 2 || (gb.st === 3 && gb.t < 0.5) || (gb.st === 9 && gb.t < 0.6), k = lie ? 0.62 : 1; gb.k = lerp(gb.k || 1, k, ease(dt, 10)); const gs = gb.sc || 1; GBL.s.size(gb.i, 0.7 * gs * asp('pr10') * (1 + 0.35 * (1 - gb.k) / 0.38), 0.7 * gs * gb.k);
        GBL.s.move(gb.i, gb.x, lie ? g(gb.x) + 0.7 * gb.k * 0.9 + 0.01 : gb.y, gb.z); GBL.s.rot(gb.i, gb.rot); } }
    // ---- the cocoa girl pours, offers; the chestnut man stirs and hands out a cone; sparks and steam
    cocoaG.set(frac(T * 0.1) < 0.6 ? 0 : 1); nutMan.set(frac(T * 0.08 + 0.3) < 0.7 ? 0 : 1);
    nutT -= dt; if (nutT < 0 && abs(S.camX - 214) < 16) { nutT = 0.25 + Math.random() * 0.4; SPK.emit(214.0 + (Math.random() - 0.5) * 0.5, g(214) + 1.25, { n: 1, size: 0.035, up: 1.4, vs: 0.4, grav: 0.4, life: 1.1, wob: 0.6, dz: 0.3 }); }
    SB.s.look(coal, 0.38 + 0.1 * sin(T * 7.3) * sin(T * 3.1)); FBL.s.look(fbGlow, 0.36 + 0.08 * sin(T * 8.1) * sin(T * 2.7));
    steamT -= dt; if (steamT < 0 && abs(S.camX - 207) < 16) { steamT = 0.5; W.puff(206.4 + Math.random() * 0.8, g(207) + 1.3, { name: 'breath', n: 1, size: 0.12, grow: 2.4, up: 0.35, vx: -0.05, spread: 0.2, life: 2.0, alpha: 0.18, grav: 0.1, z: -4.2 }); }
    // ---- twinkling lights; the market people's breath in the cold
    if (abs(S.camX - 192) < 30) for (const t of twink) TW.s.look(t.i, t.a * (0.55 + 0.45 * sin(T * t.f + t.ph)));
    pbT -= dt; if (pbT < 0) { pbT = 0.45; const near = crowd.filter((f) => abs(f.x - S.camX) < 9); if (near.length) { const f = near[(Math.random() * near.length) | 0]; W.puff(f.x + (f.fl ? -0.1 : 0.1), f.y + f.hs[0] * 0.86, { name: 'breath', n: 2, size: 0.05, grow: 2, up: 0.12, vx: f.fl ? -0.12 : 0.12, spread: 0.04, life: 1.1, alpha: 0.13, grav: 0.04, z: f.z + 0.05 }); } }
    // ---- the walkers and runners: they walk on and come round again out of sight; the old couple waltz on the spot
    for (const c of walkers) {
      // (they come out only once the sleigh stands parked, from out of sight; a walker never steps into the sleigh's screen box: at its
      // edge they stop for a moment and turn back, so nobody lines up behind the seats like a fourth passenger)
      const off = 27, zz = c.z, hw = 0.24 * c.h + 0.3;
      if (!H.parked) { c.x = c.dir > 0 ? S.camX - off : S.camX + off; c.hold = 0; }
      else {
        const sp = szSpan(c.x, g(c.x), zz), inside = sp && c.x > sp[0] - hw && c.x < sp[1] + hw;
        if (c.hold > 0) { c.hold -= dt; if (c.hold <= 0) { c.dir = -c.dir; c.fi = -1; } }
        else { const nx = c.x + c.dir * c.v * dt; if (sp && !inside && nx > sp[0] - hw && nx < sp[1] + hw) { c.hold = 0.7 + Math.random() * 0.8; c.fi = -1; } else c.x = nx; }
        if (c.dir > 0 && c.x > S.camX + off) c.x = S.camX - off - Math.random() * 6; if (c.dir < 0 && c.x < S.camX - off) c.x = S.camX + off + Math.random() * 6; }
      c.zz = zz; if (!(c.hold > 0)) c.ph += c.v * dt / c.stride;
      const n = c.frames.length, fi = c.hold > 0 ? 0 : Math.floor(frac(c.ph) * n) % n, nm = c.frames[fi], m = W.man.meta[nm];
      const y = g(c.x) - 0.02 + (c.hold > 0 ? 0 : c.bob * abs(sin(c.ph * PI * 2)) * (c.h < 1.3 ? 1 : 0.6));
      if (fi !== c.fi) { c.fi = fi; WK.s.set(c.i, F(nm), c.x, y, zz, c.hs[fi], { ax: c.dir > 0 ? m.cx : 1 - m.cx, ay: 0, flip: c.dir < 0, root: 0.02 }); } else WK.s.move(c.i, c.x, y, zz);
      WK.s.move(c.sh, c.x + (c.dir > 0 ? -0.05 : 0.05), g(c.x) + 0.015, zz - 0.01); }
    { const c = dancers; c.ph += dt * c.fps / 8; const fi = Math.floor(frac(c.ph) * 8) % 8, nm = c.frames[fi], m = W.man.meta[nm], y = g(c.x) - 0.02 + c.bob * abs(sin(c.ph * PI * 8));
      if (fi !== c.fi) { c.fi = fi; WK.s.set(c.i, F(nm), c.x, y, c.z, c.hs[fi], { ax: m.cx, ay: 0, root: 0.02 }); } else WK.s.move(c.i, c.x, y, c.z); WK.s.move(c.sh, c.x, g(c.x) + 0.015, c.z - 0.01); }
    // ---- the carousel turning
    // (owner 2026-11-28: a horse at the front of the ring hung its hooves out over the deck's edge) the ring a little narrower, the horses
    // riding a little higher on their poles, so every hoof stays over the deck
    { const w = 0.62, rx = CWd * 0.26, rz = 0.9, by = g(CX) + 0.3;
      // (no squashing at the sides: each horse is its side-view painting all the way round; where it turns at the edge of the ring, the
      // near-side painting and the far-side mirror trade places in a quick cross-fade, the back one dimmer and smaller)
      for (const hr of cHorses) { hr.th += w * dt; const th = hr.th, sn = sin(th), a = sstep(-0.035, 0.035, sn), up = 0.12 * sin(th * 2 + hr.k * 1.7), x = CX + rx * cos(th), z = CZ + rz * sn;
        for (const [L, id, fr] of [[CFt, hr.f, 1], [CB, hr.b, 0]]) { const k = fr ? a : 1 - a, hh = 2.9 * (fr ? 1 : 0.9); L.s.frame(id, F(hr.n), !fr); L.s.move(id, x, by + up + (fr ? 0.1 : 0), z); L.s.size(id, hh * asp(hr.n), hh); L.s.look(id, k, fr ? 1 : 0.72); } } }
    // ---- the skaters: push, glide, a turn at the shore
    for (const k of skaters) {
      if (k.hold > 0) { k.hold -= dt; continue; }
      const f = k.f, lo = PX0 + 2.6, hi = k.k === 0 && MS.st === 0 ? PX0 + 10 : PX1 - 2.6;
      if (k.st === 'glide') { k.t += dt; const st = k.p.length > 1 ? frac(k.t * 0.55 + k.ph) : 0; if (k.p.length > 1) f.set(st < 0.5 ? 0 : 1); k.cv = k.v * (0.85 + 0.15 * sin(k.t * 0.55 * PI * 4));
        k.x += k.d * k.cv * dt; if ((k.d > 0 && k.x > hi) || (k.d < 0 && k.x < lo)) { k.st = 'turn'; k.tt = 0; } }
      else { k.tt += dt; k.x += k.d * k.cv * Math.max(0, 1 - k.tt / 0.9) * dt; if (k.tt > 0.9 && !k.flipped) { k.flipped = 1; k.d = -k.d; f.face(k.d < 0); for (let q = 0; q < k.r.length; q++) SKL.s.frame(k.r[q], F(k.p[q]), k.d < 0); } if (k.tt > 1.3) { k.st = 'glide'; k.flipped = 0; } }
      f.move(k.x, GY, f.z); for (let q = 0; q < k.r.length; q++) { SKL.s.move(k.r[q], k.x, GY - 0.01, f.z - 0.01); SKL.s.look(k.r[q], 0.22 * f.w[q] * (k.st === 'turn' ? 1 : 1)); } }
    // ---- the scarf: a gust takes it off the girl's neck and out onto the ice
    { const sx0 = KDX + 0.18, sy0 = g(KDX) + 0.82;
      if (scarf.st === 0) { kid.set(0); if (px > PX0 - 7.5) { scarf.st = 1; scarf.t = 0; scarf.x = sx0; scarf.y = sy0; scarf.z = KDZ + 0.05; scarf.vx = 1.05; scarf.vy = 1.3; kid.set(1); notice(S, sx0 + 2, 2.5, 2); sfx('mk_kid', { g: 0.4, rate: 1.2 }); } }
      if (scarf.st === 1) { scarf.t += dt; scarf.vy -= 1.5 * dt; scarf.vy = Math.max(scarf.vy, -1.1); scarf.vx = lerp(scarf.vx, 0.3, ease(dt, 0.6)); scarf.x += scarf.vx * dt; scarf.y += scarf.vy * dt + sin(scarf.t * 5) * 0.004; scarf.z = lerp(scarf.z, 0.35, ease(dt, 1.2)); scarf.rot = 0.4 * sin(scarf.t * 3.3);
        scarf.n = ['sc0', 'sc1', 'sc4'][Math.floor(scarf.t * 6) % 3]; if (scarf.t > 0.8) kid.set(2);
        if (scarf.y < GY + 0.11) { scarf.y = GY + 0.11; scarf.st = 2; scarf.t = 0; scarf.n = 'sc2'; scarf.rot = 0; } }
      if (scarf.st === 2) { scarf.t += dt; if (scarf.t > 12 || px > scarf.x + 4.5) { scarf.st = 7; scarf.t = 0; } }
      if (scarf.st === 3) { scarf.t += dt; const c = W.camper, hand = c && c.hand ? [px + c.hand[0] * S.facing, S.py + c.hand[1]] : [px, S.py + 1];
        if (scarf.t > 0.5) { scarf.n = 'sc3'; scarf.x = lerp(scarf.x, hand[0], ease(dt, 10)); scarf.y = lerp(scarf.y, hand[1] - 0.22, ease(dt, 10)); scarf.z = lerp(scarf.z, 0.4, ease(dt, 8)); }
        if (scarf.t > 1.4) { scarf.st = 4; scarf.t = 0; kid.set(4); } }
      if (scarf.st === 4) { scarf.t += dt;
        // she slides over on her boots, arms out, and takes it
        const tx = scarf.byMoss ? kid.x : Math.max(KDX, Math.min(px - 0.9, KDX + 3.2)), kx = lerp(kid.x, tx, ease(dt, 1.6)); kid.move(kx, g(kx), KDZ - PL.z + PL.z);
        if (!scarf.byMoss) { const c = W.camper, hand = c && c.hand ? [px + c.hand[0] * S.facing, S.py + c.hand[1]] : [px, S.py + 1]; if (scarf.t < 1.6) { scarf.x = hand[0]; scarf.y = hand[1] - 0.22; S.reachT = Math.max(S.reachT, 0.2); } }
        if (scarf.t > 1.6 && !scarf.gave) { scarf.gave = 1; sfx('mk_kid', { g: 1.4 }); sfx('mk_thanks', { g: 1.1, rate: 1.25 }); S.dogBark = true; }
        if (scarf.gave) { scarf.x = lerp(scarf.x, kid.x + 0.12, ease(dt, 9)); scarf.y = lerp(scarf.y, g(kid.x) + 0.75, ease(dt, 9)); scarf.z = KDZ + 0.02; }
        // (her painting with the scarf comes up only as the moving scarf reaches her hands, and the moving one goes as it does: never two)
        if (scarf.gave && !scarf.kd5 && (Math.hypot(scarf.x - kid.x - 0.12, scarf.y - g(kid.x) - 0.75) < 0.07 || scarf.t > 2.0)) { scarf.kd5 = scarf.t; kid.set(5); }
        if (scarf.kd5 && scarf.t > scarf.kd5 + 0.1) scarf.hide = true;
        if (scarf.t > 3.6) { kid.set(6); W.camIn = { wave: true }; H.waveT = 2.0; scarf.st = 5; scarf.t = 0; } }
      if (scarf.st === 5) { scarf.t += dt; if (scarf.t > 2.4) kid.set(7); if (scarf.t > 6) { scarf.st = 6; kid.set(5); } }
      if (scarf.st === 8 || scarf.st === 7) { /* Moss carries it */ }
      if (scarf.st === 8) { const m = W.dog && W.dog.mouth; if (m) { scarf.x = S.dog.x + m[0] * S.dog.facing; scarf.y = S.dog.y + m[1] - 0.05; scarf.z = S.dog.z + 0.08; scarf.n = 'sc2'; scarf.rot = 0.12 * S.dog.facing + 0.05 * sin(T * 9); } }
      if (scarf.st === 4 && scarf.byMoss === undefined) scarf.byMoss = false;
      SCL.s.frame(scarf.i, F(scarf.n), false); SCL.s.size(scarf.i, (scarf.n === 'sc3' ? 0.62 : 0.48) * asp(scarf.n), scarf.n === 'sc3' ? 0.62 : scarf.n === 'sc2' ? (scarf.st === 8 ? 0.2 : 0.26) : 0.48);
      SCL.s.move(scarf.i, scarf.x, scarf.y, scarf.z); SCL.s.rot(scarf.i, scarf.rot); SCL.s.look(scarf.i, scarf.st >= 1 && !scarf.hide ? 1 : 0); }
    // ---- Moss and the ice
    // (never during the scarf: only before it starts, or once the girl has waved and the hand-back is over; he ends up close in front of
    // the camper, inside the reach of 'help Moss up' and in a phone's frame)
    if (MS.st === 0 && !V.boat && S.dog.x > PX0 + 1.0 && S.dog.speed > 0.5 && (scarf.st === 0 || (scarf.st === 5 && scarf.t > 2.6) || scarf.st === 6)) { MS.st = 1; MS.t = 0; MS.x = MS.x0 = S.dog.x; MS.xt = clamp(S.dog.x + 2.2, S.px + 1.2, S.px + 1.9); sfx('mk_scrabble', { g: 0.7 }); notice(S, S.dog.x + 1, 3, 0); }
    if (MS.st === 3 && MS.t < 0.05 && !MS.hp) { MS.hp = 1; }
    V.msDx = lerp(V.msDx || 0, MS.st >= 1 && MS.st <= 3 ? clamp((MS.x - S.px) * 0.5, -1.5, 1.5) : 0, ease(dt, 2));   // (a phone: the frame between the camper and Moss on the ice)
    // ---- carry state checks
    if (scarf.st === 7 && scarf.t === 0) { scarf.byMoss = true; }
  });
}
const lerp2 = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];

// ------------------------------------------------------------------ the chapter
export const marketDef = {
  id: 'market', cardInk: 'white', num: 'XIX', title: 'Snow Market', sub: 'by sleigh, on Christmas Eve', len: LEN, start: START, min: 3, end: END, endKind: 'walk',
  portraitY: () => 0.2, get boat() { return V.boat; }, get boatLead() { return V.lead; }, boatDrive, boatY, boatPitch: () => V.pitch, boatCamG: true,
  boatHint: (t) => (t ? 'hold right to ride' : 'hold  →  or  D  to ride'),
  audio: Math.max(0, audio.biomeNames.indexOf('Snow Market')), surface: 'snow', surfaceAt: (x) => (onIce(x) ? 'rock' : 'snow'), seed: 191,
  look: { sunZ: -0.5, key: 0.16, rim: 0.6, rays: 0.2, dof: 0, cir: 0, con: 1.05, vig: 0.36, lightK: 1.0, cook: 0.35, cookS: 0.05, cookV: [0.008, 0.002], cookC: [0.05, 0.06, 0.1] },
  fade: '#1c2448', fadeIn: '#22304e', windAmt: 0.3,
  ground: marketGround, cam: marketCam,
  backPan: (cx) => clamp((cx - 6) / (LEN - 8), 0, 1),
  P: { light: '#ffe2b8', shade: '#1e2a4e', dir: 1,
    pine: ['#1a2c44', '#2a4664', '#5c7ea0', '#c8d8ec'], leaf: ['#1e3040', '#34506a', '#6a8aa8', '#dce8f4'], trunk: ['#2a2230', '#6a4a40'],
    rock: ['#3a4660', '#6a7a98', '#b8c6dc'], grass: ['#4a5a6a', '#7a8a96', '#c0ccd8'], moss: '#6a7a8a', snow: ['#8aa0cc', '#d0dcf0', '#ffffff'], cloud: ['#c8d4f0', '#7a88b8'] },
  // blue dusk in the forest, the last light on the peaks at the crest, a snowy night in the village
  keys: [
    { at: 0, top: '#2a3a78', mid: '#6a84c0', bot: '#c8d0ec', sun: [0.93, 0.7], discC: '#ffffff', sunR: 0.0001, glow: 0, sat: 1.04, tint: [0.98, 0.99, 1.04], sunC: '#c8d4f4', fog: '#6a7cb4', amb: [0.74, 0.8, 1.0], bloom: 1.05, wind: 0.4, backMix: 0, rays: 0.15, rim: 0.55, key: 0.14 },
    { at: 0.3, top: '#2a3a78', mid: '#6a84c0', bot: '#c8d0ec', sun: [0.93, 0.7], discC: '#ffffff', sunR: 0.0001, glow: 0, sat: 1.05, tint: [0.99, 0.99, 1.03], sunC: '#d8c8e8', fog: '#7484bc', amb: [0.78, 0.8, 0.98], bloom: 1.08, wind: 0.4, backMix: 0, rays: 0.2, rim: 0.6, key: 0.15 },
    { at: 0.5, top: '#22306a', mid: '#5a70b0', bot: '#b0b8e0', sun: [0.93, 0.7], discC: '#ffffff', sunR: 0.0001, glow: 0, sat: 1.06, tint: [1.0, 0.98, 1.02], sunC: '#c8c0e0', fog: '#5a68a4', amb: [0.72, 0.74, 0.94], bloom: 1.15, wind: 0.35, backMix: 0, rays: 0.15, rim: 0.55, key: 0.12 },
    { at: 1, top: '#1a2458', mid: '#44589a', bot: '#9aa4d0', sun: [0.93, 0.7], discC: '#ffffff', sunR: 0.0001, glow: 0, sat: 1.06, tint: [1.0, 0.97, 1.02], sunC: '#aab4e0', fog: '#4a5894', amb: [0.66, 0.7, 0.92], bloom: 1.2, wind: 0.3, backMix: 0, rays: 0.1, rim: 0.5, key: 0.1 },
  ],
  story: [
    { x: 8, text: 'Grandpa’s map has a sleigh drawn on this page, and a note: ask for the old man with the brass bells.', dur: 9 },
    { x: 46, text: 'He says the bells are so the deer know you are coming, and don’t have to be afraid.', dur: 8 },
    { x: CREST - 6, text: 'He told me that on Christmas Eve the whole valley lights up at once, when the church bell rings. I thought he made it up.', dur: 10 },
    { x: 208, text: 'He used to bring Grandma here for hot chestnuts. He still says nobody roasts them like this.', dur: 8 },
    { x: PX0 + 2, text: 'Grandpa learned to skate on this pond. He says he spent most of that winter sitting on it.', dur: 8 },
  ],
  build: marketBuild,
};
