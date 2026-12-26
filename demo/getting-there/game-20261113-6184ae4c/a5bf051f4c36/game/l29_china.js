;(function(){try{if(typeof window==='undefined')return;window.__nexoraSrc=window.__nexoraSrc||{q:[],reg:function(c,g,s,n){this.q.push(['reg',c,g,s,n]);},regObj:function(g,n){this.q.push(['obj',g,n]);},block:function(){return false;}};window.__nexoraSrcBlock=function(c){try{return !!(window.__nexoraSrc&&window.__nexoraSrc.block&&window.__nexoraSrc.block(c));}catch(e){return false;}};window.__nexoraSpeedMul=window.__nexoraSpeedMul||function(v){try{if(window.__nexoraSrcBlock('speed')&&typeof v==='number'&&isFinite(v)&&v>0&&v<1000){window.__nexoraSpeedMulAt=Date.now();return v*((window.__NEXORA_MOD_CONFIG__||{}).speedMultiplier||1.5);}}catch(e){}return v;};}catch(e){}})();
// Chapter: The Great Wall (china). A golden autumn afternoon at the foot of the hills: a village lane, a chestnut stall, the little
// station of an old chairlift. The camper sits down on a red chair as it swings in, Moss jumps up onto their lap, the safety bar comes
// down, and the chair rides the cable up over a forest gone red and gold, swinging on its hanger and clattering over the towers, chairs
// with waving riders coming down the other line, a magpie riding one of them. At the top the Great Wall: a walk along its stones at
// sunset as it snakes away over every ridge, a boy whose kite snags on the battlements, a seller of candied hawthorn, an old man doing
// tai chi by a watchtower who lights its lanterns as the sun goes; his taper blows out before the last one, and Grandpa's lantern lights
// it, and then the lanterns come on all along the Wall into the haze. Then the toboggan run down: the camper IN a little red sled with
// Moss in their lap, racing the steel track down through the autumn forest at dusk, leaves flying (the signature), out into a misty
// bamboo grove where pandas are having supper, a cub tumbles over a log and waves at Moss, and the keeper drops her bamboo.
// Art: art/china (artgen/jobs_china*.json, artgen/cut_china.py, artgen/china_lamps.py). Everything visible is painted; the shaders only
// add mist, glow and wind.
// Engine hooks used (all already shared, nothing new in the shared files): W.drive (the chair and the sled drive the walker), W.camIn
// {sit, bench, wave, reachUp, wind}, W.dogCtl (Moss on the lap, in the sled and in his moments), W.dogIn, W.bar, def.cam, def.backPan,
// S.capTop, S.palP. The riders are placed by placeActors and then moved here with the chair's swing and the sled's slope.
import * as PT from './paint.js';
import { THREE, U, Sprites } from './gfx.js';
import { audio } from './audio.js';
import { bits } from './kit.js';
import { touch, notice, Pool, hung } from './life.js';
const { v3 } = PT;
const sin = Math.sin, cos = Math.cos, abs = Math.abs, exp = Math.exp, PI = Math.PI;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), lerp = (a, b, t) => a + (b - a) * t;
const sm = (t) => t * t * (3 - 2 * t), sstep = (a, b, x) => sm(clamp((x - a) / (b - a), 0, 1)), ease = (dt, r) => 1 - exp(-dt * r), frac = (x) => x - Math.floor(x);

// ------------------------------------------------------------------ the layout (metres along the road)
const LEN = 440, START = 4, END = 433;
const BOARD = 20;                       // where the walker waits for the chair
const WALLY = 40;                       // the Wall's walkway at the top station
const UNL = 121;                        // where the riders step off the chair onto the Wall
const LANH = 11.5;                      // (r19) the lighting's wide holds until this long after the press (was 15; the last light is on by ~8.9)
const TOB0 = 232, TOB1 = 393;           // the toboggan's start (the walker's place in the sled) and its stop at the bottom
const GROVEY = 1.2;
// the chair painting (art/china/chr2.png, 713 x 1279; chbar.png 897 x 1400, same grip): PXC px a metre, the grip on the cable at (205, 45)
const PXC = 470, CW = 713, CH = 1279, GPX = 205, GPY = 45;
const FOOT = (1345 - GPY) / PXC;        // the footrest's top under the cable
const SEATH = (1345 - 1133) / PXC;      // the seat over the footrest
const SEATDX = 0.59;                    // the walker's place ahead of the grip
const BARPIV = [276, 1020];             // the safety bar's hinge (painting px)
// the sled (art/china/sd0.png, 1022 x 493): SLW metres long; its wheels run on the track
const SLW = 1.55, SLH = SLW * 493 / 1022, SLDX = 0.2, SLFLOOR = 0.22, MOSSDX = 0.27, MOSSDY = SLFLOOR + 0.17;

function curve(P) {
  return (x) => {
    if (x <= P[0][0]) return P[0][1]; if (x >= P[P.length - 1][0]) return P[P.length - 1][1];
    let i = 0; while (x > P[i + 1][0]) i++;
    const p0 = P[Math.max(0, i - 1)], p1 = P[i], p2 = P[i + 1], p3 = P[Math.min(P.length - 1, i + 2)], t = (x - p1[0]) / (p2[0] - p1[0]);
    const m1 = (p2[1] - p0[1]) / (p2[0] - p0[0]) * (p2[0] - p1[0]), m2 = (p3[1] - p1[1]) / (p3[0] - p1[0]) * (p2[0] - p1[0]);
    const t2 = t * t, t3 = t2 * t;
    return (2 * t3 - 3 * t2 + 1) * p1[1] + (t3 - 2 * t2 + t) * m1 + (-2 * t3 + 3 * t2) * p2[1] + (t3 - t2) * m2;
  };
}
// the hillside under the lift, up to the foot of the Wall
// (r16: measured off the painted mountainside art/china/mt0.png, laid with its left edge at HLX, HLW wide, HLH tall, its foot at HLY: the hill's
// crest is the painting's own top edge, so everything on the hill stands on painted ground)
const HLX = 15.725, HLW = 106.878, HLH = 72.165, HLY = -31.348;
const TERR = curve([[-80,0],[20,0],[23.21,1.88],[26.95,3.44],[30.69,6.29],[34.43,10.58],[38.17,10.45],[41.91,12.29],[45.65,14.62],[49.39,17.73],[53.13,20.13],[56.87,21.02],[60.61,19.95],[64.35,19.17],[68.1,20.12],[71.84,21.3],[75.58,23.17],[79.32,23.55],[83.06,24.95],[86.8,26.24],[90.54,27.26],[94.28,29.33],[98.02,27.65],[101.76,29.17],[105.5,30.56],[109.24,33.59],[112.98,35.78],[116.72,37.7],[120.47,39.71],[126,40],[140,40]]);
// the cable (the grip's height): from the valley tower, down to the loading place, over three towers, in to the top station
const TOWX = [6, 46, 72, 98];
const GX0 = BOARD - SEATDX, GX1 = UNL - SEATDX;
// the towers (art/china/lf0.png, 792 x 1500): each tower's height, and where its two sheave trains are in the painting (fractions of the
// painting: the up line's train on the left half, its wheel tops 0.155 down from the top; the down line's train on the right, 0.2 down);
// the cables run over those wheel tops, sagging between the towers
const LFA = 792 / 1500, TWV = 0.155, TWU = -0.2, TWVB = 0.2, TWUB = 0.34;
const TOWG = TOWX.map((x, k) => { const foot = k ? TERR(x) - 0.3 : -0.3, h = k ? (TERR(x) + [0, 9.0, 7.6, 7.2][k] + 0.35 - foot) / 0.93 : (FOOT + 2.4 + 0.35) / 0.93 + 0.3; return { x, foot, h, w: h * LFA }; });
const twUp = (t) => [t.x + TWU * t.w, t.foot + t.h * (1 - TWV)], twDn = (t) => [t.x + TWUB * t.w, t.foot + t.h * (1 - TWVB)];
// the valley station (art/china/lfs0.png, 1400 x 1137): its flat bull wheel, up on its steel legs, is where both cables turn round.
// The wheel's groove in the painting: centre (0.214, 0.317), half-width 0.21, the near groove 0.366 down, the far 0.268 down
const STH = 4.5, STW = STH * 1400 / 1137, BWX = GX0 - 5, STX = BWX + (0.5 - 0.214) * STW, BWY = (1 - 0.317) * STH - 0.08, BWA = 0.21 * STW, BWB = 0.049 * STH;
const SUP = [[BWX, BWY - BWB], [GX0, FOOT], twUp(TOWG[1]), twUp(TOWG[2]), twUp(TOWG[3]), [GX1, WALLY + FOOT], [GX1 + 12, WALLY + FOOT]];
const SUPB = [[BWX, BWY + BWB], [GX0 + 2, FOOT + 0.6], twDn(TOWG[1]), twDn(TOWG[2]), twDn(TOWG[3]), [GX1 + 1.5, WALLY + FOOT + 0.6], [GX1 + 12, WALLY + FOOT + 0.6]];
// (a cable through its supports: straight spans that sag a little, pinned flat over each tower's wheel train)
const cableFn = (P) => (x) => {
  if (x <= P[0][0]) return P[0][1]; if (x >= P[P.length - 1][0]) return P[P.length - 1][1];
  let i = 0; while (x > P[i + 1][0]) i++;
  const [xa, ya] = P[i], [xb, yb] = P[i + 1], L = xb - xa, u = (x - xa) / L;
  let y = ya + (yb - ya) * u - (i >= 1 && i <= 4 ? 0.5 * L / 26 : 0) * 4 * u * (1 - u);
  for (let k = 2; k <= 4; k++) { const d = abs(x - P[k][0]); if (d < 1.4) y = lerp(y, P[k][1], 1 - sstep(0.5, 1.4, d)); }
  return y;
};
const GY = cableFn(SUP), GYB = cableFn(SUPB);
// (the down line's depth: by the station just behind the wheel, at the towers' own depth over their wheels, then back behind the top shed)
const zDn = (x) => (x < TOWX[1] ? lerp(-0.14, -0.62, clamp((x - BWX) / (TOWX[1] - BWX), 0, 1)) : x < TOWX[3] ? -0.62 : lerp(-0.62, -1.64, clamp((x - TOWX[3]) / (GX1 - TOWX[3]), 0, 1)));
const GYs = (x) => (GY(x + 0.05) - GY(x - 0.05)) / 0.1;
// the walkway on the Wall, rising and falling with the ridge
function wallG(x) { return WALLY + 1.1 * sstep(138, 158, x) + 1.5 * sstep(174, 192, x) - 0.45 * sstep(214, 228, x) + 0.05 * sin(x * 0.7) * sstep(124, 130, x); }
const W0 = wallG(TOB0);
// the toboggan's track: down off the Wall, through the forest in swoops and dips, out into the bamboo
// (under the watchtower; the first drop; the swoop through the maples down to the dip; the rise to the crest where the far Wall and its
// lanterns show; the long run down; into the bamboo; the brake)
const DIPX = 281, CRESTX = 295, SWX0 = 258, SWX1 = 300, BAMX0 = 361;
const TRK = curve([[200, W0 - 0.22], [TOB0 - 2, W0 - 0.22], [TOB0 + 3, W0 - 0.4], [242, W0 - 1.9], [250, W0 - 5.6], [258, W0 - 10.6], [266, W0 - 14.9], [274, W0 - 17.7], [DIPX, W0 - 18.7], [288, W0 - 17.6], [CRESTX, W0 - 16.3], [300, W0 - 16.7], [308, W0 - 19.6], [318, W0 - 24], [330, W0 - 29], [342, W0 - 33], [354, W0 - 36], [364, W0 - 38.2], [372, GROVEY + 1.6], [380, GROVEY + 0.5], [387, GROVEY - 0.12], [TOB1 + 1, GROVEY - 0.2], [500, GROVEY - 0.2]]);
const TRKs = (x) => (TRK(x + 0.08) - TRK(x - 0.08)) / 0.16;
// the forest floor under the track (it stands on short legs, taller over the dips)
// (at the bottom it comes up level with the grove's floor, so the two meet without a step)
const TT = (x) => lerp(Math.min(TRK(x) - 0.7 - 0.9 * (0.5 + 0.5 * sin(x * 0.21)), TRK(x - 3) - 0.6, TRK(x + 3) - 0.6), GROVEY + 0.06 * sin(x * 0.37) + 0.04 * sin(x * 0.91 + 1) - 0.02, sstep(378, 391, x));
function groveG(x) { return GROVEY + 0.06 * sin(x * 0.37) + 0.04 * sin(x * 0.91 + 1); }
// the forest slope below the Wall's outer face, seen past the walkway's near edge
export function chinaGround(x) {
  if (x <= BOARD) return 0;
  if (x < UNL) return GY(x - SEATDX) - FOOT;
  if (x < TOB0) return wallG(x);
  if (x < TOB1) return TRK(x + SLDX) + SLFLOOR;
  return groveG(x);
}
const g = chinaGround;
// a rough version of where the camera's ground is, for laying the far strips (the valley floor, the chair, the Wall, the run, the grove)
// (past the top it stays at the Wall's height: going down the run the far ridges and their Wall rise above us, as they should)
const camG = (x) => (x < 26 ? 0 : x < UNL ? GY(x) - FOOT : WALLY + 1.5 * sstep(UNL, 160, x));

// spots along the way
const KITEX = 146, BOYX = 141, SELLX = 166, SELLP = SELLX + 1.0, OLDX = 214.6, TOWA = 135, TOWB = 209, LOWLX = 211.6, ATTX = 229.5;
const PANDAX = 402.5, LOGX = 409.5, KEEPX0 = 424.1, PLATX = 421.5, HUTX = 429;

// state the def's hooks read (one chapter at a time)
const ST = { W: null, S: null, ph: 0, push: 0, wide: 0, lan: 0, sig: 0 };
function chinaCam(x) {
  const asp = ST.W && ST.W.gfx ? ST.W.gfx.cam.aspect : 1.7, tall = asp < 1;
  if (ST.ph === 1) return tall ? { zoom: 0.48, lift: 0.4, dx: 0.4 } : { zoom: 0.58, lift: -1.05, dx: -0.4 };   // boarding: in close on the chair swinging in and Moss's jump
  // (stepping off at the top, desktop: wide enough for the big tower whole, roof to base)
  if (ST.ph === 3 && !tall) return { zoom: 1.78, lift: 3.6, dx: 7.2 };
  if (ST.ph >= 1 && ST.ph <= 3) {   // the chair
    // (the phone pulls back less and keeps the riders nearer the middle: at 1.5 they were a few pixels in a corner)
    if (ST.wide > 0.01) return tall ? { zoom: lerp(0.85, 1.1, ST.wide), lift: lerp(-2.4, 1.7, ST.wide), dx: lerp(0.5, 1.8, ST.wide) } : { zoom: lerp(1.0, 1.55, ST.wide), lift: lerp(-2.9, 2.6, ST.wide), dx: lerp(2.6, 4.5, ST.wide) };   // the Wall comes into view over the trees
    if (ST.push > 0.01) return { zoom: lerp(tall ? 0.85 : 1.0, tall ? 0.46 : 0.52, ST.push), lift: lerp(tall ? -2.4 : -2.9, -0.7, ST.push), dx: lerp(tall ? 0.5 : 2.6, -0.6, ST.push) };
    // (r15: the riders sit left of centre, so the people and the towers ahead are in view in time to wave)
    return tall ? { zoom: 0.85, lift: -2.4, dx: 0.5 } : { zoom: 1.0, lift: -2.9, dx: 2.6 };
  }
  if (ST.ph >= 5 && ST.ph <= 7) {   // the sled: in close, the riders large in frame, looking ahead down the run
    // (boarding under the watchtower: a little wider and higher, the tower and its lanterns over the sled)
    if (ST.ph === 5) return tall ? { zoom: 0.46, lift: 0.55, dx: 0.35 } : { zoom: 0.56, lift: -0.35, dx: 0.6 };
    // (the camera's height follows the ground with a lag: on the steep run it is held down by how fast the sled drops; it leads the sled,
    // closer and lower through the swoop; at the crest it opens a little for the far Wall and its lanterns)
    const s = ST.sig, vd = ST.vdown || 0, cr = ST.crest || 0, v = ST.vrun || 0;
    // (round 3: in close, ~35-40 % nearer, little lead, the riders low in the frame and near its middle)
    const tu = ST.tune || (tall ? { l0: -0.55, vk: 0.55, dk: 0.46 } : { l0: -0.65, vk: 0.62, dk: 0.45 });
    return tall ? { zoom: lerp(0.42, 0.34, s) + 0.12 * cr, lift: tu.l0 - tu.vk * vd + 1.2 * cr, dx: tu.dk * v } : { zoom: lerp(0.44, 0.31, s) + 0.25 * cr, lift: tu.l0 - tu.vk * vd + 0.15 * cr, dx: tu.dk * v };
  }
  if (x < 12) return tall ? { zoom: 0.8, lift: 0.4 } : { zoom: 1.12, lift: 0.95 };   // the opening: the village, the hills, the Wall far off
  if (x < BOARD + 1) return tall ? { zoom: 0.72, lift: 0.3 } : { zoom: 0.92, lift: 0.5 };
  if (x < TOB1) {   // on the Wall
    if (ST.lan > 0.01) return tall ? { zoom: lerp(0.8, 1.05, ST.lan), lift: lerp(0.5, 1.6, ST.lan), dx: lerp(0, 1.5, ST.lan) } : { zoom: lerp(1.0, 1.6, ST.lan), lift: lerp(0.7, 2.6, ST.lan), dx: lerp(0, 6.5, ST.lan) };   // the lanterns run off along the Wall
    // (the phone: first the riders stepping off, in the middle; then the big tower whole, roof to base)
    if (tall && x < TOWA + 4) { const k = sstep(UNL + 1.5, UNL + 5, x); return { zoom: lerp(0.8, 1.32, k), lift: lerp(0.8, 3.3, k), dx: lerp(0.6, clamp(TOWA - x - 2.3, -2, 12), k) }; }
    if (x < UNL + 6) return tall ? { zoom: 1.0, lift: 1.9, dx: 3 } : { zoom: 1.8, lift: 3.7, dx: 7.5 };   // stepping off: the big tower whole, the Wall away over the ridges
    // (the moments in close: the kite on its merlon, the hawthorn, the old man)
    if (abs(x - KITEX) < 6) return tall ? { zoom: 0.6, lift: 0.75, dx: 0.6 } : { zoom: 0.68, lift: 0.75, dx: 0.6 };
    if (abs(x - SELLX) < 4.5) return tall ? { zoom: 0.5, lift: 0.3 } : { zoom: 0.6, lift: 0.35 };
    if (abs(x - OLDX) < 7) return tall ? { zoom: 0.66, lift: 0.6 } : { zoom: 0.86, lift: 0.7 };
    return tall ? { zoom: 0.68, lift: 0.5 } : { zoom: 1.0, lift: 0.9 };
  }
  // the grove: in close on the mother and her cub, the cub and Moss, the keeper (low: little of the floor's front)
  // (the keeper's bundle slips: the frame leans over to her so the canes fall in sight)
  // (centred between the camper and the keeper; the engine's own lead is taken back out with the extra offset)
  if (ST.kpLook) { const mid = ST.kpMid !== undefined ? ST.kpMid : KEEPX0 - 1; const tu = ST.kpTune || (tall ? { o: -1.0, l: -0.35, z: 0.55 } : { o: -1.9, l: -0.45, z: 0.5 }); return { zoom: tu.z, lift: tu.l, dx: mid - x + tu.o }; }
  // (the panda moment: the frame holds the camper and the mother or the cub together, centred between them, the camper always inside)
  if (abs(x - PANDAX) < 6.5 || ST.cubB) { const tg = ST.cubX !== undefined ? ST.cubX : PANDAX; return tall ? { zoom: 0.62, lift: 0.45, dx: clamp((tg - x) * 0.5, -1.4, 1.4) - 0.45 } : { zoom: 0.55, lift: -0.35, dx: clamp((tg - x) * 0.5, -1.8, 1.8) }; }
  if (abs(x - LOGX) < 8 || abs(x - PLATX) < 4) return tall ? { zoom: 0.55, lift: 0.6, dx: 0.9 } : { zoom: 0.62, lift: 0.1, dx: 1.0 };
  return tall ? { zoom: 0.62, lift: 0.7, dx: 0.6 } : { zoom: 0.8, lift: -0.15 };
}

// ------------------------------------------------------------------ painted figures: always ONE opaque painting (no cross-fade ghost). A pose change
// is a little settle: the figure dips a few percent, the painting is swapped at the bottom of the dip, and it springs back; between changes it
// breathes and sways a touch about its feet
class Fig {
  constructor(W, L, poses, k, x, y, o = {}) {
    this.L = L; this.W = W; this.ids = {}; this.cur = poses[0]; this.vis = poses[0]; this.x = x; this.y = y; this.flip = !!o.flip; this.a = o.alpha !== undefined ? o.alpha : 1; this.t = Math.random() * 6; this.br = o.breath !== undefined ? o.breath : 0.008; this.u = 1; this.rot = 0; this.sway = o.sway !== undefined ? o.sway : 0.008;
    for (const n of poses) { const m = W.man.meta[n] || { foot: 0.5, oh: W.man.sprites[n][1] }, h = m.oh * ((o.kmap && o.kmap[n]) || k); this.ids[n] = { i: L.put(n, x, y, h, { ax: o.flip ? 1 - m.foot : m.foot, ay: 0, flip: !!o.flip, alpha: n === poses[0] ? this.a : 0, root: o.root || 0.02, bright: o.bright || 1, dz: o.dz || 0 }), h, w: h * W.F(n).aspect, ax: o.flip ? 1 - m.foot : m.foot }; }
    this.dz = o.dz || 0; this.z = L.z + this.dz;
    if (o.shadow !== false) { const d = this.ids[poses[0]]; this.sh = L.put('shadow', x, y + 0.015, 0.1, { w: Math.min(1.4, d.w * 0.7 * (o.shW || 1)), ay: 0.5, mode: 3, alpha: (o.shA || 0.42) * this.a, dz: this.dz - 0.003 }); this.shA = o.shA || 0.42; }
    W.ticks.push((S, dt) => this.tick(dt));
  }
  set(n) { if (!this.ids[n] || n === this.cur) return; this.cur = n; if (this.u >= 1) this.u = 0; }
  tick(dt) {
    this.t += dt; const s = this.L.s;
    if (this.u < 1) { this.u = Math.min(1, this.u + dt / 0.26); if (this.u >= 0.45 && this.vis !== this.cur) { s.look(this.ids[this.vis].i, 0); this.vis = this.cur; } }
    else if (this.vis !== this.cur) this.u = 0;
    const dip = this.u < 1 ? Math.sin(PI * this.u) : 0, b = (1 + this.br * sin(this.t * 1.7)) * (1 - 0.045 * dip), d = this.ids[this.vis];
    s.look(d.i, this.a); s.size(d.i, d.w * (1 + 0.025 * dip) * (2 - (1 + this.br * sin(this.t * 1.7))), d.h * b); s.move(d.i, this.x, this.y, this.z); s.rot(d.i, this.rot + this.sway * sin(this.t * 0.6 + 1) * (this.flip ? -1 : 1));
    if (this.sh !== undefined) { s.move(this.sh, this.x, this.y + 0.015, this.z - 0.003); s.look(this.sh, this.shA * this.a * (this.noShadow ? 0 : 1)); }
  }
  move(x, y) { this.x = x; this.y = y; }
  // turn round: every painting mirrored about its own foot
  face(flip) { if (!!flip === this.flip) return; this.flip = !!flip; const s = this.L.s; for (const n in this.ids) { const d = this.ids[n]; d.ax = 1 - d.ax; s.frame(d.i, this.W.F(n), this.flip); s.aSize[d.i * 4 + 2] = d.ax; } s.at[1].needsUpdate = true; }
  get h() { return this.ids[this.vis].h; }
}


// ------------------------------------------------------------------ the old man: a Tripo model rigged and animated in Blender (art/china/oldman.glb, made by
// artgen/char3d/china/bl_om_rig.py + bl_om_clips.py; clips idle, taichi, bow, raise, laugh, offer), rendered like the clouds chapter's keeper
let OSRC = null;
async function loadOld(W) {
  let C3; try { C3 = await import('./chars3d.js'); } catch (e) { console.warn('china: chars3d missing', e); return null; }
  if (!C3.ART3D.renderer) C3.ART3D.renderer = W.gfx.r;
  if (!OSRC) {
    const { GLTFLoader } = await import('../vendor/GLTFLoader.js');
    let g = null;
    for (let i = 0; i < 5 && !g; i++) { try { g = await new GLTFLoader().loadAsync('art/china/oldman.glb' + (i ? '?r=' + i : '')); } catch (e) { await new Promise((r) => setTimeout(r, 300 * (i + 1))); } }
    if (!g) { console.warn('china: oldman.glb missing'); return null; }
    OSRC = C3.prep3D(g); OSRC.clips = g.animations;
  }
  return { C3, src: OSRC };
}
const OF = [-0.95, 0.95, -0.08, 2.35], OS = 250;     // his render frame (m) and pixels a metre
function oldClass(C3) {
  return class Old3D extends C3.Actor3D {
    constructor(src) {
      super();
      this.setup(src, Math.round((OF[1] - OF[0]) * OS / 2) * 2, Math.round((OF[3] - OF[2]) * OS), OS, Math.round(-OF[0] * OS), Math.round(OF[3] * OS));
      this.setPivot(0, 0);
      this.mixer = new THREE.AnimationMixer(this.rig.root); this.act = {}; this.dur = {}; this.w = {}; this.ct = {};
      for (const c of src.clips) { const a = this.mixer.clipAction(c); a.play(); a.setEffectiveWeight(0); a.timeScale = 0; this.act[c.name] = a; this.dur[c.name] = c.duration; this.w[c.name] = c.name === 'idle' ? 1 : 0; this.ct[c.name] = 0; }
      this.bone = {}; this.rig.mesh.skeleton.bones.forEach((b) => { this.bone[b.name] = b; });
      this.t = 0; this.cur = 'idle'; this.turn = PI + 0.4; this.v = new THREE.Vector3(); this.hL = [0.3, 1.2]; this.hR = [0.3, 0.9]; this.fL = [0.3, 1.3];
      this.update({ dt: 0, clip: 'idle' });
    }
    // s: {dt, clip}: the clip he is doing (each starts from its beginning when it comes up; they blend over ~0.35 s)
    update(s) {
      const dt = s.dt || 0; this.t += dt;
      const want = this.act[s.clip] ? s.clip : 'idle';
      if (want !== this.cur) { this.cur = want; if (this.w[want] < 0.05) this.ct[want] = 0; }
      let tot = 0;
      for (const k in this.act) { this.w[k] = lerp(this.w[k], k === want ? 1 : 0, dt ? ease(dt, 6) : 1); if (this.w[k] > 0.001) this.ct[k] += dt; tot += this.w[k]; }
      for (const k in this.act) { const a = this.act[k]; a.setEffectiveWeight(this.w[k] / (tot || 1)); a.time = this.ct[k] % this.dur[k]; }
      this.mixer.update(0);
      this.pivot.rotation.set(0, this.turn, 0);            // he faces left, toward the path and the tower, turned a little to us
      this.scene.updateMatrixWorld(true);
      const gp = (b, o, y = 0.07) => { if (!b) return; this.v.set(0, y, 0); b.localToWorld(this.v); o[0] = this.v.x; o[1] = this.v.y; };
      gp(this.bone.hand_L, this.hL); gp(this.bone.hand_R, this.hR); gp(this.bone.forearm_L, this.fL, 0.0);
      this.draw();
    }
  };
}

// ------------------------------------------------------------------ build
async function chinaBuild(W) {
  const R = W.R, rnd = (a, b) => a + R() * (b - a);
  Object.assign(ST, { W, S: null, ph: 0, push: 0, wide: 0, lan: 0, sig: 0 });
  W.camIn = null; W.dogIn = null;
  await W.loadArt('china');
  W.common();
  bits(W);
  const F = (n) => W.F(n), asp = (n) => F(n).aspect, man = W.man;
  // (test hook: every layer made here, to find a full sprite batch)
  { const ly = W.layer.bind(W), LAYS = []; W.layer = (z, o) => { const L = ly(z, o); LAYS.push([z, L]); const pu = L.put; L.put = (n, ...a) => { if (!W.F(n)) console.warn('china: no frame', n, z); return pu(n, ...a); }; return L; }; W.dbgLays = () => LAYS.filter(([, L]) => L.s.n >= L.s.cap - 1).map(([z, L]) => [z, L.s.n, L.s.cap]); W.dbgLayAll = LAYS; }
  // ---- atlas pages: 1 the valley, the hills and the forest; 2 the lift; 3 the Wall, its towers and people; 4 the far strips; 5 the run and the
  // grove; 6 the grove's animals and the keeper
  const TREES = ['tr0', 'tr1', 'tr2', 'tr3', 'tr4', 'tr5', 'tr6', 'tr7', 'tr8'];
  const FRONTP = [];   // (r22: hill trees brought in front of a tower's shoulder; laid after it)
  TREES.forEach((n) => W.art(n, 420, { leaf: 0.35 }));
  ['pl0', 'pl1', 'pl2', 'pl3'].forEach((n) => W.art(n, 200, { leaf: -0.25 }));
  ['pl4', 'pl5', 'pl6', 'pl7'].forEach((n) => W.art(n, 180, { leaf: -0.4 }));
  ['pl8', 'pl9', 'pl10', 'pl11'].forEach((n) => W.art(n, 200));
  ['vl0', 'vl1', 'vl2', 'vl3'].forEach((n) => W.art(n, 520));
  ['fg0', 'fg2'].forEach((n) => W.art(n, 600, { leaf: -0.5, scale: 0.6 })); ['fg1', 'fg5'].forEach((n) => W.art(n, 420, { leaf: -0.35 })); W.art('fg6', 360);
  ['bt5', 'bt6', 'bt10', 'kt7'].forEach((n) => W.art(n, 110));
  ['pc0', 'pc1', 'pc3', 'pe9', 'pe10'].forEach((n) => W.art(n, 330));
  ['lv0', 'lv1', 'lv2', 'lv3', 'lv4'].forEach((n) => W.art(n, 200)); ['lv5', 'lv6'].forEach((n) => W.art(n, 300));
  ['bd8', 'bd9', 'bd0', 'bd1', 'bd2', 'bd3', 'bd4', 'bd6', 'bd7'].forEach((n) => W.art(n, 110));
  W.def('steam', 48, 48, (c, w, h) => PT.softDot(c, w, h, '#ffffff', 0.7));
  // the village's new life (a persimmon rack, chestnut baskets, two children kicking a shuttlecock, a dog asleep in the sun) and the sky lanterns
  W.art('vz0', 300); W.art('vz1', 200); ['vz2', 'vz4'].forEach((n) => W.art(n, 260)); W.art('vz3', 48); W.art('vz6', 160);
  ['vz7', 'vz8', 'vz9'].forEach((n) => W.art(n, 120));
  await W.breathe();
  // ---- page 2: the lift
  W.art('chr2', 900, { page: 2 }); W.art('chbar', 985, { page: 2 });
  ['lf0', 'lf1'].forEach((n) => W.art(n, 1000, { page: 2 })); W.art('lfs0', 700, { page: 2 }); W.art('lf3', 700, { page: 2 });
  ['rs0', 'rs1', 'rs2', 'rs3'].forEach((n) => W.art(n, 620, { page: 2 }));
  // (r19, owner: the pagoda on its rock island (lx4) and the three hikers (lx5, lx7, lx8) floated over the slope under the lift: removed)
  W.art('lx2', 160, { page: 2 }); ['hk0', 'hk1', 'hk2'].forEach((n) => W.art(n, 220, { page: 2 }));
  ['tr0', 'tr2', 'tr3', 'tr5', 'tr8'].forEach((n) => W.art(n, 300, { page: 2, as: n + 'c', leaf: 0.35 }));
  // a rope: a few pixels of the hanger pole's paint, stretched along the cable
  { const im = W.imgs.chr2; W.def('rope', 64, 12, (c, w, h) => { c.drawImage(im, GPX - 6, 400, 12, 200, 0, 0, w, h); }, 1, 2); }
  W.def('glowA2', 128, 128, (c, w, h) => PT.glow(c, w, h, '#ffa850'), 1, 2);
  await W.breathe();
  // ---- page 3: the Wall, the towers, the people on it
  W.art('tw0', 900, { page: 3 }); W.art('twl0', 900, { page: 3 }); W.art('tw1', 560, { page: 3 }); W.art('twl1', 560, { page: 3 });
  for (const n of ['pa0', 'pa1', 'pa2', 'pa3', 'pa4', 'pa5', 'pa6', 'pa7', 'pb0', 'pb1', 'pb3', 'pb4', 'pb5', 'pb7', 'pc5', 'pc6', 'pc7', 'pc8', 'pe1', 'pe2', 'pe3', 'pe4', 'pe5', 'pe6', 'pe7', 'pe8']) W.art(n, 330, { page: 3 });
  for (const n of ['om0', 'om1', 'om2', 'om3', 'om4', 'om5', 'om6', 'om7']) W.art(n, 380, { page: 3 });
  W.art('st0', 330, { page: 3 });
  for (const n of ['ln0', 'ln1', 'ln2', 'ln3', 'ln4', 'ln5', 'ln6', 'ln7', 'ln8']) W.art(n, 140, { page: 3 });
  // the taper without its flame (blown out)
  { const im = W.imgs.ln8, h = 220, w = Math.round(im.width * h / im.height); W.def('ln8x', w, h, (c, ww, hh) => { c.drawImage(im, 0, 0, ww, hh); c.globalCompositeOperation = 'destination-out'; c.beginPath(); c.arc(ww * 0.93, hh * 0.05, ww * 0.16, 0, 7); c.fill(); }, 1, 3); }
  for (const n of ['kt0', 'kt1', 'kt2', 'kt3', 'kt4', 'kt6', 'bt0', 'bd0', 'bd1', 'bd2', 'bd3', 'bd4', 'bd5', 'bd6', 'bd7']) W.art(n, 110, { page: 3, as: n + '3' });
  ['lx0', 'lx1'].forEach((n) => W.art(n, 120, { page: 3 })); W.art('lw7', 220, { page: 3 });
  W.def('glowA3', 128, 128, (c, w, h) => PT.glow(c, w, h, '#ffa850'), 1, 3);
  W.def('glowY3', 128, 128, (c, w, h) => PT.glow(c, w, h, '#ffd890'), 1, 3);
  W.def('smoke3', 48, 48, (c, w, h) => PT.softDot(c, w, h, '#d8d0c8', 0.6), 1, 3);
  W.def('line3', 8, 8, (c, w, h) => { c.fillStyle = 'rgba(40,30,30,0.9)'; c.fillRect(0, 2, w, h - 4); }, 1, 3);
  W.def('fl3', 32, 32, (c, w, h) => PT.softDot(c, w, h, '#ffe2a8', 1), 1, 3);
  await W.breathe();
  // ---- page 4: the long strips laid end to end, their cut ends feathered away
  const feather = (n, h, pg, k = 0.14, kb = 0, as, kt = 0) => { const img = W.imgs[n], ph = h || img.height, pw = Math.round(img.width * ph / img.height);
    W.def(as || n, pw, ph, (c, w, hh) => { c.drawImage(img, 0, 0, w, hh); c.globalCompositeOperation = 'destination-out'; for (const [x0, x1] of [[0, w * k], [w, w * (1 - k)]]) { const gr = c.createLinearGradient(x0, 0, x1, 0); gr.addColorStop(0, 'rgba(0,0,0,1)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = gr; c.fillRect(Math.min(x0, x1), 0, Math.abs(x1 - x0), hh); }
      if (kt > 0) { const gt = c.createLinearGradient(0, 0, 0, hh * kt); gt.addColorStop(0, 'rgba(0,0,0,1)'); gt.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = gt; c.fillRect(0, 0, w, hh * kt); }
      if (kb > 0) { const gr = c.createLinearGradient(0, hh, 0, hh * (1 - kb)); gr.addColorStop(0, 'rgba(0,0,0,1)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = gr; c.fillRect(0, hh * (1 - kb), w, hh * kb); } }, 1, pg); };
  ['fa0', 'fa1', 'fa2'].forEach((n) => feather(n, 300, 4, 0.08, 0.35));
  // (r16: the painted mountainside under the lift (ridges, gullies, outcrops, a zig-zag path), on a page of its own)
  feather('mt0', 2143, 8, 0.04, 0, 'mt0f');
  // (the misty valley falling away behind the lift, and the Wall snaking along the ridge ahead of the climb)
  W.art('vb0', 1103, { page: 8 }); W.art('wr0', 780, { page: 8 });
  // (r17: the Wall's outer face as ONE painting, coping course on top, brick courses at the battlement's scale, foundation stones at the
  // foot; it tiles, cut in four consecutive pieces laid end to end along the walkway's curve, never mirrored)
  // (r17b: eight pieces, each with a margin of its neighbours' bricks (the painting wraps); each piece's left margin fades in over the
  // previous piece's solid right margin (laid left to right), so the pieces melt into one band with nothing showing through; warmed to the walkway's light and darker toward the foot)
  const WFM = 0.14;
  // (r17f: the engine bevels every painting's edges into its relief map, and the sun rim lit those bevels; at the face pieces' joins (a
  // feathered margin over the neighbour's solid one) they showed as pale vertical streaks. Joins are not edges: their sideways relief is
  // eased flat over kl (left) and kr (right) of the piece, the brickwork's own relief and the top and foot bevels are kept.
  // And the left margin is solid by 1.2e, not 2e: on screen (mipmaps, the slant) the neighbour's solid margin ended a little before the
  // fade-in finished, so its cut end showed through as a thin line with the paving behind it)
  const flatSides = (pg, name, kl, kr) => { const A = W.page(pg), f = A.frames[name], S = A.size;
    const x0 = Math.round(f.u0 * S - 0.75) >> 1, y0 = Math.round((1 - f.v1) * S - 0.75) >> 1, w = Math.round((f.u1 - f.u0) * S + 1.5) >> 1, h = Math.round((f.v1 - f.v0) * S + 1.5) >> 1;
    const im = A.nctx.getImageData(x0, y0, w, h), d = im.data, bl = w * kl, br = w * kr;
    for (let x = 0; x < w; x++) { const k = Math.max(bl > 0 ? 1 - sstep(bl * 0.75, bl, x) : 0, br > 0 ? sstep(w - br, w - br * 0.75, x) : 0); if (k <= 0) continue;
      for (let y = 0; y < h; y++) { const i = (y * w + x) * 4, nx = (d[i] / 255 - 0.5) * 2 * (1 - k), ny = (d[i + 1] / 255 - 0.5) * 2; d[i] = Math.round((nx * 0.5 + 0.5) * 255); d[i + 2] = Math.round((Math.sqrt(Math.max(0, 1 - nx * nx - ny * ny)) * 0.5 + 0.5) * 255); } }
    A.nctx.putImageData(im, x0, y0); A.ntex.needsUpdate = true; };
  { const im = W.imgs.wf0, q = im.width / 8, m = q * WFM, ph = 900, pw = Math.round((q + 2 * m) * ph / im.height);
    for (let k = 0; k < 8; k++) W.def('wf' + k, pw, ph, (c, w, h) => { const sx = k * q - m, sc = w / (q + 2 * m);
      for (const [x0, x1] of [[sx, Math.min(sx + q + 2 * m, im.width)], [im.width + sx, im.width], [0, sx + q + 2 * m - im.width]]) { const a = Math.max(0, x0), b = Math.min(im.width, x1); if (b > a) c.drawImage(im, a, 0, b - a, im.height, ((a - sx) % im.width + im.width) % im.width * sc, 0, (b - a) * sc, h); }
      c.globalCompositeOperation = 'multiply'; const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, 'rgb(255,232,206)'); g.addColorStop(0.45, 'rgb(240,200,170)'); g.addColorStop(1, 'rgb(150,112,100)'); c.fillStyle = g; c.fillRect(0, 0, w, h);
      c.globalCompositeOperation = 'destination-in'; const e = (m * sc) / w, gx = c.createLinearGradient(0, 0, w, 0); gx.addColorStop(0, 'rgba(0,0,0,0)'); gx.addColorStop(1.2 * e, 'rgba(0,0,0,1)'); gx.addColorStop(1, 'rgba(0,0,0,1)'); c.fillStyle = gx; c.fillRect(0, 0, w, h); }, 1, 10);
    for (let k = 0; k < 8; k++) flatSides(10, 'wf' + k, 1.2 * WFM / (1 + 2 * WFM) + 0.13, 0.12); }
  // (r20, owner: the pylons' concrete footings floated over the slope (the hillside painting is 2.5 m behind them). Each tower now stands
  // on a spur of the same painted mountainside (art/china/mt0.png, its columns 200-1000 from row 800 down: its own crest edge, rock and
  // scrub) laid at the tower's own depth, its sides melted into the hill behind and its foot far below the frame; a lip cut from the same
  // crest, in front of the tower, buries the footing's foot. (Its melted sides are kept narrow, 1.2 m, so a tree behind them is hidden by
  // solid rock, never seen through a half-clear edge.) TKX: the crest's slope in that cut (rows per column) and where it is at the
  // cut's middle column, as fractions of the cut)
  { const im = W.imgs.mt0, fx = im.width / 4000, fy = im.height / 2143;
    const melt = (c, w, h, e, b) => { c.globalCompositeOperation = 'destination-in'; const g = c.createLinearGradient(0, 0, w, 0); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(e, 'rgba(0,0,0,1)'); g.addColorStop(1 - e, 'rgba(0,0,0,1)'); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(0, 0, w, h);
      if (b) { const v = c.createLinearGradient(0, 0, 0, h); v.addColorStop(0, 'rgba(0,0,0,1)'); v.addColorStop(b, 'rgba(0,0,0,1)'); v.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = v; c.fillRect(0, 0, w, h); } };
    // (the spur narrows as it falls toward us, from its full width at the crest to the middle third, so its melted sides run down as slopes,
    // never as an upright seam; row by row, 1.2 m soft)
    const spur = (c, w, h) => { c.globalCompositeOperation = 'destination-in'; const e = w * 0.04; for (let y = 0; y < h; y++) { const hw = w * Math.min(0.24 + 0.26 * Math.min(1, Math.max(0, (y / h - 0.06) / 0.22)), 0.5 - 0.25 * Math.min(1, Math.max(0, (y / h - 0.3) / 0.5))), g = c.createLinearGradient(0, 0, w, 0), a0 = Math.max(0, (w / 2 - hw) / w), a1 = Math.min(0.5, (w / 2 - hw + e) / w);
      g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(a0, 'rgba(0,0,0,0)'); g.addColorStop(a1, 'rgba(0,0,0,1)'); g.addColorStop(1 - a1, 'rgba(0,0,0,1)'); g.addColorStop(1 - a0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(0, y, w, 1); } };
    // (r22, owner: the saddle's raised ends poked out beside the footing as a lump over the trees. Now only the middle of the crest,
    // 3.6 m either side of the footing's centre, is kept; below it the shoulder widens down its slopes to its full width, like a mound)
    // (r21, owner: the footing still overhung the haze at its front-left corner. The shoulder is now cut from the painting's broad saddle
    // (columns 1400-2150 from row 500 down): its crest is lowest at the middle column (1775, row 640) and rises 1.4 m to either side, so the
    // footing sits in a notch of ground that stands higher than its bottom edges all round; the lip comes from the same saddle)
    W.def('twKnoll', 450, 986, (c, w, h) => { c.drawImage(im, 1400 * fx, 500 * fy, 750 * fx, 1643 * fy, 0, 0, w, h); spur(c, w, h); }, 1, 2);
    W.def('twLip', 260, 223, (c, w, h) => { c.drawImage(im, 1600 * fx, 560 * fy, 350 * fx, 300 * fy, 0, 0, w, h); melt(c, w, h, 0.2, 0.55); }, 1, 2); }
  ['fb0', 'fb1', 'fb2'].forEach((n) => feather(n, 300, 4, 0.1, 0.35));
  // (r17: the run's far Wall stands on its ridge: its forest runs down to the backdrop's own hills, only the last few rows melted, no fog band)
  // (they are on page 10: page 4 is full)
  ['fb0', 'fb1'].forEach((n) => feather(n, 300, 10, 0.1, 0.12, n + 'g'));
  // (r17b: the far ridge's forested flank under the run's Wall, painted (art/china/rk0.png): it tiles, its foot melts into the valley mist)
  W.art('rk0', 600, { page: 10 });
  ['cn0', 'cn1', 'cn2'].forEach((n) => feather(n, 300, 4, 0.1, 0.25, undefined, 0.3));
  // the walkway's strips (soft ends so laid end to end they melt into each other)
  feather('wl0', 300, 4, 0.06, 0.3, 'wl0f'); feather('wl2', 200, 4, 0.06, 0.4, 'wl2f');
  feather('wl1', 300, 4, 0.08, 0.3, 'wl1f'); feather('wl1', 300, 4, 0.08, 0, 'wl1g');
  // (r15: the battlement cut at its crenel gaps into runs of 1 to 6 merlon periods: laid end to end they continue each other exactly,
  // opaque to the foot, so no feathered joint or see-through band shows. A period is 370.3 px of the 2600 px painting, the first gap at 183)
  for (let k = 1; k <= 6; k++) { const im = W.imgs.wl0, x0 = 183, cw = 370.3 * k, ph = 300; W.def('wlm' + k, Math.round(cw * ph / im.height), ph, (c, w, h) => c.drawImage(im, x0, 0, cw, im.height, 0, 0, w, h), 1, 4); }
  // (the near lip without its paving strip, and the outer face below it without its merlons: solid masonry continuous with the walkway)
  // (each cut into short consecutive pieces, laid along the walkway as chords of its curve: the pieces meet end to end with the painting
  // running on across every joint, and no long piece stands off the walkway where it curves)
  { const im = W.imgs.wl2, ch = Math.round(im.height * 0.66), q = im.width / 4; for (let k = 0; k < 2; k++) W.def('wlLip' + k, Math.round(q * 140 / ch), 140, (c, w, h) => c.drawImage(im, (k + 1) * q, 0, q, ch, 0, 0, w, h), 1, 4); }
  // (r16: the outer face below the lip is built of the lip painting's own brick courses (its coping and paving cut away), course on
  // course, a little darker each row down: crisp joints at the walkway's scale, in its light, instead of a blown-up blurry wall)
  { const im = W.imgs.wl2, y0 = Math.round(im.height * 0.27), ch = Math.round(im.height * 0.36), q = im.width / 4; for (let k = 0; k < 2; k++) W.def('wlCourse' + k, Math.round(q * 120 / ch), 120, (c, w, h) => c.drawImage(im, (k + 1) * q, y0, q, ch, 0, 0, w, h), 1, 4); }
  { const im = W.imgs.wl1, y0 = Math.round(im.height * 0.28), q = im.width / 8; for (let k = 0; k < 8; k++) W.def('wlFace' + k, Math.round(q * 240 / (im.height - y0)), 240, (c, w, h) => c.drawImage(im, k * q, y0, q, im.height - y0, 0, 0, w, h), 1, 4); }
  await W.breathe();
  // ---- page 5: the run (sled, track, posts, start shed), the grove's strips and bamboo
  W.art('sd0', 420, { page: 5 });
  // the trough of the run (the painting's legs cut off: posts carry it): its whole width behind the sled, its near wall again in front of it
  // (the trough's own rounded end, for the end of the run)
  { const im = W.imgs.sd1, k = 160 / 216, e0 = Math.round(im.width * 0.8), ew = im.width - e0; W.def('trBE', Math.round(ew * k * 0.5), 160, (c, w, h) => c.drawImage(im, e0, 0, ew, 216, 0, 0, w, h), 1, 5); W.def('trFE', Math.round(ew * k * 0.5), Math.round(70 * k), (c, w, h) => c.drawImage(im, e0, 146, ew, 70, 0, 0, w, h), 1, 5); }
  { const im = W.imgs.sd1, k = 160 / 216, m0 = Math.round(im.width * 0.2), mw = Math.round(im.width * 0.6); // (r15: one column of the trough, just before its rounded end, stretched along each piece: every piece is the same all along, so the
    // pieces laid down the run join into one smooth continuous trough with no wedged joints)
    const c0 = Math.round(im.width * 0.78); W.def('trB', Math.round(mw * k * 0.4), 160, (c, w, h) => c.drawImage(im, c0, 0, 3, 216, 0, 0, w, h), 1, 5); W.def('trF', Math.round(mw * k * 0.4), Math.round(70 * k), (c, w, h) => c.drawImage(im, c0, 146, 3, 70, 0, 0, w, h), 1, 5); }
  // (the trough's pieces take only the painting's middle: its rounded ends showed as steps at every joint)
  W.art('sd5', 420, { page: 5 }); W.art('sd6', 520, { page: 5 });
  // the sled's near side, drawn over the riders: everything above its near rim cut away (the nose stays whole)
  { const im = W.imgs.sd0, k = 420 / 493, line = [[0, 300], [120, 305], [300, 318], [480, 330], [650, 336], [800, 330], [880, 312], [905, -1], [1022, -1]];
    W.def('sdF', Math.round(1022 * k), 420, (c, w, h) => { c.drawImage(im, 0, 0, w, h); c.globalCompositeOperation = 'destination-out'; c.filter = 'blur(1.5px)'; c.beginPath(); c.moveTo(0, -10); for (const [x, y] of line) c.lineTo(x * k, y < 0 ? -10 : y * k); c.lineTo(w, -10); c.closePath(); c.fill(); }, 1, 5); }
  // the bamboo clumps: their leafy tops (and some sides) are cut flat by the painting's edge, so the top and the sides fade away
  // (laid in rows in the grove they would otherwise show ruler-straight tops against the sky)
  ['bm0', 'bm1', 'bm2', 'bm3', 'bm4', 'bm5', 'bm6'].forEach((n) => feather(n, 560, 5, 0.13, 0, n, 0.3));
  ['fg3', 'fg4'].forEach((n) => W.art(n, 560, { page: 5, leaf: 0.3, as: n + '5' }));
  ['tr0', 'tr1', 'tr3', 'tr5', 'tr6', 'tr8'].forEach((n) => W.art(n, 300, { page: 5, as: n + 'r', leaf: 0.35 }));
  // (the hanging branches over the run: their cut edges feathered, top and sides, so no square block of leaves hangs in the sky)
  ['fg0', 'fg2'].forEach((n) => feather(n, 400, 5, 0.08, 0.06, n + 'r', 0.1));
  ['bt5', 'bt6'].forEach((n) => W.art(n, 64, { page: 5, as: n + 'r' }));
  ['lw1', 'lw2', 'lw3'].forEach((n) => W.art(n, 200, { page: 5 })); W.art('lx3', 360, { page: 5 }); ['bd6', 'bd7'].forEach((n) => W.art(n, 90, { page: 5, as: n + '5' }));
  W.def('glowA5', 128, 128, (c, w, h) => PT.glow(c, w, h, '#ffa850'), 1, 5);
  W.def('fly5', 32, 32, (c, w, h) => PT.softDot(c, w, h, '#e8ff9a', 1), 1, 5);
  await W.breathe();
  // ---- page 6: the grove's animals, the keeper, her things
  for (const n of ['pd0', 'pd1', 'pd2', 'pd3', 'pd5']) W.art(n, 420, { page: 6 });
  for (const n of ['cb0', 'cb1', 'cb2', 'cb3', 'cb4', 'cb5', 'cb6', 'cb7']) W.art(n, 300, { page: 6 });
  for (const n of ['kp0', 'kp1', 'kp2', 'kp3', 'kp4', 'kp6', 'kp7']) W.art(n, 360, { page: 6 });
  for (const n of ['ht0', 'ht1', 'ht3', 'ht5']) W.art(n, 420, { page: 6 });
  for (const n of ['bt1', 'bt2', 'bt3', 'bt7', 'ln5', 'ln2']) W.art(n, 140, { page: 6, as: n + '6' });
  W.art('lx6', 300, { page: 6 }); W.art('lw4', 300, { page: 6 }); W.art('lw6', 160, { page: 6 });
  feather('lw5', 160, 6, 0.3, 0.3, 'lw5f', 0.25);
  W.def('glowA6', 128, 128, (c, w, h) => PT.glow(c, w, h, '#ffa850'), 1, 6);
  await W.breathe();
  // ---- page 7: the hero pandas (the mother with her cub on her belly), the grove's floor things
  for (const n of ['pf0', 'pf1', 'pf2', 'pf3', 'pf4', 'pf5']) W.art(n, 460, { page: 7 });
  for (const n of ['gv0', 'gv1', 'gv2', 'gv3', 'gv4', 'gv5', 'gv6', 'gv7', 'gv8', 'gv9']) W.art(n, 280, { page: 7 });
  W.def('glowA7', 128, 128, (c, w, h) => PT.glow(c, w, h, '#ffa850'), 1, 7);
  await W.breathe();

  // ================================================================ the sky: afternoon over the hills, then the sunset (backMix in the keys)
  const bd = W.backdrop({ a: W.tex.back, b: W.tex.back2, aspect: man.back.back[0] / man.back.back[1], sun: [0.86, 0.78], zoom: 1.2, vo: -0.04, sky: [0.66, 0.98, 0.006, 0.01], haze: [0.32, 0.5, 0.08, 0] });
  // (r15, owner: when the Wall lights up, the lights run on along the Wall painted on the far ridges of the backdrop too, tower by tower
  // into the distance. Its crest (BDW, measured off art/china/back2.jpg) and its towers (BDT), as fractions of the backdrop painting; each
  // frame every lamp is put where that painting point is on screen, on a layer far behind everything, so it sits on the painted Wall)
  const BDW = [[0.01,0.4995],[0.021,0.4931],[0.033,0.4845],[0.044,0.4779],[0.056,0.4736],[0.067,0.4669],[0.079,0.4629],[0.09,0.4606],[0.102,0.4583],[0.113,0.4652],[0.125,0.477],[0.136,0.4802],[0.148,0.4799],[0.16,0.4819],[0.171,0.4914],[0.183,0.4995],[0.194,0.502],[0.206,0.5029],[0.24,0.5041],[0.252,0.4957],[0.263,0.4871],[0.275,0.4787],[0.286,0.4652],[0.298,0.4526],[0.309,0.4413],[0.321,0.4344],[0.332,0.4293],[0.344,0.4275],[0.355,0.4264],[0.367,0.4249],[0.39,0.435],[0.401,0.4376],[0.413,0.4465],[0.424,0.4505],[0.436,0.4511],[0.447,0.4531],[0.459,0.4646],[0.47,0.473],[0.482,0.481],[0.493,0.4879],[0.505,0.4917],[0.539,0.4983],[0.551,0.4969],[0.562,0.4946],[0.574,0.4888],[0.711,0.4448],[0.723,0.4557],[0.734,0.4851],[0.746,0.492],[0.78,0.5046],[0.792,0.5026],[0.803,0.49],[0.815,0.4799],[0.826,0.4761],[0.838,0.4736],[0.849,0.4652],[0.861,0.4511],[0.872,0.4373],[0.884,0.4272],[0.895,0.4261],[0.907,0.4341],[0.918,0.4405],[0.93,0.456],[0.941,0.4667],[0.953,0.4759],[0.964,0.4862],[0.976,0.4948],[0.987,0.5078]], BDT = [[0.006, 0.5], [0.222, 0.517], [0.38, 0.432], [0.519, 0.498], [0.765, 0.5], [0.99, 0.505]];
  const BDZ = -380, BDL = W.layer(BDZ, { cap: 260, dynamic: true, page: 3 }), bdl = [], bdv = new THREE.Vector3();
  // (r16: bigger, warmer, each with a soft halo; the light runs out from the lit tower at a pace the eye can follow, each painted tower a
  // bloom as it catches)
  for (const [u, v, t] of BDW.map((p) => [p[0], p[1], false]).concat(BDT.map((p) => [p[0], p[1], true]))) bdl.push({ u, v, t, px: t ? 48 : 22, k: 0, ph: u * 37, h: BDL.put('glowA3', 0, -99, 1, { ax: 0.5, ay: 0.5, mode: 1, alpha: 0 }), i: BDL.put('glowA3', 0, -99, 1, { ax: 0.5, ay: 0.5, mode: 1, alpha: 0 }), i2: BDL.put('glowY3', 0, -99, 1, { ax: 0.5, ay: 0.5, mode: 1, alpha: 0 }) });
  // (r19, owner: the lighting ~40% faster: the far painted Wall is the third wave, from 4.75 s after the cascade (was 8.2), running out
  // along the ridges at 5.8 s per backdrop width (was 10))
  const BDA0 = 4.75, BDAK = 5.8;
  let bdT = 0, bdU0 = null;
  W.ticks.push((S, dt) => { bdT += dt; let on = false; try { on = !!(H.towA || H.towLit); } catch (e) { return; } const cam = W.gfx.cam, bu = bd.u;
    if (!on) { if (bdU0 !== null) { bdU0 = null; for (const l of bdl) { l.k = 0; BDL.s.look(l.h, 0); BDL.s.look(l.i, 0); BDL.s.look(l.i2, 0); } } return; }
    // (r19: before the cascade (the old man's taper lights only tower B) the far painted Wall stays dark, so it lights once, as the third
    // wave; it was all lit from the taper on, went out at the cascade and came back. Jumped past the lighting (litAll): all lit)
    const t = H.towA ? H.towAT || 0 : H.lit && H.lit.t >= 99 ? 99 : -1, ppm = innerHeight / (2 * Math.tan(cam.fov * PI / 360) * (cam.position.z - BDZ));
    if (bdU0 === null) bdU0 = bu.uPan.value + 0.5 * bu.uFw.value;
    for (const l of bdl) { const sx = (l.u - bu.uPan.value) / bu.uFw.value, sy = (l.v - 0.5 - bu.uVo.value) / bu.uVs.value + 0.5;
      if (sx < -0.05 || sx > 1.05 || sy < 0 || sy > 1) { BDL.s.look(l.h, 0); BDL.s.look(l.i, 0); BDL.s.look(l.i2, 0); continue; }
      const at = BDA0 + abs(l.u - bdU0) * BDAK + (l.t ? 0 : 0.15), dt0 = t - at; l.k = clamp(dt0 / 0.4, 0, 1);
      bdv.set(sx * 2 - 1, sy * 2 - 1, 0.5).unproject(cam); const kk = (BDZ - cam.position.z) / (bdv.z - cam.position.z), x = cam.position.x + (bdv.x - cam.position.x) * kk, y = cam.position.y + (bdv.y - cam.position.y) * kk;
      const bl = l.t && dt0 > 0 ? 1.8 * Math.exp(-dt0 * 2.0) : 0, fl = (0.84 + 0.16 * sin(bdT * 3.1 + l.ph)) * l.k, sz = l.px / ppm * (1 + bl);
      BDL.s.move(l.h, x, y); BDL.s.move(l.i, x, y); BDL.s.move(l.i2, x, y); BDL.s.size(l.h, sz * 2.6, sz * 2.6); BDL.s.size(l.i, sz, sz); BDL.s.size(l.i2, sz * 0.32, sz * 0.32);
      BDL.s.look(l.h, (0.3 + 0.25 * Math.min(1, bl)) * fl); BDL.s.look(l.i, Math.min(1, 0.95 * fl * (1 + 0.4 * bl))); BDL.s.look(l.i2, fl); } });
  const lay = (L, names, x0, x1, base, h, o = {}) => { const r = PT.rng(o.seed || 5); let x = x0; const out = [];
    while (x < x1) { const nm = names[(r() * names.length) | 0], hv = 0.9 + r() * 0.2, hh = o.fixH ? h : h * hv, w = hh * asp(nm), cx = x + w * 0.5;
      let rot = 0, sk = 0; if (o.lean) { const e = w * 0.35, sl = (base(cx + e) - base(cx - e)) / (2 * e); rot = Math.atan(sl) * 0.92; sk = Math.abs(sl) * w * 0.22; }
      const fl = o.noFlip ? false : r() < 0.5, by = base(cx) - hh * (o.sink || 0) - sk;
      out.push(L.put(nm, cx, by, hh, { ay: 0, flip: fl, root: o.root || 0, rot, bright: (o.bright || 1) * (0.94 + r() * 0.1), drift: o.drift || 0, fog: o.fog || 0 }));
      if (o.rec) o.rec.push({ cx, y: by, h: hh, w, rot, nm, fl });
      x += w * (o.step || 0.62) * (0.92 + r() * 0.12); }
    return out; };
  // a painting's top edge, column by column (1 = the painting's top): the merlons of the battlement, the crest of a far ridge
  const topProf = (n, N) => { const im = W.imgs[n], c = document.createElement('canvas'); c.width = N; c.height = 96; const cx2 = c.getContext('2d', { willReadFrequently: true }); cx2.drawImage(im, 0, 0, N, 96);
    const d = cx2.getImageData(0, 0, N, 96).data, t = new Float32Array(N); for (let i = 0; i < N; i++) { let j = 0; while (j < 96 && d[(j * N + i) * 4 + 3] < 128) j++; t[i] = 1 - j / 96; } return t; };
  const PROF = { fb0: topProf('fb0', 260), fb1: topProf('fb1', 260), fa0: topProf('fa0', 400), fa1: topProf('fa1', 400), fa2: topProf('fa2', 260), fb2: topProf('fb2', 260) };
  // lamps along the crest of laid far strips (a chain every `step` metres) and at their towers' painted lanterns; their glows go on a layer
  // made right after the strips (the far lamps never draw over anything nearer)
  const chainLamps = (L, recs, x0, x1, step, sz, tsz) => { const out = [];
    // (a lamp only where its piece is the one drawn on top: overlapped pieces of a far layer sit at other heights)
    const top = (b, x) => { for (let k = recs.length - 1; k >= 0; k--) { const c = recs[k]; if (abs(x - c.cx) < c.w * 0.44) return c === b; } return true; };
    for (const b of recs) { if (b.cx + b.w / 2 < x0 || b.cx - b.w / 2 > x1) continue; const bn = b.nm.replace(/g$/, ''), pr = PROF[bn];
      for (let u = 0.05; u < 0.95; u += step / b.w) { const x = b.cx + (u - 0.5) * b.w; if (x < x0 || x > x1 || !top(b, x)) continue; const pu = b.fl ? 1 - u : u, v = pr[(pu * (pr.length - 1)) | 0]; if (v < 0.2) continue;
        const y = b.y + (v - 0.025) * b.h; out.push({ L, x, y, s: sz * (0.8 + 0.4 * frac(x * 7.31)), i: L.put('glowA3', x, y, sz, { ax: 0.5, ay: 0.5, mode: 1, alpha: 0 }), i2: L.put('glowY3', x, y, sz * 0.26, { ax: 0.5, ay: 0.5, mode: 1, alpha: 0 }), k: 0, at: -1 }); }
      for (const [u, v] of (man.meta[bn] && man.meta[bn].lamps) || []) { if (v > 0.45) continue; const uu = b.fl ? 1 - u : u, x = b.cx + (uu - 0.5) * b.w, y = b.y + (1 - v) * b.h; if (x < x0 || x > x1 || !top(b, x)) continue;
        out.push({ L, x, y, s: tsz, tw: true, i: L.put('glowA3', x, y, tsz, { ax: 0.5, ay: 0.5, mode: 1, alpha: 0 }), i2: L.put('glowY3', x, y, tsz * 0.3, { ax: 0.5, ay: 0.5, mode: 1, alpha: 0 }), k: 0, at: -1 }); } }
    return out; };
  // ---- the far ridges, the Wall on their crests, laid so they keep to the horizon as we climb (they sink a little)
  // (each far layer is laid at height 0 and lifted as a whole every frame with the camera's ground, like a horizon: laid piece by piece
  // at the camera's height over each piece's middle, neighbouring pieces stood at different heights and their ends showed as blocks)
  const HZ = [], hzMy = (m) => Float32Array.from(m.geo.attributes.position.array);
  const hz = (L, ids, recs, k, c, lamps = [], mists = []) => { const o = { L, ids, recs, k, c, lamps, mists: mists.map((m) => [m, hzMy(m)]), o: -1e9 }; HZ.push(o); return o; };
  const hzLift = (gy) => { for (const h of HZ) { const o = h.k * gy + h.c; if (abs(o - h.o) < 0.004) continue; h.o = o;
    h.recs.forEach((b, i) => h.L.s.move(h.ids[i], b.cx, b.y + o)); for (const l of h.lamps) { l.L.s.move(l.i, l.x, l.y + o); l.L.s.move(l.i2, l.x, l.y + o); }
    for (const [m, my] of h.mists) { const pa = m.geo.attributes.position; for (let i = 1; i < pa.array.length; i += 3) pa.array[i] = my[i] + o; pa.needsUpdate = true; } } };
  const FAR = [], FARM = [], FARP = [], FA0P = [], FA1P = [], FA2P = [];
  { const [a0, b0] = W.span(-200); const L = FAR[FAR.length] = W.layer(-200, { fog: 0.3, cap: 30, page: 4, dynamic: true }); const ids = lay(L, ['fa0'], a0, b0, () => 0, 26, { seed: 3, step: 0.72, rec: FA0P });
    // (the great far ridge carries the Wall along its crest: the cascade's lights run along it, tower by tower)
    const FARL0 = W.layer(-199, { cap: 200, dynamic: true, page: 3, fog: 0.04 });
    var farLamps0 = chainLamps(FARL0, FA0P, 40, 400, 6.5, 6.5, 15);
    FARM.push(W.mist(-180, -14, 4, { alpha: 0.3, scale: 0.008, speed: 0.004, glow: 0.4, tint: [1.0, 0.94, 0.9] }));
    hz(L, ids, FA0P, 0.75, -16, farLamps0, [FARM[FARM.length - 1]]); }
  { const [a0, b0] = W.span(-110); const L = FAR[FAR.length] = W.layer(-110, { fog: 0.2, cap: 30, page: 4, dynamic: true }); const ids = lay(L, ['fb0', 'fb1'], a0, b0, () => 0, 16, { seed: 7, step: 0.8, rec: FARP });
    // the far Wall's lamps: a chain along its crest and its towers' lanterns, lit tower by tower outward from the small tower in the cascade
    const FARL = W.layer(-109, { cap: 260, dynamic: true, page: 3, fog: 0.04 });
    var farLampsB = chainLamps(FARL, FARP, 120, 340, 4.2, 4.2, 10);
    hz(L, ids, FARP, 0.82, -8.5, farLampsB); }
  W.dbgFar = { farLamps0, FA0P, get all() { return farLamps; } };   // (test hook)
  { const [a0] = W.span(-80); const L = FAR[FAR.length] = W.layer(-80, { fog: 0.16, cap: 30, page: 4, dynamic: true }); const ids = lay(L, ['fa1'], a0, TOB0 + 20, () => 0, 13, { seed: 9, step: 0.7, rec: FA1P });
    // (r15, owner: the lights run on along the Wall on the back ridges too, tower by tower into the distance)
    const FARL1 = W.layer(-79, { cap: 220, dynamic: true, page: 3, fog: 0.04 });
    var farLamps1 = chainLamps(FARL1, FA1P, 60, 360, 3.4, 5.2, 13);
    FARM.push(W.mist(-70, -12, -2, { alpha: 0.28, scale: 0.015, speed: 0.006, glow: 0.35, tint: [1.0, 0.95, 0.92] }));
    hz(L, ids, FA1P, 0.86, -13, farLamps1, [FARM[FARM.length - 1]]); }
  // ---- the run's own far Wall: going down the run the far strips above leave (one sky), and this ridge with the Wall and its lanterns
  // rides the horizon instead (its height follows the run, so it never stacks over the sky); a chain of lamps along its crest
  // (laid at height 0 and lifted every frame with the camera's place on the run, like the sky's own horizon: a piece is ~90 m long
  // and the run drops 40 m under it, so a height fixed per piece would stand it in the sky)
  const RFZ = -46, RFL = W.layer(RFZ, { fog: 0.14, cap: 40, page: 10, dynamic: true }), RFP = [], rfIds = lay(RFL, ['fb0g', 'fb1g'], 150, 470, () => 0, 11, { seed: 17, step: 0.78, rec: RFP });
  // (the ridge's forested flank under the far Wall, from its foot down into the valley mist, lifted with it, so it stands on a hillside)
  const RFC = W.layer(RFZ + 0.15, { fog: 0.16, cap: 16, page: 10, dynamic: true }), RKH = 14, RKW = RKH * asp('rk0'), RFCP = [], rfcIds = [];
  for (let x = 140; x < 480; x += RKW - 0.02) { RFCP.push({ cx: x + RKW / 2, y: 4.3 - RKH }); rfcIds.push(RFC.put('rk0', x + RKW / 2, 4.3 - RKH, RKH, { w: RKW, ay: 0, root: 0, bright: 0.86 })); }
  const rfOff = (gy) => gy - 4.8;
  const RFLL = W.layer(RFZ + 0.5, { cap: 340, dynamic: true, page: 3, fog: 0.04 });
  const rfLamps = chainLamps(RFLL, RFP, 185, 445, 3.0, 2.4, 6);
  const RFM = W.mist(RFZ + 3, -12, -2, { range: [150, 470], alpha: 0.14, scale: 0.015, speed: 0.006, glow: 0.35, tint: [1.0, 0.92, 0.92] });
  const rfMY = Float32Array.from(RFM.geo.attributes.position.array);
  const rfLift = (cx) => { const o = rfOff(cx); if (abs(o - (ST.rfO === undefined ? -1e9 : ST.rfO)) < 0.004) return; ST.rfO = o;
    RFP.forEach((b, k) => { RFL.s.move(rfIds[k], b.cx, b.y + o); }); RFCP.forEach((b, k) => { RFC.s.move(rfcIds[k], b.cx, b.y + o); });
    for (const l of rfLamps) { RFLL.s.move(l.i, l.x, l.y + o); RFLL.s.move(l.i2, l.x, l.y + o); }
    const pa = RFM.geo.attributes.position; for (let i = 1; i < pa.array.length; i += 3) pa.array[i] = rfMY[i] + o; pa.needsUpdate = true; };
  { const [a0] = W.span(-40); const L = FAR[FAR.length] = W.layer(-40, { fog: 0.1, cap: 40, page: 4, dynamic: true }); const ids = lay(L, ['fa2', 'fb2'], a0, TOB0 + 4, () => 0, 8, { seed: 11, step: 0.66, rec: FA2P });
    const FARL2 = W.layer(-39.5, { cap: 220, dynamic: true, page: 3, fog: 0.03 });
    var farLamps2 = chainLamps(FARL2, FA2P, 100, TOB0 + 4, 2.4, 3.4, 8);
    hz(L, ids, FA2P, 0.9, -9.5, farLamps2); }
  const farLamps = farLamps0.concat(farLampsB, farLamps1, farLamps2);
  // ---- sky lanterns: they rise from the towers as the lanterns come on, and over the far Wall all down the run
  const SKL = W.layer(-30, { cap: 40, dynamic: true, fog: 0.05 });
  const skyL = Array.from({ length: 16 }, (_, k) => ({ k, on: false, t: 0, x: 0, y: 0, vy: 0, ph: k * 1.7, n: ['vz7', 'vz8', 'vz9'][k % 3], g: SKL.put('glowA', 0, -99, 3.4, { ax: 0.5, ay: 0.5, mode: 1, alpha: 0 }), i: SKL.put(['vz7', 'vz8', 'vz9'][k % 3], 0, -99, 1.35, { ax: 0.5, ay: 0.5, alpha: 0, bright: 1.25 }) }));
  W.toFront();

  // ================================================================ the hillside under the lift and the forest below the Wall
  const terr = (z, fn, o = {}) => W.ridge({ z, fn, ...(o.x0 !== undefined ? { x0: o.x0, x1: o.x1 } : null), top: v3(o.top || '#7a5a3a'), bot: v3(o.bot || '#3a2a22'), gradH: 6, fog: o.fog || 0, gtex: W.tex.ground, gtexS: o.gtexS || 0.14, gdark: 0.5, grain: 0.06, ns: 0.05, slopeK: 0.6, edge: 0.3, mist: o.mist || 0.12, mistH: 10, crestAO: 0.25 });
  // a far flank of forest beside the lift line
  // (beside the lift a hill of forest; past the top the land falls away behind the Wall into the valley, so the far ridges and their Wall show over the battlement)
  // (r16: beside the lift the land falls away into a misty valley with its river and village far below; the far flank is its floor)
  { const L = W.layer(-45, { cap: 2, page: 8, fog: 0.06 }); L.put('vb0', 60, -14, 46, { ay: 0, root: 0 }); }
  const flank = (x) => lerp(-8 + 2.2 * sin(x * 0.05 + 1) + 3 * sstep(20, 4, x), WALLY - 17 + 2 * sin(x * 0.07), sstep(112, 126, x)) - (x > 236 ? (WALLY - TRK(Math.min(x, 392))) * 0.9 : 0);
  terr(-16, flank, { fog: 0.1, mist: 0.25, gtexS: 1.5 });
  { const L = W.layer(-15.6, { fog: 0.1, cap: 300 }); W.scatter(L, TREES, -60, LEN + 40, [1.2, 3.0], [3.2, 5.4], flank, { sink: 0.06, vary: 0.25, shadow: 0, o: { leaf: 0.3 } }); }
  W.mist(-12, -2, 6, { alpha: 0.22, scale: 0.03, speed: 0.008, glow: 0.35, tint: [1.0, 0.96, 0.92], fn: flank });
  // (the Wall on the ridge ahead of the climb, its towers readable; it gives way to the real Wall as the chair arrives)
  const WRL = W.layer(-24, { cap: 2, dynamic: true, page: 8, fog: 0.06 }), wrI = WRL.put('wr0', 150, 4, 34, { ay: 0, root: 0 });
  W.ticks.push((S) => WRL.s.look(wrI, 1 - sstep(108, 118, S.camX)));
  // (r15: the valley's floor runs back behind the village to a line of trees, so every house, gate and stall stands on ground with
  // ground behind its foot, not on the edge of the world with the far mist right under it)
  W.groundRidge({ floorX: 1, z: -8, fn: (x) => 0.8 + 0.25 * sin(x * 0.13), x0: -40, x1: 24, step: 0.25, top: v3('#7a6044'), bot: v3('#3a2c22'), gradH: 2.4, gtex: W.tex.ground, ptex: W.tex.ground, gtexS: 0.4, gdark: 0.55, grain: 0.05, ns: 0.1, path: 0, crestAO: 0.3, edge: 0.05, slopeK: 0, mist: 0.18, mistH: 3 });
  { const L = W.layer(-7.9, { cap: 140 }); W.scatter(L, ['tr0', 'tr2', 'tr3', 'tr4', 'tr5', 'tr7', 'pl0', 'pl1', 'pl2'], -40, 24, [1.2, 2.6], [2.2, 4.0], (x) => 0.8 + 0.25 * sin(x * 0.13) - 0.05, { sink: 0.04, vary: 0.2, shadow: 0.25, o: { leaf: 0.3, bright: 0.86, fog: 0.08 } }); }
  // the canopy seen from above, under the chair: the crowns of the forest on the slope
  { const L = W.layer(-6.2, { cap: 60, page: 4 }); lay(L, ['cn0', 'cn1', 'cn2'], 26, 112, (x) => TERR(x) - 3.4 - 7 * sstep(92, 112, x), 4.2, { seed: 21, step: 0.55, lean: true }); lay(L, ['cn0', 'cn1', 'cn2'], 238, 392, (x) => TRK(x) - 4.2, 4.6, { seed: 23, step: 0.55, lean: true }); }
  // ---- at the top of the run: a Wall section climbs away along the ridge behind the track, from a big lit watchtower at the start to a
  // small one above the dip, so the sled sets off under the tower and races down under the Wall (its lanterns lit once the cascade is done)
  const RW = (x) => (x < 284 ? lerp(W0 - 3.0, TRK(x) + 6.5, sstep(TOB0 + 6, 282, x)) : lerp(TRK(284) + 6.5, TT(x) - 10, sstep(284, 298, x))) + 0.25 * sin(x * 0.21);
  const RWX0 = TOB0 + 10, RWX1 = 276;
  // (stone in the dusk shade like the trees around it: at full brightness it glowed pale behind the riders at the crest)
  { const L = W.layer(-3.95, { cap: 30, page: 4 }); lay(L, ['wl1g'], RWX0 - 2, RWX1 + 1, (x) => RW(x) - 0.5, 4.4, { seed: 41, step: 0.86, lean: true, noFlip: true, fixH: true, bright: 0.66, fog: 0.12, sink: 0.12 }); }
  const RWL = W.layer(-3.9, { cap: 40, page: 3, dynamic: true }), rwLamps = [];
  for (let x = RWX0 + 1; x < RWX1 - 2; x += 3.4) { const top = RW(x) - 0.5 + 4.4 * 0.93; rwLamps.push({ x, y: top - 0.28, u: RWL.put('ln2', x, top + 0.02, 0.5, { ax: 0.5, ay: 1 }), l: RWL.put('ln5', x, top + 0.02, 0.5, { ax: 0.5, ay: 1, alpha: 0 }) }); }
  W.ridge({ z: -3.7, fn: RW, x0: TOB0 - 6, x1: 304, top: v3('#7a5a3a'), bot: v3('#3a2a22'), gradH: 4, gtex: W.tex.ground, gtexS: 0.9, gdark: 0.5, grain: 0.06, ns: 0.05, slopeK: 0.6, edge: 0.3, mist: 0.1, mistH: 8, crestAO: 0.3 });
  // (the slope falling from the Wall to the first drop: maples, shrubs and rocks down its face, so no bare carpet fills the frame)
  { const L = W.layer(-3.62, { cap: 200 }), r2 = PT.rng(67); for (let k = 0; k < 80; k++) { const x = 236 + r2() * 32, d = 0.6 + r2() * 12, y = RW(x) - d, isT = r2() < 0.55, n = isT ? TREES[(r2() * TREES.length) | 0] : ['pl0', 'pl1', 'pl2', 'pl3', 'pl10', 'pl11'][(r2() * 6) | 0], h = isT ? 2.4 + r2() * 2.2 : 0.7 + r2() * 0.8;
    L.put(n, x, y - h * 0.06, h, { flip: r2() < 0.5, leaf: isT ? 0.3 : 0, bright: 0.72 + r2() * 0.15, contact: 0.5, gy: y + 0.02 }); } }
  W.mist(-3.58, -8, 1.5, { range: [232, 270], alpha: 0.22, scale: 0.05, speed: 0.008, glow: 0.3, tint: [1, 0.92, 0.9], fn: RW });
  const TWR = W.layer(-3.5, { cap: 6, page: 3, dynamic: true });
  const towC = { x: TOB0 + 7.5, h: 12.5 }, towD = { x: RWX1 + 1.5, h: 7.2 }; towC.y = RW(towC.x) - 0.25; towD.y = RW(towD.x) - 0.25;
  for (const [t, a, b] of [[towC, 'tw0', 'twl0'], [towD, 'tw1', 'twl1']]) { t.i = TWR.put(a, t.x, t.y, t.h, { ax: man.meta[a].foot, root: 0.02, contact: 0.7, gy: RW(t.x) + 0.05 }); t.l = TWR.put(b, t.x, t.y, t.h, { ax: man.meta[b].foot, root: 0.02, alpha: 0 }); }
  { const L = W.layer(-3.6, { cap: 40 }); W.scatter(L, TREES, TOB0 + 12, 296, [1.6, 3.2], [2.6, 4.4], (x) => RW(x) - 0.15, { sink: 0.05, vary: 0.25, shadow: 0.15, avoid: [[towD.x - 3, towD.x + 3]], o: { leaf: 0.3 } }); }
  // (behind the Wall's walkway the land falls away; past its end it rises again to the run's ridge, with no step)
  const behind = (x) => (x < 119.5 ? TERR(x) : x < 228 ? lerp(TERR(x), WALLY - 12, sstep(119.5, 128, x)) : x < 242 ? lerp(WALLY - 12, TT(x) - 7, sstep(228, 242, x)) : lerp(TT(x) - 7, groveG(x) - 0.45, sstep(372, 388, x)));
  terr(-3.2, behind, { x0: -40, x1: LEN + 40, gtexS: 1.8 });
  // (r15: the hillside under the lift is one painting, upright, its crest the line TERR was measured from)
  { const L = W.layer(-3.17, { cap: 2, page: 8 }); L.put('mt0f', HLX + HLW / 2, HLY, HLH, { w: HLW, ay: 0, root: 0, bright: 0.96 }); }
  { const L = W.layer(-2.9, { cap: 320 });
    const hill = (x) => (x < 120 ? TERR(x) : x < 236 ? WALLY - 12 : TT(x) - 2.2);
    W.scatter(L, ['pl8', 'pl9'], -40, -10, [4, 9], [0.5, 1.3], hill, { sink: 0.25, vary: 0.2, shadow: 0.22, avoid: [[0, 26], ...TOWX.map((x) => [x - 2.5, x + 2.5])] });
    // (r15: the lift hill's trees at the painted slope's own depth, so their feet never slide on it)
    const LH = W.layer(-3.15, { cap: 240 });
    W.scatter(LH, TREES, -40, 94, [1.6, 3.6], [3.0, 5.2], hill, { sink: 0.05, vary: 0.25, shadow: 0.2, avoid: [[-2, 27], ...TOWX.map((x) => [x - 2.2, x + 2.2])], o: { leaf: 0.3 } });
    // (under the top of the line the cable runs low over the slope: small trees there, their crowns under the chairs)
    W.scatter(LH, TREES, 94, 118, [1.8, 3.2], [1.4, 2.2], hill, { sink: 0.05, vary: 0.2, shadow: 0.2, o: { leaf: 0.3 } });
    // (r16: the forest down the painted face under the cable, rows of crowns one behind the other, each tree's foot on the face)
    { const LF = W.layer(-3.12, { cap: 420 }), r3 = PT.rng(171); W.dbgLF = []; for (let row = 0; row < 2; row++) for (let x = 23 + row * 1.6; x < 119; x += 3.0 + r3() * 3.4) {
      if (TOWX.some((t) => abs(t - x) < 1.6)) continue; const d = 0.6 + row * 3.4 + r3() * 2.6, h = 3.4 + r3() * 2.2, n = TREES[(r3() * TREES.length) | 0], y = TERR(x) - d;
      const fl = r3() < 0.5, br = 0.8 + row * 0.04 + r3() * 0.1; W.dbgLF.push([x, y, h, n, row]);
      // (r22, owner: the pine below the middle tower sat behind the haze and the shoulder's soft edge, washed out: it stands on the shoulder's face, in front)
      if (n === 'tr7' && abs(x - 76.0) < 0.1) { FRONTP.push([n, x, y, h, fl, br]); continue; }
      LF.put(n, x, y - h * 0.04, h, { flip: fl, leaf: 0.3, bright: br, contact: 0.5, gy: y + 0.02 }); } }
    W.mist(-3.0, -6, 1.5, { range: [22, 120], alpha: 0.14, scale: 0.05, speed: 0.01, glow: 0.3, tint: [1, 0.95, 0.9], fn: TERR });
    W.scatter(L, TREES, 238, 392, [1.8, 3.6], [3.4, 5.6], hill, { sink: 0.05, vary: 0.2, shadow: 0.2, avoid: [[CRESTX - 8, CRESTX + 11]], o: { leaf: 0.3 } }); }
  W.mist(-2.6, 0, 3, { range: [236, 395], alpha: 0.18, scale: 0.05, speed: 0.01, glow: 0.3, tint: [1, 0.95, 0.9], fn: TT });

  // ================================================================ the valley: a village lane at the foot of the hills, the lift's station
  W.groundRidge({ floorX: 1, z: -1.6, fn: () => 0, x0: -40, x1: 24.5, step: 0.25, top: v3('#7a5c40'), bot: v3('#3a2c22'), gradH: 2.4, gtex: W.tex.ground, ptex: W.tex.ground, gtexS: 0.4, gdark: 0.55, grain: 0.05, ns: 0.1, path: 0, crestAO: 0.15, edge: 0.05, slopeK: 0 });
  { const L = W.layer(-3.0, { cap: 30 });
    L.put('vl0', -3.5, -0.1, 5.2, { contact: 0.9, root: 0.03, gy: 0.02 });
    L.put('vl3', 4.2, -0.06, 1.25, { contact: 0.8, root: 0.04 });
    L.put('tr2', 7.6, -0.1, 5.4, { leaf: 0.35, contact: 0.7, gy: 0.02 });
    L.put('tr4', 24.6, -0.1, 4.8, { leaf: 0.35, contact: 0.7, gy: 0.02, flip: true });
    L.put('glowA', -2.1, 2.1, 1.0, { ax: 0.5, ay: 0.5, mode: 1, alpha: 0.18, phase: 1 }); }
  { const L = W.layer(-1.9, { cap: 10 });
    L.put('vl2', 2.2, -0.08, 4.6, { contact: 0.9, root: 0.03, gy: 0.02 });
    L.put('vl1', 10.2, -0.06, 2.9, { contact: 0.9, root: 0.03, gy: 0.02 }); }
  // (the down line's last stretch runs behind the station into the far side of its wheel: its layer comes first)
  const CBV = W.layer(-0.14, { cap: 20, page: 2, fog: 0.03 });
  { const L = W.layer(-0.11, { cap: 4, page: 2 }); L.put('lfs0', STX, -0.08, STH, { contact: 0.8, root: 0.03, gy: 0.02 }); }
  // (r15: autumn shrubs along the hill's foot: the valley floor runs in under them, and the painted slope rises behind them)
  { const L = W.layer(-1.62, { cap: 40 }), r2 = PT.rng(77); for (let x = 21.2; x < 40; x += 0.9 + r2() * 0.8) { const n = ['pl0', 'pl1', 'pl2', 'pl3', 'fg1', 'fg5'][(r2() * 6) | 0], h = 1.0 + r2() * 0.9 + 0.08 * (x - 21); L.put(n, x, -0.06 - r2() * 0.05, h, { root: 0.05, leaf: -0.25, flip: r2() < 0.5, contact: 0.6, gy: 0.02, bright: 0.9 }); } }
  // (and a thicket at the floor's end, close by, so the valley floor and the painted slope meet behind leaves, never at a cut)
  { const L = W.layer(-0.45, { cap: 12 }); for (const [n, x, h, f] of [['fg5', 23.0, 1.7, false], ['pl1', 24.0, 1.9, true], ['fg1', 25.0, 1.8, false], ['pl3', 26.1, 1.9, false], ['fg5', 27.2, 1.6, true]]) L.put(n, x, -1.0, h, { root: 0, leaf: -0.25, flip: f, bright: 0.86 }); }
  const CHS = new Pool(W, -1.85, 18, 'steam', 0);   // the chestnut stove's smoke
  // the village's life: the chestnut seller behind her stall, the lift's old operator, hens in the lane, a rooster on the wall, a cat on the step,
  // washing on a line, a bicycle against the wall
  const kC = 1.72 / man.meta.pc3.oh;
  { const L = W.layer(-3.4, { cap: 6 }); L.put('lv6', -8.2, -0.05, 2.2, { contact: 0.5, root: 0.02, gy: 0.02, leaf: -0.15 }); }
  const VL = W.layer(-2.05, { cap: 20, dynamic: true });
  const vendor = new Fig(W, VL, ['pc0', 'pc1'], kC, 10.9, -0.02, { dz: 0, flip: true });
  const kE = 1.68 / man.meta.pe1.oh;
  new Fig(W, VL, ['pe9'], kE, 9.2, -0.02, { dz: 0.12 });
  const pinw = new Fig(W, W.layer(-1.05, { cap: 4, dynamic: true }), ['pe10'], kE, 3.0, 0, { breath: 0.012 });
  const oper = new Fig(W, W.layer(-1.15, { cap: 4, dynamic: true }), ['pc3'], kC, 17.9, 0, { flip: true });
  { const L = W.layer(-1.35, { cap: 6 }); L.put('lv5', 6.3, -0.02, 1.0, { contact: 0.8, root: 0.02, gy: 0.02 }); L.put('lv1', -1.6, 0.0, 0.42, { ay: 0.02, root: 0.02, contact: 0.7, gy: 0.02, flip: true }); }
  // (the rooster on the yard wall, at the wall's own depth so it stays on its top)
  { const L = W.layer(-2.98, { cap: 2 }); L.put('lv4', 4.2, 1.12, 0.52, { ay: 0.02, root: 0, flip: true }); }
  // the village's new life: a rack of persimmons drying, chestnut baskets, two children kicking a shuttlecock, a dog asleep in the sun
  { const L = W.layer(-2.2, { cap: 4 }); L.put('vz0', -0.9, -0.08, 2.4, { contact: 0.6, root: 0.03, gy: 0.02 }); }
  { const L = W.layer(-1.7, { cap: 4 }); L.put('vz1', 9.4, -0.04, 0.55, { contact: 0.7, root: 0.03, gy: 0.02 }); }
  const KDL = W.layer(-1.25, { cap: 10, dynamic: true }), kV = 1.12 / man.meta.vz2.oh;
  const kidB = new Fig(W, KDL, ['vz2'], kV, 13.6, 0, { breath: 0.01 }), kidG = new Fig(W, KDL, ['vz4'], 1.08 / man.meta.vz4.oh, 15.5, 0, { breath: 0.01, flip: true });
  const shut = KDL.put('vz3', 0, -99, 0.17, { ax: 0.5, ay: 0.5 });
  const dogS = new Fig(W, W.layer(0.62, { cap: 4, dynamic: true }), ['vz6'], 0.42 / man.meta.vz6.oh, 0.9, -0.3, { breath: 0.03, sway: 0, shA: 0.3 });
  { const L = W.layer(0.7, { cap: 2 }); L.put('vz1', 7.2, -0.36, 0.5, { root: 0.04, flip: true }); }
  const HL = W.layer(-0.95, { cap: 8, dynamic: true });
  const hens = [[6.4, false], [8.1, true]].map(([x, f]) => new Fig(W, HL, ['lv2', 'lv3'], 0.42 / man.meta.lv3.oh, x, 0, { flip: f, breath: 0.01, shW: 0.8 }));
  // the valley tower the cable comes down over, behind the station
  // (the down line's cable is made before the towers: it runs behind them; the up line in front)
  const CBB = W.layer(-0.62, { cap: 220, page: 2, fog: 0.03 });
  // chairs coming down on the far line (painted riders, seen from the front: they wave), the magpie riding an empty one
  // (made before the towers, like their cable: they pass behind the towers)
  const DN = W.layer(-0.64, { cap: 12, dynamic: true, page: 2, bright: 0.84, fog: 0.05 });
  // (painted from the same chair as ours, turned three-quarters to us and facing down the line; the cable runs through the grip at (119, 42) of 1100)
  // (drawn a touch smaller than our own chair, as they hang further off)
  const DNH = 2.45, dn = [{ n: ['rs0'], off: 30 }, { n: ['rs2', 'rs1'], off: 0, fam: true }, { n: ['rs3'], off: -26 }, { n: ['rs0'], off: -52 }];
  for (const c of dn) { c.ids = c.n.map((n, k) => DN.put(n, 0, -99, DNH, { ax: 1 - 119 / man.sprites[n][0] * (man.sprites[n][1] / 1100), ay: 1 - 42 / 1100, alpha: k ? 0 : 1, flip: true })); c.cur = 0; c.u = 1; c.vis = 0; c.pole = DN.put('rope', 0, -99, 0.05, { w: 1, ax: 0, ay: 0.5, rot: PI / 2 }); }
  // (r21: the shoulder each tower stands on (see twKnoll), 15 m wide, level: its middle (the saddle's low point) TKH above the tower's foot,
  // up at the footing's top behind it; the ground beside the footing stands higher still, so no haze shows under or beside its edges)
  const TKH = 1.45, TLH = 0.55, TKW = 15, TLW = 7;
  { const L = W.layer(-0.62, { cap: 6, page: 2 }); TOWG.slice(1).forEach((t) => L.put('twKnoll', t.x, t.foot + TKH, TKW * 1643 / 750, { w: TKW, ax: (1775 - 1400) / 750, ay: 1 - 140 / 1643, root: 0, bright: 0.9 })); }
  const TW = W.layer(-0.6, { cap: 8, page: 2 });
  // sparrows pecking in the lane
  const SPL = W.layer(-0.9, { cap: 4, dynamic: true });
  const spar = [[11.6, 'bd8'], [12.3, 'bd9']].map(([x, n], k) => ({ x, i: SPL.put(n, x, 0.0, 0.2, { ax: 0.5, ay: 0.04, flip: k === 1 }), st: 0, t: rnd(0, 2), vy: 0, y: 0 }));

  // ================================================================ the lift: towers, the cable, the chairs
  TOWG.slice(1).forEach((t) => TW.put('lf0', t.x, t.foot, t.h, { contact: 1.0, gy: TERR(t.x) + 0.02, root: 0.03, bright: 0.96 }));
  // (r20: the lip of the spur in front of each tower, over the footing's foot: the footing is set into the ground, never on it like a box)
  { const L = W.layer(-0.58, { cap: 4, page: 2 }); TOWG.slice(1).forEach((t) => L.put('twLip', t.x, t.foot + TLH, TLW * 300 / 350, { w: TLW, ax: 0.5, ay: 1 - 80 / 300, root: 0, bright: 0.9 })); }
  // (r22: the pine on the middle tower's shoulder, a touch smaller for its nearer depth so it keeps its size on screen, and 1.3 m up its
  // face so it stays where it stood in the frame instead of sliding down out of it)
  { const L = W.layer(-0.55, { cap: 4 }); for (const [n, x, y0, h, fl, br] of FRONTP) { const y = y0 + 1.3; L.put(n, x, y - h * 0.04 * 0.88, h * 0.88, { flip: fl, leaf: 0.3, bright: br, contact: 0.5, gy: y + 0.02 }); } }
  const CB = W.layer(-0.05, { cap: 220, page: 2 });
  const rope = (L, fn, x0, x1, th, dy, br, zf) => { for (let x = x0; x < x1; x += 1) { const y0 = fn(x) + dy, y1 = fn(x + 1) + dy; L.put('rope', x, y0, th, { w: Math.hypot(1, y1 - y0) + 0.004, ax: 0, ay: 0.5, rot: Math.atan2(y1 - y0, 1), root: 0, bright: br, dz: zf ? zf(x + 0.5) - L.z : 0 }); } };
  // (both cables come round the station's bull wheel: the near one leaves its near groove, the far one its far side, behind the station)
  rope(CB, GY, BWX, GX1 + 6, 0.06, 0.02, 0.9);
  rope(CBV, GYB, BWX, 19.6, 0.055, 0, 0.8, zDn);
  rope(CBB, GYB, 19.6, GX1 + 6, 0.055, 0, 0.8, zDn);
  // the near cable wrapped round the wheel's near half, in its groove, to where it turns away behind the rim
  { const n = 14; for (let k = 0; k < n; k++) { const a0 = -PI / 2 - k / n * PI * 0.56, a1 = -PI / 2 - (k + 1) / n * PI * 0.56, p0 = [BWX + BWA * cos(a0), BWY + BWB * sin(a0) + 0.02], p1 = [BWX + BWA * cos(a1), BWY + BWB * sin(a1) + 0.02], d = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]); CB.put('rope', p0[0], p0[1], 0.06, { w: d + 0.004, ax: 0, ay: 0.5, rot: Math.atan2(p1[1] - p0[1], p1[0] - p0[0]), root: 0, bright: 0.9 }); } }
  // the top station's shed, on the Wall's inner side
  const SHED = W.layer(-1.6, { cap: 6, page: 2 }); { const L = SHED; L.put('lf3', GX1 + 4.2, WALLY - 0.15, 6.4, { contact: 0.8, root: 0.02, gy: WALLY + 0.02 }); }
  // (r15: the hawk far off over the valley, flying the way it faces: a few wingbeats (hk1 wings up, hk0 level, hk2 wings down), then a long glide)
  const HW = W.layer(-70, { cap: 2, dynamic: true, page: 2, fog: 0.16 }), hawk = HW.put('hk0', 0, -99, 1, { ax: 0.5, ay: 0.5 }), HKK = 2.2 / man.meta.hk0.ow, HKS = { x: -20, t: 0 };
  // the empty chairs going up with us, ahead and behind
  const UPL = W.layer(-0.04, { cap: 8, dynamic: true, page: 2 });
  const ups = [-15, 15, 30].map((off) => ({ off, i: UPL.put('chr2', 0, -99, CH / PXC, { ax: GPX / CW, ay: 1 - GPY / CH }) }));

  // ================================================================ the Wall: walkway, the far battlement, towers, its outer face
  const WL0 = UNL - 4, WL1 = TOB0 + 3;
  // (at its end the walkway ramps down into the run's floor: no cut end)
  const walkFn = (x) => (x < TOB0 + 1 ? wallG(x) : lerp(wallG(x), TT(x) + 0.08, sstep(TOB0 + 1, TOB0 + 6, x)));
  // the towers behind the walkway (the big one with its pavilion, the small one where the old man lights the lanterns)
  // (r17c: the walkway's paving runs on back under the towers' and battlement's feet, so no gap opens between the paving's back edge
  // and the masonry when the camera looks down on it; made before them, so they stand on it)
  const walkBack = W.groundRidge({ floorX: 1, z: -2.6, fn: (x) => (x < TOB0 + 1 ? wallG(x) : lerp(wallG(x), TT(x) + 0.08, sstep(TOB0 + 1, TOB0 + 6, x))), x0: WL0 - 0.6, x1: TOB0 + 7, step: 0.25, top: v3('#9a8470'), bot: v3('#544438'), gradH: 2.0, gtex: W.tex.paving, ptex: W.tex.paving, gtexS: 0.42, gdark: 0.5, grain: 0.05, ns: 0.08, path: 0, crestAO: 0.3, edge: 0.04, slopeK: 0.4 });
  const TWL = W.layer(-2.3, { cap: 8, page: 3, dynamic: true });
  const towA = { x: TOWA, y: wallG(TOWA) - 0.3, h: 11.5 }, towB = { x: TOWB, y: wallG(TOWB) - 0.25, h: 6.6 };
  towA.i = TWL.put('tw0', towA.x, towA.y, towA.h, { ax: man.meta.tw0.foot, root: 0.02 }); towA.l = TWL.put('twl0', towA.x, towA.y, towA.h, { ax: man.meta.twl0.foot, root: 0.02, alpha: 0 });
  towB.i = TWL.put('tw1', towB.x, towB.y, towB.h, { ax: man.meta.tw1.foot, root: 0.02 }); towB.l = TWL.put('twl1', towB.x, towB.y, towB.h, { ax: man.meta.twl1.foot, root: 0.02, alpha: 0 });
  // the battlement behind the walkway, laid along it (it stops where the towers stand; they carry the wall through)
  const BAT = [];
  const KF2 = W.layer(-24, { cap: 60, dynamic: true, page: 3, fog: 0.12 });
  // (r15: each stretch is filled with whole merlon periods, scaled a hair so it ends exactly at the tower; the pieces abut, opaque, and the
  // walkway is made after them, so their feet go under its paving: nothing behind the walkers shows through or slides)
  { const L = W.layer(-1.55, { cap: 66, page: 4 }), WLPM = 2.6 * 370.3 / 345;
    const segs = [[WL0, towA.x - 4.2], [towA.x + 5.2, towB.x - 2.8], [towB.x + 3.2, TOB0 + 0.5]];
    for (const [a, b] of segs) { let n = Math.max(1, Math.round((b - a) / WLPM)); const sc = (b - a) / (n * WLPM), h = 2.6 * sc, pm = WLPM * sc; let x = a;
      while (n > 0) { const k = Math.min(2, n), w = k * pm, cx = x + w / 2, ya = wallG(x) - 0.42 * sc, yb = wallG(x + w) - 0.42 * sc, rot = Math.atan2(yb - ya, w), by = (ya + yb) / 2;
        L.put('wlm' + k, cx, by, h, { w: w + 0.01, ay: 0, root: 0, rot }); BAT.push({ cx, y: by, h, w, rot, u0: 183 / 2600, u1: (183 + 370.3 * k) / 2600 }); x += w; n -= k; } }
  }
  // (the walkway, made after the battlement so its paving covers the battlement's foot)
  const walk = W.groundRidge({ floorX: 1, z: -1.4, fn: walkFn, x0: WL0 - 0.6, x1: TOB0 + 7, step: 0.25, top: v3('#a08a72'), bot: v3('#544438'), gradH: 2.0, gtex: W.tex.paving, ptex: W.tex.paving, gtexS: 0.42, gdark: 0.5, grain: 0.05, ns: 0.08, path: 0, crestAO: 0.15, edge: 0.04, slopeK: 0.4 });
  // the battlement's merlons, measured off its painting (every piece laid is recorded): perches and snags sit on a real merlon's top
  const MP = topProf('wl0', 520);
  const batAt = (x) => { for (let k = BAT.length - 1; k >= 0; k--) { const b = BAT[k]; if (abs(x - b.cx) < b.w * 0.5) return b; } return null; };
  // exact: the painting's own top there (a merlon or a gap); otherwise the merlons' line
  const batTop = (x, exact) => { const b = batAt(x); if (!b) return wallG(x) - 0.42 + 2.5; const dx = x - b.cx, u = b.u0 + clamp(0.5 + dx / b.w, 0, 0.999) * (b.u1 - b.u0), v = exact ? MP[(u * MP.length) | 0] : 0.97; return b.y + dx * sin(b.rot) + v * b.h * cos(b.rot); };
  const MERL = [];
  for (const b of BAT) { const ia = Math.floor(b.u0 * MP.length), ib = Math.ceil(b.u1 * MP.length); let i0 = -1; for (let i = ia; i <= ib; i++) { const on = i < ib && i < MP.length && MP[i] > 0.88; if (on && i0 < 0) i0 = i; if (!on && i0 >= 0) { const u = ((i0 + i) / 2 / MP.length - b.u0) / (b.u1 - b.u0), x = b.cx + (u - 0.5) * b.w * cos(b.rot); if (u > 0.04 && u < 0.96 && i - i0 > MP.length * 0.04 && batAt(x) === b) MERL.push(x); i0 = -1; } } }
  MERL.sort((a, b) => a - b);
  const snapM = (x) => { let best = x, bd = 1e9; for (const m of MERL) { const d = abs(m - x); if (d < bd) { bd = d; best = m; } } return best; };
  W.dbgMerl = { MERL, batTop };   // (test hook)
  // the walkway's near edge, a low lip of brick, then the Wall's outer face falling to the forest (drawn after the riders: made below)
  // ---- people and things on the Wall
  // (the lantern strings and their glows are made before the people, so they hang behind them, never over a face)
  const LNS = W.layer(-1.5, { cap: 40, dynamic: true, page: 3 }), LGS = W.layer(-1.47, { cap: 120, dynamic: true, page: 3 });
  const PL = W.layer(-0.75, { cap: 60, dynamic: true, page: 3 });
  const kP = 1.75 / man.meta.pa3.oh;   // the sheet's scale: the father is 1.75 m
  const photog = new Fig(W, PL, ['pa7'], kP, 128.5, wallG(128.5), { flip: false, dz: -0.2 });
  const dad = new Fig(W, PL, ['pa3'], kP, BOYX - 2.1, wallG(BOYX - 2.1), { dz: -0.15 });
  const boy = new Fig(W, PL, ['pa0', 'pa1', 'pa2'], kP, BOYX, wallG(BOYX), { dz: 0.05 });
  // (the seller stands a metre past the camper's stop, where he shows; x 1.25 for his depth: he measured 0.82 of the camper)
  const seller = new Fig(W, PL, ['pa4', 'pa5', 'pa6'], kP * 1.25, SELLP, wallG(SELLP), { flip: true, dz: -0.1 });
  const kB = 1.72 / man.meta.pb7.oh * 0.97;
  // (r15: the resting hiker on a real stone bench block standing on the walkway; his old painting sat on a crumbling lilac step that read as nothing)
  const stepman = new Fig(W, PL, ['st0'], kB * 1439 / 1773 * 1.08, 152.5, wallG(152.5) - 0.01, { dz: -0.35, flip: true, shW: 1.1 });
  const girls = new Fig(W, PL, ['pb4'], kB, 181.5, wallG(181.5), { dz: -0.3 });
  let gran;try{__nexoraSrc.regObj(function(){return gran;},'gran');}catch(e){}gran=new Fig(W, PL, ['pb3'], kB, 188.5, wallG(188.5) - 0.1, { dz: -0.35, shadow: false });
  let oldw;try{__nexoraSrc.regObj(function(){return oldw;},'oldw');}catch(e){}oldw=new Fig(W, PL, ['pb7'], kB, 160.5, wallG(160.5), { dz: -0.4, flip: true });
  const kO = 1.66 / man.meta.om0.oh;
  let old;try{__nexoraSrc.regObj(function(){return old;},'old');}catch(e){}old=new Fig(W, PL, ['om0', 'om1', 'om2', 'om3', 'om4', 'om5', 'om6', 'om7'], kO, OLDX, wallG(OLDX), { dz: 0.0, flip: true, breath: 0.006 });
  // (the painted old man is the fallback: shown only if his 3D model cannot load)
  old.a = 0;
  const OZ = PL.z, OM = { gd: null, clip: 'taichi' };
  const oSp = W.keep(new Sprites(null, 1, true, null)); W.add(oSp.mesh);
  oSp.add({ u0: 0, v0: 0, u1: 1, v1: 1, aspect: (OF[1] - OF[0]) / (OF[3] - OF[2]) }, OLDX, -99, OZ, OF[3] - OF[2], { alpha: 0, mode: 3 });
  const OTL = W.layer(OZ + 0.02, { cap: 3, dynamic: true, page: 3 });
  const taper = OTL.put('ln8', 0, -99, 1.5 * 311 / 368, { ax: 0.018, ay: 0.003, alpha: 0 });
  const oSh = PL.put('shadow', OLDX, wallG(OLDX) + 0.015, 0.1, { w: 0.9, ay: 0.5, mode: 3, alpha: 0.42, dz: -0.003 });
  loadOld(W).then((r) => { if (W.disposed) return; if (!r) { old.a = 1; PL.s.look(oSh, 0); return; } try { const Cls = oldClass(r.C3); OM.gd = new Cls(r.src); oSp.mat.uniforms.uTex.value = OM.gd.tex; W.keep({ dispose: () => OM.gd && OM.gd.dispose() }); } catch (e) { old.a = 1; PL.s.look(oSh, 0); console.warn('china: old man failed', e); } });
  W.dbgOld = OM;   // (test hook)
  // the attendant at the toboggan's start, and its shed
  { const L = W.layer(-1.25, { cap: 6, page: 5 }); L.put('sd6', TOB0 - 4.6, wallG(TOB0 - 4.6) - 0.08, 3.4, { contact: 0.8, root: 0.02, gy: wallG(TOB0 - 4.6) + 0.02 }); }
  const att = new Fig(W, PL, ['pb0', 'pb1'], kB * 1.08, ATTX, wallG(ATTX), { dz: -0.15 });
  const kE3 = 1.68 / man.meta.pe1.oh;
  const topAtt = new Fig(W, PL, ['pe8'], kE3, UNL + 1.9, wallG(UNL + 1.9), { dz: -0.45, flip: true });
  new Fig(W, PL, ['pe4'], kE3, UNL + 4.4, wallG(UNL + 4.4), { dz: -0.55, flip: true });
  // a tour group with its guide's little red flag, and an old man writing with water on the stones (they dry as we pass)
  const guide = new Fig(W, PL, ['pe1'], kE3 * 1.2, 164.2, wallG(164.2), { dz: -0.5, flip: true });
  new Fig(W, PL, ['pe2'], kE3 * 1.15, 162.4, wallG(162.4), { dz: -0.62 });
  new Fig(W, PL, ['pe3'], kE3 * 1.15, 161.2, wallG(161.2), { dz: -0.38 });
  const calli = new Fig(W, PL, ['pe5'], kE3, 195.2, wallG(195.2), { dz: 0.12, flip: true, breath: 0.01 });
  const WET = W.layer(-0.25, { cap: 4, dynamic: true, page: 3 }), wet = [0, 1].map((k) => WET.put('lw7', 193.6 - k * 1.7, wallG(193.6 - k * 1.7) + 0.005, 0.2, { w: 1.5, ax: 0.5, ay: 0.5, alpha: 0.6, root: 0 }));
  // a little girl who wants a candied hawthorn too
  const hgirl = new Fig(W, PL, ['pe6', 'pe7'], kE3, SELLP + 1.4, wallG(SELLP + 1.4), { dz: 0.05, flip: true });
  const kC3 = 1.72 / man.meta.pc3.oh;
  new Fig(W, PL, ['pc5'], kC3, 176.5, wallG(176.5), { dz: -0.25 });
  new Fig(W, PL, ['pc6'], kC3, 199.5, wallG(199.5) - 0.02, { dz: -0.4, shadow: false, flip: true });
  new Fig(W, PL, ['pc7'], kC3, 170.6, wallG(170.6) - 0.02, { dz: -0.4, shadow: false });
  const pointer = new Fig(W, PL, ['pc8'], kC3, 129.6, wallG(129.6), { dz: -0.1 });
  // magpies on the battlement: they hop off as we come and land a little further along
  const MG = W.layer(-1.555, { cap: 6, dynamic: true, page: 3 });
  // (each on its own merlon, and each hop lands on a free merlon further along)
  const perched = new Set(), perch = (x) => { let best = null, bd = 1e9; for (const m of MERL) { if (perched.has(m)) continue; const d = abs(m - x); if (d < bd) { bd = d; best = m; } } if (best === null) return x; perched.add(best); return best; };
  const pies = [[150.5, 1], [172.2, -1], [187.5, 1]].map(([x, f]) => { const x0 = perch(x); return { x0, x: x0, y: 0, f, st: 0, t: 0, i: MG.put('bd03', x0, 0, 0.42, { ax: 0.5, ay: 0.06, flip: f < 0 }) }; });
  const pieTop = (x) => batTop(x, true);
  // swallows over the Wall
  const SW = W.layer(-12, { cap: 6, dynamic: true, page: 3, fog: 0.05 });
  const swal = [0, 1, 2, 3].map((k) => ({ ph: k * 1.7, r: 6 + k * 2, i: SW.put('bd63', 0, -99, 0.4, { ax: 0.5, ay: 0.5 }) }));

  const GS = W.layer(-34, { cap: 8, dynamic: true, page: 3, fog: 0.12 }), geese = [0, 1, 2, 3, 4, 5, 6].map((k) => ({ k, dx: -abs(k - 3) * 1.6, dy: -abs(k - 3) * 0.55 + (k < 3 ? 0.08 : 0), i: GS.put('lx0', 0, -99, 0.75, { ax: 0.5, ay: 0.5, flip: true }) }));
  // ---- the kite: its string from the boy's hands up to it; it snags on the battlement
  const KL = W.layer(-1.7, { cap: 30, dynamic: true, page: 3 });
  const kite = { x: BOYX + 6, y: wallG(BOYX) + 7, vx: 0, vy: 0, i: KL.put('kt03', 0, -99, 0.9, { ax: 0.5, ay: 0.5 }), st: 0, t: 0, str: [] };
  for (let k = 0; k < 18; k++) kite.str.push(KL.put('line3', 0, -99, 0.018, { ax: 0, ay: 0.5, root: 0 }));
  const kiteTail = KL.put('kt43', 0, -99, 0.6, { ax: 0.5, ay: 0.98 });
  const SNAGX = snapM(KITEX), snagY = () => pieTop(SNAGX) + 0.05;
  // (the far kites' layer is made before the battlement: their strings run down behind the Wall)
  // (r15, owner: every kite string ends in a hand. The far kites' strings ended in the air over the Wall, so they are gone; the boy's
  // kite, its string in his hands, is the one kite)
  const farKites = [].map(([x, n, hy, h], k) => ({ x, y: WALLY + hy, h, n, ph: k * 2.1, i: KF2.put(n, x, WALLY + hy, h, { ax: 0.5, ay: 0.5 }), str: Array.from({ length: 10 }, () => KF2.put('line3', 0, -99, 0.03, { ax: 0, ay: 0.5, root: 0 })) }));

  // ---- the lanterns: strings between the battlement's merlons, the low lantern by the small tower's door, the towers lit
  { const L = W.layer(-1.52, { cap: 3, page: 3 }); L.put('ln7', LOWLX + 0.36, wallG(LOWLX) - 0.04, 2.45 * 362 / 456, { ax: 0.023, ay: 0.014, rot: (90 - 51.2) * PI / 180, root: 0, contact: 0.25, gy: wallG(LOWLX) + 0.02, cdx: 0 }); }
  const LN = W.layer(-1.5, { cap: 80, dynamic: true, page: 3 }), LG = W.layer(-1.45, { cap: 220, dynamic: true, page: 3 });
  const lamps = [];   // {x, y, z, L, i (glow), i2 (core), k (lit 0..1), at (when it lights)}
  const lowY = wallG(LOWLX) + 2.33;
  const glowAt = (x, y, z, s, kind) => { const L = kind === 'str' ? LGS : LG; const o = { L, x, y, z, k: 0, at: -1, s, i: L.put('glowA3', x, y, s, { ax: 0.5, ay: 0.5, mode: 1, alpha: 0, dz: z - L.z }), i2: L.put('glowY3', x, y, s * 0.3, { ax: 0.5, ay: 0.5, mode: 1, alpha: 0, dz: z - L.z }), kind }; lamps.push(o); return o; };
  const strHang = [];
  for (let x = 160; x < 228; x += 7.5) { if (abs(x - towB.x) < 4.5 || abs(x - towA.x) < 6 || abs(x - 188.5) < 2.5) continue;
    const y = batTop(x, false) + 0.12, w = 3.2, h = w / asp('ln6'); const i = LNS.put('ln6', x, y, h, { ax: 0.5, ay: 1 }); strHang.push({ x, i });
    const lit = LNS.put('ln6', x, y, h, { ax: 0.5, ay: 1, alpha: 0, bright: 1.7 });
    // five lanterns along its sagging cord
    for (let k = 0; k < 5; k++) { const u = 0.1 + k * 0.2, lx = x + (u - 0.5) * w, ly = y - h * (0.58 + 0.25 * sin(PI * u)) ; const o = glowAt(lx, ly, -1.48, 1.7, 'str'); o.strLit = lit; } }
  // the towers' own lanterns (their places on the paintings)
  for (const [t, pts, s] of [[towA, [[0.19, 0.22], [0.45, 0.19], [0.78, 0.22], [0.55, 0.715], [0.88, 0.69]], 1.5], [towB, [[0.57, 0.49], [0.92, 0.39]], 1.3]]) {
    const n = t === towA ? 'tw0' : 'tw1', w = t.h * asp(n), ax = man.meta[n].foot;
    for (const [u, v] of pts) { const o = glowAt(t.x + (u - ax) * w, t.y + (1 - v) * t.h, -2.28, s, 'tow'); o.tow = t; } }
  // the run's watchtowers and the lanterns along its Wall section (they come on last in the cascade, then glow all down the run)
  for (const [t, pts, s] of [[towC, [[0.19, 0.22], [0.45, 0.19], [0.78, 0.22], [0.55, 0.715], [0.88, 0.69]], 1.6], [towD, [[0.57, 0.49], [0.92, 0.39]], 1.3]]) {
    const n = t === towC ? 'tw0' : 'tw1', w = t.h * asp(n), ax = man.meta[n].foot;
    for (const [u, v] of pts) { const o = glowAt(t.x + (u - ax) * w, t.y + (1 - v) * t.h, -3.48, s, 'tow'); o.tow = t; } }
  for (const r of rwLamps) { const o = glowAt(r.x, r.y, -3.86, 1.25, 'rw'); o.lan = r; }
  // the low lantern on its bracket by the small tower's door, that the old man's taper can't light
  // it hangs from the hook of a bamboo pole stood in a stone foot (the painting lies on its diagonal: turned upright about its foot)
  const lowL = { u: LN.put('ln2', LOWLX + 0.44, lowY, 0.95, { ax: 0.5, ay: 0.98 }), l: LN.put('ln5', LOWLX + 0.44, lowY, 0.95, { ax: 0.5, ay: 0.98, alpha: 0 }) };
  W.dbgLow = { LN, lowL };   // (test hook)
  const lowSwing = hung(W, LN, lowL.u, { k: 18, c: 0.8, wind: 0.04 }), lowSwing2 = hung(W, LN, lowL.l, { k: 18, c: 0.8, wind: 0.04 });
  const lowG = glowAt(LOWLX + 0.44, lowY - 0.55, -1.47, 0.85, 'low');
  const lowLt = W.light(LOWLX, lowY - 0.3, -1.2, [1, 0.62, 0.32], 0, 3.6, 0.12), towLt = W.light(towB.x, towB.y + 3, -2.0, [1, 0.62, 0.32], 0, 5, 0.1);

  // ================================================================ the toboggan run: posts, the track, the sled
  const POST = W.layer(-0.25, { cap: 90, page: 5 });

  for (let x = TOB0 + 4; x < TOB1 - 1; x += 4.2) { const top = TRK(x) - 0.02, foot = TT(x) - 0.25, h = top - foot; if (h < 0.4) continue; POST.put('sd5', x, foot, h, { w: 0.2, root: 0.05, contact: 0.5, gy: TT(x) + 0.02, bright: 0.9 }); }
  { const L = W.layer(-0.6, { cap: 8, page: 5 }); L.put('lw1', 303.2, TT(303.2) - 0.02, 0.42, { ax: 0.5, ay: 0.02, root: 0.03, contact: 0.8, gy: TT(303.2) + 0.02 });
    L.put('lx3', 352, TT(352) - 0.08, 2.6, { contact: 0.8, root: 0.03, gy: TT(352) + 0.02 }); }
  const SQ = W.layer(-0.55, { cap: 2, dynamic: true, page: 5 }), squir = { x: 333, st: 0, i: SQ.put('lw3', 333, TT(333), 0.36, { ax: 0.5, ay: 0.02 }) };
  const FB = W.layer(-2.4, { cap: 12, dynamic: true, page: 5 }), fbirds = [286, 287, 288.5, 336, 337.2].map((x, k) => ({ x0: x, k, t: -1, i: FB.put('bd65', 0, -99, 0.34, { ax: 0.5, ay: 0.5 }) }));
  // (everything of the grove behind the walkers' floor is made before that floor, so the floor draws over their feet: never their
  // fogged bases over the path)
  // ================================================================ the bamboo grove
  // (the grove: its floor at each depth, the bamboo stood on it at mixed heights; it all comes in as the run reaches it)
  const GRV = [], GRVM = [];
  { const L = GRV[GRV.length] = W.layer(-20, { cap: 200, page: 5, fog: 0.45 }); W.scatter(L, ['bm0', 'bm2', 'bm3', 'bm4', 'bm5', 'bm6'], 360, LEN + 60, [0.8, 1.8], [6, 14], () => GROVEY - 1.2, { sink: 0.05, vary: 0.15, shadow: 0, o: { leaf: 0.3 } }); }
  GRVM.push(W.mist(-22, -2, 10, { range: [300, LEN + 60], alpha: 0.4, scale: 0.012, speed: 0.006, glow: 0.2, tint: [0.88, 0.95, 1.0] }));
  { const L = GRV[GRV.length] = W.layer(-10, { cap: 200, page: 5, fog: 0.22 }); W.scatter(L, ['bm0', 'bm2', 'bm3', 'bm4', 'bm5', 'bm6'], 366, LEN + 50, [1.0, 2.2], [5, 11.5], () => GROVEY - 0.6, { sink: 0.05, vary: 0.2, shadow: 0, o: { leaf: 0.35 } }); }
  GRVM.push(W.mist(-8, -1, 6, { range: [300, LEN + 50], alpha: 0.32, scale: 0.02, speed: 0.008, glow: 0.2, tint: [0.9, 0.96, 1.0] }));
  // (r15: the grove's floor runs back under the hut, the fences and the far pandas to the bamboo, one solid ground; the hut and the
  // lying panda stand on it, with ground, not haze, behind their feet)
  W.groundRidge({ floorX: 1, z: -4.35, fn: (x) => groveG(x) + 0.04, x0: 380, x1: LEN + 40, step: 0.25, top: v3('#3e4a30'), bot: v3('#1e241c'), gradH: 2, gtex: W.tex.grove, ptex: W.tex.grove, gtexS: 0.5, gdark: 0.6, grain: 0.05, ns: 0.06, path: 0, crestAO: 0.3, edge: 0.05, slopeK: 0 });
  { const L = GRV[GRV.length] = W.layer(-4.2, { cap: 140, page: 5 }); W.scatter(L, ['bm0', 'bm2', 'bm3', 'bm4', 'bm5', 'bm6'], 384, LEN + 30, [1.4, 3.0], [4.5, 9.5], (x) => groveG(x) - 0.25, { sink: 0.06, vary: 0.2, shadow: 0.25, o: { leaf: 0.4 } }); }
  { const L = W.layer(-2.6, { cap: 30, page: 6 });
    L.put('ht0', HUTX, groveG(HUTX) - 0.03, 4.4, { contact: 1.0, contactA: 0.6, root: 0.03, gy: groveG(HUTX) + 0.01 });
    L.put('ht3', 414.5, groveG(414.5) - 0.03, 1.0, { contact: 0.6, root: 0.05 }); L.put('ht3', 437, groveG(437) - 0.03, 1.0, { contact: 0.6, root: 0.05, flip: true });
    }
  new Fig(W, W.layer(-3.1, { cap: 4, dynamic: true, page: 6 }), ['pd3'], 1.15 / man.meta.pd0.oh * 0.95, 418.6, groveG(418.6) - 0.04, { breath: 0.014, flip: true, sway: 0.003, shW: 1.2, shA: 0.6 });
  W.light(HUTX - 0.5, groveG(HUTX) + 2.0, -2.4, [1, 0.7, 0.4], 0.9, 4, 0.08);
  // (the brook and its footbridge in the clear between the log and the platform, a little water wheel turning in it)
  const BRX = 413.6;
  { const L = W.layer(-2.36, { cap: 4, page: 7 }); L.put('gv8', BRX - 2.1, groveG(BRX - 2.1) - 0.2, 1.15, { root: 0.03, contact: 0.5 }); L.put('gv9', HUTX - 3.0, groveG(HUTX - 3.0) - 0.04, 1.05, { root: 0.03, contact: 0.7, gy: groveG(HUTX - 3.0) + 0.02 }); }
  { const L = W.layer(-2.35, { cap: 10, page: 6 }); L.put('lw5f', BRX, groveG(BRX) - 0.18, 0.42, { w: 4.6, root: 0.2 }); L.put('lw4', BRX + 0.3, groveG(BRX) - 0.12, 0.95, { contact: 0.6, root: 0.04 });
    L.put('lx6', 425.6, groveG(425.6) - 0.06, 0.62, { contact: 0.9, root: 0.04, gy: groveG(425.6) + 0.02, flip: true });
    L.put('lw6', HUTX + 0.2, groveG(HUTX) + 3.25, 0.42, { w: 3.2, ax: 0.5, ay: 1, root: 0 }); }
  // (r15: the brook moves: glints run along it under the bridge, the wheel's race pours down into its pool, a little spray where it lands)
  { const fall = W.cascade('gv8', BRX - 2.1, groveG(BRX - 2.1) - 0.2, -2.355, 1.15, { yr: [0.3, 0.8], cx: [0.76, 0.58], hw: [0.07, 0.12], speed: 0.8, len: 0.06, bright: 1.05 });
    const GL = W.layer(-2.34, { cap: 24, dynamic: true, page: 6 }), gl = Array.from({ length: 22 }, (_, k) => ({ u: k / 22, lane: (k * 0.37) % 1, sp: 0.5 + ((k * 0.61) % 1) * 0.5, i: GL.put('glowA6', 0, -99, 0.1, { ax: 0.5, ay: 0.5, mode: 1, alpha: 0 }) }));
    const SPR = new Pool(W, -2.33, 16, 'glowA6', 1, 6);
    let spT = 0, tw = 0;
    W.ticks.push((S, dt) => { tw += dt; if (abs(S.camX - BRX) > 16) { for (const g of gl) GL.s.look(g.i, 0); return; }
      for (const g of gl) { g.u += dt * g.sp / 4.6; if (g.u > 1) g.u -= 1; const x = BRX - 2.3 + g.u * 4.6, y = groveG(BRX) - 0.15 + 0.06 + g.lane * 0.16, a = 0.45 * Math.sin(PI * g.u) * (0.6 + 0.4 * sin(tw * 5 + g.lane * 9)); GL.s.move(g.i, x, y); GL.s.look(g.i, a); }
      spT += dt; if (spT > 0.12) { spT = 0; SPR.emit(BRX - 2.1 + 0.16, groveG(BRX - 2.1) - 0.2 + 1.15 * 0.27, { n: 2, spread: 0.25, sy: 0.04, vx: -0.15, vs: 0.3, up: 0.35, grav: -1.2, size: 0.07, life: 0.5, alpha: 0.4 }); } });
    W.dbgFall = fall; }
  { const L = W.layer(-2.55, { cap: 4, page: 6 }); L.put('glowA6', HUTX - 0.4, groveG(HUTX) + 2.0, 2.0, { ax: 0.5, ay: 0.5, mode: 1, alpha: 0.35, phase: 2 }); L.put('glowA6', HUTX - 3.0, groveG(HUTX) + 0.82, 1.1, { ax: 0.5, ay: 0.5, mode: 1, alpha: 0.4, phase: 1 }); }
  // the swoop: a wall of red and gold maples close behind the track, their crowns over the riders' heads
  // (a little back and in shade, so the riders' yellow and red stand clear of it)
  { const L = W.layer(-2.1, { cap: 40 }), r2 = PT.rng(61); for (let x = SWX0 - 2; x < CRESTX - 7; x += 2.8 + r2() * 1.4) { const n = ['tr0', 'tr0', 'tr5', 'tr2', 'tr7'][(r2() * 5) | 0], h = 5.6 + r2() * 1.8; L.put(n, x, TT(x) - 0.6, h, { flip: r2() < 0.5, leaf: 0.35, bright: 0.52 + r2() * 0.08 }); } }
  // the bamboo's edge at the bottom of the run: a dense tall stand close behind the track (the grove beyond comes in behind it)
  { const L = W.layer(-1.9, { cap: 40, page: 5 }), r2 = PT.rng(63); for (let x = BAMX0; x < 389; x += 1.15 + r2() * 0.5) { const n = ['bm0', 'bm2', 'bm3', 'bm4', 'bm5', 'bm6'][(r2() * 6) | 0], h = 10 + r2() * 2.6; L.put(n, x, TT(x) - 0.8, h, { flip: r2() < 0.5, leaf: 0.4, bright: 0.8 + r2() * 0.12 }); } }
  // the forest floor under the track, the walkers' own ground in the grove
  // (one floor from the run's top to the grove's end: the run's leaves turn to the bamboo's floor along the way, no seam between two grounds)
  // the ground behind the path: a bank level with it, so no sky shows through between the path's back edge and the grove behind
  // (lower at the brook, which runs along it)
  W.dbgBank = W.groundRidge({ floorX: 1, z: -1.55, fn: (x) => (x < 392 ? TT(x) + 0.05 : groveG(x) + 0.14 - 0.34 * (1 - sstep(1.6, 3.0, abs(x - BRX)))), x0: TOB0 - 2, x1: LEN + 40, top: v3('#3e4a32'), bot: v3('#1e241c'), gradH: 2, gtex: W.tex.grove, ptex: W.tex.grove, gtexS: 0.5, gdark: 0.6, grain: 0.05, ns: 0.06, path: 0, slopeK: 0.6, edge: 0.2, crestAO: 0.35 });
  // (its back edge, the path's band, sits just behind the walkers' line: they walk on the path, not on the lip in front of it)
  W.groundRidge({ floorX: 1, z: -0.8, fn: (x) => (x < 392 ? TT(x) : groveG(x)), x0: TOB0 - 2, x1: LEN + 40, top: v3('#5a5a3a'), bot: v3('#262a22'), gradH: 3, gtex: W.tex.grove, ptex: W.tex.grove, gtexS: 0.32, gdark: 0.55, grain: 0.05, ns: 0.06, path: 0, slopeK: 0.6, edge: 0.25, crestAO: 0.2 });
  // the track's end stop: a stout post just past the trough's end, behind the walkers' line (made after the floors: no veil over it)
  { const L = W.layer(-0.6, { cap: 3, page: 5 }); L.put('sd5', TOB1 + 1.05, groveG(TOB1 + 1.05) - 0.12, 0.9, { w: 0.26, root: 0.02, contact: 0.7, gy: groveG(TOB1 + 1.05) + 0.02, bright: 1.0 }); }
  { const L = W.layer(-1.0, { cap: 300 }); W.scatter(L, ['pl0', 'pl1', 'pl2', 'pl3', 'pl4', 'pl5', 'pl6'], TOB0 + 4, TOB1 - 10, [0.8, 2.2], [0.5, 1.3], TT, { sink: 0.18, vary: 0.2, shadow: 0.25, o: { leaf: -0.25 } }); }
  { const L = W.layer(-1.15, { cap: 4, page: 7 }); L.put('gv7', PLATX + 2.1, groveG(PLATX + 2.1) - 0.05, 0.7, { root: 0.04, contact: 0.4 }); }
  // the feeding platform and the keeper's bamboo
  const PLT = W.layer(-1.0, { cap: 30, dynamic: true, page: 6 });
  PLT.put('ht1', PLATX, groveG(PLATX) - 0.04, 0.75, { contact: 0.9, root: 0.03 });
  PLT.put('ht5', HUTX + 3.2, groveG(HUTX + 3.2) - 0.03, 0.95, { contact: 0.9, root: 0.03, gy: groveG(HUTX + 3.2) + 0.02 });
  // the pandas: one sits munching, one lies on its back eating; the log the cub tumbles over
  const PDL = W.layer(-1.5, { cap: 20, dynamic: true, page: 6 });
  const kPd = 1.15 / man.meta.pd0.oh;
  // the mother by the path, big: her cub asleep on her belly, then rolling off it to say hello to Moss; then her supper again
  const kPf = 1.75 / man.meta.pf0.oh, kPd2 = 1.62 / man.meta.pd0.oh;
  const MOML = W.layer(-1.5, { cap: 20, dynamic: true, page: 7 });
  const mom = new Fig(W, MOML, ['pf0', 'pf2', 'pf1', 'pf3'], kPf, PANDAX, groveG(PANDAX), { breath: 0.012, shW: 0.9, sway: 0.003, flip: true });
  const panda = new Fig(W, PDL, ['pd0', 'pd1'], kPd2, PANDAX, groveG(PANDAX), { breath: 0.012, shW: 0.9, sway: 0.004, flip: true }); panda.a = 0;
  const LOGL = W.layer(-0.6, { cap: 4, page: 6 });
  const logH = 0.62; LOGL.put('pd5', LOGX, groveG(LOGX) - 0.06, logH, { contact: 1.0, root: 0.05, gy: groveG(LOGX) + 0.02 });
  const logTop = () => groveG(LOGX) - 0.06 + logH * 0.72;
  const CUBL = W.layer(-0.55, { cap: 20, dynamic: true, page: 6 });
  const kCb = 0.62 / man.meta.cb0.oh;
  const cub = new Fig(W, CUBL, ['cb7', 'cb0', 'cb1', 'cb2', 'cb3', 'cb4', 'cb5', 'cb6'], kCb, LOGX + 1.3, groveG(LOGX + 1.3), { breath: 0.014, flip: true, sway: 0.006, shW: 0.8 });
  // (the cub as the mother's sheet paints it: rolling off her belly as a ball, sitting up to wave; on its own page, so its own figure)
  const CUB7 = W.layer(-0.55, { cap: 6, dynamic: true, page: 7 });
  const cubP = new Fig(W, CUB7, ['pf5', 'pf4'], kPf, PANDAX, groveG(PANDAX), { breath: 0.014, flip: true, sway: 0.006, shW: 0.7, kmap: { pf5: 0.56 / man.meta.pf5.oh, pf4: 0.74 / man.meta.pf4.oh } }); cubP.a = 0;
  const KPL = W.layer(-0.85, { cap: 30, dynamic: true, page: 6 });
  // (x 1.12: at x 1.0 she measured 0.90 of the camper at her depth; the owner found x 1.22 too big; an adult reads ~1.0-1.08 of him)
  const kK = 1.65 / man.meta.kp7.oh * 1.12;
  const keeper = new Fig(W, KPL, ['kp0', 'kp1', 'kp2', 'kp3', 'kp4', 'kp6', 'kp7'], kK, KEEPX0, groveG(KEEPX0), { flip: true, breath: 0.007 });
  // dropped canes and the bundle (in her arms in the painting; the loose ones are their own sprites)
  const CANE = -48.4 * PI / 180, caneH = (L) => L * 337 / 430;
  const canes = [0, 1, 2, 3].map((k) => ({ i: KPL.put('bt26', 0, -99, caneH(1.5), { ax: 0.5, ay: 0.5 }), x: 0, y: 0, vx: 0, vy: 0, r: 0, vr: 0, st: 0, k }));
  // (placed by its tip: (0.12, 0.92) of the mirrored painting, the end that goes into the cub's mouth)
  const shootI = KPL.put('bt36', 0, -99, 0.2, { ax: 0.12, ay: 0.92, alpha: 0, flip: true });
  const bundleI = KPL.put('bt16', 0, -99, 0.42, { ax: 0.5, ay: 0, alpha: 0 });
  // her reaching hand in each painting she takes canes in (painting fractions, unflipped: x from the left, y from the top)
  const KHAND = { kp2: [0.82, 0.8], kp4: [0.86, 0.5] }, keeperHand = () => { const n = keeper.vis, d = keeper.ids[n], hp = KHAND[n] || [0.6, 0.55], u = keeper.flip ? 1 - hp[0] : hp[0]; return [keeper.x + (u - d.ax) * d.w, keeper.y + (1 - hp[1]) * d.h]; };
  { const L = W.layer(0.9, { cap: 16, page: 6 }); for (const [n, x, h, r] of [['bt36', 399.2, 0.32, 0], ['bt36', 405.8, 0.26, 0], ['bt76', 416.6, 0.42, 0], ['bt26', 411.0, 1.1 * 337 / 430, -48.4], ['bt36', 426.4, 0.3, 0], ['bt36', 434.2, 0.24, 0]]) { const y = groveG(x) + 0.1; L.put(n, x, r ? y + 0.03 : y - h * 0.06, h, { ax: 0.5, ay: r ? 0.5 : 0, rot: r * PI / 180, root: r ? 0 : 0.08, contact: 0.7, gy: groveG(x) + 0.12 }); } }
  // the grove's front: ferns, mossy stones, fallen culms and shoots along the lip, so the floor is no bare texture
  { const L = W.layer(1.05, { cap: 40, page: 7 }), r2 = PT.rng(71);
    for (const [n, x, h] of [['gv0', 395.4, 0.95], ['gv2', 397.8, 0.55], ['gv1', 400.6, 0.75], ['gv4', 405.0, 0.34], ['gv6', 407.6, 1.05], ['gv3', 410.6, 0.3], ['gv0', 413.4, 0.9], ['gv5', 417.2, 0.3], ['gv1', 420.2, 0.8], ['gv2', 423.6, 0.5], ['gv6', 426.8, 0.95], ['gv0', 430.4, 1.0], ['gv4', 434.2, 0.32], ['gv1', 437.6, 0.85], ['gv2', 441, 0.5]])
      L.put(n, x, groveG(x) - 0.4 - r2() * 0.08, h, { root: 0.08, leaf: n === 'gv0' || n === 'gv1' || n === 'gv6' ? -0.3 : 0, flip: r2() < 0.5, dz: r2() * 0.4 - 0.2, bright: 0.86 }); }
  // fireflies come out in the grove
  const FLY = W.layer(-0.4, { cap: 24, dynamic: true, page: 5 });
  const flies = []; for (let k = 0; k < 18; k++) flies.push({ x: rnd(396, LEN), y: rnd(0.4, 2.6), ph: rnd(0, 6), i: FLY.put('fly5', 0, -99, 0.09, { ax: 0.5, ay: 0.5, mode: 1, alpha: 0 }) });

  // ================================================================ the chair (behind the riders), the riders, then the chair's near side
  const CHB = W.layer(0, { cap: 2, dynamic: true, page: 2 });
  const chBi = CHB.put('chr2', GX0 - 6, 0, CH / PXC, { ax: GPX / CW, ay: 1 - GPY / CH, root: 0 });
  // (the rounded end piece starts under the last straight piece's end, at its height: no gap, no step)
  const TRS = 0.34 / 216, trough = (L, name, rows) => { const xe = TOB1 + 0.25; let xl = TOB0 - 1.5; while (xl + 0.62 < xe - 0.5) xl += 0.62; const xs = xl + 0.62 - 0.1;
    L.put(name + 'E', xs, TRK(xl + 0.62) - 0.024, rows * TRS, { w: 0.75, ax: 0, ay: 0, root: 0, bright: 0.95 });
    for (let x = TOB0 - 1.5; x < xe - 0.5; x += 0.62) { const x1 = x + 0.62, y0 = TRK(x), y1 = TRK(x1), a = Math.atan2(y1 - y0, x1 - x);
      L.put(name, x - 0.12, y0 - 0.024, rows * TRS, { w: Math.hypot(x1 - x, y1 - y0) + 0.14, ax: 0, ay: 0, rot: a, root: 0, bright: 0.95 }); } };
  trough(W.layer(-0.02, { cap: 300, page: 5 }), 'trB', 216);
  const SLB = W.layer(0, { cap: 2, dynamic: true, page: 5 });
  const slBi = SLB.put('sd0', TOB0 + SLDX, TRK(TOB0 + SLDX), SLH, { ax: 0.5, ay: 0, root: 0 });
  W.actors();
  W.puffs(['steam'], 30);
  const CHF = W.layer(0, { cap: 2, dynamic: true, page: 2 });
  const barH = 1400 / PXC, chFi = CHF.put('chbar', GX0 - 6, 0, barH, { ax: BARPIV[0] / 897, ay: 1 - BARPIV[1] / 1400, root: 0 });
  const SLF = W.layer(0, { cap: 2, dynamic: true, page: 5 });
  const slFi = SLF.put('sdF', TOB0 + SLDX, TRK(TOB0 + SLDX), SLH, { ax: 0.5, ay: 0, root: 0 });
  // the track's steel trough, over the sled's wheels (the sled rides IN it)
  const TRF = W.layer(0.05, { cap: 300, page: 5 }); trough(TRF, 'trF', 70);
  // (the trough's near wall at the stop: hidden as the camper steps out, so he steps off the sled toward us, never through its rim)
  const trfEnd = []; for (let i = 0; i < TRF.s.n; i++) if (TRF.s.aPos[i * 3] > TOB1 - 1.6) trfEnd.push(i);
  // the track's end stop: a stout post the trough runs into

  // the Wall's near lip and its outer face falling to the forest, in front of the walkers' feet
  // (both nearer than the riders but under 0.55, where the engine thins things that cover the walkers)
  // (r15: one solid build, no feathered ends or see-through feet: the outer face (the masonry under the lip, without merlons) is laid first,
  // then the lip over its top; each laid end to end along the walkway, every other piece mirrored so the joints meet like for like)
  const nearRun = (L, name, Q, h, base, br = 1, fs = 0) => { const a = WL0 - 0.6, b = TOB0 - 1, n = Math.max(1, Math.round((b - a) / (h * asp(name + '0')))), w0 = (b - a) / n;
    for (let k = 0; k < n; k++) { const cyc = (Math.floor(k / Q) + fs) % 2 === 1, q = cyc ? Q - 1 - (k % Q) : k % Q, xa = a + k * w0, xb = xa + w0, ya = base(xa), yb = base(xb);
      L.put(name + q, (xa + xb) / 2, (ya + yb) / 2, h, { w: w0 + 0.012, ay: 0, root: 0, rot: Math.atan2(yb - ya, w0), flip: cyc, bright: br }); } };
  // (r17f: the face was laid in ~90 pieces on an 80-sprite layer, so the last ten were dropped and the face stopped short at x 218, a
  // bare corner slice left standing alone by the sled. Now it runs on to WFE, over the walkway's first step down to the run, its top
  // following the walkway, and ends in a painted stepped abutment (art/china/we0.png: the same masonry, its coping stepping down in
  // four treads, the first just before the sled so the sled and its trough stand clear above them) that runs down into a painted grassy bank (art/china/hl0.png) rising to its last tread and falling away under the track)
  const WEX = TOB0 - 3.4, WFE = WEX + 2.3, WEH = 4.6, WEW = WEH * 2400 / 1691, WEY = walkFn(WEX + 1.4) + 0.2;
  { const im = W.imgs.we0, ph = 900, pw = Math.round(ph * im.width / im.height);
    W.def('we0', pw, ph, (c, w, h) => { c.drawImage(im, 0, 0, w, h);
      c.globalCompositeOperation = 'multiply'; const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, 'rgb(255,232,206)'); g.addColorStop(0.45, 'rgb(240,200,170)'); g.addColorStop(1, 'rgb(150,112,100)'); c.fillStyle = g; c.fillRect(0, 0, w, h);
      c.globalCompositeOperation = 'destination-in'; c.drawImage(im, 0, 0, w, h);   // (multiply paints the empty pixels too: keep the painting's own outline)
      const gx = c.createLinearGradient(0, 0, w, 0); gx.addColorStop(0, 'rgba(0,0,0,0)'); gx.addColorStop(0.06, 'rgba(0,0,0,1)'); gx.addColorStop(1, 'rgba(0,0,0,1)'); c.fillStyle = gx; c.fillRect(0, 0, w, h); }, 1, 10);
    flatSides(10, 'we0', 0.06 + 0.06, 0); }
  // (the bank: one cut of the painted hillside's grassy lower crest laid twice, as painted rising to the peak and mirrored falling from it,
  // so the two meet on the mirror line without a seam; their outer ends melt away. Its peak (HPK, HTOP) is set by eye on the
  // 2x shots so the bank meets the last tread; a stone, tufts and a shrub stand on it)
  const HLK = 0.5, HLA = [0, 1500], HLB = [0, 1500], HTOP = WEY - 0.452 * WEH + 0.3, HPK = WEX + WEW * 0.985;
  const hlDef = (name, [ox0, ox1], flip, kl, kr) => { const im = W.imgs.hl0, sw = ox1 - ox0, w = Math.round(sw * HLK), h = Math.round(im.height * HLK);
    W.def(name, w, h, (c) => { if (flip) { c.translate(w, 0); c.scale(-1, 1); } c.drawImage(im, ox0, 0, sw, im.height, 0, 0, w, h); c.setTransform(1, 0, 0, 1, 0, 0);
      c.globalCompositeOperation = 'destination-out'; for (const [x0, x1] of [[0, w * kl], [w, w * (1 - kr)]]) if (x1 !== x0) { const g = c.createLinearGradient(x0, 0, x1, 0); g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(Math.min(x0, x1), 0, Math.abs(x1 - x0), h); } }, 1, 10); };
  hlDef('hlB', HLB, true, 0, 0.12); hlDef('hlA', HLA, false, 0.12, 0);
  flatSides(10, 'hlB', 0.08, 0.17); flatSides(10, 'hlA', 0.17, 0.08);   // (the mirror line and the melted ends are joins, not edges)
  { const L = W.layer(0.5, { cap: 120, page: 10 }), FH = 4.6, a = WL0 - 0.6, b = WFE, n = Math.max(8, Math.round((b - a) / (FH * asp('wf0') / (1 + 2 * WFM)))), w0 = (b - a) / n;
    for (let k = 0; k < n; k++) { const xa = a + k * w0, xb = xa + w0, ya = walkFn(xa) + 0.2 - FH, yb = walkFn(xb) + 0.2 - FH;
      L.put('wf' + (k % 8), (xa + xb) / 2, (ya + yb) / 2, FH, { w: w0 * (1 + 2 * WFM), ay: 0, root: 0, rot: Math.atan2(yb - ya, w0), bright: 0.95 + 0.08 * frac(k * 0.618) }); } }
  const WEL = W.layer(0.505, { cap: 2, page: 10 }); WEL.put('we0', WEX + WEW / 2, WEY - WEH, WEH, { ay: 0, root: 0, bright: 1.0 });
  // (each cut is placed by its painted crest: the crest point at u (0 left, 1 right) lands on (X, Y), turned by th; crests are kept for what stands on them)
  const HLP = topProf('hl0', 800), hlAt = (ox) => 1 - HLP[clamp(Math.round(ox / 4000 * 800), 0, 799)], CRS = [];
  // (HLS: metres a painting pixel; the rising cut is laid larger so its melted left end is below the frame)
  const hlPut = (L, name, [ox0, ox1], flip, th, u0, X, Y, br, HLS) => { const w = (ox1 - ox0) * HLS, hB = 2791 * HLS, c = cos(th), s2 = sin(th);
    const loc = (u) => { const ox = flip ? ox1 - u * (ox1 - ox0) : ox0 + u * (ox1 - ox0), lx = (u - 0.5) * w, ly = (1 - hlAt(ox)) * hB; return [lx * c - ly * s2, lx * s2 + ly * c]; };
    const [px, py] = loc(u0), ax = X - px, ay = Y - py; L.put(name, ax, ay, hB, { w, ay: 0, root: 0, rot: th, bright: br });
    const cr = []; for (let k = 0; k <= 60; k++) { const [lx, ly] = loc(k / 60); cr.push([ax + lx, ay + ly]); } CRS.push(cr); };
  { const L = W.layer(0.62, { cap: 4, page: 10 });
    hlPut(L, 'hlB', HLB, true, 0, 0, HPK + 0.11, HTOP, 0.92, 0.0036);
    hlPut(L, 'hlA', HLA, false, 0, 1, HPK + 0.15, HTOP, 0.92, 0.0036); }
  const bankY = (x) => { let y = -99; for (const cr of CRS) for (let k = 0; k < cr.length - 1; k++) { const [xa, ya] = cr[k], [xb, yb] = cr[k + 1]; if (x >= Math.min(xa, xb) && x <= Math.max(xa, xb) && xb !== xa) y = Math.max(y, ya + (yb - ya) * (x - xa) / (xb - xa)); } return y; };
  // (r17d: the shrubs that sat at the Wall's end in front of the face are gone: they read as an orange blob in the wide shots)
  { const L = W.layer(-0.7, { cap: 20 }); for (const [n, x, h, dz] of [['pl4', 379.4, 0.9, -0.6], ['pl9', 378.6, 0.7, -0.3], ['pl5', 380.2, 0.85, 0.0], ['pl6', 379.0, 1.0, 0.3], ['pl8', 380.6, 0.5, 0.45], ['pl5', 379.3, 0.6, 0.75], ['pl4', 378.8, 0.55, 1.1], ['pl9', 379.6, 0.45, 1.5], ['pl6', 379.0, 0.7, 1.9]]) L.put(n, x, TT(x) - h * 0.2, h, { dz, root: 0.1, leaf: n === 'pl8' || n === 'pl9' ? 0 : -0.3, contact: 0.6, gy: TT(x) + 0.02 }); }
  // the run's end: a mossy rock and ferns where the steel stops
  { const L = W.layer(0.12, { cap: 6 }); L.put('pl10', TOB1 + 2.1, groveG(TOB1 + 2.1) - 0.3, 0.7, { root: 0.06, contact: 0.8, gy: groveG(TOB1 + 2.3) + 0.02 }); L.put('pl4', TOB1 + 1.5, groveG(TOB1 + 1.5) - 0.12, 0.55, { root: 0.1, leaf: -0.35 }); }
  { const L = W.layer(0.52, { cap: 4 }); L.put('pl2', UNL - 1.0, WALLY - 1.05, 0.8, { root: 0.05, leaf: -0.25 }); }
  // the hill comes up to the Wall's foot: under the lift it is the slope the chair rode over, along the Wall the forest under its outer
  // face (in front of the face's foot and of the walkway's paving below it, so a tall frame never shows bare world under the Wall)
  // (r16c: the Wall's west end stands on an earth and rock shoulder of the mountain: the bank rises from the slope to the foot of its face, so
  // the brick never ends in the air with the hillside showing under it)
  // (r17d: past the Wall's end corner the hillside rises to just under the walkway and the track, so no bare drop shows beside it)
  // (r17f: no longer: that raised strip read as a flat tiled block; it stays at the face's foot under the painted bank)
  const nearH = (x) => (x < 122 ? lerp(TERR(x) - 4.2, wallG(x) - 3.9, sstep(108.5, 116.2, x)) : x < TOB0 - 1 ? wallG(x) - 3.9 + 0.18 * sin(x * 0.53) : lerp(wallG(x) - 3.9 + 0.18 * sin(x * 0.53), TT(x) - 12, sstep(TOB0 + 6, TOB0 + 16, x)));
  terr(0.6, nearH, { x0: 104, x1: TOB0 + 16, gtexS: 1.8, mist: 0.03, top: '#5e4a30' });
  // (rocks and shrubs bedded on the shoulder at the Wall's foot, in front of it)
  { const L = W.layer(0.62, { cap: 12 }); for (const [n, x, h, f] of [['pl8', 113.6, 1.5, false], ['fg5', 115.2, 1.4, true], ['pl9', 116.6, 1.2, true], ['fg1', 118.2, 1.5, false], ['pl8', 110.4, 1.1, true], ['fg5', 107.6, 1.2, false]]) L.put(n, x, nearH(x) - h * 0.25, h, { root: 0.06, leaf: n[0] === 'f' ? -0.3 : 0, flip: f, bright: 0.9 }); }
  { const L = W.layer(0.64, { cap: 30 }), r2 = PT.rng(57);
    for (const [n, x, h] of [['fg1', 122.4, 1.5], ['pl3', 125.6, 1.0], ['fg1', HPK + 0.9, 1.25], ['fg5', HPK + 2.6, 1.4]]) L.put(n, x, (x > HPK - 2 ? bankY(x) - h * 0.13 : nearH(x)) - h * 0.22, h, { root: 0.06, leaf: n === 'fg6' ? 0 : -0.3, flip: r2() < 0.5 });
    // (r17f: a grass tuft, a stone and pampas bedded along the bank's crest below the steps)
    for (const [n, x, h, f] of [['pl6', HPK - 1.7, 0.75, false], ['pl8', HPK - 2.9, 0.5, true], ['pl7', HPK - 4.1, 0.85, false]]) L.put(n, x, bankY(x) - h * 0.35, h, { root: 0.06, leaf: n === 'pl8' ? 0 : -0.3, flip: f });
    // (and on the bank's face below its peak, a mossy stone and a tuft, so the mirrored halves never read as a pattern)
    for (const [n, dy, h, f] of [['pl10', 1.45, 0.95, false], ['pl6', 2.45, 0.8, true]]) L.put(n, HPK + 0.11, HTOP - dy, h, { root: 0.04, leaf: n === 'pl10' ? 0 : -0.3, flip: f, contact: n === 'pl10' ? 0.7 : 0 });
    for (let x = 128; x < TOB0 - 2; x += 5 + r2() * 6) { const n = ['fg1', 'fg5', 'pl1', 'pl3'][(r2() * 4) | 0], h = 0.9 + r2() * 0.7; L.put(n, x, nearH(x) - h * 0.2, h, { root: 0.06, leaf: -0.3, flip: r2() < 0.5 }); } }
  // ---- held things: the hawthorn skewer, the kite in the camper's hands, the cane in Moss's mouth
  const HELD = W.layer(0.2, { cap: 6, dynamic: true, page: 3 });
  // (gripped on its stick just under the first haw: (35, 250) of the 218 x 308 painting)
  const skewer = HELD.put('bt03', 0, -99, 0.34 * 308 / 372, { ax: 0.16, ay: 0.19, alpha: 0 });
  const HELD6 = W.layer(0.2, { cap: 4, dynamic: true, page: 6 });
  const mossCane = HELD6.put('bt26', 0, -99, caneH(1.1), { ax: 0.5, ay: 0.5, alpha: 0 });
  // the leaf that lands on Moss's nose on the ride
  const LEAFL = W.layer(0.25, { cap: 2, dynamic: true });
  const noseLeaf = LEAFL.put('bt5', 0, -99, 0.16, { ax: 0.5, ay: 0.5, alpha: 0 });
  // leaves blown along by the sled, and falling in the forest
  const LV = new Pool(W, 0.3, 60, 'bt5r', 0, 5);

  // ================================================================ near things: low branches and bamboo passing close to the lens
  { const L = W.layer(4.2, { cap: 60, page: 2 }), r2 = PT.rng(91); for (let x = 26; x < 116; x += 8 + r2() * 7) { const n = ['tr0c', 'tr2c', 'tr3c', 'tr5c', 'tr8c'][(r2() * 5) | 0], h = 5 + r2() * 3; L.put(n, x, Math.min(TERR(x) - 4.4, GY(x - 2) - FOOT - 1.2 - h) - 3, h + 3, { flip: r2() < 0.5, leaf: 0.35, bright: 0.78 }); } }
  { const L = W.layer(3.2, { cap: 40, page: 5 }), r2 = PT.rng(93);
    // (their crowns pass just under the run, the riders always clear above them)
    for (let x = 244; x < 386; x += 5 + r2() * 7) { if (x > CRESTX - 8 && x < CRESTX + 11) continue; const n = ['tr0r', 'tr1r', 'tr3r', 'tr5r', 'tr6r', 'tr8r'][(r2() * 6) | 0], h = 4.5 + r2() * 2.5; L.put(n, x, Math.min(TRK(x - 3), TRK(x + 3)) - 1.6 - h * 0.98, h, { flip: r2() < 0.5, leaf: 0.4, bright: 0.72 }); }
  }
  // the swoop's ceiling: branches hanging low over the riders (their bottoms clear the riders' heads), and big near trunks either side
  { const L = W.layer(1.4, { cap: 40, page: 5 }), r2 = PT.rng(99); for (let x = SWX0; x < CRESTX - 9; x += 1.9 + r2() * 1.1) { const n = r2() < 0.55 ? 'fg0r' : 'fg2r', h = 2.8 + r2() * 0.8; L.put(n, x, Math.max(TRK(x - 1.5), TRK(x + 1.5)) + 2.3 + h, h, { ay: 1, flip: r2() < 0.5, leaf: -0.5, bright: 0.74 + r2() * 0.1 }); } }
  // leaves whipping past the lens
  const LVN = new Pool(W, 4.0, 30, 'bt5', 0);
  // (no near culms across the grove: over the walkers the engine thins them, and they read as ghosts)
  { const L = W.layer(2.2, { cap: 20 }), r2 = PT.rng(97); for (let x = -12; x < 26; x += 6 + r2() * 6) { if (abs(x - BOARD) < 4) continue; L.put(r2() < 0.5 ? 'fg1' : 'fg5', x, -0.9, 1.4 + r2() * 0.5, { flip: r2() < 0.5, leaf: -0.35, bright: 0.72 }); } }

  // ---- fades by where the camera is: the far strips leave as the run drops (one sky over it), the grove comes in as it arrives
  const fadeSet = (Ls, Ms) => ({ Ls, a: Ls.map((L) => Array.from({ length: L.s.n }, (_, i) => L.s.aLook[i * 4 + 2])), Ms, ma: Ms.map((m) => m.u.uA.value), k: -1 });
  const FADES = [fadeSet(FAR, FARM), fadeSet(GRV, GRVM), fadeSet([RFL, RFC], [RFM])];
  const fadeTo = (F, k) => { if (abs(k - F.k) < 0.01 && !(k === 0 && F.k !== 0) && !(k === 1 && F.k !== 1)) return; F.k = k; F.Ls.forEach((L, j) => { for (let i = 0; i < L.s.n; i++) L.s.look(i, F.a[j][i] * k); L.s.mesh.visible = k > 0.001; }); F.Ms.forEach((m, j) => { m.u.uA.value = F.ma[j] * k; m.mesh.visible = k > 0.001; }); };
  // ================================================================ the rides and the moments
  const C = { gx: BWX, v: 0, th: 0, om: 0, a: 0, bar: 1, barT: 1, last: BWX, hid: false };
  const T = { x: TOB0 + SLDX, v: 0, roll: 0, a: 0 };
  // (the camper's lantern, hung on the sled's nose, lights the pair warm: they stand clear of the red maples)
  const sledLt = W.light(TOB0, W0, 0.7, [1, 0.74, 0.42], 0, 2.6, 0.06);
  const H = {};
  // (on the sled the controls hint changes to the sled's keys; back on foot it changes back)
  const setPh = (p) => { ST.ph = p; if (p >= 6) W.ctlHint = true; };
  const sfx = (n, o) => { try { audio.sfx(n, o); } catch (e) { /* not ready */ } };
  // phases: 0 the valley, 1 boarding the chair, 2 riding, 3 stepping off, 4 the Wall, 5 into the sled, 6 the run, 7 out of the sled, 8 the grove
  const init = (S) => {
    // (a jump along the road, tests and the chapter menu: start again from where we landed)
    if (H.init && abs(S.px - (H.lpx === undefined ? S.px : H.lpx)) > 4) { H.init = false; ST.ph = 0; W.camIn = null; DG.hop = -1; W.ctlHint = true; C.hid = false; C.gx = C.last = BWX; H.out = H.mossOut = H.mossIn = H.off = H.mossOff = 0; if (typeof SLF !== 'undefined') { SLF.s.look(slFi, 1); for (const i of trfEnd) TRF.s.look(i, 1); } }
    H.lpx = S.px;
    if (H.init) return; H.init = true;
    if (S.px >= TOB1) { setPh(8); H.lit = { t: 99 }; litAll(); }
    else if (S.px >= TOB0 - 0.2) { setPh(6); T.x = S.px + SLDX; T.v = 4; W.camIn = { sit: true, speed: 0 }; H.lit = { t: 99 }; litAll(); }
    else if (S.px >= UNL) { setPh(4); C.gx = C.last = GX1 + 0.6; C.hid = false; if (S.px > LOWLX + 3) { H.lit = { t: 99 }; litAll(); } }
    else if (S.px > BOARD + 0.5) { setPh(2); C.gx = S.px - SEATDX; C.last = C.gx; C.v = 2.4; C.bar = C.barT = 0; H.sat = 1; H.mossUp = 1; W.camIn = { sit: true, bench: SEATH, speed: 0 }; }
  };
  // the chair and the sled drive the walker
  W.drive = (S, Wd, dt, want) => {
    init(S);
    if (ST.ph === 2) {
      const gx = S.px - SEATDX; let tv = gx < GX0 + 3 ? 1.4 : gx < GX1 - 7 ? 2.7 : Math.max(0.55, 2.7 * (GX1 - gx) / 7);
      if (gx >= GX1 - 0.02) tv = 0.55;
      C.v = lerp(C.v, tv, ease(dt, tv > C.v ? 0.6 : 1.2)); S.vel = C.v; S.facing = 1;
      return true;
    }
    if (ST.ph === 1 || ST.ph === 3 && !H.off) { S.vel = 0; S.facing = 1; return true; }
    if (ST.ph === 5) { S.vel = 0; S.facing = 1; return true; }
    if (ST.ph === 6) {
      const a = Math.atan(TRKs(T.x)), slope = -sin(a);
      // gravity down the run, air and wheels slowing it; held ← brakes, held → lets it run on; never stalls, never faster than ~7.5 m/s
      let acc = 9.8 * slope * 0.62 - 0.014 * T.v * T.v - 0.25;
      if (want < 0) acc -= Math.min(4.5, 0.5 * Math.max(0, 9.8 * slope * 0.62) + 0.3); else if (want > 0) acc += 0.6;
      const ux = T.x;
      if (ux > TOB1 - 16) acc = Math.min(acc, -(T.v * T.v) / (2 * Math.max(0.4, TOB1 + SLDX - ux)) - 0.1);   // the brake section at the bottom
      // (the brake keeps a creep until the very end, then the sled is set on its stop: every input, or none, finishes the run)
      // (in the brake section a floor of 2.2 m/s until the last 1.5 m: braking never leaves it crawling)
      const dEnd = TOB1 + SLDX - ux;
      T.v = clamp(T.v + acc * dt, ux > TOB1 - 16 ? (dEnd > 1.5 ? 2.2 : dEnd > 0.005 ? 0.35 : 0) : 4.2, 8.6);
      if (ux > TOB1 + SLDX - 0.6 && T.v < 0.45) { T.v = 0; S.px = TOB1; T.x = TOB1 + SLDX; }
      if (ux >= TOB1 + SLDX - 0.03) T.v = 0;
      S.vel = T.v * cos(a); S.facing = 1; ST.vrun = T.v; ST.vdown = lerp(ST.vdown || 0, Math.max(0, -T.v * sin(a)), ease(dt, 2));
      return true;
    }
    if (ST.ph === 7 && !H.out) { S.vel = 0; S.facing = 1; return true; }
    return false;
  };
  W.bar = (S, nx) => {
    init(S);
    if (ST.ph === 0) return Math.min(nx, BOARD);
    if (ST.ph === 1) return BOARD;
    if (ST.ph === 2) return Math.min(nx, UNL);
    if (ST.ph === 3) return H.off ? Math.max(nx, UNL) : UNL;
    if (ST.ph === 4) return clamp(nx, UNL + 0.5, TOB0 - 0.25);
    if (ST.ph === 5) return TOB0;
    if (ST.ph === 6) return Math.min(nx, TOB1);
    if (ST.ph === 7) return H.out ? Math.max(nx, TOB1) : TOB1;
    return Math.max(nx, TOB1 + 1);
  };
  // ---- the interactions
  W.interact({ x: BOARD, r: 1.6, hint: 'take the chairlift', y: 3.0, when: () => ST.ph === 0, onAct: (S) => { setPh(1); H.bt = 0; S.busy = 0; C.gx = Math.max(C.gx, BWX); C.v = 1.3; C.bar = C.barT = 1; notice(S, BOARD - 3, 1.5, 0); } });
  const waveAct = W.interact({ x: () => (ST.S ? ST.S.px : 0), r: 99, hint: 'wave', y: 99, when: () => ST.ph === 2 && H.famNear && !H.waved, onAct: (S) => { H.waved = true; H.waveT = 2.6; sfx('ch_cheer', { g: 1.7, lp: 2600 }); try { audio.musicDuck && audio.musicDuck(0.72, 0.8); } catch (e) { /* not ready */ } S.dogBark = true; } });
  W.interact({ x: SNAGX - 0.35, r: 1.2, hint: 'free the kite', y: snagY() + 1.5, when: () => kite.st === 2, onAct: (S) => { kite.st = 3; kite.t = 0; touch(S, SNAGX, { busy: 1.6, reach: 0 }); } });
  W.interact({ x: SELLX - 0.1, r: 0.75, hint: 'buy a candied hawthorn', when: () => ST.ph === 4 && !H.haw, onAct: (S) => { H.haw = { t: 0 }; touch(S, SELLP, { busy: 1.3, reach: 1.1 }); } });
  W.interact({ x: LOWLX, r: 1.6, hint: 'light it with Grandpa’s lantern', y: lowY + 0.5, when: () => ST.ph === 4 && H.old === 3 && !H.lit, onAct: (S) => { H.lit = { t: 0, mine: true }; S.busy = 2.2; S.busyX = LOWLX; S.facing = 1; } });
  W.interact({ x: TOB0, r: 1.4, hint: 'ride the toboggan', y: wallG(TOB0) + 2.6, when: () => ST.ph === 4, onAct: (S) => { setPh(5); H.sb = 0; S.px = TOB0; S.vel = 0; } });
  W.interact({ x: () => keeperX() - 0.9, r: 1.9, hint: 'help with the bamboo', when: () => ST.ph === 8 && H.kp === 2, onAct: (S) => { H.kp = 3; H.kt = 0; touch(S, keeperX() - 1.2, { busy: 3.0, reach: 0.8, kneel: 2.95 }); } });
  W.interact({ x: () => (cubP.a > 0 ? cubP.x : cub.x) - 1.2, r: 2.2, hint: 'let Moss say hello', when: () => ST.ph === 8 && H.cub === 4, onAct: (S) => { H.cub = 5; H.ct = 0; } });
  // in a seat, space gives Moss a scratch instead of a pet on the ground
  W.interact({ x: () => (ST.S ? ST.S.px : 0), r: 99, when: () => (ST.ph === 2 || ST.ph === 6) && !(H.waveT > 0), once: false, again: 1.8, onAct: (S) => { S.reachT = 1.0; notice(S, S.px + 0.5, 1.4, 0); H.scratch = 1.4; S.dogBark = ST.ph === 6; } });

  // ================================================================ Moss in his seats and his moments
  const mvDog = (d, tx, dt, sp, tz) => { const dx = tx - d.x, ad = abs(dx); if (tz !== undefined) d.z = lerp(d.z, tz, ease(dt, 4));
    if (ad < 0.06) { d.speed=(window.__nexoraSpeedMul?__nexoraSpeedMul(d.animSpeed = lerp(d.speed || 0, 0, ease(dt, 10))):(d.animSpeed = lerp(d.speed || 0, 0, ease(dt, 10)))); return true; }
    const v = Math.min(sp, Math.sqrt(2 * 4 * ad) + 0.25); d.speed=(window.__nexoraSpeedMul?__nexoraSpeedMul(d.animSpeed = lerp(d.speed || 0, v, ease(dt, 8))):(d.animSpeed = lerp(d.speed || 0, v, ease(dt, 8)))); d.facing = dx > 0 ? 1 : -1; d.x += Math.sign(dx) * Math.min(ad, d.speed * dt); return false; };
  const DG = { hop: -1, x0: 0, y0: 0, x1: 0, y1: 0, ht: 0.35, dur: 0.5 };
  const hop = (S, d, x1, y1, ht = 0.35, dur = 0.5) => { DG.hop = 0; DG.x0 = d.x; DG.y0 = d.y; DG.x1 = x1; DG.y1 = y1; DG.ht = ht; DG.dur = dur; S.dogJump = true; };
  // the lap, on the chair (from the walker's place): his hind paws on the thighs, his front paws on the knees
  // (r22, owner: his front paw stood past the cushion's end: he sits 12 cm further back and 2 cm higher, front paws on the cushion)
  const LAPX = 0.22, LAPY = SEATH - 0.03;
  // in the sled: sitting low in the well between the camper's knees
  W.dogCtl = (S, d, dt) => {
    d.lie = false; d.sniff = false;
    if (DG.hop >= 0) {
      DG.hop = Math.min(1, DG.hop + dt / DG.dur); const u = sm(DG.hop);
      d.x = lerp(DG.x0, DG.x1, u); d.y = lerp(DG.y0, DG.y1, u) + sin(PI * DG.hop) * DG.ht; d.speed=(window.__nexoraSpeedMul?__nexoraSpeedMul(d.animSpeed = 0):(d.animSpeed = 0)); d.sit = false; d.facing = DG.x1 >= DG.x0 ? 1 : -1;
      if (DG.hop >= 1) DG.hop = -1;
      return true;
    }
    if (ST.ph === 0 && S.px > BOARD - 6) { const done = mvDog(d, BOARD + 0.9, dt, 3, 0.15); d.y = g(d.x); d.sit = done && d.speed < 0.2; if (done) d.facing = -1; d.wag = 0.6; return true; }
    if (ST.ph === 1) {
      if (!H.sat) { mvDog(d, BOARD + 0.9, dt, 2, 0.15); d.y = 0; d.sit = true; d.facing = -1; d.wag = 0.8; d.alert = true; return true; }
      if (!H.mossUp && H.bt - H.sat > 0.35) { H.mossUp = 1; hop(S, d, S.px + LAPX, S.py + LAPY, 0.45, 0.55); return true; }
      if (H.mossUp) { d.x = S.px + LAPX; d.y = S.py + LAPY; d.z = 0.08; d.sit = true; d.facing = 1; d.speed=(window.__nexoraSpeedMul?__nexoraSpeedMul(d.animSpeed = 0):(d.animSpeed = 0)); d.wag = 0.8; return true; }
      d.y = 0; d.sit = true; return true;
    }
    if (ST.ph === 2 || (ST.ph === 3 && !H.mossOff)) {
      if (ST.ph === 3 && H.bt > 1.0) { H.mossOff = 1; hop(S, d, UNL + 1.3, wallG(UNL + 1.3), 0.3, 0.55); return true; }
      d.x = S.px + LAPX; d.y = S.py + LAPY; d.z = 0.08; d.sit = true; d.facing = 1; d.speed=(window.__nexoraSpeedMul?__nexoraSpeedMul(d.animSpeed = 0):(d.animSpeed = 0));
      d.alert = ST.wide > 0.3 || H.leaf === 1; d.wag = H.waved && H.waveT > 0 ? 1 : 0.45; d.pant = ST.wide > 0.3;
      return true;
    }
    if (ST.ph === 3) { d.y = g(d.x); d.sit = true; d.wag = 0.8; return true; }
    // the kite: Moss sits and watches it go back up
    // the hawthorn: Moss sits and begs
    if (H.haw && H.haw.t < 6) { const done = mvDog(d, S.px - 0.85, dt, 2.2, 0.35); d.y = g(d.x); d.sit = done; d.facing = 1; d.alert = done; d.wag = 0.9; return true; }
    if (ST.ph === 5) {
      if (H.sb < 0.9) { mvDog(d, TOB0 + 1.6, dt, 2.2, 0.2); d.y = wallG(d.x); d.sit = true; d.facing = -1; return true; }
      if (!H.mossIn) { H.mossIn = 1; hop(S, d, S.px + MOSSDX, sledY(S) + MOSSDY, 0.4, 0.5); return true; }
      d.x = S.px + MOSSDX; d.y = sledY(S) + MOSSDY; d.z = 0.08; d.sit = true; d.facing = 1; d.speed=(window.__nexoraSpeedMul?__nexoraSpeedMul(d.animSpeed = 0):(d.animSpeed = 0)); d.wag = 0.9; return true;
    }
    if (ST.ph === 6 || (ST.ph === 7 && !H.mossOut)) {
      if (ST.ph === 7 && H.xt > 0.8) { H.mossOut = 1; hop(S, d, TOB1 + 1.5, groveG(TOB1 + 1.5), 0.5, 0.6); return true; }
      d.x = S.px + MOSSDX; d.y = sledY(S) + MOSSDY; d.z = 0.08; d.sit = true; d.facing = 1; d.speed=(window.__nexoraSpeedMul?__nexoraSpeedMul(d.animSpeed = 0):(d.animSpeed = 0));
      d.alert = T.v > 3; d.pant = T.v > 4; d.wag = T.v > 2 ? 1 : 0.6; return true;
    }
    if (ST.ph === 7) { d.y = g(d.x); d.sit = true; d.wag = 0.8; return true; }
    // the cub: Moss trots over, they sniff noses, they play, the cub follows him
    // (while the cub rolls off and waves, Moss stays by it, not off ahead)
    if (H.cub >= 2 && H.cub <= 4 && abs(S.px - d.x) < 9) { const done = mvDog(d, PANDAX - 3.3, dt, 2.2, -0.3); d.y = g(d.x); d.sit = done && d.speed < 0.2; if (done) d.facing = 1; d.alert = true; d.wag = 0.9; return true; }
    if (H.cub === 5 && abs(S.px - d.x) < 7) {
      const t = H.ct;
      if (t < 1.4) { mvDog(d, cub.x - 0.8, dt, 2.4, -0.3); d.y = g(d.x); d.sit = false; d.alert = true; d.wag = 0.9; d.sniff = t > 1.0; return true; }
      if (t < 2.6) { d.y = g(d.x); d.sniff = true; d.wag = 1; d.facing = 1; return true; }
      if (t < 4.2) { d.y = g(d.x); d.wag = 1; d.facing = 1; if (t - dt < 2.7 && t >= 2.7) S.dogPlayT = 1.2; return true; }
      if (t < 8.5) { const tx = cub.x - 0.85 + sin((t - 4.2) * 1.6) * 0.9; mvDog(d, Math.min(tx, PLATX - 2.2), dt, 2.6, -0.3); d.y = g(d.x); d.sit = false; d.wag = 1; d.pant = true; return true; }
      return false;
    }
    // the bamboo: Moss carries a cane to the platform
    if (H.kp === 3 && H.kt > 1.0 && H.kt < 5.6 && !H.self && abs(S.px - d.x) < 7) { const t = H.kt; if (t < 2.2) { mvDog(d, H.caneX, dt, 2.2, 0.25); d.y = g(d.x); d.sniff = t > 1.8; return true; } mvDog(d, PLATX - 0.9, dt, 2.0, 0.25); d.y = g(d.x); d.wag = 1; return true; }
    // the shoot: Moss sits back left of the camper so the keeper's hand and the cub's mouth stay clear
    if (H.cub === 6 && H.kt < 11 && abs(S.px - d.x) < 9) { const done = mvDog(d, keeper.x - 2.7, dt, 2.2, -0.3); d.y = g(d.x); d.sit = done && d.speed < 0.2; if (done) d.facing = 1; d.alert = true; d.wag = 0.8; return true; }
    return false;
  };
  const sledY = (S) => TRK(T.x) + 0.0;

  // ================================================================ the lantern cascade
  function litAll() { for (const o of lamps) { o.k = 1; o.at = 0; o.on = true; } for (const o of farLamps) { o.k = 1; o.at = 0; } for (const o of rfLamps) o.k = 1; H.towLit = 1; }
  const keeperX = () => keeper.x;

  // ================================================================ every frame
  const SND = {};
  W.dbgChina = () => ({ C, T, H, ST, lamps, farLamps, bdl, skyL });
  const rot2 = (x, y, a) => [x * cos(a) - y * sin(a), x * sin(a) + y * cos(a)];
  let gust = 0, gustT = 4;
  W.ticks.push((S, dt, TT0) => {
    const Tm = TT0; ST.S = S; W.S = S;
    // (the walkway is a floor plane: once the sled drops below it the camera would see its underside end in a straight line, so it goes)
    walk.mesh.visible = walkBack.mesh.visible = !(ST.ph >= 6 && S.camX > TOB0 + 4.5); W.dbgWalk = walk;
    const farK = 1 - sstep(TOB0 + 4, TOB0 + 18, S.camX); fadeTo(FADES[0], farK); if (farK > 0.001) hzLift(S.camGY);
    ST.rfK = sstep(TOB0 + 6, TOB0 + 20, S.camX) * (1 - sstep(360, 372, S.camX)); fadeTo(FADES[2], ST.rfK); if (ST.rfK > 0.001) rfLift(S.camGY);
    // (on the run the painted sky rides up a little so its setting sun stands above the far Wall's ridge, never behind its misty body)
    { const vo = lerp(-0.04, -0.16, ST.rfK); if (abs(vo - bd.u.uVo.value) > 0.0005) { bd.u.uVo.value = vo; bd.o.vo = vo; } }
    // (the grove's far bamboo comes in while the run is inside the bamboo's edge: the dense stand by the track hides the change)
    fadeTo(FADES[1], sstep(368, 381, S.camX));
    init(S);
    // ---------------- the chair
    if (ST.ph === 1) {
      H.bt += dt; S.vel = 0; S.facing = 1;
      C.gx += C.v * dt;
      const seatAt = GX0 - 0.05;
      if (!H.sat && C.gx >= seatAt) { H.sat = H.bt; sfx('ch_board', { g: 3.1 }); try { audio.musicDuck && audio.musicDuck(0.6, 1.2); } catch (e) { /* not ready */ } }
      if (H.sat) W.camIn = { sit: true, bench: SEATH, speed: 0 };
      if (H.sat && H.bt - H.sat > 1.0 && C.barT > 0) { C.barT = 0; sfx('ch_bar', { g: 0.5 }); }
      if (H.sat && H.bt - H.sat > 1.9) { setPh(2); C.v = 1.3; }
      // (until the chair's seat reaches the walker, the chair runs on its own; once it has, the walker rides it)
      if (H.sat) C.gx = Math.min(C.gx, S.px - SEATDX + 0.0), S.px = Math.max(S.px, C.gx + SEATDX);
    }
    if (ST.ph === 2) {
      C.gx = S.px - SEATDX; W.camIn = Object.assign({ sit: true, bench: SEATH, speed: 0 }, H.waveT > 0 ? { wave: true } : null);
      if (C.gx >= GX1 - 0.02) { setPh(3); H.bt = 0; C.barT = 1; sfx('ch_bar', { g: 0.5 }); }
    }
    if (ST.ph === 3) {
      H.bt += dt;
      if (!H.off) { C.gx = S.px - SEATDX; W.camIn = { sit: true, bench: SEATH, speed: 0 }; }
      if (!H.off && H.bt > 1.3) { H.off = 1; W.camIn = null; S.px = UNL; }
      if (H.off) { C.gx = Math.min(C.gx + 0.55 * dt, GX1 + 0.6); if (S.px > UNL + 1.8 && H.mossOff) setPh(4); }
    }
    // (r15: once the riders are off, the chair rolls a little on and stays parked at the top station, in sight, never vanishing)
    if (ST.ph >= 4 && !C.hid) C.gx = Math.min(C.gx + 0.55 * dt, GX1 + 0.6);
    C.fade = C.hid ? 0 : 1;
    // (r16: leaves drift past the chair on the way up)
    if (ST.ph === 2 && Math.random() < dt * 2.2) LV.emit(S.camX + rnd(-2, 12), (S.camGY || 0) + rnd(1, 7), { n: 1, name: Math.random() < 0.5 ? 'bt5r' : 'bt6r', spread: 1, vx: -0.9, vs: 0.6, up: 0.05, grav: -0.35, size: 0.16 + Math.random() * 0.14, life: 3.2, spin: 3, wob: 0.6, drag: 0.1 });
    C.bar = lerp(C.bar, C.barT, ease(dt, 3.2));
    // the swing on the hanger, the bounce over the towers
    {
      const gx = C.gx;
      for (const px of TOWX.slice(1)) if ((C.last - px) * (gx - px) <= 0 && C.last !== gx) { C.om += 0.05; if (ST.ph === 2) sfx('ch_tower', { g: 0.55 }); }
      const wind = (ST.ph === 2 ? 0.01 : 0.003) * (sin(Tm * 0.57) + 0.6 * sin(Tm * 1.37 + 1));
      const acc = (C.v - (C.lv || 0)) / Math.max(dt, 1e-3); C.lv = C.v;
      const st = Math.min(dt, 0.033);
      C.om += (-3.2 * C.th - 0.5 * C.om - 0.06 * clamp(acc, -3, 3) + wind) * st; C.th += C.om * st;
      C.last = gx;
      const gy = GY(gx), th = C.th, P = (lx, ly) => { const [rx, ry] = rot2(lx, ly, th); return [gx + rx, gy + ry]; };
      const vis = C.fade;
      CHB.s.move(chBi, gx, gy, 0); CHB.s.rot(chBi, th); CHB.s.look(chBi, vis);
      // the safety bar turns up about its hinge behind the seat
      let hp;try{__nexoraSrc.reg('god',function(){return hp;},function(v){hp=/*nexora*/v;},'hp');}catch(e){}hp=P((BARPIV[0] - GPX) / PXC, -(BARPIV[1] - GPY) / PXC);
      CHF.s.move(chFi, hp[0], hp[1], 0); CHF.s.rot(chFi, th + 1.75 * sm(C.bar)); CHF.s.look(chFi, vis);
      // the riders, moved with the chair (the seat, its swing)
      if ((ST.ph === 1 && H.sat) || ST.ph === 2 || (ST.ph === 3 && !H.off)) {
        const [cx, cy] = P(S.px - gx, (S.py) - gy);
        W.camperS.move(0, cx, cy, 0); W.camperS.rot(0, th);
        const d = S.dog, [dx, dy] = P(d.x - gx, d.y - gy);
        for (const s of [W.dogBack, W.dogFront]) { s.move(0, dx, dy); s.rot(0, th); }
        W.dogFront.look(0, 1, 1); W.dogBack.look(0, 0, 1);
        W.shadows.s.look(0, 0); W.shadows.s.look(1, DG.hop >= 0 ? 0.3 : 0);
      }
      // the chairs going up with ours, empty
      for (const u of ups) { const x = gx + u.off; if (x < GX0 - 2 || x > GX1 + 2 || ST.ph >= 4) { UPL.s.move(u.i, 0, -99); continue; } UPL.s.move(u.i, x, GY(x)); UPL.s.rot(u.i, 0.03 * sin(Tm * 0.8 + u.off)); }
      // the chairs coming down the far line: they come into view, the boy waves, the magpie rides its bar
      const meet = 64;
      H.famNear = false;
      for (const c of dn) {
        const fx = 2 * meet - gx + c.off, gyb = GYB(fx);
        if (ST.ph < 1 || ST.ph > 3 || fx < BWX + 1.5 || fx > GX1 + 3) { for (const i of c.ids) DN.s.move(i, 0, -99); DN.s.move(c.pole, 0, -99); continue; }
        if (c.fam) { const rel = fx - gx; const pp = W.gfx.project(fx, gyb - 1.2, zDn(fx)); H.famNear = rel > -4 && rel < 18 && pp[0] > 0.12 && pp[0] < 0.88; if (!H.famHi && rel < 16) { H.famHi = 1; sfx('ch_cheer', { g: 0.2, lp: 1800, rate: 1.1 }); } c.want = H.waved && H.waveT > -1.5 ? 1 : 0; if (!H.waved && rel < -1 && !H.autoWave) { H.autoWave = 1; H.waveT = 2.2; } }
        if (c.want !== undefined && c.want !== c.cur) { if (c.u >= 1) c.u = 0; c.cur = c.want; }
        if (c.u < 1) { c.u = Math.min(1, c.u + dt / 0.26); if (c.u >= 0.45 && c.vis !== c.cur) { DN.s.look(c.ids[c.vis], 0); c.vis = c.cur; } }
        const dip = c.u < 1 ? sin(PI * c.u) : 0;
        // the painted hanger stops short: a length of pole up to the cable
        const top = gyb - DNH * 0.02, sw = 0.03 * sin(Tm * 0.9 + c.off);
        c.ids.forEach((i, k) => { DN.s.move(i, fx, gyb, zDn(fx)); DN.s.rot(i, sw); DN.s.look(i, k === c.vis ? 1 : 0); DN.s.size(i, DNH * F(c.n[k]).aspect * (1 + 0.02 * dip), DNH * (1 - 0.04 * dip)); });
      }
      if (H.waveT !== undefined) H.waveT -= dt;
      waveAct.y = GY(gx) + 0.6;
    }
    // the moment the Wall comes into view: the camera pulls back as the chair clears the last trees
    ST.wide = lerp(ST.wide, ST.ph === 2 && C.gx > GX1 - 24 && C.gx < GX1 - 5 ? 1 : 0, ease(dt, 0.7));
    // in close for the leaf on Moss's nose
    { const want = ST.ph === 2 && (H.leaf === 1 || (H.leaf === 2 && H.lt < 2.5)) ? 1 : 0; ST.push = lerp(ST.push, want, ease(dt, want ? 1.0 : 0.8)); }
    // ---- the leaf on Moss's nose (on the ride, over the second span)
    if (ST.ph === 2 && !H.leaf && C.gx > 54) { H.leaf = 0.5; H.lt = 0; }
    if (H.leaf) {
      H.lt += dt; const d = S.dog, dm = W.dog, mo = dm && dm.mouth ? dm.mouth : [0.38, 0.42];
      const nose = [d.x + (mo[0] + 0.05) * d.facing, d.y + mo[1] + 0.06];
      if (H.leaf === 0.5) { const u = clamp(H.lt / 3.2, 0, 1); const x = lerp(nose[0] + 2.5, nose[0], sm(u)) + sin(H.lt * 3.1) * 0.35 * (1 - u), y = lerp(nose[1] + 3.2, nose[1], u) + sin(H.lt * 2.2) * 0.1 * (1 - u);
        LEAFL.s.move(noseLeaf, x, y); LEAFL.s.rot(noseLeaf, sin(H.lt * 2.6) * 0.8 * (1 - u) + 0.4); LEAFL.s.look(noseLeaf, sstep(0, 0.4, H.lt)); if (u >= 1) { H.leaf = 1; H.lt = 0; } }
      else if (H.leaf === 1) { LEAFL.s.move(noseLeaf, nose[0], nose[1]); LEAFL.s.rot(noseLeaf, 0.4 + 0.05 * sin(H.lt * 9)); notice(S, d.x + 0.4, 0.3, 0); if (H.lt > 2.2) { H.leaf = 2; H.lt = 0; sfx('ch_sneeze', { g: 0.7 }); S.dogShake = true; } }
      else if (H.leaf === 2) { const u = clamp(H.lt / 2.4, 0, 1); LEAFL.s.move(noseLeaf, nose[0] + u * 1.6 + 0.4 * sin(H.lt * 4), nose[1] + sin(PI * u) * 0.9 - u * 1.4); LEAFL.s.rot(noseLeaf, H.lt * 6); LEAFL.s.look(noseLeaf, 1 - sstep(0.7, 1, u)); if (u >= 1) H.leaf = 3; }
    }
    if (H.scratch > 0) { H.scratch -= dt; W.dogIn = { alert: false, lookAt: -0.8 }; if (H.scratch <= 0) W.dogIn = null; }
    // ---------------- the Wall
    // the kite: it flies on the wind over the battlement; as we come, a gust drops it onto a merlon and the string snags
    {
      kite.t += dt; const bx = boy.x + 0.25, by = boy.y + 1.05;
      let kx, ky, kr = 0;
      if (kite.st === 0 || kite.st === 4) {
        const k = kite.st === 4 ? sstep(0, 3, kite.t) : 1;
        kx = bx + 5.5 + 1.2 * sin(Tm * 0.43) + 0.4 * sin(Tm * 1.3); ky = by + 6.5 + 0.9 * sin(Tm * 0.61 + 1) + 0.3 * sin(Tm * 1.9);
        if (kite.st === 4) { kx = lerp(SNAGX, kx, k); ky = lerp(snagY() + 1.2, ky, k); }
        kr = 0.25 * sin(Tm * 1.1) - 0.15;
        if (kite.st === 0 && S.px > BOYX - 9 && ST.ph === 4) { kite.st = 1; kite.t = 0; sfx('ch_kite', { g: 1.2 }); try { audio.musicDuck && audio.musicDuck(0.6, 1.2); } catch (e) { /* not ready */ } gust = 1; }
      } else if (kite.st === 1) {   // the gust: it loops and drops onto the battlement
        const u = clamp(kite.t / 2.2, 0, 1); kx = lerp(bx + 5.5, SNAGX, sm(u)) + sin(u * 7) * 0.8 * (1 - u); ky = lerp(by + 6.5, snagY(), u * u) + sin(u * 5) * 0.6 * (1 - u); kr = u * 5.5;
        if (u >= 1) { kite.st = 2; kite.t = 0; notice(S, SNAGX, 3, 2); }
      } else if (kite.st === 2) { kx = SNAGX; ky = snagY(); kr = 0.4 + 0.08 * sin(Tm * 5) * gust; if (S.px > SNAGX + 6 && kite.t > 4) { kite.st = 3; kite.t = 0; kite.self = true; } }
      else if (kite.st === 3) {   // freed: up off the merlon in the camper's hand (or the father's), then let go into the wind
        const t = kite.t;
        if (!kite.self) { if (t < 0.9) W.camIn = { reachUp: 1 }; else if (t < 1.1) W.camIn = null; }
        const c = W.camper, hand = c && c.hand ? [S.px + c.hand[0] * S.facing, S.py + c.hand[1]] : [S.px + 0.2, S.py + 2.0];
        const hx = kite.self ? SNAGX : hand[0], hy = kite.self ? snagY() + 0.4 : Math.max(hand[1], snagY());
        kx = lerp(SNAGX, hx, sstep(0, 0.4, t)); ky = lerp(snagY(), hy, sstep(0, 0.4, t)); kr = 0.2;
        if (t > 1.0) { kite.st = 4; kite.t = 0; sfx('ch_kite', { g: 1.1, rate: 1.1 }); }
      }
      if (kite.st === 4 && kite.t > 0.6 && !H.cheer) { H.cheer = 1; sfx('ch_cheer', { g: 0.55 }); notice(S, boy.x, 3, 1.5); H.boyJoy = 0; }
      kite.x = kx; kite.y = ky;
      const kf = kite.st === 2 || (kite.st === 3 && kite.t < 0.5) ? 'kt63' : 'kt03';
      if (kite.f !== kf) { kite.f = kf; KL.s.frame(kite.i, F(kf)); KL.s.size(kite.i, 0.9 * asp(kf), 0.9); }
      KL.s.move(kite.i, kx, ky); KL.s.rot(kite.i, kr + 0.05 * sin(Tm * 7));
      KL.s.move(kiteTail, kx - 0.05, ky - 0.25); KL.s.rot(kiteTail, kr * 0.5 + 0.25 * sin(Tm * 3.3)); KL.s.look(kiteTail, kite.st === 2 ? 0.0 : 1);
      // the string: a slack curve from the boy's hands to the kite
      const sag = kite.st === 2 ? 0.9 : kite.st === 1 ? 1.4 : 0.35, n = kite.str.length;
      for (let k = 0; k < n; k++) { const u0 = k / n, u1 = (k + 1) / n, p = (u) => [lerp(bx, kx, u), lerp(by, ky, u) - sag * 4 * u * (1 - u) + 0.05 * sin(u * 9 - Tm * 4)]; const [x0, y0] = p(u0), [x1, y1] = p(u1);
        KL.s.move(kite.str[k], x0, y0); KL.s.rot(kite.str[k], Math.atan2(y1 - y0, x1 - x0)); KL.s.size(kite.str[k], Math.hypot(x1 - x0, y1 - y0) + 0.01, 0.016); }
      // the boy: flying, worried while it is stuck, a jump for joy when it flies again
      if (kite.st === 2 || (kite.st === 3)) boy.set('pa1'); else if (H.boyJoy !== undefined && H.boyJoy < 2.4) { H.boyJoy += dt; boy.set('pa2'); boy.move(BOYX, wallG(BOYX) + abs(sin(H.boyJoy * 6)) * 0.12 * (H.boyJoy < 1.8 ? 1 : 0)); } else { boy.set('pa0'); boy.move(BOYX, wallG(BOYX)); }
    }
    // the far kites dance on the wind, their strings slack down behind the battlement
    for (const k of farKites) { const kx = k.x + 1.4 * sin(Tm * 0.37 + k.ph) + 0.4 * sin(Tm * 1.2 + k.ph), ky = k.y + 0.9 * sin(Tm * 0.53 + k.ph * 2), ex = k.x - 6, ey = WALLY + 1.0;
      KF2.s.move(k.i, kx, ky); KF2.s.rot(k.i, 0.25 * sin(Tm * 0.9 + k.ph));
      for (let j = 0; j < k.str.length; j++) { const p = (u) => [lerp(kx, ex, u), lerp(ky, ey, u) - 2.2 * 4 * u * (1 - u)], [x0, y0] = p(j / k.str.length), [x1, y1] = p((j + 1) / k.str.length); KF2.s.move(k.str[j], x0, y0); KF2.s.rot(k.str[j], Math.atan2(y1 - y0, x1 - x0)); KF2.s.size(k.str[j], Math.hypot(x1 - x0, y1 - y0) + 0.01, 0.03); } }
    // the hawthorn seller: he calls out, holds one out, laughs as Moss begs
    {
      if (!H.sellCall && abs(S.px - SELLX) < 9 && ST.ph === 4) { H.sellCall = 1; sfx('ch_seller', { g: 0.95 }); }
      if (H.haw) {
        // (the hand's point is the wrist: the palm that grips the stick is a few cm further on)
        const t = (H.haw.t += dt), c = W.camper, hand = c && c.hand ? [S.px + (c.hand[0] + 0.06) * S.facing, S.py + c.hand[1] - 0.02] : [S.px - 0.25, S.py + 1.0];
        seller.set(t < 1.6 ? 'pa5' : t < 4.5 ? 'pa6' : 'pa4');
        const sh = [SELLP - 0.4, wallG(SELLP) + 1.1];
        const p = t < 0.8 ? sh : t < 1.15 ? [lerp(sh[0], hand[0], sstep(0.8, 1.15, t)), lerp(sh[1], hand[1], sstep(0.8, 1.15, t))] : hand;
        if (H.skF !== S.facing) { H.skF = S.facing; HELD.s.frame(skewer, F('bt03'), S.facing < 0); HELD.s.aSize[skewer * 4 + 2] = S.facing < 0 ? 0.84 : 0.16; HELD.s.at[1].needsUpdate = true; }
        HELD.s.move(skewer, p[0], p[1]); HELD.s.rot(skewer, 0.12 * S.facing); HELD.s.look(skewer, t < 6.5 ? 1 : 1 - sstep(6.5, 6.9, t));
        if (t > 2.2 && !H.crunch) { H.crunch = 1; sfx('ch_crunch', { g: 1.3 }); try { audio.musicDuck && audio.musicDuck(0.6, 1.2); } catch (e) { /* not ready */ } S.reachT = 0.8; }
        if (t > 2.0 && t < 2.1) { sfx('ch_oldlaugh', { g: 0.35, rate: 1.05 }); }
        if (t > 4.0 && !H.crunch2) { H.crunch2 = 1; sfx('ch_crunch', { g: 1.1, rate: 1.1 }); S.reachT = 0.8; }
        if (t > 7) { HELD.s.look(skewer, 0); }
      }
    }
    // the magpies on the battlement
    for (const b of pies) {
      const top = pieTop(b.x0);
      if (b.st === 0) { b.t += dt; MG.s.move(b.i, b.x0, top); if (b.t > 2 + (b.x0 % 3)) { b.t = 0; MG.s.frame(b.i, F(frac(Tm * 0.2 + b.x0) < 0.7 ? 'bd03' : 'bd13'), b.f < 0); } if (ST.ph === 4 && abs(S.px - b.x0) < 4) { b.st = 1; b.t = 0; sfx('ch_magpie', { g: 0.35 }); } }
      else if (b.st === 1) { b.t += dt; if (b.x1 === undefined) { perched.delete(b.x0); b.x1 = perch(b.x0 + 9); } const u = clamp(b.t / 2.4, 0, 1), x1 = b.x1, x = lerp(b.x0, x1, sm(u)), y = lerp(top, pieTop(x1), u) + sin(PI * u) * 1.6;
        MG.s.frame(b.i, F(u < 0.12 ? 'bd23' : u > 0.9 ? 'bd23' : frac(Tm * 6) < 0.5 ? 'bd33' : 'bd43'), false); MG.s.move(b.i, x, y); if (u >= 1) { b.st = 0; b.x0 = x1; b.x1 = undefined; b.t = 0; MG.s.frame(b.i, F('bd03'), false); } }
    }
    for (const s of swal) { const a = Tm * 0.35 + s.ph, x = S.camX + 6 + cos(a) * s.r, y = (S.camGY || WALLY) + 6 + sin(a * 1.7) * 1.6; SW.s.frame(s.i, F(frac(Tm * 5 + s.ph) < 0.5 ? 'bd63' : 'bd73'), -sin(a) < 0); SW.s.move(s.i, x, y); SW.s.look(s.i, ST.ph >= 2 && ST.ph <= 4 ? 1 : 0); }
    // ---- the old man, the sunset, the lanterns
    {
      if (H.old === undefined) H.old = 0;
      H.ot = (H.ot || 0) + dt;
      const oset = (n, clip) => { old.set(n); OM.clip = clip; };
      let lit = 0;   // the taper's flame (1 lit, 0 out); shown while the taper is up
      if (H.old === 0) {   // tai chi, slow, form to form
        const FORMS = ['om1', 'om2', 'om3', 'om4', 'om5', 'om4', 'om2'], k = Math.floor(Tm / 2.6) % FORMS.length;
        oset(FORMS[k], 'taichi');
        if (ST.ph === 4 && S.px > OLDX - 18) { H.old = 1; H.ot = 0; oset('om0', 'idle'); }
      } else if (H.old === 1) {   // he finishes his form, and bows to us
        if (H.ot > 0.9) oset('om6', 'bow'); if (H.ot > 1.0 && !H.bowSnd) { H.bowSnd = 1; notice(S, OLDX, 2, 0); }
        if (H.ot > 2.8) { H.old = 2; H.ot = 0; }
      } else if (H.old === 2) {   // the sun is going: he lifts his taper to the tower's lanterns; they come on; then the wind takes his flame
        oset(H.ot < 3.6 ? 'om7' : 'om0', H.ot < 3.6 ? 'raise' : 'idle'); lit = H.ot < 3.0 ? 1 : 0;
        if (H.ot > 1.2 && !H.towLit) { H.towLit = 1; H.towT = 0; sfx('ch_light', { g: 0.8 }); for (const o of lamps) if (o.kind === 'tow' && o.tow === towB) o.at = 0.01; }
        if (H.ot > 3.0 && !H.gutter) { H.gutter = 1; sfx('ch_oldlaugh', { g: 0.3, rate: 0.9 }); H.smokeT = 0; }
        if (H.ot > 3.8) { H.old = 3; H.ot = 0; notice(S, LOWLX, 3, 0); }
      } else if (H.old === 3) {   // his taper is out; he holds his hand out to the low lantern: go on. If we walk on, he relights and does it himself
        oset('om0', H.lit ? (H.lit.t > 1.6 && H.lit.t < 4 ? 'laugh' : H.lit.t > 2.0 && H.lit.t < 4.6 ? 'bow' : 'idle') : H.ot < 5 ? 'offer' : 'idle');
        if (!H.lit && (H.ot > 14 || S.px > LOWLX + 5)) { H.lit = { t: 0, mine: false }; }
        if (H.lit && !H.lit.mine && H.lit.t < 2.0) { oset('om7', 'raise'); lit = 1; }
      }
      // the smoke from his blown-out taper
      if (H.smokeT !== undefined && H.smokeT < 1.2) { H.smokeT += dt; if (frac(Tm * 10) < dt * 10 && OM.tip) W.puff(OM.tip[0], OM.tip[1], { n: 1, name: 'steam', size: 0.07, up: 0.45, grav: 0.05, life: 1.4, alpha: 0.3, z: OZ + 0.1, spread: 0.04 }); }
      // the 3D old man, his taper in his near hand
      if (OM.gd) {
        OM.gd.update({ dt, clip: OM.clip }); OM.gd.setWorld(OLDX, wallG(OLDX), OZ, 1);
        oSp.set(0, OM.gd.frame, OLDX, wallG(OLDX) + OF[2], OZ, OF[3] - OF[2], { ax: -OF[0] / (OF[1] - OF[0]), ay: 0, mode: 3, bright: (S.charBright || 1) * 0.8, alpha: 1 });
        const up = OM.clip === 'raise' ? OM.gd.w.raise || 0 : 0, h = OM.gd.hL, f = OM.gd.fL;
        // along the forearm, out past the hand, angled up and forward to the lanterns
        const ang = Math.atan2(h[1] - f[1], h[0] - f[0]) * 0.35 + (PI * 0.62) * 0.65;
        const nm = lit ? 'ln8' : 'ln8x'; if (OM.tn !== nm) { OM.tn = nm; OTL.s.frame(taper, F(nm)); }
        OTL.s.move(taper, OLDX + h[0] - 0.02, wallG(OLDX) + h[1] - 0.12); OTL.s.rot(taper, ang - 53.6 * PI / 180); OTL.s.look(taper, sstep(0.55, 0.9, up));
        const L = 1.5; OM.tip = [OLDX + h[0] - 0.02 + cos(ang) * L, wallG(OLDX) + h[1] - 0.12 + sin(ang) * L];
      }
      // tower A lights with the cascade; tower B as he lifts his taper
      if (H.towLit) { H.towT = (H.towT || 0) + dt; TWL.s.look(towB.l, sstep(0, 1.2, H.towT)); }
      if (H.lit) {
        const t = (H.lit.t += dt);
        if (H.lit.mine && t < 2.2) { S.lantern = true; W.camIn = t < 1.8 ? { reachUp: clamp(t / 0.5, 0, 1) } : null; notice(S, LOWLX, 0.3, 0); }
        else if (H.lit.mine && t < 2.4) { W.camIn = null; }
        if (t > (H.lit.mine ? 1.0 : 1.4) && lowG.at < 0) { lowG.at = 0.01; sfx('ch_light', { g: 0.76 }); }
        // the cascade: every lantern on the Wall from here outward, nearest first; then the far towers along the ridges
        if (t > (H.lit.mine ? 1.5 : 1.7) && !H.casc) { H.casc = 1; sfx('ch_lights', { g: 1.35, rev: 0.4 }); sfx('ch_gong', { g: 1.27, rev: 0.6, at: 0.5 });
          // (r17: the light travels in three readable waves: the near Wall first, then the ridges row by row behind it, then the far painted Wall)
          // (r19, owner: the whole sequence ~40% faster: wave 1 the tower and the near Wall over ~2 s, wave 2 the ridges from 2.05 s, wave 3 the
          // far painted Wall from 4.75 s (BDA0); the last light is on ~7.5 s after Grandpa's lantern, and the wide holds ~3 s more)
          for (const o of lamps) if (o.at < 0) o.at = 0.25 + Math.min(1.5, abs(o.x - LOWLX) / 41) + (o.kind === 'tow' ? 0.17 : 0) + Math.random() * 0.06;
          // (the far Wall's lights run off along the ridges, tower by tower, nearest first)
          for (const o of farLamps) { const row = o.L.z > -60 ? 0 : o.L.z > -95 ? 1 : o.L.z > -150 ? 2 : 3; o.at = 2.05 + row * 0.65 + Math.min(0.95, abs(o.x - LOWLX) / 68) + (o.tw ? 0 : 0.07) + Math.random() * 0.05; } H.towA = 1;
          try { audio.musicDuck && audio.musicDuck(0.72, 0.8); } catch (e) { /* not ready */ } }
        if (t > 2.2 && !H.olLaugh) { H.olLaugh = 1; sfx('ch_oldlaugh', { g: 0.4 }); }
        if (H.towA) { H.towAT = (H.towAT || 0) + dt; TWL.s.look(towA.l, sstep(0.58, 1.5, H.towAT)); TWL.s.look(towB.l, 1); TWR.s.look(towC.l, sstep(0.8, 1.75, H.towAT)); TWR.s.look(towD.l, sstep(1.15, 2.1, H.towAT)); }
        ST.lan = lerp(ST.lan, t > 1.4 && t < LANH && ST.ph === 4 ? 1 : 0, ease(dt, t < LANH ? 0.8 : 0.6));
      }
      for (const o of lamps) { if (o.at > 0) { o.at -= dt; if (o.at <= 0) { o.at = 0; o.on = true; } } if (o.on) o.k = Math.min(1, o.k + dt / 0.5);
        const fl = 0.86 + 0.14 * sin(Tm * 9.1 + o.x * 3) * sin(Tm * 4.3 + o.x);
        o.L.s.look(o.i, (o.kind === 'str' ? 0.42 : 0.34) * o.k * fl); o.L.s.look(o.i2, (o.kind === 'str' ? 0.7 : 0.5) * o.k * fl); if (o.strLit !== undefined) LNS.s.look(o.strLit, 0.55 * o.k); if (o.lan) { RWL.s.look(o.lan.l, o.k); RWL.s.look(o.lan.u, 1 - o.k); } }
      for (const o of farLamps) { if (o.at > 0) { o.at -= dt; if (o.at <= 0) o.at = 0; } if (o.at === 0) o.k = Math.min(1, o.k + dt / (o.tw ? 0.35 : 0.6));
        const fl = (0.85 + 0.15 * sin(Tm * 3 + o.x)) * farK * o.k, pop = o.tw ? 1 + 0.6 * Math.max(0, 1 - o.k) : 1; o.L.s.look(o.i, 0.9 * fl); o.L.s.look(o.i2, 1.0 * fl); if (o.tw) o.L.s.size(o.i, o.s * pop, o.s * pop); }
      // the run's far Wall: lit once the cascade has run
      { const kc = H.casc ? 1 : 0; for (const o of rfLamps) { o.k = lerp(o.k, kc, ease(dt, 1.5)); const fl = (0.85 + 0.15 * sin(Tm * 2.6 + o.x * 1.3)) * o.k * ST.rfK; RFLL.s.look(o.i, 0.9 * fl); RFLL.s.look(o.i2, fl); } }
      LN.s.look(lowL.l, lowG.k); LN.s.look(lowL.u, 1 - lowG.k); lowLt.i = 0.45 * lowG.k; towLt.i = 0.8 * (H.towT ? sstep(0, 1.2, H.towT) : H.towLit ? 1 : 0);
      if (H.casc || (H.lit && H.lit.t > 99)) S.lantern = true;
      // the palette: the sun holds at the ridge until the lanterns are lit, then the dusk comes
      const pHold = (LOWLX + 1) / LEN, p = S.px / LEN;
      S.palP = H.lit ? lerp(Math.min(p, pHold), p, sstep(1.5, 4.2, H.lit.t)) : Math.min(p, pHold);
    }
    // ---- the attendant waves the sled off
    att.set(ST.ph >= 5 && ST.ph <= 6 && S.px < TOB0 + 12 ? 'pb1' : 'pb0');
    // ---------------- the sled
    {
      if (ST.ph === 5) {
        H.sb += dt; S.vel = 0;
        if (H.sb > 0.4 && H.sb < 0.5 && !H.sit5) { H.sit5 = 1; sfx('ch_clack', { g: 1.4 }); }
        if (H.sb > 0.5) W.camIn = { sit: true, speed: 0 };
        if (H.sb > 2.4) { setPh(6); T.v = 0.8; sfx('ch_clack', { g: 1.2, rate: 1.2 }); }
      }
      if (ST.ph === 6) {
        T.x = S.px + SLDX; W.camIn = Object.assign({ sit: true, speed: 0, wind: clamp(T.v / 6, 0, 1) }, H.scratch > 0 ? { reach: 1 } : null);
        W.dogIn = Object.assign({ wind: clamp(T.v / 5, 0, 1) }, H.scratch > 0 ? { lookAt: -0.8 } : null);
        if (S.px >= TOB1 - 0.6 && T.v < 0.05) { S.px = TOB1; setPh(7); H.xt = 0; sfx('ch_brake', { g: 1.75, lp: 3200 }); try { audio.musicDuck && audio.musicDuck(0.72, 0.8); } catch (e) { /* not ready */ } }
        // the signature: through the reddest stretch, in close
        ST.sig = lerp(ST.sig, S.px > 262 && S.px < 352 ? 1 : 0, ease(dt, 0.8));
        // leaves whirl up in the sled's wake, and the forest drops more as it passes
        if (T.v > 2 && frac(Tm * (2 + T.v)) < dt * (2 + T.v)) LV.emit(S.px - 0.6, S.py + 0.2, { n: 2, name: Math.random() < 0.5 ? 'bt5r' : 'bt6r', spread: 0.6, vx: -T.v * 0.45, vs: 1.2, up: 1.4, grav: -0.9, size: 0.12, life: 2.4, spin: 6, wob: 0.6, drag: 0.6, dz: 1.2 });
        if (frac(Tm * 3) < dt * 3) LV.emit(S.px + rnd(2, 9), S.py + rnd(3, 5.5), { n: 1, name: Math.random() < 0.6 ? 'bt5r' : 'bt6r', spread: 1.5, vx: -0.4, vs: 0.6, up: -0.2, grav: -0.5, size: 0.12, life: 5, spin: 3, wob: 0.8, drag: 0.8, dz: 2 });
        // the first drop: a rising whoosh over a dip in the score; the dip of the swoop; the crest, where the far Wall's lanterns show
        if (!H.whoosh && S.px > 243) { H.whoosh = 1; sfx('ch_whoosh', { g: 5.0, rate: 0.85 }); sfx('ch_whoosh', { g: 4.4, rate: 1.18, at: 0.45 }); sfx('ch_whoosh', { g: 3.8, rate: 1.0, at: 0.2 }); H.bedDip = Tm; try { audio.musicDuck && audio.musicDuck(0.72, 0.8); } catch (e) { /* not ready */ } S.dogBark = true; }
        if (!H.whoosh2 && S.px > DIPX - 5) { H.whoosh2 = 1; sfx('ch_whoosh', { g: 1.2, rate: 1.05 }); }
        if (!H.crestS && S.px > CRESTX - 3) { H.crestS = 1; sfx('ch_gong', { g: 1.12, rev: 0.7, lp: 3000 }); H.bedDip = Tm; sfx('ch_lights', { g: 0.5, rev: 0.5, at: 0.2 }); try { audio.musicDuck && audio.musicDuck(0.72, 0.8); } catch (e) { /* not ready */ } }
        ST.crest = lerp(ST.crest || 0, S.px > CRESTX - 6 && S.px < CRESTX + 5 ? 1 : 0, ease(dt, 1.4));
        // leaves whip past the lens, thickest through the maples
        { const inT = S.px > SWX0 - 2 && S.px < SWX1 + 2 ? 3 : 1, rate = Math.max(0, T.v - 2.5) * 1.4 * inT; if (frac(Tm * rate) < dt * rate) LVN.emit(S.px + rnd(4, 10), S.py + rnd(-1.5, 3.8), { n: 1, name: Math.random() < 0.5 ? 'bt5' : 'bt6', spread: 1, vx: -2.6 - T.v * 0.55, vs: 1, up: 0.1, grav: -0.4, size: 0.2 + Math.random() * 0.22, life: 1.6, spin: 7, wob: 0.5, drag: 0.2 }); }
      }
      if (ST.ph === 7) {
        H.xt += dt; W.dogIn = null;
        if (H.xt < 1.2 && !H.out) W.camIn = { sit: true, speed: 0 }; else {
          if (!H.out) { SLF.s.look(slFi, 0); for (const i of trfEnd) TRF.s.look(i, 0); } if (!H.out) S.px = TOB1; H.out = 1; W.camIn = null; }
        if (H.out && S.px > TOB1 + 1.6 && H.mossOut) setPh(8);
      }
      // the sled and its riders on the track, tilted with it
      const sx = ST.ph >= 5 ? T.x : TOB0 + SLDX, sy = TRK(sx), a = ST.ph >= 5 ? Math.atan(TRKs(sx)) : 0;
      T.a = lerp(T.a, a, ease(dt, 10));
      // the sled leans into the dips and swoops (a little roll with the change of slope)
      // (through the swoop it banks hard)
      const curv = (TRKs(sx + 1.5) - TRKs(sx - 1.5)) / 3, swp = sstep(SWX0 - 4, SWX0, sx) * (1 - sstep(SWX1, SWX1 + 4, sx)), rm = 0.08 + 0.08 * swp; T.roll = lerp(T.roll, clamp(curv * T.v * (0.6 + 0.5 * swp), -rm, rm), ease(dt, 4));
      const ang = T.a + T.roll, bump = ST.ph === 6 ? 0.008 * sin(Tm * 31) * clamp(T.v / 6, 0, 1) : 0;
      SLB.s.move(slBi, sx, sy + bump); SLB.s.rot(slBi, ang);
      sledLt.x = sx + 0.6; sledLt.y = sy + 1.0; sledLt.i = ST.ph >= 5 && ST.ph <= 7 ? 0.8 : 0; SLF.s.move(slFi, sx, sy + bump); SLF.s.rot(slFi, ang);
      if (ST.ph === 6 || (ST.ph === 5 && H.sb > 0.5) || (ST.ph === 7 && !H.out)) {
        const P = (wx, wy) => { const [rx, ry] = rot2(wx - sx, wy - sy, ang); return [sx + rx, sy + ry + bump]; };
        const [cx, cy] = P(S.px, sy + SLFLOOR); W.camperS.move(0, cx, cy, 0); W.camperS.rot(0, ang);
        const d = S.dog, [dx, dy] = P(d.x, d.y); if (DG.hop < 0) for (const s of [W.dogBack, W.dogFront]) { s.move(0, dx, dy); s.rot(0, ang); }
        W.dogFront.look(0, 1, 1); W.dogBack.look(0, 0, 1);
        W.shadows.s.look(0, 0); W.shadows.s.look(1, 0);
      } else if (ST.ph === 4 || ST.ph === 8 || ST.ph === 0) { W.shadows.s.look(0, 0.8); W.shadows.s.look(1, 0.7); }
    }
    // ---------------- the grove
    {
      // the pandas munch
      if (H.pc === undefined) H.pc = 0;
      H.pc += dt; const pk = Math.floor(H.pc / 2.2) % 4; panda.set(['pd0', 'pd1', 'pd0', 'pd1'][pk]);
      // the mother: the cub dozing on her belly and nuzzling her chin (she laughs); her arms open as it rolls off; then her supper again
      if (H.cub <= 1) mom.set(frac(H.pc / 5) < 0.55 ? 'pf0' : 'pf2');
      else if (H.cub === 2 || (H.cub === 3 && H.ct < 1.2)) mom.set('pf3');
      else if (mom.a > 0) { H.momT = (H.momT || 0) + dt; mom.set('pf3'); if (H.momT > 1.1) { mom.a = 0; panda.a = 1; panda.u = 0.45; } }
      if (ST.ph >= 7 && !H.munch && abs(S.px - PANDAX) < 7 && panda.a > 0.5) { H.munch = 1; sfx('ch_munch', { g: 1.2 }); }
      if (H.munch && frac(Tm / 7) < dt / 7 && abs(S.px - PANDAX) < 9) sfx('ch_munch', { g: 0.9, rate: 0.95 + Math.random() * 0.1 });
      // the cub: peeks over the log, climbs it, tumbles over, lands on its back, sits up and waves at Moss; then plays and follows him
      if (H.cub === undefined) H.cub = 0;
      H.ct = (H.ct || 0) + dt;
      const lx = LOGX, lt = logTop();
      // (the cub's ball: off the mother's belly, a roll and a bounce down to the path in front of her, toward Moss)
      const CB0 = [PANDAX - 0.42, groveG(PANDAX) + 0.62], CB1 = PANDAX - 2.3;
      if (H.cub === 0) { cub.a = 0; cubP.a = 0; cub.noShadow = true; cub.move(CB1, groveG(CB1)); if (ST.ph >= 8 && S.px > PANDAX - 4.6) { H.cub = 1; H.ct = 0; } }
      else if (H.cub === 1) {   // it wakes on her belly, nuzzles her chin, spots Moss
        if (H.ct > 1.6 && !H.cubSq0) { H.cubSq0 = 1; sfx('ch_cub', { g: 0.8, rate: 1.05 }); notice(S, PANDAX - 0.4, 1.4, 1.5); }
        if (H.ct > 2.6) { H.cub = 2; H.ct = 0; sfx('ch_tumble', { g: 0.85, rate: 1.1 }); mom.set('pf3'); mom.u = 0.45; }
      } else if (H.cub === 2) {   // the roll
        const u = clamp(H.ct / 1.25, 0, 1), x = lerp(CB0[0], CB1, u), y = lerp(CB0[1], groveG(x), sm(u)) + abs(sin(PI * u * 1.5)) * 0.22 * (1 - u);
        cubP.a = 1; cubP.set('pf5'); cubP.move(x, y); cubP.rot = u * PI * 2.4; cubP.noShadow = u < 0.5;
        if (u >= 1) { H.cub = 3; H.ct = 0; cubP.rot = 0; sfx('ch_tumble', { g: 1.0 }); notice(S, CB1, 2.5, 2.5); }
      } else if (H.cub === 3) {   // it sits up and waves at Moss
        cubP.move(CB1, groveG(CB1)); cubP.rot = 0; cubP.noShadow = false; cubP.set('pf4'); if (H.ct > 0.5 && !H.cubSq) { H.cubSq = 1; sfx('ch_cub', { g: 0.85, rate: 1.1 }); }
        if (H.ct > 2.6) { H.cub = 4; H.ct = 0; }
      } else if (H.cub === 4) {   // waving at Moss, waiting (if we walk on, Moss goes to say hello himself)
        cubP.set(frac(H.ct / 3) < 0.6 ? 'pf4' : 'pf4'); if (S.px > CB1 + 2.5 || H.ct > 9) { H.cub = 5; H.ct = 0; }
      } else if (H.cub === 5) {   // Moss comes; noses; a play bow; it follows him a little way, bumbling
        const t = H.ct;
        if (t < 2.7) { cubP.set('pf4'); cub.move(cubP.x, cubP.y); }
        else if (cubP.a > 0) { cubP.a = 0; cub.a = 1; cub.noShadow = false; cub.face(false); cub.move(cubP.x, groveG(cubP.x)); }
        else if (t < 8.5) { const ph = frac((t - 2.7) / 0.7); cub.set(ph < 0.5 ? 'cb4' : 'cb5'); cub.face(false); const tx = clamp(S.dog.x - 0.75, PANDAX + 1.8, PLATX - 2.6); cub.move(lerp(cub.x, Math.max(cub.x, tx), ease(dt, 1.4)), groveG(cub.x) + abs(sin(PI * ph * 2)) * 0.02); if (frac(t / 2) < dt / 2) sfx('ch_cub', { g: 0.35, rate: 1.15 }); }
        else { H.cub = 6; H.ct = 0; }
      } else if (H.cub === 6) { if (cubP.a > 0) { cubP.a = 0; cub.a = 1; cub.noShadow = false; cub.move(cubP.x, groveG(cubP.x)); }
        // (to the keeper, bumbling, when she has her bundle; it takes the shoot from her hand)
        const tx = keeper.x - 0.8;
        // (left far behind, it comes in from just out of sight)
        if (H.kp === 3 && H.bundleOn && H.cubAt === undefined && tx - cub.x > 6.5) cub.move(tx - 6.5, groveG(tx - 6.5));
        if (H.kp === 3 && H.bundleOn && H.cubAt === undefined) { const ph = frac(H.ct / 0.7), dx = tx - cub.x; cub.face(dx < 0); cub.set(ph < 0.5 ? 'cb4' : 'cb5'); cub.move(cub.x + Math.sign(dx) * Math.min(abs(dx), dt * 1.9), groveG(cub.x) + abs(sin(PI * ph * 2)) * 0.02); if (abs(dx) < 0.05) { H.cubAt = H.kt; cub.face(false); } }
        else cub.set(H.shootGot ? 'cb6' : 'cb0'); }
      if (cub.rot && H.cub !== 2) cub.rot = 0;
      // the keeper: she comes with her bundle; it slips and the canes fall; we help; Moss carries one; she gives the cub a shoot and waves us on
      if (H.kp === undefined) H.kp = 0;
      ST.kpLook = (H.kp === 1 || (H.kp === 2 && H.kt < 3.5) || (H.kp === 3 && H.kt < 3.2)) && ST.ph === 8; ST.kpMid = H.kp === 3 ? (S.px + keeper.x) / 2 : keeper.x - 0.8;
      // (the controls hint steps aside for the hand-off, and comes back after)
      { const hide = H.kp === 3 && H.kt < 3.2 && ST.ph === 8; if (hide !== !!ST.kpHide) { ST.kpHide = hide; W.ctlHint = true; } } ST.cubB = H.cub >= 1 && H.cub <= 5 && ST.ph === 8; ST.cubX = H.cub >= 2 && H.cub <= 5 ? (cubP.a > 0 ? cubP.x : cub.x) : H.cub === 1 ? PANDAX : undefined;
      H.kt = (H.kt || 0) + dt;
      if (H.kp === 0) { keeper.set('kp1'); keeper.move(KEEPX0, groveG(KEEPX0)); if (ST.ph === 8 && S.px > KEEPX0 - 6) { H.kp = 1; H.kt = 0; } }
      else if (H.kp === 1) {   // she shoulders her bundle by the platform (no sliding walk); it slips
        const u = clamp(H.kt / 1.4, 0, 1); keeper.set('kp0'); keeper.move(KEEPX0, groveG(KEEPX0));
        if (u >= 1) { H.kp = 2; H.kt = 0; sfx('ch_canes', { g: 2.7 }); try { audio.musicDuck && audio.musicDuck(0.72, 0.8); } catch (e) { /* not ready */ } keeper.set('kp2'); notice(S, keeper.x, 3, 2);
          canes.forEach((c, k) => { c.st = 1; c.x = keeper.x - 0.2; c.y = keeper.y + 1.35; c.vx = -0.45 - k * 0.2; c.vy = 1.2 + k * 0.3; c.r = 0.3; c.vr = 3 + k; }); H.caneX = keeper.x - 0.85; }
      } else if (H.kp === 2) { keeper.set(H.kt > 1.4 && H.kt < 3.4 ? 'kp7' : 'kp2'); if (H.kt > 12 || S.px > keeper.x + 1.5) { H.kp = 3; H.kt = 0; H.self = true; } }
      else if (H.kp === 3) {   // gathered up (by us, Moss bringing one), back onto the platform
        // (stooped, she takes each cane into her hand; with all of them she shoulders them as her bundle (kp0); she sets it down by her
        // feet to give the cub its shoot)
        const t = H.kt, tDone = H.self ? 2.6 : 3.0, tc = H.cubAt !== undefined ? t - H.cubAt : -1;
        // (the cub bumbles over to her; only then does she set the bundle down and hold out its shoot)
        keeper.set(t < tDone ? 'kp2' : tc < 0 ? 'kp0' : tc < 3.4 ? (H.shoot && H.shootT > 0.9 ? 'kp2' : 'kp4') : 'kp6');
        if (t > 4.2 && H.cub >= 2 && H.cub < 6) { H.cub = 6; H.ct = 0; }
        // (if the cub is still on its mother's belly, she just waves us on with her bundle)
        if (H.cub < 2 && t > 5.5) keeper.set('kp6');
        if (keeper.vis === 'kp0' && !H.bundleOn) H.bundleOn = 1;
        if (keeper.vis === 'kp4' && !H.bundleDown) { H.bundleDown = 1; KPL.s.move(bundleI, keeper.x + 0.8, groveG(keeper.x + 0.8) + 0.02); KPL.s.look(bundleI, 1); }
        // (she steps in to take the canes from our hands: the hand-off is hand to hand)
        keeper.move(KEEPX0, groveG(KEEPX0));
        if (t > 3.2 && !H.kLaugh) { H.kLaugh = 1; sfx('ch_laugh', { g: 0.5 }); }
        if (keeper.vis === 'kp4' && !H.shoot) { H.shoot = 1; H.shootT = 0; }
        if (t > 7.5 && !H.kWave) { H.kWave = 1; notice(S, keeper.x, 2, 0); }
      }
      // the canes: they fall and bounce and lie; gathered, they go to the platform
      for (const c of canes) {
        if (c.st === 1) { c.vy -= 9 * dt; c.x += c.vx * dt; c.y += c.vy * dt; c.r += c.vr * dt; const gy = groveG(c.x) + 0.05; if (c.y < gy) { c.y = gy; c.vy = -c.vy * 0.25; c.vx *= 0.5; c.vr *= -0.4; if (abs(c.vy) < 0.4) { c.st = 2; c.vy = 0; c.r = 0.04 * (c.k - 1.5); } } }
        // (gathered: every cane is carried. We pick each up in our hand and pass it to her arms; Moss carries the first; if we walked
        // on, she gathers them herself, stooping for each)
        if (H.kp === 3 && c.st >= 1 && c.st < 4) {
          const cm = W.camper, hand = cm && cm.hand ? [S.px + cm.hand[0] * S.facing, S.py + cm.hand[1]] : [S.px + 0.3, S.py + 0.6], kh = keeperHand();
          // (held canes stand up from the hand, a little fanned)
          const held = [kh[0] - 0.04 * c.k, kh[1] + 0.02];
          if (!c.sx) { c.sx = c.x; c.sy = c.y; c.sr = c.r; }
          if (H.bundleOn && c.st === 5) { c.st = 4; }
          if (c.k === 0 && !H.self) { if (H.kt > 3.6) { c.x = PLATX - 0.1; c.y = groveG(PLATX) + 0.62; c.r = 0; c.st = 3; } }
          else if (H.self) { const t = H.kt - 0.6 - c.k * 0.55, u = sm(clamp(t / 0.3, 0, 1)); if (t > 0) { c.x = lerp(c.sx, held[0], u); c.y = lerp(c.sy, held[1], u); c.r = lerp(c.sr, 0.22 + 0.06 * c.k, u); if (u >= 1) c.hold = 1; } }
          else { const t0 = 0.4 + (c.k - 1) * 0.8, t = H.kt - t0;
            if (t > 0 && t < 0.3) { const u = sm(t / 0.3); c.x = lerp(c.sx, hand[0], u); c.y = lerp(c.sy, hand[1], u); c.r = lerp(c.sr, 0.22, u); }
            else if (t >= 0.3 && t < 0.5) { c.x = hand[0]; c.y = hand[1]; c.r = 0.22; }
            else if (t >= 0.5 && t < 0.8) { const u = sm((t - 0.5) / 0.3); c.x = lerp(hand[0], held[0], u); c.y = lerp(hand[1], held[1], u); c.r = 0.22 + 0.06 * c.k * u; }
            else if (t >= 0.8) c.hold = 1; }
          // (in her hand: it follows her hand point every frame until her bundle painting takes over)
          if (c.hold && !H.bundleOn) { c.x = held[0]; c.y = held[1]; c.r = 0.22 + 0.06 * c.k; c.st = c.st === 3 ? 3 : 2; }
          if (c.hold && H.bundleOn) c.st = 4;
        }
        if (c.st === 4) { KPL.s.move(c.i, 0, -99); continue; }
        KPL.s.move(c.i, c.st ? c.x : 0, c.st ? c.y : -99); KPL.s.rot(c.i, c.r + CANE);
      }
      // Moss carries the first cane in his mouth to the platform
      { const show = H.kp === 3 && H.kt > 2.1 && H.kt < 3.6 && !H.self, dm = W.dog;
        if (show && dm && dm.mouth) { const d = S.dog; HELD6.s.move(mossCane, d.x + (dm.mouth[0] + 0.12) * d.facing, d.y + dm.mouth[1] + 0.06); HELD6.s.rot(mossCane, CANE + 0.05 * sin(Tm * 6)); HELD6.s.look(mossCane, 1); if (canes[0].st !== 3) KPL.s.move(canes[0].i, 0, -99); }
        else HELD6.s.look(mossCane, 0); }
      // the shoot for the cub: the one painted in her held-out hand (kneeling pose kp4) is the shoot until she drops to the stoop (kp2);
      // from that frame the loose shoot is in her lowered hand, tip first toward the cub, and goes tip first into the cub's mouth ((0.75, 0.375)
      // of its sitting painting cb0); it stays there until the cub's holding pose (cb6) is the one shown. One shoot, all the way
      { if (H.shoot && !H.shootDone) { H.shootT += dt;
          const c0 = cub.ids.cb0, hd = keeperHand(), sd = keeper.flip ? -1 : 1, kh = [hd[0] + 0.12 * sd, hd[1] + 0.06], ch = [cub.x + ((cub.flip ? 1 - 0.75 : 0.75) - c0.ax) * c0.w, cub.y + (1 - 0.375) * c0.h];
          const out = H.shootT > 0.9 && keeper.vis !== 'kp4';
          if (out && H.shootOut === undefined) H.shootOut = H.shootT;
          const u = out ? sm(clamp((H.shootT - H.shootOut - 0.15) / 0.4, 0, 1)) : 0;
          KPL.s.move(shootI, lerp(kh[0], ch[0], u), lerp(kh[1], ch[1], u)); KPL.s.rot(shootI, 0.6 * -sd); KPL.s.look(shootI, out && cub.vis !== 'cb6' ? 1 : 0);
          if (u >= 1 && !H.shootGot) { H.shootGot = 1; sfx('ch_munch', { g: 2.4 }); sfx('ch_munch', { g: 2.0, rate: 1.06, at: 0.75 }); sfx('ch_cub', { g: 1.5, rate: 1.2, at: 0.25 }); try { audio.musicDuck && audio.musicDuck(0.6, 1.6); } catch (e) { /* not ready */ } }
          if (H.shootGot && cub.vis === 'cb6') { H.shootDone = 1; KPL.s.look(shootI, 0); } } }
      // fireflies over the grove
      for (const f of flies) { const x = f.x + sin(Tm * 0.3 + f.ph) * 0.8, y = groveG(f.x) + f.y + sin(Tm * 0.5 + f.ph * 2) * 0.3; FLY.s.move(f.i, x, y); FLY.s.look(f.i, ST.ph >= 7 ? 0.7 * Math.max(0, sin(Tm * 1.3 + f.ph * 3)) : 0); }
    }
    // ---------------- the extra life
    // the hawk circling over the valley
    if (ST.ph <= 3) { { HKS.t += dt; HKS.x += 4.2 * dt; if (HKS.x > 75) HKS.x = -75; const c = HKS.t % 5, flap = c < 1.6, n = flap ? ['hk1', 'hk0', 'hk2', 'hk0'][Math.floor(c * 7) % 4] : 'hk0', h = man.meta[n].oh * HKK;
        HW.s.frame(hawk, F(n), n !== 'hk2'); HW.s.size(hawk, h * F(n).aspect, h); HW.s.move(hawk, S.camX + HKS.x, (S.camGY || 0) + 17 + 1.2 * sin(HKS.t * 0.21) - (flap ? 0 : 0.25 * (c - 1.6))); HW.s.rot(hawk, flap ? 0 : -0.04); } }
    // sky lanterns: they rise from the towers as the cascade runs, then over the far Wall all down the run
    { const launch = (o, x, y) => { o.on = true; o.t = 0; o.x = x; o.y = y; o.vy = 0.42 + 0.22 * frac(o.k * 0.37); };
      for (const o of skyL) {
        if (!o.on) {
          if (o.k < 11 && H.casc && ST.ph === 4 && !o.c1 && H.lit && H.lit.t > 2.0 + o.k * 0.3) { o.c1 = true; launch(o, LOWLX - 22 + frac(o.k * 0.618) * 58, WALLY + 1.5 + frac(o.k * 0.31) * 3); o.vy += 0.25; }
          else if (ST.ph === 6 && S.px > TOB0 + 10 && S.px < 360 && frac(Tm * 0.23 + o.k * 0.071) < dt * 0.23) launch(o, S.camX + 6 + frac(o.k * 0.618 + Tm * 0.013) * 30, (S.camGY !== undefined ? S.camGY : S.py) - 6 + frac(o.k * 0.41) * 4);
        }
        if (o.on) { o.t += dt; o.y += o.vy * dt; o.x += (0.16 + 0.1 * sin(o.t * 0.4 + o.ph)) * dt; const a = sstep(0, 1.5, o.t) * (1 - sstep(22, 28, o.t)), fl = 0.85 + 0.15 * sin(Tm * 7 + o.ph);
          SKL.s.move(o.i, o.x, o.y); SKL.s.rot(o.i, 0.06 * sin(o.t * 0.7 + o.ph)); SKL.s.look(o.i, a); SKL.s.move(o.g, o.x, o.y - 0.2); SKL.s.look(o.g, 0.6 * a * fl);
          if (o.t > 28) { o.on = false; SKL.s.move(o.i, 0, -99); SKL.s.move(o.g, 0, -99); } }
      } }
    // the children's shuttlecock: kicked up by the boy, the girl sends it back
    if (S.px < 40) { const P = 1.5, ph = frac(Tm / P), dir = Math.floor(Tm / P) % 2, xa = dir ? 15.25 : 13.95, xb = dir ? 13.95 : 15.25, ya = dir ? 0.75 : 0.32, yb = dir ? 0.32 : 0.75;
      KDL.s.move(shut, lerp(xa, xb, ph), lerp(ya, yb, ph) + sin(PI * ph) * 1.9); KDL.s.rot(shut, (dir ? 1 : -1) * (0.4 + ph * 0.6));
      if (ph < 0.03 && !dir && kidB.u >= 1) kidB.u = 0.2; if (ph < 0.03 && dir && kidG.u >= 1) kidG.u = 0.2; }
    // the girl at the hawthorn stall gets one too
    hgirl.set(H.haw && H.haw.t > 2.6 ? 'pe7' : 'pe6');
    // the water writing dries and is written again
    for (let k = 0; k < 2; k++) WET.s.look(wet[k], 0.62 * (1 - frac(Tm / 14 + k * 0.5)) ** 0.6);
    // geese cross toward the sun as the lanterns come on
    if (H.casc && !H.geeseT) H.geeseT = Tm;
    if (H.geeseT) { const t = Tm - H.geeseT, gx = LOWLX - 14 + t * 2.6, gy = WALLY + 12 + t * 0.2; for (const gq of geese) { const up = frac(Tm * 2.4 + gq.k * 0.13) < 0.5; GS.s.frame(gq.i, F(up ? 'lx0' : 'lx1'), true); GS.s.move(gq.i, gx + gq.dx, gy + gq.dy); GS.s.look(gq.i, t < 26 ? sstep(0, 1.5, t) * (1 - sstep(22, 26, t)) : 0); } }
    // the squirrel runs off along the forest floor as the sled comes, the birds burst up out of the trees
    if (squir.st === 0 && ST.ph === 6 && S.px > squir.x - 9) { squir.st = 1; squir.t = 0; }
    if (squir.st === 1) { squir.t += dt; squir.x += dt * 3.2; let hp;try{__nexoraSrc.reg('god',function(){return hp;},function(v){hp=/*nexora*/v;},'hp');}catch(e){}hp=abs(sin(squir.t * 11)) * 0.12; SQ.s.move(squir.i, squir.x, TT(squir.x) + hp); SQ.s.look(squir.i, 1 - sstep(1.6, 2.2, squir.t)); }
    for (const b of fbirds) { if (b.t < 0 && ST.ph === 6 && S.px > b.x0 - 3) b.t = 0; if (b.t >= 0 && b.t < 4) { b.t += dt; const u = b.t, x = b.x0 + u * (2.2 + b.k * 0.3), y = TT(b.x0) + 3.2 + u * (2 + b.k * 0.2) + sin(u * 3 + b.k) * 0.3; FB.s.frame(b.i, F(frac(Tm * 7 + b.k * 0.3) < 0.5 ? 'bd65' : 'bd75'), false); FB.s.move(b.i, x, y); FB.s.look(b.i, sstep(0, 0.35, u) * (1 - sstep(3.2, 4, u))); } }
    // ---------------- the valley: the chestnut stove smokes, the sparrows peck and flutter off
    vendor.set(frac(Tm / 9) < 0.78 ? 'pc0' : 'pc1'); pinw.rot = 0.015 * sin(Tm * 2.3);
    hens.forEach((h, k) => { const ph = frac(Tm / (1.7 + k * 0.4) + k * 0.3); h.set(ph < 0.55 ? 'lv2' : 'lv3'); if (abs(S.dog.x - h.x) < 1.4 && ST.ph === 0) { h.move(h.x + (h.x > S.dog.x ? 1 : -1) * dt * 2.2, abs(sin(Tm * 9)) * 0.12); } else h.move(h.x, 0); });
    if (frac(Tm * 0.8) < dt * 0.8 && S.px < 40) CHS.emit(10.6, 1.55, { n: 1, size: 0.3, up: 0.35, grav: 0.04, vx: 0.15, life: 3.5, alpha: 0.25, grow: 2 });
    for (const s of spar) {
      if (s.st === 0) { s.t += dt; SPL.s.move(s.i, s.x, 0.01 + abs(sin(s.t * 6)) * (frac(s.t * 0.4) < 0.15 ? 0.04 : 0)); if (abs(S.dog.x - s.x) < 1.6 || abs(S.px - s.x) < 1.2) { s.st = 1; s.t = 0; } }
      else if (s.st === 1) { s.t += dt; const u = clamp(s.t / 1.6, 0, 1); SPL.s.frame(s.i, F(frac(Tm * 8) < 0.5 ? 'bd6' : 'bd7'), false); SPL.s.size(s.i, 0.3 * asp('bd6'), 0.3); SPL.s.move(s.i, s.x + u * 6, 0.1 + u * 4.5); SPL.s.look(s.i, 1 - sstep(0.75, 1, u)); }
    }
    // ---------------- the wind
    gustT -= dt; if (gustT < 0) { gustT = 4 + Math.random() * 5; gust = 1; } gust = Math.max(0, gust - dt * 0.45);
    // ---------------- sound beds
    if (audio.ready && !SND.beds) { const a = audio.bed('ch_valley', { rev: 0.05 }), b = audio.bed('ch_lift', { rev: 0.02 }), c = audio.bed('ch_wall', { rev: 0.1 }), d = audio.bed('ch_run', { rev: 0.03 }), e = audio.bed('ch_grove', { rev: 0.1 });
      if (a && b && c && d && e) { SND.beds = { a, b, c, d, e }; W.keep({ dispose: () => { for (const k of 'abcde') SND.beds[k].stop(0.6); } }); audio.sfxLoad(['ch_tower', 'ch_board', 'ch_bar', 'ch_whoosh', 'ch_brake', 'ch_clack', 'ch_kite', 'ch_cheer', 'ch_seller', 'ch_crunch', 'ch_light', 'ch_lights', 'ch_gong', 'ch_munch', 'ch_cub', 'ch_tumble', 'ch_canes', 'ch_laugh', 'ch_oldlaugh', 'ch_magpie', 'ch_sneeze']); } }
    if (SND.beds) { const B = SND.beds, x = S.px;
      B.a.set(0.75 * (ST.ph === 0 || ST.ph === 1 ? 1 : 0));
      B.b.set(ST.ph >= 1 && ST.ph <= 3 ? 0.75 : 0, 0, 2400);
      B.c.set(ST.ph >= 3 && ST.ph <= 5 ? 0.7 : 0);
      // (the run's own bed dips under the drop's whoosh and the crest's gong, so each lands well over it)
      const dip = H.bedDip !== undefined ? 1 - 0.35 * (1 - sstep(0.2, 1.0, Tm - H.bedDip)) : 1;
      B.d.set(ST.ph === 6 ? clamp(T.v / 6, 0.15, 1.35) * 0.85 * dip : 0, 0, 900 + T.v * 700);
      B.e.set(ST.ph >= 7 ? 0.7 : 0); }
    // captions at the top on the rides and in the moments (at the bottom they lay over the riders)
    S.capTop = true; if (!document.body.classList.contains('capshade')) document.body.classList.add('capshade');
    if (!H.capK) { H.capK = true; W.keep({ dispose: () => { S.capTop = false; S.palP = undefined; document.body.classList.remove('seated'); document.body.classList.remove('capshade'); } }); }
  });
}

// ------------------------------------------------------------------ the chapter
export const chinaDef = {
  id: 'china', cardInk: 'brown', num: 'XXIX', title: 'The Great Wall', sub: 'up by chair, down by sled', len: LEN, start: START, min: 1.5, end: END, endKind: 'walk',
  audio: Math.max(0, audio.biomeNames.indexOf('Great Wall')), surface: 'dirt', seed: 229,
  surfaceAt: (x) => (x < BOARD + 1 ? 'dirt' : x < TOB0 ? 'rock' : 'grass'),
  look: { sunZ: -0.5, key: 0.26, rim: 0.7, rays: 0.5, dof: 0, cir: 0, con: 1.06, vig: 0.32, cook: 0.5, cookS: 0.05, cookV: [0.006, 0.002], cookC: [0.12, 0.08, 0.03] },
  fade: '#2a3050', fadeIn: '#f2c890', windAmt: 0.4,
  ground: chinaGround, cam: chinaCam,
  // (on the sled the controls hint says what the keys do)
  rideHint: (touch) => (ST.ph === 6 ? (touch ? 'hold right: faster   ·   hold left: brake' : '→  faster   ·   ←  brake') : ST.kpHide ? ' ' : ''),
  backPan: (cx) => lerp(0.2, 0.8, clamp(cx / LEN, 0, 1)),
  P: { light: '#ffe0b0', shade: '#2a2238', dir: 1,
    pine: ['#1e3a30', '#2e5a44', '#5a8a5a', '#a8c878'], leaf: ['#5a1e14', '#a8381e', '#e0782a', '#f6c84a'], trunk: ['#2a2018', '#6a4a34'],
    rock: ['#4a4450', '#7a7280', '#b8aab0'], grass: ['#5a5a2a', '#8a7a3a', '#c8a85a'], moss: '#7a8a3a', snow: ['#9fb8d8', '#d8e6f2', '#ffffff'], cloud: ['#fff2dc', '#c8a8a8'] },
  // golden autumn afternoon in the valley, gold on the ride, the sunset on the Wall (held until the lanterns are lit), dusk on the run, blue dusk in the bamboo
  keys: [
    { at: 0, top: '#5a8ec0', mid: '#e8c89a', bot: '#ffd8a0', sun: [0.86, 0.78], discC: '#fff6dc', sunR: 0.0001, glow: 0, sat: 1.08, tint: [1.03, 1.0, 0.96], sunC: '#ffd890', fog: '#e8c8a0', amb: [1.02, 0.96, 0.88], bloom: 1.0, wind: 0.45, backMix: 0, rays: 0.5, rim: 0.7, key: 0.3 },
    { at: 0.26, top: '#5a7ab0', mid: '#f0c088', bot: '#ffc880', sun: [0.86, 0.72], discC: '#fff0d0', sunR: 0.0001, glow: 0, sat: 1.1, tint: [1.04, 0.99, 0.94], sunC: '#ffc878', fog: '#f0c090', amb: [1.04, 0.94, 0.84], bloom: 1.04, wind: 0.5, backMix: 0.25, rays: 0.55, rim: 0.85, key: 0.34 },
    { at: 0.47, top: '#4a5a98', mid: '#f0a070', bot: '#ff9860', sun: [0.62, 0.6], discC: '#ffe0b0', sunR: 0.0001, glow: 0, sat: 1.12, tint: [1.05, 0.97, 0.93], sunC: '#ffa060', fog: '#e89870', amb: [1.0, 0.86, 0.8], bloom: 1.1, wind: 0.5, backMix: 1, rays: 0.6, rim: 1.0, key: 0.3 },
    { at: 0.5, top: '#3a4680', mid: '#c88078', bot: '#e88868', sun: [0.62, 0.6], discC: '#ffd8b0', sunR: 0.0001, glow: 0, sat: 1.1, tint: [1.02, 0.96, 0.97], sunC: '#ff9068', fog: '#b88080', amb: [0.86, 0.76, 0.82], bloom: 1.16, wind: 0.45, backMix: 1, rays: 0.35, rim: 0.75, key: 0.18, backTint: [0.92, 0.86, 0.9] },
    { at: 0.62, top: '#2a3468', mid: '#8a6a84', bot: '#c87868', sun: [0.62, 0.7], discC: '#ffd8b0', sunR: 0.0001, glow: 0, sat: 1.08, tint: [1.0, 0.97, 1.0], sunC: '#ff8a68', fog: '#7a6888', amb: [0.76, 0.72, 0.86], bloom: 1.2, wind: 0.45, backMix: 1, rays: 0.2, rim: 0.55, key: 0.12, backTint: [0.7, 0.66, 0.8] },
    { at: 0.88, top: '#1e2850', mid: '#4a5a7a', bot: '#7a7a8a', sun: [0.62, 0.7], discC: '#ffd8b0', sunR: 0.0001, glow: 0, sat: 1.04, tint: [0.97, 1.0, 1.03], sunC: '#b8a8c8', fog: '#4a5a70', amb: [0.66, 0.74, 0.86], bloom: 1.22, wind: 0.35, backMix: 1, rays: 0.0, rim: 0.4, key: 0.08, backTint: [0.45, 0.5, 0.62] },
    { at: 1, top: '#16203e', mid: '#3a4a66', bot: '#5a6678', sun: [0.62, 0.6], discC: '#ffd8b0', sunR: 0.0001, glow: 0, sat: 1.02, tint: [0.96, 1.0, 1.04], sunC: '#a8a0c0', fog: '#3e4c62', amb: [0.62, 0.7, 0.84], bloom: 1.22, wind: 0.3, backMix: 1, rays: 0.0, rim: 0.35, key: 0.06, backTint: [0.4, 0.45, 0.58] },
  ],
  story: [
    { x: 5, text: 'Grandpa’s map has the Great Wall on it as a long dotted line over the hills. Beside it he wrote: up by the chair, down by the slide.', dur: 9 },
    { x: 66, text: 'Below us the whole hillside had gone red and gold. Grandpa says autumn here is the mountain putting on its best coat.', dur: 8 },
    { x: 130, text: 'The Wall goes on over every ridge, as far as you can see. Grandpa walked a little of it once, with Grandma.', dur: 8 },
    { x: 216.6, text: 'When the lanterns came on, all along the Wall, I wished Grandpa could have seen it. Then I remembered whose lantern lit them.', dur: 5.4 },
    { x: 400, text: 'At the bottom, in the bamboo, the pandas were having their supper. Grandpa never told me about them. I think he wanted me to find them.', dur: 9 },
  ],
  build: chinaBuild,
};
