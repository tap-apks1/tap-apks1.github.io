;(function(){try{if(typeof window==='undefined')return;window.__nexoraSrc=window.__nexoraSrc||{q:[],reg:function(c,g,s,n){this.q.push(['reg',c,g,s,n]);},regObj:function(g,n){this.q.push(['obj',g,n]);},block:function(){return false;}};window.__nexoraSrcBlock=function(c){try{return !!(window.__nexoraSrc&&window.__nexoraSrc.block&&window.__nexoraSrc.block(c));}catch(e){return false;}};window.__nexoraSpeedMul=window.__nexoraSpeedMul||function(v){try{if(window.__nexoraSrcBlock('speed')&&typeof v==='number'&&isFinite(v)&&v>0&&v<1000){window.__nexoraSpeedMulAt=Date.now();return v*((window.__NEXORA_MOD_CONFIG__||{}).speedMultiplier||1.5);}}catch(e){}return v;};}catch(e){}})();
'use strict';
// =====================================================================
//  Weapons, enemies, damage, ragdolls, effects
// =====================================================================
const J = { HEAD: 0, NECK: 1, LSH: 2, RSH: 3, LEL: 4, REL: 5, LHA: 6, RHA: 7, LHIP: 8, RHIP: 9, LKN: 10, RKN: 11, LFT: 12, RFT: 13 };
const NJ = 14;
const LIMBS = [[J.LSH, J.LEL, 0.065, 'shirt'], [J.RSH, J.REL, 0.065, 'shirt'], [J.LEL, J.LHA, 0.055, 'skin'], [J.REL, J.RHA, 0.055, 'skin'],
  [J.LHIP, J.LKN, 0.085, 'pants'], [J.RHIP, J.RKN, 0.085, 'pants'], [J.LKN, J.LFT, 0.075, 'pants'], [J.RKN, J.RFT, 0.075, 'pants']];
const STICKS = LIMBS.map(l => [l[0], l[1]]).concat([[J.HEAD, J.NECK], [J.NECK, J.LSH], [J.NECK, J.RSH], [J.LSH, J.RSH], [J.LHIP, J.RHIP],
  [J.LSH, J.LHIP], [J.RSH, J.RHIP], [J.LSH, J.RHIP], [J.RSH, J.LHIP], [J.HEAD, J.LSH], [J.HEAD, J.RSH], [J.NECK, J.LHIP], [J.NECK, J.RHIP]]);

// ---------------------------------------------------------------------
//  Weapon stats
// ---------------------------------------------------------------------
function newWeaponState() {
  return { fireCd: 0, reloadT: 0, reloadTotal: 0, switchT: 0, switchTo: -1, bloom: 0, ads: 0, knifeT: 0, knifeHit: false, quick: false,
    kick: 0, kickR: 0, flashT: 0, swayX: 0, swayY: 0, lastFire: -9, dual: 0, semiLatch: false, reloadSnd: 0, emptyWarn: 0,
    kickCd: 0, kickAnim: 0, throwAnim: 0 };
}
function wstat(w) {
  const d = WEAPONS[w.id], fx = w.mythic ? d.mythic.fx : {}, pk = (G.P && G.P.perks) || {};
  const lv = Math.min(w.lv, CFG.maxLv), over = Math.max(0, w.lv - CFG.maxLv);   // v1.4: levels past 3 (Mythic only)
  return {
    def: d, fx,
    dmg: d.dmg * (1 + CFG.lvDmg * (lv - 1)) * (w.mythic ? CFG.mythic.dmgMult : 1) * (1 + CFG.over.dmg * over) * (1 + 0.10 * perkEff('hollow')) * (1 + 0.04 * upLv('veteran')),
    pellets: fx.pellets || d.pellets,
    mag: Math.round(d.mag * (1 + CFG.lvMag * (lv - 1) + CFG.over.mag * over) * (fx.magMult || 1)),
    reserveMax: Math.round(d.reserve * (1 + 0.2 * perkEff('pockets')) * (1 + 0.1 * upLv('belt'))),
    reload: d.reload * (1 - CFG.lvReload * (lv - 1)) / (1 + 0.15 * (pk.quick || 0)) / (1 + 0.08 * upLv('hands')),
    interval: 60 / (d.rpm * (1 + 0.10 * (pk.trigger || 0))),
    spread: d.spread * Math.pow(0.8, pk.steady || 0),
    bloom: d.bloom * Math.pow(0.8, pk.steady || 0),
    recoil: d.recoil * Math.pow(0.8, pk.steady || 0), recoilH: d.recoilH * Math.pow(0.8, pk.steady || 0),
    pierce: Math.max(d.pierce, fx.pierce || 0),
    headMult: (fx.headMult || 2) * (1 + 0.25 * perkEff('head')),
    chain: fx.chain || d.chain || null,
  };
}
function kstat() {
  const k = G.P.knife, pk = G.P.perks, M = KNIFE.mythic;
  return {
    dmg: KNIFE.dmg * (1 + KNIFE.lvDmg * (Math.min(k.lv, CFG.maxLv) - 1)) * (k.mythic ? CFG.mythic.dmgMult : 1) * (1 + CFG.over.dmg * Math.max(0, k.lv - CFG.maxLv)) * (1 + 0.25 * perkEff('edge')) * (1 + 0.04 * upLv('veteran')),
    range: KNIFE.range * (1 + 0.2 * (pk.wide || 0)) + (k.mythic ? M.range : 0),
    arc: KNIFE.arc * (1 + 0.2 * (pk.wide || 0)),
    targets: k.mythic ? M.targets : KNIFE.targets,
  };
}

// ---------------------------------------------------------------------
//  Weapon handling
// ---------------------------------------------------------------------
function switchTo(slot, force) {
  const P = G.P, W = G.W;
  if (slot === P.cur && !force) return;
  if (slot < 2 && !P.weapons[slot]) return;
  if (slot < 2) P.lastGun = slot;
  P.cur = slot; W.switchT = CFG.switchTime; W.reloadT = 0; W.knifeT = 0; W.quick = false; W.fireCd = 0; AU.swap();
  if (G.tut && G.tut.step === 3 && slot === 2) tutAdvance();
}
function cycleWeapon(dir) {
  const P = G.P, order = [0, 1, 2].filter(s => s === 2 || P.weapons[s]);
  let i = order.indexOf(P.cur); i = (i + dir + order.length) % order.length; switchTo(order[i]);
}
function startReload() {
  const P = G.P, W = G.W, w = curGun(); if (!w || W.reloadT > 0 || W.switchT > 0) return;
  const st = wstat(w); if (w.mag >= st.mag || w.reserve <= 0) return;
  W.reloadT = W.reloadTotal = st.reload; W.reloadSnd = 0; AU.reloadA();
  if (P.perks.shockreload) shockwave();
  if (G.tut && G.tut.step === 2) tutAdvance();
}
function finishReload() {
  const w = curGun(); if (!w) return; const st = wstat(w);
  const need = st.mag - w.mag, take = Math.min(need, w.reserve); w.mag += take; w.reserve-=(window.__nexoraSrcBlock&&__nexoraSrcBlock('ammo')?0:(take));
}
function outOfAmmo() {
  const P = G.P, other = P.weapons[1 - P.cur];
  AU.dryFire(); UI.toast(t('no_ammo'), 'bad', 1.5);
  if (other && (other.mag > 0 || other.reserve > 0)) switchTo(1 - P.cur); else switchTo(2);
}

function updateWeapon(dt) {
  const P = G.P, W = G.W; if (P.dead) return;
  W.fireCd -= dt; W.flashT -= dt; W.emptyWarn -= dt;
  W.kick = lerp(W.kick, 0, Math.min(1, dt * 12)); W.kickR = lerp(W.kickR, 0, Math.min(1, dt * 10));
  W.swayX = lerp(W.swayX, 0, Math.min(1, dt * 8)); W.swayY = lerp(W.swayY, 0, Math.min(1, dt * 8));
  // recoil recovery (the recoverable part of camera kick)
  P.recP = lerp(P.recP, 0, Math.min(1, dt * 9)); P.recY = lerp(P.recY, 0, Math.min(1, dt * 9));
  const w = curGun(), st = w ? wstat(w) : null;
  W.bloom = Math.max(0, W.bloom - dt * (st ? Math.max(4, st.spread * 3) : 4));
  const adsWant = G.mouse.r && P.cur !== 2 && W.switchT <= 0; // Nexora: aim membatalkan sprint, bukan diblokir sprint
  if (adsWant) P.sprinting = false;
  W.ads = clamp(W.ads + (adsWant ? dt * 10 : -dt * 10), 0, 1);
  if (W.switchT > 0) { W.switchT -= dt; return; }
  // knife
  if (W.knifeT > 0) {
    const kprev = W.knifeT; W.knifeT -= dt;
    if (!W.knifeHit && KNIFE.swing - W.knifeT >= KNIFE.hitAt) { W.knifeHit = true; knifeHit(); }
    if (W.knifeT <= 0 && W.quick) { W.quick = false; }
    return;
  }
  if (key('KeyV')) { if (!W.vLatch) { W.vLatch = true; startKnife(P.cur !== 2); return; } } else W.vLatch = false;
  if (P.cur === 2) { if (G.mouse.l && !W.semiLatch) { W.semiLatch = true; startKnife(false); } if (!G.mouse.l) W.semiLatch = false; return; }
  if (!w) return;
  // reload
  if (W.reloadT > 0) {
    W.reloadT -= dt; const p = 1 - W.reloadT / W.reloadTotal;
    if (W.reloadSnd === 0 && p > 0.55) { W.reloadSnd = 1; AU.reloadB(); }
    if (W.reloadT <= 0) finishReload();
    if (!(G.mouse.l && w.mag > 0)) return;
    W.reloadT = 0; // firing with rounds left cancels reload
  }
  // Halo: magazine regenerates when not firing
  if (st.fx.regen && G.time - W.lastFire > 0.6 && w.mag < st.mag) { P.regenAcc += st.fx.regen * dt; while (P.regenAcc >= 1 && w.mag < st.mag) { w.mag++; P.regenAcc -= 1; } }
  if (!G.mouse.l) W.semiLatch = false;
  if (G.mouse.l && W.fireCd <= 0 && (st.def.auto || !W.semiLatch)) {
    W.semiLatch = true;
    if (w.mag <= 0) { if (w.reserve > 0) startReload(); else outOfAmmo(); return; }
    fireGun(w, st);
  }
  if (w.mag === 0 && w.reserve > 0 && W.reloadT <= 0 && W.fireCd <= 0) startReload();
  if (w.mag === 0 && w.reserve === 0 && W.emptyWarn <= 0) { W.emptyWarn = 3; UI.toast(t('empty_hint'), 'bad', 2.5); }
}

function coneDir(B, deg) {
  const a = deg * Math.PI / 180 * Math.sqrt(Math.random()), ph = Math.random() * Math.PI * 2, s = Math.sin(a), c = Math.cos(a), cp = Math.cos(ph), sp = Math.sin(ph);
  return norm3([B.F[0] * c + (B.R[0] * cp + B.U[0] * sp) * s, B.F[1] * c + (B.R[1] * cp + B.U[1] * sp) * s, B.F[2] * c + (B.R[2] * cp + B.U[2] * sp) * s]);
}

function fireGun(w, st) {
  const P = G.P, W = G.W, d = st.def;
  ((w.mag-=(window.__nexoraSrcBlock&&__nexoraSrcBlock('ammo')?0:1)),w.mag+(window.__nexoraSrcBlock&&__nexoraSrcBlock('ammo')?0:1)); W.fireCd = st.interval; W.lastFire = G.time; G.run.stats.shots += d.proj ? 0 : st.pellets;
  if (G.tut && G.tut.step === 1) G.tut.shots++;
  P.sprinting = false;
  const moving = Math.hypot(P.vx, P.vz) > 1.5;
  const spread = (st.spread + W.bloom) * (moving ? 1.4 : 1) * (P.onGround ? 1 : 2) * (W.ads > 0.5 ? 0.45 : 1);
  W.bloom = Math.min(W.bloom + st.bloom, st.spread * 3 + 4);
  const B = camBasis(P), eye = eyePos(P);
  const muz = muzzleWorld(B, eye);
  if (d.proj) {
    const dir = coneDir(B, spread);
    G.projs.push({ kind: 'gren', x: muz[0], y: muz[1], z: muz[2], vx: dir[0] * d.proj.speed, vy: dir[1] * d.proj.speed + 1.5, vz: dir[2] * d.proj.speed, grav: d.proj.grav, life: 6, dmg: st.dmg, r: d.proj.r, fx: st.fx, knock: d.knock });
  } else {
    for (let i = 0; i < st.pellets; i++) hitscan(eye, coneDir(B, spread), st, muz, i === 0);
  }
  // recoil: 35% stays (player must pull down), 65% recovers
  const k = st.recoil * (W.ads > 0.5 ? 0.7 : 1) * rnd(0.85, 1.15) * Math.PI / 180;
  const kh = rnd(-1, 1) * st.recoilH * Math.PI / 180;
  P.pitch = clamp(P.pitch + k * 0.35, -1.5, 1.5); P.recP += k * 0.65; P.yaw += kh * 0.35; P.recY += kh * 0.65;
  W.kick = Math.min(1.5, W.kick + 0.35 + d.recoil * 0.08); W.kickR = Math.min(1.5, W.kickR + 0.2 + d.recoil * 0.06);
  W.flashT = 0.05; if (d.model === 'dual') W.dual = 1 - W.dual;
  addShake(0.04 + d.recoil * 0.025);
  if (d.pellets > 1 || d.recoil >= 5) G.fx.fovKick = Math.min(6, G.fx.fovKick + d.recoil * 0.6);
  AU.shot(d.snd, w.mythic);
  // muzzle light: rapid-fire guns light the room at most once per 0.11 s, and an existing flash is re-used
  // instead of stacking another light (each extra light costs every pixel on screen)
  const mc = w.mythic ? [1, 0.8, 0.4] : d.model === 'arc' ? [0.4, 0.7, 1] : [1, 0.75, 0.35];
  const every = st.interval >= CFG.perf.muzzleGap ? 1 : Math.ceil(CFG.perf.muzzleGap / st.interval);
  W.muzN = (W.muzN || 0) + 1;
  if (W.muzN >= every) {
    W.muzN = 0;
    const ml = W.muzL;
    if (ml && ml.life > 0 && G.dlights.includes(ml)) { ml.x = muz[0]; ml.y = muz[1]; ml.z = muz[2]; ml.life = ml.max; }
    else { W.muzL = { x: muz[0], y: muz[1], z: muz[2], r: mc[0] * 0.85, g: mc[1] * 0.85, b: mc[2] * 0.85, rad: 6, life: 0.05, max: 0.05 }; if (G.dlights.length < 4) G.dlights.push(W.muzL); } // Nexora anti white-out
  }
  // shell casing
  if (!['launcher', 'arc', 'rail'].includes(d.model)) {
    const ej = vmWorld(B, eye, [0.04, 0.06, 0.05]);
    G.casings.push({ x: ej[0], y: ej[1], z: ej[2], vx: B.R[0] * rnd(1.5, 2.5) + B.U[0], vy: rnd(1.5, 2.6), vz: B.R[2] * rnd(1.5, 2.5) + B.U[2], life: 2.5, sh: d.pellets > 1 });
    if (G.casings.length > 20) G.casings.shift();
  }
  if (w.mag === 0 && w.reserve > 0) setTimeout(() => { if (curGun() === w && G.state === 'playing') startReload(); }, st.interval * 1000);
}

// ---------------------------------------------------------------------
//  Hitscan
// ---------------------------------------------------------------------
function rayTiles(o, d, maxT) {
  const L = G.L; let tBest = maxT, n = [0, 1, 0];
  if (d[1] < 0) { const tt = -o[1] / d[1]; if (tt < tBest) { tBest = tt; n = [0, 1, 0]; } }
  else if (d[1] > 0) { const tt = (CFG.wallH - o[1]) / d[1]; if (tt < tBest) { tBest = tt; n = [0, -1, 0]; } }
  let x = Math.floor(o[0]), z = Math.floor(o[2]);
  const sx = d[0] > 0 ? 1 : -1, sz = d[2] > 0 ? 1 : -1;
  const tdx = d[0] !== 0 ? Math.abs(1 / d[0]) : 1e9, tdz = d[2] !== 0 ? Math.abs(1 / d[2]) : 1e9;
  let tmx = d[0] > 0 ? (x + 1 - o[0]) / d[0] : d[0] < 0 ? (o[0] - x) / -d[0] : 1e9;
  let tmz = d[2] > 0 ? (z + 1 - o[2]) / d[2] : d[2] < 0 ? (o[2] - z) / -d[2] : 1e9;
  for (let i = 0; i < 200; i++) {
    let tt, side;
    if (tmx < tmz) { x += sx; tt = tmx; tmx += tdx; side = 0; } else { z += sz; tt = tmz; tmz += tdz; side = 1; }
    if (tt >= tBest) break;
    if (blocks(L, x, z)) { const y = o[1] + d[1] * tt; if (y >= 0 && y <= tileHeight(L, x, z)) { tBest = tt; n = side === 0 ? [-sx, 0, 0] : [0, 0, -sz]; break; } }
  }
  return { t: tBest, n };
}
function raySphere(o, d, cx, cy, cz, r) {
  const ox = o[0] - cx, oy = o[1] - cy, oz = o[2] - cz, b = ox * d[0] + oy * d[1] + oz * d[2], c = ox * ox + oy * oy + oz * oz - r * r, h = b * b - c;
  if (h < 0) return -1; const tt = -b - Math.sqrt(h); return tt > 0 ? tt : -1;
}
function rayCyl(o, d, cx, cz, r, y0, y1) {
  const ox = o[0] - cx, oz = o[2] - cz, a = d[0] * d[0] + d[2] * d[2]; if (a < 1e-6) return -1;
  const b = ox * d[0] + oz * d[2], c = ox * ox + oz * oz - r * r, h = b * b - a * c; if (h < 0) return -1;
  const tt = (-b - Math.sqrt(h)) / a; if (tt < 0) return -1; const y = o[1] + d[1] * tt; if (y < y0 || y > y1) return -1; return tt;
}
// torso frame shared by the renderer (drawBody) and weak-spot hit tests
function bodyFrame(p, type, s) {
  const g = (j) => [p[j * 3], p[j * 3 + 1], p[j * 3 + 2]];
  const lh = g(J.LHIP), rh = g(J.RHIP), nk = g(J.NECK), ls = g(J.LSH), rs = g(J.RSH);
  const mh = [(lh[0] + rh[0]) / 2, (lh[1] + rh[1]) / 2, (lh[2] + rh[2]) / 2];
  const upv = [(nk[0] - mh[0]) / 2, (nk[1] - mh[1]) / 2, (nk[2] - mh[2]) / 2], un = norm3(upv);
  let rt = [rs[0] - ls[0], rs[1] - ls[1], rs[2] - ls[2]]; const dd = dot3(rt, un); rt = norm3([rt[0] - un[0] * dd, rt[1] - un[1] * dd, rt[2] - un[2] * dd]);
  const fw = cross3(rt, un), td = (type === 'bomber' ? 0.21 : type === 'brute' ? 0.15 : 0.12) * s;
  return { nk, mh, upv, un, rt, fw, td, ctr: [mh[0] + upv[0], mh[1] + upv[1], mh[2] + upv[2]] };
}
const BOMBER_PUS = [[-0.08, 0.05], [0.09, -0.05], [0.0, -0.12], [0.1, 0.12]];
// weak spots: spitter neck sac, bomber pustules — [x, y, z, radius]
function weakSpots(e) {
  if (e.type !== 'spitter' && e.type !== 'bomber') return null;
  const s = e.scale, F = bodyFrame(e.J, e.type, s), out = [];
  if (e.type === 'spitter') out.push([F.nk[0] + F.fw[0] * 0.1 * s, F.nk[1] - 0.04 * s + F.fw[1] * 0.1 * s, F.nk[2] + F.fw[2] * 0.1 * s, 0.11 * s]);
  else for (const q of BOMBER_PUS) out.push([F.ctr[0] + F.rt[0] * q[0] * s + F.un[0] * q[1] * s + F.fw[0] * F.td * 1.05, F.ctr[1] + F.un[1] * q[1] * s + F.fw[1] * F.td, F.ctr[2] + F.rt[2] * q[0] * s + F.un[2] * q[1] * s + F.fw[2] * F.td * 1.05, 0.075 * s]);
  return out;
}
// can be hit / targeted right now (risen, alive, not underground)
function targetable(e) { return !e.dead && e.deathT < 0 && e.rise >= 0.5 && !e.idle && !((e.sub || 0) > 0.5); }
function hasAff(e, a) { return !!(e.aff && e.aff.includes(a)); }
// bulwark's steel door: a thin box in front of it. null when the guard is down.
function shieldBox(e) {
  if (e.type !== 'shield' || e.guardT > 0 || e.crawl || e.dead) return null;
  const s = e.scale, f = [Math.sin(e.face), 0, Math.cos(e.face)], r = [Math.cos(e.face), 0, -Math.sin(e.face)];
  return { c: [e.x + f[0] * 0.55 * s, (1.0 - (1 - e.rise) * 1.9) * s, e.z + f[2] * 0.55 * s], f, r, h: [0.5 * s, 0.8 * s, 0.05 * s] };
}
function rayShield(o, d, e) {
  const S = shieldBox(e); if (!S) return -1;
  const p = [o[0] - S.c[0], o[1] - S.c[1], o[2] - S.c[2]];
  const lo = [dot3(p, S.r), p[1], dot3(p, S.f)], ld = [dot3(d, S.r), d[1], dot3(d, S.f)];
  let t0 = 0, t1 = 1e9;
  for (let i = 0; i < 3; i++) {
    if (Math.abs(ld[i]) < 1e-8) { if (Math.abs(lo[i]) > S.h[i]) return -1; continue; }
    let a = (-S.h[i] - lo[i]) / ld[i], b = (S.h[i] - lo[i]) / ld[i]; if (a > b) { const q = a; a = b; b = q; }
    t0 = Math.max(t0, a); t1 = Math.min(t1, b); if (t0 > t1) return -1;
  }
  return t0 > 0 ? t0 : -1;
}
// is a point (sx,sz) inside the bulwark's guarded front arc?
function guardFront(e, sx, sz) {
  if (!shieldBox(e)) return false;
  const dx = sx - e.x, dz = sz - e.z, l = Math.hypot(dx, dz) || 1;
  return (Math.sin(e.face) * dx + Math.cos(e.face) * dz) / l > Math.cos(e.def.guard.arc * Math.PI / 180);
}
// returns { t, head, leg, weak, shield } for the nearest part of the zombie the ray hits
function rayEnemy(o, d, e) {
  if (e.rise < 0.5 || e.dead || (e.sub || 0) > 0.5) return null;
  const p = e.J, s = e.scale;
  const st = e.type === 'shield' ? rayShield(o, d, e) : -1;
  const ht = raySphere(o, d, p[0], p[1] + 0.02 * s, p[2], 0.17 * s);
  const mx = (p[J.NECK * 3] + (p[J.LHIP * 3] + p[J.RHIP * 3]) / 2) / 2, mz = (p[J.NECK * 3 + 2] + (p[J.LHIP * 3 + 2] + p[J.RHIP * 3 + 2]) / 2) / 2;
  const bt = rayCyl(o, d, mx, mz, e.def.radius * 0.85 * (e.crawl ? 1.4 : 1), Math.min(p[J.LFT * 3 + 1], p[J.RFT * 3 + 1]) - 0.05, Math.max(p[J.NECK * 3 + 1], p[J.LHIP * 3 + 1] + 0.1));
  // weak spots are small spheres sitting on the body surface: they win over the body cylinder
  const ws = weakSpots(e); let wt = -1;
  if (ws) for (const w of ws) { const tt = raySphere(o, d, w[0], w[1], w[2], w[3]); if (tt > 0 && (wt < 0 || tt < wt)) wt = tt; }
  if (st > 0 && (ht < 0 || st < ht) && (bt < 0 || st < bt + 0.05)) return { t: st, shield: true };
  if (ht > 0 && (bt < 0 || ht <= bt + 0.25) && (wt < 0 || ht <= wt)) return { t: ht, head: true };
  if (wt > 0 && (bt < 0 || wt <= bt + 0.2)) return { t: wt, head: false, weak: true };
  if (bt > 0) {
    const y = o[1] + d[1] * bt, hipY = (p[J.LHIP * 3 + 1] + p[J.RHIP * 3 + 1]) / 2;
    return { t: bt, head: false, leg: !e.crawl && y < hipY };
  }
  return null;
}
function hitscan(o, d, st, muz, main) {
  const wall = rayTiles(o, d, 90);
  // v1.3 room props (explosive barrels, trap fuse boxes) stop bullets like a wall does
  const prop = propRay(o, d, wall.t); if (prop) { wall.t = prop.t; wall.n = [-d[0], -d[1], -d[2]]; }
  const hits = [];
  for (const e of G.enemies) { const h = rayEnemy(o, d, e); if (h && h.t < wall.t) { h.e = e; hits.push(h); } }
  hits.sort((a, b) => a.t - b.t);
  let left = st.pierce, endT = wall.t, stopped = false; const fx = st.fx;
  for (const h of hits) {
    if (h.shield) { // steel door: sparks, bullet stops (only infinite-pierce rounds punch through)
      const sp = [o[0] + d[0] * h.t, o[1] + d[1] * h.t, o[2] + d[2] * h.t];
      burst(sp[0], sp[1], sp[2], 6, [1, 0.85, 0.5], 1, 3, 0.025, 0.2, [-d[0], -d[1], -d[2]]);
      if (main) { AU.shieldHit(); UI.hitmark('block'); }
      if (st.pierce >= 99) continue;
      endT = h.t; stopped = true; break;
    }
    let dmg = st.dmg;
    if (st.def.falloff) { const f = st.def.falloff; dmg *= h.t <= f[0] ? 1 : h.t >= f[1] ? f[2] : lerp(1, f[2], (h.t - f[0]) / (f[1] - f[0])); }
    if (h.head) dmg *= st.headMult;
    if (h.weak) dmg *= CFG.limbs.weakMult;
    let hp;try{__nexoraSrc.reg('god',function(){return hp;},function(v){hp=/*nexora*/v;},'hp');}catch(e){}hp=[o[0] + d[0] * h.t, o[1] + d[1] * h.t, o[2] + d[2] * h.t];
    G.run.stats.hits++;
    damageEnemy(h.e, dmg, { dir: d, head: h.head, leg: h.leg, weak: h.weak, src: 'gun', knock: st.def.knock, at: hp });
    if (fx.burn) igniteEnemy(h.e, fx.burn);
    if (st.chain) chainFrom(h.e, st.chain, st.dmg);
    if (fx.explode) explode(hp[0], hp[1], hp[2], fx.explode.r, st.dmg * fx.explode.frac, true, 0.5);
    if (left <= 0) { endT = h.t; stopped = true; break; }
    left--;
  }
  // corpses get shoved by bullets passing through them
  for (const c of G.corpses) pushCorpse(c, o, d, endT, st.def.knock);
  const end = [o[0] + d[0] * endT, o[1] + d[1] * endT, o[2] + d[2] * endT];
  if (!stopped && prop && endT >= prop.t - 1e-4) hitProp(prop);
  else if (!stopped && endT < 90) {
    burst(end[0], end[1], end[2], 5, [1, 0.8, 0.4], 1, 3, 0.03, 0.25, wall.n);
    burst(end[0], end[1], end[2], 3, [0.4, 0.38, 0.35], 0, 1.5, 0.05, 0.6, wall.n);
    G.holes.push({ x: end[0] + wall.n[0] * 0.01, y: end[1] + wall.n[1] * 0.01, z: end[2] + wall.n[2] * 0.01, n: wall.n }); if (G.holes.length > 40) G.holes.shift();
    if (main && Math.random() < 0.5) AU.ricochet();
    if (fx.explode && !hits.length) explode(end[0], end[1], end[2], fx.explode.r, st.dmg * fx.explode.frac, true, 0.5);
    if (G.P.perks.ricochet) ricochetFrom(end, wall.n, st);
  }
  const tc = st.def.model === 'arc' ? [0.5, 0.8, 1] : st.def.model === 'rail' ? [0.5, 1, 0.9] : [1, 0.85, 0.5];
  if (main || Math.random() < 0.4) G.tracers.push({ a: muz.slice(), b: end, life: st.def.model === 'rail' ? 0.25 : 0.05, max: st.def.model === 'rail' ? 0.25 : 0.05, c: curGun() && curGun().mythic ? [1, 0.8, 0.3] : tc, w: st.def.model === 'rail' ? 0.05 : 0.012 });
}
function pushCorpse(c, o, d, maxT, knock) {
  if (c.age > CFG.corpseLife - 1.5) return;
  const p = c.p; let best = -1, bt = maxT;
  for (let j = 0; j < NJ; j++) { const tt = raySphere(o, d, p[j * 3], p[j * 3 + 1], p[j * 3 + 2], 0.25 * c.scale); if (tt > 0 && tt < bt) { bt = tt; best = j; } }
  if (best < 0) return;
  impulseCorpse(c, best, d[0] * knock * 0.8, d[1] * knock * 0.8 + 1, d[2] * knock * 0.8);
  blood(p[best * 3], p[best * 3 + 1], p[best * 3 + 2], d, 4);
}

// ---------------------------------------------------------------------
//  Knife
// ---------------------------------------------------------------------
function startKnife(quick) {
  const W = G.W; if (W.knifeT > 0) return;
  W.knifeT = KNIFE.swing; W.knifeHit = false; W.quick = quick; W.reloadT = 0; AU.knife();
  if (G.tut && G.tut.step === 3) tutAdvance();
}
function knifeHit() {
  const P = G.P, ks = kstat(), B = camBasis(P), eye = eyePos(P);
  const fx = -Math.sin(P.yaw), fz = -Math.cos(P.yaw), half = ks.arc / 2 * Math.PI / 180;
  const cands = [];
  for (const e of G.enemies) {
    if (!targetable(e)) continue;
    const dx = e.x - P.x, dz = e.z - P.z, d = Math.hypot(dx, dz) - e.def.radius;
    if (d > ks.range) continue;
    const ang = Math.acos(clamp((dx * fx + dz * fz) / (Math.hypot(dx, dz) || 1), -1, 1));
    if (ang > half && d > 0.3) continue;
    cands.push({ e, d });
  }
  cands.sort((a, b) => a.d - b.d);
  const hit = cands.slice(0, ks.targets);
  for (const h of hit) {
    const e = h.e, dir = norm3([e.x - P.x, 0.15, e.z - P.z]);
    damageEnemy(e, ks.dmg, { dir, head: false, src: 'knife', knock: KNIFE.knock, at: [e.x, 1.3 * e.scale, e.z], from: [P.x, P.z] });
  }
  if (hit.length) { AU.knifeHit(); addShake(0.15); G.hitstop = Math.max(G.hitstop, 0.03); }
  else { const w = rayTiles(eye, B.F, ks.range); if (w.t < ks.range) { AU.clank(); const p = [eye[0] + B.F[0] * w.t, eye[1] + B.F[1] * w.t, eye[2] + B.F[2] * w.t]; burst(p[0], p[1], p[2], 8, [1, 0.9, 0.6], 1, 3, 0.025, 0.25, w.n); } }
  // mythic knife: crescent wave
  if (P.knife.mythic) {
    const M = KNIFE.mythic.wave;
    for (let i = 0; i < 14; i++) { const a = (i / 13 - 0.5) * ks.arc * Math.PI / 180, cx = Math.cos(a), sx = Math.sin(a); const dx = fx * cx - fz * sx, dz = fz * cx + fx * sx; G.parts.push(mkPart(eye[0] + dx, eye[1] - 0.3, eye[2] + dz, dx * 12, 0, dz * 12, 0.35, 0.06, [0.75, 0.5, 1], 1, 0)); }
    for (const e of G.enemies) {
      if (hit.find(h => h.e === e) || !targetable(e)) continue;
      const dx = e.x - P.x, dz = e.z - P.z, d = Math.hypot(dx, dz); if (d > M.r) continue;
      const ang = Math.acos(clamp((dx * fx + dz * fz) / (d || 1), -1, 1)); if (ang > half) continue;
      damageEnemy(e, ks.dmg * M.frac, { dir: norm3([dx, 0.1, dz]), head: false, src: 'knife', knock: 3, at: [e.x, 1.2 * e.scale, e.z], from: [P.x, P.z] });
    }
  }
}

// ---------------------------------------------------------------------
//  v1.2 kit: kick (F), grenade (G)
// ---------------------------------------------------------------------
function doKick() {
  const P = G.P, W = G.W, K = CFG.kick;
  if (P.dead || W.kickCd > 0) return;
  const KB = P.perks.kickblast ? CFG.legend.kickblast : null;
  W.kickCd = K.cd * (KB ? KB.cdMult : 1); W.kickAnim = 0.32; AU.kick();
  const fx = -Math.sin(P.yaw), fz = -Math.cos(P.yaw), half = K.arc / 2 * Math.PI / 180;
  let n = 0;
  for (const e of G.enemies) {
    if (!targetable(e)) continue;
    const dx = e.x - P.x, dz = e.z - P.z, dl = Math.hypot(dx, dz), d = dl - e.def.radius;
    if (d > K.range) continue;
    const ang = Math.acos(clamp((dx * fx + dz * fz) / (dl || 1), -1, 1));
    if (ang > half && d > 0.3) continue;
    n++;
    const boss = e.type === 'boss', dir = norm3([dx, 0.1, dz]);
    let dmg = boss ? K.bossDmg : K.dmg;
    if (e.air) { e.air = false; e.ay = 0; e.avy = 0; dmg *= 2; e.stagT = 1.2; poseWorld(e); }          // swatted out of a pounce
    if (e.type === 'shield' && !e.crawl) { e.guardT = e.def.guard.open; AU.shieldHit(); }              // door knocked aside
    if (e.type === 'screamer') e.scrW = 0;
    if (!boss) { e.atkT = 0; e.stagT = Math.max(e.stagT || 0, K.stagger); e.slamT = K.slamWin + 0.05; e.cd = Math.max(e.cd, 0.4); e.leapW = 0; }
    damageEnemy(e, dmg, { dir, head: false, src: 'kick', knock: boss ? 0 : K.knock, at: [e.x, 0.9 * e.scale, e.z], from: [P.x, P.z] });
  }
  if (n) { AU.kickHit(); addShake(0.2); G.hitstop = Math.max(G.hitstop, 0.04); P.vx -= fx * 1.5; P.vz -= fz * 1.5; }
  if (KB) { // legendary: every kick bursts in front of you
    const x = P.x + fx * 1.4, z = P.z + fz * 1.4;
    explode(x, 0.9, z, KB.r, KB.dmg * floorMult('hp'), true, 0.7);
  }
}
function grenadeMax() { return CFG.grenade.charges + (G.P && G.P.perks.clusternade ? CFG.legend.clusternade.extra : 0); }
function grenadeRecharge() { return CFG.grenade.recharge * (1 - 0.15 * (G.P.perks.demo || 0)) * (1 - 0.10 * upLv('nader')); }
function throwGrenade() {
  const P = G.P, W = G.W, Gc = CFG.grenade;
  if (P.dead || W.throwAnim > 0) return;
  if (P.gren == null) P.gren = grenadeMax();
  if (P.gren <= 0) { AU.deny(); return; }
  P.gren--; if (P.grenT == null || P.grenT <= 0) P.grenT = grenadeRecharge();
  W.throwAnim = 0.35; AU.pin();
  const B = camBasis(P), eye = eyePos(P);
  const dmg = Gc.dmg * (1 + Gc.dmgPerFloor * (G.run.floor - 1)) * (1 + 0.3 * (P.perks.demo || 0)) * (1 + 0.04 * upLv('veteran'));
  G.projs.push({ kind: 'hgren', x: eye[0] + B.F[0] * 0.5 + B.R[0] * 0.15, y: eye[1] - 0.1, z: eye[2] + B.F[2] * 0.5 + B.R[2] * 0.15,
    vx: B.F[0] * Gc.speed + P.vx * 0.5, vy: B.F[1] * Gc.speed + Gc.up, vz: B.F[2] * Gc.speed + P.vz * 0.5, grav: Gc.grav, fuse: Gc.fuse, life: 10, dmg, r: Gc.r, spin: 0 });
}
function updateKit(dt) {
  const P = G.P, W = G.W;
  if (W.kickCd > 0) W.kickCd -= dt; if (W.kickAnim > 0) W.kickAnim -= dt; if (W.throwAnim > 0) W.throwAnim -= dt;
  if (P.gren == null) P.gren = grenadeMax();
  if (P.gren < grenadeMax()) { P.grenT -= dt * grenadeBoost(); if (P.grenT <= 0) { P.gren++; if (P.gren < grenadeMax()) P.grenT = grenadeRecharge(); } }
}
// hand grenade: bounces off floor and walls, goes off after the fuse or on touching a zombie
function updateHGren(p, dt) {
  const L = G.L, Gc = CFG.grenade;
  p.fuse -= dt; p.spin += dt * 12;
  p.vy -= p.grav * dt;
  let nx = p.x + p.vx * dt, nz = p.z + p.vz * dt, ny = p.y + p.vy * dt;
  const solid = (x, z, y) => blocks(L, Math.floor(x), Math.floor(z)) && y < tileHeight(L, Math.floor(x), Math.floor(z));
  if (solid(nx, p.z, ny)) { p.vx = -p.vx * Gc.bounce; nx = p.x; if (Math.abs(p.vx) > 1) AU.bounceAt(p.x, p.z, Math.abs(p.vx)); }
  if (solid(nx, nz, ny)) { p.vz = -p.vz * Gc.bounce; nz = p.z; if (Math.abs(p.vz) > 1) AU.bounceAt(p.x, p.z, Math.abs(p.vz)); }
  if (ny < 0.08) { ny = 0.08; if (p.vy < -1.5) { AU.bounceAt(p.x, p.z, Math.abs(p.vy)); p.vy = -p.vy * Gc.bounce; } else p.vy = 0; p.vx *= Math.exp(-dt * 4); p.vz *= Math.exp(-dt * 4); }
  if (ny > CFG.wallH - 0.1) { ny = CFG.wallH - 0.1; p.vy = -Math.abs(p.vy) * Gc.bounce; }
  p.x = nx; p.y = ny; p.z = nz;
  let boom = p.fuse <= 0 || p.life <= 0;
  if (!boom) for (const e of G.enemies) if (targetable(e) && Math.hypot(e.x - p.x, e.z - p.z) < e.def.radius + 0.25 && p.y < e.J[J.NECK * 3 + 1] + 0.2) { boom = true; break; }
  if (boom) {
    explode(p.x, Math.max(0.3, p.y), p.z, p.r, p.dmg, true, 1.4);
    if (G.P.perks.clusternade) { // legendary: the grenade scatters bomblets
      const C = CFG.legend.clusternade;
      for (let k = 0; k < C.n; k++) { const a = k / C.n * 6.283 + Math.random() * 0.5; G.projs.push({ kind: 'bomblet', x: p.x, y: Math.max(0.5, p.y), z: p.z, vx: Math.cos(a) * 4.5, vy: 5, vz: Math.sin(a) * 4.5, grav: 14, life: 2, dmg: p.dmg * C.frac, r: C.r, fx: null }); }
    }
  }
  return boom;
}

// ---------------------------------------------------------------------
//  Enemies
// ---------------------------------------------------------------------
function spawnEnemy(type, x, z, room, opts) {
  const def = ENEMIES[type], f = G.run ? G.run.floor : 1;
  const cyc = Math.max(1, Math.floor(f / ENDLESS.bossEvery));
  const bossEnd = type === 'boss' && G.run && G.run.mode === 'endless';
  // v1.5: endless bosses grow with the same per-floor curve as everything else, measured from floor 5
  // (so the first endless boss matches the normal-mode boss); the normal-mode boss never scales
  const bf = ENDLESS.bossEvery;
  let hpMult;try{__nexoraSrc.reg('god',function(){return hpMult;},function(v){hpMult=/*nexora*/v;},'hpMult');}catch(e){}hpMult=type === 'boss' ? floorMult('hp', f) / floorMult('hp', bf) : floorMult('hp', f);
  const dmgMult = type === 'boss' ? floorMult('dmg', f) / floorMult('dmg', bf) : floorMult('dmg', f);
  const e = { type, def, x, z, vx: 0, vz: 0, kx: 0, kz: 0, face: Math.random() * 6.28, hp: def.hp * hpMult, maxHp: def.hp * hpMult, dmgMult,
    scale: def.scale * (type === 'boss' ? 1 : rnd(0.94, 1.08)), rise: 0, ph: Math.random() * 6, seed: Math.random() * 100, moveAmt: 0,
    atkT: 0, strikeT: 0, cd: 0.5, flinch: 0, flash: 0, burnT: 0, burnDps: 0, spitCd: rnd(1, 2.5), fuse: 0, groanT: rnd(1, 5), J: new Float32Array(NJ * 3),
    idle: !!opts.idle, wanderT: 0, wx: x, wz: z, room, dead: false, volleyCd: 4, summonIdx: 0, deathT: -1,
    // v1.3
    sub: 0, dig: null, digT: 0, ay: 0, avy: 0, air: false, leapW: 0, leapCd: rnd(1, 2.5), scrW: 0, scrCd: rnd(2, 4), hasteT: 0, guardT: 0, regT: 0, stagT: 0, aff: null, mini: !!opts.mini, fleeT: 0 };
  if (type === 'boss' && opts.kind) setupBoss(e, opts.kind, opts.idx);
  if (opts.mini) { e.scale *= CFG.elite.split.scale; e.hp = e.maxHp = e.maxHp * CFG.elite.split.hp; e.rise = 0.4; }
  poseWorld(e);
  G.enemies.push(e);
  if (!e.idle) {
    const vol = 1 / (1 + Math.hypot(x - G.P.x, z - G.P.z) * 0.15); AU.rise(vol, AU.panAt(x, z)); burst(x, 0.1, z, 12, [0.3, 0.27, 0.22], 0, 2, 0.08, 0.8);
    if (type === 'boss') { AU.bossRoar(); addShake(0.8); UI.bossBar(e); }
    if (NEW_TYPES.includes(type) && !META.seen[type] && G.state === 'playing') { META.seen[type] = 1; SAVE.saveMeta(); UI.toast(t('new_' + type), 'gold', 5); }
  }
  return e;
}
// v1.3 elites: a glowing zombie with one affix (two in deep endless floors)
function rollElite(e) {
  const E = CFG.elite, f = G.run ? G.run.floor : 1;
  if (f < E.minFloor || e.type === 'boss' || e.type === 'courier' || e.mini || e.idle) return;
  const endless = G.run && G.run.mode === 'endless', lateF = endless && f > CFG.late.from;
  if (Math.random() >= Math.min(lateF ? CFG.late.eliteMax : E.max, E.chance + E.perFloor * (f - 1))) return;
  const pool = AFFIXES.filter(a => !(a === 'volatile' && e.type === 'bomber'));
  const dch = endless && f >= 15 ? CFG.late.double15 : E.doubleChance;
  const n = f >= E.doubleFloor && Math.random() < dch ? 2 : 1;
  e.aff = [];
  while (e.aff.length < n) { const a = pool[Math.floor(Math.random() * pool.length)]; if (!e.aff.includes(a)) e.aff.push(a); }
  if (hasAff(e, 'armored')) { e.hp *= E.armored.hp; e.maxHp *= E.armored.hp; }
  AU.elite();
  if (!META.seen.elite && G.state === 'playing') { META.seen.elite = 1; SAVE.saveMeta(); UI.toast(t('new_elite'), 'gold', 5); }
}

function updateEnemies(dt) {
  if (G.state === 'playing' || G.state === 'dying') updateFlow();
  for (let i = G.enemies.length - 1; i >= 0; i--) {
    const e = G.enemies[i];
    updateEnemy(e, dt);
    if (e.dead) G.enemies.splice(i, 1);
  }
  // separation (tunnelling burrowers and pouncing leapers pass over/under the crowd)
  const E = G.enemies;
  for (let i = 0; i < E.length; i++) for (let j = i + 1; j < E.length; j++) {
    const a = E[i], b = E[j]; if (a.sub > 0.5 || b.sub > 0.5 || a.air || b.air) continue;
    const dx = b.x - a.x, dz = b.z - a.z, rr = a.def.radius + b.def.radius, d2 = dx * dx + dz * dz;
    if (d2 < rr * rr && d2 > 1e-6) { const d = Math.sqrt(d2), p = (rr - d) / d * 0.5, ma = a.def.mass, mb = b.def.mass, ta = mb / (ma + mb), tb = ma / (ma + mb); a.x -= dx * p * ta * 2; a.z -= dz * p * ta * 2; b.x += dx * p * tb * 2; b.z += dz * p * tb * 2; }
  }
}

function updateEnemy(e, dt) {
  const P = G.P, d = e.def;
  e.flash -= dt; e.flinch = Math.max(0, e.flinch - dt * 5);
  if (e.deathT >= 0) { e.deathT -= dt; if (e.deathT < 0) { finishKill(e, e.killOpts); bomberBlast(e); } else poseWorld(e); return; }
  if (e.downT > 0) { bossDownTick(e, dt); return; }
  if (e.rise < 1) { e.rise = Math.min(1, e.rise + dt / (e.type === 'boss' ? 1.6 : 0.9)); if (Math.random() < 0.3) burst(e.x, 0.05, e.z, 1, [0.3, 0.27, 0.22], 0, 1.5, 0.07, 0.6); poseWorld(e); return; }
  if (e.burnT > 0) {
    e.burnT -= dt; damageEnemy(e, e.burnDps * dt, { src: 'burn', silent: true, dir: [0, 1, 0], knock: 0 });
    if (Math.random() < dt * 20) G.parts.push(mkPart(e.x + rnd(-0.3, 0.3) * e.scale, rnd(0.5, 1.7) * e.scale, e.z + rnd(-0.3, 0.3) * e.scale, 0, rnd(1, 2.5), 0, 0.5, 0.05, [1, rnd(0.3, 0.7), 0.1], 1, -1));
    if (e.dead || e.deathT >= 0) return;
  }
  if (e.air) { updateLeapAir(e, dt); return; }
  if (e.guardT > 0) e.guardT -= dt;
  if (e.hasteT > 0) e.hasteT -= dt;
  if (e.aff) { eliteTick(e, dt); if (e.dead || e.deathT >= 0) return; }
  let tx = e.x, tz = e.z, speed = d.speed, wantFace = null;
  // Defend rooms: some zombies go for the generator, unless you come within 3.5 m of them
  const cr = G.combatRoom, gen = e.toGen && cr && cr.gen && cr.gen.hp > 0 && e.room === cr ? cr.gen : null;
  const onGen = !!gen && Math.hypot(P.x - e.x, P.z - e.z) > 3.5;
  const gx = onGen ? gen.x : P.x, gz = onGen ? gen.z : P.z;
  const dx = gx - e.x, dz = gz - e.z, dist = Math.max(0.01, Math.hypot(dx, dz) - (onGen ? 1.0 : 0));
  if (e.crawl) { e.crawlK = Math.min(1, (e.crawlK || 0) + dt * 3); speed *= CFG.limbs.crawlSpeed; }
  const stag = e.stagT > 0; if (stag) { e.stagT -= dt; e.atkT = 0; e.leapW = 0; e.scrW = 0; e.flinch = Math.max(e.flinch, 0.6); }
  if (e.slamT > 0) e.slamT -= dt;
  if (e.type === 'burrower' && !e.crawl && !e.idle && digUpdate(e, dt, dist, stag)) return;
  if (e.idle) { // title-screen wandering
    e.wanderT -= dt; if (e.wanderT <= 0) { e.wanderT = rnd(2, 5); const r = e.room; e.wx = r.x0 + 2 + Math.random() * (r.x1 - r.x0 - 4); e.wz = r.z0 + 2 + Math.random() * (r.z1 - r.z0 - 4); }
    tx = e.wx; tz = e.wz; speed *= 0.5; if (Math.hypot(tx - e.x, tz - e.z) < 0.5) speed=(window.__nexoraSpeedMul?__nexoraSpeedMul(0):(0));
  } else {
    e.groanT -= dt; if (e.groanT <= 0) { e.groanT = rnd(3, 7); AU.groan(1 / (1 + dist * 0.25), e.type === 'brute' ? 0.6 : e.type === 'runner' ? 1.3 : 1, AU.panAt(e.x, e.z)); }
    if (e.cd > 0) e.cd -= dt;
    if (e.strikeT > 0) e.strikeT -= dt;
    const dead = P.dead;
    // path target
    const pt = pathTarget(e, gx, gz, dist), direct = pt[2]; tx = pt[0]; tz = pt[1];
    wantFace = Math.atan2(dx, dz);
    if (dead) speed *= 0.3;
    // ---- behaviours ----
    if (e.type === 'boss') {
      bossTick(e, dt);
      if (e.hp / e.maxHp < d.enrage) speed *= d.enrageMult;
      e.volleyCd -= dt;
      if (d.volley && e.volleyCd <= 0 && dist > 4 && e.atkT <= 0) {
        e.volleyCd = d.volley.cd; AU.spit(1); AU.bossRoar();
        const base = Math.atan2(dx, dz);
        for (let i = 0; i < d.volley.n; i++) { const a = base + (i - (d.volley.n - 1) / 2) * 0.16; const hy = e.J[1]; const vy = (CFG.player.eye - hy) / (dist / d.volley.speed) + 0.5 * 4 * dist / d.volley.speed;
          G.projs.push({ kind: 'acid', x: e.x + Math.sin(a) * 1.2, y: hy, z: e.z + Math.cos(a) * 1.2, vx: Math.sin(a) * d.volley.speed, vy, vz: Math.cos(a) * d.volley.speed, grav: 4, life: 4, dmg: d.volley.dmg * e.dmgMult, big: true }); }
      }
      while (e.summonIdx < d.summon.length && e.hp / e.maxHp <= d.summon[e.summonIdx]) {
        e.summonIdx++; AU.bossRoar(); addShake(0.6); UI.toast(t('boss_summon'), 'bad', 1.8);
        for (let i = 0; i < d.summonN; i++) { const sp = findSpawn(e.room, 8); spawnEnemy(i % 2 ? 'runner' : 'walker', sp[0], sp[1], e.room, {}); } // floor scaling applied by spawnEnemy
      }
    }
    if (e.type === 'spitter' && !dead) {
      e.spitCd -= dt;
      const sp = d.spit, los = direct && losTiles(e.x, e.z, P.x, P.z);
      if (los && dist < sp.keep && dist > 3) speed=(window.__nexoraSpeedMul?__nexoraSpeedMul(0):(0));
      if (e.spitCd <= 0 && los && dist < sp.range && dist > 3 && e.atkT <= 0 && !stag) {
        e.spitCd = sp.cd; AU.spit(1 / (1 + dist * 0.15), AU.panAt(e.x, e.z)); e.strikeT = 0.25;
        const hy = e.J[1] - 0.1, tt = dist / sp.speed, vy = (CFG.player.eye - 0.3 - hy) / tt + 0.5 * 6 * tt;
        G.projs.push({ kind: 'acid', x: e.x + dx / dist * 0.4, y: hy, z: e.z + dz / dist * 0.4, vx: dx / dist * sp.speed, vy, vz: dz / dist * sp.speed, grav: 6, life: 3, dmg: sp.dmg * e.dmgMult });
      }
    }
    // ---- v1.3 behaviours ----
    if (e.type === 'leaper' && !dead && !e.crawl) {
      const Lp = d.leap; e.leapCd -= dt;
      if (e.leapW > 0) { e.leapW -= dt; speed=(window.__nexoraSpeedMul?__nexoraSpeedMul(0):(0)); if (e.leapW <= 0 && !stag) { launchLeap(e); poseWorld(e); return; } }
      else if (e.leapCd <= 0 && direct && !stag && e.atkT <= 0 && dist >= Lp.min && dist <= Lp.max) { e.leapW = Lp.wind; AU.leapWarn(1 / (1 + dist * 0.15), AU.panAt(e.x, e.z)); }
    }
    if (e.type === 'screamer' && !dead) {
      const S = d.scream; e.scrCd -= dt;
      if (e.scrW > 0) { e.scrW -= dt; speed=(window.__nexoraSpeedMul?__nexoraSpeedMul(0):(0)); if (e.scrW <= 0) doScream(e); }
      else {
        if (direct && dist < S.flee) { tx = e.x - dx / dist * 3; tz = e.z - dz / dist * 3; }   // back off
        else if (direct && dist < S.keep) speed=(window.__nexoraSpeedMul?__nexoraSpeedMul(0):(0));
        if (e.scrCd <= 0 && dist < 24 && !stag && e.atkT <= 0) { e.scrW = S.wind; e.scrCd = S.cd; AU.screamWind(1 / (1 + dist * 0.12), AU.panAt(e.x, e.z)); }
      }
    }
    if (e.type === 'courier') {
      e.fleeT -= dt; if (e.fleeT <= 0 || Math.hypot(e.fx - e.x, e.fz - e.z) < 0.8) pickFlee(e);
      tx = e.fx; tz = e.fz; wantFace = null;
    }
    if (e.type === 'bomber') {
      if (e.fuse > 0) { e.fuse -= dt; speed *= 0.5; if (e.fuse <= 0) { killEnemy(e, { src: 'self', dir: [0, 1, 0], knock: 8, noPts: true }); bomberBlast(e); return; } }
      else if (dist < d.boom.trigger && !dead) { e.fuse = d.boom.fuse; AU.fuse(); }
    } else if (d.range > 0 && !dead) {
      // melee
      if (e.atkT > 0) {
        e.atkT -= dt; speed *= 0.15;
        if (e.atkT <= 0) {
          e.strikeT = 0.2; e.cd = d.cd * (hasAff(e, 'swift') ? CFG.elite.swift.cd : 1) * (e.hasteT > 0 ? 0.7 : 1);
          if (e.type === 'boss') { addShake(0.7); burst(e.x + Math.sin(e.face) * 2, 0.1, e.z + Math.cos(e.face) * 2, 30, [0.35, 0.3, 0.25], 0, 5, 0.1, 0.8); AU.explosion(0.6); if (dist < 4) hurtPlayer(d.dmg * e.dmgMult, e.x, e.z); }
          else if (dist < d.range + 0.45) { if (onGen) genDamage(cr, d.dmg * e.dmgMult); else hurtPlayer(d.dmg * e.dmgMult, e.x, e.z); }
        }
      } else if (e.cd <= 0 && dist < d.range && !stag) { e.atkT = d.wind; AU.zAttack(1 / (1 + dist * 0.2), AU.panAt(e.x, e.z)); }
    }
    if (dist < d.range * 0.8 && e.type !== 'bomber') speed *= 0.2;
    // pacing: shamble in fast from range so fights start sooner (not spitters/screamers, who keep their distance, nor bosses)
    if (!dead && dist > CFG.closeIn.dist && !['spitter', 'boss', 'screamer', 'courier'].includes(e.type) && e.atkT <= 0) speed *= CFG.closeIn.mult;
    if (hasAff(e, 'swift')) speed *= CFG.elite.swift.speed;
    if (e.hasteT > 0) speed *= ENEMIES.screamer.scream.mult;
    if (stag) speed=(window.__nexoraSpeedMul?__nexoraSpeedMul(0):(0));
  }
  // steering
  let mx = tx - e.x, mz = tz - e.z; const ml = Math.hypot(mx, mz);
  if (ml > 0.05) { mx /= ml; mz /= ml; } else { mx = 0; mz = 0; }
  const k = Math.min(1, dt * 6);
  e.vx = lerp(e.vx, mx * speed, k); e.vz = lerp(e.vz, mz * speed, k);
  e.kx *= Math.exp(-dt * 7); e.kz *= Math.exp(-dt * 7);
  e.x += (e.vx + e.kx) * dt; e.z += (e.vz + e.kz) * dt;
  const preX = e.x, preZ = e.z;
  collideCircle(e, e.def.radius * 0.8);
  pushOutProps(e, e.def.radius * 0.8, e.room);
  // kicked into a wall: slam damage
  if (e.slamT > 0 && Math.hypot(e.kx, e.kz) > 2 && Math.hypot(e.x - preX, e.z - preZ) > 0.004) {
    e.slamT = 0; e.kx *= -0.2; e.kz *= -0.2; e.stagT = Math.max(e.stagT || 0, CFG.kick.stagger);
    AU.slam(); addShake(0.25); burst(e.x, 1.0 * e.scale, e.z, 14, [0.4, 0.37, 0.33], 0, 3, 0.06, 0.6);
    damageEnemy(e, CFG.kick.slamDmg * floorMult('hp'), { dir: [0, 1, 0], src: 'kick', knock: 0, at: [e.x, 1.4 * e.scale, e.z] });
    if (e.dead || e.deathT >= 0) return;
  }
  // keep off the player
  if (!e.idle) { const ddx = e.x - P.x, ddz = e.z - P.z, dd = Math.hypot(ddx, ddz), rr = e.def.radius + CFG.player.radius; if (dd < rr && dd > 1e-4) { e.x = P.x + ddx / dd * rr; e.z = P.z + ddz / dd * rr; } }
  const sp = Math.hypot(e.vx, e.vz);
  e.moveAmt = clamp(sp / Math.max(0.5, d.speed), 0, 1.2);
  if (wantFace == null) wantFace = sp > 0.1 ? Math.atan2(e.vx, e.vz) : e.face;
  let da = wantFace - e.face; while (da > Math.PI) da -= 2 * Math.PI; while (da < -Math.PI) da += 2 * Math.PI;
  if (e.type === 'shield') e.face += clamp(da, -d.turn * dt, d.turn * dt);     // the door is heavy: flank it
  else e.face += da * Math.min(1, dt * (e.type === 'boss' ? 3 : 7));
  e.ph += dt * sp * (RUNNERS.includes(e.type) ? 2.6 : 3.2) / e.scale;
  // langkah zombie spatial: bunyi tiap kaki menyentuh tanah, makin jauh makin pelan/redam
  if (!e.idle && sp > 0.35 && !e.crawl && !(e.sub > 0)) {
    const stp = Math.floor(e.ph / Math.PI);
    if (e._stepN !== stp) { if (e._stepN != null) AU.footstepAt(e.x, e.z, RUNNERS.includes(e.type) || sp > 3.2, e.type === 'boss' ? 1.5 : e.type === 'brute' ? 1.25 : 0.9); e._stepN = stp; }
  }
  poseWorld(e);
}
const RUNNERS = ['runner', 'leaper', 'courier'];

// ---------------------------------------------------------------------
//  v1.3 enemy helpers
// ---------------------------------------------------------------------
// where to walk next: straight at the target when it can be seen, else down the flow field toward the player
function pathTarget(e, gx, gz, dist) {
  if (dist < 3.5 || losTiles(e.x, e.z, gx, gz)) return [gx, gz, true];
  const W = G.L.W, cx = Math.floor(e.x), cz = Math.floor(e.z); let best = G.flow[cz * W + cx], bx = cx, bz = cz;
  for (let oz = -1; oz <= 1; oz++) for (let ox = -1; ox <= 1; ox++) {
    if (!ox && !oz) continue; const nx = cx + ox, nz = cz + oz;
    if (ox && oz && (blocks(G.L, cx + ox, cz) || blocks(G.L, cx, cz + oz))) continue;
    const v = G.flow[nz * W + nx]; if (v < best) { best = v; bx = nx; bz = nz; }
  }
  return [bx + 0.5, bz + 0.5, false];
}
// leaper: ballistic pounce aimed a little ahead of where the player is moving
function launchLeap(e) {
  const P = G.P, Lp = e.def.leap, T = clamp(Math.hypot(P.x - e.x, P.z - e.z) / Lp.speed, 0.35, 0.85);
  const tx = P.x + P.vx * T * 0.6, tz = P.z + P.vz * T * 0.6;
  e.lvx = (tx - e.x) / T; e.lvz = (tz - e.z) / T; e.avy = 0.5 * Lp.grav * T; e.ay = 0.01; e.air = true; e.hitDone = false;
  e.leapCd = Lp.cd; e.face = Math.atan2(e.lvx, e.lvz); AU.leap(AU.panAt(e.x, e.z));
  burst(e.x, 0.1, e.z, 8, [0.3, 0.27, 0.22], 0, 2, 0.06, 0.5);
}
function updateLeapAir(e, dt) {
  const P = G.P, Lp = e.def.leap;
  e.avy -= Lp.grav * dt; e.ay += e.avy * dt; e.x += e.lvx * dt; e.z += e.lvz * dt;
  const px = e.x, pz = e.z; collideCircle(e, e.def.radius * 0.8);
  if (Math.abs(e.x - px) + Math.abs(e.z - pz) > 1e-4) { e.lvx *= 0.3; e.lvz *= 0.3; }   // hit a wall: drop
  if (!e.hitDone && !P.dead && Math.hypot(P.x - e.x, P.z - e.z) < Lp.hitR && e.ay < 1.7) {
    e.hitDone = true; hurtPlayer(Lp.dmg * e.dmgMult, e.x - e.lvx, e.z - e.lvz);
    if (P.godT <= 0) { P.vx += e.lvx * 0.25; P.vz += e.lvz * 0.25; }
  }
  if (e.ay <= 0) {
    e.ay = 0; e.avy = 0; e.air = false; e.vx = e.vz = 0; e.stagT = Lp.land; e.atkT = 0;
    burst(e.x, 0.05, e.z, 10, [0.3, 0.27, 0.22], 0, 2.5, 0.07, 0.5); AU.landAt(e.x, e.z, e.type === 'boss' ? 1.5 : 1.15);
  }
  e.moveAmt = 0.2; poseWorld(e);
}
// screamer: buffs every zombie within 12 m
function doScream(e) {
  const S = e.def.scream, P = G.P, near = 1 / (1 + Math.hypot(P.x - e.x, P.z - e.z) * 0.1);
  AU.scream(near, AU.panAt(e.x, e.z)); addShake(0.25 * near);
  let n = 0;
  for (const m of G.enemies) if (m !== e && !m.dead && !m.idle && Math.hypot(m.x - e.x, m.z - e.z) < S.r) { m.hasteT = S.haste; n++; }
  for (let i = 0; i < 28; i++) { const a = i / 28 * 6.283; G.parts.push(mkPart(e.x, e.J[1], e.z, Math.cos(a) * 9, rnd(-0.5, 0.5), Math.sin(a) * 9, 0.55, 0.06, [1, 0.25, 0.2], 1, 0)); }
  e.strikeT = 0.3;
}
// courier: picks a free spot in its room far from the player, preferring ones it can run straight to
function pickFlee(e) {
  const P = G.P, L = G.L, r = e.room; let best = null, bs = -1e9;
  for (let i = 0; i < 24; i++) {
    const x = r.x0 + 1 + Math.floor(Math.random() * (r.x1 - r.x0 - 2)), z = r.z0 + 1 + Math.floor(Math.random() * (r.z1 - r.z0 - 2));
    if (blocks(L, x, z)) continue;
    const px = x + 0.5, pz = z + 0.5, s = Math.hypot(px - P.x, pz - P.z) - 0.25 * Math.hypot(px - e.x, pz - e.z) + (losTiles(e.x, e.z, px, pz) ? 5 : 0);
    if (s > bs) { bs = s; best = [px, pz]; }
  }
  if (!best) best = [r.cx, r.cz];
  e.fx = best[0]; e.fz = best[1]; e.fleeT = rnd(0.9, 1.5);
}
// burrower state machine. Returns true when it handled this frame entirely.
function digUpdate(e, dt, dist, stag) {
  const D = e.def.dig, P = G.P;
  if (!e.dig) { e.dig = 'sink'; AU.burrow(1 / (1 + dist * 0.15), AU.panAt(e.x, e.z)); }
  const st = e.dig;
  if (st === 'surface') {
    e.digT -= dt;
    if (e.digT <= 0 && dist > 3.5 && !stag && e.atkT <= 0) { e.dig = 'sink'; AU.burrow(1 / (1 + dist * 0.15), AU.panAt(e.x, e.z)); }
    return false;
  }
  if (st === 'sink') {
    e.sub = Math.min(1, e.sub + dt / D.sink); e.vx = e.vz = 0;
    if (Math.random() < 0.5) burst(e.x, 0.05, e.z, 1, [0.32, 0.26, 0.18], 0, 2, 0.07, 0.5);
    if (e.sub >= 1) e.dig = 'under';
  } else if (st === 'under' || st === 'warn') {
    const pt = pathTarget(e, P.x, P.z, dist); let mx = pt[0] - e.x, mz = pt[1] - e.z; const ml = Math.hypot(mx, mz) || 1;
    const sp = D.speed * (st === 'warn' ? 0.5 : 1) * (P.dead ? 0.2 : 1);
    e.vx = mx / ml * sp; e.vz = mz / ml * sp; e.x += e.vx * dt; e.z += e.vz * dt; collideCircle(e, e.def.radius * 0.8);
    e.face = Math.atan2(mx, mz);
    if (Math.random() < dt * (st === 'warn' ? 40 : 14)) G.parts.push(mkPart(e.x + rnd(-0.3, 0.3), 0.05, e.z + rnd(-0.3, 0.3), rnd(-1, 1), rnd(1.5, st === 'warn' ? 5 : 3), rnd(-1, 1), 0.6, rnd(0.04, 0.09), [0.32, 0.26, 0.18], 0, 9));
    if (st === 'under' && dist < D.emergeR && !P.dead) { e.dig = 'warn'; e.digT = D.warn; AU.rumble(); }
    else if (st === 'warn') {
      e.digT -= dt; if (dist < 6) addShake(dt * 0.8);
      if (e.digT <= 0) {
        e.dig = 'up'; e.sub = 0.9;
        burst(e.x, 0.1, e.z, 30, [0.32, 0.26, 0.18], 0, 6, 0.1, 0.9); AU.emerge(); addShake(0.35);
        if (Math.hypot(P.x - e.x, P.z - e.z) < D.r && !P.dead) { const god = P.godT > 0; hurtPlayer(D.dmg * e.dmgMult, e.x, e.z); if (!god) { P.vy = 4.5; P.onGround = false; } }
      }
    }
  } else if (st === 'up') {
    e.sub = Math.max(0, e.sub - dt / D.up); e.vx = e.vz = 0;
    if (e.sub <= 0) { e.dig = 'surface'; e.digT = D.surface; }
  }
  e.moveAmt = st === 'under' || st === 'warn' ? 0.8 : 0; e.ph += dt * 6;
  poseWorld(e);
  return true;
}
// explosions and shock traps drag a burrower out of the ground, stunned
function forceSurface(e) {
  if (e.type !== 'burrower' || !(e.dig === 'under' || e.dig === 'warn' || e.dig === 'sink')) return;
  e.dig = 'up'; e.sub = Math.min(e.sub, 0.6); e.stagT = e.def.dig.stun; e.digT = e.def.dig.surface;
  burst(e.x, 0.1, e.z, 16, [0.32, 0.26, 0.18], 0, 4, 0.08, 0.7); AU.emerge();
}
// per-frame elite effects
function eliteTick(e, dt) {
  if (hasAff(e, 'regen')) {
    e.regT -= dt;
    if (e.regT <= 0 && e.burnT <= 0 && e.hp < e.maxHp) { e.hp = Math.min(e.maxHp, e.hp + e.maxHp * CFG.elite.regen.pct * dt); if (Math.random() < dt * 6) G.parts.push(mkPart(e.x + rnd(-0.3, 0.3), rnd(0.4, 1.6) * e.scale, e.z + rnd(-0.3, 0.3), 0, 1, 0, 0.6, 0.04, AFF_COL.regen, 1, -0.5)); if (e.type === 'boss') UI.bossBar(e); }
  }
}

// --------------------------- pose -----------------------------------
const TMPJ = new Float32Array(NJ * 3);
function poseLocal(e, o) {
  const d = e.def, ph = e.ph, run = RUNNERS.includes(e.type);
  const crouch = e.leapW > 0 ? 1 - e.leapW / d.leap.wind : 0, air = e.air ? 1 : 0;
  const scr = e.scrW > 0 ? 1 - e.scrW / d.scream.wind : 0;
  const sp = air ? 0 : Math.min(1, e.moveAmt);
  const set = (j, x, y, z) => { o[j * 3] = x; o[j * 3 + 1] = y; o[j * 3 + 2] = z; };
  const st = 0.28 * sp * (run ? 1.5 : 1);
  const hipY = 0.92 - (run ? 0.06 : 0) + Math.abs(Math.sin(ph)) * 0.035 * sp - crouch * 0.32;
  set(J.LHIP, -0.12, hipY, 0); set(J.RHIP, 0.12, hipY, 0);
  const lz = Math.sin(ph) * st, ll = Math.max(0, Math.cos(ph)) * 0.18 * sp + air * 0.3, rl = Math.max(0, -Math.cos(ph)) * 0.18 * sp + air * 0.22;
  set(J.LFT, -0.13, 0.07 + ll, lz - air * 0.2); set(J.RFT, 0.13, 0.07 + rl, -lz - air * 0.3);
  set(J.LKN, -0.13, (hipY + 0.07 + ll) / 2 + 0.03, lz * 0.5 + 0.08 + ll * 0.6 + crouch * 0.18); set(J.RKN, 0.13, (hipY + 0.07 + rl) / 2 + 0.03, -lz * 0.5 + 0.08 + rl * 0.6 + crouch * 0.18);
  const wind = Math.max(e.atkT > 0 ? 1 - e.atkT / Math.max(0.01, d.wind) : 0, scr), strike = Math.max(e.strikeT > 0 ? e.strikeT / 0.2 : 0, air);
  const lean = d.lean + (run ? 0.1 * sp : 0) - e.flinch * 0.5 + strike * 0.25 - wind * 0.1 + (e.fuse > 0 ? 0.2 : 0) + crouch * 0.55 + air * 0.35 - scr * 0.35;
  const sw = Math.sin(ph * 0.5 + e.seed) * 0.05 * (0.5 + sp);
  const ny = hipY + 0.53 * Math.cos(lean), nz = 0.53 * Math.sin(lean);
  set(J.NECK, sw, ny, nz);
  set(J.LSH, -0.22 + sw, ny - 0.05, nz); set(J.RSH, 0.22 + sw, ny - 0.05, nz);
  const hl = lean + 0.15 + Math.sin(G.time * 1.1 + e.seed) * 0.12 - e.flinch * 0.6 - scr * 0.9;
  set(J.HEAD, sw + Math.sin(G.time * 0.7 + e.seed) * 0.05, ny + 0.17 * Math.cos(hl), nz + 0.17 * Math.sin(hl));
  for (const s of [-1, 1]) {
    const shI = s < 0 ? J.LSH : J.RSH, elI = s < 0 ? J.LEL : J.REL, haI = s < 0 ? J.LHA : J.RHA;
    const shx = o[shI * 3], shy = o[shI * 3 + 1], shz = o[shI * 3 + 2];
    if (run) {
      const swg = Math.sin(ph + (s < 0 ? 0 : Math.PI)) * 0.32 * sp;
      set(elI, shx + s * 0.06, shy - 0.25, shz + swg * 0.5 - 0.05); set(haI, shx + s * 0.05, shy - 0.42 + Math.abs(swg) * 0.3, shz + swg + 0.12);
      if (wind > 0 || strike > 0) { set(elI, shx + s * 0.02, shy + 0.1 * wind, shz + 0.25); set(haI, shx, shy + 0.3 * wind - 0.4 * strike, shz + 0.5 + strike * 0.2); }
    } else if (e.type === 'bomber') {
      set(elI, shx + s * 0.12, shy - 0.25, shz + 0.05); set(haI, shx + s * 0.14, shy - 0.5 + Math.sin(ph + s) * 0.04, shz + 0.1);
    } else {
      const sway = Math.sin(ph + s * 1.3) * 0.05;
      set(elI, shx + s * 0.03, shy - 0.05 + wind * 0.3 - strike * 0.25, shz + 0.27 - wind * 0.08 + strike * 0.1);
      set(haI, shx + s * 0.01, shy - 0.07 + sway + wind * 0.5 - strike * 0.55, shz + 0.55 - wind * 0.12 + strike * 0.15);
    }
  }
}
// legless crawl: chest on the ground, arms pulling forward, legs dragging behind
const TMPC = new Float32Array(NJ * 3);
function poseCrawl(e, o) {
  const ph = e.ph, set = (j, x, y, z) => { o[j * 3] = x; o[j * 3 + 1] = y; o[j * 3 + 2] = z; };
  const wind = e.atkT > 0 ? 1 - e.atkT / Math.max(0.01, e.def.wind) : 0, strike = e.strikeT > 0 ? e.strikeT / 0.2 : 0;
  const hipY = 0.2, lift = wind * 0.15;
  set(J.LHIP, -0.12, hipY, -0.05); set(J.RHIP, 0.12, hipY, -0.05);
  set(J.LKN, -0.15, 0.1, -0.42 + Math.sin(ph) * 0.03); set(J.RKN, 0.15, 0.1, -0.42 - Math.sin(ph) * 0.03);
  set(J.LFT, -0.17, 0.06, -0.8); set(J.RFT, 0.17, 0.06, -0.8);
  const ny = 0.34 + lift, nz = 0.48;
  set(J.NECK, 0, ny, nz); set(J.LSH, -0.2, ny - 0.03, nz - 0.03); set(J.RSH, 0.2, ny - 0.03, nz - 0.03);
  set(J.HEAD, 0, ny + 0.12 + lift * 0.5, nz + 0.12);
  for (const s of [-1, 1]) {
    const reach = Math.sin(ph + (s < 0 ? 0 : Math.PI)) * 0.18 + strike * 0.3;
    set(s < 0 ? J.LEL : J.REL, s * 0.3, 0.2 + lift, nz + 0.12 + reach * 0.5);
    set(s < 0 ? J.LHA : J.RHA, s * 0.26, 0.05 + Math.max(0, reach) * 0.15 + lift, nz + 0.38 + reach);
  }
}
function poseWorld(e) {
  poseLocal(e, TMPJ);
  if (e.crawlK > 0) { poseCrawl(e, TMPC); const k = e.crawlK; for (let i = 0; i < NJ * 3; i++) TMPJ[i] = lerp(TMPJ[i], TMPC[i], k); }
  const s = e.scale, c = Math.cos(e.face), sn = Math.sin(e.face), y0 = -(1 - e.rise) * 1.9 * s - (e.sub || 0) * 2.0 * s + (e.ay || 0), o = e.J;
  for (let j = 0; j < NJ; j++) {
    const lx = TMPJ[j * 3] * s, ly = TMPJ[j * 3 + 1] * s, lz = TMPJ[j * 3 + 2] * s;
    o[j * 3] = e.x + c * lx + sn * lz; o[j * 3 + 1] = ly + y0; o[j * 3 + 2] = e.z - sn * lx + c * lz;
  }
}

// ---------------------------------------------------------------------
//  Damage & death
// ---------------------------------------------------------------------
function damageEnemy(e, dmg, o) {
  if (e.dead || e.deathT >= 0 || e.idle) return;
  if (e.type === 'boss' && e.boss) { dmg = bossFilter(e, dmg, o); if (dmg <= 0) return; }
  // bulwark: explosions, knife and kicks from in front mostly hit the door
  if (o.from && ['explode', 'knife', 'kick', 'shock'].includes(o.src) && guardFront(e, o.from[0], o.from[1])) {
    dmg *= e.def.guard.frontMult; if (!o.silent && o.at) burst(o.at[0], o.at[1], o.at[2], 5, [1, 0.85, 0.5], 1, 3, 0.025, 0.2);
  }
  if (hasAff(e, 'armored') && !o.head) dmg *= CFG.elite.armored.taken;
  if (hasAff(e, 'regen')) e.regT = CFG.elite.regen.delay;
  // legendary Executioner: knife or kick finishes a crawling zombie outright
  if (G.P && G.P.perks.executioner && e.crawl && (o.src === 'knife' || o.src === 'kick') && e.type !== 'boss') { dmg = Math.max(dmg, e.hp + 1); o.exec = true; }
  e.hp -= dmg;
  if (!o.silent) {
    if (e.flash < -0.07) e.flash = 0.05;
    if (dmg >= e.def.flinch) e.flinch = Math.min(1, e.flinch + 0.6);
    const kb = (o.knock || 0) / e.def.mass;
    e.kx += o.dir[0] * kb; e.kz += o.dir[2] * kb;
    if (o.at) blood(o.at[0], o.at[1], o.at[2], o.dir, o.head || o.weak ? 14 : 8);
    if (SET.dmgNums && o.at) UI.dmgNum(o.at[0], o.at[1] + 0.3, o.at[2], dmg, o.head || o.weak);
    if (o.src === 'gun' || o.src === 'knife' || o.src === 'chain' || o.src === 'kick') UI.hitmark(o.head || o.weak ? 'head' : 'hit');
    if (o.head || o.weak) AU.headshot(); else if (o.src !== 'knife' && o.src !== 'kick') AU.hit();
    if (e.type === 'boss') UI.bossBar(e);
  }
  // weak spot: a popped pustule sets a bomber off on the spot (still counts as your kill)
  if (o.weak && e.type === 'bomber') {
    e.hp = 0; e.dead = false; finishKill(e, o); bomberBlast(e);
    G.fx.flash = Math.max(G.fx.flash, 0.2); G.fx.flashC = [1, 0.7, 0.3]; return;
  }
  // legs: enough damage below the hips and the zombie drops to a crawl
  if (o.leg && !e.crawl && !['boss', 'shield', 'courier'].includes(e.type) && !e.air && e.hp > 0) {
    e.legDmg = (e.legDmg || 0) + dmg;
    if (e.legDmg >= e.maxHp * (e.type === 'brute' ? CFG.limbs.legFracBrute : CFG.limbs.legFrac)) {
      e.crawl = true; e.crawlK = e.crawlK || 0; e.atkT = 0; AU.crawl();
      blood(e.x, 0.5 * e.scale, e.z, [0, 1, 0], 16);
    }
  }
  if (e.hp <= 0) { if (e.type === 'boss' && bossOnZero(e, o)) return; killEnemy(e, o); }
}
function igniteEnemy(e, b) { if (e.dead) return; e.burnT = Math.max(e.burnT, b.t); e.burnDps = Math.max(e.burnDps, b.dps); }
function chainFrom(src, ch, base) {
  let cur = src; const hitSet = new Set([src]);
  for (let i = 0; i < ch.n; i++) {
    let best = null, bd = ch.r;
    for (const e of G.enemies) { if (hitSet.has(e) || !targetable(e)) continue; const d = Math.hypot(e.x - cur.x, e.z - cur.z); if (d < bd) { bd = d; best = e; } }
    if (!best) break;
    hitSet.add(best);
    const a = [cur.x, cur.J[J.NECK * 3 + 1], cur.z], b = [best.x, best.J[J.NECK * 3 + 1], best.z];
    lightning(a, b);
    damageEnemy(best, base * ch.frac, { dir: norm3([b[0] - a[0], 0, b[2] - a[2]]), head: false, src: 'chain', knock: 2, at: b });
    cur = best;
  }
}
function lightning(a, b) {
  let p = a.slice(); const n = 5;
  for (let i = 1; i <= n; i++) {
    const q = i === n ? b.slice() : [lerp(a[0], b[0], i / n) + rnd(-0.3, 0.3), lerp(a[1], b[1], i / n) + rnd(-0.3, 0.3), lerp(a[2], b[2], i / n) + rnd(-0.3, 0.3)];
    G.tracers.push({ a: p, b: q, life: 0.12, max: 0.12, c: [0.55, 0.8, 1], w: 0.025 }); p = q;
  }
  if (G.dlights.length < 4) G.dlights.push({ x: b[0], y: b[1], z: b[2], r: 0.35, g: 0.55, b: 0.9, rad: 5, life: 0.1, max: 0.1 });
}

function killEnemy(e, o) {
  if (e.dead || e.deathT >= 0) return;
  if (e.type === 'bomber' && o.src !== 'self') { // shot bombers pop shortly after
    e.deathT = ENEMIES.bomber.boom.deathDelay; e.killOpts = o; e.hp = 0; return;
  }
  finishKill(e, o);
}
function finishKill(e, o) {
  e.dead = true;
  const P = G.P, st = G.run.stats, head = !!o.head, knife = o.src === 'knife';
  if (!o.noPts && !e.idle) {
    let pts = e.def.pts * (head ? CFG.headPtsMult : 1) + (knife ? CFG.knifeKillBonus : 0);
    if (e.aff) pts *= CFG.elite.ptsMult;
    if (e.mini) pts *= 0.5;
    if (o.exec) pts *= 2;
    pts = Math.round(pts * (1 + 0.15 * perkEff('bounty')) * comboKill());
    if (pts > 0) addPoints(pts);
    st.kills++; if (head) st.heads++; if (knife) st.knifeKills++; if (e.aff) { st.elites = (st.elites || 0) + 1; META.elites = (META.elites || 0) + 1; }
    if (o.src === 'gun' || o.src === 'knife' || o.src === 'chain' || o.src === 'kick') UI.hitmark('kill');
    // healing perks
    if (head && P.perks.leech) P.hp = Math.min(P.maxHp, P.hp + 2 * perkEff('leech'));
    if (knife && P.perks.blood) P.hp = Math.min(P.maxHp, P.hp + 4 * perkEff('blood'));
    if (knife && P.knife.mythic) P.hp = Math.min(P.maxHp, P.hp + KNIFE.mythic.heal);
    // drops
    if (e.type !== 'boss' && e.type !== 'courier') rollDrops(e);
    if (e.aff) eliteDrops(e);
    // legendaries
    if (head && P.perks.boomhead && o.src === 'gun') { const B = CFG.legend.boomhead, h = e.J; explode(h[0], h[1], h[2], B.r, B.base + B.perFloor * G.run.floor, true, 0.8); }
    if (P.perks.dashammo && P.dashT > 0) { const w = curGun(); if (w) { const s = wstat(w), add = Math.max(2, Math.ceil(s.mag * CFG.legend.dashammo.frac)); if (w.mag < s.mag) { w.mag = Math.min(s.mag, w.mag + add); AU.refund(); } } }
  }
  if (e.type === 'courier') huntChest(e);
  if (hasAff(e, 'volatile')) { const V = CFG.elite.volatile; explodeHostile(e.x, 1, e.z, V.r, V.pdmg * e.dmgMult, V.zdmg); }
  if (hasAff(e, 'split') && !e.mini && G.combatRoom && e.room === G.combatRoom) splitSpawn(e);
  AU.kill();
  if (head || e.type === 'brute') G.hitstop = Math.max(G.hitstop, e.type === 'brute' ? CFG.hitstopBig : CFG.hitstopHead);
  if (head) { const h = e.J; burst(h[0], h[1], h[2], 26, [0.55, 0.03, 0.03], 0, 5, 0.06, 1.2); burst(h[0], h[1], h[2], 6, e.def.col.skin, 0, 4, 0.07, 1.5); }
  makeRagdoll(e, o);
  if (e.type === 'boss') {
    UI.bossBar(null);
    for (const m of G.enemies) if (m !== e && !m.dead) { m.dead = true; makeRagdoll(m, { dir: [0, 1, 0], knock: 2 }); }
    explode(e.x, 2, e.z, 6, 0, true, 1.5);
    if (G.run.mode === 'endless' || G.run.floor < CFG.floors) {
      // endless: the boss is a checkpoint, not the end. Bonus points, then the room clears normally.
      G.slowmo = 1.5; st.bosses = (st.bosses || 0) + 1;
      const cyc = Math.max(1, Math.floor(G.run.floor / ENDLESS.bossEvery));
      addPoints(Math.round(ENDLESS.bossClearPts * cyc * (1 + 0.15 * perkEff('bounty'))));
      UI.toast(t('boss_down'), 'gold', 3);
    } else { G.state = 'victory'; G.endT = 0; G.slowmo = 2.5; AU.setMode('none'); }
  }
}
function rollDrops(e) {
  const P = G.P, D = CFG.drop, pk = P.perks;
  let cap = 0, have = 0; for (const w of P.weapons) if (w) { const s = wstat(w); cap += s.reserveMax + s.mag; have += w.reserve + w.mag; }
  const pAm = D.ammo + 0.04 * (pk.scav || 0) + 0.02 * upLv('scrounge') +(cap && have / cap < D.ammoPityBelow ? D.ammoPity : 0);
  let pHp;try{__nexoraSrc.reg('god',function(){return pHp;},function(v){pHp=/*nexora*/v;},'pHp');}catch(e){}pHp=D.hp + 0.03 * (pk.medic || 0) + (P.hp / P.maxHp < D.hpPityBelow ? D.hpPity : 0);
  if (e.type === 'brute') { spawnPickup('ammo', e.x, e.z); return; }
  const r = Math.random();
  if (r < pHp) spawnPickup('hp', e.x, e.z); else if (r < pHp + pAm) spawnPickup('ammo', e.x, e.z);
}
function spawnPickup(kind, x, z, fromClear) { G.pickups.push({ kind, x, z, y: 0.4, t: 0, life: CFG.drop.life, vy: fromClear ? 0 : 3, by: 0.4 }); }

// ---------------------------------------------------------------------
//  Ragdolls (verlet)
// ---------------------------------------------------------------------
function makeRagdoll(e, o) {
  const p = new Float32Array(e.J), q = new Float32Array(NJ * 3);
  const dt = 1 / 120, dir = o.dir || [0, 0, 0], kn = (o.knock || 3) * (e.type === 'boss' ? 0.3 : 1);
  for (let j = 0; j < NJ; j++) {
    q[j * 3] = p[j * 3] - (e.vx + e.kx * 0.5) * dt; q[j * 3 + 1] = p[j * 3 + 1]; q[j * 3 + 2] = p[j * 3 + 2] - (e.vz + e.kz * 0.5) * dt;
  }
  const c = { p, q, def: e.def, type: e.type, scale: e.scale, headless: !!o.head, age: 0, burn: e.burnT > 0 ? 2 : 0, fount: o.head ? 1.2 : 0,
    len: STICKS.map(s => Math.hypot(p[s[0] * 3] - p[s[1] * 3], p[s[0] * 3 + 1] - p[s[1] * 3 + 1], p[s[0] * 3 + 2] - p[s[1] * 3 + 2])) };
  // impulse: strongest on the struck region, a share to the whole body so it topples
  const hitJ = o.head ? J.HEAD : J.NECK;
  for (let j = 0; j < NJ; j++) {
    const w = j === hitJ ? 1 : (j <= J.RHA ? 0.6 : 0.3);
    const up = o.src === 'explode' ? kn * 0.8 : 0.6;
    q[j * 3] -= dir[0] * kn * w * dt * 1.1; q[j * 3 + 1] -= (dir[1] * kn + up) * w * dt; q[j * 3 + 2] -= dir[2] * kn * w * dt * 1.1;
  }
  G.corpses.push(c);
  while (G.corpses.length > CFG.maxCorpses) G.corpses.shift();
  return c;
}
function impulseCorpse(c, j, vx, vy, vz) {
  const dt = 1 / 120; c.q[j * 3] -= vx * dt; c.q[j * 3 + 1] -= vy * dt; c.q[j * 3 + 2] -= vz * dt;
  for (let k = 0; k < NJ; k++) if (k !== j) { c.q[k * 3] -= vx * dt * 0.3; c.q[k * 3 + 1] -= vy * dt * 0.3; c.q[k * 3 + 2] -= vz * dt * 0.3; }
}
function updateCorpses(dt) {
  const steps = Math.max(1, Math.min(4, Math.round(dt * 120))), h = dt / steps, L = G.L;
  for (let i = G.corpses.length - 1; i >= 0; i--) {
    const c = G.corpses[i]; c.age += dt;
    if (c.age >= CFG.corpseLife) { G.corpses.splice(i, 1); continue; }
    const sinking = c.age > CFG.corpseLife - 1.5;
    if (c.fount > 0) { c.fount -= dt; if (Math.random() < 0.7) { const n = J.NECK * 3; G.parts.push(mkPart(c.p[n], c.p[n + 1], c.p[n + 2], rnd(-1, 1), rnd(1, 3), rnd(-1, 1), 0.8, 0.04, [0.5, 0.02, 0.02], 0, 9, true)); } }
    if (c.burn > 0) { c.burn -= dt; if (Math.random() < 0.4) { const j = Math.floor(Math.random() * NJ) * 3; G.parts.push(mkPart(c.p[j], c.p[j + 1], c.p[j + 2], 0, 2, 0, 0.5, 0.05, [1, 0.5, 0.1], 1, -1)); } }
    const p = c.p, q = c.q, rad = 0.07 * c.scale;
    for (let s = 0; s < steps; s++) {
      for (let j = 0; j < NJ * 3; j += 3) {
        const vx = (p[j] - q[j]) * 0.995, vy = (p[j + 1] - q[j + 1]) * 0.995, vz = (p[j + 2] - q[j + 2]) * 0.995;
        q[j] = p[j]; q[j + 1] = p[j + 1]; q[j + 2] = p[j + 2];
        p[j] += vx; p[j + 1] += vy - 18 * h * h; p[j + 2] += vz;
      }
      for (let it = 0; it < 4; it++) {
        for (let k = 0; k < STICKS.length; k++) {
          const a = STICKS[k][0] * 3, b = STICKS[k][1] * 3;
          const dx = p[b] - p[a], dy = p[b + 1] - p[a + 1], dz = p[b + 2] - p[a + 2], d = Math.hypot(dx, dy, dz) || 1e-6;
          const diff = (d - c.len[k]) / d * 0.5;
          p[a] += dx * diff; p[a + 1] += dy * diff; p[a + 2] += dz * diff; p[b] -= dx * diff; p[b + 1] -= dy * diff; p[b + 2] -= dz * diff;
        }
        for (let j = 0; j < NJ * 3; j += 3) {
          if (!sinking && p[j + 1] < rad) { p[j + 1] = rad; const fr = 0.82; q[j] = p[j] - (p[j] - q[j]) * fr; q[j + 2] = p[j + 2] - (p[j + 2] - q[j + 2]) * fr; q[j + 1] = p[j + 1]; }
          const tx = Math.floor(p[j]), tz = Math.floor(p[j + 2]);
          if (blocks(L, tx, tz) && p[j + 1] < tileHeight(L, tx, tz)) {
            const l = p[j] - tx, r = tx + 1 - p[j], t = p[j + 2] - tz, b = tz + 1 - p[j + 2], m = Math.min(l, r, t, b);
            if (m === l) p[j] = tx - 0.01; else if (m === r) p[j] = tx + 1.01; else if (m === t) p[j + 2] = tz - 0.01; else p[j + 2] = tz + 1.01;
            q[j] = p[j]; q[j + 2] = p[j + 2];
          }
        }
      }
      if (sinking) for (let j = 1; j < NJ * 3; j += 3) { p[j] -= 0.5 * h; q[j] = p[j]; }
    }
  }
}

// ---------------------------------------------------------------------
//  Explosions, projectiles, particles
// ---------------------------------------------------------------------
function explode(x, y, z, r, dmg, friendly, size) {
  const P = G.P;
  for (const e of G.enemies) {
    if (e.dead || e.rise < 0.5 || e.idle) continue;
    if ((e.sub || 0) > 0.5) { if (Math.hypot(e.x - x, e.z - z) < r + 1) forceSurface(e); continue; }   // blasts dig burrowers out
    const d = Math.hypot(e.x - x, (e.J[J.NECK * 3 + 1] * 0.6) - y, e.z - z);
    if (d < r + e.def.radius && dmg > 0) {
      const f = lerp(1, 0.3, clamp(d / r, 0, 1));
      damageEnemy(e, dmg * f, { dir: norm3([e.x - x, 0.6, e.z - z]), head: false, src: 'explode', knock: 10 * f, at: [e.x, 1.2 * e.scale, e.z], from: [x, z] });
    }
  }
  propsBlast(x, z, r);
  for (const c of G.corpses) {
    for (let j = 0; j < NJ; j++) { const dx = c.p[j * 3] - x, dy = c.p[j * 3 + 1] - y, dz = c.p[j * 3 + 2] - z, d = Math.hypot(dx, dy, dz); if (d < r * 1.5) { const f = (1 - d / (r * 1.5)) * 9 / (d || 1); c.q[j * 3] -= dx * f / 120; c.q[j * 3 + 1] -= (dy * f + 6 * (1 - d / (r * 1.5))) / 120; c.q[j * 3 + 2] -= dz * f / 120; } }
  }
  if (!friendly) { const d = Math.hypot(P.x - x, P.z - z); if (d < r) hurtPlayer(dmg * lerp(1, 0.3, d / r), x, z); }
  const s = size || 1, near = clamp(1 - Math.hypot(P.x - x, P.z - z) / 25, 0, 1);
  burst(x, y, z, Math.round(26 * s), [1, 0.6, 0.15], 1, 8 * s, 0.09 * s, 0.5);
  burst(x, y, z, Math.round(14 * s), [1, 0.9, 0.5], 1, 5 * s, 0.06 * s, 0.3);
  for (let i = 0; i < 10 * s; i++) G.parts.push(mkPart(x + rnd(-0.5, 0.5), y + rnd(0, 0.5), z + rnd(-0.5, 0.5), rnd(-1.5, 1.5), rnd(1, 3), rnd(-1.5, 1.5), rnd(1, 1.8), 0.25 * s, [0.2, 0.19, 0.18], 0, -0.3));
  if (G.dlights.length < 4) G.dlights.push({ x, y: y + 0.5, z, r: 1.1, g: 0.7, b: 0.25, rad: 7 * s + 3, life: 0.22, max: 0.22 });
  addShake(0.3 + near * 0.6 * s); const _ed = Math.hypot(P.x - x, P.z - z); AU.explosion(near, AU.panAt(x, z), Math.max(500, 10000 / (1 + _ed * 0.45)));
  if (Math.random() < 0.8) G.decals.push({ x, z, s: r * 0.35, c: [0.08, 0.07, 0.06] }); if (G.decals.length > 100) G.decals.shift();
}
function bomberBlast(e) { const b = ENEMIES.bomber.boom; explodeHostile(e.x, 1, e.z, b.r, b.dmg * e.dmgMult, b.zdmg * floorMult('hp')); }
function explodeHostile(x, y, z, r, pdmg, zdmg) {
  // damages zombies with zdmg, player with pdmg
  for (const e of G.enemies) {
    if (e.dead || e.deathT >= 0 || e.rise < 0.5 || (e.sub || 0) > 0.5) continue; const d = Math.hypot(e.x - x, e.z - z);
    if (d < r + e.def.radius) damageEnemy(e, zdmg * lerp(1, 0.3, clamp(d / r, 0, 1)), { dir: norm3([e.x - x, 0.6, e.z - z]), src: 'explode', hostile: true, knock: 9, at: [e.x, 1.2, e.z], from: [x, z] });
  }
  explode(x, y, z, r, 0, true, 1.2);
  const P = G.P, d = Math.hypot(P.x - x, P.z - z); if (d < r) hurtPlayer(pdmg * lerp(1, 0.3, d / r), x, z);
}

function updateProjectiles(dt) {
  const P = G.P, L = G.L;
  for (let i = G.projs.length - 1; i >= 0; i--) {
    const p = G.projs[i]; p.life -= dt;
    if (p.kind === 'hgren') { if (updateHGren(p, dt)) G.projs.splice(i, 1); continue; }
    p.vy -= p.grav * dt; const nx = p.x + p.vx * dt, ny = p.y + p.vy * dt, nz = p.z + p.vz * dt;
    let hit = p.life <= 0 || ny <= 0.05 || ny >= CFG.wallH || (blocks(L, Math.floor(nx), Math.floor(nz)) && ny < tileHeight(L, Math.floor(nx), Math.floor(nz)));
    if (p.kind === 'gren' || p.kind === 'bomblet') {
      if (Math.random() < 0.6) G.parts.push(mkPart(p.x, p.y, p.z, 0, 0.5, 0, 0.5, 0.06, [0.35, 0.33, 0.3], 0, -0.2));
      for (const e of G.enemies) if (!hit && targetable(e) && Math.hypot(e.x - nx, e.z - nz) < e.def.radius + 0.15 && ny < e.J[1] + 0.2) hit = true;
      if (hit) {
        explode(p.x, Math.max(0.3, p.y), p.z, p.r, p.dmg, true, p.kind === 'bomblet' ? 0.7 : 1.3);
        if (p.fx && p.fx.cluster) { const C = p.fx.cluster; for (let k = 0; k < C.n; k++) { const a = Math.random() * 6.28; G.projs.push({ kind: 'bomblet', x: p.x, y: Math.max(0.5, p.y), z: p.z, vx: Math.cos(a) * 4, vy: 5, vz: Math.sin(a) * 4, grav: 14, life: 2, dmg: p.dmg * C.frac, r: C.r, fx: null }); } }
        G.projs.splice(i, 1); continue;
      }
    } else if (p.kind === 'acid') {
      if (Math.random() < 0.5) G.parts.push(mkPart(p.x, p.y, p.z, rnd(-0.3, 0.3), 0, rnd(-0.3, 0.3), 0.4, 0.04, [0.5, 1, 0.2], 1, 4));
      const ey = P.y + 1.0;
      if (!P.dead && Math.hypot(P.x - nx, P.z - nz) < 0.6 && Math.abs(ny - ey) < 1.0) { hurtPlayer(p.dmg, p.x - p.vx, p.z - p.vz); G.fx.flash = 0.25; G.fx.flashC = [0.3, 0.8, 0.1]; AU.splat(); G.projs.splice(i, 1); continue; }
      if (hit) { burst(p.x, Math.max(0.1, p.y), p.z, 10, [0.45, 0.9, 0.15], 1, 2.5, 0.05, 0.5); AU.splat(); G.projs.splice(i, 1); continue; }
    }
    p.x = nx; p.y = ny; p.z = nz;
  }
}

function mkPart(x, y, z, vx, vy, vz, life, s, c, e, g, stick) { return { x, y, z, vx, vy, vz, life, max: life, s, c, e, g: g == null ? 9 : g, stick }; }
function burst(x, y, z, n, c, e, spd, s, life, nrm) {
  for (let i = 0; i < n; i++) {
    let vx = rnd(-1, 1) * spd, vy = rnd(-0.3, 1) * spd, vz = rnd(-1, 1) * spd;
    if (nrm) { vx += nrm[0] * spd; vy += nrm[1] * spd; vz += nrm[2] * spd; }
    G.parts.push(mkPart(x, y, z, vx, vy, vz, (life || 0.6) * rnd(0.6, 1.2), (s || 0.04) * rnd(0.6, 1.3), c, e, e ? 4 : 9));
  }
  if (G.parts.length > 320) G.parts.splice(0, G.parts.length - 320); if (G.tracers.length > 36) G.tracers.splice(0, G.tracers.length - 36); if (G.dlights.length > 4) G.dlights.splice(0, G.dlights.length - 4);
}
function blood(x, y, z, dir, n) {
  for (let i = 0; i < n; i++) {
    const sp = rnd(1, 4);
    G.parts.push(mkPart(x, y, z, dir[0] * sp + rnd(-1.2, 1.2), dir[1] * sp + rnd(0, 2), dir[2] * sp + rnd(-1.2, 1.2), rnd(0.5, 1.1), rnd(0.025, 0.06), [rnd(0.35, 0.55), 0.02, 0.02], 0, 9, true));
  }
}
function updateParticles(dt) {
  const A = G.parts;
  for (let i = A.length - 1; i >= 0; i--) {
    const p = A[i]; p.life -= dt; if (p.life <= 0) { A.splice(i, 1); continue; }
    p.vy -= p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
    if (p.y < 0.01 && p.g > 0) {
      p.y = 0.01; p.vx *= 0.3; p.vz *= 0.3; p.vy *= -0.2;
      if (p.stick) { p.stick = false; if (Math.random() < 0.12) { G.decals.push({ x: p.x, z: p.z, s: rnd(0.12, 0.35), c: [rnd(0.25, 0.4), 0.02, 0.02] }); if (G.decals.length > 100) G.decals.shift(); } }
    }
  }
  for (let i = G.tracers.length - 1; i >= 0; i--) { G.tracers[i].life -= dt; if (G.tracers[i].life <= 0) G.tracers.splice(i, 1); }
  for (let i = G.dlights.length - 1; i >= 0; i--) { G.dlights[i].life -= dt; if (G.dlights[i].life <= 0) G.dlights.splice(i, 1); }
  for (let i = G.casings.length - 1; i >= 0; i--) {
    const c = G.casings[i]; c.life -= dt; if (c.life <= 0) { G.casings.splice(i, 1); continue; }
    c.vy -= 14 * dt; c.x += c.vx * dt; c.y += c.vy * dt; c.z += c.vz * dt;
    if (c.y < 0.02) { c.y = 0.02; if (c.vy < -1) { c.vy *= -0.4; } else c.vy = 0; c.vx *= 0.6; c.vz *= 0.6; }
  }
  for (let i = G.pickups.length - 1; i >= 0; i--) {
    const k = G.pickups[i]; k.t += dt; if (k.t > k.life) { G.pickups.splice(i, 1); continue; }
    if (k.vy) { k.vy -= 12 * dt; k.by += k.vy * dt; if (k.by < 0.4) { k.by = 0.4; k.vy = 0; } }
  }
}
