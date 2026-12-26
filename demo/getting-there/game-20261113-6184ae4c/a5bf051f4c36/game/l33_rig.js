// The Reindeer Road's two walkers as jointed paintings (x2a, critXR9-1): the harness reindeer and the herder, each ONE painting cut into
// parts (artgen/rig_xreindeer.py -> art/xreindeer/rg_*.png + rig.json), its mesh bent by bones every frame. Every hoof and boot is planted
// on the snow at one world x until it lifts, so nothing skates at any speed; at a stop the feet step home one after the other and the figure
// stands exactly as painted. No browser things in here: the layout maths can be run and drawn offline (artgen/rig_preview.py).
const PI = Math.PI, sin = Math.sin, cos = Math.cos, hyp = Math.hypot, abs = Math.abs, atan2 = Math.atan2;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), lerp = (a, b, t) => a + (b - a) * t, frac = (x) => x - Math.floor(x), sm = (t) => t * t * (3 - 2 * t), sstep = (a, b, x) => sm(clamp((x - a) / (b - a), 0, 1));
// gait: stride (m per cycle), duty (share of it on the ground), lift (painting px), the order the legs land in (phase)
export const GAIT = {
  deer: { stride: 1.5, duty: 0.58, lift: { h: 25, f: 36 }, ph: { hN: 0, fN: 0.25, hF: 0.5, fF: 0.75 }, home: { hN: 148, hF: 172, fN: 376, fF: 384 }, bob: 5, drop: 9 },
  herder: { stride: 1.5, duty: 0.56, lift: { f: 26 }, ph: { fN: 0, fF: 0.5 }, bob: 6, drop: 5 },
};
// a similarity that carries the segment a0->b0 (painted) onto a->b: [cos, sin, tx, ty, angle]
const seg = (a0, b0, a, b) => { const ux = b0[0] - a0[0], uy = b0[1] - a0[1], vx = b[0] - a[0], vy = b[1] - a[1], d = ux * ux + uy * uy, c = (ux * vx + uy * vy) / d, s = (ux * vy - uy * vx) / d; return [c, s, a[0] - (a0[0] * c - a0[1] * s), a[1] - (a0[0] * s + a0[1] * c), atan2(s, c)]; };
const about = (p, r, q) => { const c = cos(r), s = sin(r), t = q || p; return [c, s, t[0] - (p[0] * c - p[1] * s), t[1] - (p[0] * s + p[1] * c), r]; };
const ap = (m, p) => [m[0] * p[0] - m[1] * p[1] + m[2], m[1] * p[0] + m[0] * p[1] + m[3]];
const mul = (a, b) => [a[0] * b[0] - a[1] * b[1], a[1] * b[0] + a[0] * b[1], a[0] * b[2] - a[1] * b[3] + a[2], a[1] * b[2] + a[0] * b[3] + a[3], a[4] + b[4]];
const rot = (v, r) => [v[0] * cos(r) - v[1] * sin(r), v[0] * sin(r) + v[1] * cos(r)];
const dist = (a, b) => hyp(b[0] - a[0], b[1] - a[1]);
// the middle joint of a two-bone limb; fwd +1: it points ahead (the foreleg's and the herder's knee), -1: behind (the hock)
const knee = (H, F, l1, l2, fwd) => { const dx = F[0] - H[0], dy = F[1] - H[1], d = clamp(hyp(dx, dy), abs(l1 - l2) + 1, l1 + l2 - 1e-3), a = Math.acos(clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1)), b = atan2(dy, dx) - a * fwd; return [H[0] + l1 * cos(b), H[1] + l1 * sin(b)]; };

export class Rig {
  // D: rig.json's entry; kind 'deer' | 'herder'; h: metres of D.px painting pixels
  constructor(D, kind, h) {
    this.D = D; this.kind = kind; this.m = h / D.px; this.G = GAIT[kind]; this.legs = {}; this.x = 0; this.y = 0; this.rot = 0; this.c = 0; this.v = 0; this.t = 0; this.w = 0; this.up = 0; this.live = false; this.M = {}; this.settle = true; this.bellA = 0; this.bellV = 0;
    for (const n in D.legs) { const L = D.legs[n], j = L.j.map((p) => [p[0] + (L.dx || 0), p[1] + L.gy]), o = { n, j, gy: L.gy, dx: L.dx || 0, l1: dist(j[0], j[1]), l2: dist(j[1], j[2]), off: [j[2][0] - j[3][0], j[2][1] - j[3][1]], fr: n[0] === 'f', w: 0, sw: false, q: 0, from: 0, up: 0, rest: j[3][0] };
      if (kind === 'herder') { o.rest = L.rest; o.heel = [D.heel[0] + o.dx, D.heel[1] + L.gy]; o.ball = [D.ball[0] + o.dx, D.ball[1] + L.gy]; }
      this.legs[n] = o; }
    this.nV = 0; for (const p of D.parts) { p.at = this.nV; this.nV += p.v.length; }
    this.P = new Float32Array(this.nV * 2); this.A = new Float32Array(this.nV);   // painted px after bending; each point's turn
  }
  // where a foot's reference point (the hoof's tip; the herder's flat foot) stands, px from the body's origin, at gait phase p
  homeX(L) { return (this.G.home ? this.G.home[L.n] : this.D.ox - 26 + L.dx) - this.D.ox; }
  stride() { return this.G.stride * lerp(0.62, 1, sstep(0.2, 2, this.v)); }   // a slow walk takes shorter steps
  reach() { return this.G.duty * this.stride() / this.m; }
  snap() { const g = this.G; for (const n in this.legs) { const L = this.legs[n], p = frac(this.c + g.ph[n]), E = this.reach(); if (this.settle) { L.sw = false; L.w = this.x + this.restX(L) * this.m; } else if (p < g.duty) { L.sw = false; L.w = this.x + (this.homeX(L) + E * (0.5 - p / g.duty)) * this.m; } else { L.sw = true; L.q0 = 0; L.from = this.x + (this.homeX(L) - E / 2) * this.m; L.w = L.from; } } this.live = true; }
  restX(L) { return this.kind === 'deer' ? L.rest - this.D.ox : L.n === 'fF' ? 32 : -10; }
  // (this.exact: coming to rest it must stand as painted; otherwise a foot set down a little ahead stays there: nobody steps back to stand)
  // dt s at speed v to body x (m); still: the figure is coming to rest (its feet step home)
  step(dt, x, v, still) {
    const g = this.G, m = this.m; this.t += dt; this.v = v; const E = this.reach();
    if (!this.live || abs(x - this.x) > 0.6 + v * dt * 2) { this.x = x; this.settle = !!still; this.w = still ? 0 : 1; this.snap(); }
    this.x = x;
    if (!still && this.settle && v < 1.2 && Object.values(this.legs).some((q) => q.moving)) still = this.leaving = true; else this.leaving = false;   // a foot in the air is set down first
    if (!still) {
      if (this.settle) { this.settle = false;   // setting off: the near hind (the herder's far foot) is the first to lift
        const n0 = this.kind === 'deer' ? 'hN' : 'fF'; this.c = g.duty + 0.001 - g.ph[n0] + 1; for (const n in this.legs) { const L = this.legs[n]; L.sw = false; L.join = frac(this.c + g.ph[n]) > g.duty + 0.01; } }
      this.c += v * dt / this.stride(); this.w += (1 - this.w) * (1 - Math.exp(-dt * 5));
      for (const n in this.legs) { const L = this.legs[n], p = frac(this.c + g.ph[n]);
        if (p < g.duty) { if (L.sw) { L.sw = false; L.w = x + (this.homeX(L) + E * (0.5 - p / g.duty)) * m; } if (L.join) L.join = false; L.q = 0; }
        else { if (!L.sw) { L.sw = true; L.from = L.w; L.q0 = (p - g.duty) / (1 - g.duty); if (!L.join) L.q0 = Math.min(L.q0, 0.05); L.join = false; }
          L.q = clamp(((p - g.duty) / (1 - g.duty) - L.q0) / (1 - L.q0), 0, 1); const to = x + (this.homeX(L) + E / 2) * m; const w1 = lerp(L.from, to, sm(L.q)); L.vw = dt > 0 ? (w1 - L.w) / dt : 0; L.w = w1; L.hn = Math.pow(sin(PI * L.q), 0.8); L.cn = Math.pow(sin(PI * Math.min(1, L.q * 1.05)), 0.9); L.bn = sm(L.q); } }
    } else {
      // (x2b, critXR10-2) coming to rest no foot ever jumps: one that is in the air glides down from just where it is, keeping its own speed and height,
      // to its place (a planted one ahead of its place simply stays); then the others step home one after the other
      if (!this.settle) { this.settle = true; this.st = 0; let k = 0; const ord = Object.values(this.legs).sort((a, b) => (b.sw ? b.q : -1) - (a.sw ? a.q : -1) || a.w - b.w);
        for (const L of ord) { L.land = L.sw; L.moving = L.sw; L.done = false; L.sq = 0; L.from = L.w; L.s0 = L.sw ? 0 : 0.14 + 0.22 * k; if (L.sw) { L.h0 = L.hn || 0; L.c0 = L.cn || 0; L.b0 = L.bn === undefined ? 1 : L.bn; L.a1 = L.ang || 0; L.v0 = L.vw || 0; L.dur = 0.2 + 0.2 * L.h0; } else { k++; L.dur = 0.36; } L.sw = false; } }
      this.st += dt; this.w += (0 - this.w) * (1 - Math.exp(-dt * 4));
      for (const n in this.legs) { const L = this.legs[n], home = x + this.restX(L) * m;
        // (a foot in the air comes down between where it is and its place: never carried back)
        const to = L.land && !this.exact ? Math.max(home, Math.min(L.from + 0.02, home + 0.38)) : home;
        if (L.done) { L.q = 0; if (v < 0.02 && (L.w < home - 0.05 || L.w > home + (this.exact ? 0.05 : 0.45)) && !this.leaving && Object.values(this.legs).every((q) => !q.moving)) { L.done = false; L.land = false; L.s0 = 0; } else continue; }
        if (!L.moving) { if (this.st < L.s0 || this.leaving) continue; if (abs(home - L.w) < 0.012 || (!this.exact && L.w > home && L.w < home + 0.4)) { L.done = true; continue; } L.moving = true; L.land = false; L.sq = 0; L.dur = 0.36; L.from = L.w; }
        L.sq = Math.min(1, L.sq + dt / L.dur); const u = L.sq, e = sm(u); L.q = u;
        if (L.land) { const d = to - L.from, t0 = clamp(L.v0 * L.dur, Math.min(0, 2.4 * d), Math.max(0, 2.4 * d)); L.w = L.from + d * e + t0 * u * (1 - u) * (1 - u); L.hn = L.h0 * (1 - e); L.cn = L.c0 * (1 - e); L.bn = lerp(L.b0, 1, e); }
        else { L.w = lerp(L.from, to, e); L.hn = 0.6 * Math.pow(sin(PI * u), 0.8) * Math.min(1, u * 12) * Math.min(1, (1 - u) * 12); L.cn = 0.6 * Math.pow(sin(PI * u), 0.9); L.bn = e; }
        if (L.sq >= 1) { L.moving = false; L.done = true; L.q = 0; L.hn = 0; L.cn = 0; L.bn = 1; } }
    }
  }
  swinging(L) { return this.settle ? L.moving : L.sw; }
  // ground(x): the snow's height (m) at a world x, or null for the level y. Fills this.P (bent painting px, y down) and the matrices
  pose(o = {}) {
    const D = this.D, g = this.G, m = this.m, deer = this.kind === 'deer', c2 = this.c * 2 * PI, w = this.w, M = this.M, r = this.rot, cr = cos(r), sr = sin(r), gr = o.ground, bt = this.t;
    const up = (this.up += ((o.up || 0) - this.up) * (1 - Math.exp(-(o.dt || 0.016) * 3)));
    // the body: lowest as the feet land, twice a cycle; a breath when it stands
    const dy = w * (g.drop + g.bob * cos(2 * c2 + (deer ? 0.9 : 0))) + (1 - w) * (1.2 * sin(bt * 1.5 + (o.seed || 0)) - (deer ? 0 : 8)) + (o.dip || 0), pit = w * (deer ? 0.008 * sin(2 * c2 + 0.4) : 0.014 + 0.01 * sin(2 * c2 + 0.8));
    M.body = about([D.ox, D.oy - 330], pit, [D.ox, D.oy - 330 + dy]);
    const toLocal = (wx, wy) => { const X = (wx - this.x) / m, Y = (wy - this.y) / m; return [D.ox + X * cr + Y * sr, D.oy - (-X * sr + Y * cr)]; };
    if (deer) {
      const nod = w * 0.032 * sin(2 * c2 + 2.2) + (1 - w) * 0.012 * sin(bt * 0.7 + (o.seed || 0)) - up * 0.17 - 0.3 * (o.toss || 0);   // (x2c: o.toss 0..1, the head thrown up)
      M.neck = mul(M.body, about(D.piv.neck, nod)); M.head = mul(M.neck, about(D.piv.head, -nod * 0.45 - up * 0.16)); M.tail = mul(M.body, about(D.piv.tail, 0.1 * sin(bt * 1.9 + (o.seed || 0)) * (0.4 + 0.6 * w) + 0.06 * w));
      // the bell: a small pendulum driven by the walk
      const drive = w * 26 * sin(2 * c2 + 1) + (o.toss || 0) * 70 * sin(bt * 13), h = Math.min(0.033, o.dt || 0.016); this.bellV += (-60 * this.bellA - 3 * this.bellV + drive) * h; this.bellA += this.bellV * h; M.bell = mul(M.body, about(D.piv.bell, clamp(this.bellA, -0.4, 0.4)));
    } else {
      const s1 = cos(c2); M.head = mul(M.body, about(D.piv.head, -pit * 0.7 + w * 0.012 * sin(2 * c2) + (1 - w) * 0.01 * sin(bt * 0.8))); M.skirt = mul(M.body, about(D.piv.skirt, w * (0.02 + 0.03 * sin(2 * c2 + 0.6))));
      // arms: the far one swings against the far leg, the near one (the lead rope's) only a little; at rest both hang
      const aN = lerp(-0.2, -0.1 + 0.11 * -s1, w), eN = lerp(0.06, 0.02 + 0.05 * -s1, w); let aF = lerp(0.36, 0.24 + 0.3 * s1, w), eF = lerp(0.2, 0.04 + 0.12 * s1, w);
      // (x2c, critXR12-E4) o.wave 0..1: the far arm goes up and waves, slowly and wide, as one greets over a distance; on the ice, the walk goes on under it
      const wv = sm(this.wv = clamp((this.wv || 0) + ((o.wave ? 1 : 0) - (this.wv || 0) > 0 ? 1 : -1) * (o.dt || 0.016) / 0.55, 0, 1)), wa = sin(bt * 5.2);
      aF = lerp(aF, -1.75 + 0.2 * wa, wv); eF = lerp(eF, -0.35 + 0.28 * wa, wv);
      M.aNu = mul(M.body, about(D.arms.aN[0], aN)); M.aNl = mul(M.aNu, about(D.arms.aN[1], eN)); M.aFu = mul(M.body, about(D.arms.aF[0], aF)); M.aFl = mul(M.aFu, about(D.arms.aF[1], eF));
    }
    for (const n in this.legs) {
      const L = this.legs[n], j = L.j, gyw = gr ? gr(L.w) : this.y, T0 = toLocal(L.w, gyw), q = L.q, sw = this.swinging(L), lift = sw ? (deer ? g.lift[n[0]] : g.lift.f) * (L.hn || 0) : 0;
      const H = ap(M.body, j[0]); L.up = lift;
      if (deer) {
        const T = [T0[0], T0[1] + j[3][1] - D.oy - lift], Lm = (L.l1 + L.l2) * 0.992; H[0] += (T0[0] - j[3][0]) * (L.fr ? 0.2 : 0.1) * w;
        // the hoof rolls over its tip when the leg trails (the heel lifts), and hangs back in the swing
        const roll = (base) => { let a = base; if (T[0] > H[0]) return a; for (let k = 0; k < 90; k++) { const F = [T[0] + rot(L.off, a)[0], T[1] + rot(L.off, a)[1]]; if (dist(H, F) <= Lm) return a; a += 0.015; } return a; };
        let a; if (sw) { const back = L.r1 || 0; a = lerp(back, 0, L.bn === undefined ? 1 : L.bn) + (L.fr ? 0.9 : 0.42) * (L.cn || 0); a = roll(a); if (a > 1.6) a = 1.6; } else { a = roll(0); if (a > 1.1) a = 1.1; L.r1 = a; }
        const F = [T[0] + rot(L.off, a)[0], T[1] + rot(L.off, a)[1]]; let d = dist(H, F), kS = d > Lm ? d / Lm : 1; L.kS = kS;
        const K = knee(H, F, L.l1 * kS, L.l2 * kS, L.fr ? 1 : -1);
        // (kS a hair over 1 in the longest reach: the skin gives, the hoof does not)
        M[n + 'u'] = seg(j[0], j[1], H, K); M[n + 'l'] = seg(j[1], j[2], K, F); M[n + 'f'] = about(j[3], a, T); L.T = T;
      } else {
        // the boot: lands on its heel, toe up; flat; rolls off over the ball; swings through with the toe down, then up
        const p = this.settle ? 0 : frac(this.c + g.ph[n]) / g.duty, flat = T0[0] - (this.homeX(L) + D.ox) + (L.homeA !== undefined ? 0 : 0);
        const shift = T0[0] - (j[2][0]) , up0 = T0[1] + L.gy - D.oy - L.gy;   // the flat boot's place: painted ankle moved by shift
        let a, pv; const REST = 0.235, HS = 0.3, TO = -0.66;   // (the painted boot stands toe up by REST)
        if (sw && this.settle) { a = (L.land ? L.a1 : L.a0 || 0) * (1 - sm(q)) - (L.land ? 0 : 0.25 * sin(PI * q)); pv = a < 0 ? L.ball : L.heel; }
        else if (sw) { const a0 = L.a0 === undefined ? TO : L.a0, hs = HS; a = q < 0.35 ? lerp(a0, Math.max(-0.35, a0 - 0.2), sm(q / 0.35)) : lerp(Math.max(-0.35, a0 - 0.2), hs, sm((q - 0.35) / 0.65)); pv = a < 0 ? L.ball : L.heel; }
        else if (this.settle) { a = (L.ang || 0) * Math.exp(-(o.dt || 0.016) * 11); pv = a < 0 ? L.ball : L.heel; } else { a = p < 0.16 ? lerp(HS, 0, sm(p / 0.16)) : p > 0.55 ? TO * Math.pow((p - 0.55) / 0.45, 1.5) : 0; pv = a < 0 ? L.ball : L.heel; }
        if (!sw) L.a0 = a; L.ang = a; a *= lerp(0.25, 1, w); L.a = a;
        // painted boot -> flat (turned by REST about the heel) -> its place -> rolled by a about the heel or the ball
        const S0 = about(L.heel, REST, L.heel), tr = [1, 0, shift, up0 - lift, 0]; let B = mul(tr, S0); const pw = ap(B, pv); B = mul(about(pw, -a), B);
        const F = ap(B, j[2]); const Lm = (L.l1 + L.l2) * 0.995; let d = dist(H, F), kS = d > Lm ? Math.min(1.12, d / Lm) : 1; const K = knee(H, F, L.l1 * kS, L.l2 * kS, 1);
        M[n + 'u'] = seg(j[0], j[1], H, K); M[n + 'l'] = seg(j[1], j[2], K, F); M[n + 'f'] = B; L.T = ap(B, L.ball); L.Hl = ap(B, L.heel); L.kS = kS;
      }
    }
    if (!deer) {   // the tunic's hem rides on the thighs: pushed out by the one in front, following the one behind
      const th = (n) => { const q = M[n + 'u']; return 0.364 - q[4]; }, a = th('fN'), b = th('fF'), hi = Math.max(a, b), lo = Math.min(a, b);
      M.hemF = mul(M.body, about(D.piv.hemF, -clamp((hi - 0.3) * 1.15, -0.2, 0.42))); M.hemB = mul(M.body, about(D.piv.hemB, -clamp((lo + 0.5) * 0.3, -0.05, 0.16))); }
    // the skin
    const P = this.P, A = this.A;
    for (const p of D.parts) { const gy = p.gy || 0; if (!p.leg && p.leg !== 0) { const b = p.b[0].find((q) => this.legs[q.slice(0, 2)] && q.length === 3); p.leg = b ? b.slice(0, 2) : 0; }
      const Lg = p.leg ? this.legs[p.leg] : null, ox = Lg ? Lg.dx : 0, oy = Lg ? Lg.gy : 0;
      for (let i = 0; i < p.v.length; i++) { const vx = p.v[i][0] + ox, vy = p.v[i][1] + oy, B = p.b[i], W = p.w[i]; let X = 0, Y = 0, a = 0;
        for (let k = 0; k < 3; k++) { const ww = W[k]; if (!ww) continue; const q = M[B[k]]; X += ww * (q[0] * vx - q[1] * vy + q[2]); Y += ww * (q[1] * vx + q[0] * vy + q[3]); a += ww * q[4]; }
        const z = p.at + i; P[z * 2] = X; P[z * 2 + 1] = Y; A[z] = a; } }
  }
  // a painted point (px) carried by a bone -> the world (m)
  world(px, py) { const X = (px - this.D.ox) * this.m, Y = (this.D.oy - py) * this.m, c = cos(this.rot), s = sin(this.rot); return [this.x + X * c - Y * s, this.y + X * s + Y * c]; }
  pt(name, bone) { const q = ap(this.M[bone] || [1, 0, 0, 0, 0], this.D.pts[name]); return this.world(q[0], q[1]); }
}
