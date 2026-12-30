// The story: the titans break out of Tartarus and climb the mountain to
// Olympus; in the Hall of the Gods, Zeus on his throne holds council; the gods
// of other lands answer from their own thrones. Played with the game's own
// figures in its arenas and in sets made for it (storysets.js).
import * as THREE from 'three';
import { createFighter, updateFighter } from './fighter.js';
import { CHARACTERS, loadModels } from './characters.js';
import { createTitan, updateTitan, loadTitans, TITANS } from './titans.js';
import { createSky } from './sky.js';
import { PX } from './units.js';
import { sfxThunder, loadVoices, voiceLength, voiceMouth, playVoice, stopVoice } from './audio.js';
import { giveMouth } from './mouth.js';
import { createThrone, createHall, createSlope } from './storysets.js';

const still = { down: () => false, pressed: () => false, axisX: () => 0, axisY: () => 0 };
const walking = (dir) => ({ ...still, axisX: () => dir });
const FIELD = { depth: 400, minX: -4000, maxX: 6000, depthEnabled: false };
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const ease = (t) => t * t * (3 - 2 * t);
const NARRATOR = '';
const toPx = (mx, mz) => [960 + mx / PX, 110 + mz / (2.6 / 220)];

// A seated god: id, where (metres), the way he faces (radians, 0 = toward us),
// his throne, how high it stands (a dais), and the close look at him: from which
// side (degrees, 0 = straight on to the hall) and from how far it begins.
const seated = (id, x, z, yaw, throne, o = {}) => ({ id, x, z, yaw, throne, ...o });

const SHOTS = [
  {
    arena: 'tartarus', dur: 10,
    titans: [['earthborn', 1500, 60], ['earthborn', 1700, 150], ['cinder', 1880, 20], ['earthborn', 2050, 120], ['stone', 2250, 70], ['cinder', 2400, 170], ['earthborn', 2600, 40]],
    cam: [[V(1.2, 1.3, 9.6), V(3.4, 1.7, -1.5)], [V(-1.6, 1.6, 9.2), V(0.6, 1.8, -1.5)]],
    voice: ['narrator-1', 'narrator-2'],
    lines: [[NARRATOR, 'When the Titans fell, Zeus chained them in Tartarus, under the roots of the world.', 5], [NARRATOR, 'The chains have broken.', 4]],
  },
  {
    arena: 'olympus', set: 'slope', dur: 12,
    climb: [['earthborn', -0.6, -1], ['cinder', 0.7, -2.6], ['earthborn', -0.2, -4.4], ['earthborn', 0.9, -6.2], ['stone', -0.7, -8], ['earthborn', 0.3, -10.2], ['cinder', -0.9, -12], ['earthborn', 0.6, -14]],
    atlas: [1.5, 0.2],
    cam: [[V(1.8, 3.4, 9.5), V(0, 3.4, -18)], [V(-0.8, 3.9, 8.6), V(0, 4.4, -20)]],
    voice: ['narrator-3', 'narrator-4'],
    lines: [[NARRATOR, 'Now they climb the mountain to Olympus, and behind them walks Atlas, with the sky on his back.', 6.5], [NARRATOR, 'In the Hall of the Gods, Zeus calls his council.', 4.5]],
  },
  {
    arena: 'olympus', set: 'hall', dur: 29,
    cast: [
      seated('zeus', 0, -4.25, 0, 'olympus', { lift: 0.48, from: 10, up: 0.06 }),
      seated('poseidon', -2.5, -1.8, 0.75, 'olympus', { from: 6 }),
      seated('hades', 2.5, -1.8, -0.75, 'hades', { from: -17 }),
      seated('athena', -3.6, -0.2, 1.05, 'olympus', { from: 24 }),
    ],
    cam: [[V(0.4, 2.6, 11.0), V(-0.2, 1.8, -3.5)], [V(0.1, 2.2, 8.8), V(-0.2, 1.7, -3.5)]],
    voice: [null, 'zeus-1', 'poseidon', 'athena', 'hades', 'zeus-2'],
    lines: [
      [NARRATOR, '', 2.4],
      ['Zeus', 'They are on the mountain. Every Titan who ever wanted my throne is on that path.', 4.6, 'zeus'],
      ['Poseidon', 'Then let them climb. The higher they come, the further they fall.', 4.2, 'poseidon'],
      ['Athena', 'Not all at once. Break their lines first, and their champions must come out to fight alone.', 5, 'athena'],
      ['Hades', 'And the ones who fall come down to me. I have waited a long time for these.', 4.6, 'hades'],
      ['Zeus', 'We will not stand alone. I have sent word to every realm the Titans have ever touched.', 5, 'zeus'],
    ],
  },
  { arena: 'asgard', dur: 6, voice: ['thor'], cast: [seated('thor', 0, -0.3, -0.14, 'asgard', { from: 0, far: 2.7 })], cam: [[V(0.4, 1.4, 3.7), V(0, 1.22, -0.3)], [V(0.12, 1.35, 2.6), V(0, 1.3, -0.3)]], lines: [['Thor', 'Giants have come for Asgard since the first winter. They leave the way they came.', 5.4, 'thor']] },
  { arena: 'oyo', dur: 6, voice: ['sango'], cast: [seated('sango', 0, -0.3, -0.25, 'oyo', { from: 10, far: 2.7 })], cam: [[V(-0.4, 1.4, 3.7), V(0, 1.22, -0.3)], [V(-0.12, 1.35, 2.6), V(0, 1.3, -0.3)]], lines: [['Sango', 'Oyo has burned before. Every time, my thunder answered.', 5.4, 'sango']] },
  { arena: 'huaguo', dur: 6, voice: ['wukong'], cast: [seated('wukong', 0, -0.3, -0.45, 'huaguo', { from: -6, far: 2.7 })], cam: [[V(0.36, 1.2, 3.4), V(0, 1.05, -0.3)], [V(0.1, 1.15, 2.4), V(0, 1.12, -0.3)]], lines: [['Sun Wukong', 'I fought all of heaven at once and won. A few titans? I will bring peaches.', 5.4, 'wukong']] },
  { arena: 'nile', dur: 6, voice: ['horus'], cast: [seated('horus', 0, -0.3, -0.62, 'nile', { from: -6, far: 2.7 })], cam: [[V(-0.4, 1.4, 3.7), V(0, 1.27, -0.3)], [V(-0.12, 1.4, 2.6), V(0, 1.35, -0.3)]], lines: [['Horus', 'I took my father’s throne back from Set himself. I know how to fight a thief of kingdoms.', 5.4, 'horus']] },
  {
    arena: 'olympus', set: 'hall', dur: 6.5, finale: true,
    cast: [seated('zeus', 0, -4.25, 0, 'olympus', { lift: 0.48 })],
    cam: [[V(0, 1.9, 1.6), V(0, 2.05, -4.25)], [V(0, 1.75, 0.2), V(0, 2.2, -4.25)]],
    voice: ['zeus-3'],
    lines: [['Zeus', 'Then let them come.', 3]],
  },
];

/**
 * A god's pose on a throne: square to the front, thighs level, forearms lying
 * forward along the arms of the throne. A weapon stands upright in the right
 * hand; a shield rests against the throne's side, on the left forearm.
 */
function seatPose(p, armed, shield, breath) {
  return {
    ...p,
    hx: 0, hy: 0.5, hz: -0.04, hp: -8, hw: 0, hr: 0, sp: -2 + breath, sw: 0, sr: 0, np: 2 - breath * 0.5, nw: 0,
    lFootX: 0.15, lFootY: 0, lFootZ: 0.46, lFootYaw: 6, lFootPitch: 0, rFootX: -0.15, rFootY: 0, rFootZ: 0.5, rFootYaw: -6, rFootPitch: 0,
    lKick: 0, lTurn: 0, lPoint: 0, rKick: 0, rTurn: 0, rPoint: 0,
    lArm: 14, lOut: 20, lAim: 0, lTwist: -30, lElbow: 84, lWrist: 6, lFist: shield ? 1 : 0.2,
    rArm: 14, rOut: 20, rAim: 0, rTwist: -30, rElbow: 84, rWrist: 6, rFist: armed ? 1 : 0.2,
    tri: 0, triYaw: 0, triSlide: 0.3, lGrip: 0, shYaw: -78, shPitch: 0,
  };
}
const NONE = new THREE.Vector3();
const SHUT = [0, 0];
/** With the voices off, the mouth goes by the subtitle: about fifteen letters a
 *  second, wide on a vowel, shut on m, b and p and between the words. */
function mouthed(text, at) {
  const c = text[Math.floor(at * 15)]?.toLowerCase();
  return !c || /[\smbp.,?!’]/.test(c) ? SHUT : /[ou]/.test(c) ? [0.65, 1] : /[aei]/.test(c) ? [0.8, 0] : [0.3, 0];
}

export function createStory(stage, ui) {
  const el = ui.root, line = el.querySelector('[data-line]'), who = el.querySelector('[data-who]'), veil = el.querySelector('[data-veil]'), title = el.querySelector('[data-end]');
  let run = 0, open = false, shot = -1, t = 0, cast = [], titans = [], climbers = [], props = [], sky = null, atlas = null, said = -1, models = null, rest = null, done = null, busy = false, set = null, clock = 0;
  const dummy = { x: -4000, z: 110, y: 0, state: 'move', hp: 1, kind: 'god' };
  let bg = null;
  let lens = [], dur = 0; // this shot's line lengths and its length, stretched to fit the voices

  const arenaRoot = () => stage.scene.children.find((o) => o !== stage.actors && o.getObjectByName?.('sky'));
  function showArena(mode) {
    const root = arenaRoot();
    if (!root) return;
    root.visible = mode !== 'none';
    for (const c of root.children) c.visible = mode !== 'sky' || c.name === 'sky';
    if (mode === 'none') { bg ??= stage.scene.background; stage.scene.background = new THREE.Color(0x0b090c); }
    else if (bg !== null) { stage.scene.background = bg; bg = null; }
  }
  function clear() {
    for (const f of cast) f.mouth?.remove();
    for (const f of [...cast, ...titans, ...climbers]) stage.remove(f.body.root);
    if (atlas) stage.remove(atlas.body.root);
    for (const o of props) stage.remove(o);
    if (sky) stage.remove(sky.root);
    cast = []; titans = []; climbers = []; props = []; atlas = null; sky = null; set = null;
    showArena('all');
  }
  const settle = (f, n = 30) => { for (let i = 0; i < n; i++) updateFighter(f, still, 1 / 60, FIELD); };
  /** Pose a seated god and hang his kilt on that pose (the standing update would hang it at standing height). */
  function sit(f, dt = 0) {
    f.breath = (f.breath ?? Math.random() * 6) + dt;
    const p = seatPose(f.rest, !!f.weapon, !!f.weapon?.shield, Math.sin(f.breath * 1.6) * 1.2);
    // Whoever speaks moves his head a little with his words.
    f.talk = (f.talk ?? 0) + ((f.mouth?.open ?? 0) - (f.talk ?? 0)) * (1 - Math.exp(-5 * dt));
    p.np += f.talk * (3 + 2 * Math.sin(f.breath * 2.3));
    p.nw += f.talk * 4 * Math.sin(f.breath * 1.1);
    f.body.root.position.set(...f.home); // set by hand: the field would pull him forward to its edge
    f.body.root.rotation.y = f.yaw;
    f.body.apply(p);
    f.body.root.updateMatrixWorld(true);
    f.weapon?.update(p, 0);
    const sh = f.weapon?.shield && f.weapon.mesh.parent?.children.find((o) => o !== f.weapon.mesh && o.isGroup && o.children.some((m) => m.geometry?.type === 'PlaneGeometry'));
    if (sh) { // off the arm while she sits: leant against the side of the throne, face out
      sh.position.set(0.64, 0.5, 0.02);
      sh.rotation.set(0, Math.PI / 2, -0.16);
      sh.updateMatrixWorld(true);
    }
    f.skirt?.update(Math.max(dt, 1 / 60), NONE);
  }

  async function enter(i) {
    const mine = run; // a story skipped and opened again starts a new run; this one stops
    busy = true;
    veil.style.opacity = 1;
    const s = SHOTS[i];
    if (i > 0) await rest; // the gods and their lines, loading while the first shot plays
    await stage.setArena(s.arena);
    await stage.ready;
    if (!open || mine !== run) return;
    clear();
    if (s.set === 'hall') { set = createHall(); stage.add(set.root); props.push(set.root); showArena('none'); }
    if (s.set === 'slope') { set = createSlope(); stage.add(set.root); props.push(set.root); showArena('sky'); }
    for (const c of s.cast ?? []) {
      const [x, z] = toPx(c.x, c.z);
      const f = createFighter(CHARACTERS[c.id], models.get(CHARACTERS[c.id]));
      Object.assign(f, { x, z, facing: 1, yaw: c.yaw, turn: c.yaw, lift: c.lift ?? 0, home: [c.x, c.lift ?? 0, c.z], close: { from: c.from, far: c.far, up: c.up } });
      stage.add(f.body.root);
      settle(f);
      f.rest = { ...f.shown };
      for (let i = 0; i < 40; i++) sit(f, 1 / 60); // the kilt settles onto the lap
      // The throne goes under him: its seat just below his hips, its arms under his forearms.
      const toThrone = new THREE.Matrix4().makeRotationY(c.yaw).setPosition(c.x, c.lift ?? 0, c.z).invert();
      const hips = f.body.joint('hips').clone().applyMatrix4(toThrone), seatY = hips.y - 0.1;
      const rests = {};
      for (const S of ['L', 'R']) {
        const e = f.body.joint('fore' + S).clone().applyMatrix4(toThrone), h = f.body.joint('hand' + S).clone().applyMatrix4(toThrone);
        rests[S] = { x: (e.x + h.x) / 2, y: Math.min(e.y, h.y) - 0.035, z0: Math.min(e.z, h.z) - 0.12, z1: Math.max(e.z, h.z) + 0.02 };
      }
      const th = createThrone(c.throne, seatY, 1, rests);
      th.position.set(c.x, c.lift ?? 0, c.z);
      th.rotation.y = c.yaw;
      stage.add(th);
      props.push(th);
      f.mouth = giveMouth(f);
      cast.push(f);
    }
    for (const [type, x, z] of s.titans ?? []) {
      const q = createTitan(TITANS[type], x, z);
      stage.add(q.body.root);
      titans.push(q);
    }
    for (const [type, x, z] of s.climb ?? []) {
      const q = createTitan(TITANS[type], 0, 0);
      Object.assign(q, { mx: x, mz: z, step: Math.random() });
      stage.add(q.body.root);
      climbers.push(q);
    }
    if (s.atlas) {
      atlas = createFighter(CHARACTERS.atlas, models.get(CHARACTERS.atlas));
      Object.assign(atlas, { mx: s.atlas[0], mz: s.atlas[1], step: 0, carrying: true });
      sky = createSky(null);
      stage.add(atlas.body.root);
      stage.add(sky.root);
      settle(atlas);
    }
    // Ready every shader the shot needs, all at once, before the veil lifts:
    // left to the first frame they are made one by one, and the screen waits.
    // (At most two seconds: a shader that never reports ready must not hold the story on black.)
    await Promise.race([stage.renderer.compileAsync?.(stage.scene, stage.camera).catch(() => {}), new Promise((r) => setTimeout(r, 2000))]);
    if (!open || mine !== run) return;
    shot = i; t = 0; said = -1;
    stopVoice();
    // A line lasts as long as its voice and a breath more; the shot keeps the pause it had after its last line.
    lens = s.lines.map((l, k) => Math.max(l[2], voiceLength(s.voice?.[k]) + 0.45));
    const after = s.dur - s.lines.reduce((a, l) => a + l[2], 0);
    dur = Math.max(s.dur, lens.reduce((a, b) => a + b, 0) + Math.max(0.6, after));
    line.textContent = ''; who.textContent = '';
    el.classList.remove('speaking');
    busy = false;
    veil.style.opacity = 0;
  }

  // Where the camera is: the shot's own move, or a close look at whoever speaks.
  // Every new view is a cut, as in a film: the camera is already there, and already
  // moving, slowly, the whole time it is on. It never flies from one view to the next.
  const eye = V(0, 1.6, 6), look = V(0, 1.3, 0);
  /** k: how far through the shot; said: how far through the speaker's line. */
  function aim(s, k, speaker, said = 0) {
    const [[e0, l0], [e1, l1]] = s.cam, q = Math.min(1, k), u = s.finale ? q * (2 - q) : q; // the last one comes to rest under the title
    eye.lerpVectors(e0, e1, u);
    look.lerpVectors(l0, l1, u);
    if (speaker) {
      // Close enough to see him speak, from the side his weapon leaves clear.
      const h = speaker.body.joint('head'), c = speaker.close ?? {}, a = (c.from ?? 0) * Math.PI / 180, far = c.far ?? 2.1;
      look.set(h.x, h.y - 0.04, h.z);
      if (speaker.gaze) look.copy(speaker.gaze); else speaker.gaze = look.clone(); // where his head was as he began: his breath must not rock the view
      const d = far - (far - 1.7) * Math.min(1, said);
      eye.set(look.x + Math.sin(a) * d, look.y + 0.04 + (c.up ?? 0), look.z + Math.cos(a) * d);
    }
  }
  /** Walk a figure up the path, away from us: its own walk, its feet on the rock. */
  function climb(o, pose, dt, speed) {
    o.mz -= speed * dt;
    o.body.apply(pose, o.lag ? [pose, pose] : undefined);
    o.body.root.rotation.y = Math.PI;
    o.body.root.position.set(o.mx, set.height(o.mz), o.mz);
    o.body.root.updateMatrixWorld(true);
  }

  return {
    get open() { return open; },
    /** Load everything the story needs, then play it; resolves when it ends or is skipped. */
    async play() {
      open = true;
      run++;
      veil.style.opacity = 1;
      title.classList.remove('on');
      el.hidden = false;
      const ids = [...new Set(SHOTS.flatMap((s) => (s.cast ?? []).map((c) => c.id)).concat('atlas'))];
      // The first shot (Tartarus, titans, the narrator) starts as soon as it can;
      // the gods and the other lines load while it plays. Each arena is built
      // when its shot comes.
      // Anything failing to load ends the story rather than leaving it open on black,
      // where the Story button would do nothing ever after.
      // Skipping ends it at once, even while it is still loading.
      const fail = (err) => { console.error('story', err); this.finish(); };
      const mine = run;
      await new Promise((r) => {
        done = r;
        const first = Promise.all([loadTitans(Object.values(TITANS)), loadVoices(SHOTS[0].voice)]);
        rest = Promise.all([loadModels(ids.map((id) => CHARACTERS[id])), loadVoices(SHOTS.flatMap((s) => s.voice ?? []).filter(Boolean))]).then(([m]) => { models = m; });
        rest.catch(() => {});
        first.then(() => { if (open && mine === run) return enter(0); }).catch(fail);
      });
    },
    skip() { this.finish(); },
    /** Testing: go straight to a shot, some seconds in. */
    async seek(i, at = 0) { await enter(i); t = at; },
    finish() {
      if (!open) return;
      open = false;
      stopVoice();
      clear();
      el.hidden = true;
      el.classList.remove('speaking');
      title.classList.remove('on');
      done?.();
    },
    update(dt) {
      if (!open || busy || shot < 0) { stage.idle?.(dt); return; }
      const s = SHOTS[shot];
      t += dt;
      clock += dt;
      let at = 0, now = -1, since = 0;
      for (let i = 0; i < s.lines.length; i++) { if (t >= at) { now = i; since = at; } at += lens[i]; }
      if (now !== said) {
        said = now;
        const [name, text] = s.lines[now];
        who.textContent = name;
        line.textContent = text;
        el.classList.toggle('speaking', !!name);
        el.classList.remove('fresh'); void el.offsetWidth; el.classList.add('fresh');
        if (s.voice?.[now]) playVoice(s.voice[now]);
        if (s.finale && now === 0) { sfxThunder(true); ui.flash(); }
      }
      const speakerId = s.lines[now]?.[3];
      const speaker = speakerId ? cast.find((f) => f.spec.id === speakerId) : null;
      const name = s.lines[now]?.[0], talker = name ? speaker ?? cast[0] : null;
      for (const f of cast) {
        const [open, round] = f === talker ? voiceMouth() ?? (voiceLength(s.voice?.[now]) ? SHUT : mouthed(s.lines[now][1], t - since)) : SHUT;
        f.mouth?.say(open, round, dt);
        sit(f, dt);
      }
      for (const q of titans) updateTitan(q, dummy, titans, dt, FIELD);
      for (const q of climbers) { q.step += dt * 0.62; climb(q, { ...q.type.poses.walk(q.step % 1), hw: 0, nw: 0, sp: 22 }, dt, 0.72); }
      if (atlas) {
        atlas.step += dt * 0.5;
        climb(atlas, { ...atlas.set.carryWalk(atlas.step % 1, 1), hw: 0, nw: 0 }, dt, 0.62);
        const n = atlas.body.joint('neck');
        sky.hold(V(n.x + 0.5, n.y + 0.52, n.z - 0.1), 0.6);
        sky.update(dt);
      }
      set?.update?.(clock);
      const last = now === s.lines.length - 1; // the last speaker holds the view until the shot ends
      aim(s, t / dur, speaker, (t - since) / (last ? dur - since : lens[now]));
      stage.camera.position.copy(eye);
      stage.camera.lookAt(look);
      stage.camera.updateMatrixWorld();
      stage.idle(dt);
      if (s.finale && t > dur - 2.6) title.classList.add('on');
      if (t >= dur) {
        if (shot + 1 < SHOTS.length) { busy = true; veil.style.opacity = 1; setTimeout(() => open && enter(shot + 1).catch((err) => { console.error('story', err); this.finish(); }), 450); }
        else this.finish();
      }
    },
  };
}
