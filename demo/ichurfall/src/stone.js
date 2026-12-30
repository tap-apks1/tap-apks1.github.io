// Medusa's gaze turns a body to stone: every mesh on it wears grey rock until it
// wears off. Kronos's Hour only fades them toward old gold.
import * as THREE from 'three';

let rock = null;
/** Also called as a battle starts, so the picture is there before the first gaze. */
export function rockMaterial() {
  if (!rock) {
    const tex = new THREE.TextureLoader().load('assets/stone.webp');
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(3, 3);
    rock = new THREE.MeshLambertMaterial({ color: 0xe6e0d4, map: tex, emissive: 0x8a8478, emissiveMap: tex });
  }
  return rock;
}

/** look: 'stone', 'still' (time stopped) or null to give the body back. */
export function setStill(roots, look) {
  for (const root of roots) root?.traverse((o) => {
    if (!o.isMesh) return;
    const was = o.userData.flesh;
    if (look === 'stone') {
      if (!was) { o.userData.flesh = o.material; o.material = rockMaterial(); }
    } else {
      if (was) { o.material = was; o.userData.flesh = null; }
      const m = o.material;
      if (!m.color) return;
      if (!m.userData.colour) m.userData.colour = m.color.clone();
      m.color.copy(m.userData.colour);
      if (look === 'still') m.color.multiply(SEPIA);
    }
  });
}
const SEPIA = new THREE.Color(0.95, 0.74, 0.42);
