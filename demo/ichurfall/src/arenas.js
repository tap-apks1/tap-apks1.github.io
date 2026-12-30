// The places to fight in. Each gives its light, its backdrop picture, its floor
// and what stands on it; arena.js does the rest.

import { asgard } from './arena-asgard.js';
import { huaguo } from './arena-huaguo.js';
import { oyo } from './arena-oyo.js';
import { tartarus } from './arena-tartarus.js';
import { nile } from './arena-nile.js';

// --- Olympus: a ruined colonnade above the valley at sunset ------------------
function colonnade({ THREE, smooth, noise, builder, at, lathe, shaft, baked }, map, look) {
  const b = builder();
  const ground = (p) => 0.42 + 0.58 * smooth(0, 1.1, p.y - 0.05);
  // Steps up to the colonnade. (Only what can be seen: tops and fronts.)
  const slab = (w, h, d, x, y, z, o = {}) => b.add(new THREE.BoxGeometry(w, h, d, Math.ceil(w / 1.2), 1, 1), at(x, y, z), { uvScale: 0.45, occ: (p) => 0.62 + 0.38 * smooth(y - h / 2 - 0.05, y + h / 2, p.y), ...o });
  slab(38, 0.2, 0.5, 0, 0.1, -3.95);
  slab(38, 0.2, 2.4, 0, 0.3, -5.3);
  // Columns.
  const list = [[-12.6, 4.5], [-9.7, 4.5], [-6.8, 4.5], [-3.9, 4.5], [-1.0, 1.55, 1], [1.9, 4.5], [4.8, 4.5], [7.7, 2.6, 1], [10.6, 4.5], [13.5, 4.5]];
  list.forEach(([x, h, broken], i) => {
    const s = shaft(h, 0.43, 0.36, broken, i * 7 + 2), z = -5.15;
    const tint = new THREE.Color().setScalar(0.94 + 0.12 * noise(i + 4));
    b.add(s.g, at(x, 0.62, z, 0, i), { keepUv: true, tint, occ: (p, k) => s.groove[k] * (0.55 + 0.45 * smooth(0.5, 1.6, p.y)) * (broken ? 1 : 1 - 0.4 * smooth(4.2, 5.2, p.y)) });
    b.add(lathe([[0.6, 0], [0.6, 0.1], [0.54, 0.12], [0.58, 0.16], [0.55, 0.2], [0.46, 0.22]]), at(x, 0.4, z), { tint, occ: () => 0.8 });
    if (!broken) {
      b.add(lathe([[0.36, 0], [0.385, 0.03], [0.37, 0.06], [0.45, 0.17], [0.53, 0.24], [0.53, 0.27]]), at(x, 0.62 + h, z), { tint, occ: () => 0.72 });
      slab(1.16, 0.16, 1.16, x, 0.97 + h, z, { tint, occ: () => 0.78 });
    }
  });
  // What is left of the beam over them, with its carved blocks.
  for (const [x0, x1] of [[-13.2, -3.3], [1.3, 5.4], [10.0, 14.2]]) {
    const w = x1 - x0, x = (x0 + x1) / 2, y = 5.55;
    slab(w, 0.46, 0.92, x, y, -5.15, { occ: (p) => 0.75 + 0.25 * smooth(y - 0.25, y + 0.2, p.y) });
    slab(w + 0.06, 0.07, 1.0, x, y + 0.26, -5.15);
    slab(w - 0.08, 0.5, 0.86, x, y + 0.54, -5.15, { occ: () => 0.8, tint: new THREE.Color(0.86, 0.84, 0.84) });
    for (let tx = x0 + 0.4; tx < x1 - 0.2; tx += 0.97) for (const o of [-0.16, 0, 0.16]) slab(0.115, 0.46, 0.06, tx + o, y + 0.53, -4.7, { occ: () => 0.95 });
    slab(w + 0.3, 0.14, 1.24, x, y + 0.86, -5.15, { occ: (p) => (p.y > y + 0.85 ? 1 : 0.6) });
    slab(w + 0.4, 0.1, 1.34, x, y + 0.98, -5.15);
  }
  // Fallen drums and blocks.
  const fallen = [[-1.9, 0.37, -4.35, 0.5, 0.95], [6.55, 0.36, -4.2, -0.35, 0.7], [8.9, 0.36, -4.3, 1.15, 1.1], [-8.2, 0.36, -4.3, 0.2, 0.6]];
  fallen.forEach(([x, y, z, r, len], i) => {
    const s = shaft(len, 0.37, 0.36, true, i * 13 + 31);
    b.add(s.g, at(x, y, z, Math.PI / 2, 0, r, 1, 1, 1), { keepUv: true, occ: (p, k) => s.groove[k] * ground(p) });
  });
  for (let i = 0; i < 16; i++) {
    const s = 0.1 + 0.26 * noise(i + 60) ** 2, x = -12 + 24 * noise(i + 70), z = -3.78 - 0.5 * noise(i + 80);
    const g = new THREE.DodecahedronGeometry(s, 0);
    b.add(g, at(x, s * 0.5 + (z < -3.7 && z > -4.2 ? 0.2 : 0.2), z, noise(i) * 6, noise(i + 5) * 6, 0, 1.2, 0.75, 1), { occ: ground });
  }
  return b.mesh(baked(map, look));
}

function tripods({ THREE, smooth, builder, at, lathe, baked }, fires) {
  const b = builder(), gold = new THREE.Color(0xb07a2e), dark = new THREE.Color(0x4a3420);
  for (const [x, , z] of fires) {
    b.add(lathe([[0.05, 0], [0.2, 0.03], [0.33, 0.13], [0.38, 0.24], [0.42, 0.26], [0.42, 0.31], [0.36, 0.3], [0.3, 0.24], [0, 0.2]]), at(x, 1.02, z), { tint: gold, fire: 0.16, occ: (p) => 0.4 + 0.55 * smooth(1.0, 1.35, p.y) });
    for (let i = 0; i < 3; i++) {
      const a = i * 2.094 + 0.5, cx = Math.cos(a), sz = Math.sin(a);
      b.add(new THREE.CylinderGeometry(0.028, 0.04, 1.12, 8), at(x + cx * 0.22, 0.55, z + sz * 0.22, sz * 0.14, 0, -cx * 0.14), { tint: dark, fire: 0.3, occ: (p) => 0.6 + 0.5 * smooth(0.2, 1.1, p.y) });
      b.add(new THREE.SphereGeometry(0.06, 8, 6), at(x + cx * 0.3, 0.05, z + sz * 0.3), { tint: gold, fire: 0.2, occ: () => 0.6 });
    }
    b.add(new THREE.TorusGeometry(0.2, 0.018, 6, 20), at(x, 0.42, z, Math.PI / 2), { tint: gold, fire: 0.2, occ: () => 0.7 });
  }
  return b.mesh(baked(null, { metal: 0.9, rough: 0.38, env: 1.2 }));
}


const OLYMPUS_FIRES = [[-5.4, 1.45, -3.35], [3.0, 1.45, -3.35], [8.6, 1.45, -3.35]];
const olympus = {
  id: 'olympus', name: 'Mount Olympus', place: 'The terrace below the summit', about: 'A ruined colonnade over the valley at sunset. On the summit behind, the palace of the gods burns gold.', backdrop: 'olympus', fires: OLYMPUS_FIRES,
  light: { backDir: [-0.8, 0.25, -0.55], sun: 0xffdfae, back: 0xff8a45, sky: 0x8f9cc4, ground: 0x6b5a4c, key: [0xffdfae, 2.5], rim: [0x9db8ff, 2.2], hemi: [0xc4cde2, 0x9a8c7a, 2.0] },
  floor: (load, pbr) => ({ map: load('floor', { fine: true }), border: load('meander', { fine: true }), pbr: { set: pbr('granite_tile_04'), repeat: 2, normal: 1.2 } }),
  post: { haze: 0xc99a7c, hazeAmount: 0.2, saturation: 1.05, contrast: 1.06, glow: 0.75 },
  build(kit, load) {
    const { noise, canvas, cloth, flames } = kit;
    const stone = colonnade(kit, load('marble'), { set: kit.pbr('marble_01'), repeat: 1.2, rough: 1, normal: 1.4, color: 0xd2bea6 }), metal = tripods(kit, OLYMPUS_FIRES);
    const banner = canvas(256, 512, (g) => {
      g.fillStyle = '#5c1220';
      g.fillRect(0, 0, 256, 512);
      for (let i = 0; i < 1400; i++) { g.fillStyle = `rgba(${noise(i) > 0.5 ? '150,40,50' : '20,0,8'},0.10)`; g.fillRect(noise(i + 3) * 256, noise(i + 9) * 512, 1, 6 + noise(i + 5) * 60); }
      g.strokeStyle = '#c9973f'; g.lineWidth = 9; g.strokeRect(16, -20, 224, 490);
      g.lineWidth = 3; g.strokeRect(30, -20, 196, 476);
      // A sun over a mountain.
      g.fillStyle = '#d2a14a';
      g.beginPath(); g.arc(128, 190, 34, 0, 7); g.fill();
      for (let i = 0; i < 16; i++) { g.save(); g.translate(128, 190); g.rotate((i / 16) * 6.283); g.beginPath(); g.moveTo(-5, -42); g.lineTo(0, i % 2 ? -62 : -74); g.lineTo(5, -42); g.fill(); g.restore(); }
      g.beginPath(); g.moveTo(52, 342); g.lineTo(104, 262); g.lineTo(122, 288); g.lineTo(148, 244); g.lineTo(206, 342); g.closePath(); g.fill();
    }, false);
    const flags = cloth(banner, 1.15, 2.7, [-8.25, -5.35, 3.35, 12.05].map((x) => [x, 5.3, -4.98]), (x, y) => (y < -2.4 ? -2.48 - 0.2 * noise(Math.round((x / 1.15 + 0.5) * 24) * 3.1) + (Math.abs(x - 0.19) < 0.13 ? 0.32 - Math.abs(x - 0.19) * 2 : 0) : undefined));
    stone.name = 'colonnade'; metal.name = 'bronze'; flags.root.name = 'banners';
    const fire = flames(OLYMPUS_FIRES.map(([x, , z]) => [x, 1.28, z]));
    fire.name = 'flames';
    return { solid: [metal, stone, flags.root], air: [fire], clocks: [flags.time] };
  },
};

export const ARENAS = [olympus, oyo, asgard, huaguo, nile, tartarus];
export const arenaById = (id) => ARENAS.find((a) => a.id === id) ?? ARENAS[0];
