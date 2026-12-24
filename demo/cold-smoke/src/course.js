// The run, authored as curves over distance d (metres down the course).
// World: x = cx(d) + u, z = -d, y = height. Everything else is derived from these tables.
export const D0 = -160, D1 = 5600, NR = D1 - D0 + 1, FINISH = 5310;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const ss = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

export const SECTIONS = [
  { d: 0, n: 1, name: 'Summit Ridge', note: 'Both sides drop' },
  { d: 640, n: 2, name: 'Powder Bowl', note: 'Open it up' },
  { d: 1370, n: 3, name: 'Glacier Shelf', note: 'Stay off the edge' },
  { d: 2290, n: 4, name: 'Avalanche Gully', note: 'Outrun it' },
  { d: 3010, n: 5, name: 'Blue Cave', note: 'Lights on' },
  { d: 3440, n: 6, name: 'Night Forest', note: 'Watch the trees' },
  { d: 4500, n: 7, name: 'Black Lake', note: 'Low grip' },
  { d: 4970, n: 8, name: 'Lantern Village', note: 'Full send to the line' },
];
export const CHECKPOINTS = [520, 1010, 1500, 1960, 2440, 2890, 3460, 3940, 4460, 4940, FINISH];

// jumps: lip distance, lateral centre, half width, ramp length, lip height, gap length, gap depth
export const JUMPS = [
  { d: 330, u: 0, w: 9, len: 20, h: 2.2, gap: 0, dep: 0 },
  { d: 560, u: 0, w: 14, len: 28, h: 3.4, gap: 0, dep: 0, name: 'Cornice Drop' },
  { d: 850, u: -12, w: 9, len: 22, h: 3.0, gap: 0, dep: 0 },
  { d: 985, u: 12, w: 9, len: 22, h: 3.0, gap: 0, dep: 0 },
  { d: 1235, u: 0, w: 12, len: 26, h: 3.6, gap: 0, dep: 0 },
  { d: 1705, u: 0, w: 15, len: 34, h: 5.4, gap: 38, dep: 28, name: 'Bergschrund Gap' },
  { d: 2075, u: 0, w: 15, len: 32, h: 4.8, gap: 32, dep: 24, name: 'Icefall Gap' },
  { d: 2560, u: 0, w: 10, len: 20, h: 2.4, gap: 0, dep: 0 },
  { d: 2905, u: 0, w: 14, len: 26, h: 3.0, gap: 0, dep: 0 },
  { d: 3780, u: 0, w: 7, len: 15, h: 1.9, gap: 0, dep: 0 },
  { d: 4055, u: 0, w: 8, len: 18, h: 2.3, gap: 15, dep: 5, name: 'Creek Gap' },
  { d: 4395, u: 0, w: 9, len: 20, h: 2.8, gap: 0, dep: 0, name: 'Lake Drop' },
  { d: 5130, u: 0, w: 9, len: 20, h: 2.6, gap: 0, dep: 0 },
];

const CX = [[-300, 0], [0, 0], [130, 0], [240, 14], [340, 14], [450, -16], [540, -26], [640, -28], [760, 6], [880, 58], [1010, 62], [1130, 6], [1240, -40], [1350, -66],
  [1470, -52], [1590, -20], [1690, -8], [1790, 6], [1880, 34], [1970, 56], [2060, 62], [2140, 62], [2240, 44], [2340, -14], [2440, -58], [2540, -40], [2630, 28], [2720, 64], [2810, 34], [2900, -6], [3000, -16],
  [3090, 0], [3180, 34], [3280, 62], [3380, 48], [3470, 10], [3560, -44], [3650, -74], [3740, -52], [3830, 8], [3920, 52], [4000, 44], [4090, 6], [4180, -46], [4270, -60], [4360, -28], [4450, 0], [4560, 26], [4680, 10], [4800, -20], [4920, -10], [5030, 24], [5130, 22], [5230, 0], [5320, 0], [5700, 0]];
const GRADE = [[-300, .10], [0, .16], [60, .24], [300, .22], [480, .2], [600, .36], [900, .37], [1200, .33], [1380, .22], [1640, .2], [1700, .2], [1745, .34], [1860, .33], [1920, .2], [2060, .19], [2110, .33], [2220, .31], [2320, .27], [2700, .27], [2960, .22], [3080, .14], [3380, .15], [3500, .19], [4000, .18], [4360, .2], [4470, .1], [4540, .004], [4900, .004], [4990, .07], [5250, .06], [5330, .03], [5400, .0], [5700, .0]];
const WIDTH = [[-300, 9], [0, 8], [200, 9], [500, 12], [660, 26], [900, 36], [1200, 32], [1380, 16], [1700, 15], [2200, 15], [2340, 13], [2900, 12], [3000, 9], [3380, 8.5], [3480, 10], [4000, 9], [4380, 11], [4500, 38], [4850, 44], [4960, 17], [5250, 14], [5420, 26], [5700, 26]];
const ROUGH = [[-300, .3], [0, .35], [600, .55], [700, 1.0], [1250, 1.0], [1400, .5], [2200, .5], [2350, .8], [2950, .7], [3020, .22], [3400, .22], [3500, .6], [4400, .6], [4500, .05], [4900, .05], [5000, .3], [5300, .12], [5700, .1]];
// side heights relative to the course at 40, 160, 500 and 1400 m beyond the riding corridor
const SIDE = [
  [-300, [-16, -96, -300, -300], [-14, -100, -330, -330]], [60, [-16, -96, -300, -260], [-14, -100, -330, -330]], [480, [-13, -70, -170, 60], [-12, -92, -260, -120]],
  [680, [16, 74, 230, 430], [13, 56, 170, 330]], [1260, [18, 88, 280, 520], [13, 50, 130, 330]],
  [1440, [40, 176, 450, 700], [-20, -118, -210, 280]], [2180, [40, 170, 440, 690], [-20, -110, -180, 330]],
  [2380, [32, 128, 340, 590], [30, 112, 290, 540]], [2960, [32, 132, 330, 560], [32, 124, 310, 540]], [3420, [30, 110, 280, 520], [28, 100, 260, 480]],
  [3560, [9, 42, 180, 480], [5, 4, 80, 430]], [4360, [9, 40, 170, 470], [6, 14, 90, 440]],
  [4540, [5, 26, 150, 470], [4, 20, 130, 460]], [4880, [5, 26, 150, 450], [4, 18, 120, 440]], [5080, [4, 20, 130, 430], [4, 16, 110, 420]], [5700, [6, 30, 150, 470], [5, 24, 140, 460]]];
const ICE = [[-300, 0], [1400, 0], [1560, .25], [1690, .5], [1800, .3], [2040, .6], [2180, .3], [2350, 0], [2960, 0], [3015, 1], [3385, 1], [3450, 0], [4490, 0], [4520, 1], [4890, 1], [4930, 0], [5700, 0]];
const TREES = [[-300, 0], [2350, 0], [2700, .12], [2950, .3], [3420, .5], [3480, 1], [4380, 1], [4480, .7], [4950, .55], [5100, .4], [5600, .7], [5700, .7]];

function linear(tab, d, i = 1) {
  let k = 0; while (k < tab.length - 2 && tab[k + 1][0] < d) k++;
  const a = tab[k], b = tab[k + 1], t = clamp((d - a[0]) / (b[0] - a[0]), 0, 1), v = r => (Array.isArray(r) ? r : [r]);
  return v(a[i]).map((q, j) => q + (v(b[i])[j] - q) * t);
}
function box(src, r, passes) { // repeated box blur: cheap smooth curve with continuous curvature
  let a = src; const n = a.length;
  for (let p = 0; p < passes; p++) {
    const o = new Float64Array(n); let s = 0;
    for (let i = -r; i <= r; i++) s += a[clamp(i, 0, n - 1)];
    for (let i = 0; i < n; i++) { o[i] = s / (2 * r + 1); s += a[clamp(i + r + 1, 0, n - 1)] - a[clamp(i - r, 0, n - 1)]; }
    a = o;
  }
  return a;
}
const sample = (tab, i = 1, j = 0) => Float64Array.from({ length: NR }, (_, r) => linear(tab, D0 + r, i)[j]);

export const cx = box(sample(CX), 34, 3), W = box(sample(WIDTH), 26, 2), rough = box(sample(ROUGH), 14, 2);
const grade = box(sample(GRADE), 22, 3), ice = box(sample(ICE), 8, 2), trees = box(sample(TREES), 20, 1);
export const H = new Float64Array(NR); H[0] = 3180;
for (let i = 1; i < NR; i++) H[i] = H[i - 1] - grade[i];
const shift = 2140 - H[4700 - D0]; for (let i = 0; i < NR; i++) H[i] += shift;        // the lake sits at 2140 m
export const bank = new Float64Array(NR);
for (let i = 2; i < NR - 2; i++) bank[i] = -clamp((cx[i + 2] - 2 * cx[i] + cx[i - 2]) / 4 * 42, -.26, .26);
for (let i = 0; i < NR; i++) { const d = D0 + i; bank[i] *= 1 - ss(4440, 4520, d) * (1 - ss(4900, 4990, d)); for (const j of JUMPS) bank[i] *= 1 - ss(j.d - 60, j.d - 30, d) * (1 - ss(j.d + 60, j.d + 110, d)); }
const sides = [0, 1].map(s => [0, 1, 2, 3].map(j => box(sample(SIDE, s + 1, j), 34, 2)));

export const TROWS = 4;
export function courseTable() { // RGBA32F, NR x 4
  const t = new Float32Array(NR * TROWS * 4), b2 = box(bank, 8, 2);
  for (let i = 0; i < NR; i++) {
    const p = (row, a) => a.forEach((v, k) => { t[(row * NR + i) * 4 + k] = v; });
    p(0, [cx[i], H[i], W[i], rough[i]]); p(1, sides[0].map(a => a[i])); p(2, sides[1].map(a => a[i])); p(3, [ice[i], b2[i], trees[i], 0]);
  }
  return t;
}
const at = a => d => { const f = clamp(d - D0, 0, NR - 1.001), i = f | 0; return a[i] + (a[i + 1] - a[i]) * (f - i); };
export const cxAt = at(cx), hAt = at(H), wAt = at(W), iceAt = at(ice), treesAt = at(trees), roughAt = at(rough);
export const slopeAt = d => (cxAt(d + 2) - cxAt(d - 2)) / 4;
export const curveAt = d => (cxAt(d + 6) - 2 * cxAt(d) + cxAt(d - 6)) / 36;
export const CAVE = [3028, 3392];
export const inCave = d => ss(CAVE[0] - 4, CAVE[0] + 26, d) * (1 - ss(CAVE[1] - 26, CAVE[1] + 4, d));
export const nightAt = d => ss(3120, 3300, d);
export const sectionAt = d => { let s = SECTIONS[0]; for (const q of SECTIONS) if (d >= q.d) s = q; return s; };
export { clamp, ss };

// lateral column spacing: even near the rider, stretching with distance from the line
export const HC = 352, NC = HC * 2 + 1, CS = .4, CN = 75, CK = .015;
export const uOf = n => { const a = Math.abs(n), s = Math.sign(n); return s * (a <= CN ? a * CS : CN * CS + CS * (Math.exp((a - CN) * CK) - 1) / CK); };
export const nOf = u => { const a = Math.abs(u), s = Math.sign(u); return s * (a <= CN * CS ? a / CS : CN + Math.log(1 + (a - CN * CS) * CK / CS) / CK); };
