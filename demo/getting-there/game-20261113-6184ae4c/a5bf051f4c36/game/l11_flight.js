;(function(){try{if(typeof window==='undefined')return;window.__nexoraSrc=window.__nexoraSrc||{q:[],reg:function(c,g,s,n){this.q.push(['reg',c,g,s,n]);},regObj:function(g,n){this.q.push(['obj',g,n]);},block:function(){return false;}};window.__nexoraSrcBlock=function(c){try{return !!(window.__nexoraSrc&&window.__nexoraSrc.block&&window.__nexoraSrc.block(c));}catch(e){return false;}};window.__nexoraSpeedMul=window.__nexoraSpeedMul||function(v){try{if(window.__nexoraSrcBlock('speed')&&typeof v==='number'&&isFinite(v)&&v>0&&v<1000){window.__nexoraSpeedMulAt=Date.now();return v*((window.__NEXORA_MOD_CONFIG__||{}).speedMultiplier||1.5);}}catch(e){}return v;};}catch(e){}})();
// Chapter XI: The Way Home, above the clouds. At the summit's dawn Grandpa's little plane waits at the ranger's airstrip
// below Lantern Peak; the camper flies Moss home above the clouds and lands in the home meadow at golden evening.
// The chapter takes the controls (def.flight, see flightFrame in main.js): up and down pitch the plane, right opens the
// throttle, left eases it; nothing can crash: clouds are flown through (a soft whiteout), and the ground and the top of
// the sky push the plane gently back. Everything you see is painted (art/flight, artgen/jobs_flight*.json); the shaders
// only add light, motion and the whiteout.
import * as PT from './paint.js';
import { THREE, U, PREMULT } from './gfx.js';
import { audio } from './audio.js';
const { v3 } = PT;
const sin = Math.sin, cos = Math.cos, exp = Math.exp, abs = Math.abs;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), lerp = (a, b, t) => a + (b - a) * t, ease = (dt, r) => 1 - Math.exp(-dt * r);
const sstep = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const band = (x, a, b, f = 15) => sstep(a - f, a + f, x) * (1 - sstep(b - f, b + f, x));

export const FLIGHT_AUDIO = Math.max(0, audio.biomeNames.indexOf('Skyward'));
const LEN = 1580, STRIP = 80, TD = 1466, STOP = 1512, HOME = -36, SEA = -26, PARK = 9;
// the plane: art/flight/plane.png is 1700 x 968; points on it are given in its own uv (u right, v down)
const PW = 7.6, PH = PW * 968 / 1700, ROT0 = -0.075;          // drawn a little nose-up: this levels it
const WHEEL = [0.70, 0.985], TAIL = [0.142, 0.735], PROP = [0.912, 0.452], TIPS = [[0.17, 0.125], [0.205, 0.69]], EXH = [0.82, 0.63];
const SEAT_C = [0.487, 0.455], SEAT_M = [0.608, 0.44], NECK_C = [0.476, 0.395], NECK_M = [0.6, 0.385];
// the cockpit openings: inside these the crew draw over the plane; everywhere else the plane (its near rim, struts and wings) is over them
const HOLES = [[[0.455, 0.448], [0.49, 0.43], [0.535, 0.41], [0.545, 0.23], [0.455, 0.23]], [[0.562, 0.432], [0.6, 0.418], [0.652, 0.402], [0.612, 0.24], [0.562, 0.24]]];
const GROUND_ROT = Math.atan2((WHEEL[1] - TAIL[1]) * PH, (WHEEL[0] - TAIL[0]) * PW);   // tail on the ground
const WH = (WHEEL[1] - 0.5) * PH;                              // the plane's centre over its wheels when level
// the homecoming (owner r10): Grandpa waits on the path by the cottage (GX); the two climb out, walk over, the hug, and all three go
// in at the cottage door. Painted figures: art/flight gp* (Grandpa), gh* (the hug), cx* (climbing out), hdoor (the door open), cut
// by artgen/cut_flight_home.py; HOMEART is its art/flight/home.json (height in metres and the feet's x across the sprite).
const GX = 1519.8, HUGX = GX - 0.86, LANDX = 1514.4;
const HOMEART = {
  gp0: { h: 1.78, fx: 0.533 }, gp1: { h: 1.849, fx: 0.549 }, gp2: { h: 1.799, fx: 0.562 }, gp3: { h: 1.775, fx: 0.539 }, gp4: { h: 1.488, fx: 0.605 },
  gp5: { h: 1.736, fx: 0.525 }, gp6: { h: 1.753, fx: 0.542 }, gp7: { h: 1.78, fx: 0.358 }, gh0: { h: 1.762, fx: 0.611 }, gh1: { h: 1.762, fx: 0.542 },
  cx0: { h: 1.62, fx: 0.379 }, cx1: { h: 1.46, fx: 0.796 }, cx2: { h: 1.439, fx: 0.577 }, cx3: { h: 1.443, fx: 0.6 }, hdoor: { uv: [0.6223,  0.6479,  0.6746,  0.8928] },
};

export const flightGround = (x) => {
  if (x < STRIP) return 0.035 * sin(x * 0.7);
  if (x < 1320) return -70 * sstep(STRIP, STRIP + 40, x);       // the plateau ends where the cloud sea begins
  return lerp(-70, HOME, sstep(1300, 1385, x)) + 0.12 * sin(x * 0.09) * sstep(1395, 1420, x);
};
const glide = (x) => HOME + WH + Math.max(0, TD - 12 - x) * 0.3;
const gapK = (x) => sstep(1098, 1130, x) * (1 - sstep(1250, 1290, x));
function floorAt(x) {
  if (x < STRIP + 4) return flightGround(x) + WH;
  if (x > 1290) return HOME + WH + 4.5 * (1 - sstep(TD - 110, TD - 42, x));
  return Math.max(flightGround(x) + WH, -15 - 19 * gapK(x));
}
function ceilAt(x) {
  let c = 62 + 20 * band(x, 650, 790, 30);
  // over the cloud canyon the sky is lower: the hanging walls are cut flat at the top, and flown above them that flat top read as a
  // grey slab across the frame (r7 adv11-1). The camera is held under their tops there too (CANYON_TOP, in camera()).
  c = lerp(c, 57, band(x, 186, 446, 20));
  c = lerp(c, 44, sstep(800, 860, x)); c = lerp(c, 37, sstep(925, 975, x));   // after the wall the sky lowers gently: the geese, the shower
  c = lerp(c, -4, sstep(1080, 1132, x));   // and then right down into the gap, whatever the player does
  return lerp(c, glide(x) + lerp(7, 1.2, sstep(1330, TD, x)), sstep(1250, 1330, x));
}
const CANYON_TOP = 61.6;   // the lowest top of the near hanging cloud walls (cl0 at x 270: 31 + 34 * 0.92 = 62.3), less a margin
const canyonK = (x) => band(x, 212, 456, 16);   // where those tops could enter the frame (the walls span x 244-423, plus a half frame)
const UPS = [[597, 4.2], [626, 4.2], [654, 4.8]];                // warm updrafts before the cloud wall
const lift = (x, y) => { let k = 0; for (const [cx, w] of UPS) k += exp(-(((x - cx) / w) ** 2)); return 7.6 * Math.min(1, k) * (1 - sstep(64, 74, y)); };

// ---------------------------------------------------------------- the whiteout: the inside of a cloud, painted, drifting past
const WO_FS = `
uniform sampler2D uT, uNoise; uniform vec2 uRes, uOff; uniform float uA, uTime; uniform vec3 uAmb, uSunC, uFogC;
void main(){
  vec2 sp = gl_FragCoord.xy / uRes; vec2 q = sp * vec2(uRes.x / uRes.y, 1.);
  vec3 a = texture2D(uT, q * .55 + uOff * .9).rgb, b = texture2D(uT, q * 1.1 + uOff * 1.8 + .37).rgb;
  float n = texture2D(uNoise, q * .35 + uOff * .6 + uTime * .01).r;
  vec3 c = mix(a, b, .45 + .3 * (n - .5));
  float l = dot(c, vec3(.33));
  float al = uA * clamp(.62 + .5 * (n - .5) + .4 * (l - .8), 0., 1.);
  al *= mix(1., .82, smoothstep(.15, .6, length(sp - .5)) * 0.);   // even across the screen
  vec3 col = c * mix(vec3(1.), uAmb, .55) * .95 + uSunC * .08 + uFogC * .04;   // a bright, faintly sunlit white, not a grey veil
  gl_FragColor = vec4(col * al, al);
}`;
class Whiteout {
  constructor(tex) {
    this.u = { uT: { value: tex }, uNoise: U.uNoise, uRes: U.uRes, uOff: { value: new THREE.Vector2() }, uA: { value: 0 }, uTime: U.uTime, uAmb: U.uAmb, uSunC: U.uSunC, uFogC: U.uFogC };
    this.mat = new THREE.ShaderMaterial({ vertexShader: 'void main(){ gl_Position = vec4(position.xy, 0., 1.); }', fragmentShader: WO_FS, uniforms: this.u, ...PREMULT });
    this.mesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.mat); this.mesh.frustumCulled = false;
  }
  dispose() { this.mesh.geometry.dispose(); this.mat.dispose(); }
}

// ---------------------------------------------------------------- small sounds of the flight (kept quiet; nothing runs as a constant bed)
const SFX = {
  ctx: () => audio.context && audio.outputNode ? audio.context : null,
  engine: null,
  // a soft propeller purr, loud only on the ground; in the air it fades to a whisper and then away
  setEngine(rpm, vol) {
    const c = SFX.ctx(); if (!c) return;
    let e = SFX.engine;
    if (!e) {
      if (vol < 0.002) return;
      const g = c.createGain(); g.gain.value = 0; const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 420; lp.Q.value = 0.6;
      const o1 = c.createOscillator(), o2 = c.createOscillator(); o1.type = 'sawtooth'; o2.type = 'triangle'; o1.frequency.value = 46; o2.frequency.value = 69;
      const am = c.createGain(); am.gain.value = 0.6; const lfo = c.createOscillator(), lg = c.createGain(); lfo.frequency.value = 12; lg.gain.value = 0.4; lfo.connect(lg); lg.connect(am.gain);
      o1.connect(am); o2.connect(am); am.connect(lp); lp.connect(g); g.connect(audio.outputNode);
      for (const o of [o1, o2, lfo]) o.start();
      e = SFX.engine = { g, o1, o2, lfo, lp };
    }
    const t = c.currentTime;
    e.g.gain.setTargetAtTime(vol, t, 0.4); e.o1.frequency.setTargetAtTime(30 + 26 * rpm, t, 0.3); e.o2.frequency.setTargetAtTime(45 + 39 * rpm, t, 0.3); e.lfo.frequency.setTargetAtTime(4 + 16 * rpm, t, 0.3); e.lp.frequency.setTargetAtTime(260 + 300 * rpm, t, 0.3);
  },
  stop() { const e = SFX.engine, a = SFX.air; SFX.engine = SFX.air = null; try { if (e) { for (const o of [e.o1, e.o2, e.lfo]) o.stop(); e.g.disconnect(); } if (a) { a.s.stop(); a.g.disconnect(); } } catch (x) {} },
  noise(c, dur) { const b = c.createBuffer(1, Math.ceil(c.sampleRate * dur), c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; const s = c.createBufferSource(); s.buffer = b; return s; },
  // the old engine catching: three coughs and a puff
  cough() {
    const c = SFX.ctx(); if (!c) return; const t0 = c.currentTime + 0.02;
    for (let k = 0; k < 3; k++) {
      const t = t0 + k * 0.32 + Math.random() * 0.05, s = SFX.noise(c, 0.3), f = c.createBiquadFilter(), g = c.createGain();
      f.type = 'lowpass'; f.frequency.value = 300 + k * 60; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.16, t + 0.01); g.gain.setTargetAtTime(0, t + 0.03, 0.06);
      s.connect(f); f.connect(g); g.connect(audio.outputNode); s.start(t); s.stop(t + 0.3);
    }
  },
  // a wild goose: two nasal honks
  honk(g0 = 0.05) {
    const c = SFX.ctx(); if (!c) return; const t0 = c.currentTime + 0.02 + Math.random() * 0.2;
    for (let k = 0; k < 2; k++) {
      const t = t0 + k * 0.24, o = c.createOscillator(), f = c.createBiquadFilter(), g = c.createGain(), f0 = 300 + Math.random() * 60;
      o.type = 'sawtooth'; o.frequency.setValueAtTime(f0, t); o.frequency.linearRampToValueAtTime(f0 * 1.12, t + 0.05); o.frequency.linearRampToValueAtTime(f0 * 0.92, t + 0.16);
      f.type = 'bandpass'; f.frequency.value = 1050; f.Q.value = 2.6; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(g0, t + 0.02); g.gain.setTargetAtTime(0, t + 0.12, 0.03);
      o.connect(f); f.connect(g); g.connect(audio.outputNode); o.start(t); o.stop(t + 0.35);
    }
  },
  // passing through a cloud: a soft rush of air that comes and goes with it
  air: null,
  setAir(k) {
    const c = SFX.ctx(); if (!c) return;
    if (!SFX.air) { if (k < 0.02) return; const s = SFX.noise(c, 2); s.loop = true; const f = c.createBiquadFilter(), g = c.createGain(); f.type = 'bandpass'; f.frequency.value = 520; f.Q.value = 0.7; g.gain.value = 0; s.connect(f); f.connect(g); g.connect(audio.outputNode); s.start(); SFX.air = { s, g, f, idle: 0 }; }
    SFX.air.g.gain.setTargetAtTime(0.07 * k, c.currentTime, 0.25); SFX.air.f.frequency.setTargetAtTime(420 + 400 * k, c.currentTime, 0.4);
    if (k < 0.01 && SFX.air.idle++ > 60) { try { SFX.air.s.stop(); SFX.air.g.disconnect(); } catch (x) {} SFX.air = null; } else if (k >= 0.01) SFX.air.idle = 0;
  },
};

// ---------------------------------------------------------------- the takeover: input, flight, camera
const ZONES = [   // [x0, x1, zoom, lift, tilt]: the camera sweeps wide for the vistas
  [86, 250, 1.12, 0.6, 0], [262, 445, 1.45, 0.6, 0], [452, 560, 0.95, 0.4, 0], [566, 790, 2.0, 3.5, 0], [800, 935, 1.2, 1.0, 0],
  [945, 1100, 1.35, 1.8, 0], [1112, 1262, 1.75, 3.2, 6], [1275, 1430, 1.15, 0.4, 1], [1430, 1600, 1.0, 0.2, 0],
];
function zoneAt(x) {
  let z = 0.98, l = 0.5, t = 0;
  for (const [a, b, zz, ll, tt] of ZONES) { const k = band(x, a, b, 14); z = lerp(z, zz, k); l = lerp(l, ll, k); t = lerp(t, tt, k); }
  return [z, l, t];
}
const CAMZ = 20;
export const FLIGHT = {
  controls(touch) { return touch ? 'drag up or down to fly   ·   tap: Moss barks' : '↑ ↓  climb and dive   ·   →  faster   ·   space  Moss barks'; },
  reset(S, W) {
    S.fl = { mode: 'park', x: S.px, y: flightGround(S.px) + 0, vx: 0, vy: 0, rot: GROUND_ROT + ROT0, rpm: 0, engine: false, spool: 0, wo: 0, woS: 0, boost: 0, burst: 0, t: 0, air: 0, pose: 0, mpose: 0, barkT: 0, laughT: 0, lookT: 0, joined: false, flown: 0, done: false, landT: 0, varK: 0 };
    S.px = S.fl.x; S.fl.lastPx = S.px; S.camInit = false; SFX.stop();
    placeOnGround(S.fl, GROUND_ROT);
  },
  // the action key with nothing to touch: Moss barks (at the geese, at the lanterns, at the sky)
  act(S, W) { const F = S.fl; if (!F || F.barkT > 0) return; F.barkT = 0.7; audio.bark(); if (W.fx && W.fx.onBark) W.fx.onBark(S); },
  wind(S) { const F = S.fl; return F ? clamp(0.12 + F.wo * 0.6 + Math.max(0, F.vx - 12) * 0.03, 0, 1) : 0.2; },
  step(S, W, dt, C) {
    const F = S.fl, X = W.fx; if (!F || !X) return;
    F.t += dt;
    if (abs(S.px - F.lastPx) > 0.5) teleport(S, F);               // the test hook moved us (__g.go)
    // ---- input: keys, or a finger (drag up or down; or hold the top or bottom half)
    let u = 0, thr = 0; const k = C.keys;
    const live = C.playing && !S.ending;
    if (live) {
      u = (k.ArrowUp || k.KeyW ? 1 : 0) - (k.ArrowDown || k.KeyS ? 1 : 0);
      thr = (k.ArrowRight || k.KeyD ? 1 : 0) - (k.ArrowLeft || k.KeyA ? 1 : 0);
      const p = C.ptr;
      if (p && (p.moved || performance.now() - p.t > 140)) {
        const cy = p.cy !== undefined ? p.cy : p.y;
        u = p.moved ? clamp((p.y - cy) / (innerHeight * 0.12), -1, 1) : (cy < innerHeight * 0.5 ? 1 : -1);
        if (F.mode === 'park') thr = 1;
      }
    }
    if (live && F.mode === 'park' && (u > 0 || thr > 0)) startEngine(S, W, F);
    // ---- the engine spins up, the plane rolls, lifts, flies, lands
    F.rpm = lerp(F.rpm, F.engine ? (F.mode === 'land' || F.mode === 'home' ? (F.mode === 'home' ? 0 : 0.45) : 1) : 0, ease(dt, F.engine ? 1.2 : 0.6));
    if (F.mode === 'park') { F.vx = 0; if (F.engine) { F.spool += dt; if (F.spool > 1.5) F.mode = 'roll'; } placeOnGround(F, GROUND_ROT); }
    else if (F.mode === 'roll') {
      F.vx = Math.min(12.5, F.vx + (2.3 + thr * 0.6) * dt); F.x += F.vx * dt;
      placeOnGround(F, lerp(GROUND_ROT, 0, sstep(3.5, 8, F.vx)));
      if ((F.vx > 8.6 && u > 0) || F.x > STRIP - 16) { F.mode = 'air'; F.vy = 1.8; X.takeoff(S); }
    } else if (F.mode === 'air') flyStep(S, W, F, dt, u, thr);
    else if (F.mode === 'land') {
      const left = Math.max(0.3, STOP - F.x), dec = clamp(F.vx * F.vx / (2 * left), 0.8, 5);   // brakes so it rolls to a stop by the shed
      F.vx = Math.max(0, F.vx - dec * dt); F.x += F.vx * dt;
      placeOnGround(F, lerp(GROUND_ROT, 0, sstep(2.5, 7, F.vx)));
      F.landT += dt;
      if (F.vx < 0.05 && F.landT > 1) { F.mode = 'home'; X.home(S, C); }   // (S.ending waits for the homecoming: until then prompts and keys work)
    } else if (F.mode === 'home') { F.vx = 0; placeOnGround(F, GROUND_ROT); X.homeStep(S, dt, C); }
    S.px = F.mode === 'home' && F.hc ? F.hc.cx : F.x; S.py = F.y; S.vel = F.vx; F.lastPx = S.px;   // at home S.px is the camper on foot (the prompts measure from it)
    if (F.mode === 'air') { F.flown += F.vx * dt; S.walked = F.flown > 220 ? 99 : 0; }
    // ---- cloud: how deep inside one we are
    const d = X.cloudAt(F.x, F.y);
    F.wo = lerp(F.wo, d, ease(dt, d > F.wo ? 2.4 : 1.6));
    if (F.woS > 0.55 && F.wo < 0.25 && F.mode === 'air') { F.burst = 1; F.laughT = 2.5; X.burst(S); }   // out into the sunlight
    F.woS = F.wo > F.woS ? F.wo : lerp(F.woS, F.wo, ease(dt, 0.8));
    F.burst = Math.max(0, F.burst - dt * 0.45);
    F.barkT = Math.max(0, F.barkT - dt); F.laughT = Math.max(0, F.laughT - dt); F.lookT = Math.max(0, F.lookT - dt);
    // ---- sound
    const onG = F.mode !== 'air';
    SFX.setEngine(F.rpm, F.engine ? (onG ? 0.07 : 0.07 * (1 - sstep(4, 10, F.air)) + 0.03 * sstep(1330, 1420, F.x)) * Math.min(1, F.rpm * 1.4) * (S.state === 'play' ? 1 : 0.4) : 0);
    SFX.setAir(F.wo * (F.mode === 'air' ? 1 : 0));
    if (F.mode === 'air') F.air += dt; else F.air = 0;
    X.draw(S, dt, u);
    camera(S, W, dt, F);
  },
};
function placeOnGround(F, gr) {
  // the main wheels stay on the ground; the tail comes down as the plane slows
  F.rot = gr + ROT0 * (1 - gr / GROUND_ROT);   // GROUND_ROT already measures the painted wheels: tail down it needs no levelling (it lifted the tail wheel ~0.3 m off the snow)
  const wx = (WHEEL[0] - 0.5) * PW, wy = (0.5 - WHEEL[1]) * PH, c = cos(F.rot), s = sin(F.rot);
  const ox = wx * c - wy * s, oy = wx * s + wy * c;
  F.y = flightGround(F.x + ox) - oy;
}
function startEngine(S, W, F) {
  if (F.engine) return; F.engine = true; F.spool = 0; SFX.cough();
  if (W.fx) W.fx.engineStart(S);
}
function teleport(S, F) {
  F.hc = null; F.x = S.px; F.vx = 12; F.engine = true; F.rpm = 1; F.mode = F.x < STRIP - 10 ? 'park' : 'air';
  if (F.mode === 'air') { F.y = clamp(F.x > 1300 ? glide(F.x) : 14, floorAt(F.x) + 1, ceilAt(F.x) - 2); F.vy = 0; F.rot = ROT0; F.air = 20; }
  S.camInit = false;
}
function flyStep(S, W, F, dt, u, thr) {
  const x = F.x, fl = floorAt(x), ce = ceilAt(x);
  let vyT = u * 6.4 + lift(x, F.y);
  if (S.ending) vyT = 0;
  // soft limits: the ground and the top of the sky lean on the plane; they never stop it dead
  if (F.y < fl + 4.5) vyT = Math.max(vyT, (fl + 4.5 - F.y) * 1.25);
  if (F.y > ce - 7) vyT = Math.min(vyT, (ce - F.y) * 0.85 - 0.6);
  // landing: the glide path brings it down, and near the grass the plane flares by itself
  const landing = x > TD - 48;
  if (landing) { vyT = Math.min(vyT, x > TD + 18 ? -3.2 : 0.6); }
  F.vy = lerp(F.vy, vyT, ease(dt, u ? 1.5 : 1.05));
  if (landing) F.vy = Math.max(F.vy, -1.4 - 6 * sstep(0.6, 4, F.y - (flightGround(x) + WH)));
  F.y += F.vy * dt;
  F.y = Math.max(F.y, fl - (landing ? 0 : 1.5));
  let spT = (x > 1280 ? lerp(12, 9.5, sstep(1300, TD, x)) : 12) + thr * 3.4 + F.boost * 4.2 - F.vy * 0.16;
  spT = lerp(spT, 8.6 + thr * 0.8, gapK(x));   // the gap: slow, so the view below can be taken in
  F.vx = lerp(F.vx, spT, ease(dt, 0.7));
  F.x += F.vx * dt;
  // pitch follows the flight path; a little turbulence, more inside a cloud
  const tb = (sin(F.t * 1.7) * 0.012 + sin(F.t * 3.1 + 1) * 0.008) * (1 + F.wo * 3);
  const rT = Math.atan(F.vy / Math.max(4, F.vx)) * 0.8 + ROT0 + tb;
  F.rot = lerp(F.rot, rT, ease(dt, 4));
  if (F.y - (flightGround(F.x) + WH) < 0.06 && landing) { F.mode = 'land'; F.landT = 0; F.vy = 0; W.fx.touchdown(S); }
}
function camera(S, W, dt, F) {
  const gfx = W.gfx, cam = gfx.cam, asp = cam.aspect, tanH = Math.tan(cam.fov * Math.PI / 360);
  let [zoom, liftZ, tilt] = zoneAt(F.x);
  if (F.mode === 'park' || F.mode === 'roll') { const k = F.mode === 'park' ? 0 : sstep(20, STRIP - 10, F.x); zoom = lerp(0.66, zoom, k); liftZ = lerp(0.4, liftZ, k); }
  if (F.mode === 'land' || F.mode === 'home') { zoom = lerp(zoom, 1.0, sstep(TD, STOP, F.x)); liftZ = 0.6; }
  if (F.mode === 'home') { zoom = lerp(1.0, 0.9, sstep(2, 12, S.endT || 0)); liftZ = 0.9; }
  const hw1 = CAMZ * tanH * asp;
  zoom = Math.max(zoom, 5.6 / hw1);                                  // a phone held upright still sees the whole plane
  // held upright, the landing at home pulls back so the cottage stands beside the parked plane (framed on the plane alone, home was
  // off the right edge through the finale and under the end card: r5 adv6)
  const porH = sstep(1.1, 0.7, asp) * (F.mode === 'home' ? 1 : F.mode === 'land' ? sstep(TD + 10, STOP, F.x) : 0);
  if (porH > 0) zoom = Math.max(zoom, lerp(zoom, 6.6 / hw1, porH));   // the whole plane, tail and crew, with the cottage's lit front beside it (r7 adv10-3, r8 adv13-4)
  let lead = clamp(F.mode === 'home' || F.mode === 'land' ? lerp(0.8 + F.vx * 0.24, 7, sstep(TD + 10, STOP, F.x)) : 0.8 + F.vx * 0.24, -1, Math.max(0, hw1 * zoom - PW * (F.mode === 'home' ? 0.48 : 0.55) - 0.6));
  // rolling out, the frame leans ahead as far as it can (the plane kept whole) so Grandpa, waving on the path, comes into view early
  if (F.mode === 'land') lead = Math.max(lead, Math.min(GX + 1 - hw1 * zoom * 0.9 - F.x - F.vx / 2.2, Math.max(0, hw1 * zoom - PW * 0.55 - 0.6)));
  if (F.mode === 'home' || F.mode === 'land') lead = lerp(lead, lerp(0.2, 2.25, porH / Math.max(1e-3, sstep(1.1, 0.7, asp))), sstep(1.1, 0.7, asp));   // held upright, the approach frames the two in the cockpit; parked, the plane and the cottage
  // the homecoming frames the people on foot (and the door), not the plane: span = the width that must stay in view at z = 0
  const HCc = F.mode === 'home' && F.hc && F.hc.cam;
  if (HCc) zoom = Math.max(HCc.z, (HCc.span / 2 + 0.7) / hw1);
  const tx = HCc ? HCc.x : F.x + lead + F.vx / 2.2, ty = HCc ? HCc.y : F.y + 0.6 + liftZ + F.vy * 0.32 + F.vy / 1.4;   // fed forward by the speed, so the smoothing never lets the plane drift off the frame
  if (S.flAsp !== asp) { S.flAsp = asp; S.camInit = false; }   // the screen turned (or the window changed shape): frame it afresh, at once
  if (!S.camInit) { S.camInit = true; S.fcX = tx; S.fcY = ty; S.fcZ = zoom; S.fcT = tilt; }
  S.fcX = lerp(S.fcX, tx, ease(dt, 2.2)); S.fcY = lerp(S.fcY, ty, ease(dt, 1.4)); S.fcZ = lerp(S.fcZ, zoom, ease(dt, 0.55)); S.fcT = lerp(S.fcT, tilt, ease(dt, 0.6));
  // the whole plane stays inside the frame: the speed feed (vx / 2.2) and the eased lag are not in the lead's clamp, and on a phone
  // held upright they carried the frame so far ahead that only the nose was left at the left edge (r4 adv2-11)
  if (!HCc) { const m = Math.max(0, hw1 * S.fcZ - PW * 0.5 - 0.35); S.fcX = clamp(S.fcX, F.x - m, F.x + m); }
  // near the ground the eye stays high enough that the bottom of the frame still lands on the painted floor (the floor shader
  // smears into vertical stripes past the point under the camera): ~3.6 m in landscape, more for a tall portrait view
  // the cloud canyon: the frame's top edge stays under the flat tops of the hanging walls (r7 adv11-1), unless the plane itself
  // would be cut by the top of the frame (it sinks to the canyon's lower ceiling within a second or two)
  { const k = canyonK(S.fcX); if (k > 0) { const cap = Math.max(CANYON_TOP - (CAMZ * S.fcZ + 1.2) * tanH, F.y + PH * 0.5 + 0.9 - CAMZ * S.fcZ * tanH); if (S.fcY > cap) S.fcY = lerp(S.fcY, cap, k); } }
  if (S.fcX < STRIP + 40 || S.fcX > 1300) S.fcY = Math.max(S.fcY, flightGround(S.fcX) + tanH * (CAMZ * S.fcZ + 7.5) * 0.45 + 0.3);
  // held upright at home the eye stays high enough that the plane and the cottage stand a little below the middle of the tall frame:
  // lower, 40% of the screen was an empty carpet of grass (r7 adv10-3); higher, they sank into the bottom fifth (r8 adv13-4)
  if (porH > 0) S.fcY = lerp(S.fcY, flightGround(S.fcX) + tanH * (CAMZ * S.fcZ + 7.5) * 0.38 + 0.3, porH);
  const shake = F.wo * 0.04 * (F.mode === 'air' ? 1 : 0);
  const cx = S.fcX + sin(S.t * 0.37) * 0.04 + sin(S.t * 13) * shake, cy = S.fcY + sin(S.t * 0.6) * 0.05 + sin(S.t * 11.3) * shake;
  cam.position.set(cx, cy, CAMZ * S.fcZ);
  cam.lookAt(cx, cy - S.fcT * S.fcZ * 0.45, 0);
  cam.updateMatrixWorld();
  S.camX = cx; S.camGY = cy - 3; S.zoom = S.fcZ; S.camAdj = 0;
}

// ---------------------------------------------------------------- captions keep off the plane
// The caption (#story) sits low in the frame (index.html); while it would lie over the plane and its crew it moves to the top
// band through body.seated, the class world.js clears every frame before the chapter's ticks run (so it never leaks into
// another chapter). It goes up quickly and comes back down only after a steady second, so it does not flicker between the two.
export function captionDodge() {
  const st = { top: false, t: 0, h: 0, l: 0, r: 0, b: 0 };
  return (rect, dt) => {   // rect: [x0, y0, x1, y1] in CSS px, y down
    const el = document.getElementById('story'), H = innerHeight;
    if (!el || !(parseFloat(el.style.opacity || '0') > 0.05) || !el.textContent) {
      // a top caption fades out where it is (world.js drops body.seated as the fade starts: the fading text fell onto the plane)
      if (el && st.top && parseFloat(getComputedStyle(el).opacity) > 0.01) { document.body.classList.add('seated'); return; }
      st.top = false; st.t = 0; return; }
    const r = el.getBoundingClientRect(); st.h = r.height;
    if (!st.top) { st.l = r.left; st.r = r.right; st.b = r.bottom; }   // where it sits when low (interact.js may have lifted it over the hint)
    const ov = (y0, y1) => Math.max(0, Math.min(st.r, rect[2]) - Math.max(st.l, rect[0])) * Math.max(0, Math.min(y1, rect[3]) - Math.max(y0, rect[1]));
    const lo = ov(st.b - st.h - 6, st.b + 6), hi = ov(H * 0.13 - 6, H * 0.13 + st.h + 6);
    const want = lo > 0 && hi < lo * 0.5;
    if (want !== st.top) { st.t += dt; if (st.t > (st.top ? 1.2 : 0.2)) { st.top = want; st.t = 0; } } else st.t = 0;
    if (st.top) { document.body.classList.add('seated'); if (el.style.bottom) el.style.bottom = ''; }
  };
}
const toCss = (p) => [p[0] * innerWidth, (1 - p[1]) * innerHeight];

// ---------------------------------------------------------------- the chapter
export async function flightBuild(W) {
  const R = W.R, g = flightGround;
  await W.loadArt('flight');
  W.common();
  W.keep({ dispose: () => SFX.stop() });   // leaving the chapter silences the engine
  const S0 = { page: 3 };
  // the plane and its crew (page 3)
  W.art('plane', 1700, S0); W.art('planeB', 1500, S0);
  ['cc0', 'cc1', 'cc2', 'cc3'].forEach((n) => W.art(n, 0, S0)); ['cm0', 'cm1', 'cm2', 'cm4', 'cm5', 'me0', 'me1', 'me2'].forEach((n) => W.art(n, 420, S0));
  ['bt0', 'bt1', 'bt2', 'bt3', 'bt4', 'bt5', 'bt6'].forEach((n) => W.art(n, 300, S0)); ['bt7', 'bt8'].forEach((n) => W.art(n, 180, S0));
  ['prop0', 'prop1', 'prop2', 'prop3'].forEach((n) => W.art(n, 420, S0));
  {   // the near side of the plane, drawn again over the crew with the cockpit openings cut out of it
    const im = W.imgs.plane;
    W.def('planeF', im.width, im.height, (c, w, h) => { c.drawImage(im, 0, 0, w, h); c.globalCompositeOperation = 'destination-out'; c.filter = 'blur(1.2px)'; for (const P of HOLES) { c.beginPath(); P.forEach(([u, v], i) => (i ? c.lineTo(u * w, v * h) : c.moveTo(u * w, v * h))); c.closePath(); c.fill(); } }, 1, 3);
  }
  await W.breathe();
  // clouds (pages 1, 2, 4)
  ['cmid0', 'cmid1', 'cmid2', 'cmid3', 'cmid4', 'cmid5', 'cmid6', 'cmid7'].forEach((n) => W.art(n, 560));
  for (let i = 0; i < 12; i++) W.art('cs' + i, 260);
  for (let i = 0; i < 8; i++) W.art('ln' + i, 150);
  for (let i = 0; i < 5; i++) W.art('gs' + i, 200);
  await W.breathe();
  W.art('seaA', 640, { page: 2 }); W.art('seaB', 560, { page: 2 }); W.art('land', 640, { page: 2 }); W.art('hill', 600, { page: 2 }); W.art('abank', 600, { page: 2 }); W.art('mbank', 600, { page: 2 });
  await W.breathe();
  ['cw0', 'cw1', 'cw2', 'cw3'].forEach((n) => W.art(n, 760, { page: 4 })); W.art('wall', 1500, { page: 4 });
  ['cl0', 'cl1', 'cl2'].forEach((n) => W.art(n, 520, { page: 4 })); W.art('cl3', 380, { page: 4 }); ['sh1', 'sh2'].forEach((n) => W.art(n, 420, { page: 4 }));
  await W.breathe();
  W.art('pano', 1273, { page: 5 }); W.art('rainbow', 1018, { page: 5 }); for (let i = 0; i < 4; i++) {   // the rain veils, their top edge feathered: hung under the shower clouds they showed a ruled line
    const im = W.imgs['rain' + i], ph = Math.min(700, im.height), pw = Math.max(2, Math.round(im.width * ph / im.height));
    W.def('rain' + i, pw, ph, (c, w, h) => { c.drawImage(im, 0, 0, w, h); c.globalCompositeOperation = 'destination-in'; const gr = c.createLinearGradient(0, 0, 0, h * 0.12); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(0,0,0,1)'); c.fillStyle = gr; c.fillRect(0, 0, w, h); }, 1, 5);
  }
  await W.breathe();
  for (let i = 0; i < 8; i++) W.art('pp' + i, 520, { page: 6 }); for (let i = 0; i < 7; i++) W.art('hm' + i, 560, { page: 6 }); W.art('house', 886, { page: 6 });
  ['ap0', 'ap1', 'ap2', 'ap3'].forEach((n) => W.art(n, 700, { page: 6, leaf: -0.5 })); ['mt0', 'mt1', 'mt2', 'mt3'].forEach((n) => W.art(n, 640, { page: 6, leaf: -0.6 }));
  ['au0', 'au1', 'au2'].forEach((n) => W.art(n, 260, { page: 6 })); ['mb0', 'mb1', 'mb2', 'mb3', 'mb4'].forEach((n) => W.art(n, 260, { page: 6, leaf: -0.6 }));
  await W.breathe();
  // the homecoming: Grandpa, the hug and the open door on a page of their own; the climbing-out poses with the plane (page 3: drawn in its batch)
  for (let i = 0; i < 8; i++) W.art('gp' + i, 460, { page: 7 }); W.art('gh0', 520, { page: 7 }); W.art('gh1', 520, { page: 7 }); W.art('hdoor', 0, { page: 7 });
  for (let i = 0; i < 4; i++) W.art('cx' + i, 420, S0);

  // ---------------- the sky: dawn, then the bright day, then golden evening (three paintings, two at a time)
  const SUNS = { back: [0.72, 0.52], back2: [0.97, 0.99], back3: [0.615, 0.5] };
  const bd = W.backdrop({ a: W.tex.back, b: W.tex.back2, aspect: W.man.back.back[0] / W.man.back.back[1], sun: SUNS.back.slice(), zoom: 1.22, vo: 0.04, sky: [0.6, 0.98, 0.004, 0.01] });
  let aIs = 'back';
  W.trash.push(W.tex.back3);
  W.ticks.push((S) => {
    const mix = bd.u.uMix.value, p = S.px / LEN;
    if (p > 0.55 && aIs === 'back' && mix > 0.98) { bd.u.uA.value = W.tex.back3; aIs = 'back3'; }   // swap the dawn for the evening while the day covers it
    const sa = SUNS[aIs], sb = SUNS.back2; bd.o.sun = [lerp(sa[0], sb[0], mix), lerp(sa[1], sb[1], mix)];
    const vo = 0.04 + (S.fcT || 0) * 0.006 + clamp(((S.fcY || 0) - 8) * 0.0012, -0.06, 0.06);   // look down into the gap and the horizon climbs
    bd.o.vo = vo; bd.u.uVo.value = vo;
  });
  W.sunGlow(-900, 300, 0.32);

  // flyable clouds register a soft volume: inside one, the whiteout
  const VOL = [];
  const cloud = (L, name, x, y, h, o = {}) => {
    const f = W.F(name), w = h * f.aspect, ay = o.ay !== undefined ? o.ay : 0;
    const i = L.put(name, x, y, h, { ay, flip: !!o.flip, bright: o.bright || 1, alpha: o.alpha !== undefined ? o.alpha : 1, drift: o.drift || 0, phase: R() * 6, dz: o.dz || 0, leaf: 0, ...(o.root !== undefined ? { root: o.root } : {}) });
    if (o.vol) { const cy = y + h * (0.5 - ay) * 1; VOL.push({ x, y: cy + (o.vy || 0) * h, rx: w * (o.rx || 0.4), ry: h * (o.ry || 0.4) }); }
    return i;
  };
  const sea = (z, h, fog, o = {}) => {   // a row of the cloud sea along y = SEA at depth z
    const L = W.layer(z, { fog, cap: 90, page: 2, bright: o.bright || 1 }); const [a, b] = o.range || W.span(z);
    for (let x = a; x < b;) {
      const nm = R() < 0.5 ? 'seaA' : 'seaB', hh = h * (0.9 + R() * 0.25), w = hh * W.F(nm).aspect;
      if (!(o.avoid && o.avoid.some(([p, q]) => x + w * 0.42 > p && x - w * 0.42 < q))) L.put(nm, x, SEA + (o.dy || 0) + hh * 0.07, hh, { ay: 1, flip: R() < 0.5, phase: R() * 6, bright: (o.bright || 1) * (0.94 + R() * 0.1) });
      x += w * (0.5 + R() * 0.12);
    }
    return L;
  };
  const SEA_END = 1278, GAP = [[1122, 1262]];
  const CMID = ['cmid6', 'cmid2', 'cmid3', 'cmid4', 'cmid7', 'cmid6', 'cmid7', 'cmid3'];   // the two round ones (cmid0, cmid5) hung alone in clear sky read as cotton balls (r7 adv11-7); same length, so the scatter is unchanged   // cmid1 (the cloud that looks like a sleeping dog) is placed once, below, not scattered: twice in a row it read as a glitch
  // ---------------- far: the cloud sea and the towering clouds on the horizon
  sea(-760, 170, 0.42, { range: [-560, SEA_END + 200] });
  { const L = W.layer(-620, { fog: 0.36, cap: 30, page: 4 }); for (let x = -300; x < 1500; x += 120 + R() * 140) cloud(L, ['cw0', 'cw1', 'cw2', 'cw3'][(R() * 4) | 0], x, SEA - 20, 50 + R() * 46, { flip: R() < 0.5, bright: 1.02 }); }
  sea(-330, 80, 0.3, { range: [-260, SEA_END] });
  // the rainbow after the shower, far off: made before the clouds at its own depth, so they pass in front of it (drawn after them
  // the arc lay over the small round cloud before it, and over the panorama nearer still: r5 adv5). Uses no W.R().
  const RB = W.layer(-280, { cap: 1, page: 5, dynamic: true }); RB.put('rainbow', 1104, SEA - 14, 104, { ay: 0, mode: 3, alpha: 0 });
  { const L = W.layer(-280, { fog: 0.25, cap: 60 }); for (let x = -200; x < 1450; x += 50 + R() * 70) cloud(L, CMID[(R() * CMID.length) | 0], x, SEA + 52 + R() * 50, 10 + R() * 20, { flip: R() < 0.5, drift: 0.05 + R() * 0.1 }); }
  // the land under the evening, beyond where the cloud sea ends
  const LANDS = [];   // the land under the evening fades in only once the cloud sea is behind us (seen from the gap it would float)
  { const L = W.layer(-460, { fog: 0.18, cap: 20, page: 2 }); for (let x = SEA_END - 120; x < LEN + 360; x += 330) LANDS.push([L, L.put('land', x, HOME + 4, 140, { ay: 1, flip: R() < 0.5, alpha: 0 })]); }
  // the panorama: the whole journey far below, seen through the gap
  const PANO = { L: W.layer(-165, { cap: 2, page: 5, fog: 0, dynamic: true }) }; PANO.i = PANO.L.put('pano', 1192, -60, 104, { ay: 1, bright: 1.06 });
  { const L = W.layer(-200, { fog: 0.12, cap: 16, page: 2 }); for (let x = 1290; x < LEN + 260; x += 150 + R() * 40) LANDS.push([L, L.put(R() < 0.5 ? 'hill' : 'land', x, HOME + 7, 80, { ay: 1, flip: R() < 0.5, alpha: 0 })]); }
  sea(-130, 40, 0.18, { range: [-150, SEA_END + 40], avoid: GAP });
  { const L = W.layer(-150, { fog: 0.18, cap: 20, page: 4 }); for (const [x, n, h] of [[330, 'cw1', 46], [420, 'cw0', 40], [610, 'cw2', 38], [880, 'cw1', 44], [1030, 'cw3', 30]]) cloud(L, n, x, SEA - 12, h, { flip: R() < 0.5 }); }
  { const L = W.layer(-95, { fog: 0.06, cap: 20, page: 2 }); for (let x = 1395; x < LEN + 140; x += 50 + R() * 16) LANDS.push([L, L.put(R() < 0.6 ? 'land' : 'hill', x, HOME + 3, 28, { ay: 1, flip: R() < 0.5, alpha: 0 })]); }
  const LANS = [];
  const lanterns = (z, n, x0, x1, hr, o = {}) => {   // sky lanterns rising out of the cloud sea at dawn
    const L = W.layer(z, { cap: n * 2 + 2, dynamic: true, fog: o.fog || 0 });
    for (let k = 0; k < n; k++) { const x = x0 + R() * (x1 - x0), h = hr[0] + R() * (hr[1] - hr[0]), y0 = R() * 100, vy = 0.6 + R() * 0.7;
      LANS.push({ L, x, y0, vy, h, z: z + (R() - 0.5) * (o.dz || 0), ph: R() * 6, gi: L.put('glowA', x, -999, h * 3.2, { ax: 0.5, ay: 0.5, mode: 1, alpha: 0 }), li: L.put('ln' + ((R() * 8) | 0), x, -999, h, { ax: 0.5, ay: 0.5, mode: 3, flip: R() < 0.5, alpha: 0 }), hot: 0, near: !!o.near }); }
  };
  lanterns(-120, 110, 40, 460, [1.6, 2.4], { fog: 0.08, dz: 40 });
  sea(-62, 24, 0.1, { range: [-110, SEA_END], avoid: GAP });
  { const L = W.layer(-60, { fog: 0.1, cap: 56 }); for (let x = 90; x < 1250; x += 26 + R() * 40) { if (gapK(x) > 0.1) continue; cloud(L, CMID[(R() * CMID.length) | 0], x, SEA + 14 + R() * 70, 7 + R() * 12, { flip: R() < 0.5, drift: 0.08 + R() * 0.1 }); }
    cloud(L, 'cmid1', 938, SEA + 58, 10, { drift: 0.06 }); }   // one sleeping-dog cloud, high over the geese: Moss in the sky
  lanterns(-48, 80, 50, 400, [1.1, 1.5], { fog: 0.04, dz: 18 });
  // ---------------- middle distance: the canyon walls of cloud, the wall, the shower clouds
  const MID = W.layer(-26, { fog: 0.06, cap: 40, page: 4 });
  for (const [x, n, y, h, fl] of [[262, 'cw1', SEA - 4, 32, 0], [318, 'cw2', SEA - 4, 37, 1], [376, 'cw0', SEA - 4, 40, 0], [440, 'cw2', SEA - 4, 36, 1], [545, 'cw2', SEA - 4, 29, 0], [690, 'cw1', SEA - 6, 48, 1], [800, 'cw0', SEA - 4, 31, 0], [1065, 'cw2', SEA - 4, 27, 1]]) cloud(MID, n, x, y, h, { flip: !!fl });
  for (const [x, n, h] of [[290, 'cl1', 30], [352, 'cl0', 34], [415, 'cl2', 28]]) cloud(MID, n, x, 48 + h * 0.92, h, { ay: 1 });   // tops high enough to stay out of the frame under the canyon ceiling
  sea(-22, 15, 0.05, { range: [-60, SEA_END - 10], avoid: GAP, dy: 1 });
  lanterns(-14, 60, 60, 360, [0.9, 1.25], { fog: 0.01, dz: 10 });
  // ---------------- the airstrip on the plateau below the peak, at dawn
  const zF = -7.5;
  W.toFront();
  { const L = W.layer(-24, { fog: 0.08, cap: 120, page: 6 }); W.scatter(L, ['ap0', 'ap1', 'ap2', 'ap3'], -60, STRIP - 6, [3, 7], [7, 11], (x) => g(x) - 0.3, { sink: 0.03, sway: 0.004, shadow: 0 }); }
  { const L = W.layer(-15, { fog: 0.05, cap: 30, page: 2 }), w = 4.2 * W.F('abank').aspect; for (let x = -60; x < STRIP + 4; x += w * (0.62 + R() * 0.14)) L.put('abank', x, g(x) - 2.2, 4.2, { flip: R() < 0.5, root: 0.2 }); }   // strips overlap: a gap between two showed the sky through the plateau
  { const L = W.layer(-13.5, { fog: 0.04, cap: 80, page: 6 }); W.scatter(L, ['ap0', 'ap1', 'ap2', 'ap3'], -50, STRIP - 12, [6, 13], [6, 9], (x) => g(x) - 0.2, { sink: 0.03, sway: 0.004 }); L.put('pp2', -12, g(-12) - 0.1, 3.1, { contact: 1, gy: g(-12) + 0.04 }); }
  W.mist(-12, -1.5, 5.5, { range: [-60, STRIP + 20], alpha: 0.4, scale: 0.04, speed: 0.012, glow: 0.6 });
  W.groundRidge({ z: zF, fn: g, x0: -60, x1: STRIP + 50, step: 0.3, top: v3('#f4eef2'), bot: v3('#9a9cc8'), gradH: 3.4, gtex: W.tex.snow, ptex: W.tex.spath, gtexS: 0.22, gdark: 0.6, grain: 0.04, ns: 0.11, path: 0.3, spark: 0.5, slopeK: 0, fog: 0 });
  const AS = W.layer(-6, { cap: 60, page: 6 }), ASG = W.layer(-5.9, { cap: 10 });   // glows live on page 1
  AS.put('pp0', -2.5, g(-2.5) - 0.12, 4.6, { contact: 1.05, gy: g(-2.5) + 0.04 });                          // the hangar the plane was kept in
  ASG.put('glowA', -2.2, g(-2.2) + 1.2, 3.4, { ax: 0.5, ay: 0.5, mode: 1, alpha: 0.18 });
  AS.put('pp3', 4.2, g(4.2) - 0.05, 1.0, { contact: 1, gy: g(4.2) + 0.03 });
  AS.put('pp1', 33, g(33) - 0.05, 4.4, { contact: 0.6, gy: g(33) + 0.03, sway: 0.002 });
  AS.put('pp6', 18, g(18) - 0.08, 1.1, { contact: 0.9, gy: g(18) + 0.03 }); AS.put('pp6', 46, g(46) - 0.08, 1.05, { contact: 0.9, gy: g(46) + 0.03, flip: true });
  AS.put('au0', 26, g(26) - 0.1, 1.0, { contact: 0.9, gy: g(26) + 0.03 }); AS.put('pp7', 58, g(58) - 0.05, 1.6, { contact: 0.8, gy: g(58) + 0.03 }); AS.put('pp7', 12, g(12) - 0.05, 1.3, { contact: 0.8, gy: g(12) + 0.03, flip: true });
  for (let x = 14; x < STRIP - 2; x += 13) { AS.put('pp4', x, g(x) - 0.05, 1.15, { contact: 0.7, gy: g(x) + 0.03, dz: 2.6 }); W.light(x, g(x) + 1.05, -3.2, [1, 0.72, 0.4], 0.5, 2.5, 0.08); ASG.put('glowA', x, g(x) + 1.05, 1.2, { ax: 0.5, ay: 0.5, mode: 1, alpha: 0.3, dz: 2.55 }); }   // runway lanterns
  AS.put('pp5', PARK + 2.6, g(PARK + 2.6) - 0.04, 0.42, { contact: 0.8, gy: g(PARK + 2.6) + 0.02, dz: 4.5 });   // the chocks, pulled away
  // ---------------- the home meadow at golden evening
  // between the two flower banks: the meadow itself, the lower (all-grass) part of the 'hill' painting, so on the high approach the
  // eye never looks past the far bank's foot into the bottoms of the farmland strips (r2 critF-4 / critH-1: a dark tiled band
  // with seams at the frame's foot). Drawn before the floor ridge, which covers it once the camera is down at the grass.
  // (no W.R() here: drawing from it would reshuffle every scatter after this one)
  { const im = W.imgs.hill, y0 = Math.round(im.height * 0.36), ph = 330, pw = Math.round(ph * im.width / (im.height - y0));
    W.def('hillLo', pw, ph, (c, w, h) => { c.drawImage(im, 0, y0, im.width, im.height - y0, 0, 0, w, h); c.globalCompositeOperation = 'destination-in'; const gr = c.createLinearGradient(0, 0, 0, h * 0.16); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(0,0,0,1)'); c.fillStyle = gr; c.fillRect(0, 0, w, h); }, 1, 2);
    const L = W.layer(-28.4, { fog: 0.07, cap: 16, page: 2 }), hh = 10, w = hh * W.F('hillLo').aspect;
    for (let x = 1372, k = 0; x < LEN + 90; x += w * (0.58 + 0.1 * abs(sin(k * 2.7))), k++) L.put('hillLo', x, HOME - 0.4, hh, { ay: 1, flip: k % 2 === 1, root: 0 }); }
  W.groundRidge({ z: zF, fn: g, x0: 1360, x1: LEN + 60, step: 0.3, top: v3('#c8d080'), bot: v3('#5a6a3a'), gradH: 3.2, gtex: W.tex.grass, ptex: W.tex.gpath, gtexS: 0.22, gdark: 0.62, grain: 0.05, ns: 0.11, path: 0.32, slopeK: 0, fog: 0 });
  { const L = W.layer(-30, { fog: 0.08, cap: 90, page: 6 }); W.scatter(L, ['mt0', 'mt1', 'mt2', 'mt3'], 1400, LEN + 80, [6, 16], [6, 10], () => HOME + 0.6, { sink: 0.03, sway: 0.004 }); }
  { const L = W.layer(-28, { fog: 0.07, cap: 60, page: 2 }), w = 3.2 * W.F('mbank').aspect; for (let x = 1385; x < LEN + 90; x += w * (0.62 + R() * 0.14)) L.put('mbank', x, HOME - 1.2, 3.2, { flip: R() < 0.5, root: 0.2 }); }
  { const L = W.layer(-12, { fog: 0.03, cap: 60, page: 2 }), w = 3.4 * W.F('mbank').aspect; for (let x = 1372; x < LEN + 60; x += w * (0.62 + R() * 0.14)) L.put('mbank', x, g(x) - 1.6, 3.4, { flip: R() < 0.5, root: 0.2 }); }
  const HM = W.layer(-6.2, { cap: 30, page: 6 });
  const HX = STOP + 11;
  HM.put('house', HX, g(HX) - 0.15, 6.2, { contact: 1.0, gy: g(HX) + 0.04, root: 0.04 });
  const houseL = W.light(HX - 0.6, g(HX) + 1.6, -4.5, [1, 0.7, 0.38], 1.2, 5, 0.05); W.layer(-6.1, { cap: 1 }).put('glowA', HX - 0.4, g(HX) + 1.5, 4.5, { ax: 0.5, ay: 0.5, mode: 1, alpha: 0.16 });
  // the door standing open (the porch repainted with the door swung in and the hall lamp lit), over the cottage at its own place;
  // DOOR: the threshold (x, feet y) and the depth the three walk in at (just in front of the cottage, so they keep to the painting)
  const HWd = 6.2 * W.F('house').aspect, HB = g(HX) - 0.15, DU = HOMEART.hdoor.uv;
  const HDL = W.layer(-6.2, { cap: 1, dynamic: true, page: 7 });
  const iDoor = HDL.put('hdoor', HX - HWd / 2 + DU[0] * HWd, HB + (1 - DU[3]) * 6.2, (DU[3] - DU[1]) * 6.2, { ax: 0, ay: 0, alpha: 0, root: 0 });
  const DOOR = { x: HX - HWd / 2 + (DU[0] + DU[2]) / 2 * HWd, y: HB + (1 - DU[3]) * 6.2 + 0.12, z: -6.15, h: (DU[3] - DU[1]) * 6.2 };
  const DGL = W.layer(-6.12, { cap: 1, dynamic: true }); const iDG = DGL.put('glowA', DOOR.x, DOOR.y + DOOR.h * 0.42, 1.9, { ax: 0.5, ay: 0.5, mode: 1, alpha: 0 });
  const doorL = W.light(DOOR.x, DOOR.y + 1, -5.4, [1, 0.68, 0.34], 0, 4.5, 0.06);
  HM.put('hm0', HX + 12, g(HX + 12) - 0.1, 5.6, { contact: 0.8, gy: g(HX + 12) + 0.04, leaf: 0.4 });
  HM.put('hm5', 1492, g(1492) - 0.08, 3.4, { contact: 1, gy: g(1492) + 0.04 });   // the little plane shed
  // the home windsock on its pole (the pole-less painted sock, hm3, lay in the grass like a giant carrot); the pole's snowy foot
  // is faded out and hidden by a clump of meadow flowers
  HM.put('pp1', 1484, g(1484) - 0.3, 4.6, { contact: 0.5, gy: g(1484) + 0.03, sway: 0.002, root: 0.14 });
  HM.put('hm6', 1484.1, g(1484.1) - 0.08, 0.9, { contact: 0.6, gy: g(1484.1) + 0.03 });
  HM.put('hm1', HX + 5.5, g(HX + 5.5) - 0.06, 1.3, { contact: 0.8, gy: g(HX + 5.5) + 0.03, dz: 1.2 }); HM.put('hm2', HX - 5, g(HX - 5) - 0.05, 1.35, { contact: 0.6, gy: g(HX - 5) + 0.03, dz: 1.4 });
  HM.put('hm4', 1470, g(1470) - 0.05, 1.1, { contact: 1, gy: g(1470) + 0.03 }); HM.put('hm4', 1440, g(1440) - 0.05, 1.05, { contact: 1, gy: g(1440) + 0.03, flip: true });
  W.mist(-5.5, -1, 3.5, { fn: g, range: [1300, LEN + 60], alpha: 0.18, scale: 0.05, speed: 0.04, glow: 0.8 });
  W.particles({ n: 30, kind: 1, follow: false, x0: HX + 1.95, box: [0.5, 5, 0.2], y0: g(HX) + 5.3, z0: -6.4, vel: [0.25, 0.45], wob: [0.35, 0, 0.7], size: [0.4, 1.3], col: [0.84, 0.8, 0.78], alpha: 0.26, rise: 1 });   // chimney smoke, from the pots up (the smoke painted on the cottage is taken out: artgen/flight_sea_fix.py no_smoke)
  W.tufts(['mb0', 'mb1', 'mb2', 'mb3', 'mb4'], 1395, LEN + 40, [-5.2, -1.8], 46, [0.5, 0.9], { sway: 0.05, page: 6 });
  // ---------------- the plane's own depth: clouds to fly through, updrafts, the wall, the shower
  const NZ = W.layer(-1.2, { cap: 60, page: 4 });
  // the cumulus canyon: towers from below, overhangs from above, a corridor to thread
  for (const [x, n, h, fl] of [[296, 'cw1', 48, 0], [366, 'cw2', 44, 1], [430, 'cw1', 46, 1]]) cloud(NZ, n, x, SEA - 6, h, { flip: !!fl, vol: true, rx: 0.38, ry: 0.42 });
  for (const [x, n, h] of [[270, 'cl0', 34], [334, 'cl2', 38], [400, 'cl1', 36]]) cloud(NZ, n, x, 31 + h * 0.92, h, { ay: 1, vol: true, rx: 0.42, ry: 0.38, vy: -0.05 });
  // one big cloud right across the way: in, whiteout, and out into the sun
  cloud(NZ, 'cw1', 506, SEA - 8, 96, { vol: true, rx: 0.4, ry: 0.45 });
  // updrafts: shimmering columns of warm light, and the cloud wall they lift you over
  const UPL = W.layer(-2.2, { cap: 12 }); W.def('beamW', 96, 384, (c, w, h) => { PT.beam(c, w, h, '#ffd27a'); c.globalCompositeOperation = 'destination-in'; const f = c.createLinearGradient(0, 0, 0, h); f.addColorStop(0, 'rgba(0,0,0,0)'); f.addColorStop(0.3, 'rgba(0,0,0,0.75)'); f.addColorStop(0.45, 'rgba(0,0,0,1)'); c.fillStyle = f; c.fillRect(0, 0, w, h); c.globalCompositeOperation = 'source-over'; });   // the columns rise out of the cloud sea and thin away at the top: their cut top was a hard line across the sky (r7 adv11-2)
  for (const [x, w] of UPS) { UPL.put('beamW', x, SEA - 4, 96, { w: w * 4.2, ay: 0, mode: 4, alpha: 0.42, phase: x }); UPL.put('beamW', x + 0.6, SEA - 4, 84, { w: w * 2, ay: 0, mode: 4, alpha: 0.34, phase: x * 1.7 }); UPL.put('beamW', x - 0.4, SEA - 4, 70, { w: w * 0.9, ay: 0, mode: 4, alpha: 0.3, phase: x * 2.3 }); }
  for (const [x] of UPS) W.particles({ n: 60, kind: 0, follow: false, x0: x, box: [6, 96, 3], y0: SEA - 4, z0: -2, vel: [0.1, 3.2], wob: [0.4, 0, 1.2], size: [0.1, 0.24], col: [1, 0.86, 0.5], alpha: 0.75, rise: 1 });
  cloud(NZ, 'wall', 728, SEA - 10, 100, { vol: true, rx: 0.4, ry: 0.46, vy: 0.02 });
  // a few loose clouds along the way, some right in the path
  const NZ1 = W.layer(-1.1, { cap: 12 });
  for (const [x, y, n, h] of [[160, 22, 'cmid0', 9], [228, 8, 'cmid5', 7], [585, 40, 'cmid4', 8], [905, 42, 'cmid3', 9], [1210, 30, 'cmid4', 10], [1330, 16, 'cmid5', 7]]) cloud(NZ1, n, x, y, h, { ay: 0.5, vol: true, rx: 0.42, ry: 0.38 });
  // the sun shower: two rain clouds, veils of lit rain beneath them
  const RN = W.layer(-3.2, { cap: 12, page: 5 });
  for (const [x, w] of [[968, 14], [995, 16], [1022, 13], [1046, 15]]) RN.put('rain' + ((R() * 4) | 0), x, 33, 56, { w, ay: 1, mode: 4, alpha: 0.2, bright: 0.9, phase: x });
  cloud(NZ, 'sh1', 982, 30.5, 16, { ay: 0.12, vol: true, rx: 0.44, ry: 0.36, vy: 0.08 }); cloud(NZ, 'sh2', 1036, 33, 15, { ay: 0.12, vol: true, rx: 0.44, ry: 0.36, vy: 0.08 });
  const rain = W.particles({ n: 300, kind: 1, box: [60, 34, 16], y0: -10, z0: -4, vel: [-2, -16], wob: [0.05, 0, 1], size: [0.025, 0.05], col: [0.95, 0.97, 1], alpha: 0 });
  // ---------------- the geese, flying their V across the afternoon
  const GL = W.layer(-0.6, { cap: 12, dynamic: true });
  const GEESE = [];
  for (let i = 0; i < 9; i++) { const arm = i === 0 ? 0 : i % 2 ? 1 : -1, r = Math.ceil(i / 2); GEESE.push({ dx: -r * 2.0, dy: -r * 0.55 + (arm < 0 ? 0.25 : 0), z: arm * r * 0.5 - 0.6, ph: R() * 8, i: GL.put('gs0', 0, -999, 1.15, { ax: 0.5, ay: 0.5, alpha: 0 }) }); }
  const GS = { x: 0, y: 34, on: false, done: false, joinT: 0, peel: 0, honkT: 2, greeted: false };
  const slot = () => [GS.x - 4 * 2.0 - 5.6, GS.y - 4 * 0.55 - 0.6];
  // offered only while the geese are in the frame, the prompt just under them (at GS.y + 3 it was pinned to the top edge, often
  // with the geese out of sight above, and sat under the sound button)
  const geeseSeen = () => { const p = W.gfx.project(GS.x - 4, GS.y - 1, -0.6); return p[0] > 0.04 && p[0] < 0.96 && p[1] > 0.12 && p[1] < 0.95; };
  // (just above the lead goose, clear of the V that trails down behind it; under the whole V when that would be off the top: r2 critH-23)
  const helloY = () => (W.gfx.project(GS.x - 3, GS.y + 1.5, -0.6)[1] < 0.9 ? GS.y + 1.3 : GS.y - 4.6);
  const hello = W.interact({ x: () => GS.x - 3, r: 22, hint: 'Moss says hello', y: GS.y + 1.3, z: -0.6, when: () => { hello.y = helloY(); return GS.on && !GS.done && GS.peel === 0 && geeseSeen(); }, once: false, again: 2.5, onAct: (S) => { FLIGHT.act(S, W); } });
  // ---------------- the plane
  // Grandpa, waiting on the path by the cottage (drawn before the plane and the two on foot: they pass in front of him)
  const GPL = W.layer(-0.02, { cap: 2, dynamic: true, page: 7 });
  const iGS = GPL.put('shadow', GX, g(GX) + 0.02, 0.2, { w: 1.0, ay: 0.5, mode: 3, alpha: 0.5 }), iGP = GPL.put('gp0', GX, g(GX), 1.78, { ax: 0.5, ay: 0 });
  const PLs = W.layer(0, { cap: 4, dynamic: true, page: 6 }); const SH = PLs.put('shadow', 0, -999, 0.5, { w: 6, ay: 0.5, mode: 3, alpha: 0 });
  const SHW = PLs.put('shadow', 0, -999, 0.17, { w: 1.1, ay: 0.5, mode: 3, alpha: 0 }), SHT = PLs.put('shadow', 0, -999, 0.12, { w: 0.6, ay: 0.5, mode: 3, alpha: 0 });   // tight contact under the wheels
  const PL = W.layer(0.05, { cap: 12, dynamic: true, page: 3 });
  const iPlane = PL.put('plane', 0, 0, PH, { ax: 0.5, ay: 0.5 });
  const iMoss = PL.put('cm1', 0, 0, 0.6, { ax: 0.5, ay: 0 }), iCamp = PL.put('cc0', 0, 0, 0.6, { ax: 0.5, ay: 0 });
  const iFront = PL.put('planeF', 0, 0, PH, { ax: 0.5, ay: 0.5 });
  const iBand = PL.put('bt4', 0, 0, 0.24, { ax: 1, ay: 0.5 }), iScarf = PL.put('bt0', 0, 0, 0.3, { ax: 1, ay: 0.5 });
  const iVar = PL.put('planeB', 0, 0, PH * 1.1, { ax: 0.5, ay: 0.5, alpha: 0 });
  const iProp = PL.put('prop0', 0, 0, 2.3, { ax: 0.5, ay: 0.5, mode: 3, alpha: 0 });
  const iClimb = PL.put('cx1', 0, -999, 1, { ax: 0.5, ay: 0, alpha: 0 });   // climbing out: over the near side of the plane
  // the camper and Moss on foot (the world's own 3D or painted pair), used only for the homecoming: hidden until then
  W.actors();
  const hideWalkers = () => { for (const b of [W.camperS, W.dogBack, W.dogFront]) b.look(0, 0); W.shadows.s.look(0, 0); W.shadows.s.look(1, 0); };
  hideWalkers();
  W.puffs(['bt7', 'bt8'], 150);
  lanterns(3, 16, 80, 330, [0.7, 0.9], { dz: 3 });   // a few drifting right past the wings
  // painted cloud scraps streaming past the lens: thick inside a cloud, a few at speed
  const FG = W.layer(7, { cap: 24, dynamic: true });
  const WISP = []; for (let k = 0; k < 24; k++) WISP.push({ i: FG.put('cs' + (k % 12), 0, -999, 2, { ax: 0.5, ay: 0.5, alpha: 0 }), x: 0, y: 0, z: 0, a: 0, k, live: false });
  W.particles({ n: 26, kind: 1, box: [60, 20, 6], y0: -2, z0: 5, vel: [0.3, 0.05], wob: [0.6, 0.4, 0.3], size: [0.4, 1.2], col: [1, 0.96, 0.9], alpha: 0.06, tw: 0.6, twAmt: 0.6, seed: 9 });   // soft bokeh motes in the light
  // foreground clouds near the lens (thin out over the plane)
  { const L = W.layer(10, { cap: 8, page: 4 }); for (const [x, y, n, h] of [[300, -2, 'cw0', 30], [690, 0, 'cw3', 34]]) cloud(L, n, x, y, h, { alpha: 0.92, bright: 1.04, root: 0 }); }   // root 0: right before the lens the shader's noisy foot fade showed as a tiled dither (r8 adv13-1); the paint's own base melts instead (artgen/flight_fg_base_fix.py)
  { const L = W.layer(10.2, { cap: 8 }); for (const [x, y, n, h] of [[372, 36, 'cmid4', 14], [1004, 38, 'cmid0', 10]]) cloud(L, n, x, y, h, { alpha: 0.9, ay: 0.5, bright: 1.05, root: 0 }); }
  const WO = W.keep(new Whiteout(W.tex.inside)); W.tex.inside.wrapS = W.tex.inside.wrapT = THREE.RepeatWrapping; W.add(WO.mesh);
  // ---------------- what happens along the way
  const lanternLights = [W.light(0, -999, 0, [1, 0.7, 0.36], 0, 4, 0.12), W.light(0, -999, 0, [1, 0.7, 0.36], 0, 4, 0.12)];
  W.interact({ x: PARK, r: 4, hint: 'start the engine', y: 5.1, z: 0, when: (S) => S.fl && !S.fl.engine, onAct: (S) => startEngine(S, W, S.fl) });   // above the upper wing (at 3.4 it lay across the crew)
  let woPrev = 0;
  // ---------------- the homecoming (owner r10): the plane stops by the cottage, Grandpa waves; Moss leaps out and runs to him, the
  // camper climbs out (painted poses) and walks over (the player's own walk, or on its own after a moment), the hug, Grandpa makes
  // a fuss of Moss, and the three go in at the door together; then the last lines and the end card. About 20 s with no waiting.
  const SD = 0.84;   // drawn a little smaller at the door than on the path: the cottage's painted door is small for its size
  const walkKey = (C) => { const k = C.keys, p = C.ptr; return (k.ArrowRight || k.KeyD || (p && (p.moved || performance.now() - p.t > 140))) ? 1 : 0; };
  const setG = (name, x, y, z, flip = false, a = 1, k = 1) => {
    const f = W.F(name), m = HOMEART[name], h = m.h * k, w = h * f.aspect;
    GPL.s.set(iGP, f, x, y, z, h, { ax: flip ? 1 - m.fx : m.fx, ay: 0, flip, alpha: a, root: 0.02 });
    GPL.s.move(iGS, x, y + 0.02, z - 0.01); GPL.s.size(iGS, Math.min(w, 1.3 * k) * 0.95, 0.2 * k); GPL.s.look(iGS, 0.5 * a);
  };
  const placeWalkers = (H) => {
    const c = W.camper, d = W.dog, cm = W.is3D ? 3 : 0;
    if (c.setWorld) { c.setWorld(H.cx, H.cy, H.cz, H.cf); d.setWorld(H.dx, H.dy, H.dz, H.df); }
    W.camperS.set(0, c.frame, H.cx, H.cy, H.cz, c.hM * H.cs, { ay: c.ay, flip: H.cf < 0, mode: cm, alpha: H.ca });
    const back = H.dz < H.cz;
    W.dogBack.set(0, d.frame, H.dx, H.dy, H.dz, d.hM * H.ds, { ay: d.ay, flip: H.df < 0, alpha: back ? H.da : 0, mode: cm });
    W.dogFront.set(0, d.frame, H.dx, H.dy, H.dz, d.hM * H.ds, { ay: d.ay, flip: H.df < 0, alpha: back ? 0 : H.da, mode: cm });
    const sh = W.shadows.s, dg = H.dGround !== undefined ? H.dGround : H.dy;
    sh.move(0, H.cx, H.cy, H.cz); sh.size(0, 1.2 * H.cs, 0.3 * H.cs); sh.look(0, 0.8 * H.ca);
    sh.move(1, H.dx, dg, H.dz); sh.size(1, 1.0 * H.ds, 0.22 * H.ds); sh.look(1, 0.7 * H.da * clamp(1 - (H.dy - dg) / 1.2, 0, 1));
  };
  // a walk from the path to the door: p 0..1 along it, at depth (y, z and the drawn size follow); faded out over the threshold
  const toDoor = (x0, y0, z0, p, dx = 0) => [lerp(x0, DOOR.x + dx, p), lerp(y0, DOOR.y, p), lerp(z0, DOOR.z, p), lerp(1, SD, p), 1 - sstep(0.9, 1, p)];
  const doorLen = (x0, z0) => Math.hypot(DOOR.x - x0, (DOOR.z - z0) * 0.55);   // (depth counts for less: it barely moves on the screen)
  W.interact({ x: () => GX, r: 2.4, hint: 'hug Grandpa', y: g(GX) + 2.5, z: 0, once: false, again: 1,
    when: (S) => { const H = S.fl && S.fl.hc; return !!H && H.ph === 'walk' && H.out && !H.hugReq; },
    onAct: (S) => { const H = S.fl.hc; H.hugReq = true; H.auto = true; } });
  function homeStart(S) {
    const F = S.fl, pm = pt(F, SEAT_M);
    F.lookT = 0;
    F.hc = { t: 0, ph: 'stop', pt: 0, cx: F.x, cy: g(F.x), cz: 0.12, cf: 1, ca: 0, cv: 0, cs: 1, out: false, cpose: null, kx: 0, ky: 0, kneel: 0, look: undefined,
      dx: pm[0], dy: pm[1], dz: 0.45, df: 1, da: 0, dv: 0, ds: 1, dst: 'in', dT: 0, mossOut: false, dsit: false, dwag: 0.8,
      gpose: null, auto: false, idle: 0, arrT: 0, hugReq: false, door: 0, pc: 0, pg: 0, pd: 0, gstep: 0, said: false,
      cam: { x: STOP + 4, y: g(STOP + 4) + 1.4, z: 0.86, span: 13.5 } };
  }
  function homeStep(S, dt, C) {
    const F = S.fl, H = F.hc; if (!H) return;
    H.t += dt; H.pt += dt;
    const c = W.camper, d = W.dog, go = (ph) => { H.ph = ph; H.pt = 0; };
    const din = { dt, speed: 0, face: H.df, sit: false, wag: H.dwag, alert: false, pant: false };
    let cSpeed;try{__nexoraSrc.reg('speed',function(){return cSpeed;},function(v){cSpeed=/*nexora*/v;},'cSpeed');}catch(e){}cSpeed=/*nexora*/0, want = 0;
    if (H.ph === 'walk' || H.ph === 'in') {
      want = walkKey(C) || (H.auto ? 1 : 0);
      if (want || H.cv > 0.3) H.idle = 0; else H.idle += dt;
      if (!H.auto && H.idle > 2.4) H.auto = true;   // nothing pressed for a moment: carry on gently
    }
    // ---- the camper
    if (H.ph === 'stop') { if (H.pt > 1.1) go('climb'); }
    else if (H.ph === 'climb') {
      const sc = pt(F, SEAT_C), t = H.pt, rimY = sc[1] + 0.02;
      if (t > 0.5 && t < 1.15) H.cpose = 'cx0';                                                   // up out of the seat, one knee over the rim
      else if (t >= 1.15 && t < 1.7) { H.cpose = 'cx1'; H.kx = sc[0] + 0.25; H.ky = rimY - 0.62; }   // sitting on the rim, legs over the side
      else if (t >= 1.7 && t < 2.12) { H.cpose = 'cx2'; const u = (t - 1.7) / 0.42; H.kx = lerp(sc[0] + 0.3, LANDX, u); H.ky = lerp(rimY - 0.5, g(LANDX), u) + 0.45 * sin(Math.PI * u) - 0.1 * u; }
      else if (t >= 2.12 && t < 2.4) { H.cpose = 'cx3'; H.kx = LANDX; H.ky = g(LANDX); }
      else if (t >= 2.4) {
        H.cpose = null; H.out = true; H.ca = 1; H.cx = LANDX; H.cy = g(LANDX); H.kneel = 0.2; c.kneel = Math.max(c.kneel || 0, 0.8);   // up from the landing crouch
        go('walk'); C.hint(C.touch ? 'hold the screen to walk to Grandpa' : '→  walk to Grandpa', 4.5);
      }
      if (t > 1.0 && t < 1.04) audio.footstep('wood');
      if (t > 2.12 && t < 2.16) audio.footstep('grass');
    } else if (H.ph === 'walk') {
      if (H.hugReq) want = 1;
      H.cv = lerp(H.cv, want * 1.9, ease(dt, want ? 7 : 5));
      H.cx = Math.min(HUGX, H.cx + H.cv * dt); H.cy = g(H.cx); cSpeed=(window.__nexoraSpeedMul?__nexoraSpeedMul(H.cv):(H.cv));
      if (H.cx >= HUGX - 1e-3) { H.cv = 0; H.arrT += dt; if (H.hugReq || H.arrT > 2.6) { go('hug'); H.ca = 0; const hi = document.getElementById('hint'); if (hi) hi.style.opacity = 0; } }
    } else if (H.ph === 'hug') {
      if (!H.said && H.pt > 0.5) { H.said = true; H.sayT = 0; C.say('“There you are,” Grandpa laughed. “Right on time.”', 6); }
      if (H.pt > 3.8) { go('pet'); H.ca = 1; audio.pant(); }
    } else if (H.ph === 'pet') {
      H.look = H.dx - H.cx;
      if (H.pt > 2.9) { go('in'); H.auto = false; H.idle = 0; H.look = undefined; C.hint(C.touch ? 'hold the screen to go inside' : '→  go inside', 4.5);
        H.c0 = [H.cx, H.cy, H.cz]; H.g0 = [H.gx0 = GX, g(GX), 0]; H.d0 = [H.dx, H.dy, H.dz]; }
    } else if (H.ph === 'in') {
      if (H.cv > 0.25 && !H.inHid) { H.inHid = true; const hi = document.getElementById('hint'); if (hi) hi.style.opacity = 0; }   // the hint goes once they are on their way
      H.door = Math.min(1, H.door + dt / 0.7);
      const Lc = doorLen(H.c0[0], H.c0[2]), Lg = doorLen(H.g0[0], H.g0[2]);
      H.cv = lerp(H.cv, want * 1.7, ease(dt, want ? 6 : 5));
      H.pc = Math.min(1, H.pc + H.cv * dt / Lc); cSpeed=(window.__nexoraSpeedMul?__nexoraSpeedMul(H.cv * 0.8):(H.cv * 0.8));
      const q = toDoor(H.c0[0], H.c0[1], H.c0[2], H.pc, -0.15); [H.cx, H.cy, H.cz, H.cs, H.ca] = q;
      // Grandpa walks in just ahead, at the camper's pace (and waits with them)
      const gT = H.pc > 0.01 || H.pg > 0 ? Math.min(1, H.pc + 0.3) : 0, pg0 = H.pg;
      H.pg = Math.min(gT, H.pg + 1.6 * dt / Lg); H.gstep += (H.pg - pg0) * Lg;
      if (H.pc >= 1 && H.pg >= 1 && H.pd >= 1) { go('shut'); H.cv = 0; }
    } else if (H.ph === 'shut') {
      if (H.pt > 0.5) H.door = Math.max(0, H.door - dt / 0.6);
      if (H.pt > 1.7) {
        go('end'); S.ending = 1; S.endT = 0;
        C.finale([['Moss, we’re home.', 5, 600], ['Grandpa’s map has one more pencil line on it now. I drew it myself.', 8, 5200]], { fadeC: [0.3, 0.16, 0.12], fadeTo: 0.34 });   // the golden evening stays lit under the card, a warm dusk veil over it so the white lettering reads
      }
    }
    // ---- Moss
    if (H.dst === 'in') {
      if (H.ph === 'climb' && H.pt > 0.55) { const pm = pt(F, SEAT_M); H.dst = 'leap'; H.dT = 0; H.mossOut = true; H.da = 1; H.l0 = [pm[0], pm[1] - 0.05]; H.l1 = [LANDX + 1.2, g(LANDX + 1.2)]; audio.bark(); din.bark = true; }
    } else if (H.dst === 'leap') {
      H.dT += dt; const u = Math.min(1, H.dT / 0.62), y0 = H.dy;
      H.dx = lerp(H.l0[0], H.l1[0], u); H.dy = lerp(H.l0[1], H.l1[1], u) + 0.7 * sin(Math.PI * u); H.dz = lerp(0.1, 0.45, u); H.dGround = g(H.dx);
      din.air = (H.dy - y0) / Math.max(dt, 1e-3); din.speed=(window.__nexoraSpeedMul?__nexoraSpeedMul(2):(2));
      if (u >= 1) { H.dst = 'run'; H.dy = g(H.dx); din.land = true; delete din.air; audio.footstep('grass'); }
    } else if (H.dst === 'run' || H.dst === 'round') {
      const tx = H.dst === 'run' ? GX - 0.74 : GX + 0.95, dir = Math.sign(tx - H.dx), sp = H.dst === 'run' ? 4.2 : 2.3;
      H.dv = lerp(H.dv, sp, ease(dt, 4)); H.dx += dir * H.dv * dt; H.df = dir || H.df; H.dy = g(H.dx); H.dGround = H.dy;
      if (H.dst === 'round') H.dz = lerp(0.45, 0.25, sstep(GX - 0.7, GX + 0.9, H.dx));
      din.speed=(window.__nexoraSpeedMul?__nexoraSpeedMul(H.dv):(H.dv)); din.pant = true; din.face = H.df;
      if ((tx - H.dx) * dir <= 0) { H.dx = tx; H.dv = 0; if (H.dst === 'run') { H.dst = 'greet'; H.dT = 0; } else { H.dst = 'sit'; H.df = -1; } }
    } else if (H.dst === 'greet') {   // up on his hind legs at Grandpa, again and again
      H.dT += dt; din.wag = 1; din.pant = true;
      for (const tj of [0.05, 0.6, 1.15]) if (H.dT - dt < tj && H.dT >= tj) { din.jump = true; if (tj !== 0.6) audio.bark(); }
      if (H.dT > 1.8) H.dst = 'round';
    } else if (H.dst === 'sit') {
      din.sit = H.ph !== 'in'; din.wag = 1; din.face = -1; H.df = -1;
      din.lookAt = H.ph === 'pet' ? -0.6 : H.cx - H.dx;
      if (H.ph === 'pet' && H.pt > 0.3 && H.pt < 2.6) din.stroke = (H.pt * 1.3) % 1;
      if (H.ph === 'in') { H.dst = 'door'; H.d0 = [H.dx, H.dy, H.dz]; H.df = 1; }
    } else if (H.dst === 'door') {   // first in at the door, on his own
      const Ld = doorLen(H.d0[0], H.d0[2]); H.dv = lerp(H.dv, 2.6, ease(dt, 3)); H.pd = Math.min(1, H.pd + H.dv * dt / Ld);
      const q = toDoor(H.d0[0], H.d0[1], H.d0[2], H.pd, 0.15); [H.dx, H.dy, H.dz, H.ds, H.da] = q; H.dGround = H.dy;
      din.speed=(window.__nexoraSpeedMul?__nexoraSpeedMul(H.dv * 0.8):(H.dv * 0.8)); din.face = 1; din.wag = 1;
    }
    // the line said at the hug fades after a while (a caption here only goes when the plane has flown on 60 m: it would stay up)
    if (H.sayT !== undefined && (H.sayT += dt) > 6.5 && H.ph !== 'end') { const el = document.getElementById('story'); if (el && el.style.opacity !== '0') el.style.opacity = 0; S.storyT = -99; H.sayT = undefined; }
    if (F.barkT > 0.6 && H.mossOut) { din.bark = true; F.barkT = 0.59; }   // space with nothing to touch: Moss barks, out here too
    // ---- Grandpa
    const T = S.t;
    if (H.ph === 'hug') setG(H.pt < 2.5 ? 'gh1' : 'gh0', (HUGX + GX) / 2, g(GX), 0);
    else if (H.ph === 'pet') setG('gp4', GX + 0.05, g(GX), 0, true);
    else if (H.ph === 'in' || H.ph === 'shut' || H.ph === 'end') {
      const q = toDoor(H.g0[0], H.g0[1], H.g0[2], H.pg, 0.1), moving = H.pg > 0 && H.pg < 1 && H.pg - (H.pgL || 0) > 1e-5; H.pgL = H.pg;
      const fr = moving ? (Math.floor(H.gstep / 0.42) % 2 ? 'gp6' : 'gp5') : 'gp5';
      setG(fr, q[0], q[1] + (moving ? 0.025 * abs(sin(H.gstep * 7.5)) : 0), q[2], false, q[4], q[3]);
    } else {
      const greet = H.dst === 'greet' || (H.ph === 'walk' && H.cx > GX - 3.4);
      setG(greet ? 'gp3' : (Math.floor(T * 2.6) % 2 ? 'gp1' : 'gp2'), GX, g(GX), 0);
    }
    // ---- the door
    { const k = H.door * H.door * (3 - 2 * H.door); HDL.s.look(iDoor, k); DGL.s.look(iDG, 0.1 * k); doorL.i = 0.4 * k + (H.ph === 'end' || H.ph === 'shut' ? 0.12 * (1 - k) : 0);
      // the cottage's lamp light (in front of its wall) would burn out the three as they pass right by it: it eases down while they go in
      H.lampK = lerp(H.lampK === undefined ? 1 : H.lampK, H.ph === 'in' || H.ph === 'shut' ? 0.4 : 1, ease(1 / 30, 1.5)); houseL.i = 1.2 * H.lampK; }
    // ---- the two on foot
    if (H.out) {
      H.kneel = Math.max(0, H.kneel - dt);
      if (H.ph === 'hug') cSpeed=(window.__nexoraSpeedMul?__nexoraSpeedMul(0):(0));
      c.update({ dt, speed: Math.abs(cSpeed), face: H.cf, sit: false, kneel: H.kneel > 0, lantern: false, lookAt: H.look, reach: 0 });
      if (c.stepped && Math.abs(cSpeed) > 0.05) audio.footstep('grass');
    }
    if (H.mossOut) d.update(din);
    if (H.out || H.mossOut) placeWalkers(H); else hideWalkers();
    // ---- the frame: the plane and Grandpa while they climb out, the two of them walking over, close for the hug, then the door
    const cm = H.cam, gy = g(GX);
    if (H.ph === 'stop' || H.ph === 'climb') Object.assign(cm, { x: (STOP - 1.5 + GX + 0.7) / 2, y: gy + 1.4, z: 0.84, span: GX + 0.7 - (STOP - 1.5) + 0.4 });   // from the cockpit to Grandpa
    else if (H.ph === 'walk') Object.assign(cm, { x: (H.cx + GX) / 2 + 0.3, y: gy + 1.2, z: 0.74, span: GX - H.cx + 3.2 });
    else if (H.ph === 'hug' || H.ph === 'pet') Object.assign(cm, { x: GX - 0.15, y: gy + 1.1, z: 0.64, span: 3.8 });
    else Object.assign(cm, { x: (HUGX + DOOR.x) / 2 + 0.2, y: gy + 1.6, z: 0.9, span: DOOR.x - HUGX + 2.6 });
  }
  // before the homecoming: Grandpa waits by the cottage and waves as the plane comes in to land
  function grandpaWait(S, F) {
    const wave = F.mode === 'land' || (F.mode === 'air' && F.x > 1420);
    setG(wave ? (Math.floor(S.t * 2.6) % 2 ? 'gp1' : 'gp2') : 'gp0', GX, g(GX), 0);
    GPL.s.look(iGP, F.x > 1300 ? 1 : 0); GPL.s.look(iGS, F.x > 1300 ? 0.5 : 0);
    HDL.s.look(iDoor, 0); DGL.s.look(iDG, 0); doorL.i = 0; houseL.i = 1.2;
    hideWalkers();
  }
  W.fx = {
    cloudAt(x, y) {
      let d = 0;
      for (const v of VOL) { const dx = (x - v.x) / v.rx, dy = (y - v.y) / v.ry; if (abs(dx) > 1.3 || abs(dy) > 1.3) continue; d = Math.max(d, sstep(1.05, 0.55, Math.hypot(dx, dy))); }
      if (x > STRIP + 20 && x < SEA_END - 8) d = Math.max(d, sstep(SEA + 13, SEA + 7, y) * (1 - gapK(x)));   // dipping into the cloud sea
      return d;
    },
    engineStart(S) { const p = pt(S.fl, EXH); W.puff(p[0], p[1], { n: 6, size: 0.4, grow: 2.2, up: 0.5, vx: -1.2, spread: 0.6, life: 1.6, alpha: 0.5, grav: 0.1, z: 0.3, name: 'bt7' }); S.fl.barkT = 0.6; audio.bark(); },
    takeoff(S) { S.fl.lookT = 3.5; },
    burst(S) { for (const w of WISP) if (w.live) w.a = Math.min(w.a, 0.6); },
    touchdown(S) { const p = pt(S.fl, WHEEL); W.puff(p[0], p[1], { n: 8, size: 0.35, grow: 1.6, up: 0.6, vx: -2, spread: 1.2, life: 1.1, alpha: 0.4, grav: -0.4, z: 0.6, name: 'bt8' }); S.fl.laughT = 3; },
    home(S) { homeStart(S); },   // the finale comes at the end of the homecoming (homeStep)
    homeStep,
    onBark(S) {
      const F = S.fl;
      if (GS.on && !GS.done && abs(F.x - GS.x) < 30) { setTimeout(() => SFX.honk(0.06), 350); setTimeout(() => SFX.honk(0.04), 800); GS.flap = 1.2; }
    },
    draw(S, dt, u) {
      const F = S.fl, T = S.t, s = PL.s;
      // the plane: pitch, a little roll of the wings shown as bob, the propeller, the crew
      const rot = F.rot, c = cos(rot), sn = sin(rot), at = (uv) => { const ox = (uv[0] - 0.5) * PW, oy = (0.5 - uv[1]) * PH; return [F.x + ox * c - oy * sn, F.y + ox * sn + oy * c]; };
      // a painted bank from above when diving into the gap
      // the switch is an on/off decision (with some hysteresis) and a quick swap: following the pitch smoothly kept both
      // paintings half-visible for about a second, two planes on top of each other
      const pr = rot - ROT0, gk0 = gapK(F.x);
      F.bankOn = F.mode === 'air' && (F.bankOn ? pr < -0.15 && gk0 > 0.3 : pr < -0.24 && gk0 > 0.5);
      F.varK = lerp(F.varK, F.bankOn ? 1 : 0, ease(dt, 9)); const vk = F.varK < 0.02 ? 0 : F.varK > 0.98 ? 1 : F.varK;
      const vb = 1 - sstep(0.5, 0.95, vk), va = sstep(0.02, 0.5, vk);   // the bank comes in solid first, then the side view goes: never a see-through plane
      s.move(iPlane, F.x, F.y, 0.05); s.rot(iPlane, rot); s.look(iPlane, vb);
      s.move(iFront, F.x, F.y, 0.05); s.rot(iFront, rot); s.look(iFront, vb);
      s.move(iVar, F.x + 0.2, F.y - 0.2, 0.05); s.rot(iVar, rot - ROT0 + 0.06); s.look(iVar, va);
      // crew poses
      const air = F.mode === 'air';
      let cp = 'cc0', mp = air ? 'cm0' : 'cm1';
      if (F.lookT > 0 && F.mode !== 'home') cp = 'cc1';
      if (F.mode === 'home') cp = F.hc && F.hc.t > 0.7 ? 'cc1' : 'cc2';
      if (F.laughT > 0 || F.boost > 0.3 || F.burst > 0.3) cp = 'cc2';
      if (gapK(F.x) > 0.5 || (LANSK > 0.5 && F.x < 300)) { cp = F.laughT > 0 ? cp : 'cc3'; mp = 'cm5'; }
      if (GS.on && !GS.done && abs(F.x - GS.x) < 30) mp = 'cm1';
      if (F.barkT > 0) mp = F.barkT > 0.35 ? 'cm2' : 'cm4';
      if (F.mode === 'home' && F.hc) mp = F.hc.t < 0.3 ? 'cm1' : (Math.floor(F.hc.t * 3.2) % 2 ? 'cm2' : 'cm4');   // Moss has seen Grandpa
      if (mp === 'cm0' && air) mp = 'me' + [0, 1, 2, 1][Math.floor(T * (5 + 4 * clamp((F.vx - 9) / 6, 0, 1)) + 0.5) % 4];
      const crew = (i, nm, seat, h) => { const f = W.F(nm), p = at(seat), bob = sin(T * 7.3 + i) * 0.012 * (air ? 1 : 0.2); s.frame(i, f); s.size(i, h * f.aspect, h); s.move(i, p[0], p[1] + bob, 0.05); s.rot(i, rot - ROT0 + sin(T * 5.1 + i) * 0.015 * (air ? 1 : 0)); s.look(i, vb); };
      crew(iCamp, cp, SEAT_C, cp === 'cc0' || cp === 'cc1' ? 0.78 : 0.9);
      crew(iMoss, mp, SEAT_M, 0.74);
      { const hc = F.hc;   // the homecoming: out of the cockpit (cx0 stands up in the camper's seat; the rest are over the near side)
        if (!hc) grandpaWait(S, F);
        if (hc && hc.mossOut) s.look(iMoss, 0);
        if (hc && hc.cpose === 'cx0') { const f = W.F('cx0'), p = at(SEAT_C), h = HOMEART.cx0.h; s.frame(iCamp, f); s.size(iCamp, h * f.aspect, h); s.move(iCamp, p[0] + 0.05, p[1] - 0.62, 0.05); s.rot(iCamp, 0); s.look(iCamp, 1); }
        else if (hc && (hc.cpose || hc.out)) s.look(iCamp, 0);
        if (hc && hc.cpose && hc.cpose !== 'cx0') { const f = W.F(hc.cpose), m = HOMEART[hc.cpose]; s.frame(iClimb, f); s.size(iClimb, m.h * f.aspect, m.h); s.move(iClimb, hc.kx, hc.ky, 0.25); s.rot(iClimb, 0); s.look(iClimb, 1); }
        else s.look(iClimb, 0); }
      // scarf and bandana: flutter paintings, swapped quickly in the wind, flat out at speed
      const wind = air ? 1 : clamp(F.vx / 9, 0, 1) * 0.8 + 0.15;
      { const fi = Math.floor(T * (6 + 6 * wind)) % 4, f = W.F('bt' + fi), p = at(NECK_C), h = 0.34 * (0.7 + 0.3 * wind); s.frame(iScarf, f); s.size(iScarf, h * f.aspect * (0.6 + 1.0 * wind), h); s.move(iScarf, p[0], p[1], 0.06); s.rot(iScarf, rot - ROT0 * 0.5 - (1 - wind) * 0.9 + sin(T * 9) * 0.06); s.look(iScarf, vb * sstep(0.3, 0.55, wind)); }
      { const fi = 4 + Math.floor(T * (7 + 6 * wind) + 1.3) % 3, f = W.F('bt' + fi), p = at(NECK_M), h = 0.27; s.frame(iBand, f); s.size(iBand, h * f.aspect * (0.6 + 0.6 * wind), h); s.move(iBand, p[0], p[1], 0.06); s.rot(iBand, rot - ROT0 * 0.5 - (1 - wind) * 1.1 + sin(T * 11) * 0.08); s.look(iBand, vb * sstep(0.2, 0.45, wind)); }
      // the propeller: a painted blur, a different painting every frame
      { const p = at(PROP), f = W.F('prop' + (Math.floor(T * 60) % 4)); s.frame(iProp, f, (Math.floor(T * 37) % 2) === 1); s.size(iProp, 2.45 * f.aspect * 1.2, 2.45); s.move(iProp, p[0], p[1], 0.08); s.rot(iProp, rot - ROT0); s.look(iProp, sstep(0.05, 0.6, F.rpm) * (0.86 + 0.1 * sin(T * 31)) * vb, 1.12); }
      // shadow on the ground at the airstrip and the meadow
      { const gy = g(F.x), hgt = F.y - WH - gy, k = (F.x < STRIP + 30 || F.x > 1380) ? clamp(1 - hgt / 9, 0, 1) : 0; PLs.s.move(SH, F.x + 0.7, gy + 0.02, -0.4); PLs.s.size(SH, 6.4 * (1 + hgt * 0.04), 0.7); PLs.s.look(SH, 0.55 * k);
        for (const [i, uv, a] of [[SHW, WHEEL, 1], [SHT, TAIL, 0.85]]) { const w = pt(F, uv), wg = g(w[0]), kk = clamp(1 - (w[1] - wg) / 0.8, 0, 1) * (k > 0 ? 1 : 0); PLs.s.move(i, w[0], wg + 0.015, 0.3); PLs.s.look(i, a * kk); } }
      // contrails from the wing tips (soft, longer at speed and in the boost) and snow or grass thrown up by the wheels
      F.trail = (F.trail || 0) + dt;
      if (air && F.trail > 0.05) { F.trail = 0; const a = clamp(0.1 + (F.vx - 12) * 0.06 + F.boost * 0.3 + F.burst * 0.3, 0.05, 0.5); for (const tp of TIPS) { const p = at(tp); W.puff(p[0], p[1], { n: 1, size: 0.16, grow: 3.2, up: 0, vx: -1.5, spread: 0.05, life: 1.3, alpha: a, grav: 0, z: 0.1 + (tp === TIPS[0] ? -0.2 : 0.2), name: 'bt8' }); } }
      if (!air && F.vx > 2 && F.trail > 0.06) { F.trail = 0; const p = at(WHEEL); W.puff(p[0] - 0.3, p[1], { n: 2, size: 0.28, grow: 1.6, up: 0.6, vx: -F.vx * 0.25, spread: 0.7, life: 0.8, alpha: F.x < STRIP + 10 ? 0.55 : 0.3, grav: -0.8, z: 0.5, name: 'bt8' }); }
      // occluders thin out over the plane
      { const a0 = W.gfx.project(F.x, F.y, 0), a1 = W.gfx.project(F.x + PW * 0.45, F.y + PH * 0.42, 0); U.uOccA.value.set(a0[0], a0[1], Math.max(0.005, a1[0] - a0[0]), Math.max(0.005, a1[1] - a0[1])); U.uOccB.value.set(-9, -9, 0.01, 0.01); }
    },
  };
  W.fx.GS = GS; W.fx.slot = slot;
  let LANSK = 0;
  const dodge = captionDodge(), HINTW = { pend: false };
  const pt = (F, uv) => { const c = cos(F.rot), sn = sin(F.rot), ox = (uv[0] - 0.5) * PW, oy = (0.5 - uv[1]) * PH; return [F.x + ox * c - oy * sn, F.y + ox * sn + oy * c]; };
  // ---------------- everything that moves on its own
  W.ticks.push((S, dt, T) => {
    const F = S.fl; if (!F) return;
    // lanterns: rise, sway, glow brighter as the plane passes close; two of them really light it
    LANSK = band(F.x, 90, 330, 20);
    let best = [null, null];
    for (const n of LANS) {
      const y = SEA - 8 + ((n.y0 + n.vy * T) % 100), x = n.x + 0.3 * T + sin(T * 0.4 + n.ph) * 0.5, s = n.L.s;
      const vis = clamp((y - (SEA - 4)) / 4, 0, 1) * clamp((92 - y) / 10, 0, 1);
      const dd = Math.hypot(x - F.x, (y - F.y) * 1.2) + abs(n.z) * 0.6, hot = clamp(1 - (dd - 3) / 9, 0, 1);
      n.hot = lerp(n.hot, hot, ease(dt, 3));
      s.move(n.li, x, y, n.z); s.move(n.gi, x, y - n.h * 0.15, n.z - 0.01);
      const fl = 0.85 + 0.15 * sin(T * 7 + n.ph * 5) * sin(T * 3.1 + n.ph);
      s.look(n.li, vis, 1.05 + n.hot * 0.5); s.look(n.gi, vis * (0.3 + 0.6 * n.hot) * fl, 1);
      if (vis > 0.5 && abs(n.z) < 20) { if (!best[0] || dd < best[0].d) { best[1] = best[0]; best[0] = { n, d: dd, x, y }; } else if (!best[1] || dd < best[1].d) best[1] = { n, d: dd, x, y }; }
    }
    lanternLights.forEach((l, k) => { const b = best[k]; if (b && b.d < 14) { l.x = b.x; l.y = b.y; l.z = b.n.z; l.i = 1.1 * clamp(1 - b.d / 14, 0, 1); } else { l.i = 0; l.y = -999; } });
    // the geese: they appear ahead, the plane catches them up, and in their slot the whole V speeds up together
    if (!GS.on && !GS.done && F.x > 760 && F.x < 900) { GS.on = true; GS.x = F.x + 26; GS.y = clamp(F.y + 6, 14, 40); }
    if (GS.on) {
      const [sx, sy] = slot(), inSlot = abs(F.x - sx) < 4.5 && abs(F.y - sy) < 3.2 && !GS.peel;
      if (inSlot && !GS.joined) { GS.joined = true; F.laughT = 2; SFX.honk(0.06); if (!GS.greeted) { GS.greeted = true; F.barkT = 0.7; audio.bark(); } }
      if (GS.joined && !GS.peel) { GS.joinT += dt; F.boost = lerp(F.boost, 1, ease(dt, 1.5)); if (!inSlot && GS.joinT > 1) GS.joined = false; }
      else F.boost = lerp(F.boost, 0, ease(dt, 0.8));
      const vg = GS.joined ? F.vx : 9.6 + (GS.peel ? 2 : 0);
      GS.x += vg * dt + (GS.joined && !GS.peel ? (F.x - slot()[0]) * 0.9 * dt : 0); if (GS.joined) GS.y = lerp(GS.y, F.y + 4 * 0.55 + 0.6, ease(dt, 1.2));
      if (!GS.peel && (GS.joinT > 9 || F.x > 960 || F.x > GS.x + 30)) GS.peel = 0.001;
      if (GS.peel) { GS.peel += dt; GS.y -= dt * 2.5 * sstep(0, 3, GS.peel); }
      if (!GS.greeted && abs(F.x - GS.x) < 26) { GS.greeted = true; F.barkT = 0.7; audio.bark(); setTimeout(() => SFX.honk(0.05), 500); }
      GS.honkT -= dt; if (GS.honkT < 0) { GS.honkT = 2.5 + Math.random() * 4; if (abs(F.x - GS.x) < 40) SFX.honk(0.03); }
      GS.flap = Math.max(0, (GS.flap || 0) - dt);
      const seq = [0, 1, 2, 3, 4, 3, 2, 1], fade = clamp(GS.peel ? 1 - (GS.peel - 3) / 3 : 1, 0, 1) * clamp((F.x - 760) / 10, 0, 1);
      for (const b of GEESE) {
        const glideNow = !GS.flap && sin(T * 0.5 + b.ph) > 0.6, fi = glideNow ? 2 : seq[Math.floor(T * (GS.flap ? 7 : 4.2) + b.ph) % 8], f = W.F('gs' + fi);
        const x = GS.x + b.dx + sin(T * 0.7 + b.ph) * 0.25, y = GS.y + b.dy + sin(T * 1.1 + b.ph) * 0.2 + (fi === 4 ? 0.05 : fi === 0 ? -0.05 : 0);
        GL.s.frame(b.i, f); GL.s.size(b.i, 1.25 * f.aspect, 1.25); GL.s.move(b.i, x, y, b.z - (GS.peel ? GS.peel * 3 : 0)); GL.s.look(b.i, fade);
      }
      if (fade <= 0 && GS.peel > 3) { GS.on = false; GS.done = true; F.boost = 0; }
    }
    { const k = sstep(1246, 1280, S.camX); if (k !== F.landK) { F.landK = k; for (const [L, i, inv] of LANDS) L.s.look(i, inv ? 1 - k : k); } }
    // the journey below: held in the lower part of the frame while the gap is open, clear and bright, and sized to the view
    const gk = gapK(S.camX);
    { const cam = W.gfx.cam, v = new THREE.Vector3(0, 0.66, 0.5).unproject(cam), k = (-165 - cam.position.z) / (v.z - cam.position.z), top = cam.position.y + (v.y - cam.position.y) * k;
      const D = cam.position.z + 165, hh = 2 * D * Math.tan(cam.fov * Math.PI / 360) * 0.86, ww = hh * W.F('pano').aspect; PANO.L.s.move(PANO.i, S.camX + (1192 - S.camX) * 0.35, top); PANO.L.s.size(PANO.i, Math.max(ww, D * 1.25), hh); PANO.L.s.look(PANO.i, sstep(1092, 1135, S.camX) * (1 - sstep(1274, 1302, S.camX))); }   // ... then the journey below fades: never both half there (a milky double exposure)
    // the shower and the rainbow
    const rk = band(F.x, 962, 1050, 12) * (F.y < 34 ? 1 : 0.3);
    rain.u.uAlpha.value = lerp(rain.u.uAlpha.value, 0.55 * rk, ease(dt, 2));
    const rbk = band(F.x, 1010, 1105, 25);
    RB.s.look(0, rbk * 0.42, 1.08);
    if (rbk > 0.6 && !F.rbSeen) { F.rbSeen = true; F.laughT = 3; }
    // streaming past the lens: torn cloud inside a cloud, a few long thin streaks at speed and in the boost
    const puffy = F.wo * 1.4, streak = F.boost * 0.7 + Math.max(0, F.vx - 13.2) * 0.12 + F.burst * 0.4;
    const cam = W.gfx.cam;
    for (const w of WISP) {
      const vis = (cam.position.z - 3) * Math.tan(cam.fov * Math.PI / 360);
      if (!w.live) {
        const kind = Math.random() < puffy * dt * 2.5 ? 1 : Math.random() < streak * dt * 2 ? 2 : 0; if (!kind) continue;
        w.live = true; w.kind = kind; w.z = 2.5 + Math.random() * 6; const d = cam.position.z - w.z, v = d * Math.tan(cam.fov * Math.PI / 360);
        w.x = cam.position.x + v * cam.aspect * 1.25; w.y = cam.position.y + (Math.random() - 0.5) * v * 1.7;
        w.nm = kind === 1 ? 'cs' + ((Math.random() * 8) | 0) : 'cs' + (8 + ((Math.random() * 4) | 0)); FG.s.frame(w.i, W.F(w.nm), Math.random() < 0.5);
        w.h = kind === 1 ? (0.6 + Math.random() * 0.7) * d * 0.12 : (0.12 + Math.random() * 0.1) * d * 0.05; w.st = kind === 1 ? 1.9 : 2.2;
        w.a = 0; w.v = -F.vx * (kind === 1 ? 0.5 + Math.random() * 0.4 : 0.9 + Math.random() * 0.5);
      }
      w.x += w.v * dt; const top = w.kind === 1 ? 0.34 * clamp(F.wo * 1.6, 0, 1) : 0.3 * clamp(streak, 0, 1);
      w.a = lerp(w.a, top, ease(dt, 3));
      const v2 = (cam.position.z - w.z) * Math.tan(cam.fov * Math.PI / 360);
      if (w.x < cam.position.x - v2 * cam.aspect * 1.4) { w.live = false; FG.s.look(w.i, 0); continue; }
      FG.s.move(w.i, w.x, w.y, w.z); FG.s.size(w.i, w.h * W.F(w.nm).aspect * w.st, w.h); FG.s.look(w.i, w.a);
    }
    // the whiteout itself, and the light after it
    WO.u.uA.value = clamp(F.wo * 0.95, 0, 0.8);
    WO.u.uOff.value.set(cam.position.x * 0.012, cam.position.y * 0.01);
    S.raysK = (1 + F.burst * 1.6) * (1 - 0.8 * gk);
    const post = W.gfx.post; post.uBloom.value *= (1 + F.burst * 0.35 + F.wo * 0.08) * (1 - 0.35 * gk); post.uSat.value *= 1 + 0.1 * gk; post.uCon.value *= 1 + 0.04 * gk;   // no haze veil over the view below
    woPrev = F.wo;
    // on the airstrip the flying controls wait until the engine is running: three lines of text over the parked plane was too
    // many (the 'start the engine' prompt says what to do first)
    { const hi = document.getElementById('hint'), ctl = hi && (hi.textContent === FLIGHT.controls(false) || hi.textContent === FLIGHT.controls(true));
      if (ctl && !F.engine && hi.style.opacity !== '0') { hi.style.opacity = 0; HINTW.pend = true; }
      else if (HINTW.pend && F.engine && F.spool > 0.8) { HINTW.pend = false; if (ctl) hi.style.opacity = 0.85; } }
    // the caption keeps off the plane and the two in it (the hull from tail to propeller, the wheels, the cockpit; not the wing tips)
    if (S.state === 'play' && F.hc && F.hc.ph !== 'stop' && F.hc.ph !== 'climb') {   // the homecoming: off the people on foot instead
      const H = F.hc, gy = g(GX), xs = [H.cx, GX - 0.9, GX + 0.9, H.dx], zs = [H.cz, 0, 0, H.dz]; let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
      xs.forEach((x, i) => { for (const yy of [gy - 0.1, gy + 2.0]) { const p = toCss(W.gfx.project(x, yy, zs[i])); x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); } });
      dodge([x0, y0, x1, y1], dt);
    } else if (S.state === 'play' && F.varK < 0.5) { let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
      for (const uv of [[0.1, 0.3], [0.93, 0.3], [0.1, 0.78], [0.93, 0.6], [0.6, 1.0], [0.75, 1.0], [0.5, 0.2]]) { const p = toCss(W.gfx.project(...pt(F, uv), 0)); x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); }
      dodge([x0, y0, x1, y1], dt); }
  });
}

export const flightDef = {
  // the last chapter: Grandpa's plane at the ranger's airstrip below the peak, flown home above the clouds (def.flight takes the controls),
  // and the homecoming: Grandpa waiting by the cottage
  id: 'flight', num: 'XI', title: 'The Way Home', sub: 'above the clouds', len: LEN, start: PARK, end: 99999, endKind: 'flight', flight: FLIGHT, audio: FLIGHT_AUDIO, surface: 'snow', seed: 71,
  look: { sunZ: -0.55, key: 0.3, rim: 0.85, rays: 0.55, dof: 0, cir: 0, con: 1.08, vig: 0.3, lightK: 0.9 }, fade: '#2a1c24', fadeIn: '#f4d8c8', windAmt: 0.2,
  ground: flightGround,
  P: { light: '#ffe6c4', shade: '#2a2a50', dir: 1,
    pine: ['#1f3040', '#30485a', '#6a88a0', '#d8e6f2'], leaf: ['#2b5a2a', '#4a8c34', '#88bf48', '#d6e870'], trunk: ['#2a2430', '#6a5a60'],
    rock: ['#3a4660', '#7488a8', '#c4d2e6'], grass: ['#4f9038', '#82bc48', '#d2e06a'], moss: '#86b24a', snow: ['#8f9fc8', '#d8dcee', '#fff8f4'], cloud: ['#fff4ea', '#b8b4d0'] },
  keys: [
    { at: 0, top: '#7a86c0', mid: '#e8b8b0', bot: '#ffd8a8', sun: [0.72, 0.52], discC: '#fff6e0', sunR: 0.0001, glow: 0, sunC: '#ffc89a', fog: '#e8c4c4', amb: [1.0, 0.88, 0.9], bloom: 0.92, sat: 1.1, tint: [1.03, 0.98, 0.97], backMix: 0, rays: 0.65, rim: 0.95, key: 0.32 },
    { at: 0.27, top: '#7a86c0', mid: '#e8b8b0', bot: '#ffd8a8', sun: [0.72, 0.52], discC: '#fff6e0', sunR: 0.0001, glow: 0, sunC: '#ffd0a8', fog: '#ecccc8', amb: [1.02, 0.92, 0.92], bloom: 0.92, sat: 1.1, tint: [1.02, 0.99, 0.97], backMix: 0, rays: 0.6, rim: 0.95, key: 0.32 },
    { at: 0.345, top: '#3c7ad0', mid: '#9ccaf0', bot: '#e6f2fa', sun: [0.9, 0.9], discC: '#ffffff', sunR: 0.0001, glow: 0, sunC: '#fff4e0', fog: '#d8e6f4', amb: [1.04, 1.02, 1.0], bloom: 0.95, sat: 1.05, tint: [1, 1, 1], backMix: 1, rays: 0.45, rim: 0.75, key: 0.34 },
    { at: 0.6, top: '#3c7ad0', mid: '#9ccaf0', bot: '#e6f2fa', sun: [0.9, 0.9], discC: '#ffffff', sunR: 0.0001, glow: 0, sunC: '#fff0d8', fog: '#d8e4f0', amb: [0.98, 0.99, 1.02], bloom: 0.95, sat: 1.05, tint: [1, 1, 1], backMix: 1, rays: 0.45, rim: 0.75, key: 0.32 },
    { at: 0.82, top: '#5a62a8', mid: '#f0b080', bot: '#ffd890', sun: [0.62, 0.5], discC: '#fff0c0', sunR: 0.0001, glow: 0, sunC: '#ffbe78', fog: '#f0c0a0', amb: [1.08, 0.92, 0.8], bloom: 1.1, sat: 1.07, tint: [1.04, 0.98, 0.92], backMix: 0, rays: 0.7, rim: 1.0, key: 0.3 },
    { at: 1, top: '#5a62a8', mid: '#f0b080', bot: '#ffd890', sun: [0.62, 0.5], discC: '#fff0c0', sunR: 0.0001, glow: 0, sunC: '#ffb066', fog: '#f0b894', amb: [1.08, 0.88, 0.76], bloom: 1.12, sat: 1.08, tint: [1.05, 0.97, 0.9], backMix: 0, rays: 0.7, rim: 1.0, key: 0.28 },
  ],
  story: [
    { x: PARK + 1.5, text: 'The last pencil mark on Grandpa’s map: the ranger’s airstrip, and his little plane, waiting to fly us home.', dur: 8 },
    { x: 150, text: 'Below us the peak let its lanterns go. Grandpa says they’re for travellers, to light the way home.', dur: 9 },
    { x: 545, text: 'He flew this way every summer when he was young. The sky has roads too, he says. You just can’t see them.', dur: 8 },
    { x: 1150, text: 'Then the clouds opened, and there it all was: the pines, the meadow, the lake, the sea, the canyon. Five days, in one look.', dur: 10 },
    { x: 1345, text: 'His old road, every step of it. And there by the cottage, someone was watching the sky.', dur: 8 },
  ],
  build: flightBuild,
};
