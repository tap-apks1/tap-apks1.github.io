// Sets built for the story alone: thrones, the Hall of the Gods on Olympus,
// and the mountain path the titans climb. Everything in metres.
import * as THREE from 'three';
import { metalBall, highQuality } from './characters.js';

const tex = new THREE.TextureLoader();
const cache = new Map();
function map(name, repeat = 1) {
  if (!cache.has(name)) { const t = tex.load(`assets/${name}.webp`); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent) ? 2 : 4; cache.set(name, t); }
  const t = cache.get(name).clone();
  t.repeat.set(repeat, repeat);
  t.needsUpdate = true;
  return t;
}
const lambert = (o) => new THREE.MeshLambertMaterial(o);

// With High quality: photographed materials (assets/pbr, from Poly Haven),
// metal that reflects the room, and velvet. Otherwise flat paint and a painted shine.
const photos = new Map();
function photo(name, kind, repeat) {
  const key = `${name}-${kind}`;
  if (!photos.has(key)) {
    const t = tex.load(`assets/pbr/${key}.webp`);
    t.colorSpace = kind === 'diff' ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent) ? 2 : 8;
    photos.set(key, t);
  }
  const t = photos.get(key).clone();
  t.repeat.set(repeat, repeat);
  t.needsUpdate = true;
  return t;
}
/** A photographed surface, or in its place the flat one given. */
function surface(name, { repeat = 1, color = 0xffffff, rough = 1, normal = 1 } = {}, flat = null) {
  if (!highQuality()) return flat ?? lambert({ color });
  const m = new THREE.MeshStandardMaterial({ color, roughness: rough, map: photo(name, 'diff', repeat), normalMap: photo(name, 'nor', repeat), roughnessMap: photo(name, 'arm', repeat), aoMap: photo(name, 'arm', repeat) });
  m.normalScale.setScalar(normal);
  return m;
}
const metal = (color, rough = 0.3) => (highQuality() ? new THREE.MeshStandardMaterial({ color, metalness: 1, roughness: rough }) : new THREE.MeshMatcapMaterial({ matcap: metalBall(), color }));
const velvet = (color) => (highQuality() ? new THREE.MeshPhysicalMaterial({ color, roughness: 0.9, sheen: 1, sheenRoughness: 0.45, sheenColor: new THREE.Color(color).multiplyScalar(1.8) }) : lambert({ color }));
const lacquer = (color) => (highQuality() ? new THREE.MeshPhysicalMaterial({ color, roughness: 0.4, clearcoat: 1, clearcoatRoughness: 0.12 }) : lambert({ color }));
const lathe = (pts, n = 24) => new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), n);
/** Texture coordinates in metres on boxes and planes, so a photographed surface keeps its grain at any size. */
function metres(geo) {
  const p = geo.parameters, U = geo.attributes.uv;
  if (geo.type === 'PlaneGeometry') { for (let i = 0; i < U.count; i++) U.setXY(i, U.getX(i) * p.width, U.getY(i) * p.height); return; }
  if (geo.type !== 'BoxGeometry') return;
  const faces = [[p.depth, p.height], [p.depth, p.height], [p.width, p.depth], [p.width, p.depth], [p.width, p.height], [p.width, p.height]];
  for (const [f, [w, h]] of faces.entries()) for (const g of [geo.groups[f]]) {
    const idx = geo.index, seen = new Set();
    for (let k = g.start; k < g.start + g.count; k++) { const i = idx.getX(k); if (seen.has(i)) continue; seen.add(i); U.setXY(i, U.getX(i) * w, U.getY(i) * h); }
  }
}
function mesh(geo, mat, x = 0, y = 0, z = 0, o = {}) {
  if (mat.isMeshStandardMaterial && mat.normalMap) metres(geo);
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  if (o.rx) m.rotation.x = o.rx;
  if (o.ry) m.rotation.y = o.ry;
  if (o.rz) m.rotation.z = o.rz;
  m.castShadow = m.receiveShadow = true;
  return m;
}

/**
 * A throne for each realm. seat: height of the seat top; it faces +z.
 * style: olympus (marble and gold, tall, an eagle), asgard (carved oak and iron),
 * oyo (carved wood, red and indigo), huaguo (red lacquer and gold), nile (gold and lapis).
 */
/** A marble arch: flat bottom, straight sides, a rounded top. */
function arch(w, h, rise) {
  const a = new THREE.Shape();
  a.moveTo(-w / 2, 0); a.lineTo(w / 2, 0); a.lineTo(w / 2, h - rise);
  a.bezierCurveTo(w / 2, h - rise * 0.25, w * 0.22, h, 0, h);
  a.bezierCurveTo(-w * 0.22, h, -w / 2, h - rise * 0.25, -w / 2, h - rise);
  a.closePath();
  return a;
}
/** A gilt bead moulding along an outline. */
function bead(shape, r, z) {
  const pts = shape.getSpacedPoints(80).map((p) => new THREE.Vector3(p.x, p.y, z));
  return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, true), 160, r, 6, true);
}
/** A turned post: plinth, ring, a shaft that swells and tapers, a capital and a ball finial. */
function turned(h, r = 0.05) {
  return lathe([[0, 0], [r * 1.5, 0], [r * 1.5, 0.05], [r * 1.15, 0.07], [r * 1.25, 0.1], [r * 0.85, 0.13], [r, h * 0.35], [r * 0.8, h * 0.8], [r * 1.25, h - 0.08], [r * 1.4, h - 0.05], [r * 1.4, h], [0, h]], 20);
}
/** A lion's paw: a pad and four toes. */
function paw(mat, x, z) {
  const g = new THREE.Group();
  g.add(mesh(new THREE.SphereGeometry(0.06, 12, 8), mat, 0, 0.045, 0));
  for (let k = 0; k < 4; k++) g.add(mesh(new THREE.SphereGeometry(0.028, 8, 6), mat, (k - 1.5) * 0.034, 0.025, 0.05));
  g.position.set(x, 0, z);
  return g;
}

export function createThrone(style, seat = 0.5, scale = 1, rests = null) {
  const g = new THREE.Group();
  // every realm's throne is carved from its own marble
  const marble = (color, fallback) => surface('marble_01', { repeat: 0.8, color, rough: 0.8, normal: 1.1 }, lambert({ map: map('marble', 0.6), color: fallback ?? color }));
  const P = {
    olympus: { body: marble(0xf2ece2), base: marble(0xc8bcae), trim: metal(0xe0b05a, 0.28), back: 2.3, cushion: 0x7a1424 },
    asgard: { body: marble(0xb4bcc4), base: marble(0x7a828c), trim: metal(0xa8b0b8, 0.4), back: 1.6, cushion: 0x24405e },
    oyo: { body: marble(0xb88a6a), base: marble(0x6e4a34), trim: metal(0xc08a30, 0.35), back: 1.5, cushion: 0x8c2a16 },
    huaguo: { body: marble(0xb84a3a), base: marble(0x6a2018), trim: metal(0xe6b558, 0.25), back: 1.6, cushion: 0xd9a64a },
    nile: { body: marble(0xeadcb8), base: marble(0xb09a70), trim: metal(0xd8a849, 0.3), accent: surface('sandstone_blocks_04', { repeat: 0.5, color: 0x3050b0, rough: 0.6 }, lambert({ color: 0x22408e })), back: 1.5, cushion: 0x22408e },
    hades: { body: marble(0x4a4450, 0x5a5460), base: marble(0x2a2630, 0x3a3640), trim: metal(0xc4c6cc, 0.35), back: 2.0, cushion: 0x2a1530 },
  }[style];
  const W = 0.82, D = 0.62, s = seat;
  // the seat: a stepped plinth, a panelled front with a gilt frame, a moulded lip, the cushion
  g.add(mesh(new THREE.BoxGeometry(W + 0.12, 0.07, D + 0.1), P.base, 0, 0.035, -0.05));
  g.add(mesh(new THREE.BoxGeometry(W - 0.02, s - 0.2, D - 0.04), P.body, 0, 0.07 + (s - 0.2) / 2, -0.05));
  g.add(mesh(new THREE.BoxGeometry(W + 0.06, 0.07, D + 0.06), P.body, 0, s - 0.1, -0.05));
  g.add(mesh(new THREE.BoxGeometry(W + 0.08, 0.02, D + 0.08), P.trim, 0, s - 0.14, -0.05));
  if (s > 0.35) {
    const panel = new THREE.Shape(); const pw = W - 0.2, ph = s - 0.34;
    panel.moveTo(-pw / 2, 0); panel.lineTo(pw / 2, 0); panel.lineTo(pw / 2, ph); panel.lineTo(-pw / 2, ph); panel.closePath();
    const f = mesh(bead(panel, 0.01, 0), P.trim, 0, 0.13, D / 2 - 0.06);
    g.add(f);
  }
  g.add(mesh(new THREE.BoxGeometry(W - 0.06, 0.1, D - 0.04), velvet(P.cushion), 0, s - 0.03, -0.04));
  // the back: an arch of carved marble, a velvet inset, a gilt bead around it
  const back = P.back, rise = Math.min(0.42, back * 0.22);
  const bg = new THREE.ExtrudeGeometry(arch(W, back, rise), { depth: 0.12, bevelEnabled: true, bevelThickness: 0.025, bevelSize: 0.025, bevelSegments: 3, curveSegments: 24 });
  g.add(mesh(bg, P.body, 0, s - 0.1, -0.42));
  const inset = arch(W - 0.24, back - 0.4, rise * 0.8);
  g.add(mesh(new THREE.ExtrudeGeometry(inset, { depth: 0.02, bevelEnabled: false, curveSegments: 24 }), velvet(P.cushion), 0, s + 0.02, -0.29));
  g.add(mesh(bead(inset, 0.014, 0), P.trim, 0, s + 0.02, -0.27));
  g.add(mesh(bead(arch(W + 0.03, back + 0.03, rise), 0.012, 0), P.trim, 0, s - 0.115, -0.28));
  for (const x of [-1, 1]) {
    // turned posts either side of the back, each with a gilt finial
    const ph = back - rise + 0.05;
    g.add(mesh(turned(ph, 0.05), P.body, x * (W / 2 + 0.02), s - 0.1, -0.36));
    g.add(mesh(new THREE.SphereGeometry(0.06, 14, 10), P.trim, x * (W / 2 + 0.02), s - 0.1 + ph + 0.05, -0.36));
    // the arm: a rounded rest ending in a scroll, on a turned baluster; made to lie under the sitter's forearms when we know where they are
    const r = rests?.[x < 0 ? 'R' : 'L'] ?? { x: x * (W / 2 - 0.02), y: s + 0.3, z0: -0.33, z1: D / 2 - 0.02 };
    const len = r.z1 - r.z0, mid = (r.z0 + r.z1) / 2;
    const rest = mesh(new THREE.CapsuleGeometry(0.05, Math.max(0.01, len - 0.1), 4, 12), P.body, r.x, r.y - 0.05, mid, { rx: Math.PI / 2 });
    rest.scale.set(1.25, 1, 0.9);
    g.add(rest);
    g.add(mesh(new THREE.BoxGeometry(0.14, 0.015, len - 0.08), P.trim, r.x, r.y - 0.005, mid - 0.02));
    g.add(mesh(new THREE.TorusGeometry(0.055, 0.024, 8, 18, Math.PI * 1.6), P.trim, r.x, r.y - 0.08, r.z1 - 0.01, { ry: Math.PI / 2, rz: 0.4 }));
    const bh = Math.max(0.05, r.y - 0.1 - (s - 0.1));
    g.add(mesh(turned(bh, 0.035), P.body, r.x, s - 0.1, r.z1 - 0.08));
    if (Math.abs(r.x) > W / 2 + 0.02) g.add(mesh(new THREE.BoxGeometry(Math.abs(r.x) - W / 2 + 0.06, 0.08, 0.12), P.body, (r.x + x * W / 2) / 2, r.y - 0.05, r.z0 + 0.06)); // a bracket out to a wide arm
    // lion's paws in front, plain feet behind
    g.add(paw(P.trim, x * (W / 2 - 0.02), D / 2 - 0.04));
    g.add(mesh(new THREE.SphereGeometry(0.055, 10, 8), P.trim, x * (W / 2 - 0.02), 0.045, -D / 2 - 0.08));
  }
  const top = s + back - 0.1;
  if (style === 'olympus') {
    // a gilt eagle with spread wings on the crest
    g.add(mesh(new THREE.SphereGeometry(0.12, 14, 10), P.trim, 0, top + 0.16, -0.36));
    for (const x of [-1, 1]) g.add(mesh(new THREE.BoxGeometry(0.55, 0.12, 0.05), P.trim, x * 0.3, top + 0.22, -0.36, { rz: x * 0.35 }));
    g.add(mesh(new THREE.ConeGeometry(0.06, 0.16, 6), P.trim, 0, top + 0.12, -0.24, { rx: Math.PI / 2 }));
  } else if (style === 'nile') {
    // a winged sun disc: a red sun in a gold ring, a cobra either side, wings of lapis and gold feathers
    g.add(mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.05, 32), lambert({ color: 0xc0381a, emissive: 0x501008 }), 0, top + 0.22, -0.34, { rx: Math.PI / 2 }));
    g.add(mesh(new THREE.TorusGeometry(0.21, 0.025, 8, 32), metal(0xe0b05a), 0, top + 0.22, -0.31));
    for (const x of [-1, 1]) {
      g.add(mesh(new THREE.ConeGeometry(0.035, 0.18, 6), metal(0xe0b05a), x * 0.24, top + 0.2, -0.32));
      for (let k = 0; k < 4; k++) g.add(mesh(new THREE.BoxGeometry(0.62 - k * 0.1, 0.05, 0.03), k % 2 ? metal(0xe0b05a) : P.accent, x * (0.52 - k * 0.04), top + 0.28 - k * 0.055, -0.36, { rz: x * (0.18 - k * 0.04) }));
    }
  } else if (style === 'huaguo') {
    g.add(mesh(new THREE.BoxGeometry(W + 0.5, 0.12, 0.2), P.trim, 0, top + 0.06, -0.36));
    for (const x of [-1, 1]) g.add(mesh(new THREE.ConeGeometry(0.08, 0.28, 6), P.trim, x * (W / 2 + 0.25), top + 0.2, -0.36, { rz: -x * 0.6 }));
  } else if (style === 'asgard') {
    for (const x of [-1, 1]) g.add(mesh(new THREE.ConeGeometry(0.07, 0.4, 5), P.trim, x * (W / 2), top + 0.2, -0.36, { rz: -x * 0.25 }));
  } else if (style === 'oyo') {
    for (const x of [-1, 1]) g.add(mesh(new THREE.ConeGeometry(0.16, 0.42, 4), P.trim, x * 0.2, top + 0.12, -0.36, { rz: x * -1.57 }));
  } else {
    for (let i = -2; i <= 2; i++) g.add(mesh(new THREE.ConeGeometry(0.05, 0.3 + 0.12 * (2 - Math.abs(i)), 5), P.trim, i * 0.17, top + 0.12, -0.36));
  }
  g.scale.setScalar(scale);
  return g;
}

/** Flames for a bowl: soft glowing tongues that flicker, and a warm light. */
let flameMap = null;
function flameTexture() {
  if (flameMap) return flameMap;
  const c = document.createElement('canvas');
  c.width = 64; c.height = 128;
  const g = c.getContext('2d');
  const r = g.createRadialGradient(32, 92, 2, 32, 80, 60);
  r.addColorStop(0, 'rgba(255,250,220,1)');
  r.addColorStop(0.25, 'rgba(255,200,90,0.95)');
  r.addColorStop(0.55, 'rgba(255,110,30,0.55)');
  r.addColorStop(1, 'rgba(160,30,0,0)');
  g.fillStyle = r;
  g.beginPath();
  g.moveTo(32, 2);
  g.bezierCurveTo(52, 50, 62, 90, 32, 126);
  g.bezierCurveTo(2, 90, 12, 50, 32, 2);
  g.fill();
  flameMap = new THREE.CanvasTexture(c);
  flameMap.colorSpace = THREE.SRGBColorSpace;
  return flameMap;
}
export function createFlame(power = 1) {
  const g = new THREE.Group(), parts = [];
  for (let i = 0; i < 6; i++) {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: flameTexture(), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: i ? 0.7 : 1 }));
    s.position.set((i % 3 - 1) * 0.09, 0.3, ((i * 7) % 3 - 1) * 0.07);
    g.add(s);
    parts.push(s);
  }
  const light = new THREE.PointLight(0xff9a40, 4 * power, 9, 1.6);
  light.position.y = 0.6;
  g.add(light);
  return {
    root: g,
    update(t) {
      parts.forEach((s, i) => {
        const f = 0.8 + 0.3 * Math.sin(t * (9 + i * 2.3) + i * 1.7) + 0.1 * Math.sin(t * (23 + i));
        s.scale.set(0.42 - i * 0.03, (0.8 - i * 0.05) * f, 1);
        s.position.y = 0.32 + (0.8 - i * 0.05) * f * 0.38;
      });
      light.intensity = 4 * power * (0.85 + 0.15 * Math.sin(t * 17) + 0.08 * Math.sin(t * 31));
    },
  };
}

/** The Hall of the Gods: a long marble hall, columns down both sides, Zeus's dais at the end. */
export function createHall() {
  const g = new THREE.Group(), fires = [];
  const marble = surface('marble_01', { repeat: 0.45, color: 0xa89c8e, normal: 1.3 }, lambert({ map: map('marble', 0.35), color: 0xece4d8 }));
  const dark = surface('marble_01', { repeat: 0.45, color: 0x625850, normal: 1.3 }, lambert({ map: map('marble', 0.35), color: 0x8a7e72 }));
  const gold = metal(0xe0b05a);
  // the floor: marble with a red runner up to the throne
  const floorMap = map('floor', 4);
  // polished: the braziers and the gold shine in it
  g.add(mesh(new THREE.PlaneGeometry(30, 26), surface('granite_tile_04', { repeat: 0.35, color: 0x9c9086, rough: 0.45 }, lambert({ map: floorMap, color: 0xd8cfc2 })), 0, 0, -3, { rx: -Math.PI / 2 }));
  g.add(mesh(new THREE.PlaneGeometry(1.8, 12), velvet(0x6e1220), 0, 0.012, 0.5, { rx: -Math.PI / 2 }));
  const border = map('meander', 1);
  border.repeat.set(6, 1);
  for (const x of [-0.95, 0.95]) g.add(mesh(new THREE.PlaneGeometry(0.22, 12), lambert({ map: border, color: 0xffffff }), x, 0.014, 0.5, { rx: -Math.PI / 2, rz: Math.PI / 2 }));
  // the dais: three steps
  for (let i = 0; i < 3; i++) g.add(mesh(new THREE.BoxGeometry(5.4 - i * 0.8, 0.16, 3.4 - i * 0.5), i ? marble : dark, 0, 0.08 + i * 0.16, -4.1 - i * 0.12));
  // the end wall, gilded panels and a great sun disc
  g.add(mesh(new THREE.BoxGeometry(24, 11, 0.6), marble, 0, 5.5, -7.2));
  g.add(mesh(new THREE.CylinderGeometry(1.5, 1.5, 0.12, 48), gold, 0, 5.2, -6.85, { rx: Math.PI / 2 }));
  for (let k = 0; k < 16; k++) { const a = (k / 16) * Math.PI * 2; g.add(mesh(new THREE.BoxGeometry(0.16, 1.0, 0.06), gold, Math.cos(a) * 2.1, 5.2 + Math.sin(a) * 2.1, -6.85, { rz: a - Math.PI / 2 })); }
  for (const x of [-7, -3.6, 3.6, 7]) g.add(mesh(new THREE.BoxGeometry(2.4, 4.2, 0.1), velvet(0x5c1220), x, 3.2, -6.88));
  g.add(mesh(new THREE.BoxGeometry(24, 0.3, 0.8), gold, 0, 9.0, -6.9));
  // columns down both sides, receding into the dark
  for (const x of [-5.2, 5.2]) for (let i = 0; i < 6; i++) {
    const z = -6 + i * 2.6;
    g.add(mesh(lathe([[0.58, 0], [0.58, 0.2], [0.48, 0.32], [0.44, 0.4], [0.42, 7.2], [0.5, 7.4], [0.7, 7.7], [0.7, 7.9], [0, 7.9]], 24), marble, x, 0, z));
    g.add(mesh(new THREE.BoxGeometry(1.6, 0.24, 1.6), gold, x, 8.0, z));
  }
  // the beams overhead, and darkness above them
  for (const x of [-5.2, 5.2]) g.add(mesh(new THREE.BoxGeometry(0.9, 0.9, 16), marble, x, 8.55, -1.5));
  for (let i = 0; i < 6; i++) g.add(mesh(new THREE.BoxGeometry(11, 0.5, 0.5), dark, 0, 9.2, -6 + i * 2.6));
  g.add(mesh(new THREE.PlaneGeometry(30, 26), lambert({ color: 0x120e14 }), 0, 9.6, -3, { rx: Math.PI / 2 }));
  // the side walls beyond the columns
  for (const x of [-8.5, 8.5]) g.add(mesh(new THREE.BoxGeometry(0.5, 10, 20), dark, x, 5, -2));
  // tall bronze braziers down the hall, burning
  for (const [x, z] of [[-3.4, -5.6], [3.4, -5.6], [-3.8, -1.6], [3.8, -1.6], [-3.8, 2.4], [3.8, 2.4]]) {
    g.add(mesh(lathe([[0.3, 0], [0.24, 0.08], [0.06, 0.2], [0.06, 1.3], [0.14, 1.36], [0.42, 1.44], [0.48, 1.58], [0.42, 1.6], [0, 1.56]], 20), metal(0x9a6a2c, 0.4), x, 0, z));
    const f = createFlame(1);
    f.root.position.set(x, 1.55, z);
    g.add(f.root);
    fires.push(f);
  }
  return { root: g, update(t) { for (const f of fires) f.update(t); } };
}

/**
 * The mountain path: a rocky shoulder of Olympus climbing away from us toward
 * the summit, crags either side. height(z) is the path's height z metres along.
 */
// Fractal value noise, for rock that breaks unevenly.
const hash2 = (i, j) => { const h = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return h - Math.floor(h); };
function vnoise(x, y) {
  const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g);
  return (hash2(i, j) * (1 - u) + hash2(i + 1, j) * u) * (1 - v) + (hash2(i, j + 1) * (1 - u) + hash2(i + 1, j + 1) * u) * v;
}
function fbm(x, y) { let a = 0.5, s = 0; for (let k = 0; k < 5; k++) { s += a * vnoise(x, y); x = x * 2.03 + 17.1; y = y * 1.97 - 9.3; a *= 0.5; } return s; }

export function createSlope() {
  const g = new THREE.Group();
  const height = (z) => { const d = Math.max(0, 3 - z); return 2.6 * (1 - Math.exp(-d / 9)); }; // steep near us, levelling off toward the far ridge
  const rock = surface('red_laterite_soil_stones', { repeat: 0.55, color: 0x948e88, normal: 1.6 }, lambert({ map: map('stone', 1), color: 0xc4b29a }));
  const stones = surface('rock_wall_10', { repeat: 0.6, color: 0xb0a496, normal: 1.8 }, rock);
  const geo = new THREE.PlaneGeometry(40, 40, 120, 160), P = geo.attributes.position, U = geo.attributes.uv;
  for (let i = 0; i < P.count; i++) {
    const x = P.getX(i), z = -P.getY(i) - 12; // from z = 8 near us to z = -32 far away
    let n = Math.sin(x * 1.3 + z * 0.7) * 0.1 + Math.sin(x * 3.9 - z * 2.9) * 0.05 + Math.sin(x * 9.1 + z * 6.7) * 0.02;
    const off = Math.max(0, Math.abs(x) - 3.0 - 0.6 * Math.sin(z * 0.4)); // beyond the path: crags rising either side
    const crag = (off * off * 0.05 + off * (0.12 + 0.1 * Math.sin(z * 1.7 + x))) * (0.6 + 0.4 * Math.sin(z * 0.3 + x * 0.2));
    if (highQuality() && off > 0) { // broken rock beside the path: ledges and knuckles, not a smooth bank
      n += Math.min(1, off * 0.6) * (fbm(x * 0.45, z * 0.45) - 0.45) * 1.6;
    }
    P.setXYZ(i, x, height(z) + n + crag, z);
    U.setXY(i, x / 3, z / 3);
  }
  geo.computeVertexNormals();
  g.add(mesh(geo, rock));
  // boulders strewn along the edges of the path
  for (let i = 0; i < 46; i++) {
    const s = 0.2 + 0.55 * ((i * 37) % 11) / 11, z = 6 - ((i * 53) % 34), side = i % 2 ? 1 : -1, x = side * (3.0 + ((i * 17) % 7) * 0.25);
    const geo = new THREE.DodecahedronGeometry(s, highQuality() ? 2 : 1);
    if (highQuality()) { // chipped and uneven, like broken rock
      const G = geo.attributes.position, v = new THREE.Vector3();
      for (let k = 0; k < G.count; k++) { v.fromBufferAttribute(G, k); const d = 1 + 0.16 * Math.sin(v.x * 9 + i) * Math.sin(v.y * 7 - i) + 0.08 * Math.sin(v.z * 17 + v.x * 11); G.setXYZ(k, v.x * d, v.y * d * (v.y < 0 ? 0.7 : 1), v.z * d); }
      geo.computeVertexNormals();
    }
    const b = mesh(geo, stones, x, height(z) + s * 0.35, z);
    b.scale.set(1.3, 0.8, 1.1);
    b.rotation.set(i, i * 2.1, i * 0.7);
    g.add(b);
  }
  return { root: g, height };
}
