// Drives any humanoid skeleton (Meshy, Mixamo, or the stand-in) from one set
// of poses. Poses are written in character space (+Y up, +Z forward, +X the
// character's left), so they don't depend on how a model's bones are rolled.
//
// At load, each bone's rest orientation is turned to a common neutral (arms
// and legs straight down). A pose then rotates each segment from neutral. Legs
// are placed by two-bone IK from foot targets, so planted feet don't slide.
import * as THREE from 'three';

const RAD = Math.PI / 180;
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const DOWN = V(0, -1, 0);
const clean = (n) => n.replace(/^mixamorig\d*/i, '').replace(/[^a-z0-9]/gi, '').toLowerCase();
const euler = (x, y = 0, z = 0) => new THREE.Quaternion().setFromEuler(new THREE.Euler(x * RAD, y * RAD, z * RAD, 'YXZ'));

const NAMES = {
  hips: ['hips', 'pelvis'], neck: ['neck', 'neck01'], head: ['head'],
  armL: ['leftarm', 'leftupperarm'], foreL: ['leftforearm', 'leftlowerarm'], handL: ['lefthand'],
  armR: ['rightarm', 'rightupperarm'], foreR: ['rightforearm', 'rightlowerarm'], handR: ['righthand'],
  thighL: ['leftupleg', 'leftupperleg'], shinL: ['leftleg', 'leftlowerleg'], footL: ['leftfoot'],
  thighR: ['rightupleg', 'rightupperleg'], shinR: ['rightleg', 'rightlowerleg'], footR: ['rightfoot'],
};
// Extra pairs of arms (an Earthborn has six), copies of the first with a number.
for (const k of [2, 3]) for (const [S, side] of [['L', 'left'], ['R', 'right']]) { NAMES[`arm${S}${k}`] = [`${side}arm${k}`]; NAMES[`fore${S}${k}`] = [`${side}forearm${k}`]; NAMES[`hand${S}${k}`] = [`${side}hand${k}`]; }
const CHILD = { armL: 'foreL', foreL: 'handL', armR: 'foreR', foreR: 'handR', thighL: 'shinL', shinL: 'footL', thighR: 'shinR', shinR: 'footR' };
for (const k of [2, 3]) for (const S of ['L', 'R']) { CHILD[`arm${S}${k}`] = `fore${S}${k}`; CHILD[`fore${S}${k}`] = `hand${S}${k}`; }

export function createHumanoid(model, height = 1.9) {
  // Scale to height, stand on the floor, centre on the hips.
  model.updateWorldMatrix(true, true);
  // Measuring a skinned mesh is slow; models that know their size skip it.
  const known = model.userData.height;
  const box = known ? new THREE.Box3(V(0, model.userData.floor ?? 0, 0), V(0, (model.userData.floor ?? 0) + known, 0)) : new THREE.Box3().setFromObject(model, true);
  model.scale.multiplyScalar(height / (box.max.y - box.min.y));
  const root = new THREE.Group();
  const holder = new THREE.Group();
  root.add(holder);
  holder.add(model);
  root.updateWorldMatrix(true, true);
  if (known) box.min.y *= height / known;
  else box.setFromObject(model, true);
  holder.position.y = -box.min.y;
  root.updateWorldMatrix(true, true);

  const bones = {};
  const spine = [];
  const all = [];
  model.traverse((o) => {
    if (!o.isBone) return;
    all.push(o);
    const n = clean(o.name);
    if (/^spine\d*$|^chest$|^upperchest$/.test(n)) spine.push(o);
    for (const [key, names] of Object.entries(NAMES)) if (!bones[key] && names.includes(n)) bones[key] = o;
  });
  const missing = Object.keys(NAMES).filter((k) => !bones[k] && k !== 'neck' && !/\d$/.test(k));
  if (missing.length) throw new Error(`Skeleton is missing: ${missing.join(', ')}. Bones found: ${all.map((b) => b.name).join(', ')}`);

  const start = bones.hips.getWorldPosition(V());
  holder.position.x -= start.x;
  holder.position.z -= start.z;
  root.updateWorldMatrix(true, true);

  const rest = new Map();
  for (const b of all) rest.set(b, { q: b.getWorldQuaternion(new THREE.Quaternion()), p: b.getWorldPosition(V()), local: b.quaternion.clone() });
  for (const [key, child] of Object.entries(CHILD)) {
    if (!bones[key]) continue;
    const r = rest.get(bones[key]);
    const dir = rest.get(bones[child]).p.clone().sub(r.p).normalize();
    r.neutral = new THREE.Quaternion().setFromUnitVectors(dir, DOWN).multiply(r.q);
  }
  // A hand continues its forearm's line, so it is turned to neutral with it.
  const extra = [2, 3].filter((k) => bones['armL' + k]);
  for (const S of ['L', 'R', ...extra.flatMap((k) => ['L' + k, 'R' + k])]) {
    const fore = rest.get(bones['fore' + S]), hand = rest.get(bones['hand' + S]);
    hand.neutral = fore.neutral.clone().multiply(fore.q.clone().invert()).multiply(hand.q);
  }
  // Fingers (if the skeleton has them) curl about the line across the knuckles,
  // toward the palm, which faces the body in the rest pose.
  const fingers = new Map();
  const holding = { L: false, R: false }; // a hand that holds something closes round it, not into a fist
  const grips = {}; // where a held shaft sits in each hand, and which way it runs
  for (const [S, side] of [['L', 'left'], ['R', 'right']]) {
    const find = (n) => all.find((b) => clean(b.name) === `${side}hand${n}`);
    const index = find('index1') ?? find('middle1'), pinky = find('pinky1'), middle = find('middle1'), thumb = find('thumb1');
    if (!index || !pinky || !middle) continue;
    const p = (b) => rest.get(b).p;
    const along = p(middle).clone().sub(rest.get(bones['hand' + S]).p).normalize();
    const knuckles = p(pinky).clone().sub(p(index)).normalize(); // index to little finger
    const axis = knuckles.clone();
    if (V().crossVectors(axis, along).dot(V(S === 'L' ? -1 : 1)) < 0) axis.negate();
    const palm = V().crossVectors(axis, along).normalize();
    {
      const bone = bones['hand' + S], q = bone.getWorldQuaternion(new THREE.Quaternion()).invert(), u = height / 1.9;
      const point = bone.worldToLocal(p(middle).clone().lerp(p(index), 0.1).addScaledVector(palm, 0.03 * u).addScaledVector(along, -0.014 * u));
      grips[S] = { point, across: knuckles.clone().negate().applyQuaternion(q) };
    }
    const restDir = (b) => { const c = b.children.find((x) => x.isBone); return c ? p(c).clone().sub(p(b)).normalize() : null; };
    // Three shapes of hand, each finger bone at a set angle from the straight
    // hand (so a hand modelled half-curled ends the same as a flat one), the
    // fingers drawn together whatever spread they were modelled with:
    //  - relaxed: a soft natural curl, the little finger curled most;
    //  - grip: wrapped round a handle about 3 cm across;
    //  - fist: shut tight, the fingertips into the palm.
    // Angles are the bone's direction from straight along the hand, curling
    // toward the palm; past 90 it points back toward the wrist.
    const SHAPES = {
      relaxed: [[18, 48, 72], [22, 56, 82], [26, 64, 92], [32, 74, 104]],
      grip: [[78, 168, 228], [82, 174, 234], [86, 178, 238], [90, 182, 242]],
      fist: [[86, 190, 262], [90, 196, 268], [95, 202, 274], [100, 208, 280]],
    };
    const SPLAY = { relaxed: [-0.06, 0, 0.05, 0.11], grip: [-0.03, 0, 0.03, 0.06], fist: [-0.02, 0, 0.02, 0.04] }; // across the knuckles, a little fan
    const toward = (deg, splay) => V().addScaledVector(along, Math.cos(deg * RAD)).addScaledVector(palm, Math.sin(deg * RAD)).addScaledVector(knuckles, splay).normalize();
    ['index', 'middle', 'ring', 'pinky'].forEach((n, f) => {
      [0, 1, 2].forEach((i) => {
        const b = find(n + (i + 1)), d = b && restDir(b);
        if (!d) return;
        const q = (shape) => new THREE.Quaternion().setFromUnitVectors(d, toward(SHAPES[shape][f][i], SPLAY[shape][f] * (i ? 0.5 : 1))).multiply(rest.get(b).q);
        fingers.set(b, { S, relaxed: q('relaxed'), grip: q('grip'), fist: q('fist') });
      });
    });
    // The thumb: relaxed beside the index finger; round the handle opposite the
    // fingers; in a fist folded across the middle of the index and middle fingers.
    const mix = (x, y, z) => V().addScaledVector(along, x).addScaledVector(palm, y).addScaledVector(knuckles, z).normalize();
    const THUMB = {
      relaxed: [mix(0.8, 0.45, -0.35), mix(0.85, 0.45, -0.1), mix(0.8, 0.5, 0.05)],
      grip: [mix(0.75, 0.6, -0.2), mix(0.55, 0.55, 0.6), mix(0.2, 0.35, 1)],
      fist: [mix(0.7, 0.7, -0.1), mix(0.5, 0.5, 0.7), mix(0.05, 0.25, 1)],
    };
    [0, 1, 2].forEach((i) => {
      const b = find('thumb' + (i + 1)), d = b && restDir(b);
      if (!d) return;
      const q = (shape) => new THREE.Quaternion().setFromUnitVectors(d, THUMB[shape][i]).multiply(rest.get(b).q);
      fingers.set(b, { S, relaxed: q('relaxed'), grip: q('grip'), fist: q('fist') });
    });
  }
  const at = (k) => rest.get(bones[k]).p;
  const info = { hipY: at('hips').y, ankleY: at('footL').y, thigh: at('thighL').distanceTo(at('shinL')), shin: at('shinL').distanceTo(at('footL')) };
  info.leg = info.thigh + info.shin;
  info.hipRest = at('hips').clone();
  info.joints = Object.fromEntries(Object.keys(bones).map((k) => [k, at(k).clone()]));
  info.hipsRest = bones.hips.matrixWorld.clone(); // root is at the origin here
  const hipsParentInv = bones.hips.parent.matrixWorld.clone().invert();
  const baseQ = new Map(); // parents that aren't bones (an armature node)
  for (const b of all) if (!rest.has(b.parent)) baseQ.set(b, b.parent.getWorldQuaternion(new THREE.Quaternion()));
  // Everything below the wrist follows the hand, and turns within it only as the
  // hand opens or closes: nothing to work out while that stays as it was.
  const palmSide = new Map(), closed = {};
  for (const b of all) for (const S of ['L', 'R']) for (let o = b.parent; o && o !== model; o = o.parent) if (o === bones['hand' + S]) palmSide.set(b, S);
  const keyOf = new Map(Object.entries(bones).map(([k, b]) => [b, k]));

  // Orientation that points a hanging segment along `dir` with its front
  // (the kneecap side) toward `front`.
  const basis = new THREE.Matrix4();
  const aim = (dir, front) => {
    const y = dir.clone().negate();
    const z = front.clone().addScaledVector(y, -front.dot(y)).normalize();
    return new THREE.Quaternion().setFromRotationMatrix(basis.makeBasis(V().crossVectors(y, z), y, z));
  };

  function solveLeg(hip, target, pole) {
    const { thigh: a, shin: b } = info;
    const to = target.clone().sub(hip);
    const d = THREE.MathUtils.clamp(to.length(), Math.abs(a - b) + 0.05, (a + b) * 0.998);
    to.normalize();
    const c = THREE.MathUtils.clamp((a * a + d * d - b * b) / (2 * a * d), -1, 1);
    const bend = pole.clone().addScaledVector(to, -pole.dot(to)).normalize();
    const knee = hip.clone().addScaledVector(to, a * c).addScaledVector(bend, a * Math.sqrt(1 - c * c));
    const end = hip.clone().addScaledVector(to, d);
    return { thigh: aim(knee.clone().sub(hip).normalize(), bend), shin: aim(end.sub(knee).normalize(), bend) };
  }

  const ANK = new THREE.Euler(0, 0, 0, 'YXZ');
  /** Pose the skeleton. Every field is a number, so poses can be mixed freely. */
  function apply(p, lag) {
    const R = {};
    R.hips = euler(p.hp, p.hw, p.hr);
    const hipsPos = V(p.hx, info.hipY * p.hy, p.hz * info.leg);
    const chest = R.hips.clone();
    const part = euler(p.sp / spine.length, p.sw / spine.length, p.sr / spine.length);
    const spineR = new Map();
    for (const s of spine) { chest.multiply(part); spineR.set(s, chest.clone()); }
    R.neck = chest.clone().multiply(euler(p.np * 0.4, p.nw * 0.4));
    R.head = R.neck.clone().multiply(euler(p.np * 0.6, p.nw * 0.6));
    for (const [S, sgn, a] of [['L', 1, 'l'], ['R', -1, 'r']]) {
      // Out: away from the body. Arm: raised forward. Elbow: bent.
      // Aim: turned left or right about the body, so a punch points at the foe
      // even when the chest has turned.
      R['arm' + S] = chest.clone().multiply(euler(0, p[a + 'Aim'])).multiply(euler(0, 0, sgn * p[a + 'Out'])).multiply(euler(-p[a + 'Arm'])).multiply(euler(0, sgn * p[a + 'Twist']));
      R['fore' + S] = R['arm' + S].clone().multiply(euler(-p[a + 'Elbow']));
      R['hand' + S] = R['fore' + S].clone().multiply(euler(p[a + 'Wrist']));
      // Lower pairs do the same a beat later, held wider and lower.
      for (const k of extra) {
        const q = lag?.[k - 2] ?? p, n = k - 1;
        R['arm' + S + k] = chest.clone().multiply(euler(0, q[a + 'Aim'])).multiply(euler(0, 0, sgn * (q[a + 'Out'] + 13 * n))).multiply(euler(-(q[a + 'Arm'] * (1 - 0.22 * n) - 2 * n))).multiply(euler(0, sgn * q[a + 'Twist']));
        R['fore' + S + k] = R['arm' + S + k].clone().multiply(euler(-(q[a + 'Elbow'] * (1 - 0.12 * n))));
        R['hand' + S + k] = R['fore' + S + k].clone().multiply(euler(q[a + 'Wrist']));
      }
      const hip = hipsPos.clone().add(at('thigh' + S).clone().sub(at('hips')).applyQuaternion(R.hips));
      const yaw = p[a + 'FootYaw'];
      const target = V(p[a + 'FootX'] * info.leg, info.ankleY + p[a + 'FootY'] * info.leg, p[a + 'FootZ'] * info.leg);
      // A kicking leg keeps its kneecap where the swing carries it (up, for a leg
      // straight out in front), turned inward by Turn; its foot follows the shin.
      const pole = V(0, 0.15, 1).applyQuaternion(euler(0, yaw)), kick = p[a + 'Kick'];
      if (kick > 0) {
        const along = target.clone().sub(hip).normalize();
        const front = V(0, 0, 1).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(DOWN, along));
        pole.lerp(front.applyAxisAngle(along, sgn * p[a + 'Turn'] * RAD), kick);
      }
      const leg = solveLeg(hip, target, pole);
      R['thigh' + S] = leg.thigh;
      R['shin' + S] = leg.shin;
      const foot = euler(p[a + 'FootPitch'], yaw);
      if (kick > 0) foot.slerp(leg.shin.clone().multiply(euler(p[a + 'Point'])), kick);
      // Off the floor, an ankle bends no further than an ankle can.
      const free = THREE.MathUtils.smoothstep(p[a + 'FootY'], 0.04, 0.14);
      if (free > 0) {
        ANK.setFromQuaternion(leg.shin.clone().invert().multiply(foot), 'YXZ');
        ANK.set(THREE.MathUtils.clamp(ANK.x, -0.5, 0.95), THREE.MathUtils.clamp(ANK.y, -0.5, 0.5), THREE.MathUtils.clamp(ANK.z, -0.4, 0.4));
        foot.slerp(leg.shin.clone().multiply(new THREE.Quaternion().setFromEuler(ANK)), free);
      }
      R['foot' + S] = foot;
    }

    // Set every bone, parents first. Bones a pose doesn't control (shoulders,
    // fingers, toes) ride along at their rest angle.
    const world = new Map(), still = {};
    for (const S of ['L', 'R']) { const now = (p[S === 'L' ? 'lFist' : 'rFist'] ?? 0) + (holding[S] ? 10 : 0); still[S] = closed[S] === now; closed[S] = now; }
    for (const b of all) {
      if (still[palmSide.get(b)]) continue;
      const r = rest.get(b);
      const pq = world.get(b.parent) ?? baseQ.get(b);
      const rot = spineR.get(b) ?? R[keyOf.get(b)];
      const qw = rot ? rot.clone().multiply(r.neutral ?? r.q) : pq.clone().multiply(r.local);
      const finger = fingers.get(b);
      if (finger) {
        const hand = bones['hand' + finger.S];
        const turn = world.get(hand).clone().multiply(rest.get(hand).q.clone().invert()); // rest to now
        // 0 is the hand as modelled (open), 0.5 relaxed, 1 closed: round the
        // handle if the hand holds something, else a fist.
        const k = p[finger.S === 'L' ? 'lFist' : 'rFist'] ?? 0;
        const shut = holding[finger.S] ? finger.grip : finger.fist;
        if (k <= 0.5) qw.slerp(turn.multiply(finger.relaxed), k * 2);
        else qw.copy(turn.clone().multiply(finger.relaxed)).slerp(turn.multiply(shut), (k - 0.5) * 2);
      }
      b.quaternion.copy(pq.clone().invert().multiply(qw));
      world.set(b, qw);
    }
    bones.hips.position.copy(hipsPos).applyMatrix4(hipsParentInv);
  }

  // Somersaults and falls: turn the whole body about its side axis through a
  // point `pivot` metres up. Positive degrees pitch forward.
  const base = holder.position.clone();
  function setSpin(deg, pivot) {
    const r = deg * RAD;
    holder.rotation.set(r, 0, 0);
    holder.position.set(base.x, pivot + (base.y - pivot) * Math.cos(r) - base.z * Math.sin(r), (base.y - pivot) * Math.sin(r) + base.z * Math.cos(r));
  }
  /** Turn about the hips: pitched over by deg, rolled about the body's length. */
  function tumble(deg, roll) {
    const q = holder.quaternion.setFromEuler(new THREE.Euler(deg * RAD, 0, 0)).multiply(tq.setFromAxisAngle(k.set(0, 1, 0), roll * RAD));
    k.set(0, info.hipY, 0);
    holder.position.copy(base).sub(k).applyQuaternion(q).add(k);
  }
  function raise(y) { holder.position.y += y; }
  // Thickness of the body at each joint, for lying on the floor.
  const THICK = { hips: 0.115, head: 0.1, neck: 0.1, shin: 0.07, foot: 0.055, fore: 0.05, hand: 0.035 };
  /** The lowest point of the body above the floor. Lying down, the limbs don't hold it up. */
  function lowest(lying) {
    const u = height / 1.9, floor = root.position.y * 0;
    let low = 9;
    const at = (bone, r, ignore = 0) => { low = Math.min(low, S.setFromMatrixPosition(bone.matrixWorld).y - root.position.y - r * u - floor + ignore); };
    at(bones.hips, THICK.hips);
    at(spine[spine.length - 1], 0.125);
    if (bones.neck) at(bones.neck, THICK.neck);
    at(bones.head, 0.06);
    // The crown.
    T.setFromMatrixPosition(bones.head.matrixWorld);
    k.copy(T).sub(S.setFromMatrixPosition(spine[spine.length - 1].matrixWorld)).normalize();
    low = Math.min(low, T.y + k.y * 0.12 * u - root.position.y - 0.11 * u);
    for (const s of ['L', 'R']) { at(bones['foot' + s], THICK.foot + 0.03 * (1 - lying), lying * 0.6); at(bones['shin' + s], THICK.shin, lying * 0.6); }
    return low;
  }
  const FLAT = V();
  /** Swing a bone about its joint until `end` lies at height y. */
  function swing(bone, end, y, amount, onlyUp) {
    S.setFromMatrixPosition(bone.matrixWorld);
    T.setFromMatrixPosition(end.matrixWorld);
    k.copy(T).sub(S);
    const L = k.length(), now = Math.asin(THREE.MathUtils.clamp(k.y / L, -1, 1));
    const want = Math.asin(THREE.MathUtils.clamp((y - S.y) / L, -1, 1));
    let turn = want - now;
    if (turn < 0) turn = onlyUp ? 0 : turn * amount; // dropping to the floor is gradual; rising out of it isn't
    if (Math.abs(turn) < 1e-4) return;
    FLAT.set(k.x, 0, k.z);
    if (FLAT.lengthSq() < 1e-5) FLAT.set(1, 0, 0).transformDirection(holder.matrixWorld).setY(0);
    FLAT.normalize();
    W.set(0, 1, 0).cross(FLAT).negate();  // turning about this raises the end
    turnWorld(bone, W, turn);
  }
  /** Lay the limbs on the floor: lifted out of it at once, dropped to it as they go limp. */
  function settle(limp, lying) {
    const u = height / 1.9, f = root.position.y;
    for (const s of ['L', 'R', ...extra.flatMap((n) => ['L' + n, 'R' + n])]) {
      swing(bones['arm' + s], bones['fore' + s], f + THICK.fore * u, limp, false);
      swing(bones['fore' + s], bones['hand' + s], f + THICK.hand * u, limp, false);
      // The hand lies flat along the floor rather than pointing into it.
      const hand = bones['hand' + s], tip = hand.children.find((c) => c.isBone);
      if (tip) swing(hand, tip, f + 0.025 * u, limp, false);
    }
    for (const s of ['L', 'R']) {
      swing(bones['thigh' + s], bones['shin' + s], f + THICK.shin * u, 0, true);
      swing(bones['shin' + s], bones['foot' + s], f + THICK.foot * u, limp, false);
      const toe = bones['foot' + s].children.find((c) => c.isBone);
      if (toe) swing(bones['foot' + s], toe, f + 0.03 * u, 0, true);
    }
  }

  // Held weapons. A hand grips a shaft by rolling its forearm and turning its
  // wrist until the knuckles line up with it; the left arm can be bent so its
  // hand closes on a point of the shaft. Called after apply() and setSpin().
  const inv = new THREE.Matrix4(), S = V(), T = V(), k = V(), el = V(), F = V(), A = V(), W = V(), U = V();
  const hq = new THREE.Quaternion(), wq = new THREE.Quaternion(), tq = new THREE.Quaternion();
  function turnWorld(bone, axis, angle) {
    tq.setFromAxisAngle(axis, angle);
    bone.parent.getWorldQuaternion(wq);
    bone.quaternion.premultiply(wq.clone().invert().multiply(tq).multiply(wq));
    bone.updateMatrixWorld(true);
  }
  /** Where a shaft sits in the closed hand, in the world. */
  function grip(side, v) {
    const bone = bones['hand' + side], g = grips[side];
    return g ? v.copy(g.point).applyMatrix4(bone.matrixWorld) : v.setFromMatrixPosition(bone.matrixWorld);
  }
  /** Which way a held shaft leaves the closed hand, thumb side, in the world. */
  function gripAxis(side, v) {
    return v.copy(grips[side]?.across ?? V(0, 1, 0)).applyQuaternion(bones['hand' + side].getWorldQuaternion(hq)).normalize();
  }
  /** Turn a hand to hold a shaft that runs along `dir` (thumb side toward dir). */
  function holdShaft(side, dir, amount) {
    const g = grips[side], hand = bones['hand' + side], fore = bones['fore' + side];
    if (!g || amount < 0.01) return;
    F.setFromMatrixPosition(hand.matrixWorld).sub(W.setFromMatrixPosition(fore.matrixWorld)).normalize();
    A.copy(g.across).applyQuaternion(hand.getWorldQuaternion(hq));
    U.copy(dir).addScaledVector(F, -dir.dot(F));
    const square = U.length(); // how far the shaft is from lying along the forearm
    A.addScaledVector(F, -A.dot(F)).normalize();
    U.normalize();
    const roll = Math.atan2(W.crossVectors(A, U).dot(F), A.dot(U));
    turnWorld(fore, F, THREE.MathUtils.clamp(roll, -1.35, 1.35) * THREE.MathUtils.smoothstep(square, 0.05, 0.3) * amount);
    A.copy(g.across).applyQuaternion(hand.getWorldQuaternion(hq));
    const angle = A.angleTo(dir);
    W.crossVectors(A, dir);
    if (W.lengthSq() > 1e-6) turnWorld(hand, W.normalize(), Math.min(angle, 0.7) * amount);
  }
  /** Close the left hand on the shaft that leaves the right hand along `dir`,
   *  as near `want` metres from it as the arm can reach. */
  function holdLeft(from, dir, want, amount) {
    if (amount < 0.01) return;
    holder.updateMatrixWorld(true);
    S.setFromMatrixPosition(bones.armL.matrixWorld);
    const a = at('armL').distanceTo(at('foreL')), b = at('foreL').distanceTo(at('handL')), reach = (a + b) * 0.97 + 0.05;
    const mid = k.copy(S).sub(from).dot(dir);
    const off = T.copy(from).addScaledVector(dir, mid).distanceTo(S);
    const half = Math.sqrt(Math.max(0, reach * reach - off * off));
    const t = THREE.MathUtils.clamp(THREE.MathUtils.clamp(want, mid - half, mid + half), 0.13, 0.62);
    T.copy(from).addScaledVector(dir, t);
    const short = T.distanceTo(S) - reach;
    if (short > 0) amount *= 1 - THREE.MathUtils.smoothstep(short, 0.02, 0.14); // out of reach: let go
    if (amount < 0.01) return;
    const target = T.clone(), wrist = T.clone(), start = {};
    for (const key of ['armL', 'foreL', 'handL']) start[key] = bones[key].quaternion.clone();
    for (let i = 0; i < 3; i++) {
      inv.copy(holder.matrixWorld).invert();
      S.setFromMatrixPosition(bones.armL.matrixWorld).applyMatrix4(inv);
      const to = wrist.clone().applyMatrix4(inv).sub(S);
      const d = THREE.MathUtils.clamp(to.length(), Math.abs(a - b) + 0.03, (a + b) * 0.995);
      to.normalize();
      // The elbow hangs down and a little out to the left.
      k.set(0.45, -1, -0.25);
      k.addScaledVector(to, -k.dot(to)).normalize();
      const c = THREE.MathUtils.clamp((a * a + d * d - b * b) / (2 * a * d), -1, 1);
      el.copy(S).addScaledVector(to, a * c).addScaledVector(k, a * Math.sqrt(1 - c * c));
      const end = S.clone().addScaledVector(to, d);
      const front = k.clone().negate();
      const pq = bones.armL.parent.getWorldQuaternion(new THREE.Quaternion()).premultiply(holder.getWorldQuaternion(hq).invert());
      for (const [key, line] of [['armL', el.clone().sub(S).normalize()], ['foreL', end.sub(el).normalize()]]) {
        const q = aim(line, front).multiply(rest.get(bones[key]).neutral);
        bones[key].quaternion.copy(pq.clone().invert().multiply(q));
        pq.copy(q);
      }
      bones.handL.quaternion.copy(rest.get(bones.handL).local);
      bones.armL.updateMatrixWorld(true);
      holdShaft('L', dir, 1);
      // Move the wrist by however far the closed hand missed the shaft.
      wrist.add(target).sub(grip('L', T));
    }
    if (amount < 1) for (const key of ['armL', 'foreL', 'handL']) bones[key].quaternion.copy(start[key].slerp(bones[key].quaternion, amount));
    bones.armL.updateMatrixWorld(true);
  }

  const spinNow = new THREE.Quaternion();
  /** The somersault's turn, in the character's own space. */
  const spinQ = () => spinNow.copy(holder.quaternion);

  const palmOut = V();
  /** The middle of the right hand, in the world (reused: copy it to keep it). */
  const rightPalm = () => { const h = palmOut.setFromMatrixPosition(bones.handR.matrixWorld), f = V().setFromMatrixPosition(bones.foreR.matrixWorld); return h.addScaledVector(h.clone().sub(f), 0.32); };

  const out = V();
  /** A joint's position in the world (reused: copy it to keep it). */
  const joint = (k) => out.setFromMatrixPosition(bones[k].matrixWorld);

  return { root, model, bones, info, holding, apply, setSpin, tumble, raise, lowest, settle, joint, grip, gripAxis, holdShaft, holdLeft, rightPalm, spinQ, spineTop: spine[spine.length - 1], boneNames: all.map((b) => b.name) };
}
