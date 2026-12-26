// Effects that sit on and around the painted art so it never reads as still cut-outs:
// drifting mist sheets, paint that flows (waterfalls), spray, and bone-warped animals.
import { THREE, U, PREMULT, LIGHTS, THAW_GLSL } from './gfx.js';

// thaw (Winterglass): o.thaw = 1 shows an effect only inside the summer lights in U.uThaw, -1 only outside them
const THAWED = (fs, at, line) => 'uniform float uThawSel; varying vec3 vW;\n' + THAW_GLSL + fs.replace(at, line);
const thawK = '(uThawSel > 0. ? thawAt(vW) : 1. - thawAt(vW))';
const thawU = (o) => (o.thaw ? { uThawSel: { value: o.thaw }, uThaw: U.uThaw, uThawP: U.uThawP } : {});
const WVS = `varying vec3 vW; varying vec2 vUv; void main(){ vW = position; vUv = uv; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.); }`;

// ------------------------------------------------------------------ mist: a sheet of slow fog hugging the foot of a layer
const MIST_FS = `
uniform sampler2D uNoise; uniform float uTime, uA, uS, uV, uGlow; uniform vec3 uFogC, uSunC, uTintM; uniform vec2 uRes, uSunScr, uY, uX;
varying vec3 vW; varying vec2 vUv;
void main(){
  float h = vUv.y;
  vec2 c = vec2(vW.x * uS, h * (uY.y - uY.x) * uS * 2.4);
  float n = texture2D(uNoise, c + vec2(-uTime * uV, uTime * uV * .12)).r * .6 + texture2D(uNoise, c * 2.3 + vec2(uTime * uV * .7, .3)).g * .4;
  float n2 = texture2D(uNoise, c * .37 + vec2(-uTime * uV * .45, .6)).r;
  float body = smoothstep(.42, 1.02, n * .72 + n2 * .5 + (.42 - h) * .85);
  float a = body * smoothstep(1., .3, h) * smoothstep(0., .14, h + (n2 - .5) * .1) * uA * smoothstep(uX.x, uX.x + 9., vW.x + (n - .5) * 7.) * smoothstep(uX.y, uX.y - 9., vW.x + (n2 - .5) * 7.);
  vec2 d = gl_FragCoord.xy / uRes - uSunScr; d.x *= uRes.x / uRes.y;
  vec3 col = uFogC * uTintM + uSunC * exp(-dot(d, d) * 3.5) * uGlow;
  gl_FragColor = vec4(col * a, a);
}`;
export class Mist {
  // o: {x0, x1, y0, y1, z, fn (ground height: the sheet then follows the slope), alpha, scale (1/m), speed, glow (how much it lights up near the sun), tint}
  constructor(o) {
    const g = new THREE.BufferGeometry(), fn = o.fn || (() => 0), st = o.fn ? 3 : (o.x1 - o.x0), n = Math.max(2, Math.ceil((o.x1 - o.x0) / st) + 1), pos = [], uv = [], idx = [];
    for (let i = 0; i < n; i++) { const x = Math.min(o.x1, o.x0 + i * st), y = fn(x); pos.push(x, y + o.y0, o.z, x, y + o.y1, o.z); uv.push(i / (n - 1), 0, i / (n - 1), 1); if (i < n - 1) { const a = i * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); } }
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3)); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(uv), 2)); g.setIndex(idx);
    this.u = { uNoise: U.uNoise, uTime: U.uTime, uA: { value: o.alpha !== undefined ? o.alpha : 0.5 }, uS: { value: o.scale || 0.03 }, uV: { value: o.speed !== undefined ? o.speed : 0.012 }, uGlow: { value: o.glow !== undefined ? o.glow : 0.4 },
      uFogC: U.uFogC, uSunC: U.uSunC, uTintM: { value: new THREE.Vector3(...(o.tint || [1, 1, 1])) }, uRes: U.uRes, uSunScr: U.uSunScr, uY: { value: new THREE.Vector2(o.y0, o.y1) }, uX: { value: new THREE.Vector2(o.x0, o.x1) } };
    Object.assign(this.u, thawU(o));
    this.mat = new THREE.ShaderMaterial({ vertexShader: WVS, fragmentShader: o.thaw ? THAWED(MIST_FS.replace('varying vec3 vW;', ''), '  vec2 d = gl_FragCoord.xy / uRes - uSunScr;', '  a *= ' + thawK + ';\n  vec2 d = gl_FragCoord.xy / uRes - uSunScr;') : MIST_FS, uniforms: this.u, ...PREMULT, side: THREE.DoubleSide });
    this.mesh = new THREE.Mesh(g, this.mat); this.mesh.frustumCulled = false; this.geo = g;
  }
  dispose() { this.geo.dispose(); this.mat.dispose(); }
}

// ------------------------------------------------------------------ cascade: the painted water of a sprite, made to fall
// Drawn straight over the sprite it belongs to, sampling the same paint, so there is no seam: only the water moves.
const CASC_FS = `
uniform sampler2D uTex, uNoise; uniform vec4 uF; uniform vec2 uYr, uCx, uHw; uniform float uTime, uFog, uSpeed, uLen, uBend, uBright; uniform vec3 uFogC, uAmb, uSunC;
varying vec2 vUv;
vec4 samp(vec2 s){ return texture2D(uTex, vec2(mix(uF.x, uF.z, s.x), mix(uF.y, uF.w, s.y))); }
float wmask(vec4 c){ float l = dot(c.rgb, vec3(.3, .59, .11)); return smoothstep(-.035, .05, c.b - c.r) * smoothstep(.26, .5, l) * c.a; }
void main(){
  vec2 s = vUv;
  float tu = (s.y - uYr.x) / (uYr.y - uYr.x), t = clamp(tu, 0., 1.);            // 0 at the foot, 1 at the lip (tu: unclamped, above the lip it keeps rising)
  float cx = mix(uCx.x, uCx.y, t) + uBend * (1. - t) * (1. - t), hw = mix(uHw.x, uHw.y, t);
  float dx = (s.x - cx) / hw;
  vec4 base = samp(s);
  float col = smoothstep(1.5, .9, abs(dx)) * smoothstep(1.02, .985, tu) * smoothstep(-.02, .03, s.y - uYr.x);   // nothing above the lip (a clamped t never faded there: a grey box)
  float m = max(wmask(base), smoothstep(1., .55, abs(dx)) * .8) * col;
  // the paint itself slides down in two overlapping phases
  float ph = uTime * uSpeed, p1 = fract(ph), p2 = fract(ph + .5);
  vec4 a1 = samp(s + vec2(0., (p1 - .5) * uLen)), a2 = samp(s + vec2(0., (p2 - .5) * uLen));
  float w1 = 1. - abs(2. * p1 - 1.);
  vec3 adv = mix(mix(base.rgb, a2.rgb, wmask(a2)), mix(base.rgb, a1.rgb, wmask(a1)), w1);
  // strands and heavier pulses that speed up as they drop
  float yy = sqrt(1.03 - t) * 9.;
  float n1 = texture2D(uNoise, vec2(dx * .31 + .2, yy * .12 - uTime * .37)).r;
  float n2 = texture2D(uNoise, vec2(dx * .83 + .7, yy * .27 - uTime * .66)).g;
  float n3 = texture2D(uNoise, vec2(dx * .17, yy * .05 - uTime * .19)).r;
  float st = smoothstep(.42, .7, n1 * .55 + n2 * .45), pulse = smoothstep(.46, .7, n3);
  // gouache steps rather than a smooth gradient
  float tone = floor((st * .7 + pulse * .45) * 3.5) / 3.5;
  vec3 c = adv * (.8 + .3 * pulse) + vec3(.8, .92, 1.) * tone * .5 * uBright;
  c += vec3(1.) * smoothstep(.93, 1., t) * .25 * st;                      // the lip catches the light
  c = c * (uAmb * .92 + uSunC * .12);
  float fray = smoothstep(.55, 1.25, abs(dx)) * (1. - st);                 // edges break into separate threads
  float a = m * (1. - fray * .8);
  c = mix(c, uFogC, uFog);
  gl_FragColor = vec4(c * a, a);
}`;
export class Cascade {
  // rect: world {x0, y0, w, h} of the whole sprite; f: its atlas frame; o: {flip, yr:[v0,v1], cx:[foot,lip], hw:[foot,lip], fog, speed, len, bend}
  constructor(tex, f, rect, o) {
    const g = new THREE.BufferGeometry(), x0 = rect.x0, x1 = rect.x0 + rect.w, y0 = rect.y0, y1 = rect.y0 + rect.h;
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([x0, y0, rect.z, x1, y0, rect.z, x1, y1, rect.z, x0, y1, rect.z]), 3));
    g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(o.flip ? [1, 0, 0, 0, 0, 1, 1, 1] : [0, 0, 1, 0, 1, 1, 0, 1]), 2)); g.setIndex([0, 1, 2, 0, 2, 3]);
    this.u = { uTex: { value: tex }, uNoise: U.uNoise, uF: { value: new THREE.Vector4(f.u0, f.v0, f.u1, f.v1) }, uYr: { value: new THREE.Vector2(...o.yr) }, uCx: { value: new THREE.Vector2(...o.cx) }, uHw: { value: new THREE.Vector2(...o.hw) },
      uTime: U.uTime, uFog: { value: o.fog || 0 }, uSpeed: { value: o.speed || 0.7 }, uLen: { value: o.len || 0.05 }, uBend: { value: o.bend || 0 }, uBright: { value: o.bright !== undefined ? o.bright : 1 }, uFogC: U.uFogC, uAmb: U.uAmb, uSunC: U.uSunC };
    Object.assign(this.u, thawU(o));
    this.mat = new THREE.ShaderMaterial({ vertexShader: WVS, fragmentShader: o.thaw ? THAWED(CASC_FS, '  gl_FragColor = vec4(c * a, a);', '  a *= ' + thawK + ';\n  gl_FragColor = vec4(c * a, a);') : CASC_FS, uniforms: this.u, ...PREMULT });
    this.mesh = new THREE.Mesh(g, this.mat); this.mesh.frustumCulled = false; this.geo = g;
  }
  dispose() { this.geo.dispose(); this.mat.dispose(); }
}

// ------------------------------------------------------------------ spray: churned water billowing up where a fall lands
const SPRAY_FS = `
uniform sampler2D uNoise; uniform float uTime, uA, uFog, uUp; uniform vec3 uFogC, uAmb, uSunC, uCol; varying vec2 vUv;
void main(){
  vec2 p = vUv * 2. - 1.;
  float side = p.x < 0. ? -1. : 1.;
  vec2 c = vec2(p.x * .22 - side * uTime * .035, p.y * .2 - uTime * uUp);
  float n = texture2D(uNoise, c).r * .6 + texture2D(uNoise, c * 2.6 + .4).g * .4;
  float n2 = texture2D(uNoise, c * .5 + vec2(.3, uTime * .02)).r;
  float r = length(p * vec2(.82, 1.15) - vec2(0., -.35));
  float a = smoothstep(1., .12, r + (n - .5) * .85 + (n2 - .5) * .35);
  a *= smoothstep(-1., -.72, p.y) * smoothstep(1., .5, abs(p.x));
  float tone = .78 + .22 * floor(n * 4.) / 4.;
  vec3 col = uCol * tone * (uAmb * .85 + uSunC * .3);
  col = mix(col, uFogC, uFog);
  a *= uA;
  gl_FragColor = vec4(col * a, a);
}`;
export class Spray {
  constructor(x, y, z, w, h, o = {}) {
    const g = new THREE.PlaneGeometry(w, h); g.translate(x, y + h * 0.32, z);
    this.u = { uNoise: U.uNoise, uTime: U.uTime, uA: { value: o.alpha !== undefined ? o.alpha : 0.8 }, uFog: { value: o.fog || 0 }, uUp: { value: o.up || 0.06 }, uFogC: U.uFogC, uAmb: U.uAmb, uSunC: U.uSunC, uCol: { value: new THREE.Vector3(...(o.col || [0.95, 0.98, 1])) } };
    Object.assign(this.u, thawU(o));
    this.mat = new THREE.ShaderMaterial({ vertexShader: WVS, fragmentShader: o.thaw ? THAWED(SPRAY_FS, '  a *= uA;', '  a *= uA * ' + thawK + ';') : SPRAY_FS, uniforms: this.u, ...PREMULT });
    this.mesh = new THREE.Mesh(g, this.mat); this.mesh.frustumCulled = false; this.geo = g;
  }
  dispose() { this.geo.dispose(); this.mat.dispose(); }
}

// ------------------------------------------------------------------ warp: one painted creature, bent by a few soft bones
const NB = 7;
const WARP_VS = `
uniform vec4 uBA[${NB}], uBB[${NB}]; uniform vec4 uRect, uF; uniform vec3 uAnc; uniform float uFlip, uRot, uZ;
varying vec2 vUv; varying vec3 vW;
void main(){
  vec2 q = position.xy;
  vec2 m = vec2(q.x * uAnc.z, q.y);                       // in body heights, so rotations stay rigid
  for (int i = 0; i < ${NB}; i++) {
    vec4 A = uBA[i], B = uBB[i]; if (B.x == 0.) continue;
    vec2 r = m - A.xy; float along = dot(r, A.zw), perp = abs(dot(r, vec2(-A.w, A.z)));
    float w = smoothstep(B.y, B.y + B.z, along) * (1. - smoothstep(B.w, B.w * 1.5 + .002, perp));
    float a = B.x * w, c = cos(a), s = sin(a);
    m = A.xy + vec2(r.x * c - r.y * s, r.x * s + r.y * c);
  }
  vec2 l = (m - vec2(uAnc.x * uAnc.z, uAnc.y)) * uRect.w;
  l.x *= uFlip;
  float c = cos(uRot), s = sin(uRot); l = vec2(l.x * c - l.y * s, l.x * s + l.y * c);
  vec3 p = vec3(uRect.x + l.x, uRect.y + l.y, uZ);
  vUv = vec2(mix(uF.x, uF.z, q.x), mix(uF.y, uF.w, q.y)); vW = p;
  gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.);
}`;
const WARP_FS = `
uniform sampler2D uTex, uNrm, uNoise; uniform vec3 uFogC, uAmb, uSunC, uSunDir; uniform float uTime, uSunK, uRimK, uFog, uBright, uAlpha, uFlip; uniform vec4 uCook; uniform vec3 uCookC;
varying vec2 vUv; varying vec3 vW;
` + LIGHTS + `
void main(){
  vec4 t = texture2D(uTex, vUv);
  vec3 nm = texture2D(uNrm, vUv).xyz * 2. - 1.; nm.x *= uFlip;
  vec3 N = normalize(vec3(nm.xy, max(nm.z, .12)));
  float ck = .5;
  if (uCook.x > 0.) { vec2 c = (vW.xy + vec2(vW.z * .5, -vW.z * .2)) * uCook.y + uTime * uCook.zw; ck = smoothstep(.36, .64, texture2D(uNoise, c).r * .65 + texture2D(uNoise, c * 2.7 + .37).g * .35); }
  vec3 la = uAmb * (.84 + .2 * N.y) * mix(1., .74 + .5 * ck, uCook.x) + uSunC * uSunK * smoothstep(-.15, .85, dot(N, uSunDir)) * mix(1., ck * 1.7, uCook.x);
  float rim = pow(clamp(1. - N.z, 0., 1.), 1.4) * clamp(dot(N.xy, normalize(uSunDir.xy + 1e-4)) * 1.25 + .1, 0., 1.);
  vec3 lit = t.rgb * la * uBright + uSunC * t.a * rim * uRimK * mix(1., .35 + 1.1 * ck, uCook.x) + t.rgb * uCookC * (ck * uCook.x);
  lit += t.rgb * pointLights(vW, N);
  gl_FragColor = vec4(mix(lit, uFogC * t.a, uFog), t.a) * uAlpha;
}`;
export class Warp {
  // f: atlas frame; o: {x, y, z, h, ax, ay, flip, fog, bright, bones: [{p:[u,v], d:[dx,dy], f0, fw, lat, parent}]}
  //   p: pivot in the sprite (u, v from the bottom); d: the direction along which the limb extends from the pivot;
  //   f0/fw: how far along d the bend starts and how wide the blend is (in body heights); lat: half width of the limb
  constructor(tex, ntex, f, o) {
    const NX = 14, NY = 12, pp = [], ii = [];
    for (let j = 0; j <= NY; j++) for (let i = 0; i <= NX; i++) pp.push(i / NX, j / NY, 0);
    for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) { const a = j * (NX + 1) + i, b = a + 1, c = a + NX + 1, d = c + 1; ii.push(a, b, d, a, d, c); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pp), 3)); g.setIndex(ii);
    this.bones = (o.bones || []).slice(0, NB); this.ang = this.bones.map(() => 0); this.f = f; this.asp = f.aspect;
    const v4 = () => { const a = []; for (let i = 0; i < NB; i++) a.push(new THREE.Vector4(0, 0, 1, 0)); return a; };
    this.u = { uTex: { value: tex }, uNrm: { value: ntex || U.uFlatN.value }, uNoise: U.uNoise, uBA: { value: v4() }, uBB: { value: v4() },
      uRect: { value: new THREE.Vector4(o.x, o.y, 0, o.h) }, uF: { value: new THREE.Vector4(f.u0, f.v0, f.u1, f.v1) }, uAnc: { value: new THREE.Vector3(o.ax !== undefined ? o.ax : 0.5, o.ay || 0, f.aspect) },
      uFlip: { value: o.flip ? -1 : 1 }, uRot: { value: 0 }, uZ: { value: o.z || 0 }, uFog: { value: o.fog || 0 }, uBright: { value: o.bright !== undefined ? o.bright : 1 }, uAlpha: { value: 1 },
      uTime: U.uTime, uFogC: U.uFogC, uAmb: U.uAmb, uSunC: U.uSunC, uSunDir: U.uSunDir, uSunK: U.uSunK, uRimK: U.uRimK, uLP: U.uLP, uLC: U.uLC, uCook: U.uCook, uCookC: U.uCookC };
    this.mat = new THREE.ShaderMaterial({ vertexShader: WARP_VS, fragmentShader: WARP_FS, uniforms: this.u, ...PREMULT, side: THREE.DoubleSide });
    this.mesh = new THREE.Mesh(g, this.mat); this.mesh.frustumCulled = false; this.geo = g;
    this.pose();
  }
  place(x, y, z) { const r = this.u.uRect.value; r.x = x; r.y = y; if (z !== undefined) this.u.uZ.value = z; }
  set flip(v) { this.u.uFlip.value = v ? -1 : 1; }
  set rot(v) { this.u.uRot.value = v; }
  set alpha(v) { this.u.uAlpha.value = v; }
  set height(v) { this.u.uRect.value.w = v; }
  frame(f) { this.f = f; this.asp = f.aspect; this.u.uF.value.set(f.u0, f.v0, f.u1, f.v1); this.u.uAnc.value.z = f.aspect; }
  // push the current bone angles to the shader; child pivots ride on their parents
  pose() {
    const A = this.u.uBA.value, B = this.u.uBB.value, asp = this.asp, W = [];
    for (let i = 0; i < this.bones.length; i++) {
      const b = this.bones[i]; let px = b.p[0] * asp, py = b.p[1], dl = Math.hypot(b.d[0], b.d[1]) || 1, dx = b.d[0] / dl, dy = b.d[1] / dl;
      let par = b.parent;
      const chain = []; while (par !== undefined && par !== null) { chain.push(par); par = this.bones[par].parent; }
      for (let k = chain.length - 1; k >= 0; k--) {   // outermost ancestor first, each about its own already-moved pivot
        const j = chain[k], a = this.ang[j], c = Math.cos(a), s = Math.sin(a), ox = W[j][0], oy = W[j][1];
        const rx = px - ox, ry = py - oy; px = ox + rx * c - ry * s; py = oy + rx * s + ry * c;
        const ex = dx * c - dy * s, ey = dx * s + dy * c; dx = ex; dy = ey;
      }
      W.push([px, py]);
      A[i].set(px, py, dx, dy); B[i].set(this.ang[i] || 1e-6, b.f0 || 0, b.fw || 0.1, b.lat || 9);
    }
  }
  dispose() { this.geo.dispose(); this.mat.dispose(); }
}
