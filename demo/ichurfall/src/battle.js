// A battle on the slopes of Olympus: waves of titans, then a 1v1 duel with
// the chapter's boss.
// Owns the battlefield, the combat rules, the camera and the HUD.

import { due } from './view.js';
import { keyLabel } from './input.js';
import { beginFall } from './fall.js';
import { createFighter, updateFighter, notePresses, activeHitbox, fighterHurt, hitFighter as strikeFighter, flashFighter, gainIchor, ICHOR_MAX, GRAVITY } from './fighter.js';
import { GAME_ICONS } from './gameicons.js';
import { createRaven, createRing, createWheel, createHound, createArrow, createRam, createSpiderling, createThicket, createLooseWeapon } from './weapon.js';
import { createAI } from './ai.js';
import { createTitan, updateTitan, titanHurt, titanHitbox, hitTitan as strikeTitan, parryTitan, tossPoint, rockGeometry, rockMaterial, stoneMap, TITANS } from './titans.js';
import { createRubble } from './rockshield.js';
import { createFx, updateFx, drawFx, addBolt, addSparks, addFlash, addSpray, addRing, addGlyph } from './fx.js';
import { sfxHit, sfxBlock, sfxFall, sfxRoar, sfxSwing, sfxThunder, sfxChime, sfxWave, sfxFire, sfxClank, sfxShatter, sfxQuake, sfxLift, fightVoice, loadFightVoices } from './audio.js';
import { createWave, warmWaves } from './water.js';
import { createPhalanx } from './phalanx.js';
import { createFire } from './fire.js';
import { createShock } from './shock.js';
import { createClouds } from './cloud.js';
import { createSky } from './sky.js';
import { createIchor } from './ichor.js';
import { createLanes } from './lanes.js';
import { REWARDS } from './catalog.js';
import { PX, FIELD_W, FIELD_DEPTH, toMetres, pixelX, pixelY } from './units.js';
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { createHud } from './hud.js';
import { createWings } from './wings.js';
import { rockMaterial as stoneSkin } from './stone.js';
import { clone as cloneRig } from 'three/addons/utils/SkeletonUtils.js';

const DEPTH = FIELD_DEPTH;
const shortcut = (k) => ['localhost', '127.0.0.1'].includes(location.hostname) && new URLSearchParams(location.search).has(k); // for testing
const DEPTH_TOLERANCE = 48; // how far apart in depth two bodies can be and still connect

// Ochosi's judgement: a foe his arrow has struck takes a third more from every
// blow while the mark lasts. Every hit on a fighter or titan passes through here.
let judgement = new Map(); // foe -> seconds of judgement left
const judged = (o) => (judgement.has(o) ? 1.33 : 1) * (o.stone > 0 ? 1.5 : 1); // stone (Medusa) cracks under every blow
const modState = () => window.__ichorfallModState ?? {};
const hitFighter = (f, dmg, kbx, kby, fromX) => {
  const m = modState();
  if (m.godMode && f.isModPlayer) return null;
  f.struckFrom = fromX;
  f.struckSeen = (f.struckSeen ?? 0) + 1;
  if (m.oneKill && !f.isModPlayer) {
    return strikeFighter(f, Math.max(f.maxHp ?? 9999, 999999), kbx, kby, fromX);
  }
  return strikeFighter(f, dmg * judged(f), kbx, kby, fromX);
};
const hitTitan = (e, move, fromX) => {
  const m = modState();
  if (m.oneKill) {
    return strikeTitan(e, { ...move, dmg: Math.max(e.maxHp ?? 9999, 999999), light: false }, fromX);
  }
  return strikeTitan(e, judged(e) === 1 ? move : { ...move, dmg: move.dmg * judged(e) }, fromX);
};

/**
 * versus: two players. Each runs a battle of their own on the same field, with
 * the other's god as the one to beat. The first (host) owns the camera, the
 * effects layer and the HUD; the second (guest, { guest: host }) borrows them.
 */
export function createBattle({ stage, spec, models, chapter, input, onEnd, boss = null, champion = null, place = null, options = {}, onBeaten = null, versus = null }) {
  const guest = versus?.guest ?? null;
  // Combat runs in floor-relative units (see units.js). screen() gives the spot
  // on the 1080-tall screen, for effects drawn over the scene.
  const screen = (p, z) => stage.project(...toMetres(p.x, p.y, z));
  const field = { depth: DEPTH, minX: 60, maxX: FIELD_W - 60, depthEnabled: true };
  const waveField = { ...field, minX: 360, maxX: FIELD_W - 360 };
  const player = createFighter(spec, models.get(spec));
  player.human = true;
  player.isModPlayer = !guest;
  player.x = FIELD_W * (guest ? 0.64 : 0.36);
  if (versus) { player.z = 110; if (guest) { player.facing = -1; player.turn = -Math.PI / 2; } }
  stage.add(player.body.root);
  // Horus's wings, folded away until the Falcon Dive.
  const wings = spec.kit === 'falcon' ? createWings(player.body, player.heightScale ?? 1, spec.id === 'sasabonsam') : null; // Sasabonsam's are black
  if (wings) stage.add(wings.root);
  stoneSkin();
  const foeKits = [boss?.spec.kit, champion?.spec.duel ? champion.spec.kit : null]; // the powers of whoever is fought in the duels
  if (spec.kit === 'sea' || foeKits.includes('sea')) warmWaves(stage.renderer, stage.scene, stage.camera);
  if (spec.kit === 'river') warmWaves(stage.renderer, stage.scene, stage.camera, true);
  // The titans' own fire: molten rocks and their bursts.
  const lava = createFire({ breaths: 0, bursts: 3, grounds: 2, trails: 4 });
  stage.add(lava.root);
  lava.root.children.forEach((o) => { o.visible = true; });
  stage.renderer.compile(stage.scene, stage.camera);
  lava.root.children.forEach((o) => { o.visible = false; });
  const fire = spec.kit === 'thunder' || spec.kit === 'lioness' || foeKits.includes('thunder') ? createFire() : null;
  const wild = spec.kit === 'trick' ? createFire({ breaths: 0, bursts: 6, grounds: 10, trails: 0, green: true }) : null;
  if (wild) { stage.add(wild.root); wild.root.children.forEach((o) => { o.visible = true; }); stage.renderer.compile(stage.scene, stage.camera); wild.root.children.forEach((o) => { o.visible = false; }); }
  let breath = null;
  if (fire) {
    stage.add(fire.root);
    fire.root.children.forEach((o) => { o.visible = true; });
    stage.renderer.compile(stage.scene, stage.camera);
    fire.root.children.forEach((o) => { o.visible = false; });
  }
  // Dust where bodies land and powers strike; spray where water does.
  const dust = createClouds(10, 14);
  stage.add(dust.root);
  dust.root.children.forEach((o) => { o.visible = true; });
  stage.renderer.compile(stage.scene, stage.camera);
  dust.root.children.forEach((o) => { o.visible = false; });
  const ichor = createIchor();
  stage.add(ichor.root);
  stage.renderer.compile(stage.scene, stage.camera);
  const rubble = chapter.waves.some((w) => w.stone) ? createRubble(stoneMap) : null;
  if (rubble) stage.add(rubble.root);
  const clouds = spec.kit === 'monkey' ? createClouds() : null;
  const monkey = { reach: 0, cloudT: 0, clones: [] };
  if (clouds) {
    stage.add(clouds.root);
    // His two copies are made now and kept out of sight, so nothing stalls later.
    for (let i = 0; i < 2; i++) {
      const f = createFighter(spec, models.get(spec));
      f.body.root.visible = false;
      f.body.root.scale.setScalar(0.94);
      f.body.root.traverse((o) => { o.castShadow = false; });
      stage.add(f.body.root);
      monkey.clones.push({ f, left: 0, think: 0, foe: null, pressed: new Set(), side: i ? 1 : -1 });
    }
    clouds.root.children.forEach((o) => { o.visible = true; });
    stage.renderer.compile(stage.scene, stage.camera);
    clouds.root.children.forEach((o) => { o.visible = false; });
  }
  function raised() {
    const s = createSky(stoneMap), shown = [];
    stage.add(s.root);
    s.root.traverse((o) => { if (!o.visible) { o.visible = true; shown.push(o); } });
    stage.renderer.compile(stage.scene, stage.camera);
    for (const o of shown) o.visible = false;
    return s;
  }
  const sky = foeKits.includes('sky') ? raised() : null;   // Atlas's (or Crius's), against you
  const mine = spec.kit === 'sky' ? raised() : null;        // and in your hands
  const lanes = (champion && !champion.spec.duel) || spec.kit === 'spear' ? createLanes() : null; // Iapetus's
  if (lanes) {
    stage.add(lanes.root);
    const shown = [];
    lanes.root.traverse((o) => { if (!o.visible) { o.visible = true; shown.push(o); } });
    stage.renderer.compile(stage.scene, stage.camera);
    for (const o of shown) o.visible = false;
  }
  const shock = spec.kit === 'storm' || sky || mine ? createShock() : null;
  if (shock) { stage.add(shock.root); shock.root.children.forEach((o) => { o.visible = true; }); stage.renderer.compile(stage.scene, stage.camera); shock.root.children.forEach((o) => { o.visible = false; }); }
  const phalanx = spec.kit === 'wisdom' ? createPhalanx() : null;
  if (phalanx) { stage.add(phalanx.mesh); stage.renderer.compile(stage.scene, stage.camera); }
  const fx = guest ? guest.fx : createFx(stage.overlay);

  const b = {
    field, player, titans: [], projectiles: [], place,
    wave: -1, waveT: 0, coins: 0, freeze: 0, endT: null, result: null, time: 0,
    ridges: [], ripple: null, night: 0, lift: 0,
    phase: 'waves', boss: null, ai: null, introT: 0, blind: 0, bossSpec: boss?.spec ?? null,
    hud: guest ? guest.battle.hud : createHud(spec, input.keys, options.hints !== false && !versus, versus ? versus.foe : null), lastIchorFull: false,
    versus: !!versus,
  };
  if (versus) { b.phase = 'duel'; field.depthEnabled = false; }

  function nextWave() {
    b.wave += 1;
    b.waveT = 0;
    const w = chapter.waves[b.wave];
    let i = 0;
    for (const [kind, count] of Object.entries(w)) for (let n = 0; n < count; n++, i++) {
      const fromLeft = b.wave >= 2 && n % 3 === 2;
      const x = fromLeft ? -160 - n * 60 : FIELD_W + 160 + i * 90;
      const t = createTitan(TITANS[kind], x, 30 + ((i * 67) % (DEPTH - 50)));
      b.titans.push(t);
      stage.add(t.body.root);
      if (t.wings) stage.add(t.wings.root);
    }
    sfxRoar();
    // One thing worth knowing as each of the next waves comes.
    if (options.hints !== false && b.wave > 0) {
      const k = (a) => keyLabel(input.keys[a][0]);
      const tip = [`Hold a direction to run. Then ${k('light')} rushes in, and ${k('heavy')} slides under.`, `${k('up')} + ${k('heavy')} throws a foe up. Follow with ${k('jump')}, then ${k('light')} ${k('light')} ${k('heavy')}.`, `Raise your guard (${k('block')}) just before a blow lands, then answer with ${k('heavy')}.`][b.wave - 1];
      if (tip) b.hud.tip(tip, 7);
    }
  }
  if (!versus) nextWave();
  // Developer shortcut: index.html?duel skips the waves and starts at the boss.
  const skipToChampion = champion && shortcut('champion');
  const skipToDuel = boss && shortcut('duel');

  // Delayed effects run on the battle clock, so they pause with the game and
  // never fire after the battle has closed.
  const timers = [];
  function later(delay, fn) { timers.push({ at: b.time + delay, fn }); }

  // Fighters cry out as their state changes: a grunt with a heavy blow, a cry
  // when hurt, a scream when knocked down or killed, a battle cry with the
  // ultimate. The titans of the waves speak less, and more quietly.
  function speak(o, dt) {
    const id = o.spec?.id ?? o.type?.id;
    if (!o.voiced) { o.voiced = true; loadFightVoices([id]); }
    o.hushT = Math.max(0, (o.hushT ?? 0) - dt);
    const was = o.saidState, move = o.saidMove;
    o.saidState = o.state;
    o.saidMove = o.move;
    if (was === undefined) return;
    const titan = !o.spec, gain = o === player ? 1 : titan ? 0.6 : 0.9;
    let kind = null;
    if (o.state !== was) {
      if (o.state === 'dead') kind = 'death';
      else if (o.state === 'fall') kind = 'down';
      else if (o.state === 'hurt' || (titan && (o.state === 'stagger' || o.state === 'airborne'))) kind = o.hushT > 0 || Math.random() > (titan ? 0.35 : 0.8) ? null : 'hurt';
      else if (titan && (o.state === 'windup' || (o.state === 'strike' && o.dive))) {
        // A heavy blow or a Fury's dive coming: one titan at a time roars it, the others may grunt.
        if ((o.attack || o.dive) && b.time >= (b.roarAt ?? 0) && Math.random() < 0.6) kind = 'cry';
        else kind = Math.random() < 0.2 ? 'effort' : null;
      }
    }
    if (!titan && (o.state === 'attack' || o.state === 'airAttack') && o.move && (o.move !== move || o.state !== was)) {
      if (o.move === 'ultimate') kind = 'cry';
      else if (o.move === 'power') kind = Math.random() < 0.7 ? 'effort' : null;
      else if (!o.move.startsWith('light')) kind = Math.random() < 0.45 ? 'effort' : null;
      else kind = Math.random() < 0.12 ? 'effort' : null;
    }
    if (!kind || (kind === 'effort' && o.hushT > 0)) return;
    if (!fightVoice(id, kind, gain)) return;
    if (kind === 'hurt' || kind === 'effort') o.hushT = 0.6;
    if (titan && kind === 'cry') b.roarAt = b.time + 5;
  }

  /** A throw: f seizes the nearest foe ahead, lifts him, and hurls him at whoever stands behind. */
  function grapple(f, foes) {
    const m = f.state === 'attack' && f.moves[f.move], k = m ? f.t / m.dur : 0;
    if (m && f.move === 'grab' && k >= m.catch[0] && k <= m.catch[1]) {
      const reach = 165 * f.heightScale;
      const v = foes.filter((o) => {
        const ahead = (o.x - f.x) * f.facing;
        if (ahead < -30 || ahead > reach + (o.spec ? 40 * ((o.spec.heightScale ?? 1) - 1) : 0) || o.y > 30 || (b.phase !== 'duel' && Math.abs(o.z - f.z) > DEPTH_TOLERANCE)) return false;
        if (o.spec) return !['dead', 'fall', 'roll', 'jumpSquat'].includes(o.state) && !(o.invuln > 0) && !(o.state === 'attack' && o.move === 'ultimate');
        return o.entered && !['dead', 'down', 'rise', 'airborne'].includes(o.state);
      }).sort((p, q) => Math.abs(p.x - f.x) - Math.abs(q.x - f.x))[0];
      if (v) {
        f.move = 'toss'; f.t = 0; f.hits = new Set(); f.buffered = null; f.vx = 0;
        f.invuln = Math.max(f.invuln, f.moves.toss.dur);
        f.held = { v, x: v.x, up: false, high: (v.spec?.massKg ?? v.type.massKg) > 200 ? 70 : 215 * f.heightScale };
        if (v.guard) { v.guard = false; v.shatter = f.facing; }
        sfxBlock();
        b.freeze = 0.06;
      }
      return;
    }
    if (!f.held) return;
    const h = f.held, v = h.v;
    if (!m || f.move !== 'toss' || v.state === 'dead') { f.held = null; return; } // broken off: he drops where he is
    const u = Math.min(1, Math.max(0, (k - m.lift) / (0.42 - m.lift))), e = u * u * (3 - 2 * u);
    v.vx = v.vz = 0;
    v.z = f.z;
    if (k < m.lift) { // in his hands, on his feet
      v.state = v.spec ? 'hurt' : 'stagger'; v.t = 0; v.hurtFor = v.staggerFor = 0.5; v.move = null; v.buffered = null; v.running = false;
      v.x += (f.x + f.facing * 105 * f.heightScale - v.x) * 0.3;
      h.x = v.x;
      return;
    }
    if (!h.up) { h.up = true; v.state = v.spec ? 'fall' : 'airborne'; v.t = 0; v.downT = 0; v.downFor = 0.9; v.impactVy = 0; beginFall(v, { launch: true, heavy: 0.4 }); }
    const p = Math.min(1, (k - m.lift) / (m.let - m.lift)), size = f.heightScale;
    let way = f.facing;
    if (m.way === 'slam') { // to the chest, then down hard in front
      const d = Math.max(0, (k - 0.44) / (m.let - 0.44));
      v.x = h.x + (f.x + f.facing * (70 + 70 * d) - h.x) * e;
      v.y = Math.max(1, Math.min(h.high, 130 * size) * e * (1 - d * d));
    } else if (m.way === 'over') { // up and back over his head
      v.x = f.x + f.facing * 105 * size * Math.cos(Math.PI * p);
      v.y = Math.max(1, h.high * Math.sin(Math.PI * Math.min(0.8, p)));
      way = -f.facing;
    } else if (m.way === 'swing') { // right round him by the belt, into anyone near
      const a = 2 * Math.PI * p * p * (3 - 2 * p);
      v.x = f.x + f.facing * 125 * size * Math.cos(a);
      v.z = Math.min(field.depth, Math.max(0, f.z - 60 * Math.sin(a)));
      v.y = Math.max(1, Math.min(h.high, 90 * size) * e);
      if (!v.spec) v.bowl ??= { t: 1.2, by: new Set([v]) };
    } else {
      v.x = h.x + (f.x + f.facing * 26 - h.x) * e;
      v.y = Math.max(1, h.high * e);
    }
    v.vy = 0;
    if (k < m.let) return;
    f.held = null;
    v.z = f.z;
    const from = v.x - way * 80;
    const might = f === player ? player.might : f.damageScale;
    if (v.spec) { if (hitFighter(v, m.dmg * might, m.kb[0], m.kb[1], from) !== 'hit') v.vx = way * 500; }
    else { hitTitan(v, { ...m, dmg: m.dmg * might, kb: [m.kb[0], m.kb[1]] }, from); v.vx = way * m.kb[0] * Math.min(1, 130 / v.type.massKg); v.bowl = { t: 0.7, by: new Set([v]) }; }
    if (f === player) gainIchor(player, m.ichor);
    const at = screen({ x: v.x, y: -v.y - 60 }, f.z);
    addFlash(fx, at.x, at.y, 100, 0xfff1c0);
    fx.shake = Math.max(fx.shake, 14);
    sfxHit(1);
    if (m.way === 'slam') {
      const g = toMetres(v.x, 0, f.z), low = screen({ x: v.x, y: -6 }, f.z);
      for (let i = 0; i < 3; i++) dust.puff([g[0] + (i - 1) * 0.34, 0.12, g[2] + 0.1], 0.8, 0x9a968c);
      addRing(fx, low.x, low.y, 160, 0xe8dcc4, 0.3, 0.3);
      sfxQuake(0.5);
    }
  }
  /** A titan thrown bowls over the ones behind him. */
  function bowlOver(dt) {
    for (const v of b.titans) {
      if (!v.bowl) continue;
      v.bowl.t -= dt;
      if (v.bowl.t <= 0 || v.state !== 'airborne') { v.bowl = null; continue; }
      for (const o of b.titans) {
        if (v.bowl.by.has(o) || ['dead', 'down'].includes(o.state) || Math.abs(o.x - v.x) > 110 || Math.abs(o.z - v.z) > DEPTH_TOLERANCE * 1.3) continue;
        v.bowl.by.add(o);
        hitTitan(o, { dmg: 20 * player.might, kb: [320, -180], knockdown: true }, v.x - Math.sign(v.vx) * 60);
        sfxHit(0.8);
        fx.shake = Math.max(fx.shake, 12);
      }
    }
  }

  /** The god comes down out of a dive: the floor jumps, and whoever stands near goes over. */
  function plunge() {
    const x = player.x + player.facing * 60, m = toMetres(x, 0, player.z);
    for (let i = 0; i < 3; i++) dust.puff([m[0] + (i - 1) * 0.34, 0.12, m[2] + 0.1], 0.8, 0x9a968c);
    const at = screen({ x, y: -6 }, player.z);
    addRing(fx, at.x, at.y, 170, 0xe8dcc4, 0.3, 0.3);
    fx.shake = Math.max(fx.shake, 16);
    sfxQuake(0.5);
    scorch((o) => !player.hits.has(o) && (o.y ?? 0) < 60 && Math.abs(o.x - x) < 190 && (b.phase === 'duel' || Math.abs(o.z - player.z) < DEPTH_TOLERANCE * 1.4), 18, [260, -320], 'stone', player.x);
  }

  /** The nearest titan drawn back to strike, for the guard to go up against. */
  function threat() {
    let best = null, near = 460;
    for (const t of b.titans) {
      if ((t.state !== 'windup' && t.state !== 'strike') || Math.abs(t.z - player.z) > DEPTH_TOLERANCE) continue;
      const d = Math.abs(t.x - player.x);
      if (d < near) { near = d; best = t; }
    }
    return best;
  }

  const eye = {}; // the camera and the bars, brought up to date once a picture
  function update(dt) {
    b.time += dt;
    phalanx?.update(dt);
    lava.update(dt);
    if (wild) wild.update(dt);
    dust.update(dt);
    ichor.update(b.freeze > 0 ? dt * 0.25 : dt);
    rubble?.update(dt);
    fire?.update(dt);
    shock?.update(dt);
    sky?.update(dt);
    mine?.update(dt);
    lanes?.update(dt);
    if (clouds) { clouds.update(dt); updateMonkey(dt); }
    if (breath) updateBreath(dt);
    for (let i = timers.length - 1; i >= 0; i--) {
      if (timers[i].at <= b.time) { const { fn } = timers[i]; timers.splice(i, 1); fn(); }
    }
    if (b.freeze > 0) { b.freeze -= dt; notePresses(player, input); if (!guest) { updateFx(fx, dt * 0.25); stage.frame(b, fx, dt); } return; }

    // In the waves the god keeps clear of the edges, so titans never queue out of sight.
    if (wings) steerDive(dt);
    if (spec.kit === 'underworld') steerUnder(dt);
    if (spec.kit === 'war') { warRage(dt); steerRush(dt); }
    if (spec.kit === 'horn') { ikeTick(dt); steerCharge(dt); }
    if (spec.kit === 'lioness') lionTick(dt);
    if (spec.kit === 'oath') oathTick(dt);
    if (ravens.length) updateRavens(dt);
    if (forged.length) updateForged(dt);
    if (hound) updateHound(dt);
    if (arrows.length) updateArrows(dt);
    if (judgement.size) updateMarks(dt);
    if (plague || sick.size) updatePlague(dt);
    if (spec.kit === 'ram') { watchGuilt(); if (rams.length) updateRams(dt); }
    if (flying.length || spiders.length || webbed.size) updateWebs(dt);
    if (ghosts.length || blaze) updateTricks(dt);
    if (spec.kit === 'lotus') steerRide(dt);
    player.threat = threat();
    const wasRolling = player.state === 'roll', wasRunning = player.running;
    updateFighter(player, input, dt, b.phase === 'waves' ? waveField : field);
    if (!clouds && player.state === 'roll' && !wasRolling) dust.puff(toMetres(player.x - player.rollDir * 20, -20, player.z), 0.5, 0x9a968c);
    if (player.running && !wasRunning && player.y <= 0) dust.puff(toMetres(player.x - player.facing * 30, -12, player.z), 0.4, 0x9a968c);
    if (player.slam) { player.slam = false; plunge(); }
    if (wings) wings.update(wingsOpen(), b.time);
    for (const ev of player.events) handleEvent(ev);
    if ((player.state === 'attack' || player.state === 'airAttack') && player.t < 1 / 60 + 1e-6) sfxSwing();

    for (const t of b.titans) {
      updateTitan(t, player, b.titans, dt, field);
      if (t.toss) { t.toss = false; tossRock(t); }
    }
    // Titans enter from off screen; keep them inside the field once they are in.
    for (const t of b.titans) if (t.x > 0 && t.x < FIELD_W) t.entered = true;
    for (const t of b.titans) if (t.entered) t.x = Math.min(field.maxX + 40, Math.max(field.minX - 40, t.x));

    if (versus) updateVersus(dt);
    else if (b.phase === 'champion') updateChampion(dt);
    else if (b.phase !== 'waves') updateDuel(dt);
    combat();
    if (b.boss) duelCombat();
    grapple(player, b.boss ? [...b.titans, b.boss] : b.titans);
    if (b.boss && !versus) grapple(b.boss, [player]);
    bowlOver(dt);
    updateProjectiles(dt);
    const theirs = versus ? null : b.boss; // in versus each battle looks after its own god
    for (const o of [player, theirs, ...b.titans]) if (o?.fall?.thud) thud(o);
    for (const t of b.titans) if (t.shield) shieldFeedback(t);
    for (const o of [player, theirs, ...b.titans]) if (o) bleed(o, dt);
    for (const o of [player, theirs, ...b.titans]) if (o) speak(o, dt);
    if (!guest) updateFx(fx, dt);

    // Clean up the fallen and pay out.
    for (const t of b.titans) {
      if (t.state === 'dead' && !t.paid) { t.paid = true; b.coins += t.type.coins; if (t.type.glow) lava.burst(toMetres(t.x, -60, t.z)); }
    }
    b.titans = b.titans.filter((t) => {
      if (t.state === 'dead' && t.deadT > 1.9) { stage.remove(t.body.root); if (t.wings) stage.remove(t.wings.root); return false; }
      return true;
    });

    if (b.phase === 'waves' && b.titans.length === 0 && b.endT === null) {
      b.coins += REWARDS.waveClear;
      if (b.wave + 1 < chapter.waves.length) nextWave();
      else if (champion) (champion.spec.duel ? startDuel(champion.spec) : startChampion());
      else if (boss && b.phase === 'waves') startDuel();
      else if (!boss) { b.endT = 1.4; b.result = 'victory'; }
    }
    if (player.isModPlayer && modState().godMode) {
      player.hp = player.maxHp;
      if (player.state === 'dead') player.state = 'idle';
    }
    if (player.state === 'dead' && b.endT === null && !(player.isModPlayer && modState().godMode)) { b.endT = 0.85; b.result = 'defeat'; }
    if (b.endT !== null) {
      b.endT -= dt;
      if (b.endT <= 0) { b.endT = Infinity; b.hud?.clearBanner?.(); onEnd({ won: b.result === 'victory', coins: b.coins, wave: b.wave + 1, boss: b.boss ? b.boss.spec.name : null, bossId: b.boss?.spec.id ?? null, time: b.time, health: Math.max(0, player.hp / player.maxHp) }); }
    }

    const ichorFull = player.ichor >= ICHOR_MAX;
    if (ichorFull && !b.lastIchorFull) sfxChime();
    b.lastIchorFull = ichorFull;

    if (!guest) fx.white = b.blind;
    if (mine) updateMySky(dt);
    if (!guest || myNight > 0.01) fx.night += (Math.max(b.night, myNight) - fx.night) * Math.min(1, dt * 7);
    (mine && myNight > 0.01 ? mine : sky ?? mine)?.night(fx.night);
    if (guest) return;
    const shown = due(eye, dt);
    if (!shown) return;
    stage.frame(b, fx, shown);
    b.hud.update(b, chapter, shown);
  }

  /** Draw the overlay: call once a frame after the scene is rendered. */
  function draw() {
    fx.bars.length = 0;
    for (const t of b.titans) {
      if (t.hp >= t.maxHp || t.state === 'dead' || t.state === 'down') continue;
      const at = screen({ x: t.x, y: -t.y - t.type.height - 30 }, t.z);
      fx.bars.push({ x: at.x, y: at.y, w: 100, k: t.hp / t.maxHp });
    }
    fx.scale = stage.overlayScale();
    drawFx(fx);
  }

  function combat() {
    // God strikes titans.
    const hb = activeHitbox(player);
    if (hb) {
      for (const t of b.titans) {
        if (player.hits.has(t) || t.state === 'dead') continue;
        if (Math.abs(t.z - hb.z) > (hb.move.depth ?? DEPTH_TOLERANCE)) continue;
        if (!titanHurt(t).some((h) => strikes(hb, h))) continue;
        player.hits.add(t);
        const done = hitTitan(t, { ...hb.move, dmg: hb.move.dmg * player.might, light: hb.name.startsWith('light') }, player.x);
        if (done === 'blocked') { player.vx = -player.facing * 260; player.t = Math.max(player.t, hb.move.dur * 0.8); continue; } // the swing rebounds
        t.wound = { x: hb.x, y: hb.y };
        if (spec.kit === 'horn' && done) ikeGain(1);
        if (spec.kit === 'lioness' && done) lionStrike(t, hb.move.dmg * player.might);
        const killed = done && t.hp <= 0;
        gainIchor(player, hb.move.ichor);
        const heavy = hb.move.dmg >= 30;
        const at = screen(hb, hb.z);
        addSparks(fx, at.x, at.y, heavy ? 18 : 10);
        addFlash(fx, at.x, at.y, heavy ? 110 : 70, 0xfff1c0);
        fx.shake = heavy ? 18 : 8;
        b.freeze = heavy ? 0.09 : 0.05;
        sfxHit(heavy ? 1 : 0.7);
        if (killed) fx.shake = 22;
      }
    }
    // Titans strike the god.
    for (const t of b.titans) {
      const th = titanHitbox(t);
      if (!th || Math.abs(t.z - player.z) > DEPTH_TOLERANCE) continue;
      if (!fighterHurt(player).some((h) => overlaps(th, h))) continue;
      t.hitThisSwing = true;
      const r = hitFighter(player, t.type.damage, t.type.knockback[0], t.type.knockback[1], t.x);
      player.wound = { x: th.x, y: th.y };
      const at = screen(th, t.z);
      if (r === 'reflected') {
        hitTitan(t, { dmg: 34, kb: [640, -240] }, player.x);
        reflectFeedback(at);
      } else if (r === 'parried') { parryTitan(t); sfxChime(); addFlash(fx, at.x, at.y, 120, 0xcfe8ff); b.freeze = 0.12; }
      else if (r === 'blocked') { sfxBlock(); addSparks(fx, at.x, at.y, 6, 0xcfe8ff, 400); }
      else if (r === 'hit') { sfxHit(0.9); fx.shake = 14; b.freeze = 0.06; addSparks(fx, at.x, at.y, 8, 0xff9a6a); }
    }
  }

  // Blows on a Stoneshield's shield: they ring off it, or break it.
  function shieldFeedback(t) {
    if (t.clank) {
      t.clank = 0;
      const p = t.shield.getWorldPosition(new THREE.Vector3()), at = stage.project(p.x + t.facing * 0.2, p.y, p.z);
      addSpray(fx, at.x, at.y, 14, 0xe8e2d4, 620, t.facing > 0 ? 0 : Math.PI, 1.1);
      addRing(fx, at.x, at.y, 70, 0xd8d4c8, 0.18);
      dust.puff([p.x + t.facing * 0.15, p.y, p.z + 0.1], 0.45, 0x9a968c);
      fx.shake = Math.max(fx.shake, 7);
      b.freeze = Math.max(b.freeze, 0.05);
      sfxClank();
      b.clanks = (b.clanks ?? 0) + 1;
      if (b.clanks === 3 && !b.broke) b.hud.tip('Light blows bounce off. Break the shield with a heavy attack (K) or your power (L).');
    }
    if (t.shatter) {
      const way = t.shatter;
      t.shatter = 0;
      b.broke = true;
      rubble.shatter(t.shield, way);
      const p = t.shield.getWorldPosition(new THREE.Vector3()), at = stage.project(p.x, p.y, p.z);
      for (let i = 0; i < 4; i++) dust.puff([p.x + (Math.random() - 0.5) * 0.7, p.y + (Math.random() - 0.5) * 0.9, p.z + 0.1], 1.1, 0xa39d90);
      addRing(fx, at.x, at.y, 210, 0xf0e6d0, 0.32);
      addSpray(fx, at.x, at.y, 30, 0xe8e2d4, 900, way > 0 ? 0 : Math.PI, 2.2, 0.4);
      fx.shake = 26;
      b.freeze = Math.max(b.freeze, 0.13);
      sfxShatter();
    }
  }

  // What a wounded body loses: thrown off the place that was struck, and, once
  // he is down for good, spreading under him.
  function bleed(o, dt) {
    if (options.ichor === false) return;
    const kind = o.type?.ichor ?? o.spec?.ichor ?? 'gold', big = o.type ? 1.15 : o.heightScale;
    if (o.bled > 0) {
      const w = o.wound ?? chest(o), h = o.hp <= 0, tall = (o.fall && o.y < 60 ? 0.3 : 0.86) * (o.type?.height ?? 432 * o.heightScale);
      const off = Math.max(-46, Math.min(46, (w.x - o.x) * 0.65));
      const [x, y, z] = toMetres(o.x + off, Math.min(-12, Math.max(-o.y - tall, w.y)), o.z);
      if (o.bled > 3) ichor.splash([x, y, z + 0.3 * big], o.bledWay, kind, Math.min(1, (h ? 0.45 : 0) + o.bled / 95));
      o.bled = 0;
    }
    o.wound = null;
    if (o.hp <= 0 && o.y <= 2 && !o.pooled) {
      o.restT = (o.restT ?? 0) + dt;
      if (o.restT > 0.3) {
        o.pooled = true;
        const a = o.body.joint('hips').clone(), n = o.body.joint('neck');
        ichor.pool(a.x + (n.x - a.x) * 0.6, a.z + (n.z - a.z) * 0.6, kind, 0.72 * big);
      }
    }
  }

  // A body hits the floor.
  function thud(o) {
    const k = o.fall.thud * (o.kind === 'titan' ? 1.1 : 1);
    dust.puff(toMetres(o.x - 60, -16, o.z), 0.7 + 0.5 * k, 0xb9aa94);
    dust.puff(toMetres(o.x + 60, -16, o.z), 0.7 + 0.5 * k, 0xb9aa94);
    fx.shake = Math.max(fx.shake, 6 + 10 * k);
    sfxFall(k);
  }

  // --- Impacts: what a power looks like where it lands.
  // p is the point in floor units, dir the way the blow travelled (-1 or 1);
  // `on` is the body struck, which lights up.
  const IMPACT = { gaze: 0xc8f0a8, time: 0xffe2a8, oath: 0xc8dcff, horn: 0xffc060, web: 0xf2ecdc, hunt: 0xf0c060, ram: 0xf4f0ff, plague: 0xb07ad0, earth: 0xc8a46a, trick: 0x7dff9a, moon: 0xd6e8ff, truth: 0xffe08a, bite: 0xffe08a, seidr: 0xb8ff9a, valk: 0xfff4d8, iron: 0xff9a40, judge: 0xffd27a, linen: 0xf0e6c8, ring: 0xffd27a, rune: 0xfff0c0, raven: 0x9aa4c0, gale: 0xd8c6e8, war: 0xff6a40, soul: 0x9ff0d8, eye: 0xc6dcff, dive: 0xffe6a8, star: 0xbcd2ff, stone: 0xe6d6b8, bolt: 0xcfe8ff, hammer: 0xbfe0ff, water: 0xd8f0f2, fire: 0xffa040, sun: 0xffd36a, staff: 0xffe2a0, aegis: 0xffd98a, spear: 0xbcd2ff };
  function impact(kind, p, dir, on = null, big = false) {
    const c = IMPACT[kind], at = screen(p, p.z), m = toMetres(p.x, p.y, p.z);
    const back = dir > 0 ? Math.PI : 0, size = big ? 1.5 : 1;
    if (on) on.wound = { x: p.x, y: p.y };
    const water = kind === 'water';
    addFlash(fx, at.x, at.y, (water ? 90 : 170) * size, c);
    addRing(fx, at.x, at.y, (kind === 'bolt' ? 130 : 160) * size, c, 0.3);
    addSpray(fx, at.x, at.y, Math.round((water ? 26 : 22) * size), c, (water ? 620 : 900) * size, back, 1.1, water ? 0.5 : 0.32); // thrown back at the caster
    addSpray(fx, at.x, at.y, Math.round(12 * size), c, 600 * size, -Math.PI / 2, 1.5, 0.35);
    if (kind === 'bolt' || kind === 'hammer') {
      // Lightning crawls over the body it struck.
      const h = on?.type?.height ?? 432 * (on?.heightScale ?? 1);
      for (let i = 0; i < (big ? 9 : 6); i++) later(i * 0.05, () => {
        if (!on) return;
        const q = () => screen({ x: on.x + (Math.random() - 0.5) * 130, y: -on.y - h * (0.1 + 0.8 * Math.random()) * (on.fall ? 0.3 : 1) }, on.z);
        addBolt(fx, q(), q(), { width: 2.5, branches: 1, life: 0.1 });
      });
      if (kind === 'hammer') dust.puff(m, 0.8 * size, 0xc9d3dd);
    }
    if (water) { for (let i = 0; i < 3; i++) dust.puff([m[0] - dir * 0.12 * i, m[1] + 0.35 * (i - 1), m[2]], (1.1 + 0.25 * i) * size, 0xb9dadd); }
    if (kind === 'fire') lava.burst(m);
    if (kind === 'sun') { lava.burst(m); addRing(fx, at.x, at.y, 260, 0xfff1c0, 0.4); }
    if (kind === 'stone' || kind === 'star') for (let i = 0; i < 2; i++) dust.puff([m[0], m[1] + 0.3 * i, m[2] + 0.1], 1.0 * size, kind === 'star' ? 0x7f879a : 0x9a8d78);
    if (kind === 'staff') { dust.puff(m, 0.9 * size, 0xd8c8a8); addRing(fx, at.x, at.y, 90, 0xffffff, 0.2); }
    if (on?.kind === 'god') flashFighter(on, c, big ? 0.36 : 0.26);
    else if (on) { on.flash = big ? 0.24 : 0.18; on.flashColor = GLOW[kind]; }
    fx.shake = Math.max(fx.shake, big ? 26 : 16);
    b.freeze = Math.max(b.freeze, big ? 0.12 : 0.075);
    sfxHit(big ? 1 : 0.9);
  }
  const GLOW = Object.fromEntries(Object.entries(IMPACT).map(([k, c]) => [k, new THREE.Color(c).multiplyScalar(0.11)]));

  // The middle of a foe's chest, and the foe a power should fly at: the nearest
  // one ahead, whatever lane it is in.
  const chest = (o) => ({ x: o.x, y: -o.y - (o.kind === 'titan' ? (['down', 'rise'].includes(o.state) ? 50 : o.type.height * 0.6) : 262 * o.heightScale), z: o.z });
  const foes = () => (b.boss ? [b.boss] : b.titans.filter((t) => t.entered)).filter((o) => o.state !== 'dead');
  function nearestAhead(from, dir, far, lane = 170) {
    let best = null, score = 1e9;
    for (const o of foes()) {
      const d = (o.x - from.x) * dir;
      if (d < -20 || d > far || Math.abs(o.z - from.z) > lane) continue;
      const s = d + Math.abs(o.z - from.z) * 2 + (['down', 'rise'].includes(o.state) ? 260 : 0);
      if (s < score) { score = s; best = o; }
    }
    return best;
  }
  /** Bend a projectile's flight onto its target's chest. */
  function home(p, dt, speed) {
    const o = p.target;
    if (!o || o.state === 'dead') return;
    const c = chest(o), left = Math.max(0.03, Math.abs(c.x - p.x) / speed);
    const k = Math.min(1, dt / left);
    p.y += (c.y - p.y) * k;
    p.z += (c.z - p.z) * k;
  }
  /** Does a ball at p touch this foe? */
  const touches = (p, r, o) => Math.abs(o.z - p.z) < DEPTH_TOLERANCE * 1.5 && (o.kind === 'titan' ? titanHurt(o) : fighterHurt(o)).some((h) => overlaps({ x: p.x, y: p.y, r }, h));
  /** Back a ball out along its path until it only just touches, so it stops at the skin. */
  function atSkin(p, dir, r, o) {
    const q = { x: p.x, y: p.y, z: p.z };
    for (let i = 0; i < 12 && touches(q, r, o); i++) q.x -= dir * 6;
    q.x += dir * 6;
    return q;
  }

  // --- Cinder Spawn: a molten rock, lobbed at where the god will be.
  function tossRock(t) {
    const h = tossPoint(t);
    const p = { owner: 'lava', from: t, x: pixelX(h.x), y: pixelY(h.y), z: t.z, life: 3, back: false };
    aimRock(p, player.x + player.vx * 0.22, -150, player.z, Math.min(1.15, Math.max(0.72, Math.abs(player.x - t.x) / 700)));
    p.stone = lava.throwStone(toMetres(p.x, p.y, p.z), [t.facing, 0, 0], new THREE.Mesh(rockGeometry(), rockMaterial()));
    b.projectiles.push(p);
    sfxSwing();
    sfxFire(0.4);
  }

  const ROCK_G = 1500;
  function aimRock(p, x, y, z, time) {
    p.vx = (x - p.x) / time;
    p.vz = (z - p.z) / time;
    p.vy = (y - p.y - 0.5 * ROCK_G * time * time) / time;
  }

  function updateRock(p, dt) {
    p.vy += ROCK_G * dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.z += p.vz * dt;
    const len = Math.hypot(p.vx, p.vy) || 1;
    p.stone.move(toMetres(p.x, Math.min(-14, p.y), p.z), [p.vx / len, -p.vy / len, 0]);
    const me = { x: p.x, y: p.y, r: 34 };
    let end = p.y > -16 || p.life <= 0, struck = null;
    if (p.back) {
      const t = b.titans.find((q) => q.state !== 'dead' && Math.abs(q.z - p.z) < DEPTH_TOLERANCE * 1.6 && titanHurt(q).some((h) => overlaps(me, h)));
      if (t) { hitTitan(t, { dmg: 60, kb: [520, -320] }, p.x - Math.sign(p.vx) * 50); gainIchor(player, 8); struck = t; end = true; }
      const by = p.from.boss;
      if (!t && by && by.state !== 'dead' && fighterHurt(by).some((h) => overlaps(me, h))) { hitFighter(by, 50, 420, -200, p.x - p.vx); struck = by; end = true; }
    } else if (Math.abs(p.z - player.z) < DEPTH_TOLERANCE && fighterHurt(player).some((h) => overlaps(me, h))) {
      const r = hitFighter(player, p.from.type.damage, 340, -60, p.x - p.vx);
      const at = screen({ x: p.x, y: p.y }, p.z);
      if (r === 'reflected') {
        // Back to the one that threw it.
        reflectFeedback(at);
        p.back = true;
        p.life = 2.5;
        aimRock(p, p.from.x, -160, p.from.z, Math.max(0.35, Math.abs(p.from.x - p.x) / 1400));
        return;
      }
      if (r) {
        end = true;
        if (r === 'hit') struck = player;
        else { (r === 'parried' ? sfxChime : sfxHit)(0.5); if (r === 'parried') addFlash(fx, at.x, at.y, 110, 0xcfe8ff); }
      }
    }
    if (!end) return;
    p.life = 0;
    p.stone.end();
    sfxFire(0.45);
    if (struck) { impact('fire', p, Math.sign(p.vx), struck); return; }
    lava.burst(toMetres(p.x, Math.min(-40, p.y), p.z));
    const at = screen({ x: p.x, y: Math.min(-30, p.y) }, p.z);
    addSparks(fx, at.x, at.y, 14, 0xffa040, 560);
    if (p.y > -20) dust.puff(toMetres(p.x, -20, p.z), 0.8, 0x8a7a6c);
  }

  // --- Athena: what hits the aegis goes back the way it came.
  function reflectFeedback(at) {
    sfxChime();
    sfxHit(0.8);
    addFlash(fx, at.x, at.y, 170, 0xffd98a);
    addSparks(fx, at.x, at.y, 22, 0xffe2a0, 800);
    fx.shake = 14;
    b.freeze = 0.14;
  }

  function wisdomEvent(ev) {
    if (ev.type === 'bolt') {
      // The raised shield bursts outward.
      const sh = player.weapon.shield.at();
      const at = stage.project(sh.x, sh.y, sh.z);
      addFlash(fx, at.x, at.y, 190, 0xffd98a);
      addSparks(fx, at.x, at.y, 26, 0xffe2a0, 900);
      fx.shake = 14;
      sfxHit(0.9);
      sfxChime();
      const ahead = (x) => (x - player.x) * player.facing;
      for (const t of b.titans) {
        if (t.state === 'dead' || Math.abs(t.z - player.z) > DEPTH_TOLERANCE * 1.6) continue;
        const d = ahead(t.x);
        if (d > -60 && d < 330) { hitTitan(t, { dmg: 28, kb: [820, -200] }, player.x); gainIchor(player, 5); impact('aegis', { ...chest(t), x: t.x - player.facing * t.type.radius }, player.facing, t); }
      }
      const f = b.boss;
      if (f && f.state !== 'dead' && ahead(f.x) > -40 && ahead(f.x) < 320 && f.y < 160) {
        const r = hitFighter(f, 48, 640, -120, player.x);
        strikeFeedback(r, { x: f.x, y: -f.y - 220, z: f.z, move: { dmg: 30 } }, f, player);
        if (r === 'hit') { gainIchor(player, 6); impact('aegis', { ...chest(f), x: f.x - player.facing * 50 }, player.facing, f); }
      }
    }
    if (ev.type === 'ultimate') {
      // Phalanx: ranks of ghostly spears break out of the ground, moving outward.
      fx.flash = 0.45;
      sfxThunder(true);
      const x0 = player.x, hit = new Set(), stop = {};
      for (let i = 0; i < 10; i++) later(i * 0.075, () => {
        for (const dir of [-1, 1]) {
          const x = x0 + dir * (120 + i * 125);
          if (x < -60 || x > FIELD_W + 60 || stop[dir]) continue;
          phalanx.rank(x, dir);
          for (const t of b.titans) {
            if (t.state === 'dead' || hit.has(t) || Math.abs(t.x - x) > 95) continue;
            hit.add(t);
            hitTitan(t, { dmg: 92, kb: [160, -860] }, x0);
            impact('spear', { ...chest(t), y: -90 }, dir, t);
          }
          const f = b.boss;
          if (f && f.state !== 'dead' && !hit.has(f) && Math.abs(f.x - x) < 95) {
            hit.add(f);
            stop[dir] = true; // the ranks end where they strike
            const r = hitFighter(f, 165, 300, -620, x0);
            strikeFeedback(r, { x: f.x, y: -f.y - 200, z: f.z, move: { dmg: 60 } }, f, player);
            if (r === 'hit') impact('spear', { ...chest(f), y: -160 }, dir, f, true);
          }
        }
        fx.shake = Math.max(fx.shake, 13);
        if (i % 2 === 0) sfxHit(0.55);
      });
    }
  }

  // --- Wukong: the staff that grows, the cloud he rides, and his clones.
  function monkeyEvent(ev) {
    if (ev.type === 'bolt') {
      monkey.reach = 0.0001;
      monkey.hits = new Set();
      sfxSwing();
      fx.shake = 8;
    }
    if (ev.type === 'ultimate') {
      sfxChime();
      monkey.clones.forEach((c, i) => later(0.1 + i * 0.12, () => {
        c.left = 9;
        c.think = 0.2;
        Object.assign(c.f, { x: Math.min(field.maxX, Math.max(field.minX, player.x + c.side * 170)), z: Math.min(DEPTH, Math.max(0, player.z + c.side * 45)), y: 0, vx: 0, vy: 0, state: 'move', t: 0, move: null, facing: player.facing, turn: player.turn });
        c.f.body.root.visible = true;
        clouds.puff(toMetres(c.f.x, -190, c.f.z), 1.5);
        sfxWave(false);
      }));
    }
  }

  function updateMonkey(dt) {
    // The staff: out in a tenth of a second, a beat at full length, and back.
    if (monkey.reach > 0) {
      monkey.reach += dt;
      const t = monkey.reach, k = t < 0.1 ? t / 0.1 : t < 0.26 ? 1 : 1 - (t - 0.26) / 0.14;
      if (t > 0.4 || player.state !== 'attack') { monkey.reach = 0; player.weapon.stretch = 1; player.weapon.slide = 0; }
      else {
        // It grows until it meets someone, and no further.
        const hand = player.body.joint('handR'), o = nearestAhead({ x: player.x, z: player.z }, player.facing, 900, DEPTH_TOLERANCE * 1.3);
        const room = o ? Math.abs(o.x - pixelX(hand.x)) - (o.kind === 'titan' ? o.type.radius * 0.6 : 34 * o.heightScale) : 1e9;
        const most = Math.min(1.45, Math.max(0, player.weapon.stretchFor(room * PX) - 1));
        player.weapon.stretch = 1 + most * Math.max(0, k);
        player.weapon.slide = Math.max(0, 1 - player.weapon.stretchFor(room * PX)); // too close to grow: it runs back through his hands
        if (t < 0.28) staffStrike();
      }
    }
    // Riding the cloud.
    if (player.state === 'roll') {
      monkey.cloudT -= dt;
      if (monkey.cloudT <= 0) { monkey.cloudT = 0.055; clouds.puff(toMetres(player.x - player.rollDir * 30, -40, player.z), 0.75); }
    }
    for (const c of monkey.clones) if (c.left > 0) updateClone(c, dt);
  }

  function staffStrike() {
    const tipAt = player.weapon.point(1), reach = (pixelX(tipAt.x) - player.x) * player.facing;
    const y = pixelY(tipAt.y);
    for (const t of b.titans) {
      const d = (t.x - player.x) * player.facing;
      if (t.state === 'dead' || monkey.hits.has(t) || d < -20 || d > reach + 40 || Math.abs(t.z - player.z) > DEPTH_TOLERANCE * 1.3) continue;
      monkey.hits.add(t);
      hitTitan(t, { dmg: 30, kb: [760, -180] }, player.x);
      gainIchor(player, 5);
      impact('staff', { x: t.x - player.facing * t.type.radius * 0.6, y, z: t.z }, player.facing, t);
    }
    const f = b.boss;
    const d = f ? (f.x - player.x) * player.facing : 0;
    if (f && f.state !== 'dead' && !monkey.hits.has(f) && d > -20 && d < reach + 50 && f.y < 210) {
      monkey.hits.add(f);
      const r = hitFighter(f, 48, 660, -80, player.x);
      strikeFeedback(r, { x: f.x - player.facing * 40, y, z: f.z, move: { dmg: 34 } }, f, player);
      if (r === 'hit') { gainIchor(player, 6); impact('staff', { x: f.x - player.facing * 40, y, z: f.z }, player.facing, f); }
    }
  }

  // A clone fights through the same controls a player has.
  function updateClone(c, dt) {
    const f = c.f;
    c.left -= dt;
    if (c.left <= 0 || (b.endT !== null && b.result === 'defeat')) {
      c.left = 0;
      f.body.root.visible = false;
      clouds.puff(toMetres(f.x, -190 - f.y, f.z), 1.4);
      return;
    }
    const foes = b.phase === 'intro' ? [] : b.boss ? (b.boss.state === 'dead' ? [] : [b.boss]) : b.titans.filter((t) => t.state !== 'dead' && t.entered);
    if (!c.foe || c.foe.state === 'dead' || !foes.includes(c.foe)) c.foe = foes.sort((p, q) => Math.abs(p.x - f.x) - Math.abs(q.x - f.x) + c.side * 40 * (p.x - q.x > 0 ? 1 : -1))[0] ?? null;
    f.target = c.foe;
    let ax = 0, az = 0;
    c.pressed.clear();
    if (c.foe) {
      const dx = c.foe.x - f.x, dz = (b.boss ? 110 + c.side * 26 : c.foe.z) - f.z;
      if (Math.abs(dx) > 190) ax = Math.sign(dx);
      else if (Math.abs(dx) < 90) ax = -Math.sign(dx);
      if (Math.abs(dz) > 14) az = Math.sign(dz);
      c.think -= dt;
      if (c.think <= 0 && Math.abs(dx) < 230) {
        c.think = 0.18 + Math.random() * 0.2;
        c.pressed.add(Math.random() < 0.82 ? 'light' : 'heavy');
      }
      f.forceRun = Math.abs(dx) > 420;
    }
    const pad = { down: (a) => (a === 'left' ? ax < 0 : a === 'right' ? ax > 0 : false), pressed: (a) => c.pressed.has(a), axisX: () => ax, axisY: () => az };
    updateFighter(f, pad, dt, field);
    const hb = activeHitbox(f);
    if (!hb) return;
    for (const t of b.titans) {
      if (f.hits.has(t) || t.state === 'dead' || Math.abs(t.z - hb.z) > DEPTH_TOLERANCE || !titanHurt(t).some((h) => strikes(hb, h))) continue;
      f.hits.add(t);
      if (hitTitan(t, { ...hb.move, dmg: hb.move.dmg * 0.5, light: hb.name.startsWith('light') }, f.x) === 'blocked') continue;
      const at = screen(hb, hb.z);
      addSparks(fx, at.x, at.y, 7);
      sfxHit(0.5);
    }
    const w = b.boss;
    if (w && w.state !== 'dead' && !f.hits.has(w) && w.invuln <= 0 && fighterHurt(w).some((h) => strikes(hb, h))) {
      f.hits.add(w);
      // Clones wear a boss down without stopping it in its tracks.
      const guarded = w.state === 'block' && Math.sign(f.x - w.x) === w.facing;
      w.hp = Math.max(1, w.hp - hb.move.dmg * (guarded ? 0.05 : 0.2));
      const at = screen(hb, hb.z);
      addSparks(fx, at.x, at.y, 7);
      sfxHit(0.45);
    }
  }

  // --- Thor: Mjolnir goes out, strikes, and comes back; Ragnarok Slam.
  function stormEvent(ev) {
    if (ev.type === 'bolt') {
      player.weaponAway = true;
      const mesh = player.weapon.mesh.clone();
      mesh.visible = true;
      stage.add(mesh);
      const h = player.body.joint('handR');
      b.projectiles.push({ owner: 'hammer', x: pixelX(h.x) + player.facing * 50, y: pixelY(h.y), z: player.z, dir: player.facing, from: player.x, back: false, t: 0, spin: 0, life: 4, mesh, hits: new Set(), spark: 0, size: player.weapon.mesh.scale.x, target: nearestAhead({ x: player.x, z: player.z }, player.facing, 860) });
      sfxSwing();
      sfxThunder(false);
    }
    if (ev.type === 'ultimate') {
      sfxThunder(true);
      fx.flash = 0.8;
      for (const p of b.projectiles) if (p.owner === 'hammer') catchHammer(p); // called back to the hand
      const top = stage.project(...player.weapon.point(1).toArray());
      for (let i = 0; i < 3; i++) addBolt(fx, { x: top.x + (i - 1) * 130, y: -40 }, top, { width: 7, branches: 4, life: 0.3 });
      addFlash(fx, top.x, top.y, 220, 0xcfe8ff);
      later(0.14, () => { if (player.state === 'attack' && player.move === 'ultimate') slam(); });
    }
  }

  function slam() {
    const x0 = player.x + player.facing * 95, z0 = player.z, hit = new Set();
    shock.slam(toMetres(x0, 0, z0));
    fx.flash = 1;
    fx.shake = 30;
    b.freeze = 0.1;
    sfxThunder(true);
    sfxHit(1);
    const at = screen({ x: x0, y: 0 }, z0);
    addFlash(fx, at.x, at.y, 260, 0xcfe8ff);
    addSparks(fx, at.x, at.y, 34, 0xcfe8ff, 950);
    // The wave runs outward along the ground; leaping clears it.
    for (let i = 0; i < 12; i++) later(i * 0.055, () => {
      const reach = 90 + i * 85;
      for (const t of b.titans) {
        if (t.state === 'dead' || hit.has(t) || t.y > 70 || Math.abs(t.x - x0) > reach) continue;
        hit.add(t);
        hitTitan(t, { dmg: 98, kb: [240, -900] }, x0);
        const s = screen({ x: t.x, y: -60 }, t.z);
        addBolt(fx, { x: s.x, y: s.y + 60 }, { x: s.x + (Math.random() - 0.5) * 120, y: s.y - 160 }, { width: 4, branches: 2, life: 0.2 });
        impact('hammer', { ...chest(t), y: -60 }, Math.sign(t.x - x0) || 1, t);
      }
      const f = b.boss;
      if (f && f.state !== 'dead' && !hit.has(f) && f.y < 90 && Math.abs(f.x - x0) < reach) {
        hit.add(f);
        const r = hitFighter(f, 175, 420, -560, x0);
        strikeFeedback(r, { x: f.x, y: -f.y - 200, z: f.z, move: { dmg: 60 } }, f, player);
        if (r === 'hit') impact('hammer', { ...chest(f), y: -120 }, Math.sign(f.x - x0) || 1, f, true);
      }
      fx.shake = Math.max(fx.shake, 16 - i);
    });
  }

  function catchHammer(p) {
    p.life = 0;
    player.weaponAway = false;
    stage.remove(p.mesh);
  }

  function updateHammer(p, dt) {
    if (p.life < 0.1) { catchHammer(p); return; } // it always comes home
    p.t += dt;
    p.spin += dt * 26;
    if (!p.back) {
      const v = 1650 * Math.max(0.25, 1 - p.t * 1.1);
      p.x += p.dir * v * dt;
      if (p.target && p.target.state !== 'dead') home(p, dt, v);
      else p.y += (-300 - p.y) * dt * 2;
      if (p.t > 0.62 || Math.abs(p.x - p.from) > 800 || p.x < 20 || p.x > FIELD_W - 20) { p.back = true; p.t = 0; p.hits = new Set(); }
    } else {
      // Home to the hand, faster and faster.
      const h = player.body.joint('handR'), hx = pixelX(h.x), hy = pixelY(h.y);
      const dx = hx - p.x, dy = hy - p.y, d = Math.hypot(dx, dy) || 1, v = Math.min(2600, 500 + p.t * 3600) * dt;
      if (d < Math.max(45, v) || player.state === 'dead') {
        catchHammer(p);
        sfxHit(0.5);
        const at = screen({ x: hx, y: hy }, player.z);
        addFlash(fx, at.x, at.y, 70, 0xcfe8ff);
        return;
      }
      p.x += (dx / d) * v;
      p.y += (dy / d) * v;
      p.z += (player.z - p.z) * Math.min(1, dt * 6);
      p.dir = Math.sign(dx) || p.dir;
    }
    const m = toMetres(p.x, p.y, p.z);
    p.mesh.position.set(...m);
    p.mesh.rotation.set(0, Math.PI / 2, 0);
    p.mesh.rotateX(p.spin * (p.dir > 0 ? 1 : -1));
    p.mesh.translateY(-0.3 * p.size);          // it turns about its head
    p.spark -= dt;
    if (p.spark <= 0) {
      p.spark = 0.045;
      const c = stage.project(...m);
      addBolt(fx, { x: c.x - p.dir * 10, y: c.y }, { x: c.x - p.dir * (60 + Math.random() * 60), y: c.y + (Math.random() - 0.5) * 70 }, { width: 3, branches: 1, life: 0.12 });
    }
    for (const t of b.titans) {
      if (t.state === 'dead' || p.hits.has(t) || !touches(p, 55, t)) continue;
      p.hits.add(t);
      const dir = p.dir;
      hitTitan(t, { dmg: p.back ? 18 : 42, kb: [p.back ? 300 : 680, -220] }, p.x - dir * 60);
      gainIchor(player, p.back ? 3 : 7);
      impact('hammer', atSkin(p, dir, 40, t), dir, t, !p.back);
      if (!p.back) {
        // It stops dead on the first one it meets; the lightning goes on to those beside it.
        arcTo(t, 2, 16);
        p.back = true;
        p.t = 0;
        p.hits = new Set(b.titans.filter((o) => Math.abs(o.x - t.x) < 60));
        break;
      }
    }
    const f = b.boss;
    if (f && f.state !== 'dead' && !p.hits.has(f) && touches({ ...p, z: f.z }, 50, f)) {
      p.hits.add(f);
      const r = hitFighter(f, p.back ? 22 : 48, p.back ? 260 : 560, -120, p.x - p.dir * 60);
      strikeFeedback(r, { x: p.x, y: p.y, z: p.z, move: { dmg: p.back ? 20 : 34 } }, f, player);
      if (r === 'hit') { gainIchor(player, 5); impact('hammer', atSkin({ ...p, z: f.z }, p.dir, 40, f), p.dir, f, !p.back); }
      if (!p.back) { p.back = true; p.t = 0.1; p.hits = new Set([f]); }
    }
  }

  /** Lightning leaps from a struck titan to up to n others close by. */
  function arcTo(first, n, dmg) {
    const near = b.titans.filter((t) => t !== first && t.state !== 'dead').map((t) => ({ t, d: Math.hypot(t.x - first.x, (t.z - first.z) * 2) })).filter((o) => o.d < 260).sort((p, q) => p.d - q.d).slice(0, n);
    const c0 = chest(first), from = screen(c0, c0.z);
    for (const { t } of near) {
      const c = chest(t), to = screen(c, c.z);
      addBolt(fx, from, to, { width: 4, branches: 2, life: 0.22 });
      addFlash(fx, to.x, to.y, 80, 0xcfe8ff);
      hitTitan(t, { dmg, kb: [180, -80] }, first.x);
    }
  }

  // --- Sango: Edun Ara, a thunderstone that bursts into fire, and King's Wrath.
  function thunderEvent(ev) {
    if (ev.type === 'bolt') {
      const h = player.body.joint('handL');
      const at = { x: pixelX(h.x) + player.facing * 20, y: pixelY(h.y) };
      const p = { owner: 'stone', x: at.x, y: at.y, z: player.z, vx: player.facing * 1250, vy: -190, vz: 0, life: 2 };
      const o = nearestAhead({ x: player.x, z: player.z }, player.facing, 1100);
      if (o) {
        const c = chest(o), time = Math.max(0.1, Math.abs(c.x - p.x) / 1250);
        p.vy = (c.y - p.y - 575 * time * time) / time;
        p.vz = (c.z - p.z) / time;
      }
      p.stone = fire.throwStone(toMetres(p.x, p.y, p.z), [player.facing, 0, 0]);
      b.projectiles.push(p);
      sfxSwing();
      sfxFire(0.5);
    }
    if (ev.type === 'ultimate') {
      fx.flash = 0.7;
      fx.shake = 18;
      sfxThunder(true);
      const top = stage.project(...player.weapon.point(1).toArray());
      addBolt(fx, { x: top.x + 60, y: -40 }, top, { width: 9, branches: 4, life: 0.35, color: 0xffc27a });
      addFlash(fx, top.x, top.y, 200, 0xffc27a);
      later(0.12, () => { if (player.state === 'attack' && player.move === 'ultimate') breath = { t: 0, left: 0.85, tick: 0, n: 0, flames: null }; });
    }
  }

  function mouth() {
    const h = player.body.joint('head');
    return [h.x + player.facing * 0.14, h.y + 0.06, h.z];
  }

  function updateBreath(dt) {
    const q = breath;
    if (player.state !== 'attack') { if (q.flames) q.flames.material.uniforms.stop.value = -1; breath = null; return; }
    if (!q.flames) { q.flames = fire.breath(mouth(), [player.facing, -0.1, 0], q.left); sfxFire(1.3); }
    q.flames.material.uniforms.origin.value.set(...mouth());
    const wall = Math.max(0, ...foes().map((o) => (o.x - player.x) * player.facing).filter((v) => v > 0 && v < 900));
    q.flames.material.uniforms.wall.value = wall ? Math.max(0.25, (wall - 40) * PX - 0.1) : 99;
    q.t += dt;
    q.left -= dt;
    q.tick -= dt;
    fx.shake = Math.max(fx.shake, 8);
    const ahead = (x) => (x - player.x) * player.facing;
    const reach = Math.min(1, q.t * 3.2) * 860; // the fire takes a moment to get there
    if (q.tick <= 0 && q.n < 6) {
      q.tick = 0.14;
      q.n += 1;
      for (const t of b.titans) {
        if (t.state === 'dead' || ahead(t.x) < -30 || ahead(t.x) > reach || Math.abs(t.z - player.z) > 70 + ahead(t.x) * 0.16) continue;
        hitTitan(t, { dmg: 14, kb: [300, -60], flash: GLOW.fire }, player.x);
        const at = screen({ x: t.x - player.facing * t.type.radius, y: -t.y - t.type.height * 0.55 }, t.z);
        addSpray(fx, at.x, at.y, 8, 0xffa040, 520, player.facing > 0 ? Math.PI : 0, 1.2);
        addFlash(fx, at.x, at.y, 80, 0xff8a30);
        sfxHit(0.35);
      }
      const f = b.boss;
      if (f && f.state !== 'dead' && ahead(f.x) > -30 && ahead(f.x) < reach) {
        const r = hitFighter(f, 26, 240, 0, player.x);
        const at = screen({ x: f.x - player.facing * 45, y: -f.y - 260 }, f.z);
        addSpray(fx, at.x, at.y, 8, 0xffa040, 520, player.facing > 0 ? Math.PI : 0, 1.2);
        addFlash(fx, at.x, at.y, 90, 0xff8a30);
        if (r === 'hit') flashFighter(f, 0xff7a20, 0.2);
        sfxHit(r === 'hit' ? 0.4 : 0.2);
      }
    }
    if (q.left <= 0) {
      breath = null;
      // Thunder answers: lightning on everything the fire touched.
      sfxThunder(true);
      b.titans.filter((t) => t.state !== 'dead' && ahead(t.x) > -30 && ahead(t.x) < 900).forEach((t, i) => later(0.05 + i * 0.07, () => strikeFromSky(t, 34)));
      if (b.boss && ahead(b.boss.x) > -30 && ahead(b.boss.x) < 900) later(0.08, () => strikeBoss(45));
    }
  }

  function updateStone(p, dt) {
    p.vy += 1150 * dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.z = Math.min(DEPTH, Math.max(0, p.z + p.vz * dt));
    const len = Math.hypot(p.vx, p.vy);
    p.stone.move(toMetres(p.x, Math.min(-12, p.y), p.z), [p.vx / len, -p.vy / len, 0]);
    const o = foes().find((q) => touches(b.boss ? { ...p, z: q.z } : p, 34, q));
    if (o || p.y > -14) {
      if (o) impact('fire', atSkin(b.boss ? { ...p, z: o.z } : p, Math.sign(p.vx), 26, o), Math.sign(p.vx), o, true);
      burstStone(p, o === b.boss && o);
    }
    if (p.x < -300 || p.x > FIELD_W + 300) p.life = 0;
    if (p.life <= 0) p.stone.end();
  }

  function burstStone(p, direct) {
    p.life = 0;
    const y = Math.min(-60, p.y);
    fire.burst(toMetres(p.x, y, p.z));
    fire.ground(toMetres(p.x, 0, p.z), 1.5);
    const at = screen({ x: p.x, y }, p.z);
    addBolt(fx, { x: at.x + (Math.random() - 0.5) * 120, y: -40 }, at, { width: 6, branches: 3, life: 0.25, color: 0xffc27a });
    addFlash(fx, at.x, at.y, 170, 0xffb060);
    addSparks(fx, at.x, at.y, 22, 0xffa040, 760);
    fx.shake = 16;
    b.freeze = 0.06;
    sfxThunder(false);
    sfxFire(0.9);
    for (const t of b.titans) {
      if (t.state === 'dead' || Math.abs(t.x - p.x) > 180 || Math.abs(t.z - p.z) > DEPTH_TOLERANCE * 1.8) continue;
      hitTitan(t, { dmg: 30, kb: [420, -320] }, p.x - Math.sign(p.vx) * 60);
      gainIchor(player, 5);
    }
    const f = b.boss;
    if (f && f.state !== 'dead' && (direct || (Math.abs(f.x - p.x) < 150 && f.y < 120))) {
      const r = hitFighter(f, 44, 420, -160, p.x - Math.sign(p.vx) * 60);
      strikeFeedback(r, { x: f.x, y: -f.y - 220, z: f.z, move: { dmg: 30 } }, f, player);
      if (r === 'hit') gainIchor(player, 6);
    }
    b.projectiles.push({ owner: 'embers', x: p.x, z: p.z, life: 1.5, tick: 0.35 });
  }

  // Fire left on the floor burns whoever stands in it.
  function updateEmbers(p, dt) {
    p.tick -= dt;
    if (p.tick > 0) return;
    p.tick = 0.35;
    for (const t of b.titans) {
      if (t.state === 'dead' || t.y > 60 || Math.abs(t.x - p.x) > 135 || Math.abs(t.z - p.z) > DEPTH_TOLERANCE * 1.3) continue;
      hitTitan(t, { dmg: 7, kb: [60, 0] }, p.x);
      const at = screen({ x: t.x, y: -60 }, t.z);
      addSparks(fx, at.x, at.y, 4, 0xffa040, 300);
    }
    const f = b.boss;
    if (f && f.state !== 'dead' && f.y < 40 && Math.abs(f.x - p.x) < 130) f.hp = Math.max(1, f.hp - 5);
  }

  // Poseidon's powers: a wave that carries titans back, and the Tidal Surge.
  function seaEvent(ev) {
    const big = ev.type === 'ultimate';
    sfxWave(big);
    if (big) {
      fx.flash = 0.35;
      fx.shake = 14;
    }
    const from = big ? -260 : ev.from.x - player.facing * 60;
    const dir = big ? 1 : player.facing;
    launchWave({ x: big && player.facing < 0 ? FIELD_W + 260 : from, dir: big ? player.facing : dir, big });
  }

  function launchWave({ x, dir, big }) {
    const mesh = createWave(big);
    stage.add(mesh.root);
    b.projectiles.push({
      owner: 'sea', x, y: 0, broke: false, target: big ? null : nearestAhead({ x: player.x, z: player.z }, dir, 1100), z: big ? 110 : player.z, vx: dir * (big ? 1500 : 1150), life: big ? 1.9 : 0.85, max: big ? 1.9 : 0.85, big, dir, mesh, hits: new Set(),
    });
  }

  function updateWave(p, dt) {
    p.x += p.vx * dt * (p.broke ? 0.22 : 1);
    if (p.target && !p.broke) p.z += (p.target.z - p.z) * Math.min(1, dt * 7);
    const age = 1 - Math.max(0, p.life) / p.max;
    const rise = Math.min(1, age * (p.big ? 7 : 9)), fall = Math.min(1, (1 - age) * 5);
    p.mesh.update(toMetres(p.x, 0, p.z), p.dir, rise * fall, b.time);
    // It breaks on the first body it meets. Only the Tidal Surge rolls on through
    // a crowd of titans, and even that breaks on a boss.
    const reach = p.big ? 130 : 70, lip = p.big ? 300 : 150, depth = p.big ? 400 : 90;
    const breakOn = (o) => {
      p.broke = true;
      p.life = Math.min(p.life, p.big ? 0.5 : 0.24);
      impact('water', { ...chest(o), x: o.x - p.dir * 45 }, p.dir, o, p.big);
      for (let i = 0; i < (p.big ? 4 : 2); i++) dust.puff(toMetres(o.x - p.dir * 30, -60 - i * 120, o.z), p.big ? 1.9 : 1.3, 0xb9dadd);
    };
    for (const t of b.titans) {
      if (t.state === 'dead' || p.hits.has(t) || Math.abs(t.z - p.z) > depth) continue;
      const dx = (t.x - p.x) * p.dir; // the crest leans out ahead of it
      if (dx < -reach || dx > lip + (p.broke ? 60 : 0)) continue;
      p.hits.add(t);
      hitTitan(t, p.big ? { dmg: 95, kb: [900, -760] } : { dmg: 30, kb: [900, -190] }, t.x - p.dir);
      gainIchor(player, p.big ? 0 : 5);
      if (p.big) impact('water', { ...chest(t), x: t.x - p.dir * t.type.radius }, p.dir, t);
      else if (!p.broke) breakOn(t);
      else sfxHit(0.5);
    }
    const f = b.boss;
    if (f && f.state !== 'dead' && !p.hits.has(f) && !p.broke && (f.x - p.x) * p.dir < lip && (f.x - p.x) * p.dir > -reach - 20) {
      p.hits.add(f);
      const over = !p.big && f.y > 130; // the small wave can be jumped
      if (!over) {
        const r = hitFighter(f, p.big ? 170 : 46, p.big ? 900 : 620, p.big ? -420 : -90, f.x - p.dir);
        strikeFeedback(r, { x: f.x, y: -f.y - 150, z: f.z, move: { dmg: p.big ? 60 : 24 } }, f, player);
        breakOn(f);
        if (r === 'hit' && !p.big) gainIchor(player, 6);
      }
    }
    if (p.x < -400 || p.x > FIELD_W + 400) p.life = Math.min(p.life, 0.05);
    if (p.life <= 0) { stage.remove(p.mesh.root); p.mesh.dispose(); }
  }

  function handleEvent(ev) {
    if (spec.kit === 'sea') { seaEvent(ev); return; }
    if (spec.kit === 'wisdom') { wisdomEvent(ev); return; }
    if (spec.kit === 'thunder') { thunderEvent(ev); return; }
    if (spec.kit === 'storm') { stormEvent(ev); return; }
    if (spec.kit === 'monkey') { monkeyEvent(ev); return; }
    if (spec.kit === 'falcon') { falconEvent(ev); return; }
    if (spec.kit === 'underworld') { underworldEvent(ev); return; }
    if (spec.kit === 'war') { warEvent(ev); return; }
    if (spec.kit === 'wind') { windEvent(ev); return; }
    if (spec.kit === 'allfather') { allfatherEvent(ev); return; }
    if (spec.kit === 'lotus') { lotusEvent(ev); return; }
    if (spec.kit === 'duat') { duatEvent(ev); return; }
    if (spec.kit === 'iron') { ironEvent(ev); return; }
    if (spec.kit === 'seidr') { seidrEvent(ev); return; }
    if (spec.kit === 'truth') { truthEvent(ev); return; }
    if (spec.kit === 'hunt') { huntEvent(ev); return; }
    if (spec.kit === 'noon') { noonEvent(ev); return; }
    if (spec.kit === 'lioness') { lionEvent(ev); return; }
    if (spec.kit === 'oath') { oathEvent(ev); return; }
    if (spec.kit === 'sure') { sureEvent(ev); return; }
    if (spec.kit === 'trick') { trickEvent(ev); return; }
    if (spec.kit === 'river') { riverEvent(ev); return; }
    if (spec.kit === 'plague') { plagueEvent(ev); return; }
    if (spec.kit === 'ram') { ramEvent(ev); return; }
    if (spec.kit === 'horn') { hornEvent(ev); return; }
    if (spec.kit === 'web') { webEvent(ev); return; }
    if (spec.kit === 'gorgon') { gorgonEvent(ev); return; }
    if (spec.kit === 'time') { timeEvent(ev); return; }
    if (TITAN_KITS[spec.kit]) { TITAN_KITS[spec.kit](ev); return; }
    if (ev.type === 'bolt') {
      b.projectiles.push({ owner: 'player', x: ev.from.x, y: ev.from.y, z: player.z, vx: player.facing * 1600, life: 0.7, target: nearestAhead({ x: player.x, z: player.z }, player.facing, 1150) });
      sfxThunder(false);
      const at = screen(ev.from, player.z);
      addFlash(fx, at.x, at.y, 80, 0xcfe8ff);
    }
    if (ev.type === 'ultimate') {
      // Wrath of Olympus: bolts strike every titan on screen over a second.
      sfxThunder(true);
      fx.flash = 1;
      const targets = b.titans.filter((t) => t.state !== 'dead');
      targets.forEach((t, i) => later(0.12 + i * 0.11, () => strikeFromSky(t, 90)));
      // In a duel the bolts fall on the boss.
      if (b.boss) for (let i = 0; i < 3; i++) later(0.15 + i * 0.18, () => strikeBoss(55));
      for (let i = 0; i < 4; i++) later(i * 0.2, () => {
        const at = screen({ x: Math.random() * FIELD_W, y: 0 }, Math.random() * DEPTH);
        addBolt(fx, { x: at.x + (Math.random() - 0.5) * 200, y: -40 }, at, { width: 6, branches: 3 });
      });
    }
  }

  function strikeFromSky(t, dmg) {
    if (!b.titans.includes(t) || t.state === 'dead') return;
    const hitPt = screen({ x: t.x, y: -t.type.height * 0.6 }, t.z);
    const top = { x: hitPt.x + (Math.random() - 0.5) * 160, y: -40 };
    addBolt(fx, top, hitPt, { width: 7, branches: 3, life: 0.3 });
    hitTitan(t, { dmg, kb: [200, -700] }, t.x - 1);
    impact('bolt', { x: t.x, y: -t.type.height * 0.6, z: t.z }, 1, t);
  }

  function updateProjectiles(dt) {
    for (const p of b.projectiles) {
      p.life -= dt;
      if (p.owner === 'boss') { updateSunBeam(p, dt); continue; }
      if (p.owner === 'sea') { updateWave(p, dt); continue; }
      if (p.owner === 'foewave') { updateFoeWave(p, dt); continue; }
      if (p.owner === 'stone') { updateStone(p, dt); continue; }
      if (p.owner === 'hammer') { updateHammer(p, dt); continue; }
      if (p.owner === 'gungnir') { updateGungnir(p, dt); continue; }
      if (p.owner === 'ring') { updateRing(p, dt); continue; }
      if (p.owner === 'lava') { updateRock(p, dt); continue; }
      if (p.owner === 'embers') { updateEmbers(p, dt); continue; }
      const prev = screen(p, p.z), way = Math.sign(p.vx);
      p.x += p.vx * dt;
      home(p, dt, Math.abs(p.vx));
      const now = screen(p, p.z);
      addBolt(fx, prev, { x: now.x, y: now.y + (Math.random() - 0.5) * 10 }, { life: 0.08, width: 4, branches: 0 });
      const o = foes().find((q) => touches(b.boss ? { ...p, z: q.z } : p, 22, q));
      if (o) {
        // Straight into the chest, and no further.
        p.life = 0;
        const skin = atSkin(b.boss ? { ...p, z: o.z } : p, way, 16, o), hitPt = screen(skin, skin.z);
        addBolt(fx, prev, hitPt, { width: 7, branches: 2, life: 0.14 });
        if (o === b.boss) {
          const r = hitFighter(o, 45, 300, -100, p.x - way);
          strikeFeedback(r, { ...skin, move: { dmg: 30 } }, o, player);
          if (r === 'hit') { gainIchor(player, 6); impact('bolt', skin, way, o, true); }
        } else {
          hitTitan(o, { dmg: 32, kb: [360, -150] }, player.x);
          gainIchor(player, 6);
          impact('bolt', skin, way, o);
          arcTo(o, 2, 20);
        }
      }
      if (p.x < -200 || p.x > field.maxX + 400) p.life = 0;
    }
    b.projectiles = b.projectiles.filter((p) => p.life > 0);
  }

  // --- The titans in your hands. ------------------------------------------------
  let myNight = 0;
  const myRidges = [];
  /** Hurt every foe the test picks: titans and whoever stands in the duel. */
  function scorch(test, dmg, kb, kind, from = player.x, big = false) {
    for (const t of b.titans) if (t.state !== 'dead' && t.entered && test(t)) { if (hitTitan(t, { dmg: dmg * player.might, kb }, from)) impact(kind, chest(t), Math.sign(t.x - from) || 1, t, big); }
    const f = b.boss;
    if (f && f.state !== 'dead' && test(f)) {
      const r = hitFighter(f, dmg * player.might, kb[0], kb[1], from);
      if (r === 'hit') impact(kind, chest(f), Math.sign(f.x - from) || 1, f, big);
      else if (r) strikeFeedback(r, { ...chest(f), move: { dmg } }, f, player);
    }
  }
  // --- Horus: the Eye, and the Falcon Dive. -----------------------------------
  const EYE = GAME_ICONS.eye.match(/ d="([^"]+)"/g).map((s) => s.slice(4, -1)).join(' ');
  let dive = null;
  function falconEvent(ev) {
    const way = player.facing;
    if (ev.type === 'bolt') {
      // The Eye opens over his head, then burns a line of moonlight and gold through everyone ahead.
      const h = player.body.joint('head'), from = { x: pixelX(h.x) + way * 30, y: pixelY(h.y) - 6 }, at = screen(from, player.z);
      addGlyph(fx, at.x, at.y - 70, 170, EYE, 0xffe3a0, 0.7);
      addFlash(fx, at.x, at.y, 120, 0xc6dcff);
      sfxChime();
      later(0.14, () => {
        if (player.state === 'dead') return;
        const o = nearestAhead({ x: player.x, z: player.z }, way, 1250), far = { x: player.x + way * 1250, y: from.y, z: player.z };
        const c = o ? chest(o) : far, a = screen(from, player.z);
        const end = o ? { x: far.x, y: from.y + (c.y - from.y) * Math.min(2.2, 1250 / Math.max(80, Math.abs(c.x - player.x))), z: c.z } : far;
        const to = screen({ x: end.x, y: Math.min(-20, end.y) }, end.z);
        for (let i = 0; i < 5; i++) later(i * 0.05, () => {
          addBolt(fx, a, to, { life: 0.09, width: 19 - i * 2, branches: 0, color: 0xc6dcff, rough: 0 });
          addBolt(fx, a, to, { life: 0.09, width: 6, branches: 0, color: 0xffd36a, rough: 0 });
        });
        sfxThunder(false);
        scorch((q) => (q.x - player.x) * way > -20 && Math.abs(q.x - player.x) < 1250 && Math.abs(q.z - (o?.z ?? player.z)) < 60 && q.y < 240, 46, [380, -120], 'eye');
      });
    }
    if (ev.type === 'ultimate') {
      // The strongest foe on the field: whoever stands in the duel, or the titan with most life left.
      const target = b.boss && b.boss.state !== 'dead' ? b.boss : foes().filter((o) => o.kind === 'titan').sort((p, q) => q.hp - p.hp)[0] ?? null;
      dive = { x0: player.x, z0: player.z, target, landed: false };
      sfxLift();
    }
  }
  const smooth = (u) => { u = Math.min(1, Math.max(0, u)); return u * u * (3 - 2 * u); };
  /** Before the fighter moves: the flight path of the dive, set as his position. */
  function steerDive(dt) {
    const f = player;
    if (f.state !== 'attack' || f.move !== 'ultimate') { dive = null; return; }
    if (!dive) return;
    const k = (f.t + dt) / f.moves.ultimate.dur, o = dive.target?.state !== 'dead' ? dive.target : null;
    const tx = Math.min(field.maxX, Math.max(field.minX, (o ? o.x - f.facing * (o.kind === 'titan' ? (o.type.radius ?? 60) + 60 : 150 * (o.heightScale ?? 1)) : dive.x0 + f.facing * 320))), tz = o && b.phase !== 'duel' ? o.z : dive.z0;
    const TOP = 330; // high enough to clear a titan's head, low enough to stay on screen
    let x = f.x, y = 0;
    if (k < 0.12) y = 0;
    else if (k < 0.5) { const u = smooth((k - 0.12) / 0.38); y = TOP * u; x = dive.x0 + (tx - dive.x0) * 0.8 * u; f.z += (tz - f.z) * Math.min(1, dt * 4); }
    else if (k < 0.6) { y = TOP + 18 * Math.sin((k - 0.5) * 60); x += (tx - x) * Math.min(1, dt * 8); }
    else if (k < 0.68) { const u = (k - 0.6) / 0.08; y = TOP * (1 - u * u); x += (tx - x) * Math.min(1, dt * 14); }
    if (k >= 0.68 && !dive.landed) { dive.landed = true; diveLands(f.x, f.z, o); }
    f.x = x;
    f.y = Math.max(0, y);
    f.vy = f.y > 0 ? -GRAVITY * dt : 0;
  }
  function diveLands(x, z, target) {
    const at = screen({ x: x + player.facing * 60, y: 0 }, z), m = toMetres(x + player.facing * 60, 0, z);
    fx.shake = 30; fx.flash = 0.9;
    addRing(fx, at.x, at.y, 620, 0xfff1c0, 0.5, 0.35);
    addRing(fx, at.x, at.y, 380, 0xc6dcff, 0.4, 0.35);
    addSpray(fx, at.x, at.y - 40, 40, 0xfff3dc, 1100, -Math.PI / 2, 1.3, 0.6);
    addSpray(fx, at.x, at.y - 40, 18, 0xe3b45c, 900, -Math.PI / 2, 1.2, 0.5);
    for (let i = 0; i < 3; i++) dust.puff([m[0] + (i - 1) * 0.4, 0.15, m[2] + 0.1], 1.3, 0xc8b89a);
    sfxQuake(1.2);
    sfxThunder(true);
    const near = (q) => Math.abs(q.x - x) < 300 && (b.phase === 'duel' || Math.abs(q.z - z) < 110) && q.y < 200;
    if (target) scorch((q) => q === target, 130, [520, -560], 'dive', x, true);
    scorch((q) => q !== target && near(q), 70, [560, -480], 'dive', x);
  }
  /** How far the wings are spread: they open as he leaps and fold as he stands. */
  function wingsOpen() {
    const f = player;
    if (f.state !== 'attack' || f.move !== 'ultimate') return 0;
    const k = f.t / f.moves.ultimate.dur;
    return k < 0.1 ? k / 0.1 : k < 0.8 ? 1 : Math.max(0, 1 - (k - 0.8) / 0.18);
  }

  // --- Hades: Soul Harvest, and the Gates of the Dead. ---------------------------
  const SOUL = 0x9ff0d8, HANDS = GAME_ICONS.gates.match(/ d="([^"]+)"/g).map((d) => d.slice(4, -1)).join(' ');
  let under = null;
  function underworldEvent(ev) {
    const way = player.facing;
    if (ev.type === 'bolt') {
      // Souls stream from the bident into the nearest foe ahead, and the life comes back to him.
      const from = ev.from, a = screen(from, player.z), o = nearestAhead({ x: player.x, z: player.z }, way, 950);
      const c = o ? chest(o) : { x: player.x + way * 700, y: from.y, z: player.z }, to = screen(c, c.z);
      addFlash(fx, a.x, a.y, 110, SOUL);
      for (let i = 0; i < 4; i++) later(i * 0.04, () => addBolt(fx, a, to, { life: 0.16, width: 6 - i, branches: 1, color: SOUL, rough: 0.32 }));
      sfxWave(false);
      if (!o) return;
      later(0.12, () => {
        if (o.state === 'dead' && o.kind !== 'god') return;
        scorch((q) => q === o, 34, [180, -60], 'soul', player.x);
        const back = screen(chest(player), player.z);
        for (let i = 0; i < 3; i++) later(0.08 + i * 0.05, () => addBolt(fx, screen(chest(o), o.z), back, { life: 0.14, width: 3.5, branches: 0, color: SOUL, rough: 0.4 }));
        later(0.24, () => {
          if (player.state === 'dead') return;
          player.hp = Math.min(player.maxHp, player.hp + 22);
          flashFighter(player, SOUL, 0.3);
          addFlash(fx, back.x, back.y, 140, SOUL);
        });
      });
    }
    if (ev.type === 'ultimate') {
      const target = b.boss && b.boss.state !== 'dead' ? b.boss : foes().filter((q) => q.kind === 'titan').sort((p, q) => q.hp - p.hp)[0] ?? null;
      under = { target, moved: false, risen: false };
      sfxLift();
      smoke(player.x, player.z);
    }
  }
  function smoke(x, z) {
    const m = toMetres(x, 0, z);
    for (let i = 0; i < 5; i++) dust.puff([m[0] + (i - 2) * 0.18, 0.3 + 0.35 * (i % 3), m[2] + 0.1], 1.4, 0x1c1620);
  }
  /** Before the fighter moves: unseen from a third of the way in, then behind the strongest foe. */
  function steerUnder(dt) {
    const f = player, casting = f.state === 'attack' && f.move === 'ultimate';
    if (!casting || !under) { if (!casting) under = null; f.body.root.visible = true; if (f.weapon) f.weapon.mesh.visible = !f.weaponAway; return; }
    const k = (f.t + dt) / f.moves.ultimate.dur, o = under.target?.state !== 'dead' ? under.target : null;
    const hidden = k > 0.16 && k < 0.4;
    f.body.root.visible = !hidden;
    if (k >= 0.28 && !under.moved) {
      under.moved = true;
      const side = o ? Math.sign(o.x - f.x) || f.facing : f.facing;
      const gap = o ? (o.kind === 'titan' ? (o.type.radius ?? 60) + 90 : 170 * (o.heightScale ?? 1)) : 0;
      const field_ = b.phase === 'waves' ? { minX: 360, maxX: FIELD_W - 360 } : field;
      f.x = Math.min(field_.maxX, Math.max(field_.minX, o ? o.x + side * gap : f.x + f.facing * 420));
      if (o && b.phase !== 'duel') f.z = o.z;
      if (o) f.facing = Math.sign(o.x - f.x) || f.facing;
      smoke(f.x, f.z);
    }
    if (k >= 0.42 && !under.risen) { under.risen = true; gatesOpen(); }
  }
  function gatesOpen() {
    // Hands of the dead rise under every foe on the field, one after another.
    fx.shake = Math.max(fx.shake, 18);
    sfxQuake(0.9);
    sfxThunder(true);
    let healed = 0;
    foes().forEach((o, i) => later(i * 0.07, () => {
      if (o.state === 'dead') return;
      const at = screen({ x: o.x, y: 0 }, o.z), top = screen({ x: o.x, y: -(o.kind === 'titan' ? o.type.height * 0.7 : 300) }, o.z);
      addRing(fx, at.x, at.y, 210, SOUL, 0.5, 0.3);
      const size = o.kind === 'titan' ? 230 : 300;
      addGlyph(fx, at.x, at.y - size * 0.42, size, HANDS, SOUL, 0.75);
      for (let j = 0; j < 3; j++) addBolt(fx, { x: at.x + (j - 1) * 30, y: at.y + 6 }, { x: top.x + (j - 1) * 20 + (Math.random() - 0.5) * 30, y: top.y + Math.random() * 40 }, { life: 0.3, width: 3, branches: 1, color: SOUL, rough: 0.3 });
      const m = toMetres(o.x, 0, o.z);
      dust.puff([m[0], 0.2, m[2] + 0.1], 1.1, 0x2a2430);
      const big = o === under?.target, dmg = big ? 110 : 75;
      scorch((q) => q === o, dmg, [60, -520], 'soul', player.x, big);
      healed += dmg * 0.2;
    }));
    later(foes().length * 0.07 + 0.2, () => {
      if (player.state === 'dead') return;
      player.hp = Math.min(player.maxHp, player.hp + healed);
      flashFighter(player, SOUL, 0.45);
    });
  }

  // --- Ares: rage, Bloodlust, and the War Rush. --------------------------------
  // Rage: the more he is hurt, the harder he hits (up to half again at the end).
  // Bloodlust doubles down on it for a while; the War Rush runs through a line.
  const RAGE = 0xff4a30;
  let lust = 0, lustPulse = 0, rush = null;
  function warRage(dt) {
    const f = player, hurt = 1 - Math.max(0, f.hp) / f.maxHp;
    lust = Math.max(0, lust - dt);
    f.might = (spec.might ?? 1) * (1 + 0.5 * hurt) * (lust > 0 ? 1.35 : 1);
    if (lust > 0 && (lustPulse -= dt) <= 0) { lustPulse = 0.45; flashFighter(f, RAGE, 0.22); }
  }
  function warEvent(ev) {
    if (ev.type === 'bolt') {
      // The war cry: a red shock rolls out from him, and the bloodlust takes him.
      const at = screen({ x: player.x, y: -150 }, player.z), ground = screen({ x: player.x, y: 0 }, player.z);
      fx.shake = Math.max(fx.shake, 16);
      addFlash(fx, at.x, at.y, 220, RAGE);
      addRing(fx, ground.x, ground.y, 420, RAGE, 0.45, 0.3);
      addRing(fx, at.x, at.y, 260, 0xffc08a, 0.35, 0.3);
      sfxQuake(0.7);
      sfxHit(0.9);
      lust = 6;
      lustPulse = 0;
      flashFighter(player, RAGE, 0.4);
      const near = (q) => Math.abs(q.x - player.x) < 280 && (b.phase === 'duel' || Math.abs(q.z - player.z) < 120);
      scorch(near, 26, [720, -220], 'war', player.x);
    }
    if (ev.type === 'ultimate') {
      rush = { hit: new Set(), bashed: false, dust: 0 };
      sfxLift();
      flashFighter(player, RAGE, 0.5);
    }
  }
  /** Before the fighter moves: the charge carries him forward through everyone in his line. */
  function steerRush(dt) {
    const f = player;
    if (f.state !== 'attack' || f.move !== 'ultimate') { rush = null; return; }
    if (!rush) return;
    const k = (f.t + dt) / f.moves.ultimate.dur, way = f.facing;
    const field_ = b.phase === 'waves' ? { minX: 360, maxX: FIELD_W - 360 } : field;
    if (k > 0.1 && k < 0.76) {
      f.x = Math.min(field_.maxX, Math.max(field_.minX, f.x + way * 1350 * dt));
      if ((rush.dust -= dt) <= 0) { rush.dust = 0.07; const m = toMetres(f.x - way * 40, 0, f.z); dust.puff([m[0], 0.1, m[2] + 0.1], 0.6, 0xb8a890); }
      const line = (q) => {
        if (rush.hit.has(q)) return false;
        const d = (q.x - f.x) * way, reach = q.kind === 'titan' ? (q.type.radius ?? 60) + 70 : 120 + 60 * (q.heightScale ?? 1); // bodies keep apart: he meets them at arm's length
        if (d < -40 || d > reach || (b.phase !== 'duel' && Math.abs(q.z - f.z) > 110) || q.y > 220) return false;
        rush.hit.add(q);
        fx.shake = Math.max(fx.shake, 14);
        sfxHit(1);
        return true;
      };
      scorch(line, 95, [640, -460], 'war', f.x - way * 80, true);
    }
    if (k >= 0.8 && !rush.bashed) {
      // He stops behind the shield and slams it forward.
      rush.bashed = true;
      const at = screen({ x: f.x + way * 70, y: -120 }, f.z);
      fx.shake = 26; fx.flash = 0.5;
      addFlash(fx, at.x, at.y, 240, 0xffc08a);
      addRing(fx, at.x, at.y + 120, 520, RAGE, 0.5, 0.35);
      addSparks(fx, at.x, at.y, 30, 0xffb070, 1000);
      sfxQuake(1.1);
      sfxThunder(true);
      const ahead = (q) => { const d = (q.x - f.x) * way; return d > -60 && d < 300 && (b.phase === 'duel' || Math.abs(q.z - f.z) < 120); };
      scorch(ahead, 60, [900, -300], 'war', f.x);
    }
  }

  // --- Ikenga: Ike, the Strong Right Hand, and the Ram's Charge. ----------------
  // Ike is strength that grows with success: every blow he lands adds one, up to
  // five, each a tenth again on everything he does. It ebbs if he stops landing them.
  // The Strong Right Hand brings the blade down in a line of gold along the ground
  // and adds two. The Ram's Charge spends it all: horns first through every foe in
  // his line, tossing them, then a butt that throws the last one far.
  const IKE = 0xffb648;
  let ike = 0, ikeIdle = 0, ikePulse = 0, charge = null;
  function ikeTick(dt) {
    if (ike > 0 && (ikeIdle += dt) > 3) ike = Math.max(0, ike - dt * 0.7);
    player.might = (spec.might ?? 1) * (1 + 0.1 * Math.floor(ike));
    if (ike >= 1 && (ikePulse -= dt) <= 0) { ikePulse = 1.5 - ike * 0.2; flashFighter(player, IKE, 0.08 + ike * 0.03); }
  }
  function ikeGain(n) {
    const was = Math.floor(ike);
    ike = Math.min(5, was + n);
    ikeIdle = 0;
    if (Math.floor(ike) > was) {
      const at = screen({ x: player.x, y: -175 * (player.heightScale ?? 1) }, player.z);
      addRing(fx, at.x, at.y, 40 + 18 * ike, IKE, 0.3, 0.35);
      flashFighter(player, IKE, 0.25);
    }
  }
  function hornEvent(ev) {
    const way = player.facing;
    if (ev.type === 'bolt') {
      const x0 = player.x + way * 60, z = player.z;
      const at = screen({ x: x0, y: -40 }, z);
      fx.shake = Math.max(fx.shake, 16);
      addFlash(fx, at.x, at.y, 160, IKE);
      sfxHit(1);
      sfxQuake(0.6);
      // The gold runs out along the ground ahead of the blade.
      for (let i = 0; i <= 6; i++) later(i * 0.035, () => {
        const g = screen({ x: x0 + way * i * 55, y: 0 }, z);
        addRing(fx, g.x, g.y, 50 + i * 8, IKE, 0.3, 0.25);
        addSparks(fx, g.x, g.y - 10, 5, 0xffd890, 500);
        const m = toMetres(x0 + way * i * 55, 0, z); dust.puff([m[0], 0.08, m[2] + 0.1], 0.5, 0xc8a070);
      });
      const ahead = (q) => { const d = (q.x - player.x) * way; return d > -30 && d < 400 && (b.phase === 'duel' || Math.abs(q.z - z) < 110); };
      scorch(ahead, 32, [520, -380], 'horn', player.x);
      ikeGain(2);
    }
    if (ev.type === 'ultimate') {
      charge = { hit: new Set(), butted: false, dust: 0, trail: 0, stacks: Math.floor(ike) };
      ike = 0;
      player.might = spec.might ?? 1;
      sfxLift();
      flashFighter(player, IKE, 0.6);
      const at = screen({ x: player.x, y: -175 }, player.z);
      addRing(fx, at.x, at.y, 160 + 30 * charge.stacks, IKE, 0.4, 0.4);
    }
  }
  /** Before the fighter moves: the charge carries him horns first through his line. */
  function steerCharge(dt) {
    const f = player;
    if (f.state !== 'attack' || f.move !== 'ultimate') { charge = null; return; }
    if (!charge) return;
    const k = (f.t + dt) / f.moves.ultimate.dur, way = f.facing, n = charge.stacks;
    const field_ = b.phase === 'waves' ? { minX: 360, maxX: FIELD_W - 360 } : field;
    if (k > 0.1 && k < 0.76) {
      f.x = Math.min(field_.maxX, Math.max(field_.minX, f.x + way * 1400 * dt));
      if ((charge.dust -= dt) <= 0) { charge.dust = 0.06; const m = toMetres(f.x - way * 40, 0, f.z); dust.puff([m[0], 0.1, m[2] + 0.1], 0.6, 0xb8a890); }
      if ((charge.trail -= dt) <= 0) { charge.trail = 0.05; const h = screen({ x: f.x + way * 30, y: -150 }, f.z); addRing(fx, h.x, h.y, 50 + 10 * n, IKE, 0.22, 0.6); }
      const line = (q) => {
        if (charge.hit.has(q)) return false;
        const d = (q.x - f.x) * way, reach = q.kind === 'titan' ? (q.type.radius ?? 60) + 70 : 120 + 60 * (q.heightScale ?? 1);
        if (d < -40 || d > reach || (b.phase !== 'duel' && Math.abs(q.z - f.z) > 110) || q.y > 220) return false;
        charge.hit.add(q);
        fx.shake = Math.max(fx.shake, 14);
        sfxHit(1);
        return true;
      };
      scorch(line, 60 + 10 * n, b.phase === 'duel' ? [150, -240] : [360, -720], 'horn', f.x - way * 80, true); // tossed over his horns; in a duel kept close for the butt
    }
    if (k >= 0.8 && !charge.butted) {
      charge.butted = true;
      const at = screen({ x: f.x + way * 70, y: -150 }, f.z);
      fx.shake = 26; fx.flash = 0.45;
      addFlash(fx, at.x, at.y, 240 + 20 * n, IKE);
      addRing(fx, at.x, at.y + 140, 500, IKE, 0.5, 0.35);
      addSparks(fx, at.x, at.y, 30, 0xffd890, 1000);
      sfxQuake(1.1);
      sfxThunder(true);
      const ahead = (q) => { const d = (q.x - f.x) * way; return d > -60 && d < 300 && (b.phase === 'duel' || Math.abs(q.z - f.z) < 120); };
      scorch(ahead, 35 + 8 * n, [900, -420], 'horn', f.x);
    }
  }

  // --- Oya: the Whirlwind, and the Nine Storms. ---------------------------------
  const GALE = 0xd8c6e8;
  function windEvent(ev) {
    const way = player.facing;
    if (ev.type === 'bolt') {
      // A whirlwind leaves her blades and rolls forward, catching each foe it meets
      // three times and lifting them off their feet.
      const x0 = player.x + way * 60, z = player.z, caught = new Map();
      sfxWave(false);
      sfxSwing();
      for (let i = 0; i <= 22; i++) later(i * 0.05, () => {
        const x = x0 + way * i * 48, m = toMetres(x, 0, z);
        if (x < field.minX - 80 || x > field.maxX + 80) return;
        for (let h = 0; h < 3; h++) dust.puff([m[0] + Math.sin(i * 1.7 + h * 2.1) * (0.12 + h * 0.1), 0.2 + h * 0.5, m[2] + Math.cos(i * 1.7 + h * 2.1) * 0.1], 0.5 + h * 0.25, h === 2 ? 0x8a7a9a : 0xb8aab8);
        if (i % 3) return;
        const at = screen({ x, y: -140 }, z);
        addRing(fx, at.x, at.y, 120, GALE, 0.25, 0.2);
        const near = (q) => {
          const n = caught.get(q) ?? 0;
          if (n >= 3 || Math.abs(q.x - x) > 110 || (b.phase !== 'duel' && Math.abs(q.z - z) > 110)) return false;
          caught.set(q, n + 1);
          return true;
        };
        scorch(near, 14, [120, -380], 'gale', x - way * 30);
      });
    }
    if (ev.type === 'ultimate') {
      // Nine Storms: the sky darkens, a gale throws everyone back, and nine bolts
      // fall one after another on the foes (the strongest first).
      fx.flash = 0.5;
      sfxThunder(true);
      sfxWave(true);
      const gale = (q) => (b.phase === 'duel' || Math.abs(q.z - player.z) < 220) && Math.abs(q.x - player.x) < 900;
      scorch(gale, 12, [700, -200], 'gale', player.x);
      for (let i = 0; i < 9; i++) later(0.25 + i * 0.13, () => {
        const list = foes().filter((q) => q.state !== 'dead').sort((p, q) => q.hp - p.hp);
        const o = list.length ? list[i % list.length] : null;
        const x = o ? o.x : player.x + way * (200 + i * 110), z = o ? o.z : player.z;
        const ground = screen({ x, y: 0 }, z);
        addBolt(fx, { x: ground.x + (Math.random() - 0.5) * 160, y: -40 }, ground, { width: 8, branches: 3, life: 0.3, color: i % 3 === 2 ? 0xffc27a : 0xd8e4ff });
        addFlash(fx, ground.x, ground.y - 60, 160, 0xe8eeff);
        addRing(fx, ground.x, ground.y, 220, GALE, 0.35, 0.25);
        fx.shake = Math.max(fx.shake, 12);
        sfxThunder(i % 3 === 0);
        if (o) scorch((q) => q === o, 30, [80, -300], 'bolt', x - way * 10, i === 8);
      });
    }
  }

  // --- Odin: Gungnir, which never misses, and Huginn and Muninn. ---------------
  const RUNE = 0xfff0c0;
  function allfatherEvent(ev) {
    if (ev.type === 'bolt') {
      // He hurls the spear: it runs straight through everyone in its line, then
      // turns and flies home to his hand.
      player.weaponAway = true;
      const mesh = player.weapon.mesh.clone();
      mesh.visible = true;
      stage.add(mesh);
      const h = player.body.joint('handR'), o = nearestAhead({ x: player.x, z: player.z }, player.facing, 1100);
      b.projectiles.push({ owner: 'gungnir', x: pixelX(h.x) + player.facing * 40, y: o ? chest(o).y : pixelY(h.y), z: o ? o.z : player.z, dir: player.facing, from: player.x, back: false, t: 0, life: 4, mesh, hits: new Set(), spark: 0, size: player.weapon.mesh.scale.x });
      sfxSwing();
      sfxChime();
    }
    if (ev.type === 'ultimate') {
      // The ravens leave his shoulders, one each way round, and go for his foes.
      sfxWave(false);
      for (let i = 0; i < 2; i++) {
        const r = createRaven(), s = player.body.root.scale.x;
        r.root.scale.setScalar(0.8 * s);
        stage.add(r.root);
        const sh = player.body.joint(i ? 'armL' : 'armR');
        ravens.push({ r, pos: sh.clone(), vel: new THREE.Vector3(player.facing * 2, 3, i ? 1 : -1), t: 0, next: 0.35 + i * 0.25, dive: null, left: 3.4, side: i ? 1 : -1, n: i, flap: i * 1.3 });
      }
    }
  }
  const ravens = [];
  function updateRavens(dt) {
    const want = new THREE.Vector3();
    for (let i = ravens.length - 1; i >= 0; i--) {
      const q = ravens[i];
      q.t += dt;
      q.left -= dt;
      const list = foes().filter((o) => o.state !== 'dead');
      const o = list.length ? list[(q.n + Math.floor(q.t / 0.7)) % list.length] : null;
      if (q.left <= 0 || !o) {
        // Away up into the sky, and gone.
        want.copy(q.pos).add(new THREE.Vector3(q.side * 2, 6, 0));
        if (q.left < -1.2) { stage.remove(q.r.root); ravens.splice(i, 1); continue; }
      } else {
        const c = chest(o), m = new THREE.Vector3(...toMetres(c.x, c.y, c.z));
        if (q.dive) {
          // Down at the face, a strike, and back up.
          want.copy(m);
          if (q.pos.distanceTo(m) < 0.35) {
            q.dive = null;
            q.next = 0.42;
            scorch((x) => x === o, 16, [140, -60], 'raven', o.x - player.facing * 30);
            const at = stage.project(m.x, m.y, m.z);
            addSpray(fx, at.x, at.y, 8, 0x22262e, 500, -Math.PI / 2, 1.6, 0.4);
            q.vel.y += 4;
          }
        } else {
          // Wheeling round the foe's head, waiting for the moment.
          const a = q.t * 3.2 * q.side + q.n * Math.PI;
          want.set(m.x + Math.cos(a) * 1.0, m.y + 0.9 + Math.sin(q.t * 5) * 0.12, m.z + Math.sin(a) * 0.5);
          q.next -= dt;
          if (q.next <= 0) { q.dive = true; sfxSwing(); }
        }
      }
      const pull = q.dive ? 60 : 18;
      q.vel.addScaledVector(want.clone().sub(q.pos), pull * dt).multiplyScalar(Math.exp(-dt * (q.dive ? 4 : 3)));
      q.pos.addScaledVector(q.vel, dt);
      q.r.root.position.copy(q.pos);
      if (q.vel.lengthSq() > 0.01) q.r.root.rotation.set(0, Math.atan2(-q.vel.z, q.vel.x), Math.atan2(q.vel.y, Math.hypot(q.vel.x, q.vel.z)) * 0.6);
      q.flap += dt * (q.dive ? 10 : 22);
      q.r.flap(q.flap);
    }
  }
  function updateGungnir(p, dt) {
    if (p.life < 0.1 || player.state === 'dead') { p.life = 0; player.weaponAway = false; stage.remove(p.mesh); return; }
    p.t += dt;
    if (!p.back) {
      p.x += p.dir * 2100 * dt;
      if (Math.abs(p.x - p.from) > 1150 || p.x < 20 || p.x > FIELD_W - 20) { p.back = true; p.t = 0; p.hits = new Set(); }
    } else {
      const h = player.body.joint('handR'), hx = pixelX(h.x), hy = pixelY(h.y);
      const dx = hx - p.x, dy = hy - p.y, d = Math.hypot(dx, dy) || 1, v = Math.min(2600, 900 + p.t * 3600) * dt;
      if (d < Math.max(45, v)) {
        p.life = 0; player.weaponAway = false; stage.remove(p.mesh);
        const at = screen({ x: hx, y: hy }, player.z);
        addFlash(fx, at.x, at.y, 80, RUNE);
        sfxHit(0.4);
        return;
      }
      p.x += (dx / d) * v;
      p.y += (dy / d) * v;
      p.z += (player.z - p.z) * Math.min(1, dt * 6);
      p.dir = Math.sign(dx) || p.dir;
    }
    // Point first, the way it flies.
    const m = toMetres(p.x, p.y, p.z);
    p.mesh.position.set(...m);
    p.mesh.rotation.set(0, 0, -p.dir * Math.PI / 2);
    p.mesh.translateY(-0.5 * p.size);
    p.spark -= dt;
    if (p.spark <= 0) {
      p.spark = 0.03;
      const c = stage.project(...m);
      addSparks(fx, c.x - p.dir * 30, c.y, 2, RUNE, 120);
    }
    const line = (q) => !p.hits.has(q) && Math.abs(q.x - p.x) < (q.kind === 'titan' ? (q.type.radius ?? 60) + 30 : 60) && (b.phase === 'duel' || Math.abs(q.z - p.z) < DEPTH_TOLERANCE * 1.5) && (p.hits.add(q), true);
    const before = p.hits.size;
    scorch(line, p.back ? 18 : 44, [p.back ? 200 : 520, -160], 'rune', p.x - p.dir * 60, !p.back);
    if (p.hits.size > before) { fx.shake = Math.max(fx.shake, p.back ? 6 : 12); gainIchor(player, p.back ? 2 : 6); }
  }

  // --- Nezha: the Universe Ring, and the Wind Fire Wheels. ----------------------
  const FLAME = 0xff8a30;
  function lotusEvent(ev) {
    if (ev.type === 'bolt') {
      // The ring leaves his left hand, spinning, for the nearest foe ahead; it
      // strikes once, hard, and comes back.
      const h = player.body.joint('handL'), mesh = createRing();
      mesh.scale.setScalar(player.body.root.scale.x);
      stage.add(mesh);
      b.projectiles.push({ owner: 'ring', x: pixelX(h.x) + player.facing * 30, y: pixelY(h.y), z: player.z, dir: player.facing, from: player.x, back: false, t: 0, life: 4, mesh, spin: 0, target: nearestAhead({ x: player.x, z: player.z }, player.facing, 1000), struck: false });
      sfxSwing();
      sfxChime();
    }
    if (ev.type === 'ultimate') {
      // Wheels of fire under his feet: he rides back and forth across the field.
      for (let i = 0; i < 2; i++) { const w = createWheel(); w.g.scale.setScalar(player.body.root.scale.x); stage.add(w.g); wheels.push(w); }
      ride = { pass: 0, hit: new Set(), fire: 0 };
      sfxFire(1);
      sfxWave(false);
    }
  }
  const wheels = [];
  let ride = null;
  /** Before the fighter moves: three passes along the field on the wheels. */
  function steerRide(dt) {
    const f = player, riding = f.state === 'attack' && f.move === 'ultimate';
    if (!riding) {
      if (wheels.length) { for (const w of wheels) stage.remove(w.g); wheels.length = 0; }
      ride = null;
      return;
    }
    if (!ride) return;
    const k = (f.t + dt) / f.moves.ultimate.dur;
    const field_ = b.phase === 'waves' ? { minX: 360, maxX: FIELD_W - 360 } : field;
    if (k > 0.08 && k < 0.88) {
      const pass = Math.min(2, Math.floor((k - 0.08) / (0.8 / 3)));
      if (pass !== ride.pass) { ride.pass = pass; ride.hit = new Set(); f.facing = -f.facing; sfxFire(0.6); }
      f.x = Math.min(field_.maxX, Math.max(field_.minX, f.x + f.facing * 1500 * dt));
      if ((ride.fire -= dt) <= 0) {
        ride.fire = 0.035;
        const at = screen({ x: f.x - f.facing * 30, y: -10 }, f.z);
        addSpray(fx, at.x, at.y, 3, FLAME, 260, -Math.PI / 2, 1.2, 0.4);
        addSparks(fx, at.x, at.y, 2, 0xffd070, 200);
      }
      const near = (q) => {
        if (ride.hit.has(q)) return false;
        const d = Math.abs(q.x - f.x), reach = q.kind === 'titan' ? (q.type.radius ?? 60) + 60 : 110 + 50 * (q.heightScale ?? 1);
        if (d > reach || (b.phase !== 'duel' && Math.abs(q.z - f.z) > 110) || q.y > 220) return false;
        ride.hit.add(q);
        fx.shake = Math.max(fx.shake, 12);
        return true;
      };
      scorch(near, 40, [420, -520], 'fire', f.x - f.facing * 60, true);
    }
    // The wheels turn under his feet.
    wheels.forEach((w, i) => {
      const p = f.body.joint(i ? 'footR' : 'footL');
      w.g.position.set(p.x, Math.max(0.12, p.y - 0.02), p.z);
      w.g.rotation.set(0, 0, -b.time * 14 * f.facing);
      w.flames.forEach((fl, j) => { fl.scale.setScalar(0.8 + 0.4 * Math.sin(b.time * 30 + j)); });
    });
  }
  function updateRing(p, dt) {
    if (p.life < 0.1 || player.state === 'dead') { p.life = 0; stage.remove(p.mesh); return; }
    p.t += dt;
    p.spin += dt * 18;
    if (!p.back) {
      const v = 1500;
      p.x += p.dir * v * dt;
      if (p.target && p.target.state !== 'dead') home(p, dt, v);
      if (p.t > 0.75 || Math.abs(p.x - p.from) > 1000 || p.x < 20 || p.x > FIELD_W - 20) { p.back = true; p.t = 0; }
      const o = p.target && p.target.state !== 'dead' ? p.target : null;
      if (o && !p.struck && Math.abs(o.x - p.x) < (o.kind === 'titan' ? (o.type.radius ?? 60) : 50)) {
        p.struck = true;
        p.back = true;
        p.t = 0;
        scorch((q) => q === o, 42, [300, -620], 'ring', p.x - p.dir * 60, true);
        const at = screen({ x: p.x, y: p.y }, p.z);
        addRing(fx, at.x, at.y, 180, 0xffd27a, 0.3, 0.25);
        fx.shake = Math.max(fx.shake, 14);
        sfxHit(0.9);
        sfxChime();
      }
    } else {
      const h = player.body.joint('handL'), hx = pixelX(h.x), hy = pixelY(h.y);
      const dx = hx - p.x, dy = hy - p.y, d = Math.hypot(dx, dy) || 1, v = Math.min(2400, 800 + p.t * 3200) * dt;
      if (d < Math.max(40, v)) { p.life = 0; stage.remove(p.mesh); return; }
      p.x += (dx / d) * v;
      p.y += (dy / d) * v;
      p.z += (player.z - p.z) * Math.min(1, dt * 6);
    }
    const m = toMetres(p.x, p.y, p.z);
    p.mesh.position.set(...m);
    p.mesh.rotation.set(Math.PI / 2 - 0.4, p.spin, 0);
  }

  // --- Anubis: the Weighing of the Heart, and the Wrappings of the Dead. --------
  const LINEN = 0xf0e6c8, JUDGE = 0xffd27a;
  function duatEvent(ev) {
    if (ev.type === 'bolt') {
      // Light falls on the nearest foe ahead: the heavier their wounds, the
      // heavier the judgement.
      const o = nearestAhead({ x: player.x, z: player.z }, player.facing, 950);
      const from = ev.from, a = screen(from, player.z);
      addFlash(fx, a.x, a.y, 90, JUDGE);
      sfxChime();
      if (!o) return;
      const c = chest(o), top = screen({ x: c.x, y: c.y - 520 }, c.z), at = screen(c, c.z);
      later(0.08, () => {
        if (o.state === 'dead' && o.kind !== 'god') return;
        addBolt(fx, top, at, { life: 0.3, width: 12, branches: 0, color: JUDGE, rough: 0.02 });
        addBolt(fx, top, at, { life: 0.3, width: 4, branches: 0, color: 0xffffff, rough: 0.02 });
        addRing(fx, at.x, at.y + 60, 200, JUDGE, 0.35, 0.3);
        const wounds = Math.max(0, (o.maxHp ?? o.type?.hp ?? 0) - o.hp);
        scorch((q) => q === o, 24 + Math.min(60, wounds * 0.12), [160, -260], 'judge', player.x, true);
        fx.shake = Math.max(fx.shake, 12);
        sfxThunder(false);
      });
    }
    if (ev.type === 'ultimate') {
      // Bands of grave linen spiral up round every foe, bind them and crush them;
      // then judgement falls.
      fx.flash = 0.35;
      sfxWave(true);
      const list = foes();
      for (let i = 0; i < 7; i++) later(0.12 + i * 0.13, () => {
        for (const o of list) {
          if (o.state === 'dead') continue;
          const h = o.kind === 'titan' ? o.type.height * 0.9 : 320 * (o.heightScale ?? 1), w = o.kind === 'titan' ? (o.type.radius ?? 60) : 46;
          const y0 = -h * (i / 7), y1 = -h * ((i + 1.4) / 7);
          const a = screen({ x: o.x - w, y: y0 }, o.z), b2 = screen({ x: o.x + w, y: y1 }, o.z);
          addBolt(fx, a, b2, { life: 0.5, width: 9, branches: 0, color: LINEN, rough: 0.08 });
          addBolt(fx, screen({ x: o.x + w, y: y0 }, o.z), screen({ x: o.x - w, y: y1 }, o.z), { life: 0.5, width: 6, branches: 0, color: 0xd8cca8, rough: 0.08 });
          if (i < 6) scorch((q) => q === o, 12, [20, -40], 'linen', player.x);
        }
        sfxSwing();
      });
      later(1.15, () => {
        fx.flash = 0.8;
        fx.shake = Math.max(fx.shake, 22);
        sfxThunder(true);
        for (const o of foes()) {
          if (o.state === 'dead') continue;
          const at = screen(chest(o), o.z);
          addFlash(fx, at.x, at.y, 240, JUDGE);
          addSparks(fx, at.x, at.y, 26, LINEN, 900);
          scorch((q) => q === o, 44, [520, -520], 'judge', player.x, true);
        }
      });
    }
  }

  // --- Ogun: the Path Cutter, and the Iron Rain. --------------------------------
  const FORGE = 0xff8a30;
  const forged = []; // iron in the world: { mesh, t, life, step(q, dt) }
  function updateForged(dt) {
    for (let i = forged.length - 1; i >= 0; i--) {
      const q = forged[i];
      q.t += dt;
      q.step(q, dt);
      if (q.t >= q.life) { stage.remove(q.mesh); forged.splice(i, 1); }
    }
  }
  function ironEvent(ev) {
    const way = player.facing, smith = spec.id === 'chiyou' ? 'chiyou' : 'ogun'; // the same blows, each with its own forge
    if (ev.type === 'bolt') {
      // Path Cutter: the machete bites the floor and a line of iron spikes runs
      // forward through everyone in his way.
      const x0 = player.x + way * 90, z = player.z, hit = new Set();
      fx.shake = Math.max(fx.shake, 12);
      sfxQuake(0.6);
      sfxClank();
      for (let i = 0; i < 9; i++) later(i * 0.045, () => {
        const x = x0 + way * i * 95;
        if (x < field.minX - 60 || x > field.maxX + 60) return;
        thicketAt(x, z, 1.5 + i * 0.05, smith === 'ogun' ? 'iron' : 'bronze');
        const at = screen({ x, y: 0 }, z);
        addSparks(fx, at.x, at.y, 6, FORGE, 420);
        const m = toMetres(x, 0, z);
        dust.puff([m[0], 0.1, m[2] + 0.1], 0.6, 0x6a5e52);
        scorch((q) => !hit.has(q) && Math.abs(q.x - x) < 70 && (b.phase === 'duel' || Math.abs(q.z - z) < 100) && q.y < 160 && (hit.add(q), true), 38, [200, -620], 'iron', x - way * 40, true);
      });
    }
    if (ev.type === 'ultimate') {
      // Iron Rain: red-hot blades fall from the sky, three for each foe, strongest first.
      fx.flash = 0.4;
      sfxThunder(true);
      const list = foes().filter((o) => o.state !== 'dead').sort((p, q) => q.hp - p.hp);
      const targets = list.length ? [0, 1, 2].flatMap((r) => list.map((o) => o)).slice(0, Math.max(3, list.length * 3)) : [];
      targets.forEach((o, i) => later(0.2 + i * 0.12, () => {
        const x = o.state !== 'dead' ? o.x + (Math.random() - 0.5) * 60 : player.x + way * 300, z = o.z;
        const cut = () => scorch((q2) => q2 === o || (Math.abs(q2.x - x) < 80 && (b.phase === 'duel' || Math.abs(q2.z - z) < 90)), 34, [120, -380], 'iron', x - way * 20, true);
        dropWeapon(i, x, z, 0.34, () => {
          cut();
          if (smith !== 'ogun') return;
          const at = screen({ x, y: 0 }, z);
          addFlash(fx, at.x, at.y - 40, 120, FORGE);
          lava.burst(toMetres(x, -10, z));
        }, smith);
      }));
      later(0.2 + targets.length * 0.12 + 0.35, () => { fx.shake = Math.max(fx.shake, 20); sfxQuake(1); });
    }
  }

  // --- Freya: Seidr, and the Valkyries. -----------------------------------------
  const SEIDR = 0xb8ff9a, VALK = 0xfff4d8;
  function seidrEvent(ev) {
    const way = player.facing;
    if (ev.type === 'bolt') {
      // A curse of witch-light: it strikes the nearest foe ahead and keeps burning them.
      const h = player.body.joint('handL'), from = screen({ x: pixelX(h.x), y: pixelY(h.y) }, player.z);
      const o = nearestAhead({ x: player.x, z: player.z }, way, 950);
      addFlash(fx, from.x, from.y, 110, SEIDR);
      sfxChime();
      if (!o) return;
      const to = screen(chest(o), o.z);
      for (let i = 0; i < 3; i++) later(i * 0.04, () => addBolt(fx, from, to, { life: 0.2, width: 5 - i, branches: 1, color: i ? 0xe8d070 : SEIDR, rough: 0.35 }));
      later(0.1, () => {
        if (o.state === 'dead') return;
        scorch((q) => q === o, 20, [160, -120], 'seidr', player.x);
        addRing(fx, to.x, to.y, 160, SEIDR, 0.4, 0.3);
        for (let t = 1; t <= 6; t++) later(t * 0.33, () => {
          if (o.state === 'dead') return;
          const at = screen(chest(o), o.z);
          addRing(fx, at.x, at.y, 90, SEIDR, 0.3, 0.25);
          addSparks(fx, at.x, at.y, 5, SEIDR, 240);
          scorch((q) => q === o, 6, [0, 0], 'seidr', o.x);
        });
      });
    }
    if (ev.type === 'ultimate') {
      // Three Valkyries dive out of the sky with their spears, and Freya takes her
      // share of the slain.
      fx.flash = 0.5;
      sfxThunder(false);
      sfxWave(true);
      let reaped = 0;
      for (let i = 0; i < 3; i++) later(0.25 + i * 0.32, () => {
        for (const o of foes()) {
          if (o.state === 'dead') continue;
          const c = chest(o), to = screen(c, c.z), from = { x: to.x - way * (260 + i * 60), y: -60 };
          addBolt(fx, from, to, { life: 0.28, width: 14, branches: 0, color: VALK, rough: 0.03 });
          addBolt(fx, from, to, { life: 0.28, width: 5, branches: 0, color: 0xffffff, rough: 0.03 });
          addSpray(fx, to.x, to.y, 16, VALK, 800, -Math.PI / 2, 1.6, 0.5);
          addFlash(fx, to.x, to.y, 180, VALK);
          fx.shake = Math.max(fx.shake, 12);
          scorch((q) => q === o, 38, [260, -420], 'valk', o.x - way * 60, true);
          reaped += 38 * player.might;
        }
        sfxHit(0.9);
      });
      later(1.35, () => {
        if (player.state === 'dead') return;
        player.hp = Math.min(player.maxHp, player.hp + reaped * 0.3);
        flashFighter(player, VALK, 0.45);
      });
    }
  }

  // --- Erlang Shen: the Eye of Truth, and Xiaotian the celestial hound. ---------
  const TRUTH = 0xffe08a;
  function truthEvent(ev) {
    const way = player.facing;
    if (ev.type === 'bolt') {
      // The third eye opens: a beam of golden light runs from his brow through
      // everyone in his line.
      const h = player.body.joint('head'), from = { x: pixelX(h.x + way * 0.08), y: pixelY(h.y + 0.13 * player.body.root.scale.y) }; // the brow
      const a = screen(from, player.z), end = screen({ x: from.x + way * 1300, y: from.y + 40 }, player.z);
      addGlyph(fx, a.x, a.y - 10, 70, EYE, TRUTH, 0.45);
      later(0.1, () => {
        addBolt(fx, a, end, { life: 0.32, width: 16, branches: 0, color: TRUTH, rough: 0.0 });
        addBolt(fx, a, end, { life: 0.32, width: 5, branches: 0, color: 0xffffff, rough: 0.0 });
        addFlash(fx, a.x, a.y, 120, TRUTH);
        sfxThunder(false);
        const line = (q) => { const d = (q.x - from.x) * way; return d > -40 && d < 1300 && (b.phase === 'duel' || Math.abs(q.z - player.z) < DEPTH_TOLERANCE * 1.4); };
        scorch(line, 40, [300, -160], 'truth', from.x, true);
      });
    }
    if (ev.type === 'ultimate') {
      // Xiaotian bursts out at his side, races for the strongest foe and leaps at
      // them again and again.
      const target = foes().filter((o) => o.state !== 'dead').sort((p, q) => q.hp - p.hp)[0] ?? null;
      const h = createHound(), s = player.body.root.scale.x;
      h.root.scale.setScalar(s);
      stage.add(h.root);
      const m = toMetres(player.x + way * 60, 0, player.z);
      hound = { h, pos: { x: player.x + way * 60, y: 0, z: player.z }, target, t: 0, bites: 0, next: 0, leap: 0, land: 0, dir: way, left: 3.4 };
      h.root.position.set(...m);
      addFlash(fx, screen(hound.pos, player.z).x, screen(hound.pos, player.z).y - 60, 160, TRUTH);
      sfxWave(false);
    }
  }
  let hound = null;
  const LEAP = 0.42; // seconds in the air for each bite
  function updateHound(dt) {
    const q = hound;
    q.t += dt;
    q.left -= dt;
    const o = q.target && q.target.state !== 'dead' ? q.target : foes().filter((x) => x.state !== 'dead')[0] ?? null;
    if (q.left <= 0 || !o || q.bites >= 5) {
      // Gone, in a flash of gold.
      const at = screen({ x: q.pos.x, y: -60 }, q.pos.z);
      addFlash(fx, at.x, at.y, 140, TRUTH);
      stage.remove(q.h.root);
      hound = null;
      return;
    }
    const reach = o.kind === 'titan' ? (o.type.radius ?? 60) + 40 : 70;
    const dx = o.x - q.pos.x;
    q.dir = Math.sign(dx) || q.dir;
    q.next -= dt;
    if (q.leap > 0) {
      // In the air: up and onto them.
      q.leap -= dt;
      const k = 1 - q.leap / LEAP;
      q.pos.y = -Math.sin(k * Math.PI) * 130;
      q.pos.x += q.dir * 520 * dt;
      if (q.leap <= 0) {
        q.pos.y = 0;
        q.bites++;
        q.next = 0.18;
        q.land = 0.22;
        scorch((x) => x === o, 24, [180, -200], 'bite', q.pos.x - q.dir * 40, q.bites === 5);
        const at = screen(chest(o), o.z);
        addSpray(fx, at.x, at.y, 10, TRUTH, 600, -Math.PI / 2, 1.4, 0.4);
        fx.shake = Math.max(fx.shake, 10);
        sfxHit(0.8);
        q.pos.x -= q.dir * 90; // springs back for the next leap
      }
    } else if (Math.abs(dx) > reach + 60) {
      q.pos.x += q.dir * 1100 * dt; // running in
      q.pos.z += (o.z - q.pos.z) * Math.min(1, dt * 6);
    } else if (q.next <= 0) {
      q.leap = LEAP;
    }
    q.land = Math.max(0, q.land - dt);
    q.h.tick(dt, q.leap > 0 ? 'leap' : q.land > 0 ? 'land' : 'run');
    q.h.root.position.set(...toMetres(q.pos.x, q.pos.y, q.pos.z));
    q.h.root.rotation.set(0, q.dir > 0 ? 0 : Math.PI, 0);
  }

  // --- Artemis: the Piercing Arrow, and Moonfall. ----------------------------------
  const MOON = 0xd6e8ff;
  const arrows = [];
  const shoot = (o) => { const m = createArrow(o.style); m.scale.setScalar(player.body.root.scale.x * (o.size ?? (o.target ? 1.8 : 1.2))); stage.add(m); o.mesh = m; arrows.push(o); return o; };
  function huntEvent(ev) {
    const way = player.facing;
    if (ev.type === 'bolt') {
      // A silver arrow loosed level: it passes through everyone in its line.
      const h = player.body.joint('handL'), x = pixelX(h.x), y = pixelY(h.y);
      shoot({ x, y, z: player.z, vx: way * 2600, vy: 0, dmg: 40, hits: new Set(), life: 0.75, pierce: true });
      const a = screen({ x, y }, player.z);
      addFlash(fx, a.x, a.y, 80, MOON);
      sfxSwing();
      sfxChime();
    }
    if (ev.type === 'ultimate') {
      // Moonfall: she looses at the sky, the night answers, and silver arrows
      // rain on every foe.
      fx.flash = 0.35;
      sfxWave(true);
      const h = player.body.joint('handL'), x = pixelX(h.x), y = pixelY(h.y);
      for (let i = 0; i < 3; i++) shoot({ x: x + i * 10, y, z: player.z, vx: way * (400 + i * 120), vy: -2400, dmg: 0, hits: new Set(), life: 0.4 });
      for (let i = 0; i < 26; i++) later(0.35 + i * 0.045, () => {
        const alive = foes().filter((o) => o.state !== 'dead');
        if (!alive.length) return;
        const o = alive[i % alive.length], c = chest(o), fall = 0.3;
        const tx = c.x + (Math.random() - 0.5) * (o.kind === 'titan' ? 120 : 60), ty = c.y + (Math.random() - 0.3) * 80;
        shoot({ x: tx - way * 220, y: ty - 1000, z: o.z, vx: way * 220 / fall, vy: 1000 / fall, dmg: 8, hits: new Set(), life: fall, target: o });
        if (i % 4 === 0) sfxSwing();
      });
      later(0.3, () => { fx.flash = 0.25; sfxChime(); });
    }
  }
  function updateArrows(dt) {
    for (let i = arrows.length - 1; i >= 0; i--) {
      const q = arrows[i];
      q.life -= dt;
      q.x += q.vx * dt;
      q.y += q.vy * dt;
      if ((q.seek || q.chain) && seekArrow(q, dt)) q.life = 0;
      if (q.noon) {
        // The Sun Arrow bursts on the first foe it meets; it burns as it flies.
        const o = foes().find((f) => f.state !== 'dead' && Math.abs(f.x - q.x) < (f.kind === 'titan' ? (f.type.radius ?? 60) : 40) && (b.phase === 'duel' || Math.abs(f.z - q.z) < DEPTH_TOLERANCE * 1.4));
        if (o) { sunBurst(q.x, chest(o).y, o.z, Math.sign(q.vx)); q.life = 0; }
        else if (Math.random() < 0.8) { const at = screen({ x: q.x - q.vx * 0.01, y: q.y }, q.z); addSparks(fx, at.x, at.y, 1, NOON, 90); }
      }
      if (q.pierce) {
        for (const o of foes()) {
          if (o.state === 'dead' || q.hits.has(o)) continue;
          const reach = o.kind === 'titan' ? (o.type.radius ?? 60) : 40;
          if (Math.abs(o.x - q.x) < reach && (b.phase === 'duel' || Math.abs(o.z - q.z) < DEPTH_TOLERANCE * 1.4)) {
            q.hits.add(o);
            scorch((t) => t === o, q.dmg, [260, -140], 'moon', q.x - q.vx * 0.02, true);
            const at = screen(chest(o), o.z);
            addSpray(fx, at.x, at.y, 10, MOON, 700, q.vx > 0 ? 0 : Math.PI, 0.6, 0.35);
            addFlash(fx, at.x, at.y, 90, MOON);
          }
        }
      }
      if (q.life <= 0 || q.x < -200 || q.x > 2120) {
        if (q.target && q.target.state !== 'dead') {
          scorch((t) => t === q.target, q.dmg, [60, -40], 'moon', q.x - q.vx * 0.05, false);
          const at = screen({ x: q.x, y: q.y }, q.z), from = screen({ x: q.x - q.vx * 0.12, y: q.y - q.vy * 0.12 }, q.z);
          addBolt(fx, from, at, { life: 0.18, width: 4, branches: 0, color: MOON, rough: 0 });
          addSparks(fx, at.x, at.y, 5, MOON, 260);
          fx.shake = Math.max(fx.shake, 4);
        }
        stage.remove(q.mesh);
        arrows.splice(i, 1);
        continue;
      }
      q.mesh.position.set(...toMetres(q.x, q.y, q.z));
      q.mesh.rotation.set(0, 0, Math.atan2(-q.vy, q.vx));
    }
  }

  // --- Apollo: the Sun Arrow, and the Blaze of Noon. ----------------------------
  // The god of light and healing. His arrow bursts into sunfire on the first foe
  // it reaches and burns those beside it, and every foe it burns mends him. At
  // noon the sun stands over the field and its light falls on every foe at once.
  const NOON = 0xffd36a;
  const mendApollo = (hp) => {
    if (player.state === 'dead' || hp <= 0) return;
    player.hp = Math.min(player.maxHp, player.hp + hp);
    flashFighter(player, NOON, 0.25);
    const at = screen(chest(player), player.z);
    addSparks(fx, at.x, at.y, 8, 0xfff1c0, 240);
    addRing(fx, at.x, at.y, 90, 0xfff1c0, 0.3);
  };
  function sunBurst(x, y, z, way) {
    let burned = 0;
    scorch((o) => Math.abs(o.x - x) < (o.kind === 'titan' ? (o.type.radius ?? 60) + 110 : 130) && (b.phase === 'duel' || Math.abs(o.z - z) < 60) && (burned += 1), 44, [320, -170], 'sun', x - way * 40, false);
    const at = screen({ x, y }, z);
    addFlash(fx, at.x, at.y, 200, NOON);
    addRing(fx, at.x, at.y, 170, 0xfff1c0, 0.3);
    addSparks(fx, at.x, at.y, 14, NOON, 420);
    fx.shake = Math.max(fx.shake, 8);
    sfxFire(0.3);
    for (let k = 0; k < Math.min(3, burned); k++) later(0.15 + k * 0.12, () => mendApollo(12));
  }
  function noonEvent(ev) {
    const way = player.facing;
    const h = player.body.joint('handL'), x = pixelX(h.x), y = pixelY(h.y);
    if (ev.type === 'bolt') {
      shoot({ x, y, z: player.z, vx: way * 2200, vy: 0, dmg: 0, hits: new Set(), life: 0.7, noon: true, style: 'sun', size: 1.6 });
      const a = screen({ x, y }, player.z);
      addFlash(fx, a.x, a.y, 110, NOON);
      sfxSwing();
      sfxChime();
    }
    if (ev.type === 'ultimate') {
      // He looses at the sky; the sun gathers above the field, then its light falls.
      shoot({ x, y, z: player.z, vx: way * 300, vy: -2600, dmg: 0, hits: new Set(), life: 0.35, style: 'sun', size: 1.6 });
      sfxWave(true);
      const sun = () => ({ x: Math.max(200, Math.min(FIELD_W - 200, player.x + way * 300)), y: -player.y - 560, z: player.z });
      for (let i = 0; i < 7; i++) later(0.2 + i * 0.06, () => { const c = screen(sun(), player.z); addFlash(fx, c.x, c.y, 90 + i * 36, NOON); });
      later(0.62, () => {
        if (player.state === 'dead') return;
        const s0 = sun(), c = screen(s0, player.z);
        addRing(fx, c.x, c.y, 900, 0xfff1c0, 0.55);
        addRing(fx, c.x, c.y, 480, NOON, 0.45);
        addFlash(fx, c.x, c.y, 420, 0xfff6d8);
        fx.flash = 1.1; fx.shake = 22;
        sfxThunder(true);
        sfxChime();
        const struck = foes().filter((o) => o.state !== 'dead');
        // A shaft of light from the sun to each foe.
        for (const o of struck) {
          const to = screen(chest(o), o.z);
          for (let i = 0; i < 4; i++) later(i * 0.05, () => addBolt(fx, c, to, { life: 0.1, width: 16 - i * 3, branches: 0, color: i % 2 ? 0xfff1c0 : NOON, rough: 0 }));
        }
        scorch(() => true, 100, [300, -300], 'sun', player.x, true);
        // Those it struck burn on a while; the light mends him.
        for (let k = 1; k <= 4; k++) later(k * 0.4, () => {
          for (const o of struck) {
            if (o.state === 'dead') continue;
            const at = screen(chest(o), o.z);
            addSparks(fx, at.x, at.y, 6, NOON, 260);
            scorch((t) => t === o, 8, [0, 0], 'hunt', o.x);
          }
        });
        for (let k = 0; k < 4; k++) later(0.2 + k * 0.3, () => mendApollo(15));
      });
    }
  }

  // --- Sekhmet: the Desert Breath, and the Slaughter Frenzy. ----------------------
  const LION = 0xff8a2a, FRENZY = 0xd8261c;
  const burns = new Map(); // foe -> { left, tick }: seconds of burning, and to the next sting
  let lionBreath = null, frenzy = 0, frenzyPulse = 0;
  const lionBurn = (o, s) => { const q = burns.get(o); if (q) q.left = Math.max(q.left, s); else burns.set(o, { left: s, tick: 0.5 }); };
  const mendSekhmet = (hp) => {
    if (player.state === 'dead' || hp <= 0) return;
    player.hp = Math.min(player.maxHp, player.hp + hp);
    const at = screen(chest(player), player.z);
    addSparks(fx, at.x, at.y, 5, FRENZY, 200);
  };
  /** Every blow she lands in the frenzy feeds her, and sets the foe alight. */
  function lionStrike(o, dmg) {
    if (frenzy <= 0) return;
    mendSekhmet(Math.round(dmg * 0.3));
    lionBurn(o, 3);
  }
  function lionTick(dt) {
    frenzy = Math.max(0, frenzy - dt);
    player.might = (spec.might ?? 1) * (frenzy > 0 ? 1.5 : 1);
    player.haste = frenzy > 0 ? 1.3 : 1;
    if (frenzy > 0 && (frenzyPulse -= dt) <= 0) {
      frenzyPulse = 0.4;
      flashFighter(player, FRENZY, 0.2);
      const at = screen(chest(player), player.z);
      addSparks(fx, at.x, at.y, 6, LION, 260);
    }
    if (lionBreath) updateLionBreath(dt);
    for (const [o, q] of burns) {
      q.left -= dt;
      q.tick -= dt;
      if (o.state === 'dead' || q.left <= 0) { burns.delete(o); continue; }
      if (q.tick <= 0) {
        q.tick = 0.5;
        const at = screen(chest(o), o.z);
        addSparks(fx, at.x, at.y, 7, LION, 300);
        addFlash(fx, at.x, at.y, 50, LION);
        scorch((t) => t === o, 6, [0, 0], 'fire', o.x);
      }
    }
  }
  function updateLionBreath(dt) {
    const q = lionBreath;
    if (player.state !== 'attack') { if (q.flames) q.flames.material.uniforms.stop.value = -1; lionBreath = null; return; }
    if (!q.flames) { q.flames = fire.breath(mouth(), [player.facing, -0.08, 0], q.left); sfxFire(1.0); }
    q.flames.material.uniforms.origin.value.set(...mouth());
    const wall = Math.max(0, ...foes().map((o) => (o.x - player.x) * player.facing).filter((v) => v > 0 && v < 700));
    q.flames.material.uniforms.wall.value = wall ? Math.max(0.25, (wall - 40) * PX - 0.1) : 99;
    q.t += dt;
    q.left -= dt;
    q.tick -= dt;
    fx.shake = Math.max(fx.shake, 6);
    const ahead = (x) => (x - player.x) * player.facing;
    const reach = Math.min(1, q.t * 3.5) * 640;
    if (q.tick <= 0 && q.n < 4) {
      q.tick = 0.15;
      q.n += 1;
      const near = (o) => ahead(o.x) > -30 && ahead(o.x) < reach + (o.kind === 'titan' ? o.type.radius ?? 60 : 0) && (b.phase === 'duel' || b.phase === 'champion' || Math.abs(o.z - player.z) < 70 + ahead(o.x) * 0.16);
      const struck = foes().filter(near);
      scorch(near, 10, [160, -40], 'fire', player.x);
      for (const o of struck) {
        lionBurn(o, 4);
        const at = screen(chest(o), o.z);
        addFlash(fx, at.x, at.y, 110, LION);
      }
    }
    const m = stage.project(...mouth());
    if ((q.spray = (q.spray ?? 0) - dt) <= 0) {
      q.spray = 0.05;
      addSpray(fx, m.x, m.y, 10, Math.random() < 0.5 ? LION : 0xffc860, 900, player.facing > 0 ? 0 : Math.PI, 0.35);
      addFlash(fx, m.x, m.y, 60, 0xffc860);
    }
    if (q.left <= 0) lionBreath = null;
  }
  function lionEvent(ev) {
    if (ev.type === 'bolt') {
      // The hot wind of the desert, breathed out of the lioness's mouth.
      const m = mouth(), at = stage.project(...m);
      addFlash(fx, at.x, at.y, 120, LION);
      lionBreath = { t: 0, left: 0.6, tick: 0.05, n: 0, flames: null };
    }
    if (ev.type === 'ultimate') {
      // Her roar: a red shock throws back all who stand near, and the frenzy takes her.
      const at = screen({ x: player.x, y: -160 }, player.z), ground = screen({ x: player.x, y: 0 }, player.z);
      fx.shake = Math.max(fx.shake, 22);
      fx.flash = 0.5;
      addFlash(fx, at.x, at.y, 260, FRENZY);
      addRing(fx, ground.x, ground.y, 520, FRENZY, 0.5, 0.3);
      addRing(fx, at.x, at.y, 320, LION, 0.4, 0.3);
      addSparks(fx, at.x, at.y, 30, LION, 620);
      sfxQuake(0.9);
      sfxFire(1.2);
      const near = (q) => Math.abs(q.x - player.x) < 380 && (b.phase !== 'waves' || Math.abs(q.z - player.z) < 140);
      const struck = foes().filter(near);
      scorch(near, 30, [640, -260], 'fire', player.x, true);
      for (const o of struck) lionBurn(o, 4);
      frenzy = 8;
      frenzyPulse = 0;
      flashFighter(player, FRENZY, 0.5);
    }
  }

  // --- Tyr: the Oath Ward, and the Judgement of the Thing. ---------------------
  // While the ward stands he takes half of every blow and nothing staggers him;
  // whoever strikes him has broken the peace, and chains of light bind them. The
  // Judgement brings his rune down on every foe, hardest on the oathbreakers.
  const OATH = 0xc8dcff, VERDICT = 0xfff0c0;
  const TIWAZ = 'M256 36 L424 206 L388 242 L282 136 L282 476 L230 476 L230 136 L124 242 L88 206 Z';
  const oathbound = new Map(), oathbreakers = new Map(); // foe -> seconds bound; foe -> seconds marked
  let ward = 0, wardPulse = 0;
  const feet = (o) => screen({ x: o.x, y: -o.y }, o.z);
  function bindOath(o, secs) {
    if (o.state === 'dead') return;
    const t = o === b.boss ? secs * 0.6 : secs; // Atlas shrugs it off sooner
    oathbound.set(o, Math.max(oathbound.get(o) ?? 0, t));
    oathbreakers.set(o, 12);
  }
  function oathTick(dt) {
    ward = Math.max(0, ward - dt);
    player.ward = player.state === 'dead' ? 0 : ward;
    if (ward > 0 && (wardPulse -= dt) <= 0) {
      wardPulse = 0.45;
      const g = feet(player), c = screen(chest(player), player.z);
      addRing(fx, g.x, g.y, 150, OATH, 0.5, 0.3);
      addGlyph(fx, c.x, c.y - 10, 150, TIWAZ, OATH, 0.45);
    }
    // Whoever struck him while the ward stood.
    if (player.wardStruck?.length) {
      for (const x of player.wardStruck) {
        const o = foes().filter((q) => Math.abs(q.x - x) < 260).sort((p, q) => Math.abs(p.x - x) - Math.abs(q.x - x))[0];
        if (!o || (oathbound.get(o) ?? 0) > 0.3) continue;
        bindOath(o, 1.8);
        const a = screen(chest(player), player.z), c = screen(chest(o), o.z);
        addBolt(fx, a, c, { color: OATH, width: 4, branches: 1, rough: 0.12, life: 0.35 });
        addGlyph(fx, c.x, c.y - 90, 140, TIWAZ, OATH, 0.7);
        sfxClank();
        scorch((t) => t === o, 14, [120, -40], 'oath', player.x);
      }
      player.wardStruck.length = 0;
    }
    for (const [o, t] of oathbound) {
      const left = t - dt;
      if (o.state === 'dead' || left <= 0) { oathbound.delete(o); continue; }
      oathbound.set(o, left);
      holdStill(o);
      if (Math.random() < dt * 10) { const c = screen(chest(o), o.z); addSparks(fx, c.x, c.y + (Math.random() - 0.5) * 80, 3, OATH, 160); }
    }
    for (const [o, t] of oathbreakers) { if (o.state === 'dead' || t - dt <= 0) oathbreakers.delete(o); else oathbreakers.set(o, t - dt); }
  }
  function oathEvent(ev) {
    if (ev.type === 'bolt') {
      // He plants the shield and swears: the ward rises round him and pushes back whoever stands close.
      ward = 5;
      wardPulse = 0;
      const g = feet(player), c = screen(chest(player), player.z);
      fx.shake = Math.max(fx.shake, 8);
      addRing(fx, g.x, g.y, 300, OATH, 0.5, 0.3);
      addFlash(fx, c.x, c.y, 150, OATH);
      addGlyph(fx, c.x, c.y - 30, 260, TIWAZ, OATH, 0.8);
      addSparks(fx, c.x, c.y, 16, OATH, 420);
      sfxChime();
      sfxClank();
      const near = (q) => Math.abs(q.x - player.x) < 200 && (b.phase !== 'waves' || Math.abs(q.z - player.z) < 120);
      scorch(near, 12, [420, -80], 'oath', player.x);
      flashFighter(player, OATH, 0.4);
    }
    if (ev.type === 'ultimate') {
      // The Judgement: his rune hangs over every foe on the field, then falls.
      fx.flash = 0.35;
      sfxChime();
      sfxThunder();
      const struck = foes().filter((q) => Math.abs(q.x - player.x) < 1100);
      struck.forEach((o, k) => {
        const c = screen(chest(o), o.z);
        addGlyph(fx, c.x, c.y - 230, 220, TIWAZ, VERDICT, 0.55);
        later(0.3 + k * 0.08, () => {
          if (o.state === 'dead') return;
          const guilty = oathbreakers.has(o), at = screen(chest(o), o.z), g = feet(o);
          addBolt(fx, { x: at.x, y: at.y - 320 }, at, { color: VERDICT, width: guilty ? 12 : 8, branches: 3, rough: 0.1, life: 0.35 });
          addGlyph(fx, at.x, at.y - 40, guilty ? 300 : 220, TIWAZ, VERDICT, 0.6);
          addRing(fx, g.x, g.y, guilty ? 360 : 260, VERDICT, 0.45, 0.3);
          addFlash(fx, at.x, at.y, guilty ? 220 : 150, VERDICT);
          addSparks(fx, at.x, at.y, guilty ? 30 : 18, OATH, 560);
          fx.shake = Math.max(fx.shake, guilty ? 22 : 14);
          sfxQuake(guilty ? 0.9 : 0.6);
          scorch((t) => t === o, guilty ? 64 : 36, guilty ? [520, -440] : [300, -180], 'oath', player.x, true);
          if (!guilty) oathbreakers.set(o, 12); // judged once, marked after
        });
      });
    }
  }

  // --- Medusa: the Stone Gaze, and the Gorgon's Wrath. ----------------------------
  // Stone holds a foe where it stands; every blow on stone lands half again as hard
  // (see judged). Champions and kings shake it off sooner.
  const GAZE = 0xc8f0a8, STONE_DUST = 0xb8b2a4;
  const stoneFor = (o, secs) => (o.kind === 'titan' ? secs : secs * 0.5);
  function petrify(o, secs) {
    if (o.state === 'dead' || o.hp <= 0) return;
    o.stone = Math.max(o.stone ?? 0, stoneFor(o, secs));
    const c = screen(chest(o), o.z), g = feet(o);
    addRing(fx, g.x, g.y, 180, STONE_DUST, 0.45, 0.3);
    addSparks(fx, c.x, c.y, 14, STONE_DUST, 260);
    addFlash(fx, c.x, c.y, 90, GAZE);
    sfxClank();
  }
  function shatter(o, dmg) {
    if (o.state === 'dead' || !(o.stone > 0)) return;
    const c = screen(chest(o), o.z);
    addSparks(fx, c.x, c.y, 26, STONE_DUST, 520);
    addFlash(fx, c.x, c.y, 140, 0xfff4e0);
    scorch((t) => t === o, dmg, [360, -220], 'gaze', player.x, true);
    o.stone = 0;
  }
  function gorgonEvent(ev) {
    const way = player.facing;
    const h = player.body.joint('head'), eyes = screen({ x: pixelX(h.x) + way * 20, y: pixelY(h.y) }, player.z);
    if (ev.type === 'bolt') {
      // Her eyes flare; the nearest foes ahead meet them and turn to stone.
      addFlash(fx, eyes.x, eyes.y, 130, GAZE);
      addGlyph(fx, eyes.x + way * 60, eyes.y, 150, EYE, GAZE, 0.5);
      sfxChime();
      const ahead = foes().filter((o) => (o.x - player.x) * way > -10 && Math.abs(o.x - player.x) < 820 && (b.phase !== 'waves' || Math.abs(o.z - player.z) < 150))
        .sort((p, q) => Math.abs(p.x - player.x) - Math.abs(q.x - player.x)).slice(0, 3);
      ahead.forEach((o, k) => later(0.06 + k * 0.07, () => {
        const c = screen(chest(o), o.z);
        addBolt(fx, eyes, c, { color: GAZE, width: 3, branches: 0, rough: 0.05, life: 0.25 });
        petrify(o, 2.6);
      }));
    }
    if (ev.type === 'ultimate') {
      // The serpents rise: every foe that faces her turns to stone, then the stone splits.
      fx.flash = 0.45;
      fx.shake = Math.max(fx.shake, 10);
      addFlash(fx, eyes.x, eyes.y, 260, GAZE);
      addRing(fx, eyes.x, eyes.y, 900, GAZE, 0.5, 0.3);
      sfxChime();
      sfxQuake(0.5);
      const all = foes().filter((o) => Math.abs(o.x - player.x) < 1300);
      all.forEach((o, k) => later(0.05 * k, () => petrify(o, 3.2)));
      later(1.5, () => {
        fx.shake = Math.max(fx.shake, 20);
        sfxShatter();
        sfxQuake(0.8);
        for (const o of all) shatter(o, 46);
      });
    }
  }

  // --- Kronos: the Scythe of Ages, and the Hour of Stillness. ---------------------
  // The scythe's crescent slows whoever it passes through; the Hour stops time for
  // every foe, and when it starts again the hours he took fall on them at once.
  const AGES = 0xffe2a8, HOUR = 0xd8b060;
  const CRESCENT = 'M380 56 A210 210 0 1 0 380 456 A170 170 0 1 1 380 56 Z';
  const CLOCK = 'M256 40 A216 216 0 1 1 255.9 40 Z M256 84 A172 172 0 1 0 256.1 84 Z M244 120 L268 120 L268 262 L360 330 L346 350 L244 274 Z';
  /** A crescent of time thrown along the ground; calls strike(o) once for each it passes. */
  function scythe(fromX, z, way, owner, strike) {
    const struck = new Set();
    for (let k = 0; k < 7; k++) later(k * 0.06, () => {
      if (owner.state === 'dead') return;
      const x = fromX + way * (110 + k * 140), at = screen({ x, y: -150 * owner.heightScale }, z);
      addGlyph(fx, at.x, at.y, 220 * owner.heightScale, CRESCENT, AGES, 0.35);
      if (k % 2 === 0) addSparks(fx, at.x, at.y, 6, HOUR, 240);
      for (const o of owner === player ? foes() : [player]) {
        if (struck.has(o) || Math.abs(o.x - x) > 90 || (b.phase === 'waves' && Math.abs(o.z - z) > 80) || o.y > 260) continue;
        struck.add(o);
        strike(o);
      }
    });
    sfxSwing();
  }
  function timeEvent(ev) {
    const way = player.facing;
    if (ev.type === 'bolt') {
      scythe(player.x, player.z, way, player, (o) => {
        scorch((t) => t === o, 40, [260, -60], 'time', player.x);
        o.slow = 4;
      });
    }
    if (ev.type === 'ultimate') {
      const c = screen(chest(player), player.z), g = feet(player);
      fx.flash = 0.6;
      fx.shake = Math.max(fx.shake, 14);
      addGlyph(fx, c.x, c.y - 120, 420, CLOCK, HOUR, 0.9);
      addRing(fx, g.x, g.y, 1100, AGES, 0.6, 0.3);
      sfxChime();
      sfxQuake(0.7);
      b.hud.banner('The Hour of Stillness', 1.4);
      const all = foes().filter((o) => Math.abs(o.x - player.x) < 1400);
      for (const o of all) o.stopped = 3;
      later(3, () => {
        fx.flash = 0.4;
        fx.shake = Math.max(fx.shake, 22);
        sfxQuake(0.9);
        for (const o of all) {
          if (o.state === 'dead') continue;
          o.stopped = 0;
          const at = screen(chest(o), o.z);
          addGlyph(fx, at.x, at.y, 200, CLOCK, HOUR, 0.5);
          addFlash(fx, at.x, at.y, 150, AGES);
          scorch((t) => t === o, 64, [420, -300], 'time', player.x, true);
        }
      });
    }
  }
  /** Kronos as the boss: the same powers, turned on you. */
  function timeBossEvent(ev) {
    const f = b.boss;
    if (ev.type === 'bolt') {
      scythe(f.x, f.z, f.facing, f, (o) => {
        if (o.state === 'roll' || o.invuln > 0) return;
        if (hitFighter(o, 30, 300, -80, f.x) === 'hit') { o.slow = 2.5; flashFighter(o, AGES, 0.4); }
      });
    }
    if (ev.type === 'ultimate') {
      // The clock face gathers over him (the tell); a roll or a jump escapes the Hour.
      const c = screen(chest(f), f.z);
      addGlyph(fx, c.x, c.y - 140, 360, CLOCK, HOUR, 0.7);
      sfxChime();
      b.hud.banner('The Hour of Stillness', 1.4);
      later(0.6, () => {
        if (b.boss !== f || f.state === 'dead') return;
        fx.flash = 0.6;
        fx.shake = Math.max(fx.shake, 14);
        const g = feet(f);
        addRing(fx, g.x, g.y, 1100, AGES, 0.6, 0.3);
        sfxQuake(0.7);
        if (player.y > 60 || player.state === 'roll' || player.invuln > 0) return;
        player.stopped = 1.5;
        later(1.5, () => {
          if (player.state === 'dead') return;
          const at = screen(chest(player), player.z);
          addGlyph(fx, at.x, at.y, 200, CLOCK, HOUR, 0.5);
          addFlash(fx, at.x, at.y, 150, AGES);
          hitFighter(player, 48, 420, -300, f.x);
        });
      });
    }
  }

  // --- The realm bosses (2026-12-14): borrowed powers, turned on you. Each has a
  // tell, and a way out: a jump, a roll, or getting off the spot that was marked.
  const dodging = (o) => o.state === 'roll' || o.invuln > 0;
  function strikeYou(f, dmg, kb, kind, from = f.x, big = false) {
    if (player.state === 'dead' || f.state === 'dead') return null;
    const r = hitFighter(player, dmg * (f.damageScale ?? 1), kb[0], kb[1], from);
    if (r === 'hit') impact(kind, chest(player), Math.sign(player.x - from) || 1, player, big);
    else if (r) strikeFeedback(r, { ...chest(player), move: { dmg } }, player, f);
    return r;
  }
  /** A spot on the floor is marked, then struck: step off it. */
  function markFloor(x, z, color, wait, fn) {
    const g = screen({ x, y: 0 }, z);
    addRing(fx, g.x, g.y, 150, color, wait, 0.4);
    addRing(fx, g.x, g.y, 70, color, wait * 0.7, 0.3);
    later(wait, fn);
  }
  const live = (f) => () => b.boss === f && f.state !== 'dead';

  // Surtr: the Flame of Muspell (three molten rocks thrown where you are going) and
  // Ragnarok Fire (his breath pours along the floor; jump over it or roll through).
  const MUSPELL = 0xff6a20;
  function surtrEvent(ev) {
    const f = b.boss, ok = live(f);
    if (ev.type === 'bolt') {
      const h = f.body.joint('handR'), at = screen({ x: pixelX(h.x), y: pixelY(h.y) }, f.z);
      addFlash(fx, at.x, at.y, 150, MUSPELL);
      for (let i = 0; i < 3; i++) later(i * 0.12, () => {
        if (!ok()) return;
        const p = { owner: 'lava', from: { type: { damage: 30 * (f.damageScale ?? 1) }, get x() { return f.x; }, z: f.z, boss: f }, x: pixelX(h.x), y: pixelY(h.y), z: f.z, life: 3, back: false };
        aimRock(p, player.x + player.vx * 0.22 + (i - 1) * 140, -150, player.z, Math.min(1.1, Math.max(0.6, Math.abs(player.x - f.x) / 750)));
        p.stone = lava.throwStone(toMetres(p.x, p.y, p.z), [f.facing, 0, 0], new THREE.Mesh(rockGeometry(), rockMaterial()));
        b.projectiles.push(p);
        sfxFire(0.5);
      });
      sfxSwing();
    }
    if (ev.type === 'ultimate') {
      b.hud.banner('Ragnarok Fire', 1.4);
      const top = stage.project(...f.weapon.point(1).toArray());
      addFlash(fx, top.x, top.y, 220, MUSPELL);
      fx.flash = 0.4;
      sfxFire(1);
      later(0.45, () => { if (ok()) foeBreath = { t: 0, left: 1.1, tick: 0, flames: null }; });
    }
  }
  let foeBreath = null;
  function updateFoeBreath(f, dt) {
    const q = foeBreath, h = f.body.joint('head'), at = [h.x + f.facing * 0.18 * (f.heightScale ?? 1), h.y - 0.1, h.z];
    if (f.state === 'dead' || f.state === 'hurt' || f.state === 'down') q.left = 0;
    if (!q.flames && q.left > 0) { q.flames = fire.breath(at, [f.facing, -0.28, 0], q.left); sfxFire(1.3); }
    if (q.flames) { q.flames.material.uniforms.origin.value.set(...at); q.flames.material.uniforms.wall.value = 99; }
    q.t += dt;
    q.left -= dt;
    q.tick -= dt;
    fx.shake = Math.max(fx.shake, 7);
    const ahead = (player.x - f.x) * f.facing, reach = Math.min(1, q.t * 3) * 900;
    if (q.tick <= 0 && q.left > 0) {
      q.tick = 0.16;
      if (ahead > -20 && ahead < reach && player.y < 110 && !dodging(player)) strikeYou(f, 9, [180, -40], 'fire');
      const m = toMetres(f.x + f.facing * Math.min(reach, 700) * Math.random(), 0, f.z);
      lava.burst(m);
    }
    if (q.left <= 0) { if (q.flames) q.flames.material.uniforms.stop.value = -1; foeBreath = null; }
  }

  // Oceanus: River of the World (a wave rolls at you; jump it) and the Encircling
  // Flood (a wall of water crosses the whole floor; roll through it as it breaks).
  function oceanusEvent(ev) {
    const f = b.boss, big = ev.type === 'ultimate', dir = f.facing;
    if (big) { b.hud.banner('The Encircling Flood', 1.4); fx.shake = 10; sfxWave(true); }
    else sfxWave(false);
    later(big ? 0.55 : 0.05, () => {
      if (!live(f)()) return;
      const mesh = createWave(big);
      stage.add(mesh.root);
      const x = big ? (dir > 0 ? -260 : FIELD_W + 260) : f.x + dir * 90;
      b.projectiles.push({ owner: 'foewave', x, z: 110, dir, vx: dir * (big ? 1400 : 1050), life: big ? 2.1 : 1.2, max: big ? 2.1 : 1.2, big, mesh, hit: false, broke: false, f });
      if (big) fx.flash = 0.3;
    });
  }
  function updateFoeWave(p, dt) {
    p.x += p.vx * dt * (p.broke ? 0.22 : 1);
    const age = 1 - Math.max(0, p.life) / p.max;
    const rise = Math.min(1, age * (p.big ? 7 : 9)), fall = Math.min(1, (1 - age) * 5);
    p.mesh.update(toMetres(p.x, 0, p.z), p.dir, rise * fall, b.time);
    const dx = (player.x - p.x) * p.dir;
    if (!p.hit && dx > -(p.big ? 130 : 70) && dx < (p.big ? 260 : 140) && player.state !== 'dead') {
      if (p.big ? !dodging(player) : player.y < 120 && !dodging(player)) {
        p.hit = true;
        strikeYou(p.f, p.big ? 60 : 32, p.big ? [900, -420] : [640, -110], 'water', p.x - p.dir, p.big);
        if (!p.big) { p.broke = true; p.life = Math.min(p.life, 0.24); }
      }
    }
    if (p.x < -400 || p.x > FIELD_W + 400) p.life = Math.min(p.life, 0.05);
    if (p.life <= 0) { stage.remove(p.mesh.root); p.mesh.dispose(); }
  }

  // Set: the Sandstorm (a whirlwind of red sand rolls at you; jump it) and the Red
  // Storm (a gale, then six bolts on the spots you stood on; keep moving).
  const SAND = 0xd89a5a;
  function setEvent(ev) {
    const f = b.boss, ok = live(f), way = f.facing;
    if (ev.type === 'bolt') {
      const x0 = f.x + way * 60;
      let caught = 0, last = -1;
      sfxWave(false);
      for (let i = 0; i <= 20; i++) later(i * 0.05, () => {
        if (!ok()) return;
        const x = x0 + way * i * 50, m = toMetres(x, 0, 110);
        if (x < field.minX - 80 || x > field.maxX + 80) return;
        for (let h = 0; h < 3; h++) dust.puff([m[0] + Math.sin(i * 1.7 + h * 2.1) * (0.12 + h * 0.1), 0.2 + h * 0.5, m[2] + Math.cos(i * 1.7 + h * 2.1) * 0.1], 0.5 + h * 0.25, h === 2 ? 0x9a5a3a : SAND);
        if (i % 3) return;
        const at = screen({ x, y: -140 }, 110);
        addRing(fx, at.x, at.y, 120, SAND, 0.25, 0.2);
        if (caught < 2 && i - last > 3 && Math.abs(player.x - x) < 100 && player.y < 150 && !dodging(player)) { caught += 1; last = i; strikeYou(f, 14, [120, -380], 'gale', x - way * 30); }
      });
    }
    if (ev.type === 'ultimate') {
      b.hud.banner('The Red Storm', 1.4);
      fx.flash = 0.4;
      sfxWave(true);
      b.night = 0.5;
      later(2.6, () => { b.night = 0; });
      if (Math.abs(player.x - f.x) < 900 && !dodging(player)) strikeYou(f, 10, [650, -160], 'gale');
      for (let i = 0; i < 6; i++) later(0.35 + i * 0.32, () => {
        if (!ok()) return;
        const x = player.x, z = 110;
        markFloor(x, z, SAND, 0.42, () => {
          if (!ok()) return;
          const g = screen({ x, y: 0 }, z);
          addBolt(fx, { x: g.x + (Math.random() - 0.5) * 160, y: -40 }, g, { width: 8, branches: 3, life: 0.3, color: i % 2 ? 0xffb070 : 0xffe0c0 });
          addFlash(fx, g.x, g.y - 60, 160, 0xffd0a0);
          fx.shake = Math.max(fx.shake, 10);
          sfxThunder(i === 5);
          if (Math.abs(player.x - x) < 85 && player.y < 260 && !dodging(player)) strikeYou(f, 22, [100, -300], 'bolt', x);
        });
      });
    }
  }

  /** One burst of forged blades (Chiyou's bronze, Ogun's iron): up through the floor in a tenth of a
   *  second, stone thrown up around them, a moment standing, then back down. */
  function thicketAt(x, z, s = 1, metal = 'bronze') {
    const t = createThicket(metal), m = toMetres(x, 0, z);
    t.root.position.set(m[0], 0, m[2]);
    t.root.rotation.y = (Math.random() - 0.5) * 0.6;
    t.root.scale.setScalar(s);
    t.blades.position.y = -0.8;
    stage.add(t.root);
    dust.puff([m[0], 0.1, m[2] + 0.1], 0.5 + s * 0.25, 0x6a5e52);
    forged.push({ mesh: t.root, t: 0, life: 1.25, step(q, dt) {
      const u = q.t;
      // out fast with a little overshoot, a shiver as it stops, then a slow sink
      const up = u < 0.09 ? 1 - Math.pow(1 - u / 0.09, 3) : 1;
      const shiver = u > 0.09 && u < 0.3 ? Math.sin((u - 0.09) * 90) * 0.03 * (1 - (u - 0.09) / 0.21) : 0;
      const down = u > 0.8 ? Math.min(1, (u - 0.8) / 0.4) : 0;
      t.blades.position.y = -0.8 * (1 - up) + shiver - 0.85 * down * down;
      for (const st of t.stones) {
        const v = st.userData.v;
        if (st.userData.rest) { st.position.y -= dt * 0.25 * down; continue; }
        v[1] -= 9.8 / s * dt;
        st.position.x += v[0] * dt / s;
        st.position.y += v[1] * dt / s;
        st.position.z += v[2] * dt / s;
        st.rotation.x += st.userData.spin[0] * dt;
        st.rotation.z += st.userData.spin[1] * dt;
        if (st.position.y < 0.015) { // one dull bounce, then it lies there
          st.position.y = 0.015;
          if (v[1] < -1.2) { v[1] *= -0.25; v[0] *= 0.4; v[2] *= 0.4; st.userData.spin[0] *= 0.3; } else st.userData.rest = true;
        }
      }
      t.crack.material.opacity = 0.55 * (1 - down);
      if (q.t + dt >= q.life) t.crack.material.dispose();
    } });
  }

  /** One of Chiyou's Hundred Weapons, or of Ogun's Iron Rain: a real weapon, point first, from high above;
   *  it bites the floor at x, z after `fall` seconds (calling onLand) and quivers. */
  function dropWeapon(i, x, z, fall, onLand, smith = 'chiyou') {
    const mesh = new THREE.Group(), loose = createLooseWeapon(i, smith), blade = loose.g, m = toMetres(x, 0, z), bite = 0.22, hot = smith === 'ogun';
    if (hot) loose.heat = 1;
    blade.rotation.set(Math.PI, Math.random() * Math.PI, 0);
    blade.scale.setScalar(1.7);
    blade.position.y = 1.7 * loose.tip; // its tip at the group's origin
    mesh.add(blade);
    mesh.position.set(m[0], 5 - bite, m[2]);
    const lean = [(Math.random() - 0.5) * 0.35, (Math.random() - 0.5) * 0.35];
    stage.add(mesh);
    let landed = false;
    forged.push({ mesh, t: 0, life: fall + 1.28, step(q) {
      const k = Math.min(1, q.t / fall);
      if (!landed) {
        q.mesh.position.set(m[0], -bite + 5 * (1 - k * k), m[2]);
        q.mesh.rotation.set(lean[0] * 0.3, 0, lean[1] * 0.3);
      }
      if (k >= 1 && !landed) {
        landed = true;
        const at = screen({ x, y: 0 }, z);
        addSparks(fx, at.x, at.y, 12, 0xffd090, 600);
        dust.puff([m[0], 0.08, m[2] + 0.1], 0.8, 0x6a5e52);
        fx.shake = Math.max(fx.shake, 12);
        sfxClank();
        onLand();
      }
      if (landed) {
        if (hot) loose.heat = Math.max(0.3, 1 - (q.t - fall) * 0.6); // it cools where it stands
        const u = q.t - fall, wob = Math.exp(-u * 7) * Math.sin(u * 55) * 0.08; // the quiver of a blade stuck in stone
        q.mesh.rotation.set(lean[0] + wob, 0, lean[1] + wob * 0.6);
        q.mesh.position.y = -bite - (u > 0.93 ? (u - 0.93) * 3.5 : 0);
      }
    } });
  }

  // Chiyou: the Forge of War (iron spikes run along the floor at you; jump them)
  // and the Hundred Weapons (blades fall where you stand; keep moving).
  function chiyouEvent(ev) {
    const f = b.boss, ok = live(f), way = f.facing;
    if (ev.type === 'bolt') {
      const x0 = f.x + way * 90;
      let hit = false;
      fx.shake = Math.max(fx.shake, 12);
      sfxQuake(0.6);
      sfxClank();
      for (let i = 0; i < 10; i++) later(0.1 + i * 0.05, () => {
        if (!ok()) return;
        const x = x0 + way * i * 95;
        if (x < field.minX - 60 || x > field.maxX + 60) return;
        thicketAt(x, 110, 1.5 + i * 0.05);
        const at = screen({ x, y: 0 }, 110);
        addSparks(fx, at.x, at.y, 4, 0xffc070, 320);
        if (!hit && Math.abs(player.x - x) < 70 && player.y < 130 && !dodging(player)) { hit = true; strikeYou(f, 30, [200, -560], 'iron', x - way * 40); }
      });
    }
    if (ev.type === 'ultimate') {
      b.hud.banner('Hundred Weapons', 1.4);
      fx.flash = 0.3;
      sfxThunder(true);
      for (let i = 0; i < 8; i++) later(0.2 + i * 0.24, () => {
        if (!ok()) return;
        const x = player.x + player.vx * 0.15, z = 110;
        markFloor(x, z, FORGE, 0.45, () => {
          if (!ok()) return;
          dropWeapon(i, x, z, 0.22, () => {
            if (Math.abs(player.x - x) < 80 && player.y < 220 && !dodging(player)) strikeYou(f, 24, [120, -380], 'iron', x);
          });
        });
      });
    }
  }

  // Sasabonsam: the Eye in the Dark (a red stare along the floor at chest height;
  // jump or roll) and the Drop from the Canopy (he flies up and falls on the spot
  // under him when he stops; run).
  const BLOODEYE = 0xff3a2a;
  function sasabonsamEvent(ev) {
    const f = b.boss, ok = live(f), way = f.facing;
    if (ev.type === 'bolt') {
      const h = f.body.joint('head'), from = { x: pixelX(h.x) + way * 30, y: pixelY(h.y) }, at = screen(from, f.z);
      addGlyph(fx, at.x, at.y - 70, 170, EYE, BLOODEYE, 0.6);
      sfxChime();
      later(0.4, () => {
        if (!ok()) return;
        const a = screen(from, f.z), y = Math.min(-60, from.y + 120), to = screen({ x: f.x + way * 1200, y }, f.z);
        for (let i = 0; i < 4; i++) later(i * 0.05, () => addBolt(fx, a, to, { life: 0.09, width: 16 - i * 3, branches: 0, color: BLOODEYE, rough: 0 }));
        sfxThunder(false);
        const ahead = (player.x - f.x) * way;
        if (ahead > -20 && ahead < 1200 && player.y < 140 && !dodging(player)) strikeYou(f, 30, [380, -120], 'war');
      });
    }
    if (ev.type === 'ultimate') {
      b.hud.banner('Drop from the Canopy', 1.4);
      f.dive = { x0: f.x, tx: player.x, landed: false, open: 0 };
      sfxLift();
    }
  }
  /** His flight: up, a hover over you that follows you, a pause (the tell), then the drop. */
  function steerFoeDive(f, dt) {
    const d = f.dive;
    if (f.state !== 'attack' || f.move !== 'ultimate') { f.dive = null; f.y = Math.max(0, f.y); return; }
    const k = (f.t + dt) / f.moves.ultimate.dur, TOP = 360;
    d.open = k < 0.1 ? k / 0.1 : k < 0.8 ? 1 : Math.max(0, 1 - (k - 0.8) / 0.18);
    if (k < 0.5) d.tx = Math.min(field.maxX - 80, Math.max(field.minX + 80, player.x));
    let x = f.x, y = 0;
    if (k < 0.12) y = 0;
    else if (k < 0.5) { const u = smooth((k - 0.12) / 0.38); y = TOP * u; x = d.x0 + (d.tx - d.x0) * u; }
    else if (k < 0.62) { y = TOP + 14 * Math.sin((k - 0.5) * 60); x = d.tx; if (!d.marked) { d.marked = true; const g = screen({ x: d.tx, y: 0 }, 110); addRing(fx, g.x, g.y, 260, BLOODEYE, 0.35, 0.4); } }
    else if (k < 0.7) { const u = (k - 0.62) / 0.08; y = TOP * (1 - u * u); x = d.tx; }
    if (k >= 0.7 && !d.landed) {
      d.landed = true;
      const g = screen({ x: d.tx, y: 0 }, 110), m = toMetres(d.tx, 0, 110);
      fx.shake = 26; fx.flash = 0.5;
      addRing(fx, g.x, g.y, 520, BLOODEYE, 0.45, 0.35);
      for (let i = 0; i < 3; i++) dust.puff([m[0] + (i - 1) * 0.4, 0.15, m[2] + 0.1], 1.3, 0x7a5a40);
      sfxQuake(1.1);
      if (Math.abs(player.x - d.tx) < 240 && player.y < 180 && !dodging(player)) strikeYou(f, 62, [520, -560], 'dive', d.tx, true);
    }
    f.x = x;
    f.y = Math.max(0, y);
    f.vy = f.y > 0 ? -GRAVITY * dt : 0;
  }

  /** Each duel boss's powers, by kit. Anyone not listed fights with Hyperion's light. */
  const FOE_POWERS = { sky: skyEvent, time: timeBossEvent, thunder: surtrEvent, sea: oceanusEvent, wind: setEvent, iron: chiyouEvent, falcon: sasabonsamEvent };

  // --- Loki: the Illusion, and Wildfire. ------------------------------------------
  const TRICK = 0x7dff9a;
  const ghosts = [];
  let blaze = null;
  function trickEvent(ev) {
    const way = player.facing;
    if (ev.type === 'bolt') {
      // A double of him, caught mid-strike, darts out ahead and cuts everyone it
      // passes, then goes up in green flame.
      const g = cloneRig(player.body.root);
      g.traverse((o) => { if (o.isMesh) { o.material = new THREE.MeshBasicMaterial({ color: TRICK, transparent: true, opacity: 0.5, depthWrite: false }); o.castShadow = false; } });
      player.body.root.parent.add(g);
      ghosts.push({ g, x: player.x + way * 30, z: player.z, dir: way, t: 0, hits: new Set() });
      const at = screen(chest(player), player.z);
      addFlash(fx, at.x, at.y, 140, TRICK);
      sfxChime();
      sfxSwing();
    }
    if (ev.type === 'ultimate') {
      // Wildfire: green flame runs out along the floor from his knives and burns
      // every foe it reaches; they smoulder after.
      fx.flash = 0.3;
      sfxFire(0.5);
      sfxWave(true);
      blaze = { x: player.x + way * 60, dir: way, t: 0, next: 0, hits: new Set() };
    }
  }
  function updateTricks(dt) {
    for (let i = ghosts.length - 1; i >= 0; i--) {
      const q = ghosts[i];
      q.t += dt;
      q.x += q.dir * 1500 * dt;
      q.g.position.x = toMetres(q.x, 0, q.z)[0];
      q.g.traverse((o) => { if (o.isMesh) o.material.opacity = 0.5 * Math.min(1, (0.42 - q.t) / 0.12); });
      for (const o of foes()) {
        if (q.hits.has(o)) continue;
        const reach = o.kind === 'titan' ? (o.type.radius ?? 60) + 30 : 60;
        if (Math.abs(o.x - q.x) < reach && (b.phase === 'duel' || Math.abs(o.z - q.z) < DEPTH_TOLERANCE * 1.4)) {
          q.hits.add(o);
          scorch((t) => t === o, 34, [260, -160], 'trick', q.x - q.dir * 40, true);
        }
      }
      if (q.t > 0.42 || q.x < -100 || q.x > 2020) {
        wild.burst(toMetres(q.x, -120, q.z));
        const at = screen({ x: q.x, y: -130 }, q.z);
        addFlash(fx, at.x, at.y, 160, TRICK);
        addSparks(fx, at.x, at.y, 14, TRICK, 420);
        player.body.root.parent.remove(q.g);
        ghosts.splice(i, 1);
      }
    }
    if (blaze) {
      const q = blaze;
      q.t += dt;
      q.x += q.dir * 1050 * dt;
      q.next -= dt;
      if (q.next <= 0) {
        q.next = 0.08;
        const lanes = b.phase === 'duel' ? [player.z] : [30, 90, 150, 210];
        for (const z of lanes) wild.ground(toMetres(q.x + (Math.random() - 0.5) * 30, 0, z), 1.1);
        if (Math.random() < 0.3) wild.burst(toMetres(q.x, -40, lanes[Math.floor(Math.random() * lanes.length)]));
      }
      for (const o of foes()) {
        if (q.hits.has(o) || Math.abs(o.x - q.x) > (o.kind === 'titan' ? (o.type.radius ?? 60) + 20 : 50)) continue;
        q.hits.add(o);
        scorch((t) => t === o, 70, [200, -320], 'trick', q.x - q.dir * 60, true);
        for (let k = 1; k <= 5; k++) later(k * 0.4, () => {
          if (o.state === 'dead') return;
          const at = screen(chest(o), o.z);
          addSparks(fx, at.x, at.y, 6, TRICK, 260);
          wild.burst(toMetres(o.x, -60, o.z));
          scorch((t) => t === o, 10, [0, 0], 'trick', o.x);
        });
      }
      if (q.t > 1.8 || q.x < -60 || q.x > 1980) blaze = null;
    }
  }

  // --- Oshun: Sweet Water, and the Golden Flood. ---------------------------------
  const HONEY = 0xffc65a;
  function riverEvent(ev) {
    const big = ev.type === 'ultimate';
    sfxWave(big);
    const mend = big ? 120 : 40;
    // Her own water mends her as it goes out.
    for (let k = 0; k < 4; k++) later(0.1 + k * 0.15, () => {
      if (player.state === 'dead') return;
      player.hp = Math.min(player.maxHp, player.hp + mend / 4);
      flashFighter(player, HONEY, 0.25);
      const at = screen(chest(player), player.z);
      addSparks(fx, at.x, at.y, 6, HONEY, 220);
    });
    if (big) { fx.flash = 0.3; fx.shake = 12; }
    const dir = player.facing;
    const mesh = createWave(big, true);
    stage.add(mesh.root);
    const x = big ? (dir > 0 ? -260 : FIELD_W + 260) : player.x + dir * 60;
    b.projectiles.push({ owner: 'sea', x, y: 0, broke: false, target: big ? null : nearestAhead({ x: player.x, z: player.z }, dir, 1100), z: big ? 110 : player.z, vx: dir * (big ? 1500 : 1150), life: big ? 1.9 : 0.85, max: big ? 1.9 : 0.85, big, dir, mesh, hits: new Set() });
  }

  // --- Ochosi: the Sure Arrow, and the Hunt. --------------------------------------
  // His arrow cannot miss: it bends in flight to the foe it was loosed at. Struck,
  // a foe is marked for judgement and takes a third more from every blow for a
  // while. The Hunt: one brass arrow that leaps from foe to foe across the field.
  const HUNT = 0xf0c060;
  const marked = guest ? judgement : (judgement = new Map()); // a fresh judgement for each battle (shared by the two in versus)
  function sureEvent(ev) {
    const way = player.facing;
    const h = player.body.joint('handL'), x = pixelX(h.x), y = pixelY(h.y);
    const start = screen({ x, y }, player.z);
    if (ev.type === 'bolt') {
      const o = nearestAhead({ x: player.x, z: player.z }, way, 1500) ?? foes().find((f) => f.state !== 'dead');
      shoot({ x, y, z: player.z, vx: way * 1500, vy: 0, dmg: 52, hits: new Set(), life: 1.4, seek: o, style: 'brass', size: 1.5, mark: true });
      addFlash(fx, start.x, start.y, 80, HUNT);
      sfxSwing();
      sfxChime();
    }
    if (ev.type === 'ultimate') {
      // The Hunt: every foe on the field in turn, nearest first, up to ten leaps.
      fx.flash = 0.3;
      sfxWave(true);
      const prey = foes().filter((o) => o.state !== 'dead').sort((a, c) => Math.abs(a.x - player.x) - Math.abs(c.x - player.x)).slice(0, 10);
      if (!prey.length) return;
      // One leap every 0.13 s: the arrow streaks from where it was to the next
      // foe and strikes as it arrives (timed, so the pause of each blow can't slow it).
      const dmg = prey.length === 1 ? 150 : 70, LEAP = 0.13;
      let from = { x, y, z: player.z };
      addFlash(fx, start.x, start.y, 140, HUNT);
      later(0.1, () => sfxChime());
      prey.forEach((o, i) => {
        const at = from;
        later(i * LEAP, () => {
          if (o.state === 'dead') return;
          const c = chest(o);
          shoot({ x: at.x, y: at.y, z: o.z, vx: (c.x - at.x) / LEAP, vy: (c.y - at.y) / LEAP, dmg: 0, hits: new Set(), life: LEAP, style: 'brass', size: 2.2 });
          addBolt(fx, screen(at, at.z), screen(c, o.z), { life: 0.22, width: 5, branches: 0, color: HUNT, rough: 0 });
          sfxSwing();
        });
        later((i + 1) * LEAP, () => {
          if (o.state === 'dead') return;
          const last = i === prey.length - 1, c = chest(o);
          scorch((t) => t === o, dmg, [last ? 240 : 120, -100], 'hunt', player.x, last);
          marked.set(o, 6);
          const hit = screen(c, o.z);
          addFlash(fx, hit.x, hit.y, last ? 150 : 100, HUNT);
          addSparks(fx, hit.x, hit.y, 8, HUNT, 300);
          fx.shake = Math.max(fx.shake, last ? 9 : 4);
        });
        from = chest(o);
        from = { x: from.x, y: from.y, z: o.z };
      });
    }
  }
  // Steering and striking for a seeking arrow; true when it is spent.
  function seekArrow(q, dt) {
    const o = q.seek;
    if (!o || o.state === 'dead') {
      // Its foe fell first: on to the next, or else fly on and fall.
      q.seek = q.chain?.shift() ?? null;
      if (!q.seek) { q.chain = null; q.life = Math.min(q.life, 0.3); }
      return false;
    }
    const c = chest(o), dx = c.x - q.x, dy = c.y - q.y, d = Math.hypot(dx, dy);
    const speed = Math.max(1500, Math.hypot(q.vx, q.vy));
    const turn = q.chain ? 1 : Math.min(1, dt * 9); // the Hunt's leaps fly straight at their next foe; the Sure Arrow bends to its own
    q.vx += (dx / d * speed - q.vx) * turn;
    q.vy += (dy / d * speed - q.vy) * turn;
    if (q.glow && Math.random() < 0.6) { const at = screen({ x: q.x, y: q.y }, q.z); addSparks(fx, at.x, at.y, 1, HUNT, 120); }
    q.z += (o.z - q.z) * Math.min(1, dt * 10);
    if (d > (o.kind === 'titan' ? 50 : 30)) return false;
    scorch((t) => t === o, q.dmg, [220, -100], 'hunt', q.x - q.vx * 0.02, false);
    if (q.mark) marked.set(o, 6);
    const at = screen(c, o.z);
    addFlash(fx, at.x, at.y, q.glow ? 130 : 90, HUNT);
    addSpray(fx, at.x, at.y, 10, HUNT, 650, q.vx > 0 ? 0 : Math.PI, 0.6, 0.35);
    fx.shake = Math.max(fx.shake, q.glow ? 7 : 4);
    if (q.chain?.length) { q.seek = q.chain.shift(); q.life = Math.max(q.life, 1.2); sfxSwing(); return false; }
    return true;
  }
  function updateMarks(dt) {
    for (const [o, t] of marked) {
      if (o.state === 'dead' || t <= dt) { marked.delete(o); continue; }
      marked.set(o, t - dt);
      if (Math.random() < dt * 5) { const c = chest(o), at = screen({ x: c.x, y: c.y - 70 }, o.z); addSparks(fx, at.x, at.y, 1, HUNT, 60); }
    }
  }

  // --- Babalú-Ayé: Plague, and the Healing Earth. --------------------------------
  // He flings a fistful of sickness from his left hand: a low cloud of dust rolls
  // out along the floor and sickens every foe it passes. The sick lose a little
  // every half second, and the sickness passes to any foe who comes near them.
  // The Healing Earth: he strikes the ground with the shashara; the earth mends
  // him, and he draws the sickness back out of every foe at once, the sicker the harder.
  const PLAGUE = 0xb07ad0, EARTH = 0xc8a46a, SICK = 6;
  const sick = new Map(); // foe -> { t: seconds left, tick, spread }
  let plague = null;
  function sicken(o, t = SICK) {
    const s = sick.get(o);
    if (s) s.t = Math.max(s.t, t);
    else sick.set(o, { t, tick: 0.5, spread: 0.6 });
  }
  function plagueEvent(ev) {
    const way = player.facing;
    if (ev.type === 'bolt') {
      const h = player.body.joint('handL'), at = screen({ x: pixelX(h.x), y: pixelY(h.y) }, player.z);
      addSpray(fx, at.x, at.y, 18, PLAGUE, 520, way > 0 ? 0 : Math.PI, 0.6, 0.4);
      addFlash(fx, at.x, at.y, 70, PLAGUE);
      sfxSwing();
      sfxWave(false);
      plague = { x: player.x + way * 40, z: player.z, dir: way, t: 0, next: 0, hits: new Set() };
    }
    if (ev.type === 'ultimate') {
      fx.flash = 0.35;
      fx.shake = 16;
      sfxQuake(1);
      const g = screen({ x: player.x, y: 0 }, player.z);
      addRing(fx, g.x, g.y, 760, EARTH, 0.55, 0.3);
      addRing(fx, g.x, g.y, 440, PLAGUE, 0.45, 0.3);
      for (let i = 0; i < 6; i++) dust.puff(toMetres(player.x + (i - 2.5) * 90, -20, player.z), 1.4, 0x8a6a48);
      let mended = 0.25 * player.maxHp;
      const prey = foes();
      prey.forEach((o, i) => later(0.15 + i * 0.06, () => {
        if (o.state === 'dead') return;
        const s = sick.get(o), c = chest(o), hit = screen(c, o.z);
        scorch((t) => t === o, 60 + (s ? 30 + Math.round(s.t * 10) : 0), [180, -380], 'earth', player.x, true);
        dust.puff(toMetres(o.x, -20, o.z), 1.6, 0x8a6a48);
        if (s) {
          // The sickness comes home to him.
          sick.delete(o);
          mended += 25;
          addBolt(fx, hit, screen(chest(player), player.z), { life: 0.35, width: 6, branches: 1, color: PLAGUE, rough: 0.3 });
          addSparks(fx, hit.x, hit.y, 10, PLAGUE, 320);
        }
      }));
      later(0.3 + prey.length * 0.06, () => {
        if (player.state === 'dead') return;
        player.hp = Math.min(player.maxHp, player.hp + mended);
        flashFighter(player, EARTH, 0.5);
        const at = screen(chest(player), player.z);
        addSparks(fx, at.x, at.y, 14, EARTH, 260);
      });
    }
  }
  function updatePlague(dt) {
    if (plague) {
      const q = plague;
      q.t += dt;
      q.x += q.dir * 760 * dt;
      q.next -= dt;
      if (q.next <= 0) {
        q.next = 0.07;
        const lanes = b.phase === 'duel' ? [q.z] : [30, 90, 150, 210];
        for (const z of lanes) dust.puff(toMetres(q.x + (Math.random() - 0.5) * 40, -30 - Math.random() * 60, z), 1.0 + Math.random() * 0.5, Math.random() < 0.5 ? 0x6a4a78 : 0x7a6250);
      }
      for (const o of foes()) {
        if (q.hits.has(o) || Math.abs(o.x - q.x) > (o.kind === 'titan' ? (o.type.radius ?? 60) + 30 : 60)) continue;
        q.hits.add(o);
        scorch((t) => t === o, 18, [140, -60], 'plague', q.x - q.dir * 40);
        sicken(o);
      }
      if (q.t > 1.1 || q.x < -60 || q.x > 1980) plague = null;
    }
    for (const [o, s] of sick) {
      if (o.state === 'dead' || s.t <= 0) { sick.delete(o); continue; }
      s.t -= dt;
      s.tick -= dt;
      s.spread -= dt;
      if (s.tick <= 0) {
        s.tick = 0.5;
        scorch((t) => t === o, 4, [0, 0], 'plague', o.x);
        const at = screen({ x: o.x, y: chest(o).y - 40 }, o.z);
        addSparks(fx, at.x, at.y, 4, PLAGUE, 120);
      }
      if (s.spread <= 0) {
        // It passes to whoever stands close.
        s.spread = 0.6;
        for (const n of foes()) {
          if (sick.has(n) || Math.abs(n.x - o.x) > 170 || Math.abs(n.z - o.z) > DEPTH_TOLERANCE * 2) continue;
          sicken(n, Math.max(2, s.t));
          addBolt(fx, screen(chest(o), o.z), screen(chest(n), n.z), { life: 0.25, width: 3, branches: 0, color: PLAGUE, rough: 0.4 });
        }
      }
    }
  }

  // --- Amadioha: the Judgement Bolt, and the White Ram. ---------------------------
  // Justice from a clear sky: his bolt falls on whoever struck him last (if they
  // did so lately), and falls harder on them; with no one guilty, on the nearest
  // foe ahead. The White Ram: his sacred animal, a ram of white light, charges out
  // across the field, throwing every foe it meets; lightning follows it down onto each.
  const RAM = 0xf4f0ff, GUILT = 5;
  let guilty = null, struckSeen = player.struckSeen ?? 0;
  const rams = [];
  function watchGuilt() {
    if ((player.struckSeen ?? 0) === struckSeen) return;
    struckSeen = player.struckSeen;
    let best = null, d = 1e9;
    for (const o of foes()) { const e = Math.abs(o.x - player.struckFrom) + Math.abs(o.z - player.z) * 0.5; if (e < d) { d = e; best = o; } }
    if (best) guilty = { o: best, t: b.time };
  }
  const isGuilty = (o) => guilty && guilty.o === o && b.time - guilty.t < GUILT;
  // A bolt out of the sky onto a foe: white, with a faint red edge.
  function skyBolt(o, dmg, big = false) {
    if (o.state === 'dead') return;
    const c = chest(o), to = screen(c, o.z), from = { x: to.x + (Math.random() - 0.5) * 120, y: -60 };
    addBolt(fx, from, to, { life: big ? 0.3 : 0.22, width: big ? 16 : 12, branches: 3, color: 0xffb0a0, rough: 0.22 });
    addBolt(fx, from, to, { life: big ? 0.3 : 0.22, width: big ? 6 : 4, branches: 0, color: 0xffffff, rough: 0.22 });
    addFlash(fx, to.x, to.y, big ? 220 : 160, RAM);
    const g = screen({ x: o.x, y: 0 }, o.z);
    addRing(fx, g.x, g.y, big ? 260 : 180, RAM, 0.3, 0.3);
    fx.flash = Math.max(fx.flash, big ? 0.35 : 0.2);
    fx.shake = Math.max(fx.shake, big ? 12 : 7);
    scorch((t) => t === o, dmg, [200, -300], 'ram', o.x - player.facing * 40, big);
  }
  function ramEvent(ev) {
    const way = player.facing;
    if (ev.type === 'bolt') {
      const blame = guilty && guilty.o.state !== 'dead' && b.time - guilty.t < GUILT ? guilty.o : null;
      const o = blame ?? nearestAhead({ x: player.x, z: player.z }, way, 1300);
      const top = stage.project(...player.weapon.point(1).toArray());
      addFlash(fx, top.x, top.y, 90, RAM);
      sfxChime();
      if (!o) { sfxThunder(false); return; }
      later(0.12, () => { sfxThunder(!!blame); skyBolt(o, blame ? 76 : 44, !!blame); });
    }
    if (ev.type === 'ultimate') {
      fx.flash = 0.4;
      sfxThunder(true);
      sfxWave(true);
      const r = createRam();
      stage.add(r.root);
      rams.push({ r, x: player.x + way * 50, z: player.z, dir: way, t: 0, hits: new Set() });
    }
  }
  function updateRams(dt) {
    for (let i = rams.length - 1; i >= 0; i--) {
      const q = rams[i];
      q.t += dt;
      q.x += q.dir * 1350 * dt;
      const m = toMetres(q.x, 0, q.z);
      q.r.root.position.set(m[0], m[1], m[2]);
      q.r.root.scale.set(q.dir, 1, 1);
      q.r.tick(dt, Math.max(0, Math.min(1, q.t / 0.1, (1.4 - q.t) / 0.2)));
      if (Math.random() < dt * 30) dust.puff(toMetres(q.x - q.dir * 40, -10, q.z), 0.9, 0xd8d0c4);
      for (const o of foes()) {
        if (q.hits.has(o)) continue;
        const reach = o.kind === 'titan' ? (o.type.radius ?? 60) + 50 : 80;
        if (Math.abs(o.x - q.x) < reach && (b.phase === 'duel' || Math.abs(o.z - q.z) < DEPTH_TOLERANCE * 2.5)) {
          q.hits.add(o);
          scorch((t) => t === o, 70, [520, -560], 'ram', q.x - q.dir * 60, true);
          sfxHit(1);
          const harder = isGuilty(o);
          later(0.28, () => { sfxThunder(harder); skyBolt(o, harder ? 90 : 40, harder); });
        }
      }
      if (q.t > 1.4 || q.x < -200 || q.x > FIELD_W + 200) { stage.remove(q.r.root); q.r.dispose(); rams.splice(i, 1); }
    }
  }

  // --- Anansi: the Web Snare, and his Spiderlings. -----------------------------
  // A webbed foe is held where it stands: it can't walk or strike until the web gives.
  const SILK = 0xf2ecdc, webbed = new Map(), flying = [], spiders = [];
  let webTex = null;
  function webTexture() {
    if (webTex) return webTex;
    const c = document.createElement('canvas'); c.width = c.height = 256;
    const x = c.getContext('2d'), R = 120;
    x.translate(128, 128); x.strokeStyle = 'rgba(250,246,236,0.95)'; x.lineCap = 'round';
    x.lineWidth = 2.6;
    for (let k = 0; k < 12; k++) { const a = k * Math.PI / 6 + 0.1 * Math.sin(k * 7); x.beginPath(); x.moveTo(0, 0); x.lineTo(Math.cos(a) * R, Math.sin(a) * R); x.stroke(); }
    x.lineWidth = 1.6;
    for (let r = 14; r < R; r += 13) { x.beginPath(); for (let k = 0; k <= 12; k++) { const a = k * Math.PI / 6 + 0.1 * Math.sin((k % 12) * 7), rr = r * (0.92 + 0.08 * Math.cos(k * 3 + r)); const px = Math.cos(a) * rr, py = Math.sin(a) * rr; if (k) x.quadraticCurveTo(Math.cos(a - Math.PI / 12) * rr * 0.9, Math.sin(a - Math.PI / 12) * rr * 0.9, px, py); else x.moveTo(px, py); } x.stroke(); }
    webTex = new THREE.CanvasTexture(c);
    return webTex;
  }
  const bodyHeight = (o) => (o.kind === 'titan' ? o.type.height : 262 * o.heightScale) * PX;
  function webSprite() {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: webTexture(), color: 0xffffff, transparent: true, depthWrite: false, opacity: 0.9 }));
    stage.add(s);
    return s;
  }
  // Hold a foe in the web for `secs` (Atlas, a titan of the sky, breaks free sooner).
  function ensnare(o, secs) {
    if (o.state === 'dead') return;
    const t = o === b.boss ? secs * 0.6 : secs;
    const w = webbed.get(o);
    if (w) { w.t = Math.max(w.t, t); w.full = Math.max(w.full, t); return; }
    webbed.set(o, { t, full: t, sprite: webSprite(), spin: Math.random() * 6 });
  }
  function holdStill(o) {
    if (o.kind === 'titan') {
      if (['approach', 'windup', 'strike', 'recover', 'stagger'].includes(o.state)) { o.state = 'stagger'; o.t = 0; o.staggerFor = 0.12; }
    } else if (['move', 'attack', 'block', 'hurt'].includes(o.state)) { o.state = 'hurt'; o.t = 0; o.hurtFor = 0.12; }
    o.vx *= 0.3;
  }
  function webEvent(ev) {
    const way = player.facing;
    if (ev.type === 'bolt') {
      // He flings a ball of web; it opens over the first foe ahead and binds it.
      const h = player.body.joint('handL'), from = { x: pixelX(h.x), y: pixelY(h.y), z: player.z };
      const o = nearestAhead({ x: player.x, z: player.z }, way, 1100);
      const at = screen(from, player.z);
      addFlash(fx, at.x, at.y, 60, SILK);
      sfxSwing();
      const to = o ? chest(o) : { x: player.x + way * 700, y: from.y, z: player.z };
      flying.push({ sprite: webSprite(), from, to, o, t: 0, dur: Math.max(0.16, Math.abs(to.x - from.x) / 2600) });
    }
    if (ev.type === 'ultimate') {
      // His children pour out of the ground and run to every foe on the field.
      fx.flash = 0.25;
      sfxWave(true);
      const at = screen({ x: player.x, y: -20 }, player.z);
      addRing(fx, at.x, at.y, 220, SILK, 0.5, 0.4);
      for (const o of foes()) for (let k = 0; k < 6; k++) {
        const r = createSpiderling(); stage.add(r.root); const s = r.root;
        spiders.push({ r, s, o, k, x: player.x + way * (20 + (k % 3) * 34), z: player.z + (k - 2.5) * 22, t: -k * 0.05, arrived: false, off: [(Math.random() - 0.5) * 0.7, 0.15 + Math.random() * 0.7, Math.random() * 6], speed: 1000 + Math.random() * 250, bit: 0 });
      }
    }
  }
  function updateWebs(dt) {
    for (let i = flying.length - 1; i >= 0; i--) {
      const q = flying[i];
      q.t += dt;
      const k = Math.min(1, q.t / q.dur), to = q.o && q.o.state !== 'dead' ? chest(q.o) : q.to;
      const m = toMetres(q.from.x + (to.x - q.from.x) * k, q.from.y + (to.y - q.from.y) * k - Math.sin(k * Math.PI) * 40, q.from.z + (to.z - q.from.z) * k);
      q.sprite.position.set(m[0], m[1], m[2]);
      q.sprite.scale.setScalar(0.25 + 0.35 * k);
      q.sprite.material.rotation += dt * 9;
      if (k >= 1) {
        stage.remove(q.sprite); q.sprite.material.dispose(); flying.splice(i, 1);
        const at = screen(to, to.z);
        addFlash(fx, at.x, at.y, 90, SILK);
        if (q.o && q.o.state !== 'dead') {
          addRing(fx, at.x, at.y, 120, SILK, 0.35, 0.3);
          sfxHit(0.5);
          scorch((o) => o === q.o, 30, [60, -60], 'web', player.x);
          ensnare(q.o, 2.6);
        }
      }
    }
    for (let i = spiders.length - 1; i >= 0; i--) {
      const q = spiders[i], o = q.o, s = q.s;
      q.t += dt;
      if (q.t < 0) { s.visible = false; continue; }
      q.r.tick(dt, q.arrived ? 0.5 : 1.3);
      s.visible = true;
      const end = q.t > 3.4 || (o.state === 'dead' && q.arrived);
      if (!q.arrived) {
        const dx = o.x - q.x, dz = o.z - q.z, d = Math.hypot(dx, dz), step = q.speed * dt;
        if (d <= step + 30 || o.state === 'dead') { q.arrived = true; q.at = 0; }
        else { q.x += dx / d * step; q.z += dz / d * step; }
        const m = toMetres(q.x, 0, q.z);
        s.position.set(m[0], m[1] + Math.abs(Math.sin(q.t * 40)) * 0.02, m[2]);
        s.rotation.set(0, Math.atan2(-dz, dx), 0);
        if (Math.random() < dt * 8) dust.puff(toMetres(q.x, -4, q.z), 0.25, 0xd8d0c4);
      } else {
        // On its foe: it climbs on and bites, three times.
        q.at += dt;
        const c = chest(o), h = bodyHeight(o), m = toMetres(o.x, c.y, o.z);
        const climb = Math.min(1, q.at / 0.25);
        s.position.set(m[0] + q.off[0] * h * 0.35, m[1] + (q.off[1] - 0.5) * h * 0.6 * climb - (1 - climb) * h * 0.5, m[2] + 0.12 + h * 0.14);
        s.rotation.set(Math.PI / 2, 0, Math.PI / 2 + Math.sin(q.at * 3 + q.off[2]) * 0.4, 'ZYX'); // its back to us, head up
        if (q.bit < 3 && q.at > 0.3 + q.bit * 0.35 && o.state !== 'dead') {
          q.bit++;
          if (q.k < 3) { // half of them bite, the rest bind
            scorch((t) => t === o, 11, [0, 0], 'web', o.x - (o.facing || 1) * 20); // from behind: they crawl round a shield
          }
          if (q.bit === 1) ensnare(o, 3.0);
        }
      }
      q.r.fade(Math.max(0, Math.min(1, (3.4 - q.t) / 0.3)));
      if (end) { stage.remove(s); q.r.dispose(); spiders.splice(i, 1); }
    }
    for (const [o, w] of webbed) {
      w.t -= dt;
      if (o.state === 'dead' || w.t <= 0) { stage.remove(w.sprite); w.sprite.material.dispose(); webbed.delete(o); continue; }
      holdStill(o);
      const c = chest(o), h = bodyHeight(o), m = toMetres(o.x, c.y, o.z);
      w.sprite.position.set(m[0], m[1] - h * 0.08, m[2] + 0.1 + h * 0.12);
      const grow = Math.min(1, (w.full - w.t) / 0.12);
      w.sprite.scale.setScalar(h * 1.05 * (0.4 + 0.6 * grow));
      w.sprite.material.rotation = w.spin;
      w.sprite.material.opacity = 0.9 * Math.min(1, w.t / 0.3);
    }
  }

  const TITAN_KITS = {
    // Hyperion: a shaft of sunlight through everyone ahead, and the flare.
    sun(ev) {
      const way = player.facing;
      if (ev.type === 'bolt') {
        const o = nearestAhead({ x: player.x, z: player.z }, way, 1150), far = { x: player.x + way * 1150, y: ev.from.y, z: player.z };
        const c = o ? chest(o) : far, at = screen(ev.from, player.z);
        // It runs on through the one aimed at.
        const end = o ? { x: far.x, y: ev.from.y + (c.y - ev.from.y) * Math.min(2, 1150 / Math.max(80, Math.abs(c.x - player.x))), z: c.z } : far;
        const to = screen({ x: end.x, y: Math.min(-20, end.y) }, end.z);
        for (let i = 0; i < 5; i++) later(i * 0.045, () => addBolt(fx, at, to, { life: 0.07, width: 17 - i * 2, branches: 0, color: 0xffd36a, rough: 0 }));
        addFlash(fx, at.x, at.y, 170, 0xffd36a);
        sfxThunder(false);
        scorch((q) => (q.x - player.x) * way > -20 && Math.abs(q.x - player.x) < 1150 && Math.abs(q.z - (o?.z ?? player.z)) < 60 && q.y < 220, 54, [420, -120], 'sun');
      }
      if (ev.type === 'ultimate') {
        for (let i = 0; i < 6; i++) later(i * 0.08, () => { const c = screen({ x: player.x, y: -player.y - 380 }, player.z); addFlash(fx, c.x, c.y, 80 + i * 34, 0xffd36a); });
        later(0.5, () => {
          if (player.state === 'dead') return;
          const c = screen({ x: player.x, y: -player.y - 300 }, player.z);
          addRing(fx, c.x, c.y, 900, 0xfff1c0, 0.5);
          addRing(fx, c.x, c.y, 520, 0xffd36a, 0.4);
          fx.flash = 1.2; fx.shake = 26;
          sfxThunder(true);
          scorch(() => true, 92, [420, -330], 'sun', player.x, true);
        });
      }
    },
    // Iapetus: the charge is a blow like any other; the harvest fills every lane.
    spear(ev) {
      const way = player.facing;
      if (ev.type === 'bolt') { lanes.mark(player.z, player.moves.power.dur * 0.5 / (spec.tempo ?? 1), way); sfxLift(); }
      if (ev.type === 'ultimate') {
        sfxLift();
        [34, 110, 186].forEach((z, i) => {
          lanes.mark(z, 0.5 + i * 0.12, way);
          later(0.5 + i * 0.12, () => {
            const struck = new Set();
            sfxSwing();
            fx.shake = Math.max(fx.shake, 12);
            lanes.volley(z, way, 4, (mx, my) => {
              const x = pixelX(mx);
              for (const o of foes()) {
                if (struck.has(o) || Math.abs(o.x - x) > 60 || (b.phase !== 'duel' && Math.abs(o.z - z) > 48) || o.y > my / PX + 60) continue;
                struck.add(o);
                if (o.kind === 'titan') { if (hitTitan(o, { dmg: 62 * player.might, kb: [480, -340] }, x - way * 60)) impact('spear', { x: o.x - way * 30, y: -my / PX, z: o.z }, way, o); }
                else if (hitFighter(o, (b.phase === 'duel' ? 34 : 62) * player.might, 420, -220, x - way * 60) === 'hit') impact('spear', { x: o.x - way * 30, y: -my / PX, z: o.z }, way, o);
                return struck.size > 2;
              }
              return false;
            });
          });
        });
      }
    },
    // Atlas: the ridge, and the sky.
    sky(ev) {
      const way = player.facing;
      if (ev.type === 'bolt') { const x = player.x + way * 150; myRidges.push({ x, dir: way, next: x, z: player.z, hits: new Set() }); quakeAt(player.x + way * 130, player.z, 1.2, mine); }
      if (ev.type === 'quake') quakeAt(player.x + way * (ev.move.foot === true ? 110 : 150), player.z, 0.8, mine);
      if (ev.type === 'ultimate') { player.slammed = false; sfxLift(); }
    },
  };
  function updateMySky(dt) {
    for (const r of myRidges) {
      r.x += r.dir * 1080 * dt;
      while ((r.x - r.next) * r.dir >= 0) {
        const [mx, , mz] = toMetres(r.next, 0, r.z);
        mine.spike(mx, mz + 0.05, r.dir, 1.1);
        dust.puff([mx, 0.15, mz + 0.1], 0.55, 0x9a8d78);
        r.next += r.dir * 74;
      }
      fx.shake = Math.max(fx.shake, 8);
      scorch((o) => { if (r.hits.has(o) || Math.abs(o.x - r.x) > 70 || o.y > 80 || (b.phase !== 'duel' && Math.abs(o.z - r.z) > 64)) return false; r.hits.add(o); return true; }, 46, [460, -420], 'stone', r.x - r.dir * 40);
    }
    for (let i = myRidges.length - 1; i >= 0; i--) if (myRidges[i].x < 0 || myRidges[i].x > FIELD_W) myRidges.splice(i, 1);
    const f = player, casting = f.state === 'attack' && f.move === 'ultimate', k = casting ? f.t / f.moves.ultimate.dur : 0;
    myNight = 0;
    if (casting && k < 0.64) {
      const grow = Math.min(1, Math.max(0, (k - 0.1) / 0.3)), size = 0.12 + 0.74 * grow * grow * (3 - 2 * grow);
      myNight = Math.min(1, k / 0.3);
      mine.hold(palms(f, size), size);
    } else if (casting) {
      myNight = Math.max(0, 1 - (k - 0.64) / 0.3);
      if (!f.slammed) slamMySky(f);
    } else if (mine.held) mine.shatter();
    b.myLift = casting && k < 0.6 ? Math.min(1, k / 0.25) : 0;
  }
  function slamMySky(f) {
    f.slammed = true;
    const x = f.x + f.facing * 230, m = toMetres(x, 0, f.z);
    sunder(mine, x, f.z, m);
    for (const o of foes()) later(Math.abs(o.x - x) / 1500, () => scorch((q) => q === o && o.y < 120, Math.abs(o.x - x) < 320 ? 96 : 66, [460, -520], 'star', x, true));
    const marks = foes();
    for (let i = 0; i < 5; i++) later(0.5 + i * 0.24, () => {
      const o = marks.filter((q) => q.state !== 'dead')[i % Math.max(1, marks.length)], sx = Math.max(120, Math.min(FIELD_W - 120, (o?.x ?? x) + (Math.random() - 0.5) * 160)), sz = o?.z ?? f.z;
      const [mx, , mz] = toMetres(sx, 0, sz);
      mine.star(mx, mz, 0, () => { starLands(sx, sz, mx, mz); scorch((q) => Math.abs(q.x - sx) < 140 && Math.abs(q.z - sz) < 90 && q.y < 190, 30, [200, -320], 'star', sx); });
    });
  }

  // --- Boss duel -----------------------------------------------------------

  // --- The big titan: before the boss, across all the lanes. --------------------
  function startChampion() {
    b.phase = 'champion';
    b.introT = 0;
    b.endChampion = null;
    const f = createFighter(champion.spec, models.get(champion.spec));
    f.x = field.maxX + 240;
    f.turn = -Math.PI / 2;
    f.z = 110;
    f.facing = -1;
    f.target = player;
    player.target = f;
    stage.add(f.body.root);
    b.boss = f;
    b.ai = createAI(f, player, champion.spec.ai);
    b.ai.setEnabled(false);
    b.hud.banner(`${f.spec.name}\n${f.spec.title}`, 2.4);
    b.hud.tip('He strikes along lanes. When one lights up, step out of it (W and S).', 7);
    sfxChime();
  }

  function updateChampion(dt) {
    const f = b.boss;
    b.introT += dt;
    if (b.introT < 1.9) {
      const stop = Math.min(field.maxX - 60, player.x + 620);
      updateFighter(f, f.x > stop ? walkIn : stand, dt, { ...field, maxX: field.maxX + 400 });
      if (b.introT + dt >= 1.9) b.ai.setEnabled(true);
    } else {
      b.ai.update(dt);
      updateFighter(f, b.ai, dt, field);
      for (const ev of f.events) spearEvent(ev);
    }
    const rushing = f.state === 'attack' && f.move === 'power' && f.t / f.moves.power.dur > 0.5;
    if (rushing && Math.abs(f.vx) > 500) {
      b.trailT = (b.trailT ?? 0) - dt;
      if (b.trailT <= 0) { b.trailT = 0.05; const [x, , z] = toMetres(f.x - f.facing * 40, 0, f.z); dust.puff([x, 0.15, z + 0.1], 0.7, 0x9a8d78); }
      fx.shake = Math.max(fx.shake, 8);
    }
    const dx = f.x - player.x;
    if (!rushing && Math.abs(f.z - player.z) < 45 && Math.abs(dx) < 150 && f.y < 40 && player.y < 40 && f.state !== 'dead') {
      const push = ((150 - Math.abs(dx)) / 2) * (Math.sign(dx) || 1);
      f.x += push;
      player.x -= push;
    }
    if (f.state === 'dead' && b.endT === null) {
      if (b.endChampion === null) {
        b.endChampion = 2.6;
        onBeaten?.(f.spec.id);
        b.coins += REWARDS.champion;
        fx.flash = 0.6;
        fx.shake = 20;
        sfxThunder(true);
        b.hud.banner(`${f.spec.name} falls`, 2);
        // His ichor mends the one who spilled it.
        later(0.9, () => {
          if (player.state === 'dead') return;
          player.hp = Math.min(player.maxHp, player.hp + player.maxHp * 0.25);
          const at = screen({ x: player.x, y: -player.y - 240 }, player.z);
          addRing(fx, at.x, at.y, 150, 0xffc860, 0.5);
          addSpray(fx, at.x, at.y + 90, 26, 0xffc860, 420, -Math.PI / 2, 0.7, 0.7);
          flashFighter(player, 0xffc860, 0.5);
          sfxChime();
          b.hud.tip('His ichor mends you.', 3);
        });
      }
      b.endChampion -= dt;
      if (b.endChampion <= 0) {
        stage.remove(f.body.root);
        b.boss = null;
        player.target = null;
        if (boss) startDuel();
        else { b.phase = 'over'; b.endT = 1; b.result = 'victory'; }
      }
    }
  }

  // The Piercing (power): a lane lights up and he runs it through. Harvest of
  // Spears (ultimate): two lanes of the three fill with spears, then two others.
  const LANES = [34, 110, 186];
  function spearEvent(ev) {
    const f = b.boss;
    if (ev.type === 'bolt') {
      lanes.mark(f.z, f.moves.power.dur * 0.5 / (f.spec.tempo ?? 1), f.facing);
      const p = f.weapon.point(1), at = stage.project(p.x, p.y, p.z);
      addFlash(fx, at.x, at.y, 110, 0xbff0d8);
      sfxLift();
    }
    if (ev.type === 'ultimate') {
      b.hud.banner('Harvest of Spears', 1.4);
      sfxLift();
      const open = Math.floor(Math.random() * 3); // the lane left safe
      harvest(open, 0.95, f.facing);
      if (champion.spec.harvest) later(1.35, () => { if (b.boss === f && f.state !== 'dead') harvest((open + (Math.random() < 0.5 ? 1 : 2)) % 3, 0.85, -f.facing); });
    }
  }
  function harvest(open, wait, dir) {
    const f = b.boss;
    LANES.forEach((z, i) => {
      if (i === open) return;
      lanes.mark(z, wait, dir);
      later(wait, () => {
        if (b.boss !== f || f.state === 'dead') return;
        let struck = false;
        sfxSwing();
        fx.shake = Math.max(fx.shake, 10);
        lanes.volley(z, dir, 5, (mx, my) => {
          const x = pixelX(mx);
          if (struck || Math.abs(player.z - z) > 46 || Math.abs(player.x - x) > 46 || player.y > my / PX + 30) return false;
          const r = hitFighter(player, 46 * f.damageScale, 420, -340, x - dir * 60);
          if (!r) return false;
          struck = true;
          if (r === 'hit') impact('spear', { x: player.x - dir * 20, y: -my / PX, z: player.z }, dir, player);
          else strikeFeedback(r, { x: player.x, y: -my / PX, z: player.z, move: { dmg: 50 } }, player, f0());
          return true;
        });
      });
    });
  }

  // --- Versus: the other player's god stands where a boss would. -------------
  function face(foe) {
    b.boss = foe;
    foe.target = player;
    player.target = foe;
  }
  function updateVersus(dt) {
    player.z += (110 - player.z) * Math.min(1, dt * 6);
    const f = b.boss;
    if (!f) return;
    if (!guest) { // bodies can't pass through each other on the ground
      const dx = f.x - player.x, minGap = 70 + 55 * (((f.spec.heightScale ?? 1) + (player.spec.heightScale ?? 1)) / 2 + (Math.max(f.spec.massKg ?? 0, player.spec.massKg ?? 0) > 130 ? 0.3 : 0));
      if (Math.abs(dx) < minGap && f.y < 40 && player.y < 40) { const push = ((minGap - Math.abs(dx)) / 2) * (Math.sign(dx) || 1); f.x += push; player.x -= push; }
    }
    if (f.state === 'dead' && player.state !== 'dead' && b.endT === null) { b.endT = 2.2; b.result = 'victory'; fx.flash = 0.8; fx.shake = 24; sfxThunder(true); }
  }

  function startDuel(who = boss.spec) {
    b.phase = 'intro';
    b.introT = 0;
    b.firstDuel = who === champion?.spec && !!boss; // a second boss waits after this one
    b.endChampion = null;
    field.depthEnabled = false;
    const f = createFighter(who, models.get(who));
    f.x = field.maxX + 200;
    f.turn = -Math.PI / 2;
    f.z = 110;
    f.facing = -1;
    f.target = player;
    player.target = f;
    stage.add(f.body.root);
    b.boss = f;
    b.ai = createAI(f, player, who.ai);
    f.carrying = !!sky && who.kit === 'sky' && who.poses === 'colossus'; // Atlas walks in under the sky; Crius only calls it down
    if (who.kit === 'falcon') { f.wings = createWings(f.body, f.heightScale ?? 1, who.id === 'sasabonsam'); stage.add(f.wings.root); }
    b.ai.setEnabled(false);
    b.hud.banner(`${who.name}\n${who.title ?? ''}`, 2.6);
    fx.flash = 0.5;
    sfxRoar();
  }

  // During the intro the boss walks in on a scripted input; then the AI fights.
  const walkIn = { down: (a) => a === 'left', pressed: () => false, axisX: () => -1, axisY: () => 0 };
  const stand = { down: () => false, pressed: () => false, axisX: () => 0, axisY: () => 0 };

  function updateDuel(dt) {
    const f = b.boss;
    const lifts = !!sky && f.spec.kit === 'sky'; // the sky's powers are his
    const carries = lifts && f.spec.poses === 'colossus'; // and Atlas walks in under it
    b.blind = Math.max(0, b.blind - dt);
    // Both fighters stand on one line: ease the god onto it.
    player.z += (110 - player.z) * Math.min(1, dt * 6);
    if (b.phase === 'intro') {
      b.introT += dt;
      const stop = Math.min(field.maxX - 60, player.x + 560);
      updateFighter(f, f.x > stop ? walkIn : stand, dt, { ...field, maxX: field.maxX + 400 });
      if (carries) raiseSky(f, dt);
      if (b.introT > (carries ? 3.9 : 2.4)) { b.phase = 'duel'; b.ai.setEnabled(true); f.act = null; f.carrying = false; }
    } else {
      b.ai.update(dt);
      if (f.dive) steerFoeDive(f, dt);
      updateFighter(f, b.ai, dt, field);
      for (const ev of f.events) (FOE_POWERS[f.spec.kit] ?? bossEvent)(ev);
      if (lifts) updateSky(f, dt);
      if (foeBreath) updateFoeBreath(f, dt);
    }
    f.wings?.update(f.dive ? f.dive.open : 0, b.time);
    // Bodies can't pass through each other on the ground.
    const dx = f.x - player.x;
    const minGap = 70 + 55 * ((f.spec.heightScale ?? 1) + (player.spec.massKg > 130 ? 0.3 : 0));
    if (Math.abs(dx) < minGap && f.y < 40 && player.y < 40) {
      const push = ((minGap - Math.abs(dx)) / 2) * (Math.sign(dx) || 1);
      f.x += push;
      player.x -= push;
    }
    if (f.state === 'dead' && b.endT === null && b.firstDuel) { // the first of two: the second steps in
      if (b.endChampion === null) {
        b.endChampion = 2.6;
        onBeaten?.(f.spec.id);
        b.coins += REWARDS.champion;
        fx.flash = 0.6;
        fx.shake = 20;
        sfxThunder(true);
        b.hud.banner(`${f.spec.name} falls`, 2);
        later(0.9, () => {
          if (player.state === 'dead') return;
          player.hp = Math.min(player.maxHp, player.hp + player.maxHp * 0.25);
          const at = screen({ x: player.x, y: -player.y - 240 }, player.z);
          addRing(fx, at.x, at.y, 150, 0xffc860, 0.5);
          flashFighter(player, 0xffc860, 0.5);
          sfxChime();
          b.hud.tip('A breath before the next. You mend a little.', 3);
        });
      }
      b.endChampion -= dt;
      if (b.endChampion <= 0) {
        stage.remove(f.body.root);
        if (f.wings) stage.remove(f.wings.root);
        b.boss = null;
        player.target = null;
        startDuel(boss.spec);
      }
      return;
    }
    if (f.state === 'dead' && b.endT === null) {
      b.endT = 2.2;
      b.result = 'victory';
      b.coins += REWARDS.boss;
      onBeaten?.(f.spec.id);
      fx.flash = 0.8;
      fx.shake = 24;
      sfxThunder(true);
    }
  }

  // --- Atlas. -----------------------------------------------------------------
  const PALMS = new THREE.Vector3(), OTHER = new THREE.Vector3();
  /** Between his two hands, `out` metres beyond them (away from his chest). */
  function palms(f, size) {
    PALMS.copy(f.body.joint('handL')).add(OTHER.copy(f.body.joint('handR'))).multiplyScalar(0.5);
    OTHER.copy(f.body.joint('neck'));
    const d = PALMS.clone().sub(OTHER);
    return PALMS.addScaledVector(d.normalize(), size * 0.86);
  }
  const onBack = (n, f) => OTHER.set(n.x - f.facing * 0.5, n.y + 0.52, n.z - 0.1); // across his shoulders, behind his head
  // His entrance: he walks in under the sky, lifts it off his shoulders and
  // lets it go up.
  function raiseSky(f, dt) {
    const t = b.introT;
    if (t < 1.9) { const n = f.body.joint('neck'); sky.hold(onBack(n, f), 0.6); return; }
    if (f.carrying) { f.carrying = false; f.act = { pose: 'summon', k: 0.2 }; sfxLift(); }
    if (f.act) f.act.k = Math.min(0.5, 0.18 + (t - 1.9) * 0.24);
    if (t < 2.9) {
      const at = palms(f, 0.62), n = f.body.joint('neck');
      const k = Math.min(1, (t - 1.9) / 0.5);
      sky.hold(onBack(n, f).lerp(at, k * k * (3 - 2 * k)), 0.6 + 0.02 * k);
      b.lift = k;
    } else if (sky.held) { sky.release(); sfxChime(); fx.shake = 10; }
    b.night = t > 2.9 ? Math.max(0, 1 - Math.abs(t - 3.2) / 0.7) * 0.8 : 0;
    if (t > 3.2) b.lift = 0;
    if (t > 3.5) f.act = null;
  }

  // Groundbreaker (power): his fist drives a ridge of rock along the floor.
  // The Sky Falls (ultimate): he lifts the night sky, slams it down, and its
  // stars come after. Every heavy blow of his shakes the ground.
  function skyEvent(ev) {
    const f = b.boss;
    if (ev.type === 'bolt') {
      const from = f.x + f.facing * 150;
      b.ridges.push({ x: from, dir: f.facing, next: from, hit: false });
      quakeAt(f.x + f.facing * 130, f.z, 1.2);
      if (f.hp < f.maxHp / 2) starfall(2, 0.5); // the sky has begun to crack
    }
    if (ev.type === 'quake') quakeAt(f.x + f.facing * (ev.move.foot === true ? 110 : 150), f.z, 0.8);
    if (ev.type === 'ultimate') { f.slammed = false; sfxLift(); b.hud.banner('The Sky Falls', 1.4); }
  }

  function quakeAt(x, z, size, sky_ = sky) {
    const m = toMetres(x, 0, z);
    for (let i = 0; i < 3; i++) dust.puff([m[0] + (i - 1) * 0.28, 0.12, m[2] + 0.1], 0.75 * size, 0xb9aa94);
    for (let i = 0; i < 2; i++) sky_.spike(m[0] + (i - 0.5) * 0.5, m[2], i ? 1 : -1, 0.55 * size);
    const at = screen({ x, y: -6 }, z);
    addRing(fx, at.x, at.y, 190 * size, 0xe8dcc4, 0.32, 0.3);
    fx.shake = Math.max(fx.shake, 20 * size);
    sfxQuake(0.6 * size);
  }

  function starLands(x, z, mx, mz) {
    const at = screen({ x, y: -20 }, z);
    addFlash(fx, at.x, at.y, 190, 0xbcd6ff);
    addRing(fx, at.x, at.y, 170, 0xcfe0ff, 0.35, 0.42);
    addSpray(fx, at.x, at.y, 26, 0xd8e8ff, 900, -Math.PI / 2, 1.2, 0.4);
    for (let k = 0; k < 2; k++) dust.puff([mx + (k - 0.5) * 0.4, 0.15, mz], 0.9, 0x7f879a);
    fx.shake = Math.max(fx.shake, 15);
    sfxQuake(0.45);
  }

  /** Stars fall: the first where the god stands, the rest about them. */
  function starfall(n, wait) {
    for (let i = 0; i < n; i++) {
      later(wait + i * 0.32, () => {
        if (b.boss?.state === 'dead' || player.state === 'dead') return;
        const x = Math.max(120, Math.min(FIELD_W - 120, player.x + (i % 2 ? 1 : -1) * (i ? 90 + Math.random() * 260 : 0)));
        const [mx, , mz] = toMetres(x, 0, player.z);
        sky.star(mx, mz, 0, () => {
          starLands(x, player.z, mx, mz);
          if (Math.abs(player.x - x) > 135 || player.y > 190) return;
          const r = hitFighter(player, 42, 260, -320, x + (player.x >= x ? -1 : 1));
          if (r === 'hit') impact('star', { x: player.x, y: -player.y - 220, z: player.z }, Math.sign(player.x - x) || 1, player);
          else if (r) strikeFeedback(r, { x: player.x, y: -player.y - 250, z: player.z, move: { dmg: 42 } }, player, f0());
        });
      });
    }
  }
  const f0 = () => ({ state: 'dead' }); // a star has no one behind it to be thrown back at

  function updateSky(f, dt) {
    // The ridge runs along the floor until it meets the god or the edge.
    for (const r of b.ridges) {
      r.x += r.dir * 1080 * dt;
      while ((r.x - r.next) * r.dir >= 0) {
        const [mx, , mz] = toMetres(r.next, 0, f.z);
        sky.spike(mx, mz + 0.05, r.dir, 1.15);
        dust.puff([mx, 0.15, mz + 0.1], 0.55, 0xb9aa94);
        r.next += r.dir * 74;
      }
      fx.shake = Math.max(fx.shake, 9);
      if (!r.hit && Math.abs(player.x - r.x) < 60 && player.y < 70) {
        const res = hitFighter(player, 50 * f.damageScale, 460, -460, r.x - r.dir * 40);
        if (res) {
          r.hit = true;
          if (res === 'hit') impact('stone', { x: player.x, y: -player.y - 90, z: player.z }, r.dir, player);
          else strikeFeedback(res, { x: player.x, y: -player.y - 200, z: player.z, move: { dmg: 50 } }, player, f);
          r.x = 1e6 * r.dir;
        }
      }
    }
    b.ridges = b.ridges.filter((r) => r.x > 20 && r.x < FIELD_W - 20);

    // The sky, held up and brought down.
    const casting = f.state === 'attack' && f.move === 'ultimate', k = casting ? f.t / f.moves.ultimate.dur : 0;
    let night = 0;
    if (casting && k < 0.64) {
      const grow = Math.min(1, Math.max(0, (k - 0.1) / 0.3)), size = 0.12 + 0.74 * grow * grow * (3 - 2 * grow);
      night = Math.min(1, k / 0.3);
      sky.hold(palms(f, size), size);
      fx.shake = Math.max(fx.shake, 5 * grow);
      if (Math.random() < 0.5) { const at = stage.project(PALMS.x + (Math.random() - 0.5) * 2.4, PALMS.y + (Math.random() - 0.5) * 1.6, PALMS.z); addSparks(fx, at.x, at.y, 1, 0xbcd0ff, 120); }
    } else if (casting) {
      night = Math.max(0, 1 - (k - 0.64) / 0.3);
      if (!f.slammed) slamSky(f);
    } else if (sky.held) sky.shatter(); // he fell with it in his hands
    b.night = night;
    b.lift = casting && k < 0.6 ? Math.min(1, k / 0.25) : 0;

    // The shock runs out along the floor from where it broke.
    if (b.ripple) {
      const r = b.ripple;
      r.far += 1500 * dt;
      const reach = Math.abs(player.x - r.x);
      if (!r.hit && reach < r.far && reach > r.far - 120 && player.y < 60 && player.state !== 'roll') hurtBy(r, f);
      if (r.far > 1500) b.ripple = null;
    }
  }

  function hurtBy(r, f) {
    const res = hitFighter(player, (Math.abs(player.x - r.x) < 300 ? 105 : 75) * 1.1, 460, -520, r.x);
    if (!res) return;
    r.hit = true;
    if (res === 'hit') impact('star', { x: player.x, y: -player.y - 160, z: player.z }, Math.sign(player.x - r.x) || 1, player, true);
    else strikeFeedback(res, { x: player.x, y: -player.y - 200, z: player.z, move: { dmg: 70 } }, player, f);
  }

  function slamSky(f) {
    f.slammed = true;
    const x = f.x + f.facing * 230, m = toMetres(x, 0, f.z);
    sunder(sky, x, f.z, m);
    b.ripple = { x, far: 0, hit: false };
    if (Math.abs(player.x - x) < 150 && player.y < 160) hurtBy(b.ripple, f);
    starfall(f.hp < f.maxHp / 2 ? 6 : 4, 0.55);
  }

  /** The sky breaks on the floor: what it looks and sounds like. */
  function sunder(sky_, x, z, m) {
    const at = screen({ x, y: -40 }, z);
    sky_.hold(OTHER.set(m[0], 0.45, m[2] + 0.2), 0.86);
    sky_.shatter();
    shock.slam(m);
    for (let i = 0; i < 7; i++) dust.puff([m[0] + (i - 3) * 0.5, 0.2, m[2] + 0.1], 1.4, 0x9aa2b8);
    for (let i = 0; i < 8; i++) sky_.spike(m[0] + (i - 3.5) * 0.42, m[2] - 0.1 + (i % 2) * 0.3, i < 4 ? -1 : 1, 1.3);
    addFlash(fx, at.x, at.y, 420, 0x9fbcff);
    addRing(fx, at.x, at.y, 620, 0xcfe0ff, 0.55, 0.28);
    addRing(fx, at.x, at.y, 380, 0xffffff, 0.4, 0.28);
    addSpray(fx, at.x, at.y, 60, 0xe2ecff, 1500, -Math.PI / 2, 1.4, 0.6);
    fx.flash = 0.6;
    fx.shake = 46;
    // The arena goes on shaking.
    for (let i = 1; i < 9; i++) later(i * 0.12, () => { fx.shake = Math.max(fx.shake, 34 - i * 3); });
    b.freeze = 0.1;
    sfxQuake(1.6);
    sfxThunder(true);
  }

  function duelCombat() {
    const f = b.boss;
    // God strikes boss.
    const hb = activeHitbox(player);
    const across = b.phase === 'champion' ? Math.abs(f.z - player.z) : 0; // in the last duel they share one line
    if (hb && across < DEPTH_TOLERANCE * 1.2 && !player.hits.has(f) && fighterHurt(f).some((h) => strikes(hb, h))) {
      player.hits.add(f);
      const r = hitFighter(f, hb.move.dmg * player.might, hb.move.kb[0], f.state === 'fall' && hb.move.juggle ? -hb.move.juggle : hb.name === 'slide' || hb.name === 'dive' ? -310 : hb.move.kb[1], player.x);
      f.wound = { x: hb.x, y: hb.y };
      strikeFeedback(r, hb, f, player);
      if (r === 'hit') gainIchor(player, hb.move.ichor);
      if (r === 'hit' && spec.kit === 'horn') ikeGain(1);
      if (r === 'hit' && spec.kit === 'lioness') lionStrike(f, hb.move.dmg * player.might);
    }
    if (versus) return; // the other battle lands the other god's blows
    // Boss strikes god.
    const bb = activeHitbox(f);
    if (bb && across < (bb.move.depth ?? DEPTH_TOLERANCE) && !f.hits.has(player) && fighterHurt(player).some((h) => strikes(bb, h))) {
      f.hits.add(player);
      const r = hitFighter(player, bb.move.dmg * f.damageScale, bb.move.kb[0], bb.move.kb[1], f.x);
      player.wound = { x: bb.x, y: bb.y };
      strikeFeedback(r, bb, player, f);
      if (r === 'hit') gainIchor(f, bb.move.ichor);
    }
  }

  function strikeFeedback(r, hb, victim, attacker) {
    const at = screen(hb, hb.z);
    if (r === 'reflected') {
      reflectFeedback(at);
      if (attacker.state !== 'dead') hitFighter(attacker, Math.max(30, hb.move.dmg * 1.3), 460, -120, victim.x);
    } else if (r === 'parried') {
      // A perfect block staggers the attacker.
      attacker.state = 'hurt';
      attacker.t = 0;
      attacker.hurtFor = 0.7;
      attacker.move = null;
      sfxChime();
      addFlash(fx, at.x, at.y, 120, 0xcfe8ff);
      b.freeze = 0.12;
    } else if (r === 'blocked') {
      sfxHit(0.4);
      addSparks(fx, at.x, at.y, 6, 0xcfe8ff, 400);
    } else if (r === 'hit') {
      const heavy = hb.move.dmg >= 30;
      addSparks(fx, at.x, at.y, heavy ? 18 : 10, victim === player ? 0xff9a6a : 0xfff1c0);
      addFlash(fx, at.x, at.y, heavy ? 110 : 70, 0xfff1c0);
      fx.shake = heavy ? 18 : 9;
      b.freeze = heavy ? 0.09 : 0.05;
      sfxHit(heavy ? 1 : 0.7);
    }
  }

  function strikeBoss(dmg) {
    const f = b.boss;
    if (!f || f.state === 'dead') return;
    const hitPt = screen({ x: f.x, y: -f.y - 300 }, f.z);
    const top = { x: hitPt.x + (Math.random() - 0.5) * 160, y: -40 };
    addBolt(fx, top, hitPt, { width: 7, branches: 3, life: 0.3 });
    if (hitFighter(f, dmg, 200, -500, f.x + f.facing) === 'hit') impact('bolt', { x: f.x, y: -f.y - 300, z: f.z }, 1, f);
  }

  // Hyperion's powers: Sun Beam (power) and Solar Flare (ultimate).
  function bossEvent(ev) {
    const f = b.boss;
    if (ev.type === 'bolt') {
      b.projectiles.push({ owner: 'boss', x: ev.from.x, y: ev.from.y, z: f.z, vx: f.facing * 2100, vy: 0, life: 0.8, hit: false, start: { ...ev.from } });
      const p = b.projectiles[b.projectiles.length - 1], c = chest(player), far = Math.abs(c.x - p.x) / 2100;
      if ((c.x - p.x) * f.facing > 0) p.vy = (Math.min(-120, c.y) - p.y) / Math.max(0.06, far);
      const at = screen(ev.from, f.z);
      addFlash(fx, at.x, at.y, 120, 0xffd36a);
      sfxThunder(false);
    }
    if (ev.type === 'ultimate') {
      // Gather light for half a second (the tell), then burst.
      for (let i = 0; i < 6; i++) later(i * 0.08, () => {
        const c = screen({ x: f.x, y: -f.y - 380 }, f.z);
        addFlash(fx, c.x, c.y, 80 + i * 30, 0xffd36a);
      });
      later(0.55, () => {
        if (b.boss !== f || f.state === 'dead') return;
        fx.flash = 1.4;
        fx.shake = 26;
        sfxThunder(true);
        b.blind = 1.2;
        // Only a jump or a roll gets out of the light.
        const safe = player.y > 60 || player.state === 'roll' || player.invuln > 0;
        if (!safe && hitFighter(player, 140, 420, -300, f.x) === 'reflected') {
          b.blind = 0;
          reflectFeedback(screen({ x: player.x, y: -player.y - 250 }, player.z));
          hitFighter(f, 90, 420, -260, player.x);
        }
      });
    }
  }

  // The sun beam is a straight shaft of light that grows from Hyperion's hand.
  function updateSunBeam(p, dt) {
    const f = b.boss;
    const way = Math.sign(p.vx);
    // Moved in small steps, so it stops at the skin of whoever it meets.
    for (let left = dt; left > 0 && !p.hit; left -= 0.006) {
      const s = Math.min(0.006, left);
      p.x += p.vx * s;
      p.y += p.vy * s;
      if (!fighterHurt(player).some((h) => overlaps({ x: p.x, y: p.y, r: 16 }, h))) continue;
      const r = hitFighter(player, 70 * f.damageScale, 380, -60, f.x);
      if (!r) continue; // rolled through it
      p.hit = true;
      p.life = r === 'reflected' ? 0 : 0.16; // the beam burns on for a moment where it struck
      if (r === 'reflected') { // the beam goes back
        const from = screen(p, p.z), c = chest(f), to = screen({ x: c.x + way * 40, y: c.y }, f.z);
        addBolt(fx, from, to, { life: 0.25, width: 16, branches: 0, color: 0xffe2a0, rough: 0 });
        impact('sun', { x: c.x + way * 40, y: c.y, z: f.z }, -way, f);
      }
      strikeFeedback(r, { x: p.x, y: p.y, z: p.z, move: { dmg: 40 } }, player, f);
      if (r === 'hit') impact('sun', { x: p.x, y: p.y, z: p.z }, way, player);
    }
    const a = screen(p.start, p.z), c = screen(p, p.z);
    addBolt(fx, a, c, { life: 0.06, width: 14, branches: 0, color: 0xffd36a, rough: 0 });
    if (p.hit && p.life > 0) { addFlash(fx, c.x, c.y, 90, 0xffd36a); addSpray(fx, c.x, c.y, 4, 0xffd36a, 700, way > 0 ? Math.PI : 0, 1.2); }
    if (p.x < -200 || p.x > field.maxX + 400) p.life = 0;
  }

  if (skipToChampion) {
    for (const t of b.titans) stage.remove(t.body.root);
    b.titans = [];
    b.wave = chapter.waves.length - 1;
    if (champion.spec.duel) startDuel(champion.spec); else startChampion();
  } else if (skipToDuel) {
    for (const t of b.titans) stage.remove(t.body.root);
    b.titans = [];
    b.wave = chapter.waves.length - 1;
    startDuel();
  }

  function destroy() {
    if (guest) return; // the host clears the field
    stage.clear();
    b.hud.destroy();
    Object.assign(fx, { white: 0, night: 0, flash: 0, bolts: [], sparks: [], flashes: [], rings: [], bars: [], dirty: true });
    drawFx(fx);
  }

  return { update, draw, destroy, face, fx, battle: b, clearBanner: () => b.hud?.clearBanner?.() };
}

// --- Collision -------------------------------------------------------------

function distToSegment(p, a, b) {
  const dx = b.x - a.x, dy = b.y - a.y;
  const L = dx * dx + dy * dy || 1;
  const t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / L));
  return Math.hypot(p.x - (a.x + t * dx), p.y - (a.y + t * dy));
}

/** A strike (its main circle plus any extra circles, e.g. along a kicking shin) against a hurt shape. */
function strikes(hb, h) {
  return overlaps(hb, h) || (hb.extra ?? []).some((c) => overlaps(c, h));
}

/** Circle (x, y, r) against a hurt shape. Shapes from titans are in floor-relative y. */
function overlaps(c, h) {
  if (h.kind === 'circle') return Math.hypot(c.x - h.c.x, c.y - h.c.y) < c.r + h.r;
  return distToSegment(c, h.a, h.b) < c.r + h.r;
}
