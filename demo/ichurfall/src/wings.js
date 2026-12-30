// Horus's falcon wings: two fans of feathers that open from his shoulder
// blades for the Falcon Dive and fold away again. They are placed each frame
// from the posed skeleton, so they follow his back through every pose.
import * as THREE from 'three';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);

// One feather, drawn once: gold at the quill, white in the vane, lapis at the tip.
function featherTexture() {
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 256;
  const g = c.getContext('2d');
  const body = g.createLinearGradient(0, 256, 0, 0);
  body.addColorStop(0, '#d9a94e');
  body.addColorStop(0.3, '#f3e9d2');
  body.addColorStop(0.72, '#e9e1cf');
  body.addColorStop(0.8, '#3d64b4');
  body.addColorStop(1, '#1d3570');
  g.fillStyle = body;
  g.beginPath();
  g.moveTo(32, 256);
  g.bezierCurveTo(4, 200, 2, 60, 32, 0);
  g.bezierCurveTo(62, 60, 60, 200, 32, 256);
  g.fill();
  // Barbs, and the quill down the middle.
  g.strokeStyle = 'rgba(80,60,30,0.28)';
  g.lineWidth = 1;
  for (let y = 20; y < 250; y += 7) {
    g.beginPath();
    g.moveTo(32, y);
    g.lineTo(8, y - 14);
    g.moveTo(32, y);
    g.lineTo(56, y - 14);
    g.stroke();
  }
  g.strokeStyle = '#b48a3c';
  g.lineWidth = 2.5;
  g.beginPath();
  g.moveTo(32, 256);
  g.lineTo(32, 10);
  g.stroke();
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/** height: the wearer's height scale. Add `root` to the scene; then update(open, time) each frame. */
export function createWings(body, height = 1, dark = false) {
  const tex = featherTexture();
  // dark: a Fury's wings, black as a carrion bird's.
  const mat = new THREE.MeshLambertMaterial({ map: tex, side: THREE.DoubleSide, alphaTest: 0.4, transparent: false, color: dark ? 0x2e2a30 : 0xffffff, emissive: new THREE.Color(dark ? 0x060406 : 0x3a2a08) });
  const bone = new THREE.MeshLambertMaterial({ color: dark ? 0x2a2024 : 0xd9a94e, emissive: new THREE.Color(dark ? 0x000000 : 0x2a1d06) });
  const root = new THREE.Group();
  root.visible = false;
  const wings = [];
  for (const side of [1, -1]) {
    const arm = new THREE.Group();     // turns at the shoulder blade
    const fan = new THREE.Group();     // the feathers, laid out along the wing
    arm.add(fan);
    root.add(arm);
    // The leading edge: a gold bone along the top of the wing.
    const edge = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.01, 0.62, 6), bone);
    edge.rotation.z = -Math.PI / 2;
    edge.position.set(0.31, 0.02, 0);
    fan.add(edge);
    const N = 13;
    for (let i = 0; i < N; i++) {
      const k = i / (N - 1);
      const len = 0.42 + 0.55 * k ** 1.4, wide = 0.11 + 0.03 * k;
      const geo = new THREE.PlaneGeometry(wide, len);
      geo.translate(0, -len / 2, 0); // hangs from its root
      const f = new THREE.Mesh(geo, mat);
      f.position.set(0.04 + 0.56 * k, 0.02, -0.004 * i);
      f.rotation.z = -0.15 + 1.6 * k ** 1.2; // inner feathers hang down, the long outer ones sweep out
      f.castShadow = true;
      fan.add(f);
    }
    // A row of short coverts over the roots.
    for (let i = 0; i < 9; i++) {
      const k = i / 8, len = 0.2 + 0.08 * k;
      const geo = new THREE.PlaneGeometry(0.1, len);
      geo.translate(0, -len / 2, 0);
      const f = new THREE.Mesh(geo, mat);
      f.position.set(0.05 + 0.5 * k, 0.03, 0.012);
      f.rotation.z = -0.1 + 0.75 * k;
      fan.add(f);
    }
    arm.scale.set(side * height, height, height);
    wings.push({ side, arm });
  }

  const L = V(), R = V(), N = V(), H = V(), X = V(), Y = V(), Z = V(), at = V(), m = new THREE.Matrix4();
  return {
    root,
    /** open: 0 folded away, 1 spread; time drives the beat. */
    update(open, time) {
      root.visible = open > 0.02;
      if (!root.visible) return;
      L.copy(body.joint('armL'));
      R.copy(body.joint('armR'));
      N.copy(body.joint('head'));
      H.copy(body.joint('hips'));
      X.copy(L).sub(R).normalize();            // his left
      Y.copy(N).sub(H);
      Y.addScaledVector(X, -Y.dot(X)).normalize(); // up his spine
      Z.crossVectors(X, Y).normalize();        // his front
      at.copy(L).add(R).multiplyScalar(0.5).addScaledVector(Y, -0.1 * height).addScaledVector(Z, -0.1 * height);
      m.makeBasis(X, Y, Z).setPosition(at);
      m.decompose(root.position, root.quaternion, root.scale);
      const beat = Math.sin(time * 9) * 0.32 * open;
      for (const w of wings) {
        // Folded: down along the back. Open: out and up, swept a little back.
        w.arm.position.set(w.side * 0.07 * height, 0, 0);
        w.arm.rotation.set(0, w.side * (0.75 + 0.3 * (1 - open)), w.side * (-1.25 + 1.45 * open + beat));
        const s = 0.25 + 0.75 * open;
        w.arm.scale.set(w.side * height * s, height * s, height * s);
      }
    },
    dispose() { root.parent?.remove(root); tex.dispose(); mat.dispose(); bone.dispose(); },
  };
}
