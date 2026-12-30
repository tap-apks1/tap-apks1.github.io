// Asgard: the gate court on the frozen fjord, under the northern lights.
// Backdrop: tools/paint_asgard.py. Floor, border and carved oak: tools/paint_grounds.py.

const FIRES = [[-6.1, 1.5, -3.35], [-0.2, 1.5, -3.55], [5.6, 1.5, -3.35]];
const RUNES = [
  [[0, 0, 0, 1], [0, 1, 0.5, 0.75], [0, 0.6, 0.5, 0.35]],
  [[0, 0, 0, 1], [0, 1, 0.5, 0.7], [0.5, 0.7, 0.5, 0]],
  [[0.25, 0, 0.25, 1], [0.25, 1, 0, 0.7], [0.25, 1, 0.5, 0.7]],
  [[0, 0, 0, 1], [0, 0.95, 0.45, 0.7], [0.45, 0.7, 0, 0.5], [0, 0.5, 0.5, 0]],
  [[0, 0, 0.5, 1], [0, 1, 0.5, 0]],
];
const DRAGON = [[0, -0.12], [0.5, -0.14], [0.86, 0.06], [1.0, 0.36], [1.02, 0.58], [1.3, 0.56], [1.56, 0.44], [1.6, 0.52], [1.34, 0.7], [1.62, 0.72], [1.58, 0.84], [1.32, 0.9], [1.16, 1.02], [1.06, 1.2], [1.0, 1.0], [0.84, 0.98], [0.86, 1.14], [0.72, 0.92], [0.62, 0.62], [0.5, 0.36], [0.3, 0.2], [0, 0.16]];

function court({ THREE, builder, at, lathe, baked, smooth, noise, pbr }, wood, stone) {
  const oak = builder(), rock = builder(), bare = builder();
  const C = (...v) => new THREE.Color(...v);
  const snow = C(1.5, 1.66, 1.9), ice = C(1.1, 1.12, 1.16), gold = C(0xc08a30), iron = C(0x2a2d33);
  const slab = (w, h, d, x, y, z, o = {}, rot = [0, 0, 0]) => rock.add(new THREE.BoxGeometry(w, h, d, Math.ceil(w / 1.2), 1, 1), at(x, y, z, ...rot), { uvScale: 0.32, occ: (p) => 0.55 + 0.45 * smooth(y - h / 2 - 0.05, y + h / 2, p.y), ...o });
  // A lump of snow along the top of something.
  const cap = (w, d, x, y, z, t = 0.1) => {
    const g = new THREE.BoxGeometry(w, t, d, Math.max(2, Math.ceil(w * 2.2)), 1, 3), P = g.attributes.position;
    for (let i = 0; i < P.count; i++) {
      const px = P.getX(i), pz = P.getZ(i), k = noise(Math.round((px + x) * 9) + Math.round((pz + z) * 31));
      const end = Math.min(1, (w / 2 - Math.abs(px)) * 5) * Math.min(1, (d / 2 - Math.abs(pz)) * 6 + 0.25);
      const rim = Math.abs(pz) > d / 2 - 0.02;
      P.setY(i, P.getY(i) > 0 ? t * (0.15 + 0.85 * end) * (0.7 + 0.5 * k) : rim ? -0.06 * k : 0);
      if (rim) P.setZ(i, pz * 1.02);
    }
    g.computeVertexNormals();
    bare.add(g, at(x, y, z), { tint: snow, fire: 0.7, occ: () => 0.92 });
  };
  // Two steps and a low wall of rough blocks.
  slab(38, 0.2, 0.5, 0, 0.1, -3.95);
  slab(38, 0.2, 2.6, 0, 0.3, -5.4);
  for (let i = 0; i < 9; i++) cap(2.2 + 1.8 * noise(i + 3), 0.4, -15 + i * 3.9 + noise(i) * 1.5, 0.2, -3.98, 0.07);
  for (let i = 0; i < 30; i++) {
    const w = 0.85 + 0.5 * noise(i + 11), x = -18 + i * 1.22, h = 0.62 + 0.22 * noise(i + 30);
    slab(w + 0.36, h, 0.62, x, 0.4 + h / 2, -6.2 + 0.08 * noise(i), { tint: ice.clone().multiplyScalar(0.8 + 0.35 * noise(i + 50)) }, [0, (noise(i + 70) - 0.5) * 0.08, 0]);
    cap(w + 0.34, 0.6, x, 0.4 + h, -6.2, 0.15);
  }
  const post = (x, h) => {
    const g = new THREE.BoxGeometry(0.62, h, 0.62, 1, 10, 1), U = g.attributes.uv, P = g.attributes.position;
    for (let i = 0; i < P.count; i++) {
      U.setY(i, (P.getY(i) + h / 2) / 1.24);
      const k = 1 - 0.14 * ((P.getY(i) + h / 2) / h);
      P.setX(i, P.getX(i) * k);
      P.setZ(i, P.getZ(i) * k);
    }
    oak.add(g, at(x, 0.4 + h / 2, -5.1), { keepUv: true, occ: (p) => 0.5 + 0.5 * smooth(0.4, 1.8, p.y) });
    slab(0.98, 0.34, 0.98, x, 0.56, -5.1, { tint: ice });
    cap(0.9, 0.5, x, 0.73, -4.86, 0.06);
    for (const y of [1.15, h * 0.62, h + 0.1]) bare.add(new THREE.BoxGeometry(0.66 - y * 0.012, 0.11, 0.66 - y * 0.012), at(x, 0.4 + y * 0.94, -5.1), { tint: gold, fire: 0.4, occ: () => 0.85 });
  };
  // A dragon's head and neck, cut from a thick board.
  const dragon = (x, y, z, dir, s = 1) => {
    const sh = new THREE.Shape();
    DRAGON.forEach(([a, b], i) => sh[i ? 'lineTo' : 'moveTo'](a, b));
    const g = new THREE.ExtrudeGeometry(sh, { depth: 0.2, bevelEnabled: true, bevelSize: 0.035, bevelThickness: 0.05, bevelSegments: 1, curveSegments: 1 });
    g.translate(0, 0, -0.1);
    if (dir < 0) { // mirrored, so the faces are turned round again
      const P = g.attributes.position, N = g.attributes.normal, U = g.attributes.uv;
      for (let i = 0; i < P.count; i++) { P.setX(i, -P.getX(i)); N.setX(i, -N.getX(i)); }
      for (let i = 0; i < P.count; i += 3) for (const A of [P, N, U]) { const n = A.itemSize, o = A.array; for (let k = 0; k < n; k++) { const t = o[(i + 1) * n + k]; o[(i + 1) * n + k] = o[(i + 2) * n + k]; o[(i + 2) * n + k] = t; } }
    }
    oak.add(g, at(x, y, z, 0, 0, 0, s, s, s), { uvScale: 0.8, tint: C(1.15, 1.05, 0.95), occ: () => 0.9 });
    bare.add(new THREE.SphereGeometry(0.05 * s, 8, 6), at(x + dir * 1.13 * s, y + 0.83 * s, z + 0.15 * s), { tint: C(0xffc860), occ: () => 2.4 });
  };
  const gate = (x0, x1, h) => {
    post(x0, h);
    post(x1, h);
    const w = x1 - x0 + 0.9, x = (x0 + x1) / 2, y = 0.4 + h + 0.2;
    const g = new THREE.BoxGeometry(w, 0.44, 0.5, Math.ceil(w), 1, 1), U = g.attributes.uv, P = g.attributes.position;
    for (let i = 0; i < P.count; i++) U.setXY(i, P.getY(i) > 0 ? 0.95 : 0.05, (P.getX(i) + x) / 1.24);
    oak.add(g, at(x, y, -5.1), { keepUv: true, occ: () => 0.9 });
    cap(w, 0.5, x, y + 0.22, -5.1, 0.14);
    dragon(x0 - 0.42, y - 0.06, -5.1, -1, 0.82);
    dragon(x1 + 0.42, y - 0.06, -5.1, 1, 0.82);
    // Round shields hung beneath.
    const n = Math.round((x1 - x0) / 1.5);
    for (let i = 0; i < n; i++) {
      const sx = x0 + ((x1 - x0) * (i + 0.5)) / n, sy = y - 0.72 - 0.06 * noise(i + x0);
      const face = (pts, seg, o) => bare.add(lathe(pts, seg), at(sx, sy, -4.84, Math.PI / 2), o);
      face([[0, 0.06], [0.1, 0.05], [0.42, 0.015], [0.44, 0], [0.44, -0.03]].reverse(), 28, { tint: C([0x7c2318, 0x1f3f5c, 0x8a6a24][(i + (x0 > 0 ? 1 : 0)) % 3]), occ: () => 0.95 });
      face([[0.46, -0.03], [0.46, 0.03], [0.415, 0.03]], 28, { tint: iron, occ: () => 1.6 });
      face([[0.14, 0.03], [0.12, 0.07], [0.07, 0.15], [0, 0.17]], 18, { tint: gold, fire: 0.4, occ: () => 1 });
    }
  };
  gate(-12.4, -8.2, 4.2);
  gate(-3.4, 2.9, 4.5);
  gate(7.9, 12.4, 4.2);
  // Runestones.
  for (const [x, z, h, r, seed] of [[-5.0, -4.75, 2.1, 0.05, 1], [5.6, -4.9, 2.5, -0.05, 7], [14.6, -4.8, 2.2, 0.06, 13], [-15.0, -4.8, 2.0, -0.04, 19]]) {
    const sh = new THREE.Shape();
    [[-0.55, 0], [0.55, 0], [0.6, 0.5], [0.52, 0.82], [0.2, 1.0], [-0.12, 0.97], [-0.48, 0.8], [-0.62, 0.45]].forEach(([a, b], i) => sh[i ? 'lineTo' : 'moveTo'](a * 0.95, b * h));
    const g = new THREE.ExtrudeGeometry(sh, { depth: 0.3, bevelEnabled: true, bevelSize: 0.07, bevelThickness: 0.07, bevelSegments: 2 });
    rock.add(g, at(x, 0.36, z - 0.15, 0, 0, r), { uvScale: 0.5, tint: ice.clone().multiplyScalar(1.25), occ: (p) => 0.5 + 0.5 * smooth(0.4, 1.4, p.y) });
    cap(0.55, 0.36, x - 0.02 - r * h, 0.36 + h + 0.04, z, 0.1);
    cap(1.5, 0.6, x, 0.4, z + 0.28, 0.12);
    // Runes cut down the face, lit from within.
    for (let q = 0; q < 5; q++) for (const [x0, y0, x1, y1] of RUNES[(q + seed) % 5]) {
      const s = 0.26, cx = x - 0.12 - r * (h * (0.16 + q * 0.14)), cy = 0.36 + h * (0.12 + q * 0.15);
      const ax = cx + x0 * s, ay = cy + y0 * s, bx = cx + x1 * s, by = cy + y1 * s;
      bare.add(new THREE.BoxGeometry(0.034, Math.hypot(bx - ax, by - ay) + 0.02, 0.02), at((ax + bx) / 2, (ay + by) / 2, z + 0.23, 0, 0, Math.atan2(by - ay, bx - ax) - Math.PI / 2), { tint: C(0.3, 1.5, 1.35), fire: 0, occ: () => 2.6 });
    }
  }
  // Snowbanks.
  for (let i = 0; i < 12; i++) {
    const x = -17 + i * 3.1 + noise(i) * 1.6, s = 0.5 + 0.6 * noise(i + 8);
    bare.add(new THREE.SphereGeometry(1, 14, 7, 0, 6.3, 0, 1.6), at(x, -0.02, -3.78 - 0.1 * noise(i + 4), 0, noise(i) * 0.6, 0, s * 1.5, 0.16 + 0.14 * noise(i + 6), 0.34), { tint: snow, fire: 0.7, occ: () => 0.9 });
  }
  // Iron fire baskets.
  for (const [x, , z] of FIRES) {
    bare.add(new THREE.CylinderGeometry(0.05, 0.07, 1.1, 8), at(x, 0.55, z), { tint: iron, fire: 0.3, occ: () => 1.4 });
    bare.add(lathe([[0.04, 0], [0.16, 0.03], [0.3, 0.2], [0.37, 0.36], [0.4, 0.37]], 8), at(x, 1.05, z), { tint: iron, fire: 0.5, occ: () => 1.2 });
    for (let i = 0; i < 8; i++) { const a = (i / 8) * 6.283; bare.add(new THREE.BoxGeometry(0.035, 0.46, 0.035), at(x + Math.cos(a) * 0.37, 1.43, z + Math.sin(a) * 0.37, 0, -a, -0.16), { tint: iron, fire: 0.5, occ: () => 1.4 }); }
    bare.add(new THREE.TorusGeometry(0.41, 0.02, 6, 22), at(x, 1.62, z, Math.PI / 2), { tint: iron, fire: 0.6, occ: () => 1.4 });
    for (let i = 0; i < 3; i++) { const a = i * 2.094; bare.add(new THREE.BoxGeometry(0.05, 0.05, 0.5), at(x + Math.sin(a) * 0.2, 0.06, z + Math.cos(a) * 0.2, 0, a, 0), { tint: iron, fire: 0.3, occ: () => 1.2 }); }
  }
  return [oak.mesh(baked(wood, { set: pbr('weathered_planks'), keep: true, normal: 1.3 })), rock.mesh(baked(stone, { set: pbr('stone_tiles_02'), repeat: 1, normal: 1.3 })), bare.mesh(baked(null))];
}

function hammerFlag(g, noise) {
  g.fillStyle = '#16304a';
  g.fillRect(0, 0, 256, 512);
  for (let i = 0; i < 1300; i++) { g.fillStyle = `rgba(${noise(i) > 0.5 ? '70,120,160' : '2,8,18'},0.10)`; g.fillRect(noise(i + 3) * 256, noise(i + 9) * 512, 1, 6 + noise(i + 5) * 60); }
  g.strokeStyle = '#c2a256';
  g.lineWidth = 8;
  g.strokeRect(15, -20, 226, 500);
  g.fillStyle = '#d8b765';
  g.beginPath();
  [[60, 188], [196, 188], [206, 232], [184, 258], [72, 258], [50, 232]].forEach(([x, y], i) => g[i ? 'lineTo' : 'moveTo'](x, y));
  g.fill();
  g.fillRect(114, 256, 28, 118);
  g.beginPath(); g.arc(128, 386, 22, 0, 7); g.fill();
  g.fillStyle = '#16304a';
  g.beginPath(); g.arc(128, 386, 10, 0, 7); g.fill();
  g.fillRect(78, 206, 100, 6);
  g.fillRect(78, 232, 100, 6);
  g.lineWidth = 7;
  g.strokeStyle = '#b8964a';
  for (const y of [92, 452]) for (const o of [0, Math.PI]) {
    g.beginPath();
    for (let x = 40; x <= 216; x += 4) g[x > 40 ? 'lineTo' : 'moveTo'](x, y + Math.sin(((x - 40) / 176) * 12.566 + o) * 20);
    g.stroke();
  }
}

export const asgard = {
  id: 'asgard', name: 'Asgard', place: 'The court at the end of the rainbow bridge', about: 'A frozen hall under the northern lights, the rainbow bridge at its back and snow on every stone.', backdrop: 'asgard', fires: FIRES,
  light: { sunDir: [0.35, 0.62, 0.7], backDir: [-0.5, 0.45, -0.6], sun: 0xccd6ea, back: 0x2c9c86, sky: 0x8d9cba, ground: 0x525a68, fire: 0xff9440, key: [0xdfe9ff, 2.35], rim: [0x4fffc0, 2.0], hemi: [0xa9c6ee, 0x58687e, 1.9] },
  dais: { stone: '#6d7888', band: '#141c28', line: '#b8c6d6', motif: 'knot', side: 0x5c6674 },
  floor: (load, pbr) => ({ map: load('asgard-floor', { fine: true }), border: load('asgard-border', { fine: true }), tile: 4.8, borderTile: 1.9, gloss: 0.55, shade: [0.44, 0.5, 0.62], sheen: [0.1, 0.3, 0.3], pbr: { set: pbr('stone_tiles_02'), snow: pbr('snow_02'), repeat: 2.4, normal: 1.2 } }),
  post: { haze: 0x6d8a9c, hazeAmount: 0.22, saturation: 0.95, contrast: 1.06, glow: 0.7, threshold: 0.8 },
  build(kit, load) {
    const { canvas, cloth, flames, drifting, noise } = kit;
    const [oak, rock, bare] = court(kit, load('asgard-wood'), load('asgard-stone'));
    const flags = cloth(canvas(256, 512, (g) => hammerFlag(g, noise), false), 1.0, 2.3, [[-10.3, 4.5, -5.3], [10.15, 4.5, -5.3]]);
    const fire = flames(FIRES.map(([x, , z]) => [x, 1.4, z, 1.05]));
    const snow = drifting({ count: 170, color: [0.95, 0.98, 1], size: 0.026, fall: 0.62, drift: 0.34, sway: 0.22, box: [13, 5, 5.4], z: -0.4 });
    Object.assign(oak, { name: 'oak' }); Object.assign(rock, { name: 'rock' }); Object.assign(bare, { name: 'bare' });
    flags.root.name = 'banners'; fire.name = 'flames'; snow.name = 'snow';
    return { solid: [bare, rock, oak, flags.root], air: [fire, snow], clocks: [flags.time] };
  },
};
