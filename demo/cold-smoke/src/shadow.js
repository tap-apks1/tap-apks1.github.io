// Sun / moon shadow map around the rider, drawn by three.js and read by our own shaders.
import * as THREE from '../vendor/three.module.min.js';
export function makeShadow(r, scene, U) {
  r.shadowMap.enabled = true; r.shadowMap.type = THREE.BasicShadowMap; const isMob = /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent); const l = new THREE.DirectionalLight(0xffffff, 1), S = 62, SZ = Math.min(isMob ? 2048 : 4096, r.capabilities.maxTextureSize || 2048); l.castShadow = true; l.shadow.mapSize.set(SZ, SZ); Object.assign(l.shadow.camera, { left: -S, right: S, top: S, bottom: -S, near: 1, far: 420 }); l.shadow.camera.updateProjectionMatrix(); l.shadow.bias = 0; scene.add(l, l.target); U.uShadowM.value = l.shadow.matrix;
  const t = new THREE.Vector3(), R = new THREE.Matrix4(), Ri = new THREE.Matrix4(), q = new THREE.Vector3();
  return { light: l, update(pos, fwd) { t.copy(pos).addScaledVector(fwd, 40); R.lookAt(U.uSun.value, q.set(0, 0, 0), new THREE.Vector3(0, 1, 0)); Ri.copy(R).invert(); const s = 2 * S / SZ; t.applyMatrix4(Ri); t.x = Math.round(t.x / s) * s; t.y = Math.round(t.y / s) * s; t.applyMatrix4(R); l.target.position.copy(t); l.position.copy(t).addScaledVector(U.uSun.value, 210); l.target.updateMatrixWorld(); l.updateMatrixWorld(); if (l.shadow.map) { U.uShadowT.value = l.shadow.map.texture; U.uShadowOn.value = 1; } } };
}
