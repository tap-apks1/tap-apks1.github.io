;(function(){try{if(typeof window==='undefined')return;window.__nexoraSrc=window.__nexoraSrc||{q:[],reg:function(c,g,s,n){this.q.push(['reg',c,g,s,n]);},regObj:function(g,n){this.q.push(['obj',g,n]);},block:function(){return false;}};window.__nexoraSrcBlock=function(c){try{return !!(window.__nexoraSrc&&window.__nexoraSrc.block&&window.__nexoraSrc.block(c));}catch(e){return false;}};window.__nexoraSpeedMul=window.__nexoraSpeedMul||function(v){try{if(window.__nexoraSrcBlock('speed')&&typeof v==='number'&&isFinite(v)&&v>0&&v<1000){window.__nexoraSpeedMulAt=Date.now();return v*((window.__NEXORA_MOD_CONFIG__||{}).speedMultiplier||1.5);}}catch(e){}return v;};}catch(e){}})();
// Riding a mine cart. A chapter turns this on with `cart: true` in its definition; main.js then hands the walker's
// controls, physics, camera and puppet inputs to the functions here (the same way dogplay.js does for Moss).
// While it is on, S.px is the camper's seat at the back of the cart; the cart's middle is CART.MID ahead of it and Moss
// sits at the front. The cart rolls on its rails with gravity and momentum:
//   →  pumps the handcar lever (or lets the brake off)    ←  brakes, with sparks off the wheels
//   ↑  hops a broken rail gap                             ↓  ducks the camper and Moss under a low beam
//   at a junction ↑ / ↓ throws the switch to the upper or the lower line
// Nothing is ever lost: a missed hop or duck is a bump (a jolt, a yelp from Moss, the cart slows), never a stop.
//
// The chapter describes its line through W.cart (all optional but rail):
//   rail(x, S)      height of the rail top at x on the line the cart is on (S.cp.line), and rail(x, S, 'up' | 'dn')
//   gaps            [[x0, x1], ...]   broken rail: hop over
//   beams           [x, ...]          a low beam across the line: duck under
//   junctions       [{x0, xs, x1, def}]  ↑ / ↓ choose the line between x0 and xs (the switch); the lines join again at x1
//   cap(x)          a soft top speed for the quiet stretches (the cart coasts down to it)
//   on(kind, S, o)  'bump' (o.why: 'gap' | 'beam'), 'hop', 'land', 'switch' (o.line), 'brake'
//   cam(S)          optional camera override {zoom, lift, look}
import { audio } from './audio.js';
const lerp = (a, b, t) => a + (b - a) * t;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const ease = (dt, r) => 1 - Math.exp(-dt * r);
const R = Math.random;

// metres, m/s, m/s^2. SEAT: the camper's seat above the rail; DSEAT: Moss's perch at the front
export const CART = { MID: 0.22, MID2: 0.04, SEAT2: 0.36, LEN: 1.92, SEAT: 0.47, DSEAT: 0.62, DOGX: 0.62, G: 9.8, GK: 0.8, PUMP: 2.5, PTOP: 6.4, BRAKE: 4.2, ROLL: 0.1, DRAG: 0.0095, HOP: 3.5, MAX: 10.5, DUCK: 0.22 };

// the cart's middle ahead of the camper's seat, and the seat's height: the painted puppet sits a little longer and taller than the 3D camper
export const mid = (W) => (W && W.is3D === false ? CART.MID2 : CART.MID);
const seat = (W) => (W && W.is3D === false ? CART.SEAT2 : CART.SEAT);
let H = {};
// main.js passes {say(text, dur), hint(text, dur), wait(ms)}
export function hook(h) { H = h; }
export const hint = (t, d) => H.hint && H.hint(t, d);
export const say = (t, d) => H.say && H.say(t, d);

// every chapter load: clear what a cart chapter left behind
export function reset(S, def, W) {
  S.cp = def.cart ? { y: 0, vy: 0, air: false, line: 'dn', duckK: 0, duckT: 0, held: false, pitch: 0, lean: 0, acc: 0, shake: 0, bumpT: 0, sparkT: 0, gapHit: -1, beamHit: -1, jointX: 0, jointN: 0,
    wheelA: 0, swing: 0, swingV: 0, lastV: 0, yelpT: 9, brakeT: 0, airT: 0, sw: {}, cam: null, z: 0 } : null;
  S.camRot = S.dogRot = 0;
  if (S.cp && W && W.cart) { S.cp.y = rail(W, S, S.px + mid(W)); for (const j of W.cart.junctions || []) S.cp.sw[j.xs] = j.def || 'dn'; if (W.cart.init) W.cart.init(S); }
  S.input.up = S.input.dn = false;
}

// which line the cart is on at x: the choice made at the last switch it passed (the default before it)
function lineAt(W, S, x) {
  for (const j of W.cart.junctions || []) if (x >= j.xs && x < j.x1) return S.cp.sw[j.xs] || j.def || 'dn';
  return 'dn';
}
export const rail = (W, S, x, line) => W.cart.rail(x, S, line || lineAt(W, S, x));
const slope = (W, S, x) => (rail(W, S, x + 0.3) - rail(W, S, x - 0.3)) / 0.6;
const junctionNear = (W, x) => (W.cart.junctions || []).find((j) => x >= j.x0 && x < j.xs);

// a key press (or a swipe): ↑ / ↓. At a junction it throws the switch; elsewhere a hop or a duck
export function press(S, W, dir) {
  const cp = S.cp; if (!cp || S.state !== 'play' || S.ending) return;
  const j = junctionNear(W, S.px + mid(W));
  if (j) {
    const line = dir > 0 ? 'up' : 'dn';
    if (cp.sw[j.xs] !== line) { cp.sw[j.xs] = line; sfx.lever(); if (W.cart.on) W.cart.on('switch', S, { line, j }); }
    return;
  }
  if (dir > 0) { if (!cp.air && cp.hopCool <= 0) { cp.air = true; cp.vy = CART.HOP; cp.airT = 0; cp.hopCool = 0.25; sfx.hop(); if (W.cart.on) W.cart.on('hop', S, {}); } }
  else cp.duckT = 0.85;
}

// the action key with nothing to touch nearby: Moss barks, and the tunnel answers
export function act(S, W) {
  S.dogBark = true; const e = W.cart.echo ? W.cart.echo(S.px) : 0.6;
  if (e > 0.05) { audio.bark({ at: 0.3, g: 0.4 * e, lp: 1600 }); audio.bark({ at: 0.62, g: 0.2 * e, lp: 1000 }); audio.bark({ at: 0.98, g: 0.09 * e, lp: 700 }); }
  if (W.cart.on) W.cart.on('bark', S, { e });
}

// horizontal: in place of the walker's speed. want: +1 pump, -1 brake
export function move(S, W, dt, want, inp) {
  const cp = S.cp; if (!cp) return;
  const x = S.px + mid(W), sl = slope(W, S, x), sn = sl / Math.sqrt(1 + sl * sl);
  let v = S.vel, a = 0;
  if (S.ending) want = 0;
  if (!cp.air) {
    a = -CART.G * CART.GK * sn - CART.ROLL * Math.sign(v) * Math.min(1, Math.abs(v) * 4) - CART.DRAG * v * Math.abs(v);
    if (want > 0) a += CART.PUMP * clamp(1 - v / CART.PTOP, 0, 1.3);
    cp.braking = want < 0 && Math.abs(v) > 0.15;
    if (want < 0) { if (Math.abs(v) > 0.15) a -= Math.sign(v) * CART.BRAKE; else { v = 0; a = Math.min(0, a) * 0; } }
    // the quiet stretches: the cart coasts down to the chapter's easy pace (a slow climb does the rest)
    const cap = W.cart.cap ? W.cart.cap(x, S) : 99;
    if (v > cap) a -= (v - cap) * (want > 0 ? 1.7 : 0.9);
    if (W.acts.cur && v > 1.7) a -= (v - 1.7) * 1.6;              // something to touch in reach: ease down so it can be reached
    if (S.ending) a -= Math.max(0, v - 0.2) * 1.4 + (v > 0.05 ? 0.4 : 0);   // rolling to a stop at the end of the line
    // never stuck: holding → always gets the cart rolling at a walking crawl, whatever the slope; left alone (no key at all)
    // in the mine it is nudged on after a few still seconds; and if it makes no headway for a long while (rocking in a dip),
    // it creeps on toward the exit. Only the brake held down keeps it standing.
    const as = assist(S, W, dt, x, v, want);
    if (as > 0 && v < as) a = Math.max(a, (as - v) * 2.6);
  } else cp.braking = false;
  v = clamp(v + a * dt, -3.5, CART.MAX);
  if (cp.bumpK > 0) { v *= 1 - cp.bumpK; cp.bumpK = 0; }
  cp.acc = lerp(cp.acc, (v - S.vel) / Math.max(dt, 1e-3), ease(dt, 6));
  S.vel = v;
}

// the speed the cart is helped up to (0: no help). want > 0: a crawl, so → always moves it, up any climb. No key held, past
// the adit: after a few seconds standing (or rocking in a dip without getting anywhere) a slow creep on toward the exit.
// Something to touch in reach (the pebble, the lamp) gives the rider longer before the creep starts.
const CRAWL = 1.1, CREEP = 0.9;
function assist(S, W, dt, x, v, want) {
  const cp = S.cp;
  if (cp.best === undefined || x > cp.best + 0.6) { cp.best = Math.max(x, cp.best === undefined ? x : cp.best); cp.bestT = 0; } else cp.bestT += dt;
  if (want < 0 || S.ending || S.state !== 'play') { cp.stillT = 0; cp.creep = false; return 0; }
  if (want > 0) { cp.stillT = 0; cp.creep = false; return CRAWL; }
  cp.stillT = Math.abs(v) < 0.3 ? (cp.stillT || 0) + dt : 0;
  if (cp.creep) return CREEP;   // latched until a key is touched: let go once it made headway, it rolled straight back into the dip it had been rocking in
  const wait = W.acts.cur ? 9 : 3;
  if (x > (W.cart.creepFrom !== undefined ? W.cart.creepFrom : 0) && (cp.stillT > wait || cp.bestT > wait + 5)) { cp.creep = true; return CREEP; }
  return 0;
}

// vertical: after S.px moved; returns S.py (the camper's seat) and places Moss, the cart, the lean and the shake
export function fall(S, W, dt, inp) {
  const cp = S.cp; if (!cp) return W.ground(S.px);
  const x = S.px + mid(W), r = rail(W, S, x), v = S.vel, C = W.cart;
  cp.hopCool = Math.max(0, (cp.hopCool || 0) - dt);
  if (cp.air) {
    cp.airT += dt; cp.vy -= CART.G * dt; cp.y += cp.vy * dt;
    if (cp.y <= r && (cp.vy < 0 || cp.y < r - 0.04)) { const hard = -cp.vy; cp.y = r; cp.air = false; cp.vy = 0; cp.shake = Math.max(cp.shake, Math.min(0.5, hard * 0.07)); sfx.land(hard); if (C.on) C.on('land', S, { hard }); }
  } else {
    // follows the rail; a sharp crest throws it up for a moment (it leaves the rail only where it really would)
    // (the rail's own rise, not the cart's: a gap's lurch dropped cp.y a hand's breadth for a frame, and the snap back up read as a
    // steep rise followed by a crest, which threw the cart a couple of metres into the air at speed)
    const ny = r, vy = (ny - (cp.ry !== undefined ? cp.ry : cp.y)) / Math.max(dt, 1e-3);
    if (cp.lastVy !== undefined && vy - cp.lastVy < -CART.G * 1.15 * dt && v > 4) { cp.air = true; cp.vy = cp.lastVy; cp.airT = 0; }
    else cp.y = ny;
    cp.lastVy = vy; cp.ry = ny;
  }
  if (cp.air) cp.lastVy = cp.ry = undefined;
  // never left hanging: a flight that has not come down in a few seconds (it cannot, short of a bug) sets the cart back on its rails
  if (cp.air && cp.airT > 3) { cp.air = false; cp.vy = 0; cp.y = rail(W, S, x); }
  // broken rail: over the gap with the wheels on the rails is a jolt; the cart lurches across and slows
  for (let k = 0; k < (C.gaps || []).length; k++) {
    const g = C.gaps[k];
    if (x > g[0] && x < g[1] && !cp.air && cp.gapHit !== k && lineOK(W, S, g)) { cp.gapHit = k; bump(S, W, 'gap', 0.42); cp.y = r - 0.1; }
  }
  // low beams: unless ducked, a knock on the head
  const px0 = cp.lastX !== undefined ? cp.lastX : x;
  for (let k = 0; k < (C.beams || []).length; k++) {
    const b = C.beams[k], bx = b.x !== undefined ? b.x : b;
    if (px0 < bx && x >= bx && cp.beamHit !== k && lineOK(W, S, b) && cp.duckK < 0.55) { cp.beamHit = k; bump(S, W, 'beam', 0.32); }
  }
  cp.lastX = x;
  // ducking: a tap holds it a moment; held, it stays down
  cp.duckT = Math.max(0, cp.duckT - dt);
  const duck = !S.ending && (cp.duckT > 0 || !!inp.down);
  cp.duckK = lerp(cp.duckK, duck ? 1 : 0, ease(dt, duck ? 14 : 5));
  // the cart's pitch follows the rail (in the air it noses with its flight); the riders lean against it and with the pull
  const pT = cp.air ? Math.atan(clamp(cp.vy / Math.max(2, Math.abs(v)), -0.5, 0.5)) * 0.6 : Math.atan(slope(W, S, x));
  cp.pitch = lerp(cp.pitch, pT, ease(dt, cp.air ? 5 : 12));
  cp.lean = lerp(cp.lean, clamp(-cp.acc * 0.018, -0.16, 0.16), ease(dt, 4));
  cp.bumpT = Math.max(0, cp.bumpT - dt); cp.shake = Math.max(0, cp.shake - dt * 1.6);
  // the rails' rhythm: every joint, a pair of clacks (front wheels, then back)
  if (!cp.air && Math.abs(v) > 0.6) { const J = 2.4, n = Math.floor(x / J); if (n !== cp.jointN) { cp.jointN = n; sfx.clack(Math.abs(v)); if (Math.abs(v) > 1) setTimeout(() => sfx.clack(Math.abs(v) * 0.85), Math.min(260, 1000 * 1.25 / Math.abs(v))); } }
  // brakes: sparks off the wheels, a screech that rises with the speed
  if (cp.braking && !cp.air && Math.abs(v) > 1.2) { cp.brakeT += dt; if (C.on) C.on('brake', S, { v }); sfx.brake(Math.abs(v), dt); } else { cp.brakeT = 0; sfx.brake(0, dt); }
  cp.wheelA -= (v * dt) / 0.2;
  // the lantern swings on its hook with the cart's pull and the bumps
  cp.swingV += (-26 * cp.swing - 1.6 * cp.swingV + cp.acc * 1.3 - (cp.air ? cp.vy * 0.4 : 0)) * Math.min(dt, 0.033); cp.swing += cp.swingV * Math.min(dt, 0.033);
  cp.yelpT += dt;
  const p = cp.pitch, c = Math.cos(p), s = Math.sin(p), sink = CART.DUCK * cp.duckK;
  cp.cx = x; cp.cy = cp.y;
  // Moss at the front, up on his perch; both of them rotate with the cart about its middle
  const dl = CART.DOGX - CART.MID;   // Moss keeps his place in the cart whichever camper is drawn
  S.dog.x = x + dl * c - CART.DSEAT * s; S.dog.y = cp.y + dl * s + CART.DSEAT * c - sink * 1.1; S.dog.z = -0.02; S.dog.facing = 1;
  S.camRot = p * 0.7 + cp.lean - 0.12 * cp.duckK; S.dogRot = p * 0.75 + cp.lean * 0.8;
  return cp.y + -mid(W) * s + seat(W) * c - sink;
}
const lineOK = (W, S, o) => !o.line || lineAt(W, S, o.x !== undefined ? o.x : o[0]) === o.line;

function bump(S, W, why, k) {
  const cp = S.cp;
  cp.bumpK = k; cp.bumpT = 0.6; cp.shake = Math.max(cp.shake, why === 'beam' ? 0.55 : 0.7);
  sfx.thunk(why); if (cp.yelpT > 1.2) { cp.yelpT = 0; sfx.yelp(); }
  S.dogAlert = Math.max(S.dogAlert || 0, 2);
  if (W.cart.on) W.cart.on('bump', S, { why });
}

// the puppet's inputs: Moss sits up at the front with the wind in his ears, ducks flat when the camper does
export function dog(S, W, dt) {
  const d = S.dog, cp = S.cp;
  d.speed=(window.__nexoraSpeedMul?__nexoraSpeedMul(0):(0)); d.animSpeed=(window.__nexoraSpeedMul?__nexoraSpeedMul(0):(0)); d.sit = cp.duckK < 0.4; d.lie = cp.duckK >= 0.4; d.sniff = false; d.lookBack = false;
  d.wag = cp.bumpT > 0 ? 0.1 : Math.abs(S.vel) > 5 ? 0.9 : 0.45; d.alert = (S.dogAlert || 0) > 0 || Math.abs(S.vel) > 6.5; d.pant = Math.abs(S.vel) > 4.5;
  d.bark = false;
  if (S.dogBark) { d.bark = true; audio.bark(); S.dogBark = false; }
  S.dogIn = { wind: clamp(Math.abs(S.vel) / 7, 0, 1), tilt: cp.pitch * 0.3, lookAt: S.lookT > 0 ? S.lookX - d.x : undefined };
}

// the camper's inputs: sitting in the cart, gripping the rim; looks up in the caverns; ducks with a slump
export function camper(S, W, dt, c, d) {
  const cp = S.cp, look = W.cart.lookUp ? W.cart.lookUp(S.px) : false;
  return { dt, speed: 0, face: 1, sit: true, kneel: false, lantern: false, paddling: false, lookUp: look && cp.duckK < 0.3, brace: false, reach: S.reach, doze: cp.duckK > 0.3 ? 1 : 0,
    lookAt: S.lookT > 0 ? S.lookX - S.px : undefined };
}

// the camera: leads further ahead the faster it goes, pulls back a little at speed, shakes on a bump
const CAMZ = 20;
export function camera(S, W, gfx, dt) {
  const cp = S.cp, cam = gfx.cam, v = S.vel;
  const tanH = Math.tan(cam.fov * Math.PI / 360), asp = cam.aspect;
  const ov = W.cart.cam ? W.cart.cam(S) : {};
  // close on the cart (about the size the canoe reads at the lake); the chapter pulls out for its vistas; speed pulls back a little;
  // an upright phone still sees at least ~4.6 m across
  const zMin = 2.3 / (CAMZ * tanH * asp);
  const zT = Math.max(zMin, (ov.zoom || 0.56) * (1 + clamp((Math.abs(v) - 3) / 6, 0, 1) * 0.22));
  if (!cp.cam) cp.cam = { x: S.px + 1, y: cp.y, z: zT, lead: 1, lift: ov.lift || 0, look: ov.look || 0 };
  const C = cp.cam;
  C.z = lerp(C.z, zT, ease(dt, 0.8));
  const halfW = CAMZ * C.z * tanH * asp;
  C.lead = lerp(C.lead, clamp(0.5 + Math.max(0, v) * 0.32, -0.6, 0.36 * halfW), ease(dt, 1.4));
  C.x = lerp(C.x, S.px + mid(W) + C.lead, ease(dt, 3.5));
  // the follow lags at speed; on an upright phone (a few metres across) that lag put the cart at the frame's edge: keep it in the middle part
  { const cx = S.px + mid(W); C.x = clamp(C.x, cx - 0.3 * halfW, cx + 0.45 * halfW); }
  // the height follows the rail under the camera's middle and the cart, softly, so dives read as dives
  const ty = Math.min(cp.y, rail(W, S, C.x)) * 0.3 + cp.y * 0.7;
  C.y = lerp(C.y, ty, ease(dt, cp.air ? 1.8 : 3.2));
  C.lift = lerp(C.lift, ov.lift || 0, ease(dt, 0.8)); C.look = lerp(C.look, ov.look || 0, ease(dt, 0.8));
  const sh = cp.shake * cp.shake * C.z, t = S.t, vk = Math.min(1, Math.abs(v) / 9) * C.z;
  const jx = sh * 0.25 * Math.sin(t * 57) + vk * 0.012 * Math.sin(t * 31), jy = sh * 0.3 * Math.sin(t * 71 + 1) + vk * 0.015 * Math.sin(t * 43);
  const narrow = clamp((zMin - (ov.zoom || 0.56)) / 0.4, 0, 1), up = -0.6 * narrow;   // upright screens: the cart nearer the middle
  cam.position.set(C.x + jx, C.y + 0.95 + 2.1 * C.z + C.lift + up + jy, CAMZ * C.z);
  cam.lookAt(cam.position.x, C.y + 0.8 + 1.75 * C.z + C.lift * 0.8 + C.look + up * 0.6 + jy, 0);
  cam.updateMatrixWorld();
  S.camX = C.x; S.camGY = C.y; S.zoom = C.z; S.camAdj = 0;
}

export function controls(touch) {
  return touch ? 'hold to roll   ·   swipe up to hop   ·   swipe down to duck' : '→  roll   ·   ←  brake   ·   ↑  hop   ·   ↓  duck';
}

// ---------------------------------------------------------------- the cart's own sounds (wheels, brakes, knocks, a yelp)
const sfx = (() => {
  let noiseBuf = null, scr = null;
  const ok = () => audio.ready && audio.context && audio.context.state === 'running' && audio.outputNode;
  const nb = (ctx) => { if (noiseBuf) return noiseBuf; const n = ctx.sampleRate; noiseBuf = ctx.createBuffer(1, n, ctx.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1; return noiseBuf; };
  const out = () => audio.outputNode;
  function hit(f, q, g, dec, type = 'bandpass', thump = 0, tf = 120, pan = 0) {
    const ctx = audio.context, t = ctx.currentTime + 0.005, src = ctx.createBufferSource(); src.buffer = nb(ctx); src.playbackRate.value = 0.8 + R() * 0.4;
    const fl = ctx.createBiquadFilter(); fl.type = type; fl.frequency.value = f; fl.Q.value = q;
    const gn = ctx.createGain(); gn.gain.setValueAtTime(0, t); gn.gain.linearRampToValueAtTime(g, t + 0.003); gn.gain.setTargetAtTime(0, t + 0.003, dec);
    const p = ctx.createStereoPanner ? ctx.createStereoPanner() : null;
    src.connect(fl); fl.connect(gn); if (p) { p.pan.value = pan; gn.connect(p); p.connect(out()); } else gn.connect(out());
    src.start(t, R() * 0.5); src.stop(t + dec * 8 + 0.05);
    if (thump) { const o = ctx.createOscillator(), og = ctx.createGain(); o.frequency.setValueAtTime(tf, t); o.frequency.exponentialRampToValueAtTime(tf * 0.55, t + 0.12); og.gain.setValueAtTime(0, t); og.gain.linearRampToValueAtTime(thump, t + 0.004); og.gain.setTargetAtTime(0, t + 0.004, dec * 1.6); o.connect(og); og.connect(out()); o.start(t); o.stop(t + 0.5); }
  }
  return {
    clack(v) { if (!ok()) return; const k = clamp(v / 8, 0.15, 1); hit(2400 + R() * 500, 2.2, 0.05 * k, 0.018, 'bandpass', 0.07 * k, 140 + R() * 20, 0.1); },
    hop() { if (!ok()) return; hit(900, 1, 0.08, 0.05, 'bandpass', 0.12, 110); },
    land(h) { if (!ok()) return; const k = clamp(h / 5, 0.3, 1); hit(1500, 1.2, 0.14 * k, 0.04, 'bandpass', 0.3 * k, 85); setTimeout(() => ok() && hit(3000, 3, 0.05 * k, 0.12, 'bandpass'), 40); },
    thunk(why) { if (!ok()) return; if (why === 'beam') hit(380, 3, 0.2, 0.05, 'bandpass', 0.32, 150); else { hit(1800, 1.4, 0.18, 0.05, 'bandpass', 0.4, 75); setTimeout(() => ok() && hit(2600, 4, 0.08, 0.09, 'bandpass'), 90); } },
    lever() { if (!ok()) return; hit(700, 2, 0.12, 0.04, 'bandpass', 0.14, 160); setTimeout(() => ok() && hit(2200, 6, 0.07, 0.03, 'bandpass', 0, 0, 0.2), 110); },
    // Moss: a short high yelp, surprised more than hurt
    yelp() {
      if (!ok()) return; const ctx = audio.context, t = ctx.currentTime + 0.02, f0 = 820 + R() * 120;
      const o = ctx.createOscillator(), o2 = ctx.createOscillator(), g = ctx.createGain(), bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 1500; bp.Q.value = 1.2;
      o.type = 'triangle'; o2.type = 'sawtooth';
      for (const s of [o, o2]) { s.frequency.setValueAtTime(f0, t); s.frequency.linearRampToValueAtTime(f0 * 1.5, t + 0.05); s.frequency.exponentialRampToValueAtTime(f0 * 0.8, t + 0.2); }
      const g2 = ctx.createGain(); g2.gain.value = 0.25; o2.connect(g2); g2.connect(bp); o.connect(bp); bp.connect(g); g.connect(out());
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.16, t + 0.012); g.gain.setTargetAtTime(0, t + 0.1, 0.05);
      o.start(t); o2.start(t); o.stop(t + 0.5); o2.stop(t + 0.5);
    },
    // a long screech while the brake bites: a filtered noise and a thin squeal, faded in and out with the speed
    brake(v, dt) {
      if (!ok()) { return; }
      const ctx = audio.context;
      if (!scr) {
        if (v <= 0) return;
        const src = ctx.createBufferSource(); src.buffer = nb(ctx); src.loop = true;
        const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 3200; bp.Q.value = 6;
        const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.value = 2700; const og = ctx.createGain(); og.gain.value = 0.18;
        const g = ctx.createGain(); g.gain.value = 0;
        src.connect(bp); bp.connect(g); o.connect(og); og.connect(g); g.connect(out()); src.start(); o.start();
        scr = { src, o, g, bp, off: 0 };
      }
      const k = clamp((v - 1) / 7, 0, 1), now = ctx.currentTime;
      scr.g.gain.setTargetAtTime(0.09 * k, now, k > 0 ? 0.05 : 0.08);
      scr.o.frequency.setTargetAtTime(2300 + 900 * k + Math.sin(now * 23) * 120, now, 0.03); scr.bp.frequency.setTargetAtTime(2600 + 1400 * k, now, 0.05);
      if (k <= 0) { scr.off += dt; if (scr.off > 1.5) { try { scr.src.stop(); scr.o.stop(); } catch (e) {} scr.g.disconnect(); scr = null; } } else scr.off = 0;
    },
    // a glass note: crystals ringing as the cart passes, and the plink of a pebble
    bell(m, g = 0.1, pan = 0, dec = 1.6) {
      if (!ok()) return; const ctx = audio.context, t = ctx.currentTime + 0.01, f = 440 * Math.pow(2, (m - 69) / 12);
      const p = ctx.createStereoPanner ? ctx.createStereoPanner() : null; const sum = ctx.createGain(); sum.gain.value = 1;
      if (p) { p.pan.value = pan; sum.connect(p); p.connect(out()); } else sum.connect(out());
      for (const [k, a, d] of [[1, 1, dec], [2.76, 0.32, dec * 0.45], [5.4, 0.14, dec * 0.2], [2.0, 0.2, dec * 0.7]]) {
        const o = ctx.createOscillator(), og = ctx.createGain(); o.frequency.value = f * k; og.gain.setValueAtTime(0, t); og.gain.linearRampToValueAtTime(g * a, t + 0.004); og.gain.setTargetAtTime(0, t + 0.004, d / 3);
        o.connect(og); og.connect(sum); o.start(t); o.stop(t + d * 2.5);
      }
      // the cavern answers, softer and later
      setTimeout(() => { if (!ok()) return; const t2 = ctx.currentTime + 0.01, o = ctx.createOscillator(), og = ctx.createGain(); o.frequency.value = f; og.gain.setValueAtTime(0, t2); og.gain.linearRampToValueAtTime(g * 0.3, t2 + 0.01); og.gain.setTargetAtTime(0, t2 + 0.01, dec / 3); o.connect(og); og.connect(sum); o.start(t2); o.stop(t2 + dec * 2); }, 330);
    },
    // wings: a soft flurry of noise bursts
    flutter(n = 14) { if (!ok()) return; for (let i = 0; i < n; i++) setTimeout(() => ok() && hit(1200 + R() * 1400, 0.8, 0.035 + R() * 0.03, 0.03, 'bandpass', 0, 0, (R() - 0.5) * 0.8), i * (40 + R() * 70)); },
    drip() { if (!ok()) return; this.bell(88 + ((R() * 5) | 0) * 2, 0.025, (R() - 0.5) * 0.8, 0.5); },
    whoosh() { if (!ok()) return; hit(600, 0.5, 0.12, 0.6, 'lowpass'); },
  };
})();
export { sfx };
