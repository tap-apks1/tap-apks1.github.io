// Moving mouths for the story. The heads have no jaw to turn, so the skin itself
// is opened: below the line of the lips the jaw (and beard) sinks, and what is
// between the lips is painted as the inside of a mouth. Only a god who speaks in
// a story scene wears this skin; in a fight nobody pays for it.
import * as THREE from 'three';

// Where each mouth is, in metres on the model as made (1.9 m tall): the height of
// the line between the lips, half its width, how far its corners lie below its
// middle, how far the jaw drops at most, and (if short) how far below the lips it ends.
const MOUTHS = {
  zeus: [1.690, 0.031, 0.010, 0.015],
  poseidon: [1.677, 0.027, 0.008, 0.015],
  athena: [1.6037, 0.021, 0, 0.012],
  hades: [1.682, 0.025, 0.009, 0.014],
  thor: [1.692, 0.029, 0.014, 0.015],
  sango: [1.6705, 0.0195, 0.001, 0.014],
  wukong: [1.6698, 0.032, -0.004, 0.017, 0.06], // his scarf begins just under the chin
  horus: [1.736, 0.05, 0, 0.021], // a beak: see BEAK
};

const SHAPE = `
uniform vec4 mouthAt; // height, half width, corners, drop
uniform vec2 mouthNow; // how open, how round
varying vec3 vFace;
float lipLine(float x) { float u = min(abs(x) / mouthAt.y, 1.25); return mouthAt.x - mouthAt.z * u * u; }
float lipGap(float x) { float u = x / (mouthAt.y * (1.0 - 0.3 * mouthNow.y)); return mouthNow.x * mouthAt.w * max(0.0, 1.0 - u * u); }
`;

// A falcon's beak opens at the side, from a hinge at the back: the line runs level
// from the hinge and then down under the hook, which stays where it is.
const BEAK = `
uniform vec4 mouthAt;
uniform vec2 mouthNow;
varying vec3 vFace;
float lipLine(float z) { return mouthAt.x - 0.012 * smoothstep(0.112, 0.146, z); }
float lipGap(float z) { return mouthNow.x * mouthAt.w * smoothstep(0.058, 0.142, z) * (1.0 - step(0.1475, z)); }
`;

// Skins already made, by the skin each was made from. They are kept, never thrown
// away: a scene can be left while the graphics card is still preparing one.
const made = new WeakMap();

// Only what hangs on the head may move with the mouth: the chest lies under the jaw too.
const HEAD = `
uniform float headBone, jawReach;
float onHead() { return dot(skinWeight, vec4(lessThan(abs(skinIndex - headBone), vec4(0.5)))); }
`;

function mouthSkin(skin, at, beak, headBone) {
  const own = skin.userData;
  skin.userData = {}; // live uniforms: shared with the copy, not copied
  const m = skin.clone();
  skin.userData = m.userData = own;
  const shape = beak ? BEAK : SHAPE;
  const uniforms = { mouthAt: { value: new THREE.Vector4(...at.slice(0, 4)) }, mouthNow: { value: new THREE.Vector2(0, 0) }, headBone: { value: headBone }, jawReach: { value: at[4] ?? 0.16 } };
  m.onBeforeCompile = (sh, renderer) => {
    skin.onBeforeCompile(sh, renderer);
    Object.assign(sh.uniforms, uniforms);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>\n${shape}`).replace('#include <skinning_pars_vertex>', `#include <skinning_pars_vertex>\n${HEAD}`).replace('#include <begin_vertex>', beak ? `#include <begin_vertex>
      {
        if (position.y < lipLine(position.z) && abs(position.x) < mouthAt.y) transformed.y -= lipGap(position.z) * onHead() * (1.0 - smoothstep(0.03, 0.05, lipLine(position.z) - position.y));
        vFace = transformed;
      }` : `#include <begin_vertex>
      {
        float under = lipLine(position.x) - position.y;
        if (under > 0.0) {
          float jaw = mouthNow.x * mouthAt.w * (1.0 - smoothstep(0.04, 0.075, abs(position.x))) * (1.0 - smoothstep(0.12, 0.2, under));
          float d = mix(lipGap(position.x), jaw, smoothstep(0.0, 0.03, under)) * smoothstep(0.025, 0.065, position.z);
          d *= max(onHead(), 1.0 - smoothstep(0.06, 0.11, under)) * (1.0 - smoothstep(jawReach - 0.02, jawReach + 0.02, under)); // a long beard hangs partly on the chest
          transformed.y -= d;
          transformed.z -= d * 0.22;
        }
        transformed.z += 0.005 * mouthNow.y * (1.0 - smoothstep(0.0, 0.02, abs(under))) * (1.0 - smoothstep(0.5, 1.2, abs(position.x) / mouthAt.y)) * step(0.05, position.z);
        vFace = transformed;
      }`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>\n${shape}`).replace('#include <opaque_fragment>', `
      {
        float gap = lipGap(ALONG), below = lipLine(ALONG) - vFace.y;
        float soft = max(fwidth(vFace.y), 0.0003);
        float inside = smoothstep(0.0, soft, below) * smoothstep(0.0, soft, gap - below) * step(0.03, vFace.z) * smoothstep(0.0006, 0.0016, gap);
        if (inside > 0.0) {
          vec3 throat = mix(vec3(0.030, 0.008, 0.007), vec3(0.16, 0.045, 0.04), smoothstep(0.45, 1.0, below / max(gap, 0.0001))); // the tongue lies at the bottom
          float teeth = (1.0 - smoothstep(0.0028, 0.0040, below)) * (1.0 - smoothstep(0.55, 0.85, abs(vFace.x) / mouthAt.y)) * TEETH;
          throat = mix(throat, vec3(0.24, 0.205, 0.165) * (0.5 + 0.5 * smoothstep(0.0, 0.003, below)), teeth);
          outgoingLight = mix(outgoingLight, throat, inside);
        }
      }
      #include <opaque_fragment>`.replace('TEETH', beak ? '0.0' : '1.0').replaceAll('ALONG', beak ? 'vFace.z' : 'vFace.x'));
  };
  m.customProgramCacheKey = () => `${skin.customProgramCacheKey()}-mouth${beak ? '-beak' : ''}`;
  return { m, now: uniforms.mouthNow.value };
}

/** Give a fighter's body a skin whose mouth opens; returns its controls, or null. */
export function giveMouth(f) {
  const at = MOUTHS[f.spec.id];
  let mesh = null;
  f.body.root.traverse((o) => { if (o.isMesh && o.name === 'body') mesh = o; });
  if (!at || !mesh) return null;
  const skin = mesh.material;
  if (!made.has(skin)) made.set(skin, mouthSkin(skin, at, f.spec.id === 'horus', mesh.skeleton.bones.findIndex((b) => /Head$/.test(b.name))));
  const { m, now } = made.get(skin);
  now.set(0, 0);
  mesh.material = m;
  mesh.userData.mouth = now;
  return {
    /** Bring the mouth towards how open and how round it should be: quick to open, slower to close. */
    say(open, round, dt) {
      now.x += (open - now.x) * (1 - Math.exp(-(open > now.x ? 30 : 17) * dt));
      now.y += (round - now.y) * (1 - Math.exp(-12 * dt));
    },
    get open() { return now.x; },
    /** Back to the plain skin. */
    remove() { mesh.material = skin; },
  };
}
