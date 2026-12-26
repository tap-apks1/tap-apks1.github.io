// Chapter: Glowworm Deep. Grandpa's map marks his old silver-mine tunnel as the way under the mountain; his ore cart is
// still waiting at the adit. The camper and Moss ride it through the mountain (cartplay.js: gravity, momentum, pump,
// brake, hops and ducks, two junctions) past a glowworm grotto, a crystal cavern, a colony of bats, Grandpa's lamp
// station and an underground waterfall, and burst out into the snow on the high side.
// Three sets share the line: the morning mountainside, the mine, the snowy pass. A dip to black (going in) and a
// white-out (coming out) swap them, so the side-on picture never has to show a tunnel being entered.
import * as PT from './paint.js';
import { THREE, U, PREMULT, NOISE } from './gfx.js';
import { onWater, bokeh } from './kit.js';
import { notice } from './life.js';
import { audio } from './audio.js';
import { mid, sfx, rail as railOf, hint } from './cartplay.js';
const { v3 } = PT;
const sin = Math.sin, cos = Math.cos, clamp = (v, a, b) => (v < a ? a : v > b ? b : v), lerp = (a, b, t) => a + (b - a) * t;
const sm = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const band = (x, a, b, e) => sm(a - e, a + e, x) * (1 - sm(b - e, b + e, x));
export const MINE_AUDIO = Math.max(0, audio.biomeNames.indexOf('Glowworm Deep'));
const TOUCH = typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches;

// ---------------------------------------------------------------- the line
// a smooth curve through points (finite-difference Hermite: steady slopes, no overshoot to speak of)
function curve(P) {
  const n = P.length, m = P.map((p, i) => (i === 0 ? (P[1][1] - p[1]) / (P[1][0] - p[0]) : i === n - 1 ? (p[1] - P[i - 1][1]) / (p[0] - P[i - 1][0]) : (P[i + 1][1] - P[i - 1][1]) / (P[i + 1][0] - P[i - 1][0])));
  return (x) => {
    if (x <= P[0][0]) return P[0][1]; if (x >= P[n - 1][0]) return P[n - 1][1];
    let lo = 0, hi = n - 1; while (hi - lo > 1) { const k = (lo + hi) >> 1; if (P[k][0] <= x) lo = k; else hi = k; }
    const [x0, y0] = P[lo], [x1, y1] = P[hi], h = x1 - x0, t = (x - x0) / h, t2 = t * t, t3 = t2 * t;
    return (2 * t3 - 3 * t2 + 1) * y0 + (t3 - 2 * t2 + t) * h * m[lo] + (-2 * t3 + 3 * t2) * y1 + (t3 - t2) * h * m[hi];
  };
}
const A = [[-40, 0.6], [0, 0.4], [10, 0.25], [22, 0], [30, -0.3], [40, -0.9], [52, -1.6], [60, -1.9], [70, -3.6], [78, -5.6], [84, -5.3], [90, -6.6], [98, -8.8], [104, -8.6], [110, -8.0], [116, -7.2], [122, -6.9],
  [130, -6.8], [142, -6.9], [154, -7.1], [162, -7.3], [168, -7.5]];
const J1 = { x0: 156, xs: 168, x1: 236, def: 'dn', dn: [[176, -9.0], [186, -10.4], [200, -10.8], [214, -10.4], [224, -9.6]], up: [[176, -6.7], [186, -6.5], [196, -7.4], [208, -9.4], [220, -9.4], [228, -9.0]] };
const B = [[236, -8.6], [244, -8.0], [252, -9.6], [260, -11.4], [266, -11.0], [272, -11.6], [280, -11.2], [288, -10.9], [296, -10.9], [304, -11.0], [310, -11.0]];
const J2 = { x0: 300, xs: 310, x1: 366, def: 'up', up: [[318, -10.0], [326, -9.4], [338, -9.3], [350, -9.8], [358, -10.8]], dn: [[318, -12.4], [328, -14.4], [340, -14.6], [352, -13.6], [360, -12.6]] };
const C = [[366, -12.0], [374, -13.4], [382, -15.6], [388, -15.2], [396, -17.6], [404, -17.2], [412, -19.0], [420, -19.6], [428, -19.4], [434, -19.0], [440, -18.8], [450, -18.6], [460, -18.5], [470, -18.5], [500, -18.5]];
const LINE = { dn: curve([...A, ...J1.dn, ...B, ...J2.dn, ...C]), up: curve([...A, ...J1.up, ...B, ...J2.up, ...C]) };
// the low line is the ground line: where a junction has its high line on trestles, the low one lies on the floor
const inJ = (x) => (x >= J1.xs && x < J1.x1) || (x >= J2.xs && x < J2.x1);
const GAPS = [[99, 101], [261.5, 263.5], [399, 401], [419, 421]];
const BEAMS = [{ x: 82, k: 'beam' }, { x: 108, k: 'rock' }, { x: 386, k: 'beam' }, { x: 409, k: 'rock' }];
// the grotto's black water. (Raised 1.6 m from -11.4: from the cart on the trestle the waterline sat just under the frame, so the
// legs ran out of the picture and the mirrored cavern below them read as more cavern, not as a lake. WATER0 keeps the old
// level for what hangs from the roof: the glowworms and the cavern painting stay where they were.)
const WATER = -9.8, WATER0 = -11.4;
const grotto = (x) => band(x, 126, 164, 3.5);
// the underground waterfall's plunge pool: it spreads out behind the low line, under the high line's trestles (their legs stood on
// dry gravel beside a waterfall whose water went nowhere)
const FPOOL = { x0: 328.5, x1: 347.5, y: -14.62, z0: -4.6, z1: -0.85 };
const fpool = (x) => band(x, 331, 345, 2);
// the floor: the low line's ballast, the grotto's water, the dark cracks under the broken rails
export function mineGround(x) { return LINE.dn(x); }
function floorY(x) {
  let y = LINE.dn(x) - 0.06;
  y = lerp(y, WATER - 0.9, grotto(x));
  for (const [a, b] of GAPS) y -= 2.4 * band(x, a, b, 0.35);
  return y;
}
// the rock overhead: low in the tunnels, lifted away in the caverns
const roomH = (x) => 4.4 + 10 * band(x, 120, 168, 5) + 5 * band(x, 168, 233, 4) + 0.5 * band(x, 276, 304, 3) + 6.5 * band(x, 306, 366, 4) + 0.3 * band(x, 368, 434, 3);
const ceil0 = (x) => Math.max(LINE.dn(x), inJ(x) ? LINE.up(x) : -99) + roomH(x);
// over each low rock the roof sags down to meet it, so the boulder is the roof's own underside bulging into the line, never a rock hung in mid-air
const sag = (x) => (x > 100 && x < 116 ? band(x, 107.6, 112.0, 1.1) : 0) + (x > 401 && x < 417 ? band(x, 408.6, 413.0, 1.1) : 0);
const ceilY = (x) => ceil0(x) - 1.3 * sag(x);
const wallOn = (x) => 1 - band(x, 118, 233, 2.5) - band(x, 307, 366, 2.5);

export async function mineBuild(W) {
  const R = W.R, LEN = W.len, d = W.d;
  { const k = audio.biomeNames ? audio.biomeNames.indexOf('Glowworm Deep') : -1; if (k >= 0) d.audio = k; }
  await W.loadArt('mine');
  W.common();
  const art = (n, h, o) => W.art(n, h, o);
  // page 1: small pieces; 2: the hero paintings; 3: long strips; 4: timbers, trestles, big rocks
  ['tub', 'chassis'].forEach((n) => art(n, 420)); ['cb0', 'cb2', 'cb3'].forEach((n) => art(n, 300));
  for (let i = 0; i < 8; i++) art('tb' + i, 300);
  for (let i = 0; i < 4; i++) art('bm' + i, 380);
  for (let i = 0; i < 12; i++) art('pp' + i, 240);
  for (let i = 1; i < 7; i++) art('st' + i, i === 2 ? 520 : 300);
  for (let i = 0; i < 8; i++) art('cr' + i, 360);
  for (let i = 0; i < 8; i++) art('bt' + i, 150);
  for (let i = 0; i < 10; i++) art('sg' + i, 330);
  for (let i = 0; i < 25; i++) art('gl' + i, i < 8 ? 300 : 170);
  for (let i = 0; i < 10; i++) art('ou' + i, 320, { leaf: [0, 1, 2, 3, 4].includes(i) ? -0.5 : 0 });
  for (let i = 0; i < 10; i++) art('sn' + i, 300, { leaf: i < 3 ? 0.3 : 0 });
  for (let i = 1; i < 6; i++) art('fa' + i, 280, { leaf: i === 2 || i === 5 ? -0.5 : 0 });
  W.def('glowL', 128, 128, (c, w, h) => PT.glow(c, w, h, '#c9b4ff'));   // crystal light
  W.def('glowC', 128, 128, (c, w, h) => PT.glow(c, w, h, '#7ff4e4'));   // glowworm light
  W.def('dropW', 32, 32, (c, w, h) => PT.softDot(c, w, h, '#dff2ff', 1));
  W.def('spark', 32, 32, (c, w, h) => PT.softDot(c, w, h, '#ffd27a', 1));
  await W.breathe();
  ['adit', 'exit', 'fa0'].forEach((n) => art(n, 1100, { page: 2 }));
  for (let i = 0; i < 6; i++) art('fg' + i, 560, { page: 2, as: 'fgs' + i, scale: 0.4 });
  await W.breathe();
  for (let i = 0; i < 3; i++) { art('rail' + i, 200, { page: 3 }); art('wl' + i, 260, { page: 3 }); art('ce' + i, 240, { page: 3 }); }
  art('lg0', 240, { page: 3 });
  await W.breathe();
  for (let i = 0; i < 6; i++) art('tm' + i, 640, { page: 4 });
  for (let i = 0; i < 3; i++) art('tr' + i, 640, { page: 4 });
  for (let i = 0; i < 5; i++) art('fr' + i, 560, { page: 4 });
  await W.breathe();

  // ---------------- the three sets: shown one at a time (0 the morning mountainside, 1 the mine, 2 the snowy pass)
  const SETS = [[], [], []];
  const put = (k, m) => { SETS[k].push(m); return m; };
  const LY = (k, z, o) => { const L = W.layer(z, o); put(k, L.s.mesh); return L; };
  const RG = (k, o) => { const r = W.ridge(o); put(k, r.mesh); return r; };
  const GR = (k, o) => { const r = W.groundRidge(o); put(k, r.mesh); return r; };
  const ST = { set: -1 };
  const show = (k) => { if (ST.set === k) return; ST.set = k; SETS.forEach((arr, i) => arr.forEach((m) => { m.visible = i === k; })); if (W.bd) W.bd.mesh.visible = k !== 1; W.sky.mesh.visible = k !== 1; };

  // the line, for cartplay
  const peb = { k: 0, t: 9 };   // the pebble toss in the grotto: the camera tips down to the water for a moment, so the rings are seen
  const rail = (x, S, line) => (line === 'up' && inJ(x) ? LINE.up(x) : LINE.dn(x));
  W.cart = {
    rail, gaps: GAPS, beams: BEAMS, junctions: [J1, J2], creepFrom: 32,   // (cartplay: left alone inside the mine, the cart creeps on; at the adit it waits for the rider)
    cap: (x, S) => Math.min(x < 24 ? 2.8 : 99, grotto(x) > 0.5 ? 2.7 : 99, x > 170 && x < 232 && S.cp.sw[J1.xs] === 'dn' ? 3.3 : 99, x > 278 && x < 300 ? 2.4 : 99, x > 314 && x < 362 && S.cp.sw[J2.xs] === 'up' ? 3.2 : 99, x > 438 ? 3.2 : 99),
    echo: (x) => 0.35 + 0.65 * Math.max(grotto(x), band(x, 170, 232, 3), band(x, 308, 366, 3)),
    lookUp: (x) => grotto(x) > 0.6 || (x > 330 && x < 346),
    cam: (S) => { const x = S.px; const jz = band(x, J1.x0 - 2, J1.xs + 3, 2) + band(x, J2.x0 - 2, J2.xs + 3, 2), g = grotto(x), c = band(x, 170, 232, 4), f = band(x, 312, 364, 4), o1 = 1 - sm(16, 24, x), o2 = sm(434, 440, x), fp = S.cp && S.cp.sw[J2.xs] === 'up' ? band(x, 333, 351, 5) : 0;   // fp: on the high line past the waterfall the camera tips down to its pool
      return { zoom: 0.56 + 0.22 * jz * (1 - g) + 0.42 * g + 0.22 * c + 0.26 * f + 0.1 * fp + 0.3 * o1 + 0.4 * o2, lift: -1.7 * g + 0.2 * c + 0.4 * f + 0.4 * o1 + 0.6 * o2 - 0.9 * peb.k * g - 2.2 * fp, look: -0.3 * g + 0.15 * f - 1.9 * peb.k * g - 1.6 * fp }; },
    init: (S) => { lantern.on = S.px > 20; ST.set = -1; show(S.px + mid(W) < 27 ? 0 : S.px + mid(W) < 434 ? 1 : 2); dip.k = 0; },
    on: (kind, S, o) => {
      if (kind === 'bump') { notice(S, S.px + 2, 1.5, 2); if (o.why === 'gap') for (let i = 0; i < 14; i++) spark(S, 1.4); }
      if (kind === 'brake') for (let i = 0, n = 1 + ((Math.random() * 2.5 * Math.min(1, o.v / 5)) | 0); i < n; i++) spark(S, 0.5 + Math.min(1, o.v / 7));
      if (kind === 'switch') { const sw = o.j === J1 ? sw1 : sw2; sw.L.s.frame(sw.i, W.F(o.line === 'up' ? 'tb3' : 'tb2'), o.line === 'up'); }
      if (kind === 'land' && o.hard > 3) for (let i = 0; i < 6; i++) spark(S, 0.9);
    },
  };

  // ---------------- far: the morning mountainside (set 0) and the snowy pass (set 2) share the backdrop, which turns from one to the other
  W.backdrop({ a: W.tex.back, b: W.tex.back2, aspect: W.man.back.back[0] / W.man.back.back[1], sun: [0.86, 0.62], zoom: 1.06, vo: 0.03, haze: [0.38, 0.55, 0.25, 0] });
  d.backPan = (x) => (x < 200 ? 0.62 : 0.42);
  // the mine (set 1): far darkness with a little rock in it, then the cavern paintings
  RG(1, { z: -48, fn: () => 40, top: v3('#0b0c12'), bot: v3('#06070b'), gradH: 30, fog: 0, gtex: W.tex.walltex, gtexS: 0.05, gdark: 0.5, grain: 0.05, ns: 0.02, edge: 0 });
  // (each painting carries its own dark vignette frame: the fade starts inside it, so it never shows as a smoky band at a cavern's end)
  const pane = (tex, x, y, z, w, br) => {
    const g = new THREE.PlaneGeometry(w, w * W.man.back[tex][1] / W.man.back[tex][0]);
    const u = { uTex: { value: W.tex[tex] }, uB: { value: br }, uK: { value: 1 } };
    const mat = new THREE.ShaderMaterial({ vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      fragmentShader: 'uniform sampler2D uTex; uniform float uB, uK; varying vec2 vUv; void main(){ vec3 c = texture2D(uTex, vUv).rgb * uB * uK; float a = smoothstep(.03, .17, vUv.x) * smoothstep(.97, .83, vUv.x) * smoothstep(.02, .14, vUv.y) * smoothstep(.98, .86, vUv.y); gl_FragColor = vec4(c * a, a); }',
      uniforms: u, ...PREMULT });
    const m = new THREE.Mesh(g, mat); m.position.set(x, y, z); m.frustumCulled = false; W.add(m); put(1, m); W.keep({ dispose: () => { g.dispose(); mat.dispose(); } });
    return u;
  };
  const gP = pane('grotto', 146, WATER0 + 1.5, -34, 92, 1.1);
  const cP = pane('crycave', 212, -9.5, -34, 84, 0.8);
  pane('cave', 338, -10, -34, 70, 0.32);
  // the grotto's far shores and columns, mirrored in the water
  const FG1 = LY(1, -16, { fog: 0.35, cap: 40, page: 4 });
  for (const [x, n, h, fl] of [[118, 'fr2', 3.2, 0], [131, 'fr1', 3.6, 1], [150, 'fr1', 3.6, 0], [161, 'fr1', 4.4, 1], [170, 'fr2', 3, 1]]) FG1.put(n, x, WATER - h * 0.12, h, { flip: !!fl, bright: 0.36, mode: 3 });   // broad rock islands, not lone spires (above the trestle's deck a single dark spike read as a hooded figure standing on it); no lamp reaches them, so they show their own paint, dimmed to the grotto's dark   // (no painted mirror image: the black water mirrors the cavern itself, and the extra one sat in a dark box)
  // the crystal cavern's far floor and the high cavern's rocks
  const FG2 = LY(1, -14, { fog: 0.3, cap: 40, page: 4 });
  for (const [x, n, h] of [[182, 'fr1', 3.4], [214, 'fr3', 7], [226, 'fr2', 3], [318, 'fr0', 12], [348, 'fr3', 8], [362, 'fr4', 12]]) {
    // in the crystal cavern no lamp reaches them, and lit like the rest they went pure black against the bright crystal wall:
    // there they show their own paint, cooled toward the cavern's lilac by its haze
    const cry = x > 172 && x < 232;
    FG2.put(n, x, LINE.dn(x) - 2.2, h, { flip: x % 2 > 0.5, root: 0.2, bright: cry ? 0.95 : 0.55, ...(cry ? { mode: 3, fog: 0 } : {}) });
  }
  { const L = LY(1, -13.6, { fog: 0.3, cap: 30 }); for (const [x, k, h] of [[178, 0, 2.6], [192, 1, 2.4], [221, 2, 1.6], [232, 3, 2], [324, 0, 3], [342, 1, 2.6], [356, 7, 5]]) L.put('sg' + k, x, LINE.dn(x) - 2.0, h, { root: 0.2, ...(x > 172 && x < 236 ? { bright: 0.9, mode: 3, fog: 0 } : { bright: 0.6 }) }); }
  put(1, W.mist(-12, -6, 4, { range: [112, 240], fn: (x) => LINE.dn(x) - 3, alpha: 0.28, scale: 0.02, speed: 0.006, glow: 0.2, tint: [0.6, 0.9, 1] }).mesh);
  await W.breathe();

  // ---------------- the morning mountainside (set 0): granite flank, pines, the adit
  {
    const flank = (x) => (x < 30 ? -30 : -1 + (x - 30) * 2.2);
    RG(0, { z: -9, fn: (x) => 0.5 + 0.4 * sin(x * 0.2) - Math.max(0, 12 - x) * 0.05, top: v3('#b08060'), bot: v3('#6a4a48'), gradH: 6, fog: 0.15, gtex: W.tex.dirt, gtexS: 0.35, gdark: 0.7, grain: 0.06, ns: 0.03, edge: 0.3 });
    const L = LY(0, -8.6, { fog: 0.12, cap: 40 });
    W.scatter(L, ['ou0', 'ou1', 'ou2', 'ou3'], -20, 40, [2, 5], [1.4, 3.6], (x) => 0.5 + 0.4 * sin(x * 0.2) - Math.max(0, 12 - x) * 0.05, { sink: 0.06, sway: 0.01 });
    void flank;
  }
  W.toFront();
  GR(0, { z: -3.4, fn: (x) => LINE.dn(x) - 0.08, top: v3('#9c8a78'), bot: v3('#4a3e3e'), gradH: 3, gtex: W.tex.dirt, gtexS: 0.45, gdark: 0.75, grain: 0.05, ns: 0.1, crestAO: 0.2, edge: 0.2, slopeK: 0 });
  { const L = LY(0, -3.0, { cap: 60 }), LA = LY(0, -3.05, { cap: 4, page: 2 });
    LA.put('adit', 27.6 - 0.086 * 9.6, LINE.dn(28) - 9.6 * 0.07 - 0.08, 9.6, { root: 0.04, contact: 0.6, gy: LINE.dn(28) + 0.02 });
    for (const [x, n, h, z] of [[2, 'ou5', 1.3, 0.3], [20.5, 'ou8', 1.5, -1.2], [17, 'ou9', 1.2, 0.5], [21.5, 'ou7', 1.4, 1.2], [-3, 'ou0', 4.4, 0.1], [12, 'ou2', 1.1, 1.5], [14, 'ou3', 0.9, 2.2], [4.5, 'ou4', 0.8, 2.4], [24, 'ou6', 0.6, 2.4], [-7, 'ou1', 2.6, 1]]) L.put(n, x, LINE.dn(x) - h * 0.06, h, { dz: z, contact: 1, gy: LINE.dn(x) + 0.01, flip: x % 3 < 1, root: 0.08 }); }
  // the snowy pass (set 2): the exit portal in its snowy cliff, snow underfoot, firs
  RG(2, { z: -9, fn: (x) => -18.4 + 0.3 * sin(x * 0.3), top: v3('#e8eef8'), bot: v3('#aab8d0'), gradH: 4, fog: 0.12, gtex: W.tex.snow, gtexS: 0.15, gdark: 0.85, grain: 0.04, ns: 0.03, edge: 0.3 });
  GR(2, { z: -3.4, fn: (x) => LINE.dn(x) - 0.08, top: v3('#eef3fa'), bot: v3('#b4c2da'), gradH: 3, gtex: W.tex.snow, gtexS: 0.4, gdark: 0.85, grain: 0.04, ns: 0.1, edge: 0.2, slopeK: 0 });
  { const L = LY(2, -3.0, { cap: 60 }), LA = LY(2, -3.05, { cap: 4, page: 2 });
    // flipped, so the painted rails come out of the mouth the way the cart goes on; the painting's cut cliff edge (now its left side)
    // runs on into a mirrored strip of the same cliff that fades into the snow haze, instead of ending on a straight line
    const eh = 9.4, ey = LINE.dn(433) - eh * 0.115 - 0.05, ex = 433.2 + 0.091 * eh, eL = ex - 0.5 * eh * W.F('exit').aspect;
    W.def('exitEdge', 250, 900, (c, w, h) => { const im = W.imgs.exit, sw = im.width * 0.3; c.drawImage(im, im.width - sw, 0, sw, im.height, 0, 0, w, h);
      c.globalCompositeOperation = 'destination-in'; const gr = c.createLinearGradient(0, 0, w, 0); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(0.55, 'rgba(0,0,0,0.75)'); gr.addColorStop(0.85, 'rgba(0,0,0,1)'); c.fillStyle = gr; c.fillRect(0, 0, w, h); c.globalCompositeOperation = 'source-over'; }, 1, 2);
    LA.put('exitEdge', eL + 0.02, ey, eh, { ax: 1, root: 0.04, bright: 0.97 });
    LA.put('exit', ex, ey, eh, { flip: true, root: 0.04, contact: 0.6, gy: LINE.dn(433) + 0.02 });
    for (const [x, n, h, z] of [[441, 'sn0', 4.6, -4], [447, 'sn1', 3.6, -5], [447.4, 'sn2', 2.4, -2.5], [460.8, 'sn0', 5.2, -5.5], [466, 'sn1', 3.8, -3], [470, 'sn2', 2.6, -1.8], [444, 'sn3', 1.1, 0.4], [455, 'sn5', 0.8, 1.4], [461, 'sn4', 0.9, 0.6], [474, 'sn9', 1.2, 1.3], [450, 'sn9', 1.0, 2.2], [463.3, 'sn7', 1.15, 0], [461.8, 'sn8', 1.5, -0.8]])   // nothing tall stands straight behind the cart where it rolls out under the caption (x 449-455) or where it comes to rest (x 457): there a fir grew out of the cart
      L.put(n, x, LINE.dn(x) - h * (n === 'sn7' ? 0.05 : 0.08), h, { dz: z, contact: n === 'sn5' ? 0 : 1, gy: LINE.dn(x) + 0.01, flip: x % 3 < 1, root: 0.1 }); }

  // ---------------- the mine (set 1): the back wall, the floor, the timbers, the rock overhead
  RG(1, { z: -3.2, fn: (x) => (wallOn(x) > 0.02 ? lerp(floorY(x) - 3, ceilY(x) + 2, wallOn(x)) : floorY(x) - 3), top: v3('#221e26'), bot: v3('#141218'), gradH: 4, fog: 0.05, grain: 0.12, ns: 0.08, edge: 0.6, alt: 0.4, altC: v3('#2e2830') });
  // where the crystal cavern closes into the timbered tunnel, the back wall rose across the crystals as a ragged dark smear: a rock pillar stands on the seam
  { const L = LY(1, -3.0, { cap: 4, page: 4 }), x = 233.2, f = floorY(x), h = ceil0(x) - f + 2.6; L.put('fr0', x, f - 0.5, h, { root: 0.06, contact: 0.7, gy: f + 0.02, bright: 0.8 }); }
  const floorR = W.groundRidge({ z: -3.4, fn: floorY, step: 0.1, top: v3('#5a5048'), bot: v3('#2c262a'), gradH: 3, gtex: W.tex.ground, ptex: W.tex.ground, gtexS: 0.5, gdark: 0.85, grain: 0.05, ns: 0.11, path: 0, crestAO: 0.25, edge: 0.25, slopeK: 0 });
  put(1, floorR.mesh);
  // the waterfall's plunge pool, made here so everything that stands in it or in front of it draws over it: the water, then the
  // high line's legs mirrored in it, then a low bank along the near shore, which hides the part of a reflection that would hang
  // down over the gravel in front of the pool
  put(1, mirror(W, FPOOL.x0, FPOOL.x1, FPOOL.y, FPOOL.z0, FPOOL.z1 + 0.6, { deep: [0.05, 0.07, 0.1], fade: 2.6, zfade: 1.4, near: FPOOL.z1, glc: [0.78, 0.9, 1], gl: 1.1 }).mesh);
  const FPR = LY(1, -1.62, { cap: 40, page: 4 });
  RG(1, { z: -0.3, step: 0.1, fn: (x) => floorY(x) - 0.02 - 2.5 * (1 - band(x, FPOOL.x0 + 0.5, FPOOL.x1 - 0.5, 1.5)), bottom: -40,
    top: v3('#5a5048'), bot: v3('#2c262a'), gradH: 2.5, gtex: W.tex.ground, gtexS: 0.5, gdark: 0.85, grain: 0.05, ns: 0.11, edge: 0.25, slopeK: 0 });
  // the floor nearest the lens as its own upright bank: the floor ridge's projection runs out there and smeared into vertical streaks
  RG(1, { z: 1.4, step: 0.1, fn: (x) => floorY(x) - 0.03 - 3 * grotto(x), bottom: -40,   // (over the grotto's water it drops away; the black water itself now runs on to the lens: it stopped at z 6 and the gravel floor showed under it as a straight-topped band across the frame's foot)
    top: v3('#4c4440'), bot: v3('#221e22'), gradH: 2.5, gtex: W.tex.ground, gtexS: 0.62, gdark: 0.8, grain: 0.05, ns: 0.15, edge: 0.3, slopeK: 0 });
  // candle stubs on old posts: small warm pools of light along the tunnels
  { const L = LY(1, -2.3, { cap: 30, page: 4 }), G = LY(1, -2.25, { cap: 30, dynamic: true }), cs = [];
    for (let x = 36; x < 430; x += 17 + R() * 10) { if (wallOn(x) < 0.97 || (x > 282 && x < 320) || GAPS.some(([a, b]) => x > a - 2 && x < b + 2)) continue; const f = floorY(x), h = Math.min(4.2, ceilY(x) - f + 0.3), w = h * W.F('tm5').aspect, cx = x + (0.38 - 0.5) * w, cy = f - 0.2 + h * (1 - 0.386);
      L.put('tm5', x, f - 0.2, h, { contact: 0.5, gy: f + 0.02 }); cs.push({ i: G.put('glowA', cx, cy + 0.05, 1.6, { ax: 0.5, ay: 0.5, mode: 1, alpha: 0.3, phase: x }), l: W.light(cx, cy, -2.1, [1, 0.66, 0.34], 0.9, 3.4, 0.25), ph: R() * 6 }); }
    W.ticks.push((S, dt, T) => { for (const c of cs) G.s.look(c.i, 0.26 + 0.06 * sin(T * 7 + c.ph) * sin(T * 2.3 + c.ph)); }); }
  { const L = LY(1, -0.3, { cap: 1100 });   // ballast, spilled ore and loose rock along the line, near and far of it
    for (let x = 24; x < 434; x += 0.5 + R() * 1.3) { if (grotto(x) > 0.05 || GAPS.some(([a, b]) => x > a - 0.6 && x < b + 0.6)) continue; const dz = R() < 0.4 ? (fpool(x) > 0.05 ? -0.35 - R() * 0.25 : -0.6 - R() * 1.2) : 0.5 + R() * 2.4, k = R(), n = k < 0.35 ? 'pp11' : k < 0.6 ? 'pp3' : k < 0.8 ? 'sg2' : 'pp10', h = (n === 'sg2' ? 0.24 : 0.3) * (0.6 + R() * 0.8) * (dz > 1.2 ? 1.3 : 1), f = floorY(x);
      L.put(n, x, f - h * 0.12, h, { dz, contact: 0.8, gy: f + 0.01, flip: R() < 0.5, bright: 0.85, root: 0.15 }); } }
  // painted rock along the foot of the back wall, posts and caps holding the roof up
  { const L = LY(1, -2.95, { cap: 120, page: 3 });
    for (const row of [0, 1]) for (let x = 20 + row * 5; x < 438; x += 8 + R() * 3) { const k = wallOn(x); if (k < 0.9) continue; const n = 'wl' + ((R() * 3) | 0), h = row ? 3.2 + R() * 0.3 : 3.5 + R() * 0.3, e = 4, sl = (LINE.dn(x + e) - LINE.dn(x - e)) / (2 * e), y = row ? ceilY(x) - (ceilY(x) - floorY(x)) * 0.74 : floorY(x) - 0.5; const q = { flip: R() < 0.5, root: row ? 0 : 0.1, bright: row ? 0.7 : 0.85, rot: Math.atan(sl) * 0.9, dz: row ? -0.05 : 0 }, hw = h * W.F(n).aspect * 0.42;
      if (wallOn(x - hw) > 0.5 && wallOn(x + hw) > 0.5) L.put(n, x, y, h, q); } }   // (a strip is ~27 m long: one whose end reached into the crystal cavern lay over the crystals as a dark smear)
  const T = LY(1, -2.4, { cap: 140, page: 4 });
  const posts = [];
  for (let x = 30; x < 432; x += 5.2 + R() * 2.6) {
    if (wallOn(x) < 0.95 || GAPS.some(([a, b]) => x > a - 1.5 && x < b + 1.5)) continue;
    const f = floorY(x), c = ceilY(x), h = c - f + 0.4, n = 'tm' + [0, 1, 0, 3, 2, 4, 5][(R() * 7) | 0];
    T.put(n, x, f - 0.2, h, { flip: R() < 0.5, root: 0.05, contact: 0.5, gy: f + 0.02, bright: 0.9 }); posts.push(x);
  }
  // props on the floor beside the line, in the tunnels
  { const L = LY(1, -1.6, { cap: 120 });
    for (let x = 34; x < 430; x += 6 + R() * 10) { if (wallOn(x) < 0.95 || GAPS.some(([a, b]) => x > a - 2 && x < b + 2) || (x > 282 && x < 302)) continue;
      const k = (R() * 12) | 0, h = [0.8, 0.9, 1.1, 1.0, 0.6, 0.8, 0.9, 1.4, 0.45, 0.6, 0.45, 0.6][k], dz = R() * 0.6; L.put('pp' + k, x, floorY(x) - h * 0.05, h, { dz, contact: 1, gy: floorY(x) + 0.02, flip: R() < 0.5, bright: 0.9 }); }
    for (let x = 40; x < 430; x += 14 + R() * 18) { if (wallOn(x) < 0.95) continue; const k = (R() * 4) | 0, h = [1.4, 1.0, 0.7, 1.1][k]; L.put('sg' + k, x, floorY(x) - 0.08, h, { dz: -0.4, contact: 0.8, gy: floorY(x) + 0.02, bright: 0.8, root: 0.12 }); } }
  // the roof: dark rock over everything, its painted underside hanging into view
  { const r = RG(1, { z: -1.1, step: 0.1, fn: (x) => ceilY(x) + 0.42 + 0.1 * sin(x * 2.3) + 0.2 * sin(x * 0.83), bottom: 60,   // a smooth line (the ragged edge is the painted strips below): a jagged one combed the rock paint into repeating vertical drapes
      top: v3('#2a2630'), bot: v3('#2a2630'), gradH: 4, fog: 0, gtex: W.tex.walltex, gtexS: 0.13, gdark: 0.6, grain: 0.08, ns: 0.08, edge: 0, alt: 0.6, altC: v3('#0c0a10') }); r.mat.side = THREE.DoubleSide; }
  { const L = LY(1, -1.0, { cap: 140, page: 3 });
    for (let x = 18; x < 440; x += 2.6 + R() * 4.2) { const n = 'ce' + ((R() * 3) | 0), h = 0.95 + R() * 0.95, e = 3, sl = (ceilY(x + e) - ceilY(x - e)) / (2 * e); L.put(n, x, ceilY(x) + 0.6 + R() * 0.3, h, { ay: 1, flip: R() < 0.5, bright: 0.62 + R() * 0.22, rot: Math.atan(sl) * 0.9 + (R() - 0.5) * 0.06, dz: -R() * 0.25 }); } }   // uneven lengths, depths and shade, so the fringe never reads as one comb
  { const L = LY(1, -1.05, { cap: 60 });
    for (let x = 24; x < 436; x += 2.5 + R() * 4) { if (wallOn(x) < 0.9) continue; const k = 4 + ((R() * 3) | 0), h = 0.5 + R() * 0.9; L.put('sg' + k, x, ceilY(x) + 0.1, h, { ay: 1, bright: 0.8, dz: -0.6 * R() }); } }
  { const L = LY(1, -1.08, { cap: 50, page: 1 });   // roof timbers: old beams wedged up against the rock, dripping
    for (let x = 30; x < 432; x += 9 + R() * 6) { if (wallOn(x) < 0.95) continue; const e = 2, sl = (ceilY(x + e) - ceilY(x - e)) / (2 * e), h = 0.55 + R() * 0.2; L.put(R() < 0.6 ? 'bm1' : 'bm0', x, ceilY(x) + 0.25, h, { ay: 1, rot: Math.atan(sl), flip: R() < 0.5, bright: 0.85 }); } }
  await W.breathe();

  // ---------------- the glowworm grotto: a ceiling of blue-green lights over still black water, a trestle across it
  // (from 124.5: where the floor is still up at the rails the water drew over it as a blue box)
  const pool = mirror(W, 124.5, 172, WATER, -40, 30, { deep: [0.02, 0.05, 0.07], fade: 3 }); put(1, pool.mesh);
  const GL = LY(1, -6, { cap: 90, dynamic: false });
  for (let i = 0; i < 46; i++) { const x = 120 + R() * 50, z = -1.5 - R() * 14, top = WATER0 + 13 + R() * 3 - z * 0.15, k = (R() * 8) | 0; GL.put('gl' + k, x, top, 2.6 + R() * 3.2, { dz: z + 6, ay: 1, mode: 1, alpha: 0.5 + R() * 0.5, phase: R() * 20, sway: 0.01 }); }
  for (let i = 0; i < 24; i++) { const x = 120 + R() * 50, z = -2 - R() * 14; GL.put('gl' + [9, 11, 13, 14][(R() * 4) | 0], x, WATER0 + 8 + R() * 4, 1 + R() * 1.6, { dz: z + 6, ax: 0.5, ay: 0.5, mode: 1, alpha: 0.6, phase: R() * 20 }); }
  const stars = W.particles({ n: 520, kind: 0, box: [58, 4.2, 22], y0: WATER0 + 8.2, z0: -24, vel: [0, 0], wob: [0.02, 0.02, 0.3], size: [0.05, 0.14], col: [0.45, 1, 0.9], col2: [0.3, 0.8, 1], alpha: 0.9, tw: 1.2, twAmt: 0.75, seed: 41, follow: false, x0: 146 });
  put(1, stars.mesh);
  // mushrooms glowing on the rocks at the water's edge
  { const L = LY(1, -4.5, { cap: 30 }); for (const [x, k, h] of [[121, 17, 0.5], [124, 19, 0.6], [163, 24, 0.5], [167, 22, 0.5]]) { const f = floorY(x); if (f > WATER - 0.05) L.put('gl' + k, x, f - h * 0.04, h, { bright: 1.2, root: 0.1 }); } }   // (on the dry shore only: with the lake raised, two of them stood out in open water)
  // the far shore, where the low line climbs out of the water: rock shelves and rubble stepping up the bank (it was a bare dark wedge of floor)
  { const SR = LY(1, -2.2, { cap: 30, page: 4 }), SP = LY(1, -2.15, { cap: 20 });
    for (const [x, n, h, dz, fl] of [[171.6, 'fr2', 0.9, -0.9, 0], [169.6, 'fr1', 1.25, -0.5, 1], [166.4, 'fr2', 1.15, -0.3, 0], [164.2, 'fr1', 1.0, 0.1, 0], [168.2, 'fr2', 0.8, 0.6, 1], [165.3, 'fr2', 0.7, 1.2, 1]]) {
      const f = floorY(x), y = Math.max(f, WATER), wet = f < WATER + 0.25;
      if (wet) onWater(SR, n, x, WATER, h, { dz, sink: 0.3, bright: 0.62, flip: !!fl });
      else SR.put(n, x, y - h * 0.3, h, { dz, root: 0.12, contact: 0.8, gy: y + 0.02, bright: 0.62, flip: !!fl });
    }
    for (const [x, k, h, dz] of [[169.4, 'pp10', 0.55, -0.35], [171.2, 'pp10', 0.5, -0.85], [166.9, 'pp3', 0.4, -0.25]]) { const f = Math.max(floorY(x), WATER); SP.put(k, x, f - h * 0.25, h, { dz, root: 0.15, contact: 0.8, gy: f + 0.02, bright: 0.7 }); }
    for (const [x, k, h, dz] of [[169.8, 'gl24', 0.45, -0.45], [166.2, 'gl17', 0.42, -0.2], [164.4, 'gl22', 0.35, 0.15]]) { const f = Math.max(floorY(x), WATER) + (x < 168 ? 0.32 : 0.4); SP.put(k, x, f, h, { dz, bright: 1.15, root: 0.1 }); } }
  W.mist(-3, -0.3, 1.2, { range: [118, 172], fn: () => WATER, alpha: 0.3, scale: 0.05, speed: 0.01, glow: 0.2, tint: [0.6, 1, 0.95] });
  await W.breathe();

  // ---------------- the underground waterfall, beside the high line of the second junction
  const FX = 342, FY = LINE.dn(FX) - 0.25, FH = 9.6;
  { const L = LY(1, -3.6, { cap: 20, page: 2 }); L.put('fa0', FX, FY, FH, { root: 0.02, bright: 0.85 });
    put(1, W.cascade('fa0', FX, FY, -3.6, FH, { yr: [0.15, 0.92], cx: [0.46, 0.36], hw: [0.08, 0.07], speed: 0.9, len: 0.06, bright: 0.9 }).mesh);
    const P = LY(1, -3.3, { cap: 20 }); for (const [x, k, h] of [[FX - 3.4, 2, 1.0], [FX + 3.2, 5, 1.1], [FX + 4.6, 1, 1.2], [FX - 4.6, 3, 1.0]]) { if (fpool(x) > 0.3) onWater(P, 'fa' + k, x, FPOOL.y, h, { sink: 0.12, bright: 0.85 }); else P.put('fa' + k, x, FY - 0.05, h, { contact: 0.8, gy: FY + 0.05, bright: 0.85 }); }
    // the churn where the fall lands: rings pushed out across the pool
    const CH = LY(1, -3.0, { cap: 6, dynamic: true }), ch = [0, 1, 2, 3].map((k) => ({ ph: k * 0.6, i: CH.put('ring', FX - 0.3, FPOOL.y + 0.01, 0.2, { ax: 0.5, ay: 0.5, mode: 1, alpha: 0 }) }));
    W.ticks.push((S, dt, T) => { if (ST.set !== 1 || Math.abs(S.camX - FX) > 26) return; for (const c of ch) { const u = ((T + c.ph) % 2.4) / 2.4, w = 1.6 + u * 4.5; CH.s.size(c.i, w, w * 0.14); CH.s.look(c.i, 0.42 * sm(0, 0.1, u) * (1 - u)); } }); }
  const spray = W.particles({ n: 90, kind: 0, box: [3.6, 6, 2], y0: FY, z0: -3.6, vel: [0.05, 1.1], wob: [0.3, 0.2, 0.8], size: [0.05, 0.14], col: [0.75, 0.85, 1], alpha: 0.45, tw: 2, twAmt: 0.5, seed: 9, follow: false, x0: FX - 0.3, rise: 1 });
  put(1, spray.mesh);
  { const BL = LY(1, -3.4, { cap: 6 }); for (const [dx, w, a, r] of [[-0.6, 1.6, 0.22, 0.12], [0.9, 2.4, 0.16, 0.18], [-2.2, 1.2, 0.12, 0.05]]) BL.put('beam', FX + dx, FY + 16, 17, { w, ay: 1, rot: r, mode: 4, alpha: a, phase: dx * 7 }); }
  W.light(FX - 0.3, FY + 4.5, -2.6, [0.62, 0.78, 1], 1.5, 8, 0.03);
  W.mist(-3.2, -0.5, 3.5, { range: [FX - 6, FX + 6], fn: () => FY, alpha: 0.35, scale: 0.06, speed: 0.03, glow: 0.2, tint: [0.8, 0.9, 1] });

  // ---------------- the high lines (behind the low line): trestle bents standing on the floor, a rock shelf, their rails
  const TR = LY(1, -0.6, { cap: 160, page: 4 });
  const RAILS = { 0: LY(0, -0.02, { cap: 120, page: 3 }), 1: LY(1, -0.02, { cap: 1250, page: 3 }), 2: LY(2, -0.02, { cap: 100, page: 3 }) };
  const TX = LY(1, -0.55, { cap: 60 }), TXG = LY(1, -0.5, { cap: 20, dynamic: true }), txg = [], wetLegs = [];
  const trestles = (x0, x1, line, z) => {
    let k = 0;
    for (let x = x0 + R(); x < x1; x += 2.1 + R() * 0.8, k++) {
      const y = (line === 'up' ? LINE.up(x) : LINE.dn(x)) - (z < -0.5 ? 0.12 : 0), f = floorY(x), lake = grotto(x) > 0.3, wet = lake || (line === 'up' && fpool(x) > 0.5), WY = lake ? WATER : FPOOL.y;
      const rock = lake && R() < 0.4, foot = wet ? (rock ? WATER + 0.35 + R() * 0.35 : WY) : f, h = y - foot + (wet ? 0.06 : 0.5);
      if (h < 0.9) continue;
      const n = ['tr0', 'tr1', 'tr2'][h < 2.2 ? (R() < 0.7 ? 0 : 1) : h < 3.6 ? (R() < 0.5 ? 1 : 0) : (R() < 0.6 ? 2 : 1)], fl = R() < 0.5, br = 0.72 + R() * 0.2;
      if (wet && !rock) { if (lake) onWater(TR, n, x, WY, h, { dz: z, sink: 0.035, bright: br, flip: fl, root: 0, wl: true });
        else { FPR.put(n, x, WY - 0.02, -h * 0.82, { dz: TR.z + z - FPR.z, mode: 2, alpha: 0.45, bright: 0.75, flip: fl }); TR.put(n, x, WY - h * 0.035, h, { dz: z, bright: br, flip: fl, root: 0 }); }   // (the pool's reflections live in their own layer, under the near bank)
        wetLegs.push({ x, y: WY, z: TR.z + z, w: h * W.F(n).aspect, nm: lake ? 'ringC' : 'ring' }); }   // standing IN the water: no root fade (it left a dark gap over each leg's reflection), a little sunk, a wet line round the feet
      else TR.put(n, x, y - h + 0.06, h, { dz: z, root: 0.05, contact: wet ? 0 : 0.7, gy: f + 0.02, bright: br, flip: fl });
      if (rock) onWater(TR, R() < 0.5 ? 'fr2' : 'fr1', x + (R() - 0.5) * 0.4, WATER, 0.7 + R() * 0.4, { dz: z + 0.05, sink: 0.25, bright: 0.6, flip: R() < 0.5 });
      if (k % 5 === 2) {   // a lantern hung from the stringer
        TX.put('cb2', x + 0.5, y - 0.12, 0.42, { ay: 1, dz: z + 0.02 }); txg.push(TXG.put('glowA', x + 0.5, y - 0.37, 1.8, { ax: 0.5, ay: 0.5, dz: z + 0.03, mode: 1, alpha: 0.28, phase: x }));
      } else if (k % 7 === 4) TX.put('pp5', x - 0.45, y - 0.1, 0.9, { ay: 1, dz: z + 0.02, bright: 0.85 });   // a coil of rope left on a nail
      else if (k % 9 === 6) TR.put('tm4', x + 0.2, y - h * 0.9, h * 0.8, { dz: z + 0.01, bright: 0.7, rot: 0.08, flip: fl });   // a later prop, braced in at a slant
    }
  };
  W.ticks.push((S, dt, T) => { for (const i of txg) TXG.s.look(i, 0.24 + 0.05 * sin(T * 6 + i)); });
  trestles(110, 172, 'dn', 0);
  trestles(J1.xs, J1.x1, 'up', -1.0);
  trestles(J2.xs, J2.x1, 'up', -1.0);
  // the lake moving round the legs: slow rings of glowworm light spreading from each wet leg (drawn over the feet, as water is)
  { W.def('ringC', 256, 64, (c, w, h) => PT.ring(c, w, h, '#a8f4e8'));
    const RL = LY(1, -0.45, { cap: 64, dynamic: true }), rr = [];
    for (const l of wetLegs) { RL.put(l.nm, l.x, l.y + 0.01, l.w * 0.2, { w: l.w * 1.1, ax: 0.5, ay: 0.5, dz: l.z + 0.1 - RL.z, mode: 1, alpha: l.nm === 'ring' ? 0.42 : 0.32 });   // the bright wet line where the water laps round the posts
      for (let k = 0; k < 2; k++) rr.push({ ...l, ph: R() * 4 + k * 2, i: RL.put(l.nm, l.x, l.y + 0.01, 0.2, { ax: 0.5, ay: 0.5, dz: l.z + 0.12 - RL.z, mode: 1, alpha: 0 }) }); }
    W.ticks.push((S, dt, T) => { if (ST.set !== 1) return; for (const r of rr) { if (Math.abs(r.x - S.camX) > 24) continue; const u = ((T + r.ph) % 4) / 4, w = r.w * (0.9 + u * 1.5); RL.s.size(r.i, w, w * 0.17); RL.s.look(r.i, (r.nm === 'ring' ? 0.75 : 0.55) * sm(0, 0.12, u) * (1 - u) * (1 - u)); } }); }
  // the shore's broken foot, below the low line and in front of its trestles (made after them, so it draws over their legs)
  { const NS = LY(1, 0.9, { cap: 16, page: 4 }); for (const [x, n, h, dz, fl] of [[169.0, 'fr3', 2.3, 0.3, 0], [171.4, 'fr1', 1.7, 1.0, 1], [167.4, 'fr2', 1.3, -0.2, 1], [173.4, 'fr2', 1.5, 0.5, 0]]) onWater(NS, n, x, WATER, h, { dz, sink: 0.35, bright: 0.5, flip: !!fl }); }
  // the rails: each painted length is laid as three short chords whose ends sit ON the line, so the track bends with the
  // ground and the pieces meet end to end (rigid 2 m lengths at the local slope met in visible kinks and overlaps)
  const strip = (L, line, x0, x1, dz) => {
    // (artgen/mine_rail_tile_fix.py cut each painting where it tiles into the others; RAIL_L is each one's true laid length)
    const yf = line === 'up' ? LINE.up : LINE.dn, dy = 0.2 * 0.33 + (dz < -1 ? 0.12 : 0), NS = 3, RAIL_L = [1.53, 1.46, 1.44], sub = {};
    const fr = (n, k) => sub[n + k] || (sub[n + k] = (() => { const f = L.fr(n), e = 0.0005, du = f.u1 - f.u0, a = k / NS, b = (k + 1) / NS;
      return { ...f, u0: f.u0 + du * Math.max(e, a), u1: f.u0 + du * Math.min(1 - e, b), aspect: f.aspect * (Math.min(1 - e, b) - Math.max(e, a)) }; })());
    for (let x = x0, PL = 0; x < x1; x += PL) {
      const v = Math.abs(Math.round(x * 7)) % 3, n = 'rail' + v; PL = RAIL_L[v];
      for (let k = 0; k < NS; k++) {
        const xa = x + k * PL / NS, xb = xa + PL / NS;
        if (line === 'dn' && GAPS.some(([a, b]) => xb > a - 0.15 && xa < b + 0.15)) continue;
        const ya = yf(xa) - dy, yb = yf(xb) - dy, len = Math.hypot(xb - xa, yb - ya);
        L.s.add(fr(n, k), (xa + xb) / 2, (ya + yb) / 2, L.z + dz, 0.24, { w: len + 0.012, ay: 0.33, rot: Math.atan2(yb - ya, xb - xa), fog: L.fog, bright: L.bright, root: 0 });
      }
    }
  };
  strip(RAILS[1], 'up', J1.xs - 0.5, J1.x1 + 0.5, -1.55); strip(RAILS[1], 'up', J2.xs - 0.5, J2.x1 + 0.5, -1.55);
  strip(RAILS[0], 'dn', -14, 28.5, 0); strip(RAILS[1], 'dn', 22, 437, 0); strip(RAILS[2], 'dn', 431, 466, 0);
  // the broken rails at each gap
  { const L = LY(1, 0, { cap: 10 }); for (const [a, b] of GAPS) { L.put('tb0', a - 0.35, LINE.dn(a) - 0.18, 0.5, { root: 0 }); L.put('tb1', b + 0.35, LINE.dn(b) - 0.18, 0.5, { root: 0 }); } }
  // the switch stands, where a line splits
  const swL = LY(1, -0.5, { cap: 4, dynamic: true });
  const sw1 = { L: swL, i: swL.put('tb2', J1.xs - 1.2, LINE.dn(J1.xs - 1.2) - 0.05, 0.95, { contact: 0.8, gy: LINE.dn(J1.xs - 1.2) + 0.02 }) };
  const sw2 = { L: swL, i: swL.put('tb3', J2.xs - 1.2, LINE.dn(J2.xs - 1.2) - 0.05, 0.95, { contact: 0.8, gy: LINE.dn(J2.xs - 1.2) + 0.02, flip: true }) };
  // a lamp at the head of each branch: the line the switch is set for burns bright, and a warm glow runs along its rails
  { const LP = LY(1, -0.45, { cap: 32, dynamic: true }), LG = LY(1, 0.02, { cap: 80, dynamic: true }), JL = [];
    for (const j of [J1, J2]) for (const line of ['up', 'dn']) {
      const x = j.xs + (line === 'up' ? 3.2 : 2.4), yf = line === 'up' ? LINE.up : LINE.dn, y = yf(x) - (line === 'up' ? 0.12 : 0), dz = line === 'up' ? -1.1 : 0.05;
      LP.put('cb3', x, y - 0.05, 1.5, { dz, flip: true, contact: line === 'dn' ? 0.6 : 0, gy: y + 0.02 });
      const hx = x + 0.16, hy = y - 0.05 + 1.5 * 0.9, li = LP.put('cb2', hx, hy, 0.46, { ay: 0.98, dz: dz + 0.01 });
      const gi = LP.put('glowA', hx, hy - 0.26, 2.6, { ax: 0.5, ay: 0.5, dz: dz + 0.02, mode: 1, alpha: 0 });
      const trail = []; for (let k = 0; k < 16; k++) { const tx = j.xs - 1 + k * 1.2; trail.push(LG.put('glowA', tx, yf(tx) + 0.1 - (line === 'up' ? 0.12 : 0), 0.7, { w: 2.6, ax: 0.5, ay: 0.5, dz: dz - 0.04, mode: 1, alpha: 0 })); }
      JL.push({ j, line, li, gi, trail, k: 0, l: W.light(hx, hy - 0.26, dz - 0.2, [1, 0.7, 0.38], 0, 5, 0.12) });
    }
    W.ticks.push((S, dt, T) => {
      if (!S.cp) return;
      for (const o of JL) {
        const on = (S.cp.sw[o.j.xs] || o.j.def) === o.line, near = Math.abs(S.px - o.j.xs) < 26;
        o.k = lerp(o.k, on ? 1 : 0, 1 - Math.exp(-dt * 5));
        const fl = 0.9 + 0.1 * sin(T * 9 + o.j.xs) * sin(T * 3.3);
        LP.s.look(o.li, 1, 0.07 + 1.0 * o.k); LP.s.look(o.gi, 0.55 * o.k * fl);   // the other branch's lamp goes properly dark, so the set line reads at a glance o.l.i = near ? 2 * o.k * fl : 0;
        o.trail.forEach((ti, k) => LG.s.look(ti, near ? 0.3 * o.k * (0.6 + 0.4 * sin(T * 2.2 - k * 0.6)) : 0));
      }
    }); }
  await W.breathe();

  // ---------------- the crystal cavern: crystals along the low line that ring as the cart goes by
  const CRY = [];
  { const L = LY(1, -2.0, { cap: 60 }), G = LY(1, -1.9, { cap: 30, dynamic: true });
    for (const [x, k, h, dz] of [[174, 0, 1.6, -0.6], [179, 2, 2.2, 0.2], [184, 5, 0.9, 0.9], [189, 4, 2.0, -0.2], [194, 6, 2.4, 0.5], [199, 1, 1.0, 1.0], [204, 0, 2.1, -0.5], [209, 7, 1.3, 0.6], [214, 2, 2.6, -0.3], [219, 4, 1.9, 0.4], [224, 5, 1.0, 1.1], [229, 6, 1.8, -0.2]]) {
      const f = LINE.dn(x) - 0.1; L.put('cr' + k, x, f - h * 0.06, h, { dz, contact: 0.8, gy: f + 0.02, bright: 1.1, root: 0.06 });
      CRY.push({ x, y: f + h * 0.45, z: L.z + dz, h, k: 0, i: G.put('glowL', x, f + h * 0.45, h * 2.2, { dz: dz - 0.1, ax: 0.5, ay: 0.5, mode: 1, alpha: 0.08 }), n: [76, 79, 81, 83, 86, 88, 91][CRY.length % 7], G });
    }
    for (const [x, h] of [[186, 1.6], [201, 2.2], [217, 1.8]]) L.put('cr3', x, ceilY(x) - 0.4, h, { ay: 1, dz: -1.2, bright: 1.05 }); }
  const cryLight = W.light(200, -9, -1, [0.75, 0.62, 1], 0, 3.6, 0.05);
  W.light(172, -8.8, -1.6, [0.5, 0.82, 0.95], 1.6, 8, 0.04);   // glowworm light spilling onto the shore where the low line leaves the water

  // ---------------- Grandpa's lamp station
  const SX = 295.5, SY = floorY(SX);
  const sta = { lit: 0, t: 0 };
  { const L = LY(1, -1.9, { cap: 16 });
    L.put('st4', SX - 1.9, SY + 1.35, 1.05, { dz: -0.8, bright: 0.85 });
    // the step stool is painted from above at three-quarters: set down until its back legs stand where the floor meets the wall
    // (its near legs then reach into the floor in front, behind the rails); the oil can stands on the floor beside it, not in mid-air
    L.put('st1', SX - 1.7, SY - 0.24, 1.0, { contact: 0.9, gy: SY + 0.0 });
    L.put('st3', SX - 1.6, SY + 0.41, 0.55, { dz: 0.05 });
    L.put('st6', SX - 0.72, SY - 0.06, 0.34, { dz: 0.1, contact: 1.1, gy: SY + 0.0 });
    L.put('st2', SX, SY - 0.1, 3.1, { contact: 0.6, gy: SY + 0.02 });
    L.put('st5', SX + 0.7, SY + 2.0, 0.5, { dz: -0.05 }); }
  const lampX = SX + (0.22 - 0.5) * 3.1 * W.F('st2').aspect, lampY = SY - 0.1 + 3.1 * 0.4;
  const SG = LY(1, -1.8, { cap: 8, dynamic: true });
  const lampG = SG.put('glowA', lampX, lampY, 2.4, { ax: 0.5, ay: 0.5, mode: 1, alpha: 0 }), lampC = SG.put('glow', lampX, lampY, 0.6, { ax: 0.5, ay: 0.5, mode: 1, alpha: 0 });
  const lampL = W.light(lampX, lampY, -1.2, [1, 0.72, 0.4], 0, 5, 0.12);
  // the lamps along the way on, lit in a chain from the station
  const chain = [];
  { const P4 = LY(1, -2.25, { cap: 8, page: 4 }), L = LY(1, -2.2, { cap: 30, dynamic: true }); for (const x of [300.5, 307, 315]) { const f = floorY(x), c = ceilY(x); P4.put('tm2', x, f - 0.2, Math.min(4.6, c - f + 0.4), { contact: 0.5, gy: f + 0.02 }); const li = L.put('cb2', x + 0.24, f + 2.35, 0.55, { ay: 1, dz: 0.05, bright: 0.4 }); chain.push({ x: x + 0.24, y: f + 2.05, L, li, g: SG.put('glowA', x + 0.24, f + 2.05, 2.2, { ax: 0.5, ay: 0.5, mode: 1, alpha: 0 }), l: null }); } }
  W.interact({ x: SX - 3.2, r: 3, hint: 'light the station lamp', y: SY + 3.2, z: -1, onAct: (S) => { sta.lit = 1; sta.t = 0; S.reachT = 1.4; notice(S, lampX, 3, 2); audio.chime(); } });
  W.ticks.push((S, dt, T) => {
    if (!sta.lit && S.px > SX + 6) { sta.lit = 1; sta.t = 0; }   // passed it by: Grandpa's lamps come on anyway, a little later
    if (!sta.lit) return;
    sta.t += dt; const k = sm(0, 0.8, sta.t), fl = 0.92 + 0.08 * sin(T * 9) * sin(T * 3.7);
    SG.s.look(lampG, 0.34 * k * fl); SG.s.look(lampC, 0.8 * k * fl); lampL.i = 1.4 * k;
    chain.forEach((c, i) => { const kk = sm(1 + i * 0.8, 1.6 + i * 0.8, sta.t); if (kk > 0 && !c.l) { c.l = W.light(c.x, c.y, -2, [1, 0.7, 0.38], 0, 4.5, 0.12); sfx.bell(64 + i * 3, 0.03, 0.2, 0.5); } if (c.l) { c.l.i = 1.2 * kk; SG.s.look(c.g, 0.3 * kk * fl); c.L.s.look(c.li, 1, 0.4 + 0.6 * kk); } });
  });

  // ---------------- the low beams
  { const L = LY(1, 0.3, { cap: 20, page: 1 }), CH = LY(1, 0.29, { cap: 10, page: 2 });
    for (const b of BEAMS) {
      const r = LINE.dn(b.x), c = ceil0(b.x);
      if (b.k === 'beam') { const h = 1.25, w = h * W.F('bm0').aspect, x0 = b.x + w * 0.5 - 0.4; L.put('bm0', x0, r + 1.43 - 0.08 * h, h, { bright: 0.9 }); const cx = x0 - w * 0.5 + 0.263 * w, top = r + 1.43 + 0.88 * h; CH.put('fgs2', cx, top - 0.05, Math.max(0.2, c - top + 0.3), { w: 0.07, bright: 0.7 }); CH.put('fgs2', x0 + w * 0.42, r + 1.43 + 0.45 * h, Math.max(0.2, c - r - 1.43 - 0.45 * h + 0.3), { w: 0.07, bright: 0.7 }); }
      else { const h = c - r - 1.36, w = Math.min(5.5, h * W.F('bm2').aspect * 0.75); L.put('bm2', b.x + w * 0.5 - 0.5, r + 1.42 - 0.08 * h, h, { w, bright: 0.58 }); }   // (the cart's lantern lights it from close by: at 0.85 it glowed pinker than the roof it hangs from)
    } }

  // ---------------- the cart: the lantern's hook, the tub (its near side over the riders), the chassis, the wheels
  const lantern = { on: false, k: 0 };
  W.actors({});
  W.camper.sit = 1;   // already sitting in the cart when the chapter opens
  for (const i of [0, 1]) W.shadows.s.look(i, 0);
  const CF = W.layer(0.05, { cap: 12, dynamic: true });
  const cI = { post: CF.put('cb3', 0, -50, 1.35, { ay: 0, flip: true }), chassis: CF.put('chassis', 0, -50, 0.31, { w: 2.1, ay: 0 }), w0: CF.put('cb0', 0, -50, 0.31, { w: 0.31, ax: 0.5, ay: 0.5 }), w1: CF.put('cb0', 0, -50, 0.31, { w: 0.31, ax: 0.5, ay: 0.5 }),
    tub: CF.put('tub', 0, -50, 0.86, { ay: 0 }), lamp: CF.put('cb2', 0, -50, 0.42, { ay: 0.98 }), glow: CF.put('glowA', 0, -50, 3.4, { ax: 0.5, ay: 0.5, mode: 1, alpha: 0 }), core: CF.put('glow', 0, -50, 0.55, { ax: 0.5, ay: 0.5, mode: 1, alpha: 0 }) };
  const lamp = W.light(0, 0, 0.4, [1, 0.72, 0.42], 0, 8, 0.1);
  const SPK = new SparkPool(W, 0.1, 90);
  const spark = (S, k) => { const cp = S.cp; if (!cp || cp.cx === undefined) return; const wx = cp.cx + (Math.random() < 0.5 ? -0.32 : 0.32); SPK.emit(wx, cp.cy + 0.03, -Math.max(1, S.vel) * (0.4 + Math.random() * 0.5) * k, 0.6 + Math.random() * 2.2 * k); };
  W.ticks.push((S, dt, T) => {
    const cp = S.cp; if (!cp || cp.cx === undefined) return;
    const p = cp.pitch, c = cos(p), s = sin(p), X = cp.cx, Y = cp.cy, at = (lx, ly) => [X + lx * c - ly * s, Y + lx * s + ly * c];
    const sh = S.cp.shake * 0.04 * sin(T * 63);
    const pp = (i, lx, ly, rot) => { const q = at(lx, ly + sh); CF.s.move(i, q[0], q[1]); CF.s.rot(i, rot !== undefined ? rot : p); };
    pp(cI.post, 1.0, 0.4); pp(cI.chassis, 0, -0.03); pp(cI.w0, -0.33, 0.15, cp.wheelA); pp(cI.w1, 0.32, 0.15, cp.wheelA + 1); pp(cI.tub, 0, 0.24);
    const hk = at(1.0 + 0.15, 0.4 + 1.18);
    lantern.k = lerp(lantern.k, lantern.on ? 1 : 0, 1 - Math.exp(-dt * 6));
    const sw = cp.swing + 0.04 * sin(T * 1.7), lx = hk[0] + sin(sw) * 0.24, ly = hk[1] - cos(sw) * 0.24;
    CF.s.move(cI.lamp, hk[0], hk[1]); CF.s.rot(cI.lamp, sw); CF.s.look(cI.lamp, lantern.k);
    const fl = 0.9 + 0.1 * sin(T * 11) * sin(T * 4.3);
    CF.s.move(cI.glow, lx, ly); CF.s.look(cI.glow, 0.2 * lantern.k * fl); CF.s.move(cI.core, lx, ly); CF.s.look(cI.core, 0.55 * lantern.k * fl);
    lamp.x = lx; lamp.y = ly; lamp.z = 0.5; lamp.i = 3.0 * lantern.k * (ST.set === 1 ? 1 : 0.35);
  });
  // Grandpa's lantern goes on the cart's hook before they go in
  W.interact({ x: 11.5, r: 3.2, hint: 'hang Grandpa’s lantern on the cart', y: 2.6, onAct: (S) => { lantern.on = true; S.reachT = 1.4; audio.chime(); notice(S, S.px + 1.4, 2, 1.5); } });
  W.ticks.push((S) => { if (!lantern.on && S.px > 20.5) { lantern.on = true; audio.chime(); } });

  // ---------------- the bats, roosting in the tunnel after the crystals
  const BAT = LY(1, 0.7, { cap: 24, dynamic: true });
  const bats = [];
  for (let i = 0; i < 16; i++) { const x = 247 + R() * 10, y = ceilY(x) - 0.1 - R() * 0.25, z = -1.6 + R() * 1.4; bats.push({ x, y, z, i: BAT.put('bt' + (6 + (i % 2)), x, y, 0.42, { ay: 1, dz: z - 0.7, bright: 1.2 }), vx: 0, vy: 0, vz: 0, ph: R() * 6, t: -R() * 0.6 }); }
  const bt = { st: 0 };
  W.ticks.push((S, dt, T) => {
    if (bt.st === 0) { if (S.px + 8 > 251) { bt.st = 1; S.dogBark = true; S.dogAlert = 4; notice(S, 251, 3, 4); sfx.flutter(26); for (const b of bats) { b.vx = -2 - R() * 4.5; b.vy = -0.2 + R() * 1.2; b.vz = 0.8 + R() * 3.2; } setTimeout(() => { S.dogBark = true; }, 700); if (S.cp) S.cp.duckT = 0.7; } return; }
    if (bt.st !== 1) return;
    let alive = 0;
    for (const b of bats) {
      b.t += dt; if (b.t < 0) continue; if (b.t > 6) { BAT.s.look(b.i, 0); continue; } alive++;
      b.x += (b.vx + S.vel * 0.2) * dt; b.y += (b.vy + sin(b.t * 7 + b.ph) * 0.6) * dt; b.z += b.vz * dt;
      const fr = ['bt0', 'bt1', 'bt2', 'bt1'][((T * 14 + b.ph * 3) | 0) % 4], f = W.F(fr), hh = 0.5;
      BAT.s.frame(b.i, f, b.vx > 0); BAT.s.size(b.i, hh * f.aspect, hh); BAT.s.move(b.i, b.x, b.y, b.z); BAT.s.look(b.i, clamp((6 - b.t) / 1.2, 0, 1));
      const sz = BAT.s.aSize; sz[b.i * 4 + 3] = 0.5; BAT.s.at[1].needsUpdate = true;   // centre-anchored once they fly
    }
    if (!alive) bt.st = 2;
  });

  // ---------------- a pebble in the grotto's black water
  // its rings and splash on the water just off the trestle's near side (the camera tips down to see them)
  const RNG = LY(1, 0.5, { cap: 14, dynamic: true }), RZ = 0.5;
  const rings = [0, 1, 2].map(() => ({ t: 9, i: RNG.put('ring', 0, -99, 0.3, { ax: 0.5, ay: 0.5, mode: 1, alpha: 0 }) }));
  const drops = [0, 1, 2, 3, 4, 5, 6].map((k) => ({ i: RNG.put('dropW', 0, -99, 0.12, { ax: 0.5, ay: 0.5, mode: 1, alpha: 0 }), vx: (k - 3) * 0.32, vy: 2.2 + (k % 3) * 0.7 })), splash = { t: 9, x: 0 };
  W.interact({ x: 141, r: 5, hint: 'drop a pebble in the water', y: LINE.dn(141) + 2.2, z: -1, onAct: (S) => { S.reachT = 1.2; const x0 = S.px + 0.9; rings.forEach((r, k) => { r.t = -0.55 - k * 0.45; r.x = x0; }); splash.t = -0.55; splash.x = x0; peb.t = 0; setTimeout(() => { sfx.bell(83, 0.05, 0.1, 1.2); }, 550); notice(S, x0, 3, 2); } });
  W.ticks.push((S, dt) => { if (peb.t < 9) { peb.t += dt; peb.k = sm(0, 0.7, peb.t) * (1 - sm(3.6, 5, peb.t)); }
    for (const r of rings) { if (r.t > 6) continue; r.t += dt; if (r.t < 0) { RNG.s.look(r.i, 0); continue; } const w = 0.3 + r.t * 1.4; RNG.s.move(r.i, r.x, WATER + 0.02, RZ); RNG.s.size(r.i, w, w * 0.2); RNG.s.look(r.i, 0.9 * Math.max(0, 1 - r.t / 4), 2.2); }
    if (splash.t < 2) { splash.t += dt; const t = splash.t; for (const d of drops) { if (t < 0 || t > 1.2) { RNG.s.look(d.i, 0); continue; } const y = WATER + 0.05 + d.vy * t - 4.9 * t * t; RNG.s.move(d.i, splash.x + d.vx * t, Math.max(WATER, y), RZ + 0.05); RNG.s.look(d.i, y > WATER ? 0.9 * (1 - t / 1.2) : 0, 1.8); } }
    stars.u.uAlpha.value = 0.9 * (1 + 0.25 * Math.max(0, ...rings.map((r) => (r.t > 0 && r.t < 3 ? Math.sin(r.t / 3 * Math.PI) : 0)))); });

  // ---------------- near the lens: dark posts and rock flashing past, for speed (the mine only)
  const FGN = []; { const L = LY(1, 3.2, { cap: 80, page: 2, dynamic: true }); W.ticks.push((S) => { const cx = W.gfx.project(S.px + 0.4, S.py + 0.6, 0)[0], hw = Math.abs(W.gfx.project(S.px + 1.7, S.py + 0.6, 0)[0] - cx); for (const f of FGN) { if (Math.abs(f.x - S.camX) > 16) continue; const d = Math.abs(W.gfx.project(f.x, f.y, 3.2)[0] - cx); L.s.look(f.i, sm(Math.max(0.05, hw * 0.5), Math.max(0.05, hw * 0.5) + 0.1, d)); } });   // (gone, not a quarter: the faded post hung there as a see-through dark box with ruled edges)   // (hw: the riders' half-width on screen, so an upright phone fades the post over the whole cart too)
    // (tunnels only: in the open caverns a black post at the lens read as a strange obelisk)
    for (let x = 30; x < 432; x += 8 + R() * 13) { if (grotto(x) > 0.2 || wallOn(x) < 0.6 || (x > 287 && x < 299)) continue; const k = [0, 1, 4, 5, 0][(R() * 5) | 0], h = 5 + R() * 2.5, br = 0.46 + R() * 0.1;
      if ((x > 64 && x < 86) || (x > 86 && x < 104)) continue;   // not across the first duck and hop, while their advice is on screen
      FGN.push({ x, y: LINE.dn(x) + 0.5, i: L.put('fgs' + k, x, LINE.dn(x) - 3.4, h, { flip: R() < 0.5, mode: 3, bright: br }) }); } }   // (bright enough that the timber's paint reads: at 0.16 they were flat black boxes)
  { const L = LY(1, 2.2, { cap: 20 }); for (const [x, k, h] of [[196, 1, 1.6], [212, 4, 1.4], [226, 0, 1.2]]) L.put('cr' + k, x, LINE.dn(x) - 1.6, h, { bright: 0.75 }); }
  { const L = LY(0, 3.4, { cap: 20 }); for (const [x, k, h] of [[-2, 3, 1.6], [9, 2, 1.3], [19, 3, 1.5]]) L.put('ou' + k, x, LINE.dn(x) - 2.4, h, { bright: 0.55, sway: 0.03 }); }
  // out in the snow the line is laid IN the snow: drifts banked against both sides of the ballast, snow lying over the sleepers'
  // ends, and a near bank of shaded, textured snow below it (it lay on a flat white plane like a sticker, the lower fifth empty)
  { const LB = LY(2, -0.12, { cap: 40 }), LF = LY(2, 0.16, { cap: 60 });
    for (let x = 433.5; x < 468; x += 0.9 + R() * 1.4) { const n = R() < 0.55 ? 'sn5' : 'sn6', h = 0.2 + R() * 0.14, y = LINE.dn(x);
      LF.put(n, x, y - 0.2 - h * 0.25, h, { dz: R() * 0.2, flip: R() < 0.5, root: 0.2, bright: 0.96 });
      if (R() < 0.5) LB.put(R() < 0.5 ? 'sn5' : 'sn6', x + 0.5, y - 0.12, 0.18 + R() * 0.1, { dz: -R() * 0.15, flip: R() < 0.5, root: 0.2, bright: 0.9 }); }
    // the line runs along a low snow berm: its front slope in blue shade, then the near snowfield rising in front of the ditch
    RG(2, { z: 0.45, step: 0.1, fn: (x) => LINE.dn(x) - 0.17 + 0.03 * sin(x * 1.7), bottom: -40, top: v3('#eef3fa'), bot: v3('#7a8db6'), gradH: 0.5, grain: 0.06, ns: 0.35, edge: 0.2, slopeK: 0 });
    const nf = (x) => LINE.dn(x) - 0.55 + 0.1 * sin(x * 0.7) + 0.05 * sin(x * 2.1 + 1);
    RG(2, { z: 1.6, step: 0.1, fn: nf, bottom: -40, top: v3('#f6f9fd'), bot: v3('#b9c6dc'), gradH: 2.2, gtex: W.tex.snow, gtexS: 0.45, gdark: 0.72, grain: 0.04, ns: 0.12, edge: 0.35, slopeK: 0 });
    const LN = LY(2, 1.75, { cap: 20 });
    for (const [x, n, h, dz] of [[438.5, 'sn3', 0.75, 0], [445.5, 'sn6', 0.5, 0.4], [451.2, 'sn4', 0.65, 0.2], [456.5, 'sn5', 0.45, 0.5], [459.8, 'sn3', 0.6, 0.1], [467.5, 'sn6', 0.6, 0.3]])
      LN.put(n, x, nf(x) - h * 0.12, h, { dz, flip: x % 2 < 1, root: 0.15, contact: 0.7, gy: nf(x) + 0.02 }); }
  { const L = LY(2, 3.4, { cap: 20 }); for (const [x, k, h] of [[443, 9, 1.5], [452, 4, 1.4], [464, 9, 1.7]]) L.put('sn' + k, x, LINE.dn(x) - 2.6, h, { bright: 0.7 }); }

  // ---------------- air: dust in the lantern light, drips, snow outside
  put(1, W.particles({ n: 70, kind: 0, box: [26, 5, 6], y0: -1, z0: -3, vel: [0.04, 0.02], wob: [0.3, 0.2, 0.4], size: [0.02, 0.05], col: [1, 0.85, 0.6], alpha: 0.35, tw: 2, twAmt: 0.6, seed: 5 }).mesh);
  put(2, W.particles({ n: 140, kind: 1, box: [40, 12, 14], y0: -20, z0: -8, vel: [0.35, -0.6], wob: [0.4, 0.2, 0.7], size: [0.03, 0.08], col: [1, 1, 1], alpha: 0.7, seed: 12 }).mesh);
  put(0, W.particles({ n: 50, kind: 0, box: [36, 8, 10], y0: 0, z0: -4, vel: [0.08, 0.02], wob: [0.4, 0.3, 0.4], size: [0.03, 0.07], col: [1, 0.9, 0.7], alpha: 0.4, tw: 1.5, twAmt: 0.5, seed: 3 }).mesh);
  W.ticks.push((S, dt, T) => { if (ST.set === 1 && Math.random() < dt * 0.35) sfx.drip(); });
  W.ticks.push((S, dt) => {   // the crystals ring as the cart goes by on the low line; the light inside them answers
    const near = S.cp && S.cp.sw[J1.xs] === 'dn';
    for (const c of CRY) {
      const x = S.px + mid(W);
      if (!c.rung && x > c.x - 0.4 && x < c.x + 3) { c.rung = true; c.k = 1; if (near) { sfx.bell(c.n, 0.07 + Math.min(0.05, S.vel * 0.01), (c.x - x) * 0.2, 2.4); cryLight.x = c.x; cryLight.y = c.y; cryLight.z = c.z; } else sfx.bell(c.n - 12, 0.025, 0, 1.6); }
      c.k = Math.max(0, c.k - dt * 0.5); c.G.s.look(c.i, (0.06 + 0.17 * c.k * (near ? 1 : 0.4)) * (0.85 + 0.15 * sin(S.t * 2 + c.x)));
    }
    // (softer than before: as a crystal rang right beside the cart its glow and light blew out to a white blob)
    cryLight.i = near ? 1.2 * Math.max(...CRY.map((c) => c.k * (Math.abs(c.x - S.px) < 6 ? 1 : 0)), 0) + 0.4 * band(S.px, 172, 230, 2) : 0;
  });

  // ---------------- going in and coming out: a dip to black at the adit, a white-out at the far mouth
  const dip = { k: 0, phase: 0 };
  W.ticks.push((S, dt) => {
    const x = S.px + mid(W), post = W.gfx.post;
    if (S.state !== 'play' || S.ending) { S.palP = palAt(x, ST.set); return; }
    if (ST.set === 0 && x > 25.2 && dip.phase === 0) { dip.phase = 1; post.uFadeC.value.set(0.01, 0.01, 0.015); S.fadeTo = 1; S.fadeRate = 3.2; if (!lantern.on) lantern.on = true; }
    if (dip.phase === 1 && S.fade > 0.97) { show(1); dip.phase = 2; S.fadeTo = 0; S.fadeRate = 1.1; }
    if (dip.phase === 2 && S.fade < 0.02) dip.phase = 0;
    if (ST.set === 1 && x > 433 && dip.phase === 0) { dip.phase = 3; post.uFadeC.value.set(1, 0.99, 0.97); S.fadeTo = 1; S.fadeRate = 4; sfx.whoosh(); }
    if (dip.phase === 3 && S.fade > 0.97) { show(2); dip.phase = 4; S.fadeTo = 0; S.fadeRate = 0.55; }
    if (dip.phase === 4 && S.fade < 0.02) dip.phase = 0;
    if (ST.set === 1 && S.px < 27.5) { S.px = 27.5; S.vel = Math.max(0, S.vel); }   // inside, the way back out is behind them
    S.palP = palAt(x, ST.set);
    S.auroraBoost = 1;
  });
  const palAt = (x, set) => (set === 0 ? 0 : set === 2 ? 1 : 0.2 + 0.2 * grotto(x) + 0.4 * band(x, 172, 232, 4) + 0.3 * band(x, 312, 364, 4));
  // the brightness after the white-out: the snow blooms and settles as the eyes adjust
  W.ticks.push((S) => { if (ST.set === 2) W.gfx.post.uBloom.value *= 1 + 0.8 * S.fade; });
  // the closing line comes up just before the white-out and stays over the snow: there it gets a deeper backing than on the dark,
  // so white text never sits on a white field (the chapter's own inline style, cleared when it changes or the chapter ends)
  { const st = document.getElementById('story'); let on = false;
    W.ticks.push(() => { const want = ST.set === 2 || dip.phase === 3; if (want !== on) { on = want; st.style.background = on ? 'radial-gradient(closest-side, rgba(10,9,16,.54) 0%, rgba(10,9,16,.34) 55%, rgba(10,9,16,0) 100%)' : ''; } });
    W.keep({ dispose: () => { st.style.background = ''; } }); }
  // the first beam, the first gap and each junction get a quiet word of advice
  const tips = [[68, TOUCH ? 'swipe down to duck under the beam' : '↓   duck under the beam'], [90, TOUCH ? 'swipe up to hop the broken rail' : '↑   hop the broken rail'],
    [J1.x0, TOUCH ? 'swipe up: the high line   ·   swipe down: the low line, through the crystals' : '↑   the high line   ·   ↓   the low line, through the crystals'],
    [J2.x0, TOUCH ? 'swipe up: the high line, past the waterfall   ·   swipe down: the quick way' : '↑   the high line, past the waterfall   ·   ↓   the low line, the quick way']];
  let tipI = 0;
  W.ticks.push((S) => { while (tipI < tips.length && S.px > tips[tipI][0] + 6) tipI++; if (tipI < tips.length && S.px > tips[tipI][0] && S.state === 'play') { hint(tips[tipI][1], 4); tipI++; } });
  show(0);
  void sw1; void hint; void TOUCH;
}

// ---------------------------------------------------------------- the black water: the cavern above mirrored, the ends melting into the dark
const POOL_FS = NOISE + `
uniform sampler2D uBack, uNoise; uniform vec2 uRes; uniform vec3 uDeep, uGlC; uniform float uTime, uLineY, uX0, uX1, uFade, uZ0, uZ1, uZF, uGl;
varying vec3 vW;
void main(){
  vec2 suv = gl_FragCoord.xy / uRes;
  float dy = max(uLineY - suv.y, 0.), dn = clamp(dy / max(uLineY, .001), 0., 1.), t = uTime;
  // slow ripples: the mirror wavers more toward the lens (as the lake and cove water do), and the threads of light break up sideways
  float n1 = vnoise(vec2(vW.x * .35 + t * .12, vW.z * .8 - t * .18)), n2 = vnoise(vec2(vW.x * .9 - t * .15, vW.z * 1.9 + t * .3));
  float amp = .25 + dn * 1.1;
  float ry = uLineY + dy * .95 + ((n1 - .5) * .016 + (n2 - .5) * .006) * amp;
  vec2 ruv = vec2(suv.x + ((n1 - .5) * .007 + (n2 - .5) * .0025) * amp, min(.999, ry));
  // past the top of the screen the clamped row smeared into vertical streaks: there the water just goes deep
  vec3 col = mix(texture2D(uBack, ruv).rgb * .8, uDeep * 2.5, smoothstep(.88, 1.04, ry)) + uDeep;
  // looking down into it near the lens it mirrors less and goes deep and dark: a surface, not more cavern
  col = mix(col, uDeep * 1.6, .5 * smoothstep(.15, .95, dn));
  // long horizontal glints of the glowworm light lying on the ripples
  float g1 = smoothstep(.7, .9, vnoise(vec2(vW.x * .4 + t * .06, vW.z * 1.6 + t * .12)) * (.6 + .4 * vnoise(vec2(vW.x * 1.7, vW.z * 2.3 - t * .1))));
  col += uGlC * g1 * .2 * uGl * (.35 + .65 * dn);
  // the glowworms' points mirrored: small specks drawn out sideways by the ripples, twinkling
  vec2 cl = vW.xz * vec2(1.3, 2.6) + vec2((n1 - .5) * .6, 0.), ci = floor(cl), cf = fract(cl);
  float h = hash21(ci); vec2 cc = vec2(hash21(ci + 3.1), hash21(ci + 7.7)) * .6 + .2, dd = (cf - cc) * vec2(1., 3.);
  col += uGlC * step(.8, h) * exp(-dot(dd, dd) * 30.) * (.55 + .45 * sin(t * (.8 + h * 2.) + h * 60.)) * .9 * uGl * (.3 + .7 * dn);
  // the far waterline: a thin dark line where the water meets the far shore
  col *= 1. - .55 * smoothstep(.02, 0., dy);
  // the shores wander with depth, so the water never ends on a ruled line running away from the lens
  float e0 = (texture2D(uNoise, vec2(vW.z * .05, .31)).r - .5) * uFade * 1.6 + sin(vW.z * .27) * uFade * .5, e1 = (texture2D(uNoise, vec2(vW.z * .05, .73)).r - .5) * uFade * 1.6 + sin(vW.z * .31 + 1.) * uFade * .5;
  float xa = smoothstep(uX0, uX0 + uFade, vW.x + e0) * smoothstep(uX1, uX1 - uFade, vW.x + e1);
  xa *= smoothstep(uZ0, uZ0 + uZF, vW.z + (texture2D(uNoise, vec2(vW.x * .04, .57)).r - .5) * uZF * .66);   // the far shore melts into the cavern painting, not a ruled seam
  xa *= smoothstep(uZ1, uZ1 - .5, vW.z + (texture2D(uNoise, vec2(vW.x * .3, .21)).r - .5) * .5);   // a near shore (the waterfall's pool): ragged, not ruled
  gl_FragColor = vec4(col * xa, xa);
}`;
function mirror(W, x0, x1, y, z0, z1, o) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([x0, y, z0, x1, y, z0, x1, y, z1, x0, y, z1]), 3)); g.setIndex([0, 2, 1, 0, 3, 2]);
  const u = { uBack: { value: null }, uNoise: U.uNoise, uRes: U.uRes, uTime: U.uTime, uDeep: { value: new THREE.Vector3(...o.deep) }, uGlC: { value: new THREE.Vector3(...(o.glc || [0.4, 1, 0.9])) }, uGl: { value: o.gl !== undefined ? o.gl : 1 }, uLineY: { value: 0.4 }, uX0: { value: x0 }, uX1: { value: x1 }, uFade: { value: o.fade || 2 }, uZ0: { value: Math.min(z0, z1) }, uZ1: { value: o.near !== undefined ? o.near : 99 }, uZF: { value: o.zfade || 9 } };
  const mat = new THREE.ShaderMaterial({ vertexShader: 'varying vec3 vW; void main(){ vW = position; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.); }', fragmentShader: POOL_FS, uniforms: u, ...PREMULT, side: THREE.DoubleSide });
  const m = new THREE.Mesh(g, mat); m.frustumCulled = false; W.add(m); W.keep({ dispose: () => { g.dispose(); mat.dispose(); } });
  W.ticks.push(() => { u.uBack.value = W.gfx.rtBack.texture; u.uLineY.value = W.gfx.project(W.gfx.cam.position.x, y, z0)[1]; });
  return { mesh: m, u };
}

// ---------------------------------------------------------------- sparks off the wheels: short glowing streaks thrown back and up
class SparkPool {
  constructor(W, z, n) {
    this.L = W.layer(z, { cap: n, dynamic: true }); this.p = []; this.k = 0;
    for (let i = 0; i < n; i++) this.p.push({ i: this.L.put('spark', 0, -99, 0.05, { ax: 0.5, ay: 0.5, mode: 1, alpha: 0 }), t: 9, x: 0, y: 0, vx: 0, vy: 0, life: 0.4 });
    W.ticks.push((S, dt) => {
      for (const p of this.p) {
        if (p.t > p.life) continue; p.t += dt; p.vy -= 9 * dt; p.x += p.vx * dt; p.y += p.vy * dt;
        const v = Math.hypot(p.vx, p.vy), u = p.t / p.life; this.L.s.move(p.i, p.x, p.y); this.L.s.size(p.i, 0.07 + v * 0.05, 0.05); this.L.s.rot(p.i, Math.atan2(p.vy, p.vx)); this.L.s.look(p.i, u >= 1 ? 0 : 1 - u * u);
      }
    });
  }
  emit(x, y, vx, vy) { const p = this.p[this.k++ % this.p.length]; p.t = 0; p.x = x; p.y = y; p.vx = vx + (Math.random() - 0.5); p.vy = vy; p.life = 0.25 + Math.random() * 0.35; }
}
void railOf;
