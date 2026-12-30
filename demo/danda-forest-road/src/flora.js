import {light, limits} from './quality.js'
import * as THREE from 'three';

// One metre model height. Instance transforms carry each plant's actual height,
// girth, azimuth and colour, so the same plant survives recentering and LOD changes.
const { sin, cos, PI } = Math;
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const along = (a, len = 1, y = 0) => V(cos(a) * len, y, sin(a) * len);
const up = V(0, 1, 0);
const frac = x => x - Math.floor(x);
const variation = seed => (lo = 0, hi = 1) => {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
  return lo + (hi - lo) * seed / 4294967296;
};

// Atlas in image order. Each root is the attachment point of a rendered branch.
const anchor = [.421, .533, .428, .566, .448, .498, .511, .498, .528, .493, .490, .529,
  .463, .521, .619, .349, .629, .557, .468, .546];
class PlantMesh {
  p = [];
  n = [];
  c = [];
  t = [];
  indices = [];

  vertex(p, n, color, u, v) {
    this.p.push(p.x, p.y, p.z);
    this.n.push(n.x, n.y, n.z);
    this.c.push(color, color, color);
    this.t.push(u, v);
  }

  // A tapered stem with its own bark UVs and smooth radial normals.
  stem(a, b, r0, r1, sides, shade = 1, v = 0) {
    const axis = b.clone().sub(a);
    const length = axis.length();
    axis.normalize();
    const left = V().crossVectors(axis, Math.abs(axis.z) < .85 ? V(0, 0, 1) : up).normalize();
    const right = V().crossVectors(axis, left);
    for (let i = 0; i <= sides; i++) {
      const f = i / sides;
      const normal = left.clone().multiplyScalar(cos(2 * PI * f)).addScaledVector(right, sin(2 * PI * f));
      const at = this.p.length / 3;
      this.vertex(a.clone().addScaledVector(normal, r0), normal, shade, f, v);
      this.vertex(b.clone().addScaledVector(normal, r1), normal, shade, f, v + 6 * length);
      if (i) this.indices.push(at - 2, at, at - 1, at - 1, at, at + 1);
    }
  }

  spray(tile, a, b, side, shade, tip, normal, mirror = false) {
    const uvWidth = tile >= 12 ? .125 : .25;
    const u = tile >= 12 ? (tile - 12) * uvWidth : (tile % 4) * uvWidth;
    const v = tile >= 12 ? 0 : .75 - Math.floor(tile / 4) * .25;
    const at = this.p.length / 3;
    const foot = a.clone().lerp(b, -.025);
    for (const top of [false, true]) {
      for (const f of [0, 1]) {
        const width = (f - anchor[tile]) * (mirror ? -1 : 1);
        const pos = (top ? b : foot).clone().addScaledVector(side, width);
        this.vertex(pos, normal, top ? tip : shade, u + uvWidth * (.01 + .98 * f), v + (top ? .2475 : .0025));
      }
    }
    this.indices.push(at, at + 1, at + 2, at + 2, at + 1, at + 3);
  }

  geometry() {
    const result = new THREE.BufferGeometry();
    result.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
    result.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3));
    result.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3));
    result.setAttribute('uv', new THREE.Float32BufferAttribute(this.t, 2));
    result.setIndex(this.indices);
    result.computeBoundingSphere();
    return result;
  }
}

// Layered evergreen canopies, secondary woodland and bamboo. Height, lateral
// spread and branching density vary across the valley's ecological patches.
const crowns = [
  // lowest limb, canopy radius / height, trunk radius / height, branch count
  [.31, .279, .016, 39], [.12, .266, .01, 36], [.25, .217, .013, 49],
  [.20, .389, .021, 31], [.45, .335, .014, 30], [.17, .191, .012, 53],
  [.13, .413, .019, 32], [.25, .435, .021, 33]
];

function bamboo(foliage, bark, near) {
  const r = variation(78411);
  for (let i = 0; i < (near ? 8 : 4); i++) {
    const a = i * 2.4;
    const len = r(.59, 1.04);
    const bend = r(.055, .246);
    const trunk = t => along(a, .038 + bend * (t * .37 + .63 * t ** 3), t * len);
    const radius = r(.0033, .0063);
    const steps = near ? 10 : 3;
    for (let j = 0; j < steps; j++) {
      const t = j / steps;
      const start = trunk(j ? t : -.125);
      const end = trunk((j + 1) / steps);
      const span = radius * (1 - t * .72);
      bark.stem(start, end, span, span * .89, near ? 5 : 3, 1.64);
      if (near && j && j < 6)
        bark.stem(start, start.clone().lerp(end, .045), span * 1.27, span * 1.16, 4, 2.74);
    }
    const leaves = variation(9407 + i);
    for (let j = 0; j < (near ? 16 : 9); j++) {
      const t = leaves(.37, .958), yaw = a + j * 2.4;
      const spread = leaves(.067, .177) * (near ? 1 : 1.38);
      const origin = trunk(t);
      const tip = origin.clone().add(along(yaw, spread, spread * leaves(-.25, .93)));
      const side = along(yaw + PI / 2, spread * .71, spread * leaves(-.88, .88));
      foliage.spray(4, origin, tip, side, .57, leaves(1, 1.58), along(yaw, .61, .85).normalize());
    }
  }
  for (let i = 0; i < bark.c.length; i += 3) {
    bark.c[i] *= .73;
    bark.c[i + 1] *= 1.46;
    bark.c[i + 2] *= .66;
  }
  return [foliage.geometry(), bark.geometry()];
}

function treeModel(index, level) {
  const foliage = new PlantMesh(), bark = new PlantMesh();
  const [base, width, girth, branches] = crowns[index];
  const fir = index === 2 || index === 5;
  const needle = fir || index === 0;
  if (level === 2 && needle) {
    const tile = index === 2 ? 13 : 12 + index;
    for (let a = 0; a < 2; a++)
      foliage.spray(tile, V(0, -.043), V(0, 1.015), along(a * PI / 2, width * 2.12), .46, .91, up, !!a);
    return [foliage.geometry()];
  }
  if (level === 2) {
    // Rounded overlapping broadleaf silhouettes, including the lower canopy.
    for (let a = 0; a < 3; a++) {
      const root = along(a * 2.4, .025, -.05);
      const top = along(a * 2.4, width * .32, 1.04 - a * .056);
      foliage.spray(4 + index % 2, root, top, along(a * 2.4 + PI / 2, width * 2.27), .36, 1.06, up, !!a);
    }
    return [foliage.geometry()];
  }
  const near = level === 0;
  const r = variation(54319 + index * 2293);
  if (index === 1) return bamboo(foliage, bark, near);
  const lean = [.077, -.027, .017, -.166, .091, -.024, -.082, .137][index];
  const bend = fir ? r(.003, .012) : r(.018, .053);
  const trunk = h => V(h * lean + bend * sin(h * 5.2), h, h * bend * sin(h * 8));
  const radius = h => girth * Math.pow(1 - h, .73) * (1 + .54 * Math.max(0, 1 - h * 12));
  const levels = near ? [-.10, 0, .073, .2, .34, .46, .61, .77, .91, .988] : [-.1, .28, .57, .79, .96];
  for (let i = 1; i < levels.length; i++) {
    const l = levels[i - 1], h = levels[i];
    bark.stem(trunk(l), trunk(h), radius(Math.max(l, 0)), radius(h), near ? 9 : 5, .8 + .42 * h, l * 6);
  }
  if (near) {
    const root = variation(index + 761);
    for (let i = 0; i < 6; i++) {
      const a = i * 2.4;
      const toe = along(a, root(.043, .09), -.037);
      bark.stem(trunk(root(.035, .072)), toe, girth * root(.47, 1.04), girth * .11, 4, .84);
    }
  }
  const wind = r(0, 6.28), angleOffset = r(0, 6);
  for (let j = 0; j < branches; j++) {
    const t = (j + .44) / branches;
    const h = base + (.932 - base) * (t + r(-.026, .026));
    const a = angleOffset + j * 2.39996 + r(-.46, .46);
    const crescent = 1 + .18 * cos(wind - a);
    const taper = fir ? 1 - .87 * t : Math.pow(Math.max(0, sin(PI * (.213 + .775 * t))), .36) * (1 - .23 * t);
    const len = width * taper * r(.68, 1.17) * crescent;
    const rise = fir ? r(-.29, .021) + .65 * t : (needle ? r(-.037, .54) : r(.34, 1.24)) + .55 * t;
    const lift = Math.min((.99 - h) * r(.69, .96), Math.max(-.042, len * rise));
    const p = trunk(h);
    const end = p.clone().add(along(a, len, lift));
    const elbow = p.clone().lerp(end, .42)
      .addScaledVector(up, len * r(-.104, .081))
      .addScaledVector(along(a + PI / 2), r(-.118, .118) * len);
    const n = along(a, .72, .74 + t * .32).normalize();
    const brightness = r(.76, 1.24) * (.79 + h * .32);
    const radius = Math.max(.00118, len * (needle ? .019 : .031));
    const twig = variation(index * 3193 + j * 179);
    const tex = () => needle ? Math.floor(twig(0, 3)) : 4 + ((index + (twig() < .18 ? 1 : 0)) % 2);
    const size = len * (near ? .73 : .94);
    if (near) {
      bark.stem(p, elbow, radius, radius * .63, 3, .87);
      if (!fir) bark.stem(elbow, elbow.clone().lerp(end, .64), radius * .68, .00075, 3, .85);
      const fanCount = fir ? 5 : 7;
      for (let k = 0; k < fanCount; k++) {
        const f = .07 + .79 * k / fanCount;
        const loc = elbow.clone().lerp(end, f);
        const yaw = a + (k % 2 ? 1 : -1) * twig(.41, 1.23);
        const span = len * twig(.241, .516) * (1.28 - .52 * f);
        const rise = fir ? twig(-.46, .31) : twig(.061, .89);
        const tip = loc.clone().add(along(yaw, span, span * rise));
        const side = along(yaw + PI / 2, span * twig(.56, 1.22), span * twig(-.85, .85));
        foliage.spray(tex(), loc, tip, side, brightness * .4, brightness * twig(.83, 1.17), n, !!(k % 2));
      }
    }
    // The lower tier keeps the silhouette and the roots of all major limbs.
    // Each fan has one edge-on layer and a second tilted, nearly horizontal one.
    const attach = near ? elbow : p;
    const spread = along(a + PI / 2, size, size * twig(-.54, .46));
    foliage.spray(tex(), attach, end, spread, brightness * .42, brightness, n, twig() < .5);
    if (near || j % 3 === 0)
      foliage.spray(tex(), attach, end, along(a + PI / 2, size * .21, size * .83),
        brightness * .45, brightness * .95, n, twig() < .5);
  }
  for (let i = 0; i < 6; i++) {
    const a = 2.4 * i;
    const len = (fir ? .075 : needle ? .125 : .19) * r(.49, 1.17);
    foliage.spray(needle ? i % 3 : 4 + index % 2, trunk(.836),
      trunk(r(.914, 1.02)).add(along(a, len * .7)), along(a + PI / 2, len * 1.3), .61, 1.09, up);
  }
  // Broken lower branches beneath the living crown.
  for (let j = 0; j < (near ? 14 : 4); j++) {
    const h = r(.09, base + .12), a = j * 2.4 + r(-.3, .3);
    const p = trunk(h), q = p.clone().add(along(a, r(.033, .138), r(-.044, .061)));
    if (near && j % 3) bark.stem(p, q, r(.0016, .0037), .00051, 3, .81);
    foliage.spray(3, p, q, along(a + PI / 2, .071, .041), .53, .91, up, !!(j % 2));
  }
  return [foliage.geometry(), bark.geometry()];
}

function windfall(snag) {
  const mesh = new PlantMesh();
  const r = variation(snag ? 939 : 3557);
  const point = t => V(.029 * sin(t * 6.1), t, .017 * sin(t * 8));
  const radius = t => .035 * (1 - t * (snag ? .91 : .57));
  for (let i = 0; i < 6; i++) {
    const a = i / 6, b = a + 1 / 6;
    mesh.stem(point(a), point(b), radius(a), radius(b), 8, r(.93, 1.28), a * 6);
  }
  for (const t of [0, 1]) {
    mesh.stem(point(t), point(t).addScaledVector(up, t ? .009 : -.011), radius(t), 0, 8, 1.9);
  }
  for (let j = 0; j < 12; j++) {
    const pos = r(.13, .95), a = j * 2.401;
    const start = point(pos);
    const mid = start.clone().add(along(a, r(.037, .12), r(-.041, .041)));
    const end = mid.clone().add(along(a + .33, r(.02, .126), r(.006, .093)));
    mesh.stem(start, mid, r(.005, .012), .0042, 4, 1.23);
    mesh.stem(mid, end, .0045, .00045, 3, 1.56);
    if (j % 2) {
      mesh.stem(mid, mid.clone().add(along(a - .73, .043, .045)), .0032, .00054, 3, .93);
    }
  }
  return mesh.geometry();
}

function understory(tile, grass, far = false) {
  const model = new PlantMesh();
  const r = variation(tile * 8534 + 823);
  if (tile === 3 && !grass && !far) {
    // Radiating fern fronds. Three sections describe each frond's arc,
    // including the overhanging tips of the older outer fronds.
    for (let i = 0; i < 12; i++) {
      const a = i * 2.39996 + r(-.27, .27);
      const radius = .25 + .95 * i / 12;
      const length = r(.79, 1.19);
      const base = along(a, r(.03, .17), -.17);
      const shade = r(.73, 1.18);
      const tilt = r(-.21, .21);
      const offset = model.p.length / 3;
      for (let j = 0; j <= 3; j++) {
        const t = j / 3;
        const turn = a + tilt * t;
        const centre = base.clone().add(along(turn, radius * length * t ** 1.35,
          length * (1.47 * t - (.32 + .82 * radius) * t * t)));
        const w = along(turn + PI / 2, length * .24, tilt * .75);
        const normal = along(turn, 1 - t * radius * 1.21, .61 + .56 * t).normalize();
        for (const k of [-1, 1]) {
          model.vertex(centre.clone().addScaledVector(w, k), normal,
            (.37 + .95 * t) * shade, .625 + k * .122, .5025 + t * .245);
        }
        const at = offset + j * 2;
        if (j) model.indices.push(at - 2, at, at - 1, at - 1, at, at + 1);
      }
    }
    return model.geometry();
  }
  if (grass) {
    // Overlap the litter with soft masses of bent blades, rather than isolated
    // upright spikes. The slope correction is applied by the instance matrix.
    const blades = tile === 7 || tile === 9 || tile === 11 ? 2 : 3;
    for (let i = 0; i < blades; i++) {
      const a = i * PI / blades + r(-.37, .37);
      const foot = along(a, r(.021, .31), -.135);
      const tip = along(a, r(.18, .68), r(.72, 1.14));
      model.spray(tile, foot, tip, along(a + PI / 2, r(1.85, 3.13), r(-.29, .27)),
        .38, r(.79, 1.19), along(a, .46, .86).normalize(), i === 1);
    }
    return model.geometry();
  }
  // Evergreen mats, shrubs, narrow bamboo leaves, ferns and saplings.
  const shape = [
    [.37, 1.23, 5], [.88, .94, 5], [1.28, .78, 4], [.62, 1.16, 4],
    [.55, 1.31, 4], [.84, .85, 3], [1.32, .66, 4]
  ][tile];
  const [height, width, id] = shape;
  const count = far ? 4 : [13, 17, 14, 5, 16, 11, 15][tile];
  for (let i = 0; i < count; i++) {
    const a = i * 2.401 + r(-.68, .68);
    const ring = (i + r(.014, .986)) / count;
    const radius = Math.sqrt(ring) * width * r(.67, 1.18);
    const top = height * (tile === 6 ? 1 - ring * .82 : 1 - ring * ring * .71);
    const normal = along(a, ring, .89).normalize();
    const start = along(a, radius * .24, -.19);
    const tip = along(a, radius, top * r(.77, 1.32));
    const span = far ? 1.5 : r(.61, 1.16);
    const layer = id;
    const side = along(a + PI / 2, span, r(-.51, .57));
    model.spray(layer, start, tip, side, .36, r(.78, 1.17), normal, r() < .5);
    // Break up the lower contour with individual buds and lateral shoots.
    if (!far && i % 3 === 1 && tile !== 5) {
      const base = start.clone().lerp(tip, .4);
      const shoot = tip.clone().addScaledVector(side, r(-.33, .26)).addScaledVector(up, .19);
      model.spray(layer, base, shoot, side.multiplyScalar(.61), .41, 1.15, normal);
    }
  }
  return model.geometry();
}
// Dynamic canopy density around the rider. Grid centres are snapped to ground
// coordinates so contact occlusion remains stable when streamed cells change.
function canopyDensity() {
  const scale = light?2:4, n = 192*scale;
  const density = new Uint8Array(n * n);
  const shade = new THREE.DataTexture(density, n, n, THREE.RedFormat);
  shade.minFilter = shade.magFilter = THREE.LinearFilter;
  const shadeCoords = new THREE.Vector3(0, 0, n / scale);
  function stamp(x, z, radius, value) {
    const r = radius * scale;
    const u = (x - shadeCoords.x) * scale - .5;
    const v = (z - shadeCoords.y) * scale - .5;
    const xmin = Math.max(0, Math.ceil(u - r)), xmax = Math.min(n - 1, Math.floor(u + r));
    const ymin = Math.max(0, Math.ceil(v - r)), ymax = Math.min(n - 1, Math.floor(v + r));
    const inv = 1 / (r * r);
    for (let j = ymin; j <= ymax; j++) {
      const k = 1 - (j - v) ** 2 * inv;
      for (let i = xmin; i <= xmax; i++) {
        const d = k - (i - u) ** 2 * inv;
        const id = i + n * j;
        if (d > 0) density[id] = Math.max(70, density[id] * (1 - value * d * d));
      }
    }
  }
  function update(x, z, trees, shrubs, grasses) {
    shadeCoords.x = Math.round(x) - n * .5 / scale;
    shadeCoords.y = Math.round(z) - n * .5 / scale;
    density.fill(255);
    for (const p of trees) {
      if (Math.abs(p.x - x) > 108 || Math.abs(p.z - z) > 108) continue;
      if (!p.snag) stamp(p.x, p.z, 1.9 + .31 * p.h, .29);
      stamp(p.x, p.z, .61 + .051 * p.h, .5);
    }
    for (const p of shrubs) {
      if (p.fallen) {
        for (let i = 0; i <= 8; i++)
          stamp(p.x + p.dx * i / 8, p.z + p.dz * i / 8, .27 + p.h * .071, .39);
      } else stamp(p.x, p.z, .27 + 1.18 * p.h, p.type === 5 ? .19 : .52);
    }
    for (const p of grasses) stamp(p.x, p.z, .14 + p.h, .14);
    shade.needsUpdate = true;
  }
  return { update, shade, shadeCoords };
}

// Alpha-to-coverage resolves the thin leaves against the overcast
// sky. Correcting the premultiplied mip samples keeps the tiny tips visible.
function leafMaterial(map, canopy, air, msaa) {
  const mat = new THREE.MeshLambertMaterial({
    map, side: THREE.DoubleSide, vertexColors: true, alphaTest: .22, alphaToCoverage: msaa
  });
  mat.onBeforeCompile = shader => {
    shader.uniforms.woods = { value: canopy.shade };
    shader.uniforms.woodsCoords = { value: canopy.shadeCoords };
    shader.uniforms.wind = { value: air };
    shader.vertexShader = `
      uniform sampler2D woods;
      uniform vec3 woodsCoords;
      uniform vec4 wind;
      varying float coverFactor;
    ` + shader.vertexShader.replace('#include <begin_vertex>', `
      #include <begin_vertex>
      vec2 origin=instanceMatrix[3].xz;
      vec2 fieldUV=(origin-woodsCoords.xy)/woodsCoords.z;
      float shade=texture2D(woods,fieldUV).r;
      float scaleY=length(instanceMatrix[1].xyz);
      float canopy=smoothstep(2.2,4.3,scaleY);
      float vignette=max(abs(fieldUV.x-.5),abs(fieldUV.y-.5));
      float ao=mix(shade,1.,smoothstep(.39,.5,vignette));
      // Stems at the base of a bush are less exposed to sky than outer shoots.
      float height=clamp(position.y,0.,1.);
      float under=mix(.56+.42*ao,.79+.24*ao,height);
      coverFactor=mix(under,.78+.29*height,canopy);

      // Sink the most distant ground cover before the next region streams in.
      float reach = uv.y > .25 && (uv.y < .5 || (uv.x > .75 && uv.y < .75)) ? 43. : 85.;
      float fade = smoothstep(reach*.73,reach,distance(origin,cameraPosition.xz));
      transformed.y -= (1.-canopy)*fade*(height+1.);

      // Distant gusts propagate across the hillside. Flex the tips above
      // their roots and limit sway where a trunk anchors the bough.
      float phase=dot(origin,wind.xy)*.43-wind.z;
      float gust=sin(phase)*.61+sin(1.7*phase+origin.y*.21)*.39;
      float flex=mix(.082,.006,canopy)*height*height;
      vec2 localWind = vec2(dot(normalize(instanceMatrix[0].xz),wind.xy),
        dot(normalize(instanceMatrix[2].xz),wind.xy));
      transformed.xz+=localWind*gust*flex*wind.w;
    `);
    shader.fragmentShader = 'varying float coverFactor;\n' + shader.fragmentShader
      .replace('#include <map_fragment>', `
        vec4 foliage = texture2D(map, vMapUv);
        vec3 surface=foliage.rgb/max(.16,pow(foliage.a,1.27));
        float luminance=dot(surface,vec3(.25,.65,.10));
        diffuseColor.rgb*=mix(surface,vec3(luminance),.115)*coverFactor;
        diffuseColor.a*=foliage.a;
      `)
      .replace('#include <alphatest_fragment>', `
        float edgeWidth = clamp(fwidth(diffuseColor.a)*.58,.055,.29);
        diffuseColor.a = smoothstep(.30-edgeWidth,.30+edgeWidth,diffuseColor.a);
        if(diffuseColor.a < ${msaa?'.02':'.48'}) discard;
      `)
      .replace('#include <normal_fragment_begin>', `
        #include <normal_fragment_begin>
        normal *= faceDirection;
      `)
      .replace('#include <opaque_fragment>', `
        // Soft transmission through needles, including backlit silhouettes.
        outgoingLight = outgoingLight*.76+diffuseColor.rgb*vec3(.262,.264,.25);
        #include <opaque_fragment>
      `);
  };
  return mat;
}

export async function createFlora(scene,msaa) {
  const loader = new THREE.TextureLoader();
  const [atlas, wood] = await Promise.all(['canopy.webp', 'bark.jpg'].map(file =>
    loader.loadAsync('./public/flora/' + file)));
  atlas.colorSpace = wood.colorSpace = THREE.SRGBColorSpace;
  wood.wrapS = wood.wrapT = THREE.RepeatWrapping;
  atlas.premultiplyAlpha = true;
  atlas.anisotropy = wood.anisotropy = light?2:4;
  const canopy = canopyDensity();
  const air = new THREE.Vector4(1, 0, 0, 0);
  const leaf = leafMaterial(atlas, canopy, air, msaa);
  const bark = new THREE.MeshLambertMaterial({ map: wood, vertexColors: true });
  bark.onBeforeCompile = shader => {
    shader.fragmentShader = shader.fragmentShader.replace('#include <opaque_fragment>', `
      outgoingLight += diffuseColor.rgb * vec3(.193,.205,.215);
      #include <opaque_fragment>
    `);
  };
  const batches = [];
  function batch(geometries, count, casts, name, woody = false) {
    const meshes = geometries.map((g, i) => {
      const mesh = new THREE.InstancedMesh(g, i || woody ? bark : leaf, count);
      mesh.name = name + (i ? ' · bark' : '');
      mesh.count = 0;
      mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      mesh.castShadow = casts;
      mesh.receiveShadow = true;
      scene.add(mesh);
      return mesh;
    });
    batches.push(meshes);
    return meshes;
  }

  const forest = [0, 1, 2].map(level => anchor.slice(12).map((_, i) =>
    batch(treeModel(i, level), [96, 256, 3000][level], !level, (i === 1 ? 'Bamboo ' : 'Evergreen ') + i + ' / LOD ' + level)));
  const snags = batch([windfall(true)], 96, true, 'Snags', true);
  const logs = batch([windfall(false)], 128, true, 'Fallen boughs', true);
  const bushes = [false, true].map(far => [0, 1, 2, 3, 4, 5, 6].map(i =>
    batch([understory(i, false, far)], far ? 1900 : 640, !light && !far, 'Scrub ' + i)));
  const field = [7, 8, 9, 10, 11].map(i => batch([understory(i, true)], 5000, false, 'Grass ' + i));
  const matrix = new THREE.Matrix4(), scale = new THREE.Vector3(), pigment = new THREE.Color();
  const orientation = new THREE.Quaternion(), axis = new THREE.Vector3();

  function place(meshes, plant, kind) {
    const { x, y, z, seed, h } = plant;
    const yaw = seed * 567.024;
    const girth = h * (kind ? .83 + .68 * frac(seed * 1479.1) : .81 + .38 * frac(seed * 1479.1));
    if (plant.fallen) {
      axis.set(plant.dx, plant.dy, plant.dz);
      const length = axis.length();
      orientation.setFromUnitVectors(up, axis.normalize());
      matrix.makeRotationFromQuaternion(orientation);
      matrix.scale(scale.set(girth, length, girth));
    } else {
      matrix.makeRotationY(yaw);
      const size = plant.snag ? girth * .53 : plant.hay ? girth * .43 : girth;
      matrix.scale(scale.set(size, h, size * (.8 + frac(seed * 312.42) * .4)));
      if (kind) {
        const m = matrix.elements, gx = plant.dx || 0, gz = plant.dz || 0;
        const followSlope = kind === 2 ? .94 : .63;
        m[1] = (gx * m[0] + gz * m[2]) * followSlope;
        m[9] = (gx * m[8] + gz * m[10]) * followSlope;
      }
    }
    matrix.setPosition(x, y, z);
    const variation = frac(seed * 282.303);
    const t = frac(seed * 473.273);
    pigment.setRGB(.67 + .38 * t, 1.06 + .13 * t, .95 - .31 * t);
    if (kind === 0 && [0, 2, 5].includes(plant.type))
      pigment.setRGB(.79 + .38 * t, 1.02 + .09 * t, 1.08 - .3 * t);
    if (plant.fallen || plant.snag) pigment.setRGB(1.71, 1.56, 1.41);
    if (kind === 2) {
      const health = plant.damp ?? .5;
      pigment.setRGB(1.03 - .55 * health, .97 + .23 * health, .68 - .16 * health);
    }
    pigment.multiplyScalar((.8 + .47 * variation) * (kind === 0 ? 1.31 : kind === 1 ? 1.53 : 1.72));

    for (const mesh of meshes) {
      // Expand only when a fresh area exceeds the current capacity.
      if (mesh.count === mesh.instanceMatrix.count) {
        const size = mesh.count * 2;
        const copy = new THREE.InstancedMesh(mesh.geometry, mesh.material, size);
        copy.name = mesh.name;
        copy.receiveShadow = mesh.receiveShadow;
        copy.castShadow = mesh.castShadow;
        copy.instanceMatrix.array.set(mesh.instanceMatrix.array);
        copy.setColorAt(0, pigment);
        copy.instanceColor.array.set(mesh.instanceColor.array);
        copy.count = mesh.count;
        meshes[meshes.indexOf(mesh)] = copy;
        scene.remove(mesh);
        mesh.dispose();
        scene.add(copy);
        copy.setMatrixAt(copy.count, matrix);
        copy.setColorAt(copy.count++, pigment);
      } else {
        mesh.setMatrixAt(mesh.count, matrix);
        mesh.setColorAt(mesh.count++, pigment);
      }
    }
  }

  function update(x, z, trees, shrubs, grasses) {
    canopy.update(x, z, trees, shrubs, grasses);
    for (const list of batches) for (const mesh of list) mesh.count = 0;
    // Keep the entire streamed belt when fog clears while parked. Its farthest
    // trees cost four to six triangles and skip the shadow-map pass.
    for (const tree of trees) {
      const range = (x - tree.x) ** 2 + (z - tree.z) ** 2;
      const distance = Math.sqrt(range) + 13 * frac(tree.seed * 179);
      const level = distance < limits.lod[0] ? 0 : distance < limits.lod[1] ? 1 : 2;
      if (tree.snag && level === 2) continue;
      place(tree.snag ? snags : forest[level][tree.type ?? 0], tree, 0);
    }
    for (const plant of shrubs) {
      const d = (plant.x - x) ** 2 + (plant.z - z) ** 2;
      const level = d < (light?27:41) ** 2 ? 0 : 1;
      if (plant.fallen && d > 51 ** 2) continue;
      place(plant.fallen ? logs : bushes[level][plant.type ?? 1], plant, 1);
    }
    for (const plant of grasses) {
      place(field[plant.type ?? 2], plant, 2);
    }
    for (const list of batches) for (const mesh of list) {
      mesh.visible = mesh.count > 0;
      if (!mesh.visible) continue;
      // A culled batch may miss several uploads before coming back on screen.
      mesh.instanceMatrix.clearUpdateRanges();
      mesh.instanceColor.clearUpdateRanges();
      mesh.instanceMatrix.addUpdateRange(0, mesh.count * 16);
      mesh.instanceMatrix.needsUpdate = true;
      mesh.instanceColor.addUpdateRange(0, mesh.count * 3);
      mesh.instanceColor.needsUpdate = true;
      mesh.computeBoundingSphere();
    }
  }
  function wind(seconds, speed = 2, heading = 32) {
    const a = heading * PI / 180;
    // Weather directions describe where the wind comes from.
    air.set(-sin(a), cos(a), seconds * 1.73, Math.min(1.75, speed * .21));
  }
  return { update, wind, shade: canopy.shade, shadeCoords: canopy.shadeCoords };
}
