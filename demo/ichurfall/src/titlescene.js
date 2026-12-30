// Behind the title: a god faces Atlas, who carries the sky.
import { createFighter, updateFighter } from './fighter.js';
import { CHARACTERS, loadModels } from './characters.js';
import { createSky } from './sky.js';
import * as THREE from 'three';

const still = { down: () => false, pressed: () => false, axisX: () => 0, axisY: () => 0 };
const field = { depth: 220, minX: 0, maxX: 1920, depthEnabled: false };

export function createTitleScene(stage) {
  let open = false, cast = null, sky = null, god = 'zeus', time = 0, request = 0;
  const at = new THREE.Vector3();

  async function raise(id) {
    const mine = ++request;
    const specs = [CHARACTERS[id], CHARACTERS.atlas];
    const models = await loadModels(specs);
    await stage.ready;
    if (mine !== request || !open) return;
    clear();
    const [g, a] = specs.map((s) => createFighter(s, models.get(s)));
    Object.assign(g, { x: 590, z: 150, facing: 1, turn: Math.PI / 2, target: a });
    Object.assign(a, { x: 1372, z: 84, facing: -1, turn: -Math.PI / 2, target: g, carrying: true });
    sky = createSky(null);
    for (const f of [g, a]) { stage.add(f.body.root); for (let i = 0; i < 30; i++) updateFighter(f, still, 1 / 60, field); }
    stage.add(sky.root);
    cast = [g, a];
  }
  function clear() {
    if (cast) for (const f of cast) stage.remove(f.body.root);
    if (sky) stage.remove(sky.root);
    cast = sky = null;
  }

  return {
    get open() { return open; },
    enter(id = 'zeus') {
      if (open && god === id) return;
      open = true;
      god = id;
      raise(id);
    },
    leave() { open = false; request++; clear(); },
    update(dt) {
      if (!open) return;
      time += dt;
      if (cast) {
        for (const f of cast) { const { x, z } = f; updateFighter(f, still, dt, field); Object.assign(f, { x, z, vx: 0, y: 0 }); }
        const n = cast[1].body.joint('neck');
        sky.hold(at.set(n.x + 0.5, n.y + 0.52, n.z - 0.1), 0.6);
        sky.update(dt);
      }
      stage.titleFrame(dt, time);
    },
  };
}
