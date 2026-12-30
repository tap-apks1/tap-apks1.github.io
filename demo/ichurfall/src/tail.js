// A monkey's tail: a chain of points that springs toward an S-curve behind the
// hips and trails the body's movement, drawn as one tapering tube.
import * as THREE from 'three';

const N = 11, SEG = 7, LENGTH = 1.0;
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);

export function createTail(body, { color = 0x8d6030, tip = 0x50331a } = {}) {
  const size = body.info.hipY / 1.0;
  const step = (LENGTH * size) / (N - 1);
  const pos = new Float32Array(N * SEG * 3 + 3), nor = new Float32Array(N * SEG * 3 + 3), col = new Float32Array(N * SEG * 3 + 3);
  const idx = [];
  const a = new THREE.Color(color), b = new THREE.Color(tip), c = new THREE.Color();
  for (let i = 0; i < N; i++) for (let j = 0; j < SEG; j++) {
    const k = i * SEG + j;
    // A little mottling, so it reads as fur.
    c.copy(a).lerp(b, THREE.MathUtils.smoothstep(i / (N - 1), 0.55, 1)).multiplyScalar(0.86 + 0.28 * Math.abs(Math.sin(k * 12.9898) * 0.7 + Math.sin(j * 3.1) * 0.3));
    c.toArray(col, k * 3);
    if (i) { const p = (i - 1) * SEG + j, q = (i - 1) * SEG + ((j + 1) % SEG); idx.push(p, k, q, q, k, i * SEG + ((j + 1) % SEG)); }
  }
  b.toArray(col, N * SEG * 3);
  for (let j = 0; j < SEG; j++) idx.push((N - 1) * SEG + j, N * SEG, (N - 1) * SEG + ((j + 1) % SEG));
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  geo.setIndex(idx);
  const mesh = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ vertexColors: true }));
  mesh.castShadow = true;
  mesh.frustumCulled = false;
  body.root.add(mesh);

  // Everything runs in the character's own space: x left, y up, z forward.
  const pts = Array.from({ length: N }, () => V()), vel = Array.from({ length: N }, () => V()), goal = Array.from({ length: N }, () => V());
  const m = new THREE.Matrix4(), inv = new THREE.Matrix4(), d = V(), n = V(), e = V(), side = V(), lastV = V(), kick = V();
  let t = Math.random() * 9, started = false;

  function shape() {
    inv.copy(body.root.matrixWorld).invert();
    m.multiplyMatrices(inv, body.bones.hips.matrixWorld);
    const base = V().copy(body.info.joints.hips).add(V(0, 0.055 * size, -0.115 * size));
    // Carried by the hips from where it sits at rest.
    const now = base.applyMatrix4(toNow());
    let x = now.x, y = now.y, z = now.z;
    const sway = Math.sin(t * 1.9) * 0.35, curl = Math.sin(t * 1.3) * 0.12;
    for (let i = 0; i < N; i++) {
      goal[i].set(x, y, z);
      const u = i / (N - 1);
      // Out and down, then sweeping up and over at the end.
      const up = -0.9 + u * 2.5 + curl + Math.max(0, u - 0.62) * 3.4;
      x += Math.sin(sway * (0.4 + u) + u * 0.6) * 0.34 * step;
      y += Math.sin(up) * step * 0.94;
      z -= Math.cos(up) * step * 0.94;
    }
  }
  const restInv = body.info.hipsRest.clone().invert(), nowM = new THREE.Matrix4();
  const toNow = () => nowM.copy(m).multiply(restInv);

  return {
    mesh,
    update(dt, v) {
      t += dt;
      shape();
      if (!started) { pts.forEach((p, i) => p.copy(goal[i])); started = true; }
      // Speeding up or stopping throws the tail the other way.
      kick.copy(v).sub(lastV);
      lastV.copy(v);
      kick.transformDirection(inv).multiplyScalar(Math.min(6, v.length() ? kick.length() : 0));
      const h = Math.min(dt, 1 / 30);
      for (let i = 0; i < N; i++) {
        if (i < 2) { pts[i].copy(goal[i]); vel[i].set(0, 0, 0); continue; }
        const u = i / (N - 1), k = 190 - 130 * u, damp = 13 - 5 * u;
        d.copy(goal[i]).sub(pts[i]).multiplyScalar(k).addScaledVector(vel[i], -damp);
        vel[i].addScaledVector(d, h).addScaledVector(kick, -0.12 * u);
        if (vel[i].lengthSq() > 64) vel[i].setLength(8);
        pts[i].addScaledVector(vel[i], h);
        if (pts[i].y < 0.04) pts[i].y = 0.04;
        d.copy(pts[i]).sub(pts[i - 1]);
        pts[i].copy(pts[i - 1]).addScaledVector(d, step / (d.length() || 1));
      }
      for (let i = 0; i < N; i++) {
        d.copy(pts[Math.min(N - 1, i + 1)]).sub(pts[Math.max(0, i - 1)]).normalize();
        side.set(1, 0, 0).addScaledVector(d, -d.x).normalize();
        e.crossVectors(d, side);
        const u = i / (N - 1), r = (0.036 - 0.016 * u + 0.01 * Math.sin(Math.min(1, u * 1.1) * Math.PI)) * size;
        for (let j = 0; j < SEG; j++) {
          const w = (j / SEG) * Math.PI * 2, k = (i * SEG + j) * 3;
          n.copy(side).multiplyScalar(Math.cos(w)).addScaledVector(e, Math.sin(w));
          const fur = r * (1 + 0.14 * Math.sin(i * 5.3 + j * 2.4));
          pos[k] = pts[i].x + n.x * fur; pos[k + 1] = pts[i].y + n.y * fur; pos[k + 2] = pts[i].z + n.z * fur;
          n.toArray(nor, k);
        }
      }
      pts[N - 1].clone().addScaledVector(d, 0.035 * size).toArray(pos, N * SEG * 3);
      d.toArray(nor, N * SEG * 3);
      geo.attributes.position.needsUpdate = geo.attributes.normal.needsUpdate = true;
    },
  };
}
