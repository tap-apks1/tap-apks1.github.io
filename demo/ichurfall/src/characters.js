// Every playable god and boss: its fighting record and its 3D model.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { clone } from 'three/addons/utils/SkeletonUtils.js';

export const CHARACTERS = {
  zeus: { id: 'zeus', style: 'pankration', name: 'Zeus', massKg: 115, model: 'zeus', cloth: 0xe2ddd2, metal: 0xe0b05a, power: { name: 'Lightning' }, ultimate: { name: 'Wrath of Olympus' } },
  poseidon: {
    id: 'poseidon', style: 'pankration', name: 'Poseidon', massKg: 118, model: 'poseidon', cloth: 0x143c42, metal: 0xe2b65c, weapon: 'trident', kit: 'sea',
    power: { name: 'Trident Wave' }, ultimate: { name: 'Tidal Surge' },
  },
  athena: {
    id: 'athena', style: 'pankration', name: 'Athena', massKg: 95, model: 'athena', cloth: 0x282b5e, metal: 0xe2b65c, metal2: 0xeaf0f8, weapon: 'panoply', kit: 'wisdom',
    power: { name: 'Aegis' }, ultimate: { name: 'Phalanx' },
  },
  sango: {
    id: 'sango', style: 'dambe', name: 'Sango', massKg: 112, model: 'sango', cloth: 0x6d120c, metal: 0xd9a650, weapon: 'axe', kit: 'thunder', ichor: 'blood',
    power: { name: 'Edun Ara' }, ultimate: { name: "King's Wrath" },
  },
  thor: {
    id: 'thor', style: 'glima', name: 'Thor', massKg: 150, model: 'thor', cloth: 0x2f2a24, metal: 0xc4ccd6, weapon: 'hammer', kit: 'storm', ichor: 'blood', tempo: 0.86, might: 1.3, hp: 1150,
    power: { name: 'Mjolnir' }, ultimate: { name: 'Ragnarok Slam' },
  },
  wukong: {
    id: 'wukong', style: 'kungfu', name: 'Sun Wukong', massKg: 84, model: 'wukong', cloth: 0x7a2114, metal: 0xe6b558, weapon: 'staff', kit: 'monkey', ichor: 'blood', tempo: 1.16, might: 0.92, dash: 1.4, tail: true,
    power: { name: 'Ruyi Staff' }, ultimate: { name: 'Hair Clones' },
  },
  // Hades: the bident, Soul Harvest (life drain) and the Gates of the Dead (he goes unseen).
  hades: {
    id: 'hades', style: 'pankration', name: 'Hades', massKg: 112, model: 'hades', cloth: 0x2a1530, metal: 0x6a5e52, metal2: 0xc4c6cc, ichor: 'gold', weapon: 'bident', kit: 'underworld',
    power: { name: 'Soul Harvest' }, ultimate: { name: 'Gates of the Dead' },
    moves: { power: { dur: 0.62, release: 0.48, cooldown: 3.0 }, ultimate: { dur: 1.9, release: 0.04, invuln: 2.0 } },
  },
  // Ares: spear and hoplon, rage that grows as he is hurt, Bloodlust (war cry) and the War Rush (a charge).
  ares: {
    id: 'ares', style: 'pankration', name: 'Ares', massKg: 110, heightScale: 1.04, model: 'ares', cloth: 0x3e0a0a, metal: 0xc8964e, ichor: 'gold', weapon: 'hoplon', kit: 'war',
    power: { name: 'Bloodlust' }, ultimate: { name: 'War Rush' },
    moves: { power: { pose: 'roar', dur: 0.7, release: 0.42, cooldown: 3.4 }, ultimate: { pose: 'rush', dur: 1.5, release: 0.04, invuln: 1.6 } },
  },
  // Oya: a machete in each hand, the Whirlwind (rolls forward, lifts) and the Nine Storms (gale and lightning).
  oya: {
    id: 'oya', style: 'dambe', name: 'Oya', massKg: 82, model: 'oya', cloth: 0x3e0c18, metal: 0xd08a5a, ichor: 'blood', tempo: 1.08, weapon: 'machetes', kit: 'wind',
    power: { name: 'Whirlwind' }, ultimate: { name: 'Nine Storms' },
    moves: { power: { dur: 0.56, release: 0.5, cooldown: 3.0 }, ultimate: { dur: 1.9, release: 0.2, invuln: 2.0 } },
  },
  // Odin: Gungnir (thrown through a line, returns) and Huginn and Muninn (ravens that dive at his foes).
  odin: {
    id: 'odin', style: 'glima', name: 'Odin', massKg: 118, model: 'odin', cloth: 0x3a3c40, metal: 0xa8adb4, metal2: 0xd8dce2, ichor: 'blood', weapon: 'gungnir', kit: 'allfather', tempo: 0.94, might: 1.08,
    power: { name: 'Gungnir' }, ultimate: { name: 'Huginn and Muninn' },
    moves: { power: { dur: 0.6, release: 0.5, cooldown: 3.2 }, ultimate: { dur: 1.2, release: 0.3, invuln: 1.3 } },
  },
  // Nezha: the Fire-Tipped Spear, the Universe Ring (thrown, returns) and the Wind Fire Wheels (three fiery passes).
  nezha: {
    id: 'nezha', style: 'kungfu', name: 'Nezha', massKg: 78, model: 'nezha', cloth: 0x6a1010, metal: 0xe2b65c, ichor: 'blood', tempo: 1.12, weapon: 'firespear', kit: 'lotus',
    power: { name: 'Universe Ring' }, ultimate: { name: 'Wind Fire Wheels' },
    moves: { power: { dur: 0.55, release: 0.48, cooldown: 2.8 }, ultimate: { pose: 'ride', dur: 2.1, release: 0.04, invuln: 2.2 } },
  },
  // Anubis: the was-sceptre, the Weighing of the Heart (hits the wounded harder) and the Wrappings of the Dead.
  anubis: {
    id: 'anubis', style: 'tahtib', name: 'Anubis', massKg: 100, model: 'anubis', cloth: 0x4a3022, metal: 0xe2b65c, ichor: 'blood', weapon: 'was', kit: 'duat',
    power: { name: 'Weighing of the Heart' }, ultimate: { name: 'Wrappings of the Dead' },
    moves: { power: { dur: 0.58, release: 0.5, cooldown: 3.0 }, ultimate: { dur: 1.7, release: 0.2, invuln: 1.8 } },
  },
  // Sekhmet: a khopesh, the Desert Breath (fire that burns on) and the Slaughter Frenzy (stronger, faster, fed by every blow).
  sekhmet: {
    id: 'sekhmet', style: 'tahtib', name: 'Sekhmet', massKg: 88, model: 'sekhmet', cloth: 0x8a1e1a, metal: 0xe2b65c, ichor: 'blood', tempo: 1.04, weapon: 'khopesh', kit: 'lioness',
    power: { name: 'Desert Breath' }, ultimate: { name: 'Slaughter Frenzy' },
    moves: { power: { pose: 'breathe', dur: 1.0, release: 0.28, cooldown: 3.2 }, ultimate: { pose: 'summon', dur: 1.3, release: 0.46, invuln: 1.4 } },
  },
  // Ogun: a heavy machete, the Path Cutter (a line of iron spikes) and the Iron Rain (red-hot blades from the sky).
  ogun: {
    id: 'ogun', style: 'dambe', name: 'Ogun', massKg: 140, model: 'ogun', cloth: 0x1a2a1a, metal: 0x9aa0a6, ichor: 'blood', tempo: 0.9, might: 1.2, hp: 1100, weapon: 'cleaver', kit: 'iron',
    power: { name: 'Path Cutter' }, ultimate: { name: 'Iron Rain' },
    moves: { power: { pose: 'hammer', dur: 0.62, release: 0.52, cooldown: 3.2 }, ultimate: { dur: 2.0, release: 0.2, invuln: 2.0 } },
  },
  // Tyr: sword and a round shield strapped to the stump of his left arm, the Oath Ward (half
  // of every blow turned; who strikes him is bound) and the Judgement of the Thing (his rune falls).
  tyr: {
    id: 'tyr', style: 'glima', name: 'Tyr', massKg: 98, model: 'tyr', cloth: 0x5a1a16, metal: 0x9aa0a6, metal2: 0xdfe6ee, ichor: 'blood', weapon: 'oath', kit: 'oath',
    power: { name: 'Oath Ward' }, ultimate: { name: 'Judgement of the Thing' },
    moves: { power: { pose: 'ward', dur: 0.7, release: 0.3, cooldown: 7 }, ultimate: { pose: 'summon', dur: 1.3, release: 0.4, invuln: 1.5 } },
  },
  // Medusa: a bronze xiphos, the Stone Gaze (whoever meets her eyes turns to stone for a time,
  // and stone cracks under every blow) and the Gorgon's Wrath (every foe that faces her, at once).
  medusa: {
    id: 'medusa', style: 'pankration', name: 'Medusa', massKg: 72, model: 'medusa', cloth: 0x1f4a34, metal: 0xc49452, ichor: 'blood', tempo: 1.06, weapon: 'xiphos', kit: 'gorgon',
    power: { name: 'Stone Gaze' }, ultimate: { name: "Gorgon's Wrath" },
    moves: { power: { pose: 'breathe', dur: 0.8, release: 0.34, cooldown: 4.2 }, ultimate: { pose: 'summon', dur: 1.5, release: 0.5, invuln: 1.6 } },
  },
  // Freya: a Norse sword, Seidr (a curse that burns on) and the Valkyries (dives from the sky; she takes a share).
  freya: {
    id: 'freya', style: 'glima', name: 'Freya', massKg: 82, model: 'freya', cloth: 0x2e2620, metal: 0xe2b65c, metal2: 0xdfe6ee, ichor: 'blood', tempo: 1.06, weapon: 'sword', kit: 'seidr',
    power: { name: 'Seidr' }, ultimate: { name: 'Valkyries' },
    moves: { power: { dur: 0.55, release: 0.5, cooldown: 3.0 }, ultimate: { dur: 1.6, release: 0.2, invuln: 1.7 } },
  },
  // Erlang Shen: the three-pointed blade, the Eye of Truth (a beam from his third eye) and Xiaotian (his hound).
  erlang: {
    id: 'erlang', style: 'kungfu', name: 'Erlang Shen', massKg: 88, model: 'erlang', cloth: 0x26324a, metal: 0xe2b65c, metal2: 0xdfe6ee, ichor: 'blood', tempo: 1.04, weapon: 'sanjian', kit: 'truth',
    power: { name: 'Eye of Truth' }, ultimate: { name: 'Xiaotian' },
    moves: { power: { dur: 0.55, release: 0.45, cooldown: 3.0 }, ultimate: { dur: 1.0, release: 0.3, invuln: 1.1 } },
  },
  // Artemis: the silver bow and a quiver on her back, the Piercing Arrow (through a whole line) and Moonfall (arrows rain on every foe).
  // Apollo: Artemis's twin, god of light, archery and healing. A golden bow and a quiver of gold-headed arrows; the Sun Arrow
  // (bursts in sunfire on the first foe and mends him for each it burns) and the Blaze of Noon (light falls on every foe, and mends him).
  apollo: {
    id: 'apollo', style: 'pankration', name: 'Apollo', massKg: 80, model: 'apollo', cloth: 0xe0dacc, metal: 0xe2b65c, metal2: 0xe2b65c, ichor: 'gold', tempo: 1.06, quiver: 'sun', weapon: 'sunbow', kit: 'noon',
    power: { name: 'Sun Arrow' }, ultimate: { name: 'Blaze of Noon' },
    moves: { power: { pose: 'shoot', dur: 1.0, release: 0.76, cooldown: 2.8 }, ultimate: { pose: 'volley', dur: 1.5, release: 0.45, invuln: 1.6 } },
  },
  artemis: {
    id: 'artemis', style: 'pankration', name: 'Artemis', massKg: 70, model: 'artemis', cloth: 0x3a3c40, metal: 0xdfe6ee, metal2: 0xdfe6ee, ichor: 'gold', tempo: 1.1, quiver: true, weapon: 'bow', kit: 'hunt',
    power: { name: 'Piercing Arrow' }, ultimate: { name: 'Moonfall' },
    moves: { power: { pose: 'shoot', dur: 1.0, release: 0.76, cooldown: 2.6 }, ultimate: { pose: 'volley', dur: 1.4, release: 0.45, invuln: 1.5 } },
  },
  // Loki: twin serpent knives, the Illusion (a green double darts out and cuts) and Wildfire (green flame runs along the floor).
  loki: {
    id: 'loki', style: 'glima', name: 'Loki', massKg: 80, model: 'loki', cloth: 0x1c2a1e, metal: 0xd2a85a, ichor: 'blood', tempo: 1.12, weapon: 'knives', kit: 'trick',
    power: { name: 'Illusion' }, ultimate: { name: 'Wildfire' },
    moves: { power: { dur: 0.55, release: 0.5, cooldown: 3.0 }, ultimate: { dur: 1.4, release: 0.38, invuln: 1.5 } },
  },
  // Oshun: brass fan and sword; Sweet Water (a gold wave that heals her) and the Golden Flood (a field-wide gold wave that heals her more).
  oshun: {
    id: 'oshun', style: 'dambe', name: 'Oshun', massKg: 72, model: 'oshun', cloth: 0x6a4020, metal: 0xd8a24a, metal2: 0xd8a24a, ichor: 'blood', tempo: 1.06, weapon: 'fansword', kit: 'river',
    power: { name: 'Sweet Water' }, ultimate: { name: 'Golden Flood' },
    moves: { power: { pose: 'sweep', dur: 0.6, release: 0.5, cooldown: 3.2 }, ultimate: { pose: 'flood', dur: 1.3, release: 0.4, invuln: 1.4 } },
  },
  // Ochosi: a hunter's bow of dark wood and brass; the Sure Arrow (bends to its foe, never misses,
  // and marks it for judgement) and the Hunt (one arrow that leaps from foe to foe). Meshy High Detail.
  ochosi: {
    id: 'ochosi', style: 'dambe', name: 'Ochosi', massKg: 82, model: 'ochosi', cloth: 0x2a3050, metal: 0xc89a4a, metal2: 0xc89a4a, ichor: 'blood', tempo: 1.04, quiver: 'brass', weapon: 'huntbow', kit: 'sure',
    power: { name: 'The Sure Arrow' }, ultimate: { name: 'The Hunt' },
    moves: { power: { pose: 'shoot', dur: 1.0, release: 0.76, cooldown: 2.8 }, ultimate: { pose: 'shoot', dur: 1.1, release: 0.76, invuln: 1.3 } },
  },
  // Babalú-Ayé: the shashara (a palm-rib broom sewn with cowries); Plague (a cloud of
  // sickness that wears foes down and passes between them) and the Healing Earth
  // (he mends, and draws the sickness back out of every foe at once). Meshy High Detail.
  babaluaye: {
    id: 'babaluaye', style: 'dambe', name: 'Babalú-Ayé', massKg: 92, model: 'babaluaye', cloth: 0x3e1e46, metal: 0xd8ccb0, ichor: 'blood', tempo: 0.98, weapon: 'shashara', kit: 'plague',
    power: { name: 'Plague' }, ultimate: { name: 'The Healing Earth' },
    moves: { power: { pose: 'throw', dur: 0.6, release: 0.52, cooldown: 3.2 }, ultimate: { pose: 'summon', dur: 1.6, release: 0.34, invuln: 1.7 } },
  },
  // Amadioha: an iron axe with a ram's horn; the Judgement Bolt (lightning from a
  // clear sky on whoever struck him last, harder on them) and the White Ram (a ram
  // of light charges across the field, lightning following it). Meshy High Detail.
  amadioha: {
    id: 'amadioha', style: 'dambe', name: 'Amadioha', massKg: 100, model: 'amadioha', cloth: 0xe8e0d0, metal: 0xd4a24c, ichor: 'blood', tempo: 0.96, weapon: 'ramaxe', kit: 'ram',
    power: { name: 'Judgement Bolt' }, ultimate: { name: 'The White Ram' },
    moves: { power: { pose: 'hammer', dur: 0.62, release: 0.5, cooldown: 3.0 }, ultimate: { pose: 'summon', dur: 1.5, release: 0.34, invuln: 1.6 } },
  },
  // Anansi: the Akan spider, keeper of all stories. Meshy High Detail.
  anansi: {
    id: 'anansi', style: 'dambe', name: 'Anansi', massKg: 78, model: 'anansi', cloth: 0x6a5a2a, metal: 0xd4a24c, ichor: 'blood', tempo: 1.08, weapon: 'webstaff', kit: 'web',
    power: { name: 'Web' }, ultimate: { name: 'Spiderlings' },
    moves: { power: { pose: 'throw', dur: 0.55, release: 0.45, cooldown: 3.0 }, ultimate: { pose: 'summon', dur: 1.5, release: 0.34, invuln: 1.6 } },
  },
  // Ikenga: the Igbo god of the strong right hand and of achievement. A broad blade with
  // ram's horns at the pommel; Ike (each blow he lands makes him stronger), the Strong
  // Right Hand, and the Ram's Charge, which spends that strength. Meshy High Detail.
  ikenga: {
    id: 'ikenga', style: 'dambe', name: 'Ikenga', massKg: 98, model: 'ikenga', cloth: 0x96181a, metal: 0xce9e4e, ichor: 'blood', tempo: 1.0, weapon: 'mma', kit: 'horn',
    power: { name: 'Strong Right Hand' }, ultimate: { name: "Ram's Charge" },
    moves: { power: { pose: 'hammer', dur: 0.62, release: 0.5, cooldown: 3.0 }, ultimate: { pose: 'charge', dur: 1.5, release: 0.04, invuln: 1.6 } },
  },
  // Horus: spear in both hands, the Eye of Horus, and the Falcon Dive (wings.js).
  horus: {
    id: 'horus', style: 'tahtib', name: 'Horus', massKg: 100, model: 'horus', cloth: 0xe9e3d6, metal: 0xe2b65c, ichor: 'blood', weapon: 'lance', kit: 'falcon',
    power: { name: 'Eye of Horus' }, ultimate: { name: 'Falcon Dive' },
    moves: { power: { dur: 0.6, release: 0.4, cooldown: 2.8 }, ultimate: { pose: 'dive', dur: 2.0, release: 0.05, invuln: 2.1 } },
  },
  hyperion: {
    id: 'hyperion', name: 'Hyperion', title: 'Titan of Light', massKg: 170, heightScale: 1.2, hp: 1100, damageScale: 1.5,
    model: 'hyperion', kit: 'sun', cloth: 0x5c1318, cape: { color: '#a11a20', trim: '#b98a3c', length: 1.12 }, metal: 0xc07f35, power: { name: 'Sun Beam' }, ultimate: { name: 'Solar Flare' },
  },
  // The big titan between the waves and the boss. He fights across the whole
  // depth of the floor: sweeps that cover every lane near him, a charge down one.
  iapetus: {
    id: 'iapetus', name: 'Iapetus', title: 'The Piercer', massKg: 165, heightScale: 1.22, hp: 620, damageScale: 1.15, tempo: 0.92, pace: 0.9, poise: 17, footing: 1.4,
    model: 'iapetus', weapon: 'spear', kit: 'spear', cloth: 0x2a1710, metal: 0xc79a58, metal2: 0xd2d0ba, patina: 1, power: { name: 'The Piercing' }, ultimate: { name: 'Harvest of Spears' },
    ai: { aggression: 0.7, blockRate: 0.22, reaction: 0.28, range: 1.35, depth: true, spacer: true },
    moves: {
      light1: { dur: 0.42, dmg: 15 }, light2: { dur: 0.44, dmg: 17 }, light3: { dur: 0.56, dmg: 26, kb: [620, -140] },
      heavy: { dur: 0.9, active: [0.46, 0.68], dmg: 36, kb: [620, -310], radius: 80, foot: false, depth: 150 },
      sweep: { dur: 0.9, active: [0.46, 0.68], dmg: 26, kb: [260, -310], radius: 70, foot: false, depth: 150 },
      power: { dur: 1.5, release: 0.02, cooldown: 4.2, active: [0.5, 0.86], dmg: 46, kb: [560, -420], ichor: 10, radius: 90, rush: 2000, depth: 44 },
      ultimate: { dur: 2.3, release: 0.06, invuln: 1.7 },
    },
  },
  // Slow, huge and hard to stop: light blows don't break his swings. He fights
  // with the ground and the sky, so the answers are jumps, rolls and patience.
  atlas: {
    id: 'atlas', name: 'Atlas', title: 'The Sky-Bearer', massKg: 250, heightScale: 1.32, hp: 1400, damageScale: 1.35, tempo: 0.8, pace: 0.82, poise: 26, footing: 2.2,
    model: 'atlas', poses: 'colossus', kit: 'sky', cloth: 0x10182c, metal: 0x8f99a8, power: { name: 'Groundbreaker' }, ultimate: { name: 'The Sky Falls' },
    ai: { aggression: 0.75, blockRate: 0.18, reaction: 0.3, range: 1.2 },
    moves: {
      light1: { dur: 0.46, active: [0.36, 0.6], dmg: 18, kb: [300, 0] },
      light2: { dur: 0.5, active: [0.38, 0.62], dmg: 22, kb: [380, 0] },
      light3: { dur: 0.56, active: [0.4, 0.66], dmg: 28, kb: [760, -140] },
      heavy: { dur: 0.86, active: [0.5, 0.68], dmg: 46, kb: [420, -320], radius: 120, foot: false, hand: 'R', step: 70, quake: 1 },
      finisher: { dur: 0.8, active: [0.48, 0.66], dmg: 50, kb: [520, -340], radius: 120, hand: 'R', quake: 1 },
      frontKick: { dur: 0.72, active: [0.34, 0.7], dmg: 34, kb: [980, -200], radius: 90, foot: false, at: 'armL', step: 620, stepTo: 0.7 },
      sweep: { dur: 0.74, active: [0.5, 0.66], dmg: 26, kb: [300, -310], radius: 120, quake: 1 },
      launcher: { dur: 0.64, active: [0.45, 0.64] },
      flyingKick: { dmg: 44, kb: [420, -320], radius: 120, foot: false, hand: 'R' },
      power: { dur: 0.74, release: 0.53, cooldown: 3.4 },
      ultimate: { dur: 2.5, release: 0.1, invuln: 2.2 },
    },
  },
  // The king of the Titans, at the top of the climb. The harpe swings slow and
  // far; the Scythe of Ages slows whoever it passes through, and the Hour of
  // Stillness stops time for everyone but him.
  kronos: {
    id: 'kronos', name: 'Kronos', title: 'King of the Titans', massKg: 260, heightScale: 1.38, hp: 1800, damageScale: 1.4, tempo: 0.82, pace: 0.86, poise: 26, footing: 2.2,
    model: 'kronos', weapon: 'harpe', kit: 'time', cloth: 0x6e675c, metal: 0x8a6a3c, metal2: 0xd8b060, ichor: 'gold', power: { name: 'Scythe of Ages' }, ultimate: { name: 'Hour of Stillness' },
    ai: { aggression: 0.72, blockRate: 0.24, reaction: 0.28, range: 1.3, spacer: true },
    moves: {
      light1: { dur: 0.46, dmg: 20 }, light2: { dur: 0.5, dmg: 24 }, light3: { dur: 0.6, dmg: 32, kb: [700, -160] },
      heavy: { dur: 0.86, dmg: 48, kb: [520, -320], radius: 120 },
      power: { dur: 0.8, release: 0.5, cooldown: 4.2 },
      ultimate: { pose: 'summon', dur: 2.2, release: 0.4, invuln: 2.2 },
    },
  },
  // The bosses who answer the titans' call (2026-12-14). Each borrows the powers of the
  // god nearest his own myth, under his own names.
  crius: {
    id: 'crius', name: 'Crius', title: 'Titan of the Stars', massKg: 230, heightScale: 1.3, hp: 1300, damageScale: 1.15, tempo: 0.84, pace: 0.88, poise: 22, footing: 2,
    model: 'crius', weapon: 'ramaxe', kit: 'sky', cloth: 0x1c2440, metal: 0x9aa6c4, metal2: 0xd8b060, ichor: 'gold', power: { name: 'Rift of Stars' }, ultimate: { name: 'Starfall' },
    ai: { aggression: 0.7, blockRate: 0.22, reaction: 0.3, range: 1.2 },
  },
  oceanus: {
    id: 'oceanus', name: 'Oceanus', title: 'The World-River', massKg: 240, heightScale: 1.3, hp: 1400, damageScale: 1.25, tempo: 0.84, pace: 0.88, poise: 22, footing: 2,
    model: 'oceanus', weapon: 'trident', kit: 'sea', cloth: 0x1a3a38, metal: 0x8a7a4c, ichor: 'gold', power: { name: 'River of the World' }, ultimate: { name: 'The Encircling Flood' },
    ai: { aggression: 0.66, blockRate: 0.26, reaction: 0.3, range: 1.3 },
  },
  surtr: {
    id: 'surtr', style: 'glima', name: 'Surtr', title: 'Lord of Muspelheim', massKg: 260, heightScale: 1.34, hp: 1500, damageScale: 1.3, tempo: 0.82, pace: 0.86, poise: 24, footing: 2.2,
    model: 'surtr', weapon: 'ember', kit: 'thunder', cloth: 0x2a1410, metal: 0x4a3a34, metal2: 0xff7a2a, ichor: 'blood', power: { name: 'Flame of Muspell' }, ultimate: { name: 'Ragnarok Fire' },
    ai: { aggression: 0.78, blockRate: 0.18, reaction: 0.28, range: 1.2 },
  },
  set: {
    id: 'set', style: 'tahtib', name: 'Set', title: 'Lord of the Red Desert', massKg: 105, heightScale: 1.12, hp: 1150, damageScale: 1.15, tempo: 1.04, weapon: 'was', kit: 'wind',
    model: 'set', cloth: 0xe9e3d6, metal: 0xd9a650, ichor: 'blood', power: { name: 'Sandstorm' }, ultimate: { name: 'The Red Storm' },
    ai: { aggression: 0.74, blockRate: 0.24, reaction: 0.24, range: 1.1 },
    moves: { power: { dur: 0.56, release: 0.5, cooldown: 3.0 }, ultimate: { dur: 1.9, release: 0.2, invuln: 2.0 } },
  },
  chiyou: {
    id: 'chiyou', name: 'Chiyou', title: 'The Bronze-Headed', massKg: 150, heightScale: 1.18, hp: 1600, damageScale: 1.35, tempo: 0.9, weapon: 'axe', kit: 'iron',
    model: 'chiyou', cloth: 0x5a1610, metal: 0x8a6a3c, ichor: 'blood', power: { name: 'Forge of War' }, ultimate: { name: 'Hundred Weapons' },
    ai: { aggression: 0.76, blockRate: 0.22, reaction: 0.26, range: 1.1 },
    moves: { power: { pose: 'hammer', dur: 0.62, release: 0.52, cooldown: 3.2 }, ultimate: { dur: 2.0, release: 0.2, invuln: 2.0 } },
  },
  sasabonsam: {
    id: 'sasabonsam', style: 'dambe', name: 'Sasabonsam', title: 'The Canopy Hunter', massKg: 90, heightScale: 1.14, hp: 1100, damageScale: 1.15, tempo: 1.1, weapon: 'knives', kit: 'falcon',
    model: 'sasabonsam', cloth: 0x6a2a18, metal: 0x6a6460, ichor: 'blood', power: { name: 'Eye in the Dark' }, ultimate: { name: 'Drop from the Canopy' },
    ai: { aggression: 0.8, blockRate: 0.16, reaction: 0.24, range: 1 },
    moves: { power: { dur: 0.6, release: 0.4, cooldown: 2.8 }, ultimate: { pose: 'summon', dur: 2.0, release: 0.05, invuln: 2.1 } },
  },
};

/** A fighter's record as the player plays it: the titans are tamer in your hands. */
const TAMED = {
  hyperion: { hp: 1150, damageScale: 1, might: 1.2, tempo: 0.95 },
  iapetus: { hp: 1050, damageScale: 1, might: 1.1, pace: 1, poise: 12, moves: { power: { dur: 0.95, cooldown: 3.2, dmg: 56 }, ultimate: { dur: 1.7 }, heavy: { dur: 0.74 }, sweep: { dur: 0.74 } } },
  kronos: { hp: 1350, damageScale: 1, might: 1.22, tempo: 0.9, pace: 0.94, poise: 24, moves: { light1: { dur: 0.4 }, light2: { dur: 0.44 }, heavy: { dur: 0.76 }, ultimate: { dur: 1.9 } } },
  crius: { hp: 1200, damageScale: 1, might: 1.15 },
  oceanus: { hp: 1200, damageScale: 1, might: 1.15 },
  surtr: { hp: 1250, damageScale: 1, might: 1.2 },
  set: { hp: 1050, damageScale: 1 },
  chiyou: { hp: 1150, damageScale: 1, might: 1.15 },
  sasabonsam: { hp: 1000, damageScale: 1 },
  atlas: { hp: 1300, damageScale: 1, might: 1.2, pace: 0.92, poise: 24, moves: { light1: { dur: 0.38 }, light2: { dur: 0.42 }, heavy: { dur: 0.74 }, finisher: { dur: 0.7 }, ultimate: { dur: 2.2 } } },
};
export function playable(id) {
  const c = CHARACTERS[id], t = TAMED[id] ?? {}, moves = { ...c.moves };
  for (const [k, m] of Object.entries(t.moves ?? {})) moves[k] = { ...moves[k], ...m };
  return { ...c, ...t, ...(c.moves || t.moves ? { moves } : {}), ai: undefined };
}

// What polished metal reflects, as a picture of a lit ball: a warm sky above,
// the dark terrace below, a hot strip where the sun catches it.
export function metalBall() {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d');
  const sky = g.createLinearGradient(0, 0, 0, 128);
  sky.addColorStop(0, '#f4e6c8');
  sky.addColorStop(0.28, '#d9c4a0');
  sky.addColorStop(0.46, '#6e5a48');
  sky.addColorStop(0.55, '#2a211c');
  sky.addColorStop(0.75, '#5a493c');
  sky.addColorStop(1, '#8d7660');
  g.fillStyle = sky;
  g.fillRect(0, 0, 128, 128);
  const hot = (x, y, r, a) => { const k = g.createRadialGradient(x, y, 0, x, y, r); k.addColorStop(0, `rgba(255,252,240,${a})`); k.addColorStop(0.35, `rgba(255,240,205,${a * 0.55})`); k.addColorStop(1, 'rgba(255,230,180,0)'); g.fillStyle = k; g.fillRect(0, 0, 128, 128); };
  hot(44, 34, 30, 1);
  hot(100, 50, 26, 0.5);
  hot(20, 84, 24, 0.35);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
let ball = null;

/**
 * Skin, cloth and metal in one material. Phong rather than physically based
 * shading: 5-6 ms a frame cheaper on integrated graphics. Vertices marked
 * metal (_METAL) take a reflection tinted by the painted texture.
 */
function bodyMaterial(map, doubleSided) {
  ball ??= metalBall();
  const m = new THREE.MeshPhongMaterial({ map, shininess: 22, specular: 0x2a2620, side: doubleSided ? THREE.DoubleSide : THREE.FrontSide });
  m.userData.tint = { value: new THREE.Color(0xe0b060) };
  m.userData.tint2 = { value: new THREE.Color(0xe0b060) };
  m.userData.patina = { value: 0 };
  m.onBeforeCompile = (sh) => {
    sh.uniforms.metalBall = { value: ball };
    sh.uniforms.metalTint = m.userData.tint;
    sh.uniforms.metalTint2 = m.userData.tint2;
    sh.uniforms.patina = m.userData.patina;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float _metal;\nvarying float vMetal;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvMetal = _metal;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying float vMetal;\nuniform sampler2D metalBall;\nuniform vec3 metalTint;\nuniform vec3 metalTint2;\nuniform float patina;')
      .replace('#include <opaque_fragment>', `
        if (vMetal > 0.01) {
          vec3 vd = normalize(vViewPosition);
          vec3 bx = normalize(vec3(vd.z, 0.0, -vd.x));
          vec3 by = cross(vd, bx);
          vec2 bu = vec2(dot(bx, normal), dot(by, normal)) * 0.485 + 0.5;
          vec3 shine = texture2D(metalBall, bu).rgb;
          float paint = dot(diffuseColor.rgb, vec3(0.35, 0.5, 0.15));
          float lit = clamp(dot(reflectedLight.directDiffuse + reflectedLight.indirectDiffuse, vec3(0.333)) / max(paint, 0.03), 0.0, 2.2);
          // Grey paint is the second metal (silver beside gold).
          float grey = smoothstep(0.34, 0.55, diffuseColor.b / max(diffuseColor.r, 0.01)) * step(0.01, distance(metalTint, metalTint2));
          float detail = clamp(paint * mix(5.2, 2.6, grey), 0.25, 1.7); // engraving stays dark, bosses stay bright
          vec3 tint = mix(metalTint, metalTint2, grey);
          tint *= mix(vec3(1.0), clamp(diffuseColor.rgb / max(paint, 0.015), 0.35, 1.8), patina); // old metal keeps the colour it has turned
          vec3 metal = tint * detail * (shine * 1.05 + 0.14) * (0.35 + 0.45 * min(lit, 1.4));
          metal += pow(shine.r, 8.0) * min(detail, 1.0) * vec3(1.0, 0.88, 0.62) * 0.16 * min(lit, 1.0);
          outgoingLight = mix(outgoingLight, metal, vMetal);
        }
        #include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => 'ichorfall-body';
  return m;
}

// --- High quality: physically based skin, cloth and metal --------------------
// A bump map baked from each model's paint (tools/bake_normals.py), a soft sheen
// on skin and cloth, and light all round from the arena's own colours. On by
// default; the settings can turn it off for slow machines.
let high = !(/Android|iPhone|iPad|iPod/i.test(navigator.userAgent));
const hqMaterials = new Set();
let surround = null;

/** Choose the look; models loaded after this take it (the next battle). */
export function setQuality(on) {
  if (on === high) return;
  high = on;
  loaded.clear();
  hqMaterials.clear();
}
export const highQuality = () => high;

/** The light all round a fighter: the arena's sky above, its sunset glow at the
 * horizon, its floor below; with High quality, the arena's own backdrop wrapped
 * round at the horizon. Called when the arena changes. */
export const surroundings = () => surround;
export function setSurroundings(renderer, light, backdrop = null) {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 128;
  const g = c.getContext('2d');
  const col = (hex, k) => `#${new THREE.Color(hex).multiplyScalar(k).getHexString()}`;
  const grad = g.createLinearGradient(0, 0, 0, 128);
  grad.addColorStop(0, col(light.sky, 0.55));
  grad.addColorStop(0.44, col(light.back, 0.42));
  grad.addColorStop(0.53, col(light.ground, 0.16));
  grad.addColorStop(0.75, col(light.ground, 0.5));
  grad.addColorStop(1, col(light.ground, 0.8));
  g.fillStyle = grad;
  g.fillRect(0, 0, 256, 128);
  const im = high && backdrop?.image;
  if (im?.width) {
    // Twice round, the second mirrored so the seams meet; faded into the sky above and the ground below.
    const band = document.createElement('canvas');
    band.width = 256; band.height = 64;
    const b = band.getContext('2d');
    b.drawImage(im, 0, 0, 128, 64);
    b.save(); b.scale(-1, 1); b.drawImage(im, -256, 0, 128, 64); b.restore();
    b.globalCompositeOperation = 'destination-in';
    const fade = b.createLinearGradient(0, 0, 0, 64);
    fade.addColorStop(0, 'rgba(0,0,0,0)'); fade.addColorStop(0.3, 'rgba(0,0,0,1)'); fade.addColorStop(0.85, 'rgba(0,0,0,1)'); fade.addColorStop(1, 'rgba(0,0,0,0)');
    b.fillStyle = fade; b.fillRect(0, 0, 256, 64);
    g.globalAlpha = 0.8;
    g.drawImage(band, 0, 6, 256, 60);
    g.globalAlpha = 1;
  }
  const tex = new THREE.CanvasTexture(c);
  tex.mapping = THREE.EquirectangularReflectionMapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  const pm = new THREE.PMREMGenerator(renderer);
  const next = pm.fromEquirectangular(tex).texture;
  pm.dispose();
  tex.dispose();
  const old = surround;
  surround = next;
  for (const m of hqMaterials) { if (!m.envMap) m.needsUpdate = true; m.envMap = surround; }
  old?.dispose();
}

function hqMaterial(map, normalMap, kilt, normalStrength = 0.7) {
  const m = new THREE.MeshPhysicalMaterial({
    // Normal maps are stored the glTF way (+y up the picture); with tangents
    // taken from the UVs three.js needs y flipped, as its glTF loader does.
    map, normalMap, normalScale: new THREE.Vector2(normalStrength, -normalStrength),
    roughness: kilt ? 0.82 : 0.58, metalness: 0,
    sheen: kilt ? 0.3 : 0.25, sheenRoughness: 0.6, sheenColor: new THREE.Color(kilt ? 0xb09060 : 0xc0604a),
    envMap: surround, envMapIntensity: 0.6,
    side: kilt ? THREE.DoubleSide : THREE.FrontSide,
  });
  m.userData.tint = { value: new THREE.Color(0xe0b060) };
  m.userData.tint2 = { value: new THREE.Color(0xe0b060) };
  m.userData.patina = { value: 0 };
  m.onBeforeCompile = (sh) => {
    sh.uniforms.metalTint = m.userData.tint;
    sh.uniforms.metalTint2 = m.userData.tint2;
    sh.uniforms.patina = m.userData.patina;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float _metal;\nvarying float vMetal;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvMetal = _metal;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying float vMetal;\nuniform vec3 metalTint;\nuniform vec3 metalTint2;\nuniform float patina;')
      // Metal takes the god's own metal colour, the painted light and shade kept as its detail.
      .replace('#include <map_fragment>', `#include <map_fragment>
        if (vMetal > 0.01) {
          float paint = dot(diffuseColor.rgb, vec3(0.35, 0.5, 0.15));
          float grey = smoothstep(0.34, 0.55, diffuseColor.b / max(diffuseColor.r, 0.01)) * step(0.01, distance(metalTint, metalTint2));
          vec3 tint = mix(metalTint, metalTint2, grey);
          tint *= mix(vec3(1.0), clamp(diffuseColor.rgb / max(paint, 0.015), 0.35, 1.8), patina);
          diffuseColor.rgb = mix(diffuseColor.rgb, tint * clamp(paint * mix(3.2, 2.2, grey), 0.3, 1.5), vMetal * 0.85);
        }`)
      .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor = vMetal * 0.7;')
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, 0.32, vMetal);')
      // Metal catches more of the light round it than skin does.
      .replace('#include <lights_fragment_maps>', '#include <lights_fragment_maps>\nradiance *= 1.0 + vMetal * 1.6;');
  };
  m.customProgramCacheKey = () => 'ichorfall-hq';
  hqMaterials.add(m);
  return m;
}

const loader = new GLTFLoader();
const textures = new THREE.TextureLoader();
const loaded = new Map(); // model name -> Promise<scene>

// A model's surface detail: Meshy's own normal map, baked from its fine sculpt
// (<name>-detail.webp), or else the bumps read from its paint (<name>-normal.webp).
const DETAILED = new Set(['ochosi', 'babaluaye', 'amadioha', 'anansi', 'ikenga', 'apollo', 'sekhmet', 'tyr', 'kronos', 'medusa', 'fury', 'crius', 'oceanus', 'surtr', 'set', 'chiyou', 'sasabonsam']); // models made in Meshy's High Detail mode
function bumps(name) {
  const get = (file, strength) => textures.loadAsync(`assets/models/${file}`).then((t) => { t.flipY = false; t.anisotropy = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent) ? 2 : 4; t.userData.strength = strength; return t; });
  return (DETAILED.has(name) ? get(`${name}-detail.webp`, 1) : get(`${name}-normal.webp`, 0.7)).catch(() => null);
}

function load(name) {
  if (!loaded.has(name)) {
    const hq = high;
    loaded.set(name, Promise.all([loader.loadAsync(`assets/models/${name}.glb`), hq ? bumps(name) : null]).then(([gltf, normal]) => {
      const model = gltf.scene;
      model.userData = { ...gltf.userData, ...model.userData };
      model.traverse((o) => {
        if (!o.isMesh) return;
        o.castShadow = o.receiveShadow = true;
        o.frustumCulled = false;
        // Layers worn over one another are drawn a hair nearer (about 1 cm for the
        // undershorts, 2 cm for the kilt), so skin never shows through by a whisker.
        if (o.name === 'trunks') { o.material = new THREE.MeshLambertMaterial({ polygonOffset: true, polygonOffsetUnits: -250 }); return; }
        const kilt = o.name === 'kilt';
        o.material = hq ? hqMaterial(o.material.map, kilt ? null : normal, kilt, normal?.userData.strength) : bodyMaterial(o.material.map, kilt);
        if (o.name === 'kilt') Object.assign(o.material, { polygonOffset: true, polygonOffsetUnits: -520 });
        o.material.map.anisotropy = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent) ? 2 : 4;
      });
      return model;
    }));
  }
  return loaded.get(name);
}

// Xiaotian, Erlang Shen's hound: a rigged Meshy dog with its run and a wolf's
// leap, loaded only when Erlang Shen is in the fight.
let hound = null, houndLoading = null;
export const houndModel = () => hound;
function loadHound() {
  houndLoading ??= loader.loadAsync('assets/models/hound.glb').then((gltf) => {
    gltf.scene.traverse((o) => {
      if (!o.isMesh) return;
      o.castShadow = o.receiveShadow = true;
      o.frustumCulled = false;
      // Black fur reads as a hole in the arena; a faint night-blue sheen keeps its shape.
      Object.assign(o.material, { roughness: 0.75, metalness: 0.05, emissive: new THREE.Color(0x1a2440), emissiveIntensity: 0.22 });
    });
    hound = gltf;
    return gltf;
  });
  return houndLoading;
}

// Huginn and Muninn: a Meshy raven, modelled upright with its wings spread.
// Laid flat here, facing +x with its wings out along z, for Odin's fights only.
let raven = null, ravenLoading = null;
export const ravenModel = () => raven;
function loadRaven() {
  ravenLoading ??= loader.loadAsync('assets/models/raven.glb').then((gltf) => {
    let mesh = null;
    gltf.scene.traverse((o) => { if (o.isMesh) mesh ??= o; });
    // model y (head) -> +x, model z (its back) -> +y, model x (wingspan) -> z
    mesh.geometry.applyMatrix4(new THREE.Matrix4().set(0, 1, 0, 0, 0, 0, 1, 0, 1, 0, 0, 0, 0, 0, 0, 1));
    raven = mesh;
    return mesh;
  });
  return ravenLoading;
}

// Amadioha's White Ram: a rigged Meshy ram with a gallop, for his fights only.
let ram = null, ramLoading = null;
export const ramModel = () => ram;
function loadRam() {
  ramLoading ??= loader.loadAsync('assets/models/ram.glb').then((gltf) => {
    gltf.scene.traverse((o) => {
      if (!o.isMesh) return;
      o.frustumCulled = false;
      o.material.map.anisotropy = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent) ? 2 : 4;
      Object.assign(o.material, { roughness: 0.9, metalness: 0 });
    });
    ram = gltf;
    return gltf;
  });
  return ramLoading;
}

// Anansi's spiderlings: a Meshy spider with a Smart Rig (bones only; weapon.js walks it).
let spider = null, spiderLoading = null;
export const spiderModel = () => spider;
function loadSpider() {
  spiderLoading ??= loader.loadAsync('assets/models/spider.glb').then((gltf) => {
    gltf.scene.traverse((o) => {
      if (!o.isMesh) return;
      o.frustumCulled = false;
      o.material.map.anisotropy = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent) ? 2 : 4;
      Object.assign(o.material, { roughness: 0.4, metalness: 0.25 });
    });
    spider = gltf;
    return gltf;
  });
  return spiderLoading;
}

/** Load the models a battle needs; get(spec) then returns a fresh copy. */
export async function loadModels(specs) {
  if (specs.some((s) => s.kit === 'truth')) await loadHound().catch(() => {});
  if (specs.some((s) => s.kit === 'allfather')) await loadRaven().catch(() => {});
  if (specs.some((s) => s.kit === 'ram')) await loadRam().catch(() => {});
  if (specs.some((s) => s.kit === 'web')) await loadSpider().catch(() => {});
  const ready = new Map();
  for (const s of specs) ready.set(s.model, await load(s.model));
  return {
    get(spec) {
      const m = clone(ready.get(spec.model));
      m.userData = ready.get(spec.model).userData;
      m.traverse((o) => {
        if (!o.isMesh) return;
        if (o.name === 'trunks') o.material.color.set(spec.cloth);
        else { o.material.userData.tint.value.set(spec.metal); o.material.userData.tint2.value.set(spec.metal2 ?? spec.metal); o.material.userData.patina.value = spec.patina ?? 0; }
      });
      return m;
    },
  };
}
