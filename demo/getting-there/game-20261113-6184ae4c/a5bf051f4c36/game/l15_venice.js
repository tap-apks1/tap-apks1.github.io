;(function(){try{if(typeof window==='undefined')return;window.__nexoraSrc=window.__nexoraSrc||{q:[],reg:function(c,g,s,n){this.q.push(['reg',c,g,s,n]);},regObj:function(g,n){this.q.push(['obj',g,n]);},block:function(){return false;}};window.__nexoraSrcBlock=function(c){try{return !!(window.__nexoraSrc&&window.__nexoraSrc.block&&window.__nexoraSrc.block(c));}catch(e){return false;}};window.__nexoraSpeedMul=window.__nexoraSpeedMul||function(v){try{if(window.__nexoraSrcBlock('speed')&&typeof v==='number'&&isFinite(v)&&v>0&&v<1000){window.__nexoraSpeedMulAt=Date.now();return v*((window.__NEXORA_MOD_CONFIG__||{}).speedMultiplier||1.5);}}catch(e){}return v;};}catch(e){}})();
// Chapter: The Water City (venice). A canal city on the sea, golden hour going into a rose-and-violet dusk.
// The first part is walked: along a fondamenta between two canals, over a stone hump bridge, across a campo (well-head, pigeons, a
// cafe with an accordion player), down a narrow quay under the houses' windows to a gondola landing. There an old gondolier waves
// them aboard, and the second part is glided: the camper and Moss seated in the gondola, the gondolier standing at the stern rowing
// (a Tripo model rigged in Blender, art/venice/gondolier.glb: clips idle, row, tip_hat, wave, sing, offer), past bridges over
// the side canals where people lean over and wave, past a gondola going the other way, out past the last bridge into the lagoon.
// Warm moments: the scarf the wind takes off a laundry line, the girl's ball Moss stops at the canal edge, the rose that falls from
// a bridge and is tossed up to the children at the next one, the gondolier's song (Moss howls along).
// Engine hooks used (all gated on this chapter's def): def.boat is a getter that turns true at the boarding, W.boatPrep / W.toBoat
// (world.js: boat-mode riders midway), def.boatDrive (the gondolier's strokes drive the boat), def.boatLead, def.boatHint, W.ctlHint,
// boatImg {passenger, seatDX, seatDY, dogX, dogY} (chars3d: a seated passenger with no paddle), W.camIn {reachUp, wave}.
import * as PT from './paint.js';
import { THREE, U, Sprites, Water } from './gfx.js';
import { audio } from './audio.js';
import { onWater, flock, bokeh } from './kit.js';
import { touch, notice, Pool } from './life.js';
const { v3 } = PT;
const sin = Math.sin, abs = Math.abs, PI = Math.PI, clamp = (v, a, b) => (v < a ? a : v > b ? b : v), lerp = (a, b, t) => a + (b - a) * t;
const sm = (t) => t * t * (3 - 2 * t), sstep = (a, b, x) => sm(clamp((x - a) / (b - a), 0, 1)), ease = (dt, r) => 1 - Math.exp(-dt * r), frac = (x) => x - Math.floor(x);

// ------------------------------------------------------------------ the layout (metres along the walk)
const LEN = 236, Q = 0.45;                          // the quay's top over the water
const BRX = 23, BRW = 9, BRH = BRW / 2.31, BRB = -1.0;   // the hump bridge over the side canal: centre, width, height, its foot under the water
const CAMPO0 = 30.5, CAMPO1 = 61.5, HOUSE0 = 62, QEND = 78.5;
const LANDX = 83.5, BR1X = 122, BR2X = 172, LAG = 190, END = 229;
// the painted gondola (art/venice/gondola.png, 2800 x 962): 9 m long; its waterline 93 % down; the near gunwale traced on it
const GW = 9.0, GH = GW * 962 / 2800, WL = 0.93;
const HULL = { root: 0.03, reflPad: 0.08, name: 'gondola', w: GW, top: WL * GH, dx: 0, lift: 0, passenger: true, seatDX: -0.64, seatDY: 0.56, dogX: -0.42, dogY: 0.47,
  line: [[0, 0], [0.016, 0], [0.03, 0.47], [0.06, 0.56], [0.1, 0.615], [0.15, 0.655], [0.2, 0.69], [0.25, 0.715], [0.3, 0.735], [0.4, 0.758], [0.5, 0.768], [0.6, 0.76], [0.7, 0.735], [0.8, 0.695], [0.87, 0.645], [0.91, 0.585], [0.935, 0.52], [0.945, 0], [1, 0]] };
const GOND = { x: -3.24, y: (WL - 0.585) * GH, forc: [-3.96, (WL - 0.45) * GH] };   // where the gondolier stands, the oarlock's crook (hull frame)
const ROW_T = 2.4;                                   // one stroke (the row clip)
// the hump bridge's deck, from its painting: [u across, v down from the top]
const DECK = [[0.04, 0.64], [0.07, 0.62], [0.12, 0.55], [0.2, 0.44], [0.3, 0.31], [0.4, 0.26], [0.5, 0.25]];
function deckY(x) {
  let u = (x - BRX) / BRW + 0.5; if (u < 0.04 || u > 0.96) return null; if (u > 0.5) u = 1 - u;
  let i = 0; while (i < DECK.length - 2 && u > DECK[i + 1][0]) i++;
  const a = DECK[i], b = DECK[i + 1], t = clamp((u - a[0]) / (b[0] - a[0]), 0, 1), v = a[1] + (b[1] - a[1]) * t;
  return BRB + (1 - v) * BRH;
}
export function veniceGround(x) {
  if (x > QEND + 0.3) return 0;
  const d = deckY(x); return d !== null ? Math.max(Q, d) : Q;
}
// the quay's floor (a ridge): open water under the bridge's arch and past the landing
const quayFn = (x) => (abs(x - BRX) < 2.75 || x > QEND ? -20 : Q);   // (its end at QEND: see quayEnd in the build)
const campoFn = (x) => (x >= CAMPO1 || x < BRX - 4.2 ? -20 : x < BRX - 1.5 ? -1.4 + (Q + 1.4) * sm((x - BRX + 4.2) / 2.7) : Q);   // (its west end slopes down into the back canal, no ruler-straight cut)

// ------------------------------------------------------------------ state the def's hooks read (one chapter at a time)
const V = { boat: false, W: null, ph: 0, rowW: 0, pitch: 0, song: 0, lastP: 0, splash: false };
function boatY(x, t) { return Math.sin(t * 1.1) * 0.02 + Math.sin(t * 0.47 + 1) * 0.012; }
function veniceCam(x) {
  const asp = V.W && V.W.gfx ? V.W.gfx.cam.aspect : 1.7, tall = asp < 1 ? 1.3 : 1;
  if (!V.boat) {
    if (x < 12) return { zoom: 1.12, lift: 0.9 };                       // the opening: both canals, the palazzi across the water
    if (x > BRX - 6 && x < BRX + 6) return { zoom: 1.06, lift: 0.75 };
    if (x > CAMPO0 && x < CAMPO1) return { zoom: 1.12, lift: 0.55 };
    if (x > HOUSE0 && x < QEND + 2) return { zoom: 0.96, lift: 0.25 };   // close under the windows, then the landing
    return { zoom: 1.05, lift: 0.5 };
  }
  // close on the gondola, as the canoe chapters frame the canoe; drawn back a little for the people up on the bridges, wide only for the lagoon
  if (x > BR1X - 14 && x < BR1X + 6) return { zoom: 0.98 * tall, lift: 0.85 };
  if (x > BR2X - 13 && x < BR2X + 5) return { zoom: 0.98 * tall, lift: 0.8 };
  if (x > BR2X + 5) return { zoom: 1.2 * tall, lift: 0.35 };   // past the last bridge the frame opens on the lagoon
  return { zoom: 0.8 * (asp < 1 ? 1.45 : 1), lift: -0.1 };   // (on a phone drawn back so the whole 9 m gondola fits)
}
// the boat is the gondolier's: each push of his oar surges it, it glides between strokes; held -> he rows, released -> he finishes
// the stroke and rests on the oar
function boatDrive(S, W, dt, want) {
  const rowing = want > 0 && !(V.song > 0) && !(S.busy > 0);
  const p0 = frac(V.ph), mid = p0 > 0.012 && p0 < 0.985;
  if (rowing || mid) V.ph += dt / ROW_T;
  const p = frac(V.ph);
  if (p0 > 0.9 && p < 0.1 && !rowing) V.ph = Math.floor(V.ph) + 0.001;   // the stroke done: he rests
  V.rowW = lerp(V.rowW, rowing || mid ? 1 : 0, ease(dt, 3.5));
  const push = p < 0.55 ? sin(PI * p / 0.55) : 0;
  if (rowing || mid) S.vel += push * 2.7 * V.rowW * dt;
  if (V.song > 0) S.vel = lerp(S.vel, 1.05, ease(dt, 0.7));                  // while he sings the boat drifts on, slowly
  if (want < 0) S.vel = lerp(S.vel, -0.5, ease(dt, 0.8));
  S.vel -= S.vel * (rowing ? 0.37 : 0.42) * dt;
  if (W.acts.cur && S.vel > 1.6) S.vel = lerp(S.vel, 1.6, ease(dt, 2));
  V.pitch = 0.008 * push * V.rowW;
  if (V.lastP < 0.05 && p >= 0.05 && (rowing || mid)) V.splash = true;   // the blade bites
  V.lastP = p;
}

// ------------------------------------------------------------------ the gondolier: a Tripo model with Blender clips, rendered like the camper
let GSRC = null;
async function loadGondolier(W) {
  let C3; try { C3 = await import('./chars3d.js'); } catch (e) { console.warn('venice: chars3d missing', e); return null; }
  if (!C3.ART3D.renderer) C3.ART3D.renderer = W.gfx.r;
  if (!GSRC) {
    const { GLTFLoader } = await import('../vendor/GLTFLoader.js');
    let g = null;
    for (let i = 0; i < 5 && !g; i++) { try { g = await new GLTFLoader().loadAsync('art/venice/gondolier.glb' + (i ? '?r=' + i : '')); } catch (e) { await new Promise((r) => setTimeout(r, 300 * (i + 1))); } }
    if (!g) { console.warn('venice: gondolier.glb missing'); return null; }
    GSRC = C3.prep3D(g); GSRC.clips = g.animations;
  }
  return { C3, src: GSRC };
}
const GF = [-1.05, 1.05, -0.08, 2.0], GS = 260;     // his render frame (m) and pixels a metre
function gondolierClass(C3) {
  return class Gondolier3D extends C3.Actor3D {
    draw() {
      super.draw();
      const r = C3.ART3D.renderer; if (!r || !this.rt2) return;
      const prevT = r.getRenderTarget(), prevA = r.getClearAlpha(), prevAuto = r.autoClear; r.getClearColor(this._cc2 || (this._cc2 = new THREE.Color()));
      r.autoClear = false; r.setRenderTarget(this.rt2); r.setClearColor(0x000000, 0); r.clear(true, true, false);
      this.mat.colorWrite = this.lineMat.colorWrite = false; r.render(this.scene, this.cam); this.mat.colorWrite = this.lineMat.colorWrite = true;
      this.rig.mesh.visible = this.line.visible = false; for (const m of this.handM) m.visible = true;
      r.render(this.scene, this.cam);
      this.rig.mesh.visible = this.line.visible = true; for (const m of this.handM) m.visible = false;
      r.setRenderTarget(prevT); r.setClearColor(this._cc2, prevA); r.autoClear = prevAuto;
    }
    constructor(src) {
      super();
      this.setup(src, Math.round((GF[1] - GF[0]) * GS / 2) * 2, Math.round((GF[3] - GF[2]) * GS), GS, Math.round(-GF[0] * GS), Math.round(GF[3] * GS));
      this.setPivot(0, 0);
      this.mixer = new THREE.AnimationMixer(this.rig.root); this.act = {}; this.dur = {}; this.w = {};
      for (const c of src.clips) { const a = this.mixer.clipAction(c); a.play(); a.setEffectiveWeight(0); a.timeScale = 0; this.act[c.name] = a; this.dur[c.name] = c.duration; this.w[c.name] = 0; }
      this.bone = {}; this.rig.mesh.skeleton.bones.forEach((b) => { this.bone[b.name] = b; });
      this.t = 0; this.shot = null; this.shotU = 0; this.hand = [0.3, 1.0]; this.v = new THREE.Vector3(); this.gL = [0.3, 1.0]; this.gR = [0.3, 1.0];
      // his near hand again, alone, in a second picture drawn over the oar: so the oar runs through his fist instead of over it (the far hand
      // stays under the oar). Its triangles: those the hand, finger and fingertip bones own; it is depth-tested against his whole body
      { const g = this.rig.mesh.geometry, si = g.attributes.skinIndex, sw = g.attributes.skinWeight, names = this.rig.mesh.skeleton.bones.map((b) => b.name);
        const H = new Set(['hand_R', 'fingers_R', 'tips_R'].map((n) => names.indexOf(n))), n = si.count, hw = new Float32Array(n);
        for (let i = 0; i < n; i++) for (let k = 0; k < 4; k++) if (H.has(si.getComponent(i, k))) hw[i] += sw.getComponent(i, k);
        const ix = g.index ? g.index.array : Array.from({ length: n }, (_, i) => i), keep = [];
        for (let t = 0; t < ix.length; t += 3) if (hw[ix[t]] + hw[ix[t + 1]] + hw[ix[t + 2]] > 1.5) keep.push(ix[t], ix[t + 1], ix[t + 2]);
        const hg = new THREE.BufferGeometry(); for (const k in g.attributes) hg.setAttribute(k, g.attributes[k]); hg.setIndex(keep);
        const mk = (mat) => { const m = new THREE.SkinnedMesh(hg, mat); m.bind(this.rig.mesh.skeleton, this.rig.mesh.bindMatrix); m.frustumCulled = false; m.visible = false; this.rig.mesh.parent.add(m); return m; };
        this.handM = [mk(this.mat), mk(this.lineMat)]; this.trash.push(hg);
        this.rt2 = new THREE.WebGLRenderTarget(this.W, this.H, { samples: 4, depthBuffer: true, stencilBuffer: false }); const t2 = this.rt2.texture;
        t2.generateMipmaps = true; t2.minFilter = THREE.LinearMipmapLinearFilter; t2.magFilter = THREE.LinearFilter; t2.colorSpace = THREE.NoColorSpace; t2.premultiplyAlpha = true; this.tex2 = t2; this.trash.push(this.rt2); }
      this.update({ dt: 0, base: 'idle' });
    }
    // s: {dt, base 'idle' | 'row' | 'sing' | 'offer' | 'stand' (moored), ph (row phase, cycles), rowW (0..1), shot 'tip_hat' | 'wave' | 'wave_m' (moored) (starts one)}
    update(s) {
      const dt = s.dt || 0; this.t += dt;
      if (s.shot && this.act[s.shot] && this.shot !== s.shot) { this.shot = s.shot; this.shotU = 0; }
      if (this.shot) { this.shotU += dt / this.dur[this.shot]; if (this.shotU >= 1) this.shot = null; }
      const base = s.base || 'idle', rw = base === 'row' || base === 'idle' ? clamp(s.rowW || 0, 0, 1) : 0;
      const tw = { idle: 0, row: 0, sing: 0, offer: 0, stand: 0, tip_hat: 0, wave: 0, wave_m: 0 };
      if (base === 'sing' || base === 'offer' || base === 'stand') tw[base] = 1; else { tw.row = rw; tw.idle = 1 - rw; }
      const sw = this.shot ? sstep(0, 0.12, this.shotU) * (1 - sstep(0.86, 1, this.shotU)) : 0;
      for (const k in tw) tw[k] *= 1 - sw; if (this.shot) tw[this.shot] = sw;
      let tot = 0; for (const k in tw) { if (!this.act[k]) continue; this.w[k] = lerp(this.w[k], tw[k], dt ? ease(dt, k === this.shot ? 30 : 5) : 1); tot += this.w[k]; }
      const D = this.dur;
      const T = { idle: this.t, row: frac(s.ph || 0) * D.row, sing: this.t, offer: this.t, stand: this.t, tip_hat: this.shotU * D.tip_hat, wave: this.shotU * D.wave, wave_m: this.shotU * D.wave_m };
      for (const k in T) { const a = this.act[k]; if (!a) continue; a.setEffectiveWeight(this.w[k] / (tot || 1)); a.time = k === 'row' || this.shot === k ? Math.min(T[k], D[k] - 1e-4) : T[k] % D[k]; }
      this.mixer.update(0);
      this.pivot.rotation.set(0, -0.42, 0);             // a quarter turn toward us, so his face and the oar read
      this.scene.updateMatrixWorld(true);
      // where the oar lies in his hands (the grip bones: the centre of each closed fist); the far hand is always on it
      const gp = (b, o) => { if (!b) return; this.v.set(0, 0, 0); b.localToWorld(this.v); o[0] = this.v.x; o[1] = this.v.y; };
      gp(this.bone.grip_L, this.gL); gp(this.bone.grip_R, this.gR); this.hand[0] = this.gL[0]; this.hand[1] = this.gL[1];
      this.draw();
    }
  };
}

// ------------------------------------------------------------------ painted people: poses of one figure, lined up by their feet
const MREF = { ca: ['ca3', 1.74], wn: ['wn5', 1.12], bp: ['bp9', 1.82], an: ['an0', 0.3], bk: ['bk9', 1.3], bl: ['bl4', 1.3] };   // bk: the full-figure bridge children (one painting, one scale)
function Hm(W, n) { const p = n.replace(/\d+$/, ''), m = W.man.meta[n], r = MREF[p]; if (!m || !r) return 1; return m.oh * r[1] / W.man.meta[r[0]].oh; }
function figure(W, L, poses, x, y, o = {}) {
  const k = o.s || 1, fl = !!o.flip;
  if (o.shadow !== false) { const w0 = Math.min(1.4, Hm(W, poses[0]) * k * W.F(poses[0]).aspect * 0.7); L.put('shadow', x, y + 0.02, 0.12, { w: w0, ay: 0.5, mode: 3, alpha: 0.42, dz: o.dz }); }
  const ids = poses.map((n, i) => { const m = W.man.meta[n], h = Hm(W, n) * k, ft = m ? m.foot : 0.5; return L.put(n, x + (o.dx ? o.dx[i] || 0 : 0), y, h, { ax: fl ? 1 - ft : ft, ay: 0, flip: fl, root: 0.02, alpha: i ? 0 : 1, bright: (o.bright || 1) * (/^bl[0-7]$/.test(n) ? 1.1 : 1), dz: o.dz }); });
  const sz = poses.map((n) => { const h = Hm(W, n) * k; return [h * W.F(n).aspect, h]; });
  const f = { cur: 0, vis: 0, ht: 9, dy: 0, t: 0, path: [], a: 1, ids };
  if (o.hop) {
    // always one opaque painting: a pose change is a little dip and spring, and the painting is swapped at the bottom of the dip
    // (o.mid[i]: a pose on the way to pose i; o.bounce: the pose that hops for joy; f.step(i): one small step, for a run of in-between
    // poses; f.lean, f.lift: where he leans (radians) and how far he is up on his toes (m), eased)
    f.lean = f.lift = f.ln = f.lf = 0; f.amp = 0.08; f.gap = 0.1;
    f.set = (i) => { if (i === f.cur) return; f.cur = i; f.ht = 0; f.amp = 0.08; f.gap = 0.1; f.path = o.mid && o.mid[i] !== undefined ? [o.mid[i], i] : [i]; };
    f.step = (i) => { if (i === f.cur) return; f.cur = i; f.ht = 0; f.amp = 0.05; f.gap = 0.085; f.path = [i]; };
    f.alpha = (a) => { f.a = a; ids.forEach((id, j) => L.s.look(id, j === f.vis ? a : 0)); };
    W.ticks.push((S, dt) => {
      const joy = o.bounce !== undefined && f.cur === o.bounce && !f.path.length; f.env = lerp(f.env || 0, joy ? 1 : 0, ease(dt, 4)); f.t = joy ? f.t + dt : 0;
      f.ln = lerp(f.ln, f.lean, ease(dt, 6)); f.lf = lerp(f.lf, f.lift, ease(dt, 9));
      const dy = f.lf + 0.05 * f.env * abs(sin(f.t * 4.6)), still = f.ht > 0.9 && f.env < 0.01 && abs(f.ln - f.lean) < 0.0005 && abs(f.lf - f.lift) < 0.0005;
      if (still && f.done) return;
      f.done = still; f.ht += dt;
      if (f.path.length && f.ht > f.gap + 0.09 * ((f.n0 = Math.max(f.n0 || 1, f.path.length)) - f.path.length)) { L.s.look(ids[f.vis], 0); f.vis = f.path.shift(); L.s.look(ids[f.vis], f.a); if (!f.path.length) f.n0 = 1; }
      const sc = f.ht < f.gap ? 1 - f.amp * sm(f.ht / f.gap) : f.ht < 0.9 ? 1 - f.amp * Math.exp(-(f.ht - f.gap) * 8) * Math.cos((f.ht - f.gap) * 18) : 1;
      f.dy = dy < 0.0005 ? 0 : dy; L.s.size(ids[f.vis], sz[f.vis][0], sz[f.vis][1] * sc); L.s.move(ids[f.vis], x + (o.dx ? o.dx[f.vis] || 0 : 0), y + f.dy); L.s.rot(ids[f.vis], f.ln); });
    return f;
  }
  // a pose change: the new painting comes up first, then the old one goes, so the figure never thins out (as the Kyoto figures do)
  const w = poses.map((_, i) => (i ? 0 : 1));
  f.set = (i) => { f.cur = i; }; f.alpha = (a) => { f.a = a; for (let q = 0; q < ids.length; q++) L.s.look(ids[q], a * w[q]); };
  W.ticks.push((S, dt) => { let ch = false; const up = w[f.cur] >= 1; for (let q = 0; q < ids.length; q++) { const t = q === f.cur ? 1 : up ? 0 : w[q]; if (w[q] !== t) { w[q] = t > w[q] ? Math.min(1, w[q] + dt / 0.13) : Math.max(0, w[q] - dt / 0.13); ch = true; } } if (ch) for (let q = 0; q < ids.length; q++) L.s.look(ids[q], f.a * w[q]); });
  return f;
}

// ------------------------------------------------------------------ build
async function veniceBuild(W) {
  const R = W.R, g = W.ground, rnd = (a, b) => a + R() * (b - a);
  Object.assign(V, { boat: false, W, ph: 0, rowW: 0, pitch: 0, song: 0, lastP: 0, splash: false, under: 0 });
  W.camIn = null;
  await W.loadArt('venice');
  W.common();
  const gl = loadGondolier(W);                        // the model loads while the scene is put together
  // ---- art onto atlas pages: 1 buildings and bridges, 2 the gondola and people, 3 props and the lagoon
  const PAL = ['hA0', 'hA1', 'hA2', 'hA3', 'hB0', 'hB1', 'hB2', 'hB3', 'hC0', 'hC1', 'hC2'];
  for (const n of PAL) W.art(n, 640);
  W.art('br2', 700); W.art('br0', 560); W.art('qy0', 0); W.art('qy1', 0); W.art('qy1s', 0);
  await W.breathe();
  W.art('gondola', 660, { page: 2 });
  // each gondola bridge is one whole painted flat that stands behind the boat (artgen/venice_bridge_flats.py): it crosses a side canal,
  // seen through its arch, and the gondola glides past in front of it
  for (const n of ['bf1', 'bf2']) { W.art(n, 820, { page: 4 }); W.art(n + 'r', 420, { page: 4 }); }
  const PEOPLE = ['ca0', 'ca1', 'ca3', 'ca4', 'ca5', 'ca6', 'ca7', 'wn0', 'wn1', 'wn2', 'wn4', 'wn5', 'wn6', 'wn7', 'wn8', 'bp0', 'bp1', 'bp2', 'bp3', 'bp4', 'bp5', 'bp6', 'bp7', 'bp9', 'bp10', 'bk2', 'bk3', 'bk5', 'bk6', 'bk7', 'bk10', 'bk11', 'bl0', 'bl1', 'bl2', 'bl3', 'bl4', 'bl5', 'bl6', 'bl7', 'bl8'];
  for (const n of PEOPLE) W.art(n, 330, { page: 2 });
  W.art('bo0', 380, { page: 2 }); W.art('bo1', 380, { page: 2 }); W.art('wn10', 80, { page: 2 });
  for (const n of ['an0', 'an1', 'an2', 'an3', 'an4', 'an6', 'an7', 'an8', 'an9', 'an10', 'an11', 'an12', 'an13']) W.art(n, 150, { page: 2 });
  await W.breathe();
  for (const n of ['pr0', 'pr1', 'pr2', 'pr3', 'pr4', 'pr5', 'pr6', 'pr7', 'pr8']) W.art(n, 380, { page: 3, leaf: n === 'pr8' ? -0.3 : undefined });
  for (const n of ['pq0', 'pq1', 'pq3', 'pq7', 'pq8']) W.art(n, 380, { page: 3, leaf: n === 'pq8' ? -0.4 : n === 'pq7' ? -0.25 : undefined });
  for (const n of ['lg0', 'lg1', 'lg2', 'lg5', 'lg6']) W.art(n, 560, { page: 3 }); W.art('qend', 360, { page: 3 });
  W.art('bo2', 0, { page: 3 }); W.art('bo4', 300, { page: 3 }); W.art('bo5', 300, { page: 3 });
  for (const n of ['bt0', 'bt1', 'bt2', 'bt3', 'bt6', 'bt7', 'bt8', 'bt11', 'bt12', 'bt13', 'bt14']) W.art(n, 0, { page: 3 });
  W.def('glowA3', 128, 128, (c, w, h) => PT.glow(c, w, h, '#ffa850'), 1, 3);
  W.def('spray', 32, 32, (c, w, h) => PT.softDot(c, w, h, '#ffffff', 0.9));
  W.def('glowW2', 128, 128, (c, w, h) => PT.glow(c, w, h, '#ffe8c0'), 1, 2);
  W.boatPrep(HULL);                                   // the gondola's pieces for the riders (world.js), from the same painting
  await W.breathe();
  const F = (n) => W.F(n), asp = (n) => F(n).aspect;

  // ================================================================ sky, lagoon, far city (the painted backdrop carries its own mirror image)
  W.backdrop({ a: W.tex.back, b: W.tex.back2 || W.tex.back, aspect: W.man.back.back[0] / W.man.back.back[1], sun: [0.68, 0.55], zoom: 1.06, vo: 0, haze: [0.44, 0.56, 0.25, 0], sky: [0.62, 0.95, 0.006, 0.01] });
  W.toFront();
  const [wx0, wx1] = W.span(-200);
  W.makeWater({ x0: wx0 - 200, x1: wx1 + 200, y: 0, zFar: -420, zNear: 60, deep: v3('#3a3058'), glint: 1.0, calm: 0.72, stretch: 0.74 });
  W.mist(-120, -1, 8, { alpha: 0.28, scale: 0.012, speed: 0.005, glow: 0.7 });
  // a far sail, out past the city (only where the canal opens)
  { const L = W.layer(-90, { cap: 12, fog: 0.4, page: 3 }); onWater(L, 'lg5', LAG + 62, 0, 3.2, { sink: 0.05 }); }
  await W.breathe();

  // ================================================================ the far bank of the back canal (the opening) and of the boat's canal
  const PH = { hA0: 15, hA1: 13.5, hA2: 14.5, hA3: 14, hB0: 11, hB1: 14.5, hB2: 11.5, hB3: 13.5, hC0: 15, hC1: 13, hC2: 15 };
  const rowOf = (L, x0, x1, list, o = {}) => { let x = x0, k = 0; while (x < x1) { const n = list[k % list.length], h = PH[n] * (o.s || 1) * (0.94 + R() * 0.1), w = h * asp(n), fl = o.alt ? Math.floor(k / list.length) % 2 === 0 ? k % 3 === 1 : k % 3 !== 1 : R() < 0.4; x += w * 0.5; const br = (o.bright || 0.95) * (0.92 + R() * 0.12), e = o.fix ? o.fix(k, n, x, w) : [n, x]; if (e) onWater(L, e[0], e[1], 0, h * (e[2] || 1), { sink: 0.015, flip: fl, bright: br, root: 0 }); x += w * 0.5 - (o.ov || 0.05); k++; } };
  { const L = W.layer(-25, { cap: 40, fog: 0.16 }); rowOf(L, -34, 40, ['hA1', 'hB1', 'hA0', 'hC0', 'hA3', 'hB3', 'hA2', 'hB0'], { s: 0.92, ov: 0.7 }); }
  // deeper in the city, behind the boat's canal: a second row of houses closes the gaps between the palazzi (the far lagoon's torn mirror
  // image showed through them as jagged slivers) and stands at the end of each side canal
  { const L = W.layer(-25, { cap: 8, fog: 0.2 }); let x = 60; for (const n of ['hB3', 'hA1', 'hB0', 'hA2']) { const h = PH[n] * 0.82, w = h * asp(n); L.put(n, x + w * 0.5, -h * 0.015, h, { bright: 0.9, root: 0 }); x += w - 0.6; } }
  { const L = W.layer(-25, { cap: 40, fog: 0.2 }), list = ['hA3', 'hB2', 'hA1', 'hC1', 'hB3', 'hA2', 'hB0']; for (let x = 82, k = 0; x < 172; k++) { const n = list[k % list.length], h = PH[n] * (0.8 + (k % 3) * 0.05), w = h * asp(n); L.put(n, x + w * 0.5, -h * 0.015, h, { flip: k % 2 === 1, bright: 0.9, root: 0 }); x += w - 0.6; } }
  // that row hides the far bell tower and domes, so their mirror images (the water mirrors the painted backdrop) must not show in the gaps
  // either: the water in front of it takes one soft dusk tone, under the palazzi's own mirror images
  W.def('rowTone', 512, 128, (c, w, h) => { const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, 'rgba(152,132,160,0)'); g.addColorStop(0.35, 'rgba(152,132,160,0.95)'); g.addColorStop(1, 'rgba(152,132,160,1)'); c.fillStyle = g; c.fillRect(0, 0, w, h); c.globalCompositeOperation = 'destination-in'; const k = c.createLinearGradient(0, 0, w, 0); k.addColorStop(0, 'rgba(0,0,0,0)'); k.addColorStop(0.05, 'rgba(0,0,0,1)'); k.addColorStop(0.95, 'rgba(0,0,0,1)'); k.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = k; c.fillRect(0, 0, w, h); }, 1);
  // (all along: a short band at the row's waterline, deep enough for the spire that hangs there; below it the canal keeps its sky and glints)
  W.def('rowTone2', 512, 128, (c, w, h) => { const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, 'rgba(152,132,160,0)'); g.addColorStop(0.4, 'rgba(152,132,160,0.9)'); g.addColorStop(1, 'rgba(152,132,160,1)'); c.fillStyle = g; c.fillRect(0, 0, w, h); c.globalCompositeOperation = 'destination-in'; const k = c.createLinearGradient(0, 0, w, 0); k.addColorStop(0, 'rgba(0,0,0,0)'); k.addColorStop(0.05, 'rgba(0,0,0,1)'); k.addColorStop(0.95, 'rgba(0,0,0,1)'); k.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = k; c.fillRect(0, 0, w, h); }, 1);
  { const L = W.layer(-25, { cap: 2, fog: 0.2 }); L.put('rowTone2', 112, 0, -7.2, { w: 134, mode: 2, alpha: 0.94, bright: 0.8, root: 0 }); }
  // (and a deeper one while the skyline rises, camera x 157-180)
  { const L = W.layer(-25, { cap: 2, dynamic: true, fog: 0.2 }), i = L.put('rowTone', 127, 0, -12.5, { w: 104, mode: 2, alpha: 0, bright: 0.8, root: 0 }); let k0 = -1;
    W.ticks.push((S) => { const k = 0.92 * sstep(156, 162, S.camX) * (1 - sstep(173, 181, S.camX)); if (abs(k - k0) > 0.002) { k0 = k; L.s.look(i, k); } }); }
  // the palazzi leave a gap where each bridge's side canal runs back between them (x 119.4-124.4 and 169.6-174.2)
  { const L = W.layer(-12, { cap: 60, fog: 0.06 }); rowOf(L, 58, LAG - 2, ['hB1', 'hA0', 'hB3', 'hA3', 'hC2', 'hA1', 'hB0', 'hC0', 'hB1', 'hA0', 'hB3', 'hA3', 'hA1'], { s: 0.92, alt: true,
    fix: (k, n, x, w) => (k < 7 ? [n, x + 0.9] : k === 10 ? null : k < 10 ? [n, x + 6.0] : k < 13 ? [n, x - 2.0] : k === 13 ? ['hB0', 177.3, 0.8] : [n, x + 0.2]) }); }
  // the far bank's mooring poles, moored boats and wall lamps, between the palazzi and the boat
  const lamps = [];
  { const L = W.layer(-9.5, { cap: 80, page: 3 });
    for (let x = 86; x < LAG - 4; x += rnd(7, 12)) { const n = R() < 0.5 ? 'pq0' : 'pq1'; onWater(L, n, x, 0, 3.4 + R() * 0.5, { sink: 0.12, flip: R() < 0.5 }); if (R() < 0.6) onWater(L, n === 'pq0' ? 'pq1' : 'pq0', x + 0.7, 0, 3.0 + R() * 0.4, { sink: 0.12 }); } }
  await W.breathe();

  // ================================================================ the campo: the buildings round its back, its floor, its life
  { const L = W.layer(-12.6, { cap: 20 });
    for (const [x, n, h, fl] of [[23.6, 'hA2', 11.5, 1], [29.6, 'hB2', 9.5, 1], [34, 'hB3', 12.5, 0], [43.5, 'hC1', 12.5, 0], [52.5, 'hC2', 13, 0], [58.3, 'hA1', 13, 1]]) { L.put('shadow', x, Q - 0.25, 0.4, { w: h * asp(n) * 0.95, ay: 0.5, mode: 3, alpha: 0.4 }); L.put(n, x, Q - 0.32, h, { flip: !!fl, root: 0.02, bright: 0.95 }); } }
  W.groundRidge({ z: -12, fn: campoFn, step: 0.25, top: v3('#b49a84'), bot: v3('#5a4a4a'), gradH: 3.2, gtex: W.tex.ground, ptex: W.tex.ground, gtexS: 0.22, gdark: 0.5, grain: 0.05, ns: 0.06, path: 0, crestAO: 0.15, edge: 0.1, slopeK: 0 });
  // where the back canal ends against the campo: a moored covered boat and a few old pilings at the corner
  { const L = W.layer(-11.2, { cap: 8, page: 3 }); onWater(L, 'bo5', BRX - 3.2, 0, 1.45, { sink: 0.22 }); onWater(L, 'pq3', BRX - 1.0, 0, 2.3, { sink: 0.12, dz: 0.4 }); onWater(L, 'pq1', BRX - 5.4, 0, 3.0, { sink: 0.12, dz: 0.6 }); }
  { const L = W.layer(-8.2, { cap: 2 }); L.put('shadow', 59.6, Q + 0.6, 2.4, { w: 3.0, ay: 0.5, mode: 3, alpha: 0.85 }); }   // shade in the alley between the campo's last house and the quay's first
  // café, market, well (far to near)
  const CL = W.layer(-9.5, { cap: 60, page: 3 }), CP = W.layer(-9.3, { cap: 30, dynamic: true, page: 2 });
  const put3 = (L, n, x, z, h, o = {}) => L.put(n, x, Q - 0.03, h, { contact: 1, gy: Q + 0.02, dz: z - L.z, root: 0.03, ...o });
  put3(CL, 'pr4', 33.6, -10.4, 2.4); put3(CL, 'pr8', 36.9, -10.6, 1.5); put3(CL, 'pr5', 39.4, -9.8, 2.5);
  put3(CL, 'pr2', 54.2, -9.8, 1.05); put3(CL, 'pr1', 57.4, -9.6, 1.08); put3(CL, 'pr8', 59.9, -10.2, 1.4, { flip: true });
  const seller = figure(W, CP, ['ca6', 'ca7'], 41.0, Q, { dz: -9.6 - CP.z, flip: true });
  const reader = figure(W, CP, ['ca4'], 52.4, Q, { dz: -9.7 - CP.z, flip: false });
  const lady = figure(W, CP, ['ca5'], 55.9, Q, { dz: -9.5 - CP.z, flip: true });
  const waiter = figure(W, CP, ['ca3'], 59.0, Q, { dz: -9.0 - CP.z, flip: true });
  // the lamps of the campo and the quays: dark in the gold, lit as the light goes (the lit painting cross-fades in)
  const LP = W.layer(-3.0, { cap: 60, dynamic: true, page: 3 });
  const lamp = (x, z, h = 3.6) => { const a = LP.put('pr6', x, Q - 0.05, h, { dz: z - LP.z, contact: 0.8, gy: Q + 0.02, root: 0.02 }), b = LP.put('pr7', x, Q - 0.05, h, { dz: z - LP.z, alpha: 0, root: 0.02 });
    const gh = LP.put('glowA3', x, Q - 0.05 + h * 0.86, 2.6, { dz: z - LP.z + 0.05, ax: 0.5, ay: 0.5, mode: 1, alpha: 0, phase: x });
    const l = W.light(x, Q + h * 0.86, z + 0.3, [1, 0.72, 0.4], 0, 6, 0.06); lamps.push({ x, a, b, gh, l, k: 0, on: 0.48 + R() * 0.12 }); };
  for (const x of [6, 33, 47.5, 61]) lamp(x, -3.0);
  await W.breathe();

  // ================================================================ the narrow quay under the houses' windows (section C)
  const HL = W.layer(-3.7, { cap: 20 });
  const HX = { b0: 66.2, b2: 72.15, a2: 77.0 };
  HL.put('hA3', HOUSE0 - 1.7, Q - 0.3, 12, { root: 0.02, bright: 0.95 });
  HL.put('hB0', HX.b0, Q - 0.3, 10, { root: 0.02 }); HL.put('hB2', HX.b2, Q - 0.3, 10.5, { root: 0.02 }); HL.put('hA2', HX.a2, Q - 0.3, 13, { root: 0.02, flip: true });
  await W.breathe();

  // ================================================================ the quay's floor, its kerb, the hump bridge, the near canal
  const quayR = W.groundRidge({ z: -3.4, fn: quayFn, step: 0.2, top: v3('#c0a48c'), bot: v3('#6a5458'), gradH: 3.2, gtex: W.tex.ground, ptex: W.tex.ground, gtexS: 0.26, gdark: 0.5, grain: 0.05, ns: 0.08, path: 0, crestAO: 0.18, edge: 0.15, slopeK: 0 });
  // quayEnd: the floor is one upright sheet at the quay's back, painted as if flat, so its end must be cut along the line the real edge takes
  // on it (from the back corner toward the viewer, so through the eye's own point), and no lower than the kerb. Cut straight down, it
  // stopped short of the kerb from one side and stood out past it, as a slab in the water, from the other
  { const pos = quayR.geo.attributes.position, A = pos.array, n = A.length / 6; let last = 0; for (let k = 0; k < n; k++) if (A[k * 6] <= QEND) last = k;
    A[last * 6] = A[last * 6 + 3] = QEND; quayR.geo.setDrawRange(0, last * 6); const bx = []; for (let k = 0; k <= last; k++) bx.push(A[k * 6]); const y0 = A[last * 6 + 4];
    W.ticks.push((S) => { const c = W.gfx.cam.position, sl = (y) => c.x + (QEND - c.x) * (c.y - y) / (c.y - Q); if (abs(c.x - QEND) > 60) return;
      const yb = c.y + (Q - c.y) * (c.z + 3.4) / (c.z - 1.3) - 0.25;
      for (let k = last; k >= 0; k--) { const u = sstep(QEND - 9, QEND - 5, bx[k]), y = lerp(y0, Math.max(y0, yb), u); if (k < last && u === 0 && bx[k] < QEND - 40) break; A[k * 6 + 4] = y; A[k * 6 + 3] = k === last ? sl(y) : Math.min(bx[k], sl(y)); }
      pos.needsUpdate = true; }); }
  // the bridge: its painting just behind the walk, its deck is the ground (veniceGround); the side canal runs under its arch
  { const L = W.layer(-0.85, { cap: 4 }); L.put('br2', BRX, -0.9, 2.5, { w: 6.2, bright: 0.5, root: 0 }); for (const [dx, a] of [[0, 0.7], [-1.6, 0.45], [1.6, 0.45]]) L.put('shadow', BRX + dx, 0.35, 1.9, { w: 3.6, ay: 0.5, mode: 3, alpha: a }); }   // under the arch: the side canal in the vault's shadow
  { const L = W.layer(-0.6, { cap: 4 }); L.put('br0', BRX, BRB, BRH, { w: BRW, root: 0 }); }
  { const L = W.layer(-3.32, { cap: 20 }), h = 0.36, w = h * asp('qy1s');   // the white kerb along the back canal's edge (the opening)
    for (let x = -14, k = 0; x < BRX - 2.6; x += w * 0.72, k++) L.put('qy1s', Math.min(x, BRX - 2.6 - w * 0.5), Q - h * 0.55, h, { flip: k % 2 === 1, root: 0 }); }
  // the near canal: a second sheet of the same water, from the near quay's edge to the lens, drawn over the quay's floor
  const nearW = new Water({ x0: wx0 - 200, x1: QEND + 8, y: 0, zFar: 1.2, zNear: 60, deep: v3('#3a3058'), glint: 1.0, calm: 0.72, stretch: 0.74 }, null);   // (it melts away past the landing, where the canal's own water is the same)
  W.keep(nearW); W.add(nearW.mesh); for (const k of ['uLineY', 'uSkyC', 'uBack']) nearW.u[k] = W.water.u[k];
  // the near canal mirrors the quay's own houses (warm, wavering), not only the painted sky behind them
  { const L = W.layer(1.28, { cap: 40 }), list = ['hB3', 'hA1', 'hB2', 'hA0', 'hB1', 'hA3', 'hB0', 'hA2', 'hC1', 'hB2'];
    for (let x = -12, k = 0; x < QEND - 2; k++) { const n = list[k % list.length], h = 8 + (k % 3) * 1.2, w = h * asp(n); L.put(n, x + w * 0.5, -0.2, -h * 0.55, { w, mode: 2, alpha: 0.32, bright: 0.66, flip: k % 2 === 1, root: 0 }); x += w * 0.92; } }
  // the near quay's edge (white kerb, brick, the green waterline), broken where the side canal comes out, ending at the landing
  { const L = W.layer(1.25, { cap: 90 }), h = 0.62, w = h * asp('qy1s');   // (the pieces' ends are feathered, artgen/venice_quay_feather.py: they overlap and cross-fade)
    // (each piece anchored above its middle: the wall never thins over the walkers, which showed the water through it as pale ovals)
    const seg = (a, b) => { const n = Math.max(1, Math.ceil((b - a) / (w * 0.72))), st = (b - a - w) / Math.max(1, n - 1); for (let k = 0; k < n; k++) { const xx = n > 1 ? a + w * 0.5 + k * st : (a + b) / 2, fl = k % 2 === 1; L.put('qy1s', xx, -0.19, -h * 0.7, { w, root: 0, flip: fl, mode: 2, alpha: 0.4, bright: 0.75 }); L.put('qy1s', xx, -0.17 + 0.6 * h, h, { root: 0, flip: fl, ay: 0.6 }); } };
    seg(-14, BRX - 2.9); seg(BRX + 2.9, QEND); }
  await W.breathe();

  // ================================================================ life along the walk
  // pigeons round the well-head (they go up when Moss trots through), and a second flock by the cafe
  const WL0 = W.layer(-6.6, { cap: 4, page: 3 }); put3(WL0, 'pr0', 46.2, -6.6, 1.15);
  const pig1 = flock(W, -4.4, 45.4, Q + 0.01, 9, { up: 'an3', dn: 'an4', sit: 'an0', size: 0.3, spread: 3.2, manual: true, page: 2, dir: 1 });
  const pig2 = flock(W, -5.6, 8.5, Q + 0.01, 6, { up: 'an3', dn: 'an4', sit: 'an2', size: 0.28, spread: 2.4, manual: true, page: 2, dir: 1 });
  // the accordion player by the well, the girl with the ball and her brother
  const PL = W.layer(-2.6, { cap: 30, dynamic: true, page: 2 });
  const music = figure(W, PL, ['ca0', 'ca1'], 49.6, Q, { dz: -1.4 });
  const girl = figure(W, PL, ['wn5', 'wn6'], 41.6, Q, { dz: -0.6 });
  const boy = figure(W, PL, ['wn4'], 40.4, Q, { dz: -1.0, flip: true });
  // the woman at her window, the laundry line, the scarf; a cat asleep on a sill
  const WN = W.layer(-3.45, { cap: 16, dynamic: true, page: 2 }), WP = W.layer(-3.42, { cap: 10, dynamic: true, page: 3 });
  const winX = HX.b0 + 1.0, winY = Q - 0.3 + 10 * 0.255;   // her window's sill (hB0's ground-floor window with the flower box)
  const woman = figure(W, WN, ['wn0', 'wn1', 'wn2'], winX, winY - 0.1, { shadow: false, dx: [0.15, 0, 0] });
  WP.put('pq8', winX - 0.05, winY - 0.12, 0.42, { root: 0 });
  const lineY = winY + 0.95; WP.put('pq7', winX + 2.1, lineY - 0.95, 0.95, { root: 0 });
  const scarf = { st: 0, x: winX + 2.6, y: lineY - 0.32, vx: 0, vy: 0, t: 0, i: WP.put('bt13', winX + 2.6, lineY - 0.32, 0.36, { ax: 0.5, ay: 0.85, root: 0 }) };
  const BOY = W.layer(-2.7, { cap: 4, dynamic: true, page: 2 }), boy2 = figure(W, BOY, ['wn4'], HX.b0 - 0.6, Q, { flip: true }); boy2.alpha(0);
  const CAT = W.layer(-3.44, { cap: 2, dynamic: true, page: 2 }), catX = HX.b2 - 1.25, catY = Q - 0.3 + 10.5 * 0.2;
  const cat = { st: 0, t: 0, i: CAT.put('an11', catX, catY, 0.46, { root: 0 }) };
  await W.breathe();

  // ================================================================ the boat's canal: the bridges, the passing gondola, the lagoon's lamps
  // the bridges stand at BZ, behind the boat's line. S: pixels of the 2600 px painting per metre (their parapets are 0.95 and 0.88 m, waist
  // high to a grown person); bx / by: painting pixel -> world
  const BZ = -2.2, BF = { 1: { x: BR1X, n: 'bf1', s: 136 }, 2: { x: BR2X, n: 'bf2', s: 162 } };
  for (const k in BF) { const b = BF[k]; b.w = 2600 / b.s; b.h = 863 / b.s; b.bx = (px) => b.x + (px - 1300) / b.s; b.by = (py) => -0.1 + (863 - py) / b.s; }
  // the gondola going the other way, its gondolier and the old couple (painted; it rocks and leaves a wake)
  const PG = W.layer(-9.4, { cap: 4, dynamic: true, page: 2 }), pg = { x: 157, st: 0, t: 0, v: 0, a: PG.put('bo0', 157, -0.18, -2.0, { mode: 2, alpha: 0.4, bright: 0.75, w: 5.6, flip: true }), b: PG.put('bo0', 157, -0.32, 2.15, { w: 5.6, flip: true }) };
  // the lagoon's lamps on their posts, lit one by one at dusk
  const LL = W.layer(-7, { cap: 72, dynamic: true, page: 3 }), lagLamps = [];
  for (const [x, z, h] of [[99, -9.4, 3.4], [134, -9.2, 3.3], [148, -9.6, 3.5], [158, -9.2, 3.3], [LAG + 3, -4, 4.4], [LAG + 11, -9, 4.0], [LAG + 18, -5, 4.3], [LAG + 26, -12, 3.8], [LAG + 33, -6, 4.2], [LAG + 41, -14, 3.6], [LAG + 47, -7, 4.0]]) {
    const dz = z - LL.z; LL.put('lg1', x, -0.02, -h * 0.85, { dz, mode: 2, alpha: 0.4, bright: 0.7 }); const a = LL.put('lg1', x, -h * 0.03, h, { dz }), b = LL.put('lg0', x, -h * 0.03, h, { dz, alpha: 0 });
    const gh = LL.put('glowA3', x, h * 0.96, 2.8, { dz: dz + 0.05, ax: 0.5, ay: 0.5, mode: 1, alpha: 0, phase: x }), gr = LL.put('glowA3', x, -h * 0.5, 2.2, { dz: dz + 0.05, w: 0.7, ax: 0.5, ay: 0.5, mode: 1, alpha: 0, phase: x });
    lagLamps.push({ x, a, b, gh, gr, k: 0, l: z > -8 ? W.light(x, h * 0.96, z, [1, 0.7, 0.42], 0, 7, 0.08) : null }); }
  { const L = W.layer(-8.5, { cap: 2, page: 3 }); onWater(L, 'lg6', LAG + 13.5, 0, 1.4, { sink: 0.1 }); }
  // the moored gondola at the landing and its oarsman (before the riders: they stand in front of it at the quay's end)
  const MG = W.layer(-0.02, { cap: 4, dynamic: true, page: 9 });
  const mgHull = MG.put('gondolaBack', LANDX, -0.02, W.hullDef.hm, { w: GW, ay: 0, root: 0.035 }), mgRef = MG.put('gondolaNearR', LANDX, 0.017, -W.hullDef.hm * 0.85, { w: GW * (1 + 2 * HULL.reflPad), ay: 0, mode: 2, alpha: 0.5, bright: 0.78, root: 0.06 });
  { const QL = W.layer(1.27, { cap: 4, page: 3 }), h = 0.78, x = QEND + 0.25 - h * asp('qend') * 0.5; QL.put('qend', x, -0.22, -h * 0.62, { w: h * asp('qend'), mode: 2, alpha: 0.34, bright: 0.72, root: 0 }); QL.put('qend', x, -0.22 + 0.6 * h, h, { ay: 0.6, root: 0, bright: 0.88 }); }   // the quay's finished stone end, its steps down to the gondola
  // their mirror images and soft shadow on the water, the people up on the deck (behind the parapet: seen through the balusters), the flats,
  // the people on the steps and the quays in front of them, and old pilings against the quays' ends
  { const L = W.layer(BZ - 0.1, { cap: 4, page: 4, fog: 0.3 }); for (const k in BF) { const b = BF[k]; L.put(b.n + 'r', b.x, 0.0, -b.h * 0.8, { w: b.w * 1.16, mode: 2, alpha: 0.96, bright: 0.57, root: 0.035 }); } }
  // (a figure's feet at painting pixel px, py of bridge k)
  const onFlat = (L, k, poses, px, py, o = {}) => figure(W, L, poses, BF[k].bx(px), BF[k].by(py), { shadow: false, ...o });
  const BPB = W.layer(BZ - 0.06, { cap: 32, dynamic: true, page: 2 });
  const KS = 1.12, AS = 1.06;
  const couple = onFlat(BPB, 1, ['bp0', 'bp1'], 1285, 156, { s: AS, hop: 1 }), nonna = onFlat(BPB, 1, ['wn7', 'wn8'], 985, 190, { flip: true, s: 1.32 * AS, hop: 1 });
  const kidB = onFlat(BPB, 2, ['bk6', 'bk2', 'bk5', 'bk11', 'bl0', 'bl1', 'bl2', 'bl3'], 1190, 190, { s: KS, hop: 1, mid: { 1: 3, 2: 3 }, bounce: 2 }), kidG = onFlat(BPB, 2, ['bk7', 'bk3', 'bk10', 'bl4', 'bl5', 'bl6', 'bl7', 'bl8'], 1372, 190, { s: KS, hop: 1, mid: { 1: 2 }, bounce: 7 });
  { const L = W.layer(BZ, { cap: 4, page: 4 }); for (const k in BF) { const b = BF[k]; L.put(b.n, b.x, -0.1, b.h, { w: b.w, root: 0.02 }); } }
  const BPF = W.layer(BZ + 0.06, { cap: 24, dynamic: true, page: 2 });
  // everyone on the steps stands on a painted tread or on the paving; one person, one figure
  const stand = (k, n, px, py, o = {}) => { const b = BF[k], w = Hm(W, n) * AS * W.F(n).aspect; BPF.put('shadow', b.bx(px), b.by(py) + 0.01, 0.13, { w: w * 0.8, ay: 0.5, mode: 3, alpha: 0.4 }); return onFlat(BPF, k, [n], px, py, { s: AS, ...o }); };
  stand(1, 'bp2', 2040, 436); stand(2, 'bp5', 560, 436); stand(2, 'bp9', 668, 436); stand(2, 'bp7', 1985, 436);   // (all above the gondolier's hat as the boat goes by)
  // 0 looking down (he points at the boat), 1 both waving; then, as the rose comes: they see it, their arms come up, she reaches and catches
  // it, and only then they cheer. Each stage is a small step, the boy and the girl never on the same frame (k.at: [time after the stage's
  // cue, pose, lean, lift]; the cues are the rose's own: u along its flight, then the time since the catch)
  const kids = { set(i) { kidB.set(i); kidG.set(Math.min(i, 1)); } };
  const SEE_B = [[0.30, 4, 0.05, 0], [0.52, 5, 0.05, 0], [0.72, 6, 0.03, 0.02]], SEE_G = [[0.36, 3, 0.04, 0], [0.60, 4, 0.05, 0], [0.80, 5, 0.06, 0.05]];
  const run = (f, list, v) => { let k = -1; for (let q = 0; q < list.length; q++) if (v >= list[q][0]) k = q; if (k >= 0) { const e = list[k]; f.step(e[1]); f.lean = e[2]; f.lift = e[3]; } };
  const see = (u) => { run(kidB, SEE_B, u); run(kidG, SEE_G, u); };
  const cheer = (t) => { run(kidG, [[0, 6, 0.03, 0.04], [0.55, 7, 0, 0]], t); run(kidB, [[0, 6, -0.02, 0.02], [0.22, 7, -0.04, 0], [0.42, 2, 0, 0]], t); };
  // her raised hand, in the pose she is in (eased, so the rose follows her from the reach to the catch to the cheer)
  const HAND = { 5: 'bl6', 6: 'bl7', 7: 'bl8' }, rh = [0, 0, 0];
  const roseHand = (dt) => { const n = HAND[kidG.vis] || 'bl6', h = Hm(W, n) * KS, m = W.man.meta[n], a = (m.hx - m.foot) * h * m.ow / m.oh, b = h * m.hy, c = Math.cos(kidG.ln), s1 = sin(kidG.ln), px = a * c - b * s1, py = a * s1 + b * c;
    if (!rh[2]) { rh[0] = px; rh[1] = py; rh[2] = 1; } else if (dt) { rh[0] = lerp(rh[0], px, ease(dt, 16)); rh[1] = lerp(rh[1], py, ease(dt, 16)); }
    return [BF[2].bx(1372) + rh[0], BF[2].by(190) + rh[1] + kidG.dy]; };
  const roseFrom = () => [BF[1].bx(985) + 0.45, BF[1].by(190) + 1.15];
  { const BT = W.layer(BZ + 0.1, { cap: 24, page: 3 }); for (const k in BF) { const b = BF[k]; for (const sd of [-1, 1]) { const px = b.x + sd * (b.w * 0.5 - 0.05); onWater(BT, sd < 0 ? 'pq1' : 'pq0', px + sd * 0.75, 0, 3.2, { sink: 0.12, dz: -0.3 }); onWater(BT, 'pq3', px, 0, 2.2, { sink: 0.1, flip: sd > 0 }); } } }
  const landL = W.layer(-1.0, { cap: 4, page: 3 }); onWater(landL, 'pq1', QEND + 1.0, 0, 3.6, { sink: 0.15 }); onWater(landL, 'pq0', LANDX + 4.9, 0, 3.4, { sink: 0.15 });
  const gSp = W.keep(new Sprites(null, 1, true, null)); W.add(gSp.mesh);
  gSp.add({ u0: 0, v0: 0, u1: 1, v1: 1, aspect: (GF[1] - GF[0]) / (GF[3] - GF[2]) }, LANDX, 0, 0.05, GF[3] - GF[2], { alpha: 0, mode: 3 });
  const OB = W.layer(0.1, { cap: 2, dynamic: true, page: 3 }), oarB = [OB.put('bo2', 0, -9, 0.2, { ax: 1, ay: 0.5, mode: 2, alpha: 0, bright: 0.75 }), OB.put('bo2', 0, -9, 0.2, { ax: 1, ay: 0.5, alpha: 0 })];
  const G = { gd: null, base: 'idle', shot: null, x: LANDX + GOND.x, y: GOND.y, bright: 1 };
  W.dbgVen = { G, V };   // (test hook)
  W.dbgVenRose = () => rose; W.dbgVenScarf = () => scarf;   // (test hook: the gondolier and the boat's state)
  gl.then((r) => { if (!r || W.disposed) return; try { const Cls = gondolierClass(r.C3); G.gd = new Cls(r.src); gSp.mat.uniforms.uTex.value = G.gd.tex; W.keep({ dispose: () => G.gd && G.gd.dispose() }); } catch (e) { console.warn('venice: gondolier failed', e); } });

  // ================================================================ the riders
  W.actors({});
  W.puffs(['spray'], 30);
  // the oar in front of the riders once aboard (it passes the near side of the hull)
  const OF = W.layer(0.3, { cap: 2, dynamic: true, page: 3 }), oarF = [OF.put('bo2', 0, -9, 0.2, { ax: 1, ay: 0.5, mode: 2, alpha: 0, bright: 0.75 }), OF.put('bo2', 0, -9, 0.2, { ax: 1, ay: 0.5, alpha: 0 })];
  // his near hand over the oar (Gondolier3D.draw's second picture)
  const hSp = W.keep(new Sprites(null, 1, true, null)); W.add(hSp.mesh);
  hSp.add({ u0: 0, v0: 0, u1: 1, v1: 1, aspect: (GF[1] - GF[0]) / (GF[3] - GF[2]) }, LANDX, -9, 0.05, GF[3] - GF[2], { alpha: 0, mode: 3 });
  const ROSE = W.layer(1.0, { cap: 2, dynamic: true, page: 3 }), RO = -1.95, ROH = 0.22, rose = { st: 0, x: 0, y: -9, z: -2.2, ro: 0, sz: 0.3, gl: 0, t: 0, i: ROSE.put('bt6', 0, -9, 0.55, { ax: 0.5, ay: 0.5, alpha: 0, mode: 3, bright: 1.05 }), g: ROSE.put('glowA3', 0, -9, 1.1, { ax: 0.5, ay: 0.5, mode: 1, alpha: 0 }) };
  const PET = new Pool(W, 1.05, 30, 'bt0', 0, 3);   // rose petals shaken loose in flight
  // ripples
  const RP = W.layer(0.25, { cap: 40, dynamic: true });
  const rings = []; for (let i = 0; i < 36; i++) rings.push({ i: RP.put('ring', 0, -50, 0.1, { ax: 0.5, ay: 0.5, mode: 3, alpha: 0 }), life: 1, x: 0, z: 0, w: 1, a: 0.5 });
  let rk = 0; const ripple = (x, z, w, a = 0.5) => { const r = rings[rk++ % rings.length]; r.life = 0; r.x = x; r.z = z; r.w = w; r.a = a; };

  // ================================================================ air: gulls, motes, soft lens bokeh
  W.particles({ n: 6, kind: 8, bits: ['an7', 'an8'], box: [120, 10, 40], y0: 13, z0: -40, vel: [1.6, 0], wob: [3, 1.5, 0.5], size: [0.7, 1.0], alpha: 0.9, col: [1, 1, 1], lit: 0.6 });
  W.particles({ n: 70, kind: 0, box: [50, 7, 20], y0: 0.8, z0: -10, vel: [0.08, 0.03], wob: [0.5, 0.3, 0.5], size: [0.04, 0.1], col: [1, 0.85, 0.6], alpha: 0.45, tw: 2, twAmt: 0.7 });
  bokeh(W, [1, 0.78, 0.55], 14, 0.07);

  // ================================================================ sound: the canal everywhere, the square's murmur, the accordion
  const beds = {};
  const sounds = () => { if (beds.ok || !audio.ready) return; beds.ok = true; audio.sfxLoad(['ve_canal', 've_town', 've_accordion', 've_bells', 've_pigeons', 've_gull', 've_oar', 've_sing', 've_howl', 've_cat', 've_ball', 've_thanks', 've_kid', 've_hello', 've_bump', 've_flutter']);
    beds.canal = audio.bed('ve_canal'); beds.town = audio.bed('ve_town'); beds.acc = audio.bed('ve_accordion', { rev: 0.15 }); };
  W.keep({ dispose: () => { for (const k of ['canal', 'town', 'acc']) if (beds[k]) beds[k].stop(0.8); if (W.S) W.S.capTop = false; } });
  const sfx = (n, o) => audio.sfx(n, o);

  // ================================================================ moments
  const H = { ball: null, scarf: null, rose: null, board: null, bell: false, gull: 6 };
  // 1. the girl's ball: it gets away from her and rolls for the canal; Moss is off after it and stops it at the edge with his nose
  const ballL = W.layer(0.2, { cap: 2, dynamic: true, page: 2 }), ball = { st: 0, x: 42.0, z: -2.6, y: Q + 0.11, vx: 0, vz: 0, t: 0, i: ballL.put('wn10', 42.0, -9, 0.22, { ax: 0.5, ay: 0, alpha: 0 }), sh: ballL.put('shadow', 0, -9, 0.06, { w: 0.24, ay: 0.5, mode: 3, alpha: 0 }) };
  const ballAct = W.interact({ x: () => ball.x, r: 1.8, hint: 'roll the ball back', when: () => ball.st === 2, onAct: (S) => { touch(S, ball.x, { kneel: 1.3, busy: 1.2 }); ball.st = 3; ball.t = 0; ball.x0 = ball.x; ball.z0 = ball.z; } });
  // 2. the scarf: a gust takes it off the line and it comes fluttering down to the quay; picked up and handed back up to the window
  const scarfAct = W.interact({ x: () => scarf.x, r: 1.7, hint: 'catch the scarf', when: () => scarf.st === 1 || scarf.st === 2, onAct: (S) => { touch(S, scarf.x, { kneel: scarf.st === 2 ? 1.0 : 0, busy: 2.6, reach: 0.6 }); scarf.st = 3; scarf.t = 0; } });
  // 3. the rose from the bridge: caught (or fished out of the water), then tossed up to the children on the next bridge
  const roseCatch = W.interact({ x: () => S0().px - 4.2, r: 9, hint: 'catch the rose', y: 3.7, once: false, again: 0.1, when: () => V.boat && rose.st === 1 && rose.t > 0.5, onAct: () => { rose.st = 3; rose.t = 0; } });
  const rosePick = W.interact({ x: () => S0().px - 4.2, r: 9, hint: 'pick up the rose', y: 3.7, when: () => V.boat && rose.st === 2, onAct: () => { rose.st = 3; rose.t = 0; } });
  const roseUp = W.interact({ x: BR2X - 10.3, r: 2.4, hint: 'toss the rose up', y: 3.7, when: () => V.boat && rose.st === 4, onAct: () => { rose.st = 5; rose.t = 0; } });
  // 4. the song: he sings and Moss howls along
  const songAct = W.interact({ x: () => S0().px + 1.4, r: 3, hint: 'ask him for a song', y: 3.7, when: () => V.boat && !(V.song > 0) && !H.sung && S0().px > 138 && S0().px < 156, onAct: () => { H.sung = true; V.song = 9.2; G.base = 'sing'; sfx('ve_sing', { g: 0.9, rev: 0.25 }); } });
  const songOld = W.interact({ x: -999, r: 0, hint: 'ask him for a song', y: 3.7, when: () => V.boat && !(V.song > 0) && !H.sung && S0().px > 138, onAct: () => { H.sung = true; V.song = 9.2; G.base = 'sing'; sfx('ve_sing', { g: 0.9, rev: 0.25 }); } });
  const S0 = () => W.S || { px: 0 };
  // boarding: at the quay's end, the gondolier waves them aboard
  W.interact({ x: QEND - 0.9, r: 2.4, hint: 'step aboard', y: 2.5, when: () => !V.boat && !H.board, onAct: (S) => { H.board = { t: 0 }; touch(S, QEND, { busy: 1.0, reach: 0.9 }); G.shot = 'wave'; } });
  W.bar = (S, nx) => (V.boat ? nx : Math.min(nx, QEND - 0.55));
  // Moss at the quay's end stays on the stones; Moss after the ball
  W.dogCtl = (S, d, dt) => {
    if (V.boat) return false;
    const go = (tx, tz, vmax = 3.4) => { const dx = tx - d.x, ad = abs(dx), sp = ad > 0.08 ? Math.min(vmax, 0.8 + ad * 2.2) : 0; d.speed=(window.__nexoraSpeedMul?__nexoraSpeedMul(lerp(d.speed || 0, sp, ease(dt, 7))):(lerp(d.speed || 0, sp, ease(dt, 7)))); if (sp > 0.05) { d.facing = dx > 0 ? 1 : -1; d.x += Math.sign(dx) * Math.min(ad, d.speed * dt); } d.animSpeed=(window.__nexoraSpeedMul?__nexoraSpeedMul(d.speed):(d.speed)); d.z = lerp(d.z, tz, ease(dt, 3)); d.y = g(d.x); d.sit = d.speed < 0.2; d.sniff = false; d.lie = false; return ad; };
    if (ball.st === 1 || ball.st === 2) { const ad = go(ball.x - 0.42, ball.z - 0.05, 5.2); d.wag = 1; d.alert = ball.st === 1; d.pant = true; if (ad < 0.15) { d.facing = 1; } return true; }
    if (ball.st === 3 && ball.t < 1.6) { go(ball.x0 - 0.5, 0.4); d.wag = 1; d.sit = true; return true; }
    if (H.board || (S.px > QEND - 7 && d.x > QEND - 1.2)) { go(Math.min(QEND - 0.7, S.px + 0.9), 0.3); d.wag = 0.7; d.alert = false; d.pant = false; return true; }
    return false;
  };
  W.dogIn = null;

  // ================================================================ every frame
  let wakeT = 0, gullT = 4;
  W.ticks.push((S, dt, T) => {
    W.S = S; sounds();
    if (W.water) { const lk = sstep(184, 200, S.camX); W.water.u.uCalm.value = lerp(0.72, 0.22, lk); W.water.u.uStretch.value = lerp(0.74, 1.0, lk); }   // the open lagoon lies stiller: its skyline mirror is not smeared into streaks
    S.capTop = !V.boat && S.px < 23;   // (the opening line goes to the top: at the bottom it sat on the pair and the bridge foot)
    const P = S.palP !== undefined ? S.palP : S.px / LEN, dusk = sstep(0.42, 0.9, P);
    // beds
    if (beds.canal) beds.canal.set(V.boat ? 0.72 : 0.45);
    if (beds.town) beds.town.set(0.75 * sstep(CAMPO0 - 8, CAMPO0, S.px) * (1 - sstep(CAMPO1, CAMPO1 + 8, S.px)));
    if (beds.acc) { const d = abs(S.px - 49.6); beds.acc.set(0.85 * (1 - sstep(4, 22, d)), clamp((49.6 - S.px) / 14, -0.8, 0.8)); }
    if (!H.bell && S.px > 100) { H.bell = true; sfx('ve_bells', { g: 0.55, rev: 0.4, lp: 3000 }); }
    gullT -= dt; if (gullT < 0) { gullT = 9 + Math.random() * 12; sfx('ve_gull', { g: 0.35, pan: Math.random() - 0.5, lp: 4200 }); }
    // lamps come on with the dusk
    for (const l of lamps) { const want = dusk > l.on - 0.32 ? 1 : 0; l.k = lerp(l.k, want, ease(dt, 1.3)); LP.s.look(l.a, l.k < 0.98 ? 1 : 0); LP.s.look(l.b, l.k); LP.s.look(l.gh, 0.32 * l.k); l.l.i = 1.2 * l.k; }
    for (let i = 0; i < lagLamps.length; i++) { const l = lagLamps[i], want = S.px > l.x - 26 + i * 0.6 && V.boat ? 1 : 0; l.k = lerp(l.k, want, ease(dt, 1.6)); LL.s.look(l.a, l.k < 0.98 ? 1 : 0); LL.s.look(l.b, l.k);    LL.s.look(l.gh, 0.36 * l.k); LL.s.look(l.gr, 0.25 * l.k); if (l.l) l.l.i = 1.4 * l.k; }
    // the musician keeps playing; the flower seller turns now and then
    music.set(frac(T * 0.62) < 0.5 ? 0 : 1); seller.set(frac(T * 0.09) < 0.7 ? 0 : 1);
    // pigeons: Moss trots through them
    if (!H.pig1 && S.px > 38 && S.px < 47) { H.pig1 = true; Object.assign(S.dog, { mode: 'zoom', timer: 3.2, spot: 47.5 }); S.dogBark = true; }
    if (!H.pg1go && (abs(S.dog.x - 45.4) < 1.3 || S.px > 49)) { H.pg1go = true; pig1.go = true; sfx('ve_pigeons', { g: 0.8 }); }
    if (!H.pg2go && (abs(S.dog.x - 8.5) < 1.6 || S.px > 12)) { H.pg2go = true; pig2.go = true; sfx('ve_pigeons', { g: 0.55, rate: 1.1 }); }
    // the ball
    if (ball.st === 0 && S.px > 36.5) { ball.st = 1; ball.t = 0; ball.x = 42.0; ball.z = -2.6; ball.vx = 1.1; ball.vz = 1.5; girl.set(1); notice(S, 43, 2.5, 2); sfx('ve_ball', { g: 0.8 }); }
    if (ball.st === 1) { ball.t += dt; ball.x += ball.vx * dt; ball.z += ball.vz * dt; if (ball.z > 0.62 || abs(S.dog.x - (ball.x - 0.42)) < 0.18 && abs(S.dog.z - ball.z) < 0.3 && ball.t > 0.6) { ball.z = Math.min(ball.z, 0.62); ball.st = 2; ball.vx = ball.vz = 0; S.dogBark = true; } }
    // nobody waits on it: walked on past, or a few seconds gone, Moss noses the ball back to the girl himself and trots after the camper
    if (ball.st === 2) { ball.wt = (ball.wt || 0) + dt; if (ball.wt > 4.5 || S.px > ball.x + 4) { ball.st = 3; ball.t = 0; ball.x0 = ball.x; ball.z0 = ball.z; S.dogBark = true; } }
    if (ball.st === 3) { ball.t += dt; const u = sstep(0.5, 2.0, ball.t); ball.x = lerp(ball.x0, 41.85, u); ball.z = lerp(ball.z0, -2.5, u); ball.up = sstep(2.0, 2.45, ball.t); if (ball.t > 2.15 && girl.cur !== 0) girl.set(0); if (ball.t > 2.5) { ball.st = 4; sfx('ve_kid', { g: 0.8 }); } }   // the last bit: it hops up into her hands as her holding pose fades in
    { const bounce = ball.st === 1 ? abs(sin(ball.t * 7)) * 0.12 * Math.max(0, 1 - ball.t * 0.5) : ball.st === 3 && ball.t > 0.5 ? abs(sin(ball.t * 6)) * 0.06 : 0, vis = ball.st >= 1 && ball.st < 4 ? 1 : 0;
      const up = ball.st === 3 ? (ball.up || 0) : 0; ballL.s.move(ball.i, ball.x + 0.06 * up, Q + bounce + 0.72 * sin(up * PI * 0.5) - 0.1 * up * up, ball.z); ballL.s.look(ball.i, vis * (ball.st === 3 ? 1 - sstep(0.75, 1, up) : 1)); ballL.s.rot(ball.i, -ball.x * 4); ballL.s.move(ball.sh, ball.x, Q + 0.01, ball.z - 0.01); ballL.s.look(ball.sh, vis * 0.5); }
    // the scarf
    if (scarf.st === 0 && S.px > HX.b0 - 6) { scarf.st = 1; scarf.t = 0; scarf.vx = -0.6; scarf.vy = 0.8; sfx('ve_flutter', { g: 0.9 }); notice(S, scarf.x, 3, 1.5); woman.set(0); }
    if (scarf.st === 1) { scarf.t += dt; scarf.vy -= 1.6 * dt; scarf.vy = Math.max(scarf.vy, -0.9); scarf.vx = -0.55 + 0.5 * sin(scarf.t * 3.1); scarf.x += scarf.vx * dt; scarf.y += scarf.vy * dt; if (scarf.y < Q + 0.05) { scarf.y = Q + 0.05; scarf.st = 2; } }
    if (scarf.st === 3) { scarf.t += dt; const hx = S.px + 0.32, hy = S.py + 1.15 + 0.9 * sstep(0.5, 1.3, scarf.t);
      W.camIn = { reachUp: scarf.t > 0.45 && scarf.t < 2.2 && S.busy > 0 ? 1 : 0 }; S.lookX = winX; S.lookT = 0.5;
      if (scarf.t < 1.3) { scarf.x = lerp(scarf.x, hx, ease(dt, 8)); scarf.y = lerp(scarf.y, hy, ease(dt, 8)); }
      else { const u = sstep(1.3, 2.1, scarf.t); scarf.x = lerp(hx, winX + 0.35, u); scarf.y = lerp(hy, winY + 0.55, u) + sin(u * PI) * 0.3; if (u >= 1) { scarf.st = 4; scarf.t = 0; woman.set(1); sfx('ve_thanks', { g: 0.85 }); } } }
    // skipped (walked on past it, or long left lying): a boy runs out of the house, picks it up and tosses it up to her window; she waves her thanks to Moss
    if (scarf.st === 2) { scarf.lt = (scarf.lt || 0) + dt; if (S.px > scarf.x + 2.6 || scarf.lt > 9) { scarf.st = 6; scarf.t = 0; scarf.bx = scarf.x - 1.8; } }
    if (scarf.st === 6) { scarf.t += dt; const run = Math.min(1, scarf.t / 0.9); boy2.alpha(sstep(0, 0.4, scarf.t)); const bx = lerp(scarf.bx, scarf.x - 0.35, sm(run));
      BOY.s.move(boy2.ids[0], bx, Q, -2.7 + 0.02); BOY.s.move(boy2.ids[0] - 1, bx, Q + 0.02, -2.7);
      if (scarf.t > 1.0) { const u = sstep(1.0, 1.8, scarf.t); scarf.x = lerp(scarf.x, winX + 0.35, u * 0.5); scarf.y = lerp(Q + 0.5, winY + 0.55, u) + sin(u * PI) * 0.5; if (u >= 1) { scarf.st = 4; scarf.t = 0; scarf.boy = 1; woman.set(1); sfx('ve_thanks', { g: 0.7 }); notice(S, winX, 2.5, 2); S.dogBark = true; } } }
    if (scarf.boy) { scarf.bt = (scarf.bt || 0) + dt; if (scarf.bt > 2.5) boy2.alpha(Math.max(0, 1 - (scarf.bt - 2.5) / 0.8)); }
    if (scarf.st === 4) { scarf.t += dt; if (scarf.t > 2.4 && woman.cur === 1) { woman.set(2); W.camIn = { wave: true }; } if (scarf.t > 4.2) { scarf.st = 5; W.camIn = null; } }
    { const fr = scarf.st === 0 ? 'bt13' : ['bt12', 'bt13', 'bt14'][Math.floor(T * 7) % 3]; WP.s.frame(scarf.i, F(scarf.st >= 4 ? 'bt13' : fr), false); WP.s.move(scarf.i, scarf.x, scarf.y, scarf.st >= 3 ? 0.5 : -3.42 + Math.min(1, (scarf.st ? 3.5 : 0))); WP.s.rot(scarf.i, scarf.st === 1 ? sin(T * 4) * 0.5 : scarf.st === 2 ? 1.4 : 0); WP.s.look(scarf.i, scarf.st >= 4 ? (scarf.st === 4 ? Math.max(0, 1 - scarf.t / 0.25) : 0) : 1); }
    // the cat on the sill wakes when Moss passes, looks down, washes
    if (cat.st === 0 && abs(S.dog.x - catX) < 2.5) { cat.st = 1; cat.t = 0; CAT.s.frame(cat.i, F('an10'), false); CAT.s.size(cat.i, 0.6 * asp('an10'), 0.6); sfx('ve_cat', { g: 0.6 }); notice(S, catX, 2.5, 2); }
    if (cat.st === 1) { cat.t += dt; if (cat.t > 3.5) { cat.st = 2; CAT.s.frame(cat.i, F('an13'), false); CAT.s.size(cat.i, 0.56 * asp('an13'), 0.56); } }
    // boarding: a little dip to black on the step in, and they are seated
    if (H.board && !V.boat) {
      const b = H.board; b.t += dt; S.busy = Math.max(S.busy, 0.25); S.lookX = LANDX + GOND.x; S.lookT = 0.4;
      if (b.t > 1.3 && S.fadeTo !== 1) { S.fadeTo = 1; S.fadeRate = 8; W.gfx.post.uFadeC.value.set(0.16, 0.11, 0.12); }
      if (b.t > 1.3 && S.fade > 0.985) {
        W.toBoat(); V.boat = true; S.px = LANDX; S.vel = 0; S.busy = 0; S.reachT = 0; S.kneelT = 0; S.camX = S.px + 0.6; S.camGY = 0; S.lead = S.leadT = 0.6;
        MG.s.look(mgHull, 0); MG.s.look(mgRef, 0); OB.s.look(oarB[0], 0); OB.s.look(oarB[1], 0);
        sfx('ve_bump', { g: 0.8 }); S.fadeTo = 0; S.fadeRate = 5; H.board = null; H.aboard = 0;
      }
    }
    if (V.boat && H.aboard !== undefined && H.aboard < 9) { H.aboard += dt; if (H.aboard > 1.2 && !H.tipped) { H.tipped = true; G.shot = 'tip_hat'; } if (H.aboard > 2.2 && !H.hinted) { H.hinted = true; W.ctlHint = true; } }
    // the gondolier: where he stands, what he does
    const bx = V.boat ? S.px : LANDX, by = V.boat ? S.py : boatY(LANDX, S.t), pit = V.boat ? (W.camper.boatPitch || 0) : 0;
    G.x = bx + GOND.x; G.y = by + GOND.y + GOND.x * pit;
    if (V.boat) { if (!(V.song > 0)) G.base = 'row'; } else G.base = H.board ? 'offer' : 'stand';
    if (!V.boat && !H.waved && S.px > QEND - 9) { H.waved = true; G.shot = 'wave_m'; notice(S, G.x, 2.5, 1.5); }
    if (V.song > 0) { V.song -= dt; const u = 9.2 - V.song; if (u > 2.6 && u < 7.8) { W.dogIn = { alert: true, howl: true }; if (!H.howl) { H.howl = true; sfx('ve_howl', { g: 0.75 }); } if (frac(u * 0.9) < dt * 0.9) S.dogBark = false; } if (u > 1 && u < 8) { S.lookX = G.x; S.lookT = 0.4; } if (V.song <= 0) { W.dogIn = null; G.base = 'row'; } }
    let ox = 0, oy = 0, gd = G.gd;
    if (gd) {
      gd.update({ dt, base: G.base, ph: V.ph, rowW: V.boat ? V.rowW : 0, shot: G.shot }); G.shot = null;
      gd.setWorld(G.x, G.y, 0.05, 1);
      const ax = -GF[0] / (GF[1] - GF[0]);
      gSp.set(0, gd.frame, G.x, G.y + GF[2], 0.05, GF[3] - GF[2], { ax, ay: 0, mode: 3, bright: S.charBright || 1, alpha: 1 });
      if (hSp.mat.uniforms.uTex.value !== gd.tex2) hSp.mat.uniforms.uTex.value = gd.tex2;
      hSp.set(0, gd.frame, G.x, G.y + GF[2], 0.05, GF[3] - GF[2], { ax, ay: 0, mode: 3, bright: S.charBright || 1, alpha: 1 });
      ox = G.x + gd.gL[0]; oy = G.y + gd.gL[1];
    } else { ox = G.x + 0.3; oy = G.y + 1.0; }
    if (V.boat && gSp.mesh.renderOrder !== W.dogBack.mesh.renderOrder - 0.1) gSp.mesh.renderOrder = W.dogBack.mesh.renderOrder - 0.1;   // between the hull and the riders
    // the oar: from its handle, just past his far hand, through his near hand over the oarlock's crook into the water behind the stern
    { const fx = V.boat ? bx + GOND.forc[0] : G.x - 0.55, fy = V.boat ? by + GOND.forc[1] + GOND.forc[0] * pit : by - 0.3;   // (moored: the oar stands down into the water beside the stern, never across the quay)
      let dx = fx - ox, dy = fy - oy; const dl = Math.hypot(dx, dy) || 1; dx /= dl; dy /= dl; if (dy > -0.15) { dy = -0.15; const k = Math.hypot(dx, dy); dx /= k; dy /= k; }
      const ax0 = ox - dx * 0.1, ay0 = oy - dy * 0.1, L = clamp((ay0 + 0.14) / -dy, 2.6, 6.6), th = L / asp('bo2') * 0.85, r = Math.atan2(-dy, -dx);
      const lay = V.boat ? OF : OB, ids = V.boat ? oarF : oarB;
      lay.s.move(ids[1], ax0, ay0); lay.s.size(ids[1], L, th); lay.s.rot(ids[1], r); lay.s.look(ids[1], 1);
      lay.s.move(ids[0], ax0, -ay0); lay.s.size(ids[0], L, -th); lay.s.rot(ids[0], -r); lay.s.look(ids[0], 0.34);
      V.blade = [ax0 + dx * L, ay0 + dy * L];
      if (V.splash) { V.splash = false; ripple(V.blade[0], -0.3, 1.4, 0.55); W.puff(V.blade[0], 0.05, { n: 5, size: 0.06, grow: 0.5, up: 1.4, spread: 0.9, life: 0.5, alpha: 0.7, grav: -6, z: -0.2 }); sfx('ve_oar', { g: 0.55 }); }
      if (V.boat && V.rowW > 0.5) { V.ripT = (V.ripT || 0) - dt; if (V.ripT < 0) { V.ripT = 0.45; ripple(V.blade[0], -0.3, 0.9, 0.35); } } }
    // the wake, ripples
    if (V.boat) { wakeT -= dt * abs(S.vel); if (wakeT < 0) { wakeT = 1.0; ripple(S.px - 4.4, 0.25, 2.4, 0.35); ripple(S.px + 4.6, -0.15, 1.6, 0.3); } }
    for (const r of rings) { if (r.life >= 1) continue; r.life = Math.min(1, r.life + dt / 2.6); const w = r.w * (0.35 + 1.9 * r.life); RP.s.move(r.i, r.x, 0.0, r.z); RP.s.size(r.i, w, w * 0.17); RP.s.look(r.i, Math.pow(1 - r.life, 1.4) * r.a); }
    // the bridges' people: they wave as the boat comes under
    { const near1 = V.boat && S.px > BR1X - 13 && S.px < BR1X + 6, near2 = V.boat && S.px > BR2X - 13 && S.px < BR2X + 6;
      couple.set(near1 ? 1 : 0); if (rose.st < 5) kids.set(near2 && rose.st !== 4 ? 1 : 0);
      if (near1 && !H.hi1 && rose.st >= 2 && S.px > BR1X - 9.5) { H.hi1 = true; sfx('ve_hello', { g: 0.6, rev: 0.3 }); G.shot = 'wave'; W.camIn = { wave: true }; H.waveT = 2.2; }
      if (near2 && !H.hi2 && S.px > BR2X - 12 && S.px < BR2X - 6) { H.hi2 = true; sfx('ve_hello', { g: 0.55, rate: 1.06, rev: 0.3 }); if (rose.st < 3 || rose.st > 5) { W.camIn = { wave: true }; H.waveT = 2.2; } } }
    if (H.waveT > 0) { H.waveT -= dt; if (H.waveT <= 0 && W.camIn && W.camIn.wave && scarf.st !== 4) W.camIn = null; }
    // the rose
    const cx = S.px - 1.89;   // the camper's seat
    // a hand's place, and the rose held in it by the stem, its bloom up (bt6 is painted lying, bloom to the left)
    const camHand = () => { const h = W.camper && W.camper.hand; return h && G.gd ? [S.px + h[0] * S.facing + 0.03, S.py + (W.boatLift || 0) + h[1] + 0.05] : [cx + 0.45, S.py + 0.8]; };
    const holdAt = (q) => { const w = rose.sz * asp('bt6'); return [q[0] - 0.22 * w * Math.cos(RO), q[1] - 0.22 * w * sin(RO)]; };
    // she throws it from the bridge's left end while the boat is still out in open water; it flies on an arc, shedding petals, to the
    // camper's hands (catch it: the camper reaches up and takes it); missed, it drops into the water beside the boat and rides along
    if (rose.st === 0 && V.boat && S.px > BR1X - 12.6) { rose.st = 1; rose.t = 0; [rose.x0, rose.y0] = roseFrom(); rose.x = rose.x0; rose.y = rose.y0; sfx('ve_flutter', { g: 0.55, rate: 1.3 }); notice(S, rose.x, 3, 2); }
    if (rose.st === 1) { rose.t += dt; const u = Math.min(1, rose.t / 3.2), e = sm(u); rose.x = lerp(rose.x0, cx + 0.45, e); rose.y = lerp(rose.y0, S.py + 1.45, e) + sin(u * PI) * 1.1;
      if (frac(rose.t * 5) < dt * 5) PET.emit(rose.x, rose.y, { n: 1, name: ['bt0', 'bt1', 'bt2', 'bt3'][(rose.t * 7 | 0) % 4], size: 0.07, up: 0.2, grav: -0.5, vx: -0.3, life: 2.2, spin: 4, wob: 0.6, drag: 1.5 });
      W.camIn = { reachUp: u > 0.6 ? 0.6 : 0 }; if (u >= 1) { rose.st = 2; rose.y = 0.05; ripple(rose.x, 0.6, 0.8, 0.6); W.camIn = null; } }
    if (rose.st === 2) { rose.x = lerp(rose.x, cx + 1.0, ease(dt, 2)); rose.y = 0.04 + sin(S.t * 2) * 0.01; rose.ft = (rose.ft || 0) + dt;
      if (rose.ft > 6 || S.px > BR1X + 3) { rose.st = 7; rose.t = 0; } }   // missed and not picked up: after a while it drifts off on the water
    if (rose.st === 7) { rose.t += dt; rose.x -= 0.35 * dt; rose.y = 0.04 + sin(S.t * 2) * 0.01; if (frac(rose.t * 2) < dt * 2 && rose.t < 2.5) PET.emit(rose.x, 0.08, { n: 1, name: 'bt1', size: 0.06, up: 0.05, grav: 0, vx: -0.2, life: 2.5, spin: 1.5, drag: 0.8 }); if (rose.t > 3) rose.st = 8; }
    if (rose.st === 3) { rose.t += dt; W.camIn = { reachUp: rose.t < 0.8 ? 1 : 0 }; { const q = holdAt(camHand()), k = sm(Math.min(1, rose.t / 0.55)); if (rose.cx0 === undefined) { rose.cx0 = rose.x - S.px; rose.cy0 = rose.y; } rose.x = lerp(S.px + rose.cx0, q[0], k); rose.y = lerp(rose.cy0, q[1], k); }
      if (rose.t > 0.05 && !rose.tw) { rose.tw = 1; PET.emit(rose.x, rose.y, { n: 6, name: 'bt1', size: 0.07, up: 0.6, grav: -0.8, life: 1.8, spin: 5, spread: 0.3 }); sfx('ve_thanks', { g: 0.45, rate: 1.15 }); }
      if (rose.t > 1.1) { rose.st = 4; rose.t = 0; W.camIn = null; nonna.set(1); } }
    // tossed up to the children on the hump bridge: he lifts it overhead, throws, it turns over once on its way, shedding petals, and the girl's
    // raised hand takes it by the stem
    if (rose.st === 5) { rose.t += dt; W.camIn = { reachUp: rose.t < 1.15 ? 1 : 0 }; const u = sstep(0.8, 2.5, rose.t);
      if (u > 0) { if (!rose.thr) rose.thr = holdAt(camHand()); const [tx, ty] = holdAt(roseHand(dt)); rose.x = lerp(rose.thr[0], tx, u); rose.y = lerp(rose.thr[1], ty, u) + sin(u * PI) * 2.4; rose.ro = RO - u * 2 * PI; }
      if (frac(rose.t * 4) < dt * 4 && u > 0 && u < 1) PET.emit(rose.x, rose.y, { n: 1, name: 'bt2', size: 0.06, up: 0.1, grav: -0.5, life: 1.8, spin: 4, wob: 0.5 });
      see(u);
      if (u >= 1) { rose.st = 6; rose.t = 0; rose.ro = RO; sfx('ve_kid', { g: 0.75, rate: 1.05 }); W.camIn = { wave: true }; H.waveT = 2.5; } }
    if (rose.st === 4 || (rose.st === 5 && rose.t <= 0.8)) { const q = holdAt(camHand()); rose.x = q[0]; rose.y = q[1]; }
    if (rose.st === 6) { rose.t += dt; cheer(rose.t); const q = holdAt(roseHand(dt)); rose.x = q[0]; rose.y = q[1]; }
    { const fly = rose.st === 1, held = rose.st >= 3 && rose.st <= 6, near = (a) => a + 2 * PI * Math.round((rose.ro - a) / (2 * PI));
      rose.sz = lerp(rose.sz, held ? ROH : 0.3, ease(dt, 5)); rose.gl = lerp(rose.gl, fly || (rose.st === 5 && rose.t > 0.8 && rose.t < 2.2) ? 0.45 : rose.st === 2 ? 0.22 : 0, ease(dt, 4));
      if (fly) rose.ro -= 2.0 * dt; else if (rose.st !== 5 || rose.t <= 0.8) rose.ro = lerp(rose.ro, near(held ? RO : 0.1), ease(dt, 7));
      ROSE.s.size(rose.i, rose.sz * asp('bt6'), rose.sz);
      const z = rose.st === 1 ? lerp(BZ, 1.0, sm(Math.min(1, rose.t / 3.2))) : rose.st === 5 ? lerp(0.6, BZ, sstep(0.8, 2.5, rose.t)) : rose.st === 6 ? BZ : held ? 0.6 : 1.0;
      rose.z = rose.st < 2 || rose.st === 5 || rose.st === 6 ? z : lerp(rose.z, z, ease(dt, 8));
      ROSE.s.move(rose.i, rose.x, rose.y, rose.z); ROSE.s.rot(rose.i, rose.ro); ROSE.s.look(rose.i, rose.st >= 1 && rose.st <= 6 ? 1 : rose.st === 7 ? Math.max(0, 1 - rose.t / 3) : 0);
      ROSE.s.move(rose.g, rose.x, rose.y, rose.z - 0.02); ROSE.s.look(rose.g, rose.gl); }
    // another gondola, ahead of us by the far bank: as we come up its people turn and wave (hats lifted), then it rows on ahead of us and
    // goes out of sight behind the next bridge's steps, into the side canal. It is always ahead of our bow, and never fades
    { const d = pg.x - S.px;
      if (pg.st === 0 && V.boat && !(V.song > 0) && d < 10.6) { pg.st = 1; pg.sv = abs(S.vel); pg.t = 0; PG.s.frame(pg.b, F('bo1'), true); PG.s.frame(pg.a, F('bo1'), true); G.shot = 'tip_hat'; W.camIn = { wave: true }; H.waveT = 2.4; sfx('ve_hello', { g: 0.4, rate: 0.94 }); }
      if (pg.st === 1) { pg.t += dt; pg.sv = lerp(pg.sv, abs(S.vel), ease(dt, 1.5)); const want = pg.t < 4.2 ? clamp(pg.sv + (9.0 - d) * 1.4, 0, 4) : Math.max(3.9, pg.sv + 1.4); pg.v = lerp(pg.v, want, ease(dt, 2.2)); pg.x += pg.v * dt;
        if (pg.x > BR2X + 1.5) { pg.st = 2; PG.s.look(pg.b, 0); PG.s.look(pg.a, 0); }
        pg.wk = (pg.wk || 0) - dt; if (pg.wk < 0 && pg.v > 0.5 && pg.x < BR2X - 8) { pg.wk = 0.9; ripple(pg.x - 2.6, -9.4, 2.0, 0.3); } }
      if (pg.st < 2 && d < 40) { const rk = sin(S.t * 1.4) * 0.012; PG.s.move(pg.b, pg.x, -0.32 + sin(S.t * 1.1 + 2) * 0.02, -9.4); PG.s.rot(pg.b, rk); PG.s.move(pg.a, pg.x, -0.18, -9.4); PG.s.rot(pg.a, -rk); } }
  });
}

// ------------------------------------------------------------------ the chapter
export const veniceDef = {
  id: 'venice', cardInk: 'brown', num: 'XV', title: 'The Water City', sub: 'a walk, then a gondola', len: LEN, start: 4, min: 3, end: END, endKind: 'walk',
  get boat() { return V.boat; }, boatLead: 0.6, boatDrive, boatY, boatPitch: () => V.pitch,
  boatHint: (touch) => (touch ? 'hold right to glide' : 'hold  →  or  D  to glide'),
  audio: Math.max(0, audio.biomeNames.indexOf('Water City')), surface: 'rock', seed: 151,
  look: { sunZ: -0.6, key: 0.24, rim: 0.75, rays: 0.3, dof: 0, cir: 0, con: 1.06, vig: 0.34, lightK: 1, cook: 0.3, cookS: 0.05, cookV: [0.008, 0.002], cookC: [0.12, 0.08, 0.03] },
  get shoreV() { const cx = V.W && V.W.S ? V.W.S.camX : 0; return lerp(0.63, 0.458, sstep(161, 174, cx)); }, fade: '#2a2240', fadeIn: '#ffd9a0', windAmt: 0.22,
  ground: veniceGround, waterAt: () => 0.55, cam: veniceCam,
  // the backdrop holds still on its low sunlit stretch (no far bell tower to reflect in the canals) until the lagoon opens, then pans to its domes
  backPan: (cx) => lerp(0.64, clamp((cx - 6) / (LEN - 8), 0, 1), sstep(172, 200, cx)),
  P: { light: '#ffd7a0', shade: '#2a2246', dir: 1,
    pine: ['#2a3a3a', '#3a5248', '#6a8a68', '#a8c088'], leaf: ['#2b4a2a', '#4a7a34', '#88b048', '#d6e070'], trunk: ['#3a2c22', '#8a6a48'],
    rock: ['#6a5a5a', '#a08a80', '#e0ccb8'], grass: ['#4f7038', '#82a048', '#c2d06a'], moss: '#86a24a', snow: ['#9fb8d8', '#d8e6f2', '#ffffff'], cloud: ['#ffd0a0', '#b08aa8'] },
  // golden hour into a rose-and-violet dusk; the backdrop cross-fades from its gold painting to its dusk one
  keys: [
    { at: 0, top: '#3c8bd0', mid: '#8ccaea', bot: '#e2f1e4', sun: [0.8, 0.9], discC: '#ffffff', sunR: 0.0001, glow: 0, sat: 1.06, tint: [1.03, 1, 0.96], sunC: '#ffc070', fog: '#e8b48c', amb: [1.04, 0.96, 0.88], bloom: 1.0, wind: 0.5, backMix: 0, rays: 0.28, rim: 0.75, key: 0.26 },
    { at: 0.36, top: '#3c8bd0', mid: '#8ccaea', bot: '#e2f1e4', sun: [0.8, 0.9], discC: '#ffffff', sunR: 0.0001, glow: 0, sat: 1.07, tint: [1.04, 0.99, 0.95], sunC: '#ffb060', fog: '#e4a684', amb: [1.03, 0.94, 0.86], bloom: 1.05, wind: 0.45, backMix: 0.05, rays: 0.4, rim: 0.8, key: 0.25 },
    { at: 0.64, top: '#3c8bd0', mid: '#8ccaea', bot: '#e2f1e4', sun: [0.8, 0.9], discC: '#ffffff', sunR: 0.0001, glow: 0, sat: 1.07, tint: [1.03, 0.97, 0.98], sunC: '#ffa66c', fog: '#d89a88', amb: [0.98, 0.89, 0.86], bloom: 1.1, wind: 0.4, backMix: 0.18, rays: 0.45, rim: 0.7, key: 0.2 },
    { at: 0.9, top: '#3c8bd0', mid: '#8ccaea', bot: '#e2f1e4', sun: [0.8, 0.9], discC: '#ffffff', sunR: 0.0001, glow: 0, sat: 1.06, tint: [1.0, 0.96, 1.01], sunC: '#ec8c9c', fog: '#9a80a6', amb: [0.8, 0.75, 0.9], bloom: 1.2, wind: 0.35, backMix: 1, rays: 0.25, rim: 0.55, key: 0.15 },
    { at: 1, top: '#3c8bd0', mid: '#8ccaea', bot: '#e2f1e4', sun: [0.8, 0.9], discC: '#ffffff', sunR: 0.0001, glow: 0, sat: 1.06, tint: [0.99, 0.96, 1.02], sunC: '#d892ac', fog: '#7c709e', amb: [0.72, 0.7, 0.9], bloom: 1.25, wind: 0.3, backMix: 1, rays: 0.15, rim: 0.5, key: 0.12 },
  ],
  story: [
    { x: 4.3, text: 'Grandpa told me about a city built on the water, where the streets are canals and the doorsteps get their feet wet.', dur: 9 },
    { x: 34, text: 'He said every square here has a well, and every well has pigeons. He was right about the pigeons.' },
    { x: 86, text: 'Moss had never been in a boat that someone else rowed. He decided he liked it.' },
    { x: 180, text: 'Grandpa rode a gondola here once, with Grandma. He said the water shines like a lantern at sunset.', dur: 9 },
    { x: 212, text: 'We stayed out on the water until the lamps came on over the lagoon.' },
  ],
  build: veniceBuild,
};
