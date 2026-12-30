// Iapetus's lanes: strips of the floor, full width, that he is about to run
// through or fill with spears. A strip lights up first, so there is time to
// step out of it.
import * as THREE from 'three';
import { spearParts, steel } from './weapon.js';
import { toMetres } from './units.js';

const STRIPS = 4, SPEARS = 12, SPEED = 17; // m/s
const HALF = 0.52;                          // half a strip's depth, metres

export function createLanes() {
  const root = new THREE.Group();
  const strip = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
  const strips = Array.from({ length: STRIPS }, () => {
    const m = new THREE.Mesh(strip, new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      uniforms: { k: { value: 0 }, t: { value: 0 }, dir: { value: 1 }, fade: { value: 1 } },
      vertexShader: 'varying vec2 vP; void main() { vP = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `
        varying vec2 vP; uniform float k, t, dir, fade;
        void main() {
          float v = abs(vP.y - 0.5) * 2.0;
          float edge = smoothstep(0.82, 0.93, v) * smoothstep(1.0, 0.95, v);
          // Spearheads running the way the blow will come.
          float x = (dir > 0.0 ? vP.x : 1.0 - vP.x) * 15.0 - t * 5.0;
          float head = abs(fract(x + v * 0.34) - 0.5);
          float chev = smoothstep(0.1, 0.04, abs(head - 0.2)) * smoothstep(0.8, 0.6, v);
          float run = smoothstep(0.0, 0.1, k - (dir > 0.0 ? vP.x : 1.0 - vP.x) * 0.45);
          float fill = 0.16 + 0.5 * k * k;
          float a = (edge * 0.9 + chev * (0.22 + 0.5 * k) + fill * (1.0 - v * v) * 0.5) * run * fade;
          if (a < 0.01) discard;
          gl_FragColor = vec4(mix(vec3(0.16, 0.62, 0.4), vec3(1.0, 0.72, 0.28), k * k) * a, a);
          #include <colorspace_fragment>
        }`,
    }));
    m.visible = false;
    m.renderOrder = 2;
    m.frustumCulled = false;
    root.add(m);
    return { m, t: 9, last: 1 };
  });

  // Flying spears: solid bronze, each with a streak behind it.
  const pos = [], nor = [], idx = [];
  for (const [, g] of spearParts()) {
    const at = pos.length / 3;
    pos.push(...g.attributes.position.array);
    nor.push(...g.attributes.normal.array);
    for (const i of g.index.array) idx.push(i + at);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  geo.setIndex(idx);
  const spears = new THREE.InstancedMesh(geo, steel(0xc9a468), SPEARS);
  spears.frustumCulled = false;
  spears.castShadow = true;
  const streak = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    vertexShader: 'varying vec2 vP; void main() { vP = uv; gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0); }',
    fragmentShader: 'varying vec2 vP; void main() { float a = vP.x * vP.x * smoothstep(0.5, 0.0, abs(vP.y - 0.5)) * 0.8; gl_FragColor = vec4(vec3(0.6, 0.95, 0.78) * a, a); }',
  }), SPEARS);
  streak.frustumCulled = false;
  streak.renderOrder = 4;
  const HIDE = new THREE.Matrix4().makeScale(0, 0, 0);
  const list = Array.from({ length: SPEARS }, (_, i) => { spears.setMatrixAt(i, HIDE); streak.setMatrixAt(i, HIDE); return { on: false }; });
  spears.visible = streak.visible = false;
  root.add(spears, streak);

  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), s = new THREE.Vector3(), p = new THREE.Vector3();
  let time = 0, flying = false;
  return {
    root,
    /** Light the strip at depth z (pixels) for `secs`, running toward dir. */
    mark(z, secs, dir) {
      const k = strips.find((x) => x.t > x.last + 0.3) ?? strips[0];
      const [, , mz] = toMetres(0, 0, z);
      Object.assign(k, { t: 0, last: secs });
      k.m.position.set(0, 0.015, mz);
      k.m.scale.set(13, 1, HALF * 2);
      k.m.material.uniforms.dir.value = dir;
      k.m.visible = true;
      return k;
    },
    /** Send spears down the strip; each calls touch(xPixels, yMetres) as it flies and stops when that returns true. */
    volley(z, dir, count, touch) {
      const [, , mz] = toMetres(0, 0, z);
      for (let i = 0; i < count; i++) {
        const b = list.find((x) => !x.on);
        if (!b) return;
        Object.assign(b, { on: true, x: -dir * (7.4 + i * 1.5), y: 0.75 + (i % 3) * 0.4, z: mz + (Math.random() - 0.5) * 0.3, dir, roll: Math.random() * 6, touch });
      }
      flying = spears.visible = streak.visible = true;
    },
    update(dt) {
      time += dt;
      for (const k of strips) {
        if (!k.m.visible) continue;
        k.t += dt;
        const u = k.m.material.uniforms;
        u.k.value = Math.min(1, k.t / k.last);
        u.t.value = time;
        u.fade.value = Math.max(0, 1 - Math.max(0, k.t - k.last) / 0.3);
        if (k.t > k.last + 0.3) k.m.visible = false;
      }
      if (!flying) return;
      flying = false;
      list.forEach((b, i) => {
        if (!b.on) return;
        b.x += b.dir * SPEED * dt;
        if (Math.abs(b.x) > 7.5 && b.x * b.dir > 0 || b.touch(b.x, b.y)) { b.on = false; spears.setMatrixAt(i, HIDE); streak.setMatrixAt(i, HIDE); return; }
        flying = true;
        b.roll += dt * 9;
        spears.setMatrixAt(i, m4.compose(p.set(b.x, b.y, b.z), q.setFromEuler(e.set(0, b.roll, -b.dir * Math.PI / 2, 'ZYX')), s.set(1.5, 1.15, 1.5)));
        streak.setMatrixAt(i, m4.compose(p.set(b.x - b.dir * 1.3, b.y, b.z), q.identity(), s.set(b.dir * 2.6, 0.13, 1)));
      });
      spears.instanceMatrix.needsUpdate = streak.instanceMatrix.needsUpdate = true;
      spears.visible = streak.visible = flying;
    },
  };
}
