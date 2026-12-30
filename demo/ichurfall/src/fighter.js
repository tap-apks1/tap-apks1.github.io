// The player's god: movement, the shared moveset, blocking, dodging, and the
// god's own power and ultimate.
//
// Movement is athletic, like a fighting game:
//   walk (hold a direction), run (double-tap it), jump (crouch, launch, land),
//   front flip / back flip (jump while moving forward / back),
//   roll (dodge), kicks on the heavy button, a flying kick in the air.
//
// Positions are battlefield pixels at 1080p: x along the field, z depth into
// the field (0 = far edge of the floor), y height above the floor.

import { due, view, atOnce } from './view.js';
import * as THREE from 'three';
import { setStill } from './stone.js';
import { createHumanoid } from './humanoid.js';
import { createSkirt } from './skirt.js';
import { createCape } from './cape.js';
import { createTail } from './tail.js';
import { createWeapon, wearQuiver } from './weapon.js';
import { poseSet, lerpPose, AIRBORNE } from './poses.js';
import { beginFall, updateFall, layBody } from './fall.js';
import { PX, toMetres, pixelX, pixelY } from './units.js';

export const GOD_HEIGHT = 432;         // px at the front of the floor (40% of the screen)
const WALK_SPEED = 340;                 // px/s along the field
const RUN_SPEED = 820;
const DEPTH_SPEED = 210;                // px/s into the field
const JUMP_SPEED = 1500;                // apex about 0.87 of body height, about a second in the air
const CHASE_SPEED = 1050;                // a jump after a foe thrown up: only as high as he is
const JUMP_VX = 430;                    // sideways speed of a jump with a direction held
const JUMP_SQUAT_TIME = 0.08;           // crouch before take-off
const LAND_TIME = 0.14;                 // knees absorb the landing
const ROLL_TIME = 0.5;
const ROLL_SPEED = 760;
const ROLL_SAFE = 0.42;                 // s of the roll in which nothing touches him: all but the rise
const DOUBLE_TAP = 0.28;                // s between taps that starts a run
const RUN_AFTER = 0.4;                  // s of walking one way before a player's fighter breaks into a run
const DUEL_RUN = 300;                   // px: nearer his opponent than this he keeps to a walk
const RIPOSTE_TIME = 0.8;               // s after a perfect block in which a heavy blow is a riposte
export const GRAVITY = 3000;
const ICHOR_MAX = 100;
const PERFECT_BLOCK = 0.15;             // s after pressing block that a hit is parried
const REFLECT_BLOCK = 0.26;             // the same for Athena, whose shield turns the blow back
const AEGIS_TIME = 0.42;                // s of her power during which everything is turned back
const SHIELD_MOVES = new Set(['light1', 'launcher']);
const BUFFER = 0.3;                     // s a pressed attack waits for the current one to finish
const DODGE_BUFFER = 0.35;              // a roll is remembered longer: it is pressed in a hurry
const CLOSE = 45;                       // px: an attacker this near is never behind the guard
const DOWN_TIME = 0.62, RISE_TIME = 0.42; // s flat on the floor, and getting up
const KNOCKDOWN = -300;                 // an upward knock this hard takes a fighter off his feet
const AIR_TIME = (2 * JUMP_SPEED) / GRAVITY;

// Frame data. Times are fractions of `dur`. kb = knockback [along, up] in px/s
// for a 100 kg body; heavier titans move less. `foot` strikes with the kicking
// foot, `hand: 'R'` with the rear fist; otherwise the lead fist.
export const MOVES = {
  light1:    { pose: 'jab',        dur: 0.32, active: [0.25, 0.55], dmg: 14, kb: [220, 0],    ichor: 6,  radius: 70,  next: 'light2' },
  light2:    { pose: 'cross',      dur: 0.34, active: [0.3, 0.55],  dmg: 16, kb: [240, 0],    ichor: 6,  radius: 75,  next: 'light3', heavyNext: 'finisher', hand: 'R' },
  light3:    { pose: 'palm',       dur: 0.42, active: [0.35, 0.6],  dmg: 22, kb: [520, -120], ichor: 8,  radius: 80, next: 'spinKick', heavyNext: 'lift' },
  // The fourth of a chain: right round, and the heel at the end of it. turn: [from, to, degrees].
  spinKick:  { pose: 'spinKick',   dur: 0.62, active: [0.4, 0.66],  dmg: 34, kb: [780, -340], ichor: 11, radius: 100, front: 110, foot: true, step: 520, stepTo: 0.46, turn: [0.06, 0.46, 360] },
  heavy:     { pose: 'roundhouse', dur: 0.62, active: [0.45, 0.66], dmg: 34, kb: [520, -120], ichor: 10, radius: 100, foot: true, breaksGuard: true },
  frontKick: { pose: 'frontKick',  dur: 0.52, active: [0.42, 0.64], dmg: 26, kb: [820, 0],    ichor: 9,  radius: 95,  foot: true, breaksGuard: true },
  finisher:  { pose: 'hammer',     dur: 0.58, active: [0.48, 0.66], dmg: 40, kb: [900, -260], ichor: 12, radius: 110, breaksGuard: true },
  launcher:  { pose: 'uppercut',   dur: 0.55, active: [0.45, 0.62], dmg: 28, kb: [160, -950], ichor: 10, radius: 95, front: 120, step: 200, loft: 980 },
  lift:      { pose: 'uppercut',   dur: 0.55, active: [0.42, 0.66], dmg: 28, kb: [140, -950], ichor: 10, radius: 100, front: 120, step: 640, stepTo: 0.46, loft: 980 }, // the launcher after a chain: he follows the foe he drove back
  sweep:     { pose: 'legSweep',   dur: 0.6,  active: [0.45, 0.72], dmg: 24, kb: [260, 0],    ichor: 10, radius: 100, foot: true, knockdown: true },
  flyingKick:{ pose: 'flyingKick', dur: 9,    active: [0.02, 1],    dmg: 30, kb: [620, -200], ichor: 10, radius: 100, foot: true, air: true },
  // From a run: a rushing blow, or a slide that takes the legs away.
  rush:      { pose: 'palm',       dur: 0.46, active: [0.28, 0.62], dmg: 26, kb: [680, -180], ichor: 9,  radius: 90,  step: 640, stepTo: 0.55, heavyNext: 'lift' },
  slide:     { pose: 'legSweep',   dur: 0.62, active: [0.34, 0.74], dmg: 26, kb: [300, 0],    ichor: 10, radius: 100, foot: true, knockdown: true, step: 760, stepTo: 0.62 },
  // Coming up out of a roll, and answering a perfect block.
  rising:    { pose: 'uppercut',   dur: 0.46, active: [0.36, 0.62], dmg: 24, kb: [220, -560], ichor: 9,  radius: 95,  front: 120, step: 220 },
  riposte:   { pose: 'cross',      dur: 0.36, active: [0.26, 0.6],  dmg: 52, kb: [860, -340], ichor: 22, radius: 105, step: 420, breaksGuard: true, hand: 'R' },
  // Seize whoever is in reach, guard or no guard, and hurl him. The battle finds the foe and carries him.
  grab:      { pose: 'grab',       dur: 0.5,  catch: [0.32, 0.62], step: 260, stepTo: 0.5 },
  toss:      { pose: 'toss',       dur: 0.78, lift: 0.18, let: 0.56, dmg: 46, kb: [860, -420], ichor: 14 },
  // Only in a fighting style: where the heavy blow goes next, and after that.
  heavy2:    { pose: 'k2',         dur: 0.5,  active: [0.38, 0.64], dmg: 28, kb: [380, -100], ichor: 9,  radius: 90,  front: 110, step: 380, stepTo: 0.44, heavyNext: 'heavy3' },
  heavy3:    { pose: 'k3',         dur: 0.6,  active: [0.38, 0.72], dmg: 28, kb: [300, -320], ichor: 10, radius: 100, front: 120, step: 400, stepTo: 0.46, knockdown: true },
  // In the air: two quick blows that keep a foe aloft, and a plunge that shakes the floor.
  airLight:  { pose: 'jab',        dur: 0.3,  active: [0.2, 0.62],  dmg: 14, kb: [140, -160], ichor: 6,  radius: 95,  front: 110, air: true, juggle: 620, next: 'airLight2' },
  airLight2: { pose: 'cross',      dur: 0.32, active: [0.24, 0.62], dmg: 16, kb: [160, -160], ichor: 6,  radius: 95,  front: 110, air: true, juggle: 620, hand: 'R' },
  dive:      { pose: 'hammer',     dur: 0.34, active: [0.4, 9],     dmg: 30, kb: [260, 0],    ichor: 10, radius: 100, air: true, knockdown: true, breaksGuard: true },
  power:     { pose: 'throw',      dur: 0.55, release: 0.52, cooldown: 2.5 },
  ultimate:  { pose: 'summon',     dur: 1.6,  release: 0.3 },
};

/** Fighting styles: what changes from the shared moves. Their poses are in poses.js. */
const KICK = { foot: true, front: 115 };
const HEAVY = { pose: 'k1', dur: 0.5, active: [0.4, 0.64], dmg: 28, kb: [220, 0], front: 110, step: 200, heavyNext: 'heavy2' };
const STYLES = {
  kungfu: {
    light1: { pose: 's1', radius: 80, front: 100, step: 160 },
    light2: { pose: 's2', ...KICK, radius: 90, kb: [200, 0], step: 160 },
    light3: { front: 110, turn: [0.02, 0.36, 360], step: 260 },
    spinKick: { dur: 0.66, dmg: 36, turn: [0.08, 0.5, 720], hop: [0.12, 0.62, 0.5] }, // up off the floor and twice round
    heavy: HEAVY,
    heavy2: { ...KICK, turn: [0.02, 0.4, 360] },
    heavy3: { ...KICK, turn: [0.2, 0.72, 360] },
    sweep: { dur: 0.62, active: [0.36, 0.76], radius: 105, turn: [0.2, 0.72, 360] },
  },
  // Left, weapon, knee, spinning heel; low kick, elbow, the heel to the belly.
  pankration: {
    light1: { pose: 's1', front: 110, step: 150 },
    light3: { pose: 's3', ...KICK, kb: [360, -80], step: 340 },
    heavy: HEAVY,
    heavy2: { dur: 0.44 },
    heavy3: { ...KICK, dur: 0.56, active: [0.38, 0.66], dmg: 34, kb: [980, -330], knockdown: false },
  },
  // Slap, weapon, whipping kick, and a leap behind the spear hand; low kick, knee, stamp.
  dambe: {
    light1: { pose: 's1', front: 110, step: 150 },
    light3: { pose: 's3', ...KICK, kb: [420, -80], step: 300 },
    spinKick: { pose: 's4', foot: false, dur: 0.64, active: [0.44, 0.7], dmg: 38, kb: [560, -340], step: 620, turn: null, hop: [0.08, 0.5, 0.55] },
    heavy: HEAVY,
    heavy2: { ...KICK, dur: 0.46 },
    heavy3: { ...KICK, active: [0.44, 0.72], hop: [0.1, 0.48, 0.3], quake: 0 },
    toss: { pose: 'slam', way: 'slam', dmg: 50, kb: [240, -340] },
  },
  // Shoulder, weapon, heel hook, and right round behind the weapon; low kick, forehead, rising knee.
  glima: {
    light1: { pose: 's1', front: 100, dur: 0.36, kb: [260, 0], step: 320 },
    light3: { pose: 's3', ...KICK, kb: [240, -60], step: 260 },
    spinKick: { pose: 's4', foot: false, dur: 0.62, active: [0.4, 0.68], dmg: 38, step: 480 },
    heavy: HEAVY,
    heavy2: { dur: 0.46, active: [0.36, 0.64], front: 95, dmg: 30 },
    heavy3: { ...KICK, dur: 0.5, kb: [160, -760], knockdown: false },
    toss: { pose: 'swing', way: 'swing', let: 0.6, turn: [0.2, 0.6, 360], kb: [980, -360] },
  },
  // Cut, sweep, a low turn at the legs, and a wheeling leap; round kick, turning cut, low sweep.
  tahtib: {
    light1: { pose: 's1', front: 110, dur: 0.36, active: [0.34, 0.6], step: 140 },
    light2: { pose: 's2', front: 110 },
    light3: { pose: 's3', front: 115, dur: 0.46, turn: [0.04, 0.42, 360], kb: [320, -60], step: 300 },
    spinKick: { pose: 's4', foot: false, dur: 0.66, active: [0.44, 0.72], dmg: 38, kb: [620, -340], turn: [0.04, 0.4, 360], hop: [0.06, 0.5, 0.5] },
    heavy: { ...HEAVY, foot: true },
    heavy2: { turn: [0.04, 0.4, 360] },
    heavy3: KICK,
    toss: { pose: 'over', way: 'over', let: 0.6, kb: [560, -340] },
  },
};
function movesOf(spec) {
  const own = { ...spec.moves }, style = STYLES[spec.style] ?? {};
  // Those who reap or stomp instead of kicking slide and turn in the same way.
  if (own.sweep?.foot === false) own.slide = { foot: false, ...own.slide };
  if (own.heavy?.foot === false) own.spinKick = { foot: false, ...own.spinKick };
  return Object.fromEntries(Object.entries(MOVES).map(([k, m]) => [k, { ...m, ...style[k], ...own[k] }]));
}

/** The materials that light up when the body is struck. */
function glowing(model) {
  const list = new Set();
  model.traverse((o) => { if (o.isMesh && o.material.emissive) list.add(o.material); });
  for (const m of list) m.emissive.setScalar(0);
  return [...list];
}

/** Turned to stone (Medusa) or held outside time (Kronos): the body keeps the
 *  pose it was caught in, greyed if stone. The rest of the fighter waits. */
export function stillLook(f, on) {
  const look = on ? (f.stone > 0 ? 'stone' : 'still') : null;
  if (look === f.stillShown) return;
  f.stillShown = look;
  setStill([f.body.root], look);
}

/** Light the body up for a moment in the colour of what struck it. */
export function flashFighter(f, color, seconds = 0.22) {
  f.flashColor.set(color);
  f.flash = f.flashFor = seconds;
}

/** spec is the character's record; model a fresh copy of its 3D model. */
export function createFighter(spec, model) {
  const heightScale = spec.heightScale ?? 1;
  const body = createHumanoid(model, 1.9 * heightScale);
  if (spec.quiver) wearQuiver(body, spec.quiver === true ? undefined : spec.quiver);
  const set = poseSet(spec.weapon ?? spec.poses, spec.style);
  return {
    kind: 'god', spec, body, set, weapon: spec.weapon ? createWeapon(spec.weapon, body) : null, skirt: createSkirt(body), cape: spec.cape ? createCape(body, spec.cape) : null, tail: spec.tail ? createTail(body) : null, heightScale,
    massKg: spec.massKg,
    x: 400, z: 110, y: 0, vx: 0, vy: 0, vz: 0, facing: 1, turn: Math.PI / 2,
    might: spec.might ?? 1, weaponAway: false,
    moves: movesOf(spec),
    hp: spec.hp ?? 1000, maxHp: spec.hp ?? 1000, ichor: 0,
    target: null,      // in a duel, the opponent: fighters always turn to face it
    damageScale: spec.damageScale ?? 1,
    forceRun: false,   // set by an AI to run without double-tapping
    human: false,      // a player's fighter breaks into a run by himself once he has walked a little
    holdT: 0, holdDir: 0, pace: 0, riposteT: 0, airChain: 0,
    state: 'move', t: 0, move: null, hits: new Set(), buffered: null, bufferT: 0,
    blockT: 0, invuln: 0, powerCd: 0, time: 0, events: [],
    phase: 0, walkSpeed: 0, running: false, lastTap: { [-1]: -9, 1: -9 },
    flip: 0, airT: 0, rollDir: 1, spin: 0,
    shown: { ...set.STANCE }, vel: new THREE.Vector3(),
    used: new Set(),
    fall: null, impactVy: 0, flash: 0, flashColor: new THREE.Color(), mats: glowing(model),
  };
}

/** A point on the skeleton in the game's units. */
const jointPx = (f, k) => { fresh(f); const p = f.body.joint(k); return { x: pixelX(p.x), y: pixelY(p.y), z: f.z }; };

const TURN = Math.PI * 2, near = (a, round) => a - round * Math.round(a / round); // the short way about
/** A blow starts from wherever the last one left him, and goes straight from there
 *  into its own movement: no trip by way of its first pose, which can be far off. */
function carryOn(f, name) {
  fresh(f);
  const m = f.moves[name], pose = f.set.ATTACKS[m.pose], k = m.active ? Math.min(m.active[0] * 1.24, m.active[0] + 0.06) : 0.2;
  f.from = null;
  if (!pose || !(k > 0.05)) return;
  const was = { ...f.shown };
  was.tri = pose(0).tri + near(was.tri - pose(0).tri, 360); // a staff that has gone right round is where it was
  f.shown.tri = was.tri;
  f.from = { move: name, k, was, round: near(f.round ?? 0, TURN), hop: f.hopped ?? 0 };
}
const smooth = (u) => u * u * u * (u * (u * 6 - 15) + 10);
/** How much of the last blow is left in him: 1 as this one starts, 0 by the time it lands. */
const leftOver = (f) => (f.from && f.from.move === f.move ? 1 - smooth(Math.min(1, f.t / f.moves[f.move].dur / f.from.k)) : 0);

function startMove(f, name) {
  carryOn(f, name);
  f.state = f.moves[name].air ? 'airAttack' : 'attack';
  f.move = name;
  f.t = 0;
  f.hits = new Set();
  f.released = f.quaked = f.hung = false;
  f.holdT = f.pace = 0;
  f.used.add(name.startsWith('light') ? 'light' : ['rush', 'rising', 'airLight', 'airLight2', 'spinKick', 'grab', 'toss'].includes(name) ? 'light' : ['heavy', 'finisher', 'launcher', 'lift', 'sweep', 'frontKick', 'flyingKick', 'slide', 'riposte', 'dive', 'heavy2', 'heavy3'].includes(name) ? 'heavy' : name);
}

function chooseAttack(f, input, kind) {
  if (kind === 'heavy') {
    if (f.riposteT > 0) { f.riposteT = 0; return 'riposte'; }
    if (f.running) return 'slide';
    if (input.down('up')) return 'launcher';
    if (input.down('down')) return 'sweep';
    if (input.axisX() === f.facing) return 'frontKick';
    return 'heavy';
  }
  return f.running ? 'rush' : 'light1';
}

function land(f) {
  f.state = 'land';
  f.t = 0;
  f.flip = 0;
  f.vx = 0;
  f.move = null;
}

/** Remember what was pressed this frame. The battle also calls it while a blow
 *  freezes the action, so nothing pressed in that moment is lost. */
export function notePresses(f, input) {
  for (const a of ['light', 'heavy', 'power', 'ultimate', 'block', 'dodge', 'jump']) {
    if (input.pressed(a)) { f.buffered = a; f.bufferT = a === 'dodge' ? DODGE_BUFFER : BUFFER; if (a === 'block' || a === 'dodge' || a === 'jump') f.used.add(a); }
  }
  if (input.pressed('block')) f.blockT = 0;
}

function startRoll(f, ax) {
  f.state = 'roll';
  f.t = 0;
  f.invuln = Math.max(f.invuln, ROLL_SAFE);
  f.rollDir = ax || f.facing;
  f.move = null;
  f.released = false;
  f.buffered = null;
  f.vz = 0;
  f.running = false;
}

function startBlock(f, ax) {
  // The guard goes up toward the way held, or else toward the titan about to strike.
  if (!f.target) f.facing = Math.sign(ax) || (f.threat ? Math.sign(f.threat.x - f.x) : 0) || f.facing;
  f.state = 'block';
  f.t = 0;
  f.vx = 0;
  f.vz = 0;
  f.move = null;
  f.released = false;
  f.running = false;
}

/** Do what was pressed, from standing or from behind the guard. */
function act(f, input, ax) {
  const b = f.buffered, from = f.state;
  if (!b) return;
  if (b === 'jump') { f.chase = false; f.state = 'jumpSquat'; f.t = 0; f.jumpDir = ax; }
  else if (b === 'dodge') { startRoll(f, ax); f.vx = 0; return; }
  else if (b === 'light' && input.down('block')) startMove(f, 'grab');
  else if (b === 'light' || b === 'heavy') startMove(f, chooseAttack(f, input, b));
  else if (b === 'power' && f.powerCd === 0) startMove(f, 'power');
  else if (b === 'ultimate' && f.ichor >= ICHOR_MAX) { f.ichor = 0; startMove(f, 'ultimate'); f.invuln = f.moves.ultimate.invuln ?? 1.0; }
  if (f.state !== from) { f.buffered = null; f.vz = 0; if (f.state !== 'jumpSquat') f.vx = 0; f.running = false; }
}

export function updateFighter(f, input, dt, field) {
  if (f.slow > 0) { f.slow = Math.max(0, f.slow - dt); dt *= 0.45; } // Kronos's scythe: time runs slow for them
  if ((f.stone > 0 || f.stopped > 0) && f.hp > 0) {
    f.stone = Math.max(0, (f.stone ?? 0) - dt);
    f.stopped = Math.max(0, (f.stopped ?? 0) - dt);
    f.events.length = 0;
    f.vx = 0;
    stillLook(f, true);
    f.body.apply(f.shown);
    return;
  }
  if (f.stillShown) stillLook(f, false);
  f.time += dt;
  f.t += f.state === 'attack' ? dt * (f.spec.tempo ?? 1) * (f.haste ?? 1) : dt; // a heavy fighter's blows take longer
  f.powerCd = Math.max(0, f.powerCd - dt);
  f.invuln = Math.max(0, f.invuln - dt);
  f.bufferT = Math.max(0, f.bufferT - dt);
  if (f.bufferT === 0) f.buffered = null;
  f.events.length = 0;

  notePresses(f, input);
  const ax = input.axisX();
  const az = field.depthEnabled ? input.axisY() : 0;
  const grounded = f.y <= 0 && f.vy >= 0;

  // Double-tap a direction to run; letting go or turning round stops it.
  for (const dir of [-1, 1]) {
    if (input.pressed(dir < 0 ? 'left' : 'right')) {
      if (f.time - f.lastTap[dir] < DOUBLE_TAP) { f.running = true; f.used.add('run'); }
      f.lastTap[dir] = f.time;
    }
  }
  // So does holding it: a few steps, then he runs.
  if (!ax || Math.sign(ax) !== f.holdDir) { f.holdDir = Math.sign(ax); f.holdT = 0; }
  else if (f.state === 'move') f.holdT += dt;
  const room = !f.target || Math.abs(f.target.x - f.x) > DUEL_RUN;
  if (f.human && f.state === 'move' && f.holdT > RUN_AFTER && ax === f.facing && room && !f.carrying) { f.running = true; f.used.add('run'); }
  f.riposteT = Math.max(0, f.riposteT - dt);
  if (f.forceRun && ax) f.running = true;
  if (!ax || (f.running && ax !== f.facing && f.state === 'move')) f.running = false;

  switch (f.state) {
    case 'move': {
      // In a duel both fighters always face each other (walking back keeps
      // the guard up); otherwise the god faces where he walks.
      if (f.target) f.facing = Math.sign(f.target.x - f.x) || f.facing;
      else if (ax) f.facing = Math.sign(ax);
      f.pace += ((f.running ? 1 : 0) - f.pace) * (1 - Math.exp(-11 * dt)); // into a run and out of it over a stride
      f.vx = ax * (WALK_SPEED + (RUN_SPEED - WALK_SPEED) * f.pace) * (f.spec.pace ?? 1);
      f.vz = az * DEPTH_SPEED * (f.running ? 0.5 : 1) * (f.spec.pace ?? 1);
      if (ax || az) f.used.add('move');
      if (grounded) act(f, input, ax);
      if (f.state === 'move' && input.down('block') && grounded) startBlock(f, ax);
      break;
    }
    case 'jumpSquat': {
      f.vx *= 0.6;
      if (f.t >= JUMP_SQUAT_TIME) {
        const dir = f.jumpDir || 0;
        f.vy = f.chase ? -CHASE_SPEED : -JUMP_SPEED;
        f.vx = f.chase ? f.facing * 170 : dir * JUMP_VX * (Math.abs(f.vx) > WALK_SPEED ? 1.25 : 1);
        f.chase = false;
        // Moving while jumping flips: forward = front flip, backward = back flip.
        f.flip = dir ? dir * f.facing : 0;
        f.state = 'air';
        f.t = 0;
        f.airT = 0;
        f.airChain = 0;
      }
      break;
    }
    case 'air': {
      f.airT += dt;
      // Jumps are committed (no steering), as in Mortal Kombat; attacks still work.
      if ((f.buffered === 'heavy' || f.buffered === 'light') && f.airT > 0.12) {
        // Light: two quick blows, once each jump. Heavy: the flying kick, or straight down with down held.
        const name = f.buffered === 'light' && f.airChain === 0 ? 'airLight' : f.buffered === 'heavy' && input.down('down') ? 'dive' : 'flyingKick';
        if (name === 'airLight') f.airChain = 1;
        f.buffered = null;
        f.flip = 0;
        startMove(f, name);
      }
      if (grounded && f.t > 0.05) land(f);
      break;
    }
    case 'airAttack': {
      f.airT += dt;
      const m = f.moves[f.move], k = f.t / m.dur;
      if (f.move === 'dive') {
        // He hangs with the weapon raised, then comes straight down.
        if (k < m.active[0]) { f.vy = Math.min(f.vy, 0) * 0.6 - GRAVITY * dt; f.vx *= 0.8; }
        else { f.vy = Math.max(f.vy, 2300); f.vx = f.facing * 260; }
        if (grounded && k > m.active[0]) { land(f); f.slam = true; }
        break;
      }
      if (m.juggle) {
        // A blow that lands holds them both up for the next one.
        if (f.hits.size && !f.hung) { f.hung = true; f.vy = -430; f.vx = f.facing * 90; }
        if (k > 0.45 && f.buffered === 'light' && m.next) { f.buffered = null; startMove(f, m.next); break; }
        if (k > 0.45 && f.buffered === 'heavy') { f.buffered = null; startMove(f, input.down('down') ? 'dive' : 'flyingKick'); break; }
        if (k >= 1) { f.state = 'air'; f.t = 0.05; f.move = null; }
      }
      if (grounded && f.t > 0.05) land(f);
      break;
    }
    case 'land': {
      f.vx *= 0.7;
      if (f.buffered === 'dodge') startRoll(f, ax);
      else if (f.t >= LAND_TIME) f.state = 'move';
      break;
    }
    case 'block': {
      f.blockT += dt;
      f.vx -= f.vx * Math.min(1, 9 * dt); // a blow on the guard slides him back a step, no further
      if (ax && !f.target) f.facing = Math.sign(ax); // the guard turns with him
      act(f, input, ax);
      if (f.state === 'block' && !input.down('block')) f.state = 'move';
      break;
    }
    case 'roll': {
      const k = f.t / ROLL_TIME;
      f.vx = f.rollDir * ROLL_SPEED * (f.spec.dash ?? 1) * (0.98 - 0.84 * k * k); // away fast, then up on his feet
      f.vz = az * 200;
      if (k > 0.6 && (f.buffered === 'light' || f.buffered === 'heavy')) { // up out of the roll with a blow
        f.buffered = null;
        if (ax && !f.target) f.facing = Math.sign(ax);
        startMove(f, 'rising');
        f.vz = 0;
        break;
      }
      if (f.t >= ROLL_TIME) { f.state = 'move'; f.vx = 0; }
      break;
    }
    case 'hurt': {
      if (f.t >= f.hurtFor) f.state = 'move';
      break;
    }
    case 'attack': {
      const m = f.moves[f.move];
      const k = f.t / m.dur;
      if (m.quake && !f.quaked && k >= m.active[0]) { f.quaked = true; f.events.push({ type: 'quake', move: m }); }
      // Combos: a buffered press after 40% of the move chains into the next.
      if (k > 0.4 && f.buffered === 'light' && m.next) { startMove(f, m.next); f.buffered = null; break; }
      if (k > 0.4 && f.buffered === 'heavy' && m.heavyNext) { startMove(f, m.heavyNext); f.buffered = null; break; }
      // A foe thrown up can be followed: jump, and strike him in the air.
      if ((f.move === 'launcher' || f.move === 'lift') && f.hits.size && k > m.active[0] && f.buffered === 'jump') { f.buffered = null; f.state = 'jumpSquat'; f.t = 0; f.jumpDir = 0; f.chase = true; f.move = null; f.vx = 0; break; }
      // Once a blow has been struck he need not finish the swing: he can roll away
      // or bring up the guard. Powers and ultimates are seen through.
      if (grounded && m.active && k > m.active[1] && f.move !== 'power' && f.move !== 'ultimate') {
        if (f.buffered === 'dodge') { startRoll(f, ax); break; }
        if (input.down('block')) { startBlock(f, ax); break; }
      }
      if (m.release !== undefined && !f.released && k >= m.release) {
        f.released = true;
        if (f.move === 'power') { f.powerCd = m.cooldown; f.events.push({ type: 'bolt', from: handWorld(f, 'R') }); }
        if (f.move === 'ultimate') f.events.push({ type: 'ultimate' });
      }
      // Step into heavy blows and kicks.
      const step = m.step ?? { light3: 120, finisher: 120, heavy: 90, frontKick: 160 }[f.move] ?? 0;
      f.vx = k < (m.stepTo ?? 0.5) ? f.facing * step : 0;
      if (m.rush) f.vx = k > m.active[0] && k < m.active[1] ? f.facing * m.rush : 0;
      if (k >= 1) { f.state = 'move'; f.move = null; f.released = false; }
      break;
    }
    case 'fall': {
      // Knocked down: in the air, flat on the floor, then up again.
      f.vz = 0;
      if (!grounded) break;
      f.vx -= f.vx * Math.min(1, 7 * dt);
      if (f.downT === 0) f.invuln = DOWN_TIME + RISE_TIME + 0.15;
      f.downT += dt;
      if (f.downT >= DOWN_TIME + RISE_TIME) { f.state = 'move'; f.t = 0; f.fall = null; f.vx = 0; }
      break;
    }
    case 'dead':
      f.vz = 0;
      if (grounded) { f.vx -= f.vx * Math.min(1, 6 * dt); f.downT = (f.downT ?? 0) + dt; }
      break;
  }

  // Physics.
  if (f.y > 0) f.impactVy = f.vy;
  f.vy += GRAVITY * dt;
  f.x += f.vx * dt;
  f.z = Math.min(field.depth, Math.max(0, f.z + f.vz * dt));
  f.y = Math.max(0, f.y - f.vy * dt);
  if (f.y === 0 && f.vy > 0) f.vy = 0;
  f.x = Math.min(field.maxX, Math.max(field.minX, f.x));

  // Walk and run cycles run on distance travelled so the feet stay planted.
  const along = f.vx * f.facing * PX;
  const deep = Math.abs(f.vz) * 0.0118;
  const stride = (f.running ? 0.78 / 0.36 : 0.36 / 0.6) * f.body.info.leg;
  f.walkSpeed = Math.abs(along) > 0.1 ? along : deep;
  if (f.state === 'move') f.phase += (f.walkSpeed * dt) / stride;
  showFighter(f, dt);
}

const POSE_RATE = { attack: 140, airAttack: 40, jumpSquat: 32, land: 26, air: 13, roll: 22, hurt: 34, block: 24, dead: 14, move: 18 };

function showFighter(f, dt) {
  // Unseen steps don't pose him; fresh() does, when a blow needs to know where his
  // body is. A fall's own motion goes on every step.
  if (f.fall && dt) fallOn(f, dt);
  dt = due(f, dt);
  f.late = !dt;
  if (dt) { place(f, dt); dress(f, dt); }
}
/** Bring a body that was left unposed up to this step. (The cloth can wait.) */
function fresh(f) {
  if (f.late) atOnce(() => { const dt = due(f, 0); f.late = false; f.cloth ??= {}; f.cloth.owed = Math.min((f.cloth.owed ?? 0) + dt, 0.25); if (dt) place(f, dt); });
}
function place(f, dt) {
  f.flash = Math.max(0, f.flash - dt);
  for (const m of f.mats) m.emissive.copy(f.flashColor).multiplyScalar(f.flash > 0 ? 0.26 * (f.flash / f.flashFor) : 0);
  f.turn += ((f.yaw ?? (f.facing * Math.PI) / 2) - f.turn) * (1 - Math.exp(-18 * dt)); // yaw: turned by hand, on the selection screen
  if (f.fall) { showFall(f, dt); return; }
  const target = currentPose(f);
  const moving = f.state === 'move' && Math.abs(f.walkSpeed) > 0.25;
  f.shown = lerpPose(f.shown, target, 1 - Math.exp(-(moving ? 26 : POSE_RATE[f.state]) * dt));
  f.body.apply(f.shown);

  // Somersaults, rolls and falling down.
  const hip = f.body.info.hipY;
  if (f.state === 'air' && f.flip) f.spin = f.flip * 360 * Math.min(1, Math.max(0, (f.airT / AIR_TIME - 0.12) / 0.76));
  else if (f.state === 'roll') f.spin = f.rollDir * f.facing * 360 * tumble(f.t / ROLL_TIME);
  else f.spin = 0;
  f.body.setSpin(f.spin, f.state === 'roll' ? hip * 0.42 : hip * 0.95);

  const m = f.state === 'attack' ? f.moves[f.move] : null, k = m ? f.t / m.dur : 0;
  let round = 0, hop = 0;
  if (m?.turn) { const u = Math.min(1, Math.max(0, (k - m.turn[0]) / (m.turn[1] - m.turn[0]))); round = (u * u * (3 - 2 * u) * m.turn[2] * Math.PI) / 180; }
  if (m?.hop) { const u = Math.min(1, Math.max(0, (k - m.hop[0]) / (m.hop[1] - m.hop[0]))); hop = 4 * u * (1 - u) * m.hop[2] * f.heightScale; }
  if (m) { const w = leftOver(f); if (w > 0) { round += f.from.round * w; hop += f.from.hop * w; } }
  f.round = round;
  f.hopped = hop;
  f.body.root.rotation.y = f.turn + round * f.facing;
  f.body.root.position.set(...toMetres(f.x, -f.y, f.z));
  f.body.root.position.y += (f.lift ?? 0) + hop;
  f.body.root.updateMatrixWorld(true);
  if (f.state === 'roll') keepLow(f);
  if (f.weapon) {
    f.weapon.update(f.shown, 0);
    f.weapon.mesh.visible = !f.weaponAway;
    f.weapon.shield?.glow(aegisUp(f) ? Math.min(1, f.t * 14) : f.state === 'block' && f.blockT < REFLECT_BLOCK ? 0.55 : 0);
  }
}

/** Rolling, whatever part of him is lowest rests on the floor: he never floats over it. */
const ROLL_PARTS = [['hips', 0.13], ['neck', 0.1], ['head', 0.12], ['footL', 0.09], ['footR', 0.09], ['shinL', 0.07], ['shinR', 0.07], ['foreL', 0.06], ['foreR', 0.06]];
function keepLow(f) {
  let gap = Infinity;
  for (const [name, flesh] of ROLL_PARTS) gap = Math.min(gap, f.body.joint(name).y - flesh * f.heightScale);
  f.body.root.position.y -= gap;
  f.body.root.updateMatrixWorld(true);
}

/** How far over a roll has gone: he ducks first, goes over, and is up again before it ends. */
function tumble(k) {
  const u = Math.min(1, Math.max(0, (k - 0.08) / 0.74));
  return u + 0.55 * u * (1 - u) * (1 - 2 * u) * -1;
}

function fallOn(f, dt) {
  const grounded = f.y <= 0 && f.vy >= 0;
  const rising = f.state === 'fall' && grounded && f.downT > DOWN_TIME;
  updateFall(f, rising ? 'rise' : grounded ? 'lie' : 'air', dt, Math.max(0, f.impactVy));
}
function showFall(f, dt) {
  const grounded = f.y <= 0 && f.vy >= 0;
  f.body.apply(f.shown);
  f.body.root.rotation.y = f.turn + (f.fall.yaw * Math.PI) / 180;
  f.body.root.position.set(...toMetres(f.x, -f.y, f.z));
  layBody(f, dt, grounded);
  if (f.weapon) {
    f.weapon.update(f.shown, grounded ? f.fall.limp : 0);
    f.weapon.mesh.visible = !f.weaponAway;
    f.weapon.shield?.glow(0);
  }
}

function dress(f, dt) {
  f.cloth ??= {};
  dt = due(f.cloth, dt);
  if (!dt) return;
  f.vel.set(f.vx * PX, f.y > 0 ? -f.vy * PX : 0, 0);
  if (f.skirt) f.skirt.update(dt, f.vel);
  if (f.cape) f.cape.update(dt, f.vel, f.fall && f.y <= 0 ? Math.min(1, Math.abs(f.fall.spin) / 80) : 0);
  if (f.tail) f.tail.update(dt, f.vel);
}

function carried(f, pose) {
  const w = leftOver(f);
  return w > 0 ? lerpPose(pose, f.from.was, w) : pose;
}
function currentPose(f) {
  const { set } = f;
  if (f.carrying && f.state === 'move') return Math.abs(f.walkSpeed) > 0.1 ? set.carryWalk(f.phase, 1) : set.carry(f.time);
  if (f.act) return set.ATTACKS[f.act.pose](f.act.k); // a scripted gesture (an entrance)
  switch (f.state) {
    case 'jumpSquat': return set.CROUCH;
    case 'air': {
      const k = f.airT / AIR_TIME;
      if (f.flip && k > 0.08 && k < 0.82) return set.TUCK;
      return f.vy < 0 ? set.RISE : set.FALL;
    }
    case 'airAttack': {
      const m = f.moves[f.move];
      if (f.move === 'flyingKick') return carried(f, set.ATTACKS.flyingKick(Math.min(1, f.t / 0.35)));
      return carried(f, { ...set.ATTACKS[m.pose](Math.min(f.move === 'dive' ? 0.6 : 1, f.t / m.dur)), ...AIRBORNE });
    }
    case 'land': return set.CROUCH;
    case 'roll': { const k = f.t / ROLL_TIME; return k < 0.06 || k > 0.8 ? set.CROUCH : set.ROLL_TUCK; }
    case 'block': return set.BLOCK;
    case 'hurt': return f.t < f.hurtFor * 0.6 ? set.HURT : set.STANCE;
    case 'attack': return carried(f, set.ATTACKS[f.moves[f.move].pose](Math.min(1, f.t / f.moves[f.move].dur)));
    default:
      if (f.running && Math.abs(f.walkSpeed) > 0.25) return set.run(f.phase);
      if (Math.abs(f.walkSpeed) > 0.25) return set.walk(f.phase, Math.sign(f.walkSpeed));
      return set.idle(f.time);
  }
}

/** The knuckles of a hand: the lead (left) hand unless the move names the other. */
export function handWorld(f, side = 'L') {
  fresh(f);
  if (f.weapon) { const t = f.weapon.point(1); return { x: pixelX(t.x), y: pixelY(t.y), z: f.z }; }
  const p = f.body.joint('hand' + side).clone();
  const e = f.body.joint('fore' + side);
  p.addScaledVector(p.clone().sub(e).normalize(), 0.09 * f.heightScale);
  return { x: pixelX(p.x), y: pixelY(p.y), z: f.z };
}

/** The active hitbox this frame, or null. */
export function activeHitbox(f) {
  if (f.state !== 'attack' && f.state !== 'airAttack') return null;
  const m = f.moves[f.move];
  if (!m.active) return null;
  const k = f.t / m.dur;
  if (k < m.active[0] || k > m.active[1]) return null;
  fresh(f);
  const bash = f.weapon?.shield?.bash && SHIELD_MOVES.has(f.move);
  const sh = bash ? f.weapon.shield.at() : null;
  const h = m.at ? jointPx(f, m.at) : m.foot ? jointPx(f, 'footR') : bash ? { x: pixelX(sh.x), y: pixelY(sh.y) } : handWorld(f, m.hand);
  const r = m.radius * 0.81 * f.heightScale;
  // A blow connects anywhere along the shin or forearm, not just at the foot or
  // fist, so it still lands when the opponent is close.
  const extra = [];
  if (m.at) {
    const elbow = jointPx(f, 'fore' + m.at.slice(-1)), hip = jointPx(f, 'hips');
    extra.push({ x: elbow.x, y: elbow.y, r }, { x: hip.x + f.facing * 30, y: hip.y, r });
  } else if (m.foot) {
    const knee = jointPx(f, 'shinR');
    extra.push({ x: knee.x, y: knee.y, r: r * 0.8 }, { x: (knee.x + h.x) / 2, y: (knee.y + h.y) / 2, r: r * 0.8 }, { x: h.x + f.facing * 24, y: h.y, r: r * 0.85 });
  } else if (bash) {
    extra.push({ x: h.x + f.facing * 50, y: h.y, r: r * 1.1 }, { x: h.x - f.facing * 40, y: h.y, r });
  } else if (f.weapon) {
    // A weapon connects along its length, from the hands to the points.
    for (const k of [0.1, 0.4, 0.7]) { const t = f.weapon.point(k); extra.push({ x: pixelX(t.x), y: pixelY(t.y), r: r * 0.7 }); }
  } else {
    const elbow = jointPx(f, 'fore' + (m.hand ?? 'L'));
    extra.push({ x: elbow.x, y: elbow.y, r: r * 0.85 }, { x: (elbow.x + h.x) / 2, y: (elbow.y + h.y) / 2, r: r * 0.9 });
  }
  // A rising blow starts low in front of him: a long weapon's point is already over their heads.
  if (m.front) { const hip = jointPx(f, 'hips'); extra.push({ x: f.x + f.facing * m.front * f.heightScale, y: hip.y - 30, r }, { x: f.x + f.facing * m.front * 0.5 * f.heightScale, y: hip.y - 30, r }); }
  return { x: h.x, y: h.y, z: f.z, r, extra, move: m, name: f.move };
}

/** Hurt shapes, from the skeleton. */
export function fighterHurt(f) {
  const s = f.heightScale;
  const J = (k) => jointPx(f, k);
  const head = J('head');
  const out = [
    { kind: 'circle', c: { x: head.x, y: head.y - 22 * s }, r: 30 * s },
    { kind: 'capsule', a: J('hips'), b: J('neck'), r: 46 * s },
  ];
  for (const S of ['L', 'R']) {
    const knee = J('shin' + S);
    out.push({ kind: 'capsule', a: J('thigh' + S), b: knee, r: 24 * s }, { kind: 'capsule', a: knee, b: J('foot' + S), r: 17 * s });
  }
  return out;
}

/** Apply a hit from an attacker at `fromX`. Returns 'blocked', 'parried', 'hit' or null. */
/** Athena's power: for a moment nothing gets past the shield. */
export const aegisUp = (f) => f.spec.kit === 'wisdom' && f.state === 'attack' && f.move === 'power' && f.t < AEGIS_TIME;

export function hitFighter(f, dmg, kbx, kby, fromX) {
  if (f.state === 'dead' || f.invuln > 0) return null;
  if (f.isModPlayer && window.__ichorfallModState?.godMode) return null;
  const facingAttacker = Math.abs(fromX - f.x) < CLOSE || Math.sign(fromX - f.x) === f.facing;
  if (f.spec.kit === 'wisdom' && (aegisUp(f) || (f.state === 'block' && facingAttacker && f.blockT <= REFLECT_BLOCK))) {
    f.ichor = Math.min(ICHOR_MAX, f.ichor + 15);
    f.riposteT = RIPOSTE_TIME;
    return 'reflected';
  }
  // Tyr's Oath Ward: half of every blow is turned, and none stops him. Where it
  // came from is kept, so the battle can bind whoever broke the peace.
  if (f.ward > 0) {
    dmg *= 0.5;
    f.hp = Math.max(0, f.hp - dmg);
    f.bled = (f.bled ?? 0) + dmg;
    f.bledWay = Math.sign(f.x - fromX) || 1;
    (f.wardStruck ??= []).push(fromX);
    if (f.hp > 0) { flashFighter(f, 0xc8dcff, 0.15); return 'hit'; }
  }
  if (f.state === 'block' && facingAttacker) {
    if (f.blockT <= PERFECT_BLOCK) {
      f.riposteT = RIPOSTE_TIME;
      f.ichor = Math.min(ICHOR_MAX, f.ichor + 15);
      return 'parried';
    }
    f.hp = Math.max(Math.min(f.hp, 1), f.hp - dmg * 0.2); // a blow on the guard hurts, but never kills
    f.vx = -f.facing * 140;
    return 'blocked';
  }
  f.hp = Math.max(0, f.hp - dmg);
  f.bled = (f.bled ?? 0) + dmg; // the battle draws it
  f.bledWay = Math.sign(f.x - fromX) || 1;
  // Too strong to be stopped by a light blow once he has begun his own.
  if (f.hp > 0 && dmg < (f.spec.poise ?? 0) && f.state === 'attack') { flashFighter(f, 0xffe8c0, 0.12); return 'hit'; }
  const push = 100 / f.massKg;
  f.vx = Math.sign(f.x - fromX) * kbx * push;
  f.vy = kby * push;
  const down = kby <= KNOCKDOWN * (f.spec.footing ?? 1) || f.state === 'fall'; // a fighter struck while falling keeps falling
  f.state = f.hp <= 0 ? 'dead' : down ? 'fall' : 'hurt';
  if (f.state !== 'hurt') {
    f.downT = 0;
    f.impactVy = 0;
    beginFall(f, { forward: !facingAttacker, launch: down && Math.abs(kby) > Math.abs(kbx) * 1.5, heavy: Math.min(1, dmg / 120) });
    // A killing blow lifts him off his feet if it had any weight.
    if (f.state === 'dead' && dmg >= 24) { f.vy = Math.min(f.vy, -420); f.vx *= 1.2; }
  }
  f.t = 0;
  f.hurtFor = 0.35;
  f.move = null;
  f.flip = 0;
  f.running = false;
  return 'hit';
}

export function gainIchor(f, amount = 0) { // a blow with no value of its own adds nothing
  f.ichor = Math.min(ICHOR_MAX, f.ichor + amount);
}

export { ICHOR_MAX };
