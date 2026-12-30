// The finish on the picture, when High quality is on: shade where things meet
// (ambient occlusion read from the depth), a glow round fire, lava and
// lightning (bloom), haze with distance, and a last grade and vignette.
//
// The scene is drawn into a buffer exactly as it would be to the screen (tone
// mapped, sRGB), so every effect drawn with its own shader looks as it always
// has; the passes here work on that finished picture.
import * as THREE from 'three';

const quad = new THREE.PlaneGeometry(2, 2);
const VERT = 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';

function pass(fragmentShader, uniforms) {
  const scene = new THREE.Scene(), cam = new THREE.Camera();
  const material = new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader, uniforms, depthTest: false, depthWrite: false, toneMapped: false });
  const mesh = new THREE.Mesh(quad, material);
  mesh.frustumCulled = false;
  scene.add(mesh);
  return { material, u: material.uniforms, draw(renderer, target) { renderer.setRenderTarget(target); renderer.render(scene, cam); } };
}
const buffer = (opts = {}) => new THREE.WebGLRenderTarget(1, 1, { depthBuffer: false, type: THREE.HalfFloatType, ...opts });

// Linear distance from the depth buffer, in metres.
const DEPTH = `
  uniform sampler2D depth; uniform float near, far;
  float dist(vec2 uv) { float z = texture2D(depth, uv).r * 2.0 - 1.0; return 2.0 * near * far / (far + near - z * (far - near)); }`;

export function createPost(renderer) {
  // The scene, drawn as for the screen: the target passes as one of the
  // headset's, which three.js tone maps and encodes like the screen itself.
  const scene = new THREE.WebGLRenderTarget(1, 1, { samples: /Android|iPhone|iPad|iPod/i.test(navigator.userAgent) ? 0 : 2, type: THREE.UnsignedByteType, depthTexture: new THREE.DepthTexture(1, 1) });
  scene.texture.colorSpace = THREE.SRGBColorSpace;
  scene.texture.internalFormat = 'RGBA8'; // the values are already encoded: sample them as they are
  scene.isXRRenderTarget = true;
  const aoBuf = buffer(), aoBlur = buffer();
  const bright = buffer(), blurA = [buffer(), buffer()], blurB = [buffer(), buffer()];
  const px = new THREE.Vector2(), pxHalf = new THREE.Vector2();

  // Ambient occlusion at half size: points round each pixel that stand in
  // front of it, within reach, darken it.
  const ao = pass(`
    varying vec2 vUv; uniform vec2 texel; uniform float aspect, focal, radius; ${DEPTH}
    float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
    void main() {
      float d = dist(vUv);
      if (d > 40.0) { gl_FragColor = vec4(1.0); return; }
      float r = radius * focal / d, spin = hash(gl_FragCoord.xy) * 6.2831, shut = 0.0;
      for (int i = 0; i < 8; i++) {
        float k = (float(i) + 0.5) / 8.0, a = spin + float(i) * 2.3999;
        vec2 o = vec2(cos(a) / aspect, sin(a)) * r * sqrt(k);
        float s = dist(vUv + o), gap = d - s;
        shut += smoothstep(0.02, 0.12, gap) * (1.0 - smoothstep(radius * 1.2, radius * 3.0, gap));
      }
      gl_FragColor = vec4(vec3(1.0 - shut / 8.0), 1.0);
    }`, { depth: { value: null }, near: { value: 0.1 }, far: { value: 90 }, texel: { value: pxHalf }, aspect: { value: 1 }, focal: { value: 1 }, radius: { value: 0.42 } });
  // Blurred across, keeping edges where the depth jumps.
  const aoSmooth = pass(`
    varying vec2 vUv; uniform sampler2D ao; uniform vec2 texel; ${DEPTH}
    void main() {
      float d = dist(vUv), sum = 0.0, w = 0.0;
      for (int x = -1; x <= 1; x++) for (int y = -1; y <= 1; y++) {
        vec2 uv = vUv + vec2(float(x), float(y)) * texel * 2.5;
        float k = 1.0 / (1.0 + abs(dist(uv) - d) * 6.0);
        sum += texture2D(ao, uv).r * k; w += k;
      }
      gl_FragColor = vec4(vec3(sum / w), 1.0);
    }`, { ao: { value: aoBuf.texture }, depth: { value: null }, near: { value: 0.1 }, far: { value: 90 }, texel: { value: pxHalf } });

  // Bloom: what is brighter than most of the picture, blurred wide.
  const pick = pass(`
    varying vec2 vUv; uniform sampler2D map; uniform float threshold;
    void main() {
      vec3 c = texture2D(map, vUv).rgb; c *= c; // back toward light
      float l = max(c.r, max(c.g, c.b));
      gl_FragColor = vec4(c * smoothstep(threshold, threshold + 0.3, l), 1.0);
    }`, { map: { value: scene.texture }, threshold: { value: 0.55 } });
  const blur = pass(`
    varying vec2 vUv; uniform sampler2D map; uniform vec2 step;
    void main() {
      vec3 c = texture2D(map, vUv).rgb * 0.227;
      c += (texture2D(map, vUv + step * 1.385).rgb + texture2D(map, vUv - step * 1.385).rgb) * 0.316;
      c += (texture2D(map, vUv + step * 3.231).rgb + texture2D(map, vUv - step * 3.231).rgb) * 0.070;
      gl_FragColor = vec4(c, 1.0);
    }`, { map: { value: null }, step: { value: new THREE.Vector2() } });

  // Everything together, to the screen.
  const finish = pass(`
    varying vec2 vUv; uniform sampler2D map, ao, glowA, glowB; uniform float aoStrength, glow, hazeNear, hazeFar, hazeAmount, saturation, contrast, vignette, time;
    uniform vec3 haze, lift; ${DEPTH}
    float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
    void main() {
      vec3 c = texture2D(map, vUv).rgb;
      float d = dist(vUv), solid = step(d, 40.0);
      c *= mix(1.0, texture2D(ao, vUv).r, aoStrength * solid);
      c = mix(c, haze, hazeAmount * smoothstep(hazeNear, hazeFar, d) * solid);
      vec3 g = texture2D(glowA, vUv).rgb * 0.6 + texture2D(glowB, vUv).rgb;
      c = 1.0 - (1.0 - c) * (1.0 - min(sqrt(g) * glow, 1.0)); // screened on, so it can't burn out
      float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
      c = mix(vec3(l), c, saturation);
      c = clamp((c - 0.5) * contrast + 0.5 + lift, 0.0, 1.0);
      vec2 q = vUv - 0.5; c *= 1.0 - vignette * smoothstep(0.25, 0.85, dot(q, q) * 2.2);
      c += (hash(vUv * 731.0 + time) - 0.5) / 255.0; // no banding in dark skies
      gl_FragColor = vec4(c, 1.0);
    }`, {
    map: { value: scene.texture }, ao: { value: aoBlur.texture }, glowA: { value: blurA[0].texture }, glowB: { value: blurB[0].texture }, depth: { value: scene.depthTexture },
    near: { value: 0.1 }, far: { value: 90 }, aoStrength: { value: 0.65 }, glow: { value: 0.8 }, hazeNear: { value: 9 }, hazeFar: { value: 32 }, hazeAmount: { value: 0.22 },
    haze: { value: new THREE.Color(0.6, 0.55, 0.55) }, lift: { value: new THREE.Vector3() }, saturation: { value: 1.06 }, contrast: { value: 1.05 }, vignette: { value: 0.28 }, time: { value: 0 },
  });
  ao.u.depth.value = aoSmooth.u.depth.value = scene.depthTexture;

  const size = new THREE.Vector2();
  function resize() {
    renderer.getDrawingBufferSize(size);
    if (scene.width === size.x && scene.height === size.y) return;
    const w = size.x, h = size.y, hw = Math.max(1, w >> 1), hh = Math.max(1, h >> 1);
    scene.setSize(w, h);
    aoBuf.setSize(hw, hh); aoBlur.setSize(hw, hh); bright.setSize(hw, hh);
    for (const b of blurA) b.setSize(Math.max(1, w >> 2), Math.max(1, h >> 2));
    for (const b of blurB) b.setSize(Math.max(1, w >> 3), Math.max(1, h >> 3));
    px.set(1 / w, 1 / h); pxHalf.set(1 / hw, 1 / hh);
  }
  function blurInto(pair, from) {
    const [a, b] = pair, w = a.width, h = a.height;
    blur.u.map.value = from; blur.u.step.value.set(1 / w, 0); blur.draw(renderer, a);
    blur.u.map.value = a.texture; blur.u.step.value.set(0, 1 / h); blur.draw(renderer, b);
    blur.u.map.value = b.texture; blur.u.step.value.set(1 / w, 0); blur.draw(renderer, a);
    return a.texture;
  }

  const look = { hazeColor: finish.u.haze.value };
  return {
    look,
    /** The arena's own haze and grade. */
    set(o = {}) {
      finish.u.haze.value.set(o.haze ?? 0x9c8e88);
      finish.u.hazeAmount.value = o.hazeAmount ?? 0.22;
      finish.u.saturation.value = o.saturation ?? 1.06;
      finish.u.contrast.value = o.contrast ?? 1.05;
      finish.u.glow.value = o.glow ?? 0.8;
      pick.u.threshold.value = o.threshold ?? 0.55;
      finish.u.lift.value.set(...(o.lift ?? [0, 0, 0]));
    },
    render(world, camera, t = 0) {
      resize();
      for (const p of [ao, aoSmooth, finish]) { p.u.near.value = camera.near; p.u.far.value = camera.far; }
      ao.u.aspect.value = camera.aspect;
      ao.u.focal.value = 0.5 / Math.tan((camera.fov * Math.PI) / 360);
      finish.u.time.value = t % 100;
      renderer.setRenderTarget(scene);
      renderer.render(world, camera);
      ao.draw(renderer, aoBuf);
      aoSmooth.draw(renderer, aoBlur);
      pick.draw(renderer, bright);
      const a = blurInto(blurA, bright.texture);
      blurInto(blurB, a);
      finish.draw(renderer, null);
    },
    dispose() { for (const b of [scene, aoBuf, aoBlur, bright, ...blurA, ...blurB]) b.dispose(); },
  };
}
