// Atlas pages packed into block-compressed textures on the GPU itself, right after a chapter is put together (behind its card).
// A 4096 page is 85 MB as plain RGBA with mipmaps; packed (8 bits a pixel) it is 21 MB, less when the page is not full, and its drawing canvas
// (another 64 MB) is let go. The encoder is a fragment shader: each output pixel (RGBA32UI) is one 4x4 block, copied into the compressed
// texture through a buffer that never leaves the GPU. BC7 on computers, ASTC 4x4 on phones and tablets. Where a device has neither, or its
// result fails a small self-test, the pages stay as they always were. ?texpack=0: plain pages; ?texpack=bc7 | astc: that format only.
const VS = `#version 300 es
void main(){ vec2 p = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2)); gl_Position = vec4(p * 2. - 1., 0., 1.); }`;
// BC7. Most blocks: mode 6, one line of 16 steps through RGBA (endpoints 7 bits + a low bit). Where that leaves an error (two hues or an outline
// in one block): two lines, each with its own half of the block, in the best of the format's 64 ways to halve it: mode 1 (solid blocks) or mode 7 (with alpha)
const FS_BC7 = `#version 300 es
precision highp float; precision highp int; precision highp sampler2D;
uniform sampler2D uS; uniform int uL, uF; uniform ivec2 uSz, uMx;
out uvec4 o;
const int M2[64] = int[64](52428, 34952, 61166, 60616, 51328, 65260, 65224, 60544, 51200, 65516, 65152, 59392, 65512, 65280, 65520, 61440, 63248, 142, 28928, 2254, 140, 29456, 12544, 36046, 2188, 12560, 26214, 13932, 6120, 4080, 29070, 14748, 43690, 61680, 23130, 13260, 15420, 21930, 38550, 42330, 29646, 5064, 12876, 15324, 27030, 49980, 39270, 1632, 626, 1252, 20032, 10016, 51510, 37740, 14790, 25500, 37686, 40134, 33150, 59160, 52464, 4044, 30532, 60962);
const int A2[64] = int[64](15, 15, 15, 15, 15, 15, 15, 15, 15, 15, 15, 15, 15, 15, 15, 15, 15, 2, 8, 2, 2, 8, 8, 15, 2, 8, 2, 2, 8, 8, 2, 2, 15, 15, 6, 8, 2, 8, 15, 15, 2, 8, 2, 2, 2, 15, 15, 6, 6, 2, 6, 8, 15, 15, 2, 2, 15, 15, 15, 15, 15, 2, 2, 15);
vec4 P[16]; uvec4 w = uvec4(0u); int at = 0;
void put(int v, int n){ int i = at >> 5, s = at & 31; w[i] |= uint(v) << s; if (s + n > 32) w[i + 1] |= uint(v) >> (32 - s); at += n; }
// steps between two endpoints, in 64ths (n 15, 7 or 3 steps)
float wt(int k, int n){ return n == 3 ? floor(float(k) * 21.5) : n == 7 ? float(k * 9 + (k > 3 ? 1 : 0)) : floor(float(k) * 64. / 15. + .5); }
// the line that fits the texels of one half (mask: which half each texel is in; h: the half wanted; all: both)
bool mine(int i, int mask, int h){ return h < 0 || (mask >> i & 1) == h; }
void line(int mask, int h, out vec4 a, out vec4 b){
  vec4 m = vec4(0.), r0 = m, r1 = m, r2 = m, r3 = m; float n = 0.;
  for (int i = 0; i < 16; i++) if (mine(i, mask, h)) { m += P[i]; n++; }
  m /= n;
  for (int i = 0; i < 16; i++) if (mine(i, mask, h)) { vec4 d = P[i] - m; r0 += d * d.x; r1 += d * d.y; r2 += d * d.z; r3 += d * d.w; }
  vec4 g = vec4(r0.x, r1.y, r2.z, r3.w), ax = g.x >= max(g.y, max(g.z, g.w)) ? r0 : g.y >= max(g.z, g.w) ? r1 : g.z >= g.w ? r2 : r3;
  for (int k = 0; k < 6; k++) { vec4 q = vec4(dot(r0, ax), dot(r1, ax), dot(r2, ax), dot(r3, ax)); ax = q / max(1e-6, max(max(abs(q.x), abs(q.y)), max(abs(q.z), abs(q.w)))); }
  float l = dot(ax, ax); ax = l > 1e-8 ? ax / sqrt(l) : vec4(0.); float t0 = 1e9, t1 = -1e9;
  for (int i = 0; i < 16; i++) if (mine(i, mask, h)) { float t = dot(P[i] - m, ax); t0 = min(t0, t); t1 = max(t1, t); }
  a = clamp(m + ax * t0, 0., 255.); b = clamp(m + ax * t1, 0., 255.);
}
// endpoints as a mode holds them. n: steps; qm: largest code; returns the code in q and its 0..255 value
vec4 hold(vec4 v, float p, int n, out ivec4 q){
  if (n == 15) { vec4 c = clamp(floor((v - p) * .5 + .5), 0., 127.); q = ivec4(c); return c * 2. + p; }
  float top = n == 7 ? 127. : 63.; vec4 c = clamp(floor((v * top / 255. - p) * .5 + .5), 0., n == 7 ? 63. : 31.); q = ivec4(c); c = c * 2. + p;
  return n == 7 ? c * 2. + floor(c / 64.) : c * 4. + floor(c / 16.);
}
struct Fit { ivec4 a, b; ivec2 p; uvec2 ix; float e; };
Fit fit(int mask, int h, int n, int c0, int c1, bool tied){
  Fit f; f.e = 1e20; f.a = f.b = ivec4(0); f.p = ivec2(0); f.ix = uvec2(0u); vec4 a, b; line(mask, h, a, b);
  for (int it = 0; it < 3; it++) {
    for (int c = c0; c <= c1; c++) {
      ivec2 p = tied ? ivec2(c) : ivec2(c & 1, c >> 1); ivec4 qa, qb; vec4 ea = hold(a, float(p.x), n, qa), eb = hold(b, float(p.y), n, qb); if (tied) ea.w = eb.w = 255.;
      vec4 d = eb - ea; float dd = dot(d, d), e = 0.; uvec2 ix = uvec2(0u);
      for (int i = 0; i < 16; i++) if (mine(i, mask, h)) { float t = dd > 0. ? clamp(dot(P[i] - ea, d) / dd, 0., 1.) : 0.; int k = int(t * float(n) + .5); vec4 r = floor((ea * 64. + d * wt(k, n) + 32.) / 64.) - P[i]; e += dot(r, r); if (i < 8) ix.x |= uint(k) << (i * 4); else ix.y |= uint(k) << (i * 4 - 32); }
      if (e < f.e) { f.e = e; f.a = qa; f.b = qb; f.p = p; f.ix = ix; }
    }
    if (f.e == 0. || it == 2) break;
    float A = 0., B = 0., C = 0.; vec4 X = vec4(0.), Y = vec4(0.);   // the best endpoints for the steps chosen (least squares)
    for (int i = 0; i < 16; i++) if (mine(i, mask, h)) { int k = int((i < 8 ? f.ix.x >> (i * 4) : f.ix.y >> (i * 4 - 32)) & 15u); float t = wt(k, n) / 64., s = 1. - t; A += s * s; B += s * t; C += t * t; X += s * P[i]; Y += t * P[i]; }
    float D = A * C - B * B; if (abs(D) < 1e-4) break;
    a = clamp((C * X - B * Y) / D, 0., 255.); b = clamp((A * Y - B * X) / D, 0., 255.);
  }
  return f;
}
int at4(uvec2 ix, int i){ return int((i < 8 ? ix.x >> (i * 4) : ix.y >> (i * 4 - 32)) & 15u); }
// the decoder takes one texel's first bit as zero in each half: turn the line round where it is not
void turn(inout Fit f, int anchor, int mask, int h, int n){ if (at4(f.ix, anchor) <= n / 2) return; ivec4 t = f.a; f.a = f.b; f.b = t; f.p = f.p.yx; uvec2 r = uvec2(0u); for (int i = 0; i < 16; i++) if (mine(i, mask, h)) { uint k = uint(n - at4(f.ix, i)); if (i < 8) r.x |= k << (i * 4); else r.y |= k << (i * 4 - 32); } f.ix = r; }
void main(){
  ivec2 b = ivec2(gl_FragCoord.xy) * 4; vec4 lo = vec4(255.), hi = vec4(0.);
  for (int i = 0; i < 16; i++) { ivec2 tx = b + ivec2(i & 3, i >> 2); if (uF > 0) tx.y = uSz.y - 1 - tx.y; tx = clamp(tx, ivec2(0), uMx); vec4 c = floor(texelFetch(uS, tx, uL) * 255. + .5); P[i] = c; lo = min(lo, c); hi = max(hi, c); }
  o = uvec4(64u, 0u, 0u, 0u); if (hi == vec4(0.)) return;
  bool op = lo.w > 254.5, cl = hi.w < .5;   // (solid blocks stay fully solid, clear ones fully clear)
  int n = op ? 7 : 3, s = -1; Fit f, g0, g1, u0; float e = 0.; vec3 best = vec3(1e20); ivec3 bi = ivec3(0);
  for (int j = 0; j < 7; j++) {   // 0: the whole block on one line; then each half of the three best ways to halve it (one call of fit: it is most of the shader)
    if (j == 1) {
      if (f.e <= 40. || cl) break; e = f.e;
    vec4 T = vec4(0.), q0 = T, q1 = T, q2 = T, q3 = T; for (int i = 0; i < 16; i++) { vec4 d = P[i]; T += d; q0 += d * d.x; q1 += d * d.y; q2 += d * d.z; q3 += d * d.w; }
    
    for (int s = 0; s < 64; s++) {   // how far off a line each half lies, for every way to halve the block
      int m = M2[s]; vec4 S = vec4(0.), r0 = S, r1 = S, r2 = S, r3 = S; float n = 0.;
      for (int i = 0; i < 16; i++) if ((m >> i & 1) == 1) { vec4 d = P[i]; n++; S += d; r0 += d * d.x; r1 += d * d.y; r2 += d * d.z; r3 += d * d.w; }
      float e = 0.;
      for (int h = 0; h < 2; h++) {
        vec4 M = h == 1 ? S : T - S; float k = h == 1 ? n : 16. - n; vec4 c0 = (h == 1 ? r0 : q0 - r0) - M * M.x / k, c1 = (h == 1 ? r1 : q1 - r1) - M * M.y / k, c2 = (h == 1 ? r2 : q2 - r2) - M * M.z / k, c3 = (h == 1 ? r3 : q3 - r3) - M * M.w / k;
        vec4 ax = c0 + c1 * sign(c0.y + .5) + c2 * sign(c0.z + .5) + c3 * sign(c0.w + .5); for (int j = 0; j < 3; j++) { vec4 q = vec4(dot(c0, ax), dot(c1, ax), dot(c2, ax), dot(c3, ax)); ax = q / max(1e-6, max(max(abs(q.x), abs(q.y)), max(abs(q.z), abs(q.w)))); }
        float l = dot(ax, ax); e += c0.x + c1.y + c2.z + c3.w - (l > 0. ? dot(ax, vec4(dot(c0, ax), dot(c1, ax), dot(c2, ax), dot(c3, ax))) / l : 0.);
      }
      if (e < best.x) { best = vec3(e, best.xy); bi = ivec3(s, bi.xy); } else if (e < best.y) { best = vec3(best.x, e, best.y); bi = ivec3(bi.x, s, bi.y); } else if (e < best.z) { best.z = e; bi.z = s; }
    }
    }
    int c = (j - 1) >> 1, h = j == 0 ? -1 : (j - 1) & 1; if (h == 0 && best[c] > e) break; if (h == 1 && u0.e >= e) continue;
    Fit u = fit(j == 0 ? 0 : M2[bi[c]], h, j == 0 ? 15 : n, j == 0 && op ? 3 : 0, j == 0 ? (cl ? 0 : 3) : op ? 1 : 3, j > 0 && op);
    if (j == 0) f = u; else if (h == 0) u0 = u; else if (u0.e + u.e < e) { e = u0.e + u.e; s = bi[c]; g0 = u0; g1 = u; }
  }
  if (s >= 0) {
    int m = M2[s], z = A2[s]; turn(g0, 0, m, 0, n); turn(g1, z, m, 1, n);
      if (op) put(2, 2); else put(128, 8);
      put(s, 6); int bits = op ? 6 : 5;
      for (int c = 0; c < (op ? 3 : 4); c++) { put(g0.a[c], bits); put(g0.b[c], bits); put(g1.a[c], bits); put(g1.b[c], bits); }
      if (op) { put(g0.p.x, 1); put(g1.p.x, 1); } else { put(g0.p.x, 1); put(g0.p.y, 1); put(g1.p.x, 1); put(g1.p.y, 1); }
      uvec2 ix = g0.ix | g1.ix; for (int i = 0; i < 16; i++) put(at4(ix, i), (op ? 3 : 2) - (i == 0 || i == z ? 1 : 0));
    o = w; return;
  }
  turn(f, 0, 0, -1, 15); put(64, 7); for (int c = 0; c < 4; c++) { put(f.a[c], 7); put(f.b[c], 7); } put(f.p.x, 1); put(f.p.y, 1); for (int i = 0; i < 16; i++) put(at4(f.ix, i), i == 0 ? 3 : 4);
  o = w;
}`;
// ASTC 4x4, one line per block: solid blocks RGB endpoints (192 levels) with 16 steps; blocks with alpha RGBA endpoints, tried as 192 levels with 8 steps and as 48 with 16
const FS_ASTC = `#version 300 es
precision highp float; precision highp int; precision highp sampler2D; precision highp usampler2D;
uniform sampler2D uS; uniform int uL, uF; uniform ivec2 uSz, uMx;
uniform usampler2D uQ;   // row 0: value -> code and its value at 192 levels; row 1: at 48 levels; row 2: five trits -> their 8 bits
out uvec4 o;
vec4 P[16]; int ix[16], bx[16]; float bestE = 1e20; ivec4 bA, bB; int bm = -1;
uvec4 w = uvec4(0u); int at = 0;
float wt(int k, int m){ return m == 0 ? float(k * 9 + (k > 3 ? 1 : 0)) : float((k << 2 | k >> 2) + (k > 7 ? 1 : 0)); }   // m 0: 8 steps, else 16
void put(uint v, int n){ int i = at >> 5, s = at & 31; w[i] |= v << s; if (s + n > 32) w[i + 1] |= v >> (32 - s); at += n; }
void putW(uint v, int n, int from){ for (int b = 0; b < n; b++) if ((v >> b & 1u) != 0u) { int p = 127 - (from + b); w[p >> 5] |= 1u << (p & 31); } }
uint q(float v, int row){ return texelFetch(uQ, ivec2(int(v + .5), row), 0).r; }
void tryP(vec4 a, vec4 b, int m){   // m 0: RGBA 192 levels 8 steps; 1: RGBA 48 levels 16 steps; 2: RGB 192 levels 16 steps
  int row = m == 1 ? 1 : 0; float n = m == 0 ? 7. : 15.; uvec4 qa, qb; vec4 ea, eb;
  for (int c = 0; c < 4; c++) { qa[c] = q(a[c], row); qb[c] = q(b[c], row); ea[c] = float(qa[c] >> 16); eb[c] = float(qb[c] >> 16); }
  if (m == 2) { ea.w = eb.w = 255.; }
  vec4 d = eb - ea; float dd = dot(d, d), e = 0.;
  for (int i = 0; i < 16; i++) { float t = dd > 0. ? clamp(dot(P[i] - ea, d) / dd, 0., 1.) : 0.; int k = int(t * n + .5); vec4 c = ea + d * (wt(k, m) / 64.) - P[i]; e += dot(c, c); ix[i] = k; }
  if (e < bestE) { bestE = e; bA = ivec4(qa); bB = ivec4(qb); bm = m; bx = ix; }
}
void main(){
  ivec2 b = ivec2(gl_FragCoord.xy) * 4; vec4 lo = vec4(255.), hi = vec4(0.), m = vec4(0.);
  for (int i = 0; i < 16; i++) { ivec2 tx = b + ivec2(i & 3, i >> 2); if (uF > 0) tx.y = uSz.y - 1 - tx.y; tx = clamp(tx, ivec2(0), uMx); vec4 c = floor(texelFetch(uS, tx, uL) * 255. + .5); P[i] = c; lo = min(lo, c); hi = max(hi, c); m += c; }
  m /= 16.;
  if (lo == hi) { uvec4 c = uvec4(lo) * 257u; o = uvec4(0xfffffdfcu, 0xffffffffu, c.x | c.y << 16, c.z | c.w << 16); return; }   // one colour: a void-extent block
  vec4 ax; vec4 r0 = vec4(0.), r1 = r0, r2 = r0, r3 = r0;
  for (int i = 0; i < 16; i++) { vec4 d = P[i] - m; r0 += d * d.x; r1 += d * d.y; r2 += d * d.z; r3 += d * d.w; }
  { vec4 dg = vec4(r0.x, r1.y, r2.z, r3.w); ax = dg.x >= max(dg.y, max(dg.z, dg.w)) ? r0 : dg.y >= max(dg.z, dg.w) ? r1 : dg.z >= dg.w ? r2 : r3; }
  for (int k = 0; k < 6; k++) { vec4 n = vec4(dot(r0, ax), dot(r1, ax), dot(r2, ax), dot(r3, ax)); float l = max(max(abs(n.x), abs(n.y)), max(abs(n.z), abs(n.w))); if (l < 1e-6) break; ax = n / l; }
  float al = dot(ax, ax), t0 = 1e9, t1 = -1e9; if (al > 0.) ax /= sqrt(al);
  for (int i = 0; i < 16; i++) { float t = dot(P[i] - m, ax); t0 = min(t0, t); t1 = max(t1, t); }
  vec4 a0 = clamp(m + ax * t0, 0., 255.), e0 = clamp(m + ax * t1, 0., 255.); bool op = lo.w > 254.5;
  for (int md = op ? 2 : 0; md < (op ? 3 : 2); md++) {
    vec4 a = a0, e = e0;
    for (int it = 0; it < 3; it++) {
      tryP(a, e, md); if (it == 2) break;
      float A = 0., B = 0., C = 0.; vec4 X = vec4(0.), Y = vec4(0.);
      for (int i = 0; i < 16; i++) { float t = wt(ix[i], md) / 64., s = 1. - t; A += s * s; B += s * t; C += t * t; X += s * P[i]; Y += t * P[i]; }
      float D = A * C - B * B; if (abs(D) < 1e-4) break;
      a = clamp((C * X - B * Y) / D, 0., 255.); e = clamp((A * Y - B * X) / D, 0., 255.);
    }
  }
  // the first endpoint must not be the brighter one (the decoder reads that as another colour mode)
  ivec3 va = bA.xyz >> 16, vb = bB.xyz >> 16; bool sw = vb.x + vb.y + vb.z < va.x + va.y + va.z; if (sw) { ivec4 t = bA; bA = bB; bB = t; }
  int nv = bm == 2 ? 6 : 8, mb = bm == 1 ? 4 : 6, top = bm == 0 ? 7 : 15, wb = bm == 0 ? 3 : 4;
  put(bm == 0 ? 0x53u : 0x242u, 11); put(0u, 2); put(bm == 2 ? 8u : 12u, 4);
  uint v[10]; for (int i = 0; i < 10; i++) v[i] = 0u; for (int i = 0; i < nv; i++) v[i] = uint((i & 1) == 0 ? bA[i >> 1] : bB[i >> 1]) & 0xffffu;
  for (int g = 0; g * 5 < nv; g++) { uint t = 0u, f = 1u; for (int i = 0; i < 5; i++) { t += (v[g * 5 + i] >> 8) * f; f *= 3u; } uint T = texelFetch(uQ, ivec2(int(t), 2), 0).r;
    for (int i = 0; i < 5 && g * 5 + i < nv; i++) { put(v[g * 5 + i] & 255u, mb); int s = i == 0 ? 0 : i == 1 ? 2 : i == 2 ? 4 : i == 3 ? 5 : 7, n = i == 2 || i == 4 ? 1 : 2; put(T >> s & (n == 2 ? 3u : 1u), n); } }
  for (int i = 0; i < 16; i++) putW(uint(sw ? top - bx[i] : bx[i]), wb, i * wb);
  o = w;
}`;
// the tables the ASTC encoder reads: for each 0..255 the nearest endpoint the format can hold (code: trit << 8 | bits, value << 16), and the packing of five trits
function astcTable() {
  const d = new Uint32Array(256 * 3);
  [[6, 5], [4, 22]].forEach(([m, C], row) => {
    const all = [];
    for (let t = 0; t < 3; t++) for (let v = 0; v < 1 << m; v++) {
      const A = v & 1 ? 0x1ff : 0, h = v >> 1;   // h: the bits above the lowest
      const B = m === 6 ? h << 4 | h >> 4 : h << 6 | h;   // fedcb000f ; dcb000dcb
      let T = (t * C + B) ^ A; T = (A & 0x80) | (T >> 2); all.push([T, t << 8 | v]);
    }
    for (let x = 0; x < 256; x++) { let best = all[0]; for (const q of all) if (Math.abs(q[0] - x) < Math.abs(best[0] - x)) best = q; d[row * 256 + x] = best[1] | best[0] << 16; }
  });
  for (let T = 255; T >= 0; T--) { const b = (i) => T >> i & 1; let C, t0, t1, t2, t3, t4;
    if ((T >> 2 & 7) === 7) { C = (T >> 5 & 7) << 2 | T & 3; t4 = t3 = 2; } else { C = T & 31; if ((T >> 5 & 3) === 3) { t4 = 2; t3 = b(7); } else { t4 = b(7); t3 = T >> 5 & 3; } }
    const c = (i) => C >> i & 1;
    if ((C & 3) === 3) { t2 = 2; t1 = c(4); t0 = c(3) << 1 | c(2) & (c(3) ^ 1); } else if ((C >> 2 & 3) === 3) { t2 = t1 = 2; t0 = C & 3; } else { t2 = c(4); t1 = C >> 2 & 3; t0 = c(1) << 1 | c(0) & (c(1) ^ 1); }
    d[512 + t0 + t1 * 3 + t2 * 9 + t3 * 27 + t4 * 81] = T; }
  return d;
}
// the relief map of a page (Atlas.bake, the same sums) drawn by the graphics card: one quad per painting, at half size
const REL_VS = `#version 300 es
in vec4 aR; in float aB; uniform vec2 uT; flat out vec4 vR; flat out int vB;
void main(){ vec2 q = vec2(float(gl_VertexID & 1), float(gl_VertexID >> 1)); vec2 a = floor(aR.xy * .5), s = max(vec2(2.), floor(aR.zw * .5)); vR = aR; vB = int(aB); gl_Position = vec4((a + q * s) / uT * 2. - 1., 0., 1.); }`;
const REL_FS = `#version 300 es
precision highp float; precision highp int; precision highp sampler2D;
uniform sampler2D uS; uniform int uP; flat in vec4 vR; flat in int vB; out vec4 o;
void main(){
  ivec2 p = ivec2(gl_FragCoord.xy), a = ivec2(vR.xy) >> 1, s = max(ivec2(2), ivec2(vR.zw) >> 1), e = a + s - 1;
  if (uP == 0) {   // shrink the painting: alpha, and its light (premultiplied)
    vec2 u = clamp(vR.xy + (vec2(p - a) + .5) * vR.zw / vec2(s), vR.xy + .5, vR.xy + vR.zw - .5) - .5, f = fract(u); ivec2 i = ivec2(floor(u)), j = min(i + 1, ivec2(vR.xy + vR.zw) - 1);
    vec4 c = mix(mix(texelFetch(uS, i, 0), texelFetch(uS, ivec2(j.x, i.y), 0), f.x), mix(texelFetch(uS, ivec2(i.x, j.y), 0), texelFetch(uS, j, 0), f.x), f.y);
    o = vec4(c.a, dot(c.rgb, vec3(.3, .59, .11)), 0., 1.); return; }
  if (uP < 5) {   // box blurs, across then down, twice: the silhouette wide, the brushwork one pixel (once)
    ivec2 d = (uP & 1) == 1 ? ivec2(1, 0) : ivec2(0, 1); float m = 0., l = 0.;
    for (int k = -vB; k <= vB; k++) { ivec2 q = p + d * k; if (all(greaterThanEqual(q, a)) && all(lessThanEqual(q, e))) { vec2 t = texelFetch(uS, q, 0).rg; m += t.r; if (abs(k) < 2) l += t.g; } }
    o = vec4(m / float(2 * vB + 1), uP < 3 ? l / 3. : texelFetch(uS, p, 0).g, 0., 1.); return; }
  vec2 xp = texelFetch(uS, ivec2(min(p.x + 1, e.x), p.y), 0).rg, xm = texelFetch(uS, ivec2(max(p.x - 1, a.x), p.y), 0).rg, yp = texelFetch(uS, ivec2(p.x, min(p.y + 1, e.y)), 0).rg, ym = texelFetch(uS, ivec2(p.x, max(p.y - 1, a.y)), 0).rg;
  float S = float(vB) * 1.7; vec2 n = vec2(-dot(xp - xm, vec2(S, 2.6)), dot(yp - ym, vec2(S, 2.6))); float l = 1. / sqrt(dot(n, n) + 1.); o = vec4(n * l * .5 + .5, l * .5 + .5, 1.);
}`;
const FORMATS = [['bc7', 'EXT_texture_compression_bptc', 0x8E8C, FS_BC7], ['astc', 'WEBGL_compressed_texture_astc', 0x93B0, FS_ASTC]];
const log2 = (n) => Math.round(Math.log2(n));
export class Packer {
  static get lite() { if (this._lite === undefined) { const m = typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches, g = typeof navigator !== 'undefined' && navigator.deviceMemory; this._lite = !!m || (!!g && g < 4); } return this._lite; }   // phones, tablets, small machines
  static for(r) { return r.__packer || (r.__packer = new Packer(r)); }
  constructor(r) {
    this.r = r; this.live = new Set(); this.bad = new Set(); this.ok = false; this.srcs = {}; this.copies = [];
    this.want = typeof location !== 'undefined' ? new URLSearchParams(location.search).get('texpack') : null;
    if (this.want === '1') { this.want = null; this.force = true; } else this.force = !!this.want;   // ?texpack=1 (or a format's name): packed whatever the graphics run on
    const t0 = performance.now(); this.init(); this.msInit = performance.now() - t0;
    // after a lost context three uploads every texture again from its image; the packed pages have none, so they are put back from their own copy
    r.domElement.addEventListener('webglcontextlost', () => { this.ok = false; this.srcs = {}; this.copies = []; });
    r.domElement.addEventListener('webglcontextrestored', () => { this.init(); this.vao = null; for (const p of this.live) this.restore(p); this.r.resetState(); });
  }
  // the encoders start building (the driver does that on the side) as the first chapter starts to load; ready() asks for the result when the first page is done
  init() {
    const gl = this.gl = this.r.getContext(); this.ok = this.tested = false; this.srcs = {}; this.relP = null; this.ax = null; this.reo = null; this.chk = null; this.noFix = typeof location !== 'undefined' && new URLSearchParams(location.search).get('tpfix') === '0';
    this.off = this.want === '0' ? 'asked' : gl.isContextLost() || !gl.texStorage2D ? 'context' : !this.force && this.d3d(gl) ? 'direct3d' : ''; if (this.off) return;
    const c = FORMATS.find(([name, ext]) => !this.bad.has(name) && (!this.want || this.want === name) && gl.getExtension(ext)); if (!c) { this.off = 'no format'; return; }
    [this.name, , this.fmt] = c; this.prog = this.build(c[3]); this.relP = gl.getExtension('EXT_color_buffer_float') ? { p: this.build(REL_FS, REL_VS) } : null; this.ok = true;
  }
  // On Direct3D (every Windows browser) building the encoder held the start up for 20 s and more: the pages stay plain there. A Windows browser that hides its
  // renderer's name counts too
  d3d(gl) {
    let s = ''; try { const e = gl.getExtension('WEBGL_debug_renderer_info'); s = String(gl.getParameter(e ? e.UNMASKED_RENDERER_WEBGL : gl.RENDERER) || ''); } catch (e) { /* hidden */ }
    return /Direct3D|D3D\d/i.test(s) || (/Windows/.test(navigator.userAgent) && !/OpenGL|Vulkan/i.test(s));
  }
  get way() { return this.ok ? this.name : 'plain: ' + (Packer.said || this.off); }   // which way it went, for the boot event
  ready() {
    while (this.ok && !this.tested) {
      const gl = this.gl, at = (p, o) => { for (const k in o) o[k] = gl.getUniformLocation(p, o[k]); return o; }; let t = 999;
      try {
        if (this.linked(this.prog)) {
          this.u = at(this.prog, { S: 'uS', L: 'uL', Z: 'uSz', Q: 'uQ', F: 'uF', M: 'uMx' }); this.vao = gl.createVertexArray(); this.tab = null;
          if (this.name === 'astc') { this.store(); this.tab = gl.createTexture(); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, this.tab); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.R32UI, 256, 3); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, 256, 3, gl.RED_INTEGER, gl.UNSIGNED_INT, astcTable()); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST); }
          this.why = ''; t = this.test(); if (this.why) t = 997;
        }
        if (this.relP) { const q = this.relP.p; if (this.linked(q)) { at(q, Object.assign(this.relP, { S: 'uS', P: 'uP', T: 'uT' })); this.relP.p = q; this.relP.R = gl.getAttribLocation(q, 'aR'); this.relP.B = gl.getAttribLocation(q, 'aB'); } else { this.say('relief ' + this.why); this.relP = null; } }
      } catch (e) { console.info('texpack', e); }
      this.worst = t; this.r.resetState();
      if (t <= 16) this.tested = true; else { console.info(`texpack: ${this.name} failed its self-test here (${t}), not used`); this.say(`self-test ${t} ${this.why || ''}`); this.bad.add(this.name); this.init(); }
    }
    return this.ok;
  }
  // why packing was given up or a page left plain: once a session, so the field shows it
  say(why) { if (Packer.said) return; Packer.said = why; console.warn('texpack: plain pages, ' + why); try { const t = window.Tesana; if (t && typeof t.track === 'function') t.track('gfx', { reason: 'texpack', error: (this.name + ' ' + why).slice(0, 80) }); } catch (e) { /* never let a measurement break the page */ } }
  whole() { const gl = this.gl; if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) this.why = this.why || 'framebuffer incomplete'; }
  // packs one page and looks whether the card minded (an error, an incomplete framebuffer, a lost context, an exception): then the page is given back
  // unpacked (false: it is drawn from its plain picture) and packing stops for this session
  sure(tex, f) {
    if (!this.ready()) return false; const gl = this.gl; while (gl.getError()) { /* (not ours) */ } this.why = ''; let done = false;
    try { done = f(); } catch (e) { this.why = this.why || 'threw ' + e; }
    const err = gl.getError(), why = gl.isContextLost() ? 'context lost' : this.why || (err ? 'gl error ' + err : ''); if (!why) return done;
    this.free(tex); this.ok = false; this.say(why); this.r.resetState(); return false;
  }
  build(fs, vs = VS) {
    const gl = this.gl, sh = (t, s) => { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); return x; }, p = gl.createProgram();
    gl.attachShader(p, sh(gl.VERTEX_SHADER, vs)); const f = sh(gl.FRAGMENT_SHADER, fs); gl.attachShader(p, f); gl.linkProgram(p);
    p.fs = f; return p;
  }
  // (on Windows a program can count as linked and still hold a compile error: its first draw then takes the whole context down)
  linked(p) { const gl = this.gl, log = gl.getProgramInfoLog(p) || ''; if (gl.getProgramParameter(p, gl.LINK_STATUS) && !/\berror(:| [XC]\d)/i.test(log)) return true; this.why = 'program ' + log.replace(/\s+/g, ' ').slice(0, 50); console.info('texpack: not built', gl.getProgramInfoLog(p), gl.getShaderInfoLog(p.fs)); return false; }
  store(flip = false, premul = false) { const gl = this.gl; gl.bindBuffer(gl.PIXEL_UNPACK_BUFFER, null); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, flip); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, premul); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4); for (const k of ['ROW_LENGTH', 'SKIP_ROWS', 'SKIP_PIXELS', 'IMAGE_HEIGHT', 'SKIP_IMAGES']) gl.pixelStorei(gl['UNPACK_' + k], 0); gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.BROWSER_DEFAULT_WEBGL); }
  plain() { const gl = this.gl; for (const k of [gl.BLEND, gl.DEPTH_TEST, gl.CULL_FACE, gl.SCISSOR_TEST, gl.STENCIL_TEST]) gl.disable(k); gl.colorMask(true, true, true, true); gl.bindVertexArray(this.vao); }
  // a small known picture (soft alpha, colour ramps, a hard edge; a height that is no multiple of 4) through the whole path and back
  test() {
    while (this.gl.getError()) { /* (not ours) */ }
    const gl = this.gl, S = 64, H = this.name === 'bc7' ? 48 : 46, d = new Uint8Array(S * H * 4);
    for (let y = 0; y < H; y++) for (let x = 0; x < S; x++) { const i = (y * S + x) * 4, a = x < 16 ? 0 : x < 32 ? y * 5 : 255, k = x >= 48 && (x >> 1 & 1) ? 0.5 : 1; d[i] = a * (x / S) * k; d[i + 1] = a * (y / H) * k; d[i + 2] = a * (1 - x / S) * k; d[i + 3] = a; }
    const src = gl.createTexture(); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, src); this.store(); gl.texStorage2D(gl.TEXTURE_2D, 7, gl.RGBA8, S, H); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, S, H, gl.RGBA, gl.UNSIGNED_BYTE, d); gl.generateMipmap(gl.TEXTURE_2D);
    const t = this.encode(src, S, H, true), p = this.build('#version 300 es\nprecision highp float; uniform sampler2D uS; out vec4 o; void main(){ o = texelFetch(uS, ivec2(gl_FragCoord.xy), 0); }');
    const fb = gl.createFramebuffer(), c = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, c); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, S, H); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, c, 0);
    gl.useProgram(p); this.plain(); gl.bindTexture(gl.TEXTURE_2D, t); gl.viewport(0, 0, S, H); gl.drawArrays(gl.TRIANGLES, 0, 3);
    const o = new Uint8Array(S * H * 4); gl.readPixels(0, 0, S, H, gl.RGBA, gl.UNSIGNED_BYTE, o); let bad = 0; for (let i = 0; i < o.length; i++) bad = Math.max(bad, Math.abs(o[i] - d[i]));
    if (gl.getError()) bad = 998;
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.deleteFramebuffer(fb); for (const x of [c, src, t]) gl.deleteTexture(x); gl.deleteProgram(p);
    return bad;
  }
  // src: a W x H RGBA8 texture with all its mipmaps (mips: false, only its first level). skip: leave out the finest `skip` levels.
  // keep: an object that receives a way to copy the packed data out later (see copyOut)
  encode(src, W, H, mips = true, keep = null, skip = 0, flip = false) {
    const H0 = H; if (this.name === 'bc7') H = (H + 3) & ~3;   // (WebGL takes BC7 only in whole blocks: up to three more rows under the picture, its last one repeated)
    const gl = this.gl, lv = mips ? log2(W) + 1 : 1 + skip, jobs = []; let bytes = 0;
    for (let l = skip; l < lv; l++) { const w = Math.max(1, W >> l), h = Math.max(1, H >> l), bw = (w + 3) >> 2, bh = (h + 3) >> 2; jobs.push({ l: l - skip, sl: l, w, h, bw, bh, at: bytes }); bytes += bw * bh * 16; }
    const j0 = jobs[0], rt = gl.createTexture(), fb = gl.createFramebuffer(), pbo = gl.createBuffer();
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, rt); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA32UI, j0.bw, j0.bh); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, rt, 0); this.whole();
    gl.bindBuffer(gl.PIXEL_PACK_BUFFER, pbo); gl.bufferData(gl.PIXEL_PACK_BUFFER, bytes, gl.STREAM_COPY); gl.pixelStorei(gl.PACK_ALIGNMENT, 4); for (const k of ['ROW_LENGTH', 'SKIP_ROWS', 'SKIP_PIXELS']) gl.pixelStorei(gl['PACK_' + k], 0);
    this.plain(); gl.useProgram(this.prog); gl.uniform1i(this.u.S, 0); gl.uniform1i(this.u.F, flip ? 1 : 0); gl.bindSampler(0, null);
    if (this.tab) { gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, this.tab); gl.bindSampler(1, null); gl.uniform1i(this.u.Q, 1); gl.activeTexture(gl.TEXTURE0); }
    gl.bindTexture(gl.TEXTURE_2D, src); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mips ? gl.NEAREST_MIPMAP_NEAREST : gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    // (own1217) twice on the test machines the empty blocks of whole pages came out unwritten (lavender boxes behind every sprite, see mend): each level now
    // starts as clear blocks, pack() compares the result with its source (check), and the data is looked through for blocks nobody wrote (mend)
    const clear = new Uint32Array(this.name === 'bc7' ? [64, 0, 0, 0] : [0xfffffdfc, 0xffffffff, 0, 0]);
    for (const j of jobs) { if (!this.noFix) gl.clearBufferuiv(gl.COLOR, 0, clear); gl.viewport(0, 0, j.bw, j.bh); gl.uniform1i(this.u.L, j.sl); gl.uniform2i(this.u.Z, j.w, j.h); gl.uniform2i(this.u.M, j.w - 1, Math.max(1, H0 >> j.sl) - 1);
      for (let y = 0; y < j.bh; y += 128) { gl.enable(gl.SCISSOR_TEST); gl.scissor(0, y, j.bw, 128); gl.drawArrays(gl.TRIANGLES, 0, 3); if (j.bh > 128) gl.flush(); } gl.disable(gl.SCISSOR_TEST);   // (in strips, so a slow graphics chip never works on one draw for long)
      gl.readPixels(0, 0, j.bw, j.bh, gl.RGBA_INTEGER, gl.UNSIGNED_INT, j.at); }
    gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.deleteFramebuffer(fb); gl.deleteTexture(rt);
    const t = this.alloc(jobs); gl.bindBuffer(gl.PIXEL_UNPACK_BUFFER, pbo);
    for (const j of jobs) gl.compressedTexSubImage2D(gl.TEXTURE_2D, j.l, 0, 0, j.w, j.h, this.fmt, j.bw * j.bh * 16, j.at);
    gl.bindBuffer(gl.PIXEL_UNPACK_BUFFER, null);
    if (keep) { keep.jobs = jobs; keep.bytes = bytes; this.copies.push({ keep, pbo }); } else gl.deleteBuffer(pbo);
    return t;
  }
  // is the packed page the page it was made from? 128 x 128 places all over it, compared on the card; returns how many are far off
  check(src, dst, W, H0, flip, sl) {
    const gl = this.gl, H = this.name === 'bc7' ? (H0 + 3) & ~3 : H0, w = Math.max(1, W >> sl), h = Math.max(1, H >> sl), N = 128;
    const p = this.chk || (this.chk = this.build('#version 300 es\nprecision highp float; precision highp int; precision highp sampler2D; uniform sampler2D uS, uD; uniform ivec4 uW; uniform int uL; out vec4 o; void main(){ ivec2 c = ivec2(gl_FragCoord.xy), q = ivec2((vec2(c) + fract(vec2(c.yx) * vec2(.754877, .569840))) * vec2(uW.xy) / 128.); q = min(q, uW.xy - 1); ivec2 s = ivec2(q.x, min(uW.w > 0 ? uW.y - 1 - q.y : q.y, uW.z - 1)); vec4 d = abs(texelFetch(uD, q, 0) - texelFetch(uS, s, uL)); o = vec4(max(max(d.r, d.g), max(d.b, d.a)) > .4 ? 1. : 0.); }'));
    if (!p.ok && !(p.ok = this.linked(p))) return N * N;
    const t = gl.createTexture(), fb = gl.createFramebuffer(), o = new Uint8Array(N * N * 4), U = (n) => gl.getUniformLocation(p, n);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, N, N); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
    this.plain(); gl.useProgram(p); gl.bindTexture(gl.TEXTURE_2D, src); gl.bindSampler(0, null); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, dst); gl.bindSampler(1, null);
    gl.uniform1i(U('uS'), 0); gl.uniform1i(U('uD'), 1); gl.uniform4i(U('uW'), w, h, Math.max(1, H0 >> sl), flip ? 1 : 0); gl.uniform1i(U('uL'), sl); gl.viewport(0, 0, N, N); gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.readPixels(0, 0, N, N, gl.RGBA, gl.UNSIGNED_BYTE, o); let bad = 0; for (let i = 0; i < o.length; i += 4) if (o[i] > 127) bad++;
    gl.bindTexture(gl.TEXTURE_2D, null); gl.activeTexture(gl.TEXTURE0); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.deleteFramebuffer(fb); gl.deleteTexture(t); return bad;
  }
  alloc(jobs) { const gl = this.gl, t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, jobs.length, this.fmt, jobs[0].w, jobs[0].h); this.store(); return t; }
  // a reusable RGBA8 texture to draw a page into before it is packed
  source(W, H, mips) { const gl = this.gl, k = W + 'x' + H + (mips ? 'm' : ''); gl.activeTexture(gl.TEXTURE0); if (this.srcs[k]) { gl.bindTexture(gl.TEXTURE_2D, this.srcs[k]); return this.srcs[k]; }
    for (const q in this.srcs) gl.deleteTexture(this.srcs[q]); this.srcs = {};   // one at a time: it is the largest thing around
    const t = this.srcs[k] = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, mips ? log2(W) + 1 : 1, gl.RGBA8, W, H); return t; }
  endBatch() { for (const q in this.srcs) this.gl.deleteTexture(this.srcs[q]); this.srcs = {}; this.copyOut(); this.r.resetState(); }
  // tex: a three texture whose image is a canvas or a picture, W x its first H rows. Its picture moves into a packed texture that three then uses as the uploaded one.
  // (uploaded the way it lies and turned over by the encoder: browsers differ on which rows a part of a turned-over picture is)
  // free: the image will be gone, so a copy of the packed data is kept for a lost context
  pack(tex, W, H, o = {}) { return this.sure(tex, () => this.packPage(tex, W, H, o)); }
  packPage(tex, W, H, o) {
    if (!this.ready() || (this.name === 'bc7' && W & 3)) return false;
    this.dirty = true;
    const gl = this.gl, P = this.r.properties, mips = tex.generateMipmaps, src = this.source(W, H, mips);
    this.store(false, tex.premultiplyAlpha); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, W, H, gl.RGBA, gl.UNSIGNED_BYTE, tex.image); if (mips) gl.generateMipmap(gl.TEXTURE_2D);
    const rec = { tex, aniso: tex.anisotropy, keep: o.free ? {} : null }; const sk = mips ? o.skip || 0 : 0; rec.gl = this.encode(src, W, H, mips, rec.keep, sk, tex.flipY);
    for (let n = 0; ; n++) {
      const bad = this.check(src, rec.gl, W, H, tex.flipY, sk); this.far = Math.max(this.far || 0, bad > 60 ? 0 : bad); if (bad <= 60) break;
      console.warn(`texpack: a packed page did not match its source (${bad} of 16384), ${n < 2 ? 'packed again' : 'left plain'}`); this.misses = (this.misses || 0) + 1;
      gl.deleteTexture(rec.gl); if (rec.keep) { const c = this.copies.findIndex((q) => q.keep === rec.keep); if (c >= 0) { gl.deleteBuffer(this.copies[c].pbo); this.copies.splice(c, 1); } rec.keep = {}; }
      if (n >= 2) { this.say('page unlike its source'); this.r.resetState(); return false; }
      rec.gl = this.encode(src, W, H, mips, rec.keep, sk, tex.flipY);
    }
    if (P.get(tex).__webglInit !== undefined) tex.dispose();   // (it was uploaded plain already)
    if (this.name === 'bc7' && H & 3) tex.vs = H / ((H + 3) & ~3);
    this.bind(rec); if (o.free) this.live.add(rec); tex.__pack = rec;
    return true;
  }
  // the relief page of the colour page that pack() has just drawn (its source texture still stands): rects [x, y, w, h] of the paintings that have relief
  packRelief(tex, S, H, rects, skip) { return this.sure(tex, () => this.packReliefPage(tex, S, H, rects, skip)); }
  packReliefPage(tex, S, H, rects, skip) {
    const gl = this.gl, P = this.relP, W2 = S >> 1, H2 = H >> 1, src = this.srcs[S + 'x' + H + 'm'], d = new Float32Array(rects.length * 5);
    rects.forEach((q, i) => { const w = Math.max(2, q[2] >> 1), h = Math.max(2, q[3] >> 1); d.set([q[0], q[1], q[2], q[3], Math.max(1, Math.min(10, Math.round(Math.min(w, h) * 0.045)))], i * 5); });
    const T = (f, lv) => { const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, lv, f, W2, H2); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST); return t; };
    const a = T(gl.RG32F, 1), b = T(gl.RG32F, 1), out = T(gl.RGBA8, log2(W2) + 1), fb = gl.createFramebuffer(), vao = gl.createVertexArray(), vb = gl.createBuffer();
    this.plain(); gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, d, gl.STATIC_DRAW);
    gl.enableVertexAttribArray(P.R); gl.vertexAttribPointer(P.R, 4, gl.FLOAT, false, 20, 0); gl.vertexAttribDivisor(P.R, 1); gl.enableVertexAttribArray(P.B); gl.vertexAttribPointer(P.B, 1, gl.FLOAT, false, 20, 16); gl.vertexAttribDivisor(P.B, 1);
    gl.useProgram(P.p); gl.uniform1i(P.S, 0); gl.uniform2f(P.T, W2, H2); gl.bindSampler(0, null); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.viewport(0, 0, W2, H2);
    const go = (from, to, p) => { gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, to, 0); this.whole(); gl.bindTexture(gl.TEXTURE_2D, from); gl.uniform1i(P.P, p); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, rects.length); };
    go(src, a, 0); go(a, b, 1); go(b, a, 2); go(a, b, 3); go(b, a, 4);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, out, 0); gl.clearColor(128 / 255, 128 / 255, 1, 1); gl.clear(gl.COLOR_BUFFER_BIT); go(a, out, 5);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.bindVertexArray(null); gl.deleteFramebuffer(fb); gl.deleteVertexArray(vao); gl.deleteBuffer(vb); gl.deleteTexture(a); gl.deleteTexture(b);
    gl.bindTexture(gl.TEXTURE_2D, out); gl.generateMipmap(gl.TEXTURE_2D);
    const rec = { tex, keep: {} }; rec.gl = this.encode(out, W2, H2, true, rec.keep, skip || 0, true); if (this.check(out, rec.gl, W2, H2, true, skip || 0) > 60) this.why = this.why || 'relief unlike its source'; gl.deleteTexture(out);
    if (this.r.properties.get(tex).__webglInit !== undefined) tex.dispose();
    this.bind(rec); this.live.add(rec); tex.__pack = rec; return true;
  }
  // one more painting in a page that is packed already (a chapter that paints something new in the middle of play): the page is opened again, H0 rows
  // growing to H, the painting put in at x, y, and packed once more. Slow (a tenth of a second or two), so better painted while the chapter is built
  amend(tex, W, H0, H, cv, x, y, relief) {
    const gl = this.gl, rec = tex.__pack; if (rec.keep.raw) this.wake([tex], Infinity);
    const src = this.source(W, H, true), fb = gl.createFramebuffer(), p = this.reo || (this.reo = this.build('#version 300 es\nprecision highp float; precision highp int; uniform sampler2D uS; uniform int uH; uniform vec4 uC; out vec4 o; void main(){ ivec2 p = ivec2(gl_FragCoord.xy), s = textureSize(uS, 0); o = p.y >= uH ? uC : texelFetch(uS, ivec2(p.x, uH - 1 - p.y) * s.y / uH, 0); }'));
    this.plain(); gl.useProgram(p); gl.bindSampler(0, null); gl.bindTexture(gl.TEXTURE_2D, rec.gl); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, src, 0);
    gl.uniform1i(gl.getUniformLocation(p, 'uS'), 0); gl.uniform1i(gl.getUniformLocation(p, 'uH'), H0); gl.uniform4f(gl.getUniformLocation(p, 'uC'), relief ? 0.502 : 0, relief ? 0.502 : 0, relief ? 1 : 0, relief ? 1 : 0); gl.viewport(0, 0, W, H); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.deleteFramebuffer(fb);
    gl.bindTexture(gl.TEXTURE_2D, src); this.store(false, tex.premultiplyAlpha); gl.texSubImage2D(gl.TEXTURE_2D, 0, x, y, gl.RGBA, gl.UNSIGNED_BYTE, cv); gl.generateMipmap(gl.TEXTURE_2D);
    const n = this.encode(src, W, H, true, rec.keep = {}, relief && Packer.lite && !Packer.half ? 1 : 0, true); gl.deleteTexture(rec.gl); rec.gl = n; this.bind(rec);
  }
  bind(rec) {
    const gl = this.gl, t = rec.tex, p = this.r.properties.get(t), mip = t.generateMipmaps, E = this.ax || (this.ax = gl.getExtension('EXT_texture_filter_anisotropic'));
    gl.bindTexture(gl.TEXTURE_2D, rec.gl); const W = (w) => (w === 1000 ? gl.REPEAT : w === 1002 ? gl.MIRRORED_REPEAT : gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mip ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, W(t.wrapS)); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, W(t.wrapT));
    if (E && t.anisotropy > 1) gl.texParameterf(gl.TEXTURE_2D, E.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(t.anisotropy, gl.getParameter(E.MAX_TEXTURE_MAX_ANISOTROPY_EXT)));
    p.__webglInit = true; p.__webglTexture = rec.gl; p.__version = t.version;
  }
  free(tex) { const rec = tex.__pack; if (!rec) return; tex.__pack = null; this.live.delete(rec); this.copies = this.copies.filter((c) => { if (c.keep !== rec.keep) return true; this.gl.deleteBuffer(c.pbo); return false; }); this.gl.deleteTexture(rec.gl); if (this.r.properties.get(tex).__webglTexture === rec.gl) this.r.properties.remove(tex); tex.vs = undefined; }
  // (own1217) a block that was never written is all zero: no BC7 mode, and the card then shows whatever it decoded last there (boxes behind the sprites, in the
  // relief map's lavender). Reading such a block gives a clean zero, so check() cannot see it: it is looked for in the data itself, and made a clear one
  mend(keep, a) {
    if (this.name !== 'bc7') return; const d = new Uint32Array(a.buffer); let n = 0; for (let i = 0; i < d.length; i += 4) if (!(d[i] & 255)) { d[i] = 64; d[i + 1] = d[i + 2] = d[i + 3] = 0; n++; }
    if (!n) return; this.mended = (this.mended || 0) + 1; console.warn(`texpack: ${n} blocks of a packed page were never written, put right`);
    for (const r of this.live) if (r.keep === keep && r.gl) this.fill(r, a.buffer);
  }
  // the packed data of the pages whose canvases are gone, kept to one side for a lost context: a Blob (the browser may keep it on disk), on phones plain
  // memory, where parked pages come back from it. At the end of a batch, still under the chapter's card: reading it back waits for the graphics card
  copyOut() {
    const gl = this.gl; for (const { keep, pbo } of this.copies) { const a = new Uint8Array(keep.bytes); gl.bindBuffer(gl.COPY_READ_BUFFER, pbo); gl.getBufferSubData(gl.COPY_READ_BUFFER, 0, a); gl.bindBuffer(gl.COPY_READ_BUFFER, null); gl.deleteBuffer(pbo); this.mend(keep, a);
      if (Packer.lite) keep.raw = a; else keep.data = new Blob([a]); } this.copies = [];
  }
  // (phones, World.park) textures of a place that is not showing: off the card, and back from the copy
  park(...texs) { if (!this.ok || !texs.every((t) => t.__pack && t.__pack.gl && !t.__pack.part && t.__pack.keep && t.__pack.keep.raw)) return false; for (const t of texs) { this.gl.deleteTexture(t.__pack.gl); t.__pack.gl = null; this.r.properties.get(t).__webglTexture = null; } this.r.resetState(); return true; }
  // back again, at most `budget` bytes now (the rest at the next call); true once all of them are whole
  wake(texs, budget) {
    const gl = this.gl; let all = true, used = false;
    for (const t of texs) { const rec = t.__pack; if (rec.gl && !rec.part) continue; if (budget <= 0) { all = false; break; } used = true;
      if (!rec.gl) { rec.gl = this.alloc(rec.keep.jobs); rec.part = [0, 0]; } else { gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, rec.gl); this.store(); }
      const J = rec.keep.jobs, p = rec.part;
      while (p[0] < J.length && budget > 0) { const j = J[p[0]], row = j.bw * 16, n = Math.min(j.bh - p[1], Math.max(1, Math.floor(budget / row))), y = p[1] * 4;
        gl.compressedTexSubImage2D(gl.TEXTURE_2D, j.l, 0, y, j.w, Math.min(n * 4, j.h - y), this.fmt, new Uint8Array(rec.keep.raw.buffer, j.at + p[1] * row, n * row)); budget -= n * row; p[1] += n; if (p[1] >= j.bh) { p[0]++; p[1] = 0; } }
      if (p[0] >= J.length) { rec.part = null; this.bind(rec); } else all = false; }
    if (used) this.r.resetState(); return all;
  }
  fill(rec, b) { const gl = this.gl; gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, rec.gl); this.store(); for (const j of rec.keep.jobs) gl.compressedTexSubImage2D(gl.TEXTURE_2D, j.l, 0, 0, j.w, j.h, this.fmt, new Uint8Array(b, j.at, j.bw * j.bh * 16)); }
  restore(rec) {
    const gl = this.gl; rec.gl = null; rec.part = null; if (!rec.keep || !rec.keep.jobs || !gl.getExtension(this.name === 'astc' ? 'WEBGL_compressed_texture_astc' : 'EXT_texture_compression_bptc')) return;
    rec.gl = this.alloc(rec.keep.jobs); this.bind(rec); if (rec.keep.raw) this.fill(rec, rec.keep.raw.buffer); if (!rec.keep.data) return;
    rec.keep.data.arrayBuffer().then((b) => { if (rec.tex.__pack !== rec || gl.isContextLost()) return; this.fill(rec, b); this.r.resetState(); });
  }
}
