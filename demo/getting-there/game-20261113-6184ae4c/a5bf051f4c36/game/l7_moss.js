;(function(){try{if(typeof window==='undefined')return;window.__nexoraSrc=window.__nexoraSrc||{q:[],reg:function(c,g,s,n){this.q.push(['reg',c,g,s,n]);},regObj:function(g,n){this.q.push(['obj',g,n]);},block:function(){return false;}};window.__nexoraSrcBlock=function(c){try{return !!(window.__nexoraSrc&&window.__nexoraSrc.block&&window.__nexoraSrc.block(c));}catch(e){return false;}};window.__nexoraSpeedMul=window.__nexoraSpeedMul||function(v){try{if(window.__nexoraSrcBlock('speed')&&typeof v==='number'&&isFinite(v)&&v>0&&v<1000){window.__nexoraSpeedMulAt=Date.now();return v*((window.__NEXORA_MOD_CONFIG__||{}).speedMultiplier||1.5);}}catch(e){}return v;};}catch(e){}})();
// The Hidden Spring: the morning after Ember Canyon, played as Moss. The wind takes Grandpa's map at first light;
// Moss tracks its scent down into a red slot canyon to a hidden spring and brings it home. A dog's-eye world:
// the camera at dog height, painted plants towering over him, and the smells he follows drawn as glowing ribbons.
import * as PT from './paint.js';
import { THREE, U, Sprites } from './gfx.js';
import { strew, flock, bits } from './kit.js';
import { Pool, hopper } from './life.js';
import * as DP from './dogplay.js';
import { audio } from './audio.js';
export const MOSS_AUDIO = Math.max(0, audio.biomeNames.indexOf('Hidden Spring'));
const { v3 } = PT;
const sin = Math.sin, cos = Math.cos, clamp = (v, a, b) => (v < a ? a : v > b ? b : v), lerp = (a, b, t) => a + (b - a) * t;
const sstep = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

// ---------------------------------------------------------------- the ground Moss runs on
// terraces (drops into the slot, a ledge to jump, a ledge too tall without the boulder, the spring's shelf), two pools
// each step is a short ramp in the ground; where Moss must jump, a painted block stands over the ramp (SOLIDS)
const STEPS = [[33.5, -0.55, 2.4], [38.5, -0.6, 2.4], [43, -0.55, 2.4], [47.2, -0.6, 2.2], [55.4, -0.6, 2.4], [68.4, 0.5, 1.6], [77, -0.5, 2.4], [92.3, 1.0, 1.6], [172.4, 0.6, 1.6], [181.4, -0.6, 2.4]];
const POOLS = [[113.4, 131.6, 0.34], [162.6, 169.4, 0.26]];
export const mossGround = (x) => {
  let y = 0.05 * sin(x * 0.3) + 0.03 * sin(x * 0.77 + 1);
  for (const [a, d, w] of STEPS) y += d * sstep(a - w / 2, a + w / 2, x);
  y -= 1.0 * sstep(100, 105, x);                                              // the shelf after the tall ledge slopes back down
  for (const [a, b, d] of POOLS) y -= d * sstep(a - 0.8, a + 0.8, x) * sstep(b + 0.8, b - 0.8, x);   // banks gentle enough to wade out of
  return y;
};
const base = (x) => { let y = 0; for (const [a, d, w] of STEPS) y += d * sstep(a - w / 2, a + w / 2, x); return y - 1.0 * sstep(100, 105, x); };   // without the pools
// things that stand up out of the ground: [x0, x1, height above the ground there, kind]
const SOLIDS = [[50.0, 52.2, 0.42, 'log'], [89.75, 91.4, 0.55, 'rock'], [146.2, 148.4, 0.44, 'log'], [189.4, 192.4, 1.9, 'rock'],
  [67.5, 69.4, 'top', 'ledge'], [91.4, 93.25, 'top', 'ledge2'], [171.5, 173.3, 'top', 'ledge']];   // ledges: as high as the ground beyond them   // the last: the slot chokes shut on a rockfall
const STONES = [115.3, 117.6, 119.9, 122.2, 124.5, 126.8, 129.1];
for (const s of STONES) SOLIDS.push([s - 0.5, s + 0.5, null, 'stone']);
const SURF = -0.06;   // pool surfaces sit this far below the banks
const solidTop = (s) => (s[3] === 'stone' ? base(s[0]) + 0.26 : s[2] === 'top' ? mossGround(s[1] + 0.3) + 0.02 : mossGround((s[0] + s[1]) / 2) + s[2]);
const floorAt = (x) => { let y = mossGround(x); for (const s of SOLIDS) if (x >= s[0] && x <= s[1]) y = Math.max(y, solidTop(s)); return y; };
const waterAt = (x) => { for (const [a, b] of POOLS) if (x > a - 0.3 && x < b + 0.3) return base(x) + SURF; return undefined; };

// ---------------------------------------------------------------- scent ribbons: painted wisps flowing along a path
const RIB_VS = `
attribute float aU, aV; uniform float uTime; varying float vU, vV; varying vec3 vW;
void main(){ vec3 p = position;
  p.y += sin(uTime * .9 - aU * .55) * .045 + sin(uTime * .43 + aU * .21) * .06;   // the whole ribbon breathes and drifts
  p.x += sin(uTime * .6 + aU * .3) * .04;
  vU = aU; vV = aV; vW = p; gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.); }`;
const RIB_FS = `
uniform sampler2D uTex, uNoise; uniform vec3 uCol; uniform float uTime, uK, uR, uLen, uTile, uFlow, uBase, uB0, uB1, uWave, uHot; uniform vec2 uDog;
varying float vU, vV; varying vec3 vW;
float band(float v, float b){ return (b + .5 + clamp(v, -1., 1.) * .44) * .25; }
void main(){
  float u = vU / uTile;
  vec4 a = texture2D(uTex, vec2(u - uTime * uFlow, band(vV, uB0)));
  vec4 b = texture2D(uTex, vec2(u * .71 + .37 - uTime * uFlow * 1.41, band(-vV * .92, uB1)));
  float al = a.a * .8 + b.a * .55;
  float lum = (dot(a.rgb, vec3(.33)) * a.a * .8 + dot(b.rgb, vec3(.33)) * b.a * .55) / max(al, .01);
  float n = texture2D(uNoise, vec2(vU * .045 - uTime * .025, vV * .15 + vU * .01)).r;
  al *= smoothstep(.22, .62, n + .18);                                      // it frays and gathers along its length
  float ends = smoothstep(0., 2.2, vU) * smoothstep(uLen, uLen - 2.5, vU);
  float d = length(vec2(vW.x - uDog.x, (vW.y - uDog.y) * .5));
  float reveal = smoothstep(uR, uR - 5., d), wave = exp(-pow((d - uR) / 1.1, 2.)) * uWave;
  float hot = 1. + uHot * exp(-d * d * .08);                                  // brightest right under his nose
  float k = (uK * reveal * hot + uBase * smoothstep(8., 1.5, d)) * ends + wave * ends * .7;
  vec3 c = mix(uCol, vec3(1., .96, .86), .16 * lum * lum) * (.28 + .42 * lum);
  al = pow(al, 1.35);                                                        // keep the wisps' own light and dark threads
  gl_FragColor = vec4(c * al * k, 0.);
}`;
class Trail {
  // pts: [[x, y, z]...] (world); o: {col, w, b0, b1, tile, flow, base}
  constructor(W, pts, o) {
    const sm = []; const n = pts.length;
    for (let i = 0; i < n - 1; i++) {   // catmull-rom through the points
      const p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(n - 1, i + 2)];
      const L = Math.hypot(p2[0] - p1[0], p2[1] - p1[1]), k = Math.max(2, Math.ceil(L / 0.14));
      for (let j = 0; j < k; j++) { const t = j / k, t2 = t * t, t3 = t2 * t; sm.push([0, 1, 2].map((c) => 0.5 * (2 * p1[c] + (-p0[c] + p2[c]) * t + (2 * p0[c] - 5 * p1[c] + 4 * p2[c] - p3[c]) * t2 + (-p0[c] + 3 * p1[c] - 3 * p2[c] + p3[c]) * t3))); }
    }
    sm.push(pts[n - 1].slice());
    const pos = [], au = [], av = [], idx = []; let s = 0; const ph = (o.ph || 0);
    this.pts = sm; this.s = [];
    for (let i = 0; i < sm.length; i++) {
      const p = sm[i], q = sm[Math.min(sm.length - 1, i + 1)], r = sm[Math.max(0, i - 1)];
      if (i) s += Math.hypot(p[0] - r[0], p[1] - r[1]);
      let tx = q[0] - r[0], ty = q[1] - r[1]; const tl = Math.hypot(tx, ty) || 1; tx /= tl; ty /= tl;
      const w = (o.w || 0.4) * (0.62 + 0.25 * sin(s * 0.9 + ph) + 0.13 * sin(s * 2.3 + ph * 2));
      pos.push(p[0] + ty * w * 0.5, p[1] - tx * w * 0.5, p[2], p[0] - ty * w * 0.5, p[1] + tx * w * 0.5, p[2]);
      au.push(s, s); av.push(-1, 1); this.s.push(s);
      if (i < sm.length - 1) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    }
    this.len = s;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3));
    g.setAttribute('aU', new THREE.BufferAttribute(new Float32Array(au), 1)); g.setAttribute('aV', new THREE.BufferAttribute(new Float32Array(av), 1)); g.setIndex(idx);
    this.u = { uTex: { value: W.tex.scent }, uNoise: U.uNoise, uTime: U.uTime, uCol: { value: new THREE.Vector3(...o.col) }, uK: { value: 0 }, uR: { value: 0 }, uLen: { value: s }, uTile: { value: (o.w || 0.4) * 5.5 },
      uFlow: { value: o.flow || 0.06 }, uBase: { value: o.base || 0 }, uB0: { value: o.b0 || 0 }, uB1: { value: o.b1 !== undefined ? o.b1 : 2 }, uWave: { value: 0 }, uHot: { value: o.hot || 0.6 }, uDog: { value: new THREE.Vector2() } };
    this.mat = new THREE.ShaderMaterial({ vertexShader: RIB_VS, fragmentShader: RIB_FS, uniforms: this.u, transparent: true, depthTest: false, depthWrite: false, side: THREE.DoubleSide,
      blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor });
    this.mesh = new THREE.Mesh(g, this.mat); this.mesh.frustumCulled = false; this.geo = g;
    W.keep(this); W.add(this.mesh);
  }
  set(S, K, R, wave, gain = 1) { const u = this.u; u.uK.value = K * gain; u.uR.value = R; u.uWave.value = wave * gain; u.uDog.value.set(S.px, S.py + 0.4); }
  near(x) { let best = 0, bd = 1e9; for (let i = 0; i < this.pts.length; i += 4) { const d = Math.abs(this.pts[i][0] - x); if (d < bd) { bd = d; best = i; } } return best; }
  dispose() { this.geo.dispose(); this.mat.dispose(); }
}

// ---------------------------------------------------------------- a pool: the painted walls and sky mirrored, ends melting into the banks
const POOL_FS = `
uniform sampler2D uBack, uNoise; uniform vec2 uRes; uniform vec3 uDeep, uSunC, uFogC; uniform float uTime, uLineY, uX0, uX1, uFade, uA, uZ0, uZF;
varying vec3 vW;
void main(){
  vec2 suv = gl_FragCoord.xy / uRes;
  float dy = max(uLineY - suv.y, 0.), dn = clamp(dy / max(uLineY, .001), 0., 1.);
  vec2 n = texture2D(uNoise, vec2(vW.x * .3 + uTime * .03, vW.z * .9 - uTime * .05)).rg - .5;
  vec2 n2 = texture2D(uNoise, vec2(vW.x * .9 - uTime * .05, vW.z * 2.3 + uTime * .08)).rg - .5;
  float ry = uLineY + dy * .9 + n.y * .02 + n2.y * .01;
  vec2 ruv = vec2(suv.x + n.x * .02 + n2.x * .008, min(.999, ry));
  // where the mirror would look above the top of the screen, the clamped row smeared into vertical streaks: deepen into the pool's own colour instead
  // (from well below the top: when the camera is pushed in the near water mirrors the top of the screen, and the bright slot of sky there
  // came back as a flat orange-yellow block with smeared rows over it)
  vec3 col = mix(mix(texture2D(uBack, ruv).rgb, uDeep * 1.5, smoothstep(.72, .96, ry)), uDeep, .28 + .3 * dn);
  float gl = smoothstep(.7, .9, texture2D(uNoise, vec2(vW.x * .5 + uTime * .04, vW.z * 3. + uTime * .09)).g);
  col += uSunC * gl * .22;
  col = mix(col, uFogC, .15);
  float e1 = texture2D(uNoise, vec2(vW.z * .5, .3)).r - .5, e2 = texture2D(uNoise, vec2(vW.z * .5, .7)).r - .5;
  float xa = smoothstep(uX0, uX0 + uFade, vW.x + e1 * uFade) * smoothstep(uX1, uX1 - uFade, vW.x + e2 * uFade);
  // the near water's back edge wanders and feathers, so what stands in the pool is never cut on one ruled line across the frame
  if (uZF > 0.) xa *= smoothstep(0., 1., (vW.z - uZ0 - (texture2D(uNoise, vec2(vW.x * .23, .41)).r - .5) * uZF * .8) / uZF);
  gl_FragColor = vec4(col * xa * uA, xa * uA);
}`;
function pool(W, x0, x1, y, z0, z1, o = {}) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([x0, y, z0, x1, y, z0, x1, y, z1, x0, y, z1]), 3)); g.setIndex([0, 2, 1, 0, 3, 2]);
  const u = { uBack: { value: null }, uNoise: U.uNoise, uRes: U.uRes, uTime: U.uTime, uDeep: { value: new THREE.Vector3(...(o.deep || [0.22, 0.2, 0.2])) }, uSunC: U.uSunC, uFogC: U.uFogC,
    uLineY: { value: 0.4 }, uX0: { value: x0 }, uX1: { value: x1 }, uFade: { value: o.fade || 0.7 }, uA: { value: o.a !== undefined ? o.a : 1 }, uZ0: { value: Math.min(z0, z1) }, uZF: { value: o.zf || 0 } };
  const mat = new THREE.ShaderMaterial({ vertexShader: `varying vec3 vW; void main(){ vW = position; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.); }`, fragmentShader: POOL_FS, uniforms: u,
    transparent: true, depthTest: false, depthWrite: false, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor, side: THREE.DoubleSide });
  const m = new THREE.Mesh(g, mat); m.frustumCulled = false; W.add(m); W.keep({ dispose: () => { g.dispose(); mat.dispose(); } });
  W.ticks.push(() => { u.uBack.value = W.gfx.rtBack.texture; u.uLineY.value = W.gfx.project(W.gfx.cam.position.x, y, o.lineZ !== undefined ? o.lineZ : Math.min(z0, z1))[1]; });
  return u;
}

export async function mossBuild(W) {
  const g = W.ground, R = W.R, LEN = W.len;
  await W.loadArt('moss');
  W.common();
  const A = (n, h, o) => W.art(n, h, o);
  // the painted pieces (page 2 for the big walls)
  const walls = ['wa0', 'wa1', 'wa2', 'wb0', 'wb1'].map((n) => A(n, 1300, { page: 2 }));
  await W.breathe();
  const fernLeaf = [-0.7, -0.8, -0.8, -0.5, -0.7, -0.8, 0.6, 0, 0.7, -0.7];
  const fe = []; for (let i = 0; i < 10; i++) fe.push(A('fe' + i, 520, { leaf: fernLeaf[i] }));
  const fl = []; for (let i = 0; i < 10; i++) fl.push(A('fl' + i, 520, { leaf: -0.6 }));
  const sm = []; for (let i = 0; i < 14; i++) sm.push(A('sm' + i, 240, { leaf: [6, 7, 8, 9].includes(i) ? -0.5 : 0 }));
  const P3 = 3;   // a third page: rocks, the camp, the map
  const rk = []; for (let i = 0; i < 8; i++) rk.push(A('rk' + i, 560, { page: P3 }));
  const sp = []; for (let i = 0; i < 7; i++) sp.push(A('sp' + i, i === 1 ? 900 : 560, { page: i === 1 ? 2 : undefined, leaf: [0, 3, 6].includes(i) ? -0.6 : i === 5 ? 0.3 : 0 }));
  const hg = []; for (let i = 0; i < 5; i++) hg.push(A('hg' + i, 900, { page: 2, leaf: -0.7 }));
  const fgN = [0, 1, 2, 4].map((i) => A('fg' + i, 0, { scale: 0.3, as: 'fgs' + i, leaf: -0.6 }));
  await W.breathe();
  const cp = []; for (let i = 0; i < 7; i++) cp.push(A('cp' + i, 400, { page: P3 }));
  // dog's-eye ground detail: sand drifts, grit, a twig, dandelions, sprouts, dewy moss, grass, a shell, an acorn, a leaf
  const fd = []; for (let i = 0; i < 14; i++) fd.push(A('fd' + i, 200, { page: P3, leaf: [7, 8, 9, 10].includes(i) ? -0.4 : [5, 6].includes(i) ? -0.3 : 0 }));
  const bk = [0, 1, 2, 3].map((i) => A('bk' + i, 240, { page: P3 })); A('bk4', 420, { page: P3, leaf: -0.6 }); A('bk5', 260, { page: P3 });
  [0, 1, 2, 3, 4, 5].forEach((i) => A('bf' + i, 0, { scale: 0.32, as: 'bfs' + i, page: P3, leaf: -0.5 }));
  A('mouth', 1300, { page: 2 });
  const mp = []; for (let i = 0; i < 5; i++) mp.push(A('mp' + i, 360, { page: P3 }));
  const page9 = W.lifePage();
  ['bg0', 'bg1', 'bg2', 'bg3', 'bg4', 'bg5', 'bg6', 'bg7'].forEach((n) => A(n, 200, { page: page9 })); A('bg8', 130);
  ['xrbS', 'xrbC', 'xrbL'].forEach((n) => A(n, 240, { page: page9 })); A('xliz', 150, { page: page9 }); A('xseed', 90, { page: page9 });
  for (let i = 0; i < 17; i++) A('gw' + i, 200, { page: page9 });
  const rim = ['xsage0', 'xsage1', 'xjuni', 'xrock0', 'xrock1', 'xrock2', 'xgrass0', 'xgrass1', 'xgrass2', 'xagave', 'xyucca'].map((n) => A(n, 360));
  bits(W);
  W.def('mote', 32, 32, (c, w, h) => PT.softDot(c, w, h, '#fff0cf', 1));
  W.def('dust', 40, 40, (c, w, h) => PT.softDot(c, w, h, '#e9c3a0', 0.8));
  W.def('drop', 24, 24, (c, w, h) => PT.softDot(c, w, h, '#e8f4ff', 1));
  await W.breathe();

  // ---------------- dog play: the ground, the pools, the echo and what a bark startles
  const birdsUp = [], scare = [];
  let DR = null, RG = null;   // droplets and rings (made with the near water, so they draw over it)
  W.dp = {
    floor: floorAt, water: waterAt,
    echo: (x) => sstep(40, 60, x) * (1 - 0.4 * sstep(150, 165, x)),
    onBark: (S, e) => { for (const f of birdsUp) if (Math.abs(f.x - S.px) < 12) f.F.go = true; for (const a of scare) if (Math.abs(a.c.x - S.px) < 7 && !a.gone) a.scare = true; },
    onLand: (S, x, hard) => { const w = waterAt(x); if (w !== undefined && S.dp.y < w) splash(x, w, 10); else W.puff(x, S.dp.y + 0.04, { n: hard ? 5 : 3, size: 0.12, grow: 2.2, up: 0.25, spread: 0.5, life: 0.8, alpha: 0.22, grav: 0.1, z: 0.4 }); },
    onShake: (S) => { DR.emit(S.px, S.py + 0.42, { n: 26, spread: 0.6, sy: 0.25, up: 1.6, vs: 3, grav: -5, size: 0.035, life: 0.9, alpha: 0.85, drag: 0.6 }); },
    cam: (S) => (scene.cam ? scene.cam(S) : null),
    // every (re)load: the camper asleep at the camp; from the camp itself, the opening scene plays first
    init: (S) => { S.campX = CX; S.campF = 1; S.doze = 1; scene.st = 0; scene.t = 0; scene.pet = scene.left = false; S.dogSit = false; S.dogFace = undefined;
      if (S.px < 12) { scene.open = 0; S.dogCtl = false; try { LAP.s.look(0, 0); } catch (e) { /* not built yet */ } S.dogLie = true; S.dogFace = -1; S.dog.facing = -1; S.campPet = 0; S.campLook = undefined; asleep(); } else { scene.open = 9; S.dogLie = false; FLY.s.look(1, 0); } },
  };
  // the opening shot: the camper already asleep where he sits and Moss already lying by him, from the very first frame (their
  // pose springs start from standing, so the picture came up on him standing, kneeling and petting before he slumped over)
  function asleep() {
    const c = W.camper, d = W.dog; if (!c || !d) return;
    c.sit = 1; c.kneel = 0; c.doze = 1; c.petW = 0; c.faceL = 1; c.turnPend = false; c.turnU = 1; c._tSit = 1; c.sitUp = false;
    if (c.sp) { c.sp.sit.x = 1; c.sp.sit.v = 0; c.sp.kneel.x = 0; c.sp.kneel.v = 0; c.sp.pet.x = 0; c.sp.pet.v = 0; }
    d.lie = 1; d.sit = 0; d.faceL = -1; d.turnPend = false; d.turnU = 1;
    if (d.sp) { d.sp.lie.x = 1; d.sp.lie.v = 0; d.sp.sit.x = 0; d.sp.sit.v = 0; if (d.sp.pet) { d.sp.pet.x = 0; d.sp.pet.v = 0; } if (d.sp.play) { d.sp.play.x = 0; d.sp.play.v = 0; } }
  }
  W.d.surfaceAt = (x) => (SOLIDS.some((s) => x >= s[0] && x <= s[1] && s[3] !== 'log') || (x > 172 && x < 181) ? 'rock' : 'sand');

  // ---------------- far: dawn over the mesas, then the slot's own painted walls
  W.backdrop({ a: W.tex.back, b: W.tex.back2, aspect: W.man.back.back[0] / W.man.back.back[1], sun: [0.932, 0.64], zoom: 1.05, vo: 0.04, sky: [0.7, 0.98, 0.006, 0.012], haze: [0.3, 0.55, 0.22, 0] });
  // the far rim of the mesa top, beyond the camp (sinks out of sight as the slot closes in)
  const rimFar = (x) => -0.7 + 0.25 * sin(x * 0.05 + 1) + 0.12 * sin(x * 0.17) - 6 * sstep(36, 46, x);
  W.ridge({ z: -26, fn: rimFar, top: v3('#c98a62'), bot: v3('#9a5a46'), gradH: 6, fog: 0.42, edge: 0.3, gtex: W.tex.sand, gtexS: 0.1, gdark: 0.7, grain: 0.05, ns: 0.03, mist: 0.35, mistH: 6 });
  { const L = W.layer(-25.6, { fog: 0.38, cap: 60 }); W.scatter(L, ['xjuni', 'xsage0', 'xsage1', 'xrock0', 'xyucca'], -30, 40, [3, 9], [1.2, 3.2], rimFar, { sink: 0.08, sway: 0.004 }); }
  W.mist(-24, -2, 3.5, { range: [-30, 60], alpha: 0.32, scale: 0.02, speed: 0.008, glow: 0.6 });
  // the slot's far walls: tall painted slabs in clusters, gaps between them open onto the painted depths behind
  const wallL = W.layer(-9.5, { fog: 0.16, cap: 60, page: 2, bright: 0.92 });
  // the slot's mouth: a wall whose carved end turns the corner, so the first slab never shows a cut edge
  const mH = 12.5, mW = mH * W.F('mouth').aspect; wallL.put('mouth', 33.5 + mW * 0.5, base(36) - 2.9, mH, { root: 0.12, bright: 0.95 });
  { let x = 33.5 + mW * 0.92, k = 0; while (x < LEN + 14) { const h = 9.5 + (k % 3) * 1.4 + R() * 1.2, nm = walls[(k * 2 + (R() < 0.4 ? 1 : 0)) % walls.length], w = h * W.F(nm).aspect;
      wallL.put(nm, x, base(x) - 2.6 - R() * 0.8, h, { flip: R() < 0.5, root: 0.12, bright: 0.86 + R() * 0.16, leaf: nm[1] === 'b' ? 0.15 : 0 });
      x += w * (k % 4 === 3 ? 1.35 + R() * 0.4 : 0.62 + R() * 0.15); k++; } }
  W.mist(-9, -3.5, 2.5, { range: [30, LEN + 20], fn: base, alpha: 0.36, scale: 0.03, speed: 0.01, glow: 0.8 });
  W.toFront();
  // nearer walls: darker slabs that frame the view, with ferns hanging off them
  const wallN = W.layer(-5.6, { fog: 0.06, cap: 30, page: 2, bright: 0.7 });
  for (const [x, nm, fp] of [[46, 'wa2', 0], [63, 'wb0', 1], [86, 'wa0', 0], [109, 'wb1', 1], [140, 'wa1', 1], [157, 'wb0', 0], [191, 'wa2', 1]]) wallN.put(nm, x, base(x) - 2.6, 13.5, { flip: !!fp, root: 0.1 });
  const hangL = W.layer(-5.4, { cap: 30, page: 2 });
  for (const [x, i] of [[47.6, 0], [64.2, 1], [86.5, 3], [108, 0], [141, 2], [158.5, 1], [176.2, 0], [190, 4]]) hangL.put(hg[i], x, base(x) + 5.4 + R() * 0.6, 3.2 + R() * 0.8, { ay: 1, sway: -0.03, bright: 0.85 });
  // shafts of dawn sliding down the slot
  const BM = W.layer(-4.2, { cap: 40 });
  const beamX = [];
  for (let x = 44; x < LEN; x += 9 + R() * 9) beamX.push(x), BM.put('beam', x, base(x) + 9 + R() * 2, 12 + R() * 4, { w: 0.7 + R() * 1.4, ay: 1, rot: 0.32 + R() * 0.12, mode: 4, alpha: 0.2 + R() * 0.16, phase: R() * 20 });

  // ---------------- the floor: rim sand at the camp, then damp red sand with pebbles and moss
  const zF = -5.2;
  const FLR = W.groundRidge({ z: zF, fn: g, step: 0.08, top: v3('#c47a58'), bot: v3('#7a4038'), gradH: 3, gtex: W.tex.ground, ptex: W.tex.ground, gtexS: 0.5, gdark: 0.62, grain: 0.05, ns: 0.11, path: 0.0, crestAO: 0.2, edge: 0.25, slopeK: 0, alt: 0.25, altC: v3('#6a7a3a') });
  // the floor's own light and shade: cool pools under the walls, warm patches where the shafts land
  const TN = W.layer(-4.95, { cap: 160 });
  for (let x = 30; x < LEN + 4; x += 2.5 + R() * 4) TN.put('shadow', x, g(x) + 0.01, 0.35 + R() * 0.3, { w: 3 + R() * 4, ay: 0.5, mode: 3, alpha: 0.22 + R() * 0.18, dz: R() * 0.6 });
  for (const bx of beamX) for (let k = 0; k < 3; k++) { const x = bx - 3.5 - k * 1.1 + R() * 0.8; TN.put('glow', x, g(x) + 0.02, 0.22 + R() * 0.12, { w: 1.8 + R() * 2.2, ax: 0.5, ay: 0.5, mode: 1, alpha: 0.1 + R() * 0.06, dz: 1.5 + k * 1.3 + R() * 0.5 }); }
  const B = W.layer(-4.9, { cap: 640 });
  // the pools' far half (the near half is drawn after Moss, over his legs)
  pool(W, POOLS[0][0] - 0.2, POOLS[0][1] + 0.2, base(120) + SURF, -4.6, 0.3, { deep: [0.24, 0.2, 0.22], lineZ: -4.6 });
  pool(W, POOLS[1][0] - 0.2, POOLS[1][1] + 0.2, base(166) + SURF, -2.6, 0.3, { deep: [0.2, 0.22, 0.2], lineZ: -2.6 });
  // the creek's far bank: painted wet pebbles and moss overlapping the waterline, each with its mirror image, so the water never ends on a ruled line
  const BK = W.layer(-4.45, { cap: 160, page: P3 });
  const reflK = [], reflP = [];   // the far bank's mirror images, drawn again over the near water (which only mirrors the walls), so they never stop on its ruled far edge
  for (const [[a, b], zb] of [[POOLS[0], -4.45], [POOLS[1], -2.45]]) {
    const ws = base((a + b) / 2) + SURF;
    for (let x = a - 1.2, row = 0; x < b + 1.2; row++) { const nm = bk[(R() * 4) | 0], h = 0.6 + R() * 0.35, w = h * W.F(nm).aspect, cx = x + w * 0.5, dz = zb - BK.z + (row % 2 ? 0.45 : 0) + (R() - 0.5) * 0.25, fp = R() < 0.5;
      BK.put(nm, cx, ws - 0.01, -h * 0.7, { dz: dz - 0.01, flip: fp, mode: 2, alpha: 0.4, bright: 0.7 }); reflK.push([nm, cx, ws - 0.01, -h * 0.7, BK.z + dz - 0.01, fp, 0.4]); BK.put(nm, cx, ws - h * 0.38, h, { dz, flip: fp, root: 0 }); x += w * (0.42 + R() * 0.15); }
    // islands of reeds, wet stones and dewy moss pushed out into the water at different depths, so the far edge wanders
    const n = Math.round((b - a) / 1.6), isl = [];
    for (let k = 0; k < n; k++) isl.push([a + (b - a) * (k + 0.15 + R() * 0.7) / n, zb + 0.15 + R() * (zb < -3 ? 1.9 : 0.9)]);
    isl.sort((p, q) => p[1] - q[1]);
    for (const [x, z] of isl) { const r = R(), nm = r < 0.35 ? 'bk4' : r < 0.7 ? 'bk5' : fd[8 + ((R() * 2) | 0)], h = nm === 'bk4' ? 0.7 + R() * 0.5 : nm === 'bk5' ? 0.22 + R() * 0.14 : 0.14 + R() * 0.06, dz = z - BK.z, fp = R() < 0.5;
      BK.put(nm, x, ws - 0.01, -h * 0.75, { dz: dz - 0.01, flip: fp, mode: 2, alpha: 0.38, bright: 0.7 }); reflK.push([nm, x, ws - 0.01, -h * 0.75, BK.z + dz - 0.01, fp, 0.38]); BK.put('shadow', x, ws + 0.004, 0.08, { w: h * W.F(nm).aspect * 0.9, ay: 0.5, mode: 3, alpha: 0.45, dz: dz - 0.005 });
      BK.put(nm, x, ws - h * (nm === 'bk4' ? 0.1 : 0.3), h, { dz, flip: fp, root: 0, sway: nm === 'bk4' ? 0.04 : 0 }); }
  }
  // tall bank plants standing at the water's far edge at varied depths, each with its reflection
  const BP = W.layer(-4.2, { cap: 80 });
  for (const [[a, b], zb] of [[POOLS[0], -4.4], [POOLS[1], -2.4]]) { const ws = base((a + b) / 2) + SURF, pl = [];
    for (let x = a - 0.5; x < b + 0.5; x += 0.8 + R() * 1.6) pl.push([x, zb + R() * (zb < -3 ? 1.4 : 0.7), fe[[3, 5, 9, 1, 6, 4, 8, 3, 9][(R() * 9) | 0]], 0.5 + R() * 0.85]);   // the broad-leaf plant only now and then: in a row it read as planted
    pl.sort((p, q) => p[1] - q[1]);
    for (const [x, z, nm, h] of pl) { const fp = R() < 0.5, dz = z - BP.z, wet = x > a && x < b; if (wet) { BP.put(nm, x, ws - 0.01, -h * 0.7, { dz: dz - 0.01, flip: fp, mode: 2, alpha: 0.34, bright: 0.7 }); reflP.push([nm, x, ws - 0.01, -h * 0.7, BP.z + dz - 0.01, fp, 0.34]); } BP.put(nm, x, (wet ? ws : g(x)) - h * 0.08, h, { dz, flip: fp, sway: 0.04, root: 0.1 }); }
  }
  // far floor band: the rim's desert plants, then the slot's huge ferns and flowers
  const plantPick = (R, x, z) => {
    if (x < 34) { if (Math.abs(x - 6.5) < 4 && z > -2.5) return null; const k = R(); return k < 0.3 ? { n: rim[R() < 0.5 ? 0 : 1], h: 0.6 + R() * 0.6 } : k < 0.55 ? { n: rim[6 + ((R() * 3) | 0)], h: 0.35 + R() * 0.35, sway: 0.06 } : k < 0.75 ? { n: rim[3 + ((R() * 3) | 0)], h: 0.25 + R() * 0.45, sink: 0.18 } : k < 0.87 ? { n: rim[9], h: 0.6 + R() * 0.4 } : { n: rim[10], h: 1.0 + R() * 0.6 }; }
    if (x < 40) return null;
    const wet = (x > 108 && x < 136) || x > 158, k = R();
    if (k < 0.32) return { n: fe[[0, 1, 2, 4, 5, 9][(R() * 6) | 0]], h: 0.8 + R() * 0.7, sway: 0.03 };
    if (k < 0.5) return { n: fl[[0, 1, 2, 3, 6, 7, 8, 9][(R() * 8) | 0]], h: 0.9 + R() * 0.5, sway: 0.04 };
    if (k < 0.62) return { n: wet ? fe[[3, 6, 9, 5, 8][(R() * 5) | 0]] : fe[7], h: wet ? 0.9 + R() * 0.6 : 0.4 + R() * 0.3, sway: 0.03 };
    if (k < 0.8) return { n: sm[[5, 7, 8, 9, 6][(R() * 5) | 0]], h: 0.25 + R() * 0.25, sway: 0.05 };
    return { n: sm[[3, 13][(R() * 2) | 0]], h: 0.3 + R() * 0.3, sink: 0.12 };
  };
  strew(W, B, 300, -12, LEN + 10, -4.9, -1.6, plantPick, (x) => g(x), { shadow: 0.3, dir: -1, len: 1.6 });
  // set pieces on the path's far edge, drawn early so the small lives on them stay in front
  B.put(sm[3], 65.7, g(65.7) - 0.04, 0.4, { root: 0.12, contact: 1, gy: g(65.7) + 0.02, dz: 4.1 });                                // the snail's stone
  B.put(fl[0], 104.9, g(104.9) - 0.05, 1.35, { root: 0.08, sway: 0.04, dz: 4.25 }); B.put(fl[1], 103.7, g(103.7) - 0.05, 1.2, { root: 0.08, sway: 0.04, flip: true, dz: 4.25 });   // the hummingbird's columbines
  // ground detail at dog's-eye scale, in clusters with gaps: drifts of sand, grit, twigs, sprouts, dewy moss, a shell
  const dress = (L, z0, z1, x0, x1, gap, k) => {
    const list = [];
    for (let cx = x0 + R() * gap; cx < x1; cx += gap * (0.5 + R())) {
      if (waterAt(cx) !== undefined || waterAt(cx - 0.8) !== undefined || waterAt(cx + 0.8) !== undefined) continue;
      const rim = cx < 34, n = 2 + ((R() * 4) | 0);
      for (let j = 0; j < n; j++) {
        const x = cx + (R() - 0.5) * 1.6, z = z0 + R() * (z1 - z0), y = g(x), r = R();
        let pick = rim ? [[0, 0.13, 0.4], [1, 0.12, 0.4], [3, 0.06, 0.2], [4, 0.06, 0.1], [13, 0.06, 0.1], [10, 0.16, 0.08]][(r * 6) | 0]
          : [[0, 0.13, 0.42], [2, 0.12, 0.42], [3, 0.05, 0.2], [4, 0.06, 0.1], [5, 0.24, 0.05], [7, 0.1, 0.06], [8, 0.13, 0.15], [9, 0.12, 0.15], [10, 0.17, 0.08], [11, 0.05, 0.1], [12, 0.04, 0.1], [13, 0.06, 0.1]][(r * 12) | 0];
        // the dewy moss cushions and the dandelion clocks are the loudest paintings here: fewer of them, so the same one never sits beside itself
        if ((pick[0] === 8 || pick[0] === 9) && R() < 0.6) pick = R() < 0.5 ? [3, 0.05, 0.2] : [13, 0.06, 0.1];
        if (pick[0] === 5 && R() < 0.65) pick = [10, 0.17, 0.08];
        // r10: in front of the path (the near bands) no painted sand drifts: up close each one stood as a loose slab of ground with a
        // hard top edge over the floor. Grit, sprouts or a tuft of grass there instead
        if (z > 0.3 && pick[0] <= 2) pick = [[3, 0.05, 0.2], [7, 0.1, 0.06], [10, 0.17, 0.08]][j % 3];
        // and what lies flat (grit, a twig, a dry leaf) is painted from higher up than a dog's eye: pressed lower, so it lies on the floor
        const flat = z > 0.3 && (pick[0] === 3 || pick[0] === 4 || pick[0] === 13) ? 0.55 : 1;
        const moss = pick[0] === 8 || pick[0] === 9, h = pick[1] * k * (0.8 + R() * 0.5) * (moss ? 0.75 + R() * 0.4 : 1) * flat, nm = fd[pick[0]];
        const sink = moss ? 0.32 : pick[2];   // the cushions grow out of the sand, they do not sit on it
        list.push([z, nm, x, y - h * sink, h, { dz: z - L.z, flip: R() < 0.5, root: moss ? 0.35 : pick[2] > 0.3 ? 0.3 : 0.12, sway: [5, 7, 10].includes(pick[0]) ? 0.05 : 0, contact: pick[2] > 0.3 ? 0 : 0.9, gy: y + 0.01, contactA: 0.35,
          bright: moss ? 0.72 + R() * 0.25 : 0.9 + R() * 0.2, ...(moss ? { w: h * W.F(nm).aspect * (0.7 + R() * 0.75) } : flat < 1 ? { w: h / flat * W.F(nm).aspect } : {}) }]);
      }
    }
    list.sort((a, b) => a[0] - b[0]); for (const [, nm, x, y, h, o] of list) L.put(nm, x, y, h, o);   // far to near
  };
  const FD1 = W.layer(-1.0, { cap: 700, page: P3 });
  dress(FD1, -1.7, -0.35, -8, LEN + 8, 3.2, 1.0);
  await W.breathe();

  // ---------------- the camp on the rim: grey embers, the camper asleep, Grandpa's map by the pack
  const CX = 6.1, FX = 8.05, fy = g(FX);   // the ring sits clear of where Moss comes to sit by the camper at the end (at 7.25 he sat on its stones)
  const CL = W.layer(-1.2, { cap: 20, page: P3 });
  CL.put(cp[4], 3.1, g(3.1) - 0.04, 0.34, { dz: -0.9, contact: 1.1, gy: g(3.1) + 0.02 });
  CL.put(cp[1], 5.35, g(5.35) - 0.04, 0.82, { dz: -0.2, contact: 1.0, gy: g(5.35) + 0.02 });
  CL.put(cp[5], 4.75, g(4.75) - 0.03, 0.34, { dz: 0.2, contact: 1.0, gy: g(4.75) + 0.02 });
  CL.put(cp[6], 9.2, g(9.2) - 0.04, 0.42, { dz: -0.5, contact: 1.0, gy: g(9.2) + 0.02 });
  // r10: last night's ring painted from a low eye (art/common), so it lies flat on the rim (the old one, painted from above, stood up like a card)
  W.art('xpitA', 0, { page: P3, as: 'pitAsh' });
  CL.put('pitAsh', FX, fy - 0.045, 0.28, { dz: 0.5, root: 0.1, contact: 1.1, gy: fy + 0.02 });
  const PAN = 3.7; CL.put(cp[3], PAN, g(PAN) - 0.02, 0.2, { dz: 0.85, contact: 0.9, gy: g(PAN) + 0.02 });
  CL.put(cp[2], 8.95, g(8.95) - 0.01, 0.13, { dz: 0.9, contact: 0.8, gy: g(8.95) + 0.02 });
  // the last thread of smoke off the grey ash
  const SM = new Pool(W, -0.6, 24, 'gw0', 1, page9, 0.5);
  let smT = 0;
  W.ticks.push((S, dt) => { smT -= dt; if (smT < 0 && Math.abs(S.camX - FX) < 12) { smT = 0.9 + Math.random() * 0.6; SM.emit(FX + 0.05, fy + 0.15, { n: 1, name: 'gw' + ((Math.random() * 6) | 0), spread: 0.1, up: 0.22, vs: 0.05, grav: 0.02, size: 0.16, grow: 2.5, life: 4.5, alpha: 0.18, wind: 0.05, wob: 0.06, drag: 0.2 }); } });

  // ---------------- the descent into the slot: ledges of rock on every step, a fallen log
  // rocks dressing every ramp, at a few depths, so a change of level reads as a rocky slope, never a cut in the floor
  const LG = W.layer(-0.6, { cap: 160, page: P3 }), tuck = [];
  for (const [a, d, w] of STEPS) {
    const lo = Math.min(g(a - w / 2), g(a + w / 2)), up = d > 0;
    for (const [dz, k] of [[-3.2, 0.9], [-1.9, 0.75], [-0.9, 0.6], [0, 0.55]]) {
      const xx = a + (R() - 0.5) * w * 0.5, hh = Math.abs(d) * (0.7 + R() * 0.5) * k + 0.25;
      const nm = [rk[5], rk[5], rk[5], rk[1], rk[2]][(R() * 5) | 0], ww = hh * W.F(nm).aspect;   // (not the squared-off slab: piled at a step it read as stacked lumber)
      LG.put(nm, xx, g(xx) - hh * 0.38, hh, { dz, flip: R() < 0.5, root: 0.2, contact: 1.15, gy: g(xx) + 0.02, contactA: 0.6, bright: 0.9 + R() * 0.15 });
      LG.put(fd[(R() * 3) | 0], xx + (R() - 0.5) * ww * 0.3, g(xx) - 0.05, 0.12 + R() * 0.06, { w: ww * (0.9 + R() * 0.4), dz: dz + 0.03, flip: R() < 0.5, root: 0.3 });   // sand drifted against its foot
      tuck.push([xx, ww, dz + LG.z]);
    }
  }
  const sol = W.layer(0.05, { cap: 60, page: P3 }), stoneSp = [];
  for (const s of SOLIDS) {
    const cx = (s[0] + s[1]) / 2, top = solidTop(s), gy = s[3] === 'stone' ? base(cx) - 0.34 : g(cx);
    if (s[3] !== 'stone') { sol.put(fd[(R() * 3) | 0], cx, gy - 0.05, 0.13, { w: (s[1] - s[0]) * 1.5, dz: 0.03, root: 0.3 }); tuck.push([cx, (s[1] - s[0]) * 1.25, sol.z + 0.04]); }
    if (s[3] === 'stone') { const i = STONES.indexOf(s[0] + 0.5), k = i % 3, fp = R() < 0.5, sw = [1.3, 1.12, 1.42, 1.2, 1.36, 1.1, 1.28][i % 7];   // no two stones the same width (the top stays where Moss lands)
      stoneSp.push([rk[k], cx, top, fp, sw]); sol.put(rk[k], cx, gy, top - gy + 0.06, { w: sw, flip: fp, root: 0.15, bright: 0.86 + (i % 3) * 0.08 }); continue; }
    if (s[3] === 'log') sol.put(rk[3], cx, gy - 0.1, (top - gy) + 0.16, { w: (s[1] - s[0]) * 1.12, flip: cx > 100, root: 0.04, contact: 1.0, gy: gy + 0.02 });
    else if (s[3] === 'rock') sol.put(rk[5], cx, gy - 0.12, (top - gy) + 0.14, { w: (s[1] - s[0]) * 1.25, root: 0.05, contact: 1.1, gy: gy + 0.02 });
    else if (s[3] === 'ledge' || s[3] === 'ledge2') { const lo = g(s[0] - 0.2); sol.put(rk[s[3] === 'ledge2' ? 6 : 4], cx + 0.1, lo - 0.1, (top - lo) + 0.14, { w: (s[1] - s[0]) * 1.3, flip: s[3] === 'ledge2', root: 0.06, contact: 1.15, gy: lo + 0.02 }); }
  }

  // small plants tucked against the feet of every rock and log, so nothing just sits on the ground
  const TK = W.layer(0.08, { cap: 160 });
  for (const [x, w, z] of tuck) for (let k = 0; k < 2 + ((R() * 2) | 0); k++) { const xx = x + (R() < 0.5 ? -1 : 1) * w * (0.3 + R() * 0.2), y = g(xx);
    if (waterAt(xx) !== undefined) continue;
    TK.put(xx < 34 ? rim[6 + ((R() * 3) | 0)] : sm[[6, 7, 8, 9][(R() * 4) | 0]], xx, y - 0.03, 0.14 + R() * 0.16, { dz: z + 0.02 + R() * 0.12 - TK.z, flip: R() < 0.5, sway: 0.05, root: 0.25 }); }

  // ---------------- the map's flight at first light, and where it ends up
  const MAPX = 176.6, MAPY = floorAt(MAPX) + 0.02;
  let mapL = null, mapSn = 0;
  const FLY = W.layer(1.1, { cap: 2, dynamic: true, page: P3 }), fly = FLY.put(mp[3], 7.9, -99, 0.34, { ax: 0.5, ay: 0.5, alpha: 0 });
  FLY.put(mp[0], 7.9, g(7.9) + 0.02, 0.17, { ay: 0, alpha: 1 });   // the map where it lay, by the pack
  const mapCarry = new THREE.Texture(W.imgs[mp[0]]); mapCarry.needsUpdate = true; mapCarry.premultiplyAlpha = true; mapCarry.colorSpace = THREE.NoColorSpace; mapCarry.generateMipmaps = true; mapCarry.minFilter = THREE.LinearMipmapLinearFilter;
  W.keep({ dispose: () => mapCarry.dispose() });
  const CARRY = { tex: mapCarry, h: 0.21, ox: -0.05, oy: 0.01, rot: -0.12 };

  // ---------------- scent trails
  const smooth = (x) => { let s = 0; for (let k = -6; k <= 6; k++) s += floorAt(x + k * 0.3); return s / 13; };
  let gold;try{__nexoraSrc.reg('money',function(){return gold;},function(v){gold=/*nexora*/v;},'gold');}catch(e){}gold=[];
  gold.push([7.9, g(7.9) + 0.1, 1.0]);
  for (let x = 8.6; x < MAPX; x += 1.6) {
    const flight = 1 - sstep(24, 44, x);
    gold.push([x, smooth(x) + 0.55 + 0.32 * sin(x * 0.23) + 0.18 * sin(x * 0.61 + 1) + flight * (1.1 + 0.4 * sin(x * 0.4)), -0.3 + 0.35 * sin(x * 0.13) + flight * 0.6]);
  }
  gold.push([MAPX - 0.6, MAPY + 0.5, -0.2], [MAPX, MAPY + 0.18, -0.3]);
  const T = {
    gold: new Trail(W, gold, { col: [1.0, 0.74, 0.3], w: 0.42, b0: 0, b1: 2, flow: 0.07, base: 0.07, hot: 0.9 }),
    rab: new Trail(W, [[27, g(27) + 0.12, -1.3], [24.5, 0.32, -0.6], [22, 0.25, -0.15], [19.5, 0.45, 0.1], [17, 0.35, -0.6], [15.4, 0.5, -1.7], [13.5, 0.65, -3]].map((p, i) => (i ? [p[0], g(p[0]) + p[1], p[2]] : p)), { col: [0.55, 0.95, 0.42], w: 0.3, b0: 1, b1: 3, flow: 0.09, ph: 2 }),
    liz: new Trail(W, [[79.5, 0.35, -0.2], [82, 0.22, -0.5], [84.2, 0.5, -0.7], [86.5, 0.3, -0.35], [88.6, 0.55, -1.1], [90.2, 0.95, -2.4]].map((p) => [p[0], g(p[0]) + p[1], p[2]]), { col: [0.62, 0.52, 1.0], w: 0.3, b0: 2, b1: 1, flow: 0.08, ph: 4 }),
    pan: new Trail(W, [[PAN, 0.12, 0.85], [4.9, 0.45, 0.3], [6.9, 0.85, 0.5], [9.4, 0.62, -0.1], [11.8, 0.95, 0.2], [14, 1.25, -0.9]].map((p) => [p[0], g(p[0]) + p[1], p[2]]), { col: [1.0, 0.5, 0.48], w: 0.34, b0: 3, b1: 0, flow: 0.08, ph: 1 }),
    sweet: new Trail(W, [[104.6, 1.0, -0.7], [102.4, 0.62, -0.15], [99.8, 0.85, 0.1], [97.2, 0.5, -0.45], [95, 0.7, -1.4]].map((p) => [p[0], floorAt(p[0]) + p[1], p[2]]), { col: [1.0, 0.56, 0.7], w: 0.28, b0: 1, b1: 0, flow: 0.07, ph: 3 }),
  };
  const MO = new Pool(W, -0.15, 40, 'gw1', 1, page9, 1);
  let moT = 0, sniffed = false, wasK = 0;

  // ---------------- small lives along the slot
  const NP = W.layer(-0.7, { cap: 40, page: P3 });
  // a rabbit on the rim, out in the first sun
  scare.push(hopper(W, { x: 27, z: -1.3, h: 0.33, sit: ['xrbC', 'rabCrouch'], alert: ['xrbS', 'rabSit', 0.45], leap: ['xrbL', 0.3], face: -1, notice: 5, flee: 3, speed: 5.8, hopL: 1.05, hopH: 0.3, runs: [6, 10], k: 1.6, fade: 3, scale: 1.25,
    land: (x, y) => W.puff(x, y + 0.04, { n: 2, size: 0.12, grow: 2, up: 0.3, spread: 0.4, life: 0.8, alpha: 0.2, grav: 0.15, z: -1 }) }));
  // wrens in the sage and down in the slot; a bark sends them up
  for (const [x, z, n] of [[19.5, -1.8, 4], [107.5, -1.4, 5], [150, -1.6, 3]]) birdsUp.push({ x, F: flock(W, z, x, floorAt(x) + 0.05, n, { spread: 2.2, size: 0.17, trigger: 2.6, up: 'xspU', dn: 'xspD', sit: 'bg8', dir: 1 }) });
  // a lizard on a warm rock, a snail, a beetle, a line of ants
  const LZ = 84.2;
  NP.put(rk[5], LZ, g(LZ) - 0.06, 0.34, { w: 0.8, root: 0.1, contact: 1.1, gy: g(LZ) + 0.02 });
  scare.push(hopper(W, { x: LZ + 0.05, z: -0.72, h: 0.16, y: (x) => g(x) + 0.29 * clamp(1 - (Math.abs(x - LZ) - 0.28) / 0.2, 0, 1), sit: ['xliz', 'lizard'], leap: ['xliz', 0.16], face: -1, notice: 4, flee: 1.6, speed: 4.4, hopL: 0.5, hopH: 0, runs: [3.2, 6], k: 2.2, tailK: 0.22, lift: 0.22, fade: 2, shW: 0.3, shA: 0.4 }));
  const bugL = W.layer(-0.5, { cap: 24, dynamic: true, page: page9 });
  const snail = { x: 65.6, i: bugL.put('bg0', 65.6, g(65.6) + 0.37, 0.15, { ay: 0.04 }), t: 0 };
  const beetle = { x: 71, d: 1, i: bugL.put('bg1', 71, g(71), 0.11, { ay: 0.05 }) };
  const ants = []; for (let k = 0; k < 11; k++) ants.push({ x: 73.5 + k * 0.42 + R() * 0.15, i: bugL.put('bg2', 0, -99, 0.07, { ay: 0.05 }), ph: R() });
  const hum = { x: 104.6, y: floorAt(104.6) + 1.05, t: 0, tx: 104.6, ty: 0, i: bugL.put('bg5', 104.6, 0, 0.3, { ax: 0.5, ay: 0.5 }), gone: false, v: 0 };
  const frog = { x: STONES[3] + 0.1, sat: true, t: 0, i: bugL.put('bg7', STONES[3] + 0.1, base(STONES[3]) + 0.27, 0.17, { ay: 0.05 }) };
  W.ticks.push((S, dt, Tm) => {
    // the snail inches along its stone and pulls in when sniffed
    const sn = Math.abs(S.px - snail.x) < 1.2 && S.sniffing; snail.t = lerp(snail.t, sn ? 1 : 0, 1 - Math.exp(-dt * 4)); if (!sn) snail.x += dt * 0.012;
    bugL.s.move(snail.i, snail.x, g(65.7) + 0.36); bugL.s.size(snail.i, 0.15 * W.F('bg0').aspect * (1 - 0.35 * snail.t), 0.15 * (1 - 0.15 * snail.t));
    // the beetle trundles back and forth
    beetle.x += beetle.d * dt * 0.09; if (Math.abs(beetle.x - 71) > 0.8) beetle.d *= -1; bugL.s.move(beetle.i, beetle.x, g(beetle.x) + 0.004 * Math.abs(sin(Tm * 18))); bugL.s.frame(beetle.i, W.F('bg1'), beetle.d < 0);
    // ants across the path, on their own business
    for (const a of ants) { a.x += dt * 0.16; if (a.x > 78.5) a.x -= 5; const fr = ['bg2', 'bg3', 'bg4'][Math.floor(Tm * 9 + a.ph * 3) % 3]; bugL.s.frame(a.i, W.F(fr), false); bugL.s.move(a.i, a.x, g(a.x) + 0.003, -0.05 + 0.3 * a.ph); bugL.s.size(a.i, 0.07 * W.F(fr).aspect, 0.07); }
    // a hummingbird working the columbines, gone in a blink at a bark or a nose too close
    if (!hum.gone) {
      hum.t -= dt; if (hum.t < 0) { hum.t = 0.6 + Math.random() * 1.2; hum.tx = 104.3 + Math.random() * 0.9; hum.ty = floorAt(104.6) + 0.85 + Math.random() * 0.45; }
      hum.x = lerp(hum.x, hum.tx, 1 - Math.exp(-dt * 6)); hum.y = lerp(hum.y || hum.ty, hum.ty, 1 - Math.exp(-dt * 6));
      if (Math.abs(S.px - hum.x) < 1.6 || (S.barkX !== undefined && Math.abs(S.barkX - hum.x) < 9 && S.dp && S.dp.barkT < 0.1)) { hum.gone = true; hum.v = 0; S.dogLook = undefined; }
      const fr = Math.floor(Tm * 40) % 2 ? 'bg5' : 'bg6'; bugL.s.frame(hum.i, W.F(fr), hum.tx < hum.x - 0.05); bugL.s.size(hum.i, 0.3 * W.F(fr).aspect, 0.3); bugL.s.move(hum.i, hum.x, hum.y + 0.02 * sin(Tm * 9), -0.4);
    } else { hum.v += dt * 9; hum.x += hum.v * dt; hum.y += hum.v * dt * 0.55; bugL.s.move(hum.i, hum.x, hum.y, -0.4); bugL.s.look(hum.i, clamp(1 - hum.v / 14, 0, 1)); }
    // the frog on a stone plops into the pool when Moss lands near
    if (frog.sat && Math.abs(S.px - frog.x) < 2.2) { frog.sat = false; frog.t = 0; }
    if (!frog.sat && frog.t < 1) { frog.t += dt / 0.55; const u = Math.min(1, frog.t), fx = frog.x + 0.9 * u, fy = base(frog.x) + 0.27 + 0.35 * sin(Math.PI * u) - 0.4 * u * u; bugL.s.move(frog.i, fx, fy); bugL.s.look(frog.i, u < 0.85 ? 1 : 0); if (u >= 1) splash(fx, base(fx) + SURF, 6); }
  });

  // ---------------- the stream: pools, stepping stones, horsetails and reeds along its banks
  const RP = W.layer(-0.25, { cap: 60 });
  for (const [x, i, h] of [[112.6, 3, 1.1], [113.2, 9, 1.3], [132.4, 6, 0.75], [133.1, 3, 1.0], [161.9, 9, 1.2], [170.1, 6, 0.7]]) RP.put(fe[i], x, g(x) - 0.06, h, { root: 0.12, sway: 0.04, contact: 0.8, gy: g(x) + 0.02 });
  // the spring itself: a grotto in the wall, a hanging garden, one thin trickle into the pool
  const GR = W.layer(-2.4, { cap: 12, page: 2 });
  GR.put(sp[1], 176.4, floorAt(176) - 0.4, 3.0, { root: 0.05 });
  const GS = W.layer(-2.3, { cap: 20 });
  GS.put(sp[0], 174.6, floorAt(174.6) + 1.7, 1.2, { ay: 0.3, leaf: -0.6 }); GS.put(sp[6], 178.4, floorAt(178) + 2.4, 1.3, { ay: 1, sway: -0.03 });
  GS.put(sp[5], 177.8, floorAt(177.8) - 0.08, 0.5, { root: 0.1 }); GS.put(sp[2], 166, g(166) - 0.22, 0.75, { w: 3.4, root: 0.06 });
  // where it lands: a little mossy stone basin brimming with it (before, the trickle stopped in mid-air over a tuft of moss)
  const SPX = 175.8, bH = 0.5, bY = floorAt(SPX) - 0.07, wY = bY + bH * 0.42, tTop = floorAt(SPX) + 1.73;
  GS.put('shadow', SPX, floorAt(SPX) + 0.01, 0.16, { w: 1.4, ay: 0.5, mode: 3, alpha: 0.5, dz: -0.04 });
  GS.put(sp[2], SPX + 0.05, bY, bH, { root: 0.08, bright: 0.95, dz: -0.03 });
  // the trickle itself runs: its paint slides down (the Cascade water), lit warm by the dawn in the slot like everything round it
  GS.put(sp[4], SPX, wY, tTop - wY, { mode: 0, alpha: 0.5, bright: 1.0, root: 0.04 });
  { const cas = W.cascade(sp[4], SPX, wY, -2.29, tTop - wY, { yr: [0.03, 0.9], cx: [0.2, 0.3], hw: [0.2, 0.2], speed: 0.85, len: 0.07, bright: 1.1 }), m = cas.mat;
    m.fragmentShader = m.fragmentShader.replace('vec3(.8, .92, 1.) * tone', 'vec3(1., .86, .66) * tone').replace('c = c * (uAmb * .92 + uSunC * .12);', 'c = c * (uAmb * .92 + uSunC * .12) * vec3(1.1, .93, .78);').replace('smoothstep(1., .55, abs(dx)) * .8) * col', 'smoothstep(1., .55, abs(dx)) * .8 * base.a) * col'); m.needsUpdate = true;
    const SR = new Pool(W, -2.27, 8, 'ring', 1, undefined, 0.9), SD = new Pool(W, -2.26, 16, 'drop', 0, undefined, 1.1); let rT = 0, dT = 0;
    W.spray(SPX, wY - 0.06, -2.265, 0.55, 0.32, { alpha: 0.42, up: 0.05, col: [1, 0.9, 0.78] });
    W.ticks.push((S, dt) => { if (S.camX < 150) return; rT -= dt; dT -= dt;
      if (rT < 0) { rT = 0.45 + Math.random() * 0.25; SR.emit(SPX + 0.02 + (Math.random() - 0.5) * 0.06, wY + 0.004, { n: 1, spread: 0.02, up: 0, vs: 0, grav: 0, size: 0.1, grow: 3.2, life: 1.3, alpha: 0.4, drag: 0 }); }
      if (dT < 0) { dT = 0.12 + Math.random() * 0.15; SD.emit(SPX + 0.02, wY + 0.02, { n: 2, spread: 0.06, up: 0.55, vs: 0.6, grav: -5, size: 0.02, life: 0.35, alpha: 0.75, drag: 0.3 }); } }); }
  GS.put(sp[3], 176.95, floorAt(176.6) - 0.05, 0.62, { root: 0.1, dz: 1.95, contact: 0.9, gy: floorAt(176.6) + 0.02 });          // monkeyflowers the map caught in
  mapL = W.layer(-0.32, { cap: 2, dynamic: true, page: P3 }); mapSn = mapL.put(mp[1], MAPX, MAPY + 0.02, 0.44, { root: 0.05 });
  // drips off the spring's lip and the seeps
  const DRS = new Pool(W, -2.2, 20, 'drop', 0, undefined, 1.1);
  let drT = 0;
  W.ticks.push((S, dt) => { drT -= dt; if (drT < 0 && S.camX > 150) { drT = 0.18 + Math.random() * 0.3; DRS.emit(175.8 + (Math.random() - 0.5) * 0.15, floorAt(175.8) + 1.6, { n: 1, spread: 0.05, up: -0.2, vs: 0.02, grav: -6, size: 0.025, life: 0.32, alpha: 0.8, drag: 0 }); } });
  function splash(x, y, n) { DR.emit(x, y + 0.05, { n, spread: 0.4, sy: 0.05, up: 1.5, vs: 1.8, grav: -6, size: 0.03, life: 0.7, alpha: 0.85, drag: 0.4 }); RG.emit(x, y + 0.005, { n: 1, spread: 0.05, up: 0, vs: 0, grav: 0, size: 0.2, grow: 4, life: 1.1, alpha: 0.35, drag: 0 }); }
  // wading: rings round his legs as he goes
  let wT = 0;
  W.ticks.push((S, dt) => { const w = waterAt(S.px); if (w === undefined || !S.dp || S.dp.air || S.dp.y > w) return; wT -= dt * (0.4 + Math.abs(S.vel)); if (wT < 0) { wT = 0.7; RG.emit(S.px, w + 0.005, { n: 1, spread: 0.1, up: 0, vs: 0, grav: 0, size: 0.24, grow: 3.4, life: 1.2, alpha: 0.3, drag: 0 }); if (Math.abs(S.vel) > 0.5) DR.emit(S.px + Math.sign(S.vel) * 0.3, w + 0.04, { n: 3, spread: 0.2, up: 0.9, vs: 1, grav: -6, size: 0.025, life: 0.5, alpha: 0.7 }); } });

  // ---------------- dew on the ferns by the path, a web strung between stems, dandelion clocks to sneeze at
  const DW = W.layer(-0.3, { cap: 80, page: page9 });
  for (let x = 58; x < LEN - 10; x += 5 + R() * 9) { if (waterAt(x) !== undefined) continue; const y = floorAt(x); const fz = -0.15 - R() * 1.1; RP.put(fe[[1, 2, 4][(R() * 3) | 0]], x, y - 0.05, 0.75 + R() * 0.35, { root: 0.1, sway: 0.03, dz: fz, contact: 0.8, gy: y + 0.02 });
    for (let k = 0; k < 3; k++) DW.put('gw' + (8 + ((R() * 6) | 0)), x + (R() - 0.5) * 0.5, y + 0.25 + R() * 0.5, 0.035 + R() * 0.03, { ax: 0.5, ay: 0.5, mode: 1, alpha: 0.75, phase: R() * 9, dz: fz + 0.25 }); }
  DW.put('gw14', 59.5, g(59.5) + 0.55, 0.5, { ax: 0.5, ay: 0.5, mode: 1, alpha: 0.6, phase: 2 }); RP.put(fe[3], 59.0, g(59) - 0.05, 0.95, { root: 0.1 }); RP.put(fe[8], 60.1, g(60.1) - 0.05, 0.9, { root: 0.1, flip: true });
  const SEED = new Pool(W, 0.15, 40, 'xseed', 0, page9, 1.1);
  const clocks = [[62.4, 4], [97.8, 5], [141.6, 4], [184.2, 5]];
  for (const [x, i] of clocks) {
    const h = 0.8, L2 = W.layer(-0.12, { cap: 1, dynamic: true }), id = L2.put(fl[i], x, floorAt(x) - 0.04, h, { root: 0.08, sway: 0.05 });
    const fluff = { x, L2, id, done: false };
    W.interact({ x, r: 0.9, auto: true, once: true, when: (S) => S.sniffing || S.sniffK > 0.6, onAct: (S) => {
      fluff.done = true; L2.s.frame(id, W.F(fl[i === 4 ? 5 : 4]), false); L2.s.look(id, 0);
      SEED.emit(x, floorAt(x) + h * 0.85, { n: 18, spread: 0.3, sy: 0.15, up: 0.4, vs: 0.9, grav: 0.06, size: 0.06, life: 4.5, alpha: 0.95, drag: 0.8, wind: 0.25, wob: 0.15, spin: 1.5 });
      S.dogBark = true; S.sniffT = 0; S.dogShake = true;   // a sneeze, and a shake of the head
    } });
  }

  // ---------------- things to nose at
  const scene = { st: 0, t: 0, cam: null };
  W.interact({ x: CX + 0.75, r: 1.1, hint: 'nuzzle', once: false, again: 5, when: (S) => scene.st === 0 && S.dogCtl, onAct: (S) => { S.dogPlayT = 1.1; S.doze = 0.55; S.campLook = S.px - CX; scene.stir = 1.6; } });
  W.interact({ x: PAN + 0.45, r: 1.0, hint: 'lick the pan', when: () => scene.st === 0, onAct: (S) => { S.sniffT = 2.2; S.dogPlayT = 0.6; } });
  // (down in the slot the floor is metres below y = 0, and a prompt without its own y floated at y = 0, on the top edge of the screen)
  W.interact({ x: 165.5, r: 1.6, hint: 'drink', y: base(166) + SURF + 0.95, once: false, again: 4, when: (S) => waterAt(S.px) !== undefined || Math.abs(S.px - 165.5) < 1.6, onAct: (S) => { S.sniffT = 2.4; for (let k = 0; k < 4; k++) setT(k * 0.5, () => RG.emit(S.px + 0.35 * S.dog.facing, base(166) + SURF + 0.005, { n: 1, spread: 0.05, up: 0, vs: 0, grav: 0, size: 0.12, grow: 3, life: 1, alpha: 0.4, drag: 0 })); } });
  W.interact({ x: MAPX, r: 0.9, hint: 'take the map', y: MAPY + 0.95, when: (S) => !S.carry && S.dp && S.dp.y > MAPY - 0.2, onAct: (S) => {
    S.carry = CARRY; mapL.s.look(mapSn, 0); S.dogJump = true; scene.st = 1; scene.t = 0;
    DP.say('Caught in the monkeyflowers, by a spring that isn’t on any map. Not even his.', 7);
  } });
  const timers = []; const setT = (t, f) => timers.push({ t, f });

  // ---------------- the opening and the way home
  W.ticks.push((S, dt) => {
    for (let i = timers.length - 1; i >= 0; i--) { timers[i].t -= dt; if (timers[i].t <= 0) { timers.splice(i, 1)[0].f(); } }
    if (scene.stir > 0) { scene.stir -= dt; if (scene.stir <= 0) { S.doze = 1; S.campLook = undefined; } }
    if (S.state !== 'play') return;
    // opening: dawn, the camper asleep by the grey embers, Moss lying beside him; a gust takes the map
    if (scene.open < 9) {
      const t0 = scene.open; scene.open += dt; const t = scene.open;
      if (t0 === 0 && W.camper) { W.camper.doze = S.doze; asleep(); }   // already asleep when the picture comes up, not nodding off in it
      if (t0 < 2.2 && t >= 2.2) { leafGust(); }
      if (t0 < 2.9 && t >= 2.9) { S.dogLie = false; S.dogAlert = 3; }
      if (t0 < 3.8 && t >= 3.8) { S.dogFace = 1; }
      if (t0 < 4.4 && t >= 4.4) { DP.bark(S, W); }
      if (t0 < 5.0 && t >= 5.0) { S.dogCtl = true; S.dogFace = undefined; }
      if (t > 2.2 && t < 9) {
        const u = clamp((t - 2.2) / 6.6, 0, 1), x = 7.9 + 1.4 * sstep(0, 0.3, u) + 33 * Math.pow(sstep(0.28, 1, u), 1.3), y = g(7.9) + 0.12 + 1.25 * sstep(0, 0.3, u) + 0.7 * sin(Math.PI * clamp((u - 0.3) / 0.45, 0, 1)) - 3.6 * sstep(0.72, 1, u);
        scene.mapX = x;
        FLY.s.move(fly, x, y); FLY.s.rot(fly, sin(t * 5.2) * 0.9 + t * 1.3); FLY.s.frame(fly, W.F(Math.floor(t * 5) % 2 ? mp[3] : mp[4]), Math.floor(t * 2.5) % 2 === 1); FLY.s.look(fly, 1 - sstep(0.85, 1, u)); FLY.s.look(1, 0);
        if (Math.random() < dt * 8) W.puff(x, y, { n: 1, size: 0.05, grow: 1, up: 0, spread: 0.2, life: 0.7, alpha: 0, grav: 0, z: 1.1 });
      } else if (t >= 9) FLY.s.look(fly, 0);
      scene.cam = t < 5.2 ? () => ({ x: 7.3 + clamp(((scene.mapX || 7.3) - 7.3) * 0.55, 0, 2.6), y: g(7.3), zoom: 0.4 }) : null;
    }
    // sniff hint, once, if he has not tried his nose yet
    if (!sniffed && S.sniffK > 0.3) sniffed = true;
    if (!sniffed && S.px > 13 && !scene.hinted) { scene.hinted = true; DP.hint(window.matchMedia && matchMedia('(pointer: coarse)').matches ? 'hold low on the screen to sniff out the map' : 'hold  ↓  to sniff out the map', 7); }
    // home with the map: a warm fade, then Moss trots in to the camp from the right, and the camper wakes
    if (scene.st === 1) { scene.t += dt; if (scene.t > 4.2) { scene.st = 2; scene.t = 0; S.dogCtl = false; W.gfx.post.uFadeC.value.set(0.98, 0.9, 0.76); S.fadeTo = 1; S.fadeRate = 0.55; } }
    else if (scene.st === 2) { if (S.fade > 0.985) { scene.st = 3; scene.t = 0; S.px = 15.5; S.vel = 0; S.dp.y = floorAt(15.5); S.dp.air = false; S.dCamInit = null; S.palP = 0.05; S.auto = -1; S.autoV = 2.2; S.fadeTo = 0; S.fadeRate = 0.45; S.dogLook = undefined;
      { const el = document.getElementById('story'); if (el) el.style.opacity = 0; S.storyT = -99; }   // the grotto's line belongs to the grotto, not to the camp
      scene.cam = () => ({ x: 8.1 - 1.15 * clamp((1.25 - W.gfx.cam.aspect) / 0.7, 0, 1), y: g(8.1), zoom: 0.36, h: 0.72, look: 0.62 });   /* a narrow (phone) screen centres on the pair, the fire ring at its edge */ for (const tr of Object.values(T)) tr.set(S, 0, 0, 0); } }
    else if (scene.st === 3) {
      scene.t += dt;
      if (S.px <= 6.95 && S.auto) { S.auto = 0; S.vel = 0; S.px = 6.95; S.dogFace = -1; scene.t = 0; scene.st = 4; }
    } else if (scene.st === 4) {
      scene.t += dt; const t = scene.t;
      if (t > 0.5) S.dogSit = true;
      S.doze = 1 - sstep(0.6, 2.4, t);
      if (t > 1.4) S.campLook = S.px - CX;
      if (t > 2.1 && S.carry) { S.carry = null; LAP.s.move(0, CX + 0.34, g(CX) + 0.33, 0.35); LAP.s.rot(0, -0.15); LAP.s.look(0, 1); }   // he lets it go into the lap the line speaks of
      if (t > 2.4 && !scene.pet) { scene.pet = true; DP.say('I woke to a cold nose and the map, a little damp, in my lap. Good dog, Moss.', 8); }
      if (scene.pet && t < 10) S.campPet = 0.5;
      if (t > 11 && !scene.left) { scene.left = true; S.leaving = true; S.ending = 1; DP.next(); }
    }
    // the smells: up while the nose is down, rippling out from him
    const K = S.sniffK || 0, R2 = 2 + 17 * Math.pow(K, 0.7), wave = S.sniffing && K < 1 ? (1 - K) * 1.2 : 0, gainS = scene.st >= 3 ? 0 : 1;
    T.gold.set(S, K, R2, wave, gainS * (S.carry ? 0.25 : 1)); T.rab.set(S, K, R2, wave, gainS * (scare[0] && scare[0].gone ? 0.4 : 1)); T.liz.set(S, K, R2, wave, gainS); T.pan.set(S, K, R2, wave, gainS); T.sweet.set(S, K, R2, wave, gainS * (hum.gone ? 0.5 : 1));
    if (K > 0.25 && gainS) { moT -= dt; if (moT < 0) { moT = 0.08; const tr = T.gold, i0 = tr.near(S.px), j = clamp(i0 + ((Math.random() - 0.4) * 70) | 0, 0, tr.pts.length - 2), p = tr.pts[j], q = tr.pts[j + 1];
      MO.emit(p[0], p[1] + (Math.random() - 0.5) * 0.15, { n: 1, name: 'gw' + ((Math.random() * 8) | 0), spread: 0.1, up: 0.03, vx: (q[0] - p[0]) * 3, vs: 0.05, grav: 0, size: 0.1 + Math.random() * 0.06, life: 1.8, alpha: 0.32 * K, drag: 0.4, wob: 0.06 }); } }
    // smell-sight: the world dims and cools a little so the smells stand out
    const post = W.gfx.post; post.uSat.value *= 1 - 0.32 * K; post.uTint.value.multiplyScalar(1 - 0.22 * K); post.uVig.value += 0.18 * K; post.uBloom.value += 0.25 * K;
    wasK = K;
    // the painted puppets have no jaw to hold it: the map rides at the mouth instead
    if (S.carry && !W.is3D) { CAR.s.frame(0, W.F(mp[0]), S.dog.facing < 0); CAR.s.move(0, S.px + 0.5 * S.dog.facing, S.py + 0.4); CAR.s.look(0, 1); } else CAR.s.look(0, 0);
    // Moss's shadow stays on the ground under a jump, smaller the higher he is
    if (W.shadows && S.dp) { const fy2 = floorAt(S.px), up = Math.max(0, S.py - fy2); W.shadows.s.move(1, S.px, fy2, S.dog.z); W.shadows.s.look(1, 0.7 * clamp(1 - up * 1.2, 0.2, 1)); W.shadows.s.size(1, 1.0 * (1 - 0.3 * clamp(up, 0, 1)), 0.22 * (1 - 0.3 * clamp(up, 0, 1))); }
  });
  function leafGust() {
    for (let k = 0; k < 3; k++) W.puff(7.4 + k * 0.4, g(7.5) + 0.1, { n: 3, size: 0.12, grow: 2.6, up: 0.4, vx: 2.2, spread: 0.6, life: 1.2, alpha: 0.2, grav: 0.1, z: 0.5 });
    LEAF.emit(6.5, g(6.5) + 0.3, { n: 10, spread: 1.6, sy: 0.4, up: 1.4, vs: 1, vx: 3.2, grav: -0.6, size: 0.08, life: 3.5, alpha: 1, drag: 0.4, wind: 1.2, wob: 0.4, spin: 6, name: 'xleaf2' });
  }
  const LEAF = new Pool(W, 0.8, 24, 'xleaf2', 0, undefined, 1);
  W.moss = { scene, trails: T, wallL, wallN, hangL };   // for tests

  // ---------------- Moss and the camper, then what is nearer than them
  // the camera sits close to Moss here: his 3D render target gets 1.5x the pixels, so he stays crisp on big screens
  { const C3 = W.constructor.C3D; if (C3 && C3.Dog3D) C3.Dog3D.RES = 1.5; W.actors(); if (C3 && C3.Dog3D) C3.Dog3D.RES = 1; }
  const CAR = W.layer(0.3, { cap: 1, dynamic: true, page: P3 }); CAR.put(mp[0], 0, -99, 0.2, { ax: 0.5, ay: 0.5, alpha: 0 });   // the map in a painted puppet's mouth
  const LAP = W.layer(0.35, { cap: 1, dynamic: true, page: P3 }); LAP.put(mp[0], 0, -99, 0.15, { ay: 0, alpha: 0 });   // the map in the camper's lap at the end (made after him, so it draws over his knees)
  W.puffs(['dust'], 60);
  // the near bank: damp earth in front of the path, so the floor never smears out towards the lens
  // a plain upright ridge, not a floor ridge: at dog height the floor projection runs past the lens and smeared the paint into vertical streaks
  const wetK = (x) => POOLS.reduce((m, [a, b]) => Math.max(m, sstep(a - 0.6, a + 0.2, x) * sstep(b + 0.6, b - 0.2, x)), 0);
  // r10: it now paints the floor in perspective (as the far floor ridge does), at the far floor's own texture scale, and its crest
  // melts into the floor over a wide ragged band: as a flat upright wall its pebbles stood up like a slab of ground in front of the
  // path, with a hard ledge along its top (worst on a phone) and the near dressing sliding over it when the camera moved.
  // (no mottling: those noise lookups mix screen depth with floor x and streak near the lens)
  const NBK = W.groundRidge({ z: 1.9, fn: (x) => g(x) - 0.03 - 0.5 * wetK(x), step: 0.1, top: v3('#c47a58'), bot: v3('#6e3a33'), gradH: 2.6, gtex: W.tex.ground, ptex: W.tex.ground, gtexS: 0.5, gdark: 0.6, grain: 0.05, ns: 0.11, edge: 0.32, crestAO: 0, slopeK: 0, bottom: -12 });
  // both floors paint the ground as one flat level under the camera (the floor under Moss, as the camera follows it): projected from
  // each column's own height, a step (most of a dog's eye height) stretched the near paint into smears and stood it up in streaks
  W.ticks.push((S) => { const ph = S.camGY !== undefined ? S.camGY - 0.03 : -99; NBK.u.uPH.value = ph; FLR.u.uPH.value = ph; });
  const PN = pool(W, POOLS[0][0] - 0.2, POOLS[0][1] + 0.2, base(120) + SURF, 0.15, 40, { deep: [0.24, 0.2, 0.22], lineZ: -4.6, zf: 0.3 });   // the near water hides his legs while he wades
  const PN2 = pool(W, POOLS[1][0] - 0.2, POOLS[1][1] + 0.2, base(166) + SURF, 0.15, 40, {   // (on past the lens: on a tall phone screen the camera stands back and the old near edge showed as a ruled line)
    deep: [0.2, 0.22, 0.2], lineZ: -2.6, zf: 0.3 });
  // (drawn after Moss: where he wades they make way round him, so they never show on his legs; not across a stepping stone either)
  { const RK2 = W.layer(0.3, { cap: reflK.length + 2, page: P3, dynamic: true }), RP2 = W.layer(0.3, { cap: reflP.length + 2, dynamic: true }), cps = [];
    for (const [L, arr] of [[RK2, reflK], [RP2, reflP]]) for (const [nm, x, y, h, z, fp, a] of arr) { const hw = Math.abs(h) * W.F(nm).aspect * 0.5;
      if (!STONES.some((s) => Math.abs(x - s) < 0.75 + hw)) cps.push({ L, x, hw, a: a * 0.85, i: L.put(nm, x, y, h, { dz: z - L.z, flip: fp, mode: 2, alpha: a * 0.85, bright: 0.66, root: 0.38 }) }); }
    let lastX = -1e9;
    W.ticks.push((S) => { if (Math.abs(S.px - lastX) < 0.02) return; lastX = S.px; for (const c of cps) { const d = Math.max(0, Math.abs(c.x - S.px) - c.hw); c.L.s.look(c.i, c.a * sstep(0.35, 1.1, d)); } }); }
  WATERFX();
  // low plants on the near side of the path, sparse so they never hide him for long
  const NB = W.layer(1.2, { cap: 420 });
  strew(W, NB, 220, -10, LEN + 10, 1.75, 2.6, (R, x) => { if (waterAt(x) !== undefined || Math.abs(x - 6.5) < 3.5) return null; if (x < 34) { const k = R(); return k < 0.5 ? { n: rim[6 + ((R() * 3) | 0)], h: 0.25 + R() * 0.25, sway: 0.06 } : { n: rim[3 + ((R() * 3) | 0)], h: 0.18 + R() * 0.2, sink: 0.2 }; }
    const k = R(); if (k < 0.3) return { n: sm[[0, 1, 2, 10, 11][(R() * 5) | 0]], h: 0.12 + R() * 0.14, sink: 0.25, root: 0.35 }; return k < 0.5 ? { n: fe[7], h: 0.22 + R() * 0.2 } : k < 0.75 ? { n: sm[[8, 9, 6][(R() * 3) | 0]], h: 0.2 + R() * 0.2, sway: 0.05 } : { n: fl[[6, 7, 3][(R() * 3) | 0]], h: 0.35 + R() * 0.25, sway: 0.05 }; }, (x) => g(x), { shadow: 0.25, dir: -1, len: 1.4 });
  // the near ground at dog's-eye scale: clusters of detail, light patches and cool shadow
  const NT = W.layer(0.45, { cap: 120 });
  for (let x = -4; x < LEN + 4; x += 2 + R() * 4) { if (waterAt(x) !== undefined) continue; const sun = R() < 0.4; NT.put(sun ? 'glow' : 'shadow', x, g(x) + 0.01, 0.25 + R() * 0.25, { w: 1.6 + R() * 2.8, ax: 0.5, ay: 0.5, mode: sun ? 1 : 3, alpha: sun ? 0.1 + R() * 0.06 : 0.3 + R() * 0.16, dz: 0.4 + R() * 4.2 }); }
  const FD2 = W.layer(1.4, { cap: 2600, page: P3 });
  dress(FD2, 0.45, 2.6, -8, LEN + 8, 2.2, 1.6);
  dress(FD2, 2.6, 5.3, -8, LEN + 8, 0.95, 2.0);
  // now and then a giant blade or leaf right at the lens, soft and dark, so the world feels big around him
  // (the arching blade and the leaf on its long stem are kept short enough that the arch / the leaf stays in frame: taller, only a dark bar of blade or bare stem crossed the lens)
  const BF = W.layer(4.6, { cap: 30, page: P3 }), lens = [];
  for (let x = 14; x < LEN; x += 13 + R() * 14) { if ([x - 2, x, x + 2].some((q) => waterAt(q) !== undefined)) continue; const nm = 'bfs' + ((R() * 6) | 0), h0 = 2.6 + R() * 1.1, h = nm === 'bfs0' ? 1.95 + (h0 - 2.6) * 0.25 : nm === 'bfs3' ? 2.15 + (h0 - 2.6) * 0.25 : h0, y = base(x) - 0.55; lens.push({ L: BF, nm, x, y, h, w: h * W.F(nm).aspect, a: 1, i: BF.put(nm, x, y, h, { flip: R() < 0.5, sway: 0.05, bright: 0.42, root: 0 }) }); }
  W.mossLens = lens;
  // soft-focus foreground right in front of the lens, and hanging fern curtains at the top
  const FG = W.layer(3.6, { cap: 60 });
  for (let x = 4; x < LEN; x += 7 + R() * 9) { if (Math.abs(x - 7) < 4 || [x - 1.5, x, x + 1.5].some((q) => waterAt(q) !== undefined)) continue; const i = x < 34 ? 1 : [0, 1, 2][(R() * 3) | 0], h = 1.4 + R() * 0.8, y = base(x) - 0.75; lens.push({ L: FG, x, y, h, w: h * W.F('fgs' + i).aspect, a: 1, i: FG.put('fgs' + i, x, y, h, { flip: R() < 0.5, sway: 0.04, bright: 0.55 }) }); }
  // a lens plant sweeping across Moss thins to a veil while it covers him (the camera follows him, so every one of them passes over him once)
  W.ticks.push((S, dt) => {
    if (!S.dp) return;
    const gp = (x, y, z) => W.gfx.project(x, y, z), dg = gp(S.px, S.py + 0.3, S.dog.z), dh = Math.abs(gp(S.px + 0.5, S.py + 0.3, S.dog.z)[0] - dg[0]), k = 1 - Math.exp(-dt * 6);
    for (const f of lens) {
      if (Math.abs(f.x - S.camX) > 14) { if (f.a !== 1) { f.a = 1; f.L.s.look(f.i, 1); } continue; }
      const z = f.L.z, c = gp(f.x, f.y + f.h * 0.6, z), hw = Math.abs(gp(f.x + f.w * 0.5, f.y + f.h * 0.6, z)[0] - c[0]), top = gp(f.x, f.y + f.h * 0.9, z)[1];
      const over = top > dg[1] - 0.04 ? 1 - sstep(0.02, 0.1, Math.abs(c[0] - dg[0]) - dh - hw * 0.4) : 0;   // its leafy core over his body (not just its spread tips)
      // (held upright the camera stands back, so a giant lens blade no longer runs past the frame's foot: it would hang as a dark ghost over the mesa, so it is left out: r8 adv13-7)
      // (r10) nor a soft lens plant whose sunk foot comes into view: on a tall screen it stood mid-frame, a dark fern hanging over the floor
      const gone = (f.L === BF && W.gfx.cam.aspect < 0.8) || (f.L === FG && gp(f.x, f.y + 0.1, z)[1] > -0.02);
      f.a = gone ? 0 : lerp(f.a, 1 - 0.8 * over, k); f.L.s.look(f.i, f.a);
    }
  });
  const HG = W.layer(2.2, { cap: 30, page: 2 });
  for (let x = 52; x < LEN; x += 11 + R() * 10) HG.put(hg[(R() * 4) | 0], x, base(x) + 3.3, 1.7 + R() * 0.6, { ay: 1, sway: -0.04, bright: 0.5, flip: R() < 0.5 });
  W.moss.HG = HG;   // for tests
  // The hanging curtains are cut flat at the top: they are meant to come in from above the frame. A tall (phone) screen
  // sees higher up the slot, and their tops hung in mid-air there, so for each screen shape every curtain is raised until
  // its top clears the highest the dog camera can look at it from (Moss standing anywhere near it, a hop included).
  { const lifts = [hangL, HG].map((L) => { const s2 = L.s, o = []; for (let i = 0; i < s2.n; i++) o.push({ i, x: s2.aPos[i * 3], y: s2.aPos[i * 3 + 1], z: s2.aPos[i * 3 + 2], L }); return o; }).flat();
    let asp0 = 0;
    W.ticks.push(() => {
      const cam = W.gfx.cam, asp = cam.aspect; if (Math.abs(asp - asp0) < 1e-3) return; asp0 = asp;
      const o2 = W.d.dogCam || {}, tanH = Math.tan(cam.fov * Math.PI / 360), zm = Math.max(o2.zoom || 0.4, (o2.minW || 2.3) / (20 * tanH * asp));
      const h = o2.h || 0.78, look = (o2.look || 0.5) + Math.max(0, 1 - asp) * 2.2, th = Math.atan((look - h) / (20 * zm)) + cam.fov * Math.PI / 360;
      for (const c of lifts) { let gy = -99; for (let q = -5; q <= 5; q += 0.5) gy = Math.max(gy, floorAt(c.x + q));
        const top = gy + 0.5 + h + (20 * zm - c.z) * Math.tan(th) + 0.25; c.L.s.move(c.i, c.x, Math.max(c.y, top)); }
    }); }

  // ---------------- water on top: droplets and rings, mirror images of the stones and of Moss, wet dark lines where things meet it
  function WATERFX() {
    DR = new Pool(W, 0.3, 60, 'drop', 0, undefined, 1.2);
    RG = new Pool(W, 0.25, 30, 'ring', 1, undefined, 0.9);
    const RF = W.layer(0.26, { cap: 40, page: P3 }), ws = base(120) + SURF;
    // (the wet shade sits on the water just under each stone: a band reaching up its face read as a ruled stripe)
    for (const [nm, cx, top, fp, sw] of stoneSp) { RF.put(nm, cx, ws - 0.01, -(top - ws + 0.05) * 1.1, { w: sw, flip: fp, mode: 2, alpha: 0.42, bright: 0.72, ay: 0 }); RF.put('shadow', cx, ws + 0.004, 0.1, { w: sw * 1.05, ay: 0.85, mode: 3, alpha: 0.4, dz: 0.002 }); }
    // the reeds and ferns standing on the banks see themselves too
    const RR = W.layer(0.27, { cap: 20 });
    for (const [x, i, h] of [[112.6, 3, 1.1], [113.2, 9, 1.3], [132.4, 6, 0.75], [133.1, 3, 1.0], [161.9, 9, 1.2], [170.1, 6, 0.7]]) { if (!POOLS.some(([a, b]) => x > a - 0.1 && x < b + 0.1)) continue; const w2 = x < 140 ? ws : base(166) + SURF; RR.put(fe[i], x, w2 - 0.01, -h * 0.6, { mode: 2, alpha: 0.32, bright: 0.7 }); }
    // Moss's own reflection while he is over the water
    // Only what stands above the water is mirrored: the rows of his picture below the waterline are cropped off the
    // reflection's frame, so it starts AT the waterline. (Before, the whole picture was mirrored about the surface while his
    // paws stood under it, so the upside-down legs and head overlapped his own body and read as a see-through Moss, and on
    // the bank just past a pool the mirror image lay on dry sand as a ghost double.)
    const MR = W.keep(new Sprites(W.dog.tex, 1, true, null)); W.add(MR.mesh); MR.add(W.dog.frame, 0, -99, 0.22, -W.dog.hM, { ay: W.dog.ay, mode: 2, alpha: 0 });
    const MRF = { u0: 0, v0: 0, u1: 1, v1: 1, aspect: 1 };
    // a bright meniscus where the water meets his legs, so the near water never cuts him on a dead-straight line
    const MEN = W.layer(0.27, { cap: 2, dynamic: true }); MEN.put('ring', 0, -99, 0.1, { w: 0.8, ax: 0.5, ay: 0.5, mode: 1, alpha: 0 }); MEN.put('ring', 0, -99, 0.06, { w: 0.5, ax: 0.5, ay: 0.5, mode: 1, alpha: 0 });
    let rip = 0, wr = 0;
    W.ticks.push((S, dt, Tm) => {
      const w = waterAt(S.px), d = W.dog;
      MR.mat.uniforms.uTex.value = d.tex;
      const pl = POOLS.find(([a, b]) => S.px > a - 0.3 && S.px < b + 0.3);
      if (w === undefined || S.dp === null || !pl) { MR.look(0, 0); MEN.s.look(0, 0); MEN.s.look(1, 0); }
      else {
        const up = Math.max(0, S.py - w), f = d.frame, hM = d.hM;
        const inPool = sstep(pl[0] - 0.1, pl[0] + 0.7, S.px) * sstep(pl[1] + 0.1, pl[1] - 0.7, S.px);   // the pool's own ends melt into the banks: so does his mirror image
        const cut = clamp(d.ay + (w - S.py) / hM, 0, 0.9);
        MRF.u0 = f.u0; MRF.u1 = f.u1; MRF.v0 = f.v0 + (f.v1 - f.v0) * cut; MRF.v1 = f.v1; MRF.aspect = f.aspect / (1 - cut);
        const top = 2 * w - S.py - (cut - d.ay) * hM;   // where the waterline row of his picture lands (the surface itself while he wades)
        MR.set(0, MRF, S.px, top - 0.005, S.dog.z, -hM * (1 - cut) * 0.9, { w: hM * f.aspect, ay: 0, flip: S.dog.facing < 0, mode: 2, alpha: 0.4 * clamp(1 - up * 0.9, 0, 1) * inPool, bright: 0.75, root: 0.04 });
        const wade = S.dp.air ? 0 : clamp((w - S.py) / 0.06, 0, 1) * inPool, br = 1 + 0.06 * sin(Tm * 3.1);
        MEN.s.move(0, S.px, w + 0.006, S.dog.z + 0.01); MEN.s.size(0, 0.82 * br, 0.085 * br); MEN.s.look(0, 0.3 * wade);
        MEN.s.move(1, S.px + 0.2 * S.dog.facing, w + 0.004, S.dog.z + 0.02); MEN.s.size(1, 0.5 / br, 0.05 / br); MEN.s.look(1, 0.22 * wade);
        wr -= dt; if (wade > 0.5 && wr < 0) { wr = Math.abs(S.dp.vx || S.vel || 0) > 0.4 ? 0.4 : 1.0; RG.emit(S.px + 0.1 * S.dog.facing, w + 0.004, { n: 1, spread: 0.04, up: 0, vs: 0, grav: 0, size: 0.5, grow: 2.2, life: 1.7, alpha: 0.42, drag: 0 }); }   // rings spread from where he stands in the water (wading in to drink, he stood in a dead-still plane)
      }
      // slow rings round the stones, now and then
      rip -= dt; if (rip < 0 && S.camX > 105 && S.camX < 140) { rip = 0.9 + Math.random() * 1.4; const st = stoneSp[(Math.random() * stoneSp.length) | 0]; RG.emit(st[1] + (Math.random() - 0.5) * 0.9, ws + 0.004, { n: 1, spread: 0.05, up: 0, vs: 0, grav: 0, size: 0.3, grow: 2.6, life: 1.8, alpha: 0.18, drag: 0 }); }
    });
  }

  // ---------------- the air: dust in the beams, a dragonfly or two over the water, a butterfly at the spring
  W.particles({ n: 70, kind: 1, box: [16, 5, 6], y0: -2.5, z0: -3, vel: [0.08, 0.04], wob: [0.4, 0.25, 0.4], size: [0.012, 0.03], col: [1, 0.88, 0.7], alpha: 0.5, lit: 1, tw: 1.5, twAmt: 0.6 });
  W.particles({ n: 4, kind: 7, bits: ['xdrag'], follow: false, x0: 122, box: [22, 1.2, 3], y0: base(122) + 0.3, z0: -1.6, vel: [0.6, 0], wob: [1.8, 0.25, 1.4], size: [0.16, 0.2], alpha: 1, col: [1, 1, 1] });
  W.particles({ n: 3, kind: 7, bits: ['xbf1', 'xbf2'], follow: false, x0: 170, box: [18, 1.5, 3], y0: base(170) + 0.6, z0: -1.4, vel: [0.3, 0], wob: [1.4, 0.4, 0.8], size: [0.12, 0.16], alpha: 1, col: [1, 1, 1] });
  W.particles({ n: 10, kind: 6, bits: ['xseed'], follow: false, x0: 90, box: [120, 2.5, 4], y0: -2.2, z0: -1.5, vel: [0.25, 0.02], wob: [0.6, 0.3, 0.5], size: [0.05, 0.07], alpha: 0.9, col: [1, 1, 1] });
}
