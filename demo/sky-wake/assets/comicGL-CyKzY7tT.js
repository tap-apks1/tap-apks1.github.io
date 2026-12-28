var e=`#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif`,t=`${e}
uniform sampler2D uTex;
uniform vec4 uBox;
uniform vec4 uSpan;
uniform float uAlpha;
uniform float uTime;
uniform int uN;
uniform vec4 uDA[6];
uniform vec4 uDB[6];
uniform vec4 uDC[6];
varying vec2 vUv;
const vec2 AS = vec2(1.5, 1.0);
vec2 disp(vec2 p) {
vec2 d = vec2(0.0);
vec2 q = p * AS;
for (int i = 0; i < 6; i++) {
if (i >= uN) break;
vec4 A = uDA[i]; vec4 B = uDB[i]; vec4 C = uDC[i];
vec2 a = A.xy * AS; vec2 b = A.zw * AS;
float r = B.x; float amp = B.y; float ph = 6.2832 * B.z * uTime + B.w;
if (C.x > 1.5) {
vec2 rel = q - a;
float f = 1.0 - smoothstep(r * 0.35, r, length(rel));
d += rel * vec2(0.3, 1.0) * amp * (0.5 + 0.5 * sin(ph)) * f;
continue;
}
vec2 ax = b - a; float L = max(length(ax), 1e-4);
vec2 dir = ax / L; vec2 nrm = vec2(-dir.y, dir.x);
float s = dot(q - a, dir) / L; float o = dot(q - a, nrm);
if (C.x < 0.5) {
float w = smoothstep(0.0, 0.3, s) * (1.0 - smoothstep(1.05, 1.35, s)) * (1.0 - smoothstep(r * 0.55, r, abs(o)));
d += nrm * amp * sin(ph - 6.2832 * s * C.y) * w * clamp(s, 0.0, 1.15);
} else {
float k = clamp(s, 0.0, 1.25);
float w = step(0.0, s) * (1.0 - smoothstep(0.45 * L, 0.85 * L, abs(o)));
d += nrm * amp * sin(ph - 1.2 * k) * k * k * w;
}
}
return d / AS;
}
void main() {
vec2 p = uSpan.xy + vUv * uSpan.zw;
vec2 s = uN > 0 ? p - disp(p) : p;
vec2 uv = (s - uBox.xy) / uBox.zw;
if (uv.x < 0.0 || uv.y < 0.0 || uv.x > 1.0 || uv.y > 1.0) discard;
gl_FragColor = texture2D(uTex, uv) * uAlpha;
}`,n=`attribute vec4 aSeed;
attribute vec2 aCorner;
uniform vec4 uRectPx;
uniform vec2 uView;
uniform float uTime;
uniform float uKind;
uniform float uCount;
uniform float uSize;
uniform float uRise;
uniform float uSpeed;
uniform float uAlpha;
uniform vec2 uP;
uniform float uT0;
uniform float uT1;
uniform vec2 uHist[12];
uniform float uHistDt;
uniform float uLife;
uniform vec2 uVel;
uniform float uSpread;
varying vec2 vC;
varying float vA;
float h(float x) { return fract(sin(x * 91.17) * 43758.5453); }
void main() {
vC = aCorner;
vA = 0.0;
if (aSeed.w > uCount) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
float t = uTime;
vec2 pos = vec2(0.5);
vec2 hs = vec2(1.0);
vec2 dir = vec2(1.0, 0.0);
float asp = uRectPx.z / max(uRectPx.w, 1.0);
if (uKind < 0.5) {
pos = fract(aSeed.xy + vec2(sin(t * 0.31 + aSeed.z * 6.28) * 0.012, -uRise * t * (0.5 + aSeed.z)));
float tw = 0.45 + 0.55 * sin(t * (1.3 + aSeed.z * 3.1) + aSeed.w * 40.0);
vA = uAlpha * tw * smoothstep(0.0, 0.12, pos.y) * smoothstep(1.0, 0.86, pos.y);
hs = vec2(uSize * (0.55 + aSeed.z));
} else if (uKind < 1.5) {
pos = vec2(fract(aSeed.x + uSpeed * t * (0.5 + aSeed.z)), 0.15 + aSeed.y * 0.85);
vA = uAlpha * (0.45 + 0.55 * aSeed.z) * smoothstep(0.0, 0.18, pos.x) * smoothstep(1.0, 0.82, pos.x);
hs = vec2(1.9, 1.0) * uRectPx.w * (0.18 + 0.2 * aSeed.z);
} else if (uKind < 2.5) {
pos = fract(aSeed.xy + vec2(0.24, 1.0) * t * (1.0 + aSeed.z * 0.7));
dir = normalize(vec2(0.24 * uRectPx.z, uRectPx.w) * 0.001 + vec2(0.0001));
hs = vec2(uRectPx.w * (0.03 + 0.03 * aSeed.z), uSize * 0.55);
vA = uAlpha * (0.35 + 0.65 * aSeed.z);
} else if (uKind < 3.5) {
float live = smoothstep(uT0, uT0 + 0.15, t) * (1.0 - smoothstep(uT1 - 0.5, uT1, t));
float tau = fract(aSeed.z + (t - uT0) * uSpeed * (0.6 + aSeed.x * 0.8));
float ang = aSeed.y * 6.2832;
dir = vec2(cos(ang), sin(ang));
pos = uP + dir * vec2(1.0 / asp, 1.0) * tau * tau * 1.25;
hs = vec2(uRectPx.w * (0.03 + tau * 0.22) * 2.2, uRectPx.w * (0.02 + tau * 0.18));
vA = uAlpha * live * smoothstep(0.0, 0.25, tau) * (1.0 - smoothstep(0.75, 1.0, tau));
} else if (uKind > 4.5 && uKind < 5.5) {
// embers: born continuously at the emitter's position at their birth (uHist: where it was k * uHistDt s ago, in
// backing px), then drifting on their own; uSpeed > 0.5 = smoke (soft, growing, not flickering)
float L = uLife * (0.6 + 0.8 * aSeed.x);
float age = fract(t / L + aSeed.z) * L;
float birth = t - age;
float k = clamp(age / uHistDt, 0.0, 10.999);
int i0 = int(floor(k));
vec2 em = mix(uHist[i0], uHist[i0 + 1], k - floor(k));
vec2 v = uVel * (0.65 + 0.7 * fract(aSeed.x * 7.13));
vec2 vn = vec2(-v.y, v.x);
float sm = step(0.5, uSpeed);
vec2 wob = vec2(sin(t * 2.3 + aSeed.w * 50.0), cos(t * 1.9 + aSeed.z * 40.0)) * uSize * (1.0 + 2.0 * sm) * age;
vec2 p = em + v * age + vn * uSpread * (aSeed.y - 0.5) * 2.0 * age + wob - vec2(0.0, uRise * age * age);
float x = age / L;
float live = step(uT0, birth) * step(birth, uT1);
vA = uAlpha * live * smoothstep(0.0, 0.08, x) * (1.0 - smoothstep(0.45, 1.0, x)) * mix(0.7 + 0.3 * sin(t * 23.0 + aSeed.w * 90.0), 1.0, sm);
hs = vec2(uSize * (0.6 + 0.8 * aSeed.z) * mix(1.0 - 0.55 * x, 1.0 + 2.5 * x, sm));
vec2 c5 = aCorner * hs;
gl_Position = vec4((p.x + c5.x) / uView.x * 2.0 - 1.0, 1.0 - (p.y + c5.y) / uView.y * 2.0, 0.0, 1.0);
return;
} else if (uKind > 5.5) {
// twinkle: a glint at a fixed place in the rect, flashing now and then
pos = aSeed.xy;
float tw = pow(max(0.0, sin(6.2832 * uSpeed * (0.6 + 0.8 * aSeed.z) * t + aSeed.w * 40.0)), 6.0);
vA = uAlpha * tw * (0.6 + 0.4 * aSeed.z);
hs = vec2(uSize * (0.7 + 0.6 * aSeed.z) * (0.55 + 0.45 * tw));
float ra = (aSeed.x - 0.5) * 0.6;
dir = vec2(cos(ra), sin(ra));
} else {
float life = 0.55 + 0.75 * aSeed.x;
float tau = t - uT0;
float ang = aSeed.y * 6.2832;
vec2 v = vec2(cos(ang) / asp, sin(ang)) * (0.12 + 0.55 * aSeed.z);
pos = uP + v * tau * (1.0 - 0.3 * tau) + vec2(0.0, 0.32 * tau * tau);
dir = normalize(vec2(v.x * asp, v.y + 0.64 * tau) + vec2(0.0001));
hs = vec2(uSize * (1.5 + 3.0 * aSeed.z) * (1.0 - tau / life * 0.6), uSize * 0.7);
vA = tau < 0.0 ? 0.0 : uAlpha * (1.0 - smoothstep(0.0, 1.0, tau / life));
}
vec2 c = aCorner * hs;
c = vec2(c.x * dir.x - c.y * dir.y, c.x * dir.y + c.y * dir.x);
vec2 px = uRectPx.xy + pos * uRectPx.zw + c;
gl_Position = vec4(px.x / uView.x * 2.0 - 1.0, 1.0 - px.y / uView.y * 2.0, 0.0, 1.0);
}`,r=`${e}
uniform vec3 uColor;
uniform float uSoft;
uniform float uStar;
varying vec2 vC;
varying float vA;
void main() {
float d = length(vC);
float a = vA * pow(1.0 - smoothstep(uSoft, 1.0, d), 1.6);
if (uStar > 0.5) {
// a four-point glint: two thin crossed streaks and a hot core
vec2 q = abs(vC);
float star = max(exp(-q.y * 16.0) * (1.0 - q.x), exp(-q.x * 16.0) * (1.0 - q.y));
a = vA * (star * 0.85 + exp(-d * d * 12.0) * 0.8);
}
if (a <= 0.002) discard;
gl_FragColor = vec4(uColor * a, a);
}`,i=`attribute vec4 aV;
uniform vec4 uM;
uniform vec2 uMt;
uniform vec3 uProj;
uniform vec2 uView;
varying vec2 vUV;
void main() {
// aV: a point of the strip in the plate's isotropic frame, its distance along the line, its side; posed by uM/uMt,
// projected by uProj (screen = proj.xy + proj.z * point, backing px)
vec2 p = vec2(uM.x * aV.x + uM.z * aV.y + uMt.x, uM.y * aV.x + uM.w * aV.y + uMt.y);
vec2 px = uProj.xy + uProj.z * p;
vUV = aV.zw;
gl_Position = vec4(px.x / uView.x * 2.0 - 1.0, 1.0 - px.y / uView.y * 2.0, 0.0, 1.0);
}`,a=`${e}
uniform float uMode;
uniform vec3 uColor;
uniform float uAmt;
uniform float uTime;
uniform float uLen;
uniform vec2 uPulse;
uniform float uSpread;
varying vec2 vUV;
void main() {
float u = vUV.x;
float q = vUV.y * uSpread;
if (uMode < 0.5) {
// stream: a soft band, a hot core, light flowing along it and beads running from its first point
float band = exp(-q * q * 0.9);
float core = exp(-q * q * 6.0);
float flow = 0.7 + 0.3 * sin(u * 55.0 - uTime * 5.0);
float pl = 0.0;
for (int i = 0; i < 8; i++) {
if (float(i) >= uPulse.x) break;
float c = fract(uPulse.y * uTime + float(i) / max(uPulse.x, 1.0)) * uLen;
float d = (u - c) / max(uLen * 0.045, 0.006);
pl += exp(-d * d);
}
float ends = smoothstep(0.0, uLen * 0.06, u) * (1.0 - smoothstep(uLen * 0.94, uLen, u));
gl_FragColor = vec4(uColor * (band * (0.45 * flow + 0.9 * pl) + core * (0.5 + 0.9 * pl)) * ends * uAmt, 0.0);
return;
}
// bolt: a white-hot core in a coloured glow; forks (u > 9) are thinner and fade towards their tips
float fork = step(9.0, u);
float core = exp(-q * q * mix(1.4, 3.0, fork));
float glow = exp(-q * q * 0.12);
float fade = mix(1.0, (1.0 - smoothstep(0.0, uLen * 0.3, u - 10.0)) * 0.75, fork);
vec3 c = mix(uColor, vec3(1.0), core * 0.75) * core * 1.4 + uColor * glow * 0.35;
gl_FragColor = vec4(c * uAmt * fade, 0.0);
}`,o=`attribute vec2 aPos;
uniform vec4 uRectPx;
uniform vec2 uView;
varying vec2 vP;
void main() {
vP = aPos;
vec2 px = uRectPx.xy + aPos * uRectPx.zw;
gl_Position = vec4(px.x / uView.x * 2.0 - 1.0, 1.0 - px.y / uView.y * 2.0, 0.0, 1.0);
}`,s=`${e}
uniform float uMode;
uniform vec4 uRectPx;
uniform vec3 uColor;
uniform float uAmt;
uniform vec2 uP;
uniform float uTime;
uniform vec4 uA;
uniform vec4 uB;
varying vec2 vP;
float h1(float x) { return fract(sin(x * 127.1) * 43758.5453); }
float h2(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
void main() {
if (uMode < 0.5) { gl_FragColor = vec4(uColor * uAmt, uAmt); return; }
vec2 px = vP * uRectPx.zw;
if (uMode < 1.5) {
vec2 d = (vP - uP) * vec2(uRectPx.z / uRectPx.w, 1.0);
float r = length(d) / (0.5 * max(uRectPx.z / uRectPx.w, 1.0));
float k = (atan(d.y, d.x) / 6.2832 + 0.5) * 150.0;
float cell = floor(k);
float step12 = floor(uTime * 12.0);
float on = step(0.6, h1(cell + step12 * 17.0));
float w = 0.12 + 0.3 * h1(cell * 3.7 + step12);
float line = 1.0 - smoothstep(w * 0.5, w * 0.5 + 0.12, abs(fract(k) - 0.5));
float r0 = 0.32 + 0.35 * h1(cell * 7.3 + step12 * 3.0);
float a = on * line * smoothstep(r0, r0 + 0.2, r) * uAmt * 0.6;
gl_FragColor = vec4(uColor * a, a);
return;
}
if (uMode < 2.5) {
vec2 asp = vec2(uRectPx.z / uRectPx.w, 1.0);
vec2 c1 = uP + 0.06 * vec2(sin(uTime * 0.21), cos(uTime * 0.17));
vec2 c2 = vec2(1.0) - uP + 0.08 * vec2(cos(uTime * 0.13), sin(uTime * 0.19));
float d1 = length((vP - c1) * asp), d2 = length((vP - c2) * asp);
float l = exp(-d1 * d1 / 0.18) * 0.85 + exp(-d2 * d2 / 0.06) * 0.25;
l *= 0.9 + 0.1 * sin(uTime * 0.7);
gl_FragColor = vec4(uColor * l * uAmt, 0.0);
return;
}
if (uMode < 3.5) {
vec2 c = (vP - 0.5) * vec2(1.0, 1.0);
float v = smoothstep(0.42, 0.98, length(c) * 1.3) * 0.5;
float g = h2(floor(px / 1.5) + floor(uTime * 12.0) * 13.1) - 0.5;
float ga = abs(g) * 0.07;
gl_FragColor = vec4(vec3(step(0.0, g)) * ga, v + ga);
return;
}
if (uMode < 4.5) { gl_FragColor = vec4(uColor * uAmt, 0.0); return; }
if (uMode > 5.5 && uMode < 6.5) {
// glow: a soft additive bloom with a hot core; uP its centre and uA.x its radius (backing px)
vec2 q = (uRectPx.xy + px - uP) / max(uA.x, 1.0);
float d2 = dot(q, q);
float l = exp(-d2 * 2.2) * 0.75 + exp(-d2 * 14.0) * 0.6;
gl_FragColor = vec4(uColor * l * uAmt, 0.0);
return;
}
if (uMode > 7.5 && uMode < 8.5) {
// rays: a fan of god rays from uP (backing px); uA: direction (rad, counter-clockwise), spread, count, turn phase;
// uB.x: reach (px)
vec2 q = uRectPx.xy + px - uP;
float r = length(q);
float ang = atan(-q.y, q.x);
float rel = mod(ang - uA.x + 3.14159, 6.2832) - 3.14159;
float fan = uA.y >= 6.2 ? 1.0 : 1.0 - smoothstep(uA.y * 0.3, uA.y * 0.5, abs(rel));
float k = (rel - uA.w) / (uA.y / max(uA.z, 1.0));
float idx = floor(k + 0.5);
float ray = pow(0.5 + 0.5 * cos(6.2832 * k), 3.0) * (0.5 + 0.5 * h1(idx * 7.7 + 3.0));
ray *= 0.8 + 0.2 * sin(uTime * (0.5 + h1(idx)) + idx * 2.0);
float rad = smoothstep(0.0, uB.x * 0.05, r) * exp(-r / max(uB.x * 0.42, 1.0));
float bloom = exp(-r * r / max(uB.x * uB.x * 0.004, 1.0)) * 0.55;
gl_FragColor = vec4(uColor * fan * (ray * rad + bloom) * uAmt, 0.0);
return;
}
if (uMode > 6.5 && uMode < 7.5) {
// ring: light round an ellipse (uA: radii, tilt, band width in px; uB: pulses, speed (turns/s), arc start, arc end)
vec2 q = uRectPx.xy + px - uP;
float ct = cos(uA.z), st = sin(uA.z);
q = vec2(ct * q.x - st * q.y, st * q.x + ct * q.y);
vec2 ab = max(uA.xy, vec2(1.0));
float k0 = length(q / ab);
float k1 = length(q / (ab * ab));
float d = k0 * (k0 - 1.0) / max(k1, 1e-5);
float w = max(uA.w, 0.75);
float band = exp(-d * d / (w * w));
float core = exp(-d * d / (w * w * 0.07));
float th = atan(-q.y / ab.y, q.x / ab.x);
float shim = 0.72 + 0.28 * sin(th * 9.0 + uTime * 1.7) * sin(th * 4.0 - uTime * 0.9 + 1.3);
float pl = 0.0;
for (int i = 0; i < 8; i++) {
if (float(i) >= uB.x) break;
float ang = 6.2832 * (float(i) / max(uB.x, 1.0) + uB.y * uTime);
float dd = mod(th - ang + 3.14159, 6.2832) - 3.14159;
pl += exp(-dd * dd * 36.0);
}
float arc = 1.0;
if (uB.w > uB.z) {
float tt = uB.z + mod(th - uB.z, 6.2832);
arc = smoothstep(uB.z, uB.z + 0.14, tt) * (1.0 - smoothstep(uB.w - 0.14, uB.w, tt));
}
float l = (band * (0.7 * shim + 0.9 * pl) + core * (0.8 + 1.1 * pl)) * arc;
gl_FragColor = vec4(uColor * l * uAmt, 0.0);
return;
}
float n = h2(floor(px / 2.0)) * 0.6 + h2(floor(px / 7.0)) * 0.4;
vec3 ink = vec3(0.043, 0.055, 0.082) + (n - 0.5) * 0.018;
float v = smoothstep(0.3, 1.0, length(vP - 0.5) * 1.35);
gl_FragColor = vec4(ink * (1.0 - v * 0.5), 1.0);
}`,c={Solid:0,Speed:1,Leak:2,Vignette:3,Flash:4,Page:5,Glow:6,Ring:7,Rays:8},l={Motes:0,Mist:1,Rain:2,Rush:3,Sparks:4,Embers:5,Twinkle:6},u=192,d=class e{gl;webgl2;w=1;h=1;layerProg;part;fx;ribbonProg;quad;partBuf;partIdx;current=null;lost=!1;static create(t){let n={alpha:!1,antialias:!1,premultipliedAlpha:!0,preserveDrawingBuffer:!1,powerPreference:`high-performance`};try{let r=t.getContext(`webgl2`,n);if(r)return new e(r,!0);let i=t.getContext(`webgl`,n)??t.getContext(`experimental-webgl`,n);return i?new e(i,!1):null}catch(e){return console.warn(`[SKYWAKE] comic: no WebGL`,e),null}}constructor(e,c){this.gl=e,this.webgl2=c,this.layerProg=this.program(`attribute vec2 aPos;
uniform vec4 uOU;
uniform vec2 uV;
varying vec2 vUv;
void main() {
// an affine quad: origin + aPos.x * U + aPos.y * V, in clip space (rotated, scaled and posed parts are parallelograms)
vec2 p = uOU.xy + aPos.x * uOU.zw + aPos.y * uV;
vUv = aPos;
gl_Position = vec4(p, 0.0, 1.0);
}`,t,[`uOU`,`uV`,`uTex`,`uBox`,`uSpan`,`uAlpha`,`uTime`,`uN`,`uDA`,`uDB`,`uDC`],[`aPos`]),this.part=this.program(n,r,[`uRectPx`,`uView`,`uTime`,`uKind`,`uCount`,`uSize`,`uRise`,`uSpeed`,`uAlpha`,`uP`,`uT0`,`uT1`,`uColor`,`uSoft`,`uHist`,`uHistDt`,`uLife`,`uVel`,`uSpread`,`uStar`],[`aSeed`,`aCorner`]),this.fx=this.program(o,s,[`uMode`,`uRectPx`,`uView`,`uColor`,`uAmt`,`uP`,`uTime`,`uA`,`uB`],[`aPos`]),this.ribbonProg=this.program(i,a,[`uM`,`uMt`,`uProj`,`uView`,`uMode`,`uColor`,`uAmt`,`uTime`,`uLen`,`uPulse`,`uSpread`],[`aV`]),this.quad=e.createBuffer(),e.bindBuffer(e.ARRAY_BUFFER,this.quad),e.bufferData(e.ARRAY_BUFFER,new Float32Array([0,0,1,0,0,1,1,1]),e.STATIC_DRAW);let l=new Float32Array(4608),d=new Uint16Array(1152),f=1234567,p=()=>(f=f*1103515245+12345&2147483647)/2147483647,m=[-1,-1,1,-1,-1,1,1,1];for(let e=0;e<u;e++){let t=p(),n=p(),r=p(),i=(e+.5)/u;for(let a=0;a<4;a++)l.set([t,n,r,i,m[a*2],m[a*2+1]],(e*4+a)*6);d.set([e*4,e*4+1,e*4+2,e*4+2,e*4+1,e*4+3],e*6)}this.partBuf=e.createBuffer(),e.bindBuffer(e.ARRAY_BUFFER,this.partBuf),e.bufferData(e.ARRAY_BUFFER,l,e.STATIC_DRAW),this.partIdx=e.createBuffer(),e.bindBuffer(e.ELEMENT_ARRAY_BUFFER,this.partIdx),e.bufferData(e.ELEMENT_ARRAY_BUFFER,d,e.STATIC_DRAW),e.disable(e.DEPTH_TEST),e.disable(e.CULL_FACE),e.enable(e.BLEND)}program(e,t,n,r){let i=this.gl,a=(e,t)=>{let n=i.createShader(e);if(i.shaderSource(n,t),i.compileShader(n),!i.getShaderParameter(n,i.COMPILE_STATUS)&&!i.isContextLost())throw Error(`comic shader: `+i.getShaderInfoLog(n));return n},o=i.createProgram();if(i.attachShader(o,a(i.VERTEX_SHADER,e)),i.attachShader(o,a(i.FRAGMENT_SHADER,t)),i.linkProgram(o),!i.getProgramParameter(o,i.LINK_STATUS)&&!i.isContextLost())throw Error(`comic link: `+i.getProgramInfoLog(o));let s={};for(let e of n)s[e]=i.getUniformLocation(o,e.startsWith(`uD`)||e===`uHist`?`${e}[0]`:e)??i.getUniformLocation(o,e);let c={};for(let e of r)c[e]=i.getAttribLocation(o,e);return{p:o,u:s,a:c}}resize(e,t){this.w=e,this.h=t,this.gl.viewport(0,0,e,t)}texture(e,t,n){let r=this.gl,i=r.createTexture();if(!i)return null;r.bindTexture(r.TEXTURE_2D,i),r.pixelStorei(r.UNPACK_PREMULTIPLY_ALPHA_WEBGL,!0),r.pixelStorei(r.UNPACK_FLIP_Y_WEBGL,!1);try{r.texImage2D(r.TEXTURE_2D,0,r.RGBA,r.RGBA,r.UNSIGNED_BYTE,e)}catch{return r.deleteTexture(i),null}return r.texParameteri(r.TEXTURE_2D,r.TEXTURE_WRAP_S,r.CLAMP_TO_EDGE),r.texParameteri(r.TEXTURE_2D,r.TEXTURE_WRAP_T,r.CLAMP_TO_EDGE),r.texParameteri(r.TEXTURE_2D,r.TEXTURE_MAG_FILTER,r.LINEAR),this.webgl2?(r.generateMipmap(r.TEXTURE_2D),r.texParameteri(r.TEXTURE_2D,r.TEXTURE_MIN_FILTER,r.LINEAR_MIPMAP_LINEAR)):r.texParameteri(r.TEXTURE_2D,r.TEXTURE_MIN_FILTER,r.LINEAR),{tex:i,w:t,h:n}}deleteTexture(e){e&&this.gl.deleteTexture(e.tex)}use(e){if(this.current===e)return;let t=this.gl;t.useProgram(e.p),this.current=e;for(let e=0;e<4;e++)t.disableVertexAttribArray(e);e===this.part?(t.bindBuffer(t.ARRAY_BUFFER,this.partBuf),t.enableVertexAttribArray(e.a.aSeed),t.vertexAttribPointer(e.a.aSeed,4,t.FLOAT,!1,24,0),t.enableVertexAttribArray(e.a.aCorner),t.vertexAttribPointer(e.a.aCorner,2,t.FLOAT,!1,24,16),t.bindBuffer(t.ELEMENT_ARRAY_BUFFER,this.partIdx)):e===this.ribbonProg?t.enableVertexAttribArray(e.a.aV):(t.bindBuffer(t.ARRAY_BUFFER,this.quad),t.enableVertexAttribArray(e.a.aPos),t.vertexAttribPointer(e.a.aPos,2,t.FLOAT,!1,0,0))}clip(e,t,n,r){let i=this.gl;i.enable(i.SCISSOR_TEST);let a=Math.max(0,Math.floor(e)),o=Math.max(0,Math.floor(t)),s=Math.min(this.w,Math.ceil(e+n)),c=Math.min(this.h,Math.ceil(t+r));i.scissor(a,this.h-c,Math.max(0,s-a),Math.max(0,c-o))}unclip(){this.gl.disable(this.gl.SCISSOR_TEST)}blend(e){let t=this.gl;e?t.blendFunc(t.ONE,t.ONE):t.blendFunc(t.ONE,t.ONE_MINUS_SRC_ALPHA)}layer(e,t,n,r,i,a,o,s,c,l,u,d,f,p=0){if(p===0){this.affine(e,t,n,r,0,0,i,a,o,s,c,l,u,d,f);return}let m=Math.cos(p),h=Math.sin(p),g=r*m,_=-r*h,v=i*h,y=i*m,b=t+r/2-(g+v)/2,x=n+i/2-(_+y)/2;this.affine(e,b,x,g,_,v,y,a,o,s,c,l,u,d,f)}affine(e,t,n,r,i,a,o,s,c,l,u,d,f,p,m){if(f<=.002)return;let h=this.gl,g=this.layerProg;this.use(g),this.blend(!1);let _=this.w,v=this.h;h.uniform4f(g.u.uOU,t/_*2-1,1-n/v*2,r/_*2,-i/v*2),h.uniform2f(g.u.uV,a/_*2,-o/v*2),h.uniform4f(g.u.uBox,s[0],s[1],s[2],s[3]),h.uniform4f(g.u.uSpan,c,l,u,d),h.uniform1f(g.u.uAlpha,f),h.uniform1f(g.u.uTime,p),h.uniform1i(g.u.uN,m?m.n:0),m&&m.n>0&&(h.uniform4fv(g.u.uDA,m.a),h.uniform4fv(g.u.uDB,m.b),h.uniform4fv(g.u.uDC,m.c)),h.activeTexture(h.TEXTURE0),h.bindTexture(h.TEXTURE_2D,e.tex),h.uniform1i(g.u.uTex,0),h.drawArrays(h.TRIANGLE_STRIP,0,4)}particles(e,t,n,r,i,a,o,s,c,d,f,p,m,h,g,_,v,y){if(c<=.002||o<=0)return;let b=this.gl,x=this.part;this.use(x),this.blend(y),b.uniform4f(x.u.uRectPx,t,n,r,i),b.uniform2f(x.u.uView,this.w,this.h),b.uniform1f(x.u.uTime,a),b.uniform1f(x.u.uKind,e);let S=Math.min(u,o);b.uniform1f(x.u.uCount,S/u),b.uniform1f(x.u.uSize,d),b.uniform1f(x.u.uRise,f),b.uniform1f(x.u.uSpeed,p),b.uniform1f(x.u.uAlpha,c),b.uniform2f(x.u.uP,m,h),b.uniform1f(x.u.uT0,g),b.uniform1f(x.u.uT1,_),b.uniform3f(x.u.uColor,s[0],s[1],s[2]),b.uniform1f(x.u.uSoft,v),b.uniform1f(x.u.uStar,+(e===l.Twinkle)),b.drawElements(b.TRIANGLES,S*6,b.UNSIGNED_SHORT,0)}embers(e,t,n,r,i,a,o,s,c,d,f,p,m,h,g){if(r<=.002||t<=0)return;let _=this.gl,v=this.part;this.use(v),this.blend(!m),_.uniform2f(v.u.uView,this.w,this.h),_.uniform4f(v.u.uRectPx,0,0,this.w,this.h),_.uniform1f(v.u.uTime,e),_.uniform1f(v.u.uKind,l.Embers),_.uniform1f(v.u.uCount,Math.min(u,t)/u),_.uniform1f(v.u.uSize,i),_.uniform1f(v.u.uRise,p),_.uniform1f(v.u.uSpeed,+!!m),_.uniform1f(v.u.uAlpha,r),_.uniform1f(v.u.uT0,h),_.uniform1f(v.u.uT1,g),_.uniform2fv(v.u.uHist,a),_.uniform1f(v.u.uHistDt,o),_.uniform1f(v.u.uLife,s),_.uniform2f(v.u.uVel,c,d),_.uniform1f(v.u.uSpread,f),_.uniform3f(v.u.uColor,n[0],n[1],n[2]),_.uniform1f(v.u.uSoft,m?0:.25),_.uniform1f(v.u.uStar,0),_.drawElements(_.TRIANGLES,Math.min(u,t)*6,_.UNSIGNED_SHORT,0)}ribbonBuffer(e,t){let n=this.gl,r=n.createBuffer();return r?(n.bindBuffer(n.ARRAY_BUFFER,r),n.bufferData(n.ARRAY_BUFFER,e,t?n.DYNAMIC_DRAW:n.STATIC_DRAW),this.current=null,r):null}ribbonUpdate(e,t,n){let r=this.gl;r.bindBuffer(r.ARRAY_BUFFER,e),r.bufferSubData(r.ARRAY_BUFFER,0,t.subarray(0,n)),this.current=null}deleteBuffer(e){e&&this.gl.deleteBuffer(e)}ribbon(e,t,n,r,i,a,o,s,c,l,u,d,f,p){if(c<=.002||t<3)return;let m=this.gl,h=this.ribbonProg;this.use(h),this.blend(!0),m.bindBuffer(m.ARRAY_BUFFER,e),m.vertexAttribPointer(h.a.aV,4,m.FLOAT,!1,16,0),m.uniform4f(h.u.uM,r[0],r[1],r[2],r[3]),m.uniform2f(h.u.uMt,r[4],r[5]),m.uniform3f(h.u.uProj,i,a,o),m.uniform2f(h.u.uView,this.w,this.h),m.uniform1f(h.u.uMode,n),m.uniform3f(h.u.uColor,s[0],s[1],s[2]),m.uniform1f(h.u.uAmt,c),m.uniform1f(h.u.uTime,l),m.uniform1f(h.u.uLen,u),m.uniform2f(h.u.uPulse,d,f),m.uniform1f(h.u.uSpread,p),m.drawArrays(m.TRIANGLE_STRIP,0,t)}rays(e,t,n,r,i,a,o,s,l,u,d,f,p,m){if(p<=.002)return;let h=this.gl,g=this.fx;this.use(g),this.blend(!0),h.uniform1f(g.u.uMode,c.Rays),h.uniform4f(g.u.uRectPx,e,t,n,r),h.uniform2f(g.u.uView,this.w,this.h),h.uniform3f(g.u.uColor,f[0],f[1],f[2]),h.uniform1f(g.u.uAmt,p),h.uniform2f(g.u.uP,i,a),h.uniform1f(g.u.uTime,m),h.uniform4f(g.u.uA,o,s,l,u),h.uniform4f(g.u.uB,d,0,0,0),h.drawArrays(h.TRIANGLE_STRIP,0,4)}fill(e,t,n,r,i,a,o,s,l,u=.5,d=.5,f=0){if(l<=.002&&e!==c.Page&&e!==c.Vignette)return;let p=this.gl,m=this.fx;this.use(m),this.blend(e===c.Leak||e===c.Flash),p.uniform1f(m.u.uMode,e),p.uniform4f(m.u.uRectPx,t,n,r,i),p.uniform2f(m.u.uView,this.w,this.h),p.uniform3f(m.u.uColor,a,o,s),p.uniform1f(m.u.uAmt,l),p.uniform2f(m.u.uP,u,d),p.uniform1f(m.u.uTime,f),p.drawArrays(p.TRIANGLE_STRIP,0,4)}glow(e,t,n,r,i){if(i<=.002||n<.5)return;let a=this.gl,o=this.fx;this.use(o),this.blend(!0);let s=n*2.2;a.uniform1f(o.u.uMode,c.Glow),a.uniform4f(o.u.uRectPx,e-s,t-s,s*2,s*2),a.uniform2f(o.u.uView,this.w,this.h),a.uniform3f(o.u.uColor,r[0],r[1],r[2]),a.uniform1f(o.u.uAmt,i),a.uniform2f(o.u.uP,e,t),a.uniform4f(o.u.uA,n,0,0,0),a.drawArrays(a.TRIANGLE_STRIP,0,4)}ring(e,t,n,r,i,a,o,s,l,u,d,f,p){if(s<=.002)return;let m=this.gl,h=this.fx;this.use(h),this.blend(!0);let g=Math.max(n,r)+a*2.5;m.uniform1f(h.u.uMode,c.Ring),m.uniform4f(h.u.uRectPx,e-g,t-g,g*2,g*2),m.uniform2f(h.u.uView,this.w,this.h),m.uniform3f(h.u.uColor,o[0],o[1],o[2]),m.uniform1f(h.u.uAmt,s),m.uniform2f(h.u.uP,e,t),m.uniform1f(h.u.uTime,l),m.uniform4f(h.u.uA,n,r,i,a),m.uniform4f(h.u.uB,u,d,f,p),m.drawArrays(m.TRIANGLE_STRIP,0,4)}dispose(){let e=this.gl;e.deleteBuffer(this.quad),e.deleteBuffer(this.partBuf),e.deleteBuffer(this.partIdx),e.deleteProgram(this.layerProg.p),e.deleteProgram(this.part.p),e.deleteProgram(this.fx.p),e.deleteProgram(this.ribbonProg.p),e.getExtension(`WEBGL_lose_context`)?.loseContext()}};export{c as n,l as r,d as t};