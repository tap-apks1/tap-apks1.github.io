// The machine as the rider sees it: bars, controls, live gauge, hood, windshield and skis, all built here from curves.
// The outside view swaps in the full generated sled and rider.
import * as THREE from '../vendor/three.module.min.js';
import { GLTFLoader } from '../vendor/GLTFLoader.js';
import { Paint, TRS } from './mat.js';
const V3 = THREE.Vector3, L = (a, b, t) => a + (b - a) * t, cl = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), sm = t => t * t * (3 - 2 * t);
const YEL = [.93, .60, .012], INK = [.012, .014, .019], GRA = [.045, .05, .06], RUB = [.010, .010, .012], ALU = [.42, .44, .47], AUB = [.10, .022, .085], RED = [.62, .03, .02];
const v = (x, y, z) => new V3(x, y, z);
const tube = (pts, r, n = 40, s = 12) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), n, r, s);
const rbox = (x, y, z, r = .006) => { const s = new THREE.Shape(), w = x / 2 - r, h = y / 2 - r; s.absarc(w, h, r, 0, Math.PI / 2); s.absarc(-w, h, r, Math.PI / 2, Math.PI); s.absarc(-w, -h, r, Math.PI, Math.PI * 1.5); s.absarc(w, -h, r, Math.PI * 1.5, Math.PI * 2); const g = new THREE.ExtrudeGeometry(s, { depth: z - 2 * r, bevelEnabled: true, bevelSize: r * .9, bevelThickness: r, bevelSegments: 2, curveSegments: 4 }); return g.translate(0, 0, -(z - 2 * r) / 2); };
const between = (a, b, r, n = 14) => { const d = b.clone().sub(a), l = d.length(); return new THREE.CylinderGeometry(r, r, l, n).applyMatrix4(new THREE.Matrix4().compose(a.clone().add(b).multiplyScalar(.5), new THREE.Quaternion().setFromUnitVectors(v(0, 1, 0), d.normalize()), v(1, 1, 1))); };

const loft = (st, n = 40) => { const p = [], ix = []; for (const q of st) for (let i = 0; i < n; i++) { const a = i / n * 6.28318, c = Math.cos(a), s = Math.sin(a), e = q.e ?? .62; p.push((q.x || 0) + Math.sign(c) * Math.pow(Math.abs(c), e) * q.w, q.y + Math.sign(s) * Math.pow(Math.abs(s), e) * q.h, q.z); } for (let j = 0; j < st.length - 1; j++) for (let i = 0; i < n; i++) { const a = j * n + i, b = j * n + (i + 1) % n; ix.push(a, a + n, b, b, a + n, b + n); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix); g.computeVertexNormals(); return g; };
const smoothSt = (k, n = 26) => Array.from({ length: n + 1 }, (_, i) => { const t = i / n * (k.length - 1), j = Math.min(k.length - 2, t | 0), f = sm(t - j), o = {}; for (const q in k[0]) o[q] = L(k[j][q], k[j + 1][q], q === 'z' ? t - j : f); return o; });
// hood surface: t runs dash -> nose, a is the angle across it
const HOOD = (a, t, off = 0) => { const w = L(.300, .345, sm(cl(t / .4))) * L(1, .70, sm(cl((t - .4) / .6))), h = .945 - .10 * t - .20 * t * t - .13 * cl(t - .78) * 4 * cl(t - .78), dr = L(.30, .27, t), s = Math.sin(a), c = Math.cos(a), x = Math.sign(s) * Math.pow(Math.abs(s), .78) * w, y = h - dr * (1 - Math.pow(Math.max(c, 0), .82)) - .018 * Math.exp(-(a * a) / .02) * (1 - t); return v(x * (1 + off * 2), y + off * c, L(-.47, -1.40, t) - .02 * Math.cos(a) * t); };
const panel = (a0, a1, t0, t1, o = {}) => { // one body panel with a tucked edge, so seams read as real gaps
  const na = o.na || 14, nt = o.nt || 34, p = [], ix = []; for (let j = -1; j <= nt + 1; j++) for (let i = -1; i <= na + 1; i++) { const ti = cl(i / na), tj = cl(j / nt), edge = i < 0 || i > na || j < 0 || j > nt, tt = L(o.t0 ? o.t0(ti) : t0, o.t1 ? o.t1(ti) : t1, tj), aa = L(o.a0 ? o.a0(tj) : a0, o.a1 ? o.a1(tj) : a1, ti), q = HOOD(aa, tt, (o.lift || 0) + (edge ? -.022 : 0)); p.push(q.x, q.y, q.z); }
  const s = na + 3; for (let j = 0; j < nt + 2; j++) for (let i = 0; i < na + 2; i++) { const a = j * s + i; ix.push(a, a + 1, a + s, a + 1, a + s + 1, a + s); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix); g.computeVertexNormals(); return g;
};

export function makeCockpit(mat) {
  const root = new THREE.Group(), bars = new THREE.Group(), M = mat({ color: 1, glow: 5, near: 1, side: THREE.DoubleSide }); root.add(bars);
  // --- bars, in the frame of the steering pivot
  const PV = v(0, .93, -.36); bars.position.copy(PV); const axis = v(0, 1, .42).normalize(), P = new Paint(), at = (x, y, z) => v(x, y, z).sub(PV);
  const side = s => [at(s * .425, 1.092, -.205), at(s * .28, 1.105, -.255), at(s * .19, 1.090, -.285), at(s * .10, 1.052, -.318), at(s * .04, 1.045, -.322)];
  P.add(tube([...side(-1), ...side(1).reverse()], .0115, 90, 14), GRA, { r: .32 });
  for (const s of [-1, 1]) {
    const a = at(s * .43, 1.0915, -.203), b = at(s * .285, 1.1045, -.2535), d = b.clone().sub(a); P.add(between(a, b, .0135, 20), RUB, { r: .85 }); const e = b.clone().addScaledVector(d, .02); P.add(between(b, e, .0208, 20), YEL, { r: .4 });
  }
  // mountain strap, clamps, riser
  P.add(tube([at(-.115, 1.052, -.318), at(-.05, 1.062, -.324), at(.05, 1.062, -.324), at(.115, 1.052, -.318)], .019, 24, 14), INK, { r: .7 }); P.add(tube([at(-.045, 1.064, -.3235), at(.045, 1.064, -.3235)], .0196, 8, 14), YEL, { r: .5 });
  for (const s of [-1, 1]) { P.add(rbox(.034, .046, .05, .005), GRA, { m: TRS(...at(s * .044, 1.043, -.322).toArray(), .25), r: .35 }); for (const q of [-.015, .015]) P.add(new THREE.CylinderGeometry(.0052, .0052, .008, 6), ALU, { m: TRS(...at(s * .044, 1.069, -.316 + q).toArray(), .25), r: .25 }); P.add(rbox(.022, .13, .042, .005), GRA, { m: TRS(...at(s * .040, .965, -.350).toArray(), .25), r: .4 }); P.add(new THREE.CylinderGeometry(.012, .012, .024, 16), INK, { m: TRS(...at(s * .040, .968, -.349).toArray(), 0, 0, Math.PI / 2) }); }
  P.add(rbox(.075, .024, .036, .004), YEL, { m: TRS(...at(0, 1.004, -.338).toArray(), .25), r: .4 });
  // left: brake lever, reservoir. right: throttle block, thumb lever, kill switch
  P.add(rbox(.052, .036, .046, .006), GRA, { m: TRS(...at(-.218, 1.108, -.285).toArray(), .2, .30, -.05), r: .4 }).add(rbox(.040, .010, .034, .003), INK, { m: TRS(...at(-.218, 1.130, -.281).toArray(), .2, .30, -.05), r: .3 });
  P.add(tube([at(-.232, 1.098, -.305), at(-.268, 1.096, -.330), at(-.330, 1.090, -.316), at(-.395, 1.084, -.282), at(-.408, 1.083, -.272)], .0055, 30, 10), INK, { r: .35 }).add(new THREE.SphereGeometry(.0088, 12, 10), INK, { m: TRS(...at(-.410, 1.083, -.270).toArray()), r: .35 });
  P.add(rbox(.058, .044, .048, .007), INK, { m: TRS(...at(.222, 1.106, -.278).toArray(), .2, -.30, .05), r: .5 }).add(rbox(.026, .014, .022, .004), RED, { m: TRS(...at(.212, 1.134, -.273).toArray(), .2, -.30, .05), r: .45 }); for (const q of [0, 1]) P.add(rbox(.010, .008, .012, .002), q ? YEL : [.25, .27, .3], { m: TRS(...at(.236, 1.130, -.262 - q * .016).toArray(), .2, -.30, .05), r: .5 });
  P.add(tube([at(.246, 1.090, -.262), at(.268, 1.078, -.236), at(.292, 1.075, -.214)], .0072, 14, 10), INK, { r: .5 });
  // cables
  for (const [a, b, c, d] of [[at(-.205, 1.10, -.302), at(-.15, 1.165, -.40), at(-.07, 1.13, -.47), at(-.05, .95, -.50)], [at(.205, 1.10, -.298), at(.16, 1.170, -.39), at(.08, 1.14, -.48), at(.055, .95, -.51)], [at(.215, 1.096, -.300), at(.12, 1.135, -.43), at(.02, 1.10, -.47), at(.02, .95, -.50)], [at(-.216, 1.09, -.300), at(-.11, 1.12, -.42), at(-.05, 1.05, -.45), at(-.03, .94, -.47)]]) P.add(tube([a, b, c, d], .0034, 44, 8), RUB, { r: .45 });
  const barMesh = new THREE.Mesh(P.geo(), M); bars.add(barMesh);
  // --- fixed body
  const F = new Paint();
  F.add(panel(-.32, .32, .16, .70, { a0: t => -.34 + .14 * t, a1: t => .34 - .14 * t, lift: .001 }), GRA, { r: .55 });
  for (const s of [-1, 1]) {
    const O = (a0, a1) => s > 0 ? { a0, a1 } : { a0: t => -a1(t), a1: t => -a0(t) };
    F.add(panel(0, 0, .10, .985, { ...O(t => .37 - .19 * Math.min(1, t * 1.25), t => .98 - .10 * t), na: 18, nt: 44, lift: .006 }), YEL, { r: .27 });
    F.add(panel(0, 0, .0, .80, { ...O(t => 1.02 - .06 * t, t => 1.52), na: 14, lift: .004 }), GRA, { r: .5 });
    F.add(panel(0, 0, .52, .80, { ...O(t => .62 - .05 * t, t => .74 + .10 * t), na: 6, nt: 12, lift: .0095 }), AUB, { r: .3 });
    for (let k = 0; k < 4; k++) F.add(panel(0, 0, .19 + k * .055, .222 + k * .055, { ...O(() => .52, () => .74), na: 5, nt: 3, lift: .0085 }), INK, { r: .7 });
    F.add(loft(smoothSt([{ x: s * .150, z: -.47, w: .040, h: .040, y: .865 }, { x: s * .143, z: -.28, w: .030, h: .050, y: .842 }, { x: s * .138, z: -.06, w: .020, h: .048, y: .815 }, { x: s * .130, z: .12, w: .010, h: .03, y: .79 }])), YEL, { r: .3 });
  }
  F.add(panel(-.30, .30, .72, .99, { a0: () => -.17, a1: () => .17, lift: .0 }), INK, { r: .45 });
  // dash, tank and seat front
  { F.add(loft(smoothSt([{ z: -.62, w: .20, h: .05, y: .855 }, { z: -.46, w: .165, h: .055, y: .858 }, { z: -.26, w: .138, h: .070, y: .830 }, { z: -.02, w: .128, h: .075, y: .805 }, { z: .14, w: .135, h: .065, y: .790 }])), GRA, { r: .5 }); F.add(loft(smoothSt([{ z: .10, w: .10, h: .02, y: .845 }, { z: .17, w: .150, h: .055, y: .825 }, { z: .55, w: .185, h: .07, y: .81 }, { z: .95, w: .19, h: .07, y: .83 }])), INK, { r: .85 }); F.add(loft(smoothSt([{ z: -.60, w: .285, h: .02, y: .83 }, { z: -.45, w: .245, h: .03, y: .825 }, { z: -.25, w: .155, h: .02, y: .80 }])), INK, { r: .75 }); F.add(new THREE.CylinderGeometry(.040, .044, .022, 28), INK, { m: TRS(0, .884, -.105, .08), r: .5 }); for (let i = 0; i < 9; i++) F.add(rbox(.009, .02, .012, .002), INK, { m: TRS(Math.sin(i * .698) * .041, .886, -.105 + Math.cos(i * .698) * .041, 0, i * .698), r: .5 }); }
  // windshield frame
  const WS = (a, t) => { const x = Math.sin(a) * L(.265, .185, t), z = -.735 + .135 * (1 - Math.cos(a)) * 1.9 + .10 * t; return v(x, .885 - .05 * (1 - Math.cos(a)) * 2 + t * .155 * Math.pow(Math.cos(a * .78), .7), z); };
  F.add(tube(Array.from({ length: 15 }, (_, i) => WS(-1.25 + 2.5 * i / 14, 1)), .0045, 60, 8), INK, { r: .4 }); F.add(tube(Array.from({ length: 15 }, (_, i) => WS(-1.25 + 2.5 * i / 14, 0)), .009, 60, 8), INK, { r: .6 });
  const body = new THREE.Mesh(F.geo(), M); body.castShadow = false; root.add(body);
  { const p = [], uv = [], ix = [], n = 24, m = 6; for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++) { const q = WS(-1.25 + 2.5 * i / n, j / m); p.push(q.x, q.y, q.z); uv.push(i / n, j / m); } for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const a = j * (n + 1) + i; ix.push(a, a + 1, a + n + 1, a + 1, a + n + 2, a + n + 1); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals(); const w = new THREE.Mesh(g, mat({ col: [.03, .035, .045], rough: .06, transparent: true, opacity: .34, side: THREE.DoubleSide, depthWrite: false })); w.renderOrder = 5; root.add(w); }
  // --- skis on their spindles
  const skis = [-1, 1].map(s => {
    const g = new THREE.Group(), K = new Paint(), len = 1.02, sec = [], N = 34, p = [], ix = []; for (let j = 0; j <= N; j++) { const t = j / N, z = .36 - t * len, up = t > .72 ? Math.pow((t - .72) / .28, 2) * .155 : t < .06 ? (.06 - t) * .4 : 0, w = .072 * (t > .8 ? 1 - .45 * Math.pow((t - .8) / .2, 2) : 1); for (const [x, y] of [[-w, .034], [-w * .92, .002], [-w * .28, .0], [-w * .16, -.02], [w * .16, -.02], [w * .28, 0], [w * .92, .002], [w, .034], [w * .80, .030], [w * .30, .020], [-w * .30, .020], [-w * .80, .030]]) p.push(x, y + up, z); }
    for (let j = 0; j < N; j++) for (let i = 0; i < 12; i++) { const a = j * 12 + i, b = j * 12 + (i + 1) % 12; ix.push(a, a + 12, b, b, a + 12, b + 12); } const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); q.setIndex(ix); q.computeVertexNormals(); K.add(q.toNonIndexed(), INK, { r: .35 });
    K.add(tube([v(0, .03, -.20), v(0, .085, -.27), v(0, .17, -.40), v(0, .215, -.54), v(0, .20, -.62), v(0, .15, -.645)], .013, 40, 10), YEL, { r: .35 }); K.add(rbox(.05, .075, .20, .01), GRA, { m: TRS(0, .055, .02), r: .4 }); g.add(new THREE.Mesh(K.geo(), M)); g.position.set(s * .475, 0, -1.02); root.add(g); return g;
  });
  const arm = [-1, 1].map(s => { const m = new THREE.Mesh(new THREE.BufferGeometry(), M); root.add(m); return { s, m }; });
  const link = new THREE.Group(); root.add(link); const legs = [-1, 1].map(s => { const K = new Paint(); K.add(between(v(0, 0, 0), v(-s * .24, .13, .02), .012), INK).add(between(v(0, .07, .05), v(-s * .24, .20, .09), .012), INK).add(between(v(-s * .015, -.05, 0), v(0, .17, .02), .019), GRA, { r: .35 }); const h = new THREE.CatmullRomCurve3(Array.from({ length: 90 }, (_, i) => { const t = i / 89, a = t * 6.2832 * 7; return v(-s * (.05 + .10 * t) + Math.cos(a) * .026, .10 + .20 * t, .03 + Math.sin(a) * .026); })); K.add(new THREE.TubeGeometry(h, 260, .0062, 7), YEL, { r: .35 }).add(between(v(-s * .05, .08, .03), v(-s * .155, .32, .03), .013), ALU, { r: .25 }); const m = new THREE.Mesh(K.geo(), M); link.add(m); return m; });
  arm.forEach(a => root.remove(a.m));
  // --- live gauge
  const cv = document.createElement('canvas'); cv.width = 512; cv.height = 300; const cx = cv.getContext('2d'), gt = new THREE.CanvasTexture(cv); gt.anisotropy = 8; gt.generateMipmaps = true;
  const gaugeMat = mat({ map: gt, near: 1, rough: .22, col: [.6, .6, .6], uniforms: { uGl: { value: 0 } } }); gaugeMat.fragmentShader = gaugeMat.fragmentShader.replace('col=atmos(col,vW);', 'col+=pow(texture(tMap,vUv).rgb,vec3(2.2))*uGl; col=atmos(col,vW);').replace('uniform float uGlow', 'uniform float uGl,uGlow');
  const gauge = new THREE.Group(), gp = new Paint(); gp.add(rbox(.196, .122, .03, .012), INK, { m: TRS(0, 0, -.017), r: .45 }); gauge.add(new THREE.Mesh(gp.geo(), M), new THREE.Mesh(new THREE.PlaneGeometry(.176, .103).translate(0, 0, .0005), gaugeMat)); gauge.position.set(0, 1.052, -.50); gauge.rotation.x = -.55; root.add(gauge);
  let gk = ''; const drawGauge = (kmh, rpm, boost, alt, night) => { const k = [kmh | 0, (rpm * 24) | 0, (boost * 20) | 0, alt | 0].join(); gaugeMat.uniforms.uGl.value = L(.9, .55, night); if (k === gk) return; gk = k; const x = cx; x.fillStyle = '#05070a'; x.fillRect(0, 0, 512, 300); const n = 24; for (let i = 0; i < n; i++) { const on = i < rpm * n; x.fillStyle = on ? (i > 19 ? '#ff5a36' : '#ffc917') : '#1a212b'; x.fillRect(22 + i * 19.6, 22, 14, 34); } x.fillStyle = '#f6f4ec'; x.textAlign = 'center'; x.textBaseline = 'alphabetic'; x.font = '900 150px Anybody, sans-serif'; x.fillText(String(kmh | 0), 236, 212); x.font = '700 26px Sora, sans-serif'; x.fillStyle = '#aab4c0'; x.textAlign = 'left'; x.fillText('km/h', 396, 210); x.fillText((alt | 0) + ' m', 22, 268); x.fillStyle = '#1a212b'; x.fillRect(214, 246, 276, 22); x.fillStyle = '#8fe3ff'; x.fillRect(214, 246, 276 * boost, 22); gt.needsUpdate = true; };
  drawGauge(0, .1, .3, 3000, 0);
  // hands go here once the glove model has loaded; grip frames are exact
  const grips = [-1, 1].map(s => { const g = new THREE.Group(); const a = at(s * .43, 1.0915, -.203), b = at(s * .285, 1.1045, -.2535); g.position.copy(a).lerp(b, .52); g.userData = { s, axis: b.clone().sub(a).normalize().multiplyScalar(s) }; bars.add(g); return g; });
  const q = new THREE.Quaternion();
  return { root, bars, grips, M, setMats: f => f([M, gaugeMat]), update(r, dt, st) { q.setFromAxisAngle(axis, -r.steer * .42); bars.quaternion.copy(q); st = st || {}; skis.forEach((k, i) => { const y = st.y ? st.y[i] : 0; k.rotation.set(st.p ? st.p[i] : 0, -r.steer * .36, 0, 'YXZ'); k.position.y = y + .02; legs[i].position.set((i ? 1 : -1) * .475, y + .12, -1.0); }); drawGauge(st.kmh || 0, r.rpm / 1.15, r.boost, r.pos.y, st.night || 0); } };
}

// ---------- generated models: gloves for the cockpit, the full machine and a posed rider for every outside view
const loadGLB = u => new Promise((ok, no) => new GLTFLoader().load(u, ok, undefined, no));
const matOf = (mat, g, o = {}) => { let m; g.scene.traverse(q => { if (q.isMesh) m = m || q.material; }); for (const t of [m.map, m.normalMap, m.roughnessMap]) if (t) { t.colorSpace = THREE.NoColorSpace; t.anisotropy = 8; } return mat({ map: m.map, normalMap: m.normalMap, ormMap: m.roughnessMap, rough: 1, metal: 1, near: 1, side: THREE.DoubleSide, ...o }); };
const basis = (x, a) => { const X = x.clone().normalize(), Z = a.clone().addScaledVector(X, -a.dot(X)).normalize(), Y = new V3().crossVectors(Z, X); return new THREE.Matrix4().makeBasis(X, Y, Z); };

export async function addGloves(cock, mat) {
  const g = await loadGLB('assets/arm.glb'), M = matOf(mat, g, { metal: 0, rough: .95 }); let geo; g.scene.traverse(q => { if (q.isMesh) geo = q.geometry; });
  const Lm = v(-.93, .22, -.405), Rm = v(.12, .45, -.87), Hm = v(-.37, .34, -.64), Em = v(.80, -.37, .77), S = .166, grip = cock.grips[1], ax = grip.userData.axis.clone().multiplyScalar(-1); if (ax.x < 0) ax.negate();
  const from = basis(Rm.clone().sub(Lm), Em.clone().sub(Hm)), to = basis(ax, v(.50, -.20, .84)), R = to.multiply(from.invert()), mid = Lm.clone().lerp(Rm, .5), c = grip.position.clone().addScaledVector(ax, -.010), m4 = new THREE.Matrix4().makeTranslation(c).multiply(R).multiply(new THREE.Matrix4().makeScale(S, S, S)).multiply(new THREE.Matrix4().makeTranslation(mid.negate()));
  const E = Em.clone().applyMatrix4(m4), H = Hm.clone().applyMatrix4(m4), dir = E.clone().sub(H).normalize(), P = new Paint(); P.add(tube([E.clone().addScaledVector(dir, -.05), E.clone().addScaledVector(dir, .06), E.clone().add(v(-.03, .06, .17)), E.clone().add(v(-.16, .20, .34))], .062, 30, 20), [.055, .012, .048], { r: .8 });
  const up = P.geo(); for (const s of [1, -1]) { const h = new THREE.Group(), a = new THREE.Mesh(geo, M), b = new THREE.Mesh(up, cock.M); a.matrixAutoUpdate = false; a.matrix.copy(m4); h.add(a, b); h.scale.x = s; cock.bars.add(h); }
  return M;
}

export class Avatar {
  static async load(mat) {
    const [sg, rg] = await Promise.all([loadGLB('assets/sled.glb'), loadGLB('assets/rider.glb')]), A = new Avatar(); A.root = new THREE.Group(); A.ghost = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: 'void main(){gl_Position=vec4(2.,2.,2.,1.);}', fragmentShader: 'out highp vec4 o; void main(){ o=vec4(0.); discard; }' });
    A.sledM = matOf(mat, sg, { sled: 1 }); A.riderM = matOf(mat, rg, { skin: 1, metal: .0, rough: .9 }); const K = 3.2 / 1.9; sg.scene.traverse(q => { if (q.isMesh) A.sled = new THREE.Mesh(q.geometry, A.sledM); }); A.sled.rotation.y = -Math.PI / 2; A.sled.scale.setScalar(K); A.sled.position.y = .376 * K - .015; A.sled.castShadow = true; A.root.add(A.sled);
    A.man = rg.scene; A.man.traverse(q => { if (q.isSkinnedMesh) { A.skin = q; q.material = A.riderM; q.castShadow = true; q.frustumCulled = false; } if (q.isBone) (A.b = A.b || {})[q.name] = q; }); A.hold = new THREE.Group(); A.hold.rotation.y = Math.PI; A.hold.add(A.man); A.root.add(A.hold); A.root.updateMatrixWorld(true);
    // rest pose in the rider's own frame: world rotation of each bone and the direction to its child
    A.rest = {}; const kids = { Hips: 'Spine02', Spine02: 'Spine01', Spine01: 'Spine', Spine: 'neck', neck: 'Head', Head: 'head_end', LeftShoulder: 'LeftArm', LeftArm: 'LeftForeArm', LeftForeArm: 'LeftHand', RightShoulder: 'RightArm', RightArm: 'RightForeArm', RightForeArm: 'RightHand', LeftUpLeg: 'LeftLeg', LeftLeg: 'LeftFoot', LeftFoot: 'LeftToeBase', RightUpLeg: 'RightLeg', RightLeg: 'RightFoot', RightFoot: 'RightToeBase' }; const inv = A.hold.matrixWorld.clone().invert(), p = n => new V3().setFromMatrixPosition(A.b[n].matrixWorld).applyMatrix4(inv), hq = new THREE.Quaternion().setFromRotationMatrix(inv);
    for (const n in A.b) { const q = new THREE.Quaternion(); A.b[n].getWorldQuaternion(q); q.premultiply(hq); const k = kids[n]; A.rest[n] = { q, p: p(n), d: k ? p(k).sub(p(n)).normalize() : null, l: k ? p(k).distanceTo(p(n)) : 0, k }; } A.order = ['Hips', 'Spine02', 'Spine01', 'Spine', 'neck', 'Head', 'LeftShoulder', 'LeftArm', 'LeftForeArm', 'LeftHand', 'RightShoulder', 'RightArm', 'RightForeArm', 'RightHand', 'LeftUpLeg', 'LeftLeg', 'LeftFoot', 'LeftToeBase', 'RightUpLeg', 'RightLeg', 'RightFoot', 'RightToeBase'];
    A.off = new V3(); A.st = { crouch: 0, sup: 0 }; return A;
  }
  show(on, shadow = true) { this.root.visible = on || shadow; this.sled.material = on ? this.sledM : this.ghost; this.skin.material = on ? this.riderM : this.ghost; }
  // pose is worked out in the rider frame (facing +z, metres); T maps a bike-frame point into it
  pose(o) { // {steer, lean, crouch 0..1, sup 0..1, loose 0..1, t}
    this.sledM.uniforms.uSteer.value = -o.steer * .38; const R = this.rest, Q = {}, W = {}, dirTo = (n, d, tw) => { const q = new THREE.Quaternion().setFromUnitVectors(R[n].d, d.clone().normalize()); if (tw) q.premultiply(tw); return q.multiply(R[n].q); }, T = (x, y, z) => v(-x, y, -z), sup = o.sup || 0, cr = o.crouch || 0, lo = o.loose || 0, side = o.lean * .30;
    const hips = v(-side - o.steer * .03, L(L(.93, 1.06, 1 - cr), 1.42, sup), L(-.36, -.72, sup)); if (lo) hips.set(0, .9, 0); const tilt = L(L(.52, .72, cr), 1.38, sup) * (1 - lo) + lo * .2, spin = v(-side * 1.1 - o.steer * .05, Math.cos(tilt), Math.sin(tilt)).normalize(), tq = new THREE.Quaternion().setFromUnitVectors(v(0, 1, 0), spin);
    W.Hips = hips; Q.Hips = new THREE.Quaternion().setFromUnitVectors(v(0, 1, 0), v(-side * .5, Math.cos(tilt * .55), Math.sin(tilt * .55)).normalize()).multiply(R.Hips.q); const chain = (n, par) => { const off = R[n].p.clone().sub(R[par].p).applyQuaternion(Q[par].clone().multiply(R[par].q.clone().invert())); W[n] = W[par].clone().add(off); };
    chain('Spine02', 'Hips'); Q.Spine02 = tq.clone().multiply(R.Spine02.q); chain('Spine01', 'Spine02'); Q.Spine01 = tq.clone().multiply(R.Spine01.q); chain('Spine', 'Spine01'); Q.Spine = tq.clone().multiply(R.Spine.q); chain('neck', 'Spine'); const hd = v(-o.steer * .12, Math.cos(tilt * .42), Math.sin(tilt * .42)).normalize(), hq = new THREE.Quaternion().setFromUnitVectors(v(0, 1, 0), hd).multiply(new THREE.Quaternion().setFromAxisAngle(v(0, 1, 0), -o.steer * .30)); Q.neck = hq.clone().multiply(R.neck.q); chain('Head', 'neck'); Q.Head = hq.clone().multiply(R.Head.q);
    const sa = Math.sin(o.steer * .38), limb = (a, b, c, target, pole) => { const l1 = R[a].l, l2 = R[b].l, A0 = W[a], d = target.clone().sub(A0), D = Math.min(d.length(), (l1 + l2) * .998), u = d.normalize(), x = (l1 * l1 - l2 * l2 + D * D) / (2 * D), h = Math.sqrt(Math.max(0, l1 * l1 - x * x)), pp = pole.clone().addScaledVector(u, -pole.dot(u)).normalize(), k = A0.clone().addScaledVector(u, x).addScaledVector(pp, h), e = A0.clone().addScaledVector(u, D); Q[a] = dirTo(a, k.clone().sub(A0)); W[b] = k; Q[b] = dirTo(b, e.clone().sub(k)); W[c] = e; };
    for (const [N, s] of [['Left', -1], ['Right', 1]]) { const f = lo * Math.sin(o.t * 9 + s) * .5; chain(N + 'Shoulder', 'Spine'); Q[N + 'Shoulder'] = tq.clone().multiply(R[N + 'Shoulder'].q); chain(N + 'Arm', N + 'Shoulder'); const hand = lo ? W[N + 'Arm'].clone().add(v(-s * .42, .2 + f, .1 + f * .5)) : T(s * .375 * Math.cos(sa), 1.098, -.135 + s * .30 * sa); limb(N + 'Arm', N + 'ForeArm', N + 'Hand', hand, v(-s * .8, -.35, -.55)); Q[N + 'Hand'] = lo ? Q[N + 'ForeArm'].clone().multiply(R[N + 'ForeArm'].q.clone().invert()).multiply(R[N + 'Hand'].q) : dirTo2(R[N + 'Hand'].q, R[N + 'ForeArm'].d, v(s * .16, -.42, 1));
      chain(N + 'UpLeg', 'Hips'); const foot = lo ? W[N + 'UpLeg'].clone().add(v(-s * .22, -.6 + f * .3, -.1 - f * .4)) : T(s * L(.275, .16, sup), L(.50, 1.30, sup), L(-.04, 1.35, sup)); limb(N + 'UpLeg', N + 'Leg', N + 'Foot', foot, v(-s * .55, .25, 1)); Q[N + 'Foot'] = dirTo(N + 'Foot', sup > .5 ? v(0, -.4, -1) : v(-s * .12, -.20, 1)); chain(N + 'ToeBase', N + 'Foot'); Q[N + 'ToeBase'] = Q[N + 'Foot'].clone().multiply(R[N + 'Foot'].q.clone().invert()).multiply(R[N + 'ToeBase'].q); }
    // write back as local transforms
    const par = {}; for (const n of this.order) { const b = this.b[n], pn = b.parent.isBone ? b.parent.name : null; if (pn) b.quaternion.copy(Q[pn].clone().invert().multiply(Q[n])); else { b.parent.updateWorldMatrix(true, false); const m = this.hold.matrixWorld.clone().invert().multiply(b.parent.matrixWorld), pq = new THREE.Quaternion().setFromRotationMatrix(m); b.quaternion.copy(pq.invert().multiply(Q[n])); b.position.copy(W.Hips.clone().applyMatrix4(m.clone().invert())); } }
  }
}
const dirTo2 = (rq, d0, d) => new THREE.Quaternion().setFromUnitVectors(d0, d.clone().normalize()).multiply(rq);

// the finish village: chalets on the spots the world left free, spectators behind the fence
export async function addVillage(W, mat, tex, U) {
  const g = await loadGLB('assets/chalet.glb'); let geo; g.scene.traverse(q => { if (q.isMesh) geo = q.geometry; }); geo.computeBoundingBox(); const b = geo.boundingBox, K = 8.6 / (b.max.y - b.min.y), M = matOf(mat, g, { inst: 1, metal: 0, mask: 1, near: 0, side: THREE.FrontSide, rough: .95 });
  W.stream(geo, M, W.spots.map(s => { const p = W.onGround(s.d, s.u), k = K * s.k; return { d: s.d, m: TRS(p.x, p.y - b.min.y * k - .45, p.z, 0, s.ry + CHALET_TURN, 0, k) }; }), 0, 900, { max: 60, shadow: true, back: 30 });
  const card = i => { const q = new THREE.PlaneGeometry(5.0, 1.95, 5, 1).translate(0, .93, 0), u = q.attributes.uv; const P = q.attributes.position; for (let k = 0; k < P.count; k++) P.setZ(k, -.06 * P.getX(k) ** 2); if (i) for (let k = 0; k < u.count; k++) u.setX(k, 1 - u.getX(k)); q.computeVertexNormals(); return q; }, rows = [[], []];
  for (let k = 0, d = 5172; d < 5338; d += 2.35, k++) for (const s of [-1, 1]) for (const r of [0, 1]) { const h = Math.abs(Math.sin(d * 12.9 + s * 4 + r * 7)) * 43758.5 % 1; if (h > (d > 5250 ? .97 : .66) - r * .2) continue; const u = s * (W.width(d) + 1.9 + r * 1.25 + h * .3), p = W.onGround(d + h, u), sl = W.slope(d); rows[(k + r) % 2].push({ d, m: TRS(p.x, p.y + r * .22 - .05, p.z, 0, -Math.atan(sl) + (s > 0 ? -1 : 1) * Math.PI / 2, 0, 1 + .06 * h) }); }
  const CM = mat({ map: tex.crowd, inst: 1, mode: 'crowd', a2c: true, side: THREE.DoubleSide, sway: 0, rough: .9 }); CM.vertexShader = CM.vertexShader.replace('vW=w.xyz;', 'w.y+=max(0.,sin(uTime*(5.5+vK*3.)+vK*60.))*.10*smoothstep(0.,1.,transformed.y); vW=w.xyz;'); rows.forEach((r, i) => W.stream(card(i), CM, r, 0, 520, { max: 170, back: 12 })); W.invalidate();
}
const CHALET_TURN = 0;
