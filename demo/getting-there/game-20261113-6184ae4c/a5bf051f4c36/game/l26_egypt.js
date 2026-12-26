;(function(){try{if(typeof window==='undefined')return;window.__nexoraSrc=window.__nexoraSrc||{q:[],reg:function(c,g,s,n){this.q.push(['reg',c,g,s,n]);},regObj:function(g,n){this.q.push(['obj',g,n]);},block:function(){return false;}};window.__nexoraSrcBlock=function(c){try{return !!(window.__nexoraSrc&&window.__nexoraSrc.block&&window.__nexoraSrc.block(c));}catch(e){return false;}};window.__nexoraSpeedMul=window.__nexoraSpeedMul||function(v){try{if(window.__nexoraSrcBlock('speed')&&typeof v==='number'&&isFinite(v)&&v>0&&v<1000){window.__nexoraSpeedMulAt=Date.now();return v*((window.__NEXORA_MOD_CONFIG__||{}).speedMultiplier||1.5);}}catch(e){}return v;};}catch(e){}})();
// Chapter: The Nile and the Pyramids (egypt). A felucca on the Nile at dawn, the walk through a river village and the desert to the
// Sphinx and Giza at golden hour, INSIDE the Great Pyramid by the light of Grandpa's lantern (the passage, the towering Grand Gallery, the
// King's Chamber), and out of a high door in its face into the sunset over the other two pyramids (the signature).
// The first part is ridden: the camper sits IN the felucca on its middle thwart, Moss on the bow deck, a sleek sandy cat on a crate, and
// an old boatman at the tiller (a Tripo model rigged in Blender, art/egypt/boatman.glb, artgen/char3d/egypt/: seated clips steer, wave,
// point, reach, thanks, laugh). The wind drives the boat: hold right and he sheets the sail in. Egrets, a water buffalo, a fisherman
// casting his net, washing and children at a village. Warm moments: the cat comes along the gunwale to Moss (Moss's
// own), a gust pulls the sheet rope out of the old man's hand and the camper catches it, then the landing: the felucca noses into the bank,
// the camper gets up off the thwart, walks to the bow and steps ashore (no dip), Moss jumps, the cat comes too and follows them all the way.
// The second part is walked: the village lane (bread oven, tea, beads, pigeons), the desert (camels, a boy's kite that dives into the sand:
// hold it up for him), the Sphinx, the entrance stair; inside, the lantern is all the light; the guardian's lamp has gone out (light it
// from Grandpa's); out at the top of the stair the whole sunset opens. Engine hooks (gated on this def): def.boat (getter), def.boatDrive,
// W.boatPrep / W.toBoat (world.js), boatImg {passenger, seatDX, seatDY, dogX, dogY}, W.camIn {bench, reach, reachUp}, W.dogCtl, W.dogIn, W.bar,
// S.capTop + body.capshade, S.palP, def.shoreV (getter).
import * as PT from './paint.js';
import { THREE, Water, Sprites } from './gfx.js';
import { audio } from './audio.js';
import { onWater, bokeh } from './kit.js';
import { touch, notice, Pool } from './life.js';
import { loadCat3D, CatFollow, catSprite } from './cat3d.js';
const { v3 } = PT;
const sin = Math.sin, cos = Math.cos, abs = Math.abs, PI = Math.PI, clamp = (v, a, b) => (v < a ? a : v > b ? b : v), lerp = (a, b, t) => a + (b - a) * t;
const sm = (t) => t * t * (3 - 2 * t), sstep = (a, b, x) => sm(clamp((x - a) / (b - a), 0, 1)), ease = (dt, r) => 1 - Math.exp(-dt * r), frac = (x) => x - Math.floor(x);

// ------------------------------------------------------------------ the layout (metres along the river, then the path)
const LEN = 290, END = 283;
const KITEX = 174, HOOPX = 166.8, EGX = 22, BUF = 34, WHX = 48, FISHX = 62, CATX = 70, VILX = 90, ROPEX = 100, LANDX = 116;
// the felucca (art/egypt/felucca.png 2800 x 811, cut at its waterline): 7.0 m long, all of it above the water. u: fraction along it from the
// stern, v: fraction down from its top. The camper sits on the middle thwart (u 0.48), Moss on the bow deck (u 0.79), the crate at u 0.34
const FW = 7.0, FH = FW * 811 / 2800, SEATU = 0.49, SEATOFF = 1.25;
// x of a point u along the hull, from the camper's frame origin (S.px); his hips sit SEATOFF behind that origin (chars3d's seated
// passenger), right over the middle thwart (u SEATU)
// SEAT: chars3d s.boatSeat, sitting up ON the thwart: the hip joint over the plank's top, the boots on the floor under the knees
const CATU = 0.685;   // the cat's rest spot on the boat floor, left of the post: her right edge stays > 0.6 m (her widest pose) clear of Moss's tail
const SEAT = { hy: 0.8, fx: 0.42, fy: 0.38 }, SEAT_IN = { boatSeat: SEAT };
// the boat's floor (where the boots and the carpet are: v 0.81 of the painting, 0.38 m) and the bow deck's top (Moss's plank)
const FLOORV = 1 - 0.38 / (7.0 * 811 / 2800), DECKH = 0.93;
const bu = (u) => (u - SEATU) * FW - SEATOFF, bv = (v) => (1 - v) * FH;
const HULL = { name: 'felucca', w: FW, top: FH, dx: bu(0.5), lift: 0, root: 0.03, reflPad: 0.06, passenger: true, seatDX: 0, seatDY: 0.7, dogX: bu(0.79), dogY: 0.93,
  // the near gunwale traced on the painting (the light rim above the turquoise band)
  line: [[0, 0], [0.03, 0], [0.04, 0.66], [0.08, 0.7], [0.12, 0.73], [0.16, 0.76], [0.2, 0.79], [0.24, 0.8], [0.28, 0.83], [0.36, 0.845], [0.44, 0.85], [0.52, 0.845],
    [0.56, 0.83], [0.6, 0.815], [0.64, 0.81], [0.68, 0.78], [0.72, 0.745], [0.76, 0.695], [0.8, 0.635], [0.84, 0.565], [0.88, 0.49], [0.91, 0.42], [0.93, 0], [1, 0]] };
const BANKX = LANDX + bu(0.95), G0 = 0.9;
// the walk: bank and village lane, desert, the entrance stair, inside (passage, gallery, chamber, the way out), the high door, down the face
const DOOR = 194, GAL0 = 203, GAL1 = 224, KC0 = 224, KCX = 231, OUT0 = 238, EXIT = 252, STEP1 = EXIT + 18;
const YD = 1.7, SLOPE = 0.26, YTOP = YD + SLOPE * (GAL1 - GAL0), YX = 3.0;
const STAIR0 = DOOR - 7;
// a ramp from (a, ya) to (b, yb), straight in the middle, its two ends eased over e of its length (the feet never meet a corner)
function ramp(x, a, b, ya, yb, e = 0.12) { const t = clamp((x - a) / (b - a), 0, 1), k = 1 / (1 - e);
  const f = t < e ? t * t / (2 * e) * k : t > 1 - e ? 1 - (1 - t) * (1 - t) / (2 * e) * k : (t - e / 2) * k; return ya + (yb - ya) * f; }
// inside the pyramid (r19 redesign, qa/r14_egypt/PLAN_interior.md): every floor is an upright painted face on the walkers' own plane,
// so nothing is projected and nothing can warp. The walk is read off the paintings: the passage's flight of steps (in_s1, its tread
// tops traced by artgen/cut_egypt.py r19 into meta.walk), the Grand Gallery's level floor strip tilted to the climb (in_r), the King's
// Chamber's granite floor (in_f), the long flight down (in_s3, flipped). INS (built from the art once it is loaded): the tread under any
// x (T: where the feet go), the walk line (G: T smoothed, so the walk and the camera stay fluid over the steps), and the strips' places.
let INS = null;
function buildIns(W) {
  const m = W.man.meta, A = (n) => W.man.sprites[n][0] / W.man.sprites[n][1];
  const at = (w, u) => { const k = clamp(u, 0, 1) * 200, i = Math.min(199, Math.floor(k)); return lerp(w[i], w[i + 1], k - i); };
  const avg = (w, a, b) => { let t = 0; for (let i = a; i <= b; i++) t += w[i]; return t / (b - a + 1); };
  const w1 = m.in_s1.walk, w3 = m.in_s3.walk;
  // the passage flight: 13 m of painting from x 190, its landing level with the doorway (YD)
  const L1 = 190, W1 = 13, H1 = W1 / A('in_s1'), T1 = YD + avg(w1, 0, 30) * H1, t1 = (x) => T1 - at(w1, (x - L1) / W1) * H1;
  // the gallery: from the flight's top landing straight up to the chamber's floor (YTOP) at GAL1 + 1
  const xr0 = L1 + 0.95 * W1, Y1 = t1(xr0), xr1 = GAL1 + 1, sg = (YTOP - Y1) / (xr1 - xr0);
  // the flight down: flipped, so its top landing (the painting's right end) adjoins the chamber; scaled so it drops YTOP to YX
  const a3 = avg(w3, 0, 12), b3 = avg(w3, 188, 200), H3 = (YTOP - YX) / (a3 - b3), W3 = H3 * A('in_s3'), L3 = EXIT + 1.2 - W3, T3 = YX + a3 * H3;
  const t3 = (x) => clamp(T3 - at(w3, 1 - (x - L3) / W3) * H3, YX, YTOP);
  const T = (x) => (x < L1 ? YD : x < xr0 ? Math.min(t1(x), Y1) : x < xr1 ? Y1 + sg * (x - xr0) : x < L3 ? YTOP : x < L3 + W3 ? t3(x) : YX);
  const X0 = DOOR - 8, DX = 0.02, N = Math.ceil((EXIT + 10 - X0) / DX), tT = new Float32Array(N), tG = new Float32Array(N), tC = new Float32Array(N);
  for (let i = 0; i < N; i++) tT[i] = T(X0 + i * DX);
  const box = (src, r) => { const o = new Float32Array(N), k = Math.round(r / DX); let acc = 0, n = 0; for (let i = -k; i <= k; i++) { const j = clamp(i, 0, N - 1); acc += src[j]; n++; } for (let i = 0; i < N; i++) { o[i] = acc / n; acc += src[Math.min(N - 1, i + k + 1)] - src[Math.max(0, i - k)]; } return o; };
  tG.set(box(box(tT, 0.4), 0.4)); tC.set(box(tT, 0.07));
  const get = (t) => (x) => { const u = clamp((x - X0) / DX, 0, N - 1.001), i = Math.floor(u); return lerp(t[i], t[i + 1], u - i); };
  INS = { T: get(tT), G: get(tG), C: get(tC), L1, W1, H1, T1, xr0, xr1, Y1, sg, L3, W3, H3, T3 };
  // the flight's foot and head (for the walls and the ceiling that follow it)
  let xs0 = L1, xs1 = xr0; for (let x = L1; x < xr0; x += 0.02) { if (T(x) > YD + 0.04) { xs0 = x; break; } }
  for (let x = xr0; x > L1; x -= 0.02) { if (T(x) < Y1 - 0.04) { xs1 = x; break; } }
  let x3a = L3, x3b = L3 + W3; for (let x = L3; x < L3 + W3; x += 0.02) { if (T(x) < YTOP - 0.04) { x3a = x; break; } }
  for (let x = L3 + W3; x > L3; x -= 0.02) { if (T(x) > YX + 0.04) { x3b = x; break; } }
  Object.assign(INS, { xs0, xs1, s1: (Y1 - YD) / (xs1 - xs0), x3a, x3b, s3: (YX - YTOP) / (x3b - x3a) });
}
function insideY(x) { if (INS) return INS.G(x); if (x < GAL0 - 1.5) return YD; if (x < GAL1 + 1.5) return ramp(x, GAL0 - 1.5, GAL1 + 1.5, YD, YTOP, 0.12); if (x < OUT0 - 1.5) return YTOP; return ramp(x, OUT0 - 1.5, EXIT + 0.5, YTOP, YX, 0.16); }
function walkY(x) {
  if (x < BANKX + 1) return 0.95;
  if (x < STAIR0) return lerp(0.95, G0, sstep(BANKX + 1, BANKX + 6, x)) + 0.1 * sin(x * 0.09) * sstep(BANKX + 6, BANKX + 20, x) * (1 - sstep(STAIR0 - 6, STAIR0, x));
  if (x < DOOR - 1) return ramp(x, STAIR0, DOOR - 1, G0, YD, 0.14);
  if (x < EXIT + 1.5) return x < DOOR - 0.2 ? YD : insideY(x);
  if (x < STEP1) return ramp(x, EXIT + 1.5, STEP1, YX, G0, 0.16);
  return G0 + 0.12 * sin(x * 0.07) * sstep(STEP1, STEP1 + 8, x);
}
const V = { boat: true, W: null, moored: false, pitch: 0, inside: false, ph: 'out' };
// moored, the felucca is walked through: its floor, a step up onto the bow deck, the bank
function mooredY(x) { const u = (x - LANDX + SEATOFF) / FW + SEATU; if (u < 0.66) return 0.36; if (u < 0.74) return lerp(0.36, 0.95, sstep(0.66, 0.74, u)); if (u < 0.86) return 0.95; if (u < 0.91) return lerp(0.95, 1.18, sstep(0.86, 0.91, u)); return lerp(1.18, 0.95, sstep(0.91, 0.98, u)); }
export function egyptGround(x) {
  if (V.boat) return 0;
  if (V.moored && x < BANKX) return mooredY(x);
  return walkY(x);
}
// the signature painting's scale: on a portrait screen small enough that all three pyramids stand whole (they span 0.2-0.89 of it)
function sunZoom(asp) { return asp < 1 ? clamp(asp / (4096 / 1738) / 0.74, 0.22, 0.47) : 0.9; }
function sunPan(cx) { const asp = V.W && V.W.gfx ? V.W.gfx.cam.aspect : 1.7, fw = Math.min(0.999, asp / (4096 / 1738) / sunZoom(asp)), c = (asp < 1 ? 0.545 : 0.5) + 0.01 * clamp((cx - EXIT) / 30, 0, 1); return clamp((c - fw / 2) / (1 - fw), 0, 1); }
function boatY(x, t) { return sin(t * 0.9) * 0.014 + sin(t * 0.37 + 1) * 0.01; }
// half the frame's width (m) at a camera zoom z, read off the live camera (it already holds the narrow-screen pull-back)
function hwAt(z) { const W = V.W, c = W && W.gfx && W.gfx.cam, S = W && W.S; if (!c || !S || !S.zoom) return 9 * z; return c.position.z * Math.tan(c.fov * PI / 360) * c.aspect / (S.zoom * (1 - (S.push || 0)) + (S.push || 0) * S.zoom) * z; }
// clamp a camera zone's dx so the camper stays at least m of the frame's width in from either edge
// (the walking lead as main.js clamps it on screen: within 0.45 of the half width)
function leadAt(z) { const S = V.W && V.W.S, m = 0.45 * hwAt(z); return clamp(S ? S.lead || 0 : 0, -m, m); }
function keepIn(z, dx, m = 0.18) { const lead = leadAt(z), lim = hwAt(z) * (1 - 2 * m); return clamp(dx, -lim - lead, lim - lead); }
function egyptCam(x) {
  const asp = V.W && V.W.gfx ? V.W.gfx.cam.aspect : 1.7, tall = asp < 1, H = V.H || {};
  if (V.boat) {
    if (x < 14) return { zoom: tall ? 1.55 : 1.4, lift: 1.9 };                       // the opening: the river, the sail, the far pyramids
    if (H.cat >= 1 && H.cat < 5) return { zoom: tall ? 0.6 : 0.5, lift: tall ? -0.1 : -0.25, dx: tall ? 0.4 : -0.1 };   // Moss and the cat at the bow
    if (H.rope >= 1 && H.rope < 3) return { zoom: tall ? 0.72 : 0.58, lift: tall ? 0.4 : 0.35, dx: tall ? -1.6 : -2.8 };            // the rope
    return { zoom: tall ? 1.3 : 1.15, lift: tall ? 1.2 : 1.15, dx: tall ? bu(0.5) : 0 };
  }
  if (!V.boat && (H.kite === 1 || H.kite === 2 || H.kite === 6) && abs(x - KITEX) < 9) { const up = H.kite === 2 ? sstep(2.0, 3.5, H.kt) : 0, w = 1 - sstep(3, 7, abs(x - KITEX)), z = lerp(0.62, tall ? 0.85 : 1.0, up); return { zoom: z, lift: lerp(0.2, tall ? 1.0 : 0.55, up), dx: keepIn(z, w * (KITEX + (tall ? 0.4 : 0.6) - x - leadAt(z))) }; }   // the kite: in close on the boy, the camper, the kite
  if (H.sb && H.sb.t < 4.6) return { zoom: tall ? 0.55 : 0.56, lift: tall ? 0.05 : 0.1, dx: tall ? -0.62 * hwAt(0.55) - leadAt(0.55) : 1.7 };   // the threshold: the pair against the blaze
  // on from the threshold: widening as they walk; then, once the cat sits down to watch them go, eased (by distance walked) into the end shot
  if (H.sb && x > EXIT + 9) { const b = sstep(4.6, 8.0, H.sb.t), z = lerp(tall ? 0.55 : 0.56, tall ? 1.2 : 1.1, b), l = lerp(tall ? 0.05 : 0.1, tall ? 0.6 : 1.2, b), dx = keepIn(z, lerp(tall ? -0.62 * hwAt(0.55) - leadAt(0.55) : 1.7, tall ? 1.4 : 4.0, b), 0.2);
    if (!(H.cat >= 5 && H.catStay)) return { zoom: z, lift: l, dx };
    const e = sstep(END - 7.5, END - 3.5, x), cx = END - 6.5, ez = tall ? 0.42 : 0.95, edx = tall ? cx + 0.5 - x - leadAt(ez) : -3.0;
    return { zoom: lerp(z, ez, e), lift: lerp(l, tall ? 0.2 : 0.9, e), dx: lerp(dx, edx, e) }; }
  if (x > EXIT - 1 && !(H.cat >= 5 && H.catStay)) return { zoom: tall ? 1.25 : 1.1, lift: tall ? 0.6 : 1.2, dx: keepIn(tall ? 1.25 : 1.1, tall ? 2.5 : 7.0, 0.2) };   // out of the dark: the sunset
  if (x > DOOR - 0.5 && x < EXIT) {
    // (r19) the passage is a lit slot between the near floor and the near ceiling; at the head of its flight the ceiling ends and the
    // camera opens out and up on the towering Grand Gallery (the reveal), the walkers small at the foot of its courses
    const g0 = INS ? INS.xr0 - 1.2 : GAL0 - 2;
    if (x > g0 && x < GAL1 + 0.5) return { zoom: tall ? 0.9 : 1.35, lift: tall ? 1.0 : 2.0 };                   // the Grand Gallery
    if (x > OUT0 + 1 && x < EXIT - 1) return { zoom: tall ? 0.8 : 0.95, lift: tall ? 0.6 : 0.55 };              // the flight down
    // (r24) the King's Chamber framed as a room: the camera holds on the room's middle (the guardian, the sarcophagus) and stands back
    // and up enough to show its granite beams and the relieving chambers over them, the walkers small on its floor
    if (x > KC0 + 1.5 && x < OUT0 - 0.5) { const z = tall ? 0.8 : 0.92; return { zoom: z, lift: tall ? 0.9 : 1.0, dx: keepIn(z, KC0 + 7.2 - x - leadAt(z), 0.12) }; }
    return { zoom: tall ? 0.75 : 0.82, lift: tall ? 0.6 : 0.5 };
  }
  if (x > 156 && x < 172) return { zoom: tall ? 1.6 : 1.25, lift: tall ? 2.0 : 1.8 };                                // the Sphinx and the pyramid
  if (x > STAIR0 - 8 && x < DOOR) return { zoom: tall ? 1.35 : 1.12, lift: tall ? 2.0 : 1.4 };
  if (x > STEP1) return { zoom: tall ? 1.45 : 1.2, lift: tall ? 2.0 : 1.5 };
  if (x < BANKX + 5) return { zoom: tall ? 1.3 : 1.15, lift: tall ? 1.2 : 1.15 };   // ashore: as the boat's camera, so the hand-over never jumps
  return { zoom: tall ? 0.75 : 0.84, lift: tall ? 0.55 : 0.6 };
}
// the wind drives the boat: held, the old man sheets the sail in and it fills; let go and it eases the sheet and the boat glides on
function boatDrive(S, W, dt, want) {
  const gust = V.gust || 0, top = 2.3 + 0.5 * gust;
  V.fill = lerp(V.fill || 0.6, want > 0 ? 1 : 0.45, ease(dt, 1.2));
  S.vel += ((want > 0 ? top : 0.55) - S.vel) * (want > 0 ? 0.38 : 0.22) * dt;
  if (want < 0) S.vel = lerp(S.vel, 0.2, ease(dt, 1.1));
  if (S.busy > 0) S.vel = lerp(S.vel, 0.5, ease(dt, 1.4));
  if (V.slow) S.vel = Math.min(S.vel, V.slow);
  if (W.acts.cur && S.vel > 1.3) S.vel = lerp(S.vel, 1.3, ease(dt, 2));
  if (S.px > LANDX - 7) S.vel = Math.min(S.vel, 0.3 + (LANDX - S.px) * 0.42);   // gliding in to the bank
  S.vel = Math.max(0, Math.min(S.vel, 2.9));
  V.pitch = 0;
}

// ------------------------------------------------------------------ painted people and animals: poses of one figure, lined up by their feet
const MREF = { fi: ['fi0', 1.62], pe: ['pe6', 1.12], pf: ['pf0', 1.74], ct: ['ct0', 0.46], an: ['an0', 2.1] };
const HFIX = { la2: 1.55, la3: 1.4, la4: 0.62, la5: 0.6, la6: 0.7, la7: 0.62, la8: 0.5, la9: 0.48, la0: 1.0, la1: 3.2, la10: 3.4, an6: 0.34, an7: 0.42, an13: 0.5, an14: 0.5 };
function Hm(W, n) { if (HFIX[n]) return HFIX[n]; const p = n.replace(/\d+$/, ''), m = W.man.meta[n], r = MREF[p]; if (!m || !r) return 1; return m.oh * r[1] / W.man.meta[r[0]].oh; }
// o: {s scale, flip, shadow, dz, dip}; f.set(i) swaps to pose i at the bottom of a little dip of ONE opaque painting (never two figures);
// f.at(x, y) moves it; f.breathe: a slow breath in the height
function fig(W, L, poses, x, y, o = {}) {
  const k = o.s || 1, fl = !!o.flip, F = (n) => W.F(n);
  const sh = o.shadow === false ? -1 : L.put('shadow', x, y + 0.02, 0.12, { w: Math.min(1.6, Hm(W, poses[0]) * k * F(poses[0]).aspect * 0.75), ay: 0.5, mode: 3, alpha: o.shA || 0.42, dz: (o.dz || 0) - 0.01 });
  const ids = poses.map((n, i) => { const m = W.man.meta[n], ft = m ? m.foot : 0.5; return L.put(n, x, y, Hm(W, n) * k, { ax: fl ? 1 - ft : ft, ay: 0, flip: fl, root: 0.02, alpha: i ? 0 : 1, dz: o.dz, bright: o.bright || 1 }); });
  const sz = poses.map((n) => { const h = Hm(W, n) * k; return [h * F(n).aspect, h]; });
  const f = { cur: 0, vis: 0, a: 1, x, y, r: 0, br: o.breathe || 0, ph: x * 1.7, ids, sh, ht: 9, amp: o.dip || 0.06, gap: 0.08, dirty: true };
  f.set = (i) => { if (i !== f.cur) { f.cur = i; f.ht = 0; f.dirty = true; } };
  f.alpha = (a) => { f.a = a; f.dirty = true; };
  f.at = (nx, ny) => { f.x = nx; f.y = ny; f.dirty = true; };
  W.ticks.push((S, dt, T) => {
    f.ht += dt;
    if (f.vis !== f.cur && f.ht >= f.gap) { L.s.look(ids[f.vis], 0); f.vis = f.cur; f.dirty = true; }
    const anim = f.ht < 0.7;
    if (!f.dirty && !f.br && !anim) return;
    f.dirty = false;
    const sc = f.ht < f.gap ? 1 - f.amp * sm(f.ht / f.gap) : anim ? 1 - f.amp * Math.exp(-(f.ht - f.gap) * 8) * Math.cos((f.ht - f.gap) * 17) : 1;
    const bs = (f.br ? 1 + f.br * sin(T * 1.5 + f.ph) : 1) * sc, q = f.vis;
    L.s.look(ids[q], f.a); L.s.move(ids[q], f.x, f.y); L.s.size(ids[q], sz[q][0] * (2 - sc) * 0.5 + sz[q][0] * 0.5, sz[q][1] * bs); L.s.rot(ids[q], f.r);
    if (sh >= 0) { L.s.move(sh, f.x, f.y + 0.02); L.s.look(sh, (o.shA || 0.42) * f.a); }
  });
  return f;
}
// one painted creature whose painting is swapped frame to frame: b.show(name, flip, h), b.at(x, y, z), b.alpha(a)
function sprite(W, L, name, h0, o = {}) {
  const i = L.put(name, 0, -50, h0, { ax: 0.5, ay: o.ay !== undefined ? o.ay : 0, alpha: 0, root: 0, bright: o.bright || 1 });
  const b = { i, n: name, fl: false, h: h0, show(n, fl = false, h) { if (n !== b.n || fl !== b.fl) { b.n = n; b.fl = fl; L.s.frame(i, W.F(n), fl); } const hh = h || h0; L.s.size(i, hh * W.F(n).aspect, hh); return b; },
    at(x, y, z) { L.s.move(i, x, y, z); return b; }, alpha(a) { L.s.look(i, a); return b; }, rot(r) { L.s.rot(i, r); return b; } };
  return b;
}
// a rope (the painted straight rope, art pr2) from a to b, sagging by s metres in the middle (drawn as two straight halves)
function ropeL(W, L, n = 2, th = 0.03, o = {}) {
  const ids = []; for (let i = 0; i < n; i++) ids.push(L.put('pr2', 0, -50, th, { w: 1, ax: 0, ay: 0.5, root: 0, alpha: 0, bright: o.bright || 1 }));
  return { draw(a, b, s = 0, al = 1) { const P = []; for (let i = 0; i <= n; i++) { const t = i / n; P.push([lerp(a[0], b[0], t), lerp(a[1], b[1], t) - s * 4 * t * (1 - t)]); }
    for (let i = 0; i < n; i++) { const p = P[i], q = P[i + 1], dx = q[0] - p[0], dy = q[1] - p[1], len = Math.hypot(dx, dy) + 0.01;
      L.s.move(ids[i], p[0], p[1]); L.s.size(ids[i], len, th); L.s.rot(ids[i], Math.atan2(dy, dx)); L.s.look(ids[i], al); } },
  hide() { for (const i of ids) L.s.look(i, 0); } };
}

// ------------------------------------------------------------------ the boatman: a Tripo model rigged in Blender (art/egypt/boatman.glb),
// clips steer (loop), wave, point, reach, thanks, laugh; seated (bench 0.42 m over his floor), facing the bow; rendered into his own picture
let BSRC = null;
async function loadBoatman(W) {
  let C3; try { C3 = await import('./chars3d.js'); } catch (e) { console.warn('egypt: chars3d missing', e); return null; }
  if (!C3.ART3D.renderer) C3.ART3D.renderer = W.gfx.r;
  if (!BSRC) {
    const { GLTFLoader } = await import('../vendor/GLTFLoader.js');
    let g = null;
    for (let i = 0; i < 5 && !g; i++) { try { g = await new GLTFLoader().loadAsync('art/egypt/boatman.glb' + (i ? '?r=' + i : '')); } catch (e) { await new Promise((r) => setTimeout(r, 300 * (i + 1))); } }
    if (!g) { console.warn('egypt: boatman.glb missing'); return null; }
    BSRC = C3.prep3D(g); BSRC.clips = g.animations;
  }
  return { C3, src: BSRC };
}
const BF = [-0.62, 0.56, -0.04, 1.56], BS3 = 240;     // his render frame (m: left, right, bottom, top round his feet) and pixels a metre
const SHOTS = ['wave', 'point', 'reach', 'thanks', 'laugh'];
function boatmanClass(C3) {
  return class Boatman3D extends C3.Actor3D {
    constructor(src) {
      super();
      this.setup(src, Math.round((BF[1] - BF[0]) * BS3 / 2) * 2, Math.round((BF[3] - BF[2]) * BS3), BS3, Math.round(-BF[0] * BS3), Math.round(BF[3] * BS3));
      this.setPivot(0, 0);
      this.mixer = new THREE.AnimationMixer(this.rig.root); this.act = {}; this.dur = {}; this.w = {};
      for (const c of src.clips) { const a = this.mixer.clipAction(c); a.play(); a.setEffectiveWeight(0); a.timeScale = 0; this.act[c.name] = a; this.dur[c.name] = c.duration; this.w[c.name] = 0; }
      this.bone = {}; this.rig.mesh.skeleton.bones.forEach((b) => { this.bone[b.name] = b; });
      this.t = 0; this.shot = null; this.shotU = 0; this.v = new THREE.Vector3(); this.gL = [0.1, 0.7]; this.gR = [0.1, 0.6];
      this.update({ dt: 0 });
    }
    // s: {dt, shot (starts one of SHOTS, which then plays through once)}
    update(s) {
      const dt = s.dt || 0; this.t += dt;
      if (s.shot && this.act[s.shot] && this.shot !== s.shot) { this.shot = s.shot; this.shotU = 0; }
      if (this.shot) { this.shotU += dt / this.dur[this.shot]; if (this.shotU >= 1) this.shot = null; }
      const tw = { steer: 1 }; for (const k of SHOTS) tw[k] = 0;
      const sw = this.shot ? sstep(0, 0.12, this.shotU) * (1 - sstep(0.86, 1, this.shotU)) : 0;
      tw.steer *= 1 - sw; if (this.shot) tw[this.shot] = sw;
      let tot = 0; for (const k in tw) { if (!this.act[k]) continue; this.w[k] = lerp(this.w[k], tw[k], dt ? ease(dt, k === this.shot ? 30 : 5) : 1); tot += this.w[k]; }
      const D = this.dur;
      for (const k in tw) { const a = this.act[k]; if (!a) continue; a.setEffectiveWeight(this.w[k] / (tot || 1)); a.time = k === 'steer' ? this.t % D.steer : this.shot === k ? Math.min(this.shotU * D[k], D[k] - 1e-4) : 0; }
      this.mixer.update(0);
      this.pivot.rotation.set(0, -0.42, 0);             // a quarter turn toward us, so his face and his hands read
      this.scene.updateMatrixWorld(true);
      const gp = (b, o) => { if (!b) return; this.v.set(0, 0, 0); b.localToWorld(this.v); o[0] = this.v.x; o[1] = this.v.y; };
      gp(this.bone.grip_L, this.gL); gp(this.bone.grip_R, this.gR);
      this.draw();
    }
  };
}

// ------------------------------------------------------------------ the riders off the boat (the reverse of W.toBoat)
function toFoot(W) {
  const oc = W.camper, od = W.dog; W.boatImg = null; W.boatLift = 0; W.hullDx = 0;
  W.makeChars();
  for (const k of ['lantern', 'look', 't']) if (oc[k] !== undefined) W.camper[k] = oc[k];
  for (const k of ['wag', 't']) if (od[k] !== undefined) W.dog[k] = od[k];
  W.dog.sit = 1;   // (he was sitting in the bow: the fresh rig starts seated, so its sit spring does not stand him up in one frame)
  for (const [b, who] of W.charB) b.mat.uniforms.uTex.value = who === 'camper' ? W.camper.tex : W.dog.tex;
  for (const c of [oc, od]) { if (c.dispose) c.dispose(); else c.tex.dispose(); }
  // (the riders' mirror images fade out over half a second in the chapter's tick, not in one frame)
  V.reflFade = { t: 0, list: ['dogR', 'camperR'].map((k) => W[k]).filter(Boolean) }; for (const k of ['dogR', 'camperR']) W[k] = null;
  for (const k of ['hullR', 'hullB']) if (W[k]) { W[k].s.mesh.visible = false; W[k] = null; }
  W.shadows.s.look(0, 0.8); W.shadows.s.look(1, 0.7);
}

// ------------------------------------------------------------------ build
async function egyptBuild(W) {
  const R = W.R, rnd = (a, b) => a + R() * (b - a);
  Object.assign(V, { boat: true, W, moored: false, pitch: 0, inside: false, ph: 'out', gust: 0, fill: 0.6, slow: 0, cx: null, sw: null, ci: null, ciG: null, di: null });
  const H = { cat: 0, rope: 0 }; V.H = H; const ranges0 = [];
  W.camIn = null; W.dogIn = null;
  await W.loadArt('egypt');
  buildIns(W);
  W.common();
  const A = (list, h, page, o = {}) => { for (const n of list) W.art(n, h, { page, ...o }); };
  // ---- art onto atlas pages: 1 land and plants, 2 people and animals, 3 boat, rig, village, sphinx, 4 pyramid faces, props, bits
  A(['pl0', 'pl1', 'pl2', 'pl3', 'pl9'], 520, 1); A(['pl4', 'pl5', 'pl6', 'pl7', 'pl8'], 300, 1); A(['bn1', 'bn2'], 200, 1); A(['ds1', 'ds2', 'ds3'], 200, 1); A(['la10'], 420, 1); A(['la1', 'la0'], 220, 1); W.art('ds5', 160, { page: 2, as: 'blk2' }); W.art('pr3', 200, { page: 1, as: 'post1' });
  await W.breathe();
  A(['fi0', 'fi1', 'fi2', 'fi4', 'fi5', 'fi6', 'fi7', 'pe0', 'pe1', 'pe2', 'pe3', 'pe4', 'pe9', 'pe5', 'pe6', 'pe7', 'pe8', 'pf0', 'pf1', 'pf2', 'pf3', 'pf4', 'pf5', 'pf6', 'pf7', 'pf8', 'pf9'], 300, 2);
  A(['ct0', 'ct1', 'ct2', 'ct3', 'ct4', 'ct5', 'ct6', 'ct7', 'ct8', 'ct9', 'ct10', 'ct11', 'ct12', 'ct13', 'ct14'], 130, 2);
  A(['an0', 'an1', 'an2', 'an3', 'an4', 'an5', 'an6', 'an7', 'an8', 'an9', 'an10', 'an11', 'an12', 'an13', 'an14'], 170, 2); A(['la2', 'la3'], 200, 2); A(['la4', 'la5', 'la6', 'la7', 'la8', 'la9'], 110, 2);
  await W.breathe();
  W.art('felucca', 560, { page: 3 }); A(['sl0'], 1000, 3); A(['vg0', 'vg1', 'vg2', 'vg3', 'vg4'], 460, 3); W.art('ds0', 620, { page: 3 });
  await W.breathe();
  W.art('py0', 1100, { page: 4 }); W.art('pz0', 1150, { page: 4 }); A(['ib0', 'ib1', 'ib2', 'ib3', 'ib4', 'ib5', 'ib6', 'ib7', 'ib8', 'ib9', 'ib10', 'ib11', 'ib12', 'ib13', 'ib14'], 130, 4);
  A(['pr0', 'pr1', 'pr3', 'pr4', 'pr5'], 260, 4); W.art('pr2', 24, { page: 4 }); A(['nt0', 'nt1', 'nt3', 'nt4'], 220, 4); A(['sl2', 'sl4', 'sl5'], 140, 4);
  // the inside (r19): 5 the gallery wall and the chamber, 6 the passage walls, ceiling, torches and the light shaft, 7 the floors
  A(['in_gwx'], 820, 5); A(['in_kc'], 860, 5); A(['in_j', 'in_jt'], 600, 5); W.def('glowA5', 128, 128, (c, w, h) => PT.glow(c, w, h, '#ffb060'), 1, 5); W.art('sl3', 60, { page: 4 });
  A(['in_wx', 'in_cex', 'in_ce'], 620, 6); A(['in_sh'], 520, 6); A(['it0', 'it1'], 260, 6); W.def('glowA6', 128, 128, (c, w, h) => PT.glow(c, w, h, '#ffa850'), 1, 6);
  A(['in_s1x'], 640, 7); A(['in_s3x'], 760, 7); A(['in_rl', 'in_r', 'in_fl', 'in_f'], 520, 7); A(['in_sc'], 420, 7);
  W.def('glowA3', 128, 128, (c, w, h) => PT.glow(c, w, h, '#ffa850'), 1, 3);
  W.def('glowA4', 128, 128, (c, w, h) => PT.glow(c, w, h, '#ffa850'), 1, 4);
  W.def('glowA2', 128, 128, (c, w, h) => PT.glow(c, w, h, '#ffb060'), 1, 2);
  W.def('spray', 32, 32, (c, w, h) => PT.softDot(c, w, h, '#ffffff', 0.9));
  W.boatPrep(HULL);
  await W.breathe();
  const F = (n) => W.F(n), asp = (n) => F(n).aspect;
  // every mesh made from here to the interior's start is the outside; the interior is its own range (shown one at a time)
  const OUTA = W.order;

  // ================================================================ sky, river, far bank (the painted backdrop carries its own mirror image)
  W.backdrop({ a: W.tex.back, b: W.tex.back2, aspect: W.man.back.back[0] / W.man.back.back[1], sun: [0.84, 0.6], zoom: 1.06, vo: 0, haze: [0.38, 0.48, 0, 0], sky: [0.6, 0.98, 0.006, 0.01] });
  W.toFront();
  // the far desert rising behind the bank once the river turns away (a sand fill, gently up out of the water: no cut edge)
  const farR1 = W.ridge({ z: -150, fn: (x) => lerp(-30, 2.2 + 0.6 * sin(x * 0.03), sstep(BANKX - 20, BANKX + 40, x)), top: v3('#e8c890'), bot: v3('#d8b078'), gradH: 4, fog: 0.35, grain: 0.04, ns: 0.05 });
  const farDunes = W.layer(-60, { cap: 40, fog: 0.25, page: 1 });
  { const L = farDunes; for (let x = BANKX + 34; x < LEN + 60; x += rnd(24, 34)) { const n = R() < 0.5 ? 'ds1' : 'ds3', h = rnd(4.5, 6.5); if (x < 178) continue; L.put(n, x, -0.9, h, { ax: 0.5, ay: 0, flip: R() < 0.5, root: 0.2, bright: 0.98 }); } }
  // (the middle-distance desert: sunlit sand in soft dunes, its top a rolling dune line, never a dark streaky band)
  const farR2 = W.ridge({ z: -40, fn: (x) => lerp(-3, (1.3 + 0.45 * sin(x * 0.05 + 1) + 0.28 * sin(x * 0.13 + 2.1) + 0.12 * sin(x * 0.31 + 0.4)) * lerp(0.3, 1, sstep(152, 172, x)), sstep(BANKX - 4, BANKX + 24, x)), top: v3('#ecc890'), bot: v3('#dcb27a'), gradH: 3, fog: 0.16, grain: 0.04, ns: 0.05, gtex: W.tex.ground, gtexS: 0.12, gdark: 0.72, mist: 0.2, mistH: 3 });
  // the river: from the far bank (z -14) to the lens, drawn after the far land so the land never covers it; past the landing it melts
  // out over 9 m with a wandering edge (the shore running back into the distance), and the sand beyond shows
  const [wx0, wx1] = W.span(-200);
  W.makeWater({ x0: wx0 - 200, x1: BANKX + 3, y: 0, zFar: -14.5, zNear: 60, deep: v3('#3a5a6a'), glint: 0.9, calm: 0.85, stretch: 0.8 });
  // far feluccas on the river, their sails catching the dawn, drifting
  const FFL = W.layer(-14.2, { cap: 8, dynamic: true, page: 1, fog: 0.12 }), farF = [];
  for (const [x, v, h] of [[30, 0.25, 1.6]]) farF.push({ x, v, i: FFL.put('la1', x, -0.05, h, { ax: 0.5, ay: 0, root: 0.02 }), r: FFL.put('la1', x, -0.02, -h * 0.7, { ax: 0.5, ay: 0, mode: 2, alpha: 0.32, bright: 0.7 }) });
  // the far bank of the river: palms, a few mud houses and a dome, sandbank strips at the water
  const BANKZ = -13;
  { const L = W.layer(BANKZ - 0.6, { cap: 40, fog: 0.05, page: 1 }); for (let x = -30; x < BANKX + 8; x += rnd(9, 13)) onWater(L, 'bn2', x, 0, rnd(1.6, 2.2) * 1, { sink: 0.25, flip: R() < 0.5, bright: 0.95, root: 0.05 }); }
  { const L = W.layer(BANKZ, { cap: 120, fog: 0.04, page: 1 });
    for (let x = -20; x < BANKX - 17; x += rnd(6, 12)) { if (abs(x - WHX) < 4 || abs(x - VILX) < 9) continue; const n = ['pl0', 'pl1', 'pl2', 'pl9', 'pl2', 'pl3'][(R() * 6) | 0], h = n === 'pl9' ? rnd(1.8, 2.4) : n === 'pl3' ? rnd(2.4, 3.2) : rnd(3.0, 4.6); onWater(L, n, x, 0.15, h, { sink: 0.02, flip: R() < 0.5, sway: 0.02, wl: 1, bright: 0.9 + R() * 0.1, leaf: 0 }); } }
  await W.breathe();
  // the village on the far bank: houses, the pigeon tower, palms; a woman washing at the water, children splashing
  const VL = W.layer(BANKZ + 0.5, { cap: 20, page: 3, fog: 0.08 });
  for (const [x, n, h] of [[VILX - 7, 'vg0', 6.2], [VILX - 1.5, 'vg1', 3.2], [VILX + 4, 'vg2', 4.6], [VILX + 10, 'vg4', 3.0]]) VL.put(n, x, 0.15 - h * 0.04, h, { ax: 0.5, ay: 0, root: 0.03, bright: 0.95 });
  const VPL = W.layer(BANKZ + 0.8, { cap: 20, dynamic: true, page: 2, fog: 0.06 });
  const washer = fig(W, VPL, ['pf2', 'pf3'], VILX - 3.5, 0.12, { shadow: false, breathe: 0.005 });
  const kids = fig(W, VPL, ['pf4'], VILX + 1.6, -0.06, { shadow: false, breathe: 0.01, dip: 0.05 });
  // pigeons circling the tower and settling on it
  const PG = W.layer(BANKZ + 0.7, { cap: 10, dynamic: true, page: 2, fog: 0.05 }), pigs = [];
  for (let i = 0; i < 7; i++) pigs.push({ b: sprite(W, PG, 'an10', 0.3, { ay: 0.5 }), ph: i * 0.9, r: 1.6 + R() * 1.2, k: i });
  // a palm leaning over the far bank's water
  const WH = W.layer(BANKZ + 0.4, { cap: 4, dynamic: true, page: 1, fog: 0.06 }), whD = 3.4;
  onWater(WH, 'pl1', WHX, 0.1, 6.5, { sink: 0.02, wl: 1, bright: 0.92, flip: true });
  
  W.mist(BANKZ - 0.3, 0.6, 5, { alpha: 0.03, scale: 0.03, speed: 0.01, glow: 0.8 });
  await W.breathe();

  // ================================================================ egrets on a sandbar, the buffalo in the shallows, the fisherman
  const EZ = -8, EL = W.layer(EZ - 0.3, { cap: 6, page: 1, fog: 0.04 }); onWater(EL, 'bn2', EGX + 1, 0, 1.3, { sink: 0.55, bright: 0.95 });
  const EB = W.layer(EZ, { cap: 12, dynamic: true, page: 2, fog: 0.03 }), egrets = [];
  for (let i = 0; i < 4; i++) { const b = sprite(W, EB, 'la4', 0.62); const x = EGX - 1.2 + i * 1.0 + R() * 0.4; b.show(i % 2 ? 'la5' : 'la4', i === 2).at(x, 0.12, EZ).alpha(1); egrets.push({ b, x, y: 0.12, st: 0, t: 0, vx: 0, vy: 0, ph: R() * 6, fl: i === 2 }); }
  const BZ = -11.2, BL = W.layer(BZ, { cap: 12, dynamic: true, page: 2, fog: 0.04 });
  const buff = fig(W, BL, ['la2', 'la3'], BUF, -0.12, { shadow: false, breathe: 0.004 });
  const buffR = BL.put('la2', BUF, -0.04, -Hm(W, 'la2') * 0.7, { ax: W.man.meta.la2.foot, ay: 0, mode: 2, alpha: 0.3, bright: 0.7 });
  const bEg = BL.put('la4', BUF - 0.3, Hm(W, 'la2') * 0.8, 0.5, { ax: 0.5, ay: 0, flip: true });
  // ripples
  const RP = W.layer(-0.3, { cap: 48, dynamic: true });
  const rings = []; for (let i = 0; i < 44; i++) rings.push({ i: RP.put('ring', 0, -50, 0.1, { ax: 0.5, ay: 0.5, mode: 3, alpha: 0 }), life: 1, x: 0, z: 0, w: 1, a: 0.5, sp: 2.6 });
  let rk = 0; const ripple = (x, z, w, a = 0.5, sp = 2.6) => { const r = rings[rk++ % rings.length]; r.life = 0; r.x = x; r.z = z; r.w = w; r.a = a; r.sp = sp; };
  // the fisherman standing in his little rowboat: he throws his net, it opens in the air, lands, sinks; he hauls it in with fish, waves
  const FZ = -5.5, FB = W.layer(FZ - 0.05, { cap: 4, dynamic: true, page: 1 });
  const fboat = { i: FB.put('la0', FISHX, -0.05, 1.0, { ax: 0.5, ay: 0, root: 0.03 }), r: FB.put('la0', FISHX, -0.02, -0.85, { ax: 0.5, ay: 0, mode: 2, alpha: 0.4, bright: 0.7 }) };
  const FP = W.layer(FZ - 0.1, { cap: 10, dynamic: true, page: 2 });
  const fisher = fig(W, FP, ['fi0', 'fi1', 'fi2', 'fi7', 'fi4', 'fi5', 'fi6'], FISHX - 0.3, 0.34, { shadow: false, breathe: 0.004 });
  const NL = W.layer(FZ + 0.1, { cap: 4, dynamic: true, page: 4 }), net = sprite(W, NL, 'nt1', 1.2, { ay: 0.5 });
  // the near half of his boat in front of his feet
  const FBN = W.layer(FZ - 0.08, { cap: 2, dynamic: true, page: 1 });
  const fbnF = (() => { const f = W.F('la0'); return f ? { ...f, v1: f.v0 + (f.v1 - f.v0) * 0.57, aspect: f.aspect / 0.57 } : null; })(), fbn = fbnF ? FBN.s.add(fbnF, FISHX, -0.05, FZ - 0.08, 0.57, { ax: 0.5, ay: 0, root: 0.03 }) : -1;
  await W.breathe();

  // ================================================================ the landing bank, the village lane, the desert (far to near: all of it
  // stands behind the walk's ground, so it is made before that ground; the walkers' near things after it)
  const VZ = -2.6;
  // the Sphinx, whole, on the plateau beyond the lane
  // (r24) its own darker, unhazed tone (backlit stone), so its outline reads against the paler, hazier pyramids
  const SPZ = -18;
  // (r25, owner v3.5 2:27: "as the character is moving, the Sphinx is also moving, and part of the Sphinx covers the pyramid") the Sphinx
  // now belongs to the painted backdrop: every frame it is placed where a fixed spot of the desert painting (back2: u 0.73 from the left,
  // v 0.405 from the bottom: right of the great pyramid's base and clear of the middle one's, desert between) is on screen, at the painting's own scale, so it moves
  // exactly with the painted pyramids at every camera position and zoom; it shows only while that painting is the backdrop
  // (r26, owner 2026-12-01: "just remove the Sphinx") SPH.on = false: the Sphinx is no longer shown anywhere; its sprites stay at alpha 0
  const SPH = { on: false, u: 0.73, v: 0.405, h: 0.15 }, sphL = W.layer(SPZ, { cap: 4, page: 3, dynamic: true, fog: 0, bright: 0.86 });
  SPH.sh = sphL.put('shadow', 0, -50, 0.5, { w: 3, ay: 0.5, mode: 3, alpha: 0 }); SPH.i = sphL.put('ds0', 0, -50, 1, { root: 0.1, bright: 0.86, alpha: 0 });
  // (at sunset only) a band of far dunes between the walk and the painted pyramids: they stand beyond it, not on the walk line
  const sunDunes = W.layer(-24, { cap: 20, page: 1, fog: 0.1, bright: 0.62 });
  for (let x = EXIT - 30, k = 0; x < LEN + 40; x += rnd(9, 13), k++) sunDunes.put(k % 2 ? 'ds1' : 'ds3', x, -1.2, rnd(2.2, 2.8), { ax: 0.5, ay: 0, flip: R() < 0.5, root: 0.2, bright: 0.62 });
  sunDunes.s.mesh.visible = false;
  // the middle ground: the same sand as the walk, from the bank to the pyramid's foot, a gently rolling top a few metres behind the walk line
  W.ridge({ z: -9.6, fn: (x) => (x < BANKX - 1 ? -20 : lerp(-1.0, walkY(x) + 0.22 + 0.16 * sin(x * 0.21) + 0.09 * sin(x * 0.53 + 1.3), sstep(BANKX - 1, BANKX + 3, x)) - (x > DOOR - 2 ? 30 : 0)), step: 0.2, top: v3('#d8b080'), bot: v3('#cfa472'), gradH: 2.4, gtex: W.tex.ground, gtexS: 0.35, gdark: 0.55, grain: 0.05, ns: 0.06, edge: 0.3, fog: 0.03 });
  // low ridges of fallen blocks and sand
  // (their feet feathered into the sand, artgen/egypt_embed.py; a soft shadow on the side away from the sun, drawn under them)
  { const L = W.layer(-9, { cap: 40, page: 1, fog: 0.05 }), runs = []; for (let x = 150; x < LEN + 20; x += rnd(9, 14)) { if (x > STAIR0 - 4) continue; runs.push([x, R() < 0.5 ? 'ds2' : 'ds3', rnd(1.6, 2.4), R() < 0.5]); }
    for (const [x, n, h] of runs) L.put('shadow', x - 0.08 * h * asp(n), walkY(x) - 0.55, 0.45, { w: h * asp(n) * 0.6, ay: 0.5, mode: 3, alpha: 0.18 });
    for (const [x, n, h, fl] of runs) L.put(n, x, walkY(x) - 1.0, h, { flip: fl, root: 0.2 }); }
  // palms behind the lane, houses along its far side
  { const L = W.layer(-7.5, { cap: 30, page: 1, fog: 0.05 }); for (let x = BANKX; x < 156; x += rnd(3.5, 6)) L.put(R() < 0.6 ? 'pl0' : R() < 0.5 ? 'pl1' : 'pl2', x, walkY(x) - 0.2, rnd(6.5, 9.5), { flip: R() < 0.5, root: 0.04, leaf: -0.25, contact: 0.5, gy: walkY(x) }); }
  { const L = W.layer(-6.0, { cap: 20, page: 3, fog: 0.03 });
    for (const [x, n, h] of [[126, 'vg0', 6.4], [133, 'vg2', 4.6], [139.5, 'vg1', 3.4], [146, 'vg4', 3.1]]) { L.put('shadow', x, walkY(x) + 0.02, 0.4, { w: h * asp(n) * 0.8, ay: 0.5, mode: 3, alpha: 0.35 }); L.put(n, x, walkY(x) - 0.24, h, { root: 0.05, bright: 0.96 }); } }
  // the camels resting with their driver
  const CZ = -4.6, CL = W.layer(CZ, { cap: 20, dynamic: true, page: 2 });
  const camels = [fig(W, CL, ['an1'], 156.0, walkY(156), { breathe: 0.005 }), fig(W, CL, ['an0', 'an2'], 159.4, walkY(159.4), { breathe: 0.004, flip: true })];
  const driver = fig(W, CL, ['pf0', 'pf1'], 161.4, walkY(161.4), { flip: true, breathe: 0.005 });
  // people of the lane
  const LP = W.layer(-3.6, { cap: 40, dynamic: true, page: 2 });
  const baker = fig(W, LP, ['pe0', 'pe1'], 129.6, walkY(129.6), { dz: 0.1, breathe: 0.005 });
  const tea = fig(W, LP, ['pe2', 'pe3'], 145.4, walkY(145.4), { breathe: 0.006 });
  const beads = fig(W, LP, ['pe4', 'pe9'], 137.0, walkY(137.0), { breathe: 0.005, dz: 0.3 });
  const LA = W.layer(-3.4, { cap: 24, dynamic: true, page: 2 }), hens = [];
  for (const [x, n] of [[131.8, 'an6'], [133.2, 'an7'], [141.6, 'an6']]) hens.push({ x, x0: x, n, fl: R() < 0.5, t: R() * 3, b: sprite(W, LA, n, Hm(W, n)) });
  const goats = [fig(W, LA, ['an4'], 150.5, walkY(150.5), { s: 0.45, breathe: 0.006 }), fig(W, LA, ['an5'], 152.2, walkY(152.2), { s: 0.45, flip: true, breathe: 0.006 })];
  // the pyramid's face: the corner of the Great Pyramid seen close, its entrance stair (flipped: the steps rise to the right to the door);
  // (big enough that its cut right edge, the corner of the pyramid, stays past the frame until the doorway goes dark)
  const PYH = 26, PYW = PYH * asp('py0'), PYX = DOOR + 0.3 - 0.038 * PYW, PYB = YD - 0.366 * PYH;
  { const L = W.layer(-2.9, { cap: 4, page: 4 }); L.put('py0', PYX, PYB, PYH, { ax: 0.5, ay: 0, flip: true, root: 0.02 }); }
  await W.breathe();
  // the high door on the far face and its stair down (out of the dark into the sunset)
  const PZH = 14, PZW = PZH * asp('pz0');
  { const L = W.layer(-2.9, { cap: 4, page: 4 }); L.put('pz0', EXIT + PZW * 0.02, YX - 0.34 * PZH, PZH, { ax: 0.5, ay: 0, root: 0.02 }); }
  // reeds, papyrus and stones where the bank meets the river: its end is a bank, not a cut
  { const L = W.layer(VZ - 0.2, { cap: 12, page: 1 }); for (const [dx, n, h] of [[-1.6, 'pl4', 2.2], [-0.8, 'pl5', 1.3], [0.2, 'pl4', 1.8], [-2.4, 'pl6', 0.9]]) onWater(L, n, BANKX + dx, -0.02, h, { sink: 0.1, sway: 0.04, flip: R() < 0.5 }); }
  // the walk's ground (inside the pyramid it is the inside's own floor)
  W.groundRidge({ z: VZ, fn: (x) => (x < BANKX - 9 ? -20 : x < BANKX - 1.2 ? lerp(-1.2, 0.0, sstep(BANKX - 9, BANKX - 1.2, x)) : x < BANKX + 0.6 ? lerp(0.0, walkY(x), sstep(BANKX - 1.2, BANKX + 0.6, x)) : x > DOOR - 0.5 && x < (DOOR + EXIT) / 2 ? YD : x < EXIT + 1.5 && x > DOOR ? YX : walkY(x)), step: 0.2,
    top: v3('#d8b080'), bot: v3('#c49a68'), gradH: 3, gtex: W.tex.ground, ptex: W.tex.ground, gtexS: 0.35, gdark: 0.35, grain: 0.05, ns: 0.06, path: 0, crestAO: 0.15, edge: 0.2, slopeK: 0, floorX: 1 });
  // (the pyramid's foot, x 176-DOOR) the sand there is an upright painted face on the walk's own plane, not a projected floor: on the
  // rising approach the projected floor crept against the pyramid's base (owner r14 #10); this face moves with the base, no creep
  // (only a band: from the walk line down to y 0.85, the rows that crept; the floor under the walkers' feet stays the projected floor)
  W.ridge({ z: VZ + 0.01, fn: (x) => (x < 176 || x > DOOR - 0.5 ? -40 : walkY(x) - 0.12 * (1 - sstep(176, 180, x)) - 0.6 * sstep(DOOR - 4, DOOR - 0.6, x)), bottom: 0.85, step: 0.2, top: v3('#d8b080'), bot: v3('#d0a670'), gradH: 1.2, gtex: W.tex.ground, gtexS: 0.35, gdark: 0.35, grain: 0.05, ns: 0.06, edge: 0.2 });
  // the river again in front of the bank's foot: it shallows over the sand and melts out onto the beach (no cut edge where land meets water)
  const nearW = new Water({ x0: BANKX - 32, x1: BANKX + 6, y: 0, zFar: VZ + 0.1, zNear: 60, deep: v3('#3a5a6a'), glint: 0.9, calm: 0.85, stretch: 0.8 }, null);
  W.keep(nearW); W.add(nearW.mesh); for (const k of ['uLineY', 'uSkyC', 'uBack']) nearW.u[k] = W.water.u[k];
  // the boy and his kite, in front of the ground's far edge
  const KX = KITEX, KS = KITEX + 0.95, KB = W.layer(-2.0, { cap: 10, dynamic: true, page: 2 });
  const boy = fig(W, KB, ['pe6', 'pe5', 'pe7'], KX + 2.05, walkY(KX + 2.05), { breathe: 0.006, dip: 0.05 });
  const KL = W.layer(-1.9, { cap: 14, dynamic: true, page: 4 }), kite = sprite(W, KL, 'ib7', 0.9, { ay: 0.5 }), kstr = ropeL(W, KL, 8, 0.02, { bright: 0.9 });
  // more life: a girl who claps for the kite, a boy riding his donkey slowly up the lane, a hoopoe on a block, a desert fox by the
  // Sphinx's ridge, kites (the birds) wheeling high, pigeons that burst off the dovecote, the oven's smoke, the boy's kite far off at sunset
  const girl = fig(W, KB, ['pe8'], KX + 5.4, walkY(KX + 5.4), { breathe: 0.008, dip: 0.04 });
  const RL = W.layer(-3.9, { cap: 6, dynamic: true, page: 2 }), rider = fig(W, RL, ['pf5'], BANKX + 7.8, walkY(BANKX + 7.8), { breathe: 0.004, shA: 0.35 });
  const BL2 = W.layer(-8.8, { cap: 8, dynamic: true, page: 2, fog: 0.04 });
  BL2.put('shadow', HOOPX - 0.22, walkY(HOOPX) + 0.02, 0.32, { w: 1.3, ay: 0.5, mode: 3, alpha: 0.3 });   // (its shadow, away from the sun)
  BL2.put('blk2', HOOPX, walkY(HOOPX) - 0.24, 0.85, { ax: 0.5, ay: 0, root: 0.12, contact: 0.9, gy: walkY(HOOPX) + 0.02, bright: 0.78 });
  const hoopoe = sprite(W, BL2, 'an13', 0.5); hoopoe.show('an13', true, 0.5).at(HOOPX, walkY(HOOPX) + 0.56, -8.8).alpha(1);
  const fox = sprite(W, BL2, 'an14', 0.5); fox.show('an14', false, 0.5).at(170.2, walkY(170.2) + 0.15, -8.8).alpha(1);
  const SKB = W.layer(-40, { cap: 6, dynamic: true, page: 2, fog: 0.2 }), raptors = [0, 1].map((k) => ({ b: sprite(W, SKB, 'an12', 1.1, { ay: 0.5 }), k }));
  const DOVE = W.layer(-5.8, { cap: 10, dynamic: true, page: 2 }), doves = []; for (let i = 0; i < 6; i++) doves.push({ b: sprite(W, DOVE, 'an10', 0.32, { ay: 0.5 }), vx: 1.5 + R() * 1.5, vy: 1.2 + R(), ph: R() * 6, x: 0, y: 0 });
  const FARK = W.layer(-30, { cap: 2, dynamic: true, page: 4, fog: 0.15 }), farKite = sprite(W, FARK, 'ib7', 0.7, { ay: 0.5 });
  // the lane's near edge: pots, a jar on its stand, sacks and baskets, dark and soft by the lens (never on the walking line)
  { const L = W.layer(1.3, { cap: 12, page: 4 }); for (const [x, n, h] of [[127.6, 'pr4', 0.9], [131.4, 'ib11', 0.5], [138.6, 'pr5', 0.85], [143.2, 'ib14', 0.45], [149.5, 'ib11', 0.55]]) L.put(n, x, walkY(x) - 0.95, h, { ax: 0.5, ay: 0, root: 0.06, bright: 0.55, flip: x > 140 }); }
  // grass, rocks and blocks near the lens along the walk
  { const L = W.layer(1.6, { cap: 60, page: 1 }); for (let x = BANKX + 1; x < LEN + 6; x += rnd(5, 11)) { if (x > STAIR0 - 3 && x < STEP1 + 2) continue; const n = R() < 0.6 ? 'pl8' : 'pl6'; L.put(n, x, walkY(x) - 0.5, rnd(0.6, 1.0), { flip: R() < 0.5, root: 0.3, bright: 0.7 }); } }
  const OUTB = W.order;

  // ================================================================ INSIDE (r19): the passage, the Grand Gallery, the King's Chamber, the way out
  // Two planes only, so nothing slides against anything: the far plane (z WALLZ: the walls of every room set in one continuous masonry)
  // and the walkers' own plane (z ~0: every floor is an upright painted face whose tread is the walk line, and below the floors and
  // above the near ceiling the same masonry carries on). Darkness only where it is depth; the light is the lantern's and the torches'.
  const INA = W.order, I = INS, TM = 6, WALLZ = -3.2;
  // masonry: the painted tile (art/egypt/masonry.jpg) repeated, laid to world x / y so overlapping pieces of it meet without a seam
  const mas = (L, xa, xb, ya, yb, o = {}) => L.s.add({ u0: xa / TM, u1: xb / TM, v0: ya / TM, v1: yb / TM, aspect: (xb - xa) / (yb - ya) }, xa, ya, L.z, yb - ya, { w: xb - xa, ax: 0, ay: 0, root: 0, ...o });
  // a tilted piece of it hung under (or over) a tilted strip: anchored at a corner, turned with the strip
  const masT = (L, x, y, w, h, th, ay, o = {}) => L.s.add({ u0: x / TM, u1: (x + w) / TM, v0: 0, v1: h / TM, aspect: w / h }, x, y, L.z, h, { w, ax: 0, ay, rot: th, root: 0, ...o });
  { const FM = W.layer(WALLZ - 0.1, { cap: 2, tex: W.tex.masonry }); mas(FM, DOOR - 40, EXIT + 40, -30, 45, { bright: 0.78 }); }
  // the passage walls (the hieroglyph band, v 0.29 of the painting, at shoulder height): level over the landing, tilted with the flight;
  // the same down the way out (level at its head, tilted down the flight, level again at its foot)
  const WL = W.layer(WALLZ, { cap: 12, page: 6 }), HW = 5.2, BAND = 1.75, BV = 1 - 0.29;
  const wallAt = (x, y, sl) => WL.put('in_wx', x, y, HW, { ax: 0, ay: BV, rot: Math.atan(sl), root: 0 });
  wallAt(I.L1 - 4, YD + BAND, 0); wallAt(I.xs0 - 1, YD + BAND - I.s1, I.s1);
  wallAt(I.x3a - 9, YTOP + BAND, 0); wallAt(I.x3a - 1, YTOP + BAND - I.s3, I.s3); wallAt(I.x3b - 1, YX + BAND, 0);
  // the Grand Gallery's corbelled wall, tilted to the climb, its foot just under the floor's back edge; the King's Chamber set in the
  // masonry over its top end (the room's back-wall foot, v 0.84 of the painting, at the chamber's floor; its low door at the left)
  const GW = W.layer(WALLZ + 0.005, { cap: 8, page: 5 }), thG = Math.atan(I.sg);
  // (r22: begun 0.8 m further back, so its soft left end always lies behind the passage's stone mass and the lit wall is solid right up to
  // that mass's straight end, through the whole reveal; its right end still under the chamber's margin)
  { const HG = 12.5, x0 = I.xr0 - 3.8; GW.put('in_gwx', x0, I.Y1 + I.sg * (x0 - I.xr0) - 0.35, HG, { ax: 0, ay: 0, rot: thG, root: 0 }); }
  const KW = 16.8, KH = KW / asp('in_kc'); GW.put('in_kc', KC0 - 0.11 * KW, YTOP, KH, { ax: 0, ay: 0.16, root: 0 });
  // (r23) where the gallery wall meets the chamber: a painted stone jamb (honey quoins, a red granite reveal on its chamber side) stands
  // over the join, its straight right edge on the room's own outer edge (v 0.11 of the chamber painting), so the gallery's soft end and
  // the chamber painting's dark margin are covered by solid stone; three copies stacked (seamless top to bottom), the top one fading out
  { const JW = 2.4, JH = JW / asp('in_j'), jx = KC0 - 0.11 * KW + 0.11 * KW - JW; for (let k = 0; k < 3; k++) GW.put(k < 2 ? 'in_j' : 'in_jt', jx, YTOP - 2.5 + k * JH - (k ? 0.02 * k : 0), JH, { ax: 0, ay: 0, root: 0 }); }
  // wall torches (unlit painted torches; the flames are the painted fire, their light a real light that fades in and out by distance,
  // so the four nearest lights never swap with a jump)
  const TL = W.layer(WALLZ + 0.05, { cap: 24, page: 6 }), torches = [];
  for (const [tx, dy, k] of [[I.xs0 + 2.4, 2.25, 0], [I.xr0 + 4.2, 2.6, 1], [I.xr0 + 10.6, 2.6, 0], [I.xr0 + 17, 2.6, 1], [KC0 + 6.0, 2.55, 0], [I.x3a + 2.2, 2.25, 1]]) {
    const ty = INS.T(tx) + dy, n = 'it' + k, th = 0.62, tw = th * asp(n), hx = tx + (0.79 - 0.5) * tw;
    TL.put(n, tx, ty, th, { ax: 0.5, ay: 0, root: 0, bright: 0.9 });
    const fire = W.fire(hx, ty + th * 0.86, WALLZ + 0.07, 0.2, 0.36); if (fire.u.uEdgeK) fire.u.uEdgeK.value = 1;
    torches.push({ x: hx, y: ty + th + 0.08, g: TL.put('glowA6', hx, ty + th + 0.1, 2.4, { ax: 0.5, ay: 0.5, mode: 1, alpha: 0, root: 0 }), l: W.light(hx, ty + th + 0.15, WALLZ + 0.6, [1, 0.62, 0.3], 0, 4.2, 0.22), ph: tx });
  }
  // shafts of light falling through the gallery's upper dark (painted on black, drawn as light), breathing slowly
  const shafts = []; for (const [sx, a] of [[I.xr0 + 6.5, 0.42], [I.xr0 + 13.5, 0.32], [I.xr0 + 19, 0.36]]) shafts.push({ i: TL.put('in_sh', sx, INS.T(sx) + 10.5, 9.5, { ax: 0.5, ay: 1, mode: 1, alpha: 0, rot: 0.08, root: 0 }), a, ph: sx });
  // (r24) and one through the King's Chamber, falling from its upper left across the granite toward the sarcophagus
  shafts.push({ i: TL.put('in_sh', KC0 + 5.2, YTOP + 6.6, 6.8, { ax: 0.5, ay: 1, mode: 1, alpha: 0, rot: 0.22, root: 0 }), a: 0.3, ph: KC0 });
  // the near plane: masonry first (under every floor, over every ceiling), then the floors
  // (the floor strips are lit flat: the page's relief map, cut off at each strip's end, shaded a dark band across every joint)
  const NM = W.layer(-0.03, { cap: 16, tex: W.tex.masonry }), FL = W.layer(-0.02, { cap: 12, page: 7, tex: W.page(7).tex });
  // (a strip of height h hung from its walk line at v: the masonry under it starts 0.1 h above its bottom edge, inside its fade)
  const under = (x, yWalk, w, h, v, th = 0) => { const d = (1 - v - 0.1) * h; masT(NM, x + d * sin(th), yWalk - d * cos(th), w, 40, th, 1, { bright: 0.9 }); };
  // the passage's flight
  mas(NM, I.L1 - 14, I.L1 + I.W1, -40, I.T1 - 0.9 * I.H1, { bright: 0.9 });
  // (the landing carried on back toward the doorway: the left 28 % of the same painting, under the flight's soft left end; behind it,
  // out of the frame on the way in, the passage's end is solid stone)
  { const f = W.F('in_s1x'), k = 0.28; FL.s.add({ ...f, u1: f.u0 + (f.u1 - f.u0) * k, aspect: f.aspect * k }, I.L1 - k * I.W1 + 0.7, I.T1, FL.z, I.H1, { w: k * I.W1, ax: 0, ay: 1, root: 0 }); }
  FL.put('in_s1x', I.L1, I.T1, I.H1, { ax: 0, ay: 1, root: 0 });
  mas(NM, I.L1 - 14, I.L1 - 2.6, I.T1 - 0.9 * I.H1, YD + 40, { bright: 0.9 });
  // the gallery floor: three strips along the climb, the first and last with soft ends
  { const n = 3, L = (I.xr1 - I.xr0) / Math.cos(thG), w = L / n, h = w / asp('in_r'), c = Math.cos(thG), sn = Math.sin(thG);
    for (let k = 0; k < n; k++) { const x = I.xr0 + k * w * c, y = I.Y1 + k * w * sn; under(x, y, w, h, 0.415, thG); }
    // (each laid 4 cm over the one before, so no hairline of the atlas's edge shows at the joints)
    for (let k = 0; k < n; k++) { const x = I.xr0 + k * w * c, y = I.Y1 + k * w * sn; FL.put(k === 1 ? 'in_r' : 'in_rl', x - 0.04 * k * c, y - 0.04 * k * sn, h, { w: w + (k === 2 ? 0.08 : 0), ax: 0, ay: 1 - 0.415, rot: thG, flip: k === 2, root: 0 }); } }
  // the flight down (flipped: it descends to the right), then the chamber's granite floor over its head
  mas(NM, I.L3, I.L3 + I.W3 + 8, -40, I.T3 - 0.9 * I.H3, { bright: 0.9 }); FL.put('in_s3x', I.L3, I.T3, I.H3, { ax: 0, ay: 1, flip: true, root: 0 });
  { const h = 2.7, w = h * asp('in_f'), x0 = I.xr1 - 0.4; for (let k = 0; k < 3; k++) under(x0 + k * w, YTOP, w, h, 0.415);
    for (let k = 0; k < 3; k++) FL.put(k === 1 ? 'in_f' : 'in_fl', x0 + k * w - 0.04 * k, YTOP, h, { w, ax: 0, ay: 1 - 0.415, flip: k === 2, root: 0 }); }
  // the sarcophagus on the chamber floor and the guardian of the chamber, both on the floor's own plane (z -0.02 to -0.03, the walkers
  // at 0): they stand on the paint they are drawn on and cannot slide against it
  // (r24) the sarcophagus repainted large (art/egypt/in_sc, eg24_sarc_a): the real one's size against the camper, 2.5 m by 0.95 m
  const IP = W.layer(-0.022, { cap: 6, page: 7 });
  IP.put('in_sc', KC0 + 9.5, YTOP - 0.03, 0.95, { contact: 0.9, gy: YTOP + 0.01, root: 0, bright: 0.95 });
  const GX = KC0 + 7.4, GP = W.layer(-0.03, { cap: 8, dynamic: true, page: 2 });
  const guard = fig(W, GP, ['pf6', 'pf7', 'pf8', 'pf9'], GX, YTOP, { s: 1.1, breathe: 0.005, flip: false });   // (r19: on the camper's own plane now, so a touch taller than him, never the same height)
  const GG = W.layer(-0.028, { cap: 4, dynamic: true, page: 2 }), gGlow = GG.put('glowA2', GX - 0.3, YTOP + 1.0, 3.2, { ax: 0.5, ay: 0.5, mode: 1, alpha: 0 }), gCore = GG.put('glowA2', GX - 0.3, YTOP + 1.0, 0.6, { ax: 0.5, ay: 0.5, mode: 1, alpha: 0 });
  const gLight = W.light(GX - 0.3, YTOP + 1.0, 0.2, [1, 0.7, 0.38], 0, 6.5, 0.1);
  // the lantern's glow reaching up the courses when it is held up in the gallery
  const IG = W.layer(WALLZ + 0.1, { cap: 4, dynamic: true, page: 5 });
  const vaultG = IG.put('glowA5', 0, -50, 9, { ax: 0.5, ay: 0.5, mode: 1, alpha: 0 }), vaultG2 = IG.put('glowA5', 0, -50, 16, { ax: 0.5, ay: 0.5, mode: 1, alpha: 0 }), vaultG3 = IG.put('glowA5', 0, -50, 8, { ax: 0.5, ay: 0.5, mode: 1, alpha: 0 });
  // dust motes drifting in the lantern light, and more of them, brighter, hanging in the gallery's air
  W.particles({ n: 50, kind: 0, box: [16, 5, 6], y0: YD + 2, z0: -1.5, vel: [0.02, 0.01], wob: [0.3, 0.2, 0.3], size: [0.02, 0.05], col: [1, 0.85, 0.6], alpha: 0.35, tw: 2, twAmt: 0.7 });
  const motes = W.particles({ n: 90, kind: 0, box: [24, 10, 5], y0: 4.5, z0: -1.8, vel: [0.04, -0.015], wob: [0.4, 0.3, 0.3], size: [0.018, 0.045], col: [1, 0.86, 0.58], alpha: 0.55, tw: 2.5, twAmt: 0.8 });
  const INB = W.order;
  // a light that rides with Grandpa's lantern and reaches further when the camper holds it up in the gallery
  const lanBig = W.light(0, -99, 0.3, [1, 0.74, 0.42], 0, 9, 0.12);
  await W.breathe();

  // ================================================================ the boat's own pieces: the rig and sail, the crate, the cat, the boatman
  const RIG = { h: 7.2, mastU: 0.62, footV: 0.97, boom: [0.045, 0.885] };
  const rigL = W.layer(0, { cap: 4, dynamic: true, page: 3 });
  const rig = { a: rigL.put('sl0', 0, -50, RIG.h, { ax: RIG.mastU, ay: 1 - RIG.footV, root: 0 }), rot: 0, fl: 0 };
  const rigR = rigL.put('sl0', 0, -50, -RIG.h * 0.8, { ax: RIG.mastU, ay: 1 - RIG.footV, mode: 2, alpha: 0.28, bright: 0.7, root: 0 });
  const CRL = W.layer(0, { cap: 6, dynamic: true, page: 4 }), crate = CRL.put('ib13', 0, -50, 0.2, { ax: 0.5, ay: 0, root: 0 }), basket = CRL.put('sl5', 0, -50, 0.3, { ax: 0.5, ay: 0, root: 0 });
  const CATL = W.layer(0, { cap: 4, dynamic: true, page: 2 }), catSh = CATL.put('shadow', 0, -50, 0.05, { w: 0.4, ay: 0.5, mode: 3, alpha: 0 });
  await loadCat3D(W.gfx.r); const CAT = catSprite(W, { z: 0.25 }); V.catF = null;
  // the boatman and his mirror image; the near half of the hull is drawn again over him (his legs are inside the boat)
  const bSp = W.keep(new Sprites(null, 2, true, null)); W.add(bSp.mesh);
  const BFR = { u0: 0, v0: 0, u1: 1, v1: 1, aspect: (BF[1] - BF[0]) / (BF[3] - BF[2]) };
  bSp.add(BFR, 0, -50, 0, -(BF[3] - BF[2]), { alpha: 0, mode: 2 }); bSp.add(BFR, 0, -50, 0, BF[3] - BF[2], { alpha: 0 });
  const G = { gd: null, shot: null };
  await loadBoatman(W).then((r) => { if (!r || W.disposed) return; try { const Cls = boatmanClass(r.C3); G.gd = new Cls(r.src); bSp.mat.uniforms.uTex.value = G.gd.tex; W.keep({ dispose: () => G.gd && G.gd.dispose() }); } catch (e) { console.warn('egypt: boatman failed', e); } });
  const hm = W.hullDef ? W.hullDef.img : null;
  if (hm) W.def('feluccaNear', Math.min(2000, hm.width), Math.round(Math.min(2000, hm.width) * hm.height / hm.width), (c, w, h) => c.drawImage(hm, 0, 0, w, h), 1, W.lifePage());
  const NEARL = W.layer(0, { cap: 2, dynamic: true, page: 9 }), nearHull = NEARL.put('feluccaNear', 0, -50, FH, { w: FW, ax: 0.5, ay: 0, root: 0.03 });
  const TIL = W.layer(0, { cap: 2, dynamic: true, page: 4 }), tiller = TIL.put('sl3', 0, -50, 0.07, { w: 1, ax: 0, ay: 0.5, root: 0, alpha: 0 });
  const ROPEL = W.layer(0, { cap: 10, dynamic: true, page: 4 }), sheet = ropeL(W, ROPEL, 8, 0.07, { bright: 0.72 }), ROPEF = W.layer(0, { cap: 2, dynamic: true, page: 4 }), sheetTip = ropeL(W, ROPEF, 1, 0.07, { bright: 0.72 });

  // ================================================================ the riders
  W.actors({});
  W.puffs(['spray'], 40);
  W.toBoat();
  // the draw order round the riders: rig and sail, then the hull (world.js), the crate and cat, the boatman, his near hull, then Moss and the camper
  { const base = W.dogBack.mesh.renderOrder; rigL.s.mesh.renderOrder = base - 0.32; CRL.s.mesh.renderOrder = base - 0.14; CATL.s.mesh.renderOrder = base - 0.12; V.catRO = [base - 0.12, W.dogFront.mesh.renderOrder + 0.02]; bSp.mesh.renderOrder = base - 0.1; TIL.s.mesh.renderOrder = base - 0.08; NEARL.s.mesh.renderOrder = base - 0.05; ROPEL.s.mesh.renderOrder = base - 0.11; V.ropeRO = [base - 0.11, W.camperS.mesh.renderOrder + 0.05]; ROPEF.s.mesh.renderOrder = W.camperS.mesh.renderOrder + 0.05; }
  // the moored felucca's near side, drawn over the walkers (they are IN it), and the moored hull behind them
  const MRB = W.layer(-0.02, { cap: 4, dynamic: true, page: 9 }), mrB = MRB.put('feluccaBack', 0, -50, W.hullDef.hm, { w: FW, ay: 0, root: 0.03, alpha: 0 }), mrR = MRB.put('feluccaNearR', 0, -50, -W.hullDef.hm * 0.85, { w: FW * 1.12, ay: 0, mode: 2, alpha: 0, bright: 0.55, root: 0.03 });
  MRB.s.mesh.renderOrder = W.dogBack.mesh.renderOrder - 0.2;   // (with the hull's own slot: behind the crate, the cat, the boatman and the riders)
  const MRN = W.layer(0, { cap: 2, dynamic: true, page: 9 }), mrN = MRN.put('feluccaNear', 0, -50, FH, { w: FW, ax: 0.5, ay: 0, root: 0.03, alpha: 0 });
  // (r19) the near ceiling over the two passages, in front of the walkers: a lit slot between the near floor and the near ceiling; it
  // ends at the head of the flight, where the gallery opens. Masonry carries on above it. (Inside only.)
  const INC = W.order;
  { const I = INS, CH = 3.35, HC = 3.6, WC = HC * asp('in_cex'), CL = W.layer(0.02, { cap: 96, page: 6, tex: W.page(6).tex });
    // (a run of len metres along the slope sl from (x, y), its lower edge on that line: whole paintings overlapping 0.6 m at their soft
    // ends, each stretched or squeezed by at most a fifth so the run ends where it should)
    // (r21, owner v3.1 1:44) the stone over the ceiling is more of the same painted blocks, not a masonry tile cut off square: five more
    // rows stacked up the run, 2.2 m apart (each row's lit lower lip sits under the opaque body of the row below it).
    // (r22, owner v3.2 1:50: "a little bit straighter ... and filled") every row of a run starts and ends at the same place and the pieces
    // are the plain painting, its ends cut straight (no ragged fade): the stone mass ends in ONE straight edge square to its own courses,
    // solid to the edge, and its lit lower lip runs right into the corner
    const ROWS = 6, RISE = 2.2, rows = []; for (let r = 0; r < ROWS; r++) rows.push([]);
    const ceil = (x, y, sl, len) => { const th = Math.atan(sl), c = Math.cos(th), sn = Math.sin(th);
      const n = Math.max(1, Math.round(len / WC)), w = len / n, cut = Math.min(1, w / WC);   // (a short run: part of the painting, not squeezed)
      for (let r = 0; r < ROWS; r++) { const bx = x - r * RISE * sn, by = y + r * RISE * c;
        // (pieces 3 cm over each other at their joints, so no hairline of the atlas's edge shows; the last ends exactly at the run's end)
        for (let k = 0; k < n; k++) rows[r].push([bx + k * w * c - (k ? 0.03 * c : 0), by + k * w * sn - (k ? 0.03 * sn : 0), w + (k ? 0.03 : 0), th, (k + r) % 2 === 1, cut]); } };
    // (each tilted run starts exactly at the bend, on the level run's lit lip, so the two meet in one clean joint line, no notch)
    ceil(I.L1 - 9, YD + CH, 0, I.xs0 - I.L1 + 9.6); ceil(I.xs0, YD + CH, I.s1, (I.xs1 - I.xs0 + 0.3) / Math.cos(Math.atan(I.s1)));
    ceil(I.x3a - 3.4, YTOP + CH, 0, 4.2); ceil(I.x3a, YTOP + CH, I.s3, (I.x3b - I.x3a) / Math.cos(Math.atan(I.s3))); ceil(I.x3b, YX + CH, 0, 8);
    // (top rows first, the lit ceiling rows last, so every lit lip that shows is the real ceiling's)
    const fc = W.F('in_ce');
    for (let r = ROWS - 1; r >= 0; r--) for (const [px, py, w, th, fl, cut] of rows[r]) CL.s.add(cut < 1 ? { ...fc, u1: fc.u0 + (fc.u1 - fc.u0) * cut, aspect: fc.aspect * cut } : fc, px, py, CL.z, HC, { w, ax: 0, ay: 0, rot: th, root: 0, flip: fl, bright: r ? 0.82 : 1 }); }
  const IND = W.order;
  // drips, splashes (from here on: the outside again, hidden inside the pyramid)
  const OUTC = W.order;
  const DR = new Pool(W, -12, 30, 'spray', 0, 1);
  // near foreground: papyrus and reeds standing in the water by the lens, dark and soft
  { const L = W.layer(4.5, { cap: 40, page: 1 }); for (let x = 6; x < LANDX - 10; x += rnd(13, 24)) { if (x > 94 && x < 107) continue; const n = ['pl4', 'pl5', 'pl4', 'pl5'][(R() * 4) | 0], h = n === 'pl4' ? rnd(1.8, 2.6) : rnd(0.7, 1.1); onWater(L, n, x, -0.6, h, { sink: 0.12, bright: 0.55, sway: 0.04, flip: R() < 0.5 }); } }
  // air: egrets far over the water, motes, soft lens bokeh
  W.particles({ n: 9, kind: 8, bits: ['la8', 'la9'], box: [110, 6, 30], y0: 8, z0: -40, vel: [1.2, 0], wob: [3, 1.2, 0.5], size: [0.5, 0.8], alpha: 0.85, col: [1, 1, 1], lit: 0.6 });
  W.particles({ n: 50, kind: 0, box: [50, 7, 20], y0: 0.8, z0: -10, vel: [0.08, 0.03], wob: [0.5, 0.3, 0.5], size: [0.04, 0.09], col: [1, 0.88, 0.62], alpha: 0.35, tw: 2, twAmt: 0.7 });
  bokeh(W, [1, 0.84, 0.6], 10, 0.05);
  const ENDA = W.order;
  ranges0.push([OUTC, ENDA]);

  // ---- which world is shown: outside (river, village, desert, the sunset) or inside the pyramid
  const ranges = { out: [[OUTA, OUTB], ...ranges0], in: [[INA, INB], [INC, IND]] };
  const inRange = (ro, rs) => rs.some(([a, b]) => ro >= a && ro < b);
  const setPhase = (ph) => { V.ph = ph; V.inside = ph === 'in';
    for (const sc of [W.back, W.front]) sc.traverse((m) => { if (m.renderOrder === undefined || m === sc) return; if (inRange(m.renderOrder, ranges.in)) m.visible = ph === 'in'; else if (inRange(m.renderOrder, ranges.out)) m.visible = ph !== 'in'; });
    if (W.bd) W.bd.mesh.visible = ph !== 'in';
    // the sunset painting carries its own dunes and caravan: the far sand bands step aside for it
    for (const m of [farR1.mesh, farDunes.s.mesh, farR2.mesh]) m.visible = ph === 'out'; if (W.water) W.water.mesh.visible = ph !== 'in'; W.sky.mesh.visible = ph !== 'in';
    if (ph === 'sun') { W.bd.u.uA.value = W.tex.back4; W.bd.u.uB.value = W.tex.back4; W.bd.o.sun = [0.39, 0.36]; W.bd.o.aspect = W.man.back.back4[0] / W.man.back.back4[1]; } else if (W.tex.back) { W.bd.u.uA.value = W.tex.back; W.bd.u.uB.value = W.tex.back2; W.bd.o.sun = [0.84, 0.6]; } };
  setPhase('out');

  // ================================================================ sound
  const beds = {};
  const sounds = () => { if (beds.ok || !audio.ready) return; beds.ok = true;
    audio.sfxLoad(['eg_nile', 'eg_village', 'eg_desert', 'eg_inside', 'eg_gust', 'eg_flap', 'eg_catch', 'eg_laugh', 'eg_egrets', 'eg_net', 'eg_buffalo', 'eg_meow', 'eg_purr', 'eg_bump', 'eg_kids', 'eg_kite', 'eg_boy', 'eg_camel', 'eg_steps', 'eg_lamp', 'eg_guard', 'eg_echo', 'eg_bread', 'eg_pigeons']);
    for (const k of ['nile', 'village', 'desert', 'inside']) beds[k] = audio.bed('eg_' + k); };
  W.keep({ dispose: () => { for (const k of ['nile', 'village', 'desert', 'inside']) if (beds[k]) beds[k].stop(0.8); document.body.classList.remove('capshade'); if (W.S) { W.S.capTop = false; W.S.palP = undefined; W.S.lantern = false; W.S.auto = 0; W.S.sitting = false; } W.camIn = null; W.dogIn = null; } });
  const sfx = (n, o) => audio.sfx(n, o);

  // ================================================================ moments
  const S0 = () => W.S || { px: 0, py: 0 };
  W.dbgEgypt = { V, H, G, setPhase, CATL: CAT.L, CAT, INS: () => INS };   // (test hook)
  // (phone, at sunset) the sky above the signature painting: the painting is drawn small enough there for all three pyramids, and its top
  // row used to be stretched up the screen in streaks; instead a smooth gradient continues it, from the colour of its top rows upward
  V.skyX = (() => { if (!W.bd || !W.bd.mesh.parent) return null;
    let top = [0.42, 0.4, 0.62];
    try { const img = W.tex.back4.image, cv = document.createElement('canvas'); cv.width = 64; cv.height = 4; const cx = cv.getContext('2d'); cx.drawImage(img, 0, 0, img.width, Math.max(2, img.height * 0.015), 0, 0, 64, 4); const d = cx.getImageData(0, 0, 64, 4).data; let r = 0, g = 0, b = 0; for (let i = 0; i < d.length; i += 4) { r += d[i]; g += d[i + 1]; b += d[i + 2]; } const n = d.length / 4; top = [r / n / 255, g / n / 255, b / n / 255]; } catch (e) { /* keep the default */ }
    const mat = new THREE.ShaderMaterial({ uniforms: { uEdge: { value: 1 }, uTop: { value: new THREE.Vector3(...top) }, uTint: { value: new THREE.Vector3(1, 1, 1) } },
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }',
      fragmentShader: 'uniform float uEdge; uniform vec3 uTop, uTint; varying vec2 vUv; void main(){ float a = smoothstep(uEdge - .06, uEdge - .005, vUv.y); vec3 c = mix(uTop, uTop * vec3(.78, .78, .86), smoothstep(uEdge, 1., vUv.y)); gl_FragColor = vec4(c * uTint, a); }',
      transparent: true, depthTest: false, depthWrite: false });
    const m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat); m.frustumCulled = false; m.renderOrder = W.bd.mesh.renderOrder + 1; m.visible = false; W.bd.mesh.parent.add(m);
    W.keep({ dispose: () => { if (m.parent) m.parent.remove(m); m.geometry.dispose(); mat.dispose(); } });
    return { m, mat }; })();
  // 1. Moss and the cat (Moss's own moment; she comes over on her own if nobody asks)
  W.interact({ x: () => S0().px + 2.2, r: 9, hint: 'Moss says hello', y: 3.4, when: () => V.boat && H.cat === 1, onAct: () => { H.cat = 2; H.ct = 0; } });
  // 2. the sheet rope: a gust snatches it out of the old man's hand; catch it and hand it back
  W.interact({ x: () => S0().px - 0.4, r: 9, hint: 'catch the rope', y: 3.4, when: () => V.boat && H.rope === 1 && H.rt > 0.5, onAct: () => { H.rope = 2; H.rt = 0; } });
  // the landing
  W.interact({ x: () => S0().px + 1.5, r: 9, hint: 'step ashore', y: 3.2, when: () => V.boat && !H.land && S0().px > LANDX - 1.0, onAct: () => { H.land = { t: 0 }; } });
  // 3. the kite
  W.keep({ dispose: () => { if (W.camper) W.camper.reachAt = null; } });   // (the kite's reach target is set on the shared camper)
  W.interact({ x: KX, r: 1.6, hint: 'help with the kite', when: () => !V.boat && H.kite === 1, onAct: (S) => { H.kite = 6; H.kt = 0; } });
  // 4. the guardian's lamp
  W.interact({ x: GX - 1.25, r: 0.45, hint: 'light his lamp', when: () => !V.boat && V.inside && !H.lamp, onAct: (S) => { H.lamp = { t: 0 }; touch(S, GX - 0.35, { busy: 3.0, reach: 1.4 }); } });
  W.bar = (S, nx) => (V.boat ? Math.min(nx, LANDX) : V.moored && !H.ashore ? Math.max(nx, LANDX - SEATOFF - 0.2) : nx);
  // Moss: off the boat he jumps ashore; at the kite he waits; inside he keeps close to the light
  W.dogCtl = (S, d, dt) => {
    if (V.boat) return false;
    if ((H.kite === 1 || H.kite === 2 || H.kite === 6) && abs(S.px - KITEX) < 3.5) { const dx0 = Math.min(KITEX - 1.9, S.px - 1.6) - d.x, ad = abs(dx0); d.speed=(window.__nexoraSpeedMul?__nexoraSpeedMul(lerp(d.speed || 0, ad > 0.08 ? Math.min(3, 0.8 + ad * 2.4) : 0, ease(dt, 7))):(lerp(d.speed || 0, ad > 0.08 ? Math.min(3, 0.8 + ad * 2.4) : 0, ease(dt, 7)))); if (ad > 0.08) { d.facing = dx0 > 0 ? 1 : -1; d.x += Math.sign(dx0) * Math.min(ad, d.speed * dt); } d.animSpeed=(window.__nexoraSpeedMul?__nexoraSpeedMul(d.speed):(d.speed)); d.z = lerp(d.z, -0.3, ease(dt, 3)); d.y = W.ground(d.x); d.sit = d.speed < 0.2; if (d.sit) d.facing = 1; d.wag = 1; return true; }
    const go = (tx, tz, vmax = 3.4) => { const dx = tx - d.x, ad = abs(dx), sp = ad > 0.08 ? Math.min(vmax, 0.8 + ad * 2.4) : 0; d.speed=(window.__nexoraSpeedMul?__nexoraSpeedMul(lerp(d.speed || 0, sp, ease(dt, 7))):(lerp(d.speed || 0, sp, ease(dt, 7)))); if (sp > 0.05) { d.facing = dx > 0 ? 1 : -1; d.x += Math.sign(dx) * Math.min(ad, d.speed * dt); } d.animSpeed=(window.__nexoraSpeedMul?__nexoraSpeedMul(d.speed):(d.speed)); d.z = lerp(d.z, tz, ease(dt, 3)); d.y = W.ground(d.x); d.sit = d.speed < 0.2; d.sniff = false; d.lie = false; return ad; };
    if (V.ph === 'in' && H.lamp && H.lamp.t < 6 && abs(S.px - GX) < 2.6) { go(GX - 2.2, -0.2, 2.4); d.wag = 0.6; return true; }
    if (H.land && !H.ashore) { const L = H.land; if (L.ts === undefined || L.t - L.ts < 1.3) { d.x = LANDX + HULL.dogX; d.y = W.ground(d.x); d.sit = true; d.speed=(window.__nexoraSpeedMul?__nexoraSpeedMul(d.animSpeed = 0):(d.animSpeed = 0)); d.facing = 1; return true; }
      if (!L.dj) { L.dj = 1; S.dogJump = true; } go(BANKX + 2.2, 0.1, 3.0); d.wag = 1; return true; }
    return false;
  };

  // ================================================================ every frame
  let wakeT = 0, gT = 0;
  const cam = W.gfx.cam;
  W.ticks.push((S, dt, T) => {
    W.S = S; sounds(); S.capTop = true;
    if (V.boat) W.camIn = V.cx ? { ...SEAT_IN, ...V.cx } : SEAT_IN; if (!document.body.classList.contains('capshade')) document.body.classList.add('capshade');
    const c = W.camper, px = S.px;
    // the light of the day, by place (inside it is the lantern's)
    S.palP = V.boat ? clamp(px / LANDX, 0, 1) * 0.34 : V.ph === 'in' ? 0.74 + 0.06 * (V.galL || 0) : V.ph === 'sun' ? 0.92 + 0.08 * sstep(EXIT, STEP1 + 10, px) : 0.35 + 0.022 * sstep(BANKX + 3, BANKX + 11, px) + 0.328 * sstep(BANKX + 11, DOOR, px);
    // beds
    if (beds.nile) beds.nile.set(V.boat ? 0.75 - 0.35 * sstep(LANDX - 7, LANDX - 2, px) : V.moored && px < BANKX + 8 ? 0.4 : 0);
    // gliding in, the music settles so the bow's knock on the bank is heard
    // (a gentle score dip for the glide in, one only: the three landing sounds then come one after another over it)
    if (V.boat && !H.glideDuck && px > LANDX - 5) { H.glideDuck = 1; audio.musicDuck && audio.musicDuck(0.62, 6); }
    if (beds.village) beds.village.set(!V.boat && px < 158 ? 0.7 * sstep(BANKX - 2, BANKX + 6, px) * (1 - sstep(150, 158, px)) : 0);
    if (beds.desert) beds.desert.set(V.ph === 'in' ? 0 : !V.boat && px > 150 ? 0.7 : 0);
    if (beds.inside) beds.inside.set(V.ph === 'in' ? 0.8 : 0);

    // ---- the boat: its frame
    const by = V.boat ? S.py : boatY(LANDX, T), bx = V.boat ? px : LANDX, hx = bx + HULL.dx;
    const P = (u, v) => [bx + bu(u), by + bv(v)];
    // the rig: the mast in its step, the sail filling with the wind (and gusts), easing as he lets the sheet out
    { V.gust = Math.max(0, (V.gust || 0) - dt * 0.4); const fill = (V.fillM = lerp(V.fillM === undefined ? 0.6 : V.fillM, V.boat ? (V.fill || 0.6) + 0.35 * V.gust : 0.2, ease(dt, 0.8))), mp = P(0.61, 0.66);
      const flap = H.rope === 1 || H.rope === 2 ? 1 : 0; rig.fl = lerp(rig.fl, flap, ease(dt, 4));
      const wob = 0.012 * sin(T * 1.3) + 0.006 * sin(T * 3.1) + rig.fl * 0.07 * sin(T * 17) * sin(T * 5.3);
      rig.rot = lerp(rig.rot, (V.boat ? -0.02 - 0.03 * fill : 0) + rig.fl * 0.05, ease(dt, 2));
      const sx = (0.9 + 0.12 * fill) * (1 + wob);
      rigL.s.move(rig.a, mp[0], mp[1]); rigL.s.size(rig.a, RIG.h * asp('sl0') * sx, RIG.h); rigL.s.rot(rig.a, rig.rot + wob * 0.3); rigL.s.look(rig.a, 1);
      rigL.s.move(rigR, mp[0], -0.02); rigL.s.size(rigR, RIG.h * asp('sl0') * sx, -RIG.h * 0.8); rigL.s.rot(rigR, -rig.rot); V.rr = lerp(V.rr === undefined ? 0.28 : V.rr, V.boat ? 0.28 : 0.12, ease(dt, 1)); rigL.s.look(rigR, V.rr);
      // the boom's aft end, where the sheet rope is made fast (it swings with the rig)
      const bw = RIG.h * asp('sl0') * sx, bxl = mp[0] + (RIG.boom[0] - RIG.mastU) * bw, byl = mp[1] + (RIG.footV - RIG.boom[1]) * RIG.h, ca = cos(rig.rot), sa = sin(rig.rot);
      V.boom = [mp[0] + (bxl - mp[0]) * ca - (byl - mp[1]) * sa, mp[1] + (bxl - mp[0]) * sa + (byl - mp[1]) * ca]; }
    // the crate and basket on the floor between the boatman and the camper, the cat on the crate
    { const cp = P(0.35, FLOORV), bp = P(0.315, FLOORV); CRL.s.move(crate, cp[0], cp[1] - 0.04); CRL.s.move(basket, bp[0], bp[1]); const vis = V.ph === 'in' ? 0 : 1; CRL.s.look(crate, vis); CRL.s.look(basket, vis); }
    // the boatman at the tiller: his near hand on its end (the painted tiller lies over the stern bench)
    const til = P(0.205, 0.395);
    if (G.gd) {
      const gd = G.gd; gd.update({ dt, shot: G.shot }); G.shot = null;
      if (!G.rest) G.rest = [gd.gR[0], gd.gR[1]];
      const ox = til[0] - G.rest[0], oy = til[1] - G.rest[1] - 0.04; G.o = [ox, oy];
      const vis = V.ph === 'in' ? 0 : 1, hh = BF[3] - BF[2];
      bSp.set(1, { u0: 0, v0: 0, u1: 1, v1: 1, aspect: BFR.aspect }, ox + (BF[0] + BF[1]) / 2, oy + BF[2], 0, hh, { ay: 0, alpha: vis });
      bSp.set(0, { u0: 0, v0: 0, u1: 1, v1: 1, aspect: BFR.aspect }, ox + (BF[0] + BF[1]) / 2, by - (oy + BF[2] - by) - 0.02, 0, -hh * 0.85, { ay: 0, mode: 2, alpha: 0.3 * vis, bright: 0.7 });
      { const a = P(0.035, 0.37), b = [ox + gd.gR[0] + 0.06, oy + gd.gR[1]], dx = b[0] - a[0], dy = b[1] - a[1]; TIL.s.move(tiller, a[0], a[1]); TIL.s.size(tiller, Math.hypot(dx, dy) + 0.08, 0.075); TIL.s.rot(tiller, Math.atan2(dy, dx)); TIL.s.look(tiller, vis); }
    }
    // his near hull, again over him; afloat it rides with the boat, moored it is the moored hull's
    NEARL.s.move(nearHull, hx, by - 0.005); NEARL.s.look(nearHull, V.boat ? 1 : 0);
    MRB.s.move(mrB, hx, by - 0.02); MRB.s.move(mrR, hx, by + 0.017); MRN.s.move(mrN, hx, by - 0.005);
    { const m = !V.boat && V.ph !== 'in' ? 1 : 0; MRB.s.look(mrB, m); MRB.s.look(mrR, 0.6 * m); V.stem = lerp(V.stem === undefined ? 1 : V.stem, px > LANDX + bu(1.0) || H.ashore ? 0 : 1, ease(dt, 8)); MRN.s.look(mrN, m * V.stem); if (!V.boat) NEARL.s.look(nearHull, 0); }

    // ---- the sheet rope: from the boom's end to his far hand; snatched away by the gust, caught, handed back
    { const bh = G.gd && G.o ? [G.o[0] + G.gd.gL[0], G.o[1] + G.gd.gL[1]] : P(0.2, 0.5);
      let end = bh, sag = 0.1;
      if (H.rope === 1) { H.rt += dt; const sw = sin(H.rt * 2.6); end = [bx - 0.6 + 0.7 * sw, by + 1.05 + 0.25 * cos(H.rt * 3.7)]; sag = 0.35 + 0.15 * sin(H.rt * 4.1); if (0) sag = 0.1; }
      else if (H.rope === 2) { H.rt += dt; const hand = c && c.hand ? [px + c.hand[0] + 0.025, by + (W.boatLift || 0) + c.hand[1] + 0.1] : [px + 0.4, by + 1.2];   // (the palm: c.hand is the wrist, the raised palm a hand's length above it)
        if (H.rt < 0.35) end = [lerp(H.rEnd[0], hand[0], H.rt / 0.35), lerp(H.rEnd[1], hand[1], H.rt / 0.35)]; else if (H.rt < 1.6) end = hand; else { const u = sstep(1.6, 2.4, H.rt); end = [lerp(hand[0], bh[0], u), lerp(hand[1], bh[1], u)]; }
        if (H.rt > 0.33 && !H.caught) { H.caught = 1; sfx('eg_catch', { g: 0.85 }); audio.musicDuck && audio.musicDuck(0.25, 3.5); V.cx = { reachUp: 1 }; }
        if (H.rt > 1.3 && !H.back) { H.back = 1; G.shot = 'reach'; V.cx = { reachUp: 0.5 }; }
        if (H.rt > 2.4 && !H.thx) { H.thx = 1; G.shot = 'thanks'; V.cx = null; }
        if (H.rt > 4.1) { H.rope = 3; H.rt = 0; G.shot = 'laugh'; sfx('eg_laugh', { g: 0.85 }); } }
      ROPEL.s.mesh.renderOrder = V.ropeRO[0];
      H.rEnd = end; const b0 = V.boom || bh; sheet.draw(b0, end, sag, V.ph === 'in' ? 0 : 1);
      if (H.rope === 2 && H.rt > 0.3 && H.rt < 2.0) { const dx = b0[0] - end[0], dy = b0[1] - end[1], dl = Math.hypot(dx, dy) || 1; sheetTip.draw([end[0] + dx / dl * 0.06, end[1] + dy / dl * 0.06], [end[0] - dx / dl * 0.02, end[1] - dy / dl * 0.02], 0, 1); } else sheetTip.hide(); }
    if (V.boat && H.cat >= 1 && H.cat < 5 && px > ROPEX - 3) { H.cat = 5; W.dogIn = null; }
    if (V.boat && H.rope === 0 && px > ROPEX && (H.cat >= 5 || px > ROPEX + 1)) { H.rope = 1; H.rt = 0; V.gust = 1; sfx('eg_gust', { g: 0.8 }); sfx('eg_flap', { g: 0.65 }); G.shot = 'reach'; notice(S, px - 1, 3, 2); }
    if (H.rope === 1 && H.rt > 6.5) { H.rope = 3; G.shot = 'laugh'; sfx('eg_laugh', { g: 0.7 }); }   // (missed: he gets it himself and laughs)
    if (H.rope === 1 || H.rope === 2) V.slow = 1.0; else V.slow = 0;
    if (V.boat && !H.pointed && px > ROPEX + 7 && H.rope === 3) { H.pointed = 1; G.shot = 'point'; notice(S, px + 30, 3, 1); }
    if (V.boat && !H.waved && px > 8) { H.waved = 1; G.shot = 'wave'; }
    if (!H.sailHintOff && ((V.boat && px > 40) || H.land)) { H.sailHintOff = 1; const he = document.getElementById('hint'); if (he) he.style.opacity = 0; }

    // ---- the cat (3D tabby): on the crate, crouched or loafing; she pads along the floor, springs up onto the bow deck, touches noses
    // with Moss and loafs beside him for the rest of the ride; ashore she follows (CatFollow), sits when they stop, waits at the end
    { const sit = P(0.35, FLOORV), seat = [sit[0], sit[1] + 0.13], fl0 = (u) => P(u, FLOORV), mossX = bx + HULL.dogX;
      const DU = 0.712, BU = 0.865, deck = [bx + bu(DU), by + DECKH], bow = [bx + bu(BU), by + DECKH + 0.04], tilt = V.pitch || 0;
      let x = seat[0], y = seat[1], z = -0.02, face = 1, st = { dt }, sh = 0;
      if (V.boat) {
        if (H.cat === 0) { st = { dt, boat: true, tilt, lie: frac(T * 0.045) < 0.55 ? 'loaf' : false, groom: frac(T * 0.045) > 0.8 }; if (px > CATX) { H.cat = 1; H.ct = 0; sfx('eg_meow', { g: 0.5 }); st.meow = true; } }
        else if (H.cat === 1) { H.ct += dt; st = { dt, boat: true, tilt, sit: true, lookAt: mossX - x, lookY: 0.6 }; if (H.ct > 7) { H.cat = 2; H.ct = 0; } }
        else if (H.cat === 2) { H.ct += dt; const t = H.ct;
          // off the crate (a little hop down), along the floor, then up onto the deck beside Moss
          const pv = H.cpv || (H.cpv = [x, y]);
          if (t < 0.5) { const u = sstep(0, 0.5, t), g = fl0(0.39); x = lerp(seat[0], g[0], u); y = lerp(seat[1], g[1], u); }
          else if (t < 3.0) { const u = sstep(0.5, 3.0, t), g = fl0(lerp(0.39, 0.66, u)); x = g[0]; y = g[1]; }
          else if (t < 3.6) { const u = sstep(3.0, 3.6, t), g = fl0(0.66); x = lerp(g[0], deck[0], u); y = lerp(g[1], deck[1], u) + 0.18 * sin(PI * u); }
          else if (t < 5.2) { const u = sstep(3.6, 5.2, t); x = lerp(deck[0], bow[0], u); y = lerp(deck[1], bow[1], u); }   // (along the deck behind Moss, round to his face)
          else { x = bow[0]; y = bow[1]; H.cat = 3; H.ct = 0; sfx('eg_meow', { g: 0.7 }); }
          const sp = abs(x - pv[0]) / Math.max(dt, 1e-3); H.cpv = [x, y]; st = { dt, speed: t < 3.0 || (t > 3.6 && t < 5.2) ? sp : 0.6, tilt };
          if (H.cat === 3) st.meow = true; }
        else { H.ct += dt; x = bow[0]; y = bow[1]; face = -1;
          const nose = [mossX + 0.24, by + DECKH + 0.46];
          if (H.cat === 3) { if (!H.duckC) { H.duckC = 1; audio.musicDuck && audio.musicDuck(0.25, 4.5); } st = { dt, tilt, greet: { x: nose[0] - x, y: nose[1] - y } }; W.dogIn = { lookAt: 0.5 }; S.dogAlert = 1; if (H.ct > 1.6) { H.cat = 4; H.ct = 0; sfx('eg_purr', { g: 1.0 }); } }
          else if (H.cat === 4) { st = { dt, tilt, sit: true, greet: H.ct < 1.2 ? { x: nose[0] - x, y: nose[1] - y } : undefined, tailUp: 0.8 }; W.dogIn = { wag: 1, lookAt: 0.5 }; if (H.ct > 2.6) { H.cat = 5; H.ct = 0; } }
          else { st = { dt, tilt, boat: true, lie: 'loaf' }; if (H.cat === 5 && !H.catLookOff && H.ct > 5.0) { H.catLookOff = 1; W.dogIn = null; } } }
        z = -0.02;
      } else if (H.catOn) {
        // ashore: she follows Moss a body length back, never through him; sits when they stop; at the end she stays and watches them go
        const d = S.dog, F = V.catF || (V.catF = new CatFollow(H.catX !== undefined ? H.catX : LANDX + bu(DU), { dist: 1.25, slack: 0.35, max: 3.4, acc: 5, sitAfter: 1.4, lieAfter: 14 }));
        const k = H.catK || (H.catK = { wake: 0 }); if (k.wake === undefined) k.wake = 0;
        if (k.wake > 0) { k.wake -= dt; x = F.x !== undefined ? F.x : (H.catX || d.x - 1.2); y = W.ground(x); st = { dt, lie: k.wake > 0.9 ? 'loaf' : false, stretch: k.wake <= 0.9 && !k.str ? (k.str = 1, true) : false }; face = 1; }
        // (she follows the camper, a step behind his heels)
        else { const r = H.catStay ? F.step(dt, END - 6.5, 1, { dist: 0 }) : F.step(dt, S.px, S.facing || 1); x = r.x; face = r.face;
          // (a body length from Moss whatever he does)
          if (H.ashore && !H.catStay && abs(W.ground(x) - W.ground(d.x)) < 0.3 && abs(x - d.x) < 0.95) { x = d.x + (Math.sign(x - d.x) || -(d.facing || 1)) * 0.95; if (F.x !== undefined) F.x = x; }
          y = V.ph === 'in' && INS ? INS.C(x) : W.ground(x); st = { dt, speed: r.speed, sit: r.sit, lie: r.lie }; }   // (inside: on the tread under her)
        if (V.moored && x < BANKX) y = W.ground(x);
        H.catK.x = x; z = 0.25; sh = 0.35;
      }
      H.catX = x;
      CAT.L.s.mesh.renderOrder = V.boat ? (W.dogBack.mesh.renderOrder - 0.03) : CATL.s.mesh.renderOrder + 0.01;
      CATL.s.mesh.renderOrder = V.catRO[0];
      if (V.boat || H.catOn) { CAT.tick(st, x, y, z, face, { bright: S.charBright || 1 }); CATL.s.move(catSh, x, y + 0.01, z - 0.01); CATL.s.look(catSh, sh); }
      else CAT.hide(); }

    // ---- the river: egrets lift off as the boat comes, the buffalo drinks, the fisherman throws his net
    for (const e of egrets) {
      if (e.st === 0) { e.t += dt; if (frac(e.t * 0.15 + e.ph) < 0.05) e.b.show('la5', e.fl); else e.b.show(frac(e.t * 0.15 + e.ph) < 0.5 ? 'la4' : 'la5', e.fl); if (V.boat && px > EGX - 9 - e.ph * 0.3) { e.st = 1; e.t = 0; e.fl = false; e.vx = -1.6 - R(); e.vy = 1.2 + R() * 0.6; if (!H.egs) { H.egs = 1; sfx('eg_egrets', { g: 0.6 }); } } }
      else if (e.st === 1) { e.t += dt; e.x += e.vx * dt; e.y += e.vy * dt; e.vy = lerp(e.vy, 0.5, ease(dt, 0.5)); e.b.show(['la6', 'la7', 'la8', 'la9'][Math.floor(e.t * 7) % 4], true).at(e.x, e.y, EZ - e.t * 2); if (e.t > 9) e.b.alpha(0); continue; }
      e.b.at(e.x, e.y, EZ); }
    { buff.t = (buff.t || 0) + dt; if (buff.t > 6.5) { buff.t = 0; buff.set(buff.cur ? 0 : 1); if (buff.cur) ripple(BUF + 1.1, BZ + 0.2, 1.0, 0.3); } if (!H.moo && V.boat && px > BUF - 12) { H.moo = 1; sfx('eg_buffalo', { g: 0.5, pan: -0.3 }); }
      if (frac(T * 0.5) < dt * 0.5) ripple(BUF - 0.4, BZ + 0.1, 1.4, 0.22); BL.s.move(bEg, BUF - 0.25 + sin(T * 0.4) * 0.02, Hm(W, 'la2') * 0.8 + abs(sin(T * 0.3)) * 0.01); }
    { // the fisherman's throw (once, as the boat comes near; then he hauls in, shows his catch and waves)
      const t = H.fishT !== undefined ? (H.fishT += dt) : -1;
      if (t < 0 && px > FISHX - 24) H.fishT = 0;
      const nx0 = FISHX + 0.6, nxy = 0.2; let nn = null, nx = 0, ny = 0, nh = 1.2, na = 0;
      if (t < 0) fisher.set(frac(T * 0.1) < 0.5 ? 0 : 3);
      else if (t < 1.6) fisher.set(1);
      else if (t < 2.4) { fisher.set(2); if (t > 1.9) { const u = (t - 1.9) / 0.5; nn = 'nt1'; nx = lerp(nx0, nx0 + 1.5, u); ny = lerp(1.7, 2.4, u); nh = 1.0; na = 1; } if (!H.netS) { H.netS = 1; sfx('eg_net', { g: 0.55, pan: -0.2 }); } }
      else if (t < 3.2) { fisher.set(3); const u = (t - 2.4) / 0.8; nn = 'nt0'; nx = lerp(nx0 + 1.5, nx0 + 2.8, u); ny = lerp(2.4, 0.5, u * u); nh = lerp(1.0, 0.9, u); na = 1; }
      else if (t < 6.5) { fisher.set(3); nn = 'nt3'; nx = nx0 + 2.9; ny = 0.0; nh = 0.55; na = 1 - sstep(4.5, 6.5, t); if (!H.netR) { H.netR = 1; ripple(nx0 + 2.9, FZ + 0.3, 3.2, 0.5); ripple(nx0 + 2.9, FZ + 0.3, 2.0, 0.4, 1.8); } }
      else if (t < 9.5) fisher.set(4);
      else if (t < 13) fisher.set(5);
      else if (t < 15.5) fisher.set(6);
      else fisher.set(3);
      if (nn) net.show(nn, false, nh).at(nx, ny + (nn === 'nt3' ? 0 : 0), FZ + 0.1).alpha(na); else net.alpha(0);
      const fb = sin(T * 0.9) * 0.02; FB.s.move(fboat.i, FISHX, -0.05 + fb); if (fbn >= 0) FBN.s.move(fbn, FISHX, -0.05 + fb); fisher.at(FISHX - 0.3, 0.34 + fb); }
    // ---- the far bank village: she waves at the boat, the children splash and shout; pigeons wheel about the tower
    if (V.boat && px > VILX - 16 && !H.vw) { H.vw = 1; washer.set(1); sfx('eg_kids', { g: 0.5, pan: -0.2 }); }
    if (H.vw && px > VILX + 4) washer.set(0);
    kids.at(VILX + 1.6, -0.06 + abs(sin(T * 4.2)) * 0.06); if (frac(T * 1.1) < dt * 1.1) ripple(VILX + 1.6, BANKZ + 1.2, 1.2, 0.35);
    for (const p of pigs) { const a = T * 0.7 + p.ph, wx = VILX + 4 + cos(a) * p.r * 1.6, wy = 6.4 + sin(a * 1.3) * 0.9; p.b.show(frac(T * 6 + p.k * 0.3) < 0.5 ? 'an10' : 'an11', -sin(a) < 0, 0.3).at(wx, wy, BANKZ + 0.7).alpha(V.ph === 'in' ? 0 : 1); }
    for (const f of farF) { f.x = Math.min(f.x + f.v * dt, 58); FFL.s.move(f.i, f.x, -0.05 + sin(T * 0.7 + f.x) * 0.02); FFL.s.move(f.r, f.x, -0.02); }
    // ripples, the wake
    if (V.boat) { wakeT -= dt * abs(S.vel); if (wakeT < 0) { wakeT = 1.1; ripple(px + bu(0.05), 0.3, 2.4, 0.35); ripple(px + bu(0.98), -0.1, 1.6, 0.3); } }
    for (const r of rings) { if (r.life >= 1) continue; r.life = Math.min(1, r.life + dt / r.sp); const w = r.w * (0.35 + 1.9 * r.life); RP.s.move(r.i, r.x, 0.0, r.z); RP.s.size(r.i, w, w * 0.17); RP.s.look(r.i, Math.pow(1 - r.life, 1.4) * r.a * (V.ph === 'in' ? 0 : 1)); }

    // ---- the landing: the bow noses into the bank; he gets up off the thwart, walks to the bow and steps ashore
    if (V.boat && !H.land && px > LANDX - 0.3) { H.landW = (H.landW || 0) + dt; if (H.landW > 4) H.land = { t: 0 }; }
    if (H.land) { const L = H.land; L.t += dt;
      if (V.boat) { S.vel = Math.max(0, Math.min(0.6, (LANDX - S.px) * 2.4));
        if (!L.bump) { L.bump = 1; sfx('eg_bump', { g: 1.15 }); G.shot = 'wave'; ripple(BANKX, 0.2, 2, 0.4); }
        if (L.t > 0.35 && !L.bump2) { L.bump2 = 1; sfx('eg_catch', { g: 0.9, rate: 0.9 }); }
        if (L.t > 0.8 && !L.bump3) { L.bump3 = 1; sfx('eg_laugh', { g: 0.85, rate: 1.05 }); }
        if ((L.t > 0.5 && LANDX - S.px < 0.03) || L.t > 2.6) { const c0 = W.camper.boatPitch || 0; toFoot(W); V.boat = false; V.moored = true; S.px = LANDX - SEATOFF + 0.13; S.vel = 0; S.py = egyptGround(S.px); S.sitting = true; S.seatT = 0; W.camIn = { bench: SEAT.hy - 0.2 - 0.36 }; W.camper.sit = 1; S.facing = 1;
          S.dog.x = LANDX + HULL.dogX; S.dog.y = egyptGround(S.dog.x); S.dog.z = 0.1; S.busy = 1.4; H.catOn = 1; H.catK = { wake: H.cat >= 5 ? 2.2 : 0 }; V.catF = null;
          // (pose the fresh riders once now, so their first drawn frame is already seated; show the moored hull this very frame)
          try { W.camper.update({ dt: 0.001, speed: 0, face: 1, sit: true, bench: SEAT.hy - 0.2 - 0.36, lantern: 0 }); W.dog.update({ dt: 0.001, speed: 0, face: 1, sit: true }); } catch (e) { /* the frame after poses them anyway */ }
          MRB.s.move(mrB, LANDX + HULL.dx, by - 0.02); MRB.s.look(mrB, 1); MRN.s.move(mrN, LANDX + HULL.dx, by - 0.005); MRN.s.look(mrN, 1); MRB.s.move(mrR, LANDX + HULL.dx, by + 0.017); MRB.s.look(mrR, 0.6);
          W.placeActors(S); L.ts = L.t; } }
      else if (!H.ashore) { S.busy = Math.max(S.busy, 0.2);
        const ls = L.t - (L.ts !== undefined ? L.ts : L.t);
        if (ls > 1.1 && S.sitting) { S.sitting = false; }
        if (ls > 2.0) { W.camIn = null; S.auto = 1; }
        if (S.px > BANKX + 1.2) { S.auto = 0; H.ashore = true; S.busy = 0; sfx('eg_steps', { g: 1.0 }); } } }
    if (H.ashore && !H.hint2 && px > BANKX + 9) { H.hint2 = 1; W.ctlHint = true; }
    if (!V.boat && H.ashore && !H.bye && px > BANKX + 4) { H.bye = 1; G.shot = 'wave'; }
    // (a test jump past the landing goes ashore at once)
    if (V.boat && !H.land && (S.px > LANDX + 0.5 || S.camX > LANDX + 7)) { const jx = Math.max(BANKX + 1.4, S.camX - 2.3); toFoot(W); V.boat = false; V.moored = true; H.land = { t: 9 }; H.ashore = true; H.catOn = 1; H.rope = 3; H.cat = 5; W.ctlHint = true; H.catK = { wake: 0 }; H.catX = jx - 1.8; V.catF = null; S.px = jx; S.py = egyptGround(jx); S.dog.x = jx + 1.2; S.dog.y = egyptGround(S.dog.x); S.dog.z = 0.1; }

    // ---- the lane: the baker slides a loaf in and holds one up as they pass; tea is raised; the bead seller shows her necklace
    if (!V.boat) {
      baker.set(abs(px - 129.6) < 4 ? 1 : 0); if (abs(px - 129.6) < 4 && !H.bread) { H.bread = 1; sfx('eg_bread', { g: 0.5 }); }
      tea.set(abs(px - 145.4) < 3.5 ? 1 : 0); beads.set(abs(px - 137) < 3 ? 1 : 0);
      for (const h of hens) { h.t += dt; const ph = frac(h.t / 2.4); if (ph > 0.85 && 0) { h.x += (h.fl ? -0.25 : 0.25) * dt; if (abs(h.x - h.x0) > 0.6) h.fl = !h.fl; } h.b.show(h.n, h.fl, Hm(W, h.n)).rot(ph < 0.6 && h.n === 'an6' ? 0.25 * sm(frac(ph / 0.15)) * (h.fl ? -1 : 1) : 0).at(h.x, walkY(h.x), -3.4).alpha(1); }
      if (abs(px - 157) < 6 && !H.camel) { H.camel = 1; sfx('eg_camel', { g: 0.5 }); camels[1].set(1); driver.set(1); }
      if (px > 166) { driver.set(0); camels[1].set(0); }
      // ---- 3. the kite: it flies over the boy, dives into the sand; lift it up for him, he runs, it climbs again
      { if (H.kite === undefined) H.kite = 0; const BH = [[0.56, 0.97], [0.64, 0.85], [0.6, 1.1]][boy.cur || 0] || [0.56, 0.97], hand = [boy.x + BH[0], boy.y + BH[1]]; let kp = null, ks = 'ib7', ka = 1, rot = 0, ksz = 0, ktaut = 0, hf = 1;
        // one kite painting throughout: flying it is the diamond; lying on the sand it is the same diamond foreshortened (its height
        // squashed to LF), and picked up it tilts back up to full height in his hand: no second painting, no swap, the line always on it
        const KL0 = 0.7, LF = 0.24, sandY = walkY(KS) + 0.04, lyC = [KS, sandY + 0.5 * KL0 * LF];
        if (H.kite === 0) { kp = [boy.x + 3 + sin(T * 0.7) * 0.6, boy.y + 6 + sin(T * 1.1) * 0.5]; rot = sin(T * 1.7) * 0.2; boy.set(0); if (px > KX - 9) { H.kite = 1; H.kt = 0; sfx('eg_kite', { g: 0.75 }); } }
        else if (H.kite === 1) { H.kt += dt; const u = sstep(0, 1.4, H.kt); ksz = lerp(1.35, KL0, u); hf = 1 - (1 - LF) * sstep(0.8, 1, u); kp = [lerp(boy.x + 3, lyC[0], u), lerp(boy.y + 6, lyC[1], u)]; rot = 2.4 * u * (1 - sstep(0.75, 1, u)); boy.set(0); if (H.kt > 9 && abs(S.px - KX) < 2.5) { H.kite = 6; H.kt = 0; } else if (H.kt > 6 && S.px > KX + 3) { H.kite = 5; H.kt = 0; } }
        else if (H.kite === 5) { H.kt += dt; const u = sstep(1.0, 4.0, H.kt); hf = lerp(LF, 1, sstep(0.4, 1.2, H.kt)); ksz = lerp(KL0, 1.35, u); const c0 = [KS, sandY + 0.5 * KL0 * hf]; kp = [lerp(c0[0], boy.x + 3, u), lerp(c0[1], boy.y + 6, u)]; rot = 0.3 * sin(H.kt * 3) * (1 - u) * sstep(0.8, 1.4, H.kt); boy.set(H.kt < 1.0 ? 0 : H.kt < 3.5 ? 2 : 0); if (H.kt > 4.2) H.kite = 3; }
        else if (H.kite === 6) { H.kt += dt; kp = lyC; ksz = KL0; hf = LF; boy.set(0);
          // (the approach: a few steps to the spot where his kneeling hand meets the kite's near edge; then the help begins)
          const dxa = KX - S.px; if (abs(dxa) > 0.05 && H.kt < 3) S.auto = Math.sign(dxa); else { S.auto = 0; S.vel = 0; S.px = KX; S.facing = 1; H.kite = 2; H.kt = 0; touch(S, KS, { busy: 2.6, reach: 2.3, kneel: 0.95 }); } }
        else if (H.kite === 2) { H.kt += dt; const t = H.kt;
          // he kneels and reaches; the kite tilts up off the sand by its near tip into his hand (0.55-1.0 s), he rises with it and holds it
          // up, the boy keeps the line taut, then it goes. (The kite and its line live on the z -1.9 plane: the hand is carried to that plane.)
          const cm = W.gfx.cam.position, kz = (cm.z + 1.9) / cm.z, toK = (q) => [cm.x + (q[0] - cm.x) * kz, cm.y + (q[1] - cm.y) * kz], toC = (q) => [cm.x + (q[0] - cm.x) / kz, cm.y + (q[1] - cm.y) / kz];
          const hz = c && c.hand ? [S.px + c.hand[0] * S.facing, S.py + c.hand[1] - 0.22 * (c.kneel || 0)] : [S.px + 0.4, S.py + 0.9], sandE = toC([KS - 0.42, walkY(KS) + 0.02]), hk = toK([hz[0] + 0.04, hz[1]]);
          const TG = 1.0, up = sstep(TG, TG + 0.9, t);
          if (c) c.reachAt = t < 3.0 ? [up < 0.6 ? lerp(sandE[0] - S.px - 0.05, 0.58, up / 0.6) : lerp(0.58, 0.3, (up - 0.6) / 0.4), lerp(sandE[1] - S.py - 0.12, 1.42, up)] : null;
          ksz = KL0;
          if (t < 2.3) { const g = sstep(0.55, TG, t); hf = lerp(LF, 1, g); kp = [lerp(lyC[0], hk[0] + 0.04 + 0.1 * up, g), lerp(lyC[1], hk[1] + 0.06 * KL0, g)]; rot = 0.12 * g * (1 - up) + 0.08 * up; ktaut = 1; boy.set(0); if (t > TG && !H.kg) { H.kg = 1; sfx('eg_flap', { g: 0.4, rate: 1.3 }); } H.kh = kp; }
          else { const u = sstep(2.3, 6, t), h0 = H.kh || kp || [KS, walkY(KS) + 1]; kp = [lerp(h0[0], boy.x + 3, u), lerp(h0[1], boy.y + 6, u)]; ksz = lerp(KL0, 1.35, sstep(2.3, 4.5, t)); rot = lerp(0.08, 0, u) + 0.3 * sin(t * 3) * (1 - u); ktaut = 1 - sstep(4.5, 6, t); boy.set(t < 3.2 ? 0 : t < 5.2 ? 1 : 2); if (!H.kj) { H.kj = 1; audio.musicDuck && audio.musicDuck(0.3, 3.5); sfx('eg_boy', { g: 0.95 }); sfx('eg_kite', { g: 0.75 }); } }
          if (t > 7) { H.kite = 3; if (c) c.reachAt = null; } }
        else { kp = [boy.x + 3 + sin(T * 0.7) * 0.6, boy.y + 6 + sin(T * 1.1) * 0.5]; rot = sin(T * 1.7) * 0.2; if (boy.cur === 2 && frac(T * 0.2) > 0.6) boy.set(0); }
        boy.at(KX + 2.05, walkY(KX + 2.05));
        if (kp) { const kh = ksz || 1.35, kw = kh * W.F('ib7').aspect; kite.show('ib7', false, kh).at(kp[0], kp[1], -1.9).rot(rot).alpha(ka); KL.s.size(kite.i, kw, kh * hf); kstr.draw(hand, [kp[0] - 0.074 * kh, kp[1] - 0.22 * kh * hf], lerp(0.4, 0.04, ktaut)); } } }

    // ---- into the pyramid and out again: the doorway goes dark, the lantern is lit; the high door is a blaze of sunset
    { const want = !V.boat && px > DOOR && px < EXIT ? 'in' : !V.boat && px >= EXIT ? 'sun' : 'out';
      if (want !== V.ph && !V.sw) { V.sw = want; S.fadeTo = 1; S.fadeRate = want === 'sun' ? 3.5 : 4.5; W.gfx.post.uFadeC.value.set(...(want === 'sun' ? [1, 0.86, 0.62] : [0.02, 0.016, 0.012])); }
      if (V.sw && S.fade > 0.97) { setPhase(V.sw); if (V.sw === 'in') { S.lantern = true; sfx('eg_steps', { g: 0.4 }); } V.sw = null; S.fadeTo = 0; S.fadeRate = V.ph === 'sun' ? 0.9 : 1.6; } }
    if (V.ph !== 'in' && !V.sw && S.lantern && px > EXIT + 3) S.lantern = false;
    if (V.ph === 'in' && !S.lantern) S.lantern = true;
    // the gallery: the camper holds the lantern up, its light reaching up the courses
    { const inG = V.ph === 'in' && px > GAL0 - 1 && px < GAL1 + 1, inO = V.ph === 'in' && px > OUT0 && px < EXIT - 1; V.lift = lerp(V.lift || 0, inG ? 1 : 0, ease(dt, 1.5)); V.galL = V.ph === 'in' ? Math.max(sstep(GAL0 - 3, GAL0 - 0.5, px) * (1 - sstep(GAL1 + 1, GAL1 + 3, px)), 0.35 * sstep(OUT0, OUT0 + 2, px) * (1 - sstep(EXIT - 3, EXIT - 1, px))) : 0;   // (by place, not by time: a slow first frame on the Mac left it dark)
      // (r19) inside, the feet go on the treads under them (chars3d s.steps; Moss's paws through dogIn.steps); the walk line itself is smoothed
      if (!V.ci) { V.ci = { steps: (dx) => INS.T(W.S.px + dx) - W.S.py }; V.ciG = { reachUp: 0.55, steps: V.ci.steps }; V.di = { steps: (dx) => INS.T(W.S.dog.x + dx) - W.S.dog.y }; }
      if (V.ph === 'in' && INS) { if (!(W.camIn && W.camIn !== V.ci && W.camIn !== V.ciG)) W.camIn = inG ? V.ciG : V.ci; W.dogIn = V.di; }
      else { if (W.camIn === V.ci || W.camIn === V.ciG) W.camIn = null; if (W.dogIn === V.di) W.dogIn = null; }
      // the torches: their light by distance (so the four nearest lights trade places unseen), their glow on the stone, flickering
      for (const t of torches) { const on = V.ph === 'in' ? 1 : 0, fl = 0.86 + 0.14 * sin(T * 8.3 + t.ph) * sin(T * 3.7 + t.ph * 1.3); t.l.i = 1.05 * on * (1 - sstep(3.5, 6.5, abs(t.x - px))); TL.s.look(t.g, 0.34 * on * fl); }
      for (const sh of shafts) TL.s.look(sh.i, (V.ph === 'in' ? 1 : 0) * sh.a * (0.78 + 0.22 * sin(T * 0.35 + sh.ph)));
      const lp = c && c.lanternPos ? [px + c.lanternPos[0] * S.facing, S.py + c.lanternPos[1]] : [px, S.py + 1];
      IG.s.move(vaultG, lp[0] + 1.2, lp[1] + 3.2); IG.s.look(vaultG, 0.13 * V.lift * (0.92 + 0.08 * sin(T * 7.1))); IG.s.move(vaultG2, lp[0] + 3.0, lp[1] + 9.0); IG.s.look(vaultG2, 0.1 * V.lift);
      IG.s.move(vaultG3, lp[0] - 2.2 * S.facing, lp[1] + 0.9); IG.s.look(vaultG3, 0.13 * V.galL * (0.94 + 0.06 * sin(T * 6.3)));
      // (r19: the gallery's painted stone is pale; held up, the lantern no longer burns it white)
      lanBig.x = lp[0]; lanBig.y = lp[1] + 0.3; lanBig.i = V.ph === 'in' ? 0.5 + 0.38 * Math.max(V.lift, V.galL) : 0; lanBig.k = 1 / Math.pow(6 + 5 * V.galL, 2); }
    // ---- 4. the guardian's lamp
    if (V.ph === 'in') { const L = H.lamp, lp = [GX - 0.35, YTOP + 0.98];
      if (L) { L.t += dt; if (L.t > 1.0 && !L.lit) { L.lit = 1; audio.musicDuck && audio.musicDuck(0.3, 5); guard.set(1); sfx('eg_lamp', { g: 1.2 }); } if (L.t > 2.4 && !L.bow) { L.bow = 1; guard.set(2); sfx('eg_guard', { g: 0.9 }); } if (L.t > 4.2 && !L.up) { L.up = 1; guard.set(3); sfx('eg_echo', { g: 0.6, rev: 0.5 }); notice(S, GX, 3, 1.5); } if (L.t > 8) guard.set(1); }
      else if (px > GX + 2) { H.lamp = { t: 1.0 }; }
      else guard.set(0);
      const on = H.lamp && H.lamp.lit ? 1 : 0, fl = 0.9 + 0.1 * sin(T * 9.3) * sin(T * 3.1); V.gl = lerp(V.gl || 0, on, ease(dt, 2));
      GG.s.move(gGlow, lp[0], lp[1]); GG.s.look(gGlow, 0.35 * V.gl * fl); GG.s.move(gCore, lp[0], lp[1]); GG.s.look(gCore, 0.6 * V.gl * fl); gLight.i = 1.6 * V.gl; }
    else gLight.i = 0;
    // ---- life along the walk
    if (!V.boat) {
      // the donkey rider plods up the lane ahead of them, nodding

      // the oven breathes smoke
      if (abs(px - 133) < 16 && frac(T * 1.4) < dt * 1.4) W.puff(134.2, walkY(134) + 1.3, { n: 1, size: 0.22, grow: 2.2, up: 0.5, spread: 0.15, life: 3.2, alpha: 0.22, grav: 0.05, z: -5.9, vx: 0.15 });
      // pigeons burst off the dovecote as they pass
      if (!H.doves && px > 130) { H.doves = 0.001; sfx('eg_pigeons', { g: 0.5 }); }
      if (H.doves) { H.doves += dt; for (const d of doves) { const t = H.doves; d.x = 133 + d.vx * t + sin(t * 2 + d.ph) * 0.4; d.y = walkY(133) + 4.2 + d.vy * t * (1 - t / 14) + sin(t * 3 + d.ph) * 0.2; d.b.show(frac(T * 7 + d.ph) < 0.5 ? 'an10' : 'an11', false, 0.32).at(d.x, d.y, -5.8).alpha(t < 9 ? 1 : 0); } }
      // the fox ducks behind the blocks when they come close, the hoopoe raises its crest and flies
      fox.alpha(1 - sstep(164, 167, px)); 
      // the girl claps when the kite is up again
      girl.set(0); girl.at(KX + 5.4, walkY(KX + 5.4) + (H.kite === 2 && H.kt > 3 && H.kt < 6.5 ? abs(sin(H.kt * 9)) * 0.06 : 0));
    }
    for (const r of raptors) { const a = T * 0.18 + r.k * 3, cx = 150 + r.k * 14; r.b.show('an12', -sin(a) < 0, 0.8).at(cx + cos(a) * 7, 24 + sin(a * 1.7) * 1.5, -40).rot(0.15 * sin(a)).alpha(!V.boat && V.ph === 'out' ? 1 : 0); }
    // at sunset the boy's kite is far off over the desert, a speck against the sky
    farKite.show('ib7', false, 0.7).at(px + 18 + sin(T * 0.4) * 1.5, YX + 9 + sin(T * 0.7) * 0.6, -30).rot(0.2 * sin(T * 1.3)).alpha(V.ph === 'sun' ? 1 : 0);
    // out of the dark into the blaze and a few steps down the face, where the pyramids show: they stop and look (the camera close on them)
    if (V.ph === 'sun' && !H.sb && px > EXIT + (cam.aspect < 1 ? 14.5 : 11)) { H.sb = { t: 0 }; audio.musicDuck && audio.musicDuck(0.3, 4); sfx('eg_echo', { g: 0.78, rev: 0.8 }); }
    V.px = px; if (W.bd) W.bd.o.zoom = V.ph === 'sun' ? sunZoom(cam.aspect) : lerp(1.06, 1.12, sstep(BANKX, BANKX + 12, px));
    // (r25) the Sphinx locked to the backdrop painting (see its build): the painting's own mapping to the screen (uPan, uFw, uVs, uVo, set
    // by the backdrop this frame), the spot found on screen, then carried onto the Sphinx's plane through the camera
    if (W.bd && SPH.on) { const bu_ = W.bd.u, fw = bu_.uFw.value, sx = (SPH.u - bu_.uPan.value) / fw, sy = (SPH.v - 0.5 - bu_.uVo.value) / bu_.uVs.value + 0.5, sh = SPH.h / bu_.uVs.value;
      const onPlane = (ax, ay) => { SPH.v3 = SPH.v3 || new THREE.Vector3(); SPH.v3.set(ax * 2 - 1, ay * 2 - 1, 0.5).unproject(cam); const k = (SPZ - cam.position.z) / (SPH.v3.z - cam.position.z); return [cam.position.x + (SPH.v3.x - cam.position.x) * k, cam.position.y + (SPH.v3.y - cam.position.y) * k]; };
      const p0 = onPlane(sx, sy), p1 = onPlane(sx, sy + sh), hh = p1[1] - p0[1], a = V.ph === 'out' && !V.boat ? bu_.uMix.value : 0;
      sphL.s.move(SPH.i, p0[0], p0[1], SPZ); sphL.s.size(SPH.i, hh * asp('ds0'), hh); sphL.s.look(SPH.i, a);
      sphL.s.move(SPH.sh, p0[0], p0[1] + hh * 0.06, SPZ); sphL.s.size(SPH.sh, hh * asp('ds0') * 0.9, hh * 0.11); sphL.s.look(SPH.sh, 0.4 * a); }
    if (V.skyX) { const on = V.ph === 'sun' && cam.aspect < 1 && W.bd; V.skyX.m.visible = !!on; if (on) { const u = W.bd.u; V.skyX.mat.uniforms.uEdge.value = (0.998 - 0.5 - u.uVo.value) / u.uVs.value + 0.5; V.skyX.mat.uniforms.uTint.value.copy(u.uTint.value); } }
    sunDunes.s.mesh.visible = false;
    if (H.sb && H.sb.t < 9) { H.sb.t += dt; if (H.sb.t < 3.6) { S.busy = Math.max(S.busy || 0, 0.15); S.busyX = px + 1.4; S.vel = 0; S.lookX = px + 30; S.lookT = 0.4; } }
    // at the end the cat sits down and watches them go: this is her desert
    if (H.catK && px > END - 7.5 && !H.catStay) { H.catStay = 1; notice(S, H.catK.x, 2.5, 2); }
    if (V.reflFade) { const F = V.reflFade; F.t += dt; for (const sp of F.list) { sp.look(0, Math.max(0, 0.4 * (1 - F.t / 0.6))); if (F.t > 0.6) sp.mesh.visible = false; } if (F.t > 0.6) V.reflFade = null; }
    if (V.ph === 'sun' && !H.sunS) { H.sunS = 1; notice(S, px + 20, 4, 2); sfx('eg_pigeons', { g: 0.45 }); }
  });
}

// ------------------------------------------------------------------ the chapter
export const egyptDef = {
  id: 'egypt', cardInk: 'brown', num: 'XXV', title: 'The Nile and the Pyramids', sub: 'a felucca at dawn, a lantern inside', len: LEN, start: 4, min: 3, end: END, endKind: 'walk',
  get boat() { return V.boat; }, boatLead: 0.7, boatDrive, boatY, boatPitch: () => V.pitch,
  boatHint: (touch) => (touch ? 'hold right to sail' : 'hold  →  or  D  to sail'),
  audio: Math.max(0, audio.biomeNames.indexOf('Nile Felucca')), surface: 'sand', seed: 263,
  look: { sunZ: -0.55, key: 0.26, rim: 0.7, rays: 0.3, dof: 0, cir: 0, con: 1.1, vig: 0.34, lightK: 1, cook: 0.2, cookS: 0.05, cookV: [0.008, 0.002], cookC: [0.1, 0.08, 0.04] },
  get shoreV() { return V.ph === 'sun' ? 0.17 : lerp(0.38, 0.29, sstep(BANKX, BANKX + 12, V.px || 0)); }, fade: '#2a1a14', fadeIn: '#f6dcc0', windAmt: 0.3,
  ground: egyptGround, waterAt: () => 0.5, cam: egyptCam,
  backPan: (cx) => (V.ph === 'sun' ? sunPan(cx) : clamp((cx + 10) / (DOOR + 20), 0, 1)),
  P: { light: '#ffe6b8', shade: '#2a2a44', dir: 1,
    pine: ['#2a3a28', '#3e5a34', '#6a8a48', '#b0c070'], leaf: ['#2a4a2c', '#45703a', '#7aa84c', '#c6d878'], trunk: ['#4a3626', '#8a6a48'],
    rock: ['#8a7058', '#c4a47c', '#ecd6aa'], grass: ['#5a7a3a', '#8aa84c', '#c8d070'], moss: '#8aa04a', snow: ['#9fb8d8', '#d8e6f2', '#ffffff'], cloud: ['#fff0d8', '#d8b8b0'] },
  // dawn on the river (pink and gold), the gold afternoon of the desert, the dark inside lit only by lanterns, the sunset outside
  keys: [
    { at: 0, top: '#6f94c4', mid: '#f0b890', bot: '#fbd4a4', sun: [0.84, 0.6], discC: '#fff2dc', sunR: 0.0001, glow: 0, sat: 1.05, tint: [1.02, 0.99, 0.98], sunC: '#ffd8a8', fog: '#d4b4a6', amb: [1.0, 0.94, 0.92], bloom: 0.8, wind: 0.5, backMix: 0, backTint: [1, 1, 1], rays: 0.3, rim: 0.7, key: 0.24 },
    { at: 0.34, top: '#7aa0cc', mid: '#f2c8a0', bot: '#fbdcb0', sun: [0.84, 0.6], discC: '#fff6e0', sunR: 0.0001, glow: 0, sat: 1.06, tint: [1.02, 1.0, 0.97], sunC: '#ffe0b0', fog: '#d8c0a8', amb: [1.02, 0.98, 0.94], bloom: 0.9, wind: 0.5, backMix: 0, backTint: [1, 1, 1], rays: 0.3, rim: 0.75, key: 0.26 },
    { at: 0.355, top: '#8ab0d0', mid: '#f2dcc0', bot: '#fbe6c4', sun: [0.84, 0.6], discC: '#fff6e0', sunR: 0.0001, glow: 0, sat: 1.06, tint: [1.02, 1.0, 0.97], sunC: '#ffe0b0', fog: '#d8c0a8', amb: [1.02, 0.98, 0.94], bloom: 0.9, wind: 0.5, backMix: 0, backTint: [1, 1, 1], rays: 0.3, rim: 0.75, key: 0.26 },
    { at: 0.372, top: '#90b0cc', mid: '#f2dcb0', bot: '#f8e0b0', sun: [0.8, 0.6], discC: '#fff6e0', sunR: 0.0001, glow: 0, sat: 1.07, tint: [1.04, 1.0, 0.95], sunC: '#ffd090', fog: '#d0b088', amb: [1.0, 0.95, 0.88], bloom: 0.9, wind: 0.45, backMix: 0.55, backTint: [0.98, 0.9, 0.8], rays: 0.4, rim: 0.85, key: 0.3 },
    { at: 0.39, top: '#90b0cc', mid: '#f2dcb0', bot: '#f8e0b0', sun: [0.8, 0.6], discC: '#fff6e0', sunR: 0.0001, glow: 0, sat: 1.07, tint: [1.04, 1.0, 0.95], sunC: '#ffd090', fog: '#d0b088', amb: [1.0, 0.95, 0.88], bloom: 0.9, wind: 0.45, backMix: 1, backTint: [0.98, 0.9, 0.8], rays: 0.4, rim: 0.85, key: 0.3 },
    { at: 0.42, top: '#90b0cc', mid: '#f2dcb0', bot: '#f8e0b0', sun: [0.8, 0.6], discC: '#fff6e0', sunR: 0.0001, glow: 0, sat: 1.07, tint: [1.04, 1.0, 0.95], sunC: '#ffd090', fog: '#d0b088', amb: [1.0, 0.95, 0.88], bloom: 0.9, wind: 0.45, backMix: 1, backTint: [0.98, 0.9, 0.8], rays: 0.4, rim: 0.85, key: 0.3 },
    { at: 0.7, top: '#7a98c0', mid: '#f0c890', bot: '#f6c880', sun: [0.8, 0.6], discC: '#fff0d8', sunR: 0.0001, glow: 0, sat: 1.08, tint: [1.06, 0.99, 0.92], sunC: '#ffb868', fog: '#c89c70', amb: [1.0, 0.9, 0.82], bloom: 0.92, wind: 0.4, backMix: 1, backTint: [0.98, 0.89, 0.78], rays: 0.4, rim: 0.9, key: 0.3 },
    { at: 0.74, top: '#060505', mid: '#0a0806', bot: '#0c0a08', sun: [0.5, 0.5], discC: '#000000', sunR: 0.0001, glow: 0, sat: 1.04, tint: [1.0, 0.96, 0.9], sunC: '#ffb060', fog: '#0c0906', amb: [0.11, 0.095, 0.085], bloom: 1.25, wind: 0, backMix: 1, backTint: [1, 1, 1], rays: 0, rim: 0.15, key: 0.02 },
    { at: 0.8, top: '#1a120c', mid: '#2a1c12', bot: '#3a2818', sun: [0.5, 0.5], discC: '#000000', sunR: 0.0001, glow: 0, sat: 1.04, tint: [1.04, 0.97, 0.88], sunC: '#ffb060', fog: '#2a1a0e', amb: [0.34, 0.27, 0.2], bloom: 1.2, wind: 0, backMix: 1, backTint: [1, 1, 1], rays: 0, rim: 0.3, key: 0.06 },
    { at: 0.84, top: '#060505', mid: '#0a0806', bot: '#0c0a08', sun: [0.5, 0.5], discC: '#000000', sunR: 0.0001, glow: 0, sat: 1.04, tint: [1.0, 0.96, 0.9], sunC: '#ffb060', fog: '#0c0906', amb: [0.11, 0.095, 0.085], bloom: 1.25, wind: 0, backMix: 1, backTint: [1, 1, 1], rays: 0, rim: 0.15, key: 0.02 },
    { at: 0.9, top: '#4a4a80', mid: '#e88a68', bot: '#ffb070', sun: [0.69, 0.47], discC: '#fff0c8', sunR: 0.0001, glow: 0, sat: 1.1, tint: [1.06, 0.95, 0.9], sunC: '#ff9450', fog: '#e89870', amb: [1.04, 0.84, 0.76], bloom: 1.1, wind: 0.35, backMix: 0, backTint: [1, 1, 1], rays: 0.7, rim: 1.0, key: 0.3 },
    { at: 1, top: '#3a3a74', mid: '#d07a68', bot: '#f09a68', sun: [0.69, 0.47], discC: '#fff0c8', sunR: 0.0001, glow: 0, sat: 1.1, tint: [1.04, 0.94, 0.92], sunC: '#ff8a50', fog: '#c88070', amb: [0.94, 0.78, 0.76], bloom: 1.12, wind: 0.3, backMix: 0, backTint: [1, 1, 1], rays: 0.6, rim: 0.9, key: 0.26 },
  ],
  story: [
    { x: 6, text: 'Grandpa’s map ends its river page with three little triangles and one word: dawn.', dur: 9 },
    { x: 40, text: 'He sailed this river once, when he was younger than me. He still talks about the sail.', dur: 8 },
    { x: 84, text: 'Grandpa says cats choose you. This one chose Moss.', dur: 7 },
    { x: 196, text: 'Inside it was darker than any night. Grandpa’s lantern was all the light there was.', dur: 9 },
    { x: 266, text: 'And then the door opened onto the sun going down behind the pyramids, just like his drawing.', dur: 9 },
  ],
  build: egyptBuild,
};
