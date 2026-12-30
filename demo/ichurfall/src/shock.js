// Thor's Ragnarok Slam: the floor splits with light, a ring runs outward along
// it, and broken stone is thrown up.
import * as THREE from 'three';

const R = 5.2, SHARDS = 44, GRAVITY = 9.8;

export function createShock() {
  const root = new THREE.Group();
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(R * 2, R * 2), new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { t: { value: 9 } },
    vertexShader: 'varying vec2 vP; void main() { vP = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `
      varying vec2 vP; uniform float t;
      float hash(float n) { return fract(sin(n * 91.7) * 43758.5453); }
      float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); float n = i.x + i.y * 57.0;
        return mix(mix(hash(n), hash(n + 1.0), f.x), mix(hash(n + 57.0), hash(n + 58.0), f.x), f.y); }
      void main() {
        float d = length(vP * vec2(1.0, 1.5)), a = atan(vP.y, vP.x);
        float front = 0.3 + t * 7.2;
        if (d > ${R.toFixed(1)} || d > front + 0.4) discard;
        // Cracks run out from the blow, wandering and forking.
        float wob = (noise(vec2(d * 2.6, floor(a * 3.0) + 3.0)) - 0.5) * 0.55 + (noise(vP * 5.0) - 0.5) * 0.22;
        float lane = abs(fract((a + wob) / 6.28318 * 13.0) - 0.5) * 2.0;
        float width = 0.055 / (0.35 + d) ;
        float crack = smoothstep(1.0 - width - 0.03, 1.0 - width * 0.3, lane) * smoothstep(front, front - 0.5, d) * smoothstep(${R.toFixed(1)}, 2.0, d);
        float ring = exp(-pow((d - front) * 5.0, 2.0)) * smoothstep(${R.toFixed(1)}, 2.5, d);
        float core = exp(-d * d * 3.0) * exp(-t * 4.0) * 2.0;
        float fade = 1.0 - smoothstep(0.5, 1.5, t);
        vec3 col = vec3(0.55, 0.8, 1.0) * (crack * 1.5 * fade + core) + vec3(0.35, 0.6, 1.0) * ring * 0.9;
        float al = clamp(crack * fade + ring * 0.8 + core, 0.0, 1.0);
        if (al < 0.01) discard;
        gl_FragColor = vec4(col, al);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  }));
  floor.rotation.x = -Math.PI / 2;
  floor.renderOrder = 2;
  const stones = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(1, 0), new THREE.MeshLambertMaterial({ color: 0x8d8378, flatShading: true }), SHARDS);
  stones.castShadow = true;
  stones.frustumCulled = false;
  root.add(floor, stones);
  const bits = Array.from({ length: SHARDS }, () => ({}));
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), s = new THREE.Vector3(), p = new THREE.Vector3();
  let t = 9;
  function place() {
    bits.forEach((b, i) => {
      const k = Math.max(0, t - b.wait);
      p.set(b.x + b.vx * k, 0.02 + b.vy * k - 0.5 * GRAVITY * k * k, b.z + b.vz * k);
      if (p.y < 0.0) p.y = 0.02;
      e.set(b.a * k * 6, b.b * k * 5, b.a * 3);
      const gone = k <= 0 ? 0 : 1 - THREE.MathUtils.smoothstep(t, 1.1, 1.6);
      stones.setMatrixAt(i, m.compose(p, q.setFromEuler(e), s.set(b.s, b.s * b.f, b.s).multiplyScalar(gone)));
    });
    stones.instanceMatrix.needsUpdate = true;
  }
  return {
    root,
    /** at: metres on the floor. */
    slam(at) {
      t = 0;
      root.position.set(at[0], 0.012, at[2]);
      floor.visible = stones.visible = true;
      for (const b of bits) {
        const a = Math.random() * Math.PI * 2, far = Math.pow(Math.random(), 1.6) * 3.4;
        Object.assign(b, { x: Math.cos(a) * (0.15 + far), z: Math.sin(a) * (0.1 + far * 0.45), wait: far / 7.2, vx: Math.cos(a) * (0.4 + Math.random()), vz: Math.sin(a) * 0.5, vy: 2.0 + Math.random() * 3.2, s: 0.025 + Math.random() * Math.random() * 0.1, f: 0.5 + Math.random() * 0.5, a: Math.random() - 0.5, b: Math.random() - 0.5 });
      }
      place();
    },
    update(dt) {
      if (!floor.visible) return;
      t += dt;
      floor.material.uniforms.t.value = t;
      place();
      if (t > 1.6) floor.visible = stones.visible = false;
    },
  };
}
