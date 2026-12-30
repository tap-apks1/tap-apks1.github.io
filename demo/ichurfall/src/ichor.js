// Ichor: what gods and titans bleed. Drops fly off a wound, spatter the floor
// where they land, and a pool spreads under the fallen. All of it is drawn in
// two calls: one for the drops, one for the stains.
import * as THREE from 'three';

const DROPS = 260, SHEETS = 12, STAINS = 110, POOLS = 16, GRAVITY = 9.8, DRY = 16; // DRY: seconds before a stain has faded

export const ICHOR = {
  gold: { color: [0.62, 0.215, 0.004], glow: 0.1 },      // Greek gods and the Titans
  blood: { color: [0.165, 0.002, 0.004], glow: 0.0 },  // the gods of other lands
  earth: { color: [0.12, 0.014, 0.007], glow: 0.0 },   // born of the soil
  amber: { color: [0.50, 0.16, 0.012], glow: 0.05 },   // slow stone sap
  fire: { color: [0.8, 0.075, 0.003], glow: 0.35 },      // molten
};

/** Four shapes, two by two: three spatters and a pool. Red is how thick it lies. */
function shapes() {
  const N = 512, H = N / 2, c = document.createElement('canvas');
  c.width = c.height = N;
  const g = c.getContext('2d');
  let seed = 7;
  const r = () => { const s = Math.sin(seed++ * 127.1) * 43758.5453; return s - Math.floor(s); };
  const blob = (x, y, s) => { const k = g.createRadialGradient(x, y, 0, x, y, s); k.addColorStop(0, 'rgba(255,255,255,1)'); k.addColorStop(0.62, 'rgba(255,255,255,0.95)'); k.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = k; g.beginPath(); g.arc(x, y, s, 0, 7); g.fill(); };
  g.fillStyle = '#000';
  g.fillRect(0, 0, N, N);
  for (let i = 0; i < 4; i++) {
    const cx = (i % 2) * H + H / 2, cy = Math.floor(i / 2) * H + H / 2;
    g.save();
    g.beginPath(); g.rect(cx - H / 2, cy - H / 2, H, H); g.clip();
    if (i === 3) { // the pool: lobes run together
      for (let k = 0; k < 12; k++) { const a = r() * 6.28, d = r() * 34; blob(cx + Math.cos(a) * d, cy + Math.sin(a) * d, 24 + r() * 16); }
      for (let k = 0; k < 11; k++) { const a = (k / 11) * 6.28 + r() * 0.4, d = 42 + r() * 34, s = 12 + r() * 18; for (let q = 0.5; q <= 1; q += 0.1) blob(cx + Math.cos(a) * d * q, cy + Math.sin(a) * d * q, s); }
    } else {
      for (let k = 0; k < 14; k++) { const a = r() * 6.28, d = r() * 30; blob(cx + Math.cos(a) * d, cy + Math.sin(a) * d, 14 + r() * 18); }
      // Fingers thrown outward, each ending in a drop, and flecks beyond them.
      for (let k = 0; k < 10; k++) {
        const a = r() * 6.28, far = 40 + r() * r() * 58, s = 5 + r() * 7;
        for (let q = 0; q < 1; q += 0.12) blob(cx + Math.cos(a) * far * q, cy + Math.sin(a) * far * q, s * (1.15 - 0.7 * q));
        blob(cx + Math.cos(a) * far, cy + Math.sin(a) * far, s * 1.15);
      }
      for (let k = 0; k < 20; k++) { const a = r() * 6.28, d = 46 + r() * 66; blob(cx + Math.cos(a) * d, cy + Math.sin(a) * d, 1.6 + r() * 4); }
    }
    g.restore();
  }
  const t = new THREE.CanvasTexture(c);
  t.generateMipmaps = true;
  t.anisotropy = 2;
  return t;
}

let picture = null;

export function createIchor() {
  picture ??= shapes();
  const root = new THREE.Group();
  const sun = new THREE.Vector3(-0.4, 0.75, 0.55).normalize();

  // --- Drops.
  const dropGeo = new THREE.IcosahedronGeometry(1, 1);
  const dropInk = new THREE.InstancedBufferAttribute(new Float32Array(DROPS * 4), 4);
  dropGeo.setAttribute('ink', dropInk);
  const wet = 'vec3 sheen(vec3 n, vec3 v, vec3 c, float glow) { float l = clamp(dot(n, SUN) * 0.5 + 0.5, 0.0, 1.0); vec3 h = normalize(SUN + v); return c * (0.28 + 0.95 * l * l + glow) + vec3(1.0, 0.95, 0.86) * pow(max(dot(n, h), 0.0), 46.0) * 0.5; }'.replaceAll('SUN', `vec3(${sun.toArray().map((x) => x.toFixed(4)).join(',')})`);
  const drops = new THREE.InstancedMesh(dropGeo, new THREE.ShaderMaterial({
    vertexShader: 'attribute vec4 ink; varying vec4 vInk; varying vec3 vN; varying vec3 vW; void main() { vInk = ink; vec4 w = modelMatrix * instanceMatrix * vec4(position, 1.0); vW = w.xyz; vN = normalize(mat3(instanceMatrix) * normal); gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: `varying vec4 vInk; varying vec3 vN; varying vec3 vW; ${wet}
      void main() { gl_FragColor = vec4(sheen(normalize(vN), normalize(cameraPosition - vW), vInk.rgb, vInk.a), 1.0);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      }`,
  }), DROPS);
  drops.frustumCulled = false;
  const bits = Array.from({ length: DROPS }, () => ({ on: false, p: new THREE.Vector3(), v: new THREE.Vector3(), s: 0, kind: null }));

  // --- Stains on the floor.
  const flat = new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2);
  const ink = new THREE.InstancedBufferAttribute(new Float32Array(STAINS * 4), 4);  // colour, glow
  const look = new THREE.InstancedBufferAttribute(new Float32Array(STAINS * 2), 2); // which shape, how strong
  flat.setAttribute('ink', ink);
  flat.setAttribute('look', look);
  const stains = new THREE.InstancedMesh(flat, new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4,
    uniforms: { map: { value: picture } },
    vertexShader: `
      attribute vec4 ink; attribute vec2 look; varying vec4 vInk; varying vec2 vUv; varying float vA; varying vec3 vW; varying vec2 vX;
      void main() {
        vInk = ink; vA = look.y;
        vUv = (uv * 0.97 + 0.015 + vec2(mod(look.x, 2.0), 1.0 - floor(look.x / 2.0))) * 0.5;
        vec4 w = modelMatrix * instanceMatrix * vec4(position, 1.0); vW = w.xyz;
        vX = normalize((instanceMatrix * vec4(1.0, 0.0, 0.0, 0.0)).xz);
        gl_Position = look.y > 0.0 ? projectionMatrix * viewMatrix * w : vec4(2.0, 2.0, 2.0, 1.0);
      }`,
    fragmentShader: `
      uniform sampler2D map; varying vec4 vInk; varying vec2 vUv; varying float vA; varying vec3 vW; varying vec2 vX; ${wet}
      void main() {
        float h = texture2D(map, vUv).r;
        float a = smoothstep(0.28, 0.5, h) * vA;
        if (a < 0.02) discard;
        // Wet: the edge of it stands up and catches the light.
        float dx = texture2D(map, vUv + vec2(0.005, 0.0)).r - h, dy = texture2D(map, vUv + vec2(0.0, 0.005)).r - h;
        vec2 d = vec2(dx, -dy), t = vec2(vX.x * d.x - vX.y * d.y, vX.y * d.x + vX.x * d.y);
        vec3 n = normalize(vec3(-t.x * 2.2, 1.0, -t.y * 2.2));
        vec3 c = vInk.rgb * mix(0.42, 1.0, smoothstep(0.32, 0.95, h));
        gl_FragColor = vec4(sheen(n, normalize(cameraPosition - vW), c, vInk.a * 0.6), a);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  }), STAINS);
  stains.frustumCulled = false;
  stains.renderOrder = 1;
  const marks = Array.from({ length: STAINS }, () => ({ on: false }));
  // --- The splash itself: a sheet of it, thrown out and torn apart in a moment.
  const card = new THREE.PlaneGeometry(2, 2);
  const sheetInk = new THREE.InstancedBufferAttribute(new Float32Array(SHEETS * 4), 4), sheetLook = new THREE.InstancedBufferAttribute(new Float32Array(SHEETS * 2), 2);
  card.setAttribute('ink', sheetInk);
  card.setAttribute('look', sheetLook);
  const sheets = new THREE.InstancedMesh(card, new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide,
    uniforms: { map: { value: picture } },
    vertexShader: `
      attribute vec4 ink; attribute vec2 look; varying vec4 vInk; varying vec2 vUv; varying float vT; varying vec3 vW; varying vec2 vX;
      void main() {
        vInk = ink; vT = look.y;
        vUv = (uv * 0.97 + 0.015 + vec2(mod(look.x, 2.0), 1.0 - floor(look.x / 2.0))) * 0.5;
        vec4 w = modelMatrix * instanceMatrix * vec4(position, 1.0); vW = w.xyz;
        vX = normalize((instanceMatrix * vec4(1.0, 0.0, 0.0, 0.0)).xy);
        gl_Position = projectionMatrix * viewMatrix * w;
      }`,
    fragmentShader: `
      uniform sampler2D map; varying vec4 vInk; varying vec2 vUv; varying float vT; varying vec3 vW; varying vec2 vX; ${wet}
      void main() {
        float h = texture2D(map, vUv).r;
        float cut = mix(0.3, 0.97, vT); // it tears from the thin parts in
        float a = smoothstep(cut, cut + 0.12, h);
        if (a < 0.03) discard;
        float dx = texture2D(map, vUv + vec2(0.008, 0.0)).r - h, dy = texture2D(map, vUv + vec2(0.0, 0.008)).r - h;
        vec2 t = vec2(vX.x * dx - vX.y * dy, vX.y * dx + vX.x * dy);
        gl_FragColor = vec4(sheen(normalize(vec3(-t * 2.6, 1.0)), normalize(cameraPosition - vW), vInk.rgb * mix(0.45, 1.05, smoothstep(cut, 1.0, h)), vInk.a), a);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  }), SHEETS);
  sheets.frustumCulled = false;
  sheets.renderOrder = 3;
  sheets.visible = false;
  const sheetList = Array.from({ length: SHEETS }, () => ({ on: false }));
  let nextSheet = 0;
  root.add(stains, drops, sheets);

  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), s = new THREE.Vector3(), p = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), n = new THREE.Vector3();
  const HIDE = new THREE.Matrix4().makeScale(0, 0, 0);
  for (let i = 0; i < DROPS; i++) drops.setMatrixAt(i, HIDE);
  for (let i = 0; i < STAINS; i++) stains.setMatrixAt(i, HIDE);
  for (let i = 0; i < SHEETS; i++) sheets.setMatrixAt(i, HIDE);
  let nextDrop = 0, nextMark = POOLS, nextPool = 0, flying = false, wetMarks = false;
  const rnd = (a, b) => a + Math.random() * (b - a);

  function mark(x, z, kind, size, { shape = Math.floor(Math.random() * 3), yaw = Math.random() * 6.28, stretch = 1, grow = 0.07, pool = false } = {}) {
    const i = pool ? nextPool++ % POOLS : POOLS + (nextMark++ % (STAINS - POOLS));
    const k = ICHOR[kind];
    Object.assign(marks[i], { on: true, t: 0, x, z, size, yaw, stretch, grow, last: pool ? DRY * 1.4 : DRY * rnd(0.8, 1.2) });
    ink.setXYZW(i, k.color[0], k.color[1], k.color[2], k.glow);
    ink.needsUpdate = true;
    look.setXY(i, shape, 0.001);
    wetMarks = true;
  }

  return {
    root,
    /**
     * A wound: at (metres), thrown along dir (-1 or 1), as bad as `power` (0 to 1).
     * kind is a name in ICHOR; on the floor already, it only spreads.
     */
    splash(at, dir, kind, power) {
      const count = Math.round(14 + 46 * power), k = ICHOR[kind];
      for (let i = 0; i < count; i++) {
        const j = nextDrop++ % DROPS, b = bits[j];
        const side = Math.random() < 0.8 ? 1 : -0.6; // most goes with the blow, some comes back
        b.on = true;
        b.kind = kind;
        b.p.set(at[0] + rnd(-0.06, 0.06), Math.max(0.12, at[1] + rnd(-0.08, 0.08)), at[2] + rnd(-0.02, 0.14));
        b.v.set(dir * side * rnd(0.5, 2.0 + 3.2 * power), rnd(0.2, 2.4 + 2.0 * power), rnd(-0.8, 1.2));
        const gob = Math.random();
        b.s = (gob < 0.6 ? rnd(0.005, 0.009) : gob < 0.92 ? rnd(0.009, 0.016) : rnd(0.018, 0.028)) * (0.9 + 0.4 * power);
        dropInk.setXYZW(j, k.color[0], k.color[1], k.color[2], k.glow);
      }
      for (let i = 0; i < (power > 0.4 ? 2 : 1); i++) {
        const j = nextSheet++ % SHEETS;
        Object.assign(sheetList[j], { on: true, t: 0, x: at[0] + dir * 0.06, y: at[1] + 0.02, z: at[2] + 0.12 + i * 0.02, dir, size: (0.22 + 0.36 * power) * (i ? 0.7 : 1), tilt: rnd(-0.1, 0.55) + i * 0.5 });
        sheetInk.setXYZW(j, k.color[0], k.color[1], k.color[2], k.glow);
        sheetLook.setXY(j, Math.floor(Math.random() * 3), 0);
      }
      sheetInk.needsUpdate = true;
      sheets.visible = true;
      dropInk.needsUpdate = true;
      flying = drops.visible = true;
    },
    /** A pool that spreads under the fallen. */
    pool(x, z, kind, size) {
      mark(x, Math.max(-1.35, Math.min(1.5, z)), kind, size, { shape: 3, grow: 2.2, pool: true });
      for (let i = 0; i < 3; i++) mark(x + rnd(-0.7, 0.7) * size, Math.max(-1.35, Math.min(1.5, z + rnd(-0.4, 0.4) * size)), kind, size * rnd(0.3, 0.5), { grow: 0.2 });
    },
    clear() { for (const b of bits) b.on = false; for (const k of marks) k.on = false; },
    update(dt) {
      if (flying) {
        flying = false;
        for (let i = 0; i < DROPS; i++) {
          const b = bits[i];
          if (!b.on) continue;
          b.v.y -= GRAVITY * dt;
          b.p.addScaledVector(b.v, dt);
          if (b.p.y < 0.02) {
            b.on = false;
            drops.setMatrixAt(i, HIDE);
            const run = Math.hypot(b.v.x, b.v.z);
            if (b.s > 0.0085 && b.p.z > -1.4 && b.p.z < 1.7) mark(b.p.x, b.p.z, b.kind, b.s * rnd(5, 9), { yaw: Math.atan2(-b.v.z, b.v.x), stretch: 1 + Math.min(0.9, run * 0.16) });
            continue;
          }
          flying = true;
          // Drawn out along the way it flies.
          const speed = b.v.length();
          n.copy(b.v).divideScalar(Math.max(speed, 1e-4));
          m.compose(b.p, q.setFromUnitVectors(up, n), s.set(b.s, b.s * (1 + Math.min(2.6, speed * 0.42)), b.s));
          drops.setMatrixAt(i, m);
        }
        drops.instanceMatrix.needsUpdate = true;
        drops.visible = flying;
      }
      if (sheets.visible) {
        let any = false;
        for (let i = 0; i < SHEETS; i++) {
          const k = sheetList[i];
          if (!k.on) continue;
          k.t += dt;
          const a = k.t / 0.3;
          if (a >= 1) { k.on = false; sheets.setMatrixAt(i, HIDE); continue; }
          any = true;
          const out = 1 - (1 - a) ** 3, z = k.size * (0.35 + 0.75 * out);
          sheetLook.setY(i, a * a);
          p.set(k.x + k.dir * k.size * 0.8 * out, k.y + k.size * 0.35 * out - 0.5 * GRAVITY * k.t * k.t * 0.6, k.z);
          sheets.setMatrixAt(i, m.compose(p, q.setFromEuler(e.set(0, 0, k.dir > 0 ? k.tilt : Math.PI - k.tilt)), s.set(z * (1 + 0.5 * out), z * 0.72, 1)));
        }
        sheets.instanceMatrix.needsUpdate = sheetLook.needsUpdate = true;
        sheets.visible = any;
      }
      if (wetMarks) {
        wetMarks = false;
        for (let i = 0; i < STAINS; i++) {
          const k = marks[i];
          if (!k.on) continue;
          wetMarks = true;
          k.t += dt;
          const open = 1 - Math.exp(-3.2 * k.t / k.grow), fade = 1 - THREE.MathUtils.smoothstep(k.t, k.last * 0.6, k.last);
          if (fade <= 0) { k.on = false; stains.setMatrixAt(i, HIDE); look.setY(i, 0); continue; }
          look.setY(i, 0.92 * fade);
          if (k.t - dt < k.grow * 2.5) { // still spreading
            const z = k.size * (0.35 + 0.65 * open);
            stains.setMatrixAt(i, m.compose(p.set(k.x, 0.004 + i * 0.00006, k.z), q.setFromEuler(e.set(0, k.yaw, 0)), s.set(z * k.stretch, 1, z)));
            stains.instanceMatrix.needsUpdate = true;
          }
        }
        look.needsUpdate = true;
      }
      stains.visible = wetMarks;
    },
  };
}
