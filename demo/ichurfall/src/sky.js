// Atlas's sky: the globe of night he carries and slams down, the ridge of rock
// his fist drives along the floor, and the stars that fall when the sky cracks.
import * as THREE from 'three';

const ROCKS = 30, STARS = 7, FALL = 0.85; // FALL: seconds from the mark on the floor to the star landing

const NOISE = `
  float hash(vec3 p) { p = fract(p * vec3(0.1031, 0.1030, 0.0973)); p += dot(p, p.yzx + 33.33); return fract((p.x + p.y) * p.z); }
  float noise(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(mix(hash(i), hash(i + vec3(1,0,0)), f.x), mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y),
               mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x), mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y), f.z); }`;

function jaggedRock() {
  // A broken slab: wide at the foot, its top snapped off at a slant.
  const g = new THREE.CylinderGeometry(0.3, 1, 1, 7, 4);
  const P = g.attributes.position, v = new THREE.Vector3(), n = (x) => { const s = Math.sin(x * 127.1) * 43758.5453; return s - Math.floor(s); };
  for (let i = 0; i < P.count; i++) {
    v.fromBufferAttribute(P, i);
    const a = Math.round(Math.atan2(v.z, v.x) * 7 / 6.2832 + 7) % 7, h = v.y + 0.5, row = Math.round(h * 4);
    const k = (0.78 + 0.5 * n(a + row * 0.37 + 1)) * (1 + 0.25 * Math.sin(h * 9 + a));
    P.setXYZ(i, v.x * k * 1.15 + h * 0.3, h + (h > 0.9 ? 0.34 * (n(a + 3.1) - 0.35) : 0), v.z * k * 0.8);
  }
  g.computeVertexNormals();
  return g;
}

/** stone: the picture its rock is cut from. */
export function createSky(stone) {
  const root = new THREE.Group();

  // --- The globe: deep blue, its stars inside it, held in three gilt rings.
  const orb = new THREE.Group();
  const night = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false,
    uniforms: { t: { value: 0 }, fade: { value: 1 } },
    vertexShader: 'varying vec3 vP; varying vec3 vN; varying vec3 vV; void main() { vP = position; vec4 m = modelViewMatrix * vec4(position, 1.0); vN = normalize(normalMatrix * normal); vV = normalize(-m.xyz); gl_Position = projectionMatrix * m; }',
    fragmentShader: `
      varying vec3 vP; varying vec3 vN; varying vec3 vV; uniform float t, fade;
      ${NOISE}
      float stars(vec3 d, float n) {
        vec3 q = d * n, c = floor(q); vec3 o = vec3(hash(c), hash(c + 7.1), hash(c + 13.7)) * 0.7 + 0.15;
        float on = step(0.72, hash(c + 3.3));
        float tw = 0.65 + 0.35 * sin(t * 5.0 + hash(c + 5.0) * 40.0);
        return on * tw * smoothstep(0.2, 0.0, length(q - c - o));
      }
      void main() {
        vec3 d = normalize(vP);
        float face = clamp(dot(vN, vV), 0.0, 1.0);
        float cloud = noise(d * 2.4 + vec3(t * 0.1, 0.0, 0.0)) * 0.6 + noise(d * 5.0) * 0.4;
        vec3 col = mix(vec3(0.012, 0.022, 0.085), vec3(0.06, 0.10, 0.34), smoothstep(0.35, 0.8, cloud));
        col += vec3(0.24, 0.10, 0.34) * smoothstep(0.55, 0.9, cloud) * 0.7;
        col += vec3(1.0, 0.97, 0.88) * (stars(d, 8.0) * 1.5 + stars(d + 2.0, 15.0) * 0.9);
        float rim = pow(1.0 - face, 3.2);
        col += vec3(0.30, 0.50, 1.0) * rim * 1.1;
        gl_FragColor = vec4(col, (0.93 + 0.07 * rim) * fade);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const globe = new THREE.Mesh(new THREE.SphereGeometry(1, 40, 28), night);
  globe.renderOrder = 3;
  const gilt = new THREE.MeshPhongMaterial({ color: 0xc09242, specular: 0xffe2a0, shininess: 60, emissive: 0x2a1c08, transparent: true });
  const rings = [0.0, 1.0, 2.1].map((a, i) => {
    const m = new THREE.Mesh(new THREE.TorusGeometry(1.09 + i * 0.05, 0.026, 8, 64), gilt);
    m.rotation.set(a, a * 0.6, 0);
    m.renderOrder = 4;
    return m;
  });
  orb.add(globe, ...rings);
  orb.visible = false;

  // --- The ridge: rock driven up out of the floor, then sinking.
  const rocks = new THREE.InstancedMesh(jaggedRock(), new THREE.MeshLambertMaterial({ map: stone, color: 0xd8cdbd, flatShading: true }), ROCKS);
  for (let i = 0; i < ROCKS; i++) rocks.setColorAt(i, new THREE.Color().setScalar(0.62 + 0.38 * ((i * 0.618) % 1)));
  rocks.castShadow = true;
  rocks.frustumCulled = false;
  const spikes = Array.from({ length: ROCKS }, () => ({ t: 9 }));
  let nextSpike = 0, spikesUp = false;

  // --- Falling stars: a mark on the floor, a streak, a burning stone.
  const markMat = () => new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { k: { value: 0 } },
    vertexShader: 'varying vec2 vP; void main() { vP = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `
      varying vec2 vP; uniform float k;
      void main() {
        float d = length(vP), a = atan(vP.y, vP.x);
        float ring = exp(-pow((d - 0.86) * 22.0, 2.0)) + 0.8 * exp(-pow((d - mix(0.86, 0.06, k)) * 16.0, 2.0));
        float tick = smoothstep(0.86, 0.98, abs(cos(a * 4.0))) * smoothstep(0.7, 0.78, d) * smoothstep(1.0, 0.9, d);
        float fill = smoothstep(0.9, 0.0, d) * k * 0.5;
        float al = (ring + tick + fill) * smoothstep(0.0, 0.12, k);
        if (al < 0.01) discard;
        gl_FragColor = vec4(vec3(0.55, 0.75, 1.0) * al, al);
        #include <colorspace_fragment>
      }`,
  });
  const flat = new THREE.PlaneGeometry(2, 2), ember = new THREE.IcosahedronGeometry(0.1, 1);
  const tailGeo = new THREE.CylinderGeometry(0.0, 0.13, 1, 10, 1, true).translate(0, 0.5, 0).rotateX(Math.PI); // points along -Y, pivot at the wide end
  const haloGeo = new THREE.SphereGeometry(0.42, 16, 12);
  const haloMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: 'varying vec3 vN; varying vec3 vV; void main() { vec4 m = modelViewMatrix * vec4(position, 1.0); vN = normalize(normalMatrix * normal); vV = normalize(-m.xyz); gl_Position = projectionMatrix * m; }',
    fragmentShader: 'varying vec3 vN; varying vec3 vV; void main() { float a = pow(clamp(dot(vN, vV), 0.0, 1.0), 3.5); gl_FragColor = vec4(mix(vec3(0.2, 0.42, 1.0), vec3(0.9, 0.96, 1.0), a) * a, a); }',
  });
  const stars = Array.from({ length: STARS }, () => {
    const mark = new THREE.Mesh(flat, markMat());
    mark.rotation.x = -Math.PI / 2;
    mark.renderOrder = 2;
    const body = new THREE.Mesh(ember, new THREE.MeshBasicMaterial({ color: 0xdcecff }));
    const tail = new THREE.Mesh(tailGeo, new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
      vertexShader: 'varying float vK; void main() { vK = -position.y; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: 'varying float vK; void main() { float a = (1.0 - vK); a *= a; gl_FragColor = vec4(mix(vec3(0.25, 0.45, 1.0), vec3(0.95, 0.98, 1.0), a) * a, a); }',
    }));
    tail.renderOrder = 4;
    const halo = new THREE.Mesh(haloGeo, haloMat);
    halo.frustumCulled = false;
    halo.renderOrder = 5;
    body.add(halo);
    for (const m of [mark, body, tail]) { m.visible = false; m.frustumCulled = false; }
    root.add(mark, body, tail);
    return { mark, body, tail, t: -1, wait: 0, x: 0, z: 0, hit: null };
  });
  // --- Night, drawn across the far side of the floor: behind the fighters.
  const veil = new THREE.Mesh(new THREE.PlaneGeometry(26, 10), new THREE.ShaderMaterial({
    transparent: true, depthWrite: false,
    uniforms: { k: { value: 0 }, t: { value: 0 } },
    vertexShader: 'varying vec2 vP; void main() { vP = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `
      varying vec2 vP; uniform float k, t;
      float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
      void main() {
        float h = (vP.y + 5.0) / 10.0;
        float a = mix(0.3, 0.93, smoothstep(0.0, 0.5, h)) * smoothstep(0.0, 0.08, h) * k;
        vec2 q = vP * 2.6, c = floor(q), o = vec2(hash(c), hash(c + 9.0)) * 0.8 + 0.1;
        float s = step(0.62, hash(c + 4.0)) * smoothstep(0.055, 0.0, length(q - c - o)) * (0.6 + 0.4 * sin(t * 4.0 + hash(c + 2.0) * 30.0)) * smoothstep(0.28, 0.5, h);
        gl_FragColor = vec4(vec3(0.012, 0.022, 0.085) + vec3(0.9, 0.95, 1.0) * s * 1.4, max(a, s * k));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  }));
  veil.position.set(0, 4.6, -1.5);
  veil.renderOrder = 1;
  veil.visible = false;
  root.add(orb, rocks, veil);

  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), s = new THREE.Vector3(), p = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), dir = new THREE.Vector3();
  const COME = new THREE.Vector3(2.6, 8.2, -1.6); // where a star comes from, above its mark
  let time = 0, burst = 0, rise = 0;

  function placeSpikes() {
    spikes.forEach((k, i) => {
      let h = 0;
      if (k.t < 1.5) { const a = Math.min(1, k.t / 0.09); h = a < 1 ? a * 1.12 : k.t < 0.16 ? 1.12 - (k.t - 0.09) * 1.7 : 1 - THREE.MathUtils.smoothstep(k.t, 0.85, 1.5); }
      m4.compose(p.set(k.x ?? 0, h > 0.001 ? -(1 - h) * (k.h ?? 0) * 0.4 - 0.02 : -9, k.z ?? 0), q.setFromEuler(e.set(k.a ?? 0, k.r ?? 0, k.b ?? 0)), s.set(k.w ?? 0, (k.h ?? 0) * Math.max(h, 0.001), k.w ?? 0));
      rocks.setMatrixAt(i, m4);
    });
    rocks.instanceMatrix.needsUpdate = true;
  }
  placeSpikes();
  rocks.visible = false;

  return {
    root, FALL,
    /** Show the globe, its middle at `at` (metres), `size` metres across its radius. */
    hold(at, size) {
      orb.visible = true;
      burst = rise = 0;
      night.uniforms.fade.value = gilt.opacity = 1;
      orb.position.copy(at);
      orb.scale.setScalar(Math.max(0.01, size));
    },
    /** The globe breaks on the floor. */
    shatter() { burst = 1e-4; },
    /** It goes up into the sky. */
    release() { rise = 1e-4; },
    night(k) { veil.visible = k > 0.01; veil.material.uniforms.k.value = k; veil.material.uniforms.t.value = time; },
    hide() { orb.visible = false; burst = rise = 0; },
    get held() { return orb.visible && !burst && !rise; },
    /** Rock thrown up at a point of the floor (metres); lean -1 or 1 along the field. */
    spike(x, z, lean, size = 1) {
      rocks.visible = spikesUp = true;
      for (let i = 0; i < 2; i++) {
        Object.assign(spikes[nextSpike++ % ROCKS], { t: -i * 0.02, x: x + (Math.random() - 0.5) * 0.16, z: z + (i - 0.5) * 0.3 + (Math.random() - 0.5) * 0.22, h: (0.42 + Math.random() * 0.3) * size, w: (0.12 + Math.random() * 0.07) * size, a: (Math.random() - 0.5) * 0.5, b: -lean * (0.25 + Math.random() * 0.35), r: Math.random() * 6 });
      }
    },
    /** A star falls at (x, z) metres after `wait` seconds; hit() is called as it lands. */
    star(x, z, wait, hit) {
      const st = stars.find((k) => k.t < 0);
      if (!st) return;
      Object.assign(st, { t: 0, wait, x, z, hit });
      st.mark.position.set(x, 0.02, z);
      st.mark.scale.setScalar(0.62);
      st.body.rotation.set(Math.random() * 6, Math.random() * 6, 0);
    },
    update(dt) {
      time += dt;
      if (orb.visible) {
        night.uniforms.t.value = time;
        globe.rotation.y += dt * 0.5;
        rings.forEach((r, i) => { r.rotation.x += dt * (0.7 + i * 0.35) * (i % 2 ? -1 : 1); r.rotation.y += dt * 0.5; });
        if (burst) {
          burst += dt;
          orb.scale.multiplyScalar(1 + dt * 5.5);
          night.uniforms.fade.value = gilt.opacity = Math.max(0, 1 - burst / 0.26);
          if (burst > 0.26) { orb.visible = false; burst = 0; }
        }
        if (rise) {
          rise += dt;
          orb.position.y += dt * (2 + rise * 14);
          orb.scale.multiplyScalar(1 + dt * 1.6);
          night.uniforms.fade.value = gilt.opacity = Math.max(0, 1 - rise / 0.9);
          if (rise > 0.9) { orb.visible = false; rise = 0; }
        }
      }
      if (spikesUp) {
        spikesUp = false;
        for (const k of spikes) { if (k.t < 1.5) { k.t += dt; spikesUp = true; } }
        placeSpikes();
        rocks.visible = spikesUp;
      }
      for (const st of stars) {
        if (st.t < 0) continue;
        st.t += dt;
        const k = (st.t - st.wait) / FALL;
        st.mark.visible = k > 0;
        st.mark.material.uniforms.k.value = Math.max(0, Math.min(1, k));
        const f = (k - 0.56) / 0.44; // the star itself is seen for the last stretch
        st.body.visible = st.tail.visible = f > 0;
        if (f > 0) {
          const left = 1 - Math.min(1, f);
          dir.copy(COME).multiplyScalar(left);
          st.body.position.set(st.x + dir.x, 0.1 + dir.y, st.z + dir.z);
          st.body.rotation.x += dt * 9;
          st.tail.position.copy(st.body.position);
          st.tail.quaternion.setFromUnitVectors(up, dir.copy(COME).normalize().negate());
          st.tail.scale.set(1, 2.2, 1);
        }
        if (k >= 1) {
          st.t = -1;
          st.mark.visible = st.body.visible = st.tail.visible = false;
          st.hit?.();
        }
      }
    },
  };
}
