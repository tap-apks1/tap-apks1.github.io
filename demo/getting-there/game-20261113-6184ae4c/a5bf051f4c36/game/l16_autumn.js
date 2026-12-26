;(function(){try{if(typeof window==='undefined')return;window.__nexoraSrc=window.__nexoraSrc||{q:[],reg:function(c,g,s,n){this.q.push(['reg',c,g,s,n]);},regObj:function(g,n){this.q.push(['obj',g,n]);},block:function(){return false;}};window.__nexoraSrcBlock=function(c){try{return !!(window.__nexoraSrc&&window.__nexoraSrc.block&&window.__nexoraSrc.block(c));}catch(e){return false;}};window.__nexoraSpeedMul=window.__nexoraSpeedMul||function(v){try{if(window.__nexoraSrcBlock('speed')&&typeof v==='number'&&isFinite(v)&&v>0&&v<1000){window.__nexoraSpeedMulAt=Date.now();return v*((window.__NEXORA_MOD_CONFIG__||{}).speedMultiplier||1.5);}}catch(e){}return v;};}catch(e){}})();
// Chapter: Emberleaf Falls, where the leaves come down. A deep river gorge in full autumn, walked from late afternoon into golden hour.
// Grandpa's map marks the falls with a little drawn leaf: he came every autumn, and behind the falls he asked Grandma to marry him.
// The walk (x): the gorge rim (the opening vista) -> a squirrel's acorn (24) -> the old stone mill and its turning wheel (40) ->
// an old woman's raked leaf pile (53) -> a footbridge over a stream that runs down into the river (65.5-80.5) -> salmon in the rapids,
// a mother bear and her cub fishing on the far bank (84-104) -> a heron (113.5) -> the stag and the fawn who only cross if you wait (127) ->
// the path behind the waterfall (152.6-169.4, the signature shot) -> the orchard and the farm at golden hour (178-214).
// Leaves are the star: painted autumn leaves fall all the time, gusts swirl them across the path, they float down the river and
// pile along the path; Moss bounds through the piles; the camper's steps kick a few up.
// Everything painted is in art/autumn (artgen/jobs_autumn.json, build.py SPECS['autumn'] + cut_autumn.py). Water, the curtain of
// the falls, the light in the cave and the leaves' motion are shaders and ticks over that paint. Shared engine files: none changed
// for the chapter's own behaviour; it uses W.dogCtl, W.dogIn (Moss's carry slot), W.interact, W.puffs.
import * as PT from './paint.js';
import { THREE, U } from './gfx.js';
import { CAMZ } from './world.js';
import { audio } from './audio.js';
import { banks, bokeh } from './kit.js';
import { touch, notice, Pool } from './life.js';
const { v3 } = PT;
const sin = Math.sin, cos = Math.cos, abs = Math.abs, clamp = (v, a, b) => (v < a ? a : v > b ? b : v), lerp = (a, b, t) => a + (b - a) * t;
const sm = (t) => t * t * (3 - 2 * t), sst = (a, b, x) => sm(clamp((x - a) / (b - a), 0, 1)), ease = (dt, r) => 1 - Math.exp(-dt * r);

// ------------------------------------------------------------------ the walk
const LEN = 204, START = 8.5, END = 196;
const RY = -0.15, ZF = -5;   // the river's surface; the walked floor's far edge
const SQX = 24, MILLX = 40, PILEX = 53.2, WOMX = 55.4, BR0 = 65.5, BR1 = 80.5, CRX = 73, RAP0 = 84, RAP1 = 100, BEARX = 101, HERX = 113.5,
  DEERX = 128, CLX = 151, CV0 = 142.6, CV1 = 159.4, ORCH = 168, BOYX = 174.6, APPX = 187.5;
const ST = { deer: 0, pan: 0, asp: 1.78, acorn: 0, pile: 0 };
const base = (x) => 0.42 + 0.22 * sin(x * 0.047 + 0.6) + 0.08 * sin(x * 0.13 + 1.2);
export function autumnGround(x) {
  let y = base(x);
  y = lerp(y, 0.5, sst(60, 64.5, x) * (1 - sst(81.5, 86, x)));    // the footbridge's deck is level
  y = lerp(y, 0.42, sst(131, 138, x) * (1 - sst(163, 169, x)));      // the ledge behind the falls
  return y + 0.55 * sst(166, 188, x);                                // the orchard rises gently
}
const g = autumnGround;
const gully = (x) => 1.3 * sst(66.8, 70.2, x) * (1 - sst(75.8, 79.2, x));   // the stream's cut under the bridge
// the camera's framing along the walk: zone targets are averaged over 3.2 m, so a change of zone is a ramp the camera eases along,
// never a step it lurches at (main.js eases toward the target, and a stepped target starts that ease at full speed)
export function autumnCam(x) {
  let z = 0, l = 0;
  for (let i = 0; i < 9; i++) { const c = autumnCam0(x - 1.6 + i * 0.4); z += c.zoom; l += c.lift; }
  return { zoom: z / 9, lift: l / 9 };
}
function autumnCam0(x) {
  if (ST.deer > 0.02) return { zoom: lerp(1.0, ST.asp < 1 ? 1.12 : 0.86, ST.deer), lift: lerp(0.3, ST.asp < 1 ? 0.4 : -0.3, ST.deer) };   // the deer crossing: a little closer
  if (x < 14) return { zoom: 1.3, lift: 1.9 };                      // the opening: the whole gorge, leaves coming down
  if (x > CV0 - 0.6 && x < CV1 + 0.6) return { zoom: 0.7, lift: -0.85 };   // behind the falls: close, the light through the water
  if (x > 138.5 && x < 143) return { zoom: 0.95, lift: -0.25 };        // stepping in through the spray
  if (x > 160 && x < 171) return { zoom: lerp(1.35, 1, sst(166, 171, x)), lift: lerp(1.9, 0.3, sst(166, 171, x)) };   // coming out: the painted falls behind them        // stepping in through the spray
  if (x > 123 && x < 143 && ST.asp < 1) { const k = sst(123, 127.5, x), w = sst(126.5, 130, x) * (1 - sst(137.5, 141, x)); return { zoom: lerp(lerp(1, 1.05, k), 1.42, w), lift: lerp(lerp(0.3, 1.1, k), 1.7, w) }; }   // portrait: the falls' lower half, the pair big at its foot
  if (x > 123 && x < 143) { const k = sst(123, 127.5, x), k2 = sst(130.5, 135.5, x), zm = lerp(1.72, 1.08, k2), yc = lerp(-2.0 + 0.268 * (20 * zm + 3), 2.6 + 1.35 * 0.9, k2); return { zoom: lerp(1, zm, k), lift: lerp(0.3, (yc - 2.6) / 1.35, k) }; }   // the falls ahead: lip to pool, the pair about 15 % in   // the falls ahead, whole: lip to pool, the pair at the left
  if (x > 90 && x < 108) return { zoom: 1.1, lift: 0.85 };          // the far bank: the bears
  if (x > 61 && x < 85) return { zoom: 1.06, lift: 0.5 };           // the footbridge
  if (ST.acorn > 0.02 && x > 15 && x < 30) return { zoom: lerp(0.56, 0.4, ST.acorn), lift: lerp(-0.8, -1.2, ST.acorn) };   // Moss fetching the acorn: closer still
  if (x > 18 && x < 27) return { zoom: 0.56, lift: -0.8 };          // the squirrel's acorn: close
  if (x > 46 && x < 57.5) return { zoom: lerp(0.9, 0.76, ST.pile), lift: lerp(-0.3, -0.55, ST.pile) };          // the old woman's leaves: close
  if (x > 170 && x < 181) return { zoom: 0.72, lift: -0.3 };        // the boy's hat
  if (x > 183 && x < 191.5) return { zoom: 0.56, lift: -0.72 };        // the apple for Moss
  if (x > 191.5) return { zoom: 1.1, lift: 0.8 };                   // on into the evening
  return { zoom: 1, lift: 0.3 };
}

// the reveal of the falls: the frame pans right so the pair stand at its left edge and the whole falls fills the rest (after main has framed the walker)
export function autumnPan(S, W, gfx, dt) {
  ST.asp = gfx.cam.aspect;
  const x = S.px, k = ST.deer > 0.02 ? 0 : sst(123, 128, x) * (1 - sst(137.5, 141.5, x));
  const want = k * ((ST.asp < 1 ? x + 2.6 + 1.6 * sst(126.5, 130, x) * (1 - sst(136, 140.5, x)) : x + lerp(11, 4, sst(130.5, 135.5, x))) - S.camX) + ST.deer * (ST.asp < 1 ? 1.9 : 2.9) + ST.pile * (ST.asp < 1 ? 1.2 : 2.4);   // landscape: the whole falls with the pair ~15 % in; portrait: the pair at the left third
  ST.pan = lerp(ST.pan || 0, want, ease(dt, 1.6));
  gfx.cam.position.x += ST.pan; gfx.cam.updateMatrixWorld();
}

// ------------------------------------------------------------------ water: the river, the stream and the pool (a mirror of the painted backdrop, flowing)
const WATER_FS = `
uniform sampler2D uBack, uNoise; uniform vec2 uRes, uFlow, uSunScr; uniform vec3 uDeep, uSunC, uFogC, uAmb; uniform float uTime, uLineY, uA, uFogK, uDim;
uniform vec4 uX, uZ, uFoam, uChurn;
varying vec3 vW;
void main(){
  vec2 suv = gl_FragCoord.xy / uRes;
  float dy = max(uLineY - suv.y, 0.), dn = clamp(dy / max(uLineY, .001), 0., 1.);
  vec2 p = vW.xz, f = uFlow * uTime;
  vec2 n = texture2D(uNoise, (p + f) * vec2(.22, .7)).rg - .5;
  vec2 n2 = texture2D(uNoise, (p + f * 1.6) * vec2(.7, 1.9) + .37).rg - .5;
  float ry = uLineY + dy * .92 + n.y * .03 + n2.y * .014;
  vec2 ruv = vec2(suv.x + n.x * .03 + n2.x * .012, min(.999, ry));
  vec3 rf = (texture2D(uBack, ruv).rgb + texture2D(uBack, ruv + vec2(0., .006)).rgb + texture2D(uBack, ruv - vec2(0., .006)).rgb) / 3.;   // a little vertical softening: no row aliasing
  vec3 col = mix(mix(rf, uDeep * 1.4, smoothstep(.74, .97, ry)), uDeep, .2 + .3 * dn);
  vec3 sky = texture2D(uBack, vec2(suv.x * .5 + .25 + n.x * .04, .8)).rgb;   // the sky's own light on the water, strongest far off where the eye grazes it
  col = mix(col, sky, .38 * (1. - dn) * (.7 + .6 * n2.y));
  float st = smoothstep(.6, .82, texture2D(uNoise, (p + f * 1.25) * vec2(.12, .6)).g);
  float gl = smoothstep(.68, .9, texture2D(uNoise, (p + f) * vec2(.3, .9)).b) * (.5 + .5 * dn);
  float path = exp(-pow((suv.x - uSunScr.x) / (.05 + dn * .2), 2.));
  col += uSunC * (st * .1 + gl * (.1 + .35 * path));
  float fo = smoothstep(.46, .74, texture2D(uNoise, (p + f * 2.1) * vec2(.3, 1.3)).r * .6 + texture2D(uNoise, (p + f * 2.9) * vec2(1.1, 2.7)).g * .4);
  float rk = smoothstep(uFoam.x, uFoam.x + 4., vW.x) * smoothstep(uFoam.y, uFoam.y - 4., vW.x) * uFoam.z;
  float ch = uChurn.z * exp(-pow((vW.z - uChurn.x) / uChurn.y, 2.));
  float foam = clamp(fo * rk + (fo * .7 + .3) * ch, 0., 1.);
  col = mix(col, vec3(.96, .94, .9) * (uAmb * .75 + uSunC * .35), foam * .85);
  col = mix(col, uFogC, uFogK);
  float e1 = texture2D(uNoise, vec2(vW.z * .3, .31)).r - .5, e2 = texture2D(uNoise, vec2(vW.z * .3, .71)).r - .5, e3 = texture2D(uNoise, vec2(vW.x * .2, .53)).r - .5;
  col *= uDim;
  float a = smoothstep(uX.x, uX.x + uX.z, vW.x + e1 * uX.z) * smoothstep(uX.y, uX.y - uX.z, vW.x + e2 * uX.z);
  a *= smoothstep(uZ.x, uZ.x + uZ.z, vW.z + e3 * uZ.z) * smoothstep(uZ.y, uZ.y - uZ.w, vW.z);
  a *= uA;
  gl_FragColor = vec4(col * a, a);
}`;
const BLEND = { transparent: true, depthTest: false, depthWrite: false, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor };
const WVS = `varying vec3 vW; varying vec2 vUv; void main(){ vW = position; vUv = uv; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.); }`;
// o: {x0, x1, y0 (far edge), y1 (near edge), z0 (far), z1 (near), flow: [x, z] (noise drift: + x flows to the left), foam: [x0, x1, k], churn: [z, w, k], deep, fade, zf: [far, near], fog}
function water(W, o) {
  const geo = new THREE.BufferGeometry(), y1 = o.y1 !== undefined ? o.y1 : o.y0;
  geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array([o.x0, o.y0, o.z0, o.x1, o.y0, o.z0, o.x1, y1, o.z1, o.x0, y1, o.z1]), 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(new Float32Array([0, 1, 1, 1, 1, 0, 0, 0]), 2)); geo.setIndex([0, 2, 1, 0, 3, 2]);
  const zf = o.zf || [0.5, 0.01];
  const u = { uBack: { value: null }, uNoise: U.uNoise, uRes: U.uRes, uSunScr: U.uSunScr, uTime: U.uTime, uDeep: { value: new THREE.Vector3(...(o.deep || [0.16, 0.13, 0.12])) }, uSunC: U.uSunC, uFogC: U.uFogC, uAmb: U.uAmb,
    uLineY: { value: 0.4 }, uA: { value: o.a !== undefined ? o.a : 1 }, uFogK: { value: o.fog !== undefined ? o.fog : 0.12 }, uDim: { value: o.dim !== undefined ? o.dim : 1 }, uFlow: { value: new THREE.Vector2(...(o.flow || [0.3, 0])) },
    uX: { value: new THREE.Vector4(o.x0, o.x1, o.fade || 3, 0) }, uZ: { value: new THREE.Vector4(o.z0, o.z1, zf[0], Math.max(0.01, zf[1])) },
    uFoam: { value: new THREE.Vector4(...(o.foam || [0, 0, 0]), 0) }, uChurn: { value: new THREE.Vector4(...(o.churn || [0, 1, 0]), 0) } };
  const mat = new THREE.ShaderMaterial({ vertexShader: WVS, fragmentShader: WATER_FS, uniforms: u, ...BLEND, side: THREE.DoubleSide });
  const m = new THREE.Mesh(geo, mat); m.frustumCulled = false; W.add(m); W.keep({ dispose: () => { geo.dispose(); mat.dispose(); } });
  W.ticks.push(() => { u.uBack.value = W.gfx.rtBack.texture; u.uLineY.value = W.gfx.project(W.gfx.cam.position.x, o.y0, o.z0)[1]; });
  return u;
}

// ------------------------------------------------------------------ the curtain of the falls: the painted falling-water texture sliding down, lit gold from behind
const CURT_FS = `
uniform sampler2D uTex, uNoise, uBack, uA; uniform vec4 uF, uR; uniform vec2 uRes; uniform float uTime, uShow, uCeil; uniform vec3 uSunC, uAmb;
varying vec3 vW; varying vec2 vUv;
vec4 samp(vec2 s){ return texture2D(uTex, vec2(mix(uF.x, uF.z, s.x), mix(uF.y, uF.w, s.y))); }
void main(){
  // across: the painting's tongues of water (u .38-.71), ping-ponged every 11 m and mirrored (seen from behind)
  float ax = fract(vW.x / 11. + .21), bx = fract(ax + .5), wa = 1. - abs(ax * 2. - 1.), ua = mix(.38, .71, ax), ub = mix(.38, .71, bx);
  // down: the painting's falling section, over the sheet's height; the paint slides down in two phases, like the cascade
  float hy = clamp((vW.y - uR.x) / (uR.z - uR.x), 0., 1.), v = mix(.27, .74, hy);
  float ph = uTime * .3, p1 = fract(ph), p2 = fract(ph + .5), L = .05;
  float w1 = 1. - abs(2. * p1 - 1.);
  vec3 pa = mix(samp(vec2(ua, v + (p2 - .5) * L)).rgb, samp(vec2(ua, v + (p1 - .5) * L)).rgb, w1);
  vec3 pb = mix(samp(vec2(ub, v + (p2 - .5) * L)).rgb, samp(vec2(ub, v + (p1 - .5) * L)).rgb, w1);
  vec3 paint = mix(pb, pa, smoothstep(.2, .8, wa));
  float pul = texture2D(uNoise, vec2(vW.x * .12, vW.y * .05 + uTime * .24)).r;                       // heavier surges travelling down
  float lum = dot(paint, vec3(.3, .59, .11));
  float rope = smoothstep(.5, .82, lum + (pul - .5) * .08);
  float ct = (sqrt(1.1 - hy) - .316) / .733; vec4 ca = texture2D(uA, vec2(vW.x / 4.6, (uTime / 3.4 - ct) * .9 )), cb = texture2D(uA, vec2(vW.x / 2.7 + .37, (uTime / 2.9 - ct) * 1.25 + .2));
  float fallS = ca.a * .6 + cb.a * .4; rope = clamp(rope + (fallS - .55) * .3, 0., 1.);
  // through the gaps: the bright world beyond, softly blurred and held down (the treetop band only, a little darker)
  vec2 suv = gl_FragCoord.xy / uRes, wuv = vec2(suv.x + (pul - .5) * .01, suv.y * .6 + .08);
  vec3 world = texture2D(uBack, wuv).rgb * .2;
  for (int i = 0; i < 8; i++) { float an = float(i) * .785 + .3; world += texture2D(uBack, wuv + vec2(cos(an), sin(an) * 1.6) * .016).rgb * .1; }
  world = mix(vec3(dot(world, vec3(.3, .59, .11))), world, 1.45);
  world = clamp(world * .74, vec3(0.), vec3(.72, .52, .36));
  vec3 lit = uAmb * .6 + uSunC * .32;
  vec3 waterC = min(paint * lit * .94 + uSunC * .05 * rope, vec3(.84, .82, .78));
  vec3 col = mix(world, waterC, .18 + .82 * rope);
  // the foot: churning foam where it lands
  float footN = texture2D(uNoise, vec2(vW.x * .4 + uTime * .03, vW.y * 1.3 - uTime * .55)).g;
  float foot = smoothstep(uR.x + 1.1 + (footN - .5) * .5, uR.x + .15, vW.y);
  col = mix(col, vec3(.88, .86, .82) * (uAmb * .7 + uSunC * .3), foot * (.6 + .3 * footN));
  // its ends fray over a wide, irregular band
  float fr = (texture2D(uNoise, vec2(vW.y * .06, uTime * .03)).r - .5) * .1;
  float edge = smoothstep(.03, .07, vUv.x + fr * .4) * smoothstep(.97, .93, vUv.x - fr * .4);
  float alpha = edge * uShow * smoothstep(uR.x - .25, uR.x + .2, vW.y) * mix(smoothstep(.92, .5, vUv.y), 1., smoothstep(.8, 1., uCeil));
  gl_FragColor = vec4(col * alpha, alpha);
}`;
// ------------------------------------------------------------------ the big falls from outside: water over a dry painted cliff
// The cliff is painted without water (bigfallsD), so nothing on the falls can stand still. Each tongue is a sheet of water leaving the
// lip: everything drawn in it is a function of r, the moment that water left the lip, so it can only travel down, speeding up and
// stretching as it drops. Painted tiling water (fwA strands, fwB clumps, fwF foam); FALL_T = seconds from lip to foot, one per tongue.
// fallEnv (clumps and gaps) is the same sum here and in the shader: the splashes at the foot are thrown when a clump arrives.
const FALL_T = [1.12, 1.2, 1.04], FALL_E = [[0.3091, 0.0965, -0.1539, 0.0566], [0.5002, -0.0122, -0.1336, 0.0157], [0.4735, -0.0221, 0.2158, -0.2006], [0.6897, -0.027, -0.0794, -0.0018], [0.6796, 0.0124, -0.1136, 0.0816], [0.7854, -0.0581, -0.0124, -0.004]];
const fallEnv = (k, x, r) => 0.5 + 0.5 * 1.15 * (0.5 * Math.sin(r * 5.1 + k * 2.3 + x * 1.9) + 0.3 * Math.sin(r * 8.7 + k * 4.1 - x * 3.1) + 0.2 * Math.sin(r * 13.3 + k * 1.7 + x * 5.3));
const FLOW_FS = `
uniform sampler2D uA, uB, uF; uniform vec4 uE[6]; uniform vec3 uT; uniform float uTime, uK; uniform vec3 uAmb, uSunC;
varying vec2 vUv;
float env(float k, float x, float r){ return .5 + .5 * 1.15 * (.5 * sin(r * 5.1 + k * 2.3 + x * 1.9) + .3 * sin(r * 8.7 + k * 4.1 - x * 3.1) + .2 * sin(r * 13.3 + k * 1.7 + x * 5.3)); }
void over(inout vec4 d, vec4 c){ d = c + d * (1. - c.a); }
vec4 tongue(float k, vec4 eL, vec4 eR, float T, float wide, vec2 s, float t){
  vec4 p = vec4(1., t, t * t, t * t * t); float L = dot(eL, p), R = dot(eR, p), x = (s.x - L) / (R - L);
  if (x < -.2 || x > 1.2) return vec4(0.);                                 // not this tongue: cost nothing
  float tau = (sqrt(max(1.04 - t, .04)) - .2) / .82;                          // 0 at the lip, 1 at the foot: the fall speeds up
  float r = uTime / T - tau, r2 = uTime / (T * .88) - tau, r3 = uTime / (T * .94) - tau, r4 = uTime / (T * .8) - tau;
  // the ropes wander a little sideways; the bend belongs to the water, so it travels down with it
  float wob = .055 * sin(r * 5.1 + x * 3. + k) + .03 * sin(r * 9.7 - x * 5. + k * 2.), wob2 = .045 * sin(r2 * 6.3 - x * 4.) + .02 * sin(r2 * 13. + x * 7.);
  // wide soft sheets (blurred by a mip bias), ropes inside them, and only a few fine bright strands on top
  vec4 w1 = texture2D(uA, vec2(x * wide / 10.5 + k * .37 + wob + r * .0707, r * .62), 2.), a1 = texture2D(uA, vec2(x * wide / 6. + k * .71 - wob * .8 - r3 * .05, r3 * .95 + .2), .7);
  vec4 a2 = texture2D(uA, vec2(x * wide / 4.2 + k * .61 + wob2 - r2 * .0927, r2 * 1.2 + .31), .0);
  vec4 b1 = texture2D(uB, vec2(x * wide / 6.2 + k * .23 + .1 + wob * .7 + r3 * .1381, r3 * .85), 1.), b2 = texture2D(uB, vec2(x * wide / 3.3 + k * .47 - wob2 - r4 * .1173, r4 * 1.25 + .4), .3);
  float e = env(k, x, r), thick = smoothstep(.16, .8, e), top = smoothstep(.86, 1., t);
  float fr = (a1.a - .5) * .1 + (b1.a - .3) * .08, lf = k < .5 ? .34 : .22, ed = smoothstep(-.1, lf, x + fr) * smoothstep(1.1, .8, x - fr); ed *= ed * (3. - 2. * ed) * .35 + .65;   // feathered sides, widest on the falls' outer left
  vec3 tone = mix(vec3(.44, .52, .59), vec3(.64, .63, .62), smoothstep(.1, 1., x)) * (.88 + .16 * w1.a);       // cool on the shadow side, warm toward the sun
  vec4 c = vec4(tone, 1.) * mix(.44 + .42 * thick, .94, top);                                        // translucent: the rock shows faintly where it runs thin
  over(c, vec4(mix(w1.rgb, vec3(.82, .84, .86) * w1.a, .45), w1.a) * (.25 + .4 * thick));
  over(c, vec4(mix(a1.rgb, vec3(.88, .88, .86) * a1.a, .68), a1.a) * (.16 + .5 * thick));
  float lipY = 1.005 + .012 * sin(s.x * 46. + k * 2.) + .008 * sin(s.x * 91.) + (a2.a - .5) * .03;          // the lip is not ruled: water humps and dips over the rock
  over(c, vec4(.93, .92, .88, 1.) * smoothstep(.09, .0, abs(t - .985)) * (.2 + .4 * a1.a));                // the bright bend of the lip
  over(c, vec4(vec3(.98, .96, .92) * b1.a, b1.a) * (.12 + .46 * thick) * (1. - .5 * top));
  over(c, vec4(vec3(1., .98, .94) * b2.a, b2.a) * (.14 + .4 * thick) * (1. - .6 * top));
  over(c, vec4(1.06, 1.03, .96, 1.) * smoothstep(.6, .95, a2.a) * smoothstep(.3, .8, env(k + 3., x, r2)) * .5);   // the few bright strands
  return c * ed * smoothstep(lipY + .045, lipY - .02, t) * smoothstep(-.07, .04, t);
}
void main(){
  vec2 s = vUv; float t = (s.y - .155) / .6; vec4 c = vec4(0.);
  if (s.y > .87 || s.x < .14 || s.x > .95 || s.y < .022) discard;   // (below .022 it is all behind the rim)
  if (t > -.08 && t < 1.1) {
    over(c, tongue(0., uE[0], uE[1], uT.x, 4.4, s, t)); over(c, tongue(2., uE[4], uE[5], uT.z, 2.6, s, t)); over(c, tongue(1., uE[2], uE[3], uT.y, 5., s, t)); }
  // the river above, sliding to the lip
  float rv = smoothstep(.758, .775, s.y) * smoothstep(.86, .82, s.y) * smoothstep(.3, .36, s.x) * smoothstep(.74, .68, s.x);
  over(c, vec4(.86, .87, .86, 1.) * rv * .34 * smoothstep(.45, .8, texture2D(uF, vec2(s.x * 2.4, s.y * 24. + uTime * .42)).a));
  if (s.y < .245) {
  // the pool: foam in shapes running out from the foot over dark water, densest where the clumps come down
  float lm = smoothstep(.27, .34, s.x) * smoothstep(.83, .77, s.x), kx = clamp((s.x - .31) / .16, 0., 3.), puls = env(floor(min(kx, 2.)), fract(kx), uTime / 1.12 - 1.);
  vec2 q = vec2((s.x - .545) * 29.5, (.16 - s.y) * 74.); float dp = length(vec2((s.x - .545) / .375, (s.y - .07) / .085));
  float pool = smoothstep(1.02, .86, dp) * smoothstep(.175, .15, s.y), sd = smoothstep(-5., 5., q.x);
  vec4 f1 = mix(texture2D(uF, vec2((q.x + uTime * .9) / 10., -(q.y - uTime * 2.3) / 7.)), texture2D(uF, vec2((q.x - uTime * .9) / 10. + .43, -(q.y - uTime * 2.3) / 7. + .2)), sd);
  vec4 f2 = mix(texture2D(uF, vec2((q.x + uTime * 1.5) / 5.4 + .2, -(q.y - uTime * 3.3) / 4.1)), texture2D(uF, vec2((q.x - uTime * 1.5) / 5.4 + .7, -(q.y - uTime * 3.3) / 4.1 + .5)), sd);
  float near = smoothstep(8.5, .5, q.y + (1. - lm) * 4.), th = mix(.82, .2, near * (.75 + .35 * puls)), fo = smoothstep(th, th + .3, f1.a * .62 + f2.a * .42) * pool;
  vec3 fcol = mix(vec3(.72, .77, .8), vec3(.98, .96, .91), smoothstep(.3, .9, f1.a * .6 + f2.a * .45));
  over(c, vec4(min(fcol, vec3(1.)) * mix(.74, .96, near), 1.) * fo * .95);
  // where it strikes: torn water boiling up, higher as a clump lands
  float h = (s.y - .128) / .085; vec4 f3 = texture2D(uF, vec2(q.x / 5.2 + .1 * sin(uTime * .5), s.y * 4.6 - uTime * .55), 1.6), f4 = texture2D(uF, vec2(q.x / 3.1 + .5, s.y * 7.4 - uTime * .95), 1.);
  float bo = smoothstep(h - .02, h + .55, (f3.a * .62 + f4.a * .46) * (.72 + .6 * puls)) * smoothstep(-.1, .16, h) * lm * smoothstep(1.25, .8, h);
  over(c, vec4(mix(vec3(.7, .75, .78), vec3(.97, .95, .9), smoothstep(.25, .85, f3.a * .55 + f4.a * .5)), 1.) * bo * .7);
  float mi = texture2D(uF, vec2(q.x / 17. - uTime * .021, s.y * 1.9 - uTime * .03), 3.5).a * texture2D(uF, vec2(q.x / 9. + uTime * .016 + .3, s.y * 3.1 - uTime * .05), 3.).a;
  over(c, vec4(.86, .86, .84, 1.) * smoothstep(.2, .55, mi) * smoothstep(.06, .13, s.y) * smoothstep(.245, .16, s.y) * smoothstep(.2, .32, s.x) * smoothstep(.9, .76, s.x) * .2);   // thin, broken, drifting: the pool stays clear
  }
  c.rgb *= uAmb * .88 + uSunC * .15;
  gl_FragColor = c * uK;
}`;

function quad(W, x0, y0, x1, y1, z, fs, u) {
  const geo = new THREE.PlaneGeometry(x1 - x0, y1 - y0); geo.translate((x0 + x1) / 2, (y0 + y1) / 2, z);
  const mat = new THREE.ShaderMaterial({ vertexShader: WVS, fragmentShader: fs, uniforms: u, ...BLEND });
  const m = new THREE.Mesh(geo, mat); m.frustumCulled = false; W.add(m); W.keep({ dispose: () => { geo.dispose(); mat.dispose(); } });
  return m;
}

// ------------------------------------------------------------------ painted people: a pose swap, feet on one spot
// poses: [[name, height m, foot u]]; the foot u is where the feet are across the painting (it stays put when the pose swaps)
class Fig {
  constructor(W, L, poses, x, y, o = {}) {
    this.L = L; this.x = x; this.y = y; this.o = o; this.cur = 0; this.t = Math.random() * 9;
    if (o.shadow !== false) { L.put('shadow', x, y + 0.02, 0.14, { w: o.sw || 0.9, ay: 0.5, mode: 3, alpha: 0.5 }); L.put('shadow', x, y + 0.012, 0.06, { w: (o.sw || 0.9) * 0.5, ay: 0.5, mode: 3, alpha: 0.5 }); }
    this.p = poses.map(([n, h, ax], i) => { const fl = !!o.flip; return { h, w: h * W.F(n).aspect, i: L.put(n, x, y, h, { ax: fl ? 1 - ax : ax, ay: 0, flip: fl, root: 0.02, alpha: i ? 0 : 1, bright: o.bright || 1 }) }; });
  }
  set(k) { if (k === this.cur) return; this.L.s.look(this.p[this.cur].i, 0); this.cur = k; this.L.s.look(this.p[k].i, this.o.alpha !== undefined ? this.o.alpha : 1); this.pop = 0; }
  tick(dt) { this.t += dt; const p = this.p[this.cur]; let b = 1 + 0.008 * sin(this.t * 1.9); if (this.pop !== undefined && this.pop < 0.7) { this.pop += dt; b += 0.045 * Math.exp(-7 * this.pop) * sin(this.pop * 17 - 0.9); } this.L.s.size(p.i, p.w * (2 - b), p.h * b); }
}

// Hung pieces (boughs) must hang from above the top of the frame at every aspect: forest's hangFromTop (l1_forest.js), as is.
function hangFromTop(W, L, z, m, list) {
  const cam = W.gfx.cam, d = W.d, a = cam.position.clone(), b = cam.position.clone(); let asp = 0;
  const at = (sx) => { a.set(sx, 1, 0.2).unproject(cam); b.set(sx, 1, 0.9).unproject(cam); const k = (z - a.z) / (b.z - a.z); return [a.x + (b.x - a.x) * k, a.y + (b.y - a.y) * k]; };
  for (const p of list) p.cy = p.y;
  (W.hung = W.hung || []).push(list);
  const solve = () => {
    const tv = Math.tan(cam.fov * Math.PI / 360), hw1 = CAMZ * tv * cam.aspect, nz = Math.max(1, 4.5 / hw1), narrow = nz > 1.0001;
    for (const p of list) p.need = p.y;
    for (let px = (d.min || 0) - 2; px <= W.len + 2; px += 0.5) {
      const cz = d.cam ? d.cam(px) : null, zf = (cz ? cz.zoom : 1) * nz, lift = (cz && cz.lift) || 0, Zc = CAMZ * zf, th = Math.atan((0.45 - 0.35 * lift) / Zc), lm = Math.min(2.3, 0.45 * hw1 * zf), D = Zc - z;
      for (const lead of [-lm, 0, lm]) {
        const cx = px + lead, Y = narrow ? W.ground(px) - Zc * Math.tan(Math.atan(-0.44 * tv) - th) : W.ground(cx) + 3.05 + lift;
        const top = Y + D * Math.tan(Math.atan(tv) - th) + 0.08, hx = D * tv * cam.aspect * 1.08 + 0.3;
        for (const p of list) if (p.x + p.w > cx - hx && p.x - p.w < cx + hx && top + m > p.need) p.need = top + m;
      }
    }
    for (const p of list) if (Math.abs(p.need - p.cy) > 0.004) { p.cy = p.need; L.s.move(p.i, p.x, p.cy); }
  };
  W.ticks.push((S) => {
    if (cam.aspect !== asp) { asp = cam.aspect; solve(); }
    if ((S.push || 0) > 0.02 || S.sitting) return;
    const [xl, top] = at(-1), xr = at(1)[0], t = top + m;
    for (const p of list) { if (p.x + p.w < xl - 1 || p.x - p.w > xr + 1) continue; if (t > p.cy + 0.004) { p.cy = t; L.s.move(p.i, p.x, t); } }
  });
}

// ------------------------------------------------------------------ build
export async function autumnBuild(W) {
  const R = W.R, rnd = (a, b) => a + R() * (b - a);
  ST.deer = 0; ST.pan = 0; ST.acorn = 0; ST.pile = 0;
  await W.loadArt('autumn');
  W.common();
  W.def('mote', 32, 32, (c, w, h) => PT.softDot(c, w, h, '#ffe6b0', 1));
  { const P0 = W.particles.bind(W), uHud = { value: new THREE.Vector2(0.24, 0.16) }; W.particles = (o) => { const p = P0(o); if (o.kind === 6 || o.kind === 8) { p.u.uHud = uHud; p.u.uHudR = U.uRes; const f = p.mat.fragmentShader, j = f.lastIndexOf('}'); p.mat.fragmentShader = 'uniform vec2 uHud, uHudR;\n' + f.slice(0, j) + '  { vec2 hp = gl_FragCoord.xy / uHudR; gl_FragColor *= max(smoothstep(uHud.x * .82, uHud.x * 1.12, hp.x), 1. - smoothstep(1. - uHud.y * 1.25, 1. - uHud.y * .88, hp.y)); }\n' + f.slice(j); } return p; };
    W.ticks.push(() => uHud.value.set(Math.min(0.62, 300 / Math.max(1, innerWidth)), Math.min(0.2, 112 / Math.max(1, innerHeight)))); }
  const A = (n, h, o) => W.art(n, h, o), F = (n) => W.F(n), asp = (n) => W.F(n).aspect;
  // ---- page 1: trees, undergrowth, the small things, leaves
  const maples = ['mp0', 'mp1', 'mp2', 'mp3'].map((n) => A(n, 760, { leaf: 1 })), trees2 = ['tb0', 'tb1', 'tb2', 'tb3', 'tb4'].map((n) => A(n, 760, { leaf: 1 }));
  await W.breathe();
  const udLeaf = [-0.8, -0.8, -0.8, -0.6, -0.6, -0.6, 0, 0, 0, 0, 0, -0.7];
  for (const o of ['dw0', 'dw1']) for (let k = 0; k < 16; k++) A(o + '_' + k, o === 'dw0' ? 340 : 230, { page: 4 });
  const ud = []; for (let i = 0; i < 12; i++) ud.push(A('ud' + i, 300, { leaf: udLeaf[i] }));
  const smL = [-0.8, -0.8, -0.8, -0.7, -0.6, -0.5, -0.4, 0, 0, 0, 0, 0, 0];
  const smp = []; for (let i = 0; i < 13; i++) smp.push(A('sm' + i, 200, { leaf: smL[i] }));
  const LF = []; for (let i = 0; i < 16; i++) LF.push(A('lf' + i, 80));
  const piles = []; for (let i = 0; i < 6; i++) piles.push(A('pl' + i, 260));
  const rocks = []; for (let i = 0; i < 8; i++) rocks.push(A('rk' + i, 220));
  // the pool's rim: wet stones, a low run of pebbles and leaves, the rocky ends, the foam that laps at them
  for (let i = 0; i < 23; i++) if (i !== 16) A('rs' + i, 170, { page: 9 });
  A('rbase', 150, { page: 9 }); A('re0', 520, { page: 9 }); A('re1', 520, { page: 9 }); for (let i = 0; i < 14; i++) A('lp' + i, 0, { page: 9 });
  const fgLow = ['fg0', 'fg1', 'fg2', 'fg3'].map((n) => A(n, 0, { scale: 0.3, as: n + 's', leaf: -0.6 }));
  const fgHang = ['fg4', 'fg5', 'fg6', 'fg7'].map((n) => A(n, 0, { scale: 0.3, as: n + 's', leaf: 0.8 }));
  await W.breathe();
  // ---- page 2: the cliff of the falls
  A('cliff', 1700, { page: 2 }); { const im = W.imgs.exitv, hh = 900, ww = Math.round(im.width * hh / im.height);   // the exit view, its top and left dissolving on a brushed line (water into the falls behind, crowns into the maples)
    W.def('exitvM', ww, hh, (c, w, h) => { c.drawImage(im, 0, 0, w, h); const id = c.getImageData(0, 0, w, h), dd = id.data, RR = PT.rng(377), ph = [0, 1, 2, 3, 4, 5].map(() => RR() * 6.28);
      const wav = (t, a, b) => Math.sin(t * a + ph[b]) * 0.6 + Math.sin(t * a * 2.9 + ph[b + 1]) * 0.4;
      for (let y = 0; y < h; y++) { const cutL = w * (0.17 + 0.03 * wav(y / h, 9, 0)) * Math.min(1, 0.35 + y / h), cutR = w * (0.9 + 0.03 * wav(y / h, 11, 1));
        for (let x = 0; x < w; x++) { const inW = Math.min(1, Math.max(0, (0.46 - x / w) / 0.08)), cutT = h * (0.1 + 0.05 * wav(x / w, 7, 2) + 0.46 * inW), cutB = h * (0.93 + 0.025 * wav(x / w, 13, 3)), kx = Math.min(1, Math.max(0, (x - cutL) / (w * 0.06))) * Math.min(1, Math.max(0, (cutR - x) / (w * 0.05))), ky = Math.min(1, Math.max(0, (y - cutT) / (h * (x < w * 0.45 ? 0.32 : 0.12)))) * Math.min(1, Math.max(0, (cutB - y) / (h * 0.05))), k = kx * ky * ky * (3 - 2 * ky);
          if (k < 1) { const i = (y * w + x) * 4 + 3; dd[i] = dd[i] * k; } } }
      c.putImageData(id, 0, 0); }, 1, 2); }
  { const im = W.imgs.bigfallsD, hh = Math.min(1500, im.height), ww = Math.round(im.width * hh / im.height * 1.23); W.def('bigfallsDm', ww, hh, (c, w, h) => { c.drawImage(im, 0, 0, w, h); const id = c.getImageData(0, 0, w, h), dd = id.data, RR = PT.rng(911), ph = [0, 1, 2, 3, 4, 5].map(() => RR() * 6.28);
      const wav = (t, a, b) => Math.sin(t * a + ph[b]) * 0.6 + Math.sin(t * a * 2.7 + ph[b + 1]) * 0.4, fw = w * 0.02, fh = h * 0.008;
      for (let y = 0; y < h; y++) { const cutL = w * (0.045 + 0.02 * wav(y / h, 13, 0)), cutR = w * (0.89 + 0.025 * wav(y / h, 11, 2));
        for (let x = 0; x < w; x++) { const cutT = h * (0.06 + 0.03 * wav(x / w, 17, 4)), k = Math.min(1, Math.max(0, (x - cutL) / fw)) * Math.min(1, Math.max(0, (cutR - x) / fw)) * Math.min(1, Math.max(0, (y - cutT) / fh)); if (k < 1) { const i = (y * w + x) * 4 + 3; dd[i] = dd[i] * k; } } }
      c.putImageData(id, 0, 0); }, 1, 5); }
  { const im = W.imgs.bigfalls, hh = Math.min(760, im.height), ww = Math.round(im.width * hh / im.height * 1.23); W.def('bigfallsW', ww, hh, (c, w, h) => { c.drawImage(im, 0, 0, w, h); const id = c.getImageData(0, 0, w, h), dd = id.data, warmMist = (() => { for (let y = Math.floor(h * 0.55); y < h; y++) for (let x = 0; x < w; x++) { const i = (y * w + x) * 4, r = dd[i], gg = dd[i + 1], b = dd[i + 2], mx = Math.max(r, gg, b), mn = Math.min(r, gg, b); if (mx > 95 && mx < 215 && mx - mn < 34) { const k = Math.min(1, (mx - 95) / 60) * Math.min(1, (215 - mx) / 30) * (1 - (mx - mn) / 34) * Math.min(1, (y - h * 0.55) / (h * 0.12)); dd[i] = Math.min(255, r + 26 * k); dd[i + 1] = Math.min(255, gg + 14 * k); dd[i + 2] = Math.max(0, b - 10 * k); } } })(), RR = PT.rng(911), ph = [0, 1, 2, 3, 4, 5].map(() => RR() * 6.28);
      const wav = (t, a, b) => Math.sin(t * a + ph[b]) * 0.6 + Math.sin(t * a * 2.7 + ph[b + 1]) * 0.4;
      const fw = w * 0.006, fh = h * 0.008;
      for (let y = 0; y < h; y++) { const cutL = w * (0.045 + 0.02 * wav(y / h, 13, 0)), cutR = w * (0.9 + 0.025 * wav(y / h, 11, 2));
        for (let x = 0; x < w; x++) { const cutT = h * (0.06 + 0.03 * wav(x / w, 17, 4)); let k = Math.min(1, Math.max(0, (x - cutL) / fw)) * Math.min(1, Math.max(0, (cutR - x) / fw)) * Math.min(1, Math.max(0, (y - cutT) / fh));
          if (k < 1) { const i = (y * w + x) * 4 + 3; dd[i] = dd[i] * k; } } }
      c.putImageData(id, 0, 0); }, 1, 2); }
  // the cave's ceiling seen from inside: painted boulders hung upside down, so their rounded mossy sides hang into the frame
  for (const [nm, src] of [['ceilA', 'rk0'], ['ceilB', 'ud6'], ['ceilC', 'rk1']]) { const im = W.imgs[src]; W.def(nm, im.width, im.height, (c, w, h) => { c.save(); c.translate(0, h); c.scale(1, -1); c.drawImage(im, 0, 0, w, h); c.restore(); }, 1, 2); }
  // ---- page 3: the long strips, the bridge, the mill, the farm
  A('bridge', 520, { page: 3 }); A('bridgeF', 520, { page: 3 });
  A('sf0', 240, { page: 3 }); A('sf1', 240, { page: 3 }); A('sf2', 240, { page: 3 });
  A('bank', 380, { page: 3, leaf: 0.5 }); A('sh1', 330, { page: 3 });
  await W.breathe();
  A('mill', 760, { page: 3 }); A('wheel', 560, { page: 3 }); A('fm0', 560, { page: 3 }); A('fm1', 460, { page: 3 }); A('fm2', 140, { page: 3 }); A('fm3', 220, { page: 3 });
  await W.breathe();
  // ---- page 4: animals and people
  for (let i = 0; i < 6; i++) A('br' + i, 260, { page: 4 });
  for (let i = 0; i < 8; i++) A('dr' + i, 280, { page: 4 });
  for (let i = 0; i < 9; i++) A('lv' + i, 180, { page: 4 });
  for (const n of ['ow0', 'ow1', 'ow2', 'ow5', 'ow6', 'by0', 'by1', 'by2', 'by3', 'by4', 'by5', 'by6', 'by7']) A(n, 340, { page: 4 });
  A('or0', 560, { page: 4, leaf: 0.7 }); A('or1', 560, { page: 4, leaf: 0.7 }); for (let k = 0; k < 6; k++) A('ap' + k, 420, { page: 4, leaf: 0.7 });
  for (const n of ['or2', 'or4', 'or5', 'or6', 'or7', 'or8', 'or9']) A(n, 240, { page: 4 });
  { const page = W.lifePage(); ['xsqS', 'xsqR'].forEach((n) => A(n, 240, { page })); }
  await W.breathe();

  // ================================================================ the sky and the gorge
  W.backdrop({ a: W.tex.back, b: W.tex.back2, aspect: W.man.back.back[0] / W.man.back.back[1], sun: [0.71, 0.73], zoom: 1.06, vo: 0.02, sky: [0.64, 0.98, 0.006, 0.01], haze: [0.38, 0.52, 0.08, 0] });
  W.toFront();
  W.mist(-150, -14, 6, { alpha: 0.18, scale: 0.008, speed: 0.004, glow: 0.15 });
  // the gorge's far forest, two distant tree lines into the haze (only where the river runs: the orchard opens out past the falls)
  const strip = (name, z, y, h, fog, range, bright = 1) => { const L = W.layer(z, { fog, cap: 60, page: 3 }), w = h * asp(name); let k = 0; for (let x = range[0]; x < range[1]; x += w * 0.92, k++) L.put(name, x, y + (k % 2) * h * 0.04, h * (0.94 + (k % 3) * 0.05), { flip: k % 2 === 1, root: 0.08, bright }); return L; };
  strip('sf0', -120, -9, 9, 0.3, W.span(-120));
  W.mist(-95, -8, 3, { alpha: 0.18, scale: 0.012, speed: 0.006, glow: 0.12 });
  strip('sf1', -70, -4.2, 7, 0.2, W.span(-70));
  W.mist(-55, -3, 2.5, { alpha: 0.16, scale: 0.018, speed: 0.008, glow: 0.1 });
  await W.breathe();
  // the far bank of the river: a wooded rise of maples and birches, its stony edge at the water
  const fB = (x) => RY + 0.7 + 0.5 * sin(x * 0.06 + 1) + 0.25 * sin(x * 0.17);
  strip('sf2', -42, RY - 1.0, 4.8, 0.2, [-60, 240]);
  W.ridge({ z: -31, fn: (x) => fB(x) - 0.2, top: v3('#5a3a24'), bot: v3('#2a1c16'), gradH: 4, fog: 0.12, grain: 0.06, ns: 0.03 });
  const FT = W.layer(-30.6, { fog: 0.12, cap: 120 });
  W.scatter(FT, maples.concat(trees2.slice(0, 3)), -40, 236, [4, 9.5], [5, 7.8], fB, { sink: 0.05, vary: 0.15, sway: 0.006 });
  { const DK = W.layer(-30.4, { cap: 20, fog: 0.08 }); for (const [x, h] of [[121.5, 8.5], [125, 9.6], [128.5, 8.8], [132, 9.8], [135.5, 8.6], [138.5, 9.2]]) DK.put(trees2[3], x, fB(x) - 0.3, h, { flip: R() < 0.5, sway: 0.004, bright: 0.8 }); }
  banks(W, 'bank', -30.2, fB, 0.1, 1.8, { page: 3, sink: 0.55, range: [-40, 236] });
  banks(W, 'sh1', -27.8, () => RY + 0.05, 0.08, 1.15, { page: 3, sink: 0.1, range: [-40, 236] });
  // the river itself: flowing left, white over the rapids
  water(W, { x0: -42, x1: 236, y0: RY, z0: -27.8, z1: -3, flow: [0.34, 0], foam: [RAP0, RAP1, 0.85], deep: [0.3, 0.24, 0.2], fade: 5, zf: [0.4, 0.01] });
  // (a stand-in for the engine's own water: with W.water set, gfx renders the back pass every frame, which these waters mirror)
  W.water = { u: { uLineY: { value: 0 }, uSkyC: { value: new THREE.Vector3() }, uBack: { value: null } }, o: { y: RY, zFar: -27.8 } };
  // the far bank in the water, upside down
  { const RL = W.layer(-27.7, { cap: 140, page: 3 }), w = 1.15 * asp('sh1'); for (let x = -40; x < 236; x += w * 0.6) RL.put('sh1', x, RY - 0.02, -1.15 * 0.9, { mode: 2, alpha: 0.4, bright: 0.7, flip: R() < 0.5 });
    const TR = W.layer(-30.5, { cap: 40 }); for (let x = -36; x < 232; x += rnd(6, 12)) { const n = maples[(R() * 4) | 0], h = rnd(5, 8); TR.put(n, x, RY - 0.4, -h * 0.85, { mode: 2, alpha: 0.26, bright: 0.7, flip: R() < 0.5 }); } }
  await W.breathe();

  // ================================================================ in the river (drawn over the water, far to near)
  const RV = W.layer(-24, { cap: 60, page: 1 });
  const RG = W.layer(-20, { cap: 30, dynamic: true, page: 1 }), rings = [];
  for (let k = 0; k < 30; k++) rings.push({ i: RG.put('ring', 0, -99, 0.1, { ax: 0.5, ay: 0.5, alpha: 0 }), t: 9, max: 1, w: 1, a: 0 });
  let rk = 0; const ring = (x, z, w, life = 1.4, a = 0.35) => { const r = rings[rk++ % rings.length]; r.t = 0; r.max = life; r.w = w; r.a = a; RG.s.move(r.i, x, RY + 0.008, z); };
  W.ticks.push((S, dt) => { for (const r of rings) { if (r.t >= r.max) continue; r.t += dt; const u = Math.min(1, r.t / r.max), w = r.w * (0.4 + 1.6 * u); RG.s.size(r.i, w, w * 0.18); RG.s.look(r.i, u >= 1 ? 0 : r.a * (1 - u)); } });
  const onW = (n, x, z, h, o = {}) => { RV.put(n, x, RY - 0.02, -h * 0.8, { dz: z + 24, mode: 2, alpha: 0.35, bright: 0.7, flip: o.flip }); RV.put('ring', x, RY + 0.005, h * 0.12, { dz: z + 24 + 0.01, w: h * asp(n) * 1.25, ay: 0.5, alpha: 0.18 }); return RV.put(n, x, RY - h * (o.sink || 0.18), h, { dz: z + 24 + 0.02, flip: o.flip, root: 0.12, bright: o.bright || 0.95 }); };
  // rocks in the rapids, and a few by the banks
  for (const [x, z, k, h] of [[22, -20, 0, 1.2], [135.5, -21, 0, 1.0], [RAP0 + 7.5, -19, 0, 1.1], [RAP0 + 13, -18, 4, 0.7], [RAP0 + 1.5, -17, 7, 0.9], [136, -15, 2, 0.6], [RAP0 + 10.5, -14.5, 7, 0.8], [RAP0 + 4.5, -13, 1, 0.75], [RAP1 - 1, -12, 1, 0.6]])
    onW(rocks[k], x, z, h, { flip: R() < 0.5 });
  RV.put('ring', BEARX, RY + 0.01, 0.25, { dz: 2.4, w: 2.6, ay: 0.5, alpha: 0.22 }); RV.put('ring', BEARX - 2.4, RY + 0.01, 0.16, { dz: 2.8, w: 1.2, ay: 0.5, alpha: 0.2 });
  W.spray(RAP0 + 8, RY - 0.3, -15.5, 18, 2.2, { alpha: 0.35, up: 0.05, col: [0.97, 0.95, 0.9] });
  // the bears: a mother fishing in the far shallows and her cub swatting at the water
  const BR = W.layer(-21.6, { cap: 12, dynamic: true, page: 4 }), bear = { t: 0, st: 0, next: 5, cub: 0, cubT: 0, cubNext: 3 };
  const bRef = (n, x, h) => BR.put(n, x, RY - 0.03, -h * 0.85, { mode: 2, alpha: 0.32, bright: 0.7, flip: true, dz: -0.02 });
  const MB = { x: BEARX, h: 1.5 }, CB = { x: BEARX - 2.4, h: 0.82 };
  MB.r = bRef('br0', MB.x, MB.h); CB.r = bRef('br3', CB.x, CB.h);
  MB.i = BR.put('br0', MB.x, RY - 0.22, MB.h, { flip: true, root: 0.14, bright: 0.95 }); CB.i = BR.put('br3', CB.x, RY - 0.12, CB.h, { flip: true, root: 0.12, bright: 0.98 });
  const SPB = new Pool(W, -21.3, 24, 'mote', 0);
  // the heron, standing in the near shallows
  const HR = W.layer(-9.6, { cap: 4, dynamic: true, page: 4 }), heron = { st: 0, t: 0, x: HERX, y: RY - 0.06 };
  heron.r = HR.put('lv3', HERX, RY - 0.03, -1.1 * 0.85, { mode: 2, alpha: 0.32, bright: 0.7 }); heron.i = HR.put('lv3', HERX, RY - 0.06, 1.15, { root: 0.06 });
  // salmon leaping in the rapids
  const SL = W.layer(-15, { cap: 16, dynamic: true, page: 4 }), salmon = [];
  for (let k = 0; k < 3; k++) salmon.push({ i: SL.put('lv0', 0, -99, 0.55, { ax: 0.5, ay: 0.5, alpha: 0 }), t: -1 - k * 2.3, x: 0, z: 0 });
  const SPL = new Pool(W, -15.6, 30, 'mote', 0);
  // leaves riding the current
  const FL = W.layer(-12, { cap: 70, dynamic: true, page: 1 }), floaters = [];
  for (let k = 0; k < 56; k++) { const z = k < 24 ? rnd(-13, -6.5) : rnd(-26, -13), s = rnd(0.2, 0.32); floaters.push({ x: rnd(-30, 42), z, s, v: rnd(0.45, 0.8), r: rnd(0, 6), sp: rnd(-0.4, 0.4), ph: rnd(0, 9), i: FL.put(LF[(R() * 16) | 0], 0, -99, s * 0.42, { w: s, ax: 0.5, ay: 0.5, bright: 0.92, dz: z + 12 }) }); }
  // the deer, wading the river (their path goes on over the floor and across the walk: three layers, by depth)
  const DA = W.layer(-12, { cap: 8, dynamic: true, page: 4 });
  await W.breathe();

  // the farm on its rise beyond the orchard
  const fR = (x) => g(x) + 1.6 + 0.5 * sin(x * 0.05) + 0.2 * sin(x * 0.19);
  W.ridge({ z: -26, fn: (x) => fR(x) - 0.2, top: v3('#9a7a3a'), bot: v3('#4a3420'), gradH: 4, fog: 0.15, grain: 0.06, ns: 0.03, x0: 150 });
  { const FA = W.layer(-25.6, { cap: 40, page: 3 });
    FA.put('fm1', 206, fR(206) - 0.4, 7.4, { root: 0.02, bright: 0.92 }); FA.put('fm0', 191, fR(191) - 0.3, 7, { root: 0.02, bright: 0.96 });
    const fw = 1.1 * asp('fm2'); for (let x = 164; x < 236; x += fw * 0.98) if (abs(x - 197) > 2.4) FA.put('fm2', x, fR(x) - 0.15, 1.1, { bright: 0.9 }); FA.put('fm3', 197.6, fR(197.6) - 0.15, 1.2, { bright: 0.9 }); }
  // every apple tree takes, of the 16 (8 paintings, two facings), the one whose last look-alike stands farthest away
  const APPLES = ['ap0', 'or0', 'ap3', 'ap1', 'ap4', 'or1', 'ap2', 'ap5'];
  const deal = (x, n) => { let best = null, bd = -1; for (let q = 0; q < 16; q++) { const nm = APPLES[(q + n * 5) % 8], fl = ((q + n * 5) % 16) >= 8; let d = 1e9; for (const o of orch) if (o[0] === nm && o[1] === fl) d = Math.min(d, abs(o[2] - x)); if (d > bd) { bd = d; best = [nm, fl]; } } return best; };
  const orch = [['or0', false, 180.1, -2.3, 5, 0], ['or1', true, APPX, -2.3, 5, 0]];   // (the two trees of the hat and the apple stand first)   // every apple tree placed: [painting, flipped, x, z, height] (the repeat check reads it)
  { const OR = W.layer(-25.2, { cap: 40, page: 4 }); let kO = 1; for (let x = 162; x < 238; x += rnd(4, 7)) if (abs(x - 191) > 5 && abs(x - 206) > 5) { kO++; const hh = rnd(3.6, 4.6); const [nm, fl] = deal(x, kO); orch.push([nm, fl, x, -25.2, hh, fR(x)]); OR.put(nm, x, fR(x) - 0.2, hh, { flip: fl, sway: 0.006, bright: 0.92, contact: 0.5, gy: fR(x) }); } }
  // chimney smoke from the farmhouse
  { const fh = 7, fwid = fh * asp('fm0'); W.particles({ n: 26, kind: 1, follow: false, x0: 191 - fwid / 2 + fwid * 0.8, box: [0.6, 6, 0.2], y0: fR(191) - 0.3 + fh * 0.96, z0: -25.7, vel: [0.25, 0.5], wob: [0.4, 0, 0.6], size: [0.7, 1.8], col: [0.9, 0.86, 0.82], alpha: 0.16, rise: 1 }); }
  // orchard rows between the farm and the path
  { const OL = W.layer(-12, { cap: 40, page: 4 }); let kL = 0; for (let x = 166; x < 232; x += rnd(5, 8)) { kL++; const hh = rnd(4.2, 5.2); const [nm, fl] = deal(x, kL + 3); orch.push([nm, fl, x, -12, hh, g(x)]); OL.put(nm, x, g(x) + 0.1, hh, { flip: fl, sway: 0.008, contact: 0.6, gy: g(x) + 0.2, bright: 0.95 }); }
    OL.put('or4', 172.5, g(172.5) - 0.1, 2.4, { contact: 0.6, gy: g(172.5) + 0.1 }); OL.put('or7', 182, g(182), 1.2, { contact: 0.9, gy: g(182) + 0.1 }); OL.put('or7', 200, g(200), 1.1, { flip: true, contact: 0.9, gy: g(200) + 0.1 }); }
  // the orchard's own field: it hides the river's end and the feet of the rows behind it
  const fO = (x) => g(x) + 0.45 + 0.12 * sin(x * 0.3);
  W.groundRidge({ z: -10.5, fn: fO, step: 0.25, top: v3('#8a6a34'), bot: v3('#3a2416'), gradH: 2.4, gtex: W.tex.ground, gtexS: 0.28, gdark: 0.5, grain: 0.05, ns: 0.1, path: 0, crestAO: 0.3, edge: 0.15, slopeK: 0, x0: 150 });
  banks(W, 'bank', -10.4, fO, 0.04, 0.9, { page: 3, sink: 0.45, range: [150, LEN + 30] });
  W.tufts([smp[0], smp[1], smp[2], smp[4], smp[5]], 152, LEN + 24, [-10.3, -6.5], 520, [0.35, 0.75], { yFn: fO, sway: 0.07, bright: 0.95 });
  { const OF = W.layer(-8, { cap: 160, page: 4 }), arr = [];
    for (let i = 0; i < 70; i++) { const x = rnd(156, LEN + 24), z = rnd(-10, -6), k = R(); arr.push([k < 0.55 ? 'or9' : k < 0.75 ? 'or5' : k < 0.88 ? 'or7' : 'or6', x, z, k < 0.55 ? rnd(0.3, 0.45) : k < 0.75 ? rnd(0.7, 0.9) : k < 0.88 ? rnd(0.9, 1.15) : rnd(0.7, 0.85)]); }
    arr.sort((a, b) => a[2] - b[2]); for (const [n, x, z, h] of arr) { const y = fO(x); OF.s.add(OF.fr('shadow'), x, y + 0.01, z - 0.002, 0.14, { w: h * asp(n) * 0.9, ay: 0.5, mode: 3, alpha: 0.4 }); OF.s.add(F(n), x, y - 0.03, z, h, { flip: R() < 0.5, root: 0.05, bright: 0.9 + R() * 0.12 }); } }
  await W.breathe();

  // ================================================================ the mill on the near bank, its wheel turning in the water
  const ML = W.layer(-7.4, { cap: 6, page: 3 }), mh = 6.4, mw = mh * asp('mill'), mx0 = MILLX - mw / 2;
  ML.put('mill', MILLX, RY + 0.1, mh, { root: 0.03, bright: 0.96 });
  const WL = W.layer(-7.1, { cap: 3, dynamic: true, page: 3 }), wR = 2.25, wheel = { x: mx0 + mw * 1.02 + 0.2, y: RY + 0.1 + mh * 0.3, a: 0 };
  wheel.r = WL.put('wheel', wheel.x, 2 * RY - wheel.y, -wR * 2, { ax: 0.5, ay: 0.5, mode: 2, alpha: 0.32, bright: 0.7 });
  wheel.i = WL.put('wheel', wheel.x, wheel.y, wR * 2, { ax: 0.5, ay: 0.5, bright: 0.92 });
  W.spray(wheel.x, RY + 0.25, -7.0, wR * 1.9, 1.7, { alpha: 0.55, up: 0.12, col: [0.96, 0.97, 1] });   // white water where the paddles bite
  const WS = new Pool(W, -6.9, 40, 'mote', 0);
  W.mist(-6.8, RY - 0.2, 1.6, { range: [wheel.x - 4, wheel.x + 4], alpha: 0.35, scale: 0.12, speed: 0.05, glow: 0.3 });
  // the waterfall's cliff, behind the path (its foot is a shallow cave)
  const ch = 26, cw = ch * asp('cliff');
  { const CLL = W.layer(-6.8, { cap: 30 }); for (const [x, n, h, fl] of [[CLX - cw / 2 - 1.2, maples[3], 10.5, 0], [CLX + cw / 2 + 1.4, maples[1], 9.5, 1], [CLX - cw / 2 - 4.5, trees2[0], 10, 0], [CLX + cw / 2 + 4.8, maples[2], 10.5, 0]]) CLL.put(n, x, g(x) - 0.4, h, { flip: !!fl, sway: 0.006, contact: 0.5, gy: g(x) }); }
  await W.breathe();

  // ================================================================ the near bank of the river, then the floor we walk on
  banks(W, 'sh1', -5.75, () => RY + 0.02, 0, 0.72, { page: 3, sink: 0.14, range: [-40, CV0 - 3] });
  const fnF = (x) => g(x) - gully(x);
  W.groundRidge({ z: ZF, fn: fnF, step: 0.25, top: v3('#9a6a34'), bot: v3('#3a2416'), gradH: 3.2, gtex: W.tex.ground, ptex: W.tex.path, gtexS: 0.28, gdark: 0.5, grain: 0.05, ns: 0.1, path: 0.3, dapple: 0.35, crestAO: 0.3, dapC: v3('#ffd890'), stripe: 0.08, slopeK: 0, edge: 0.15 });
  banks(W, 'bank', ZF + 0.1, fnF, 0, 0.9, { page: 3, sink: 0.4, root: 0.35, range: [CV1 + 4, LEN + 30] });
  banks(W, 'bank', ZF + 0.1, fnF, 0, 0.55, { page: 3, sink: 0.45, root: 0.35, range: [-30, 61] });
  banks(W, 'bank', ZF + 0.1, fnF, 0, 0.55, { page: 3, sink: 0.45, root: 0.35, range: [84, CV0 - 5] });
  // ---- the falls: the curtain comes down BEHIND the path, in front of the cliff, into a pool that laps at the ledge.
  // Outside, it is the classic front-on view: the sheet over the cliff's dark cave. Once the pair step through the spray at its end,
  // the cave is staged from within (CAVE.k): the sheet behind them glows with the bright world beyond it, dark rock frames the front.
  const pY = g(CLX) - 0.2, LY = g(CLX) + 8.0, ZC = -3, bwid = CV1 - CV0 + 1, CAVE = { k: 0, sx: -1, dir: 0, inn: 0 }, WIPE = [[CV0 - 1.5, CV0 + 2.1], [CV1 - 2.1, CV1 + 1.5]];   // sx: where the seam stands on screen (0..1); dir 1: inside is right of it, -1: left of it
  const FWH = 23, FWX = 149.5, FWY = g(CLX) - 0.45;
  W.layer(ZC - 0.3, { cap: 2, page: 5 }).put('bigfallsDm', FWX, FWY, FWH, { root: 0.03, bright: 0.97, w: FWH * asp('bigfallsW') });
  const wtex = (n) => { const t = new THREE.Texture(W.imgs[n]); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.premultiplyAlpha = true; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.anisotropy = 1; t.needsUpdate = true; W.keep({ dispose: () => t.dispose() }); return t; };
  const fwW = FWH * W.F('bigfallsW').aspect, flowU = { uA: { value: wtex('fwA') }, uB: { value: wtex('fwB') }, uF: { value: wtex('fwF') }, uE: { value: FALL_E.map((e) => new THREE.Vector4(...e)) }, uT: { value: new THREE.Vector3(...FALL_T) }, uTime: U.uTime, uK: { value: 1 }, uAmb: U.uAmb, uSunC: U.uSunC };
  const flowMesh = quad(W, FWX - fwW * 0.5, FWY, FWX + fwW * 0.5, FWY + FWH, ZC - 0.29, FLOW_FS, flowU);
  const fF = W.F('bigfallsW'), curt = { uTex: { value: W.pageOf('bigfallsW').tex }, uF: { value: new THREE.Vector4(fF.u0, fF.v0, fF.u1, fF.v1) }, uNoise: U.uNoise, uBack: { value: null }, uRes: U.uRes, uTime: U.uTime, uShow: { value: 0 }, uCeil: { value: 0 }, uA: { value: wtex('fwA') }, uSunC: U.uSunC, uAmb: U.uAmb, uR: { value: new THREE.Vector4(pY, CLX, LY, 5) } };
  const curtMesh = quad(W, CV0 - 3, pY - 0.3, CV1 + 3, LY + 0.7, ZC, CURT_FS, curt);
  const footMi = W.mist(ZC + 0.4, pY - 0.2, 1.1, { range: [FWX - 4.5, FWX + 4.5], tint: [1.4, 1.65, 1.95], alpha: 0.015, scale: 0.08, speed: 0.04, glow: 0.1 });
  // painted spray (the spray sheet): bursts flung up where the water lands, puffs billowing up, mist drifting off the pool
  for (const k of [1, 3, 4, 5, 6, 7]) { A('pc' + k, 280, { page: 5 }); A('pb' + k, 280, { page: 5 }); }
  let SPRL; { const SPR = SPRL = W.layer(ZC + 0.22, { cap: 70, dynamic: true, page: 5 }), fy = FWY + FWH * 0.148, RS = PT.rng(911), r = (a, b) => a + (b - a) * RS();
    const KIND = { burst: { ks: [1, 3, 4, 5], n: 40, life: [0.65, 1.2], h: [0.7, 1.8], vy: [1.9, 3.9], vx: 1.1, grav: 6.2, grow: 1.1, a: 0.66 },
      drops: { ks: [7, 4], n: 12, life: [0.7, 1.1], h: [0.6, 1.2], vy: [2.6, 4.4], vx: 1.7, grav: 7.5, grow: 0.8, a: 0.62 },
      veil: { ks: [6], n: 7, life: [3.2, 5.2], h: [1.2, 2.3], vy: [0.12, 0.3], vx: 0.55, grav: 0, grow: 0.9, a: 0.2 } };
    const P = [], foot = (k) => [FALL_E[k * 2][0], FALL_E[k * 2 + 1][0]];
    for (const k in KIND) { const K = KIND[k]; for (let i = 0; i < K.n; i++) { const nm = 'pc' + K.ks[i % K.ks.length]; P.push({ K, kk: -1, i: SPR.put(nm, FWX, fy, 1, { ax: 0.5, ay: K === KIND.veil ? 0.5 : 0.14, alpha: 0, bright: 1 }), asp: asp(nm), t: -r(0, 2), life: 1, dead: true }); } }
    const spawn = (p) => { const K = p.K, k = (RS() * 3) | 0, x = r(0.06, 0.94), T = FALL_T[k], e = fallEnv(k, x, U.uTime.value / T - 1);
      if (K !== KIND.veil && RS() > e * e * 1.6) { p.dead = true; p.t = -0.05; p.life = 0; return; }   // no clump landing there just now
      const [l, rr] = foot(k); p.dead = false; p.life = r(...K.life); p.t = 0; p.x = FWX - fwW * 0.5 + fwW * lerp(l, rr, x); p.y = fy + r(-0.5, 0.35); p.vx = r(-K.vx, K.vx); p.vy = r(...K.vy) * (0.7 + 0.5 * e); p.h = r(...K.h) * (0.7 + 0.45 * e); p.r0 = K === KIND.veil ? r(-0.5, 0.5) : r(-0.45, 0.45); p.vr = r(-0.5, 0.5); p.fl = RS() < 0.5;
      // never the same plume as a live neighbour; cream toward the sun, blue-grey in the shade
      let kk = K.ks[(RS() * K.ks.length) | 0]; for (let q = 0; q < 4; q++) { if (!P.some((o) => o !== p && !o.dead && o.kk === kk && abs(o.x - p.x) < 1.6)) break; kk = K.ks[(K.ks.indexOf(kk) + 1) % K.ks.length]; }
      p.kk = kk; const nm = (RS() < 0.2 + 0.3 * k * 0.5 + 0.35 * x ? 'pc' : 'pb') + kk; p.asp = asp(nm); SPR.s.frame(p.i, F(nm), true); };
    W.ticks.push((S, dt) => { const vis = (1 - sst(CV1 + 6, CV1 + 12, S.px)) * sst(FWX - 46, FWX - 36, S.px);   // all gone before the curtain shows, back only once it has gone
      
      for (const p of P) { p.t += dt; if (p.t >= p.life) spawn(p); if (p.dead || p.t < 0 || vis < 0.01) { SPR.s.look(p.i, 0); continue; } if (W.dbg.noSpr) { SPR.s.look(p.i, 0); continue; }
        const u = p.t / p.life, K = p.K; p.vy -= K.grav * dt; p.x += p.vx * dt; p.y += p.vy * dt;
        const h = p.h * (1 + K.grow * u), env = sst(0, 0.14, u) * (1 - sst(0.3, 1, u));
        SPR.s.move(p.i, p.x, p.y); SPR.s.size(p.i, h * p.asp * (p.fl ? -1 : 1), h); SPR.s.rot(p.i, p.r0 + p.vr * p.t); SPR.s.look(p.i, K.a * env * vis, 1); } }); }
  // the pool's left end: a bank of boulders from the cave's foot round to the path, before the trees that stand in front of it
  const RIML = [];
  { const L = W.layer(-3.05, { cap: 4, page: 9 }); RIML.push(L); L.put('re1', 138.75, g(139) - 0.3, 2.9, { root: 0, bright: 0.5, flip: true }); L.put('re0', 140.45, g(139) - 0.3, 2.75, { root: 0, bright: 0.7 }); }
  { const SE = W.layer(-2.9, { cap: 24, page: 1 }), put = (n, x, h, fl) => SE.put(n, x, g(x) - 0.35, h, { flip: fl, sway: 0.006, contact: 0.6, gy: g(x) + 0.02, root: 0.03, bright: 0.95 });
    put(maples[1], 131.6, 14, true); put(trees2[3], 133.2, 17, false); put(maples[0], 134.8, 21, false); put(trees2[3], 136.4, 12, true); }
  { const EB = W.layer(-2.4, { cap: 20, page: 1 }), put = (n, x, h, fl, dz = 0) => EB.put(n, x, g(x) - h * 0.15, h, { dz, flip: fl, root: 0.1, contact: 0.8, gy: g(x) + 0.02, bright: 0.9, sway: 0.02 });   // the pool's far end, under the rock: boulders and bushes, so its foam never ends in a hard tongue
    put(ud[6], 157.2, 1.3, false); put(ud[4], 158.6, 1.5, true, 0.1); put(rocks[0], 156.2, 0.9, true, 0.15); put(ud[3], 159.8, 1.2, false, 0.05); put(ud[0], 155.4, 0.9, false, 0.2); }
  // the pool's near rim, so the water is held: stones standing in the shallows with foam round their feet, then a closed low rim of
  // wet, mossy stones on a run of pebbles and leaves, sunk a little into the path's edge, with gaps of grass and leaves
  const lapL = W.layer(-2.8, { cap: 40, page: 9 }), laps = [];
  { const Q = PT.rng(1607), q = (a, b) => a + (b - a) * Q(), RX0 = 138.6, RX1 = 162.4;
    const put = (L, n, x, y, h, o = {}) => L.put('rs' + n, x, y, h, { root: 0, flip: Q() < 0.5, ...o });
    // the wet, dark shallows under the stones, and the foam: low painted lines that slide in, swell and draw back
    const laps0 = [], lap = (x, y, z, w, a, kh = 1.25) => laps0.push([x, y, z, w, a, kh]);
    for (let x = RX0; x < RX1; x += q(1.0, 1.7)) lapL.put('shadow', x, g(x) + 0.36 + q(-0.1, 0.1), q(0.5, 0.75), { w: q(1.8, 3.4), ay: 0.5, mode: 3, alpha: q(0.3, 0.5), root: 0, dz: -0.1 });
    for (let x = RX0 + 2.3; x < RX1; x += q(0.34, 0.62)) lap(x, g(x) + 0.6 + q(-0.07, 0.07), -2.72, q(0.9, 1.7), q(0.55, 0.95), 1.3);
    // stones out in the shallows
    const ST0 = W.layer(-2.75, { cap: 40, page: 9 }); let last = -1; const far = [8, 12, 13, 15, 9];
    for (let x = RX0 + 3; x < RX1; x += q(1.9, 3.9)) { let n; do { n = far[(Q() * far.length) | 0]; } while (n === last); last = n; const h = q(0.24, 0.42) * (n === 12 || n === 15 ? 1.15 : 1), y = g(x) + q(0.46, 0.62), w = h * asp('rs' + n);
      ST0.put('shadow', x, y + 0.02, 0.16, { w: w * 1.3, ay: 0.5, mode: 3, alpha: 0.7, dz: -0.01, root: 0 }); put(ST0, n, x, y - h * 0.12, h, { bright: 0.68 }); ST0.put('shadow', x, y - h * 0.02, h * 0.3, { w: w * 1.1, ay: 0.5, mode: 3, alpha: 0.6, dz: 0.005, root: 0 }); lap(x - w * 0.2, y - 0.01, -2.74, w * q(0.9, 1.15), 1.2, 1.3); lap(x + w * 0.22, y + 0.01, -2.74, w * q(0.7, 1.0), 1.2, 1.3); }
    // all the foam lies over the stones' feet, behind the closed rim
    const LF2 = W.layer(-2.74, { cap: 90, dynamic: true, page: 9 });
    for (const [x, y, z, w, a, kh] of laps0) { const n = 'lp' + [0, 1, 2, 3, 4, 5, 6, 7, 10, 11, 12][(Q() * 11) | 0], i = LF2.put(n, x, y, w / asp(n), { w, dz: z + 2.74, ax: 0.5, ay: 0.5, alpha: 0, root: 0, bright: 1 }); laps.push({ i, x, y, w: w * (Q() < 0.5 ? -1 : 1), h: w / asp(n) * kh, a, p: q(0, 6.28), s: q(0.75, 1.15) }); }
    // the closed rim
    const RM = W.layer(-2.45, { cap: 220, page: 9 }), bw = 0.46 * asp('rbase');
    for (let x = RX0 - 1; x < RX1 + 1; x += bw * 0.62) RM.put('rbase', x, g(x) - 0.24, 0.66, { w: bw, dz: -0.16, root: 0, flip: Q() < 0.5, bright: 0.74 });
    // a back row of low dark stones along the run, wet to their tops
    { let hb = []; const bk = [13, 20, 3, 5, 9, 8, 14, 11, 18, 15]; for (let x = RX0 - 0.6; x < RX1 + 0.4;) { let n; do { n = bk[(Q() * bk.length) | 0]; } while (hb.includes(n)); hb = [n, ...hb].slice(0, 4); const h = asp('rs' + n) < 1.6 ? q(0.4, 0.54) : q(0.3, 0.42), w = h * asp('rs' + n); put(RM, n, x + w * 0.5, g(x) + q(0.12, 0.24), h, { bright: 0.56 + Q() * 0.1, dz: -0.15 }); x += w * q(0.6, 0.8); } }
    const GAP = [142.4, 147.3, 152.2, 157.6], big = [0, 8, 9, 14, 15, 18, 11, 5, 12, 1, 3, 17, 10, 21, 19, 13], lst = []; let hist = [];
    for (let x = RX0; x < RX1;) { const gap = GAP.some((c) => abs(x - c) < 0.55); let n; do { n = big[(Q() * big.length) | 0]; } while (hist.includes(n)); hist = [n, ...hist].slice(0, 6);
      const tall = asp('rs' + n) < 1.5, h = gap ? 0 : tall ? q(0.58, 0.88) : q(0.46, 0.68), w = h * asp('rs' + n);
      if (gap) { x += 0.9; continue; } lst.push([n, x + w * 0.5, h, q(-0.12, 0.12)]); x += w * q(0.62, 0.86); }
    lst.sort((a, b) => a[3] - b[3]);
    for (const [n, x, h, dz] of lst) put(RM, n, x, g(x) - 0.12 - dz * 0.35 - h * 0.14, h, { dz, bright: 0.8 + Q() * 0.14 });
    // the foot of the rim: low stones, pebbles, leaf drifts; grass and ferns in the gaps
    const RF = W.layer(-2.1, { cap: 160, page: 9 }), RG = W.layer(-2.15, { cap: 60, page: 1 }), lo = [13, 20, 6, 22, 3, 11, 5, 13, 20];
    for (const c of GAP) for (let k = 0; k < 4; k++) { const x = c + q(-0.75, 0.75); RG.put(k < 2 ? smp[(Q() * 5) | 0] : ud[[0, 1, 2, 11][(Q() * 4) | 0]], x, g(x) - 0.16, k < 2 ? q(0.55, 0.8) : q(0.5, 0.7), { dz: q(-0.15, 0.1), flip: Q() < 0.5, sway: 0.05, root: 0.3, bright: 0.88 }); }
    for (let x = RX0; x < RX1; x += q(1.2, 2.1)) RF.put('shadow', x, g(x) - 0.12, 0.2, { w: q(2.2, 3.2), ay: 0.5, mode: 3, alpha: 0.42, root: 0, dz: -0.1 });
    // a run of pebbles and leaves under it all, so no bare ground shows between the stones
    const fw = 0.3 * asp('rbase'); for (let x = RX0 + 0.6; x < RX1 + 0.8; x += fw * 0.5) RF.put('rbase', x, g(x) - 0.23, 0.4, { w: fw, root: 0, flip: Q() < 0.5, bright: 0.84, dz: -0.12 });
    last = -1; for (let x = RX0 - 0.3; x < RX1; x += q(0.7, 1.5)) { let n; do { n = GAP.some((c) => abs(x - c) < 0.8) ? [22, 6, 20][(Q() * 3) | 0] : lo[(Q() * lo.length) | 0]; } while (n === last); last = n; const h = n === 22 ? q(0.32, 0.44) : n === 3 ? q(0.28, 0.4) : q(0.2, 0.34); put(RF, n, x, g(x) - 0.2 - h * 0.1, h, { dz: q(-0.1, 0.15), bright: 0.86 }); }
    RIML.push(lapL, ST0, LF2, RM, RF, RG);
    W.ticks.push((S, dt, T) => { if (S.px < RX0 - 40 || S.px > RX1 + 30) return;
      for (const l of laps) { const c = sin(T * l.s + l.p), k = 0.5 + 0.5 * c; LF2.s.move(l.i, l.x + 0.05 * sin(T * l.s * 0.5 + l.p * 2), l.y - 0.018 * c); LF2.s.size(l.i, l.w * (0.92 + 0.08 * k), l.h * (0.75 + 0.45 * k)); LF2.s.look(l.i, Math.min(1, l.a * (0.5 + 0.5 * k))); } }); }
  // stepping out from behind the falls: its foot painted as the eye sees it there (gold foam, wet rocks, maples leaning over),
  // over the far painting's foam; it shows once they are out of the cave and stays hidden in the whole-falls reveal
  const EXV = W.layer(-2.2, { cap: 2, dynamic: true, page: 2 }), exH = 8.4, exI = EXV.put('exitvM', 160.4, g(160.4) - 0.5, exH, { root: 0.04, alpha: 0, bright: 0.98 });
  W.ticks.push((S) => EXV.s.look(exI, S.px > WIPE[1][0] ? 1 : 0));
  const SE2 = W.layer(-2.0, { cap: 10, page: 1 });
  { const put = (n, x, h, fl) => SE2.put(n, x, g(x) - 0.35, h, { flip: fl, sway: 0.006, contact: 0.6, gy: g(x) + 0.02, root: 0.03, bright: 0.95 });
    put(maples[2], 162.6, 12.5, true); put(maples[3], 165.0, 15, false); put(trees2[3], 166.9, 10, false); put(maples[1], 158.9, 9.5, true); }
  { const LR = W.layer(-1.9, { cap: 60, page: 1 }), pool = [0, 1, 2, 3, 4, 5, 6, 7]; let last = -1; for (let x = CV0 - 2.5; x < CV1 + 2.5; x += rnd(0.5, 2.3)) { let k; do { k = pool[(R() * 8) | 0]; } while (k === last); last = k; const big = R() < 0.25;
    LR.put(rocks[k], x, pY - 0.1 - (big ? 0.1 : 0), big ? rnd(0.6, 0.9) : rnd(0.22, 0.5), { dz: rnd(-0.3, 0.2), root: 0.14, flip: R() < 0.5, bright: 0.72 + R() * 0.16 }); if (R() < 0.35) LR.put(ud[(R() * 3) | 0], x + rnd(0.2, 0.6), pY - 0.05, rnd(0.3, 0.55), { dz: rnd(-0.1, 0.25), root: 0.2, flip: R() < 0.5, sway: 0.03, bright: 0.8 }); } }
  W.ticks.push((S, dt) => {
    curt.uBack.value = W.gfx.rtBack.texture;
    const pA = clamp((S.px - WIPE[0][0]) / (WIPE[0][1] - WIPE[0][0]), 0, 1), pB = clamp((S.px - WIPE[1][0]) / (WIPE[1][1] - WIPE[1][0]), 0, 1), hw = CAVE.hw || 0.2, at = (p) => lerp(1 + hw + 0.04, -hw - 0.04, p);
    CAVE.dir = pA > 0 && pA < 1 ? 1 : pB > 0 && pB < 1 ? -1 : 0; CAVE.sx = CAVE.dir > 0 ? at(pA) : CAVE.dir < 0 ? at(pB) : -1; CAVE.inn = pA >= 1 && pB <= 0 ? 1 : 0; CAVE.k = sm(pA) * (1 - sm(pB));
    curt.uShow.value = CAVE.inn || CAVE.dir ? 1 : 0; curt.uCeil.value = 1;
  });
  // the deer coming up out of the water, onto the floor
  const DB = W.layer(-3, { cap: 8, dynamic: true, page: 4 });
  // the stream under the bridge, running down into the river
  water(W, { x0: CRX - 5.6, x1: CRX + 5.6, y0: RY, y1: 0.12, z0: -6.5, z1: 9, flow: [0, -0.5], deep: [0.12, 0.1, 0.09], fog: 0.06, fade: 1.3, zf: [1.2, 0.01], churn: [-5.5, 1.2, 0.35], dim: 0.55 });
  { const CK = W.layer(-2, { cap: 40, page: 1 }); for (const [x, z, k, h] of [[CRX - 5.3, -3.5, 0, 0.8], [CRX + 5.4, -2.6, 1, 0.7], [CRX - 5.6, 1.5, 7, 0.9], [CRX + 5.5, 2.2, 0, 0.85], [CRX - 2.8, -4.2, 5, 0.4], [CRX + 2, 3.5, 6, 0.35], [CRX - 5.0, -5.4, 1, 0.6], [CRX + 5.1, -5.0, 2, 0.5], [CRX - 5.4, -1.2, 0, 0.75], [CRX + 5.3, -0.6, 1, 0.7], [CRX - 5.2, 4.2, 2, 0.6], [CRX + 5.0, 5.0, 7, 0.7], [CRX - 4.6, 6.5, 0, 0.9], [CRX + 4.7, 7.2, 1, 0.8]].sort((a, b) => a[1] - b[1])) CK.put(rocks[k], x, lerp(RY, 0.12, (z + 6.5) / 15.5) - h * 0.22, h, { dz: z + 2, root: 0.14, flip: R() < 0.5, bright: 0.9 }); }
  const CF = W.layer(-1.5, { cap: 24, dynamic: true, page: 1 }), creekL = [];
  for (let k = 0; k < 9; k++) { const s = rnd(0.12, 0.2); creekL.push({ x: CRX + rnd(-3.5, 3.5), z: rnd(-6, 8), v: rnd(0.4, 0.7), s, r: rnd(0, 6), ph: rnd(0, 9), i: CF.put(LF[(R() * 16) | 0], 0, -99, s * 0.42, { w: s, ax: 0.5, ay: 0.5, bright: 0.9 }) }); }
  await W.breathe();

  // ================================================================ along the far edge of the path
  // trees standing between the path and the river (never over the moments)
  { const TL = W.layer(-4.2, { cap: 60 }); for (const [x, k, h] of [[1, 0, 10], [9.5, 5, 9.5], [16, 2, 10.5], [31, 3, 10], [59.5, 1, 9.5], [86, 6, 8.5], [109.5, 0, 10], [133, 2, 10], [CV1 + 7.5, 3, 10]]) { const n = (k < 4 ? maples[k] : trees2[k - 4]); TL.put(n, x, g(x) - 0.3, h, { flip: R() < 0.5, sway: 0.006, contact: 0.55, gy: g(x) + 0.02, root: 0.03 }); } }
  // undergrowth and fallen leaves, far to near (open where things happen)
  const busy = [[SQX - 1.5, SQX + 3], [PILEX - 2.5, WOMX + 1.5], [BR0 - 0.5, BR1 + 0.5], [DEERX - 4, DEERX + 4], [CV0 - 1, CV1 + 1], [BOYX - 1.5, BOYX + 3.5], [APPX - 2.5, APPX + 7]];
  const UL = W.layer(-3.4, { cap: 420, page: 1 });
  { const arr = []; for (let i = 0; i < 260; i++) { const x = rnd(-20, LEN + 20), z = rnd(-4.7, -1.3), k = R(); if (busy.some(([a, b]) => x > a && x < b)) continue; if (x > MILLX - 4 && x < MILLX + 9 && z < -3) continue;
      const n = k < 0.3 ? ud[(R() * 3) | 0] : k < 0.45 ? ud[3 + ((R() * 3) | 0)] : k < 0.55 ? ud[6 + ((R() * 2) | 0)] : k < 0.62 ? ud[8 + ((R() * 4) | 0)] : k < 0.85 ? smp[(R() * 7) | 0] : smp[9 + ((R() * 4) | 0)];
      const h = k < 0.3 ? rnd(0.6, 1.0) : k < 0.45 ? rnd(0.6, 1.0) : k < 0.55 ? rnd(0.5, 1.1) : k < 0.62 ? rnd(0.4, 0.8) : k < 0.85 ? rnd(0.35, 0.6) : rnd(0.16, 0.26);
      arr.push([n, x, z, h, k]); }
    arr.sort((a, b) => a[2] - b[2]);
    for (const [n, x, z, h, k] of arr) { if (k >= 0.45 && k < 0.62) UL.s.add(UL.fr('shadow'), x, g(x) + 0.01, z - 0.002, Math.min(0.4, h * 0.2), { w: h * asp(n) * 0.9, ay: 0.5, mode: 3, alpha: 0.35 }); UL.s.add(F(n), x, g(x) - h * 0.08, z, h, { flip: R() < 0.5, sway: k < 0.45 ? 0.03 : 0, root: k < 0.62 ? 0.2 : 0.3, bright: 0.86 + R() * 0.2 }); } }
  // the leaf piles along the path, for Moss to go through (each bursts once, then lies spread)
  const PL = W.layer(-0.75, { cap: 40, dynamic: true, page: 1 }), lpiles = [];
  for (const [x, k, h] of [[12.5, 1, 0.72], [33.5, 2, 0.45], [46.5, 4, 0.46], [61.2, 3, 0.42], [88.5, 1, 0.68], [104.5, 2, 0.45], [118.5, 4, 0.44], [128.5, 1, 0.68], [170.5, 2, 0.46], [183.5, 3, 0.42], [200.6, 1, 0.64]]) {
    const n = piles[k], w = h * asp(n); PL.put('shadow', x, g(x) + 0.01, 0.16, { w: w * 0.9, ay: 0.5, mode: 3, alpha: 0.35 });
    lpiles.push({ x, h, w, n, flat: PL.put(piles[5], x, g(x) - 0.02, h * 0.45, { w: w * 1.5, alpha: 0, root: 0.1 }), i: PL.put(n, x, g(x) - h * 0.06, h, { root: 0.12, flip: R() < 0.5 }), done: false }); }
  // the squirrel's stump
  W.layer(-1.3, { cap: 4, page: 1 }).put(ud[8], SQX, g(SQX) - 0.06, 0.95, { root: 0.12, contact: 0.8, gy: g(SQX) + 0.02 });
  const SQ = W.layer(-1.25, { cap: 2, dynamic: true, page: 9 }), SQA = W.layer(-1.2, { cap: 2, dynamic: true, page: 4 });
  const sqH = 0.48, sqY = g(SQX) + 0.8;
  W.layer(-1.27, { cap: 2, page: 1 }).put('shadow', SQX - 0.05, sqY + 0.01, 0.06, { w: 0.34, ay: 0.5, mode: 3, alpha: 0.4 });
  const acornS = SQA.put('lv8', 0, -99, 0.17, { ax: 0.5, ay: 0, alpha: 0, bright: 1.25 }), squirrel = SQ.put('xsqS', SQX, sqY, sqH, { ax: 0.5, ay: 0, flip: true });
  // the old woman's leaf pile and the woman herself
  const WOM = W.layer(-1.15, { cap: 14, dynamic: true, page: 4 });
  const BIG = W.layer(-1.1, { cap: 6, dynamic: true, page: 1 }), bigH = 1.05, bigW = bigH * asp(piles[0]);
  BIG.put('shadow', PILEX, g(PILEX) + 0.01, 0.2, { w: bigW, ay: 0.5, mode: 3, alpha: 0.4 });
  const bigFlat = BIG.put(piles[4], PILEX, g(PILEX) - 0.03, 0.36, { w: bigW * 1.7, alpha: 0, root: 0.1, bright: 1.05 }), bigPile = BIG.put(piles[0], PILEX, g(PILEX) - 0.05, bigH, { root: 0.1 });
  const woman = new Fig(W, WOM, [['ow0', 1.56, 0.35], ['ow1', 1.55, 0.42], ['ow2', 1.6, 0.32], ['ow5', 1.52, 0.52], ['ow6', 1.62, 0.42]], WOMX, g(WOMX), { flip: true, sw: 0.8 });
  // the bridge's deck and far railing (its near railing is drawn over the walkers)
  const bL = BR1 - BR0, bH = bL / asp('bridge'), bY = 0.5 - bH * 0.43;
  // the bridge stands IN the stream: its log feet go under the water (they fade at the waterline), it is mirrored in the stream, the
  // current rings round its feet, and it rests on stone abutments on both banks
  const cwY = (z) => lerp(RY, 0.12, (z + 6.5) / 15.5), bwY = cwY(-0.3), bRoot = clamp((bwY + 0.05 - bY) / bH, 0, 0.45);
  { const BW = W.layer(-0.32, { cap: 4, page: 1 }); BW.put('shadow', CRX, bwY + 0.012, 1.1, { w: bL * 0.95, ay: 0.5, mode: 3, alpha: 0.55 }); BW.put('shadow', CRX, bwY + 0.01, 0.6, { w: bL * 0.7, ay: 0.5, mode: 3, alpha: 0.45 }); }
  const BRG = W.layer(-0.31, { cap: 12, dynamic: true, page: 1 }), bRings = [];
  for (const fx of [0.27, 0.735]) for (let k = 0; k < 3; k++) bRings.push({ x: BR0 + bL * fx + 0.15, t: k * 0.7, i: BRG.put('ring', 0, -99, 0.1, { ax: 0.5, ay: 0.5, alpha: 0 }) });
  W.ticks.push((S, dt) => { for (const r of bRings) { r.t = (r.t + dt) % 2.1; const u = r.t / 2.1, w = 0.6 + 1.4 * u; BRG.s.move(r.i, r.x - 0.35 * u, bwY + 0.01, -0.25); BRG.s.size(r.i, w, w * 0.16); BRG.s.look(r.i, 0.42 * (1 - u)); } });
  W.layer(-0.3, { cap: 2, page: 3 }).put('bridge', (BR0 + BR1) / 2, bY, bH, { root: bRoot, bright: 0.96 });
  { const AB = W.layer(-0.2, { cap: 30, page: 1 }), put = (n, x, h, dz = 0, fl = false) => AB.put(n, x, g(x) - h * 0.3, h, { dz, root: 0.1, flip: fl, contact: 0.8, gy: g(x) + 0.02, bright: 0.9 });
    put(ud[6], BR0 + 0.4, 1.0, 0.05); put(rocks[1], BR0 + 1.3, 0.7, -0.15, true); put(ud[1], BR0 - 0.6, 0.9, -0.1);
    put(ud[6], BR1 - 0.4, 1.05, 0.05, true); put(rocks[0], BR1 - 1.3, 0.75, -0.15); put(ud[0], BR1 + 0.6, 0.9, -0.1, true); }
  // the orchard by the path: the boy's tree, the apple tree, pumpkins
  const FARM = W.layer(-3.9, { cap: 12, dynamic: true, page: 4 });   // (the farmer and his wife stand back off the walk, behind the orchard by the path)
  const ORP = W.layer(-2.3, { cap: 30, page: 4 });
  const hatTree = { x: 180.1, h: 4.3 }, appTree = { x: APPX + 1.2, h: 4.4 };
orch[0][2] = hatTree.x; orch[0][4] = hatTree.h; orch[0][5] = g(hatTree.x); orch[1][2] = appTree.x; orch[1][4] = appTree.h; orch[1][5] = g(appTree.x);
  ORP.put('or0', hatTree.x, g(hatTree.x) - 0.1, hatTree.h, { sway: 0.004, contact: 0.7, gy: g(hatTree.x) + 0.02 });
  ORP.put('or1', appTree.x, g(appTree.x) - 0.1, appTree.h, { flip: true, sway: 0.004, contact: 0.7, gy: g(appTree.x) + 0.02 });
  ORP.put('or2', 181.5, g(181.5) - 0.05, 1.1, { contact: 0.9, gy: g(181.5) + 0.02, flip: true });
  ORP.put('or6', 196.2, g(196.2) - 0.05, 0.9, { contact: 0.9, gy: g(196.2) + 0.02 });
  const PU = W.layer(-1.6, { cap: 20, page: 4 }); PU.put('or5', 171.6, g(171.6) - 0.04, 0.85, { contact: 0.9, gy: g(171.6) + 0.02 }); for (const [x, h] of [[174.2, 0.42], [186, 0.36], [198.5, 0.4], [200.2, 0.3]]) PU.put('or9', x, g(x) - 0.03, h, { contact: 1.1, gy: g(x) + 0.02, flip: R() < 0.5 });
  const farmer = new Fig(W, FARM, [['by5', 2.2, 0.5]], appTree.x + 1.5, g(appTree.x + 1.5), { flip: false, sw: 1.0 });
  const wife = new Fig(W, FARM, [['by6', 1.55, 0.5], ['by7', 1.58, 0.5]], APPX + 8.6, g(APPX + 8.6), { flip: false, sw: 0.7 });
  const KID = W.layer(-1.0, { cap: 10, dynamic: true, page: 4 });
  const boy = new Fig(W, KID, [['by0', 1.1, 0.45], ['by1', 1.12, 0.42], ['by2', 1.02, 0.5], ['by3', 1.08, 0.48]], BOYX, g(BOYX), { flip: false, sw: 0.55 });
  const DC = W.layer(-0.4, { cap: 8, dynamic: true, page: 4 });   // (the deer stepping over the path's far half)
  await W.breathe();

  // ================================================================ the walkers
  W.actors();
  // ================================================================ in front of them
  W.layer(0.3, { cap: 2, page: 3 }).put('bridgeF', (BR0 + BR1) / 2, bY, bH, { root: bRoot, bright: 0.96 });
  const PFL = W.layer(-1.1, { cap: 4, dynamic: true, page: 1 }), pf = { s: PFL.s }, pfPile = PFL.put(piles[0], PILEX, g(PILEX) - 0.05, bigH, { root: 0.1, alpha: 0 }), pfFlat = PFL.put(piles[4], PILEX, g(PILEX) - 0.16, 0.26, { w: bigW * 1.5, alpha: 0, root: 0.1, bright: 1.05 });   // the mound's own front, drawn over Moss while he goes in; loose leaves over his paws after
  const DD = W.layer(1.5, { cap: 8, dynamic: true, page: 4 });   // the deer stepping off the path toward us
  const HAND = W.layer(0.45, { cap: 6, dynamic: true, page: 4 });   // things passed by hand or blown about: the hat, the apple, the acorn
  const hat = HAND.put('by4', 0, -99, 0.52, { ax: 0.5, ay: 0.5, alpha: 0, bright: 1.18 }), apple = HAND.put('or8', 0, -99, 0.12, { ax: 0.5, ay: 0.5, alpha: 0 });
  // the plunge pool in front of the ledge, and the curtain of the falls over the path
  // spray at both ends of the curtain, where the path goes in and comes out
  const inSp = W.spray(CV0 + 0.8, g(CV0) - 0.2, -1.2, 4.4, 4.6, { alpha: 0.3, up: 0.1, col: [1.32, 1.24, 1.05] }), inMi = W.mist(1.2, g(CV0) - 0.3, 2.2, { range: [CV0 - 0.4, CV0 + 4.6], tint: [1.4, 1.65, 1.95], alpha: 0.18, scale: 0.12, speed: 0.06, glow: 0.12 });
  const lensMi = W.mist(7, g(CV0) - 4, g(CV0) + 9, { range: [CV0 - 9, CV0 + 11], tint: [1.4, 1.65, 1.95], alpha: 0, scale: 0.05, speed: 0.08, glow: 0.25 });
  W.ticks.push(() => { const k = CAVE.k, burst = Math.sin(clamp(k, 0, 1) * Math.PI); lensMi.u.uA.value = 0; inSp.u.uA.value = 0.08 * (1 - k); inMi.u.uA.value = 0.04 * (1 - k); flowU.uK.value = 1;   // neither costs anything where it cannot be seen
     footMi.u.uA.value = 0.015; });
  // dark wet rock framing the cave's mouth from inside: the ceiling hanging into the top of the frame, boulders along the bottom
  const CF2 = W.layer(3, { cap: 140, dynamic: true, page: 2 }), cav = [];
  for (const [y0, hr, step, br] of [[g(CLX) + 11.5, [4.5, 5.5], [1.4, 2.0], 0.22], [g(CLX) + 8.6, [3.8, 4.8], [1.3, 1.9], 0.25], [g(CLX) + 5.6, [3.2, 4.0], [1.2, 1.8], 0.28], [g(CLX) + 3.6, [2.4, 3.2], [1.1, 1.7], 0.32]]) for (let x = CV0 - 3; x < CV1 + 3; x += rnd(step[0], step[1])) { const n = ['ceilA', 'ceilB', 'ceilC'][(R() * 3) | 0], h = rnd(hr[0], hr[1]); cav.push(CF2.put(n, x, y0 + rnd(-0.5, 0.45), h, { ay: 0, w: h * asp(n) * 1.6, flip: R() < 0.5, bright: br, alpha: 0 })); }
  const nCeil = cav.length;
  const CR2 = W.layer(3.4, { cap: 60, dynamic: true, page: 1 });
  { const arr = []; for (let x = CV0 - 1.5; x < CV1 + 1.5; x += rnd(0.9, 1.6)) arr.push([x, rnd(2.6, 4.6), rnd(0.8, 1.5)]); arr.sort((a, b) => a[1] - b[1]);
    for (const [x, z, h] of arr) cav.push(CR2.put(rocks[[0, 1, 4, 7][(R() * 4) | 0]], x, g(x) - 0.75, h, { dz: z - 3.4, flip: R() < 0.5, bright: 0.3, alpha: 0, root: 0.05 }));
    for (let x = CV0; x < CV1; x += rnd(1.6, 2.8)) cav.push(CR2.put(ud[(R() * 3) | 0], x, g(x) - 0.55, rnd(0.9, 1.3), { dz: 1.4, flip: R() < 0.5, bright: 0.28, alpha: 0, sway: 0.03 })); }
  const rimL = W.light(CLX, g(CLX) + 1.4, -2.6, [1, 0.86, 0.66], 0, 3.0, 0.05);
  const cavP = cav.map((i, k) => { const s2 = (k < nCeil ? CF2 : CR2).s; return [s2.aPos[i * 3], s2.aPos[i * 3 + 1]]; });
  const DROPS = new Pool(W, 1.0, 50, 'mote', 0); let wasIn = false, shakeT = -1;
  W.ticks.push((S, dt) => { const inside = S.px > CV0 + 0.6 && S.px < CV1 - 0.6;
    if (inside !== wasIn) { wasIn = inside; DROPS.emit(S.px + 0.3 * S.facing, S.py + 1.4, { n: 24, spread: 1.4, sy: 1.2, up: 0.4, vs: 1.2, grav: -5, size: 0.05, life: 0.9, alpha: 0.7 }); sfx('au_splash', S.px, S, 0.5, { rate: 0.8 }); if (!inside) shakeT = 1.1; }
    if (shakeT > 0) { shakeT -= dt; if (shakeT <= 0) S.dogShake = true; } });
  { for (let k = 0; k < cav.length; k++) (k < nCeil ? CF2 : CR2).s.look(cav[k], 1);   // the rock is always there, whole: which world shows is the seam's business
    const pil = wtex('pillarP'), pu = { uTex: { value: pil }, uX: { value: 9 }, uW: { value: 1 }, uFl: { value: 0 }, uAmb: U.uAmb, uSunC: U.uSunC }, geo = new THREE.PlaneGeometry(2, 2), mat = new THREE.ShaderMaterial({ uniforms: pu, ...BLEND,
      vertexShader: 'uniform float uX, uW, uFl; varying vec2 vUv; void main(){ vUv = vec2(uFl > .5 ? 1. - uv.x : uv.x, uv.y); gl_Position = vec4(uX * 2. - 1. + position.x * uW, position.y * 1.06, 0., 1.); }',
      fragmentShader: 'uniform sampler2D uTex; uniform vec3 uAmb, uSunC; varying vec2 vUv; void main(){ vec4 t = texture2D(uTex, vUv); gl_FragColor = vec4(t.rgb * (uAmb * .62 + uSunC * .12), t.a); }' }), pm = new THREE.Mesh(geo, mat); pm.frustumCulled = false; W.pillarMesh = pm; W.keep({ dispose: () => { geo.dispose(); mat.dispose(); } });
    const vp = new THREE.Vector4(), half = (m, side) => { const b0 = m.onBeforeRender; m.onBeforeRender = (r) => { if (!CAVE.dir) return; r.getCurrentViewport(vp); const gl = r.getContext(), x = Math.round(vp.z * CAVE.sx), right = side * CAVE.dir > 0; gl.enable(gl.SCISSOR_TEST); gl.scissor(right ? Math.max(0, x) : 0, 0, right ? Math.max(0, vp.z - Math.max(0, x)) : Math.max(0, x), vp.w); }; m.onAfterRender = (r) => { if (CAVE.dir) r.getContext().disable(r.getContext().SCISSOR_TEST); }; };
    const inM = [curtMesh, CF2.s.mesh, CR2.s.mesh], outM = [flowMesh, SPRL.s.mesh, footMi.mesh, EXV.s.mesh, SE2.s.mesh, ...RIML.map((L) => L.s.mesh)]; for (const m of inM) half(m, 1); for (const m of outM) half(m, -1);
    W.ticks.push((S) => { rimL.x = S.px - 0.5; rimL.y = S.py + 1.4; rimL.i = 0.6 * CAVE.k; const a = W.gfx.cam.aspect, w = 0.6 * Math.min(1, a / 0.95) / a; CAVE.hw = w * 0.5; pu.uW.value = w; pu.uX.value = CAVE.dir ? CAVE.sx : 9; pu.uFl.value = CAVE.dir < 0 ? 1 : 0; pm.visible = !!CAVE.dir; for (const m of inM) m.visible = !!(CAVE.inn || CAVE.dir); for (const m of outM) m.visible = !CAVE.inn; }); }
  // the floor's near edge in front of the path: tufts and drifts of leaves (never in the stream or the pool)
  const front = (x) => !(x > CRX - 6.5 && x < CRX + 6.5) && !(x > CV0 - 3 && x < CV1 + 3);
  { const L = W.layer(2.2, { cap: 640, page: 1 }), arr = [];
    for (let i = 0; i < 520; i++) { const x = rnd(-24, LEN + 24), z = rnd(0.7, 5.2); if (!front(x)) continue; const k = R(); arr.push([k < 0.55 ? smp[(R() * 5) | 0] : k < 0.8 ? smp[9 + ((R() * 4) | 0)] : k < 0.9 ? ud[(R() * 3) | 0] : smp[5 + ((R() * 2) | 0)], x, z, k < 0.55 ? rnd(0.3, 0.6) : k < 0.8 ? rnd(0.15, 0.26) : k < 0.9 ? rnd(0.5, 0.8) : rnd(0.35, 0.55), k]); }
    arr.sort((a, b) => a[2] - b[2]); for (const [n, x, z, h, k] of arr) L.s.add(F(n), x, g(x) - h * 0.08, z, h, { flip: R() < 0.5, sway: k < 0.55 || k >= 0.8 ? 0.07 : 0, root: 0.3, bright: 0.84 + R() * 0.2 }); }
  // ---- the near bank and the soft foreground
  const gB = (x) => g(x) - 0.05 - gully(x) * 1.3;
  W.ridge({ z: 6, fn: gB, step: 0.25, top: v3('#3a2416'), bot: v3('#140c08'), gradH: 1.4, gtex: W.tex.ground, gtexS: 0.35, gdark: 0.22, grain: 0.05, ns: 0.2 });
  banks(W, 'bank', 6.05, gB, 0, 2.6, { page: 3, bright: 0.5, sink: 0.66, range: [-12, LEN + 12] });
  { const R0 = W.R; W.R = PT.rng(16113); banks(W, 'bank', 6.12, (x) => gB(x) - 1.5, 0, 3.8, { page: 3, bright: 0.42, sink: 0.68, root: 0.3, range: [-12, LEN + 12] }); W.R = R0; }
  const FG = W.layer(10, { cap: 160 });
  W.scatter(FG, fgLow, -6, LEN + 6, [4, 10], [1.3, 2.3], (x) => g(x) - 1.1, { sway: 0.05, shadow: 0, avoid: [[CV0 + 1, CV1 - 1]] });
  const fgL = []; for (let x = 18; x < LEN; x += 13 + R() * 14) { if (x > CV0 - 6 && x < CV1 + 4) continue; const n = fgHang[(R() * 4) | 0], h = 2.6 + R() * 0.9; fgL.push({ i: FG.put(n, x, g(x) + 8.3, h, { sway: -0.03, ay: 1, flip: R() < 0.5, bright: 0.6 }), x, y: g(x) + 8.3, w: h * asp(n) * 0.5 + 0.1 }); }
  hangFromTop(W, FG, 10, 2.6, fgL);
  // ---- the air: leaves falling everywhere, dust in the light, geese going south
  W.particles({ n: 80, kind: 6, bits: [LF[0], LF[2], LF[4], LF[6]], box: [46, 13, 16], y0: 0, z0: -12, vel: [-0.4, -0.7], wob: [0.7, 0.2, 1], size: [0.15, 0.24], lit: 1 });
  W.particles({ n: 60, kind: 6, bits: [LF[1], LF[3], LF[8], LF[11]], box: [40, 11, 8], y0: 0.2, z0: -3, vel: [-0.45, -0.8], wob: [0.8, 0.25, 1.2], size: [0.14, 0.22], lit: 1, seed: 19 });
  W.particles({ n: 34, kind: 6, bits: [LF[5], LF[13], LF[14], LF[10]], box: [34, 10.5, 5], y0: -1.2, z0: 1.5, vel: [-0.5, -0.85], wob: [0.9, 0.25, 1.1], size: [0.15, 0.24], lit: 1, seed: 43 });
  W.particles({ n: 14, kind: 6, bits: [LF[0], LF[7], LF[9], LF[14]], box: [34, 13, 3], y0: -4.2, z0: 5, vel: [-0.55, -0.9], wob: [1.0, 0.3, 1.0], size: [0.24, 0.36], lit: 1, seed: 57 });
  W.particles({ n: 40, kind: 6, bits: [LF[0], LF[4], LF[12], LF[15]], follow: false, x0: CLX, box: [CV1 - CV0 + 12, 11, 3], y0: g(CLX) - 3.6, z0: 3.2, vel: [-0.35, -0.75], wob: [0.9, 0.3, 1.2], size: [0.1, 0.17], lit: 1, seed: 71 });
  const MOTES = W.particles({ n: 220, kind: 0, box: [46, 11, 17], y0: 0.2, z0: -10, vel: [0.08, 0.03], wob: [0.5, 0.35, 0.5], size: [0.04, 0.12], col: [1, 0.9, 0.62], alpha: 0.7, tw: 2, twAmt: 0.75 });
  W.particles({ n: 7, kind: 8, bits: ['lv6', 'lv7'], box: [160, 10, 30], y0: 17, z0: -90, vel: [-2.2, 0], wob: [1.2, 0.6, 0.4], size: [1.0, 1.4], alpha: 0.85, col: [0.5, 0.45, 0.42], lit: 0.4 });
  { const L = W.layer(-4.6, { cap: 24 }); for (let x = 6; x < LEN; x += rnd(10, 18)) { if (x > CV0 - 4 && x < CV1 + 2) continue; L.put('beam', x, g(x) + 15 + R() * 3, 20 + R() * 5, { w: 2.5 + R() * 4, ay: 1, rot: -0.5 - R() * 0.06, mode: 4, alpha: 0.12 + R() * 0.08, phase: R() * 20 }); } }
  const BOKEH = W.particles({ n: 22, kind: 1, box: [36, 8, 4.5], y0: 0.3, z0: 7.5, vel: [0.1, 0.03], wob: [0.7, 0.5, 0.25], size: [0.35, 1.1], col: [1, 0.86, 0.6], alpha: 0.08, tw: 0.8, twAmt: 0.7, seed: 31 });
  W.ticks.push(() => { const k = 1 - 0.9 * CAVE.k; BOKEH.u.uAlpha.value = 0.08 * k; MOTES.u.uAlpha.value = 0.7 * (1 - 0.6 * CAVE.k); });
  // gusts: a swirl of leaves blown across the path now and then (and on cue: the boy's hat)
  const GL = W.layer(1.2, { cap: 80, dynamic: true, page: 1 }), gl = [];
  for (let k = 0; k < 72; k++) gl.push({ i: GL.put(LF[k % 16], 0, -99, 0.15, { ax: 0.5, ay: 0.5, alpha: 0 }), t: 9, max: 1, x: 0, y: 0, vx: 0, ph: 0, r: 0, sp: 0, s: 0.15, a: 0 });
  // footsteps, Moss's bounds: leaves kicked up
  W.puffs(LF.slice(0, 12), 60);
  const BURST = new Pool(W, -0.6, 520, LF[0], 0, 1);
  await W.breathe();

  // ================================================================ sound
  const SND = { beds: null, t: 0 };
  W.ticks.push((S) => {
    if (!audio.ready || S.state !== 'play') return;
    if (!SND.beds) {
      const r = audio.bed('au_river', { rev: 0.06 }), f = audio.bed('au_falls', { rev: 0.18 }), w = audio.bed('au_wheel', { rev: 0.08 });
      if (!r || !f || !w) return;
      SND.beds = { r, f, w }; W.keep({ dispose: () => { r.stop(0.8); f.stop(0.8); w.stop(0.8); } });
      audio.sfxLoad(['au_jump', 'au_rake', 'au_gust', 'au_laugh', 'au_gasp', 'au_squirrel', 'au_splash', 'au_paw', 'au_geese', 'au_giggle', 'au_apple', 'au_crunch']);
    }
    const px = S.px, B = SND.beds, inCave = px > CV0 && px < CV1;
    B.r.set(0.55 * clamp(1 - (px - 130) / 14, 0, 1) * (0.7 + 0.3 * clamp(1 - abs(px - (RAP0 + RAP1) / 2) / 25, 0, 1)) + 0.25 * sst(CRX - 10, CRX - 2, px) * (1 - sst(CRX + 2, CRX + 10, px)), clamp((RAP0 + 8 - px) / 30, -0.5, 0.5));
    B.f.set(1.0 / (1 + ((px - CLX) / 14) ** 2), clamp((CLX - px) / 20, -0.7, 0.7), inCave ? 900 : 9000);
    B.w.set(0.7 / (1 + ((px - wheel.x) / 7) ** 2), clamp((wheel.x - px) / 12, -0.7, 0.7));
  });
  const sfx = (n, x, S, g0 = 1, o = {}) => { const d = abs(x - S.px), k = 1 / (1 + (d / (o.r || 9)) ** 2); if (k * g0 < 0.02) return; audio.sfx(n, { g: g0 * k * 1.6, pan: clamp((x - S.px) / 10, -0.8, 0.8), rev: o.rev || 0.08, rate: o.rate }); };

  // ================================================================ Moss in a moment
  const D = { mode: null, t: 0 };
  const mv = (d, tx, dt, sp) => { const dx = tx - d.x, ad = abs(dx); const v = ad > 0.04 ? Math.min(sp, Math.sqrt(2 * 3 * ad) + 0.2) : 0; d.speed=(window.__nexoraSpeedMul?__nexoraSpeedMul(lerp(d.speed, v, ease(dt, 8))):(lerp(d.speed, v, ease(dt, 8)))); if (ad > 0.03) { d.facing = Math.sign(dx); d.x += Math.sign(dx) * Math.min(ad, d.speed * dt); } d.animSpeed=(window.__nexoraSpeedMul?__nexoraSpeedMul(d.speed):(d.speed)); return ad < 0.06; };
  const texOf = (n) => { const t = new THREE.Texture(W.imgs[n]); t.needsUpdate = true; t.premultiplyAlpha = true; t.colorSpace = THREE.NoColorSpace; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; W.keep({ dispose: () => t.dispose() }); return t; };
  const carryAcorn = { tex: texOf('lv8'), h: 0.29, ox: 0, oy: 0, rot: 0 }, carryApple = { tex: texOf('or8'), h: 0.17, ox: -0.01, oy: 0, rot: 0.15 };
  const is3D = () => !!(W.dog && W.dog.setCarry);
  W.dogIn = null;
  const AC = { st: 0, t: 0, x: SQX - 2.3 }, PI = { st: 0, t: 0, rake: 0 }, DR = { st: 0, t: 0, still: 0 }, HT = { st: 0, t: 0 }, AP = { st: 0, t: 0 };
  W.dbg = { DD, D, ST, AC, PI, DR, HT, AP, CAVE, curtMesh, orch, flowMesh };
  W.speedK = (S) => (S.px > 127 && S.px < 138 && !(ST.deer > 0.02) ? 0.8 : 1);   // a slower step past the whole falls
  // whenever a moment (or the cave) hands Moss back, he heels: the engine's own plan from before it (a sniff spot) is stale by then,
  // and he would run back to it, metres behind; a stale sniff that leaves him far behind is dropped the same way
  let ctlOn = false;
  const PUP = 0.52;   // how long he is gone in the leaves
  const dogCtl0 = (S, d, dt) => {
    // the pile never holds him back from them: off they go (about 4 m, going), and he comes; back they come, and he goes and waits by it again
    const gapP = abs(d.x - S.px), away = S.vel * Math.sign(S.px - d.x) > 0.3, going = gapP > 4 && away, off = going || gapP > 5.6;
    const letGo = () => { D.mode = null; D.leap = null; D.shook = false; D.satT = 0; D.airH = 0; D.wait = true; D.catch = true; W.dogIn = holding.what ? { carry: holding.what } : null; };
    if (D.mode === 'pile') {
      if (PI.st === 1 && !D.leap && (off || (away && gapP > 1.2 && S.px < PILEX - 2 && S.px < d.x))) { letGo(); D.wait = false; PI.st = 0; PI.t = 0; }
      else if (PI.st === 2 && PI.t > 0.26 && PI.t < PUP - 0.07 && away && gapP > 3 && S.px < PILEX) PI.t = PUP - 0.07;
      else if ((PI.st === 2 && PI.t > PUP + 0.38 && off) || ((PI.st === 3 || PI.st >= 5) && off)) letGo();
    } else if (!D.mode && D.wait && PI.st >= 3 && PI.st <= 5 && S.px < PILEX + 0.6 && abs(S.px - PILEX) < 3) { D.mode = 'pile'; D.t = 0; D.leap = { f: 1 }; D.catch = false; D.wait = false; }
    if (PI.st === 6) D.wait = false;
    if (!D.mode && (D.catch || abs(d.x - S.px) > 4.9)) { D.catch = abs(d.x - S.px) > 2.2; d.y = g(d.x); d.z = lerp(d.z, 0.3, ease(dt, 3)); d.sniff = d.sit = d.lie = d.lookBack = false; d.wag = 0.6; mv(d, S.px + 1.2 * S.facing, dt, gapP > 5.2 ? 6 : 5.2); return true; }
    if (!D.mode && CAVE.k > 0.5) {   // behind the falls he keeps close, so a narrow screen never loses him
      d.y = g(d.x); d.z = lerp(d.z, 0.35, ease(dt, 3)); d.sniff = false; d.sit = false; d.lie = false; d.lookBack = false; d.alert = false; d.wag = 0.6; const at = mv(d, S.px + 1.0 * S.facing, dt, 3.4); if (at && abs(S.vel) < 0.2) d.facing = -S.facing; return true;
    }
    if (!D.mode) return false;
    D.t += dt; d.sniff = false; d.lie = false; d.pant = false; d.lookBack = false; d.sit = false; d.alert = false;
    d.y = g(d.x);
    if (D.mode === 'acorn') {   // to the acorn, nose down, pick it up, carry it back to the stump's foot and set it down
      if (AC.st === 2) { d.z = lerp(d.z, -0.35, ease(dt, 3)); if (mv(d, AC.x + 0.24, dt, 3.2)) { D.at = D.at || D.t; d.facing = -1; d.sniff = true; if (D.t - D.at > 0.7) { AC.st = 3; AC.t = 0; D.at = 0; } } return true; }
      if (AC.st === 3) { d.z = lerp(d.z, -0.6, ease(dt, 3)); d.wag = 0.8; if (mv(d, SQX - 0.78, dt, 1.6)) { d.facing = 1; D.at = D.at || D.t; d.sniff = D.t - D.at < 0.5; if (D.t - D.at > 0.6) { AC.st = 4; AC.t = 0; D.at = 0; } } return true; }
      if (AC.st === 4 || AC.st === 5) { d.facing = 1; d.sit = AC.t > 0.5; d.wag = 1; d.speed=(window.__nexoraSpeedMul?__nexoraSpeedMul(d.animSpeed = 0):(d.animSpeed = 0)); if (AC.st === 5 && AC.t > 2.4) { D.mode = null; return false; } return true; }
      D.mode = null; return false;
    }
    if (D.mode === 'pile') {   // a run-up, a gather, one big stretched leap, and INTO the old woman's leaves; gone; then up out of them head first
      const air = (v, land) => { W.dogIn = { ...(holding.what ? { carry: holding.what } : null), ...(v !== undefined ? { air: v } : null), ...(land ? { land } : null) }; }, calm = () => { W.dogIn = holding.what ? { carry: holding.what } : null; };
      if (PI.st === 1) { d.pant = true; d.wag = 1;
        if (!D.leap) { d.z = lerp(d.z, -0.9, ease(dt, 4)); const side = d.x < PILEX ? -1 : 1, ad = abs(d.x - PILEX); if (ad < 1.5) D.back = true; if (ad > 2.3) D.back = false;
          mv(d, D.back ? PILEX + side * 2.7 : PILEX, dt, D.back ? 2.4 : 5.6); if (!D.back && ad < 2.1 && d.facing === -side) { D.leap = { x: d.x, t: -0.09, f: -side }; air(undefined, 'up'); } return true; }
        const L = D.leap; L.t += dt; d.facing = L.f; d.z = lerp(d.z, -1.1, ease(dt, 6));
        if (L.t < 0) { d.speed=(window.__nexoraSpeedMul?__nexoraSpeedMul(d.animSpeed = 1.5):(d.animSpeed = 1.5)); d.x += L.f * 1.4 * dt; L.x = d.x; return true; }   // the gather
        const T = 0.68, u = clamp(L.t / T, 0, 1), y0 = 0.02; d.x = lerp(L.x, PILEX + 0.04 * L.f, u); d.y = g(d.x) + 1.3 * 4 * u * (1 - u) + y0 * u; air((1.3 * 4 * (1 - 2 * u) + y0) / T * 0.8); d.speed=(window.__nexoraSpeedMul?__nexoraSpeedMul(d.animSpeed = 0):(d.animSpeed = 0)); D.airH = Math.max(0, d.y - g(d.x));
        PI.front = u > 0.4; if (u >= 1) { PI.st = 2; PI.t = 0; D.airH = 0; } return true; }
      if (PI.st === 2) { const t = PI.t; d.facing = D.leap ? D.leap.f : 1; d.speed=(window.__nexoraSpeedMul?__nexoraSpeedMul(d.animSpeed = 0):(d.animSpeed = 0)); d.wag = 1; D.airH = t < PUP ? 9 : 0;   // (buried: no shadow)
        if (t < PUP - 0.1) { calm(); d.lie = true; } else { const q = t - PUP + 0.1; d.alert = true; d.y = g(d.x) + (q < 0.46 ? 0.3 * Math.max(0, sin(Math.PI * clamp((q - 0.1) / 0.36, 0, 1))) : 0); if (q > 0.1 && q < 0.3) air(1.8); else if (q < 0.46 && q >= 0.3) air(-1.5); else if (q >= 0.46 && q < 0.46 + dt * 1.5) air(undefined, true); else calm(); if (q > 0.75 && !D.shook) { D.shook = true; S.dogShake = true; } }
        return true; }
      if (PI.st === 3 || ((PI.st === 4 || PI.st === 5 || PI.st === 6) && D.leap)) {   // he trots out on the far side, turns once, and sits there to watch, in full view beside the pile
        calm(); D.airH = 0; d.wag = PI.st === 3 ? 1 : 0.6; if (PI.st === 3 && PI.t < 1.0) { d.facing = D.leap ? D.leap.f : 1; d.speed=(window.__nexoraSpeedMul?__nexoraSpeedMul(d.animSpeed = 0):(d.animSpeed = 0)); return true; }
        d.z = lerp(d.z, 0.3, ease(dt, 2)); const at = mv(d, PILEX + 1.0, dt, 1.5); if (at) { D.satT = (D.satT || 0) + dt; d.facing = -1; d.sit = D.satT > 0.35; d.pant = true; }
        if ((PI.st === 6 && PI.t > 1.4) || S.px > PILEX + 1.2) { D.mode = null; D.leap = null; D.shook = false; D.satT = 0; return false; }
        return true; }
      D.mode = null; D.leap = null; D.shook = false; D.satT = 0; calm(); return false;
    }
    if (D.mode === 'deer') {   // sits close by the camper, ears up, watching them
      d.z = lerp(d.z, 0.4, ease(dt, 3));
      if (mv(d, S.px + 0.85, dt, 2.2)) { d.facing = 1; d.sit = true; d.alert = true; d.wag = 0.25; }
      if (DR.st >= 5) { D.mode = null; return false; }
      return true;
    }
    if (D.mode === 'hatsit') {   // sits by the boy and looks up at him, head on one side
      d.z = lerp(d.z, -0.25, ease(dt, 3)); if (mv(d, BOYX + 2.0, dt, 2.2)) { d.facing = -1; d.sit = true; d.wag = 0.8; notice(S, BOYX, 0.5, 0); }
      if (D.t > 3.4) { D.mode = null; return false; } return true;
    }
    if (D.mode === 'proud') {   // trots off ahead with his apple, head up, tail going
      d.z = lerp(d.z, 0.2, ease(dt, 3)); d.wag = 1; const at = mv(d, D.px0 + 4.5, dt, 2.6); if (at) { d.facing = -1; d.sit = true; }
      if (D.t > 3.6) { D.mode = null; return false; } return true;
    }
    if (D.mode === 'apple') {   // sits in front of the camper for the apple, then trots off with it
      d.z = lerp(d.z, 0.3, ease(dt, 3));
      if (AP.st <= 3) { if (mv(d, S.px + 0.95 * S.facing, dt, 2.4)) { d.facing = -S.facing; d.sit = true; d.wag = 0.9; d.alert = AP.st < 3; } return true; }
      D.mode = null; return false;
    }
    return false;
  };
  W.ticks.push((S) => { const h = D.mode === 'pile' ? D.airH || 0 : 0; if (h > 0.01 || D.shOff) { const d = S.dog, k = clamp(1 - h / 1.9, 0, 1), m = W.shadows.s; m.move(1, d.x, g(d.x), d.z); m.look(1, 0.7 * k); m.size(1, 1.0 * (0.55 + 0.45 * k), 0.22 * (0.55 + 0.45 * k)); D.shOff = h > 0.01; } });
  W.dogCtl = (S, d, dt) => {
    const on = dogCtl0(S, d, dt);
    if (!on && ctlOn) { d.mode = 'heel'; d.timer = 1.5; }
    if (!on && d.mode === 'sniff' && Math.abs(d.x - S.px) > 6) { d.mode = 'heel'; d.timer = 1.5; }
    ctlOn = on; return on;
  };
  // the dog's own carry slot: kept on while he has something (the 2D puppet gets a painted sprite at his mouth instead)
  const holding = { what: null };
  const hold = (c) => { holding.what = c; W.dogIn = c ? { carry: c } : null; };

  // ================================================================ the moments
  const SP = new Pool(W, -0.5, 40, 'mote', 1);
  const free = () => D.mode === null;
  const stepTo = (S, x, then) => { const dir = S.px <= x ? 1 : -1; if (abs(x - S.px) < 0.3) { then(S); return; } S.auto = dir; let t = 0; const f = (S2, dt) => { t += dt; if ((S2.px - x) * dir >= -0.05 || t > 2.5) { S2.auto = 0; const k = W.ticks.indexOf(f); if (k >= 0) W.ticks.splice(k, 1); then(S2); } }; W.ticks.push(f); };
  const burst = (x, y, n, up = 2.2, spread = 0.8) => { for (let k = 0; k < 5; k++) BURST.emit(x, y, { n: Math.ceil(n / 5), name: LF[(Math.random() * 16) | 0], spread, sy: 0.2, up, vs: 2.4, grav: -1.1, size: 0.15, life: 2.6, drag: 1.6, wob: 0.6, spin: 7, tilt: 6 }); };

  // ---- 1. the squirrel drops its acorn; Moss carries it back
  W.interact({ x: () => AC.x, r: 2.2, hint: 'Moss, bring it back', y: g(AC.x) + 1.6, z: -0.3, when: () => AC.st === 1 && free(), onAct: (S) => { AC.st = 2; D.mode = 'acorn'; D.t = 0; D.at = 0; notice(S, AC.x, 3, 0); } });
  W.ticks.push((S, dt, T) => {
    AC.t += dt; const s = SQ.s, sa = SQA.s; ST.acorn = lerp(ST.acorn, AC.st >= 2 && AC.st <= 4 ? 1 : 0, ease(dt, 1.6));
    if (AC.st === 0) {   // sitting up on the stump with its acorn; it drops it as we come near
      s.move(squirrel, SQX - 0.05, sqY + 0.01 * abs(sin(T * 2.1))); if (S.px > SQX - 8.5 && S.px < SQX + 2 && S.state === 'play') { AC.st = 1; AC.t = 0; s.frame(squirrel, F('xsqR'), true); s.size(squirrel, 0.36 * asp('xsqR'), 0.36); s.rot(squirrel, 0.9); s.move(squirrel, SQX - 0.22, sqY - 0.1); sa.look(acornS, 1); sfx('au_squirrel', SQX, S, 0.6); notice(S, SQX, 2.5, 2); }
      return;
    }
    if (AC.st >= 1 && AC.st <= 2 && !AC.landed) {   // the acorn tumbles down, bounces, and rolls out onto the path
      const u = clamp(AC.t / 1.3, 0, 1), x = lerp(SQX - 0.2, AC.x, sm(u)), y = g(x) + (sqY - g(x)) * Math.max(0, 1 - u * 2.2) + abs(sin(u * 9)) * 0.2 * (1 - u);
      sa.move(acornS, x, y); sa.rot(acornS, u * 9); if (u >= 1) AC.landed = true;
    }
    if (AC.st === 1) { s.move(squirrel, SQX - 0.22, sqY - 0.1 + 0.02 * sin(T * 7)); if (S.px > SQX + 5 && AC.landed) { AC.st = 6; AC.t = 0; } }   // walked past: it fetches it itself
    if (AC.st === 2 && D.mode === 'acorn' && AC.landed) sa.look(acornS, 1);
    if (AC.st === 3 || AC.st === 6) {   // in Moss's mouth (or the squirrel's, when it fetches it itself)
      if (AC.st === 3) { if (is3D()) { sa.look(acornS, 0); if (holding.what !== carryAcorn) hold(carryAcorn); } else { sa.look(acornS, 1); sa.move(acornS, S.dog.x + 0.42 * S.dog.facing, S.dog.y + 0.4); } }
      else { const u = clamp(AC.t / 2.2, 0, 1), x = lerp(SQX - 0.3, AC.x, sin(u * Math.PI)); s.move(squirrel, x, g(x) + 0.02); s.rot(squirrel, 0); s.frame(squirrel, F('xsqR'), u < 0.5); if (u > 0.5) sa.look(acornS, 0); if (u >= 1) { AC.st = 7; AC.t = 0; } }
    }
    if (AC.st === 4) {   // set down at the foot of the stump; the squirrel comes down for it
      if (holding.what === carryAcorn) hold(null);
      if (AC.t < 0.1) { sa.look(acornS, 1); sa.move(acornS, SQX - 0.4, g(SQX) + 0.01); sa.rot(acornS, 0); }
      const u = clamp((AC.t - 0.6) / 0.7, 0, 1); s.rot(squirrel, 0.9 * (1 - u) + 0.7 * sin(u * Math.PI)); s.move(squirrel, SQX - 0.22 - u * 0.1, lerp(sqY - 0.1, g(SQX), u));
      if (u >= 1) { AC.st = 5; AC.t = 0; sa.look(acornS, 0); s.frame(squirrel, F('xsqS'), true); s.size(squirrel, sqH * asp('xsqS'), sqH); s.rot(squirrel, 0); sfx('au_squirrel', SQX, S, 0.7, { rate: 1.1 }); notice(S, SQX, 2.5, 0); SP.emit(SQX - 0.3, g(SQX) + 0.5, { n: 6, spread: 0.3, up: 0.5, vs: 0.4, grav: 0.1, size: 0.04, life: 1.2 }); }
    }
    if (AC.st === 5 || AC.st === 7) {   // it sits up with its acorn, gives it a turn, flicks its tail, and runs back up
      const u = clamp((AC.t - 1.8) / 0.6, 0, 1), y = lerp(g(SQX) + 0.02, sqY, sm(u)) + (u > 0 && u < 1 ? 0.08 * sin(u * Math.PI) : 0);
      s.frame(squirrel, F(u > 0 && u < 1 ? 'xsqR' : 'xsqS'), true); s.size(squirrel, (u > 0 && u < 1 ? 0.36 * asp('xsqR') : sqH * asp('xsqS')) * (1 + 0.03 * sin(T * 13) * (AC.t < 1.6 ? 1 : 0)), u > 0 && u < 1 ? 0.36 : sqH);
      s.rot(squirrel, u > 0 && u < 1 ? -1.1 : 0); s.move(squirrel, SQX - 0.32 + 0.27 * sm(u), y);
    }
  });

  // ---- 2. the old woman's leaf pile: Moss bounds into it; help her rake it back
  W.interact({ x: PILEX + 0.6, r: 2.6, hint: 'help her rake', y: g(PILEX) + 2.1, z: -1.1, when: () => PI.st === 3, onAct: (S) => {
    PI.st = 4; PI.t = 0; PI.rake = 0; stepTo(S, PILEX - 1.0, (S2) => { S2.facing = 1; touch(S2, PILEX, { busy: 3.4, kneel: 3.2, reach: 3.2, alert: 0 }); PI.rake = 1; PI.t = 0; PI.k = -1; });
  } });
  const leafPuff = (x) => { for (let k = 0; k < 3; k++) BURST.emit(x + rnd(-0.3, 0.3), g(x) + rnd(0.4, 1.2), { n: 3, name: LF[(R() * 16) | 0], spread: 0.5, sy: 0.5, up: 0.7, vs: 1.2, grav: -0.9, size: 0.17, life: 1.4, drag: 1.4, wob: 0.5, spin: 5, tilt: 6 }); };
  W.ticks.push((S, dt, T) => {
    PI.t += dt; const b = BIG.s; ST.pile = lerp(ST.pile, PI.st >= 1 && PI.st <= 3 && PI.t < 4 ? 1 : 0, ease(dt, 1.6));
    woman.tick(dt);
    if (PI.st === 0) {   // raking quietly; the rake strokes
      woman.set((T * 0.55 | 0) % 3 === 2 ? 1 : 0);
      if (S.px > PILEX - 4.6 && S.px < PILEX + 1 && S.state === 'play' && free() && abs(S.dog.x - S.px) < 4) { PI.st = 1; PI.t = 0; D.mode = 'pile'; D.t = 0; S.dogBark = true; }
      return;
    }
    pf.s.look(pfPile, PI.st === 1 && PI.front || (PI.st === 2 && !PI.flew) ? 1 : 0);
    if (PI.st === 1) { woman.set(0); if (PI.t > 7) { PI.st = 2; PI.t = 0; } return; }   // (Moss is on his way)
    if (PI.st === 2) {
      const t = PI.t, up = (dxs, n, u2, dy) => { for (const dx of dxs) burst(PILEX + dx, g(PILEX) + dy, n, u2, 1.2); };
      if (t < dt * 1.5) { PI.flew = false; PI.b = 0; up([-0.5, 0, 0.5], 14, 2.6, 0.8); audio.sfx('au_jump', { g: 1.25 }); notice(S, PILEX, 3, 0); }
      if (PI.b === 0 && t > 0.26) { PI.b = 1; up([0.1], 10, 1.6, 0.9); }
      if (PI.b === 1 && t > PUP - 0.06) { PI.b = 2; up([-0.7, -0.35, 0, 0.35, 0.7], 22, 4.0, 0.6); sfx('au_gasp', WOMX, S, 0.7); woman.set(2); }
      if (PI.b === 2 && t > PUP + 0.14) { PI.b = 3; up([-0.95, -0.4, 0.4, 0.95], 22, 3.2, 0.35); }
      if (!PI.flew) { const hit = Math.exp(-6 * t) * Math.cos(t * 16) * 0.6, q = clamp((t - PUP) / 0.34, 0, 1), e = q * q * (3 - 2 * q), hk = (1 - 0.2 * hit + (t > 0.2 && t < PUP ? 0.035 * sin(t * 34) : 0)) * lerp(1, 0.3, e), wk = (1 + 0.14 * hit) * lerp(1, 1.62, e);
        for (const [L, i] of [[b, bigPile], [pf.s, pfPile]]) L.size(i, bigW * wk, bigH * hk);
        if (q >= 1) { PI.flew = true; b.look(bigPile, 0); b.look(bigFlat, 1); b.size(bigFlat, bigW * 1.7, 0.36); pf.s.look(pfFlat, 1); pf.s.look(pfPile, 0); } }
      if (t > 1.75) { PI.st = 3; PI.t = 0; leafPuff(WOMX); woman.set(3); sfx('au_laugh', WOMX, S, 0.75); }
      return;
    }
    if (PI.st === 3) { if (PI.t > 2.6) { if (woman.cur !== 1) leafPuff(WOMX); woman.set(1); } if (PI.t > 14) { PI.st = 5; PI.t = 0; PI.k = -1; } return; }   // laughing, then leaning on her rake; left alone she rakes it up herself
    if (PI.st === 4 || PI.st === 5) {   // raking it back together, stroke by stroke (the camper with his hands, she with her rake)
      if (PI.st === 4 && !PI.rake) { PI.t = 0; woman.set(0); return; }   // (he is still stepping over to it)
      const per = PI.st === 4 ? 0.72 : 1.2, n = PI.st === 4 ? 4 : 6, k = Math.floor(PI.t / per), ph = PI.t / per - k;
      const u = clamp((Math.min(k, n) + (k < n ? sm(clamp((ph - 0.25) / 0.5, 0, 1)) : 0)) / n, 0, 1);   // each stroke draws a little more in, then a beat
      if (u >= 1 && woman.cur !== 4) leafPuff(WOMX); woman.set(u >= 1 ? 4 : ph < 0.5 ? 0 : 1);   // (the change comes with the stroke)
      pf.s.look(pfFlat, 0); b.look(bigPile, 1); b.size(bigPile, bigW * (0.5 + 0.5 * u), bigH * (0.16 + 0.84 * u)); b.look(bigFlat, u > 0.97 ? 0 : 1); b.size(bigFlat, bigW * lerp(1.7, 0.7, u), lerp(0.36, 0.16, u));   // heaped up and drawn in, never faded
      if (k !== PI.k && k < n) { PI.k = k;
        audio.sfx('au_rake', { g: PI.st === 4 ? 0.75 : 0.5, rate: 0.95 + Math.random() * 0.1 });
        if (PI.st === 4) S.reachT = Math.max(S.reachT, 0.55);
        for (const side of [-1, 1]) BURST.emit(PILEX + side * 1.5, g(PILEX) + 0.06, { n: 4, name: LF[(Math.random() * 16) | 0], spread: 0.7, sy: 0.04, vx: -side * 2.0, up: 0.25, vs: 0.4, grav: -0.8, size: 0.13, life: 0.75, drag: 2.2, spin: 4, tilt: 6 }); }
      if (u >= 1 && !PI.done) { PI.done = true; PI.t = 0; PI.st = 6; sfx('au_laugh', WOMX, S, 0.55, { rate: 1.05 }); S.dogShake = true; for (let q = 0; q < 4; q++) BURST.emit(S.dog.x, S.dog.y + 0.4, { n: 3, name: LF[(Math.random() * 16) | 0], spread: 0.5, sy: 0.2, up: 1.2, vs: 2.2, grav: -1.4, size: 0.13, life: 1.6, drag: 1.4, wob: 0.5, spin: 7, tilt: 6 }); notice(S, WOMX, 2.5, 0); }
      return;
    }
    if (PI.st === 6) { woman.set(PI.t < 3.5 ? 4 : 1); }
  });

  // ---- 3. the stag and the fawn: they stand in the shallows ahead, and come across only if you wait
  // One painted profile each, walking to the right on a baked 16-frame walk (artgen/deer_walk.py), always opaque, never turned. The fawn leads.
  // They wade the shallows with their legs showing, step up the bank, cross the walk ahead of the pair, stop, and go on out to the right.
  const DW = [{ o: 'dw1', h: 1.3 * 1.0596, gr: 1 - 0.9343, st: 0.4746 * 1.3, s0: 4.3 }, { o: 'dw0', h: 2.15 * 1.0598, gr: 1 - 0.9341, st: 0.4424 * 2.15, s0: 0 }], WADE = RY - 0.13, BKZ = -4.75;
  const deer = W.dbg.deer = DW.map((q) => ({ ...q, s: q.s0, ph: q.o === 'dw0' ? 0.3 : 0, L: [DA, DB, DC, DD].map((L) => ({ L, sh: L === DA ? null : L.put('shadow', 0, -99, 0.14, { w: q.h * 1.1, ay: 0.5, mode: 3, alpha: 0 }), r: L === DA ? L.put(q.o + '_0', 0, -99, -q.h * 0.85, { mode: 2, alpha: 0, bright: 0.7, ax: 0.5, ay: q.gr }) : null, i: L.put(q.o + '_0', 0, -99, q.h, { ax: 0.5, ay: q.gr, alpha: 0, root: 0, bright: 1.1 }) })) }));
  const pathPts = () => [[DEERX - 11.5, -12.6], [DR.bx, BKZ], [DR.ex, 0.1], [DR.ex + 3, -1.3], [Math.max(131.6, DR.ex + 6), -3.4], [Math.max(131.6, DR.ex + 6) + 30, -3.4]];
  const along = (s) => { const P = pathPts(); for (let k = 0; k < P.length - 1; k++) { const d = Math.hypot(P[k + 1][0] - P[k][0], (P[k + 1][1] - P[k][1])); if (s <= d || k === P.length - 2) { const u = s / d; return [lerp(P[k][0], P[k + 1][0], u), lerp(P[k][1], P[k + 1][1], u), k]; } s -= d; } };
  const sAt = (n) => { const P = pathPts(); let d = 0; for (let k = 0; k < n; k++) d += Math.hypot(P[k + 1][0] - P[k][0], P[k + 1][1] - P[k][1]); return d; };
  const deerY = (x, z) => lerp(WADE, g(x) - 0.01, sst(-6.6, BKZ, z));   // out of the water and up the bank by its slope
  const placeDeer = (q, on) => { const [x, z] = along(q.s), y = deerY(x, z), k = z < BKZ - 0.02 ? 0 : z < -1.0 ? 1 : z < 0.6 ? 2 : 3, wet = 1 - sst(-6.6, -5.4, z), fr = q.o + '_' + ((((q.ph % 1) + 1) % 1) * 16 | 0); q.x = x; q.z = z; q.wet = wet;
    q.L.forEach((o, j) => { const a = on && j === k ? 1 : 0; o.L.s.look(o.i, a); if (o.sh) o.L.s.look(o.sh, 0.45 * a * (1 - wet)); if (o.r) o.L.s.look(o.r, 0.3 * a * wet); if (!a) return;
      o.L.s.frame(o.i, F(fr), false); o.L.s.size(o.i, q.h * asp(fr), q.h); o.L.s.move(o.i, x, y, z); o.L.s.aFx[o.i * 3 + 2] = 0.075 * wet; o.L.s.at[5].needsUpdate = true;   // only the hooves are under the water
      if (o.sh) o.L.s.move(o.sh, x, y + 0.02, z - 0.01); if (o.r) { o.L.s.frame(o.r, F(fr), false); o.L.s.size(o.r, q.h * asp(fr), -q.h * 0.85); o.L.s.move(o.r, x, WADE + 0.16, z - 0.01); } }); };
  const stepDeer = (q, v, dt) => { const was = q.ph * 4 | 0; q.s += v * dt; q.ph += v * dt / q.st; if (q.wet > 0.3 && (q.ph * 4 | 0) !== was && v > 0.2) { const hx = q.x + (R() - 0.35) * q.h * 0.5; ring(hx, q.z, q.h * 0.55, 1.2, 0.4); SP.emit(hx, WADE + 0.14, { n: 5, spread: 0.16, sy: 0.03, up: 1.1, vs: 0.7, grav: -5, size: 0.035, life: 0.55 }); } };
  DR.bx = DEERX - 7; DR.ex = DEERX - 3.5;
  W.interact({ x: DEERX - 9, r: 4, hint: 'wait quietly', y: g(DEERX - 9) + 2.2, z: 0, when: () => DR.st === 1, onAct: (S) => { startDeer(S); touch(S, S.px + 1, { busy: 18, kneel: 18, reach: 0, alert: 0, look: 4 }); D.mode = 'deer'; D.t = 0; } });
  const startDeer = (S) => { const ph = ST.asp < 1; DR.bt = Math.max(DEERX - 7.5, S.px + (ph ? 1.6 : 4.2)); DR.et = Math.max(DR.bt + 1.4, S.px + (ph ? 3.2 : 7.0)); DR.st = 2; DR.t = 0; DR.v = 0; DR.hold = 0; };
  W.ticks.push((S, dt, T) => {
    DR.t += dt; { const tgt = DR.st >= 2 && DR.st < 5 ? 1 : 0; ST.deer = lerp(ST.deer, tgt, ease(dt, 1.2)); if (!tgt && ST.deer < 0.02) ST.deer = 0; }
    const near = S.px > DEERX - 34 && S.px < DEERX + 30;
    if (DR.st === 0 && S.px > DEERX - 16 && S.px < DEERX - 4) { DR.st = 1; DR.t = 0; }
    if (DR.st === 1) {   // they stand and watch; standing still a while counts as waiting too
      DR.still = abs(S.vel) < 0.15 && S.px > DEERX - 13 && S.px < DEERX - 4 ? DR.still + dt : 0;
      if (DR.still > 1.4) { startDeer(S); D.mode = 'deer'; D.t = 0; S.busy = Math.max(S.busy, 0.2); }
      if (S.px > DEERX - 1) { DR.st = 6; DR.t = 0; }   // walked on: they stay where they are
    }
    if (DR.st >= 2 && DR.st < 6) {
      DR.bx = lerp(DR.bx, DR.bt, ease(dt, 1.2)); DR.ex = lerp(DR.ex, DR.et, ease(dt, 1.2));
      const sc = sAt(2), fawn = deer[0], stop = DR.hold < 2.0 && fawn.s >= sc - 0.2; if (stop) DR.hold += dt;   // the fawn stops on the path, one foot up, and so does the stag behind it
      DR.v = lerp(DR.v || 0, stop ? 0 : fawn.s > sc + 1 ? 2.5 : 1.32, ease(dt, stop ? 5 : 2));
      for (const q of deer) if (!q.gone) { stepDeer(q, DR.v, dt); if (abs(q.z) < 2.5) notice(S, q.x, 0.5, 0); if (q.s > sc + 2 && (q.x > 136.6 || W.gfx.project(q.x - q.h * 0.75, 0, q.z)[0] > 1.04)) q.gone = true; }   // in among the firs, and hidden by them
      if (DR.st === 2 && deer[1].s > sc + 1.6) { DR.st = 5; DR.t = 0; S.busy = 0; S.kneelT = 0; }
    }
    for (const q of deer) placeDeer(q, near && !q.gone);
  });

  // ---- 4. the boy's red hat: a gust takes it into the apple tree; reach it down and put it back on his head
  const hatBranch = [hatTree.x - 1.4, g(hatTree.x) + 2.0], boyHead = () => [BOYX + 0.02, g(BOYX) + 0.98];
  W.interact({ x: hatBranch[0], r: 2.4, hint: 'reach the hat down', y: g(hatTree.x) + 3.7, z: -1.2, when: () => HT.st === 2, onAct: (S) => {
    HT.st = 3; HT.t = 0; stepTo(S, hatBranch[0] - 0.45, (S2) => { S2.facing = 1; touch(S2, hatBranch[0], { busy: 1.0, reach: 0, alert: 0, look: 1.2 }); W.camIn = { reachUp: 1 }; HT.st = 4; HT.t = 0; });
  } });
  const gust = { t: 99, next: 7, k: 0 };
  W.dbg.gust = (big) => startGust(__S, big);
  const startGust = (S, big) => {
    gust.t = 0; gust.k = big ? 1.4 : 1; sfx('au_gust', S.px, S, big ? 0.65 : 0.4);
    const cx = W.gfx.cam.position.x;
    for (const p of gl) { p.t = -Math.random() * 1.2; p.max = 3 + Math.random() * 2; p.x = cx - 13 + Math.random() * 14; p.y = g(cx) + 0.2 + Math.random() * 2.6; p.vx = (3.5 + Math.random() * 3) * (big ? 1.2 : 1); p.ph = Math.random() * 6; p.r = Math.random() * 6; p.sp = (Math.random() - 0.5) * 14; p.s = 0.17 + Math.random() * 0.13; p.a = 0.95; p.sw = 0.6 + Math.random() * 0.9; p.z = 0.6 + Math.random() * 2.2; }
  };
  let __S = null;
  W.ticks.push((S, dt, T) => {
    __S = S; HT.t += dt; boy.tick(dt); const h = HAND.s;
    if (HT.st === 0) { boy.set(0); if (S.px > BOYX - 6.5 && S.px < BOYX + 1.5 && S.state === 'play') { HT.st = 1; HT.t = 0; startGust(S, true); } return; }
    if (HT.st === 1) {   // off it goes, tumbling up into the branches
      if (HT.t > 0.5) { boy.set(1); const u = clamp((HT.t - 0.5) / 1.3, 0, 1), [hx, hy] = boyHead(), x = lerp(hx, hatBranch[0], sm(u)), y = lerp(hy, hatBranch[1], u) + sin(u * Math.PI) * 0.9;
        h.look(hat, 1); h.move(hat, x, y, -1.1); h.rot(hat, u * 7); if (u >= 1) { HT.st = 2; HT.t = 0; h.rot(hat, 0.5); notice(S, hatBranch[0], 3, 1.5); } }
      return;
    }
    if (HT.st === 2 || HT.st === 3) { h.move(hat, hatBranch[0], hatBranch[1] + 0.03 * sin(T * 3), -1.1); h.rot(hat, 0.5 + 0.08 * sin(T * 2.6)); boy.set(1); return; }
    if (HT.st === 4) {   // down into his raised hand (a boy's hat, small in a man's hand), then held at his chest
      const f = S.facing, upP = [S.px + 0.22 * f, S.py + 1.95], chest = [S.px + 0.26 * f, S.py + 1.22], sz = lerp(0.52, 0.32, clamp(HT.t / 0.6, 0, 1));
      h.size(hat, sz * asp('by4'), sz);
      if (HT.t < 0.6) { const u = clamp((HT.t - 0.1) / 0.45, 0, 1); h.move(hat, lerp(hatBranch[0], upP[0], sm(u)), lerp(hatBranch[1], upP[1], sm(u)), 0.3); h.rot(hat, 0.5 * (1 - u)); }
      else { const u = clamp((HT.t - 0.6) / 0.4, 0, 1); if (W.camIn) W.camIn = null; h.move(hat, lerp(upP[0], chest[0], sm(u)), lerp(upP[1], chest[1], sm(u)), 0.3); h.rot(hat, 0);
        if (u >= 1) { HT.st = 6; HT.t = 0; S.auto = -1; } }
      return;
    }
    if (HT.st === 6) {   // he carries it back to the boy (in the hand on the near side of his walk)
      h.move(hat, S.px + 0.26 * S.facing, S.py + 1.18 + 0.02 * sin(HT.t * 9), 0.3);
      if (S.px <= BOYX + 0.85 || HT.t > 4) { S.auto = 0; S.facing = -1; touch(S, BOYX, { busy: 1.8, kneel: 1.7, reach: 1.5, alert: 0 }); HT.st = 7; HT.t = 0; }
      return;
    }
    if (HT.st === 7) {   // kneeling right in front of him: hand to head
      const [bx, by] = boyHead(), u = clamp((HT.t - 0.35) / 0.6, 0, 1), x0 = S.px - 0.3, y0 = S.py + 0.95;
      h.move(hat, lerp(x0, bx, sm(u)), lerp(y0, by, sm(u)) + sin(u * Math.PI) * 0.1, 0.3); h.rot(hat, 0);
      if (u >= 1) { HT.st = 5; HT.t = 0; h.look(hat, 0); boy.set(2); sfx('au_giggle', BOYX, S, 0.7); if (free()) { D.mode = 'hatsit'; D.t = 0; } SP.emit(bx, by + 0.1, { n: 6, spread: 0.3, up: 0.4, vs: 0.4, grav: 0.1, size: 0.04, life: 1.2 }); }
      return;
    }
    if (HT.st === 5) boy.set(HT.t < 2.6 ? 2 : HT.t < 6 ? 3 : 2);
  });

  // ---- 5. an apple for Moss
  const appleOn = [appTree.x - 1.35, g(appTree.x) + 1.95];
  W.interact({ x: appleOn[0], r: 2.0, hint: 'an apple for Moss', y: g(appleOn[0]) + 2.6, z: -1.6, when: () => AP.st === 0 && free(), onAct: (S) => {
    AP.st = 1; AP.t = 0; stepTo(S, appleOn[0] - 0.4, (S2) => { S2.facing = 1; touch(S2, appleOn[0], { busy: 0.9, reach: 0.85, alert: 0 }); AP.st = 2; AP.t = 0; sfx('au_apple', appleOn[0], S2, 0.7); D.mode = 'apple'; D.t = 0; });
  } });
  W.ticks.push((S, dt, T) => {
    AP.t += dt; farmer.tick(dt); wife.tick(dt); const h = HAND.s;
    if (AP.st === 0 || AP.st === 1) { h.look(apple, 1); h.move(apple, appleOn[0], appleOn[1] + 0.012 * sin(T * 2), -1.5); return; }
    let hp;try{__nexoraSrc.reg('god',function(){return hp;},function(v){hp=/*nexora*/v;},'hp');}catch(e){}hp=[S.px + 0.34 * S.facing, S.py + 1.3];
    if (AP.st === 2) { const u = clamp(AP.t / 0.5, 0, 1); h.move(apple, lerp(appleOn[0], hp[0], u), lerp(appleOn[1], hp[1], u), 0.35); if (AP.t > 0.9) { AP.st = 3; AP.t = 0; touch(S, S.dog.x, { busy: 1.5, kneel: 1.4, reach: 1.3, alert: 0 }); } return; }
    if (AP.st === 3) {   // offered low; Moss takes it gently
      const dx = S.dog.x, dy = S.dog.y + 0.42, u = clamp((AP.t - 0.5) / 0.6, 0, 1);
      h.move(apple, lerp(hp[0], dx + 0.3 * S.dog.facing, u), lerp(hp[1] - 0.45, dy, u), 0.4);
      if (u >= 1) { AP.st = 4; AP.t = 0; if (is3D()) { h.look(apple, 0); hold(carryApple); } D.mode = 'proud'; D.t = 0; D.px0 = S.dog.x; wife.set(1); sfx('au_laugh', APPX + 8.6, S, 0.45, { rate: 1.12 }); }
      return;
    }
    if (AP.st === 4) { if (!is3D()) h.move(apple, S.dog.x + 0.42 * S.dog.facing, S.dog.y + 0.42, 0.4); if (AP.t > 4) wife.set(0); }
  });
  // Moss keeps his apple to the end of the chapter (the 3D dog's own jaw holds it)
  W.ticks.push(() => { if (holding.what && W.dogIn !== null && W.dogIn.carry !== holding.what) W.dogIn = { carry: holding.what }; });

  // ================================================================ life that needs no help
  W.ticks.push((S, dt, T) => {
    // the wheel turns; water drips off its paddles
    wheel.a -= dt * 0.55; WL.s.rot(wheel.i, wheel.a); WL.s.rot(wheel.r, -wheel.a);
    // where the paddles bite: splashes kicked up, and rings spreading on the river
    if (Math.random() < dt * 5 && abs(S.camX - wheel.x) < 16) { WS.emit(wheel.x + (Math.random() - 0.5) * 2.4, RY + 0.35, { n: 3, spread: 0.4, up: 1.6, vs: 1.4, grav: -6, size: 0.06, life: 0.7, alpha: 0.75 }); if (Math.random() < 0.4) ring(wheel.x + (Math.random() - 0.3) * 2.6, -8.5, 1.4, 1.6, 0.4); }
    if (Math.random() < dt * 9 && abs(S.camX - wheel.x) < 16) WS.emit(wheel.x + (Math.random() - 0.3) * wR * 1.4, wheel.y + wR * (Math.random() - 0.2), { n: 1, spread: 0.2, up: -0.4, vs: 0.2, grav: -6, size: 0.04, life: 0.6, alpha: 0.5 });
    // the bears
    bear.t += dt; bear.cubT += dt;
    if (bear.st === 0 && bear.t > bear.next) { bear.st = 1; bear.t = 0; }
    if (bear.st === 1) { const lunge = bear.t < 0.35; BR.s.move(MB.i, MB.x + (lunge ? 0.25 * sin(bear.t / 0.35 * Math.PI) : 0), RY - 0.22); if (bear.t > 0.3 && !bear.got) { bear.got = true; BR.s.frame(MB.i, F('br1'), true); BR.s.frame(MB.r, F('br1'), true); ring(MB.x - 0.8, -21.5, 1.4, 1.6, 0.4); sfx('au_splash', MB.x, S, 0.4, { r: 14 }); }
      if (bear.t > 4.5) { bear.st = 0; bear.t = 0; bear.got = false; bear.next = 7 + Math.random() * 6; BR.s.frame(MB.i, F('br0'), true); BR.s.frame(MB.r, F('br0'), true); } }
    else BR.s.move(MB.i, MB.x, RY - 0.22 + 0.012 * sin(T * 1.3));
    if (bear.cub === 0 && bear.cubT > bear.cubNext) { bear.cub = 1; bear.cubT = 0; }
    if (bear.cub === 1) { const up = bear.cubT < 1.9; const n = up ? 'br4' : 'br5', hh = up ? CB.h * 1.18 : CB.h * 0.92; BR.s.frame(CB.i, F(n), true); BR.s.size(CB.i, hh * asp(n), hh); BR.s.frame(CB.r, F(n), true); BR.s.size(CB.r, hh * asp(n), -hh * 0.85);
      if (up && ((bear.cubT * 2.2) | 0) !== bear.sw) { bear.sw = (bear.cubT * 2.2) | 0; ring(CB.x - 0.35, -21.3, 0.8, 1.2, 0.4); SPB.emit(CB.x - 0.35, RY + 0.1, { n: 4, spread: 0.3, up: 1.4, vs: 1, grav: -5, size: 0.05, life: 0.7, alpha: 0.6 }); sfx('au_paw', CB.x, S, 0.35, { r: 14 }); }
      if (bear.cubT > 4.2) { bear.cub = 0; bear.cubT = 0; bear.cubNext = 3 + Math.random() * 4; BR.s.frame(CB.i, F('br3'), true); BR.s.size(CB.i, CB.h * asp('br3'), CB.h); BR.s.frame(CB.r, F('br3'), true); BR.s.size(CB.r, CB.h * asp('br3'), -CB.h * 0.85); } }
    if (abs(S.px - BEARX) < 14) S.dogAlert = Math.max(S.dogAlert || 0, 0.3);
    // the heron lifts off as we come near and flaps away downriver
    if (heron.st === 0 && S.px > HERX - 8) { heron.st = 1; heron.t = 0; notice(S, HERX, 2.5, 2); }
    if (heron.st === 1) { heron.t += dt; const u = heron.t, x = HERX + u * 3.1 + u * u * 0.35, y = RY - 0.06 + u * u * 0.34 + u * 0.7, n = (u * 4.5 | 0) % 2 ? 'lv5' : 'lv4', hh = 1.0;
      HR.s.frame(heron.i, F(n), false); HR.s.size(heron.i, hh * asp(n), hh); HR.s.move(heron.i, x, y); let hp;try{__nexoraSrc.reg('god',function(){return hp;},function(v){hp=/*nexora*/v;},'hp');}catch(e){}hp=W.gfx.project(x - 0.6, y, -9.6), off = hp[0] > 1.04 || hp[1] > 1.06; HR.s.look(heron.i, off ? 0 : 1); HR.s.look(heron.r, 0.25 * clamp(1 - u / 1.2, 0, 1)); HR.s.move(heron.r, x, RY - 0.03); HR.s.frame(heron.r, F(n), false); HR.s.size(heron.r, hh * asp(n), -hh * 0.85); if (off || u > 12) { heron.st = 2; HR.s.look(heron.i, 0); } }   // away to the right, out of the frame (never across the title, never faded)
    // salmon leap in the rapids
    for (const f of salmon) {
      f.t += dt;
      if (f.t >= 0 && f.t < dt * 1.5) { f.x = lerp(RAP0 + 2, RAP1 - 2, Math.random()); f.z = lerp(-17.5, -14, Math.random()); ring(f.x, f.z, 0.7, 1.2, 0.35); }
      if (f.t >= 0 && f.t < 1.0) { const u = f.t / 1.0, x = f.x - u * 1.0, y = RY + sin(u * Math.PI) * 0.95, n = u < 0.38 ? 'lv0' : u < 0.62 ? 'lv1' : 'lv2';
        SL.s.frame(f.i, F(n), true); SL.s.size(f.i, 0.55 * asp(n), 0.55); SL.s.move(f.i, x, y, f.z); SL.s.look(f.i, 1);
        if (u > 0.94 && !f.sp) { f.sp = true; ring(x, f.z, 0.8, 1.3, 0.4); SPL.emit(x, RY + 0.05, { n: 5, spread: 0.3, up: 1.6, vs: 1.2, grav: -6, size: 0.05, life: 0.8, alpha: 0.6 }); sfx('au_splash', x, S, 0.35, { r: 12 }); } }
      else SL.s.look(f.i, 0);
      if (f.t > 1.0) { f.t = -2.5 - Math.random() * 4.5; f.sp = false; }
    }
    // leaves on the river, the stream and the pool
    const cx = S.camX;
    for (const f of floaters) { f.x -= f.v * dt; if (f.x < cx - 36) f.x += 72; if (f.x > cx + 36) f.x -= 72; f.r += f.sp * dt; const vis = f.x < 232 && f.x > -38; FL.s.move(f.i, f.x, RY + 0.01 + 0.01 * sin(T * 1.4 + f.ph), f.z); FL.s.rot(f.i, f.r); FL.s.look(f.i, vis ? 0.95 : 0); }
    for (const f of creekL) { f.z -= f.v * dt; if (f.z < -6.4) { f.z = 8.5; f.x = CRX + (Math.random() - 0.5) * 7; } const y = lerp(RY, 0.12, (f.z + 6.5) / 15.5) + 0.012; CF.s.move(f.i, f.x + 0.15 * sin(T * 0.9 + f.ph), y, f.z); f.r += 0.4 * dt; CF.s.rot(f.i, f.r); CF.s.look(f.i, clamp((8.6 - f.z) / 1.5, 0, 1) * clamp((f.z + 6.4) / 1.2, 0, 1) * 0.95); }
    // Moss bounds through the leaf piles along the path
    for (const p of lpiles) { if (p.done || D.mode) continue; if (abs(S.dog.x - p.x) < 0.35 && S.dog.speed > 1.2) { p.done = true; burst(p.x, g(p.x) + 0.15, 26, 2.4, 0.7); S.dogJump = true; PL.s.look(p.i, 0); PL.s.look(p.flat, 1); sfx('au_jump', p.x, S, 0.55); } }
    // the camper's steps kick a few leaves
    if (W.camper && W.camper.stepped && Math.random() < 0.55 && !(S.px > CV0 && S.px < CV1)) W.puff(S.px - S.facing * 0.15, S.py + 0.04, { n: 2, size: 0.1, grow: 0, up: 0.9, vx: S.facing * 0.5, spread: 0.8, life: 1.1, alpha: 0.95, grav: -1.8, spin: 6, z: 0.35 });
    // gusts
    gust.next -= dt; if (gust.next < 0 && S.state === 'play') { gust.next = 11 + Math.random() * 9; if (!(S.px > CV0 - 2 && S.px < CV1 + 2)) startGust(S, false); }
    gust.t += dt; const ge = gust.t < 4.5 ? sin(clamp(gust.t / 4.5, 0, 1) * Math.PI) : 0; U.uWind.value *= 1 + 1.6 * ge * gust.k;
    for (const p of gl) {
      if (p.t >= p.max) { if (p.a) { GL.s.look(p.i, 0); p.a = 0; } continue; }
      p.t += dt; if (p.t < 0) continue; const u = p.t / p.max;
      p.x += p.vx * dt * (0.7 + 0.6 * sin(u * Math.PI)); const sw = sin(p.t * 3.1 * p.sw + p.ph);
      const y = p.y + sw * 0.55 + sin(p.t * 1.3 + p.ph) * 0.4 + u * 0.3; p.r += p.sp * dt;
      GL.s.move(p.i, p.x, Math.max(g(p.x) + 0.05, y), p.z); GL.s.rot(p.i, p.r); GL.s.size(p.i, p.s * (0.35 + 0.65 * abs(cos(p.t * 4 + p.ph))), p.s); GL.s.look(p.i, 0.95 * Math.min(1, u * 6) * Math.min(1, (1 - u) * 4));
    }
  });
  // nobody stays hidden: stop while the rock is over the pair (either of them) and they walk the last step out by themselves, the way they were going
  const outW = { t: 0, on: 0, d: 1 };
  W.ticks.push((S, dt) => {
    const off = () => { if (outW.on) { S.auto = 0; outW.on = 0; } outW.t = 0; };
    if (!CAVE.dir || S.state !== 'play') { off(); return; }
    const hid = (x) => abs(W.gfx.project(x, g(x) + 0.7, 0)[0] - CAVE.sx) < CAVE.hw + 0.012, h = hid(S.px) || hid(S.dog.x);
    if (abs(S.vel) > 0.25) outW.d = Math.sign(S.vel);
    if (outW.on) { outW.t += dt; if (!h || outW.t > 4) off(); return; }
    if (h && abs(S.vel) < 0.15 && S.busy <= 0) { outW.t += dt; if (outW.t > 0.3) { outW.on = 1; outW.t = 0; S.auto = outW.d; } } else outW.t = 0;
  });
  W.add(W.pillarMesh);   // over everything: it passes between the camera and the walkers
}

// ------------------------------------------------------------------ the chapter
export const autumnDef = {
  // walked: a river gorge in its full autumn colour, late afternoon into golden hour; the path goes behind the waterfall, then out to an orchard
  id: 'autumn', num: 'XVI', title: 'Emberleaf Falls', sub: 'where the leaves come down', len: LEN, start: START, min: 2.5, end: END, endKind: 'walk',
  audio: Math.max(0, audio.biomeNames.indexOf('Emberleaf')), surface: 'grass', surfaceAt: (x) => (x > BR0 && x < BR1 ? 'wood' : x > CV0 - 2 && x < CV1 + 2 ? 'rock' : 'grass'), seed: 97,
  look: { sunZ: -0.5, key: 0.3, rim: 0.75, rays: 0.32, dof: 0, cir: 0, con: 1.13, vig: 0.42, cook: 0.7, cookS: 0.05, cookV: [0.008, 0.002], cookC: [0.16, 0.1, 0.03] }, fade: '#f2c07c', fadeIn: '#ffd9a0', windAmt: 0.45,
  ground: autumnGround, cam: autumnCam, camRock: autumnPan,
  waterAt: (x) => Math.max(x < 136 ? 0.3 : 0, 1 - abs(x - CLX) / 20),
  P: { light: '#ffe2b0', shade: '#2a1a30', dir: 1,
    pine: ['#2a3a2c', '#3a5038', '#6a7a48', '#b0a060'], leaf: ['#5a2a1a', '#a0401c', '#e07a2a', '#ffc860'], trunk: ['#2a1c18', '#7a5a44'],
    rock: ['#4a4450', '#7a7280', '#b8aca0'], grass: ['#6a5a30', '#a08440', '#e0c070'], moss: '#8a8a40', snow: ['#9fb8d8', '#d8e6f2', '#ffffff'], cloud: ['#ffe8c8', '#c89a90'] },
  keys: [
    { at: 0, top: '#6aa0d0', mid: '#f2d6b0', bot: '#ffe0b0', sun: [0.71, 0.73], discC: '#fff3d8', sunR: 0.0001, glow: 0, sat: 1.14, tint: [1.02, 1, 0.96], sunC: '#ffd394', fog: '#d4a47a', amb: [0.95, 0.92, 0.9], bloom: 0.8, wind: 0.9, backMix: 0, rays: 0.3, rim: 0.75, key: 0.3 },
    { at: 0.45, top: '#6aa0d0', mid: '#f2d6b0', bot: '#ffe0b0', sun: [0.71, 0.73], discC: '#fff3d8', sunR: 0.0001, glow: 0, sat: 1.15, tint: [1.02, 0.99, 0.95], sunC: '#ffca84', fog: '#d09c70', amb: [0.95, 0.9, 0.87], bloom: 0.82, wind: 0.85, backMix: 0.2, rays: 0.32, rim: 0.78, key: 0.3 },
    { at: 0.74, top: '#6aa0d0', mid: '#f2d6b0', bot: '#ffe0b0', sun: [0.71, 0.73], discC: '#fff3d8', sunR: 0.0001, glow: 0, sat: 1.17, tint: [1.03, 0.98, 0.93], sunC: '#ffba66', fog: '#cc9068', amb: [0.96, 0.87, 0.82], bloom: 0.86, wind: 0.8, backMix: 0.65, rays: 0.36, rim: 0.85, key: 0.29 },
    { at: 1, top: '#6aa0d0', mid: '#f2d6b0', bot: '#ffe0b0', sun: [0.71, 0.73], discC: '#fff3d8', sunR: 0.0001, glow: 0, sat: 1.18, tint: [1.04, 0.97, 0.9], sunC: '#ffa656', fog: '#c8845c', amb: [0.98, 0.85, 0.78], bloom: 0.86, wind: 0.75, backMix: 1, rays: 0.36, rim: 0.9, key: 0.28 },
  ],
  story: [
    { x: 10, text: 'Grandpa’s map has a little red leaf drawn beside this gorge. He walked it every autumn for fifty years.', dur: 9 },
    { x: 60, text: 'He says the leaves don’t fall. They let go, when they’re ready.' },
    { x: 104, text: 'He told me once: give a mother bear the whole river. We gave her the whole gorge.' },
    { x: 147.5, text: 'Behind the falls the light turns to honey. This is where he asked Grandma to marry him.', dur: 9 },
    { x: 188.5, text: 'We reached the orchard as the sun went gold. I think the leaves walked us here.' },
  ],
  build: autumnBuild,
};
