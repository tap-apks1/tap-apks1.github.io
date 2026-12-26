'use strict';
// =====================================================================
//  v1.6 bosses. Three bosses take turns on every 5th floor:
//  floor 5 Brood Mother, floor 10 Twin Kings, floor 15 Blastborn, then repeat (endless).
//  Every boss is an enemy of type 'boss' with e.boss = kind and its own copy of the def.
// =====================================================================
const BOSSES = {
  // summons a wave of zombies; cannot be hurt while any of them lives. Wave cleared -> open for 8 s -> next wave
  brood: { hp: 6000, pts: 1400, scale: 2.3, speed: 1.6, volley: null, waveBase: 5, wavePerCycle: 1, waveMax: 10, open: 8, wind: 1.2,
           col: { skin: [0.42, 0.30, 0.46], shirt: [0.30, 0.12, 0.34], pants: [0.20, 0.10, 0.22], eye: [0.9, 0.3, 1] } },
  // two bosses; one knocked down revives with half health unless the other falls within 3 s
  twin:  { hp: 4200, pts: 900, scale: 2.0, speed: 2.0, volley: { n: 3, dmg: 12, cd: 7, speed: 14 }, dmgK: 0.75, down: 3, revive: 0.5,
           cols: [{ skin: [0.55, 0.22, 0.20], shirt: [0.40, 0.08, 0.06], pants: [0.22, 0.08, 0.06], eye: [1, 0.3, 0.1] },
                  { skin: [0.22, 0.32, 0.55], shirt: [0.08, 0.14, 0.40], pants: [0.06, 0.10, 0.22], eye: [0.3, 0.7, 1] }] },
  // only explosions hurt it; keeps calling bombers (2 every 5 s, at most 6 alive). Grenades recharge twice as fast
  blast: { hp: 3000, pts: 1400, scale: 2.5, speed: 1.45, volley: { n: 5, dmg: 15, cd: 8, speed: 14 }, every: 5, per: 2, maxBombers: 6, grenK: 2, hostileK: 0.5,
           col: { skin: [0.38, 0.36, 0.34], shirt: [0.30, 0.22, 0.16], pants: [0.24, 0.22, 0.20], eye: [1, 0.55, 0.1] } },
};
const BOSS_ORDER = ['brood', 'twin', 'blast'];
function bossKindFor(f) { return BOSS_ORDER[(Math.max(1, Math.floor(f / ENDLESS.bossEvery)) - 1) % BOSS_ORDER.length]; }
function bossList() { return G.enemies.filter(e => e.type === 'boss' && !e.dead); }

function setupBoss(e, kind, idx) {
  const B = BOSSES[kind], base = ENEMIES.boss, k = e.maxHp / base.hp;   // k = floor multiplier from spawnEnemy
  e.boss = kind; e.bidx = idx || 0;
  const col = kind === 'twin' ? B.cols[e.bidx % 2] : B.col;
  e.def = Object.assign({}, base, { pts: B.pts, speed: B.speed, scale: B.scale, col, volley: B.volley || base.volley, summon: [] });
  e.scale = B.scale; e.hp = e.maxHp = B.hp * k;
  if (B.dmgK) e.dmgMult *= B.dmgK;
  e.volleyCd = B.volley ? B.volley.cd * (0.6 + 0.3 * e.bidx) : 1e9;
  if (kind === 'brood') { e.waveT = 2.5; e.openT = 0; e.minions = 0; }
  if (kind === 'blast') e.callT = 2;
  if (kind === 'twin' && e.bidx === 1) {
    const o = G.enemies.find(q => q !== e && q.boss === 'twin' && !q.dead);
    if (o) { o.partner = e; e.partner = o; }
  }
  if (e.bidx === 0) UI.toast(t('bintro_' + kind), 'bad', 4);
}

// per-frame boss logic (called from updateEnemy for type 'boss'); returns nothing
function bossTick(e, dt) {
  const B = BOSSES[e.boss]; if (!B) return;
  if (e.boss === 'brood') {
    let n = 0; for (const m of G.enemies) if (m.broodOf === e && !m.dead) n++;
    e.minions = n;
    if (n > 0) { e.openT = 0; if (Math.random() < dt * 3) { const m = G.enemies.find(q => q.broodOf === e && !q.dead && targetable(q)); if (m) lightning([e.x, e.J[J.NECK * 3 + 1], e.z], [m.x, m.J[J.NECK * 3 + 1], m.z]); } return; }
    if (e.waveT > 0) { e.waveT -= dt; if (e.waveT <= 0) broodWave(e); return; }
    if (e.openT <= 0) { e.openT = B.open; AU.shieldHit(); UI.toast(t('brood_open', B.open), 'gold', 2); }
    e.openT -= dt; if (e.openT <= 0) { e.waveT = B.wind; AU.bossRoar(); addShake(0.4); }
  } else if (e.boss === 'blast') {
    e.callT -= dt;
    if (e.callT <= 0) {
      e.callT = B.every;
      const alive = G.enemies.filter(q => q.type === 'bomber' && !q.dead).length;
      for (let i = 0; i < Math.min(B.per, B.maxBombers - alive); i++) { const sp = findSpawn(e.room, 6); spawnEnemy('bomber', sp[0], sp[1], e.room, {}); }
      AU.bossRoar();
    }
  }
}
function broodWave(e) {
  const B = BOSSES.brood, f = G.run.floor, cyc = Math.max(1, Math.floor(f / ENDLESS.bossEvery));
  const n = Math.min(B.waveMax, B.waveBase + B.wavePerCycle * (cyc - 1));
  for (let i = 0; i < n; i++) {
    let type = rollType(f, Math.random); const lim = MAX_ALIVE_TYPE[type];
    if (type === 'brute' || (lim && G.enemies.filter(q => q.type === type && !q.dead).length >= lim)) type = 'walker';
    const sp = findSpawn(e.room, 7), m = spawnEnemy(type, sp[0], sp[1], e.room, {}); m.broodOf = e;
  }
  e.minions = n; AU.bossRoar(); addShake(0.6); UI.toast(t('brood_wave', n), 'bad', 2);
}
function bossInvuln(e) {
  if (e.boss === 'brood') return e.minions > 0 || e.waveT > 0;
  if (e.boss === 'twin') return e.downT > 0;
  return false;
}
// damage filter: returns the damage the boss actually takes
function bossFilter(e, dmg, o) {
  if (!e.boss) return dmg;
  const blocked = bossInvuln(e) || (e.boss === 'blast' && o.src !== 'explode');
  if (!blocked) return e.boss === 'blast' && o.hostile ? dmg * BOSSES.blast.hostileK : dmg;   // its own bombers only half-hurt it
  if (!o.silent && o.at && (o.src === 'gun' || o.src === 'knife' || o.src === 'kick' || o.src === 'chain')) {
    burst(o.at[0], o.at[1], o.at[2], 6, e.boss === 'brood' ? [0.85, 0.5, 1] : [1, 0.85, 0.5], 1, 3, 0.025, 0.2);
    UI.hitmark('block'); if (!e.pingT || G.time - e.pingT > 0.12) { e.pingT = G.time; AU.shieldHit(); }
  }
  return 0;
}
// a boss hit 0 HP. Returns true if it does NOT die now (twin knocked down)
function bossOnZero(e) {
  if (e.boss !== 'twin') return false;
  const p = e.partner;
  if (p && !p.dead && p.downT > 0) {                       // partner already down: this one falls for good (finishKill ends both)
    addPoints(Math.round(p.def.pts * (1 + 0.15 * perkEff('bounty')))); G.run.stats.kills++;   // the downed partner's bounty
    return false;
  }
  if (!p || p.dead) return false;
  e.hp = 0; e.downT = BOSSES.twin.down; e.atkT = 0; e.volleyCd = Math.max(e.volleyCd, 2);
  AU.bossRoar(); addShake(0.5); UI.toast(t('twin_down', BOSSES.twin.down), 'gold', 2.5);
  return true;
}
// knocked-down twin: kneels, then stands back up with half health
function bossDownTick(e, dt) {
  e.downT -= dt; e.rise = Math.max(0.55, e.rise - dt * 2); e.flash = Math.max(e.flash, 0.02);
  if (Math.random() < dt * 8) G.parts.push(mkPart(e.x + rnd(-0.6, 0.6), rnd(0.3, 1.6), e.z + rnd(-0.6, 0.6), 0, 1.4, 0, 0.6, 0.06, e.def.col.eye, 1, -0.4));
  if (e.downT <= 0) {
    e.downT = 0; e.hp = e.maxHp * BOSSES.twin.revive; e.rise = 1;
    AU.bossRoar(); addShake(0.7); UI.toast(t('twin_revive'), 'bad', 2.5);
    burst(e.x, 1.5, e.z, 40, e.def.col.eye, 1, 6, 0.06);
  }
  poseWorld(e);
}
function grenadeBoost() { return G.enemies.some(e => e.boss === 'blast' && !e.dead) ? BOSSES.blast.grenK : 1; }

// boss bar: combined health of every boss alive, plus a status line
function bossStatus() {
  const L = bossList(); if (!L.length) return null;
  let hp = 0, mx = 0; for (const e of L) { hp += Math.max(0, e.hp); mx += e.maxHp; }
  const e = L[0]; let st = '';
  if (e.boss === 'brood') st = e.minions > 0 ? t('brood_shield', e.minions) : e.waveT > 0 ? t('brood_calling') : t('brood_open_s', Math.ceil(e.openT));
  else if (e.boss === 'twin') { const d = L.find(q => q.downT > 0); st = d ? t('twin_down_s', d.downT.toFixed(1)) : t('twin_hint'); }
  else if (e.boss === 'blast') st = t('blast_hint');
  return { name: t('bname_' + e.boss), frac: mx ? hp / mx : 0, st, shield: bossInvuln(e) || e.boss === 'blast' };
}

// visual extras drawn every frame
function drawBossFx(D) {
  const tm = G.time;
  for (const e of G.enemies) {
    if (e.type !== 'boss' || e.dead || !e.boss) continue;
    const y = 1.3 * e.scale;
    if (e.boss === 'brood' && bossInvuln(e)) {
      // orbiting barrier shards
      for (let i = 0; i < 10; i++) {
        const a = tm * 1.4 + i * 0.628, r = 1.35 * e.scale * 0.6, yy = y * (0.4 + 0.5 * ((i % 3) / 2)) + Math.sin(tm * 2 + i) * 0.2;
        D.ybox(e.x + Math.cos(a) * r, yy, e.z + Math.sin(a) * r, 0.05, 0.22, 0.12, a, [0.8, 0.45, 1], 1, TX.glow);
      }
    }
    if (e.boss === 'blast') {
      // glowing furnace cracks on the chest
      const k = 0.6 + 0.4 * Math.sin(tm * 5), nk = e.J;
      D.ybox(nk[J.NECK * 3], nk[J.NECK * 3 + 1] - 0.45 * e.scale * 0.5, nk[J.NECK * 3 + 2], 0.18, 0.05, 0.05, e.face, [1, 0.5 * k, 0.1], 1, TX.glow);
    }
    if (e.boss === 'twin' && e.downT > 0) {
      const k = e.downT / BOSSES.twin.down;
      for (let i = 0; i < 3; i++) { const a = tm * 3 + i * 2.09; D.ybox(e.x + Math.cos(a) * 1.2, 0.05, e.z + Math.sin(a) * 1.2, 0.25 * k + 0.05, 0.02, 0.06, a, e.def.col.eye, 1, TX.glow); }
    }
  }
}
