;(function(){try{if(typeof window==='undefined')return;window.__nexoraSrc=window.__nexoraSrc||{q:[],reg:function(c,g,s,n){this.q.push(['reg',c,g,s,n]);},regObj:function(g,n){this.q.push(['obj',g,n]);},block:function(){return false;}};window.__nexoraSrcBlock=function(c){try{return !!(window.__nexoraSrc&&window.__nexoraSrc.block&&window.__nexoraSrc.block(c));}catch(e){return false;}};window.__nexoraSpeedMul=window.__nexoraSpeedMul||function(v){try{if(window.__nexoraSrcBlock('speed')&&typeof v==='number'&&isFinite(v)&&v>0&&v<1000){window.__nexoraSpeedMulAt=Date.now();return v*((window.__NEXORA_MOD_CONFIG__||{}).speedMultiplier||1.5);}}catch(e){}return v;};}catch(e){}})();
// Chapter: Glowtide Cove. By canoe after dark: the lake's river carries the two of them down to a sheltered sea cove, where the
// water lights up wherever it is touched. The glow lives in the water shader (Water option `bio`, gfx.js); this file keeps the
// pool of recent disturbances it draws (paddle strokes, the wake, a trailed hand, Moss's paw, fish, a seal, a whale, a bell buoy).
import * as PT from './paint.js';
import { THREE, U, PREMULT } from './gfx.js';
import { onWater, bokeh, foreground } from './kit.js';
import { Pool, touch, notice } from './life.js';
import { audio } from './audio.js';
const { v3 } = PT;
const sin = Math.sin, cos = Math.cos, exp = Math.exp, clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const sm = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const GLOW = [0.12, 0.9, 0.78];   // the plankton's cyan-turquoise

// ------------------------------------------------------------------ the sea's memory of being touched
// add(x, z, {ring, life, k, size, dx, dz, speed, width, r0}): a soft streak or blob (dx, dz: half-length along the water), or an opening ring
function bioPool(W) {
  const u = W.water.u, P = u.uBioP.value, Q = u.uBioQ.value, N = P.length, B = { energy: 0, px: 0 };
  B.add = (x, z, o = {}) => {
    let best = 0, bv = -1;
    for (let i = 0; i < N; i++) { const l = Math.abs(P[i].w), v = l === 0 ? 2 : P[i].z / l; if (v > bv) { bv = v; best = i; if (v >= 2) break; } }   // a free slot, else the most faded one
    const k = o.k !== undefined ? o.k : 1;
    if (o.ring) { P[best].set(x, z, o.age || 0, -(o.life || 2.6)); Q[best].set(o.speed || 0.7, o.width || 0.16, o.r0 || 0.08, k); }
    else { P[best].set(x, z, o.age || 0, o.life || 2.8); Q[best].set(o.dx || 0, o.dz || 0, o.size || 0.3, k); }
    if (Math.abs(x - B.px) < 4.5 && z > -3 && z < 2.5) B.energy = Math.min(2.4, B.energy + k * (o.ring ? 0.3 : 0.1));
  };
  W.ticks.push((S, dt) => { B.px = S.px; for (let i = 0; i < N; i++) { const p = P[i]; if (p.w !== 0) { p.z += dt; if (p.z >= Math.abs(p.w)) p.w = 0; } } B.energy *= exp(-dt * 1.3); });
  return B;
}

// ------------------------------------------------------------------ a painted creature that meets the water: cut at the surface,
// with a lit seam where it breaks through and a faint glow of plankton outlining what is still under
let CLIP_VS;try{__nexoraSrc.reg('ammo',function(){return CLIP_VS;},function(v){CLIP_VS=/*nexora*/v;},'CLIP_VS');}catch(e){}CLIP_VS=`uniform vec4 uRect, uF; uniform vec3 uAnc; uniform float uRot, uZ, uFlip; varying vec2 vUv; varying vec3 vW; varying vec2 vQ;
void main(){
  vQ = position.xy;
  vec2 q = position.xy, l = vec2((q.x - uAnc.x) * uAnc.z * uFlip, q.y - uAnc.y) * uRect.w;
  float c = cos(uRot), s = sin(uRot); l = vec2(l.x * c - l.y * s, l.x * s + l.y * c);
  vec3 p = vec3(uRect.xy + l, uZ); vUv = vec2(mix(uF.x, uF.z, q.x), mix(uF.y, uF.w, q.y)); vW = p;
  gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.);
}`;
let CLIP_FS;try{__nexoraSrc.reg('ammo',function(){return CLIP_FS;},function(v){CLIP_FS=/*nexora*/v;},'CLIP_FS');}catch(e){}CLIP_FS=`uniform sampler2D uTex; uniform vec3 uAmb, uFogC, uSunC, uGlowC; uniform float uFog, uBright, uAlpha, uCut, uFoam, uUnder, uTime, uSoft, uSoft2, uLift, uBase; uniform vec2 uRes, uHole; uniform vec4 uOccA, uOccB; varying vec2 vUv; varying vec3 vW; varying vec2 vQ;
void main(){
  vec4 t = texture2D(uTex, vUv);
  float wv = uCut + sin(vW.x * 2.3 + uTime * 1.7) * .035 + sin(vW.x * 5.1 - uTime * 2.3) * .015 + sin(vW.x * .83 - uTime * .6) * .045;
  float above = smoothstep(wv - .03 - uSoft * .3, wv + .05 + uSoft, vW.y);
  if (uHole.x > 0.) {   // a near piece: only where it would hide the canoe does it melt away toward the water
    vec2 sp = gl_FragCoord.xy / uRes; float da = length((sp - uOccA.xy - vec2(0., uOccA.w)) / (uOccA.zw * uHole)), db = length((sp - uOccB.xy) / (uOccB.zw * uHole));
    float aFar = uSoft2 > 0. ? smoothstep(wv - .03 - uSoft2 * .3, wv + .05 + uSoft2, vW.y) : 1.;   // away from the canoe: only a short melt into the sea mist (a tall one let the moon show through the rock)
    above = mix(aFar, above, 1. - smoothstep(.55, 1.25, min(da, db))) * smoothstep(uBase - .04, uBase + .08, vW.y + sin(vW.x * 1.7 + uTime * 1.3) * .03);   // and it stands in the sea: nothing below the surface
  }
  vec3 c = t.rgb * (uAmb * .95 + uSunC * .14) * uBright + uGlowC * t.a * uLift * smoothstep(9., 0., vW.y);
  c = mix(c, uFogC * t.a, uFog);
  vec4 o = vec4(c, t.a) * above;
  float line = exp(-pow((vW.y - wv) / .1, 2.)) * t.a, under = (1. - above) * t.a * smoothstep(-3., 0., vW.y - wv);
  // the lit seam is broken into patches that drift along it (a single even bar read as a ruler line), and the glow of what is still
  // under fades with depth and toward the painting's own edges (its straight-cut bottom and sides showed as a lit wedge in the sea)
  line *= .3 + .7 * smoothstep(-.35, .55, sin(vW.x * 1.9 + uTime * .7) * .55 + sin(vW.x * 4.7 - uTime * 1.3) * .3 + sin(vW.x * 11.3 + uTime * 2.1) * .15);
  under *= smoothstep(-1.3, 0., vW.y - wv) * smoothstep(0., .14, vQ.x) * smoothstep(1., .86, vQ.x) * smoothstep(0., .3, vQ.y);
  o.rgb += uGlowC * (line * uFoam + under * uUnder);
  gl_FragColor = o * uAlpha;
}`;
class ClipSprite {
  // o: {x, y, z, h, ax, ay, flip, fog, bright, foam, under}
  constructor(W, name, o) {
    const f = W.F(name), g = new THREE.PlaneGeometry(1, 1, 1, 1); g.translate(0.5, 0.5, 0);
    this.u = { uTex: { value: W.pageOf(name).tex }, uRect: { value: new THREE.Vector4(o.x, o.y, 0, o.h) }, uF: { value: new THREE.Vector4(f.u0, f.v0, f.u1, f.v1) }, uAnc: { value: new THREE.Vector3(o.ax !== undefined ? o.ax : 0.5, o.ay !== undefined ? o.ay : 0.5, f.aspect) },
      uRot: { value: 0 }, uZ: { value: o.z }, uFlip: { value: o.flip ? -1 : 1 }, uAmb: U.uAmb, uFogC: U.uFogC, uSunC: U.uSunC, uGlowC: { value: new THREE.Vector3(...GLOW) },
      uFog: { value: o.fog || 0 }, uBright: { value: o.bright !== undefined ? o.bright : 1 }, uAlpha: { value: o.alpha !== undefined ? o.alpha : 1 }, uCut: { value: 0 }, uFoam: { value: o.foam !== undefined ? o.foam : 0.7 }, uUnder: { value: o.under !== undefined ? o.under : 0.12 }, uTime: U.uTime,
      uSoft: { value: o.soft || 0 }, uSoft2: { value: o.soft2 || 0 }, uLift: { value: 0 }, uBase: { value: o.base !== undefined ? o.base : -1e3 }, uRes: U.uRes, uHole: { value: new THREE.Vector2(...(o.hole || [0, 0])) }, uOccA: U.uOccA, uOccB: U.uOccB };
    this.mat = new THREE.ShaderMaterial({ vertexShader: CLIP_VS, fragmentShader: CLIP_FS, uniforms: this.u, ...PREMULT, side: THREE.DoubleSide });
    this.mesh = new THREE.Mesh(g, this.mat); this.mesh.frustumCulled = false; this.geo = g;
    W.keep(this); W.add(this.mesh);
  }
  frame(W, name) { const f = W.F(name); this.u.uF.value.set(f.u0, f.v0, f.u1, f.v1); this.u.uAnc.value.z = f.aspect; }
  at(x, y, rot, h) { const r = this.u.uRect.value; r.x = x; r.y = y; if (h !== undefined) r.w = h; this.u.uRot.value = rot || 0; }
  set alpha(v) { this.u.uAlpha.value = v; }
  dispose() { this.geo.dispose(); this.mat.dispose(); }
}

export async function coveBuild(W) {
  const R = W.R, LEN = W.len;
  { const k = audio.biomeNames ? audio.biomeNames.indexOf('Glowtide') : -1; if (k >= 0) W.d.audio = k; }   // the music is found by name: other chapters append theirs too
  await W.loadArt('cove');
  W.common();
  const has = (n) => !!W.imgs[n];
  // page 1: the small pieces
  const stk = ['st0', 'st1', 'st2', 'st3', 'st4'].map((n, i) => W.art(n, [900, 620, 620, 404, 294][i]));
  const rocks = ['rk0', 'rk1', 'rk2', 'rk3', 'rk4', 'rk5', 'rk6', 'rk7'].map((n) => W.art(n, 300));
  const kelp = ['kp0', 'kp1', 'kp2', 'kp3'].map((n) => W.art(n, 420, { leaf: -0.7 }));
  const pinks = ['kp4', 'kp5'].map((n) => W.art(n, 300, { leaf: 0.5 })), dune = ['kp6', 'kp7'].map((n) => W.art(n, 420, { leaf: -1 }));
  W.art('kp8', 0, { leaf: -0.4 }); W.art('kp9', 420);
  const jel = ['gw0', 'gw1', 'gw2', 'gw3'].map((n) => W.art(n, 420, { scale: 0.55 })), fishN = ['gw4', 'gw5', 'gw6', 'gw7'].map((n) => W.art(n, 200));
  W.art('pr0', 520); W.art('pr1', 300); W.art('pr2', 300); W.art('pr3', 239); W.art('pr4', 300); W.art('pr5', 500);
  ['sl0', 'sl1', 'sl2'].forEach((n) => W.art(n, 360));
  { const im = W.imgs.lh0; if (im) {   // keep only the islet and the tower: the half-transparent backing goes (a soft knee keeps their own edges)
    const c = document.createElement('canvas'), w = c.width = im.width, h = c.height = im.height, g = c.getContext('2d'); g.drawImage(im, 0, 0);
    // (the islet was cropped out of a wider painting: its rock runs off the left and bottom edges, a straight cut and a card's corner;
    // there it now frays out into the sea in a ragged fade)
    const d = g.getImageData(0, 0, w, h), a = d.data, nz = (u, k) => 0.5 * sin(u * 13.1 + k) + 0.3 * sin(u * 31.7 + 2 * k) + 0.2 * sin(u * 71.3 + 3 * k);
    // the left shore slopes down into the sea in a ragged line of rock (from just left of the tower at the turf to the waterline)
    for (let y = 0; y < h; y++) { const v = y / h, eL = 0.3 - 0.24 * sm(0.6, 0.97, v) + 0.045 * nz(v * 1.3, 1) + 0.012 * nz(v * 4.1, 5); for (let x = 0; x < w; x++) { const i = (y * w + x) * 4 + 3, u = x / w; a[i] = a[i] * sm(150, 205, a[i]) * sm(eL - 0.03, eL + 0.015, u) * sm(0, 0.05 + 0.02 * nz(u * 0.5, 2), 1 - v); } }
    g.putImageData(d, 0, 0); W.imgs.lh0 = c; } }
  const huts = ['hut0', 'hut1', 'hut2'].filter(has).map((n) => W.art(n, 560, { page: 2 })); W.art('jetty', 400, { page: 2 }); W.art('lh0', 1000, { page: 2 });
  W.art('canoe');
  const fgLow = ['fg0', 'fg1', 'fg2'].map((n) => W.art(n, 0, { scale: 0.3, as: n + 'b', leaf: n === 'fg1' ? -0.8 : 0 })), fgHang = [];   // (the painted hanging ivy came with a solid backing: not used)
  W.def('bdot', 32, 32, (c, w, h) => PT.softDot(c, w, h, '#b6fff0', 1));
  W.def('spray', 32, 32, (c, w, h) => PT.softDot(c, w, h, '#e8f4ff', 0.9));
  W.def('glowC', 128, 128, (c, w, h) => PT.glow(c, w, h, '#86fff0'));
  W.def('glowM', 128, 128, (c, w, h) => PT.glow(c, w, h, '#dce8ff'));
  // a lighthouse beam: a cone of light widening away from the lamp (ax 0: it starts at the lamp and points right)
  W.def('lbeam', 512, 128, (c, w, h) => {
    for (let x = 0; x < w; x++) {
      const u = x / w, hw = h * (0.06 + 0.44 * u), a = Math.pow(1 - u, 1.25) * Math.min(1, u * 40);
      const g = c.createLinearGradient(0, h / 2 - hw, 0, h / 2 + hw); g.addColorStop(0, 'rgba(220,232,255,0)'); g.addColorStop(0.5, `rgba(235,242,255,${a})`); g.addColorStop(1, 'rgba(220,232,255,0)');
      c.fillStyle = g; c.fillRect(x, h / 2 - hw, 1, hw * 2);
    }
  });
  await W.breathe();
  W.art('arch', 1352, { page: 2 }); ['sl3', 'sl4', 'sl5'].forEach((n) => W.art(n, 0, { page: 2 }));
  await W.breathe();
  ['cliff', 'shore', 'beach'].forEach((n) => W.art(n, 0, { page: 3 }));
  await W.breathe();

  // ---------------- the painted night: moon, milky way, the open sea
  W.backdrop({ a: W.tex.back, aspect: W.man.back.back[0] / W.man.back.back[1], sun: [0.759, 0.697], zoom: 1.04, vo: 0, twinkle: 0.9, haze: [0.43, 0.52, 0.32, 0] });
  W.toFront();
  const [wx0, wx1] = W.span(-200);
  W.makeWater({ x0: wx0 - 200, x1: wx1 + 200, y: 0, zFar: -420, zNear: 60, deep: v3('#071230'), glint: 0.85, calm: 1.3, bio: { col: GLOW, amb: 0.7 } });
  const bio = bioPool(W); W.bio = bio;
  // the river's current brought them in: the first frame already has a fading trail behind the canoe
  for (let i = 0; i < 14; i++) bio.add(W.d.start - 2.4 - i * 0.55, (i % 2 ? 0.12 : -0.12), { size: 0.4, dx: 0.4, life: 7, age: 1.4 + i * 0.38, k: 0.7 });
  for (const [x, a] of [[W.d.start + 1.5, 0.6], [W.d.start - 1, 1.6], [W.d.start - 4, 2.6]]) bio.add(x, 0.5, { ring: true, speed: 0.5, width: 0.12, r0: 0.1, life: 5, age: a, k: 0.9 });

  // ---------------- the lighthouse on the far headland, its beam turning slowly through the sea mist
  const LZ = -230, LX = 105, LH = 30, lw = LH * W.F('lh0').aspect, lamp = [LX + (0.492 - 0.5) * lw, LH * 0.879 - LH * 0.04];
  const LB = W.layer(LZ - 0.5, { cap: 4, dynamic: true, fog: 0 });
  const bBack = [LB.put('lbeam', lamp[0], lamp[1], 9, { w: 1, ax: 0, ay: 0.5, mode: 4, alpha: 0, phase: 1 }), LB.put('lbeam', lamp[0], lamp[1], 9, { w: 1, ax: 1, ay: 0.5, flip: true, mode: 4, alpha: 0, phase: 2 })];
  const LL = W.layer(LZ, { cap: 6, fog: 0.2, page: 2 });
  onWater(LL, 'lh0', LX, 0, LH, { sink: 0.04 });
  W._cove = { LL };   // for QA probes
  const LF = W.layer(LZ + 0.5, { cap: 8, dynamic: true });
  const bFront = [LF.put('lbeam', lamp[0], lamp[1], 9, { w: 1, ax: 0, ay: 0.5, mode: 4, alpha: 0, phase: 3 }), LF.put('lbeam', lamp[0], lamp[1], 9, { w: 1, ax: 1, ay: 0.5, flip: true, mode: 4, alpha: 0, phase: 4 })];
  const lCore = LF.put('glowM', lamp[0], lamp[1], 7, { ax: 0.5, ay: 0.5, mode: 1, alpha: 0.55, phase: 0 });
  const lFlare = LF.put('glowM', lamp[0], lamp[1], 30, { ax: 0.5, ay: 0.5, mode: 1, alpha: 0, phase: 0 });
  const lRefl = LF.put('glowM', lamp[0], -lamp[1] * 0.9, 34, { w: 7, ax: 0.5, ay: 0.5, mode: 1, alpha: 0, phase: 0 });
  W.ticks.push((S, dt, T) => {
    const th = T * 0.52 + 1.2, s = sin(th), c = cos(th), len = 150 * Math.abs(s) + 6, side = s >= 0 ? 0 : 1;
    const fw = Math.max(0, c), bk = Math.max(0, -c), hgt = 7 + 9 * Math.abs(s);
    for (let k = 0; k < 2; k++) {
      LB.s.size(bBack[k], len, hgt); LF.s.size(bFront[k], len, hgt);
      LB.s.look(bBack[k], k === side ? 0.75 * (0.35 + 0.65 * bk) * (0.4 + 0.6 * Math.abs(s)) : 0);
      LF.s.look(bFront[k], k === side ? 0.95 * (0.35 + 0.65 * fw) * (0.4 + 0.6 * Math.abs(s)) : 0);
    }
    const fl = Math.pow(fw, 10);
    LF.s.look(lFlare, 0.08 + 1.1 * fl); LF.s.look(lRefl, 0.04 + 0.4 * fl); LF.s.look(lCore, 0.5 + 0.4 * fl);
  });
  W.mist(-205, -8, 26, { alpha: 0.4, scale: 0.006, speed: 0.003, glow: 0.45 });
  await W.breathe();

  // ---------------- far sea stacks and the cove's cliffs
  const FS = W.layer(-118, { fog: 0.2, cap: 20 });
  onWater(FS, stk[0], 22, 0, 30, { sink: 0.02 }); onWater(FS, stk[2], 100, 0, 18, { sink: 0.02, flip: true }); onWater(FS, stk[1], 214, 0, 15, { sink: 0.02 }); onWater(FS, stk[4], 64, 0, 5, { sink: 0.05, flip: true }); onWater(FS, stk[4], 150, 0, 4, { sink: 0.05 });
  const CL = W.layer(-82, { fog: 0.13, cap: 20, page: 3 }), cw = 26 * W.F('cliff').aspect;
  for (const x of [-78, -78 + cw * 0.8, 228, 228 + cw * 0.8]) onWater(CL, 'cliff', x, 0, 26, { sink: 0.03, flip: x > 100 });
  { const CE = W.layer(-81.4, { fog: 0.13, cap: 6 }); onWater(CE, stk[1], 228 - cw * 0.5 + 2.5, 0, 19, { sink: 0.03 }); onWater(CE, stk[4], 228 - cw * 0.5 - 4, 0, 4, { sink: 0.05 }); }   // the cliff's cut end is hidden behind a stack and a reef
  W.mist(-80, -2, 9, { alpha: 0.5, scale: 0.012, speed: 0.006, glow: 0.4 });
  const MS = W.layer(-52, { fog: 0.08, cap: 20 });
  onWater(MS, stk[3], 60, 0, 8.5, { sink: 0.04 }); onWater(MS, stk[4], 86, 0, 3.4, { sink: 0.06 }); onWater(MS, stk[0], 140, 0, 17, { sink: 0.02, flip: true }); onWater(MS, stk[2], 252, 0, 13, { sink: 0.03 });
  await W.breathe();

  // ---------------- the whale, out past the stacks
  const WZ = -46, WX = 154;
  const wBack = new ClipSprite(W, 'sl3', { x: WX, y: -3, z: WZ, h: 2.4, ax: 0.5, ay: 0, fog: 0.06, bright: 1.1, under: 0.16 });
  const wBreach = new ClipSprite(W, 'sl4', { x: WX + 6, y: -16, z: WZ, h: 14, ax: 0.5, ay: 0, fog: 0.06, bright: 1.15, under: 0.2, foam: 1.2 });
  const wTail = new ClipSprite(W, 'sl5', { x: WX - 4, y: -6, z: WZ, h: 4.4, ax: 0.5, ay: 0, fog: 0.06, bright: 1.1, under: 0.16 });
  const WP = new Pool(W, WZ + 0.3, 90, 'bdot', 1), WM = new Pool(W, WZ + 0.4, 30, 'spray', 0, undefined, 1.2);
  const wh = { st: 0, t: 0, x: WX }; W.whale = wh;   // (W.whale: a test hook)
  // each painting of the whale shows (with its under-water glow) only while it is in use: nothing lingers in the water before or after
  for (const c of [wBack, wTail, wBreach]) { c.alpha = 0; c.u.uUnder.value = 0; }
  const spout = (x, n) => { WP.emit(x, 0.6, { n, spread: 0.6, sy: 0.2, up: 9, vs: 1.6, grav: -7, size: 0.32, life: 2.2, alpha: 1, drag: 0.4, wob: 0.3 }); WM.emit(x, 1.5, { n: 10, spread: 1.2, up: 5, vs: 1.2, grav: -1.5, size: 1.3, grow: 2.2, life: 3.2, alpha: 0.35, drag: 0.8, wind: 0.4 }); };
  const crash = (x) => {
    for (const [sp, w, l] of [[3.2, 0.9, 5], [2.0, 0.6, 4.4], [1.1, 0.4, 3.6]]) bio.add(x, WZ, { ring: true, speed: sp, width: w, r0: 1.5, life: l, k: 1.4 });
    bio.add(x, WZ, { size: 4, life: 3.6, k: 1.6 });
    WP.emit(x, 0.4, { n: 60, spread: 5, sy: 0.4, up: 8, vs: 7, grav: -8, size: 0.34, life: 2.4, alpha: 1, drag: 0.5 });
    WM.emit(x, 1, { n: 20, spread: 5, up: 4, vs: 3, grav: -1.2, size: 2, grow: 2, life: 3.4, alpha: 0.4, drag: 0.8 });
  };
  W.ticks.push((S, dt) => {
    if (wh.st === 0 && S.px > 141) { wh.st = 1; wh.t = 0; }
    if (wh.st === 1) {                                     // a long dark back rises, breathes out a plume of light, and rolls under
      wh.t += dt; const t = wh.t, up = sm(0, 1.8, t) * (1 - sm(4, 6, t));
      wBack.at(WX + t * 0.5, -2.6 + 1.45 * up, -0.02 * up); wBack.alpha = up > 0.003 ? 1 : 0; wBack.u.uUnder.value = 0.08 * up;
      if (t > 1.9 && !wh.blow) { wh.blow = true; spout(WX + 3.5 + t * 0.5, 50); bio.add(WX + 3.5, WZ, { ring: true, speed: 1.4, width: 0.6, r0: 1, life: 4.5, k: 1.2 }); notice(S, WX, 4, 4); S.dogBark = true; }
      if (t > 1 && ((t * 10) | 0) % 4 === 0) bio.add(WX + t * 0.5 + (Math.random() - 0.5) * 9, WZ + (Math.random() - 0.5) * 1.5, { size: 1.3, dx: 1.6, life: 2.6, k: 0.55 });
      const tu = sm(4.6, 6.2, t) * (1 - sm(7, 9.5, t));  // then the tail lifts and slides down after it
      wTail.at(WX + 4 + t * 0.4, -4.2 + 3.6 * tu, 0.05 - 0.1 * tu); wTail.alpha = tu > 0.003 ? 1 : 0; wTail.u.uUnder.value = 0.08 * tu;
      if (t > 6.3 && !wh.fl) { wh.fl = true; bio.add(WX + 7.5, WZ, { ring: true, speed: 1.6, width: 0.6, r0: 1, life: 4, k: 1 }); WP.emit(WX + 7, 1.8, { n: 22, spread: 1.4, up: 1, vs: 1, grav: -6, size: 0.24, life: 1.4, alpha: 1 }); }
      if (t > 9.6) { wh.st = 2; wh.t = 0; wBack.alpha = wTail.alpha = 0; }
    }
    if (wh.st === 2) { wh.t += dt; if (wh.t > 1.2 && S.px > 158) { wh.st = 3; wh.t = 0; wh.bx = Math.min(S.px + 9, 168); notice(S, wh.bx, 5, 5); } }   // (open water: further on it came down on the stilt huts)
    if (wh.st === 3) {                                     // the breach: up out of the glowing sea, a slow twist, and down on its back
      wh.t += dt; const t = wh.t, bx = wh.bx;
      let y, r;
      if (t < 1.3) { const u = sm(0, 1.3, t); y = -15 + 13 * (1 - (1 - u) * (1 - u)); r = 0.18 - 0.3 * u; }
      else { const u = clamp((t - 1.3) / 1.7, 0, 1); y = -2 - 13 * u * u; r = -0.12 - 1.1 * u * u; }
      wBreach.at(bx + (t < 1.3 ? 0 : -(t - 1.3) * 2.4), y, r); wBreach.alpha = t < 3.3 ? 1 : 0; wBreach.u.uUnder.value = 0.2 * (1 - sm(0.45, 1.0, t)); wBreach.u.uFoam.value = 1.1 - 0.85 * sm(1.4, 2.0, t);   // the lit seam only where it breaks the surface, not all along it as it falls   // the glow under it only while it rises out
      if (t > 0.05 && !wh.b0) { wh.b0 = true; bio.add(bx, WZ, { ring: true, speed: 2.4, width: 0.8, r0: 2, life: 3, k: 1.3 }); WP.emit(bx, 0.4, { n: 30, spread: 2.5, up: 6, vs: 3, grav: -8, size: 0.3, life: 1.6, alpha: 1 }); }
      if (t > 0.6 && t < 2.2 && ((t * 30) | 0) % 2 === 0) WP.emit(bx + (Math.random() - 0.5) * 3, 2 + Math.random() * 8, { n: 1, spread: 1.5, up: -0.5, vs: 1, grav: -6, size: 0.26, life: 1.4, alpha: 0.9 });   // water streaming off its flanks
      if (t > 2.45 && !wh.b1) { wh.b1 = true; crash(bx - 3.5); S.dogBark = true; S.dogAlert = 4; }
      if (t > 3.4) { wh.st = 4; wBreach.alpha = 0; }
    }
    if (wh.st >= 1) { const fade = clamp((S.px - WX) / 70, 0, 1); WP.L.s.mesh.visible = fade < 1; }
  });
  await W.breathe();

  // ---------------- fishing huts on stilts, their windows still lit
  const HZ = -30, HL = W.layer(HZ, { fog: 0.05, cap: 40, page: 2 }), HG = W.layer(HZ + 0.1, { cap: 12 });
  const hutX = [181, 193.5, 203.5];
  onWater(HL, 'jetty', 188, 0, 1.9, { sink: 0.2 });
  const win = { hut0: [0.31, 0.722], hut1: [0.579, 0.58], hut2: [0.342, 0.702] };
  hutX.forEach((x, k) => {
    const n = huts[k % huts.length], h = [4.4, 4.9, 3.8][k], fl = k === 1, wv = win[n] || [0.5, 0.6], wx = x + (wv[0] - 0.5) * h * W.F(n).aspect * (fl ? -1 : 1), wy = h * (wv[1] - 0.06);
    onWater(HL, n, x, 0, h, { sink: 0.06, flip: fl });
    HG.put('glowA', wx, wy, 2.6, { ax: 0.5, ay: 0.5, mode: 1, alpha: 0.32, phase: k * 2 });
    HG.put('glowA', wx, -wy * 0.85, 3.6, { w: 0.9, ax: 0.5, ay: 0.5, mode: 1, alpha: 0.2, phase: k * 2 + 1 });   // its light lying on the water
  });
  // a low rocky shore at the start and toward the beach
  const SH = W.layer(-22, { fog: 0.06, cap: 20, page: 3 }), sw = 5.6 * W.F('shore').aspect;
  for (const [x, h] of [[-34, 6], [-34 + sw * 0.72, 5.2], [221, 5.6], [221 + sw * 0.7, 4.6], [221 + sw * 1.35, 6]]) onWater(SH, 'shore', x, 0, h, { sink: 0.12, flip: x > 100 && x < 240 });
  { const SE = W.layer(-21.6, { fog: 0.06, cap: 16 }), e = 221 - sw * 0.5;   // the shore's ends taper into rocks, so no strip ends in a cut
    onWater(SE, rocks[2], e + 1.2, 0, 2.6, { sink: 0.1 }); onWater(SE, rocks[0], e - 1.6, 0, 1.7, { sink: 0.12, flip: true }); onWater(SE, rocks[3], e - 3.8, 0, 0.9, { sink: 0.2 }); onWater(SE, kelp[2], e - 0.4, 0, 1.6, { sink: 0.1, sway: 0.03 }); onWater(SE, kelp[0], e + 2.6, 0, 1.4, { sink: 0.1, sway: 0.03, flip: true }); }
  W.mist(-21, -0.8, 3, { alpha: 0.4, scale: 0.03, speed: 0.012, glow: 0.4 });
  await W.breathe();

  // ---------------- islets, kelp and rocks out on the water
  const IS = W.layer(-11, { fog: 0.03, cap: 120 });
  for (const [x, k, h] of [[4, 0, 1.4], [33, 2, 1.1], [48, 1, 0.9], [96, 0, 1.2], [146, 2, 1.3], [176, 1, 1.0], [214, 0, 1.4]]) {
    // (wl + root: each clump goes into the water at a soft, darkened waterline; their painted bases ended in a straight cut laid on the sea)
    onWater(IS, rocks[k], x, 0, h, { sink: 0.18, flip: x % 2 === 0, wl: 1, root: 0.14 });
    for (let i = 0; i < 3; i++) onWater(IS, kelp[(R() * 4) | 0], x + (R() - 0.5) * 3.5, 0, 1.1 + R() * 0.9, { sink: 0.16, sway: 0.03, dz: R() * 1.5, flip: R() < 0.5, root: 0.16 });
  }
  onWater(IS, rocks[6], 40, 0, 2.6, { sink: 0.08 }); onWater(IS, rocks[4], 152.5, 0, 0.9, { sink: 0.2 });
  W.mist(-9, -0.4, 2.2, { alpha: 0.22, scale: 0.05, speed: 0.02, glow: 0.5 });

  // ---------------- the great arch: its far side stands behind the canoe; the near side will pass overhead
  const AX = 113, AH = 9.5;
  const AF = W.layer(-7, { fog: 0.04, cap: 4, page: 2 });
  onWater(AF, 'arch', AX, 0, AH, { sink: 0.05, bright: 0.8 });
  const KF = W.layer(-5.6, { cap: 60 });
  for (let i = 0; i < 12; i++) { const x = 8 + R() * (LEN - 20); if (x > 222) continue; R(); R(); R(); }   // (floating kelp mats removed: upright, they read as branches hovering over the water; the dice keep the layout)
  for (let i = 0; i < 30; i++) { const x = 6 + R() * (LEN - 26), cl = sin(x * 0.07 + 1) * sin(x * 0.023); if (cl < 0.2) continue; onWater(KF, kelp[(R() * 4) | 0], x, 0, 0.9 + R() * 0.8, { sink: 0.12, sway: 0.04, dz: -2.2 - R() * 3, flip: R() < 0.5 }); }   // well behind the canoe's track: nearer, the fronds stood over the far gunwale as if growing in the boat

  // ---------------- the seal on its rock
  const SX = 136, SZ = -6.2, rkH = 1.1;
  const SR = W.layer(SZ - 0.05, { cap: 4 }); SR.put(rocks[5], SX, -0.02, -rkH * 0.6, { mode: 2, alpha: 0.45, bright: 0.75 });   // its mirror image
  new ClipSprite(W, rocks[5], { x: SX, y: -rkH * 0.42, z: SZ - 0.05, h: rkH, ax: 0.5, ay: 0, foam: 0.1, under: 0 });   // (a faint wet seam: brighter, the shelf read as a disc hovering over a glow)   // the shelf sits half sunk, cut at the surface, so it never hovers
  const sY = rkH * 0.33;
  const seal = new ClipSprite(W, 'sl0', { x: SX + 0.1, y: sY, z: SZ, h: 0.92, ax: 0.5, ay: 0, bright: 1.05, foam: 0.9, under: 0.25 });
  const se = { st: 0, t: 0 }, SP = new Pool(W, SZ + 0.1, 20, 'bdot', 1);
  W.ticks.push((S, dt, T) => {
    const d = SX - S.px;
    if (se.st === 0) { seal.at(SX + 0.1, sY, 0.03 * sin(T * 0.8) + (sin(T * 0.23) > 0.8 ? 0.06 : 0)); if (d < 10) { se.st = 1; se.t = 0; S.dogBark = true; notice(S, SX, 3, 3); } }
    else if (se.st === 1) { se.t += dt; seal.at(SX + 0.1, sY, 0.12 * sin(se.t * 5) * exp(-se.t)); if (se.t > 1.4 && se.t < 1.5) S.dogBark = true; if (d < 5.5 || se.t > 6) { se.st = 2; se.t = 0; seal.frame(W, 'sl2'); seal.u.uRect.value.w = 1.0; } }
    else if (se.st === 2) {                                 // off the rock head first, into the glow
      se.t += dt; const u = clamp(se.t / 0.8, 0, 1), x = SX + 0.4 + u * 1.6, y = sY - 0.04 + 0.5 * 4 * u * (1 - u) - 1.5 * u * u;
      seal.at(x, y, -0.2 - 0.9 * u);
      if (u >= 1) { se.st = 3; se.t = 0; seal.alpha = 0; bio.add(x, SZ, { ring: true, speed: 1.1, width: 0.25, r0: 0.2, life: 3, k: 1.3 }); SP.emit(x, 0.1, { n: 16, spread: 0.6, up: 2.8, vs: 1.8, grav: -7, size: 0.1, life: 1, alpha: 1 }); }
    } else if (se.st === 3) {                               // and away under the water, a comet of light
      se.t += dt; if (se.t < 3.2 && ((se.t * 20) | 0) !== ((se.t - dt) * 20 | 0)) { const u = se.t / 3.2; bio.add(SX + 2 + u * 9, SZ - u * 5 + sin(se.t * 4) * 0.3, { size: 0.45, dx: 0.5, dz: -0.25, life: 2.2, k: 0.9 * (1 - u * 0.5) }); }
    }
  });

  // ---------------- the bell buoy
  const BX = 92, BZ = -10, BH = 3.5;   // (at z -3.4 its foot hid behind the hull: a mast growing out of the canoe)
  const BL = W.layer(BZ, { cap: 4, dynamic: true });
  const bRef = BL.put('pr0', BX, -0.02, -BH * 0.8, { ax: 0.5, mode: 2, alpha: 0.42, bright: 0.75 }), bI = BL.put('pr0', BX, -BH * 0.12, BH, { ax: 0.5 });
  const buoy = { a: 0, v: 0 };
  W.ticks.push((S, dt, T) => {
    const st = Math.min(dt, 0.033); buoy.v += (-14 * buoy.a - 1.1 * buoy.v) * st; buoy.a += buoy.v * st;
    const r = 0.05 * sin(T * 1.05) + buoy.a, y = -BH * 0.12 + 0.05 * sin(T * 1.05 + 1.2);
    BL.s.rot(bI, r); BL.s.move(bI, BX, y); BL.s.rot(bRef, -r); BL.s.move(bRef, BX, -0.02 + 0.03 * sin(T * 1.05 + 1.2));
  });
  W.interact({ x: BX - 2.6, r: 3.0, hint: 'ring the bell buoy', y: 3.2, z: BZ, once: false, again: 3, onAct: (S) => {
    buoy.v += 1.6; touch(S, BX, { busy: 0, reach: 1.1 }); audio.chime(); S.dogBark = true;
    bio.add(BX, BZ, { ring: true, speed: 1.2, width: 0.22, r0: 0.6, life: 3.4, k: 1.4 }); bio.add(BX, BZ, { ring: true, speed: 0.7, width: 0.16, r0: 0.4, life: 3, k: 1 }); bio.add(BX, BZ, { size: 1, life: 2.4, k: 1 });
  } });

  // ---------------- under the water: jellyfish drifting, a shoal of glowing fish
  const UW = W.layer(-1.4, { cap: 40, dynamic: true });
  const jellies = [];
  for (let i = 0; i < 8; i++) {
    const x = 62 + i * 3.6 + R() * 2, z = -1.7 - R() * 1.6, h = 1.0 + R() * 0.7, nm = jel[i % 4];
    jellies.push({ x, z, h, y: -0.32 - h * 0.55 - R() * 0.45, ph: R() * 6, asp: W.F(nm).aspect, i: UW.put(nm, x, -0.6, h, { dz: z - UW.z, ax: 0.5, ay: 0.5, mode: 1, alpha: 0.3 }), gi: UW.put('glowC', x, -0.04, 0.6, { w: 2.6, dz: z - UW.z, ax: 0.5, ay: 0.5, mode: 1, alpha: 0.16, phase: i }) });
  }
  const fish = [];
  for (let i = 0; i < 9; i++) fish.push({ dx: (R() - 0.5) * 3.6, dz: -0.6 - R() * 2.2, dy: -0.3 - R() * 0.3, h: 0.34 + R() * 0.16, ph: R() * 6, nm: fishN[i % 4], v: 0, dart: 0, i: UW.put(fishN[i % 4], 0, -9, 0.2, { ax: 0.5, ay: 0.5, mode: 1, alpha: 0 }) });
  const shoal = { on: false, t: 0, x: 0, dir: -1, v: 0, done: 0 };
  W.ticks.push((S, dt, T) => {
    for (const j of jellies) {
      if (Math.abs(j.x - S.px) > 22) continue;
      const p = sin(T * 1.6 + j.ph), x = j.x + sin(T * 0.13 + j.ph) * 0.6, y = j.y + 0.06 * sin(T * 0.8 + j.ph) + 0.03 * p;
      UW.s.move(j.i, x, y, j.z); UW.s.size(j.i, j.h * j.asp * (1 + 0.07 * p), j.h * (1 - 0.06 * p)); UW.s.move(j.gi, x, -0.04, j.z);
    }
    // a shoal: once against the canoe beneath the jellyfish, once alongside it toward the beach
    if (!shoal.on && shoal.done === 0 && S.px > 57) { shoal.on = true; shoal.t = 0; shoal.x = S.px + 15; shoal.dir = -1; shoal.v = 3.4; shoal.done = 1; }
    if (!shoal.on && shoal.done === 1 && S.px > 194) { shoal.on = true; shoal.t = 0; shoal.x = S.px - 8; shoal.dir = 1; shoal.v = Math.max(3.2, S.vel + 1.2); shoal.done = 2; }
    if (!shoal.on) return;
    shoal.t += dt; shoal.x += shoal.dir * shoal.v * dt; if (shoal.dir > 0) shoal.v += (Math.max(2.6, S.vel + 0.9) - shoal.v) * (1 - exp(-dt));
    const fade = clamp(shoal.t / 0.8, 0, 1) * clamp((shoal.dir < 0 ? shoal.x - (S.px - 14) : (S.px + 18) - shoal.x) / 3, 0, 1);
    for (const f of fish) {
      f.dart -= dt; if (f.dart < -1.2 - Math.random() * 2) f.dart = 0.35;   // now and then one darts ahead and back into line
      const da = f.dart > 0 ? sin(f.dart / 0.35 * Math.PI) * 0.9 : 0, x = shoal.x + f.dx + shoal.dir * da + sin(T * 0.9 + f.ph) * 0.25, z = f.dz + sin(T * 0.6 + f.ph) * 0.2;
      UW.s.frame(f.i, W.F(f.nm), shoal.dir < 0); UW.s.move(f.i, x, f.dy + sin(T * 2 + f.ph) * 0.03, z);
      const wig = 1 + 0.08 * sin(T * 14 + f.ph);
      UW.s.size(f.i, f.h * W.F(f.nm).aspect * wig, f.h); UW.s.rot(f.i, 0.06 * sin(T * 7 + f.ph)); UW.s.look(f.i, 0.68 * fade);
      if (fade > 0.2 && Math.random() < dt * 5) bio.add(x - shoal.dir * 0.3, z, { size: 0.24, dx: 0.4 + da * 0.4, life: 1.8, k: 0.7 * fade });
    }
    // Moss sees them go under the bow and paws at the light
    if (shoal.dir < 0 && !shoal.paw && shoal.x < S.px + 4) { shoal.paw = 0.01; S.dogAlert = 4; notice(S, S.px + 2, 3, 4); }
    if (shoal.paw) { const p0 = shoal.paw; shoal.paw += dt; for (const tt of [0.4, 1.1, 1.9]) if (p0 < tt && shoal.paw >= tt) { bio.add(S.px + 1.9, 0.3, { ring: true, speed: 0.5, width: 0.1, r0: 0.05, life: 2.2, k: 1.2 }); bio.add(S.px + 1.9, 0.3, { size: 0.22, life: 1.8, k: 1 }); WPn.emit(S.px + 1.9, 0.12, { n: 7, spread: 0.2, up: 1.6, vs: 1, grav: -7, size: 0.05, life: 0.7, alpha: 1 }); if (tt > 1.5) S.dogBark = true; } }
    if (fade <= 0 && shoal.t > 2) { shoal.on = false; for (const f of fish) UW.s.look(f.i, 0); }
  });

  // ---------------- paper lanterns set adrift (on the near side of the hull, made after the canoe so they draw in front of it: on the far
  // side they vanished behind the hull and then rode along its gunwale) and the cyan light the glow throws up
  let PL = null, lans = [];
  const makeLans = () => { PL = W.layer(1.0, { cap: 16, dynamic: true }); lans = [0, 1, 2].map((k) => ({ t: 99, x: 0, z: 1, vx: 0, vz: 0, k, rip: 0,
    r: PL.put('glowA', 0, -1, 2.6, { w: 0.5, ax: 0.5, ay: 0.5, mode: 1, alpha: 0 }), i: PL.put('pr1', 0, -9, 0.6, { ax: 0.5, alpha: 0 }), g: PL.put('glowA', 0, -9, 2.2, { ax: 0.5, ay: 0.5, mode: 1, alpha: 0 }),
    l: W.light(0, -9, 1, [1, 0.6, 0.28], 0, 3.2, 0.15) })); };
  let lk = 0;
  // (the prompt rides with the canoe while the lanterns last, a few seconds after each one, not back at once and left behind over the
  // water; each lantern goes into the water off the bow on the near side, where its raft lies below the hull: set down beside the
  // camper it sat on the hull's side between him and Moss)
  let lanPx = 184;
  W.ticks.push((S) => { lanPx = S.px; });
  W.interact({ x: () => clamp(lanPx, 184, 204), r: 4, hint: 'set a lantern adrift', y: 2.6, z: 1, once: false, again: 7, when: () => lk < 3 && lanPx > 180 && lanPx < 206, onAct: (S) => {
    const o = lans[lk++]; o.t = 0; o.x = S.px + 1.9; o.z = 2.2; o.vx = 0.7 + S.vel * 0.3; o.vz = 0.3;
    touch(S, S.px + 0.6, { busy: 0, reach: 1.4 }); bio.add(o.x, o.z, { ring: true, speed: 0.6, width: 0.14, r0: 0.15, life: 2.6, k: 1 });
  } });
  W.ticks.push((S, dt, T) => {
    for (const o of lans) {
      if (o.t > 40) continue;
      o.t += dt; o.x += o.vx * dt; o.z += o.vz * dt; o.vx += (0.35 - o.vx) * dt * 0.3; o.vz += (0.03 - o.vz) * dt * 0.4;
      const a = clamp(o.t * 3, 0, 1) * clamp((44 - o.t) / 4, 0, 1), bob = 0.025 * sin(T * 1.7 + o.k) + exp(-o.t * 1.5) * sin(o.t * 8) * 0.05, fl = 1 + 0.08 * sin(T * 9 + o.k * 3);
      PL.s.move(o.i, o.x, -0.05 + bob, o.z); PL.s.look(o.i, a); PL.s.rot(o.i, exp(-o.t) * sin(o.t * 6) * 0.1);
      PL.s.move(o.g, o.x, 0.25 + bob, o.z); PL.s.look(o.g, 0.42 * a * fl); PL.s.move(o.r, o.x, -0.7, o.z); PL.s.look(o.r, 0.3 * a * fl);
      o.l.x = o.x; o.l.y = 0.3; o.l.z = o.z; o.l.i = 0.8 * a * fl;
      o.rip -= dt; if (o.rip < 0 && o.t < 30) { o.rip = 1.1; bio.add(o.x, o.z, { ring: true, speed: 0.35, width: 0.1, r0: 0.25, life: 2.4, k: 0.45 }); }
    }
  });
  const glowL = W.light(0, 0.2, 0.2, [0.3, 1, 0.85], 0, 3.6, 0.1);

  // ---------------- the beach at the end: wet sand rising behind the canoe (drawn before it; the near strip comes later)
  const BXs = 220;   // the beach strip's left end: its sand bar (masked by artgen/cove_beach_mask.py) begins about 2.8 m in
  const BB = W.layer(-1.6, { cap: 20, page: 3 }), bw = 6.5 * W.F('beach').aspect;
  BB.put('beach', BXs + bw * 0.5, 0.06 - 0.457 * 6.5, 6.5, { root: 0.3 });
  BB.put('beach', BXs + bw * 1.42, 0.2 - 0.457 * 6.5, 6.5, { flip: true, root: 0.3 });
  const BP = W.layer(-1.3, { cap: 40 });
  // the painted sand's height along the strip (measured from beach.png: top of the paint at each fraction of its width)
  const TOP = [[0, 0.457], [0.25, 0.467], [0.3, 0.481], [0.4, 0.528], [0.5, 0.564], [0.6, 0.683], [0.8, 0.79], [0.95, 0.9]];
  const sandY = (x) => { const u = clamp((x - BXs) / bw, 0, 0.95); let k = 1; while (k < TOP.length - 1 && TOP[k][0] < u) k++; const [u0, v0] = TOP[k - 1], [u1, v1] = TOP[k]; return 0.06 - 0.457 * 6.5 + (v0 + (v1 - v0) * (u - u0) / (u1 - u0)) * 6.5 - 0.12; };
  BP.put(rocks[7], BXs + 6.6, sandY(BXs + 6.6) - 0.1, 0.8, { contact: 0.9 }); BP.put('pr3', BXs + 8.3, sandY(BXs + 8.3) - 0.08, 0.7, { contact: 1, rot: -0.08 }); BP.put('pr4', BXs + 5.2, sandY(BXs + 5.2) - 0.05, 0.36, { contact: 1 });
  { const px = BXs + 11.6, py = sandY(px) - 0.15; BP.put('pr5', px, py, 2.1, { contact: 0.6 }); W.light(px + 0.25, py + 1.3, -1.3, [1, 0.7, 0.38], 1.1, 5, 0.1); BP.put('glowA', px + 0.25, py + 1.45, 2.2, { ax: 0.5, ay: 0.5, mode: 1, alpha: 0.4, phase: 2 }); }
  for (let i = 0; i < 9; i++) { const x = BXs + 7.5 + R() * 8, n = dune[(R() * 2) | 0], h = 0.8 + R() * 0.6, fl = R() < 0.5; if (x > BXs + 6.3 && x < BXs + 9.2) continue; BP.put(n, x, sandY(x) - 0.12, h, { sway: 0.06, root: 0.15, flip: fl, bright: 0.9 }); }   // (none on the painted beached rowboat)

  // ---------------- the canoe, Moss at the bow
  W.actors({ boat: true });
  W.puffs(['spray'], 40);
  makeLans();
  const WPn = new Pool(W, 0.5, 60, 'bdot', 1);
  // drops go out where they meet the sea (they used to keep falling, streaks of light below the surface)
  W.ticks.push(() => { for (const P of [WP, SP, WPn]) if (P.live) for (const p of P.p) if (p.life < p.max && p.vy < 0 && p.y < -0.03) { p.life = p.max; P.L.s.look(p.i, 0); } });
  // every stroke lights the sea: the blade leaves a streak of light where it pulls, a swirl where it leaves the water, drips
  // that glow as they fall; the hull draws a fading trail, and a trailed hand its own
  let wetT = 0, wasWet = false, sternT = 0, bowT = 0, handT = 0, side = 1;
  W.ticks.push((S, dt) => {
    const c = W.camper, bx = S.px + (c.blade ? c.blade[0] : 0.8), bz = c.bladeSide === -1 ? -0.85 : 0.55;
    if (S.splash) { S.splash = false; bio.add(bx, bz, { ring: true, speed: 0.55, width: 0.1, r0: 0.05, life: 2.2, k: 1.1 }); if (c.bladeSide !== -1) WPn.emit(bx, 0.08, { n: 6, spread: 0.25, up: 1.4, vs: 1.2, grav: -7, size: 0.05, life: 0.6, alpha: 1 }); }
    if (c.bladeWet && S.vel > 0.05) { wetT -= dt; if (wetT < 0) { wetT = 0.085; bio.add(bx, bz + (Math.random() - 0.5) * 0.1, { size: 0.34, dx: 0.22, life: 2.6, k: 0.95 }); } }
    if (wasWet && !c.bladeWet) { bio.add(bx, bz, { ring: true, speed: 0.35, width: 0.08, r0: 0.08, life: 2, k: 0.9 }); if (c.bladeSide !== -1) WPn.emit(bx + 0.3, 0.35, { n: 8, spread: 0.6, sy: 0.3, up: 0.6, vs: 0.6, grav: -6, size: 0.045, life: 0.8, alpha: 1 }); }
    wasWet = c.bladeWet;
    const v = Math.abs(S.vel), vk = clamp(v / 2.4, 0, 1);
    sternT -= dt; if (v > 0.25 && sternT < 0) { sternT = 0.26; side = -side; bio.add(S.px - 2.15, side * 0.15, { size: 0.4, dx: 0.45, life: 3.6, k: 0.55 * vk }); }
    bowT -= dt; if (v > 0.4 && bowT < 0) { bowT = 0.45; for (const zz of [0.42, -0.42]) bio.add(S.px + 2.2, zz, { size: 0.24, dx: 0.35, dz: zz * 0.3, life: 1.6, k: 0.42 * vk }); }
    // the trailed hand: where the 3D camper's fingers meet the water (trailHand, his own frame), else beside the bow seat
    const th = c.trailHand, hx = th ? S.px + th[0] : S.px + 0.6, hz = th ? th[2] + 0.1 : 0.66;
    if (S.trail > 0) { handT -= dt; if (handT < 0) { handT = 0.1; if (!c.trailHand || (c.trailW || 0) > 0.6) bio.add(hx, hz, { size: 0.28, dx: 0.2, life: 2.8, k: 1.1 }); } if ((c.trailW !== undefined ? c.trailW < 0.5 && S.trail < 1.4 : S.trail < 0.1) && !S.trailUp) { S.trailUp = true; WPn.emit(hx, 0.25, { n: 10, spread: 0.3, up: 1.2, vs: 0.6, grav: -7, size: 0.045, life: 0.8, alpha: 1 }); } }
    else S.trailUp = false;
    glowL.x = S.px; glowL.z = 0.25; glowL.i = 0.4 * bio.energy;
    if (AN) AN.u.uLift.value = 0.015 + 0.07 * bio.energy;
  });
  // a hint the first time the glow is all around: a hand in the water
  W.interact({ x: 72, r: 6, hint: 'trail a hand in the water', y: 2.4, z: 0.6, onAct: (S) => { S.trail = 2.6; S.reachT = 2.2; S.dogAlert = 2; notice(S, S.px + 1, 2, 2); } });

  // ---------------- near the lens: kelp and rocks breaking the surface, soft dark foreground
  const NB = W.layer(1.7, { cap: 6, page: 3 });
  NB.put('beach', BXs + 2.4 + bw * 0.5, -0.04 - 0.457 * 6.5, 6.5, { root: 0.3, bright: 0.8 });
  const N2 = W.layer(2.6, { cap: 120, bright: 0.72 });
  for (let i = 0; i < 40; i++) {
    const x = -6 + R() * (LEN + 10), cl = sin(x * 0.11 + 4) * sin(x * 0.037 + 1); if (cl < 0.42 || (x > 104 && x < 124) || x > 224) continue;
    const isK = R() < 0.75, nm = isK ? kelp[(R() * 4) | 0] : rocks[(R() * 3) | 0], hh = 0.9 + R() * 0.8, dz = R() * 1.4, fl = R() < 0.5;
    if (isK) onWater(N2, nm, x, 0, 0.5 + (hh - 0.9) * 0.55, { sink: 0.16, sway: 0.04, dz: 0.5 + dz, flip: fl });   // (low fronds, nearer the lens: taller ones rose over the hull to the gunwale and the paddle hand as the canoe passed)
    else onWater(N2, nm, x, 0, 0.42 + (hh - 0.9) * 0.35, { sink: 0.3, dz: 1.7 + dz * 0.8, flip: fl });   // (a rock barely breaking the surface, nearer the lens: on screen it stays below the canoe, never across its hull)
  }
  // the near side of the arch: its span and the tops of its legs pass right over the camera; the legs melt away below
  const AN = new ClipSprite(W, 'arch', { x: AX + 2, y: -2.6, z: 6.2, h: 13.5, ax: 0.5, ay: 0, flip: true, bright: 0.42, foam: 0, under: 0, soft: 3.4, soft2: 1.6, base: 0, hole: [1.9, 1.7] });   // (hole: the legs melt only where they would hide the canoe; elsewhere they are solid rock down to the sea, the moon showed through them)
  AN.u.uCut.value = 1.0;   // its legs melt into the sea mist long before they reach the water, so it never hides the canoe
  W.mist(6.5, -0.6, 3.8, { range: [AX - 16, AX + 20], alpha: 0.42, scale: 0.05, speed: 0.02, glow: 0.3 });
  { const FS0 = W.layer(5, { cap: 12, bright: 0.5 }); onWater(FS0, rocks[0], 4.4, 0, 1.7, { sink: 0.14 }); onWater(FS0, kelp[1], 3.5, 0, 2.2, { sink: 0.1, sway: 0.04 }); onWater(FS0, kelp[3], 5.6, 0, 1.6, { sink: 0.1, sway: 0.04, flip: true }); }   // the opening shot is framed by a dark kelp-hung rock near the lens
  foreground(W, fgLow, fgHang, { gap: [9, 22], hr: [2.2, 3.6], drop: 2.9, hangGap: 46, hangH: 3.4, hangBright: 0.55, bright: 0.7, avoid: [[-8, 15], [98, 128], [218, 250]] });
  // under the arch the night closes in, so the glow on the water does the lighting
  W.ticks.push((S) => { const k = sm(5, 1, Math.abs(S.camX - AX - 1) - 6); const a = U.uAmb.value; a.multiplyScalar(1 - 0.32 * k); W.water.u.uBioK.value = 1 + 0.6 * k; });

  // ---------------- air
  bokeh(W, [0.5, 0.85, 1], 12, 0.05);
  W.particles({ n: 90, kind: 0, box: [50, 2.4, 16], y0: 0.05, z0: -9, vel: [0.05, 0.02], wob: [0.5, 0.2, 0.6], size: [0.03, 0.08], col: [0.5, 1, 0.92], alpha: 0.55, tw: 3, twAmt: 1, seed: 17 });
  W.particles({ n: 40, kind: 0, box: [60, 9, 30], y0: 1, z0: -30, vel: [0.08, 0.01], wob: [0.4, 0.3, 0.4], size: [0.05, 0.12], col: [0.8, 0.88, 1], alpha: 0.35, tw: 1.5, twAmt: 0.8, seed: 23 });
  // landing: the hull rides up onto the wet sand and stops
  W.ticks.push((S, dt) => {
    if (S.px > BXs + 0.6) S.vel *= exp(-dt * 2.2 * sm(BXs + 0.6, BXs + 5, S.px));   // the keel bites into the sand and the canoe slows to a stop on it
    if (S.ending) { S.auto = 0; if (!S.landed && S.px > BXs + 3.6) { S.landed = true; S.dogBark = true; bio.add(S.px - 1.5, 0.3, { ring: true, speed: 0.6, width: 0.16, r0: 0.3, life: 3, k: 0.8 }); } }
  });
}
