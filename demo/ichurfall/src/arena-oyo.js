// Oyo: the Alaafin's forecourt, with Sango's storm coming over the savanna.
// Backdrop: tools/paint_oyo.py. Floor, cowrie border, mud wall and thatch:
// tools/paint_grounds2.py.

const FIRES = [[-5.7, 1.1, -3.35], [0.0, 1.1, -3.5], [5.9, 1.1, -3.35]];

function forecourt({ THREE, builder, at, lathe, baked, smooth, noise, pbr }, mud, straw) {
  const wall = builder(), thatch = builder(), bare = builder();
  const C = (...v) => new THREE.Color(...v);
  const wood = C(0x5a3018), dark = C(0x2c160b), ochre = C(0xb8742c), white = C(0xd8c8a4), indigo = C(0x27306e), red = C(0x8c2a16), clay = C(0x7c3a20), gold = C(0xc08a30);
  // Mud courses, rounded at the top; the texture's moulded band runs at chest height.
  const mudWall = (x0, x1, h, z, d = 0.6) => {
    const w = x1 - x0, g = new THREE.BoxGeometry(w, h, d, Math.ceil(w * 2), 8, 4), P = g.attributes.position, U = g.attributes.uv, N = g.attributes.normal;
    for (let i = 0; i < P.count; i++) {
      const px = P.getX(i), py = P.getY(i), pz = P.getZ(i), top = smooth(h * 0.32, h * 0.5, py);
      U.setXY(i, (px + (x0 + x1) / 2) / 2 + (Math.abs(N.getX(i)) > 0.5 ? pz / 2 : 0), Math.abs(N.getY(i)) > 0.5 ? 0.98 : 0.02 + 0.96 * (py / h + 0.5));
      P.setZ(i, pz * (1 - 0.22 * top * top) + (noise(Math.round(px * 2) + Math.round(py * 3) * 17) - 0.5) * 0.03);
      P.setY(i, py + (py > h / 2 - 0.01 ? -0.08 * Math.pow(Math.abs(pz) / (d / 2), 2) : 0));
    }
    g.computeVertexNormals();
    wall.add(g, at((x0 + x1) / 2, 0.3 + h / 2, z), { keepUv: true, occ: (p) => 0.5 + 0.5 * smooth(0.25, 1.0, p.y) });
  };
  // Steps of beaten earth.
  for (const [w, h, d, y, z] of [[38, 0.16, 0.6, 0.08, -3.98], [38, 0.16, 2.6, 0.23, -5.4]]) wall.add(new THREE.BoxGeometry(w, h, d, 40, 1, 1), at(0, y, z), { uvScale: 0.12, tint: C(0.92, 0.88, 0.84), occ: (p) => 0.6 + 0.4 * smooth(y - h / 2, y + h / 2, p.y) });
  // The low outer wall, open in the middle so the palace shows over it.
  mudWall(-18, -7.4, 1.2, -6.0);
  mudWall(-7.6, 8.2, 0.74, -6.1);
  mudWall(8.0, 18, 1.2, -6.0);
  for (let i = 0; i < 46; i++) { // clay horns along the top
    const x = -17.6 + i * 0.78, low = x > -7.5 && x < 8.1;
    wall.add(new THREE.ConeGeometry(0.16, 0.34, 7), at(x, (low ? 0.74 : 1.2) + 0.42, low ? -6.1 : -6.0), { uvScale: 0.5, tint: C(0.95, 0.9, 0.86), occ: () => 0.92 });
  }
  // Carved veranda posts: an elder, a horseman, a mother with a bowl, stacked between drums.
  const turn = (pts, seg, x, y, z, o) => bare.add(lathe(pts, seg), at(x, y, z), { tint: wood, occ: () => 0.9, ...o });
  const ball = (r, x, y, z, o = {}, s = [1, 1, 1]) => bare.add(new THREE.SphereGeometry(r, 12, 9), at(x, y, z, 0, 0, 0, ...s), { tint: wood, occ: () => 0.92, ...o });
  const limb = (a, b, r, o = {}) => {
    const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize());
    bare.add(new THREE.CylinderGeometry(r * 0.85, r, d.length(), 8), new THREE.Matrix4().compose(A.add(B).multiplyScalar(0.5), q, new THREE.Vector3(1, 1, 1)), { tint: wood, occ: () => 0.88, ...o });
  };
  const figure = (x, y, z, kind) => {
    const f = z + 0.06, skin = { tint: C(0x6a3c1e) };
    // legs, body, arms, a long head with a crest, eyes
    for (const s of [-1, 1]) { limb([x + s * 0.11, y, f], [x + s * 0.13, y + 0.30, f + 0.05], 0.075, skin); limb([x + s * 0.13, y + 0.30, f + 0.05], [x + s * 0.10, y + 0.52, f], 0.085, skin); }
    turn([[0.15, 0], [0.18, 0.12], [0.15, 0.34], [0.19, 0.48], [0.09, 0.56]], 14, x, y + 0.48, f, { tint: C(0x7a4822) });
    for (let i = 0; i < 4; i++) bare.add(new THREE.TorusGeometry(0.172 - 0.004 * i, 0.016, 5, 18), at(x, y + 0.52 + i * 0.07, f, Math.PI / 2), { tint: [ochre, dark][i % 2], occ: () => 0.9 });
    for (const s of [-1, 1]) {
      const hand = kind === 2 ? [x + s * 0.13, y + 0.74, f + 0.24] : [x + s * 0.12, y + 0.80, f + 0.22];
      limb([x + s * 0.19, y + 0.93, f], [x + s * 0.26, y + 0.72, f + 0.05], 0.05, skin);
      limb([x + s * 0.26, y + 0.72, f + 0.05], hand, 0.045, skin);
    }
    ball(0.14, x, y + 1.18, f + 0.03, skin, [0.9, 1.25, 1.0]);
    ball(0.05, x, y + 1.14, f + 0.17, skin, [0.8, 0.9, 1]);
    for (const s of [-1, 1]) { ball(0.036, x + s * 0.06, y + 1.21, f + 0.145, { tint: C(0x8a5a30) }, [1.1, 0.6, 0.7]); ball(0.034, x + s * 0.06, y + 1.21, f + 0.155, { tint: dark }, [1.0, 0.22, 0.7]); }
    if (kind === 0) turn([[0.14, 0], [0.12, 0.10], [0.05, 0.26], [0, 0.30]], 12, x, y + 1.28, f, { tint: C(0x4a2a14) });
    if (kind === 1) { // Sango's double axe on the head
      for (const s of [-1, 1]) bare.add(new THREE.ConeGeometry(0.13, 0.3, 4), at(x + s * 0.17, y + 1.44, f, 0, 0, s * -1.57, 1, 1, 0.5), { tint: ochre, occ: () => 0.95 });
      limb([x, y + 1.3, f], [x, y + 1.5, f], 0.04, { tint: ochre });
    }
    if (kind === 2) { turn([[0.05, 0], [0.16, 0.06], [0.2, 0.14], [0.17, 0.13], [0, 0.08]], 14, x, y + 0.72, f + 0.22, { tint: ochre }); turn([[0.15, 0], [0.17, 0.08], [0.1, 0.18], [0, 0.22]], 12, x, y + 1.3, f, { tint: C(0x4a2a14) }); }
  };
  const post = (x, h, kind) => {
    const z = -4.95;
    bare.add(new THREE.CylinderGeometry(0.2, 0.24, h, 16, 8), at(x, 0.3 + h / 2, z), { tint: wood, occ: (p) => 0.5 + 0.5 * smooth(0.3, 1.4, p.y) });
    turn([[0.36, 0], [0.4, 0.06], [0.4, 0.22], [0.3, 0.3], [0.25, 0.34]], 18, x, 0.3, z, { tint: dark });
    for (let i = 0; i < 3; i++) bare.add(new THREE.TorusGeometry(0.245, 0.035, 6, 20), at(x, 0.3 + 0.48 + i * 0.1, z, Math.PI / 2), { tint: [white, indigo, red][i], occ: () => 0.9 });
    turn([[0.3, 0], [0.34, 0.05], [0.34, 0.12], [0.26, 0.17]], 18, x, 1.02, z + 0.06, { tint: dark });
    figure(x, 1.2, z + 0.16, kind);
    for (let i = 0; i < 5; i++) bare.add(new THREE.TorusGeometry(0.225, 0.03, 6, 20), at(x, h - 0.15 + i * 0.1, z, Math.PI / 2), { tint: [ochre, dark, white, dark, ochre][i], occ: () => 0.85 });
    // chevrons cut up the shaft
    for (let r = 0; r < 4; r++) for (let a = 0; a < 6; a++) bare.add(new THREE.TetrahedronGeometry(0.06), at(x + Math.sin(a * 1.047 + r * 0.5) * 0.2, 2.8 + r * 0.16, z + Math.cos(a * 1.047 + r * 0.5) * 0.2, 0.6, a, 0.4), { tint: r % 2 ? ochre : white, occ: () => 0.85 });
    turn([[0.22, 0], [0.34, 0.1], [0.36, 0.2]], 16, x, 0.3 + h, z, { tint: dark });
  };
  // Deep thatched porches either side; the middle is open sky.
  const porch = (x0, x1, kinds) => {
    const n = kinds.length, h = 3.5, w = x1 - x0, cx = (x0 + x1) / 2;
    kinds.forEach((k, i) => post(x0 + 0.5 + ((w - 1) * i) / (n - 1), h, k));
    bare.add(new THREE.BoxGeometry(w + 0.5, 0.24, 0.34, 8, 1, 1), at(cx, 4.08, -4.95), { tint: wood, occ: () => 0.8 });
    for (let i = 0; i < w * 2.6; i++) bare.add(new THREE.BoxGeometry(0.2, 0.15, 0.03), at(x0 + i / 2.6 + 0.1, 4.08, -4.765, 0, 0, 0.785), { tint: i % 2 ? white : red, occ: () => 0.9 });
    // the roof: a steep front slope, ragged at the eave
    const g = new THREE.PlaneGeometry(w + 1.5, 1, Math.round(w * 7), 8), P = g.attributes.position, U = g.attributes.uv;
    for (let i = 0; i < P.count; i++) {
      const px = P.getX(i), v = P.getY(i) + 0.5, rag = v < 0.01 ? -0.10 * noise(Math.round(px * 7) + 5) - 0.04 : 0, sag = -0.06 * Math.sin(v * 3.14);
      P.setXYZ(i, px * (1 - 0.06 * v), 3.86 + v * 2.2 + rag + sag, -4.15 - v * 1.5 + 0.05 * (noise(Math.round(px * 3) + Math.round(v * 8) * 31) - 0.5));
      U.setXY(i, px / 1.7, v * 1.25);
    }
    g.computeVertexNormals();
    thatch.add(g, at(cx, 0, 0), { keepUv: true, occ: (p) => 0.75 + 0.35 * smooth(3.8, 5.6, p.y) });
    // its thick cut edge underneath
    const e = new THREE.BoxGeometry(w + 1.4, 0.18, 0.5, Math.round(w * 5), 1, 1), E = e.attributes.position, V = e.attributes.uv;
    for (let i = 0; i < E.count; i++) { if (E.getY(i) < 0) E.setY(i, E.getY(i) - 0.08 * noise(Math.round(E.getX(i) * 5) + 9)); V.setXY(i, E.getX(i) / 0.8, 0.5 + E.getY(i)); }
    thatch.add(e, at(cx, 3.84, -4.36, 0.2), { keepUv: true, tint: C(0.6, 0.56, 0.5), occ: () => 0.55 });
    mudWall(x0 - 0.3, x1 + 0.3, 3.1, -6.6, 0.5);
  };
  porch(-15.2, -8.6, [0, 1, 2]);
  porch(9.0, 15.6, [2, 0, 1]);
  // Four posts stand alone along the court, the old kings'.
  post(-6.6, 3.2, 1); post(-2.5, 2.9, 0); post(3.0, 2.9, 2); post(7.1, 3.2, 1);
  for (const x of [-6.6, -2.5, 3.0, 7.1]) {
    const y = x < -6 || x > 7 ? 3.86 : 3.56;
    for (const s of [-1, 1]) bare.add(new THREE.ConeGeometry(0.22, 0.56, 4), at(x + s * 0.3, y + 0.1, -4.95, 0, 0, s * -1.57, 1, 1, 0.45), { tint: ochre, occ: () => 0.95 });
    bare.add(new THREE.SphereGeometry(0.13, 12, 8), at(x, y + 0.1, -4.95), { tint: gold, occ: () => 0.95 });
  }
  // Poles the dyed cloths hang from, lashed to the posts.
  for (const [a, b] of [[-6.75, -2.35], [2.85, 7.25]]) {
    limb([a, 3.36, -5.06], [b, 3.36, -5.06], 0.05, { tint: wood });
    for (const x of [a + 0.15, b - 0.15]) for (let i = -1; i <= 1; i++) bare.add(new THREE.TorusGeometry(0.075, 0.022, 5, 12), at(x + i * 0.06, 3.36, -5.06, 0, Math.PI / 2), { tint: ochre, occ: () => 0.9 });
  }
  // Pots, calabashes, drums.
  const pot = (x, z, s, tint) => bare.add(lathe([[0.16, 0], [0.34, 0.12], [0.42, 0.32], [0.36, 0.5], [0.2, 0.6], [0.18, 0.66], [0.27, 0.74], [0.24, 0.75], [0.14, 0.66], [0, 0.64]], 22), at(x, 0, z, 0, 0, 0, s, s, s), { tint, occ: (p) => 0.5 + 0.5 * smooth(0, 0.45, p.y) });
  const drum = (x, z, s) => {
    bare.add(lathe([[0.3, 0], [0.31, 0.05], [0.1, 0.42], [0.31, 0.79], [0.3, 0.84]], 18), at(x, 0.0, z, 0, 0, 0, s, s, s), { tint: ochre, occ: (p) => 0.55 + 0.45 * smooth(0, 0.6, p.y) });
    bare.add(new THREE.CylinderGeometry(0.31 * s, 0.31 * s, 0.05 * s, 18), at(x, 0.84 * s, z), { tint: white, occ: () => 0.95 });
    for (let i = 0; i < 14; i++) { const a = (i / 14) * 6.283; for (const u of [-1, 1]) { const y0 = 0.42 * s, y1 = (0.42 + u * 0.39) * s; limb([x + Math.cos(a) * 0.13 * s, y0, z + Math.sin(a) * 0.13 * s], [x + Math.cos(a) * 0.31 * s, y1, z + Math.sin(a) * 0.31 * s], 0.012 * s, { tint: dark }); } }
  };
  for (const [x, z, s, t] of [[-7.6, -3.85, 1.15, clay], [-8.35, -3.95, 0.8, dark], [-4.2, -3.9, 0.7, clay], [4.5, -3.9, 0.95, dark], [5.1, -4.0, 0.6, clay], [8.2, -3.85, 1.2, clay], [8.95, -3.95, 0.75, ochre], [1.5, -3.95, 0.5, ochre]]) pot(x, z, s, t);
  drum(-3.5, -3.85, 0.95); drum(-1.6, -3.95, 0.7); drum(3.7, -3.85, 0.85);
  // Fire bowls on clay stands.
  for (const [x, , z] of FIRES) {
    bare.add(lathe([[0.3, 0], [0.26, 0.1], [0.15, 0.3], [0.12, 0.55], [0.2, 0.72], [0.36, 0.84], [0.42, 0.98], [0.38, 0.99], [0.3, 0.9], [0, 0.86]], 22), at(x, 0, z), { tint: clay, fire: 0.45, occ: (p) => 0.5 + 0.5 * smooth(0, 0.6, p.y) });
    for (let i = 0; i < 2; i++) bare.add(new THREE.TorusGeometry(i ? 0.14 : 0.39, 0.022, 6, 24), at(x, i ? 0.46 : 0.93, z, Math.PI / 2), { tint: white, fire: 0.3, occ: () => 0.85 });
  }
  return [bare.mesh(baked(null)), wall.mesh(baked(mud, { set: pbr('red_plaster_weathered'), keep: true, normal: 1.3 })), thatch.mesh(baked(straw, { set: pbr('thatch_roof_angled'), repeat: 1, normal: 1.5 }))];
}

// Adire: indigo cloth, resist-dyed.
function adire(g, noise) {
  g.fillStyle = '#0c1130';
  g.fillRect(0, 0, 256, 512);
  for (let i = 0; i < 1500; i++) { g.fillStyle = `rgba(${noise(i) > 0.5 ? '70,90,190' : '4,6,24'},0.12)`; g.fillRect(noise(i + 3) * 256, noise(i + 9) * 512, 1, 6 + noise(i + 5) * 50); }
  const pale = '#6f7eb4';
  g.strokeStyle = g.fillStyle = pale;
  g.lineWidth = 3.4;
  for (let j = 0; j < 8; j++) for (let i = 0; i < 4; i++) {
    const x = i * 64, y = j * 64, cx = x + 32, cy = y + 32, k = (i * 3 + j * 5) % 5;
    g.strokeRect(x + 3, y + 3, 58, 58);
    if (k === 0) for (let r = 5; r < 27; r += 6) { g.beginPath(); g.arc(cx, cy, r, 0, 7); g.stroke(); }
    else if (k === 1) for (let q = 0; q < 8; q++) { g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.cos(q * 0.785) * 25, cy + Math.sin(q * 0.785) * 25); g.stroke(); }
    else if (k === 2) for (let q = -24; q <= 24; q += 8) { g.beginPath(); for (let t = -25; t <= 25; t += 5) g[t === -25 ? 'moveTo' : 'lineTo'](cx + t, cy + q + (Math.round((t + 25) / 5) % 2 ? 4 : -4)); g.stroke(); }
    else if (k === 3) for (let a = -20; a <= 20; a += 10) for (let b = -20; b <= 20; b += 10) { g.beginPath(); g.arc(cx + a, cy + b, 2.6, 0, 7); g.fill(); }
    else { g.beginPath(); for (let t = 0; t < 1; t += 0.02) { const an = t * 19, r = 25 * (1 - t); g[t ? 'lineTo' : 'moveTo'](cx + Math.cos(an) * r, cy + Math.sin(an) * r); } g.stroke(); }
  }
}

export const oyo = {
  id: 'oyo', name: 'Oyo', place: 'The king’s forecourt as the storm breaks', about: 'The palace court of the thunder king, red earth underfoot and a storm walking in over the hills.', backdrop: 'oyo', fires: FIRES,
  light: { sunDir: [0.45, 0.58, 0.68], backDir: [0.75, 0.2, -0.55], sun: 0xffe9cf, back: 0xf08a4a, sky: 0xb4b6ce, ground: 0xa8927e, fire: 0xff8a32, key: [0xffd9ac, 2.45], rim: [0xff8a48, 2.3], hemi: [0xa9aed2, 0xa06a4c, 1.9] },
  dais: { stone: '#8a4f34', band: '#1c2350', line: '#e2d2a8', motif: 'shell', side: 0x84472c },
  floor: (load, pbr) => ({ map: load('oyo-floor', { fine: true }), border: load('oyo-border', { fine: true }), tile: 4.4, borderTile: 1.9, gloss: 0.22, borderGloss: 0.4, shade: [0.46, 0.46, 0.58], sheen: [0.62, 0.28, 0.12], pbr: { set: pbr('red_laterite_soil_stones'), repeat: 1.8, normal: 1.2 } }),
  post: { haze: 0x8e8078, hazeAmount: 0.28, saturation: 1.0, contrast: 1.07, glow: 0.85 },
  build(kit, load) {
    const { canvas, cloth, flames, drifting, noise } = kit;
    const [bare, wall, thatch] = forecourt(kit, load('oyo-wall'), load('oyo-thatch'));
    const cloths = cloth(canvas(256, 512, (g) => adire(g, noise), false), 1.1, 2.2, [[-11.9, 3.95, -5.2], [12.3, 3.95, -5.2], [-4.55, 3.35, -5.1], [5.05, 3.35, -5.1]]);
    const fire = flames(FIRES.map(([x, , z]) => [x, 0.95, z, 0.9]));
    const dust = drifting({ count: 60, color: [1, 0.66, 0.36], color2: [1, 0.85, 0.6], size: 0.018, fall: 0.05, drift: 0.55, sway: 0.4, box: [13, 4, 5.4], z: -0.4 });
    bare.name = 'bare'; wall.name = 'wall'; thatch.name = 'thatch'; cloths.root.name = 'banners'; fire.name = 'flames'; dust.name = 'dust';
    return { solid: [bare, wall, thatch, cloths.root], air: [fire, dust], clocks: [cloths.time] };
  },
};
