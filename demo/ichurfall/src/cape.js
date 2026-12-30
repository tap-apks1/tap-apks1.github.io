// Cape cloth: a grid of points hung across the back of the shoulders. It falls
// under gravity, trails when the wearer runs, swings with turns and kicks, and
// is kept outside the body. Simulated in the character's own space.
import * as THREE from 'three';

const COLS = 9, ROWS = 12;
const STEP = 1 / 120;
const GRAVITY = 8.5;
const DRAG = 2.6;
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const id = (r, c) => r * COLS + c;

function clothTexture(color, trim) {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const g = c.getContext('2d');
  g.fillStyle = color;
  g.fillRect(0, 0, 256, 256);
  // Folds falling from the shoulders.
  for (let i = 0; i < 46; i++) {
    const s = Math.sin(i * 91.7) * 43758.5453, n = s - Math.floor(s), w = 3 + n * 12, x = ((i * 37) % 256) + n * 8;
    const f = g.createLinearGradient(x - w, 0, x + w, 0);
    const shade = i % 2 ? '0,0,0' : '255,190,170';
    f.addColorStop(0, `rgba(${shade},0)`);
    f.addColorStop(0.5, `rgba(${shade},${i % 2 ? 0.16 : 0.1})`);
    f.addColorStop(1, `rgba(${shade},0)`);
    g.fillStyle = f;
    g.fillRect(x - w, 0, w * 2, 256);
  }
  const dark = g.createLinearGradient(0, 0, 0, 256);
  dark.addColorStop(0, 'rgba(0,0,0,0.12)');
  dark.addColorStop(0.35, 'rgba(0,0,0,0)');
  dark.addColorStop(1, 'rgba(0,0,0,0.18)');
  g.fillStyle = dark;
  g.fillRect(0, 0, 256, 256);
  g.fillStyle = trim;
  g.fillRect(0, 236, 256, 13);
  g.fillRect(0, 226, 256, 3);
  g.fillRect(0, 0, 6, 256);
  g.fillRect(250, 0, 6, 256);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

/** look: { color, trim, length } */
export function createCape(body, look) {
  const size = body.info.hipY / 1.02;
  const bone = body.spineTop;
  body.root.updateMatrixWorld(true);
  const restInv = bone.matrixWorld.clone().invert();
  const sy = (body.info.joints.armL.y + body.info.joints.armR.y) / 2, sz = (body.info.joints.armL.z + body.info.joints.armR.z) / 2;
  const half = Math.abs(body.info.joints.armL.x) * 0.98;
  const length = (look.length ?? 1.12) * size;

  // Hung from the tops of both shoulders, dipping behind the neck.
  const anchors = [];
  for (let c = 0; c < COLS; c++) {
    const u = (c / (COLS - 1)) * 2 - 1; // -1 right shoulder, 1 left
    anchors.push(V(u * half, sy + (0.105 - 0.03 * u * u) * size, sz - (0.17 - 0.1 * u * u) * size).applyMatrix4(restInv));
  }
  const pos = [], prev = [], rowLen = length / (ROWS - 1), colLen = [];
  for (let r = 0; r < ROWS; r++) colLen.push(((half * 2) / (COLS - 1)) * (1 + 1.0 * (r / (ROWS - 1))));
  for (let i = 0; i < COLS * ROWS; i++) { pos.push(V()); prev.push(V()); }

  const geo = new THREE.BufferGeometry();
  const P = new Float32Array(COLS * ROWS * 3), uv = new Float32Array(COLS * ROWS * 2), index = [];
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
    uv.set([c / (COLS - 1), 1 - r / (ROWS - 1)], id(r, c) * 2);
    if (r && c) index.push(id(r - 1, c - 1), id(r, c - 1), id(r - 1, c), id(r - 1, c), id(r, c - 1), id(r, c));
  }
  geo.setAttribute('position', new THREE.BufferAttribute(P, 3).setUsage(THREE.DynamicDrawUsage));
  geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  geo.setIndex(index);
  const mesh = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ map: clothTexture(look.color, look.trim), side: THREE.DoubleSide }));
  mesh.castShadow = mesh.receiveShadow = true;
  mesh.frustumCulled = false;
  body.root.add(mesh);

  // The body it lies against: torso, neck, thighs and shins.
  const caps = [
    // (Two lines down the sides give the torso its width.)
    ['armL', 'thighL', 0.15, 0.17], ['armR', 'thighR', 0.15, 0.17], ['hips', 'neck', 0.17, 0.15], ['neck', 'head', 0.09, 0.1],
    ['armL', 'foreL', 0.11, 0.085], ['armR', 'foreR', 0.11, 0.085], ['thighL', 'shinL', 0.15, 0.09], ['thighR', 'shinR', 0.15, 0.09], ['shinL', 'footL', 0.085, 0.06], ['shinR', 'footR', 0.085, 0.06],
  ].map(([from, to, ra, rb]) => ({ from, to, ra: ra * size, rb: rb * size, a: V(), b: V(), endA: V(), endB: V(), oldA: V(), oldB: V() }));

  const inv = new THREE.Matrix4(), m = new THREE.Matrix4(), q = V(), d = V(), seg = V(), accel = V(), wind = V(), last = V(), back = V();
  const top = anchors.map(() => V()), topOld = anchors.map(() => V());
  let started = false, acc = 0, time = 0, flat = 0; // flat: 1 when the wearer is lying down

  // Each capsule's axis, worked out once a step: collide runs thousands of
  // times a step, so it does plain arithmetic and skips capsules out of reach.
  function prepCaps() {
    for (const c of caps) {
      c.sx = c.b.x - c.a.x; c.sy = c.b.y - c.a.y; c.sz = c.b.z - c.a.z;
      const l2 = c.sx * c.sx + c.sy * c.sy + c.sz * c.sz;
      c.inv = 1 / Math.max(l2, 1e-6);
      c.mx = (c.a.x + c.b.x) / 2; c.my = (c.a.y + c.b.y) / 2; c.mz = (c.a.z + c.b.z) / 2;
      const far = Math.sqrt(l2) / 2 + Math.max(c.ra, c.rb) + 0.02;
      c.far2 = far * far;
    }
  }
  function collide(p, was) {
    for (let k = 0; k < caps.length; k++) {
      const c = caps[k];
      const ox = p.x - c.mx, oy = p.y - c.my, oz = p.z - c.mz;
      if (ox * ox + oy * oy + oz * oz >= c.far2) continue;
      let t = ((p.x - c.a.x) * c.sx + (p.y - c.a.y) * c.sy + (p.z - c.a.z) * c.sz) * c.inv;
      t = t < 0 ? 0 : t > 1 ? 1 : t;
      const qx = c.a.x + c.sx * t, qy = c.a.y + c.sy * t, qz = c.a.z + c.sz * t;
      let dx = p.x - qx, dy = p.y - qy, dz = p.z - qz;
      const r = c.ra + (c.rb - c.ra) * t + 0.02;
      const len = Math.sqrt(dx * dx + dy * dy + dz * dz);
      if (len >= r) continue;
      const push = (r - len) * 1.6 * (1 - flat);
      dx += back.x * push; dy += back.y * push; dz += back.z * push;
      const k2 = r / Math.max(Math.sqrt(dx * dx + dy * dy + dz * dz), 1e-5);
      p.set(qx + dx * k2, qy + dy * k2, qz + dz * k2);
      if (flat) was.lerp(p, 0.7 * flat); // it settles there instead of being thrown off
    }
  }

  function simulate(dt, f, floor) {
    const keep = Math.exp(-DRAG * dt);
    for (const c of caps) { c.a.lerpVectors(c.oldA, c.endA, f); c.b.lerpVectors(c.oldB, c.endB, f); }
    prepCaps();
    for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
      const i = id(r, c), p = pos[i];
      if (r === 0) { p.lerpVectors(topOld[c], top[c], f); prev[i].copy(p); continue; }
      d.copy(p).sub(prev[i]).multiplyScalar(keep);
      prev[i].copy(p);
      p.add(d);
      const loose = 0.35 + 0.65 * (r / (ROWS - 1));
      const gust = Math.sin(time * 2.1 + c * 0.7 + r * 0.45) * 0.5 + Math.sin(time * 3.7 + c * 1.3) * 0.3;
      p.x += (wind.x * loose - accel.x * 0.5) * dt * dt;
      p.y += (-GRAVITY + wind.y * loose - accel.y * 0.5) * dt * dt;
      p.z += (wind.z * loose - accel.z * 0.5 + (gust * 0.8 * loose - 0.5) * (1 - flat)) * dt * dt;
    }
    for (let it = 0; it < 5; it++) {
      for (let r = 1; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
        const i = id(r, c), up = id(r - 1, c);
        d.copy(pos[i]).sub(pos[up]);
        const len = d.length() || 1e-6, e = (len - rowLen) / len;
        if (r === 1) pos[i].addScaledVector(d, -e);
        else { pos[i].addScaledVector(d, -e * 0.5); pos[up].addScaledVector(d, e * 0.5); }
      }
      for (let r = 1; r < ROWS; r++) for (let c = 0; c < COLS - 1; c++) {
        const i = id(r, c), j = i + 1, L = colLen[r];
        d.copy(pos[j]).sub(pos[i]);
        const len = d.length() || 1e-6, want = THREE.MathUtils.clamp(len, L * 0.62, L * 1.04);
        if (want !== len) { const e = ((len - want) / len) * 0.5; pos[i].addScaledVector(d, e); pos[j].addScaledVector(d, -e); }
      }
      // A little stiffness down the cloth keeps it from crumpling.
      for (let r = 2; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
        const i = id(r, c), j = id(r - 2, c);
        d.copy(pos[i]).sub(pos[j]);
        const len = d.length() || 1e-6, want = Math.max(len, rowLen * 1.5);
        if (want !== len) pos[i].addScaledVector(d, (want - len) / len * 0.5);
      }
      for (let i = COLS; i < pos.length; i++) {
        collide(pos[i], prev[i]);
        if (pos[i].y < floor) { pos[i].y = floor; prev[i].lerp(pos[i], 0.3); }
      }
    }
  }

  return {
    mesh, pos,
    update(dt, velocity, lying = 0) {
      flat = lying;
      time += dt;
      inv.copy(body.root.matrixWorld).invert();
      m.multiplyMatrices(inv, bone.matrixWorld);
      for (let c = 0; c < COLS; c++) { topOld[c].copy(top[c]); top[c].copy(anchors[c]).applyMatrix4(m); }
      back.set(0, 0, -1).transformDirection(m.clone().multiply(restInv.clone().invert()));
      for (const c of caps) {
        c.oldA.copy(c.endA); c.oldB.copy(c.endB);
        c.endA.setFromMatrixPosition(body.bones[c.from].matrixWorld).applyMatrix4(inv);
        c.endB.setFromMatrixPosition(body.bones[c.to].matrixWorld).applyMatrix4(inv);
      }
      const turn = -body.root.rotation.y;
      accel.copy(velocity).sub(last).multiplyScalar(1 / Math.max(dt, 1e-3)).applyAxisAngle(d.set(0, 1, 0), turn).clampLength(0, 22);
      last.copy(velocity);
      wind.copy(velocity).applyAxisAngle(d.set(0, 1, 0), turn).multiplyScalar(-3.1); // air pushed past the cloth
      const floor = 0.02 - body.root.position.y;
      if (!started) {
        started = true;
        for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
          pos[id(r, c)].copy(top[c]).add(V(0, -r * rowLen, -0.05 - r * 0.012));
          prev[id(r, c)].copy(pos[id(r, c)]);
        }
        for (const c of caps) { c.oldA.copy(c.endA); c.oldB.copy(c.endB); }
        for (let c = 0; c < COLS; c++) topOld[c].copy(top[c]);
      }
      acc = Math.min(acc + dt, 4 * STEP);
      const steps = Math.floor(acc / STEP + 1e-6);
      for (let s = 1; s <= steps; s++) simulate(STEP, s / steps, floor);
      acc -= steps * STEP;
      for (let i = 0; i < pos.length; i++) { P[i * 3] = pos[i].x; P[i * 3 + 1] = pos[i].y; P[i * 3 + 2] = pos[i].z; }
      geo.attributes.position.needsUpdate = true;
      geo.computeVertexNormals();
    },
  };
}
