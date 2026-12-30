// The god on show in the selection screen: standing on a dais on the terrace,
// turning as you drag, with a flourish when chosen.
import { createFighter, updateFighter } from './fighter.js';
import { CHARACTERS, loadModels } from './characters.js';
import { createDais } from './arena.js';
import { arenaById } from './arenas.js';
import * as THREE from 'three';

const still = { down: () => false, pressed: () => false, axisX: () => 0, axisY: () => 0 };
const field = { depth: 220, minX: 0, maxX: 1920, depthEnabled: false };
const FRONT = 0.28; // radians from facing the viewer: shows the stance off

export function createShowcase(stage) {
  let f = null, id = null, wanted = null, yaw = FRONT, want = FRONT, dais = null, open = false, flourishAt = 0, time = 0, request = 0, tall = 1;

  // A ring of light stands behind the fighter, its bright arcs turning.
  const halo = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 4.4), new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { t: { value: 0 }, k: { value: 0 } },
    vertexShader: 'varying vec2 vP; void main() { vP = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `
      varying vec2 vP; uniform float t, k;
      float arc(float a, float at, float w) { float d = abs(mod(a - at + 3.14159, 6.28318) - 3.14159); return smoothstep(w, w * 0.55, d); }
      void main() {
        float d = length(vP), a = atan(vP.y, vP.x);
        float line = exp(-pow((d - 0.98) * 120.0, 2.0)), soft = exp(-pow((d - 0.98) * 15.0, 2.0));
        float dash = smoothstep(0.42, 0.5, abs(fract(a * 11.4592 + t * 0.35) - 0.5) * 1.15);
        float bright = arc(a, t * 0.25, 0.75) + arc(a, t * 0.25 + 2.6, 0.4) + arc(a, t * 0.25 + 4.2, 0.28);
        float inner = exp(-pow((d - 0.72) * 160.0, 2.0)) * 0.3;
        float rays = pow(max(0.0, sin(a * 3.0 + 0.6 + sin(t * 0.3) * 0.2)), 14.0) * smoothstep(1.0, 1.1, d) * smoothstep(2.1, 1.0, d) * 0.1;
        float glow = exp(-d * d * 1.9) * 0.05;
        vec3 c = vec3(1.0, 0.78, 0.42) * (line * (0.28 + bright * 1.3) * (0.45 + 0.55 * dash) + inner) + vec3(1.0, 0.42, 0.1) * (soft * (0.07 + 0.2 * bright) + rays + glow);
        gl_FragColor = vec4(c * k, 1.0);
        #include <colorspace_fragment>
      }`,
  }));
  halo.position.set(0, 1.28, -0.75);
  halo.renderOrder = 3;
  halo.visible = false;
  stage.scene.add(halo);

  // The dais is cut from the arena's own stone.
  let cut = null;
  function setDais() {
    const spec = arenaById(stage.arena);
    if (cut !== spec.id) {
      if (dais) { stage.scene.remove(dais); dais.traverse((o) => { o.geometry?.dispose(); o.material?.map?.dispose(); o.material?.dispose(); }); }
      dais = createDais(spec.dais);
      stage.scene.add(dais);
      cut = spec.id;
    }
    dais.visible = open;
  }
  stage.onArena = () => { if (open) setDais(); };
  function clear() {
    if (f) stage.remove(f.body.root);
    f = null;
  }
  async function show(next) {
    wanted = next;
    if (id === next && f) return;
    id = next;
    const mine = ++request;
    const spec = CHARACTERS[next];
    const models = await loadModels([spec]);
    if (mine !== request || !open) return; // another god was picked meanwhile
    clear();
    f = createFighter(spec, models.get(spec));
    tall = spec.heightScale ?? 1;
    stage.tall = tall;
    halo.position.y = 1.28 * tall;
    halo.scale.setScalar(tall);
    Object.assign(f, { x: 960, z: 110, y: 0, lift: 0.11 });
    yaw = FRONT + 0.9;
    want = FRONT;
    f.yaw = f.turn = yaw;
    stage.add(f.body.root);
    flourishAt = time + 0.35;
    for (let i = 0; i < 24; i++) updateFighter(f, still, 1 / 60, field); // cloth settles before it is seen
  }

  return {
    get open() { return open; },
    get god() { return id; },
    async enter(next) {
      open = true;
      wanted = next;
      await stage.ready;
      if (!open) return;
      setDais();
      if (id !== wanted || !f) { id = null; show(wanted); } // another may have been picked meanwhile
    },
    show,
    leave() { open = false; request++; clear(); id = null; if (dais) dais.visible = false; halo.visible = false; stage.tall = 1; },
    /** Turn the god by some radians (a drag, or the arrows). */
    turn(by) { want += by; },
    front() { want = FRONT + Math.round((want - FRONT) / (Math.PI * 2)) * Math.PI * 2; },
    flourish() { if (f && f.state === 'move') flourishAt = time; },
    update(dt) {
      if (!open) return;
      time += dt;
      halo.visible = true;
      halo.material.uniforms.t.value = time;
      halo.material.uniforms.k.value += ((f ? 1 : 0.35) - halo.material.uniforms.k.value) * Math.min(1, dt * 5);
      if (f) {
        yaw += (want - yaw) * (1 - Math.exp(-9 * dt));
        f.yaw = yaw;
        if (flourishAt && time >= flourishAt && f.state === 'move') {
          // Each god's own summoning pose, with nothing summoned.
          flourishAt = 0;
          Object.assign(f, { state: 'attack', move: 'ultimate', t: 0, released: true, hits: new Set() });
        }
        updateFighter(f, still, dt, field);
        f.x = 960; f.vx = 0; f.y = 0;
      }
      stage.showFrame(dt);
    },
  };
}
