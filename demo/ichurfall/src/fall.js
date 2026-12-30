// How bodies go down: thrown loose through the air, dropped in a heap, limbs
// flopping on impact and coming to rest wherever they land. Shared by the gods,
// the bosses and the titans.
//
// Each limb chases its pose on a soft spring of its own, so arms, legs and head
// arrive late and overshoot. Once the body is down, humanoid.settle() lays the
// limbs on the floor, so nothing hangs in the air or sinks through it.
import { SPRAWLS, PRONES, FLUNG, BUCKLE, GETUP } from './poses.js';

// Stiffness and damping by part of the body.
const PARTS = { arm: [70, 7], leg: [85, 9.5], head: [90, 9], body: [130, 15] };
const part = (k) => (k[0] === 'l' || k[0] === 'r') && k !== 'roll' ? (/Foot/.test(k) ? 'leg' : 'arm') : k === 'np' || k === 'nw' ? 'head' : 'body';
const CLASS = {};

// Swap left and right, so every way of lying has a mirror image.
export function mirror(p) {
  const o = { ...p };
  for (const k in p) {
    if (/^l[A-Z]/.test(k) && k !== 'lGrip') { const r = 'r' + k.slice(1); o[k] = p[r]; o[r] = p[k]; }
  }
  for (const k of ['hw', 'sw', 'nw', 'hr', 'sr', 'hx']) o[k] = -p[k];
  for (const k of ['FootX', 'FootYaw', 'Aim']) { const l = o['l' + k]; o['l' + k] = -l; o['r' + k] = -o['r' + k]; }
  return o;
}

const any = (list) => list[Math.floor(Math.random() * list.length)];
const maybeMirror = (p) => (Math.random() < 0.5 ? mirror(p) : p);

/**
 * Start (or restart, in a juggle) a fall.
 * forward: pitched onto the face rather than the back. launch: thrown upward.
 * heavy: 0..1, how violent the blow was.
 */
export function beginFall(o, { forward = false, launch = false, heavy = 0.5 } = {}) {
  const was = o.fall;
  o.fall = {
    t: 0, landT: 0, landed: false, rising: 0, side: forward ? 1 : -1, launch, heavy,
    air: maybeMirror(launch ? FLUNG.up : forward ? FLUNG.forward : FLUNG.back),
    rest: maybeMirror(any(forward ? PRONES : SPRAWLS)),
    v: was?.v ?? {}, spin: was?.spin ?? 0, sv: was?.sv ?? 0, roll: was?.roll ?? 0, rollTo: (Math.random() - 0.5) * 30,
    yaw: was?.yaw ?? 0, yawTo: (Math.random() - 0.5) * 50, hop: 0, hv: 0, lift: was?.lift ?? 0, limp: 0, thud: 0,
  };
  if (!forward && Math.random() < 0.35) o.fall.rollTo *= 1.8;
}

/**
 * Advance a fall and pose the body. mode: 'air', 'lie' or 'rise'.
 * Returns the body's height above its resting place, in metres (the bounce).
 */
export function updateFall(o, mode, dt, impact = 0) {
  const f = o.fall, b = o.body;
  f.t += dt;
  f.thud = 0;
  if (mode === 'lie' && !f.landed) {
    f.landed = true;
    f.landT = 0;
    f.thud = Math.min(1, 0.35 + impact / 1400);
    f.hv = Math.min(1.7, impact / 900);
    f.kick = f.hv + 0.6;
  }
  if (mode !== 'lie') f.landed = f.landed && mode === 'rise';
  if (f.landed) f.landT += dt;
  if (mode === 'rise') f.rising += dt;

  // Dropped where he stood: the knees go first, then the rest follows.
  const buckling = mode === 'lie' && f.t < 0.2 && !f.launch && Math.abs(f.spin) < 30;
  const pose = mode === 'air' ? f.air : mode === 'rise' ? GETUP : buckling ? BUCKLE : f.rest;

  const h = Math.min(dt, 1 / 30);
  const up = mode === 'rise';
  const shown = { ...o.shown };
  for (const k in shown) {
    const c = (CLASS[k] ??= part(k));
    let [s, d] = PARTS[c];
    if (up) { s = 170; d = 24; }
    let v = f.v[k] ?? 0;
    v += ((pose[k] - shown[k]) * s - v * d) * h;
    f.v[k] = v;
    shown[k] += v * h;
  }
  // The floor knocks the limbs up and they drop back.
  if (f.kick) {
    const q = f.kick;
    f.kick = 0;
    const r = () => 0.5 + Math.random();
    for (const s of ['l', 'r']) { f.v[s + 'Arm'] += 190 * q * r(); f.v[s + 'Elbow'] += 150 * q * r(); f.v[s + 'FootZ'] += 0.9 * q * r() * -f.side; f.v[s + 'FootY'] += 0.6 * q * r(); }
    f.v.np += 90 * q * r();
    f.v.sp += 60 * q;
  }
  o.shown = shown;

  // Turning over: tumbling in the air, flat on the floor, upright again.
  const target = mode === 'air' ? f.side * Math.min(82, 34 + f.t * 110) : up ? 0 : buckling ? f.side * 10 : f.side * 90;
  const stiff = up ? 120 : mode === 'air' ? 60 : 105, damp = up ? 20 : mode === 'air' ? 9 : 15;
  f.sv += ((target - f.spin) * stiff - f.sv * damp) * h;
  f.spin += f.sv * h;
  if (mode === 'lie' && Math.abs(f.spin) > 93) { f.spin = f.side * 93; f.sv *= -0.2; }
  const ease = 1 - Math.exp(-(up ? 8 : 6) * h);
  f.roll += ((up ? 0 : f.rollTo) - f.roll) * ease;
  f.yaw += ((up || mode === 'air' ? 0 : f.yawTo) - f.yaw) * ease;
  f.limp += ((mode === 'lie' && !buckling ? Math.min(1, f.landT * 4) : 0) - f.limp) * (1 - Math.exp(-14 * h));

  // The bounce.
  if (f.hop > 0 || f.hv > 0) {
    f.hv -= 11 * h;
    f.hop = Math.max(0, f.hop + f.hv * h);
    if (f.hop === 0 && f.hv < 0) { f.hv = -f.hv * 0.3; if (f.hv < 0.35) f.hv = 0; }
  }
  return f.hop;
}

/** Place the fallen body: call after apply(), with the root already placed. */
export function layBody(o, dt, grounded) {
  const f = o.fall, b = o.body;
  b.tumble(f.spin, f.roll);
  b.root.updateMatrixWorld(true);
  // Rest on whatever is lowest, so nothing floats or sinks.
  const lying = Math.min(1, Math.max(0, (Math.abs(f.spin) - 30) / 40));
  const want = -b.lowest(lying);
  const follow = grounded ? 1 - Math.exp(-40 * dt) : 1 - Math.exp(-10 * dt);
  f.lift += ((grounded || want > f.lift ? want : 0) - f.lift) * follow;
  b.raise(f.lift + f.hop);
  b.root.updateMatrixWorld(true);
  if (grounded && lying > 0) b.settle(f.limp * lying, lying);
}
