// Tartarus: the ledge before the broken gates, over the lake of fire.
// Backdrop: tools/paint_tartarus.py. Floor, border and rock: tools/paint_grounds2.py.

const FIRES = [[-5.9, 1.5, -3.4], [0.2, 1.5, -3.6], [6.2, 1.5, -3.4]];

function ledge({ THREE, builder, at, lathe, baked, smooth, noise, pbr }, stone) {
  const rock = builder(), bare = builder();
  const C = (...v) => new THREE.Color(...v);
  const bronze = C(0x8a5a26), verd = C(0x4a5044), iron = C(0x342c2a), bone = C(0xb8a588), ember = C(0xff7a1e);
  const fireUp = (p) => 0.5 + 0.5 * smooth(0, 1.2, p.y);
  // Basalt columns, in ranks: short along the step, tall at the back and sides.
  const hex = (x, z, r, h, y = 0, o = {}) => {
    const g = new THREE.CylinderGeometry(r * 0.97, r, h, 6, 2);
    rock.add(g, at(x, y + h / 2, z, (noise(x * 3.1 + z) - 0.5) * 0.06, noise(x * 7.7) * 0.5, (noise(x * 5.3 + z * 2) - 0.5) * 0.06), { uvScale: 0.5, tint: C().setScalar(1.5 + 0.6 * noise(x * 9.1 + z)), occ: (p) => 0.42 + 0.58 * smooth(y, y + Math.min(h, 1.1), p.y), ...o });
  };
  for (let i = 0; i < 92; i++) { const x = -18.6 + i * 0.41; hex(x, -3.98 - 0.10 * (i % 2), 0.25, 0.12 + 0.20 * noise(i * 1.3), 0); }
  for (let i = 0; i < 74; i++) { const x = -18.6 + i * 0.51; hex(x, -4.42 - 0.16 * (i % 2), 0.31, 0.22 + 0.24 * noise(i * 2.1 + 40), 0); }
  for (let r = 0; r < 2; r++) for (let i = 0; i < 54; i++) {
    const x = -18.4 + i * 0.69 + r * 0.34, far = smooth(5.5, 12, Math.abs(x + 0.8));
    const n = noise(i * 3.7 + r * 50), h = 0.34 + 0.30 * n + far * (0.6 + 2.6 * n * n) + (r ? 0.25 : 0);
    hex(x, -5.5 - r * 0.62, 0.40, h, 0);
  }
  // Pillars of stacked columns that hold up nothing now.
  for (const [x, h] of [[-9.2, 4.6], [-3.9, 5.4], [4.4, 5.0], [9.6, 4.7], [-14.5, 5.2], [14.8, 5.3]]) {
    for (let k = 0; k < 7; k++) { const a = k ? (k / 6) * 6.283 : 0, d = k ? 0.43 : 0; hex(x + Math.cos(a) * d, -5.35 + Math.sin(a) * d, 0.25, h - (k ? 0.25 + 0.9 * noise(x * 3 + k) : 0), 0.1); }
    for (const y of [1.25, 3.1]) {
      bare.add(new THREE.TorusGeometry(0.74, 0.085, 8, 26), at(x, y, -5.35, Math.PI / 2), { tint: bronze, fire: 0.5, occ: () => 1 });
      for (let k = 0; k < 8; k++) { const a = (k / 8) * 6.283; bare.add(new THREE.ConeGeometry(0.075, 0.2, 6), at(x + Math.cos(a) * 0.86, y, -5.35 + Math.sin(a) * 0.86, Math.sin(a) * 1.57, 0, -Math.cos(a) * 1.57), { tint: bronze, fire: 0.5, occ: () => 1 }); }
    }
  }
  // Iron bars between them, where the banners hang.
  for (const [a, b, y] of [[-9.2, -3.9, 4.46], [4.4, 9.6, 4.46], [-14.5, -9.2, 4.56], [9.6, 14.8, 4.56]]) {
    bare.add(new THREE.CylinderGeometry(0.06, 0.06, b - a, 8), at((a + b) / 2, y, -5.55, 0, 0, Math.PI / 2), { tint: iron, fire: 0.8, occ: () => 1.1 });
    for (const o of [-0.5, 0.5]) bare.add(new THREE.TorusGeometry(0.085, 0.028, 6, 14), at((a + b) / 2 + o, y, -5.55, 0, Math.PI / 2), { tint: bronze, fire: 0.6, occ: () => 1 });
  }
  // Great chains between them, and lying broken along the ledge.
  const link = (p, dir, roll, s) => {
    const up = new THREE.Vector3(1, 0, 0), q = new THREE.Quaternion().setFromUnitVectors(up, dir).multiply(new THREE.Quaternion().setFromAxisAngle(up, roll));
    bare.add(new THREE.TorusGeometry(0.17 * s, 0.05 * s, 7, 16), new THREE.Matrix4().compose(p, q, new THREE.Vector3(1.5, 1, 1)), { tint: noise(p.x * 4) > 0.25 ? iron : verd, fire: 0.8, occ: () => 1.1 });
  };
  const chain = (a, b, sag, s = 1) => {
    const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), at_ = (t) => A.clone().lerp(B, t).add(new THREE.Vector3(0, -sag * 4 * t * (1 - t), 0));
    let len = 0;
    for (let i = 0; i < 40; i++) len += at_(i / 40).distanceTo(at_((i + 1) / 40));
    const n = Math.round(len / (0.37 * s));
    for (let i = 0; i < n; i++) { const t = (i + 0.5) / n, d = at_(Math.min(1, t + 0.01)).sub(at_(Math.max(0, t - 0.01))).normalize(); link(at_(t), d, i % 2 ? 1.57 : 0, s); }
  };
  chain([-9.2, 3.1, -4.6], [-3.9, 3.1, -4.6], 0.95, 1.0);
  chain([4.4, 3.1, -4.6], [9.6, 3.1, -4.6], 1.05, 1.0);
  chain([-14.5, 3.1, -4.6], [-9.2, 3.1, -4.6], 0.8, 1.0);
  chain([9.6, 3.1, -4.6], [14.8, 3.1, -4.6], 0.9, 1.0);
  chain([-3.9, 3.1, -4.6], [-2.9, 0.34, -4.0], -0.3, 1.0);
  chain([-2.9, 0.16, -3.86], [-0.9, 0.1, -3.8], -0.04, 1.0);
  chain([4.4, 3.1, -4.6], [3.5, 0.34, -4.0], -0.28, 1.0);
  chain([3.5, 0.14, -3.85], [2.0, 0.1, -3.78], -0.03, 1.0);
  // Skulls, human and horned, caught among the stones.
  const skull = (x, y, z, s, ry, horns) => {
    const M = at(x, y, z, 0, ry, (noise(x) - 0.5) * 0.5, s, s, s), put = (g, px, py, pz, o = {}, r = [0, 0, 0], sc = [1, 1, 1]) => bare.add(g, M.clone().multiply(at(px, py, pz, ...r, ...sc)), { tint: bone, fire: 0.7, occ: () => 0.82, ...o });
    put(new THREE.SphereGeometry(0.3, 14, 10), 0, 0.34, -0.04, {}, [0, 0, 0], [0.9, 0.92, 1.1]);
    put(new THREE.BoxGeometry(0.3, 0.2, 0.22), 0, 0.12, 0.14);
    for (const d of [-1, 1]) { put(new THREE.SphereGeometry(0.085, 10, 8), d * 0.115, 0.3, 0.235, { tint: C(0x140a08), occ: () => 0.3, fire: 0.1 }); put(new THREE.SphereGeometry(0.1, 8, 6), d * 0.19, 0.2, 0.15); }
    put(new THREE.ConeGeometry(0.045, 0.1, 3), 0, 0.2, 0.27, { tint: C(0x140a08), occ: () => 0.3, fire: 0.1 });
    for (let i = -2; i <= 2; i++) put(new THREE.BoxGeometry(0.045, 0.09, 0.03), i * 0.055, 0.03, 0.245);
    if (horns) for (const d of [-1, 1]) for (let i = 0; i < 5; i++) { const a = i * 0.34; put(new THREE.CylinderGeometry(0.07 - i * 0.013, 0.085 - i * 0.013, 0.2, 7), d * (0.27 + Math.sin(a) * 0.3 + i * 0.02), 0.5 + Math.sin(i * 0.5) * 0.28 + i * 0.03, -0.04, { tint: C(0x6a5440) }, [0, 0, d * (-1.25 + a * 0.9)]); }
  };
  for (const [x, y, z, s, r, h] of [[-7.5, 0.0, -3.72, 0.75, 0.5, 1], [-4.6, 0.0, -3.7, 0.42, -0.3, 0], [1.4, 0.0, -3.72, 0.5, 0.3, 0], [4.0, 0.0, -3.66, 0.4, -0.7, 0], [7.8, 0.0, -3.7, 0.95, -0.35, 1], [-11.2, 0.0, -3.7, 0.5, 0.6, 0], [11.4, 0, -3.7, 0.5, -0.4, 0]]) skull(x, y, z, s, r, h);
  // A titan's bronze helm, half sunk.
  const H = at(-1.35, 0.1, -4.45, -0.12, 0.35, 0.3, 1.25, 1.25, 1.0);
  bare.add(new THREE.SphereGeometry(0.55, 22, 12, 0, 6.3, 0, 1.7), H, { tint: verd, fire: 0.6, occ: () => 0.95 });
  bare.add(new THREE.TorusGeometry(0.545, 0.05, 6, 28), H.clone().multiply(at(0, -0.03, 0, Math.PI / 2)), { tint: bronze, fire: 0.6, occ: () => 1 });
  bare.add(new THREE.BoxGeometry(0.1, 0.5, 0.09), H.clone().multiply(at(0, -0.1, 0.53)), { tint: bronze, fire: 0.6, occ: () => 1 });
  for (let i = 0; i < 11; i++) { const a = -0.9 + i * 0.2; bare.add(new THREE.BoxGeometry(0.07, 0.24, 0.14), H.clone().multiply(at(0, Math.cos(a) * 0.62, -Math.sin(a) * 0.62, -a, 0, 0)), { tint: C(0x5a1512), fire: 0.7, occ: () => 1 }); }
  // Braziers: three horned bronze legs and a wide bowl.
  for (const [x, , z] of FIRES) {
    bare.add(lathe([[0.1, 0], [0.3, 0.06], [0.46, 0.2], [0.5, 0.3], [0.5, 0.36], [0.44, 0.34], [0.34, 0.24], [0, 0.18]], 22), at(x, 1.04, z), { tint: bronze, fire: 0.22, occ: (p) => 0.55 + 0.5 * smooth(1.0, 1.4, p.y) });
    for (let i = 0; i < 3; i++) {
      const a = i * 2.094 + 0.5, cx = Math.cos(a), sz = Math.sin(a);
      for (let k = 0; k < 5; k++) { const t = k / 4, r = 0.24 + 0.2 * Math.pow(1 - t, 2) + (t > 0.9 ? 0.05 : 0); bare.add(new THREE.CylinderGeometry(0.05, 0.06, 0.32, 7), at(x + cx * r, 0.12 + t * 0.95, z + sz * r, sz * -0.35 * (1 - t), 0, cx * 0.35 * (1 - t)), { tint: iron, fire: 0.4, occ: () => 1.2 }); }
      bare.add(new THREE.ConeGeometry(0.07, 0.4, 7), at(x + cx * 0.54, 1.52, z + sz * 0.54, sz * 0.4, 0, -cx * 0.4), { tint: bronze, fire: 0.3, occ: () => 1 });
    }
  }
  // Coals along the ledge.
  for (let i = 0; i < 70; i++) { const x = -17 + 34 * noise(i + 500), s = 0.03 + 0.06 * noise(i + 520); bare.add(new THREE.DodecahedronGeometry(s, 0), at(x, s * 0.6, -3.72 - 0.06 * noise(i + 540), i, i * 2, 0), noise(i + 560) > 0.62 ? { tint: ember, occ: () => 2.2 } : { tint: iron, occ: () => 1 }); }
  return [bare.mesh(baked(null)), rock.mesh(baked(stone, { set: pbr('rock_wall_10'), repeat: 1, normal: 1.4, color: 0x9a8f88 }))];
}

function tornBanner(g, noise) {
  g.fillStyle = '#17090c';
  g.fillRect(0, 0, 256, 512);
  for (let i = 0; i < 1500; i++) { g.fillStyle = `rgba(${noise(i) > 0.55 ? '120,40,20' : '0,0,0'},0.14)`; g.fillRect(noise(i + 3) * 256, noise(i + 9) * 512, 1, 6 + noise(i + 5) * 60); }
  g.strokeStyle = '#8c4a1c'; g.lineWidth = 9; g.strokeRect(16, -20, 224, 500);
  // A titan's eye over broken chains.
  g.fillStyle = '#b3541c';
  g.beginPath(); g.moveTo(44, 200); g.quadraticCurveTo(128, 112, 212, 200); g.quadraticCurveTo(128, 288, 44, 200); g.fill();
  g.fillStyle = '#17090c'; g.beginPath(); g.arc(128, 200, 36, 0, 7); g.fill();
  g.fillStyle = '#ff8a2a'; g.beginPath(); g.arc(128, 200, 22, 0, 7); g.fill();
  g.fillStyle = '#17090c'; g.beginPath(); g.ellipse(128, 200, 7, 20, 0, 0, 7); g.fill();
  g.strokeStyle = '#b3541c'; g.lineWidth = 8;
  for (const [x, y] of [[128, 320], [128, 364], [104, 416], [152, 424]]) { g.beginPath(); g.ellipse(x, y, 13, 24, x < 120 ? 0.5 : x > 140 ? -0.5 : 0, 0, 7); g.stroke(); }
  for (let i = 0; i < 7; i++) { const a = -2.6 + i * 0.35; g.beginPath(); g.moveTo(128 + Math.cos(a) * 92, 190 + Math.sin(a) * 78); g.lineTo(128 + Math.cos(a) * 118, 190 + Math.sin(a) * 104); g.stroke(); }
}

export const tartarus = {
  id: 'tartarus', name: 'Tartarus', place: 'The ledge before the broken gates', about: 'The ledge before the broken prison. The doors hang open, the floor is cracked with fire, and the chains are empty.', backdrop: 'tartarus', fires: FIRES,
  light: { sunDir: [-0.2, 0.62, 0.74], backDir: [-0.2, 0.05, -0.95], sun: 0xffd2b8, back: 0xff6a24, sky: 0xa898c4, ground: 0xc87850, fire: 0xff7a24, key: [0xffd0b0, 2.2], rim: [0xff6a24, 2.8], hemi: [0x9686b4, 0xb4522c, 1.75] },
  dais: { stone: '#3a3434', band: '#120c0c', line: '#b06a2c', motif: 'key', side: 0x38302e },
  floor: (load, pbr) => ({ map: load('tartarus-floor', { fine: true }), border: load('tartarus-border', { fine: true }), tile: 4.6, borderTile: 1.9, gloss: 0.4, borderGloss: 0.6, shade: [0.44, 0.40, 0.50], sheen: [0.75, 0.20, 0.04], glow: 1.1, pbr: { set: pbr('volcanic_rock_tiles'), repeat: 2, normal: 1.3, color: 0x8a8080 } }),
  post: { haze: 0x3a1610, hazeAmount: 0.16, saturation: 1.0, contrast: 1.1, glow: 0.5, threshold: 0.75 },
  build(kit, load) {
    const { canvas, cloth, flames, drifting, noise } = kit;
    const [bare, rock] = ledge(kit, load('tartarus-rock'));
    const flags = cloth(canvas(256, 512, (g) => tornBanner(g, noise), false), 1.05, 2.5, [[-6.6, 4.5, -5.6], [7.0, 4.5, -5.6], [-11.9, 4.6, -5.6], [12.2, 4.6, -5.6]], (x, y) => (y < -2.2 ? -2.28 - 0.22 * noise(Math.round((x / 1.05 + 0.5) * 24) * 3.1) + (Math.abs(x + 0.2) < 0.16 ? 0.5 - Math.abs(x + 0.2) * 2.6 : 0) : undefined));
    const fire = flames(FIRES.map(([x, , z]) => [x, 1.3, z, 1.15]));
    const embers = drifting({ count: 80, color: [1, 0.36, 0.06], color2: [1, 0.66, 0.2], size: 0.020, fall: -0.55, drift: 0.16, sway: 0.32, box: [13, 4.8, 5.4], z: -0.4, glow: true });
    bare.name = 'bare'; rock.name = 'rock'; flags.root.name = 'banners'; fire.name = 'flames'; embers.name = 'embers';
    return { solid: [bare, rock, flags.root], air: [fire, embers], clocks: [flags.time] };
  },
};
