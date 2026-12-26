'use strict';
// =====================================================================
//  Boot, input, main loop
// =====================================================================
function applySettings() {
  R.lowH = SET.pixel === 'ps2' ? 360 : 540; // Nexora safe graphics: max 540p internal, no native white-out/GPU overload
  R.dither = SET.pixel !== 'off'; R.snap = SET.pixel === 'ps2';
  R.scale = Math.min(1, SET.rscale || 1); R.lmode = SET.light === 'hybrid' ? 2 : 1; // per-pixel lighting off on Android (safe)
  R.maxH = 540; if (!SET.dynres) { R.dscale = 1; DYN.ceilT = 0; }
  const fe = $('fps'); if (fe) fe.style.display = SET.fps ? 'block' : 'none';
  AU.vol.master = SET.vMaster; AU.vol.music = SET.vMusic; AU.vol.sfx = SET.vSfx; AU.applyVol();
  onResize();
  document.documentElement.lang = SET.lang === 'zh' ? 'zh-Hant' : 'en';
}
function onResize() {
  if (R.gl) R.resize(Math.max(320, window.innerWidth), Math.max(200, window.innerHeight));
  document.documentElement.style.setProperty('--uiz', clamp(Math.min(window.innerWidth / 1280, window.innerHeight / 720), 0.5, 1.6).toFixed(3));
}

const TAP = { code: '', t: 0 };
function setupInput() {
  const cv = R.canvas;
  window.addEventListener('keydown', (e) => {
    if (['Tab', 'Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code) && !(document.activeElement && document.activeElement.tagName === 'INPUT' && e.code === 'Space')) e.preventDefault();
    AU.init();
    if (UI.cur && G.state !== 'perk') { if (UI.menuKey(e)) e.preventDefault(); if (G.state !== 'shop') return; }
    if (e.repeat) return;
    G.keys[e.code] = true;
    const st = G.state;
    if (st === 'perk') { const i = ['Digit1', 'Digit2', 'Digit3', 'Digit4'].indexOf(e.code); if (i >= 0 && UI.perkIds[i]) { UI.show(null); applyPerk(UI.perkIds[i]); } return; }
    if (st === 'shop') { if (e.code === 'KeyE' || e.code === 'Escape') UI.closeShop(); return; }
    if (st === 'travel') { if (e.code === 'KeyM' || e.code === 'Escape' || e.code === 'Tab') closeTravel(); return; }
    if (st !== 'playing') return;
    // double-tap a direction key to dodge that way
    const DT = { KeyW: [1, 0], ArrowUp: [1, 0], KeyS: [-1, 0], ArrowDown: [-1, 0], KeyA: [0, -1], ArrowLeft: [0, -1], KeyD: [0, 1], ArrowRight: [0, 1] }[e.code];
    if (DT) { const now = performance.now() / 1000; if (TAP.code === e.code && now - TAP.t < CFG.dodge.tap) { tryDodge(DT[0], DT[1]); TAP.code = ''; } else { TAP.code = e.code; TAP.t = now; } }
    switch (e.code) {
      case 'KeyC': { const m = moveInput(); tryDodge(m[0], m[1]); break; }
      case 'KeyF': doKick(); break;
      case 'KeyG': throwGrenade(); break;
      case 'KeyM': openTravel(); break;
      case 'Digit1': switchTo(0); break;
      case 'Digit2': switchTo(1); break;
      case 'Digit3': switchTo(2); break;
      case 'KeyQ': switchTo(G.P.cur === 2 ? (G.P.weapons[G.P.lastGun] ? G.P.lastGun : 0) : 2); break;
      case 'KeyR': startReload(); break;
      case 'KeyE': interact(); break;
      case 'Tab': $('bigmap').style.display = 'block'; UI.drawMap($('bigmap'), 520, true); if (G.tut && G.tut.step === 4) tutAdvance(); break;
      case 'Escape': if (!document.pointerLockElement) pauseGame(); break;
      case 'Enter': if (G.tut) { META.tutorialDone = true; SAVE.saveMeta(); G.tut = null; UI.tutorial(-1); } break;
    }
  });
  window.addEventListener('keyup', (e) => { G.keys[e.code] = false; if (e.code === 'Tab' && G.state !== 'travel') $('bigmap').style.display = 'none'; });
  // fast-travel map: hover highlights a destination, click travels
  const bm = $('bigmap');
  bm.addEventListener('mousemove', (ev) => { if (G.state !== 'travel') return; const r = travelRoomAt(bm, ev), id = r && canTravelTo(r) ? r.id : -1; if (id !== G.travelHover) { G.travelHover = id; UI.drawMap(bm, 520, true); } });
  bm.addEventListener('click', (ev) => { if (G.state !== 'travel') return; travelTo(travelRoomAt(bm, ev)); });
  cv.addEventListener('mousedown', (e) => {
    AU.init();
    if (G.state === 'playing' && document.pointerLockElement !== cv) { lockPointer(); return; }
    if (e.button === 0) G.mouse.l = true; if (e.button === 2) G.mouse.r = true;
  });
  window.addEventListener('mouseup', (e) => { if (e.button === 0) G.mouse.l = false; if (e.button === 2) G.mouse.r = false; });
  window.addEventListener('contextmenu', (e) => e.preventDefault());
  window.addEventListener('mousemove', (e) => {
    if (G.state !== 'playing' || document.pointerLockElement !== cv) return;
    const P = G.P, W = G.W, k = 0.0022 * SET.sens * (W.ads > 0.5 ? 0.5 : 1);
    const mx = clamp(e.movementX, -300, 300), my = clamp(e.movementY, -300, 300);
    P.yaw -= mx * k; P.pitch = clamp(P.pitch - my * k * (SET.invertY ? -1 : 1), -1.5, 1.5);
    W.swayX = clamp(W.swayX - mx * 0.004, -1, 1); W.swayY = clamp(W.swayY + my * 0.004, -1, 1);
  });
  window.addEventListener('wheel', (e) => { if (G.state === 'playing') cycleWeapon(e.deltaY > 0 ? 1 : -1); }, { passive: true });
  document.addEventListener('pointerlockchange', () => {
    if (document.pointerLockElement !== cv) { G.mouse.l = G.mouse.r = false; if (G.state === 'playing' && !modalOpen) pauseGame(); }
  });
  window.addEventListener('blur', () => { G.keys = {}; G.mouse.l = G.mouse.r = false; if (G.state === 'playing') { unlockPointer(); pauseGame(); } });
  window.addEventListener('resize', onResize);
}

let lastT = 0;
function frame(ts) {
  requestAnimationFrame(frame);
  const now = ts / 1000, rawDt = Math.min(0.25, Math.max(0, now - lastT)); let dt = Math.min(0.05, rawDt); lastT = now;
  const fx = G.fx;
  fx.shake *= Math.exp(-dt * 7); fx.dmg = Math.max(0, fx.dmg - dt * 0.8); fx.flash = Math.max(0, fx.flash - dt * 2.5); fx.fovKick *= Math.exp(-dt * 10);
  const st = G.state;
  try {
    if (st === 'title') { G.time += dt; updateTitle(dt); fx.fade = Math.max(0, fx.fade - dt); }
    else if (st === 'playing' || st === 'dying' || st === 'victory' || st === 'lift') {
      let sdt = dt;
      if (G.hitstop > 0) { G.hitstop -= dt; sdt = 0; }
      if (G.slowmo > 0) { G.slowmo -= dt; sdt *= 0.3; }
      G.time += sdt;
      if (st === 'playing') { G.run.stats.time += dt; fx.fade = Math.max(0, fx.fade - dt * 1.5); updatePlayer(sdt); updateWeapon(sdt); updateKit(sdt); updateCombo(sdt); updateRooms(sdt); updateVariants(sdt); updateTutorial(); }
      else if (st === 'dying') { G.P.deadT += dt; fx.dmg = Math.max(fx.dmg, 0.6); if (G.P.deadT > 2.4) endRun(false); }
      else if (st === 'victory') { G.endT += dt; updatePlayer(sdt); if (G.endT > 4.5) endRun(true); }
      else if (st === 'lift') { fx.fade = Math.min(1, fx.fade + dt * 0.9); }
      updateEnemies(sdt); updateCorpses(sdt); updateProjectiles(sdt); updateParticles(sdt);
    } else if (st === 'intro') { fx.fade = Math.max(0.35, fx.fade - dt); }
    const t0 = performance.now();
    render(dt);
    UI.updateHUD(dt);
    if (SET.fps) fpsTick(dt, performance.now() - t0);
    dynResTick(rawDt);
  } catch (err) { console.error(err); }
}
// FPS counter: frames per second + average CPU time spent building/submitting a frame
const FPS = { n: 0, acc: 0, cpu: 0 };
function fpsTick(dt, cpuMs) {
  FPS.n++; FPS.acc += dt; FPS.cpu += cpuMs;
  if (FPS.acc >= 0.5) {
    const fps = FPS.n / FPS.acc, el = $('fps');
    if (el) el.textContent = `${fps.toFixed(0)} FPS · ${(1000 / fps).toFixed(1)} ms · ${R.lw}×${R.lh}${R.dscale < 1 ? ' · DYN ' + Math.round(R.dscale * 100) + '%' : ''}`;
    FPS.n = 0; FPS.acc = 0; FPS.cpu = 0;
  }
}
// Dynamic resolution: every 0.5 s, if more than half the frames took longer than 20 ms the
// render scale drops 10% (not below 50%). After 3 s of smooth frames it creeps back up 5%,
// but not to a scale that was just too slow (for 20 s), so it doesn't bounce up and down.
const DYN = { n: 0, slow: 0, acc: 0, good: 0, hold: 0, ceil: 1, ceilT: 0 };
function dynResTick(dt) {
  if (!SET.dynres || dt <= 0) return;
  // v1.7: a frame longer than 0.1 s is a one-off (loading, alt-tab, a hidden/throttled window),
  // not a sign the GPU is too slow, so it must not lower the resolution
  if (dt > 0.1 || document.hidden) { DYN.n = DYN.slow = 0; DYN.acc = 0; return; }
  // PS2 (360p) and Crisp (540p) are already cheap: lowering them only blurs the picture
  if (R.lowH > 0) { if (R.dscale !== 1) R.setDScale(1); return; }
  const C = CFG.perf;
  DYN.n++; DYN.acc += dt; if (dt > C.dynSlow) DYN.slow++;
  if (DYN.acc < 0.5) return;
  const frac = DYN.slow / DYN.n, span = DYN.acc;
  DYN.n = DYN.slow = 0; DYN.acc = 0;
  if (DYN.ceilT > 0) DYN.ceilT -= span;
  if (DYN.hold > 0) DYN.hold -= span;
  if (frac > 0.5) {
    if (R.dscale > C.dynMin + 0.001) { DYN.ceil = R.dscale; DYN.ceilT = C.dynCeil; R.setDScale(Math.max(C.dynMin, Math.round((R.dscale - C.dynDrop) * 100) / 100)); }
    DYN.hold = C.dynHold; DYN.good = 0;
  } else if (frac < 0.08) {
    DYN.good += span;
    const top = DYN.ceilT > 0 ? DYN.ceil - C.dynRaise : 1;
    if (DYN.hold <= 0 && DYN.good >= C.dynGood && R.dscale < top - 0.001) { R.setDScale(Math.min(top, Math.round((R.dscale + C.dynRaise) * 100) / 100)); DYN.good = 0; }
  } else DYN.good = 0;
}

function boot() {
  SAVE.loadAll();
  const cv = $('cv');
  try { R.init(cv); } catch (e) { $('nogl').style.display = 'flex'; return; }
  G.dyn = new Batch(R.gl, 30000); G.vmB = new Batch(R.gl, 2000);
  UI.init(); setupInput(); applySettings();
  const qs = new URLSearchParams(location.search), q = qs.get('shot');
  const mode = q ? 'shot' + q : '';
  if (qs.get('bench')) { startTitleScene(); runBench(+qs.get('bench') || 12); }
  else if (mode.startsWith('shot')) { stageShot(mode); }
  else { startTitleScene(); UI.show('title'); }
  requestAnimationFrame(frame);
}

// ---------------------------------------------------------------------
//  Staged scenes used to make store-page images (index.html#shot1 ...)
// ---------------------------------------------------------------------
function stageShot(mode) {
  SET.dmgNums = false;
  const n = parseInt(mode.slice(4)) || 1;
  const floor = [3, 2, 4, 5, 3, 3][n - 1] || 3;
  G.run = { seed: 'SHOT' + n, floor, mode: 'normal', stats: newStats(), up: {} };
  G.pdata = newPlayerData();
  const gun = ['kestrel', 'scatter', 'hammer', 'arc', 'longbow', 'p9'][n - 1] || 'kestrel';
  G.pdata.weapons[0] = { id: gun, lv: 3, mythic: n === 1 || n === 4, mag: 20, reserve: 90 };
  G.pdata.weapons[1] = { id: 'p9', lv: 2, mythic: false, mag: 10, reserve: 40 };
  G.pdata.points = 2480; G.pdata.hp = 74;
  resetWorldArrays(); loadLevel(G.run.seed, floor);
  const L = G.L;
  const room = n === 2 ? L.rooms.find(r => r.type === 'armory') : n === 5 ? L.rooms.find(r => r.type === 'shrine') || L.rooms.find(r => r.type === 'merchant') : L.rooms.find(r => r.type === 'combat');
  const pd = G.pdata;
  G.P = Object.assign({}, pd, { x: room.cx, y: 0, z: room.z1 - 2.5, vx: 0, vy: 0, vz: 0, yaw: 0, pitch: -0.06, recP: 0, recY: 0, stam: 100, stamT: 0, onGround: true, dead: false, deadT: 0, hurtT: 0, godT: 0, secondUsed: false, bob: 0, moving: 0, sprinting: false, regenAcc: 0, hbT: 0 });
  G.P.perks = { hollow: 2, steady: 1, edge: 1 };
  G.W = newWeaponState(); room.visited = true; G.curRoom = room;
  G.time = 3.1;
  if (room.type === 'combat') {
    const types = n === 4 ? ['brute', 'walker', 'runner', 'spitter', 'walker', 'bomber', 'walker'] : ['walker', 'runner', 'walker', 'brute', 'spitter', 'walker', 'walker', 'runner'];
    types.forEach((tp, i) => { const e = spawnEnemy(tp, room.cx + (i - types.length / 2) * 1.05 + rnd(-0.2, 0.2), room.cz + 1.2 - Math.abs(i - types.length / 2) * 0.5 - rnd(0, 1.5), room, { idle: true }); e.rise = 1; e.face = Math.PI + rnd(-0.5, 0.5); e.moveAmt = 0.8; e.ph = rnd(0, 6); poseWorld(e); });
    // a few fresh corpses mid-tumble
    for (let i = 0; i < 3; i++) { const e = spawnEnemy('walker', room.cx + (i - 1) * 1.6 + rnd(-0.3, 0.3), room.cz + 2.6 - rnd(0, 0.6), room, { idle: true }); e.rise = 1; poseWorld(e); G.enemies.pop(); const c = makeRagdoll(e, { dir: norm3([rnd(-1, 1), 0.3, -1]), knock: 6, head: i === 0 }); for (let k = 0; k < 40; k++) updateCorpses(1 / 60); }
    for (let i = 0; i < 18; i++) G.decals.push({ x: room.cx + rnd(-5, 5), z: room.cz + rnd(-5, 5), s: rnd(0.15, 0.5), c: [0.35, 0.02, 0.02] });
    G.W.flashT = 1; G.W.kick = 0.6; G.W.kickR = 0.5;
    const B = camBasis(G.P), eye = eyePos(G.P), muz = muzzleWorld(B, eye);
    G.dlights.push({ x: muz[0], y: muz[1], z: muz[2], r: 2.4, g: 1.8, b: 0.8, rad: 9, life: 99, max: 99 });
    const tgt = G.enemies[1]; tgt.flash = 1;
    G.tracers.push({ a: muz, b: [tgt.x, 1.5, tgt.z], life: 99, max: 99, c: [1, 0.85, 0.5], w: 0.012 });
    blood(tgt.x, 1.5, tgt.z, [0, 0.3, -1], 30);
    for (let k = 0; k < 6; k++) updateParticles(1 / 60);
    G.parts.forEach(p => { p.life = 99; p.max = 99; p.vx = p.vy = p.vz = 0; p.g = 0; });
  }
  if (n === 2) { G.P.z = room.cz + 3; G.P.x = room.cx + 2.5; G.P.yaw = 0.75; }
  if (n === 5) { G.P.z = room.cz + 3.6; G.P.x = room.cx + 0.6; G.P.yaw = 0.12; G.P.pitch = 0.05; G.P.cur = 2; G.P.knife = { lv: 3, mythic: true }; for (let k = 0; k < 90; k++) { G.time += 1 / 60; render(1 / 60); updateParticles(1 / 60); } }
  G.state = 'shot'; G.fx.fade = 0;
  $('hud').classList.remove('hidden');
  if (mode.endsWith('c')) { $('hud').classList.add('hidden'); $('cover').style.display = 'flex'; }
}
// ---------------------------------------------------------------------
//  v1.7 benchmark (index.html?bench=12): a heavy fight on floor 12 for N seconds while the
//  camera turns; reports frame-time statistics. Used to check the desktop build at fullscreen.
// ---------------------------------------------------------------------
function runBench(secs) {
  const save = JSON.stringify(SET), qs = new URLSearchParams(location.search);
  SET.fps = true; if (qs.get('px')) SET.pixel = qs.get('px'); if (qs.get('li')) SET.light = qs.get('li'); applySettings();
  G.run = { seed: 'BENCH', floor: 12, mode: 'normal', stats: newStats(), up: {} };
  G.pdata = newPlayerData(); G.pdata.weapons[0] = { id: 'hammer', lv: 3, mythic: true, mag: 999, reserve: 999 };
  enterFloor(12); UI.show(null); UI.showHUD(true); G.state = 'playing';
  const room = G.L.rooms.find(r => r.type === 'combat'); G.P.x = room.cx; G.P.z = room.cz;
  room.state = 'cleared'; room.variant = null;   // no room event: the same fight every run
  const types = ['walker', 'runner', 'brute', 'spitter', 'bomber', 'leaper', 'shield', 'screamer'];
  for (let i = 0; i < 40; i++) { const sp = findSpawn(room, 6); const e = spawnEnemy(types[i % types.length], sp[0], sp[1], room, {}); e.rise = 1; rollElite(e); }
  const ts = [], t0 = performance.now();
  const tick = (t) => {
    ts.push(t); const P = G.P; P.godT = 99; P.hp = P.maxHp; P.yaw += 0.012; G.mouse.l = true;
    if (G.state !== 'playing') { UI.show(null); G.state = 'playing'; }
    if (G.enemies.filter(e => !e.dead).length < 25) { const sp = findSpawn(room, 6); spawnEnemy(types[ts.length % types.length], sp[0], sp[1], room, {}).rise = 1; }
    if (t - t0 < secs * 1000) { requestAnimationFrame(tick); return; }
    G.mouse.l = false;
    const d = []; for (let i = 6; i < ts.length; i++) d.push(ts[i] - ts[i - 1]);   // skip the first frames (warm-up)
    const s = d.slice().sort((a, b) => a - b), pct = (k) => +s[Math.floor(k * (s.length - 1))].toFixed(2), med = pct(0.5);
    const out = { version: GAME_VERSION, secs, frames: d.length, fps: +(1000 / (d.reduce((a, b) => a + b, 0) / d.length)).toFixed(1),
      median: med, p95: pct(0.95), p99: pct(0.99), max: +s[s.length - 1].toFixed(2), hitches: d.filter(x => x > med * 1.8 + 2).length,
      hitchAt: d.map((x, i) => [Math.round(ts[i + 6] - t0), +x.toFixed(1)]).filter(h => h[1] > med * 1.8 + 2).slice(0, 20),
      render: R.lw + 'x' + R.lh, window: innerWidth + 'x' + innerHeight, dpr: devicePixelRatio, settings: SET.pixel + '/' + SET.light,
      gpu: (() => { try { const e = R.gl.getExtension('WEBGL_debug_renderer_info'); return e ? R.gl.getParameter(e.UNMASKED_RENDERER_WEBGL) : '?'; } catch (e) { return '?'; } })() };
    Object.assign(SET, JSON.parse(save));
    window.BENCH_RESULT = out; console.log('BENCH ' + JSON.stringify(out));
    if (window.BW_DESKTOP && window.BW_DESKTOP.benchDone) window.BW_DESKTOP.benchDone(JSON.stringify(out));
  };
  requestAnimationFrame(tick);
}
window.addEventListener('load', boot);
