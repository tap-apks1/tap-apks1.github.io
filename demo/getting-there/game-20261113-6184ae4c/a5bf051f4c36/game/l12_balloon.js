// Over the Hills, by balloon, late afternoon. Between Goldmeadow and Mirror Lake: Grandpa's old friend, a balloonist with a
// big moustache, takes the camper and Moss over the last hills to the lake. The chapter takes the controls (def.flight,
// see flightFrame in main.js): hold up to fire the burner, down to pull the vent; there is no left or right. The wind does
// the steering: a slow breeze low, a wind that runs back west in the middle, a fast wind high. Nothing can go wrong: the
// ground and the sky push the balloon back gently. Everything you see is painted (art/balloon, artgen/jobs_balloon.json,
// artgen/cut_balloon.py); the shaders and canvas passes only add light, motion and the burner's glow.
import * as PT from './paint.js';
import { THREE, U } from './gfx.js';
import { audio } from './audio.js';
import { banks, fill, strew, bits } from './kit.js';
import { Pool } from './life.js';
const { v3 } = PT;
const sin = Math.sin, cos = Math.cos, abs = Math.abs, exp = Math.exp;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), lerp = (a, b, t) => a + (b - a) * t, ease = (dt, r) => 1 - Math.exp(-dt * r);
const sstep = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const band = (x, a, b, f = 6) => sstep(a - f, a + f, x) * (1 - sstep(b - f, b + f, x));
const bump = (x, c, w, h) => h * exp(-(((x - c) / w) ** 2));

export const BALLOON_AUDIO = Math.max(0, audio.biomeNames.indexOf('Over the Hills'));
const LEN = 352, START = 6, LAND = 309, HOME = 318;
// where she sets the basket down: between Grandpa's canoe (320.5) and the old dog (328.5); the glide down to it starts GLIDE m before
const TD = 322.5, GLIDE = 46;
// the land: a launch field, three ridges with farm valleys between them, and the slope down to the lakeshore
export const balloonGround = (x) => 0.22 * sin(x * 0.09) + 0.16 * sin(x * 0.23 + 1) + bump(x, 52, 13, 13) + bump(x, 150, 12, 17.5) + bump(x, 247, 14, 21) + bump(x, 131, 7, 2.2) + bump(x, 229, 7, 2.6) - 1.1 * sstep(296, 316, x);
const g = balloonGround;
// the wind's layers (heights are absolute; the valleys sit near 0)
const LOW_TOP = 15, HIGH_BOT = 23, V_LOW = 2.7, V_WEST = -1.4, V_HIGH = 6.0;
const BANK = [166, 226], BANK_Y = [23, 31.5];
const bankAt = (x, y) => band(x, BANK[0], BANK[1], 4) * sstep(BANK_Y[0] - 1, BANK_Y[0] + 1.5, y) * (1 - sstep(BANK_Y[1] - 1, BANK_Y[1] + 1, y));
function layerWind(y) {
  const kH = sstep(HIGH_BOT - 1.5, HIGH_BOT + 1.5, y), kW = sstep(LOW_TOP - 1.5, LOW_TOP + 1.5, y) * (1 - kH);
  return lerp(lerp(V_LOW, V_WEST, kW), V_HIGH, kH);
}
function windAt(x, y) {
  let v = layerWind(y);
  v = lerp(v, V_LOW, sstep(3.2, 0.6, y - g(x)));        // air close to the ground follows the slope: a dragging basket always creeps on east
  v *= 1 - 0.75 * bankAt(x, y);                          // inside the cloud bank the wind dies away
  return v * lerp(1, 0.32, sstep(305, TD + 1, x));       // and the evening is still over the lake (it died from 300 down to 0.22: the last 15 m to the field took 15 s)
}
function ceilAt(x) { let c = 40; c = lerp(c, 33, band(x, BANK[0], BANK[1], 6)); return lerp(c, g(x) + 6, sstep(LAND - 44, LAND + 6, x)); }

// the balloon: art/balloon/balloon.png (1051 x 1800); points on it in its own uv (u right, v down)
const BH = 6.6;
const BASKET = [0.5, 0.995], BURN = [0.52, 0.656], MOUTH = [0.5, 0.645], KITE_AT = [0.8, 0.9], PERCH = [0.6, 0.868];
const SEATS = { b: [0.365, 0.892], c: [0.525, 0.886], m: [0.678, 0.884] };
// the opening above the near rim, between the two near poles, up to the burner frame: inside it the crew stand in front
const HOLE = [[0.262, 0.86], [0.35, 0.868], [0.45, 0.871], [0.55, 0.871], [0.62, 0.866], [0.7, 0.861], [0.78, 0.856], [0.766, 0.826], [0.708, 0.732], [0.34, 0.732], [0.288, 0.83]];
// the crew's paintings: metres per painted pixel (one scale per sheet), and where the body sits across each painting
const MPP = { c: 0.9 / 721, m: 0.7 / 733, b: 0.96 / 717 };
const AX = { cc1: 0.42, cc2: 0.4, cc5: 0.27, cb0: 0.42, cb2: 0.5, cb4: 0.38, cb5: 0.45, cb6: 0.33, cm2: 0.44, cm3: 0.47, cm5: 0.5 };

// ---------------------------------------------------------------- small sounds (nothing runs as a constant bed: the burner only while it burns)
const SFX = {
  ctx: () => (audio.context && audio.outputNode ? audio.context : null),
  noise(c, dur) { const b = c.createBuffer(1, Math.ceil(c.sampleRate * dur), c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; const s = c.createBufferSource(); s.buffer = b; return s; },
  roar: null,
  // the burner: a soft low roar with a breathy top, swelling in and dying away
  setRoar(k) {
    const c = SFX.ctx(); if (!c) return;
    if (!SFX.roar) {
      if (k < 0.01) return;
      const s = SFX.noise(c, 2); s.loop = true; const lp = c.createBiquadFilter(), bp = c.createBiquadFilter(), g1 = c.createGain(), g2 = c.createGain(), g = c.createGain();
      lp.type = 'lowpass'; lp.frequency.value = 260; bp.type = 'bandpass'; bp.frequency.value = 1300; bp.Q.value = 0.8; g1.gain.value = 1; g2.gain.value = 0.22; g.gain.value = 0;
      s.connect(lp); s.connect(bp); lp.connect(g1); bp.connect(g2); g1.connect(g); g2.connect(g); g.connect(audio.outputNode); s.start();
      SFX.roar = { s, g, lp, idle: 0 };
    }
    const r = SFX.roar, t = c.currentTime;
    r.g.gain.setTargetAtTime(0.11 * k, t, k > r.g.gain.value ? 0.06 : 0.25); r.lp.frequency.setTargetAtTime(200 + 160 * k, t, 0.2);
    if (k < 0.01) { if (r.idle++ > 90) SFX.stopRoar(); } else r.idle = 0;
  },
  stopRoar() { const r = SFX.roar; SFX.roar = null; try { if (r) { r.s.stop(); r.g.disconnect(); } } catch (e) {} },
  // the vent: a soft flap and a sigh of air
  vent() {
    const c = SFX.ctx(); if (!c) return; const t = c.currentTime + 0.01, s = SFX.noise(c, 0.8), f = c.createBiquadFilter(), g = c.createGain();
    f.type = 'bandpass'; f.frequency.setValueAtTime(900, t); f.frequency.exponentialRampToValueAtTime(380, t + 0.6); f.Q.value = 0.9;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.06, t + 0.05); g.gain.setTargetAtTime(0, t + 0.15, 0.18);
    s.connect(f); f.connect(g); g.connect(audio.outputNode); s.start(t); s.stop(t + 0.8);
  },
  // a crow: two hoarse caws
  caw(n = 2) {
    const c = SFX.ctx(); if (!c) return; const t0 = c.currentTime + 0.02;
    for (let k = 0; k < n; k++) {
      const t = t0 + k * 0.38, o = c.createOscillator(), f = c.createBiquadFilter(), g = c.createGain(), ns = SFX.noise(c, 0.4), ng = c.createGain();
      o.type = 'sawtooth'; o.frequency.setValueAtTime(520, t); o.frequency.linearRampToValueAtTime(610, t + 0.06); o.frequency.exponentialRampToValueAtTime(380, t + 0.28);
      f.type = 'bandpass'; f.frequency.value = 1150; f.Q.value = 1.6; ng.gain.value = 0.5;
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.07, t + 0.02); g.gain.setTargetAtTime(0, t + 0.2, 0.05);
      o.connect(f); ns.connect(ng); ng.connect(f); f.connect(g); g.connect(audio.outputNode); o.start(t); o.stop(t + 0.45); ns.start(t); ns.stop(t + 0.4);
    }
  },
  // a little village church bell, far off
  bell(k = 0) {
    const c = SFX.ctx(); if (!c) return; const t = c.currentTime + 0.02 + k * 0.9, f = [523.25, 392, 440, 349.2][k % 4];
    for (const [m, a, d] of [[1, 1, 2.6], [2.01, 0.4, 1.4], [2.76, 0.25, 0.9], [5.4, 0.08, 0.4]]) {
      const o = c.createOscillator(), gg = c.createGain(); o.type = 'sine'; o.frequency.value = f * m;
      gg.gain.setValueAtTime(0, t); gg.gain.linearRampToValueAtTime(0.03 * a, t + 0.005); gg.gain.setTargetAtTime(0, t + 0.01, d * 0.35);
      o.connect(gg); gg.connect(audio.outputNode); o.start(t); o.stop(t + d * 2);
    }
  },
  // the starlings going past: a soft rush of wings that swells and fades
  rush(dur = 3.5) {
    const c = SFX.ctx(); if (!c) return; const t = c.currentTime + 0.02, s = SFX.noise(c, dur), f = c.createBiquadFilter(), g = c.createGain();
    f.type = 'bandpass'; f.frequency.value = 2400; f.Q.value = 0.5; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.045, t + dur * 0.45); g.gain.linearRampToValueAtTime(0, t + dur);
    s.connect(f); f.connect(g); g.connect(audio.outputNode); s.start(t); s.stop(t + dur);
  },
  stop() { SFX.stopRoar(); },
};

// ---------------------------------------------------------------- the takeover: input, the balloon's physics, the camera
export const BALLOON = {
  // (on a narrow screen the long form wrapped to a three-line pill over the basket at take-off: r4 adv3-1)
  controls(touch) { return touch ? 'hold the top of the screen: burner   ·   the bottom: vent' : innerWidth < 640 ? 'hold  ↑  to fire the burner   ·   ↓  pull the vent' : 'hold  ↑  to fire the burner   ·   ↓  pull the vent   ·   the wind does the rest'; },
  reset(S, W) {
    S.bl = { mode: 'tether', x: S.px, y: g(S.px), vx: 0, vy: 0, H: 0.44, burn: 0, flame: 0, vent: 0, t: 0, rot: 0, rotV: 0, lastPx: S.px, air: 0, flown: 0, inWest: 0, hinted: {}, closeK: 0, landT: 0, bounce: 0 };
    S.px = S.bl.x; S.camInit = false; S.capLift = S.capLiftT = S.capSide = S.capSideT = 0; SFX.stop();
  },
  // the action key with nothing to touch: Moss barks at the world going by
  act(S, W) { const F = S.bl; if (!F || F.barkT > 0) return; F.barkT = 0.9; audio.bark(); if (W.fx) W.fx.onBark(S); },
  wind(S) { const F = S.bl; return F ? clamp(0.1 + Math.abs(windAt(F.x, F.y)) * 0.05 + (F.bank || 0) * 0.3, 0, 0.6) : 0.2; },
  step(S, W, dt, C) {
    const F = S.bl, X = W.fx; if (!F || !X) return;
    F.t += dt; F.C = C;
    if (abs(S.px - F.lastPx) > 0.5) teleport(S, F);              // the test hook moved us (__g.go)
    let up = 0, dn = 0; const k = C.keys, live = C.playing && !S.ending;
    if (live) {
      up = k.ArrowUp || k.KeyW ? 1 : 0; dn = k.ArrowDown || k.KeyS ? 1 : 0;
      const p = C.ptr;
      if (p && (p.moved || performance.now() - p.t > 140)) { const cy = p.cy !== undefined ? p.cy : p.y; if (cy < innerHeight * 0.5) up = 1; else dn = 1; }
    }
    if (up) dn = 0;
    if (up || dn) F.own = true;
    // the balloonist casts off himself: one long burn as the chapter opens, so the basket is already lifting when the card fades
    // (the player's own ↑ / ↓ take over at any moment; before, the basket sat tethered until the player found the burner)
    if (F.mode !== 'home' && F.mode !== 'land' && !F.own && live && F.t > 0.5 && F.t < 1.7) up = 1;
    if (dn && !F.vent) SFX.vent();
    F.burn = up; F.vent = dn;
    // ---- heat, buoyancy, lag
    if (F.mode === 'tether' || F.mode === 'fly') {
      if (up) F.H = Math.min(1, F.H + (F.air < 4 ? 0.7 : 0.42) * dt); else F.H += (0.4 - F.H) * 0.07 * dt;   // (the first burns heat quicker: the lift-off reads at once)
      if (dn) F.H = Math.max(0, F.H - 0.22 * dt);
    }
    if (F.mode === 'tether') { F.vx = 0; F.y = g(F.x); if (F.H > 0.53) { F.mode = 'fly'; F.vy = 0.6; X.liftoff(S); } }
    else if (F.mode === 'fly') {
      let vyT = (F.H - 0.5) * 5.2 - (dn ? 1.5 : 0);
      const ce = ceilAt(F.x);
      if (F.y > ce - 1.5) { vyT = Math.min(vyT, Math.max(-2.2, (ce - F.y) * 0.8 - 0.2)); F.H = Math.min(F.H, 0.62); }
      if (F.x > LAND - 10) { F.H = Math.min(F.H, lerp(0.62, 0.43, sstep(LAND - 10, LAND + 2, F.x))); }   // the balloonist brings her down by the lake
      // and on a steady glide to the field: no higher than this line, which meets the ground at TD (she used to sink at 0.35 m/s and
      // float on 14 m past the field, the slowest part of the chapter)
      if (F.x > TD - GLIDE) { const hG = g(F.x) + 0.42 * Math.max(0, TD - 0.6 - F.x); if (F.y > hG - 0.4) vyT = Math.min(vyT, Math.max(-2.2, (hG - F.y) * 0.9 - 0.3)); }
      F.vy = lerp(F.vy, vyT, ease(dt, F.air < 4 ? 1.8 : 0.8));
      F.y += F.vy * dt;
      const fl = g(F.x) + 0.02;
      if (F.y < fl) {   // the basket touches the ground: a soft bump and a scrape, never a crash
        if (F.vy < -0.7) X.bump(S, -F.vy);
        F.y = fl; F.vy = Math.max(0, F.vy * -0.15); F.vx *= 1 - 0.5 * dt;
        F.H = Math.max(F.H, 0.47);
        if (F.x > LAND) { F.mode = 'land'; F.landT = 0; X.touchdown(S); }
      }
      const w = windAt(F.x, F.y);
      F.vx = lerp(F.vx, w, ease(dt, 0.55));
      F.x = clamp(F.x + F.vx * dt, 3, LEN - 8);
      F.air += dt; F.flown += abs(F.vx) * dt;
      // the west wind: say once what it is doing, and how to leave it
      const west = layerWind(F.y) < 0 && F.y - g(F.x) > 3;
      F.inWest = west ? F.inWest + dt : 0;
      if (F.inWest > 3.5 && !F.hinted.west) { F.hinted.west = true; C.hint && C.hint(C.touch ? 'this wind runs back west: climb above it or drop below it' : 'this wind runs back west:  ↑  above it  or  ↓  below it', 6); }
      if (F.x > 128 && F.x < 140 && F.y < 13 && !F.hinted.ridge && F.air > 30) { F.hinted.ridge = true; C.hint && C.hint('the fast wind is high up, over the ridge', 5); }
    } else if (F.mode === 'land') {
      F.landT += dt; F.vx = lerp(F.vx, 0, ease(dt, 2.4)); F.x += F.vx * dt; F.y = g(F.x) + 0.02; F.vy = 0; F.H = lerp(F.H, 0.35, ease(dt, 0.5));
      if (F.landT > 0.9 && !S.ending) { F.mode = 'home'; S.ending = 1; S.endT = 0; X.home(S, C); }
    } else if (F.mode === 'home') { F.vx = 0; F.y = g(F.x) + 0.02; }
    // the basket swings a little under the envelope when the wind changes under it
    const acc = (F.vx - (F.pvx || 0)) / Math.max(dt, 1e-4); F.pvx = F.vx;
    F.rotV += (-F.rot * 9 - F.rotV * 2.2 - clamp(acc, -6, 6) * 0.012) * dt; F.rot += F.rotV * dt;
    if (F.mode === 'tether' || F.mode === 'land' || F.mode === 'home') F.rot *= 1 - ease(dt, 3);
    F.flame = lerp(F.flame, up && F.mode !== 'home' ? 1 : 0, ease(dt, up ? 14 : 6));
    F.barkT = Math.max(0, (F.barkT || 0) - dt);
    S.px = F.x; S.py = F.y; S.vel = F.vx; F.lastPx = S.px;
    S.walked = F.air > 6 && (F.own || F.air > 14) ? 99 : 0;   // the controls hint goes once the balloon is well up (and the player has tried the burner: the first lift is the balloonist's own)
    // the wait on the ground at the end: → , space or a tap goes on at once
    if (F.mode === 'home') { const kk = !!(k.ArrowRight || k.KeyD || k.Space || k.Enter || C.ptr);   // (a key or finger already down as she lands must be let go first)
      if (kk && F.skipK === false && S.endT > 1.2 && !F.skipped) { F.skipped = true; C.next && C.next(); } F.skipK = kk; }
    SFX.setRoar(F.flame * (S.state === 'play' ? 1 : 0.3));
    X.draw(S, dt);
    camera(S, W, dt, F);
  },
};
function teleport(S, F) {
  F.x = S.px; F.mode = F.x < START + 1 ? 'tether' : 'fly'; F.lastPx = S.px; F.air = 30;
  if (F.mode === 'fly') { F.y = clamp(Math.max(F.y, g(F.x) + 4), g(F.x) + 1, ceilAt(F.x) - 2); F.vy = 0; F.H = 0.5; F.vx = windAt(F.x, F.y); }
  S.camInit = false;
}
const CAMZ = 20;
function camera(S, W, dt, F) {
  const gfx = W.gfx, cam = gfx.cam, asp = cam.aspect, tanH = Math.tan(cam.fov * Math.PI / 360);
  const hA = F.y - g(F.x), lk = F.lowK || 0, close = F.closeK * (1 - lk), lowK = sstep(10, 3, hA);
  let vis = lerp(lerp(lerp(10.8, 9.8, lowK), 5.6, close), clamp(hA + 5.2, 6.5, 15), lk);   // the wide shot stays close enough that the three in the basket read; the close one keeps the envelope's star band in frame (5.0 showed only the burner)
  if (F.mode === 'tether') vis = 8.6;
  if (F.mode === 'land' || F.mode === 'home') vis = lerp(6.4, 8.6, sstep(2, 9, S.endT || 0));
  let D = vis / (2 * tanH);
  // held upright, the close shot stays wide enough for the whole basket and the friend in it, and high enough for the crown (r7 adv11-3)
  const por = sstep(1.1, 0.65, asp), needW = lerp(5.0, lerp(3.1, 4.6, por), close);
  D = Math.max(D, needW / (2 * tanH * asp));
  // held upright there is no room to lead: the balloon stays centred, never cut by an edge; the eased camera's lag behind a fast
  // wind (up to ~4 m: more than half the narrow frame) is fed forward there
  const lead = (clamp(F.vx * 0.45, -1.5, 2.6) + (F.mode === 'home' ? 1.6 : 0)) * lerp(1, 0.2, por);
  let tx = F.x + lead + 1.2 * lk + (F.mode === 'fly' ? por * F.vx / (1.4 + close) : 0);
  if (F.mode === 'land' || F.mode === 'home') {   // the landing frames the ground crew the caption names: Grandpa's canoe (left), the basket, the old dog (right); in portrait the basket and the dog
    // (the canoe joins the frame only when the caption names it: before that the landing is framed on the basket, not held at the
    // frame's edge across the sun glare for half a minute: r4 adv2-22)
    const cw = F.mode === 'home' ? sstep(2.2, 4.4, S.endT || 0) : 0, pr = sstep(1.2, 0.7, asp), left = lerp(lerp(F.x - 2.3, Math.min(317.9, F.x - 2.3), cw), F.x - 2.1, pr), right = F.x + lerp(3.6, 3.3, pr);
    D = Math.max(D, (right - left + 0.5) / (2 * tanH * asp)); tx = (left + right) / 2;
  } let ty = lerp(F.y + lerp(lerp(3.5, 2.2, lowK), lerp(1.45, 2.9, por), close), (F.y + g(F.x)) * 0.5 + 1.3, lk) + (F.mode === 'home' ? -0.4 : 0);
  S.capLift = lerp(S.capLift || 0, S.capLiftT || 0, ease(dt, 1.6)); ty += S.capLift;   // room above or below the balloon for a caption (capPlace)
  S.capSide = lerp(S.capSide || 0, S.capSideT || 0, ease(dt, 1.4)); tx += S.capSide;   // ... or, on a wide screen, beside it
  // (held upright and still tethered, the frame's foot sits a little lower, so the basket stands clear above the two-line controls
  // pill at the bottom of a phone screen: r5 adv6)
  const footK = F.mode === 'tether' ? 0.6 + 1.0 * por : 0.6;
  ty = Math.max(ty, g(tx) + D * tanH - footK);   // the frame's foot never drops below the near edge of the land
  if (!S.camInit) { S.camInit = true; S.bcX = tx; S.bcY = ty; S.bcD = D; }
  S.bcX = lerp(S.bcX, tx, ease(dt, 1.4 + close)); S.bcY = lerp(S.bcY, ty, ease(dt, 1.3 + 1.2 * close)); S.bcD = lerp(S.bcD, D, ease(dt, 0.7 + 1.8 * close + 1.6 * lk));   // a look-down moment pulls back quickly enough to keep the basket in frame
  { const half = S.bcD * tanH;   // whatever the moment, the basket and the faces in it never leave the frame (the eased camera can lag a fast climb or drop)
    if (S.bcY + half < F.y + 2.0) S.bcY = F.y + 2.0 - half;
    if (close < 0.3 && 2 * half > BH + 0.9 && S.bcY + half < F.y + BH + 0.25) S.bcY = F.y + BH + 0.25 - half;   // in a wide shot the envelope's crown stays in too (a fast climb outran the eased camera)
    if (S.bcY - half > F.y - 0.35) S.bcY = F.y - 0.35 + half;
    const hw = half * asp - 1.7; if (hw > 0.3) S.bcX = clamp(S.bcX, F.x - hw, F.x + hw); }   // nor the side of the envelope (a narrow frame)
  const cx = S.bcX + sin(S.t * 0.31) * 0.05, cy = S.bcY + sin(S.t * 0.5) * 0.06;
  cam.position.set(cx, cy, S.bcD);
  cam.lookAt(cx, cy - 0.15, 0);
  cam.updateMatrixWorld();
  S.camX = cx; S.camGY = cy - 3; S.zoom = S.bcD / CAMZ; S.camAdj = 0;
}

// ---------------------------------------------------------------- the chapter
export async function balloonBuild(W) {
  const R = W.R;
  await W.loadArt('balloon');
  W.common();
  W.keep({ dispose: () => SFX.stop() });
  const SZ = (n) => W.man.sprites[n];
  // ---- page 3: the balloon, its near side cut open for the crew, the envelope's inner glow, the crew
  const P3 = { page: 3 };
  W.art('balloon', 1500, P3);
  { const im = W.imgs.balloon;
    W.def('balF', 875, 1500, (c, w, h) => { c.drawImage(im, 0, 0, w, h); c.globalCompositeOperation = 'destination-out'; c.filter = 'blur(1.2px)'; c.beginPath(); HOLE.forEach(([u, v], i) => (i ? c.lineTo(u * w, v * h) : c.moveTo(u * w, v * h))); c.closePath(); c.fill(); }, 1, 3);
    // the envelope lit from inside: the painting itself, warmed and strongest just above the mouth
    W.def('envG', 438, 750, (c, w, h) => { c.drawImage(im, 0, 0, w, h); c.globalCompositeOperation = 'source-atop'; c.fillStyle = 'rgba(255,150,60,0.55)'; c.fillRect(0, 0, w, h);
      c.globalCompositeOperation = 'destination-in'; const gr = c.createRadialGradient(w * 0.5, h * 0.62, 0, w * 0.5, h * 0.5, h * 0.5); gr.addColorStop(0, 'rgba(0,0,0,1)'); gr.addColorStop(0.45, 'rgba(0,0,0,0.55)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = gr; c.fillRect(0, 0, w, h);
      c.clearRect(0, h * 0.655, w, h); }, 1, 3); }
  const crewPx = 0.5;
  for (const n of ['cc0', 'cc1', 'cc2', 'cc3', 'cc4', 'cc5', 'cc6', 'cm0', 'cm1', 'cm2', 'cm3', 'cm4', 'cm5', 'cb0', 'cb1', 'cb2', 'cb3', 'cb4', 'cb5', 'cb6']) W.art(n, Math.round(SZ(n)[1] * crewPx), P3);
  ['bd5', 'bd6', 'bd7', 'bd8', 'bd9'].forEach((n) => W.art(n, 180, P3));
  ['bt3', 'bt4', 'bt5', 'bt6'].forEach((n) => W.art(n, 200, P3));
  W.def('str', 8, 128, (c, w, h) => { c.fillStyle = 'rgba(240,232,214,0.95)'; c.fillRect(w * 0.35, 0, w * 0.3, h); }, 1, 3);   // the kite's string
  for (let i = 0; i < 6; i++) W.art('flame' + i, 360, P3);
  await W.breathe();
  // ---- page 2: the long painted strips
  ['hills', 'ridge', 'hedge', 'shoreb'].forEach((n) => W.art(n, 620, { page: 2 }));
  // the lower rows of the hill bands: only the land of the same painting (no skyline, no crowns), its top feathered away, so
  // nothing with a hill's outline shows through the faded foot of the row above (r4 adv2: ghosted hills in the lower third)
  for (const [n, v0] of [['hills', 0.28], ['ridge', 0.5]]) { const im = W.imgs[n], sy = Math.round(im.height * v0), sh = im.height - sy, ph = 440, pw = Math.round(im.width * ph / sh);
    W.def(n + 'Lo', pw, ph, (c, w, h) => { c.drawImage(im, 0, sy, im.width, sh, 0, 0, w, h); c.globalCompositeOperation = 'destination-in'; const gr = c.createLinearGradient(0, 0, 0, h * 0.45); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(0,0,0,1)'); c.fillStyle = gr; c.fillRect(0, 0, w, h); }, 1, 2); }
  await W.breathe();
  // ---- page 4: clouds, other balloons, laundry
  ['cl0', 'cl1', 'cl6'].forEach((n) => W.art(n, 360, { page: 4 })); ['cl2', 'cl3', 'cl4', 'cl5', 'cl7', 'cl8', 'cl9'].forEach((n) => W.art(n, 150, { page: 4 }));
  W.art('fam0', 700, { page: 4 }); W.art('fam1', 700, { page: 4 });
  for (let i = 0; i < 6; i++) W.art('far' + i, 260, { page: 4 });
  W.art('ld0', 330, { page: 4 }); W.art('ld1', 330, { page: 4 });
  // the low wisps, seen from above against the land: the same painted wisps, their crisp cloud outline softened into a haze
  // (with a crisp top over the fields they read as see-through copies of the hills, a double exposure: r4 adv2-5)
  // (wisps below the eye line are drawn over the land; above it, against the sky, they keep the painted edge)
  ['cl2', 'cl3', 'cl4', 'cl5', 'cl7', 'cl8', 'cl9'].forEach((n) => { const im = W.imgs[n], ph = 90, pw = Math.round(im.width * ph / im.height), pd = 24;
    W.def('lw' + n, pw + 2 * pd, ph + 2 * pd, (c, w, h) => { const s = w / (pw + 2 * pd); c.filter = 'blur(' + (9 * s).toFixed(1) + 'px)'; c.drawImage(im, pd * s, pd * s, pw * s, ph * s); c.filter = 'none';
      c.globalCompositeOperation = 'destination-in'; const gr = c.createLinearGradient(0, 0, w, 0); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(0.3, 'rgba(0,0,0,1)'); gr.addColorStop(0.7, 'rgba(0,0,0,1)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = gr; c.fillRect(0, 0, w, h); }, 1, 4); });
  await W.breathe();
  // ---- page 5: the farms, the village, trees, people, the wedding, the lakeshore
  const P5 = { page: 5 };
  ['tr0', 'tr1', 'tr2', 'tr3', 'tr4', 'tr5', 'tr6'].forEach((n) => W.art(n, 420, { page: 5, leaf: -0.7 }));
  ['fm0', 'fm1', 'fm2', 'fm3', 'fm4', 'fm5'].forEach((n) => W.art(n, 300, P5));
  ['vl0', 'vl1', 'vl2', 'vl3', 'vl4', 'vl5'].forEach((n) => W.art(n, 260, P5));
  ['pp0', 'pp1', 'pp2', 'pp3', 'pp4', 'pp5', 'pp6'].forEach((n) => W.art(n, Math.round(SZ(n)[1] * 0.42), P5));
  ['wd0', 'wd1', 'wd2', 'wd3', 'wd4', 'wd5', 'wd6', 'wd7', 'wd8'].forEach((n) => W.art(n, Math.round(SZ(n)[1] * 0.42), P5));
  ['od0', 'od1', 'od2', 'od3', 'od4'].forEach((n) => W.art(n, Math.round(SZ(n)[1] * 0.42), P5));
  ['sh0', 'sh1', 'sh2', 'sh3', 'sh4', 'sh5', 'sh6'].forEach((n) => W.art(n, 280, { page: 5, leaf: n === 'sh0' ? -0.7 : n === 'sh1' || n === 'sh2' ? -0.8 : undefined }));
  W.art('canoe', 160, P5);
  W.art('xpitF', 180, { page: 5, as: 'firepit' });   // the ground crew's fire: the eye-level painted ring of stones and embers (sh7, painted from above, stood up like a card)
  ['fg0', 'fg1', 'fg2', 'fg3', 'fg4'].forEach((n) => W.art(n, 300, { page: 5, scale: 0.35, leaf: -0.6 }));
  await W.breathe();
  // ---- page 1: the small things
  ['sb0', 'sb1', 'sb2', 'sb3', 'sb4', 'sb5', 'sb6', 'sb7', 'sb8', 'sb9'].forEach((n, i) => W.art(n, 150, { leaf: i < 5 || i === 7 ? -0.6 : undefined }));
  ['an0', 'an1', 'an2', 'an3', 'an4', 'an5', 'an6', 'an7'].forEach((n) => W.art(n, 130));
  ['bd0', 'bd1', 'bd2', 'bd3', 'bd4'].forEach((n) => W.art(n, 48));
  bits(W);
  { const page = W.lifePage(); W.art('xseed', 90, { page }); }
  await W.breathe();

  // ---------------- the sky and the valley far below
  const SUNS = { back: [0.77, 0.68], back2: [0.72, 0.57] };
  const bd = W.backdrop({ a: W.tex.back, b: W.tex.back2, aspect: W.man.back.back[0] / W.man.back.back[1], sun: SUNS.back.slice(), zoom: 1.25, vo: 0.08, sky: [0.66, 0.98, 0.006, 0.012], haze: [0.42, 0.6, 0.25, 0] });
  W.ticks.push((S) => { const m = bd.u.uMix.value; bd.o.sun = [lerp(SUNS.back[0], SUNS.back2[0], m), lerp(SUNS.back[1], SUNS.back2[1], m)];
    const vs = bd.u.uVs.value, vo = Math.min(0.494 - 0.5 * vs, 0.08 + clamp(((S.bcY || 5) - 6) * 0.0012, -0.02, 0.03)); bd.o.vo = vo; bd.u.uVo.value = vo; });   // never past the painting's top edge
  W.sunGlow(-900, 260, 0.17);
  W.toFront();
  // far balloons drifting over the valley
  { const L = W.layer(-300, { fog: 0.3, cap: 8, dynamic: true, page: 4 });
    const fb = [[20, 38, 9, 0], [120, 52, 7, 2], [190, 30, 8, 4], [260, 46, 6, 1], [-40, 26, 7, 5], [330, 40, 8, 3]].map(([x, y, h, k]) => ({ x, y, ph: k * 1.7, v: 0.6 + k * 0.12, i: L.put('far' + k, x, y, h, { ax: 0.5, ay: 0.5 }) }));
    W.ticks.push((S, dt, T) => { for (const b of fb) L.s.move(b.i, b.x + T * b.v, b.y + sin(T * 0.13 + b.ph) * 2); }); }
  // ---- receding bands of hills, each standing on a painted fill
  const crest = (a, f, p, b) => (x) => a + b * sin(x * f + p) + b * 0.4 * sin(x * f * 2.7 + p * 2);
  const bandOf = (z, cr, name, h, fog, top, bot, o = {}) => {
    const sink = 0.55, fn = (x) => cr(x) - h * (1 - sink);
    fill(W, z, (x) => cr(x) - h * 0.2, top, bot, fog, { mist: 0.3, mistH: 8 });
    // a second row of the same painting further down the slope, under the first: seen from high up the first row's foot was the
    // end of the land, a warm slab over a pale fill above the near cloud (r3 critK-1). Its own seeded random, so the rest of the
    // chapter's layout keeps its draws.
    { const R0 = W.R; W.R = PT.rng(Math.round(-z * 7.3) + 11); banks(W, name + 'Lo', z - 0.2, (x) => fn(x) - h * 0.57, fog, h, { page: 2, sink, root: 0.38, range: o.range }); W.R = R0; }
    return banks(W, name, z, fn, fog, h, { page: 2, sink, root: 0.38, range: o.range });   // the strip's foot melts into its fill (root 0.1 left a ruled foot over the fill and the cloud below: r3 critK-1)
  };
  const sinkL = (x, d) => d * sstep(250, 330, x);   // by the lake the land falls away, and the painted lake shows through
  const c1x = crest(-14, 0.011, 0.6, 4), c2x = crest(-7, 0.017, 2.1, 3.2), c1 = (x) => c1x(x) - sinkL(x, 22), c2 = (x) => c2x(x) - sinkL(x, 18), c3 = (x) => 2 + 0.5 * g(x * 0.85 + 34) + 1.2 * sin(x * 0.03) - sinkL(x, 16);
  bandOf(-330, c1, 'hills', 70, 0.36, '#c0a078', '#a08068');
  bandOf(-170, c2, 'hills', 42, 0.26, '#c8a070', '#a07a58');
  await W.breathe();
  { const L = W.layer(-168.5, { fog: 0.24, cap: 40, page: 5 }); for (let x = -60; x < LEN + 120; x += 38 + R() * 40) { const k = (R() * 6) | 0; L.put('vl' + k, x, c2(x) - 1.4 - 2.2 * sstep(240, 320, x), 5 + R() * 3, { flip: R() < 0.5 }); } }   // by the lake the land falls away: the church and the bridge there sink into the hill, not onto the mist above it
  // (it sinks with the land by the lake: a level sheet there cut a straight pale strip through the painted pines across the water, r5 adv5)
  W.mist(-150, -14, 2, { fn: (x) => -sinkL(x, 20), alpha: 0.28, scale: 0.012, speed: 0.008, glow: 0.5 });
  bandOf(-80, c3, 'ridge', 20, 0.16, '#5a4048', '#3a2a38');
  { const L = W.layer(-79, { fog: 0.15, cap: 60, page: 5 }); W.scatter(L, ['tr0', 'tr1', 'tr2', 'tr3', 'tr4', 'tr5'], -40, LEN + 60, [18, 40], [6, 10], (x) => c3(x) - 0.6, { sink: 0.05, sway: 0.004, cluster: 0.05, shadow: 0 }); }
  W.mist(-60, -4, 6, { fn: (x) => c3(x) - 8, alpha: 0.3, scale: 0.02, speed: 0.01, glow: 0.5 });
  await W.breathe();
  // the near hills: the same ridges as ours, softer and lower, with hedges, copses and grazing animals
  const h4 = (x) => 0.62 * g(x + 9) + 0.8 + 0.6 * sin(x * 0.07) - sinkL(x, 6);
  fill(W, -28, (x) => h4(x) - 0.6, '#c89a50', '#8a6a3a', 0.07);
  banks(W, 'hedge', -27.8, (x) => h4(x) - 3.4, 0.07, 6.5, { page: 2, sink: 0.5 });
  { const L = W.layer(-27.3, { fog: 0.07, cap: 120, page: 5 }); W.scatter(L, ['tr0', 'tr2', 'tr3', 'tr4', 'tr6', 'tr1'], -30, LEN + 30, [9, 22], [5.5, 8.5], (x) => h4(x) - 0.3, { sink: 0.04, sway: 0.006, cluster: 0.07, shadow: 0.28, shadowW: 1.0 }); }
  { const L = W.layer(-27, { fog: 0.06, cap: 40 });
    for (const [x, n, h, f] of [[24, 'an3', 0.9, 0], [27, 'an4', 1, 1], [70, 'an3', 0.85, 1], [88, 'an0', 1.3, 0], [93, 'an1', 1.3, 1], [101, 'an2', 1.6, 0], [178, 'an0', 1.3, 1], [186, 'an4', 1, 0], [214, 'an2', 1.6, 1], [271, 'an3', 0.9, 0]]) L.put(n, x, h4(x) - 0.12, h, { flip: !!f, contact: 1, gy: h4(x) + 0.02 }); }
  // (the valley mists stand taller, so their top thins out over more height: seen from high up, a 3.5 m sheet's top was a level line
  // across the hills, and the land above it read as a slab with a flat underside over the cloud: r3 critK-1)
  W.mist(-24, -0.5, 6.5, { fn: h4, range: [70, 130], alpha: 0.3, scale: 0.05, speed: 0.02, glow: 0.7 });
  W.mist(-24, -0.5, 6.5, { fn: h4, range: [168, 228], alpha: 0.28, scale: 0.05, speed: 0.02, glow: 0.7 });
  await W.breathe();

  // the far wind: small birds riding the west wind, the far wisps, the starlings (created before the near land: they are behind it)
  const WSP = W.layer(-20, { cap: 18, dynamic: true, page: 4 });
  const westBirds = W.particles({ n: 6, kind: 8, bits: ['xspU', 'xspD'], box: [90, 6, 30], y0: LOW_TOP + 1, z0: -36, vel: [-4.2, 0], wob: [2, 1, 0.5], size: [0.35, 0.5], alpha: 0.9, col: [0.4, 0.36, 0.38], lit: 0.4, seed: 21 });
  // ---------------- the starlings
  const STL = W.layer(-34, { cap: 420, dynamic: true, fog: 0.04 });
  const birds = []; for (let k = 0; k < 420; k++) birds.push({ i: STL.put('bd0', 0, -999, 0.3, { ax: 0.5, ay: 0.5, alpha: 0 }), a: R(), b: R(), c: R(), ph: R() * 10 });
  const MUR = { x: 286, on: 0, near: 0, rushed: false };
  // ---------------- the land we drift over
  const zF = -7.5;
  // a plain painted ridge, not a floor ridge: the camera often sits below the crest ahead (climbing a slope), where a floor projection would smear
  W.ridge({ z: zF, fn: g, x0: -40, x1: LEN + 50, step: 0.3, top: v3('#e8c070'), bot: v3('#7a5a2a'), gradH: 3.4, gtex: W.tex.ground, ptex: W.tex.ground, gtexS: 0.2, gdark: 0.55, grain: 0.05, ns: 0.11, path: 0, crestAO: 0.25, slopeK: 0 });
  { const HB = banks(W, 'hedge', zF + 0.1, g, 0, 3.2, { page: 2, sink: 0.62, root: 0.3, range: [-40, LEN + 40] });
    // on the steep ridge flanks a full-size strip, tilted to the slope, pokes its faded foot out past the hill into the sky as a
    // see-through ghost: there the strips are drawn smaller and set deeper (same strips, same random layout)
    const s = HB.s;
    for (let i = 0; i < s.n; i++) {
      const x = s.aPos[i * 3], w = s.aSize[i * 4], hh = s.aSize[i * 4 + 1], e = w * 0.35, sl = abs((g(x + e) - g(x - e)) / (2 * e));
      if (sl < 0.4) continue;
      const k = lerp(1, 0.66, sstep(0.4, 1.0, sl)), w2 = w * k, h2 = hh * k;
      s.size(i, w2, h2); s.move(i, x, g(x) - (h2 * 0.66 + sl * w2 * 0.26));
    } }
  const floorY = (x) => g(x);
  // trees along the far edge of our field, thinned where the scenes are
  { const L = W.layer(-7, { cap: 160, page: 5 }); W.scatter(L, ['tr0', 'tr1', 'tr2', 'tr3', 'tr4', 'tr6'], -30, 300, [7, 16], [5, 8], (x) => g(x) - 0.2, { sink: 0.03, sway: 0.006, shadow: 0.3, shadowW: 1.1, avoid: [[86, 126], [186, 212], [-6, 18]] }); }
  // bushes and grasses strewn over the floor, far to near
  const UG = W.layer(-5.5, { cap: 260 });
  strew(W, UG, 110, -30, 300, -6.8, -4.2, (R) => { const k = R(); return k < 0.55 ? { n: ['sb0', 'sb1', 'sb4', 'sb3'][(R() * 4) | 0], h: 0.8 + R() * 0.8, sway: 0.02 } : k < 0.85 ? { n: ['sb2', 'sb7'][(R() * 2) | 0], h: 0.8 + R() * 0.6, sway: 0.05 } : { n: ['sb5', 'sb6'][(R() * 2) | 0], h: 0.5 + R() * 0.5 }; }, floorY, { shadow: 0.3, dir: -1, len: 2.2, avoid: [[93, 121], [188, 206]] });
  W.tufts(['sb2', 'sb7', 'sb3', 'sb2', 'sb0'], -30, LEN + 30, [-4.2, -0.4], 950, [0.55, 1.15], { sway: 0.06, bright: 0.95, dens: (x) => (x > 300 && x < 345 ? 0.4 : 1) });
  // ---- the launch field: the balloonist's trailer and his picnic
  // the middle wind's wisps (z -3 to -6.8): made here, behind the balloon in draw order too. Made with the other wisps after
  // the balloon, they were drawn over the envelope and a strip across it made the balloon look see-through (r2 critH-4)
  const WSN = W.layer(-4.5, { cap: 10, dynamic: true, page: 4 });
  const SC = W.layer(-4, { cap: 80, page: 5 });
  SC.put('sh5', -1.5, g(-1.5) - 0.06, 1.5, { contact: 1, gy: g(-1.5) + 0.03 });
  SC.put('sh6', 12.5, g(12.5) - 0.02, 0.55, { contact: 0.6, gy: g(12.5) + 0.02 });
  SC.put('fm4', 18, g(18) - 0.1, 1.6, { contact: 1, gy: g(18) + 0.03 });
  // ---- the first farm: the girl with the kite, the farmhouse and the washing line
  const FX = { house: 121, barn: 104, line: 113, girl: 97 };
  SC.put('fm1', FX.barn, g(FX.barn) - 0.15, 5.2, { contact: 1, gy: g(FX.barn) + 0.04, dz: -2.4 });
  SC.put('fm0', FX.house, g(FX.house) - 0.15, 5.4, { contact: 1, gy: g(FX.house) + 0.04, dz: -2.2 });
  SC.put('fm3', FX.house + 6.5, g(FX.house + 6.5) - 0.1, 2.6, { contact: 1, gy: g(FX.house + 6.5) + 0.03, dz: -1.6 });
  SC.put('fm5', FX.line - 6, g(FX.line - 6) - 0.05, 1.1, { contact: 0.7, gy: g(FX.line - 6) + 0.02, dz: 0.6 });
  SC.put('an6', FX.house - 3.5, g(FX.house - 3.5) - 0.03, 0.5, { contact: 0.8, gy: g(FX.house - 3.5) + 0.02, dz: 0.5 });
  SC.put('an7', FX.house + 2.5, g(FX.house + 2.5) - 0.03, 0.7, { contact: 0.8, gy: g(FX.house + 2.5) + 0.02, dz: 0.9 });
  SC.put('fm2', 84, g(84) - 0.1, 2.4, { contact: 1, gy: g(84) + 0.03, dz: -2 });
  // ---- the second valley: the village and the wedding
  SC.put('vl0', 214, g(214) - 0.2, 7, { contact: 1, gy: g(214) + 0.04, dz: -3.2 });
  SC.put('vl1', 222, g(222) - 0.15, 4.2, { contact: 1, gy: g(222) + 0.04, dz: -3 });
  SC.put('vl2', 176, g(176) - 0.1, 6.5, { contact: 1, gy: g(176) + 0.04, dz: -3.4 });
  SC.put('fm4', 182, g(182) - 0.1, 1.4, { contact: 1, gy: g(182) + 0.03, flip: true });
  // ---- the landing field: the canoe lying in the long grass, the ground crew's trailer, a fire
  SC.put('sh0', 341, g(341) - 0.2, 6.5, { contact: 1, gy: g(341) + 0.04, dz: -3, sway: 0.004 });
  SC.put('sh1', 330, g(330) - 0.1, 1.9, { dz: -1.2, sway: 0.03 }); SC.put('sh2', 336, g(336) - 0.1, 1.5, { dz: -0.8, sway: 0.03 }); SC.put('sh1', 347, g(347) - 0.1, 2.0, { dz: -1.5, flip: true, sway: 0.03 });
  SC.put('sh5', 326, g(326) - 0.06, 1.5, { contact: 1, gy: g(326) + 0.03, dz: -0.6, flip: true });
  SC.put('firepit', 324, g(324) - 0.05, 0.37, { dz: 1, root: 0.1, bright: 0.86, contact: 1.05, gy: g(324) + 0.02 });
  SC.put('canoe', 320.5, g(320.5) - 0.27, 0.58, { w: 4.6, contact: 1.15, gy: g(320.5) + 0.02, dz: 0.8, rot: -0.025 });   // sunk into the grass, its keel a little down at the stern end
  { const hs = (k) => { const v = Math.sin(k * 91.7 + 17.3) * 43758.5453; return v - Math.floor(v); };   // grass grown up along the keel, in front of the hull, so it lies IN the field (own hash: the rest of the layout stays)
    const KG = W.layer(-3.0, { cap: 52 });   // (page 1, where the grass paintings are; made after the canoe's layer, so drawn over its keel)
    // a low, uneven fringe that hides the keel, and a few taller clumps standing at different depths in front of it: not a row of
    // the same tuft at even spacing (r2 critH-13)
    for (let k = 0, x = 317.85; x < 323.25; k++, x += 0.13 + hs(k) * 0.2) KG.put(['sb2', 'sb7', 'sb3'][(hs(k + 40) * 3) | 0], x, g(x) - 0.3 - hs(k + 300) * 0.04, 0.2 + hs(k + 80) * 0.12, { dz: hs(k + 120) * 0.08, flip: hs(k + 160) < 0.5, sway: 0.04, bright: 0.72 + hs(k + 320) * 0.1 });
    for (let k = 0, x = 318.1; x < 323; k++, x += 0.45 + hs(k + 500) * 0.8) { const d = hs(k + 520); KG.put(['sb2', 'sb7', 'sb3', 'sb2'][(hs(k + 540) * 4) | 0], x, g(x) - 0.3 - d * 0.08, 0.36 + hs(k + 560) * 0.22, { dz: 0.1 + d * 0.35, flip: hs(k + 580) < 0.5, sway: 0.04, bright: 0.76 + d * 0.12 }); } }
  SC.put('sh4', 312, g(312) - 0.15, 0.9, { contact: 0.8, gy: g(312) + 0.03, dz: 1.2 });
  W.light(324, g(324) + 0.5, -3, [1, 0.62, 0.3], 0.6, 3.5, 0.15);
  W.particles({ n: 18, kind: 1, follow: false, x0: 324, box: [0.5, 5, 0.2], y0: g(324) + 0.6, z0: -3, vel: [0.25, 0.4], wob: [0.3, 0, 0.7], size: [0.3, 0.8], col: [0.8, 0.76, 0.74], alpha: 0.12, rise: 1 });   // the fire's smoke
  W.particles({ n: 14, kind: 1, follow: false, x0: FX.house + 1.1, box: [0.6, 6, 0.2], y0: g(FX.house) + 5.2, z0: -6.2, vel: [0.35, 0.45], wob: [0.3, 0, 0.7], size: [0.4, 1.0], col: [0.86, 0.82, 0.8], alpha: 0.12, rise: 1 });   // the farmhouse chimney
  // the field mists thin out over a taller sheet: from the balloon high above, a 2.2 m sheet's top was a level edge across the
  // hills behind it, as if the land ended in a flat underside over a cloud bank (r3 critK-1)
  W.mist(-6.5, -0.6, 4.4, { fn: g, range: [72, 132], alpha: 0.2, scale: 0.06, speed: 0.03, glow: 0.8 });
  W.mist(-6.5, -0.6, 4.4, { fn: g, range: [166, 230], alpha: 0.18, scale: 0.06, speed: 0.03, glow: 0.8 });
  W.mist(-6.5, -0.6, 2.5, { fn: g, range: [296, LEN + 30], alpha: 0.25, scale: 0.05, speed: 0.02, glow: 1 });
  await W.breathe();

  // ---------------- the scenes' people (dynamic: they react)
  const PL = W.layer(-2.6, { cap: 40, dynamic: true, page: 5 });
  const person = (n, x, h, o = {}) => { const i = PL.put(n, x, g(x) - 0.04, h, { flip: !!o.flip, dz: o.dz || 0, contact: 0.8, gy: g(x) + 0.02 }); return { i, x, h, n, flip: !!o.flip, dz: o.dz || 0 }; };   // its contact shadow is the sprite before it
  const MP = 0.00205, MW = 0.00248;
  const pose = (P, n, x) => { const f = W.F(n), h = SZ(n)[1] * (n.startsWith('wd') ? MW : n.startsWith('od') ? 0.00135 : MP); PL.s.frame(P.i, f, P.flip); PL.s.size(P.i, h * f.aspect, h); if (x !== undefined) { P.x = x; PL.s.move(P.i, x, g(x) - 0.04, PL.z + P.dz); PL.s.move(P.i - 1, x, g(x) + 0.02); } P.n = n; };
  const girl = person('pp0', FX.girl, 1.25), mum = person('pp4', FX.line - 3.6, 1.55, { dz: -0.4 }), farmer = person('pp6', FX.barn + 3.5, 1.68, { dz: -0.6 });
  pose(girl, 'pp0'); pose(mum, 'pp4'); pose(farmer, 'pp6');
  const LDL = W.layer(-3.1, { cap: 4, dynamic: true, page: 4 });
  LDL.put('ld0', FX.line, g(FX.line) - 0.12, 2.5, { contact: 1, gy: g(FX.line) + 0.03, sway: 0.01 });
  const WD = { x: 196 };
  const wed = [['wd5', 196, 2.9, -0.7], ['wd6', 202.6, 1.2, -0.9], ['wd4', 190.3, 1.5, 0], ['wd1', 192.6, 1.55, 0.1], ['wd0', 196.1, 1.72, 0.25], ['wd2', 199.4, 1.42, 0.1], ['wd3', 201.4, 1.62, 0.3]].map(([n, x, h, dz]) => { const P = person(n, x, h, { dz }); if (n !== 'wd5' && n !== 'wd6') pose(P, n); return P; });
  { const L = W.layer(-3.8, { cap: 4, page: 5 }); L.put('wd8', 196.1, g(196.1) + 2.3, 0.62, { ay: 0.5, sway: 0.01 }); }   // the paper lanterns hang under the arch, not in the air beside it
  W.light(196.1, g(196.1) + 2.2, -3.6, [1, 0.72, 0.4], 0.5, 3, 0.1);
  // ---- the ground crew: Grandpa's friend's old dog, waiting by the trailer
  const dog = person('od4', 328.5, 0.9, { flip: true, dz: 0.6 }); pose(dog, 'od4');
  await W.breathe();

  // ---------------- the cloud bank (in the balloon's own depth, a little behind and a little in front)
  const BKL = W.layer(-1.6, { cap: 40, page: 4 });
  for (let x = BANK[0] - 2; x < BANK[1] + 4; x += 6 + R() * 3) BKL.put(Math.floor(x) % 3 ? 'cl0' : 'cl6', x, 29.6 + (R() - 0.5) * 1.5, 4.5 + R() * 1.5, { ay: 0.5, flip: R() < 0.5, drift: 0.04, bright: 1.1 });   // the lit top of the bank: billows (the flat lenticular 'cl1' here, warm and shaded underneath, read from above as a strip of fields floating on the cloud: r3 critK-1)
  for (let x = BANK[0]; x < BANK[1] + 2; x += 7 + R() * 4) BKL.put(R() < 0.6 ? 'cl6' : 'cl0', x, 26.6 + (R() - 0.5) * 1.2, 5.5 + R() * 2, { ay: 0.5, flip: R() < 0.5, drift: 0.05, bright: 0.96 });   // its body, shadowed underneath (not so dark that it reads as smoke)
  for (let x = BANK[0] + 3; x < BANK[1]; x += 9 + R() * 5) BKL.put('cl1', x, 24.4 + R() * 0.8, 3 + R(), { ay: 0.5, flip: R() < 0.5, drift: 0.06, bright: 1.0, alpha: 0.9 });   // ragged underside
  // ---------------- the family's balloon, and the crow before it lands
  const FL = W.layer(-9, { cap: 2, dynamic: true, page: 4 });
  const fam = { i: FL.put('fam0', 0, -999, 5.4, { ax: 0.5, ay: 0, alpha: 0 }), on: false, done: false, x: 0, y: 0, t: 0, wave: 0 };
  const CRL = W.layer(-0.4, { cap: 1, dynamic: true, page: 3 });
  const crowF = CRL.put('bd9', 0, -999, 0.42, { ax: 0.5, ay: 0.5, alpha: 0 });
  await W.breathe();

  // ---------------- the balloon (z 0): balloon, glow, crew, crow on the rim, near side, flame, kite, cap
  const BLs = W.layer(-0.05, { cap: 1, dynamic: true }); const SH = BLs.put('shadow', 0, -999, 0.5, { w: 3, ay: 0.5, mode: 3, alpha: 0 });
  const BL = W.layer(0, { cap: 24, dynamic: true, page: 3 });
  const iBal = BL.put('balloon', 0, 0, BH, { ax: 0.5, ay: 0.5, root: 0 });   // root 0: the default foot fade frayed the basket's bottom into a dark dripping fringe in mid-air
  const iGlow = BL.put('envG', 0, 0, BH, { ax: 0.5, ay: 0.5, mode: 1, alpha: 0 });
  const iB = BL.put('cb0', 0, 0, 0.8, { ax: 0.5, ay: 0 }), iC = BL.put('cc0', 0, 0, 0.8, { ax: 0.5, ay: 0 }), iM = BL.put('cm0', 0, 0, 0.6, { ax: 0.5, ay: 0 });
  const iCrow = BL.put('bd5', 0, -999, 0.4, { ax: 0.5, ay: 0, alpha: 0 });
  const iFront = BL.put('balF', 0, 0, BH, { ax: 0.5, ay: 0.5, root: 0 });
  const iFl = BL.put('flame0', 0, 0, 0.9, { ax: 0.5, ay: 0, mode: 1, alpha: 0 });
  const iStr = BL.put('str', 0, -999, 1, { ax: 0.5, ay: 0, alpha: 0 });
  const iKite = BL.put('bt4', 0, -999, 0.7, { ax: 0.5, ay: 0.5, alpha: 0 });
  const iCap = BL.put('cb3', 0, -999, 0.44, { ax: 0.5, ay: 0.5, alpha: 0 });
  const iItem = BL.put('bt6', 0, -999, 0.2, { ax: 0.5, ay: 0.5, alpha: 0 });
  const burnL = W.light(0, -999, 0.4, [1, 0.62, 0.3], 0, 3.2, 0.2);
  W.puffs(['xpetal0', 'xpetal1', 'xleaf0', 'xleaf2'], 120);
  const PET = new Pool(W, -2.2, 120, 'xpetal0', 0, undefined, 1);
  await W.breathe();

  // ---------------- the wind made visible: leaves low, seed down and small birds drifting west, streaming wisps high
  const leaves = W.particles({ n: 80, kind: 6, bits: ['xleaf0', 'xleaf1', 'xleaf2', 'xleaf3'], box: [56, 13.5, 12], y0: 0.5, z0: -6.5, vel: [V_LOW, -0.15], wob: [0.6, 0.5, 0.9], size: [0.14, 0.24], lit: 1, seed: 3 });
  const seeds = W.particles({ n: 50, kind: 6, bits: ['xseed'], box: [56, 7, 12], y0: LOW_TOP + 0.5, z0: -6.5, vel: [V_WEST, 0.05], wob: [0.8, 0.5, 0.7], size: [0.1, 0.18], lit: 1, seed: 11 });
  const motes = W.particles({ n: 60, kind: 1, box: [56, 16, 14], y0: HIGH_BOT + 0.5, z0: -9, vel: [V_HIGH, 0], wob: [0.4, 0.3, 0.6], size: [0.03, 0.06], col: [1, 0.95, 0.85], alpha: 0.55, tw: 1.5, twAmt: 0.5, seed: 17 });
  const WSF = W.layer(3.2, { cap: 8, dynamic: true, page: 4 });   // (WSN, the middle wisps, is made with the near land: see there)
  const wisps = [];
  for (let k = 0; k < 18; k++) wisps.push({ L: WSP, i: WSP.put('cl2', 0, -999, 1, { ax: 0.5, ay: 0.5, alpha: 0 }), t: 99, life: 1, front: false, z0: -9, z1: -30 });
  for (let k = 0; k < 10; k++) wisps.push({ L: WSN, i: WSN.put('cl2', 0, -999, 1, { ax: 0.5, ay: 0.5, alpha: 0 }), t: 99, life: 1, front: false, z0: -3, z1: -6.8 });
  for (let k = 0; k < 8; k++) wisps.push({ L: WSF, i: WSF.put('cl2', 0, -999, 1, { ax: 0.5, ay: 0.5, alpha: 0 }), t: 99, life: 1, front: true });
  const WN = ['cl2', 'cl3', 'cl4', 'cl5', 'cl7', 'cl8', 'cl9'], LWK = (90 + 2 * 24) / 90;   // the soft twins 'lw<name>': their padding around the wisp
  // ---------------- the near lip of the land (low, so a climbing basket is never hidden behind it), with dark hedge and grass
  const gN = (x) => Math.min(0.55 * g(x), g(x)) - 2.6;
  { const L = W.layer(0.8, { cap: 260 }); strew(W, L, 110, -30, LEN + 30, 0.8, 4.6, (R) => { const k = R(); return k < 0.6 ? { n: ['sb2', 'sb7', 'sb3'][(R() * 3) | 0], h: 0.7 + R() * 0.7, sway: 0.05, bright: 0.85 } : { n: ['sb0', 'sb1', 'sb4'][(R() * 3) | 0], h: 0.8 + R() * 0.8, sway: 0.02, bright: 0.8 }; }, (x, z) => lerp(g(x), gN(x), clamp(z / 5.5, 0, 1)), { shadow: 0.25, dir: -1, len: 2, avoid: [[300, 340]] }); }
  W.ridge({ z: 5.5, fn: gN, step: 0.3, top: v3('#5a3c1e'), bot: v3('#1c1210'), gradH: 2.4, grain: 0.04, ns: 0.15 });
  banks(W, 'hedge', 5.55, gN, 0, 4.6, { page: 2, bright: 0.5, sink: 0.6 });
  // ---------------- the foreground: tree crowns passing close below when the balloon is low
  { const FG = W.layer(7, { cap: 60, page: 5 }); for (let x = -20; x < LEN + 20; x += 9 + R() * 14) { if ((x > 92 && x < 124) || (x > 186 && x < 210) || (x > 300 && x < 344)) continue; FG.put(['fg0', 'fg1', 'fg2'][(R() * 3) | 0], x, gN(x) - 2.8 - R() * 1.5, 4 + R() * 2, { flip: R() < 0.5, bright: 0.55, sway: 0.01 }); } }
  await W.breathe();

  // ---------------- what happens along the way
  const crew = { b: 'cb0', c: 'cc0', m: 'cm0', bT: 0, cT: 0, mT: 0 };
  const set = (who, n, t) => { crew[who] = n; crew[who + 'T'] = t; };
  const E = {
    hat: { st: 0, t: 0, x: 0, y: 0, vx: 0, vy: 0, rot: 0, caught: 0 },
    kite: { st: 0, t: 0, x: FX.girl - 4, y: 9, gx: FX.girl, back: false },
    sock: { st: 0, t: 0 },
    crow: { st: 0, t: 0, x: 0, y: 0 },
    wed: { st: 0, t: 0, n: 0 },
    tea: { st: 0, t: 0 },
    close: 0,
  };
  const C0 = () => (W.fx.S && W.fx.S.bl && W.fx.S.bl.C) || {};
  const say = (t, d) => { const c = C0(); if (c.say) c.say(t, d); };
  const hint = (t, d) => { const c = C0(); if (c.hint) c.hint(t, d); };
  const BW2 = BH * W.F('balloon').aspect * 0.42;   // half the envelope's painted width (the sprite has a little margin)
  // where the caption goes: decided once as each caption appears, and held while it shows: the bottom slot if the balloon is clear
  // of it (or in a close shot of the crew), else the top band (body.seated, which world.js clears every frame before the ticks).
  // The camera then keeps the slot clear: under a top caption it rises until the envelope's crown is below it, over a bottom one it
  // drops until the basket is above it (S.capLiftT, metres, eased in camera()). The lift is steered gently from the frame actually on
  // screen, so the eased camera's lag never makes it overshoot or swing between the two.
  const CPS = { on: '', top: false, h: 0, l: 0, r: 0, b: 0, bad: 0, sw: false };
  function capPlace(S, F, rc, dt, rcB) {
    const el = document.getElementById('story'), H = innerHeight;
    if (!el || !(parseFloat(el.style.opacity || '0') > 0.05) || !el.textContent) {
      // a top caption fades out where it is: world.js drops body.seated as soon as the fade starts, and the fading text fell back to
      // the bottom slot, over the basket and the riders (r4 adv2-13)
      if (el && CPS.top && parseFloat(getComputedStyle(el).opacity) > 0.01) document.body.classList.add('seated');
      CPS.on = ''; S.capLiftT = 0; S.capSideT = 0; return; }
    const r = el.getBoundingClientRect(); CPS.h = r.height;
    if (!CPS.top) { CPS.l = r.left; CPS.r = r.right; CPS.b = r.bottom; }
    if (innerWidth / H > 1.15) {   // a wide screen: the caption stays low and the balloon steps aside, out of the caption's column
      const ppmW = H / (2 * S.bcD * Math.tan(W.gfx.cam.fov * Math.PI / 360)), kW = Math.min(1, dt * 3.5) / ppmW, slotT = CPS.b - CPS.h - 10;
      if (CPS.on !== el.textContent) { CPS.on = el.textContent; CPS.top = false; CPS.side = (rc[0] + rc[2]) / 2 >= innerWidth / 2 ? 1 : -1; }
      const yOv = rc[3] > slotT && rc[1] < CPS.b + 8, room = CPS.side > 0 ? innerWidth - 36 - rc[2] : rc[0] - 36;   // never past the frame's edge
      const rx = slotT > rcB[1] ? rcB : rc;   // what is level with the caption: the basket only, or the envelope too
      const need = yOv ? (CPS.side > 0 ? CPS.r + 26 - rx[0] : rx[2] - (CPS.l - 26)) : -1e3;
      let st = S.capSideT || 0;
      if (room < 0) st += CPS.side * -room * kW * 2;   // pushed too far: back a little
      else if (need > 0) st -= CPS.side * Math.min(need, room * 0.6) * kW;   // (and hold at the edge if that is all the room there is)
      else if (st) st -= Math.sign(st) * Math.min(Math.abs(st), Math.min(-need, 40) * kW * 0.5);
      S.capSideT = clamp(st, -8, 8); S.capLiftT = 0; return;
    }
    S.capSideT = 0;
    const ovx = Math.min(CPS.r, rc[2]) > Math.max(CPS.l, rc[0]), slotTop = CPS.b - CPS.h - 10, topBot = H * 0.13 + CPS.h + 16;
    const ppm = H / (2 * S.bcD * Math.tan(W.gfx.cam.fov * Math.PI / 360)), sh = (S.capLift || 0) * ppm;   // (judged as if unlifted)
    const needLo = ovx ? Math.max(0, rc[3] - sh - slotTop + 6) : 0, needHi = ovx ? Math.max(0, topBot - rc[1] + sh) : 0;   // px the camera would have to move for each slot
    // held upright, a caption that would cover the basket goes up over the envelope at once, even in a close shot: the faces stay clear (r8 adv13-2)
    const tall = innerWidth / H < 0.8;
    if (CPS.on !== el.textContent) { CPS.on = el.textContent; CPS.top = needLo > 0 && (tall || (needHi < needLo && F.closeK < 0.5)); CPS.bad = 0; CPS.sw = false; S.capLiftT = S.capLift || 0; }
    // if the slot chosen cannot be cleared (the frame is out of room), change once to the other when that one is easier
    CPS.bad = (CPS.top ? topBot - rc[1] : rc[3] - slotTop + 6) > 24 && ovx ? (CPS.bad || 0) + dt : 0;   // still in the way, on screen
    if (CPS.bad > 1.6 && !CPS.sw && (CPS.top ? needLo < needHi && !tall : needHi < needLo && (F.closeK < 0.5 || tall))) { CPS.top = !CPS.top; CPS.sw = true; CPS.bad = 0; S.capLiftT = 0; }
    const k = Math.min(1, dt * 2.2) / ppm;
    let lt = S.capLiftT || 0;
    if (CPS.top) {
      document.body.classList.add('seated'); if (el.style.bottom) el.style.bottom = '';
      const err = ovx ? rc[1] - topBot : 1e3; lt = err < 0 ? lt - err * k : Math.max(0, lt - Math.min(err, 40) * k * 0.5);
      S.capLiftT = clamp(lt, 0, 4);
    } else {
      document.body.classList.remove('seated');   // (a top caption still fading out when this one came)
      const err = ovx ? slotTop - 6 - rc[3] : 1e3; lt = err < 0 ? lt + err * k : Math.min(0, lt + Math.min(err, 40) * k * 0.5);
      if (F.closeK < 0.5 && rc[1] < 10 && lt < 0) lt = Math.min(0, lt + (10 - rc[1]) * k);   // but never by pushing the envelope's crown off the top
      S.capLiftT = clamp(lt, -2.5, 0);
    }
  }

  // the cap: the gust takes it the first time the balloon reaches the fast wind; space sends Moss up for it, or the camper grabs it
  const hatI = W.interact({ x: () => (W.fx.S ? W.fx.S.px : 0), r: 99, hint: 'Moss, catch it!', y: 0, when: () => E.hat.st === 1, onAct: (S) => { E.hat.caught = 1; } });
  // the kite: hand it back to her, low over her field (in reach whenever she is under the basket: she runs to keep up)
  const kiteI = W.interact({ x: () => E.kite.gx, r: 3.4, hint: 'hand back the kite', y: 0, when: (S) => E.kite.st === 2 && S.bl.y - g(S.bl.x) < 4.5, onAct: (S) => { E.kite.st = 3; E.kite.t = 0; } });
  // (the tea waits while the crow lands and Moss's 'space · Moss says something' hint is up: its prompt lay on that hint, and space
  // would have poured tea instead of the bark the hint asks for: r5 adv6-4)
  const teaI = W.interact({ x: () => (W.fx.S ? W.fx.S.px : 0), r: 99, hint: 'a cup of tea', y: 0, when: (S) => E.tea.st === 0 && S.bl.mode === 'fly' && S.bl.x > 170 && S.bl.x < 230 && E.wed.st !== 1 && crew.bT <= 0 && !(E.crow.st >= 0.5 && E.crow.st < 2) && !(E.crow.st === 2 && E.crow.t < 6.6), onAct: () => { E.tea.st = 1; E.tea.t = 0; } });
  const waveI = W.interact({ x: () => (W.fx.S ? W.fx.S.px : 0), r: 99, hint: 'wave to them', y: 0, once: false, again: 3, when: (S) => fam.on && abs(fam.x - S.bl.x) < 14 && crew.cT <= 0, onAct: () => { set('c', 'cc2', 2.4); fam.wave = 2.5; audio.chime && audio.chime(); } });
  for (const it of [hatI, kiteI, teaI, waveI]) Object.defineProperty(it, 'y', { get: () => (W.fx.S && W.fx.S.bl ? W.fx.S.bl.y - 0.85 : 0) });   // the prompt floats under the basket, clear of the basket, the crew and what they reach for
  W.fx = {
    S: null,
    liftoff(S) { set('b', 'cb1', 1.6); set('c', 'cc2', 1.8); E.close = 0; },
    bump(S, v) { const F = S.bl, p = at(F, BASKET); W.puff(p[0], p[1] + 0.05, { n: 6, size: 0.25, grow: 1.4, up: 0.5, vx: F.vx * 0.3, spread: 1.6, life: 1, alpha: 0.3 * clamp(v, 0, 1.5), grav: -0.3, z: 0.6, name: 'xleaf0' }); set('c', 'cc1', 1.2); },
    touchdown(S) { const F = S.bl, p = at(F, BASKET); W.puff(p[0], p[1] + 0.05, { n: 10, size: 0.3, grow: 1.4, up: 0.6, vx: 0.4, spread: 2, life: 1.2, alpha: 0.35, grav: -0.3, z: 0.6, name: 'xleaf2' }); set('b', 'cb1', 3); set('c', 'cc2', 3); },
    home(S, C) {
      E.dogRun = 0.001;
      (async () => {
        // (quicker than it was: 2.6 s, 3.2 s and 10 s waits; → or space goes on at any point, see step())
        await wait(C, 1200); set('m', 'cm0', 4); audio.bark({ g: 0.8, lp: 1400 }); await wait(C, 350); audio.bark({ g: 0.6, lp: 1200 });
        await wait(C, 1100); say('His ground crew was waiting in the field, same as always: one old dog, and Grandpa’s canoe lying in the long grass.', 7.5);
        await wait(C, 7000); if (!S.bl || !S.bl.skipped) { if (S.bl) S.bl.skipped = true; C.next && C.next(); }
      })();
    },
    onBark(S) {
      set('m', 'cm0', 1.2);
      if (E.crow.st === 1 || E.crow.st === 2) { E.crow.st = 3; E.crow.t = 0; }
      if (fam.on) fam.wave = 2;
    },
    draw(S, dt) { drawBalloon(S, dt); },
  };
  const wait = (C, ms) => new Promise((res) => { let t = 0; const f = (S, dt) => { t += dt * 1000; if (t >= ms) { const k = W.ticks.indexOf(f); if (k >= 0) W.ticks.splice(k, 1); res(); } }; W.ticks.push(f); });
  const at = (F, uv) => { const c = cos(F.rot), s = sin(F.rot), bw = BH * W.F('balloon').aspect, ox = (uv[0] - 0.5) * bw, oy = (0.5 - uv[1]) * BH, cy = F.y + (BASKET[1] - 0.5) * BH; return [F.x + ox * c - oy * s, cy + ox * s + oy * c]; };
  const crewH = (n) => SZ(n)[1] * (n[1] === 'c' ? MPP.c : n[1] === 'm' ? MPP.m : MPP.b);
  function drawBalloon(S, dt) {
    const F = S.bl, s = BL.s, T = S.t; W.fx.S = S;
    const cyc = F.y + (BASKET[1] - 0.5) * BH;
    for (const i of [iBal, iFront]) { s.move(i, F.x, cyc, 0); s.rot(i, F.rot); }
    s.move(iGlow, F.x, cyc, 0.01); s.rot(iGlow, F.rot); s.size(iGlow, BH * W.F('envG').aspect, BH);
    const fl = F.flame * (0.85 + 0.15 * sin(T * 31) * sin(T * 13));
    s.look(iGlow, clamp(fl * 0.75 + 0.06, 0, 1), 1.0);
    // the crew
    const put = (i, n, seat, extra = 0, bob = 0) => { const f = W.F(n), h = crewH(n), p = at(F, seat), ax = AX[n] !== undefined ? AX[n] : 0.5; s.frame(i, f); s.size(i, h * f.aspect, h); const o = (ax - 0.5) * h * f.aspect; s.move(i, p[0] - o * cos(F.rot) + extra, p[1] - o * sin(F.rot) + bob, 0.02); s.rot(i, F.rot); };
    put(iB, crew.b, SEATS.b, 0, sin(T * 1.3) * 0.008);
    put(iC, crew.c, SEATS.c, 0, sin(T * 1.7 + 1) * 0.01);
    put(iM, crew.m, SEATS.m, 0, (E.hat.jump || 0) + sin(T * 2.3 + 2) * 0.012);
    // the burner: a painted flame, a different painting every few frames, and its light on the crew and the envelope
    { const p = at(F, BURN), f = W.F('flame' + (Math.floor(T * 22) % 6)), h = 0.62 * (0.7 + 0.3 * F.flame); s.frame(iFl, f, (Math.floor(T * 9) % 2) === 1); s.size(iFl, h * f.aspect * 1.1, h); s.move(iFl, p[0], p[1], 0.05); s.rot(iFl, F.rot); s.look(iFl, sstep(0.05, 0.4, F.flame) * (0.9 + 0.1 * sin(T * 40)), 1.15);
      burnL.x = p[0]; burnL.y = p[1] + 0.2; burnL.z = 0.3; burnL.i = 0.75 * fl; }
    // the shadow on the ground: long, thrown left by the low sun
    { const gy = g(F.x), hgt = F.y - gy, k = clamp(1 - hgt / 16, 0, 1); BLs.s.move(SH, F.x - 0.3 - hgt * 0.35, g(F.x - hgt * 0.35) + 0.03, -1.5); BLs.s.size(SH, 3.2 + hgt * 0.15, 0.5 + hgt * 0.02); BLs.s.look(SH, 0.42 * k); }
    // the crew stand out of the occluders in front
    { const a0 = W.gfx.project(F.x, F.y + 0.2, 0), a1 = W.gfx.project(F.x + 1.4, F.y + 1.9, 0); U.uOccA.value.set(a0[0], a0[1], Math.max(0.005, a1[0] - a0[0]), Math.max(0.005, a1[1] - a0[1])); U.uOccB.value.set(-9, -9, 0.01, 0.01); }
    // camera closeness eases toward what the moments want
    F.closeK = lerp(F.closeK, E.close > 0 ? 1 : 0, ease(dt, E.close > 0 ? 2.2 : 0.6));
    F.lowK = lerp(F.lowK || 0, E.low > 0 ? 1 : 0, ease(dt, 1.2));   // a moment on the ground: frame the basket and the people below it together
  }
  // ---------------- everything that moves on its own, and the moments
  W.ticks.push((S, dt, T) => {
    const F = S.bl; if (!F) return; W.fx.S = S;
    const hA = F.y - g(F.x);
    for (const who of ['b', 'c', 'm']) { if (crew[who + 'T'] > 0) { crew[who + 'T'] -= dt; if (crew[who + 'T'] <= 0) crew[who] = null; } }
    E.close = Math.max(0, E.close - dt); E.low = Math.max(0, (E.low || 0) - dt);
    // idle poses: the pilot's hand on the burner valve; the camper and Moss look down when the land is near and lively
    const low = hA < 9 && F.mode === 'fly';
    if (!crew.b) crew.b = 'cb0';
    if (!crew.c) crew.c = low ? 'cc1' : 'cc0';
    if (!crew.m) crew.m = low || (MUR.near > 0.5) ? 'cm5' : 'cm0';
    if (E.sock.st === 1) crew.m = crew.mT > 0 ? crew.m : 'cm3';
    // ---- the hat
    const H = E.hat;
    if (H.st === 0 && F.mode === 'fly' && F.x > 30 && F.y > HIGH_BOT - 0.5 && F.x < 160) {
      H.st = 0.5; H.t = 0; E.close = 9;   // the camera draws in first; then the gust
    }
    if (H.st === 0.5) { H.t += dt; if (H.t > 1.4) { H.st = 1; H.t = 0; const p = at(F, [SEATS.b[0] + 0.02, 0.78]); H.x = H.x0 = p[0] - F.x; H.y = H.y0 = p[1] - F.y; H.rot = 0; set('b', 'cb2', 99); set('c', 'cc1', 2.4); SFX.vent(); } }
    if (H.st === 1) {   // it tumbles forward over the basket; space sends Moss up for it
      H.t += dt; const u = Math.min(1, H.t / 2.6); H.x = H.x0 + 1.15 * u + 0.55 * sin(Math.PI * u); H.y = H.y0 + 1.15 * sin(Math.PI * u) - 0.45 * u; H.rot += dt * 5;   // it sails up over the basket and drops toward Moss
      const mp = at(F, [SEATS.m[0], 0.79]);
      if (H.caught || H.t > 2.6) {
        H.st = 2; H.t = 0; H.by = H.caught ? 'm' : 'c';
        set('m', 'cm2', 2.8); if (H.by === 'm') { audio.bark({ g: 0.5 }); H.jump = 0.001; }   // a leap for it on space; else it drops and he snaps it out of the air anyway
      }
      BL.s.frame(iCap, W.F('cb3')); BL.s.move(iCap, F.x + H.x, F.y + H.y, 0.06); BL.s.rot(iCap, sin(H.rot) * 0.6); BL.s.look(iCap, 1);   // it moves with the basket: the gust is felt, not watched from outside
    } else if (H.st === 2) {   // caught; handed back; the cap goes back on; everyone laughs
      H.t += dt; BL.s.look(iCap, 0);
      if (H.jump !== undefined) { H.jump = H.t < 0.5 ? sin(H.t / 0.5 * Math.PI) * 0.14 : 0; }
      if (H.t > 2.6 && crew.b === 'cb2') { set('b', 'cb5', 2.8); set('c', 'cc2', 2.6); set('m', 'cm0', 2.6); H.jump = 0; }
      if (H.t > 6) { H.st = 3; set('b', 'cb1', 2); }
    }
    // ---- the kite: she flies it from her field; as the balloon passes, it tugs loose and tangles in the ropes
    const K = E.kite;
    { const s = BL.s;
      if (K.st === 0) {
        K.x = K.gx - 3 + sin(T * 0.7) * 0.8; K.y = g(K.gx) + 8 + sin(T * 1.1) * 0.6;
        if (F.mode === 'fly' && F.x > K.gx - 14 && F.x < 126 && hA < 18) { K.st = 1; K.t = 0; pose(girl, 'pp0'); set('c', 'cc1', 2.5); }
      } else if (K.st === 1) {   // up into the ropes
        K.t += dt; const p = at(F, KITE_AT), k = sstep(0, 2.2, K.t); K.x = lerp(K.x, p[0], k * 0.2); K.y = lerp(K.y, p[1], k * 0.2);
        if (K.t > 2.4) { K.st = 2; K.t = 0; E.close = 3.5; hint(C0().touch ? 'drift down low over her and tap' : 'drift down low over her field  ( ↓ )  and hand the kite back', 7); pose(girl, 'pp0'); }
      } else if (K.st === 2) {   // hanging off the basket; she follows below, worried
        K.t += dt; const p = at(F, KITE_AT); K.x = p[0] + sin(T * 2.1) * 0.08; K.y = p[1] + sin(T * 2.7) * 0.06;
        const tx = clamp(F.x + 3.2, 90, 124); if (hA < 7 && abs(F.x - K.gx) < 9) E.low = Math.max(E.low, 0.6); K.gx = lerp(K.gx, tx, ease(dt, 1.5)); pose(girl, abs(K.gx - tx) > 0.4 ? 'pp1' : 'pp0', K.gx);
        if (F.x > 134) { K.st = 4; K.t = 0; K.back = false; }   // drifted past: let it go, and the wind takes it down to her
      } else if (K.st === 3 || K.st === 4) {   // handed down (3) or let go to flutter back (4)
        K.t += dt;
        if (K.st === 3) { set('c', 'cc5', 1.4); const p = at(F, [0.82, 0.88]); K.x = lerp(K.x, K.gx + 0.3, ease(dt, 3)); K.y = lerp(K.y, g(K.gx) + 1.5, ease(dt, 3)); if (K.t < 0.1) E.low = 4.5; }
        else { K.x = lerp(K.x, K.gx + 0.4, ease(dt, 0.5)); K.y = lerp(K.y, g(K.gx) + 1.5, ease(dt, 0.4)); }
        if (K.t > (K.st === 3 ? 1.5 : 6)) { const handed = K.st === 3; K.st = 5; K.t = 0; pose(girl, 'pp2'); set('c', 'cc2', 2.8); set('m', 'cm0', 2.8); audio.chime();
          PET.emit(K.gx, g(K.gx) + 1.2, { n: 14, name: 'xleaf2', spread: 0.5, up: 2.2, vs: 1, grav: -1.4, size: 0.14, life: 2.6, spin: 5, drag: 0.7, wob: 0.5, dz: -0.4 });   // she jumps; the leaves she kicks up
          if (handed) { E.low = Math.max(E.low, 3.5); say('He leaned right out of the basket and put the kite back in her hands. She ran the whole field with it.', 8); } }
      } else if (K.st === 5) { K.t += dt; if (K.t > 3.2 && girl.n === 'pp2') pose(girl, 'pp3'); }
      const show = K.st < 5;
      s.frame(iKite, W.F(K.st === 2 || K.st === 1 ? 'bt4' : 'bt3')); s.size(iKite, 0.75 * W.F('bt3').aspect, 0.75); s.move(iKite, K.x, K.y, K.st >= 1 ? 0.1 : -2.4); s.look(iKite, show ? 1 : 0); s.rot(iKite, K.st === 0 ? sin(T * 1.3) * 0.2 : sin(T * 2) * 0.1);
      if (K.st === 0) {   // the string, from her hand up to the kite
        const hx = K.gx + 0.18, hy = g(K.gx) + 1.0, dx = K.x - hx, dy = K.y - hy, L = Math.hypot(dx, dy);
        s.move(iStr, hx, hy, -2.4); s.size(iStr, 0.035, L); s.rot(iStr, -Math.atan2(dx, dy)); s.look(iStr, 0.8);
      } else s.look(iStr, 0);
    }
    // ---- the washing line: low over it, Moss snatches a sock; she shakes her fist, laughing
    { const SK = E.sock;
      if (SK.st === 0 && F.mode === 'fly' && abs(F.x - FX.line) < 3.2 && hA < 3.6) { SK.st = 1; SK.t = 0; LDL.s.frame(1, W.F('ld1')); set('m', 'cm3', 6); pose(mum, 'pp5'); E.low = 4; audio.bark({ g: 0.4 }); }
      if (SK.st === 0 && abs(F.x - FX.line) < 12 && hA < 8) pose(mum, 'pp4');
      if (SK.st === 1) { SK.t += dt; if (SK.t > 2.5 && mum.n === 'pp5') pose(mum, 'pp4'); if (SK.t > 6) { SK.st = 2; set('c', 'cc6', 1.6); } }
      if (abs(F.x - FX.barn) < 10 && hA < 10 && !farmer.waved) { farmer.waved = true; set('b', 'cb5', 2); } }
    // ---- the crow: it lands on the rim over the second ridge; Moss eyes it; a bark (space), or a while, sends it off
    { const CR = E.crow, cs = CRL.s;
      if (CR.st === 0 && F.mode === 'fly' && F.x > 136 && F.x < 168) { CR.st = 0.5; CR.t = 0; CR.x = F.x - 9; CR.y = F.y + 4; }
      if (CR.st === 0.5) {   // flying in
        CR.t += dt; const p = at(F, PERCH), k = sstep(0, 2.6, CR.t); CR.x = lerp(F.x - 9, p[0], k); CR.y = lerp(F.y + 4, p[1] + 0.02, k) + sin(k * Math.PI) * 0.8;
        cs.frame(crowF, W.F(Math.floor(T * 8) % 2 ? 'bd8' : 'bd9')); cs.size(crowF, 0.5 * W.F('bd9').aspect, 0.5); cs.move(crowF, CR.x, CR.y, -0.4); cs.look(crowF, 1);
        if (CR.t > 2.6) { CR.st = 1; CR.t = 0; cs.look(crowF, 0); E.close = 7; SFX.caw(1); }
      } else if (CR.st === 1 || CR.st === 2) {   // perched: Moss stares; the crow tilts its head, caws
        CR.t += dt; set('m', 'cm1', 0.2);
        const fr = CR.t % 4 < 1.4 ? 'bd5' : CR.t % 4 < 3 ? 'bd6' : 'bd7';
        if (fr === 'bd7' && !CR.cawed) { CR.cawed = true; SFX.caw(1); } if (fr !== 'bd7') CR.cawed = false;
        const p = at(F, PERCH), f = W.F(fr); BL.s.frame(iCrow, f); BL.s.size(iCrow, 0.42 * f.aspect, 0.42); BL.s.move(iCrow, p[0], p[1] - 0.04, 0.015); BL.s.rot(iCrow, F.rot); BL.s.look(iCrow, 1);
        if (CR.t > 2 && CR.st === 1) { CR.st = 2; hint(C0().touch ? 'tap · Moss says something' : 'space · Moss says something', 4); }
        if (CR.t > 9) { CR.st = 3; CR.t = 0; }
      } else if (CR.st === 3) {   // off it goes; Moss sneezes, very pleased with himself
        CR.t += dt; BL.s.look(iCrow, 0); if (CR.t < dt * 1.5) { SFX.caw(2); const p = at(F, PERCH); CR.x = p[0]; CR.y = p[1]; set('m', 'cm4', 1.2); set('b', 'cb1', 2); set('c', 'cc2', 1.6); }
        CR.x += (F.vx - 3.5) * dt; CR.y += 2.4 * dt; cs.frame(crowF, W.F(Math.floor(T * 9) % 2 ? 'bd8' : 'bd9'), true); cs.size(crowF, 0.5 * W.F('bd9').aspect, 0.5); cs.move(crowF, CR.x, CR.y, -0.4); cs.look(crowF, clamp(1 - (CR.t - 2) / 1.5, 0, 1));
        if (CR.t > 4) CR.st = 4;
      } }
    // ---- the wedding: low over the field they throw petals up; bells from the church
    { const WE = E.wed, near = abs(F.x - WD.x) < 13 && hA < 10 && F.mode === 'fly';
      if (WE.st === 0 && near) { WE.st = 1; WE.t = 0; E.low = 7; set('b', 'cb5', 2.6); set('c', 'cc2', 3); for (let k = 0; k < 4; k++) SFX.bell(k); say('Down in the valley a wedding was spilling out of the church. They threw their petals up at us.', 8); }
      if (WE.st === 1) {
        WE.t += dt; WE.n -= dt;
        if (WE.n < 0 && WE.t < 7) { WE.n = 0.35; for (const P of [wed[3], wed[5], wed[6]]) PET.emit(P.x, g(P.x) + 1.8, { n: 10, name: R() < 0.5 ? 'xpetal0' : 'xpetal1', spread: 0.6, up: 4.6 + Math.min(4, 10 - hA) * 0.4, vx: F.vx * 0.8, vs: 1.2, grav: -1.1, size: 0.27, life: 3.8, spin: 6, drag: 0.6, wob: 0.6, dz: 1 }); }
        if (WE.t > 2.6 && !WE.sneezed && hA < 7) { WE.sneezed = true; set('m', 'cm4', 1.1); }
        if (WE.t > 9 && !near) WE.st = 2;
      } }
    // ---- tea from the flask: a cup for the camper, eyes closed in the warm
    { const TE = E.tea;
      if (TE.st === 1) { TE.t += dt;
        if (TE.t < 3) { set('b', 'cb4', 0.2); if (TE.t < dt * 1.5) { E.close = 8; } }
        else if (TE.t < 8) { set('b', 'cb1', 0.2); set('c', TE.t < 4.5 ? 'cc3' : 'cc4', 0.2); if (!TE.said) { TE.said = true; say('He poured tea from a dented old flask. It tasted of woodsmoke and honey.', 7); } }
        else TE.st = 2; } }
    // ---- the family in the other balloon, keeping us company over the last ridge
    { const fs = FL.s;
      if (!fam.on && !fam.done && F.x > 226 && F.x < 262) { fam.on = true; fam.x = F.x + 16; fam.y = Math.max(F.y + 1.5, 25); fam.t = 0; }
      if (fam.on) {
        fam.t += dt; const want = fam.t < 22 ? F.x + 6 + sin(fam.t * 0.2) * 2 : fam.x + 6; fam.x = lerp(fam.x, want, ease(dt, 0.25)); fam.y = lerp(fam.y, fam.t < 22 ? Math.max(F.y + 2, g(fam.x) + 9) : fam.y + 1.5, ease(dt, 0.2));   // they leave on the wind, sideways and a little up
        fam.wave = Math.max(0, fam.wave - dt); const near = abs(fam.x - F.x) < 12;
        if (near && !fam.greeted) { fam.greeted = true; fam.wave = 3; set('c', 'cc2', 2.6); set('b', 'cb5', 2.4); set('m', 'cm0', 2); }
        const fr = (fam.wave > 0 || near) && Math.floor(T * 2.4) % 2 ? 'fam1' : 'fam0', fa = clamp(fam.t / 2, 0, 1) * clamp((30 - fam.t) / 3, 0, 1) * sstep(-0.02, 0.06, 1 - W.gfx.project(fam.x, fam.y + 5.1, FL.z)[1]);   // gone before its envelope leaves the top of the frame: never a basket hanging from nothing (r4 adv3-15)
        fs.frame(fam.i, W.F(fr)); fs.size(fam.i, 5.4 * W.F('fam0').aspect, 5.4); fs.move(fam.i, fam.x, fam.y + sin(T * 0.6) * 0.15); fs.look(fam.i, fa);
        if (fam.t > 31) { fam.on = false; fam.done = true; fs.look(fam.i, 0); }
      } }
    // ---- the starlings: a murmuration folding over the evening sky
    { MUR.on = lerp(MUR.on, band(F.x, 258, 312, 10), ease(dt, 0.8)); MUR.near = band(F.x, 276, 298, 4);
      if (MUR.near > 0.6 && !MUR.rushed) { MUR.rushed = true; SFX.rush(4); set('c', 'cc1', 3.5); set('m', 'cm5', 3.5); E.close = 0; }
      const ms = STL.s, cx = MUR.x + (F.x - MUR.x) * 0.25, cy = 30 + sin(T * 0.11) * 3, vis = MUR.on;
      if (vis > 0.01) {
        const t = T * 0.35;
        for (let k = 0; k < birds.length; k++) {
          const b = birds[k], u = b.a * 6.283, v = b.b * 2 - 1;
          // a soft folding blob: two rotating lobes that stretch, pinch and pour into each other
          const r = 6.5 * Math.sqrt(b.c) * (0.75 + 0.25 * sin(t * 0.9 + u * 2)), lob = sin(t * 0.6 + u * 0.5) * 3.5;
          const x = cx + cos(u + t * 0.4) * r * 1.5 + lob + sin(t * 1.3 + v * 3) * 1.2, y = cy + sin(u + t * 0.7) * r * 0.6 + v * 1.2 * cos(t * 0.8 + b.ph) + sin(t * 0.5 + x * 0.08) * 1.5;
          const f = W.F('bd' + (Math.floor(T * 9 + b.ph) % 4));
          ms.frame(b.i, f, cos(u + t * 0.4) < 0); ms.size(b.i, 0.36 * f.aspect, 0.36); ms.move(b.i, x, y); ms.look(b.i, clamp((vis * 1.25 - b.c) * 6, 0, 1) * 0.95);   // the flock gathers bird by bird from its heart outward (all of them half-faded read as a ghostly double exposure)
        }
      } else if (MUR.was) for (const b of birds) ms.look(b.i, 0);
      MUR.was = vis > 0.01; }
    // ---- the old dog runs to meet the basket
    if (E.dogRun) {
      E.dogRun += dt; const tx = F.x + 2.6;
      if (dog.x - tx > 0.2) { const nx = dog.x - Math.min(3.2 * dt, dog.x - tx); pose(dog, 'od' + (Math.floor(E.dogRun * 9) % 4), nx); dog.flip = true; }
      else if (dog.n !== 'od4') { pose(dog, 'od4', dog.x); audio.bark({ g: 0.5, lp: 1000 }); set('m', 'cm0', 3); set('c', 'cc2', 3); set('b', 'cb1', 3); }
    }
    // ---- the wind's wisps
    const inBankNow = (F.bank || 0) > 0.3;
    for (const w of wisps) {
      w.t += dt;
      if (w.t > w.life) {
        const inBank = w.front && (F.bank || 0) > 0.3, hi = R() < 0.62, y0 = inBank ? F.y + 0.5 + R() * 4 : hi ? HIGH_BOT + 1 + R() * 14 : LOW_TOP + 1 + R() * 6, z = w.front ? 3.2 : lerp(w.z0, w.z1, R());
        if (bankAt(S.camX, y0) > 0.3 && !w.front) { w.t = w.life - 0.2; continue; }
        const vw = (z - W.gfx.cam.position.z) * Math.tan(W.gfx.cam.fov * Math.PI / 360) * W.gfx.cam.aspect;
        w.x = S.camX + (R() * 2 - 1) * abs(vw) * 1.1; w.y = y0; w.z = z; w.v = (inBank ? F.vx - 0.6 : hi ? V_HIGH : V_WEST) * (0.85 + R() * 0.35); w.t = 0; w.life = inBank ? 4 + R() * 3 : 9 + R() * 8; w.n = inBank ? (R() < 0.5 ? 'cl6' : 'cl0') : WN[(R() * WN.length) | 0];
        w.h = inBank ? 1.6 + R() * 1.6 : (w.front ? 0.5 : 0.7 + R() * 1.1); w.a = inBank ? 0.6 : (w.front ? 0.35 : 0.5 + R() * 0.35) * (hi ? 1 : 0.5); w.flip = R() < 0.5; w.soft = -1;
        // (the low wisps, over the land, fainter: r3 critJ-8)
      }
      if (!w.n) continue;   // never placed yet (the first spot it tried was inside the cloud bank)
      w.x += w.v * dt; let k = sstep(0, 2, w.t) * sstep(w.life, w.life - 2.5, w.t) * (w.front && !inBankNow ? sstep(0.5, 1.9, abs(w.y - (F.y + 0.9))) : 1);   // a near wisp never draws a band across the faces in the basket
      if (w.front && !inBankNow && k > 0) {   // ... nor across the envelope: drawn in front of it, a flat strip made the balloon look see-through and ruled (r2 critH-4)
        const ww = w.h * W.F(w.n).aspect * 0.65, p0 = W.gfx.project(w.x - ww, w.y - w.h * 0.5, w.z), p1 = W.gfx.project(w.x + ww, w.y + w.h * 0.5, w.z);
        const b0 = W.gfx.project(F.x - BW2, F.y - 0.2, 0), b1 = W.gfx.project(F.x + BW2, F.y + BH + 0.2, 0);
        const gap = Math.max(b0[0] - p1[0], p0[0] - b1[0], b0[1] - p1[1], p0[1] - b1[1]);
        k *= sstep(0, 0.07, gap); }
      // seen from above, against the land, a wisp's crisp painted edge read as a see-through copy of a hill (r4 adv2-5): below the
      // eye line it is drawn with its soft twin (the change waits for a margin, so it never flickers at the horizon)
      { const soft = w.n.startsWith('cl6') || w.n.startsWith('cl0') ? 0 : w.soft === 1 ? +(w.y < S.bcY + 2.5) : +(w.y < S.bcY + 1);
        if (soft !== w.soft) { w.soft = soft; w.L.s.frame(w.i, W.F(soft ? 'lw' + w.n : w.n), w.flip); } }
      { const fn = w.soft ? 'lw' + w.n : w.n, hh = w.h * (w.soft ? LWK * 1.2 : 1); w.L.s.move(w.i, w.x, w.y, w.z); w.L.s.size(w.i, hh * W.F(fn).aspect * 1.3, hh); w.L.s.look(w.i, w.a * k * (w.soft ? 0.85 : 1)); }
    }
    // ---- the particles that show the layers keep to their heights, wherever the camera goes
    leaves.u.uOrigin.value.y = 0.5; seeds.u.uOrigin.value.y = LOW_TOP + 0.5; motes.u.uOrigin.value.y = HIGH_BOT + 0.5; westBirds.u.uOrigin.value.y = LOW_TOP + 1;
    // ---- in the cloud bank: soft and white, and the wind falls away
    F.bank = lerp(F.bank || 0, bankAt(F.x, F.y + 3), ease(dt, 1.5));
    // when the low sun sits right behind the balloon (the run in to the lake), its glare and the god rays would wash out the
    // basket and stamp the envelope's shadow up the sky as a hard shaft: ease both off while the two are close on screen
    const sp = U.uSunScr.value, bp = W.gfx.project(F.x, F.y + 1.2, 0), cam = W.gfx.cam;
    const sunK = sstep(0.12, 0.6, Math.hypot((bp[0] - sp.x) * cam.aspect, bp[1] - sp.y));
    { const post = W.gfx.post; post.uBloom.value *= (1 + F.bank * 0.25) * (0.78 + 0.22 * sunK); post.uSat.value *= 1 - F.bank * 0.15; }
    if (F.bank > 0.4 && !F.hinted.bank) { F.hinted.bank = true; hint('inside the cloud the wind dies: drop below it to keep moving', 5); }
    S.raysK = (1 - F.bank * 0.6) * (0.12 + 0.88 * sunK);
    // the caption keeps off the balloon, envelope and basket (r2 critE-1/E-2/H-2, r3 critJ-6/K-2): low in the frame when that is
    // clear, else at the top, and if the envelope reaches up into the top band the camera rises until the envelope clears it
    if (S.state === 'play' && (F.mode === 'fly' || F.mode === 'tether')) { const p0 = W.gfx.project(F.x - BW2, F.y - 0.25, 0), p1 = W.gfx.project(F.x + BW2, F.y + BH + 0.1, 0);
      const q0 = W.gfx.project(F.x - 1.3, F.y - 0.25, 0), q1 = W.gfx.project(F.x + 1.3, F.y + 2.3, 0);   // the basket, the crew and the burner
      capPlace(S, F, [p0[0] * innerWidth, (1 - p1[1]) * innerHeight, p1[0] * innerWidth, (1 - p0[1]) * innerHeight], dt, [q0[0] * innerWidth, (1 - q1[1]) * innerHeight, q1[0] * innerWidth, (1 - q0[1]) * innerHeight]); }
    else S.capLiftT = S.capSideT = 0;
  });
  W.fx.wait = wait; W.fx.E = E; W.fx.fam = fam; W.fx.MUR = MUR;   // (the test hooks read these)
}

export const balloonDef = {
  // between Goldmeadow and Mirror Lake: Grandpa's old friend flies the camper and Moss over the last hills (def.flight takes the controls)
  id: 'balloon', num: 'III', title: 'Over the Hills', sub: 'by balloon, late afternoon', len: LEN, start: START, end: 99999, endKind: 'flight', flight: BALLOON, audio: BALLOON_AUDIO, surface: 'grass', seed: 83,
  look: { sunZ: -0.55, key: 0.3, rim: 0.85, rays: 0.6, dof: 0, cir: 0, con: 1.07, vig: 0.3, lightK: 1, cook: 0.35, cookS: 0.02, cookV: [0.02, 0.003], cookC: [0.1, 0.07, 0.02] }, fade: '#ffd9a0', fadeIn: '#ffd9a0', windAmt: 0.25,
  ground: balloonGround,
  P: { light: '#ffe2b0', shade: '#2a1c3a', dir: 1,
    pine: ['#2a3a30', '#3f5a40', '#7a8a50', '#c8b070'], leaf: ['#5a3a1a', '#9a5a20', '#d89a38', '#f4d070'], trunk: ['#2a2024', '#7a5a40'],
    rock: ['#5a5058', '#8a8088', '#c8beb0'], grass: ['#8a7030', '#c8a048', '#f0d070'], moss: '#a8a048', snow: ['#9fb8d8', '#d8e6f2', '#ffffff'], cloud: ['#fff0d8', '#c0a0a8'] },
  keys: [
    { at: 0, top: '#5a8ac8', mid: '#e8c8a0', bot: '#ffd8a0', sun: [0.77, 0.68], discC: '#fff0d0', sunR: 0.0001, glow: 0, sunC: '#ffd49a', fog: '#e8c8a4', amb: [1.04, 0.97, 0.88], bloom: 0.95, sat: 1.06, tint: [1.03, 1, 0.95], backMix: 0, rays: 0.55, rim: 0.8, key: 0.3, wind: 0.8 },
    { at: 0.6, top: '#5a8ac8', mid: '#e8c8a0', bot: '#ffd8a0', sun: [0.77, 0.68], discC: '#fff0d0', sunR: 0.0001, glow: 0, sunC: '#ffc488', fog: '#eab894', amb: [1.05, 0.93, 0.84], bloom: 1.0, sat: 1.07, tint: [1.04, 0.99, 0.93], backMix: 0, rays: 0.6, rim: 0.85, key: 0.28, wind: 0.8 },
    { at: 0.84, top: '#5a6aa8', mid: '#f0b890', bot: '#ffd090', sun: [0.72, 0.57], discC: '#fff0c0', sunR: 0.0001, glow: 0, sunC: '#ffb070', fog: '#e4a48a', amb: [1.04, 0.9, 0.85], bloom: 1.0, sat: 1.08, tint: [1.05, 0.98, 0.92], backMix: 1, rays: 0.75, rim: 0.95, key: 0.26, wind: 0.6 },
    { at: 1, top: '#5a6aa8', mid: '#f0b890', bot: '#ffd090', sun: [0.72, 0.57], discC: '#fff0c0', sunR: 0.0001, glow: 0, sunC: '#ffa868', fog: '#d89a86', amb: [1.0, 0.88, 0.88], bloom: 1.0, sat: 1.08, tint: [1.05, 0.97, 0.92], backMix: 1, rays: 0.45, rim: 0.95, key: 0.24, wind: 0.5 },
  ],
  story: [
    { x: START + 0.3, text: 'Grandpa’s old friend with the big moustache was waiting at the field’s edge. Where the map ran out, he said, a balloon still went.', dur: 9 },
    { x: 66, text: 'Up here the wind has floors, he said. Slow at the bottom, quick at the top, and one in the middle that goes home the wrong way.', dur: 9 },
    { x: 236, text: 'He and Grandpa flew this valley every autumn. He still lands by the water, he said, so the lake can see him coming.', dur: 9 },
  ],
  build: balloonBuild,
};
