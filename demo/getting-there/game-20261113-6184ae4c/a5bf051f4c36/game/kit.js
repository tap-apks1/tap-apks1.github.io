// Shared scene-building helpers for the chapters.
import * as PT from './paint.js';
const { v3 } = PT;
// a ridge with a row of sprites standing along its crest
export function band(W, z, fn, top, bot, fog, names, gap, hr, extra = {}, sc = {}) {
  W.ridge({ z, fn, top: v3(top), bot: v3(bot), gradH: 14, fog, mist: 0.5, mistH: 12 + (-z) * 0.08, grain: 0.1, ns: 0.02, ...extra });
  const L = W.layer(z + 0.5, { fog, cap: sc.cap || 900 });
  if (names && names.length) { const [a, b] = W.span(z); W.scatter(L, names, a, b, gap, hr, fn, { sink: 0.04, vary: 0.2, sway: 0.004, ...sc }); }
  return L;
}
export function fogs(W, z, y, a, n, o = {}) {
  const R = W.R, L = W.layer(z, { fog: 1, cap: 80 }); const [x0, x1] = W.span(z);
  for (let i = 0; i < n; i++) { const x = x0 + (x1 - x0) * (i + R()) / n, h = (9 + R() * 8) * (1 + -z * 0.004) * (o.size || 1); L.put('fog' + (i % 3), x, y - h * 0.4 + R() * 3, h, { alpha: a * (0.6 + R() * 0.5), drift: 0.12 + R() * 0.25, mode: 0 }); }
  return L;
}
export function beams(W, z, n, a, o = {}) {
  const R = W.R, L = W.layer(z, { cap: 60 }); const [x0, x1] = o.range || W.span(z);
  for (let i = 0; i < n; i++) { const x = x0 + (x1 - x0) * (i + R() * 0.8) / n; L.put('beam', x, (o.y || 17) + R() * 4, (o.h || 22) + R() * 6, { w: (o.w || 1.6) + R() * 3.4, ay: 1, rot: (o.rot || -0.5) - R() * 0.08, mode: 1, alpha: a * (0.5 + R() * 0.6), phase: R() * 20 }); }
  return L;
}
// loose plants over a depth band, drawn far to near
// o: {shadow: alpha of a long cast shadow laid on the ground, dir: -1 to fall left, len: length in plant heights}
export function strew(W, L, n, x0, x1, z0, z1, pick, yFn, o = {}) {
  const R = W.R, arr = [];
  for (let i = 0; i < n; i++) { const x = x0 + R() * (x1 - x0), z = z0 + R() * (z1 - z0), p = pick(R, x, z); if (p) arr.push([x, z, p]); }
  arr.sort((a, b) => a[1] - b[1]);
  const shA = o.shadow !== undefined ? o.shadow : 0.3, FR = L.fr || ((n) => W.F(n)), shF = shA > 0 ? FR('shadow') : null, sd = o.dir !== undefined ? o.dir : (o.shadow ? -1 : 0), sl = o.len || (o.shadow ? 1.7 : 1.05);
  for (const [x, z, p] of arr) { const keep = !(o.avoid && o.avoid.some(([a, b]) => x > a && x < b)), ra = shF ? R() : 0;   // avoided spots still draw their random numbers, so the rest of the layout stays put
    if (!keep) { R(); R(); continue; }
    if (shF) L.s.add(shF, x + sd * p.h * sl * 0.38, yFn(x, z) + 0.01, z - 0.002, p.h * 0.17, { w: p.h * sl, ay: 0.5, mode: 3, alpha: shA * (0.8 + ra * 0.3) });
    L.s.add(FR(p.n), x, yFn(x, z) - p.h * (p.sink || 0.06), z, p.h, { flip: R() < 0.5, sway: p.sway || 0, bright: (p.bright || 1) * (0.88 + R() * 0.2), fog: p.fog || 0, mode: p.mode || 0, alpha: p.alpha !== undefined ? p.alpha : 1, root: p.root !== undefined ? p.root : 0.16 }); }
}
// a thing standing in still water, with its wavering mirror image
export function onWater(L, name, x, y, h, o = {}) {
  if (o.wl) { const w = h * L.fr(name).aspect * 1.15; L.put('shadow', x, y + 0.01, Math.min(0.35, w * 0.1), { w, ay: 0.5, mode: 3, alpha: 0.26, root: 0, dz: o.dz }); }   // the water darkens where the stems go in
  L.put(name, x, y - 0.02, -h * 0.82, { ...o, mode: 2, alpha: (o.alpha !== undefined ? o.alpha : 1) * 0.45, bright: 0.75, sway: 0 });
  return L.put(name, x, y - h * (o.sink || 0.03), h, o);
}
// birds resting on the ground that burst into the air when the walker comes near
export function flock(W, z, x0, y0, n, o = {}) {
  const R = W.R, L = W.layer(z, { cap: n, dynamic: true, fog: o.fog || 0, page: o.page, bright: o.bright !== undefined ? o.bright : 1 }), up = o.up || 'xspU', dn = o.dn || 'xspD', sit = o.sit || 'xspS', size = o.size || 0.3;
  const asp = (nm) => W.F(nm).aspect;
  const bs = [];
  for (let i = 0; i < n; i++) { const x = x0 + (R() - 0.5) * (o.spread || 3), y = y0 + (o.perch ? R() * o.perch : 0); bs.push({ x, y, vx: 0, vy: 0, t: 0, ph: R() * 6, hop: R() * 9, i: L.put(sit, x, y, size, { ax: 0.5, ay: 0.08, flip: R() < 0.5, alpha: o.hidden ? 0 : 1 }) }); }
  let st = 0; const F = { go: false };   // F.go = true sends them up by hand (o.manual: only then)
  W.ticks.push((S, dt, T) => {
    if (st === 0 && (F.go || (!o.manual && Math.abs(S.px - x0) < (o.trigger || 6.5)))) { st = 1; for (const b of bs) { b.vx = (o.dir || 1) * (2.5 + R() * 3.5); b.vy = 2.2 + R() * 2.6; } if (o.bark) S.dogBark = true; S.dogAlert = 2; }
    if (st === 0) { for (const b of bs) { b.hop -= dt; if (b.hop < 0) { b.hop = 1.5 + R() * 6; b.hx = (R() - 0.5) * 0.5; b.ht = 0.22; } if (b.ht > 0) { b.ht -= dt; b.x += b.hx * dt / 0.22; L.s.move(b.i, b.x, b.y + Math.sin((1 - b.ht / 0.22) * 3.14) * 0.07); L.s.frame(b.i, W.F(sit), b.hx < 0); } } return; }
    if (st !== 1) return;
    let alive = false;
    for (const b of bs) {
      b.t += dt; if (b.t > 7) { L.s.look(b.i, 0); continue; } alive = true;
      b.x += b.vx * dt; b.y += b.vy * dt; b.vy += dt * 0.5; b.vx += dt * 0.4 * (o.dir || 1);
      const fn = ((T * 6 + b.ph) % 1) < 0.5 ? up : dn; L.s.frame(b.i, W.F(fn), (o.dir || 1) < 0); L.s.size(b.i, size * 1.25 * asp(fn), size * 1.25);
      L.s.move(b.i, b.x, b.y + Math.sin(T * 14 + b.ph) * 0.05); L.s.look(b.i, Math.max(0, Math.min(1, (6.5 - b.t) / 1.5)));
    }
    if (!alive) st = 2;
  });
  return F;
}
// big soft discs drifting right in front of the lens
export function bokeh(W, col, n = 22, alpha = 0.1) {
  W.particles({ n, kind: 1, box: [36, 8, 4.5], y0: 0.3, z0: 7.5, vel: [0.1, 0.03], wob: [0.7, 0.5, 0.25], size: [0.35, 1.1], col, alpha, tw: 0.8, twAmt: 0.7, seed: 31 });
}
// painted undergrowth strips laid end to end along a layer's crest
export function banks(W, name, z, fn, fog, h, o = {}) {
  const R = W.R, f = W.F(name), w = h * f.aspect, L = W.layer(z + 0.3, { fog, cap: 260, page: o.page });
  const [a, b] = o.range || W.span(z);
  // strips overlap generously and lean with the ground under them, so a slope never steps into stacked rectangles
  for (let x = a; x < b; x += w * (0.55 + R() * 0.1)) {
    const hh = h * (0.9 + R() * 0.25), e = w * 0.35, sl = (fn(x + e) - fn(x - e)) / (2 * e), rot = Math.atan(sl) * 0.92;
    const sink = hh * (o.sink !== undefined ? o.sink : 0.5) + Math.abs(sl) * w * 0.22;
    L.put(name, x, fn(x) - sink, hh, { flip: R() < 0.5, bright: (o.bright || 1) * (0.9 + R() * 0.15), root: o.root || 0, rot });
  }
  return L;
}
// ---- painted-level helpers
import * as PTK from './paint.js';
// solid fill under a layer (hidden behind the painted strip that sits on its crest)
export function fill(W, z, fn, top, bot, fog, o = {}) { return W.ridge({ z, fn: (x) => fn(x) - 0.2, top: PTK.v3(top), bot: PTK.v3(bot), gradH: 6, fog, grain: 0.06, ns: 0.03, ...o }); }
// a row of painted things standing along a crest
export function row(W, z, fn, fog, names, gap, hr, sc = {}, page) { const L = W.layer(z, { fog, cap: sc.cap || 400, page }); const [a, b] = sc.range || W.span(z); W.scatter(L, names, a, b, gap, hr, fn, { sink: 0.03, vary: 0.12, sway: 0.004, ...sc }); return L; }
// soft-focus foreground: dark painted plants low in frame, optional hanging pieces at the top
export function foreground(W, low, hang, o = {}) {
  const R = W.R, g = W.ground, FG = W.layer(10, { cap: 200 }), LEN = W.len;
  W.scatter(FG, low, -6, LEN + 6, o.gap || [3, 8], o.hr || [1.4, 2.6], (x) => g(x) - (o.drop || 1.0), { sway: 0.05, avoid: o.avoid, o: { bright: o.bright || 1 } });
  if (hang && hang.length) for (let x = 16; x < LEN; x += (o.hangGap || 16) + R() * 16) { if (o.avoid && o.avoid.some(([a, b]) => x > a && x < b)) continue; FG.put(hang[(R() * hang.length) | 0], x, g(x) + 6.4 + R() * 0.3, (o.hangH || 2.6) + R() * 0.9, { sway: -0.03, ay: 1, flip: R() < 0.5, bright: o.hangBright || 0.4 }); }
  return FG;
}

// the painted bits every chapter can use
export function bits(W, o = {}) {
  ['xleaf0', 'xleaf1', 'xleaf2', 'xleaf3', 'xpetal0', 'xpetal1'].forEach((n) => W.art(n, 72));
  ['xbf0', 'xbf1', 'xbf2', 'xbf3', 'xdrag'].forEach((n) => W.art(n, 90));
  ['xspS', 'xspU', 'xspD'].forEach((n) => W.art(n, 130));
  if (o.crow) ['xcrS', 'xcrU', 'xcrD'].forEach((n) => W.art(n, 170));
}
