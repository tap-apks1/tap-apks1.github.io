// Sango's fire: a breath, a burst, and flames that stay on the floor. Each is
// a cloud of glowing sprites moved entirely in the shader.
import * as THREE from 'three';
import { steel } from './weapon.js';

const BREATH = 0, BURST = 1, GROUND = 2, TRAIL = 3;
let puff = null;

// A soft, ragged blot: what one lick of flame looks like.
function puffTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d');
  const r = (i) => { const s = Math.sin(i * 91.7 + 3.1) * 43758.5453; return s - Math.floor(s); };
  g.scale(0.5, 0.5);
  for (let i = 0; i < 46; i++) {
    const a = r(i) * 6.28, d = Math.pow(r(i + 60), 0.8) * 36, s = 8 + r(i + 20) * 20;
    const x = 64 + Math.cos(a) * d, y = 64 + Math.sin(a) * d;
    const k = g.createRadialGradient(x, y, 0, x, y, s);
    k.addColorStop(0, 'rgba(255,255,255,0.16)');
    k.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = k;
    g.fillRect(0, 0, 128, 128);
  }
  return new THREE.CanvasTexture(c);
}

const clouds = new Map();
function cloud(count) {
  if (!clouds.has(count)) {
    const seed = [];
    for (let i = 0; i < count * 4; i++) seed.push(Math.random());
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(count * 3), 3));
    g.setAttribute('seed', new THREE.Float32BufferAttribute(seed, 4));
    clouds.set(count, g);
  }
  return clouds.get(count);
}

function flames(mode, count, size, green = false) {
  puff ??= puffTexture();
  const material = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: {
      puff: { value: puff }, time: { value: 0 }, start: { value: -99 }, stop: { value: -98 }, origin: { value: new THREE.Vector3() }, dir: { value: new THREE.Vector3(1, 0, 0) },
      mode: { value: mode }, size: { value: size }, view: { value: 500 }, wall: { value: 99 },
    },
    vertexShader: `
      attribute vec4 seed; varying float vK; varying float vA; varying vec2 vTurn;
      uniform float time, start, stop, size, view, wall; uniform vec3 origin, dir; uniform int mode;
      void main() {
        float life, born, t;
        if (mode == ${BURST}) { life = 0.35 + 0.35 * seed.y; born = start + 0.07 * seed.x; t = time - born; }
        else {
          life = mode == ${BREATH} ? 0.42 + 0.2 * seed.y : mode == ${GROUND} ? 0.45 + 0.4 * seed.y : 0.22 + 0.2 * seed.y;
          t = fract(time / life + seed.x) * life; born = time - t;
        }
        float k = t / life;
        bool live = t >= 0.0 && k <= 1.0 && born >= start && born <= stop;
        vec3 p = origin; float r = size;
        vec3 wob = vec3(sin(time * 9.0 + seed.x * 40.0), cos(time * 11.0 + seed.y * 40.0), sin(time * 10.0 + seed.z * 40.0));
        if (mode == ${BREATH}) {
          float go = 7.6 * (1.0 - 0.36 * k);
          float open = 0.1 + 1.25 * k;
          // Met by a body: the fire stops there and washes up and around it.
          float far = go * t, over = max(0.0, far - wall);
          p += dir * min(far, wall + 0.08 * seed.x) + vec3(0.0, (seed.z - 0.5) * open * 0.75, (seed.w - 0.5) * open) + wob * 0.05 * k;
          float a = seed.x * 6.283 + seed.z * 9.0;
          p += vec3(-dir.x * 0.12 * over, abs(sin(a)) * 0.42 * over, cos(a) * 0.45 * over);
          p.y += 0.9 * k * k;
          r *= 0.2 + 1.45 * k;
        } else if (mode == ${BURST}) {
          float a = seed.x * 6.283, e = seed.z * 1.5;
          vec3 d = vec3(cos(a) * cos(e), sin(e) * 1.1, sin(a) * cos(e));
          p += d * (1.0 - exp(-4.5 * k)) * (0.55 + 0.75 * seed.w);
          p.y += 0.5 * k * k;
          r *= 0.55 + 0.9 * sin(min(1.0, k * 1.4) * 1.57);
        } else if (mode == ${GROUND}) {
          float a = seed.x * 6.283, q = sqrt(seed.z);
          p += vec3(cos(a) * q * 0.62, 0.02 + (0.55 + 0.6 * seed.w) * k * (1.15 - 0.5 * q), sin(a) * q * 0.34) + wob * 0.05 * k;
          r *= (0.5 + 0.4 * seed.w) * (1.0 - 0.55 * k);
        } else {
          p += -dir * t * 2.2 + (seed.xyz - 0.5) * 0.12 + wob * 0.03;
          r *= 0.8 * (1.0 - 0.6 * k);
        }
        vK = k; vTurn = vec2(cos(seed.w * 6.28 + k * 1.5), sin(seed.w * 6.28 + k * 1.5));
        vA = live ? smoothstep(0.0, 0.1, k) * (1.0 - smoothstep(0.45, 1.0, k)) : 0.0;
        vec4 mv = viewMatrix * vec4(p, 1.0);
        gl_Position = live ? projectionMatrix * mv : vec4(2.0, 2.0, 2.0, 1.0);
        gl_PointSize = live ? view * r * projectionMatrix[1][1] / -mv.z : 0.0;
      }`,
    fragmentShader: `
      uniform sampler2D puff; varying float vK; varying float vA; varying vec2 vTurn;
      void main() {
        vec2 q = gl_PointCoord - 0.5; q = vec2(q.x * vTurn.x - q.y * vTurn.y, q.x * vTurn.y + q.y * vTurn.x) + 0.5;
        float m = texture2D(puff, q).a * vA;
        if (m < 0.012) discard;
        float heat = m * (1.25 - 0.85 * vK);
        vec3 col = mix(${green ? 'vec3(0.0, 0.07, 0.02), vec3(0.04, 0.34, 0.09)' : 'vec3(0.42, 0.035, 0.002), vec3(0.95, 0.24, 0.015)'}, smoothstep(0.05, 0.5, heat));
        col = mix(col, ${green ? 'vec3(0.3, 0.7, 0.22)' : 'vec3(1.0, 0.56, 0.12)'}, smoothstep(0.55, 1.05, heat));
        gl_FragColor = vec4(col, m * 0.48);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const points = new THREE.Points(cloud(count), material);
  points.frustumCulled = false;
  points.renderOrder = 4;
  points.visible = false;
  const buf = new THREE.Vector2();
  points.onBeforeRender = (renderer) => { material.uniforms.view.value = renderer.getDrawingBufferSize(buf).y / 2; };
  return points;
}

// The thunderstone: a polished axe-head of the kind said to fall with lightning.
function stone() {
  const g = new THREE.IcosahedronGeometry(0.085, 1);
  const P = g.attributes.position;
  for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i); P.setXYZ(i, x * 1.55, y * (0.85 - x * 2.2), z * (0.5 + x * 1.2)); }
  g.computeVertexNormals();
  return new THREE.Mesh(g, steel(0x8a3a1c));
}

/** Every fire one Sango needs, pooled. Add `root` to the stage once. */
export function createFire({ breaths = 1, bursts = 3, grounds = 2, trails = 2, green = false } = {}) {
  const root = new THREE.Group();
  let now = 0;
  const pool = (mode, count, size, n) => { const list = Array.from({ length: n }, () => flames(mode, count, size, green)); if (n) root.add(...list); let i = 0; return () => list[i++ % n]; };
  const breath = pool(BREATH, 150, 0.6, breaths), burst = pool(BURST, 56, 0.62, bursts), ground = pool(GROUND, 36, 0.46, grounds), trail = pool(TRAIL, 26, 0.24, trails);
  const all = () => root.children.filter((o) => o.isPoints);
  const light = (f, at, seconds, dir) => {
    const u = f.material.uniforms;
    u.origin.value.set(...at);
    if (dir) u.dir.value.set(...dir);
    u.start.value = now;
    u.stop.value = now + seconds;
    f.userData.until = now + seconds + 1;
    f.visible = true;
    return f;
  };
  return {
    root,
    breath: (at, dir, seconds) => light(breath(), at, seconds, dir),
    burst: (at) => light(burst(), at, 0.5),
    ground: (at, seconds) => light(ground(), at, seconds),
    /** A thrown thunderstone; move(at, dir) each frame, end() when it lands. */
    throwStone(at, dir, mesh = stone()) {
      mesh.castShadow = true;
      root.add(mesh);
      const tail = light(trail(), at, 9, dir);
      return {
        move(p, d) {
          mesh.position.set(...p);
          mesh.rotation.z -= 0.35 * Math.sign(d[0]);
          mesh.rotation.x += 0.12;
          tail.material.uniforms.origin.value.set(...p);
          tail.material.uniforms.dir.value.set(...d);
        },
        end() { root.remove(mesh); tail.material.uniforms.stop.value = now; tail.userData.until = now + 0.6; },
      };
    },
    update(dt) {
      now += dt;
      for (const f of all()) {
        f.material.uniforms.time.value = now;
        if (f.visible && now > f.userData.until) f.visible = false;
      }
    },
  };
}
