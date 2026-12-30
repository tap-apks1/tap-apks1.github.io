// Puffs of white cloud: Wukong's somersault cloud, and the smoke his hairs
// turn to when he blows on them.
import * as THREE from 'three';

let soft = null;
function softTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d');
  const r = (i) => { const s = Math.sin(i * 77.3 + 1.7) * 43758.5453; return s - Math.floor(s); };
  for (let i = 0; i < 22; i++) {
    const a = r(i) * 6.28, d = r(i + 40) * 14, s = 8 + r(i + 80) * 10, x = 32 + Math.cos(a) * d, y = 32 + Math.sin(a) * d;
    const k = g.createRadialGradient(x, y, 0, x, y, s);
    k.addColorStop(0, 'rgba(255,255,255,0.3)');
    k.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = k;
    g.fillRect(0, 0, 64, 64);
  }
  return new THREE.CanvasTexture(c);
}

export function createClouds(pools = 10, count = 16) {
  soft ??= softTexture();
  const seeds = new Float32Array(count * 4).map(() => Math.random());
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(count * 3), 3));
  geo.setAttribute('seed', new THREE.BufferAttribute(seeds, 4));
  const root = new THREE.Group(), buf = new THREE.Vector2();
  const list = Array.from({ length: pools }, () => {
    const material = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false,
      uniforms: { soft: { value: soft }, t: { value: 9 }, size: { value: 1 }, origin: { value: new THREE.Vector3() }, view: { value: 500 }, tint: { value: new THREE.Color(1, 1, 1) } },
      vertexShader: `
        attribute vec4 seed; varying float vA; varying float vS; uniform float t, size, view; uniform vec3 origin;
        void main() {
          float life = 0.5 + 0.35 * seed.x, k = t / life, a = seed.y * 6.283, q = 0.25 + 0.75 * seed.z;
          vec3 p = origin + vec3(cos(a) * q, (seed.w - 0.35) * 1.1, sin(a) * q * 0.6) * size * (1.0 - exp(-4.0 * k)) * 0.62;
          p.y += k * 0.3 * size;
          vA = k < 1.0 ? smoothstep(0.0, 0.08, k) * (1.0 - smoothstep(0.3, 1.0, k)) : 0.0;
          vS = seed.x;
          vec4 mv = viewMatrix * vec4(p, 1.0);
          gl_Position = k < 1.0 ? projectionMatrix * mv : vec4(2.0, 2.0, 2.0, 1.0);
          gl_PointSize = view * size * (0.28 + 0.34 * k + 0.16 * seed.w) * projectionMatrix[1][1] / -mv.z;
        }`,
      fragmentShader: `
        uniform sampler2D soft; uniform vec3 tint; varying float vA; varying float vS;
        void main() {
          float m = texture2D(soft, gl_PointCoord).a * vA;
          if (m < 0.01) discard;
          float lit = 0.62 + 0.38 * (1.0 - gl_PointCoord.y);
          gl_FragColor = vec4(tint * lit * (0.86 + 0.14 * vS), m * 0.9);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    });
    const p = new THREE.Points(geo, material);
    p.frustumCulled = false;
    p.renderOrder = 4;
    p.visible = false;
    p.onBeforeRender = (r) => { material.uniforms.view.value = r.getDrawingBufferSize(buf).y / 2; };
    root.add(p);
    return p;
  });
  let next = 0;
  return {
    root,
    puff(at, size = 1, tint = 0xe8eef6) {
      const p = list[next++ % pools], u = p.material.uniforms;
      u.origin.value.set(...at);
      u.size.value = size;
      u.tint.value.set(tint);
      u.t.value = 0;
      p.visible = true;
    },
    update(dt) {
      for (const p of list) if (p.visible) { p.material.uniforms.t.value += dt; if (p.material.uniforms.t.value > 0.9) p.visible = false; }
    },
  };
}
