// The Stoneshield's shield: a slab of cracked plates, cut as Voronoi cells so
// that when it breaks, the very plates you see are the pieces that fly.
import * as THREE from 'three';

const W = 0.56, H = 0.8; // half width and half height, metres
let parts = null, whole = null, material = null;

/** The stone it is cut from, cropped from the titan's own painting. */
export function shieldMaterial(map) {
  if (!material) {
    map.wrapS = map.wrapT = THREE.MirroredRepeatWrapping;
    map.colorSpace = THREE.SRGBColorSpace;
    material = new THREE.MeshLambertMaterial({ map, vertexColors: true, color: 0xf2ecd4 });
  }
  return material;
}

const rnd = (i) => { const s = Math.sin(i * 127.1 + 31.7) * 43758.5453; return s - Math.floor(s); };

// A tower shield's outline with broken edges.
function outline() {
  const pts = [];
  const shape = [[-0.62, 1], [0, 1.06], [0.62, 1], [0.94, 0.72], [1, 0.2], [0.96, -0.4], [0.72, -0.84], [0.3, -1.02], [-0.06, -1.06], [-0.5, -0.94], [-0.9, -0.52], [-1, 0.1], [-0.97, 0.66]];
  shape.forEach(([x, y], i) => {
    const [nx, ny] = shape[(i + 1) % shape.length];
    pts.push([x * W, y * H], [((x + nx) / 2) * W * (0.97 + 0.05 * rnd(i)), ((y + ny) / 2) * H * (0.97 + 0.05 * rnd(i + 40))]);
  });
  return pts.reverse(); // anticlockwise seen from the front
}

function clip(poly, nx, ny, d) {
  const out = [];
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i], b = poly[(i + 1) % poly.length], da = a[0] * nx + a[1] * ny - d, db = b[0] * nx + b[1] * ny - d;
    if (da <= 0) out.push(a);
    if ((da < 0) !== (db < 0)) { const t = da / (da - db); out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); }
  }
  return out;
}

const dome = (x, y) => -0.34 * x * x - 0.1 * y * y;

function plate(poly, i) {
  const cx = poly.reduce((s, p) => s + p[0], 0) / poly.length, cy = poly.reduce((s, p) => s + p[1], 0) / poly.length;
  const thick = 0.075 + 0.05 * rnd(i + 7), tiltX = (rnd(i + 3) - 0.5) * 0.22, tiltY = (rnd(i + 5) - 0.5) * 0.18;
  const ring = (k, z) => poly.map(([x, y]) => {
    const px = cx + (x - cx) * k, py = cy + (y - cy) * k;
    return [px, py, z + dome(px, py) + (z > 0 ? (px - cx) * tiltX + (py - cy) * tiltY : 0)];
  });
  const back = ring(0.93, -0.05), edge = ring(0.97, thick * 0.55), face = ring(0.84, thick);
  const pos = [], col = [];
  const tri = (a, b, c, s) => { pos.push(...a, ...b, ...c); for (let q = 0; q < 3; q++) col.push(s, s, s); };
  const n = poly.length, shade = 1.0 + 0.3 * rnd(i + 11);
  const mid = [cx, cy, thick + 0.012 + dome(cx, cy)], rear = [cx, cy, -0.06 + dome(cx, cy)];
  for (let j = 0; j < n; j++) {
    const k = (j + 1) % n;
    tri(mid, face[j], face[k], shade * 1.2);
    tri(face[j], edge[j], edge[k], shade * 0.95); tri(face[j], edge[k], face[k], shade * 0.95);
    tri(edge[j], back[j], back[k], shade * 0.4); tri(edge[j], back[k], edge[k], shade * 0.4);
    tri(rear, back[k], back[j], shade * 0.6);
  }
  // Pieces are modelled about their own middle, so they can tumble.
  return { pos, col, c: [cx, cy, dome(cx, cy)] };
}

function geometry(list, centre) {
  const pos = [], col = [], uv = [];
  for (const p of list) {
    for (let i = 0; i < p.pos.length; i += 3) {
      uv.push(p.pos[i] * 0.7 + 0.45 + p.c[1] * 0.7 + p.pos[i + 2] * 0.5, p.pos[i + 1] * 2.1 + 0.3 + p.pos[i + 2] * 1.6);
      pos.push(p.pos[i] - centre[0], p.pos[i + 1] - centre[1], p.pos[i + 2] - centre[2]);
    }
    col.push(...p.col);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.computeVertexNormals();
  return g;
}

function build() {
  if (whole) return;
  const edge = outline(), seeds = [];
  // A jittered lattice of plates.
  for (let r = 0; r < 5; r++) for (let c = 0; c < 3; c++) {
    const i = r * 3 + c;
    seeds.push([(c - 1 + (r % 2 ? 0.28 : -0.22)) * W * 0.62 + (rnd(i) - 0.5) * 0.2, (r - 2) * H * 0.44 + (rnd(i + 20) - 0.5) * 0.2]);
  }
  const plates = [];
  seeds.forEach((s, i) => {
    let poly = edge;
    seeds.forEach((t, j) => {
      if (i === j || !poly.length) return;
      const nx = t[0] - s[0], ny = t[1] - s[1];
      poly = clip(poly, nx, ny, (nx * (s[0] + t[0]) + ny * (s[1] + t[1])) / 2);
    });
    if (poly.length > 2) plates.push(plate(poly, i));
  });
  // A dark slab behind, seen through the cracks.
  const slab = { pos: [], col: [], c: [0, 0, 0] };
  for (let j = 0; j < edge.length; j++) {
    const a = edge[j], b = edge[(j + 1) % edge.length], f = (p) => [p[0] * 0.93, p[1] * 0.93, dome(p[0], p[1]) - 0.005];
    slab.pos.push(0, 0, -0.005, ...f(a), ...f(b));
    for (let q = 0; q < 9; q++) slab.col.push(0.16);
  }
  whole = geometry([...plates, slab], [0, 0, 0]);
  parts = plates.map((p) => ({ geo: geometry([p], p.c), c: new THREE.Vector3(...p.c) }));
}

/** The shield in one piece. */
export function createShield(map) {
  build();
  const m = new THREE.Mesh(whole, shieldMaterial(map));
  m.castShadow = m.receiveShadow = true;
  return m;
}

/** Broken shields: pooled pieces that fly, bounce, settle and sink away. */
export function createRubble(map, shields = 2) {
  build();
  const root = new THREE.Group();
  const sets = Array.from({ length: shields }, () => parts.map((p) => {
    const mesh = new THREE.Mesh(p.geo, shieldMaterial(map));
    mesh.castShadow = true;
    mesh.visible = false;
    root.add(mesh);
    return { mesh, c: p.c, v: new THREE.Vector3(), w: new THREE.Vector3(), t: 9, size: 1 };
  }));
  let next = 0;
  const dir = new THREE.Vector3();
  return {
    root,
    /** Break a shield where it stands; `way` is the way the blow travelled along x. */
    shatter(shield, way) {
      shield.updateMatrixWorld(true);
      const set = sets[next++ % sets.length], s = shield.getWorldScale(dir).x;
      for (const p of set) {
        p.mesh.position.copy(p.c).applyMatrix4(shield.matrixWorld);
        shield.getWorldQuaternion(p.mesh.quaternion);
        p.mesh.scale.setScalar(s);
        p.mesh.visible = true;
        p.t = 0;
        p.size = s;
        p.v.set(way * (0.6 + Math.random() * 2.6) - way * 1.4 * Math.random(), 1.2 + Math.random() * 3 + p.c.y, (Math.random() - 0.4) * 2.6);
        p.w.set((Math.random() - 0.5) * 14, (Math.random() - 0.5) * 10, (Math.random() - 0.5) * 14);
      }
    },
    update(dt) {
      for (const set of sets) for (const p of set) {
        if (!p.mesh.visible) continue;
        p.t += dt;
        p.v.y -= 9.8 * dt;
        p.mesh.position.addScaledVector(p.v, dt);
        p.mesh.rotation.x += p.w.x * dt; p.mesh.rotation.y += p.w.y * dt; p.mesh.rotation.z += p.w.z * dt;
        const floor = 0.07 * p.size;
        if (p.mesh.position.y < floor && p.t < 1.8) {
          p.mesh.position.y = floor;
          p.v.y = Math.abs(p.v.y) > 0.9 ? -p.v.y * 0.32 : 0;
          p.v.x *= 0.6; p.v.z *= 0.6;
          p.w.multiplyScalar(0.45);
        }
        if (p.t > 1.8) { p.w.set(0, 0, 0); p.v.set(0, -0.35, 0); } // sinks away
        if (p.t > 2.6) p.mesh.visible = false;
      }
    },
  };
}
