;(function(){try{if(typeof window==='undefined')return;window.__nexoraSrc=window.__nexoraSrc||{q:[],reg:function(c,g,s,n){this.q.push(['reg',c,g,s,n]);},regObj:function(g,n){this.q.push(['obj',g,n]);},block:function(){return false;}};window.__nexoraSrcBlock=function(c){try{return !!(window.__nexoraSrc&&window.__nexoraSrc.block&&window.__nexoraSrc.block(c));}catch(e){return false;}};window.__nexoraSpeedMul=window.__nexoraSpeedMul||function(v){try{if(window.__nexoraSrcBlock('speed')&&typeof v==='number'&&isFinite(v)&&v>0&&v<1000){window.__nexoraSpeedMulAt=Date.now();return v*((window.__NEXORA_MOD_CONFIG__||{}).speedMultiplier||1.5);}}catch(e){}return v;};}catch(e){}})();
// Chapter: The Butterfly Mountain. On foot up a high mountain trail at the blue hour, into a fir forest whose trunks and boughs hang heavy
// with sleeping monarch butterflies, to a clearing that faces the sunrise. When the first sun reaches the trees the butterflies wake, open
// their wings and lift off in a huge swirling cloud around the camper and Moss; one lands on Moss's nose. Then a sunlit meadow, the air full
// of them, and the road on toward home.
// Painted art: art/monarch (artgen/jobs_monarch*.json, cut_monarch.py). Sounds: art/sfx/mb_* (artgen/sfx_monarch.py). Music: 'Butterfly Mountain'.
// The butterflies (Swarm below): every one is a pair of painted wings (art/monarch/bfatlas.png: six upper sides, six undersides, made exactly
// symmetric) hinged on its body and flapping in 3D, thousands of them, instanced in a few meshes laid at their places in the painters' order
// (far trunks, mid trunks, near trunks, behind the pair, in front of the pair, at the lens). Resting ones sit where the trunk paintings have
// butterflies painted (sampled from the paint), wings folded or slowly opening; flying ones are moved on the CPU (swirl, wander, leave).
// Warm moments: the guide's pencil, the sleepy butterfly lifted back onto the bark, the girl's drawing, Moss holding still for a butterfly.
import * as PT from './paint.js';
import { audio } from './audio.js';
import { banks, bits, flock, bokeh } from './kit.js';
import { touch, notice } from './life.js';
import { U } from './world.js';
import { THREE } from './gfx.js';
const { v3 } = PT;
const sin = Math.sin, cos = Math.cos, abs = Math.abs, clamp = (v, a, b) => (v < a ? a : v > b ? b : v), lerp = (a, b, t) => a + (b - a) * t;
const sm = (t) => t * t * (3 - 2 * t), sstep = (a, b, x) => sm(clamp((x - a) / (b - a), 0, 1)), ease = (dt, r) => 1 - Math.exp(-dt * r);
const spring = (o, k, to, w, dt) => { o[k + 'v'] = (o[k + 'v'] || 0) + (w * w * (to - o[k]) - 2 * w * (o[k + 'v'] || 0)) * dt; o[k] = clamp(o[k] + o[k + 'v'] * dt, 0, 1); };

// ------------------------------------------------------------------ the walk
const LEN = 206, END = 199;
const RX0 = 147.2, RTX = 151.8, HORSEX = 10.5, POSTX = 33.5, GUIDEX = 42.6, SLEEPX = 75.4, BARKX = 77.6, GIRLX = 109, CLR0 = 141, CLRX = 150, PUDX = 175, BYEX = 191;
export const MONARCH = { LEN, END };
// a moment under way draws the camera in close; the clearing's sunrise pulls it back and up to hold the whole cloud
const MOM = { k: 0, want: 0, zoom: 0.56, base: 0.56 };
const SIG = { k: 0 };
// (owner playtest) the roost fir at the clearing: the camera frames the whole tree while it wakes and lifts off
const ROO = { k: 0, kv: 0 };
// the butterfly landing on Moss's nose: the camera comes down close to him
const NSC = { k: 0 };
// a caption on screen: the camera eases down until the pair stand clear above it (a caption never covers them)
const CAP = { k: 0 };
// the sunrise: SR.k eases 0 (blue hour) .. 1 (sun up); SR.t: seconds since it began (-1: not yet)
const SR = { k: 0, t: -1 };
export function monarchGround(x) {
  const rise = 4.6 * sstep(12, 136, x) + 1.3 * sstep(168, 202, x);
  const k = 1 - 0.75 * sstep(137, 143, x) * (1 - sstep(158, 165, x));   // the clearing lies almost flat
  return rise + (0.32 * sin(x * 0.045 + 0.6) + 0.12 * sin(x * 0.14 + 2)) * k;
}
function camBase(x) {
  if (x < 13) return { zoom: 1.16, lift: 1.3 };   // the opening: the trail high over the misty valley
  if (x < 34) return { zoom: 1.04, lift: 0.75 };
  if (x < 135) return { zoom: 0.95, lift: 0.45 };   // under the firs
  if (x < 168) return { zoom: 1.08, lift: 0.95 };   // the clearing
  return { zoom: 0.96, lift: 0.8 };
}
// a tall phone frame: closer under the firs, the pair higher in the frame (the trunks would otherwise dwarf them)
const ASPV = { v: 1.78 };
export function monarchCam(x) {
  let b = camBase(x);
  if (ASPV.v < 1) b = { zoom: b.zoom * 0.85, lift: b.lift - 0.45 };
  if (MOM.k > 0.001) b = { zoom: lerp(b.zoom, ASPV.v < 1 ? Math.min(MOM.zoom, 0.45) : MOM.zoom, MOM.k), lift: lerp(b.lift, ASPV.v < 1 ? -0.8 : -0.55, MOM.k) };
  if (SIG.k > 0.001) b = { zoom: lerp(b.zoom, 0.5, SIG.k), lift: lerp(b.lift, -0.35, SIG.k) };
  if (ROO.k > 0.001) b = { zoom: lerp(b.zoom, ASPV.v < 1 ? 1.5 : 1.02, ROO.k), lift: lerp(b.lift, ASPV.v < 1 ? 1.6 : 1.3, ROO.k) };
  if (NSC.k > 0.001) b = { zoom: lerp(b.zoom, 0.33, NSC.k), lift: lerp(b.lift, -0.78, NSC.k) };
  if (CAP.k > 0.001) b = { zoom: b.zoom, lift: b.lift - CAP.k };
  return b;
}
// the panorama pans from the forested ridges to the sunrise in the east, reached at the clearing
export function monarchPan(cx) { return sm(clamp((cx - 4) / 142, 0, 1)); }

// ------------------------------------------------------------------ painted people and horses (pose swaps, crossfaded)
// height of each figure's reference pose (m); every other pose of the same painted sheet scales from it by its raw painted height
// (owner rule 2026-11-28, NPC proportions) the adults stand back at the people's depth: scaled up so they read at or above the camper's height
const AD = 1.3;
const GROUPS = { gd: ['gdh', 1.62, ['gdh', 'gdw', 'gdd', 'gdo', 'gdv', 'gdl']], gu: ['gdu', 1.62, ['gu0', 'gdu', 'gdp', 'gdp2', 'gdn', 'gu5', 'gdb', 'gdb2']],
  gl: ['gl2', 1.1, ['gl0', 'gl1', 'gl2', 'gl3', 'gl4', 'gl5', 'gl6', 'gl7']], hc: ['hc0', 2.15, ['hc0', 'hc1']], hg: ['hg0', 2.1, ['hg0', 'hg1', 'hg2']],
  hm: ['hm0', 1.72 * AD, ['hm0', 'hm1']], vc: ['vcp', 1.7 * AD, ['vcs', 'vcp']], vp: ['vpp', 1.74 * AD, ['vph', 'vpp']], vs: ['vs1', 1.68 * AD, ['vs1', 'vs2', 'vs3']], dd: ['da', 1.55, ['db', 'da', 'dw']], dy: ['ya', 1.2, ['yb', 'ya']], ch: ['cu2', 1.05, ['ch0', 'ch1', 'ch2', 'ch3', 'cu0', 'cu1', 'cu2', 'cu3']], cr: ['cr4', 1.0, ['cr0', 'cr1', 'cr2', 'cr3', 'cr4', 'cr5', 'cr6', 'cr7']], rs: ['mt2', 1.78, ['mr0', 'mr1', 'mr2', 'mr3', 'mt2', 'mt3', 'hk2', 'hk3']], om: ['om0', 1.68 * AD, ['om0', 'om1']], mw: ['mw0', 1.62 * AD, ['mw0', 'mw1']], by: ['by0', 1.3, ['by0', 'by1']], ow: ['ow0', 1.5 * AD, ['ow0', 'ow1']] };
const REF = {}; for (const k in GROUPS) for (const n of GROUPS[k][2]) REF[n] = [GROUPS[k][0], GROUPS[k][1]];
function H(W, n) { const m = W.man.meta[n], r = REF[n]; if (!m || !r) return 1; return m.oh * r[1] / W.man.meta[r[0]].oh; }
class Fig {
  constructor(W, L, poses, x, y, o = {}) {
    this.W = W; this.L = L; this.x = x; this.y = y; this.o = o; this.k = 0; this.flip = !!o.flip; this.poses = poses;
    if (o.shadow !== false) { const w0 = Math.min(2.6, H(W, poses[0]) * W.F(poses[0]).aspect * 0.72); this.sh = [L.put('shadow', x, y + 0.02, 0.13, { w: w0, ay: 0.5, mode: 3, alpha: 0.6 }), L.put('shadow', x, y + 0.012, 0.06, { w: w0 * 0.55, ay: 0.5, mode: 3, alpha: 0.6 })]; }
    this.ids = poses.map((n, i) => { const m = W.man.meta[n], foot = m ? m.foot : 0.5; return L.put(n, x, y, H(W, n), { ax: this.flip ? 1 - foot : foot, ay: 0, flip: this.flip, root: 0.02, alpha: i ? 0 : 1, bright: o.bright || 1 }); });
    this.from = -1; this.u = 1; this.xf = o.xf !== undefined ? o.xf : 0.3; this.rise = 0; W._mbFigs.push(this);
  }
  // a pose change crossfades: the new painting comes up first, the old one goes after it, so the figure never thins out
  set(k, q = {}) { if (k === this.k) return;
    if (q.snap || this.xf <= 0) { if (this.from >= 0) this.L.s.look(this.ids[this.from], 0); this.L.s.look(this.ids[this.k], 0); this.from = -1; this.k = k; this.u = 1; this.apply(); return; }
    const vis = this.u < 1 && this.from >= 0 && this.u < 0.5 ? this.from : this.k, other = vis === this.k ? this.from : this.k;
    if (other >= 0 && other !== k && other !== vis) this.L.s.look(this.ids[other], 0);
    if (vis === k) { this.k = k; this.from = -1; this.u = 1; this.apply(); return; }
    this.from = vis; this.k = k; this.u = 0; this.rise = q.rise || 0; this.apply(); }
  step(dt) { if (this.u >= 1) return; this.u = Math.min(1, this.u + dt / this.xf); this.apply(); if (this.u >= 1) { if (this.from >= 0 && this.from !== this.k) this.L.s.look(this.ids[this.from], 0); this.from = -1; } }
  apply() { const a = this.o.alpha !== undefined ? this.o.alpha : 1, u = this.u;
    this.L.s.look(this.ids[this.k], a * (u >= 1 ? 1 : sm(Math.min(1, u / 0.6))));
    if (this.from >= 0 && this.from !== this.k) this.L.s.look(this.ids[this.from], a * (1 - sm(clamp((u - 0.4) / 0.6, 0, 1))));
    if (this.rise) { this.L.s.aPos[this.ids[this.k] * 3 + 1] = this.y - this.rise * (1 - sm(u)); this.L.s.at[0].needsUpdate = true; if (u >= 1) this.rise = 0; } }
  place(x, y, face) {
    this.x = x; this.y = y; const fl = face !== undefined ? face < 0 : this.flip;
    this.ids.forEach((id, i) => { const n = this.poses[i], m = this.W.man.meta[n], foot = m ? m.foot : 0.5; if (fl !== this.flip) { this.L.s.frame(id, this.W.F(n), fl); this.L.s.aSize[id * 4 + 2] = fl ? 1 - foot : foot; this.L.s.at[1].needsUpdate = true; } this.L.s.move(id, x, y); });
    if (this.rise && this.u < 1) this.L.s.aPos[this.ids[this.k] * 3 + 1] = y - this.rise * (1 - sm(this.u));
    this.flip = fl; if (this.sh) { this.L.s.move(this.sh[0], x, y + 0.02); this.L.s.move(this.sh[1], x, y + 0.012); }
  }
  // a point on the current painting (u across from its left edge as painted, v down from its top), in the world
  pt(u, v) { const n = this.poses[this.k], h = H(this.W, n), w = h * this.W.F(n).aspect, m = this.W.man.meta[n], foot = m ? m.foot : 0.5; return [this.x + (this.flip ? -1 : 1) * (u - foot) * w, this.y + (1 - v) * h]; }
}

// ------------------------------------------------------------------ rigged figures: the horses and the guide are Tripo models rigged and animated in Blender,
// their clips rendered from the painted texture (artgen/bl_monarch_horse.py, bl_monarch_guide.py; packed by artgen/pack_monarch_rigs.py into rhc,
// rhg, rgd + manifest.rigs). Played frame by frame, each frame blended into the next so even the slow clips move continuously; a state is a
// transition clip (optionally reversed), a one-shot and a loop; nothing ever crossfades between two different poses.
function rigFrames(W, key, page) {
  W._mbRigF = W._mbRigF || {}; if (W._mbRigF[key]) return W._mbRigF[key];
  const m = W.man.rigs[key], im = W.imgs[key], A = W.page(page), out = {}; let k = 0;
  for (const c of m.order) { out[c] = []; for (let i = 0; i < m.clips[c]; i++, k++) { const sx = (k % m.cols) * m.fw, sy = Math.floor(k / m.cols) * m.fh, nm = `${key}_${c}${i}`; A.def(nm, m.fw, m.fh, (cx) => cx.drawImage(im, sx, sy, m.fw, m.fh, 0, 0, m.fw, m.fh), 1, true); out[c].push(nm); } }
  return (W._mbRigF[key] = out);
}
class Rig {
  // specs[k]: {loop, via, rev, once, hold}; dur: seconds per clip; o: {flip, shw (shadow width), walk: m/s}
  constructor(W, L, key, page, specs, dur, x, y, o = {}) {
    this.W = W; this.L = L; this.m = W.man.rigs[key]; this.F = rigFrames(W, key, page); this.specs = specs; this.dur = dur; this.x = x; this.y = y; this.flip = !!o.flip; this.o = { ...o, still: true };
    const m = this.m; this.h = m.fh / m.pxm; this.ax = m.ox / m.fw; this.ay = 1 - m.oy / m.fh;
    if (o.shadow !== false) { this.sh = L.put('shadow', x, y + 0.02, 0.14, { w: o.shw || 1.0, ay: 0.5, mode: 3, alpha: 0.45 }); }
    const f0 = this.F[specs[o.start || 0].loop][0], q = { ax: this.flip ? 1 - this.ax : this.ax, ay: this.ay, flip: this.flip, root: 0.02, bright: o.bright || 1 };
    this.a = L.put(f0, x, y, this.h, q); this.b = L.put(f0, x, y, this.h, { ...q, alpha: 0 });
    this.k = o.start || 0; this.q = []; this.clip = specs[this.k].loop; this.u = (x * 0.37) % 1; this.loop = true; this.rev = false; this.cur = 0; this.tx = null; this.v = 0;
    W._mbFigs.push(this);
  }
  set(k) { if (k === this.k && !this.q.length) return; this.k = k; const s = this.specs[k]; this.q = [];
    if (s.via) this.q.push({ c: s.via, rev: !!s.rev }); if (s.once) this.q.push({ c: s.once, hold: !!s.hold }); this.q.push({ c: s.loop || 'idle', loop: true }); this.next(); }
  play(c) { this.q = [{ c }, { c: this.specs[this.k].loop || 'idle', loop: true }]; this.next(); }
  next() { const it = this.q.shift(); this.clip = it.c; this.loop = !!it.loop; this.rev = !!it.rev; this.hold = !!it.hold; this.u = 0; this.cur = this.rev ? this.F[this.clip].length - 1 : 0; }
  // walk a few steps to tx (a horse), then stand
  walkTo(tx) { this.tx = tx; this.q = []; this.clip = 'walk'; this.loop = true; this.rev = false; this.cur = 0; this.face(tx < this.x ? -1 : 1); }
  face(d) { const fl = d < 0; if (fl === this.flip) return; this.flip = fl; const s = this.L.s; for (const id of [this.a, this.b]) { s.aSize[id * 4 + 2] = fl ? 1 - this.ax : this.ax; } s.at[1].needsUpdate = true; }
  step(dt) {
    const F = this.F[this.clip], n = F.length, s = this.L.s;
    if (this.tx !== null) { const d = this.tx - this.x, sp = this.o.walk || 0.9; this.v = lerp(this.v, abs(d) > 0.05 ? sp : 0, ease(dt, 3)); const st = Math.sign(d) * Math.min(abs(d), this.v * dt); this.x += st;
      this.u += abs(st) / ((this.m.stride && this.m.stride.walk) || 1.5); if (abs(d) < 0.05 && this.v < 0.15) { this.tx = null; this.v = 0; this.q = [{ c: this.specs[this.k].loop || 'idle', loop: true }]; this.next(); return; } this.place(this.x, this.W.ground(this.x) - 0.03); }
    else this.u += dt / (this.dur[this.clip] || 2);
    if (this.u >= 1) { if (this.loop) this.u %= 1; else if (this.hold) this.u = 1; else if (this.q.length) { this.next(); return this.step(0); } else this.u = 1; }
    const p = (this.rev ? 1 - this.u : this.u) * (this.loop ? n : n - 1), i0 = Math.floor(p) % n, i1 = this.loop ? (i0 + 1) % n : Math.min(n - 1, i0 + 1), fr = p - Math.floor(p);
    const W = this.W, walk = this.clip === 'walk' || (this.o.snap && (this.dur[this.clip] || 2) / n < this.o.snap); this.cur = walk && fr > 0.5 ? i1 : i0;
    s.frame(this.a, W.F(F[this.cur]), this.flip); s.frame(this.b, W.F(F[i1]), this.flip); s.look(this.b, walk ? 0 : fr * 0.999);
  }
  place(x, y) { this.x = x; this.y = y; const s = this.L.s; s.move(this.a, x, y); s.move(this.b, x, y); if (this.sh !== undefined) s.move(this.sh, x, y + 0.02); }
  pt(name) { const P = this.m.pts[this.clip], p = P[Math.min(P.length - 1, this.cur)][name], m = this.m; return [this.x + (this.flip ? -1 : 1) * (p[0] - m.ox) / m.pxm, this.y + (m.oy - p[1]) / m.pxm]; }
}

// ------------------------------------------------------------------ the monarchs
// One butterfly: two wing quads hinged on the body's axis. Local: x across the wing (0 at the body, 1 at its tip), y along the body (-1 tail,
// 1 head). The wing angle a: 0 spread flat, ~1.5 folded up over the back. The body's frame: f forward (head), r right, u the back (dorsal).
// Per instance: iPos, iDir (f, roll), iUp (a hint for the back's direction), iFlap (a0, amp, freq, phase: a = a0 + amp * wave(t * freq + phase);
// a CPU-driven one has freq 0 and its phase moved by the CPU), iLook (wingspan m, variant 0..5, alpha, brightness).
const BF_VS = `
attribute float aSide; attribute vec3 iPos; attribute vec4 iDir; attribute vec3 iUp; attribute vec4 iFlap; attribute vec4 iLook;
uniform float uTime; uniform vec4 uCell[6];
varying vec2 vUvT; varying vec2 vUvU; varying float vFace; varying vec3 vW; varying float vA; varying float vTr; varying float vDif; varying float vB;
void main(){
  float ph = uTime * iFlap.z + iFlap.w;
  float sk = clamp(iFlap.z * .25, 0., 1.) + step(iFlap.z, 0.) * step(.2, iFlap.y);   // a beating wing's downstroke is quicker than its upstroke; a slow bask is a plain sine
  float w = sin(ph * 6.2832) + .32 * sk * sin(ph * 12.566 - .8);
  vec2 q = position.xy; float s = aSide;
  float a = iFlap.x + iFlap.y * w + iFlap.y * .22 * q.x * cos(ph * 6.2832);   // the tip lags the root a little
  vec4 cl = uCell[int(iLook.y + .5)];   // half width, half height (uv), centre u, centre v of this variant's painting
  float span = iLook.x * .5, len = span * cl.y / cl.x;
  vec3 l = vec3(s * q.x * cos(a) * span, q.y * len, q.x * sin(a) * span);
  vec3 f = normalize(iDir.xyz), r = cross(f, iUp); r = length(r) < 1e-3 ? vec3(1., 0., 0.) : normalize(r); vec3 up = cross(r, f);
  float cr = cos(iDir.w), sr = sin(iDir.w); vec3 r2 = r * cr + up * sr, u2 = up * cr - r * sr;
  vec3 p = iPos + r2 * l.x + f * l.y + u2 * l.z;
  vec3 wd = r2 * (s * cos(a)) + u2 * sin(a), n = normalize(cross(wd, f)) * s;   // the wing's upper side faces n
  vec3 vd = normalize(cameraPosition - p);
  vFace = dot(n, vd);
  vec3 nf = vFace > 0. ? n : -n;
  vec3 L = normalize(vec3(.55, .35, -.75));
  vTr = clamp(-dot(nf, L), 0., 1.); vDif = clamp(dot(nf, L) * .5 + .5, 0., 1.);
  float cu = cl.z + s * q.x * cl.x, cv = cl.w - q.y * cl.y;
  vUvT = vec2(cu / 6., 1. - cv * .5); vUvU = vec2((cl.z - s * q.x * cl.x) / 6., .5 - cv * .5);
  vW = p; vA = iLook.z; vB = iLook.w;
  gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.);
}`;
const BF_FS = `
uniform sampler2D uTex, uNoise; uniform vec3 uFogC, uAmb, uSunC; uniform float uGK; uniform float uKey, uGlow, uFog, uFog0, uFog1, uBias, uTime, uOcc; uniform vec4 uOccA, uOccB; uniform vec2 uRes;
varying vec2 vUvT; varying vec2 vUvU; varying float vFace; varying vec3 vW; varying float vA; varying float vTr; varying float vDif; varying float vB;
void main(){
  vec4 t = vFace > 0. ? texture2D(uTex, vUvT, uBias) : texture2D(uTex, vUvU, uBias);
  if (t.a < .004) discard;
  vec3 c = t.rgb / max(t.a, .001);
  // the long shafts of the low sun: bands across the air, slowly drifting; inside one a wing lights up from behind like stained glass
  float bc = dot(vW.xy, vec2(.6, -.8)) + vW.z * .25;
  float sh = smoothstep(.42, .7, texture2D(uNoise, vec2(bc * .045 + uTime * .003, .37)).r * .7 + texture2D(uNoise, vec2(bc * .13 - uTime * .005, .71)).g * .3);
  vec3 col = c * (uAmb * (.78 + .22 * vDif) + uSunC * uKey * (.3 + .7 * vDif)) * vB;
  col += c * uSunC * uGlow * uGK * (.25 + .75 * sh) * (.35 + 1.25 * vTr) * vB;
  float fg = uFog * smoothstep(uFog0, uFog1, -vW.z);
  col = mix(col, uFogC, fg);
  float a = t.a * vA;
  if (uOcc > 0.) {   // passing in front of the camper or Moss: it thins out over them, as the near plants do
    vec2 sp = gl_FragCoord.xy / uRes;
    float oa = 1. - smoothstep(.7, 1.15, length((sp - uOccA.xy) / uOccA.zw)), ob = 1. - smoothstep(.7, 1.15, length((sp - uOccB.xy) / uOccB.zw));
    a *= 1. - .6 * max(oa, ob) * uOcc;
  }
  gl_FragColor = vec4(col * a, a);
}`;
const PREMULT = { transparent: true, depthTest: false, depthWrite: false, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation,
  blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor };
const TAU = Math.PI * 2;
class Swarm {
  // o: {z0, z1 (the depth band its fliers keep to), fog, fog0, fog1, bias (mip bias: soft focus at the lens), occ (thin over the pair)}
  constructor(W, base, tex, cells, cap, o = {}) {
    this.W = W; this.cap = cap; this.n = 0; this.list = []; this.o = o; this.dirty = false;
    const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', base.pos); g.setAttribute('aSide', base.side); g.setIndex(base.idx);
    this.aPos = new Float32Array(cap * 3); this.aDir = new Float32Array(cap * 4); this.aUp = new Float32Array(cap * 3); this.aFlap = new Float32Array(cap * 4); this.aLook = new Float32Array(cap * 4);
    const mk = (arr, n, name) => { const a = new THREE.InstancedBufferAttribute(arr, n); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(name, a); return a; };
    this.at = [mk(this.aPos, 3, 'iPos'), mk(this.aDir, 4, 'iDir'), mk(this.aUp, 3, 'iUp'), mk(this.aFlap, 4, 'iFlap'), mk(this.aLook, 4, 'iLook')];
    g.instanceCount = 0; this.geo = g;
    this.u = { uTex: { value: tex }, uNoise: U.uNoise, uCell: { value: cells }, uTime: U.uTime, uFogC: U.uFogC, uAmb: U.uAmb, uSunC: U.uSunC, uRes: U.uRes, uOccA: U.uOccA, uOccB: U.uOccB,
      uKey: W._mbKey, uGlow: W._mbGlow, uGK: { value: o.glowK !== undefined ? o.glowK : 1 }, uFog: { value: o.fog || 0 }, uFog0: { value: o.fog0 || 0 }, uFog1: { value: o.fog1 || 30 }, uBias: { value: o.bias || 0 }, uOcc: { value: o.occ ? (o.occ === true ? 1 : o.occ) : 0 } };
    this.mat = new THREE.ShaderMaterial({ vertexShader: BF_VS, fragmentShader: BF_FS, uniforms: this.u, ...PREMULT, side: THREE.DoubleSide });
    this.mesh = new THREE.Mesh(g, this.mat); this.mesh.frustumCulled = false; W.add(this.mesh); W.keep(this);
    this.z0 = o.z0; this.z1 = o.z1;
  }
  add(a) { if (this.n >= this.cap) return null; a.m = this; a.i = this.n++; this.geo.instanceCount = this.n; this.list.push(a); this.write(a); return a; }
  write(a) {
    const i = a.i; this.aPos[i * 3] = a.x; this.aPos[i * 3 + 1] = a.y + (a.bob || 0); this.aPos[i * 3 + 2] = a.z;
    this.aDir[i * 4] = a.fx; this.aDir[i * 4 + 1] = a.fy; this.aDir[i * 4 + 2] = a.fz; this.aDir[i * 4 + 3] = a.roll || 0;
    this.aUp[i * 3] = a.ux; this.aUp[i * 3 + 1] = a.uy; this.aUp[i * 3 + 2] = a.uz;
    this.aFlap[i * 4] = a.a0; this.aFlap[i * 4 + 1] = a.amp; this.aFlap[i * 4 + 2] = a.fq; this.aFlap[i * 4 + 3] = a.ph;
    this.aLook[i * 4] = a.span; this.aLook[i * 4 + 1] = a.v; this.aLook[i * 4 + 2] = a.al; this.aLook[i * 4 + 3] = a.br || 1;
    if (!this.dirty) { this.lo = i; this.hi = i; } else { if (i < this.lo) this.lo = i; if (i > this.hi) this.hi = i; } this.dirty = true;
  }
  // (perf) only the span of instances written since the last upload goes up to the GPU, not the whole swarm (three merges the ranges and clears them once uploaded)
  flush() { if (!this.dirty) return; const n = this.hi - this.lo + 1; for (const a of this.at) { a.addUpdateRange(this.lo * a.itemSize, n * a.itemSize); a.needsUpdate = true; } this.dirty = false; }
  dispose() { this.geo.dispose(); this.mat.dispose(); }
}
// the angle a wing has right now under the shader's own clock (so a change of rhythm can pick up from it without a jump)
function wingNow(a, T) { const ph = T * a.fq + a.ph, sk = clamp(a.fq * 0.25, 0, 1); return a.a0 + a.amp * (sin(ph * TAU) + 0.32 * sk * sin(ph * TAU * 2 - 0.8)); }
// a new resting rhythm, continuing from the angle the wings have now (a pure sine: the phase is solved for)
function setRest(a, T, a0, amp, fq) { const cur = wingNow(a, T); a.a0 = a0; a.amp = amp; a.fq = fq; const s = clamp((cur - a0) / Math.max(1e-3, amp), -1, 1); a.ph = ((Math.asin(s) / TAU - T * fq) % 1 + 1) % 1; }

// ------------------------------------------------------------------ build
export async function monarchBuild(W) {
  const g = W.ground, R = W.R, rnd = (a, b) => a + R() * (b - a);
  await W.loadArt('monarch');
  W.common();
  // every figure breathes (a slow swell of its painting from the feet up), so nobody stands frozen between pose changes
  W._mbFigs = []; W.ticks.push((S, dt, t) => { for (const f of W._mbFigs) { f.step(dt); if (!f.o.still) { const k = 1 + (f.o.breath || 0.007) * sin(t * (f.o.bf || 1.5) + f.x * 1.7), n = f.poses[f.k], h = H(W, n) * k; f.L.s.size(f.ids[f.k], H(W, n) * W.F(n).aspect * (1 + (k - 1) * 0.3), h); } } });
  MOM.k = 0; MOM.kv = 0; MOM.want = 0; SIG.k = 0; SIG.kv = 0; ROO.k = 0; ROO.kv = 0; NSC.k = 0; NSC.kv = 0; CAP.k = 0; SR.k = 0; SR.t = -1;
  W._mbKey = { value: 0.2 }; W._mbGlow = { value: 0 };
  W.def('mote', 32, 32, (c, w, h) => PT.softDot(c, w, h, '#fff2c8', 1));
  // ---- page 1: the small things and the people
  for (let i = 0; i < 13; i++) W.art('un' + i, 300, { leaf: [0, 1, 7, 8, 9, 10, 12].includes(i) ? -0.45 : undefined });
  for (let i = 0; i < 10; i++) W.art('cl' + i, 260);
  W.art('tnt', 360); W.art('fpt', 200);
  for (const n of ['pot', 'owl0', 'owl1', 'owf', 'ck0', 'ck1', 'msh', 'twg', 'tw2', 'cns']) W.art(n, n[0] === 'o' ? 220 : 140);
  W.art('rpost', 160); W.art('rspan', 200);
  for (const n of ['nb', 'pc', 'dr0', 'dr1', 'bench', 'bp', 'rope', 'cray', 'mk', 'trough']) W.art(n, ['rope', 'bench', 'trough', 'mk', 'bp'].includes(n) ? 300 : 140);
  for (let i = 0; i < 6; i++) W.art('pd' + i, 240, { leaf: i >= 3 ? -0.5 : undefined });
  for (const n of ['fg0', 'fg1', 'fg2', 'fg3', 'fg4', 'fg5']) W.art(n, 0, { scale: 0.3, as: n + 'f', leaf: -0.6 });
  bits(W);
  await W.breathe();
  // ---- page 2: the trees
  for (let i = 0; i < 5; i++) W.art('ft' + i, 1000, { page: 2, leaf: 0.5 });
  for (let i = 0; i < 6; i++) W.art('tc' + i, 1300, { page: 2 });
  // each giant's upper bark again (a tall phone frame or the sunrise's wide shot looks higher than the paintings reach): drawn above its
  // trunk, its lower fifth fading out over the trunk's top edge, so the trunk simply goes on up out of the frame
  for (let i = 0; i < 6; i++) { const im = W.imgs['tc' + i], sh = Math.round(im.height * 0.7);
    W.def('tx' + i, Math.round(im.width * 700 / sh), 700, (c, w, h) => { c.drawImage(im, 0, 0, im.width, sh, 0, 0, w, h); c.globalCompositeOperation = 'destination-in'; const gr = c.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#000'); gr.addColorStop(0.78, '#000'); gr.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = gr; c.fillRect(0, 0, w, h); }, 1, 3); }
  await W.breathe();
  // ---- page 3: the long strips, the boughs
  for (const n of ['vg0', 'vg1', 'vg2', 'ff0', 'ff1']) W.art(n, 0, { page: 3, leaf: n === 'vg0' || n === 'vg2' ? -0.3 : undefined });
  for (let i = 0; i < 7; i++) W.art('bg' + i, 420, { page: 3, leaf: -0.4 });
  await W.breathe();
  // ---- page 4: the people and the horses
  // (the guide and the horses are rigged now: their painted poses gd*, gu*, hc*, hg* stay in art/ but are not loaded)
  const PEOPLE = [...GROUPS.gl[2], ...GROUPS.hm[2], ...GROUPS.vc[2], ...GROUPS.vp[2], ...GROUPS.vs[2], ...GROUPS.dd[2], ...GROUPS.dy[2], ...GROUPS.ch[2], ...GROUPS.cr[2], ...GROUPS.rs[2], ...GROUPS.om[2], ...GROUPS.mw[2], ...GROUPS.by[2], ...GROUPS.ow[2]];
  for (const n of PEOPLE) W.art(n, /^h[cg]/.test(n) ? 360 : 320, { page: 4 });
  await W.breathe();
  const F = (n) => W.F(n), asp = (n) => F(n).aspect;

  // ================================================================ the sky: the misty ranges at the blue hour, the sunrise in the east
  W.backdrop({ a: W.tex.back, b: W.tex.back2, aspect: W.man.back.back[0] / W.man.back.back[1], sun: [0.835, 0.62], zoom: 1.06, vo: 0.02, sky: [0.7, 0.98, 0.004, 0.008], haze: [0.3, 0.46, 0.35, 0] });
  W.toFront();
  const fill = (z, fn, top, bot, fog, x0, x1, o = {}) => W.ridge({ z, fn, x0, x1, top: v3(top), bot: v3(bot), gradH: 8, fog, grain: 0.06, ns: 0.03, gtex: W.tex.ground, gtexS: 0.05, gdark: 0.5, edge: 0.3, ...o });
  const strip = (L, names, x0, x1, h, yFn, o = {}) => { const Rr = o.rng || R; let k = 0; for (let x = x0; x < x1; k++) { const n = names[k % names.length], w = h * asp(n); L.put(n, x + w / 2, yFn(x + w / 2) - h * (o.sink || 0.15), h * (0.96 + Rr() * 0.08), { flip: k % 2 === 1, root: o.root || 0.05, bright: (o.bright || 1) * (0.94 + Rr() * 0.1) }); x += w * (o.step || 0.7); } };
  const MI = [];   // the mist sheets, so they can catch the sunrise
  const mist = (z, y0, y1, o) => { const m = W.mist(z, y0, y1, o); m.glow0 = o.glow || 0.3; MI.push(m); return m; };

  // ---------------- far: rows of firs across the valley, fading into the mist
  mist(-95, -6, 14, { alpha: 0.4, scale: 0.01, speed: 0.004, glow: 0.3 });
  { const L = W.layer(-60, { fog: 0.5, cap: 30, page: 3 }); strip(L, ['ff0'], -70, LEN + 70, 12, (x) => -5 + g(x) * 0.4, { sink: 0, step: 0.8 }); }
  // the opposite ridge before the sun: a line of other walkers' headlamps climbing a switchback, and a camp's thin smoke
  const LAMPS = { L: W.layer(-56, { cap: 16, dynamic: true }), ids: [], sm: [] };
  W.def('lampdot', 32, 32, (c, w, h) => PT.softDot(c, w, h, '#ffd9a0', 1));
  const SWB = [[6, -2.6], [14, -1.4], [9, 0.2], [18, 1.6], [12, 3.0], [21, 4.4]];   // the switchback's corners (x, y) at z -56
  for (let i = 0; i < 8; i++) LAMPS.ids.push({ i: LAMPS.L.put('lampdot', 0, -99, 0.42, { ax: 0.5, ay: 0.5, alpha: 0, mode: 1 }), u: i * 0.11 });
  for (let i = 0; i < 6; i++) LAMPS.sm.push({ i: LAMPS.L.put('mote', 27, -99, 1, { ax: 0.5, ay: 0.5, alpha: 0 }), u: i / 6 });
  const SUNG = W.sunGlow(-52, 70, 0.0);
  mist(-42, -5, 8, { alpha: 0.45, scale: 0.02, speed: 0.008, glow: 0.35 });
  // (r23) ff1 is repainted standing on solid forest floor (no misty foot), a narrower painting, so more tiles: they draw from their own
  // random stream, and the chapter's stream is advanced exactly as the old row (2400 x 339) did, so every tree after it stays where it was
  const FF1L = W.layer(-34, { fog: 0.34, cap: 30, page: 3 }); { const L = FF1L; strip(L, ['ff1'], -50, LEN + 50, 10, (x) => -3.6 + g(x) * 0.6 - 2.6 * (1 - sstep(24, 40, x)), { sink: 0, step: 0.78, rng: PT.rng(3401) });
    for (let x = -50, wo = 10 * 2400 / 339; x < LEN + 50; x += wo * 0.78) { R(); R(); } }
  await W.breathe();

  // ---------------- the far wood: whole firs, and through the forest stretch trunks hung with butterflies
  const zF = -24, fF = (x) => g(x) * 0.85 - 0.4, fFT = (x) => fF(x) - 0.2 - 1.4 * (1 - sstep(14, 30, x));
  // where the camera rides high (the open slopes at the start and the end) the far trees go a little deeper, so their feet pass behind the
  // banks of the middle wood instead of ending just over them
  const fSink = (x) => 0.9 * (1 - sstep(26, 34, x)) + 0.9 * sstep(166, 174, x);
  // (r23) past the clearing the far trees are seen only in the sunrise, whose bright warm haze washed them out at the layer's fog 0.3: there
  // they keep a lighter haze, so they read as solid trees in the warm light
  const fFog = (x) => 0.3 - 0.18 * sstep(162, 172, x);
  // (owner v3 1:12) no mist sheet in the wood: at z -18 one lay across every far trunk's foot (a pale band, the trees floating), and
  // moved behind the far wood it still lay along the ground line between them. The valley mist stays out over the far hills (z -42, -95)
  fill(zF - 1.5, fFT, '#4c6276', '#2c3a4a', 0.34, -40, LEN + 40, { edge: 1.1 });
  const FAR = W.layer(zF, { fog: 0.3, cap: 120, page: 2 });
  const perch = { F: [], M: [], N: [], A: [], L: [] };   // where the painted butterflies sit, per band: [x, y, z, outward hint]
  const placeTree = (L, band, n, x, y, h, o = {}) => { const flip = o.flip !== undefined ? o.flip : R() < 0.5; const fq = o.fog !== undefined ? { fog: o.fog } : {}; L.put(n, x, y, h, { flip, root: o.root !== undefined ? o.root : 0.04, sway: o.sway !== undefined ? o.sway : 0.004, bright: o.bright || 1, ...fq }); if (o.ext) o.ext.put('tx' + n.slice(2), x, y + h * 0.86, h * 0.7, { flip, root: 0, bright: o.bright || 1, ...fq }); if (band && o.perch) samplePerch(band, n, x, y, h, flip, L.z + 0.05, o.perch, o.maxY); };
  // (owner v3 1:12) far and middle trees fade only their last 1% into the ground (their feet sit under the banks in front): over 4% the
  // foot went see-through and the pale valley showed through it
  // the trunk paintings have butterflies painted on: sample where (orange and tawny wing colours), so resting ones sit on the painted ones
  const SAMP = {};
  function samplePerch(band, n, x, y, h, flip, z, count, maxY) {
    if (!SAMP[n]) { const im = W.imgs[n], cw = 90, ch = Math.round(cw * im.height / im.width), c = document.createElement('canvas'); c.width = cw; c.height = ch; const cx = c.getContext('2d', { willReadFrequently: true }); cx.drawImage(im, 0, 0, cw, ch);
      const d = cx.getImageData(0, 0, cw, ch).data, pts = []; for (let j = 0; j < ch; j++) for (let i = 0; i < cw; i++) { const k = (j * cw + i) * 4, r = d[k], gg = d[k + 1], b = d[k + 2]; if (d[k + 3] > 220 && r > 140 && r > gg * 1.22 && gg > b * 1.1) pts.push([i / cw, j / ch]); } SAMP[n] = pts; }
    const pts = SAMP[n]; if (!pts.length) return; const w = h * asp(n);
    for (let k = 0; k < count; k++) { const [u, v] = pts[(R() * pts.length) | 0], wy = y + (1 - v) * h; if (maxY !== undefined && wy - y > maxY) continue; perch[band].push([x + (flip ? -1 : 1) * (u - 0.5) * w, wy, z + R() * 0.04, flip ? -1 : 1]); }
  }
  // the clean bark giants (tc*): their monarchs are all instanced, at their true size, packed in drifts and shingled clusters on the trunk
  // (thickest high up and on the sunny right side, thinning toward the roots), so the ones that wake at sunrise leave the bark bare
  const BODY = {};
  function coat(band, n, x, y, h, flip, z, count, o = {}) {
    if (!BODY[n]) { const im = W.imgs[n], cw = 60, ch = Math.round(cw * im.height / im.width), c = document.createElement('canvas'); c.width = cw; c.height = ch; const cx = c.getContext('2d', { willReadFrequently: true }); cx.drawImage(im, 0, 0, cw, ch);
      const d = cx.getImageData(0, 0, cw, ch).data, rows = [];
      for (let j = 0; j < ch; j++) { let l = -1, r = -1; for (let i = 0; i < cw; i++) if (d[(j * cw + i) * 4 + 3] > 230) { if (l < 0) l = i; r = i; } rows.push(l < 0 ? null : [l / cw, (r + 1) / cw]); }
      const ws = rows.slice(0, Math.round(ch * 0.5)).filter(Boolean).map((q) => q[1] - q[0]).sort((a, b) => a - b), wm = ws[ws.length >> 1] || 0.3;
      BODY[n] = { rows, wm }; }
    const B = BODY[n], w = h * asp(n), lo = o.lo || 1.2, hi = o.hi || 12.5, sp = o.span || 0.22;
    const ok = (v) => { const r = B.rows[Math.min(B.rows.length - 1, Math.max(0, Math.round(v * B.rows.length)))]; return r && r[1] - r[0] < B.wm * 1.35 ? r : null; };
    const put = (u, v) => { const r = ok(v); if (!r) return false; const uu = r[0] + 0.06 * (r[1] - r[0]) + u * 0.88 * (r[1] - r[0]); perch[band].push([x + (flip ? -1 : 1) * (uu - 0.5) * w, y + (1 - v) * h, z + 0.02 + R() * 0.05, (uu - (r[0] + r[1]) / 2) * (flip ? -1 : 1) < 0 ? -1 : 1]); return true; };
    // drifts: a few elongated clusters, each a shingled heap; then a scatter of single ones between them
    const nc = o.clusters || 4 + ((R() * 3) | 0); let left = count;
    for (let c = 0; c < nc && left > 0; c++) {
      const hy = lerp(lo + 1.5, hi, Math.pow(R(), 0.6)), v0 = 1 - hy / h, cu = clamp(0.62 + (R() - 0.35) * 0.7, 0.1, 0.95), m = Math.round(count * 0.82 / nc * (0.6 + R() * 0.8));
      const sv = (0.6 + R() * 1.4) / h, su = 0.16 + R() * 0.14;
      for (let k = 0; k < m && left > 0; k++) { const g1 = (R() + R() + R() - 1.5) / 1.5, g2 = (R() + R() + R() - 1.5) / 1.5, v = v0 + g1 * sv * (g1 > 0 ? 1.6 : 1), u = clamp(cu + g2 * su, 0, 1);
        if ((1 - v) * h < lo || (1 - v) * h > hi) continue; if (put(u, v)) left--; } }
    for (let k = 0; k < left * 1.5 && left > 0; k++) { const hy = lerp(lo, hi, Math.pow(R(), 0.8)); if (put(Math.pow(R(), 0.7), 1 - hy / h)) left--; }
  }
  const FARX = W.layer(zF + 0.005, { fog: 0.3, cap: 60, page: 3 });
  { let x = -30, k = 0; while (x < LEN + 30) { const forest = x > 30 && x < 172, open = x > -2 && x < 13;
      if (!open) { if (forest && k % 3 !== 1) { const n = 'tc' + ((R() * 6) | 0), h = rnd(17, 21), y = fFT(x) - 0.2 - fSink(x), fl = R() < 0.5; placeTree(FAR, null, n, x, y, h, { flip: fl, sway: 0, ext: FARX, bright: 0.92 + R() * 0.12, root: 0.01, fog: fFog(x) }); coat('F', n, x, y, h, fl, zF, 120, { lo: 2, hi: 15 }); }
        else placeTree(FAR, 'F', 'ft' + ((R() * 5) | 0), x, fFT(x) - 0.25 - fSink(x), rnd(19, 26), { bright: 0.92 + R() * 0.12, root: 0.01, fog: fFog(x) }); }
      x += forest ? rnd(3.2, 6.5) : rnd(4, 9); k++; } }
  const SW = {};   // the swarms, one per depth band
  await W.breathe();
  // the butterflies' painted wings, and where each variant's painting lies in its cell
  const BT = await new Promise((res) => new THREE.TextureLoader().load(W.artBase + 'bfatlas.webp', res, undefined, () => res(null)));
  if (BT) { BT.premultiplyAlpha = true; BT.needsUpdate = true; BT.generateMipmaps = true; BT.minFilter = THREE.LinearMipmapLinearFilter; BT.magFilter = THREE.LinearFilter; BT.anisotropy = 4; W.keep(BT); }
  const CELLS = (() => { const im = W.imgs.bfatlas, out = []; const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const cx = c.getContext('2d', { willReadFrequently: true }); cx.drawImage(im, 0, 0); const d = cx.getImageData(0, 0, im.width, im.height).data, C = im.height / 2;
    for (let col = 0; col < 6; col++) { let x0 = C, x1 = 0, y0 = C, y1 = 0; for (let y = 0; y < C; y++) for (let x = 0; x < C; x++) { if (d[((y) * im.width + col * C + x) * 4 + 3] > 40) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); } }
      out.push(new THREE.Vector4((x1 - x0) / 2 / C, (y1 - y0) / 2 / C, (col * C + (x0 + x1) / 2) / C, (y0 + y1) / 2 / C)); } return out; })();
  // the wing geometry: two wings of three columns (so the tip can lag), shared by every swarm
  const BASE = (() => { const pos = [], side = [], idx = []; for (const s of [-1, 1]) { const b = pos.length / 3; for (const y of [-1, 1]) for (const x of [0, 0.45, 1]) { pos.push(x, y, 0); side.push(s); } for (let i = 0; i < 2; i++) { const a = b + i, c = b + 3 + i; idx.push(a, a + 1, c + 1, a, c + 1, c); } }
    return { pos: new THREE.BufferAttribute(new Float32Array(pos), 3), side: new THREE.BufferAttribute(new Float32Array(side), 1), idx: new THREE.BufferAttribute(new Uint16Array(idx), 1) }; })();
  const swarm = (k, cap, o) => (SW[k] = new Swarm(W, BASE, BT, CELLS, cap, o));
  swarm('F', 4200, { z0: zF + 0.1, z1: -16.5, fog: 0.42, fog0: 8, fog1: 26 });
  // far shafts of light between the trunks (they come up with the sun)
  const BEAMS = [];
  const beams = (z, x0, x1, gap, a, o = {}) => { const L = W.layer(z, { cap: 60, dynamic: true }); for (let x = x0; x < x1; x += rnd(gap[0], gap[1])) { const i = L.put('beam', x, g(x) + (o.y || 15) + R() * 3, (o.h || 24) + R() * 6, { w: (o.w || 2.4) + R() * 3.4, ay: 1, rot: (o.rot || -0.9) - R() * 0.08, mode: 4, alpha: 0, phase: R() * 20 }); BEAMS.push({ L, i, a: a * (0.55 + R() * 0.6), x, pre: o.pre || 0 }); } return L; };
  beams(-17, 30, LEN + 10, [5, 10], 0.34, { y: 17, h: 28 });
  await W.breathe();

  // ---------------- the middle wood: giant trunks, butterflies hanging off their boughs in heavy bunches
  const zM = -13, fM = (x) => g(x) * 0.95 - 0.25;
  fill(zM - 0.6, (x) => fM(x) - 0.15, '#3e5446', '#22302a', 0.16, -30, LEN + 30);
  const MXS = [];
  const MID = W.layer(zM, { fog: 0.1, cap: 120, page: 2 }), MIDX = W.layer(zM + 0.005, { fog: 0.16, cap: 60, page: 3 }), MB = W.layer(zM + 0.04, { fog: 0.16, cap: 160 }), MBG = W.layer(zM + 0.03, { fog: 0.16, cap: 60, page: 3 });
  { let x = -24, k = 0; while (x < LEN + 24) { const forest = x > 32 && x < 170;
      if (forest) { const big = k % 2 === 0, n = 'tc' + ((R() * 6) | 0), h = big ? rnd(18, 20) : rnd(16, 18), y = fM(x) - 0.45, fl = R() < 0.5;
        MXS.push(x); placeTree(MID, null, n, x, y, h, { flip: fl, sway: 0, ext: MIDX, root: 0.01 }); coat('M', n, x, y, h, fl, zM, big ? 380 : 260, { lo: 1.6, hi: 13.5 });
        // bunches hung off the lower boughs, a bough or two with them
        if (R() < 0.75) { const bx = x + (R() < 0.5 ? -1 : 1) * rnd(0.6, 1.4), by = y + rnd(6.5, 11); MB.put('cl' + [0, 1, 2, 4, 5, 7][(R() * 6) | 0], bx, by, rnd(1.0, 1.6), { ay: 1, sway: -0.01, root: 0, bright: 0.9 }); for (let j = 0; j < 16; j++) perch.M.push([bx + (R() - 0.5) * 0.5, by - R() * 1.2, zM + 0.06 + R() * 0.03, R() < 0.5 ? 1 : -1]); }
        if (R() < 0.45) { const fl = R() < 0.5, bx = x + (fl ? -1 : 1) * rnd(2.2, 3.2); MBG.put('bg' + [0, 1, 2, 3][(R() * 4) | 0], bx, y + rnd(8, 12), rnd(3.2, 4.4), { ay: 0.85, flip: fl, sway: -0.015, root: 0 }); }
        x += rnd(4.5, 8.5);
      } else { if (x < -3 || x > 14) placeTree(MID, null, 'ft' + ((R() * 5) | 0), x, fM(x) - 0.3, rnd(13, 18), { root: 0.01 }); x += rnd(5, 11); }
      k++; } }
  banks(W, 'vg1', zM + 0.3, (x) => fM(x) + 0.05, 0.14, 1.6, { page: 3, sink: 0.6, range: [-30, LEN + 30] });
  // (owner playtest) the giants' roots go into the ground: a mound of mossy roots and duff behind each trunk's foot, filling the gaps between the root flares
  const mound = (xs, w, hgt) => (x) => { let m = 0; for (const t of xs) { const d = (x - t) / w; if (abs(d) < 3) m = Math.max(m, Math.exp(-d * d)); } return m * hgt; };
  // (a sprite at this depth that reached below its own ground line would be drawn over the nearer floor: each piece's foot stays at most `low` under the ground)
  const rootBed = (z, xs, base, w, hgt, low, fog) => { const mf = mound(xs, w, hgt), L = W.layer(z, { fog, cap: 200, page: 3 }); for (const t of xs) for (let x = t - w * 1.4; x < t + w * 1.4; x += w * 0.42) { const top = base(x) + mf(x) + 0.5 + R() * 0.15, bot = base(x) + 0.45 - low, hh = top - bot; if (hh < 0.35) continue; L.put('vg1', x, bot, hh, { w: w * 1.1, flip: R() < 0.5, root: 0, bright: 0.82 + R() * 0.1 }); } return L; };
  rootBed(zM - 0.05, MXS, (x) => fM(x) - 0.45, 2.6, 1.4, 0.6, 0.1);
  // a mule deer doe and her yearling browsing between the giants (they lift their heads when Moss goes by, and step on)
  const DEER = W.layer(zM + 1.6, { fog: 0.1, cap: 12, dynamic: true, page: 4 });
  swarm('M', 9000, { z0: zM + 0.1, z1: -8.6, fog: 0.22, fog0: 6, fog1: 14 });
  // (owner v3 1:12) no mist sheet in front of the middle wood: at z -9.5 it lay across the giants' feet as a pale band, the trunks
  // dissolving before they reached the ground. The deer keep their draw order after the middle swarm
  DEER.s.mesh.renderOrder = SW.M.mesh.renderOrder + 0.5;
  beams(-9, 36, LEN, [7, 13], 0.3, { y: 13, h: 19, w: 1.8 });
  await W.breathe();

  // ---------------- the floor we walk on: needles and moss, a worn trail up the middle
  const zG = -6.5;
  W.groundRidge({ z: zG, fn: g, step: 0.25, top: v3('#5a6a50'), bot: v3('#262e26'), gradH: 3.2, gtex: W.tex.ground, ptex: W.tex.trail, gtexS: 0.3, gdark: 0.45, grain: 0.05, ns: 0.1, path: 0.3, dapple: 0.25, crestAO: 0.35, dapC: v3('#ffe0a0'), slopeK: 0, floorX: 1 });
  banks(W, 'vg0', zG + 0.1, g, 0, 1.3, { page: 3, sink: 0.62, root: 0.22, range: [-30, LEN + 30] });
  await W.breathe();
  // ---------------- the near giants: trunks rising out of the frame, carpeted with butterflies
  const zN = -5.2, NEAR = W.layer(zN, { cap: 60, page: 2 }), NEARX = W.layer(zN + 0.005, { cap: 30, page: 3 }), NCL = W.layer(zN + 0.04, { cap: 120 }), NBG = W.layer(zN + 0.03, { cap: 40, page: 3 });
  const NX = [35.5, 44.8, 52, 61.5, 68.5, 84, 92.5, 99.5, 117, 124, 131.5, 137.2, 145.6, 163.2, 168.5];
  for (const x of NX) { const n = 'tc' + ((R() * 6) | 0), h = rnd(17, 20), y = g(x) - 0.45, fl = R() < 0.5;
    placeTree(NEAR, null, n, x, y, h, { flip: fl, sway: 0, ext: NEARX }); coat('N', n, x, y, h, fl, zN, 420 + ((R() * 160) | 0), { lo: 1.3, hi: 12.5 });
    if (R() < 0.8) { const fl = R() < 0.5, bx = x + (fl ? -1 : 1) * rnd(2.0, 2.8), by = y + rnd(7.2, 10.5); NBG.put('bg' + ((R() * 7) | 0), bx, by, rnd(2.8, 3.8), { ay: 0.85, flip: fl, sway: -0.015, root: 0 }); }
    for (let j = 0; j < 2; j++) if (R() < 0.6) { const bx = x + (R() < 0.5 ? -1 : 1) * rnd(0.5, 1.8), by = y + rnd(6.2, 10); NCL.put('cl' + [0, 1, 2, 4, 5, 7][(R() * 6) | 0], bx, by, rnd(0.9, 1.4), { ay: 1, sway: -0.012, root: 0 }); for (let q = 0; q < 12; q++) perch.N.push([bx + (R() - 0.5) * 0.45, by - R() * 1.1, zN + 0.07, R() < 0.5 ? 1 : -1]); } }
  rootBed(zN - 0.05, NX, (x) => g(x) - 0.45, 2.3, 1.25, 0.22, 0);
  // the young firs and the open slope at the start and at the end
  { const L = W.layer(zN + 0.2, { cap: 30, page: 2 }); for (const [x, h] of [[-3.5, 10], [22, 11], [29.5, 8], [176, 8], [186.5, 10], [197, 7.5], [205, 9]]) L.put('ft' + ((R() * 5) | 0), x, g(x) - 0.3, h, { flip: R() < 0.5, root: 0.04, sway: 0.006 }); }
  const OWL = { L: W.layer(zN + 0.06, { cap: 3, dynamic: true }), x: 61.5 + 1.05, y: g(61.5) + 4.6, st: 0, t: 0 };
  OWL.a = OWL.L.put('owl0', OWL.x, OWL.y, 0.85, { ax: 0.3, ay: 0.08, root: 0 }); OWL.b = OWL.L.put('owl1', OWL.x, OWL.y, 0.85, { ax: 0.3, ay: 0.08, root: 0, alpha: 0 }); OWL.f = OWL.L.put('owf', OWL.x, -99, 0.75, { ax: 0.5, ay: 0.5, alpha: 0 });
  swarm('N', 8000, { z0: zN + 0.1, z1: -2.65, fog: 0.08, fog0: 3, fog1: 6 });
  await W.breathe();

  // ---------------- things that stand back in the verge: ferns, rocks, logs, stumps, flowers; the rope line of the sanctuary
  const SD = 0.12;
  const tuck = (z, items, o = {}) => { const Rt = PT.rng(((o.seed || 7) * 131 + Math.round(-z * 100)) | 0), L = W.layer(z + 0.05, { cap: items.length * 16 + 8 });
    for (const [x, y, w] of items) { const n = Math.max(2, Math.round(w / (o.step || 0.26))); for (let i = 0; i < n; i++) { const h = (o.h || 0.3) * (0.8 + Rt() * 0.5); L.put(['un10', 'un0', 'un10', 'un1'][(Rt() * 4) | 0], x + ((i + 0.5) / n - 0.5) * w + (Rt() - 0.5) * 0.08, y - h * 0.5, h, { flip: Rt() < 0.5, root: 0.38, sway: 0.03, bright: 0.94 }); } } };
  { const L = W.layer(-4.55, { cap: 220, page: 3 }); for (let x = -18; x < LEN + 18; x += rnd(1.1, 1.6)) { const n = x < 34 || x > 168 ? 'vg2' : (R() < 0.6 ? 'vg0' : 'vg2'), hh = rnd(0.55, 0.75); L.put(n, x, g(x) - 0.2, hh, { w: hh * 3.4, flip: R() < 0.5, root: 0.1, sway: 0.01, bright: 0.86 + R() * 0.1 }); } }
  const SOLIDS = [];
  { const L = W.layer(-4.2, { cap: 280 }); let x = -16;
    while (x < LEN + 14) { const open = x < 34 || x > 168, pick = open ? ['un8', 'un10', 'un9', 'un12', 'un8', 'pd5', 'pd4', 'un2'] : ['un0', 'un1', 'un10', 'un11', 'un3', 'un6', 'un0', 'un7', 'un4', 'un5'], n = pick[(R() * pick.length) | 0];
      const h = { un2: rnd(0.9, 1.3), un3: rnd(0.5, 0.7), un4: rnd(0.6, 0.8), un5: rnd(0.7, 0.9), un6: rnd(0.8, 1.1), un7: rnd(1.2, 1.7), pd5: rnd(0.9, 1.3), pd4: rnd(0.8, 1.1), un11: rnd(0.26, 0.4) }[n] || rnd(0.6, 1.0);
      const solid = ['un2', 'un3', 'un4', 'un5', 'un6'].includes(n); L.put(n, x, g(x) - SD - (solid ? 0.06 : 0.04), h, { flip: R() < 0.5, root: solid ? 0.08 : 0.25, sway: solid ? 0 : 0.03, contact: solid ? 1 : 0, gy: g(x) - SD + 0.04 }); if (solid) SOLIDS.push([x, g(x) - SD + 0.02, h * asp(n) * 0.85]);
      x += rnd(0.7, 1.6); } }
  // (owner playtest) the logs, stumps and rocks back in the verge sit IN the moss: a low tuft of grass along each one's foot
  tuck(-4.2, SOLIDS, { seed: 11, h: 0.34, step: 0.2 });
  // ================================================================ (owner playtest) the roost: one fir at the clearing so thick with sleeping monarchs that the
  // tree's whole shape is made of butterflies. The walker stops below it, the sun comes down it from the top, the wings open and shiver, and they all lift off
  // together, top first, in a wave that fills the screen.
  // the roost: a group of three firs (the middle one tallest) between the giants and the walk line, so thick with monarchs that their shape is made of wings
  const RTL = W.layer(-4.0, { cap: 6, page: 2 }), RTREES = [[RTX - 2.2, 6.9, 'ft0', true], [RTX + 2.4, 6.3, 'ft3', false], [RTX, 8.6, 'ft4', false]].map(([x, h, n, fl]) => ({ x, h, n, fl, y: g(x) - 0.1 }));
  for (const T0 of RTREES) T0.i = RTL.put(T0.n, T0.x, T0.y, T0.h, { root: 0.04, bright: 0.8, flip: T0.fl });
  const RTH = 8.6, RTY = g(RTX) - 0.1;
  swarm('T', 2600, { z0: -3.95, z1: 1.5, fog: 0.04, fog0: 2, fog1: 6, glowK: 0.22 });
  const ROOST = { hold: false, t: -1, ag: [], top: RTY + RTH, started: false, start(S) { this.t = 0; this.hold = true; this.started = true; } };

  // ---------------- the horses on the trail at the start, their trough; the old horseman
  const PL = W.layer(-2.6, { cap: 60, dynamic: true, page: 4 });
  { const L = W.layer(-2.75, { cap: 6 }); L.put('trough', HORSEX + 2.6, g(HORSEX + 2.6) - 0.1, 0.62, { contact: 1.0, gy: g(HORSEX + 2.6) + 0.02 }); tuck(-2.75, [[HORSEX + 2.6, g(HORSEX + 2.6) - 0.06, 1.1]], { seed: 3, h: 0.24 }); }
  const figs = [];
  const fig = (poses, x, o = {}, L = PL, dy = 0) => { const f = new Fig(W, L, poses, x, g(x) - 0.03 - dy, o); figs.push(f); return f; };
  // the horses: rigged (bl_monarch_horse.py). States: 0 head up, 1 grazing, 2 head up with a toss (Moss going by)
  const HSPEC = [{ via: 'up', loop: 'idle' }, { via: 'up', rev: true, loop: 'graze' }, { via: 'up', once: 'toss', loop: 'idle' }], HDUR = { idle: 4.2, graze: 3.4, up: 1.25, toss: 1.5 };
  const RHC = W.layer(-2.62, { cap: 6, dynamic: true, page: 5 }), RHG = W.layer(-2.61, { cap: 9, dynamic: true, page: 6 });
  const HC = new Rig(W, RHC, 'rhc', 5, HSPEC, HDUR, HORSEX, g(HORSEX) - 0.03, { start: 1, shw: 2.1 }), HG = new Rig(W, RHG, 'rhg', 6, HSPEC, HDUR, HORSEX + 5.4, g(HORSEX + 5.4) - 0.03, { flip: true, start: 1, shw: 2.1 });
  const HM = fig(['hm0', 'hm1'], HORSEX + 8.6, { flip: true, xf: 0.22 });
  // ---------------- the people on the trail, the guide at the edge of the sanctuary, the girl drawing by the log
  const PB = W.layer(-1.6, { cap: 60, dynamic: true, page: 4 });
  // a soft dark hush behind Moss's head while one lands on his nose, so the orange butterfly reads against it
  const MBLOB = PB.put('shadow', 0, -99, 1.0, { w: 1.7, ay: 0.5, mode: 3, alpha: 0 });
  // the guide: rigged (bl_monarch_guide.py). States: 0 writing, 1 counting up in the trees, 2 drops her pencil, 3 takes it back, 4 hush, 5 points
  // up into the trees, 6 bends to pick it up, 7 waves, 8 laughs. Her notebook and pencil are the painted props, held in her rendered hands
  const GSPEC = [{ loop: 'write' }, { loop: 'look' }, { once: 'drop', hold: true }, { once: 'take', loop: 'idle' }, { once: 'hush', loop: 'idle' }, { once: 'point', loop: 'look' },
    { once: 'bend', loop: 'idle' }, { once: 'wave', loop: 'write' }, { once: 'laugh', loop: 'idle' }];
  const GD = new Rig(W, W.layer(-1.5, { cap: 6, dynamic: true, page: 7 }), 'rgd', 7, GSPEC, { idle: 4, write: 2.6, look: 4.5, drop: 0.7, bend: 1.9, take: 1.1, laugh: 1.9, hush: 1.6, point: 2.8, wave: 1.8 }, GUIDEX, g(GUIDEX) - 0.03, { shw: 0.75, snap: 0.2 });
  const GDP = W.layer(-1.46, { cap: 4, dynamic: true }), gNb = GDP.put('nb', 0, -99, 0.17, { ax: 0.5, ay: 0.5 }), gPc = GDP.put('pc', 0, -99, 0.15, { ax: 0.5, ay: 0.5 });
  const OM = fig(['om0', 'om1'], 27.5, { flip: false, xf: 0.22 }, PB), MW = fig(['mw0', 'mw1'], 66.5, { flip: true, xf: 0.22 }, PB), OW = fig(['ow0', 'ow1'], 134.2, { flip: false, xf: 0.22 }, PB);
  const MW2 = fig(['mw0', 'mw1'], 165.6, { flip: true, xf: 0.22 }, PB), BY = fig(['by0', 'by1'], 181.2, { flip: true, xf: 0.22 }, PB), OM2 = fig(['om1', 'om0'], 185.5, { flip: true, xf: 0.22 }, PB);
  const HG2 = new Rig(W, W.layer(-2.6, { cap: 4, dynamic: true, page: 6 }), 'rhg', 6, HSPEC, HDUR, BYEX + 2.6, g(BYEX + 2.6) - 0.03, { flip: true, start: 1, shw: 2.1, walk: 0.8 }), HM2 = fig(['hm0', 'hm1'], BYEX, { flip: true, xf: 0.22 }, PB);
  // a photographer at the clearing's edge, and quiet visitors along the rope with red-filtered headlamps (they wait for the sun too)
  const PHO = fig(['vph', 'vpp'], CLRX + 6.4, { flip: true, xf: 0.25 }), RV = [fig(['vs1'], 52.5, { flip: false }), fig(['vs2'], 90.5, { flip: false }), fig(['vs3'], 127.5, { flip: true })];
  // the photographer is whole in the frame or softly out of it, never a sliver at the right edge as the camera pulls in
  W.ticks.push((S) => { if (abs(S.px - PHO.x) > 16) return; const xa = W.gfx.project(PHO.pt(0, 0.5)[0], PHO.y + 0.8, -2.6)[0], xb = W.gfx.project(PHO.pt(1, 0.5)[0], PHO.y + 0.8, -2.6)[0], edge = Math.max(xa, xb);
    const a = 1 - sstep(0.96, 1.04, edge); if (abs(a - (PHO.o.alpha === undefined ? 1 : PHO.o.alpha)) > 0.01) { PHO.o.alpha = a; PHO.apply(); if (PHO.sh) for (const id of PHO.sh) PHO.L.s.look(id, a * 0.42); } });
  W.def('reddot', 32, 32, (c, w, h) => PT.softDot(c, w, h, '#ff4a32', 1));
  const RL = W.layer(-2.55, { cap: 4, dynamic: true }), RLI = RV.map((f) => RL.put('reddot', 0, -99, 0.3, { ax: 0.5, ay: 0.5, mode: 1, alpha: 0 }));
  // the horseman's camp coffee on its little stove, steaming
  // the horseman's morning camp by the horses at the start: the same pot, steaming in the cold
  { const L = W.layer(-2.56, { cap: 3 }); L.put('pot', HORSEX + 7.3, g(HORSEX + 7.3) - 0.03, 0.42, { contact: 0.9, gy: g(HORSEX + 7.3) + 0.01, bright: 0.8 }); }
  // the horseman's night camp beside the trail: a small tent lit from inside, a ring of stones with the fire down to embers
  { const L = W.layer(-3.4, { cap: 3 }); L.s.mesh.renderOrder = PL.s.mesh.renderOrder - 0.5; L.put('tnt', HORSEX + 13.2, g(HORSEX + 13.2) - 0.06, 1.25, { contact: 0.9, gy: g(HORSEX + 13.2) - 0.02, bright: 0.85 });
    const F2 = W.layer(-2.9, { cap: 4, dynamic: true }); F2.s.mesh.renderOrder = PL.s.mesh.renderOrder - 0.4; F2.put('fpt', HORSEX + 12.0, g(HORSEX + 12.0) - 0.04, 0.36, { contact: 0.9, gy: g(HORSEX + 12.0) - 0.01, bright: 0.8 });
    const gl = F2.put('glowA', HORSEX + 12.0, g(HORSEX + 12.0) + 0.12, 0.9, { ax: 0.5, ay: 0.5, mode: 1, alpha: 0.5 });
    W.ticks.push((S, dt, t) => { if (abs(S.px - HORSEX - 12) > 18) return; F2.s.look(gl, 0.7 + 0.15 * sin(t * 7.3) + 0.1 * sin(t * 13.1)); if (R() < dt * 3) W.puff(HORSEX + 12.0, g(HORSEX + 12.0) + 0.1, { name: 'mote', n: 1, size: 0.025, grow: 0.2, up: 0.5, grav: 0, vx: 0.05, life: 1.6, alpha: 0.8, z: -2.85, spread: 0.2 }); }); }
  { const L = W.layer(-1.55, { cap: 3 }); L.put('pot', BYEX - 1.15, g(BYEX - 1.15) - 0.03, 0.44, { contact: 0.9, gy: g(BYEX - 1.15) + 0.01, bright: 0.82 }); }
  // the trail marker where the forest begins, the carved post at the clearing, the bench
  { const L = W.layer(-1.7, { cap: 10 }); L.put('mk', POSTX, g(POSTX) - 0.12, 1.45, { contact: 0.7, gy: g(POSTX) + 0.02 }); L.put('bp', CLR0 - 1.2, g(CLR0 - 1.2) - 0.1, 0.9, { contact: 0.9, gy: g(CLR0 - 1.2) + 0.02 });
    L.put('bench', CLRX + 9.5, g(CLRX + 9.5) - 0.1, 0.62, { contact: 1.0, gy: g(CLRX + 9.5) + 0.02 }); tuck(-1.7, [[POSTX, g(POSTX) - 0.06, 0.4], [CLR0 - 1.2, g(CLR0 - 1.2) - 0.06, 0.5]], { seed: 5, h: 0.22 }); }
  // a couple who came up early, sitting on the bench in one blanket with a thermos (they stand and point when the sun comes)
  const CPL = fig(['vcs', 'vcp'], CLRX + 9.5, { flip: true, xf: 0.25 }, W.layer(-1.68, { cap: 6, dynamic: true, page: 4 }));
  // (owner playtest) every figure standing back in the verge stands IN the grass at its own depth: a low turf just in front of the feet
  const turf = (z, items) => { const L = W.layer(z, { cap: items.length * 6 + 4, page: 3 }); turf.last = L; for (const [x, w] of items) { const n = Math.max(1, Math.round(w / 0.9)); for (let k = 0; k < n; k++) { const xx = x - w / 2 + (k + 0.5) * (w / n) + (R() - 0.5) * 0.15, hh = rnd(0.26, 0.34); L.put('vg2', xx, g(xx) - 0.03 - hh * 0.62, hh, { w: rnd(0.95, 1.15), flip: R() < 0.5, root: 0, bright: 0.9 }); } } };
  turf(-2.55, [[HORSEX, 3.2], [HORSEX + 5.4, 3.2], [HORSEX + 8.6, 1.2], [52.5, 1.1], [90.5, 1.3], [127.5, 1.1], [CLRX + 6.4, 1.6], [BYEX + 3.8, 8.6]]);
  turf(-3.35, [[HORSEX + 13.2, 2.4]]);
  turf(-1.45, [[GUIDEX, 1.4]]);
  turf(-1.55, [[BYEX, 1.2]]);
  // the rope line along the sanctuary's edge (behind the walking line), a section at a time
  // the rope line: side-on posts standing on the verge, a sagging rope from knot to knot (spans first, so each knot covers the cut rope ends);
  // drawn after the people behind it and before the people in front of it
  { const L = W.layer(-1.95, { cap: 120 }); L.s.mesh.renderOrder = PB.s.mesh.renderOrder - 0.5; const PH = 0.56, KN = PH * 0.75, posts = [];
    for (const [a, b] of [[37, 41.4], [43.9, 58], [86, 100], [124, 139]]) { const n = Math.max(1, Math.round((b - a) / 1.6)), sp = (b - a) / n; for (let i = 0; i <= n; i++) posts.push([a + i * sp, i < n ? sp : 0]); }
    for (const [x, sp] of posts) if (sp) { const x1 = x + sp, y0 = g(x) - 0.06 + KN, y1 = g(x1) - 0.06 + KN; L.put('rspan', (x + x1) / 2, (y0 + y1) / 2 + 0.02, 0.26, { w: sp - 0.04, ay: 0.92, rot: Math.atan2(y1 - y0, sp), root: 0 }); }
    for (const [x] of posts) L.put('rpost', x, g(x) - 0.06, PH, { root: 0.04, contact: 0.8, gy: g(x) - 0.03 }); }
  // the girl's log and her crayon tin
  { const L = W.layer(-1.4, { cap: 6 }); L.put('un5', GIRLX + 1.35, g(GIRLX + 1.35) - 0.2, 0.75, { contact: 0.9, gy: g(GIRLX + 1.35) + 0.02, rot: -0.09 }); L.put('cray', GIRLX - 0.62, g(GIRLX - 0.62) - 0.02, 0.17, { contact: 0.8, gy: g(GIRLX - 0.62) + 0.01 }); }
  const GL = fig(['gl0', 'gl1', 'gl3', 'gl6', 'gl4', 'gl5', 'gl7'], GIRLX, { flip: true, xf: 0.22 }, W.layer(-1.3, { cap: 20, dynamic: true, page: 4 })); GL.xf = 0;
  // the trunk by the path the sleepy butterfly fell from
  { const L = W.layer(-2.1, { cap: 4, page: 2 }), LX = W.layer(-2.095, { cap: 2, page: 3 }); L.put('tc4', BARKX, g(BARKX) - 0.4, 16, { root: 0.03, flip: true }); LX.put('tx4', BARKX, g(BARKX) - 0.4 + 16 * 0.86, 16 * 0.7, { root: 0, flip: true }); coat('A', 'tc4', BARKX, g(BARKX) - 0.4, 16, true, -2.1, 260, { lo: 2.4, hi: 9 }); tuck(-2.1, [[BARKX - 0.5, g(BARKX) - 0.05, 0.9], [BARKX + 0.6, g(BARKX) - 0.05, 0.8]], { seed: 9, h: 0.3 }); }
  // the muddy puddle at the top, where butterflies drink in the sun
  { W.def('sheen', 128, 40, (c, w, h) => PT.softDot(c, w, h, '#dfe9f2', 1)); const L = W.layer(-0.95, { cap: 6 }); L.put('pd1', PUDX + 0.1, g(PUDX) - 0.05, 0.3, { w: 2.2, root: 0, bright: 0.55 });
    // (the painted puddle's rim read as embers in the sunrise: a dark wet patch with the pale sky lying on it instead)
    L.put('sheen', PUDX - 0.05, g(PUDX) - 0.01, 0.075, { w: 1.3, ay: 0.5, alpha: 0.32, bright: 0.95 }); L.put('sheen', PUDX + 0.3, g(PUDX) - 0.015, 0.035, { w: 0.55, ay: 0.5, alpha: 0.45, bright: 1.05 }); }
  await W.breathe();
  // ---------------- near beams falling onto the path
  beams(-2.45, 36, LEN, [6, 11], 0.26, { y: 9.5, h: 12, w: 1.6 });
  swarm('A', 1100, { z0: -2.3, z1: -0.25, fog: 0, occ: false });

  // ================================================================ the camper and Moss
  W.actors();
  W.puffs(['xleaf0', 'xleaf1'], 40);
  swarm('H', 12, { z0: 0, z1: 0.6, glowK: 0.3 });
  swarm('B', 900, { z0: 0.6, z1: 3.2, fog: 0, occ: 1.45, glowK: 0.5 });
  // things in hand: the pencil, the drawing
  const HAND = W.layer(0.2, { cap: 6, dynamic: true, page: 1 });
  const pencil = HAND.put('pc', 0, -99, 0.15, { ax: 0.5, ay: 0.5, alpha: 0 }), paper = HAND.put('dr1', 0, -99, 0.46, { ax: 0.5, ay: 0.5, alpha: 0 });

  // ---------------- the path's near lip, dressed: fallen twigs, cone heaps, mushrooms at the roots
  { const L = W.layer(1.7, { cap: 70 }); let x = 30;
    while (x < 140) { const n = ['twg', 'tw2', 'cns', 'msh', 'twg'][(R() * 5) | 0], h = { twg: rnd(0.15, 0.2), tw2: rnd(0.15, 0.2), cns: rnd(0.2, 0.26), msh: rnd(0.24, 0.32) }[n];
      L.put(n, x, g(x) - 0.16, h * 1.25, { flip: R() < 0.5, root: 0.1, contact: 0.8, gy: g(x) - 0.14, bright: 0.9 }); x += rnd(2.5, 5.5); }
    // past the drawing girl: a mossy fallen log and an old stump with its pale mushrooms on the lip
    for (const [n, x, h, fl] of [['un5', 119.2, 0.85, false], ['un6', 127.4, 1.0, true]]) L.put(n, x, g(x) - 0.22, h, { flip: fl, root: 0.12, contact: 0.85, gy: g(x) - 0.16, bright: 0.95 }); }
  // ---------------- near the lens: grass and ferns along the near edge, soft dark plants, firs hanging in from above
  { const L = W.layer(3.8, { cap: 160 }); for (let x = -16; x < LEN + 10; x += rnd(1.4, 3)) { const n = (x < 34 || x > 168 ? ['un8', 'un10', 'un9', 'un10'] : ['un10', 'un0', 'un1', 'un10'])[(R() * 4) | 0]; L.put(n, x, g(x) - 0.12, rnd(0.4, 0.62), { flip: R() < 0.5, root: 0.2, sway: 0.03 }); } }
  W.groundRidge({ z: 4.2, fn: (x) => g(x) - 0.02, step: 0.25, top: v3('#4a5a40'), bot: v3('#242c20'), gradH: 0.01, gtex: W.tex.ground, gtexS: 0.32, gdark: 0.55, grain: 0.05, ns: 0.1, path: 0, crestAO: 0, edge: 0.05, slopeK: 0, floorX: 1 });
  { const gB = (x) => g(x) - 0.05, R0 = W.R; banks(W, 'vg2', 6.0, gB, 0, 1.6, { page: 3, bright: 0.5, sink: 0.6, root: 0.2, range: [-16, LEN + 16] }); W.R = PT.rng(7713); banks(W, 'vg0', 6.1, (x) => gB(x) - 1.3, 0, 2.6, { page: 3, bright: 0.4, sink: 0.6, root: 0.3, range: [-16, LEN + 16] }); W.R = R0; }
  { const FG = W.layer(9, { cap: 80, bright: 0.42 }); let x = -6; while (x < LEN + 6) { const n = ['fg3f', 'fg4f', 'fg3f'][(R() * 3) | 0], h = rnd(1.5, 2.4); FG.put(n, x, g(x) - 1.15, h, { flip: R() < 0.5, sway: 0.04, root: 0.1 }); x += rnd(6, 12); } }
  // fir boughs hung in from above the frame (kept each frame just over its top edge, so a tall phone frame never shows where they end)
  const HB = { L: W.layer(7.5, { cap: 20, dynamic: true, bright: 0.5 }), items: [] };
  for (let x = 38; x < 168; x += rnd(9, 16)) { const n = ['fg0f', 'fg1f', 'fg2f', 'fg0f'][(R() * 4) | 0], h = rnd(2.6, 3.4); HB.items.push({ x, n, h, i: HB.L.put(n, x, -99, h, { ay: 1, sway: -0.03, flip: R() < 0.5 }) }); }
  swarm('L', 170, { z0: 5.5, z1: 10.5, bias: 2.2, fog: 0, glowK: 0.45 });
  // ---------------- air: motes in the light, needles drifting, far birds, soft discs at the lens
  W.particles({ n: 160, kind: 0, box: [44, 10, 14], y0: 0.3, z0: -8, vel: [0.06, 0.02], wob: [0.5, 0.35, 0.5], size: [0.03, 0.09], col: [1, 0.94, 0.8], alpha: 0.45, tw: 2, twAmt: 0.7 });
  W.particles({ n: 6, kind: 8, bits: ['xspU', 'xspD'], box: [130, 9, 30], y0: 15, z0: -110, vel: [1.4, 0], wob: [1.5, 0.9, 0.4], size: [0.9, 1.4], alpha: 0.7, col: [0.3, 0.32, 0.36], lit: 0.4 });
  bokeh(W, [1, 0.9, 0.7], 16, 0.07);
  flock(W, -2.2, 8.5, g(8.5) + 0.12, 7, { spread: 3, bark: true });
  await W.breathe();

  // ================================================================ the butterflies themselves
  let S0 = null, T = 0;
  W.ticks.push((S, dt, t) => { S0 = S; T = t; });
  const VAR = () => (R() * 6) | 0;
  const AG = [];   // every butterfly
  const mkAgent = (k, x, y, z, o = {}) => {
    const a = { st: o.st || 0, x, y, z, vx: 0, vy: 0, vz: 0, px: x, py: y, pz: z, fx: 0, fy: 1, fz: 0, ux: 0, uy: 0, uz: 1, roll: 0, a0: 1.45, amp: 0.03, fq: 0.25 + R() * 0.2, ph: R(),
      span: (o.span || 0.21) * (0.86 + R() * 0.28), v: VAR(), al: o.al !== undefined ? o.al : 1, br: 0.92 + R() * 0.16, r: 0, sp: 0, wph: R() * 50, mode: 'cloud', t: 0, wake: 1e9, k, out: o.out || 1, glide: 0, gl: 0, bob: 0 };
    // resting: some hang with their backs turned sideways (the closed wings show their tawny undersides), some face out with their backs to us
    // (wings folded, a thin edge, until the sun opens them: then the orange upper sides spread toward us)
    a.face = o.face !== undefined ? o.face : R() < 0.55 ? 'side' : 'out';
    if (a.face === 'side') { const dn = R() < 0.4; a.fx = (R() - 0.5) * 0.3; a.fy = dn ? -1 : 1; a.fz = 0; a.ux = a.out * (R() < 0.5 ? 1 : -1); a.uy = 0; a.uz = 0.25 * (R() - 0.5); }
    else { a.fx = (R() - 0.5) * 0.5; a.fy = 1; a.fz = 0; a.ux = 0; a.uy = 0; a.uz = 1; }
    const nf = Math.hypot(a.fx, a.fy, a.fz); a.fx /= nf; a.fy /= nf; a.fz /= nf;
    a.rx = a.fx; a.ry = a.fy; a.rz = a.fz; a.rux = a.ux; a.ruy = a.uy; a.ruz = a.uz;
    // cold before dawn: folded tight, a faint tremble; a few half open, slowly
    if (a.face === 'side' || R() < 0.7) { a.a0 = 1.42 + R() * 0.08; a.amp = 0.03 + R() * 0.03; a.fq = 0.3 + R() * 0.3; } else { a.a0 = 1.15; a.amp = 0.25; a.fq = 0.04 + R() * 0.05; }
    if (a.st === 2) a.al = 0;
    if (!SW[k].add(a)) return a; AG.push(a); return a;
  };
  // resting on the painted trunks, on the bunches, on the boughs at the lens
  const spanOf = { F: 0.32, M: 0.3, N: 0.24, A: 0.2, L: 0.2 };
  for (const k of ['F', 'M', 'N', 'A']) for (const [x, y, z, o] of perch[k]) mkAgent(k, x, y, z, { span: spanOf[k], out: o, face: R() < 0.74 ? 'side' : 'out' });
  // fliers that only come in with the sunrise: behind the pair, in front of them, at the lens
  for (let i = 0; i < 620; i++) mkAgent('A', CLRX, -99, -1.2, { st: 2 });
  for (let i = 0; i < 470; i++) mkAgent('B', CLRX, -99, 1.8, { st: 2, span: 0.23 });
  for (let i = 0; i < 80; i++) mkAgent('L', CLRX, -99, 7.5, { st: 2, span: 0.21 });
  // a few awake already in the blue hour, flying slowly near the path
  const EARLY = []; for (let i = 0; i < 26; i++) { const k = ['A', 'B', 'N'][i % 3], a = mkAgent(k, 40 + i * 3.6, 0, k === 'A' ? -1.2 : k === 'B' ? 1.6 : -4, { st: 2 }); a.early = true; EARLY.push(a); }
  // the hero butterflies: the sleepy one, the one for Moss's nose; and the sleepy one's second self on the bark (drawn behind the pair)
  const HSLEEP = mkAgent('H', BARKX - 0.3, -99, 0.35, { st: 3, face: 'side', span: 0.2 }), HBARK = mkAgent('A', BARKX - 0.3, -99, -2.0, { st: 3, face: 'out', span: 0.2 }), HNOSE = mkAgent('H', CLRX, -99, 0.3, { st: 3, span: 0.2 });
  // the heroes of the moments are drawn a little larger and brighter than the crowd, so they read beside the pair (as in the painting)
  for (const a of [HSLEEP, HBARK, HNOSE]) { a.al = 0; a.span = a === HNOSE ? 0.28 : a === HBARK ? 0.4 : 0.29; a.br = a === HNOSE ? 1.0 : 1.55; a.m.write(a); }
  // the roost's sleepers (made here, once the agents exist)
  { const SP = {}, pick = () => { const r = R() * 8.6; return r < 2.6 ? RTREES[0] : r < 4.6 ? RTREES[1] : RTREES[2]; };
    for (const T0 of RTREES) { if (SP[T0.n]) continue; const im = W.imgs[T0.n], cw = 120, ch = Math.round(cw * im.height / im.width), c = document.createElement('canvas'); c.width = cw; c.height = ch; const cx = c.getContext('2d', { willReadFrequently: true }); cx.drawImage(im, 0, 0, cw, ch);
      const d = cx.getImageData(0, 0, cw, ch).data, pts = []; for (let j = 0; j < ch; j++) for (let i = 0; i < cw; i++) if (d[(j * cw + i) * 4 + 3] > 200 && j / ch < 0.92) pts.push([i / cw, j / ch]); SP[T0.n] = { pts, asp: im.width / im.height }; }
    // the depth fill (smaller, mostly closed, tawny undersides) first; then the front shingle, drawn bigger so the orange-and-black veins and the white spots read
    for (let q = 0; q < 2600; q++) { const front = q >= 2300, T0 = pick(), P = SP[T0.n], [u0, v] = P.pts[(R() * P.pts.length) | 0], u = T0.fl ? 1 - u0 : u0, w = T0.h * P.asp;
      const x = T0.x + (u - 0.5) * w + (R() - 0.5) * 0.08, y = T0.y + (1 - v) * T0.h + (R() - 0.5) * 0.08, open = front ? R() < 0.85 : R() < 0.45;
      const a = mkAgent('T', x, y, front ? -3.86 : -3.93 + R() * 0.04, { st: 4, face: open ? 'out' : 'side', span: front ? 0.5 + R() * 0.16 : 0.3 + R() * 0.09 });
      // hanging head down, shingled like roof tiles
      if (open) { a.fx = (R() - 0.5) * 0.5; a.fy = -1; a.fz = 0.1; a.ux = 0; a.uy = 0; a.uz = 1; a.a0 = front ? 0.6 + R() * 0.3 : 0.95 + R() * 0.35; } else { a.fy = -1; a.a0 = 1.4; }
      { const n = Math.hypot(a.fx, a.fy, a.fz); a.fx /= n; a.fy /= n; a.fz /= n; }
      // the near ones fan their wings slowly even in the cold (living butterflies, not leaves); the rest only tremble
      a.amp = front ? 0.12 + R() * 0.1 : 0.02; a.fq = front ? 0.18 + R() * 0.2 : 0.3 + R() * 0.4; a.front = front; a.al = 1; a.br = front ? 0.85 : 0.7; a.hx = x; a.hy = y; a.v0 = (ROOST.top - y) / RTH; a.tk = 6.0 + a.v0 * 2.4 + R() * 0.6; a.op = open; a.m.write(a); ROOST.ag.push(a); } }
  // (owner playtest) made after the walkers: drawn in its own depth slot, just over the roost firs and under the people (it showed over the camper's hips)
  turf(-3.95, [[RTX - 2.2, 1.8], [RTX, 2.2], [RTX + 2.4, 1.6]]); turf.last.s.mesh.renderOrder = RTL.s.mesh.renderOrder + 0.1;
  W.ticks.push((S, dt, t) => {
    // the frame: the whole roost tree with the pair below it, while it wakes and lifts off
    const on = ROOST.hold || (SR.t >= 0 && SR.t < 10.5 && abs(S.px - RTX) < 12); spring(ROO, 'k', on ? 1 : 0, on ? 0.9 : 0.6, Math.min(dt, 0.05)); if (ROO.k < 0.002 && !on) { ROO.k = 0; ROO.kv = 0; }
    if (ROO.k > 0.02) S.lead = lerp(S.lead, clamp((S.px + RTX) / 2 + (ASPV.v < 1 ? 0.3 : 0.9) - S.px, -4, 4), ease(dt, 2 * ROO.k));
    if (SR.t < 0 || !ROOST.ag.length) return;
    if (!ROOST.started) { if (!ROOST.done) { ROOST.done = true; for (const a of ROOST.ag) { a.st = 9; a.al = 0; a.m.write(a); } } return; }
    const st = SR.t, sunY = ROOST.top + 0.5 - clamp((st - 1.2) / 4.2, 0, 1) * (RTH + 1);
    for (const T0 of RTREES) RTL.s.look(T0.i, 1, 0.8 + 0.45 * sstep(1.2, 5.4, st));
    if (st > 0.4 && !ROOST.said) { ROOST.said = true; say('Grandpa wrote it on the map: stand still under the big fir, and wait for the sun.', 8); }
    // the walk resumes as soon as the lift begins (nobody is trapped); the bottom hint says to wait, never to walk, while it holds
    const hint = document.getElementById('hint'); if (ROOST.hold && hint) { if (!ROOST.hintOn) { ROOST.hintOn = true; ROOST.hint0 = hint.textContent; } hint.textContent = 'wait for the sun'; hint.style.opacity = 0.85; }
    if (st > 6.1 && ROOST.hold) { ROOST.hold = false; S.walked = Math.max(S.walked || 0, 10); if (hint && ROOST.hintOn) { hint.style.opacity = 0; hint.textContent = ROOST.hint0 || ''; } }
    if (ROOST.done) return;
    let left = 0;
    // (perf) a sleeper is rewritten only when its light has changed; the shiver is the shader's own flap clock (no per-frame writes)
    for (const a of ROOST.ag) {
      if (a.st === 5) {   // in the air: a cheap flight (no steering), up and out from the tree on its own line, fading as it climbs away
        left++; a.t += dt; a.vy += dt * 0.35; a.x += (a.vx + sin(a.t * 1.7 + a.wx) * 0.5) * dt; a.y += a.vy * dt; a.z += a.vz * dt; a.al = 1 - sstep(a.life - 1.2, a.life, a.t);
        if (a.t > a.life) { a.st = 9; a.al = 0; } a.m.write(a); continue; }
      if (a.st !== 4) continue; left++;
      const lit = sstep(sunY - 0.4, sunY + 0.4, a.y);
      if (st > a.tk) {   // lift-off: along its own line, away from the tree's middle and toward the light, the wings beating on the shader's clock
        const sd = a.x < RTX ? -1 : 1, vx = sd * (0.6 + R() * 1.8) + (R() - 0.5) * 0.8, vy = 1.0 + R() * 1.6, vz = 0.3 + R() * 2.4, n = Math.hypot(vx, vy * 0.55 + 0.4, vz) || 1;
        a.st = 5; a.t = 0; a.vx = vx; a.vy = vy; a.vz = vz; a.wx = R() * 9; a.life = 2.6 + R() * 1.8; a.fx = vx / n; a.fy = (vy * 0.55 + 0.4) / n; a.fz = vz / n; a.ux = 0; a.uy = 0.35; a.uz = 0.94; a.a0 = 0.5; a.amp = 0.8; a.fq = 6 + R() * 3; a.br = (a.front ? 0.85 : 0.7) + 0.2; a.m.write(a); continue; }
      if (a.lw !== undefined && abs(lit - a.lw) < 0.04) continue; a.lw = lit;
      // in the sun the wings open and shiver, warming up; still in the cold they stay shut
      a.br = (a.front ? 0.85 : 0.68) + 0.2 * lit; a.a0 = a.op ? lerp(a.front ? 0.75 : 1.0, 0.5, lit) : lerp(1.4, 1.05, lit); a.amp = (a.front ? 0.14 : 0.02) + 0.22 * lit; a.fq = (a.front ? 0.25 : 0.3) + 2.6 * lit;
      a.m.write(a); }
    if (st > 6 && !ROOST.sw) { ROOST.sw = true; msfx('mb_lift', 0.55, undefined, 0.6); try { if (audio.musicDuck) audio.musicDuck(0.7, 5); } catch (e) { /* no audio */ } }
    if (!left) ROOST.done = true;
    SW.T.flush();
  });
  // ---- flight
  const cam = () => W.gfx.cam.position;
  const band = (a) => a.m;
  // a flier's frame: its head along the flight (a little nose up), its back up, banking into turns
  const orient = (a, dt, k = 8) => {
    const sp = Math.hypot(a.vx, a.vy, a.vz) || 1; let fx = a.vx / sp, fy = a.vy / sp * 0.55 + 0.18, fz = a.vz / sp; const n = Math.hypot(fx, fy, fz) || 1; fx /= n; fy /= n; fz /= n;
    const e = ease(dt, k); a.fx = lerp(a.fx, fx, e); a.fy = lerp(a.fy, fy, e); a.fz = lerp(a.fz, fz, e); const m = Math.hypot(a.fx, a.fy, a.fz) || 1; a.fx /= m; a.fy /= m; a.fz /= m;
    let ux = -a.fx * a.fy, uy = 1 - a.fy * a.fy, uz = -a.fz * a.fy; const um = Math.hypot(ux, uy, uz); if (um < 0.15) { ux = 0; uy = 0; uz = 1; } else { ux /= um; uy /= um; uz /= um; } uz += 0.75; { const q = Math.hypot(ux, uy, uz); ux /= q; uy /= q; uz /= q; }
    a.ux = lerp(a.ux, ux, e); a.uy = lerp(a.uy, uy, e); a.uz = lerp(a.uz, uz, e);
    const turn = (a.lvx !== undefined ? (a.vx * (a.vy - a.lvy) - a.vy * (a.vx - a.lvx)) / Math.max(0.05, dt) : 0) / (sp * sp); a.roll = lerp(a.roll, clamp(turn * 0.12, -0.7, 0.7), ease(dt, 4)); a.lvx = a.vx; a.lvy = a.vy;
  };
  // flapping, with glides between bouts; the wings' rhythm moved here on the CPU (freq 0 in the shader)
  const flap = (a, dt, cold) => {
    a.gl -= dt; if (a.gl <= 0) { a.glide = a.glide ? 0 : (R() < (cold ? 0.15 : 0.35) ? 1 : 0); a.gl = a.glide ? 0.35 + R() * 0.7 : 0.8 + R() * 1.8; }
    const tA0 = a.glide ? 0.3 : 0.5, tAmp = a.glide ? 0.05 : cold ? 0.55 : 0.78, e = ease(dt, 6); a.a0 = lerp(a.a0, tA0, e); a.amp = lerp(a.amp, tAmp, e);
    const hz = a.glide ? 1.2 : cold ? 4.2 : 6.5 + (a.r % 1) * 2.5; a.ph = (a.ph + dt * hz) % 1; a.fq = 0;
    a.bob = a.glide ? 0 : 0.035 * sin(a.ph * TAU) * (a.span / 0.21);
  };
  // the cloud: a swirl around the pair (on screen it turns around them, near ones big, far ones small), lifting slowly; o.leave sends it up and away
  const CL = { on: false, t: 0, cx: CLRX, cy: 0 };
  // while one comes down onto Moss's nose, the crowd near the pair keeps clear of his head, so the beat reads
  const NSR = { on: false, x: 0, y: 0 }, CAPON = { v: false }, HSC = { n: 0, h: [[0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0]] };
  // (perf) a reused projector: W.gfx.project allocates a vector per call, thousands a frame during the swirl
  const PV = new THREE.Vector3(), PO = [0, 0], proj = (x, y, z) => { PV.set(x, y, z).project(W.gfx.cam); PO[0] = PV.x * 0.5 + 0.5; PO[1] = PV.y * 0.5 + 0.5; return PO; };
  const steer = (a, dt, S) => {
    if (a.fi !== undefined && a.fi < 1) a.fi = Math.min(1, a.fi + dt * 0.7);
    const m = band(a), c = cam(), lz = m === SW.L, z0 = lz ? c.z - 4.2 : m.z0, z1 = lz ? c.z - 2.1 : m.z1, zc = (z0 + z1) / 2, sc = Math.max(0.4, (c.z - a.z) / Math.max(4, c.z));   // the band's own scale: a far band swirls wider, so on screen they overlap
    let dx, dy, dz;
    a.wph += dt;
    const wx = sin(a.wph * 0.9 + a.r * 3) * 0.7 + sin(a.wph * 2.3 + a.r) * 0.35, wy = sin(a.wph * 1.1 + a.r * 2) * 0.55 + sin(a.wph * 2.9) * 0.25;
    if (a.mode === 'cloud') {
      const cx = CL.cx, cy = CL.cy + 0.25 * Math.min(CL.t, 30) * 0.12 * sc;
      const ex = a.x - cx, ey = (a.y - cy) * 1.6, r = Math.hypot(ex, ey) || 0.01, rr = a.r * sc;
      const tx = -ey / r, ty = ex / r, sp = a.sp * (0.85 + 0.3 * sin(a.wph * 0.5));
      dx = tx * sp + (ex / r) * (rr - r) * 0.7 + wx; dy = ty * sp + (ey / r) * (rr - r) * 0.5 + wy + 0.15;
      const zt = zc + (z1 - z0) * 0.45 * sin(a.wph * 0.33 + a.r * 5); dz = (zt - a.z) * 0.9;
    } else if (a.mode === 'wander') {   // the morning air: drifting up the slope with the light, never far out of the frame
      const half = 15 * sc, rx = a.x - c.x; if (rx < -half - 2) a.x += 2 * half + 2; else if (rx > half + 6) a.x -= 2 * half + 4;
      const gy = g(a.x), low = a.jr !== undefined && a.jr < 0.25, top = gy + (low ? 1.2 : 7.5 * sc), bot = gy + (low ? 0.3 + a.jr * 2.8 : 1.1 + (a.r % 1) * 2.5 * sc);
      dx = 0.55 + wx * 1.4; dy = wy * 1.3 + (a.y < bot ? 1.2 : a.y > top ? -0.8 : 0.08); dz = (zc + (z1 - z0) * 0.4 * sin(a.wph * 0.25 + a.r * 4) - a.z) * 0.5;
    } else if (a.mode === 'early') {   // before the sun: slow, low, unsure
      dx = 0.25 + wx * 0.6; dy = wy * 0.6 + (a.y < g(a.x) + 0.6 ? 0.6 : a.y > g(a.x) + 3 ? -0.4 : 0); dz = (zc - a.z) * 0.4;
    } else {   // leaving: up into the light and away
      dx = 0.9 + wx; dy = 0.5 + (a.jr === undefined ? 0.5 : a.jr) * 1.9 + wy * 0.8; dz = 0;
    }
    { if (a.jr === undefined) a.jr = R(); const fl = g(a.x) + 0.35 + a.jr * 1.45 - a.y; if (fl > 0) dy += fl * 4; }
    a.nf = 1; if (NSR.on && (m === SW.A || m === SW.B)) { const ex = a.x - NSR.x, ey = a.y - NSR.y, d2 = ex * ex + ey * ey; if (a.jr === undefined) a.jr = R(); const r2 = NSR.r2 * (0.5 + a.jr); if (d2 < r2) a.nf = sstep(r2 * 0.25, r2, d2); }
    // the camper's face stays clear of the crowd too
    if (CL.on && CL.t < 30 && S0 && (m === SW.A || m === SW.B)) { const ex = a.x - S0.px, ey = a.y - (S0.py + 1.45), d2 = ex * ex + ey * ey * 0.8; if (d2 < 1.3) { const f = (1.3 - d2) * 3; dx += ex * f + 0.3 * Math.sign(ex || 1) * f; dy += ey * f; } }
    // on screen: every band near the lens or the pair keeps off both faces (by where it shows, not only where it is), and the lens band
    // keeps out of the caption's band
    if (!(CL.on && HSC.n) && a.st === 1 && a.al < 1 && a.mode !== 'leave') a.al = Math.min(a.fi === undefined ? 1 : a.fi, a.al + dt * 1.5);
    if (CL.on && HSC.n && (lz || m === SW.A || m === SW.B)) { const P = proj(a.x, a.y, a.z), asp = W.gfx.cam.aspect, k = lz ? 1 : 0.6;
      let fade = 1; for (let q = 0; q < HSC.n; q++) { const h = HSC.h[q];
        // the body window is only for the bands in front of the pair (the A band flies behind them: a hole in it read as a wall at his back)
        if (h[3] < 0.5 && m === SW.A) continue; const ex = (P[0] - h[0]) * asp, ey = (P[1] - h[1]) * h[3], d = Math.sqrt(ex * ex + ey * ey); if (a.jr === undefined) a.jr = R(); const r = h[2] * (0.7 + a.jr * 0.6), ov = 1 - d / (r * 1.3);
        // faces: a soft radial outflow (no sideways slide, so nothing stacks on one side); the body window only fades, each flier at its own radius, so no edge forms
        if (ov > 0 && h[3] > 0.5) { const dn = d || 1e-3, f = ov * ov * (lz ? 0.8 : 1.6) * k; dx += ex / dn * f; dy += Math.max(0, ey / dn) * f * 0.6; } fade = Math.min(fade, sstep(r * 0.35, r * 1.35, d)); }
      a.al = fade * (a.fi === undefined ? 1 : a.fi) * (a.nf === undefined ? 1 : a.nf);
      if (lz && CAPON.v && P[1] < 0.32) dy += 3; }
    const k = ease(dt, a.mode === 'early' ? 1.2 : 2.4); a.vx = lerp(a.vx, dx, k); a.vy = lerp(a.vy, dy, k); a.vz = lerp(a.vz, dz, k);
    a.x += a.vx * dt; a.y += a.vy * dt; a.z = clamp(a.z + a.vz * dt, z0, Math.min(z1, c.z - 2));
    if (a.mode === 'leave' && a.y > c.y + 16) { a.st = 2; a.al = 0; }
  };
  // taking off: a quick flutter off the bark, a drop, then up into the cloud
  const takeoff = (a, mode) => { a.st = 1; a.mode = mode; a.t = 0; a.vx = a.out * (0.4 + R() * 0.5) + (R() - 0.5) * 0.4; a.vy = -0.2 - R() * 0.4; a.vz = 0.3 + R() * 0.4; a.a0 = wingNow(a, T); a.amp = 0; a.fq = 0; a.ph = R(); a.glide = 0; a.gl = 0.6 + R() * 0.6; a.r = rnd(1.4, 8.5); a.sp = rnd(1.4, 3.0); };
  // fliers that join from outside the frame (the A, B and L bands at the sunrise): from the top and the sides
  const enter = (a, mode) => { const c = cam(), m = band(a), sc = Math.max(0.4, (c.z - a.z) / Math.max(4, c.z)), side = R() < 0.5 ? -1 : 1; a.st = 1; a.mode = mode; a.z = lerp(m.z0, m.z1, R()); a.x = c.x + side * (11 + R() * 5) * sc + (R() - 0.5) * 6; a.y = g(a.x) + (2 + R() * 9) * sc; a.vx = -side * (1 + R()); a.vy = -0.3 + R() * 0.6; a.vz = 0; a.al = 1; a.fi = 1;
    // most of them simply appear out of the light, anywhere in the frame (fading in), so the swirl starts loose all over, not as a stream from the sides
    if (R() < 0.65) { a.x = c.x + (R() - 0.3) * 22 * sc; a.y = g(a.x) + (1.2 + R() * 8.5) * sc; a.vx = (R() - 0.5) * 2; a.vy = (R() - 0.5) * 1; a.al = 0; a.fi = 0; } const near = m === SW.A || m === SW.B; a.r = near ? rnd(1.4, 4.8) : rnd(1.6, 6.5); a.sp = near ? rnd(2.2, 3.8) : rnd(1.6, 3.2); if (m === SW.L) a.z = c.z - lerp(2.1, 4.2, R()); a.ph = R(); a.amp = 0.7; a.a0 = 0.5; a.fq = 0; a.fx = -side; a.fy = 0.2; a.fz = 0; a.ux = 0; a.uy = 1; a.uz = 0; };
  for (const a of EARLY) { a.mode = 'early'; a.st = 1; a.al = 1; a.y = g(a.x) + 1 + R() * 1.6; a.r = R() * 3; a.fx = 1; a.fy = 0.2; a.fz = 0; a.ux = 0; a.uy = 1; a.uz = 0; }
  // the sunrise wakes them: resting ones in the light open their wings and bask; in the clearing they lift off in a wave, right to left, the
  // highest first (the light comes down the trunks)
  const WARM = { done: false };
  const warm = (a, k) => { if (a.st !== 0 || a.warm) return; a.warm = true; if (a.face === 'out') setRest(a, T, 0.62 + R() * 0.25, 0.42 + R() * 0.2, 0.1 + R() * 0.18); else setRest(a, T, 1.0 + R() * 0.25, 0.35 + R() * 0.2, 0.12 + R() * 0.2); a.m.write(a); };
  W.ticks.push((S, dt) => {
    for (const a of AG) {
      if (a.st === 0) { if (SR.t >= 0 && !a.warm && SR.t > a.wake - 3.2) warm(a); if (SR.t >= 0 && SR.t > a.wake) { takeoff(a, CL.walked ? 'leave' : 'cloud'); } else continue; }
      if (a.st !== 1 || a.puddle) continue;
      a.t += dt;
      if (a.t < 0.5 && a.mode === 'cloud' && a.lift) { a.vy += dt * 2.5; }
      steer(a, dt, S); orient(a, dt, a.t < 0.4 ? 3 : 8); flap(a, dt, a.mode === 'early');
      if (a.t < 0.5) a.amp = lerp(a.amp, 0.8, ease(dt, 10));
      a.m.write(a);
    }
    for (const k in SW) SW[k].flush();
  });
  // when the sun comes: who wakes when (only the butterflies in and around the clearing lift off; the rest bask where they are)
  const schedule = () => {
    for (const a of AG) { if (a.st !== 0 || a.stay) continue; const d = a.x - CLRX, near = abs(d) < 30 * (a.k === 'F' ? 1.7 : a.k === 'M' ? 1.3 : 1);
      if (near && R() > (a.k === 'F' ? 0.35 : a.k === 'M' ? 0.55 : 1)) { a.wakeBask = 2 + R() * 6; a.wake = 1e9; continue; }
      // the big trunk at the left of the clearing would pour its whole coat in from one side (a lopsided curtain): most of it basks instead
      if (near && a.x < CLRX - 3 && (a.k === 'N' || a.k === 'M') && R() < 0.85) { a.wakeBask = 2 + R() * 6; a.wake = 1e9; continue; }
      a.wake = near ? 4.6 + (CLRX + 30 - a.x) * 0.06 + (14 - Math.min(14, a.y - g(a.x))) * 0.12 + R() * (a.x < CLRX - 3 ? 7 : 2.2) : 1e9;
      if (!near) a.wakeBask = 2 + R() * 6; }
    let i = 0; for (const k of ['A', 'B', 'L']) for (const a of SW[k].list) if (a.st === 2 && !a.early && a !== HBARK) { a.enterT = 4.8 + (i++ % 37) * 0.1 + R() * 6; }
  };
  W.ticks.push((S, dt) => {
    if (SR.t < 0) return;
    for (const k of ['A', 'B', 'L']) for (const a of SW[k].list) if (a.enterT !== undefined && a.st === 2 && SR.t > a.enterT) { a.enterT = undefined; enter(a, 'cloud'); }
    for (const a of AG) if (a.wakeBask !== undefined && SR.t > a.wakeBask) { a.wakeBask = undefined; warm(a); }
    for (const a of EARLY) if (a.st === 1 && a.mode === 'early') { a.mode = 'cloud'; a.r = rnd(1.5, 7); a.sp = rnd(1.4, 2.8); }
  });
  // ---- the cloud's life after the swirl: most rise and go, some stay in the morning air
  W.ticks.push((S, dt) => {
    if (!CL.on) return; CL.t += dt; if (CL.x0 === undefined) CL.x0 = S.px;
    // a walker who walks on through the swirl: the cloud rides higher over him and loosens at once (dragged along, it packed into a carpet over the path)
    const walking = S.px - CL.x0 > 3 && abs(S.vel) > 0.3; if (walking) CL.walked = true; CL.cx = lerp(CL.cx, clamp(S.px + 1.9, CLRX - 6, LEN), ease(dt, walking ? 0.7 : 1.6)); CL.cy = lerp(CL.cy, g(CL.cx) + (walking ? 4.4 : 2.9), ease(dt, 1));
    if ((CL.t > 19 || (walking && CL.t > 6)) && !CL.spread) { CL.spread = true; for (const a of AG) if (a.st === 1 && a.mode === 'cloud') { a.mode = R() < (CL.walked ? 0.12 : 1) * (a.k === 'F' ? 0.2 : a.k === 'L' ? 0.2 : a.k === 'B' || a.k === 'A' ? 0.4 : 0.18) ? 'wander' : 'leave'; a.leaveT = R() * 6; } }
  });

  // ================================================================ life: the details around the walk (critic round 1's enrichment)
  // cold monarchs lying on the path's lip, wings closed (they wake with the others if the sun finds them)
  for (let x = 40; x < 137; x += rnd(6, 10)) { const a = mkAgent('B', x, g(x) + 0.05, 1.7 + R() * 0.8, { face: 'side', span: 0.2 }); a.fx = R() < 0.5 ? 1 : -1; a.fy = 0.1; a.fz = 0; a.ux = 0; a.uy = 0.6; a.uz = 0.8; a.a0 = 1.42; a.amp = 0.02; a.m.write(a); }
  // basking on the ferns at the clearing's edge once the sun is up (they stay, opening and closing)
  for (let i = 0; i < 16; i++) { const x = rnd(160, 176), a = mkAgent('A', x, g(x) + rnd(0.32, 0.58), -1.05 - R() * 0.4, { face: 'out', span: 0.2 }); a.stay = true; a.wakeBask = 1 + R() * 4; }
  // basking on the warm path itself past the clearing (open wings, tilted up to the sun)
  for (let i = 0; i < 10; i++) { const x = rnd(162, 178), a = mkAgent('A', x, g(x) + 0.05, -0.35 - R() * 0.3, { face: 'out', span: 0.2 }); a.stay = true; a.fx = R() < 0.5 ? 1 : -1; a.fy = 0.15; a.fz = 0; a.ux = 0; a.uy = 0.7; a.uz = 0.7; a.wakeBask = 2 + R() * 5; a.m.write(a); }
  // a monarch resting on the horseman's hat brim (it lifts off when he waves goodbye)
  const HAT = mkAgent('A', BYEX, g(BYEX) + 1.7, -1.5, { face: 'out', span: 0.2 }); HAT.stay = true; HAT.a0 = 0.9; HAT.amp = 0.35; HAT.fq = 0.16;
  // dew on the grass past the clearing, catching the sun
  const DEW = W.layer(-0.9, { cap: 24, dynamic: true }), DW = []; DEW.s.mesh.renderOrder = PB.s.mesh.renderOrder + 0.5; for (let i = 0; i < 22; i++) { const x = rnd(158, 182); DW.push({ i: DEW.put('lampdot', x, g(x) + rnd(0.08, 0.3), rnd(0.04, 0.07), { ax: 0.5, ay: 0.5, mode: 1, alpha: 0 }), p: R() * 9 }); }
  // the far ribbon: the cloud leaving over the ridges toward the sun, thousands of specks (painted, flapping)
  const RIB = swarm('R', 1200, { z0: -40, z1: -36, fog: 0.35, fog0: 30, fog1: 45 }); RIB.mesh.renderOrder = FF1L.s.mesh.renderOrder - 0.5; const RB = [];
  for (let i = 0; i < 1200; i++) { const a = { x: 0, y: -99, z: -38 + R() * 2, fx: 1, fy: 0.3, fz: 0, ux: 0, uy: 0.3, uz: 1, a0: 0.45, amp: 0.7, fq: 5 + R() * 3, ph: R(), span: 0.5 + R() * 0.3, v: VAR(), al: 0, br: 1, u: R(), o: (R() - 0.5) * 2, w: R() * 6 }; RIB.add(a); RB.push(a); }
  // mule deer in the middle wood; an owl and two chickadees before dawn
  const DOE = new Fig(W, DEER, ['db', 'da', 'dw'], 101, g(101) * 0.97 - 0.18, { xf: 0.2, breath: 0.006 }), FAWN = new Fig(W, DEER, ['yb', 'ya'], 105.6, g(105.6) * 0.97 - 0.22, { xf: 0.2, flip: true, breath: 0.006 });
  // a small resting butterfly on a near bough must never sit over a deer (it reads as far over near): perched ones that fall inside a deer's screen box stay hidden while it does
  { const near = AG.filter((a) => a.st === 0 && a.x > 92 && a.x < 116 && a.z > -11.4 && a.z < -2.5), hid = new Set(); let tt = 0;
    W.ticks.push((S, dt) => { if (abs(S.px - 103) > 16 || (tt += dt) < 0.2) return; tt = 0;
      const box = [DOE, FAWN].map((f) => { const n = f.poses[f.k], h = H(W, n), w = h * F(n).aspect, a = W.gfx.project(f.x - w * 0.5, f.y, -11.4), b = W.gfx.project(f.x + w * 0.5, f.y + h, -11.4); return [Math.min(a[0], b[0]), a[1], Math.max(a[0], b[0]), b[1]]; });
      for (const a of near) { if (a.st !== 0) continue; const p = W.gfx.project(a.x, a.y, a.z), inb = box.some((q) => p[0] > q[0] && p[0] < q[2] && p[1] > q[1] && p[1] < q[3]);
        if (inb && !hid.has(a)) { hid.add(a); a.al0 = a.al; a.al = 0; a.m.write(a); } else if (!inb && hid.has(a)) { hid.delete(a); a.al = a.al0; a.m.write(a); } } }); }
  const CKL = W.layer(-1.3, { cap: 6, dynamic: true }); CKL.s.mesh.renderOrder = PB.s.mesh.renderOrder + 0.4; const CK = [86.2, 87.0].map((x, k) => ({ x0: x, x, y: g(x) - 0.01, i: CKL.put('ck0', x, g(x) - 0.01, 0.19, { flip: k === 1, root: 0 }), j: CKL.put('ck1', x, -99, 0.22, { flip: k === 1, alpha: 0, root: 0 }), t: R() * 2, hop: -1, gone: false, flip: k === 1 }));
  // a small girl chasing a butterfly between the trunks past the drawing girl (a painted run cycle, she stops to reach for it, runs back)
  const CHL = W.layer(-2.45, { cap: 6, dynamic: true, page: 4 }); CHL.s.mesh.renderOrder = PL.s.mesh.renderOrder + 0.5;
  const CH = { x: 113, dir: 1, t: 0, st: 'run', ph: 0, f: null, sh: CHL.put('shadow', 113, g(113) + 0.02, 0.1, { w: 0.5, ay: 0.5, mode: 3, alpha: 0.4 }) };
  CH.i = CHL.put('ch0', CH.x, g(CH.x) - 0.03, H(W, 'ch0'), { ax: W.man.meta.ch0.foot, ay: 0, root: 0.02 });
  const CHB = mkAgent('A', 114, g(114) + 1.2, -2.35, { st: 3, span: 0.24 }); CHB.al = 1; CHB.br = 1.4; CHB.m.write(CHB);
  // (owner playtest) an eight-frame painted run cycle, each frame anchored on her head so the body never jumps between frames
  const CRA = { cr0: 0.568, cr1: 0.588, cr2: 0.613, cr3: 0.524, cr4: 0.532, cr5: 0.474, cr6: 0.563, cr7: 0.535 };
  const chSet = (n) => { if (CH.f === n) return; CH.f = n; const m = W.man.meta[n]; CHL.s.frame(CH.i, F(n), CH.dir < 0); CHL.s.size(CH.i, H(W, n) * F(n).aspect, H(W, n)); const ax = CRA[n] !== undefined ? CRA[n] : m.foot; CHL.s.aSize[CH.i * 4 + 2] = CH.dir < 0 ? 1 - ax : ax; CHL.s.at[1].needsUpdate = true; };
  // after the swirl a few monarchs come down onto the people in the meadow (a shoulder each on the couple, the boy's hat) and bask there
  const LANDS = [[CPL, { vcp: [0.13, 0.25], vcs: [0.3, 0.45] }, -1.6, 24], [CPL, { vcp: [0.83, 0.23], vcs: [0.72, 0.4] }, -1.6, 27.5], [BY, { by0: [0.5, 0.07], by1: [0.25, 0.09] }, -1.52, 30]].map(([f, uv, z, t0]) => {
    const a = mkAgent('A', f.x, -99, z, { st: 3, face: 'out', span: 0.2 }); a.al = 0; a.br = 1.05; a.m.write(a); return { f, uv, z, t0, a, t: -1 }; });
  W.ticks.push((S, dt) => {
    if (SR.t < 0 || abs(S.px - 168) > 30) return;
    for (const L of LANDS) { const a = L.a; if (SR.t < L.t0) continue; L.t += dt; if (L.t < 0) L.t = 0;
      const n = L.f.poses[L.f.k], q = L.uv[n] || [0.5, 0.1], [sx, sy] = L.f.pt(q[0], q[1]), u = clamp(L.t / 2.4, 0, 1), k = sm(u);
      const tx = lerp(sx + 1.6, sx, k) + sin(L.t * 3.3) * 0.25 * (1 - k), ty = lerp(sy + 1.3, sy + 0.04, k) + sin(L.t * 4.1) * 0.18 * (1 - k);
      a.vx = (tx - a.x) / Math.max(dt, 1e-3); a.vy = (ty - a.y) / Math.max(dt, 1e-3); a.x = tx; a.y = ty; a.z = L.z; a.al = Math.min(1, L.t * 2);
      if (u < 1) { orient(a, dt, 6); a.ph = (a.ph + dt * (6 - 4 * k)) % 1; a.amp = lerp(0.75, 0.35, k); a.a0 = lerp(0.5, 0.9, k); }
      else { a.fx = 0.15; a.fy = 0.99; a.fz = 0; a.ux = 0; a.uy = 0.1; a.uz = 1; a.ph = (a.ph + dt * 0.16) % 1; a.a0 = 0.5; a.amp = 0.35; }
      a.m.write(a); }
  });
  // the photographer catches the moment on Moss's nose: two quick soft flashes from his lens
  { let fl = 0; W.ticks.push((S, dt) => { if (NS.st === 2 && fl < 2 && NS.t > 0.6 + fl * 1.1 && PHO.k === 0) { fl++; const [lx, ly] = PHO.pt(0.78, 0.14); if (abs(W.gfx.project(lx, ly, -1.6)[0] - 0.5) > 0.48) return; W.puff(lx, ly, { name: 'glowW', n: 2, size: 0.22, grow: 1.5, up: 0, grav: 0, vx: 0, life: 0.22, alpha: 0.9, z: -1.45, spread: 0.02 }); } if (NS.st === 0) fl = 0; }); }
  // a resting pack party at the far viewpoint past the clearing: two pack mules standing, two loose ones grazing, the muleteer, two hikers
  // (stood still: none of them walks, so no painting ever slides; they breathe, the muleteer now and then lifts his hat to wipe his brow)
  const HKL = W.layer(-11.2, { fog: 0.1, cap: 24, dynamic: true, page: 4 }); HKL.s.mesh.renderOrder = DEER.s.mesh.renderOrder + 0.1;
  const restY = (x) => g(x) * 0.97 - 0.15;
  const REST = [['mr1', 197.2, false], ['mr0', 199.4, false], ['mr2', 201.6, true], ['mt2', 203.3, true], ['mr3', 205.6, true], ['hk2', 207.4, true], ['hk3', 209.0, true]].map(([n, x, fl]) => new Fig(W, HKL, n === 'mt2' ? ['mt2', 'mt3'] : [n], x, restY(x), { flip: fl, xf: 0.3, breath: 0.005 }));
  const MT = REST[3], HK = { t: 0 };
  W.ticks.push((S, dt, t) => {
    // the chaser: runs at 1.5 m/s with the butterfly just ahead; at each end she stops and reaches up, then turns
    if (abs(S.px - CH.x) < 26) { CH.t += dt;
      if (CH.st === 'run') { CH.x += CH.dir * 1.5 * dt; CH.ph = (CH.ph + dt * 1.5) % 1; chSet('cr' + (Math.floor(CH.ph * 8) % 8)); if ((CH.dir > 0 && CH.x > 118.5) || (CH.dir < 0 && CH.x < 112.8)) { CH.st = 'reach'; CH.t = 0; } }
      else { chSet(CH.t < 1.2 ? 'cu0' : CH.t < 2.2 ? 'cu1' : 'cu2'); if (CH.t > 3) { CH.st = 'run'; CH.dir *= -1; CH.f = null; } }
      const y = g(CH.x) - 0.03, bob = 0; CHL.s.move(CH.i, CH.x, y + bob); CHL.s.move(CH.sh, CH.x, y + 0.05);
      const bx = CH.x + CH.dir * (CH.st === 'run' ? 0.7 : 0.3) + sin(t * 2.1) * 0.15, by = y + (CH.st === 'run' ? 1.2 : CH.t < 1.2 ? 1.42 : CH.t < 2.2 ? 1.05 : 1.15 + (CH.t - 2.2) * 0.9) + sin(t * 3.3) * (CH.st === 'run' ? 0.15 : 0.07);
      CHB.vx = (bx - CHB.x) / Math.max(dt, 1e-3); CHB.vy = (by - CHB.y) / Math.max(dt, 1e-3); CHB.x = bx; CHB.y = by; CHB.ph = (CHB.ph + dt * 6) % 1; CHB.a0 = 0.5; CHB.amp = 0.75; CHB.fq = 0; CHB.fx = CH.dir; CHB.fy = 0.2; CHB.fz = 0; CHB.ux = 0; CHB.uy = 0.4; CHB.uz = 0.9; CHB.m.write(CHB); }
    // the muleteer wipes his brow now and then
    if (abs(S.px - 203) < 26) { HK.t += dt; if (HK.t > 9) { HK.t = 0; MT.set(1); later(2.4, () => MT.set(0)); } }
  });
  W.ticks.push((S, dt, t) => {
    const k = SR.k, cold = 1 - sstep(0.15, 0.55, k);
    // the couple and the photographer: waiting, then up on their feet pointing when the light comes; back to the camera after
    if (SR.t > 4.6 && CPL.k === 0) CPL.set(1, { rise: 0.15 }); if (SR.t > 5.2 && PHO.k === 0 && !PHO.done) { PHO.set(1); PHO.done = true; } if (SR.t > 10.5 && PHO.k === 1) PHO.set(0);
    // the red headlamps go out with the sun
    RV.forEach((f, q) => { const [hx, hy] = f.pt(0.5, 0.09); RL.s.move(RLI[q], hx, hy, -2.55); RL.s.look(RLI[q], 0.9 * cold * (0.9 + 0.1 * sin(t * 3 + q))); });
    // the far headlamps climbing (and gone by the sunrise)
    for (const p of LAMPS.ids) { p.u = (p.u + dt * 0.012) % 1; const f = p.u * (SWB.length - 1), i = Math.floor(f), e = f - i, a0 = SWB[i], b0 = SWB[i + 1]; LAMPS.L.s.move(p.i, lerp(a0[0], b0[0], e), lerp(a0[1], b0[1], e)); LAMPS.L.s.look(p.i, 0.75 * cold * sstep(0, 0.04, p.u) * (1 - sstep(0.96, 1, p.u))); }
    for (const p of LAMPS.sm) { p.u = (p.u + dt * 0.05) % 1; const u = p.u, sz = 0.7 + u * 2.6; LAMPS.L.s.move(p.i, 27 + u * 1.8 + sin(u * 5 + t * 0.2) * 0.3, -2.4 + u * 5.5); LAMPS.L.s.size(p.i, sz, sz); LAMPS.L.s.look(p.i, 0.1 * sstep(0, 0.1, u) * (1 - u)); }
    // the coffee steams (both camps)
    if (abs(S.px - HORSEX - 7) < 16 && R() < dt * 2.2) W.puff(HORSEX + 7.32, g(HORSEX + 7.3) + 0.44, { name: 'mote', n: 1, size: 0.08, grow: 3, up: 0.22, grav: -0.05, vx: 0.04, life: 1.8, alpha: 0.2, z: -2.5, spread: 0.04 });
    if (abs(S.px - BYEX) < 16 && R() < dt * 2.2) W.puff(BYEX - 1.1, g(BYEX - 1.15) + 0.46, { name: 'mote', n: 1, size: 0.08, grow: 3, up: 0.22, grav: -0.05, vx: 0.04, life: 1.8, alpha: 0.2, z: -1.5, spread: 0.04 });
    // cold breath: the camper, Moss when he trots, the people nearby (it fades as the sun warms the air)
    if (cold > 0.05) { const bt = (S._mbBr = (S._mbBr || 0) - dt); if (bt < 0) { S._mbBr = 2.1 + R() * 0.9; const f = S.facing || 1; W.puff(S.px + 0.17 * f, S.py + 1.5, { name: 'mote', n: 2, size: 0.07, grow: 2.6, up: 0.12, grav: -0.04, vx: 0.14 * f, life: 1.3, alpha: 0.16 * cold, z: 0.15, spread: 0.04 });
        const d = S.dog; if (abs(d.speed || 0) > 0.6 || d.pant) W.puff(d.x + 0.52 * d.facing, d.y + 0.48, { name: 'mote', n: 1, size: 0.06, grow: 2.4, up: 0.1, grav: -0.04, vx: 0.12 * d.facing, life: 1.1, alpha: 0.14 * cold, z: (d.z || 0) + 0.1, spread: 0.03 });
        for (const f2 of W._mbFigs) { if (!f2.poses || abs(f2.x - S.px) > 9 || R() < 0.55 || f2.L === DEER) continue; const [hx, hy] = f2.pt(0.52, 0.17); W.puff(hx, hy, { name: 'mote', n: 1, size: 0.06, grow: 2.4, up: 0.1, grav: -0.04, vx: 0.1 * (f2.flip ? -1 : 1), life: 1.2, alpha: 0.12 * cold, z: f2.L.z + 0.05, spread: 0.03 }); } } }
    // the deer lift their heads at Moss, look a while, then go back to browsing
    for (const dr of [DOE, FAWN]) { const near = abs(S.dog.x - dr.x) < 10; dr.tt = (dr.tt || 0) - dt; if (near && dr.k === 0 && !(dr.tt > 0)) { dr.set(1); dr.tt = 5 + R() * 3; } else if (dr.k === 1 && dr.tt < 0) { dr.set(0); dr.tt = 6 + R() * 6; } }
    // the owl: watching the lantern, turning its head; it glides off as we pass under it
    OWL.t += dt; if (OWL.st === 0) { const fc = abs(S.px - OWL.x) < 9 ? 1 : 0; if (OWL.t > 3.5) { OWL.t = 0; OWL.fc = fc || R() < 0.5; } OWL.L.s.look(OWL.a, OWL.fc ? 1 : 0); OWL.L.s.look(OWL.b, OWL.fc ? 0 : 1); if (S.px > OWL.x - 2.2) { OWL.st = 1; OWL.t = 0; OWL.L.s.look(OWL.a, 0); OWL.L.s.look(OWL.b, 0); sfx('mb_flutter', { g: 0.25 }); } }
    else if (OWL.st === 1) { const u = OWL.t / 3.2; if (u > 1) { OWL.st = 2; OWL.L.s.look(OWL.f, 0); } else { OWL.L.s.move(OWL.f, OWL.x - 8 * u, OWL.y + 0.2 + 3 * u * u - 0.4 * sin(u * Math.PI)); OWL.L.s.look(OWL.f, 1 - sstep(0.75, 1, u)); OWL.L.s.frame(OWL.f, F('owf'), true); } }
    // the chickadees hop about on the root and flit off when we come close
    for (const c of CK) { if (c.gone) continue; c.t -= dt; const close = abs(S.px - c.x) < 2.6;
      if (close && c.hop < 9) { c.hop = 9; c.t = 0; }
      if (c.hop === 9) { c.t += 2 * dt; const u = clamp(-c.t, 0, 1.4); CKL.s.look(c.i, 0); CKL.s.look(c.j, 1 - sstep(1, 1.4, u)); CKL.s.move(c.j, c.x + u * 3, c.y + 0.1 + u * u * 1.6); if (u >= 1.4) c.gone = true; continue; }
      if (c.hop < 0 && c.t < 0) { c.hop = 0; c.tx = clamp(c.x + (R() - 0.5) * 0.5, c.x0 - 0.4, c.x0 + 0.4); c.sx = c.x; }
      if (c.hop >= 0) { c.hop += dt / 0.28; const u = Math.min(1, c.hop); c.x = lerp(c.sx, c.tx, u); const y = c.y + sin(u * Math.PI) * 0.1; CKL.s.move(c.i, c.x, y); CKL.s.move(c.j, c.x, y + 0.01); CKL.s.look(c.i, u > 0.15 && u < 0.85 ? 0 : 1); CKL.s.look(c.j, u > 0.15 && u < 0.85 ? 1 : 0); if (u >= 1) { c.hop = -1; c.t = 0.6 + R() * 1.6; } } }
    // the hat monarch lifts off when he waves
    if (HAT.st === 0) { const [hx, hy] = HM2.pt(0.46, 0.04); HAT.x = hx; HAT.y = hy + 0.02; HAT.m.write(HAT); if (HM2.k === 1) { HAT.stay = false; takeoff(HAT, 'leave'); } }
    // dew sparkling once the sun is on it
    for (const d of DW) DEW.s.look(d.i, 0.55 * k * sstep(0.2, 1, sin(t * 2.2 + d.p)));
    // the far ribbon streams away over the ridges once the cloud spreads
    const rk = CL.on ? sstep(18, 26, CL.t) * sstep(158, 168, S.px) : 0, cx = W.gfx.cam.position.x;
    if (rk > 0.001 || RIB.vis) { RIB.vis = rk > 0.001; for (const a of RB) { a.u = (a.u + dt * 0.045) % 1; const u = a.u, x = cx - 34 + u * 78; a.x = x + a.o * 1.5; a.y = 2 + u * 13 + sin(u * 8 + t * 0.3 + a.w) * 1.3 + a.o * 0.9; a.al = rk * sstep(0, 0.08, u) * (1 - sstep(0.85, 1, u)); RIB.write(a); } RIB.flush(); }
  });
  // ================================================================ the sunrise, the light, the music beds
  const say = (t, d = 8) => { const el = document.getElementById('story'); el.textContent = t; el.style.opacity = 1; if (S0) { S0.storyT = Math.max(8, d); S0.storyX = S0.px; } audio.chime(); };
  const sfx = (n, o) => { try { audio.sfx(n, o); } catch (e) { /* not ready */ } };
  // a moment's sound: only when the walker is near it (entering past the moments doesn't fire them all at once), lifted, and the dawn
  // beds and the score step back for it, so it reads ~4-6 LU over the bed
  const MSND = { duckT: 0, dk: 1 };
  // (a short sound alone can't lift 3 s of loudness: the small moments carry a soft swell of wings under them)
  const msfx = (n, g, x, sw = 0) => { if (x !== undefined && S0 && abs(S0.px - x) > 14) return; MSND.duckT = 3.0; try { if (audio.musicDuck) audio.musicDuck(0.3, 3.0); } catch (e) { /* no audio */ } sfx(n, { g: g * 3 }); if (sw) sfx('mb_lift', { g: sw * 4, rate: 1.4 }); };
  W.ticks.push((S, dt) => {
    if (SR.t < 0 && S.px > CLR0 + 26) { SR.t = 40; for (const b of AG) if (b.st === 0) b.wakeBask = 0; }
    if (SR.t < 0 && S.px > RX0) { SR.t = 0; ROOST.start(S); CL.on = true; CL.cx = S.px + 1.9; CL.cy = g(S.px) + 2.3; schedule(); }
    if (SR.t >= 0) { const t0 = SR.t; SR.t += dt; if (t0 < 4.4 && SR.t >= 4.4) msfx('mb_lift', 0.3); if (t0 < 9 && SR.t >= 9) msfx('mb_lift', 0.2); }
    SR.k = SR.t < 0 ? 0 : sstep(0.3, 7.5, SR.t);
    // the walk: the blue hour lightening as we climb, then the sunrise itself, then the morning
    const pre = 0.5 * sstep(0, 134, S.px) + 0.12 * sstep(126, CLR0, S.px);
    S.palP = SR.t < 0 ? pre : Math.max(0.62 + 0.18 * SR.k, 0.8 * sstep(0.3, 7.5, SR.t) + 0.2 * sstep(166, 196, S.px) * SR.k);
    // the sun's own disc and glow in the painted sky; the shafts in the air; the mist catching gold
    const k = SR.k;
    SUNG.L.s.look(SUNG.i, 0.05 + 0.2 * k);
    for (const b of BEAMS) b.L.s.look(b.i, b.a * k * (0.75 + 0.25 * sin(T * 0.3 + b.x)));
    const out = 1 - 0.6 * sstep(158, 172, S.px); for (const m of MI) m.u.uGlow.value = m.glow0 * (1 + 2.2 * k * out);
    W._mbKey.value = 0.18 + 0.55 * k; W._mbGlow.value = 0.05 + 0.95 * k;
    // Grandpa's lantern lights the blue hour; with the sun it is put out
    S.lantern = SR.t < 1.6;
  });
  W.keep({ dispose: () => { if (S0) { S0.palP = undefined; S0.lantern = false; delete S0.raysK; } } });
  const SND = { beds: null };
  W.ticks.push((S, dt) => {
    if (!audio.ready) return;
    if (!SND.beds) { const a = audio.bed('mb_dawn', { rev: 0.06 }), b = audio.bed('mb_morning', { rev: 0.05 }), c = audio.bed('mb_wings', { rev: 0.08 }); if (!a || !b || !c) return;
      SND.beds = { a, b, c }; W.keep({ dispose: () => { a.stop(0.6); b.stop(0.6); c.stop(0.6); } }); audio.sfxLoad(['mb_lift', 'mb_flutter', 'mb_snort', 'mb_whinny', 'mb_hoof', 'mb_pencil', 'mb_paper', 'mb_gust', 'mb_sneeze', 'mb_page']); }
    const k = SR.k, cl = CL.on ? sstep(4.5, 7, CL.t) * (1 - 0.55 * sstep(22, 34, CL.t)) : 0;
    MSND.duckT -= dt; MSND.dk = lerp(MSND.dk, MSND.duckT > 0 ? 0.55 : 1, ease(dt, MSND.duckT > 0 ? 6 : 1.2)); const dk = MSND.dk;
    SND.beds.a.set(0.85 * (1 - k) * dk, 0, 16000, 0.3); SND.beds.b.set(0.55 * k * dk, 0, 16000, 0.3); SND.beds.c.set(0.26 * cl * dk, 0, 16000, 0.3);
  });
  // the wind: a gust can be called up for a moment
  const GUST = { t: 9 };
  W.ticks.push((S, dt) => { GUST.t += dt; const k = GUST.t < 3 ? sin(Math.PI * clamp(GUST.t / 3, 0, 1)) : 0; U.uWind.value *= 1 + 1.4 * k; });
  const gust = () => { GUST.t = 0; msfx('mb_gust', 0.3, GIRLX); };

  // ================================================================ moments
  const D = { mode: null, t: 0 };
  const timers = []; const later = (t, f) => timers.push({ t, f });
  W.ticks.push((S, dt) => { for (let i = timers.length - 1; i >= 0; i--) { timers[i].t -= dt; if (timers[i].t <= 0) timers.splice(i, 1)[0].f(); } });
  const handAt = (S) => { const c = W.camper, hd = c.hand || [0.32, 1.0]; return [S.px + (hd[0] + 0.08) * S.facing, S.py + hd[1] + 0.03]; };
  // carrying something back: the walker walks it over to whoever's hand it goes to (W.routeWant steers), then hands it over
  const CARRY = { tx: null, ltx: null, dir: 1 };
  // it lets go of the walk early enough to coast to a stop on the mark (never past it, never turning round to walk back)
  W.routeWant = (S, want) => {
    // while a butterfly comes down onto Moss's nose the walker holds still (he would walk onto Moss's spot)
    // (after 1.5 s of a held walk Moss sneezes at once, and the walker waits the half second it takes him to trot on ahead: he is never walked through)
    if (ROOST.hold && want > 0) return 0;
    if (NS.st >= 1 && NS.st <= 2 && want > 0) { if (NS.hs === undefined) NS.hs = S.t; if (S.t - NS.hs > 0.25) NS.walkOn = true; if (S.t - NS.hs < 0.5) return 0; }
    if (CARRY.tx === null) { CARRY.ltx = null; return want; } if (CARRY.ltx !== CARRY.tx) { CARRY.ltx = CARRY.tx; CARRY.dir = Math.sign(CARRY.tx - S.px) || 1; }
    const r = (CARRY.tx - S.px) * CARRY.dir; return r > abs(S.vel) / 3.8 + 0.03 ? CARRY.dir : 0; };
  W.keep({ dispose: () => { W.routeWant = null; } });
  const arrived = (S) => CARRY.tx !== null && (CARRY.tx - S.px) * CARRY.dir <= 0.35 && abs(S.vel) < 0.25;
  // flat on the path: a lying prop is drawn foreshortened, with a soft contact shadow under it
  const pSh = HAND.put('shadow', 0, -99, 0.04, { w: 0.18, ay: 0.5, mode: 3, alpha: 0 }), dSh = HAND.put('shadow', 0, -99, 0.07, { w: 0.5, ay: 0.5, mode: 3, alpha: 0 });
  const mv = (d, tx, dt, sp) => { const dx = tx - d.x, ad = abs(dx); const v = ad > 0.04 ? Math.min(sp, Math.sqrt(2 * 3 * ad) + 0.2) : 0; d.speed=(window.__nexoraSpeedMul?__nexoraSpeedMul(lerp(d.speed, v, ease(dt, 8))):(lerp(d.speed, v, ease(dt, 8)))); if (ad > 0.03) { d.facing = Math.sign(dx); d.x += Math.sign(dx) * Math.min(ad, d.speed * dt); } d.animSpeed=(window.__nexoraSpeedMul?__nexoraSpeedMul(d.speed):(d.speed)); return ad < 0.06; };

  // ---------------- the horses: grazing, a head lifted to watch Moss go by, a snort; the horseman waves
  { const H1 = { t: 3, up: false, n: 0 }, H2 = { t: 6 }, HMt = { waved: false, t: 0 };
    W.ticks.push((S, dt) => {
      if (abs(S.px - HORSEX) > 30) return;
      H1.t -= dt; const dd = abs(S.dog.x - HORSEX);
      if (dd < 3.5 && !H1.up) { H1.up = true; HC.set(2); H1.t = 4; if (abs(S.px - HORSEX) < 12) sfx(H1.n++ % 2 ? 'mb_whinny' : 'mb_snort', { g: 2.5, pan: clamp((HORSEX - S.px) / 8, -0.8, 0.8) }); }
      if (H1.t < 0) { H1.t = 5 + R() * 5; if (dd > 3.5) { H1.up = !H1.up && R() < 0.4; HC.set(H1.up ? 0 : 1); } }
      H2.t -= dt; if (H2.t < 0) { H2.t = 6 + R() * 6; HG.set(HG.k === 0 ? 1 : 0); if (abs(S.px - HORSEX - 5) < 10 && R() < 0.5) sfx('mb_hoof', { g: 0.4, pan: clamp((HORSEX + 5 - S.px) / 8, -0.8, 0.8) }); }
      if (!HMt.waved && S.px > HORSEX + 5.5) { HMt.waved = true; HM.set(1); notice(S, HM.x, 2, 0); later(2.6, () => HM.set(0)); }
    }); }
  // ---------------- people along the way look up as the light comes; at the sunrise they react
  { const st = [[OM, 27.5], [MW, 66.5]]; W.ticks.push((S, dt) => { for (const [f, x] of st) { if (abs(S.px - x) < 2.4 && !f.saw) { f.saw = true; f.set(1); later(4, () => f.set(0)); } } }); }
  W.ticks.push((S) => { if (SR.t > 6.5 && OW.k === 0) OW.set(1); if (SR.t > 7.5 && MW2.k === 0) MW2.set(1); if (SR.t > 0 && S.px > 176 && BY.k === 0) BY.set(1); });
  { const HM2t = { waved: false }; W.ticks.push((S) => { if (!HM2t.waved && S.px > BYEX - 4) { HM2t.waved = true; HM2.set(1); notice(S, HM2.x, 2.5, 0); later(3.5, () => HM2.set(0)); } if (abs(S.px - BYEX) < 16 && HG2.tx === null && HG2.loop && R() < 0.004) { if (HG2.k === 0 && R() < 0.6) HG2.walkTo(clamp(HG2.x + (R() < 0.5 ? -1 : 1) * rnd(1.4, 2.6), BYEX + 0.5, BYEX + 7)); else HG2.set(HG2.k ? 0 : 1); } }); }

  // ---------------- the guide's pencil: counting the clusters, she drops it as we come up; pick it up and give it back, and she hushes us
  // with a smile and points up into the trees
  const GP = { st: 0, t: 0, cyc: 0 };
  W.ticks.push(() => { const dir = GD.flip ? -1 : 1, [lx, ly] = GD.pt('handL'), [rx, ry] = GD.pt('handR'), withP = (GP.st === 0 || GP.st >= 4 || (GP.st === 2.8 && GP.own)) && GD.clip !== 'drop';
    GDP.s.move(gNb, lx - 0.02 * dir, ly + 0.01); GDP.s.move(gPc, rx + 0.01 * dir, ry + 0.03); GDP.s.rot(gPc, -0.6 * dir); GDP.s.look(gPc, withP ? 1 : 0); });
  const gpHand = () => GD.pt('handR');   // her writing hand (the pencil), from the rendered clip
  W.ticks.push((S, dt) => {
    GP.t += dt;
    if (GP.st === 0 && !GP.hi && S.px > GUIDEX - 13) { GP.hi = true; GD.set(7); GP.cyc = -1.5; }
    if (GP.st === 0) { GP.cyc += dt; if (GP.cyc > 5.5 && GD.loop) { GP.cyc = 0; GD.set(GD.k === 0 ? 1 : 0); if (GD.k === 0 && abs(S.px - GUIDEX) < 14) sfx('mb_page', { g: 0.35 }); }
      if (S.px > GUIDEX - 8.0) { GP.st = 0.5; GP.t = 0; notice(S, GUIDEX, 2.5, 1.5); } return; }
    if (GP.st === 0.5) { if (GP.t > 2.8) { GP.st = 1; GP.t = 0; GD.set(2); const [hx, hy] = gpHand(); GP.x0 = hx; GP.y0 = hy; HAND.s.move(pencil, hx, hy, -1.45); HAND.s.look(pencil, 1); } return; }
    if (GP.st === 1) {   // it drops, bounces once and rolls down the slope to the path
      const u = clamp(GP.t / 1.4, 0, 1), x = lerp(GP.x0, GUIDEX - 2.3, sm(u)), z = lerp(-1.45, 0.25, u), gy = g(x) + 0.03, fall = GP.t < 0.45 ? lerp(GP.y0, gy, (GP.t / 0.45) ** 2) : gy + abs(sin((GP.t - 0.45) * 7)) * 0.12 * Math.max(0, 1 - (GP.t - 0.45) * 1.3);
      HAND.s.move(pencil, x, fall, z); HAND.s.rot(pencil, GP.t * -7 * (1 - u * 0.6)); if (GP.t > 0.45 && !GP.clk) { GP.clk = true; msfx('mb_pencil', 0.8, GUIDEX, 0.25); }
      if (u >= 1) { GP.st = 2; GP.t = 0; HAND.s.rot(pencil, -1.07); HAND.s.move(pencil, GUIDEX - 2.3, g(GUIDEX - 2.3) + 0.025, 0.25); HAND.s.size(pencil, 0.15 * asp('pc'), 0.15); HAND.s.move(pSh, GUIDEX - 2.3, g(GUIDEX - 2.3) + 0.01, 0.24); HAND.s.look(pSh, 0.55); } return; }
    if (GP.st === 2 && (S.px > GUIDEX + 4.5 || (GP.t > 9 && abs(S.px - GUIDEX) > 5))) { GP.st = 2.8; GP.t = 0; GD.set(6); }   // left lying: she bends and picks it up herself
    if (GP.st === 2.8) { if (GP.t > 0.7 && !GP.own) { GP.own = true; HAND.s.look(pencil, 0); } if (GP.t > 1.6) { GD.set(4); GP.st = 4; GP.t = 0.6; } return; }
    if (GP.st === 2.6 || GP.st === 2.9) { HAND.s.look(pSh, 0); const [hx, hy] = handAt(S); HAND.s.move(pencil, hx + 0.035 * S.facing, hy - 0.005, 0.25); HAND.s.rot(pencil, S.facing > 0 ? 2.4 : -1.45); if (GP.st === 2.6 && (S.px > GUIDEX + 4 || S.px < GUIDEX - 7)) { GP.st = 2.9; GP.t = 0; CARRY.tx = GUIDEX - 1.2; }
      if (GP.st === 2.9 && arrived(S)) { CARRY.tx = null; GP.st = 3; GP.t = 0; GD.set(3); msfx('mb_pencil', 0.52, GUIDEX, 0.28); touch(S, GUIDEX - 0.3, { busy: 1.4, reach: 1.2 }); } return; }
    if (GP.st === 3) { const [hx, hy] = handAt(S), [gx, gy] = GD.pt('handR'), u = sm(clamp((GP.t - 0.55) / 0.25, 0, 1)); HAND.s.move(pencil, lerp(hx, gx, u), lerp(hy, gy, u), lerp(0.25, -1.4, u)); HAND.s.rot(pencil, lerp(2.4, 0.4, u));
      if (GP.t > 1.1) { GP.st = 4; GP.t = 0; HAND.s.look(pencil, 0); GD.set(8); S.dogPlayT = 1.2; } return; }
    if (GP.st === 4) { if (GP.t > 2.0 && GD.k === 8) GD.set(4); if (GP.t > 3.6 && GD.k === 4) { GD.set(5); notice(S, GUIDEX + 1, 3, 2); S.lookUpT = 2.5; } if (GP.t > 7) { GD.set(0); GP.st = 5; GP.cyc = 0; } return; }
    if (GP.st === 5) { GP.cyc += dt; if (GP.cyc > 6) { GP.cyc = 0; GD.set(GD.k === 0 ? 1 : 0); } }
  });
  W.interact({ x: GUIDEX - 2.3, r: 1.9, hint: 'pick up her pencil', y: g(GUIDEX) + 1.9, z: 0, when: () => GP.st === 2, onAct: (S) => { GP.st = 2.5; touch(S, GUIDEX - 2.3, { busy: 1.1, kneel: 1.0, reach: 0.9 }); later(0.5, () => HAND.s.look(pSh, 0)); later(0.55, () => { GP.st = 2.6; GP.t = 0; }); } });
  W.interact({ x: GUIDEX - 0.9, r: 1.3, hint: 'give it back', y: g(GUIDEX) + 2.1, z: -1, when: () => GP.st === 2.6, onAct: (S) => { GP.st = 2.9; GP.t = 0; CARRY.tx = S.px > GUIDEX - 1.2 ? Math.min(S.px, GUIDEX - 0.6) : GUIDEX - 1.2; S.facing = 1; } });

  // ---------------- the sleepy butterfly: one drops from the bark onto the path, too cold to fly. Lift it back up, and it warms and opens
  const SB = { st: 0, t: 0 };
  const hs = HSLEEP, hb = HBARK, BKY = g(BARKX) + 1.05, BKX = BARKX + 0.25;   // where on the bark it goes back (the trunk's near side, at hand height)
  const showH = (a, on) => { a.al = on ? 1 : 0; a.m.write(a); };
  W.ticks.push((S, dt) => {
    SB.t += dt; const a = hs;
    if (SB.st === 0) { if (S.px > SLEEPX - 8.4) { SB.st = 0.5; SB.t = 0; notice(S, BARKX - 0.6, 2.5, 2); } return; }
    if (SB.st === 0.5) { if (SB.t > 2.1) { SB.st = 1; SB.t = 0; msfx('mb_flutter', 0.4, SLEEPX, 0.12); a.x = BARKX - 0.45; a.y = g(BARKX) + 2.9; a.z = 0.35; a.fx = 0; a.fy = -1; a.fz = 0; a.ux = 1; a.uy = 0; a.uz = 0; a.a0 = 1.45; a.amp = 0.1; a.fq = 0; a.br = 2.1; a.span = 0.34; showH(a, true); sfx('mb_flutter', { g: 0.45 }); } return; }
    if (SB.st === 1) {   // it tumbles down like a dry leaf, a flutter or two on the way
      const u = clamp(SB.t / 2.2, 0, 1), x = lerp(BARKX - 0.45, SLEEPX, sm(u)) + sin(SB.t * 4.2) * 0.25 * (1 - u), y = lerp(g(BARKX) + 2.9, g(SLEEPX) + 0.09, u);
      a.x = x; a.y = y; a.ph = (a.ph + dt * 3.5) % 1; a.a0 = 1.1 + 0.3 * u; a.amp = 0.45 * (1 - u); a.fx = sin(SB.t * 5) * 0.6; a.fy = -0.8; a.fz = 0.2; a.ux = cos(SB.t * 5); a.uy = 0.3; a.uz = 0.2; a.m.write(a);
      if (u >= 1) { SB.st = 2; SB.t = 0; a.br = 1.55; a.z = -0.15; a.fx = 1; a.fy = 0.12; a.fz = 0; a.ux = 0; a.uy = 0.6; a.uz = 0.8; a.a0 = 0.75; a.amp = 0.02; a.y = g(SLEEPX) + 0.09; a.m.write(a); } return; }
    if (SB.st === 2) {   // on the path, wings folded, now and then a weak flick
      a.ph = (a.ph + dt * 0.9) % 1; a.amp = SB.t % 3.1 < 0.4 ? 0.22 : 0.02; a.a0 = 0.75; a.m.write(a);
      if (SB.t > 13 || S.px > SLEEPX + 5.5) { SB.st = 2.8; SB.t = 0; } return; }
    if (SB.st === 2.8 || SB.st === 4.8) {   // warmed (by itself, or in the hand): it flutters up onto the bark on its own
      const x0 = SB.st === 2.8 ? SLEEPX : a.x, y0 = SB.st === 2.8 ? g(SLEEPX) + 0.09 : a.y, u = clamp(SB.t / 1.6, 0, 1);
      if (SB.t < dt * 1.5) { SB.fx0 = x0; SB.fy0 = y0; msfx('mb_flutter', 0.45, SLEEPX, 0.45); }
      a.x = lerp(SB.fx0, BKX, sm(u)) + sin(u * Math.PI * 3) * 0.12; a.y = lerp(SB.fy0, BKY, sm(u)) + sin(u * Math.PI) * 0.5; a.ph = (a.ph + dt * 6) % 1; a.a0 = 0.6; a.amp = 0.7 * (1 - u * 0.5); a.fx = 0.7; a.fy = 0.7; a.fz = 0; a.ux = 0; a.uy = 1; a.uz = 0; a.m.write(a);
      if (u >= 1) { SB.st = 5; SB.t = 0; } return; }
    if (SB.st === 2.9 && arrived(S)) { CARRY.tx = null; SB.st = 3; SB.t = 0; S.facing = 1; msfx('mb_flutter', 0.5, BARKX, 0.26); touch(S, BKX, { busy: 1.6, reach: 1.5 }); notice(S, BKX, 4, 1.5); }
    if (SB.st === 2.6 || SB.st === 2.9) { const [hx, hy] = handAt(S); a.x = hx; a.y = hy + 0.04; a.fx = 0; a.fy = 1; a.fz = 0; a.ux = 0; a.uy = 0; a.uz = 1; a.a0 = 1.3; a.amp = 0.15; a.ph = (a.ph + dt * 0.5) % 1; a.m.write(a);
      if (SB.st === 2.6 && (S.px > SLEEPX + 5 || S.px < SLEEPX - 6)) { SB.st = 4.8; SB.t = 0; } return; }
    if (SB.st === 3) {   // from the hand to the bark
      const [hx, hy] = handAt(S), u = sm(clamp((SB.t - 0.45) / 0.8, 0, 1)); a.x = lerp(hx, BKX, u); a.y = lerp(hy + 0.04, BKY, u); a.a0 = 1.3; a.amp = 0.12; a.m.write(a);
      if (SB.t > 1.3) { SB.st = 5; SB.t = 0; S.dogPlayT = 1.2; } return; }
    if (SB.st === 5) {   // on the bark: handed to its second self (drawn behind the pair), it climbs a little and slowly opens its wings in the light
      if (SB.t < dt * 1.5) {
        // the bark self sits deeper (z -1.95): place it where the hand one SHOWS, so it does not jump up off the fingers
        const c = cam(), kz = (c.z + 1.95) / Math.max(0.5, c.z - a.z); hb.x = c.x + (a.x - c.x) * kz; hb.y = c.y + (a.y - c.y) * kz; SB.hy0 = hb.y; hb.z = -1.95; hb.fx = 0; hb.fy = 1; hb.fz = 0; hb.ux = 0; hb.uy = 0; hb.uz = 1; hb.a0 = 1.3; hb.amp = 0.12; hb.fq = 0; hb.ph = a.ph; hb.v = a.v; hb.span = a.span; showH(hb, true); showH(a, false); }
      const u = clamp(SB.t / 3, 0, 1); hb.y = lerp(SB.hy0, SB.hy0 + 0.14, sm(clamp(SB.t / 2, 0, 1))); hb.ph = (hb.ph + dt * 0.12) % 1; hb.a0 = lerp(1.3, 0.45, sm(u)); hb.amp = lerp(0.12, 0.38, sm(u)); hb.br = 1.6; hb.m.write(hb);
      if (SB.t > 3.2) { SB.st = 6; SB.t = 0; hb.fq = 0.14; setRest(hb, T, 0.45, 0.38, 0.14); hb.m.write(hb); } }
  });
  W.interact({ x: SLEEPX - 0.55, r: 1.3, hint: 'pick it up gently', y: g(SLEEPX) + 1.6, z: 0, when: () => SB.st === 2, onAct: (S) => { SB.st = 2.5; touch(S, SLEEPX, { busy: 1.6, kneel: 1.6, reach: 1.3 }); if (abs(S.px - SLEEPX) < 0.45) S.px = SLEEPX - 0.45 * (S.facing || 1); later(0.85, () => { SB.st = 2.6; SB.t = 0; sfx('mb_flutter', { g: 0.25 }); }); } });
  W.interact({ x: BKX - 0.75, r: 1.3, hint: 'lift it back onto the bark', y: g(BARKX) + 2.3, z: -1, when: () => SB.st === 2.6, onAct: (S) => { SB.st = 2.9; SB.t = 0; CARRY.tx = S.px > BKX - 0.45 ? Math.min(S.px, BKX - 0.2) : BKX - 0.45; S.facing = 1; } });

  // ---------------- the girl's drawing: a gust takes it off her lap down the path. Bring it back, and she shows it to Moss
  const DR = { st: 0, t: 0 };
  W.ticks.push((S, dt) => {
    DR.t += dt;
    if (DR.st === 0) { if (S.px > GIRLX - 8.5) { DR.st = 1; DR.t = 0; gust(); GL.set(1); msfx('mb_paper', 0.45, GIRLX); const [px, py] = GL.pt(0.62, 0.78); DR.x0 = px; DR.y0 = py; HAND.s.frame(paper, F('dr1'), false); HAND.s.look(paper, 1); notice(S, GIRLX, 2.5, 2); } return; }
    if (DR.st === 1) {   // it flies, flips over and over, and slides to a stop on the path
      const u = clamp(DR.t / 2.1, 0, 1), x = lerp(DR.x0, GIRLX - 4.2, sm(u)), y = lerp(DR.y0, g(GIRLX - 4.2) + 0.05, u) + sin(u * Math.PI) * 0.9, z = lerp(-1.25, 0.3, u);
      HAND.s.move(paper, x, y, z); HAND.s.rot(paper, sin(DR.t * 6) * 0.9 * (1 - u)); HAND.s.size(paper, 0.44, 0.25 * (0.4 + 0.6 * abs(cos(DR.t * 5))) * (1 - u) + 0.1 * u);
      if (u >= 1) { DR.st = 2; DR.t = 0; HAND.s.rot(paper, 0.03); HAND.s.size(paper, 0.44, 0.1); HAND.s.move(paper, GIRLX - 4.2, g(GIRLX - 4.2) + 0.03, 0.3); HAND.s.move(dSh, GIRLX - 4.2, g(GIRLX - 4.2) + 0.01, 0.29); HAND.s.look(dSh, 0.5); GL.set(1); } return; }
    if (DR.st === 2) {
      if (DR.t > 12 || S.px > GIRLX + 4) { DR.st = 2.8; DR.t = 0; gust(); msfx('mb_paper', 0.45, GIRLX); } return; }
    if (DR.st === 2.8) {   // left lying: the next gust carries it back up the path and she catches it
      const [px, py] = GL.pt(0.6, 0.7), u = clamp(DR.t / 1.8, 0, 1); HAND.s.move(paper, lerp(GIRLX - 4.2, px, sm(u)), lerp(g(GIRLX - 4.2) + 0.05, py, u) + sin(u * Math.PI) * 0.8, lerp(0.3, -1.25, u)); HAND.s.rot(paper, sin(DR.t * 6) * 0.8 * (1 - u));
      if (u >= 1) { DR.st = 4; DR.t = 1.5; HAND.s.look(paper, 0); GL.set(4, { rise: 0.25 }); } return; }
    if (DR.st === 2.6 || DR.st === 2.9) { HAND.s.look(dSh, 0); const [hx, hy] = handAt(S); HAND.s.move(paper, hx + 0.05 * S.facing, hy + 0.02, 0.25); HAND.s.rot(paper, 0.2); HAND.s.size(paper, 0.34, 0.34 / asp('dr1')); HAND.s.look(paper, 1, 0.62);
      if (DR.st === 2.6 && (S.px > GIRLX + 4 || S.px < GIRLX - 8)) { DR.st = 2.9; DR.t = 0; CARRY.tx = GIRLX - 1.5; }
      if (DR.st === 2.9 && arrived(S)) { CARRY.tx = null; DR.st = 3; DR.t = 0; msfx('mb_paper', 0.5, GIRLX, 0.25); touch(S, GIRLX - 0.3, { busy: 1.4, reach: 1.2, kneel: 1.2 }); } return; }

    if (DR.st === 3) { const [hx, hy] = handAt(S), [gx, gy] = GL.pt(0.6, 0.55), u = sm(clamp((DR.t - 0.55) / 0.25, 0, 1)); HAND.s.look(paper, 1, lerp(0.62, 1, u)); HAND.s.move(paper, lerp(hx, gx, u), lerp(hy, gy, u), lerp(0.25, -1.2, u));
      if (DR.t > 1.1) { DR.st = 4; DR.t = 0; HAND.s.look(paper, 0); GL.set(2, { rise: 0.3 }); if (!D.mode) { D.mode = 'girl'; D.t = 0; } } return; }
    if (CARRY.tx !== null && DR.st >= 4 && DR.st < 6 && arrived(S)) { CARRY.tx = null; S.facing = 1; }
    if (DR.st === 4) {   // up on her feet: she holds it up for Moss to see (a dog with a butterfly on his nose), crouches to him, hugs her drawing, waves
      if (DR.t > 2.6 && GL.k === 2) GL.set(3); if (DR.t > 5.4 && GL.k === 3) GL.set(4); if (DR.t > 7.5 && GL.k === 4) { GL.set(5); DR.st = 5; DR.t = 0; } return; }
    if (DR.st === 5) { if (S.px > GIRLX + 9 || S.px < GIRLX - 12) { GL.set(4); DR.st = 6; } }
  });
  W.interact({ x: GIRLX - 4.2, r: 1.8, hint: 'pick up her drawing', y: g(GIRLX) + 1.8, z: 0, when: () => DR.st === 2, onAct: (S) => { DR.st = 2.5; touch(S, GIRLX - 4.2, { busy: 1.1, kneel: 1.0, reach: 0.9 }); later(0.5, () => HAND.s.look(dSh, 0)); later(0.55, () => { DR.st = 2.6; DR.t = 0; }); } });
  W.interact({ x: GIRLX - 1.6, r: 1.4, hint: 'give it back', y: g(GIRLX) + 2.0, z: -1, when: () => DR.st === 2.6, onAct: (S) => { DR.st = 2.9; DR.t = 0; CARRY.tx = S.px > GIRLX - 1.5 ? Math.min(S.px, GIRLX - 0.8) : GIRLX - 1.5; S.facing = 1; } });

  // ---------------- the sunrise in the clearing: the camera pulls back, the pair look up; Moss holds still for one to land on his nose
  const NS = { st: 0, t: 0 };
  W.speedK = (S) => (SR.t >= 0 && SR.t < 14 && S.px < CLRX + 10 ? 0.42 : 1);
  W.ticks.push((S, dt) => {
    // after the swirl the camera stays a little closer while the pair are in the clearing (fully wide, the frame went empty)
    const on = SR.t >= 0 && abs(S.px - CLRX) < 14; spring(SIG, 'k', on ? sstep(3.8, 7.5, SR.t) * (1 - 0.45 * sstep(24, 28, SR.t)) * (1 - ROO.k) : 0, on ? 1.2 : 0.9, Math.min(dt, 0.05)); if (SIG.k < 0.002 && !on) { SIG.k = 0; SIG.kv = 0; }
    // the pair centred in the swirl (a phone frame would otherwise cut them at its edge)
    if (SIG.k > 0.05) { const lm = ASPV.v < 1 ? 0.75 : 1.5; S.lead = lerp(S.lead, clamp((S.dog.x - S.px) * 0.5 + 0.2, -lm, lm), ease(dt, 1.6 * SIG.k)); }
    W.camIn = SR.t > 4.5 && SR.t < 20 && !(S.busy > 0) && abs(S.px - CLRX) < 16 ? { lookUp: true } : null;
    if (SR.t > 9.5 && SR.t < 30 && !NS.said && abs(S.px - CLRX) < 22) { NS.said = true; NS.saidT = SR.t; say('Then the sun reached the trees, and the whole mountain took off.', 8); }
  });
  W.keep({ dispose: () => { W.camIn = null; W.dogIn = null; document.body.classList.remove('capshade'); if (S0) S0.capTop = false; } });
  W.ticks.push((S, dt) => {
    const el = document.getElementById('story'), on = el && el.style.opacity === '1' && S.storyT > -20; CAPON.v = !!on;
    // the sunrise lines go to the top of the frame on a dark backing (the swirl and the bright path would swallow them at the bottom)
    if (!on) CAP.long = false;
    // a caption that would need the camera to drop more than ~1.2 m goes to the top band on its dark backing instead (as at sunrise)
    // (owner rule) every caption at the top on its dark backing, never over the pair
    const atTop = !S.ending; if (atTop !== !!CAP.top) { CAP.top = atTop; S.capTop = atTop; document.body.classList.toggle('capshade', atTop); }
    if (on && NS.saidT !== undefined && SR.t > NS.saidT + 11 && el.textContent.startsWith('Then the sun')) { el.style.opacity = 0; S.storyT = -99; NS.saidT = undefined; }
    if (!on || CAP.top) { CAP.k = lerp(CAP.k, 0, ease(dt, 0.45)); return; }
    const top = 1 - el.getBoundingClientRect().top / Math.max(1, window.innerHeight), c = W.gfx.cam, visH = 2 * Math.max(1, c.position.z) * Math.tan(c.fov * Math.PI / 360);
    const feet = Math.min(W.gfx.project(S.px, S.py, 0)[1], W.gfx.project(S.dog.x, S.dog.y, S.dog.z || 0)[1]), err = top + 0.03 - feet;
    if (err > 0 && CAP.k + err * visH > 1.25) CAP.long = true;
    CAP.k = clamp(CAP.k + (err > 0 ? err * visH * ease(dt, CAP.k < 0.05 ? 4 : 2.2) : err * visH * ease(dt, 0.25)), 0, 1.2);
  });
  const HEADS = [BY, CPL, MW2, OM2, PHO];
  const NOSEZ = () => { const d = S0.dog, m = W.dog && W.dog.mouth ? W.dog.mouth : [0.42, 0.45], th = ((W.dog && W.dog.toCamK) || 0) * 0.95; return (d.z || 0) + 0.13 + (m[0] + 0.05) * Math.sin(th); };
  const NOSE = () => { const d = S0.dog, m = W.dog && W.dog.mouth ? W.dog.mouth : [0.42, 0.45], cy = Math.cos(((W.dog && W.dog.toCamK) || 0) * 0.95); return [d.x + (m[0] + 0.05) * cy * d.facing, d.y + m[1] + 0.07]; };
  W.ticks.push((S, dt) => {
    const nw = NS.st >= 1 && NS.st <= 3 && !(NS.st === 3 && (NS.t > 1.6 || NS.walkOn)) ? 1 : 0; spring(NSC, 'k', nw, nw ? 1.1 : 0.8, Math.min(dt, 0.05)); if (NSC.k < 0.002 && !nw) { NSC.k = 0; NSC.kv = 0; }
    if (NSC.k > 0.01) { const lm = ASPV.v < 1 ? 0.9 : 2.2; S.lead = lerp(S.lead, clamp((S.dog.x - S.px) * (ASPV.v < 1 ? 0.5 : 0.7) + 0.15 * S.dog.facing, -lm, lm), ease(dt, 2.5 * NSC.k)); }
    // a clear window round Moss's head for as long as the swirl is near him (his reaction always shows), widest while one comes down onto his nose
    ASPV.v = W.gfx.cam.aspect; HSC.n = 0;
    if (CL.on && CL.t < 32) { const beat = NS.st >= 1 && NS.st <= 2, c0 = W.gfx.project(S.px, S.py + 1.45, 0), c1 = W.gfx.project(S.dog.x + 0.15 * S.dog.facing, S.dog.y + 0.55, S.dog.z || 0);
      HSC.h[0][0] = c0[0]; HSC.h[0][1] = c0[1]; HSC.h[0][2] = 0.2; HSC.h[0][3] = 0.7; HSC.h[1][0] = c1[0]; HSC.h[1][1] = c1[1]; HSC.h[1][2] = beat ? 0.3 : 0.22; HSC.h[1][3] = 1; HSC.n = 2;
      if (beat) { const c2 = W.gfx.project(S.dog.x, S.dog.y + 0.25, S.dog.z || 0); HSC.h[2][0] = c2[0]; HSC.h[2][1] = c2[1]; HSC.h[2][2] = 0.3; HSC.h[2][3] = 1; HSC.n = 3; }
      // and the camper's whole body (a tall window from boots to shoulders), so the near band never wipes across them as they walk on
      { const c3 = W.gfx.project(S.px, S.py + 0.75, 0), h = HSC.h[HSC.n]; h[0] = c3[0]; h[1] = c3[1]; h[2] = 0.2; h[3] = 0.42; HSC.n++; }
      for (const f of HEADS) if (HSC.n < 8 && abs(f.x - S.px) < 12) { const ph = f === PHO, q = f.pt(ph ? 0.62 : 0.5, ph ? 0.12 : 0.1), c = W.gfx.project(q[0], q[1], -1.6), h = HSC.h[HSC.n++]; h[0] = c[0]; h[1] = c[1]; h[2] = ph ? 0.19 : 0.13; h[3] = 1; } }
    // after the swirl: the meadow people's faces stay clear of the soft near fliers too (one parked over the boy's head hid his face)
    else if (CL.on && S.px > CLRX - 4) { for (const f of HEADS) if (HSC.n < 8 && abs(f.x - S.px) < 12) { const ph = f === PHO, q = f.pt(ph ? 0.62 : 0.5, ph ? 0.12 : 0.1), c = W.gfx.project(q[0], q[1], -1.6), h = HSC.h[HSC.n++]; h[0] = c[0]; h[1] = c[1]; h[2] = ph ? 0.19 : 0.13; h[3] = 1; } }
    W.dogIn = NS.st >= 1 && NS.st <= 2 ? { toCam: 0.62 } : null; PB.s.move(MBLOB, S.dog.x + 0.15 * S.dog.facing, S.dog.y + 0.55); PB.s.look(MBLOB, ASPV.v < 1 && NS.st >= 1 && NS.st <= 2 ? 0.3 * NSC.k : 0);
    NSR.on = (NS.st >= 1 && NS.st <= 2) || (CL.on && CL.t < 30 && abs(S.dog.x - S.px) < 4); if (NSR.on) { const d = S.dog; NSR.x = d.x + 0.25 * d.facing; NSR.y = d.y + 0.55; NSR.r2 = lerp(NSR.r2 || 1.5, NS.st >= 1 && NS.st <= 2 ? (ASPV.v < 1 ? 6.0 : 4.0) : 1.5, ease(dt, NS.st >= 1 && NS.st <= 2 ? 3 : 0.5)); }
    NS.t += dt * (NS.walkOn && NS.st === 1 ? 5 : 1); const a = HNOSE;
    // the walker walking on: the butterfly lifts off early (a sneeze) and Moss trots after them, never left sitting behind
    if ((NS.walkOn && NS.st === 2 && NS.t > 0.45) || ((NS.st === 1 || NS.st === 2) && abs(S.px - S.dog.x) > 3.2)) { msfx('mb_sneeze', 0.75, undefined, 0.4); NS.t = NS.st === 2 ? 0 : 0.2; NS.st = 3; }
    if (NS.st === 0 && SR.t > 10.5 && SR.t < 13 && abs(S.px - CLRX) < 14 && abs(S.dog.x - S.px) < 2.5) { NS.st = 1; NS.t = 0; NS.fl = false; NS.hs = undefined; NS.walkOn = false; NS.auto = true; notice(S, S.dog.x, 3, 0); }   // nobody asked him: he goes still by himself, watching
    if (NS.st === 1) {   // Moss sits stock-still; one comes down out of the cloud
      if (NS.t < dt * 1.5) { const [nx, ny] = NOSE(); a.x = nx + 3; a.y = ny + 2.2; a.z = 0.3; a.vx = -1.2; a.vy = -0.5; a.vz = 0; a.fx = -1; a.fy = 0; a.fz = 0; a.ux = 0; a.uy = 1; a.uz = 0; a.ph = 0; a.fq = 0; a.amp = 0.75; a.a0 = 0.5; showH(a, true); }
      const [nx, ny] = NOSE(), u = clamp((NS.t - 0.6) / 2.6, 0, 1), k = sm(u);
      const tx = lerp(nx + 3, nx, k) + sin(NS.t * 3.1) * 0.35 * (1 - k), ty = lerp(ny + 2.2, ny, k) + sin(NS.t * 4.3) * 0.25 * (1 - k);
      a.vx = (tx - a.x) / Math.max(dt, 1e-3); a.vy = (ty - a.y) / Math.max(dt, 1e-3); a.x = tx; a.y = ty; a.z = lerp(0.3, NOSEZ(), k); orient(a, dt, 6); a.ph = (a.ph + dt * (6 - 4 * k)) % 1; a.amp = lerp(0.75, 0.35, k); a.a0 = lerp(0.5, 0.9, k); a.m.write(a);
      if (NS.t > 0.8 && NS.t < 0.9 && !NS.fl) { NS.fl = true; msfx('mb_flutter', 0.55); }
      if (u >= 1) { NS.st = 2; NS.t = 0; } }
    else if (NS.st === 2) {   // on his nose, facing out along it, wings slowly opening and closing; he goes cross-eyed at it, then the tail can't help it
      const [nx, ny] = NOSE(); a.x = nx - 0.035 * S.dog.facing; a.y = ny + 0.05; a.z = NOSEZ(); a.fx = S.dog.facing * 0.35; a.fy = 0.94; a.fz = 0; a.ux = 0; a.uy = 0.12; a.uz = 1; a.ph = (a.ph + dt * 0.22) % 1; a.a0 = 0.32; a.amp = 0.24; a.m.write(a);
      if (NS.t > 4.2) { NS.st = 3; NS.t = 0; msfx('mb_sneeze', 0.8, undefined, 0.4); } }
    else if (NS.st === 3) {   // a sneeze, and it is off, up into the light
      if (NS.t < 0.2) { const [nx, ny] = NOSE(); a.x = nx; a.y = ny; }
      else { a.vx = lerp(a.vx, 0.8, ease(dt, 3)); a.vy = lerp(a.vy, 1.4, ease(dt, 3)); a.x += a.vx * dt; a.y += a.vy * dt; orient(a, dt, 6); a.ph = (a.ph + dt * 7) % 1; a.a0 = 0.5; a.amp = 0.8; }
      a.m.write(a); if (NS.t > 5) { NS.st = 4; showH(a, false); } }
  });
  W.interact({ x: () => (S0 ? S0.px : CLRX), r: 99, hint: 'hold still, Moss', y: g(CLRX) + 2.2, z: 0, when: (S) => NS.st === 0 && SR.t > 22 && SR.t < 70 && abs(S.px - CLRX) < 14, onAct: (S) => { NS.st = 1; NS.t = 0; NS.fl = false; NS.hs = undefined; NS.walkOn = false; S.busy = 0.6; S.busyX = S.px; notice(S, S.dog.x, 3, 0); } });

  // ---------------- the muddy puddle at the top: butterflies drinking in the sun; Moss trots in for a drink and they flutter up and settle again
  const PUD = []; for (let i = 0; i < 22; i++) { const cl = i < 9 ? [-0.45, 0.1, 0.55][i % 3] + (R() - 0.5) * 0.25 : (R() - 0.5) * 1.8, a = mkAgent('A', PUDX + cl, g(PUDX) + 0.01 + R() * 0.07, -0.9 + (R() - 0.5) * 0.5, { face: R() < 0.5 ? 'out' : 'side', span: 0.26 }); a.fx = (R() - 0.5) * 1.2; a.fy = 0.35; a.fz = 0.6; const n = Math.hypot(a.fx, a.fy, a.fz); a.fx /= n; a.fy /= n; a.fz /= n; a.ux = 0; a.uy = 1; a.uz = 0; a.puddle = true; a.hx = a.x; a.hy = a.y; a.hz = a.z; setRest(a, 0, 0.7 + R() * 0.3, 0.5, 0.15 + R() * 0.2); a.m.write(a); PUD.push(a); }
  const PD = { st: 0, t: 0 };
  W.ticks.push((S, dt) => {
    PD.t += dt;
    if (PD.st === 0 && abs(S.dog.x - PUDX) < 0.9) { PD.st = 1; PD.t = 0; msfx('mb_flutter', 0.65, PUDX, 0.5); for (const a of PUD) { a.st = 1; a.mode = 'puddle'; a.t = 0; a.vx = (R() - 0.5) * 1.5; a.vy = 1 + R(); a.vz = 0; a.ph = R(); a.fq = 0; a.amp = 0.75; a.a0 = 0.5; a.ht = 0.35 + R() * 1.9; a.wx = R() * 9; a.ws = 0.6 + R() * 0.9; a.cx = PUDX + (R() - 0.5) * 2.6; } }
    if (PD.st === 1) {   // up and round, then back down to the mud as he moves on
      const back = PD.t > 4 && abs(S.dog.x - PUDX) > 1.6;
      for (const a of PUD) { if (a.st !== 1) continue; a.t += dt;
        if (!back) {
          // each its own height (0.35-2.25 m) and drift, so they rise as a loose burst, never a line at one height; clear of the walker's face
          let ty = g(PUDX) + a.ht + sin(a.t * a.ws + a.wx) * 0.35; const hx = a.x - S.px, hy = ty - (S.py + 1.5); if (abs(hx) < 0.45 && abs(hy) < 0.35) ty += hy >= 0 ? 0.45 : -0.45;
          a.vx = lerp(a.vx, (a.cx - a.x) * 0.6 + sin(a.t * (0.9 + a.ws) + a.wx) * 1.1, ease(dt, 2)); a.vy = lerp(a.vy, (ty - a.y) * 1.3, ease(dt, 2.5)); }
        else { a.vx = (a.hx - a.x) * 1.6; a.vy = (a.hy - a.y) * 1.6 + (abs(a.hx - a.x) > 0.2 ? 0.4 : 0); }
        a.x += a.vx * dt; a.y += a.vy * dt; a.z = lerp(a.z, a.hz, ease(dt, 2)); orient(a, dt, 6); flap(a, dt, false);
        if (back && Math.hypot(a.hx - a.x, a.hy - a.y) < 0.03) { a.st = 0; a.x = a.hx; a.y = a.hy; a.bob = 0; a.fx = (R() - 0.5) * 1.2; a.fy = 0.35; a.fz = 0.6; const n = Math.hypot(a.fx, a.fy, a.fz); a.fx /= n; a.fy /= n; a.fz /= n; a.ux = 0; a.uy = 1; a.uz = 0; a.fq = 0.2; a.a0 = 0.8; a.amp = 0.45; a.ph = R(); }
        a.m.write(a); }
      if (PUD.every((a) => a.st === 0)) { PD.st = 2; PD.t = 0; } }
    if (PD.st === 2 && PD.t > 6 && abs(S.dog.x - PUDX) > 3) PD.st = 0;
  });

  // ---------------- Moss for the moments (he never waits long: the walker leaving lets him go)
  W.dogCtl = (S, d, dt) => {
    if (!D.mode) {
      if (GP.st === 1 || (GP.st >= 2 && GP.st < 3 && abs(S.px - GUIDEX) < 6)) { D.mode = 'pencil'; D.t = 0; }
      else if (SB.st >= 1 && SB.st < 3 && abs(S.px - SLEEPX) < 6) { D.mode = 'sleepy'; D.t = 0; }
      else if (DR.st >= 2.5 && DR.st < 5 && abs(S.px - GIRLX) < 9) { D.mode = 'girl'; D.t = 0; }
      else if (ROOST.started && (ROOST.hold || SR.t < 6.4)) { D.mode = 'roost'; D.t = 0; }
      else if (NS.st >= 1 && NS.st <= 3) { D.mode = 'nose'; D.t = 0; }
      else if (PD.st === 0 && abs(S.px - PUDX) < 5 && S.px < PUDX + 1 && SR.t > 0) { D.mode = 'puddle'; D.t = 0; }
      else if (SR.t > 4.5 && SR.t < 15 && abs(S.px - CLRX) < 14) { D.mode = 'watch'; D.t = 0; }
    }
    if (!D.mode) return false;
    D.t += dt;
    if (D.mode !== 'nose' && D.mode !== 'roost' && abs(S.px - d.x) > 4.5 && D.t > 0.6) { D.mode = null; return false; }
    d.sniff = false; d.lie = false; d.alert = false; d.pant = false; d.lookBack = false; d.sit = false; d.y = g(d.x);
    if (D.mode === 'pencil') { const at = mv(d, GP.st >= 2.9 ? (ASPV.v < 1 ? GUIDEX - 1.7 : GUIDEX - 2.1) : GUIDEX - 3.0, dt, 2.6); d.z = lerp(d.z, -0.6, ease(dt, 3)); if (at) { d.facing = 1; d.sit = D.t > 1; d.alert = GP.st === 1; } d.wag = GP.st >= 4 ? 1 : 0.5; if (GP.st >= 5 || D.t > 18) { D.mode = null; return false; } return true; }
    if (D.mode === 'sleepy') {   // nose down to it, very gently, never on top of it
      const carry = SB.st >= 2.5, on = SB.st >= 6 && (S.vel > 0.3 || D.go > 0), at = on ? false : mv(d, carry ? BKX + 0.95 : SLEEPX + 1.45, dt, 2.2); d.z = lerp(d.z, carry ? -0.85 : -0.6, ease(dt, 3)); if (at) { d.facing = -1; d.sniff = SB.st === 2 && D.t % 4 < 2.2; d.sit = !d.sniff; } d.wag = 0.35;
      // (he stays parked past the bark, watching, until the butterfly has opened on it: never trotting back across the walker)
      if (on) { D.go = (D.go || 0) + dt; mv(d, S.px + 1.6, dt, 4.2); d.sit = false; d.sniff = false; d.facing = 1; d.z = lerp(d.z, -0.6, ease(dt, 3)); if (D.go > 2.5 && d.x - S.px > 1.2) { D.go = 0; D.mode = null; S.dogPlayT = 0; d.mode = 'heel'; d.timer = 6; return false; } return true; }
      if (D.t > 40) { D.mode = null; S.dogPlayT = 0; return false; } return true; }
    if (D.mode === 'girl') { const pay = DR.st >= 4, carry = DR.st >= 2.5; const at = mv(d, pay || carry ? GIRLX - 0.95 : GIRLX - 2.15, dt, 2.6); d.z = lerp(d.z, pay || carry ? 0.4 : -0.6, ease(dt, 3)); if (at) { d.facing = 1; d.sit = GL.k !== 3; d.sniff = GL.k === 3; } d.wag = 1; if (DR.st >= 5 || D.t > 11) { D.mode = null; return false; } return true; }
    if (D.mode === 'roost') {   // (owner playtest) he trots on ahead to a spot below the roost and sits there, looking up at it, and stays put until the walk resumes
      const tx = RTX - 2.4, at = D.sat || mv(d, tx, dt, 3.2); d.z = lerp(d.z, 0.45, ease(dt, 4));
      if (at) { D.sat = true; d.speed=(window.__nexoraSpeedMul?__nexoraSpeedMul(0):(0)); d.animSpeed=(window.__nexoraSpeedMul?__nexoraSpeedMul(0):(0)); d.facing = 1; d.sit = true; d.alert = true; d.wag = 0.25; } else d.wag = 0.8;
      if (!ROOST.hold && SR.t > 6.4) { D.mode = null; D.sat = false; return false; } return true; }
    if (D.mode === 'watch') {   // the cloud: sitting beside the walker, head up, turning to follow them (sitting only while the walker stands: never pushed along sitting)
      const side = d.x < S.px ? -1 : 1, at = mv(d, S.px + side * 1.1, dt, 2.4) && abs(S.vel) < 0.08; if (at) { d.facing = -side * (sin(T * 0.4) > 0.6 ? -1 : 1); d.sit = true; d.alert = true; } d.wag = 0.6;
      if (S.lookX === undefined || !(S.lookT > 0)) { S.lookX = S.px + 4 * sin(T * 0.5); S.lookT = 0.6; }
      if (SR.t > 15 || NS.st >= 1) { D.mode = null; return false; } return true; }
    if (D.mode === 'nose') {   // stock-still, sitting, his head turned to the butterfly; then the sneeze
      if (D.t < dt * 1.5) { D.face = S.facing || 1; D.tx = S.px + 1.35 * D.face; }
      const at = mv(d, D.tx, dt, 2); d.z = lerp(d.z, 0.35, ease(dt, 3)); if (at) d.facing = D.face; d.sit = at; d.wag = NS.st === 2 && NS.t > 2.2 ? 0.7 : 0.02; d.alert = NS.st === 1;
      if (NS.st === 3 && NS.t < 0.15) d.bark = true;
      // the walker walking on: up from the sneeze, he trots ahead in the near lane, clear of the walker's path, then heels as usual
      if (NS.walkOn && NS.st === 3) { D.tx = S.px + (ASPV.v < 1 ? 1.3 : 2.4) * D.face; d.sit = false; mv(d, D.tx, dt, 3.6); d.z = lerp(d.z, 0.55, ease(dt, 5)); d.facing = D.face; if (NS.t > 1.3) { D.mode = null; S.dogPlayT = 0; d.mode = 'heel'; d.timer = 6; return false; } return true; }
      if (NS.st >= 4 || (NS.st === 3 && NS.t > 2.5)) { D.mode = null; S.dogPlayT = 1.4; return false; } return true; }
    if (D.mode === 'puddle') { const at = mv(d, PUDX, dt, 3.2); d.z = lerp(d.z, -0.9, ease(dt, 2.5)); if (at) { d.facing = 1; d.sniff = true; } d.wag = 0.8; if (D.t > 4.5) { D.mode = null; d.mode = 'heel'; d.timer = 2; return false; } return true; }
    D.mode = null; return false;
  };
  // Moss passes the walker clearly in front of him or clearly behind him, never through his legs
  { let side = 0; W.ticks.push((S, dt) => { const d = S.dog, ax = abs(d.x - S.px), want = sstep(1.7, 0.75, ax); if (S.pet > 0 || d.mode === 'pet' || S.sitting || ax > 1.9 || D.mode === 'puddle' || D.mode === 'pencil' || D.mode === 'sleepy' || D.mode === 'girl' || D.mode === 'roost') { side = 0; return; }
      if (!side) side = d.z > 0.12 ? 1 : -1; const zt = side > 0 ? 0.53 : -0.85, z0 = side > 0 ? Math.max(d.z, zt * want) : Math.min(d.z, zt * want); d.z += clamp(z0 - d.z, -3 * dt, 3 * dt); }); }
  // ---------------- the camera draws in while a moment plays
  W.ticks.push((S, dt) => {
    const on = (GP.st >= 0.5 && GP.st < 5 && abs(S.px - GUIDEX) < 9.5) || (SB.st >= 0.5 && (SB.st < 6 || SB.t < 4) && abs(S.px - SLEEPX) < 9) || (DR.st >= 1 && DR.st < 5 && abs(S.px - GIRLX) < 9);
    MOM.want = on ? 1 : 0; spring(MOM, 'k', MOM.want, on ? 1.5 : 1.1, Math.min(dt, 0.05)); if (MOM.k < 0.002 && !on) { MOM.k = 0; MOM.kv = 0; }
    // a tall phone frame is narrow: frame the whole group of the beat (Moss with the guide at the hand-back, the girl at her payoff)
    if (ASPV.v < 1 && GP.st >= 2.9 && GP.st < 5 && abs(S.px - GUIDEX) < 6) S.lead = lerp(S.lead, clamp((S.dog.x + GUIDEX) / 2 - S.px, -2, 2), ease(dt, 3));
    if (ASPV.v < 1 && DR.st >= 3 && DR.st < 6 && abs(S.px - GIRLX) < 6) S.lead = lerp(S.lead, clamp((Math.min(S.px, S.dog.x) + GIRLX + 0.3) / 2 - S.px, -2, 2.4), ease(dt, 3));
    if (on && GP.st >= 0.5 && GP.st < 2.5) S.lead = lerp(S.lead, clamp(GUIDEX - 1.6 - S.px, -3.5, 3.5), ease(dt, 3));
    const bark = SB.st >= 3 && (SB.st < 6 || SB.t < 4) && abs(S.px - SLEEPX) < 9; MOM.zoom = bark ? 0.4 : MOM.base;
    if (bark) S.lead = lerp(S.lead, clamp(BKX - 0.2 - S.px, -2.5, 2.5), ease(dt, 2.5));
    else if (on && SB.st >= 0.5 && SB.st < 6) S.lead = lerp(S.lead, clamp(SLEEPX + 0.8 - S.px, -2.5, 2.5), ease(dt, 3));
    if (on && ASPV.v >= 1 && DR.st >= 3 && DR.st < 5) S.lead = lerp(S.lead, clamp(GIRLX - 1.6 - S.px, -2.5, 2.5), ease(dt, 3));
    if (S.lookUpT > 0) { S.lookUpT -= dt; W.camIn = W.camIn || { lookUp: true }; } else if (W.camIn && SR.t < 0) W.camIn = null;
  });
  // ---------------- the boughs hung from above the frame, each frame just over its top edge
  W.ticks.push(() => {
    const c = cam(); let lo = c.y - 20, hi = c.y + 40; for (let k = 0; k < 14; k++) { const mid = (lo + hi) / 2; if (W.gfx.project(c.x, mid, 7.5)[1] < 1.02) lo = mid; else hi = mid; }
    const yT = (lo + hi) / 2;
    // never more than a third of the frame's height, and gone before the camera comes close (a moment's close-up passes under them)
    const dz = c.z - 7.5, vis = 2 * Math.max(0.1, dz) * Math.tan(W.gfx.cam.fov * Math.PI / 360), fa = sstep(3.2, 5, dz);
    for (const it of HB.items) { const h = Math.min(it.h, 0.34 * vis); it.k = h / it.h; HB.L.s.move(it.i, it.x, yT + 0.35); HB.L.s.size(it.i, h * F(it.n).aspect, h); HB.L.s.look(it.i, fa); }
    for (const a of SW.L.list) if (a.st === 0 && a.hb !== undefined) { const it = HB.items[a.hb]; a.y = yT + 0.35 - a.hdy * it.k; a.x = it.x + a.hdx * it.k; a.al = fa; a.m.write(a); }
  });
  // butterflies resting on the hanging boughs at the lens (soft and big): they ride with their bough
  { let j = 0; for (const it of HB.items) if (it.n === 'fg2f') for (let q = 0; q < 6; q++) { const a = SW.L.list.find((b) => b.st === 2 && !b.early && b.enterT === undefined && !b.taken); if (!a) break; a.taken = true; a.st = 0; a.al = 1; a.hb = HB.items.indexOf(it); a.hdy = it.h * (0.35 + R() * 0.45); a.hdx = (R() - 0.5) * it.h * 0.45; a.x = it.x + a.hdx; a.z = 7.55; a.face = 'side'; a.fx = 0; a.fy = -1; a.fz = 0; a.ux = R() < 0.5 ? 1 : -1; a.uy = 0; a.uz = 0.2; a.a0 = 1.45; a.amp = 0.04; a.fq = 0.3; a.wake = 1e9; a.m.write(a); j++; } }

  // ================================================================ lines
  W.ticks.push((S) => { if (!W._mbRef) W._mbRef = { AG, SW, SR, CL, GP, SB, DR, NS, PD, D, perch, MOM, SIG, BEAMS, OWL, CARRY, CH, HK, dbgL: { CKL, RL, DEW, DEER, LAMPS: LAMPS.L, OWL: OWL.L, PL, PB, HAND } }; });
}

export const monarchDef = {
  id: 'monarch', cardInk: 'white', num: 'XXIII', title: 'The Butterfly Mountain', sub: 'up before the sun', len: LEN, start: 4, min: 2.5, end: END, endKind: 'walk',
  audio: Math.max(0, audio.biomeNames.indexOf('Butterfly Mountain')), surface: 'dirt', seed: 241,
  look: { sunZ: -0.65, key: 0.2, rim: 0.6, rays: 0.4, dof: 0, cir: 0, con: 1.05, vig: 0.34, cook: 0, cookS: 0.045, cookV: [0.006, 0.002], cookC: [0.16, 0.12, 0.04] },
  fade: '#f3d3a0', fadeIn: '#1e2a44', windAmt: 0.25,
  ground: monarchGround, cam: monarchCam, backPan: monarchPan,
  P: { light: '#ffe2b0', shade: '#1e2a3e', dir: 1,
    pine: ['#18283a', '#284054', '#4a6a74', '#8aa8a0'], leaf: ['#1e3a30', '#2e5a44', '#5a8a5a', '#a8c878'], trunk: ['#2a2420', '#6a5440'],
    rock: ['#3a4450', '#64707a', '#a8b0b0'], grass: ['#2e4a3a', '#4e7a50', '#9ab870'], moss: '#6a8a4a', snow: ['#9fb8d8', '#d8e6f2', '#ffffff'], cloud: ['#fff2dc', '#a8b4c8'] },
  // the blue hour before the sun, lightening as we climb; at the clearing the sunrise (driven by the chapter through S.palP); the gold morning
  keys: [
    { at: 0, top: '#22365e', mid: '#4a6a9a', bot: '#c8a890', sun: [0.84, 0.62], discC: '#ffffff', sunR: 0.0001, glow: 0, sat: 1.02, tint: [0.97, 0.99, 1.05], sunC: '#f2c8a0', fog: '#6f86ae', amb: [0.64, 0.72, 0.92], bloom: 1.0, wind: 0.45, backMix: 0, rays: 0.0, rim: 0.35, key: 0.1, cook: 0 },
    { at: 0.5, top: '#2a426c', mid: '#5a7aa8', bot: '#d8b49a', sun: [0.84, 0.62], discC: '#ffffff', sunR: 0.0001, glow: 0, sat: 1.03, tint: [0.98, 0.99, 1.04], sunC: '#f6cca4', fog: '#7c92b8', amb: [0.7, 0.77, 0.94], bloom: 1.0, wind: 0.4, backMix: 0, rays: 0.0, rim: 0.4, key: 0.12, cook: 0 },
    { at: 0.62, top: '#3a5a8a', mid: '#8aa4c4', bot: '#f0c8a0', sun: [0.84, 0.62], discC: '#ffffff', sunR: 0.0001, glow: 0, sat: 1.05, tint: [1.0, 0.99, 1.02], sunC: '#ffcf98', fog: '#a0b0c8', amb: [0.8, 0.82, 0.92], bloom: 1.05, wind: 0.4, backMix: 0.2, rays: 0.25, rim: 0.6, key: 0.2, cook: 0.15 },
    { at: 0.8, top: '#5a8ac0', mid: '#c0d0d8', bot: '#ffd8a0', sun: [0.84, 0.62], discC: '#ffffff', sunR: 0.0001, glow: 0, sat: 1.1, tint: [1.04, 1.0, 0.94], sunC: '#ffbe6a', fog: '#e2c49e', amb: [1.04, 0.95, 0.86], bloom: 1.05, wind: 0.5, backMix: 1, rays: 0.32, rim: 1.15, key: 0.5, cook: 0.3 },
    { at: 1, top: '#5a8ac0', mid: '#c4d4dc', bot: '#ffe0b0', sun: [0.84, 0.62], discC: '#ffffff', sunR: 0.0001, glow: 0, sat: 1.08, tint: [1.03, 1.0, 0.95], sunC: '#ffcc84', fog: '#e8d2b2', amb: [1.06, 1.0, 0.9], bloom: 0.98, wind: 0.5, backMix: 1, rays: 0.14, rim: 0.9, key: 0.45, cook: 0.2 },
  ],
  story: [
    { x: 5, text: 'Grandpa’s map has a tiny orange butterfly drawn at the top of this mountain. Under it he wrote: be there before the sun.', dur: 9 },
    { x: 48, text: 'Grandpa says they fly here every winter from thousands of miles away, to the very same trees. Nobody ever shows them the way.', dur: 9 },
    { x: 92, text: 'The guide whispered that they sleep in heaps to keep warm. Like Moss and me in the tent.', dur: 8 },
    { x: 178, text: 'The ones that fly home in spring are the great-grandchildren of the ones that came. They still find the way. Grandpa says that’s how you know it’s home.', dur: 10 },
  ],
  build: monarchBuild,
};
