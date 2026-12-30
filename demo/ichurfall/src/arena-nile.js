// The Nile: the forecourt of a temple of Horus at dusk, the river and the
// pyramids beyond. Backdrop: tools/paint_nile.py. Floor, frieze and stone:
// tools/paint_grounds3.py.

const FIRES = [[-9.0, 1.25, -3.45], [-3.4, 1.25, -3.4], [3.4, 1.25, -3.4], [9.0, 1.25, -3.45]];
const COLUMNS = [-16.4, -13.4, -10.4, -7.4, -4.4, 4.4, 7.4, 10.4, 13.4, 16.4];

function temple({ THREE, builder, at, lathe, baked, smooth, noise, pbr }, stoneMap) {
  const stone = builder(), bare = builder();
  const C = (...v) => new THREE.Color(...v);
  const lapis = C(0x22408e), red = C(0x8e2a14), green = C(0x2c6a4c), gold = C(0xd2a24a), bronze = C(0x7a5226), sand = C(0xcaa878);
  const up = (y0, y1) => (p) => 0.5 + 0.5 * smooth(y0, y1, p.y);
  // Steps of the forecourt.
  for (const [w, h, d, y, z] of [[40, 0.2, 0.6, 0.1, -3.98], [40, 0.2, 2.8, 0.3, -5.5]]) stone.add(new THREE.BoxGeometry(w, h, d, 40, 1, 1), at(0, y, z), { uvScale: 0.25, tint: C(0.96, 0.92, 0.86), occ: (p) => 0.6 + 0.4 * smooth(y - h / 2, y + h / 2, p.y) });
  // Papyrus columns: a bundle of stems, bound below an open flower.
  const H = 4.6, R = 0.56;
  COLUMNS.forEach((x, i) => {
    const z = -5.25, y0 = 0.4;
    stone.add(lathe([[0.86, 0], [0.86, 0.14], [0.8, 0.2], [0, 0.2]], 28), at(x, y0, z), { uvScale: 0.5, tint: sand, occ: () => 0.7 });
    const prof = [];
    for (let k = 0; k <= 12; k++) { const t = k / 12; prof.push([R * (0.86 + 0.18 * Math.sin(Math.min(1, t * 3) * Math.PI * 0.5) - 0.12 * t), 0.2 + t * H]); }
    const g = lathe(prof, 32);
    // stems: ridges round the shaft
    const P = g.attributes.position;
    for (let q = 0; q < P.count; q++) { const a = Math.atan2(P.getZ(q), P.getX(q)), s = 1 + 0.045 * Math.abs(Math.sin(a * 4)); P.setX(q, P.getX(q) * s); P.setZ(q, P.getZ(q) * s); }
    g.computeVertexNormals();
    const U = g.attributes.uv; // the stone picture is 2 m square: wrap it round the shaft at that size
    for (let q = 0; q < U.count; q++) U.setXY(q, U.getX(q) * 1.8, U.getY(q) * 2.4);
    stone.add(g, at(x, y0, z, 0, i * 0.7), { keepUv: true, occ: up(0.4, 1.8) });
    // painted bands where the stems are bound
    for (let b = 0; b < 5; b++) bare.add(new THREE.TorusGeometry(R * 0.76, 0.045, 6, 28), at(x, y0 + 0.2 + H * 0.86 + b * 0.085, z, Math.PI / 2), { tint: [lapis, gold, red, gold, lapis][b], occ: () => 0.9 });
    // the open flower, flaring out, with painted sepals
    const top = y0 + 0.2 + H;
    stone.add(lathe([[R * 0.72, 0], [R * 0.8, 0.12], [R * 1.25, 0.6], [R * 1.62, 1.0], [R * 1.66, 1.06], [0, 1.06]], 32), at(x, top, z), { uvScale: 0.6, tint: C(1.02, 0.98, 0.94), occ: () => 0.82 });
    for (let s = 0; s < 8; s++) {
      const a = (s / 8) * Math.PI * 2;
      bare.add(new THREE.ConeGeometry(0.12, 0.62, 3), at(x + Math.cos(a) * R * 1.0, top + 0.38, z + Math.sin(a) * R * 1.0, -Math.sin(a) * 0.45, 0, Math.cos(a) * 0.45), { tint: s % 2 ? green : lapis, occ: () => 0.85 });
    }
    stone.add(new THREE.BoxGeometry(1.2, 0.3, 1.2), at(x, top + 1.21, z), { uvScale: 0.5, tint: sand, occ: () => 0.8 });
  });
  // The beams over each colonnade, with a painted band and the curved cornice.
  for (const s of [-1, 1]) {
    const x0 = s * 3.7, x1 = s * 17.1, w = Math.abs(x1 - x0), x = (x0 + x1) / 2, y = 6.55;
    stone.add(new THREE.BoxGeometry(w, 0.7, 1.2, Math.ceil(w), 1, 1), at(x, y, -5.25), { uvScale: 0.5, occ: up(y - 0.4, y + 0.3) });
    bare.add(new THREE.BoxGeometry(w, 0.16, 0.04), at(x, y - 0.18, -4.63), { tint: lapis, occ: () => 0.9 });
    for (let k = 0; k < w * 4; k++) bare.add(new THREE.BoxGeometry(0.12, 0.16, 0.045), at(x0 + s * (k / 4 + 0.12), y - 0.18, -4.62), { tint: k % 2 ? red : gold, occ: () => 0.9 });
    const cav = new THREE.BoxGeometry(w + 0.4, 0.55, 1.5, Math.ceil(w), 4, 1), Pc = cav.attributes.position;
    for (let q = 0; q < Pc.count; q++) { const v = Pc.getY(q) / 0.55 + 0.5; Pc.setZ(q, Pc.getZ(q) + (Pc.getZ(q) > 0 ? 0.3 * v * v : 0)); }
    cav.computeVertexNormals();
    stone.add(cav, at(x, y + 0.62, -5.25), { uvScale: 0.5, tint: C(0.98, 0.95, 0.9), occ: (p) => 0.55 + 0.45 * smooth(y + 0.35, y + 0.9, p.y) });
    // a winged sun disc carved in the middle of each beam
    bare.add(new THREE.CylinderGeometry(0.22, 0.22, 0.06, 20), at(x, y + 0.05, -4.62, Math.PI / 2), { tint: red, occ: () => 0.95 });
    for (const t of [-1, 1]) bare.add(new THREE.BoxGeometry(0.9, 0.16, 0.05), at(x + t * 0.62, y + 0.07, -4.62, 0, 0, t * 0.12), { tint: lapis, occ: () => 0.9 });
  }
  // Obelisks either side of the open middle, capped with gold.
  for (const x of [-2.5, 2.5]) {
    const h = 7.2, g = new THREE.BoxGeometry(0.8, h, 0.8, 1, 10, 1), P = g.attributes.position;
    for (let q = 0; q < P.count; q++) { const t = P.getY(q) / h + 0.5, k = 1 - 0.36 * t; P.setX(q, P.getX(q) * k); P.setZ(q, P.getZ(q) * k); }
    g.computeVertexNormals();
    stone.add(g, at(x, 0.4 + h / 2 + 0.5, -5.6), { uvScale: 0.55, tint: C(1.04, 0.98, 0.92), occ: up(0.4, 2.4) });
    stone.add(new THREE.BoxGeometry(1.3, 0.5, 1.3), at(x, 0.65, -5.6), { uvScale: 0.5, tint: sand, occ: () => 0.75 });
    bare.add(new THREE.ConeGeometry(0.37, 0.62, 4), at(x, 0.4 + h + 0.5 + 0.31, -5.6, 0, Math.PI / 4), { tint: gold, occ: () => 1 });
  }
  // Two falcons of Horus on tall plinths, watching the court.
  for (const s of [-1, 1]) {
    const x = s * 18.2, z = -4.9, y = 2.6;
    stone.add(new THREE.BoxGeometry(1.3, 2.2, 1.3), at(x, 0.4 + 1.1, z), { uvScale: 0.5, occ: up(0.4, 2.6) });
    const body = lathe([[0, 0], [0.32, 0.06], [0.42, 0.5], [0.36, 1.0], [0.24, 1.25], [0, 1.3]], 18);
    bare.add(body, at(x, y, z, 0, 0, 0, 1, 1, 0.8), { tint: lapis, occ: up(y, y + 1.2) });
    bare.add(new THREE.SphereGeometry(0.27, 14, 10), at(x - s * 0.04, y + 1.45, z + 0.05), { tint: lapis, occ: () => 0.95 });
    bare.add(new THREE.ConeGeometry(0.09, 0.26, 6), at(x - s * 0.24, y + 1.4, z + 0.05, 0, 0, s * 1.9), { tint: gold, occ: () => 1 });
    bare.add(new THREE.CylinderGeometry(0.2, 0.26, 0.36, 14), at(x, y + 1.78, z), { tint: C(0xeee4d0), occ: () => 0.95 });
    for (const t of [-1, 1]) bare.add(new THREE.BoxGeometry(0.1, 0.9, 0.55), at(x + t * 0.36, y + 0.6, z, 0, 0, t * 0.12), { tint: gold, occ: () => 0.9 });
  }
  // Bronze fire bowls on tall stands.
  for (const [x, , z] of FIRES) {
    bare.add(lathe([[0.3, 0], [0.26, 0.06], [0.07, 0.16], [0.06, 0.92], [0.12, 0.98], [0.34, 1.04], [0.44, 1.18], [0.4, 1.19], [0.3, 1.1], [0, 1.08]], 22), at(x, 0, z), { tint: bronze, fire: 0.45, occ: (p) => 0.5 + 0.5 * smooth(0, 0.9, p.y) });
    bare.add(new THREE.TorusGeometry(0.43, 0.025, 6, 24), at(x, 1.17, z, Math.PI / 2), { tint: gold, fire: 0.3, occ: () => 0.9 });
  }
  // Sand drifted against the steps.
  for (let i = 0; i < 18; i++) {
    const x = -17 + 34 * noise(i + 90), s = 0.5 + 0.9 * noise(i + 91);
    stone.add(new THREE.SphereGeometry(s, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2), at(x, 0.0, -3.72 - 0.2 * noise(i + 92), 0, noise(i) * 3, 0, 1.4, 0.16, 0.5), { uvScale: 0.3, tint: C(1.12, 1.0, 0.82), occ: () => 0.8 });
  }
  return [stone.mesh(baked(stoneMap, { set: pbr('sandstone_blocks_04'), keep: true, normal: 1.2 })), bare.mesh(baked(null))];
}

// A cloth of lapis linen with the Eye of Horus in gold.
function eyeCloth(g) {
  g.fillStyle = '#1b3478';
  g.fillRect(0, 0, 256, 512);
  for (let i = 0; i < 1400; i++) { g.fillStyle = `rgba(${i % 2 ? '60,90,170' : '6,12,40'},0.10)`; g.fillRect((i * 97) % 256, (i * 53) % 512, 1, 8 + (i % 40)); }
  g.strokeStyle = '#d6a74a'; g.lineWidth = 8; g.strokeRect(14, -20, 228, 500);
  g.lineWidth = 3; g.strokeRect(28, -20, 200, 486);
  for (let y = 470; y > 420; y -= 16) { g.fillStyle = y % 32 ? '#9a2a16' : '#d6a74a'; g.fillRect(28, y, 200, 8); }
  g.save(); g.translate(128, 210); g.fillStyle = g.strokeStyle = '#e0b155';
  g.lineWidth = 9; g.lineCap = 'round';
  g.beginPath(); g.moveTo(-70, -40); g.quadraticCurveTo(0, -78, 72, -44); g.stroke();       // brow
  g.beginPath(); g.moveTo(-74, 0); g.quadraticCurveTo(0, -50, 80, -4); g.quadraticCurveTo(0, 40, -74, 0); g.stroke(); // eye
  g.beginPath(); g.arc(2, -4, 18, 0, 7); g.fill();
  g.beginPath(); g.moveTo(-18, 22); g.lineTo(-30, 96); g.stroke();                              // the falling mark
  g.beginPath(); g.moveTo(26, 20); g.quadraticCurveTo(70, 60, 40, 96); g.quadraticCurveTo(14, 104, 22, 80); g.stroke(); // the spiral
  g.restore();
}

export const nile = {
  id: 'nile', name: 'The Nile', place: 'The court of Horus at dusk', about: 'A temple of Horus on the river at sunset, the pyramids black against the sun on the far bank.', backdrop: 'nile', fires: FIRES,
  light: { sunDir: [-0.55, 0.42, 0.7], backDir: [-0.7, 0.18, -0.65], sun: 0xffd2a0, back: 0xff9a4a, sky: 0x8a86b8, ground: 0xb08a62, fire: 0xff9a40, key: [0xffd8aa, 2.4], rim: [0xffa25a, 2.4], hemi: [0xa8a4d4, 0xa98460, 1.9] },
  dais: { stone: '#b48a58', band: '#1d3478', line: '#e2c27a', motif: 'lotus', side: 0xa47e52 },
  floor: (load, pbr) => ({ map: load('nile-floor', { fine: true }), border: load('nile-border', { fine: true }), tile: 4.8, borderTile: 2.0, gloss: 0.18, borderGloss: 0.3, shade: [0.5, 0.46, 0.56], sheen: [0.66, 0.4, 0.2], pbr: { set: pbr('sandstone_blocks_08'), repeat: 2, normal: 1.1 } }),
  post: { haze: 0xd59a68, hazeAmount: 0.12, saturation: 1.06, contrast: 1.08, glow: 0.6, threshold: 0.75 },
  build(kit, load) {
    const { canvas, cloth, flames, drifting } = kit;
    const [stone, bare] = temple(kit, load('nile-stone'));
    const cloths = cloth(canvas(256, 512, eyeCloth, false), 1.05, 2.6, [-11.9, -5.9, 5.9, 11.9].map((x) => [x, 6.1, -4.55]));
    const fire = flames(FIRES.map(([x, , z]) => [x, 1.15, z, 0.85]));
    const dust = drifting({ count: 70, color: [1, 0.78, 0.45], color2: [1, 0.9, 0.7], size: 0.016, fall: 0.03, drift: 0.6, sway: 0.4, box: [13, 4, 5.4], z: -0.4 });
    stone.name = 'temple'; bare.name = 'paint'; cloths.root.name = 'banners'; fire.name = 'flames'; dust.name = 'dust';
    return { solid: [stone, bare, cloths.root], air: [fire, dust], clocks: [cloths.time] };
  },
};
