;(function(){try{if(typeof window==='undefined')return;window.__nexoraSrc=window.__nexoraSrc||{q:[],reg:function(c,g,s,n){this.q.push(['reg',c,g,s,n]);},regObj:function(g,n){this.q.push(['obj',g,n]);},block:function(){return false;}};window.__nexoraSrcBlock=function(c){try{return !!(window.__nexoraSrc&&window.__nexoraSrc.block&&window.__nexoraSrc.block(c));}catch(e){return false;}};window.__nexoraSpeedMul=window.__nexoraSpeedMul||function(v){try{if(window.__nexoraSrcBlock('speed')&&typeof v==='number'&&isFinite(v)&&v>0&&v<1000){window.__nexoraSpeedMulAt=Date.now();return v*((window.__NEXORA_MOD_CONFIG__||{}).speedMultiplier||1.5);}}catch(e){}return v;};}catch(e){}})();
'use strict';
// =====================================================================
//  BONEWARD 骸域 — game data. Every number here is mirrored in GDD.md.
// =====================================================================
const GAME_VERSION = '1.9.0';
// v1.5: per-floor enemy multipliers (k = 'hp' or 'dmg'); endless floors past CFG.late.from grow faster
function floorMult(k, f) {
  f = f || (G.run ? G.run.floor : 1);
  const base = 1 + (k === 'hp' ? CFG.hpScale : CFG.dmgScale) * (f - 1);
  const endless = G.run && G.run.mode === 'endless';
  return base + (endless && f > CFG.late.from ? CFG.late[k] * (f - CFG.late.from) : 0);
}
// v1.5: effective perk stacks: past the normal max each stack counts half (endless only)
function perkEff(id) {
  const P = G.P, n = (P && P.perks[id]) || 0, p = PERKS.find(q => q.id === id), m = p ? p.max : n;
  return n <= m ? n : m + CFG.perkOver * (n - m);
}

const CFG = {
  cell: 22, gridN: 5, wallH: 4, doorH: 3,   // room interior = cell - 2 = 20 x 20 m
  spawnMinDist: 10,                        // zombies never rise closer than this to the player
  spawnDoorClear: 3,                       // ...nor within 3 m of a doorway
  player: { hp: 100, speed: 3.6, sprint: 5.4, stamMax: 100, stamDrain: 28, stamRegen: 22, stamDelay: 0.8,
            jump: 6.5, gravity: 20, radius: 0.35, eye: 1.65, adsMove: 0.6 },
  floors: 15,                              // v1.6: normal mode is 15 floors (bosses on 5, 10, 15)
  combatRooms: 6,
  enemiesBase: 8, enemiesPerFloor: 3,      // per combat room: 8 + 3 x floor
  exitMult: 1.5,                           // exit room horde = ceil(normal x 1.5)
  wave1Frac: 0.6, wave2Min: 3, wave2Frac: 0.4, maxAlive: 24, spawnGap: 0.2, // wave 2 when alive <= max(3, ceil(40% of wave 1))
  closeIn: { dist: 8, mult: 1.8 },         // zombies farther than 8 m move x1.8 (not spitters / bosses)
  hpScale: 0.25, dmgScale: 0.15,           // per floor above 1
  roomClearPts: 140,                       // x floor
  headPtsMult: 1.5, knifeKillBonus: 10,
  drop: { ammo: 0.12, ammoPity: 0.13, ammoPityBelow: 0.25, hp: 0.05, hpPity: 0.05, hpPityBelow: 0.35, life: 45 },
  ammoPackFrac: 0.30, hpPack: 25,
  corpseLife: 10, maxCorpses: 40,
  bench: { gun: [600, 1200], knife: [400, 800] },
  maxLv: 3, lvDmg: 0.25, lvMag: 0.20, lvReload: 0.10,
  mythic: { gun: 2500, knife: 1500, dmgMult: 1.5 },
  // v1.4: a Mythic weapon keeps upgrading at the workbench past Lv3.
  // each level past 3: damage x(1 + 0.2 per level), magazine +10% of base per level.
  // v1.5 balance: normal mode stops at Lv5 (endless has no cap); cost = base x 1.1^(levels past 3)
  over: { dmg: 0.20, mag: 0.10, gun: 1500, knife: 900, growth: 1.1, maxNormal: 5 },
  // v1.5 balance: perk stacks past their normal max (endless only) give half the effect
  perkOver: 0.5,
  // v1.5 balance: endless floors past 10 scale faster (hp +25% -> +40% per floor, damage +15% -> +22% per floor)
  late: { from: 10, hp: 0.15, dmg: 0.07, eliteMax: 0.35, double15: 0.5 },
  // v1.5: merchant reroll: new rare guns + restock; cost 500, x1.5 every reroll at the same merchant
  reroll: { cost: 500, growth: 1.5 },
  merchant: { medkit: 350, medkitHp: 50, medkitStock: 2, ammo: 300, ammoStock: 2, perk: 900, perkStock: 1, rareShown: 2 },
  armoryShown: 4, armoryRefillFrac: 0.30,
  switchTime: 0.35, hitstopHead: 0.04, hitstopBig: 0.08,
  combo: { window: 3, step: 0.1, max: 2 },  // kills within 3 s chain; points x (1 + 0.1 x (combo-1)), max x2
  // v1.2 player kit
  grenade: { charges: 2, recharge: 12, fuse: 1.6, dmg: 200, dmgPerFloor: 0.25, r: 4.5, speed: 15, up: 4, grav: 16, bounce: 0.45 },
  kick: { range: 2.2, arc: 60, dmg: 15, knock: 11, stagger: 0.6, cd: 1.2, slamDmg: 40, slamWin: 0.4, bossDmg: 5 },
  dodge: { time: 0.22, speed: 16, cd: 2.5, stam: 25, tap: 0.25 },
  limbs: { legFrac: 0.35, legFracBrute: 0.5, crawlSpeed: 0.45, weakMult: 2.5 },
  // v1.3 performance
  perf: { maxH: 1080,                      // "Native" never renders more than 1080 lines; the browser scales up the rest
          dynMin: 0.5, dynSlow: 0.020,     // dynamic resolution: frames slower than 20 ms count as slow, scale never below 50%
          dynDrop: 0.1, dynRaise: 0.05, dynHold: 6, dynGood: 3, dynCeil: 20,
          muzzleGap: 0.11 },               // rapid-fire guns light the room at most once per 0.11 s
  // v1.3 elites: chance = 6% + 2% per floor above 1 (max 20%), from floor 2. Endless floor 10+: 30% of elites get 2 affixes
  elite: { minFloor: 2, chance: 0.06, perFloor: 0.02, max: 0.20, doubleFloor: 10, doubleChance: 0.3, ptsMult: 2.5, extraDrop: 0.3,
           swift: { speed: 1.45, cd: 0.7 }, armored: { hp: 1.6, taken: 0.7 }, volatile: { r: 3, pdmg: 20, zdmg: 90 },
           regen: { pct: 0.05, delay: 2 }, split: { n: 2, hp: 0.35, scale: 0.72 } },
  // v1.3 room variants
  variant: { chance1: 0.25, chance: 0.5,
             blackout: { amb: 0.3, ptsMult: 1.5 },
             toxic: { n: 5, rMin: 1.6, rMax: 2.4, dps: 7, ptsMult: 1.3 },
             defend: { time: 45, genHp: 500, genHpPerFloor: 150, gap: 0.7, capBase: 6, capPerFloor: 2, toGen: 0.45, ptsMult: 2 },
             hunt: { time: 25, countMult: 0.75, pts: 250, heal: 30 },
             hazards: { barrels: 4, barrelR: 3.5, barrelDmg: 250, barrelPlayer: 25, traps: 2, trapR: 2.0, trapTime: 4, trapCd: 12, trapDps: 60, trapPlayer: 15 } },
  // v1.3 legendary perks (offered only after an exit room or a boss)
  legend: { boomhead: { r: 2.5, base: 60, perFloor: 20 }, shockreload: { r: 4, dmg: 25, knock: 9, stagger: 0.5 },
            dashammo: { window: 0.8, frac: 0.25 }, ricochet: { r: 8, frac: 0.5 }, kickblast: { r: 2.5, dmg: 60, cdMult: 0.5 },
            clusternade: { extra: 1, n: 4, frac: 0.4, r: 2.2 } },
};

// spread / recoil in degrees, rpm = rounds per minute, reload in seconds
let WEAPONS;try{__nexoraSrc.regObj(function(){return WEAPONS;},'WEAPONS');}catch(e){}WEAPONS={
  p9:      { model: 'pistol',   tier: 'start',  price: 300,  dmg: 28,  pellets: 1,  rpm: 320,  auto: false, mag: 12, reserve: 96,  reload: 1.2, spread: 0.8, bloom: 0.7,  recoil: 1.6, recoilH: 0.5, knock: 3,  pierce: 0, snd: 'pistol',
             mythic: { fx: { regen: 3, pierce: 1 } } },
  bulldog: { model: 'revolver', tier: 'armory', price: 450,  dmg: 75,  pellets: 1,  rpm: 130,  auto: false, mag: 6,  reserve: 42,  reload: 2.0, spread: 0.5, bloom: 2.0,  recoil: 5.0, recoilH: 1.0, knock: 6,  pierce: 1, snd: 'revolver',
             mythic: { fx: { explode: { r: 2.5, frac: 0.6 } } } },
  vx:      { model: 'smg',      tier: 'armory', price: 600,  dmg: 17,  pellets: 1,  rpm: 780,  auto: true,  mag: 32, reserve: 192, reload: 1.6, spread: 2.0, bloom: 0.35, recoil: 0.8, recoilH: 0.6, knock: 1.5, pierce: 0, snd: 'smg',
             mythic: { fx: { burn: { dps: 20, t: 3 } } } },
  scatter: { model: 'shotgun',  tier: 'armory', price: 750,  dmg: 14,  pellets: 10, rpm: 75,   auto: false, mag: 6,  reserve: 36,  reload: 2.4, spread: 6.0, bloom: 0,    recoil: 6.0, recoilH: 1.5, knock: 7,  pierce: 0, snd: 'shotgun', falloff: [8, 20, 0.4],
             mythic: { fx: { pellets: 14, burn: { dps: 25, t: 3 } } } },
  kestrel: { model: 'rifle',    tier: 'armory', price: 1000, dmg: 30,  pellets: 1,  rpm: 620,  auto: true,  mag: 30, reserve: 180, reload: 1.9, spread: 1.2, bloom: 0.3,  recoil: 1.1, recoilH: 0.5, knock: 2.5, pierce: 0, snd: 'rifle',
             mythic: { fx: { chain: { n: 2, frac: 0.5, r: 6 } } } },
  longbow: { model: 'dmr',      tier: 'armory', price: 1200, dmg: 100, pellets: 1,  rpm: 200,  auto: false, mag: 10, reserve: 50,  reload: 2.2, spread: 0.3, bloom: 1.5,  recoil: 3.5, recoilH: 0.6, knock: 6,  pierce: 2, snd: 'dmr',
             mythic: { fx: { pierce: 99, headMult: 3 } } },
  thumper: { model: 'autoshot', tier: 'armory', price: 1500, dmg: 12,  pellets: 8,  rpm: 230,  auto: true,  mag: 12, reserve: 48,  reload: 2.6, spread: 5.0, bloom: 0.5,  recoil: 3.2, recoilH: 1.2, knock: 5,  pierce: 0, snd: 'shotgun', falloff: [7, 18, 0.4],
             mythic: { fx: { explode: { r: 1.5, frac: 0.35 } } } },
  hammer:  { model: 'lmg',      tier: 'armory', price: 1800, dmg: 34,  pellets: 1,  rpm: 650,  auto: true,  mag: 80, reserve: 240, reload: 3.6, spread: 1.8, bloom: 0.25, recoil: 1.0, recoilH: 0.7, knock: 3,  pierce: 0, snd: 'lmg',
             mythic: { fx: { magMult: 2, burn: { dps: 15, t: 2 } } } },
  arc:     { model: 'arc',      tier: 'rare',   price: 2200, dmg: 45,  pellets: 1,  rpm: 300,  auto: true,  mag: 20, reserve: 100, reload: 2.0, spread: 0.6, bloom: 0.3,  recoil: 1.5, recoilH: 0.4, knock: 3,  pierce: 0, snd: 'arc', chain: { n: 2, frac: 0.6, r: 7 },
             mythic: { fx: { chain: { n: 5, frac: 0.8, r: 9 } } } },
  vipers:  { model: 'dual',     tier: 'rare',   price: 2000, dmg: 16,  pellets: 1,  rpm: 1100, auto: true,  mag: 60, reserve: 240, reload: 2.2, spread: 2.6, bloom: 0.25, recoil: 0.6, recoilH: 0.7, knock: 1.5, pierce: 0, snd: 'smg',
             mythic: { fx: { chain: { n: 1, frac: 0.5, r: 5 }, pierce: 1 } } },
  grave:   { model: 'launcher', tier: 'rare',   price: 2600, dmg: 220, pellets: 1,  rpm: 70,   auto: false, mag: 4,  reserve: 20,  reload: 2.8, spread: 0.2, bloom: 0,    recoil: 7.0, recoilH: 1.0, knock: 10, pierce: 0, snd: 'launcher', proj: { speed: 28, grav: 9, r: 4 },
             mythic: { fx: { cluster: { n: 3, r: 2.5, frac: 0.5 } } } },
  rail:    { model: 'rail',     tier: 'rare',   price: 2800, dmg: 320, pellets: 1,  rpm: 45,   auto: false, mag: 3,  reserve: 15,  reload: 2.8, spread: 0,   bloom: 0,    recoil: 8.0, recoilH: 1.0, knock: 10, pierce: 99, snd: 'rail',
             mythic: { fx: { explode: { r: 3, frac: 0.5 } } } },
};
const WEAPON_IDS = Object.keys(WEAPONS);
const ARMORY_IDS = WEAPON_IDS.filter(k => WEAPONS[k].tier === 'armory');
const RARE_IDS = WEAPON_IDS.filter(k => WEAPONS[k].tier === 'rare');

const KNIFE = { dmg: 55, swing: 0.42, hitAt: 0.12, range: 2.3, arc: 80, targets: 3, knock: 5, lvDmg: 0.30,
                mythic: { range: 0.8, targets: 5, heal: 5, wave: { r: 6, frac: 0.5 } } };

const ENEMIES = {
  walker:  { hp: 100, speed: 1.5, dmg: 10, range: 1.5, wind: 0.45, cd: 1.2, pts: 14, scale: 1.0,  mass: 1,  lean: 0.12, flinch: 15, radius: 0.35,
             col: { skin: [0.46, 0.52, 0.37], shirt: [0.20, 0.26, 0.36], pants: [0.32, 0.25, 0.17], eye: [1, 0.85, 0.2] } },
  runner:  { hp: 70,  speed: 4.2, dmg: 8,  range: 1.4, wind: 0.30, cd: 0.9, pts: 21, scale: 0.95, mass: 0.8, lean: 0.45, flinch: 10, radius: 0.33,
             col: { skin: [0.66, 0.66, 0.54], shirt: [0.45, 0.10, 0.10], pants: [0.18, 0.18, 0.20], eye: [1, 0.2, 0.15] } },
  brute:   { hp: 650, speed: 1.25, dmg: 25, range: 2.1, wind: 0.70, cd: 1.7, pts: 70, scale: 1.45, mass: 4,  lean: 0.18, flinch: 80, radius: 0.55,
             col: { skin: [0.36, 0.40, 0.30], shirt: [0.40, 0.26, 0.12], pants: [0.22, 0.20, 0.18], eye: [1, 0.35, 0.1] } },
  spitter: { hp: 120, speed: 1.7, dmg: 6,  range: 1.5, wind: 0.40, cd: 1.2, pts: 35, scale: 1.0,  mass: 1,  lean: 0.08, flinch: 15, radius: 0.35,
             spit: { dmg: 12, cd: 2.8, range: 16, keep: 8, speed: 13 },
             col: { skin: [0.60, 0.66, 0.24], shirt: [0.25, 0.30, 0.18], pants: [0.25, 0.22, 0.15], eye: [0.5, 1, 0.3] } },
  bomber:  { hp: 90,  speed: 2.6, dmg: 0,  range: 0,   wind: 0,    cd: 0,   pts: 28, scale: 1.05, mass: 1.3, lean: 0.05, flinch: 20, radius: 0.42,
             boom: { r: 3, dmg: 30, zdmg: 120, fuse: 0.6, trigger: 1.8, deathDelay: 0.15 },
             col: { skin: [0.72, 0.45, 0.22], shirt: [0.55, 0.32, 0.14], pants: [0.30, 0.22, 0.14], eye: [1, 0.6, 0.1] } },
  boss:    { hp: 8000, speed: 1.8, dmg: 35, range: 3.6, wind: 0.9, cd: 2.0, pts: 1400, scale: 2.4, mass: 20, lean: 0.2, flinch: 99999, radius: 1.0,
             volley: { n: 5, dmg: 15, cd: 6, speed: 14 }, summon: [0.75, 0.5, 0.25], summonN: 6, enrage: 0.3, enrageMult: 1.4,
             col: { skin: [0.33, 0.20, 0.34], shirt: [0.22, 0.10, 0.20], pants: [0.18, 0.10, 0.16], eye: [1, 0.15, 0.6] } },
  // ---- v1.3 ----
  // leaper: crouches 0.45 s, then pounces 4-11 m at where you are heading. Lands stunned for 0.55 s. Kick it mid-air to drop it.
  leaper:  { hp: 85,  speed: 2.3, dmg: 10, range: 1.4, wind: 0.30, cd: 1.0, pts: 30, scale: 0.92, mass: 0.8, lean: 0.4, flinch: 12, radius: 0.33,
             leap: { min: 4, max: 11, cd: 3.2, wind: 0.45, speed: 12, dmg: 16, hitR: 1.3, land: 0.55, grav: 22 },
             col: { skin: [0.55, 0.58, 0.62], shirt: [0.16, 0.16, 0.19], pants: [0.12, 0.12, 0.14], eye: [1, 0.9, 0.2] } },
  // bulwark: carries a steel door. Bullets from the front stop on it; explosions, knife and kick from the front do 25%.
  // Turns slowly (1.6 rad/s). A kick knocks the shield aside for 1.6 s.
  shield:  { hp: 520, speed: 1.15, dmg: 22, range: 2.0, wind: 0.75, cd: 1.8, pts: 60, scale: 1.3, mass: 5, lean: 0.1, flinch: 120, radius: 0.55, turn: 1.6,
             guard: { arc: 70, open: 1.6, frontMult: 0.25 },
             col: { skin: [0.42, 0.44, 0.36], shirt: [0.28, 0.30, 0.32], pants: [0.20, 0.20, 0.22], eye: [1, 0.5, 0.2] } },
  // screamer: keeps 5-9 m away. Every 6 s screams (0.8 s wind-up): zombies within 12 m move x1.5 and attack faster for 5 s.
  screamer: { hp: 110, speed: 2.0, dmg: 6, range: 1.4, wind: 0.40, cd: 1.2, pts: 45, scale: 1.05, mass: 0.9, lean: -0.05, flinch: 15, radius: 0.33,
             scream: { cd: 6, wind: 0.8, r: 12, haste: 5, mult: 1.5, keep: 9, flee: 5 },
             col: { skin: [0.80, 0.78, 0.74], shirt: [0.35, 0.30, 0.34], pants: [0.22, 0.18, 0.22], eye: [1, 0.25, 0.25] } },
  // burrower: digs in, tunnels at 3.4 m/s (can't be hit), rumbles 0.6 s, then bursts up under you (20 dmg, 1.7 m).
  // Stays up 4 s, then digs again. Explosions and shock traps force it out stunned.
  burrower: { hp: 140, speed: 1.6, dmg: 14, range: 1.5, wind: 0.40, cd: 1.1, pts: 40, scale: 1.0, mass: 1.2, lean: 0.25, flinch: 18, radius: 0.36,
             dig: { speed: 3.4, emergeR: 2.4, warn: 0.6, dmg: 20, r: 1.7, surface: 4, sink: 0.7, up: 0.25, stun: 1.6 },
             col: { skin: [0.50, 0.40, 0.30], shirt: [0.30, 0.22, 0.14], pants: [0.25, 0.20, 0.12], eye: [1, 0.7, 0.3] } },
  // courier: only in Hunt rooms. Runs from you carrying a chest; never attacks.
  courier: { hp: 300, speed: 4.4, dmg: 0, range: 0, wind: 0, cd: 0, pts: 0, scale: 1.0, mass: 1.5, lean: 0.35, flinch: 40, radius: 0.38,
             col: { skin: [0.62, 0.55, 0.40], shirt: [0.45, 0.35, 0.12], pants: [0.25, 0.20, 0.12], eye: [1, 0.85, 0.3] } },
};

// spawn weights by floor (index = floor-1)
const COMPOSITION = [
  { walker: 80, runner: 20 },
  { walker: 55, runner: 22, spitter: 13, leaper: 10 },
  { walker: 38, runner: 20, spitter: 12, bomber: 10, brute: 5, leaper: 8, screamer: 7 },
  { walker: 28, runner: 18, spitter: 12, bomber: 12, brute: 8, leaper: 8, shield: 6, screamer: 5, burrower: 6 },
  { walker: 22, runner: 18, spitter: 12, bomber: 12, brute: 10, leaper: 8, shield: 7, screamer: 6, burrower: 7 },
];
const MAX_BRUTES_ALIVE = 2;
const MAX_ALIVE_TYPE = { brute: 2, shield: 2, screamer: 2, burrower: 3 };   // extra ones become walkers
const NEW_TYPES = ['leaper', 'shield', 'screamer', 'burrower'];              // first sighting shows a tip
const AFFIXES = ['swift', 'armored', 'volatile', 'regen', 'split'];
const AFF_COL = { swift: [0.3, 0.9, 1], armored: [0.75, 0.82, 1], volatile: [1, 0.5, 0.1], regen: [0.3, 1, 0.35], split: [0.8, 0.4, 1] };
const VARIANTS = ['blackout', 'toxic', 'defend', 'hunt', 'hazards'];
const VAR_ICON = { blackout: '⚡', toxic: '☣', defend: '⛨', hunt: '◎', hazards: '✸' };
function compFor(f) { return COMPOSITION[Math.min(f, COMPOSITION.length) - 1]; }

// ---------------------------------------------------------------------
//  Endless mode: floors never end. Themes cycle every 5 floors,
//  every 5th floor's exit is a boss, scaling keeps climbing.
// ---------------------------------------------------------------------
const ENDLESS = {
  bossEvery: 5,
  bossHpPerCycle: 0.5,        // boss HP x (1 + 0.5 x (cycle - 1)), cycle = floor / 5
  bossDmgPerCycle: 0.2,       // boss damage x (1 + 0.2 x (cycle - 1))
  maxRoom: 40, maxExit: 60,   // enemy count caps per room
  bossClearPts: 2100,         // extra points for each boss beaten (x cycle)
};

// ---------------------------------------------------------------------
//  Permanent upgrades, bought with Bone Shards (◇) earned at the end of every run.
//  cost of level n (1-based) = base x n   (v1.9: every base doubled, Phoenix 5000)
//  v1.8 prices were half of these (Phoenix 250); saves from then are refunded at what was actually paid
// ---------------------------------------------------------------------
let SHARDS;try{__nexoraSrc.reg('money',function(){return SHARDS;},function(v){SHARDS=/*nexora*/v;},'SHARDS');}catch(e){}SHARDS={ perPts: 140, perFloor: 10, win: 50, perBoss: 25 };
// shards = floor(points earned / 140) + 10 x (floors reached - 1) + 50 if won + 25 per endless boss
const UPGRADES = [
  { id: 'vital',   max: 5, base: 60 },  // +10 max HP
  { id: 'funds',   max: 5, base: 50 },  // start each run with +150 points
  { id: 'belt',    max: 3, base: 80 },  // +10% max reserve ammo (and starting ammo)
  { id: 'smith',   max: 3, base: 100 },  // workbench & shrine costs -8%
  { id: 'scrounge', max: 3, base: 80 }, // ammo drop chance +2%
  { id: 'medkit',  max: 3, base: 70 },  // health packs heal +5
  { id: 'veteran', max: 5, base: 120 },  // all weapon & knife damage +4%
  { id: 'lucky',   max: 1, base: 300 }, // perk choices: 4 instead of 3
  // v1.8
  { id: 'swift',   max: 3, base: 80 },  // move speed +4%
  { id: 'hands',   max: 3, base: 90 },  // reload speed +8%
  { id: 'guard',   max: 3, base: 120 },  // damage taken -5%
  { id: 'lungs',   max: 3, base: 60 },  // sprint stamina drain -12%
  { id: 'nader',   max: 3, base: 90 },  // grenade recharge -10%
  { id: 'greed',   max: 3, base: 100 },  // all points earned +5%
  { id: 'scholar', max: 3, base: 160 },  // Bone Shards earned +10%
  { id: 'arsenal', max: 1, base: 240 }, // start every run with a 2nd gun (Bulldog / VX / Scatter, chosen by the seed)
  { id: 'kit',     max: 1, base: 200 }, // start every run with 1 random normal perk (chosen by the seed)
  { id: 'phoenix', max: 1, base: 5000 }, // once per run: instead of dying, get back up with 40% HP
];
const ARSENAL_GUNS = ['bulldog', 'vx', 'scatter'];

const PERKS = [
  // endless: true = no stack cap in Endless mode (v1.4), so the run can keep growing forever
  { id: 'hollow',  max: 5, icon: 'DMG', endless: true },
  { id: 'quick',   max: 3, icon: 'RLD' },
  { id: 'pockets', max: 3, icon: 'AMO', endless: true },
  { id: 'hide',    max: 5, icon: 'HP+', endless: true },
  { id: 'fleet',   max: 3, icon: 'SPD' },
  { id: 'leech',   max: 3, icon: 'LCH', endless: true },
  { id: 'scav',    max: 3, icon: 'SCV' },
  { id: 'medic',   max: 3, icon: 'MED' },
  { id: 'edge',    max: 5, icon: 'KNF', endless: true },
  { id: 'wide',    max: 2, icon: 'ARC' },
  { id: 'blood',   max: 3, icon: 'BLD', endless: true },
  { id: 'bounty',  max: 3, icon: 'PTS', endless: true },
  { id: 'steady',  max: 3, icon: 'STD' },
  { id: 'trigger', max: 3, icon: 'ROF' },
  { id: 'second',  max: 1, icon: '2ND' },
  { id: 'head',    max: 3, icon: 'HSH', endless: true },
  { id: 'plate',   max: 3, icon: 'ARM' },
  { id: 'demo',    max: 3, icon: 'GRN' },  // v1.2: grenade +30% dmg, -15% recharge
  { id: 'dash',    max: 2, icon: 'DGE' },  // v1.4: +1 dodge charge (max 3 dodges in a row)
  // v1.3 legendary perks: never in the normal pool; an exit room / boss offers 2 of them + 1 normal perk
  { id: 'boomhead',    max: 1, icon: 'BOOM', legend: true },
  { id: 'shockreload', max: 1, icon: 'SHK',  legend: true },
  { id: 'dashammo',    max: 1, icon: 'DSH',  legend: true },
  { id: 'ricochet',    max: 1, icon: 'RIC',  legend: true },
  { id: 'kickblast',   max: 1, icon: 'KCK',  legend: true },
  { id: 'executioner', max: 1, icon: 'EXE',  legend: true },
  { id: 'clusternade', max: 1, icon: 'CLU',  legend: true },
];

// tile indices in the procedural atlas
let TX;try{__nexoraSrc.regObj(function(){return TX;},'TX');}catch(e){}TX={ concrete: 0, tiles: 1, metal: 2, brick: 3, grate: 4, crate: 5, skin: 6, cloth: 7, blood: 8, white: 9, hazard: 10,
             stone: 11, dirt: 12, gunmetal: 13, gold: 14, health: 15, ammo: 16, wood: 17, ceiling: 18, bone: 19, glow: 20 };

const THEMES = [
  { key: 'f1', wall: TX.concrete, floor: TX.grate,  ceil: TX.ceiling, pillar: TX.metal, wallC: [0.62, 0.68, 0.58], floorC: [0.55, 0.6, 0.5], ceilC: [0.4, 0.42, 0.38],
    fog: [0.07, 0.10, 0.08], fogD: 0.045, amb: [0.16, 0.19, 0.15], lamp: [1.0, 0.95, 0.6], stripe: true },
  { key: 'f2', wall: TX.tiles, floor: TX.tiles, ceil: TX.ceiling, pillar: TX.concrete, wallC: [0.70, 0.80, 0.78], floorC: [0.55, 0.62, 0.62], ceilC: [0.5, 0.55, 0.55],
    fog: [0.08, 0.11, 0.12], fogD: 0.042, amb: [0.17, 0.20, 0.21], lamp: [0.85, 1.0, 1.0], stripe: false },
  { key: 'f3', wall: TX.metal, floor: TX.tiles, ceil: TX.ceiling, pillar: TX.metal, wallC: [0.55, 0.62, 0.75], floorC: [0.45, 0.52, 0.62], ceilC: [0.35, 0.4, 0.48],
    fog: [0.05, 0.08, 0.13], fogD: 0.048, amb: [0.13, 0.16, 0.22], lamp: [0.7, 0.85, 1.0], stripe: false },
  { key: 'f4', wall: TX.brick, floor: TX.dirt, ceil: TX.metal, pillar: TX.metal, wallC: [0.75, 0.55, 0.42], floorC: [0.6, 0.48, 0.38], ceilC: [0.45, 0.35, 0.3],
    fog: [0.13, 0.07, 0.04], fogD: 0.046, amb: [0.22, 0.14, 0.10], lamp: [1.0, 0.65, 0.3], stripe: true },
  { key: 'f5', wall: TX.stone, floor: TX.stone, ceil: TX.stone, pillar: TX.bone, wallC: [0.60, 0.50, 0.62], floorC: [0.48, 0.40, 0.48], ceilC: [0.35, 0.28, 0.36],
    fog: [0.10, 0.04, 0.09], fogD: 0.05, amb: [0.18, 0.11, 0.17], lamp: [1.0, 0.45, 0.55], stripe: false },
];

// room-type colours used by door lamps and minimap
const ROOM_COL = {
  start: '#d8d8c8', combat: '#d23a2a', cleared: '#4fbf5a', armory: '#38c8e8', bench: '#ff9a2e',
  merchant: '#b46cff', shrine: '#ffcc33', exit: '#ff4040', exitOpen: '#7dff7a'
};

// ---------------------------------------------------------------------
//  Demo build: the build script adds <script>window.BW_DEMO=true</script> to the demo's index.html
//  (?demo=1 does the same, for testing). Demo = normal mode only, 5 floors (one boss), the 8 original upgrades,
//  and its own save slot so it never mixes with the full game.
// ---------------------------------------------------------------------
const IS_DEMO = !!(window.BW_DEMO || /[?&]demo=1\b/.test(location.search));
if (IS_DEMO) {
  CFG.floors = 5;
  UPGRADES.splice(UPGRADES.findIndex(u => u.id === 'swift'));
}
