// Poseidon's waves: a breaking crest with torn foam, spray thrown off the lip
// and a wash of foam left across the floor. Everything moves in the shaders.
import * as THREE from 'three';

const NOISE = `
float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float vnoise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
float fbm(vec2 p) { float a = 0.5, s = 0.0; for (int i = 0; i < 4; i++) { s += a * vnoise(p); p = p * 2.03 + 17.1; a *= 0.5; } return s; }
`;

// A breaking wave seen end-on, travelling toward +x, for a height of 1: the
// wash behind, up the back, over the crest, the lip falling forward, then the
// hollow under it and the foot.
const BACK = [[-2.7, 0.012], [-2.1, 0.015], [-1.55, 0.03], [-1.05, 0.1], [-0.68, 0.27], [-0.38, 0.52], [-0.14, 0.77], [0.1, 0.94], [0.34, 1.0], [0.56, 0.95], [0.72, 0.82], [0.8, 0.62]];
const FRONT = [[0.8, 0.62], [0.7, 0.75], [0.52, 0.84], [0.32, 0.81], [0.15, 0.66], [0.06, 0.44], [0.11, 0.22], [0.28, 0.07], [0.58, 0.012]];
const curve = (p) => new THREE.CatmullRomCurve3(p.map(([x, y]) => new THREE.Vector3(x, y, 0)), false, 'centripetal');

function waveGeometry(height, near, far, across) {
  const back = curve(BACK).getSpacedPoints(34), front = curve(FRONT).getSpacedPoints(22).slice(1);
  const line = [...back, ...front], rows = line.length;
  const pos = [], par = [], idx = [];
  for (let k = 0; k <= across; k++) {
    const u = k / across, z = far + (near - far) * u;
    const e = Math.abs(2 * u - 1);
    const tall = Math.max(0.02, 1 - Math.pow(e, 2.6)) * (0.93 + 0.07 * Math.sin(u * 19 + 1)) ;
    const lag = -0.55 * Math.pow(e, 2) + 0.09 * Math.sin(u * 11);
    line.forEach((p, r) => {
      const s = r < back.length ? r / (back.length - 1) : 1 + (r - back.length + 1) / front.length; // 0..1 up the back, 1..2 down the face
      pos.push((p.x * (0.45 + 0.55 * tall) + lag) * height, p.y * height * tall, z);
      par.push(s, u, tall);
      if (k && r) { const a = (k - 1) * rows + r - 1, b = k * rows + r - 1; idx.push(a, a + 1, b, b, a + 1, b + 1); }
    });
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('par', new THREE.Float32BufferAttribute(par, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  g.computeBoundingSphere();
  g.boundingSphere.radius *= 1.3;
  return g;
}

const waveMaterial = (height, gold = false) => new THREE.ShaderMaterial({
  side: THREE.DoubleSide, transparent: true,
  uniforms: { time: { value: 0 }, fade: { value: 1 }, height: { value: height } },
  vertexShader: `
    ${NOISE}
    attribute vec3 par; varying vec3 vPar; varying vec3 vN; varying vec3 vView; varying vec3 vLocal;
    uniform float time, height;
    void main() {
      vPar = par; vec3 p = position;
      float lip = smoothstep(0.55, 1.0, par.x) * (1.0 - smoothstep(1.0, 1.35, par.x));
      float n = vnoise(vec2(p.z * 2.6 / height, time * 3.0)) - 0.5;
      p += normal * (vnoise(vec2(p.z * 3.2 / height + 9.0, par.x * 5.0 - time * 2.4)) - 0.5) * 0.09 * height * smoothstep(0.15, 0.6, par.x);
      p.x += lip * n * 0.3 * height * par.z; p.y -= lip * n * 0.14 * height * par.z;
      p.y = max(p.y, 0.006 + 0.004 * par.x);
      vLocal = p / height;
      vec4 mv = modelViewMatrix * vec4(p, 1.0);
      vN = normalMatrix * normal; vView = -mv.xyz;
      gl_Position = projectionMatrix * mv;
    }`,
  fragmentShader: `
    ${NOISE}
    varying vec3 vPar; varying vec3 vN; varying vec3 vView; varying vec3 vLocal;
    uniform float time, fade;
    void main() {
      float s = vPar.x, z = vLocal.z, y = vLocal.y;
      bool face = s > 1.0;
      // Water streams up the face and over; the pattern is pulled out along it.
      vec2 flow = face ? vec2(z * 4.0, (2.0 - s) * 3.0 - time * 1.8) : vec2(z * 4.0, s * 5.5 - time * 1.1);
      float big = fbm(flow), fine = fbm(flow * vec2(3.1, 2.2) + 4.0);
      float veins = 1.0 - abs(2.0 * fbm(flow * vec2(1.3, 0.7) + 2.0) - 1.0);
      vec3 N = normalize(vN); if (!gl_FrontFacing) N = -N;
      vec3 V = normalize(vView);
      N = normalize(N + 0.5 * vec3(big - 0.5, fine - 0.5, 0.0));
      float fres = pow(1.0 - max(0.0, dot(N, V)), 3.0);
      vec3 col = mix(${gold ? 'vec3(0.06, 0.025, 0.0), vec3(0.34, 0.17, 0.015)' : 'vec3(0.004, 0.045, 0.06), vec3(0.012, 0.2, 0.22)'}, smoothstep(0.0, 0.55, y));
      // Light comes through where the wave is thin.
      float thin = smoothstep(0.5, 1.0, y / max(0.2, vPar.z)) * (face ? 1.0 : 0.75);
      col = mix(col, ${gold ? 'vec3(0.62, 0.38, 0.06)' : 'vec3(0.03, 0.31, 0.31)'}, thin * (0.5 + 0.6 * big));
      vec3 L = normalize(vec3(0.5, 0.8, 0.45));
      col *= 0.6 + 0.7 * max(0.0, dot(N, L));
      col += fres * vec3(0.16, 0.2, 0.21) + pow(max(0.0, dot(N, normalize(L + V))), 60.0) * vec3(0.9, 0.85, 0.7);
      // Foam: torn along the lip, in veins down the face and back, loose on the wash.
      float crest = smoothstep(0.68, 1.0, s) * (1.0 - smoothstep(1.06, 1.3, s));
      float foot = smoothstep(1.72, 1.98, s);
      float wash = 1.0 - smoothstep(0.12, 0.42, s);
      float f = smoothstep(0.5, 0.72, crest * 0.62 + (big - 0.5) * 1.3 + (fine - 0.5) * 0.9 + 0.12);
      f = max(f, smoothstep(0.9, 0.99, veins) * 0.5 * smoothstep(0.3, 0.5, s) * smoothstep(0.35, 0.65, fine));
      f = max(f, foot * smoothstep(0.42, 0.66, fine * 0.7 + big * 0.35 + foot * 0.1));
      f = max(f, wash * smoothstep(0.5, 0.64, big * 0.6 + fine * 0.5));
      col = mix(col, ${gold ? 'vec3(0.86, 0.72, 0.42)' : 'vec3(0.6, 0.7, 0.7)'} * (0.45 + 0.5 * max(0.0, dot(N, L)) + 0.35 * fine), clamp(f, 0.0, 1.0));
      float alpha = mix(0.86, 0.98, f);
      alpha = mix(alpha, f * 0.75, wash);                       // only foam is left on the floor
      alpha *= smoothstep(0.0, 0.14, s) * smoothstep(0.0, 0.05, vPar.y) * smoothstep(1.0, 0.95, vPar.y);
      // The lip is ragged.
      float edge = 1.0 - smoothstep(0.0, 0.14, abs(s - 1.0));
      if (edge > 0.02 && fine * 0.7 + vnoise(vec2(z * 14.0, time * 4.0)) * 0.55 < edge * 0.72) discard;
      alpha *= fade;
      if (alpha < 0.01) discard;
      gl_FragColor = vec4(col, alpha);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
});

function sprayGeometry(count) {
  const seed = [], pos = [];
  for (let i = 0; i < count; i++) { seed.push(Math.random(), Math.random(), Math.random(), Math.random()); pos.push(0, 0, 0); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('seed', new THREE.Float32BufferAttribute(seed, 4));
  return g;
}

const sprayMaterial = (height, near, far) => new THREE.ShaderMaterial({
  transparent: true, depthWrite: false,
  uniforms: { time: { value: 0 }, fade: { value: 1 }, height: { value: height }, near: { value: near }, far: { value: far }, view: { value: 500 } },
  vertexShader: `
    attribute vec4 seed; varying float vA; uniform float time, fade, height, near, far, view;
    void main() {
      float life = 0.35 + 0.45 * seed.y, age = fract(time / life + seed.x);
      float t = age * life, e = abs(2.0 * seed.z - 1.0), tall = max(0.02, 1.0 - pow(e, 2.6));
      bool foot = seed.w > 0.62;
      vec3 p, v;
      if (foot) { p = vec3(0.5 * tall, 0.03, 0.0); v = vec3(0.7 + seed.x, 0.8 + 1.6 * seed.y, seed.w - 0.8); }
      else { p = vec3(0.45 + 0.4 * seed.w, 0.98 - 0.3 * seed.w, 0.0) * vec3(1.0, tall, 1.0); v = vec3(-0.5 + 1.3 * seed.y, 0.2 + 1.5 * seed.w, seed.y - 0.5); }
      p.x += -0.55 * e * e;
      p = p * height + v * t * 1.5 * height; p.y -= 2.6 * height * t * t;
      p.z += mix(far, near, seed.z);
      vA = smoothstep(0.0, 0.12, age) * (1.0 - age) * fade * smoothstep(-0.05, 0.05, p.y) * step(e, 0.96);
      vec4 mv = modelViewMatrix * vec4(p, 1.0);
      gl_Position = projectionMatrix * mv;
      float r = (0.01 + 0.022 * seed.y * seed.y + age * 0.018) * (0.5 + 0.5 * height);
      gl_PointSize = view * r * projectionMatrix[1][1] / -mv.z;
    }`,
  fragmentShader: `
    varying float vA;
    void main() {
      float d = length(gl_PointCoord - 0.5) * 2.0;
      float a = smoothstep(1.0, 0.25, d) * vA * 0.85;
      if (a < 0.01) discard;
      gl_FragColor = vec4(vec3(0.8, 0.88, 0.87), a);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
});

const SIZES = {
  small: { height: 0.98, near: 0.72, far: -0.72, across: 30, drops: 240 },
  big: { height: 2.35, near: 1.3, far: -3.1, across: 56, drops: 700 },
};
const built = {};
function parts(name) {
  if (!built[name]) {
    const s = SIZES[name];
    built[name] = { geo: waveGeometry(s.height, s.near, s.far, s.across), spray: sprayGeometry(s.drops), s };
  }
  return built[name];
}

export function createWave(isBig, gold = false) {
  const { geo, spray, s } = parts(isBig ? 'big' : 'small');
  const root = new THREE.Group();
  const water = new THREE.Mesh(geo, waveMaterial(s.height, gold));
  const drops = new THREE.Points(spray, sprayMaterial(s.height, s.near, s.far));
  drops.frustumCulled = false;
  drops.renderOrder = 2;
  root.add(water, drops);
  const size = new THREE.Vector2();
  drops.onBeforeRender = (renderer) => { drops.material.uniforms.view.value = renderer.getDrawingBufferSize(size).y / 2; };
  return {
    root,
    /** at: metres; dir: 1 or -1; k: 0 flat to 1 full height. */
    update(at, dir, k, time) {
      root.position.set(...at);
      // Mirrored, not turned, so the far side of a wide wave stays far.
      root.scale.set((0.55 + 0.45 * k) * dir, Math.max(0.001, k) * (1 + Math.sin(time * 13) * 0.025), 1);
      for (const m of [water.material, drops.material]) { m.uniforms.time.value = time; m.uniforms.fade.value = Math.min(1, k * 1.4); }
    },
    dispose() { water.material.dispose(); drops.material.dispose(); },
  };
}

/** Draw one of each, so the shaders are ready before the first wave. */
export function warmWaves(renderer, scene, camera, gold = false) {
  for (const b of [false, true]) {
    const w = createWave(b, gold);
    scene.add(w.root);
    renderer.compile(scene, camera);
    scene.remove(w.root);
  }
}
