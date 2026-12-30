// Flower Fruit Mountain: the Monkey King's terrace at dawn.
// Backdrop: tools/paint_huaguo.py. Floor and border: tools/paint_grounds.py.

const LAMPS = [[-5.9, 1.42, -3.45], [0.2, 1.42, -3.6], [6.3, 1.42, -3.45]];
// The name board's three brushed signs, as strokes [x, y, width, height].
const SIGNS = [
  [-0.42, [[0, 0.14, 0.26, 0.03], [0, 0, 0.3, 0.03], [0, -0.14, 0.26, 0.03], [0, 0, 0.03, 0.36]]],
  [0, [[0, 0.17, 0.3, 0.03], [0, 0.02, 0.22, 0.03], [0, -0.16, 0.32, 0.03], [0, 0, 0.03, 0.34], [-0.13, -0.07, 0.03, 0.2], [0.13, -0.07, 0.03, 0.2]]],
  [0.42, [[0, -0.02, 0.03, 0.34], [-0.13, -0.06, 0.03, 0.24], [0.13, -0.06, 0.03, 0.24], [0, -0.18, 0.29, 0.03]]],
];

function terrace({ THREE, builder, at, lathe, baked, smooth, noise, pbr }, stone) {
  const rock = builder(), bare = builder();
  const C = (...v) => new THREE.Color(...v);
  const pale = C(1.7, 1.66, 1.56), red = C(0x8e1f14), gold = C(0xd0a03c), jade = C(0x1f5a4a), dark = C(0x3a2016), leaf = C(0x4d6b22), blue = C(0x244f7a);
  const slab = (w, h, d, x, y, z, o = {}) => rock.add(new THREE.BoxGeometry(w, h, d, Math.ceil(w / 1.2), 1, 1), at(x, y, z), { uvScale: 0.34, occ: (p) => 0.58 + 0.42 * smooth(y - h / 2 - 0.05, y + h / 2, p.y), ...o });
  const turned = (pts, seg, x, y, z, o = {}) => rock.add(lathe(pts, seg), at(x, y, z, 0, 0.5), { tint: pale, uvScale: 0.5, occ: () => 0.9, ...o });
  slab(38, 0.18, 0.5, 0, 0.09, -3.95);
  slab(38, 0.18, 2.6, 0, 0.27, -5.4);
  // The white stone railing: posts with cloud caps, pierced panels between.
  for (let i = 0; i < 21; i++) {
    const x = -18 + i * 1.8;
    slab(0.24, 1.12, 0.24, x, 0.92, -5.95, { tint: pale });
    turned([[0.16, 0], [0.12, 0.03], [0.15, 0.1], [0.1, 0.17], [0.13, 0.24], [0.07, 0.32], [0, 0.34]], 12, x, 1.48, -5.95);
    slab(1.56, 0.14, 0.18, x + 0.9, 1.26, -5.95, { tint: pale });
    slab(1.56, 0.46, 0.09, x + 0.9, 0.62, -5.95, { tint: pale.clone().multiplyScalar(0.86) });
    slab(1.56, 0.1, 0.2, x + 0.9, 0.42, -5.95, { tint: pale });
    for (const o of [-0.48, 0, 0.48]) turned([[0.05, 0], [0.085, 0.07], [0.05, 0.16], [0.085, 0.28], [0.05, 0.35]], 10, x + 0.9 + o, 0.85, -5.95);
    rock.add(new THREE.TorusGeometry(0.13, 0.025, 6, 18), at(x + 0.9, 0.63, -5.9), { tint: pale, occ: () => 0.95 });
  }
  // Lacquered pillars on drum stones.
  const pillar = (x, h, z = -5.0) => {
    turned([[0.3, 0], [0.44, 0.06], [0.48, 0.17], [0.42, 0.29], [0.33, 0.33]], 24, x, 0.36, z, { occ: (p) => 0.6 + 0.4 * smooth(0.36, 0.7, p.y) });
    bare.add(new THREE.CylinderGeometry(0.235, 0.26, h, 20, 6), at(x, 0.66 + h / 2, z), { tint: red, occ: (p) => 0.5 + 0.5 * smooth(0.6, 1.6, p.y) });
    for (const y of [0.16, h - 0.5, h - 0.12]) bare.add(new THREE.CylinderGeometry(0.262, 0.262, 0.09, 20), at(x, 0.66 + y, z), { tint: gold, fire: 0.4, occ: () => 0.85 });
  };
  const beam = (w, h, d, x, y, z, tint) => bare.add(new THREE.BoxGeometry(w, h, d, Math.ceil(w), 1, 1), at(x, y, z), { tint, occ: () => 0.82 });
  // A roof whose eaves turn up at the ends, with ridged tiles.
  const roof = (x, y, z, w, d, h) => {
    const nx = Math.round(w * 9);
    for (const side of [1, -1]) {
      const g = new THREE.PlaneGeometry(w, 1, nx, 6), P = g.attributes.position;
      for (let i = 0; i < P.count; i++) {
        const px = P.getX(i), u = px / (w / 2), v = P.getY(i) + 0.5; // v: 1 at the ridge, 0 at the eave
        const turn = Math.pow(Math.abs(u), 3.2) * 0.5 * Math.pow(1 - v, 1.5) * 0.95;
        const tile = 0.035 * Math.abs(Math.sin(((px + w / 2) * 9 * Math.PI) / 2));
        P.setXYZ(i, px * (1 - 0.14 * v), y + h * v * v * 0.55 + h * v * 0.45 + turn + tile, z + side * d * (1 - v));
      }
      if (side < 0) { const I = g.index.array; for (let i = 0; i < I.length; i += 3) { const t = I[i]; I[i] = I[i + 1]; I[i + 1] = t; } }
      g.computeVertexNormals();
      bare.add(g, at(x, 0, 0), { tint: jade, occ: (p) => 0.75 + 0.45 * smooth(y, y + h, p.y) });
    }
    beam(w * 0.9, 0.16, 0.16, x, y + h + 0.04, z, gold);
    for (const s of [-1, 1]) {
      bare.add(new THREE.ConeGeometry(0.09, 0.42, 6), at(x + s * w * 0.46, y + h + 0.2, z, 0, 0, s * -0.7), { tint: gold, occ: () => 0.95 });
      bare.add(new THREE.ConeGeometry(0.05, 0.4, 6), at(x + s * w * 0.515, y + 0.62, z + d, 0.2, 0, s * -0.55), { tint: gold, occ: () => 0.95 });
    }
    const g = new THREE.BoxGeometry(w, 0.09, 0.06, 24, 1, 1), P = g.attributes.position; // the eave's edge
    for (let i = 0; i < P.count; i++) P.setY(i, P.getY(i) + Math.pow(Math.abs(P.getX(i) / (w / 2)), 3.2) * 0.475);
    bare.add(g, at(x, y - 0.03, z + d), { tint: gold, occ: () => 0.7 });
  };
  const brackets = (x0, x1, y, z) => { for (let x = x0; x <= x1 + 0.01; x += 0.62) { beam(0.2, 0.12, 0.5, x, y, z + 0.1, jade); beam(0.34, 0.1, 0.7, x, y + 0.13, z + 0.15, blue); } };
  // The great gate, off centre so the sun shows through it.
  for (const [x, h] of [[-3.6, 3.8], [-0.55, 4.7], [4.05, 4.7], [7.1, 3.8]]) pillar(x, h);
  beam(4.9, 0.34, 0.3, 1.75, 4.55, -5.0, red);
  beam(4.9, 0.12, 0.34, 1.75, 4.8, -5.0, gold);
  beam(4.6, 0.3, 0.26, 1.75, 3.95, -5.0, jade);
  for (const x of [-2.1, 5.6]) {
    beam(3.4, 0.3, 0.28, x, 3.75, -5.0, red);
    beam(3.4, 0.1, 0.32, x, 3.96, -5.0, gold);
    brackets(x - 1.3, x + 1.3, 4.1, -5.0);
    roof(x, 4.32, -5.0, 3.9, 0.85, 0.62);
  }
  brackets(-0.4, 3.9, 5.0, -5.0);
  roof(1.75, 5.25, -5.0, 6.0, 1.05, 0.8);
  // The name board.
  beam(1.5, 0.62, 0.12, 1.75, 4.27, -4.84, dark);
  for (const s of [-1, 1]) { beam(1.62, 0.06, 0.16, 1.75, 4.27 + s * 0.33, -4.84, gold); beam(0.06, 0.66, 0.16, 1.75 + s * 0.79, 4.27, -4.84, gold); }
  for (const [o, marks] of SIGNS) for (const [mx, my, w, h] of marks) beam(w, h, 0.04, 1.75 + o + mx, 4.27 + my, -4.77, gold);
  for (const x of [-9.4, -13.4, 11.2, 15]) pillar(x, 3.4);
  for (const [x, w] of [[-11.4, 4.6], [13.1, 4.4]]) { beam(w, 0.28, 0.26, x, 4.02, -5.0, red); beam(w, 0.1, 0.3, x, 4.21, -5.0, gold); roof(x, 4.4, -5.0, w + 0.8, 0.9, 0.6); }
  // Stone lanterns.
  for (const [x, , z] of LAMPS) {
    turned([[0.3, 0], [0.32, 0.1], [0.2, 0.16], [0.13, 0.3], [0.11, 0.72], [0.17, 0.9], [0.33, 0.98], [0.34, 1.06], [0.1, 1.07]], 6, x, 0, z, { occ: (p) => 0.55 + 0.45 * smooth(0, 0.7, p.y) });
    for (let i = 0; i < 6; i++) { const a = (i / 6) * 6.283 + 0.5; rock.add(new THREE.BoxGeometry(0.07, 0.42, 0.07), at(x + Math.cos(a) * 0.27, 1.27, z + Math.sin(a) * 0.27, 0, -a), { tint: pale, fire: 0.8, occ: () => 0.9 }); }
    turned([[0.5, 0.06], [0.52, 0], [0.34, 0.1], [0.16, 0.22], [0.06, 0.3], [0.09, 0.36], [0, 0.46]], 6, x, 1.47, z);
  }
  // A leaning peach tree at each side.
  const tube = (pts, r0, r1) => {
    const curve = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), g = new THREE.TubeGeometry(curve, 14, 1, 7), P = g.attributes.position, m = new THREE.Vector3(), q = new THREE.Vector3();
    for (let i = 0; i < P.count; i++) { const t = Math.floor(i / 8) / 14; curve.getPointAt(t, m); q.fromBufferAttribute(P, i).sub(m).multiplyScalar(r0 + (r1 - r0) * t).add(m); P.setXYZ(i, q.x, q.y, q.z); }
    g.computeVertexNormals();
    bare.add(g, at(0, 0, 0), { tint: dark, occ: (p) => 0.7 + 0.3 * smooth(0.2, 2, p.y) });
  };
  const blossoms = [];
  const tree = (x, z, s, dir) => {
    const to = (a, b, d) => [x + a * s * dir, 0.3 + b * s, z + d * s];
    tube([to(0, 0, 0), to(0.16, 0.8, 0.05), to(-0.06, 1.6, 0), to(0.3, 2.3, 0.1), to(0.9, 2.9, 0.2)], 0.24 * s, 0.07 * s);
    const boughs = [[to(0.1, 1.5, 0), to(-0.7, 2.1, 0.1), to(-1.3, 2.4, 0.3)], [to(0.2, 2.1, 0.1), to(0.1, 2.9, 0), to(-0.3, 3.4, 0.1)], [to(0.6, 2.6, 0.15), to(1.5, 2.9, 0.3), to(2.3, 2.8, 0.5)], [to(0.9, 2.9, 0.2), to(1.2, 3.4, 0.1), to(1.7, 3.7, 0.2)]];
    for (const e of boughs) {
      tube(e, 0.09 * s, 0.03 * s);
      for (const p of [e[1], e[2]]) for (let i = 0; i < 70; i++) {
        const k = blossoms.length, a = noise(k * 1.7) * 6.283, r = Math.sqrt(noise(k * 2.3 + 5)) * 0.78 * s;
        blossoms.push([p[0] + Math.cos(a) * r, p[1] + 0.12 + (noise(k * 3.1) - 0.4) * 0.6 * s, p[2] + Math.sin(a) * r * 0.5]);
      }
    }
  };
  tree(-7.4, -4.75, 1.15, 1);
  tree(9.3, -4.75, 1.2, -1);
  // Blossom: small folded cards, pale where the light reaches.
  const card = new THREE.BufferGeometry();
  card.setAttribute('position', new THREE.Float32BufferAttribute([0, -0.5, 0, 0.5, 0, 0.16, 0, 0.5, 0, -0.5, 0, 0.16], 3));
  card.setAttribute('normal', new THREE.Float32BufferAttribute([0, 0.5, 0.8, 0.3, 0.5, 0.8, 0, 0.5, 0.8, -0.3, 0.5, 0.8], 3));
  card.setIndex([0, 1, 2, 0, 2, 3]);
  const pinks = [0xf2a6ac, 0xe07f8c, 0xffd2cc, 0xc85a70].map((h) => C(h));
  blossoms.forEach(([x, y, z], i) => {
    const s = 0.17 + 0.12 * noise(i + 2);
    bare.add(card, at(x, y, z, (noise(i) - 0.5) * 1.6, (noise(i + 9) - 0.5) * 1.8, noise(i + 4) * 6.3, s, s, 0.2), { tint: pinks[Math.floor(noise(i + 7) * 4)], occ: () => 0.72 + 0.5 * noise(i + 1) });
  });
  // Tufts of grass and stones along the step.
  for (let i = 0; i < 44; i++) {
    const x = -16 + 32 * noise(i + 300), z = -3.72 - 0.1 * noise(i + 310);
    for (let j = 0; j < 4; j++) bare.add(new THREE.ConeGeometry(0.02, 0.22 + 0.16 * noise(i + j), 3), at(x + 0.05 * j, 0.1, z, 0.2 * (noise(i + j * 3) - 0.5), 0, 0.7 * (noise(i * 3 + j) - 0.5)), { tint: leaf, occ: () => 0.9 });
  }
  for (let i = 0; i < 9; i++) { const s = 0.14 + 0.22 * noise(i + 60); rock.add(new THREE.DodecahedronGeometry(s, 1), at(-14 + 3.4 * i + noise(i), s * 0.45, -3.74, noise(i) * 6, noise(i + 5) * 6, 0, 1.3, 0.8, 1), { uvScale: 0.6, tint: pale.clone().multiplyScalar(0.7), occ: (p) => 0.5 + 0.5 * smooth(0, 0.3, p.y) }); }
  return [bare.mesh(baked(null)), rock.mesh(baked(stone, { set: pbr('castle_wall_varriation'), repeat: 1, normal: 1.3, color: 0xd8e0c8 }))];
}

function peachScroll(g, noise) {
  g.fillStyle = '#8c1d16';
  g.fillRect(0, 0, 128, 512);
  for (let i = 0; i < 700; i++) { g.fillStyle = `rgba(${noise(i) > 0.5 ? '220,90,60' : '40,0,0'},0.10)`; g.fillRect(noise(i + 3) * 128, noise(i + 9) * 512, 1, 6 + noise(i + 5) * 50); }
  g.strokeStyle = '#d9ad4c';
  g.lineWidth = 6; g.strokeRect(9, 9, 110, 494);
  g.lineWidth = 2; g.strokeRect(17, 17, 94, 478);
  g.strokeStyle = '#e0b858'; g.lineWidth = 5;
  g.beginPath(); g.moveTo(40, 40); g.bezierCurveTo(90, 150, 30, 260, 78, 470); g.stroke();
  for (const [x, y] of [[84, 130], [42, 236], [86, 340], [56, 430]]) {
    g.fillStyle = '#e6bd5c';
    g.beginPath(); g.moveTo(x, y - 24); g.bezierCurveTo(x + 34, y - 20, x + 24, y + 24, x, y + 24); g.bezierCurveTo(x - 24, y + 24, x - 34, y - 20, x, y - 24); g.fill();
    g.strokeStyle = '#8c1d16'; g.lineWidth = 2.5;
    g.beginPath(); g.moveTo(x, y - 20); g.quadraticCurveTo(x + 8, y, x, y + 20); g.stroke();
  }
}

export const huaguo = {
  id: 'huaguo', name: 'Flower Fruit Mountain', place: 'The Monkey King’s gate at dawn', about: "The monkey king's mountain: waterfalls, blossom on the wind, and a gate no army has passed.", backdrop: 'huaguo', fires: LAMPS,
  light: { sunDir: [-0.25, 0.66, 0.7], backDir: [0.25, 0.28, -0.75], sun: 0xffd2a4, back: 0xff8a4a, sky: 0x93a3b8, ground: 0x65604e, fire: 0xffa850, key: [0xffe2bd, 2.5], rim: [0xffa070, 2.1], hemi: [0xc6cede, 0x948c74, 1.95] },
  dais: { stone: '#9a9484', band: '#6a1510', line: '#dcb45a', motif: 'cloud', side: 0xa39c8c },
  floor: (load, pbr) => ({ map: load('huaguo-floor', { fine: true }), border: load('huaguo-border', { fine: true }), tile: 4.8, borderTile: 1.9, gloss: 0.34, shade: [0.42, 0.44, 0.52], sheen: [0.6, 0.34, 0.18], pbr: { set: pbr('large_floor_tiles_02'), repeat: 1.6, normal: 1.2, color: 0xe4e8d8 } }),
  post: { haze: 0xd9b9a4, hazeAmount: 0.1, saturation: 1.08, contrast: 1.08, glow: 0.55, threshold: 0.75 },
  build(kit, load) {
    const { canvas, cloth, flames, drifting, noise } = kit;
    const [bare, rock] = terrace(kit, load('huaguo-floor'));
    const flags = cloth(canvas(128, 512, (g) => peachScroll(g, noise), false), 0.62, 2.1, [[-2.1, 3.55, -4.96], [5.6, 3.55, -4.96], [-11.4, 3.85, -4.96], [13.1, 3.85, -4.96]]);
    const fire = flames(LAMPS.map(([x, , z]) => [x, 1.12, z, 0.46]));
    const petals = drifting({ count: 70, color: [0.95, 0.62, 0.64], color2: [1, 0.84, 0.82], size: 0.055, fall: 0.36, drift: 0.42, sway: 0.5, box: [13, 5, 5.2], z: -0.5, petal: true });
    bare.name = 'bare'; rock.name = 'rock'; flags.root.name = 'banners'; fire.name = 'flames'; petals.name = 'petals';
    return { solid: [bare, rock, flags.root], air: [fire, petals], clocks: [flags.time] };
  },
};
