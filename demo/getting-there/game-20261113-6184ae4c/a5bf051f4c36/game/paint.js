// Getting there painters: every sprite is painted here with layered brush dabs, then lit from one side.
export const TAU = Math.PI * 2;
export function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
export const hex = (c) => [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)];
export const v3 = (c) => { const h = hex(c); return [h[0] / 255, h[1] / 255, h[2] / 255]; };
const h2 = (n) => Math.max(0, Math.min(255, Math.round(n))).toString(16).padStart(2, '0');
export const mix = (a, b, t) => { const x = hex(a), y = hex(b); return '#' + h2(x[0] + (y[0] - x[0]) * t) + h2(x[1] + (y[1] - x[1]) * t) + h2(x[2] + (y[2] - x[2]) * t); };
export const rgba = (c, a) => { const x = hex(c); return `rgba(${x[0]},${x[1]},${x[2]},${a})`; };
export const lighten = (c, t) => mix(c, '#ffffff', t);
export const darken = (c, t) => mix(c, '#000000', t);
const lerp = (a, b, t) => a + (b - a) * t;

let _grain = null;
function grain() {
  if (_grain) return _grain;
  const g = document.createElement('canvas'); g.width = g.height = 256; const c = g.getContext('2d'); const R = rng(99);
  for (let i = 0; i < 2600; i++) {
    const x = R() * 256, y = R() * 256, l = 4 + R() * 22, a = (R() - 0.5) * 0.9 + 0.35;
    c.strokeStyle = R() < 0.5 ? `rgba(0,0,0,${0.03 + R() * 0.06})` : `rgba(255,255,255,${0.03 + R() * 0.05})`;
    c.lineWidth = 1 + R() * 3; c.lineCap = 'round';
    c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); c.stroke();
  }
  return (_grain = g);
}
// brush grain + one-sided light over whatever is already painted
export function finish(c, w, h, P, k = 1, lightK = 1) {
  c.save(); c.globalCompositeOperation = 'source-atop';
  c.globalAlpha = Math.min(1, 0.9 * k); c.fillStyle = c.createPattern(grain(), 'repeat'); c.fillRect(0, 0, w, h); c.globalAlpha = 1;
  const g = c.createLinearGradient(P.dir > 0 ? w : 0, 0, P.dir > 0 ? 0 : w, h * 0.5);
  g.addColorStop(0, rgba(P.light, 0.36 * lightK)); g.addColorStop(0.45, rgba(P.light, 0)); g.addColorStop(0.55, rgba(P.shade, 0)); g.addColorStop(1, rgba(P.shade, 0.4 * lightK));
  c.fillStyle = g; c.fillRect(0, 0, w, h);
  c.restore();
}

export function blob(c, x, y, rx, ry, R, col, rot = 0, jit = 0.22) {
  const n = 9, pts = [], cr = Math.cos(rot), sr = Math.sin(rot);
  for (let i = 0; i < n; i++) { const a = i / n * TAU, k = 1 - jit + R() * jit * 2; const px = Math.cos(a) * rx * k, py = Math.sin(a) * ry * k; pts.push([x + px * cr - py * sr, y + px * sr + py * cr]); }
  c.beginPath(); const l = pts[n - 1], f = pts[0]; c.moveTo((l[0] + f[0]) / 2, (l[1] + f[1]) / 2);
  for (let i = 0; i < n; i++) { const a = pts[i], b = pts[(i + 1) % n]; c.quadraticCurveTo(a[0], a[1], (a[0] + b[0]) / 2, (a[1] + b[1]) / 2); }
  c.closePath(); c.fillStyle = col; c.fill();
}
// a painterly mass of leaves: dark body, mid tones, lights on the sunny shoulder, loose leaves at the rim
export function clump(c, cx, cy, rx, ry, cols, R, dir = 1, dens = 1) {
  const [d, m, l, hi] = cols, N = Math.round(16 * dens);
  for (let i = 0; i < N; i++) { const a = R() * TAU, k = Math.sqrt(R()) * 0.78; blob(c, cx + Math.cos(a) * rx * k, cy + Math.sin(a) * ry * k, rx * (0.28 + R() * 0.2), ry * (0.26 + R() * 0.2), R, d, R() * 3); }
  for (let i = 0; i < N * 2.4; i++) { const a = R() * TAU, k = 0.86 + R() * 0.3; blob(c, cx + Math.cos(a) * rx * k, cy + Math.sin(a) * ry * k, rx * (0.05 + R() * 0.04), rx * (0.03 + R() * 0.025), R, R() < 0.6 ? d : m, R() * 3, 0.1); }
  for (let i = 0; i < N; i++) { const a = R() * TAU, k = Math.sqrt(R()) * 0.68; blob(c, cx + Math.cos(a) * rx * k + dir * rx * 0.14, cy + Math.sin(a) * ry * k - ry * 0.16, rx * (0.15 + R() * 0.14), ry * (0.13 + R() * 0.12), R, m, R() * 3); }
  for (let i = 0; i < N * 0.8; i++) { const a = R() * TAU, k = Math.sqrt(R()) * 0.55; blob(c, cx + Math.cos(a) * rx * k + dir * rx * 0.3, cy + Math.sin(a) * ry * k - ry * 0.33, rx * (0.08 + R() * 0.1), ry * (0.07 + R() * 0.08), R, l, R() * 3); }
  for (let i = 0; i < N * 0.6; i++) { const a = R() * TAU, k = Math.sqrt(R()) * 0.5; blob(c, cx + Math.cos(a) * rx * k + dir * rx * 0.42, cy + Math.sin(a) * ry * k - ry * 0.46, rx * (0.035 + R() * 0.05), ry * (0.03 + R() * 0.04), R, hi, R() * 3); }
}
// tapered limb with bark streaks and a lit edge
export function limb(c, x0, y0, x1, y1, w0, w1, P, R, bend = 0.1) {
  const mx = (x0 + x1) / 2 + (R() - 0.5) * Math.abs(y1 - y0) * bend, my = (y0 + y1) / 2, wm = (w0 + w1) / 2;
  const shape = (a, b) => { c.beginPath(); c.moveTo(x0 + w0 * a, y0); c.quadraticCurveTo(mx + wm * a, my, x1 + w1 * a, y1); c.lineTo(x1 + w1 * b, y1); c.quadraticCurveTo(mx + wm * b, my, x0 + w0 * b, y0); c.closePath(); };
  shape(-1, 1); c.fillStyle = P.trunk[0]; c.fill();
  if (P.dir > 0) shape(0.3, 1); else shape(-1, -0.3);
  c.fillStyle = rgba(P.trunk[1], 0.85); c.fill();
  if (w0 > 7) { // bark: long broken streaks that follow the limb
    c.save(); shape(-1, 1); c.clip(); c.lineCap = 'round';
    const n = Math.round(w0 * 1.1), len = Math.hypot(x1 - x0, y1 - y0);
    for (let i = 0; i < n * Math.max(1, len / 260); i++) {
      const a = -1 + R() * 2, t0 = R() * 0.9, t1 = Math.min(1, t0 + 0.04 + R() * 0.16);
      const pt = (t) => { const it = 1 - t; return [it * it * (x0 + w0 * a) + 2 * it * t * (mx + wm * a) + t * t * (x1 + w1 * a), it * it * y0 + 2 * it * t * my + t * t * y1]; };
      const p0 = pt(t0), p1 = pt(t1), lit = (a * P.dir) > 0.1;
      c.strokeStyle = R() < (lit ? 0.6 : 0.25) ? rgba(lighten(P.trunk[1], 0.12), 0.35 + R() * 0.3) : rgba(darken(P.trunk[0], 0.35), 0.35 + R() * 0.35);
      c.lineWidth = Math.max(1, w0 * (0.03 + R() * 0.06)); c.beginPath(); c.moveTo(p0[0], p0[1]); c.lineTo(p1[0] + (R() - 0.5) * w0 * 0.08, p1[1]); c.stroke();
    }
    c.restore();
  }
}
function strokeTaper(c, x0, y0, cx, cy, x1, y1, w0, col) {
  // quadratic blade from base to tip
  const dx = x1 - x0, dy = y1 - y0, l = Math.hypot(dx, dy) || 1, nx = -dy / l * w0 * 0.5, ny = dx / l * w0 * 0.5;
  c.beginPath(); c.moveTo(x0 - nx, y0 - ny); c.quadraticCurveTo(cx - nx * 0.7, cy - ny * 0.7, x1, y1); c.quadraticCurveTo(cx + nx * 0.7, cy + ny * 0.7, x0 + nx, y0 + ny); c.closePath(); c.fillStyle = col; c.fill();
}

// ------------------------------------------------------------------ trees
// conifer with feathered boughs: every bough is a drooping spray of needle strokes
export function pine(c, w, h, P, R, o = {}) {
  const cols = o.cols || P.pine, cx = w / 2, crown = o.crown !== undefined ? o.crown : 0.88, snow = o.snow;
  const top = h * 0.012, base = h * 0.992, cb = top + (base - top) * crown, tw = w * (o.trunk || 0.04), lean = (R() - 0.5) * w * 0.06;
  limb(c, cx, base, cx + lean, top + h * 0.03, tw, tw * 0.18, P, R, 0.012);
  blob(c, cx, base, tw * 1.9, tw * 0.9, R, P.trunk[0], 0, 0.15);
  if (crown < 0.8) for (let i = 0; i < 6; i++) { const y = lerp(cb, base * 0.93, R()), s = R() < 0.5 ? -1 : 1; limb(c, cx, y, cx + s * w * (0.08 + R() * 0.16), y - h * 0.012 * R(), tw * 0.22, 0.8, P, R, 0.3); }
  const n = o.tiers || Math.max(8, Math.round((cb - top) / (w * 0.085)));
  const fl = w * 0.105, fine = w > 110;
  for (let i = n - 1; i >= 0; i--) {
    const t = i / (n - 1), y = top + (cb - top) * Math.pow(t, 0.95), xc = cx + lean * (1 - (y - top) / (base - top));
    for (const s of [-1, 1]) {
      if (i > 2 && R() < 0.08) continue;
      const reach = (w * 0.03 + w * 0.45 * Math.pow(t, 0.7)) * (0.6 + R() * 0.5), droop = reach * (0.2 + R() * 0.3 + t * 0.14), lift = reach * (0.06 + R() * 0.08);
      const lit = s === P.dir, K = Math.max(3, Math.round(reach / (w * (fine ? 0.026 : 0.045))));
      // branch
      c.strokeStyle = P.trunk[0]; c.lineWidth = Math.max(1, tw * 0.16); c.beginPath(); c.moveTo(xc, y); c.quadraticCurveTo(xc + s * reach * 0.55, y + droop * 0.75, xc + s * reach, y + droop - lift); c.stroke();
      const at = (u) => { const it = 1 - u; return [it * it * xc + 2 * it * u * (xc + s * reach * 0.55) + u * u * (xc + s * reach), it * it * y + 2 * it * u * (y + droop * 0.75) + u * u * (y + droop - lift)]; };
      for (let pass = 0; pass < 3; pass++) {
        const col = snow && pass > 0 ? (pass === 2 || lit ? P.snow[2] : P.snow[1]) : pass === 0 ? cols[0] : pass === 1 ? (lit ? cols[2] : cols[1]) : (cols[3] || cols[2]);
        if (pass === 2 && !lit && !snow) continue;
        for (let j = 0; j < K; j++) {
          if (pass === 2 && R() < 0.5) continue;
          const u = (j + 0.6 + R() * 0.4) / (K + 0.6), p = at(u), L = fl * (1 - u * 0.45) * (0.75 + R() * 0.5) * (pass === 0 ? 1 : pass === 1 ? 0.78 : 0.5);
          const m = fine ? 3 : 2;
          for (let q = 0; q < m; q++) {
            const a = s * (0.25 + R() * 1.0) + (R() - 0.5) * 0.3, ex = p[0] + Math.sin(a) * L, ey = p[1] + Math.cos(a) * L * (pass === 0 ? 1 : 0.55) - (pass > 0 ? L * 0.28 : 0);
            strokeTaper(c, p[0], p[1] - (pass > 0 ? L * 0.16 : 0), (p[0] + ex) / 2 + s * L * 0.12, (p[1] + ey) / 2 - L * 0.1, ex, ey, L * (snow && pass > 0 ? 0.5 : 0.34), col);
          }
        }
      }
    }
  }
  finish(c, w, h, P, 0.6, o.lightK !== undefined ? o.lightK : 0.8);
}
// massive near trunk: bark, root flare, moss, shelf fungus, a few broken stubs
export function trunkHero(c, w, h, P, R, o = {}) {
  const cx = w * 0.5, tw = w * (o.tw || 0.2), lean = (R() - 0.5) * w * 0.16;
  // roots
  for (let i = 0; i < 6; i++) { const s = i % 2 ? 1 : -1, rx = cx + s * tw * (0.5 + R() * 0.6); limb(c, rx + s * tw * (0.9 + R() * 0.9), h * 1.0, cx + s * tw * 0.3, h * (0.86 - R() * 0.05), tw * (0.2 + R() * 0.14), tw * 0.42, P, R, 0.3); }
  limb(c, cx, h, cx + lean, 0, tw, tw * 0.72, P, R, 0.02);
  // stubs and a low bough or two
  for (let i = 0; i < 4; i++) { const y = h * (0.08 + R() * 0.6), s = R() < 0.5 ? -1 : 1, xx = cx + lean * (1 - y / h); limb(c, xx, y, xx + s * w * (0.22 + R() * 0.22), y - h * (0.01 + R() * 0.03), tw * 0.16, 1.2, P, R, 0.3); }
  // moss creeping up the shaded side and over the roots
  const mossC = o.moss || P.moss;
  if (mossC) {
    c.save(); c.globalCompositeOperation = 'source-atop';
    for (let i = 0; i < 90; i++) { const y = h * (0.55 + R() * R() * 0.45), xx = cx + lean * (1 - y / h) - P.dir * tw * (0.25 + R() * 0.8) + (R() - 0.5) * tw * 0.4; blob(c, xx, y, tw * (0.1 + R() * 0.16), tw * (0.06 + R() * 0.1), R, R() < 0.6 ? mossC : lighten(mossC, 0.2), R() * 3, 0.3); }
    for (let i = 0; i < 40; i++) blob(c, w * R(), h * (0.93 + R() * 0.07), tw * 0.2, tw * 0.08, R, R() < 0.5 ? mossC : darken(mossC, 0.15), 0, 0.3);
    c.restore();
  }
  if (o.snow) { c.save(); c.globalCompositeOperation = 'source-atop'; for (let i = 0; i < 50; i++) blob(c, w * R(), h * (0.955 + R() * 0.05), tw * 0.3, tw * 0.07, R, P.snow[2], 0, 0.3); c.restore(); }
  // shelf fungus
  if (!o.snow) for (let i = 0; i < 4; i++) { const y = h * (0.45 + R() * 0.4), xx = cx + lean * (1 - y / h) + P.dir * tw * (0.75 + R() * 0.2); c.fillStyle = '#d9b98a'; c.beginPath(); c.ellipse(xx, y, tw * 0.22, tw * 0.07, 0, Math.PI, 0); c.fill(); c.fillStyle = '#f2e3c2'; c.beginPath(); c.ellipse(xx, y - tw * 0.02, tw * 0.2, tw * 0.03, 0, Math.PI, 0); c.fill(); }
  finish(c, w, h, P, 0.7, 0.9);
}
// a spray of conifer boughs hanging into frame from above
export function boughs(c, w, h, P, R, o = {}) {
  const cols = o.cols || P.pine;
  for (let k = 0; k < 5; k++) {
    const x0 = w * (0.1 + R() * 0.8), s = R() < 0.5 ? -1 : 1, reach = w * (0.25 + R() * 0.3), dr = h * (0.45 + R() * 0.4), fl = w * 0.07;
    const at = (u) => [x0 + s * reach * u, dr * (u * 0.4 + u * u * 0.6)];
    c.strokeStyle = P.trunk[0]; c.lineWidth = 3; c.beginPath(); c.moveTo(x0, 0); c.quadraticCurveTo(x0 + s * reach * 0.5, dr * 0.35, x0 + s * reach, dr); c.stroke();
    for (let pass = 0; pass < 2; pass++) for (let j = 0; j < 26; j++) {
      const u = (j + R()) / 26, p = at(u), L = fl * (1 - u * 0.4) * (0.7 + R() * 0.6) * (pass ? 0.75 : 1);
      for (let q = 0; q < 3; q++) { const a = (R() - 0.5) * 2.2, ex = p[0] + Math.sin(a) * L, ey = p[1] + Math.cos(a) * L * 0.9; strokeTaper(c, p[0], p[1], (p[0] + ex) / 2, (p[1] + ey) / 2 - L * 0.1, ex, ey, L * 0.34, pass ? (o.snow ? P.snow[1] : cols[1 + ((R() * 2) | 0)]) : cols[0]); }
    }
  }
  finish(c, w, h, P, 0.5, 0.7);
}
// bare trunk for the out-of-focus foreground
export function trunkFG(c, w, h, P, R) {
  limb(c, w * 0.5, h, w * 0.5 + (R() - 0.5) * w * 0.2, 0, w * 0.2, w * 0.13, P, R, 0.03);
  for (let i = 0; i < 4; i++) { const y = h * (0.1 + R() * 0.6), s = R() < 0.5 ? -1 : 1; limb(c, w * 0.5, y, w * 0.5 + s * w * (0.25 + R() * 0.22), y - h * 0.03 * R(), w * 0.035, 1, P, R, 0.3); }
}
export function tree(c, w, h, P, R, o = {}) {
  const cols = o.cols || P.leaf, cx = w * 0.5, base = h * 0.99, ch = h * (o.canopy || 0.64), tw = w * (o.trunk || 0.05), n = o.clumps || 7, cl = [];
  for (let i = 0; i < n; i++) { const a = i / (n - 1) * TAU + R(), rr = i === 0 ? 0 : 0.3 + R() * 0.14; cl.push([cx + Math.cos(a) * w * rr * 0.6, ch * 0.55 + Math.sin(a) * ch * rr * 0.56, w * (0.17 + R() * 0.05), ch * (0.2 + R() * 0.05)]); }
  cl.sort((a, b) => a[1] - b[1]);
  const half = n >> 1;
  for (let i = 0; i < half; i++) clump(c, cl[i][0], cl[i][1], cl[i][2], cl[i][3], cols.map((q) => darken(q, 0.12)), R, P.dir);
  const P2 = o.birch ? { ...P, trunk: ['#cfd0c4', '#f4f1e4'] } : P;
  const lean = (R() - 0.5) * w * 0.1;
  limb(c, cx, base, cx + lean, ch * 0.5, tw, tw * 0.5, P2, R, 0.08);
  blob(c, cx, base, tw * 2.2, tw * 0.8, R, P2.trunk[0]);
  for (let i = 0; i < 4; i++) { const q = cl[(i * 2 + 1) % n]; limb(c, cx + lean * (0.5 + i * 0.12), lerp(ch * 1.02, ch * 0.6, i / 3), q[0], q[1], tw * 0.42, tw * 0.1, P2, R, 0.25); }
  if (o.birch) { c.fillStyle = '#2b2a28'; for (let i = 0; i < 16; i++) { const y = lerp(base, ch * 0.6, R()); c.fillRect(cx + lean * (1 - (y - ch * 0.5) / (base - ch * 0.5)) - tw * (0.9 - R() * 0.6), y, tw * (0.5 + R() * 0.8), 1.5 + R() * 3); } }
  for (let i = half; i < n; i++) clump(c, cl[i][0], cl[i][1], cl[i][2], cl[i][3], cols, R, P.dir);
  if (o.fruit) for (let i = 0; i < 26; i++) { const q = cl[(R() * n) | 0], a = R() * TAU, k = R() * 0.8; blob(c, q[0] + Math.cos(a) * q[2] * k, q[1] + Math.sin(a) * q[3] * k, w * 0.012, w * 0.012, R, o.fruit, 0, 0.1); }
  finish(c, w, h, P, 0.7);
}
export function bush(c, w, h, P, R, o = {}) {
  const cols = o.cols || P.leaf;
  clump(c, w * 0.32, h * 0.62, w * 0.26, h * 0.34, cols.map((q) => darken(q, 0.1)), R, P.dir, 0.8);
  clump(c, w * 0.66, h * 0.58, w * 0.28, h * 0.38, cols, R, P.dir, 0.9);
  clump(c, w * 0.48, h * 0.7, w * 0.3, h * 0.28, cols, R, P.dir, 0.8);
  if (o.dots) for (let i = 0; i < 30; i++) blob(c, w * (0.15 + R() * 0.7), h * (0.3 + R() * 0.5), w * 0.014, w * 0.014, R, o.dots[(R() * o.dots.length) | 0], 0, 0.15);
  finish(c, w, h, P, 0.7);
}
export function willowTrunk(c, w, h, P, R) {
  const cx = w * 0.5;
  limb(c, cx - w * 0.04, h * 0.99, cx + w * 0.03, h * 0.3, w * 0.045, w * 0.02, P, R, 0.2);
  for (let i = 0; i < 6; i++) { const a = -0.3 - i * 0.5 + R() * 0.2; limb(c, cx + w * 0.02, h * (0.42 - i * 0.02), cx + Math.cos(a) * w * 0.34, h * 0.26 - Math.abs(Math.sin(a)) * h * 0.16, w * 0.016, 2, P, R, 0.3); }
  for (let i = 0; i < 7; i++) { const u = i / 6; clump(c, w * (0.14 + u * 0.72), h * (0.2 - Math.sin(u * Math.PI) * 0.1 + R() * 0.03), w * 0.13, h * 0.085, P.leaf, R, P.dir, 0.6); }
  finish(c, w, h, P, 0.7);
}
export function willowStrands(c, w, h, P, R) {
  c.lineCap = 'round';
  for (let i = 0; i < 150; i++) {
    const u = R(), x = w * (0.06 + u * 0.88), y0 = h * (0.2 - Math.sin(u * Math.PI) * 0.1 + R() * 0.06), len = h * (0.3 + R() * 0.45) * (0.6 + 0.4 * Math.sin(u * Math.PI));
    const col = P.leaf[(R() * 3.2) | 0] || P.leaf[3];
    c.strokeStyle = col; c.lineWidth = 1.5 + R() * 2.2; c.globalAlpha = 0.85;
    const sx = (R() - 0.5) * w * 0.05;
    c.beginPath(); c.moveTo(x, y0); c.quadraticCurveTo(x + sx * 0.3, y0 + len * 0.5, x + sx, y0 + len); c.stroke();
    c.globalAlpha = 1;
    for (let j = 0; j < 7; j++) { const t = 0.15 + R() * 0.85; blob(c, x + sx * t * t + (R() - 0.5) * 3, y0 + len * t, 2.2 + R() * 2, 5 + R() * 4, R, col, (R() - 0.5) * 0.5, 0.1); }
  }
  finish(c, w, h, P, 0.6);
}
export function deadTree(c, w, h, P, R, o = {}) {
  const P2 = { ...P, trunk: o.cols || P.trunk };
  const rec = (x, y, a, len, wd, d) => {
    const x1 = x + Math.cos(a) * len, y1 = y - Math.sin(a) * len;
    limb(c, x, y, x1, y1, wd, wd * 0.55, P2, R, 0.25);
    if (d <= 0 || wd < 1.2) return;
    const k = d > 2 ? 2 : 2 + (R() < 0.4 ? 1 : 0);
    for (let i = 0; i < k; i++) rec(x1, y1, a + (i - (k - 1) / 2) * (0.75 + R() * 0.3) + (R() - 0.5) * 0.4, len * (0.62 + R() * 0.16), wd * 0.55, d - 1);
  };
  rec(w * 0.5, h * 0.99, Math.PI / 2 + (R() - 0.5) * 0.2, h * 0.34, w * 0.045, 4);
  if (o.snow) { c.save(); c.globalCompositeOperation = 'source-atop'; c.fillStyle = rgba(P.snow[2], 0.0); c.restore(); }
  finish(c, w, h, P, 0.6);
}

// ------------------------------------------------------------------ ground plants
export function fern(c, w, h, P, R, o = {}) {
  const cols = o.cols || P.leaf, n = 7 + ((R() * 4) | 0), bx = w * 0.5, by = h * 0.98;
  for (let i = 0; i < n; i++) {
    const a = lerp(-1.25, 1.25, (i + R() * 0.6) / n), len = h * (0.6 + R() * 0.38), col = cols[(R() * 3) | 0];
    const tx = bx + Math.sin(a) * len * 0.75, ty = by - Math.cos(a) * len * 0.9 + Math.abs(a) * len * 0.3, mx = bx + Math.sin(a) * len * 0.3, my = by - len * 0.75;
    c.strokeStyle = col; c.lineWidth = 2; c.beginPath(); c.moveTo(bx, by); c.quadraticCurveTo(mx, my, tx, ty); c.stroke();
    for (let j = 2; j < 20; j++) {
      const t = j / 20, it = 1 - t, x = it * it * bx + 2 * it * t * mx + t * t * tx, y = it * it * by + 2 * it * t * my + t * t * ty;
      const dx = 2 * it * (mx - bx) + 2 * t * (tx - mx), dy = 2 * it * (my - by) + 2 * t * (ty - my), l = Math.hypot(dx, dy) || 1, ll = w * 0.085 * Math.sin(t * Math.PI * 0.9 + 0.2);
      for (const s of [-1, 1]) strokeTaper(c, x, y, x + (-dy / l * s) * ll * 0.5 + dx / l * ll * 0.35, y + (dx / l * s) * ll * 0.5 + dy / l * ll * 0.35, x + (-dy / l * s) * ll + dx / l * ll * 0.5, y + (dx / l * s) * ll + dy / l * ll * 0.5, ll * 0.36, col);
    }
  }
  finish(c, w, h, P, 0.5);
}
export function tuft(c, w, h, P, R, o = {}) {
  const cols = o.cols || P.grass, n = o.n || 26;
  for (let i = 0; i < n; i++) {
    const x0 = w * (0.3 + R() * 0.4), a = (R() - 0.5) * 1.5, len = h * (0.45 + R() * 0.52), x1 = x0 + Math.sin(a) * len * 0.8, y1 = h - Math.cos(a) * len;
    strokeTaper(c, x0, h, x0 + Math.sin(a) * len * 0.15, h - len * 0.6, x1, y1, w * (0.025 + R() * 0.03), cols[(R() * cols.length) | 0]);
  }
  if (o.seed) for (let i = 0; i < 6; i++) { const x0 = w * (0.35 + R() * 0.3), a = (R() - 0.5), len = h * (0.75 + R() * 0.22), x1 = x0 + Math.sin(a) * len * 0.5, y1 = h - Math.cos(a) * len; strokeTaper(c, x0, h, x0, h - len * 0.6, x1, y1, w * 0.012, cols[1]); blob(c, x1, y1, w * 0.018, h * 0.07, R, o.seed, a, 0.2); }
  finish(c, w, h, P, 0.4);
}
export function flower(c, w, h, P, R, kind, col) {
  const bx = w * 0.5, tx = w * (0.4 + R() * 0.2), ty = h * (0.16 + R() * 0.1), g = P.grass[1];
  strokeTaper(c, bx, h, bx + (tx - bx) * 0.2, h * 0.5, tx, ty + 2, w * 0.07, g);
  for (let i = 0; i < 3; i++) { const y = h * (0.55 + R() * 0.35), s = i % 2 ? 1 : -1; strokeTaper(c, bx, y, bx + s * w * 0.2, y - h * 0.08, bx + s * w * (0.25 + R() * 0.15), y - h * (0.04 + R() * 0.1), w * 0.11, P.grass[(R() * 2) | 0]); }
  const r = w * 0.3;
  if (kind === 'poppy') { for (let i = 0; i < 5; i++) { const a = i / 5 * TAU + R(); blob(c, tx + Math.cos(a) * r * 0.45, ty + Math.sin(a) * r * 0.32, r * 0.62, r * 0.5, R, i % 2 ? col : darken(col, 0.12), a); } blob(c, tx, ty, r * 0.2, r * 0.16, R, '#2a1d1a'); blob(c, tx + r * 0.3, ty - r * 0.3, r * 0.3, r * 0.2, R, lighten(col, 0.3), 0.5); }
  else if (kind === 'daisy') { for (let i = 0; i < 11; i++) { const a = i / 11 * TAU; blob(c, tx + Math.cos(a) * r * 0.55, ty + Math.sin(a) * r * 0.42, r * 0.36, r * 0.14, R, col, a, 0.1); } blob(c, tx, ty, r * 0.26, r * 0.22, R, '#f2b632'); }
  else if (kind === 'spike') { for (let i = 0; i < 26; i++) { const t = i / 26; blob(c, tx + (bx - tx) * t * 0.35 + (R() - 0.5) * r * (0.25 + t * 0.7), ty - h * 0.08 + t * h * 0.36, r * 0.24, r * 0.18, R, mix(lighten(col, 0.25), darken(col, 0.15), t + (R() - 0.5) * 0.3), R()); } }
  else if (kind === 'bell') { for (let i = 0; i < 6; i++) { const t = i / 6, s = i % 2 ? 1 : -1; blob(c, tx + s * r * 0.5 + (bx - tx) * t * 0.3, ty + t * h * 0.34, r * 0.34, r * 0.42, R, i % 3 ? col : lighten(col, 0.2), s * 0.5); } }
  else { for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; blob(c, tx + Math.cos(a) * r * 0.4, ty + Math.sin(a) * r * 0.3, r * 0.42, r * 0.34, R, col, a); } blob(c, tx, ty, r * 0.2, r * 0.17, R, lighten(col, 0.5)); }
  finish(c, w, h, P, 0.3, 0.6);
}
export function reeds(c, w, h, P, R, o = {}) {
  const cols = o.cols || P.grass;
  for (let i = 0; i < 22; i++) {
    const x0 = w * (0.12 + R() * 0.76), a = (R() - 0.5) * 0.5, len = h * (0.5 + R() * 0.48), x1 = x0 + Math.sin(a) * len, y1 = h - Math.cos(a) * len;
    strokeTaper(c, x0, h, x0 + Math.sin(a) * len * 0.3, h - len * 0.6, x1, y1, w * 0.035, cols[(R() * cols.length) | 0]);
    if (i % 3 === 0) { c.save(); c.translate(x1, y1 + len * 0.1); c.rotate(a); c.fillStyle = '#5a3a26'; c.beginPath(); c.roundRect(-w * 0.018, -len * 0.09, w * 0.036, len * 0.18, w * 0.018); c.fill(); c.restore(); }
  }
  finish(c, w, h, P, 0.4);
}
export function lilypad(c, w, h, P, R, o = {}) {
  for (let i = 0; i < 5; i++) {
    const x = w * (0.16 + R() * 0.68), y = h * (0.45 + R() * 0.4), rx = w * (0.1 + R() * 0.07), ry = rx * 0.3;
    c.fillStyle = mix(P.leaf[1], P.leaf[2], R()); c.beginPath(); const a0 = R() * TAU; c.ellipse(x, y, rx, ry, 0, a0 + 0.35, a0 + TAU); c.lineTo(x, y); c.fill();
    c.strokeStyle = rgba(P.leaf[3], 0.5); c.lineWidth = 1.5; c.beginPath(); c.ellipse(x, y - 1, rx * 0.94, ry * 0.9, 0, Math.PI * 1.1, Math.PI * 1.9); c.stroke();
    if (o.bloom && i < 2) { for (let j = 0; j < 7; j++) { const a = -Math.PI * (j / 6); blob(c, x + Math.cos(a) * rx * 0.3, y - ry * 0.4 + Math.sin(a) * rx * 0.34, rx * 0.2, rx * 0.1, R, j % 2 ? '#f7c9d6' : '#fbe6ea', a, 0.1); } blob(c, x, y - ry * 0.5, rx * 0.1, rx * 0.08, R, '#f4c343'); }
  }
  finish(c, w, h, P, 0.3, 0.5);
}
export function mushroom(c, w, h, P, R, o = {}) {
  const cap = o.cap || '#c8452f';
  for (let i = 0; i < 4; i++) {
    const x = w * (0.2 + i * 0.2 + R() * 0.06), s = (0.5 + R() * 0.5) * (i === 1 ? 1.2 : 0.8), sh = h * 0.55 * s, cw = w * 0.15 * s;
    c.fillStyle = '#efe4cf'; c.beginPath(); c.moveTo(x - cw * 0.22, h); c.quadraticCurveTo(x - cw * 0.3, h - sh * 0.5, x - cw * 0.16, h - sh); c.lineTo(x + cw * 0.16, h - sh); c.quadraticCurveTo(x + cw * 0.3, h - sh * 0.5, x + cw * 0.24, h); c.fill();
    c.fillStyle = cap; c.beginPath(); c.moveTo(x - cw, h - sh * 0.92); c.quadraticCurveTo(x - cw * 0.9, h - sh * 1.6, x, h - sh * 1.65); c.quadraticCurveTo(x + cw * 0.9, h - sh * 1.6, x + cw, h - sh * 0.92); c.quadraticCurveTo(x, h - sh * 1.05, x - cw, h - sh * 0.92); c.fill();
    c.fillStyle = '#fff4e2'; for (let j = 0; j < 5; j++) blob(c, x + (R() - 0.5) * cw * 1.3, h - sh * (1.15 + R() * 0.35), cw * 0.09, cw * 0.07, R, '#fff4e2');
  }
  finish(c, w, h, P, 0.3);
}

// ------------------------------------------------------------------ rocks and landforms
export function rock(c, w, h, P, R, o = {}) {
  const cols = o.cols || P.rock, n = 9, pts = [];
  for (let i = 0; i < n; i++) { const a = Math.PI + i / (n - 1) * Math.PI, k = 0.78 + R() * 0.26; pts.push([w * 0.5 + Math.cos(a) * w * 0.47 * k, h * 0.98 + Math.sin(a) * h * 0.9 * k]); }
  const path = () => { c.beginPath(); c.moveTo(pts[0][0], h); pts.forEach((p) => c.lineTo(p[0], p[1])); c.lineTo(pts[n - 1][0], h); c.closePath(); };
  path(); c.fillStyle = cols[1]; c.fill();
  c.save(); path(); c.clip();
  const pk = pts[(n / 2) | 0];
  c.fillStyle = cols[0]; c.beginPath();
  if (P.dir > 0) { c.moveTo(0, h); c.lineTo(0, 0); c.lineTo(pk[0] - w * 0.1, 0); c.lineTo(pk[0] - w * 0.05, pk[1] + h * 0.15); c.lineTo(pk[0] - w * 0.22, h * 0.6); c.lineTo(pk[0] - w * 0.1, h); }
  else { c.moveTo(w, h); c.lineTo(w, 0); c.lineTo(pk[0] + w * 0.1, 0); c.lineTo(pk[0] + w * 0.05, pk[1] + h * 0.15); c.lineTo(pk[0] + w * 0.22, h * 0.6); c.lineTo(pk[0] + w * 0.1, h); }
  c.fill();
  c.fillStyle = cols[2]; c.beginPath(); const s = P.dir; c.moveTo(pk[0], pk[1] - 4); c.lineTo(pk[0] + s * w * 0.34, pk[1] + h * 0.1); c.lineTo(pk[0] + s * w * 0.26, pk[1] + h * 0.3); c.lineTo(pk[0] + s * w * 0.02, pk[1] + h * 0.2); c.fill();
  c.strokeStyle = rgba(cols[0], 0.6); c.lineWidth = 1.5; for (let i = 0; i < 4; i++) { const x = w * (0.2 + R() * 0.6), y = h * (0.3 + R() * 0.4); c.beginPath(); c.moveTo(x, y); c.lineTo(x + (R() - 0.5) * w * 0.15, y + h * (0.1 + R() * 0.25)); c.stroke(); }
  const capc = o.snow ? P.snow[2] : (o.moss ? P.moss : null);
  if (capc) { for (let i = 1; i < n - 1; i++) { const p = pts[i]; blob(c, p[0], p[1] + h * 0.03, w * 0.11, h * (o.snow ? 0.1 : 0.06), R, o.snow && i < n / 2 && P.dir > 0 ? P.snow[1] : capc, 0, 0.3); } }
  c.restore();
  finish(c, w, h, P, 0.9);
}
// mountains, mesas, dunes: a profile with slanted shadow facets under every slope that faces away from the light
export function massif(c, w, h, P, R, o = {}) {
  const N = 160, prof = new Float32Array(N + 1), kind = o.kind || 'alp', peaks = o.peaks || [[0.5, 1, 0.5]];
  const nz = (cells, amp) => { const g = []; for (let i = 0; i <= cells + 1; i++) g.push(R()); return (u) => { const f = u * cells, i = Math.floor(f), t = f - i, s = t * t * (3 - 2 * t); return (g[i] * (1 - s) + g[i + 1] * s - 0.5) * amp; }; };
  const n1 = nz(5, o.rough !== undefined ? o.rough : 0.22), n2 = nz(14, (o.rough !== undefined ? o.rough : 0.22) * 0.5), n3 = nz(40, 0.05), n4 = nz(90, 0.02);
  for (let i = 0; i <= N; i++) {
    const u = i / N; let y = 0;
    for (const [px, ph, pw] of peaks) {
      const d = Math.abs(u - px) / (pw || 0.45);
      y = Math.max(y, kind === 'mesa' ? ph * (d < 0.55 ? 1 : d < 0.62 ? 0.72 : d < 0.9 ? 0.72 - (d - 0.62) * 0.5 : Math.max(0, 0.58 - (d - 0.9) * 4)) : ph * (1 - Math.pow(d, o.pow || 1.2)));
    }
    const edge = Math.min(1, Math.min(u, 1 - u) * 8);
    if (kind === 'mesa') y = (y + (y > 0.05 ? n3(u) * 0.5 + n4(u) : 0)) * edge;
    else if (kind === 'hill') y = (y + n1(u) * 0.5 + n2(u) * 0.25) * edge;
    else y = (y * (1 + n1(u) + n2(u)) + n3(u) + n4(u)) * edge;
    prof[i] = Math.max(0, y);
  }
  const X = (i) => i / N * w, Y = (i) => h - prof[i] * h * 0.94 - 1;
  const body = () => { c.beginPath(); c.moveTo(0, h); for (let i = 0; i <= N; i++) c.lineTo(X(i), Y(i)); c.lineTo(w, h); c.closePath(); };
  const cols = o.cols || P.rock;
  body(); const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, cols[2]); g.addColorStop(0.7, cols[1]); c.fillStyle = g; c.fill();
  const s = P.dir, skew = o.skew !== undefined ? o.skew : 0.45;
  // broad facets follow a smoothed profile, so small bumps do not cut light stripes down the whole face
  const smo = new Float32Array(N + 1), SW = kind === 'mesa' ? 1 : 5;
  for (let i = 0; i <= N; i++) { let a = 0, n = 0; for (let k = -SW; k <= SW; k++) { const j = i + k; if (j >= 0 && j <= N) { a += prof[j]; n++; } } smo[i] = a / n; }
  const facets = (col, D, a, fine) => {
    const pr = fine ? prof : smo;
    c.fillStyle = col; c.globalAlpha = a;
    for (let i = 0; i < N; i++) {
      const rising = pr[i + 1] > pr[i] + 1e-4;
      if ((s > 0 && rising) || (s < 0 && !rising && pr[i] > pr[i + 1] + 1e-4)) {
        const steep = Math.min(1, Math.abs(prof[i + 1] - prof[i]) * N * 0.35);
        const d = D * (0.35 + 0.65 * steep);
        c.beginPath(); c.moveTo(X(i) - 0.5, Y(i)); c.lineTo(X(i + 1) + 0.5, Y(i + 1)); c.lineTo(X(i + 1) + 0.5 - s * d * skew, Y(i + 1) + d); c.lineTo(X(i) - 0.5 - s * d * skew, Y(i) + d); c.fill();
      }
    }
    c.globalAlpha = 1;
  };
  c.save(); body(); c.clip();
  if (kind === 'mesa') {
    for (let i = 0; i < 22; i++) { const y = h * (0.05 + i / 22 * 0.95); c.fillStyle = rgba(i % 3 === 0 ? cols[2] : i % 3 === 1 ? (o.band || cols[0]) : cols[1], 0.28 + R() * 0.25); c.fillRect(0, y + (R() - 0.5) * 6, w, h * 0.012 + R() * h * 0.03); }
    facets(cols[0], h * 0.9, 0.78);
    c.strokeStyle = rgba(cols[0], 0.5); c.lineWidth = 2;
    for (let i = 0; i < 70; i++) { const k = (R() * N) | 0; if (prof[k] < 0.2) continue; const x = X(k), y = Y(k); c.beginPath(); c.moveTo(x, y); c.lineTo(x + (R() - 0.5) * 6, y + h * (0.05 + R() * 0.3)); c.stroke(); }
    // talus skirts
    c.fillStyle = rgba(cols[1], 0.9); c.beginPath(); c.moveTo(0, h); for (let i = 0; i <= N; i++) c.lineTo(X(i), h - Math.min(prof[i], 0.24 + n1(i / N) * 0.3) * h * 0.8); c.lineTo(w, h); c.fill();
  } else {
    facets(cols[0], h * 1.2, kind === 'hill' ? 0.5 : 0.85);
    facets(cols[0], h * 0.07, 0.4, true);
  }
  if (o.snowLine !== undefined) {
    const sl = (i) => h - (o.snowLine + n2(i / N) * 0.5 + n3(i / N) * 1.6 + (i % 5 === 0 ? -0.06 : 0)) * h * 0.94;
    c.beginPath(); c.moveTo(0, 0); for (let i = 0; i <= N; i++) c.lineTo(X(i), Math.max(Y(i), sl(i))); c.lineTo(w, 0); c.closePath(); c.clip();
    body(); c.fillStyle = P.snow[2]; c.fill();
    facets(P.snow[0], h * 1.2, 0.9); facets(P.snow[0], h * 0.06, 0.45, true);
  }
  if (o.trees) { for (let i = 0; i < o.trees; i++) { const k = 4 + ((R() * (N - 8)) | 0), ty = Y(k) + R() * h * 0.5; if (prof[k] > (o.treeLine || 0.5) || ty > h) continue; const th = h * (0.03 + R() * 0.03); c.fillStyle = rgba(P.pine[0], 0.75); c.beginPath(); c.moveTo(X(k), ty - th); c.lineTo(X(k) + th * 0.3, ty); c.lineTo(X(k) - th * 0.3, ty); c.fill(); } }
  c.restore();
  finish(c, w, h, P, 0.8, 0.5);
  if (o.fade !== 0) { c.save(); c.globalCompositeOperation = 'destination-out'; const f = c.createLinearGradient(0, h * (1 - (o.fade || 0.4)), 0, h); f.addColorStop(0, 'rgba(0,0,0,0)'); f.addColorStop(1, 'rgba(0,0,0,1)'); c.fillStyle = f; c.fillRect(0, 0, w, h); c.restore(); }
}
function strata(c, w, h, cols, bandC, R, n = 14) {
  for (let i = 0; i < n; i++) {
    const y = h * (0.04 + i / n * 0.96) + (R() - 0.5) * h * 0.02, th = h * (0.012 + R() * 0.03), ph = R() * 6;
    c.fillStyle = rgba(i % 3 === 0 ? cols[2] : i % 3 === 1 ? bandC : cols[0], 0.14 + R() * 0.2);
    c.beginPath(); c.moveTo(0, y);
    for (let x = 0; x <= w; x += w / 12) c.lineTo(x, y + Math.sin(x / w * 5 + ph) * h * 0.012);
    for (let x = w; x >= 0; x -= w / 12) c.lineTo(x, y + th + Math.sin(x / w * 4 + ph + 1) * h * 0.012);
    c.fill();
  }
}
function sideShade(c, w, h, P, cols, k = 0.6) {
  const g = c.createLinearGradient(P.dir > 0 ? 0 : w, 0, P.dir > 0 ? w : 0, 0);
  g.addColorStop(0, rgba(cols[0], k)); g.addColorStop(0.45, rgba(cols[0], k * 0.25)); g.addColorStop(0.7, rgba(cols[2], 0)); g.addColorStop(1, rgba(cols[2], 0.35));
  c.fillStyle = g; c.fillRect(0, 0, w, h);
}
export function arch(c, w, h, P, R, o = {}) {
  const cols = o.cols || P.rock, pts = [];
  pts.push([w * 0.03, h * 1.02]); pts.push([w * (0.05 + R() * 0.03), h * 0.7]); pts.push([w * (0.1 + R() * 0.03), h * 0.42]); pts.push([w * 0.15, h * 0.24]);
  for (let i = 0; i <= 9; i++) { const u = i / 9; pts.push([w * (0.2 + u * 0.62), h * (0.07 + 0.16 * Math.pow(Math.abs(u - 0.38) * 1.7, 1.6) + R() * 0.035)]); }
  pts.push([w * 0.88, h * 0.34]); pts.push([w * (0.92 + R() * 0.03), h * 0.62]); pts.push([w * 0.97, h * 1.02]);
  const body = () => { c.beginPath(); c.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length - 1; i++) { const a = pts[i], b = pts[i + 1]; c.quadraticCurveTo(a[0], a[1], (a[0] + b[0]) / 2, (a[1] + b[1]) / 2); } c.lineTo(pts[pts.length - 1][0], pts[pts.length - 1][1]); c.closePath(); };
  const hole = () => { c.beginPath(); c.moveTo(w * 0.27, h * 1.03); c.bezierCurveTo(w * 0.25, h * 0.62, w * 0.36, h * 0.36, w * 0.5, h * 0.37); c.bezierCurveTo(w * 0.66, h * 0.38, w * 0.74, h * 0.66, w * 0.71, h * 1.03); c.closePath(); };
  body(); c.fillStyle = cols[1]; c.fill();
  c.save(); body(); c.clip();
  strata(c, w, h, cols, o.band || cols[2], R, 13);
  sideShade(c, w, h, P, cols, 0.7);
  c.strokeStyle = rgba(cols[0], 0.35); c.lineWidth = 2; for (let i = 0; i < 14; i++) { const x = w * (0.08 + R() * 0.84), y = h * (0.1 + R() * 0.5); c.beginPath(); c.moveTo(x, y); c.lineTo(x + (R() - 0.5) * 10, y + h * (0.06 + R() * 0.2)); c.stroke(); }
  hole(); c.strokeStyle = rgba(cols[0], 0.7); c.lineWidth = w * 0.03; c.stroke();
  c.restore();
  c.save(); c.globalCompositeOperation = 'destination-out'; hole(); c.fill(); c.restore();
  finish(c, w, h, P, 0.9, 0.7);
}
export function hoodoo(c, w, h, P, R, o = {}) {
  const cols = o.cols || P.rock, cx = w * 0.5, n = 7, L = [], Rr = [];
  for (let i = 0; i <= n; i++) { const t = i / n, hw = w * (0.36 - 0.2 * t) * (0.72 + R() * 0.5), y = h - t * h * 0.84; L.push([cx - hw, y]); Rr.push([cx + hw * (0.8 + R() * 0.4), y]); }
  const pts = L.concat([[cx - w * 0.2, h * 0.1], [cx, h * 0.06], [cx + w * 0.2, h * 0.1]], Rr.reverse());
  const body = () => { c.beginPath(); c.moveTo(pts[0][0], h + 2); c.lineTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length - 1; i++) { const a = pts[i], b = pts[i + 1]; c.quadraticCurveTo(a[0], a[1], (a[0] + b[0]) / 2, (a[1] + b[1]) / 2); } c.lineTo(pts[pts.length - 1][0], h + 2); c.closePath(); };
  body(); c.fillStyle = cols[1]; c.fill();
  c.save(); body(); c.clip(); strata(c, w, h, cols, o.band || cols[2], R, 12); sideShade(c, w, h, P, cols, 0.75); c.restore();
  // cap rock
  blob(c, cx + (R() - 0.5) * w * 0.06, h * 0.085, w * (0.3 + R() * 0.1), h * 0.055, R, cols[1], 0, 0.12);
  blob(c, cx - P.dir * w * 0.12, h * 0.095, w * 0.2, h * 0.04, R, rgba(cols[0], 0.6), 0, 0.12);
  blob(c, cx + P.dir * w * 0.16, h * 0.07, w * 0.12, h * 0.02, R, rgba(cols[2], 0.7), 0, 0.12);
  finish(c, w, h, P, 0.9, 0.6);
}

// ------------------------------------------------------------------ sky pieces
export function cloud(c, w, h, P, R, o = {}) {
  const [lite, dark] = o.cols || P.cloud, kind = o.kind || 'cumulus';
  const puff = (x, y, rx, ry, a) => { const g = c.createRadialGradient(x, y, 0, x, y, 1); g.addColorStop(0, rgba(lite, a)); g.addColorStop(0.55, rgba(lite, a * 0.8)); g.addColorStop(1, rgba(lite, 0)); c.save(); c.translate(x, y); c.scale(rx, ry); c.translate(-x, -y); c.fillStyle = g; c.beginPath(); c.arc(x, y, 1, 0, TAU); c.fill(); c.restore(); };
  if (kind === 'cumulus') {
    const by = h * 0.74;
    for (let i = 0; i < 46; i++) { const u = R(), x = w * (0.1 + u * 0.8), k = Math.sin(u * Math.PI), r = h * (0.1 + R() * 0.26) * (0.5 + k * 0.7); puff(x, by - r * 0.8 - R() * h * 0.3 * k, r * 1.25, r, 0.75); }
    for (let i = 0; i < 20; i++) { const u = R(), x = w * (0.08 + u * 0.84); puff(x, by - h * 0.03, h * (0.16 + R() * 0.12) * 1.8, h * 0.11, 0.8); }
    c.save(); c.globalCompositeOperation = 'source-atop'; const g = c.createLinearGradient(0, h * 0.2, 0, h * 0.86); g.addColorStop(0, rgba(dark, 0)); g.addColorStop(1, rgba(dark, 0.95)); c.fillStyle = g; c.fillRect(0, 0, w, h);
    const g2 = c.createLinearGradient(P.dir > 0 ? w : 0, 0, P.dir > 0 ? w * 0.3 : w * 0.7, h * 0.5); g2.addColorStop(0, rgba(P.light, 0.55)); g2.addColorStop(1, rgba(P.light, 0)); c.fillStyle = g2; c.fillRect(0, 0, w, h); c.restore();
  } else {
    for (let i = 0; i < 26; i++) { const x = w * (0.15 + R() * 0.7), y = h * (0.3 + R() * 0.4); puff(x, y, w * (0.12 + R() * 0.2), h * (0.07 + R() * 0.1), 0.5); }
    c.save(); c.globalCompositeOperation = 'source-atop'; const g = c.createLinearGradient(0, h * 0.2, 0, h * 0.8); g.addColorStop(0, rgba(dark, 0.9)); g.addColorStop(0.7, rgba(dark, 0)); c.fillStyle = g; c.fillRect(0, 0, w, h); c.restore();
  }
  // feather the canvas edges so no puff is ever cut square
  c.save(); c.globalCompositeOperation = 'destination-in';
  let m = c.createLinearGradient(0, 0, w, 0); m.addColorStop(0, 'rgba(0,0,0,0)'); m.addColorStop(0.14, 'rgba(0,0,0,1)'); m.addColorStop(0.86, 'rgba(0,0,0,1)'); m.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = m; c.fillRect(0, 0, w, h);
  m = c.createLinearGradient(0, 0, 0, h); m.addColorStop(0, 'rgba(0,0,0,0)'); m.addColorStop(0.16, 'rgba(0,0,0,1)'); m.addColorStop(0.84, 'rgba(0,0,0,1)'); m.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = m; c.fillRect(0, 0, w, h);
  c.restore();
}
export function glow(c, w, h, col, core = 0.5) {
  const g = c.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
  g.addColorStop(0, rgba(col, 1)); g.addColorStop(core * 0.35, rgba(col, 0.55)); g.addColorStop(0.6, rgba(col, 0.14)); g.addColorStop(1, rgba(col, 0));
  c.fillStyle = g; c.fillRect(0, 0, w, h);
}
export function beam(c, w, h, col) {
  const g = c.createLinearGradient(0, 0, w, 0); g.addColorStop(0, rgba(col, 0)); g.addColorStop(0.5, rgba(col, 0.5)); g.addColorStop(1, rgba(col, 0));
  c.fillStyle = g; c.fillRect(0, 0, w, h);
  c.globalCompositeOperation = 'destination-in'; const f = c.createLinearGradient(0, 0, 0, h); f.addColorStop(0, 'rgba(0,0,0,0.9)'); f.addColorStop(0.75, 'rgba(0,0,0,0.5)'); f.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = f; c.fillRect(0, 0, w, h);
}
export function fogPuff(c, w, h, R) {
  for (let i = 0; i < 16; i++) { const x = w * (0.2 + R() * 0.6), y = h * (0.35 + R() * 0.3), rx = w * (0.14 + R() * 0.2), ry = h * (0.16 + R() * 0.2); const g = c.createRadialGradient(x, y, 0, x, y, 1); g.addColorStop(0, 'rgba(255,255,255,0.26)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.save(); c.translate(x, y); c.scale(rx, ry); c.translate(-x, -y); c.fillStyle = g; c.beginPath(); c.arc(x, y, 1, 0, TAU); c.fill(); c.restore(); }
}
export function shadowBlob(c, w, h) { const g = c.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2); g.addColorStop(0, 'rgba(10,14,24,0.55)'); g.addColorStop(0.6, 'rgba(10,14,24,0.3)'); g.addColorStop(1, 'rgba(10,14,24,0)'); c.save(); c.translate(0, h / 2); c.scale(1, h / w); c.translate(0, -w / 2); c.fillStyle = g; c.fillRect(0, 0, w, w); c.restore(); }
export function ring(c, w, h, col) {
  // a ripple as a painter would leave it: broken brush arcs, brighter on the near side, soft at the ends, never a perfect ellipse
  const R = rng(77); c.filter = 'blur(' + (h * 0.025).toFixed(1) + 'px)'; c.lineCap = 'round';
  for (const [rx, ry, wd, al, n] of [[0.44, 0.34, 0.075, 0.85, 9], [0.33, 0.25, 0.05, 0.45, 7], [0.21, 0.16, 0.035, 0.25, 5]]) {
    for (let k = 0; k < n; k++) {
      const a0 = (k + R() * 0.35) / n * TAU, len = TAU / n * (0.35 + R() * 0.4), near = 0.55 + 0.45 * Math.max(0, Math.sin(a0 + len / 2));
      c.strokeStyle = rgba(col, al * near * (0.6 + R() * 0.4)); c.lineWidth = h * wd * (0.6 + R() * 0.7);
      c.beginPath(); c.ellipse(w / 2 + (R() - 0.5) * w * 0.01, h / 2 + (R() - 0.5) * h * 0.03, w * rx * (0.97 + R() * 0.06), h * ry, 0, a0, a0 + len); c.stroke();
    }
  }
  c.filter = 'none';
}

// ------------------------------------------------------------------ props
export function tent(c, w, h, P, R, o = {}) {
  const col = o.col || '#e2753a', d = darken(col, 0.3), l = lighten(col, 0.18);
  const ax = w * 0.6, ay = h * 0.1, fl = w * 0.36, fr = w * 0.9, bk = w * 0.06, by = h * 0.96;
  c.fillStyle = d; c.beginPath(); c.moveTo(ax, ay); c.lineTo(ax - w * 0.3, ay + h * 0.05); c.lineTo(bk, by - h * 0.05); c.lineTo(fl, by); c.fill();
  c.fillStyle = col; c.beginPath(); c.moveTo(ax, ay); c.lineTo(fl, by); c.lineTo(fr, by); c.fill();
  c.fillStyle = l; c.beginPath(); c.moveTo(ax, ay); c.lineTo(ax + (fr - ax) * 0.5, ay + (by - ay) * 0.5); c.lineTo(fr, by); c.lineTo(fr - w * 0.07, by); c.fill();
  c.fillStyle = '#2a1a16'; c.beginPath(); c.moveTo(ax, ay + h * 0.2); c.lineTo(ax - w * 0.1, by); c.lineTo(ax + w * 0.1, by); c.fill();
  const g = c.createLinearGradient(0, ay + h * 0.3, 0, by); g.addColorStop(0, 'rgba(255,190,90,0)'); g.addColorStop(1, 'rgba(255,190,90,0.75)'); c.fillStyle = g; c.beginPath(); c.moveTo(ax, ay + h * 0.2); c.lineTo(ax - w * 0.1, by); c.lineTo(ax + w * 0.1, by); c.fill();
  c.fillStyle = l; c.beginPath(); c.moveTo(ax, ay + h * 0.18); c.lineTo(ax + w * 0.1, by); c.lineTo(ax + w * 0.2, by); c.quadraticCurveTo(ax + w * 0.12, h * 0.6, ax, ay + h * 0.18); c.fill();
  c.strokeStyle = 'rgba(240,230,210,0.7)'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(ax, ay); c.lineTo(w * 0.99, by); c.moveTo(ax - w * 0.3, ay + h * 0.05); c.lineTo(0, by - h * 0.02); c.stroke();
  c.strokeStyle = rgba(d, 0.8); c.lineWidth = 2; c.beginPath(); c.moveTo(ax, ay); c.lineTo(fl, by); c.stroke();
  finish(c, w, h, P, 0.6, 0.7);
}
export function fireBase(c, w, h, P, R) {
  for (let i = 0; i < 4; i++) { c.save(); c.translate(w * 0.5, h * 0.62); c.rotate((i - 1.5) * 0.5 + (R() - 0.5) * 0.2); c.fillStyle = i % 2 ? '#3a2418' : '#4a2e1e'; c.beginPath(); c.roundRect(-w * 0.3, -h * 0.07, w * 0.6, h * 0.14, 4); c.fill(); c.restore(); }
  for (let i = 0; i < 9; i++) { const u = i / 8; blob(c, w * (0.1 + u * 0.8), h * (0.78 + Math.sin(u * Math.PI) * 0.12), w * 0.075, h * 0.13, R, mix(P.rock[0], P.rock[2], R()), 0, 0.25); }
}
export function log(c, w, h, P, R, o = {}) {
  c.fillStyle = P.trunk[0]; c.beginPath(); c.roundRect(w * 0.04, h * 0.3, w * 0.9, h * 0.62, h * 0.3); c.fill();
  c.fillStyle = rgba(P.trunk[1], 0.6); c.beginPath(); c.roundRect(w * 0.08, h * 0.3, w * 0.8, h * 0.2, h * 0.1); c.fill();
  c.strokeStyle = rgba('#000000', 0.25); c.lineWidth = 2; for (let i = 0; i < 12; i++) { const x = w * (0.1 + R() * 0.7); c.beginPath(); c.moveTo(x, h * (0.45 + R() * 0.3)); c.lineTo(x + w * (0.05 + R() * 0.1), h * (0.45 + R() * 0.3)); c.stroke(); }
  const ex = P.dir > 0 ? w * 0.9 : w * 0.1; c.fillStyle = '#d9b98a'; c.beginPath(); c.ellipse(ex, h * 0.61, h * 0.14, h * 0.31, 0, 0, TAU); c.fill();
  c.strokeStyle = '#a07a4e'; c.lineWidth = 1.5; for (let i = 1; i < 4; i++) { c.beginPath(); c.ellipse(ex, h * 0.61, h * 0.14 * i / 4, h * 0.31 * i / 4, 0, 0, TAU); c.stroke(); }
  const top = o.snow ? P.snow[2] : P.moss; for (let i = 0; i < 9; i++) blob(c, w * (0.12 + R() * 0.7), h * 0.3, w * 0.07, h * 0.09, R, i % 3 ? top : lighten(top, 0.15), 0, 0.3);
  finish(c, w, h, P, 0.7);
}
export function sign(c, w, h, P, R, o = {}) {
  c.fillStyle = '#5a3e2a'; c.fillRect(w * 0.44, h * 0.12, w * 0.1, h * 0.88);
  c.fillStyle = '#8a6240'; c.beginPath(); c.moveTo(w * 0.1, h * 0.16); c.lineTo(w * 0.78, h * 0.14); c.lineTo(w * 0.96, h * 0.25); c.lineTo(w * 0.78, h * 0.37); c.lineTo(w * 0.12, h * 0.36); c.fill();
  c.strokeStyle = '#3a2618'; c.lineWidth = 3; c.lineCap = 'round'; c.beginPath(); c.moveTo(w * 0.24, h * 0.26); c.lineTo(w * 0.62, h * 0.255); c.moveTo(w * 0.56, h * 0.21); c.lineTo(w * 0.64, h * 0.255); c.lineTo(w * 0.56, h * 0.3); c.stroke();
  if (o.snow) { blob(c, w * 0.5, h * 0.14, w * 0.4, h * 0.035, R, P.snow[2]); }
  finish(c, w, h, P, 0.8);
}
export function cairn(c, w, h, P, R, o = {}) {
  let y = h; for (let i = 0; i < 5; i++) { const sw = w * (0.42 - i * 0.07), sh = h * (0.24 - i * 0.025); blob(c, w * 0.5 + (R() - 0.5) * w * 0.1, y - sh * 0.5, sw, sh * 0.55, R, mix(P.rock[0], P.rock[2], 0.3 + R() * 0.6), 0, 0.12); if (o.snow) blob(c, w * 0.5, y - sh * 0.92, sw * 0.8, sh * 0.16, R, P.snow[2], 0, 0.2); y -= sh * 0.86; }
  finish(c, w, h, P, 0.9);
}
export function fence(c, w, h, P, R) {
  const wd = ['#6b4a32', '#8c6644', '#a57c56'];
  for (let i = 0; i < 4; i++) { const x = w * (0.04 + i * 0.3); c.fillStyle = wd[i % 2]; c.save(); c.translate(x, h); c.rotate((R() - 0.5) * 0.12); c.fillRect(0, -h * (0.85 + R() * 0.12), w * 0.035, h); c.restore(); }
  for (const y of [0.28, 0.58]) { c.fillStyle = wd[1]; c.beginPath(); c.moveTo(0, h * y + R() * 4); c.lineTo(w, h * y + R() * 6); c.lineTo(w, h * (y + 0.09)); c.lineTo(0, h * (y + 0.1)); c.fill(); c.fillStyle = wd[2]; c.fillRect(0, h * y + 2, w, 3); }
  finish(c, w, h, P, 0.8);
}
export function bridge(c, w, h, P, R) {
  const wd = ['#4f3828', '#7a5a3e', '#9c7a56'];
  for (let i = 0; i < 5; i++) { const x = w * (0.03 + i * 0.235); c.fillStyle = wd[0]; c.fillRect(x - 5, h * 0.05, 10, h * 0.95); c.fillStyle = wd[2]; c.fillRect(x + (P.dir > 0 ? 2 : -5), h * 0.05, 3, h * 0.6); }
  c.fillStyle = wd[1]; c.beginPath(); c.moveTo(0, h * 0.62); c.quadraticCurveTo(w * 0.5, h * 0.5, w, h * 0.62); c.lineTo(w, h * 0.76); c.quadraticCurveTo(w * 0.5, h * 0.64, 0, h * 0.76); c.fill();
  c.strokeStyle = wd[0]; c.lineWidth = 2; for (let i = 1; i < 24; i++) { const x = w * i / 24; c.beginPath(); c.moveTo(x, h * 0.5); c.lineTo(x, h * 0.8); c.stroke(); }
  c.save(); c.globalCompositeOperation = 'destination-in'; c.beginPath(); c.rect(0, 0, w, h * 0.5); for (let i = 0; i < 5; i++) c.rect(w * (0.03 + i * 0.235) - 5, 0, 10, h); c.moveTo(0, h * 0.62); c.quadraticCurveTo(w * 0.5, h * 0.5, w, h * 0.62); c.lineTo(w, h * 0.76); c.quadraticCurveTo(w * 0.5, h * 0.64, 0, h * 0.76); c.fill(); c.restore();
  c.strokeStyle = wd[1]; c.lineWidth = 6; c.beginPath(); c.moveTo(0, h * 0.14); c.quadraticCurveTo(w * 0.5, h * 0.02, w, h * 0.14); c.stroke();
  c.strokeStyle = wd[2]; c.lineWidth = 2; c.beginPath(); c.moveTo(0, h * 0.12); c.quadraticCurveTo(w * 0.5, 0, w, h * 0.12); c.stroke();
  finish(c, w, h, P, 0.8);
}
export function dock(c, w, h, P, R) {
  const wd = ['#4a3526', '#7b5c40', '#a3835c'];
  for (let i = 0; i < 6; i++) { const x = w * (0.04 + i * 0.184); c.fillStyle = wd[0]; c.fillRect(x - 6, h * 0.2, 12, h * 0.8); c.fillStyle = wd[1]; c.fillRect(x + (P.dir > 0 ? 2 : -6), h * 0.2, 4, h * 0.8); }
  c.fillStyle = wd[1]; c.fillRect(0, h * 0.24, w, h * 0.16); c.fillStyle = wd[2]; c.fillRect(0, h * 0.24, w, h * 0.05);
  c.strokeStyle = wd[0]; c.lineWidth = 2; for (let i = 1; i < 30; i++) { const x = w * i / 30; c.beginPath(); c.moveTo(x, h * 0.24); c.lineTo(x, h * 0.4); c.stroke(); }
  finish(c, w, h, P, 0.8);
}
export function lampPost(c, w, h, P, R) {
  c.fillStyle = '#3d2b1f'; c.fillRect(w * 0.42, h * 0.1, w * 0.1, h * 0.9); c.fillRect(w * 0.42, h * 0.1, w * 0.4, h * 0.03);
  c.strokeStyle = '#2a2a2a'; c.lineWidth = 2; c.beginPath(); c.moveTo(w * 0.74, h * 0.12); c.lineTo(w * 0.74, h * 0.2); c.stroke();
  c.fillStyle = '#2a2622'; c.beginPath(); c.roundRect(w * 0.62, h * 0.2, w * 0.24, h * 0.16, 4); c.fill();
  c.fillStyle = '#ffd98a'; c.beginPath(); c.roundRect(w * 0.66, h * 0.22, w * 0.16, h * 0.12, 3); c.fill();
  c.fillStyle = '#fff6d8'; c.beginPath(); c.ellipse(w * 0.74, h * 0.29, w * 0.04, h * 0.035, 0, 0, TAU); c.fill();
}
export function paperLantern(c, w, h, col = '#ffb45a') {
  const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, lighten(col, 0.5)); g.addColorStop(0.5, col); g.addColorStop(1, darken(col, 0.25));
  c.fillStyle = g; c.beginPath(); c.roundRect(w * 0.14, h * 0.12, w * 0.72, h * 0.72, w * 0.24); c.fill();
  c.fillStyle = '#fff3cf'; c.beginPath(); c.ellipse(w * 0.5, h * 0.52, w * 0.16, h * 0.2, 0, 0, TAU); c.fill();
  c.fillStyle = '#4a3020'; c.fillRect(w * 0.08, h * 0.82, w * 0.84, h * 0.1);
}
export function windmill(c, w, h, P, R) {
  c.fillStyle = '#e9dfc9'; c.beginPath(); c.moveTo(w * 0.3, h); c.lineTo(w * 0.38, h * 0.24); c.lineTo(w * 0.62, h * 0.24); c.lineTo(w * 0.7, h); c.fill();
  c.fillStyle = 'rgba(120,100,80,0.25)'; for (let i = 0; i < 40; i++) c.fillRect(w * (0.33 + R() * 0.32), h * (0.28 + R() * 0.7), 10 + R() * 14, 4);
  c.fillStyle = '#7c4a35'; c.beginPath(); c.moveTo(w * 0.34, h * 0.26); c.quadraticCurveTo(w * 0.5, h * 0.04, w * 0.66, h * 0.26); c.fill();
  c.fillStyle = '#4b3628'; c.beginPath(); c.roundRect(w * 0.45, h * 0.84, w * 0.1, h * 0.16, [w * 0.05, w * 0.05, 0, 0]); c.fill();
  c.fillStyle = '#3d4a5a'; c.fillRect(w * 0.47, h * 0.42, w * 0.06, h * 0.07); c.fillRect(w * 0.47, h * 0.62, w * 0.06, h * 0.07);
  c.fillStyle = '#8a6a4c'; c.fillRect(w * 0.3, h * 0.55, w * 0.4, h * 0.015);
  finish(c, w, h, P, 0.8);
}
export function windmillSails(c, w, h, P, R) {
  c.translate(w / 2, h / 2);
  for (let i = 0; i < 4; i++) {
    c.save(); c.rotate(i * Math.PI / 2 + 0.2);
    c.fillStyle = '#5a4030'; c.fillRect(-2.5, -h * 0.48, 5, h * 0.48);
    c.fillStyle = 'rgba(240,232,214,0.92)'; c.fillRect(3, -h * 0.47, w * 0.1, h * 0.36);
    c.strokeStyle = '#6a4c38'; c.lineWidth = 1.5; for (let j = 0; j <= 6; j++) { const y = -h * 0.47 + h * 0.36 * j / 6; c.beginPath(); c.moveTo(3, y); c.lineTo(3 + w * 0.1, y); c.stroke(); }
    c.strokeRect(3, -h * 0.47, w * 0.1, h * 0.36);
    c.restore();
  }
  c.fillStyle = '#3e2c20'; c.beginPath(); c.arc(0, 0, w * 0.03, 0, TAU); c.fill();
}
export function cabin(c, w, h, P, R) {
  const wall = ['#4a3324', '#6a4a34', '#84603f'];
  c.fillStyle = wall[1]; c.fillRect(w * 0.12, h * 0.48, w * 0.72, h * 0.5);
  for (let i = 0; i < 8; i++) { c.fillStyle = i % 2 ? wall[0] : wall[2]; c.globalAlpha = 0.45; c.fillRect(w * 0.12, h * (0.48 + i * 0.0625), w * 0.72, h * 0.012); c.globalAlpha = 1; }
  c.fillStyle = '#5a4030'; c.fillRect(w * 0.66, h * 0.1, w * 0.09, h * 0.3);
  c.fillStyle = '#3a2a22'; c.beginPath(); c.moveTo(w * 0.04, h * 0.52); c.lineTo(w * 0.48, h * 0.16); c.lineTo(w * 0.92, h * 0.52); c.lineTo(w * 0.84, h * 0.52); c.lineTo(w * 0.48, h * 0.24); c.lineTo(w * 0.12, h * 0.52); c.fill();
  c.fillStyle = wall[1]; c.beginPath(); c.moveTo(w * 0.14, h * 0.5); c.lineTo(w * 0.48, h * 0.24); c.lineTo(w * 0.82, h * 0.5); c.fill();
  // snow on roof
  c.fillStyle = P.snow[2]; c.beginPath(); c.moveTo(w * 0.02, h * 0.53); c.quadraticCurveTo(w * 0.25, h * 0.3, w * 0.48, h * 0.1); c.quadraticCurveTo(w * 0.72, h * 0.3, w * 0.95, h * 0.53); c.quadraticCurveTo(w * 0.9, h * 0.56, w * 0.86, h * 0.5); c.lineTo(w * 0.48, h * 0.2); c.lineTo(w * 0.1, h * 0.5); c.quadraticCurveTo(w * 0.06, h * 0.56, w * 0.02, h * 0.53); c.fill();
  c.fillStyle = P.snow[1]; c.beginPath(); c.moveTo(w * 0.02, h * 0.53); c.quadraticCurveTo(w * 0.25, h * 0.3, w * 0.48, h * 0.1); c.lineTo(w * 0.48, h * 0.2); c.lineTo(w * 0.1, h * 0.5); c.quadraticCurveTo(w * 0.06, h * 0.56, w * 0.02, h * 0.53); if (P.dir > 0) c.fill();
  blob(c, w * 0.705, h * 0.1, w * 0.07, h * 0.03, R, P.snow[2]);
  c.fillStyle = '#35241a'; c.beginPath(); c.roundRect(w * 0.24, h * 0.66, w * 0.13, h * 0.32, 3); c.fill();
  c.fillStyle = '#ffcf7a'; c.fillRect(w * 0.5, h * 0.62, w * 0.2, h * 0.17); c.fillStyle = '#fff1c4'; c.fillRect(w * 0.53, h * 0.65, w * 0.14, h * 0.11);
  c.strokeStyle = '#35241a'; c.lineWidth = 4; c.strokeRect(w * 0.5, h * 0.62, w * 0.2, h * 0.17); c.beginPath(); c.moveTo(w * 0.6, h * 0.62); c.lineTo(w * 0.6, h * 0.79); c.moveTo(w * 0.5, h * 0.705); c.lineTo(w * 0.7, h * 0.705); c.stroke();
  blob(c, w * 0.6, h * 0.795, w * 0.12, h * 0.018, R, P.snow[2]);
  blob(c, w * 0.48, h * 0.985, w * 0.46, h * 0.03, R, P.snow[2]);
}
export function flags(c, w, h, P, R) {
  const cols = ['#d9483b', '#f0b43c', '#3f8f6b', '#3b6fb5', '#f2ece0'];
  const yAt = (u) => h * (0.12 + Math.sin(u * Math.PI) * 0.34);
  c.strokeStyle = '#3a3030'; c.lineWidth = 1.5; c.beginPath(); for (let i = 0; i <= 20; i++) { const u = i / 20; c.lineTo(w * u, yAt(u)); } c.stroke();
  for (let i = 0; i < 16; i++) { const u = (i + 0.5) / 16, x = w * u, y = yAt(u); c.fillStyle = cols[i % 5]; c.beginPath(); c.moveTo(x - w * 0.024, y); c.lineTo(x + w * 0.024, y + 1); c.lineTo(x + w * 0.02 + (R() - 0.5) * 4, y + h * 0.36); c.lineTo(x - w * 0.02, y + h * 0.33); c.fill(); }
  finish(c, w, h, P, 0.5, 0.5);
}
export function cactus(c, w, h, P, R, o = {}) {
  const cols = o.cols || ['#2f5a48', '#47806a', '#79b08a'], cx = w * 0.5, cw = w * 0.11;
  const col = (x, y0, y1, r) => { c.fillStyle = cols[1]; c.beginPath(); c.roundRect(x - r, y1, r * 2, y0 - y1 + r, r); c.fill(); c.fillStyle = cols[0]; c.beginPath(); c.roundRect(P.dir > 0 ? x - r : x + r * 0.2, y1, r * 0.8, y0 - y1 + r, r * 0.6); c.fill(); c.fillStyle = cols[2]; c.beginPath(); c.roundRect(P.dir > 0 ? x + r * 0.45 : x - r * 0.8, y1 + r * 0.4, r * 0.35, y0 - y1, r * 0.2); c.fill(); c.strokeStyle = rgba(cols[0], 0.5); c.lineWidth = 1.2; for (const k of [-0.35, 0.1]) { c.beginPath(); c.moveTo(x + r * k, y1 + r * 0.5); c.lineTo(x + r * k, y0); c.stroke(); } };
  const arm = (s, y, len, up) => { const r = cw * 0.72, x1 = cx + s * (cw + len); c.fillStyle = cols[1]; c.beginPath(); c.roundRect(Math.min(cx, x1) - r * 0.2, y - r, Math.abs(x1 - cx) + r * 0.4, r * 2, r); c.fill(); col(x1, y, y - up, r); };
  if (R() < 0.9) arm(-1, h * (0.5 + R() * 0.15), w * (0.12 + R() * 0.08), h * (0.16 + R() * 0.14));
  if (R() < 0.8) arm(1, h * (0.4 + R() * 0.15), w * (0.12 + R() * 0.08), h * (0.14 + R() * 0.16));
  col(cx, h, h * 0.08, cw);
  blob(c, cx, h * 0.07, cw * 0.4, cw * 0.3, R, '#f3d9e0');
  finish(c, w, h, P, 0.6);
}
export function yucca(c, w, h, P, R, o = {}) {
  const cols = o.cols || ['#4d6a52', '#6f8f6a', '#a3b98c'];
  if (o.stalk) { strokeTaper(c, w * 0.5, h * 0.8, w * 0.5, h * 0.4, w * 0.52, h * 0.05, w * 0.03, cols[1]); for (let i = 0; i < 26; i++) blob(c, w * (0.52 + (R() - 0.5) * 0.14), h * (0.04 + R() * 0.3), w * 0.03, w * 0.025, R, i % 2 ? '#f4ecd6' : '#e2d5b4'); }
  for (let i = 0; i < 26; i++) { const a = lerp(-1.4, 1.4, R()), len = h * (0.3 + R() * 0.22) * (o.stalk ? 1 : 1.6); strokeTaper(c, w * 0.5, h, w * 0.5 + Math.sin(a) * len * 0.5, h - Math.cos(a) * len * 0.6, w * 0.5 + Math.sin(a) * len, h - Math.cos(a) * len + Math.abs(a) * len * 0.12, w * 0.05, cols[(R() * 3) | 0]); }
  finish(c, w, h, P, 0.5);
}
export function tumbleweed(c, w, h, P, R) {
  c.strokeStyle = '#b08b5a'; c.lineCap = 'round';
  for (let i = 0; i < 90; i++) { const a = R() * TAU, r = w * 0.44 * Math.sqrt(R()), a2 = a + (R() - 0.5) * 2.4, r2 = w * 0.44 * Math.sqrt(R()); c.strokeStyle = i % 3 ? '#a6835a' : '#6e5236'; c.lineWidth = 1 + R() * 1.6; c.beginPath(); c.moveTo(w / 2 + Math.cos(a) * r, h / 2 + Math.sin(a) * r); c.quadraticCurveTo(w / 2 + (R() - 0.5) * w * 0.4, h / 2 + (R() - 0.5) * h * 0.4, w / 2 + Math.cos(a2) * r2, h / 2 + Math.sin(a2) * r2); c.stroke(); }
}
export function canoe(c, w, h, P, R) {
  const wd = ['#5d2f22', '#a8492f', '#d98a52'];
  const hull = () => { c.beginPath(); c.moveTo(w * 0.005, h * 0.12); c.quadraticCurveTo(w * 0.05, h * 0.36, w * 0.14, h * 0.36); c.lineTo(w * 0.86, h * 0.36); c.quadraticCurveTo(w * 0.95, h * 0.36, w * 0.995, h * 0.08); c.quadraticCurveTo(w * 0.95, h * 0.98, w * 0.8, h * 0.98); c.lineTo(w * 0.2, h * 0.98); c.quadraticCurveTo(w * 0.05, h * 0.98, w * 0.005, h * 0.12); c.closePath(); };
  hull(); c.fillStyle = wd[1]; c.fill();
  c.save(); hull(); c.clip();
  c.fillStyle = wd[0]; c.fillRect(0, h * 0.7, w, h * 0.3);
  c.fillStyle = '#efe6d2'; c.fillRect(0, h * 0.36, w, h * 0.1);
  c.strokeStyle = rgba(wd[0], 0.45); c.lineWidth = 1.5; for (let i = 1; i < 16; i++) { c.beginPath(); c.moveTo(w * i / 16, h * 0.3); c.lineTo(w * i / 16 + (i - 8) * 1.5, h); c.stroke(); }
  c.restore();
  c.strokeStyle = wd[2]; c.lineWidth = 3; c.beginPath(); c.moveTo(w * 0.02, h * 0.16); c.quadraticCurveTo(w * 0.06, h * 0.36, w * 0.14, h * 0.36); c.lineTo(w * 0.86, h * 0.36); c.quadraticCurveTo(w * 0.94, h * 0.36, w * 0.985, h * 0.12); c.stroke();
  finish(c, w, h, P, 0.7, 0.8);
}
export function gear(c, w, h, P, R) {
  blob(c, w * 0.5, h * 0.62, w * 0.42, h * 0.36, R, '#4c6a58', 0, 0.1); blob(c, w * 0.32, h * 0.36, w * 0.24, h * 0.2, R, '#b9553a', 0, 0.08);
  c.strokeStyle = '#2c3a32'; c.lineWidth = 2; c.beginPath(); c.moveTo(w * 0.3, h * 0.4); c.lineTo(w * 0.34, h * 0.92); c.moveTo(w * 0.62, h * 0.3); c.lineTo(w * 0.66, h * 0.94); c.stroke();
  finish(c, w, h, P, 0.6);
}

// ------------------------------------------------------------------ animals
export function sheep(c, w, h, P, R) {
  c.fillStyle = '#2c2622'; for (const x of [0.3, 0.38, 0.62, 0.7]) c.fillRect(w * x, h * 0.6, w * 0.045, h * 0.38);
  for (let i = 0; i < 16; i++) blob(c, w * (0.3 + R() * 0.42), h * (0.34 + R() * 0.26), w * 0.13, h * 0.15, R, i % 3 ? '#efe7d6' : '#d9cfbb');
  blob(c, w * 0.8, h * 0.42, w * 0.1, h * 0.12, R, '#2c2622', 0.4, 0.1); blob(c, w * 0.74, h * 0.3, w * 0.05, h * 0.035, R, '#2c2622', -0.6, 0.1);
  for (let i = 0; i < 5; i++) blob(c, w * (0.68 + R() * 0.1), h * (0.25 + R() * 0.08), w * 0.05, h * 0.06, R, '#f4eddd');
  finish(c, w, h, P, 0.5, 0.6);
}
export function deer(c, w, h, P, R, o = {}) {
  const col = o.col || '#6b4a34', d = darken(col, 0.3), up = o.up;
  c.fillStyle = d; for (const [x, k] of [[0.26, -0.02], [0.33, 0.02], [0.6, -0.02], [0.66, 0.03]]) { c.beginPath(); c.moveTo(w * x, h * 0.55); c.lineTo(w * (x + 0.035), h * 0.55); c.lineTo(w * (x + 0.02 + k), h * 0.98); c.lineTo(w * (x + 0.002 + k), h * 0.98); c.fill(); }
  blob(c, w * 0.46, h * 0.47, w * 0.26, h * 0.15, R, col, 0, 0.08); blob(c, w * 0.26, h * 0.44, w * 0.1, h * 0.14, R, col, 0, 0.08);
  blob(c, w * 0.46, h * 0.55, w * 0.2, h * 0.06, R, lighten(col, 0.25), 0, 0.1);
  const hx = up ? w * 0.84 : w * 0.88, hy = up ? h * 0.16 : h * 0.72;
  c.fillStyle = col; c.beginPath(); c.moveTo(w * 0.62, h * 0.36); c.lineTo(w * 0.72, h * 0.5); c.lineTo(hx + w * 0.01, hy + h * 0.05); c.lineTo(hx - w * 0.06, hy - h * 0.02); c.fill();
  blob(c, hx, hy, w * 0.07, h * 0.055, R, col, up ? 0.3 : 1.1, 0.08); blob(c, hx + (up ? w * 0.06 : w * 0.03), hy + (up ? h * 0.02 : h * 0.07), w * 0.035, h * 0.03, R, d, 0, 0.1);
  blob(c, hx - w * 0.05, hy - h * 0.06, w * 0.018, h * 0.05, R, col, -0.5, 0.1);
  if (o.antler) { c.strokeStyle = '#d8c7a6'; c.lineWidth = 2.5; c.lineCap = 'round'; const ax = hx - w * 0.02, ay = hy - h * 0.05; c.beginPath(); c.moveTo(ax, ay); c.quadraticCurveTo(ax - w * 0.06, ay - h * 0.12, ax + w * 0.02, ay - h * 0.2); c.moveTo(ax - w * 0.025, ay - h * 0.08); c.lineTo(ax - w * 0.07, ay - h * 0.14); c.moveTo(ax - w * 0.02, ay - h * 0.14); c.lineTo(ax - w * 0.06, ay - h * 0.2); c.stroke(); }
  blob(c, w * 0.19, h * 0.4, w * 0.03, h * 0.04, R, '#f2ead8');
  finish(c, w, h, P, 0.4, 0.8);
}
export function heron(c, w, h, P, R, pose) {
  const col = '#8fa0ad', d = '#5a6a78', l = '#e8edf0';
  if (pose === 'stand') {
    c.strokeStyle = '#6a5a3a'; c.lineWidth = 2.5; c.beginPath(); c.moveTo(w * 0.44, h * 0.6); c.lineTo(w * 0.43, h * 0.99); c.moveTo(w * 0.52, h * 0.6); c.lineTo(w * 0.55, h * 0.99); c.stroke();
    blob(c, w * 0.46, h * 0.5, w * 0.2, h * 0.13, R, col, -0.35, 0.08); blob(c, w * 0.34, h * 0.56, w * 0.14, h * 0.06, R, d, -0.5, 0.08);
    c.strokeStyle = l; c.lineWidth = w * 0.05; c.lineCap = 'round'; c.beginPath(); c.moveTo(w * 0.58, h * 0.44); c.bezierCurveTo(w * 0.74, h * 0.38, w * 0.5, h * 0.24, w * 0.66, h * 0.14); c.stroke();
    blob(c, w * 0.68, h * 0.12, w * 0.055, h * 0.035, R, l); c.fillStyle = '#e0a53a'; c.beginPath(); c.moveTo(w * 0.72, h * 0.105); c.lineTo(w * 0.96, h * 0.14); c.lineTo(w * 0.72, h * 0.14); c.fill();
    c.strokeStyle = '#2a3440'; c.lineWidth = 2; c.beginPath(); c.moveTo(w * 0.69, h * 0.1); c.lineTo(w * 0.56, h * 0.07); c.stroke();
  } else {
    const upw = pose === 'up';
    c.strokeStyle = '#6a5a3a'; c.lineWidth = 2; c.beginPath(); c.moveTo(w * 0.3, h * 0.52); c.lineTo(w * 0.04, h * 0.6); c.stroke();
    c.fillStyle = d; c.beginPath(); c.moveTo(w * 0.36, h * 0.5); c.quadraticCurveTo(w * 0.4, h * (upw ? 0.0 : 0.75), w * 0.56, h * (upw ? 0.04 : 0.96)); c.quadraticCurveTo(w * 0.58, h * (upw ? 0.3 : 0.7), w * 0.6, h * 0.5); c.fill();
    c.fillStyle = col; c.beginPath(); c.moveTo(w * 0.4, h * 0.5); c.quadraticCurveTo(w * 0.46, h * (upw ? 0.14 : 0.7), w * 0.57, h * (upw ? 0.1 : 0.9)); c.quadraticCurveTo(w * 0.57, h * (upw ? 0.34 : 0.66), w * 0.6, h * 0.5); c.fill();
    blob(c, w * 0.46, h * 0.52, w * 0.18, h * 0.07, R, col, 0, 0.06);
    c.strokeStyle = l; c.lineWidth = w * 0.035; c.lineCap = 'round'; c.beginPath(); c.moveTo(w * 0.62, h * 0.5); c.bezierCurveTo(w * 0.7, h * 0.4, w * 0.72, h * 0.56, w * 0.8, h * 0.46); c.stroke();
    c.fillStyle = '#e0a53a'; c.beginPath(); c.moveTo(w * 0.81, h * 0.43); c.lineTo(w * 0.98, h * 0.47); c.lineTo(w * 0.81, h * 0.49); c.fill();
  }
  finish(c, w, h, P, 0.3, 0.6);
}

// ------------------------------------------------------------------ more set pieces
// a cliff wall: ledges, cracks, moss on every shelf
export function cliff(c, w, h, P, R, o = {}) {
  const cols = o.cols || P.rock, N = 60, top = [];
  let y = h * (0.1 + R() * 0.06);
  for (let i = 0; i <= N; i++) { const u = i / N; if (R() < 0.16) y += (R() - 0.5) * h * 0.09; const e = Math.min(1, Math.min(u, 1 - u) * (o.edge || 5)); top.push(h - (h - Math.max(h * 0.03, y + Math.sin(u * 9 + 2) * h * 0.012)) * (o.slope ? Math.pow(e, 0.6) : (e > 0.25 ? 1 : 0.55 + e * 1.8))); }
  const body = () => { c.beginPath(); c.moveTo(0, h + 2); for (let i = 0; i <= N; i++) c.lineTo(i / N * w, top[i]); c.lineTo(w, h + 2); c.closePath(); };
  body(); const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, cols[2]); g.addColorStop(0.35, cols[1]); g.addColorStop(1, mix(cols[1], cols[0], 0.6)); c.fillStyle = g; c.fill();
  c.save(); body(); c.clip();
  // vertical columns of rock, each with its own tone and shaded side
  let x = 0;
  while (x < w) {
    const cw = w * (0.03 + R() * 0.07), dk = R();
    const ck = o.band ? 0.45 : 1;
    c.fillStyle = rgba(dk < 0.5 ? cols[0] : cols[2], (0.1 + R() * 0.22) * ck); c.fillRect(x, 0, cw, h);
    c.fillStyle = rgba(cols[0], (0.3 + R() * 0.25) * ck); c.fillRect(P.dir > 0 ? x : x + cw * 0.7, 0, cw * 0.3, h);
    c.fillStyle = rgba(lighten(cols[2], 0.15), 0.14 + R() * 0.14); c.fillRect(P.dir > 0 ? x + cw * 0.78 : x, 0, cw * 0.14, h);
    x += cw;
  }
  // ledges
  for (let i = 0; i < 16; i++) {
    const ly = h * (0.12 + R() * 0.84), lx = w * R(), lw = w * (0.08 + R() * 0.26);
    c.fillStyle = rgba(cols[0], 0.5); c.fillRect(lx, ly, lw, h * (0.012 + R() * 0.02));
    c.fillStyle = rgba(lighten(cols[2], 0.2), 0.5); c.fillRect(lx, ly - h * 0.006, lw, h * 0.006);
    if (o.moss) for (let k = 0; k < lw / 14; k++) blob(c, lx + R() * lw, ly - h * 0.006, 9 + R() * 12, 4 + R() * 6, R, R() < 0.5 ? o.moss : lighten(o.moss, 0.18), 0, 0.3);
  }
  if (o.band) strata(c, w, h, cols, o.band, R, 9);
  c.strokeStyle = rgba(darken(cols[0], 0.3), 0.5); c.lineWidth = 2;
  for (let i = 0; i < 40; i++) { const cx = w * R(), cy = h * R(); c.beginPath(); c.moveTo(cx, cy); c.lineTo(cx + (R() - 0.5) * 12, cy + h * (0.04 + R() * 0.14)); c.stroke(); }
  sideShade(c, w, h, P, cols, 0.35);
  c.restore();
  // growth along the top
  if (o.moss) for (let i = 0; i <= N; i += 1) if (R() < 0.8) blob(c, i / N * w, top[i] + 3, 12 + R() * 18, 5 + R() * 8, R, R() < 0.5 ? o.moss : darken(o.moss, 0.2), 0, 0.3);
  if (o.snow) for (let i = 0; i <= N; i++) blob(c, i / N * w, top[i] + 3, 16 + R() * 16, 6 + R() * 6, R, i % 3 ? P.snow[2] : P.snow[1], 0, 0.25);
  finish(c, w, h, P, 0.9, 0.5);
  if (o.fade) { c.save(); c.globalCompositeOperation = 'destination-out'; const f = c.createLinearGradient(0, h * (1 - o.fade), 0, h); f.addColorStop(0, 'rgba(0,0,0,0)'); f.addColorStop(1, 'rgba(0,0,0,1)'); c.fillStyle = f; c.fillRect(0, 0, w, h); c.restore(); }
}
export function bird(c, w, h, col, up) {
  c.fillStyle = col;
  c.beginPath(); c.ellipse(w * 0.5, h * 0.55, w * 0.2, h * 0.1, -0.1, 0, TAU); c.fill();
  c.beginPath(); c.moveTo(w * 0.66, h * 0.52); c.lineTo(w * 0.86, h * 0.5); c.lineTo(w * 0.68, h * 0.6); c.fill();
  c.beginPath(); c.moveTo(w * 0.3, h * 0.55); c.lineTo(w * 0.1, h * 0.6); c.lineTo(w * 0.34, h * 0.6); c.fill();
  const y = up ? h * 0.08 : h * 0.95;
  c.beginPath(); c.moveTo(w * 0.42, h * 0.52); c.quadraticCurveTo(w * 0.3, (y + h * 0.5) / 2, w * 0.36, y); c.quadraticCurveTo(w * 0.56, (y + h * 0.5) / 2, w * 0.62, h * 0.54); c.fill();
}
export function coyote(c, w, h, col) {
  c.fillStyle = col;
  c.beginPath(); c.moveTo(w * 0.2, h); c.lineTo(w * 0.18, h * 0.62); c.quadraticCurveTo(w * 0.2, h * 0.42, w * 0.42, h * 0.4); c.lineTo(w * 0.5, h * 0.28); c.lineTo(w * 0.62, h * 0.04); c.lineTo(w * 0.7, h * 0.1); c.lineTo(w * 0.62, h * 0.22); c.lineTo(w * 0.66, h * 0.3); c.lineTo(w * 0.6, h * 0.5); c.lineTo(w * 0.62, h); c.lineTo(w * 0.53, h); c.lineTo(w * 0.5, h * 0.66); c.lineTo(w * 0.36, h * 0.72); c.lineTo(w * 0.34, h); c.closePath(); c.fill();
  c.beginPath(); c.moveTo(w * 0.52, h * 0.24); c.lineTo(w * 0.46, h * 0.12); c.lineTo(w * 0.57, h * 0.18); c.fill();
  c.beginPath(); c.moveTo(w * 0.2, h * 0.66); c.quadraticCurveTo(w * 0.02, h * 0.8, w * 0.1, h * 0.98); c.lineTo(w * 0.2, h * 0.84); c.fill();
}
export function balloon(c, w, h, cols, R) {
  const cx = w * 0.5, cy = h * 0.36, rx = w * 0.44, ry = h * 0.34;
  c.save(); c.beginPath(); c.moveTo(cx - rx, cy); c.bezierCurveTo(cx - rx, cy - ry * 1.3, cx + rx, cy - ry * 1.3, cx + rx, cy); c.bezierCurveTo(cx + rx * 0.9, cy + ry * 0.9, cx + rx * 0.25, cy + ry * 1.1, cx + rx * 0.16, cy + ry * 1.25); c.lineTo(cx - rx * 0.16, cy + ry * 1.25); c.bezierCurveTo(cx - rx * 0.25, cy + ry * 1.1, cx - rx * 0.9, cy + ry * 0.9, cx - rx, cy); c.closePath(); c.clip();
  const n = 8; for (let i = 0; i < n; i++) { c.fillStyle = cols[i % cols.length]; const a0 = -1 + i * 2 / n, a1 = -1 + (i + 1) * 2 / n; c.beginPath(); c.moveTo(cx + Math.sin(a0 * 1.5) * rx * 1.05, cy - ry * 1.4); c.quadraticCurveTo(cx + a0 * rx * 1.25, cy, cx + a0 * rx * 0.2, cy + ry * 1.3); c.lineTo(cx + a1 * rx * 0.2, cy + ry * 1.3); c.quadraticCurveTo(cx + a1 * rx * 1.25, cy, cx + Math.sin(a1 * 1.5) * rx * 1.05, cy - ry * 1.4); c.fill(); }
  const g = c.createLinearGradient(0, 0, w, 0); g.addColorStop(0, 'rgba(20,30,60,0.4)'); g.addColorStop(0.55, 'rgba(255,255,255,0)'); g.addColorStop(1, 'rgba(255,240,200,0.35)'); c.fillStyle = g; c.fillRect(0, 0, w, h);
  c.restore();
  c.strokeStyle = '#4a3a30'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(cx - rx * 0.14, cy + ry * 1.25); c.lineTo(cx - w * 0.06, h * 0.9); c.moveTo(cx + rx * 0.14, cy + ry * 1.25); c.lineTo(cx + w * 0.06, h * 0.9); c.stroke();
  c.fillStyle = '#7a5a3e'; c.fillRect(cx - w * 0.07, h * 0.9, w * 0.14, h * 0.08);
}
export function rainbow(c, w, h) {
  const cols = ['255,80,80', '255,170,70', '255,240,110', '110,230,130', '90,170,255', '160,110,240'];
  for (let i = 0; i < 6; i++) { c.strokeStyle = `rgba(${cols[i]},0.5)`; c.lineWidth = w * 0.02; c.beginPath(); c.arc(w * 0.5, h, w * (0.46 - i * 0.018), Math.PI, TAU); c.stroke(); }
  c.globalCompositeOperation = 'destination-in'; const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(0, 0, w, h);
}
export function softDot(c, w, h, col, a = 1) { const g = c.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2); g.addColorStop(0, rgba(col, a)); g.addColorStop(0.5, rgba(col, a * 0.6)); g.addColorStop(1, rgba(col, 0)); c.fillStyle = g; c.fillRect(0, 0, w, h); }
export function petal(c, w, h, col) { c.fillStyle = col; c.beginPath(); c.ellipse(w / 2, h / 2, w * 0.42, h * 0.24, 0.4, 0, TAU); c.fill(); c.fillStyle = lighten(col, 0.3); c.beginPath(); c.ellipse(w * 0.56, h * 0.44, w * 0.2, h * 0.09, 0.4, 0, TAU); c.fill(); }
