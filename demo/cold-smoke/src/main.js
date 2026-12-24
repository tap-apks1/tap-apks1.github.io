// Cold Smoke: boot, light, cameras, race rules and the frame loop.
import * as THREE from '../vendor/three.module.min.js';
import { bake } from './bake.js';
import { makeSky, SUN, MOON } from './sky.js';
import { makeTerrain } from './terrain.js';
import { Post } from './post.js';
import { makeMat } from './mat.js';
import { makeWorld } from './world.js';
import { makeShadow } from './shadow.js';
import { makeCockpit, addGloves, addVillage, Avatar } from './bike.js';
import { Trail, Spray, Flakes, Avalanche } from './fx.js';
import { Ride, STEP, pilot } from './ride.js';
import { Hud, fmt } from './hud.js';
import { Sound } from './audio.js';
import { cxAt, hAt, wAt, slopeAt, curveAt, nightAt, inCave, sectionAt, SECTIONS, CHECKPOINTS, JUMPS, FINISH, clamp, ss } from './course.js';
window.__errs = []; addEventListener('error', e => __errs.push(e.message)); addEventListener('unhandledrejection', e => __errs.push(String(e.reason?.stack || e.reason)));

async function boot() {
  const Q = new URLSearchParams(location.search), DEBUG = Q.has('debug'), V3 = THREE.Vector3, V = value => ({ value }), lerp = (a, b, t) => a + (b - a) * t, ease = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
  const canvas = document.getElementById('gl'), r = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', preserveDrawingBuffer: DEBUG });
  r.toneMapping = THREE.NoToneMapping; r.outputColorSpace = THREE.LinearSRGBColorSpace; r.info.autoReset = false; r.setPixelRatio(1);

  // ---------- settings and records
  const store = { get(k, d) { try { return JSON.parse(localStorage.getItem('coldsmoke.' + k)) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem('coldsmoke.' + k, JSON.stringify(v)); } catch { /* private mode */ } } };
  const S = { q: 'low', unit: 'km/h', blur: .6, shake: 1, vol: .8, mute: false, cam: 0, ...store.get('set', {}) }, snd = new Sound(); snd.vol = S.vol; snd.muted = S.mute;
  const hud = new Hud(document.getElementById('ui'), (a, k, v) => act(a, k, v)); hud.settings(S);

  // ---------- light: one place decides sun, moon, sky, fog and exposure for a point on the course
  const U = { uSun: V(SUN.clone()), uSunCol: V(new V3()), uSkyUp: V(new V3()), uSkyLo: V(new V3()), uFogCol: V(new V3()), uFogSun: V(new V3()), uHeadPos: V(new V3()), uHeadDir: V(new V3(0, 0, -1)), uNight: V(0), uFogBase: V(0), uFogB: V(.0004), uHaze: V(.00003), uHead: V(0), uCave: V(0), uTime: V(0), uShadowT: V(null), uShadowM: V(new THREE.Matrix4()), uShadowOn: V(0), tTrail: V(null), uTrail: V(new THREE.Vector4(0, 0, 90, 0)), uPack8: V(0) };
  const mix3 = (u, a, b, t) => u.value.set(lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)), post = new Post(r);
  function light(d) {
    const n = nightAt(d); U.uNight.value = n; U.uCave.value = inCave(d); U.uSun.value.copy(n > .5 ? MOON : SUN); mix3(U.uSunCol, [4.15, 3.34, 2.62], [.10, .145, .22], n); if (n > .3 && n < .7) U.uSunCol.value.multiplyScalar(.2);
    mix3(U.uSkyUp, [.42, .72, 1.36], [.028, .062, .12], n); mix3(U.uSkyLo, [.46, .58, .86], [.022, .040, .075], n); mix3(U.uFogCol, [.62, .80, 1.12], [.018, .034, .066], n); mix3(U.uFogSun, [1.7, .95, .46], [.02, .03, .045], n);
    post.mOut.uniforms.ex.value = .262 + .76 * n; post.mOut.uniforms.night.value = n; U.uFogBase.value = hAt(d + 500) - 70; U.uFogB.value = .00042 + .0011 * n; U.uHaze.value = .000040 + .0001 * n;
  }

  // ---------- boot
  const t0 = performance.now(), TL = new THREE.TextureLoader(), tl = (u, o = {}) => new Promise((ok, no) => TL.load('assets/' + u, t => { t.anisotropy = Math.min(4, r.capabilities.getMaxAnisotropy?.() || 1); Object.assign(t, o); r.initTexture(t); ok(t); }, undefined, no)), rep = { wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping }, tick = () => new Promise(q => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(q, 0))));
  const tex = {}; hud.loading('Loading rock and trees', .08); await Promise.all([['rock', rep], ['bough'], ['tree'], ['crowd']].map(async ([n, o]) => { tex[n] = await tl(n + '.webp', o); })); await Promise.race([Promise.all(['900 40px Anybody', '700 20px Sora'].map(f => document.fonts.load(f))).catch(() => {}), new Promise(res => setTimeout(res, 1500))]);
  hud.loading('Shaping the mountain', .28); await tick(); const B = await bake(r, SUN, (label, f) => hud.loading(label, .28 + .22 * f), tex.rock); U.uPack8.value = B.pack8;
  hud.loading('Lighting the sky', .52); await tick(); const sky = makeSky(r, U); await tick(); const T = makeTerrain(r, B, U, tex), scene = new THREE.Scene(), mat = makeMat(U, B.tCourse);
  hud.loading('Planting the forest', .62); await tick(); const W = makeWorld(B, mat, tex), SH = makeShadow(r, scene, U); scene.add(T.group, sky.dome, W.group);
  hud.loading('Fuelling the bike', .78); await tick(); const cock = makeCockpit(mat); await tick(); const trail = new Trail(r, U), spray = new Spray(r, U, B.tCourse, B), flakes = new Flakes(U, B.tCourse), slide = new Avalanche(U, B.tCourse, spray.tex, B); scene.add(cock.root, spray.mesh, flakes.mesh, slide.mesh);
  let av = null; try { hud.loading('Loading rider', .82); await tick(); av = await Avatar.load(mat); scene.add(av.root); hud.loading('Loading gloves', .86); await tick(); await addGloves(cock, mat); hud.loading('Building the village', .90); await tick(); await addVillage(W, mat, tex, U); } catch (e) { __errs.push('model: ' + e.message); }
  hud.loading('Drawing the map', .92); await tick(); hud.buildMap(B);
  const cam = new THREE.PerspectiveCamera(78, 1, .05, 24000), ride = new Ride(B, W.solids);

  // ---------- screen size, with resolution that follows the frame rate
  let scale = .7, ema = 16, slow = 0, fast = 0; const maxPix = () => S.q === 'high' ? 3.7e6 : S.q === 'low' ? .72e6 : 2.1e6;
  let lastW = 0, lastH = 0, sizeTimer = 0;
  function size(force) { const w = innerWidth, h = innerHeight; if (!force && lastW === w && Math.abs(h - lastH) < 120) return; lastW = w; lastH = h; const k = Math.min(1.25, devicePixelRatio || 1, Math.sqrt(maxPix() / (w * h))) * scale; r.setSize(Math.round(w * k), Math.round(h * k), false); post.resize(Math.round(w * k), Math.round(h * k)); cam.aspect = w / h; cam.updateProjectionMatrix(); }
  addEventListener('resize', () => { if (!window.__ready) return; clearTimeout(sizeTimer); sizeTimer = setTimeout(() => size(false), 250); }); size(true);
  function pace(ms) { ema += (ms - ema) * .05; if (S.q !== 'auto' || DEBUG || document.hidden) return; slow = ema > 18.6 ? slow + 1 : 0; fast = ema < 17.2 ? fast + 1 : 0; if (slow > 45 && scale > .56) { scale = Math.max(.56, scale - .08); slow = 0; ema = 16.7; size(true); post.first = true; } else if (fast > 900 && scale < 1) { scale = Math.min(1, scale + .04); fast = 0; size(true); post.first = true; } }

  // ---------- input
  const K = new Set(), tch = { steer: 0 }, MAP = { KeyW: 'thr', ArrowUp: 'thr', KeyS: 'brk', ArrowDown: 'brk', KeyA: 'l', ArrowLeft: 'l', KeyD: 'r', ArrowRight: 'r', Space: 'jump', ShiftLeft: 'boost', ShiftRight: 'boost', KeyQ: 'flip', KeyE: 'spin', KeyZ: 'roll', KeyF: 'grab', KeyX: 'back' };
  let G = { mode: 'title', time: 0 }, want = null;
  addEventListener('keydown', e => { if (e.target.tagName === 'SELECT' || e.metaKey || e.ctrlKey) return; const m = MAP[e.code]; if (m || e.code === 'Space') e.preventDefault(); if (e.repeat) return; if (m) K.add(m); if (['flip', 'spin', 'roll', 'grab'].includes(m)) want = m;
    if (G.mode === 'title') { if (e.code === 'KeyM') act('mute'); else if (!['Tab', 'Escape', 'F5', 'F12'].includes(e.key)) act('go'); return; }
    if (e.code === 'KeyM') act('mute'); else if (e.code === 'KeyR') act('restart'); else if (e.code === 'KeyC') { S.cam = 1 - S.cam; save(); post.first = true; chaseReset = true; } else if (e.code === 'KeyP' || e.code === 'Escape') act(G.mode === 'pause' ? 'resume' : 'pause'); else if (e.code === 'Enter' && G.mode === 'done' && G.shown) act('restart'); });
  addEventListener('keyup', e => { const m = MAP[e.code]; if (m) K.delete(m); }); addEventListener('blur', () => { K.clear(); if (G.mode === 'run' && !DEBUG) act('pause'); });
  document.getElementById('title').addEventListener('click', () => { if (performance.now() - (window.__loadedAt || 0) < 1800) return; act('go'); });
  document.getElementById('touch').addEventListener('pointerdown', e => { const t = e.target.closest('[data-t]'); if (!t) return; t.setPointerCapture(e.pointerId); const n = t.dataset.t; if (n === 'steer') { const R = t.getBoundingClientRect(), mv = q => { tch.steer = clamp((q.clientX - R.left - R.width / 2) / (R.width * .36), -1, 1); t.firstChild.style.transform = `translateX(${tch.steer * R.width * .32}px)`; }; mv(e); t.onpointermove = mv; t.onpointerup = t.onpointercancel = () => { tch.steer = 0; t.firstChild.style.transform = ''; t.onpointermove = null; }; } else { if (n === 'flip') want = 'flip'; else K.add(n); t.onpointerup = t.onpointercancel = () => K.delete(n); } });
  let padPrev = [];
  function input() {
    const i = { thr: K.has('thr') || (document.body.classList.contains('coarse') && !K.has('brk')) ? 1 : 0, brk: K.has('brk') ? 1 : 0, steer: (K.has('r') ? 1 : 0) - (K.has('l') ? 1 : 0) + tch.steer, jump: K.has('jump'), boost: K.has('boost'), back: K.has('back') }, p = navigator.getGamepads?.().find(q => q && q.connected);
    if (p) { const b = p.buttons.map(q => q.value), ax = Math.abs(p.axes[0]) > .12 ? p.axes[0] : 0; i.steer += Math.sign(ax) * Math.pow(Math.abs(ax), 1.4); i.thr = Math.max(i.thr, b[7] || 0); i.brk = Math.max(i.brk, b[6] || 0); i.jump ||= b[0] > .5; i.boost ||= b[5] > .5; i.back ||= b[11] > .5; const hit = n => b[n] > .5 && !(padPrev[n] > .5); if (hit(12)) want = 'grab'; if (hit(2)) want = 'spin'; if (hit(3)) want = 'flip'; if (hit(1)) want = 'roll'; if (hit(9)) act(G.mode === 'pause' ? 'resume' : G.mode === 'title' ? 'go' : 'pause'); if (hit(0) && G.mode === 'title') act('go'); if (hit(0) && G.mode === 'done' && G.shown) act('restart'); if (hit(8)) act('restart'); padPrev = b; } i.steer = clamp(i.steer, -1, 1); return i;
  }

  // ---------- race rules
  const save = () => { store.set('set', S); hud.settings(S); };
  function act(a, k, v) {
    if (a === 'set') { S[k] = v; if (k === 'vol') { snd.vol = v; snd.set(); } if (k === 'q') { scale = 1; size(true); } save(); return; }
    if (a === 'mute') { S.mute = !S.mute; snd.start(); snd.mute(S.mute); save(); return; } if (a === 'full') { document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen?.(); return; }
    if (a === 'go') { if (G.mode === 'title') begin(); } else if (a === 'restart') { if (G.mode !== 'title') begin(); } else if (a === 'pause') { if (G.mode === 'run' || G.mode === 'count') { G.was = G.mode; G.mode = 'pause'; hud.show('pause'); snd.quiet(true); } } else if (a === 'resume') { if (G.mode === 'pause') { G.mode = G.was; hud.show(null); snd.quiet(false); } } else if (a === 'quit') title();
  }
  const START = 10;
  function reset(d = START) { ride.boost = .35; ride.go = false; ride.reset(d, 0); ride.yawRate = 0; prevP.copy(ride.pos); prevQ.copy(ride.q); trail.clear(); spray.clear(); slide.stop(); slide.fade = 0; slide.mesh.visible = false; hud.slide = -1e9; hud.clear(); post.first = true; chaseReset = true; eye.set(0, 0, 0); eyeV.set(0, 0, 0); white = 0; W.invalidate(); }
  function title() { reset(); G = { mode: 'title', t: 0 }; snd.quiet(false); hud.show('title'); const b = store.get('best', null); hud.e.ttag.textContent = b ? 'Your best ' + fmt(b.time) : 'Eleven gates, 5.3 kilometres, one snow bike'; }
  function begin() { snd.start(); snd.quiet(false); snd.ui(); reset(); const best = store.get('best', null); G = { mode: 'count', t: -.35, n: 4, time: 0, cp: 0, splits: [], best, sec: null, top: 0, air: 0, style: 0, tricks: 0, crashes: 0, warned: new Set(), tag: '' }; hud.show(null); hud.count(''); acc = 0; }
  const SIDE_WORD = { 1: 'right', '-1': 'left' };
  function rules(dt) {
    G.time += dt; const d = ride.d, v = ride.vel.length(); G.top = Math.max(G.top, v);
    while (G.cp < CHECKPOINTS.length && d >= CHECKPOINTS[G.cp]) { const i = G.cp++, t = G.time, ref = G.best?.splits?.[i], dl = ref ? t - ref : null; G.splits.push({ t, d: dl }); if (i < CHECKPOINTS.length - 1) { hud.split(dl === null ? 'Gate ' + (i + 1) + '  ' + fmt(t) : (dl <= 0 ? '−' : '+') + Math.abs(dl).toFixed(2), dl === null ? '' : dl <= 0 ? 'up' : 'dn'); snd.gate(dl === null || dl <= 0); ride.boost = Math.min(1, ride.boost + .12); } }
    const s = sectionAt(d); if (s !== G.sec) { G.sec = s; hud.secN = s.n; hud.banner('sec', s.name, s.note, 3.2); if (s.n === 4 && !slide.on) { slide.start(d - 125); hud.banner('run', 'Avalanche behind you', 'Stay on the throttle', 3.6); snd.crash(); } }
    for (const j of JUMPS) if (j.gap && !G.warned.has(j.d) && j.d - d < v * 3.6 + 20 && j.d > d) { G.warned.add(j.d); hud.banner('gap', j.name, 'Hit the blue line flat out', 3); }
    if (d > 1300 && !(d > 4470 && d < 4960)) { const k = curveAt(d + v * 1.9); if (Math.abs(k) > .0085 && G.time - (G.bend || -9) > 4.2 && !document.getElementById('ban').classList.contains('on')) { G.bend = G.time; hud.banner('bend', 'Tight ' + SIDE_WORD[Math.sign(k)], 'Lean in early', 1.7); } }
    G.tag = ride.state === 'crash' ? '' : ride.air && ride.airT > .25 ? 'Airborne ' + ride.airT.toFixed(1) + ' s' : ride.boosting ? 'Burning smoke' : ride.ice > .6 && d > 4400 ? 'On the ice' : Math.abs(ride.slip) > 4 ? 'Sliding' : slide.on ? 'Slide ' + Math.max(0, Math.round(slideGap)) + ' m back' : '';
    if (slide.on && ride.state === 'ride') { if (slideGap < 2) { ride.crash('Buried by the slide', d - 30); buried = true; } if (d > 3035) { slide.stop(); white = .9; hud.callout('Outran it', 'Smoke refilled'); ride.boost = 1; snd.whoosh(); } }
  }
  let acc = 0, slideGap = 1e9, buried = false, white = 0, chaseReset = true, trailS = 0; const prevP = new V3(), prevQ = new THREE.Quaternion(), eye = new V3(), eyeV = new V3(), P = new V3(), Qn = new THREE.Quaternion(), wind = new V3(1.6, 0, -2.2);
  ride.on = (k, a) => {
    if (G.mode !== 'run' && G.mode !== 'done') return;
    if (k === 'hop') { snd.hop(); burst(10, 1.2); } else if (k === 'land') { if (a.T > .25) { snd.land(a.closing); eyeV.y -= clamp(a.closing * .16, 0, 2.3); burst(Math.round(clamp(a.closing * 5, 6, 70)), 1 + a.closing * .16); } if (a.T > G.air) G.air = a.T; if (a.trick) { const p = Math.round((a.kind === 'grab' ? 300 : /Double|720/.test(a.trick) ? 1200 : 500) + a.T * 100); G.style += p; G.tricks++; ride.boost = Math.min(1, ride.boost + .34); hud.callout(a.trick, '+' + p + ' style, smoke up'); snd.trick(); } else if (a.T > 1.9) { hud.callout(a.T.toFixed(1) + ' s of air', Math.round(a.jump) + ' metres'); ride.boost = Math.min(1, ride.boost + .15); } }
    else if (k === 'crash') { G.crashes++; snd.crash(); hud.callout(a, ''); burst(70, 3); fling(); } else if (k === 'thud') { burst(26, 1.6); snd.hit(500, .2, .3); } else if (k === 'scrape') { snd.scrape(a); shakeK += .3; } else if (k === 'respawn') { white = 1; chaseReset = true; trail.lift(); if (slide.on) { slide.d = Math.min(slide.d, a - 105); } buried = false; }
    else if (k === 'finish') { G.mode = 'done'; G.t = 0; G.shown = false; snd.gate(true); snd.trick(); hud.callout('Finish', fmt(G.time)); const prev = G.best, isBest = !prev || G.time < prev.time; if (isBest) store.set('best', { time: G.time, splits: G.splits.map(s => s.t) }); G.res = { time: G.time, best: isBest, prev: prev?.time, splits: G.splits, stats: [['Top speed', Math.round(G.top * hud.k) + ' ' + S.unit], ['Longest air', G.air.toFixed(1) + ' s'], ['Style', G.style], ['Tricks landed', G.tricks], ['Crashes', G.crashes], ['Drop', Math.round(hAt(0) - hAt(FINISH)) + ' m']] }; }
  };

  // ---------- loose snow
  const rnd = (a = 1) => (Math.random() * 2 - 1) * a, loc = (x, y, z) => new V3(x, y, z).applyQuaternion(Qn).add(P); let shakeK = 0, emitA = 0;
  function burst(n, k) { const v = ride.vel; for (let i = 0; i < n; i++) { const q = loc(rnd(.6), .1, rnd(1.4)); if (i % 3) spray.emit(q.x, q.y, q.z, v.x * .55 + rnd(2.6 * k), 1 + Math.random() * 2.2 * k, v.z * .55 + rnd(2.6 * k), .7 + Math.random() * .9, .25, 1.0 + Math.random() * 1.2, .30, 0); else spray.emit(q.x, q.y, q.z, v.x * .7 + rnd(3 * k), 2 + Math.random() * 3 * k, v.z * .7 + rnd(3 * k), .9, .012, .012, .9, 1); } }
  function snow(dt) {
    const v = ride.vel.length(), on = !ride.air && ride.state !== 'crash', sf = 1 - ride.ice * .8, X = new V3(1, 0, 0).applyQuaternion(Qn), F = new V3(0, 0, -1).applyQuaternion(Qn); if (on && v > 2) {
      emitA += dt; const slip = ride.slip, lean = ride.lean, N = Math.min(3, emitA * 60); emitA = 0; const rate = (n) => { n *= N; return (n | 0) + (Math.random() < n % 1 ? 1 : 0); };
      // track: a rooster tail, taller under throttle and boost
      const tq = (.25 + .75 * ride.thr) * clamp(v / 18, .2, 1) * sf * (ride.boosting ? 1.8 : 1); for (let i = rate(1.7 * tq); i--;) { const q = loc(rnd(.17), .12, 1.35); spray.emit(q.x, q.y, q.z, ride.vel.x * .55 - F.x * 3 + rnd(1.2), 1.4 + Math.random() * 3 * tq, ride.vel.z * .55 - F.z * 3 + rnd(1.2), .7 + Math.random() * .8, .22, 1.3 + Math.random(), .34 * (.5 + .5 * ride.powder), 0); } for (let i = rate(2.2 * tq); i--;) { const q = loc(rnd(.18), .12, 1.4); spray.emit(q.x, q.y, q.z, ride.vel.x * .5 - F.x * 5 + rnd(1.6), 2 + Math.random() * 4.4 * tq, ride.vel.z * .5 - F.z * 5 + rnd(1.6), .8, .014, .014, .8, 1); }
      // skis: bow wave in powder, a sheet of snow off the outside ski in a carve
      for (const s of [-1, 1]) { const out = clamp((-slip * s) * .16 + (-lean * s) * 1.5, 0, 1.6) * clamp(v / 16, 0, 1.4), bow = ride.powder * clamp(v / 22, 0, 1.3) * .75; for (let i = rate((out * 2.3 + bow * .8) * sf); i--;) { const q = loc(s * (.52 + Math.random() * .1), .10, -1.05 - Math.random() * .7), side = s * (1.2 + out * 3.4 * Math.random() + bow * 1.2); spray.emit(q.x, q.y, q.z, ride.vel.x * .80 + X.x * side + rnd(.5), .9 + Math.random() * (1.4 + 2.1 * out), ride.vel.z * .80 + X.z * side + rnd(.5), .45 + Math.random() * .6, .10, .55 + .9 * out * Math.random() + .3, .26 + .10 * out, 0); }
        for (let i = rate((out * 3.6 + bow * 1.5) * sf); i--;) { const q = loc(s * .5, .08, -1.2 - Math.random() * .6), side = s * (1.6 + 3.8 * out * Math.random()); spray.emit(q.x, q.y, q.z, ride.vel.x * .86 + X.x * side + rnd(.7), 1.3 + Math.random() * 3 * (.4 + out), ride.vel.z * .86 + X.z * side + rnd(.7), .7, .010, .010, .9, 1); } }
      trailS += v * dt; const strip = (x, w, z) => ({ l: loc(x - w, 0, z), r: loc(x + w, 0, z), s: trailS, wide: w > .15 }); trail.add([strip(-.475, .085, -.9), strip(.475, .085, -.9), strip(0, .22, 1.1)]);
    } else trail.lift(); trail.update(P.x, P.z); spray.update(dt, wind); flakes.update(dt, camVel, wind, (1 - U.uCave.value * .8) * .9);
  }

  // ---------- the crash: rider and machine part company
  const fl = { on: false, p: new V3(), v: new V3(), q: new THREE.Quaternion(), w: new V3() }; function fling() { fl.on = true; fl.p.copy(ride.pos); fl.v.copy(ride.vel).multiplyScalar(1.15); fl.v.y += 2.5; fl.v.x += rnd(2); fl.q.copy(ride.q); fl.w.set(rnd(5), rnd(4), rnd(5)); }
  function flingStep(dt) { fl.v.y -= 9.81 * dt; fl.p.addScaledVector(fl.v, dt); const w = fl.w.length(); fl.q.premultiply(new THREE.Quaternion().setFromAxisAngle(fl.w.clone().divideScalar(w || 1), w * dt)); const g = B.height(fl.p.x, fl.p.z) - .35; if (fl.p.y < g) { fl.p.y = g; fl.v.y = Math.abs(fl.v.y) * .22; fl.v.x *= .9; fl.v.z *= .9; fl.w.multiplyScalar(.82); } }

  // ---------- cameras
  const camVel = new V3(), camPrev = new V3(), camQ = new THREE.Quaternion(), cp = new V3(), cl = new V3(); let fov = 76, time = 0, sunV = 0, look = 0;
  const qx = new THREE.Quaternion(), AX = new V3(1, 0, 0), AY = new V3(0, 1, 0), AZ = new V3(0, 0, 1), nz = (a, b) => Math.sin(time * a + b) * .6 + Math.sin(time * a * 1.7 + b * 3) * .4;
  function cameras(dt, inp) {
    const v = ride.vel.length(), crash = ride.state === 'crash', fp = !S.cam && G.mode !== 'title' && !(G.mode === 'done' && G.t > .9) && !crash; let f = 76;
    if (fp) {
      const k = ss(12, 48, v), want = clamp(Math.atan2(ride.vel.y, Math.hypot(ride.vel.x, ride.vel.z)), -.5, .35); eyeV.y += (-eye.y * 130 - eyeV.y * 13 + (ride.air ? .5 : 0) - (ride.load - 1) * .7 * (ride.air ? 0 : 1)) * dt; eye.y = clamp(eye.y + eyeV.y * dt, -.17, .09); eye.x = ease(eye.x, ride.lean * .22 + ride.steer * .03, 7, dt); { const to = inp?.back ? Math.PI : 0; if (to !== look) { look = to; post.first = true; } }
      const sk = S.shake * (ride.air ? .15 : .35 + .5 * ride.powder + .5 * (1 - ride.ice)) * k + S.shake * shakeK + (slide.on ? S.shake * ss(70, 10, slideGap) * .8 : 0); cam.position.copy(new V3(eye.x + nz(23, 1) * .004 * sk, 1.475 + eye.y + nz(31, 2) * .007 * sk, .37 - (ride.boosting ? .02 : 0) + eye.y * .3)).applyQuaternion(Qn).add(P);
      const tq = Qn.clone().multiply(qx.setFromAxisAngle(AZ, ride.lean * .52)).multiply(qx.setFromAxisAngle(AY, -ride.steer * .075 + look)).multiply(qx.setFromAxisAngle(AX, (look > 1.5 ? -.16 : -.235 + clamp(want * .10, -.04, .04)) + eye.y * .25)); if (post.first) camQ.copy(tq); else camQ.slerp(tq, 1 - Math.exp(-(ride.trick ? 30 : 19) * dt)); cam.quaternion.copy(camQ).multiply(qx.setFromAxisAngle(AX, nz(27, 5) * .0035 * sk)).multiply(qx.setFromAxisAngle(AZ, nz(21, 7) * .0045 * sk)); f = 73 + 15 * k + (ride.boosting ? 7 : 0);
    } else {
      if (G.mode === 'title') { const a = .78 + Math.sin(time * .11) * .30, R = 4.9, px = Math.cos(a), pz = Math.sin(a), sh = clamp((cam.aspect - 1) * 1.7, 0, 1.45); cp.set(P.x + Math.sin(a) * R, P.y + 1.15 + .2 * Math.sin(time * .17), P.z - Math.cos(a) * R); cl.set(P.x + px * sh, P.y + 1.12, P.z + pz * sh); f = 40; cp.y = Math.max(cp.y, B.height(cp.x, cp.z) + .5); }
      else if (G.mode === 'done') { const a = G.t * .16 + .5; cp.set(P.x + Math.sin(a) * 5.4, P.y + 1.8, P.z - Math.cos(a) * 5.4); cl.set(P.x, P.y + 1.1, P.z); f = 46; cp.y = Math.max(cp.y, B.height(cp.x, cp.z) + .6); if (G.cut !== 1) { G.cut = 1; chaseReset = true; } }
      else { const h = new V3(ride.vel.x, 0, ride.vel.z); if (h.length() < 2) h.copy(ride.fwd); h.normalize(); const bk = inp?.back ? -1 : 1, dist = crash ? 6.6 : 4.6 + .9 * ss(15, 50, v), T0 = crash ? fl.p : P, w = new V3(T0.x - h.x * dist * bk, T0.y + (crash ? 2.8 : 1.95), T0.z - h.z * dist * bk); w.y = Math.max(w.y, B.height(w.x, w.z) + .9); const l = new V3(T0.x + h.x * 7 * bk, T0.y + (crash ? .5 : 1.15) + ride.vel.y * .12, T0.z + h.z * 7 * bk); if (crash) l.copy(T0).setY(T0.y + .7); if (chaseReset) { cp.copy(w); cl.copy(l); } else { cp.addScaledVector(ride.vel, dt); cl.addScaledVector(ride.vel, dt); cp.lerp(w, 1 - Math.exp(-6 * dt)); cl.lerp(l, 1 - Math.exp(-9 * dt)); } f = 58 + 16 * ss(12, 50, v) + (ride.boosting ? 6 : 0); }
      if (chaseReset) { post.first = true; chaseReset = false; } cam.position.copy(cp); const sk = S.shake * shakeK * .05; cam.position.y += nz(31, 2) * sk; cam.lookAt(cl); if (G.mode === 'run' && !crash) cam.rotateZ(-ride.lean * .22);
    }
    if (window.__orb) { const [a, R, h, t] = window.__orb; cam.position.set(P.x + Math.sin(a) * R, P.y + h, P.z - Math.cos(a) * R); cam.lookAt(P.x, P.y + (t ?? .8), P.z); f = 40; post.first = true; }
    if (post.first) fov = f; fov = ease(fov, f, 5, dt); cam.fov = fov * (cam.aspect < 1 ? 1.25 : 1); cam.updateProjectionMatrix(); cam.updateMatrixWorld(); if (post.first) camPrev.copy(cam.position); camVel.copy(cam.position).sub(camPrev).divideScalar(Math.max(dt, 1e-3)); camPrev.copy(cam.position); shakeK *= Math.exp(-5 * dt); return fp;
  }

  // ---------- one frame
  const st = { y: [0, 0], p: [0, 0] }, fwd = new V3();
  function frame(dt, inp, draw = true) {
    time += dt; U.uTime.value = time; const running = G.mode === 'run' || G.mode === 'done'; if (G.mode === 'count') { G.t += dt * 1.15; const n = 3 - Math.floor(G.t); if (n !== G.n && G.t >= 0) { G.n = n; if (n > 0) { hud.count(String(n)); snd.count(false); } else { hud.count('Go'); snd.count(true); G.mode = 'run'; ride.go = true; hud.last.t = null; } } }
    if (running) { acc += dt; let c = 0; while (acc >= STEP && c++ < 14) { prevP.copy(ride.pos); prevQ.copy(ride.q); const ps = ride.state; ride.step({ ...inp, trick: want }, STEP); if (ride.trick || !ride.air) want = null; if (G.mode === 'run') rules(STEP); if (ps === 'crash' && ride.state === 'ride') { prevP.copy(ride.pos); prevQ.copy(ride.q); fl.on = false; post.first = true; } acc -= STEP; if (ride.state === 'crash') flingStep(STEP); } if (c > 13) acc = 0; } else { ride.thr = inp?.thr || 0; ride.rpm = ease(ride.rpm, .12 + (G.mode === 'count' ? .7 * ride.thr : 0), 5, dt); ride.steer = ease(ride.steer, G.mode === 'title' ? Math.sin(time * .5) * .25 : inp?.steer || 0, 7, dt); prevP.copy(ride.pos); prevQ.copy(ride.q); }
    const al = running ? clamp(acc / STEP, 0, 1) : 1; P.lerpVectors(prevP, ride.pos, al); Qn.slerpQuaternions(prevQ, ride.q, al); const d = ride.d, v = ride.vel.length(); light(d);
    if (G.mode === 'done') { G.t += dt; if (G.t > 2.6 && !G.shown) { G.shown = true; hud.show('result'); hud.result(G.res); } }
    slideGap = slide.update(dt, d, v, cam); hud.slide = slide.on ? slide.d : -1e9; const fp = cameras(dt, inp);
    // machine
    for (let i = 0; i < 2; i++) { const s = i ? .475 : -.475, q = new V3(s, 0, -1.02).applyQuaternion(Qn).add(P), g = B.height(q.x, q.z) - q.y; st.y[i] = ease(st.y[i], ride.air ? -.07 : clamp(g, -.09, .15), 24, dt); st.p[i] = ride.air ? .10 : 0; } st.kmh = v * hud.k; st.night = U.uNight.value; cock.root.position.copy(P); cock.root.quaternion.copy(Qn); cock.root.visible = fp; cock.update(ride, dt, st);
    const sunHere = U.uNight.value > .5 ? 1 : B.sunAt(P.x, P.y + 1, P.z); if (av) { av.root.position.copy(P); av.root.quaternion.copy(Qn); av.show(!fp); if (!fp || frameN % 2 === 0) { av.st.crouch = ease(av.st.crouch, clamp(ride.imp + ride.preload * .8 + (ride.air ? .1 : .35 * ss(20, 45, v)), 0, 1), 10, dt); const t = ride.trick; av.st.sup = ease(av.st.sup, t?.kind === 'grab' && t.done > .08 && t.done < .8 ? 1 : 0, 9, dt); const cr = ride.state === 'crash'; if (cr) { const iq = Qn.clone().invert(); av.hold.position.copy(fl.p).sub(P).applyQuaternion(iq); av.hold.quaternion.copy(iq.multiply(fl.q)).multiply(qx.setFromAxisAngle(AY, Math.PI)); } else { av.hold.position.set(0, 0, 0); av.hold.quaternion.setFromAxisAngle(AY, Math.PI); } av.pose({ steer: ride.steer, lean: ride.lean, crouch: av.st.crouch, sup: av.st.sup, loose: cr ? 1 : 0, t: time }); } }
    // headlight: on in the cave and after dark
    U.uHead.value = Math.max(inCave(d - 8), U.uNight.value) * (ride.state === 'crash' ? .4 : 1); U.uHeadPos.value.copy(new V3(0, .82, -1.0).applyQuaternion(Qn).add(P)); U.uHeadDir.value.set(0, -.05, -1).applyQuaternion(Qn).normalize();
    if (running || G.mode === 'title' || G.mode === 'count') snow(dt);
    cam.getWorldDirection(fwd); const rear = fwd.z > .15; T.update(-cam.position.z, rear ? -1 : 1); W.update(-cam.position.z, rear); const up = post.mOut.uniforms; white = Math.max(0, white - dt * 1.5); up.hurt.value = ss(0, 1, white) * .96; up.frost.value = ease(up.frost.value, ride.boosting ? .55 - .33 * U.uNight.value : slide.on ? ss(60, 12, slideGap) * .8 : 0, 4, dt);
    { const s = U.uSun.value.clone().multiplyScalar(5000).add(cam.position).project(cam), facing = fwd.dot(U.uSun.value) > .2 && Math.abs(s.x) < 1.25 && Math.abs(s.y) < 1.25; sunV = ease(sunV, facing && U.uNight.value < .5 ? B.sunAt(cam.position.x, cam.position.y, cam.position.z) * (1 - U.uCave.value) : 0, 8, dt); up.sunV.value = sunV; up.sunUv.value.set(s.x * .5 + .5, s.y * .5 + .5); }
    post.amount = S.blur * clamp(dt > 0 ? (1 / 60) / Math.max(dt, 1 / 240) : 1, .4, 2) * .85; post.mBlur.uniforms.radial.value = ride.boosting ? .055 : .018 * ss(25, 50, v); hud.e.hud.classList.contains('on') && hud.frame(ride, { time: G.time || 0, cp: G.cp || 0, v, tag: G.tag });
    snd.frame({ v, rpm: ride.rpm, thr: ride.thr, contact: ride.air ? 0 : 1, ice: ride.ice || 0, powder: ride.powder, slip: ride.slip, boost: ride.boosting, cave: U.uCave.value, gap: slideGap, crowd: ss(4950, 5250, d), eng: G.mode === 'pause' ? 0 : ride.state === 'crash' ? .25 : 1 });
    if (draw) { SH.update(P, fwd); r.info.reset(); post.render(scene, cam); } frameN++;
  }
  let frameN = 0, lastT = 0;
  function loop(t) { requestAnimationFrame(loop); const raw = t - lastT; lastT = t; const dt = Math.min(.05, Math.max(.001, raw / 1000)) * (window.MOD && window.MOD.slow ? .45 : 1); if (raw < 200) pace(raw); if (G.mode === 'pause') { input(); return; } frame(dt, input()); }
  // draw every kind of place once now, so nothing has to be prepared in the middle of a run
  { const keep = S.cam; hud.loading('Warming the engine', .97); await tick(); snd.prep(); snd.start(); for (const [d, c] of (S.q === 'low' ? [] : [[START, 0], [2450, 0], [5200, 0]])) { S.cam = c; reset(d); if (d === 2450) slide.start(d - 40); G = { mode: 'count', t: -9, n: 4, time: 0, cp: 0, splits: [], best: null, sec: null, top: 0, air: 0, style: 0, tricks: 0, crashes: 0, warned: new Set(), tag: '' }; frame(1 / 60, input()); await tick(); } S.cam = keep; reset(); }
  title(); frame(1 / 60, input()); window.__ms = performance.now() - t0; hud.loading('', 1); hud.loaded(); window.__loadedAt = performance.now(); size(true);
  if (!DEBUG) requestAnimationFrame(t => { lastT = t; loop(t); });
  else { // hooks used by tools/*.py
    Object.assign(window, { __snd: snd, __T: T, __W: W, __sky: sky, __spray: spray, __flakes: flakes, __SH: SH, __scene: scene, __av: av, __cock: cock, __post: post, __U: U, __B: B, __G: () => G, __ride: ride, __S: S, __r: r, __cam: cam, __slide: slide, __act: act, __size: size, __info: () => [r.info.render.calls, r.info.render.triangles] });
    window.__run = o => { // ride for real with the pilot from distance d and stop after `sec`
      begin(); G.mode = 'run'; reset(o.d ?? START); ride.go = true; ride.vel.copy(ride.fwd).multiplyScalar(o.v ?? 0); G.cp = CHECKPOINTS.filter(c => c < ride.d).length; G.time = o.time || 0; hud.count(''); for (const k in o.set || {}) S[k] = o.set[k]; const n = Math.round((o.sec ?? 1) * 60), tr = o.trick; if (o.slide) slide.start(ride.d - o.slide); let used = false; for (let i = 0; i < n; i++) { const p = pilot(ride, { top: o.top || 38 }); if (o.steer !== undefined) p.steer = o.steer; if (o.boost) { p.boost = true; ride.boost = 1; } if (tr && ride.air && ride.airT > .15 && !used) { want = tr; used = true; } if (o.back) p.back = true; frame(1 / 60, p, i > n - 4 || i % 20 === 0); } return { d: ride.d | 0, v: (ride.vel.length() * 3.6) | 0, state: ride.state, air: +ride.airT.toFixed(2), gap: slideGap | 0, info: __info() }; };
    window.__step = (dt, inp, draw = true) => frame(dt, inp, draw); window.__pilot = pilot; window.__want = k => { want = k; }; // used by tools/clip.py
    window.__frame = dt => frame(dt, pilot(ride, { top: 38 }));
    window.__title = sec => { title(); for (let i = 0; i < sec * 60; i++) frame(1 / 60, null, i > sec * 60 - 4); };
    window.__view = (d, u = 0, up = 1.7, lk = 40, lu = null, ly = 0, fv = 78) => { light(d); cock.root.visible = false; if (av) av.root.visible = false; T.update(d); W.invalidate(); W.update(d); cam.fov = fv; cam.updateProjectionMatrix(); const x = cxAt(d) + u, y = B.height(x, -d) + up; cam.position.set(x, y, -d); const lx = cxAt(d + lk) + (lu ?? 0); cam.lookAt(lx, B.height(lx, -d - lk) + up + ly, -d - lk); cam.updateMatrixWorld(); post.first = true; U.uHead.value = U.uNight.value > .5 ? 1 : 0; U.uHeadPos.value.copy(cam.position); U.uHeadPos.value.y -= .4; cam.getWorldDirection(U.uHeadDir.value); for (let i = 0; i < 2; i++) { SH.update(cam.position, cam.getWorldDirection(new V3())); r.info.reset(); post.render(scene, cam); } return [r.info.render.calls, r.info.render.triangles, cam.position.y]; };
    window.__sim = (top = 38, max = 400) => { const r = new Ride(B, W.solids), log = [], ev = {}; r.go = true; r.on = (k, a) => { ev[k] = (ev[k] || 0) + 1; if (k === 'crash') log.push(['CRASH', a, r.d | 0, r.vel.length() | 0]); if (k === 'land' && a.T > .7) log.push(['land', r.d | 0, 'T' + a.T.toFixed(1), 'L' + (a.jump | 0), 'c' + a.closing.toFixed(1)]); }; let t = 0, next = 0, vs = []; while (r.state !== 'done' && t < max) { r.step(pilot(r, { top }), STEP); t += STEP; if (r.d > next) { vs.push([next, (r.vel.length() * 3.6) | 0, +(r.u || 0).toFixed(0)]); next += 250; } } return { t: t.toFixed(1), d: r.d | 0, ev, log, vs }; };
  }
  window.__ready = true;

  window.__CS = { ride, K, tch, pilot, get mode(){ return G.mode; } };
}
boot().catch(err => {
  const msg = String(err?.message || err || 'WebGL init failed');
  window.__errs.push(msg);
  const lt = document.getElementById('lt');
  if (lt) lt.textContent = 'Error: ' + msg;
});
