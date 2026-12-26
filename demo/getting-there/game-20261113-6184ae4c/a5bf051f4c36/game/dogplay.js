;(function(){try{if(typeof window==='undefined')return;window.__nexoraSrc=window.__nexoraSrc||{q:[],reg:function(c,g,s,n){this.q.push(['reg',c,g,s,n]);},regObj:function(g,n){this.q.push(['obj',g,n]);},block:function(){return false;}};window.__nexoraSrcBlock=function(c){try{return !!(window.__nexoraSrc&&window.__nexoraSrc.block&&window.__nexoraSrc.block(c));}catch(e){return false;}};window.__nexoraSpeedMul=window.__nexoraSpeedMul||function(v){try{if(window.__nexoraSrcBlock('speed')&&typeof v==='number'&&isFinite(v)&&v>0&&v<1000){window.__nexoraSpeedMulAt=Date.now();return v*((window.__NEXORA_MOD_CONFIG__||{}).speedMultiplier||1.5);}}catch(e){}return v;};}catch(e){}})();
// Playing as Moss. A chapter turns this on with `dogPlay: true` in its definition; main.js then hands the walker's
// controls, physics, camera and puppet inputs to the functions here. While it is on, S.px / S.py are the DOG
// (so story beats, things to touch and the small animals all key off him), and the camper stays where the chapter
// puts him: S.campX (undefined: hidden), S.campF (facing), S.doze (0..1 asleep), S.campPet (> 0: scratching Moss's ears).
//
// The chapter describes the ground Moss can stand on through W.dp (all optional):
//   floor(x)        the height he stands on at x (ledges, logs and stones included); default W.ground
//   water(x)        the water surface at x, or undefined (he wades, slowly, and shakes himself dry afterwards)
//   echo(x)         0..1: how much a bark rings off the walls here
//   onBark(S)       a bark, for startling things;  onLand(S, x, hard);  onSniff(S, on)
//   cam(S)          optional camera override {x, y, zoom, h, look}
import { audio } from './audio.js';
const lerp = (a, b, t) => a + (b - a) * t;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const ease = (dt, r) => 1 - Math.exp(-dt * r);

// m/s and m/s^2: a trot quicker than the camper's walk, a sprint, a slow nose-down sniff; a jump clears about 0.75 m
export const DOG = { RUN: 3.0, SPRINT: 4.4, SNIFF: 0.85, WADE: 1.15, G: 17, JUMP: 5.15, STEP: 0.16, NOSE: 0.34, FOOT: 0.12 };

let H = {};
// main.js passes {say(text, dur), next(), hint(text, dur), wait(ms)} so a chapter can run its scenes
export function hook(h) { H = h; }
export const say = (t, d) => H.say && H.say(t, d);
export const next = () => H.next && H.next();
export const hint = (t, d) => H.hint && H.hint(t, d);
export const wait = (ms) => (H.wait ? H.wait(ms) : Promise.resolve());

// every chapter load: clear what a dog chapter left behind
export function reset(S, def, W) {
  S.dp = def.dogPlay ? { y: W ? support(W, S.px) : 0, vy: 0, air: false, coyote: 0, buf: 0, wet: 0, dryT: 0, landT: 0, sniffT: 0, still: 0, jumped: false, barkT: 9 } : null;
  S.sniffK = 0; S.sniffing = false; S.campX = undefined; S.campF = 1; S.doze = 0; S.campPet = 0; S.campLook = undefined; S.carry = null; S.dogIn = undefined;
  S.dogCtl = true;   // false while a scene drives Moss (S.auto steers him)
  S.dogLie = S.dogSit = false; S.dogFace = S.dogLook = undefined; S.autoV = undefined;
  if (S.dp && W && W.dp && W.dp.init) W.dp.init(S);
}

const floorAt = (W, x) => (W.dp && W.dp.floor ? W.dp.floor(x) : W.ground(x));
// what the paws rest on: the highest ground under the body
const support = (W, x) => Math.max(floorAt(W, x - DOG.FOOT), floorAt(W, x), floorAt(W, x + DOG.FOOT));

// horizontal: called by main.js in place of the walker's speed; leaves S.vel such that S.px + S.vel * dt is a legal place
export function move(S, W, dt, want, inp) {
  const dp = S.dp; if (!dp) return;
  if (!S.dogCtl && !S.auto) want = 0;
  const sn = S.sniffing = !!inp.down && !dp.air && S.dogCtl && !S.ending;
  const wet = water(W, S.px) !== undefined && dp.y < water(W, S.px) - 0.04;
  let top = sn ? DOG.SNIFF : inp.run ? DOG.SPRINT : DOG.RUN;
  if (wet) top = Math.min(top, DOG.WADE);
  if (S.auto && !S.dogCtl) top = S.autoV || DOG.RUN * 0.8;
  const acc = dp.air ? (want ? 3 : 0.8) : want ? 9 : 7;
  S.vel = lerp(S.vel, want * top, ease(dt, acc));
  // a ledge too tall to step onto stops him; mid-air he slides down its face
  const dir = Math.sign(S.vel);
  if (dir) {
    const nx = S.px + S.vel * dt, f = floorAt(W, nx + dir * DOG.NOSE);
    if (f > dp.y + DOG.STEP) {
      if (!dp.air && Math.abs(S.vel) > 1.2 && !dp.bumpT) { dp.bumpT = 0.6; }
      S.vel = 0;
    }
  }
  dp.bumpT = Math.max(0, (dp.bumpT || 0) - dt);
}
const water = (W, x) => (W.dp && W.dp.water ? W.dp.water(x) : undefined);

// vertical: called by main.js after S.px has moved; returns S.py
export function fall(S, W, dt, inp) {
  const dp = S.dp; if (!dp) return W.ground(S.px);
  const f = support(W, S.px);
  dp.buf = inp.jump ? 0.16 : Math.max(0, dp.buf - dt); inp.jump = false;
  dp.coyote = dp.air ? Math.max(0, dp.coyote - dt) : 0.1;
  dp.land = false;
  if (!dp.air) {
    if (f < dp.y - 0.06) { dp.air = true; dp.vy = 0; }          // walked off an edge
    else dp.y = f > dp.y ? lerp(dp.y, f, ease(dt, 30)) : f;      // small steps up are taken in stride
  }
  // a jump gathers for a moment (a quick crouch) before it leaves the ground
  if (dp.buf > 0 && !dp.prep && (dp.coyote > 0 || !dp.air) && S.dogCtl && !S.ending && !S.sniffing) { dp.prep = 0.06; dp.buf = 0; dp.crouch = true; dp.crouchNow = true; dp.heldAt = !!inp.jumpHeld; }
  if (dp.prep > 0) { dp.prep -= dt; dp.buf = dp.prep > 0 ? 0 : 1; if (dp.prep <= 0) dp.prep = 0; }
  if (dp.buf > 0 && dp.prep === 0 && dp.crouch && (dp.coyote > 0 || !dp.air)) {
    dp.crouch = false; inp.jumpHeld = inp.jumpHeld || dp.heldAt;
    const ws = water(W, S.px), deep = ws !== undefined && dp.y < ws - 0.12;
    dp.air = true; dp.vy = deep ? DOG.JUMP * 0.97 : DOG.JUMP; dp.buf = 0; dp.coyote = 0; dp.jumped = true; dp.held = !!inp.jumpHeld;
    S.dogJumpT = 0.12;
  }
  if (dp.air) {
    if (dp.held && !inp.jumpHeld && dp.vy > 1.2) { dp.vy *= 0.55; dp.held = false; }      // let go early: a shorter hop
    dp.vy -= DOG.G * dt; dp.y += dp.vy * dt;
    if (dp.vy <= 0 && dp.y <= f) {
      const hard = dp.vy < -6.5; dp.y = f; dp.air = false; dp.land = true; dp.landV = -dp.vy; dp.vy = 0; dp.landT = 0.3;
      if (W.dp && W.dp.onLand) W.dp.onLand(S, S.px, hard);
      audio.footstep(W.d.surfaceAt ? W.d.surfaceAt(S.px) : W.d.surface);
    }
  }
  // wading: slow, and a shake once he is out and dry-footed for a moment
  const ws = water(W, S.px);
  if (ws !== undefined && dp.y < ws - 0.04 && !dp.air) { dp.wet = 1; dp.dryT = 0; }
  else if (dp.wet && !dp.air) { dp.dryT += dt; if (dp.dryT > 0.5 && Math.abs(S.vel) < 2.4) { dp.wet = 0; S.dogShake = true; dp.shook = 1.2; if (W.dp && W.dp.onShake) W.dp.onShake(S); } }
  dp.landT = Math.max(0, dp.landT - dt);
  return dp.y;
}

// a bark (B or X, or a second finger): the puppet barks, the walls answer where the chapter says they do
export function bark(S, W) {
  const dp = S.dp; if (!dp || dp.barkT < 0.45) return;
  dp.barkT = 0; S.dogBark = true; S.barkX = S.px; S.barkN = (S.barkN || 0) + 1;
  const e = W.dp && W.dp.echo ? clamp(W.dp.echo(S.px), 0, 1) : 0;
  if (e > 0.05) { audio.bark({ at: 0.34, g: 0.42 * e, lp: 1700 }); audio.bark({ at: 0.7, g: 0.22 * e, lp: 1100 }); audio.bark({ at: 1.08, g: 0.1 * e, lp: 800 }); }
  if (W.dp && W.dp.onBark) W.dp.onBark(S, e);
}

// the puppet's inputs, in place of the dog's own brain
export function dog(S, W, dt) {
  const d = S.dog, dp = S.dp;
  dp.barkT += dt;
  d.x = S.px; d.y = S.py; d.z = 0.22; d.tz = 0.22;
  if (Math.abs(S.vel) > 0.05 && S.dogCtl) d.facing = Math.sign(S.vel);
  else if (S.auto) d.facing = Math.sign(S.auto);
  if (S.dogFace) { d.facing = S.dogFace; }
  d.speed=(window.__nexoraSpeedMul?__nexoraSpeedMul(dp.air ? 0 : Math.abs(S.vel)):(dp.air ? 0 : Math.abs(S.vel))); d.animSpeed=(window.__nexoraSpeedMul?__nexoraSpeedMul(d.speed):(d.speed));
  dp.still = d.speed < 0.2 && !dp.air ? dp.still + dt : 0;
  const sn = S.sniffing || (S.sniffT > 0);
  d.sniff = sn && !dp.air;
  d.sit = !!S.dogSit || (dp.still > 6 && !sn && !S.carry);
  d.lie = !!S.dogLie;
  d.wag = S.campPet > 0 ? 1 : S.carry ? 0.85 : sn ? 0.55 : dp.still > 0.5 ? 0.5 : 0.35;
  d.alert = (S.dogAlert || 0) > 0;
  dp.panT = Math.abs(S.vel) > 3.6 ? 2.5 : Math.max(0, (dp.panT || 0) - dt);       // a sprint leaves him panting for a moment
  d.pant = dp.panT > 0 && !S.carry && !sn;
  d.lookBack = false;
  d.bark = false;
  if (S.dogBark) { d.bark = true; audio.bark(); S.dogBark = false; }
  S.dogIn = { air: dp.air ? dp.vy : undefined, land: dp.crouchNow ? 'up' : dp.land && dp.landV > 2.5, carry: S.carry || null };
  dp.crouchNow = false;
  if (S.dogLook !== undefined) S.dogIn.lookAt = S.dogLook;
  // paws on the ground: a soft patter every other step
  if (W.dog && W.dog.stepped && !dp.air && d.speed > 0.6) { dp.stepN = (dp.stepN || 0) + 1; if (dp.stepN % 2 === 0) audio.footstep(W.d.surfaceAt ? W.d.surfaceAt(S.px) : W.d.surface); }
  S.sniffT = Math.max(0, (S.sniffT || 0) - dt);
  // the reveal: smell rises over a second while the nose is down, and lingers a few seconds after
  const on = S.sniffing || S.sniffT > 0;
  S.sniffK = on ? Math.min(1, S.sniffK + dt / 0.9) : Math.max(0, S.sniffK - dt / 3.2);
  if (on !== dp.wasSniff) { dp.wasSniff = on; if (W.dp && W.dp.onSniff) W.dp.onSniff(S, on); }
}

// the camper's inputs: asleep by the fire, or awake and scratching Moss's ears
export function camper(S, W, dt, c, d) {
  const cx = S.campX !== undefined ? S.campX : -999, f = S.campF || 1;
  let pet;
  if (S.campPet > 0 && d.petPts) { const P = d.petPts, df = S.dog.facing; pet = { neck: [S.dog.x + P.neck[0] * df - cx, S.dog.y + P.neck[1] - W.ground(cx)], back: [S.dog.x + P.back[0] * df - cx, S.dog.y + P.back[1] - W.ground(cx)] }; }
  S.campPet = Math.max(0, (S.campPet || 0) - dt);
  if (S.dogIn) S.dogIn.stroke = pet && c.petW > 0.1 ? c.strokePh : undefined;     // he leans into the hand
  return { dt, speed: 0, face: f, sit: true, kneel: false, lantern: false, paddling: false, lookUp: false, brace: false, reach: 0, doze: S.doze || 0,
    lookAt: S.campLook !== undefined ? S.campLook : (pet ? S.dog.x - cx : undefined), pet };
}

// low and close, at a dog's eye height; the ground under him is followed, a jump only a little
const CAMZ = 20;
export function camera(S, W, gfx, dt) {
  const def = W.d, o = def.dogCam || {}, cam = gfx.cam, dp = S.dp;
  const tanH = Math.tan(cam.fov * Math.PI / 360), asp = cam.aspect;
  let zoom = o.zoom || 0.4;
  zoom = Math.max(zoom, (o.minW || 2.3) / (CAMZ * tanH * asp));             // a phone held upright still sees a few metres ahead
  const moving = Math.abs(S.vel) > 0.4;
  if (moving) S.dLeadT = Math.sign(S.vel) * (o.lead || 1.15);
  S.dLead = lerp(S.dLead || 0, S.dLeadT || 0, ease(dt, 1.1));
  const gy = dp.air ? Math.min(dp.y, support(W, S.px) + 0.5) : dp.y;
  let tx = S.px + S.dLead * Math.min(1, CAMZ * zoom * tanH * asp / 3), ty = gy, h = o.h || 0.78, look = (o.look || 0.5) + Math.max(0, 1 - asp) * 2.2;   // upright screens look up the slot
  const ov = W.dp && W.dp.cam ? W.dp.cam(S) : null;
  if (ov) { if (ov.x !== undefined) tx = ov.x; if (ov.y !== undefined) ty = ov.y; if (ov.zoom) zoom = Math.max(zoom, ov.zoom); if (ov.h !== undefined) h = ov.h; if (ov.look !== undefined) look = ov.look; }
  if (S.dCamInit !== W) { S.dCamInit = W; S.dcX = tx; S.dcY = ty; S.dcZ = zoom; }
  S.dcX = lerp(S.dcX, tx, ease(dt, ov ? 1.2 : 2.4)); S.dcY = lerp(S.dcY, ty, ease(dt, dp.air ? 1.5 : 3.2)); S.dcZ = lerp(S.dcZ, zoom, ease(dt, 1.2));
  S.camX = S.dcX; S.camGY = S.dcY; S.zoom = S.dcZ; S.camAdj = 0;
  const bob = Math.sin(S.t * 0.6) * 0.012;
  cam.position.set(S.dcX + Math.sin(S.t * 0.37) * 0.02, S.dcY + h + bob, CAMZ * S.dcZ);
  cam.lookAt(cam.position.x, S.dcY + look + bob, 0);
  cam.updateMatrixWorld();
}

export function controls(touch) {
  return touch ? 'hold to run   ·   tap to jump   ·   hold low to sniff' : '→  run   ·   ↑  jump   ·   hold  ↓  to sniff   ·   B  bark';
}
