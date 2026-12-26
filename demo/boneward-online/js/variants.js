'use strict';
// =====================================================================
//  v1.3: room variants (blackout, toxic, defend, hunt, hazards),
//  room props (explosive barrels, shock traps, gas, generator),
//  elite rewards and legendary perk effects.
// =====================================================================
const fScale = (k) => floorMult(k === CFG.dmgScale ? 'dmg' : 'hp');   // per-floor multiplier, k = CFG.hpScale or dmgScale

// ---------------------------------------------------------------------
//  Room variants
// ---------------------------------------------------------------------
function varStart(room) {
  const V = CFG.variant, f = G.run.floor, v = room.variant;
  UI.toast(VAR_ICON[v] + ' ' + t('var_' + v) + ' — ' + t('vard_' + v), 'gold', 4);
  if (v === 'defend') {
    const g = room.gen; g.hp = g.maxHp = V.defend.genHp + V.defend.genHpPerFloor * f;
    room.defT = V.defend.time; room.defCap = Math.min(CFG.maxAlive, V.defend.capBase + V.defend.capPerFloor * f);
    room.total = 9999; room.waveCap = 9999; room.wave = 2; room.queue = []; room.defWon = false;
    AU.genHum();
  } else if (v === 'hunt') {
    const n = Math.max(3, Math.ceil(room.total * V.hunt.countMult));
    room.queue.length = n; room.total = n; room.waveCap = Math.ceil(n * CFG.wave1Frac);
    const sp = findSpawn(room, 12), e = spawnEnemy('courier', sp[0], sp[1], room, {});
    e.fleeT = 0; room.courier = e; room.huntT = V.hunt.time;
  }
}
function varClearMult(room) {
  const V = CFG.variant;
  if (room.variant === 'blackout') return V.blackout.ptsMult;
  if (room.variant === 'toxic') return V.toxic.ptsMult;
  if (room.variant === 'defend' && room.defWon) return V.defend.ptsMult;
  return 1;
}
function varCleared(room) {
  if (room.gas && room.gas.length) { for (const g of room.gas) burst(g.x, 0.2, g.z, 14, [0.6, 0.75, 0.55], 0, 2.5, 0.12, 1.2); room.gas = []; AU.vent(); }
  if (room.variant === 'blackout') { AU.powerOn(); UI.toast(t('var_power'), 'info', 2); }
  room.courier = null;
}
function genDamage(room, dmg) {
  const g = room.gen; if (!g || g.hp <= 0) return;
  g.hp -= dmg; g.hitT = 0.15; AU.genHit();
  burst(g.x + rnd(-0.8, 0.8), 1.3, g.z + rnd(-0.8, 0.8), 6, [1, 0.8, 0.4], 1, 3, 0.03, 0.3);
  if (g.hp <= 0) {
    g.hp = 0; room.defCap = 0; room.total = room.spawned; room.defT = 0;
    explode(g.x, 1.2, g.z, 2.5, 0, true, 1.2); AU.genDown();
    UI.toast(t('var_gen_lost'), 'bad', 3);
  } else if (g.hp < g.maxHp * 0.3 && !g.warned) { g.warned = true; UI.toast(t('var_gen_low'), 'bad', 2); }
}
// Defend: the timer ran out with the generator alive -> power surge kills the room
function defendSurge(c) {
  c.defCap = 0; c.total = c.spawned; c.defWon = true;
  UI.toast(t('var_surge'), 'gold', 3); AU.surge(); G.fx.flash = 0.6; G.fx.flashC = [0.5, 0.8, 1]; addShake(0.5);
  const g = c.gen;
  for (const e of G.enemies.slice()) {
    if (e.dead || e.idle || e.deathT >= 0 || e.room !== c) continue;
    lightning([g.x, 2.2, g.z], [e.x, e.J[J.NECK * 3 + 1], e.z]);
    e.hp = 0; finishKill(e, { src: 'zap', dir: norm3([e.x - g.x, 0.5, e.z - g.z]), knock: 6 });   // bombers fizzle instead of blowing up
  }
}
function courierEscape(c) {
  const e = c.courier; c.courier = null; if (!e || e.dead) return;
  burst(e.x, 0.3, e.z, 30, [0.32, 0.26, 0.18], 0, 5, 0.1, 0.9); AU.escape();
  e.dead = true; UI.toast(t('var_hunt_lost'), 'bad', 2.5);
}
function huntChest(e) {
  const r = e.room; if (r) r.courier = null;
  G.pickups.push({ kind: 'chest', x: e.x, z: e.z, y: 0.4, t: 0, life: 120, vy: 3, by: 0.4 });
  UI.toast(t('var_hunt_drop'), 'gold', 2.5); AU.chest();
}
function openChest() {
  const P = G.P, V = CFG.variant.hunt;
  const pts = Math.round(V.pts * G.run.floor * (1 + 0.15 * perkEff('bounty')));
  addPoints(pts); giveAmmo(1); P.hp = Math.min(P.maxHp, P.hp + V.heal);
  AU.mythic(); G.fx.flash = 0.4; G.fx.flashC = [1, 0.85, 0.4];
  UI.toast(t('var_chest', pts, V.heal), 'gold', 3);
}

function updateVariants(dt) {
  const P = G.P, L = G.L, c = G.combatRoom, H = CFG.variant.hazards;
  // toxic gas: hurts you while the room is uncleared; zombies don't mind
  const r = G.curRoom;
  if (r && r.gas && r.gas.length && r.state !== 'cleared' && !P.dead) {
    let inGas = false; for (const g of r.gas) if (Math.hypot(P.x - g.x, P.z - g.z) < g.r) { inGas = true; break; }
    if (inGas) {
      G.gasAcc = (G.gasAcc || 0) + CFG.variant.toxic.dps * fScale(CFG.dmgScale) * dt;
      G.fx.flash = Math.max(G.fx.flash, 0.12); G.fx.flashC = [0.25, 0.7, 0.1];
      if (G.gasAcc >= 4) { const a = G.gasAcc; G.gasAcc = 0; AU.gasTick(); hurtPlayer(a); }
    }
  }
  const vis = G.visRooms, plAcc = { v: 0 };
  for (const rm of L.rooms) {
    if (vis && !vis.has(rm.id)) continue;
    if (rm.gas && rm.gas.length && rm.state !== 'cleared') for (const g of rm.gas) if (Math.random() < dt * 3) G.parts.push(mkPart(g.x + rnd(-g.r, g.r) * 0.6, 0.1, g.z + rnd(-g.r, g.r) * 0.6, rnd(-0.2, 0.2), rnd(0.25, 0.6), rnd(-0.2, 0.2), 1.6, rnd(0.06, 0.12), [0.4, 0.95, 0.25], 0.6, -0.12));
    if (rm.barrels) for (const b of rm.barrels) if (b.alive && b.fuse >= 0) { b.fuse -= dt; if (b.fuse < 0) blowBarrel(b); }
    if (rm.traps) for (const tr of rm.traps) {
      if (tr.cd > 0) tr.cd -= dt;
      if (tr.on > 0) {
        tr.on -= dt;
        for (const e of G.enemies) {
          if (e.dead || e.idle || e.rise < 0.5 || Math.hypot(e.x - tr.x, e.z - tr.z) > H.trapR) continue;
          if (e.sub > 0.5) { forceSurface(e); continue; }
          e.flash = 0.05; if (e.type !== 'boss') { e.stagT = Math.max(e.stagT || 0, 0.15); e.atkT = 0; }
          damageEnemy(e, H.trapDps * fScale(CFG.hpScale) * dt, { src: 'zap', silent: true, dir: [0, 1, 0], knock: 0 });
          if (Math.random() < dt * 8) lightning([tr.x, 1.55, tr.z], [e.x, e.J[J.NECK * 3 + 1], e.z]);
        }
        if (Math.random() < dt * 10) { const a = Math.random() * 6.283, d = Math.random() * H.trapR; G.parts.push(mkPart(tr.x + Math.cos(a) * d, 0.08, tr.z + Math.sin(a) * d, 0, rnd(1, 3), 0, 0.2, 0.03, [0.6, 0.85, 1], 1, 0)); }
        if (!P.dead && Math.hypot(P.x - tr.x, P.z - tr.z) < H.trapR && P.y < 0.5) plAcc.v += H.trapPlayer * fScale(CFG.dmgScale) * dt;
      }
    }
  }
  if (plAcc.v > 0) { G.zapAcc = (G.zapAcc || 0) + plAcc.v; G.fx.flash = Math.max(G.fx.flash, 0.15); G.fx.flashC = [0.5, 0.7, 1]; if (G.zapAcc >= 4) { const a = G.zapAcc; G.zapAcc = 0; hurtPlayer(a); } }
  // defend: count down while the generator lives
  if (c && c.defCap && c.gen && c.gen.hp > 0) { c.defT -= dt; if (c.gen.hitT > 0) c.gen.hitT -= dt; if (c.defT <= 0) defendSurge(c); }
  // hunt: the courier escapes when time runs out
  if (c && c.courier && !c.courier.dead) { c.huntT -= dt; if (c.huntT <= 0) courierEscape(c); }
}

// ---------------------------------------------------------------------
//  Props: barrels & shock traps
// ---------------------------------------------------------------------
function propRooms() { const vis = G.visRooms; return G.L.rooms.filter(r => (r.barrels || r.traps) && (!vis || vis.has(r.id))); }
// nearest barrel / trap fuse box along a ray, or null
function propRay(o, d, maxT) {
  if (!G.L) return null;
  let best = null, bt = maxT;
  for (const r of propRooms()) {
    if (r.barrels) for (const b of r.barrels) { if (!b.alive) continue; const t = rayCyl(o, d, b.x, b.z, 0.36, 0, 1.15); if (t > 0 && t < bt) { bt = t; best = { t, kind: 'barrel', obj: b }; } }
    if (r.traps) for (const tr of r.traps) { const t = raySphere(o, d, tr.x, 1.55, tr.z, 0.22); if (t > 0 && t < bt) { bt = t; best = { t, kind: 'trap', obj: tr }; } }
  }
  return best;
}
function hitProp(h) {
  if (h.kind === 'barrel') blowBarrel(h.obj);
  else if (h.kind === 'trap') triggerTrap(h.obj);
}
function blowBarrel(b) {
  if (!b.alive) return; b.alive = false;
  const H = CFG.variant.hazards, P = G.P;
  explode(b.x, 0.6, b.z, H.barrelR, H.barrelDmg * fScale(CFG.hpScale), true, 1.5);
  const d = Math.hypot(P.x - b.x, P.z - b.z); if (d < H.barrelR) hurtPlayer(H.barrelPlayer * fScale(CFG.dmgScale) * lerp(1, 0.3, d / H.barrelR), b.x, b.z);
  G.decals.push({ x: b.x, z: b.z, s: 1.1, c: [0.06, 0.05, 0.04] });
}
// explosions set off nearby barrels a moment later (chain reactions)
function propsBlast(x, z, r) {
  if (!G.L) return;
  for (const rm of propRooms()) if (rm.barrels) for (const b of rm.barrels) if (b.alive && b.fuse < 0 && Math.hypot(b.x - x, b.z - z) < r + 0.4) b.fuse = 0.12;
}
function triggerTrap(tr) {
  if (tr.on > 0) return;
  if (tr.cd > 0) { AU.clank(); return; }
  const H = CFG.variant.hazards; tr.on = H.trapTime; tr.cd = H.trapCd; AU.zap(); UI.hitmark('hit');
}
// keep the player / zombies out of barrels
function pushOutProps(o, rad, room) {
  if (!room || !room.barrels) return;
  for (const b of room.barrels) {
    if (!b.alive) continue;
    const dx = o.x - b.x, dz = o.z - b.z, d = Math.hypot(dx, dz), rr = rad + 0.36;
    if (d < rr && d > 1e-4) { o.x = b.x + dx / d * rr; o.z = b.z + dz / d * rr; }
  }
}

// ---------------------------------------------------------------------
//  Elites
// ---------------------------------------------------------------------
function eliteDrops(e) {
  const P = G.P, need = P.hp / P.maxHp < 0.5 ? 'hp' : 'ammo';
  spawnPickup(need, e.x + 0.3, e.z);
  if (Math.random() < CFG.elite.extraDrop) spawnPickup(need === 'hp' ? 'ammo' : 'hp', e.x - 0.3, e.z);
}
function splitSpawn(e) {
  const S = CFG.elite.split, type = ['brute', 'shield', 'burrower', 'bomber', 'screamer'].includes(e.type) ? 'walker' : e.type;
  for (let i = 0; i < S.n; i++) {
    const a = e.face + (i ? 1.6 : -1.6), x = e.x + Math.sin(a) * 0.6, z = e.z + Math.cos(a) * 0.6;
    const m = spawnEnemy(type, x, z, e.room, { mini: true }); m.face = e.face;
  }
  burst(e.x, 1, e.z, 20, AFF_COL.split, 1, 4, 0.05, 0.6); AU.split();
}

// ---------------------------------------------------------------------
//  Legendary perks
// ---------------------------------------------------------------------
// Shock Reload: starting a reload knocks back and staggers everything within 4 m
function shockwave() {
  const P = G.P, S = CFG.legend.shockreload;
  for (let i = 0; i < 24; i++) { const a = i / 24 * 6.283; G.parts.push(mkPart(P.x, 0.6, P.z, Math.cos(a) * 10, 0.3, Math.sin(a) * 10, 0.35, 0.05, [0.6, 0.8, 1], 1, 0)); }
  AU.shock(); addShake(0.2);
  for (const e of G.enemies) {
    if (!targetable(e) || Math.hypot(e.x - P.x, e.z - P.z) > S.r) continue;
    if (e.type !== 'boss') { e.stagT = Math.max(e.stagT || 0, S.stagger); e.atkT = 0; }
    damageEnemy(e, S.dmg * fScale(CFG.hpScale), { dir: norm3([e.x - P.x, 0.2, e.z - P.z]), src: 'shock', knock: e.type === 'boss' ? 0 : S.knock, at: [e.x, 1.1 * e.scale, e.z], from: [P.x, P.z] });
  }
}
// Ricochet: a bullet that hits a wall bounces to the nearest zombie within 8 m that the impact point can see
function ricochetFrom(p, n, st) {
  const R = CFG.legend.ricochet, x = p[0] + n[0] * 0.1, z = p[2] + n[2] * 0.1;
  let best = null, bd = R.r;
  for (const e of G.enemies) { if (!targetable(e)) continue; const d = Math.hypot(e.x - x, e.z - z); if (d < bd && losTiles(x, z, e.x, e.z)) { bd = d; best = e; } }
  if (!best) return;
  const b = [best.x, best.J[J.NECK * 3 + 1] - 0.15, best.z];
  G.tracers.push({ a: [x, p[1], z], b, life: 0.08, max: 0.08, c: [1, 0.95, 0.6], w: 0.01 });
  damageEnemy(best, st.dmg * R.frac, { dir: norm3([b[0] - x, 0, b[2] - z]), head: false, src: 'gun', knock: 1, at: b });
}

// ---------------------------------------------------------------------
//  Drawing
// ---------------------------------------------------------------------
function drawVariants(D) {
  const L = G.L, vis = G.visRooms, H = CFG.variant.hazards, tm = G.time;
  for (const r of L.rooms) {
    if (vis && !vis.has(r.id)) continue;
    if (r.lampBoxes) { const on = r.state === 'cleared'; for (const q of r.lampBoxes) { const c = on ? q[6] : [0.25, 0.24, 0.22]; D.box((q[0] + q[3]) / 2, (q[1] + q[4]) / 2, (q[2] + q[5]) / 2, [(q[3] - q[0]) / 2, 0, 0], [0, (q[4] - q[1]) / 2, 0], [0, 0, (q[5] - q[2]) / 2], c[0], c[1], c[2], on ? q[7] : 0, on ? TX.glow : TX.metal, 0); }
      if (!on && Math.random() < 0.01) burst(r.cx, CFG.wallH - 0.5, r.cz, 4, [1, 0.9, 0.5], 1, 2, 0.02, 0.3); }
    if (r.gas && r.gas.length) for (const g of r.gas) {
      const k = 0.35 + 0.15 * Math.sin(tm * 2 + g.a);
      D.ybox(g.x, 0.012, g.z, g.r * 0.74, 0.004, g.r * 0.74, g.a, [0.3, 0.75, 0.15], k, TX.glow);
      D.ybox(g.x, 0.014, g.z, g.r * 0.74, 0.004, g.r * 0.74, g.a + 0.785, [0.3, 0.75, 0.15], k, TX.glow);
    }
    if (r.barrels) for (const b of r.barrels) {
      if (!b.alive) continue; const blink = b.fuse >= 0 && Math.sin(tm * 60) > 0;
      D.ybox(b.x, 0.575, b.z, 0.32, 0.575, 0.32, 0.4, [0.65, 0.12, 0.08], blink ? 0.8 : 0, TX.metal);
      D.ybox(b.x, 0.78, b.z, 0.335, 0.09, 0.335, 0.4, [1, 0.85, 0.3], 0.15, TX.hazard);
      D.ybox(b.x, 1.16, b.z, 0.2, 0.02, 0.2, 0.4, [1, 0.5, 0.15], 0.6, TX.glow);
    }
    if (r.traps) for (const tr of r.traps) {
      const on = tr.on > 0, flick = on ? 0.6 + 0.4 * Math.random() : 0;
      D.ybox(tr.x, 0.02, tr.z, H.trapR * 0.72, 0.012, H.trapR * 0.72, 0.785, on ? [0.45, 0.7, 1] : [0.4, 0.42, 0.45], on ? flick : 0.02, on ? TX.glow : TX.grate);
      D.cube(tr.x, 0.7, tr.z, 0.06, 0.7, 0.06, [0.4, 0.4, 0.42], 0, TX.metal);
      const fc = on ? [0.5, 0.8, 1] : tr.cd > 0 ? [0.8, 0.2, 0.1] : [1, 0.85, 0.2];
      D.cube(tr.x, 1.55, tr.z, 0.16, 0.16, 0.16, fc, on || tr.cd <= 0 ? 0.6 + 0.4 * Math.sin(tm * 6) : 0.25, TX.glow);
    }
    if (r.gen) {
      const g = r.gen, alive = g.hp > 0, frac = g.maxHp > 1 ? g.hp / g.maxHp : 1, hit = g.hitT > 0;
      D.cube(g.x, 0.6, g.z, 0.95, 0.6, 0.95, hit ? [0.9, 0.85, 0.8] : [0.42, 0.44, 0.4], hit ? 0.5 : 0, TX.metal);
      D.cube(g.x, 1.25, g.z, 1.0, 0.05, 1.0, [0.8, 0.7, 0.2], 0.1, TX.hazard);
      const cc = alive ? [lerp(1, 0.3, frac), lerp(0.2, 0.9, frac), lerp(0.1, 1, frac)] : [0.15, 0.15, 0.15];
      for (const q of [[-0.5, -0.5], [0.5, -0.5], [-0.5, 0.5], [0.5, 0.5]]) {
        D.cube(g.x + q[0], 1.65, g.z + q[1], 0.12, 0.35, 0.12, cc, alive ? 0.7 + 0.3 * Math.sin(tm * 8 + q[0] * 3) : 0, alive ? TX.glow : TX.metal);
      }
      D.cube(g.x, 2.2, g.z, 0.04, 0.25, 0.04, [0.5, 0.5, 0.5], 0, TX.metal);
      if (!alive && Math.random() < 0.3) G.parts.push(mkPart(g.x + rnd(-0.6, 0.6), 1.4, g.z + rnd(-0.6, 0.6), 0, rnd(0.6, 1.2), 0, 1.5, 0.15, [0.18, 0.17, 0.16], 0, -0.3));
    }
  }
}
// world labels: rule signs at the doors of variant rooms, "shoot to trigger" on traps
function varLabels(out, view, proj) {
  const L = G.L, P = G.P, cr = G.curRoom; if (!cr) return;
  const push = (x, y, z, text, cls, maxD) => {
    const d = Math.hypot(x - P.x, z - P.z); if (d > maxD) return;
    const v = mulVec4(view, x, y, z), c = mulVec4(proj, v[0], v[1], v[2]); if (c[3] <= 0.1) return;
    out.push({ x: (c[0] / c[3] * 0.5 + 0.5) * 100, y: (0.5 - c[1] / c[3] * 0.5) * 100, text, cls, o: clamp(1.5 - d / maxD, 0, 1) });
  };
  for (const di of cr.doors) {
    const d = L.doors[di], o = L.rooms[d.a === cr.id ? d.b : d.a];
    if (!o.variant || o.state !== 'idle') continue;
    const side = d.a === cr.id ? -1 : 1;   // the lamp on our side of the doorway
    const x = d.horiz ? d.bx + side * 1.06 : d.bx, z = d.horiz ? d.bz : d.bz + side * 1.06;
    push(x, 2.95, z, VAR_ICON[o.variant] + ' ' + t('var_' + o.variant), 'var', 13);
  }
  if (cr.traps && cr.state === 'combat') for (const tr of cr.traps) if (tr.on <= 0 && tr.cd <= 0) push(tr.x, 2.0, tr.z, t('lbl_trap'), 'trap', 16);
  if (cr.gen && cr.state === 'idle') push(cr.gen.x, 2.6, cr.gen.z, t('lbl_gen'), 'var', 14);
}
