;(function(){try{if(typeof window==='undefined')return;window.__nexoraSrc=window.__nexoraSrc||{q:[],reg:function(c,g,s,n){this.q.push(['reg',c,g,s,n]);},regObj:function(g,n){this.q.push(['obj',g,n]);},block:function(){return false;}};window.__nexoraSrcBlock=function(c){try{return !!(window.__nexoraSrc&&window.__nexoraSrc.block&&window.__nexoraSrc.block(c));}catch(e){return false;}};window.__nexoraSpeedMul=window.__nexoraSpeedMul||function(v){try{if(window.__nexoraSrcBlock('speed')&&typeof v==='number'&&isFinite(v)&&v>0&&v<1000){window.__nexoraSpeedMulAt=Date.now();return v*((window.__NEXORA_MOD_CONFIG__||{}).speedMultiplier||1.5);}}catch(e){}return v;};}catch(e){}})();
// Chapter: Storm Light, the lighthouse before dawn. Between Glowtide Cove and The Coast Line: a storm comes in off the sea, the
// old lighthouse is dark, its keeper has hurt her leg and a little fishing boat is still out. The camper and Moss walk the
// headland in the gale, go in, and climb the tower to relight the lamp; the boat follows the beam home and the storm breaks.
//
// A vertical chapter. Inside, the lighthouse is a cutaway of five painted floors stacked into one tower (art/storm/rooms.json
// holds each floor's geometry). The walk doubles back on itself: each floor is crossed left to right, then a stone flight
// climbs right to left along the back wall to the floor above. The path is a list of segments (SEGS); world x stays the
// walker's x, but which segment they are on (ST.seg) decides the ground. Shared hooks used (all gated on this chapter):
//   W.bar        (main.js) moves the walker from segment to segment at the landings and holds them at the ends
//   W.routeWant  (main.js) the keys mean "on along the path" / "back", so holding right climbs a flight that goes left
//   W.speedK     (main.js) slower on the stairs, slower into a gust
//   W.camIn / W.dogIn (main.js) extra inputs for Camper3D / Dog3D: `steps` (each foot and paw stands on the tread under it,
//                chars3d.js), `lean` (bent into the gale), wind; def.camRock (main.js) is this chapter's own camera
//   audio.setStorm (audio.js 'Storm Light' biome: brooding until the lamp is lit, then triumphant)
import * as PT from './paint.js';
import { U, THREE, PREMULT } from './gfx.js';
import { CAMZ } from './world.js';
import { audio } from './audio.js';
import { touch, notice, Pool } from './life.js';
import { strew, flock } from './kit.js';
const sin = Math.sin, cos = Math.cos, abs = Math.abs, clamp = (v, a, b) => (v < a ? a : v > b ? b : v), lerp = (a, b, t) => a + (b - a) * t;
const sm = (t) => t * t * (3 - 2 * t), sstep = (a, b, x) => sm(clamp((x - a) / (b - a), 0, 1)), ease = (dt, r) => 1 - Math.exp(-dt * r);

// ------------------------------------------------------------------ the place (metres)
const TX = 54, TW = 8.4;                     // the tower's centre and the width of its walls
const START = TX - 33, DOOR = TX - 2.05;     // the walk in begins on the headland; the door at the tower's foot (its left jamb)
const XS = TX + 2.9;                         // the foot of every flight (right); each climbs to its top landing on the left
const J = -0.9, SEA = J - 3.3;               // the jetty's deck and the sea at dawn
const KX = TX + 11.4, FX = TX + 25.4, BX = TX + 23.6, END = TX + 28.2;
// the jetty's deck ends at about TX + 30.7: the walk out stops short of it (the camper at STOP, Moss at DOGMAX) while the scene fades
const STOP = TX + 28.9, DOGMAX = TX + 29.7;   // the keeper, the fisherman, his boy, the chapter's end
const WCUT = { jt0: 0.86, fi5: 0.78, bt0: 0.8, bt1: 0.8, btf: 0.8 };   // (the storm boat too: faded at its keel it left a reddish smear on the swell)   // where the sea cuts the jetty and the moored boat (fraction of the painting's height)
const ST = { phase: 'out', seg: 0, gust: 0, flash: 0, vista: 0, snap: true, palP: 0 };
let SEGS = [], TOWER0 = 1, TOWER1 = 1, DAWNSEG = 0;
const shore = (x) => (x < TX + 5 ? 0 : x < TX + 15 ? J * sm((x - TX - 5) / 10) : J);
export function outGround(x) { return x > TX + 4 ? shore(x) : (0.2 * sin(x * 0.19 + 1) + 0.14 * sin(x * 0.071 + 2)) * sstep(TX - 5, TX - 12, x); }
const ridgeG = (x) => (x > TX + 15.4 ? lerp(J, SEA - 40, sstep(TX + 15.4, TX + 17, x)) : outGround(x));
export function stormGround(x) { const g = SEGS[ST.seg]; return g ? g.y(x) : outGround(x); }
// the tread under a point on a segment (a flight's steps; flat elsewhere)
function treadH(g, x) {
  if (g.kind !== 'flight') return g.y(x);
  if (x >= g.a) return g.Y0;
  const i = Math.floor((g.a - x) / g.run) + 1;
  return i >= g.n ? g.Y1 : g.Y0 + i * g.r;
}

// ------------------------------------------------------------------ camera: the walk in, the tower floor by floor, the vista, the morning
const C = { x: 0, y: 0, z: 1, shake: 0 };
export function stormCam(S, W, gfx, dt) {
  const cam = gfx.cam, asp = gfx.w / gfx.h, hw1 = CAMZ * Math.tan(cam.fov * Math.PI / 360) * asp;
  let tx, ty, tz;
  if (ST.phase === 'out') {
    const near = sstep(START + 2.5, DOOR - 7, S.px);
    tz = Math.max(lerp(2.3, 1.08, near), 4.6 / hw1); tx = lerp((S.px + TX) / 2 + 1, S.px + 2.4, near); ty = lerp(10, S.py + 1.55, near);
  } else if (ST.phase === 'in') {
    tx = TX + clamp((S.px - TX) * 0.22, -0.7, 0.7); ty = S.py + 1.3; tz = Math.max(0.62, 4.35 / hw1);
    if (ST.towerBot !== undefined) { const hh = CAMZ * tz * Math.tan(cam.fov * Math.PI / 360) * 0.97, lo = ST.towerBot + (asp < 1 ? 0.35 : -0.45) + hh, hi = ST.towerTop - hh; ty = lo > hi ? lo : clamp(ty, lo, hi); }   // (wide: the turf the tower stands on may show, not the dark band under it; tall: the tower fills the frame)
    const v = sm(ST.vista);
    if (asp < 1) {   // portrait: the lit lens a quarter in from the left (it was cut by the edge), the tower's dark foot below the frame;
      // the boat comes home into the right of this narrower frame (BT.home below)
      const zv = Math.max(1.55, 9 / hw1), hv = CAMZ * zv * Math.tan(cam.fov * Math.PI / 360);
      tx = lerp(tx, TX + 4.4, v); tz = lerp(tz, zv, v); ty = lerp(ty, S.py - 2.6 + 0.36 * hv, v);
    } else { tx = lerp(tx, TX + 6.5, v); ty = lerp(ty, S.py - 2.6, v); tz = lerp(tz, Math.max(1.55, 9 / hw1), v); }
  } else { tx = S.px + 1.6; ty = S.py + 1.55; tz = Math.max(1.05, 4.6 / hw1); const o = sstep(TX + 9, TX + 4.6, S.px) * (ST.dawnOpen || 0); tz = lerp(tz, 2.0, o); ty = lerp(ty, 8, o); tx = lerp(tx, S.px + 4, o); tx += (asp < 1 ? 0 : 2.2) * sstep(BX - 9, BX - 4, S.px); }
  // (wide, at the jetty the frame leans right so the moored boat that "was home" stands whole beside the family: r5 adv6-13)
  if (asp < 1 && ST.phase === 'out') tx = S.px + 1.1;   // portrait: too narrow for the wide shot between them and the tower; stay with them
  if (asp < 1 && ST.phase !== 'in') ty = Math.min(ty, S.py + 1.55) + 0.3 * CAMZ * tz * Math.tan(cam.fov * Math.PI / 360);   // portrait: the path low in the frame, the sky above it (the tall frame has sky enough: the wide shots' raised aim put the path and the two of them under the bottom edge)
  if (ST.snap) { C.x = tx; C.y = ty; C.z = tz; ST.snap = false; }
  const k = ST.phase === 'in' ? 2.4 : 1.4;
  C.x = lerp(C.x, tx, ease(dt, k)); C.y = lerp(C.y, ty, ease(dt, k * 1.1)); C.z = lerp(C.z, tz, ease(dt, ST.vista > 0.01 ? 0.9 : 1.2));
  C.shake = Math.max(0, C.shake - dt * 1.6);
  const sh = C.shake * C.shake * 0.06, t = S.t;
  cam.position.set(C.x + sh * sin(t * 37), C.y + 0.55 * C.z + sh * sin(t * 29 + 1), CAMZ * C.z);
  cam.lookAt(C.x, C.y, 0); cam.rotation.z += sh * 0.04 * sin(t * 23);
  cam.updateMatrixWorld();
  S.camX = C.x; S.camGY = C.y - 1.5;
}

// ------------------------------------------------------------------ rain: thin streaks falling slantwise, wrapped round the camera
const RAIN_VS = `attribute vec4 aS; uniform float uTime, uLen, uW; uniform vec3 uBox, uO; uniform vec2 uV; varying vec2 vQ; varying float vA;
void main(){ vec3 b = aS.xyz * uBox; float sp = .8 + .4 * aS.w; vec2 v = uV * sp; b.xy += v * uTime;
  vec3 w = vec3(uO.x - uBox.x * .5 + mod(b.x, uBox.x), uO.y - uBox.y * .5 + mod(b.y, uBox.y), uO.z + b.z - uBox.z * .5);
  vec2 d = normalize(v), n = vec2(-d.y, d.x); vec2 q = position.xy;
  w.xy += n * q.x * uW + d * (q.y - .5) * uLen * sp; vQ = q; vA = aS.w;
  gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.); }`;
const RAIN_FS = `uniform vec3 uCol, uAmb; uniform float uAlpha, uFlash; varying vec2 vQ; varying float vA;
void main(){ float a = (1. - abs(vQ.x) * 2.) * smoothstep(0., .35, vQ.y) * smoothstep(1., .55, vQ.y) * uAlpha * (.45 + .55 * vA);
  vec3 c = uCol * (uAmb * .7 + .35) + uFlash * vec3(.7, .75, .9); gl_FragColor = vec4(c * a, a * .35); }`;
class Rain {
  constructor(W, o) {
    const n = o.n, g = new THREE.InstancedBufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-0.5, 0, 0, 0.5, 0, 0, 0.5, 1, 0, -0.5, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
    const a = new Float32Array(n * 4); for (let i = 0; i < a.length; i++) a[i] = Math.random();
    g.setAttribute('aS', new THREE.InstancedBufferAttribute(a, 4)); g.instanceCount = n;
    this.u = { uTime: U.uTime, uLen: { value: o.len || 0.7 }, uW: { value: o.w || 0.012 }, uBox: { value: new THREE.Vector3(...o.box) }, uO: { value: new THREE.Vector3(0, 0, o.z) }, uV: { value: new THREE.Vector2(-4, -11) },
      uCol: { value: new THREE.Vector3(...(o.col || [0.75, 0.8, 0.92])) }, uAmb: U.uAmb, uAlpha: { value: o.alpha || 0.5 }, uFlash: { value: 0 } };
    this.mat = new THREE.ShaderMaterial({ vertexShader: RAIN_VS, fragmentShader: RAIN_FS, uniforms: this.u, ...PREMULT, side: THREE.DoubleSide });
    this.mesh = new THREE.Mesh(g, this.mat); this.mesh.frustumCulled = false; this.geo = g; this.a0 = o.alpha || 0.5;
    W.add(this.mesh); W.keep(this);
  }
  dispose() { this.geo.dispose(); this.mat.dispose(); }
}

// ------------------------------------------------------------------ the chapter's own sounds (own nodes on the game's output; events only, no noise bed)
function stormSound() {
  const A = { ok: false };
  A.init = () => {
    if (A.ok || !audio.ready || !audio.context || !audio.outputNode) return;
    const ctx = audio.context; A.ctx = ctx;
    const n = ctx.sampleRate * 2, buf = ctx.createBuffer(1, n, ctx.sampleRate), d = buf.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    A.buf = buf; A.out = ctx.createGain(); A.out.gain.value = 0.85; A.out.connect(audio.outputNode); A.ok = true;
  };
  const nz = (t, f, q, g, att, dec, type = 'bandpass', f1, dur) => {
    const ctx = A.ctx, s = ctx.createBufferSource(); s.buffer = A.buf; s.loop = true; const bp = ctx.createBiquadFilter(); bp.type = type; bp.frequency.setValueAtTime(f, t); if (f1) bp.frequency.exponentialRampToValueAtTime(f1, t + (dur || dec * 3)); bp.Q.value = q;
    const gg = ctx.createGain(); gg.gain.setValueAtTime(0, t); gg.gain.linearRampToValueAtTime(g, t + att); gg.gain.setTargetAtTime(0, t + att, dec);
    s.connect(bp); bp.connect(gg); gg.connect(A.out); s.start(t, Math.random() * 1.5); s.stop(t + att + dec * 7 + 0.05); s.onended = () => { s.disconnect(); bp.disconnect(); gg.disconnect(); };
  };
  const tone = (t, f, g, att, dec, type = 'sine', f1, dur) => {
    const ctx = A.ctx, o = ctx.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t); if (f1) o.frequency.exponentialRampToValueAtTime(f1, t + (dur || dec * 2));
    const gg = ctx.createGain(); gg.gain.setValueAtTime(0, t); gg.gain.linearRampToValueAtTime(g, t + att); gg.gain.setTargetAtTime(0, t + att, dec);
    o.connect(gg); gg.connect(A.out); o.start(t); o.stop(t + att + dec * 7 + 0.05); o.onended = () => { o.disconnect(); gg.disconnect(); };
  };
  const now = () => A.ctx.currentTime + 0.01;
  A.thunder = (g = 1, inside = false) => { if (!A.ok) return; const t = now(); nz(t, inside ? 140 : 220, 0.7, 0.32 * g, 0.03, 0.18, 'lowpass', 80, 2); nz(t + 0.12, 90, 0.8, 0.5 * g, 0.35, 1.1, 'lowpass', 45, 3); nz(t + 0.5, 70, 0.8, 0.3 * g, 0.6, 1.4, 'lowpass'); if (!inside) nz(t, 1800, 0.6, 0.05 * g, 0.005, 0.08); };
  A.crash = (g = 1) => { if (!A.ok) return; const t = now(); nz(t, 700, 0.5, 0.05 * g, 0.12, 0.5, 'bandpass', 300, 1.5); nz(t + 0.05, 2400, 0.5, 0.025 * g, 0.2, 0.6, 'highpass'); };
  A.bang = (g = 1) => { if (!A.ok) return; const t = now(); tone(t, 95, 0.22 * g, 0.004, 0.07, 'triangle', 60); nz(t, 900, 1.5, 0.12 * g, 0.002, 0.04); };
  A.latch = () => { if (!A.ok) return; const t = now(); for (const [d, f] of [[0, 3200], [0.09, 2600]]) { nz(t + d, f, 6, 0.09, 0.001, 0.02); tone(t + d, f * 0.5, 0.03, 0.001, 0.03); } };
  A.creak = () => { if (!A.ok) return; const t = now(); const ctx = A.ctx, o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.setValueAtTime(140, t); o.frequency.linearRampToValueAtTime(95, t + 0.7); o.frequency.linearRampToValueAtTime(120, t + 1.1);
    const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 900; bp.Q.value = 5; const gg = ctx.createGain(); gg.gain.setValueAtTime(0, t); gg.gain.linearRampToValueAtTime(0.05, t + 0.1); gg.gain.setTargetAtTime(0, t + 0.9, 0.12);
    o.connect(bp); bp.connect(gg); gg.connect(A.out); o.start(t); o.stop(t + 1.6); o.onended = () => { o.disconnect(); bp.disconnect(); gg.disconnect(); }; nz(t + 1.05, 400, 1, 0.12, 0.003, 0.06, 'lowpass'); };
  A.clatter = () => { if (!A.ok) return; const t = now(); for (const d of [0, 0.11, 0.19, 0.3]) nz(t + d, 700 + Math.random() * 600, 2, 0.1 * (1 - d * 1.5), 0.002, 0.05); };
  A.tap = () => { if (!A.ok) return; const t = now(); nz(t, 1500, 3, 0.06, 0.002, 0.03); };
  A.page = () => { if (!A.ok) return; const t = now(); nz(t, 4200, 0.8, 0.035, 0.05, 0.12, 'highpass'); nz(t + 0.25, 3800, 0.8, 0.025, 0.04, 0.1, 'highpass'); };
  A.tick = () => { if (!A.ok) return; const t = now(); nz(t, 3600, 8, 0.05, 0.001, 0.012); tone(t, 1800, 0.012, 0.001, 0.02); };
  A.whoosh = () => { if (!A.ok) return; const t = now(); nz(t, 500, 0.7, 0.1, 0.25, 0.5, 'bandpass', 1600, 0.8); };
  A.horn = (g = 1) => { if (!A.ok) return; const t = now(); const ctx = A.ctx, lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 700; const gg = ctx.createGain(); gg.gain.value = 1; lp.connect(gg); gg.connect(A.out);
    for (const [f, k] of [[146.8, 1], [220, 0.6]]) { const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f; const og = ctx.createGain(); og.gain.setValueAtTime(0, t); og.gain.linearRampToValueAtTime(0.05 * g * k, t + 0.15); og.gain.setValueAtTime(0.05 * g * k, t + 1.2); og.gain.linearRampToValueAtTime(0, t + 1.7); o.connect(og); og.connect(lp); o.start(t); o.stop(t + 1.8); o.onended = () => { o.disconnect(); og.disconnect(); }; }
    setTimeout(() => { lp.disconnect(); gg.disconnect(); }, 2500); };
  A.hiss = () => { if (!A.ok) return; const t = now(); nz(t, 5200, 1.2, 0.05, 0.02, 0.18, 'highpass'); };
  A.crunch = () => { if (!A.ok) return; const t = now(); for (let k = 0; k < 5; k++) nz(t + k * 0.13 + Math.random() * 0.03, 2600, 1.5, 0.05, 0.002, 0.025); };
  // the kettle: a soft two-note whistle while it boils (only near it)
  A.kettle = (on) => {
    if (!A.ok) return; const ctx = A.ctx;
    if (on && !A.kt) { const g = ctx.createGain(); g.gain.value = 0; const lfo = ctx.createOscillator(); lfo.frequency.value = 5.5; const lg = ctx.createGain(); lg.gain.value = 18; lfo.connect(lg);
      const os = [2093, 2349].map((f) => { const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.value = f; lg.connect(o.frequency); o.connect(g); o.start(); return o; }); lfo.start(); g.connect(A.out); A.kt = { g, os, lfo, lg }; }
    if (!on && A.kt) { const k = A.kt; A.kt = null; const t = ctx.currentTime; k.g.gain.setTargetAtTime(0, t, 0.15); for (const o of k.os) o.frequency.setTargetAtTime(1300, t, 0.3); setTimeout(() => { for (const o of k.os) { o.stop(); o.disconnect(); } k.lfo.stop(); k.lfo.disconnect(); k.lg.disconnect(); k.g.disconnect(); }, 1500); }
  };
  A.kettleVol = (v) => { if (A.kt) A.kt.g.gain.setTargetAtTime(0.012 * v, A.ctx.currentTime, 0.2); };
  A.dispose = () => { if (A.kt) A.kettle(false); };
  return A;
}

// ------------------------------------------------------------------ build
export async function stormBuild(W) {
  Object.assign(ST, { phase: 'out', seg: 0, gust: 0, flash: 0, vista: 0, snap: true, palP: 0, dawnOpen: 0, cut: false });
  const R = W.R;
  await W.loadArt('storm');
  W.common();
  // the rock strip under the jetty (jt5) was cut square along its sandy foot and at its right end: those melt into the water
  { const im = W.imgs.jt5; if (im) { const c = document.createElement('canvas'), w = c.width = im.width, h = c.height = im.height, g = c.getContext('2d'); g.drawImage(im, 0, 0);
    const d = g.getImageData(0, 0, w, h), a = d.data, nz = (u, k) => 0.5 * sin(u * 13.1 + k) + 0.3 * sin(u * 31.7 + 2 * k) + 0.2 * sin(u * 71.3 + 3 * k);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const u = x / w, v = 1 - y / h, m = sstep(0, 0.22 * (1 + 0.5 * nz(u * 7, 1)), v) * sstep(0, 0.07 * (1 + 0.4 * nz(v, 2)), u) * sstep(0, 0.07 * (1 + 0.4 * nz(v, 3)), 1 - u); if (m < 1) a[(y * w + x) * 4 + 3] *= m; }
    g.putImageData(d, 0, 0); W.imgs.jt5 = c; } }
  // the morning's jetty piles and the moored boat meet the sea at a waterline cut into their paintings (a slightly wavy edge with a
  // pale wet line along it); below it they are under water. Painted whole, the piles stopped in mid-air over the glints and the
  // boat showed its whole red keel, hovering on its own reflection
  for (const n in WCUT) { const im = W.imgs[n]; if (!im) continue; const c = document.createElement('canvas'), w = c.width = im.width, h = c.height = im.height, g = c.getContext('2d'); g.drawImage(im, 0, 0);
    const d = g.getImageData(0, 0, w, h), a = d.data;
    // (each pile's own foot: the piles further back end higher in the painting, so the sea meets them higher; the deepest point of
    // the pile under each column, a little above it)
    const bot = new Float32Array(w); for (let x = 0; x < w; x++) { let y = h - 1; while (y > 0 && a[(y * w + x) * 4 + 3] < 128) y--; bot[x] = y; }
    const R2 = Math.round(w * 0.012), deep = new Float32Array(w); for (let x = 0; x < w; x++) { let m = 0; for (let k = Math.max(0, x - R2); k <= Math.min(w - 1, x + R2); k++) m = Math.max(m, bot[k]); deep[x] = m; }
    for (let x = 0; x < w; x++) { const yw = (deep[x] < h * 0.55 ? h + 9 : Math.min(h * WCUT[n], deep[x] - h * 0.07)) + 2.2 * sin(x * 0.045) + 1.2 * sin(x * 0.13 + 1);
      for (let y = Math.max(0, Math.floor(yw - 9)); y < h; y++) { const i = (y * w + x) * 4; if (!a[i + 3]) continue;
        if (y > yw + 1.5) { a[i + 3] = 0; continue; }
        const f = clamp((y - (yw - 9)) / 9, 0, 1), k = 0.45 * f * f;   // the wet line: paler toward the water
        a[i] = lerp(a[i], 236, k); a[i + 1] = lerp(a[i + 1], 228, k); a[i + 2] = lerp(a[i + 2], 214, k);
        if (y > yw - 1.5) a[i + 3] *= clamp((yw + 1.5 - y) / 3, 0, 1); } }
    g.putImageData(d, 0, 0); W.imgs[n] = c; }
  // the breaker paintings run into the edges of their cells (wv0 is cut straight down its right side and along its top): far out on
  // the reef that cut showed as a slab standing in the sea. Feather every side so the spray always ends in paint
  for (const n of ['wv0', 'wv1', 'wv2', 'wv3']) { const im = W.imgs[n]; if (!im) continue; const c = document.createElement('canvas'), w = c.width = im.width, h = c.height = im.height, g = c.getContext('2d'); g.drawImage(im, 0, 0);
    const d = g.getImageData(0, 0, w, h), a = d.data, nz = (u, k) => 0.5 * sin(u * 11.3 + k) + 0.3 * sin(u * 29.1 + 2 * k) + 0.2 * sin(u * 67.7 + 3 * k);
    for (let y = 0; y < h; y++) { const v = y / h; for (let x = 0; x < w; x++) { const u = x / w, m = sstep(0, 0.16 * (1 + 0.35 * nz(v * 5, 1)), u) * sstep(0, 0.16 * (1 + 0.35 * nz(v * 5, 2)), 1 - u) * sstep(0, 0.14 * (1 + 0.35 * nz(u * 5, 3)), v) * sstep(0, 0.05, 1 - v); if (m < 1) a[(y * w + x) * 4 + 3] *= m; } }
    g.putImageData(d, 0, 0); W.imgs[n] = c; }
  const geo = await (await fetch('art/storm/rooms.json', { cache: 'no-cache' })).json();
  W.def('steam', 48, 48, (c, w, h) => PT.softDot(c, w, h, '#f6f2ea', 0.75));
  W.def('drop', 24, 24, (c, w, h) => PT.softDot(c, w, h, '#dfe8f6', 1));
  W.def('spark', 24, 24, (c, w, h) => PT.softDot(c, w, h, '#fff0c0', 1));
  W.def('glowL', 128, 128, (c, w, h) => PT.glow(c, w, h, '#fff2d8'));
  // a lighthouse beam: a cone of light widening away from the lens (ax 0: it starts at the lens and points right)
  W.def('lbeam', 512, 128, (c, w, h) => {
    for (let x = 0; x < w; x++) {
      const u = x / w, hw = h * (0.05 + 0.45 * u), a = Math.pow(1 - u, 1.1) * Math.min(1, u * 30);
      const g = c.createLinearGradient(0, h / 2 - hw, 0, h / 2 + hw); g.addColorStop(0, 'rgba(255,236,200,0)'); g.addColorStop(0.5, `rgba(255,244,222,${a})`); g.addColorStop(1, 'rgba(255,236,200,0)');
      c.fillStyle = g; c.fillRect(x, h / 2 - hw, 1, hw * 2);
    }
  });
  // ---- art onto atlas pages: 1 outdoors and small things, 2 the four floors, 3 the lamp room, the tower outside, floor edges, boats,
  // 4 people, 5 furniture
  for (const n of ['hd0', 'hd1', 'hd2']) W.art(n, 260, { leaf: -0.6 });
  for (const n of ['hd3', 'hd4']) W.art(n, 300, { leaf: 0.5 });
  for (const n of ['hd5', 'hd6', 'hd7', 'hd9', 'hd10']) W.art(n, 300);
  W.art('hd8', 380);
  for (const n of ['wv0', 'wv1', 'wv2', 'wv3']) W.art(n, 420);
  for (const n of ['wv4', 'wv5', 'wv6']) W.art(n, 520);
  for (const n of ['gl0', 'gl1', 'gl2']) W.art(n, 130);
  const STM = await (await fetch('art/storm/stair.json', { cache: 'no-cache' })).json();
  for (let i = 1; i <= 15; i++) W.art('sl' + i, 0);   // the painted flight, one slice per step (artgen/cut_storm.py)
  W.art('rope', 40); W.art('sx6', 110); W.art('sx5', 150); W.art('sx7', 230);
  for (const n of ['lp0']) W.art(n, 560); W.art('lp4', 300); W.art('lp5', 160); W.art('lp6', 150); W.art('lp7', 300); W.art('lp3', 400);
  for (const n of ['ki4', 'ki5', 'ki6']) W.art(n, 200);
  await W.breathe();
  const RO = ['kitchen', 'store', 'bed', 'watch'];
  W.art('ext', 1400, { page: 3 }); W.art('extd', 1400, { page: 3 });
  for (const n of ['bt0', 'bt1', 'btf', 'fi5']) W.art(n, 360, { page: 3 });
  await W.breathe();
  for (const n of ['ki0', 'ki1', 'ki2', 'ki3']) W.art(n, 460, { page: 4 });
  for (const n of ['ko0', 'ko1', 'ko2', 'ko4', 'ko5']) W.art(n, 560, { page: 4 });
  for (const n of ['fi0', 'fi1', 'fi2', 'fi3', 'fi4']) W.art(n, 480, { page: 4 });
  await W.breathe();
  for (const n of ['fk0', 'fk1']) W.art(n, 520, { page: 5 });
  for (const n of ['fk2', 'fk3', 'fk6', 'fk7', 'fk8']) W.art(n, 200, { page: 5 });
  for (const n of ['ps0', 'ps2', 'ps3', 'ps5', 'ps6', 'ps8', 'ps1']) W.art(n, 260, { page: 5 }); W.art('ps4', 420, { page: 5 });
  for (const n of ['fb0', 'fb2', 'fb3', 'fb4', 'fb5', 'fb7']) W.art(n, 320, { page: 5 }); W.art('fb8', 420, { page: 5 });
  W.art('jt0', 420, { page: 5 }); for (const n of ['jt1', 'jt2', 'jt3', 'jt4']) W.art(n, 260, { page: 5 }); W.art('jt5', 260, { page: 5 });
  await W.breathe();

  // ================================================================ the floors and the stairs
  const FLO = [];   // {n, Y, s (m per sprite px), bottom, top, x0 (sprite left), inner}
  {
    let prevTop = 0;
    [...RO, 'lamp'].forEach((n, k) => {
      const g = geo[n], s = TW / g.tw, below = (g.h - g.feet) * s, above = g.feet * s;
      const Y = k ? prevTop + below - 0.04 : 0.3;
      FLO.push({ n, g, s, Y, bottom: Y - below, top: Y + above, x0: TX - g.cx * s, inner: [TX + (g.inner[0] - g.cx) * s, TX + (g.inner[1] - g.cx) * s] });
      prevTop = Y + above;
    });
  }
  const fx = (k, px) => FLO[k].x0 + px * FLO[k].s;   // a sprite-pixel x on floor k, in metres
  ST.towerBot = FLO[0].bottom; ST.towerTop = FLO[FLO.length - 1].top;   // (the camera inside keeps between these)
  // the path: out on the headland, then floor, flight, floor ... up to the lamp room; the morning is a segment of its own
  SEGS = [];
  SEGS.push({ kind: 'out', a: START - 3, b: DOOR, dir: 1, y: outGround });
  TOWER0 = SEGS.length;
  const FLIGHTS = [];
  for (let k = 0; k < FLO.length; k++) {
    const F = FLO[k], top = k === FLO.length - 1;
    const a = k === 0 ? TX - 3.15 : FLIGHTS[k - 1].xe, b = top ? TX + 0.9 : XS;
    SEGS.push({ kind: 'floor', k, a, b, dir: 1, Y: F.Y, y: () => F.Y, inTower: true });
    if (top) break;
    const H = FLO[k + 1].Y - F.Y; let n = Math.round(H / 0.205); if (n % 2 === 0) n += 1;
    const xe = k === FLO.length - 2 ? TX - 2.25 : TX - 2.7, run = (XS - xe) / (n - 1), r = H / n;
    const fl = { kind: 'flight', k, a: XS, b: xe, dir: -1, Y0: F.Y, Y1: FLO[k + 1].Y, n, r, run, xe, inTower: true };
    fl.y = (x) => { const u = clamp((XS - x) / run, 0, n - 1); const f = u < 1 ? 1.5 * sm(u) : u > n - 2 ? n - 1.5 + 1.5 * sm(u - (n - 2)) : u + 0.5; return fl.Y0 + r * f; };
    FLIGHTS.push(fl); SEGS.push(fl);
  }
  TOWER1 = SEGS.length - 1;
  let s0 = 0; for (let i = TOWER0; i <= TOWER1; i++) { const g = SEGS[i]; g.L = abs(g.b - g.a); g.s0 = s0; s0 += g.L; }
  // ---- the floors' paintings onto pages 2-3. Where a flight comes up through a floor the slab is open (a stairwell: dark inside, its
  // timber edge kept as a lip), and each floor's front edge, drawn again over the walkers and the stairs, has that same gap cut out:
  // the stairs climb into the opening and the camper and Moss stay whole as they rise through it
  {
    const SC = 2 / 3;
    [...RO, 'lamp'].forEach((n, k) => {
      const g = geo[n], im = W.imgs['room_' + n], F = FLO[k], fl = FLIGHTS[k - 1], w = Math.round(g.w * SC), h = Math.round(g.h * SC);
      const gp = fl ? [(fl.xe - 0.2 - F.x0) / F.s, (XS - 0.55 - F.x0) / F.s] : null, ye = g.edge + 4, yb = Math.round(g.edge - 3);
      W.def('room_' + n, w, h, (c, W2, H2) => {
        c.drawImage(im, 0, 0, W2, H2);
        if (!gp) return;
        const x0 = gp[0] * SC, x1 = gp[1] * SC, y0 = ye * SC;
        c.save(); c.globalCompositeOperation = 'source-atop';
        // the stairwell is not a black slot: the plastered wall of the room below carries on up behind the stairs, in the shadow of
        // the floor above and lit from below (it was a near-black band across the whole tower)
        const Fb = FLO[k - 1], imB = W.imgs['room_' + Fb.n];
        // (r3: that blurred wall read as a smeared tan strip between two crisp rooms. The opening now shows the slab's own far face in
        // the shadow of the floor: the crisp painted timber of this floor's edge, from just right of the opening, mirrored tile by tile)
        if (imB) {
          const sx0 = gp[1] + 14, sw = Math.max(60, Math.min(320, g.inner[1] - 20 - sx0)), sh = g.h - ye, tw = sw * SC;
          for (let x = x0, j = 0; x < x1; x += tw, j++) { const ww = Math.min(tw, x1 - x); c.save(); if (j % 2) { c.translate(x + ww, 0); c.scale(-1, 1); c.drawImage(im, sx0, ye, ww / SC, sh, 0, y0, ww, H2 - y0); } else c.drawImage(im, sx0, ye, ww / SC, sh, x, y0, ww, H2 - y0); c.restore(); }
        }
        const gr = c.createLinearGradient(0, y0, 0, H2); gr.addColorStop(0, 'rgba(12,7,4,0.82)'); gr.addColorStop(0.35, 'rgba(18,11,7,0.55)'); gr.addColorStop(1, 'rgba(26,16,10,0.4)');
        c.fillStyle = gr; c.fillRect(x0, y0, x1 - x0, H2 - y0);
        for (const [xa, dir] of [[x0, 1], [x1, -1]]) { const e = c.createLinearGradient(xa, 0, xa + dir * 16, 0); e.addColorStop(0, 'rgba(0,0,0,0.55)'); e.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = e; c.fillRect(Math.min(xa, xa + dir * 16), y0, 16, H2 - y0); }
        c.restore();
      }, 1, k < 4 ? 2 : 3);
      W.def('band_' + n, w, Math.round((g.h - yb) * SC), (c, W2, H2) => { c.drawImage(im, 0, yb, g.w, g.h - yb, 0, 0, W2, H2); if (gp) c.clearRect(gp[0] * SC, 0, (gp[1] - gp[0]) * SC, H2); }, 1, 3);
    });
  }
  DAWNSEG = SEGS.length; SEGS.push({ kind: 'dawn', a: TX + 4.3, b: STOP, dir: 1, y: shore });
  const LAMP = FLO[FLO.length - 1];
  const segOf = (kind, k) => SEGS.findIndex((g) => g.kind === kind && g.k === k);

  // ================================================================ far: the storm sky and sea
  W.backdrop({ a: W.tex.back, b: W.tex.back2, aspect: W.man.back.back[0] / W.man.back.back[1], sun: [0.78, 0.6], zoom: 1.15, vo: 0.0423, sky: [0.6, 0.92, 0.02, 0.012], haze: [0.33, 0.45, 0.25, 0] });
  W.toFront();
  const water = W.makeWater({ x0: TX - 200, x1: TX + 400, y: SEA, zFar: -420, zNear: 60, deep: PT.v3('#1c3a5a'), glint: 1.0, calm: 0.75 }); water.mesh.visible = false; W.water = null;   // the calm sea of the morning
  const INT = [], EXT = [], DAWN = [], FRONT = [], NIGHT = [];   // meshes shown only inside / only outside / only in the morning / outdoors in front / only in the storm
  const reg = (arr, L) => { arr.push(L.s ? L.s.mesh : L.mesh || L); return L; };
  // lightning: painted bolts far over the sea, drawn as light
  const BOLT = reg(NIGHT, W.layer(-260, { cap: 3, dynamic: true }));
  const bolts = ['wv4', 'wv5', 'wv6'].map((n) => BOLT.put(n, 0, 0, 70, { ax: 0.5, ay: 1, mode: 1, alpha: 0 }));
  // far breakers on the reef
  const FARW = reg(NIGHT, W.layer(-120, { cap: 6, dynamic: true, fog: 0.35 }));
  const farW = [0, 1, 2, 3, 4, 5].map((i) => ({ i: FARW.put('wv' + (i % 4), 0, -99, 1, { ax: 0.5, ay: 0.05, alpha: 0 }), x: START - 30 + i * 22 + R() * 8, h: 9 + R() * 6, t: R() * 6, p: 5 + R() * 4 }));
  // the boat out in the storm (and, after the lamp, turning for home)
  const BOATZ = -95, BOATY = -5.6;
  const BL = W.layer(BOATZ, { cap: 6, dynamic: true, page: 3, fog: 0.25 });
  const BTG = W.layer(BOATZ + 0.5, { cap: 2, dynamic: true });
  const BT = { x: TX + 30, turn: 0, home: 0, a: BL.put('bt0', 0, -99, 6, { ax: 0.5, ay: 1 - WCUT.bt0, root: 0 }), b: BL.put('bt1', 0, -99, 6, { ax: 0.5, ay: 1 - WCUT.bt1, alpha: 0, flip: true, root: 0 }), f: BL.put('btf', 0, -99, 6, { ax: 0.5, ay: 1 - WCUT.btf, alpha: 0, root: 0 }),   // (sat in the swell, not on it: its keel melts into the sea)
    sp: BTG.put('wv1', 0, -99, 4, { ax: 0.5, ay: 0.1, alpha: 0 }), g: BTG.put('glowA', 0, -99, 5, { ax: 0.5, ay: 0.5, mode: 1, alpha: 0.5 }) };
  NIGHT.push(BL.s.mesh, BTG.s.mesh);
  // the lighthouse beam, from the lens out over the sea (behind the tower: it shows through the glass and beside the tower)
  const BEAM = W.layer(-3, { cap: 4, dynamic: true });
  const LENS = { x: TX - 0.05, y: LAMP.Y + 1.25 };
  const beams = [BEAM.put('lbeam', LENS.x, LENS.y, 9, { w: 1, ax: 0, ay: 0.5, mode: 4, alpha: 0, phase: 1 }), BEAM.put('lbeam', LENS.x, LENS.y, 9, { w: 1, ax: 1, ay: 0.5, flip: true, mode: 4, alpha: 0, phase: 2 })];
  await W.breathe();

  // ================================================================ the headland
  const G0 = (x) => ridgeG(x);
  // sea rocks beyond the edge of the path, and the breakers that burst over them
  const SR = reg(NIGHT, W.layer(-11, { cap: 40, dynamic: true, fog: 0.08 }));
  const rocks = [[START - 6, 'hd5', 3.6, -11], [START + 6, 'hd6', 2.8, -9], [START + 14, 'hd5', 3.2, -12], [START + 22, 'hd6', 3.0, -8.5], [START + 30, 'hd5', 3.4, -10], [TX - 6, 'hd6', 2.8, -9], [TX - 14, 'hd5', 2.6, -7]];
  const plumes = [];
  for (const [x, n, h, z] of rocks) {
    for (let k = 0; k < 2; k++) plumes.push({ i: SR.put('wv' + ((plumes.length) % 4), x + (k ? 1.8 : -1.2), -2.6, 1, { ax: 0.5, ay: 0.08, alpha: 0, dz: z + 11 - 0.5 - k * 0.4, flip: R() < 0.5 }), x: x + (k ? 1.8 : -1.2), h: 3.6 + R() * 2.6, t: -R() * 8, p: 6 + R() * 5, z });
    SR.put(n, x, -2.9 + (n === 'hd6' ? 0.6 : 0), h, { dz: z + 11, flip: R() < 0.5, root: 0.05, bright: 0.85 });
  }
  reg(NIGHT, W.mist(-30, -3.5, 2.5, { alpha: 0.12, scale: 0.035, speed: 0.06, glow: 0.1, range: [START - 40, TX + 60] }));   // spray drifting low over the reef
  await W.breathe();
  // the ground: wet turf with a flagstone path; it falls away to the shore and the sea beyond the tower
  const zF = -2.8;
  W.groundRidge({ z: zF, fn: G0, step: 0.2, top: PT.v3('#6a7a80'), bot: PT.v3('#2a3440'), gradH: 6, gtex: W.tex.ground, ptex: W.tex.path, gtexS: 0.24, gdark: 0.72, grain: 0.05, ns: 0.12, path: 0.3, crestAO: 0.3, slopeK: 0, spark: 0.5, edge: 0.04 });
  // behind the path: a dry-stone wall with the sheep in its lee, gorse, a fence, the lifebuoy post
  const BK = reg(NIGHT, W.layer(-2.3, { cap: 40 }));
  for (const [x, f] of [[START + 1.5, false], [START + 8.6, true], [START + 15.4, false]]) BK.put('hd7', x, G0(x) - 0.12, 1.15, { flip: f, root: 0.12, contact: 0.9, gy: G0(x) + 0.04, bright: 0.85 });
  BK.put('hd10', START + 9.5, G0(START + 9.5) - 0.05, 1.05, { dz: 0.5, contact: 1, root: 0.06 });
  for (const [x, n, h] of [[START + 20, 'hd4', 1.5], [START + 25, 'hd3', 1.3], [TX - 8.5, 'hd4', 1.4], [START - 2, 'hd3', 1.2]]) BK.put(n, x, G0(x) - 0.1, h, { dz: 0.2, sway: 0.02, contact: 0.8, gy: G0(x) + 0.04, root: 0.1 });
  BK.put('hd9', TX - 12.5, G0(TX - 12.5) - 0.08, 1.15, { dz: 0.6, contact: 0.8, root: 0.1 });
  const LB = W.layer(-1.4, { cap: 4 }); reg(NIGHT, LB); LB.put('hd8', START + 27.5, G0(START + 27.5) - 0.1, 1.75, { contact: 1.3, gy: G0(START + 27.5) + 0.04, root: 0.05 });
  // the path's edges: grass and thrift flattened by the gale
  const PG = reg(NIGHT, W.layer(-1.2, { cap: 240 }));
  strew(W, PG, 110, START - 8, TX - 4.5, -2.2, -0.75, (Rr) => ({ n: ['hd0', 'hd1', 'hd2'][(Rr() * 3) | 0], h: 0.45 + Rr() * 0.5, sway: 0.12, root: 0.3 }), (x) => G0(x), { shadow: 0.25 });
  // the lighthouse from outside (only while we are outside)
  // 19 m: its door is then 2.5 m tall like the kitchen's inside, and its lamp gallery stands about as high as the lamp room we climb
  // to (at 26 m the door was twice the camper's height and the tower half again as tall as its inside)
  const EXH = 19, exA = W.F('ext').aspect;
  const EX = W.layer(-1.6, { cap: 4, dynamic: true, page: 3 });
  // door threshold at the path: 0.921 of the way down the painting; centre of the tower body at 0.513 across
  const exN = EX.put('ext', TX, -EXH * (1 - 0.921), EXH, { ax: 0.513, root: 0.045, contact: 0.95, gy: 0.05, contactA: 0.6 });
  const exD = EX.put('extd', TX, -EXH * (1 - 0.921), EXH, { ax: 0.513, root: 0.045, alpha: 0 });   // the same painting with the rain streaks taken out, for the morning
  EXT.push(EX.s.mesh);
  const EXG = W.layer(-1.55, { cap: 2, dynamic: true }); EXT.push(EXG.s.mesh);
  const exLamp = { x: TX + (0.5 - 0.513) * EXH * exA, y: -EXH * 0.079 + EXH * (1 - 0.215) };
  const exGlow = [EXG.put('glowL', exLamp.x, exLamp.y, 5, { ax: 0.5, ay: 0.5, mode: 1, alpha: 0 }), EXG.put('glowA', exLamp.x, exLamp.y, 14, { ax: 0.5, ay: 0.5, mode: 1, alpha: 0 })];
  await W.breathe();

  // ================================================================ the morning set, right of the tower (hidden in the storm)
  const DW = reg(DAWN, W.layer(-3.2, { cap: 30, page: 5 }));
  DW.put('jt5', TX + 14.2, SEA - 0.25, 1.7, { root: 0.1, bright: 0.9 }); DW.put('jt5', TX + 31, SEA + 0.21, -1.05, { w: 1.5 * W.F('jt5').aspect, mode: 2, alpha: 0.3, bright: 0.7, flip: true, root: 0.12 }); DW.put('jt5', TX + 31, SEA - 0.3, 1.5, { root: 0.1, flip: true, bright: 0.85 });   // (the rocks behind the moored boat have their reflection too)
  // (the shed and the upturned boat stand on the turf in front of its far edge, z -2.8: on the edge itself, with the sea right behind,
  // they seemed to hover over the water)
  DW.put('jt4', TX + 8.3, shore(TX + 8.3) - 0.1, 2.6, { dz: 0.95, contact: 0.9, gy: shore(TX + 8.3) + 0.04, root: 0.04 });
  DW.put('jt2', TX + 9.2, shore(TX + 9.2) - 0.07, 0.75, { dz: 1.15, contact: 0.9, gy: shore(TX + 9.2) + 0.04, root: 0.05, rot: -0.22 });   // (laid flatter, by the shed's corner: tilted where the hug happens, the camper seemed to carry it)
  { const ER = reg(DAWN, W.layer(-2.65, { cap: 6 }));   // (after the turf: drawn over its cut end)
    ER.put('hd5', TX + 16.1, SEA - 0.4, 3.6, { root: 0.02, bright: 1.05, flip: true }); ER.put('hd6', TX + 14.6, SEA + 1.75, 1.3, { root: 0.04, bright: 1.05 });
    // the turf's end, where the ground drops to the sea under the jetty's first planks, was a squared-off corner: a boulder and a
    // tuft of thrift sit on it so the headland ends in rock
    ER.put('hd6', TX + 15.75, J - 0.95, 1.25, { root: 0.04, bright: 0.95, flip: true }); ER.put('hd3', TX + 14.95, J - 0.1, 0.7, { root: 0.3, sway: 0.05, bright: 0.9 }); }
  const MB = reg(DAWN, W.layer(-2.7, { cap: 6, page: 3 }));
  // the boat, home, tied up off the jetty's end. It sits IN the water: its red bottom fades away under a waterline about a quarter up
  // the hull, and its reflection starts at that line (whole down to the keel, it hovered on the mirror with a strip of sea under it)
  const BTW = SEA - 0.12, BTB = BTW - 2.9 * (1 - WCUT.fi5);
  MB.put('fi5', TX + 32.6, BTW + 2.9 * 0.7 * (1 - WCUT.fi5) + 0.02, -2.9 * 0.7, { w: 2.9 * W.F('fi5').aspect, mode: 2, alpha: 0.38, bright: 0.72, flip: true });   // (w: at the squashed height alone the reflection was narrower than the boat, its bow missing)
  MB.put('fi5', TX + 32.6, BTB, 2.9, { flip: true, root: 0 });
  const JL = reg(DAWN, W.layer(-0.4, { cap: 8, page: 5 }));
  const JH = 3.55, jtW = JH * W.F('jt0').aspect, J0 = TX + 15 + jtW / 2 - 0.4;
  // the piles go into the sea: their painted tips fade out under a waterline (they stopped in mid-air above the glints), and the
  // reflection hangs from that line
  const JWL = J - JH * 0.925 + JH * (1 - WCUT.jt0);
  JL.put('jt0', J0, JWL + JH * 0.72 * (1 - WCUT.jt0) + 0.02, -JH * 0.72, { w: jtW, mode: 2, alpha: 0.32, bright: 0.7 });
  JL.put('jt0', J0, J - JH * 0.925, JH, { root: 0 });   // the deck's top runs along the jetty's walking line
  JL.put('jt1', TX + 17.4, J - 0.02, 0.85, { dz: -0.3 }); JL.put('jt3', TX + 27.3, J - 0.02, 0.5, { dz: 0.1 });
  await W.breathe();

  // ================================================================ the tower, inside
  // the storm past the tower while we are inside: its own rain, drawn before the rooms (the outdoor rain is drawn after everything and
  // fell across the kitchen and the bedroom)
  const rainT = new Rain(W, { n: 1000, box: [40, 26, 24], z: -14, len: 0.9, w: 0.016, alpha: 0.32 }); INT.push(rainT.mesh);
  const RM = reg(INT, W.layer(0, { cap: 6, page: 2 })), RL = reg(INT, W.layer(0, { cap: 2, page: 3 }));
  FLO.forEach((F, k) => (k < 4 ? RM : RL).put('room_' + F.n, TX, F.bottom, F.g.h * F.s, { ax: F.g.cx / F.g.w, root: 0 }));
  // furniture stands near the back wall, a hand above the walking line
  const BACK = 0.12;
  const KPL = reg(INT, W.layer(-0.045, { cap: 6, dynamic: true, page: 4 }));
  const FU = reg(INT, W.layer(-0.04, { cap: 70, dynamic: true, page: 5 }));
  const fput = (n, x, k, h, q = {}) => { const y = FLO[k].Y + BACK + (q.dy || 0); if (q.contact !== 0) FU.put('shadow', x, y + 0.02, 0.16, { w: h * W.F(n).aspect * 0.85, ay: 0.5, mode: 3, alpha: 0.45 }); return FU.put(n, x, y - 0.02, h, { root: 0, ...q }); };
  const lightsK = [];   // [light, floor, base intensity]
  const LMP = reg(INT, W.layer(-0.03, { cap: 16, dynamic: true })), LG = reg(INT, W.layer(-0.02, { cap: 16, dynamic: true }));
  const lamp = (x, y, k, n, h, i = 1) => { if (n) LMP.put(n, x, y, h, { ax: 0.5, ay: 1, root: 0 }); const gy = n === 'sx7' ? y - h * 0.62 : y - h * 0.45; const g = LG.put('glowA', x, gy, 1.7, { ax: 0.5, ay: 0.5, mode: 1, alpha: 0.12 }); const l = W.light(x, gy, 0.4, [1, 0.72, 0.42], i, 3.6, 0.07); lightsK.push([l, k, i, g]); return l; };
  // -- the kitchen: the keeper in her armchair, the range with the kettle, the dresser, the cat by the warm stove
  const F0 = FLO[0];
  const KEEP = { x: TX - 1.35 }; KPL.put('shadow', KEEP.x, F0.Y + BACK + 0.02, 0.16, { w: 1.3, ay: 0.5, mode: 3, alpha: 0.45 });
  KEEP.i = ['ki0', 'ki1', 'ki2', 'ki3'].map((n, j) => KPL.put(n, KEEP.x, F0.Y + BACK - 0.03, 1.32, { root: 0, alpha: j ? 0 : 1 }));
  const STOVE = { x: TX - 2.6 }; fput('fk0', STOVE.x, 0, 2.2);
  const KET = { x: STOVE.x + 0.24, y: F0.Y + BACK + 2.2 * 0.38, st: 0 };
  KET.a = FU.put('fk2', KET.x, KET.y, 0.36 * 393 / 357, { root: 0, ax: 0.62 }); KET.b = FU.put('fk3', KET.x, KET.y, 0.36, { root: 0, alpha: 0 });
  lamp(STOVE.x - 0.05, F0.Y + BACK + 0.55, 0, null, 0, 0.9);
  
  lamp(TX - 0.9, F0.top - 0.02, 0, 'sx7', 0.55, 1.1);
  const CTL = reg(INT, W.layer(-0.035, { cap: 4, dynamic: true }));
  const CAT = { x: TX + 0.2 }; CTL.put('shadow', CAT.x, F0.Y + BACK, 0.1, { w: 0.6, ay: 0.5, mode: 3, alpha: 0.5 });
  CAT.i = ['ki4', 'ki5', 'ki6'].map((n, j) => CTL.put(n, CAT.x, F0.Y + BACK - 0.01, [0.34, 0.55, 0.45][j], { root: 0, alpha: j ? 0 : 1 }));
  // -- the storeroom: oil cans, the coil of rope, barrels, the shelves, oilskins on their pegs, the ship painting
  const F1 = FLO[1];
  fput('ps4', TX - 3.05, 1, 1.75); fput('ps0', TX - 1.95, 1, 0.62); fput('ps5', TX - 0.75, 1, 0.62); fput('ps2', TX + 0.2, 1, 0.42);
  FU.put('ps6', TX - 2.25, F1.Y + 0.75, 0.9, { root: 0 });
  const PIC = { x: TX + 1.3, y: F1.Y + 1.5, st: 0, t: 0, h: 0.62 };
  lamp(TX - 0.4, F1.top - 0.02, 1, 'sx7', 0.55, 1.1);
  // -- the bedroom: the bed, the desk with the logbook, the rocking chair
  const F2 = FLO[2];
  fput('fb0', TX - 2.4, 2, 1.0); const LOG = { x: TX - 1.0, st: 0 }; LOG.a = fput('fb2', LOG.x, 2, 1.18); LOG.b = FU.put('fb3', LOG.x, F2.Y + BACK - 0.02, 1.18 * 775 / 797, { root: 0, alpha: 0 });
  LMP.put('sx5', TX + 2.6, F2.Y + 1.6, 0.38, { ax: 0.5, ay: 1, root: 0 }); { const l = W.light(TX + 2.6, F2.Y + 1.45, 0.4, [1, 0.72, 0.42], 0.9, 3.4, 0.06); lightsK.push([l, 2, 0.9, LG.put('glowA', TX + 2.6, F2.Y + 1.43, 1.4, { ax: 0.5, ay: 0.5, mode: 1, alpha: 0.12 })]); }
  { const l = W.light(LOG.x - 0.3, F2.Y + 1.2, 0.3, [1, 0.74, 0.44], 0.6, 2.4, 0.08); lightsK.push([l, 2, 0.6, LG.put('glowA', LOG.x - 0.33, F2.Y + BACK + 1.03, 0.9, { ax: 0.5, ay: 0.5, mode: 1, alpha: 0.12 })]); }
  // -- the watch room: the telescope at its desk, the stool, the little stove, the clock weight; the banging shutters
  const F3 = FLO[3];
  fput('fb4', TX - 1.3, 3, 1.05); fput('fb7', TX + 0.25, 3, 0.68); fput('fb8', TX - 3.0, 3, 2.0);
  // (on the plain wall right of the window, its chain running up into the lamp room's floor: in front of the window the latched
  // shutters covered it, so the winding never showed)
  const WEIGHT = { x: TX + 3.3, y: F3.Y + 2.27, h: 1.0, lift: 0 }; const WL = reg(INT, W.layer(-0.03, { cap: 2, dynamic: true })); WEIGHT.i = WL.put('lp7', WEIGHT.x, WEIGHT.y, WEIGHT.h, { ax: 0.5, ay: 1, root: 0 });
  lamp(TX - 0.2, F3.top - 0.02, 3, 'sx7', 0.55, 1.1);
  const WIN = { x0: fx(3, F3.g.win[0]), x1: fx(3, F3.g.win[1]), y0: F3.Y + 0.76, y1: F3.Y + 1.98 };
  const SH = { st: 0, a: [0.4, 1.2], v: [0, 0], t: 0, hW: (WIN.x1 - WIN.x0) / 2, h: WIN.y1 - WIN.y0 + 0.08 };
  const SHL = reg(INT, W.layer(-0.01, { cap: 3, dynamic: true }));
  SH.i = [SHL.put('lp3', WIN.x0, WIN.y0 - 0.04, SH.h, { ax: 0, w: SH.hW, root: 0 }), SHL.put('lp3', WIN.x1, WIN.y0 - 0.04, SH.h, { ax: 1, w: SH.hW, flip: true, root: 0 })];
  // -- the lamp room: the clockwork pedestal, the great lens, its crank
  const PED = { x: LENS.x, h: 0.62 }; const PW = PED.h * W.F('lp4').aspect;
  const LR = reg(INT, W.layer(-0.06, { cap: 12, dynamic: true }));
  LR.put('shadow', PED.x, LAMP.Y + BACK + 0.02, 0.16, { w: PW * 0.9, ay: 0.5, mode: 3, alpha: 0.5 });
  LR.put('lp4', PED.x, LAMP.Y + BACK - 0.02, PED.h, { root: 0 });
  const LH = 1.42, LW = LH * W.F('lp0').aspect, lensY0 = LAMP.Y + BACK + PED.h * 0.78;
  LR.put('lp5', PED.x, lensY0 + LH * 0.3, 0.3, { root: 0, bright: 0.8 });
  const lensI = LR.put('lp0', PED.x, lensY0, LH, { root: 0 });
  LENS.y = lensY0 + LH * 0.47; beams.forEach((b) => BEAM.s.move(b, LENS.x, LENS.y));
  const CRANK = { x: PED.x - PW * 0.47, y: LAMP.Y + BACK + PED.h * 0.47, a: 0 };
  CRANK.i = LR.put('lp6', CRANK.x, CRANK.y, 0.32, { ax: 0.08, ay: 0.82, root: 0, flip: true });
  const LGL = reg(INT, W.layer(0.05, { cap: 8, dynamic: true }));
  const flame = LGL.put('glowL', LENS.x, LENS.y - 0.1, 0.3, { ax: 0.5, ay: 0.5, mode: 1, alpha: 0 }), lensGlow = LGL.put('glowA', LENS.x, LENS.y, 3.6, { ax: 0.5, ay: 0.5, mode: 1, alpha: 0 });
  const gleam = LGL.put('glowW', LENS.x, LENS.y, LH * 0.9, { w: 0.22, ax: 0.5, ay: 0.5, mode: 1, alpha: 0 });
  const lensLight = W.light(LENS.x, LENS.y, 0.5, [1, 0.85, 0.6], 0, 6, 0.03);
  await W.breathe();
  // -- the stairs: two-step granite blocks along the back wall, a tarred rope rail on iron rings
  const STR = reg(INT, W.layer(-0.02, { cap: 160 }));
  for (const fl of FLIGHTS) {
    // one painted flight: a slice per step, each set with its tread exactly on the game's tread, over the shadow it casts on the wall
    for (let i = 1; i < fl.n; i++) STR.put('shadow', XS - (i - 0.5) * fl.run - 0.2, fl.Y0 + i * fl.r - 0.55, 0.22, { w: fl.run * 2, ay: 0.5, mode: 3, alpha: 0.3 });
    for (let i = fl.n - 1; i >= 1; i--) {
      const m = STM['sl' + i], sx = fl.run / m.run, sy = fl.r / m.rise;
      STR.put('sl' + i, XS - (i - 1) * fl.run, fl.Y0 + i * fl.r, m.h * sy, { w: m.w * sx, ax: m.nx / m.w, ay: 1 - (m.ny + 9) / m.h, root: 0 });
    }
    // the rope rail, about a hand above the hip, from the foot of the flight up to where it goes into the stairwell (carried on to
    // the top, it ran across the floor above and its ring hung in front of the shelves and the bed)
    const uT = (fl.Y1 - 1.12 - fl.Y0) / fl.r - 0.5;
    const xa = XS - fl.run * 0.8, xb = XS - uT * fl.run, ya = fl.y(xa) + 0.95, yb = fl.y(xb) + 0.95, len = Math.hypot(xa - xb, ya - yb);
    STR.put('rope', (xa + xb) / 2, (ya + yb) / 2, 0.06, { w: len, ax: 0.5, ay: 0.5, rot: Math.atan2(yb - ya, xb - xa) + Math.PI, root: 0 });
    for (const [x, y] of [[xa, ya], [xb, yb]]) STR.put('sx6', x, y + 0.05, 0.26, { ax: 0.5, ay: 0.75, root: 0 });
  }
  // the ship painting hangs (and falls) in front of the flight
  const PICL = reg(INT, W.layer(-0.015, { cap: 2, dynamic: true, page: 5 })); PIC.i = PICL.put('ps1', PIC.x, PIC.y, PIC.h, { ax: 0.5, ay: 0.95, root: 0 });
  await W.breathe();
  // -- people of the morning: the keeper on the shore with her crutch, the fisherman and his boy on the jetty
  const PL = reg(DAWN, W.layer(-0.3, { cap: 24, dynamic: true, page: 4 }));
  const shadowAt = (x, y, w) => PL.put('shadow', x, y + 0.03, 0.14, { w, ay: 0.5, mode: 3, alpha: 0.5, root: 0 });
  shadowAt(KX, shore(KX), 0.9);
  const KO = { x: KX, st: 0, t: 0 }; KO.i = ['ko0', 'ko1', 'ko2', 'ko5'].map((n, j) => PL.put(n, KX + (n === 'ko5' ? -0.2 : 0), shore(KX) - 0.02, n === 'ko2' ? 1.6 * 900 / 900 : 1.6, { root: 0, alpha: j ? 0 : 1 }));
  shadowAt(FX, J, 0.8); shadowAt(BX, J, 0.6);
  const FI = { st: 0, t: 0, x: FX }; FI.i = ['fi0', 'fi1', 'fi2'].map((n, j) => PL.put(n, FX, J - 0.03, 1.78 * (n === 'fi1' ? 791 / 765 : n === 'fi2' ? 755 / 765 : 1), { root: 0, alpha: j === 2 ? 1 : 0 }));
  const BOY = { x: BX, t: 0, wave: 0 }; BOY.i = ['fi3', 'fi4'].map((n, j) => PL.put(n, BX, J - 0.03, n === 'fi3' ? 1.32 : 1.32 * 604 / 606, { root: 0, alpha: j ? 1 : 0 }));
  flock(W, -0.2, TX + 27.3, J + 0.48, 1, { spread: 0, sit: 'gl0', up: 'gl1', dn: 'gl2', size: 0.42, trigger: 3.2, dir: 1 });

  // ================================================================ the camper and Moss
  W.actors({});
  W.puffs(['steam', 'drop'], 70);
  // over them: the hug (the keeper's arms come round in front of the camper), each floor's front edge, the lamp room's railing
  const HUG = reg(DAWN, W.layer(0.06, { cap: 2, dynamic: true, page: 4 })); const hugI = HUG.put('ko4', KX, shore(KX) - 0.02, 1.6, { root: 0, alpha: 0 });
  HUG.s.mesh.renderOrder = W.dogFront.mesh.renderOrder + 0.5;
  const BND = reg(INT, W.layer(0.02, { cap: 6, page: 3 }));
  FLO.forEach((F) => { const g = F.g, y0 = Math.round(g.edge - 3); BND.put('band_' + F.n, TX, F.bottom, (g.h - y0) * F.s, { ax: g.cx / g.w, root: 0 }); });
  // the near edge of the headland, and the gale's grass in front of the lens
  { const gB = (x) => ridgeG(x) - 0.4; const NR = W.ridge({ z: 4.4, fn: gB, step: 0.25, top: PT.v3('#3a4650'), bot: PT.v3('#121820'), gradH: 1.6, gtex: W.tex.ground, gtexS: 0.4, gdark: 0.3, grain: 0.05, ns: 0.2, edge: 0.05 }); NR.mesh.renderOrder += 0; }   // the near edge of the headland
  const NB = reg(FRONT, W.layer(4.6, { cap: 120 }));
  { const NE = reg(DAWN, W.layer(4.5, { cap: 4 })); NE.put('hd5', TX + 16.2, SEA + 0.15, 2.8, { root: 0.02, bright: 0.6 }); NE.put('hd6', TX + 14.4, -1.75, 0.9, { root: 0.04, bright: 0.6, flip: true }); }   // the near bank's end, in the morning
  strew(W, NB, 90, START - 10, TX + 34, 4.45, 4.8, (Rr, x) => (x > TX - 5 && x < TX + 5 ? null : { n: ['hd0', 'hd1', 'hd2'][(Rr() * 3) | 0], h: 0.5 + Rr() * 0.6, sway: 0.12, root: 0.3, bright: 0.8 }), (x) => G0(x) - 0.46, { shadow: 0 });
  // ---- weather
  const rainB = new Rain(W, { n: 1400, box: [44, 26, 30], z: -12, len: 0.9, w: 0.016, alpha: 0.32 });
  const sprayP = new Pool(W, -1.6, 70, 'drop', 0); reg(NIGHT, sprayP.L);
  const rainF = new Rain(W, { n: 700, box: [34, 22, 9], z: 3, len: 0.75, w: 0.012, alpha: 0.4 }); FRONT.push(rainF.mesh);
  const rainIn = new Pool(W, 0.1, 40, 'drop', 0);   // rain blown in at the open shutter
  const SPK = new Pool(W, 0.1, 30, 'spark', 1);
  const FLASH = W.layer(6, { cap: 1, dynamic: true }); const flashI = FLASH.put('glowW', 0, 0, 60, { ax: 0.5, ay: 0.5, mode: 1, alpha: 0 });
  W.particles({ n: 6, kind: 8, bits: ['gl1', 'gl2'], box: [120, 10, 40], y0: 9, z0: -60, vel: [-1.6, 0], wob: [3, 1.5, 0.5], size: [0.9, 1.3], alpha: 0, col: [1, 1, 1], lit: 0.8, seed: 17 }).dawnBirds = true;
  const gullsFar = W.parts[W.parts.length - 1];
  await W.breathe();

  // ================================================================ moments
  const SND = stormSound(); W.keep({ dispose: () => SND.dispose() });
  let S0 = null;
  // in the tower the path doubles back, so the walker barely moves in x: a line said there is let go once its time is up and the
  // camper has climbed on past the next floor (it stayed up for three floors)
  let saySeg = -1;
  const say = (t, d = 8) => { const el = document.getElementById('story'); el.textContent = t; el.style.opacity = 1; if (S0) { S0.storyT = d; S0.storyX = S0.px; } saySeg = ST.phase === 'in' ? ST.seg : -1; audio.chime(); };
  W.ticks.push((S) => { if (saySeg >= 0 && S.storyT > -18 && S.storyT <= 0 && abs(ST.seg - saySeg) >= 2) { S.storyT = -19; saySeg = -1; } });
  const hint = (t, d) => { const el = document.getElementById('hint'); el.textContent = t; el.style.opacity = 0.85; ST.hintT = d; };
  const TOUCH = typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches;
  const timers = []; const after = (t, f) => timers.push({ t, f });
  const D = { mode: null, t: 0, s: 0, v: 0, ahead: 1, seg: TOWER0, scared: 0 };
  const onSeg = (kind, k) => { const g = SEGS[ST.seg]; return g && g.kind === kind && g.k === k; };
  const setPose = (L, ids, k) => ids.forEach((i, j) => L.s.look(i, j === k ? 1 : 0));
  // a hold (keyboard space, a finger down) for the clockwork
  const HOLD = { k: false, p: false };
  const kd = (e) => { if (e.code === 'Space' || e.code === 'KeyE' || e.code === 'Enter') HOLD.k = true; }, ku = (e) => { if (e.code === 'Space' || e.code === 'KeyE' || e.code === 'Enter') HOLD.k = false; };
  const pd = () => { HOLD.p = true; }, pu = () => { HOLD.p = false; };
  addEventListener('keydown', kd); addEventListener('keyup', ku); addEventListener('pointerdown', pd); addEventListener('pointerup', pu); addEventListener('pointercancel', pu);
  W.keep({ dispose: () => { removeEventListener('keydown', kd); removeEventListener('keyup', ku); removeEventListener('pointerdown', pd); removeEventListener('pointerup', pu); removeEventListener('pointercancel', pu); } });

  // -- lightning: a bolt over the sea, the whole tower lit for an instant, thunder after it; Moss presses against your legs
  const LT = { next: 6, t: 9, bolt: -1, x: 0, strikes: 0 };
  const strike = (S, o = {}) => {
    LT.t = 0; LT.strikes++; LT.next = ST.lit ? 99 : 10 + Math.random() * 8;
    LT.bolt = (Math.random() * 3) | 0; LT.x = C.x + (Math.random() - 0.3) * 60;
    bolts.forEach((b, j) => { BOLT.s.look(b, 0); if (j === LT.bolt) { BOLT.s.move(b, LT.x, 70); BOLT.s.size(b, 70 * W.F('wv' + (4 + j)).aspect * (Math.random() < 0.5 ? -1 : 1), 70); } });
    const inside = ST.phase === 'in';
    after(o.delay || 0.7 + Math.random() * 0.8, () => {
      SND.thunder(o.g || 1, inside); C.shake = Math.max(C.shake, inside ? 0.6 : 0.8);
      if (o.then) o.then(S);
      // the first big ones frighten Moss; after that he only flattens his ears
      if (D.scared < 2 && (o.scare || (D.scared === 1 && ST.phase === 'in' && SEGS[ST.seg].k >= 2)) && !D.mode && S.pet <= 0 && ST.phase !== 'dawn') { D.mode = 'scared'; D.t = 0; D.scared++; }
      else S.dogAlert = 1.5;
    });
  };
  // -- the walk in: the door at the tower's foot
  W.interact({ x: DOOR - 0.3, r: 0.75, hint: 'open the door', y: 2.6, when: () => ST.phase === 'out', onAct: (S) => { touch(S, DOOR + 0.3, { busy: 1.6, reach: 1.2, alert: 0 }); SND.creak(); after(0.9, () => cutIn(S)); } });
  const cutIn = (S) => {
    ST.cut = true; S.fadeTo = 1; S.fadeRate = 1.8;
    after(0.7, () => {
      ST.phase = 'in'; ST.seg = TOWER0; S.px = TX - 3.0; S.py = F0.Y; S.vel = 0; S.facing = 1; ST.snap = true; D.s = routeS(TOWER0, S.px + 1.1); D.v = 0;
      S.dog.x = S.px + 1.1; S.dog.y = F0.Y; S.dog.facing = 1;
      show(); S.fadeTo = 0; S.fadeRate = 0.9; after(0.9, () => { ST.cut = false; });
      setPose(KPL, KEEP.i, 1); after(1.2, () => say('The keeper had fallen on the stairs. Her lamp was out, and a little boat was still out in the storm.', 9));
      after(6, () => { if (KEEP.st === 0) setPose(KPL, KEEP.i, 0); });
      SND.kettle(true); KET.st = 1; LT.next = Math.max(LT.next, 12);
    });
  };
  // -- the kettle: whistling on the range until it is lifted off; the keeper laughs her thanks
  W.interact({ x: KET.x - 0.25, r: 1.2, hint: 'take the kettle off', y: KET.y + 1.4, when: () => KET.st === 1 && onSeg('floor', 0), onAct: (S) => {
    touch(S, KET.x, { busy: 1.4, reach: 1.1, alert: 0 }); KET.st = 2;
    after(0.45, () => { SND.kettle(false); SND.tap(); FU.s.look(KET.a, 0); FU.s.look(KET.b, 1); FU.s.move(KET.b, KET.x - 0.24, KET.y); KEEP.st = 1; setPose(KPL, KEEP.i, 2); after(3, () => setPose(KPL, KEEP.i, 3)); after(6.5, () => setPose(KPL, KEEP.i, 0)); });
  } });
  // -- the cat: Moss finds her by the warm range; she sits up, bats his nose, and curls up again
  const CT = { st: 0, t: 0 };
  // -- the storeroom: on the first thunder in here the ship painting falls; hang it back up
  W.interact({ x: PIC.x - 0.5, r: 0.9, hint: 'hang the picture back up', y: PIC.y + 0.5, when: () => PIC.st === 2 && onSeg('floor', 1), onAct: (S) => { touch(S, PIC.x, { busy: 1.8, reach: 1.5, kneel: 0.5, alert: 0 }); PIC.st = 3; PIC.t = 0; } });
  // -- the logbook: forty years of one line a night; Moss takes the chance to try the bed
  W.interact({ x: LOG.x - 0.5, r: 0.9, hint: 'read the logbook', y: F2.Y + 2.2, when: () => LOG.st === 0 && onSeg('floor', 2), onAct: (S) => {
    touch(S, LOG.x, { busy: 2.4, reach: 1.6, look: 4, alert: 0 }); LOG.st = 1; SND.page(); FU.s.look(LOG.a, 0); FU.s.look(LOG.b, 1);
    after(0.8, () => say('Forty years in her logbook, one line a night: Lamp lit. All well.', 8));
    if (!D.mode) { D.mode = 'bed'; D.t = 0; }
  } });
  // -- the watch room: the shutters bang in the gale; latch them
  W.interact({ x: (WIN.x0 + WIN.x1) / 2 - 0.5, r: 0.9, hint: 'latch the shutters', y: WIN.y1 + 0.4, when: () => SH.st === 0 && onSeg('floor', 3), onAct: (S) => { touch(S, (WIN.x0 + WIN.x1) / 2, { busy: 1.6, reach: 1.4, look: 2, alert: 0 }); SH.st = 1; SH.t = 0; } });
  // -- the lamp: wind the clockwork (hold), light the wick from Grandpa's lantern
  const LP = { st: 0, p: 0, t: 0, tap: 0, rT: 0, tick: 0 };
  W.interact({ x: CRANK.x - 0.4, r: 2.0, hint: 'wind the clockwork', y: LAMP.Y + 2.15, when: () => LP.st === 0 && onSeg('floor', 4), onAct: (S) => { LP.st = 1; LP.t = 0; hint(TOUCH ? 'hold your finger down to wind' : 'hold  space  to wind', 8); } });
  W.interact({ x: LENS.x - 0.55, r: 2.0, hint: 'light the wick', y: LAMP.Y + 2.15, when: () => LP.st === 2 && onSeg('floor', 4), onAct: (S) => { touch(S, LENS.x - 0.1, { busy: 2.6, reach: 2.2, look: 3, alert: 0 }); LP.st = 3; LP.t = 0; } });
  // -- Moss after thunder: pet him and he settles
  W.interact({ x: () => S0 ? S0.dog.x : -999, r: 1.6, hint: 'calm Moss', when: () => D.mode === 'scared' && D.t > 0.6, onAct: (S) => { S.pet = 2.8; audio.pant(); D.calm = 1; } });
  // -- the morning: the keeper's hug and Moss's biscuit; the boy on the jetty
  W.interact({ x: KX - 0.7, r: 1.6, hint: 'hug', y: shore(KX) + 2.85, when: () => KO.st === 1, onAct: (S) => { KO.st = 2; KO.t = 0; } });
  W.interact({ x: BX - 1.3, r: 1.8, hint: 'wave back', y: J + 2.3, when: () => BOY.wave === 1, onAct: (S) => { touch(S, BX, { busy: 1.4, reach: 1.3, look: 2, alert: 0 }); BOY.wave = 2; BOY.t = 0; S.dogBark = true; } });

  // what is shown when
  function show() {
    const ph = ST.phase;
    for (const m of INT) m.visible = ph === 'in';
    for (const m of EXT) m.visible = ph !== 'in';
    for (const m of DAWN) m.visible = ph === 'dawn';
    for (const m of FRONT) m.visible = ph !== 'in';
    for (const m of NIGHT) m.visible = ph !== 'dawn';
    rainB.mesh.visible = ph === 'out'; rainF.mesh.visible = ph === 'out';
    water.mesh.visible = ph === 'dawn'; W.water = ph === 'dawn' ? water : null;
    gullsFar.u.uAlpha.value = ph === 'dawn' ? 0.85 : 0;
    for (const [l, k, i] of lightsK) l.i = ph === 'in' ? i : 0;
    EX.s.look(exN, ph === 'dawn' ? 0 : 1); EX.s.look(exD, ph === 'dawn' ? 1 : 0);
  }
  show();

  // the route coordinate in the tower (for Moss, who runs the same stairs a little ahead)
  function routeS(i, x) { const g = SEGS[i]; return g.s0 + (x - g.a) * g.dir; }
  function atS(s) { for (let i = TOWER0; i <= TOWER1; i++) { const g = SEGS[i]; if (s <= g.s0 + g.L || i === TOWER1) return [i, g.a + clamp(s - g.s0, 0, g.L) * g.dir]; } return [TOWER0, SEGS[TOWER0].a]; }

  // ---------------- the path's rules (main.js hooks)
  W.bar = (S, nx) => {
    S0 = S; if (ST.cut) return S.px;
    const g = SEGS[ST.seg], u = (nx - g.a) * g.dir;
    if (u > g.L || (g.L === undefined && u > abs(g.b - g.a))) { if (g.inTower && ST.seg < TOWER1) ST.seg++; return g.b; }
    if (u < 0) { if (g.inTower && ST.seg > TOWER0) ST.seg--; return g.a; }
    return nx;
  };
  W.routeWant = (S, want, inp, keys) => {
    HOLD.keys = keys;   // the game's own key state too (the test harness presses keys without DOM events)
    const g = SEGS[ST.seg]; if (!g || !g.inTower) return want;
    if (S.pet > 0 || S.busy > 0) return 0;
    const f = (inp.r || keys.ArrowUp || keys.KeyW ? 1 : 0) - (inp.l || keys.ArrowDown || keys.KeyS ? 1 : 0);
    return f * g.dir;
  };
  W.speedK = (S) => { const g = SEGS[ST.seg]; if (g.kind === 'flight') return 0.8; if (ST.phase === 'out' && S.vel > 0) return 1 - 0.42 * ST.gust; if (ST.phase === 'dawn') return clamp((STOP - S.px) / 1.4, 0.12, 1); return 1; };
  const camSteps = (dx) => { const S = S0; return treadH(SEGS[ST.seg], S.px + dx) - S.py; };
  const dogSteps = (dx) => { const d = S0.dog; return treadH(SEGS[D.seg], d.x + dx) - d.y; };
  W.camIn = { steps: null, lean: 0, wind: 0 }; W.dogIn = null;

  // ---------------- Moss, in the tower (and for the biscuit)
  const mv = (d, tx, dt, sp) => { const dx = tx - d.x, ad = abs(dx); const v = ad > 0.04 ? Math.min(sp, Math.sqrt(2 * 3 * ad) + 0.2) : 0; d.speed=(window.__nexoraSpeedMul?__nexoraSpeedMul(lerp(d.speed, v, ease(dt, 8))):(lerp(d.speed, v, ease(dt, 8)))); if (ad > 0.03) { d.facing = Math.sign(dx); d.x += Math.sign(dx) * Math.min(ad, d.speed * dt); } d.animSpeed=(window.__nexoraSpeedMul?__nexoraSpeedMul(d.speed):(d.speed)); return ad < 0.06; };
  W.dogCtl = (S, d, dt) => {
    S0 = S; D.t += dt;
    if (ST.phase === 'dawn') {
      W.dogIn = null;
      if (D.mode !== 'biscuit') return false;
      d.sniff = d.lie = d.alert = d.lookBack = false; d.pant = false;
      const at = mv(d, KX - 0.62, dt, 3); d.y = shore(d.x); d.z = lerp(d.z, 0.2, ease(dt, 3));
      if (at) { d.facing = 1; d.sit = true; d.wag = 1; } else { d.sit = false; d.wag = 0.6; }
      return true;
    }
    if (ST.phase === 'out') {
      W.dogIn = { wind: 0.95 * (0.5 + 0.5 * ST.gust) };
      if (S.dog.x > DOOR + 0.4) S.dog.x = DOOR + 0.4;
      if (D.mode !== 'scared') return false;
    }
    d.sniff = false; d.lie = false; d.lookBack = false; d.pant = false; d.bark = false;
    const sw = ST.phase === 'in' ? routeS(ST.seg, S.px) : 0, gs = SEGS[ST.seg], fr = S.facing * (gs.dir || 1);
    let ts, still = false;
    const onFl = gs.kind === 'flight' || (D.seg && SEGS[D.seg] && SEGS[D.seg].kind === 'flight');   // on the stairs he keeps a step or two clear of the camper's legs (they merged into one shape)
    if (S.pet > 0) ts = sw + (onFl ? 1.05 : 0.8) * fr;
    else if (D.mode === 'scared') ts = sw + (onFl ? 1.15 : 0.3) * fr;
    else if (D.mode === 'cat') ts = routeS(TOWER0, CAT.x - 0.62);
    else if (D.mode === 'bed') ts = routeS(segOf('floor', 2), TX - 2.4);
    else if (D.mode === 'lamp') ts = routeS(segOf('floor', 4), PED.x + 0.75);
    else {   // a little ahead; on a flight further (at 1.3 m his body merged with the camper's legs on the treads)
      const fl = onFl, mvR = Math.sign(S.vel) * (gs.dir || 1);
      if (abs(S.vel) > 0.3) D.ahead = (fl ? 1.75 : 1.3) * mvR; ts = sw + (abs(S.vel) > 0.3 ? D.ahead : Math.sign(D.ahead) * (fl ? 1.6 : 0.95));
    }
    // the path doubles back at every landing: a place a little ahead along it can stand right over the camper (Moss merged with the
    // climbing legs at the stairwell); there he goes on until he is clear of them
    if (ST.phase === 'in' && D.mode !== 'cat' && D.mode !== 'bed' && D.mode !== 'lamp') { const dir = Math.sign(ts - sw) || 1; for (let k = 0; k < 40; k++) { const [i2, x2] = atS(ts); if (i2 === ST.seg || abs(x2 - S.px) >= 1.0) break; ts += 0.1 * dir; } }
    if (ST.phase === 'out') {   // frightened on the headland: right up against the camper's legs
      mv(d, S.px + 0.3 * S.facing, dt, 3.5); d.y = outGround(d.x); d.z = lerp(d.z, 0.28, ease(dt, 4)); D.seg = 0;
    } else {
      ts = clamp(ts, 0, SEGS[TOWER1].s0 + SEGS[TOWER1].L);
      const ds = ts - D.s, vT = Math.sign(ds) * Math.min(D.mode ? 3.2 : 4.4, Math.sqrt(2 * 5 * abs(ds)));
      D.v = abs(ds) < 0.03 ? 0 : lerp(D.v, vT, ease(dt, 8)); D.s += D.v * dt; if ((ts - D.s) * ds < 0) { D.s = ts; D.v = 0; }
      const [i, x] = atS(D.s), g = SEGS[i]; D.seg = i;
      d.x = x; d.y = g.y(x); d.speed=(window.__nexoraSpeedMul?__nexoraSpeedMul(d.animSpeed = abs(D.v)):(d.animSpeed = abs(D.v)));
      if (abs(D.v) > 0.15) d.facing = Math.sign(D.v) * g.dir || d.facing;
      still = abs(D.v) < 0.2;
      d.z = lerp(d.z, g.kind === 'flight' ? -0.1 : S.pet > 0 ? -0.3 : 0.38, ease(dt, 3));
      W.dogIn = { steps: dogSteps, tilt: g.kind === 'flight' ? Math.atan(g.r / g.run) * 0.55 * (d.facing === g.dir ? 1 : -1) * (still ? 0.6 : 1) : 0 };
    }
    d.sit = false; d.wag = 0.35; d.alert = false;
    if (S.pet > 0 && abs(d.x - S.px) < 1.2) { d.facing = Math.sign(S.px - d.x) || d.facing; d.sit = true; d.wag = 1; if (D.mode === 'scared' && D.calm) { D.mode = null; D.calm = 0; } }
    else if (D.mode === 'scared') { d.facing = S.facing; d.wag = 0.02; d.alert = false; W.dogIn = { ...(W.dogIn || {}), wind: 0.9, lookAt: S.px - d.x }; if (D.t > 14) D.mode = null; }
    else if (D.mode === 'cat') {
      const at = abs(d.x - (CAT.x - 0.62)) < 0.08;
      if (at) { if (!D.at) D.at = D.t; d.facing = 1; const u = D.t - D.at; d.sniff = u < 1.6; d.wag = 0.6; if (u > 2.2 && !D.j) { D.j = true; S.dogJump = true; SND.hiss(); } if (u > 3.6) { D.mode = null; D.at = 0; D.j = false; S.dogShake = true; } }
    } else if (D.mode === 'bed') {
      const at = abs(d.x - (TX - 2.4)) < 0.08;
      if (at) { if (!D.at) { D.at = D.t; S.dogJump = true; } const u = Math.min(1, (D.t - D.at) / 0.45); d.y += 0.5 * sm(u) + 0.25 * sin(Math.PI * u); d.z = 0.05; d.lie = u >= 1; d.wag = 0.5; d.facing = 1; W.dogIn = { tilt: 0 }; }
      if (!onSeg('floor', 2) || D.t > 16) { D.mode = null; D.at = 0; }
    } else if (D.mode === 'lamp') { if (abs(d.x - (PED.x + 0.75)) < 0.1) { d.facing = -1; d.sit = true; d.wag = ST.lit ? 0.9 : 0.4; d.alert = !ST.lit; } }
    else { d.sit = still && D.t > 2 && !(abs(S.vel) > 0.3); d.wag = still ? 0.6 : 0.3; if (abs(d.x - S.px) > 0.4 && still) d.facing = Math.sign(S.px - d.x); }
    if (ST.phase === 'in' && D.mode !== 'bed' && !d.sit) d.y = d.y;   // (feet go on the treads through dogIn.steps)
    return true;
  };

  // ================================================================ every frame
  const camT = W.gfx.cam, base = { amb: new THREE.Vector3() };
  let lastFloor = -1, storySaid = { dawn: false };
  W.ticks.push((S, dt, T) => {
    S0 = S; SND.init();
    for (let i = timers.length - 1; i >= 0; i--) { timers[i].t -= dt; if (timers[i].t <= 0) timers.splice(i, 1)[0].f(); }
    if (ST.hintT > 0) { ST.hintT -= dt; if (ST.hintT <= 0) document.getElementById('hint').style.opacity = 0; }
    const ph = ST.phase, g = SEGS[ST.seg];
    if (g.kind === 'flight' && !ST.climbHint) { ST.climbHint = true; hint(TOUCH ? 'keep holding right to climb' : 'keep holding  →  to climb', 4); }
    // ---- the palette: storm outside, lamplight inside, the morning
    ST.palP = lerp(ST.palP, ph === 'out' ? 0 : ph === 'in' ? 0.5 : 1, ease(dt, ph === 'dawn' ? 0.5 : 2.5)); S.palP = ST.palP;
    // ---- the gale: gusts with lulls between
    ST.gT = (ST.gT || 0) - dt;
    if (ST.gT <= 0) { ST.gT = 2.5 + Math.random() * 4; ST.gA = ph === 'dawn' ? 0.1 : 0.55 + Math.random() * 0.45; ST.gD = 1.2 + Math.random() * 1.8; ST.gS = 0; }
    ST.gS = (ST.gS || 0) + dt; const gEnv = ST.gS < ST.gD ? sin(Math.PI * Math.min(1, ST.gS / ST.gD)) : 0;
    ST.gust = lerp(ST.gust, (ST.gA || 0) * gEnv, ease(dt, 4));
    const gust = ph === 'dawn' ? 0 : ST.gust, outside = ph === 'out';
    U.uWind.value = ph === 'dawn' ? 0.5 : 1.4 + 2.6 * gust;
    W.d.windAmt = ph === 'out' ? 0.65 + 0.35 * gust : ph === 'in' ? 0.18 + 0.12 * gust : 0.15;
    audio.setStorm(ST.lit ? 1 : 0);
    // inside, the lamplit plaster is near white: at full bloom its haze lay over Moss (pale, the chest and the treads showing through
    // him). The rooms get little bloom (the palette's 0.4); the lit lamp's vista over the sea gets it back
    if (ph === 'in' && ST.vista > 0) W.gfx.post.uBloom.value = lerp(W.gfx.post.uBloom.value, 1.1, sm(ST.vista));
    // in the tower the caption goes to the top of the frame: along the bottom it lay over the kitchen, the keeper and the kettle
    // (world.js resets the class every frame before this tick, so it never outlives the cut-in)
    if (ph === 'in' && ST.vista < 0.05) document.body.classList.add('seated');
    // the walker leans into the gusts; when standing still a strong one shoves them back a step
    W.camIn.lean = outside && S.vel > 0.2 ? 0.26 * gust : 0; W.camIn.wind = outside ? -(0.5 + 0.5 * gust) : ph === 'in' && SH.st === 0 && onSeg('floor', 3) ? -0.3 : 0;
    W.camIn.steps = ph === 'in' ? camSteps : null;
    if (outside && abs(S.vel) < 0.15 && !(S.busy > 0) && S.state === 'play') S.px = Math.max(START - 2.5, S.px - 0.32 * gust * gust * dt);
    // ---- rain
    const rv = [-5 - 7 * gust, -12]; rainB.u.uV.value.set(...rv); rainF.u.uV.value.set(...rv); rainT.u.uV.value.set(...rv);
    rainB.u.uO.value.set(C.x, C.y + 2, -12); rainF.u.uO.value.set(C.x, C.y + 1, 3); rainT.u.uO.value.set(C.x, C.y + 2, -14);
    const rainK = ST.lit ? Math.max(0, 1 - (ST.litT || 0) / 14) : 1; rainB.u.uAlpha.value = rainB.a0 * rainK; rainF.u.uAlpha.value = rainF.a0 * rainK; rainT.u.uAlpha.value = rainT.a0 * rainK;
    // ---- breakers on the rocks and far out on the reef
    // (a plume waiting for its first burst has a negative clock: unclamped, sm() of it grew the spray sheet to a screen-wide veil of
    // negative alpha that hid the sea and sky for the chapter's first seconds: r5 adv6-14)
    for (const p of plumes) {
      p.t += dt * (ph === 'dawn' ? 0.4 : 1); if (p.t > p.p) { p.t -= p.p; if (ph === 'out' && abs(p.x - S.px) < 16) SND.crash(0.7 + 0.5 * gust); if (ph === 'out') sprayP.emit(p.x, 1.2 + Math.random(), { n: 8, spread: 2.2, sy: 1, vx: -4 - 4 * gust, vs: 2, up: 1.2, grav: -2.2, size: 0.05, life: 1.8, alpha: 0.6, drag: 0.4 }); }
      const u = Math.max(0, p.t) / 1.6, k = u < 1 ? u : 1, a = u < 1 && ph === 'out' ? sin(Math.PI * Math.min(1, u * 1.4)) * (1 - sstep(0.5, 1, u)) : 0;
      const h = p.h * (0.25 + 0.9 * sm(Math.min(1, k * 1.6)));
      SR.s.size(p.i, h * W.F('wv0').aspect * 0.9, h); SR.s.look(p.i, a * 0.85); SR.s.move(p.i, p.x - k * 1.2 * (1 + gust), -2.6 + k * 0.3);
    }
    FARW.s.mesh.visible = ph === 'out';   // seen past the lamplit tower (warm light, the camera far back over the sea) these huge far
                                          // plumes stood in the sea as see-through brown slabs; the painted sea has breakers of its own
    for (const p of farW) {
      p.t += dt; if (p.t > p.p) p.t -= p.p; const u = p.t / 2.4, a = u < 1 ? sin(Math.PI * u) * 0.6 : 0, h = p.h * (0.3 + 0.8 * Math.min(1, u * 1.5));
      FARW.s.size(p.i, h * 0.95, h); FARW.s.move(p.i, p.x, -9); FARW.s.look(p.i, a * 0.55);
    }
    // ---- lightning
    if (ph !== 'dawn') { LT.next -= dt; if (LT.next <= 0) strike(S); }
    LT.t += dt;
    const fl = LT.t < 0.5 ? Math.max(0, 1 - LT.t / 0.09) + 0.75 * Math.max(0, 1 - abs(LT.t - 0.2) / 0.07) + 0.35 * Math.max(0, 1 - abs(LT.t - 0.34) / 0.05) : 0;
    ST.flash = Math.min(1.2, fl);
    bolts.forEach((b, j) => BOLT.s.look(b, j === LT.bolt ? Math.min(1, fl * 1.4) * (LT.t < 0.45 ? 1 : 0) : 0));
    const q = W.q, inK = ph === 'in' ? 0.45 : 1;
    U.uAmb.value.set(q.amb[0] + ST.flash * 0.9 * inK, q.amb[1] + ST.flash * 0.95 * inK, q.amb[2] + ST.flash * 1.15 * inK);
    if (W.bd) W.bd.u.uTint.value.set(1 + ST.flash * 1.4, 1 + ST.flash * 1.45, 1 + ST.flash * 1.7);
    rainB.u.uFlash.value = rainF.u.uFlash.value = rainT.u.uFlash.value = ST.flash * 0.6;
    FLASH.s.move(flashI, C.x, C.y + 4); FLASH.s.look(flashI, ST.flash * (ph === 'in' ? 0.05 : 0.1));
    // ---- the boat out in the storm: climbing and sliding the swells; after the beam reaches it, it turns for home
    {
      const bob = sin(T * 0.9) * 0.6 + sin(T * 1.7) * 0.25, pitch = sin(T * 0.9 + 0.8);
      let home = TX + 20;
      if (W.gfx.w < W.gfx.h && ph === 'in') { const p0 = W.gfx.project(TX + 10, BOATY, BOATZ)[0], p1 = W.gfx.project(TX + 11, BOATY, BOATZ)[0]; if (p1 > p0) home = clamp(TX + 10 + (0.74 - p0) / (p1 - p0), TX + 8, TX + 20); }   // portrait: where it shows right of the tower
      BT.x = lerp(BT.x, ST.lit ? home : TX + 30 + 2 * sin(T * 0.05), ease(dt, 0.05));
      const by = BOATY + bob, tn = sm(BT.turn), hS = 5.5 + 2 * tn;
      BL.s.move(BT.a, BT.x, by); BL.s.move(BT.b, BT.x, by); BL.s.move(BT.f, BT.x, by - 0.1); BTG.s.move(BT.sp, BT.x + 0.5, BOATY - 0.6 + bob * 0.5);
      for (const [i, n] of [[BT.a, 'bt0'], [BT.b, 'bt1'], [BT.f, 'btf']]) BL.s.size(i, hS * W.F(n).aspect, hS);
      // (the turn to face the light is a quick change of painting: crossfaded over the whole turn the side views stood beside the
      // bow view as a see-through ghost boat; the two side views likewise swap on the crest instead of blending through each other)
      const sw = sstep(0.42, 0.58, BT.turn), sd = sstep(-0.12, 0.12, pitch);
      BL.s.look(BT.a, (1 - sw) * sd); BL.s.look(BT.b, (1 - sw) * (1 - sd)); BL.s.look(BT.f, sw);
      // seen from inside the tower the far sea took the lamplit room's brown fog: these keep their own storm colours
      { const fo = ph === 'in' ? 0.04 : -1; if (fo >= 0) { for (const i of [BT.a, BT.b, BT.f]) BL.s.aLook[i * 4] = fo; for (const p of farW) FARW.s.aLook[p.i * 4] = fo; BL.s.at[4].needsUpdate = FARW.s.at[4].needsUpdate = true; ST.fogIn = true; }
        else if (ST.fogIn) { ST.fogIn = false; for (const i of [BT.a, BT.b, BT.f]) BL.s.aLook[i * 4] = 0.25; for (const p of farW) FARW.s.aLook[p.i * 4] = 0.35; BL.s.at[4].needsUpdate = FARW.s.at[4].needsUpdate = true; } }
      BL.s.rot(BT.a, 0.08 * pitch); BL.s.rot(BT.b, -0.08 * pitch); BL.s.rot(BT.f, 0.06 * sin(T * 1.3));
      const spr = Math.max(0, sin(T * 0.9 + 2.4)); BTG.s.size(BT.sp, 4 * spr * 0.95, 4 * spr + 0.01); BTG.s.look(BT.sp, 0.5 * spr * (ph === 'dawn' ? 0 : 1));
      BTG.s.move(BT.g, BT.x + (tn > 0.5 ? 0 : 0.6), by + hS * 0.82); BTG.s.look(BT.g, 0.35 + 0.15 * sin(T * 5) * sin(T * 2.1));
    }
    // ---- outside: the tower's lamp at dawn
    { const a = ph === 'dawn' ? 1 : 0; EXG.s.look(exGlow[0], a * 0.5 * (0.9 + 0.1 * sin(T * 3))); EXG.s.look(exGlow[1], a * 0.18); }
    if (ph === 'out' && S.dog.x > DOOR + 0.4) S.dog.x = DOOR + 0.4;
    if (ph === 'dawn' && S.dog.x < TX + 4.4) S.dog.x = TX + 4.4;
    if (ph === 'dawn' && S.dog.x > DOGMAX) { S.dog.x = DOGMAX; S.dog.y = shore(DOGMAX); }
    // ---------------- inside
    if (ph === 'in') {
      const fk = g.k + (g.kind === 'flight' ? 0.5 : 0);
      for (const [l, k, i, gI] of lightsK) { const on = abs(k - fk) <= 1.01 ? 1 : 0; l.i = i * on; LG.s.look(gI, 0.1 * on * (0.9 + 0.1 * sin(T * 7 + k))); }
      W.shadows.s.look(0, g.kind === 'flight' ? 0.25 : 0.8); W.shadows.s.look(1, D.seg && SEGS[D.seg].kind === 'flight' ? 0.2 : 0.7);
      // the kettle's steam and whistle
      if (KET.st === 1) { if (Math.random() < dt * 9) W.puff(KET.x - 0.24, KET.y + 0.29, { n: 1, name: 'steam', size: 0.1, grow: 3, up: 0.6, vx: -0.6, spread: 0.08, life: 1.6, alpha: 0.4, grav: 0.15, z: 0.05 }); SND.kettleVol(g.k === 0 && g.kind === 'floor' ? 1 : g.k === 0 ? 0.5 : 0.15); }
      // the cat, once: Moss comes nose to nose; she sits up, swats, curls up again
      if (CT.st === 0 && g.k === 0 && g.kind === 'floor' && S.px > TX - 1 && !D.mode && S.pet <= 0) { CT.st = 1; CT.t = 0; D.mode = 'cat'; D.t = 0; D.at = 0; }
      if (CT.st === 1) { CT.t += dt; const u = D.at ? D.t - D.at : -1; setPose(CTL, CAT.i, u < 0.4 ? 0 : u < 2.1 ? 1 : u < 3.4 ? 2 : 1); if (D.mode !== 'cat' && CT.t > 2) { CT.st = 2; CT.t = 0; } }
      else if (CT.st === 2) { CT.t += dt; if (CT.t > 3) { setPose(CTL, CAT.i, 0); CT.st = 3; } }
      // entering a floor
      const floorNow = g.kind === 'floor' ? g.k : -1;
      if (floorNow !== lastFloor && floorNow >= 0) {
        lastFloor = floorNow;
        if (floorNow === 1 && PIC.st === 0) { PIC.st = 1; strike(S, { delay: 0.5, scare: true, g: 1.2, then: () => { PIC.t = 0; PIC.st = 1.5; SND.clatter(); } }); }
        if (floorNow === 3 && !ST.boatSaid) { ST.boatSaid = true; notice(S, WIN.x1, 3, 2); }
        if (floorNow === 4 && !D.mode) { D.mode = 'lamp'; D.t = 0; }
      }
      // the picture: it slides down the wall and lands crooked against it; hung back, it is nudged straight
      if (PIC.st === 1.5) { PIC.t += dt; const u = clamp(PIC.t / 0.45, 0, 1); PICL.s.move(PIC.i, PIC.x + 0.1 * u, lerp(PIC.y, F1.Y + BACK + PIC.h * 0.92, u * u)); PICL.s.rot(PIC.i, -0.42 * sm(u)); if (u >= 1) { PIC.st = 2; S.dogAlert = 1; } }
      if (PIC.st === 3) { PIC.t += dt; const u = clamp((PIC.t - 0.6) / 0.6, 0, 1); PICL.s.move(PIC.i, PIC.x + 0.1 * (1 - u), lerp(F1.Y + BACK + PIC.h * 0.92, PIC.y, sm(u)) + 0.08 * sin(Math.PI * u)); PICL.s.rot(PIC.i, lerp(-0.42, 0.06, sm(u)) * (PIC.t < 1.6 ? 1 : Math.max(0, 1 - (PIC.t - 1.6) * 3))); if (PIC.t > 1.2 && !PIC.k) { PIC.k = 1; SND.tap(); } if (PIC.t > 1.9 && !PIC.k2) { PIC.k2 = 1; SND.tap(); S.dogJump = true; PIC.st = 4; } }
      // the shutters: swing out on the gusts and bang shut; latched, they only rattle
      for (let j = 0; j < 2; j++) {
        if (SH.st === 0) { const want = 1.35 * (0.3 + 0.7 * gust) + 0.25 * sin(T * 1.7 + j * 2); SH.v[j] += ((want - SH.a[j]) * 9 - SH.v[j] * 1.6) * dt; SH.a[j] += SH.v[j] * dt; if (SH.a[j] < 0) { if (SH.v[j] < -1.2 && g.k >= 2) SND.bang(clamp(-SH.v[j] / 5, 0.2, 1) * (g.k === 3 ? 1 : 0.4)); SH.a[j] = 0; SH.v[j] = -SH.v[j] * 0.3; } }
        else { SH.t += dt; SH.a[j] = lerp(SH.a[j], 0, ease(dt, 6)) + (SH.t > 0.8 ? 0.01 * gust * sin(T * 31 + j) : 0); }
        const c = cos(clamp(SH.a[j], 0, 2.6)), w = SH.hW * Math.max(0.04, abs(c));
        SHL.s.size(SH.i[j], w, SH.h); SHL.s.frame(SH.i[j], W.F('lp3'), (j === 1) !== (c < 0)); SHL.s.look(SH.i[j], 1, c < 0 ? 0.6 : 1);
      }
      if (SH.st === 1 && SH.t > 0.55 && !SH.k) { SH.k = 1; SND.bang(0.6); after(0.15, () => SND.latch()); S.dogAlert = 0; }
      if (SH.st === 0 && g.k === 3 && Math.max(SH.a[0], SH.a[1]) > 0.5 && Math.random() < dt * 30 * gust) rainIn.emit(lerp(WIN.x0, WIN.x1, Math.random()), lerp(WIN.y0, WIN.y1, Math.random()), { n: 1, spread: 0.05, vx: -3 - 3 * gust, vs: 0.8, up: -0.3, grav: -3, size: 0.03, life: 0.7, alpha: 0.7, drag: 0.2 });
      // ---- the lamp
      if (LP.st === 1) {
        // a step to the crank, then winding while the key (or a finger) is held; taps help too
        const tx = CRANK.x - 0.42;
        if (abs(S.px - tx) > 0.06 && !LP.at) { S.auto = Math.sign(tx - S.px); if (abs(S.px - tx) < 0.12) S.px = tx; }
        else {
          if (!LP.at) { LP.at = 1; S.auto = 0; S.vel = 0; S.px = tx; S.facing = 1; }
          const held = HOLD.k || HOLD.p || !!(HOLD.keys && (HOLD.keys.Space || HOLD.keys.KeyE || HOLD.keys.Enter)); S.busy = 0.25; S.busyX = CRANK.x;
          if (held && !LP.prev) LP.tap = 0.35; LP.prev = held;
          LP.tap = Math.max(0, LP.tap - dt);
          const on = held || LP.tap > 0;
          if (on) { LP.p = Math.min(1, LP.p + dt / 3.2); CRANK.a -= dt * 7.5; LP.rT -= dt; if (LP.rT <= 0) { LP.rT = 0.28; S.reachT = 0.14; } LP.tick -= dt; if (LP.tick <= 0) { LP.tick = 0.21; SND.tick(); } }
          LR.s.rot(CRANK.i, CRANK.a); WEIGHT.lift = LP.p;
          if (LP.p >= 1) { LP.st = 2; S.busy = 0; LP.spin = 0.25; document.getElementById('hint').style.opacity = 0; SND.latch(); }
        }
      }
      // the lens turns once wound: a gleam slides across its prisms
      if (LP.st >= 2) { LP.spin = Math.min(1, (LP.spin || 0) + dt * 0.2); LP.ph = (LP.ph || 0) + dt * 0.32 * LP.spin; const u = LP.ph % 1, gx = LENS.x + (u - 0.5) * LW * 0.9, ga = sin(Math.PI * u); LGL.s.move(gleam, gx, LENS.y); LGL.s.look(gleam, ga * (ST.lit ? 0.6 : 0.22)); }
      WL.s.move(WEIGHT.i, WEIGHT.x, WEIGHT.y + 0.5 * sm(WEIGHT.lift) + (LP.st === 1 && (HOLD.k || HOLD.p) ? 0.004 * sin(T * 40) : 0));   // wound up: it rises, the chain drawing up into the floor above (the floor's front edge hides it)
      if (LP.st === 3) {
        LP.t += dt;
        if (LP.t > 0.9 && !LP.w) { LP.w = 1; SND.whoosh(); SPK.emit(LENS.x, LENS.y - 0.1, { n: 10, spread: 0.12, up: 1.2, vs: 1.2, grav: -1, size: 0.04, life: 1.0, alpha: 0.9 }); }
        const u = clamp((LP.t - 0.9) / 2.2, 0, 1);
        LGL.s.size(flame, 0.3 + 0.9 * u, 0.3 + 0.9 * u); LGL.s.look(flame, u); lensLight.i = 2.2 * u;
        if (u >= 1) { LP.st = 4; ST.lit = true; ST.litT = 0; D.mode = 'lamp'; }
      }
      if (ST.lit) {
        ST.litT += dt; const lt = ST.litT; S.busy = Math.max(S.busy || 0, 0.2); if (lt > 3) S.facing = 1;   // they stay and watch the beam go out
        // the beam sweeps; the lens blazes as it faces us
        const th = lt * 0.62 + 2.2, s = sin(th), c = cos(th), len = 58 * abs(s) + 6, side = s >= 0 ? 0 : 1, hgt = 7 + 15 * abs(s)  /* r3: at 160 m long only the beam's first, even-width metres were in frame: a flat white bar; shorter, its cone and falloff show */, on = sm(clamp(lt / 1.5, 0, 1));
        for (let k = 0; k < 2; k++) { BEAM.s.size(beams[k], len, hgt); BEAM.s.look(beams[k], k === side ? on * 2.4 * (0.45 + 0.55 * Math.max(0, -c)) * (0.5 + 0.5 * abs(s)) : 0); }
        const fw = Math.pow(Math.max(0, c), 8);
        LGL.s.look(lensGlow, on * (0.25 + 0.9 * fw)); LGL.s.size(lensGlow, 3.6 + 6 * fw, 3.6 + 6 * fw); lensLight.i = 2.2 + 1.5 * fw;
        // the vista: the camera draws back over the sea; the beam finds the boat and it turns for home
        if (lt > 2.2) ST.vista = Math.min(1, ST.vista + dt / 3.5);
        if (lt > 5.5) BT.turn = Math.min(1, BT.turn + dt / 2.2);
        if (lt > 6.8 && !ST.horn) { ST.horn = true; SND.horn(0.9); }
        if (lt > 7.6 && !ST.litSaid) { ST.litSaid = true; say('I lit the wick from Grandpa’s lantern. Out on the black water, the little boat turned toward the light.', 9); }
        if (lt > 9) LT.next = 99;
        if (lt > 17.5 && !ST.out) { ST.out = true; cutDawn(S); }
      }
    }
    // ---------------- the morning
    if (ph === 'dawn') {
      ST.dawnT = (ST.dawnT || 0) + dt;
      ST.dawnOpen = lerp(ST.dawnOpen || 0, ST.dawnT < 4 ? 1 : 0, ease(dt, 0.6));
      if (ST.dawnT > 2.5 && !storySaid.dawn) { storySaid.dawn = true; say('By morning the storm had blown itself out, and the boat was home.', 8); }
      // the keeper waits on the shore; arms open as we come; the hug; then a biscuit for Moss
      if (KO.st === 0 && S.px > KX - 4.2) { KO.st = 1; setPose(PL, KO.i, 2); }
      if (KO.st === 2) {
        KO.t += dt; const tx = KX - 0.32;
        if (abs(S.px - tx) > 0.05 && KO.t < 3) { S.auto = Math.sign(tx - S.px); if (abs(S.px - tx) < 0.1) S.px = tx; }
        else {
          if (!KO.in) { KO.in = 1; KO.t = 0; S.auto = 0; S.vel = 0; S.px = tx; S.facing = 1; setPose(PL, KO.i, -1); HUG.s.look(hugI, 1); }
          S.busy = 0.2; S.reachT = 0.2;
          if (KO.t > 2.8) { KO.st = 3; KO.t = 0; HUG.s.look(hugI, 0); setPose(PL, KO.i, 0); S.busy = 0; S.auto = -1; after(0.35, () => { S.auto = 0; }); }
        }
      }
      if (KO.st === 3) {
        KO.t += dt;
        if (KO.t > 0.8 && !KO.b) { KO.b = 1; setPose(PL, KO.i, 3); D.mode = 'biscuit'; D.t = 0; notice(S, KX - 0.6, 3, 0); }
        if (KO.b && abs(S.dog.x - (KX - 0.62)) < 0.12 && !KO.c) { KO.c = KO.t; }
        if (KO.c && KO.t - KO.c > 1.1 && !KO.d) { KO.d = 1; SND.crunch(); S.dogJump = true; setPose(PL, KO.i, 0); }
        if (KO.d && KO.t - KO.c > 3.2) { KO.st = 4; D.mode = null; S.dogShake = true; }
      }
      if (KO.st >= 4 && S.px > KX + 2.5) setPose(PL, KO.i, sin(T * 7) > 0 ? 1 : 0);
      // the fisherman waves (rope over his shoulder between), the boy waves both arms until we wave back
      const nearJ = S.px > FX - 9;
      if (nearJ && BOY.wave === 0) BOY.wave = 1;
      BOY.t += dt;
      const boyUp = BOY.wave === 1 ? sin(T * 6) > -0.2 : BOY.wave === 2 && BOY.t < 2.5 ? sin(T * 8) > -0.3 : false;
      setPose(PL, BOY.i, boyUp ? 0 : 1); PL.s.move(BOY.i[0], BX, J - 0.03 + (BOY.wave === 2 && BOY.t < 2.5 ? 0.12 * abs(sin(T * 8)) : 0));
      setPose(PL, FI.i, nearJ && (BOY.wave < 2 || BOY.t < 3) ? (sin(T * 3.4) > 0 ? 0 : 1) : 2);
    }
    // ---------------- Moss's thunder fright: a hint the first time
    if (D.mode === 'scared' && D.t > 0.7 && D.scared === 1 && !ST.calmHint) { ST.calmHint = true; }
  });
  // test hook: jump to a segment of the path (W.storm.go(seg, x)), or straight into the morning
  W.storm = { ST, SEGS, LP, CRANK, LENS, go: (i, x) => { const S = S0, g = SEGS[i]; ST.phase = i === DAWNSEG ? 'dawn' : g.inTower ? 'in' : 'out'; ST.seg = i; S.px = x !== undefined ? x : g.a; S.py = g.y(S.px); S.vel = 0; ST.snap = true; if (g.inTower) { D.s = routeS(i, S.px) + 0.9; } S.dog.x = S.px + 0.9; show(); }, dawn: () => cutDawn(S0) };
  // ---------------- the cut to the morning
  const cutDawn = (S) => {
    ST.cut = true; S.fadeTo = 1; S.fadeRate = 0.5; W.gfx.post.uFadeC.value.set(0.98, 0.86, 0.7);
    after(2.4, () => {
      ST.phase = 'dawn'; ST.seg = DAWNSEG; ST.vista = 0; S.px = TX + 4.6; S.py = shore(S.px); S.vel = 0; S.facing = 1; S.lantern = false; ST.snap = true; ST.dawnT = 0; ST.dawnOpen = 1;
      S.dog.x = S.px + 1.2; S.dog.y = shore(S.dog.x); D.mode = null;
      W.camIn = { steps: null, lean: 0, wind: 0 }; W.dogIn = null;
      show(); ST.cut = false; S.fadeTo = 0; S.fadeRate = 0.35;
    });
  };
}

// ------------------------------------------------------------------ the chapter
export const stormDef = {
  // between Glowtide Cove (they landed below the lighthouse) and the Coast Line (the afternoon train inland)
  id: 'storm', num: 'VI', title: 'Storm Light', sub: 'the lighthouse, before dawn', len: END + 4, start: START, min: START - 2.5, end: END, endKind: 'walk', storm: true,
  audio: Math.max(0, audio.biomeNames.indexOf('Storm Light')), surface: 'rock', surfaceAt: () => (ST.phase === 'in' ? 'wood' : 'rock'), seed: 83,
  look: { sunZ: -0.5, key: 0.14, rim: 0.4, rays: 0, dof: 0, cir: 0, con: 1.06, vig: 0.42, lightK: 1 }, fade: '#f6dcb4', fadeIn: '#1c1a3a', windAmt: 0.8,
  ground: stormGround, camRock: stormCam,
  P: { light: '#ffd8a6', shade: '#141a30', dir: 1,
    pine: ['#1c2a30', '#2a4040', '#4f6a5a', '#8aa080'], leaf: ['#22302a', '#3a5038', '#6a8048', '#b0c070'], trunk: ['#241c1c', '#6a5040'],
    rock: ['#2a2e3a', '#4a5260', '#8a90a0'], grass: ['#2a3a34', '#4a5a48', '#8a9a70'], moss: '#5a6a48', snow: ['#7f9fc5', '#c5d8ea', '#f6faff'], cloud: ['#8a90b0', '#2a2e4a'] },
  keys: [
    { at: 0, top: '#151a2c', mid: '#2a3048', bot: '#454a62', sun: [0.62, 0.62], discC: '#000000', sunR: 0.0001, glow: 0, sat: 1.0, tint: [0.96, 0.98, 1.05], sunC: '#9aa6c8', fog: '#2a3048', amb: [0.62, 0.66, 0.84], bloom: 1.1, wind: 1.8, backMix: 0, rays: 0, rim: 0.35, key: 0.1 },
    { at: 0.5, top: '#151a2c', mid: '#2a3048', bot: '#454a62', sun: [0.62, 0.62], discC: '#000000', sunR: 0.0001, glow: 0, sat: 1.04, tint: [1.03, 1.0, 0.96], sunC: '#ffc890', fog: '#3a2c2a', amb: [0.74, 0.64, 0.56], bloom: 0.4, wind: 0.4, backMix: 0, rays: 0, rim: 0.25, key: 0.12 },
    { at: 1, top: '#5a7ab0', mid: '#e8b88a', bot: '#f8d8a8', sun: [0.78, 0.6], discC: '#fff6e0', sunR: 0.0001, glow: 0, sat: 1.08, tint: [1.04, 1.0, 0.95], sunC: '#ffd59a', fog: '#efc8a2', amb: [1.04, 0.95, 0.86], bloom: 1.05, wind: 0.5, backMix: 1, rays: 0.45, rim: 0.7, key: 0.3 },
  ],
  story: [{ x: START + 1, text: 'The storm came in off the sea before dawn. Up on the headland, the lighthouse had gone dark.', dur: 9 }],
  build: stormBuild,
};
