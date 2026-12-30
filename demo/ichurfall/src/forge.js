// Forged metal: blades with a real cross-section (a flat or a fuller, a ground
// bevel, a thin bright edge) and a skin of hammer marks, grinding lines and wear.
import * as THREE from 'three';
import { metalBall } from './characters.js';

let grain = null;
/** Steel as the smith leaves it: faint cross-grinding, scratches, small dark pits. */
function grainMap() {
  if (grain) return grain;
  const c = document.createElement('canvas'), S = 256;
  c.width = c.height = S;
  const g = c.getContext('2d');
  let r = 4711;
  const rnd = () => ((r = (r * 9301 + 49297) % 233280) / 233280);
  g.fillStyle = '#dedede';
  g.fillRect(0, 0, S, S);
  for (let i = 0; i < 34; i++) { // broad, soft hammer marks
    const x = rnd() * S, y = rnd() * S, q = 14 + rnd() * 30, dark = rnd() < 0.5;
    for (const ox of [-S, 0, S]) for (const oy of [-S, 0, S]) {
      const k = g.createRadialGradient(x + ox, y + oy, 0, x + ox, y + oy, q);
      k.addColorStop(0, dark ? 'rgba(120,118,116,0.24)' : 'rgba(255,255,255,0.26)');
      k.addColorStop(1, 'rgba(200,200,200,0)');
      g.fillStyle = k;
      g.fillRect(x + ox - q, y + oy - q, q * 2, q * 2);
    }
  }
  for (let i = 0; i < 520; i++) { // grinding lines, across the blade
    g.strokeStyle = rnd() < 0.5 ? `rgba(70,66,62,${0.04 + rnd() * 0.1})` : `rgba(255,255,255,${0.05 + rnd() * 0.13})`;
    g.lineWidth = 0.5 + rnd() * 0.6;
    const y = rnd() * S, x = rnd() * S;
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + 30 + rnd() * 120, y + (rnd() - 0.5) * 5); g.stroke();
  }
  for (let i = 0; i < 26; i++) { // longer scratches from use
    g.strokeStyle = `rgba(255,255,255,${0.15 + rnd() * 0.25})`;
    g.lineWidth = 0.6;
    const x = rnd() * S, y = rnd() * S, a = rnd() * 6.3, l = 12 + rnd() * 34;
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke();
  }
  for (let i = 0; i < 150; i++) { // pits
    g.fillStyle = `rgba(52,42,34,${0.12 + rnd() * 0.32})`;
    g.beginPath(); g.arc(rnd() * S, rnd() * S, 0.4 + rnd() * 1.3, 0, 7); g.fill();
  }
  grain = new THREE.CanvasTexture(c);
  grain.colorSpace = THREE.SRGBColorSpace;
  grain.wrapS = grain.wrapT = THREE.RepeatWrapping;
  grain.anisotropy = 4;
  return grain;
}

/** The skin of a forged blade. `heat` (0 to 1) makes it glow, root to point. */
export function forged(color, extra = {}) {
  const m = new THREE.MeshMatcapMaterial({ matcap: metalBall(), map: grainMap(), color, vertexColors: true, side: THREE.DoubleSide, ...extra });
  const heat = { value: 0 };
  m.userData.heat = heat;
  m.onBeforeCompile = (s) => {
    s.uniforms.uHeat = heat;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float along; varying float vAlong;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvAlong = along;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uHeat; varying float vAlong;').replace('#include <opaque_fragment>', `
      float hot = clamp(uHeat * 1.3 - (1.0 - vAlong) * 0.7, 0.0, 1.0);
      float lit = dot(outgoingLight, vec3(0.3, 0.55, 0.15)); // keep the ground faces and hammer marks in the glow
      vec3 ember = mix(vec3(0.34, 0.015, 0.0), mix(vec3(0.95, 0.13, 0.01), vec3(1.0, 0.5, 0.1), smoothstep(0.55, 1.0, hot)), smoothstep(0.1, 0.6, hot));
      outgoingLight = mix(outgoingLight, ember * (0.45 + 1.15 * lit + 0.35 * diffuseColor.r * diffuseColor.r), smoothstep(0.0, 0.4, hot));
      #include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => 'ichorfall-forged';
  return m;
}

// Cross-sections: [where across the blade, how thick there, how bright there],
// from one edge (-1) to the other (1). Each step is its own facet, so a ground
// line stays crisp.
const SECTIONS = {
  fuller: [[-1, 0, 1.5], [-0.9, 0.2, 1.5], [-0.4, 1, 0.98], [-0.26, 0.95, 0.9], [-0.15, 0.5, 0.66], [0.15, 0.5, 0.66], [0.26, 0.95, 0.9], [0.4, 1, 0.98], [0.9, 0.2, 1.5], [1, 0, 1.5]],
  ridge: [[-1, 0, 1.5], [-0.88, 0.24, 1.5], [-0.06, 1, 0.92], [0.06, 1, 1.12], [0.88, 0.24, 1.5], [1, 0, 1.5]],
  single: [[-1, 1, 0.78], [-0.82, 1, 0.8], [0.36, 0.86, 0.92], [0.82, 0.26, 1.4], [1, 0, 1.55]], // the back is thick, the edge is at 1
  axe: [[-1, 1, 0.8], [0.45, 0.8, 0.9], [0.8, 0.4, 1.15], [1, 0, 1.55]],
};

/**
 * A blade in the xy plane. at(t), t from 0 (root) to 1 (point), returns
 * { x, y, nx, ny, a, b }: the middle line, the direction across, and how far the
 * blade reaches each way (a back, b forward).
 */
export function bladeGeometry(at, { thick = 0.006, section = 'ridge', steps = 30, taper = 0.55, root = 0.12, worn = 0.0007, swept = 0 } = {}) {
  const S = SECTIONS[section], pos = [], col = [], uv = [], along = [], idx = [];
  const rows = [];
  let len = 0, last = null;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps, p = at(t);
    if (last) len += Math.hypot(p.x - last.x, p.y - last.y);
    last = p;
    const nick = worn * (Math.sin(i * 12.9898) * 43758.5453 % 1);
    rows.push({ ...p, t, len, nick });
  }
  const put = (r, [s, h, shade], face) => {
    const reach = s < 0 ? r.a : r.b, d = s * Math.max(0, reach + (Math.abs(s) === 1 ? r.nick : 0));
    const back = swept * Math.abs(s) * (1 - r.t); // barbs: the edges trail behind the middle
    const half = thick * 0.5 * h * (1 - (1 - taper) * r.t) * Math.min(1, (r.a + r.b) / 0.012);
    pos.push(r.x + r.nx * d + r.ny * back, r.y + r.ny * d - r.nx * back, face * half);
    const soot = r.t < root ? 0.55 + 0.45 * (r.t / root) : 1, v = Math.min(1.6, shade * soot);
    col.push(v, v * (0.985 + 0.015 * soot), v * (0.96 + 0.04 * soot));
    uv.push(d * 5 + face * 0.31, r.len * 5);
    along.push(r.t);
    return along.length - 1;
  };
  const strip = (c0, c1, f0, f1) => {
    let a0, b0;
    for (let i = 0; i <= steps; i++) {
      const a = put(rows[i], c0, f0), b = put(rows[i], c1, f1);
      if (i) idx.push(a0, b0, a, a, b0, b);
      a0 = a; b0 = b;
    }
  };
  for (let k = 0; k < S.length - 1; k++) { strip(S[k], S[k + 1], 1, 1); strip(S[k + 1], S[k], -1, -1); }
  if (S[0][1]) strip(S[0], S[0], -1, 1); // a thick back has a face of its own
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute('along', new THREE.Float32BufferAttribute(along, 1));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

/** Smooth interpolation through [t, value] pairs. */
export function through(pairs) {
  return (t) => {
    if (t <= pairs[0][0]) return pairs[0][1];
    for (let i = 1; i < pairs.length; i++) if (t <= pairs[i][0]) {
      const [t0, v0] = pairs[i - 1], [t1, v1] = pairs[i], d = t1 - t0, u = (t - t0) / d;
      const slope = (j) => (j <= 0 || j >= pairs.length - 1 ? (pairs[Math.min(pairs.length - 1, Math.max(1, j))][1] - pairs[Math.max(0, Math.min(pairs.length - 2, j - 1))][1]) / (pairs[Math.min(pairs.length - 1, Math.max(1, j))][0] - pairs[Math.max(0, Math.min(pairs.length - 2, j - 1))][0]) : (pairs[j + 1][1] - pairs[j - 1][1]) / (pairs[j + 1][0] - pairs[j - 1][0]));
      const u2 = u * u, u3 = u2 * u;
      return (2 * u3 - 3 * u2 + 1) * v0 + (u3 - 2 * u2 + u) * d * slope(i - 1) + (3 * u2 - 2 * u3) * v1 + (u3 - u2) * d * slope(i);
    }
    return pairs[pairs.length - 1][1];
  };
}
/** A straight blade up +y from y0 to y1; a(t) and b(t) are its reach either side. */
export const straight = (y0, y1, a, b = a) => (t) => ({ x: 0, y: y0 + (y1 - y0) * t, nx: 1, ny: 0, a: Math.max(0, a(t)), b: Math.max(0, b(t)) });
/** A blade along a curve: c(t) gives [x, y]; +b is to the right of its direction. */
export const along = (c, a, b = a) => (t) => {
  const p = c(t), q = c(Math.min(1, t + 0.01)), o = c(Math.max(0, t - 0.01)), dx = q[0] - o[0], dy = q[1] - o[1], l = Math.hypot(dx, dy) || 1;
  return { x: p[0], y: p[1], nx: dy / l, ny: -dx / l, a: Math.max(0, a(t)), b: Math.max(0, b(t)) };
};
