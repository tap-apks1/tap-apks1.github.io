// Poses in character space (degrees; feet in leg lengths). Left is the lead
// side: facing right on screen, the hips turn toward the camera.
const BASE = {
  hx: 0, hy: 0.93, hz: 0, hp: 4, hw: -38, hr: 0, sp: 6, sw: -4, sr: 0, np: -6, nw: 40,
  lArm: 48, lOut: 12, lAim: 0, lTwist: -8, lElbow: 92, lWrist: 0, lFist: 1,
  rArm: 30, rOut: 14, rAim: 0, rTwist: -14, rElbow: 118, rWrist: 0, rFist: 1,
  tri: 64, triYaw: 0, triSlide: 0, lGrip: 0, shYaw: 0, shPitch: 0, nock: 0, carry: 0, arrowFwd: 0, // nock: an arrow on the string, drawn to the right hand; a held weapon: degrees from straight up toward the front, turn, metres let down through the hand, left hand on the shaft
  lFootX: 0.07, lFootY: 0, lFootZ: 0.26, lFootYaw: -12, lFootPitch: 0,
  rFootX: -0.12, rFootY: 0, rFootZ: -0.24, rFootYaw: -48, rFootPitch: 0,
  lKick: 0, lTurn: 0, lPoint: 0, rKick: 0, rTurn: 0, rPoint: 0, // a kicking leg: foot follows the shin, leg turned inward, toes pointed
};
export const STANCE = BASE;
const P = (o) => ({ ...BASE, ...o });
export const lerpPose = (a, b, k) => { const o = {}; for (const f in a) o[f] = a[f] + (b[f] - a[f]) * k; return o; };
const ease = (k) => k * k * (3 - 2 * k);
/** A movement through key poses. What is on its way somewhere passes through a key
 *  without stopping; what turns back there, or holds, comes to rest. It never goes
 *  past a key, so a blow is where its key pose says. */
export const keyed = (frames) => {
  let speeds = null;
  const through = () => frames.map(([t, p], i) => {
    const v = {}, was = frames[i - 1], next = frames[i + 1];
    for (const f in p) {
      const a = was ? (p[f] - was[1][f]) / (t - was[0]) : 0, b = next ? (next[1][f] - p[f]) / (next[0] - t) : 0;
      v[f] = a * b > 0 ? (2 * a * b) / (a + b) : 0;
    }
    return v;
  });
  return (k) => {
    speeds ??= through();
    let i = 0;
    while (i < frames.length - 2 && k > frames[i + 1][0]) i++;
    const [t0, a] = frames[i], [t1, b] = frames[i + 1], w = t1 - t0, u = Math.min(1, Math.max(0, (k - t0) / w));
    const va = speeds[i], vb = speeds[i + 1], e = ease(u), in_ = u * (1 - u) * (1 - u) * w, out = -u * u * (1 - u) * w, o = {};
    for (const f in a) o[f] = a[f] + (b[f] - a[f]) * e + va[f] * in_ + (vb[f] ?? 0) * out;
    return o;
  };
};
const wrap = (p) => ((p % 1) + 1) % 1;

export function idle(t) {
  const s = Math.sin(t * 4.2), b = Math.sin(t * 2.1);
  return P({ hy: 0.93 + s * 0.008, sp: 6 + b * 1.5, lArm: 48 + s * 2, rArm: 30 + s * 2, lElbow: 92 - s * 2 });
}

// Walking: each foot is planted for 60% of the cycle, then swings forward.
export function walk(phase, dir) {
  const foot = (o) => {
    const p = wrap(phase + o);
    return p < 0.6 ? { z: 0.5 - p / 0.6, y: 0 } : { z: -0.5 + (p - 0.6) / 0.4, y: Math.sin(((p - 0.6) / 0.4) * Math.PI) * 0.1 };
  };
  const l = foot(0), r = foot(0.5);
  return P({ lFootZ: 0.1 + l.z * 0.36, lFootY: l.y, rFootZ: -0.1 + r.z * 0.36, rFootY: r.y, hy: 0.925 + Math.cos(phase * 4 * Math.PI) * 0.008, hp: 4 + dir * 3 });
}

// Running: 36% planted, with a flight phase between steps.
export function run(phase) {
  const leg = (o) => {
    const p = wrap(phase + o);
    if (p < 0.36) { const k = p / 0.36; return { z: 0.32 - k * 0.78, y: k > 0.7 ? (k - 0.7) * 0.25 : 0, f: k > 0.6 ? (k - 0.6) * 90 : -6 }; }
    const k = (p - 0.36) / 0.64;
    return { z: -0.46 + ease(k) * 0.78, y: 0.075 * (1 - k) + Math.sin(k * Math.PI) * (0.36 - k * 0.1), f: 36 - k * 42 };
  };
  const l = leg(0), r = leg(0.5), s = Math.sin(phase * 2 * Math.PI + 0.6);
  return P({
    hw: -8 * s, hp: 12, hy: 0.93 + Math.cos(phase * 4 * Math.PI - 0.9) * 0.022, sp: 8, sw: 18 * s, np: -14, nw: -8 * s,
    lFootX: 0.06, rFootX: -0.06, lFootYaw: 0, rFootYaw: 0,
    lFootZ: l.z, lFootY: l.y, lFootPitch: l.f, rFootZ: r.z, rFootY: r.y, rFootPitch: r.f,
    lArm: 4 - 48 * s, lElbow: 92, lOut: 10, rArm: 4 + 48 * s, rElbow: 92, rOut: 10, lTwist: 0, rTwist: 0,
  });
}

export const CROUCH = P({ hy: 0.74, hp: 22, sp: 16, np: -22, lArm: 10, rArm: -10, lElbow: 60, rElbow: 60 });
export const RISE = P({ hw: -14, nw: 16, hp: 2, sp: 2, np: -10, lArm: 120, rArm: 80, lElbow: 60, rElbow: 70, lFootZ: 0.2, lFootY: 0.3, lFootX: 0.07, rFootX: -0.07, rFootZ: -0.2, rFootY: 0.04, lFootPitch: 20, rFootPitch: 45, rFootYaw: -10 });
export const FALL = P({ hw: -18, nw: 20, hp: 4, sp: 8, lArm: 70, rArm: 50, lOut: 40, rOut: 45, lElbow: 45, rElbow: 45, lFootZ: 0.16, lFootY: 0.1, rFootZ: -0.14, rFootY: 0.12, lFootPitch: 15, rFootPitch: 25, rFootYaw: -18 });
export const BLOCK = P({ hy: 0.89, sp: 16, lArm: 72, lElbow: 128, rArm: 66, rElbow: 132, lOut: -4, rOut: -4, np: 4 });

const jabHit = P({ hw: -62, sw: -8, sp: 8, nw: 66, hz: 0.1, lArm: 90, lOut: 0, lAim: 70, lTwist: 0, lElbow: 4, rArm: 34, rElbow: 128, rFootPitch: 14, rFootY: 0.04 });
const crossHit = P({ hw: 22, sw: 26, sp: 10, nw: -40, hz: 0.12, hy: 0.91, rArm: 90, rOut: 0, rAim: -48, rTwist: 0, rElbow: 4, lArm: 40, lElbow: 126, rFootYaw: 4, rFootPitch: 30, rFootY: 0.07 });
const kickChamber = P({ hw: -4, nw: 8, hp: -4, hy: 0.95, hz: 0.1, sp: -4, rFootX: -0.06, rFootZ: 0.22, rFootY: 0.5, rFootYaw: 0, rFootPitch: 10, rKick: 1, rPoint: 20, lFootYaw: 18, lFootZ: 0.08, rArm: 20, rElbow: 100, lArm: 50 });
const kickHit = P({ hw: 14, nw: -8, hp: -20, hy: 0.96, hz: 0.14, sp: -8, np: 10, rFootX: -0.02, rFootZ: 1.3, rFootY: 1.06, rFootYaw: 0, rFootPitch: -62, rKick: 1, rPoint: -8, lFootYaw: 38, lFootZ: 0.06, rArm: -14, rElbow: 60, rOut: 24, lArm: 56, lElbow: 110 });
const sweepLow = P({ hw: -10, nw: 20, hp: 26, hy: 0.6, sp: 18, np: -22, lFootZ: 0.02, lFootYaw: 10, rFootX: -0.3, rFootZ: -0.2, rFootY: 0.03, lArm: 40, rArm: 30, rOut: 40 });
const sweepHit = P({ hw: 34, nw: -16, hp: 10, hy: 0.5, hz: -0.02, sp: 14, np: -14, lFootZ: 0, lFootYaw: 40, rFootX: -0.04, rFootZ: 0.98, rFootY: 0.07, rFootYaw: -20, rFootPitch: -10, rKick: 1, rTurn: 48, rPoint: 14, lArm: 46, lElbow: 90, rArm: -30, rElbow: 40, rOut: 50 });

// More strikes.
const palmWind = P({ hw: -20, sw: 6, lArm: 20, lElbow: 110, lFist: 0.2, rArm: 60, rElbow: 100 });
const palmHit = P({ hw: -56, sw: -10, sp: 14, nw: 64, hz: 0.18, hy: 0.89, lArm: 92, lAim: 64, lOut: 0, lTwist: 0, lElbow: 2, lFist: 0.05, lWrist: -62, rArm: 6, rElbow: 100, lFootZ: 0.46, rFootPitch: 24, rFootY: 0.06 });
const roundChamber = P({ hw: 20, nw: -16, hp: -6, hy: 0.96, hz: 0.04, sp: -4, rFootX: -0.16, rFootZ: 0.3, rFootY: 0.72, rFootYaw: 10, rFootPitch: 30, rKick: 1, rTurn: 45, rPoint: 34, lFootYaw: 50, lFootZ: 0.06, rArm: -10, rElbow: 70, rOut: 30, lArm: 60, lElbow: 110 });
const roundHit = P({ hw: 62, nw: -50, hp: -14, hr: 10, hy: 0.97, hz: 0.05, sp: -10, sw: -10, np: 8, rFootX: 0.04, rFootZ: 1.05, rFootY: 1.5, rFootYaw: 10, rFootPitch: 20, rKick: 1, rTurn: 72, rPoint: 54, lFootYaw: 88, lFootZ: 0.04, rArm: -30, rElbow: 40, rOut: 34, lArm: 64, lElbow: 110 });
const upperLow = P({ hw: -50, hy: 0.76, hp: 20, sp: 14, sw: -14, np: -20, lArm: -18, lElbow: 96, lTwist: 0, rArm: 46, rElbow: 120 });
const upperHit = P({ hw: -20, nw: 24, hy: 1.0, hp: -6, sp: -8, sw: 10, np: -8, lArm: 142, lAim: 30, lOut: 0, lTwist: 0, lElbow: 42, rArm: 20, rElbow: 110, rFootPitch: 30, rFootY: 0.08, lFootPitch: 12, lFootY: 0.03 });
const hammerUp = P({ hw: -20, nw: 22, hy: 0.99, hp: -6, sp: -16, np: -6, lArm: 168, rArm: 168, lOut: 4, rOut: 4, lElbow: 62, rElbow: 62, lTwist: 0, rTwist: 0, rFootPitch: 20, rFootY: 0.05 });
const hammerDown = P({ hw: -8, nw: 8, hy: 0.8, hp: 26, sp: 34, np: -24, hz: 0.1, lArm: 62, rArm: 62, lOut: -4, rOut: -4, lElbow: 8, rElbow: 8, lTwist: 0, rTwist: 0, lFootZ: 0.42, rFootPitch: 30, rFootY: 0.08 });
const throwWind = P({ hw: -66, sw: -26, sp: -4, nw: 80, hy: 0.92, rArm: 128, rOut: 26, rAim: -30, rElbow: 92, rFist: 0.35, lArm: 80, lAim: 40, lElbow: 16, lFist: 0.3, lFootZ: 0.34 });
const throwHit = P({ hw: 18, sw: 28, sp: 14, nw: -36, hz: 0.14, hy: 0.9, rArm: 92, rAim: -46, rOut: 0, rTwist: 0, rElbow: 4, rFist: 0, lArm: 20, lElbow: 100, lFootZ: 0.4, rFootYaw: 4, rFootPitch: 34, rFootY: 0.09 });
const summonUp = P({ hw: -12, nw: 14, hy: 0.98, hp: -4, sp: -14, np: -22, lArm: 168, rArm: 168, lOut: 24, rOut: 24, lElbow: 14, rElbow: 14, lTwist: 0, rTwist: 0, lFist: 0.15, rFist: 0.15 });
export const TUCK = P({ hw: -4, nw: 4, hy: 0.86, hp: 34, sp: 40, np: 24, lArm: 46, rArm: 46, lElbow: 96, rElbow: 96, lFootX: 0.07, rFootX: -0.07, lFootZ: 0.12, rFootZ: 0.04, lFootY: 0.5, rFootY: 0.5, lFootYaw: 0, rFootYaw: 0, lFootPitch: 20, rFootPitch: 30 });
export const ROLL_TUCK = { ...TUCK, hy: 0.4, lFootY: 0.06, rFootY: 0.06, lFootZ: 0.24, rFootZ: 0.2 };
const flyKick = P({ hw: 6, nw: -2, hp: -20, hy: 0.95, sp: 2, np: 4, rFootX: -0.03, rFootZ: 1.2, rFootY: 0.5, rFootYaw: 0, rFootPitch: -50, rKick: 1, rPoint: -4, lFootX: 0.06, lFootZ: 0.1, lFootY: 0.62, lFootYaw: 0, lFootPitch: 30, lArm: 60, lElbow: 100, rArm: -20, rElbow: 60, rOut: 30 });
export const HURT = P({ hw: -24, nw: 10, hz: -0.1, hy: 0.9, hp: -12, sp: -18, np: -18, lArm: 34, rArm: 26, lOut: 34, rOut: 38, lElbow: 50, rElbow: 50, lFist: 0.4, rFist: 0.4, rFootZ: -0.34 });
export const DEAD = P({ hw: 0, nw: 0, hy: 0.97, hp: 0, sp: -4, np: -6, lArm: 20, rArm: 12, lOut: 52, rOut: 58, lElbow: 24, rElbow: 34, lFist: 0.3, rFist: 0.3, lFootX: 0.14, rFootX: -0.16, lFootZ: 0.06, rFootZ: -0.04, lFootY: 0.04, lFootYaw: 14, rFootYaw: -18, lFootPitch: 30, rFootPitch: 34 });

// Going down. Lying on the back, arms are held out in the plane of the floor:
// Out swings them from the side up past the head, Twist turns the forearm
// toward the head (+) or the feet (-).
const D = (o) => P({ hx: 0, hy: 0.93, hz: 0, hp: 0, hw: 0, hr: 0, sp: 0, sw: 0, sr: 0, np: -4, nw: 0, lAim: 0, rAim: 0, lTwist: 0, rTwist: 0, lWrist: 14, rWrist: 14, lFist: 0.25, rFist: 0.25, lGrip: 0, triSlide: 0, lFootX: 0.16, rFootX: -0.16, lFootY: 0.06, rFootY: 0.06, lFootZ: 0, rFootZ: 0, lFootYaw: 24, rFootYaw: -24, lFootPitch: 32, rFootPitch: 32, ...o });
export const SPRAWLS = [
  // One arm thrown up, one leg folded out to the side.
  D({ hw: 10, hr: 5, sw: 12, sr: -9, nw: 52, np: -6, lArm: -2, lOut: 122, lTwist: 78, lElbow: 52, rArm: -2, rOut: 64, rTwist: -66, rElbow: 38, lFootX: 0.34, lFootYaw: 34, rFootX: -0.12, rFootY: 0.36, rFootZ: 0.1, rFootYaw: -78 }),
  // Flat out, arms wide, one knee up.
  D({ hr: -5, sr: 8, sw: -8, nw: -44, np: -10, lArm: 0, lOut: 78, lTwist: 60, lElbow: 24, rArm: 0, rOut: 104, rTwist: 70, rElbow: 66, lFootX: 0.16, lFootY: 0.3, lFootZ: 0.34, lFootYaw: 14, lFootPitch: 6, rFootX: -0.3, rFootYaw: -38 }),
  // Hips twisted, both knees fallen to one side.
  D({ hw: 34, hr: 4, sw: -36, sr: 6, nw: -34, np: -2, lArm: 4, lOut: 96, lTwist: 74, lElbow: 88, rArm: 0, rOut: 48, rTwist: -50, rElbow: 60, lFootX: 0.2, lFootY: 0.34, lFootZ: 0.2, lFootYaw: 58, rFootX: 0.02, rFootY: 0.2, rFootZ: 0.08, rFootYaw: 52 }),
  // Arched over, arms flung above the head.
  D({ hp: -4, sp: -8, sr: -10, nw: 38, np: -20, lArm: -6, lOut: 150, lTwist: 60, lElbow: 34, rArm: 0, rOut: 112, rTwist: 84, rElbow: 78, lFootX: 0.28, lFootY: 0.16, lFootZ: 0.14, lFootYaw: 60, rFootX: -0.36, rFootYaw: -40 }),
];
export const PRONES = [
  D({ hr: 4, sp: 2, sr: -8, np: -4, nw: 66, lArm: 4, lOut: 118, lTwist: 80, lElbow: 70, rArm: 4, rOut: 40, rTwist: -60, rElbow: 34, lWrist: -10, rWrist: -10, hy: 0.97, lFootX: 0.3, lFootY: 0.2, lFootZ: 0.04, lFootYaw: 84, lFootPitch: 50, rFootX: -0.14, rFootYaw: -10, rFootPitch: 60 }),
  D({ hr: -4, sp: 0, sr: 6, np: -4, nw: -62, lArm: 4, lOut: 138, lTwist: 60, lElbow: 40, rArm: 4, rOut: 96, rTwist: 84, rElbow: 84, hy: 0.97, lFootX: 0.2, lFootYaw: 16, lFootPitch: 60, rFootX: -0.34, rFootY: 0.12, rFootYaw: -60, rFootPitch: 54 }),
];
export const FLUNG = {
  // Hit from the front: folded at the waist, arms and legs trailing behind.
  back: D({ hp: 22, sp: 44, np: 24, nw: 8, lArm: 92, rArm: 70, lOut: 26, rOut: 34, lElbow: 22, rElbow: 40, lFootZ: 0.62, lFootY: 0.3, rFootZ: 0.42, rFootY: 0.18, rFootPitch: 40 }),
  // Hit from behind: arched, head and arms thrown back.
  forward: D({ hp: -14, sp: -34, np: -30, lArm: -20, rArm: -6, lOut: 74, rOut: 88, lElbow: 30, rElbow: 46, lFootZ: -0.4, lFootY: 0.26, rFootZ: -0.2, rFootY: 0.12, lFootPitch: 60, rFootPitch: 60 }),
  // Sent up: back bowed, limbs hanging.
  up: D({ hp: -10, sp: -30, np: -34, nw: 14, lArm: 10, rArm: 34, lOut: 84, rOut: 70, lElbow: 34, rElbow: 60, lFootZ: 0.3, lFootY: 0.34, rFootZ: -0.14, rFootY: 0.1, lFootPitch: 50, rFootPitch: 50 }),
};
export const BUCKLE = D({ hy: 0.62, hp: 10, sp: 26, np: 30, nw: 16, sr: 6, lArm: 14, rArm: 4, lOut: 14, rOut: 18, lElbow: 18, rElbow: 14, lFootZ: 0.1, rFootZ: -0.28, lFootY: 0, rFootY: 0.04, lFootPitch: 0, rFootPitch: 30 });
export const GETUP = D({ hy: 0.52, hp: 22, sp: 40, np: -10, hw: -20, nw: 16, lArm: 70, rArm: 40, lOut: 16, rOut: 24, lElbow: 20, rElbow: 40, lFootZ: 0.26, rFootZ: -0.26, lFootY: 0, rFootY: 0.04, lFootYaw: 4, rFootYaw: -20, lFootPitch: 0, rFootPitch: 34 });

export const ATTACKS = {
  jab: keyed([[0, BASE], [0.28, jabHit], [0.55, jabHit], [1, BASE]]),
  cross: keyed([[0, BASE], [0.34, crossHit], [0.56, crossHit], [1, BASE]]),
  palm: keyed([[0, BASE], [0.22, palmWind], [0.42, palmHit], [0.62, palmHit], [1, BASE]]),
  roundhouse: keyed([[0, BASE], [0.3, roundChamber], [0.48, roundHit], [0.6, roundHit], [0.8, roundChamber], [1, BASE]]),
  frontKick: keyed([[0, BASE], [0.28, kickChamber], [0.44, kickHit], [0.6, kickHit], [0.78, kickChamber], [1, BASE]]),
  hammer: keyed([[0, BASE], [0.36, hammerUp], [0.52, hammerDown], [0.7, hammerDown], [1, BASE]]),
  uppercut: keyed([[0, BASE], [0.3, upperLow], [0.5, upperHit], [0.66, upperHit], [1, BASE]]),
  legSweep: keyed([[0, BASE], [0.28, sweepLow], [0.48, sweepHit], [0.66, sweepHit], [1, BASE]]),
  flyingKick: keyed([[0, RISE], [0.4, flyKick], [1, flyKick]]),
  throw: keyed([[0, BASE], [0.34, throwWind], [0.52, throwHit], [0.7, throwHit], [1, BASE]]),
  summon: keyed([[0, BASE], [0.28, summonUp], [0.82, summonUp], [1, BASE]]),
};

// Every set of poses a fighter needs. Unarmed fighters use this one.
const UNARMED = { STANCE, BLOCK, HURT, DEAD, CROUCH, RISE, FALL, TUCK, ROLL_TUCK, ATTACKS, idle, walk, run };

// --- The trident: carried low across the body in both hands, point forward.
const CARRY = { lArm: 40, lOut: 6, lAim: 0, lTwist: 0, lElbow: 70, rArm: -14, rOut: 20, rAim: 0, rTwist: -6, rElbow: 84, rWrist: 0, tri: 66, triYaw: 10, lGrip: 1 };
const hold = (p, o = {}) => ({ ...p, ...CARRY, ...o });
const tStance = hold(BASE, { hw: -46, nw: 48 });
const S3 = (o) => ({ ...tStance, ...o });
const tThrust1 = S3({ hw: -34, sw: 8, nw: 30, hz: 0.1, sp: 12, rArm: 34, rOut: 8, rAim: 38, rElbow: 52, tri: 86, triYaw: 4, rFootPitch: 18, rFootY: 0.05 });
const tThrust2 = S3({ hw: -20, sw: 16, nw: 10, hz: 0.14, sp: 8, hy: 0.94, rArm: 66, rOut: 4, rAim: 42, rElbow: 34, tri: 78, triYaw: 4, rFootPitch: 24, rFootY: 0.06 });
const tLunge = S3({ hw: -26, sw: 18, nw: 14, hz: 0.24, hy: 0.83, sp: 16, rArm: 52, rOut: 4, rAim: 48, rElbow: 18, tri: 89, triYaw: 2, lFootZ: 0.58, rFootZ: -0.34, rFootPitch: 34, rFootY: 0.1 });
const tPull = S3({ hw: -62, sw: -16, nw: 72, hz: -0.06, hy: 0.89, sp: 2, rArm: -52, rOut: 20, rElbow: 88, tri: 87, triYaw: 10 });
const tOver = S3({ hw: -30, nw: 30, hy: 0.99, hp: -6, sp: -16, np: -4, rArm: 158, rOut: 34, rAim: -27, rElbow: 72, tri: -24, triYaw: 0, rFootPitch: 18, rFootY: 0.05 });
const tSlam = S3({ hw: -14, sw: 10, nw: 8, hy: 0.8, hp: 22, sp: 30, np: -24, hz: 0.12, rArm: 56, rOut: 4, rAim: 48, rElbow: 14, tri: 112, triYaw: 0, lFootZ: 0.46, rFootPitch: 30, rFootY: 0.08 });
const tLow = S3({ hw: -66, nw: 68, hy: 0.76, hp: 14, sp: 14, sw: -6, np: -14, rArm: -4, rOut: 12, rAim: 28, rElbow: 56, tri: 108, triYaw: 4 });
const tRaise = S3({ hw: -22, sw: 12, nw: 18, hy: 0.99, hp: -4, sp: -8, np: -8, rArm: 96, rOut: 30, rAim: 12, rElbow: 86, tri: 24, triYaw: 0, rFootPitch: 26, rFootY: 0.07 });
const tAloft = S3({ hw: -16, nw: 18, hy: 0.99, hp: -4, sp: -12, np: -20, rArm: 160, rOut: 16, rElbow: 10, tri: 2, triYaw: 0, lGrip: 0, lArm: 70, lOut: 52, lElbow: 24, lFist: 0.1 });
const tPlant = S3({ hw: -16, nw: 18, hy: 0.84, hp: 12, sp: 12, np: -12, rArm: 60, rOut: 12, rElbow: 70, tri: 2, triYaw: 0, triSlide: 0.39, lGrip: 0, lArm: 78, lOut: 40, lElbow: 12, lFist: 0 });
const kicks = { tri: 48, triYaw: 6, lGrip: 1, rArm: 4, rOut: 8, rAim: 25, rElbow: 92, lArm: 40, lOut: 6, lElbow: 70 };
const K3 = (p) => hold(p, kicks);
const TRIDENT = {
  ...UNARMED,
  STANCE: tStance,
  BLOCK: hold(BLOCK, { hw: -40, nw: 42, rArm: 58, rOut: 2, rAim: 16, rElbow: 78, tri: 10, triYaw: 0 }),
  HURT: hold(HURT, { rArm: 10, rOut: 36, rElbow: 60, tri: 30, lGrip: 0, lArm: 34, lOut: 34, lElbow: 50 }),
  DEAD: { ...DEAD, rArm: 6, rOut: 52, rElbow: 14, tri: 4, triYaw: 8, lGrip: 0, rFist: 1 },
  CROUCH: hold(CROUCH, { tri: 74 }),
  RISE: hold(RISE, { tri: 40, rArm: 20, rAim: 22, rElbow: 80 }),
  FALL: hold(FALL, { tri: 66, rArm: 10, rOut: 6, rAim: 20, rElbow: 70 }),
  TUCK: hold(TUCK, { tri: 88, triYaw: 86, rArm: 44, rOut: 10, rElbow: 60 }),
  ROLL_TUCK: hold(ROLL_TUCK, { tri: 88, triYaw: 86, rArm: 44, rOut: 10, rElbow: 60 }),
  idle: (t) => { const s = Math.sin(t * 4.2), b = Math.sin(t * 2.1); return S3({ hy: 0.93 + s * 0.008, sp: 6 + b * 1.5, rArm: -14 + s * 1.5, tri: 66 + b * 1.2 }); },
  walk: (phase, dir) => hold(walk(phase, dir), { hw: -46, nw: 48, tri: 66 + Math.sin(phase * 12.56) * 1.5 }),
  run: (phase) => hold(run(phase), { hw: -14, sw: 4, nw: 10, rArm: -20, rOut: 4, rAim: 18, rElbow: 70, tri: 80, triYaw: 4 }),
  ATTACKS: {
    ...ATTACKS,
    jab: keyed([[0, tStance], [0.28, tThrust1], [0.55, tThrust1], [1, tStance]]),
    cross: keyed([[0, tStance], [0.34, tThrust2], [0.56, tThrust2], [1, tStance]]),
    palm: keyed([[0, tStance], [0.22, tPull], [0.42, tLunge], [0.62, tLunge], [1, tStance]]),
    roundhouse: keyed([[0, tStance], [0.3, K3(roundChamber)], [0.48, K3(roundHit)], [0.6, K3(roundHit)], [0.8, K3(roundChamber)], [1, tStance]]),
    frontKick: keyed([[0, tStance], [0.28, K3(kickChamber)], [0.44, K3(kickHit)], [0.6, K3(kickHit)], [0.78, K3(kickChamber)], [1, tStance]]),
    hammer: keyed([[0, tStance], [0.36, tOver], [0.52, tSlam], [0.7, tSlam], [1, tStance]]),
    uppercut: keyed([[0, tStance], [0.3, tLow], [0.5, tRaise], [0.66, tRaise], [1, tStance]]),
    legSweep: keyed([[0, tStance], [0.28, K3(sweepLow)], [0.48, K3(sweepHit)], [0.66, K3(sweepHit)], [1, tStance]]),
    flyingKick: keyed([[0, hold(RISE, { tri: 40 })], [0.4, K3(flyKick)], [1, K3(flyKick)]]),
    throw: keyed([[0, tStance], [0.34, tPull], [0.5, tLunge], [0.74, tLunge], [1, tStance]]),
    summon: keyed([[0, tStance], [0.22, tAloft], [0.3, tAloft], [0.38, tPlant], [0.82, tPlant], [1, tStance]]),
    // Horus's Falcon Dive: up with the spear raised, then down onto it.
    dive: keyed([[0, tStance], [0.12, tAloft], [0.6, tAloft], [0.68, tPlant], [0.88, tPlant], [1, tStance]]),
    // Nezha on the Wind Fire Wheels: low over the spear, riding.
    ride: keyed([[0, tStance], [0.08, tLunge], [0.9, tLunge], [1, tStance]]),
  },
};

// --- Shield and spear: the shield arm leads with its forearm across the body;
// the spear is held underhand in the right. A limb points straight ahead when
// its Aim cancels the turn of the hips and chest.
const PANOPLY = { lArm: 52, lOut: 8, lAim: 38, lTwist: -42, lElbow: 84, lFist: 1, rArm: -18, rOut: 26, rAim: -4, rTwist: -6, rElbow: 80, rWrist: 0, rFist: 1, tri: 76, triYaw: -7, triSlide: 0, lGrip: 0, shYaw: -8, shPitch: 0 };
const bear = (p, o = {}) => ({ ...p, ...PANOPLY, ...o });
const aStance = bear(BASE, { hw: -34, nw: 36 });
const A3 = (o) => ({ ...aStance, ...o });
const aBash1 = A3({ hw: -20, sw: 8, nw: 14, hz: -0.02, lArm: 30, lElbow: 108, lAim: 24, rArm: -6, triYaw: -14 });
const aBash = A3({ hw: -58, sw: -12, nw: 68, sp: 10, hz: 0.16, lArm: 82, lAim: 66, lOut: 0, lTwist: -58, lElbow: 58, rArm: -34, rOut: 34, rElbow: 70, triYaw: -24, tri: 82, rFootPitch: 18, rFootY: 0.05 });
const aThrust = A3({ hw: 16, sw: 22, nw: -34, sp: 8, hz: 0.12, hy: 0.91, rArm: 80, rOut: 0, rAim: -36, rElbow: 8, tri: 88, triYaw: 0, lArm: 24, lAim: -10, lElbow: 100, rFootYaw: 4, rFootPitch: 30, rFootY: 0.07, shYaw: 20 });
const aDraw = A3({ hw: -62, sw: -18, nw: 76, hz: -0.06, hy: 0.89, sp: 2, rArm: -48, rOut: 16, rElbow: 92, tri: 88, lArm: 66, lAim: 60, lElbow: 70 });
const aLunge = A3({ hw: 6, sw: 24, nw: -26, sp: 16, hz: 0.26, hy: 0.82, rArm: 82, rOut: 0, rAim: -28, rElbow: 4, tri: 90, triYaw: 0, lArm: 10, lAim: -14, lElbow: 96, lFootZ: 0.6, rFootZ: -0.36, rFootYaw: -20, rFootPitch: 38, rFootY: 0.11, shYaw: 24 });
const aHigh = A3({ hw: -44, sw: -12, nw: 54, hy: 0.99, hp: -6, sp: -14, np: -4, rArm: 150, rOut: 16, rAim: 20, rElbow: 58, tri: 8, lArm: 78, lAim: 50, lElbow: 60, rFootPitch: 18, rFootY: 0.05 });
const aChop = A3({ hw: 12, sw: 18, nw: -22, hy: 0.8, hp: 20, sp: 28, np: -22, hz: 0.14, rArm: 64, rOut: 2, rAim: -24, rElbow: 10, tri: 116, triYaw: 0, lArm: 14, lAim: -10, lElbow: 100, lFootZ: 0.46, rFootYaw: -16, rFootPitch: 32, rFootY: 0.09, shYaw: 20 });
const aCrouch = A3({ hw: -44, sw: -8, nw: 50, hy: 0.76, hp: 16, sp: 18, np: -18, lArm: 6, lAim: 34, lElbow: 96, lTwist: -46, shPitch: 20 });
const aRise = A3({ hw: -30, sw: 6, nw: 26, hy: 1.0, hp: -6, sp: -8, np: -10, lArm: 112, lAim: 26, lTwist: -56, lElbow: 62, shPitch: -46, rArm: -30, rElbow: 60, rFootPitch: 28, rFootY: 0.08, lFootPitch: 10, lFootY: 0.02 });
const aGuard = A3({ hw: -46, sw: -8, nw: 54, hy: 0.87, sp: 16, hp: 8, np: -4, lArm: 74, lAim: 50, lOut: -2, lTwist: -62, lElbow: 78, rArm: -26, rOut: 36, rElbow: 78, tri: 82, triYaw: -24, lFootZ: 0.34, rFootZ: -0.3 });
const aBurst = A3({ hw: -62, sw: -14, nw: 72, sp: 18, hz: 0.28, hy: 0.84, lArm: 88, lAim: 72, lOut: 0, lTwist: -62, lElbow: 52, rArm: -40, rOut: 38, rElbow: 60, tri: 80, triYaw: -28, lFootZ: 0.58, rFootZ: -0.34, rFootPitch: 34, rFootY: 0.1 });
const aAloft = A3({ hw: -16, nw: 18, hy: 0.99, hp: -4, sp: -12, np: -18, rArm: 160, rOut: 16, rElbow: 12, tri: 2, triYaw: 0, lArm: 58, lOut: 44, lElbow: 60, lTwist: -20 });
const aPlant = A3({ hw: -16, nw: 18, hy: 0.84, hp: 12, sp: 12, np: -12, rArm: 60, rOut: 12, rElbow: 70, tri: 2, triYaw: 0, triSlide: 0.34, lArm: 64, lOut: 34, lElbow: 60, lTwist: -20 });
// Ares: the war cry (spear and shield thrown up, head back) and the charge
// (low behind the shield, spear levelled, legs driving).
const aRoar = A3({ hw: -20, sw: 0, nw: 22, hy: 0.9, hp: -6, sp: -16, np: -28, hz: 0.04, rArm: 150, rOut: 30, rAim: 10, rElbow: 34, tri: 14, triYaw: 0, lArm: 108, lOut: 44, lAim: 20, lTwist: -30, lElbow: 40, shPitch: -30, shYaw: 30, lFootZ: 0.4, rFootZ: -0.34 });
const rushBase = { hw: -40, sw: -6, nw: 46, hy: 0.84, hp: 18, sp: 22, np: -18, hz: 0.24, lArm: 76, lAim: 54, lOut: -2, lTwist: -62, lElbow: 74, rArm: 70, rOut: 4, rAim: -30, rElbow: 14, tri: 92, triYaw: 0, shYaw: 6 };
const aRush1 = A3({ ...rushBase, lFootZ: 0.62, rFootZ: -0.42, rFootPitch: 40, rFootY: 0.12 });
const aRush2 = A3({ ...rushBase, hy: 0.86, lFootZ: -0.3, rFootZ: 0.5, lFootPitch: 40, lFootY: 0.14 });
const rushKeys = [[0, aStance], [0.1, aRush1]];
for (let k = 0; k < 7; k++) rushKeys.push([0.16 + k * 0.08, k % 2 ? aRush1 : aRush2]);
rushKeys.push([0.74, aRush1], [0.8, aBurst], [0.92, aBurst], [1, aStance]);
const aKick = { tri: 66, triYaw: -12, rArm: -10, rOut: 34, rElbow: 80, lArm: 44, lOut: 26, lAim: -6, lElbow: 84, shYaw: 12 };
const AK = (p) => bear(p, aKick);
const SHIELD = {
  ...UNARMED,
  STANCE: aStance,
  BLOCK: aGuard,
  HURT: bear(HURT, { rArm: 10, rOut: 36, rElbow: 60, tri: 40, lArm: 30, lOut: 30, lElbow: 60 }),
  DEAD: { ...DEAD, rArm: 6, rOut: 52, rElbow: 14, tri: 4, triYaw: 8, lGrip: 0, rFist: 1, lFist: 1, shPitch: 0, shYaw: 0 },
  CROUCH: bear(CROUCH, { tri: 80 }),
  RISE: bear(RISE, { tri: 50, lArm: 60 }),
  FALL: bear(FALL, { tri: 76 }),
  TUCK: bear(TUCK, { tri: 88, triYaw: 86, rArm: 44, rOut: 10, rElbow: 60, lArm: 56, lElbow: 100 }),
  ROLL_TUCK: bear(ROLL_TUCK, { tri: 88, triYaw: 86, rArm: 44, rOut: 10, rElbow: 60, lArm: 56, lElbow: 100 }),
  idle: (t) => { const s = Math.sin(t * 4.2), b = Math.sin(t * 2.1); return A3({ hy: 0.93 + s * 0.008, sp: 6 + b * 1.5, lArm: 50 + s * 1.5, tri: 74 + b * 1.2 }); },
  walk: (phase, dir) => bear(walk(phase, dir), { hw: -34, nw: 36, tri: 74 + Math.sin(phase * 12.56) * 1.5 }),
  run: (phase) => { const r = run(phase); return bear(r, { rArm: -10 + (r.rArm - 20) * 0.2, rElbow: 76, tri: 84, lArm: 40, lElbow: 88 }); },
  ATTACKS: {
    ...ATTACKS,
    jab: keyed([[0, aStance], [0.14, aBash1], [0.32, aBash], [0.55, aBash], [1, aStance]]),
    cross: keyed([[0, aStance], [0.16, aDraw], [0.36, aThrust], [0.58, aThrust], [1, aStance]]),
    palm: keyed([[0, aStance], [0.22, aDraw], [0.42, aLunge], [0.62, aLunge], [1, aStance]]),
    roundhouse: keyed([[0, aStance], [0.3, AK(roundChamber)], [0.48, AK(roundHit)], [0.6, AK(roundHit)], [0.8, AK(roundChamber)], [1, aStance]]),
    frontKick: keyed([[0, aStance], [0.28, AK(kickChamber)], [0.44, AK(kickHit)], [0.6, AK(kickHit)], [0.78, AK(kickChamber)], [1, aStance]]),
    hammer: keyed([[0, aStance], [0.36, aHigh], [0.52, aChop], [0.7, aChop], [1, aStance]]),
    uppercut: keyed([[0, aStance], [0.3, aCrouch], [0.5, aRise], [0.66, aRise], [1, aStance]]),
    legSweep: keyed([[0, aStance], [0.28, AK(sweepLow)], [0.48, AK(sweepHit)], [0.66, AK(sweepHit)], [1, aStance]]),
    flyingKick: keyed([[0, bear(RISE, { tri: 50 })], [0.4, AK(flyKick)], [1, AK(flyKick)]]),
    throw: keyed([[0, aStance], [0.14, aGuard], [0.46, aGuard], [0.56, aBurst], [0.76, aBurst], [1, aStance]]),
    summon: keyed([[0, aStance], [0.22, aAloft], [0.3, aAloft], [0.38, aPlant], [0.82, aPlant], [1, aStance]]),
    roar: keyed([[0, aStance], [0.3, aRoar], [0.8, aRoar], [1, aStance]]),
    rush: keyed(rushKeys),
  },
};

// --- The double axe: one-handed, cocked by the shoulder, the left hand open in
// front. The blows are slashes that carry through.
const HEW = { rArm: 34, rOut: 26, rAim: 0, rTwist: -6, rElbow: 104, rWrist: 0, rFist: 1, tri: 12, triYaw: 0, triSlide: 0, lGrip: 0, lArm: 52, lOut: 10, lAim: 8, lTwist: -10, lElbow: 84, lFist: 0.35 };
const wield = (p, o = {}) => ({ ...p, ...HEW, ...o });
const xStance = wield(BASE, { hw: -36, nw: 38, hy: 0.92 });
const X3 = (o) => ({ ...xStance, ...o });
const xBack = X3({ hw: -66, sw: -22, nw: 86, sp: 2, hz: -0.04, rArm: 92, rOut: 58, rAim: -16, rElbow: 86, tri: -58, triYaw: -26, lArm: 70, lAim: 56, lElbow: 40 });
const xCut = X3({ hw: 2, sw: 20, nw: -14, sp: 12, hz: 0.12, hy: 0.9, rArm: 82, rOut: 2, rAim: -22, rElbow: 16, tri: 86, triYaw: 14, lArm: 20, lOut: 30, lElbow: 90, rFootPitch: 22, rFootY: 0.06, rFootYaw: -10 });
const xThru = X3({ hw: 22, sw: 32, nw: -42, sp: 14, hz: 0.12, hy: 0.89, rArm: 70, rOut: -6, rAim: 8, rElbow: 34, tri: 100, triYaw: 64, lArm: 0, lOut: 34, lElbow: 80, rFootPitch: 30, rFootY: 0.07, rFootYaw: 0 });
const xRise = X3({ hw: -18, sw: 4, nw: 18, sp: 8, hz: 0.12, hy: 0.9, rArm: 88, rOut: 8, rAim: 14, rElbow: 14, tri: 82, triYaw: -8, lArm: 10, lOut: 34, lElbow: 88, rFootPitch: 16, rFootY: 0.04 });
const xOpen = X3({ hw: -52, sw: -26, nw: 74, sp: 0, hz: 0.08, rArm: 96, rOut: 58, rAim: -30, rElbow: 18, tri: 62, triYaw: -112, lArm: 60, lAim: 30, lElbow: 60 });
const xHigh = X3({ hw: -40, sw: -12, nw: 50, hy: 1.0, hp: -8, sp: -16, np: -4, rArm: 166, rOut: 18, rAim: 16, rElbow: 74, tri: -44, lArm: 96, lAim: 46, lElbow: 24, rFootPitch: 20, rFootY: 0.06 });
const xChop = X3({ hw: 10, sw: 18, nw: -18, hy: 0.78, hp: 22, sp: 32, np: -24, hz: 0.2, rArm: 66, rOut: 2, rAim: -24, rElbow: 8, tri: 122, triYaw: 0, lArm: -20, lOut: 36, lElbow: 60, lFootZ: 0.52, rFootYaw: -10, rFootPitch: 34, rFootY: 0.1 });
const xLow = X3({ hw: -52, sw: -14, nw: 58, hy: 0.74, hp: 20, sp: 18, np: -20, rArm: -34, rOut: 26, rElbow: 30, tri: 150, triYaw: 0, lArm: 66, lAim: 40, lElbow: 60 });
const xUp = X3({ hw: 0, sw: 18, nw: -8, hy: 1.01, hp: -8, sp: -12, np: -10, rArm: 138, rOut: 4, rAim: -18, rElbow: 16, tri: 28, triYaw: 0, lArm: 0, lOut: 40, lElbow: 70, rFootPitch: 30, rFootY: 0.09, rFootYaw: -6 });
const xWind = X3({ hw: 6, sw: 22, nw: -26, sp: -4, hz: -0.06, lArm: 134, lOut: 30, lElbow: 92, lFist: 0.8, rArm: 50, rAim: -10, rElbow: 70, tri: 40 });
const xHurl = X3({ hw: -62, sw: -22, nw: 80, sp: 16, hz: 0.2, hy: 0.87, lArm: 92, lOut: 0, lAim: 80, lTwist: 0, lElbow: 4, lFist: 0, rArm: -34, rOut: 34, rElbow: 36, tri: 148, triYaw: -16, lFootZ: 0.5, rFootPitch: 28, rFootY: 0.08 });
const xAloft = X3({ hw: -10, nw: 12, hy: 1.0, hp: -6, sp: -16, np: -22, rArm: 164, rOut: 18, rElbow: 8, tri: 4, lArm: 120, lOut: 46, lElbow: 30, lFist: 0.9 });
const xBreathe = X3({ hw: -24, sw: 2, nw: 26, hy: 0.88, hp: 8, sp: 14, np: 16, hz: 0.08, rArm: 26, rOut: 46, rElbow: 70, tri: 30, triYaw: -20, lArm: 30, lOut: 52, lElbow: 60, lFist: 0.4, lFootZ: 0.36, rFootZ: -0.3 });
const xRoar = X3({ hw: -8, sw: 4, nw: 6, hy: 0.84, hp: 12, sp: 20, np: -6, hz: 0.14, rArm: -30, rOut: 54, rElbow: 24, tri: 132, triYaw: -84, lArm: -20, lOut: 50, lElbow: 40, lFist: 1, lFootZ: 0.46, rFootZ: -0.34, rFootPitch: 20, rFootY: 0.05 });
// Tyr's Oath Ward: the shield thrust out before him, the sword held back and up.
const xWard = X3({ hw: -40, sw: -10, nw: 44, hy: 0.86, hp: 8, sp: 12, np: -12, hz: 0.1, rArm: 110, rOut: 40, rAim: -10, rElbow: 70, tri: -20, triYaw: -10, lArm: 80, lOut: 6, lAim: 40, lTwist: -40, lElbow: 30, lFist: 1, lFootZ: 0.42, rFootZ: -0.32 });
// Ikenga's charge: head down so the horns lead, blade trailing low, legs driving.
const chargeBase = { hw: -30, sw: -4, nw: 34, hy: 0.84, hp: 22, sp: 28, np: 22, hz: 0.24, rArm: -30, rOut: 30, rElbow: 34, tri: 150, triYaw: 0, lArm: 36, lOut: 32, lElbow: 70, lFist: 1 };
const xCharge1 = X3({ ...chargeBase, lFootZ: 0.62, rFootZ: -0.42, rFootPitch: 40, rFootY: 0.12 });
const xCharge2 = X3({ ...chargeBase, hy: 0.86, lFootZ: -0.3, rFootZ: 0.5, lFootPitch: 40, lFootY: 0.14 });
const xButt = X3({ hw: -20, nw: 20, hy: 0.92, hp: 4, sp: 4, np: -26, hz: 0.26, rArm: -20, rOut: 40, rElbow: 40, tri: 140, triYaw: 0, lArm: 20, lOut: 44, lElbow: 60, lFist: 1, lFootZ: 0.6, rFootZ: -0.4, rFootPitch: 34, rFootY: 0.1 });
const chargeKeys = [[0, xStance], [0.1, xCharge1]];
for (let k = 0; k < 7; k++) chargeKeys.push([0.16 + k * 0.08, k % 2 ? xCharge1 : xCharge2]);
const xKick = { rArm: 20, rOut: 40, rElbow: 92, tri: 14, triYaw: -10, lArm: 60, lOut: 22, lElbow: 70, lFist: 0.6 };
const XK = (p) => wield(p, xKick);
const AXE = {
  ...UNARMED,
  STANCE: xStance,
  BLOCK: wield(BLOCK, { rArm: 70, rOut: 4, rAim: 4, rElbow: 96, tri: 6, triYaw: 40, lArm: 72, lElbow: 120, lFist: 1 }),
  HURT: wield(HURT, { rArm: 20, rOut: 40, rElbow: 60, tri: 30, lArm: 34, lOut: 34, lElbow: 50 }),
  DEAD: { ...DEAD, rArm: 6, rOut: 52, rElbow: 14, tri: 4, triYaw: 8, lGrip: 0, rFist: 1 },
  CROUCH: wield(CROUCH), RISE: wield(RISE, { tri: 4, rArm: 70 }), FALL: wield(FALL, { tri: 20 }),
  TUCK: wield(TUCK, { tri: 88, triYaw: 80, rArm: 44, rOut: 10, rElbow: 70, lFist: 1 }),
  ROLL_TUCK: wield(ROLL_TUCK, { tri: 88, triYaw: 80, rArm: 44, rOut: 10, rElbow: 70, lFist: 1 }),
  idle: (t) => { const s = Math.sin(t * 4.2), b = Math.sin(t * 2.1); return X3({ hy: 0.92 + s * 0.01, sp: 6 + b * 1.5, rArm: 34 + s * 2, tri: 12 + b * 3, lArm: 52 - s * 2 }); },
  walk: (phase, dir) => wield(walk(phase, dir), { hw: -36, nw: 38 }),
  run: (phase) => { const r = run(phase); return { ...r, rElbow: 96, rOut: 26, tri: 24, triYaw: -6, lFist: 0.8 }; },
  ATTACKS: {
    ...ATTACKS,
    jab: keyed([[0, xStance], [0.2, xBack], [0.42, xCut], [0.62, xThru], [1, xThru]]),
    cross: keyed([[0, xThru], [0.14, xThru], [0.42, xRise], [0.64, xOpen], [1, xOpen]]),
    palm: keyed([[0, xOpen], [0.28, xHigh], [0.46, xChop], [0.64, xChop], [1, xStance]]),
    roundhouse: keyed([[0, xStance], [0.3, XK(roundChamber)], [0.48, XK(roundHit)], [0.6, XK(roundHit)], [0.8, XK(roundChamber)], [1, xStance]]),
    frontKick: keyed([[0, xStance], [0.28, XK(kickChamber)], [0.44, XK(kickHit)], [0.6, XK(kickHit)], [0.78, XK(kickChamber)], [1, xStance]]),
    hammer: keyed([[0, xOpen], [0.36, xHigh], [0.52, xChop], [0.72, xChop], [1, xStance]]),
    uppercut: keyed([[0, xStance], [0.3, xLow], [0.5, xUp], [0.68, xUp], [1, xStance]]),
    legSweep: keyed([[0, xStance], [0.28, XK(sweepLow)], [0.48, XK(sweepHit)], [0.66, XK(sweepHit)], [1, xStance]]),
    flyingKick: keyed([[0, wield(RISE, { tri: 4 })], [0.4, XK(flyKick)], [1, XK(flyKick)]]),
    throw: keyed([[0, xStance], [0.34, xWind], [0.52, xHurl], [0.72, xHurl], [1, xStance]]),
    summon: keyed([[0, xStance], [0.16, xAloft], [0.24, xAloft], [0.34, xRoar], [0.86, xRoar], [1, xStance]]),
    charge: keyed([...chargeKeys, [0.74, xCharge1], [0.8, xButt], [0.9, xButt], [1, xStance]]),
    breathe: keyed([[0, xStance], [0.25, xBreathe], [0.88, xBreathe], [1, xStance]]),
    ward: keyed([[0, xStance], [0.3, xWard], [0.8, xWard], [1, xStance]]),
  },
};

// --- The hammer: a wide, low stance, the weight hanging by the knee, every blow
// drawn from a long way back.
const HAFT = { rArm: -20, rOut: 24, rAim: 0, rTwist: -6, rElbow: 44, rWrist: 0, rFist: 1, tri: 146, triYaw: -8, triSlide: 0, lGrip: 0, lArm: 56, lOut: 14, lAim: 16, lTwist: -10, lElbow: 92, lFist: 1 };
const heft = (p, o = {}) => ({ ...p, ...HAFT, ...o });
const wide = { lFootX: 0.1, lFootZ: 0.3, rFootX: -0.16, rFootZ: -0.3 };
const hStance = heft(BASE, { hw: -40, nw: 42, hy: 0.885, sp: 10, np: -10, ...wide });
const H3 = (o) => ({ ...hStance, ...o });
const hBack = H3({ hw: -78, sw: -28, nw: 104, sp: 4, hz: -0.08, hy: 0.87, rArm: -62, rOut: 46, rAim: -20, rElbow: 14, tri: 196, triYaw: 14, lArm: 66, lAim: 70, lElbow: 60 });
const hSwing = H3({ hw: 6, sw: 24, nw: -22, sp: 14, hz: 0.16, hy: 0.88, rArm: 72, rOut: 0, rAim: -28, rElbow: 10, tri: 84, triYaw: 8, lArm: 10, lOut: 34, lElbow: 90, rFootPitch: 28, rFootY: 0.07, rFootYaw: -6 });
const hFollow = H3({ hw: 30, sw: 34, nw: -52, sp: 4, hz: 0.14, hy: 0.92, rArm: 116, rOut: -6, rAim: -4, rElbow: 40, tri: 40, triYaw: 60, lArm: -6, lOut: 36, lElbow: 80, rFootPitch: 34, rFootY: 0.09, rFootYaw: 6 });
const hCross = H3({ hw: -16, sw: 2, nw: 16, sp: 14, hz: 0.16, hy: 0.87, rArm: 80, rOut: 6, rAim: 12, rElbow: 12, tri: 92, triYaw: -10, lArm: 6, lOut: 40, lElbow: 84, rFootPitch: 14, rFootY: 0.03 });
const hWide = H3({ hw: -64, sw: -30, nw: 92, sp: 4, hz: 0.06, hy: 0.88, rArm: 84, rOut: 60, rAim: -34, rElbow: 14, tri: 78, triYaw: -116, lArm: 64, lAim: 46, lElbow: 60 });
const hOver = H3({ hw: -42, sw: -14, nw: 54, hy: 0.99, hp: -10, sp: -20, np: -2, rArm: 172, rOut: 18, rAim: 14, rElbow: 82, tri: -60, lArm: 104, lAim: 44, lElbow: 20, rFootPitch: 22, rFootY: 0.06 });
const hDown = H3({ hw: 8, sw: 18, nw: -14, hy: 0.74, hp: 24, sp: 34, np: -26, hz: 0.22, rArm: 62, rOut: 2, rAim: -24, rElbow: 6, tri: 128, triYaw: 0, lArm: -26, lOut: 40, lElbow: 56, lFootZ: 0.56, rFootYaw: -10, rFootPitch: 38, rFootY: 0.12 });
const hUp = H3({ hw: 4, sw: 22, nw: -14, hy: 1.02, hp: -10, sp: -14, np: -12, rArm: 148, rOut: 4, rAim: -20, rElbow: 12, tri: 22, triYaw: 0, lArm: -6, lOut: 42, lElbow: 70, rFootPitch: 34, rFootY: 0.1, rFootYaw: -4 });
const hDraw = H3({ hw: -74, sw: -30, nw: 102, sp: -8, hz: -0.1, hy: 0.9, rArm: 132, rOut: 40, rAim: -20, rElbow: 96, tri: -84, triYaw: -10, lArm: 92, lAim: 78, lElbow: 10, lFist: 0.2 });
const hCast = H3({ hw: 16, sw: 30, nw: -36, sp: 18, hz: 0.24, hy: 0.86, rArm: 88, rOut: 0, rAim: -42, rElbow: 4, rFist: 0.1, tri: 86, triYaw: 0, lArm: -20, lOut: 40, lElbow: 60, lFootZ: 0.52, rFootYaw: 4, rFootPitch: 38, rFootY: 0.1 });
const hSky = H3({ hw: -8, nw: 10, hy: 1.02, hp: -8, sp: -18, np: -24, rArm: 172, rOut: 12, rElbow: 6, tri: 2, triYaw: 0, lArm: 40, lOut: 44, lElbow: 50, rFootPitch: 20, rFootY: 0.06 });
const hQuake = H3({ hw: 0, sw: 8, nw: -4, hy: 0.6, hp: 30, sp: 34, np: -30, hz: 0.14, rArm: 62, rOut: 4, rAim: -8, rElbow: 14, tri: 126, triYaw: 0, lArm: -30, lOut: 54, lElbow: 40, lFootZ: 0.5, rFootZ: -0.3, rFootPitch: 48, rFootY: 0.13 });
const hKick = { rArm: -30, rOut: 50, rElbow: 40, tri: 158, triYaw: -80, lArm: 58, lOut: 24, lElbow: 80 };
const HK = (p) => heft(p, hKick);
const HAMMER = {
  ...UNARMED,
  STANCE: hStance,
  BLOCK: heft(BLOCK, { rArm: 74, rOut: 0, rAim: 10, rElbow: 92, tri: 16, triYaw: 50, lArm: 70, lElbow: 124 }),
  HURT: heft(HURT, { rArm: 10, rOut: 40, rElbow: 50, tri: 130, lArm: 34, lOut: 34, lElbow: 50 }),
  DEAD: { ...DEAD, rArm: 6, rOut: 56, rElbow: 14, tri: 168, triYaw: 8, lGrip: 0, rFist: 1 },
  CROUCH: heft(CROUCH), RISE: heft(RISE, { rArm: 40, tri: 60 }), FALL: heft(FALL),
  TUCK: heft(TUCK, { tri: 88, triYaw: 80, rArm: 44, rOut: 10, rElbow: 70 }),
  ROLL_TUCK: heft(ROLL_TUCK, { tri: 88, triYaw: 80, rArm: 44, rOut: 10, rElbow: 70 }),
  idle: (t) => { const s = Math.sin(t * 3.2), b = Math.sin(t * 1.7); return H3({ hy: 0.885 + s * 0.008, sp: 10 + b * 2, tri: 146 + b * 4, rArm: -20 + s * 1.5 }); },
  walk: (phase, dir) => heft(walk(phase, dir), { hw: -40, nw: 42, hy: 0.9, sp: 10 }),
  run: (phase) => { const r = run(phase); return { ...r, rElbow: 50, rOut: 26, tri: 130, triYaw: -8, lFist: 1 }; },
  ATTACKS: {
    ...ATTACKS,
    jab: keyed([[0, hStance], [0.26, hBack], [0.46, hSwing], [0.66, hFollow], [1, hFollow]]),
    cross: keyed([[0, hFollow], [0.16, hFollow], [0.44, hCross], [0.66, hWide], [1, hWide]]),
    palm: keyed([[0, hWide], [0.3, hOver], [0.46, hDown], [0.66, hDown], [1, hStance]]),
    roundhouse: keyed([[0, hStance], [0.3, HK(roundChamber)], [0.48, HK(roundHit)], [0.6, HK(roundHit)], [0.8, HK(roundChamber)], [1, hStance]]),
    frontKick: keyed([[0, hStance], [0.28, HK(kickChamber)], [0.44, HK(kickHit)], [0.6, HK(kickHit)], [0.78, HK(kickChamber)], [1, hStance]]),
    hammer: keyed([[0, hWide], [0.36, hOver], [0.52, hDown], [0.74, hDown], [1, hStance]]),
    uppercut: keyed([[0, hStance], [0.3, hBack], [0.5, hUp], [0.68, hUp], [1, hStance]]),
    legSweep: keyed([[0, hStance], [0.28, HK(sweepLow)], [0.48, HK(sweepHit)], [0.66, HK(sweepHit)], [1, hStance]]),
    flyingKick: keyed([[0, heft(RISE)], [0.4, HK(flyKick)], [1, HK(flyKick)]]),
    throw: keyed([[0, hStance], [0.36, hDraw], [0.52, hCast], [0.74, hCast], [1, hStance]]),
    summon: keyed([[0, hStance], [0.16, hSky], [0.27, hSky], [0.36, hQuake], [0.84, hQuake], [1, hStance]]),
  },
};

// --- The staff: crouched and springy, the staff across the body in both hands,
// and spun: `tri` runs past a full turn, so the staff wheels.
const POLE = { lArm: 46, lOut: 8, lAim: 0, lTwist: 0, lElbow: 70, rArm: 0, rOut: 22, rAim: 6, rTwist: -6, rElbow: 92, rWrist: 0, rFist: 1, lFist: 1, tri: 58, triYaw: 14, triSlide: 0, lGrip: 1 };
const twirl = (p, o = {}) => ({ ...p, ...POLE, ...o });
const spry = { hy: 0.87, hp: 0, sp: 20, np: -14, lFootX: 0.09, lFootZ: 0.3, rFootX: -0.14, rFootZ: -0.28, rFootPitch: 14, rFootY: 0.03 };
const mStance = twirl(BASE, { hw: -46, nw: 48, ...spry });
const M3 = (o) => ({ ...mStance, ...o });
const mJab = M3({ hw: -26, sw: 12, nw: 18, hz: 0.14, hy: 0.88, sp: 12, rArm: 44, rOut: 6, rAim: 40, rElbow: 40, tri: 86, triYaw: 2, rFootPitch: 24, rFootY: 0.06 });
const mOut = M3({ hw: -70, sw: -24, nw: 92, sp: 6, rArm: 84, rOut: 50, rAim: -16, rElbow: 50, tri: 88, triYaw: -118, lGrip: 0, lArm: 66, lAim: 50, lElbow: 50, lFist: 0.2 });
const mSweep = M3({ hw: -2, sw: 18, nw: -8, sp: 12, hz: 0.14, hy: 0.86, rArm: 82, rOut: 4, rAim: -18, rElbow: 14, tri: 88, triYaw: 4, lGrip: 0, lArm: 10, lOut: 40, lElbow: 80, lFist: 0.3, rFootPitch: 24, rFootY: 0.06 });
const mAcross = M3({ hw: 22, sw: 32, nw: -44, sp: 14, hz: 0.12, hy: 0.86, rArm: 74, rOut: -4, rAim: 4, rElbow: 36, tri: 92, triYaw: 86, lGrip: 0, lArm: -6, lOut: 44, lElbow: 70, lFist: 0.3, rFootPitch: 30, rFootY: 0.07 });
const mWheel = M3({ hw: -20, sw: 6, nw: 20, hy: 0.96, sp: 2, rArm: 96, rOut: 8, rAim: 14, rElbow: 34, tri: -150, triYaw: 0, lGrip: 0, lArm: 30, lOut: 50, lElbow: 60, lFist: 0.2 });
const mCrash = M3({ hw: -2, sw: 14, nw: -6, hy: 0.72, hp: 22, sp: 28, np: -22, hz: 0.2, rArm: 60, rOut: 2, rAim: 6, rElbow: 12, tri: 106, triYaw: 0, lFootZ: 0.52, rFootPitch: 36, rFootY: 0.11 });
const mAir = M3({ hw: -24, sw: -2, nw: 26, hy: 1.02, hp: -6, sp: -14, np: -4, rArm: 160, rOut: 22, rAim: 4, rElbow: 60, tri: -60, triYaw: 0, lFootZ: 0.2, rFootZ: -0.2, lFootY: 0.1, rFootY: 0.16, rFootPitch: 30 });
const mDip = M3({ hw: -58, sw: -10, nw: 64, hy: 0.7, hp: 18, sp: 18, np: -18, rArm: -30, rOut: 18, rElbow: 60, tri: 122, triYaw: 8 });
const mFlick = M3({ hw: -14, sw: 12, nw: 8, hy: 1.02, hp: -6, sp: -10, np: -10, rArm: 104, rOut: 20, rAim: 12, rElbow: 60, tri: -14, triYaw: 0, rFootPitch: 28, rFootY: 0.09 });
const mCoil = M3({ hw: -78, sw: -26, nw: 100, hy: 0.8, sp: 8, hz: -0.1, rArm: -54, rOut: 22, rElbow: 92, tri: 88, triYaw: 8, lArm: 74, lAim: 60, lElbow: 30 });
const mReach = M3({ hw: -16, sw: 22, nw: 4, hz: 0.26, hy: 0.8, sp: 18, rArm: 64, rOut: 4, rAim: 34, rElbow: 14, tri: 89, triYaw: 0, lFootZ: 0.6, rFootZ: -0.36, rFootPitch: 38, rFootY: 0.11 });
const mPluck = M3({ hw: -20, nw: 24, hy: 0.94, sp: -2, np: -6, rArm: -10, rOut: 30, rElbow: 60, tri: 150, triYaw: -20, lGrip: 0, lArm: 120, lOut: 24, lAim: 10, lElbow: 138, lFist: 0.9 });
const mBlow = M3({ hw: -30, sw: -4, nw: 34, hy: 0.88, sp: 14, np: -4, hz: 0.08, rArm: -20, rOut: 34, rElbow: 50, tri: 150, triYaw: -30, lGrip: 0, lArm: 78, lOut: 18, lAim: 30, lElbow: 70, lFist: 0 });
const mKick = { rArm: 10, rOut: 30, rElbow: 84, tri: 30, triYaw: -20, lGrip: 0, lArm: 60, lOut: 30, lElbow: 70, lFist: 0.3 };
const MK = (p) => twirl(p, mKick);
const STAFF = {
  ...UNARMED,
  STANCE: mStance,
  BLOCK: twirl(BLOCK, { hw: -40, nw: 42, rArm: 58, rOut: 2, rAim: 16, rElbow: 78, tri: 10, triYaw: 0 }),
  HURT: twirl(HURT, { rArm: 10, rOut: 36, rElbow: 60, tri: 30, lGrip: 0, lArm: 34, lOut: 34, lElbow: 50 }),
  DEAD: { ...DEAD, rArm: 6, rOut: 52, rElbow: 14, tri: 4, triYaw: 8, lGrip: 0, rFist: 1 },
  CROUCH: twirl(CROUCH, { tri: 74 }), RISE: twirl(RISE, { tri: 40, rArm: 20, rAim: 22, rElbow: 80 }), FALL: twirl(FALL, { tri: 66, rArm: 10, rOut: 6, rAim: 20, rElbow: 70 }),
  TUCK: twirl(TUCK, { tri: 88, triYaw: 86, rArm: 44, rOut: 10, rElbow: 60 }),
  ROLL_TUCK: twirl(ROLL_TUCK, { tri: 88, triYaw: 86, rArm: 44, rOut: 10, rElbow: 60 }),
  // He never quite keeps still.
  idle: (t) => { const s = Math.sin(t * 5.4), b = Math.sin(t * 2.3), c = Math.sin(t * 1.1); return M3({ hy: 0.87 + Math.abs(s) * 0.018, hz: c * 0.02, sp: 20 + b * 2, nw: 48 + c * 8, tri: 58 + b * 5, rFootY: 0.03 + Math.max(0, s) * 0.02 }); },
  walk: (phase, dir) => twirl(walk(phase, dir), { hw: -46, nw: 48, hy: 0.88, sp: 14, tri: 58 + Math.sin(phase * 12.56) * 3 }),
  run: (phase) => twirl(run(phase), { hw: -14, sw: 4, nw: 10, rArm: -20, rOut: 4, rAim: 18, rElbow: 70, tri: 84, triYaw: 4 }),
  ATTACKS: {
    ...ATTACKS,
    jab: keyed([[0, mStance], [0.26, mJab], [0.56, mJab], [1, mStance]]),
    cross: keyed([[0, mStance], [0.16, mOut], [0.42, mSweep], [0.62, mAcross], [1, mAcross]]),
    palm: keyed([[0, mAcross], [0.14, mWheel], [0.44, { ...mCrash, tri: 106 }], [0.64, mCrash], [1, mStance]]),
    roundhouse: keyed([[0, mStance], [0.3, MK(roundChamber)], [0.48, MK(roundHit)], [0.6, MK(roundHit)], [0.8, MK(roundChamber)], [1, mStance]]),
    frontKick: keyed([[0, mStance], [0.28, MK(kickChamber)], [0.44, MK(kickHit)], [0.6, MK(kickHit)], [0.78, MK(kickChamber)], [1, mStance]]),
    hammer: keyed([[0, mAcross], [0.16, mWheel], [0.34, mAir], [0.5, mCrash], [0.72, mCrash], [1, mStance]]),
    uppercut: keyed([[0, mStance], [0.3, mDip], [0.5, mFlick], [0.68, { ...mFlick, tri: -120 }], [1, { ...mStance, tri: 58 }]]),
    legSweep: keyed([[0, mStance], [0.28, MK(sweepLow)], [0.48, MK(sweepHit)], [0.66, MK(sweepHit)], [1, mStance]]),
    flyingKick: keyed([[0, twirl(RISE, { tri: 40 })], [0.4, MK(flyKick)], [1, MK(flyKick)]]),
    throw: keyed([[0, mStance], [0.36, mCoil], [0.5, mReach], [0.82, mReach], [1, mStance]]),
    summon: keyed([[0, mStance], [0.14, mPluck], [0.24, mPluck], [0.32, mBlow], [0.62, mBlow], [1, mStance]]),
  },
};
// --- Atlas: broad and bowed, as if the sky were still on his back. Big slow
// swings from the shoulder; he strikes the ground as often as his foe.
export const AIRBORNE = { lFootX: 0.1, lFootZ: 0.16, lFootY: 0.4, lFootYaw: 0, lFootPitch: 20, rFootX: -0.1, rFootZ: -0.14, rFootY: 0.22, rFootYaw: -8, rFootPitch: 44 };
const feet = (p) => ({ lFootZ: p.lFootZ * 0.95 + 0.06, lFootY: p.lFootY, rFootZ: p.rFootZ * 0.95 - 0.02, rFootY: p.rFootY });
const GIRTH = { lFootX: 0.15, lFootZ: 0.27, rFootX: -0.21, rFootZ: -0.28, rFootYaw: -40 };
const G3 = (o) => P({ hw: -32, nw: 34, hy: 0.885, hp: 6, sp: 17, np: -16, lArm: 34, lOut: 46, lElbow: 70, lTwist: 34, lFist: 0.6, rArm: 18, rOut: 52, rElbow: 78, rTwist: 30, rFist: 0.6, ...GIRTH, ...o });
const gStance = G3({});
const gDraw = G3({ hw: 14, sw: 22, nw: -20, hz: -0.06, lArm: 34, lOut: 62, lElbow: 70, lFist: 1, rArm: 60, rElbow: 90, rFist: 1 });
const gJab = G3({ hw: -66, sw: -12, nw: 72, hz: 0.14, sp: 14, hy: 0.87, lArm: 90, lOut: 0, lAim: 72, lTwist: 0, lElbow: 6, lFist: 1, rArm: 20, rOut: 40, rElbow: 90, rFist: 1, lFootZ: 0.4, rFootPitch: 18, rFootY: 0.05 });
const gLoad = G3({ hw: -74, sw: -26, nw: 92, hz: -0.04, rArm: 40, rOut: 74, rElbow: 78, rFist: 1, lArm: 70, lElbow: 60, lAim: 40, lFist: 1 });
const gCross = G3({ hw: 26, sw: 28, nw: -46, hz: 0.18, sp: 16, hy: 0.87, rArm: 88, rOut: 0, rAim: -52, rTwist: 0, rElbow: 6, rFist: 1, lArm: 16, lOut: 40, lElbow: 90, lFootZ: 0.4, rFootYaw: 0, rFootPitch: 32, rFootY: 0.08 });
const gFold = G3({ hw: 34, sw: 26, nw: -44, sp: 16, lArm: 86, lOut: -10, lAim: -46, lElbow: 86, lFist: 0.8, rArm: 10, rOut: 44, rElbow: 60 });
const gBack = G3({ hw: -64, sw: -34, nw: 84, hz: 0.14, sp: 8, lArm: 84, lOut: 14, lAim: 88, lTwist: 0, lElbow: 8, lFist: 0.7, rArm: -24, rOut: 46, rElbow: 40, lFootZ: 0.4, rFootPitch: 16, rFootY: 0.04 });
const gOver = G3({ hw: -14, nw: 16, hy: 0.98, hp: -10, hz: -0.06, sp: -16, np: 16, lArm: 144, rArm: 144, lOut: 8, rOut: 8, lElbow: 78, rElbow: 78, lTwist: 0, rTwist: 0, lFist: 1, rFist: 1, rFootPitch: 14, rFootY: 0.03 });
const gMaul = G3({ hw: -6, nw: 6, hy: 0.7, hp: 30, sp: 36, np: -34, hz: 0.18, lArm: 56, rArm: 56, lOut: -2, rOut: -2, lElbow: 6, rElbow: 6, lTwist: 0, rTwist: 0, lFist: 1, rFist: 1, lFootZ: 0.46, rFootZ: -0.36, rFootPitch: 34, rFootY: 0.09 });
const gLean = G3({ hw: -20, nw: 24, hy: 0.84, hp: 14, hz: -0.1, sp: 22, np: -24, lArm: 30, lOut: 20, lElbow: 110, lFist: 1, rArm: -10, rOut: 36, rElbow: 70, rFist: 1 });
const gRam = G3({ hw: -84, sw: -10, nw: 80, hy: 0.8, hp: 10, hr: 14, hz: 0.24, sp: 20, sr: 12, np: -18, lArm: 34, lOut: 18, lElbow: 128, lTwist: -30, lFist: 1, rArm: 4, rOut: 40, rElbow: 80, rFist: 1, lFootZ: 0.56, rFootZ: -0.5, rFootPitch: 40, rFootY: 0.12 });
const gKnee = G3({ hw: -6, nw: 8, hy: 0.95, hp: -6, sp: 2, np: -10, lArm: 50, lOut: 56, lElbow: 40, rArm: 30, rOut: 60, rElbow: 46, lFootX: 0.08, lFootZ: 0.02, rFootX: -0.12, rFootZ: 0.2, rFootY: 0.52, rFootYaw: -10, rFootPitch: 4 });
const gStomp = G3({ hw: 10, nw: -8, hy: 0.78, hp: 18, hz: 0.12, sp: 26, np: -26, lArm: 20, lOut: 50, lElbow: 30, rArm: 34, rOut: 50, rElbow: 34, lFootX: 0.12, lFootZ: -0.2, lFootPitch: 18, lFootY: 0.04, rFootX: -0.14, rFootZ: 0.5, rFootYaw: -6, lFist: 1, rFist: 1 });
const gHoist = G3({ hw: -56, sw: -24, nw: 78, hy: 0.96, hp: -8, hz: -0.08, sp: -8, np: -8, rArm: 150, rOut: 34, rElbow: 84, rFist: 1, lArm: 84, lAim: 52, lElbow: 14, lFist: 0.2, rFootPitch: 8 });
const gDrive = G3({ hw: 18, sw: 22, nw: -22, hy: 0.55, hp: 34, hz: 0.16, sp: 40, np: -44, rArm: 44, rOut: 2, rAim: -22, rElbow: 4, rTwist: 0, rFist: 1, lArm: 20, lOut: 60, lElbow: 60, lFist: 0.3, lFootZ: 0.46, rFootZ: -0.34, rFootYaw: -14, rFootPitch: 46, rFootY: 0.12 });
const gReach = G3({ hw: -8, nw: 8, hy: 0.8, hp: 10, sp: 24, np: -30, lArm: 60, rArm: 60, lOut: 34, rOut: 34, lElbow: 60, rElbow: 60, lFist: 0.1, rFist: 0.1 });
const gLift = G3({ hw: -6, nw: 6, hy: 0.97, hp: -4, hz: -0.02, sp: -8, np: 2, lArm: 146, rArm: 146, lOut: 26, rOut: 26, lElbow: 34, rElbow: 34, lTwist: 0, rTwist: 0, lWrist: -44, rWrist: -44, lFist: 0.05, rFist: 0.05 });
const gBrace = G3({ hw: -6, nw: 6, hy: 1.0, hp: -10, hz: -0.1, sp: -20, np: 14, lArm: 164, rArm: 164, lOut: 28, rOut: 28, lElbow: 40, rElbow: 40, lTwist: 0, rTwist: 0, lWrist: -44, rWrist: -44, lFist: 0.05, rFist: 0.05, rFootPitch: 14, rFootY: 0.03 });
const gSlam = G3({ hw: -4, nw: 4, hy: 0.6, hp: 34, sp: 36, np: -38, hz: 0.14, lArm: 58, rArm: 58, lOut: 20, rOut: 20, lElbow: 10, rElbow: 10, lTwist: 0, rTwist: 0, lWrist: -50, rWrist: -50, lFist: 0.05, rFist: 0.05, lFootZ: 0.44, rFootZ: -0.36, rFootPitch: 40, rFootY: 0.1 });
const CARRYING = { hy: 0.85, hp: 10, sp: 26, np: -26, lArm: 156, rArm: 156, lOut: 40, rOut: 40, lElbow: 60, rElbow: 60, lTwist: 0, rTwist: 0, lWrist: -50, rWrist: -50, lFist: 0.1, rFist: 0.1, hw: -14, sw: 0, nw: 14, lAim: 0, rAim: 0 };
const COLOSSUS = {
  ...UNARMED,
  STANCE: gStance,
  BLOCK: G3({ hy: 0.86, sp: 22, np: -4, lArm: 76, lElbow: 120, rArm: 70, rElbow: 124, lOut: -2, rOut: -2, lFist: 1, rFist: 1 }),
  HURT: { ...HURT, ...GIRTH, hy: 0.89 },
  CROUCH: { ...CROUCH, ...GIRTH },
  carry: (t) => G3({ ...CARRYING, hy: 0.85 + Math.sin(t * 2.2) * 0.008 }),
  carryWalk: (phase, dir) => ({ ...G3(CARRYING), ...feet(walk(phase, dir)) }),
  idle: (t) => { const s = Math.sin(t * 2.6), b = Math.sin(t * 1.3); return G3({ hy: 0.885 + s * 0.009, sp: 17 + b * 3, np: -16 - b * 2, lArm: 34 + s * 2, rArm: 18 + s * 2, lOut: 46 + b * 2, rOut: 52 + b * 2 }); },
  walk: (phase, dir) => ({ ...gStance, ...feet(walk(phase, dir)), hy: 0.89, sp: 17, hr: Math.sin(phase * 2 * Math.PI) * 3 }),
  run: (phase) => ({ ...run(phase), sp: 18, np: -20, lOut: 24, rOut: 24, lElbow: 70, rElbow: 70, lFist: 0.8, rFist: 0.8 }),
  ATTACKS: {
    ...ATTACKS,
    jab: keyed([[0, gStance], [0.22, gDraw], [0.42, gJab], [0.6, gJab], [1, gStance]]),
    cross: keyed([[0, gJab], [0.24, gLoad], [0.44, gCross], [0.62, gCross], [1, gStance]]),
    palm: keyed([[0, gCross], [0.26, gFold], [0.46, gBack], [0.66, gBack], [1, gStance]]),
    roundhouse: keyed([[0, gStance], [0.36, gOver], [0.46, gOver], [0.56, gMaul], [0.76, gMaul], [1, gStance]]),
    hammer: keyed([[0, gBack], [0.36, gOver], [0.44, gOver], [0.54, gMaul], [0.76, gMaul], [1, gStance]]),
    frontKick: keyed([[0, gStance], [0.26, gLean], [0.4, gRam], [0.7, gRam], [1, gStance]]),
    legSweep: keyed([[0, gStance], [0.36, gKnee], [0.44, gKnee], [0.54, gStomp], [0.76, gStomp], [1, gStance]]),
    uppercut: keyed([[0, gStance], [0.3, G3({ hw: -50, hy: 0.74, hp: 20, sp: 20, sw: -14, np: -24, lArm: -18, lOut: 16, lElbow: 90, lTwist: 0, lFist: 1, rArm: 46, rElbow: 100 })], [0.5, G3({ hw: -20, nw: 24, hy: 0.99, hp: -8, sp: -10, sw: 10, np: -8, lArm: 144, lAim: 30, lOut: 0, lTwist: 0, lElbow: 40, lFist: 1, rArm: 20, rElbow: 100, rFootPitch: 30, rFootY: 0.08 })], [0.7, G3({ hw: -20, nw: 24, hy: 0.99, hp: -8, sp: -10, sw: 10, np: -8, lArm: 144, lAim: 30, lOut: 0, lTwist: 0, lElbow: 40, lFist: 1, rArm: 20, rElbow: 100, rFootPitch: 30, rFootY: 0.08 })], [1, gStance]]),
    flyingKick: keyed([[0, RISE], [0.3, { ...gOver, ...AIRBORNE }], [0.62, { ...gOver, ...AIRBORNE }], [0.86, { ...gMaul, ...AIRBORNE, hy: 0.86 }], [1, { ...gMaul, ...AIRBORNE, hy: 0.86 }]]),
    throw: keyed([[0, gStance], [0.34, gHoist], [0.44, gHoist], [0.54, gDrive], [0.8, gDrive], [1, gStance]]),
    summon: keyed([[0, gStance], [0.12, gReach], [0.28, gLift], [0.5, gLift], [0.58, gBrace], [0.65, gSlam], [0.86, gSlam], [1, gStance]]),
  },
};
// --- Iapetus: the long spear in both hands, low and patient; great level sweeps,
// and a charge with the point couched.
const IS = { hw: -50, nw: 50, hy: 0.89, hp: 6, sp: 12, np: -10, lFootX: 0.1, lFootZ: 0.34, rFootX: -0.15, rFootZ: -0.32, tri: 76, triYaw: 6 };
const iStance = hold(BASE, IS);
const I3 = (o) => ({ ...iStance, ...o });
const iThrust = I3({ ...tThrust1, hy: 0.87, hz: 0.14, lFootZ: 0.44, rFootZ: -0.34 });
const iHigh = I3({ ...tThrust2, hy: 0.9, lFootZ: 0.42, rFootZ: -0.32, tri: 82 });
const iPull = I3({ ...tPull, hy: 0.84, lFootZ: 0.3, rFootZ: -0.36 });
const iLunge = I3({ ...tLunge, lFootZ: 0.66, rFootZ: -0.4 });
const iBack = I3({ hw: -84, sw: -32, nw: 104, hz: -0.08, hy: 0.85, sp: 4, rArm: 30, rOut: 66, rAim: -10, rElbow: 34, tri: 86, triYaw: -128, lGrip: 0, lArm: 70, lOut: 24, lAim: 60, lElbow: 60, lFist: 0.3 });
const iReap = I3({ hw: -4, sw: 20, nw: -8, hz: 0.14, sp: 14, rArm: 74, rOut: 6, rAim: -18, rElbow: 12, tri: 88, triYaw: -8, lGrip: 0, lArm: 10, lOut: 42, lElbow: 70, lFist: 0.3, rFootPitch: 24, rFootY: 0.06 });
const iWide = I3({ hw: 28, sw: 36, nw: -54, hz: 0.14, sp: 8, rArm: 80, rOut: -6, rAim: 16, rElbow: 40, tri: 84, triYaw: 78, lGrip: 0, lArm: -10, lOut: 44, lElbow: 60, lFist: 0.3, rFootYaw: 0, rFootPitch: 32, rFootY: 0.08 });
const low = (p, o) => ({ ...p, hy: 0.68, hp: 20, sp: 24, np: -24, tri: 102, lFootZ: 0.42, rFootZ: -0.36, ...o });
const iCouch = I3({ hw: -70, sw: -14, nw: 78, hy: 0.76, hp: 16, hz: -0.12, sp: 18, np: -18, rArm: -40, rOut: 18, rElbow: 92, tri: 89, triYaw: 8, lFootZ: 0.3, rFootZ: -0.42, rFootPitch: 16, rFootY: 0.04 });
const charge = (k) => ({ ...run(k), hw: -20, sw: 0, nw: 18, hp: 18, hy: 0.84, sp: 24, np: -34, ...hold({}, { rArm: -6, rOut: 8, rAim: 26, rElbow: 64, tri: 90, triYaw: 2 }) });
const iAloft = I3({ ...tAloft, hy: 0.98, lFootZ: 0.24, rFootZ: -0.24 });
const iPlant = I3({ ...tPlant, hy: 0.8 });
const LONGSPEAR = {
  ...TRIDENT,
  STANCE: iStance,
  idle: (t) => { const s = Math.sin(t * 3), b = Math.sin(t * 1.5); return I3({ hy: 0.89 + s * 0.008, sp: 12 + b * 2, tri: 76 + b * 2 }); },
  walk: (phase, dir) => ({ ...hold(walk(phase, dir), IS), ...feet(walk(phase, dir)), hy: 0.9 }),
  ATTACKS: {
    ...TRIDENT.ATTACKS,
    jab: keyed([[0, iStance], [0.28, iThrust], [0.55, iThrust], [1, iStance]]),
    cross: keyed([[0, iStance], [0.34, iHigh], [0.56, iHigh], [1, iStance]]),
    palm: keyed([[0, iStance], [0.26, iPull], [0.42, iLunge], [0.64, iLunge], [1, iStance]]),
    roundhouse: keyed([[0, iStance], [0.34, iBack], [0.42, iBack], [0.54, iReap], [0.66, iWide], [0.78, iWide], [1, iStance]]),
    legSweep: keyed([[0, iStance], [0.34, low(iBack)], [0.42, low(iBack)], [0.54, low(iReap)], [0.66, low(iWide)], [0.78, low(iWide)], [1, iStance]]),
    throw: (k) => (k < 0.5 ? lancePoise(k / 0.5) : k < 0.86 ? lerpPose(iCouch, charge(((k - 0.5) / 0.36) * 2.1), Math.min(1, (k - 0.5) / 0.05)) : lerpPose(charge(2.1), iStance, ease((k - 0.86) / 0.14))),
    summon: keyed([[0, iStance], [0.16, iAloft], [0.42, iAloft], [0.5, iPlant], [0.84, iPlant], [1, iStance]]),
  },
};
const lancePoise = keyed([[0, iStance], [0.4, iCouch], [1, I3({ ...iCouch, hz: -0.2, hy: 0.73 })]]);
// Oya: a machete in each hand. Sango's one-handed stances, with the left fist
// closed on its blade too.
const fist = (p) => (typeof p === 'function' ? (...a) => ({ ...p(...a), lFist: 1 }) : p && typeof p === 'object' && 'hy' in p ? { ...p, lFist: 1 } : p);
const DUAL = Object.fromEntries(Object.entries(AXE).map(([k, v]) => [k, k === 'ATTACKS' ? Object.fromEntries(Object.entries(v).map(([n, f]) => [n, fist(f)])) : fist(v)]));

// Artemis: the bow in her closed left fist, the right hand free to draw. She
// turns side-on, pushes the bow out at the foe and draws to her cheek.
const bDraw = { ...DUAL.STANCE, hw: -74, sw: -18, nw: 86, sp: 4, np: -2, hz: 0.02, lArm: 90, lOut: 0, lAim: 84, lTwist: 10, lElbow: 4, lFist: 1, rArm: 105, rOut: 30, rAim: -50, rTwist: 0, rElbow: 170, rFist: 1, tri: 90, triYaw: 0, nock: 1, lFootZ: 0.36, rFootZ: -0.3 };
const bLoose = { ...bDraw, nock: 0, rArm: 98, rOut: 50, rAim: -80, rElbow: 120 };
// Before the draw, an arrow is taken and set, as an archer does: the bow drawn
// in upright before the chest, the right hand reaches back to the quiver's
// mouth, pulls an arrow up and out (carry: it is in the fingers, head down
// behind), brings it round (arrowFwd: turned to point through the bow) and sets
// it on the string; then the bow goes out to the foe as it is drawn. The angles
// were searched so the hand meets the quiver's mouth (4 mm), clears it (2 mm)
// and meets the string (4 mm), on Ochosi.
const bSet = { ...bDraw, hw: -55, sw: -11, nw: 63, lArm: -26, lOut: -16, lAim: 47, lTwist: 10, lElbow: 138, nock: 0 };
const bReach = { ...bSet, rArm: 110, rOut: -5, rAim: -43, rTwist: 0, rElbow: 164, rFist: 0.3, carry: 0, arrowFwd: 0 };
const bPull = { ...bSet, rArm: 131, rOut: 4, rAim: -20, rTwist: 30, rElbow: 108, rFist: 0.8, carry: 1, arrowFwd: 0 };
const bNock = { ...bSet, rArm: 48, rOut: -90, rAim: 80, rTwist: 8, rElbow: 83, rFist: 0.8, carry: 1, arrowFwd: 1 };
// The draw: the hand pulls straight back along the arrow while the bow goes out
// to the foe. Fitted as a path (each step from the last, within 1 cm), since
// blending the angles of the nock and the full draw swings the arm over the head.
const bPath = [
  { ...bDraw, hw: -58.8, sw: -12.4, nw: 67.6, lArm: -2.8, lOut: -12.8, lAim: 54.4, lTwist: 10, lElbow: 111.2, nock: 0.2, rArm: 28, rOut: -95, rAim: 80, rTwist: 3, rElbow: 103, rFist: 1, carry: 0, arrowFwd: 1 },
  { ...bDraw, hw: -62.6, sw: -13.8, nw: 72.2, lArm: 20.4, lOut: -9.6, lAim: 61.8, lTwist: 10, lElbow: 84.4, nock: 0.4, rArm: 6, rOut: -115, rAim: 80, rTwist: 1, rElbow: 124, rFist: 1, carry: 0, arrowFwd: 1 },
  { ...bDraw, hw: -66.4, sw: -15.2, nw: 76.8, lArm: 43.6, lOut: -6.4, lAim: 69.2, lTwist: 10, lElbow: 57.6, nock: 0.6, rArm: -19, rOut: -128, rAim: 80, rTwist: 0, rElbow: 141, rFist: 1, carry: 0, arrowFwd: 1 },
  { ...bDraw, hw: -70.2, sw: -16.6, nw: 81.4, lArm: 66.8, lOut: -3.2, lAim: 76.6, lTwist: 10, lElbow: 30.8, nock: 0.8, rArm: -53, rOut: -137, rAim: 80, rTwist: 0, rElbow: 156, rFist: 1, carry: 0, arrowFwd: 1 },
];
const bDrawn = { ...bDraw, rArm: -94, rOut: -120, rAim: 89, rTwist: 0, rElbow: 170 }; // bDraw's hand, reached the same way round
const bLet = { ...bDraw, nock: 0, rArm: -140, rOut: -123, rAim: 90, rTwist: 0, rElbow: 168, rFist: 0.4 }; // the string let go, the hand flicks back
export const BOW_DRAW = bDraw; // for tuning
const sky = (p) => ({ ...p, sp: -18, np: -26, hy: 0.9, lArm: 146, rArm: 138 });
// At rest she carries the bow low in front, its string away from her face, and
// her drawing hand loose by her side.
const ARMS = ['lArm', 'lOut', 'lAim', 'lTwist', 'lElbow', 'lWrist', 'lFist', 'rArm', 'rOut', 'rAim', 'rTwist', 'rElbow', 'rWrist', 'rFist', 'tri', 'triYaw', 'nock', 'carry', 'arrowFwd'];
const bStance = { ...DUAL.STANCE, hw: -40, sw: -6, nw: 44, lArm: 38, lOut: 6, lAim: 70, lTwist: 10, lElbow: 24, lWrist: 0, lFist: 1, rArm: 16, rOut: 26, rAim: 0, rTwist: -20, rElbow: 34, rWrist: 0, rFist: 0.35, tri: 64, triYaw: 0, nock: 0 };
export const BOW_STANCE = bStance; // for tuning
const carry = (p, o = {}) => { const q = { ...p }; for (const k of ARMS) q[k] = bStance[k]; return Object.assign(q, o); };
const BOW = { ...DUAL,
  STANCE: bStance,
  idle: (t) => { const s = Math.sin(t * 4.2), b2 = Math.sin(t * 2.1); return { ...bStance, hy: 0.93 + s * 0.008, sp: 6 + b2 * 1.5, lArm: bStance.lArm + s * 1.5, rArm: bStance.rArm + b2 * 2 }; },
  walk: (phase, dir) => carry(walk(phase, dir), { hw: -34, nw: 36 }),
  run: (phase) => { const r = run(phase); return carry(r, { lArm: 30 - (r.lArm - 4) * 0.15, rArm: 10 + (r.rArm - 4) * 0.5, rElbow: 80 }); },
  // Up close she fights bare-handed, the bow fist striking like a cestus, and kicks.
  ATTACKS: { ...Object.fromEntries(Object.entries(UNARMED.ATTACKS).map(([n, f]) => [n, fist(f)])),
  shoot: keyed([[0, bStance], [0.16, bReach], [0.3, bPull], [0.46, bNock], [0.49, bPath[0]], [0.52, bPath[1]], [0.555, bPath[2]], [0.59, bPath[3]], [0.62, bDrawn], [0.72, bDrawn], [0.76, bLet], [0.9, bLet], [1, bStance]]),
  volley: keyed([[0, bStance], [0.22, sky(bDraw)], [0.42, sky(bDraw)], [0.47, sky(bLoose)], [0.88, sky(bLoose)], [1, bStance]]),
} };

// Oshun: the fan raised in her left hand beside her, the brass sword low and
// ready in her right, the stance of a dancer more than a boxer.
const carryOf = (st) => (p, o = {}) => { const q = { ...p }; for (const k of ARMS) q[k] = st[k]; return Object.assign(q, o); };
const fStance = { ...DUAL.STANCE, hw: -30, sw: -4, nw: 34, lArm: 70, lOut: 56, lAim: 40, lTwist: 30, lElbow: 64, lWrist: 0, lFist: 1, rArm: 36, rOut: 40, rAim: -6, rTwist: -10, rElbow: 96, rWrist: 0, rFist: 1, tri: 24, triYaw: 30, nock: 0 };
export const FAN_STANCE = fStance; // for tuning
const fCarry = carryOf(fStance);
const fSweep = { ...fStance, hw: -62, sw: -16, nw: 70, hz: 0.12, lArm: 90, lOut: 2, lAim: 80, lTwist: 0, lElbow: 12, rArm: 20, rOut: 30, rElbow: 70, lFootZ: 0.42 };
const fWind = { ...fStance, hw: -10, sw: 10, nw: 14, lArm: 110, lOut: 60, lAim: -30, lElbow: 60 };
const fRaise = { ...fStance, hw: -14, nw: 16, sp: -12, np: -20, hy: 0.95, lArm: 160, lOut: 36, lElbow: 30, rArm: 150, rOut: 30, rElbow: 40, tri: 10 };
const FAN = { ...DUAL,
  STANCE: fStance,
  idle: (t) => { const s = Math.sin(t * 3.2), c = Math.sin(t * 1.6); return { ...fStance, hy: 0.93 + s * 0.008, sp: 6 + c * 1.5, lArm: fStance.lArm + s * 3, lElbow: fStance.lElbow - s * 4 }; },
  walk: (phase, dir) => fCarry(walk(phase, dir), { hw: -30, nw: 34 }),
  run: (phase) => { const r = run(phase); return fCarry(r, { lArm: 70, lElbow: 90, rArm: 10 + (r.rArm - 4) * 0.5, rElbow: 80 }); },
  ATTACKS: { ...DUAL.ATTACKS,
    sweep: keyed([[0, fStance], [0.3, fWind], [0.5, fSweep], [0.8, fSweep], [1, fStance]]),
    flood: keyed([[0, fStance], [0.3, fRaise], [0.75, fRaise], [1, fStance]]),
  },
};

const SETS = { ember: AXE, trident: TRIDENT, panoply: SHIELD, axe: AXE, hammer: HAMMER, staff: STAFF, colossus: COLOSSUS, spear: LONGSPEAR, lance: TRIDENT, bident: TRIDENT, hoplon: SHIELD, machetes: DUAL, gungnir: TRIDENT, firespear: TRIDENT, was: TRIDENT, cleaver: AXE, sword: AXE, sanjian: TRIDENT, bow: BOW, huntbow: BOW, sunbow: BOW, knives: DUAL, fansword: FAN, shashara: AXE, ramaxe: AXE, webstaff: STAFF, mma: AXE, khopesh: AXE, oath: AXE, harpe: AXE, xiphos: AXE };

// --- What everyone can do, whatever is in his hands: seize a foe and hurl him,
// and turn right round into a kick. `turn` in the frame data spins the body.
const grapple = (st) => {
  const A = (o) => ({ ...st, lGrip: 0, lTwist: 0, rTwist: 0, triYaw: 0, ...o });
  const reach = A({ hw: -14, sw: 4, nw: 12, hy: 0.86, hz: 0.2, sp: 18, np: -14, lArm: 86, lOut: 10, lAim: 10, lElbow: 14, lFist: 0.1, rArm: 78, rOut: 14, rAim: 0, rElbow: 22, tri: -20, lFootZ: 0.46, rFootPitch: 26, rFootY: 0.06 });
  const haul = A({ hw: -10, nw: 10, hy: 0.76, hz: 0.06, hp: 10, sp: 14, np: -14, lArm: 74, lOut: 8, lAim: 6, lElbow: 62, lFist: 0.8, rArm: 66, rOut: 12, rElbow: 66, tri: -30, lFootZ: 0.34, rFootZ: -0.3 });
  const aloft = A({ hw: -10, nw: 12, hy: 0.98, hp: -6, sp: -16, np: -16, lArm: 170, lOut: 10, lElbow: 18, lFist: 0.4, rArm: 166, rOut: 14, rElbow: 22, tri: -50, lFootZ: 0.3, rFootZ: -0.28 });
  const hurl = A({ hw: 0, sw: 8, nw: -4, hy: 0.82, hz: 0.2, hp: 18, sp: 28, np: -26, lArm: 78, lOut: 6, lElbow: 6, lFist: 0, rArm: 74, rOut: 8, rElbow: 8, tri: 60, lFootZ: 0.52, rFootPitch: 34, rFootY: 0.09 });
  return {
    grab: keyed([[0, st], [0.36, reach], [0.62, reach], [1, st]]),
    toss: keyed([[0, reach], [0.16, haul], [0.4, aloft], [0.5, aloft], [0.62, hurl], [0.8, hurl], [1, st]]),
    // Picked up at the waist and driven into the ground.
    slam: keyed([[0, reach], [0.16, haul], [0.38, { ...aloft, lArm: 130, rArm: 126 }], [0.44, { ...aloft, lArm: 130, rArm: 126 }], [0.58, { ...hurl, hy: 0.62, sp: 40, lArm: 60, rArm: 56 }], [0.8, { ...hurl, hy: 0.62, sp: 40, lArm: 60, rArm: 56 }], [1, st]]),
    // Up and back over his own head.
    over: keyed([[0, reach], [0.16, haul], [0.36, aloft], [0.54, { ...aloft, hy: 0.86, hp: -14, sp: -34, np: -30 }], [0.72, { ...aloft, hy: 0.86, hp: -14, sp: -34, np: -30 }], [1, st]]),
    // Swung right round by the belt and let go.
    swing: keyed([[0, reach], [0.16, haul], [0.3, { ...haul, sp: -10, lElbow: 20, rElbow: 24 }], [0.56, { ...haul, sp: -10, lElbow: 20, rElbow: 24 }], [0.66, hurl], [0.8, hurl], [1, st]]),
  };
};
// The kicking leg over whatever the hands are doing.
const legs = (p) => Object.fromEntries(['hw', 'nw', 'hp', 'hr', 'hy', 'hz', 'sp', 'sw', 'np', 'lFootX', 'lFootY', 'lFootZ', 'lFootYaw', 'lFootPitch', 'rFootX', 'rFootY', 'rFootZ', 'rFootYaw', 'rFootPitch', 'lKick', 'lTurn', 'lPoint', 'rKick', 'rTurn', 'rPoint'].map((n) => [n, p[n]]));
const spinHit = { ...roundHit, rFootY: 1.24, rFootZ: 1.16 };
const spinning = (st) => {
  const K = (p) => ({ ...st, ...legs(p), lGrip: 0, lArm: 60, lOut: 34, lElbow: 70 });
  return keyed([[0, st], [0.14, K({ ...roundChamber, rFootY: 0.3, rFootZ: 0, hy: 0.9 })], [0.38, K(roundChamber)], [0.48, K(spinHit)], [0.64, K(spinHit)], [0.8, K(roundChamber)], [1, st]]);
};

// --- Kung fu: Wukong, Nezha and Erlang. The weapon rides behind the back, the
// lead palm is out in front, and the blows are palms, snapping kicks and turns.
const BACK = { rArm: -34, rOut: 30, rAim: 0, rTwist: 0, rElbow: 40, rWrist: 0, rFist: 1, tri: -32, triYaw: 0, triSlide: 0, lGrip: 0 };
/** A weapon's own blow, borrowed by a fighting style: it comes round from the style's
 *  stance. A blow of a chain takes its time over that, for it was made to follow another. */
const CHAINED = new Set(['jab', 'cross', 'palm', 'hammer', 'uppercut']);
const borrow = (st, n, fn) => { const by = CHAINED.has(n) ? 0.36 : 0.14; return (k) => lerpPose(st, fn(k), ease(Math.min(1, k / by))); };
const kungfu = (base) => {
  const st = { ...BASE, ...BACK, hw: -52, nw: 54, hy: 0.83, hp: 2, sp: 2, np: -4, lArm: 74, lOut: 4, lAim: 36, lTwist: 0, lElbow: 34, lWrist: -48, lFist: 0.05, lFootX: 0.05, lFootZ: 0.36, lFootYaw: -4, rFootX: -0.12, rFootZ: -0.22, rFootYaw: -60 };
  const F = (o) => ({ ...st, ...o });
  const K = (p) => F({ ...legs(p), lArm: 66, lOut: 30, lAim: 20, lElbow: 60 });
  const palm = F({ hw: -46, sw: 4, nw: 46, hz: 0.18, hy: 0.78, sp: 10, lArm: 92, lAim: 50, lOut: 0, lElbow: 2, lWrist: -66, lFist: 0, lFootZ: 0.54, rFootZ: -0.36, rFootYaw: -40, rFootPitch: 20, rFootY: 0.05 });
  const coil = F({ hw: -66, sw: -16, nw: 78, hy: 0.8, lArm: 30, lElbow: 120, lAim: 10, lWrist: -40 });
  const snapUp = K({ ...kickChamber, hy: 0.93 }), snap = K({ ...kickHit, rFootY: 0.86, rFootZ: 1.32 });
  const low = K({ ...sweepLow, hy: 0.54 }), tail = K({ ...sweepHit, hy: 0.46 });
  const high = K({ ...roundHit }), chamber = K(roundChamber);
  const guard = F({ hy: 0.8, sp: 8, lArm: 96, lAim: 26, lElbow: 74, lWrist: -40, rArm: 50, rOut: 10, rAim: 14, rElbow: 92, tri: 10 });
  const A = Object.fromEntries(Object.entries(base.ATTACKS).map(([n, fn]) => [n, n === 'flyingKick' ? fn : borrow(st, n, fn)]));
  return {
    ...base, STANCE: st, BLOCK: guard,
    idle: (t) => { const s = Math.sin(t * 3.4), b = Math.sin(t * 1.7); return F({ hy: 0.83 + s * 0.008, lArm: 74 + b * 4, lElbow: 34 + s * 4, sp: 2 + b * 2, tri: -32 + b * 3 }); },
    walk: (phase, dir) => F({ ...feet(walk(phase, dir)), hy: 0.88 }),
    ATTACKS: {
      ...A,
      s1: keyed([[0, st], [0.14, coil], [0.32, palm], [0.58, palm], [1, st]]),
      s2: keyed([[0, palm], [0.26, snapUp], [0.42, snap], [0.58, snap], [0.8, snapUp], [1, st]]),
      k1: keyed([[0, st], [0.26, chamber], [0.44, high], [0.6, high], [0.8, chamber], [1, st]]),
      frontKick: keyed([[0, st], [0.26, snapUp], [0.42, snap], [0.6, snap], [0.8, snapUp], [1, st]]),
      spinKick: keyed([[0, st], [0.14, low], [0.34, chamber], [0.46, high], [0.66, high], [0.82, chamber], [1, st]]),
      k2: keyed([[0, chamber], [0.3, snapUp], [0.46, snap], [0.62, snap], [0.8, snapUp], [1, st]]),
      legSweep: keyed([[0, st], [0.24, low], [0.4, tail], [0.72, tail], [1, st]]),
      k3: keyed([[0, st], [0.24, low], [0.4, tail], [0.72, tail], [1, st]]),
    },
  };
};

// --- The other styles. Each is a stance, a way of moving, and blows for the free
// hand, the legs and the head; what is in the hands stays as its weapon has it.
const LEFT = ['lArm', 'lOut', 'lAim', 'lTwist', 'lElbow', 'lWrist', 'lFist'];
function crafted(base, craft) {
  const shield = base === SHIELD, keep = shield || base === BOW || base === FAN, full = keep || base === DUAL;
  // The left hand is only free if nothing is in it; full, it still strikes, as a fist or with the shield.
  const left = (o, strike) => {
    const q = { ...o };
    if (!('lArm' in q)) return q;
    if (keep && !(strike && 'lArm' in q)) for (const n of LEFT) delete q[n];
    else if (shield) for (const n of LEFT) q[n] = aBash[n];
    else if (full) q.lFist = 1;
    q.lGrip = 0;
    return q;
  };
  const st = { ...base.STANCE, ...left(craft.stance), ...(base === AXE || base === DUAL ? craft.hilt : null) };
  const F = (o, strike = false) => ({ ...st, ...left(o, strike) });
  const K = (p, o = {}) => F({ ...legs(p), ...o });
  const A = Object.fromEntries(Object.entries(base.ATTACKS).map(([n, fn]) => [n, n === 'flyingKick' ? fn : borrow(st, n, fn)]));
  return {
    ...base, STANCE: st,
    idle: (t) => ({ ...st, ...craft.sway(t, st) }),
    walk: (phase, dir) => ({ ...st, ...feet(walk(phase, dir)), hy: Math.max(st.hy, 0.88) }),
    ATTACKS: { ...A, spinKick: spinning(st), ...craft.blows(F, K, st, A) },
  };
}
// Blows several of them share.
const straight = { hw: -62, sw: -8, sp: 8, nw: 66, hz: 0.16, hy: 0.88, lArm: 90, lOut: 0, lAim: 70, lTwist: 0, lElbow: 4, lWrist: 0, lFist: 1, lFootZ: 0.42, rFootPitch: 18, rFootY: 0.05 };
const lowHit = { ...roundHit, hr: 4, hp: -4, sp: 2, hy: 0.93, rFootY: 0.52, rFootZ: 1.14 };
const lowChamber = { ...roundChamber, rFootY: 0.4, rFootZ: 0.05, hy: 0.93 };
const kneeUp = { ...kickChamber, hw: 10, nw: -6, hp: -12, hy: 0.98, hz: 0.26, sp: 14, np: -10, rFootX: -0.04, rFootZ: 0.56, rFootY: 0.68, rFootPitch: 40, rPoint: 34, lFootZ: 0.1 };
const kneeLow = { ...kickChamber, rFootZ: -0.2, rFootY: 0.12, hy: 0.9 };

// Pankration, the Greek all-in fight: upright, both hands up and half open.
// Straight lefts, knees, the elbow, and the heel to the belly.
const PANKRATION = {
  stance: { hw: -40, nw: 42, hy: 0.9, sp: 10, np: -8, lArm: 86, lOut: 8, lAim: 34, lTwist: 0, lElbow: 62, lWrist: -16, lFist: 0.2, lFootZ: 0.28, rFootZ: -0.26 },
  sway: (t, st) => { const s = Math.sin(t * 4.6), b = Math.sin(t * 2.3); return { hy: st.hy + s * 0.01, hz: b * 0.02, sp: st.sp + b * 2, lArm: st.lArm + s * 2 }; },
  blows(F, K, st) {
    const elbowBack = F({ hw: -10, sw: 10, nw: 4, lArm: 70, lOut: 60, lAim: 0, lTwist: 0, lElbow: 130, lWrist: 0, lFist: 1 }, true);
    const elbow = F({ hw: -74, sw: -22, nw: 90, sp: 10, hz: 0.2, hy: 0.87, lArm: 88, lOut: 10, lAim: 66, lTwist: 0, lElbow: 140, lWrist: 0, lFist: 1, lFootZ: 0.46, rFootPitch: 26, rFootY: 0.07 }, true);
    const belly = K({ ...kickHit, rFootY: 0.76, rFootZ: 1.3 });
    return {
      s1: keyed([[0, st], [0.28, F(straight, true)], [0.56, F(straight, true)], [1, st]]),
      s3: keyed([[0, st], [0.22, K(kneeLow)], [0.42, K(kneeUp)], [0.62, K(kneeUp)], [1, st]]),
      k1: keyed([[0, st], [0.28, K(lowChamber)], [0.44, K(lowHit)], [0.62, K(lowHit)], [1, st]]),
      k2: keyed([[0, st], [0.24, elbowBack], [0.42, elbow], [0.62, elbow], [1, st]]),
      k3: keyed([[0, st], [0.28, K(kickChamber)], [0.42, belly], [0.62, belly], [0.8, K(kickChamber)], [1, st]]),
    };
  },
};

// Dambe, Hausa boxing, with the wrestling grounds beside it: the lead arm is the
// shield, held long; the strong arm is the spear, cocked; and the leg whips.
const DAMBE = {
  stance: { hw: -58, sw: -8, nw: 64, hy: 0.84, sp: 12, np: -6, lArm: 92, lOut: 2, lAim: 52, lTwist: 0, lElbow: 14, lWrist: -34, lFist: 0.05, lFootX: 0.09, lFootZ: 0.4, rFootX: -0.15, rFootZ: -0.32 },
  hilt: { rArm: -6, rOut: 48, rAim: 0, rElbow: 112, tri: -24, triYaw: 0 }, // a blade is cocked behind the shoulder, clear of the face
  // A drummer's bounce, the front foot patting the ground.
  sway: (t, st) => { const s = Math.abs(Math.sin(t * 4)), p = Math.max(0, Math.sin(t * 4)); return { hy: st.hy + s * 0.02, lFootY: p * 0.035, lFootPitch: -p * 14, sp: st.sp + s * 3 }; },
  blows(F, K, st, A) {
    const slapUp = F({ hw: -40, nw: 44, hy: 0.88, lArm: 140, lOut: 16, lAim: 30, lTwist: 0, lElbow: 50, lWrist: 0, lFist: 0 }, true);
    const slap = F({ hw: -60, sw: -12, nw: 70, hz: 0.2, hy: 0.8, sp: 20, np: -12, lArm: 72, lOut: 0, lAim: 62, lTwist: 0, lElbow: 4, lWrist: -10, lFist: 0, lFootZ: 0.52, rFootPitch: 20, rFootY: 0.05 }, true);
    const whip = K({ ...roundHit, rFootY: 0.96, rFootZ: 1.12, hp: -10 });
    const stompUp = K({ ...kickChamber, rFootY: 0.72, rFootZ: 0.34, hy: 1.0, sp: -10 });
    const stomp = F({ hw: 6, nw: -4, hy: 0.62, hz: 0.24, hp: 16, sp: 26, np: -24, lFootX: 0.12, lFootZ: -0.1, rFootX: -0.1, rFootZ: 0.52, rFootYaw: -6, rFootPitch: 0, rFootY: 0 });
    return {
      s1: keyed([[0, st], [0.2, slapUp], [0.38, slap], [0.6, slap], [1, st]]),
      s3: keyed([[0, st], [0.26, K(roundChamber)], [0.42, whip], [0.6, whip], [1, st]]),
      s4: A.hammer,
      k1: keyed([[0, st], [0.28, K(lowChamber)], [0.44, K(lowHit)], [0.62, K(lowHit)], [1, st]]),
      k2: keyed([[0, st], [0.24, K(kneeLow)], [0.42, K(kneeUp)], [0.62, K(kneeUp)], [1, st]]),
      k3: keyed([[0, st], [0.34, stompUp], [0.5, stomp], [0.76, stomp], [1, st]]),
    };
  },
};

// Glima, the wrestling of the Norse: stood tall and square, always stepping, hands
// low for the belt. Shoulder, heel hook, forehead and knee.
const GLIMA = {
  stance: { hw: -24, nw: 26, hy: 0.95, sp: 4, np: -4, lArm: 46, lOut: 22, lAim: 20, lTwist: 0, lElbow: 58, lWrist: -10, lFist: 0.3, lFootX: 0.13, lFootZ: 0.16, rFootX: -0.17, rFootZ: -0.16 },
  // The tread of a glima bout: weight from one foot to the other.
  sway: (t, st) => { const s = Math.sin(t * 3.4); return { hx: s * 0.035, hr: s * 3, sr: -s * 4, lFootY: Math.max(0, -s) * 0.05, rFootY: Math.max(0, s) * 0.05, hy: st.hy - Math.abs(s) * 0.01 }; },
  blows(F, K, st, A) {
    const load = F({ hw: -44, sw: -6, nw: 52, hy: 0.84, hz: -0.06, sp: 14, lArm: 10, lOut: 20, lAim: 0, lTwist: 0, lElbow: 110, lWrist: 0, lFist: 1 }, true);
    const barge = F({ hw: -78, sw: -10, sr: 10, nw: 84, hy: 0.8, hz: 0.32, hp: 10, sp: 16, np: -6, lArm: 24, lOut: 8, lAim: 30, lTwist: 0, lElbow: 128, lWrist: 0, lFist: 1, lFootZ: 0.6, rFootZ: -0.4, rFootPitch: 32, rFootY: 0.09 }, true);
    const hookBack = K({ ...sweepLow, hy: 0.86, rFootZ: 0.1, rFootY: 0.1, sp: 8, hp: 6 });
    const hook = K({ ...sweepHit, hy: 0.82, rFootZ: 1.02, rFootY: 0.14, hp: -4, sp: 0 });
    const rear = F({ hw: -20, nw: 20, hy: 0.96, hp: -8, sp: -20, np: -22, lArm: 70, lOut: 24, lAim: 10, lTwist: 0, lElbow: 60, lWrist: 0, lFist: 0.8 });
    const butt = F({ hw: -14, nw: 14, hy: 0.85, hz: 0.3, hp: 18, sp: 28, np: 26, lArm: 30, lOut: 26, lAim: 0, lTwist: 0, lElbow: 80, lWrist: 0, lFist: 0.8, lFootZ: 0.54, rFootZ: -0.36, rFootPitch: 34, rFootY: 0.1 });
    return {
      s1: keyed([[0, st], [0.22, load], [0.4, barge], [0.62, barge], [1, st]]),
      s3: keyed([[0, st], [0.24, hookBack], [0.42, hook], [0.64, hook], [1, st]]),
      s4: A.palm,
      k1: keyed([[0, st], [0.28, K(lowChamber)], [0.44, K(lowHit)], [0.62, K(lowHit)], [1, st]]),
      k2: keyed([[0, st], [0.26, rear], [0.42, butt], [0.62, butt], [1, st]]),
      k3: keyed([[0, st], [0.24, K(kneeLow)], [0.42, K({ ...kneeUp, hy: 1.03 })], [0.62, K({ ...kneeUp, hy: 1.03 })], [1, st]]),
    };
  },
};

// Tahtib, the stick fight of Egypt: the weapon lifted over the head and wheeled,
// every blow running into the next, half a dance.
const TAHTIB = {
  stance: { hw: -36, nw: 38, hy: 0.92, sp: 0, np: -4, lArm: 66, lOut: 30, lAim: 20, lTwist: 0, lElbow: 40, lWrist: -20, lFist: 0.1, rArm: 150, rOut: 34, rAim: 8, rTwist: 0, rElbow: 52, rWrist: 0, tri: -58, triYaw: 0, triSlide: 0, lFootZ: 0.26, rFootZ: -0.24 },
  sway: (t, st) => { const s = Math.sin(t * 2.6), c = Math.cos(t * 2.6); return { hy: st.hy + Math.abs(s) * 0.012, hx: s * 0.02, tri: st.tri + s * 16, triYaw: c * 22, rArm: st.rArm + c * 5, lArm: st.lArm - s * 5 }; },
  blows(F, K, st, A) {
    const M = (p, o = {}) => F({ ...p, triSlide: 0, ...o, lGrip: 0 });
    const free = { lArm: 40, lOut: 50, lAim: 0, lTwist: 0, lElbow: 40, lWrist: 0, lFist: 0.1 };
    const raise = M(mWheel, { ...free, hy: 0.98, rArm: 160, tri: -80 }), cut = M(mCrash, { ...free, hy: 0.82, tri: 100 });
    const lowOne = (p) => M(p, { ...free, hy: 0.64, hp: 14, sp: 20, rArm: 54 });
    const wheel = M(mWheel, { ...free, rArm: 158, tri: -420 }), leap = M(mAir, { ...free, tri: -60 });
    return {
      s1: keyed([[0, st], [0.24, raise], [0.42, cut], [0.6, cut], [1, cut]]),
      s2: keyed([[0, cut], [0.18, M(mOut, free)], [0.42, M(mSweep, free)], [0.62, M(mAcross, free)], [1, M(mAcross, free)]]),
      s3: keyed([[0, M(mAcross, free)], [0.24, lowOne(mOut)], [0.44, lowOne(mSweep)], [0.64, lowOne(mAcross)], [1, st]]),
      s4: keyed([[0, wheel], [0.36, leap], [0.52, cut], [0.74, cut], [1, st]]),
      k1: keyed([[0, st], [0.28, K(roundChamber)], [0.44, K(roundHit)], [0.6, K(roundHit)], [0.8, K(roundChamber)], [1, st]]),
      k2: keyed([[0, st], [0.24, M(mOut, free)], [0.44, M(mSweep, free)], [0.64, M(mAcross, free)], [1, M(mAcross, free)]]),
      k3: keyed([[0, st], [0.28, K(sweepLow)], [0.44, K(sweepHit)], [0.68, K(sweepHit)], [1, st]]),
    };
  },
};
const CRAFTS = { pankration: PANKRATION, dambe: DAMBE, glima: GLIMA, tahtib: TAHTIB };

const made = new Map();
/** The poses for a weapon, in a fighting style if the fighter has one. */
export function poseSet(weapon, style) {
  const id = `${weapon}/${style}`;
  if (made.has(id)) return made.get(id);
  const base = SETS[weapon] ?? UNARMED;
  // Atlas and Iapetus don't kick: they come round with the arm, or the spear.
  const round = base === COLOSSUS || base === LONGSPEAR ? base.ATTACKS[base === COLOSSUS ? 'palm' : 'roundhouse'] : spinning(base.STANCE);
  let set = { ...base, ATTACKS: { spinKick: round, ...base.ATTACKS } };
  if (style === 'kungfu') set = kungfu(set);
  else if (CRAFTS[style]) set = crafted(base, CRAFTS[style]);
  set = { ...set, ATTACKS: { ...set.ATTACKS, ...grapple(set.STANCE) } };
  made.set(id, set);
  return set;
}

// Cinder Spawn: lean and upright, weight on the toes, claws low. They throw from
// far back over the shoulder, and rake with both claws when crowded.
const C = (o) => P({ hy: 0.91, hp: 6, hw: -30, sp: 12, np: -14, nw: 32, lArm: 34, rArm: 22, lOut: 24, rOut: 30, lElbow: 60, rElbow: 48, lFist: 0, rFist: 0, lFootX: 0.1, rFootX: -0.12, rFootPitch: 16, rFootY: 0.03, ...o });
export const CINDER = {
  idle: (t) => { const s = Math.sin(t * 3.1), c = Math.sin(t * 2.3 + 1); return C({ hy: 0.91 + s * 0.012, sp: 12 + c * 3, lArm: 34 + c * 8, rArm: 22 - c * 8, lElbow: 60 + s * 8 }); },
  walk: (phase) => { const w = walk(phase, 1); return C({ lFootZ: w.lFootZ * 1.15, rFootZ: w.rFootZ * 1.15, lFootY: w.lFootY, rFootY: w.rFootY, rFootPitch: 0, lArm: 24 - 30 * Math.sin(phase * 6.28), rArm: 24 + 30 * Math.sin(phase * 6.28), sp: 18 }); },
  windup: C({ hw: -56, sw: -24, nw: 78, hy: 0.9, sp: -8, hz: -0.1, rArm: 104, rOut: 0, rAim: -72, rElbow: 78, lArm: 92, lOut: 10, lAim: 74, lElbow: 14, lFootZ: 0.36 }),
  strike: C({ hw: 18, sw: 30, nw: -38, sp: 22, hz: 0.22, hy: 0.86, rArm: 92, rOut: 4, rAim: -44, rElbow: 8, lArm: 0, lOut: 40, lElbow: 70, lFootZ: 0.5, rFootPitch: 36, rFootY: 0.1 }),
  windup2: C({ hw: -30, nw: 34, sp: -10, hy: 0.94, lArm: 108, rArm: 108, lOut: 0, rOut: 0, lAim: 62, rAim: -62, lElbow: 64, rElbow: 64 }),
  strike2: C({ hw: -6, nw: 6, sp: 34, np: -28, hz: 0.2, hy: 0.82, lArm: 74, rArm: 74, lOut: -8, rOut: -8, lElbow: 20, rElbow: 20, lFootZ: 0.44 }),
  cheer: (t) => C({ sp: -6, np: -16, lArm: 136 + Math.sin(t * 8) * 12, rArm: 136 - Math.sin(t * 8) * 12, lOut: 40, rOut: 40, lElbow: 40, rElbow: 40 }),
  hurt: C({ sp: -14, np: -20, hp: -10, hz: -0.14, lOut: 46, rOut: 50, lArm: 40, rArm: 30 }),
};

// Stoneshield: square and slow behind the shield on the left arm, which is held
// across the front. shYaw and shPitch turn the shield.
const S = (o) => P({ hy: 0.86, hp: 6, hw: -4, sp: 10, sw: 0, np: -10, nw: 6, lArm: 46, lOut: 8, lAim: 10, lTwist: -74, lElbow: 82, rArm: 22, rOut: 30, rElbow: 52, lFist: 0.2, rFist: 0.2, lFootX: 0.16, rFootX: -0.2, lFootZ: 0.26, rFootZ: -0.26, shYaw: 0, shPitch: -4, ...o });
export const STONE = {
  idle: (t) => { const s = Math.sin(t * 1.6); return S({ hy: 0.86 + s * 0.008, sp: 10 + s * 1.5, lArm: 46 + s * 2, rArm: 22 - s * 3 }); },
  walk: (phase) => { const w = walk(phase, 1), s = Math.sin(phase * 6.28); return S({ lFootZ: w.lFootZ * 1.05, rFootZ: w.rFootZ * 1.05, lFootY: w.lFootY * 1.3, rFootY: w.rFootY * 1.3, rArm: 18 + 18 * s, sr: s * 4, hr: -s * 3, hy: 0.87 + 0.012 * Math.cos(phase * 12.56) }); },
  // The shield drawn back, then driven into whoever stands there.
  windup: S({ hw: 20, sw: 24, nw: -30, hz: -0.1, hy: 0.84, lArm: 30, lOut: 14, lAim: -8, lElbow: 100, sp: 2, shYaw: 12 }),
  strike: S({ hw: -48, sw: -22, nw: 58, hz: 0.24, hy: 0.8, sp: 20, lArm: 84, lOut: 2, lAim: 64, lElbow: 62, lFootZ: 0.5, rArm: -10, rElbow: 60, shYaw: 0, shPitch: 4 }),
  // The right fist, brought down like a hammer.
  windup2: S({ hw: -46, sw: -14, nw: 52, sp: -10, hy: 0.9, rArm: 162, rOut: 14, rElbow: 58, lArm: 44, lAim: 56 }),
  strike2: S({ hw: 14, sw: 16, nw: -22, sp: 44, np: -32, hp: 14, hz: 0.2, hy: 0.74, rArm: 96, rOut: 6, rAim: -24, rElbow: 10, lArm: 20, lOut: 34, lAim: 20, lTwist: -40, lElbow: 70, lFootZ: 0.46, shYaw: 55 }),
  cheer: (t) => S({ sp: 0, np: -18, rArm: 140 + Math.sin(t * 6) * 14, rOut: 24, rElbow: 50 }),
  hurt: S({ sp: -10, np: -16, hp: -8, hz: -0.1, lArm: 40, lOut: 30, lElbow: 60, rOut: 46, shYaw: 34, shPitch: -14 }),
};

// Furies: hung in the air on their wings, legs trailing, claws ready; they gather
// themselves high, then drop on the god claws first.
const F = (o) => P({ hy: 0.93, hp: 10, hw: -26, sp: 14, np: -16, nw: 28, lArm: 52, rArm: 40, lOut: 34, rOut: 38, lElbow: 70, rElbow: 64, lFist: 0, rFist: 0, lFootX: 0.08, rFootX: -0.1, lFootZ: 0.06, rFootZ: -0.14, lFootY: 0.08, rFootY: 0.12, lFootPitch: 40, rFootPitch: 50, ...o });
export const FURY = {
  idle: (t) => { const s = Math.sin(t * 4.5), c = Math.sin(t * 3.1 + 1); return F({ hy: 0.93 + s * 0.01, sp: 14 + c * 3, lArm: 52 + s * 10, rArm: 40 - s * 10, lFootY: 0.08 + c * 0.03, rFootY: 0.12 - c * 0.03 }); },
  walk: (phase) => { const s = Math.sin(phase * 6.28); return F({ sp: 24, lArm: 44 + s * 12, rArm: 44 - s * 12, lFootZ: -0.04, rFootZ: -0.2, lFootY: 0.12, rFootY: 0.16 }); },
  windup: F({ sp: -6, np: -6, hy: 0.95, lArm: 150, rArm: 150, lOut: 30, rOut: 30, lElbow: 70, rElbow: 70, lFootY: 0.16, rFootY: 0.2, lFootZ: -0.1, rFootZ: -0.2 }),
  strike: F({ sp: 40, np: -30, hp: 20, hz: 0.18, hy: 0.86, lArm: 96, rArm: 96, lOut: 6, rOut: 6, lElbow: 14, rElbow: 14, lFootZ: -0.2, rFootZ: -0.3, lFootY: 0.2, rFootY: 0.24 }),
  cheer: (t) => F({ sp: -4, np: -20, lArm: 140 + Math.sin(t * 9) * 14, rArm: 140 - Math.sin(t * 9) * 14, lOut: 40, rOut: 40, lElbow: 50, rElbow: 50 }),
  hurt: F({ sp: -16, np: -20, hp: -8, hz: -0.12, lOut: 50, rOut: 54, lArm: 36, rArm: 30 }),
};
FURY.windup2 = FURY.windup;
FURY.strike2 = FURY.strike;

// Titans are hunched and heavy.
const T = (o) => P({ hy: 0.88, hp: 8, hw: -22, sp: 16, np: -18, nw: 22, lArm: 64, rArm: 56, lOut: 32, rOut: 34, lElbow: 56, rElbow: 62, lFootX: 0.12, rFootX: -0.14, ...o });
export const TITAN = {
  idle: (t) => { const s = Math.sin(t * 2), c = Math.sin(t * 2.7 + 1); return T({ sp: 16 + s * 2, hy: 0.88 + s * 0.008, lArm: 64 + c * 7, rArm: 56 - c * 7, lElbow: 56 + s * 6, rElbow: 62 - s * 6 }); },
  walk: (phase) => {
    const w = walk(phase, 1);
    return T({ lFootZ: w.lFootZ * 1.1, rFootZ: w.rFootZ * 1.1, lFootY: w.lFootY, rFootY: w.rFootY, lArm: 50 - 30 * Math.sin(phase * 6.28), rArm: 50 + 30 * Math.sin(phase * 6.28), hw: -20 + 8 * Math.sin(phase * 6.28) });
  },
  windup: T({ hw: -50, sw: -22, sp: 2, nw: 62, np: -8, hy: 0.84, rArm: 128, rOut: 42, rElbow: 74, lArm: 64, lOut: 30, lElbow: 64 }),
  strike: T({ hw: 20, sw: 26, sp: 30, nw: -30, hz: 0.2, hy: 0.82, rArm: 104, rOut: 10, rAim: -40, rElbow: 8, lArm: 10, lOut: 46, lElbow: 60, lFootZ: 0.46 }),
  // Every right arm swings, or every arm comes down at once.
  windup2: T({ hw: -8, sw: 0, sp: -14, np: -8, nw: 10, hy: 0.92, hp: 4, rArm: 150, rOut: 26, rElbow: 64, lArm: 150, lOut: 26, lElbow: 64 }),
  strike2: T({ hw: -4, sw: 0, sp: 46, np: -34, hp: 18, hz: 0.2, hy: 0.76, rArm: 100, rOut: 8, rElbow: 8, lArm: 100, lOut: 8, lElbow: 8, lFootZ: 0.46 }),
  cheer: (t) => T({ sp: 4, np: -20, hy: 0.9, lArm: 130 + Math.sin(t * 9) * 16, rArm: 130 - Math.sin(t * 9) * 16, lOut: 36, rOut: 36, lElbow: 60, rElbow: 60 }),
  hurt: T({ sp: -10, np: -20, hp: -8, hz: -0.12, lOut: 40, rOut: 46 }),
};
