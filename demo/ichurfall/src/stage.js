// The 3D stage: renderer, lights, arena, camera, and the overlay canvas that
// effects are drawn on. Keeps the frame rate by lowering the render resolution
// when frames run slow.
import * as THREE from 'three';
import { toMetres } from './units.js';
import { buildArena, cheapShadows } from './arena.js';
import { arenaById } from './arenas.js';
import { setSurroundings, surroundings, highQuality } from './characters.js';
import { createPost } from './post.js';

const IS_MOBILE = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent) || (navigator.maxTouchPoints > 1 && Math.min(screen.width, screen.height) < 900);
const MIN_SCALE = IS_MOBILE ? 0.65 : 0.72; // below this the picture is visibly soft

export function createStage(parent) {
  const opt = new URLSearchParams(location.search); // ?aa=0, ?scale=0.8, for testing
  cheapShadows();
  const glOpts = { antialias: !IS_MOBILE && opt.get('aa') !== '0', powerPreference: 'high-performance', preserveDrawingBuffer: false, alpha: false };
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer(glOpts);
  } catch (err) {
    try {
      renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'default', alpha: false });
    } catch (err2) {
      try { window.IchorfallHost?.onError?.('WebGL init failed: ' + (err2?.message || err?.message || err2)); } catch {}
      throw err2;
    }
  }
  renderer.debug.checkShaderErrors = opt.has('debug'); // the check makes the page wait for every shader
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.setPixelRatio(Math.min(IS_MOBILE ? 1.25 : 1.5, devicePixelRatio || 1));
  renderer.domElement.addEventListener('webglcontextlost', (e) => {
    e.preventDefault();
    try { window.IchorfallHost?.onError?.('WebGL context lost'); } catch {}
  });
  renderer.domElement.addEventListener('webglcontextrestored', () => { due = true; });
  const overlay = document.createElement('canvas');
  overlay.className = 'overlay';
  parent.append(renderer.domElement, overlay);

  const scene = new THREE.Scene();
  let post = null; const getPost = () => (post ??= createPost(renderer));
  let clock = 0;
  const sun = new THREE.DirectionalLight(0xffdfae, 2.5);
  sun.castShadow = true;
  sun.shadow.mapSize.set(IS_MOBILE ? 512 : 1024, IS_MOBILE ? 512 : 1024);
  sun.shadow.bias = -0.0008;
  sun.shadow.normalBias = 0.045;
  Object.assign(sun.shadow.camera, { near: 1, far: 20 });
  const rim = new THREE.DirectionalLight(0x9db8ff, 2.2);
  rim.position.set(4, 4, -6);
  const hemi = new THREE.HemisphereLight(0xc4cde2, 0x9a8c7a, 2.0);
  scene.add(sun, sun.target, rim, hemi);
  // The place: built when chosen, its light on the fighters as well.
  let arena = null, coming = null;
  async function setArena(id) {
    const spec = arenaById(id);
    if (coming === spec.id) return ready;
    coming = spec.id;
    builtHq = highQuality();
    const next = buildArena(spec);
    ready = next.ready;
    await ready;
    if (coming !== spec.id) { next.dispose(); return; } // another was chosen meanwhile
    arena?.dispose();
    arena = next;
    scene.add(arena.root);
    const l = spec.light;
    sun.color.set(l.key[0]); sun.intensity = sunBase = l.key[1];
    rim.color.set(l.rim[0]); rim.intensity = l.rim[1];
    hemi.color.set(l.hemi[0]); hemi.groundColor.set(l.hemi[1]); hemi.intensity = hemiBase = l.hemi[2];
    if (highQuality()) { setSurroundings(renderer, l, arena.backdrop); scene.environment = surroundings(); } else { scene.environment = null; }
    if (highQuality() && !plain) getPost().set(spec.post);
    if (!IS_MOBILE && renderer.compile) renderer.compile(scene, camera);
    onArena?.(spec);
  }
  let builtHq = null;
  /** Build the arena again if the quality setting has changed since it was built. */
  function refresh() { if (coming && builtHq !== highQuality()) { const id = coming; coming = null; setArena(id); } }
  let onArena = null, hemiBase = 2.0, sunBase = 2.5, ready = Promise.resolve();
  const actors = new THREE.Group();
  scene.add(actors);

  const camera = new THREE.PerspectiveCamera(30, 16 / 9, 0.1, 90);
  const eye = new THREE.Vector3(0, 1.75, 8.2);
  camera.position.copy(eye);
  camera.lookAt(0, 1.3, 0);

  // --- Size and resolution -------------------------------------------------
  const size = { w: 0, h: 0 };
  let fixed = null;                                  // a test resolution
  // scale: the share of the display's own pixels that is drawn, across and down.
  let scale = +(opt.get('scale') ?? 1);
  const density = () => (fixed ? 1 : Math.min(IS_MOBILE ? 1.25 : 1.5, devicePixelRatio || 1));
  // Resizing the canvas wipes it. Done between frames, the browser shows the
  // empty canvas for a frame (a black blink), so a new size waits for the next
  // draw and is put in just before it.
  let due = false;
  const refit = () => { due = true; };
  function fit() {
    const rawW = fixed ? fixed[0] : (innerWidth || parent.clientWidth || document.documentElement.clientWidth || 0);
    const rawH = fixed ? fixed[1] : (innerHeight || parent.clientHeight || document.documentElement.clientHeight || 0);
    if (rawW < 10 || rawH < 10) {
      due = true; // retry next frame once WebView layout settles
      return;
    }
    due = false;
    const w = Math.max(1, rawW), h = Math.max(1, rawH);
    Object.assign(size, { w, h });
    renderer.setPixelRatio(scale * density());
    renderer.setSize(w, h, false);
    const ovScale = IS_MOBILE ? 0.7 : 0.9;
    overlay.width = Math.max(1, Math.round(w * ovScale));
    overlay.height = Math.max(1, Math.round(h * ovScale));
    camera.aspect = w / h;
    // Narrow windows: widen the view so both sides of a fight stay in frame.
    camera.fov = camera.aspect < 1.5 ? 30 * (1.5 / camera.aspect) ** 0.8 : 30;
    camera.updateProjectionMatrix();
  }

  // How hard the graphics chip works for a frame, where the browser will say.
  // (The gap between frames says little: it is the display's own rhythm, and a
  // covered window or a battery saver stretches it.)
  const gl = renderer.getContext(), timer = IS_MOBILE ? null : gl.getExtension('EXT_disjoint_timer_query_webgl2'), asked = [], spare = [];
  let gpu = 0, turn = 0;
  function timed(draw) {
    if (!timer) { draw(); return; }
    turn = (turn + 1) % 4; // one frame in four is timed: asking costs time too
    if (asked.length > 4 || turn) draw();
    else {
      const q = spare.pop() ?? gl.createQuery();
      gl.beginQuery(timer.TIME_ELAPSED_EXT, q);
      draw();
      gl.endQuery(timer.TIME_ELAPSED_EXT);
      asked.push(q);
    }
    if (turn === 3) while (asked.length && gl.getQueryParameter(asked[0], gl.QUERY_RESULT_AVAILABLE)) {
      const done = asked.shift();
      if (!gl.getParameter(timer.GPU_DISJOINT_EXT)) gpu = gl.getQueryParameter(done, gl.QUERY_RESULT) / 1e6;
      spare.push(done);
    }
  }
  const gaps = [], costs = [];
  let beat = 1000 / 60, tries = 0, hold = 0, stay = 0, before = null;
  // plain: this machine can't keep up even with fewer pixels, so the High quality
  // finish (post.js) is left off for the rest of the visit. The materials stay.
  let plain = opt.has('plain') || (IS_MOBILE && !opt.has('hq'));
  // lean: still too slow after that. Shadows are drawn every third frame and the
  // resolution may go lower. What a machine needed is remembered for the next visit.
  let lean = opt.has('lean');
  const PACE = 'ichorfall.pace', remember = (v) => { try { if (v) localStorage.setItem(PACE, v); else localStorage.removeItem(PACE); } catch { /* no storage */ } };
  if (!opt.has('scale')) {
    let was = null;
    try { was = localStorage.getItem(PACE); } catch { /* no storage */ }
    if (was) { plain = true; lean = was === 'lean'; scale = lean ? 0.6 : MIN_SCALE; }
  }
  const drop = () => { if (plain) lean = true; plain = true; remember(lean ? 'lean' : 'plain'); };
  let since = 0;
  /** After each frame: the gap since the last, and the milliseconds our own code took. Sets the resolution, at most once a second. */
  function pace(ms, cpu, menu = false) {
    if (opt.has('scale') || fixed) return;
    if (ms > 700) return; // the window was covered, or something was loading (a slow machine's frames still count)
    gaps.push(ms);
    costs.push(Math.max(cpu, gpu));
    since += ms;
    if (gaps.length < 50 && !(since > 1500 && gaps.length >= 8)) return; // a slow machine is not made to wait
    gaps.sort((x, y) => x - y);
    costs.sort((x, y) => x - y);
    const n = gaps.length, quick = gaps[Math.floor(n * 0.1)], mid = gaps[n >> 1], work = costs[Math.floor(n * 0.76)]; // a middling-heavy frame
    gaps.length = costs.length = since = 0;
    // The display's rhythm: the quickest frames show it. 40 Hz is the slowest believed.
    beat = quick < 25.5 ? Math.max(6.9, quick) : 1000 / 60;
    const room = Math.max(beat, 1000 / 60), least = menu ? (lean ? 0.75 : 0.9) : lean ? 0.6 : MIN_SCALE;
    // Under 30 frames a second: don't feel the way down, go.
    const drawn = !timer || gpu > room; // it is the drawing that is slow, not our own sums: fewer pixels will help
    if (!menu && mid > 34 && (!timer || work > room) && (!lean || (drawn && scale > least))) { drop(); if (drawn) scale = Math.min(scale, lean ? 0.6 : MIN_SCALE); before = null; hold = 12; refit(); return; }
    // Without the chip's word, dropped beats have to do.
    const heavy = timer ? work > room * 0.93 : mid > beat * 1.35;
    const light = timer ? work < room * 0.66 : mid < beat * 1.1;
    let next = scale;
    stay--;
    if (before && timer && work > before.work * 0.95) { next = before.scale; stay = 20; before = null; if (!menu && !plain) drop(); } // fewer pixels didn't help: the work is elsewhere, so keep it sharp, and drop the finish
    else if (heavy && !menu && !plain && (scale <= least || stay > 0)) { drop(); gaps.length = costs.length = 0; return; } // as soft as it goes, or softer didn't help: drop the finish
    else if (heavy && scale > least && stay <= 0) { next = scale - (timer && work > room * 1.25 ? 0.1 : 0.05); tries++; hold = 4 + tries * 2; before = { work, scale }; }
    else if (light && scale < 1 && --hold <= 0) next = scale + 0.05;
    else before = null;
    next = Math.round(Math.max(least, Math.min(1, next)) * 100) / 100;
    if (next !== scale) { scale = next; refit(); if (scale === 1 && !menu) remember(null); } // it copes after all
  }
  /** A menu is never drawn below this. */
  function clear_() { since = 0; if (!lean && scale < 0.9 && !opt.has('scale')) { scale = 0.95; refit(); } gaps.length = costs.length = 0; hold = 0; }
  addEventListener('resize', refit);
  if (typeof ResizeObserver !== 'undefined') {
    try { new ResizeObserver(refit).observe(parent); } catch {}
  }
  fit();

  // --- Camera --------------------------------------------------------------
  const want = new THREE.Vector3(), look = new THREE.Vector3(0, 1.3, 0), lookWant = new THREE.Vector3();
  const eyeV = new THREE.Vector3(), lookV = new THREE.Vector3(), gap = new THREE.Vector3();
  /** Bring p to where it is wanted as a weight on a spring would come: it gathers
   *  speed, slows down and stops without a jolt. Exact for a step of any length. */
  function glide(p, vel, to, w, dt) {
    const e = Math.exp(-w * dt);
    gap.subVectors(p, to);
    vel.addScaledVector(gap, w); // now the spring's second constant
    p.copy(to).addScaledVector(gap, e).addScaledVector(vel, dt * e);
    vel.multiplyScalar(1 - w * dt).addScaledVector(gap, -w).multiplyScalar(e);
  }
  const ramp = (a, b, t) => { const u = Math.min(1, Math.max(0, (t - a) / (b - a))); return u * u * (3 - 2 * u); };
  /** A foe's entrance: from low and near as he walks in, then back to the fight before
   *  it starts. Never turned to the right: past him the arena ends. */
  function entrance(b) {
    if (b.phase !== 'intro' && b.phase !== 'champion') return;
    const u = b.introT / (b.phase === 'champion' ? 1.9 : 2.4), w = ramp(0, 0.24, u) * (1 - ramp(0.46, 0.8, u)) * 0.85;
    if (!(w > 0)) return;
    const [x, y, z] = toMetres(b.boss.x, -b.boss.y, b.boss.z), tall = b.boss.spec.heightScale ?? 1;
    shot.set(x - 0.3, y + 0.9 * tall, z + 2.9 * tall); want.lerp(shot, w);
    shot.set(x - 0.5, y + 1.28 * tall, z); lookWant.lerp(shot, w);
  }
  const shot = new THREE.Vector3();
  function frame(b, fx, dt) {
    const p = b.player;
    if (b.boss) {
      // Duel: hold both fighters, closing in as they close.
      const [ax, ay] = toMetres(p.x, -p.y, p.z), [bx, by] = toMetres(b.boss.x, -b.boss.y, b.boss.z);
      const mid = (ax + bx) / 2, span = Math.min(5.2, Math.abs(ax - bx));
      const high = Math.max(ay, by);
      const wide = b.phase === 'champion' ? 1 : 0; // fought across the lanes: from higher and further back
      const up = Math.max(b.lift ?? 0, b.myLift ?? 0); // something held overhead: look up and stand back for it
      want.set(mid, 1.6 + high * 0.35 + up * 0.35 + wide * 0.75, 5.3 + span * 0.75 + up * 1.5 + wide * 1.5);
      lookWant.set(mid, 1.28 + high * 0.35 + up * 0.52 - wide * 0.1, 0);
      entrance(b);
      if (b.result === 'victory' && b.endT !== null) { // the last foe is down: slowly in on the one who stands
        const w = b.endT > 9 ? 1 : ramp(2.2, 0.6, b.endT); // it is without end once the result is up
        want.x += (ax - mid) * 0.45 * w; lookWant.x += (ax - mid) * 0.45 * w;
        want.y -= 0.2 * w; lookWant.y -= 0.24 * w; want.z *= 1 - 0.26 * w;
      }
    } else {
      const [x, y, z] = toMetres(p.x + p.facing * 90, -p.y, p.z);
      const cx = Math.max(-1.9, Math.min(1.9, x));
      const up = b.myLift ?? 0;
      want.set(cx, 2.0 + y * 0.25 + up * 0.3, 8.0 + z * 0.15 + up * 1.2);
      lookWant.set(cx, 1.25 + y * 0.3 + up * 0.55, 0);
    }
    glide(eye, eyeV, want, 9, dt);
    glide(look, lookV, lookWant, 9, dt);
    const s = fx.shake * 0.0022 * (stage.steady ? 0 : 1);
    camera.position.set(eye.x + (Math.random() - 0.5) * s, eye.y + (Math.random() - 0.5) * s, eye.z);
    camera.lookAt(look);
    camera.updateMatrixWorld();
    // The shadow covers what the camera sees.
    const half = Math.max(3.4, eye.z * 0.62);
    const c = sun.shadow.camera;
    if (Math.abs(c.right - half) > 0.15) { Object.assign(c, { left: -half, right: half, top: 3.6, bottom: -2.6 }); c.updateProjectionMatrix(); }
    sun.position.set(look.x - 1.8, 6.5, 6.8);
    sun.target.position.set(look.x, 0.6, 0);
    const dark = 1 - 0.38 * (fx.night ?? 0);
    hemi.intensity = hemiBase * dark + fx.flash * 1.6;
    sun.intensity = sunBase * dark;
    arena?.update(dt, fx.flash);
  }

  /** The title's view: low, from the side, drifting a little. */
  function titleFrame(dt, t) {
    if (!(size.w > 0 && size.h > 0)) fit();
    if (!Number.isFinite(eye.x) || !Number.isFinite(eye.y) || !Number.isFinite(eye.z)) eye.set(0.05, 0.78, 6.2);
    if (!Number.isFinite(look.x) || !Number.isFinite(look.y) || !Number.isFinite(look.z)) look.set(0.05, 1.42, -1);
    eyeV.set(0, 0, 0); lookV.set(0, 0, 0);
    const aspect = size.w > 0 && size.h > 0 ? size.w / size.h : 16 / 9;
    const wide = Math.min(1, aspect / 1.6);
    want.set(0.05 + Math.sin(t * 0.21) * 0.16, 0.78 + Math.sin(t * 0.17) * 0.05, 6.2 / Math.max(0.6, wide));
    lookWant.set(0.05, 1.42, -1);
    const k = 1 - Math.exp(-3 * dt);
    eye.lerp(want, k);
    look.lerp(lookWant, k);
    camera.position.copy(eye);
    camera.lookAt(look);
    camera.updateMatrixWorld();
    const c = sun.shadow.camera;
    if (Math.abs(c.right - 4) > 0.05) { Object.assign(c, { left: -4, right: 4, top: 3.8, bottom: -2.6 }); c.updateProjectionMatrix(); }
    sun.position.set(-1.8, 6.5, 6.8);
    sun.target.position.set(0, 0.6, 0);
    hemi.intensity = hemiBase;
    sun.intensity = sunBase;
    arena?.update(dt, 0);
  }

  /** The selection screen's view: the god full length, left of centre of the space between the panels. */
  function showFrame(dt) {
    if (!(size.w > 0 && size.h > 0)) fit();
    if (!Number.isFinite(eye.x) || !Number.isFinite(eye.y) || !Number.isFinite(eye.z)) eye.set(0, 1.3, 5.25);
    if (!Number.isFinite(look.x) || !Number.isFinite(look.y) || !Number.isFinite(look.z)) look.set(0, 0.97, 0);
    eyeV.set(0, 0, 0); lookV.set(0, 0, 0);
    const aspect = size.w > 0 && size.h > 0 ? size.w / size.h : 16 / 9;
    const wide = Math.min(1, aspect / 1.6), d = 5.25 / Math.max(0.62, wide);
    const dx = -0.02 * d, up = showTall; // the story hangs to the left, the sheet to the right
    want.set(dx, 1.3 * up, d * up);
    lookWant.set(dx, 0.97 * up, 0);
    const k = 1 - Math.exp(-6 * dt);
    eye.lerp(want, k);
    look.lerp(lookWant, k);
    camera.position.copy(eye);
    camera.lookAt(look);
    camera.updateMatrixWorld();
    const c = sun.shadow.camera;
    if (Math.abs(c.right - 3.4) > 0.05) { Object.assign(c, { left: -3.4, right: 3.4, top: 3.6, bottom: -2.6 }); c.updateProjectionMatrix(); }
    sun.position.set(-1.8, 6.5, 6.8);
    sun.target.position.set(0, 0.6, 0);
    hemi.intensity = hemiBase;
    sun.intensity = sunBase;
    arena?.update(dt, 0);
  }

  let renderErrorLogged = false;
  const v = new THREE.Vector3();
  let showTall = 1, beats = 0;
  const stage = {
    /** How tall the fighter on show is, beside a god. */
    set tall(k) { showTall = k; },
    renderer, scene, camera, overlay, actors, size, pace, setArena, refresh, set onArena(fn) { onArena = fn; }, get ready() { return ready; }, get arena() { return coming; },
    setSize(w, h) { fixed = w ? [w, h] : null; fit(); },
    get scale() { return scale; },
    frame, showFrame, titleFrame, steady: false,
    idle(dt) { arena?.update(dt, 0); },
    render() {
      clock += 1 / 60;
      if (due || !(size.w > 0 && size.h > 0)) fit();
      if (!(size.w > 0 && size.h > 0)) return;
      renderer.shadowMap.autoUpdate = !lean;
      if (lean && ++beats % 3 === 0) renderer.shadowMap.needsUpdate = true;
      try {
        timed(() => (highQuality() && !plain ? getPost().render(scene, camera, clock) : renderer.render(scene, camera)));
      } catch (err) {
        if (!renderErrorLogged) {
          renderErrorLogged = true;
          console.error('Stage render failed:', err);
          try { window.IchorfallHost?.onError?.('Render error: ' + (err?.message || err)); } catch {}
        }
      }
    },
    get work() { return { gpu, beat, scale, plain, lean, pixels: [renderer.domElement.width, renderer.domElement.height], timer: !!timer }; },
    sharpen: clear_,
    /** Metres to the 1080-tall screen the overlay uses. */
    project(x, y, z) {
      v.set(x, y, z).project(camera);
      return { x: ((v.x + 1) / 2) * 1080 * camera.aspect, y: ((1 - v.y) / 2) * 1080 };
    },
    overlayScale: () => overlay.height / 1080,
    add(o) { actors.add(o); },
    remove(o) {
      actors.remove(o);
      o.traverse((m) => { if (m.isSkinnedMesh) m.skeleton.dispose(); });
    },
    clear() { for (const o of [...actors.children]) this.remove(o); eye.set(0, 1.75, 8.2); look.set(0, 1.3, 0); },
  };
  return stage;
}
