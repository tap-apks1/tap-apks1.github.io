// Kilt cloth. The kilt is its own mesh (tools/prepare_character.py), skinned to
// a ring of points that are simulated here: columns round the body, rows from
// belt to hem. The belt row rides on the hips. The rest spring toward a goal
// shape with some lag, keep their lengths, feel gravity and the body's
// movement, and are kept outside the thighs and shins.
//
// The goal shape is what a kilt does: it hangs from the hips, and the side a
// thigh pushes toward rides up on that thigh, while the other side keeps
// hanging. (Following the legs all round is what makes a kilt look like shorts;
// collision alone lets a fast kick slip through the cloth.)
//
// It runs in the character's own space (x left, y up, z forward), so turning
// round doesn't throw it; running and jumping are fed in as acceleration.
import * as THREE from 'three';

const STEP = 1 / 120;
const GRAVITY = 7;
const DRAG = 13;                          // per second
const SHAPE = [0, 520, 420, 330, 260, 210]; // spring toward the goal shape, by row
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);

export function createSkirt(body) {
  let mesh = null;
  body.model.traverse((o) => { if (o.isSkinnedMesh && o.geometry.attributes._skirt) mesh = o; });
  const data = body.model.userData.skirt;
  if (!mesh || !data) return null;
  const { cols, rows } = data;
  const n = cols * rows;
  const id = (k, c) => k * cols + ((c % cols) + cols) % cols;
  body.root.updateMatrixWorld(true);
  const toRoot = body.root.matrixWorld.clone().invert().multiply(body.model.matrixWorld);
  const rest = [];
  for (let i = 0; i < n; i++) rest.push(V(data.points[i * 3], data.points[i * 3 + 1], data.points[i * 3 + 2]).applyMatrix4(toRoot));

  // Each kilt vertex follows its four nearest ring points, except just under
  // the belt, where it keeps the body's own skinning so the two never part.
  // (A copy, so another fighter sharing this model can still be measured.)
  const geo = mesh.geometry.clone();
  mesh.geometry = geo;
  const bodySkel = mesh.skeleton, nb = bodySkel.bones.length;
  const sk = geo.attributes._skirt, si = geo.attributes.skinIndex, sw = geo.attributes.skinWeight, m = sk.count;
  const index = new Uint16Array(m * 4), weight = new Float32Array(m * 4);
  for (let i = 0; i < m; i++) {
    const cf = ((sk.getX(i) + Math.PI) / (2 * Math.PI)) * cols - 0.5;
    const kf = Math.min(Math.max(sk.getY(i), 0) * (rows - 1), rows - 1.001);
    const c = Math.floor(cf), k = Math.floor(kf), u = cf - c, v = kf - k;
    const s = THREE.MathUtils.smoothstep(sk.getY(i), 0.1, 0.3);
    const picks = [];
    if (s > 0) picks.push([nb + id(k, c), s * (1 - u) * (1 - v)], [nb + id(k, c + 1), s * u * (1 - v)], [nb + id(k + 1, c), s * (1 - u) * v], [nb + id(k + 1, c + 1), s * u * v]);
    if (s < 1) for (let j = 0; j < 4; j++) picks.push([si.getComponent(i, j), (1 - s) * sw.getComponent(i, j)]);
    picks.sort((x, y) => y[1] - x[1]);
    const top = picks.slice(0, 4), sum = top.reduce((t, x) => t + x[1], 0);
    top.forEach(([j, w], q) => { index[i * 4 + q] = j; weight[i * 4 + q] = w / sum; });
  }
  geo.setAttribute('skinIndex', new THREE.BufferAttribute(index, 4));
  geo.setAttribute('skinWeight', new THREE.BufferAttribute(weight, 4));
  const bones = rest.map(() => new THREE.Bone());
  const holder = new THREE.Group();
  bones.forEach((b) => holder.add(b));
  body.root.add(holder);

  // Orientation of the cloth at a point, from its neighbours.
  const th = V(), tv = V(), nn = V(), basis = new THREE.Matrix4();
  function frame(pts, k, c, out) {
    th.copy(pts[id(k, c + 1)]).sub(pts[id(k, c - 1)]).normalize();
    tv.copy(pts[id(Math.max(0, k - 1), c)]).sub(pts[id(Math.min(rows - 1, k + 1), c)]).normalize();
    nn.crossVectors(th, tv).normalize();
    tv.crossVectors(nn, th);
    return out.setFromRotationMatrix(basis.makeBasis(th, tv, nn));
  }
  const place = (pts) => {
    for (let k = 0; k < rows; k++) for (let c = 0; c < cols; c++) {
      const b = bones[id(k, c)];
      b.position.copy(pts[id(k, c)]);
      frame(pts, k, c, b.quaternion);
    }
  };
  place(rest);
  body.root.updateMatrixWorld(true);
  const inverses = bones.map((b) => b.matrixWorld.clone().invert().multiply(toRoot));
  mesh.bind(new THREE.Skeleton([...bodySkel.bones, ...bones], [...bodySkel.boneInverses, ...inverses]), new THREE.Matrix4());
  mesh.frustumCulled = false;

  const size = body.info.hipY / 1.02; // the numbers here were set on Zeus
  const pos = rest.map((p) => p.clone());
  const prev = rest.map((p) => p.clone());
  const goal = rest.map((p) => p.clone());
  const rowLen = [], ringLen = [];
  for (let k = 0; k < rows; k++) for (let c = 0; c < cols; c++) {
    rowLen[id(k, c)] = k ? rest[id(k, c)].distanceTo(rest[id(k - 1, c)]) : 0;
    ringLen[id(k, c)] = rest[id(k, c)].distanceTo(rest[id(k, c + 1)]);
  }

  // Which way each column of the kilt faces, and where each thigh hangs, at rest.
  const normal = [], ref = rest.map(() => V()), centre = V();
  for (const p of rest.slice(0, cols)) centre.add(p);
  centre.multiplyScalar(1 / cols);
  for (let c = 0; c < cols; c++) normal.push(V(rest[c].x - centre.x, 0, rest[c].z - centre.z).normalize());
  const legs = ['L', 'R'].map((S) => ({
    S, hip: body.info.joints['thigh' + S].clone(), restDir: body.info.joints['shin' + S].clone().sub(body.info.joints['thigh' + S]).normalize(),
    dir: V(), push: V(), turn: new THREE.Quaternion(),
  }));
  const ride = V(), hang = V(), offs = rest.map(() => V()), smooth = rest.map(() => V());

  // Leg capsules, in root space.
  const caps = ['L', 'R'].flatMap((S) => [
    { a: V(), b: V(), from: 'thigh' + S, to: 'shin' + S, ra: 0.118 * size * (data.thigh ?? 1), rb: 0.08 * size * (data.thigh ?? 1), prevA: V(), prevB: V(), endA: V(), endB: V() },
    { a: V(), b: V(), from: 'shin' + S, to: 'foot' + S, ra: 0.076 * size, rb: 0.058 * size, prevA: V(), prevB: V(), endA: V(), endB: V() },
  ]);
  const inv = new THREE.Matrix4(), hips = new THREE.Matrix4(), d = V(), q = V(), seg = V();
  const hipsRestInv = new THREE.Matrix4();
  let started = false, acc = 0, seen = false;
  const lastVel = V(), accel = V();

  function readBody() {
    inv.copy(body.root.matrixWorld).invert();
    hips.multiplyMatrices(inv, body.bones.hips.matrixWorld);
    for (const c of caps) {
      c.prevA.copy(c.endA); c.prevB.copy(c.endB);
      c.endA.setFromMatrixPosition(body.bones[c.from].matrixWorld).applyMatrix4(inv);
      c.endB.setFromMatrixPosition(body.bones[c.to].matrixWorld).applyMatrix4(inv);
    }
  }
  // The hips' rest transform, taken before any pose is applied.
  hipsRestInv.copy(body.info.hipsRest).invert();

  // Each capsule's axis and length, worked out once whenever its ends move
  // (collide runs thousands of times a step, so it does plain arithmetic).
  function prepCaps() {
    for (const c of caps) {
      c.sx = c.b.x - c.a.x; c.sy = c.b.y - c.a.y; c.sz = c.b.z - c.a.z;
      const l2 = c.sx * c.sx + c.sy * c.sy + c.sz * c.sz;
      c.inv = l2 > 1e-12 ? 1 / l2 : 0;
      c.len = Math.sqrt(l2);
      c.mx = (c.a.x + c.b.x) / 2; c.my = (c.a.y + c.b.y) / 2; c.mz = (c.a.z + c.b.z) / 2;
      c.reach = c.len / 2 + Math.max(c.ra, c.rb); // nothing farther from the middle can touch
    }
  }
  function collide(p, i, margin) {
    for (let ci = 0; ci < 4; ci++) {
      const c = caps[ci];
      const ox = p.x - c.mx, oy = p.y - c.my, oz = p.z - c.mz, far = c.reach + margin;
      if (ox * ox + oy * oy + oz * oz >= far * far) continue;
      const ax = p.x - c.a.x, ay = p.y - c.a.y, az = p.z - c.a.z;
      let t = (ax * c.sx + ay * c.sy + az * c.sz) * c.inv;
      t = t < 0 ? 0 : t > 1 ? 1 : t;
      const qx = c.a.x + c.sx * t, qy = c.a.y + c.sy * t, qz = c.a.z + c.sz * t;
      let dx = p.x - qx, dy = p.y - qy, dz = p.z - qz;
      const r = c.ra + (c.rb - c.ra) * t + margin;
      let len2 = dx * dx + dy * dy + dz * dz;
      if (len2 >= r * r) continue;
      let len = Math.sqrt(len2);
      // Leave by the side of the leg this cloth lies on, not the nearest side.
      const rf = ref[i];
      if (ci % 2 === 0 && dx * rf.x + dy * rf.y + dz * rf.z < 0) {
        const L = c.len || 1, nx = c.sx / L, ny = c.sy / L, nz = c.sz / L, along = rf.x * nx + rf.y * ny + rf.z * nz;
        dx = rf.x - nx * along; dy = rf.y - ny * along; dz = rf.z - nz * along;
        const m = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1, k = (r * 0.5) / m;
        dx *= k; dy *= k; dz *= k;
        len = r * 0.5;
      }
      if (len > 1e-5) { const k = r / len; p.set(qx + dx * k, qy + dy * k, qz + dz * k); }
    }
  }

  /** The shape the cloth is heading for, given the hips and thighs. */
  const rot = new THREE.Quaternion(), local = new THREE.Matrix4(), still = new THREE.Quaternion();
  const before = new THREE.Matrix4(), carry = new THREE.Matrix4(), carried = V();
  function aimGoal() {
    hips.multiply(hipsRestInv); // rest to now, in root space
    local.copy(hips).invert();
    rot.setFromRotationMatrix(hips);
    for (const [i, l] of legs.entries()) {
      const c = caps[i * 2];
      l.dir.copy(c.endB).sub(c.endA).transformDirection(local);
      l.turn.setFromUnitVectors(l.restDir, l.dir);
      // Past about 65 degrees cloth slides back along the thigh instead of riding up it.
      const angle = l.restDir.angleTo(l.dir);
      if (angle > 1.13) l.turn.slerp(still, 1 - 1.13 / angle);
      l.push.set(l.dir.x - l.restDir.x, 0, l.dir.z - l.restDir.z);
    }
    for (let c = 0; c < cols; c++) {
      const nrm = normal[c];
      let total = 0;
      const w = legs.map((l) => {
        const m = l.push.length();
        if (m < 0.02) return 0;
        const faces = THREE.MathUtils.smoothstep(nrm.dot(l.push) / m, -0.15, 0.6); // on the pushed side
        const near = Math.exp(-(((rest[c].x - l.hip.x) / (0.2 * size)) ** 2));              // in line with this thigh
        const v = faces * near * THREE.MathUtils.smoothstep(m, 0.05, 0.3);
        total += v;
        return v;
      });
      const scale = total > 1 ? 1 / total : 1;
      for (let k = 0; k < rows; k++) {
        const i = id(k, c);
        offs[i].set(0, 0, 0);
        ref[i].copy(nrm);
        if (k === 0) continue;
        const down = THREE.MathUtils.smoothstep(k / (rows - 1), 0, 0.42);
        legs.forEach((l, j) => {
          const a = w[j] * scale;
          if (!a) return;
          ride.copy(rest[i]).sub(l.hip).applyQuaternion(l.turn).add(l.hip).sub(rest[i]);
          offs[i].addScaledVector(ride, a * down);
          ref[i].addScaledVector(hang.copy(nrm).applyQuaternion(l.turn).sub(nrm), a);
        });
        ref[i].normalize();
      }
    }
    // Cloth can't step: share the lift between neighbouring columns.
    for (let pass = 0; pass < 2; pass++) {
      for (let k = 1; k < rows; k++) for (let c = 0; c < cols; c++) {
        smooth[id(k, c)].copy(offs[id(k, c)]).multiplyScalar(0.5).addScaledVector(offs[id(k, c - 1)], 0.25).addScaledVector(offs[id(k, c + 1)], 0.25);
      }
      for (let i = cols; i < n; i++) offs[i].copy(smooth[i]);
    }
    for (let i = 0; i < n; i++) {
      goal[i].copy(rest[i]).add(offs[i]).applyMatrix4(hips);
      ref[i].applyQuaternion(rot);
    }
    for (const c of caps) { c.a.copy(c.endA); c.b.copy(c.endB); }
    prepCaps();
    for (let i = cols; i < n; i++) collide(goal[i], i, 0.02);
  }

  function simulate(dt, f) {
    for (const c of caps) { c.a.lerpVectors(c.prevA, c.endA, f); c.b.lerpVectors(c.prevB, c.endB, f); }
    prepCaps();
    const keep = Math.exp(-DRAG * dt);
    for (let k = 0; k < rows; k++) for (let c = 0; c < cols; c++) {
      const i = id(k, c), p = pos[i];
      if (k === 0) { p.copy(goal[i]); prev[i].copy(p); continue; }
      d.copy(p).sub(prev[i]).multiplyScalar(keep);
      prev[i].copy(p);
      p.add(d);
      p.addScaledVector(q.copy(goal[i]).sub(prev[i]), SHAPE[k] * dt * dt);
      p.x -= accel.x * dt * dt;
      p.y -= (GRAVITY * (k / (rows - 1)) + accel.y) * dt * dt;
      p.z -= accel.z * dt * dt;
    }
    for (let it = 0; it < 4; it++) {
      for (let k = 1; k < rows; k++) for (let c = 0; c < cols; c++) {
        const i = id(k, c), up = id(k - 1, c), L = rowLen[i];
        d.copy(pos[i]).sub(pos[up]);
        const len = d.length() || 1e-6;
        const share = k === 1 ? 1 : 0.5, e = (len - L) / len;
        pos[i].addScaledVector(d, -e * share);
        if (k > 1) pos[up].addScaledVector(d, e * 0.5);
      }
      for (let k = 1; k < rows; k++) for (let c = 0; c < cols; c++) {
        // Pleats let the cloth open or bunch before it pulls.
        const i = id(k, c), j = id(k, c + 1), L = ringLen[i];
        d.copy(pos[j]).sub(pos[i]);
        const len = d.length() || 1e-6;
        const want = THREE.MathUtils.clamp(len, L * 0.6, L * 1.6);
        if (want === len) continue;
        const e = ((len - want) / len) * 0.5;
        pos[i].addScaledVector(d, e);
        pos[j].addScaledVector(d, -e);
      }
      for (let k = 1; k < rows; k++) for (let c = 0; c < cols; c++) collide(pos[id(k, c)], id(k, c), 0.014);
    }
  }

  return {
    mesh, pos, rest, caps,
    /** Call after the body is posed. velocity is the root's, in world space. */
    update(dt, velocity) {
      body.root.updateMatrixWorld(true);
      readBody();
      aimGoal();
      accel.copy(velocity).sub(lastVel).multiplyScalar(1 / Math.max(dt, 1e-3));
      lastVel.copy(velocity);
      accel.applyAxisAngle(th.set(0, 1, 0), -body.root.rotation.y).clampLength(0, 26);
      if (!started) {
        started = true;
        for (let i = 0; i < n; i++) { pos[i].copy(goal[i]); prev[i].copy(goal[i]); }
        for (const c of caps) { c.prevA.copy(c.endA); c.prevB.copy(c.endB); }
      }
      // The cloth turns with the hips at once (most of the way), so a fast twist
      // swings it without wringing the pleats.
      carry.copy(before).invert().premultiply(hips);
      before.copy(hips);
      if (seen) for (let i = cols; i < n; i++) {
        carried.copy(pos[i]).applyMatrix4(carry).sub(pos[i]).multiplyScalar(0.8);
        pos[i].add(carried);
        prev[i].add(carried);
      }
      seen = true;
      acc = Math.min(acc + dt, 4 * STEP);
      const steps = Math.floor(acc / STEP + 1e-6);
      for (let s = 1; s <= steps; s++) simulate(STEP, s / steps);
      acc -= steps * STEP;
      place(pos);
    },
  };
}
