// What every arena is made with: light worked out once as vertex colours (the
// scenery never changes), one mesh for everything that shares a texture, the
// floor, fires, cloth and drifting air. The places themselves are in arenas.js.
import * as THREE from 'three';
import { highQuality } from './characters.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const noise = (i) => { const s = Math.sin(i * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

// Four blended reads of the shadow map instead of the usual seventeen.
export function cheapShadows() {
  const C = THREE.ShaderChunk, from = C.shadowmap_pars_fragment;
  const a = from.indexOf('#if defined( SHADOWMAP_TYPE_PCF )'), b = from.indexOf('#elif defined( SHADOWMAP_TYPE_PCF_SOFT )');
  if (a < 0 || b < 0) return;
  C.shadowmap_pars_fragment = from.slice(0, a) + `#if defined( SHADOWMAP_TYPE_PCF )
    vec2 cell = vec2( 1.7 ) / shadowMapSize;
    vec2 at = shadowCoord.xy / cell - 0.5;
    vec2 part = smoothstep( 0.0, 1.0, fract( at ) );
    vec2 uv0 = ( floor( at ) + 0.5 ) * cell;
    shadow = mix(
      mix( texture2DCompare( shadowMap, uv0, shadowCoord.z ), texture2DCompare( shadowMap, uv0 + vec2( cell.x, 0.0 ), shadowCoord.z ), part.x ),
      mix( texture2DCompare( shadowMap, uv0 + vec2( 0.0, cell.y ), shadowCoord.z ), texture2DCompare( shadowMap, uv0 + cell, shadowCoord.z ), part.x ), part.y );
    ` + from.slice(b);
}

// A short tone curve and sRGB conversion: the scenery covers most of the screen.
const FINISH = `
  vec3 finish(vec3 c) {
    c *= 1.12 * 0.66;
    c = clamp(c * (2.51 * c + 0.03) / (c * (2.43 * c + 0.59) + 0.14), 0.0, 1.0);
    vec3 a = sqrt(c), b = sqrt(a);
    return 0.662002687 * a + 0.684122060 * b - 0.323583601 * sqrt(b) - 0.0225411470 * c;
  }`;
const flat = (map) => new THREE.ShaderMaterial({
  vertexColors: true, uniforms: { map: { value: map } }, defines: map ? { MAP: '' } : {},
  vertexShader: 'varying vec2 vUv; varying vec3 vCol; void main() { vUv = uv; vCol = color; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: `uniform sampler2D map; varying vec2 vUv; varying vec3 vCol; ${FINISH}
    void main() { vec3 c = vCol;
    #ifdef MAP
      c *= texture2D(map, vUv).rgb;
    #endif
      gl_FragColor = vec4(finish(c), 1.0); }`,
});

/**
 * What scenery is made of. With High quality on, a lit surface: a photographed
 * material (pbr: { set, repeat, keep, rough, metal, normal, color }) under the
 * real lights, shadows and the arena's surroundings; set.keep lays the painted
 * map over the photo's relief. Otherwise the painted map with its light baked in.
 */
const baked = (map, pbr = {}) => (highQuality() ? litMaterial(map, pbr) : flat(map));

function litMaterial(map, o = {}) {
  const set = o.set;
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, color: new THREE.Color(o.color ?? 0xffffff).multiplyScalar(L.gain), roughness: o.rough ?? (set ? 1 : 0.72), metalness: o.metal ?? 0, envMapIntensity: o.env ?? 0.55 });
  if (set) {
    m.map = o.keep && map ? map : set.diff;
    m.normalMap = set.nor; m.normalScale.setScalar(o.normal ?? 1);
    m.roughnessMap = m.aoMap = set.arm;
  } else if (map) m.map = map;
  if (o.repeat && set) for (const t of [set.diff, set.nor, set.arm]) t.repeat.setScalar(o.repeat);
  const keep = !!(o.keep && set && map), glowK = { value: o.glow ?? 1 };
  m.onBeforeCompile = (sh) => {
    sh.uniforms.glowK = glowK;
    if (keep) { sh.uniforms.detail = { value: set.diff }; sh.uniforms.detailMean = set.mean; }
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 glow; varying vec3 vGlow;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvGlow = glow;');
    let f = sh.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vGlow; uniform float glowK;${keep ? '\nuniform sampler2D detail; uniform float detailMean;' : ''}`);
    // The painted pattern, worn by the photographed stone under it.
    if (keep) f = f.replace('#include <map_fragment>', '#include <map_fragment>\ndiffuseColor.rgb *= clamp(dot(texture2D(detail, vNormalMapUv).rgb, vec3(0.333)) / detailMean, 0.45, 1.7);');
    // Firelight, worked out with the shade.
    sh.fragmentShader = f.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * vGlow * glowK;');
  };
  m.customProgramCacheKey = () => 'arena-lit' + (keep ? '-keep' : '');
  m.userData.lit = true;
  return m;
}

// --- Baked light ------------------------------------------------------------
const c = new THREE.Color(), occC = new THREE.Color(), fireC = new THREE.Color();
let L = null; // the light of the arena being built: sun, back, sky, ground, fire and where the fires stand
function bake(p, n, tint, occ, fire = 1) {
  const h = (n.y + 1) / 2;
  c.copy(L.ground).lerp(L.sky, h).multiplyScalar(0.5 * occ);
  const s = Math.max(0, n.dot(L.sunDir)) * 0.62 * occ, d = Math.max(0, n.dot(L.backDir)) * 0.75 * occ;
  c.r += L.sun.r * s + L.back.r * d; c.g += L.sun.g * s + L.back.g * d; c.b += L.sun.b * s + L.back.b * d;
  fireC.setRGB(0, 0, 0);
  for (const f of L.fires) {
    const dx = f[0] - p.x, dy = f[1] - p.y, dz = f[2] - p.z, r2 = dx * dx + dy * dy + dz * dz;
    if (r2 > 16) continue;
    const r = Math.sqrt(r2), k = (0.35 + 0.65 * Math.max(0, (n.x * dx + n.y * dy + n.z * dz) / r)) * 0.95 * fire / (0.5 + r2);
    fireC.r += L.fire.r * k; fireC.g += L.fire.g * k; fireC.b += L.fire.b * k;
  }
  c.add(fireC);
  occC.copy(tint).multiplyScalar(occ); // for lit materials: the shade, the light itself comes later
  fireC.multiply(tint);
  return c.multiply(tint);
}

/** Collects shapes into one mesh. */
function builder() {
  const pos = [], uv = [], col = [], idx = [], nor = [], occs = [], glow = [];
  const n = V(), p = V(), nm = new THREE.Matrix3(), white = new THREE.Color(1, 1, 1);
  return {
    /** occ(p, i): how open a point is to the light, 0..1. uvScale: texture repeats per metre. */
    add(geo, matrix, { tint = white, occ = () => 1, uvScale = 0.5, keepUv = false, fire = 1 } = {}) {
      const base = pos.length / 3, P = geo.attributes.position, N = geo.attributes.normal, U = geo.attributes.uv;
      nm.getNormalMatrix(matrix);
      for (let i = 0; i < P.count; i++) {
        p.fromBufferAttribute(P, i).applyMatrix4(matrix);
        n.fromBufferAttribute(N, i).applyMatrix3(nm).normalize();
        pos.push(p.x, p.y, p.z);
        if (keepUv && U) uv.push(U.getX(i), U.getY(i));
        else if (Math.abs(n.y) > 0.7) uv.push(p.x * uvScale, p.z * uvScale);
        else if (Math.abs(n.x) > Math.abs(n.z)) uv.push(p.z * uvScale, p.y * uvScale);
        else uv.push(p.x * uvScale, p.y * uvScale);
        const b = bake(p, n, tint, occ(p, i), fire);
        col.push(b.r, b.g, b.b);
        nor.push(n.x, n.y, n.z); occs.push(occC.r, occC.g, occC.b); glow.push(fireC.r, fireC.g, fireC.b);
      }
      if (geo.index) for (let i = 0; i < geo.index.count; i++) idx.push(base + geo.index.getX(i));
      else for (let i = 0; i < P.count; i++) idx.push(base + i);
    },
    mesh(material) {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
      const lit = material.userData.lit;
      g.setAttribute('color', new THREE.Float32BufferAttribute(lit ? occs : col, 3));
      if (lit) { g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('glow', new THREE.Float32BufferAttribute(glow, 3)); }
      g.setIndex(idx);
      g.computeBoundingSphere();
      const mesh = new THREE.Mesh(g, material);
      mesh.receiveShadow = mesh.castShadow = !!lit;
      return mesh;
    },
  };
}
const at = (x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) => new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), V(sx, sy, sz));

// A fluted shaft that swells and tapers. A broken one ends in a ragged edge.
const FLUTES = 16, PER = 3;
function shaft(height, r0, r1, broken, seed) {
  const rows = Math.max(3, Math.round(height * 2)), around = FLUTES * PER;
  const pos = [], uv = [], idx = [], groove = [];
  const jag = (k) => broken ? (noise(Math.floor(k / 5) + seed) * 0.5 + noise(Math.floor(k / 11) + seed * 3) * 0.6 - 0.35) * 0.55 : 0;
  for (let r = 0; r <= rows; r++) for (let k = 0; k <= around; k++) {
    const t = r / rows, f = (k % PER) / PER, w = Math.sin(f * Math.PI);
    const swell = r0 + (r1 - r0) * t + 0.02 * Math.sin(t * Math.PI);
    const R = swell * (1 - 0.075 * w), a = (k / around) * Math.PI * 2;
    const drum = Math.abs(((t * height) / 1.05) % 1 - 0.5) > 0.485 ? 0.985 : 1;
    pos.push(Math.cos(a) * R * drum, t * height + (r === rows ? jag(k) : r === rows - 1 ? jag(k) * 0.5 : 0), Math.sin(a) * R * drum);
    uv.push((k / around) * 2 + seed * 0.37, t * height * 0.5 + seed * 0.21);
    groove.push((1 - 0.42 * w) * (drum < 1 ? 0.72 : 1));
    if (r && k) { const A = (r - 1) * (around + 1) + k - 1, B = r * (around + 1) + k - 1; idx.push(A, B, A + 1, A + 1, B, B + 1); }
  }
  if (broken) { // the break
    const c0 = pos.length / 3;
    pos.push(0, height + 0.02, 0); uv.push(0.5, 0.5); groove.push(0.8);
    for (let k = 1; k <= around; k++) idx.push(c0, rows * (around + 1) + k, rows * (around + 1) + k - 1);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return { g, groove };
}
const lathe = (pts, seg = 28) => new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), seg);

/**
 * The floor, lit: photographed stone (pbr.set) with the shade of the step and
 * the edges; the painted bands kept as inlay over the stone's relief. Lava
 * glows in the joints where the stone is deepest (glow); snow (pbr.snow) lies
 * where the painted floor is white.
 */
function litFloor(painted, band, pbr, glow, gloss) {
  const set = pbr.set, snow = pbr.snow;
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, map: band ? painted : set.diff, normalMap: set.nor, roughnessMap: set.arm, aoMap: set.arm, roughness: 1, envMapIntensity: 0.4 + gloss * 0.8, color: new THREE.Color(pbr.color ?? 0xffffff).multiplyScalar(L.gain) });
  m.normalScale.setScalar(pbr.normal ?? 1);
  for (const t of [set.diff, set.nor, set.arm, ...(snow ? [snow.diff, snow.nor] : [])]) t.repeat.setScalar(pbr.repeat ?? 2);
  const u = { flash: { value: 0 }, time: { value: 0 }, detail: { value: set.diff }, detailMean: set.mean, painted: { value: painted }, snowMap: { value: snow?.diff ?? null }, snowNor: { value: snow?.nor ?? null } };
  m.userData.uniforms = u;
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, u);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vRaw; varying vec3 vWorld;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvRaw = uv; vWorld = position;');
    let f = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vRaw; varying vec3 vWorld; uniform float flash, time, detailMean; uniform sampler2D detail, painted, snowMap, snowNor;');
    if (band) f = f.replace('#include <map_fragment>', '#include <map_fragment>\ndiffuseColor.rgb *= clamp(dot(texture2D(detail, vNormalMapUv).rgb, vec3(0.333)) / detailMean, 0.5, 1.6);');
    else if (snow) f = f.replace('#include <map_fragment>', `#include <map_fragment>
      vec3 pt = texture2D(painted, vRaw).rgb;
      float white = smoothstep(0.3, 0.5, min(pt.r, min(pt.g, pt.b))); // the painted map is read as light, not as paint
      diffuseColor.rgb = mix(diffuseColor.rgb, texture2D(snowMap, vNormalMapUv).rgb * 1.05, white);`)
        .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, 0.55, white);');
    if (glow) f = f.replace('#include <aomap_fragment>', `#include <aomap_fragment>
      { vec3 pt = texture2D(painted, vRaw).rgb;                 // the painted cracks, where the lava runs
        float hot = max(0.0, pt.r - pt.b * 1.7 - 0.07) * (0.8 + 0.2 * sin(time * 1.3 + vWorld.x * 0.9 + vWorld.z * 1.7));
        hot *= 0.6 + 0.8 * (1.0 - texture2D(aoMap, vAoMapUv).r);  // brightest deep in the joints
        diffuseColor.rgb *= 1.0 - min(hot * 2.5, 0.9);
        totalEmissiveRadiance += vec3(1.0, 0.36, 0.08) * hot * ${(glow * 4.5).toFixed(2)}; }`);
    sh.fragmentShader = f.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * flash;');
  };
  m.customProgramCacheKey = () => `floor-${band ? 'band' : 'stone'}${snow && !band ? '-snow' : ''}${glow ? '-lava' : ''}`;
  m.userData.lit = true;
  return m;
}

// The floor: painted slabs, a soft shadow, and the sunset's sheen at a glance.
/**
 * o: { map, border, tile (metres a tile covers), borderTile, gloss, shade, sheen }
 */
function stoneFloor({ map, border: edgeMap, tile = 4.4, borderTile = 1.8, gloss = 0.5, borderGloss = 0.9, shade = [0.40, 0.42, 0.56], sheen = [0.62, 0.30, 0.14], glow = 0, pbr = null }) {
  const vec = (v) => `vec3(${v.map((x) => x.toFixed(3)).join(', ')})`;
  const lit = highQuality() && pbr?.set;
  const material = (tex, gloss) => (lit ? litFloor(tex, tex === edgeMap, pbr, glow, gloss) : flatFloor(tex, gloss));
  const flatFloor = (tex, gloss) => new THREE.ShaderMaterial({
    lights: true, vertexColors: true,
    uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.lights, { map: { value: null }, gloss: { value: gloss }, flash: { value: 0 }, time: { value: 0 } }]),
    vertexShader: `
      #include <common>
      #include <shadowmap_pars_vertex>
      varying vec2 vUv; varying vec3 vCol; varying vec3 vPos;
      void main() {
        vUv = uv; vCol = color; vPos = position;
        #include <beginnormal_vertex>
        #include <defaultnormal_vertex>
        #include <begin_vertex>
        #include <project_vertex>
        #include <worldpos_vertex>
        #include <shadowmap_vertex>
      }`,
    fragmentShader: `
      #include <common>
      #include <packing>
      #include <lights_pars_begin>
      #include <shadowmap_pars_fragment>
      #include <shadowmask_pars_fragment>
      uniform sampler2D map; uniform float gloss, flash, time; varying vec2 vUv; varying vec3 vCol; varying vec3 vPos;
      ${FINISH}
      void main() {
        vec3 t = texture2D(map, vUv).rgb;
        float lit = getShadowMask();
        vec3 c = t * vCol * mix(${vec(shade)}, vec3(1.0), lit) * (1.0 + flash);
        ${glow ? `// fire in the joints, breathing
        float hot = max(0.0, t.r - t.b * 1.7 - 0.07);
        c += t * hot * ${glow.toFixed(2)} * (2.2 + 0.7 * sin(time * 1.3 + vPos.x * 0.9 + vPos.z * 1.7));` : ''}
        vec3 V = normalize(cameraPosition - vPos);
        float e = 1.0 - V.y, g = e * e * e * e * e * gloss * smoothstep(0.08, 0.5, t.g);
        c += ${vec(sheen)} * g;
        gl_FragColor = vec4(finish(c), 1.0);
      }`,
  });
  const root = new THREE.Group(), mats = [];
  const n = V(0, 1, 0), p = V();
  const tint = new THREE.Color(1, 1, 1);
  const strip = (tex, z0, z1, uvOf, gloss) => {
    const nx = 48, nz = Math.max(2, Math.ceil((z1 - z0) / 0.5)), pos = [], uv = [], col = [], nor = [], idx = [];
    for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) {
      p.set(-19 + (38 * i) / nx, 0, z0 + ((z1 - z0) * j) / nz);
      pos.push(p.x, 0, p.z);
      uv.push(...uvOf(p));
      nor.push(0, 1, 0);
      // Darker under the step, to the sides, and toward the viewer.
      const occ = (0.5 + 0.5 * smooth(-3.75, -2.7, p.z)) * (1 - 0.5 * smooth(8, 17, Math.abs(p.x))) * (1 - 0.3 * smooth(1.2, 4, p.z));
      const b = lit ? c.setScalar(occ) : bake(p, n, tint, occ);
      col.push(b.r, b.g, b.b);
      if (i && j) { const A = (j - 1) * (nx + 1) + i - 1, B = j * (nx + 1) + i - 1; idx.push(A, B, A + 1, A + 1, B, B + 1); }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    g.setIndex(idx);
    const m = material(tex, gloss);
    if (!lit) m.uniforms.map.value = tex;
    mats.push(m);
    const mesh = new THREE.Mesh(g, m);
    mesh.receiveShadow = true;
    root.add(mesh);
  };
  const tiles = (p) => [p.x / tile, -p.z / tile], border = (z0, z1) => (p) => [p.x / borderTile, 1 - (p.z - z0) / (z1 - z0)];
  strip(map, -3.75, -2.55, tiles, gloss);
  strip(edgeMap, -2.55, -2.1, border(-2.55, -2.1), borderGloss);
  strip(map, -2.1, 1.75, tiles, gloss);
  strip(edgeMap, 1.75, 2.2, border(1.75, 2.2), borderGloss);
  strip(map, 2.2, 5.2, tiles, gloss);
  return { root, mats };
}

const FLAME = {
  vertexShader: `
    attribute vec3 foot; varying vec2 vUv; varying float vSeed; uniform float time;
    void main() {
      vUv = uv; vSeed = foot.x;
      vec4 mv = viewMatrix * vec4(foot, 1.0);
      mv.xy += position.xy;
      gl_Position = projectionMatrix * mv;
    }`,
  fragmentShader: `
    varying vec2 vUv; varying float vSeed; uniform float time; uniform sampler2D grain; uniform vec3 low, high, haze;
    float noise(vec2 p) { return texture2D(grain, p * 0.0625).r; }
    void main() {
      vec2 q = vec2((vUv.x - 0.5) * 2.0, vUv.y);
      float up = (q.y - 0.22) / 0.78;                       // the bowl's rim is a fifth of the way up
      float n = noise(vec2(q.x * 3.2 + vSeed, q.y * 4.2 - time * 2.6)) * 0.65 + noise(vec2(q.x * 7.0, q.y * 8.0 - time * 4.4 + vSeed)) * 0.35;
      float sway = (n - 0.5) * 0.34 * smoothstep(0.0, 0.7, up);
      float wide = 0.43 * pow(max(0.0, 1.0 - up * 1.06), 0.62) * smoothstep(-0.09, 0.05, up);
      float body = smoothstep(wide, wide * 0.25, abs(q.x + sway)) * smoothstep(0.02, 0.35, n + 0.36 - up * 0.5);
      vec2 hq = vec2(q.x, (up - 0.2) * 1.35);
      float halo = max(0.0, 1.0 - dot(hq, hq)); halo *= halo * (0.46 + 0.05 * sin(time * 11.0 + vSeed * 3.0));
      vec3 col = mix(low, high, smoothstep(0.1, 0.75, body * (1.15 - up * 0.75)));
      // The halo is added as it looks, so it fades to nothing without an edge.
      col = pow(col * body * 1.25, vec3(0.4545)) + haze * halo * 0.9;
      if (max(col.r, col.g) < 0.008) discard;
      gl_FragColor = vec4(col, 1.0);
    }`,
};
// Smooth noise that repeats every 16 steps, for the fire.
function grainTexture() {
  const n = 64, d = new Uint8Array(n * n * 4), cell = (x, y) => noise((x & 15) * 7.3 + (y & 15) * 131.7 + 1);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const u = x / 4, v = y / 4, i = Math.floor(u), j = Math.floor(v), f = u - i, g = v - j, a = f * f * (3 - 2 * f), b = g * g * (3 - 2 * g);
    const k = (cell(i, j) * (1 - a) + cell(i + 1, j) * a) * (1 - b) + (cell(i, j + 1) * (1 - a) + cell(i + 1, j + 1) * a) * b;
    d.fill(Math.round(k * 255), (y * n + x) * 4, (y * n + x) * 4 + 4);
  }
  const t = new THREE.DataTexture(d, n, n);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.magFilter = t.minFilter = THREE.LinearFilter;
  t.needsUpdate = true;
  return t;
}
/** list: [x, y, z, size]; y is the rim the fire stands in. */
function flames(list, { low = [0.95, 0.20, 0.02], high = [1.0, 0.72, 0.28], halo = [0.85, 0.34, 0.08] } = {}) {
  const pos = [], uv = [], foot = [], idx = [];
  list.forEach(([x, y, z, size = 1], k) => {
    for (const [u, v] of [[0, 0], [1, 0], [1, 1], [0, 1]]) { pos.push((u - 0.5) * size, (v * 1.4 - 0.31) * size, 0); uv.push(u, v); foot.push(x, y, z); }
    idx.push(k * 4, k * 4 + 1, k * 4 + 2, k * 4, k * 4 + 2, k * 4 + 3);
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute('foot', new THREE.Float32BufferAttribute(foot, 3));
  g.setIndex(idx);
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ ...FLAME, uniforms: { time: { value: 0 }, grain: { value: grainTexture() }, low: { value: new THREE.Vector3(...low) }, high: { value: new THREE.Vector3(...high) }, haze: { value: new THREE.Vector3(...halo) } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  m.frustumCulled = false;
  return m;
}

/** The round stone the gods stand on to be chosen. */
export function createDais({ stone = '#a49a8a', band = '#1b1f33', line = '#c79a45', motif = 'key', side = 0x8f867a } = {}) {
  const N = 1024, cv = document.createElement('canvas');
  cv.width = cv.height = N;
  const g = cv.getContext('2d'), C = N / 2;
  g.fillStyle = stone;
  g.fillRect(0, 0, N, N);
  for (let i = 0; i < 260; i++) { g.fillStyle = `rgba(${noise(i) > 0.5 ? '210,200,184' : '96,86,80'},0.07)`; g.beginPath(); g.ellipse(noise(i + 1) * N, noise(i + 2) * N, 20 + noise(i + 3) * 120, 10 + noise(i + 4) * 60, noise(i + 5) * 3, 0, 7); g.fill(); }
  g.fillStyle = 'rgba(30,24,34,0.28)';
  g.fillRect(0, 0, N, N);
  const ring = (r, w, color) => { g.strokeStyle = color; g.lineWidth = w; g.beginPath(); g.arc(C, C, r * C, 0, 7); g.stroke(); };
  ring(0.83, 92, band);
  ring(0.925, 9, line); ring(0.735, 9, line);
  // Round the rim: a meander, a knot or cloud scrolls.
  const keys = motif === 'key' ? 26 : 18, da = (Math.PI * 2) / keys;
  g.strokeStyle = line; g.lineWidth = 11; g.lineJoin = 'miter'; g.lineCap = 'round';
  const path = (pts) => { g.beginPath(); pts.forEach(([x, y], i) => g[i ? 'lineTo' : 'moveTo'](x, y)); g.stroke(); };
  for (let k = 0; k < keys; k++) {
    const p = (u, v) => { const a = da * (k + u), r = (0.775 + 0.11 * v) * C; return [C + Math.cos(a) * r, C + Math.sin(a) * r]; };
    if (motif === 'key') {
      g.lineCap = 'butt';
      path([[0, 0], [0.16, 0], [0.16, 1], [0.84, 1], [0.84, 0.28], [0.48, 0.28], [0.48, 0.62]].map(([u, v]) => p(u, v)));
      path([0.16, 0.3, 0.45, 0.6, 0.75, 0.9, 1.01].map((u) => p(u, 0)));
    } else if (motif === 'knot') {
      // Two ribbons that pass over and under each other.
      for (const o of [0, 1]) for (const half of [0, 0.5]) {
        const over = (half === 0) === (o === 0);
        const pts = Array.from({ length: 13 }, (_, i) => { const u = half + (i / 12) * 0.5; return p(u, 0.5 + 0.48 * Math.sin(u * Math.PI * 2 + o * Math.PI)); });
        if (over) { g.strokeStyle = band; g.lineWidth = 26; path(pts.slice(3, 10)); }
        g.strokeStyle = line; g.lineWidth = 13; path(pts);
      }
    } else if (motif === 'shell') {
      for (const o of [-0.28, 0.28]) {
        const b = da * (k + 0.5 + o), px = C + Math.cos(b) * 0.83 * C, py = C + Math.sin(b) * 0.83 * C;
        g.fillStyle = line; g.beginPath(); g.ellipse(px, py, 34, 22, b, 0, 7); g.fill();
        g.strokeStyle = band; g.lineWidth = 6; g.beginPath(); g.moveTo(px - Math.cos(b) * 24, py - Math.sin(b) * 24); g.lineTo(px + Math.cos(b) * 24, py + Math.sin(b) * 24); g.stroke(); g.strokeStyle = line;
      }
    } else if (motif === 'lotus') {
      // A lotus flower in each space: three pointed petals over a stem.
      const b = da * (k + 0.5), ux = Math.cos(b), uy = Math.sin(b), cx = C + ux * 0.83 * C, cy = C + uy * 0.83 * C;
      g.save(); g.translate(cx, cy); g.rotate(b + Math.PI / 2); g.fillStyle = line;
      for (const [a, s] of [[0, 1], [-0.6, 0.8], [0.6, 0.8]]) { g.save(); g.rotate(a); g.beginPath(); g.moveTo(0, 8); g.quadraticCurveTo(-16 * s, -10 * s, 0, -36 * s); g.quadraticCurveTo(16 * s, -10 * s, 0, 8); g.fill(); g.restore(); }
      g.fillRect(-3, 8, 6, 26); g.restore();
    } else {
      path(Array.from({ length: 26 }, (_, i) => { const t = i / 25, w = 0.5 - 0.42 * t, q = -0.6 + t * 8.6; return p(0.5 + Math.cos(q) * w * 0.85, 0.5 + Math.sin(q) * w * 1.05); }));
      path([p(0.9, 0.2), p(1.05, 0.12), p(1.14, 0.3)]);
    }
  }
  // A sunburst at the heart.
  g.fillStyle = line; g.globalAlpha = 0.85;
  for (let k = 0; k < 24; k++) { g.save(); g.translate(C, C); g.rotate((k / 24) * Math.PI * 2); g.beginPath(); g.moveTo(-13, -0.2 * C); g.lineTo(0, -(k % 2 ? 0.48 : 0.64) * C); g.lineTo(13, -0.2 * C); g.fill(); g.restore(); }
  g.globalAlpha = 1;
  ring(0.19, 10, line);
  for (let i = 0; i < 2600; i++) { g.fillStyle = `rgba(${noise(i) > 0.5 ? '230,220,200' : '20,16,18'},0.10)`; g.fillRect(noise(i + 3) * N, noise(i + 8) * N, 1 + noise(i + 2) * 5, 1 + noise(i + 6) * 3); }
  const top = new THREE.CanvasTexture(cv);
  top.colorSpace = THREE.SRGBColorSpace;
  top.anisotropy = 4;
  const root = new THREE.Group();
  const disc = new THREE.Mesh(new THREE.CircleGeometry(1.2, 64), new THREE.MeshLambertMaterial({ map: top, color: 0xd8d0c4 }));
  disc.rotation.x = -Math.PI / 2;
  disc.position.y = 0.11;
  const wall = new THREE.Mesh(lathe([[1.3, 0], [1.3, 0.045], [1.24, 0.06], [1.24, 0.1], [1.2, 0.11]], 64), new THREE.MeshLambertMaterial({ color: side }));
  disc.receiveShadow = wall.receiveShadow = true;
  root.add(disc, wall);
  return root;
}

/**
 * Small things adrift in the air: snow, petals, sparks.
 * o: { count, colors, size, fall, drift, sway, box: [w, h, d], spin }
 */
function drifting({ count = 60, color = [1, 1, 1], color2 = color, size = 0.03, fall = 0.5, drift = 0.2, sway = 0.3, box = [12, 4.6, 5], z = -0.6, petal = false, glow = false }) {
  const seed = new Float32Array(count * 4).map(() => Math.random());
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(count * 3), 3));
  g.setAttribute('seed', new THREE.BufferAttribute(seed, 4));
  const m = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: glow ? THREE.AdditiveBlending : THREE.NormalBlending,
    uniforms: { time: { value: 0 }, view: { value: 500 }, at: { value: 0 }, a: { value: new THREE.Vector3(...color) }, b: { value: new THREE.Vector3(...color2) } },
    vertexShader: `
      attribute vec4 seed; varying vec3 vC; varying vec2 vT; varying float vK; uniform float time, view, at; uniform vec3 a, b;
      void main() {
        float sp = 0.6 + 0.8 * seed.w;
        vec3 p = vec3(seed.x * ${box[0].toFixed(1)} + time * ${drift.toFixed(3)} * sp, -time * ${fall.toFixed(3)} * sp + seed.y * ${box[1].toFixed(1)}, seed.z * ${box[2].toFixed(1)});
        p.x += sin(time * (0.7 + seed.w) + seed.y * 30.0) * ${sway.toFixed(2)};
        p.x = mod(p.x - at, ${box[0].toFixed(1)}) - ${(box[0] / 2).toFixed(2)} + at;   // the box follows the view
        p.y = mod(p.y, ${box[1].toFixed(1)});
        p.z += ${(z - box[2] / 2).toFixed(2)};
        vC = mix(a, b, seed.w); vK = cos(time * (1.5 + 3.0 * seed.x) + seed.z * 20.0);
        float an = time * (0.6 + seed.y) + seed.x * 6.28; vT = vec2(cos(an), sin(an));
        vec4 mv = viewMatrix * vec4(p, 1.0);
        gl_Position = projectionMatrix * mv;
        gl_PointSize = view * ${size.toFixed(4)} * (0.55 + 0.9 * seed.y) * projectionMatrix[1][1] / -mv.z;
      }`,
    fragmentShader: `
      varying vec3 vC; varying vec2 vT; varying float vK;
      void main() {
        vec2 q = gl_PointCoord - 0.5; q = vec2(q.x * vT.x - q.y * vT.y, q.x * vT.y + q.y * vT.x) * 2.0;
        ${petal ? 'q.y *= 1.5; q.x /= 0.35 + 0.65 * abs(vK); float d = length(q) + 0.35 * max(0.0, 0.25 - abs(q.x)) * step(0.0, q.y) * q.y * 4.0; float k = 1.0 - smoothstep(0.82, 0.98, d);' : 'float k = smoothstep(1.0, 0.15, length(q));'}
        if (k < 0.03) discard;
        gl_FragColor = vec4(vC * ${petal ? '(0.75 + 0.25 * vK)' : '1.0'}, k * ${petal ? '0.95' : '0.85'});
      }`,
  });
  const p = new THREE.Points(g, m), buf = new THREE.Vector2();
  p.frustumCulled = false;
  p.onBeforeRender = (r, sc, cam) => { m.uniforms.view.value = r.getDrawingBufferSize(buf).y / 2; m.uniforms.at.value = cam.position.x; };
  return p;
}

const col = (v) => new THREE.Color(v);
/** What an arena is built with. */
const KIT = { THREE, V, noise, smooth, at, lathe, shaft, builder, baked, stoneFloor, flames, drifting, canvas, cloth };

function canvas(w, h, paint, srgb = true) {
  const el = document.createElement('canvas');
  el.width = w; el.height = h;
  paint(el.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(el);
  t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  return t;
}

/** Cloths that hang and stir. spots: [x, y, z]; the map is drawn as it should look. */
function cloth(map, w, h, spots, shape = null) {
  const geo = new THREE.PlaneGeometry(w, h, 24, 12);
  geo.translate(0, -h / 2, 0);
  if (shape) { const G = geo.attributes.position; for (let i = 0; i < G.count; i++) { const y = shape(G.getX(i), G.getY(i)); if (y !== undefined) G.setY(i, y); } }
  const time = { value: 0 };
  const material = new THREE.ShaderMaterial({
    side: THREE.DoubleSide, uniforms: { map: { value: map }, time },
    vertexShader: `
      uniform float time; varying float vFold; varying vec2 vUv;
      void main() {
        vUv = uv; vec3 p = position; float fall = -p.y / ${h.toFixed(2)}, where = modelMatrix[3].x;
        float w = sin(p.x * 5.2 + time * 1.5 + where) * 0.5 + sin(p.x * 2.4 - p.y * 1.7 + time * 2.1 + where * 2.0) * 0.5;
        p.z += w * (0.05 + 0.13 * fall); p.x += sin(time * 0.9 + where) * 0.07 * fall * fall;
        vFold = 0.72 + 0.3 * cos(position.x * 5.2 + time * 1.5 + where) * (0.35 + fall);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
      }`,
    fragmentShader: 'uniform sampler2D map; varying float vFold; varying vec2 vUv; void main() { gl_FragColor = vec4(texture2D(map, vUv).rgb * vFold, 1.0); }',
  });
  const root = new THREE.Group();
  for (const [x, y, z] of spots) { const m = new THREE.Mesh(geo, material); m.position.set(x, y, z); root.add(m); }
  return { root, time };
}

/**
 * Builds one arena (see arenas.js) and returns { root, ready, light, update, dispose }.
 * Nothing in it moves but fire, cloth and what drifts, so its light is baked.
 */
export function buildArena(spec) {
  const root = new THREE.Group(), loader = new THREE.TextureLoader(), waits = [], textures = [];
  const load = (name, { repeat = true, fine = false } = {}) => {
    let done;
    waits.push(new Promise((r) => { done = r; }));
    const t = loader.load(`assets/${name}.webp`, () => done(), undefined, () => done());
    t.colorSpace = repeat ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.anisotropy = fine ? 4 : 2;
    if (repeat) t.minFilter = THREE.LinearMipmapNearestFilter;
    else { t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; }
    textures.push(t);
    return t;
  };
  /** A photographed material from Poly Haven (assets/pbr): colour, relief, and roughness with shade. */
  const sets = new Map();
  const pbr = (name) => {
    if (sets.has(name)) return sets.get(name);
    const one = (kind, srgb) => {
      let done;
      waits.push(new Promise((r) => { done = r; }));
      const t = loader.load(`assets/pbr/${name}-${kind}.webp`, () => done(), undefined, () => done());
      t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
      t.wrapS = t.wrapT = THREE.RepeatWrapping;
      t.anisotropy = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent) ? 2 : 8;
      textures.push(t);
      return t;
    };
    const set = { diff: one('diff', true), nor: one('nor'), arm: one('arm'), mean: { value: 0.42 } };
    // How bright the photo is on the whole, so it can wear a painted pattern without darkening it.
    set.diff.onUpdate = () => {
      const im = set.diff.image, c = document.createElement('canvas');
      c.width = c.height = 8;
      const g = c.getContext('2d');
      g.drawImage(im, 0, 0, 8, 8);
      const d = g.getImageData(0, 0, 8, 8).data;
      let sum = 0;
      for (let i = 0; i < d.length; i += 4) sum += d[i] + d[i + 1] + d[i + 2];
      set.mean.value = Math.max(0.1, sum / (3 * 64 * 255));
      set.diff.onUpdate = null;
    };
    sets.set(name, set);
    return set;
  };
  const l = spec.light;
  L = { sunDir: V(...(l.sunDir ?? [-0.19, 0.69, 0.7])).normalize(), backDir: V(...l.backDir).normalize(), sun: col(l.sun), back: col(l.back), sky: col(l.sky), ground: col(l.ground), fire: col(l.fire ?? 0xff8a32), fires: spec.fires ?? [], gain: l.scenery ?? 0.72 };
  const backdrop = load(spec.backdrop, { repeat: false });
  const sky = new THREE.Mesh(new THREE.PlaneGeometry(56, 21), new THREE.ShaderMaterial({
    uniforms: { map: { value: backdrop } }, depthWrite: false, // the picture is already graded: straight to the screen
    vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: 'uniform sampler2D map; varying vec2 vUv; void main() { gl_FragColor = vec4(texture2D(map, vUv).rgb, 1.0); }',
  }));
  sky.position.set(0, 6.5, -34);
  sky.name = 'sky';
  const floor = stoneFloor(spec.floor(load, pbr));
  floor.root.name = 'floor';
  const made = spec.build({ ...KIT, pbr }, load); // { solid: [...], air: [...], clocks: [{ value }] }
  // Front to back, after the fighters: what is hidden is never painted.
  [...made.solid.slice(0, 1), floor.root, ...made.solid.slice(1), sky].forEach((o, i) => o.traverse((m) => { m.renderOrder = 0.1 + i * 0.05; }));
  root.add(floor.root, ...made.solid, sky, ...(made.air ?? []));
  let time = 0;
  const clocks = [...(made.clocks ?? [])];
  for (const o of made.air ?? []) if (o.material?.uniforms?.time) clocks.push(o.material.uniforms.time);
  return {
    root, light: l, backdrop,
    ready: Promise.all(waits),
    update(dt, flash) {
      time += dt;
      for (const k of clocks) k.value = time;
      for (const m of floor.mats) { const u = m.uniforms ?? m.userData.uniforms; u.flash.value = flash * 0.5; u.time.value = time; }
    },
    dispose() {
      root.traverse((o) => { o.geometry?.dispose(); o.material?.dispose?.(); });
      for (const t of textures) t.dispose();
      root.removeFromParent();
    },
  };
}
