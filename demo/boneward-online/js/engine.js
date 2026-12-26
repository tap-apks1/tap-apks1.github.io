'use strict';
// =====================================================================
//  Tiny WebGL renderer with a PS2-era look:
//  low internal resolution, nearest-neighbour textures, vertex snapping,
//  per-pixel point lights + flashlight, distance fog, ordered dithering.
//  Everything is drawn as boxes pushed into a few dynamic vertex batches.
// =====================================================================
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
const rnd = (a, b) => a + Math.random() * (b - a);
function hashStr(s) { let h = 2166136261 >>> 0; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
function makeRng(seed) {
  let a = seed >>> 0;
  const f = () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  f.int = n => Math.floor(f() * n);
  f.range = (lo, hi) => lo + f() * (hi - lo);
  f.pick = arr => arr[Math.floor(f() * arr.length)];
  f.shuffle = arr => { for (let i = arr.length - 1; i > 0; i--) { const j = Math.floor(f() * (i + 1)); const tmp = arr[i]; arr[i] = arr[j]; arr[j] = tmp; } return arr; };
  return f;
}
function norm3(v) { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; }
function cross3(a, b) { return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; }
function dot3(a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }

function mat4Persp(fovy, aspect, near, far) {
  const f = 1 / Math.tan(fovy / 2), nf = 1 / (near - far);
  return new Float32Array([f / aspect, 0, 0, 0, 0, f, 0, 0, 0, 0, (far + near) * nf, -1, 0, 0, 2 * far * near * nf, 0]);
}
function mat4View(eye, f) {
  const s = norm3(cross3(f, [0, 1, 0])), u = cross3(s, f);
  return new Float32Array([s[0], u[0], -f[0], 0, s[1], u[1], -f[1], 0, s[2], u[2], -f[2], 0,
    -dot3(s, eye), -dot3(u, eye), dot3(f, eye), 1]);
}
function mulVec4(m, x, y, z) {
  return [m[0] * x + m[4] * y + m[8] * z + m[12], m[1] * x + m[5] * y + m[9] * z + m[13], m[2] * x + m[6] * y + m[10] * z + m[14], m[3] * x + m[7] * y + m[11] * z + m[15]];
}

// ---------------------------------------------------------------------
const VSTRIDE = 14;
const FACE_AX = [0, 1, 2, 1, 2, 0, 2, 0, 1];
const CORN = [-1, -1, 1, -1, 1, 1, -1, 1], TRI = [0, 1, 2, 0, 2, 3], TRI_R = [0, 2, 1, 0, 3, 2];
// scratch axes for Batch.box9: [Ax,Ay,Az, Bx,By,Bz, Cx,Cy,Cz] (v1.7: no per-box arrays, so no garbage per frame)
const BOX_AX = new Float64Array(9);
class Batch {
  constructor(gl, cap) { this.gl = gl; this.d = new Float32Array((cap || 8192) * VSTRIDE); this.n = 0; this.buf = gl.createBuffer(); this.static = false; this.dirty = true; this.gpuCap = 0; }
  reset() { this.n = 0; this.dirty = true; }
  grow(k) {
    if ((this.n + k) * VSTRIDE <= this.d.length) return;
    let L = this.d.length * 2; while ((this.n + k) * VSTRIDE > L) L *= 2;
    const nd = new Float32Array(L); nd.set(this.d); this.d = nd;
  }
  // box centred at c with half-axis vectors A,B,C. wuv>0 = world-space UVs with that texture size (m)
  box(cx, cy, cz, A, B, C, r, g, b, e, tile, wuv) {
    this.box9(cx, cy, cz, A[0], A[1], A[2], B[0], B[1], B[2], C[0], C[1], C[2], r, g, b, e, tile, wuv);
  }
  // same box, axes given as 9 numbers (allocation-free)
  box9(cx, cy, cz, ax, ay, az, bx, by, bz, qx, qy, qz, r, g, b, e, tile, wuv) {
    this.grow(36);
    const X = BOX_AX; X[0] = ax; X[1] = ay; X[2] = az; X[3] = bx; X[4] = by; X[5] = bz; X[6] = qx; X[7] = qy; X[8] = qz;
    const tx = tile & 7, ty = 7 - (tile >> 3), d = this.d;
    let o = this.n * VSTRIDE;
    for (let f = 0; f < 3; f++) {
      const n = FACE_AX[f * 3] * 3, u = FACE_AX[f * 3 + 1] * 3, w = FACE_AX[f * 3 + 2] * 3;
      const N0 = X[n], N1 = X[n + 1], N2 = X[n + 2], U0 = X[u], U1 = X[u + 1], U2 = X[u + 2], V0 = X[w], V1 = X[w + 1], V2 = X[w + 2];
      const nl = Math.sqrt(N0 * N0 + N1 * N1 + N2 * N2) || 1;
      // winding: (U x V) . N decides whether corner order 0-1-2 is counter-clockwise seen from outside.
      // Works for mirrored transforms too (e.g. the view-model basis), so back-face culling is always correct.
      const hand = (U1 * V2 - U2 * V1) * N0 + (U2 * V0 - U0 * V2) * N1 + (U0 * V1 - U1 * V0) * N2;
      for (let s = -1; s <= 1; s += 2) {
        const nx = N0 * s / nl, ny = N1 * s / nl, nz = N2 * s / nl;
        const ox = cx + N0 * s, oy = cy + N1 * s, oz = cz + N2 * s;
        const anx = Math.abs(nx), any = Math.abs(ny), anz = Math.abs(nz);
        const mode = anx >= any && anx >= anz ? 0 : (any >= anz ? 1 : 2);
        const T = hand * s >= 0 ? TRI : TRI_R;
        for (let q = 0; q < 6; q++) {
          const ci = T[q], su = CORN[ci * 2], sv = CORN[ci * 2 + 1];
          const px = ox + U0 * su + V0 * sv, py = oy + U1 * su + V1 * sv, pz = oz + U2 * su + V2 * sv;
          let uu, vv;
          if (wuv) { if (mode === 0) { uu = pz; vv = py; } else if (mode === 1) { uu = px; vv = pz; } else { uu = px; vv = py; } uu /= wuv; vv /= wuv; }
          else { uu = (su + 1) * 0.4999; vv = (sv + 1) * 0.4999; }
          d[o] = px; d[o + 1] = py; d[o + 2] = pz; d[o + 3] = nx; d[o + 4] = ny; d[o + 5] = nz;
          d[o + 6] = uu; d[o + 7] = vv; d[o + 8] = tx; d[o + 9] = ty; d[o + 10] = r; d[o + 11] = g; d[o + 12] = b; d[o + 13] = e;
          o += VSTRIDE;
        }
      }
    }
    this.n += 36; this.dirty = true;
  }
  // single quad centred at c, spanning ±U ±V, facing n (unit normal). World-space UVs (wuv metres).
  face(cx, cy, cz, U, V, n, col, e, tile, wuv) {
    this.grow(6);
    const tx = tile & 7, ty = 7 - (tile >> 3), d = this.d; let o = this.n * VSTRIDE;
    const hand = (U[1] * V[2] - U[2] * V[1]) * n[0] + (U[2] * V[0] - U[0] * V[2]) * n[1] + (U[0] * V[1] - U[1] * V[0]) * n[2];
    const T = hand >= 0 ? TRI : TRI_R, an = [Math.abs(n[0]), Math.abs(n[1]), Math.abs(n[2])];
    const mode = an[0] >= an[1] && an[0] >= an[2] ? 0 : (an[1] >= an[2] ? 1 : 2);
    for (let q = 0; q < 6; q++) {
      const ci = T[q], su = CORN[ci * 2], sv = CORN[ci * 2 + 1];
      const px = cx + U[0] * su + V[0] * sv, py = cy + U[1] * su + V[1] * sv, pz = cz + U[2] * su + V[2] * sv;
      let u, v; if (mode === 0) { u = pz; v = py; } else if (mode === 1) { u = px; v = pz; } else { u = px; v = py; } u /= wuv; v /= wuv;
      d[o] = px; d[o + 1] = py; d[o + 2] = pz; d[o + 3] = n[0]; d[o + 4] = n[1]; d[o + 5] = n[2];
      d[o + 6] = u; d[o + 7] = v; d[o + 8] = tx; d[o + 9] = ty; d[o + 10] = col[0]; d[o + 11] = col[1]; d[o + 12] = col[2]; d[o + 13] = e || 0;
      o += VSTRIDE;
    }
    this.n += 6; this.dirty = true;
  }
  // axis-aligned box split into pieces no larger than step (m) along x/y/z — gives vertex lighting enough vertices
  aabbT(x0, y0, z0, x1, y1, z1, col, e, tile, wuv, step) {
    const nx = Math.max(1, Math.ceil((x1 - x0) / step - 1e-6)), ny = Math.max(1, Math.ceil((y1 - y0) / step - 1e-6)), nz = Math.max(1, Math.ceil((z1 - z0) / step - 1e-6));
    const sx = (x1 - x0) / nx, sy = (y1 - y0) / ny, sz = (z1 - z0) / nz;
    for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) for (let k = 0; k < nz; k++)
      this.aabb(x0 + i * sx, y0 + j * sy, z0 + k * sz, x0 + (i + 1) * sx, y0 + (j + 1) * sy, z0 + (k + 1) * sz, col, e, tile, wuv);
  }
  // horizontal grid of quads (floor: up=true faces +y, ceiling: up=false faces -y)
  gridY(x0, z0, x1, z1, y, up, col, e, tile, wuv, step) {
    const nx = Math.max(1, Math.ceil((x1 - x0) / step - 1e-6)), nz = Math.max(1, Math.ceil((z1 - z0) / step - 1e-6));
    const sx = (x1 - x0) / nx, sz = (z1 - z0) / nz, n = up ? [0, 1, 0] : [0, -1, 0];
    for (let i = 0; i < nx; i++) for (let k = 0; k < nz; k++)
      this.face(x0 + (i + 0.5) * sx, y, z0 + (k + 0.5) * sz, [sx / 2, 0, 0], [0, 0, sz / 2], n, col, e, tile, wuv);
  }
  // axis aligned box from min/max corners
  aabb(x0, y0, z0, x1, y1, z1, col, e, tile, wuv) {
    const hx = (x1 - x0) / 2, hy = (y1 - y0) / 2, hz = (z1 - z0) / 2;
    this.box9(x0 + hx, y0 + hy, z0 + hz, hx, 0, 0, 0, hy, 0, 0, 0, hz, col[0], col[1], col[2], e || 0, tile, wuv);
  }
  // simple centred axis-aligned cube
  cube(x, y, z, hx, hy, hz, col, e, tile) { this.box9(x, y, z, hx, 0, 0, 0, hy, 0, 0, 0, hz, col[0], col[1], col[2], e || 0, tile || 9, 0); }
  // box rotated around Y by angle a
  ybox(x, y, z, hx, hy, hz, a, col, e, tile) {
    const c = Math.cos(a), s = Math.sin(a);
    this.box9(x, y, z, c * hx, 0, -s * hx, 0, hy, 0, s * hz, 0, c * hz, col[0], col[1], col[2], e || 0, tile == null ? 9 : tile, 0);
  }
  // beam box between two points with thickness t
  beam(a, b, t, col, e, tile, ref) {
    const t1 = Array.isArray(t) ? t[0] : t, t2 = Array.isArray(t) ? t[1] : t;
    this.beam6(a[0], a[1], a[2], b[0], b[1], b[2], t1, t2, col, e, tile, ref);
  }
  // beam between two points given as numbers (allocation-free)
  beam6(ax, ay, az, bx, by, bz, t1, t2, col, e, tile, ref) {
    const hx = (bx - ax) / 2, hy = (by - ay) / 2, hz = (bz - az) / 2;
    const hl = Math.sqrt(hx * hx + hy * hy + hz * hz) || 1, dx = hx / hl, dy = hy / hl, dz = hz / hl;
    let rx = 0, ry = 1, rz = 0; if (ref) { rx = ref[0]; ry = ref[1]; rz = ref[2]; }
    if (Math.abs(dx * rx + dy * ry + dz * rz) > 0.95) { rx = 1; ry = 0; rz = 0; }
    // s1 = norm(dir x r), s2 = dir x s1
    let s1x = dy * rz - dz * ry, s1y = dz * rx - dx * rz, s1z = dx * ry - dy * rx; const sl = Math.sqrt(s1x * s1x + s1y * s1y + s1z * s1z) || 1; s1x /= sl; s1y /= sl; s1z /= sl;
    const s2x = dy * s1z - dz * s1y, s2y = dz * s1x - dx * s1z, s2z = dx * s1y - dy * s1x;
    this.box9(ax + hx, ay + hy, az + hz, hx, hy, hz, s1x * t1, s1y * t1, s1z * t1, s2x * t2, s2y * t2, s2z * t2, col[0], col[1], col[2], e || 0, tile == null ? 9 : tile, 0);
  }
}

// ---------------------------------------------------------------------
const VS = `
attribute vec3 aP; attribute vec3 aN; attribute vec2 aUV; attribute vec2 aT; attribute vec4 aC;
uniform mat4 uProj; uniform mat4 uView; uniform float uSnap; uniform vec2 uRes;
varying vec3 vW; varying vec3 vN; varying vec2 vUV; varying vec2 vT; varying vec4 vC; varying float vD;
void main(){
  vec4 vp = uView * vec4(aP,1.0); vec4 cp = uProj * vp;
  if(uSnap > 0.5 && cp.w > 0.05){ vec2 s = uRes * 0.5; cp.xy = floor(cp.xy / cp.w * s + 0.5) / s * cp.w; }
  gl_Position = cp; vW = aP; vN = aN; vUV = aUV; vT = aT; vC = aC; vD = -vp.z;
}`;
// shared lighting: only the first uNL lights are used, and lights out of range are skipped
const LIGHT_UNI = `uniform vec3 uAmb; uniform vec4 uLP[8]; uniform vec3 uLC[8]; uniform float uNL; uniform vec3 uCam; uniform vec3 uFlD; uniform vec3 uFlC; uniform float uFlLo;`;
// lampLight = ambient + point lights, flashLight = the player's torch. Hybrid mode runs the
// first per vertex and only the torch per pixel, so its sharp cone survives at a fraction of the cost.
const LIGHT_FN = `
vec3 lampLight(vec3 P, vec3 N){
  vec3 li = uAmb * (0.7 + 0.3 * N.y);
  for(int i = 0; i < 8; i++){
    if(float(i) >= uNL) break;
    vec3 L = uLP[i].xyz - P; float d2 = dot(L, L); float r = uLP[i].w;
    if(d2 < r * r){
      float d = sqrt(d2); float a = 1.0 - d / r; a *= a;
      li += uLC[i] * a * (0.25 + 0.75 * max(dot(N, L / max(d, 0.001)), 0.0));
    }
  }
  return li;
}
vec3 flashLight(vec3 P, vec3 N){
  vec3 li = vec3(0.0);
  vec3 Lf = uCam - P; float df = length(Lf); vec3 lf = Lf / max(df, 0.001);
  if(df < 18.0){
    float sp = smoothstep(uFlLo, 0.95, dot(-lf, uFlD));
    li += uFlC * sp * (1.0 - df / 18.0) * (0.35 + 0.65 * max(dot(N, lf), 0.0));
    li += uFlC * 0.18 * clamp(1.0 - df / 5.0, 0.0, 1.0);
  }
  return li;
}
vec3 lightAt(vec3 P, vec3 N){ return min(lampLight(P, N) + flashLight(P, N), vec3(1.18)); } // Nexora anti white-out: cap total light`;
const FS_HEAD = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
`;
const FS = FS_HEAD + `
uniform sampler2D uTex; uniform vec3 uFogC; uniform float uFogD; uniform float uFogOn;
` + LIGHT_UNI + `
varying vec3 vW; varying vec3 vN; varying vec2 vUV; varying vec2 vT; varying vec4 vC; varying float vD;
` + LIGHT_FN + `
void main(){
  vec2 f = clamp(fract(vUV), 0.016, 0.984);
  vec3 base = texture2D(uTex, (vT + f) / 8.0).rgb * vC.rgb;
  vec3 col = base * lightAt(vW, normalize(vN));
  col = mix(col, base * 1.35, vC.a);
  float fog = (1.0 - exp(-vD * vD * uFogD * uFogD)) * uFogOn;
  gl_FragColor = vec4(min(mix(col, uFogC, fog), vec3(1.0)), 1.0);
}`;
// PS2-style Gouraud variant: lighting + fog per vertex, fragment shader only samples the texture
const VVS = `
attribute vec3 aP; attribute vec3 aN; attribute vec2 aUV; attribute vec2 aT; attribute vec4 aC;
uniform mat4 uProj; uniform mat4 uView; uniform float uSnap; uniform vec2 uRes; uniform float uFogD; uniform float uFogOn;
` + LIGHT_UNI + `
varying vec2 vUV; varying vec2 vT; varying vec4 vC; varying vec3 vLi; varying float vFog;
` + LIGHT_FN + `
void main(){
  vec4 vp = uView * vec4(aP,1.0); vec4 cp = uProj * vp;
  if(uSnap > 0.5 && cp.w > 0.05){ vec2 s = uRes * 0.5; cp.xy = floor(cp.xy / cp.w * s + 0.5) / s * cp.w; }
  gl_Position = cp; vUV = aUV; vT = aT; vC = aC;
  vLi = lightAt(aP, aN);
  float d = -vp.z; vFog = (1.0 - exp(-d * d * uFogD * uFogD)) * uFogOn;
}`;
const VFS = FS_HEAD + `
uniform sampler2D uTex; uniform vec3 uFogC;
varying vec2 vUV; varying vec2 vT; varying vec4 vC; varying vec3 vLi; varying float vFog;
void main(){
  vec2 f = clamp(fract(vUV), 0.016, 0.984);
  vec3 base = texture2D(uTex, (vT + f) / 8.0).rgb * vC.rgb;
  vec3 col = mix(base * min(vLi, vec3(1.18)), base * 1.35, vC.a);
  gl_FragColor = vec4(min(mix(col, uFogC, vFog), vec3(1.0)), 1.0);
}`;
// Hybrid: lamps per vertex (vLi), torch + fog per pixel
const HVS = `
attribute vec3 aP; attribute vec3 aN; attribute vec2 aUV; attribute vec2 aT; attribute vec4 aC;
uniform mat4 uProj; uniform mat4 uView; uniform float uSnap; uniform vec2 uRes;
` + LIGHT_UNI + `
varying vec3 vW; varying vec3 vN; varying vec2 vUV; varying vec2 vT; varying vec4 vC; varying float vD; varying vec3 vLi;
` + LIGHT_FN + `
void main(){
  vec4 vp = uView * vec4(aP,1.0); vec4 cp = uProj * vp;
  if(uSnap > 0.5 && cp.w > 0.05){ vec2 s = uRes * 0.5; cp.xy = floor(cp.xy / cp.w * s + 0.5) / s * cp.w; }
  gl_Position = cp; vW = aP; vN = aN; vUV = aUV; vT = aT; vC = aC; vD = -vp.z;
  vLi = lampLight(aP, aN);
}`;
const HFS = FS_HEAD + `
uniform sampler2D uTex; uniform vec3 uFogC; uniform float uFogD; uniform float uFogOn;
` + LIGHT_UNI + `
varying vec3 vW; varying vec3 vN; varying vec2 vUV; varying vec2 vT; varying vec4 vC; varying float vD; varying vec3 vLi;
` + LIGHT_FN + `
void main(){
  vec2 f = clamp(fract(vUV), 0.016, 0.984);
  vec3 base = texture2D(uTex, (vT + f) / 8.0).rgb * vC.rgb;
  vec3 col = base * min(vLi + flashLight(vW, normalize(vN)), vec3(1.18));
  col = mix(col, base * 1.35, vC.a);
  float fog = (1.0 - exp(-vD * vD * uFogD * uFogD)) * uFogOn;
  gl_FragColor = vec4(mix(col, uFogC, fog), 1.0);
}`;
const PVS = `attribute vec2 aP; varying vec2 vUV; void main(){ vUV = aP * 0.5 + 0.5; gl_Position = vec4(aP, 0.0, 1.0); }`;
const PFS = `
precision mediump float;
uniform sampler2D uTex; uniform vec2 uLow; uniform float uDither; uniform float uDmg; uniform float uFade; uniform float uFlash; uniform vec3 uFlashC;
varying vec2 vUV;
float b2(vec2 a){ a = floor(a); return fract(a.x / 2.0 + a.y * a.y * 0.75); }
float bayer4(vec2 a){ return b2(0.5 * a) * 0.25 + b2(a); }
void main(){
  vec2 px = floor(vUV * uLow);
  vec3 c = texture2D(uTex, vUV).rgb;
  c = (c - 0.5) * 1.08 + 0.5 + 0.02;
  if(uDither > 0.5){ float b = bayer4(px) - 0.5; c += b / 26.0; c = floor(c * 26.0 + 0.5) / 26.0; c *= 0.95 + 0.05 * mod(px.y, 2.0); }
  vec2 q = vUV - 0.5; c *= 1.0 - dot(q, q) * 1.15;
  c = mix(c, vec3(0.55, 0.0, 0.0), uDmg * (0.25 + 0.75 * smoothstep(0.15, 0.7, length(q) * 1.3)));
  c += uFlashC * min(uFlash, 0.30); // Nexora: screen flash capped, never full white
  c *= 1.0 - uFade;
  gl_FragColor = vec4(c, 1.0);
}`;

const R = {
  // lmode: 0 = per-pixel, 1 = PS2 vertex, 2 = hybrid. dscale = dynamic-resolution factor, maxH = cap for "Native"
  gl: null, canvas: null, lw: 640, lh: 360, lowH: 360, scale: 1, dscale: 1, maxH: 1080, dither: true, snap: true, lmode: 1,
  init(canvas) {
    this.canvas = canvas;
    // v1.7: ask for the fast GPU on laptops with two (otherwise Chrome often picks the integrated one)
    const opt = { antialias: false, alpha: false, depth: true, stencil: false, preserveDrawingBuffer: false, powerPreference: 'high-performance' };
    const gl = this.gl = canvas.getContext('webgl', opt) || canvas.getContext('experimental-webgl', opt);
    if (!gl) throw new Error('WebGL not available');
    const AT = ['aP', 'aN', 'aUV', 'aT', 'aC'], UN = ['uProj', 'uView', 'uSnap', 'uRes', 'uTex', 'uAmb', 'uFogC', 'uFogD', 'uLP', 'uLC', 'uNL', 'uCam', 'uFlD', 'uFlC', 'uFlLo', 'uFogOn'];
    this.progs = [this.program(VS, FS, AT), this.program(VVS, VFS, AT)];
    // hybrid shares light uniforms between both stages; a GPU without highp fragments may refuse to link it
    try { this.progs.push(this.program(HVS, HFS, AT)); } catch (e) { console.warn('hybrid lighting unavailable, using vertex lighting', e); this.progs.push(this.progs[1]); }
    this.us = this.progs.map(p => { const o = {}; UN.forEach(n => o[n] = gl.getUniformLocation(p, n)); return o; });
    this.prog = this.progs[0]; this.u = this.us[0];
    this.post = this.program(PVS, PFS, ['aP']);
    this.pu = {}; ['uTex', 'uLow', 'uDither', 'uDmg', 'uFade', 'uFlash', 'uFlashC'].forEach(n => this.pu[n] = gl.getUniformLocation(this.post, n));
    this.tri = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, this.tri); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    this.atlas = this.makeAtlas();
    this.lp = new Float32Array(32); this.lc = new Float32Array(24);
  },
  program(vs, fs, attrs) {
    const gl = this.gl, p = gl.createProgram();
    const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); return o; };
    gl.attachShader(p, sh(gl.VERTEX_SHADER, vs)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, fs));
    attrs.forEach((a, i) => gl.bindAttribLocation(p, i, a)); gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
    return p;
  },
  resize(w, h) {
    const gl = this.gl; if (this.canvas.width !== w) this.canvas.width = w; if (this.canvas.height !== h) this.canvas.height = h; this.W = w; this.H = h;
    // PS2 / Crisp use a fixed height; Native follows the window but is capped at maxH (1080) lines
    let lh = this.lowH > 0 ? Math.min(this.lowH, h) : Math.min(h, this.maxH || h);
    lh = Math.max(Math.min(200, h), Math.round(lh * (this.scale || 1) * (this.dscale || 1)));
    const lw = Math.max(1, Math.round(lh * w / h));
    const pix = this.lowH > 0 || (this.scale || 1) < 1, key = lw + 'x' + lh + (pix ? 'n' : 'l');
    this.lh = lh; this.lw = lw;
    if (this.fbo && this.fboKey === key) return;
    this.fboKey = key;
    if (!this.fbo) { this.fbo = gl.createFramebuffer(); this.ftex = gl.createTexture(); this.depth = gl.createRenderbuffer(); }
    gl.bindTexture(gl.TEXTURE_2D, this.ftex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, this.lw, this.lh, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    // pixel-art modes keep hard pixels; Native scaled up by the cap or dynamic resolution is smoothed
    const filt = pix ? gl.NEAREST : gl.LINEAR;
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filt); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filt);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.bindRenderbuffer(gl.RENDERBUFFER, this.depth); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT16, this.lw, this.lh);
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.fbo);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, this.ftex, 0);
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, this.depth);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  },
  setDScale(s) { if (Math.abs(s - this.dscale) < 0.001) return; this.dscale = s; if (this.W) this.resize(this.W, this.H); },
  // scene: {eye, view, proj, fogC, fogD, amb, lights:[{x,y,z,r,g,b,rad}], flDir, flC}
  begin(sc) {
    const gl = this.gl;
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.fbo); gl.viewport(0, 0, this.lw, this.lh);
    gl.clearColor(sc.fogC[0], sc.fogC[1], sc.fogC[2], 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.enable(gl.CULL_FACE); gl.cullFace(gl.BACK); gl.disable(gl.BLEND);
    const pi = this.lmode || 0; this.prog = this.progs[pi]; const u = this.u = this.us[pi];
    gl.useProgram(this.prog);
    gl.uniformMatrix4fv(u.uProj, false, sc.proj); gl.uniformMatrix4fv(u.uView, false, sc.view);
    gl.uniform2f(u.uRes, this.lw, this.lh); gl.uniform1i(u.uTex, 0);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.atlas);
    gl.uniform3fv(u.uAmb, sc.amb); gl.uniform3fv(u.uFogC, sc.fogC); gl.uniform1f(u.uFogD, sc.fogD); gl.uniform1f(u.uFogOn, 1);
    this.lp.fill(0); this.lc.fill(0);
    for (let i = 0; i < 8; i++) { this.lp[i * 4 + 3] = 1; }
    const L = sc.lights; for (let i = 0; i < Math.min(8, L.length); i++) {
      const l = L[i]; this.lp[i * 4] = l.x; this.lp[i * 4 + 1] = l.y; this.lp[i * 4 + 2] = l.z; this.lp[i * 4 + 3] = l.rad;
      this.lc[i * 3] = l.r; this.lc[i * 3 + 1] = l.g; this.lc[i * 3 + 2] = l.b;
    }
    gl.uniform4fv(u.uLP, this.lp); gl.uniform3fv(u.uLC, this.lc); gl.uniform1f(u.uNL, Math.min(8, L.length));
    gl.uniform3fv(u.uCam, sc.eye); gl.uniform3fv(u.uFlD, sc.flDir); gl.uniform3fv(u.uFlC, sc.flC);
    gl.uniform1f(u.uFlLo, this.lmode === 1 ? 0.6 : 0.8);
  },
  // swap the light set mid-frame (view-model uses its own lights)
  setLights(L, amb) {
    const gl = this.gl, u = this.u;
    this.lp.fill(0); this.lc.fill(0); for (let i = 0; i < 8; i++) this.lp[i * 4 + 3] = 1;
    for (let i = 0; i < Math.min(8, L.length); i++) { const l = L[i]; this.lp[i * 4] = l.x; this.lp[i * 4 + 1] = l.y; this.lp[i * 4 + 2] = l.z; this.lp[i * 4 + 3] = l.rad; this.lc[i * 3] = l.r; this.lc[i * 3 + 1] = l.g; this.lc[i * 3 + 2] = l.b; }
    gl.uniform4fv(u.uLP, this.lp); gl.uniform3fv(u.uLC, this.lc); gl.uniform1f(u.uNL, Math.min(8, L.length));
    if (amb) gl.uniform3fv(u.uAmb, amb);
  },
  setProj(m) { this.gl.uniformMatrix4fv(this.u.uProj, false, m); },
  clearDepth() { const gl = this.gl; gl.clear(gl.DEPTH_BUFFER_BIT); },
  fogOn(on) { this.gl.uniform1f(this.u.uFogOn, on ? 1 : 0); },
  // v1.7: send a static batch to the GPU now (during loading) and drop its CPU copy
  upload(b) {
    if (!b.static || !b.dirty || !b.d) return; const gl = this.gl;
    gl.bindBuffer(gl.ARRAY_BUFFER, b.buf); gl.bufferData(gl.ARRAY_BUFFER, b.d.subarray(0, b.n * VSTRIDE), gl.STATIC_DRAW);
    b.dirty = false; b.d = null;
  },
  draw(b, snap) {
    if (!b.n) return; const gl = this.gl;
    gl.bindBuffer(gl.ARRAY_BUFFER, b.buf);
    if (b.dirty) {
      if (b.static) gl.bufferData(gl.ARRAY_BUFFER, b.d.subarray(0, b.n * VSTRIDE), gl.STATIC_DRAW);
      else {
        // v1.7: dynamic batches keep one GPU buffer as large as their CPU array and only overwrite
        // the used part each frame, instead of re-allocating GPU memory every frame
        if (b.gpuCap !== b.d.length) { gl.bufferData(gl.ARRAY_BUFFER, b.d.byteLength, gl.DYNAMIC_DRAW); b.gpuCap = b.d.length; b.view = null; }
        if (!b.view || b.viewN !== b.n) { b.view = b.d.subarray(0, b.n * VSTRIDE); b.viewN = b.n; }
        gl.bufferSubData(gl.ARRAY_BUFFER, 0, b.view);
      }
      b.dirty = false;
    }
    const S = VSTRIDE * 4;
    for (let i = 0; i < 5; i++) gl.enableVertexAttribArray(i);
    gl.vertexAttribPointer(0, 3, gl.FLOAT, false, S, 0); gl.vertexAttribPointer(1, 3, gl.FLOAT, false, S, 12);
    gl.vertexAttribPointer(2, 2, gl.FLOAT, false, S, 24); gl.vertexAttribPointer(3, 2, gl.FLOAT, false, S, 32);
    gl.vertexAttribPointer(4, 4, gl.FLOAT, false, S, 40);
    gl.uniform1f(this.u.uSnap, snap && this.snap ? 1 : 0);
    gl.drawArrays(gl.TRIANGLES, 0, b.n);
  },
  end(fx) {
    const gl = this.gl;
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, this.W, this.H); gl.disable(gl.DEPTH_TEST);
    gl.useProgram(this.post);
    for (let i = 1; i < 5; i++) gl.disableVertexAttribArray(i);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.tri); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 8, 0);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.ftex);
    const p = this.pu; gl.uniform1i(p.uTex, 0); gl.uniform2f(p.uLow, this.lw, this.lh); gl.uniform1f(p.uDither, this.dither ? 1 : 0);
    gl.uniform1f(p.uDmg, fx.dmg || 0); gl.uniform1f(p.uFade, fx.fade || 0); gl.uniform1f(p.uFlash, Math.min(0.30, Math.max(0, fx.flash || 0))); gl.uniform3fv(p.uFlashC, fx.flashC || [1, 1, 1]);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  },

  // ---------------- procedural texture atlas (8x8 tiles of 32px) -------------
  makeAtlas() {
    const S = 256, img = new ImageData(S, S), D = img.data, rng = makeRng(90210);
    const put = (tile, x, y, r, g, b) => { const X = (tile & 7) * 32 + (x & 31), Y = (tile >> 3) * 32 + (y & 31), o = (Y * S + X) * 4; D[o] = clamp(r, 0, 255); D[o + 1] = clamp(g, 0, 255); D[o + 2] = clamp(b, 0, 255); D[o + 3] = 255; };
    const noise = (freq) => { // tileable value noise 32x32 in [0,1]
      const g = []; for (let i = 0; i < freq * freq; i++) g.push(rng());
      const out = new Float32Array(1024);
      for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) {
        const fx = x / 32 * freq, fy = y / 32 * freq, x0 = Math.floor(fx), y0 = Math.floor(fy), tx = fx - x0, ty = fy - y0;
        const s = (a, b) => g[((b % freq) * freq) + (a % freq)];
        const sx = tx * tx * (3 - 2 * tx), sy = ty * ty * (3 - 2 * ty);
        out[y * 32 + x] = lerp(lerp(s(x0, y0), s(x0 + 1, y0), sx), lerp(s(x0, y0 + 1), s(x0 + 1, y0 + 1), sx), sy);
      }
      return out;
    };
    const fbm = () => { const a = noise(4), b = noise(8), c = noise(16); const o = new Float32Array(1024); for (let i = 0; i < 1024; i++) o[i] = a[i] * 0.5 + b[i] * 0.3 + c[i] * 0.2; return o; };
    const paint = (tile, fn) => { const n = fbm(); for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) { const c = fn(x, y, n[y * 32 + x], rng()); put(tile, x, y, c[0], c[1], c[2]); } };
    // 0 concrete
    const crack = new Set(); { let x = rng() * 32, y = 0; for (let i = 0; i < 40; i++) { crack.add((Math.floor(y) & 31) * 32 + (Math.floor(x) & 31)); x += rng() * 2 - 1; y += 0.8; } }
    paint(0, (x, y, n, r) => { let v = 110 + n * 70 + r * 14; if (crack.has(y * 32 + x)) v -= 55; return [v, v, v * 0.96]; });
    // 1 ceramic tiles
    paint(1, (x, y, n, r) => { const gr = (x % 8 === 0 || y % 8 === 0); let v = gr ? 120 : 205 + n * 30 + r * 8; if (y > 22) v -= (y - 22) * 4 * n; return [v * 0.97, v, v]; });
    // 2 metal panel
    paint(2, (x, y, n, r) => { let v = 95 + n * 50 + r * 10; const seam = y === 0 || y === 16 || x === 0; if (seam) v -= 40; const riv = ((x % 16 === 3 || x % 16 === 12) && (y % 16 === 3 || y % 16 === 12)); if (riv) v += 60; const rust = Math.max(0, n - 0.55) * 300 * (y / 32); return [v + rust * 0.8, v + rust * 0.3, v * 0.95 - rust * 0.2]; });
    // 3 brick
    paint(3, (x, y, n, r) => { const row = Math.floor(y / 8), off = row % 2 ? 8 : 0, mort = y % 8 === 0 || (x + off) % 16 === 0; if (mort) return [150 + n * 20, 140 + n * 20, 125]; const bv = ((row * 7 + Math.floor((x + off) / 16) * 13) % 5) * 10; return [140 + n * 50 + bv, 70 + n * 30 + bv * 0.4, 55 + n * 20]; });
    // 4 grate
    paint(4, (x, y, n, r) => { const bar = x % 4 === 0 || y % 4 === 0; const v = bar ? 120 + n * 40 : 30 + n * 20; return [v, v * 1.02, v * 0.95]; });
    // 5 crate
    paint(5, (x, y, n, r) => { const edge = x < 2 || x > 29 || y < 2 || y > 29; const pl = y % 8 === 0; let v = 120 + n * 60 + Math.sin(x * 0.7 + n * 6) * 10; if (pl) v -= 40; if (edge) v -= 30; if ((x === 4 || x === 27) && y % 8 === 4) v = 50; return [v, v * 0.72, v * 0.42]; });
    // 6 skin (white base, tinted per body part)
    paint(6, (x, y, n, r) => { let v = 190 + n * 60 + r * 10; if (n > 0.62) v -= 70; return [v, v * 0.96, v * 0.92]; });
    // 7 cloth
    paint(7, (x, y, n, r) => { let v = 170 + n * 60 + ((x + y) % 3 === 0 ? -15 : 0) + r * 10; if (n < 0.3) v -= 80; return [v, v, v]; });
    // 8 blood
    paint(8, (x, y, n, r) => [90 + n * 80, 6 + n * 10, 6 + n * 8]);
    // 9 white
    paint(9, (x, y, n, r) => { const v = 215 + n * 30 + r * 8; return [v, v, v]; });
    // 10 hazard stripes
    paint(10, (x, y, n, r) => { const s = Math.floor((x + y) / 8) % 2; return s ? [200 + n * 40, 160 + n * 30, 20] : [30 + n * 20, 30, 25]; });
    // 11 stone blocks
    paint(11, (x, y, n, r) => { const row = Math.floor(y / 11), off = row % 2 ? 6 : 0; const mort = y % 11 === 0 || (x + off) % 13 === 0; let v = mort ? 60 : 120 + n * 60 + r * 12; return [v, v * 0.95, v * 1.02]; });
    // 12 dirt
    paint(12, (x, y, n, r) => { const v = 90 + n * 70 + r * 25; return [v, v * 0.8, v * 0.6]; });
    // 13 gun metal
    paint(13, (x, y, n, r) => { let v = 70 + n * 30 + r * 8; if (y === 0 || x === 0) v += 50; return [v, v, v * 1.05]; });
    // 14 gold
    paint(14, (x, y, n, r) => { const o = Math.sin(x * 0.6) * Math.sin(y * 0.6) > 0.3 ? 40 : 0; const v = 160 + n * 70 + o; return [v, v * 0.78, v * 0.3]; });
    // 15 health
    paint(15, (x, y, n, r) => { const c = (x >= 12 && x < 20 && y >= 6 && y < 26) || (y >= 12 && y < 20 && x >= 6 && x < 26); return c ? [210, 20, 20] : [225 + n * 25, 225 + n * 25, 220]; });
    // 16 ammo
    paint(16, (x, y, n, r) => { if (y >= 12 && y < 20) return [220, 180, 30]; if (y >= 4 && y < 8 && x > 4 && x < 27 && x % 3) return [30, 30, 20]; const v = 80 + n * 40; return [v, v * 1.1, v * 0.55]; });
    // 17 wood
    paint(17, (x, y, n, r) => { const gr = Math.sin(y * 0.9 + n * 8) * 18; const v = 110 + n * 30 + gr; return [v, v * 0.62, v * 0.35]; });
    // 18 ceiling panels
    paint(18, (x, y, n, r) => { const s = x % 16 === 0 || y % 16 === 0; const v = s ? 50 : 100 + n * 40 + r * 8; return [v, v, v]; });
    // 19 bone
    paint(19, (x, y, n, r) => { let v = 200 + n * 40 + r * 10; if (n < 0.3 && (x + y) % 5 === 0) v -= 80; return [v, v * 0.95, v * 0.78]; });
    // 20 glow
    paint(20, (x, y, n, r) => { const d = Math.hypot(x - 15.5, y - 15.5) / 16; const v = 255 * (1 - d * 0.4); return [v, v, v]; });
    const cv = document.createElement('canvas'); cv.width = cv.height = S; cv.getContext('2d').putImageData(img, 0, 0);
    const gl = this.gl, t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, cv);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    return t;
  },
};
