;(function(){try{if(typeof window==='undefined')return;window.__nexoraSrc=window.__nexoraSrc||{q:[],reg:function(c,g,s,n){this.q.push(['reg',c,g,s,n]);},regObj:function(g,n){this.q.push(['obj',g,n]);},block:function(){return false;}};window.__nexoraSrcBlock=function(c){try{return !!(window.__nexoraSrc&&window.__nexoraSrc.block&&window.__nexoraSrc.block(c));}catch(e){return false;}};window.__nexoraSpeedMul=window.__nexoraSpeedMul||function(v){try{if(window.__nexoraSrcBlock('speed')&&typeof v==='number'&&isFinite(v)&&v>0&&v<1000){window.__nexoraSpeedMulAt=Date.now();return v*((window.__NEXORA_MOD_CONFIG__||{}).speedMultiplier||1.5);}}catch(e){}return v;};}catch(e){}})();
// Chapter: The Coast Line, an afternoon by train. Between Glowtide Cove and Ember Canyon the camper and Moss ride a little
// old steam train inland, from the sea to the desert. The chapter is played INSIDE the moving train: a cutaway of five painted
// carriages (back to front: third class, second class, the baggage van, the dining car, first class) that the walker crosses
// door by door, while the painted world rushes past outside the windows. Nothing outside belongs to a place on the walk:
// the land streams by in route coordinates (s = world x + the distance travelled, R), on two kinds of layers:
//   Pan    a painted strip on a quad at depth z that follows the camera and samples its painting at s (mirrored repeat):
//          the far panorama (crossfaded between places), the verges each side of the track, the track itself, the bridge girder,
//          the tunnel wall. Gaps (the gorge, the tunnel) are masked in route coordinates.
//   Lane   a pool of painted sprites at depth z: trees, poles, barns, mesas... chosen for the land (biome) at their route
//          coordinate as they enter on the right, and gone off the left. Set pieces (gorge cliffs, trestle towers, the
//          tunnel's hill, the halt) are events at fixed route coordinates.
// The journey's places are a little machine (ST.stage) gated by where the walker is, so the bridge comes while they are on
// the open gangway and the tunnel while they sit over cocoa; the palette (S.palP) follows the places, not the walk.
// Shared engine hooks used: def.camRock (main.js: the carriage rocks and jolts), def.train (main.js: S.dogWind / S.camWind
// make Moss's ears and the scarf stream), Camper3D `wind` (chars3d.js).
import * as PT from './paint.js';
import { U, THREE, PREMULT } from './gfx.js';
import { audio } from './audio.js';
import { touch, notice, hung, Pool } from './life.js';
const sin = Math.sin, cos = Math.cos, abs = Math.abs, clamp = (v, a, b) => (v < a ? a : v > b ? b : v), lerp = (a, b, t) => a + (b - a) * t;
const smoothstep = (a, b, x) => sm(clamp((x - a) / (b - a), 0, 1)), sm = (t) => t * t * (3 - 2 * t), sstep = (a, b, x) => sm(clamp((x - a) / (b - a), 0, 1)), ease = (dt, r) => 1 - Math.exp(-dt * r);

// ------------------------------------------------------------------ the train (metres; y = 0 is the aisle floor)
const PPM = 285, CAR_W = 3400 / PPM, STEP = CAR_W - 0.06, WB = -1.39;   // painted shells: pixels per metre, length, coupling step, wheel bottom = rail top
const CARS = ['carE', 'carA', 'carB', 'carC', 'carD'];
const cx0 = (k) => k * STEP;                                 // a carriage's left end
const TRAIN_END = cx0(4) + 11.62;                            // the front platform of the first-class carriage
const BAL = [0.3, 1.16, 10.77, 11.62];                       // local: rear platform, interior, front platform
const PX0 = 88;                                              // the halt, where they step off (a set of its own, far to the right)
export const TRAIN = { PX0, TRAIN_END };
// state the chapter definition reads (ground, camera, rocking)
const ST = { seat: 0, seatX: -99, bridge: 0, platform: false, jolt: 0, joltV: 0, roll: 0, rollV: 0, started: 0, vista: 0 };
export function trainGround(x) {
  if (x > PX0 - 20) return 0;
  let y = 0;
  for (let k = 0; k < 5; k++) {   // the open platforms sit a hand lower than the aisle
    const l = x - cx0(k);
    if (l > -0.4 && l < 1.25) y = -0.06 * sstep(1.25, 1.05, l);
    else if (l > 10.7 && l < 12.3) y = -0.06 * sstep(10.7, 10.9, l);
  }
  if (ST.seat > 0) y += 0.31 * ST.seat * Math.max(0, 1 - abs(x - ST.seatX) / 0.22);   // the chair at the cocoa table
  return y;
}
export function trainCam(x) {
  if (ST.platform) return { zoom: 0.9, lift: -0.3 };
  if (ST.vista > 0) return { zoom: lerp(0.72, 1.75, ST.vista), lift: lerp(-0.95, -4.3, ST.vista) };
  if (x < 2.8 && ST.started < 1) return { zoom: 1.0, lift: -0.6 };   // the opening: the sea behind the last carriage
  return { zoom: 0.72, lift: -0.95 };
}
// the carriage on its rails: a jolt at each rail joint and a slow roll; the camera rides with the world outside
export function trainRock(S, W, gfx, dt) {
  const cam = gfx.cam, k = ST.platform ? 0 : 1;
  ST.joltV += (-140 * ST.jolt - 13 * ST.joltV) * dt; ST.jolt += ST.joltV * dt;
  const t = S.t, v = (ST.V || 0) / 11;
  const roll = k * v * (0.0028 * sin(t * 1.21) + 0.0016 * sin(t * 2.73 + 1) + 0.001 * sin(t * 0.37));
  cam.position.y += k * (ST.jolt + v * 0.006 * sin(t * 9.1) * sin(t * 1.7));
  // portrait, waiting on the front platform by the tender: the walking lead kept the camera 2.3 m ahead, so the pair sat squeezed
  // against the left edge for the whole desert crossing; ease the frame back so they stand a little left of centre, tender beside them
  const nar = cam.aspect < 1 && !ST.platform ? sstep(TRAIN_END - 3, TRAIN_END - 0.8, S.px) : 0;
  ST.camShift = lerp(ST.camShift || 0, -1.9 * nar, ease(dt, 1.5));
  cam.position.x += ST.camShift;
  cam.rotation.z += roll;
  cam.updateMatrixWorld();
}

// ------------------------------------------------------------------ painted strips that stream past
const PAN_VS = `varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`;
const PAN_FS = `
uniform sampler2D uA, uB; uniform vec4 uTA, uTB, uRng, uGap; uniform float uMix, uSplit, uSW, uR, uAlpha, uFog, uBright, uTop;
uniform vec3 uAmb, uFogC, uTint; varying vec3 vW;
vec4 tap(sampler2D t, vec4 T, float s){
  float v = (vW.y - T.z) / T.w;
  vec2 uv = vec2(s / T.x + T.y, clamp(v, .003, .997));
  vec4 c = texture2D(t, uv);
  c *= smoothstep(-.3, 0., v);   // below the painted strip it melts away into the land behind (never stretched into streaks)
  return c * (1. - smoothstep(1. - uTop, 1., v)) * step(v, 1.);
}
float inside(vec4 r, float s){ return smoothstep(r.x, r.y, s) * (1. - smoothstep(r.z, r.w, s)); }
void main(){
  float s = vW.x + uR;
  vec4 c = tap(uA, uTA, s);
  float b = max(uMix, smoothstep(uSplit - uSW, uSplit + uSW, s));
  if (b > 0.) c = mix(c, tap(uB, uTB, s), b);
  float m = inside(uRng, s) * (1. - inside(uGap, s)) * uAlpha;
  vec3 col = c.rgb * uAmb * uBright * uTint;
  col = mix(col, uFogC * c.a, uFog);
  gl_FragColor = vec4(col, c.a) * m;
}`;
const FAR = 1e7, NOGAP = [FAR, FAR + 1, FAR + 2, FAR + 3], ALL = [-FAR - 1, -FAR, FAR, FAR + 1];
class Pan {
  // o: {yLo, yHi (quad), top (fade at the painting's top, 0..1), fog, bright, wide (extra width factor)}
  constructor(W, z, o) {
    this.z = z; this.o = o;
    const v4 = (a) => new THREE.Vector4(...a);
    this.u = { uA: { value: null }, uB: { value: null }, uTA: { value: v4([10, 0, 0, 1]) }, uTB: { value: v4([10, 0, 0, 1]) }, uRng: { value: v4(ALL) }, uGap: { value: v4(NOGAP) },
      uMix: { value: 0 }, uSplit: { value: FAR }, uSW: { value: 5 }, uR: { value: 0 }, uAlpha: { value: 1 }, uFog: { value: o.fog || 0 }, uBright: { value: o.bright || 1 }, uTop: { value: o.top || 0.02 },
      uAmb: U.uAmb, uFogC: U.uFogC, uTint: { value: new THREE.Vector3(1, 1, 1) } };
    this.mat = new THREE.ShaderMaterial({ vertexShader: PAN_VS, fragmentShader: PAN_FS, uniforms: this.u, ...PREMULT, side: THREE.DoubleSide });
    this.geo = new THREE.PlaneGeometry(1, 1); this.mesh = new THREE.Mesh(this.geo, this.mat); this.mesh.frustumCulled = false;
    W.add(this.mesh); W.keep(this);
  }
  // spec: {t: texture, tile (m), y0 (world y of the painting's bottom), h (m), off}
  setA(sp) { this.a = sp; this.u.uA.value = sp.t; this.u.uTA.value.set(sp.tile, sp.off || 0, sp.y0, sp.h); if (!this.u.uB.value) this.setB(sp); }
  setB(sp) { this.b = sp; this.u.uB.value = sp.t; this.u.uTB.value.set(sp.tile, sp.off || 0, sp.y0, sp.h); }
  update(camX, hw, R) { const o = this.o; this.mesh.position.set(camX, (o.yLo + o.yHi) / 2, this.z); this.mesh.scale.set(hw * 2 * (o.wide || 1.25) + 4, o.yHi - o.yLo, 1); this.u.uR.value = R; }
  dispose() { this.geo.dispose(); this.mat.dispose(); }
}

// ------------------------------------------------------------------ painted things that stream past
class Lane {
  // pick(s) -> null or {n, h, y, o}: what stands at route coordinate s; gap(s) -> metres to the next one
  constructor(W, z, cap, o) {
    this.W = W; this.z = z; this.o = o; this.L = W.layer(z, { cap: cap + 2, dynamic: true, page: o.page, fog: o.fog || 0 });
    this.items = []; this.free = []; this.ev = []; this.next = null;
    for (let i = 0; i < cap; i++) this.free.push(this.L.put(o.blank, 0, -999, 0.1, { alpha: 0 }));
  }
  spawn(s, p) {
    const i = this.free.pop(); if (i === undefined) return null;
    const f = this.L.fr(p.n), w = p.h * f.aspect, o = this.o;
    this.L.s.set(i, f, s, p.y, this.z + (p.dz || 0), p.h, { fog: o.fog || 0, bright: (p.bright || 1) * (o.bright || 1), root: p.root !== undefined ? p.root : 0.06, flip: !!p.flip, ax: p.ax !== undefined ? p.ax : 0.5, ay: p.ay || 0, alpha: p.alpha !== undefined ? p.alpha : 1, mode: p.mode || 0, sway: p.sway || 0 });
    const it = { i, s, w, y: p.y, p, x: 0, ax: p.ax !== undefined ? p.ax : 0.5 }; this.items.push(it); return it;
  }
  event(n, s, y, h, q = {}) { this.ev.push({ n, s, y, h, ...q }); }
  tick(R, camX, hw) {
    const lo = camX - hw - 6, hi = camX + hw + 6, o = this.o;
    for (let k = this.items.length - 1; k >= 0; k--) {
      const it = this.items[k], x = it.s - R;
      if (x + it.w * (1 - it.ax) < lo - 8) { this.L.s.look(it.i, 0); this.L.s.move(it.i, 0, -999); this.free.push(it.i); this.items.splice(k, 1); continue; }
      this.L.s.move(it.i, x + (it.dx || 0), it.y + (it.dy || 0));
    }
    if (o.pick) {
      if (this.next === null || this.next < R + lo - 30) this.next = R + lo - 10 + Math.random() * 6;
      while (this.next < R + hi + 10) { const s = this.next, p = o.pick(s); if (p) { const it = this.spawn(s, p); if (it) this.L.s.move(it.i, s - R, p.y); } this.next += o.gap(s); }
    }
    for (let k = this.ev.length - 1; k >= 0; k--) {
      const e = this.ev[k], f = this.L.fr(e.n), w = e.h * f.aspect;
      if (e.s - R - w < hi + 10) { this.ev.splice(k, 1); const it = this.spawn(e.s, e); if (it) { it.w = w; this.L.s.move(it.i, e.s - R, e.y); if (e.onSpawn) e.onSpawn(it); } }
    }
  }
  clear() { for (const it of this.items) { this.L.s.look(it.i, 0); this.L.s.move(it.i, 0, -999); this.free.push(it.i); } this.items.length = 0; this.next = null; }
}

// ------------------------------------------------------------------ the train's own sounds (own nodes on the game's output; soft, no constant noise bed)
function trainSound() {
  const A = { ok: false };
  A.init = () => {
    if (A.ok || !audio.ready || !audio.context || !audio.outputNode) return;
    const ctx = audio.context; A.ctx = ctx;
    const n = ctx.sampleRate * 2, buf = ctx.createBuffer(1, n, ctx.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    A.buf = buf;
    A.out = ctx.createGain(); A.out.gain.value = 0.9; A.out.connect(audio.outputNode);
    A.muf = ctx.createBiquadFilter(); A.muf.type = 'lowpass'; A.muf.frequency.value = 1400; A.muf.connect(A.out);   // muffled inside, open on the platforms
    // the wind of the open platforms and an open window: only there
    const wn = ctx.createBufferSource(); wn.buffer = buf; wn.loop = true; const wb = ctx.createBiquadFilter(); wb.type = 'bandpass'; wb.frequency.value = 700; wb.Q.value = 0.6;
    A.windG = ctx.createGain(); A.windG.gain.value = 0; wn.connect(wb); wb.connect(A.windG); A.windG.connect(A.out); wn.start();
    // the run of the wheels: very low and soft, only while moving
    const rn = ctx.createBufferSource(); rn.buffer = buf; rn.loop = true; rn.playbackRate.value = 0.5; const rl = ctx.createBiquadFilter(); rl.type = 'lowpass'; rl.frequency.value = 160;
    A.runG = ctx.createGain(); A.runG.gain.value = 0; rn.connect(rl); rl.connect(A.runG); A.runG.connect(A.muf); rn.start();
    A.ok = true;
  };
  const noiseHit = (t, f, q, g, dec, dest, type = 'bandpass') => {
    const ctx = A.ctx, s = ctx.createBufferSource(); s.buffer = A.buf; const bp = ctx.createBiquadFilter(); bp.type = type; bp.frequency.value = f; bp.Q.value = q;
    const gg = ctx.createGain(); gg.gain.setValueAtTime(0, t); gg.gain.linearRampToValueAtTime(g, t + 0.004); gg.gain.setTargetAtTime(0, t + 0.004, dec);
    s.connect(bp); bp.connect(gg); gg.connect(dest || A.muf); s.start(t, Math.random() * 1.5); s.stop(t + dec * 8 + 0.05); s.onended = () => { s.disconnect(); bp.disconnect(); gg.disconnect(); };
  };
  const tone = (t, f, g, dec, type = 'sine', f1, dest) => {
    const ctx = A.ctx, o = ctx.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t); if (f1) o.frequency.exponentialRampToValueAtTime(f1, t + dec * 2);
    const gg = ctx.createGain(); gg.gain.setValueAtTime(0, t); gg.gain.linearRampToValueAtTime(g, t + 0.005); gg.gain.setTargetAtTime(0, t + 0.005, dec);
    o.connect(gg); gg.connect(dest || A.muf); o.start(t); o.stop(t + dec * 8 + 0.05); o.onended = () => { o.disconnect(); gg.disconnect(); };
  };
  A.clack = (g) => { if (!A.ok) return; const t = A.ctx.currentTime + 0.01; noiseHit(t, 1900, 1.2, 0.09 * g, 0.018); tone(t, 62, 0.16 * g, 0.05, 'sine', 44); };
  A.door = () => { if (!A.ok) return; const t = A.ctx.currentTime + 0.01; tone(t, 110, 0.22, 0.06, 'triangle', 70, A.out); noiseHit(t + 0.06, 2600, 3, 0.08, 0.012, A.out); };
  A.punch = () => { if (!A.ok) return; const t = A.ctx.currentTime + 0.01; for (const dt of [0, 0.22]) { noiseHit(t + dt, 4200, 4, 0.14, 0.008, A.out); tone(t + dt, 1800, 0.03, 0.015, 'square', 900, A.out); } };
  A.clink = () => { if (!A.ok) return; const t = A.ctx.currentTime + 0.01; tone(t, 2637, 0.05, 0.25, 'sine', 0, A.out); tone(t + 0.003, 3951, 0.025, 0.15, 'sine', 0, A.out); tone(t + 0.16, 2489, 0.035, 0.22, 'sine', 0, A.out); };
  A.hiss = (len = 1.6, g = 0.06) => { if (!A.ok) return; const ctx = A.ctx, t = ctx.currentTime + 0.01, s = ctx.createBufferSource(); s.buffer = A.buf; s.loop = true; let hp;try{__nexoraSrc.reg('god',function(){return hp;},function(v){hp=/*nexora*/v;},'hp');}catch(e){}hp=ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 2600; const gg = ctx.createGain();
    gg.gain.setValueAtTime(0, t); gg.gain.linearRampToValueAtTime(g, t + 0.08); gg.gain.setTargetAtTime(0, t + len * 0.6, len * 0.25); s.connect(hp); hp.connect(gg); gg.connect(A.out); s.start(t); s.stop(t + len * 2); s.onended = () => { s.disconnect(); hp.disconnect(); gg.disconnect(); }; };
  A.whistle = (len = 1.3, g = 0.05) => {   // two soft reeds a sixth apart, with a breathy start; from up ahead, so a little muffled
    if (!A.ok) return; const ctx = A.ctx, t = ctx.currentTime + 0.02, lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 2200; lp.connect(A.out);
    for (const [f, k] of [[523.25, 1], [659.25, 0.8], [784, 0.4]]) { const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.setValueAtTime(f * 0.97, t); o.frequency.linearRampToValueAtTime(f, t + 0.12); o.frequency.setValueAtTime(f, t + len); o.frequency.linearRampToValueAtTime(f * 0.985, t + len + 0.3);
      const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = f * 2; bp.Q.value = 1.4; const gg = ctx.createGain(); gg.gain.setValueAtTime(0, t); gg.gain.linearRampToValueAtTime(g * k, t + 0.1); gg.gain.setValueAtTime(g * k, t + len); gg.gain.linearRampToValueAtTime(0, t + len + 0.35);
      o.connect(bp); bp.connect(gg); gg.connect(lp); o.start(t); o.stop(t + len + 0.5); o.onended = () => { o.disconnect(); bp.disconnect(); gg.disconnect(); }; }
    noiseHit(t, 1800, 0.8, g * 0.6, 0.12, lp); setTimeout(() => lp.disconnect(), (len + 1.5) * 1000);
  };
  A.set = (inside, wind, V) => {
    if (!A.ok) return; const now = A.ctx.currentTime;
    A.muf.frequency.setTargetAtTime(inside ? 1100 : 4200, now, 0.25);
    A.windG.gain.setTargetAtTime(0.05 * wind, now, 0.4);
    A.runG.gain.setTargetAtTime(0.035 * clamp(V / 11, 0, 1) * (inside ? 1 : 1.5), now, 0.5);
  };
  return A;
}

// ------------------------------------------------------------------ build
export async function trainBuild(W) {
  const R0 = W.R, pick = (a) => a[(R0() * a.length) | 0];
  Object.assign(ST, { seat: 0, seatX: -99, bridge: 0, platform: false, jolt: 0, joltV: 0, roll: 0, started: 0, vista: 0, V: 11, smK: 1 });
  await W.loadArt('train');
  W.common();
  // the gorge's cliffs are cut off square on their land side (kb1 left, kb3 right): that end melts into the land in a ragged fade,
  // and the ballast's bottom rows fade out (clamped, they ran down into the verge as a fringe of streaks)
  const fray = (n, side, frac, bottom) => {
    const im = W.imgs[n]; if (!im) return; const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const g = c.getContext('2d'); g.drawImage(im, 0, 0);
    const d = g.getImageData(0, 0, c.width, c.height), a = d.data, w = c.width, h = c.height, nz = (u, k) => 0.5 * sin(u * 13.1 + k) + 0.3 * sin(u * 31.7 + 2 * k) + 0.2 * sin(u * 71.3 + 3 * k);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      let m = 1;
      if (side) { const u = side < 0 ? x / w : 1 - x / w, e = frac * (1 + 0.35 * nz(y / h, 1)); m *= lerp(1, sstep(0.02, e, u), sstep(0.17, 0.25, y / h)); }   // (only the rock and turf: the pines along the top stay whole)
      if (bottom) { const v = 1 - y / h, e = bottom * (1 + 0.5 * nz(x / w * 9, 4)); m *= sstep(0.0, e, v); }
      if (m < 1) a[(y * w + x) * 4 + 3] *= m;
    }
    g.putImageData(d, 0, 0); W.imgs[n] = c;
  };
  fray('kb1', -1, 0.3); fray('kb3', 1, 0.3); fray('vgtrack', 0, 0, 0.3);
  const meta = await (await fetch('art/train/shells.json', { cache: 'no-cache' })).json();
  W.def('steam', 48, 48, (c, w, h) => PT.softDot(c, w, h, '#fbf4ea', 0.75));
  W.def('mote', 32, 32, (c, w, h) => PT.softDot(c, w, h, '#fff0cc', 1));
  W.def('chad', 16, 16, (c, w, h) => PT.softDot(c, w, h, '#fffaf0', 1));
  // ---- art onto atlas pages: 1 the land outside, 2-3 the carriages, 4 the people and their things, 5 the big set pieces
  for (const n of ['kc0', 'kc1', 'kc3', 'kc5', 'kc8', 'kf0', 'kf1', 'kf2', 'kf3', 'kf5', 'kd2', 'kd3', 'kd4', 'kd10', 'ks0', 'ks1']) W.art(n, 420, { leaf: /kc0|kc1|kf0|kf1|kf2|kf3/.test(n) ? 0.5 : undefined });
  for (const n of ['kc2', 'kf8', 'kd9', 'kd0', 'kd1', 'ks2']) W.art(n, 380);
  for (const n of ['kc4', 'kc6', 'kc7', 'kf4', 'kf6', 'kf7', 'kd5', 'kd6', 'kd7', 'kd8', 'ks3', 'ks4', 'ks5', 'ks6']) W.art(n, 220, { leaf: /kc4|kc7|kf7|kd7|kd8/.test(n) ? -0.4 : undefined });
  for (let i = 0; i < 7; i++) W.art('sm' + i, 200);
  await W.breathe();
  CARS.slice(0, 3).forEach((n) => W.art(n, 0, { page: 2 }));
  await W.breathe();
  ['carC', 'carD', 'coachX'].forEach((n) => W.art(n, 0, { page: 3 }));
  await W.breathe();
  for (const n of ['pa0', 'pa1', 'pa2', 'pa3', 'pa4', 'pa6', 'pbfarm', 'pb6', 'pb7', 'pc0', 'pc1', 'pc2', 'pc3', 'pc4', 'pc5', 'pc6']) W.art(n, 520, { page: 4 });
  for (const n of ['pb0', 'pb1', 'pb2', 'pb3', 'pb4']) W.art(n, 620, { page: 4 });
  for (const n of ['pr0', 'pr1', 'pr2', 'pr6', 'pr7', 'pr8', 'pr9', 'pr10', 'pr11']) W.art(n, 300, { page: 4 });
  for (const n of ['pr3', 'pr4']) W.art(n, 360, { page: 4 }); W.art('pacap', 120, { page: 4 });
  await W.breathe();
  W.art('loco', 0, { page: 5 }); W.art('kb0', 1100, { page: 5 }); W.art('kb1', 1100, { page: 5 }); W.art('kb3', 1100, { page: 5 }); W.art('kt2', 1100, { page: 5 }); W.art('kt1', 260, { page: 5 });
  await W.breathe();
  // a plank cut from the carriage's own painted platform, to bridge the gap between two carriages
  { const im = W.imgs.carA; W.def('plate', 240, 60, (c, w, h) => c.drawImage(im, 92, 896, 236, 58, 0, 0, w, h), 1, 2); }
  // the cocoa table's middle, drawn again over the seated camper's legs
  for (const n of ['pc1', 'pc2']) { const im = W.imgs[n]; W.def(n + 't', Math.round(im.width * 0.44), im.height, (c, w, h) => c.drawImage(im, im.width * 0.28, 0, im.width * 0.44, im.height, 0, 0, w, h), 1, 4); }

  // ---- textures for the streaming strips
  const texOf = (img, rep) => { const t = new THREE.Texture(img); t.premultiplyAlpha = true; t.colorSpace = THREE.NoColorSpace; t.wrapS = THREE.MirroredRepeatWrapping; t.wrapT = THREE.ClampToEdgeWrapping; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.anisotropy = 4; t.needsUpdate = true; W.keep(t); return t; };
  const backT = (n) => { const t = W.tex[n]; t.wrapS = THREE.MirroredRepeatWrapping; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.needsUpdate = true; return t; };
  const FH = 330, fspec = (n, hz) => ({ t: backT(n), tile: FH * W.man.back[n][0] / W.man.back[n][1], y0: 1.0 - hz * FH, h: FH, off: R0() });
  // The gorge painting turned in a mirror where it repeats: mirror-image pines and a Rorschach cliff stood right above the train
  // (a phone saw the axis for ~25 s). It repeats plainly instead: its right end runs on into its left start across an irregular
  // cut that follows where the two ends look most alike (image quilting), softened over a few px. Both ends are pine-topped cliff,
  // so the cut does not show. The other far paintings keep the mirror: their ends differ (sky bands), a cut would show there.
  const seamless = (n) => {
    const img = W.tex[n].image, w = img.width, h = img.height, k = Math.round(w * 0.12), f = 10, cw = w - k;
    const c0 = document.createElement('canvas'); c0.width = w; c0.height = h; const g0 = c0.getContext('2d', { willReadFrequently: true }); g0.drawImage(img, 0, 0);
    const A = g0.getImageData(0, 0, w, h).data, E = new Float32Array(h * k), C = new Float32Array(h * k), B = new Int8Array(h * k), path = new Int32Array(h);
    for (let y = 0; y < h; y++) for (let x = 0; x < k; x++) { const i = (y * w + w - k + x) * 4, j = (y * w + x) * 4; let e = 0; for (let q = 0; q < 3; q++) { const d = A[i + q] - A[j + q]; e += d * d; } E[y * k + x] = e; }
    for (let y = 0; y < h; y++) for (let x = 0; x < k; x++) { const r = y * k, m = (E[r + Math.max(0, x - 1)] + E[r + x] + E[r + Math.min(k - 1, x + 1)]) / 3, ed = Math.min(x, k - 1 - x); C[r + x] = m + (ed < 40 ? (40 - ed) * 2000 : 0); }
    for (let y = 1; y < h; y++) for (let x = 0; x < k; x++) { const p = (y - 1) * k; let bj = 0, bv = C[p + x]; if (x > 0 && C[p + x - 1] < bv) { bv = C[p + x - 1]; bj = -1; } if (x < k - 1 && C[p + x + 1] < bv) { bv = C[p + x + 1]; bj = 1; } C[y * k + x] += bv; B[y * k + x] = bj; }
    { let bx = 0; for (let x = 1; x < k; x++) if (C[(h - 1) * k + x] < C[(h - 1) * k + bx]) bx = x; path[h - 1] = bx; for (let y = h - 1; y > 0; y--) path[y - 1] = path[y] + B[y * k + path[y]]; }
    const c = document.createElement('canvas'); c.width = cw; c.height = h; const g = c.getContext('2d'); g.drawImage(img, k, 0, w - 2 * k, h, k, 0, w - 2 * k, h);
    const O = g.createImageData(k, h), o = O.data;
    for (let y = 0; y < h; y++) for (let x = 0; x < k; x++) { const t = Math.min(1, Math.max(0, (x - path[y] + f) / (2 * f))), i = (y * w + w - k + x) * 4, j = (y * w + x) * 4, d = (y * k + x) * 4; for (let q = 0; q < 3; q++) o[d + q] = A[i + q] * (1 - t) + A[j + q] * t; o[d + 3] = 255; }
    g.putImageData(O, 0, 0);
    const t = new THREE.CanvasTexture(c); t.wrapS = THREE.RepeatWrapping; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.needsUpdate = true; W.keep(t);
    return { t, tile: FH * cw / h };
  };
  const FARS = { coast: fspec('fcoast', 0.46), farm: fspec('ffarm', 0.63), gorge: { ...fspec('fgorge', 0.52), ...seamless('fgorge') }, desert: fspec('fdesert', 0.53), dusk: fspec('fdusk', 0.53) };
  FARS.hills = FARS.farm; FARS.tunnel = FARS.farm; FARS.station = FARS.dusk;
  const trims = {};   // the strips lose a few pixels at each end: their cut edges would show as a seam where the mirrored repeat turns
  const trimmed = (n) => trims[n] || (trims[n] = (() => { const im = W.imgs[n], e = Math.round(im.width * 0.006) + 3, c = document.createElement('canvas'); c.width = im.width - 2 * e; c.height = im.height; c.getContext('2d').drawImage(im, e, 0, c.width, im.height, 0, 0, c.width, im.height); return c; })());
  const strip = (n, h, top) => { const im = trimmed(n); return { t: texOf(im), tile: h * im.width / im.height, y0: top - h, h }; };
  const VNEAR = { coast: strip('vgcoast', 3.0, -0.72), farm: strip('vgfarm', 2.8, -0.74), desert: strip('vgdesert', 2.9, -0.78) };
  const VMID = { coast: strip('vgcoast', 4.2, 0.1), farm: strip('vgfarm', 3.8, -0.1), desert: strip('vgdesert', 3.8, -0.3) };
  const VFAR = { coast: strip('vgcoast', 1.4, -1.0), farm: strip('vgfarm', 1.3, -1.02), desert: strip('vgdesert', 1.4, -1.05) };
  for (const V of [VNEAR, VFAR, VMID]) { V.hills = V.farm; V.gorge = V.farm; V.tunnel = V.farm; V.station = V.desert; }
  const TRACK = strip('vgtrack', 0.5, WB + 0.02), GIRDER = strip('kb4', 1.9, -1.52), TWALL = strip('kt0', 13, 9.5);

  // ================================================================ the route: places along it, and where they begin
  // segs: [{s0, b}] in route coordinates; gaps: the gorge and the tunnel, where there is no land beside the track
  const segs = [{ s0: -1e9, b: 'coast' }];
  const biomeAt = (s) => { let b = segs[0].b; for (const g of segs) if (s >= g.s0) b = g.b; return b; };
  const spans = [];   // {kind, s0, s1}
  const inSpan = (s, pad = 0) => spans.some((p) => s > p.s0 - pad && s < p.s1 + pad);
  const ROUTE = { R: 0, V: 11, Vt: 11 };

  // ================================================================ outside, far to near
  const farP = new Pan(W, -420, { yLo: -260, yHi: 200, top: 0.08, fog: 0.04, bright: 1.0, wide: 1.15 }); farP.setA(FARS.coast);
  const rnd = (a, b) => a + Math.random() * (b - a);
  const choose = (list) => { let t = 0; for (const e of list) t += e[3] || 1; let r = Math.random() * t; for (const e of list) { r -= e[3] || 1; if (r <= 0) return e; } return list[0]; };
  const lanePick = (table, y, o = {}) => (s) => {
    if (inSpan(s, o.pad || 6)) return null; const bm = biomeAt(s), L = table[bm]; if (!L) return null;
    if (o.far && (J.farNext || FARS[bm] !== FARS[J.far])) return null;   // distant things wait for their own land: a barn must never stand in the sea while the far painting is still turning from coast to farms
    const e = choose(L); if (!e) return null; const h = rnd(e[1], e[2]);
    if (J.stopS !== null && h > 2 && s - J.stopS > TRAIN_END - 4 && s - J.stopS < TRAIN_END + 12) return null;   // (nor behind the tender: a yucca grew out of its coal)   // nothing tall comes to rest right behind the door they step off from (a saguaro grew out of the camper's head)
    return { n: e[0], h, y: (e[4] !== undefined ? e[4] : y) - h * 0.03, flip: Math.random() < 0.5 && !e[5], root: 0.08, sway: e[6] || 0, bright: (o.bright || 1) * (bm === 'station' ? 0.62 : bm === 'desert' ? 0.78 : 1) };   // at dusk the pale sage would glow like cotton
  };
  // distant things: sea stacks and a lighthouse in the sea below the cliffs, barns and poplars, buttes and mesas
  const MID = { coast: [['kc5', 15, 22, 2, -16], ['kc3', 18, 22, 0.6, -16, true]], farm: [['kf5', 8, 10, 1.2], ['kf3', 12, 16, 1.4], ['kf0', 6, 8, 1], ['kf1', 6, 8, 1], ['kf4', 3.4, 4.2, 0.8]],
    hills: [['kf3', 12, 16, 2], ['kf1', 6, 8, 1], ['kc0', 6, 8, 1]], desert: [['kd3', 26, 38, 1.2, -5], ['kd4', 15, 22, 1.4, -4], ['kd10', 8, 9.5, 0.5, -3], ['kd5', 5, 7, 0.8, -3]], station: [['kd4', 15, 22, 1, -4], ['kd3', 26, 34, 1, -5]] };
  const midL = new Lane(W, -75, 24, { blank: 'kf0', fog: 0.28, pick: lanePick(MID, -3, { pad: 30, far: true }), gap: (s) => { const b = biomeAt(s); return b === 'coast' ? rnd(35, 90) : b === 'desert' || b === 'station' ? rnd(28, 70) : rnd(12, 34); } });
  const NEAR = { coast: [['kc0', 4.2, 5.4, 2, undefined, false, 0.01], ['kc1', 3, 3.8, 1.5, undefined, false, 0.01], ['kc4', 1.4, 1.9, 1.2], ['kc7', 1.1, 1.5, 1.2], ['kc6', 1.0, 1.3, 0.8]],
    farm: [['kf0', 4.2, 5.4, 2.2, undefined, false, 0.01], ['kf1', 4.4, 5.6, 2.2, undefined, false, 0.01], ['kf2', 2.8, 3.4, 1.2, undefined, false, 0.01], ['kf7', 1.4, 1.8, 1.2], ['kf6', 1.5, 1.7, 0.5], ['kf4', 2.8, 3.4, 0.5]],
    hills: [['kf3', 11, 14, 1.5], ['kf1', 4.4, 5.6, 1.5], ['kc0', 4.2, 5.4, 1.5], ['kf7', 1.4, 1.8, 1], ['kc4', 1.4, 1.9, 1]],
    desert: [['kd0', 5.5, 7, 1.6], ['kd1', 3.2, 4.2, 1.2], ['kd2', 4.5, 5.6, 1.4], ['kd5', 2.2, 3, 0.8], ['kd6', 1.4, 1.8, 0.7], ['kd7', 1.2, 1.6, 1.4], ['kd8', 0.9, 1.2, 1]],
    station: [['kd7', 1.2, 1.6, 1], ['kd1', 3.2, 4.2, 1], ['ks6', 1.0, 1.2, 0.6]] };
  const midV = new Pan(W, -18.5, { yLo: -14, yHi: 1.0, top: 0.02, fog: 0.05, bright: 0.95 }); midV.setA(VMID.coast);   // the land the near trees stand on
  const nearL = new Lane(W, -17, 40, { blank: 'kf0', fog: 0.07, pick: lanePick(NEAR, -2.0), gap: (s) => (biomeAt(s) === 'farm' ? rnd(3.5, 9) : rnd(5, 14)) });
  const POLE = { coast: 'kc2', farm: 'kf8', hills: 'kf8', desert: 'kd9', station: 'kd9' };
  const poleL = new Lane(W, -7, 8, { blank: 'kc2', fog: 0.02, pick: (s) => (inSpan(s, 8) || !POLE[biomeAt(s)] ? null : { n: POLE[biomeAt(s)], h: 8, y: -1.85, root: 0.04 }), gap: () => 31 });
  const BUSH = { coast: [['kc4', 0.9, 1.3], ['kc7', 0.8, 1.1]], farm: [['kf7', 0.9, 1.3], ['kc7', 0.7, 1.0, 0.3]], hills: [['kf7', 0.9, 1.3], ['kc4', 0.9, 1.3]], desert: [['kd7', 0.8, 1.2], ['kd8', 0.6, 0.9], ['kd6', 0.6, 0.9, 0.4]], station: [['kd8', 0.6, 0.9]] };
  const bushL = new Lane(W, -4.6, 14, { blank: 'kc4', pick: lanePick(BUSH, -1.3, { pad: 2, bright: 0.95 }), gap: () => rnd(2.5, 8) });
  const farV = new Pan(W, -4.0, { yLo: -10, yHi: 0.6, top: 0.02, bright: 0.95 }); farV.setA(VFAR.coast);
  // the gorge's walls and the tunnel's hill, just beyond the track; the tunnel wall
  const setL = new Lane(W, -3.2, 8, { blank: 'kb1', page: 5 });
  const tunW = new Pan(W, -2.6, { yLo: -8, yHi: 10, top: 0.0, bright: 2.6 }); tunW.setA(TWALL); tunW.u.uRng.value.set(FAR, FAR + 1, FAR + 2, FAR + 3);   // painted dark already: lifted so the wall reads as it streams past in the lamplight
  const tlampL = new Lane(W, -2.5, 6, { blank: 'kt1', page: 5 });
  const tglowL = new Lane(W, -2.45, 6, { blank: 'glowA' });
  // trestle towers under the train, and the girder along the bridge deck
  const towerL = new Lane(W, -0.9, 8, { blank: 'kb0', page: 5 });
  // the halt, for the stretch where the train slows into it (seen through the windows), and, after the cut, the train itself
  const haltL = new Lane(W, -8, 10, { blank: 'ks1', fog: 0.02 });
  const smokeB = new Lane(W, -1.4, 26, { blank: 'sm0' });
  // the platform scene's standing train
  const XT = W.layer(-3.4, { cap: 6, dynamic: true, page: 3 }), XL = W.layer(-3.39, { cap: 2, dynamic: true, page: 5 });
  const track = new Pan(W, 0.25, { yLo: -12, yHi: WB + 0.04, bright: 0.9 }); track.setA(TRACK);
  const girder = new Pan(W, 0.55, { yLo: -3.6, yHi: -1.5, bright: 0.95 }); girder.setA(GIRDER); girder.u.uRng.value.set(FAR, FAR + 1, FAR + 2, FAR + 3);
  await W.breathe();

  // ================================================================ the halt (where they step off; a set to the right of the train)
  // the water tower stands down by the rails beyond the platform: drawn before the platform, so the platform's edge covers its feet
  const HT = W.layer(-7.6, { cap: 2 }); HT.put('ks1', PX0 + 31, WB - 0.1, 9.5 + (-0.6 - (WB - 0.1)), { root: 0.05 }); HT.s.mesh.visible = false;
  const plat = W.groundRidge({ z: -2.2, fn: () => 0, x0: PX0 - 22, x1: PX0 + 60, step: 0.5, top: PT.v3('#b48a68'), bot: PT.v3('#6a4a3a'), gradH: 2.6, gtex: W.tex.planks, gtexS: 0.32, gdark: 0.6, grain: 0.04, ns: 0.1, slopeK: 0, edge: 0.02, crestAO: 0.2 });
  plat.mesh.visible = false;
  const HL = W.layer(-1.6, { cap: 24 });
  // the station house is painted from a little above: its walls stand back from the porch, so it is set down until the wall's foot meets the boards
  HL.put('ks0', PX0 + 24.5, -0.46, 4.6, { contact: 1.15, gy: -0.12, contactA: 0.55, root: 0.04 });
  HL.put('ks6', PX0 + 30, -0.02, 1.1, { dz: 0.4, contact: 0.8, root: 0.1 });
  HL.put('ks4', PX0 + 19.5, 0, 0.85, { dz: 0.6, contact: 1, root: 0.05 });
  HL.put('ks5', PX0 + 21.8, 0, 0.7, { dz: 0.9, contact: 1, root: 0.06 });
  HL.put('ks3', PX0 + 11.2, 0, 1.15, { dz: 0.5, contact: 1, root: 0.05 });
  HL.put('ks2', PX0 + 15.2, -0.02, 3.8, { dz: 1.2, contact: 0.7, root: 0.03 });
  HL.mesh = HL.s.mesh; HL.mesh.visible = false;
  const haltLights = [W.light(PX0 + 15.25, 3.4, -0.3, [1, 0.72, 0.42], 0, 5, 0.06), W.light(PX0 + 23.2, 1.98, -1.2, [1, 0.7, 0.4], 0, 4, 0.06)];
  const haltGlow = W.layer(-0.3, { cap: 4, dynamic: true });
  const hg = [haltGlow.put('glowA', PX0 + 15.25, 3.5, 1.3, { ax: 0.5, ay: 0.5, mode: 1, alpha: 0 }), haltGlow.put('glowA', PX0 + 23.0, 2.13, 1.2, { ax: 0.5, ay: 0.5, mode: 1, alpha: 0 })];

  // ================================================================ the carriages
  const CL = W.layer(0, { cap: 12, page: 2 }), CL3 = W.layer(0, { cap: 6, page: 3 });
  let shellH;try{__nexoraSrc.reg('ammo',function(){return shellH;},function(v){shellH=/*nexora*/v;},'shellH');}catch(e){}shellH=(n) => W.man.sprites[n][1] / PPM;
  CARS.forEach((n, k) => (k < 3 ? CL : CL3).put(n, cx0(k) + CAR_W / 2, WB, shellH(n), { root: 0 }));
  const LOCO_X = TRAIN_END + 0.32, LOCO_H = 4.75, LOCO_W = LOCO_H * W.F('loco').aspect;   // the engine and its tender, pulling
  { const EL = W.layer(0, { cap: 2, page: 5 }); EL.put('loco', LOCO_X, WB + 0.02, LOCO_H, { root: 0, ax: 0 }); }
  // the plates bridging the carriages
  { const PL = W.layer(0.01, { cap: 6, page: 2 }); for (let k = 0; k < 4; k++) PL.put('plate', cx0(k) + 11.92, -0.13, 0.17, { w: 0.82, root: 0, bright: 0.9 }); }
  // the windows (measured from the paintings), for the light that falls through them and the open one
  const wins = CARS.map((n, k) => (meta[n] ? meta[n].windows : []).filter((r) => r[1] > 0.4).map((r) => ({ x0: cx0(k) + r[0] * CAR_W, x1: cx0(k) + r[2] * CAR_W, y0: WB + r[1] * shellH(n), y1: WB + r[3] * shellH(n) })));
  await W.breathe();

  // ---- furniture and passengers (feet just in front of the back wall, y 0.14)
  const FL = W.layer(-0.05, { cap: 90, dynamic: true, page: 4 });
  const FY = 0.14;
  const SEATS = [];
  const seatPut = (n, x, h, q = {}) => { SEATS.push({ x, hw: 0.5 * h * W.F(n).aspect }); FL.put('shadow', x, FY + 0.06, 0.16, { w: h * W.F(n).aspect * 0.9, ay: 0.5, mode: 3, alpha: 0.45, root: 0 }); return FL.put(n, x, FY, h, { root: 0, ...q }); };
  const lx = (k, l) => cx0(k) + l;
  // car E (third class): the farmer and his wife with their apples, a woman dozing; crates by the stove
  seatPut('pbfarm', lx(0, 4.4), 1.3); FL.put('shadow', lx(0, 5.25), 0.06, 0.12, { w: 0.9, ay: 0.5, mode: 3, alpha: 0.5 }); FL.put('pr10', lx(0, 5.3), 0.02, 0.55, { root: 0 });
  seatPut('pb6', lx(0, 7.7), 1.11);
  FL.put('shadow', lx(0, 9.2), 0.1, 0.14, { w: 0.9, ay: 0.5, mode: 3, alpha: 0.45 }); FL.put('pr6', lx(0, 9.2), 0.08, 0.55, { root: 0 });
  // car A (second class): the old man asleep, the little girl and her mother
  const OLD = { x: lx(1, 3.5) }; FL.put('shadow', OLD.x, FY + 0.06, 0.16, { w: 1.2, ay: 0.5, mode: 3, alpha: 0.45 });
  OLD.a = FL.put('pa0', OLD.x, FY, 1.24, { root: 0 }); OLD.b = FL.put('pa1', OLD.x, FY, 1.164, { root: 0, alpha: 0 });
  const GIRL = { x: lx(1, 6.0) }; FL.put('shadow', GIRL.x, FY + 0.06, 0.16, { w: 1.0, ay: 0.5, mode: 3, alpha: 0.45 });
  const gw2 = 1.10 * W.F('pa2').aspect, gw3 = 1.04 * W.F('pa3').aspect, gR = GIRL.x + gw2 / 2;
  GIRL.a = FL.put('pa2', GIRL.x, FY, 1.10, { root: 0 }); GIRL.b = FL.put('pa3', gR - gw3 / 2, FY, 1.04, { root: 0, alpha: 0 });
  seatPut('pa4', lx(1, 7.75), 1.28);
  // car B (the baggage van): crates, a trunk with the canary, suitcases, the cat's basket, the conductor by his desk
  for (const [n, x, y, h] of [['pr10', lx(2, 5.9), 0.1, 0.62], ['pr9', lx(2, 6.95), 0.1, 0.6], ['pr8', lx(2, 7.95), 0.1, 0.78], ['pr11', lx(2, 3.1), 0.1, 0.62]]) { FL.put('shadow', x, y + 0.02, 0.14, { w: h * W.F(n).aspect * 0.9, ay: 0.5, mode: 3, alpha: 0.5 }); FL.put(n, x, y, h, { root: 0 }); }
  const CAGE = FL.put('pr7', lx(2, 6.95), 0.1 + 0.6 * 0.86, 0.5, { root: 0 });
  const CON = { x: lx(2, 9.0) }; FL.put('shadow', CON.x, FY + 0.03, 0.14, { w: 0.8, ay: 0.5, mode: 3, alpha: 0.5 });
  CON.i = ['pb0', 'pb1', 'pb2'].map((n, k) => FL.put(n, CON.x, FY - 0.04, 1.78, { root: 0, alpha: k ? 0 : 1 }));
  // car C (the dining car): the steward, an old couple at tea, the cocoa table
  const STW = { x: lx(3, 9.85) }; FL.put('shadow', STW.x, FY + 0.03, 0.14, { w: 0.8, ay: 0.5, mode: 3, alpha: 0.5 });
  STW.a = FL.put('pb3', STW.x, FY - 0.04, 1.78, { root: 0, flip: true }); STW.b = FL.put('pb4', STW.x + 0.2, FY - 0.04, 1.78, { root: 0, flip: true, alpha: 0 });
  seatPut('pc0', lx(3, 5.6), 1.26);
  const TBL = { x: lx(3, 8.3) }; FL.put('shadow', TBL.x, FY + 0.05, 0.16, { w: 1.4, ay: 0.5, mode: 3, alpha: 0.45 });
  TBL.a = FL.put('pc1', TBL.x, FY, 0.98, { root: 0 }); TBL.b = FL.put('pc2', TBL.x, FY, 0.98, { root: 0, alpha: 0 });
  // car D (first class): a gentleman with his paper, a father with his sleeping boy, the empty bench under the window, grandmother knitting
  seatPut('pb7', lx(4, 2.9), 1.2); seatPut('pc3', lx(4, 4.6), 1.24);
  const WB_X = lx(4, 6.45); seatPut('pc6', WB_X, 1.05);
  seatPut('pc4', lx(4, 8.15), 1.2);
  await W.breathe();
  // the cat's basket stands on the floor at the aisle's edge
  const CAT = { x: lx(2, 4.6) }; { const BL = W.layer(-0.02, { cap: 5, dynamic: true, page: 4 }); BL.put('shadow', CAT.x, 0.05, 0.12, { w: 0.85, ay: 0.5, mode: 3, alpha: 0.55 }); CAT.L = BL; CAT.i = ['pr0', 'pr1', 'pr2'].map((n, k) => BL.put(n, CAT.x, 0.02, 0.62, { root: 0, alpha: k ? 0 : 1 })); }
  // hanging lamps (they swing as the carriage rocks) and the lights they cast; the dining car has its own painted ones
  const LMP = W.layer(-0.01, { cap: 16, dynamic: true, page: 4 }), lamps = [];
  const LG = W.layer(0.02, { cap: 24, dynamic: true });
  const lampAt = (x, y, n, h) => { const i = LMP.put(n, x, y, h, { ax: 0.5, ay: 1, root: 0 }); const sw = hung(W, LMP, i, { k: 9, c: 0.35, wind: 0.0 }); const g = LG.put('glowA', x, y - h * 0.62, 1.6, { ax: 0.5, ay: 0.5, mode: 1, alpha: 0.1 }); const l = W.light(x, y - h * 0.62, 0.4, [1, 0.74, 0.44], 0.5, 3.2, 0.05); lamps.push({ x, y, h, i, sw, g, l, ph: R0() * 6 }); };
  for (const k of [0, 1, 2, 4]) for (const l of [3.6, 6.1, 8.6]) lampAt(lx(k, l), 2.62, k === 2 ? 'pr4' : 'pr3', k === 2 ? 0.55 : 0.62);
  for (const u of [0.27, 0.5, 0.73]) { const x = lx(3, u * CAR_W); const g = LG.put('glowA', x, 2.45, 1.4, { ax: 0.5, ay: 0.5, mode: 1, alpha: 0.1 }); lamps.push({ x, y: 2.75, h: 0.3, g, l: W.light(x, 2.4, 0.4, [1, 0.74, 0.44], 0.5, 3.2, 0.05), ph: R0() * 6 }); }
  // the cap that falls
  const CAPL = W.layer(0.0, { cap: 3, dynamic: true, page: 4 }); const capSh = CAPL.put('shadow', 0, -99, 0.06, { w: 0.34, ay: 0.5, mode: 3, alpha: 0 }); const capI = CAPL.put('pacap', 0, -99, 0.13, { ax: 0.5, ay: 0.3, alpha: 0, root: 0 });

  // ================================================================ the camper and Moss
  W.actors();
  W.puffs(['steam'], 50);
  // over them: the cocoa table's front (only while they sit at it), the open platforms' near railings are in the paintings
  const OV = W.layer(0.08, { cap: 2, dynamic: true, page: 4 }); const ovA = OV.put('pc1t', TBL.x, FY, 0.98, { root: 0, alpha: 0 }), ovB = OV.put('pc2t', TBL.x, FY, 0.98, { root: 0, alpha: 0 });
  OV.s.mesh.renderOrder = W.camperS.mesh.renderOrder + 0.5;   // the table's front covers the seated camper's legs, but Moss (drawn after the camper) lies in front of it
  // in front of the train: the near verge, the front wall of the gorge, the smoke that blows past low
  // the halt's near boards: the passengers' luggage and the freight waiting along the front of the platform (an empty run of planks
  // filled the lower third of the frame)
  const HF = W.layer(2.0, { cap: 16, page: 4 });
  for (const [n, x, h, dz, fl] of [['pr8', 2.6, 0.82, 0], ['pr11', 3.55, 0.6, 0.2, 1], ['pr10', 12.8, 0.74, 0.1], ['pr9', 19.6, 0.58, 0], ['pr6', 20.5, 0.48, 0.2, 1], ['pr10', 30.5, 0.7, 0.05, 1], ['pr11', 31.3, 0.55, 0.2]])
    HF.put(n, PX0 + x, 0.01, h, { dz, flip: !!fl, contact: 1, contactA: 0.6, root: 0.02 });
  HF.s.mesh.visible = false;
  // the halt platform's near edge: a face of weathered boards, so the floor never runs on under the lens
  const platF = W.ridge({ z: 2.4, fn: () => -0.05, x0: PX0 - 22, x1: PX0 + 60, step: 0.5, top: PT.v3('#6a4a38'), bot: PT.v3('#2a1c1c'), gradH: 1.4, gtex: W.tex.planks, gtexS: 0.7, gdark: 0.35, grain: 0.05, ns: 0.2, edge: 0.03 });
  platF.mesh.visible = false;
  // under the boards' lip a soft shadow, and desert scrub growing up against the platform's face from the track bed (a plain wall of
  // tiled planks filled the bottom of the frame)
  const HN = W.layer(2.41, { cap: 40 });
  for (let x = -20; x < 60; x += 3.2) HN.put('shadow', PX0 + x, -0.05, 0.42, { w: 4.4, ay: 1, mode: 3, alpha: 0.55 });
  for (const [n, x, h, dz, fl] of [['kd6', 0.4, 1.0, 0.5], ['kd7', 5.6, 1.25, 0.7, 1], ['kd1', 9.4, 1.3, 0.6], ['kd6', 16.2, 0.95, 0.65, 1], ['kd7', 23.4, 1.2, 0.55], ['kd1', 27.8, 1.15, 0.7, 1], ['kd6', 34.5, 1.0, 0.6]])
    HN.put(n, PX0 + x, -2.05, h + 0.6, { dz, flip: !!fl, root: 0.15, sway: n === 'kd1' ? 0 : 0.05, bright: 0.62, contact: 0 });
  HN.s.mesh.visible = false;
  const nearV = new Pan(W, 3.0, { yLo: -14, yHi: 0.8, top: 0.02, bright: 0.85 }); nearV.setA(VNEAR.coast);
  const setF = new Lane(W, 3.2, 4, { blank: 'kb1', page: 5 });
  const smokeF = new Lane(W, 1.6, 10, { blank: 'sm0' });
  // the halt's floor and the passengers' bits stay out of the train's frame; dust in the sunlit air inside
  W.particles({ n: 90, kind: 0, box: [26, 2.6, 1.6], y0: 0.3, z0: -0.4, vel: [-0.06, 0.02], wob: [0.2, 0.15, 0.2], size: [0.012, 0.03], col: [1, 0.92, 0.72], alpha: 0.45, tw: 1.2, twAmt: 0.6 });
  const CH = new Pool(W, 0.3, 24, 'chad', 0);
  const WINDP = new Pool(W, 0.2, 40, 'mote', 0);
  await W.breathe();

  // ================================================================ sounds
  const SND = trainSound();
  // the passengers: a murmur that follows the walker car by car (busy in third class and the dining car, hushed in first class,
  // only a little through the doors out on the open platforms), and their small sounds from where they sit (recordings, art/sfx)
  const PAX = { beds: null, t: 0, next: {}, gig: 0 };
  const BUSY = [1.0, 0.72, 0.1, 0.62, 0.36], DINE = [0, 0, 0, 1, 0.08];   // third class, second class, the baggage van, the dining car, first class
  const presence = (x, k) => { const a = cx0(k) + BAL[1], b = cx0(k) + BAL[2], d = x < a ? a - x : x > b ? x - b : 0; return d <= 0 ? 1 : 0.2 * Math.exp(-d / 2.4); };
  const carOf = (x) => clamp(Math.floor(x / STEP), 0, 4), inCar = (x) => { const l = x - cx0(carOf(x)); return l >= BAL[1] && l <= BAL[2]; };
  // a passenger's sound at x: full in the walker's own carriage, through a door it is far and muffled
  const paxAt = (name, x, g, px, o = {}) => {
    const same = carOf(x) === carOf(px) && inCar(px), d = abs(x - px), k = same ? 1 / (1 + (d / 4.5) * (d / 4.5)) : 0.22 * Math.exp(-d / 9);
    if (k < 0.03) return; audio.sfx(name, { g: 0.8 * g * k, pan: clamp((x - px) / 5, -0.8, 0.8), lp: same ? o.lp : 900, rate: o.rate || (0.96 + R0() * 0.08), rev: 0.05 });
  };
  // what happens where: [sound(s), x, gain, every (s), car]
  const PAXEV = [
    { n: ['tr_laugh1', 'tr_laugh2'], x: lx(0, 4.4), g: 0.5, ev: [9, 20], k: 0 },
    { n: ['tr_laugh2', 'tr_laugh1'], x: lx(1, 7.75), g: 0.36, ev: [14, 28], k: 1 },
    { n: ['tr_laugh1'], x: lx(3, 5.6), g: 0.34, ev: [13, 26], k: 3 },
    { n: ['tr_giggle'], x: GIRL.x, g: 0.42, ev: [18, 34], k: 1 },
    { n: ['tr_cups'], x: lx(3, 5.6), g: 0.5, ev: [5, 11], k: 3 },
    { n: ['tr_cups'], x: TBL.x + 0.8, g: 0.36, ev: [9, 17], k: 3 },
    { n: ['tr_page'], x: lx(4, 2.9), g: 0.55, ev: [8, 16], k: 4 },
    { n: ['tr_knit'], x: lx(4, 8.15), g: 0.62, ev: [3.6, 5.2], k: 4 },
    { n: ['tr_cough'], x: lx(0, 7.7), g: 0.3, ev: [30, 55], k: 0 },
    { n: ['tr_cough'], x: lx(4, 4.6), g: 0.22, ev: [35, 60], k: 4 },
    { n: ['tr_steps'], x: 0, g: 0.34, ev: [16, 30], k: -1 },            // somebody coming down the aisle of the walker's own carriage
    { n: ['tr_call'], x: CON.x, g: 0.5, ev: [32, 55], k: -2 },          // the conductor, calling down the train
  ];
  PAXEV.forEach((e, i) => { e.at = 1.5 + i * 0.9 + R0() * e.ev[0]; });
  PAXEV[PAXEV.length - 1].at = 6;   // the first call comes soon after the train has started
  const paxTick = (S, dt, px, outside) => {
    if (!audio.ready) return;
    if (!PAX.beds) {
      const m = audio.bed('tr_murmur', { rev: 0.06 }), dn = audio.bed('tr_dining', { rev: 0.05 }); if (!m || !dn) return;
      PAX.beds = { m, dn }; W.keep({ dispose: () => { m.stop(0.5); dn.stop(0.5); } });
      audio.sfxLoad(['tr_laugh1', 'tr_laugh2', 'tr_giggle', 'tr_cups', 'tr_page', 'tr_knit', 'tr_cough', 'tr_steps', 'tr_call']);
    }
    PAX.t += dt;
    const off = ST.platform, hush = 1 - 0.3 * (J.dark || 0);   // in the tunnel's dark the carriage goes a little quiet
    let mu = 0, dnL = 0, pw = 0, pn = 0;
    for (let k = 0; k < 5; k++) { const p = presence(px, k); mu += BUSY[k] * p; dnL += DINE[k] * p; pw += (carMid(k) - px) * p * BUSY[k]; pn += p * BUSY[k]; }
    const lpF = outside ? 950 : 16000, pan = pn > 0 ? clamp(pw / pn / 12, -0.5, 0.5) : 0;
    PAX.beds.m.set(off ? 0 : 0.6 * Math.min(1, mu) * hush, pan, lpF, 0.45);
    PAX.beds.dn.set(off ? 0 : 0.72 * Math.min(1, dnL), clamp((carMid(3) - px) / 12, -0.5, 0.5), lpF, 0.45);
    if (off) return;
    for (const e of PAXEV) {
      if (PAX.t < e.at) continue;
      e.at = PAX.t + e.ev[0] + R0() * (e.ev[1] - e.ev[0]);
      const n = e.n[(R0() * e.n.length) | 0];
      if (e.k === -1) { const k = carOf(px); if (!inCar(px) || BUSY[k] < 0.3) continue; paxAt(n, cx0(k) + BAL[1] + R0() * (BAL[2] - BAL[1]), e.g, px, { lp: 5000 }); continue; }
      if (e.k === -2) { if (CN.st > 0 && CN.st < 2) continue; paxAt(n, CON.x, e.g, px, { lp: 2600, rate: 1 }); continue; }
      if (presence(px, e.k) < 0.15) continue;
      paxAt(n, e.x, e.g, px);
    }
    // the girl giggles when Moss sits for her
    if (D.mode === 'girl' && D.at && !PAX.gig) { PAX.gig = 1; paxAt('tr_giggle', GIRL.x, 0.6, px, { rate: 1.05 }); setTimeout0(2.6, () => paxAt('tr_giggle', GIRL.x, 0.42, S0 ? S0.px : px, { rate: 1.1 })); }
  };
  const carMid = (k) => cx0(k) + (BAL[1] + BAL[2]) / 2;

  // ================================================================ the journey: places, speed, the palette
  // stages: coast -> farm -> gorge (the bridge) -> hills -> tunnel -> desert -> station (slowing) -> stopped
  const J = { stage: 'coast', t: 0, far: 'coast', farMix: 0, farNext: null, pal: 0, sB: null, sT: null, stopS: null, brakeA: 0 };
  let S0 = null;
  const say = (t, d = 8) => { const el = document.getElementById('story'); el.textContent = t; el.style.opacity = 1; if (S0) { S0.storyT = d; S0.storyX = S0.px; } audio.chime(); };
  const hint = (t, d) => { const el = document.getElementById('hint'); el.textContent = t; el.style.opacity = 0.85; J.hintT = d; };
  const hwAt = (z) => { const cam = W.gfx.cam; return (cam.position.z - z) * Math.tan(cam.fov * Math.PI / 360) * W.gfx.w / W.gfx.h; };
  const enter = (b, lead = 34) => {
    J.stage = b; J.t = 0; segs.push({ s0: ROUTE.R + W.gfx.cam.position.x + lead, b });
    if (!FARS[b] || FARS[b] === FARS[J.farNext || J.far]) return;
    // a wipe still under way: once it has crossed the screen (mix 0.7) it is finished unseen; before that the new place takes over its B
    // (the farm wipe was cut short by the gorge and its poplars were left standing on the coast's sea)
    if (J.farNext && J.farMix >= 0.7) { J.far = J.farNext; farP.setA(FARS[J.far]); J.farNext = null; }
    if (J.farNext) { J.farNext = b; farP.setB(FARS[b]); } else { J.farNext = b; J.farMix = 0; farP.setB(FARS[b]); }
  };
  // a verge pan follows the places: B sweeps in from the right at the newest place's start
  const vergeTick = (P, V, hw) => {
    const last = segs[segs.length - 1], prev = segs.length > 1 ? segs[segs.length - 2] : last;
    if (P.vb !== last) { P.vb = last; P.setA(V[prev.b]); P.setB(V[last.b]); P.u.uSplit.value = last.s0; }
    if (last.s0 - ROUTE.R < W.gfx.cam.position.x - hw - 10) { P.setA(V[last.b]); P.u.uSplit.value = FAR; }
  };
  // (at the bridge's end the far-side cliff (kb3) is the ground under the rails for its ~14 m; the land behind returns at once, hidden
  // by it until its frayed land side melts into it, and the near grass only past the cliff: drawn over the rock face it read as
  // grass blades and a poppy floating on the cliff)
  const gapUni = (P, eEnd) => { const g = spans.find((p) => p.s1 > ROUTE.R + W.gfx.cam.position.x - 80), gz = g && g.kind === 'gorge', e = gz ? 3.5 : 0, e1 = gz && eEnd !== undefined ? eEnd : e;   // the gorge's land ends before the bridge girder starts (seen past the girder, meadow ran on under the bridge)
    if (g) P.u.uGap.value.set(g.s0 - 1.5 - e, g.s0 + 1.5 - e, g.s1 - 1.5 + e1, g.s1 + 1.5 + e1); else P.u.uGap.value.set(...NOGAP); };

  // ---- set pieces placed in route coordinates when their place begins
  // the far-side cliff (kb3, behind the track) stood so low that the feet of its pines and its frayed turf edge showed under the
  // track at the end of the bridge, a dark olive smear over the girder end: it stands higher, so its turf meets the track bed
  const KB3UP = 2.6;
  const startBridge = () => {
    const s0 = ROUTE.R + W.gfx.cam.position.x + 32, s1 = s0 + 190; J.sB = { s0, s1 }; spans.push({ kind: 'gorge', s0, s1 });
    girder.u.uRng.value.set(s0 - 2, s0, s1, s1 + 2);
    const cl = (n, s, z) => { const h = 34, f = W.F(n), w = h * f.aspect; (z > 0 ? setF : setL).event(n, s, (z > 0 ? -9.5 : n === 'kb3' ? KB3UP - 1.55 : -1.55) - 0.8 * h, h, { ax: n === 'kb1' ? 1 : 0, root: 0, bright: z > 0 ? 0.7 : 0.9, w }); };
    cl('kb1', s0 + 1, -3); cl('kb3', s1 - 1, -3); cl('kb1', s0 - 1, 3); cl('kb3', s1 + 1, 3);
    for (let s = s0 + 16; s < s1 - 8; s += 29) towerL.event('kb0', s, -1.55, 34, { ay: 1, root: 0, bright: 0.85 });
  };
  const startTunnel = () => {
    const s0 = ROUTE.R + W.gfx.cam.position.x + 26, s1 = s0 + 150; J.sT = { s0, s1 }; spans.push({ kind: 'tunnel', s0, s1 });
    tunW.u.uRng.value.set(s0 + 1, s0 + 3, s1 - 3, s1 - 1);
    const hh = 14; setL.event('kt2', s0 - 0.6, -1.8, hh, { ax: 0.04, root: 0, bright: 0.95 }); setL.event('kt2', s1 + 0.6, -1.8, hh, { ax: 0.96, root: 0, flip: true, bright: 0.95 });
    for (let s = s0 + 20; s < s1 - 10; s += 36) { tlampL.event('kt1', s, 2.6, 0.6, { root: 0, ay: 0.5 }); tglowL.event('glowA', s + 0.12, 2.42, 2.4, { mode: 1, ax: 0.5, ay: 0.5, alpha: 0.5 }); }
  };
  const startStation = () => {
    // brake to a stop: the halt's lamps and water tower slide in and come to rest outside the first-class windows
    const a = 0.95, d = (ROUTE.V * ROUTE.V) / (2 * a); J.brakeA = a; J.stopS = ROUTE.R + d;
    const at = J.stopS + TRAIN_END - 1.5;   // set by the train, not by the walker: a lamp post must never stand right behind the door where they step off
    haltL.event('ks1', at + 5, -2.4, 9, { root: 0.04, contact: 0 }); for (const dx of [-12.5, -5.5, 9]) haltL.event('ks2', at + dx, -1.85, 4.2, { root: 0.03 });
    haltL.event('ks6', at - 4, -1.85, 1.2, { root: 0.1 }); haltL.event('ks6', at + 8, -1.85, 1.2, { root: 0.1, flip: true });
    SND.hiss(2.6, 0.05); setTimeout0(1.2, () => SND.whistle(1.0, 0.04));
    setTimeout0(3.0, () => { if (S0 && !ST.platform) paxAt('tr_call', TRAIN_END - 2, 0.55, S0.px, { lp: 3200, rate: 1 }); });   // the conductor calls the halt
  };

  // ================================================================ moments and interactions
  const timers = []; function setTimeout0(t, f) { timers.push({ t, f }); }
  const D = { mode: null, t: 0 };   // Moss, when a moment takes him
  // -- the old man's cap
  const OM = { st: 0, t: 0, capX: OLD.x + 0.78 };
  // -- the girl who wants to pet Moss
  const GL = { reach: 0, done: false };
  W.interact({ x: GIRL.x - 0.4, r: 1.6, hint: 'let her pet Moss', when: () => !GL.done && D.mode === null, onAct: (S) => { GL.done = true; D.mode = 'girl'; D.t = 0; notice(S, GIRL.x, 4, 0); } });
  W.interact({ x: () => OM.capX, r: 1.3, hint: 'put his cap back', when: () => OM.st === 2, onAct: (S) => { touch(S, OM.capX, { busy: 2.2, reach: 1.6, kneel: 0.9, alert: 0 }); OM.st = 3; OM.t = 0; } });
  // -- the conductor
  const CN = { st: 0, t: 0 };
  CN.it = W.interact({ x: CON.x - 1.0, r: 1.7, hint: 'show your ticket', when: () => CN.st === 0, onAct: (S) => { CN.st = 0.5; } });
  // -- cocoa
  const CO = { st: 0, t: 0, seatX: TBL.x - 0.33 };   // (on the chair's seat: at -0.41 the camper sat in front of it)
  W.onEsc = () => { if (CO.st === 2 && CO.t > 1.6) { CO.esc = true; return true; } return false; };   // Esc gets up from the cocoa as → does
  CO.it = W.interact({ x: CO.seatX, r: 1.5, hint: 'sit down for cocoa', when: () => CO.st === 0, onAct: (S) => { CO.st = 1; CO.t = 0; } });
  // -- the window
  const WN = { st: 0, t: 0, win: null };
  { let best = null, bd = 9; for (const w of wins[4]) { const d = abs((w.x0 + w.x1) / 2 - WB_X); if (d < bd) { bd = d; best = w; } } WN.win = best || { x0: WB_X - 0.3, x1: WB_X + 0.3, y0: 1, y1: 2 }; }
  WN.x = (WN.win.x0 + WN.win.x1) / 2;
  WN.it = W.interact({ x: WN.x - 0.7, r: 1.5, hint: 'open the window', when: () => WN.st === 0 && D.mode === null, onAct: (S) => { WN.st = 0.5; } });
  // -- stepping off
  const OFF = { st: 0, t: 0 };
  W.trainOff = () => { OFF.st = 1; OFF.t = 0; };   // test hook: step off at once
  W.interact({ x: TRAIN_END - 0.7, r: 1.3, hint: 'step off', when: () => J.stage === 'stopped' && OFF.st === 0, onAct: (S) => { OFF.st = 1; OFF.t = 0; } });
  // -- the cat
  const CT = { st: 0, t: 0 };
  const setPose = (L, ids, k) => ids.forEach((i, j) => L.s.look(i, j === k ? 1 : 0));

  // Moss in a moment: to the girl, nose to nose with the cat, up at the open window
  const mv = (d, tx, dt, sp) => { const dx = tx - d.x, ad = abs(dx); const v = ad > 0.04 ? Math.min(sp, Math.sqrt(2 * 3 * ad) + 0.2) : 0; d.speed=(window.__nexoraSpeedMul?__nexoraSpeedMul(lerp(d.speed, v, ease(dt, 8))):(lerp(d.speed, v, ease(dt, 8)))); if (ad > 0.03) { d.facing = Math.sign(dx); d.x += Math.sign(dx) * Math.min(ad, d.speed * dt); } d.animSpeed=(window.__nexoraSpeedMul?__nexoraSpeedMul(d.speed):(d.speed)); return ad < 0.06; };
  W.dogCtl = (S, d, dt) => {
    if (!D.mode) {
      // passing a seated passenger, Moss keeps to the aisle's near side (at his own lane he trotted through the grandmother's knees and knitting)
      const near = SEATS.some((q) => abs(d.x - q.x) < q.hw + 1.3);
      if (near) { if (D.tz0 === undefined) D.tz0 = d.tz; d.tz = Math.max(D.tz0, 0.8); d.z = lerp(d.z, d.tz, ease(dt, 5)); } else if (D.tz0 !== undefined) { d.tz = D.tz0; D.tz0 = undefined; }
      return false;
    }
    D.t += dt; d.sniff = false; d.lie = false; d.alert = false; d.pant = false; d.lookBack = false; d.sit = false;
    if (D.mode === 'girl') {   // she reaches out to her right: Moss comes round to that side and sits facing her, his head under her hand
      const at = mv(d, GIRL.x + 0.76, dt, 3.2); d.z = lerp(d.z, 0.15, ease(dt, 3)); d.y = trainGround(d.x);
      if (at) { d.facing = -1; d.sit = true; d.wag = 1; if (!D.at) { D.at = D.t; } }
      if (D.at && D.t - D.at > 5.5) { D.mode = null; D.at = 0; S.dogJump = true; return false; }
      return true;
    }
    if (D.mode === 'cocoa') {   // while they sit over cocoa he lies in the aisle in front of the table, looking up at the camper
      if (CO.st >= 3) {   // the camper gets up: Moss is up first and trots on ahead, clear of the boots, before the camper steps off
        const go = mv(d, TBL.x + 1.35, dt, 2.6); d.z = lerp(d.z, 0.2, ease(dt, 4)); d.y = trainGround(d.x); d.wag = 0.8;
        CO.upT = (CO.upT || 0) + dt; if (go || CO.upT > 3) { d.facing = 1; D.mode = null; D.at = 0; return false; }
        return true; }
      const at = mv(d, TBL.x + 0.3, dt, 2.2); d.z = lerp(d.z, 0.4, ease(dt, 3)); d.y = trainGround(d.x);
      if (at) { d.facing = -1; d.lie = true; d.wag = 0.25; }
      return true;
    }
    if (D.mode === 'cat') {
      const at = mv(d, CAT.x - 0.62, dt, 2.6); d.z = lerp(d.z, 0.25, ease(dt, 3)); d.y = trainGround(d.x);
      if (at) { if (!D.at) D.at = D.t; d.facing = 1; const u = D.t - D.at; d.sniff = u < 1.8; d.wag = u < 1.8 ? 0.5 : 0.9; d.alert = u > 1.8 && u < 3; if (u > 1.9 && !D.bow) { D.bow = true; S.dogPlayT = 1.1; } if (u > 3.4) { D.mode = null; D.at = 0; return false; } }
      return true;
    }
    if (D.mode === 'window') {
      // up onto the empty bench under the open window, nose into the wind
      const bx = WN.x + 0.05, top = FY + 0.48;
      if (!D.up) { if (mv(d, bx - 0.55, dt, 3)) { D.up = 0.001; } d.y = trainGround(d.x); d.z = lerp(d.z, -0.2, ease(dt, 3)); return true; }
      D.up = Math.min(1, D.up + dt / 0.45); const u = D.up;
      if (u < 1) { d.x = lerp(bx - 0.55, bx, sm(u)); d.y = lerp(0, top, sm(u)) + 0.35 * sin(Math.PI * u); d.speed=(window.__nexoraSpeedMul?__nexoraSpeedMul(d.animSpeed = 2):(d.animSpeed = 2)); d.facing = 1; if (!D.j) { D.j = true; S.dogJump = true; } }
      else { d.x = bx; d.y = top; d.speed=(window.__nexoraSpeedMul?__nexoraSpeedMul(d.animSpeed = 0):(d.animSpeed = 0)); d.facing = 1; d.pant = true; d.wag = 0.8; d.alert = true; }
      d.z = -0.32;
      if (D.t > 7.5) { D.mode = 'down'; D.t = 0; }
      return true;
    }
    if (D.mode === 'down') {
      const u = Math.min(1, D.t / 0.45), bx = WN.x + 0.05; d.x = lerp(bx, bx - 0.8, sm(u)); d.y = lerp(FY + 0.48, 0, sm(u)) + 0.3 * sin(Math.PI * u); d.speed=(window.__nexoraSpeedMul?__nexoraSpeedMul(d.animSpeed = 2):(d.animSpeed = 2)); d.facing = -1;
      if (u >= 1) { D.mode = null; D.up = 0; D.j = false; d.y = 0; S.dogWind = 0; return false; }
      return true;
    }
    return false;
  };

  // ================================================================ the platform scene's train (it leaves without them)
  const XS = { on: false, x: 0, v: 0, t: 0, smokeT: 0 };
  // (XK: it stands beyond the platform's back edge, so at the ride's own size it read as a toy beside them; it is drawn larger so the
  // engine and the carriages keep the size they had while they rode in them, and the carriages couple up without a gap)
  const XK = 1.4, coachH = XK * W.man.sprites.coachX[1] / PPM, coachW = coachH * W.F('coachX').aspect - 0.08, locoH = 4.75 * XK, locoW = locoH * W.F('loco').aspect;
  const xc = [XT.put('coachX', 0, -99, coachH, { root: 0, ax: 0, flip: true }), XT.put('coachX', 0, -99, coachH, { root: 0, ax: 0 })];
  const xl = XL.put('loco', 0, -99, locoH, { root: 0, ax: 0 });
  const placeXT = () => { const y = WB + 0.38; XT.s.move(xc[0], XS.x, y); XT.s.move(xc[1], XS.x + coachW, y); XL.s.move(xl, XS.x + 2 * coachW, y - 0.02); };

  // ================================================================ every frame
  let lastInside = false, clackT = 0, clackQ = [], smokeT = 0, story2 = false;
  const camT = W.gfx.cam;
  // a fresh press of left or right (or a direction held a moment): the walker wants to get on, so a moment that holds them lets go
  const KP = { l: false, r: false, held: 0 };
  const pressOf = (S) => { const i = S.input, r = i.r && !KP.r, l = i.l && !KP.l; KP.r = !!i.r; KP.l = !!i.l; return r ? 1 : l ? -1 : 0; };
  const letGo = (S) => { S.busy = 0; S.reachT = Math.min(S.reachT || 0, 0.15); S.kneelT = 0; S.auto = 0; };
  W.ticks.push((S, dt, T) => {
    S0 = S; SND.init();
    const press = S.state === 'play' ? pressOf(S) : 0;
    for (let i = timers.length - 1; i >= 0; i--) { timers[i].t -= dt; if (timers[i].t <= 0) timers.splice(i, 1)[0].f(); }
    if (J.hintT > 0) { J.hintT -= dt; if (J.hintT <= 0) document.getElementById('hint').style.opacity = 0; }
    const px = S.px, camX = camT.position.x;
    if (px > 2.6) ST.started = Math.min(1, ST.started + dt);
    // ---------------- the journey
    J.t += dt;
    const k1 = cx0(1), k2 = cx0(2), k3 = cx0(3), k4 = cx0(4);
    if (J.stage === 'coast' && ((J.t > 12 && px > k1 - 1) || px > k1 + 2)) enter('farm');
    else if (J.stage === 'farm' && J.t > 3 && px > k1 + 7.4) { enter('gorge', 32); startBridge(); ROUTE.Vt = 7; }
    else if (J.stage === 'gorge' && J.sB && ROUTE.R + camX > J.sB.s1 + 22) { enter('hills'); ROUTE.Vt = 11; }
    else if (J.stage === 'hills' && J.t > 4 && ((CO.st === 2 && CO.t > 3.5) || px > k3 + 9.6)) { enter('tunnel', 26); startTunnel(); ROUTE.Vt = 10; SND.whistle(1.4, 0.05); }
    else if (J.stage === 'tunnel' && J.sT && ROUTE.R + camX > J.sT.s1 - 6) { enter('desert', -40); ROUTE.Vt = 12; J.lit = J.t; }
    else if (J.stage === 'desert' && J.t > 9 && px > k4 + 7.2 && WN.st !== 1 && D.mode !== 'window') { enter('station', 60); startStation(); }
    if (J.stage === 'desert' && !story2 && J.t > 2.5) { story2 = true; say('Out of the dark, the whole country had turned to gold.'); }
    // speed: eases to its place's pace; brakes into the halt
    if (J.stage === 'station') { const left = J.stopS - ROUTE.R; ROUTE.V = left > 0.02 ? Math.sqrt(2 * J.brakeA * Math.max(0, left)) : 0; if (ROUTE.V < 0.05 && left < 0.2) { ROUTE.V = 0; J.stage = 'stopped'; J.t = 0; SND.hiss(2.2, 0.06); for (let k = 0; k < 8; k++) setTimeout0(k * 0.12, () => W.puff(camX - 4 + R0() * 9, -1.2, { n: 2, name: 'steam', size: 0.9, grow: 2.4, up: 0.7, spread: 2, life: 2.6, alpha: 0.35, grav: 0.25, z: 1.5 })); } }
    else if (J.stage !== 'stopped' && !ST.platform) ROUTE.V = lerp(ROUTE.V, ROUTE.Vt, ease(dt, 0.4));
    if (ST.platform || J.stage === 'stopped') ROUTE.V = J.stage === 'stopped' ? 0 : ROUTE.V;
    ROUTE.R += ROUTE.V * dt; ST.V = ROUTE.V;
    // the far painting crossfades between places
    // (a wipe in from the right, the way new country comes into view, rather than two paintings double-exposed for seconds)
    if (J.farNext) { J.farMix = Math.min(1, J.farMix + dt / 3.5); const hwF = hwAt(-420); farP.u.uMix.value = 0; farP.u.uSW.value = hwF * 0.45; farP.u.uSplit.value = ROUTE.R + camX + hwF * lerp(1.7, -1.7, sm(J.farMix));
      if (J.farMix >= 1) { J.far = J.farNext; J.farNext = null; farP.setA(FARS[J.far]); farP.u.uSplit.value = FAR; farP.u.uSW.value = 5; } }
    // ...and the distant things of the old place fade with their painting (a barn left standing on the gorge's air would float)
    // (they go as the wipe passes over them: where they stand on screen, mapped onto the far painting)
    // (and the old place's things go at once as a new place begins: left standing they read as flat olive ghosts on the roofs)
    { const sp = farP.u.uSplit.value, sw = farP.u.uSW.value, cz = camT.position.z, kF = (cz + 420) / (cz + 75);
      for (const it of midL.items) { const f = FARS[biomeAt(it.s)], sF = camX + (it.s - ROUTE.R - camX) * kF + ROUTE.R, nw = smoothstep(sp - sw, sp + sw, sF);
        const a = J.farNext ? (f === FARS[J.farNext] ? nw : Math.min(1 - nw, 1 - sstep(0, 0.17, J.farMix))) : (f === FARS[J.far] ? 1 : 0); if (abs((it.fa ?? -1) - a) > 0.004) { it.fa = a; midL.L.s.look(it.i, a); } } }
    // ---------------- outside: everything streams by
    const R = ROUTE.R;
    farP.update(camX, hwAt(-420), R * 1.0);
    for (const [L, z] of [[midL, -75], [nearL, -17], [poleL, -7], [bushL, -4.6], [setL, -3.2], [tlampL, -2.5], [tglowL, -2.45], [towerL, -0.9], [haltL, -8], [setF, 3.2], [smokeB, -1.4], [smokeF, 1.6]]) L.tick(R, camX, hwAt(z));
    const hwV = hwAt(-4);
    vergeTick(farV, VFAR, hwV); vergeTick(nearV, VNEAR, hwAt(3)); vergeTick(midV, VMID, hwAt(-18.5)); gapUni(farV, 1.5); gapUni(nearV, 12); gapUni(midV, 1.5); midV.update(camX, hwAt(-18.5), R);
    // (the rail top lines up with the wheels as seen from the lens: the track stands nearer it than the carriages)
    farV.update(camX, hwV, R); nearV.update(camX, hwAt(3), R); { const cy = camT.position.y, cz = camT.position.z, ry = cy + (WB + 0.02 - cy) * (cz - 0.25) / cz; track.o.yHi = ry + 0.06; track.u.uTA.value.z = ry + 0.02 - 0.5; } track.update(camX, hwAt(0.25), R); girder.update(camX, hwAt(0.55), R); tunW.update(camX, hwAt(-2.6), R);
    // smoke from the engine up ahead streams back over the carriages (and low past the windows now and then)
    smokeT -= dt * (ROUTE.V > 1 ? 1 : 0);
    if (smokeT < 0 && !ST.platform) {
      smokeT = (LOCO_X - camX < 14 ? 0.22 : 0.5) + R0() * 0.4; const low = R0() < 0.22, L = low ? smokeB : (R0() < 0.15 ? smokeF : smokeB), z = L === smokeF ? 1.6 : -1.4;
      const chim = LOCO_X + 0.765 * LOCO_W, edge = camX + hwAt(z) + 2, atChim = chim < edge;   // from the chimney once the engine is in view
      const h = (atChim ? 0.8 : 1.2) + R0() * 1.6, it = L.spawn(R + Math.min(edge, chim), { n: 'sm' + ((R0() * 7) | 0), h, y: atChim ? WB + LOCO_H + 0.3 : low ? 1.1 + R0() * 1.2 : 3.3 + R0() * 1.4, alpha: 0.0, bright: J.stage === 'tunnel' ? 0.35 : 0.95, flip: R0() < 0.5, root: 0, ay: 0.5 });
      if (it) { it.age = 0; it.h0 = h; it.dy = 0; it.smoke = true; it.L = L; }
    }
    // (slowing into the halt the smoke hangs about the chimney, right over the water tower's tank: there it thins and spreads less, so
    // the tank stays a solid wooden barrel and not a ghost seen through billows)
    ST.smK = (ST.smK === undefined ? 1 : ST.smK) + ((J.stage === 'station' || J.stage === 'stopped' ? 0.3 : 1) - (ST.smK === undefined ? 1 : ST.smK)) * Math.min(1, dt * 1.2);
    for (const L of [smokeB, smokeF]) for (const it of L.items) if (it.smoke) {
      it.age += dt; it.s += ROUTE.V * 0.12 * dt; it.dy = (it.dy || 0) + 0.25 * dt; const u = it.age / 3.2, g = 1 + it.age * (0.2 + 0.3 * ST.smK);
      L.L.s.size(it.i, it.h0 * g * W.F(it.p.n).aspect, it.h0 * g); L.L.s.look(it.i, clamp(it.age * 3, 0, 1) * clamp(1.6 - u, 0, 1) * 0.3 * ST.smK * (J.stage === 'tunnel' ? 0.6 : 1));
      if (u > 1.6) { it.s = -1e9; }
    }
    // ---------------- inside: lamps swing on the jolts, light falls in from outside
    clackT -= dt;
    if (ROUTE.V > 0.3 && !ST.platform && clackT <= 0) {   // a rail joint every 13 m: two axles, then the next bogie
      const P = 13 / ROUTE.V; clackT += P; const a = 2.4 / ROUTE.V, b = 7.2 / ROUTE.V, g = clamp(ROUTE.V / 11, 0.25, 1.1);
      clackQ.push({ t: 0, g }, { t: a, g: g * 0.8 }, { t: b, g: g * 0.9 }, { t: b + a, g: g * 0.75 });
    }
    for (let i = clackQ.length - 1; i >= 0; i--) { const c = clackQ[i]; c.t -= dt; if (c.t <= 0) { clackQ.splice(i, 1); SND.clack(c.g); ST.joltV -= 0.09 * c.g; for (const l of lamps) if (l.sw) l.sw.kick((R0() - 0.5) * 0.12 * c.g); } }
    const tunnel = J.sT && R + camX > J.sT.s0 + 3 && R + camX < J.sT.s1 - 3 ? 1 : 0;
    J.dark = lerp(J.dark || 0, tunnel, ease(dt, tunnel ? 2.2 : 1.1));
    const dark = J.dark;
    for (const l of lamps) {
      const fl = dark > 0.1 ? 1 - 0.55 * dark * Math.max(0, sin(T * 13 + l.ph * 3) * sin(T * 3.1 + l.ph) - 0.35) : 1;   // in the tunnel the wicks gutter in the draught
      l.l.i = (0.45 + 1.15 * dark) * fl; LG.s.look(l.g, (0.08 + 0.3 * dark) * fl);
      if (l.sw) { const a = l.sw.a, hx = l.x - sin(a) * l.h * 0.62, hy = l.y - cos(a) * l.h * 0.62; l.l.x = hx; l.l.y = hy; LG.s.move(l.g, hx, hy); }
    }
    // light in the tunnel: only the lamps; on the platforms: the open air
    const q = W.q; if (dark > 0.01) { U.uAmb.value.set(lerp(q.amb[0], 0.14, dark), lerp(q.amb[1], 0.13, dark), lerp(q.amb[2], 0.17, dark)); W.gfx.post.uBloom.value = lerp(q.bloom, 1.35, dark); }
    U.uCook.value.z = ROUTE.V * U.uCook.value.y * (1 - dark); if (dark > 0.5 || ST.platform) U.uCook.value.x = 0;
    // the palette follows the places
    const PAL = { coast: 0.02, farm: 0.18, gorge: 0.36, hills: 0.48, tunnel: 0.55, desert: 0.7, station: 0.84, stopped: 0.9 };
    J.pal = lerp(J.pal, ST.platform ? 1 : PAL[J.stage], ease(dt, 0.25)); S.palP = J.pal;
    { const k = sstep(0.6, 0.88, J.pal); for (const P of [farV, nearV, midV]) P.u.uTint.value.set(1 - 0.4 * k, 1 - 0.46 * k, 1 - 0.3 * k); }   // the verges darken into the dusk (their pale sage read as cotton puffs under the train)
    // ---------------- where the walker is: inside, out on a platform, from carriage to carriage
    const car = Math.floor(px / STEP), loc = px - cx0(clamp(car, 0, 4));
    const outside = !ST.platform && (loc < BAL[1] || loc > BAL[2]);
    if (!ST.platform && outside === lastInside) { lastInside = !outside; SND.door(); }
    const winOpen = WN.st >= 2 && abs(px - WN.x) < 3.2 ? 1 : 0;
    const wind = ST.platform ? 0 : outside ? 0.95 : winOpen * 0.85;
    S.camWind = -wind * clamp(ROUTE.V / 9, 0.2, 1); if (D.mode !== 'window') S.dogWind = outside && abs(S.dog.x - px) < 2.5 ? 0.85 * clamp(ROUTE.V / 9, 0.2, 1) : 0;
    SND.set(!outside, wind * clamp(ROUTE.V / 9, 0, 1) + (D.mode === 'window' ? 0.7 : 0), ST.platform ? 0 : ROUTE.V);
    try { paxTick(S, dt, px, outside); } catch (e) { console.warn('train passengers', e); }
    // the bridge: out on the open gangway the camera draws back to show the gorge
    const gang = abs(px - (cx0(1) + 11.9)) < 1.6;
    const onBridge = J.sB && R + camX > J.sB.s0 - 4 && R + camX < J.sB.s1 + 4;
    ST.vista = lerp(ST.vista, gang && onBridge ? 1 : 0, ease(dt, gang && onBridge ? 0.7 : 1.1));
    if (gang && onBridge && !J.bridgeSaid) { J.bridgeSaid = true; setTimeout0(2.5, () => say('Grandpa wrote that this bridge was the closest he ever came to flying. He wasn’t wrong.', 9)); SND.whistle(1.6, 0.045); }
    if (!J.bridgeSaid && J.sB && R + camX > J.sB.s1 - 30) { J.bridgeSaid = true; say('Grandpa wrote that this bridge was the closest he ever came to flying. I saw it from the window.', 9); }
    // ---------------- the old man's cap
    if (OM.st === 0 && abs(px - OLD.x) < 2.6) { OM.st = 1; OM.t = 0; ST.joltV -= 0.5; }
    if (OM.st === 1) {   // a hard jolt: the cap slides off and drops to the floor
      OM.t += dt; const u = clamp((OM.t - 0.15) / 0.65, 0, 1);
      FL.s.look(OLD.a, 1 - sstep(0.1, 0.4, u)); FL.s.look(OLD.b, sstep(0.1, 0.4, u));
      const x = lerp(OLD.x - 0.02, OM.capX, u), y = lerp(FY + 1.1, 0.03, u * u) + 0.25 * sin(Math.PI * u);
      CAPL.s.move(capI, x, y); CAPL.s.rot(capI, -u * 2.2 * (1 - sstep(0.85, 1, u)) + 0.15); CAPL.s.look(capI, u > 0 ? 1 : 0); CAPL.s.move(capSh, x, 0.04); CAPL.s.look(capSh, 0.5 * u);
      if (u >= 1) { OM.st = 2; S.dogAlert = 2; if (D.mode === null) S.lookX = OM.capX, S.lookT = 2; }
    }
    if (OM.st === 3) {   // picked up, set back on his head; he sleeps on (walking on lets go of the camper; the cap goes back all the same)
      OM.t += dt; if (press && OM.t > 0.3 && S.busy > 0) letGo(S); const u = clamp((OM.t - 0.5) / 0.7, 0, 1);
      if (OM.t > 0.5) { CAPL.s.move(capI, lerp(OM.capX, OLD.x - 0.02, sm(u)), lerp(0.4, FY + 1.1, sm(u)) + 0.25 * sin(Math.PI * u)); CAPL.s.rot(capI, 0.15 * (1 - u)); CAPL.s.look(capSh, 0); }
      if (u >= 1) { const v = clamp((OM.t - 1.2) / 0.35, 0, 1); FL.s.look(OLD.a, v); FL.s.look(OLD.b, 1 - v); CAPL.s.look(capI, 1 - v); if (v >= 1) OM.st = 4; }
    }
    // ---------------- the girl: she leans out when Moss is near
    const wantReach = (abs(S.dog.x - GIRL.x) < 2.2 || abs(px - GIRL.x) < 2) && !(D.mode && D.mode !== 'girl') ? 1 : 0;
    GL.reach = lerp(GL.reach, D.mode === 'girl' ? 1 : wantReach, ease(dt, 3));
    FL.s.look(GIRL.a, 1 - sm(GL.reach)); FL.s.look(GIRL.b, sm(GL.reach));
    // ---------------- the cat: Moss finds the basket once
    if (CT.st === 0 && D.mode === null && abs(S.dog.x - CAT.x) < 3 && abs(px - CAT.x) < 4.5 && S.pet <= 0) { CT.st = 1; CT.t = 0; D.mode = 'cat'; D.t = 0; D.at = 0; D.bow = false; }
    if (CT.st === 1) {
      CT.t += dt; const u = D.at ? D.t - D.at : -1;
      setPose(CAT.L, CAT.i, u < 0.3 ? 0 : u < 2.0 ? 2 : 1);
      if (D.mode !== 'cat' && CT.t > 2) { CT.st = 2; CT.t = 0; }
    } else if (CT.st === 2) { CT.t += dt; if (CT.t > 3.5) { setPose(CAT.L, CAT.i, 0); CT.st = 3; } }
    // ---------------- the conductor: ticket, two clicks, a touch of the cap
    if (CN.st === 0.5) {   // a step to stand in front of him, then the ticket (a press on the way there: never mind, he can be asked again)
      const tx = CON.x - 1.0;
      if (press) { CN.st = 0; S.auto = 0; CN.it.used = false; }
      else if (abs(px - tx) > 0.08) { S.auto = Math.sign(tx - px); if (abs(px - tx) < 0.15) { S.px = tx; } }
      else { S.auto = 0; S.vel = 0; CN.st = 1; CN.t = 0; touch(S, CON.x - 0.2, { busy: 3.4, reach: 2.6, look: 4, alert: 0 }); S.facing = 1; }
    }
    if (CN.st === 1) {
      CN.t += dt;
      if (press && S.busy > 0) { CN.t = Math.max(CN.t, 1.01); letGo(S); }   // walking on: the ticket is clipped at once and he finishes his nod as they go
      const t = CN.t;
      setPose(FL, CON.i, t < 0.5 ? 0 : t < 2.4 ? 1 : t < 4.2 ? 2 : 0);
      if (t > 1.0 && !CN.c1) { CN.c1 = true; SND.punch(); CH.emit(CON.x - 0.16, 1.32, { n: 6, spread: 0.06, up: 0.4, vs: 0.6, grav: -2.2, size: 0.03, life: 1.2, alpha: 0.9 }); }
      if (t > 4.4) { CN.st = 2; setTimeout0(1.2, () => say('The conductor clipped our ticket the way Grandpa described it: two clicks, and a nod for the dog.', 8)); }
    }
    // ---------------- cocoa: walk to the chair, sit; the steward has the cups down; the tunnel comes while they drink
    if (CO.st === 1) {
      if (press) { CO.st = 0; S.auto = 0; CO.it.used = false; }   // changed their mind on the way to the chair
      else if (abs(px - CO.seatX) > 0.06) { S.auto = Math.sign(CO.seatX - px); if (abs(px - CO.seatX) < 0.2) { S.px = CO.seatX; S.auto = 0; } }
      else { S.auto = 0; S.vel = 0; S.px = CO.seatX; CO.st = 2; CO.t = 0; if (!D.mode) { D.mode = 'cocoa'; D.t = 0; D.at = 0; } S.sitting = true; S.seatT = 0; S.facing = 1; ST.seatX = CO.seatX; S.rFresh = false; }
    }
    if (CO.st === 2) {
      CO.t += dt; S.busy = 0.15; S.facing = 1; ST.seat = Math.min(1, ST.seat + dt / 0.6);
      OV.s.look(ovA, CO.t < 1.6 ? 1 : 0); OV.s.look(ovB, CO.t < 1.6 ? 0 : 1);
      if (CO.t > 1.2 && !CO.served) { CO.served = true; FL.s.look(TBL.a, 0); FL.s.look(TBL.b, 1); FL.s.look(STW.a, 0); FL.s.look(STW.b, 1); SND.clink(); }
      if (CO.served && R0() < dt * 3) W.puff(TBL.x + (R0() < 0.5 ? -0.26 : 0.22), FY + 0.98 * 0.86, { n: 1, name: 'steam', size: 0.07, grow: 2.2, up: 0.25, spread: 0.05, life: 1.6, alpha: 0.35, grav: 0.05, z: 0.1 });
      if (!S.input.r) S.rFresh = true;
      // (they may sit through the tunnel, or get up as soon as the cups are down: a press of left or right, or right held)
      const ready = CO.t > 1.6;
      if (CO.t > 2.4 && !CO.hinted) { CO.hinted = true; CO.hintAt = CO.t; hint(matchMedia('(pointer: coarse)').matches ? 'hold right when you’re ready' : '→  when you’re ready', 30); }
      if (ready && (press || CO.esc || (S.input.r && (S.rFresh || CO.t - (CO.hintAt || CO.t) > 1.2)))) {   // (a right key already held when the hint shows also counts, once it has been up a moment: held, it sat there for minutes)
        CO.st = 3; CO.esc = false; S.sitting = false; S.busy = 0; document.getElementById('hint').style.opacity = 0; J.hintT = 0; OV.s.look(ovA, 0); OV.s.look(ovB, 0); }
    }
    if (CO.st === 3) { ST.seat = Math.max(0, ST.seat - dt / 0.4); if (D.mode === 'cocoa') { S.busy = 0.15; S.vel = 0; } if (ST.seat <= 0 && D.mode !== 'cocoa') CO.st = 4; }
    // ---------------- the window: it drops open, the wind comes in, Moss is up at it in a moment
    if (WN.st === 0.5) {   // a step back from the bench, then a reach up to the window's strap
      const tx = WN.x - 1.15;
      if (press) { WN.st = 0; S.auto = 0; WN.it.used = false; }
      else if (abs(px - tx) > 0.08) { S.auto = Math.sign(tx - px); if (abs(px - tx) < 0.15) S.px = tx; }
      else { S.auto = 0; S.vel = 0; WN.st = 1; WN.t = 0; touch(S, WN.x - 0.2, { busy: 1.4, reach: 1.2, look: 3, alert: 0 }); }
    }
    if (WN.st === 1) { WN.t += dt; if (WN.t > 0.55) { WN.st = 2; SND.door(); if (D.mode === null) { D.mode = 'window'; D.t = 0; D.up = 0; D.j = false; } } }
    if (WN.st === 2 && abs(px - WN.x) < 4) { if (R0() < dt * 14) WINDP.emit(WN.win.x1 - 0.05, lerp(WN.win.y0, WN.win.y1, R0()), { n: 1, spread: 0.1, vx: -2.6, vs: 0.6, up: 0.1, grav: -0.1, size: 0.03, life: 1.4, alpha: 0.6, drag: 0.3, wob: 0.4 }); }
    if (D.mode === 'window' && D.up >= 1) S.dogWind = 1;
    // ---------------- stepping off: a cut to the halt; the train goes on without them
    if (OFF.st === 1) {
      OFF.t += dt; S.busy = 0.2; S.fadeTo = 1; S.fadeRate = 1.1;
      if (OFF.t > 1.15 && OFF.st === 1) {
        OFF.st = 2; ST.platform = true; plat.mesh.visible = true; HL.mesh.visible = true; HT.s.mesh.visible = true; HF.s.mesh.visible = true; HN.s.mesh.visible = true;
        // the land beyond stays (the halt stands in it), but not the pale sage strip whose tops peeped over the boards like cotton,
        // nor the trackside lanes, which kept dealing random poles and scrub in behind the lamp and the house
        for (const P of [nearV, farV, track, midV]) P.u.uAlpha.value = 0;
        for (const L of [midL, nearL, bushL, poleL, haltL, smokeB, smokeF]) { L.clear(); L.o.pick = null; }   // (the lone mesas' flat sandy feet lined up in a row on the plain: the far painting has its own)
        for (const [s, n, h, fl] of [[17, 'kd1', 3.4], [29.5, 'kd2', 4.4, 1], [40, 'kd0', 4.2], [55, 'kd1', 3.6, 1]]) nearL.spawn(ROUTE.R + PX0 + s, { n, h, y: -2.0 - h * 0.03, flip: !!fl, root: 0.08 });   // a few cacti of their own, feet behind the platform's edge, all beyond the standing train (a crown peeping over the tender looked like a plant in the coal)
        const nx = PX0 + 7.2; S.px = nx; S.camX = nx + 2; S.camGY = 0; S.dog.x = nx + 1.1; S.dog.y = 0; S.facing = 1; S.vel = 0; S.lead = S.leadT = 2.2;
        XS.on = true; XS.x = PX0 + 3.6 - 2 * coachW; XS.v = 0; XS.t = 0; placeXT();
        for (const l of haltLights) l.i = 1.1; haltGlow.s.look(hg[0], 0.07); haltGlow.s.look(hg[1], 0.06); platF.mesh.visible = true;
        setTimeout0(0.4, () => { S.fadeTo = 0; S.fadeRate = 0.7; });
        setTimeout0(2.6, () => say('We stepped down into the warm dusk. The canyon was only an evening’s walk away.', 9));
      }
    }
    if (XS.on) {   // the train stands, sighs, whistles, and goes
      XS.t += dt; if (XS.t > 5.5) { if (!XS.wh) { XS.wh = true; SND.whistle(1.5, 0.06); SND.hiss(1.5, 0.05); } XS.v = Math.min(9, XS.v + dt * 0.55); }
      XS.x += XS.v * dt; placeXT();
      XS.smokeT -= dt; if (XS.smokeT < 0) { XS.smokeT = XS.v > 0.2 ? 0.25 : 0.9; const cx = XS.x + 2 * coachW + locoW * 0.87; W.puff(cx, WB + 0.36 + locoH * 0.97, { n: 1, name: 'steam', size: 0.6, grow: 3.4, up: 1.1, vx: -0.4 - XS.v * 0.3, spread: 0.2, life: 3, alpha: 0.4, grav: 0.1, z: -3.3 }); }
    }
    // ---------------- Moss stays in the train (and on the platform once they are off)
    if (!ST.platform) { if (S.dog.x > TRAIN_END - 0.66) S.dog.x = TRAIN_END - 0.66;   // (at - 0.2 his front paws stood out over the coupling gap)
      if (S.dog.x < 0.5) S.dog.x = 0.5; }
    else if (S.dog.x < PX0 + 5) S.dog.x = PX0 + 5;
  });
  W._train = { J, ST, ROUTE, segs, spans, farP, midV, farV, nearV, track, girder, tunW, setL, setF, midL, nearL, poleL, bushL, towerL, haltL, CO, OFF, CN, OM, WN, PAX, D };   // for QA probes
  // the walker stays aboard until the train has stopped and they step off
  W.bar = (S, nx) => (ST.platform ? Math.max(PX0 + 5, nx) : Math.min(TRAIN_END - 0.6, Math.max(0.75, nx)));   // (the kneeling camper's boot hung over the coupling gap)
}
