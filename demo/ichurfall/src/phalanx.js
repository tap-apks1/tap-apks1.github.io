// Athena's Phalanx: ranks of ghostly spears that break out of the floor, hold,
// and fade. One instanced mesh; each spear's timing lives in the shader.
import * as THREE from 'three';
import { spearParts } from './weapon.js';
import { toMetres } from './units.js';

const DEEP = 7, MAX = 160;

export function createPhalanx() {
  // All the spear's parts in one geometry.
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
  const born = new Float32Array(MAX).fill(-99);
  geo.setAttribute('born', new THREE.InstancedBufferAttribute(born, 1));
  const material = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { time: { value: 0 } },
    vertexShader: `
      attribute float born; uniform float time; varying vec3 vN; varying vec3 vV; varying float vA; varying float vY;
      void main() {
        float t = time - born;
        float rise = 1.0 - pow(1.0 - clamp(t / 0.13, 0.0, 1.0), 3.0);
        float over = 1.0 + 0.1 * sin(clamp(t / 0.3, 0.0, 1.0) * 3.14159);
        vec3 p = position; p.y = (p.y - 1.2) * 1.25 + rise * over * 2.05;   // up out of the floor
        p.xz *= 1.35;
        vA = step(0.0, t) * (1.0 - smoothstep(0.5, 0.95, t));
        vec4 world = modelMatrix * instanceMatrix * vec4(p, 1.0);
        vY = world.y;
        vec4 mv = viewMatrix * world;
        vN = normalize((viewMatrix * modelMatrix * instanceMatrix * vec4(normal, 0.0)).xyz);
        vV = normalize(-mv.xyz);
        gl_Position = projectionMatrix * mv;
        if (vA < 0.01) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
      }`,
    fragmentShader: `
      varying vec3 vN; varying vec3 vV; varying float vA; varying float vY;
      void main() {
        if (vY < 0.0) discard;
        float f = pow(1.0 - abs(dot(normalize(vN), normalize(vV))), 1.5);
        vec3 col = mix(vec3(0.05, 0.11, 0.3), vec3(0.75, 0.56, 0.24), f) * (0.45 + 0.75 * f);
        col += vec3(0.7, 0.45, 0.15) * smoothstep(0.3, 0.0, vY) * 0.5;        // light where it breaks the floor
        gl_FragColor = vec4(col, vA * (0.5 + 0.5 * f));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const mesh = new THREE.InstancedMesh(geo, material, MAX);
  mesh.frustumCulled = false;
  mesh.renderOrder = 3;
  let next = 0;
  const m = new THREE.Matrix4(), e = new THREE.Euler(), q = new THREE.Quaternion(), one = new THREE.Vector3(1, 1, 1), at = new THREE.Vector3();
  return {
    mesh,
    /** A rank across the field's depth at x (pixels), leaning toward dir. */
    rank(x, dir) {
      for (let k = 0; k < DEEP; k++) {
        const z = -70 + (k / (DEEP - 1)) * 330;
        at.set(...toMetres(x + (Math.random() - 0.5) * 90, 0, z));
        e.set((Math.random() - 0.5) * 0.2, Math.random() * 3, dir * -(0.28 + Math.random() * 0.16), 'ZXY');
        mesh.setMatrixAt(next, m.compose(at, q.setFromEuler(e), one));
        born[next] = material.uniforms.time.value + Math.random() * 0.05;
        next = (next + 1) % MAX;
      }
      mesh.instanceMatrix.needsUpdate = true;
      geo.attributes.born.needsUpdate = true;
    },
    update(dt) { material.uniforms.time.value += dt; },
  };
}
