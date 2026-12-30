// Small titans.
// Earthborn: the six-armed giants of Greek myth. Basic brawlers that swarm.
// Cinder Spawn: keep behind the front line and throw molten rocks.
// Stoneshield: slow, behind a rock shield only a heavy attack or a power breaks.

import { due, atOnce } from './view.js';
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { clone } from 'three/addons/utils/SkeletonUtils.js';
import { GRAVITY } from './fighter.js';
import { createHumanoid } from './humanoid.js';
import { TITAN, CINDER, STONE, FURY, lerpPose } from './poses.js';
import { createWings } from './wings.js';
import { setStill } from './stone.js';
import { createShield } from './rockshield.js';
import { beginFall, updateFall, layBody } from './fall.js';
import { PX, toMetres } from './units.js';

const HOT = new THREE.Color(0xb02410), PALE = new THREE.Color(0x4a463e), NONE = new THREE.Color(0x000000);

// Models are loaded once and copied for each titan.
const loader = new GLTFLoader(), models = new Map();
export let stoneMap = null;
export async function loadTitans(types) {
  if (types.some((t) => t.shield)) stoneMap ??= await new THREE.TextureLoader().loadAsync('assets/stone.webp');
  await Promise.all(types.map(async (type) => {
    if (models.has(type.id)) return;
    const gltf = await loader.loadAsync(`assets/models/${type.id}.glb`);
    models.set(type.id, gltf.scene);
  }));
}

export const EARTHBORN = {
  id: 'earthborn', name: 'Earthborn',
  height: 520, radius: 74, massKg: 140, hp: 120,
  speed: 165, reach: 230, depthReach: 34,
  windup: 0.6, strike: 0.14, recover: 0.7, cooldown: 1.1,
  damage: 60, knockback: [380, -80], coins: 15, poses: TITAN, ichor: 'earth',
};

export const CINDERSPAWN = {
  id: 'cinderspawn', name: 'Cinder Spawn',
  height: 500, radius: 58, massKg: 85, hp: 85,
  speed: 200, reach: 215, depthReach: 34,
  windup: 0.85, strike: 0.16, recover: 0.6, cooldown: 2.3,
  damage: 45, knockback: [320, -80], coins: 25, poses: CINDER, ichor: 'fire',
  ranged: { near: 430, far: 700, throwWithin: 900 }, glow: true,
};
export const STONESHIELD = {
  id: 'stoneshield', name: 'Stoneshield',
  height: 570, radius: 84, massKg: 240, hp: 190,
  speed: 105, reach: 320, depthReach: 38,
  windup: 0.95, strike: 0.16, recover: 1.0, cooldown: 1.5,
  damage: 85, knockback: [620, -160], coins: 40, poses: STONE, shield: true, ichor: 'amber',
};
// The Furies: Alecto, Megaera and Tisiphone, sent up out of Tartarus with
// Kronos. They hang in the air beside the god, out of easy reach, and drop on
// them claws first; after the dive they are low and open for a moment.
export const FURY_TYPE = {
  id: 'fury', name: 'Fury',
  height: 470, radius: 56, massKg: 70, hp: 95,
  speed: 260, reach: 420, depthReach: 60,
  windup: 0.55, strike: 0.36, recover: 0.95, cooldown: 1.9,
  damage: 42, knockback: [300, -160], coins: 30, poses: FURY, ichor: 'blood',
  flier: { alt: 170, side: 300 },
};
export const TITANS = { earthborn: EARTHBORN, cinder: CINDERSPAWN, stone: STONESHIELD, fury: FURY_TYPE };


let rockGeo = null, rockMat = null;
/** A lump of lava: black crust with the fire showing through. */
export function rockGeometry() {
  if (!rockGeo) {
    rockGeo = new THREE.IcosahedronGeometry(0.115, 3);
    const P = rockGeo.attributes.position, v = new THREE.Vector3();
    for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i); const k = 1 + 0.2 * Math.sin(v.x * 41 + v.y * 23) * Math.cos(v.z * 37 - v.y * 19); P.setXYZ(i, v.x * k, v.y * k, v.z * k); }
    rockGeo.computeVertexNormals();
  }
  return rockGeo;
}
export function rockMaterial() {
  if (!rockMat) {
    const c = document.createElement('canvas');
    c.width = c.height = 128;
    const g = c.getContext('2d');
    g.fillStyle = '#ff9a2c';
    g.fillRect(0, 0, 128, 128);
    const r = (i) => { const s = Math.sin(i * 127.1 + 4.7) * 43758.5453; return s - Math.floor(s); };
    for (let i = 0; i < 70; i++) { // crust, with gaps between the plates
      const x = r(i) * 128, y = r(i + 80) * 128, s = 7 + r(i + 40) * 9;
      g.fillStyle = `rgb(${34 + r(i + 9) * 26},${18 + r(i + 9) * 12},14)`;
      g.beginPath();
      for (let k = 0; k < 6; k++) { const a = k / 6 * 6.28 + r(i + k), d = s * (0.75 + r(i * 3 + k) * 0.4); k ? g.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d) : g.moveTo(x + Math.cos(a) * d, y + Math.sin(a) * d); }
      g.fill();
    }
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    rockMat = new THREE.MeshBasicMaterial({ map: t });
  }
  return rockMat;
}

export function createTitan(type, x, z) {
  const model = clone(models.get(type.id));
  const mesh = model.getObjectByProperty('isSkinnedMesh', true);
  const src = mesh.material;
  mesh.material = new THREE.MeshLambertMaterial({ map: src.map, emissiveMap: src.emissiveMap ?? null }); // each heats up and flashes on its own
  mesh.castShadow = mesh.receiveShadow = true;
  mesh.frustumCulled = false;
  const body = createHumanoid(model, type.height * PX * (0.95 + Math.random() * 0.1));
  const start = type.poses.idle(0);
  let rock = null;
  if (type.ranged) { rock = new THREE.Mesh(rockGeometry(), rockMaterial()); rock.visible = false; body.root.add(rock); }
  let shield = null;
  if (type.shield) { shield = createShield(stoneMap); shield.scale.setScalar(body.info.hipY / 1.0); body.root.add(shield); }
  const wings = type.flier ? createWings(body, body.info.hipY / 0.93 * 1.05, true) : null;
  return {
    kind: 'titan', type, body, rock, shield, wings, guard: !!shield, clank: 0, shatter: 0, toss: false, run: 0, material: mesh.material, phase: Math.random(), shown: start, lag: [start, start], attack: 0, turn: -Math.PI / 2, spin: 0,
    x, z, y: 0, vx: 0, vz: 0, vy: 0, facing: -1,
    hp: type.hp, maxHp: type.hp, state: 'approach', t: 0, cd: Math.random() * 0.8,
    flash: 0, flashColor: PALE, fall: null, impactVy: 0, hitThisSwing: false, dead: false, downFor: 0, seed: Math.random() * 10,
  };
}

/** How far he reaches: less without the shield. */
const reachOf = (e) => e.type.reach * (e.type.shield && !e.guard ? 0.82 : 1);

/** Hurtbox: one capsule from hips to shoulders, in battlefield space. */
export function titanHurt(e) {
  const h = e.type.height;
  const foot = -e.y;
  const lying = e.state === 'down' || e.state === 'rise';
  if (lying) return [{ kind: 'capsule', a: { x: e.x - h * 0.45, y: foot - 30 }, b: { x: e.x + h * 0.45, y: foot - 30 }, r: e.type.radius * 0.8 }];
  const body = { kind: 'capsule', a: { x: e.x, y: foot - h * 0.25 }, b: { x: e.x, y: foot - h * 0.78 }, r: e.type.radius };
  if (!e.guard || e.state === 'airborne') return [body];
  const x = e.x + e.facing * 105; // the shield in front of him
  return [{ kind: 'capsule', a: { x, y: foot - h * 0.22 }, b: { x, y: foot - h * 0.85 }, r: 42 }, body];
}

/** The titan's swing, in battlefield space, while it is live. */
export function titanHitbox(e) {
  if (e.state !== 'strike' || e.hitThisSwing || (e.type.ranged && !e.attack)) return null;
  if (e.type.flier) return { x: e.x + e.facing * 70, y: -e.y - e.type.height * 0.4, z: e.z, r: 90 }; // claws first, all the way down
  return { x: e.x + e.facing * reachOf(e) * 0.75, y: -e.y - e.type.height * 0.55, z: e.z, r: 70 };
}

export function updateTitan(e, player, others, dt, field) {
  const T = e.type;
  if (e.slow > 0) { e.slow = Math.max(0, e.slow - dt); dt *= 0.45; } // Kronos's scythe
  if ((e.stone > 0 || e.stopped > 0) && e.hp > 0) { // stone (Medusa) or outside time (Kronos): caught as they were
    e.stone = Math.max(0, (e.stone ?? 0) - dt);
    e.stopped = Math.max(0, (e.stopped ?? 0) - dt);
    e.vx = e.vz = 0;
    if (e.state === 'strike' || e.state === 'windup') { e.state = 'recover'; e.t = 0; }
    const look = e.stone > 0 ? 'stone' : 'still';
    if (e.stilled !== look) { setStill([e.body.root, e.wings?.root], null); setStill([e.body.root, e.wings?.root], look); e.stilled = look; }
    return;
  }
  if (e.stilled) { setStill([e.body.root, e.wings?.root], null); e.stilled = null; }
  e.t += dt;
  e.cd = Math.max(0, e.cd - dt);
  e.flash = Math.max(0, e.flash - dt);
  const grounded = e.y <= 0;
  e.gloat = player.state === 'dead' && e.state === 'approach';

  if (T.flier && fly(e, player, dt)) { finish(e, others, player, dt, field); return; }
  switch (e.state) {
    case 'approach': {
      const dx = player.x - e.x;
      const dz = player.z - e.z;
      e.facing = Math.sign(dx) || e.facing;
      if (T.ranged && !e.gloat) {
        // Hold a distance: back off when the god comes close, close up when far.
        const d = Math.abs(dx), seen = e.entered && e.x > 60 && e.x < field.maxX - 10;
        if (e.cd === 0 && seen && d > T.reach && !e.run && d < T.ranged.throwWithin && player.state !== 'dead') { e.state = 'windup'; e.t = 0; e.vx = 0; e.vz = 0; e.attack = 0; break; }
        if (e.run || d > T.reach * 0.9) {
          const away = -Math.sign(dx);
          const cornered = (away < 0 && e.x < field.minX + 30) || (away > 0 && e.x > field.maxX - 30);
          // Trapped against the edge: run past the god to open ground.
          if (cornered && d < T.ranged.near * 0.9) e.run = Math.sign(dx);
          if (e.run && Math.sign(dx) !== e.run && d > T.ranged.near) e.run = 0;
          if (e.run) {
            e.vx = e.run * T.speed * 1.5;
            e.vz = d < 320 ? (player.z > field.depth / 2 ? -1 : 1) * T.speed * 0.7 : 0;
            e.facing = e.run;
            break;
          }
          e.vx = d < T.ranged.near && !cornered ? away * T.speed : d > T.ranged.far || !e.entered ? Math.sign(dx) * T.speed : 0;
          e.vz = Math.sin(e.seed * 3 + e.t * 0.8) * 30;
          break;
        }
      }
      const inRange = Math.abs(dx) < reachOf(e) && Math.abs(dz) < T.depthReach;
      if (inRange && e.cd === 0 && player.state !== 'dead') { e.state = 'windup'; e.t = 0; e.vx = 0; e.vz = 0; e.attack = T.ranged || (T.shield && !e.guard) || Math.random() < 0.4 ? 1 : 0; break; }
      // Close in, keeping a little distance so they don't stand inside the god.
      // Only a couple press in at once, one to a side if they can; the rest wait
      // their turn a few steps back, so the god is never buried in the crowd.
      const near = Math.abs(dx);
      const ahead = others.filter((o) => o !== e && !o.type.ranged && !['dead', 'down', 'rise', 'airborne'].includes(o.state) && Math.abs(player.x - o.x) < near - 12);
      const mine = ahead.filter((o) => Math.sign(player.x - o.x) === Math.sign(dx)).length;
      const turn = e.gloat || (ahead.length < 2 && mine < 2);
      const stand = turn ? reachOf(e) * 0.8 : T.reach * 2 + mine * 70;
      const gap = near - stand;
      e.vx = e.gloat ? 0 : gap > 0 ? Math.sign(dx) * T.speed : gap < -50 && !turn ? -Math.sign(dx) * T.speed * 0.6 : 0;
      const lane = turn ? dz - 8 : dz - 40 + Math.sin(e.seed * 7) * 50; // a little behind him, never between him and the viewer
      e.vz = Math.abs(lane) > 8 ? Math.sign(lane) * T.speed * 0.6 : 0;
      break;
    }
    case 'windup':
      if (T.ranged && !e.attack) e.facing = Math.sign(player.x - e.x) || e.facing;
      if (e.t >= T.windup * (e.attack && T.ranged ? 0.7 : 1)) { e.state = 'strike'; e.t = 0; e.hitThisSwing = false; e.toss = !!T.ranged && !e.attack; }
      break;
    case 'strike':
      if (e.t >= T.strike) { e.state = 'recover'; e.t = 0; }
      break;
    case 'recover':
      if (e.t >= T.recover) { e.state = 'approach'; e.t = 0; e.cd = T.cooldown * (T.ranged ? 0.8 + Math.random() * 0.6 : 1); }
      break;
    case 'stagger':
      if (e.t >= e.staggerFor && grounded) { e.state = 'approach'; e.t = 0; }
      break;
    case 'airborne':
      if (grounded && e.vy >= 0) { e.state = 'down'; e.t = 0; e.downFor = 0.9; }
      break;
    case 'down':
      if (e.t >= e.downFor) { e.state = e.hp <= 0 ? 'dead' : 'rise'; e.t = 0; }
      break;
    case 'rise':
      if (e.t >= 0.5) { e.state = 'approach'; e.t = 0; e.fall = null; }
      break;
    case 'dead':
      break;
  }

  finish(e, others, player, dt, field);
}

/** A Fury's flight: hover off to one side of the god, rise, dive, rest low, rise
 *  again. Returns false when she is not flying (struck, falling, down, dead). */
function fly(e, player, dt) {
  const T = e.type, F = T.flier;
  if (!['approach', 'windup', 'strike', 'recover'].includes(e.state)) return false;
  e.t += dt;
  e.cd = Math.max(0, e.cd - dt);
  e.flash = Math.max(0, e.flash - dt);
  e.gloat = player.state === 'dead' && e.state === 'approach';
  e.vy = 0;
  const ease = (to, rate) => { e.y += (to - e.y) * Math.min(1, rate * dt); };
  switch (e.state) {
    case 'approach': {
      const side = Math.sign(e.x - player.x) || 1;
      const goal = player.x + side * F.side * (e.gloat ? 1.6 : 1), dx = goal - e.x;
      e.facing = -side;
      e.vx = Math.abs(dx) > 20 ? Math.sign(dx) * Math.min(T.speed, Math.abs(dx) * 3) : 0;
      e.vz = (player.z - e.z) * 1.5;
      ease(F.alt + Math.sin(e.seed * 5 + e.t * 2.2) * 24, 2.5);
      if (e.cd === 0 && e.entered && Math.abs(e.x - player.x) < T.reach + 80 && player.state !== 'dead') { e.state = 'windup'; e.t = 0; e.vx = 0; e.vz = 0; e.attack = 0; }
      break;
    }
    case 'windup': // drawn up, wings wide
      e.facing = Math.sign(player.x - e.x) || e.facing;
      e.vx = -e.facing * 60;
      ease(F.alt + 70, 4);
      if (e.t >= T.windup) { e.state = 'strike'; e.t = 0; e.hitThisSwing = false; e.dive = { x: e.x, y: e.y, to: player.x - e.facing * 120, z: player.z }; }
      break;
    case 'strike': { // the dive
      const k = Math.min(1, e.t / T.strike), d = e.dive;
      e.vx = 0;
      e.x = d.x + (d.to - d.x) * k;
      e.y = d.y * (1 - k) ** 1.6 + 20 * k;
      e.z += (d.z - e.z) * Math.min(1, dt * 6);
      if (k >= 1) { e.state = 'recover'; e.t = 0; }
      break;
    }
    case 'recover': // low, wings beating hard, open to a blow
      e.vx = 0;
      ease(e.t < T.recover * 0.6 ? 10 : F.alt, e.t < T.recover * 0.6 ? 6 : 2);
      if (e.t >= T.recover) { e.state = 'approach'; e.t = 0; e.cd = T.cooldown * (0.8 + Math.random() * 0.5); }
      break;
  }
  e.x += e.vx * dt;
  e.z += e.vz * dt;
  return true;
}

function finish(e, others, player, dt, field) {
  const T = e.type;
  const grounded = e.y <= 0;
  if (T.flier && ['approach', 'windup', 'strike', 'recover'].includes(e.state)) {
    e.z = Math.min(field.depth, Math.max(0, e.z));
    showTitan(e, dt);
    return;
  }
  // Titans push apart so a crowd rings the god instead of stacking on him.
  // (A step of depth is nearly three times as far as a step along the field.)
  const DEEP = 2.7;
  if (grounded && !['down', 'dead', 'rise'].includes(e.state)) {
    for (const o of others) {
      if (o === e || ['dead', 'down', 'rise'].includes(o.state)) continue;
      const dx = e.x - o.x || e.seed - o.seed, dz = (e.z - o.z) * DEEP;
      const d = Math.hypot(dx, dz) || 1;
      if (d < 205) { e.x += (dx / d) * (205 - d) * 3 * dt; e.z += (dz / d / DEEP) * (205 - d) * 3 * dt; }
    }
    const dx = e.x - player.x || 1, dz = (e.z - player.z) * DEEP;
    const d = Math.hypot(dx, dz) || 1;
    if (Math.abs(dx) < 200 && e.z > player.z + 4 && player.z > 30 && !e.gloat) e.z -= 130 * dt; // out of the viewer's way
    const room = e.guard ? 255 : 190;
    if (d < room && player.y < 100) { e.x += (dx / d) * (room - d) * 9 * dt; e.z += (dz / d / DEEP) * (room - d) * 9 * dt; }
  }

  const friction = grounded ? 6 : 0.5;
  if (['stagger', 'airborne', 'down', 'dead', 'rise'].includes(e.state)) e.vx -= e.vx * Math.min(1, friction * dt);
  if (e.y > 0) e.impactVy = e.vy;
  e.vy += GRAVITY * dt;
  e.x += e.vx * dt;
  e.z = Math.min(field.depth, Math.max(0, e.z + e.vz * dt));
  e.y = Math.max(0, e.y - e.vy * dt);
  if (e.y === 0 && e.vy > 0) e.vy = 0;
  if (e.state === 'dead') e.deadT = (e.deadT ?? 0) + dt;

  showTitan(e, dt);
}

/** Apply a god's hit. Heavier titans are knocked back less. */
export function hitTitan(e, move, fromX) {
  if (e.state === 'dead') return false;
  const lying = e.state === 'down' || e.state === 'rise';
  if (e.guard && !lying && e.state !== 'airborne' && (Math.sign(fromX - e.x) || e.facing) === e.facing) {
    // Behind the shield: light blows ring off it, a heavy one or a power breaks it.
    if (move.light || move.dmg < 18) { e.clank = move.dmg < 10 ? 0 : 1; e.vx = -e.facing * 30; return 'blocked'; }
    e.guard = false;
    e.shatter = Math.sign(e.x - fromX) || 1;
    move = { ...move, dmg: move.dmg * 0.5, kb: [Math.min(260, move.kb[0]), Math.max(-120, move.kb[1])], knockdown: false, broke: true };
  }
  e.hp -= move.dmg;
  e.bled = (e.bled ?? 0) + move.dmg; // the battle draws it
  e.bledWay = Math.sign(e.x - fromX) || 1;
  e.flash = 0.12;
  e.flashColor = move.flash ?? PALE;
  const push = 100 / e.type.massKg;
  const dir = Math.sign(e.x - fromX) || 1;
  const forward = dir === e.facing; // struck from behind
  e.vx = dir * move.kb[0] * push * (lying ? 0.45 : 1);
  e.vy = move.kb[1] * push;
  if (move.loft) e.vy = Math.min(e.vy, -move.loft * Math.sqrt(push)); // thrown up to be followed: even the heavy ones go
  const launched = move.kb[1] < -300;
  const juggled = e.state === 'airborne';
  if (launched || move.knockdown || juggled) {
    if (juggled) e.vy = Math.min(e.vy, -(move.juggle ?? 260)); // kept up in the air
    beginFall(e, { forward, launch: launched && Math.abs(move.kb[1]) > move.kb[0] * 1.5, heavy: Math.min(1, move.dmg / 90) });
    if (!launched) e.vy = Math.min(e.vy, -240); // swept: the feet go up before he comes down
    e.state = 'airborne';
    e.downFor = 0.9;
    e.impactVy = 0;
  } else if (lying) {
    // Hit where he lies: jolted, not stood back up.
    e.vy = 0;
    e.state = 'down';
    e.downFor = Math.max(0.5, e.hp <= 0 ? 0.2 : 0.6);
    e.fall.rising = 0;
    e.fall.kick = 0.5;
  } else {
    e.state = 'stagger';
    e.staggerFor = move.broke ? 1.2 : 0.3 + move.dmg / 100;
  }
  e.t = 0;
  if (e.hp <= 0) {
    e.hp = 0;
    if (e.state === 'stagger') {
      // A killing blow: thrown if it had weight, dropped in a heap if not.
      const thrown = move.dmg >= 20 && move.kb[0] > 200;
      beginFall(e, { forward, heavy: 0.5 });
      if (thrown) { e.vy = Math.min(e.vy, -330); e.vx *= 1.2; }
      e.state = thrown ? 'airborne' : 'down';
      e.downFor = 0.7;
      e.impactVy = 0;
    }
  }
  return true;
}

export function parryTitan(e) {
  e.state = 'stagger';
  e.t = 0;
  e.staggerFor = 0.9;
  e.flash = 0.2;
}

function titanPose(e) {
  const S = e.type.poses;
  switch (e.state) {
    case 'windup': return e.attack ? S.windup2 : S.windup;
    case 'strike': return e.attack ? S.strike2 : S.strike;
    case 'recover': return e.t < 0.25 ? (e.attack ? S.strike2 : S.strike) : S.idle(e.seed + e.t);
    case 'stagger': return S.hurt;
    default:
      if (e.gloat) return S.cheer(e.seed + e.t);
      return Math.abs(e.vx) + Math.abs(e.vz) > 10 ? S.walk(e.phase) : S.idle(e.seed + e.t);
  }
}

function showTitan(e, dt) {
  if (e.fall && dt) updateFall(e, e.state === 'rise' ? 'rise' : e.y <= 0 && e.state !== 'airborne' ? 'lie' : 'air', dt, Math.max(0, e.impactVy)); // a fall's motion goes on every step
  dt = due(e, dt); // the body is posed only when it is seen
  e.late = !dt;
  if (!dt) return;
  const b = e.body;
  if (e.state === 'approach') e.phase += ((Math.abs(e.vx) * PX + Math.abs(e.vz) * 0.0118) * dt) / (0.66 * b.info.leg);
  e.turn += ((e.facing * Math.PI) / 2 - e.turn) * (1 - Math.exp(-9 * dt));
  const grounded = e.y <= 0;
  if (!e.fall) {
    const quick = { strike: 30, windup: 9, stagger: 26, approach: 16 }[e.state] ?? 12;
    e.shown = lerpPose(e.shown, titanPose(e), 1 - Math.exp(-quick * dt));
  }
  if (b.bones.armL2) { // only the six-armed trail their lower arms
    e.lag[0] = lerpPose(e.lag[0], e.shown, 1 - Math.exp(-13 * dt));
    e.lag[1] = lerpPose(e.lag[1], e.lag[0], 1 - Math.exp(-13 * dt));
  }
  b.apply(e.shown, e.lag);
  const [x, y, z] = toMetres(e.x, -e.y, e.z);
  if (e.fall) {
    b.root.rotation.y = e.turn + (e.fall.yaw * Math.PI) / 180;
    b.root.position.set(x, y, z);
    layBody(e, dt, grounded);
  } else {
    b.tumble(0, 0);
    b.root.rotation.y = e.turn;
    b.root.position.set(x, y, z);
  }
  // The fallen sink into the ground.
  if (e.state === 'dead') b.root.position.y -= Math.max(0, (e.deadT ?? 0) - 0.9) * 0.6;
  // Telegraph: the body heats up during the windup; a hit flashes it pale.
  const wind = e.state === 'windup' ? Math.min(1, e.t / e.type.windup) : 0;
  if (e.type.glow) {
    // Lava: always alight, brighter as it draws back to throw.
    const dead = e.state === 'dead' ? Math.max(0, 1 - (e.deadT ?? 0) * 1.4) : 1;
    e.material.emissive.setScalar((1.15 + 0.2 * Math.sin(e.seed * 9 + e.t * 7) + wind * 1.9) * dead);
    e.material.color.setScalar(e.flash > 0 ? 2.6 : 1);
  } else if (e.flash > 0) e.material.emissive.copy(e.flashColor).multiplyScalar(Math.min(1, e.flash / 0.12));
  else e.material.emissive.copy(NONE).lerp(HOT, wind * 0.24);
  if (e.wings) {
    b.root.updateMatrixWorld(true);
    const aloft = ['approach', 'windup', 'strike', 'recover'].includes(e.state) || (e.state === 'stagger' && e.y > 0);
    e.wingsOpen = (e.wingsOpen ?? 1) + ((e.state === 'dead' ? 0 : aloft ? (e.state === 'windup' ? 1 : 0.9) : 0.35) - (e.wingsOpen ?? 1)) * Math.min(1, dt * 6);
    e.wings.update(e.wingsOpen, e.seed + (e.flyT = (e.flyT ?? 0) + dt));
  }
  if (e.shield) {
    e.shield.visible = e.guard;
    if (e.guard) placeShield(e);
  }
  if (e.rock) {
    e.rock.visible = e.state === 'windup' && !e.attack && wind > 0.12;
    if (e.rock.visible) {
      b.root.updateMatrixWorld(true);
      e.rock.position.copy(b.rightPalm()).applyMatrix4(inv.copy(b.root.matrixWorld).invert());
      e.rock.scale.setScalar(0.25 + 0.75 * Math.min(1, wind * 1.3));
      e.rock.rotation.y += dt * 3;
    }
  }
}

// The shield is strapped along the left forearm and faces where the pose says.
const sN = new THREE.Vector3(), sE = new THREE.Vector3(), sF = new THREE.Vector3(), sU = new THREE.Vector3(), sX = new THREE.Vector3(), sM = new THREE.Matrix4(), eul = new THREE.Euler();
function placeShield(e) {
  const b = e.body, p = e.shown, RAD = Math.PI / 180, k = e.fall ? Math.min(1, Math.abs(e.fall.spin) / 80) : 0;
  b.root.updateMatrixWorld(true);
  inv.copy(b.root.matrixWorld).invert();
  sE.copy(b.joint('foreL')).applyMatrix4(inv);
  sF.copy(b.joint('handL')).applyMatrix4(inv).sub(sE);
  const L = sF.length();
  eul.set(p.shPitch * RAD, p.shYaw * RAD, 0, 'YXZ');
  sN.set(0, 0, 1).applyEuler(eul).applyQuaternion(b.spinQ());
  sX.copy(sF).normalize();
  sN.addScaledVector(sX, -0.92 * sN.dot(sX)).normalize(); // never cut by the arm it hangs on
  sU.set(0, 1, 0).applyQuaternion(b.spinQ());
  if (k > 0) { sN.lerp(sX.set(0, 1, 0), k).normalize(); sU.lerp(sX.copy(sF).normalize(), k); }
  sX.crossVectors(sU, sN).normalize();
  sU.crossVectors(sN, sX);
  e.shield.position.copy(sE).addScaledVector(sF, 0.55).addScaledVector(sN, 0.37 * L).addScaledVector(sU, -0.16 * L * (1 - k));
  e.shield.quaternion.setFromRotationMatrix(sM.makeBasis(sX, sU, sN));
}

/** Where a thrown rock leaves the hand, in the world. */
export function tossPoint(e) {
  if (e.late) atOnce(() => showTitan(e, 0));
  e.body.root.updateMatrixWorld(true);
  return e.body.rightPalm();
}
const inv = new THREE.Matrix4();
