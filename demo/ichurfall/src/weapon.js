// Held weapons, built in code. A weapon rides in the right palm and points where
// the pose aims it (tri: degrees from straight up toward the front), whatever
// the wrist is doing. The left hand can be set on the shaft too.
import * as THREE from 'three';
import { clone as cloneRig } from 'three/addons/utils/SkeletonUtils.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { metalBall, houndModel, ravenModel, ramModel, spiderModel } from './characters.js';
import { forged, bladeGeometry, straight, along, through } from './forge.js';

const RAD = Math.PI / 180;
const BUTT = -0.78, TIP = { trident: 1.24, panoply: 1.2, axe: 0.7, hammer: 0.5, staff: 0.98, spear: 1.5, lance: 1.2, bident: 1.22, hoplon: 1.2, machetes: 0.62, gungnir: 1.2, firespear: 1.2, was: 1.15, cleaver: 0.8, sword: 0.92, ember: 1.1, oath: 0.92, sanjian: 1.3, bow: 0.25, huntbow: 0.25, sunbow: 0.25, knives: 0.36, fansword: 0.6, shashara: 0.74, ramaxe: 0.7, khopesh: 0.55, harpe: 0.9, xiphos: 0.62, webstaff: 1.12, mma: 0.8 }, LEFT_HAND = 0.44; // metres along the shaft from the right palm

function trident() {
  const ball = metalBall();
  const gold = new THREE.MeshMatcapMaterial({ matcap: ball, color: 0xe8bd62 });
  const bronze = new THREE.MeshMatcapMaterial({ matcap: ball, color: 0x7d5a3c });
  const g = new THREE.Group();
  const add = (geo, mat) => { const m = new THREE.Mesh(geo, mat); m.castShadow = true; g.add(m); return m; };
  const lathe = (pts, n = 14) => new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), n);
  // Shaft, wrapped in gold bands, with a ridged pommel.
  add(lathe([[0.017, BUTT + 0.08], [0.019, -0.2], [0.019, 0.4], [0.017, 0.8]]), bronze);
  for (const y of [-0.52, -0.3, 0.2, 0.62]) add(lathe([[0.019, y - 0.03], [0.024, y - 0.022], [0.021, y], [0.024, y + 0.022], [0.019, y + 0.03]]), gold);
  add(lathe([[0, BUTT - 0.03], [0.022, BUTT - 0.012], [0.034, BUTT + 0.025], [0.026, BUTT + 0.06], [0.03, BUTT + 0.075], [0.018, BUTT + 0.11]]), gold);
  // Neck and collar, turned smooth.
  const smooth = (pts, n) => new THREE.CatmullRomCurve3(pts.map(([r, y]) => new THREE.Vector3(r, y, 0))).getPoints(n).map((v) => [Math.max(0, v.x), v.y]);
  add(lathe(smooth([[0.018, 0.69], [0.026, 0.71], [0.031, 0.735], [0.024, 0.765], [0.023, 0.79], [0.033, 0.82], [0.036, 0.845], [0.028, 0.875], [0.02, 0.9]], 28), 20), gold);
  // The outer prongs sweep out from the collar like a breaking wave, then up.
  const blade = (pts, r0, r1) => {
    const curve = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)));
    const geo = new THREE.TubeGeometry(curve, 22, 1, 8, false);
    const P = geo.attributes.position, c = new THREE.Vector3();
    for (let i = 0; i <= 22; i++) {
      curve.getPointAt(i / 22, c);
      const r = r0 + (r1 - r0) * (i / 22);
      for (let j = 0; j <= 8; j++) {
        const k = i * 9 + j;
        P.setXYZ(k, c.x + (P.getX(k) - c.x) * r, c.y + (P.getY(k) - c.y) * r, c.z + (P.getZ(k) - c.z) * r);
      }
    }
    geo.computeVertexNormals();
    return geo;
  };
  for (const s of [-1, 1]) add(blade([[0, 0.85, 0], [0, 0.86, s * 0.06], [0, 0.89, s * 0.115], [0, 0.96, s * 0.13], [0, 1.06, s * 0.118], [0, 1.13, s * 0.112]], 0.02, 0.013), gold);
  add(blade([[0, 0.86, 0], [0, 0.95, 0], [0, 1.05, 0], [0, 1.16, 0]], 0.022, 0.014), gold);
  // Barbed points, flat in the plane of the prongs.
  const head = barbed(0.155, 0.036, 0.024, 0.03).rotateY(Math.PI / 2), point = forged(0xe8bd62);
  for (const [y, z, k] of [[1.1, 0.112, 0.9], [1.1, -0.112, 0.9], [1.12, 0, 1.05]]) { const m = add(head, point); m.position.set(0, y, z); m.scale.setScalar(k); }
  // A ribbed scallop shell on each face of the collar.
  const R = 0.062, ribs = 9, SEG = 72, RINGS = 8;
  const sp = [], si = [];
  for (let r = 0; r <= RINGS; r++) for (let i = 0; i <= SEG; i++) {
    const a = (i / SEG - 0.5) * Math.PI * 1.25, q = r / RINGS, rib = Math.cos((i / SEG) * Math.PI * 2 * ribs);
    const rad = R * q * (1 + 0.05 * rib * q), dome = 0.024 * Math.sqrt(Math.max(0, 1 - q * q * 0.94)) + 0.0035 * rib * q * (1 - q * 0.4);
    sp.push(dome, Math.cos(a) * rad - 0.026, Math.sin(a) * rad);
    if (r && i) { const c = r * (SEG + 1) + i, d = c - SEG - 1; si.push(c, c - 1, d, d, c - 1, d - 1); }
  }
  const shellGeo = new THREE.BufferGeometry();
  shellGeo.setAttribute('position', new THREE.Float32BufferAttribute(sp, 3));
  shellGeo.setIndex(si);
  shellGeo.computeVertexNormals();
  const shellGold = gold.clone();
  shellGold.side = THREE.DoubleSide;
  for (const s of [0, Math.PI]) {
    const m = add(shellGeo, shellGold);
    m.rotation.y = s;
    m.position.set(s ? -0.014 : 0.014, 0.875, 0);
    m.scale.setScalar(1.05);
  }
  return g;
}

const lathe = (pts, n = 14) => new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), n);
let shine = null; // one picture of polished metal, shared by every weapon
export const steel = (color, extra = {}) => new THREE.MeshMatcapMaterial({ matcap: (shine ??= metalBall()), color, ...extra });
/** A cross-guard: a rounded bar, a little flattened. */
const crossGuard = (w, r = 0.011) => new THREE.CapsuleGeometry(r, w - 2 * r, 6, 14).rotateZ(Math.PI / 2).scale(1, 0.85, 1.5);
/** A barbed point up +y: a ridged leaf whose edges sweep back behind the socket. */
const barbed = (h, w, thick, swept) => bladeGeometry(straight(0, h, through([[0, w], [0.2, w * 0.8], [0.62, w * 0.4], [1, 0]])), { section: 'ridge', thick, steps: 18, swept, root: 0 });

/** A leaf-bladed spear along +y, balanced at the hand. */
export function spearParts() {
  const blade = bladeGeometry(straight(0.93, 1.215, through([[0, 0.015], [0.16, 0.034], [0.34, 0.05], [0.7, 0.03], [1, 0]])), { section: 'ridge', thick: 0.024, steps: 24, root: 0.08 }).rotateY(Math.PI / 2);
  return [
    ['wood', lathe([[0.015, BUTT + 0.1], [0.017, -0.2], [0.017, 0.4], [0.015, 0.86]])],
    ['gold', lathe([[0.016, 0.82], [0.022, 0.835], [0.019, 0.86], [0.024, 0.89], [0.018, 0.93], [0.014, 0.97]])],
    ['gold', lathe([[0.018, -0.1], [0.021, -0.095], [0.021, 0.095], [0.018, 0.1]])],
    ['gold', lathe([[0, BUTT - 0.06], [0.012, BUTT + 0.0], [0.02, BUTT + 0.07], [0.017, BUTT + 0.12]])],
    ['steel', blade],
  ];
}

// The aegis: a round bronze-rimmed shield. Its face is painted once, as colour
// and as relief.
function aegisFace() {
  const draw = (relief) => {
    const c = document.createElement('canvas');
    c.width = c.height = 512;
    const g = c.getContext('2d');
    const gold = relief ? '#ffffff' : '#e3b45c', silver = relief ? '#8c8c8c' : '#dfe6ee', dark = relief ? '#303030' : '#5d4526';
    g.fillStyle = silver;
    g.fillRect(0, 0, 512, 512);
    g.translate(256, 256);
    const ring = (r, w, col) => { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.arc(0, 0, r, 0, 7); g.stroke(); };
    ring(238, 36, gold);
    ring(218, 4, dark);
    ring(162, 6, gold);
    // A key pattern round the band.
    g.lineWidth = 6;
    g.strokeStyle = gold;
    for (let i = 0; i < 20; i++) {
      g.save();
      g.rotate((i / 20) * Math.PI * 2);
      g.translate(0, -190);
      g.beginPath();
      [[-26, 14], [-26, -14], [18, -14], [18, 8], [-10, 8], [-10, -3], [6, -3]].forEach(([x, y], k) => (k ? g.lineTo(x, y) : g.moveTo(x, y)));
      g.moveTo(-26, 14); g.lineTo(34, 14);
      g.stroke();
      g.restore();
    }
    // Rays, then the owl: wings spread, round eyes.
    g.fillStyle = relief ? '#a4a4a4' : '#c9d3de';
    for (let i = 0; i < 24; i++) { g.save(); g.rotate((i / 24) * Math.PI * 2); g.beginPath(); g.moveTo(-9, -60); g.lineTo(0, -152); g.lineTo(9, -60); g.fill(); g.restore(); }
    g.fillStyle = gold;
    for (const s of [-1, 1]) {
      g.save();
      g.scale(s, 1);
      for (let k = 0; k < 6; k++) { g.beginPath(); g.ellipse(52 + k * 8, 4 + k * 13 - 20, 58 - k * 6, 13, -0.55 + k * 0.2, 0, 7); g.fill(); g.strokeStyle = dark; g.lineWidth = 2.5; g.stroke(); }
      g.restore();
    }
    g.beginPath(); g.ellipse(0, 22, 44, 78, 0, 0, 7); g.fill(); g.strokeStyle = dark; g.lineWidth = 3; g.stroke();
    g.beginPath(); g.ellipse(0, -58, 52, 46, 0, 0, 7); g.fill(); g.stroke();
    g.beginPath(); g.moveTo(-50, -70); g.lineTo(-48, -118); g.lineTo(-16, -96); g.lineTo(16, -96); g.lineTo(48, -118); g.lineTo(50, -70); g.fill();
    for (const s of [-1, 1]) { for (const [r, col] of [[21, dark], [17, relief ? '#fff' : '#f4efdf'], [9, dark]]) { g.fillStyle = col; g.beginPath(); g.arc(s * 23, -62, r, 0, 7); g.fill(); } }
    g.fillStyle = dark;
    g.beginPath(); g.moveTo(-9, -48); g.lineTo(9, -48); g.lineTo(0, -24); g.fill();
    g.strokeStyle = dark;
    g.lineWidth = 2.5;
    for (let r = 0; r < 5; r++) for (let k = -2; k <= 2; k++) { g.beginPath(); g.arc(k * 15 + (r % 2) * 7, 2 + r * 18, 8, 0, Math.PI); g.stroke(); }
    for (const s of [-1, 1]) for (let k = -1; k <= 1; k++) { g.beginPath(); g.moveTo(s * 20, 96); g.lineTo(s * 20 + k * 12, 122); g.lineWidth = 6; g.strokeStyle = gold; g.stroke(); }
    const t = new THREE.CanvasTexture(c);
    if (!relief) t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 4;
    return t;
  };
  return { map: draw(false), bumpMap: draw(true) };
}

// Ares's hoplon: a bronze bowl with a broad rim, its face painted blood red
// with a bronze boar charging across it.
function hoplonFace() {
  const draw = (relief) => {
    const c = document.createElement('canvas');
    c.width = c.height = 512;
    const g = c.getContext('2d');
    const bronze = relief ? '#ffffff' : '#c8964e', red = relief ? '#8c8c8c' : '#7a1410', dark = relief ? '#303030' : '#3a1a0c';
    g.fillStyle = red;
    g.fillRect(0, 0, 512, 512);
    g.translate(256, 256);
    const ring = (r, w, col) => { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.arc(0, 0, r, 0, 7); g.stroke(); };
    ring(236, 40, bronze);
    ring(214, 5, dark);
    for (let i = 0; i < 28; i++) { const a = (i / 28) * Math.PI * 2; g.fillStyle = relief ? '#fff' : '#e8c27a'; g.beginPath(); g.arc(Math.cos(a) * 236, Math.sin(a) * 236, 6, 0, 7); g.fill(); }
    // The boar, side on, charging to the right: a bristled ridge, tusk and hooves.
    const boar = [[-150, -6], [-142, -46], [-112, -70], [-84, -80], [-74, -100], [-62, -84], [-50, -108], [-38, -88], [-24, -114], [-12, -92], [2, -116], [14, -94], [28, -112], [38, -92], [52, -102], [60, -84],
      [84, -66], [112, -52], [146, -30], [176, -16], [180, 8], [152, 16], [118, 28], [94, 44], [98, 112], [74, 112], [64, 58], [0, 60], [-56, 58], [-64, 112], [-88, 112], [-104, 50], [-134, 30]];
    g.save();
    g.scale(1.05, 1.05);
    g.fillStyle = bronze;
    g.strokeStyle = dark;
    g.lineWidth = 5;
    g.beginPath();
    boar.forEach(([x, y], k) => (k ? g.lineTo(x, y) : g.moveTo(x, y)));
    g.closePath();
    g.fill();
    g.stroke();
    g.lineWidth = 4;
    g.beginPath(); g.moveTo(-150, -6); g.bezierCurveTo(-172, -10, -178, 14, -164, 26); g.stroke(); // the tail
    g.beginPath(); g.moveTo(86, -64); g.lineTo(96, -96); g.lineTo(108, -56); g.stroke(); // the ear
    g.beginPath(); g.moveTo(-104, 50); g.bezierCurveTo(-90, 10, -40, 0, 0, 20); g.stroke(); // the haunch
    g.beginPath(); g.moveTo(64, 58); g.bezierCurveTo(60, 20, 70, -10, 90, -30); g.stroke(); // the shoulder
    g.fillStyle = relief ? '#ffffff' : '#f2ead8';
    g.beginPath(); g.moveTo(150, 12); g.bezierCurveTo(166, -6, 160, -30, 144, -40); g.lineTo(148, -18); g.lineTo(138, 6); g.closePath(); g.fill(); g.stroke(); // the tusk
    g.fillStyle = dark;
    g.beginPath(); g.arc(126, -30, 7, 0, 7); g.fill(); // the eye
    g.beginPath(); g.ellipse(176, -4, 3, 6, 0, 0, 7); g.fill(); // the nostril
    g.restore();
    const t = new THREE.CanvasTexture(c);
    if (!relief) t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 4;
    return t;
  };
  return { map: draw(false), bumpMap: draw(true) };
}

// Tyr's shield: limewood boards painted oxblood, a silver band of knotwork round
// the rim and his own rune, Tiwaz (an arrow pointing up), across the face.
function oathFace() {
  const draw = (relief) => {
    const c = document.createElement('canvas');
    c.width = c.height = 512;
    const g = c.getContext('2d');
    const red = relief ? '#909090' : '#6e1c18', silver = relief ? '#ffffff' : '#d8dee6', dark = relief ? '#3a3a3a' : '#2a1410', iron = relief ? '#c8c8c8' : '#7c848c';
    g.fillStyle = red;
    g.fillRect(0, 0, 512, 512);
    // The boards, side by side.
    g.strokeStyle = relief ? '#6a6a6a' : 'rgba(30,8,6,0.5)';
    g.lineWidth = 3;
    for (let x = 40; x < 512; x += 62) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 512); g.stroke(); }
    g.translate(256, 256);
    const ring = (r, w, col) => { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.arc(0, 0, r, 0, 7); g.stroke(); };
    ring(240, 30, iron);
    ring(222, 4, dark);
    // Two cords woven round the band.
    for (const [w, col] of [[9, dark], [5, silver]]) for (const ph of [0, Math.PI]) {
      g.strokeStyle = col; g.lineWidth = w;
      g.beginPath();
      for (let k = 0; k <= 360; k++) { const a = (k / 360) * Math.PI * 2, r = 198 + Math.sin(a * 18 + ph) * 12; k ? g.lineTo(Math.cos(a) * r, Math.sin(a) * r) : g.moveTo(Math.cos(a) * r, Math.sin(a) * r); }
      g.stroke();
    }
    ring(176, 4, silver);
    // Tiwaz: a shaft with two arms sloping down from its point.
    g.lineCap = 'round';
    g.lineJoin = 'round';
    for (const [w, col] of [[34, dark], [24, silver]]) {
      g.strokeStyle = col; g.lineWidth = w;
      g.beginPath(); g.moveTo(0, 140); g.lineTo(0, -132); g.stroke();
      g.beginPath(); g.moveTo(-84, -40); g.lineTo(0, -132); g.lineTo(84, -40); g.stroke();
    }
    // The iron boss.
    const k = g.createRadialGradient(-12, -12, 4, 0, 0, 46);
    k.addColorStop(0, relief ? '#fff' : '#c4ccd4');
    k.addColorStop(1, iron);
    g.fillStyle = k;
    g.beginPath(); g.arc(0, 0, 44, 0, 7); g.fill();
    g.strokeStyle = dark; g.lineWidth = 4; g.stroke();
    const t = new THREE.CanvasTexture(c);
    if (!relief) t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 4;
    return t;
  };
  return { map: draw(false), bumpMap: draw(true) };
}

function aegis(paint = aegisFace(), trim = 0xe3b45c, wash = 'rgba(255,214,120,0.75)') {
  const g = new THREE.Group();
  const R = 0.4, dome = 0.1;
  const face = lathe([[0.001, dome], [0.08, dome * 0.97], [0.16, dome * 0.86], [0.24, dome * 0.66], [0.3, dome * 0.44], [0.345, dome * 0.22], [0.365, dome * 0.16], [R, dome * 0.12]].reverse(), 48);
  const P = face.attributes.position, uv = face.attributes.uv;
  for (let i = 0; i < P.count; i++) uv.setXY(i, 0.5 + P.getX(i) / (2 * R), 0.5 - P.getZ(i) / (2 * R));
  face.computeVertexNormals();
  face.rotateX(Math.PI / 2);
  const add = (geo, mat) => { const m = new THREE.Mesh(geo, mat); m.castShadow = true; g.add(m); return m; };
  add(face, steel(0xffffff, { ...paint, bumpScale: 5 })).material.color.setScalar(1.3);
  const rim = new THREE.TorusGeometry(R, 0.014, 8, 48);
  rim.translate(0, 0, dome * 0.12);
  add(rim, steel(trim));
  const back = lathe([[0.001, dome - 0.012], [0.16, dome * 0.8 - 0.012], [0.3, dome * 0.4 - 0.01], [R, dome * 0.1]], 32);
  back.rotateX(Math.PI / 2);
  add(back, steel(0x8a6440, { side: THREE.DoubleSide }));
  // The glow when the aegis is raised.
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const x = c.getContext('2d'), k = x.createRadialGradient(64, 64, 20, 64, 64, 64);
  k.addColorStop(0, 'rgba(255,236,180,0.35)');
  k.addColorStop(0.62, wash);
  k.addColorStop(0.72, 'rgba(255,244,214,1)');
  k.addColorStop(1, 'rgba(255,200,90,0)');
  x.fillStyle = k;
  x.fillRect(0, 0, 128, 128);
  const glow = new THREE.Mesh(new THREE.PlaneGeometry(1.15, 1.15), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
  glow.position.z = 0.12;
  glow.visible = false;
  g.add(glow);
  return { g, glow };
}

function spear() {
  const mats = { wood: steel(0x7a5536), gold: steel(0xe3b45c), steel: forged(0xe6edf5) };
  const g = new THREE.Group();
  for (const [m, geo] of spearParts()) { const o = new THREE.Mesh(geo, mats[m]); o.castShadow = true; g.add(o); }
  return g;
}

// Ares's spear: a long ash shaft bound in bronze, an iron blade, and a red
// horsehair tassel under the head.
function warSpear() {
  const mats = { wood: steel(0x6a4a30), gold: steel(0xc8964e), steel: forged(0xb8bec6) };
  const g = new THREE.Group();
  const add = (geo, m) => { const o = new THREE.Mesh(geo, m); o.castShadow = true; g.add(o); return o; };
  for (const [m, geo] of spearParts()) add(geo, mats[m]);
  for (let k = 0; k < 3; k++) add(lathe([[0.0168, 0.3 + k * 0.18], [0.0195, 0.31 + k * 0.18], [0.0195, 0.33 + k * 0.18], [0.0168, 0.34 + k * 0.18]], 12), mats.gold);
  const tassel = add(lathe([[0.016, 0.8], [0.03, 0.77], [0.036, 0.72], [0.02, 0.68], [0.004, 0.66]], 12), steel(0x9a1a12));
  tassel.scale.set(1, 1, 0.9);
  return g;
}

// Oya's machetes: a broad iron blade that widens toward a clipped point, a
// copper guard, and a dark wooden grip bound in copper wire.
function machete(heavy = false) {
  const g = new THREE.Group();
  const add = (geo, m) => { const o = new THREE.Mesh(geo, m); o.castShadow = true; g.add(o); return o; };
  const copper = steel(heavy ? 0x5a5e62 : 0xd08a5a), wood = steel(0x3a2418);
  add(lathe([[0, -0.15], [0.02, -0.145], [0.024, -0.13], [0.018, -0.12], [0.017, -0.06], [0.018, 0.0], [0.016, 0.03]], 12), wood);
  for (let k = 0; k < 4; k++) add(lathe([[0.0175, -0.1 + k * 0.03], [0.0195, -0.095 + k * 0.03], [0.0175, -0.09 + k * 0.03]], 10), copper);
  const guard = add(new THREE.CylinderGeometry(0.028, 0.028, 0.012, 14), copper);
  guard.position.y = 0.035;
  guard.scale.set(1.5, 1, 0.7);
  // One edge, a thick back; the belly swells, then sweeps up to the point.
  add(bladeGeometry(straight(0.038, 0.645, through([[0, 0.014], [0.5, 0.018], [0.9, 0.013], [1, 0.001]]), through([[0, 0.02], [0.4, 0.038], [0.72, 0.056], [0.86, 0.052], [0.95, 0.032], [1, 0]])), { section: 'single', thick: heavy ? 0.011 : 0.009, steps: 36, worn: heavy ? 0.0016 : 0.0008 }), forged(heavy ? 0x8d949c : 0xcfd5dc));
  return g;
}

// Gungnir: Odin's spear, pale ash bound with silver rune bands, a bright
// blade, and gold wire round the socket.
function gungnir() {
  const mats = { wood: steel(0x9a7a56), gold: steel(0xd8b060), steel: forged(0xeef2f8) };
  const g = new THREE.Group();
  const add = (geo, m) => { const o = new THREE.Mesh(geo, m); o.castShadow = true; g.add(o); return o; };
  for (const [m, geo] of spearParts()) add(geo, mats[m]);
  const silver = steel(0xd4d8de);
  for (let k = 0; k < 6; k++) add(lathe([[0.0168, 0.16 + k * 0.11], [0.0192, 0.165 + k * 0.11], [0.0192, 0.19 + k * 0.11], [0.0168, 0.195 + k * 0.11]], 12), silver);
  for (const y of [-0.5, -0.38]) add(lathe([[0.0168, y], [0.0192, y + 0.005], [0.0192, y + 0.03], [0.0168, y + 0.035]], 12), silver);
  return g;
}

// Nezha's Fire-Tipped Spear: red lacquer bound in gold, a red tassel, and a
// blade that burns (two flame-shaped barbs and a glowing edge).
function fireSpear() {
  const mats = { wood: steel(0x9a1a14), gold: steel(0xe2b65c), steel: forged(0xffd9a0) };
  mats.steel.userData.heat.value = 1; // it never cools
  const g = new THREE.Group();
  const add = (geo, m) => { const o = new THREE.Mesh(geo, m); o.castShadow = true; g.add(o); return o; };
  for (const [m, geo] of spearParts()) add(geo, mats[m]);
  for (let k = 0; k < 4; k++) add(lathe([[0.0168, 0.2 + k * 0.16], [0.0195, 0.205 + k * 0.16], [0.0195, 0.225 + k * 0.16], [0.0168, 0.23 + k * 0.16]], 12), mats.gold);
  add(lathe([[0.016, 0.82], [0.032, 0.79], [0.038, 0.74], [0.022, 0.7], [0.004, 0.68]], 12), steel(0xc8201a));
  for (const [x, y, h, lean] of [[-0.03, 0.9, 0.2, 0.5], [0.03, 0.9, 0.2, -0.5], [0, 1.0, 0.36, 0], [0.012, 0.95, 0.26, -0.2]]) for (const turn of [0, Math.PI / 2]) {
    const o = flameTongue(h);
    o.castShadow = false;
    o.rotation.set(0, turn, turn ? 0 : lean);
    o.position.set(turn ? 0 : x, y, turn ? x : 0);
    g.add(o);
  }
  return g;
}

/** One tongue of flame, its root at the origin, reaching up +y. */
let flameSkin = null;
function flameTongue(h) {
  if (!flameSkin) {
    const c = document.createElement('canvas');
    c.width = 64; c.height = 128;
    const x = c.getContext('2d'), lick = (w, top, color) => {
      const k = x.createLinearGradient(0, 128, 0, top);
      for (const [at, q] of color) k.addColorStop(at, q);
      x.fillStyle = k;
      x.beginPath(); x.moveTo(32, 126);
      x.bezierCurveTo(32 - w * 1.5, 112, 32 - w, 70, 32 - w * 0.1, 52 + top * 0.3); x.quadraticCurveTo(32 + w * 0.5, 30 + top * 0.5, 32 + w * 0.12, top);
      x.bezierCurveTo(32 + w * 1.3, 48 + top * 0.3, 32 + w * 1.7, 104, 32, 126); x.fill();
    };
    x.filter = 'blur(3px)';
    lick(17, 6, [[0, 'rgba(255,70,10,0.0)'], [0.2, 'rgba(255,80,12,0.8)'], [0.7, 'rgba(255,90,16,0.55)'], [1, 'rgba(255,60,10,0)']]);
    x.filter = 'blur(2px)';
    lick(10, 36, [[0, 'rgba(255,170,50,0.1)'], [0.3, 'rgba(255,190,70,0.95)'], [1, 'rgba(255,150,40,0)']]);
    lick(5, 66, [[0, 'rgba(255,240,190,0.2)'], [0.4, 'rgba(255,244,205,0.95)'], [1, 'rgba(255,220,120,0)']]);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    flameSkin = new THREE.MeshBasicMaterial({ map: t, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
  }
  return new THREE.Mesh(new THREE.PlaneGeometry(h * 0.5, h).translate(0, h * 0.5, 0), flameSkin);
}

/** Nezha's Universe Ring: a heavy gold ring. */
export function createRing() {
  const g = new THREE.Group();
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.03, 10, 36), steel(0xe8bd62));
  ring.castShadow = true;
  g.add(ring);
  g.add(new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.055, 8, 36), new THREE.MeshBasicMaterial({ color: 0xffd27a, transparent: true, opacity: 0.35, blending: THREE.AdditiveBlending, depthWrite: false })));
  return g;
}

/** A Wind Fire Wheel: a gold rim and spokes, with flames licking round it. */
export function createWheel() {
  const g = new THREE.Group();
  const gold = steel(0xe2b65c);
  g.add(new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.022, 8, 28), gold));
  for (let k = 0; k < 4; k++) { const s = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.3, 6), gold); s.rotation.z = (k / 4) * Math.PI; g.add(s); }
  const flames = [];
  g.add(new THREE.Mesh(new THREE.SphereGeometry(0.034, 16, 12), gold));
  for (let k = 0; k < 16; k++) {
    const f = flameTongue(0.17 + (k % 3) * 0.035);
    const a = (k / 16) * Math.PI * 2;
    f.position.set(Math.cos(a) * 0.15, Math.sin(a) * 0.15, 0);
    f.rotation.z = a - Math.PI / 2 - 0.5; // swept back by the spin
    g.add(f);
    flames.push(f);
  }
  return { g, flames };
}

// Anubis's was-sceptre: a black staff banded in gold, the god's long-eared
// beast-head tilted at the top, and a fork at the foot.
function wasSceptre() {
  const g = new THREE.Group();
  const add = (geo, m) => { const o = new THREE.Mesh(geo, m); o.castShadow = true; g.add(o); return o; };
  const black = steel(0x26221e), gold = steel(0xe2b65c);
  add(lathe([[0.015, BUTT + 0.12], [0.017, -0.2], [0.017, 0.5], [0.016, 0.96]]), black);
  for (const y of [-0.42, -0.1, 0.24, 0.58, 0.9]) add(lathe([[0.0165, y], [0.021, y + 0.008], [0.021, y + 0.03], [0.0165, y + 0.038]], 12), gold);
  // The head: a long snout leaning forward, two upright ears.
  const head = new THREE.Group();
  head.position.set(0, 1.0, 0);
  g.add(head);
  // One smooth carving: the neck bends forward into a long, drooping muzzle.
  const line = new THREE.CatmullRomCurve3([[0, -0.06, 0], [-0.004, -0.015, 0], [0.004, 0.028, 0], [0.04, 0.046, 0], [0.085, 0.028, 0], [0.132, -0.004, 0], [0.15, -0.018, 0]].map((q) => new THREE.Vector3(...q)));
  const size = through([[0, 0.016], [0.2, 0.021], [0.36, 0.029], [0.5, 0.027], [0.7, 0.017], [0.9, 0.0135], [1, 0.006]]), N = 40, R = 14;
  const carved = new THREE.TubeGeometry(line, N, 1, R, false), cp = carved.attributes.position, mid = new THREE.Vector3();
  for (let i = 0; i <= N; i++) {
    line.getPointAt(i / N, mid);
    for (let j = 0; j <= R; j++) { const k = i * (R + 1) + j, q = size(i / N); cp.setXYZ(k, mid.x + (cp.getX(k) - mid.x) * q, mid.y + (cp.getY(k) - mid.y) * q, mid.z + (cp.getZ(k) - mid.z) * q * 0.78); }
  }
  carved.computeVertexNormals();
  head.add(new THREE.Mesh(carved, gold));
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.0085, 12, 10), steel(0x3a2a1c));
  nose.position.set(0.15, -0.017, 0);
  nose.scale.set(1, 1.1, 0.95);
  head.add(nose);
  const earShape = bladeGeometry(along((t) => [-0.012 - 0.04 * t * t, 0.042 + 0.1 * t], through([[0, 0.008], [0.35, 0.014], [0.75, 0.012], [1, 0.003]])), { section: 'ridge', thick: 0.009, steps: 14, root: 0, worn: 0, taper: 0.8 });
  for (const s of [-1, 1]) {
    const ear = new THREE.Mesh(earShape, gold), eye = new THREE.Mesh(new THREE.SphereGeometry(0.005, 10, 8), steel(0x1d3f8a));
    ear.position.z = s * 0.014;
    ear.rotation.x = s * 0.16;
    eye.position.set(0.046, 0.05, s * 0.018);
    eye.scale.set(1.6, 0.8, 0.8);
    head.add(ear, eye);
  }
  head.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  // The fork at the foot.
  for (const s of [-1, 1]) {
    const prong = add(new THREE.CylinderGeometry(0.009, 0.013, 0.1, 6), gold);
    prong.position.set(s * 0.02, BUTT + 0.06, 0);
    prong.rotation.z = s * 0.35;
  }
  return g;
}

// Ogun's machete: the same shape, longer, broader and darker: forge iron.
function cleaver() {
  const g = machete(true);
  g.scale.set(1.35, 1.3, 1.6);
  const outer = new THREE.Group();
  outer.add(g);
  return outer;
}

// A thicket of blades (2026-12-15): Chiyou's bronze and Ogun's iron burst through
// the floor as real forged points, each with its own ground edges and a bend it
// took in the fire, sooty at the root, with broken stone thrown up around them.
// The pieces are shared; only the arrangement changes.
let thicket = null;
function thicketParts() {
  if (thicket) return thicket;
  const rand = (seed) => { let r = seed; return () => ((r = (r * 9301 + 49297) % 233280) / 233280); };
  // Broad spearheads, narrow spikes and one-edged blades, all one unit tall.
  const shard = (seed) => {
    const rnd = rand(seed * 9301 + 49297), bend = (rnd() - 0.5) * 0.16, kind = seed % 3, w = [0.06, 0.046, 0.066][kind];
    const a = kind === 0 ? through([[0, w * 0.5], [0.14, w * 0.62], [0.36, w], [0.72, w * 0.56], [1, 0]]) : kind === 1 ? through([[0, w], [0.5, w * 0.7], [1, 0]]) : through([[0, w * 0.5], [0.6, w * 0.42], [1, 0]]);
    const b = kind === 2 ? through([[0, w * 0.8], [0.45, w * 1.05], [0.8, w * 0.62], [1, 0]]) : a;
    return bladeGeometry(along((t) => [bend * t * t, t], a, b), { section: kind === 2 ? 'single' : kind ? 'ridge' : 'fuller', thick: [0.06, 0.07, 0.045][kind], steps: 26, root: 0.5, worn: 0.004, taper: 0.3 });
  };
  const stone = (seed) => {
    const geo = new THREE.IcosahedronGeometry(0.05, 1).toNonIndexed(), pos = geo.attributes.position, rnd = rand(seed * 7919 + 17);
    const k = [0.7 + rnd() * 0.8, 0.45 + rnd() * 0.4, 0.7 + rnd() * 0.6], bump = new Map();
    for (let i = 0; i < pos.count; i++) {
      const key = [pos.getX(i), pos.getY(i), pos.getZ(i)].map((v) => v.toFixed(3)).join();
      if (!bump.has(key)) bump.set(key, 0.72 + rnd() * 0.5);
      const q = bump.get(key);
      pos.setXYZ(i, pos.getX(i) * k[0] * q, pos.getY(i) * k[1] * q, pos.getZ(i) * k[2] * q);
    }
    geo.computeVertexNormals();
    return geo;
  };
  const iron = forged(0x9aa1a9);
  iron.userData.heat.value = 0.55; // still hot from the forge
  thicket = {
    shards: [1, 2, 3, 4, 5, 6].map(shard),
    stones: [1, 2, 3, 4].map(stone),
    metal: { bronze: forged(0xc49a5c), iron },
    rock: new THREE.MeshStandardMaterial({ color: 0x7a6e62, roughness: 1, flatShading: true }),
    crack: (() => {
      const pts = [];
      for (let i = 0; i < 9; i++) { const a = (i / 9) * Math.PI * 2, rr = 0.5 + ((i * 37) % 7) / 10; pts.push(new THREE.Vector2(Math.cos(a) * rr, Math.sin(a) * rr)); }
      const geo = new THREE.ShapeGeometry(new THREE.Shape(pts));
      geo.rotateX(-Math.PI / 2);
      return geo;
    })(),
  };
  return thicket;
}
/** A burst of forged blades for one spot: { root, blades, stones, crack }, the blades
 *  standing on y = 0 (raise `blades` from below to make them burst out). */
export function createThicket(metal = 'bronze', seed = Math.random() * 1000) {
  const t = thicketParts(), root = new THREE.Group(), blades = new THREE.Group();
  let r = Math.floor(seed) * 131 + 7;
  const rnd = () => ((r = (r * 9301 + 49297) % 233280) / 233280);
  const n = 3 + Math.floor(rnd() * 3);
  for (let i = 0; i < n; i++) {
    const m = new THREE.Mesh(t.shards[Math.floor(rnd() * t.shards.length)], t.metal[metal]);
    const main = i === 0, a = rnd() * Math.PI * 2, d = main ? 0 : 0.06 + rnd() * 0.09;
    m.position.set(Math.cos(a) * d, 0, Math.sin(a) * d * 0.6);
    const h = main ? 0.62 + rnd() * 0.12 : 0.28 + rnd() * 0.26;
    m.scale.set(main ? 1.15 : 0.75 + rnd() * 0.3, h, main ? 1.15 : 0.75 + rnd() * 0.3);
    m.rotation.set(main ? (rnd() - 0.5) * 0.15 : Math.sin(a) * (0.25 + rnd() * 0.35), (rnd() - 0.5) * 1.3, main ? (rnd() - 0.5) * 0.15 : -Math.cos(a) * (0.25 + rnd() * 0.35));
    m.castShadow = true;
    blades.add(m);
  }
  root.add(blades);
  const crack = new THREE.Mesh(t.crack, new THREE.MeshBasicMaterial({ color: 0x120c08, transparent: true, opacity: 0.55, depthWrite: false }));
  crack.position.y = 0.004;
  crack.scale.setScalar(0.18 + rnd() * 0.06);
  crack.rotation.y = rnd() * 6;
  root.add(crack);
  const stones = [];
  for (let i = 0; i < 6; i++) {
    const m = new THREE.Mesh(t.stones[i % t.stones.length], t.rock), a = (i / 6) * Math.PI * 2 + rnd();
    m.castShadow = true;
    m.userData.v = [Math.cos(a) * (0.5 + rnd() * 0.9), 1.4 + rnd() * 1.8, Math.sin(a) * (0.3 + rnd() * 0.5)];
    m.userData.spin = [(rnd() - 0.5) * 14, (rnd() - 0.5) * 14];
    m.position.set(Math.cos(a) * 0.06, 0.02, Math.sin(a) * 0.04);
    root.add(m);
    stones.push(m);
  }
  return { root, blades, stones, crack };
}
/** A weapon on its own, blade (or head) along +y: Chiyou's Hundred Weapons, or
 *  (smith 'ogun') the iron Ogun forges, which glows while `heat` is up. */
export function createLooseWeapon(i, smith = 'chiyou') {
  const kinds = smith === 'ogun' ? [cleaver, () => nordicSword(0x5a5e62, 0x3a3a3a), ikengaBlade, () => machete(true)]
    : [() => nordicSword(0x8a6a3a, 0x5a4020), doubleAxe, cleaver, xiphos, khopesh, () => nordicSword(0xb08a50, 0x3a3a3a)];
  const g = kinds[((i % kinds.length) + kinds.length) % kinds.length](), heats = [];
  g.traverse((o) => { if (o.material?.userData.heat) heats.push(o.material.userData.heat); });
  return { g, tip: new THREE.Box3().setFromObject(g).max.y, set heat(k) { for (const h of heats) h.value = k; } };
}

// Freya's sword: a straight Norse blade with a fuller, a gold guard and grip
// wire, and an amber pommel to match the Brisingamen.
function nordicSword(fit = 0xe2b65c, knob = 0xe08a2a) {
  const g = new THREE.Group();
  const add = (geo, m) => { const o = new THREE.Mesh(geo, m); o.castShadow = true; g.add(o); return o; };
  const gold = steel(fit), leather = steel(0x4a3020);
  add(lathe([[0.017, -0.12], [0.018, -0.06], [0.018, 0.0], [0.017, 0.05]], 12), leather);
  for (let k = 0; k < 5; k++) add(lathe([[0.0175, -0.105 + k * 0.03], [0.0195, -0.1 + k * 0.03], [0.0175, -0.095 + k * 0.03]], 10), gold);
  const pommel = add(new THREE.SphereGeometry(0.032, 12, 10), steel(knob));
  pommel.position.y = -0.15;
  pommel.scale.set(1.2, 0.8, 0.7);
  const guard = add(crossGuard(0.18, 0.012), gold);
  guard.position.y = 0.065;
  add(bladeGeometry(straight(0.07, 0.95, through([[0, 0.028], [0.6, 0.0245], [0.86, 0.02], [0.95, 0.012], [1, 0]])), { section: 'fuller', thick: 0.011, steps: 34 }), forged(0xe2e8f0));
  return g;
}

// Surtr's sword: broad black iron from Muspelheim, its edge notched by the end
// of worlds, burning from the point down and never cooling.
function emberSword() {
  const g = new THREE.Group();
  const add = (geo, m) => { const o = new THREE.Mesh(geo, m); o.castShadow = true; g.add(o); return o; };
  const iron = steel(0x4a4340), leather = steel(0x2a1812), coal = forged(0x8a8078);
  coal.userData.heat.value = 0.78;
  add(lathe([[0.019, -0.16], [0.021, -0.08], [0.02, 0.0], [0.02, 0.05]], 12), leather);
  for (let k = 0; k < 6; k++) add(lathe([[0.02, -0.145 + k * 0.032], [0.023, -0.139 + k * 0.032], [0.02, -0.133 + k * 0.032]], 10), iron);
  add(lathe([[0, -0.215], [0.024, -0.205], [0.034, -0.185], [0.026, -0.165], [0.019, -0.155]], 8), iron);
  const guard = add(bladeGeometry(along((t) => [-0.14 + 0.28 * t, 0.062 + 0.04 * (2 * t - 1) ** 2], through([[0, 0.003], [0.25, 0.013], [0.5, 0.021], [0.75, 0.013], [1, 0.003]])), { section: 'ridge', thick: 0.05, steps: 24, root: 0, taper: 1, worn: 0.001 }), forged(0x6a625c));
  guard.position.z = 0;
  add(bladeGeometry(straight(0.07, 1.12, through([[0, 0.034], [0.1, 0.042], [0.55, 0.045], [0.82, 0.04], [0.93, 0.024], [1, 0]])), { section: 'fuller', thick: 0.018, steps: 44, worn: 0.0045, root: 0.06 }), coal);
  for (const [y, h, x] of [[0.3, 0.2, 0.02], [0.45, 0.24, -0.02], [0.62, 0.26, 0.015], [0.78, 0.28, -0.012], [0.94, 0.3, 0.0]]) for (const turn of [0, Math.PI / 2]) {
    const f = flameTongue(h);
    f.position.set(turn ? 0 : x, y, turn ? x : 0);
    f.rotation.y = turn;
    g.add(f);
  }
  return g;
}

// Erlang Shen's three-pointed, double-edged blade: a flat silver head of three
// points on a deep blue shaft banded in silver.
function sanjian() {
  const g = new THREE.Group();
  const add = (geo, m) => { const o = new THREE.Mesh(geo, m); o.castShadow = true; g.add(o); return o; };
  const blue = steel(0x24355e), silver = steel(0xdfe6ee), gold = steel(0xe2b65c);
  add(lathe([[0.015, BUTT + 0.1], [0.017, -0.2], [0.017, 0.4], [0.016, 0.88]]), blue);
  for (const y of [-0.45, -0.1, 0.2, 0.5, 0.86]) add(lathe([[0.0165, y], [0.0205, y + 0.006], [0.0205, y + 0.028], [0.0165, y + 0.034]], 12), silver);
  add(lathe([[0, BUTT - 0.06], [0.013, BUTT], [0.02, BUTT + 0.07], [0.017, BUTT + 0.12]]), gold);
  // The head: a socket, a crossbar, and three flat points.
  add(lathe([[0.017, 0.88], [0.027, 0.9], [0.023, 0.925], [0.031, 0.95], [0.029, 0.985], [0.014, 1.0]], 18), gold);
  const bright = forged(0xe6ecf4);
  add(bladeGeometry(straight(0.915, 1.35, through([[0, 0.016], [0.16, 0.026], [0.4, 0.031], [0.75, 0.018], [1, 0]])), { section: 'ridge', thick: 0.018, steps: 28, root: 0.05 }), bright);
  for (const s of [-1, 1]) { // the side points curve out of the socket and up, sharp on the outside
    const side = add(bladeGeometry(along((t) => { const u = 1 - t; return [s * (3 * u * u * t * 0.075 + 3 * u * t * t * 0.1 + t * t * t * 0.092), 0.97 + 3 * u * u * t * -0.015 + 3 * u * t * t * 0.06 + t * t * t * 0.2]; }, through([[0, 0.012], [0.4, 0.019], [0.75, 0.014], [1, 0]])), { section: 'ridge', thick: 0.014, steps: 24, root: 0.05 }), bright);
    side.position.z = 0.0005 * s;
  }
  return g;
}

/** Xiaotian, Erlang Shen's celestial hound, facing +x with its paws at y = 0.
 *  tick(dt, mode) plays 'run', 'leap' (push off, then hang) or 'land'. */
export function createHound() {
  const g = houndModel();
  if (!g) { const b = blockHound(); let step = 0; return { root: b.root, tick(dt, m) { step += dt * (m === 'leap' ? 6 : 22); b.run(step); } }; }
  const root = new THREE.Group(), dog = cloneRig(g.scene), S = 1.5;
  dog.scale.setScalar(S);
  dog.rotation.y = Math.PI / 2;  // the model faces +z
  dog.position.y = 0.32 * S;     // its paws rest 0.32 below its origin
  root.add(dog);
  const mixer = new THREE.AnimationMixer(dog);
  const clip = (n) => mixer.clipAction(g.animations.find((a) => a.name === n));
  const run = clip('dog_run'), start = clip('wolf_jump_start'), hang = clip('wolf_jump_loop'), land = clip('wolf_jump_end');
  for (const a of [start, land]) { a.setLoop(THREE.LoopOnce, 1); a.clampWhenFinished = true; }
  start.timeScale = 1.4;
  land.timeScale = 1.8;
  run.timeScale = 1.2;
  let mode = null, now = run, t = 0;
  run.play();
  const go = (a) => { if (a === now) return; a.reset().play(); now.crossFadeTo(a, 0.08, false); now = a; };
  return {
    root,
    tick(dt, m) {
      if (m !== mode) { mode = m; t = 0; go(m === 'leap' ? start : m === 'land' ? land : run); }
      t += dt;
      if (mode === 'leap' && now === start && t > start.getClip().duration / start.timeScale - 0.04) go(hang);
      mixer.update(dt);
    },
  };
}

/** One of Anansi's spiderlings, facing +x with its feet at y = 0, about 0.7 m across.
 *  tick(dt, pace) walks its eight legs (pace 0 stands still); fade(a) shows it in and out. */
export function createSpiderling() {
  const g = spiderModel();
  if (!g) return blockSpider();
  const root = new THREE.Group(), body = cloneRig(g.scene), S = 0.115;
  body.scale.setScalar(S);
  body.rotation.y = Math.PI / 2; // the model faces +z
  root.add(body);
  const mats = [];
  body.traverse((o) => { if (o.isMesh) { o.material = o.material.clone(); o.material.transparent = true; mats.push(o.material); } });
  body.updateMatrixWorld(true);
  // Each leg: the bone at its hip swings forward and back about the vertical and lifts about
  // a level axis across it. Legs on alternate sides and places step together, as spiders do.
  const bone = (n) => body.getObjectByName(n);
  const LEGS = [['Bone_031', 'Bone_027'], ['Bone_046', 'Bone_042'], ['Bone_021', 'Bone_017'], ['Bone_011', 'Bone_007'], ['Bone_036', 'Bone_032'], ['Bone_041', 'Bone_037'], ['Bone_026', 'Bone_022'], ['Bone_016', 'Bone_012']];
  const up = new THREE.Vector3(0, 1, 0), legs = [];
  const tips = LEGS.map(([, t]) => bone(t)?.getWorldPosition(new THREE.Vector3()));
  LEGS.forEach(([h, t], k) => {
    const hip = bone(h), tip = tips[k];
    if (!hip || !tip) return;
    const at = hip.getWorldPosition(new THREE.Vector3()), out = tip.clone().sub(at).setY(0).normalize();
    const inv = new THREE.Quaternion().copy(hip.parent.getWorldQuaternion(new THREE.Quaternion())).invert();
    const yaw = up.clone().applyQuaternion(inv), lift = new THREE.Vector3().crossVectors(out, up).applyQuaternion(inv).normalize();
    // Front to back along each side, alternating: 0,2 of one side with 1,3 of the other.
    const side = tip.x > 0 ? 0 : 1, rank = tips.filter((q, j) => q && (q.x > 0 ? 0 : 1) === side && q.z > tip.z).length;
    legs.push({ hip, rest: hip.quaternion.clone(), yaw, lift, phase: ((rank + side) % 2) * Math.PI + rank * 0.35 });
  });
  const qa = new THREE.Quaternion(), qb = new THREE.Quaternion();
  let t = Math.random() * 6;
  return {
    root,
    dispose() { mats.forEach((m) => m.dispose()); },
    fade(a) { for (const m of mats) { m.opacity = a; m.depthWrite = a > 0.95; } },
    tick(dt, pace = 1) {
      t += dt * 22 * pace;
      for (const l of legs) {
        const s = Math.sin(t + l.phase), c = Math.cos(t + l.phase);
        qa.setFromAxisAngle(l.yaw, s * 0.32 * Math.min(1, pace + 0.15));
        qb.setFromAxisAngle(l.lift, Math.max(0, c) * 0.45 * Math.min(1, pace + 0.15));
        l.hip.quaternion.copy(qa).multiply(qb).multiply(l.rest);
      }
      body.position.y = Math.abs(Math.sin(t)) * 0.008 * pace;
    },
  };
}
// The stand-in spider of a few dark shapes, for when the model hasn't loaded.
function blockSpider() {
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const rod = (a, c, r) => { const d = c.clone().sub(a), q = new THREE.CylinderGeometry(r, r, d.length(), 4); q.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d.clone().normalize())); q.translate((a.x + c.x) / 2, (a.y + c.y) / 2, (a.z + c.z) / 2); return q; };
  const parts = [];
  const ab = new THREE.SphereGeometry(0.05, 10, 8); ab.scale(1.25, 0.85, 1); ab.translate(-0.05, 0.06, 0); parts.push(ab.toNonIndexed());
  const th = new THREE.SphereGeometry(0.03, 8, 6); th.translate(0.025, 0.05, 0); parts.push(th.toNonIndexed());
  for (const s of [-1, 1]) for (let k = 0; k < 4; k++) {
    const a = V(0.03 - k * 0.018, 0.05, s * 0.02), kn = V(0.05 - k * 0.04, 0.1, s * 0.07), ft = V(0.07 - k * 0.055, 0, s * 0.11);
    parts.push(rod(a, kn, 0.006).toNonIndexed(), rod(kn, ft, 0.005).toNonIndexed());
  }
  const mat = new THREE.MeshStandardMaterial({ color: 0x0c0a0a, roughness: 0.35, metalness: 0.5, emissive: 0x6a4a10, emissiveIntensity: 0.12, transparent: true });
  const m = new THREE.Mesh(mergeGeometries(parts), mat), root = new THREE.Group();
  m.scale.setScalar(2.6);
  root.add(m);
  return { root, dispose() { mat.dispose(); m.geometry.dispose(); }, fade(a) { mat.opacity = a; }, tick() {} };
}

/** Amadioha's White Ram, facing +x with its hooves at y = 0.
 *  tick(dt, fade) gallops it and glows it in and out (fade 0..1). */
export function createRam() {
  const g = ramModel();
  if (!g) {
    const r = blockRam(), legs = r.userData.legs; let t = 0;
    r.scale.setScalar(1.15);
    const root = new THREE.Group(); root.add(r);
    return { root, dispose() {}, tick(dt, fade) {
      t += dt;
      legs.forEach((l, k) => { l.rotation.z = Math.sin(t * 24 + (k % 2 ? Math.PI : 0) + (k > 1 ? 0.6 : 0)) * 0.7; });
      r.userData.glow.opacity = 0.8 * fade; r.userData.haze.opacity = 0.25 * fade;
    } };
  }
  const root = new THREE.Group(), ram = cloneRig(g.scene), S = RAM_FIT.scale;
  ram.scale.setScalar(S);
  ram.rotation.y = RAM_FIT.turn;
  ram.position.y = RAM_FIT.lift * S;
  root.add(ram);
  // A spirit, not livestock: its own paint, lit from within, glowing in and out.
  const mats = [];
  ram.traverse((o) => {
    if (!o.isMesh) return;
    o.material = o.material.clone();
    Object.assign(o.material, { transparent: true, emissive: new THREE.Color(0xfff4ea), emissiveMap: o.material.map, emissiveIntensity: 0.28 });
    mats.push(o.material);
  });
  // A soft halo about it.
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTexture(), color: 0xfff0f4, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  halo.scale.set(3.2, 2.2, 1);
  halo.position.y = 0.85;
  root.add(halo);
  const mixer = new THREE.AnimationMixer(ram);
  const run = mixer.clipAction(g.animations[0]);
  run.timeScale = 1.5;
  run.play();
  return {
    root,
    dispose() { mats.forEach((m) => m.dispose()); halo.material.dispose(); },
    tick(dt, fade) {
      mixer.update(dt);
      for (const m of mats) { m.opacity = fade; m.depthWrite = fade > 0.95; }
      halo.material.opacity = 0.55 * fade;
    },
  };
}
// How the Meshy ram sits: its scale, which way it faces and how far below its origin its hooves are.
export const RAM_FIT = { scale: 2.2, turn: Math.PI / 2, lift: 0 };  // the model faces +z, hooves at 0, 0.75 m tall
let haloTex = null;
function haloTexture() {
  if (haloTex) return haloTex;
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const x = c.getContext('2d'), r = x.createRadialGradient(64, 64, 0, 64, 64, 64);
  r.addColorStop(0, 'rgba(255,255,255,0.9)'); r.addColorStop(0.4, 'rgba(255,240,240,0.35)'); r.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = r; x.fillRect(0, 0, 128, 128);
  haloTex = new THREE.CanvasTexture(c);
  return haloTex;
}
// The stand-in ram of glowing shapes, for when the model hasn't loaded.
function blockRam() {
  const g = new THREE.Group(), glow = new THREE.MeshBasicMaterial({ color: 0xf4f0ff, transparent: true, opacity: 0.8, depthWrite: false, blending: THREE.AdditiveBlending });
  const haze = new THREE.MeshBasicMaterial({ color: 0xffd8d0, transparent: true, opacity: 0.25, depthWrite: false, blending: THREE.AdditiveBlending });
  const part = (geo, x, y, z, sx = 1, sy = 1, sz = 1) => { const m = new THREE.Mesh(geo, glow); m.position.set(x, y, z); m.scale.set(sx, sy, sz); g.add(m); const h = new THREE.Mesh(geo, haze); h.position.copy(m.position); h.scale.set(sx * 1.25, sy * 1.25, sz * 1.25); g.add(h); return m; };
  const ball = new THREE.SphereGeometry(1, 14, 10);
  part(ball, 0, 0.86, 0, 0.56, 0.3, 0.26); // body
  part(ball, 0.66, 1.08, 0, 0.17, 0.15, 0.12); // head
  part(ball, 0.82, 1.0, 0, 0.1, 0.075, 0.07); // muzzle
  const horn = new THREE.TorusGeometry(0.11, 0.04, 8, 16, Math.PI * 1.6);
  for (const s of [-1, 1]) part(horn, 0.6, 1.12, s * 0.13);
  g.userData.legs = [];
  g.userData.glow = glow;
  g.userData.haze = haze;
  const leg = new THREE.CylinderGeometry(0.045, 0.03, 0.5, 8);
  leg.translate(0, -0.25, 0);
  for (const [x, z] of [[0.36, 0.12], [0.36, -0.12], [-0.38, 0.12], [-0.38, -0.12]]) g.userData.legs.push(part(leg, x, 0.62, z));
  return g;
}

// The stand-in hound of a few shapes, for when the model hasn't loaded.
function blockHound() {
  const root = new THREE.Group();
  const fur = new THREE.MeshStandardMaterial({ color: 0x15161a, roughness: 0.55, metalness: 0.15, emissive: 0x1a2440, emissiveIntensity: 0.18 });
  const add = (geo, x, y, z, parent = root) => { const o = new THREE.Mesh(geo, fur); o.position.set(x, y, z); o.castShadow = true; parent.add(o); return o; };
  // A deep chest, a lean waist and haunches: a sighthound's line.
  const chest = add(new THREE.SphereGeometry(0.2, 14, 12), 0.22, 0.6, 0);
  chest.scale.set(1.25, 1.15, 0.85);
  const waist = add(new THREE.CapsuleGeometry(0.11, 0.3, 6, 12), -0.06, 0.6, 0);
  waist.rotation.z = Math.PI / 2 - 0.12;
  const haunch = add(new THREE.SphereGeometry(0.15, 12, 10), -0.3, 0.6, 0);
  haunch.scale.set(1.1, 1.05, 0.9);
  const neck = add(new THREE.CylinderGeometry(0.075, 0.12, 0.28, 10), 0.42, 0.78, 0);
  neck.rotation.z = -0.75;
  const head = new THREE.Group();
  head.position.set(0.54, 0.9, 0);
  root.add(head);
  add(new THREE.SphereGeometry(0.105, 12, 10), 0, 0, 0, head).scale.set(1.15, 0.95, 0.9);
  const snout = add(new THREE.CylinderGeometry(0.035, 0.065, 0.24, 10), 0.17, -0.035, 0, head);
  snout.rotation.z = -Math.PI / 2;
  add(new THREE.SphereGeometry(0.022, 8, 6), 0.29, -0.03, 0, head); // nose
  for (const sd of [-1, 1]) { const ear = add(new THREE.ConeGeometry(0.038, 0.14, 6), -0.03, 0.12, sd * 0.055, head); ear.rotation.set(sd * 0.25, 0, 0.25); }
  const eyeM = new THREE.MeshBasicMaterial({ color: 0xffd060 });
  for (const sd of [-1, 1]) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.018, 6, 6), eyeM); e.position.set(0.075, 0.03, sd * 0.06); head.add(e); }
  const tail = add(new THREE.CylinderGeometry(0.014, 0.035, 0.36, 8), -0.5, 0.68, 0);
  tail.rotation.z = 1.1;
  // Legs in two parts, a thigh and a shin, with a paw: they bend as they run.
  const legs = [];
  for (const [x, z, front] of [[0.28, 0.085, 1], [0.28, -0.085, 1], [-0.3, 0.085, 0], [-0.3, -0.085, 0]]) {
    const hip = new THREE.Group();
    hip.position.set(x, 0.58, z);
    root.add(hip);
    add(new THREE.CylinderGeometry(front ? 0.045 : 0.06, 0.04, 0.26, 8), 0, -0.13, 0, hip);
    const knee = new THREE.Group();
    knee.position.set(0, -0.26, 0);
    hip.add(knee);
    add(new THREE.CylinderGeometry(0.032, 0.026, 0.27, 8), 0, -0.135, 0, knee);
    add(new THREE.SphereGeometry(0.035, 8, 6), 0.02, -0.28, 0, knee).scale.set(1.4, 0.7, 1);
    legs.push([hip, knee, front]);
  }
  root.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  return { root, run(t) {
    legs.forEach(([hip, knee, front], i) => {
      const ph = t + (i % 2 ? Math.PI : 0) + (front ? 0 : 0.7);
      hip.rotation.z = Math.sin(ph) * 0.6;
      knee.rotation.z = (front ? -1 : 1) * (0.25 + 0.35 * Math.max(0, Math.cos(ph)));
    });
    tail.rotation.z = 1.1 + Math.sin(t * 0.5) * 0.2;
  } };
}

// Oshun's: a short brass sword with a leaf blade, and her round brass fan
// (abebe) on a short handle, its face beaten with rings and a fringe of points.
function brassSword() {
  const g = new THREE.Group();
  const add = (geo, m) => { const o = new THREE.Mesh(geo, m); o.castShadow = true; g.add(o); return o; };
  const brass = steel(0xd8a24a), dark = steel(0x6a4020);
  add(lathe([[0.016, -0.1], [0.017, -0.04], [0.016, 0.03]], 10), dark);
  const pom = add(new THREE.SphereGeometry(0.024, 10, 8), brass);
  pom.position.y = -0.12;
  const guard = add(crossGuard(0.11, 0.009), brass);
  guard.position.y = 0.04;
  add(bladeGeometry(straight(0.042, 0.65, through([[0, 0.017], [0.25, 0.024], [0.55, 0.03], [0.82, 0.018], [1, 0]])), { section: 'fuller', thick: 0.01, steps: 30 }), forged(0xe6b25a));
  return g;
}
function brassFan() {
  const g = new THREE.Group();
  const add = (geo, m) => { const o = new THREE.Mesh(geo, m); o.castShadow = true; g.add(o); return o; };
  const brass = steel(0xd8a24a), deep = steel(0xa86e22);
  add(lathe([[0.014, -0.08], [0.016, 0.0], [0.014, 0.08]], 10), deep);
  const face = add(new THREE.CylinderGeometry(0.15, 0.15, 0.008, 28), brass);
  face.rotation.x = Math.PI / 2;
  face.position.y = 0.23;
  for (const r of [0.06, 0.11, 0.15]) {
    const ring = add(new THREE.TorusGeometry(r, 0.005, 6, 28), deep);
    ring.position.y = 0.23;
  }
  for (let k = 0; k < 16; k++) {
    const a = (k / 16) * Math.PI * 2, tip = add(new THREE.ConeGeometry(0.012, 0.04, 4), brass);
    tip.position.set(Math.sin(a) * 0.17, 0.23 + Math.cos(a) * 0.17, 0);
    tip.rotation.z = -a;
  }
  return g;
}

// Loki's knives: a curved bronze-gold blade with a dark green grip bound in gold,
// and a serpent's head for a pommel.
function serpentKnife() {
  const g = new THREE.Group();
  const add = (geo, m) => { const o = new THREE.Mesh(geo, m); o.castShadow = true; g.add(o); return o; };
  const gold = steel(0xd2a85a), grip = steel(0x22402a);
  add(lathe([[0.016, -0.11], [0.018, -0.06], [0.017, 0.0], [0.016, 0.03]], 10), grip);
  for (let k = 0; k < 3; k++) add(lathe([[0.017, -0.09 + k * 0.035], [0.0195, -0.085 + k * 0.035], [0.017, -0.08 + k * 0.035]], 10), gold);
  const head = add(new THREE.SphereGeometry(0.022, 10, 8), gold);
  head.position.set(0.006, -0.13, 0);
  head.scale.set(1.5, 0.9, 0.8);
  const guard = add(crossGuard(0.095, 0.008), gold);
  guard.position.y = 0.04;
  add(bladeGeometry(along((t) => [0.026 * Math.sin(t * Math.PI) - 0.012 * t * t, 0.042 + 0.305 * t], through([[0, 0.013], [0.6, 0.011], [1, 0]]), through([[0, 0.014], [0.45, 0.017], [0.8, 0.01], [1, 0]])), { section: 'single', thick: 0.008, steps: 26 }), forged(0xe0cc94));
  return g;
}

/** One of Artemis's arrows: ash shaft, a silver leaf head and three white vanes.
 *  Its tail is at the origin and it points along +x. */
// Arrows: Artemis's silver-headed and white-fletched; Ochosi's (style 'brass')
// brass-headed and fletched dark green.
export function createArrow(style) {
  const g = new THREE.Group();
  const add = (geo, m, x = 0) => { const o = new THREE.Mesh(geo, m); o.position.x = x; o.castShadow = true; g.add(o); return o; };
  const brass = style === 'brass', sun = style === 'sun';
  const silver = steel(brass ? 0xd0a050 : sun ? 0xf0c464 : 0xdfe6ee), shaft = steel(brass ? 0x6a4a30 : sun ? 0xc8a878 : 0x9a7a56), feather = new THREE.MeshStandardMaterial({ color: brass ? 0x2f5a2a : sun ? 0xfff4dc : 0xeef2f8, roughness: 0.7, side: THREE.DoubleSide });
  add(new THREE.CylinderGeometry(0.0045, 0.0045, 0.72, 6), shaft, 0.37).rotation.z = Math.PI / 2;
  add(barbed(0.085, 0.015, 0.009, 0.014).rotateZ(-Math.PI / 2), forged(silver.color), 0.725);
  for (let k = 0; k < 3; k++) {
    const vane = new THREE.Mesh(new THREE.PlaneGeometry(0.1, 0.02), feather);
    vane.position.set(0.08, 0.011, 0);
    const holder = new THREE.Group();
    holder.rotation.x = k * Math.PI * 2 / 3;
    holder.add(vane);
    g.add(holder);
  }
  add(new THREE.CylinderGeometry(0.006, 0.006, 0.014, 6), silver, 0.006).rotation.z = Math.PI / 2;
  return g;
}

// The silver bow: a short recurve, held at its grip with the string toward her.
// Built along +y about the grip; +z is the back of the bow, toward the foe.
const BOW_TIP = new THREE.Vector3(0, 0.56, -0.17);
// Ochosi's (style 'brass'): the same shape in dark polished wood, its grip and
// tips bound in brass, a brass arrowhead at the grip instead of the moon.
function silverBow(style) {
  const g = new THREE.Group();
  const brass = style === 'brass', sun = style === 'sun';
  const silver = steel(brass ? 0x4a2e1c : sun ? 0xe8b65a : 0xe4eaf2), leather = steel(sun ? 0xeadfc8 : 0x5a3f28), trim = brass ? steel(0xd0a050) : silver;
  const limb = (s) => {
    const pts = [[0.04, 0.0], [0.16, -0.03], [0.32, -0.09], [0.46, -0.15], [0.54, -0.175], [0.6, -0.15]].map(([y, z]) => new THREE.Vector3(0, s * y, z));
    const tube = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 20, 0.011, 6);
    const P = tube.attributes.position;  // flat limbs, narrowing toward the tips
    for (let i = 0; i < P.count; i++) P.setX(i, P.getX(i) * (1.9 - Math.min(1, Math.abs(P.getY(i)) / 0.6)));
    tube.computeVertexNormals();
    const m = new THREE.Mesh(tube, silver);
    m.castShadow = true;
    g.add(m);
  };
  limb(1);
  limb(-1);
  g.add(new THREE.Mesh(new THREE.CylinderGeometry(0.019, 0.019, 0.12, 10), leather));
  for (const y of [-0.065, 0.065]) { const r = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.012, 10), trim); r.position.y = y; g.add(r); }
  if (brass) {
    for (const s of [1, -1]) { const tip = new THREE.Mesh(new THREE.ConeGeometry(0.014, 0.05, 6), trim); tip.position.set(0, s * 0.585, -0.15); tip.rotation.x = s > 0 ? 0 : Math.PI; g.add(tip); }
    const head = new THREE.Mesh(new THREE.ConeGeometry(0.018, 0.05, 4), trim);
    head.position.set(0, 0.105, 0.012);
    head.scale.set(1, 1, 0.3);
    g.add(head);
  } else if (sun) {
    // Apollo's: a sun at the grip, a gold disc with twelve rays, and gold tips.
    const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.008, 16), silver);
    disc.rotation.z = Math.PI / 2;
    disc.position.set(0, 0.115, 0.016);
    g.add(disc);
    for (let k = 0; k < 12; k++) {
      const a = k * Math.PI / 6, ray = new THREE.Mesh(new THREE.ConeGeometry(0.007, k % 2 ? 0.022 : 0.034, 4), silver);
      ray.position.set(0, 0.115 + Math.cos(a) * (k % 2 ? 0.035 : 0.041), 0.016 + Math.sin(a) * (k % 2 ? 0.035 : 0.041));
      ray.rotation.x = a;
      g.add(ray);
    }
    for (const s of [1, -1]) { const tip = new THREE.Mesh(new THREE.SphereGeometry(0.016, 10, 8), silver); tip.position.set(0, s * 0.6, -0.15); g.add(tip); }
  } else {
    const moon = new THREE.Mesh(new THREE.TorusGeometry(0.03, 0.006, 6, 18, Math.PI * 1.2), silver);
    moon.position.set(0, 0.11, 0.012);
    moon.rotation.y = Math.PI / 2;
    g.add(moon);
  }
  const cord = new THREE.MeshBasicMaterial({ color: brass ? 0xd8ccb0 : sun ? 0xfff0c8 : 0xf2f4f8 });
  const up = new THREE.Mesh(new THREE.CylinderGeometry(0.0022, 0.0022, 1, 4), cord), down = up.clone();
  g.add(up, down);
  const arrow = createArrow(style);
  arrow.visible = false;
  g.add(arrow);
  const Y = new THREE.Vector3(0, 1, 0), X = new THREE.Vector3(1, 0, 0), top = BOW_TIP.clone(), bot = BOW_TIP.clone().setY(-BOW_TIP.y), rest = new THREE.Vector3(0, 0, BOW_TIP.z), n = new THREE.Vector3(), d = new THREE.Vector3();
  const span = (m, a, b) => { m.position.copy(a).add(b).multiplyScalar(0.5); m.scale.y = a.distanceTo(b); m.quaternion.setFromUnitVectors(Y, d.copy(b).sub(a).normalize()); };
  /** Draw the string to `hand` (in the bow's own space) by k, 0 to 1. */
  g.userData.draw = (hand, k) => {
    n.copy(hand);
    n.x = 0;
    n.y = Math.max(-0.12, Math.min(0.12, n.y));
    n.z = Math.max(-0.62, Math.min(BOW_TIP.z, n.z));
    n.lerpVectors(rest, n, k);
    span(up, top, n);
    span(down, n, bot);
    arrow.visible = k > 0.4;
    if (arrow.visible) {
      arrow.position.copy(n);
      arrow.quaternion.setFromUnitVectors(X, d.set(0, -n.y * 0.6, 0.3 - n.z).normalize());
    }
  };
  g.userData.draw(rest, 0);
  return g;
}

// Artemis's quiver: tan deer-hide banded in silver, slung across her back from
// her left hip to over her right shoulder, with silver-fletched arrows standing
// out of it. Built along +y, centred on the middle of the quiver.
// Ochosi's (style 'brass'): dark leather banded in brass, green-fletched arrows.
function quiver(style) {
  const g = new THREE.Group();
  const add = (geo, m, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = true; g.add(o); return o; };
  const brass = style === 'brass', sun = style === 'sun';
  const hide = steel(brass ? 0x4e3422 : sun ? 0xe6dcc6 : 0x7a5a3a), dark = steel(brass ? 0x2e2016 : sun ? 0xd8a850 : 0x4a3424), silver = steel(brass ? 0xd0a050 : sun ? 0xe8b65a : 0xdfe6ee), shaft = steel(brass ? 0x6a4a30 : sun ? 0xc8a878 : 0x8a6a48), feather = new THREE.MeshStandardMaterial({ color: brass ? 0x2f5a2a : sun ? 0xfff4dc : 0xe8ecf2, roughness: 0.7, side: THREE.DoubleSide });
  add(lathe([[0.042, -0.28], [0.05, -0.26], [0.054, 0.0], [0.058, 0.26], [0.058, 0.28]], 16), hide);
  add(lathe([[0, -0.3], [0.04, -0.295], [0.046, -0.28]], 16), silver);  // the cap
  for (const y of [-0.24, 0.02, 0.255]) add(lathe([[0.056 + y * 0.012, y], [0.061 + y * 0.012, y + 0.006], [0.061 + y * 0.012, y + 0.022], [0.056 + y * 0.012, y + 0.028]], 16), y > 0.2 ? silver : dark);
  if (sun) {  // a gold sun on the quiver instead of the moon
    add(new THREE.CylinderGeometry(0.022, 0.022, 0.006, 16), silver, 0, 0.12, -0.058).rotation.x = Math.PI / 2;
    for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4, ray = add(new THREE.ConeGeometry(0.006, 0.02, 4), silver, Math.sin(a) * 0.031, 0.12 + Math.cos(a) * 0.031, -0.058); ray.rotation.z = -a; }
  } else {
    const moon = add(new THREE.TorusGeometry(0.026, 0.006, 6, 16, Math.PI * 1.2), silver, 0, 0.12, -0.057);
    moon.rotation.z = -0.9;
  }
  // Arrows: shafts standing out of the mouth, each with three silver-white vanes.
  const spots = [[0, 0], [0.026, 0.012], [-0.026, 0.01], [0.012, -0.026], [-0.016, -0.024], [0.03, -0.012], [-0.03, -0.006]];
  spots.forEach(([x, z], i) => {
    const h = 0.2 + (i % 3) * 0.025;
    add(new THREE.CylinderGeometry(0.0045, 0.0045, h + 0.08, 6), shaft, x, 0.28 + (h - 0.08) / 2, z);
    for (let k = 0; k < 3; k++) {
      const vane = add(new THREE.PlaneGeometry(0.022, 0.09), feather, x, 0.28 + h - 0.07, z);
      vane.rotation.y = i * 0.7 + k * (Math.PI * 2 / 3);
      vane.translateX(0.011);
    }
    add(new THREE.CylinderGeometry(0.006, 0.006, 0.012, 6), silver, x, 0.28 + h - 0.006, z);  // the nock
  });
  return g;
}

/** Sling the quiver on a body's upper back: it rides on the Spine2 bone, placed
 *  where it sits on the model at rest. */
export function wearQuiver(body, style) {
  let mesh = null;
  body.model.traverse((o) => { if (o.isSkinnedMesh && !mesh && o.skeleton.bones.some((b) => /Spine2$/.test(b.name))) mesh = o; });
  if (!mesh) return null;
  const i = mesh.skeleton.bones.findIndex((b) => /Spine2$/.test(b.name));
  const q = quiver(style);
  const rest = new THREE.Matrix4().compose(new THREE.Vector3(0.0, 1.3, -0.18), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, 0.45)), new THREE.Vector3(1, 1, 1));
  mesh.skeleton.boneInverses[i].clone().multiply(mesh.bindMatrix).multiply(rest).decompose(q.position, q.quaternion, q.scale);
  mesh.skeleton.bones[i].add(q);
  return q;
}

// Huginn and Muninn, facing +x with wings out along z. The model is one rigid
// mesh, so the wings beat in the vertex shader: everything beyond the shoulders
// swings up or down about them, the tips a little further than the roots.
const SHOULDER = 0.07;
export function createRaven() {
  const src = ravenModel();
  if (!src) return blockRaven();
  const flap = { value: 0 };
  const mat = src.material.clone();
  Object.assign(mat, { roughness: 0.55, metalness: 0.1, side: THREE.DoubleSide });
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.uFlap = flap;
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', `#include <common>
uniform float uFlap;
vec3 beat(vec3 p) {
  float d = abs(p.z) - ${SHOULDER.toFixed(3)};
  if (d <= 0.0) return p;
  float a = uFlap * (0.75 + 0.6 * d) * smoothstep(0.0, 0.06, d);
  float s = sign(p.z);
  return vec3(p.x, p.y * cos(a) + d * sin(a), s * (${SHOULDER.toFixed(3)} + d * cos(a) - p.y * sin(a)));
}`)
      .replace('#include <beginnormal_vertex>', `#include <beginnormal_vertex>
{ float d_ = abs(position.z) - ${SHOULDER.toFixed(3)}; if (d_ > 0.0) { float a_ = uFlap * (0.75 + 0.6 * d_) * smoothstep(0.0, 0.06, d_); float s_ = sign(position.z); objectNormal = vec3(objectNormal.x, objectNormal.y * cos(a_) + s_ * objectNormal.z * sin(a_), objectNormal.z * cos(a_) - s_ * objectNormal.y * sin(a_)); } }`)
      .replace('#include <begin_vertex>', 'vec3 transformed = beat(position);');
  };
  mat.customProgramCacheKey = () => 'raven-beat';
  const mesh = new THREE.Mesh(src.geometry, mat);
  mesh.castShadow = true;
  mesh.frustumCulled = false;
  const root = new THREE.Group();
  root.add(mesh);
  return { root, flap(t) { flap.value = Math.sin(t) * 0.85; } };
}

// The stand-in raven of a few black shapes, for when the model hasn't loaded.
function blockRaven() {
  const root = new THREE.Group();
  const black = new THREE.MeshStandardMaterial({ color: 0x14161c, roughness: 0.45, metalness: 0.2 });
  const beak = new THREE.MeshStandardMaterial({ color: 0x2a2c30, roughness: 0.6 });
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.09, 12, 8), black);
  body.scale.set(1.9, 0.9, 0.9);
  root.add(body);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 8), black);
  head.position.set(0.17, 0.03, 0);
  root.add(head);
  const bill = new THREE.Mesh(new THREE.ConeGeometry(0.022, 0.09, 6), beak);
  bill.rotation.z = -Math.PI / 2;
  bill.position.set(0.25, 0.02, 0);
  root.add(bill);
  const tail = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.18, 4), black);
  tail.rotation.z = Math.PI / 2;
  tail.scale.set(1, 1, 0.3);
  tail.position.set(-0.22, 0, 0);
  root.add(tail);
  const wings = [];
  for (const s of [-1, 1]) {
    const shape = new THREE.Shape();
    shape.moveTo(0.06, 0); shape.lineTo(-0.02, 0.36); shape.lineTo(-0.1, 0.42); shape.lineTo(-0.12, 0.3); shape.lineTo(-0.1, 0.12); shape.lineTo(-0.08, 0);
    const geo = new THREE.ShapeGeometry(shape);
    geo.rotateX(s * Math.PI / 2); // lie flat, out to the side
    const hinge = new THREE.Group();
    hinge.position.set(0.02, 0.03, s * 0.05);
    const wing = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: 0x14161c, roughness: 0.5, metalness: 0.15, side: THREE.DoubleSide }));
    hinge.add(wing);
    root.add(hinge);
    wings.push([hinge, s]);
  }
  root.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  return { root, flap(t) { for (const [h, s] of wings) h.rotation.x = s * Math.sin(t) * 0.9; } };
}

// Horus's spear: Athena's shape, in lapis and gold, with a falcon's tail of
// gold feathers below the blade.
function lance() {
  const mats = { wood: steel(0x2c4f9e), gold: steel(0xe3b45c), steel: forged(0xf2cf7a) };
  const g = new THREE.Group();
  const add = (geo, m) => { const o = new THREE.Mesh(geo, m); o.castShadow = true; g.add(o); return o; };
  for (const [m, geo] of spearParts()) add(geo, mats[m]);
  for (let k = 0; k < 5; k++) add(lathe([[0.0168, 0.12 + k * 0.12], [0.0192, 0.128 + k * 0.12], [0.0192, 0.142 + k * 0.12], [0.0168, 0.15 + k * 0.12]], 12), mats.gold);
  for (const s of [-1, 1]) for (let k = 0; k < 3; k++) {
    const f = add(new THREE.ConeGeometry(0.012, 0.11 - k * 0.02, 4), mats.gold);
    f.scale.set(1, 1, 0.35);
    f.position.set(s * (0.022 + k * 0.012), 0.84 - k * 0.014, 0);
    f.rotation.z = s * (2.5 - k * 0.22);
  }
  return g;
}

// Hades's bident: a shaft of blackened iron bound in silver, and two barbed
// prongs from a crossbar shaped like a pair of horns.
function bident() {
  const iron = steel(0x4a4440), silver = steel(0xd0d4dc), dark = steel(0x2a2624);
  const g = new THREE.Group();
  const add = (geo, m) => { const o = new THREE.Mesh(geo, m); o.castShadow = true; g.add(o); return o; };
  add(lathe([[0.016, BUTT + 0.1], [0.018, -0.2], [0.018, 0.4], [0.016, 0.86]]), iron);
  for (let k = 0; k < 4; k++) add(lathe([[0.017, 0.2 + k * 0.16], [0.021, 0.21 + k * 0.16], [0.021, 0.225 + k * 0.16], [0.017, 0.235 + k * 0.16]], 12), silver);
  add(lathe([[0.018, -0.1], [0.022, -0.095], [0.022, 0.095], [0.018, 0.1]]), silver);
  add(lathe([[0, BUTT - 0.08], [0.014, BUTT - 0.02], [0.022, BUTT + 0.06], [0.018, BUTT + 0.12]]), silver);
  add(lathe([[0.017, 0.84], [0.026, 0.86], [0.022, 0.9]]), silver);
  // the horns of the crossbar, curving up into the prongs
  const curve = new THREE.CatmullRomCurve3([new THREE.Vector3(0, 0.9, 0), new THREE.Vector3(0.06, 0.91, 0), new THREE.Vector3(0.085, 0.96, 0), new THREE.Vector3(0.075, 1.02, 0)]);
  for (const s of [-1, 1]) {
    const tube = new THREE.TubeGeometry(curve, 12, 0.012, 6);
    const o = add(tube, dark);
    o.scale.x = s;
    const prong = add(new THREE.CylinderGeometry(0.008, 0.011, 0.16, 6), dark);
    prong.position.set(s * 0.075, 1.1, 0);
    const tip = add(barbed(0.15, 0.026, 0.018, 0.03), forged(0xd6dbe4));
    tip.position.set(s * 0.075, 1.15, 0);
  }
  add(new THREE.SphereGeometry(0.026, 12, 8), silver).position.set(0, 0.905, 0);
  return g;
}

// The ose: Sango's double axe. A carved handle wrapped in red and white beads,
// two flaring brass blades, a small crown above them.
function doubleAxe() {
  const g = new THREE.Group();
  const add = (geo, mat) => { const m = new THREE.Mesh(geo, mat); m.castShadow = true; g.add(m); return m; };
  const brass = steel(0xe0ad55), wood = steel(0x5a3620), red = steel(0xb3261a), white = steel(0xf2ece0);
  add(lathe([[0, -0.34], [0.02, -0.335], [0.028, -0.31], [0.022, -0.28], [0.019, -0.26]], 16), brass);
  add(lathe([[0.019, -0.27], [0.0205, -0.1], [0.019, 0.02], [0.021, 0.2], [0.019, 0.4], [0.021, 0.62]], 16), wood);
  // Beads, in bands either side of the grip.
  for (const y0 of [-0.2, 0.13, 0.31]) for (let i = 0; i < 4; i++) {
    const r = new THREE.TorusGeometry(0.0235, 0.0068, 6, 18);
    r.rotateX(Math.PI / 2);
    r.translate(0, y0 + i * 0.0135, 0);
    add(r, i % 2 ? white : red);
  }
  // Each blade: a waisted neck flaring to a broad curved edge, thinning to it.
  const N = 18, M = 10, pos = [], idx = [];
  for (let i = 0; i <= N; i++) {
    const u = i / N, z = 0.018 + 0.225 * u - 0.0;
    const half = 0.045 + 0.04 * u + 0.135 * Math.pow(u, 2.6);
    const thick = 0.02 * (1 - 0.35 * u) * (u > 0.8 ? 1 - ((u - 0.8) / 0.2) * 0.97 : 1);
    for (let j = 0; j <= M; j++) {
      const v = (j / M) * 2 - 1;
      const bow = -0.055 * u * v * v; // the edge is an arc
      pos.push(thick * (1 - 0.35 * v * v), 0.46 + v * half, z + bow, -thick * (1 - 0.35 * v * v), 0.46 + v * half, z + bow);
      if (i && j) {
        const a = ((i - 1) * (M + 1) + j - 1) * 2, b = ((i - 1) * (M + 1) + j) * 2, c = (i * (M + 1) + j - 1) * 2, d = (i * (M + 1) + j) * 2;
        idx.push(a, b, c, c, b, d, a + 1, c + 1, b + 1, b + 1, c + 1, d + 1);
        if (j === 1) idx.push(a, c, a + 1, a + 1, c, c + 1);
        if (j === M) idx.push(b, b + 1, d, d, b + 1, d + 1);
      }
    }
  }
  const blade = new THREE.BufferGeometry();
  blade.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  blade.setIndex(idx);
  blade.computeVertexNormals();
  const brass2 = steel(0xe0ad55, { side: THREE.DoubleSide });
  add(blade, brass2);
  add(blade, brass2).rotation.y = Math.PI;
  // A lightning mark raised on every face, and the collar between the blades.
  const bolt = new THREE.Shape();
  [[0.0, 0.052], [0.026, 0.052], [0.012, 0.012], [0.03, 0.012], [-0.012, -0.06], [0.0, -0.012], [-0.018, -0.012]].forEach(([x, y], i) => (i ? bolt.lineTo(x, y) : bolt.moveTo(x, y)));
  const mark = new THREE.ExtrudeGeometry(bolt, { depth: 0.006, bevelEnabled: true, bevelSize: 0.003, bevelThickness: 0.003, bevelSegments: 1 });
  for (const side of [-1, 1]) for (const z of [-0.115, 0.115]) {
    const m = add(mark, steel(0xf0d08a));
    m.position.set(side * 0.014, 0.46, z);
    m.rotation.y = side * Math.PI / 2;
  }
  add(lathe([[0.02, 0.385], [0.034, 0.395], [0.036, 0.42], [0.03, 0.46], [0.036, 0.5], [0.034, 0.525], [0.02, 0.535]], 18), brass);
  add(lathe([[0.02, 0.6], [0.027, 0.61], [0.022, 0.63], [0.03, 0.655], [0.02, 0.685], [0, 0.7]], 16), brass);
  return g;
}

// Mjolnir: a great block of dark iron on a handle that came out too short.
function knotPlate() {
  const draw = (relief) => {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 128;
    const g = c.getContext('2d');
    g.fillStyle = relief ? '#777' : '#7b838c';
    g.fillRect(0, 0, 256, 128);
    const line = relief ? '#fff' : '#d4dbe2', dark = relief ? '#222' : '#343a41';
    g.strokeStyle = dark; g.lineWidth = 12; g.strokeRect(10, 10, 236, 108);
    g.strokeStyle = line; g.lineWidth = 6; g.strokeRect(10, 10, 236, 108);
    // Three interlaced cords across the face.
    for (const pass of [[13, dark], [7, line]]) for (let k = 0; k < 3; k++) {
      g.strokeStyle = pass[1]; g.lineWidth = pass[0];
      g.beginPath();
      for (let x = 26; x <= 230; x += 3) { const y = 64 + Math.sin((x - 26) / 204 * Math.PI * 4 + k * 2.094) * 34; x === 26 ? g.moveTo(x, y) : g.lineTo(x, y); }
      g.stroke();
    }
    const t = new THREE.CanvasTexture(c);
    if (!relief) t.colorSpace = THREE.SRGBColorSpace;
    return t;
  };
  return { map: draw(false), bumpMap: draw(true), bumpScale: 4 };
}

function hammer() {
  const g = new THREE.Group();
  const add = (geo, mat) => { const m = new THREE.Mesh(geo, mat); m.castShadow = true; g.add(m); return m; };
  const iron = steel(0x8b939c), bright = steel(0xcfd6dd), hide = steel(0x6b4327), gold = steel(0xd2a85a);
  // Handle: wrapped leather, a ringed pommel with a strap loop.
  add(lathe([[0.02, -0.12], [0.0215, 0], [0.02, 0.1], [0.022, 0.3]], 14), hide);
  for (let i = 0; i < 14; i++) { const r = new THREE.TorusGeometry(0.0215, 0.0045, 5, 16); r.rotateX(Math.PI / 2 + 0.25); r.translate(0, -0.1 + i * 0.026, 0); add(r, hide); }
  add(lathe([[0, -0.175], [0.02, -0.17], [0.031, -0.15], [0.027, -0.13], [0.02, -0.115]], 16), bright);
  const loop = new THREE.TorusGeometry(0.03, 0.006, 6, 18);
  loop.rotateY(Math.PI / 2);
  loop.translate(0, -0.2, 0);
  add(loop, hide);
  add(lathe([[0.022, 0.235], [0.036, 0.25], [0.036, 0.285], [0.05, 0.3]], 16), gold);
  // Head: a bevelled block along z, flaring to two striking faces.
  const shape = new THREE.Shape();
  const w = 0.082, b = 0.026;
  shape.moveTo(-w + b, -w); shape.lineTo(w - b, -w); shape.lineTo(w, -w + b); shape.lineTo(w, w - b); shape.lineTo(w - b, w); shape.lineTo(-w + b, w); shape.lineTo(-w, w - b); shape.lineTo(-w, -w + b);
  const block = (len, k, mat, z) => { const e = new THREE.ExtrudeGeometry(shape, { depth: len, bevelEnabled: true, bevelSize: 0.008, bevelThickness: 0.01, bevelSegments: 2 }); e.translate(0, 0, -len / 2); e.scale(k, k, 1); const m = add(e, mat); m.position.set(0, 0.385, z); return m; };
  block(0.2, 0.92, iron, 0);
  for (const s of [-1, 1]) {
    block(0.05, 1.1, iron, s * 0.125);
    block(0.012, 0.98, bright, s * 0.163);
    block(0.018, 1.0, gold, s * 0.085);
  }
  const plate = steel(0xffffff, knotPlate());
  for (const s of [-1, 1]) {
    const p = add(new THREE.PlaneGeometry(0.145, 0.095), plate);
    p.position.set(s * 0.0865, 0.385, 0);
    p.rotation.y = s * Math.PI / 2;
  }
  add(lathe([[0.04, 0.455], [0.034, 0.475], [0.016, 0.49], [0, 0.495]], 14), gold);
  return g;
}

// Ruyi Jingu Bang: black iron from end to end, capped in gold.
function staff() {
  const g = new THREE.Group();
  const add = (geo, mat) => { const m = new THREE.Mesh(geo, mat); m.castShadow = true; g.add(m); return m; };
  const iron = steel(0x4a4146), gold = steel(0xeab95c), red = steel(0xa32a1c);
  add(lathe([[0.0185, -0.82], [0.0195, 0], [0.0185, 0.98]], 16), iron);
  for (const [a, s] of [[-0.82, -1], [0.98, 1]]) {
    const at = (r, d) => [r, a - s * d];
    const rows = [at(0, -0.012), at(0.016, -0.01), at(0.027, 0), at(0.03, 0.02), at(0.025, 0.035), at(0.0255, 0.15), at(0.03, 0.16), at(0.0305, 0.178), at(0.025, 0.19), at(0.0195, 0.2)];
    add(lathe(s > 0 ? rows.slice().reverse() : rows, 18), gold);
    for (const d of [0.07, 0.1, 0.13]) { const r = new THREE.TorusGeometry(0.0258, 0.0036, 6, 20); r.rotateX(Math.PI / 2); r.translate(0, a - s * d, 0); add(r, red); }
    add(lathe([[0.0197, a - s * 0.3 - 0.02], [0.0225, a - s * 0.3 - 0.012], [0.0225, a - s * 0.3 + 0.012], [0.0197, a - s * 0.3 + 0.02]], 16), gold);
  }
  return g;
}

/** Anansi's: a dark staff forked at the head, a web strung between the prongs and a gold spider in it. */
function webStaff() {
  const g = new THREE.Group();
  const add = (geo, mat, shadow = true) => { const m = new THREE.Mesh(geo, mat); m.castShadow = shadow; g.add(m); return m; };
  const wood = steel(0x2e2019), gold = steel(0xd9a94a), black = steel(0x141012);
  const silk = new THREE.MeshStandardMaterial({ color: 0xf2ecdc, roughness: 0.6, transparent: true, opacity: 0.85 });
  const V = (x, y, z = 0) => new THREE.Vector3(x, y, z);
  // A rod from a to b of radius r.
  const rod = (a, b, r, sides = 6) => { const d = b.clone().sub(a), c = new THREE.CylinderGeometry(r, r, d.length(), sides); c.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1), d.clone().normalize())); c.translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2); return c; };
  add(lathe([[0.017, -0.82], [0.0195, -0.2], [0.0195, 0.3], [0.017, 0.86]], 14), wood);
  add(lathe([[0, -0.86], [0.016, -0.85], [0.023, -0.82], [0.023, -0.76], [0.019, -0.74]], 14), gold);
  for (const y of [-0.3, 0.3, 0.8]) add(lathe([[0.018, y - 0.014], [0.023, y - 0.006], [0.023, y + 0.006], [0.018, y + 0.014]], 14), gold);
  // The fork: two prongs bowing out and curling back in.
  const prong = (s) => new THREE.CatmullRomCurve3([V(0, 0.84), V(s * 0.05, 0.92), V(s * 0.1, 1.02), V(s * 0.095, 1.1), V(s * 0.055, 1.14)]);
  const prongs = [-1, 1].map(prong);
  for (const c of prongs) add(new THREE.TubeGeometry(c, 16, 0.011, 6), wood);
  for (const c of prongs) { const e = c.getPointAt(1); const k = new THREE.SphereGeometry(0.016, 10, 8); k.translate(e.x, e.y, e.z); add(k, gold); }
  // The web: spokes from a centre to the prongs, and rings across them.
  const hub = V(0, 1.0), spokes = [];
  for (let k = 0; k <= 6; k++) spokes.push(prongs[0].getPointAt(0.12 + k * 0.145));
  for (let k = 6; k >= 0; k--) spokes.push(prongs[1].getPointAt(0.12 + k * 0.145));
  const strands = spokes.map((q) => rod(hub, q, 0.0022, 4));
  for (const f of [0.35, 0.62, 0.88]) for (let k = 0; k + 1 < spokes.length; k++) strands.push(rod(hub.clone().lerp(spokes[k], f), hub.clone().lerp(spokes[k + 1], f), 0.0018, 4));
  add(mergeGeometries(strands), silk, false);
  // The spider at the heart of it: gold body, black legs.
  const body = new THREE.SphereGeometry(0.02, 12, 10); body.scale(1, 1.3, 0.7); body.translate(0, 0.985, 0.006); add(body, gold);
  const head = new THREE.SphereGeometry(0.012, 10, 8); head.translate(0, 1.018, 0.006); add(head, gold);
  const legs = [];
  for (const s of [-1, 1]) for (let k = 0; k < 4; k++) {
    const a = V(s * 0.012, 1.0 - k * 0.009, 0.008), kn = V(s * 0.034, 1.012 + (1.5 - k) * 0.012, 0.016), ft = V(s * 0.05, 0.99 + (1.5 - k) * 0.022, 0.006);
    legs.push(rod(a, kn, 0.0025, 5), rod(kn, ft, 0.002, 5));
  }
  add(mergeGeometries(legs), black);
  // Turn the head a quarter so the web faces out from his side, toward the viewer, as he holds it.
  const headParts = g.children.slice(5), fork = new THREE.Group();
  fork.rotation.y = Math.PI / 2;
  for (const c of headParts) fork.add(c);
  g.add(fork);
  return g;
}

/** Iapetus's: longer than a man's, a broad ridged blade with a lug at each side. */
function pike() {
  const g = new THREE.Group();
  const wood = steel(0x4a3626), bronze = steel(0xb98a4a), green = steel(0x5f8f7c), bone = new THREE.MeshLambertMaterial({ color: 0xcdbf9f });
  const add = (geo, mat) => { const m = new THREE.Mesh(geo, mat); m.castShadow = true; g.add(m); return m; };
  add(lathe([[0.019, BUTT - 0.12], [0.022, -0.2], [0.022, 0.4], [0.018, 1.06]]), wood);
  // Bone bound round the grip, and bands up the shaft: one for each he has ended.
  for (let y = -0.16; y < 0.17; y += 0.03) add(lathe([[0.022, y - 0.013], [0.0265, y - 0.005], [0.0265, y + 0.005], [0.022, y + 0.013]], 12), bone);
  for (let k = 0; k < 7; k++) add(lathe([[0.021, 0.5 + k * 0.062], [0.026, 0.508 + k * 0.062], [0.026, 0.52 + k * 0.062], [0.021, 0.528 + k * 0.062]], 12), k % 2 ? green : bronze);
  add(lathe([[0, BUTT - 0.3], [0.013, BUTT - 0.24], [0.026, BUTT - 0.13], [0.022, BUTT - 0.08]]), bronze);
  add(lathe([[0.018, 1.0], [0.03, 1.02], [0.024, 1.05], [0.032, 1.08], [0.026, 1.12], [0.02, 1.16]]), green);
  add(bladeGeometry(straight(1.12, 1.54, through([[0, 0.022], [0.12, 0.05], [0.3, 0.075], [0.7, 0.047], [1, 0]])), { section: 'ridge', thick: 0.034, steps: 30, root: 0.08 }).rotateY(Math.PI / 2), forged(0xe0bd7c));
  for (const s of [-1, 1]) {
    const lug = add(new THREE.ConeGeometry(0.022, 0.13, 6), green);
    lug.position.set(0, 1.13, s * 0.06);
    lug.rotation.x = s * 1.1;
  }
  return g;
}

// Babalú-Ayé's shashara: a whisk-broom of palm ribs, the handle bound in purple
// cloth and sewn with cowries, red and black beads at the collar. The ribs
// spread a little as they go, like a sheaf.
function shashara() {
  const g = new THREE.Group();
  const add = (geo, m) => { const o = new THREE.Mesh(geo, m); o.castShadow = true; g.add(o); return o; };
  const cloth = steel(0x4a2456), cowrie = steel(0xf2ead6), red = steel(0x9a1c18), black = steel(0x1a1416);
  const rib = new THREE.MeshStandardMaterial({ color: 0xb89a5e, roughness: 0.85 });
  // The handle: the ribs' butts gathered and bound.
  add(lathe([[0.022, -0.11], [0.026, -0.09], [0.026, 0.1], [0.03, 0.13]], 12), cloth);
  for (let k = 0; k < 12; k++) {
    const a = (k / 6) * Math.PI * 2, y = k < 6 ? -0.04 : 0.05;
    const c = add(new THREE.SphereGeometry(0.009, 8, 6), cowrie);
    c.scale.set(1, 1.5, 0.6);
    c.position.set(Math.sin(a) * 0.027, y, Math.cos(a) * 0.027);
    c.lookAt(Math.sin(a), y, Math.cos(a));
  }
  for (let k = 0; k < 14; k++) {
    const a = (k / 14) * Math.PI * 2, bead = add(new THREE.SphereGeometry(0.0085, 6, 5), k % 2 ? red : black);
    bead.position.set(Math.sin(a) * 0.032, 0.14, Math.cos(a) * 0.032);
  }
  // The sheaf: thin ribs from the collar, fanning out, merged into one mesh.
  const ribs = [];
  for (let k = 0; k < 70; k++) {
    const a = k * 2.399, r = Math.sqrt((k + 0.5) / 70);
    const len = 0.54 + ((k * 37) % 11) / 110, spread = 0.07 * r;
    const geo = new THREE.CylinderGeometry(0.0018, 0.0028, len, 4);
    geo.translate(0, len / 2, 0);
    geo.rotateZ(-Math.sin(a) * spread * 1.6);
    geo.rotateX(Math.cos(a) * spread * 1.6);
    geo.translate(Math.sin(a) * r * 0.022, 0.14, Math.cos(a) * r * 0.022);
    ribs.push(geo);
  }
  add(mergeGeometries(ribs), rib);
  // A purple band and a string of cowries part-way up the sheaf.
  const band = add(new THREE.TorusGeometry(0.036, 0.006, 6, 20), cloth);
  band.rotation.x = Math.PI / 2;
  band.position.y = 0.3;
  for (let k = 0; k < 8; k++) {
    const a = (k / 8) * Math.PI * 2, c = add(new THREE.SphereGeometry(0.008, 8, 6), cowrie);
    c.scale.set(1, 1.5, 0.6);
    c.position.set(Math.sin(a) * 0.04, 0.3, Math.cos(a) * 0.04);
    c.lookAt(Math.sin(a) * 2, 0.3, Math.cos(a) * 2);
  }
  return g;
}

// Amadioha's axe: a dark wooden haft banded in red and white, one broad crescent
// blade of iron with a lightning mark in brass, and on the back of the head a
// ram's horn of ivory, curled tight: thunder and the white ram together.
// Ikenga's blade: a broad Igbo cutlass, heavier toward its point, on a handle of
// dark carved wood banded in brass and red coral, with a pair of small ram's horns
// curling from the pommel as they curl from the head of a carved Ikenga.
function ikengaBlade() {
  const g = new THREE.Group();
  const add = (geo, m) => { const o = new THREE.Mesh(geo, m); o.castShadow = true; g.add(o); return o; };
  const wood = steel(0x3a2414), brass = steel(0xce9e4e), coral = steel(0xd8402c), horn = steel(0x5a3a22);
  add(lathe([[0.019, -0.15], [0.022, -0.12], [0.02, -0.06], [0.022, 0.0], [0.02, 0.05]], 14), wood);
  for (const y0 of [-0.13, -0.035]) add(lathe([[0.0215, y0], [0.025, y0 + 0.006], [0.025, y0 + 0.02], [0.0215, y0 + 0.026]], 14), brass);
  for (let i = 0; i < 4; i++) { const r = new THREE.TorusGeometry(0.023, 0.006, 6, 16); r.rotateX(Math.PI / 2); r.translate(0, -0.095 + i * 0.013, 0); add(r, coral); }
  add(lathe([[0.02, 0.05], [0.032, 0.055], [0.034, 0.075], [0.018, 0.085]], 14), brass);
  // The blade: a flat outline, its back straight, its edge swelling to a wide clipped point.
  add(bladeGeometry(straight(0.08, 0.85, through([[0, 0.02], [0.7, 0.025], [0.9, 0.022], [1, 0.002]]), through([[0, 0.026], [0.4, 0.062], [0.7, 0.088], [0.87, 0.07], [0.96, 0.036], [1, 0]])), { section: 'single', thick: 0.01, steps: 36 }), forged(0xb4bac2));
  // A brass line inlaid along the back, and three carved circles.
  const inlay = add(new THREE.BoxGeometry(0.006, 0.5, 0.013), brass);
  inlay.position.set(-0.012, 0.36, 0);
  for (let k = 0; k < 3; k++) { const c = add(new THREE.TorusGeometry(0.014, 0.003, 6, 14), brass); c.position.set(0.035, 0.3 + k * 0.13, 0); }
  // The horns: two tapering spirals curling outward and down from the pommel.
  for (const side of [-1, 1]) {
    const pts = [];
    for (let k = 0; k <= 30; k++) {
      const t = k / 30, a = Math.PI * 0.5 + side * t * Math.PI * 1.5, r = 0.05 * (1 - 0.45 * t);
      pts.push(new THREE.Vector3(side * 0.02 + Math.cos(a) * r * side * -1 + side * 0.05 * t, -0.16 - 0.02 * t + (Math.sin(a) - 1) * r * 0.9, 0.004 * t));
    }
    const curve = new THREE.CatmullRomCurve3(pts);
    const tube = new THREE.TubeGeometry(curve, 36, 1, 9);
    const p3 = tube.attributes.position, cen = new THREE.Vector3(), pt = new THREE.Vector3();
    for (let i = 0; i < p3.count; i++) {
      const t = Math.floor(i / 10) / 36;
      curve.getPointAt(Math.min(1, t), cen);
      pt.fromBufferAttribute(p3, i).sub(cen).normalize().multiplyScalar(0.017 * (1 - 0.7 * t) + 0.003);
      p3.setXYZ(i, cen.x + pt.x, cen.y + pt.y, cen.z + pt.z);
    }
    tube.computeVertexNormals();
    add(tube, horn);
  }
  // Built flat in x; turned so the flat of the blade faces the viewer like an axe head, its edge forward.
  const up = new THREE.Vector3(0, 1, 0);
  for (const o of g.children) { o.geometry = o.geometry.clone().rotateY(-Math.PI / 2); o.position.applyAxisAngle(up, -Math.PI / 2); o.rotation.set(0, 0, 0); }
  return g;
}

/** Kronos's harpe: the great sickle he took to his father, dark bronze with a pale edge. */
function harpe() {
  const g = khopesh({ wood: 0x1e1a16, gold: 0xb8913f, turq: 0x5d6a72, red: 0x3a2a1a, bronze: 0xa8845a });
  for (const o of g.children) { o.geometry = o.geometry.clone().scale(1.55, 1.75, 1.55); o.position.multiply(new THREE.Vector3(1.55, 1.75, 1.55)); }
  return g;
}

/** Medusa's xiphos: a short bronze leaf-blade, a grip wound with a gold serpent. */
function xiphos() {
  const g = new THREE.Group();
  const add = (geo, m) => { const o = new THREE.Mesh(geo, m); o.castShadow = true; g.add(o); return o; };
  const gold = steel(0xe0b458), wood = steel(0x2a1c12), green = steel(0x2f5a3c);
  add(lathe([[0.017, -0.12], [0.019, -0.06], [0.019, 0.0], [0.017, 0.05]], 12), wood);
  const coil = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Array.from({ length: 24 }, (_, i) => new THREE.Vector3(Math.cos(i * 0.9) * 0.021, -0.11 + i * 0.0068, Math.sin(i * 0.9) * 0.021))), 60, 0.0045, 6);
  add(coil, gold);
  const head = add(new THREE.SphereGeometry(0.012, 10, 8), green); head.position.set(0.02, 0.055, 0); head.scale.set(1.4, 0.8, 1);
  const pommel = add(new THREE.SphereGeometry(0.028, 12, 10), gold); pommel.position.y = -0.14; pommel.scale.set(1.3, 0.7, 0.8);
  const guard = add(crossGuard(0.12, 0.011), gold); guard.position.y = 0.06;
  // The leaf: narrow at the guard, swelling two thirds up, then a long point.
  add(bladeGeometry(straight(0.065, 0.665, through([[0, 0.022], [0.2, 0.025], [0.55, 0.043], [0.8, 0.028], [1, 0]])), { section: 'ridge', thick: 0.014, steps: 32 }), forged(0xd0a060));
  return g;
}

function khopesh(c = {}) {
  const g = new THREE.Group();
  const add = (geo, m) => { const o = new THREE.Mesh(geo, m); o.castShadow = true; g.add(o); return o; };
  const wood = steel(c.wood ?? 0x3a2414), gold = steel(c.gold ?? 0xe2b65c), turq = steel(c.turq ?? 0x2fa89a), red = steel(c.red ?? 0xa8241e);
  // The grip: dark wood bound in gold, a turquoise ring, and a gold pommel.
  add(lathe([[0.018, -0.15], [0.021, -0.12], [0.019, -0.06], [0.021, 0.0], [0.019, 0.05]], 14), wood);
  for (const y0 of [-0.125, -0.04]) add(lathe([[0.021, y0], [0.024, y0 + 0.006], [0.024, y0 + 0.018], [0.021, y0 + 0.024]], 14), gold);
  const ring = new THREE.TorusGeometry(0.022, 0.006, 6, 16); ring.rotateX(Math.PI / 2); ring.translate(0, -0.085, 0); add(ring, turq);
  add(lathe([[0.0, -0.19], [0.022, -0.18], [0.028, -0.165], [0.02, -0.15]], 14), gold);
  add(lathe([[0.019, 0.05], [0.03, 0.055], [0.03, 0.07], [0.016, 0.078]], 14), gold);
  // The blade: a straight neck, then the sickle, curving forward and down, sharp on its outer edge.
  const C = (t) => { // the sickle's spine, a cubic curve from the top of the neck
    const a = [0, 0.3], b = [0.0, 0.58], c = [0.2, 0.66], d = [0.25, 0.44], u = 1 - t;
    return [u * u * u * a[0] + 3 * u * u * t * b[0] + 3 * u * t * t * c[0] + t * t * t * d[0], u * u * u * a[1] + 3 * u * u * t * b[1] + 3 * u * t * t * c[1] + t * t * t * d[1]];
  };
  const NECK = 0.3, path = (t) => (t < NECK ? [0, 0.07 + (0.23 * t) / NECK] : C((t - NECK) / (1 - NECK)));
  add(bladeGeometry(along(path, through([[0, 0.016], [NECK, 0.013], [0.6, 0.02], [0.85, 0.012], [1, 0]]), through([[0, 0.016], [NECK, 0.022], [0.62, 0.054], [0.85, 0.04], [0.95, 0.018], [1, 0]])), { section: 'single', thick: 0.011, steps: 48, root: 0.2 }), forged(c.bronze ?? 0xd2a058));
  // A gold sun disc and a red band inlaid on the neck.
  const disc = add(new THREE.CylinderGeometry(0.02, 0.02, 0.016, 18).rotateX(Math.PI / 2), gold); disc.position.set(0, 0.2, 0);
  const band = add(new THREE.BoxGeometry(0.03, 0.012, 0.014), red); band.position.set(0, 0.25, 0);
  const band2 = add(new THREE.BoxGeometry(0.03, 0.012, 0.014), red); band2.position.set(0, 0.15, 0);
  // Built flat in x; turned like Ikenga's blade, the hook forward.
  const up = new THREE.Vector3(0, 1, 0);
  for (const o of g.children) { o.geometry = o.geometry.clone().rotateY(-Math.PI / 2); o.position.applyAxisAngle(up, -Math.PI / 2); }
  return g;
}

function ramAxe() {
  const g = new THREE.Group();
  const add = (geo, m) => { const o = new THREE.Mesh(geo, m); o.castShadow = true; g.add(o); return o; };
  const wood = steel(0x3e2616), brass = steel(0xd4a24c), red = steel(0xb3261a), white = steel(0xf2ece0), ivory = steel(0xeadfc6);
  add(lathe([[0, -0.32], [0.024, -0.315], [0.03, -0.29], [0.021, -0.26]], 16), brass);
  add(lathe([[0.02, -0.27], [0.021, -0.1], [0.019, 0.1], [0.021, 0.4], [0.019, 0.64]], 16), wood);
  for (const y0 of [-0.2, 0.16]) for (let i = 0; i < 5; i++) {
    const r = new THREE.TorusGeometry(0.0235, 0.0066, 6, 18);
    r.rotateX(Math.PI / 2);
    r.translate(0, y0 + i * 0.013, 0);
    add(r, i % 2 ? white : red);
  }
  // The blade: a waisted neck flaring to a broad curved edge, thinning to it.
  const N = 18, M = 10, pos = [], idx = [];
  for (let i = 0; i <= N; i++) {
    const u = i / N, z = 0.02 + 0.24 * u;
    const half = 0.04 + 0.035 * u + 0.15 * Math.pow(u, 2.4);
    const thick = 0.02 * (1 - 0.35 * u) * (u > 0.8 ? 1 - ((u - 0.8) / 0.2) * 0.97 : 1);
    for (let j = 0; j <= M; j++) {
      const v = (j / M) * 2 - 1, bow = -0.06 * u * v * v;
      pos.push(thick * (1 - 0.35 * v * v), 0.5 + v * half, z + bow, -thick * (1 - 0.35 * v * v), 0.5 + v * half, z + bow);
      if (i && j) {
        const a = ((i - 1) * (M + 1) + j - 1) * 2, b = ((i - 1) * (M + 1) + j) * 2, c = (i * (M + 1) + j - 1) * 2, d = (i * (M + 1) + j) * 2;
        idx.push(a, b, c, c, b, d, a + 1, c + 1, b + 1, b + 1, c + 1, d + 1);
        if (j === 1) idx.push(a, c, a + 1, a + 1, c, c + 1);
        if (j === M) idx.push(b, b + 1, d, d, b + 1, d + 1);
      }
    }
  }
  const blade = new THREE.BufferGeometry();
  blade.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  blade.setIndex(idx);
  blade.computeVertexNormals();
  add(blade, steel(0xa8aeb6, { side: THREE.DoubleSide }));
  const bolt = new THREE.Shape();
  [[0.0, 0.052], [0.026, 0.052], [0.012, 0.012], [0.03, 0.012], [-0.012, -0.06], [0.0, -0.012], [-0.018, -0.012]].forEach(([x, y], i) => (i ? bolt.lineTo(x, y) : bolt.moveTo(x, y)));
  const mark = new THREE.ExtrudeGeometry(bolt, { depth: 0.005, bevelEnabled: true, bevelSize: 0.003, bevelThickness: 0.003, bevelSegments: 1 });
  for (const side of [-1, 1]) {
    const m = add(mark, brass);
    m.position.set(side * 0.013, 0.5, 0.15);
    m.rotation.y = side * Math.PI / 2;
  }
  // The ram's horn at the back: a tapering spiral, curling down and round.
  const pts = [];
  for (let k = 0; k <= 40; k++) {
    const t = k / 40, a = 0.9 - t * Math.PI * 1.7, r = 0.065 * (1 - 0.5 * t);
    pts.push(new THREE.Vector3(0.014 * t, 0.49 + Math.cos(a) * r, -0.085 + Math.sin(a) * r));
  }
  const curve = new THREE.CatmullRomCurve3(pts);
  const horn = new THREE.TubeGeometry(curve, 48, 1, 10);
  const p3 = horn.attributes.position, cen = new THREE.Vector3(), pt = new THREE.Vector3();
  for (let i = 0; i < p3.count; i++) {
    const ring = Math.floor(i / 11), t = ring / 48;
    curve.getPointAt(Math.min(1, t), cen);
    pt.fromBufferAttribute(p3, i).sub(cen).normalize().multiplyScalar(0.024 * (1 - 0.75 * t) + 0.003);
    p3.setXYZ(i, cen.x + pt.x, cen.y + pt.y, cen.z + pt.z);
  }
  horn.computeVertexNormals();
  add(horn, ivory);
  add(lathe([[0.021, 0.43], [0.033, 0.44], [0.035, 0.5], [0.033, 0.56], [0.021, 0.57]], 18), brass);
  add(lathe([[0.02, 0.62], [0.026, 0.63], [0.02, 0.66], [0, 0.68]], 14), brass);
  return g;
}

// Blades are drawn lying across x. In the hand the edge leads toward the foe,
// which also shows the viewer the flat of the blade and not a thin line.
const EDGED = new Set(['machetes', 'cleaver', 'sword', 'ember', 'oath', 'knives', 'fansword', 'xiphos']);
function edgeOn(blade) {
  const g = new THREE.Group();
  blade.rotation.y = -Math.PI / 2;
  g.add(blade);
  return g;
}

export function createWeapon(kind, body) {
  const made = kind === 'panoply' ? spear() : kind === 'hoplon' ? warSpear() : kind === 'machetes' ? machete() : kind === 'gungnir' ? gungnir() : kind === 'firespear' ? fireSpear() : kind === 'was' ? wasSceptre() : kind === 'cleaver' ? cleaver() : kind === 'sword' ? nordicSword() : kind === 'ember' ? emberSword() : kind === 'oath' ? nordicSword(0xc4ccd6, 0x7c848c) : kind === 'sanjian' ? sanjian() : kind === 'bow' || kind === 'huntbow' || kind === 'sunbow' ? new THREE.Group() : kind === 'knives' ? serpentKnife() : kind === 'fansword' ? brassSword() : kind === 'shashara' ? shashara() : kind === 'ramaxe' ? ramAxe() : kind === 'mma' ? ikengaBlade() : kind === 'khopesh' ? khopesh() : kind === 'harpe' ? harpe() : kind === 'xiphos' ? xiphos() : kind === 'axe' ? doubleAxe() : kind === 'hammer' ? hammer() : kind === 'staff' ? staff() : kind === 'webstaff' ? webStaff() : kind === 'spear' ? pike() : kind === 'lance' ? lance() : kind === 'bident' ? bident() : trident();
  const mesh = EDGED.has(kind) ? edgeOn(made) : made;
  const tip = TIP[kind];
  const shield = kind === 'panoply' ? aegis() : kind === 'hoplon' ? aegis(hoplonFace(), 0xc8964e, 'rgba(255,90,60,0.75)') : kind === 'oath' ? aegis(oathFace(), 0x7c848c, 'rgba(190,215,255,0.75)') : null;
  const size = body.info.hipY / 1.02;
  mesh.scale.setScalar(size);
  if (kind === 'axe') mesh.scale.set(size, size, size * 0.84);
  body.root.add(mesh);
  if (shield) { shield.g.scale.setScalar(size); body.root.add(shield.g); }
  const second = kind === 'machetes' ? edgeOn(machete()) : kind === 'knives' ? edgeOn(serpentKnife()) : kind === 'fansword' ? brassFan() : null; // the left hand's blade (or Oshun's fan)
  if (second) { second.scale.setScalar(size); body.root.add(second); }
  const bow = kind === 'bow' ? silverBow() : kind === 'huntbow' ? silverBow('brass') : kind === 'sunbow' ? silverBow('sun') : null; // in the left fist
  const handArrow = bow ? createArrow(kind === 'huntbow' ? 'brass' : kind === 'sunbow' ? 'sun' : undefined) : null; // one being taken from the quiver
  if (handArrow) { handArrow.visible = false; body.root.add(handArrow); }
  if (bow) body.root.add(bow);
  const bx = new THREE.Vector3(), by = new THREE.Vector3(), bz = new THREE.Vector3(), bm = new THREE.Matrix4(), bs = new THREE.Vector3(), hand = new THREE.Vector3();
  const fanFace = new THREE.Matrix4();
  const ax2 = new THREE.Vector3(), up2 = new THREE.Vector3(0, 1, 0);
  const sn = new THREE.Vector3(), fa = new THREE.Vector3(), el = new THREE.Vector3(), up = new THREE.Vector3(), sx = new THREE.Vector3(), sm = new THREE.Matrix4(), sq = new THREE.Quaternion();
  const shieldAt = new THREE.Vector3();
  // The shield is strapped along the left forearm and faces where the pose says.
  function placeShield(pose, lying = 0) {
    const root = body.root;
    el.copy(body.joint('foreL'));
    fa.copy(body.joint('handL')).sub(el);
    shieldAt.copy(el).addScaledVector(fa, 0.62);
    fa.normalize();
    e.set(pose.shPitch * RAD, pose.shYaw * RAD, 0, 'YXZ');
    sn.set(0, 0, 1).applyQuaternion(sq.setFromEuler(e).premultiply(body.spinQ())).transformDirection(root.matrixWorld);
    sn.addScaledVector(fa, -0.85 * sn.dot(fa)).normalize();
    if (lying > 0.01) { sn.lerp(up.set(0, 1, 0), lying).normalize(); shieldAt.y += 0.03 * size * lying; }
    shieldAt.addScaledVector(sn, 0.045 * size);
    if (lying > 0.5) up.copy(fa); else up.set(0, 1, 0).applyQuaternion(body.spinQ()).transformDirection(root.matrixWorld);
    sx.crossVectors(up, sn).normalize();
    up.crossVectors(sn, sx);
    sm.makeBasis(sx, up, sn).setPosition(shieldAt);
    inv.copy(root.matrixWorld).invert();
    sm.premultiply(inv);
    sm.decompose(shield.g.position, shield.g.quaternion, up);
    shield.g.updateMatrixWorld(true);
  }
  const palm = new THREE.Vector3(), dir = new THREE.Vector3(), p = new THREE.Vector3(), inv = new THREE.Matrix4();
  const aimQ = new THREE.Quaternion(), rq = new THREE.Quaternion(), flat = new THREE.Vector3(), e = new THREE.Euler();
  let stretch = 1, slide = 0;
  return {
    mesh,
    /** Wukong's staff grows forward from the hand: 1 is its own length. */
    set stretch(k) { stretch = k; },
    set slide(k) { slide = Math.min(1.3, k); },
    /** Call once the body is posed; `pose` carries tri, triYaw, triSlide and lGrip. */
    update(pose, lying = 0) {
      const root = body.root;
      e.set(pose.tri * RAD, pose.triYaw * RAD, 0, 'YXZ');
      // In a somersault or a fall the weapon turns with the body.
      aimQ.setFromEuler(e).premultiply(body.spinQ());
      dir.set(0, 1, 0).applyQuaternion(aimQ).transformDirection(root.matrixWorld);
      if (lying > 0.01) {
        // Fallen: the weapon drops flat along the floor beside the hand.
        flat.copy(dir).setY(dir.y * (1 - lying) + 0.02 * lying);
        if (flat.lengthSq() < 0.02) flat.set(1, 0, 0).applyQuaternion(aimQ).transformDirection(root.matrixWorld).setY(0.02);
        flat.normalize();
        inv.copy(root.matrixWorld).invert();
        rq.setFromUnitVectors(up.copy(dir).transformDirection(inv), sx.copy(flat).transformDirection(inv));
        aimQ.premultiply(rq);
        dir.copy(flat);
      }
      // A hand with something in it closes round it rather than into a fist.
      body.holding.R = !bow;
      body.holding.L = !!(shield || second || bow || (pose.lGrip ?? 0) > 0.5);
      body.holdShaft('R', dir, 1 - 0.6 * lying);
      body.grip('R', palm);
      if (kind === 'staff') mesh.scale.y = size * stretch;
      mesh.position.copy(palm).addScaledVector(dir, (-pose.triSlide - slide * (tip + 0.82) + (stretch - 1) * 0.82) * size).applyMatrix4(inv.copy(root.matrixWorld).invert());
      mesh.quaternion.copy(aimQ);
      mesh.updateMatrixWorld(true);
      if (lying > 0.01) mesh.position.y = Math.max(mesh.position.y * (1 - lying), 0.05 * size * lying + mesh.position.y * 0.3);
      if (lying > 0.01) mesh.updateMatrixWorld(true);
      if (shield) placeShield(pose, lying);
      else if (second) {
        // The left blade leaves the closed left fist on the thumb side.
        body.gripAxis('L', ax2);
        inv.copy(root.matrixWorld).invert();
        second.position.copy(body.grip('L', p)).applyMatrix4(inv);
        if (kind === 'fansword') {
          // Oshun's fan: its handle through her fist, turned about it so its face
          // is to the viewer.
          ax2.transformDirection(inv).normalize(); // the handle runs through the fist
          bz.set(0, 0, 1).applyMatrix4(fanFace.copy(root.matrixWorld).invert().setPosition(0, 0, 0)).normalize();
          bz.addScaledVector(ax2, -bz.dot(ax2)).normalize();
          bx.crossVectors(ax2, bz);
          bm.makeBasis(bx, ax2, bz);
          second.quaternion.setFromRotationMatrix(bm);
        } else second.quaternion.setFromUnitVectors(up2, ax2.transformDirection(inv));
        second.updateMatrixWorld(true);
      }
      else if (bow) {
        // Upright in the left fist, its back to the foe; the string drawn to the
        // right hand as far as the pose says.
        body.gripAxis('L', by);
        by.normalize();
        bz.set(0, 0, 1).transformDirection(root.matrixWorld);
        bz.addScaledVector(by, -bz.dot(by)).normalize();
        bx.crossVectors(by, bz);
        bm.makeBasis(bx, by, bz).setPosition(body.grip('L', p));
        bm.premultiply(inv.copy(root.matrixWorld).invert());
        bm.decompose(bow.position, bow.quaternion, bs);
        bow.scale.setScalar(size);
        bow.updateMatrixWorld(true);
        body.grip('R', hand);
        bow.userData.draw(bow.worldToLocal(hand), lying > 0.3 ? 0 : pose.nock ?? 0);
        // The arrow being taken from the quiver and set: held at its nock in the
        // right fingers, hanging head down behind as it leaves the quiver, then
        // turned to point through the bow as it is set on the string.
        const held = (pose.carry ?? 0) > 0.5 && (pose.nock ?? 0) < 0.4 && lying < 0.3;
        handArrow.visible = held;
        if (held) {
          body.grip('R', hand); // afresh: drawing the string turned it into the bow's own space
          const fwd = THREE.MathUtils.clamp(pose.arrowFwd ?? 0, 0, 1);
          bz.set(0, 0, -1).transformDirection(root.matrixWorld); // behind him
          bx.set(0, -1, 0).addScaledVector(bz, 0.35).normalize(); // head down, a little back
          by.copy(p).sub(hand).normalize(); // through the bow's grip
          bx.lerp(by, fwd).normalize();
          inv.copy(root.matrixWorld).invert();
          handArrow.position.copy(hand).addScaledVector(bx, -0.03 * size).applyMatrix4(inv);
          handArrow.scale.setScalar(size);
          handArrow.quaternion.setFromUnitVectors(ax2.set(1, 0, 0), bx.transformDirection(inv));
          handArrow.updateMatrixWorld(true);
        }
      }
      else body.holdLeft(palm, dir, LEFT_HAND * size, pose.lGrip);
    },
    /** How far it must stretch for its point to be `m` metres from the hand. */
    stretchFor: (m) => (m / size + 0.82) / (tip + 0.82),
    /** A point on the weapon in the world: 0 at the right hand, 1 at the points. */
    point(k) { return p.copy(palm).addScaledVector(dir, (tip * stretch - slide * (tip + 0.82) + (stretch - 1) * 0.82) * size * k); },
    shield: shield ? { bash: kind !== 'oath', at: () => shieldAt, glow(k) { shield.glow.visible = k > 0.01; shield.glow.material.opacity = k * 0.6; } } : null,
  };
}
