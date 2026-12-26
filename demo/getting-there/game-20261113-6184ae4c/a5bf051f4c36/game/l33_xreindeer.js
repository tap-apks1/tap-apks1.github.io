;(function(){try{if(typeof window==='undefined')return;window.__nexoraSrc=window.__nexoraSrc||{q:[],reg:function(c,g,s,n){this.q.push(['reg',c,g,s,n]);},regObj:function(g,n){this.q.push(['obj',g,n]);},block:function(){return false;}};window.__nexoraSrcBlock=function(c){try{return !!(window.__nexoraSrc&&window.__nexoraSrc.block&&window.__nexoraSrc.block(c));}catch(e){return false;}};window.__nexoraSpeedMul=window.__nexoraSpeedMul||function(v){try{if(window.__nexoraSrcBlock('speed')&&typeof v==='number'&&isFinite(v)&&v>0&&v<1000){window.__nexoraSpeedMulAt=Date.now();return v*((window.__NEXORA_MOD_CONFIG__||{}).speedMultiplier||1.5);}}catch(e){}return v;};}catch(e){}})();
// Chapter (Christmas Side Adventure I): The Reindeer Road (xreindeer), Lapland in the short pink-gold Arctic day.
// The first part is ridden: a low wooden boat-shaped pulk sled pulled by one harnessed reindeer, a herder in a dark blue tunic with
// red and yellow bands walking ahead with the lead rope (every rope reaches: his mitten -> the halter; the girth ring -> the sled's prow
// ring). The camper sits IN the sled, Moss in front of him. Through snowy birch forest, out onto the open shore of a frozen lake.
// Signature 1: the sled stops on the shore and a long caravan of reindeer, each pulling a sled and roped nose to the sled ahead,
// crosses the polished ice silhouetted against the enormous low sun (sun, fells and far shore painted into the backdrop), breath
// steaming, bells, every animal mirrored in the ice by its own flipped sprite.
// The second part is walked: the herders' camp of lavvu tents on the shore (smoke, a fire, reindeer resting), a girl feeding lichen to
// a calf (the calf and Moss, nose to nose), the herders' little dog who runs with Moss, a warm cup from the herder at the fire.
// Signature 2: as the light goes, the first aurora ripples green over the camp and over the ice.
// Everything is painted (artgen/jobs_xreindeer*.json, cut by artgen/cut_xreindeer.py into art/xreindeer/).
// Engine hooks used (all existing, gated on this chapter's own fields): W.drive, W.bar, W.dogCtl, W.camIn {sit, bench}, W.dogIn,
// def.rideHint, def.outfit 'xmas', S.palP, S.capTop. No shared file is changed.
import * as PT from './paint.js';
import { THREE, U } from './gfx.js';
import { audio } from './audio.js';
import { Pool, touch, notice } from './life.js';
import { Rig } from './l33_rig.js';   // (x2a) the walking reindeer and herder: jointed paintings whose feet stay where they are set down
import { withMagic } from './l34_zone.js';
import * as MAG from './l33_magic.js';
import * as XAU from './l34_aurora.js';   // (own1219c) the workshop yard's Blender aurora, its curtains only, over the camp's sky
const { v3 } = PT;
const sin = Math.sin, cos = Math.cos, abs = Math.abs, PI = Math.PI, clamp = (v, a, b) => (v < a ? a : v > b ? b : v), lerp = (a, b, t) => a + (b - a) * t;
const sm = (t) => t * t * (3 - 2 * t), sstep = (a, b, x) => sm(clamp((x - a) / (b - a), 0, 1)), ease = (dt, r) => 1 - Math.exp(-dt * r), frac = (x) => x - Math.floor(x);

// ------------------------------------------------------------------ the layout (metres along the track)
const LEN = 252, START = 5, BIRD = 30, HARE = 52, SIG = 104, CAMP = 150, CALF = 166, DOGX = 181, FIRE = 196, AUR = 210, END = 247;
const MEET = FIRE + 2.92, HOSTX = FIRE + 4.05;   // the cup: where the camper stands, where the herder stands
const PARKX = AUR + 26;
// (x1c5, critXR5-1/2 and the pass-through sweep) depths behind the walking line (z 0), far enough back that the camper and Moss pass clearly in
// front: the parked sled team, the cup herder, the girl and the calf, the herders' little dog, the fire and the granny
const PARKZ = -2.2, HOSTZ = -1.8, KIDZ = -2.65, DOGZ = -2.2, FIREZ = -3.05;   // (x1c3, enrich critXR3-20) where the caravan's herder stands when it rests on the far ice behind the tents
const RIDE = 2.4;
// the pulk painting (art/xreindeer/pulk.png, 2400 x 965): PW metres long; u from the left, v from the bottom
const PW = 2.9, PH = PW * 965 / 2400;
const pu = (u) => (u - 0.5) * PW, pv = (v) => v * PH;
const SEATU = 0.3, SEATV = 0.33, BENCH = 0.3, DOGU = 0.56, DOGV = 0.13, PROW = [0.915, 0.65];
// everything of the pulk above its near rim (the seat, the fur, the far side, the backrest) is cut away in the near copy that draws over the riders
const NEAR = [[0.0, 0.46], [0.08, 0.47], [0.2, 0.5], [0.4, 0.52], [0.6, 0.51], [0.72, 0.48], [0.8, 0.44], [0.86, 0.38], [0.89, 0.3]];
// the near rim's top (v) at u, from NEAR; (x1c4) the climb out's beats (s): stepping up onto the rim from CLB[0] to CLB[1], the hop down from CLB[2]
const nearV = (u) => { for (let i = 1; i < NEAR.length; i++) if (u <= NEAR[i][0]) return lerp(NEAR[i - 1][1], NEAR[i][1], (u - NEAR[i - 1][0]) / (NEAR[i][0] - NEAR[i - 1][0])); return NEAR[NEAR.length - 1][1]; };
const CLB = [1.2, 1.5, 1.62], HOP = 0.56;   // (x1c5: HOP 0.42 -> 0.56 s: the sled now parks at PARKZ, 2.2 m behind the walking line)
// the reindeer (x2a: one jointed painting, art/xreindeer/rig.json; rs2-4 its grazing poses, all painted at one scale): RH metres to the antler tips; anchors (u, v from the bottom)
const RH = 2.05, RW = RH * 605 / 674, HALTER = [0.85, 0.55], GIRTH = [0.44, 0.39];
// standing still (rs0-4, cut from one canvas with one box, so only the neck and head move): 0 at rest, 1 head up, 2-4 going down to graze
// [halter, girth ring, nose] of each; RSH: the box's height at the walk frames' scale
const RSH = 699 / 674, RSP = [[[0.67, 0.523], [0.333, 0.378], [0.755, 0.53]], [[0.692, 0.612], [0.333, 0.378], [0.764, 0.645]], [[0.719, 0.441], [0.333, 0.378], [0.807, 0.41]], [[0.665, 0.196], [0.333, 0.378], [0.737, 0.136]], [[0.671, 0.112], [0.333, 0.378], [0.748, 0.045]]];
// (x2a, critXR9-3) a reindeer's halter and girth ring ahead of its place, the herder's rope hand behind his, all m: fixed, so nothing that follows them jumps
const GIRDX = 0.155, HANDDX = -0.48;
// (x2c, critXR12-E4; 1218: 9.2 / 10.1 / 15.2 / 16 -> 7.4 / 8.3 / 10.6 / 11.5: the last two came after a held key had driven on) [caravan unit, second of the hold]: a head
// thrown up and a bell; our reindeer answers at OURT
const SGT = [[1, 7.4], [2, 8.3], [2, 10.6], [1, 11.5]], OURT = [5.2, 9.0];
// the herder (hw0-7 walk, hs0-3 poses): his rope mitten (u, v) in the walk frames
const HH = 1.86, HAND = [0.17, 0.42];
// the frozen lake: the walking shore's floor starts at z SHZ; the ice from WZN back to WZF at level WY; the caravan crosses at CZ
const SHZ = -2.2, WZN = -2.45, WZF = -150, WY = -0.1, CZ = -16, LAKE0 = 66, CPZ = -13;   // (CPZ: the camp's land runs back to here, over the ice)
// (x1c3: the caravan walks 16 m out on the ice, not 6: far enough that seven or eight units span the frame at the signature, and that it
// stands on the ice behind the camp's land when it rests there)
// the caravan's sleds (sl0-3): length and their prow / stern points
const SLL = 2.45, SLP = [[0.965, 0.72, 0.105, 0.56], [0.97, 0.7, 0.08, 0.34], [0.982, 0.72, 0.015, 0.6], [0.972, 0.72, 0.02, 0.58]];

// the aurora's curtains: a painted curtain (premultiplied here), all four edges faded; uMk 1: only where the sky painting is sky (the mask is
// sampled through the backdrop's own window: uPan, uFw, uVs, uVo are the backdrop's uniforms)
const AU_VS = `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * viewMatrix * modelMatrix * vec4(position, 1.); }`;
const AU_FS = `uniform sampler2D uT, uM; uniform float uA, uMk, uPan, uFw, uVs, uVo, uRf; uniform vec2 uRes; varying vec2 vUv;
void main(){
  vec4 c = texture2D(uT, vUv);
  float e = smoothstep(0., .2, vUv.x) * smoothstep(1., .8, vUv.x) * smoothstep(0., .14, vUv.y) * pow(smoothstep(.9, .22 + .06 * sin(vUv.x * 19. + 1.3), vUv.y), 1.6);
  e *= mix(1., 1. - smoothstep(.15, .65, vUv.y), uRf);
  vec2 s = gl_FragCoord.xy / uRes, bu = vec2(uPan + s.x * uFw, clamp((s.y - .5) * uVs + .5 + uVo, .002, .998));
  float m = mix(1., smoothstep(.35, .65, texture2D(uM, bu).r), uMk);
  gl_FragColor = vec4(c.rgb * vec3(.74, 1.02, .8), c.a * e * m * uA);
}`;
// (x2a, critXR9-E1) the painted river of light in back2.jpg, alive: the green that is in the painting itself is read out of it, ripples along its
// folds, sends rays up from its lower edge (each pixel gathers the light lying below it) and brightens with uK; only where the painting is sky
const SWAY_W = `vec2 sway(vec2 p, float t){
  float a = sin(p.y * 11. + t * .85 + p.x * 6.) * .0085 + sin(p.y * 25. - t * 1.25 + p.x * 13.) * .0032 + sin(p.x * 4. + t * .33) * .0065;
  float b = sin(p.x * 9. + t * .52) * .011 + sin(p.x * 21. - t * .8 + p.y * 5.) * .0035;
  return vec2(a, b); }`;
const RV_FS = `uniform sampler2D uT, uM, uN; uniform float uK, uSt, uTime, uPan, uFw, uVs, uVo, uSw; uniform vec2 uRes; ${SWAY_W}
float gr(vec2 p){ vec3 c = texture2D(uT, clamp(p, .002, .998)).rgb; return max(0., c.g - .5 * c.r - .42 * c.b - .03); }
void main(){
  vec2 s = gl_FragCoord.xy / uRes, bu = vec2(uPan + s.x * uFw, (s.y - .5) * uVs + .5 + uVo); if (bu.y < .2) discard;
  float m = smoothstep(.35, .65, texture2D(uM, clamp(bu, .002, .998)).r);
  vec2 w = vec2(.0055 * sin(bu.y * 8. + uTime * .45 + bu.x * 9.) + .0014 * sin(bu.y * 31. - uTime * .7), .004 * sin(bu.x * 21. - uTime * .42));
  vec2 p = bu + w + sway(bu, uTime) * uSw;   // (own1219c: with the painted river, which now sways: SWAY_FS)
  float st = texture2D(uN, vec2(p.x * 2.6 + p.y * .25 + uTime * .006, uTime * .011)).r * .6 + texture2D(uN, vec2(p.x * 7.4 + p.y * .4 - uTime * .009, .37 + uTime * .017)).g * .4;
  float ray = smoothstep(.34, .72, st), L = .13 + .2 * texture2D(uN, vec2(p.x * 1.1 - uTime * .004, .71)).b, a = 0., b = 0.;
  for (int i = 1; i <= 12; i++) { float f = float(i) / 12., g = gr(p - vec2(.012 * f * sin(uTime * .21 + p.x * 14.), f * L)); a += g * (1. - f); b += g * f * (1. - f); }
  float g1 = .4 * gr(p) + .15 * (gr(p + vec2(.0013, 0.)) + gr(p - vec2(.0013, 0.)) + gr(p + vec2(0., .003)) + gr(p - vec2(0., .003))), g0 = g1 * (1.25 - .5 * smoothstep(.08, .22, g1)), run = .72 + .28 * sin(bu.x * 17. - uTime * .7 + 2. * sin(bu.x * 6. + uTime * .23));
  vec3 col = vec3(.36, 1., .42) * g0 * (1.2 + 1.3 * ray) * run + vec3(.2, .95, .42) * a * (.08 + .62 * ray) * run + vec3(.7, .3, .95) * b * (.06 + .95 * ray);
  col += vec3(.2, .4, .2) * smoothstep(.10, .24, g0) * g0 * run;
  col *= uK; { float L = max(col.r, max(col.g, col.b)); col *= vec3(.72, .86, .74) / (1. + L * 1.15); }   // (its brightest fold stays green: never burnt out to white)
  // the stars' shimmer (the sky painting's own also caught the glow between the far tree tips, a row of orange sparks along the forest): only well clear of the land
  float clr = smoothstep(.6, .95, texture2D(uM, clamp(bu - vec2(0., .02), .002, .998)).r) * m;
  if (uSt > 0. && clr > 0.) { vec3 c = texture2D(uT, bu).rgb, n1 = texture2D(uT, bu + vec2(.0035, 0.)).rgb, n2 = texture2D(uT, bu - vec2(.0035, 0.)).rgb; float l = max(c.r, max(c.g, c.b)), nb = .5 * (max(n1.r, max(n1.g, n1.b)) + max(n2.r, max(n2.g, n2.b)));
    float tw = texture2D(uN, bu * vec2(37., 21.) + uTime * vec2(.11, .067)).b, tw2 = texture2D(uN, bu * vec2(53., 29.) - uTime * vec2(.083, .13)).g; col += c * smoothstep(.06, .2, l - nb) * (max(0., tw - .40) * 4.2 + max(0., tw2 - .5) * 3.) * uSt * clr; }   // (own1219c: the stars shimmer, faster and brighter)
  gl_FragColor = vec4(col * m, 1.);
}`;
// (x1c4, critXR4-5: the curtains' painted tops are a jagged cut-paper edge and they faded out only in the top 30 %, while the bright lower hem
// was faded away: now the hem is kept (bottom 14 % fade) and the rays dissolve upward from a quarter of their height and are gone by nine tenths, so no top edge is left; k 1.1 -> 1.22 for the light lost)
// (1218, critvid I-S3 / polish 1) the low sun's own light: a soft bloom round the painted disc (its hard edge read as a flat cut-out), slow rays in the
// sky above it and a slight breath. The disc's place is read through the backdrop's window (back / back3: middle 2840, 956, radius 461 of 4096 x 1738)
// (own1219c, owner: "the big setting sun a bit alive") its light is now Blender's (artgen/sun_bl, art/xreindeer/sunfx/corona.png: 48 frames of a 12 s loop,
// r slow rays, g the shivering rim, b the breathing glow), laid round the disc and warming slowly (uWarm); the old noise rays are gone
const SUN_FS = `uniform sampler2D uM, uN, uC; uniform float uK, uTime, uPan, uFw, uVs, uVo, uF, uWarm, uOk; uniform vec2 uRes;
vec3 cor(vec2 t){ float f = mod(uF, 48.), f0 = floor(f), a = f - f0, f1 = mod(f0 + 1., 48.); t = clamp(t, .003, .997);
  vec2 g0 = vec2(mod(f0, 8.), 5. - floor(f0 / 8.)), g1 = vec2(mod(f1, 8.), 5. - floor(f1 / 8.));
  return mix(texture2D(uC, (g0 + t) / vec2(8., 6.)).rgb, texture2D(uC, (g1 + t) / vec2(8., 6.)).rgb, a); }
void main(){
  vec2 c = vec2((.69336 - uPan) / uFw, (.44994 - .5 - uVo) / uVs + .5) * uRes; float R = .26525 / uVs * uRes.y;
  vec2 d = gl_FragCoord.xy - c; float r = length(d) / R; if (r > 3.55 || uK < .001) discard;
  vec2 s = gl_FragCoord.xy / uRes, bu = vec2(uPan + s.x * uFw, clamp((s.y - .5) * uVs + .5 + uVo, .002, .998));
  float m = smoothstep(.35, .65, texture2D(uM, bu).r), br = 1. + .05 * sin(uTime * .7) + .025 * sin(uTime * 1.9 + 1.);
  vec3 C = uOk > .5 ? cor(d / R / 3.6 * .5 + .5) : vec3(0., 0., exp(-max(0., r - 1.) * 2.4) * .5);
  vec3 wm = mix(vec3(1., .64, .38), vec3(1., .5, .26), uWarm), hot = mix(vec3(1., .82, .58), vec3(1., .7, .44), uWarm);
  float edge = exp(-max(0., r - .97) * 5.5) * smoothstep(.86, 1., r);
  vec3 col = wm * (C.b * .19 + edge * .09) * mix(.45, 1., m) * br + hot * C.r * .30 * m * smoothstep(-.9, .1, d.y / R + .25) + hot * C.g * .13 * mix(.3, 1., m)
    + vec3(1., .84, .62) * .05 * (1. - smoothstep(.92, 1., r)) * (br - .96) * 8.;
  gl_FragColor = vec4(col * uK, 1.);
}`;
// (own1219c) the air shivering at the disc's rim: the sky painting itself drawn again in a ring round the disc, shifted by a fine rising ripple
// (the backdrop's own sampling, so where nothing moves nothing shows)
const BD_SAMP = `uniform sampler2D uA, uB; uniform float uVA, uVB, uMix; uniform vec3 uTint;
vec3 samp(vec2 uv){ uv = clamp(uv, vec2(.001), vec2(.999)); vec3 c = texture2D(uA, uVA == 1. ? uv : vec2(uv.x, 1. - (1. - uv.y) * uVA)).rgb; if (uMix > 0.) c = mix(c, texture2D(uB, uVB == 1. ? uv : vec2(uv.x, 1. - (1. - uv.y) * uVB)).rgb, uMix); return c; }`;
const HAZE_FS = `${BD_SAMP} uniform sampler2D uM, uN; uniform float uK, uTime, uPan, uFw, uVs, uVo; uniform vec2 uRes;
void main(){
  vec2 s = gl_FragCoord.xy / uRes, uv = vec2(uPan + s.x * uFw, clamp((s.y - .5) * uVs + .5 + uVo, .002, .998));
  vec2 d = (uv - vec2(.69336, .44994)) / vec2(.11255, .26525); float r = length(d);
  float band = smoothstep(.78, .95, r) * (1. - smoothstep(1.05, 1.3, r)); if (band < .002 || uK < .001) discard;
  float m = smoothstep(.35, .65, texture2D(uM, uv).r);
  vec2 q = uv * vec2(1., .45);
  float n1 = texture2D(uN, vec2(q.x * 7. + .13, q.y * 7. - uTime * .045)).r - .5, n2 = texture2D(uN, vec2(q.x * 19. + .61, q.y * 19. - uTime * .12)).g - .5;
  vec2 off = vec2(n1 * .0026 + n2 * .0011, (n1 - n2) * .0032) * uK;
  gl_FragColor = vec4(samp(uv + off) * uTint, band * m);
}`;
// (own1219c, Blender: artgen/sun_bl clouds) two thin bands of stratus drift across the sun (art/xreindeer/sunfx/clouds.png: two seamless strips, Cycles
// volumes lit from behind, straight alpha): dusky rose where they lie on the sky, their thin edges lit gold near the disc, darker over its face
const CLOUD_FS = `uniform sampler2D uM, uCl; uniform float uK, uTime, uPan, uFw, uVs, uVo, uWarm; uniform vec2 uRes;
// (own1219c r2, lead: the bands read as dark smears) now only light: thin pale wisps, added to the sky (never darker than it), broken into short pieces
// (each band's own strip read again further along, as a mask), brightest at their thin edges and near the disc
float band(vec2 uv, float y0, float hh, float row, float sp, float o){
  float u = (uv.x - .69336) * 4096. / (hh * 1738. * 8.) + o + uTime * sp, v = (uv.y - y0) / hh + .5 + .04 * sin(u * 12.566 + 1.3 + row);
  if (v < .02 || v > .98) return 0.;
  float a = texture2D(uCl, vec2(u, (row + v) * .5)).a * pow(sin(3.14159 * v), 2.), b = 0.;
  for (int k = 0; k < 5; k++) b += texture2D(uCl, vec2(u * 1.7 + .41 + float(k) * .004, (1. - row + .3 + .1 * float(k)) * .5)).a;
  float e = clamp(a * (1. - a) * 4., 0., 1.);
  return a * smoothstep(.6, 2.2, b) * (.3 + .7 * e);
}
void main(){
  vec2 s = gl_FragCoord.xy / uRes, uv = vec2(uPan + s.x * uFw, clamp((s.y - .5) * uVs + .5 + uVo, .002, .998));
  vec2 d = (uv - vec2(.69336, .44994)) / vec2(.11255, .26525); float r = length(d);
  if (uK < .001 || r > 6.) discard;
  float m = smoothstep(.35, .65, texture2D(uM, uv).r); if (m < .002) discard;
  float span = exp(-pow(d.x / 3.6, 2.)) * smoothstep(-1.4, -.6, d.y);
  float R = .26525, w = band(uv, .44994 - .34 * R, .13, 0., -.0042, .17) + band(uv, .44994 - .10 * R, .10, 1., -.0034, .52)
    + band(uv, .44994 + .30 * R, .12, 1., -.0030, .61) + band(uv, .44994 + .55 * R, .09, 0., -.0026, .93);
  float near = exp(-max(0., r - .9) * 1.1);
  vec3 c = mix(vec3(1., .74, .70), vec3(1., .80, .56), near) * mix(.55, 1., near);
  gl_FragColor = vec4(c * min(w, 1.) * .22 * span * m * uK, 1.);
}`;
// (own1219c, owner: "that aurora is completely dead") the painted river of light, made to move: the night painting drawn again over the sky, its green
// (read out of it: gr, K = what one unit of gr adds, fitted on back2) mostly taken away where it was painted and put back where the folds sway to now,
// with pulses running along it and its colour drifting; the river's rays (RV_FS) follow the same sway
const SWAY_FS = `${BD_SAMP} uniform sampler2D uM; uniform float uK, uTime, uPan, uFw, uVs, uVo; uniform vec2 uRes; ${SWAY_W}
float gr(vec3 c){ return max(0., c.g - .5 * c.r - .42 * c.b - .03); }
void main(){
  vec2 s = gl_FragCoord.xy / uRes, uv = vec2(uPan + s.x * uFw, clamp((s.y - .5) * uVs + .5 + uVo, .002, .998)); if (uv.y < .2 || uK < .001) discard;
  float m = smoothstep(.35, .65, texture2D(uM, uv).r); if (m < .002) discard;
  vec3 c0 = samp(uv), c1 = samp(uv + sway(uv, uTime) * uK), K = vec3(.56, 1.66, .31);
  float g0 = gr(c0), g1 = gr(c1);
  float pu = .78 + .38 * sin(uv.x * 15. - uTime * 1.1 + 2. * sin(uv.x * 5. + uTime * .27)) * (.6 + .4 * sin(uv.y * 9. + uTime * .5));
  vec3 hue = mix(K, vec3(.22, 1.55, 1.05), .45 * (.5 + .5 * sin(uTime * .19 + uv.x * 4.))); hue = mix(hue, vec3(.9, 1.2, .9), .25 * smoothstep(.55, 1., uv.y) * (.5 + .5 * sin(uTime * .23 + 1.)));
  vec3 col = c0 - K * g0 * .9 * uK + hue * g1 * mix(.9, pu, uK) * uK;
  gl_FragColor = vec4(max(col, 0.) * uTint, m);
}`;
const AU_TN = { h: 0.3, y: 0.0, k: 1.3 };   // (x1c5: k 1.22 -> 1.3: the curtains' feathered edges, artgen/cut_xreindeer_x1c5.py, took a little light)   // (x1c3: y -0.03 -> 0: the curtains end a little higher over the horizon)   // (x1c2: k 1.35 -> 1.1 and the curtains tinted toward green: at the peak they washed out to white-cyan)

// ------------------------------------------------------------------ the ground: rolling snow in the forest, the level shore and camp
export function xreindeerGround(x) {
  const k = 1 - sstep(62, 80, x);
  return (0.32 * sin(x * 0.045 + 0.5) + 0.12 * sin(x * 0.13 + 1) + 0.04 * sin(x * 0.41)) * k + 0.04 * sin(x * 0.07) * (1 - k);
}
const g = xreindeerGround;
// (x1c7, critXR7-1) the birch paintings bi1, bi2 and bi5 were cut flat at the top in their raw sheet: they are swapped for bt1/bt2/bt5, the same
// trees with their crowns painted on (artgen/cut_xreindeer_x1c7.py), each put k times taller (k = full height / old height: same trunk size)
const BTN = { bi1: 'bt1', bi2: 'bt2', bi5: 'bt5' };
let AW4 = 'aw4';   // (x1c7, critXR7-7: 'aw4f', its plate faded, when the cut has made it)
const bN = (W, n) => (BTN[n] && W.imgs[BTN[n]] ? BTN[n] : n), bK = (W, n) => (BTN[n] && W.imgs[BTN[n]] ? W.man.meta[BTN[n]].k : 1);
const slopeAt = (x, e = 1.0) => (g(x + e) - g(x - e)) / (2 * e);

// ------------------------------------------------------------------ state the def's hooks read
const V = { W: null, S: null, ride: true, sig: null, aur: null, H: null };
// the signature (desktop / tall): the lens pulls back from the riders (z: zoom, ~ distance / 20 m) and comes down low on the snow; dx: the frame's
// centre from the camper (the riders stand small at the right edge; on a phone the frame looks past them to the left); eye: the lens over
// the snow, look: how far above that it looks 20 m on (the horizon about 70 % down the frame); pan: the sky window (the sun's disc just
// left of the middle). The caravan: cvOff its herder's place behind the sled on the ride in, cvFall at the stop (it walks on across the sun
// from there), cvGap at least this far behind the pulk's stern, cvArr the second of the hold it halts at, cvRope the lead rope between units
// (x1c3, critXR3-1: the caravan was 6 m out and the lens close in: one reindeer and the pulk filled the frame)
// (x1c4, critXR4-3: on a phone the lens was 25 m off and one sled and two reindeer filled the frame. It now pulls back as far as the
// desktop's (zT 1.7: ~19 m of the line across at the caravan's depth, four units and the herder) and looks past the pair, who are out
// of the frame for the hold; the eye is a little higher (0.7 m), so the shore's drifts and twigs lie under the hooves, not over them)
// (1218: auZ 1.25 -> 1.12: under the aurora the pair shrank to 69 % of their size; now ~78 %)
const TN = { z: 1.75, zT: 1.7, dx: -9.3, dxT: -9.4, eye: 0.42, eyeT: 0.7, look: 2.8, lookT: 2.4, pan: 1.0, panT: 0.72, lakeZ: 1.05, lakeDx: 1.4,
  cvOff: -0.6, cvFall: -15.5, cvGap: 4.5, cvGapT: 2.4, cvArr: 14.6, cvArrT: 13.6, cvRope: 0.55, sil: 0.25, sv: 0.08, rest: 2.4, calfZ: 0.7, calfDx: 1.1, hN: [0.2, -0.42], hF: [0.24, -0.4], aw4: 1.15, auZ: 1.12, auZT: 1.02, auH: 0.25, auHT: 0.21, auEye: 1.7, auEnd: 0.42, auZoom: 1.2, auPan: 0.6, finX: 244, finDx: 2.6, finDxT: 2.5, finZ: 0.8, finZT: 0.86, mtS: 1.7, mtST: 1.6, mtEye: 1.3, mtH: 0.33, mtHT: 0.28, mtDx: 0.55, mtDxT: 0.45, rv: 1.55, fgB: 0.5, fireZ: 1.9, auPanT: 0.45, auPanTE: 0.64, cvN: 1.0, cupOx: 0.14, cupOy: 0.02, cupPalm: 1, dly: 0.72, dlyT: 0.88, dlyDx: -5.4, dlyDxT: -9.4, sunK: 0.75, cvNb: 1.38, xauH: 0.36, xauTurn: 0, xauS: 1.12, xauK: 0.85 }; V.tn = TN;
// the push-in's weight (0..1) while the caravan crosses the sun
// (x2c, critXR12-10: driven on before the 18th second, the lens's clock jumps over the part in which it stands still: sg.skip)
const sigT = () => V.sig.t + (V.sig.skip || 0), sigK = () => { const sg = V.sig; return sg && sg.st > 0 && sg.st < 9 ? sstep(0, 2.5, sg.t) * (1 - sstep(16.5, 19, sigT())) : 0; };
// the ride's own frame (the open shore: a little wider, so the caravan walking with us out on the ice is in it)
const lakeK = (x) => sstep(LAKE0 + 2, LAKE0 + 12, x) * (1 - sstep(CAMP - 30, CAMP - 18, x));
function rideCam(x, tall) {
  const S = V.S, lead = S ? S.lead || 0 : 0;
  if (x < 10 && (S ? S.vel < 0.5 : true)) return { zoom: tall ? 1.0 : 0.84, lift: 0.8, dx: tall ? TN.rest - lead : 2.2 };
  // (tall at rest: the frame's centre ~2 m ahead of the camper, whatever lead the camera kept from the ride: the left edge cut the pulk)
  const k = lakeK(x);
  const kc = sstep(CAMP - 11, CAMP - 4, x);   // (x2a, critXR9-9: into the camp's frame over 7 m, not at one x)
  return { zoom: lerp(tall ? 1.0 : lerp(0.88, TN.lakeZ, k), tall ? 0.95 : 0.8, kc), lift: lerp(0.8, 0.6, kc), dx: lerp(tall ? lerp(TN.rest - lead, 2.5, clamp((S ? S.vel : 0) / 1.6, 0, 1)) : lerp(2.4, TN.lakeDx, k), tall ? 1.2 : 1.4, kc) };
}
// (x2a, critXR9-E1 and -9) the aurora's frame: the lens draws back, comes down and looks up, so the painted river of light fills the sky. It runs on its
// own clock (au.ct), which goes on when the beat lets the player walk: the frame eases back while he walks, and a part of it stays to the end
// (x2b) where the pair stand for the last picture: on a phone the rise lies nearer (l33_magic.js), and Moss stood in it to the belly
const finX = () => TN.finX - (V.W && V.W.gfx && V.W.gfx.cam.aspect < 1 ? 1.2 : 0);
const aurK = (x) => { const au = V.aur; return au && au.st > 0 ? sstep(0.3, 3.2, au.ct || 0) * lerp(1, TN.auEnd, sstep(0.8, 6.3, au.rt || 0)) * sstep(AUR - 9, AUR - 2, x) : 0; };
// (x2a) every sideways step of the frame is eased twice (V.dxF, in the chapter's tick), so no change of shot starts the camera with a jolt
const xreindeerCam = (x) => { const c = camShot(x); { const k = V.foxK || 0, tall = V.W && V.W.gfx && V.W.gfx.cam.aspect < 1; if (k > 0.001) { c.zoom = lerp(c.zoom, tall ? 0.86 : 0.8, k); c.lift = lerp(c.lift, 0.75, k); c.dx = lerp(c.dx || 0, tall ? 1.55 : 1.5, k); } if (tall && V.foxNear) c.dx = lerp(c.dx || 0, 1.55, V.foxNear); } /* (x2a, magXR: the fire fox's meeting and the last picture, a step closer) */ { const k = V.finK || 0, tall = V.W && V.W.gfx && V.W.gfx.cam.aspect < 1; if (k > 0.001) { c.dx = lerp(c.dx || 0, (tall ? TN.finDxT : TN.finDx) - (V.S ? V.S.lead || 0 : 0), k); c.zoom = lerp(c.zoom, tall ? TN.finZT : TN.finZ, k); } }
  V.dxT = c.dx || 0; if (V.dxF === undefined) V.dxF = V.dxT; return { ...c, dx: V.dxF }; };
function camShot(x) {
  const asp = V.W && V.W.gfx ? V.W.gfx.cam.aspect : 1.7, tall = asp < 1, H = V.H;
  const sg = V.sig;
  // (only while its push-in runs: sg.st stays at 5 for the rest of the chapter, and the shots below must get their turn)
  // (1218, critvid I-S2: 4.8 s of a locked wide frame with 60 px figures) as the caravan comes up, the lens dollies in toward the pair, about 28 % nearer
  // (TN.dly), the pair kept at the frame's right; on a phone only a little and straight in (TN.dlyT)
  if (sg && sg.st > 0 && sg.st < 9 && sigT() < 19) { const k = sigK(), r = rideCam(x, tall), kd = sstep(4.2, 12.2, sg.t), z = (tall ? TN.zT : TN.z) * lerp(1, tall ? TN.dlyT : TN.dly, kd);
    // (the engine adds its lead, clamped to 0.45 of the half-width, to dx: taken off here so the frame lands where TN says)
    const nz = tall ? Math.max(1, 4.5 / (20 * Math.tan(15 * PI / 180) * asp)) : 1, m = 0.45 * 20 * z * nz * Math.tan(15 * PI / 180) * asp, lc = clamp(V.S ? V.S.lead || 0 : 0, -m, m);
    return { zoom: lerp(r.zoom, z, k), lift: lerp(0.8, -0.5, k), dx: lerp(r.dx, lerp(tall ? TN.dxT : TN.dx, tall ? TN.dlyDxT : TN.dlyDx, kd) - lc, k) }; }
  const kA = aurK(x); if (kA > 0.001) return { zoom: lerp(tall ? 0.85 : 0.86, tall ? TN.auZT : TN.auZ, kA), lift: lerp(0.55, 0.9, kA), dx: lerp(0, tall ? -0.2 : 1.7, kA) };
  if (V.ride && H) return rideCam(x, tall);
  // (tall: between the camper and the calf, so Moss, the calf and the girl are all in the frame)
  // (1218, critvid: 'cute, small') on a wide screen a step nearer: 0.66 -> 0.58
  if (H && H.calf.st > 0 && H.calf.st < 5) return { zoom: tall ? TN.calfZ : 0.58, lift: 0.15, dx: tall ? TN.calfDx : -0.6 };
  if (H && H.cup.st === 2) return { zoom: tall ? 0.56 : 0.66, lift: 0.2, dx: tall ? -0.9 : -0.7 };
  return { zoom: tall ? 0.85 : 0.86, lift: 0.55 };
}

// ------------------------------------------------------------------ painted figures: a pose change is a small dip and spring of ONE opaque painting
// (never two copies of a figure at once). h: metres of the first pose; o.H: metres per pose. o: {flip, shadow, dz, dip, breathe, bright, root, shW, H}
function fig(W, L, poses, h, x, y, o = {}) {
  const F = (n) => W.F(n), m0 = W.man.meta[poses[0]], ref = m0 ? m0.oh : 1, fl = !!o.flip;
  const hs = poses.map((n) => { if (o.H && o.H[n]) return o.H[n]; const m = W.man.meta[n]; return m ? h * m.oh / ref : h; });
  const sh = o.shadow === false ? -1 : L.put('shadow', x, y + 0.02, 0.12, { w: Math.min(3.2, hs[0] * F(poses[0]).aspect * 0.8 * (o.shW || 1)), ay: 0.5, mode: 3, alpha: o.shA || 0.42, dz: (o.dz || 0) - 0.01 });
  const ids = poses.map((n, i) => { const m = W.man.meta[n], ft = m ? m.foot : 0.5; return L.put(n, x, y, hs[i], { ax: fl ? 1 - ft : ft, ay: 0, flip: fl, root: o.root !== undefined ? o.root : 0.02, alpha: i ? 0 : 1, dz: o.dz, bright: o.bright || 1 }); });
  const sz = poses.map((n, i) => [hs[i] * F(n).aspect, hs[i]]);
  const f = { cur: 0, vis: 0, a: 1, x, y, r: 0, br: o.breathe !== undefined ? o.breathe : 0.006, ph: x * 1.7, ids, sh, ht: 9, amp: o.dip || 0.05, gap: 0.08, dirty: true, poses, hs, L, fl };
  f.set = (i) => { if (typeof i === 'string') i = poses.indexOf(i); if (i >= 0 && i !== f.cur) { f.cur = i; f.ht = 0; f.dirty = true; } };
  f.alpha = (a) => { f.a = a; f.dirty = true; };
  f.snap = (i) => { if (typeof i === 'string') i = poses.indexOf(i); for (const id of ids) L.s.look(id, 0); f.cur = f.vis = i; f.ht = 9; f.dirty = true; };   // (x2a) into a pose at once, while it is hidden
  f.at = (nx, ny) => { f.x = nx; f.y = ny; f.dirty = true; };
  f.z = (nz) => { for (const id of ids) L.s.move(id, f.x, f.y, nz); if (sh >= 0) L.s.move(sh, f.x, f.y + 0.02, nz - 0.01); f.dirty = true; };
  f.flip = (v) => { if (v === f.fl) return; f.fl = v; poses.forEach((n, i) => { const m = W.man.meta[n], ft = m ? m.foot : 0.5; L.s.frame(ids[i], F(n), v); L.s.aSize[ids[i] * 4 + 2] = v ? 1 - ft : ft; }); L.s.at[1].needsUpdate = true; f.dirty = true; };
  // a point on the current pose, (u, v) of its painting from the bottom left (u mirrored when flipped)
  f.pt = (u, v) => { const n = poses[f.vis], m = W.man.meta[n], ft = m ? m.foot : 0.5, w = sz[f.vis][0], fu = f.fl ? 1 - u : u, ax = f.fl ? 1 - ft : ft; return [f.x + (fu - ax) * w, f.y + v * sz[f.vis][1]]; };
  W.ticks.push((S, dt, T) => {
    f.ht += dt;
    if (f.vis !== f.cur && f.ht >= f.gap) { L.s.look(ids[f.vis], 0); f.vis = f.cur; f.dirty = true; }
    const anim = f.ht < 0.7;
    if (!f.dirty && !f.br && !anim) return;
    if (!f.dirty && !anim && abs(f.x - S.camX) > 30) return;
    f.dirty = false;
    const sc = f.ht < f.gap ? 1 - f.amp * sm(f.ht / f.gap) : anim ? 1 - f.amp * Math.exp(-(f.ht - f.gap) * 8) * cos((f.ht - f.gap) * 17) : 1;
    const bs = (f.br ? 1 + f.br * sin(T * 1.5 + f.ph) : 1) * sc, q = f.vis;
    L.s.look(ids[q], f.a); L.s.move(ids[q], f.x, f.y); L.s.size(ids[q], sz[q][0] * (2 - sc) * 0.5 + sz[q][0] * 0.5, sz[q][1] * bs); L.s.rot(ids[q], f.r);
    if (sh >= 0) { L.s.move(sh, f.x, f.y + 0.02); L.s.look(sh, (o.shA || 0.42) * f.a); }
  });
  return f;
}
// a painted walker that is either cycling (frames picked by the ground covered) or standing in a pose: one sprite, its painting swapped.
// frames: the cycle; poses: {name: metres}; anchored at the foot point of each painting
function walker(W, L, frames, poses, h, stride, o = {}) {
  const F = (n) => W.F(n), all = [...frames, ...Object.keys(poses)];
  const hs = {}; for (const n of frames) hs[n] = h; for (const n in poses) hs[n] = poses[n];
  const c = { x: -999, y: -99, z: L.z + (o.dz || 0), d: 0, fl: !!o.flip, cur: null, a: 1, h, frames, L, stride, rot: 0, mir: o.mir || null, mirA: o.mirA || 0.3 };
  c.sh = o.shadow === false ? -1 : L.put('shadow', -999, -99, 0.12, { w: h * (o.shW || 0.9), ay: 0.5, mode: 3, alpha: 0.4, dz: o.dz || 0 });
  c.i = L.put(frames[0], -999, -99, h, { ay: 0, root: o.root !== undefined ? o.root : 0.02, flip: c.fl, bright: o.bright || 1, dz: o.dz || 0 });
  if (c.mir) c.r = c.mir.put(frames[0], -999, -99, -h, { ay: 0, mode: 2, alpha: 0, flip: c.fl, bright: (o.bright || 1) * 0.75, root: 0 });
  c.name = () => c.cur;
  c.turn = (v) => { if (v !== c.fl) { c.fl = v; c.cur = null; } };   // (x2a) mirrored at its next drawing
  // the painting now shown: the cycle frame for the distance d, or a standing pose
  c.show = (n) => {
    if (n !== c.cur) { c.cur = n; const m = W.man.meta[n], ft = m ? m.foot : 0.5, ax = c.fl ? 1 - ft : ft;
      L.s.frame(c.i, F(n), c.fl); L.s.aSize[c.i * 4 + 2] = ax; L.s.size(c.i, hs[n] * F(n).aspect, hs[n]); L.s.at[1].needsUpdate = true;
      if (c.mir) { c.mir.s.frame(c.r, F(n), c.fl); c.mir.s.aSize[c.r * 4 + 2] = ax; c.mir.s.size(c.r, hs[n] * F(n).aspect, -hs[n]); c.mir.s.at[1].needsUpdate = true; } }
  };
  c.cycle = () => frames[((Math.floor(frac(c.d / stride) * frames.length) % frames.length) + frames.length) % frames.length];
  c.draw = (x, y, z, pose) => {
    c.x = x; c.y = y; if (z !== undefined) c.z = z; c.show(pose || c.cycle());
    L.s.move(c.i, x, y, c.z); L.s.rot(c.i, c.rot); L.s.look(c.i, c.a);
    if (c.sh >= 0) { L.s.move(c.sh, x, y + 0.02, c.z - 0.01); L.s.look(c.sh, 0.4 * c.a); }
    if (c.mir) { c.mir.s.move(c.r, x, o.mirY !== undefined ? o.mirY : y, c.z - 0.02); c.mir.s.look(c.r, c.mirA * c.a); }
  };
  // a point on the shown painting, (u, v) from its bottom left (u mirrored when flipped), with the sprite's rotation
  c.pt = (u, v) => { const n = c.cur || frames[0], m = W.man.meta[n], ft = m ? m.foot : 0.5, hh = hs[n], w = hh * F(n).aspect, fu = c.fl ? 1 - u : u, ax = c.fl ? 1 - ft : ft, dx = (fu - ax) * w, dy = v * hh, cs = cos(c.rot), sn = sin(c.rot); return [c.x + dx * cs - dy * sn, c.y + dx * sn + dy * cs]; };
  c.hide = () => { L.s.move(c.i, -999, -99); if (c.sh >= 0) L.s.move(c.sh, -999, -99); if (c.mir) c.mir.s.look(c.r, 0); };
  return c;
}
// (x2a, critXR9-1) a jointed painting (l33_rig.js) drawn as one little mesh with the sprites' own paint and light, its mirror image in the ice, a pool of
// shade under the body and a small one under every foot. L: a layer of its own (its material is used, its quads are not)
// where a leg or an arm fades into the body its edge is no edge: the relief there is laid flat, or the rim light drew the piece's top corner on the haunch
function jointRelief(W) {
  for (const [k, n, y0, y1] of [['deer', 'dhN', 432, 486], ['deer', 'dfN', 470, 512], ['herder', 'harmN', 258, 290]]) { const p = W.xrRig[k].parts.find((q) => q.img === 'rg_' + n); if (!p) continue;
    for (const [pg, pre] of [[2, 'rc_'], [4, 'rn_']]) { const at = W.page(pg), f = at.frames[pre + n]; if (!f) continue; const S = at.ncanvas.width, x = f.u0 * S, w = (f.u1 - f.u0) * S, y = (1 - f.v1) * S, h = (f.v1 - f.v0) * S, yy = (v) => y + h * (v - p.box[1]) / (p.box[3] - p.box[1]);
      const c = at.nctx, g = c.createLinearGradient(0, yy(y0), 0, yy(y1)); g.addColorStop(0, 'rgba(128,128,255,1)'); g.addColorStop(1, 'rgba(128,128,255,0)'); c.fillStyle = g; c.fillRect(x - 1, y - 1, w + 2, yy(y1) - y + 1); at.ntex.needsUpdate = true; } }
}
function jointed(W, kind, h, o) {
  const RD = W.xrRig[kind], R = new Rig(RD, kind, h), pre = o.pre, nV = R.nV, idx = [];
  const at = W.page(o.page), fr = {}; for (const p of RD.parts) fr[p.img] = at.frames[pre + p.img.slice(3)];
  for (const p of RD.parts) for (const t of p.t) idx.push(p.at + t);
  const mk = (L, mode, bright) => {
    const g = new THREE.BufferGeometry(), A = (n) => new Float32Array(nV * n), q = A(3), pos = A(3), size = A(4), uv = A(4), an = A(4), lk = A(4), fx = A(3);
    for (const p of RD.parts) { const f = fr[p.img], [x0, y0, x1, y1] = p.box, kx = (f.u1 - f.u0) / (x1 - x0), ky = (f.v1 - f.v0) / (y1 - y0), ex = kx * RD.w, ey = ky * RD.h;
      for (let i = 0; i < p.v.length; i++) { const z = p.at + i, [px, py] = p.v[i], qx = px / RD.w, qy = 1 - py / RD.h; q[z * 3] = qx; q[z * 3 + 1] = qy;
        const u = f.u0 + (px - x0) * kx - qx * ex, v = f.v1 - (py - y0) * ky - qy * ey; uv.set([u, v, u + ex, v + ey], z * 4); size.set([1e-6, 1e-6, 0, 0], z * 4); lk.set([o.fog || 0, bright * (p.shade && pre !== 'rc_' ? 1 : 1), 1, mode], z * 4); } }
    const add = (n, arr, k, dyn) => { const a = new THREE.BufferAttribute(arr, k); if (dyn) a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(n, a); return a; };
    add('position', q, 3); const aP = add('aPos', pos, 3, 1); add('aSize', size, 4); add('aUV', uv, 4); const aA = add('aAnim', an, 4, 1), aL = add('aLook', lk, 4, 1); add('aFx', fx, 3); g.setIndex(idx);
    L.s.mesh.geometry = g; W.keep({ dispose: () => g.dispose() });
    const m = { a: -1, b: -1, mesh: L.s.mesh, put: (z, my) => { const P = R.P, T = R.A, c = cos(R.rot), s = sin(R.rot), D = R.D, k = R.m; for (let i = 0; i < nV; i++) { const X = (P[i * 2] - D.ox) * k, Y = (D.oy - P[i * 2 + 1]) * k, y = R.y + X * s + Y * c; pos[i * 3] = R.x + X * c - Y * s; pos[i * 3 + 1] = my === undefined ? y : 2 * my - y; pos[i * 3 + 2] = z; an[i * 4 + 2] = R.rot - T[i]; } aP.needsUpdate = true; aA.needsUpdate = true; },
      look: (a, b, fg = o.fog || 0) => { L.s.mesh.visible = a > 0.002; if (a === m.a && b === m.b && fg === m.f) return; m.a = a; m.b = b; m.f = fg; for (const p of RD.parts) for (let i = p.at; i < p.at + p.v.length; i++) { lk[i * 4] = fg; lk[i * 4 + 1] = b * (p.shade || 1); lk[i * 4 + 2] = a; } aL.needsUpdate = true; } };
    return m;
  };
  const c = { R, h, x: 0, y: 0, z: 0, a: 1, b: o.bright || 1, mirA: o.mirA || 0.34, rot: 0, go: false, near: mk(o.L, 0, o.bright || 1), mir: o.mir ? mk(o.mir, 2, (o.bright || 1) * 0.75) : null };
  const SL = o.sh, sh = SL ? SL.put('shadow', -999, -99, 0.12, { w: h * (o.shW || 0.75), ay: 0.5, mode: 3, alpha: 0.4 }) : -1, ft = SL && o.feet ? Object.keys(R.legs).map((n) => ({ n, i: SL.put('shadow', -999, -99, 0.07, { w: kind === 'deer' ? 0.34 : 0.46, ay: 0.5, mode: 3, alpha: 0 }) })) : [];
  // x: its place; v: its speed (m/s); q: {dt, up (0..1 head raised), ground (fn of x), seed}
  c.draw = (x, y, z, v, q) => {
    c.x = x; c.y = y; c.z = z; c.go = v > (c.go ? 0.2 : 0.26); R.rot = c.rot; R.y = y + (kind === 'deer' ? 0.012 : 0); R.exact = !!q.exact; R.step(q.dt, x, v, !c.go); R.x = x;
    if ((c.a <= 0 || q.off) && R.M.body) { c.hide(); return; }   // (hidden or far outside the frame: only its feet are kept)
    const gr = q.ground ? (wx) => q.ground(wx) + (R.y - q.ground(x)) : null; R.pose({ dt: q.dt, up: q.up, ground: gr, seed: q.seed, wave: q.wave, toss: q.toss, dip: q.dip });
    c.near.put(z); c.near.look(c.a, c.b, c.fog); if (c.mir) { c.mir.put(z - 0.15, o.mirY - 0.01); c.mir.look(c.mirA * c.a, c.b * 0.75); }
    if (sh >= 0) { SL.s.move(sh, x + (kind === 'deer' ? 0.1 : 0.03), y + 0.02, z - 0.02); SL.s.look(sh, (ft.length ? 0.48 : 0.34) * c.a); }   // (1218: the ride's own two, 0.34 -> 0.48)
    for (const f of ft) { const L = R.legs[f.n], fx = L.w + (kind === 'deer' ? -0.07 : 0.06), far = f.n[1] === 'F'; SL.s.move(f.i, fx, (q.ground ? q.ground(L.w) + (y - q.ground(x)) : y) + (far ? (kind === 'deer' ? 0.05 : 0.04) : 0.015), z - 0.015); SL.s.look(f.i, 0.64 * c.a * (1 - clamp(L.up / 26, 0, 0.85))); }
  };
  c.pt = (n) => R.pt(n, { halter: 'head', nose: 'head', girth: 'body', hand: 'aNl', mouth: 'head' }[n]);
  c.hide = () => { c.near.look(0, c.b); if (c.mir) c.mir.look(0, c.b); if (sh >= 0) SL.s.look(sh, 0); for (const f of ft) SL.s.look(f.i, 0); };
  return c;
}
// a rope of n painted segments from a to b with a sag; mirrored: a second chain under the ice line
function rope(W, L, n, o = {}) {
  const r = { segs: [], n, thick: o.thick || 0.03, alpha: 1 };
  for (let i = 0; i < n; i++) r.segs.push(L.put('ropeS', -999, -99, r.thick, { w: 0.2, ax: 0, ay: 0.5, alpha: 0, root: 0, bright: o.bright || 1 }));
  r.draw = (ax, ay, bx, by, z, sag, a = 1, mirY) => {
    const cam = W.gfx.cam, px = 2 * (cam.position.z - z) * Math.tan(cam.fov * PI / 360) / Math.max(400, W.gfx.h || 720), th = Math.max(r.thick, px * 1.6);
    for (let k = 0; k < n; k++) {
      const u0 = k / n, u1 = (k + 1.04) / n, yy = (u) => lerp(ay, by, u) - sag * 4 * u * (1 - u);
      let x0 = lerp(ax, bx, u0), x1 = lerp(ax, bx, u1), y0 = yy(u0), y1 = yy(u1);
      if (mirY !== undefined) { y0 = 2 * mirY - y0; y1 = 2 * mirY - y1; }
      L.s.move(r.segs[k], x0, y0, z); L.s.size(r.segs[k], Math.hypot(x1 - x0, y1 - y0), th); L.s.rot(r.segs[k], Math.atan2(y1 - y0, x1 - x0)); L.s.look(r.segs[k], a);
    }
  };
  r.hide = () => { for (const s of r.segs) L.s.look(s, 0); };
  return r;
}

// ------------------------------------------------------------------ build: the land
async function xrScenery(W) {
  const R = W.R, rnd = (a, b) => a + R() * (b - a);
  Object.assign(V, { W, S: null, ride: true, sig: null, aur: null, H: null, night: 0, palHi: 0, dxF: undefined, dxT: 0, auG: 0, auS: 0, fin: { st: 0, t: 0, r: 0 }, finK: 0, mtK: 0, mtX: 0, dusk: 0, warm: 5 }); W.xrFarewell = undefined;
  W.camIn = null; W.dogIn = null;
  await W.loadArt('xreindeer');
  W.common();
  for (let k = 0; ; k++) { try { const r = await fetch(W.artBase + 'rig.json', { cache: 'no-cache' }); if (!r.ok) throw new Error(r.status); W.xrRig = await r.json(); break; } catch (e) { if (k >= 6) throw e; await new Promise((res) => setTimeout(res, 300 * (k + 1))); } }
  // the copies of a painting on other atlas pages share its foot point
  { const M = W.man.meta; M.hp2m = { ...M.hp2, foot: 1 - M.hp2.foot }; M.cf3 = { ...M.cf3, foot: 0.56 };   // (x2a, critXR9-4: the calf's hop was anchored at its hind hoof, its body jumped 0.43 m)
    for (let i = 0; i < 5; i++) M['rq' + i] = M['rs' + i]; }
  const F = (n) => W.F(n), asp = (n) => F(n).aspect;
  // ---- atlas pages: 1 the land, trees, breath; 2 the reindeer and the caravan; 3 the camp and its people; 4 the pulk, the herder, ropes
  for (const n of ['fr0', 'fr1', 'fr2']) W.art(n, 420);
  // (x1c5, critXR5-5) the camp land's far drift lip is sunk 0.7 of its height: the painting's opaque lower body lay over the floor in front
  // as a grey band with straight ends. Its own copy, the lower half fading out
  { const im = W.imgs.fr2, hh = 240, ww = Math.round(im.width * hh / im.height);
    W.def('fr2f', ww, hh, (c, w, h) => { c.drawImage(im, 0, 0, w, h); c.globalCompositeOperation = 'destination-out'; const gr = c.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(0.42, 'rgba(0,0,0,0)'); gr.addColorStop(0.92, 'rgba(0,0,0,1)'); c.fillStyle = gr; c.fillRect(0, 0, w, h); }, 1, 1); W.man.meta.fr2f = W.man.meta.fr2; }
  // (x1c5) and the low drifts along it (sunk 0.3 of their height): their painted base ends in a straight translucent line, so their own
  // copies fade out over the lower part too
  const fadeCopy = (n, hh, a0, a1) => { const im = W.imgs[n], ww = Math.round(im.width * hh / im.height);
    W.def(n + 'f', ww, hh, (c, w, h) => { c.drawImage(im, 0, 0, w, h); c.globalCompositeOperation = 'destination-out'; const gr = c.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(a0, 'rgba(0,0,0,0)'); gr.addColorStop(a1, 'rgba(0,0,0,1)'); c.fillStyle = gr; c.fillRect(0, 0, w, h); }, 1, 1); W.man.meta[n + 'f'] = W.man.meta[n]; };
  for (const n of ['pl0', 'pl1', 'pl2']) fadeCopy(n, 160, 0.6, 1.0);
  for (let i = 0; i < 6; i++) { W.art('bi' + i, 640, { leaf: -0.25 }); W.art('sp' + i, 520, { leaf: -0.2 }); }
  for (const i of [1, 2, 5]) if (W.imgs['bt' + i]) W.art('bt' + i, Math.round(640 * W.man.meta['bt' + i].k), { leaf: -0.25 });
  for (let i = 0; i < 12; i++) W.art('pl' + i, 160, { leaf: i === 7 || i === 8 || i === 11 ? -0.4 : undefined });
  for (let i = 0; i < 5; i++) W.art('fg' + i, 300, { leaf: i === 2 || i === 3 ? undefined : -0.35 });
  for (let i = 0; i < 5; i++) W.art('br' + i, 110);
  W.art('bd0', 110); W.art('pt0', 120); W.art('ha0', 160); for (let i = 0; i < 4; i++) { W.art('pf' + i, 160); W.art('hr' + i, 130); } for (let i = 0; i < 5; i++) W.art('rv' + i, 130);   // (x2a) ptarmigan, hare and raven with whole ears, feet and wing tips
  await W.breathe();
  for (const k in W.xrRig) for (const n of new Set(W.xrRig[k].parts.map((p) => p.img))) if (W.imgs[n]) { W.art(n, Math.round(W.imgs[n].height * (k === 'deer' ? 0.42 : 0.5)), { page: 2, as: 'rc_' + n.slice(3) }); W.art(n, W.imgs[n].height, { page: 4, as: 'rn_' + n.slice(3) }); }
  jointRelief(W);   // (x2a) the jointed reindeer and herder: small for the caravan, full size for the ride
  for (let i = 0; i < 4; i++) W.art('sl' + i, 200, { page: 2 });
  { const im = W.imgs.ro0; W.def('ropeS', 256, 10, (c, w, h) => c.drawImage(im, im.width * 0.3, 0, im.width * 0.3, im.height, 0, 0, w, h), 1, 2); }
  for (let i = 0; i < 5; i++) W.art('br' + i, 160, { page: 2, as: 'bc' + i, scale: 0.3 });
  for (let i = 0; i < 3; i++) W.art('au' + i, 360, { page: 2 });
  W.def('glowA', 128, 128, (c, w, h) => PT.glow(c, w, h, '#ffa850'), 1, 2);
  await W.breathe();
  for (let i = 0; i < 7; i++) W.art('cp' + i, 420, { page: 3 });
  // (x1c7, critXR7-7) the woodpile and the looking-up lying reindeer: copies whose snow plates fade out from the logs / the body (artgen/cut_xreindeer_x1c7.py)
  for (const n of ['cp4f', 'aw4f']) if (W.imgs[n]) W.art(n, n === 'cp4f' ? 420 : 240, { page: 3 }); AW4 = W.imgs.aw4f ? 'aw4f' : 'aw4';
  // (x1c5, critXR5-10) the racks stood on pale snow plates with an outline, like stickers: their copies let the plate fade toward its rim
  // (x1c7, critXR7-7: the plate's foot cut 0.7 -> 0.9, its milky halo round the legs on the ice was still there)
  for (const n of ['cp3', 'cp5']) { const im = W.imgs[n], hh = 320, ww = Math.round(im.width * hh / im.height);
    W.def(n + 'f', ww, hh, (c, w, h) => { c.drawImage(im, 0, 0, w, h); c.globalCompositeOperation = 'destination-out'; const gr = c.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(0.8, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(0,0,0,0.9)'); c.fillStyle = gr; c.fillRect(0, 0, w, h);
      const rg = c.createRadialGradient(w / 2, h, h * 0.02, w / 2, h, w * 0.55); rg.addColorStop(0, 'rgba(0,0,0,0)'); rg.addColorStop(0.7, 'rgba(0,0,0,0)'); rg.addColorStop(1, 'rgba(0,0,0,0.85)'); c.fillStyle = rg; c.fillRect(0, h * 0.8, w, h * 0.2); }, 1, 3); W.man.meta[n + 'f'] = W.man.meta[n]; }
  for (const i of [0, 1, 2, 3]) W.art('fk' + i, 300, { page: 3 });
  for (let i = 0; i < 5; i++) W.art('aw' + i, i === 4 ? 240 : 300, { page: 3 });   // (x1c2: the camp watching the aurora)
  for (let i = 0; i < 6; i++) { W.art('kd' + i, 260, { page: 3 }); W.art('cf' + i, 260, { page: 3 }); W.art('rl' + i, 300, { page: 3 }); W.art('dp' + i, 220, { page: 3 }); }
  for (let i = 0; i < 8; i++) W.art('dr' + i, 200, { page: 3 });
  W.art('li0', 90, { page: 3 });
  for (const i of [0, 2, 3, 5]) W.art('hp' + i, 320, { page: 3 });
  { const im = W.imgs.hp2, h0 = 320, w0 = Math.round(im.width * h0 / im.height); W.def('hp2m', w0, h0, (c, w, h) => { c.save(); c.translate(w, 0); c.scale(-1, 1); c.drawImage(im, 0, 0, w, h); c.restore(); }, 1, 3); }   // (mirrored: the host is drawn flipped, and the cup must be on our side)
  for (const i of [1, 2, 3, 5]) W.art('pr' + i, 160, { page: 3 });
  W.art('ck0', 139, { page: 3 }); W.art('ck1', 86, { page: 3 });   // (x2c, critXR12-4: the host's own cup, its bowl and its handle)
  W.art('fx0', 200, { page: 3 }); W.art('fx1', 150, { page: 3 });
  for (let i = 0; i < 5; i++) W.art('sm' + i, 200, { page: 3 });
  for (let i = 0; i < 5; i++) W.art('br' + i, 200, { page: 3, as: 'bk' + i, scale: 0.15 });   // (x2c, critXR12-9: out of focus, as the ride's)
  W.def('glowA', 128, 128, (c, w, h) => PT.glow(c, w, h, '#ffa850'), 1, 3);
  await W.breathe();
  W.art('pulk', 520, { page: 4 });
  { const im = W.imgs.pulk, hh = 520, ww = Math.round(im.width * hh / im.height);
    W.def('pulkNear', ww, hh, (c, w, h) => {
      c.drawImage(im, 0, 0, w, h); c.save(); c.globalCompositeOperation = 'destination-out'; c.filter = 'blur(1.5px)'; c.beginPath(); c.moveTo(-10, -10);
      c.lineTo(-10, (1 - NEAR[0][1]) * h); for (const [u, v] of NEAR) c.lineTo(u * w, (1 - v) * h); c.lineTo(NEAR[NEAR.length - 1][0] * w, -10); c.closePath(); c.fill(); c.restore();
    }, 1, 4); }
  for (let i = 2; i < 5; i++) W.art('rs' + i, 436, { page: 4, as: 'rq' + i });
  for (let i = 0; i < 4; i++) W.art('hs' + i, 460, { page: 4 });
  { const im = W.imgs.ro0; W.def('ropeS', 256, 10, (c, w, h) => c.drawImage(im, im.width * 0.3, 0, im.width * 0.3, im.height, 0, 0, w, h), 1, 4); }
  for (let i = 0; i < 5; i++) W.art('br' + i, 220, { page: 4, as: 'bn' + i, scale: 0.3 });   // (x2b, critXR10-23: softly out of focus: sharp, the breath read as a little cloud drawn in the air)
  await W.breathe();

  // ================================================================ the sky: the sun, the fells, the far shore and the frozen lake are all in the painting
  W.backdrop({ a: W.tex.back, b: W.tex.back2 || W.tex.back, aspect: W.man.back.back[0] / W.man.back.back[1], sun: [0.69, 0.55], zoom: 1.42, vo: -0.04, twinkle: 0.6 });
  // (x2a, critXR9-7) a layer whose pieces are drawn far to near: the placements are collected (the chapter's random row unchanged), then laid by depth
  const byDepth = (L) => { const q = []; return { q, put: (...a) => q.push(a), done: () => { q.map((a, i) => [a, i]).sort((a, b) => ((a[0][4] || {}).dz || 0) - ((b[0][4] || {}).dz || 0) || a[1] - b[1]).forEach(([a]) => L.put(...a)); } }; };
  const strip = (L, name, x0, x1, y, h, o = {}) => { const w = h * asp(name); for (let x = x0, k = 0; x < x1; x += w * (o.ov || 0.86), k++) L.put(name, x, y, h, { flip: k % 2 === 1, bright: (o.bright || 1) * (0.95 + R() * 0.08), root: 0 }); };
  // ---- the forest behind the trail (only where the trail runs through the trees; the lake opens from x 66)
  { const L = W.layer(-70, { cap: 20, fog: 0.3 }); strip(L, 'fr0', -140, LAKE0 - 30, -1.2, 9.5, { bright: 0.92 }); }
  W.mist(-66, -1, 3.2, { range: [-140, LAKE0 + 4], alpha: 0.22, scale: 0.02, speed: 0.004, glow: 0.4, tint: [1.12, 1.0, 1.06] });
  W.groundRidge({ z: -60, x0: -80, x1: LAKE0 + 60, fn: g, step: 0.25, top: v3('#f2e4ee'), bot: v3('#a8a8d0'), gradH: 18, gtex: W.tex.ground, ptex: W.tex.trail, gtexS: 0.3, gdark: 0.9, grain: 0.04, ns: 0.08, path: 1.3, spark: 0.4, slopeK: 0, crestAO: 0.1, edge: 1.2, floorX: 1 });
  const trees = [];   // (moved in front of the ice in xrBuild: the far ice must never be drawn over them)
  { const L0 = W.layer(-44, { cap: 120, fog: 0.16 }), L = byDepth(L0); trees.push(L0);
    for (let x = -60; x < LAKE0 + 2; x += rnd(1.2, 3.4)) { const sp = R() < 0.55 || x > LAKE0 - 16, n = sp ? 'sp' + ((R() * 5) | 0) : 'bi' + ((R() * 6) | 0), h = sp ? rnd(6, 10) : rnd(7, 11), z = rnd(-6, 6);
      L.put(bN(W, n), x, g(x) - 0.25, h * bK(W, n), { flip: R() < 0.5, dz: z, bright: 0.88, root: 0.05 }); } L.done(); }
  { const L = W.layer(-30, { cap: 50, fog: 0.1 }); strip(L, 'fr1', -80, LAKE0 - 18, g(0) - 0.4, 3.0, { ov: 0.9 }); }
  { const L0 = W.layer(-22, { cap: 160, fog: 0.06 }), L = byDepth(L0); trees.push(L0);
    for (let x = -40; x < LAKE0 - 2; x += rnd(1.6, 4.2)) { const sp = R() < 0.4, n = sp ? 'sp' + ((R() * 6) | 0) : 'bi' + ((R() * 6) | 0), h = sp ? rnd(4, 7.5) : rnd(6, 9), z = rnd(-5, 5);
      L.put('shadow', x + 0.3, g(x) + 0.02, 0.3, { w: h * 0.25, ay: 0.5, mode: 3, alpha: 0.32, dz: z - 0.02 }); L.put(bN(W, n), x, g(x) - 0.15, h * bK(W, n), { flip: R() < 0.5, dz: z, bright: 0.93, root: 0.04 }); } L.done(); }
  await W.breathe();
  return { F, asp, rnd, strip, trees, byDepth };
}

// ------------------------------------------------------------------ build: the lake, the caravan, the near trail, the camp, the pulk
async function xrBuild(W) {
  const B = await xrScenery(W);
  const { F, asp, rnd, byDepth } = B, R = W.R;
  const S0 = () => W.S || { px: START, py: 0, vel: 0, t: 0, camX: START, dog: { x: START, y: 0, z: 0 } };
  const sfx = (n, o) => audio.sfx(n, o);
  const H = { started: false, climb: null, calf: { st: 0, t: 0 }, dog: { st: 0, t: 0 }, cup: { st: 0, t: 0 }, bird: { st: 0, t: 0 }, hare: { st: 0, t: 0 }, fw: { st: 0, t: 0, run: false } };
  V.H = H;

  // ================================================================ the frozen lake (the near world from here)
  W.toFront();
  { const wtr = W.makeWater({ x0: LAKE0, x1: LEN + 80, y: WY, zFar: WZF, zNear: WZN, deep: v3('#6a5a8a'), glint: 0.8, calm: 0.06, ice: 0.32, stretch: 1.0, shore: 0 }); V.water = wtr;
    // (x1c6, critXR6-4: the near ice mirrors the screen above it, and the painted sun's left edge came down into it as a straight vertical
    // seam: frosted ice blurs what it mirrors sideways, more the nearer it lies; this chapter's own copy of the shader, so nothing else changes)
    const fs0 = wtr.mat.fragmentShader, l0 = '  vec3 refl = texture2D(uBack, ruv).rgb;';
    // (own1219c, owner: "the frozen lake reflections ... a little bit better"): what it mirrors wavers a little (a slow ripple of light through the frost), the sun's
    // path lies on it and breathes, glitter flashes along that path, and broad soft sheens slide over the ice (uXk: the low sun's day, 0 by night)
    const l1 = '  col = mix(col, uFogC, .5*smoothstep(.06, 0., dn));', l2 = 'uniform vec2 uXr;';
    Object.assign(wtr.u, { uXk: { value: 0 }, uXPan: W.bd.u.uPan, uXFw: W.bd.u.uFw });
    if (fs0.indexOf(l0) >= 0 && fs0.indexOf(l1) >= 0 && fs0.indexOf(l2) >= 0 && fs0.indexOf('xrBlur') < 0) { wtr.mat.fragmentShader = fs0.replace(l2, 'uniform vec2 uXr; uniform float uXk, uXPan, uXFw;').replace(l0, '  vec3 refl = vec3(0.); { float xrBlur = .004 + .06 * dn; float xrJ = fract(sin(dot(floor(gl_FragCoord.xy), vec2(12.9898, 78.233))) * 43758.5453) - .5; vec2 xrW = uXk * vec2(.0026 * sin(vW.z * 2.3 + uTime * 1.15 + vW.x * .45) + .0012 * sin(vW.z * 5.7 - uTime * 1.9 + vW.x * 1.3), .0045 * sin(vW.z * 1.7 + uTime * .8 + vW.x * .3)) * (.35 + dn); for (int k = -6; k <= 6; k++) refl += texture2D(uBack, vec2(ruv.x + xrW.x + xrBlur * (float(k) + xrJ) / 6., min(ruv.y + xrW.y, .999))).rgb * (7. - abs(float(k))) / 49.; }')
      .replace(l1, `  if (uXk > 0.) { float sx = (.69336 - uXPan) / uXFw, pw = .035 + dn * .13, path = exp(-pow((suv.x - sx) / pw, 2.)) * (.82 + .18 * sin(uTime * .9 + vW.z * .8));
    vec2 gp = vW.xz * vec2(3.4, 10.), gi = floor(gp), gf = fract(gp); float h = fract(sin(dot(gi, vec2(127.1, 311.7))) * 43758.5453), h2 = fract(h * 91.7);
    vec2 gc = vec2(fract(h * 13.7), fract(h * 71.3)) * .6 + .2; float gd = length((gf - gc) * vec2(1., 2.4));
    float tw = pow(max(0., sin(uTime * (1.4 + 2.6 * h2) + h * 60.)), 6.), sp = smoothstep(.3, .0, gd) * tw * step(.4, h);
    float sh = smoothstep(.5, .9, vnoise(vec2(vW.x * .09 - uTime * .05, vW.z * .28 + uTime * .025))), sh2 = smoothstep(.55, .95, vnoise(vec2(vW.x * .21 + uTime * .07, vW.z * .9 - uTime * .04)));
    col += uXk * (uSunC * path * .16 + vec3(1., .9, .74) * sp * (path * 3.2 + .5 * smoothstep(.15, .6, dn)) + uSunC * (sh * .10 + sh2 * .07) * (.4 + 1.2 * path)); }
` + l1); wtr.mat.needsUpdate = true; } }
  W.mist(WZF + 2, WY - 0.5, WY + 2.6, { range: [LAKE0 - 20, LEN + 80], alpha: 0.3, scale: 0.012, speed: 0.003, glow: 0.5, tint: [1.15, 1.02, 1.08] });   // ice haze along the far edge of the near ice, where it meets the painted lake
  // the forest's birches and spruce stand on land in front of the far ice: drawn after it (in the back scene the ice was laid over them, a band through the trunks)
  for (const L of B.trees) { W.back.remove(L.s.mesh); W.front.add(L.s.mesh); L.s.mesh.renderOrder = W.order++; }

  // ---- the aurora: three painted curtains of light (au0-2). Each is drawn straight after the sky painting and only where the painting is sky
  // (art/xreindeer/skymask.png: back2's ridge line, artgen/cut_xreindeer_fix.py), so it hangs behind the far fells; every edge of a curtain
  // fades out (on a phone their rectangles showed). Their faint glow on the ice: a mirrored copy, drawn over the ice.
  const skyM = await new THREE.TextureLoader().loadAsync(W.artBase + 'skymask.webp'); skyM.generateMipmaps = false; skyM.minFilter = THREE.LinearFilter; W.keep({ dispose: () => skyM.dispose() });
  const bdU = W.bd.u;
  const auMat = (tex, mk) => new THREE.ShaderMaterial({ vertexShader: AU_VS, fragmentShader: AU_FS, transparent: true, depthTest: false, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    uniforms: { uT: { value: tex }, uM: { value: skyM }, uA: { value: 0 }, uMk: { value: mk }, uRf: { value: mk ? 0 : 1 }, uRes: U.uRes, uPan: bdU.uPan, uFw: bdU.uFw, uVs: bdU.uVs, uVo: bdU.uVo } });
  // (x2a) the painted river itself, alive: right over the sky painting, under the curtains
  const RVU = { uT: { value: W.tex.back2 }, uM: { value: skyM }, uN: U.uNoise, uK: { value: 0 }, uSt: { value: 0 }, uSw: { value: 0 }, uTime: U.uTime, uRes: U.uRes, uPan: bdU.uPan, uFw: bdU.uFw, uVs: bdU.uVs, uVo: bdU.uVo };
  { const m = new THREE.ShaderMaterial({ vertexShader: 'void main(){ gl_Position = vec4(position.xy, 0., 1.); }', fragmentShader: RV_FS, transparent: true, depthTest: false, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: RVU }), me = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), m);
    me.frustumCulled = false; me.visible = false; me.renderOrder = W.bd.mesh.renderOrder + 0.5; W.back.add(me); W.keep({ dispose: () => { me.geometry.dispose(); m.dispose(); } }); V.river = { me, u: RVU }; }
  // (own1219c, owner: "add the same aurora being alive up there") the workshop's Blender curtains (l34_aurora.js), only their light: drawn after the river,
  // only where the painting is sky (its own shader, this chapter's copy of the material, gets the sky mask)
  V.xau = null; try { await XAU.load(); const XA = XAU.build(W, { horizon: () => TN.xauH, pan: (c) => clamp((c.position.x - AUR - 3) / 60, -0.4, 0.4), turn: TN.xauTurn, size: TN.xauS });
    const am = XA.meshes.aurora, mu = am.material.uniforms, f0 = am.material.fragmentShader, x1 = 'void main(){', x2 = '0., .86)); }';
    Object.assign(mu, { uXM: { value: skyM }, uXPan: bdU.uPan, uXFw: bdU.uFw, uXVs: bdU.uVs, uXVo: bdU.uVo, uXRes: U.uRes });
    if (f0.indexOf(x1) >= 0 && f0.indexOf(x2) >= 0) { am.material.fragmentShader = f0.replace(x1, 'uniform sampler2D uXM; uniform float uXPan, uXFw, uXVs, uXVo; uniform vec2 uXRes; float xmask(){ vec2 s = gl_FragCoord.xy / uXRes, bu = vec2(uXPan + s.x * uXFw, clamp((s.y - .5) * uXVs + .5 + uXVo, .002, .998)); return smoothstep(.35, .65, texture2D(uXM, bu).r) * smoothstep(.2, .32, bu.y); }\n' + x1).replace(x2, '0., .86)); gl_FragColor *= xmask(); }'); am.material.needsUpdate = true;
      am.renderOrder = W.bd.mesh.renderOrder + 0.55; am.visible = false; W.back.add(am); V.xau = { A: XA, am }; } } catch (e) { console.warn('xau', e && e.message); }
  // (1218) the sun's bloom and rays (SUN_FS): over the sky painting, under the river and the curtains
  // (own1219c) Blender's light round the sun (corona.png), its rim's shimmer (HAZE_FS) and two bands of thin cloud drifting across it (clouds.png)
  const ldT = (n, rep) => new THREE.TextureLoader().loadAsync(W.artBase + 'sunfx/' + n).then((t) => { t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; if (rep) t.wrapS = THREE.RepeatWrapping; W.keep({ dispose: () => t.dispose() }); return t; }).catch((e) => { console.warn('sunfx', n, e.message); return null; });
  const [corT, cldT] = await Promise.all([ldT('corona.webp'), ldT('clouds.webp', true)]);
  const full = (fs, u, order, blend) => { const m = new THREE.ShaderMaterial({ vertexShader: 'void main(){ gl_Position = vec4(position.xy, 0., 1.); }', fragmentShader: fs, transparent: true, depthTest: false, depthWrite: false, uniforms: u, ...blend }), me = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), m);
    me.frustumCulled = false; me.visible = false; me.renderOrder = W.bd.mesh.renderOrder + order; W.back.add(me); W.keep({ dispose: () => { me.geometry.dispose(); m.dispose(); } }); return me; };
  const BDS = { uA: bdU.uA, uB: bdU.uB, uVA: bdU.uVA, uVB: bdU.uVB, uMix: bdU.uMix, uTint: bdU.uTint, uPan: bdU.uPan, uFw: bdU.uFw, uVs: bdU.uVs, uVo: bdU.uVo, uRes: U.uRes, uTime: U.uTime, uM: { value: skyM } };
  const PRE = { blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor };
  { const u = { uM: { value: skyM }, uN: U.uNoise, uC: { value: corT }, uOk: { value: corT ? 1 : 0 }, uF: { value: 0 }, uWarm: { value: 0 }, uK: { value: 0 }, uTime: U.uTime, uRes: U.uRes, uPan: bdU.uPan, uFw: bdU.uFw, uVs: bdU.uVs, uVo: bdU.uVo }, me = full(SUN_FS, u, 0.4, { blending: THREE.AdditiveBlending });
    const hz = full(HAZE_FS, { ...BDS, uN: U.uNoise, uK: { value: 0 } }, 0.3, {});
    const cl = cldT ? full(CLOUD_FS, { uM: { value: skyM }, uCl: { value: cldT }, uK: { value: 0 }, uWarm: u.uWarm, uTime: U.uTime, uRes: U.uRes, uPan: bdU.uPan, uFw: bdU.uFw, uVs: bdU.uVs, uVo: bdU.uVo }, 0.45, { blending: THREE.AdditiveBlending }) : null;
    V.sun = { me, u, hz, cl }; }
  // (own1219c) the painted aurora swaying (SWAY_FS): right over the sky painting, under the sun's light and the river's rays
  V.sway = full(SWAY_FS, { ...BDS, uK: { value: 0 } }, 0.35, {});
  const AUR_I = [0, 1, 2].map((k) => {
    const tex = new THREE.Texture(W.imgs['au' + k]); tex.needsUpdate = true; W.keep({ dispose: () => tex.dispose() });
    const mk = (m) => { const me = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), m); me.frustumCulled = false; me.visible = false; W.keep({ dispose: () => { me.geometry.dispose(); m.dispose(); } }); return me; };
    const i = mk(auMat(tex, 1)); i.renderOrder = W.bd.mesh.renderOrder + 1 + k; W.back.add(i);
    const r = mk(auMat(tex, 0)); W.add(r);
    return { i, r, ph: k * 2.1, k }; });

  // (x2b, critXR10-3) the night sky, its mask and the curtains go to the graphics card now, not in the frame where they first show; their shaders are warmed by
  // drawing them, unseen, in the first frames behind the chapter's card (V.warm, aurTick)
  { const r = W.gfx.r; if (r && r.initTexture) for (const t of [W.tex.back, W.tex.back2, W.tex.back3, skyM, ...AUR_I.map((a) => a.i.material.uniforms.uT.value)]) if (t) { try { r.initTexture(t); } catch (e) { console.warn('initTexture', e.message); } } }

  // ================================================================ the caravan on the ice: reflections first, then sleds, reindeer, the lead herder, ropes
  const one = (z, pg) => W.layer(z, { cap: 1, dynamic: true, page: pg });   // (x2a) a layer for one jointed figure
  const CMH = one(CZ - 0.12, 2), CMR = []; for (let k = 0; k < 8; k++) CMR.push(one(CZ - 0.11, 2));   // the walkers' mirror images
  const CRF = W.layer(CZ - 0.1, { cap: 40, dynamic: true, page: 2 });   // the sleds mirrored in the ice
  const CRP = W.layer(CZ - 0.05, { cap: 200, dynamic: true, page: 2 });  // ropes and their mirrors (behind the animals' near legs)
  const CSL = W.layer(CZ, { cap: 20, dynamic: true, page: 2 });
  const CNL = W.layer(CZ + 0.03, { cap: 12, dynamic: true, page: 2 });   // shade under the walkers
  const NU = 8, CV = { st: 'wait', head: 0, v: 0, t: 0 };   // (x1c3: eight units, not six)
  const units = [];
  for (let k = 0; k < NU; k++) {
    const rk = RH * (0.94 + ((k * 37) % 10) / 100), rd = jointed(W, 'deer', rk, { pre: 'rc_', page: 2, L: one(CZ + 0.05, 2), mir: CMR[k], mirY: WY, bright: 0.48, sh: CNL, shW: 0.6 });
    rd.R.c = k * 0.213;
    const sn = 'sl' + (k % 4), sh = SLL / asp(sn);
    const sl = { n: sn, i: CSL.put(sn, -999, -99, sh, { ax: 0.5, ay: 0, root: 0, bright: 0.5 }), r: CRF.put(sn, -999, -99, -sh, { ax: 0.5, ay: 0, mode: 2, alpha: 0.32, root: 0, bright: 0.5 }), h: sh, x: 0, p: SLP[k % 4] };
    units.push({ k, rd, sl, trace: rope(W, CRP, 5), lead: rope(W, CRP, 6), traceM: rope(W, CRP, 5), leadM: rope(W, CRP, 6), br: 1 + k * 0.4 });
  }
  const cherd = jointed(W, 'herder', HH, { pre: 'rc_', page: 2, L: one(CZ + 0.06, 2), mir: CMH, mirY: WY, bright: 0.5, sh: CNL, shW: 0.5 });
  const CBR = new Pool(W, CZ + 0.1, 50, 'bc0', 1, 2, 0.75);   // (glow: steam lit by the sun behind it; opaque, it read as cotton balls)
  // (caravan geometry: from a reindeer's x to its sled's centre, and to the next unit)
  const RX2TR = (GIRTH[0] - 0.5) * RW, TRL = 1.0, PITCH = RW * (HALTER[0] - GIRTH[0]) + TRL + SLL + TN.cvRope;   // (x1c3: traces 1.0 -> 0.8, lead ropes 1.0 -> TN.cvRope: a closer line)
  await W.breathe();

  // ---- the near ice's shore: the shore floor (the walking line) from z SHZ, a low lip of drifted snow along its back edge
  W.groundRidge({ z: CPZ, x0: CAMP - 14, x1: LEN + 60, fn: g, step: 0.25, top: v3('#f4e6f0'), bot: v3('#aaa6d2'), gradH: 6, gtex: W.tex.ground, ptex: W.tex.trail, gtexS: 0.32, gdark: 0.9, grain: 0.04, ns: 0.08, path: 1.3, spark: 0.45, slopeK: 0, crestAO: 0.08, edge: 0.1, floorX: 1 });   // (x1c5, critXR5-5: edge 0.4 -> 0.1: through its soft crest the parked caravan's reflections showed under the far lip as grey boxes)
  const floorR = W.groundRidge({ z: SHZ, x0: -80, x1: LEN + 60, fn: g, step: 0.25, top: v3('#f4e6f0'), bot: v3('#aaa6d2'), gradH: 6, gtex: W.tex.ground, ptex: W.tex.trail, gtexS: 0.32, gdark: 0.9, grain: 0.04, ns: 0.08, path: 1.3, spark: 0.45, slopeK: 0, crestAO: 0.08, edge: 0.06, floorX: 1 });
  { const L = W.layer(CPZ + 0.1, { cap: 70 }); for (let x = CAMP - 16; x < LEN + 40;) { const h = rnd(0.55, 0.8), w = h * asp('fr2'); const o = { flip: R() < 0.5, root: 0, bright: rnd(0.9, 1.0) }; if (x - w / 2 > CAMP - 15) L.put('fr2f', x, g(x) - h * 0.7, h, o); x += w * rnd(0.5, 0.8); } }
  { const L = W.layer(CPZ + 0.3, { cap: 60 }); for (let x = CAMP - 14; x < LEN + 30; x += rnd(2.0, 5.0)) { const n = 'pl' + ((R() * 3) | 0), h = rnd(0.35, 0.7); L.put(n + 'f', x, g(x) - h * 0.3, h, { flip: R() < 0.5, root: 0.1, dz: rnd(0, 0.6) }); } }
  // the near ice's edge: a low drifted lip (its top only a hand above the trail, so the low camera at the stop still sees the caravan's hooves)
  // (x1c2: each piece of the lip stretched and sized by its own hash, and low drift mounds of other paintings laid along it: one painting at a
  // regular beat read as a patterned band; the chapter's random row is used exactly as before)
  { const L = W.layer(SHZ - 0.03, { cap: 50 }), q = (k) => frac(sin(k * 78.233 + 1.7) * 43758.5453); let k = 0;
    for (let x = LAKE0 - 2; x < CAMP - 10; k++) { const h = rnd(0.42, 0.5), w = h * asp('fr2'), h2 = h * (0.82 + 0.36 * q(k)), w2 = h2 * asp('fr2') * (0.78 + 0.6 * q(k + 31)); L.put('fr2', x, g(x) - h2 * (abs(x - SIG - 1) < 9 ? 0.86 : 0.76), h2, { w: w2, flip: R() < 0.5, root: 0, bright: rnd(0.92, 1.0) * (0.95 + 0.07 * q(k + 57)) }); x += w * rnd(0.55, 0.75); } }
  { const L = W.layer(SHZ - 0.01, { cap: 24 }), q = (k) => frac(sin(k * 41.17 + 0.3) * 24634.6345);
    for (let x = LAKE0 + 3, k = 0; x < CAMP - 12 && k < 24; k++) { const n = 'pl' + ((q(k) * 3) | 0), h = 0.2 + 0.12 * q(k + 5); L.put(n, x, g(x) - h * 0.45, h, { flip: q(k + 9) < 0.5, root: 0.05, bright: 0.94 + 0.06 * q(k + 13) }); x += 3.2 + 4.5 * q(k + 17); } }
  // (the walking floor above is one strip from end to end: its ends used to show as straight seams in the snow)
  // the land's far strip starts at CAMP - 14 as a straight upright line on screen: a bank of drifts down the whole of it
  { const L = W.layer(CPZ + 0.4, { cap: 24 }), q = (k) => frac(sin(k * 12.9898) * 43758.5453); for (let k = 0; k < 12; k++) { const h = 0.8 + 0.35 * q(k + 1); L.put('pl' + ((k * 2) % 3), CAMP - 14 + (q(k + 7) - 0.55) * 1.3, g(CAMP - 14) + 0.1 - k * 0.36 - h * 0.3, h, { flip: q(k + 13) < 0.5, root: 0, dz: k * 0.01, bright: 0.93 + 0.07 * q(k + 19) }); } L.s.mesh.renderOrder = floorR.mesh.renderOrder - 0.01; }   // (its own numbers: the chapter's random row stays as it was)
  // where the camp's land runs out onto the ice: a spit of drifts, rocks and spruce hides the corner (a column of drifts at every depth
  // from the trail's back edge out to the land's far edge covers the line where the land meets the ice)
  { const L = W.layer(-2.4, { cap: 30 }); for (let z = -2.45; z > CPZ; z -= rnd(0.7, 1.1)) { const x = CAMP - 14.6 + rnd(-0.5, 0.5), n = 'pl' + ((R() * 3) | 0), h = rnd(0.7, 1.05); L.put(n, x, g(x) - h * 0.28, h, { flip: R() < 0.5, dz: z + 2.4, root: 0.1, bright: rnd(0.92, 1.0) }); } }
  { const L = byDepth(W.layer(-7.5, { cap: 50 })); for (let x0 = CAMP - 19; x0 < CAMP - 9; x0 += rnd(0.7, 1.4)) { const x = CAMP - 14.1 + (x0 - CAMP + 19) * 0.55, k = R(), z = rnd(-5.5, 5);   // (on the land: out on the ice they seemed to hover)
    if (k < 0.45) { const n = 'sp' + ((R() * 6) | 0), h = rnd(3.5, 6.5); L.put(n, x, g(x) - 0.2, h, { flip: R() < 0.5, dz: z, root: 0.04 }); } else { const n = 'pl' + ((R() * 6) | 0), h = rnd(0.5, 1.2); L.put(n, x, g(x) - h * 0.3, h, { flip: R() < 0.5, dz: z, root: 0.1 }); } } L.done(); }
  // along the near ice's edge only low drifts (a bank would hide the caravan's hooves from the low camera at the stop)
  { const L = W.layer(SHZ + 0.05, { cap: 60 }); for (let x = LAKE0 + 2; x < CAMP - 8; x += rnd(1.6, 4.5)) { const n = 'pl' + ((R() * 3) | 0), h = rnd(0.16, 0.3); L.put(n, x, g(x) - h * 0.4, h, { flip: R() < 0.5, root: 0.1, bright: 0.95 }); } }
  // ---- where the forest meets the shore: a dense clump of spruce and birch hides the ice's end
  // (x2a: laid in the near trail's layer below, all of both by depth: its nearest birches stand in front of that layer's shrubs)
  const edge = byDepth(null); W.layer(-15, { cap: 1, fog: 0.04 });
  { const L = edge;
    for (let x = LAKE0 - 9; x < LAKE0 + 2.5; x += rnd(0.8, 1.6)) { const sp = R() < 0.6, n = sp ? 'sp' + ((R() * 6) | 0) : 'bi' + ((R() * 6) | 0), h = sp ? rnd(5, 8) : rnd(6, 9), z = rnd(11.5, 12.6) - (x > LAKE0 - 3 ? rnd(0, 3) : rnd(0, 9));
      L.put('shadow', x + 0.3, g(x) + 0.02, 0.3, { w: h * 0.25, ay: 0.5, mode: 3, alpha: 0.3, dz: z - 0.02 }); L.put(bN(W, n), x, g(x) - 0.15, h * bK(W, n), { flip: R() < 0.5, dz: z, bright: 0.95, root: 0.04 }); } }

  // a few loose reindeer between the birches, grazing and resting (their own fixed spots: the chapter's random row stays as it was)
  const HRD = W.layer(-14, { cap: 14, dynamic: true, page: 3, fog: 0.05 });
  for (const [x, n, h, dz, fl] of [[17.5, 'rl2', 1.85, 0.6, true], [21.2, 'rl4', 1.4, -1.0, false], [24.6, 'rl5', 1.4, 0.2, true], [37.5, 'rl0', 1.35, -0.8, false], [41.3, 'rl2', 1.8, 0.9, false]])
    fig(W, HRD, [n], h, x, g(x) - 0.04, { breathe: 0.007, dz, flip: fl, shW: 0.8 });
  // ================================================================ the near trail through the forest: birches and spruce, rocks, shrubs
  { const L = byDepth(W.layer(-9, { cap: 190 })); for (const [n, x, y, h, o] of edge.q) L.put(n, x, y, h, { ...o, dz: o.dz - 6, fog: 0.04 });
    for (let x = -24; x < LAKE0 + 2; x += rnd(2.2, 5.5)) { const k = R(), z = rnd(-2.5, 2.5);
      if (k < 0.55) { const n = 'bi' + ((R() * 6) | 0), h = rnd(6, 9.5); L.put('shadow', x + 0.4, g(x) + 0.02, 0.3, { w: 1.6, ay: 0.5, mode: 3, alpha: 0.35, dz: z - 0.02 }); L.put(bN(W, n), x, g(x) - 0.14, h * bK(W, n), { flip: R() < 0.5, dz: z, root: 0.04 }); }
      else if (k < 0.8) { const n = 'sp' + ((R() * 6) | 0), h = rnd(3.5, 6.5); L.put('shadow', x + 0.3, g(x) + 0.02, 0.3, { w: 1.4, ay: 0.5, mode: 3, alpha: 0.35, dz: z - 0.02 }); L.put(bN(W, n), x, g(x) - 0.14, h * bK(W, n), { flip: R() < 0.5, dz: z, root: 0.04 }); }
      else { const n = 'pl' + (4 + ((R() * 8) | 0)), h = rnd(0.6, 1.3); L.put(n, x, g(x) - h * 0.12, h, { flip: R() < 0.5, dz: z, root: 0.1, contact: 0.8 }); } } L.done(); }
  // the ptarmigan in the snow by the trail, and the hare
  const BDL = W.layer(-3.2, { cap: 10, dynamic: true });
  // (x1c7, enrich critXR7-E1) two ravens glide once across the high camp sky after the calf (far, in open sky, clear of tents, smoke and people)
  { const L = W.layer(-38, { cap: 4, dynamic: true, fog: 0.1 }); H.rav = { st: 0, t: 0, L, b: [0, 1].map((k) => ({ i: L.put('rv0', -999, -99, 1, { ax: 0.5, ay: 0.5, bright: 0.75 }), k })) }; }
  // (x2b, enrich critXR10-E6) three small ravens cross the upper half of the sun while the caravan walks under it
  { const L = W.layer(-40, { cap: 4, dynamic: true }); H.sunR = { L, b: [0, 1, 2].map((k) => ({ i: L.put('rv0', -999, -99, 1, { ax: 0.5, ay: 0.5, bright: 0.3, flip: true }), k })) }; }
  const ptarm = fig(W, BDL, ['bd0', 'pt0'], 0.34, BIRD + 3, g(BIRD + 3) - 0.04, { breathe: 0.01, dip: 0.05, shW: 0.6, bright: 0.9, H: { bd0: 0.34, pt0: 0.4 } });
  const pfly = { i: BDL.put('pf0', -999, -99, 0.5, { ax: 0.5, ay: 0.5, bright: 0.92, root: 0 }), x: 0, y: 0, t: 0 };
  const hare = fig(W, BDL, ['ha0'], 0.47, HARE + 5, g(HARE + 5) - 0.03, { breathe: 0.012, dip: 0.05, shW: 0.5, flip: true });
  const hrun = { i: BDL.put('hr0', -999, -99, 0.4, { ax: 0.5, ay: 0, root: 0 }), x: 0, t: 0 };
  await W.breathe();

  // ================================================================ the camp on the shore: lavvu tents, racks, resting reindeer, people
  const CPL = W.layer(-11, { cap: 30, page: 3 });
  const tents = [[CAMP + 12, 'cp0', 4.4, -0.5, false], [CAMP + 27, 'cp1', 3.4, -1.6, false], [CAMP + 42, 'cp2', 3.8, 0.8, true], [AUR + 5, 'cp0', 4.3, -0.4, true], [AUR + 17, 'cp1', 3.5, -2.0, false]];
  // (x2b, critXR10-8) the tent under the aurora: its painted skirt of snow ran out past the shore's lip as two white tongues over the dark ice. Its own copy, the
  // ends fading out, and low drifts of snow over them (below)
  { const im = W.imgs.cp0, hh = 420, ww = Math.round(im.width * hh / im.height); W.def('cp0e', ww, hh, (c, w, h) => { c.drawImage(im, 0, 0, w, h); c.globalCompositeOperation = 'destination-out'; for (const [x0, x1] of [[0.02, 0.2], [0.98, 0.83]]) { const gr = c.createLinearGradient(x0 * w, 0, x1 * w, 0); gr.addColorStop(0, 'rgba(0,0,0,1)'); gr.addColorStop(0.35, 'rgba(0,0,0,.85)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = gr; c.fillRect(x0 < 0.5 ? 0 : x1 * w, h * 0.6, 0.2 * w, h * 0.4); } }, 1, 3); W.man.meta.cp0e = W.man.meta.cp0; }
  for (const t of tents) if (t[0] === AUR + 5) t[1] = 'cp0e';
  for (const [x, n, h, dz, fl] of tents) { CPL.put('shadow', x, g(x) + 0.02, 0.4, { w: h * asp(n) * 0.85, ay: 0.5, mode: 3, alpha: 0.4, dz: dz - 0.02 }); CPL.put(n, x, g(x) - 0.2, h, { flip: fl, root: 0.03, dz }); }
  for (const [x, n, h, dz, fl] of tents) { if (n === 'cp2') {   // (x2b, critXR10-7) the skin tent has a small fire inside too: a warm floor glow through the hides
      W.light(x, g(x) + 0.7, -11 + dz + 0.7, [1, 0.58, 0.26], 0.5, 3.6, 0.3); CPL.put('glowA', x, g(x) + 0.75, 2.5, { w: 3.0, ax: 0.5, ay: 0.5, mode: 1, alpha: 0.1, phase: x, dz: dz + 0.28 }); CPL.put('glowA', x, g(x) + 0.35, 1.3, { w: 2.4, ax: 0.5, ay: 0.5, mode: 1, alpha: 0.12, phase: x + 1, dz: dz + 0.29 }); continue; }
    W.light(x + (fl ? -0.4 : 0.4), g(x) + 0.8, -11 + dz + 0.6, [1, 0.6, 0.28], 0.9, 4.2, 0.25); CPL.put('glowA', x + (fl ? -0.4 : 0.4), g(x) + 0.9, 2.6, { ax: 0.5, ay: 0.5, mode: 1, alpha: 0.28, phase: x, dz: dz + 0.3 }); }
  { const L = W.layer(-10.6, { cap: 6 }); for (const [dx, n, h, w, fl] of [[-2.9, 'pl1f', 0.62, 3.4, false], [-2.2, 'pl0f', 0.46, 2.2, true], [2.5, 'pl2f', 0.5, 2.4, false], [3.3, 'pl1f', 0.62, 3.4, true]]) L.put(n, AUR + 5 + dx, g(AUR + 5 + dx) - h * 0.2, h, { w, flip: fl, root: 0.12 }); }
  const SMK = new Pool(W, -11.3, 24, 'sm0', 0, 3, 1.0);
  const smokeAt = tents.map(([x, n, h, dz]) => [x, g(x) + h * 0.93 - 0.2, dz]);
  // (x1c4, critXR4-1: the woodpile CAMP + 37 -> + 31: the small standing reindeer behind it (rl5, CAMP + 37, 4 m further back) stood on its
  // logs on screen; 6 m apart, their parallax never brings the hooves over the logs while both are in the frame)
  // (x2a) the rack at CAMP + 20 made way for the camp's Christmas tree (l33_magic.js)
  { const L = W.layer(-6.5, { cap: 20, page: 3 });
    for (const [x, n, h, fl] of [[CAMP + 5, 'cp5', 1.9, false], [CAMP + 31, 'cp4', 0.85, false], [AUR + 13, 'cp3', 1.7, true], [AUR + 21, 'cp5', 1.8, true]]) { L.put('shadow', x, g(x) + 0.02, 0.25, { w: h * asp(n) * 0.8, ay: 0.5, mode: 3, alpha: 0.36 }); L.put(n === 'cp4' && !W.imgs.cp4f ? n : n + 'f', x, g(x) - 0.1, h, { flip: fl, root: 0.03 }); } }
  // resting reindeer, loose about the camp (no harness): lying, digging for lichen, standing
  const RLL = W.layer(-7.5, { cap: 20, dynamic: true, page: 3 });
  const rest = [fig(W, RLL, ['rl0'], 1.5, CAMP + 8, g(CAMP + 8) - 0.04, { breathe: 0.008, dz: 0.5 }), fig(W, RLL, ['rl1'], 1.4, CAMP + 16, g(CAMP + 16) - 0.04, { breathe: 0.009, dz: -2.6, flip: false }),
    fig(W, RLL, ['rl2'], 1.95, CAMP + 33, g(CAMP + 33) - 0.04, { breathe: 0.005, dz: 1.2 }), fig(W, RLL, ['rl3'], 2.05, CAMP + 51.3, g(CAMP + 51.3) - 0.04, { breathe: 0.005, dz: -2.2 }),
    fig(W, RLL, ['rl4', AW4], 1.5, AUR + 10, g(AUR + 10) - 0.04, { breathe: 0.008, dz: 1.6, H: { rl4: 1.5, [AW4]: 1.5 * TN.aw4 } }), fig(W, RLL, ['rl0'], 1.45, AUR + 24, g(AUR + 24) - 0.04, { breathe: 0.008, dz: 0.4, flip: true }), fig(W, RLL, ['rl5'], 1.45, CAMP + 37, g(CAMP + 37) - 0.04, { breathe: 0.006, dz: -3.2 })];
  // the camp's people (adults at or above the camper's size; their layers stand behind him)
  const PPL = W.layer(-3.6, { cap: 20, dynamic: true, page: 3 });
  const mender = fig(W, PPL, ['fk3'], 1.45, CAMP + 10.5, g(CAMP + 10.5) - 0.03, { breathe: 0.005, dz: 0.3, shW: 0.8 });
  const wood = fig(W, PPL, ['fk1'], 1.85, CAMP + 23.5, g(CAMP + 23.5) - 0.03, { breathe: 0.005, flip: true, dz: -0.6 });
  const lasso = fig(W, PPL, ['fk2'], 1.95, CAMP + 40, g(CAMP + 47.5) - 0.03, { breathe: 0.005, dz: -0.4 });
  // (x1c2: the boy stands and watches; he was a walking stride frozen still. aw*: artgen/cut_xreindeer_x1c2.py)
  const boy = fig(W, PPL, ['aw0', 'aw1', 'aw2'], 1.75, AUR + 9.7, g(AUR + 9.7) - 0.03, { breathe: 0.005, dz: 0.2, shW: 0.8 });
  const lantW = fig(W, PPL, ['aw3'], 1.8, AUR - 2.9, g(AUR - 2.9) - 0.03, { breathe: 0.005, dz: -0.3, shW: 0.8 });
  { const p = lantW.pt(0.79, 0.4); PPL.put('glowA', p[0], p[1], 1.1, { ax: 0.5, ay: 0.5, mode: 1, alpha: 0.45, phase: 3, dz: -0.25 }); W.light(p[0], p[1], -3.9, [1, 0.62, 0.3], 0.7, 3.2, 0.25); }
  // the fire, the grandmother stirring her pot on her log, the kettle on its tripod
  const fy = g(FIRE);
  { const L = W.layer(FIREZ - 0.15, { cap: 10, page: 3 });
    L.put('fx0', FIRE, fy - 0.16, 0.5, { w: 1.45, root: 0 });   // the stone ring, embers and charred logs under the flames (seen low: drawn flatter than painted)
    L.put('pr5', FIRE + 0.05, fy - 0.05, 1.3, { root: 0.02 }); L.put('pr3', FIRE + 0.05, fy + 0.62, 0.36, { root: 0 }); }
  { const L = W.layer(FIREZ - 0.55, { cap: 3, page: 3 }); L.put('shadow', FIRE - 1.2, g(FIRE - 1.2) + 0.02, 0.2, { w: 0.8, ay: 0.5, mode: 3, alpha: 0.4 }); L.put('fx1', FIRE - 1.2, g(FIRE - 1.2) - 0.04, 0.42, { root: 0.03 }); }
  W.layer(FIREZ - 0.05, { cap: 2 }).put('shadow', FIRE, fy + 0.02, 0.2, { w: 1.4, ay: 0.5, mode: 3, alpha: 0.6 });
  { const fire = W.fire(FIRE, fy + 0.04, FIREZ, 0.9, 1.25); if (fire.u.uEdgeK) fire.u.uEdgeK.value = 1; }
  W.light(FIRE, fy + 0.6, FIREZ + 0.15, [1, 0.6, 0.26], 1.1, 5.6, 0.35);
  W.particles({ n: 22, kind: 0, follow: false, x0: FIRE, box: [1.2, 4.0, 0.4], y0: fy + 0.5, z0: FIREZ, vel: [0.08, 1.1], wob: [0.3, 0, 2], size: [0.04, 0.1], col: [1, 0.6, 0.2], alpha: 0.9, rise: 1 });
  const GML = W.layer(FIREZ - 0.85, { cap: 6, dynamic: true, page: 3 });
  const granny = fig(W, GML, ['fk0'], 1.5, FIRE - 2.4, g(FIRE - 2.4) - 0.03, { breathe: 0.006, shW: 0.9 });
  // the herder at the fire with the cup, and the cup itself
  const HPL = W.layer(HOSTZ, { cap: 10, dynamic: true, page: 3 });
  const host = fig(W, HPL, ['hp2m', 'hp3', 'hp5', 'hp0'], 1.92, HOSTX, g(HOSTX) - 0.03, { breathe: 0.005, dip: 0.04, flip: true, H: { hp2m: 1.92, hp3: 1.92, hp5: 1.92, hp0: 1.92 } });
  // (x2c, critXR12-3/-4) the cup is the one painted in his mittens: the bowl, and its long handle, which swings round as the cup is turned in the hands
  const cupIn = (L) => ({ L, h: L.put('ck1', -999, -99, 0.106, { ay: -1, alpha: 0, root: 0 }), b: L.put('ck0', -999, -99, 0.173, { ax: 0.5, ay: 0.041, alpha: 0, root: 0 }) });
  // s: where the handle points, -1 to our left .. 0 at us .. 1 to the right; (x, y): the middle of its foot
  const CUP = { A: cupIn(HPL), draw: (c, x, y, z, s, r, a) => { const L = c.L, fl = s > 0, w = Math.max(0.02, abs(s)) * 0.1655; if (c.fl !== fl) { c.fl = fl; L.s.frame(c.h, W.F('ck1'), fl); L.s.aSize[c.h * 4 + 2] = fl ? -0.471 : 1.471; L.s.at[1].needsUpdate = true; }
    L.s.move(c.h, x, y, z); L.s.size(c.h, w, 0.1064); L.s.rot(c.h, r); L.s.look(c.h, a, 0.84); L.s.move(c.b, x, y, z + 0.001); L.s.size(c.b, 0.2247, 0.1726); L.s.rot(c.b, r); L.s.look(c.b, a, 0.84); } };
  // the girl, the calf and the lichen
  const KCL = W.layer(KIDZ, { cap: 16, dynamic: true, page: 3 });
  const girl = fig(W, KCL, ['kd0', 'kd1', 'kd3', 'kd5'], 1.0, CALF - 0.74, g(CALF - 0.74) - 0.02, { breathe: 0.008, dip: 0.04, H: { kd0: 1.0, kd1: 1.0, kd3: 1.25, kd5: 1.28 } });
  const calf = fig(W, KCL, ['cf1', 'cf2', 'cf0', 'cf3', 'cf5'], 1.0, CALF + 0.15, g(CALF + 0.15) - 0.02, { breathe: 0.01, dip: 0.05, flip: true, H: { cf1: 0.82, cf2: 0.82, cf0: 1.02, cf3: 1.0, cf5: 1.04 } });
  const lich = { i: KCL.put('li0', -999, -99, 0.26, { ay: 0, root: 0.12, dz: 0.03, alpha: 0 }), t: -1 };   // (x2a, critXR9-4: the lichen she lets go of stays on the snow)
  // the herders' little dog
  const HDL = W.layer(DOGZ, { cap: 12, dynamic: true, page: 3 });
  const hdog = fig(W, HDL, ['dp0', 'dp1', 'dp2', 'dp5'], 0.62, DOGX + 1.6, g(DOGX + 1.6) - 0.02, { breathe: 0.01, dip: 0.06, flip: false, H: { dp0: 0.62, dp1: 0.5, dp2: 0.58, dp5: 0.58 } });
  const hrunC = walker(W, HDL, ['dr0', 'dr1', 'dr2', 'dr3', 'dr4', 'dr5', 'dr6', 'dr7'], {}, 0.56, 1.25, { shW: 0.7 });
  const BRK = new Pool(W, -1.0, 20, 'bk0', 0, 3, 1.2);   // breath at the camp
  const BRKH = new Pool(W, HOSTZ + 0.05, 8, 'bk0', 0, 3, 1.2), BRKG = new Pool(W, FIREZ - 0.8, 8, 'bk0', 0, 3, 1.2);   // (x1c5: the host's and the granny's, at their own depths)
  await W.breathe();

  // ================================================================ the ride: the pulk behind the riders, the reindeer, the herder, Moss and the camper, the pulk's near side, ropes
  const PB = W.layer(-0.06, { cap: 4, dynamic: true, page: 4 });
  const pShadow = PB.put('shadow', START, 0, 0.3, { w: PW * 0.9, ay: 0.5, mode: 3, alpha: 0.6 });   // (1218, critvid I-S3: 0.42 -> 0.6, the runners pressed into the snow)
  const pBack = PB.put('pulk', START, 0, PH, { w: PW, ay: 0, root: 0 });
  const RNL = W.layer(-0.11, { cap: 8, dynamic: true, page: 4 });   // shade under the reindeer
  const deer = jointed(W, 'deer', RH, { pre: 'rn_', page: 4, L: one(-0.1, 4), sh: RNL, shW: 0.75, feet: true });
  deer.g = walker(W, W.layer(-0.1, { cap: 2, dynamic: true, page: 4 }), ['rq2'], { rq2: RH * RSH, rq3: RH * RSH, rq4: RH * RSH }, RH, 1, { shadow: false });   // its grazing paintings
  const HSH = W.layer(0.03, { cap: 6, dynamic: true, page: 4 });
  const herder = jointed(W, 'herder', HH, { pre: 'rn_', page: 4, L: one(0.04, 4), sh: HSH, shW: 0.5, feet: true });
  const HRL = W.layer(0.04, { cap: 6, dynamic: true, page: 4 });
  herder.gh = { hs0: HH, hs1: HH * 0.995, hs2: HH * 0.997, hs3: HH }; herder.g = walker(W, HRL, ['hs0'], herder.gh, HH, 1, { shadow: false });   // his standing paintings
  W.actors({});
  // the cup at the sip: the same cup in a layer drawn after the camper, so it sits in front of his hands at his mouth
  const CUPF = W.layer(0.12, { cap: 2, dynamic: true, page: 3 }); CUP.B = cupIn(CUPF);
  W.puffs(['br0', 'br1', 'br2', 'br3', 'br4'], 70);
  const PN = W.layer(0.02, { cap: 2, dynamic: true, page: 4 });
  const pNear = PN.put('pulkNear', START, 0, PH, { w: PW, ay: 0, root: 0 });
  const RPL = W.layer(0.06, { cap: 30, dynamic: true, page: 4 });
  const leadR = rope(W, RPL, 8, { thick: 0.028 }), traceR = rope(W, RPL, 6, { thick: 0.04 });
  const NBR = new Pool(W, 0.1, 30, 'bn0', 1, 4, 0.7);
  const ord = { pn: PN.s.mesh.renderOrder, rp: RPL.s.mesh.renderOrder };
  await W.breathe();

  // ================================================================ the near snow and the very front of the picture
  const tufB = W.tufts(['pl6', 'pl7', 'pl11'], -20, LEN + 30, [-2.75, -2.35], 90, [0.3, 0.65], { sway: 0.05, root: 0.25, dens: (x) => (abs(x - CALF) < 3 || abs(x - FIRE) < 4 || abs(x - DOGX) < 3 ? 0 : x > LAKE0 && x < CAMP ? 0.4 : 1) });
  tufB.s.mesh.renderOrder = GML.s.mesh.renderOrder - 0.005;
  // (x1c5) the row now stands behind the walking line's near figures at their new depths; none by the fire and the host, nor round the parked team
  for (let i = 0; i < tufB.s.n; i++) { const x = tufB.s.aPos[i * 3]; if ((x > FIRE - 4 && x < FIRE + 6.2) || (x > CAMP - 3 && x < CAMP + 8) || (x > END - 10 && x < END - 6) || (x > 74 && x < SIG + 12)) tufB.s.move(i, x, -99); }   // (x1c2: the back row stands behind the riders, the herder, the reindeer and the camp's near people: it drew over their legs)
  const tufF = W.tufts(['pl6', 'pl7', 'pl11'], -20, LEN + 30, [1.4, 3.2], 80, [0.4, 0.9], { sway: 0.06, root: 0.25, dens: (x) => (abs(x - SIG - 3) < 9 ? 0.2 : 1) });
  // (x2b, critXR10-15) in the signature the lens is 0.42 m over the snow: whatever stands taller between it and the caravan cuts into the line. None there
  for (let i = 0; i < tufF.s.n; i++) { const x = tufF.s.aPos[i * 3]; if (x > 74 && (x < 100 || (x < SIG + 12 && tufF.s.aSize[i * 4 + 1] > 0.34))) tufF.s.move(i, x, -99); }
  V.fgR = []; { const L = W.layer(4.4, { cap: 60 });
    // (x1c5, critXR5-4 and the sweep: along the walked camp each sits lower, its top well under the pair's feet at every lens; it read as
    // a step they walked along)
    // (x1c4, critXR4-8: none from FIRE - 10 to FIRE - 2: on a phone Moss walked along the top of the one at x 190. Its numbers are still drawn, so
    // the chapter's random row stays as it was)
    for (let x = -12; x < LEN + 30; x += rnd(7, 14)) { if (abs(x - SIG - 3) < 10 || abs(x - AUR - 2) < 8) continue; const n = R() < 0.5 ? 'fg1' : R() < 0.5 ? 'fg4' : 'fg1', h = rnd(0.8, 1.3), fl = R() < 0.5; if ((x > FIRE - 10 && x < FIRE - 2) || (x > AUR && x < END + 3) || (x > 74 && x < SIG)) continue; const sk = x > CAMP - 6 ? (n === 'fg4' ? 0.5 : 0.42) * h : 0; L.put(n, x, g(x) - 0.2 - sk, h, { flip: fl, bright: 0.66, root: 0.06 }); V.fgR.push([n, x, g(x) - 0.2 - sk, h, fl]); }
  }
  // (x1c3) the signature's near foreground, a few steps in front of the pulled-back lens: dwarf birch twigs and dry grass, low and dark
  // against the bright snow along the bottom of the frame (never as tall as the lens is high, so none rises into the caravan's line on the
  // horizon). Behind the ride's lens (and out of its view) at every other time. Their own hash, not the chapter's random row
  { const L = W.layer(26, { cap: 60 }), q = (k) => frac(sin(k * 19.31 + 4.1) * 15731.743), nm = ['pl6', 'pl11', 'fg1', 'pl6', 'pl7'];
    for (let k = 0; k < 30; k++) { const z = 20 + 8 * q(k + 41), x = 86 + 16 * q(k + 3) + (z - 20) * 0.12, n = nm[(q(k + 7) * 5) | 0], h = 0.16 + 0.16 * q(k + 13);
      L.put(n, x, g(x) - h * 0.08, h, { flip: q(k + 11) < 0.5, dz: z - 26, bright: TN.fgB * (0.8 + 0.3 * q(k + 23)), root: 0.2 }); }
    // and a row of bigger clumps right in front of each lens (never taller than 0.36 m: the lens is 0.42 m over the snow)
    // (x1c4: the last six were laid for the old phone lens, SIG - 4.3; they stay where they were, in the desktop's frame)
    for (let k = 0; k < 18; k++) { const z = k < 12 ? 28 + 4 * q(k + 61) : 19 + 4 * q(k + 61), w = ((k < 12 ? 35 : 25.4) - z) * (k < 12 ? 0.5 : 0.14), x = (k < 12 ? SIG + TN.dx : SIG - 4.3) + (q(k + 67) * 2 - 1) * w, n = nm[(q(k + 71) * 5) | 0], h = 0.2 + 0.18 * q(k + 73);
      L.put(n, x, g(x) - h * 0.08, h, { flip: q(k + 79) < 0.5, dz: z - 26, bright: TN.fgB * (0.75 + 0.3 * q(k + 83)), root: 0.2 }); }
    // (x1c4) and a few low clumps 4-12 m in front of the phone's pulled-back lens (z ~62: behind every other lens), along the bottom of
    // its frame; never taller than 0.42 m, so with the eye at 0.7 m none reaches the caravan's hooves on the horizon
    { const zc = 20 * TN.zT * 4.5 / (20 * Math.tan(15 * PI / 180) * (390 / 844)), xc = SIG + TN.dxT;
      for (let k = 0; k < 9; k++) { const d = 4.2 + 8 * q(k + 91), z = zc - d, x = xc + (((k * 0.618 + 0.13) % 1) * 2 - 1) * d * 0.11, n = nm[(q(k + 97) * 5) | 0], h = 0.22 + 0.2 * q(k + 101);
        L.put(n, x, g(x) - h * 0.08, h, { flip: q(k + 103) < 0.5, dz: z - 26, bright: TN.fgB * (0.75 + 0.3 * q(k + 107)), root: 0.2 }); } } }
  // diamond dust: tiny ice crystals glittering in the low sun
  W.particles({ n: 140, kind: 0, box: [46, 7, 16], y0: 0.3, z0: -6, vel: [0.12, -0.05], wob: [0.4, 0.2, 0.4], size: [0.015, 0.04], col: [1, 0.92, 0.86], alpha: 0.6, tw: 2.4, twAmt: 1 });
  await W.breathe();

  return { CSL, CRF, CNL, H, S0, sfx, CV, units, cherd, CBR, PITCH, RX2TR, TRL, AUR_I, ptarm, pfly, BDL, hare, hrun, SMK, smokeAt, rest, host, CUP, HPL, girl, calf, lich, KCL, hdog, hrunC, HDL, granny, mender, wood, lasso, boy, lantW, BRK, BRKH, BRKG, FZ: FIREZ, WZ: FIREZ - 0.55,
    PB, pShadow, pBack, deer, herder, PN, pNear, leadR, traceR, NBR, ord, RPL };
}

// ------------------------------------------------------------------ the chapter's play
async function xrRun(W) {
  const K = await xrBuild(W);
  const { CSL, CRF, CNL, H, S0, sfx, CV, units, cherd, CBR, PITCH, RX2TR, TRL, AUR_I, ptarm, pfly, BDL, hare, hrun, SMK, smokeAt, host, CUP, HPL, girl, calf, hdog, hrunC, granny, BRK, BRKH, BRKG, PB, pShadow, pBack, deer, herder, PN, pNear, leadR, traceR, NBR, ord, RPL } = K;
  // ---- sound
  const beds = {};
  const sounds = () => { if (beds.ok || !audio.ready) return; beds.ok = true;
    audio.sfxLoad(['xr_bell', 'xr_snort', 'xr_grunt', 'xr_flush', 'xr_calf', 'xr_yip', 'xr_cup', 'xr_giggle', 'xr_climb', 'xr_aurora']);
    beds.run = audio.bed('xr_runners'); beds.bells = audio.bed('xr_bells', { rev: 0.12 }); beds.wind = audio.bed('xr_wind', { rev: 0.1 }); beds.camp = audio.bed('xr_camp', { rev: 0.12 }); };
  const bedSet = (k, v) => { const b = beds[k]; if (b && b.gain) b.gain(v); else if (b && b.set) b.set(v); };
  W.keep({ dispose: () => { for (const k of ['run', 'bells', 'wind', 'camp']) if (beds[k] && beds[k].stop) beds[k].stop(0.8); document.body.classList.remove('capshade'); { const st = document.getElementById('story'); if (st && st.dataset.xr) { delete st.dataset.xr; st.style.background = ''; st.style.textShadow = ''; } } { const hn = document.getElementById('hint'); if (hn && hn.dataset.xr) { delete hn.dataset.xr; hn.style.transition = ''; } } if (W.S) { W.S.capTop = false; W.S.auto = 0; W.S.palP = undefined; } W.camIn = null; W.dogIn = null; } });

  // ================================================================ the ride: the held key drives; the herder stops on the shore for the caravan, and at the camp
  const T = { x: START - pu(SEATU), y: 0, z: 0, pitch: 0 };
  const tpt = (u, v) => { const dx = pu(u), dy = pv(v), c = cos(T.pitch), s = sin(T.pitch); return [T.x + dx * c - dy * s, T.y + dx * s + dy * c]; };
  const stopAt = (S, x, tgt) => (S.px < x ? Math.min(tgt, Math.max(0.3, (x - S.px) * 0.8)) : 0);
  const sg = { st: 0, t: 0 }; V.sig = sg;
  const au = { st: 0, t: 0 }; V.aur = au;
  const sigHold = () => sg.st > 0 && sg.st < 5;
  const parkX = () => PARKX + (W.gfx.cam.aspect < 1 ? 1.4 : 0);   // (x2a: on a phone a step further on, so under the aurora a sled, not a pair of antlers, is behind the camper's head)
  // started further on (the chapter menu, a test, a take): on foot past the camp, the sled parked there
  const lateStart = (S) => { if (!H.started) H.started = true;
    if (V.ride && !H.climb && S.px > CAMP + 0.5) { V.ride = false; sg.st = 9; H.climb = { t: 9, dogDone: true, done: true, out: true }; T.x = CAMP - pu(SEATU); T.z = PARKZ; parkOrder();
      W.shadows.s.look(0, 0.8); W.shadows.s.look(1, 0.7); W.camIn = null; W.dogIn = null; CV.st = 'park'; CV.head = parkX(); CV.v = 0;
      if (S.dog) { S.dog.x = S.px - 0.9; S.dog.y = g(S.dog.x); S.dog.z = 0.45; S.dog.mode = 'heel'; S.dog.timer = 4; S.dog.spot = S.px; S.dog.sit = false; S.dog.lie = false; } }
    if (V.ride && sg.st === 0 && S.px > SIG + 0.6) sg.st = 9; };
  const parkOrder = () => { PN.s.mesh.renderOrder = W.dogBack.mesh.renderOrder - 0.2; RPL.s.mesh.renderOrder = W.dogBack.mesh.renderOrder - 0.15; };
  W.drive = (S, Wd, dt, want) => {
    lateStart(S);
    // the last steps up to the herder with the cup are walked for us
    if (!V.ride && H.cup.st === 2 && H.cup.walk) { const d = MEET - S.px; if ((d < 0.03 && S.vel < 0.1) || d < -0.05 || H.cup.t > 3.5) { S.vel = 0; H.cup.walk = false; H.cup.t = 0; touch(S, HOSTX, { busy: 0.4, reach: 0, look: 6, alert: 0 }); } else S.vel = lerp(S.vel, clamp(d * 2.2, 0.03, 1.3), ease(dt, 6)); return true; }   // (x1c3, critXR3-14: slows right down into the last step, as a walker stopping does; it stopped dead from a stride and the reach began in a lunge)
    // (x2b, critXR10-1) the last picture: the pair come to a stand by themselves
    if (V.fin.st === 1 || V.fin.st === 2) { const d = finX() - S.px; S.vel = lerp(S.vel, d < 0.015 ? 0 : clamp(d * 1.7, 0.04, 1.5), ease(dt, 7)); if (d < 0.02) S.vel = 0; return true; }
    if (!V.ride) return false;
    V.want = want; let tgt = want > 0 ? RIDE : 0;
    if (sg.st < 5 && S.px > SIG - 14) tgt = stopAt(S, SIG, tgt);
    if (S.px > CAMP - 14) tgt = stopAt(S, CAMP, tgt);
    if (H.climb) tgt = 0;
    S.vel = lerp(S.vel, tgt, ease(dt, tgt > S.vel ? 0.7 : 1.4));
    if (S.vel < 0.04 && tgt <= 0.3 && ((sg.st < 5 && abs(S.px - SIG) < 0.12) || abs(S.px - CAMP) < 0.12)) S.vel = 0;
    // (at the camp, holding the way on for a second and a half climbs out too)
    if (!H.climb && abs(S.px - CAMP) < 0.2 && S.vel < 0.1 && want > 0) { H.holdT = (H.holdT || 0) + dt; if (H.holdT > 1.5) { H.climb = { t: 0 }; H.holdT = 0; } } else H.holdT = 0;
    return true;
  };
  W.bar = (S, nx) => {
    lateStart(S);
    if (V.ride) { if (sg.st < 5 && S.px <= SIG + 0.01) nx = Math.min(nx, SIG); nx = Math.min(nx, CAMP); }
    if (!V.ride && au.st > 0 && au.st < 5 && !au.free && S.px <= AUR + 0.01) nx = Math.min(nx, AUR);
    if (V.fin.st > 0 && V.fin.st < 3) nx = Math.min(nx, Math.max(S.px, finX()));
    if (!V.ride && H.cup.st === 2) nx = Math.min(nx, Math.max(S.px, MEET));
    return nx;
  };
  // space while riding: Moss's happy bark
  W.interact({ x: () => S0().px + 40, r: 60, hint: null, once: false, again: 1.6, when: () => V.ride && !H.climb && !(W.acts.cur && W.acts.cur.hint), onAct: (S) => { S.dogBark = true; } });
  W.interact({ x: () => S0().px, r: 50, hint: 'climb out', y: 2.6, when: (S) => V.ride && abs(S.px - CAMP) < 0.2 && S.vel < 0.1 && !H.climb, onAct: () => { H.climb = { t: 0 }; } });
  // (the prompt floats over its x: over the girl and the calf, not over the lit lavvu where it had no contrast; same reach from the left)
  W.interact({ x: CALF - 0.4, r: 3.6, hint: 'let moss say hello', y: 2.3, z: KIDZ, when: () => !V.ride && H.calf.st === 1, onAct: (S) => { H.calf.st = 2; H.calf.t = 0; notice(S, CALF, 4, 0); } });
  // (from x MEET - 1.35 on: earlier, the camper stopped on the fire's spot and the flames licked round his legs)
  W.interact({ x: MEET - 0.45, r: 1.2, hint: 'take the cup', y: 2.2, z: HOSTZ, when: () => !V.ride && H.cup.st === 1, onAct: () => { H.cup.st = 2; H.cup.t = 0; H.cup.walk = true; } });
  W.dbgXr = { V, H, K, T, CV, sg, au, AU_TN };
  // ================================================================ the last picture (x2b, critXR10-1/-E1): at finX() the pair stand; the fire fox on the rise ahead looks back and
  // sweeps its light into the sky once more (l33_magic.js, from W.xrFarewell: seconds since they stopped), the river answers (W.xrFlare), Moss takes two
  // steps toward it. Four seconds after both are in their places (eight at the most) the chapter hands over, the pair walking on as the card comes
  W.ticks.push((S, dt) => { const f = V.fin, px = S.px;
    V.finK = lerp(V.finK || 0, f.st > 0 || (!V.ride && px > finX() - 4 && px < END) ? sstep(finX() - 4, finX() - 0.5, px) : 0, ease(dt, 2.2));
    if (f.st === 0) { if (V.ride || px < finX() - 1.9) return; if (px > finX() + 0.6) { f.st = 9; return; } f.st = 1; f.t = 0; f.r = 0; if (audio.musicDuck) audio.musicDuck(0.82, 7); }
    if (f.st > 2) return; S.busy = Math.max(S.busy || 0, 0.2); S.busyX = px; S.facing = 1; { const hn = document.getElementById('hint'); if (hn && hn.style.opacity !== '0') hn.style.opacity = '0'; }
    if (f.st === 1 && S.vel < 0.05 && px > finX() - 0.06) { f.st = 2; f.t = 0; W.xrFarewell = 0; }
    if (f.st === 2) { f.t += dt; W.xrFarewell = f.t; W.camIn = { lookAt: f.t > 0.3 ? 4 : undefined }; const fx = W.dbgMag && W.dbgMag.fox; if (!fx || !fx.st || fx.st === 6) f.r += dt;
      if (!fx && f.t > 1 && !f.snd) { f.snd = 1; sfx('xr_aurora', { g: 0.4 }); sfx('xr_bell', { g: 0.2 }); }
      if (f.r >= 4 || f.t > 8) { f.st = 3; W.camIn = null; } } });

  // ================================================================ Moss: in the sled; out; with the calf; with the herders' dog; by the fire
  W.dogCtl = (S, d, dt) => {
    if (V.ride && !(H.climb && H.climb.t > 0.5)) { const p = tpt(DOGU, DOGV); d.x = p[0]; d.y = p[1]; d.z = T.z + 0.01; d.facing = 1; d.speed=(window.__nexoraSpeedMul?__nexoraSpeedMul(d.animSpeed = 0):(d.animSpeed = 0)); d.sit = true; d.lie = false; d.sniff = false; d.wag = 0.35 + (S.vel > 1 ? 0.3 : 0) + (sigHold() ? 0.3 : 0); d.pant = false; d.alert = sigHold() && sg.t > 2; return true; }
    if (H.climb && !H.climb.dogDone) {   // out after the camper: a crouch, one hop over the sled's side to the snow
      const c = H.climb, t = c.t - 0.5, p0 = tpt(DOGU, DOGV), x1 = p0[0] + 0.5;
      d.facing = 1; d.lie = false; d.sniff = false; d.wag = 0.9; d.speed=(window.__nexoraSpeedMul?__nexoraSpeedMul(d.animSpeed = 0):(d.animSpeed = 0));
      if (t < 0.75) { const u = sstep(0.25, 0.75, t); if (!c.hop && t > 0.25) { c.hop = 1; S.dogJump = true; } d.x = lerp(p0[0], x1, u); d.y = lerp(p0[1], g(x1), u) + 0.48 * sin(PI * u); d.z = lerp(T.z + 0.01, 0.55, u); d.sit = t < 0.3; }
      else { d.x = x1; d.y = g(x1); d.z = 0.55; d.sit = true; c.dogDone = true; d.mode = 'heel'; d.timer = 4; d.spot = S.px; d.sn = 0; d.leash = false; d.leashT = 0; W.shadows.s.look(1, 0.7); }
      return true; }
    const fireZ = (x, z0) => lerp(z0, TN.fireZ, 1 - sstep(0.8, 1.9, abs(x - FIRE)));   // (x1c6) in front of the fire's foot: low in the frame, the flames clear above him
    const go = (tx, tz, vmax = 2.6) => { const dx = tx - d.x, ad = abs(dx), sp = ad > 0.08 ? Math.min(vmax, 0.7 + ad * 2.0) : 0; d.speed=(window.__nexoraSpeedMul?__nexoraSpeedMul(lerp(d.speed || 0, sp, ease(dt, 6))):(lerp(d.speed || 0, sp, ease(dt, 6)))); if (sp > 0.05) { d.facing = dx > 0 ? 1 : -1; d.x += Math.sign(dx) * Math.min(ad, d.speed * dt); } d.animSpeed=(window.__nexoraSpeedMul?__nexoraSpeedMul(d.speed):(d.speed)); d.z = lerp(d.z, tz, ease(dt, 3)); d.y = g(d.x); d.sit = d.speed < 0.2; d.sniff = false; d.lie = false; return ad; };
    const c = H.calf;
    // (x1c3, critXR3-3) past the kneeling girl he keeps well to the front (low in the frame, under her, never over her), then comes up beside
    // the calf; afterwards he waits on the calf's far side until we walk on past it, instead of trotting back across her to us
    if (c.st >= 2 && c.st <= 4) { const ad = go(CALF + 1.15, lerp(2.3, KIDZ + 0.65, sstep(CALF + 0.1, CALF + 1.05, d.x)), 2.0);   // (the depth follows his x: no sideways slide once he stands)
      d.wag = 1; if (ad < 0.1) { d.facing = -1; d.sniff = c.st === 2; d.sit = false; } if (c.st === 4 && c.t > 0.4 && !c.bow) { c.bow = 1; S.dogPlayT = 1.4; } return true; }
    // near the kneeling girl at any other time (walking up to her before the moment, following us on past her after it) he keeps short of her
    // while she waits, and passes her well to the front
    // (x1c6, critXR6-1: he waits short of her only while we stand by her; walking on past without answering, he comes with us (never more
    // than 0.6 m behind, so he stays in the frame, the phone's too), still passing low in front of her)
    // (x1c6, critXR6-7: after the bow he waits on her far side only while we are near; walking back left he follows)
    const bowWait = c.st >= 5 && c.st <= 6 && c.bow && S.px < CALF + 0.6 && S.px > CALF - 2 && abs(S.px - CALF) < 8;
    if (!H.watch && !(c.st >= 2 && c.st <= 4) && abs(d.x - CALF) < 2.7 && abs(S.px - CALF) < 9 && !bowWait) {
      const wait = c.st <= 1 && S.px < CALF - 0.3, tx = wait ? Math.max(S.px - 0.6, Math.min(S.px + 0.9, CALF - 1.75)) : S.px + 0.9, tz = lerp(2.3, 0.45, sstep(1.4, 2.5, abs(d.x - CALF + 0.3)));
      const ad = go(tx, tz, wait ? 2.4 : 3.6); d.wag = 0.6; if (ad < 0.1) { d.facing = 1; d.sit = wait; d.alert = wait; } return true; }
    if (bowWait) { const ad = go(CALF + 1.6, 0.35, 1.6); d.wag = 0.7; if (ad < 0.1) { d.facing = -1; d.sit = true; } return true; }
    // (x2b, critXR10-4) the aurora's stop goes before the dogs' game: entered late, the chapter sent him 18 m back to play while we stood under the sky
    // (the fire fox's meeting: l33_magic.js asks for him at W.xrFoxMeet {x, z} while `on`; on a phone the fox is only a step away, so he waits for the lens)
    if (au.st > 0 && au.st < 9) { const fm = W.xrFoxMeet; if (fm && fm.on && (W.gfx.cam.aspect > 1 || (au.ct || 0) > 4.3)) { const ad = go(fm.x, fm.z, 1.7); d.sit = false; d.wag = 1; d.alert = true; if (ad < 0.1) d.facing = 1; return true; }
      const ad = go(AUR + 1.0, 0.35, 2.2); if (ad < 0.1) { d.facing = 1; d.sit = true; d.alert = au.t > 3; d.wag = 0.4; } return true; }
    if (V.fin.st > 0 && V.fin.st < 9) { const ad = go(S.px + 0.95 + (W.gfx.cam.aspect < 1 ? 0.3 : 0.5) * sstep(1.6, 2.4, V.fin.t), 0.45, V.fin.t > 0 ? 0.9 : 3.2); d.wag = 0.8; d.alert = true; if (ad < 0.1) { d.facing = 1; d.sit = false; } return true; }
    const dg = H.dog;
    // (x1c5: a body length behind it on screen, at his own depth)
    if (dg.st === 2) { // runs with the herders' dog, side by side: back past us, out ahead, back (campTick sets the legs)
      go(H.dx !== undefined ? onScreenX(H.dx, DOGZ, 0.4) - 0.8 * Math.sign(H.dgV || 1) : S.px, 0.4, 4.8); d.wag = 1; d.pant = true; return true; }
    // (x1c2: he sits this side of the fire, by the woodpile, and watches the cup from there: trotting over to the far side he seemed to stand in the flames)
    // (x1c6, critXR6-3/-5: he waited at the woodpile, out of the phone's frame, then trotted in front of the fire after the cup: now he waits
    // there only while we are still this side of the fire; once we are past it he crosses (low in the frame, in front of the fire's foot) and
    // sits at our heels between the fire and us, in the frame on every screen, and walks on with us from there)
    if (H.cup.st >= 1 && H.cup.st <= 3 && S.px > FIRE - 3.5 && S.px < MEET + 1.5) { const past = S.px > FIRE + 0.6, tx = past ? Math.max(FIRE + 1.2, Math.min(S.px - 0.8, MEET - 0.8)) : Math.min(S.px - 0.9, FIRE - 0.95);
      const ad = go(tx, fireZ(d.x, 0.6), 2.4); if (ad < 0.1) { d.facing = 1; d.sit = true; d.wag = 0.6; } return true; }
    // (x1c6, critXR6-5) passing the fire any other time (walking back left past it), he keeps low in the frame, in front of its foot
    if (!V.ride && abs(d.x - FIRE) < 1.9 && abs(S.px - FIRE) < 4.5 && !(au.st > 0 && au.st < 9)) { go(S.px + (S.facing || 1) * 1.0, fireZ(d.x, 0.45), 3.0); d.wag = 0.4; return true; }
    // (x1c6) on a phone his own runs ahead (a dash, leading the way) stay inside its narrow frame: 3.2 m at most, not 4.4 / 10
    if (V.foxNear && au.st >= 9) { const ad = go(S.px + 1.0, 0.45, 3.6); d.wag = 0.6; if (ad < 0.1) { d.facing = 1; d.sit = S.vel < 0.1; d.alert = true; } return true; }   // (x2a, magXR: he keeps at our side while the fire fox leads, never running ahead of it or behind the rise)
    if (W.gfx.cam.aspect < 1) { if (d.mode === 'zoom' && d.spot !== undefined) d.spot = S.px + clamp(d.spot - S.px, -3.2, 3.2); if (d.mode === 'lead' && d.off > 3.2) d.off = 3.2; }
    return false;
  };

  // ================================================================ every frame
  let brT = 0, smT = 0, cbT = 0, campBrT = 0;
  // parked: the head goes down in steps, it grazes, nibbles on, and now and then lifts its head for a look
  let grT = 0; const graze = () => { const p = grT % 12; return p < 0.24 ? 'rq2' : p < 0.48 ? 'rq3' : p > 9.3 ? 'rq0' : p > 9.06 ? 'rq2' : p > 8.82 ? 'rq3' : (p > 3.2 && p < 3.5) || (p > 6.1 && p < 6.4) ? 'rq3' : 'rq4'; };
  W.ticks.push((S, dt, T0) => {
    W.S = S; V.S = S; sounds();
    if (V.dxF !== undefined) V.dxF = lerp(V.dxF, V.dxT, ease(dt, 2.6));
    if (W.dog && !W.dog.barkRise) { W.dog.barkRise = 0.1; W.dog.legEase = true; W.dog.turnEase = true; } if (W.camper && !W.camper.knEase) { W.camper.knEase = 14; W.camper.turnEase = true; }   // (x2a, critXR9-6: a fidget cut short by a step fades out, as in chapter IV; chars3d.js x1c16)
    const px = S.px;
    skyStage(S);
    if (!H.started) lateStart(S);
    S.capTop = true; if (!document.body.classList.contains('capshade')) document.body.classList.add('capshade');
    // (x1c3, critXR3-7) over the pale pink forest sky the shared shade was too light for the cream caption: a deeper one, this chapter only
    { const st = document.getElementById('story'); if (st && !st.dataset.xr) { st.dataset.xr = '1'; st.style.background = 'radial-gradient(closest-side, rgba(14,10,22,.74) 0%, rgba(14,10,22,.56) 60%, rgba(14,10,22,0) 100%)'; st.style.textShadow = '0 1px 3px rgba(0,0,0,.75), 0 0 14px rgba(20,10,30,.6)'; } }
    // (x1c3, critXR3-4) started on foot past the camp (the chapter menu): the ride's controls hint, shown before the first frame parked the
    // sled, gives way to the walking one
    if (!V.ride) { const hn = document.getElementById('hint'); if (hn && /to ride/.test(hn.textContent) && hn.style.opacity !== '0') W.ctlHint = true; }
    // (x1c7, critXR7-5) the camper climbing out of the pulk (and the 'climb out' prompt at the stop): the ride's controls bar steps aside at once,
    // the walking one comes when he lands (W.ctlHint at cl.out)
    if (V.ride && (H.climb || (W.acts.cur && W.acts.cur.hint === 'climb out'))) { const hn = document.getElementById('hint'); if (hn && hn.style.opacity !== '0') hn.style.opacity = '0'; }
    // (x1c7, critXR7-6) on foot the controls bar fades in 0.4 s, not the page's 1.2 s, and it has left before the calf's prompt comes, so the
    // caption, the prompt and the bar are never up together
    if (!V.ride) { const hn = document.getElementById('hint'); if (hn && !hn.dataset.xr) { hn.dataset.xr = '1'; hn.style.transition = 'opacity .4s ease'; }
      if (hn && H.calf.st === 1 && px > CALF - 7.5 && px < CALF + 2 && hn.style.opacity !== '0') { hn.style.opacity = '0'; S.walked = Math.max(S.walked || 0, 10.5); } }
    // a moment's own prompt is up: the controls bar (which also offers SPACE, to pet Moss) steps aside
    if (!V.ride && W.acts.cur && W.acts.cur.hint) { const hn = document.getElementById('hint'); if (hn && hn.style.opacity !== '0') hn.style.opacity = '0'; S.walked = Math.max(S.walked || 0, 10.5); }   // (x1c2: walked past 10 m the engine lets its controls hint go for good; it came back under the calf's prompt)
    // ---- beds: runners while moving, the caravan's bells near the lake, the wind on the open shore, the camp
    const mv = V.ride ? clamp(S.vel / 2, 0, 1) : 0;
    bedSet('run', mv * 0.8); bedSet('bells', 0.25 * mv + 0.7 * sstep(SIG - 30, SIG - 8, px) * (1 - sstep(CAMP + 50, CAMP + 80, px)) * (CV.st === 'walk' ? 1 : 0.4) + (CV.st === 'north' ? 0.45 * clamp(CV.v / TN.cvN, 0, 1) : 0) + (sigHold() ? 0.3 * sstep(4, 8, sg.t) * (1 - sstep(10, 14, sg.t)) : 0));   // (x2b: a swell as the herder passes the middle of the sun)
    bedSet('wind', 0.5 * sstep(LAKE0 - 6, LAKE0 + 10, px) * (1 - sstep(CAMP, CAMP + 20, px)) + 0.15);
    bedSet('camp', 0.8 * sstep(CAMP - 10, CAMP + 6, px));

    // ---- the pulk: where it is, its gentle sway over the snow
    if (V.ride) T.x = px - pu(SEATU);
    const v = V.ride ? S.vel : 0;
    V.ph = (V.ph || 0) + v * dt * 1.6;
    T.pitch = Math.atan(slopeAt(T.x, 1.3)) * 0.9 + 0.006 * sin(V.ph * 1.3) * clamp(v / 2, 0, 1);
    T.y = g(T.x) + 0.006 * abs(sin(V.ph * PI)) * clamp(v / 2, 0, 1);
    if (V.ride && px > CAMP - 8) T.z = lerp(T.z, PARKZ * sstep(CAMP - 8, CAMP - 1, px), ease(dt, 4));
    PB.s.move(pShadow, T.x + 0.1, g(T.x) + 0.02, T.z - 0.08); PB.s.move(pBack, T.x, T.y, T.z - 0.06); PB.s.rot(pBack, T.pitch);
    PN.s.move(pNear, T.x, T.y, T.z + 0.02); PN.s.rot(pNear, T.pitch);
    // the reindeer ahead of it: the trace from its girth ring reaches the prow ring; the herder ahead of it, the lead rope from his mitten to the halter
    const prow = tpt(PROW[0], PROW[1]);
    const rx = prow[0] + 1.25 - (GIRTH[0] - 0.5) * RW;
    const moving = v > 0.08;
    if (H.climb && H.climb.t > 2) grT += dt;
    const rpose = !moving && H.climb && H.climb.t > 2 ? graze() : null, gz = rpose && rpose !== 'rq0';
    deer.rot = Math.atan(slopeAt(rx, 1.0)) * 0.7; deer.a = gz ? 0 : 1;
    // (1218) standing, it is never a still picture: at the caravan it throws its head up in answer (OURT), elsewhere an idle toss now and then
    const otoss = sigHold() ? OURT.reduce((m, t) => { const q = sg.t - t; return Math.max(m, sstep(0, 0.22, q) * (1 - sstep(0.32, 0.7, q))); }, 0) : !moving ? (() => { const q = (T0 + 1.3) % 6.1; return 0.5 * sstep(0, 0.25, q) * (1 - sstep(0.35, 0.8, q)); })() : 0;
    deer.draw(rx, g(rx) - 0.03, T.z - 0.1, v, { dt, ground: g, exact: px > CAMP - 8, up: sigHold() && sg.t > 3 && sg.t < 12 ? 1 : 0, toss: otoss });
    // (1218, critvid I-S3 / polish 3) a little snow kicked up where each hoof and boot comes down
    for (const [fg_, z_] of [[deer, T.z - 0.09], [herder, T.z + 0.05]]) for (const n in fg_.R.legs) { const L = fg_.R.legs[n], w_ = !!L.sw; if (L.was && !w_ && v > 0.3 && !gz && Math.random() < 0.85) W.puff(L.w + (fg_ === deer ? -0.05 : 0.05), g(L.w) + 0.03, { name: 'br' + ((Math.random() * 5) | 0), n: 1, size: fg_ === deer ? 0.13 : 0.1, grow: 1.7, up: 0.16, vx: -0.25 - 0.2 * v, spread: 0.06, life: 0.65, alpha: 0.4, grav: -0.12, z: z_ + (n[1] === 'F' ? -0.04 : 0.02) }); L.was = w_; }
    if (gz) { deer.g.rot = deer.rot; deer.g.a = 1; deer.g.draw(rx, g(rx) - 0.03, T.z - 0.1, rpose); } else deer.g.hide();
    const gAt = (k) => { const p = RSP[+rpose[2]][k]; return deer.g.pt(p[0], p[1]); }, hal = gz ? gAt(0) : deer.pt('halter'), gir = gz ? gAt(1) : deer.pt('girth');
    const hx = rx + 0.95 + 1.25 + 0.6;   // from the reindeer's body, not its halter: he stands still while it lowers its head
    // the herder walks and stands as the jointed painting; looking back at us, a nod, a turn to us, the greeting are standing paintings
    // (x2c, critXR12-1) ONE of them at a time, changed in a small dip as every other figure here (they were laid over each other: two faces, two hats)
    // (1218: the greeting 11.3-14 -> 9.4-12.3, answering the caravan's herder (8.6-11.6) before a held key drives on at 12.5)
    const greet = sigHold() && sg.t > 9.4 && sg.t < 12.3, hpose = moving ? null : (greet ? 'hs3' : sigHold() && sg.t > 4 && sg.t < 9.4 ? 'hs1' : H.climb && H.climb.t > 1 ? (H.climb.t > 3 && H.climb.t < 5 ? 'hs3' : 'hs2') : null);
    const hA = herder.g, hq = herder.q || (herder.q = { vis: null, cur: null, f: false, cf: false, ht: 9 });
    if (hq.cur !== hpose || (hpose && hq.cf !== greet)) { hq.cur = hpose; hq.cf = greet; hq.ht = 0; }
    hq.ht += dt; if (hq.ht >= 0.08) { hq.vis = hq.cur; hq.f = hq.cf; }
    { const t = hq.ht, dip = t < 0.08 ? sm(t / 0.08) : t < 0.7 ? Math.exp(-(t - 0.08) * 8) * cos((t - 0.08) * 17) : 0;
      herder.rot = Math.atan(slopeAt(hx, 0.6)) * 0.3; herder.draw(hx, g(hx) - 0.03, T.z + 0.04, v, { dt, ground: g, dip: 24 * dip });
      if (hq.vis) { herder.near.look(0, 1); hA.turn(hq.f); hA.a = 1; hA.rot = herder.rot; hA.draw(hx, g(hx) - 0.03, T.z + 0.042, hq.vis); const hh = herder.gh[hq.vis]; hA.L.s.size(hA.i, hh * W.F(hq.vis).aspect * (1 + 0.02 * dip), hh * (1 - 0.04 * dip) * (1 + 0.006 * sin(T0 * 1.4))); } else hA.hide(); }   // (1218: standing, he breathes)
    const hand = hq.vis ? hA.pt(HAND[0], HAND[1]) : herder.pt('hand');
    const sagL = moving ? 0.06 : 0.16;
    V.leadA = lerp(V.leadA === undefined ? 1 : V.leadA, hq.vis === 'hs2' ? 0 : 1, ease(dt, 7)); leadR.draw(hand[0], hand[1], hal[0], hal[1], T.z + 0.03, sagL, V.leadA);
    traceR.draw(gir[0], gir[1], prow[0], prow[1], T.z + 0.05, 0.04, 1);
    // breath: the reindeer's and the herder's, warm in the low sun; the camper's and Moss's in the cold
    brT -= dt; if (brT < 0) { brT = 1.4 + Math.random() * 0.8; const n = deer.pt('nose'); if (!gz) NBR.emit(n[0] + 0.14, n[1] - 0.03, { n: 2, name: 'bn' + ((Math.random() * 5) | 0), spread: 0.07, vx: 0.4 + v, vs: 0.16, up: 0.12, grav: 0.04, size: 0.36, grow: 1.8, life: 1.6, alpha: 0.22, drag: 1.4 });
      const hm = herder.pt('mouth'); NBR.emit(hm[0] + 0.14, hm[1] - 0.02, { n: 2, name: 'bn' + ((Math.random() * 5) | 0), spread: 0.05, vx: 0.25 + v, vs: 0.12, up: 0.1, grav: 0.03, size: 0.2, grow: 1.7, life: 1.3, alpha: 0.18, drag: 1.4 });
      if (V.ride && Math.random() < 0.6) { const ch = tpt(SEATU + 0.08, SEATV + 0.88); W.puff(ch[0] + 0.12, ch[1], { name: 'br' + ((Math.random() * 5) | 0), n: 1, size: 0.16, grow: 1.6, up: 0.12, vx: 0.2 + v * 0.8, spread: 0.04, life: 1.2, alpha: 0.35, grav: 0.02, z: T.z + 0.05 }); } }
    if (moving && Math.random() < dt * 3) { const r = tpt(0.12, 0.02); W.puff(r[0], g(r[0]) + 0.04, { name: 'br' + ((Math.random() * 5) | 0), n: 1, size: 0.14, grow: 1.8, up: 0.12, vx: -0.3, spread: 0.3, life: 0.9, alpha: 0.28, grav: -0.05, z: T.z - 0.02 }); }   // powder thrown off the runners

    // ---- the riders: the camper on the fur in the sled (the engine knows him only as a walker), Moss in front of him
    const c = W.camper, cm = W.is3D ? 3 : 0;
    if (V.ride || (H.climb && !H.climb.out)) {
      const cl = H.climb, t = cl ? cl.t : 0;
      const seat = tpt(SEATU, SEATV), sx = seat[0], sy = seat[1] - BENCH + 0.045, sz = T.z, ox = CAMP + 0.5;   // (+4.5 cm: his boot tips showed below the hull)
      // (x1c4, critXR4-4) climbing out: he stands up on the sled's floor (its near side still over his legs), steps up onto the near rim (only
      // with his feet on it is the near side drawn behind him), a little crouch, and a hop down onto the snow toward us. He used to slide
      // out through the near side still sitting. Moss hops out first (W.dogCtl): from 0.75 s the near side covers the camper only
      const x1 = sx + 0.22, u1 = SEATU + 0.22 / PW, rimY = tpt(u1, nearV(u1))[1];
      let cx = sx, cy = sy, cz = sz;
      if (cl && t > CLB[0]) { const u = sstep(CLB[0], CLB[1], t); cx = lerp(sx, x1, u); cy = lerp(sy, rimY, u) + 0.06 * sin(PI * u); }
      if (cl && t > CLB[2]) { const u = clamp((t - CLB[2]) / HOP, 0, 1); cx = lerp(x1, ox, sm(u)); cy = lerp(rimY, g(ox), u * u) + 0.2 * sin(PI * Math.min(1, u * 1.7)) * (1 - u); cz = lerp(sz, 0, sm(u)); }
      W.camperS.set(0, c.frame, cx, cy, cz, c.hM, { ay: c.ay, flip: false, bright: S.charBright || 1, mode: cm, rot: V.ride && !cl ? T.pitch * 0.8 : 0 });
      if (c.setWorld) c.setWorld(cx, cy, cz, 1);
      W.shadows.s.look(0, cl && t > CLB[2] + HOP * 0.86 ? 0.8 : 0); if (!cl || !cl.dogDone) W.shadows.s.look(1, 0);
      // (standing up: the bench stays under him while the sit eases out, or he sank through a sit on the floor below the near side)
      W.camIn = cl && t > 0.15 ? { bench: BENCH, speed: 0, hold2: { w: 1 - sstep(0.1, 0.6, t), n: TN.hN, f: TN.hF } } : { sit: 1, bench: BENCH, speed: 0, lookAt: sigHold() && sg.t > 1.5 ? (sg.t < 9.8 ? -3 : sg.t < 10.8 ? undefined : 3) : undefined, hold2: { w: 1, n: TN.hN, f: TN.hF } };   // (x1c2: both hands rest in his lap; the near one hung open over the hull)
      if (cl && t > CLB[1] + 0.02 && t < CLB[1] + 0.12) S.kneelT = 0.16;
      W.dogIn = V.ride && !(cl && cl.t > 0.5) ? { toCam: sigHold() ? 0.2 : 0.5, wind: clamp(S.vel / 3.2, 0, 1) * 0.5 } : null;
      // the climb out: over the side of the sled toward us; half way the near side goes behind him
      if (cl) { cl.t += dt; S.busy = Math.max(S.busy, 0.2); S.busyX = S.px;
        if (!cl.snd) { cl.snd = 1; sfx('xr_climb', { g: 0.5 }); }
        if (cl.t > 0.75 && !cl.half) { cl.half = 1; PN.s.mesh.renderOrder = W.camperS.mesh.renderOrder + 0.5; }
        if (cl.t > CLB[0] && cy >= rimY - 0.02 && !cl.swap) { cl.swap = 1; parkOrder(); }
        if (cl.t > CLB[2] + HOP + 0.04 && !cl.out) { cl.out = true; V.ride = false; if (V.dxF !== undefined) V.dxF -= ox - S.px; S.px = ox; S.vel = 0; W.camIn = null; W.dogIn = null; W.shadows.s.look(0, 0.8); W.ctlHint = true; } }
    } else if (H.climb) H.climb.t += dt;

    // ---- the ptarmigan bursts up from the snow as the sled comes; the hare sits up, then bolts off along the trail
    const pb = H.bird;
    if (pb.st === 0 && px > BIRD - 10.5) { pb.st = 1; pb.t = 0; ptarm.set('bd1'); }
    if (pb.st === 1) { pb.t += dt; if (pb.t > 0.9) { pb.st = 2; pb.t = 0; ptarm.alpha(0); sfx('xr_flush', { g: 0.5 }); pfly.x = BIRD + 3; pfly.y = g(BIRD + 3) + 0.2; } }
    if (pb.st === 2) { pb.t += dt; pfly.x += dt * 3.2; pfly.y += dt * (1.6 - pb.t * 0.3); BDL.s.frame(pfly.i, W.F('pf' + [0, 1, 2, 3, 2, 1][((pb.t * 26) | 0) % 6]), false); BDL.s.move(pfly.i, pfly.x, pfly.y); BDL.s.size(pfly.i, 0.72 * W.F('pf0').aspect, 0.72); BDL.s.look(pfly.i, 1 - sstep(2.5, 3.2, pb.t)); if (pb.t > 3.3) pb.st = 3; }
    const hb = H.hare;   // (x2a: one bound = stretched in the air, landing, bunched, pushing off; it faces the way it runs)
    if (hb.st === 0 && px > HARE - 8) { hb.st = 1; hb.t = 0; notice(S, HARE + 5, 2, 2); }
    if (hb.st === 1) { hb.t += dt; if (hb.t > 1.4) { hb.st = 2; hb.t = 0; hare.alpha(0); hrun.x = HARE + 5; S.dogBark = true; } }
    if (hb.st === 2) { hb.t += dt; hrun.x += dt * 6.5; const bu = frac(hb.t * 2.7), fr = 'hr' + (bu < 0.42 ? 0 : bu < 0.6 ? 3 : bu < 0.82 ? 2 : 1), fh = 0.5; BDL.s.frame(hrun.i, W.F(fr), false); BDL.s.move(hrun.i, hrun.x, g(hrun.x) - 0.02 + 0.2 * Math.max(0, sin(PI * clamp(bu / 0.5, 0, 1)))); BDL.s.size(hrun.i, fh * W.F(fr).aspect, fh); BDL.s.look(hrun.i, 1 - sstep(2.6, 3.2, hb.t)); if (hb.t > 3.3) hb.st = 3; }

    // ---- the caravan on the ice
    caravanTick(S, dt, T0);
    // ---- the camp: smoke from the tent tops, the herders' breath, the calf, the dog, the cup
    smT -= dt; if (smT < 0 && abs(S.camX - CAMP - 30) < 50) { smT = 0.7; for (const [x, y, dz] of smokeAt) SMK.emit(x, y, { n: 1, name: 'sm' + ((Math.random() * 5) | 0), spread: 0.1, vx: 0.12, vs: 0.05, up: 0.35, grav: 0.02, size: 0.9, grow: 1.4, life: 5, alpha: 0.32, drag: 0.4, dz: 0.1 }); }
    campBrT -= dt; if (campBrT < 0 && !V.ride) { campBrT = 1.6 + Math.random(); for (const f of [host, granny]) { if (abs(f.x - px) > 12) continue; const m = f.pt(f === host ? 0.62 : 0.55, f === host ? 0.86 : 0.82); (f === host ? BRKH : BRKG).emit(m[0] + (f.fl ? -0.16 : 0.16), m[1] - 0.02, { n: 2, name: 'bk' + ((Math.random() * 5) | 0), spread: 0.05, vx: (f.fl ? -0.25 : 0.25), vs: 0.12, up: 0.1, grav: 0.03, size: 0.19, grow: 1.7, life: 1.3, alpha: 0.15, drag: 1.4 }); } }
    campTick(S, dt, T0);
    sigTick(S, dt, T0);
    aurTick(S, dt, T0);
    extraTick(S, dt, T0);
  });

  // ================================================================ the sky paintings: the pink-gold day (back) deepens into the orange sun (back3) as the caravan
  // comes (the sun stays where it is: one composition); past the shore the sun has slid away to the left and the dusk with the first aurora
  // (back2) comes in over the camp
  // (x1c7, enrich critXR7-E1) the ravens over the camp, once the CAMP + 6 caption has gone (smaller on a phone; on a wide frame high above
  // the fell's crest, so they keep to open sky)
  function extraTick(S, dt, T0) {
    const cam = W.gfx.cam, px = S.px, Rv = H.rav;
    if (Rv && Rv.st === 0 && !V.ride && px > CALF + 1.5 && px < FIRE - 8 && !V.night && !(S.storyT > 0)) { Rv.st = 1; Rv.t = 0; }
    { const Q = H.sunR, on = sg.st > 0 && sg.st < 9 && sg.t > 3 && sg.t < 15.5; if (Q && (on || Q.on)) { Q.on = on; const Z = -40, d = cam.position.z - Z, tf = Math.tan(cam.fov * PI / 360), hh = d * tf, hw = hh * cam.aspect, cp = cos(Math.atan2(0, 1)), dir = new THREE.Vector3(); cam.getWorldDirection(dir); const cy = cam.position.y + dir.y / Math.max(0.05, -dir.z) * d * cp, tall = cam.aspect < 1;
      for (const b of Q.b) { const P = [4.6, 3.9, 5.3][b.k], tb = sg.t + b.k * 1.7, u0 = tb % P, n = 4, fl = u0 < n * 0.46, st = (u0 / 0.46) % 1, fr = fl ? [0, 1, 2, 3, 4, 2, 1][(st * 7) | 0] : 2, u = (sg.t - 3 - [0, 0.5, 1.3][b.k]) / 11, f = W.F('rv' + fr);
        const x = cam.position.x + hw * lerp(1.12, -1.15, u), y = cy + hh * ((tall ? 0.16 : 0.1) + 0.12 * u + [0, 0.055, -0.03][b.k] + 0.012 * sin(sg.t * 0.8 + b.k * 2)), h = (tall ? 0.03 : 0.038) * d * [1, 0.82, 0.9][b.k];
        Q.L.s.frame(b.i, f, true); Q.L.s.move(b.i, x, y); Q.L.s.size(b.i, h * f.aspect, h); Q.L.s.look(b.i, on ? 1 : 0); } } }
    if (Rv && Rv.st === 1) { Rv.t += dt; const Z = -38, d = cam.position.z - Z, tf = Math.tan(cam.fov * PI / 360), hw = d * tf * cam.aspect, hh = d * tf, TT = 15;
      // (x2a, critXR9-11) each beats its wings a few strokes, then glides, the two out of step; a stroke lifts it a little, a glide sinks it
      for (const b of Rv.b) { const P = b.k ? 4.3 : 5.1, tb = Rv.t + b.k * 2.3, u0 = tb % P, n = b.k ? 4 : 5, fl = u0 < n * 0.52, st = (u0 / 0.52) % 1, fr = fl ? [0, 1, 2, 3, 4, 2, 1][(st * 7) | 0] : 2, hb = fl ? u0 / (n * 0.52) : 1 - (u0 - n * 0.52) / (P - n * 0.52);
        const f = W.F('rv' + fr), u = Rv.t / TT - b.k * 0.07, x = cam.position.x - hw * 1.2 + u * hw * 2.4, y = cam.position.y + hh * ((cam.aspect < 1 ? 0.36 : lerp(0.44, 0.7, sstep(0.16, 0.46, u))) + 0.06 * b.k + 0.018 * sm(hb) + (fl ? 0.003 * sin(st * 2 * PI) : 0)), h = 0.052 * d * (b.k ? 0.84 : 1) * (cam.aspect < 1 ? 0.66 : 1);
        Rv.L.s.frame(b.i, f, false); Rv.L.s.move(b.i, x, y); Rv.L.s.size(b.i, h * f.aspect, h); Rv.L.s.look(b.i, 1); }
      if (Rv.t > TT * 1.2) { Rv.st = 2; for (const b of Rv.b) Rv.L.s.move(b.i, -999, -99); } }
  }

  function skyStage(S) {
    const bd = W.bd, tx = W.tex; if (!bd || !tx.back3) return;
    const cx = S.camX, late = cx > CAMP - 10 || !!V.night;
    // (x1c7, critXR7-2: once the night has fallen every sky stage stays night, walking back to the shore and the forest too: the night pair
    // back3/back2 at uMix 1 at any camera x, so the day sky and its sun never return under the aurora)
    const A = late ? tx.back3 : tx.back, Bt = late ? tx.back2 : tx.back3;
    if (bd.u.uA.value !== A) bd.u.uA.value = A; if (bd.u.uB.value !== Bt) bd.u.uB.value = Bt;
    // (x1c2: back3 -> back2 in 3 m while the dogs run, not across the whole camp walk, where both paintings showed at once; after the
    // aurora the night stays, walking back too)
    // (x1c3, critXR3-2: back2 is now back3's own fells and shore at night (artgen/cut_xreindeer_x1c3.py), so only the colours change; critXR3-12:
    // once the night has come it stays, walking back too)
    // (x1c4, critXR4-7: over 15 m of the walk (camera x 173-188, through the dog run), not 3 m: it read as a light switch)
    const nk = sstep(173, 188, cx); if (nk >= 1 || (V.aur && V.aur.st >= 1) || (V.H && V.H.cup.st >= 2)) V.night = 1;
    bd.u.uMix.value = late ? (V.night ? 1 : nk) : sstep(LAKE0 + 4, SIG - 4, cx);
    // (1218) the sun's bloom: while a sky with the sun is up (back, back3), fading with the dusk and gone in the night painting; behind the caravan (where
    // the scene's own bloom is high and the whole sky is open) at 40 %: there it blew the sky out to white
    if (V.sun) { const k = TN.sunK * (1 - 0.6 * sigK()) * (late ? 1 - bd.u.uMix.value : 1) * (1 - 0.55 * (V.dusk || 0)) * (V.night ? 0 : 1); V.sun.u.uK.value = k; V.sun.me.visible = k > 0.003 || V.warm > 0;
      // (own1219c) Blender's loop (12 s, 48 frames), the slow warming as the day goes, the rim's shimmer and the clouds (these less dimmed behind the caravan: they are dark there)
      const day = (late ? 1 - bd.u.uMix.value : 1) * (1 - 0.55 * (V.dusk || 0)) * (V.night ? 0 : 1), tt = U.uTime.value; V.sun.u.uF.value = (tt * 4) % 48;
      V.sun.u.uWarm.value = clamp(0.2 + 0.55 * sstep(96, 134, cx) + 0.2 * (V.sig && V.sig.st > 0 ? sstep(0, 14, V.sig.t) : 0) * (1 - sstep(108, 130, cx)) + 0.06 * sin(tt * 0.21), 0, 1);
      V.sun.hz.material.uniforms.uK.value = day; V.sun.hz.visible = day > 0.003 || V.warm > 0;
      if (V.sun.cl) { const kc = day * (1 - 0.35 * sigK()); V.sun.cl.material.uniforms.uK.value = kc; V.sun.cl.visible = kc > 0.003 || V.warm > 0; }
      if (V.water && V.water.u.uXk) V.water.u.uXk.value = day; }
  }

  // ================================================================ the caravan: it sets out across the ice as we come out of the trees, walks past the sun while we stop
  // on the shore, then on to the camp, where it halts on the ice behind the tents
  function caravanTick(S, dt, T0) {
    const cam = W.gfx.cam, px = S.px, tall = cam.aspect < 1, tf = Math.tan(cam.fov * PI / 360);
    const leftAt = () => cam.position.x - (cam.position.z - CZ) * tf * cam.aspect, rightAt = () => cam.position.x + (cam.position.z - CZ) * tf * cam.aspect;
    // (x1c3) it comes out of the trees on the left as we reach the lake and walks with us far out on the ice, a little behind (TN.cvOff); as
    // we slow for the stop it falls back (TN.cvFall), and while we stand it walks on across the sun and halts short of us (TN.cvArr).
    if (CV.st === 'wait') { CV.head = -999; if (V.ride && px > LAKE0 - 12) { CV.st = 'walk'; CV.head = Math.min(leftAt() - 3, px + TN.cvOff); CV.v = 2.4; } else if (!V.ride) { CV.st = 'park'; CV.head = parkX(); CV.v = 0; } }
    let want = 0;
    // the caravan never stands behind the riders on screen: its herder's furthest x is where he would cover the pulk's stern, with this
    // camera and with the plain ride camera (so the frame easing back after the stop cannot slide the line in behind them either), and
    // never nearer than TN.cvGap behind the stern; nothing in it is ever faded
    if (CV.st === 'walk') { const fr = CV.head + 0.35;
      if (V.ride) { const stX = T.x + pu(0.0), lxAt = (cx, cz) => cx + (stX - cx) * (cz - CZ) / Math.max(0.5, cz - T.z) - 0.8;
        const nz = Math.max(1, 4.5 / (20 * tf * cam.aspect)), rc = rideCam(px, tall), rz = 20 * rc.zoom * nz, rm = 0.45 * rz * tf * cam.aspect, rx0 = px + clamp(S.lead || 0, -rm, rm) + rc.dx;
        const off0 = sg.st === 0 ? sstep(SIG - 17, SIG - 3, px) : 1; let xm = Math.min(stX - (tall ? TN.cvGapT : TN.cvGap) * off0, lxAt(cam.position.x, cam.position.z), lxAt(rx0, rz));
        if (sg.st === 0) xm = Math.min(xm, px + lerp(TN.cvOff, TN.cvFall, off0));
        const rem = xm - fr;
        if (sg.st === 0) want = clamp(S.vel + clamp(0.45 * rem, -2.4, 1.1), 0, 3.5);
        else if (sigHold()) want = rem > 0 ? Math.min(1.2, Math.sqrt(2 * 0.35 * rem), rem / Math.max(0.6, (tall ? TN.cvArrT : TN.cvArr) - sg.t)) : 0;
        else want = 0;   // after the stop: it rests where it halted and falls back out of the frame behind us (1218, critvid I-S3: walking on after us, its herder
        // stood half out of the frame's left edge in the lantern shot, x 0-10)
      } else { const rem = CAMP - 18 - fr; want = rem > 0 ? Math.min(1.3, Math.sqrt(2 * 0.35 * rem)) : 0; }
      // out of the frame behind us (and its resting place out of the frame ahead): next seen resting on the far ice behind the tents
      if (sg.st >= 5 && px > SIG + 8 && CV.head < leftAt() - 3 && PARKX - PITCH * units.length - 1 > rightAt() + 3) { CV.st = 'park'; CV.head = parkX(); CV.v = 0; want = 0; } }
    // (x1c6, enrich critXR6-E1) when the sky has turned green and we walk on, the rested caravan sets off north across the ice the same way
    // (and walks on out of the picture: it stops only far past the chapter's end)
    if (CV.st === 'park' && au.st >= 9 && px > AUR + 1) CV.st = 'north';
    const vt = CV.st === 'walk' ? want : CV.st === 'north' && CV.head < LEN + 70 ? TN.cvN : 0; CV.v = lerp(CV.v, vt, ease(dt, vt > CV.v ? 1.6 : 4)); if (CV.v < 0.02 && vt < 0.02) CV.v = 0;
    CV.head += CV.v * dt;
    const show = CV.st !== 'wait', stand = CV.v < 0.06, onIce = (x) => sstep(LAKE0 - 1, LAKE0 + 2, x);   // (no mirror image while still among the trees)
    // in the push-in the caravan walks across the sun: dark shapes with their warm rim (the rim light is not scaled by the brightness)
    // (x2a) under the aurora it stays dusky blue, far out on the ice: the green light falls on the camp, not on it
    // (1218, critvid I-S3) black only where the sun's disc (and its glow) stands behind it: in front of the lit snowy firs it keeps its own colours, a little
    // lifted by the low sun. And at night, resting behind the tents, it is lit as the camp is (it stood as dull grey cut-outs under the aurora)
    V.cvL = lerp(V.cvL || 0, V.night ? 1 : 0, ease(dt, 0.6));
    const fgA = Math.round(0.5 * (V.auG || 0) * sstep(0.25, 0.9, V.auG || 0) * (1 - 0.45 * V.cvL) * 50) / 50, ks = sigK(), bu = W.bd.u, hwz = (cam.position.z - CZ) * tf * cam.aspect,
      sunW = (x) => { const u = 0.5 + (x - cam.position.x) / (2 * hwz), u0 = (0.69336 - bu.uPan.value) / bu.uFw.value, ru = 0.11255 / bu.uFw.value; return 1 - sstep(0.92, 1.45, abs(u - u0) / ru); },
      dk = (b, x) => { const w = x === undefined ? 1 : sunW(x); return lerp(b, TN.sil * b / 0.48, ks * w) * (1 + 0.22 * ks * (1 - w)) * lerp(1, TN.cvNb, V.cvL); },
      idle = (s) => { const P = 5.2 + 2.9 * frac(s * 0.618), q = (T0 + s * 3.7) % P; return 0.6 * sstep(0, 0.24, q) * (1 - sstep(0.34, 0.8, q)); };   // (an idle toss of the head, never in step)
    // the lead herder, then each reindeer and its sled
    const hx = CV.head;
    // (x2a, critXR9-3) every unit stands at a FIXED distance behind the one ahead, so the line moves at one even speed; only the ropes' ends
    // follow the living points (his mitten, the halters, the rings)
    cherd.a = show ? 1 : 0; cherd.mirA = 0.34 * onIce(hx); cherd.b = dk(0.5, hx); cherd.fog = fgA; const halfW = (cam.position.z - CZ) * Math.tan(cam.fov * PI / 360) * cam.aspect + 6, offS = (x) => abs(x - cam.position.x) > halfW; cherd.draw(hx, WY - 0.02, CZ + 0.06, CV.v, { dt, off: offS(hx), wave: sg.st > 0 && sg.st < 9 && sg.t > 8.6 && sg.t < 11.6 });   // (1218: 10.5-13.2 -> 8.6-11.6, in the frame before a held key drives on at 12.5)
    let lineX = hx + HANDDX, prevStern = cherd.pt('hand');   // lineX: where the next lead rope starts, as the spacing counts it
    const tossAt = (k) => { if (!(sg.st > 0 && sg.st < 9)) return 0; let m = 0; for (const [j, t] of SGT) if (j === k) { const q = sg.t - t; m = Math.max(m, sstep(0, 0.22, q) * (1 - sstep(0.3, 0.6, q)), 0.8 * sstep(0.6, 0.8, q) * (1 - sstep(0.9, 1.5, q))); } return m; };
    for (const u of units) {
      const rd = u.rd, sl = u.sl;
      // the reindeer: its halter 1 m behind the thing it follows
      const rk = rd.h / RH, rx = lineX - TN.cvRope - (HALTER[0] - 0.5) * RW * rk;
      rd.a = show ? 1 : 0; rd.mirA = 0.34 * onIce(rx); rd.b = dk(0.48, rx); rd.fog = fgA; rd.draw(rx, WY - 0.02, CZ + 0.05, CV.v, { dt, off: offS(rx), up: stand && u.k % 3 === 1 ? 1 : 0, seed: u.k * 1.7, toss: Math.max(tossAt(u.k), stand ? idle(u.k + 1) : 0) });
      const hal = rd.pt('halter'), gir = rd.pt('girth');
      // its sled: the prow ring TRL behind the girth ring
      const sw = sl.h * asp2(sl.n), prowX = rx + GIRDX * rk - TRL, scx = prowX - (sl.p[0] - 0.5) * sw;
      CSL.s.move(sl.i, scx, WY - 0.01, CZ); CSL.s.aLook[sl.i * 4] = fgA; CSL.s.look(sl.i, show ? 1 : 0, dk(0.5, scx)); CRF.s.move(sl.r, scx, WY, CZ - 0.12); CRF.s.look(sl.r, show ? 0.3 * onIce(scx) : 0, dk(0.5, scx));
      const prow = [prowX, WY + sl.p[1] * sl.h], stern = [scx + (sl.p[2] - 0.5) * sw, WY + sl.p[3] * sl.h];
      const on = show && !offS(rx) ? 0.9 : 0, oi = onIce(rx);
      u.lead.draw(prevStern[0], prevStern[1], hal[0], hal[1], CZ + 0.02, stand ? 0.12 : 0.05, on); u.leadM.draw(prevStern[0], prevStern[1], hal[0], hal[1], CZ - 0.11, stand ? 0.12 : 0.05, on * 0.3 * oi, WY);
      u.trace.draw(gir[0], gir[1], prow[0], prow[1], CZ + 0.02, 0.03, on); u.traceM.draw(gir[0], gir[1], prow[0], prow[1], CZ - 0.11, 0.03, on * 0.3 * oi, WY);
      prevStern = stern; lineX = stern[0];
      // breath, warm in the sun
      u.br -= dt; if (u.br < 0 && on) { u.br = 1.5 + Math.random() * 0.9; const n = rd.pt('nose'); CBR.emit(n[0] + 0.05, n[1] - 0.03, { n: 1, name: 'bc' + ((Math.random() * 5) | 0), spread: 0.02, vx: 0.3 + CV.v * 0.9, vs: 0.05, up: 0.05, grav: 0.01, size: 0.16, grow: 1.7, life: 1.4, alpha: 0.2, drag: 1.4 }); }   // (x1c3, critXR3-9: smaller, fainter and quicker, from the muzzle: they hung as cotton balls)
    }
    // the herder's own breath
    cbT -= dt; if (cbT < 0 && show) { cbT = 1.6 + Math.random(); const m = cherd.pt('mouth'); CBR.emit(m[0] + 0.05, m[1] - 0.02, { n: 1, name: 'bc' + ((Math.random() * 5) | 0), spread: 0.02, vx: 0.25 + CV.v * 0.9, vs: 0.04, up: 0.04, grav: 0.01, size: 0.12, grow: 1.7, life: 1.2, alpha: 0.18, drag: 1.4 }); }
  }
  const asp2 = (n) => W.F(n).aspect;
  const onScreenX = (x0, z0, z1) => { const c = W.gfx.cam.position; return c.x + (x0 - c.x) * (c.z - z1) / Math.max(0.5, c.z - z0); };   // (x1c5)

  // ================================================================ the signature on the shore: the sled stops; the caravan crosses the sun
  function sigTick(S, dt) {
    if (sg.st === 0) { if (V.ride && abs(S.px - SIG) < 0.15 && S.vel < 0.1) { sg.st = 1; sg.t = 0; { const st = document.getElementById('story'); if (st && parseFloat(st.style.opacity || '0') > 0) { st.style.opacity = 0; S.storyT = -99; } } if (audio.musicDuck) audio.musicDuck(0.5, 16); sfx('xr_snort', { g: 0.45 }); notice(S, S.px + 8, 4, 0); } else return; }
    if (sg.st >= 9) return;
    sg.t += dt;
    if (sg.st >= 1 && sg.st < 5) { const hn = document.getElementById('hint'); if (hn && hn.style.opacity !== '0') hn.style.opacity = '0'; }
    if (sg.t > 2.2 && !sg.bell) { sg.bell = 1; sfx('xr_bell', { g: 0.55 }); }
    if (sg.t > 8.5 && !sg.grunt) { sg.grunt = 1; sfx('xr_grunt', { g: 0.4 }); }
    // (x2c, critXR12-E4) the line answers: one reindeer in the middle throws up its head and rings its bell, the next one answers, the caravan's herder lifts his
    // arm to us, black against the sun, and ours answers him; once they all stand, two more bells
    SGT.forEach(([, t], k) => { if (sg.t > t && (sg.toss || 0) <= k) { sg.toss = k + 1; sfx('xr_bell', { g: k < 2 ? 0.2 : 0.14 }); } });
    // (x2c, critXR12-10) whoever holds the way on drives on after twelve and a half seconds; whoever lets go may look until the eighteenth as before
    if (sg.st < 5 && sg.t > 12.5 && V.want > 0) { sg.st = 5; sg.skip = Math.max(0, 16.5 - sg.t); }
    if (sg.t > 18 && sg.st < 5) sg.st = 5;   // the herder walks on again (held → drives on; the bar lets go)
  }

  // ================================================================ the camp's moments
  const cpV = new THREE.Vector3();
  function campTick(S, dt) {
    const px = S.px;
    // ---- the girl feeds the calf; Moss goes over, the calf turns to him, nose to nose, a hop, the girl laughs
    const c = H.calf; c.t += dt;
    // (x1c6, critXR6-1: Space pressed with → still held, the moment played at the frame's edge while we walked away: we stand and watch it)
    if (c.st >= 2 && c.st <= 4) { S.busy = Math.max(S.busy || 0, 0.2); S.busyX = S.px; }
    if (c.st === 0) { if (!V.ride && px > CALF - 10) { c.st = 1; c.t = 0; } calf.set(((c.t * 0.4) | 0) % 3 ? 'cf1' : 'cf0'); }
    if (c.st === 1) { if (px > CALF + 5) { c.st = 6; girl.set('kd5'); calf.set('cf0'); calf.flip(true); } }
    if (c.st === 2) { if (c.t > 1.6) { c.st = 3; c.t = 0; calf.flip(false); calf.set('cf2'); sfx('xr_calf', { g: 0.45 }); calf.at(CALF + 0.15, g(CALF + 0.15) - 0.02); } }
    if (c.st === 3) { if (c.t > 2.4) { c.st = 4; c.t = 0; calf.set('cf3'); girl.set('kd1'); sfx('xr_giggle', { g: 0.45 }); } }
    if (c.st === 4) { const u = c.t; calf.at(CALF + 0.15 - 0.2 * sstep(0, 0.5, u), g(CALF + 0.15) - 0.02 + 0.22 * Math.max(0, sin(PI * clamp(u / 0.55, 0, 1)))); if (u > 0.6 && calf.cur === 3) calf.set('cf5'); if (u > 2.6) { c.st = 5; c.t = 0; girl.set('kd3'); } }
    if (c.st === 5 && c.t > 2.4) { c.st = 6; girl.set('kd5'); }
    if (K.lich.t < 0 && (c.st >= 4)) K.lich.t = 0; if (K.lich.t >= 0 && K.lich.t < 2) { const q = K.lich; q.t += dt; const u = clamp(q.t / 0.28, 0, 1), x = CALF - 0.74 + 0.4; K.KCL.s.move(q.i, x, g(x) - 0.03 + 0.34 * (1 - u * u)); K.KCL.s.look(q.i, sstep(0.05, 0.12, q.t)); }
    // ---- the herders' little dog: sitting by the tent; a play bow when Moss comes; off they run together, out ahead and back
    const dg = H.dog; dg.t += dt;
    if (dg.st === 0 && !V.ride && px > DOGX + 6) dg.st = 5;   // (x2b, critXR10-4: the chapter entered further on: the game is over, he is with the others)
    if (dg.st === 0 && !V.ride && px > DOGX - 6) { dg.st = 1; dg.t = 0; hdog.set('dp1'); sfx('xr_yip', { g: 0.45 }); S.dogBark = true; notice(S, DOGX + 1.6, 2, 2); }
    if (dg.st === 1 && dg.t > 1.2) { dg.st = 2; dg.t = 0; dg.leg = 0; hdog.alpha(0); H.dx = DOGX + 1.6; H.dx0 = S.px; }
    // (x1c6: on a phone the first leg back is 1.8 m, not 3: Moss ran out of the frame behind us)
    // (round behind the camper and back out ahead, inside the frame: they used to sprint 15 m on, off the screen)
    // (x1c3, critXR3-6: three legs, each run right through (the herders' dog leads, Moss beside it): back past us, out ahead past the tent, and
    // back to us, ~7 s in all; it was over in a second or two, Moss running one way while the little dog already sat)
    if (dg.st === 2) { const base = Math.max(H.dx0, S.px - 1), tx = Math.min(base + [W.gfx.cam.aspect < 1 ? -1.8 : -3.0, 6.0, 2.2][dg.leg], FIRE - 6.5), dx = tx - H.dx, vt = Math.sign(dx) * clamp(abs(dx) * 2.0, 0.6, 5.0) * (abs(dx) > 0.04 ? 1 : 0);
      // (x2a, critXR9-10) it gathers speed and slows into each turn, and turns round only as it comes through a standstill
      H.dv = H.dv || 0; H.dv += clamp(vt - H.dv, -9 * dt, 9 * dt); const sp = abs(H.dv);
      H.dgT = tx; H.dgV = Math.sign(H.dv) || H.dgV; H.dx += H.dv * dt; hrunC.d += sp * dt; if (sp > 0.05) hrunC.turn(H.dv < 0);
      hrunC.draw(H.dx, g(H.dx) - 0.02, DOGZ); dg.lt = (dg.lt || 0) + dt;
      if ((abs(dx) < (dg.leg === 2 ? 0.12 : 0.4) && dg.lt > 1.2 && (dg.leg < 2 || sp < 0.7)) || dg.lt > 4.5) { dg.leg++; dg.lt = 0;
        if (dg.leg > 2) { dg.st = 4; dg.t = 0; hrunC.hide(); hdog.at(H.dx, g(H.dx) - 0.02); hdog.flip(H.dv < 0); hdog.snap('dp0'); hdog.alpha(1); } } }
    if (dg.st === 4) { if (abs(px - hdog.x) > 14) { dg.st = 5; } }
    // ---- the herder at the fire holds out a cup; it goes from his hands to ours; he nods
    const cp = H.cup; cp.t += dt;
    if (cp.st === 0) { if (!V.ride && px > FIRE - 9) { cp.st = 1; cp.t = 0; host.set('hp2m'); } }
    if (cp.st === 1 && px > FIRE + 5.2) { cp.st = 4; }
    // once the cup is done (or passed), the girl and the herders' dog go ahead to the end of the camp (off the frame) to watch the sky with us
    if (cp.st === 4 && !H.watch) { H.watch = 1; girl.at(AUR + 7.5, g(AUR + 7.5) - 0.02); girl.set('kd5'); girl.flip(true); }
    // (x1c5: the herders' dog only once it is out of the frame: it sat in view by the woodpile and vanished)
    if (H.watch && !H.dogW && H.dog.st >= 4) { const cam = W.gfx.cam, hw = (cam.position.z - DOGZ) * Math.tan(cam.fov * PI / 360) * cam.aspect + 1.5; if (abs(hdog.x - cam.position.x) > hw || H.dog.st === 5) { H.dogW = 1; hdog.at(AUR + 8.5, g(AUR + 8.5) - 0.02); hdog.set('dp0'); hdog.flip(false); } }
    // beats (s, after the last step): 0.1 he holds it out on his palm, 1.1 our hands are on it, 1.45 he lets go, 2.6-3.3 a sip, 3.9 his palm is out again, 4.8 it is back
    // (x2b, critXR10-16) the cup changes hands only where the two hands meet: tg: seconds since ours had it, tv: since his had it back
    // (x2c, critXR12-3) ours: in the open hands, TN.cupOx along the forearm from the wrist
    if (cp.st === 2 && !cp.walk) { const t = cp.t, hc = W.camper && W.camper.hand ? W.camper.hand : [0.4, 1.0], tg = cp.got === undefined ? -1 : t - cp.got, tv = cp.gave === undefined ? -1 : t - cp.gave, b = sstep(0.85, 1.4, tg) * (1 - sstep(2.0, 2.55, tg)), el = W.camper && W.camper.rig ? W.camper.rig.pos('forearm_R', cpV) : null, fa = el ? Math.atan2(hc[1] - el.y, hc[0] - el.x) : -0.2, ox = lerp(cos(fa) * TN.cupOx - sin(fa) * TN.cupOy, 0.1, b), oy = lerp(sin(fa) * TN.cupOx + cos(fa) * TN.cupOy, 0.045, b);   // (camper.hand is the wrist: the fingers reach 12 cm on)
      S.busy = Math.max(S.busy || 0, 0.2); S.busyX = HOSTX;
      const pose = t < 0.1 || tv > 0.55 ? 'hp2m' : tg < 0.35 ? 'hp5' : tg < 2.5 ? 'hp3' : 'hp5'; if (host.poses[host.cur] !== pose) host.set(pose);
      const shown = host.poses[host.vis], palm = [HOSTX - 0.71, g(HOSTX) - 0.03 + 1.055], cam = W.gfx.cam.position, kz = (0 - cam.z) / (HOSTZ - cam.z), pp = [cam.x + (palm[0] - cam.x) * kz, cam.y + (palm[1] - cam.y) * kz];
      // where the near hand goes (from his feet): under the cup on the palm; at the chest; at the mouth
      const P = [pp[0] - ox - S.px, pp[1] - oy - S.py], C = [0.34, 0.98], M = [0.13, 1.2];   // (x1c5, critXR5-8: M 1.14 -> 1.2, at the mouth)
      const a = sstep(0.1, 0.75, tg), c2 = sstep(2.65, 3.3, tg);
      let tx = lerp(P[0], C[0], a), ty = lerp(P[1], C[1], a); tx = lerp(tx, M[0], b); ty = lerp(ty, M[1], b); tx = lerp(tx, P[0], c2); ty = lerp(ty, P[1], c2);
      // (x2a, critXR9-16) the arms rise and lower over 0.8 s along an arc round the shoulder, from where they hang; pulled straight across to the cup
      // the elbows folded over in a frame or two
      const w = sstep(0, 0.16, t) * (1 - sstep(0.85, 1.1, tv)), au_ = sstep(0.12, 1.0, t) * (1 - sstep(0.15, 0.95, tv));
      if (!cp.n) cp.n = [0.46, -0.06];   // (from the shoulder: corrected until the hand is where it should be)
      if (au_ > 0.6 && tv < 0.1) { const k = ease(dt, 13); cp.n[0] = clamp(cp.n[0] + (tx - hc[0]) * k, 0.1, 0.62); cp.n[1] = clamp(cp.n[1] + (ty - hc[1]) * k, -0.5, 0.35); }
      const r1 = Math.hypot(cp.n[0], cp.n[1]), a1 = Math.atan2(cp.n[1], cp.n[0]), rr = lerp(0.55, r1, au_), aa = lerp(-1.45, a1, au_), hn = [rr * cos(aa), rr * sin(aa)];
      W.camIn = w > 0.001 ? { hold2: { w, n: hn, f: [hn[0] + 0.03 * au_, hn[1] + 0.01 * au_] }, palmUp: TN.cupPalm * au_ * (1 - b) } : null;   // (x1c6, critXR6-6: the palm turned up under the cup, which sits in it, not on the fingertips of a flat upright hand)
      const gap = Math.hypot(P[0] - hc[0], P[1] - hc[1]); if (cp.got === undefined && t > 0.9 && (gap < 0.03 || t > 2.4)) cp.got = t; if (tg > 3.1 && cp.gave === undefined && (gap < 0.03 || tg > 4.6)) cp.gave = t; cp.gap = gap;
      const ours = sstep(0, 0.18, tg) * (1 - sstep(0, 0.18, tv)), x = lerp(palm[0], S.px + hc[0] + ox, ours), y = lerp(palm[1], S.py + hc[1] + oy, ours);
      const front = ours > 0.5, cz = lerp(HOSTZ + 0.05, -0.05, ours), side = -cos(PI * a * (1 - c2));
      CUP.draw(CUP.A, x, y, cz, side, 0.45 * b, shown === 'hp2m' || front ? 0 : 1); CUP.draw(CUP.B, x, y, cz, side, 0.45 * b, front ? 1 : 0);
      if (t > 0.8 && !cp.snd) { cp.snd = 1; sfx('xr_cup', { g: 0.45 }); }
      if (tg > 0.1 && tv < 0 && (!cp.steam || t - cp.steam > 0.55)) { cp.steam = t; BRK.emit(x + 0.02, y + 0.17, { n: 1, name: 'bk' + ((Math.random() * 5) | 0), spread: 0.02, vx: 0.04, vs: 0.03, up: 0.2, grav: 0.02, size: 0.12, grow: 1.5, life: 1.2, alpha: 0.24, drag: 1 }); }
      if (tv > 1.15) { cp.st = 4; cp.t = 0; W.camIn = null; CUP.draw(CUP.A, -999, -99, 0, -1, 0, 0); CUP.draw(CUP.B, -999, -99, 0, -1, 0, 0); } }
    // ---- (x1c4, enrich critXR4-E1) the farewell: after the aurora the herders' little dog trots on beside Moss to the end of the camp
    // (a little ahead of him, never hidden behind him, its legs by the ground covered; it stands when we stand), sits on the trail at FWX, and as the pair pass it,
    // a play bow and a yip after them; it sits and watches them walk on north. The girl waves where she watched the sky (x1c5: it sets off as soon as we walk on after the aurora, ahead of Moss, so it never has to overtake him)
    // (x1c5: it trots ahead of Moss on screen: 1.75 m ahead on the ground drew it behind his head, at its depth)
    // (x1c5) and it sits a metre further back than it trots, so the pair walking past do not cover it
    // (x1c7, critXR7-3: it trots ahead of the camper as well as of Moss, so a dawdling, sniffing Moss no longer holds it back; and if the
    // camper still reaches FWX - 1 first it sits where it is, so the bow and the yip always play)
    const fw = H.fw, FWX = END - 8, fwZ = () => lerp(DOGZ, DOGZ - 0.9, sstep(FWX - 3, FWX, H.fx));
    if (fw.st === 0 && au.st >= 9 && H.watch && H.dogW && abs(hdog.x - (AUR + 8.5)) < 0.2 && px > AUR + 0.5) { fw.st = V.foxNear ? 2 : 1; fw.t = 0; H.fx = hdog.x; /* (x2a, magXR: with the fire fox ahead he stays at the tents: the bow and the yip as the pair pass him) */ fw.run = false; }
    if (fw.st === 1) { fw.t += dt; const tx = Math.min(Math.max(onScreenX(S.dog.x, S.dog.z || 0.45, DOGZ) + 2.7, onScreenX(px, 0, DOGZ) + 2.4, H.fx), FWX), dx = tx - H.fx;
      // (x2a, critXR9-13) it keeps the camper's own pace, a little quicker when it has to catch up, and stands only when he stands
      const vt = S.vel > 0.2 || dx > 1.2 ? clamp(Math.max(0, S.vel) + clamp(dx * 1.3, -0.9, 1.6), 0, 3.4) : clamp(dx * 1.5, 0, 1.2); fw.v = fw.v || 0; fw.v += clamp(vt - fw.v, -4 * dt, 4 * dt);
      if (!fw.run && fw.v > 0.45) { fw.run = true; hdog.alpha(0); hrunC.turn(false); }
      if (fw.run) { H.fx = Math.min(FWX, H.fx + fw.v * dt); hrunC.d += fw.v * dt; hrunC.draw(H.fx, g(H.fx) - 0.02, fwZ());
        if (fw.v < 0.3 && S.vel < 0.2) { fw.run = false; hrunC.hide(); hdog.at(H.fx, g(H.fx) - 0.02); hdog.z(fwZ()); hdog.flip(true); hdog.snap('dp2'); hdog.alpha(1); } }
      if (H.fx >= FWX - 0.06 || px > FWX - 1) { fw.st = 2; fw.t = 0; fw.run = false; hrunC.hide(); hdog.at(H.fx, g(H.fx) - 0.02); hdog.z(fwZ()); hdog.flip(false); hdog.snap('dp0'); hdog.alpha(1); } }
    if (fw.st === 2) { fw.t += dt; if (!fw.yip && px > H.fx + 1.2) { fw.yip = 1; fw.yt = fw.t; hdog.set('dp1'); sfx('xr_yip', { g: 0.4 }); S.dogBark = true; }
      if (fw.yip === 1 && fw.t - fw.yt > 1.1) { fw.yip = 2; hdog.set('dp0'); } }
  }

  // ================================================================ the signature at the end: the first aurora over the camp as the light goes
  function aurTick(S, dt, T0) {
    const cam = W.gfx.cam, px = S.px;
    // the night comes with the walk through the camp; the aurora rises in the sky from FIRE on, fully at the beat (x1c1: its sound 0.5 -> 0.8 and a lighter duck: it sat 5 LU under the bed)
    if (au.st === 0 && !V.ride && px > AUR + 4) { au.st = 9; au.t = 13; au.ct = 30; au.rt = 30; }   // (x2b, critXR10-4: the chapter entered further on: the sky is open already)
    if (au.st === 0 && !V.ride && px > AUR - 0.6) { au.st = 1; au.t = 0; if (V.xau && V.xau.A.cue) V.xau.A.cue(); if (audio.musicDuck) audio.musicDuck(0.82, 16); notice(S, px + 4, 5, 0); }
    // (x2b, critXR10-13) the sky is open some seven seconds after the pair stop: from the ninth second on (or when the fox has said good-bye to Moss) whoever
    // holds the way on walks on; whoever lets go stays and looks for as long as he likes (the fox goes ahead after a while)
    if (au.st >= 1 && au.st < 9) { au.t += dt; const fm = W.xrFoxMeet; if (!au.free && (au.t > 9 || (fm && fm.done))) au.free = true;
      if (!au.free) { S.busy = Math.max(S.busy || 0, 0.2); S.busyX = S.px; S.facing = 1; }
      const hn = document.getElementById('hint'); if (hn && hn.style.opacity !== '0') hn.style.opacity = '0';
      W.camIn = { lookAt: au.t > 1.5 ? 3 : undefined }; if (au.free && (S.vel > 0.12 || abs(px - AUR) > 0.5 || (au.ct || 0) > 22)) { au.st = 9; W.camIn = null; } }
    if (au.st >= 9) au.rt = (au.rt || 0) + dt;
    // the lens for the meeting (camRock): in over 1.5 s, half a second after Moss sets out, held until the sparks have flown, out over 2.6 s
    { const fm = W.xrFoxMeet; if (fm && fm.on && au.st < 9 && (au.ct || 0) > 3.9) { au.mh = 1.1; V.mtX = fm.x + (cam.aspect < 1 ? TN.mtDxT : TN.mtDx); } else if (au.mh > 0) au.mh = au.st >= 9 ? 0 : au.mh - dt; V.mtK = clamp((V.mtK || 0) + (au.mh > 0 ? dt / 1.5 : -dt / 2.6), 0, 1); }
    // (x1c2) the camp looks up with us: the boy lifts his face, then points; the resting reindeer raises its head
    if (au.st >= 1) { const t = au.st >= 9 ? 99 : au.ct || 0; K.boy.set(t > 5.2 && t < 8.6 ? 'aw2' : t > 2.0 ? 'aw1' : 'aw0'); K.rest[4].set(t > 2.8 ? AW4 : 'rl4'); }
    // the sky: dusk after the camp, night at the beat
    // (x2b, enrich critXR10-E7) the light falls a step after the caravan has gone, so the ice lanterns along the shore are the evening's first lights
    V.dusk = lerp(V.dusk || 0, sg.st >= 5 && V.ride ? sstep(105, 117, px) : sg.st >= 5 ? 1 - sstep(152, 178, px) : 0, ease(dt, 0.9)); if (V.dusk > 0.002) { W.bd.u.uTint.value.multiplyScalar(1 - 0.15 * V.dusk); U.uAmb.value.multiplyScalar(1 - 0.07 * V.dusk); }
    let p0 = Math.min(0.97, px / LEN + 0.046 * (V.dusk || 0)); if (V.night) p0 = V.palHi = Math.max(V.palHi || 0, p0);   // (x1c3: no lighter sky walking back after nightfall)
    S.palP = au.st >= 1 ? lerp(p0, 1, sstep(0, 4.2, au.ct || 0)) : p0;
    // (x2a, critXR9-E1) the beat's own clock runs on after the player walks; the glow: a first breath of green on the way, the whole sky at the beat
    if (au.st >= 1 && !(V.foxHold && au.t < 5)) { if (!au.ct) sfx('xr_aurora', { g: 0.6 }); au.ct = (au.ct || 0) + dt; } /* (x2a, magXR: the sky waits for the sweep of the fire fox's tail, l33_magic.js) */ const ct = au.ct || 0, tall = cam.aspect < 1;
    V.auS = sm(clamp((ct - 0.3) / 4.4, 0, 1)); V.auG = V.ride ? 0 : au.st >= 1 ? lerp(0.22, 1, sstep(0.3, 4.2, ct)) * (1 - 0.32 * sstep(3, 12, au.rt || 0)) : 0.22 * sstep(FIRE - 10, AUR, px);
    W.bd.o.zoom = lerp(1.42, TN.auZoom, V.auS);   // the sky's window opens so the river's whole bend is in the picture
    { const r = V.river, f = 0.9 + 0.1 * sin(T0 * 0.8) * sin(T0 * 0.31 + 1); const st = W.bd.u.uB.value === W.tex.back2 ? W.bd.u.uMix.value : 0; r.u.uSt.value = st; W.bd.u.uTwk.value = 0; r.me.visible = V.auG > 0.004 || st > 0.01 || V.warm > 0; const fl = Math.max(W.xrFlare || 0, !W.dbgMag && V.fin.st === 2 ? sstep(1.2, 2, V.fin.t) * (1 - sstep(2.8, 4, V.fin.t)) : 0); r.u.uK.value = V.auG * TN.rv * f * (1 + 0.4 * fl);
      // (own1219c) the painted river sways (SWAY_FS, and its rays with it) and the Blender curtains ripple over it, as the night comes and fully at the beat
      const swk = V.ride ? 0 : clamp(0.35 + 0.75 * V.auG, 0, 1) * st; r.u.uSw.value = swk; if (V.sway) { V.sway.material.uniforms.uK.value = swk; V.sway.visible = swk > 0.003 || V.warm > 0; }
      if (V.xau) { const xk = V.ride ? 0 : TN.xauK * st * sstep(0.25, 0.95, V.auG) * (0.86 + 0.14 * sin(T0 * 0.37 + 1.2)); V.xau.am.visible = xk > 0.002 || V.warm > 0; if (xk > 0.002 || V.warm > 0) V.xau.A.tick(dt, xk); }
      // its light on the world: soft green patches wander over the snow, the tents and the people, and the rim of every face turns green
      const k = V.ride ? 0 : V.auG * sstep(0.2, 0.9, V.auG), q = U.uCook.value, c = U.uCookC.value, sc = U.uSunC.value, am = U.uAmb.value;
      if (k > 0.001) { q.x = lerp(q.x, 0.5, k); q.y = lerp(q.y, 0.055, k); c.set(lerp(c.x, 0.04, k), lerp(c.y, 0.5 * f, k), lerp(c.z, 0.15 * f, k)); sc.set(lerp(sc.x, 0.4, k * 0.6), lerp(sc.y, 0.8, k * 0.6), lerp(sc.z, 0.52, k * 0.6)); am.set(am.x * (1 - 0.06 * k), am.y * (1 - 0.02 * k), am.z * (1 - 0.16 * k)); U.uRimK.value *= 1 + 0.35 * k; U.uSunDir.value.set(0.25 + 0.2 * sin(T0 * 0.23), 0.8, 0.1).normalize(); } }
    const kA = 0.8 * (au.st >= 1 ? lerp(0.45, 0.07, sstep(0.4, 4.2, ct)) : 0.45 * sstep(FIRE - 10, AUR + 2, px)) * (V.ride ? 0 : 1);
    if (V.warm > 0) V.warm--;
    const D0 = 880 + cam.position.z, vh = 2 * D0 * Math.tan(cam.fov * PI / 360), vw = vh * cam.aspect, hor = cam.position.y - (cam.position.y - WY) * 0;
    for (const a of AUR_I) {
      const on = kA > 0.002 || V.warm > 0; a.i.visible = a.r.visible = on; if (!on) continue;
      const w = Math.max(vw * 1.25, vh * 1.6), hgt = vh * (AU_TN.h + 0.06 * a.k) * (1 + 0.08 * sin(T0 * 0.5 + a.ph)), x = cam.position.x + vw * (-0.12 + 0.18 * a.k) + vw * 0.05 * sin(T0 * 0.07 + a.ph), y = cam.position.y + vh * (AU_TN.y + 0.09 * a.k);
      const rot = 0.04 * sin(T0 * 0.11 + a.ph), sh = 0.82 + 0.18 * sin(T0 * 0.9 + a.k * 3);
      a.i.position.set(x, y + hgt * 0.5, -880); a.i.scale.set(w, hgt, 1); a.i.rotation.z = rot;
      a.i.material.uniforms.uA.value = AU_TN.k * kA * (0.42 + 0.22 * sin(T0 * (0.6 + a.k * 0.23) + a.ph)) * (a.k === 1 ? 1 : 0.8) * 0.95 * sh;
      // its glow on the ice: mirrored about the horizon (where the far ice meets the painted lake), fainter
      const hy = horizonY();
      a.r.position.set(x, 2 * hy - y - hgt * 0.35, -880); a.r.scale.set(w, -hgt * 0.7, 1); a.r.rotation.z = -rot;
      a.r.material.uniforms.uA.value = AU_TN.k * kA * 0.16 * (0.6 + 0.4 * sin(T0 * 0.7 + a.ph)) * sh;
    }
  }
  // (V.warm: the first frames, drawn at nothing)
  // the world height at z -880 that lies on the horizon on screen
  const horizonY = () => W.gfx.cam.position.y;
  return K;
}

// ------------------------------------------------------------------ the chapter
export const xreindeerDef = {
  id: 'xreindeer', outfit: 'xmas', cardInk: 'brown', num: 'I', title: 'The Reindeer Road', sub: 'by reindeer sled, to the herders’ camp', len: LEN, start: START, min: START - 0.5, get end() { return V.fin && V.fin.st === 3 ? finX() - 0.2 : END; }, endKind: 'walk',
  rideHint: (tch) => (V.ride ? (tch ? 'hold right to ride' : 'hold  →  to ride') : null),
  audio: Math.max(0, audio.biomeNames.indexOf('Reindeer Road (produced)')), surface: 'snow', seed: 331,
  look: { sunZ: -0.5, key: 0.24, rim: 0.85, rays: 0.0, dof: 0, cir: 0, con: 1.05, vig: 0.3, cook: 0.3, cookS: 0.04, cookV: [0.006, 0.002], cookC: [0.1, 0.06, 0.08] },
  fade: '#141d40', fadeIn: '#4a3a5a', windAmt: 0.25,
  ground: xreindeerGround, cam: xreindeerCam,
  // the sky window slides so the painted sun stands behind the caravan when the sled stops on the shore
  backPan: (cx) => { const tall = V.W && V.W.gfx && V.W.gfx.cam.aspect < 1; if (V.night) return lerp(tall ? TN.auPanT : 0, tall ? TN.auPanTE : TN.auPan, V.auS || 0); const p0 = clamp((cx - 20) / (SIG - 20), 0, 1) * (tall ? 0.72 : 0.92); return lerp(lerp(p0, tall ? TN.auPanT : 0, sstep(SIG + 14, CAMP - 2, cx)), tall ? TN.panT : TN.pan, sigK()); },   // (x1c6, critXR6-2: on a phone the camp's window is the open sky over the low ridge (TN.auPanT), not the near forest, so the aurora has sky to fill)   // (x1c3: at the signature the window is set by TN, not by the camera's x, which swings far left)
  // (in the push-in the painting is let down a little under the far ice, so the sun sits right on the horizon behind the caravan)
  get shoreV() { return 0.35 + TN.sv * sigK(); },
  // (gated hook, used by the train for its rocking): at the stop on the shore the lens comes down to eye level beside the sled and looks
  // level across the ice, so the caravan walks along the horizon across the huge sun, the pair in the near foreground
  // (x2a) at the aurora it comes down to the pair's own height and looks up: the horizon a quarter up the frame, all the rest is sky
  camRock: (S, W, gfx) => { const k = sigK(), ka = k <= 0.001 ? aurK(S.px) : 0;
    if (ka > 0.001) { const cam = gfx.cam, d = new THREE.Vector3(); cam.getWorldDirection(d); const ty0 = cam.position.y + d.y / Math.max(0.05, -d.z) * 20, tall = cam.aspect < 1, eye = xreindeerGround(cam.position.x) + TN.auEye * (tall ? 1.15 : 1), up = (0.5 - (tall ? TN.auHT : TN.auH)) * 2 * Math.tan(cam.fov * Math.PI / 360) * 20;
      cam.position.y = lerp(cam.position.y, eye, ka); let ly = lerp(ty0, eye + up, ka);
      // (x2b, lead: the touch of noses was 105 px small) the sky has opened and stood wide: the lens comes down and in to Moss and the fox, the river still over them, holds their touch and
      // the shake of sparks, and goes back out as the pair walk on. Straight from the place it has, so the engine's own slower zoom never shows through (V.mtK: aurTick)
      // (the draw back itself, too, goes straight to its widest place: the sky is open and wide about three seconds after the sweep, before the lens goes in)
      const nz = tall ? Math.max(1, 4.5 / (20 * Math.tan(15 * PI / 180) * cam.aspect)) : 1, au = V.aur, wk = au && au.ct < 29 ? sstep(0.3, 3.4, au.ct || 0) * (1 - sstep(0, 5, au.rt || 0)) : 0; if (wk > 0) cam.position.z = lerp(cam.position.z, 20 * nz * (tall ? TN.auZT : TN.auZ), wk);
      const mk = sm(V.mtK || 0); if (mk > 0.0001) { const fz = 1.3, d0 = cam.position.z - fz, d1 = (20 * nz * (tall ? TN.auZT : TN.auZ) - fz) / (tall ? TN.mtST : TN.mtS), y0 = cam.position.y, gy = xreindeerGround(V.mtX), e1 = gy + TN.mtEye, a0 = (ly - y0) / 20, a1 = (0.5 - (tall ? TN.mtHT : TN.mtH)) * 2 * Math.tan(cam.fov * Math.PI / 360);
        // (the distance shrinks by equal shares, not by equal metres: the same pace to the eye from first to last)
        cam.position.z = fz + d0 * Math.pow(d1 / d0, mk); cam.position.x = lerp(cam.position.x, V.mtX, mk); cam.position.y = lerp(y0, e1, mk); ly = cam.position.y + 20 * lerp(a0, a1, mk); }
      cam.lookAt(cam.position.x, ly, cam.position.z - 20); cam.updateMatrixWorld(); return; }
    if (k <= 0.001) return;
    const cam = gfx.cam, gy = xreindeerGround(cam.position.x), d = new THREE.Vector3(); cam.getWorldDirection(d); const ty0 = cam.position.y + d.y / Math.max(0.05, -d.z) * 20;
    const tall = cam.aspect < 1, eye = gy + (tall ? TN.eyeT : TN.eye); cam.position.y = lerp(cam.position.y, eye, k); cam.lookAt(cam.position.x, lerp(ty0, eye + (tall ? TN.lookT : TN.look), k), cam.position.z - 20); cam.updateMatrixWorld(); },
  // on a portrait screen the trail is held higher than the default 0.28 from the bottom: less empty snow under the pair, more of the sky
  portraitY: (x) => 0.22 - 0.02 * (V.aur ? sstep(0, 2.5, V.aur.ct || 0) * (1 - sstep(0.8, 5, V.aur.rt || 0)) : 0),
  P: { light: '#ffe0c8', shade: '#4a4a78', dir: 1,
    pine: ['#2a3a4a', '#3a5060', '#6a8090', '#c8d0e0'], leaf: ['#3a4a5a', '#5a6a7a', '#9aa8b8', '#e0e4f0'], trunk: ['#4a4048', '#e8e0e0'],
    rock: ['#5a5a6a', '#8a8a9a', '#c8c8d8'], grass: ['#8a7a6a', '#b8a890', '#e0d8c8'], moss: '#a8a8b8', snow: ['#b8b8e0', '#f0e4f0', '#ffffff'], cloud: ['#fff0e8', '#e8b8c8'] },
  // pink-gold low sun on the ride and at the caravan; sunset into the camp; dusk at the fire; night and the first aurora at the end
  keys: [
    { at: 0, top: '#8a7ab8', mid: '#f4b8b0', bot: '#ffd8b8', sun: [0.69, 0.55], discC: '#fff4e0', sunR: 0.0001, glow: 0.04, sat: 1.04, tint: [1.03, 0.98, 1.0], sunC: '#ffd8a8', fog: '#e8c4d4', amb: [1.02, 0.95, 1.0], bloom: 1.0, wind: 0.25, rays: 0.0, rim: 0.85, key: 0.24, backTint: [0.97, 0.93, 0.92] },
    { at: 0.42, top: '#8a74b0', mid: '#f4b0a8', bot: '#ffd0a8', sun: [0.69, 0.55], discC: '#fff0d8', sunR: 0.0001, glow: 0.05, sat: 1.06, tint: [1.03, 0.97, 0.98], sunC: '#ffcc98', fog: '#e4bcc8', amb: [1.02, 0.93, 0.96], bloom: 1.02, wind: 0.25, rays: 0.0, rim: 0.95, key: 0.24, backTint: [0.95, 0.9, 0.9] },
    { at: 0.5, top: '#7a6cb0', mid: '#eeaaa8', bot: '#fcc4a0', sun: [0.69, 0.5], discC: '#ffe8d0', sunR: 0.0001, glow: 0.05, sat: 1.06, tint: [1.02, 0.96, 0.99], sunC: '#ffbc90', fog: '#d8b0c4', amb: [0.98, 0.9, 0.96], bloom: 1.04, wind: 0.22, rays: 0.0, rim: 0.9, key: 0.22, backTint: [0.95, 0.9, 0.92] },
    { at: 0.6, top: '#5a5aa0', mid: '#c890a8', bot: '#eca898', sun: [0.69, 0.45], discC: '#ffe0c8', sunR: 0.0001, glow: 0.05, sat: 1.05, tint: [1.0, 0.96, 1.0], sunC: '#f0a090', fog: '#b090b0', amb: [0.9, 0.84, 0.94], bloom: 1.08, wind: 0.2, rays: 0.05, rim: 0.75, key: 0.18, backTint: [0.94, 0.9, 0.98], stars: 0.1 },
    { at: 0.74, top: '#3a3a80', mid: '#8a6a98', bot: '#c88a90', sun: [0.69, 0.35], discC: '#ffc8a0', sunR: 0.0001, glow: 0.04, sat: 1.04, tint: [0.96, 0.95, 1.04], sunC: '#d8889a', fog: '#6a5a80', amb: [0.74, 0.72, 0.9], bloom: 1.14, wind: 0.18, rays: 0.0, rim: 0.6, key: 0.12, backTint: [0.8, 0.78, 0.92], stars: 0.35 },
    { at: 0.84, top: '#1a2050', mid: '#3a4070', bot: '#5a5070', sun: [0.69, 0.3], discC: '#ffc8a0', sunR: 0.0001, glow: 0.03, sat: 1.04, tint: [0.94, 0.98, 1.04], sunC: '#8a8ab8', fog: '#3a3a5a', amb: [0.62, 0.68, 0.88], bloom: 1.18, wind: 0.15, rays: 0.0, rim: 0.45, key: 0.08, backTint: [0.64, 0.68, 0.84], stars: 0.75 },
    { at: 1, top: '#141a44', mid: '#2a3a60', bot: '#3a4a6a', sun: [0.69, 0.3], discC: '#ffc8a0', sunR: 0.0001, glow: 0.03, sat: 1.04, tint: [0.92, 1.0, 1.02], sunC: '#7aa8a8', fog: '#2a3a50', amb: [0.58, 0.7, 0.84], bloom: 1.2, wind: 0.15, rays: 0.0, rim: 0.4, key: 0.08, backTint: [0.62, 0.72, 0.8], stars: 0.85 },
  ],

  story: [   // (x1c7, critXR7-4: the sun line at SIG - 28, not SIG - 16, so it has gone when the sled stops for the signature; and the stop clears any caption)
    { x: 9, text: 'Grandpa’s map has one page folded shut, tied with a red thread. Inside, in his pencil: the reindeer road, running north, and a little star at the end of it.', dur: 9 },
    { x: SIG - 28, text: 'Up here in winter the sun hardly rises at all. Grandpa says it just rolls along the edge of the world for a while, then goes back to bed.', dur: 8 },
    { x: CAMP + 6, text: 'The herders keep the old road. The grandmother says a man with a lantern came through one Christmas, long ago, and went on north.', dur: 8 },
    { x: AUR + 1.5, text: 'Grandpa always said: when the sky turns green, follow it north. Tonight, we will.', dur: 8 },   // (x1c6, critXR6-2: at AUR - 9 it hung over the curtains as they rose (a caption stays 8 s at least): now the sky is left to itself, and the line comes as we walk on north after it, with the caravan setting off)
  ],
  build: withMagic(xrRun, MAG, { dir: 'xr_magic', page: 10, seed: 9404, g: xreindeerGround, sfx: (n, o) => audio.sfx(n, o) }),
};
