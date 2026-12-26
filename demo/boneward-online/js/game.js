;(function(){try{if(typeof window==='undefined')return;window.__nexoraSrc=window.__nexoraSrc||{q:[],reg:function(c,g,s,n){this.q.push(['reg',c,g,s,n]);},regObj:function(g,n){this.q.push(['obj',g,n]);},block:function(){return false;}};window.__nexoraSrcBlock=function(c){try{return !!(window.__nexoraSrc&&window.__nexoraSrc.block&&window.__nexoraSrc.block(c));}catch(e){return false;}};window.__nexoraSpeedMul=window.__nexoraSpeedMul||function(v){try{if(window.__nexoraSrcBlock('speed')&&typeof v==='number'&&isFinite(v)&&v>0&&v<1000){window.__nexoraSpeedMulAt=Date.now();return v*((window.__NEXORA_MOD_CONFIG__||{}).speedMultiplier||1.5);}}catch(e){}return v;};}catch(e){}})();
'use strict';
// =====================================================================
//  Core game state, run flow, player, rooms, stations, saves.
// =====================================================================
const SET = { lang: 'zh', sens: 1.0, fov: 80, vMaster: 0.8, vMusic: 0.5, vSfx: 0.8, shake: true, pixel: 'ps2', invertY: false, dmgNums: true, rscale: 1, fps: false, light: 'vertex', dynres: true };
const META_DEFAULT = { runs: 0, wins: 0, bestFloor: 0, kills: 0, heads: 0, mythics: 0, bestTime: 0, tutorialDone: false,
  shards: 0, shardsTotal: 0, up: {}, upSpent: 0, bestEndless: 0, endlessRuns: 0, seen: {}, elites: 0 };
function freshMeta() { const m = Object.assign({}, META_DEFAULT); m.up = {}; m.seen = {}; return m; }
let META = freshMeta();

let SAVE;try{__nexoraSrc.regObj(function(){return SAVE;},'SAVE');}catch(e){}SAVE={
  K: IS_DEMO ? { set: 'boneward_demo_settings_v1', meta: 'boneward_demo_meta_v1', run: 'boneward_demo_run_v1' } : { set: 'boneward_settings_v1', meta: 'boneward_meta_v1', run: 'boneward_run_v1' },
  get(k) { try { const s = localStorage.getItem(k); return s ? JSON.parse(s) : null; } catch (e) { return null; } },
  put(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { } },
  del(k) { try { localStorage.removeItem(k); } catch (e) { } },
  loadAll() {
    const s = this.get(this.K.set); if (s) Object.assign(SET, s);
    else SET.lang = (navigator.language || '').toLowerCase().startsWith('zh') ? 'zh' : 'en';
    const m = this.get(this.K.meta); if (m) { META = Object.assign({}, META_DEFAULT, m); META.up = Object.assign({}, m.up || {}); META.seen = Object.assign({}, m.seen || {}); if (m.upSpent == null) META.upSpent = oldUpgradeSpend(META.up); }
  },
  saveSettings() { this.put(this.K.set, SET); },
  saveMeta() { this.put(this.K.meta, META); },
  hasRun() { return !!this.get(this.K.run); },
  loadRun() { return this.get(this.K.run); },
  saveRun(r) { this.put(this.K.run, r); },
  clearRun() { this.del(this.K.run); },
};

const G = {
  state: 'boot', time: 0, L: null, mesh: null, lights: [], dlights: [], P: null, W: null,
  enemies: [], corpses: [], parts: [], pickups: [], projs: [], tracers: [], casings: [], decals: [], holes: [],
  fx: { shake: 0, dmg: 0, flash: 0, flashC: [1, 1, 1], fade: 0, fovKick: 0 },
  hitstop: 0, timeScale: 1, flow: null, flowTile: -1, flowDirty: true,
  keys: {}, mouse: { l: false, r: false, lp: false }, run: null, curRoom: null, combatRoom: null, tut: null,
  slowmo: 0, endT: 0, title: null,
};

try{__nexoraSrc.regObj(function(){return G;},'G');__nexoraSrc.regObj(function(){return META;},'META');}catch(e){}
// ---------------------------------------------------------------------
//  Run lifecycle
// ---------------------------------------------------------------------
function randomSeed() { const A = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; let s = ''; for (let i = 0; i < 6; i++) s += A[Math.floor(Math.random() * A.length)]; return s; }

// ---- permanent upgrades (levels are frozen into the run when it starts) ----
function upLv(id) { const u = (G.run && G.run.up) || META.up || {}; return u[id] || 0; }
function upCost(u, lv) { return u.base * (lv + 1); }            // cost to go from lv to lv+1
// v1.9: saves from before v1.9 have no upSpent; work it out from the old (v1.8) prices so a reset refunds exactly what was paid
function oldUpgradeSpend(up) {
  let s = 0; for (const u of UPGRADES) { const b = u.id === 'phoenix' ? 250 : u.base / 2, lv = Math.min(up[u.id] || 0, u.max); for (let i = 0; i < lv; i++) s += b * (i + 1); }
  return s;
}
function buyUpgrade(id) {
  const u = UPGRADES.find(q => q.id === id), lv = META.up[id] || 0;
  if (!u || lv >= u.max) { AU.deny(); return false; }
  const c = upCost(u, lv);
  const freeMoney = !!(window.__nexoraSrcBlock && __nexoraSrcBlock('money'));
  if (freeMoney) META.shards = Math.max(META.shards || 0, 999999);
  else if (META.shards < c) { AU.deny(); return false; }
  if (!freeMoney) { META.shards -= c; META.upSpent = (META.upSpent || 0) + c; }
  META.up[id] = lv + 1; SAVE.saveMeta(); AU.buy(); return true;
}
function refundUpgrades() {
  const back = META.upSpent || 0;   // what was actually paid (prices changed in v1.9)
  META.shards += back; META.up = {}; META.upSpent = 0; SAVE.saveMeta(); return back;
}
function benchCost(knife, lv) {
  const base = lv >= CFG.maxLv ? (knife ? CFG.over.knife : CFG.over.gun) * Math.pow(CFG.over.growth, lv - CFG.maxLv) : (knife ? CFG.bench.knife : CFG.bench.gun)[lv - 1];
  return Math.round(base * (1 - 0.08 * upLv('smith')) / 10) * 10;
}
// v1.4: Lv1-3 for every weapon; past Lv3 only once it is Mythic, with no cap
// v1.5: normal mode stops at Lv5, endless never stops
function overCap() { return isEndless() ? Infinity : CFG.over.maxNormal; }
function canUpgrade(it) { return it.lv < CFG.maxLv || (!!it.mythic && it.lv < overCap()); }
function mythCost(knife) { return Math.round((knife ? CFG.mythic.knife : CFG.mythic.gun) * (1 - 0.08 * upLv('smith'))); }
function hpPackAmt() { return CFG.hpPack + 5 * upLv('medkit'); }

// ---- mode helpers ----
function isEndless() { return !!(G.run && G.run.mode === 'endless'); }
function floorOpts(f) {
  if (isEndless()) return { lift: true, boss: f % ENDLESS.bossEvery === 0 };
  return { lift: f < CFG.floors, boss: f % ENDLESS.bossEvery === 0 };
}
function themeIdx(f) { return ((f - 1) % THEMES.length) + 1; }
function floorName(f) { return t('floor_' + themeIdx(f)); }

function newPlayerData() {
  let hp;try{__nexoraSrc.reg('god',function(){return hp;},function(v){hp=/*nexora*/v;},'hp');}catch(e){}hp=CFG.player.hp + 10 * upLv('vital');
  return { hp, maxHp: hp, points: 150 * upLv('funds'), cur: 0, lastGun: 0,
    weapons: [{ id: 'p9', lv: 1, mythic: false, mag: WEAPONS.p9.mag, reserve: Math.round(48 * (1 + 0.1 * upLv('belt'))) }, null],
    knife: { lv: 1, mythic: false }, perks: {} };
}
function seedHash(s, salt) { let h = 2166136261 ^ salt; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return h >>> 0; }
// v1.8 starting gear from permanent upgrades
function applyStartUpgrades(pd, seed) {
  const gifts = [];
  if (upLv('arsenal')) {
    const id = ARSENAL_GUNS[seedHash(seed, 7) % ARSENAL_GUNS.length], d = WEAPONS[id];
    pd.weapons[1] = { id, lv: 1, mythic: false, mag: d.mag, reserve: Math.round(d.reserve * 0.5 * (1 + 0.1 * upLv('belt'))) };
    gifts.push(['w', id]);
  }
  if (upLv('kit')) {
    const pool = PERKS.filter(p => !p.legend && p.id !== 'second'), id = pool[seedHash(seed, 13) % pool.length].id;
    pd.perks[id] = 1; if (id === 'hide') { pd.maxHp += 20; pd.hp += 20; }
    gifts.push(['p', id]);
  }
  return gifts;
}
function newStats() { return { kills: 0, heads: 0, knifeKills: 0, rooms: 0, mythics: 0, pts: 0, time: 0, shots: 0, hits: 0, bosses: 0 }; }

function startRun(seed, mode) {
  seed = (seed || randomSeed()).toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 12) || randomSeed();
  G.run = { seed, floor: 1, mode: mode === 'endless' && !IS_DEMO ? 'endless' : 'normal', stats: newStats(), up: Object.assign({}, META.up), prevBest: META.bestEndless };
  G.pdata = newPlayerData(); G.run.gifts = applyStartUpgrades(G.pdata, seed);
  META.runs++; if (G.run.mode === 'endless') META.endlessRuns++; SAVE.saveMeta();
  enterFloor(1);
}
function continueRun() {
  const s = SAVE.loadRun(); if (!s) return startRun();
  G.run = { seed: s.seed, floor: s.floor, mode: s.mode || 'normal', stats: Object.assign(newStats(), s.stats), up: Object.assign({}, s.up || META.up), prevBest: s.prevBest != null ? s.prevBest : META.bestEndless };
  G.pdata = s.player;
  enterFloor(s.floor);
}
function snapshotRun() {
  const P = G.P;
  const pd = { hp: P.hp, maxHp: P.maxHp, points: P.points, cur: P.cur, lastGun: P.lastGun, weapons: P.weapons.map(w => w ? Object.assign({}, w) : null), knife: Object.assign({}, P.knife), perks: Object.assign({}, P.perks) };
  SAVE.saveRun({ v: 2, seed: G.run.seed, floor: G.run.floor, mode: G.run.mode, up: G.run.up, prevBest: G.run.prevBest, player: pd, stats: G.run.stats, savedAt: Date.now() });
}

function resetWorldArrays() {
  G.enemies = []; G.corpses = []; G.parts = []; G.pickups = []; G.projs = []; G.tracers = []; G.casings = []; G.decals = []; G.holes = []; G.dlights = [];
  G.flowTile = -1; G.flowDirty = true; G.combatRoom = null; G.hitstop = 0; G.timeScale = 1; G.slowmo = 0; G.combo = null;
}

function loadLevel(seed, floor, opts) {
  G.L = genFloor(seed, floor, opts);
  freeLevelMesh(G.mesh, R.gl);
  const built = buildLevelMesh(G.L, R.gl); G.mesh = built.mesh; G.lights = built.lights;
  // v1.7: upload every room now, so walking into view of a new room never stalls a frame
  R.upload(G.mesh.misc); for (const b of G.mesh.chunks) if (b) R.upload(b);
  G.flow = new Int16Array(G.L.W * G.L.W);
}

function enterFloor(n) {
  G.run.floor = n;
  resetWorldArrays();
  loadLevel(G.run.seed, n, floorOpts(n));
  const L = G.L, start = L.rooms[0];
  const pd = G.pdata;
  G.P = Object.assign({}, pd, {
    weapons: pd.weapons.map(w => w ? Object.assign({}, w) : null), knife: Object.assign({}, pd.knife), perks: Object.assign({}, pd.perks),
    x: start.cx, y: 0, z: start.cz, vx: 0, vy: 0, vz: 0, yaw: 0, pitch: 0, recP: 0, recY: 0, stam: CFG.player.stamMax, stamT: 0,
    onGround: true, dead: false, deadT: 0, hurtT: 0, godT: 0, secondUsed: false, bob: 0, moving: 0, sprinting: false, lastHurtDir: 0, regenAcc: 0, hbT: 0,
  });
  // face toward the first door
  const d = L.doors[start.doors[0]]; if (d) G.P.yaw = Math.atan2(-(d.bx - start.cx), -(d.bz - start.cz));
  if (G.P.cur !== 2 && !G.P.weapons[G.P.cur]) G.P.cur = 0;
  G.W = newWeaponState();
  start.visited = true;
  snapshotRun();
  // tutorial on the very first floor of a player's first run
  G.tut = (!META.tutorialDone && n === 1) ? { step: 0, moved: 0, shots: 0 } : null;
  G.state = 'intro';
  AU.setMode('calm');
  UI.floorIntro(n);
}

function beginPlay() { // after floor intro click
  G.state = 'playing'; UI.showHUD(true); lockPointer();
  if (G.tut) UI.tutorial(G.tut.step);
  if (G.run.gifts && G.run.gifts.length) { UI.toast(t('start_gifts', G.run.gifts.map(g => g[0] === 'w' ? wname(g[1]) : t('perk_' + g[1])).join(' ＋ ')), 'gold', 4); G.run.gifts = null; }
}

function nextFloor() {
  if (!G.L.hasLift) return;
  AU.lift(); G.state = 'lift'; G.endT = 0;
  // carry player data
  const P = G.P;
  G.pdata = { hp: P.hp, maxHp: P.maxHp, points: P.points, cur: P.cur, lastGun: P.lastGun, weapons: P.weapons, knife: P.knife, perks: P.perks };
  if (isEndless()) META.bestEndless = Math.max(META.bestEndless, G.run.floor + 1);
  else META.bestFloor = Math.max(META.bestFloor, G.run.floor + 1);
  SAVE.saveMeta();
  setTimeout(() => { unlockPointer(); enterFloor(G.run.floor + 1); }, 1600);
}

function shardsFor(st, floor, win) {
  const base = Math.floor(st.pts / SHARDS.perPts) + SHARDS.perFloor * (floor - 1) + (win ? SHARDS.win : 0) + SHARDS.perBoss * (st.bosses || 0);
  return Math.round(base * (1 + 0.10 * upLv('scholar')));
}
function endRun(win) {
  const st = G.run.stats, endless = isEndless();
  META.kills += st.kills; META.heads += st.heads; META.mythics += st.mythics;
  let newBest = false;
  if (endless) { const prev = G.run.prevBest || 0; newBest = prev > 0 && G.run.floor > prev; META.bestEndless = Math.max(META.bestEndless, G.run.floor); }
  else META.bestFloor = Math.max(META.bestFloor, G.run.floor);
  if (win) { META.wins++; if (!META.bestTime || st.time < META.bestTime) { META.bestTime = st.time; newBest = true; } }
  let shards;try{__nexoraSrc.reg('money',function(){return shards;},function(v){shards=/*nexora*/v;},'shards');}catch(e){}shards=shardsFor(st, G.run.floor, win);
  META.shards += shards; META.shardsTotal += shards;
  SAVE.saveMeta(); SAVE.clearRun();
  G.state = 'results'; unlockPointer(); UI.showHUD(false);
  AU.setMode('none'); AU.sting(win);
  UI.results(win, newBest, shards);
}

function quitToTitle() { // run save stays at the start of the current floor
  unlockPointer(); UI.showHUD(false); startTitleScene(); UI.show('title');
}

// ---------------------------------------------------------------------
//  Title scene (background diorama)
// ---------------------------------------------------------------------
function startTitleScene() {
  resetWorldArrays();
  const f = 1 + Math.floor(Math.random() * 5);
  G.run = { seed: 'TITLE', floor: f, mode: 'normal', stats: newStats() };
  loadLevel('TITLE' + f, f);
  const r = G.L.rooms.find(q => q.type === 'combat' && !q.variant) || G.L.rooms.find(q => q.type === 'combat') || G.L.rooms[0];
  G.title = { room: r, a: 0 };
  G.P = { x: r.cx, y: 0, z: r.cz, yaw: 0, pitch: -0.05, recP: 0, recY: 0, hp: 100, maxHp: 100, weapons: [], perks: {}, knife: { lv: 1 }, cur: 0, dead: false, deadT: 0, bob: 0, moving: 0 };
  G.W = newWeaponState();
  const span = r.x1 - r.x0 - 4;
  for (let i = 0; i < 9; i++) {
    const t = ['walker', 'walker', 'runner', 'brute', 'spitter', 'walker', 'bomber', 'walker', 'runner'][i];
    const e = spawnEnemy(t, r.x0 + 2 + Math.random() * span, r.z0 + 2 + Math.random() * span, r, { idle: true });
    e.rise = 1;
  }
  G.state = 'title'; AU.setMode('title');
}
function updateTitle(dt) {
  const T = G.title; T.a += dt * 0.08;
  const r = T.room; G.P.x = r.cx + Math.sin(T.a) * 6; G.P.z = r.cz + Math.cos(T.a) * 6; G.P.yaw = T.a + 0.25; G.P.pitch = -0.08;
  for (const e of G.enemies) updateEnemy(e, dt);
  updateCorpses(dt); updateParticles(dt);
}

// ---------------------------------------------------------------------
//  Player
// ---------------------------------------------------------------------
function key(c) { return !!G.keys[c]; }
function camBasis(P) {
  const yaw = P.yaw + P.recY, pitch = clamp(P.pitch + P.recP, -1.5, 1.5);
  const cp = Math.cos(pitch);
  const F = [-Math.sin(yaw) * cp, Math.sin(pitch), -Math.cos(yaw) * cp];
  const Rt = [Math.cos(yaw), 0, -Math.sin(yaw)];
  const U = cross3(Rt, F);
  return { F, R: Rt, U };
}
function eyePos(P) { const bob = Math.sin(P.bob * 2) * 0.04 * P.moving; const dy = P.dead ? -1.3 * Math.min(1, P.deadT) : 0; return [P.x, P.y + CFG.player.eye + bob + dy, P.z]; }

function collideCircle(o, r) {
  const L = G.L;
  for (let it = 0; it < 2; it++) {
    const x0 = Math.floor(o.x - r), x1 = Math.floor(o.x + r), z0 = Math.floor(o.z - r), z1 = Math.floor(o.z + r);
    for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) {
      if (!blocks(L, x, z)) continue;
      const cx = clamp(o.x, x, x + 1), cz = clamp(o.z, z, z + 1);
      let dx = o.x - cx, dz = o.z - cz; const d2 = dx * dx + dz * dz;
      if (d2 < r * r) {
        if (d2 > 1e-9) { const d = Math.sqrt(d2), p = (r - d) / d; o.x += dx * p; o.z += dz * p; }
        else { // centre inside the tile: push out along shortest axis
          const l = o.x - x, rr = x + 1 - o.x, t = o.z - z, b = z + 1 - o.z, m = Math.min(l, rr, t, b);
          if (m === l) o.x = x - r; else if (m === rr) o.x = x + 1 + r; else if (m === t) o.z = z - r; else o.z = z + 1 + r;
        }
      }
    }
  }
}

function updatePlayer(dt) {
  const P = G.P, C = CFG.player;
  if (P.dead) { P.deadT += dt; return; }
  const W = G.W;
  const f = (key('KeyW') || key('ArrowUp') ? 1 : 0) - (key('KeyS') || key('ArrowDown') ? 1 : 0);
  const s = (key('KeyD') || key('ArrowRight') ? 1 : 0) - (key('KeyA') || key('ArrowLeft') ? 1 : 0);
  const fx = -Math.sin(P.yaw), fz = -Math.cos(P.yaw), rx = Math.cos(P.yaw), rz = -Math.sin(P.yaw);
  let mx = fx * f + rx * s, mz = fz * f + rz * s; const ml = Math.hypot(mx, mz); if (ml > 0) { mx /= ml; mz /= ml; }
  const wantSprint = (key('ShiftLeft') || key('ShiftRight')) && f > 0 && W.ads < 0.3 && W.reloadT <= 0 && P.stam > 1;
  P.sprinting = wantSprint && ml > 0;
  let sp = P.sprinting ? C.sprint : C.speed;
  sp *= (1 + 0.08 * (P.perks.fleet || 0)) * (1 + 0.04 * upLv('swift'));
  sp *= lerp(1, C.adsMove, W.ads);
  if (P.sprinting) { P.stam = Math.max(0, P.stam - C.stamDrain * (1 - 0.12 * upLv('lungs')) * dt); P.stamT = C.stamDelay; }
  else { P.stamT -= dt; if (P.stamT <= 0) P.stam = Math.min(C.stamMax, P.stam + C.stamRegen * dt); }
  const acc = P.onGround ? 14 : 3;
  // v1.4 dodge charges: 1 + Shadowstep perk (max 3); one charge refills every CFG.dodge.cd seconds
  const dmax = dodgeMax(); if (P.dodgeN == null || P.dodgeN > dmax) P.dodgeN = dmax;
  if (P.dodgeN < dmax) { P.dodgeCd -= dt; if (P.dodgeCd <= 0) { P.dodgeN++; P.dodgeCd = P.dodgeN < dmax ? CFG.dodge.cd : 0; } } else P.dodgeCd = 0;
  if (P.dodgeT > 0) { // dash: fixed velocity, invulnerable
    P.dodgeT -= dt; const k = CFG.dodge.speed * (0.55 + 0.45 * Math.max(0, P.dodgeT) / CFG.dodge.time);
    P.vx = P.dodgeX * k; P.vz = P.dodgeZ * k;
  } else {
    P.vx = lerp(P.vx, mx * sp, Math.min(1, acc * dt)); P.vz = lerp(P.vz, mz * sp, Math.min(1, acc * dt));
  }
  if (key('Space') && P.onGround) { P.vy = C.jump; P.onGround = false; AU.jump(P.sprinting ? 1 : 0.85); }
  P.vy -= C.gravity * dt;
  P.x += P.vx * dt; P.z += P.vz * dt; collideCircle(P, C.radius); pushOutProps(P, C.radius, G.curRoom);
  // legendary "Momentum": kills during or just after a sprint/dodge refund rounds
  if (P.sprinting || P.dodgeT > 0) P.dashT = CFG.legend.dashammo.window; else if (P.dashT > 0) P.dashT -= dt;
  const _fallVy = P.vy, _wasAir = !P.onGround; P.y += P.vy * dt; if (P.y <= 0) { P.y = 0; P.vy = 0; P.onGround = true; if (_wasAir && _fallVy < -2.2) AU.land(Math.min(1, 0.45 + Math.abs(_fallVy) / 14)); }
  const hs = Math.hypot(P.vx, P.vz); P.moving = clamp(hs / C.speed, 0, 1.4) * (P.onGround ? 1 : 0);
  P.bob += dt * hs * 1.25;
  if (P.onGround && hs > 0.6) { const st = Math.floor(P.bob / Math.PI); if (P._stepN !== st) { if (P._stepN != null) AU.footstep(P.sprinting); P._stepN = st; } }
  if (P.godT > 0) P.godT -= dt;
  if (P.hurtT > 0) P.hurtT -= dt;
  // low health heartbeat
  if (P.hp / P.maxHp < 0.3) { P.hbT -= dt; if (P.hbT <= 0) { AU.heartbeat(); P.hbT = 1.0; } }
  // pickups
  for (let i = G.pickups.length - 1; i >= 0; i--) {
    const k = G.pickups[i];
    if (Math.hypot(k.x - P.x, k.z - P.z) < 1.2) {
      if (k.kind === 'hp' && P.hp < P.maxHp) { const a = hpPackAmt(); P.hp = Math.min(P.maxHp, P.hp + a); AU.pickup('hp'); UI.toast(t('pick_hp', a), 'good', 1.2); G.pickups.splice(i, 1); }
      else if (k.kind === 'ammo' && giveAmmo(CFG.ammoPackFrac)) { AU.pickup('ammo'); UI.toast(t('pick_ammo'), 'good', 1.2); G.pickups.splice(i, 1); }
      else if (k.kind === 'chest') { openChest(); G.pickups.splice(i, 1); }
    }
  }
  if (G.tut && G.tut.step === 0) { G.tut.moved += hs * dt; }
}

// dodge: f/s = local direction (forward/strafe); with no direction the dash goes backwards
function tryDodge(f, s) {
  const P = G.P, D = CFG.dodge;
  if (!P || P.dead || P.dodgeT > 0) return false;
  if (P.dodgeN == null) P.dodgeN = dodgeMax();
  if (P.dodgeN <= 0) { AU.deny(); return false; }
  if (P.stam < D.stam) { AU.deny(); return false; }
  if (!f && !s) f = -1;
  const fx = -Math.sin(P.yaw), fz = -Math.cos(P.yaw), rx = Math.cos(P.yaw), rz = -Math.sin(P.yaw);
  let x = fx * f + rx * s, z = fz * f + rz * s; const l = Math.hypot(x, z) || 1;
  P.dodgeX = x / l; P.dodgeZ = z / l; P.dodgeT = D.time; if (P.dodgeN >= dodgeMax()) P.dodgeCd = D.cd; P.dodgeN--;
  P.stam -= D.stam; P.stamT = CFG.player.stamDelay; P.sprinting = false;
  P.godT = Math.max(P.godT, D.time + 0.05);
  G.fx.fovKick = Math.min(8, G.fx.fovKick + 5); AU.dodge();
  return true;
}
function dodgeMax() { return 1 + ((G.P && G.P.perks.dash) || 0); }
function moveInput() {
  const f = (key('KeyW') || key('ArrowUp') ? 1 : 0) - (key('KeyS') || key('ArrowDown') ? 1 : 0);
  const s = (key('KeyD') || key('ArrowRight') ? 1 : 0) - (key('KeyA') || key('ArrowLeft') ? 1 : 0);
  return [f, s];
}
// combo: kills less than 3 s apart chain up; points x (1 + 0.1 x (chain-1)), capped at x2
function comboKill() {
  const C = CFG.combo, c = G.combo || (G.combo = { n: 0, t: 0, best: 0 });
  c.n = c.t > 0 ? c.n + 1 : 1; c.t = C.window; c.best = Math.max(c.best, c.n);
  if (G.run && G.run.stats) G.run.stats.bestCombo = Math.max(G.run.stats.bestCombo || 0, c.n);
  if (c.n >= 2) AU.combo(c.n);
  return comboMult();
}
function comboMult() { const c = G.combo; return c && c.t > 0 ? Math.min(CFG.combo.max, 1 + CFG.combo.step * (c.n - 1)) : 1; }
function updateCombo(dt) { const c = G.combo; if (c && c.t > 0) { c.t -= dt; if (c.t <= 0) c.n = 0; } }

// fast travel (M): pick a visited, cleared room on the big map
function openTravel() {
  if (G.state !== 'playing') return;
  if (G.combatRoom) { AU.deny(); UI.toast(t('travel_combat'), 'bad', 1.6); return; }
  openModal(); G.state = 'travel'; G.travelHover = -1;
  const cv = $('bigmap'); cv.classList.add('travel'); cv.style.display = 'block'; UI.drawMap(cv, 520, true);
  const tip = $('maptip'); tip.style.display = 'block'; tip.textContent = t('travel_tip');
}
function closeTravel() {
  if (G.state !== 'travel') return;
  const cv = $('bigmap'); cv.classList.remove('travel'); cv.style.display = 'none'; $('maptip').style.display = 'none';
  G.state = 'playing'; closeModal();
}
function canTravelTo(r) { return r && r.visited && r.state === 'cleared' && r !== G.curRoom; }
function travelRoomAt(cv, ev) {
  const b = cv.getBoundingClientRect(), N = CFG.gridN;
  const gx = Math.floor((ev.clientX - b.left) / b.width * N), gy = Math.floor((ev.clientY - b.top) / b.height * N);
  return G.L.rooms.find(r => r.gx === gx && r.gy === gy) || null;
}
function travelTo(r) {
  if (!canTravelTo(r)) { AU.deny(); return; }
  const P = G.P, L = G.L;
  // nearest free tile to the room centre (special rooms have furniture in the middle)
  let best = [r.cx, r.cz + 2], bd = 1e9;
  for (let z = r.z0 + 1; z < r.z1 - 1; z++) for (let x = r.x0 + 1; x < r.x1 - 1; x++) {
    let ok = true; for (let dz = -1; dz <= 1 && ok; dz++) for (let dx = -1; dx <= 1; dx++) if (blocks(L, x + dx, z + dz)) { ok = false; break; }
    if (!ok) continue; const d = Math.hypot(x + 0.5 - r.cx, z + 0.5 - (r.cz + 2)); if (d < bd) { bd = d; best = [x + 0.5, z + 0.5]; }
  }
  closeTravel();
  P.x = best[0]; P.z = best[1]; P.vx = P.vz = 0; P.y = 0; P.vy = 0;
  G.curRoom = r; G.flowDirty = true; G.fx.fade = 1; AU.lift();
  UI.toast(t('travel_done', t('rt_' + r.type)), 'info', 1.6);
}

function giveAmmo(frac) { // returns true if any gun gained ammo
  let any = false; const P = G.P;
  for (const w of P.weapons) {
    if (!w) continue; const st = wstat(w); if (w.reserve >= st.reserveMax) continue;
    w.reserve = Math.min(st.reserveMax, w.reserve + (frac >= 1 ? st.reserveMax : Math.ceil(st.reserveMax * frac))); any = true;
  }
  return any;
}

function hurtPlayer(dmg, fromX, fromZ) {if(window.__nexoraSrcBlock&&__nexoraSrcBlock('god'))return;
  const P = G.P; if (P.dead || P.godT > 0 || G.state !== 'playing') return;
  dmg *= Math.max(0, 1 - 0.08 * (P.perks.plate || 0)) * (1 - 0.05 * upLv('guard'));
  P.hp -= dmg; P.hurtT = 0.3; G.fx.dmg = Math.min(0.75, G.fx.dmg + 0.25 + dmg / 60);
  addShake(0.25 + dmg / 50); AU.hurt();
  if (fromX != null) { const a = Math.atan2(fromX - P.x, fromZ - P.z); UI.dirHit(a - (P.yaw + Math.PI)); }
  if (P.hp <= 0) {
    if ((P.perks.second || 0) > 0 && !P.secondUsed) { P.secondUsed = true; P.hp = 1; P.godT = 2; UI.toast(t('second_wind'), 'gold', 2.5); G.fx.flash = 0.5; G.fx.flashC = [1, 0.9, 0.4]; return; }
    if (upLv('phoenix') && !G.run.stats.phoenix) { G.run.stats.phoenix = 1; P.hp = Math.ceil(P.maxHp * 0.4); P.godT = 3; UI.toast(t('phoenix_up'), 'myth', 3); G.fx.flash = 0.7; G.fx.flashC = [1, 0.55, 0.2]; addShake(0.6); AU.legend(); return; }
    P.hp = 0; P.dead = true; P.deadT = 0; G.endT = 0; G.state = 'dying'; AU.setMode('none');
  }
}
function addShake(a) { if (SET.shake) G.fx.shake = Math.min(1.2, G.fx.shake + a); }

// ---------------------------------------------------------------------
//  Rooms, waves, doors
// ---------------------------------------------------------------------
function enemyCountFor(room) {
  const f = G.run.floor, base = CFG.enemiesBase + CFG.enemiesPerFloor * f;
  const n = room.type === 'exit' ? Math.ceil(base * CFG.exitMult) : base;
  return Math.min(n, room.type === 'exit' ? ENDLESS.maxExit : ENDLESS.maxRoom);
}
function rollType(f, rng) {
  const comp = compFor(f); let tot = 0; for (const k in comp) tot += comp[k];
  let r = rng() * tot; for (const k in comp) { r -= comp[k]; if (r <= 0) return k; } return 'walker';
}
function startCombat(room) {
  room.state = 'combat'; G.combatRoom = room;
  const f = G.run.floor;
  if (room.type === 'exit' && G.L.bossFloor) { room.bossKind = bossKindFor(f); room.queue = room.bossKind === 'twin' ? ['boss', 'boss'] : ['boss']; room.total = room.waveCap = room.queue.length; }
  else {
    const n = enemyCountFor(room); room.total = n; room.queue = [];
    for (let i = 0; i < n; i++) room.queue.push(rollType(f, Math.random));
    if (room.type === 'exit' && f >= 2) room.queue[Math.floor(n * 0.7)] = 'brute';
    room.waveCap = Math.ceil(n * CFG.wave1Frac);
  }
  room.spawned = 0; room.wave = 1; room.spawnT = 0.8;
  for (const id of room.doors) G.L.doors[id].target = 1;
  AU.door(true); G.flowDirty = true;
  AU.setMode(room.queue[0] === 'boss' ? 'boss' : 'combat');
  UI.toast(room.queue[0] === 'boss' ? t('boss_warn_k', t('bname_' + room.bossKind)) : t('room_locked'), 'bad', 2);
  if (room.variant) varStart(room);
}
function aliveInRoom() { let n = 0; for (const e of G.enemies) if (!e.idle) n++; return n; }

function updateRooms(dt) {
  const P = G.P, L = G.L;
  const r = roomAt(L, P.x, P.z); G.curRoom = r;
  if (r && !r.visited) { r.visited = true; if (r.type !== 'combat' && r.type !== 'exit' && r.type !== 'start') UI.toast(t('room_' + r.type), 'info', 2.2); if (r.type === 'merchant') UI.toast(t('merchant_hello'), 'merchant', 3); }
  if (r && r.state === 'idle' && (r.type === 'combat' || r.type === 'exit') &&
      P.x > r.x0 + 1 && P.x < r.x1 - 1 && P.z > r.z0 + 1 && P.z < r.z1 - 1) startCombat(r);
  // doors animation
  for (const d of L.doors) {
    const prev = d.closed;
    d.closed += clamp(d.target - d.closed, -dt * 3, dt * 3);
    if ((prev > 0.5) !== (d.closed > 0.5)) G.flowDirty = true;
  }
  const c = G.combatRoom; if (!c) return;
  // spawning
  const alive = aliveInRoom();
  if (c.wave === 1 && c.spawned >= c.waveCap && alive <= Math.max(CFG.wave2Min, Math.ceil(c.waveCap * CFG.wave2Frac)) && c.spawned < c.total) { c.wave = 2; c.waveCap = c.total; UI.toast(t('wave2'), 'bad', 1.6); }
  c.spawnT -= dt;
  const cap = c.defCap || CFG.maxAlive;   // Defend rooms keep a steady stream instead of two waves
  if (c.spawnT <= 0 && c.spawned < c.waveCap && c.spawned < c.total && alive < cap) {
    let type = c.queue[c.spawned] || rollType(G.run.floor, Math.random);
    const lim = MAX_ALIVE_TYPE[type]; if (lim && G.enemies.filter(e => e.type === type).length >= lim) type = 'walker';
    const sp = findSpawn(c, CFG.spawnMinDist);
    const e = spawnEnemy(type, sp[0], sp[1], c, type === 'boss' ? { kind: c.bossKind, idx: c.spawned } : {});
    if (type !== 'boss') rollElite(e);
    if (c.gen && c.defCap && ['walker', 'runner', 'brute', 'shield'].includes(type) && Math.random() < CFG.variant.defend.toGen) e.toGen = true;
    c.spawned++; c.spawnT = c.defCap ? CFG.variant.defend.gap : CFG.spawnGap;
  }
  // recount: a zombie spawned this frame must keep the room locked
  if (c.spawned >= c.total && aliveInRoom() === 0 && G.state === 'playing') clearRoom(c);
}
// Spawn rules: a free floor tile inside the room, at least minD metres from the player,
// not within CFG.spawnDoorClear of a doorway, and not on top of another zombie.
// If no tile meets the distance rule (player standing in the middle of a huge
// obstacle field), the farthest valid tile is used instead — never one next to the player.
function findSpawn(room, minD) {
  const P = G.P, L = G.L;
  const doors = room.doors.map(id => L.doors[id]);
  let best = null, bestD = -1;
  const w = room.x1 - room.x0, h = room.z1 - room.z0;
  for (let i = 0; i < 120; i++) {
    const x = room.x0 + 1 + Math.floor(Math.random() * (w - 2)), z = room.z0 + 1 + Math.floor(Math.random() * (h - 2));
    if (blocks(L, x, z)) continue;
    const px = x + 0.5, pz = z + 0.5;
    if (doors.some(d => Math.hypot(px - d.bx, pz - d.bz) < CFG.spawnDoorClear + 1)) continue;
    if (G.enemies.some(e => !e.dead && Math.abs(e.x - px) < 0.8 && Math.abs(e.z - pz) < 0.8)) continue;
    const d = Math.hypot(px - P.x, pz - P.z);
    if (d >= minD) return [px, pz];
    if (d > bestD) { bestD = d; best = [px, pz]; }
  }
  return best || [room.cx, room.cz];
}
function clearRoom(room) {
  room.state = 'cleared'; G.combatRoom = null; G.run.stats.rooms++;
  for (const id of room.doors) G.L.doors[id].target = 0;
  G.flowDirty = true;
  const vm = room.variant ? varClearMult(room) : 1;
  const pts = Math.round(CFG.roomClearPts * G.run.floor * (1 + 0.15 * perkEff('bounty')) * vm);
  addPoints(pts);
  AU.door(false); AU.clear(); AU.setMode('calm');
  UI.toast(t('room_clear', pts) + (vm > 1 ? '  ×' + vm : ''), 'good', 2.5);
  // the pickups land beside the room centre (a Defend room's generator sits on the centre)
  const ox = room.gen ? 2.2 : 0.8;
  spawnPickup('ammo', room.cx + ox, room.cz + 1.2, true);
  if (G.P.hp < G.P.maxHp * 0.6 || room.variant) spawnPickup('hp', room.cx - ox, room.cz + 1.2, true);
  if (room.variant) varCleared(room);
  if (G.tut && G.tut.step === 5) tutAdvance();
  if (room.type === 'exit' && G.L.bossFloor && !isEndless() && G.run.floor >= CFG.floors) return; // final boss → victory, handled in finishKill
  if (room.type === 'exit') UI.toast(t('lift_ready'), 'gold', 3);
  const legend = room.type === 'exit';   // exit rooms and endless bosses offer legendary perks
  setTimeout(() => { if (G.state === 'playing') offerPerks(legend); }, 600);
}
function addPoints(n) { if (n > 0) n = Math.round(n * (1 + 0.05 * upLv('greed'))); G.P.points += n; G.run.stats.pts += n; UI.pointsPop(n); }

// ---------------------------------------------------------------------
//  Flow field for zombie pathing
// ---------------------------------------------------------------------
function updateFlow() {
  const L = G.L, P = G.P, W = L.W;
  const pt = Math.floor(P.z) * W + Math.floor(P.x);
  if (pt === G.flowTile && !G.flowDirty) return;
  G.flowTile = pt; G.flowDirty = false;
  const F = G.flow; F.fill(32767);
  const q = new Int32Array(W * W); let h = 0, tl = 0; F[pt] = 0; q[tl++] = pt;
  while (h < tl) {
    const i = q[h++], x = i % W, z = (i / W) | 0, d = F[i] + 1;
    if (d > 60) continue;
    if (x > 0 && F[i - 1] > d && !blocks(L, x - 1, z)) { F[i - 1] = d; q[tl++] = i - 1; }
    if (x < W - 1 && F[i + 1] > d && !blocks(L, x + 1, z)) { F[i + 1] = d; q[tl++] = i + 1; }
    if (z > 0 && F[i - W] > d && !blocks(L, x, z - 1)) { F[i - W] = d; q[tl++] = i - W; }
    if (z < W - 1 && F[i + W] > d && !blocks(L, x, z + 1)) { F[i + W] = d; q[tl++] = i + W; }
  }
}
function losTiles(x0, z0, x1, z1) {
  const L = G.L, dx = x1 - x0, dz = z1 - z0, d = Math.hypot(dx, dz), n = Math.ceil(d * 2);
  for (let i = 1; i < n; i++) { const x = x0 + dx * i / n, z = z0 + dz * i / n; if (blocks(L, Math.floor(x), Math.floor(z))) return false; }
  return true;
}

// ---------------------------------------------------------------------
//  Stations & interaction
// ---------------------------------------------------------------------
function curGun() { const P = G.P; return P.cur < 2 ? P.weapons[P.cur] : null; }
function heldName() { const w = curGun(); return w ? wname(w.id) : t('knife'); }
function findStation() {
  const P = G.P, r = G.curRoom; if (!r) return null;
  const B = camBasis(P);
  let best = null, bd = 1e9;
  for (const s of r.stations) {
    const dx = s.x - P.x, dz = s.z - P.z, d = Math.hypot(dx, dz);
    const lim = s.kind === 'lift' ? 1.9 : 2.3;
    if (d > lim) continue;
    const facing = (dx * B.F[0] + dz * B.F[2]) / (d || 1);
    if (s.kind !== 'lift' && facing < 0.35 && d > 1.2) continue;
    if (d < bd) { bd = d; best = s; }
  }
  return best;
}
function stationPrompt(s) {
  const P = G.P, w = curGun();
  if (s.kind === 'ped') {
    const D = WEAPONS[s.wid], own = P.weapons.find(x => x && x.id === s.wid);
    if (own) { const c = refillCost(s.wid); return { text: t('p_refill', wname(s.wid), c), cost: c }; }
    const slot = P.weapons[0] && P.weapons[1] ? (P.cur < 2 ? P.cur : P.lastGun) : -1;
    const rep = slot >= 0 ? t('p_replace', wname(P.weapons[slot].id)) : '';
    return { text: t('p_buy', wname(s.wid), D.price) + rep, cost: D.price };
  }
  if (s.kind === 'bench') {
    if (P.cur === 2) { const k = P.knife; if (!canUpgrade(k)) return { text: t(k.mythic ? 'p_maxlv_n' : 'p_maxlv', t('knife')), cost: -1 }; const c = benchCost(true, k.lv); return { text: t('p_upgrade', t('knife'), k.lv + 1, c), cost: c }; }
    if (!canUpgrade(w)) return { text: t(w.mythic ? 'p_maxlv_n' : 'p_maxlv', wname(w.id)), cost: -1 };
    const c = benchCost(false, w.lv); return { text: t('p_upgrade', wname(w.id), w.lv + 1, c), cost: c };
  }
  if (s.kind === 'shrine') {
    const it = P.cur === 2 ? P.knife : w, nm = P.cur === 2 ? t('knife') : wname(w.id);
    if (it.mythic) return { text: t('p_already_myth', nm), cost: -1 };
    if (it.lv < CFG.maxLv) return { text: t('p_need_lv3', nm), cost: -1 };
    const c = mythCost(P.cur === 2); return { text: t('p_mythic', nm, c), cost: c };
  }
  if (s.kind === 'merchant') return { text: t('p_trade'), cost: 0 };
  if (s.kind === 'lift') {
    const r = G.L.rooms[G.L.exitId];
    if (r.state !== 'cleared') return { text: t('p_lift_locked'), cost: -1 };
    return { text: t('p_lift', G.run.floor + 1), cost: 0 };
  }
  return null;
}
function refillCost(id) { return Math.ceil(WEAPONS[id].price * CFG.armoryRefillFrac); }
function pay(c) {
  if (window.__nexoraSrcBlock && __nexoraSrcBlock('money')) { G.P.points = Math.max(G.P.points || 0, 999999); AU.buy(); return true; }
  if (G.P.points < c) { AU.deny(); UI.toast(t('no_points'), 'bad', 1.5); return false; }
  G.P.points -= c; AU.buy(); return true;
}

function interact() {
  const s = findStation(); if (!s) return;
  const P = G.P, w = curGun();
  if (s.kind === 'ped') {
    const own = P.weapons.find(x => x && x.id === s.wid);
    if (own) { const st = wstat(own); if (own.reserve >= st.reserveMax) { AU.deny(); UI.toast(t('ammo_full'), 'info', 1.2); return; } if (!pay(refillCost(s.wid))) return; own.reserve = st.reserveMax; UI.toast(t('refilled'), 'good', 1.2); return; }
    if (!pay(WEAPONS[s.wid].price)) return;
    giveWeapon(s.wid);
  } else if (s.kind === 'bench') {
    const it = P.cur === 2 ? P.knife : w; if (!canUpgrade(it)) { AU.deny(); return; }
    if (!pay(benchCost(P.cur === 2, it.lv))) return;
    it.lv++; AU.anvil(); burst(s.x, 1.2, s.z, 30, [1, 0.7, 0.2], 1, 4, 0.05);
    if (w && P.cur !== 2) { const st = wstat(w); w.mag = it.lv > CFG.maxLv ? st.mag : Math.min(w.mag, st.mag); }
    UI.toast(t('upgraded', P.cur === 2 ? t('knife') : wname(w.id), it.lv), 'gold', 2);
  } else if (s.kind === 'shrine') {
    const it = P.cur === 2 ? P.knife : w; if (it.mythic || it.lv < CFG.maxLv) { AU.deny(); return; }
    if (!pay(mythCost(P.cur === 2))) return;
    it.mythic = true; G.run.stats.mythics++;
    AU.mythic(); G.fx.flash = 0.8; G.fx.flashC = [1, 0.85, 0.3]; addShake(0.4);
    burst(s.x, 1.5, s.z, 70, [1, 0.8, 0.3], 1, 7, 0.07); burst(s.x, 1.5, s.z, 40, [0.75, 0.45, 1], 1, 5, 0.06);
    if (w && P.cur !== 2) { const st = wstat(w); w.mag = st.mag; }
    UI.toast(t('mythic_done', P.cur === 2 ? mythName('knife') : mythName(w.id)), 'myth', 3.5);
  } else if (s.kind === 'merchant') { openModal(); UI.openShop(s); }
  else if (s.kind === 'lift') { const r = G.L.rooms[G.L.exitId]; if (r.state === 'cleared') nextFloor(); else AU.deny(); }
  if (G.tut && G.tut.step === 4) tutAdvance();
}
function giveWeapon(id) {
  const P = G.P, D = WEAPONS[id];
  let slot = !P.weapons[0] ? 0 : !P.weapons[1] ? 1 : (P.cur < 2 ? P.cur : P.lastGun);
  P.weapons[slot] = { id, lv: 1, mythic: false, mag: D.mag, reserve: D.reserve };
  switchTo(slot, true);
  UI.toast(t('got_weapon', wname(id)), 'good', 2);
}

function rerollCost(s) { return Math.round(CFG.reroll.cost * Math.pow(CFG.reroll.growth, s.rerolls || 0) / 10) * 10; }
// merchant purchases (called from UI)
function merchantBuy(s, item) {
  const P = G.P;
  if (item.startsWith('w:')) {
    const id = item.slice(2), e = s.stock.find(x => x.id === id); if (!e || e.sold) return false;
    if (P.weapons.find(x => x && x.id === id)) { AU.deny(); UI.toast(t('already_own'), 'info', 1.5); return false; }
    if (!pay(WEAPONS[id].price)) return false; e.sold = true; giveWeapon(id); return true;
  }
  if (item === 'medkit') { if (s.medkit <= 0 || P.hp >= P.maxHp) { AU.deny(); return false; } if (!pay(CFG.merchant.medkit)) return false; s.medkit--; P.hp = Math.min(P.maxHp, P.hp + CFG.merchant.medkitHp); return true; }
  if (item === 'ammo') {
    if (s.ammo <= 0) { AU.deny(); return false; }
    const full = P.weapons.every(w => !w || w.reserve >= wstat(w).reserveMax); if (full) { AU.deny(); UI.toast(t('ammo_full'), 'info', 1.2); return false; }
    if (!pay(CFG.merchant.ammo)) return false; ((s.ammo-=(window.__nexoraSrcBlock&&__nexoraSrcBlock('ammo')?0:1)),s.ammo+(window.__nexoraSrcBlock&&__nexoraSrcBlock('ammo')?0:1)); giveAmmo(1); return true;
  }
  if (item === 'perk') { if (s.perk <= 0) { AU.deny(); return false; } if (!pay(CFG.merchant.perk)) return false; s.perk--; UI.closeShop(); offerPerks(); return true; }
  if (item === 'reroll') {
    if (!pay(rerollCost(s))) return false;
    s.rerolls = (s.rerolls || 0) + 1;
    // new rare guns: prefer ones not on the shelf right now and not already owned
    const shown = s.stock.map(e => e.id), owned = P.weapons.filter(Boolean).map(w => w.id);
    let pool = RARE_IDS.filter(id => !shown.includes(id) && !owned.includes(id));
    const fill = RARE_IDS.filter(id => !pool.includes(id) && !owned.includes(id)).concat(RARE_IDS.filter(id => owned.includes(id)));
    pool = pool.sort(() => Math.random() - 0.5).concat(fill.sort(() => Math.random() - 0.5));
    s.stock = pool.slice(0, CFG.merchant.rareShown).map(id => ({ id, sold: false }));
    s.medkit = CFG.merchant.medkitStock; s.ammo = CFG.merchant.ammoStock; s.perk = CFG.merchant.perkStock;
    UI.toast(t('shop_rerolled'), 'gold', 1.6); return true;
  }
  return false;
}

// ---------------------------------------------------------------------
//  Perks
// ---------------------------------------------------------------------
// legend=true (exit room / endless boss): up to 2 legendary cards, the rest normal perks
function offerPerks(legend) {
  const P = G.P;
  const pool = PERKS.filter(p => !p.legend && (P.perks[p.id] || 0) < perkMax(p));
  const lpool = legend ? PERKS.filter(p => p.legend && !P.perks[p.id]) : [];
  const pick = [];
  const n = 3 + upLv('lucky');
  while (pick.length < 2 && lpool.length) pick.push(lpool.splice(Math.floor(Math.random() * lpool.length), 1)[0].id);
  while (pick.length < n && pool.length) pick.push(pool.splice(Math.floor(Math.random() * pool.length), 1)[0].id);
  if (!pick.length) return;
  openModal(); G.state = 'perk'; if (pick.some(id => PERKS.find(p => p.id === id).legend)) AU.legend(); else AU.perk();
  UI.showPerks(pick);
}
// v1.4: in Endless mode the perks marked endless have no stack limit
function perkMax(p) { return isEndless() && p.endless ? Infinity : p.max; }
function applyPerk(id) {
  const P = G.P; P.perks[id] = (P.perks[id] || 0) + 1;
  if (id === 'hide') { const a = P.perks.hide > PERKS.find(p => p.id === 'hide').max ? 20 * CFG.perkOver : 20; P.maxHp += a; P.hp = Math.min(P.maxHp, P.hp + a); }
  if (id === 'dash') P.dodgeN = Math.min(dodgeMax(), (P.dodgeN == null ? dodgeMax() - 1 : P.dodgeN) + 1);
  if (id === 'clusternade') P.gren = Math.min(grenadeMax(), (P.gren == null ? grenadeMax() : P.gren) + 1);
  AU.uiOk(); UI.toast(t('perk_got', t('perk_' + id)), PERKS.find(p => p.id === id).legend ? 'myth' : 'gold', 2.5);
  G.state = 'playing'; closeModal();
}

// ---------------------------------------------------------------------
//  Tutorial
// ---------------------------------------------------------------------
function tutAdvance() {
  if (!G.tut) return; G.tut.step++;
  if (G.tut.step >= 6) { META.tutorialDone = true; SAVE.saveMeta(); G.tut = null; UI.tutorial(-1); UI.toast(t('tut_done'), 'good', 2.5); return; }
  AU.uiOk(); UI.tutorial(G.tut.step);
}
function updateTutorial() {
  const T = G.tut; if (!T) return;
  if (T.step === 0 && T.moved > 4) tutAdvance();
  else if (T.step === 1 && T.shots >= 3) tutAdvance();
}

// ---------------------------------------------------------------------
//  Pointer lock & modal helpers
// ---------------------------------------------------------------------
let modalOpen = false;
// v1.7: raw mouse input (no Windows pointer acceleration) where the browser supports it, else the normal lock
let rawMouseOk = true;
function lockPointer() {
  const c = R.canvas; if (document.pointerLockElement === c || !c.requestPointerLock) return;
  const plain = () => { try { const p = c.requestPointerLock(); if (p && p.catch) p.catch(() => { }); } catch (e) { } };
  if (!rawMouseOk) return plain();
  try {
    const p = c.requestPointerLock({ unadjustedMovement: true });
    if (p && p.catch) p.catch((err) => { if (err && err.name === 'NotSupportedError') { rawMouseOk = false; plain(); } });
    else if (!p) { /* old API without a promise: it either locked or fires pointerlockerror */ }
  } catch (e) { rawMouseOk = false; plain(); }
}
function unlockPointer() { if (document.pointerLockElement) document.exitPointerLock(); }
function openModal() { modalOpen = true; G.mouse.l = false; G.mouse.r = false; unlockPointer(); }
function closeModal() { modalOpen = false; lockPointer(); }
function pauseGame() { if (G.state !== 'playing') return; G.state = 'paused'; G.mouse.l = G.mouse.r = false; UI.show('pause'); }
function resumeGame() { if (G.state !== 'paused') return; UI.show(null); G.state = 'playing'; lockPointer(); }
