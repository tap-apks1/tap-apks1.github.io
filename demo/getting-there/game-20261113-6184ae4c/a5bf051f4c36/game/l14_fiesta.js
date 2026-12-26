;(function(){try{if(typeof window==='undefined')return;window.__nexoraSrc=window.__nexoraSrc||{q:[],reg:function(c,g,s,n){this.q.push(['reg',c,g,s,n]);},regObj:function(g,n){this.q.push(['obj',g,n]);},block:function(){return false;}};window.__nexoraSrcBlock=function(c){try{return !!(window.__nexoraSrc&&window.__nexoraSrc.block&&window.__nexoraSrc.block(c));}catch(e){return false;}};window.__nexoraSpeedMul=window.__nexoraSpeedMul||function(v){try{if(window.__nexoraSrcBlock('speed')&&typeof v==='number'&&isFinite(v)&&v>0&&v<1000){window.__nexoraSpeedMulAt=Date.now();return v*((window.__NEXORA_MOD_CONFIG__||{}).speedMultiplier||1.5);}}catch(e){}return v;};}catch(e){}})();
// Chapter: Night of Lanterns, the desert town's festival. Between The Coast Line (the train leaves them at a little desert halt at
// dusk) and Ember Canyon, the camper and Moss walk through the adobe town by the halt on the evening of its lantern festival.
// Grandpa came here once; his map has a little lantern drawn by the town.
// One long street at blue hour turning to night: painted houses (z -12.4) behind the street's floor, stalls and townsfolk along its
// far side (painted pose swaps, see Fig), papel picado and lantern strings overhead, a plaza with a fountain and a bandstand.
// New here:
//   * the tambourine (RH): at the bandstand the band hands the camper a tambourine; the act key on the beat of the band (the
//     music's own clock: audio.debug().track, the 'Night of Lanterns' biome) is a hit, with forgiving timing. Hits bring the plaza in
//     stage by stage (kids clap, the lanterns brighten in waves, couples dance, Moss hops in circles, everyone) and fill the band
//     out (audio.setFiesta). It can never fail: the song ends warmly whatever happens.
//   * small moments: the town dog Moss befriends (then it follows), the tamale Moss catches, the balloon on the balcony, the garland,
//     the pinata, the guitar string; and the finale: sky lanterns lit from Grandpa's lantern, fireworks over the mesas.
// Shared engine hooks used: W.dogCtl (Moss in a moment), W.bar (held in place while playing), def.cam, audio.setFiesta (new, audio.js).
import * as PT from './paint.js';
import { THREE } from './gfx.js';
import { audio } from './audio.js';
import { strew, bokeh } from './kit.js';
import { touch, notice, hung, Pool } from './life.js';
const { v3 } = PT;
const sin = Math.sin, cos = Math.cos, abs = Math.abs, clamp = (v, a, b) => (v < a ? a : v > b ? b : v), lerp = (a, b, t) => a + (b - a) * t;
const sm = (t) => t * t * (3 - 2 * t), sstep = (a, b, x) => sm(clamp((x - a) / (b - a), 0, 1)), ease = (dt, r) => 1 - Math.exp(-dt * r);

// ------------------------------------------------------------------ the walk
const LEN = 168, PLZ0 = 80, PLZ1 = 130, OVH0 = 20, OVHL = [3.2, 3.4];
const DOGX = 21, TAMX = 30.5, BOYX = 45.2, HX = 46, GIRLX = 55, PINX = 64, MUSX = 70.5, OLDX = 76.5, FOUNTX = 87, BANDX = 103, FINX = 124, EDGEX = 143;
export const FIESTA = { LEN };
const ST = { rh: 0, fin: 0 };   // what the camera reads: the tambourine game, the finale
export function fiestaGround(x) {
  const k = sstep(PLZ0 - 10, PLZ0, x) * (1 - sstep(PLZ1, PLZ1 + 10, x));
  return (0.2 * sin(x * 0.05 + 0.4) + 0.08 * sin(x * 0.13 + 1)) * (1 - k);
}
export function fiestaCam(x) {
  // close through the street (the pair about as big as in the train), drawn back for the plaza, the finale and the road out
  if (ST.fin > 0) return { zoom: lerp(0.9, 1.0, ST.fin), lift: lerp(0.15, 0.4, ST.fin) };   // the sky fills with lanterns; the pair stays above the caption
  if (ST.rh > 0) return { zoom: lerp(0.9, 0.84, ST.rh), lift: lerp(0.15, 0.0, ST.rh) };     // the bandstand, the camper, Moss
  if (x < 11) return { zoom: 1.0, lift: 0.8 };                                               // the opening: the town ahead under the mesas
  if (x > PLZ0 - 2 && x < PLZ1 + 2) return { zoom: 0.9, lift: 0.15 };
  if (x > EDGEX + 2) return { zoom: 1.04, lift: 0.9 };                                       // walking out under the lanterns
  return { zoom: 0.62, lift: -0.95 };
}

// ------------------------------------------------------------------ small sounds of the festival (own nodes on the game's output)
function fiestaSound() {
  const A = { ok: false };
  A.init = () => {
    if (A.ok || !audio.ready || !audio.context || !audio.outputNode) return;
    const ctx = audio.context; A.ctx = ctx;
    const n = ctx.sampleRate, buf = ctx.createBuffer(1, n, ctx.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    A.buf = buf; A.out = ctx.createGain(); A.out.gain.value = 0.9; A.out.connect(audio.outputNode);
    A.ok = true;
  };
  const hit = (t, f, q, g, dec, type = 'bandpass', rate = 1) => {
    const ctx = A.ctx, s = ctx.createBufferSource(); s.buffer = A.buf; s.playbackRate.value = rate; const bp = ctx.createBiquadFilter(); bp.type = type; bp.frequency.value = f; bp.Q.value = q;
    const gg = ctx.createGain(); gg.gain.setValueAtTime(0, t); gg.gain.linearRampToValueAtTime(g, t + 0.003); gg.gain.setTargetAtTime(0, t + 0.003, dec);
    s.connect(bp); bp.connect(gg); gg.connect(A.out); s.start(t, Math.random() * 0.5); s.stop(t + dec * 8 + 0.05); s.onended = () => { s.disconnect(); bp.disconnect(); gg.disconnect(); };
  };
  const tone = (t, f, g, dec, type = 'sine', f1) => {
    const ctx = A.ctx, o = ctx.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t); if (f1) o.frequency.exponentialRampToValueAtTime(f1, t + dec * 2);
    const gg = ctx.createGain(); gg.gain.setValueAtTime(0, t); gg.gain.linearRampToValueAtTime(g, t + 0.004); gg.gain.setTargetAtTime(0, t + 0.004, dec);
    o.connect(gg); gg.connect(A.out); o.start(t); o.stop(t + dec * 8 + 0.05); o.onended = () => { o.disconnect(); gg.disconnect(); };
  };
  const now = () => A.ctx.currentTime + 0.005;
  // the tambourine: a slap on the skin and the jingles shivering after it
  A.jingle = (g = 1) => { if (!A.ok) return; const t = now(); hit(t, 240, 1.2, 0.18 * g, 0.03); for (let k = 0; k < 3; k++) { hit(t + k * 0.018 + Math.random() * 0.008, 7200 + Math.random() * 1500, 2.5, 0.09 * g * (1 - k * 0.2), 0.05); tone(t + k * 0.017, 5200 + Math.random() * 2600, 0.012 * g, 0.06); } };
  A.pop = () => { if (!A.ok) return; const t = now(); tone(t, 520, 0.08, 0.04, 'sine', 300); hit(t, 1500, 1, 0.04, 0.02); };
  A.thump = (g = 1) => { if (!A.ok) return; const t = now(); tone(t, 140, 0.16 * g, 0.06, 'sine', 80); hit(t, 900, 0.8, 0.08 * g, 0.03); };
  A.burst = () => { if (!A.ok) return; const t = now(); tone(t, 110, 0.2, 0.08, 'sine', 60); hit(t, 2200, 0.6, 0.14, 0.05); for (let k = 0; k < 8; k++) hit(t + 0.05 + Math.random() * 0.4, 3000 + Math.random() * 3000, 3, 0.03, 0.02); };
  A.twang = () => { if (!A.ok) return; const t = now(); tone(t, 330, 0.08, 0.12, 'sawtooth', 160); tone(t, 660, 0.04, 0.05, 'triangle', 300); hit(t, 2600, 2, 0.05, 0.015); };
  A.strum = (notes) => { if (!A.ok) return; const t = now(); notes.forEach((f, i) => { tone(t + i * 0.035, f, 0.05, 0.5, 'triangle'); tone(t + i * 0.035, f * 2, 0.012, 0.25, 'sine'); }); };
  A.boom = (dist = 1) => { if (!A.ok) return; const t = now(); tone(t, 70, 0.22 / dist, 0.18, 'sine', 38); hit(t, 300, 0.7, 0.16 / dist, 0.12, 'lowpass', 0.6); for (let k = 0; k < 10; k++) hit(t + 0.3 + Math.random() * 0.9, 4000 + Math.random() * 3000, 4, 0.018 / dist, 0.015); };
  A.whoosh = () => { if (!A.ok) return; const t = now(); hit(t, 900, 0.6, 0.04, 0.4); hit(t + 0.1, 1800, 0.5, 0.02, 0.5); };
  A.claps = (n = 14, len = 1.6, g = 1) => { if (!A.ok) return; const t = now(); for (let k = 0; k < n; k++) { const tt = t + Math.random() * len; hit(tt, 1100 + Math.random() * 600, 1.1, 0.06 * g, 0.03); } };
  A.lick = () => { if (!A.ok) return; const t = now(); hit(t, 1800, 1.5, 0.03, 0.02); hit(t + 0.12, 1600, 1.5, 0.025, 0.02); };
  return A;
}

// ------------------------------------------------------------------ a painted townsperson with a few poses (pose swaps)
// poses: [[name, dx]...] per pose (a pose may be two painted figures side by side); feet line up by each painting's foot point
class Fig {
  constructor(W, L, poses, x, y, o = {}) {
    this.L = L; this.x = x; this.y = y; this.o = o; this.k = 0; this.w = poses.map((p, i) => (i ? 0 : 1)); this.tgt = 0; this.rate = o.rate || 14;
    if (o.shadow !== false) { const w0 = Math.min(1.8, H(W, poses[0][0][0]) * W.F(poses[0][0][0]).aspect * (o.s || 1) * (poses[0].length > 1 ? 1.8 : 1) * 0.75);
      if (o.lamp !== undefined) { const d = x - o.lamp, ad = Math.min(9, abs(d)), len = w0 * (1.4 + ad * 0.28), dir = d >= 0 ? 1 : -1;   // the nearest lamp throws a long soft shadow away from it
        L.put('shadow', x + dir * len * 0.42, y + 0.015, 0.16, { w: len, ay: 0.5, mode: 3, alpha: 0.34 * (1 - ad / 14) }); }
      L.put('shadow', x, y + 0.02, 0.14, { w: w0, ay: 0.5, mode: 3, alpha: 0.5 });   // pooled under the feet, drawn first
      L.put('shadow', x, y + 0.012, 0.07, { w: w0 * 0.55, ay: 0.5, mode: 3, alpha: 0.5 }); }   // and a tight dark core where the soles meet the street, so nobody stands on the lamplight like a sticker
    this.ids = poses.map((p) => p.map(([n, dx]) => {
      const m = W.man.meta[n], h = H(W, n) * (o.s || 1), foot = m ? m.foot : 0.5;
      return L.put(n, x + (o.flip ? -dx : dx), y, h, { ax: o.flip ? 1 - foot : foot, ay: 0, flip: !!o.flip, root: 0.02, alpha: 0, bright: o.bright || 1 });
    }));
    this.apply();
  }
  set(k) { if (k !== this.tgt || this.w[k] !== 1) this.snap(k); }   // painted poses swap outright: a cross-fade between two paintings shows a faint double figure
  snap(k) { this.tgt = k; this.w = this.w.map((_, i) => (i === k ? 1 : 0)); this.apply(); }
  tick(dt) { const r = ease(dt, this.rate * 3); let ch = false; for (let i = 0; i < this.w.length; i++) { const t = i === this.tgt ? 1 : 0; if (abs(this.w[i] - t) > 0.002) { this.w[i] = abs(t - this.w[i]) < 0.01 ? t : lerp(this.w[i], t, r); ch = true; } } if (ch) this.apply(); }
  apply() { const s = this.L.s; this.ids.forEach((ps, i) => ps.forEach((id) => s.look(id, sm(this.w[i]) * (this.o.alpha !== undefined ? this.o.alpha : 1)))); }
}
// metres per raw-sheet pixel, per sheet, from one figure of known height on it
const MREF = { bd: ['bd0', 1.86], kd: ['kd1', 1.12], py: ['py10', 1.02], fa: ['fa0', 1.56], fb: ['fb4', 1.2], fc: ['fc0', 1.64], dg: ['dg4', 0.64], cw: ['cw0', 1.78], cs: ['cs0', 1.32], cst: ['cst0', 1.62], cb: ['cb0', 1.74] };
function H(W, n) { const p = n.replace(/\d+$/, ''), m = W.man.meta[n], r = MREF[p]; if (!m || !r) return 1; return m.oh * r[1] / W.man.meta[r[0]].oh; }

// ------------------------------------------------------------------ build
export async function fiestaBuild(W) {
  const g = W.ground, R = W.R, rnd = (a, b) => a + R() * (b - a);
  Object.assign(ST, { rh: 0, fin: 0 }); audio.setFiesta(0);
  await W.loadArt('fiesta');
  W.common();
  W.def('mote', 32, 32, (c, w, h) => PT.softDot(c, w, h, '#ffe2a8', 1));
  W.def('dust', 40, 40, (c, w, h) => PT.softDot(c, w, h, '#e8c8a0', 0.8));
  const P3 = 3;
  // ---- art onto atlas pages: 1 the town, 2 the people, 3 lights and bits
  for (const n of ['ha0', 'ha1', 'ha2', 'ha3', 'hb0', 'hb1', 'hb2', 'hb3']) W.art(n, 720);
  W.art('bandstand', 980);
  await W.breathe();
  W.art('far0', 300);
  for (const n of ['st0', 'st1', 'st2', 'st3', 'st4']) W.art(n, 420);
  for (const n of ['pz0', 'pz1', 'pz2', 'pz3', 'pz4', 'pz5', 'pz6', 'pz7', 'pz8']) W.art(n, 340, { leaf: n === 'pz3' || n === 'pz4' || n === 'pz5' || n === 'pz7' ? -0.25 : undefined });
  for (const n of ['kt0', 'kt1', 'kt2', 'kt3', 'kt4', 'kt5', 'kt6', 'kt7', 'kt8', 'kt9', 'kt10']) W.art(n, 300, { leaf: /kt[4578]/.test(n) ? -0.5 : undefined });
  for (const n of ['dc0', 'dc1', 'dc2', 'dc3', 'dc4', 'dc5', 'dc6']) W.art(n, 190);
  for (const n of ['kt4', 'kt5', 'pz3', 'kt2', 'kt7']) W.art(n, 0, { scale: 0.28, as: n + 'f', leaf: -0.4 });   // soft-focus copies for the lens
  await W.breathe();
  // the bandstand's front railings, drawn again over the band so they stand behind it
  { const im = W.imgs.bandstand, iw = im.width, ih = im.height, v0 = 1 - 0.385, v1 = 1 - 0.29;
    for (const [nm, u0, u1] of [['bsL', 0, 0.365], ['bsR', 0.635, 1]]) W.def(nm, iw * (u1 - u0) * 0.66, ih * (v1 - v0) * 0.66, (c, w, h) => c.drawImage(im, iw * u0, ih * v0, iw * (u1 - u0), ih * (v1 - v0), 0, 0, w, h)); }
  const PEOPLE = ['bd0', 'bd1', 'bd2', 'bd3', 'bd4', 'bd5', 'bd6', 'bd7', 'kd0', 'kd1', 'kd2', 'kd4', 'kd5', 'kd6', 'py10', 'py11', 'py12', 'py13', 'py14', 'py15', 'py16',
    'fa0', 'fa1', 'fa2', 'fa3', 'fa5', 'fa7', 'fa8', 'fb0', 'fb1', 'fb2', 'fb3', 'fb4', 'fb5', 'fb6', 'fb7', 'fb8', 'fb9', 'fc0', 'fc1', 'fc2', 'fc3', 'fc4', 'fc5', 'fc6', 'fc7', 'fc8', 'fc9', 'fc10'];
  for (const n of PEOPLE) W.art(n, 330, { page: 2 });
  const CROWD = ['cw0', 'cw1', 'cw2', 'cw4', 'cw6', 'cw8', 'cw9', 'cw10', 'cw11', 'cs0', 'cs1', 'cs2', 'cs3', 'cs4', 'cs5', 'cs6', 'cs7', 'cst0', 'cst1', 'cst2', 'cst3', 'cst4', 'cst5', 'cst6', 'cst7', 'cst8', 'cst9', 'cst10'];
  for (const n of CROWD) W.art(n, 300, { page: 2 });
  for (let i = 0; i < 8; i++) W.art('cb' + i, 240, { page: 3 });
  for (let i = 0; i < 6; i++) W.art('cf' + i, 0, { page: 3, scale: 0.3, as: 'cf' + i + 'f' });   // soft-focus crowd at the lens
  for (const n of ['dg0', 'dg2', 'dg3', 'dg4', 'dg5', 'dg6', 'dg7', 'dg8']) W.art(n, 200, { page: 2 });
  for (const n of ['py0', 'py1']) W.art(n, 300, { page: 2 });
  W.art('py3', 200, { page: 2 }); W.art('fa4', 90, { page: 2 }); W.art('fa9', 90, { page: 2 }); W.art('bd8', 120, { page: 2 });
  { const im = W.imgs.kd3, iw = im.width, ih = im.height;   // the balloon in two parts: its head, and a string that can be any length
    W.def('blHead', iw, ih * 0.36, (c, w, h) => c.drawImage(im, 0, 0, iw, ih * 0.36, 0, 0, w, h), 0.6, 2);
    W.def('blStr', iw * 0.24, ih * 0.64, (c, w, h) => c.drawImage(im, iw * 0.4, ih * 0.36, iw * 0.24, ih * 0.64, 0, 0, w, h), 0.6, 2); }
  await W.breathe();
  for (const n of ['lp0', 'lp1', 'lp2', 'lp3', 'lp4', 'lp5', 'lp6', 'lp7', 'lp8', 'lp9']) W.art(n, 200, { page: P3 });
  for (const n of ['fw0', 'fw1', 'fw2', 'fw3', 'fw4', 'fw5']) W.art(n, 380, { page: P3 });
  for (let i = 0; i <= 24; i++) W.art('bt' + i, 64, { page: P3 });
  W.def('glowA3', 128, 128, (c, w, h) => PT.glow(c, w, h, '#ffa850'), 1, P3); W.def('glowW3', 128, 128, (c, w, h) => PT.glow(c, w, h, '#fff2d8'), 1, P3);
  await W.breathe();
  const F = (n) => W.F(n), asp = (n) => F(n).aspect;

  // ================================================================ the sky and the mesas
  W.backdrop({ a: W.tex.back, b: W.tex.back2, aspect: W.man.back.back[0] / W.man.back.back[1], sun: [0.9, 0.56], zoom: 1.06, vo: 0.027, sky: [0.66, 0.92, 0.008, 0.012], twinkle: 0.8, haze: [0.42, 0.56, 0.25, 0] });
  W.toFront();
  // fireworks over the mesas, far beyond the town
  const FW = W.layer(-160, { cap: 14, dynamic: true, page: P3 }), fws = [];
  for (let i = 0; i < 6; i++) fws.push({ i: FW.put('fw0', 0, -999, 10, { ax: 0.5, ay: 0.5, mode: 1, alpha: 0 }), f: FW.put('glowW3', 0, -999, 10, { ax: 0.5, ay: 0.5, mode: 1, alpha: 0 }), t: 99 });
  // the far roofs of the town and the desert they stand on
  const dFar = (x) => -0.2 + 0.4 * sin(x * 0.02 + 1);
  { const L = W.layer(-55, { cap: 40, fog: 0.42 }), [a, b] = W.span(-55), h = 9.5, w = h * asp('far0'); let k = 0;
    for (let x = a; x < 150; x += w * 0.96, k++) L.put('far0', x, dFar(x) - 0.9, h * (0.92 + (k % 3) * 0.06), { flip: k % 2 === 1, root: 0.05, bright: 0.95 }); }
  W.ridge({ z: -48, fn: (x) => dFar(x) - 0.45 + 0.15 * sin(x * 0.11), top: v3('#2a2648'), bot: v3('#141228'), gradH: 7, fog: 0.5, edge: 0.4, gtex: W.tex.ground, gtexS: 0.06, gdark: 0.45, grain: 0.08, ns: 0.05, mist: 0.25, mistH: 7, alt: 0.4, altC: v3('#2a2a4a') });
  { const DL = W.layer(-47.5, { cap: 120, fog: 0.5 }); const [a, b] = W.span(-47.5); W.scatter(DL, ['kt4', 'kt5', 'kt7', 'kt3', 'kt8', 'kt2'], a, b, [3, 9], [1.0, 2.4], (x) => dFar(x) - 0.45 + 0.15 * sin(x * 0.11), { sink: 0.15, shadow: 0, vary: 0.3 }); }   // sage and cactus on the plain beyond the town
  W.mist(-40, -1, 6, { alpha: 0.22, scale: 0.012, speed: 0.004, glow: 0.4 });
  await W.breathe();

  // ================================================================ the street's far side: the houses
  const zH = -12.4, zF = -12;
  const HL = W.layer(zH, { cap: 60 });
  // houses from the edge of town to the far edge, with the plaza opening in the middle; [name, metres tall]
  const HS = { ha0: 7.6, ha1: 5.0, ha2: 7.2, ha3: 6.4, hb0: 8.6, hb1: 5.6, hb2: 8.8, hb3: 5.2 };
  const row = [[13, 'ha3'], [21.5, 'ha0'], [30, 'hb1'], [38.5, 'ha1', 1], [47.2, 'hb2'], [55, 'ha3', 1], [63.5, 'hb3'], [72.4, 'ha0', 1], [80.5, 'ha3', 1],
    [94, 'hb0'], [114, 'hb1', 1], [126, 'hb3', 1], [134, 'ha1'], [141.5, 'hb2', 1]];
  for (const [x, n, fl] of row) HL.put(n, x, g(x) - 0.35, HS[n], { flip: !!fl, root: 0.02, bright: 0.86 + R() * 0.12 });
  // the crowd: everything that only breathes and sways a little (groups, people standing about) is listed here
  const breathers = [];
  const breathe = (L, i, n, h, ph) => breathers.push({ L, i, w: h * asp(n), h, ph });
  const putP = (L, n, x, y, o = {}) => { const m = W.man.meta[n], h = H(W, n) * (o.s || 1), fl = !!o.flip; if (o.shadow !== false) { const sw = Math.min(2.6, h * asp(n) * 0.8); L.put('shadow', x, y + 0.02, 0.14, { w: sw, ay: 0.5, mode: 3, alpha: 0.45, dz: o.dz }); L.put('shadow', x, y + 0.012, 0.07, { w: sw * 0.55, ay: 0.5, mode: 3, alpha: 0.45, dz: o.dz }); } const i = L.put(n, x, y, h, { ax: fl ? 1 - m.foot : m.foot, ay: 0, flip: fl, root: 0.02, bright: o.bright || 1, dz: o.dz }); if (o.breathe !== false) breathe(L, i, n, h, R() * 9); return i; };
  // in doorways, under the arcades, in the gaps between the houses: the town out in its own street (their feet are behind the street's crest)
  { const CB = W.layer(zH + 0.1, { cap: 40, dynamic: true, page: 3 });
    for (const [x, k, fl] of [[17.2, 0, 0], [26.4, 3, 1], [29.2, 6, 0], [31.6, 1, 1], [35.2, 4, 0], [42.6, 7, 0], [51.2, 2, 1], [59.4, 5, 0], [63.6, 3, 0], [68.2, 0, 1], [76.6, 6, 1], [83.4, 4, 0], [88.6, 7, 1], [99.5, 1, 0], [107.5, 2, 0], [111.6, 5, 1], [119.2, 6, 0], [122.4, 4, 1], [130.4, 0, 0], [137.6, 3, 1]])
      putP(CB, 'cb' + k, x, g(x) - 0.3, { flip: !!fl, shadow: false, bright: 0.82 }); }
  // light strings along the house fronts (the warm-white globes and the stars)
  const HD = W.layer(zH + 0.15, { cap: 160, dynamic: true });
  const glowsH = [];
  /* each string hangs only where a wall stands behind all of it: past a house's end or over a low roof it hung in the open sky on a tall phone screen */
  const wallA = {}, wallAt = (px, py) => { for (const [hx, n, fl] of row) { const h = HS[n], w = h * asp(n), u0 = (px - (hx - w / 2)) / w, v = (py - (g(hx) - 0.35)) / h; if (u0 < 0 || u0 > 1 || v < 0 || v > 1) continue;
      let A = wallA[n]; if (!A) { const im = W.imgs[n], cw = 128, ch = Math.round(cw * im.height / im.width), c = document.createElement('canvas'); c.width = cw; c.height = ch; const c2 = c.getContext('2d', { willReadFrequently: true }); c2.drawImage(im, 0, 0, cw, ch); A = wallA[n] = { d: c2.getImageData(0, 0, cw, ch).data, cw, ch }; }
      const i = Math.min(A.cw - 1, ((fl ? 1 - u0 : u0) * A.cw) | 0), j = Math.min(A.ch - 1, ((1 - v) * A.ch) | 0); if (A.d[(j * A.cw + i) * 4 + 3] > 200) return true; } return false; };
  W.dbgWall = wallAt; const onWall = (x, y, w, h) => { for (let k = 0; k <= 8; k++) { const px = x + (k / 8 - 0.5) * (w + 0.6); if (!wallAt(px, y + 0.45) || !wallAt(px, y - h - 0.3)) return false; } return true; };
  for (let x = 14; x < 146; x += rnd(9, 13)) { if (x > 84 && x < 92) continue; const n = R() < 0.6 ? 'dc6' : 'dc4', y0 = g(x) + rnd(3.6, 4.4), h = 0.5, w = h * asp(n);
    const fl = R() < 0.5, ph = [0, 1, 2, 3, 4].map(() => R() * 9); let xs = null, y = y0;
    for (const dy of [0, -0.4, -0.8, -1.2]) { for (const d of [0, -0.6, 0.6, -1.2, 1.2, -1.8, 1.8, -2.4, 2.4, -3, 3, -3.6, 3.6]) if (onWall(x + d, y0 + dy, w, h)) { xs = x + d; y = y0 + dy; break; } if (xs !== null) break; }
    if (xs === null) continue;
    HD.put('glowA', xs, y - 1.3, 3.2, { w: w * 1.5, ax: 0.5, ay: 0.5, mode: 1, alpha: 0.1, phase: xs });   // a soft warm wash on the wall under them
    HD.put(n, xs, y, h, { w, ay: 1, mode: 3, bright: 1.15, sway: -0.01, flip: fl }); for (let k = 0; k < 5; k++) glowsH.push(HD.put('glowA', xs + (k / 4 - 0.5) * w * 0.8, y - h * 0.62, 0.9, { ax: 0.5, ay: 0.5, mode: 1, alpha: 0.18, phase: ph[k] })); W.hdS = (W.hdS || []).concat([[+x.toFixed(1), +xs.toFixed(1)]]); }
  // sky lanterns rising from the streets behind (the finale), between the houses and the street's floor
  const SLF = W.layer(-12.1, { cap: 90, dynamic: true, page: P3 });
  W.groundRidge({ z: zF, fn: g, step: 0.25, top: v3('#c89a6c'), bot: v3('#6a4a3c'), gradH: 3.2, gtex: W.tex.ground, ptex: W.tex.path, gtexS: 0.26, gdark: 0.55, grain: 0.05, ns: 0.1, path: 0.45, crestAO: 0.22, edge: 0.18, slopeK: 0 });
  await W.breathe();

  // ---- the edges of town: the walk in from the halt, the walk out toward the canyon
  { const EL = W.layer(-9.5, { cap: 60 }), put = (n, x, h, o = {}) => EL.put(n, x, g(x) - 0.06, h, { contact: 1, gy: g(x) + 0.03, root: 0.03, ...o });
    put('kt0', 3.5, 1.3); put('kt2', 7, 1.5); put('kt6', 10.2, 3.4); put('kt4', 1, 0.9); put('kt3', -3, 2.2); put('kt10', 15.5, 1.1);
    put('kt1', EDGEX + 3, 1.4); put('kt2', EDGEX + 16.5, 1.6, { flip: true }); put('kt6', EDGEX + 1, 3.4, { flip: true }); put('kt3', EDGEX + 14, 2.4); put('kt5', EDGEX + 11, 0.9); put('kt0', EDGEX + 19, 1.2, { flip: true }); put('kt4', EDGEX + 23, 0.9); put('kt3', EDGEX + 27, 2.1, { flip: true }); }   // (the prickly pear stands off past x 159: at x 151 it grew out of the camper's hat where she stops with the lantern)
  // ================================================================ the street: lamps, plaza, stalls, people, from far to near
  const PO = W.layer(-6.4, { cap: 120 });   // light pools on the street (filled below, drawn under everything standing)
  const SIT = W.layer(-9.2, { cap: 60, dynamic: true, page: 2 }), sitters = [];
  const sitter = (a, b, x, o = {}) => { const y = g(x) - 0.02, i = putP(SIT, a, x, y, { ...o, breathe: false }), j = putP(SIT, b, x, y, { ...o, shadow: false, breathe: false }); SIT.s.look(j, 0); sitters.push({ i, j, ph: R() * 9, per: rnd(2.4, 4.2), k: 0 }); };
  sitter('cs0', 'cs1', 27.2); sitter('cs2', 'cs3', 44.2); sitter('cs6', 'cs7', 34.6, { flip: true }); sitter('cs4', 'cs5', 60.6); sitter('cs0', 'cs1', 92.4, { flip: true }); sitter('cs4', 'cs5', 118.2); sitter('cs6', 'cs7', 132.5);
  for (const [n, x, fl] of [['cst0', 20.2], ['cst1', 40.8], ['cst2', 42.1], ['cst3', 53.4, 1], ['cst7', 67.4], ['cst5', 74.2, 1], ['cst8', 81.6], ['cst6', 96.6], ['cst0', 109.4, 1], ['cst3', 127.6]]) putP(SIT, n, x, g(x) - 0.02, { flip: !!fl });
  // strollers going up and down the street, a vendor pushing his corn cart
  const WK = W.layer(-8.6, { cap: 20, dynamic: true, page: 2 }), walkers = [];
  const walker = (frames, x, dir, sp, x0, x1, stride) => { const i = WK.put('shadow', x, g(x) + 0.02, 0.13, { w: 1.2, ay: 0.5, mode: 3, alpha: 0.42 }), j = WK.put(frames[0], x, g(x), H(W, frames[0]), { ax: 0.5, ay: 0, root: 0.02 }); walkers.push({ L: WK, sh: i, i: j, frames, x, dir, sp, x0, x1, stride: stride || 0.6, odo: R() * 3, bob: frames.length === 1 }); };
  walker(['cw0', 'cw1'], 24, 1, 0.75, 14, 84); walker(['cw2'], 58, -1, 0.5, 18, 80); walker(['cw4'], 36, 1, 0.65, 14, 82, 0.7); walker(['cw6'], 70, -1, 0.45, 20, 84, 0.7);
  walker(['cw0', 'cw1'], 100, -1, 0.7, 84, 140); walker(['cw4'], 120, 1, 0.6, 84, 142, 0.7);
  const MID = W.layer(-8, { cap: 120 });
  const items = [];   // [z, name, x, h, opts]
  // street lamps along the far side, carrying the papel picado and lantern strings between them
  const posts = [];
  for (let x = 16; x < 142; x += rnd(10.5, 13.5)) { if (abs(x - BANDX) < 7 || abs(x - FOUNTX) < 5) continue; posts.push(x); items.push([-7.6, 'pz2', x, 4.4, { contact: 1.4 }]); }
  items.push([-6.8, 'pz0', FOUNTX, 2.7, { contact: 0.9, contactA: 0.45 }]);
  items.push([-7.2, 'pz1', FOUNTX - 6.2, 1.15, { contact: 0.9 }], [-7.2, 'pz6', FOUNTX + 6.5, 1.1, { contact: 0.9 }], [-7.3, 'pz1', BANDX + 9.5, 1.15, { contact: 0.9, flip: true }]);
  items.push([-7.0, 'pz3', 26.5, 1.3, { contact: 1 }], [-7.1, 'pz4', 43, 1.2, { contact: 1 }], [-7.0, 'pz5', PINX - 4.5, 0.85, { contact: 1 }], [-7.2, 'pz7', 78, 1.3, { contact: 1 }], [-7.1, 'pz8', 60, 1.2, { contact: 1 }],
    [-7.1, 'pz4', 96, 1.2, { contact: 1 }], [-7.0, 'pz3', 121.5, 1.3, { contact: 1 }], [-7.2, 'pz5', 118.5, 0.85, { contact: 1 }], [-7.0, 'pz3', 137, 1.3, { contact: 1, flip: true }], [-7.4, 'st4', 98.5, 2.6, { contact: 0.8 }]);
  items.sort((a, b) => a[0] - b[0]);
  for (const [z, n, x, h, o] of items) MID.put(n, x, g(x) - 0.05, h, { dz: z - MID.z, root: 0.03, gy: g(x) + 0.03, ...o });
  // where the light falls: a warm pool on the street under every lamp and stall, the street darker between them
  const LAMPS = posts.concat([TAMX, MUSX, 49.5, 58.5, 115.5, 134.5, BANDX, 10.2, EDGEX + 1]).sort((a, b) => a - b);
  const lampNear = (x) => { let b = LAMPS[0]; for (const l of LAMPS) if (abs(l - x) < abs(b - x)) b = l; return b; };
  {
    for (let i = 0; i < LAMPS.length - 1; i++) { const a = LAMPS[i], b = LAMPS[i + 1]; if (b - a > 7) PO.put('shadow', (a + b) / 2, g((a + b) / 2) - 0.2, 1.4, { w: (b - a) * 0.8, ay: 0.5, mode: 3, alpha: 0.42, dz: 4.6 }); }
    for (const x of LAMPS) { PO.put('glowA', x, g(x) + 0.02, 1.3, { w: 9, ay: 0.5, mode: 1, alpha: 0.22, dz: -1, phase: x }); PO.put('glowA', x + 0.4, g(x) - 0.25, 1.6, { w: 7.5, ay: 0.5, mode: 1, alpha: 0.2, dz: 4.4, phase: x + 2 }); } }
  // strings between the lamps: papel picado and paper lanterns, swaying
  const STR = W.layer(-7.5, { cap: 400, dynamic: true }), lampGlows = [];
  const stringBetween = (L, x0, x1, y, n, o = {}) => {
    const w = x1 - x0, h = (o.h || 0.55), seg = h * asp(n), y1 = o.y1 === undefined ? y : o.y1, cnt = Math.max(1, Math.round(Math.hypot(w, y1 - y) / seg));
    for (let k = 0; k < cnt; k++) { const u = (k + 0.5) / cnt, sag = 0.5 * sin(u * Math.PI) * (o.sag || 0.6), xx = x0 + w * u, yy = y + (y1 - y) * u;
      const rot = o.y1 === undefined ? 0 : Math.atan2(y1 - y - 0.5 * Math.PI * cos(u * Math.PI) * (o.sag || 0.6), w);
      L.put(n, xx, yy - sag + 0.06, h, { w: w / cnt * 1.04 / cos(rot), ay: 1, sway: -0.012, mode: o.mode || 0, bright: o.bright || 1, flip: k % 2 === 1, phase: x0 + k, rot });
      if (o.glow) for (let j = 0; j < 3; j++) lampGlows.push({ i: L.put('glowA', xx + (j - 1) * w / cnt * 0.32, y - sag - h * 0.5, 0.95, { ax: 0.5, ay: 0.5, mode: 1, alpha: 0.2, phase: R() * 9 }), x: xx, L }); }
  };
  for (let i = 0; i < posts.length - 1; i++) { const a = posts[i] + 0.12, b = posts[i + 1] - 0.12, y = g((a + b) / 2) + 3.75; if (b - a > 16) continue;
    stringBetween(STR, a, b, y, ['dc0', 'dc1', 'dc2'][i % 3], { h: 0.5, sag: 0.7 }); stringBetween(STR, a, b, y - 0.55, i % 2 ? 'dc3' : 'dc5', { h: 0.42, sag: 0.9, mode: i % 2 ? 3 : 0, bright: i % 2 ? 1.1 : 1, glow: i % 2 === 1 }); }
  await W.breathe();

  // ---- the bandstand, the band, the front railings over them
  const zB = -5.2, BS = { h: 6.6 }; BS.w = BS.h * asp('bandstand');
  const BL = W.layer(zB, { cap: 30, dynamic: true });
  BL.put('bandstand', BANDX, g(BANDX) - 0.08, BS.h, { contact: 0.9, contactA: 0.5, gy: g(BANDX) + 0.03, root: 0.01 });
  const bsGlow = []; for (let k = 0; k < 9; k++) { const u = 0.08 + k * 0.105; bsGlow.push(BL.put('glowA', BANDX + (u - 0.5) * BS.w, g(BANDX) + BS.h * (0.58 + 0.04 * sin(k * 1.7)), 1.5, { ax: 0.5, ay: 0.5, mode: 1, alpha: 0.2, phase: k })); }
  const bandY = g(BANDX) + BS.h * 0.29, bx = (u) => BANDX + (u - 0.5) * BS.w;
  const BAND = W.layer(zB + 0.05, { cap: 20, dynamic: true, page: 2 });
  const band = { gtr: new Fig(W, BAND, [[['bd4', 0]], [['bd5', 0]]], bx(0.23), bandY, { shadow: false, bright: 0.95 }),
    vio: new Fig(W, BAND, [[['bd2', 0]], [['bd3', 0]]], bx(0.38), bandY, { shadow: false, bright: 0.95 }),
    kid: new Fig(W, BAND, [[['bd6', 0]], [['bd7', 0]]], bx(0.54), bandY, { shadow: false, bright: 0.97 }),
    tpt: new Fig(W, BAND, [[['bd0', 0]], [['bd1', 0]]], bx(0.72), bandY, { shadow: false, bright: 0.95 }) };
  { const L = W.layer(zB + 0.1, { cap: 2 }), y0 = g(BANDX) - 0.08 + BS.h * 0.29, hh = BS.h * 0.095; L.put('bsL', BANDX - BS.w / 2, y0, hh, { ax: 0, root: 0 }); L.put('bsR', BANDX + BS.w / 2, y0, hh, { ax: 1, root: 0 }); }
  W.light(BANDX, g(BANDX) + BS.h * 0.62, zB + 1.5, [1, 0.72, 0.42], 0.55, 6, 0.05);
  // sky lanterns rising over the plaza (behind the stalls and the people)
  const SLM = W.layer(-4.4, { cap: 110, dynamic: true, page: P3 });
  // ---- stalls on the street's far side
  // children running past with sparklers and pinwheels (behind the walking lane)
  const KR = W.layer(-3.6, { cap: 6, dynamic: true, page: 2 }), SPK = new Pool(W, -3.55, 40, 'mote', 1), runners = [];
  for (const [fr, x, sp] of [[['cw8', 'cw9'], 22, 2.6], [['cw10', 'cw11'], 48, 2.2], [['cw8', 'cw9'], 92, 2.4]]) { const i = KR.put('shadow', x, g(x) + 0.02, 0.1, { w: 0.6, ay: 0.5, mode: 3, alpha: 0.4 }), j = KR.put(fr[0], x, g(x), H(W, fr[0]), { ax: 0.5, ay: 0, root: 0.02 }); runners.push({ sh: i, i: j, frames: fr, x, sp, odo: 0, wait: 0, spark: fr[0] === 'cw8' }); }
  const SL = W.layer(-3.1, { cap: 24 });
  const stalls = [[TAMX, 'st0', 2.5], [MUSX, 'st3', 2.55], [49.5, 'st1', 2.5], [58.5, 'st2', 2.45], [134.5, 'st2', 2.4, true], [115.5, 'st1', 2.5, true]];
  for (const [x, n, h, fl] of stalls) { SL.put(n, x, g(x) - 0.06, h, { contact: 0.9, gy: g(x) + 0.03, flip: !!fl, root: 0.02 }); W.light(x + (n === 'st0' ? 0.9 : n === 'st3' ? -0.9 : 0.8) * (fl ? -1 : 1), g(x) + 1.9, -2.6, [1, 0.7, 0.4], x > 100 ? 0.5 : 0.75, x > 100 ? 3.0 : 3.6, 0.08); }   /* the plaza's two stalls light the street less: Moss walked right under them in the finale and washed out to cream next to the sky lantern */
  // the house that stands out into the street, with the low balcony the balloon catches on
  const NH = W.layer(-2.6, { cap: 3 }), nhH = 6.2, nhW = nhH * asp('ha2');
  NH.put('ha2', HX, g(HX) - 0.06, nhH, { contact: 0.95, gy: g(HX) + 0.03, root: 0.015 });
  const RAIL = { x: HX + (0.73 - 0.5) * nhW, y: g(HX) + nhH * 0.555 };
  // a woman up on that balcony, waving down to the street; the balcony's own railing is drawn again in front of her
  const BW = W.layer(-2.62, { cap: 2, dynamic: true, page: 2 }), bwX = HX - 0.18 * nhW, bwY = g(HX) - 0.06 + nhH * 0.515;
  const bwA = BW.put('cst9', bwX, bwY, H(W, 'cst9') * 0.98, { ax: W.man.meta.cst9.foot, ay: 0, root: 0, bright: 0.92 }), bwB = BW.put('cst10', bwX, bwY, H(W, 'cst10') * 0.98, { ax: W.man.meta.cst10.foot, ay: 0, root: 0, alpha: 0, bright: 0.92 });
  { const im = W.imgs.ha2, iw = im.width, ih = im.height, u0 = 0.08, u1 = 0.92, v0 = 1 - 0.645, v1 = 1 - 0.5; W.def('ha2rail', iw * (u1 - u0) * 0.6, ih * (v1 - v0) * 0.6, (c, w, h) => c.drawImage(im, iw * u0, ih * v0, iw * (u1 - u0), ih * (v1 - v0), 0, 0, w, h));
    W.layer(-2.59, { cap: 1 }).put('ha2rail', HX + (u0 + u1 - 1) / 2 * nhW, g(HX) - 0.06 + nhH * 0.5, nhH * 0.145, { root: 0 }); }
  W.light(HX, g(HX) + nhH * 0.38, -2.2, [1, 0.72, 0.42], 0.8, 4, 0.06);
  await W.breathe();

  // ---- a pair of street lamps and a string for the pinata
  { const L = W.layer(-1.85, { cap: 30, dynamic: true }); for (const x of [PINX - 2.6, PINX + 2.6]) L.put('pz2', x, g(x) - 0.04, 3.6, { contact: 1.2, gy: g(x) + 0.03 }); stringBetween(L, PINX - 2.48, PINX + 2.48, g(PINX) + 2.8, 'dc1', { h: 0.38, sag: 0.35 }); }
  // ---- townsfolk (painted pose swaps), the moments' people
  const PL = W.layer(-1.75, { cap: 140, dynamic: true, page: 2 }), figs = [];
  const fig = (poses, x, o = {}, L = PL) => { const f = new Fig(W, L, poses, x, g(x) - 0.02, { lamp: lampNear(x), ...o }); figs.push(f); return f; };
  const P = (...names) => names.map((n) => [[n, 0]]);
  // the tamale grandmother in front of her stall, the music stall's vendor, the old guitarist on his stool
  const GM = fig(P('fa3', 'fa0', 'fa1', 'fa2'), TAMX + 1.35, { flip: false });
  const VEN = fig(P('fc9', 'fc10'), MUSX + 1.3, { flip: true });
  const OLD = fig(P('fa5', 'fa7', 'fa8'), OLDX, { flip: true });
  // the birthday party: the pinata hangs from a string between two posts; the smallest girl, the two older kids
  const KIDS = fig([[['py13', -0.32], ['py14', 0.32]], [['py15', -0.3], ['py16', 0.3]]], PINX + 1.9);
  const SMALL = fig(P('py10', 'py11', 'py12'), PINX - 0.55);
  // the balloon boy, the garland girl
  const BOY = fig(P('kd0', 'kd1', 'kd2'), BOYX, { flip: false });
  const GIRL = fig(P('kd4', 'kd5', 'kd6'), GIRLX, { flip: false });
  // the plaza: dancing couples, clapping children, the old lady with her fan, a father with his boy on his shoulders, two friends
  const C1 = fig(P('fb0', 'fb1'), BANDX - 8.5), C2 = fig(P('fb2', 'fb3'), BANDX + 7.8, { flip: true });
  const CK = fig([[['fb4', -0.3], ['fb5', 0.3]], [['fb6', -0.3], ['fb7', 0.3]]], BANDX - 4.6);
  const FAN = fig(P('fb8', 'fb9'), BANDX + 12.6, { flip: true });
  const DAD = fig(P('fc4', 'fc5'), FOUNTX - 3.2);
  for (const [n, x, fl] of [['cst5', 27.2], ['cst8', 35.6, 1], ['cst0', 43.4], ['cst6', 51.4, 1], ['cst7', 68.4], ['cst3', 80.2, 1], ['cst8', 91.8], ['cst6', 113.2, 1], ['cst7', 137.2, 1]]) fig(P(n), x, { flip: !!fl });
  const PAIR = (() => { const m6 = W.man.meta.fc6, m7 = W.man.meta.fc7, k = H(W, 'fc6') / m6.oh, dx = ((m7.x0 + m7.ow * m7.foot) - (m6.x0 + m6.ow * m6.foot)) * k; return fig([[['fc6', -dx / 2], ['fc7', dx / 2]], [['fc8', 0]]], 25.5); })();
  // the finale's lantern holders (they hold paper lanterns until the sky lanterns go up)
  const HOLD = [fig(P('fc0', 'fc1'), FINX - 5.5), fig(P('fc2', 'fc3'), FINX + 5.2), fig(P('fc0', 'fc1'), FINX + 11.5, { flip: true }), fig(P('fc2', 'fc3'), FINX - 17.5, { flip: true })];
  const PIN = { x: PINX + 0.15, y: g(PINX) + 2.68, st: 0, t: 0, hits: 0 };
  const PNL = W.layer(-1.7, { cap: 4, dynamic: true, page: 2 }), pinH = 1.25;
  PIN.i = PNL.put('py0', PIN.x, PIN.y, pinH, { ax: 0.5, ay: 1, root: 0 }); PIN.j = PNL.put('py1', PIN.x, PIN.y - pinH * 0.18, pinH * 0.82 * 0.98, { ax: 0.5, ay: 1, root: 0, alpha: 0 });
  PIN.sw = hung(W, PNL, PIN.i, { k: 7, c: 0.6, wind: 0.03 }); PIN.sw2 = hung(W, PNL, PIN.j, { k: 7, c: 0.6, wind: 0.03 });
  // the stick lies flat on the street (the painting leans 32 degrees, so it is turned a little past a right angle), on its own soft shadow
  const STICK = { sh: PNL.put('shadow', PINX - 1.55, g(PINX - 1.55) + 0.025, 0.08, { w: 1.15, ay: 0.5, mode: 3, alpha: 0.42, root: 0 }), i: PNL.put('py3', PINX - 1.55, g(PINX - 1.55) + 0.07, 0.95, { ax: 0.5, ay: 0.5, rot: 2.02, root: 0 }), on: 1 };
  const BAL = W.layer(-1.3, { cap: 4, dynamic: true, page: 2 });
  const balStr = BAL.put('blStr', 0, -99, 1, { ax: 0.5, ay: 0, alpha: 0, root: 0, bright: 1.5 }), balHead = BAL.put('blHead', 0, -99, 0.42, { ax: 0.5, ay: 0, alpha: 0, root: 0 });
  // sky lanterns rising from the people in the plaza
  const SLN = W.layer(-1.2, { cap: 76, dynamic: true, page: P3 });
  await W.breathe();

  // ---- the town dog, asleep by a doorway
  // (both set back from the walking line: at z -0.55 the sleeping dog lay right on the camper's line and its head showed between his boots)
  W.layer(-1.18, { cap: 1 }).put('kt7', DOGX - 0.9, g(DOGX - 0.9) - 0.05, 0.55, { root: 0.2 });   // a tuft by the wall where it sleeps
  const TDL = W.layer(-1.15, { cap: 12, dynamic: true, page: 2 });
  const TD = { x: DOGX, st: 'sleep', t: 0, odo: 0, face: 1, v: 0, still: 0, i: {} };
  TD.sh = TDL.put('shadow', DOGX, g(DOGX) + 0.02, 0.12, { w: 0.85, ay: 0.5, mode: 3, alpha: 0.5 });
  for (const n of ['dg0', 'dg2', 'dg3', 'dg4', 'dg5', 'dg6', 'dg7', 'dg8']) TD.i[n] = TDL.put(n, DOGX, g(DOGX), H(W, n), { ax: W.man.meta[n].foot, ay: 0, alpha: n === 'dg0' ? 1 : 0, root: 0.02 });
  TD.cur = 'dg0';
  const tdPose = (n) => { if (TD.cur === n) return; TDL.s.look(TD.i[TD.cur], 0); TDL.s.look(TD.i[n], 1); TD.cur = n; };

  // ================================================================ the camper and Moss
  W.actors();
  W.puffs(['dust', 'mote'], 70);
  // things in hand: the tambourine, the balloon, the guitar string, the sky lantern, the stick; the balloon's head and string
  const HAND = W.layer(0.12, { cap: 12, dynamic: true, page: 2 });
  const tamb = HAND.put('bd8', 0, -99, 0.3, { ax: 0.5, ay: 0.5, alpha: 0, root: 0 });
  const coil = HAND.put('fa9', 0, -99, 0.16, { ax: 0.5, ay: 0.5, alpha: 0, root: 0 });
  const stickH = HAND.put('py3', 0, -99, 0.95, { ax: 0.5, ay: 0.12, alpha: 0, root: 0 });
  const tamale = HAND.put('fa4', 0, -99, 0.16, { ax: 0.5, ay: 0.5, alpha: 0, root: 0 });
  // the balloon again, in front of the camper: in his hand its string ran up behind his body and head and seemed to end on his beanie
  const balStrF = HAND.put('blStr', 0, -99, 1, { ax: 0.5, ay: 0, alpha: 0, root: 0, bright: 1.5 }), balHeadF = HAND.put('blHead', 0, -99, 0.42, { ax: 0.5, ay: 0, alpha: 0, root: 0 });
  const HANDG = W.layer(0.14, { cap: 6, dynamic: true, page: P3 });
  const tGlow = HANDG.put('glowA3', 0, -99, 0.9, { ax: 0.5, ay: 0.5, mode: 1, alpha: 0 });
  const MY = { i: HANDG.put('lp9', 0, -99, 0.62, { ax: 0.5, ay: 0, alpha: 0, root: 0 }), j: HANDG.put('lp4', 0, -99, 0.62, { ax: 0.5, ay: 0, alpha: 0, mode: 3, bright: 1.2, root: 0 }), g: HANDG.put('glowA3', 0, -99, 1.5, { ax: 0.5, ay: 0.5, mode: 1, alpha: 0 }) };
  // the garland when the painted puppets are shown (the 3D Moss wears a real one, see below)
  const GAR2 = W.layer(0.13, { cap: 1, dynamic: true, page: 2 }); W.art('kd7', 120, { page: 2 }); const gar2 = GAR2.put('kd7', 0, -99, 0.22, { ax: 0.5, ay: 0.5, alpha: 0, root: 0 });
  const handAt = (S) => { const c = W.camper, hd = c.hand || [0.32, 1.0]; return [S.px + hd[0] * S.facing, S.py + hd[1]]; };

  // ---- near the lens: pots and agaves along the near side, strings overhead, the street's near edge, soft foreground
  { const NL = W.layer(2.2, { cap: 60 });   // the nearer the path, the lower (cap): a tall pot just in front of the walkers covered them, and thinned to a ghost over them
  // (cap: low enough that its top stays under the walkers' feet on screen from every camera along the street, camera height / distance >= 0.165:
  // at 0.5 m and more the geraniums hid his boots and he seemed to stand in the pot)
    strew(W, NL, 22, -10, LEN + 10, 2.4, 4.0, (R2, x, z) => { if (abs(x - BANDX) < 3) return null; const k = R2(), cap = 0.165 * z - 0.03, q = k < 0.3 ? { n: 'pz3', h: 0.9 + R2() * 0.3 } : k < 0.5 ? { n: 'pz4', h: 0.8 + R2() * 0.3 } : k < 0.7 ? { n: 'kt4', h: 0.6 + R2() * 0.3 } : k < 0.85 ? { n: 'kt8', h: 0.4 + R2() * 0.2 } : { n: 'pz5', h: 0.55 }; q.h = Math.min(q.h, cap); return q; }, (x) => g(x), { shadow: 0.55, dir: -1, len: 1.6,
      avoid: [[DOGX - 1.5, DOGX + 2.5], [TAMX + 0.5, TAMX + 4], [BOYX - 1, BOYX + 1.5], [GIRLX - 0.8, GIRLX + 2.2], [PINX - 3, PINX + 3], [BANDX - 3, BANDX + 4], [FINX - 2, FINX + 2]] }); }   // never a pot between the lens and Moss in a moment
  const OVH = W.layer(3.2, { cap: 320, dynamic: true });
  { const segs = [];   // only over the close street (where the camera draws back, in the plaza, the finale and the road out, they hung in the open sky with nothing holding them)
    for (let x = -8; x < LEN + 8; x += rnd(6, 9)) { if (x < 10 || x > PLZ0 - 24) continue; const w = Math.min(rnd(6, 8.5), PLZ0 - 16 - x); rnd(6.1, 6.7); segs.push([x, w, ['dc0', 'dc2', 'dc6', 'dc3', 'dc1'][(R() * 5) | 0]]); }
    // end to end, each tied to the next at the same height, so on a tall phone screen no string ends in mid-air between two others
    while (segs.length && segs[0][0] < OVH0) segs.shift();
    segs.forEach(([x, w, n], k) => { const x1 = k + 1 < segs.length ? segs[k + 1][0] : x + w, y = g((x + x1) / 2) + 6.4; stringBetween(OVH, x, x1, y, n, { h: 0.62, sag: 0.8, mode: 0, glow: false }); });
    /* the first and the last string climb away out of the top of the frame, tied up high on the near side: on a tall phone screen their ends hung in the open sky */
    if (segs.length) { const x1 = segs[0][0], y1 = g((x1 + (segs[1] ? segs[1][0] : x1 + segs[0][1])) / 2) + 6.4, nA = /dc[36]/.test(segs[0][2]) ? 'dc0' : segs[0][2]; stringBetween(OVH, x1 - OVHL[0], x1, y1 + OVHL[1], nA, { h: 0.62, sag: 0.35, mode: 0, glow: false, y1 });
      const [xl, wl, nl] = segs[segs.length - 1], x2 = xl + wl, y2 = g((xl + x2) / 2) + 6.4, nB = /dc[36]/.test(nl) ? 'dc2' : nl; stringBetween(OVH, x2, x2 + OVHL[0], y2, nB, { h: 0.62, sag: 0.35, mode: 0, glow: false, y1: y2 + OVHL[1] }); W.ovhA = [[x1 - OVHL[0], y1 + OVHL[1]], [x2 + OVHL[0], y2 + OVHL[1]]]; } }
  for (let i = 0; i < OVH.s.n; i++) { const a = OVH.s.aLook; if (a[i * 4 + 3] === 0) a[i * 4 + 1] = 0.75; } OVH.s.at[4].needsUpdate = true;   // the near strings are in the lamplight's shadow
  W.groundRidge({ z: 3.3, fn: g, step: 0.25, top: v3('#c89a6c'), bot: v3('#6a4a3c'), gradH: 0.01, gtex: W.tex.ground, ptex: W.tex.path, gtexS: 0.26, gdark: 0.55, grain: 0.05, ns: 0.1, path: 0, crestAO: 0, edge: 0.05, slopeK: 0 });   // the street runs on toward the lens, textured where it really lies, so it never ends in a band
  { const FC = W.layer(7.2, { cap: 40, bright: 0.42, page: 3 }); let k = 0;   // the backs of the crowd close to the lens, low along the bottom of the frame
    for (let x = 12 + R() * 3; x < 146; x += rnd(5.5, 8.5)) { if (abs(x - BANDX) < 4) continue; const n = 'cf' + (k++ % 6) + 'f', h = rnd(1.6, 2.0) + 0.55; FC.put(n, x, g(x) - 1.5, h, { flip: R() < 0.5, root: 0.3 }); } }   // (the same heads and shoulders, but the bodies run on further down and melt away: in portrait the frame shows below them, where they ended in a ruled line)
  { const FG = W.layer(9, { cap: 60, bright: 0.45 }); let x = -6; while (x < LEN + 6) { if (!(abs(x - BANDX) < 5) && !(x > FINX - 4 && x < FINX + 4)) { const n = ['kt4f', 'kt5f', 'pz3f', 'kt2f', 'kt7f'][(R() * 5) | 0], h = rnd(1.4, 2.4); FG.put(n, x, g(x) - 1.1, h, { flip: R() < 0.5, sway: 0.03, root: 0.1 }); } x += rnd(5, 12); } }
  W.light(10.2, g(10.2) + 2.7, -9, [1, 0.7, 0.38], 0.9, 4, 0.1); W.light(EDGEX + 1, g(EDGEX + 1) + 2.7, -9, [1, 0.7, 0.38], 0.9, 4, 0.1);
  // ---- the air: lantern bokeh, moths round the lamps, marigold petals and confetti drifting down
  bokeh(W, [1, 0.72, 0.4], 26, 0.11);
  W.particles({ n: 60, kind: 1, box: [46, 7, 14], y0: 2.6, z0: -6, vel: [0.05, 0.02], wob: [0.4, 0.3, 0.4], size: [0.04, 0.09], col: [1, 0.8, 0.5], alpha: 0.4, tw: 1.4, twAmt: 0.7 });
  W.particles({ n: 26, kind: 6, bits: ['bt0', 'bt2', 'bt8', 'bt13'], box: [44, 8, 8], y0: 0.2, z0: -3, vel: [0.25, -0.3], wob: [0.6, 0.3, 0.9], size: [0.05, 0.09], lit: 0.6 });
  W.particles({ n: 8, kind: 7, bits: ['bt22', 'bt23', 'bt24', 'bt22'], box: [40, 2.4, 6], y0: 3.4, z0: -5, vel: [0.08, 0], wob: [1.4, 0.7, 1.4], size: [0.06, 0.09], lit: 0.5 });
  const CONF = new Pool(W, 0.4, 80, 'bt8', 0, P3);
  const SPARK = new Pool(W, 0.3, 40, 'mote', 1);
  await W.breathe();

  // ================================================================ sounds, lines, hints
  const SND = fiestaSound();
  let S0 = null;
  const say = (t, d = 8) => { const el = document.getElementById('story'); el.textContent = t; el.style.opacity = 1; if (S0) { S0.storyT = Math.max(8, d); S0.storyX = S0.px; } audio.chime(); };
  const hintEl = () => document.getElementById('hint'), coarse = matchMedia('(pointer: coarse)').matches;
  let hintT = 0; const hint = (t, d) => { const el = hintEl(); el.textContent = t; el.style.opacity = 0.85; hintT = d; };
  const timers = []; const later = (t, f) => timers.push({ t, f });

  // ================================================================ the band's beat: the music's own clock, or our own if it is silent
  const UNIT = 60 / 116, CLK = { src: null };
  const beatNow = () => {
    try {
      const ctx = audio.context;
      if (audio.ready && ctx && ctx.state === 'running') { const tr = audio.debug().track; if (tr && tr.def && tr.def.name === 'Night of Lanterns') { const lat = (ctx.outputLatency || 0) + (ctx.baseLatency || 0); CLK.src = tr; return tr.bar * tr.def.bu + (ctx.currentTime - lat - tr.barTime) / tr.def.unit; } }
    } catch (e) { /* no clock */ }
    CLK.src = null; return W.T / UNIT;
  };

  // ================================================================ moments
  const D = { mode: null, t: 0 };   // Moss, when a moment takes him
  const mv = (d, tx, dt, sp) => { const dx = tx - d.x, ad = abs(dx); const v = ad > 0.04 ? Math.min(sp, Math.sqrt(2 * 3 * ad) + 0.2) : 0; d.speed=(window.__nexoraSpeedMul?__nexoraSpeedMul(lerp(d.speed, v, ease(dt, 8))):(lerp(d.speed, v, ease(dt, 8)))); if (ad > 0.03) { d.facing = Math.sign(dx); d.x += Math.sign(dx) * Math.min(ad, d.speed * dt); } d.animSpeed=(window.__nexoraSpeedMul?__nexoraSpeedMul(d.speed):(d.speed)); return ad < 0.06; };
  const free = () => D.mode === null;
  // a fresh press of left or right: the walker wants to get on, so whatever holds them lets go (the moment itself plays out or is
  // offered again); PRESS.held: how long a direction has been held
  const PRESS = { v: 0, l: false, r: false, held: 0 };
  W.ticks.push((S, dt) => { const i = S.input, r = i.r && !PRESS.r, l = i.l && !PRESS.l; PRESS.r = !!i.r; PRESS.l = !!i.l; PRESS.v = S.state === 'play' ? (r ? 1 : l ? -1 : 0) : 0; PRESS.held = i.r || i.l ? PRESS.held + dt : 0; });
  const letGo = (S) => { S.busy = 0; S.reachT = Math.min(S.reachT || 0, 0.15); S.kneelT = 0; S.auto = 0; };
  // ---- things in Moss's mouth: the dog's own carry slot, kept on by hand (main.js only feeds it while playing as Moss)
  const texOf = (n) => { const t = new THREE.Texture(W.imgs[n]); t.needsUpdate = true; t.premultiplyAlpha = true; t.colorSpace = THREE.NoColorSpace; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; W.keep({ dispose: () => t.dispose() }); return t; };
  const tamTex = texOf('fa4'), garTex = texOf('kd7');
  const CAR = { m: null, own: null, dog: null };
  const mossDrop = () => { const d = CAR.dog; if (d && CAR.m) { d.inner.remove(CAR.m); if (d.carryM === CAR.m) d.carryM = null; for (const o of CAR.own || []) o.dispose(); } CAR.m = null; CAR.own = null; };
  const mossHold = (c) => { const dog = W.dog; mossDrop(); if (!dog.setCarry) return false; dog.setCarry(c); CAR.m = dog.carryM; CAR.own = dog._carryOwn; CAR.dog = dog; dog._carry = null; dog._carryOwn = null; return true; };
  // ---- the garland: a painted ring kept at Moss's neck after every pose
  const GAR = { on: false, m: null, own: null, dog: null };
  const vN = new THREE.Vector3(), vH = new THREE.Vector3();
  const garlandOn = () => {
    const dog = W.dog; GAR.on = true; if (!dog.setCarry || !dog.rig) return;
    const keep = CAR.m ? { m: CAR.m, own: CAR.own } : null; if (keep) { CAR.m = null; }
    if (dog.carryM && dog.carryM !== (keep && keep.m)) { dog.inner.remove(dog.carryM); dog.carryM = null; }
    dog.carryM = null; dog.setCarry({ tex: garTex, h: 0.3, ox: 0, oy: 0 }); GAR.m = dog.carryM; GAR.own = dog._carryOwn; dog.carryM = null; dog._carry = null; dog._carryOwn = null; GAR.dog = dog;
    GAR.m.renderOrder = 6;
    const p0 = dog.pose; dog.pose = function () { p0.call(this); if (GAR.m && this.rig) { const R2 = this.rig; R2.pos('neck', vN); R2.pos('head', vH); const a = Math.atan2(vH.y - vN.y, vH.x - vN.x);
      GAR.m.position.set(vN.x + 0.03 + 0.05 * cos(a - 1.6), vN.y - 0.05 + 0.05 * sin(a - 1.6), 0.16); GAR.m.rotation.set(0, 0, a - 0.95); GAR.m.scale.set(0.95, 1, 1); } };
  };

  // ---------------- the town dog: Moss wakes it; it follows them through the town and stays at its edge
  W.ticks.push((S, dt) => {
    if (TD.st === 'sleep') { if (free() && abs(S.px - DOGX) < 5.5 && S.px < DOGX + 3 && abs(S.dog.x - DOGX) < 8) { TD.st = 'meet'; TD.t = 0; D.mode = 'friend'; D.t = 0; D.at = 0; notice(S, DOGX, 3, 0); } }
    else if (TD.st === 'meet') { TD.t += dt; const u = D.at ? D.t - D.at : -1; tdPose(u < 0.9 ? 'dg0' : u < 2.2 ? 'dg2' : u < 3.3 ? 'dg3' : 'dg4'); if (D.mode !== 'friend' && TD.t > 2) { TD.st = 'follow'; TD.still = 0; } }
    else if (TD.st === 'follow' || TD.st === 'home') {
      const home = TD.st === 'home' || S.px > EDGEX - 1;
      if (home && TD.st !== 'home') { TD.st = 'home'; TD.homeX = Math.min(EDGEX - 1.5, TD.x); }
      let tx = home ? TD.homeX : S.px - 1.5 * S.facing;
      if (RH.st >= 2 && RH.st < 4) tx = RH.px + 2.6;
      tx = clamp(tx, 4, LEN - 4);
      const dx = tx - TD.x, ad = abs(dx), want = ad > 0.5 ? Math.min(2.6, 0.6 + ad * 0.9) : ad > 0.06 && TD.v > 0.2 ? 0.5 : 0;
      TD.v = lerp(TD.v, want, ease(dt, 4)); if (TD.v > 0.05) { TD.face = Math.sign(dx) || TD.face; TD.x += TD.face * Math.min(ad, TD.v * dt); TD.odo += TD.v * dt; }
      if (TD.v > 0.25) { TD.still = 0; tdPose('dg' + (5 + (Math.floor(TD.odo / 0.2) % 4))); }
      else { TD.still += dt; tdPose(TD.still > 1.4 ? 'dg3' : 'dg4'); if (TD.still > 1.4 && abs(S.dog.x - TD.x) > 0.3) TD.face = Math.sign(S.dog.x - TD.x); }
    }
    const fl = TD.face < 0, y = g(TD.x) - 0.01;
    for (const n in TD.i) { const m = W.man.meta[n]; TDL.s.move(TD.i[n], TD.x, y); TDL.s.frame(TD.i[n], W.F(n), fl); const s = TDL.s, k = TD.i[n]; s.aSize[k * 4 + 2] = fl ? 1 - m.foot : m.foot; }
    TDL.s.at[1].needsUpdate = true; TDL.s.move(TD.sh, TD.x, g(TD.x) + 0.02);
  });

  // ---------------- the tamale: she offers, fumbles, Moss catches it; she laughs and gives him another
  const TM = { st: 0, t: 0 };
  const GMH = (k, u, v) => { const n = ['fa3', 'fa0', 'fa1', 'fa2'][k], h = H(W, n), w = h * asp(n), m = W.man.meta[n]; return [GM.x + (u - m.foot) * w, GM.y + v * h]; };
  W.ticks.push((S, dt) => {
    if (TM.st === 0 && free() && abs(S.px - GM.x) < 4.2 && abs(S.dog.x - GM.x) < 7) { TM.st = 1; TM.t = 0; GM.set(1); D.mode = 'tamale'; D.t = 0; notice(S, GM.x, 3, 0); }
    if (TM.st === 0 || TM.st >= 9) return;
    TM.t += dt; const t = TM.t, st0 = TM.st;
    if (TM.st === 1 && t > 2.2 && D.at) { TM.st = 2; TM.t = 0; GM.set(2); SND.pop(); TM.p0 = GMH(1, 0.88, 0.66); HAND.s.look(tamale, 1); }
    else if (TM.st === 2) {   // it flips out of her hands; Moss goes up for it
      const d = S.dog, m = W.dog.mouth || [0.3, 0.45], mx = d.x + m[0] * d.facing, my = d.y + m[1], u = clamp(t / 0.85, 0, 1);
      const x = lerp(TM.p0[0], mx, u), y = lerp(TM.p0[1], my, u) + 0.55 * sin(Math.PI * u);
      HAND.s.move(tamale, x, y, -0.3); HAND.s.rot(tamale, u * 7);
      if (t > 0.4 && !TM.jump) { TM.jump = true; S.dogJump = true; }
      if (u >= 1) { TM.st = 3; TM.t = 0; HAND.s.look(tamale, 0); if (!mossHold({ tex: tamTex, h: 0.14, ox: -0.02, oy: 0, rot: 0.2 })) TM.carry2d = true; SND.lick(); notice(S, d.x, 2.5, 0); }
    }
    else if (TM.st === 3 && t > 0.7) { TM.st = 4; TM.t = 0; GM.set(3); }   // she laughs, and bends with another
    else if (TM.st === 4 && t > 1.6) { TM.st = 5; TM.t = 0; mossDrop(); TM.carry2d = false; SND.lick(); S.dogPlayT = 0; }   // gone in one gulp
    else if (TM.st === 5 && t > 0.9) { TM.st = 6; TM.t = 0; }   // to her hand for the second
    else if (TM.st === 6 && D.at2) { TM.st = 7; TM.t = 0; mossHold({ tex: tamTex, h: 0.14, ox: -0.02, oy: 0, rot: 0.2 }); TM.carry2d = !W.dog.setCarry; }
    else if (TM.st === 7 && t > 0.7) { TM.st = 8; TM.t = 0; GM.set(0); }
    else if (TM.st === 8 && t > 3.5) { TM.st = 9; mossDrop(); TM.carry2d = false; }
    if (TM.carry2d) { const d = S.dog; HAND.s.look(tamale, 1); HAND.s.move(tamale, d.x + 0.4 * d.facing, d.y + 0.42, 0.2); } else if (TM.st !== 2) HAND.s.look(tamale, 0);
  });

  // ---------------- the balloon: it slips, snags on the balcony; fetch it, give it back
  // (the boy stands right under that balcony, so the camper who pulls it down is already beside him: walking on, nobody carried his balloon off through the festival)
  const BLN = { st: 0, t: 0, x: 0, y: 0, len: 0.95 };
  const boyHand = (k) => { const n = ['kd0', 'kd1', 'kd2'][k], h = H(W, n), w = h * asp(n), m = W.man.meta[n]; return [BOY.x + (0.775 - m.foot) * w, BOY.y + 0.47 * h]; };
  const headH = H(W, 'kd3') * 0.36, strH0 = H(W, 'kd3') * 0.64;
  const drawBalloon = (ex, ey, len, tilt, T, F) => {   // string end (ex, ey), string length, lean; F: in the camper's hand (drawn in front of him)
    const sw = sin(T * 1.3) * 0.06 + tilt, hx = ex + sin(sw) * len, hy = ey + cos(sw) * len, s = F ? HAND.s : BAL.s, a = F ? balStrF : balStr, b = F ? balHeadF : balHead;
    s.move(a, ex, ey); s.size(a, strH0 * asp('blStr') * 0.9, len); s.rot(a, -sw);
    s.move(b, hx, hy - 0.02); s.rot(b, -sw * 0.6); s.look(a, 1); s.look(b, 1);
    if (F) { BAL.s.look(balStr, 0); BAL.s.look(balHead, 0); } else { HAND.s.look(balStrF, 0); HAND.s.look(balHeadF, 0); }
  };
  W.interact({ x: RAIL.x - 0.3, r: 1.5, hint: 'pull the balloon down', when: () => BLN.st === 2, onAct: (S) => { touch(S, RAIL.x, { busy: 1.2, reach: 1.1, alert: 1 }); BLN.st = 3; BLN.t = 0; } });
  W.interact({ x: () => BOY.x + 0.5, r: 2.1, hint: 'give the balloon back', when: () => BLN.st === 4, onAct: (S) => { touch(S, BOY.x + 0.2, { busy: 1.3, reach: 1.2, alert: 0 }); BLN.st = 5; BLN.t = 0; } });
  W.ticks.push((S, dt, T) => {
    if (BLN.st === 0) { if (S.px > BOY.x - 4.2) { BLN.st = 1; BLN.t = 0; BOY.snap(1); [BLN.x, BLN.y] = boyHand(0); notice(S, BOY.x + 1, 3, 2); } return; }
    BLN.t += dt;
    if (BLN.st === 1) {   // it rises, drifts right on the evening air and catches on the balcony rail
      const u = clamp(BLN.t / 3.6, 0, 1), e = sm(u), [x0, y0] = boyHand(0);
      const ex = lerp(x0, RAIL.x, e) + 0.35 * sin(u * 7) * (1 - u), ey = lerp(y0, RAIL.y - 0.18, e) + 1.2 * sin(Math.PI * Math.min(1, u * 1.15)) * (1 - u * 0.6);
      drawBalloon(ex, ey, 0.95, 0.15 * sin(T * 2), T); if (u >= 1) { BLN.st = 2; BLN.t = 0; S.dogBark = true; }
      if (u > 0.3 && !BLN.said) { BLN.said = true; notice(S, RAIL.x, 3, 2); }
    } else if (BLN.st === 2) {   // snagged: the head above the rail, the long tail of its string hanging down where a hand can reach it
      const ey = g(RAIL.x) + 1.42, len = RAIL.y + 0.55 - ey; drawBalloon(RAIL.x + 0.06 * sin(T * 0.9), ey, len, 0.04 * sin(T * 1.7), T);
    } else if (BLN.st === 3 || BLN.st === 4) {   // in hand: it bobs over the camper's shoulder
      const [hx, hy] = handAt(S), k = clamp(BLN.t / 0.8, 0, 1), y0 = g(RAIL.x) + 1.42;
      BLN.len = lerp(RAIL.y + 0.55 - y0, 1.35, sm(k)); drawBalloon(lerp(RAIL.x, hx, sm(k)), lerp(y0, hy - 0.11, sm(k)), BLN.len, (0.3 - 0.2 * clamp(abs(S.vel), 0, 1)) * S.facing + 0.05 * sin(T * 1.4), T, true);   /* leans a little ahead of him, off his head */
      if (BLN.st === 3 && BLN.t > 0.8) BLN.st = 4;
      /* walking on with it, the camper remembers whose it is: the boy calls, he turns, steps back and hands it down (the beat always closes) */
      if (BLN.st === 4 && !BLN.back && S.px > BOY.x + 2.5 && !(S.busy > 0)) { BLN.back = 1; BLN.bt = 0; BOY.snap(1); notice(S, BOY.x, 3, 2); }
      if (BLN.st === 4 && BLN.back === 1) { BLN.bt += dt; const tx = BOY.x + 1.15;
        if (PRESS.v) { S.auto = 0; BLN.back = 2; BLN.st = 5; BLN.t = 0; }   /* in a hurry: the camper just lets it go and it floats back down to him */
        else if (abs(S.px - tx) > 0.1 && BLN.bt < 3) S.auto = Math.sign(tx - S.px);
        else { S.auto = 0; S.vel = 0; BLN.back = 2; touch(S, BOY.x + 0.2, { busy: 1.3, reach: 1.2, alert: 0 }); BLN.st = 5; BLN.t = 0; } }
    } else if (BLN.st === 5) {   // to the boy's hand; he beams
      const [hx, hy] = handAt(S), [bx2, by2] = boyHand(2), u = clamp(BLN.t / 0.7, 0, 1);
      drawBalloon(lerp(hx, bx2, sm(u)), lerp(hy - 0.11, by2, sm(u)), lerp(1.35, 0.95, u), 0, T, true);
      if (u >= 1) { BLN.st = 6; BOY.snap(2); BAL.s.look(balStr, 0); BAL.s.look(balHead, 0); HAND.s.look(balStrF, 0); HAND.s.look(balHeadF, 0); S.dogPlayT = 1.4; notice(S, BOY.x, 2.5, 0); SPARK.emit(bx2, by2 + 0.6, { n: 8, spread: 0.4, up: 0.6, vs: 0.6, grav: 0.1, size: 0.05, life: 1.4, alpha: 0.8, drag: 1.4 }); }
    }
  });

  // ---------------- the garland: the girl crowns Moss
  const GL = { st: 0, t: 0 };
  W.interact({ x: GIRLX + 0.4, r: 1.9, hint: 'let Moss say hello', when: () => GL.st === 0 && free(), onAct: (S) => { GL.st = 1; GL.t = 0; D.mode = 'garland'; D.t = 0; D.at = 0; notice(S, GIRLX, 3, 0); } });
  W.ticks.push((S, dt) => {
    if (GL.st === 1 && !GL.placed) {   // the camper steps round to her other side, so the crowning is not hidden behind his back
      GL.w = (GL.w || 0) + dt; const tx = GIRLX + 2.05;
      if (PRESS.v) { S.auto = 0; GL.placed = true; }   // walking on: Moss stays for his crown and catches up
      else if (abs(S.px - tx) > 0.08 && GL.w < 4) { S.auto = Math.sign(tx - S.px); if (abs(S.px - tx) < 0.15) S.px = tx; }
      else { S.auto = 0; S.vel = 0; S.facing = -1; S.lookX = GIRLX + 0.4; S.lookT = 4; GL.placed = true; }
    }
    if (GL.st === 1 && D.at) { GL.t += dt; if (GL.t > 0.3) GIRL.set(1); if (GL.t > 1.5 && !GL.on) { GL.on = true; garlandOn(); SPARK.emit(S.dog.x, S.dog.y + 0.5, { n: 8, spread: 0.4, up: 0.5, vs: 0.6, grav: 0.1, size: 0.05, life: 1.2, alpha: 0.7 }); } if (GL.t > 2.2) { GIRL.set(2); GL.st = 2; } }
    // Moss wears it from then on (if the puppets are swapped mid-walk, it moves over to the new dog)
    if (GAR.on && W.is3D && W.dog.setCarry && GAR.dog !== W.dog) { if (GAR.dog && GAR.m) { GAR.dog.inner.remove(GAR.m); for (const o of GAR.own || []) o.dispose(); } GAR.m = null; garlandOn(); }
    if (GAR.on && !W.is3D) { const d = S.dog, f = d.facing; GAR2.s.move(gar2, d.x + 0.3 * f, d.y + 0.46, 0.3); GAR2.s.rot(gar2, -0.6 * f); GAR2.s.frame(gar2, W.F('kd7'), f < 0); GAR2.s.look(gar2, 1); } else GAR2.s.look(gar2, 0);
    if (GAR.on && CAR.dog && CAR.dog !== W.dog) mossDrop();
  });

  // ---------------- the pinata: hand the stick to the smallest
  PIN.it = W.interact({ x: PINX - 1.6, r: 2.0, hint: 'give the smallest the stick', when: () => PIN.st === 0, onAct: (S) => { PIN.st = 0.5; PIN.t = 0; } });
  // he stays put for the two beats he starts: while she swings at the pinata (walking on, he and Moss stacked onto her), and while the sky
  // lantern lit for him on the way past is lit and let go (it went up behind his back)
  W.speedK = () => ((PIN.st >= 1 && PIN.st < 3 && !PIN.burst && !PIN.free) || (FIN.auto && FIN.st === 1 && !FIN.free) ? 0 : 1);   // (a press of left or right lets go: PIN.free, FIN.free)
  W.ticks.push((S, dt, T) => {
    if (PIN.st === 0) { if (abs(S.px - PINX) < 7) KIDS.set((T * 1.2 | 0) % 2); return; }
    PIN.t += dt; const t = PIN.t;
    if (PIN.st === 0.5) {   // a step to stand beside her, where the stick lies
      const tx = PINX - 2.05;
      if (PRESS.v) { PIN.st = 0; S.auto = 0; PIN.it.used = false; return; }   // changed their mind on the way: offered again
      if (abs(S.px - tx) > 0.08 && PIN.t < 4) { S.auto = Math.sign(tx - S.px); if (abs(S.px - tx) < 0.15) S.px = tx; }
      else { S.auto = 0; S.vel = 0; S.facing = 1; PIN.st = 1; PIN.t = 0; touch(S, PINX - 1.55, { busy: 1.0, reach: 0.8, kneel: 0.8, alert: 0 }); }
    } else if (PIN.st === 1) {   // picked up off the ground, handed down to her
      if (PRESS.v) { STICK.on = 0; PNL.s.look(STICK.i, 0); PNL.s.look(STICK.sh, 0); HAND.s.look(stickH, 0); SMALL.snap(1); PIN.st = 2; PIN.t = 0; PIN.free = true; letGo(S); return; }   // walking on: she has it at once and swings on her own
      const [hx, hy] = handAt(S);
      if (t > 0.5 && STICK.on) { STICK.on = 0; PNL.s.look(STICK.i, 0); PNL.s.look(STICK.sh, 0); HAND.s.look(stickH, 1); }
      if (!STICK.on) { const u = clamp((t - 1.0) / 0.6, 0, 1); HAND.s.move(stickH, lerp(hx, SMALL.x + 0.15, sm(u)), lerp(hy - 0.2, SMALL.y + 0.55, sm(u))); HAND.s.rot(stickH, lerp(-0.5, -0.2, u)); if (t > 1.0) touch(S, SMALL.x, { busy: 0.6, reach: 0.6 }); if (u >= 1) { HAND.s.look(stickH, 0); SMALL.snap(1); PIN.st = 2; PIN.t = 0; } }
    } else if (PIN.st === 2) {   // three big swings; the third one breaks it open
      if (PRESS.v && !PIN.free) { PIN.free = true; letGo(S); }
      const ph = t - 0.6; if (ph < 0) return;
      const k = Math.floor(ph / 0.95), u = (ph % 0.95) / 0.95;
      SMALL.set(u < 0.35 ? 2 : 1);
      if (u > 0.32 && PIN.hits <= k && k < 3) { PIN.hits = k + 1; PIN.sw.kick(1.1 + k * 0.4); PIN.sw2.kick(1.1); if (k < 2) { SND.thump(0.8 + k * 0.2); CONF.emit(PIN.x, PIN.y - 0.7, { name: 'bt' + (6 + k * 3), n: 4, spread: 0.4, up: 0.4, vs: 0.8, grav: -2.5, size: 0.06, life: 1.4, spin: 6, drag: 1.2 }); } }
      if (PIN.hits >= 3 && !PIN.burst) {
        PIN.burst = true; PNL.s.look(PIN.i, 0); PNL.s.look(PIN.j, 1); SND.burst(); S.dogPlayT = 2.4; S.dogJump = true; notice(S, PIN.x, 3, 2);
        for (let j = 0; j < 4; j++) CONF.emit(PIN.x + (R() - 0.5) * 0.4, PIN.y - 0.8, { name: ['bt16', 'bt17', 'bt19', 'bt20', 'bt21', 'bt18'][j], n: 4, spread: 0.6, up: 1.4, vs: 2.4, grav: -6, size: 0.09, life: 1.6, spin: 8, drag: 0.6 });
        for (let j = 0; j < 4; j++) CONF.emit(PIN.x, PIN.y - 0.6, { name: 'bt' + (6 + j * 2), n: 6, spread: 0.6, up: 1.0, vs: 2.2, grav: -1.4, size: 0.06, life: 2.4, spin: 9, drag: 1.4, wob: 0.4 });
        SND.claps(16, 1.8, 0.9); audio.sfx('fi_kids', { g: 0.5, pan: clamp((PIN.x - S.px) / 10, -0.6, 0.6), rev: 0.1 });
      }
      if (PIN.burst) { KIDS.set((T * 2.3 | 0) % 2); if (t > 4.6) { PIN.st = 3; SMALL.set(1); } }
    } else if (PIN.st === 3) KIDS.set((T * 1.5 | 0) % 2);
  });

  // ---------------- the old man's guitar: a string snaps; a new one from the music stall
  const GT = { st: 0, t: 0 };
  W.interact({ x: VEN.x - 0.6, r: 1.7, hint: 'ask for a guitar string', when: () => GT.st === 1, onAct: (S) => { GT.st = 2; GT.t = 0; touch(S, VEN.x - 0.2, { busy: 1.3, reach: 1.2, alert: 0 }); VEN.set(1); } });
  W.interact({ x: OLDX - 0.7, r: 1.7, hint: 'bring him the string', when: () => GT.st === 3, onAct: (S) => { GT.st = 4; GT.t = 0; touch(S, OLDX - 0.1, { busy: 1.2, reach: 1.1, alert: 0 }); } });
  W.ticks.push((S, dt, T) => {
    if (GT.st === 0) { if (S.px > OLDX - 9) { GT.st = 0.5; GT.t = 0; } return; }
    GT.t += dt;
    if (GT.st === 0.5) { OLD.set(0); if (GT.t > 1.4 && !GT.snap) { GT.snap = true; SND.twang(); OLD.set(1); GT.st = 1; notice(S, OLDX, 3, 2); } }
    if (GT.st === 2) { if (GT.t > 0.6) { HAND.s.look(coil, 1); const [hx, hy] = handAt(S); HAND.s.move(coil, hx, hy); } if (GT.t > 1.2) VEN.set(0); if (GT.t > 1.4) GT.st = 3; }
    if (GT.st === 3) { const [hx, hy] = handAt(S); HAND.s.move(coil, hx, hy); HAND.s.look(coil, 1); }
    if (GT.st === 4) { const [hx, hy] = handAt(S), u = clamp(GT.t / 0.7, 0, 1); HAND.s.move(coil, lerp(hx, OLDX + 0.1, u), lerp(hy, OLD.y + 0.75, u)); if (u >= 1) { HAND.s.look(coil, 0); OLD.set(2); GT.st = 5; GT.t = 0; } }
    if (GT.st === 5 && GT.t > 2.6) { OLD.set(0); GT.st = 6; GT.t = 0; SND.strum([293.7, 370, 440, 587.3, 740]); notice(S, OLDX, 2, 0); S.dogPlayT = 1.2; }
  });

  // ================================================================ the tambourine
  const RH = { st: 0, t: 0, px: BANDX + 0.35, start: 0, end: 0, hits: 0, hitB: new Set(), lastB: -1e9, stage: 0, pulse: 0, wave: 0, wave2: 0, shake: 0 };
  const STAGES = [3, 7, 11, 16, 21, 26], NBEATS = 40;
  W.onEsc = () => { if ((RH.st === 2 || RH.st === 3) && RH.t > 0.5) { RH.esc = true; return true; } return false; };   // Esc leaves the tambourine as ← → do
  RH.it = W.interact({ x: BANDX + 0.2, r: 2.4, hint: 'join the band', when: () => RH.st === 0 && free(), onAct: (S) => { RH.st = 1; RH.t = 0; band.kid.set(1); notice(S, bx(0.54), 2, 0); } });
  W.interact({ x: () => (S0 ? S0.px : 0), r: 99, once: false, again: 0, when: () => RH.st === 2 || RH.st === 3, onAct: (S) => {
    const b = beatNow(), k = Math.round(b), err = (b - k) * UNIT;
    S.reachT = 0.18; RH.shake = 1;
    if (RH.st === 3 && k >= RH.start && k < RH.end && abs(err) < 0.17 && !RH.hitB.has(k)) {
      RH.hitB.add(k); RH.hits++; SND.jingle(1); const [hx, hy] = handAt(S); SPARK.emit(hx, hy + 0.1, { n: 5, spread: 0.25, up: 0.6, vs: 0.8, grav: 0.2, size: 0.045, life: 0.9, alpha: 0.9, drag: 1.4 });
      RH.flash = 1;
    } else SND.jingle(0.45);
  } });
  W.bar = (S, nx) => (RH.st >= 2 && RH.st < 4 ? S.px : nx);
  const stageOf = (h) => { let s = 0; for (const k of STAGES) if (h >= k) s++; return s; };
  W.ticks.push((S, dt, T) => {
    const b = beatNow(), bi = Math.floor(b), frac = b - bi, newBeat = bi !== RH.lastB; RH.lastB = bi;
    // the band plays all evening: their poses follow the music
    if (newBeat) {
      band.gtr.set(bi % 2); band.vio.set(bi % 2); band.tpt.set(Math.floor(bi / 2) % 2);
      if (RH.st === 0) band.kid.set(abs(S.px - BANDX) < 7 ? 1 : 0); else if (RH.st >= 4) band.kid.set(0);
      RH.pulse = 1;
    }
    RH.pulse = Math.max(0, 1 - frac * 3.2);
    if (RH.st === 1) {   // a step to the foot of the bandstand's steps; the guitarist holds out the tambourine
      RH.t += dt; const tx = RH.px;
      if (PRESS.v) { RH.st = 0; S.auto = 0; RH.it.used = false; band.kid.set(0); }   // changed their mind on the way to the steps
      else if (abs(S.px - tx) > 0.08) { S.auto = Math.sign(tx - S.px); if (abs(S.px - tx) < 0.15) S.px = tx; }
      else { S.auto = 0; S.vel = 0; S.facing = 1; RH.st = 2; RH.t = 0; RH.clk = CLK.src; RH.start = (Math.floor(b / 4) + 2) * 4; RH.end = RH.start + NBEATS; D.mode = 'watch'; D.t = 0;
        RH.hold = S.input.l || S.input.r ? -1e9 : 0;   // a direction still held from walking here must be let go first
        hint(coarse ? 'tap on the beat  ·  hold ◀ ▶ to stop' : 'space  on the beat   ·   ←  →  to stop', 14); touch(S, bx(0.6), { busy: 0.01, reach: 0.8, look: 2, alert: 0 }); }
    }
    if (RH.st >= 1 && RH.st < 4) ST.rh = Math.min(1, ST.rh + dt / 1.2); else ST.rh = Math.max(0, ST.rh - dt / 1.5);
    if (RH.st === 2 || RH.st === 3) {
      RH.t += dt;
      // the tambourine in hand: it jumps with every tap; a soft ring of light around it on the beat
      const [hx, hy] = handAt(S), k = clamp(RH.t / 0.6, 0, 1), sx = bx(0.6), sy = bandY + 1.0;
      RH.shake = Math.max(0, RH.shake - dt * 5);
      HAND.s.move(tamb, lerp(sx, hx + 0.06 * S.facing, sm(k)), lerp(sy, hy + 0.04 + RH.shake * 0.05, sm(k)) + 0.3 * sin(Math.PI * k)); HAND.s.rot(tamb, 0.3 * sin(RH.shake * 9)); HAND.s.look(tamb, 1);
      if (k >= 1) band.kid.set(0);
      const on = RH.st === 3 || b > RH.start - 4 ? 1 : 0.3;
      HANDG.s.move(tGlow, hx + 0.06 * S.facing, hy + 0.04); HANDG.s.size(tGlow, 0.55 + 0.35 * RH.pulse, 0.55 + 0.35 * RH.pulse); HANDG.s.look(tGlow, on * (0.05 + 0.14 * RH.pulse + 0.16 * (RH.flash || 0)));
      RH.flash = Math.max(0, (RH.flash || 0) - dt * 4);
      if (RH.clk !== CLK.src || b < RH.start - 12) { const done = RH.st === 3 ? Math.max(0, RH.lastB0 - RH.start) : 0; RH.start = (Math.floor(b / 4) + 1) * 4 - done; RH.end = RH.start + NBEATS; }   // the music started (or restarted) mid-song: keep our place on its clock
      RH.clk = CLK.src; RH.lastB0 = b;
      if (RH.st === 2 && b >= RH.start - 0.2) { RH.st = 3; }
      // leave whenever they like: a press of left or right (on a touch screen, holding a side, so a slow tap is never taken for it);
      // with a few good hits it ends as a little finish of its own, the band plays on, and 'join the band' is offered again
      RH.hold = S.input.l || S.input.r ? RH.hold + dt : 0;
      if (RH.t > 0.5 && ((PRESS.v && !coarse) || RH.hold > 0.4 || RH.esc)) {
        const early = RH.st === 3 && RH.hits >= 6;
        RH.st = 4; RH.t = 0; RH.quit = true; RH.esc = false; HANDG.s.look(tGlow, 0); hintEl().style.opacity = 0; hintT = 0;
        if (D.mode === 'watch' || D.mode === 'dance') D.mode = null;
        if (early) { RH.stage = Math.max(RH.stage, 2); SND.claps(18, 1.8, 0.8); audio.sfx('fi_cheer', { g: 0.4, rev: 0.12 }); S.dogJump = true; if (!RH.said) { RH.said = true; later(1.6, () => say('For one song, Moss and I were part of the town.', 9)); } }
        else SND.claps(5, 0.8, 0.4);
      }
      if (RH.st === 3) {
        const s = stageOf(RH.hits); if (s > RH.stage) { RH.stage = s; if (s === 2) RH.wave = 0.01; if (s === 5) RH.wave2 = 0.01; if (s >= 4) { D.mode = 'dance'; D.t = 0; D.th = 0; } SND.claps(6 + s * 2, 1.0, 0.5); }
        audio.setFiesta(0.2 + 0.8 * clamp(RH.hits / 28, 0, 1));
        if (b >= RH.end || RH.t > (NBEATS + 16) * UNIT + 6) {   // the song ends whatever happened: the plaza cheers, the tambourine goes back
          RH.st = 4; RH.t = 0; RH.quit = false; RH.stage = Math.max(RH.stage, 3); SND.claps(30, 2.4, 1); audio.sfx('fi_cheer', { g: 0.55, rev: 0.12 }); S.dogJump = true; HANDG.s.look(tGlow, 0);
          for (let j = 0; j < 6; j++) CONF.emit(BANDX + (j - 2.5) * 2.4, 3.4 + R(), { name: 'bt' + (6 + j), n: 6, spread: 1.2, up: 0.6, vs: 1.6, grav: -1.0, size: 0.07, life: 3, spin: 9, drag: 1.4, wob: 0.5 });
          if (!RH.said) later(1.6, () => say(RH.hits >= 14 ? 'For one song, Moss and I were part of the town.' : 'I kept losing the beat. Nobody minded. For one song, Moss and I were part of the town.', 9));
          if (D.mode === 'watch' || D.mode === 'dance') { D.mode = null; } hintEl().style.opacity = 0; hintT = 0;
        }
      }
    }
    if (RH.st === 4) {   // handing it back
      RH.t += dt; const [hx, hy] = handAt(S), u = clamp(RH.t / 0.8, 0, 1), sx = bx(0.6), sy = bandY + 1.0;
      HAND.s.move(tamb, lerp(hx, sx, sm(u)), lerp(hy, sy, sm(u)) + 0.3 * sin(Math.PI * u)); if (u >= 1) { HAND.s.look(tamb, 0); band.kid.set(0); if (RH.quit) { RH.quit = false; RH.st = 0; RH.it.used = false; RH.hitB.clear(); audio.setFiesta(clamp(0.2 + 0.8 * RH.hits / 28, 0.2, 0.45)); } else { RH.st = 5; RH.said = true; audio.setFiesta(0.45); } }
    }
    // ---- the plaza: what has joined in, by stage (after the song it stays as lively as it got, and at least dancing)
    const stg = RH.stage, beatA = bi % 2, nearP = S.px > PLZ0 - 20 && S.px < PLZ1 + 25;
    if (nearP && newBeat) {
      CK.set(stg >= 1 ? beatA : 0);
      C1.set(stg >= 3 ? Math.floor(bi / 2) % 2 : 0); C2.set(stg >= 3 ? Math.floor(bi / 2 + 1) % 2 : 0);
      FAN.set(stg >= 5 ? beatA : Math.floor(bi / 6) % 2); DAD.set(stg >= 2 ? Math.floor(bi / 2) % 2 : Math.floor(bi / 5) % 2);
    }
    if (newBeat) { PAIR.set(Math.floor(bi / 3) % 2 && R() < 0.8 ? 1 : 0); if (VEN.tgt === 0 || VEN.tgt === 1) { /* the vendor is busy only when asked */ } if (GT.st === 6) OLD.set(0); }
    // lanterns: a gentle pulse on every beat while the band plays, waves of light once the plaza joins in
    if (RH.wave > 0) RH.wave += dt * 0.6; if (RH.wave2 > 0) RH.wave2 += dt * 0.5;
    const lift = (stg >= 2 ? 0.12 : 0) + (stg >= 5 ? 0.12 : 0), beatK = (RH.st >= 2 && RH.st < 4 ? 0.28 : 0.1) * RH.pulse;
    for (const l of lampGlows) { const d = abs(l.x - BANDX), w1 = RH.wave > 0 ? Math.exp(-Math.pow((d - RH.wave * 30) / 4, 2)) : 0, w2 = RH.wave2 > 0 ? Math.exp(-Math.pow((d - RH.wave2 * 30) / 5, 2)) : 0;
      l.L.s.look(l.i, 0.18 + lift + beatK * (d < 40 ? 1 : 0.3) + 0.5 * (w1 + w2)); }
    for (const i of bsGlow) BL.s.look(i, 0.13 + lift * 0.5 + 0.55 * beatK);
    for (const i of glowsH) HD.s.look(i, 0.16 + lift * 0.6 + 0.4 * beatK);
    for (const f of figs) f.tick(dt); for (const k in band) band[k].tick(dt);
  });

  // ================================================================ Moss in a moment
  W.dogCtl = (S, d, dt) => {
    if (!D.mode) return false;
    D.t += dt; d.sniff = false; d.lie = false; d.alert = false; d.pant = false; d.lookBack = false; d.sit = false;
    const gy = (x) => g(x);
    if (D.mode === 'friend') {   // nose to nose with the sleeping dog, a play bow when it wakes
      const at = mv(d, DOGX + 0.95, dt, 2.6); d.z = lerp(d.z, -0.35, ease(dt, 3)); d.y = gy(d.x);
      if (at) { if (!D.at) D.at = D.t; d.facing = -1; const u = D.t - D.at; d.sniff = u < 1.6; d.wag = u < 1.6 ? 0.5 : 1; if (u > 2.6 && !D.bow) { D.bow = true; S.dogPlayT = 1.2; } if (u > 4.2) { D.mode = null; D.at = 0; D.bow = false; return false; } }
      if (D.t > 10) { D.mode = null; return false; }
      return true;
    }
    if (D.mode === 'tamale') {   // sits in front of her, looking up; up for the catch; to her hand for the second one
      const hx = GM.x + 1.15, st = TM.st;
      if (st <= 2) { const at = mv(d, hx, dt, 2.8); d.z = lerp(d.z, -0.4, ease(dt, 3)); if (at) { if (!D.at) D.at = D.t; d.facing = -1; d.sit = st <= 1; d.wag = 0.8; d.alert = st <= 1; }
        d.y = gy(d.x) + (st === 2 && TM.t > 0.4 ? 0.32 * sin(Math.PI * clamp((TM.t - 0.4) / 0.6, 0, 1)) : 0); return true; }
      if (st === 3 || st === 4) { d.y = gy(d.x); d.speed=(window.__nexoraSpeedMul?__nexoraSpeedMul(d.animSpeed = 0):(d.animSpeed = 0)); d.facing = -1; d.sit = true; d.wag = 1; return true; }
      if (st === 5 || st === 6) { const at = mv(d, GM.x + 0.92, dt, 1.6); d.y = gy(d.x); if (at && st === 6) { d.facing = -1; d.sniff = true; D.at2 = D.at2 || D.t; } d.wag = 1; return true; }
      if (st === 7) { d.y = gy(d.x); d.wag = 1; d.facing = -1; return true; }
      D.mode = null; D.at = 0; D.at2 = 0; return false;
    }
    if (D.mode === 'garland') {   // to the girl, sitting very still for his crown
      const at = mv(d, GIRL.x + 0.78, dt, 2.6); d.z = lerp(d.z, -0.3, ease(dt, 3)); d.y = gy(d.x);
      if (at) { if (!D.at) D.at = D.t; d.facing = -1; d.sit = true; d.wag = GL.st >= 2 ? 1 : 0.6; if (GL.st >= 2 && D.t - D.at > 4.2) { D.mode = null; D.at = 0; S.dogShake = false; S.dogJump = true; return false; } }
      return true;
    }
    if (D.mode === 'watch') {   // sits by the camper, wagging to the music
      const at = mv(d, RH.px + 1.1, dt, 2.4); d.z = lerp(d.z, 0.35, ease(dt, 3)); d.y = gy(d.x);
      if (at) { d.facing = -1; d.sit = true; d.wag = 0.5 + 0.5 * RH.pulse; }
      return true;
    }
    if (D.mode === 'dance') {   // hops round and round in front of the bandstand
      D.th = (D.th || 0) + dt * 2.3; const cx = RH.px + 1.6, a = D.th;
      const tx = cx + 0.95 * cos(a), tz = 0.15 + 0.5 * sin(a);
      d.x = lerp(d.x, tx, ease(dt, 10)); d.z = lerp(d.z, tz, ease(dt, 10)); d.facing = -sin(a) >= 0 ? 1 : -1;
      d.speed=(window.__nexoraSpeedMul?__nexoraSpeedMul(d.animSpeed = 2.2):(d.animSpeed = 2.2)); d.y = gy(d.x) + 0.16 * abs(sin(a * 2.2)); d.wag = 1; d.pant = true;
      if (Math.floor(a / Math.PI) !== D.hop) { D.hop = Math.floor(a / Math.PI); S.dogJump = true; }
      return true;
    }
    return false;
  };

  // ================================================================ the finale: sky lanterns, fireworks, and on toward the canyon
  const FIN = { st: 0, t: 0, n: 0, next: 0, fwT: 0 };
  const lanterns = [];   // {L, i, g, x, y, z, vy, vx, ph, t, h}
  const freeL = { SLF: [], SLM: [], SLN: [] };
  const mk = (L, key, cap) => { for (let k = 0; k < cap; k++) { const g2 = L.put('glowA3', 0, -999, 1, { ax: 0.5, ay: 0.5, mode: 1, alpha: 0 }), i = L.put('lp4', 0, -999, 0.6, { ax: 0.5, ay: 0, mode: 3, bright: 1.15, alpha: 0 }); freeL[key].push({ L, i, g: g2 }); } };
  mk(SLF, 'SLF', 44); mk(SLM, 'SLM', 54); mk(SLN, 'SLN', 36);
  const launch = (key, x, y, z, o = {}) => {
    const s = freeL[key].pop(); if (!s) return null; const n = ['lp4', 'lp5', 'lp6', 'lp7', 'lp8'][(R() * 5) | 0], h = o.h || rnd(0.7, 0.98);
    s.L.s.frame(s.i, W.F(n), R() < 0.5); s.L.s.size(s.i, h * asp(n), h); s.L.s.look(s.i, 1);
    Object.assign(s, { key, x, y, z, h, vy: o.vy || rnd(0.55, 0.85), vx: rnd(0.12, 0.35), ph: R() * 6, t: 0, zv: o.zv !== undefined ? o.zv : rnd(0.25, 0.8), a: o.a !== undefined ? o.a : 0 });
    lanterns.push(s); return s;
  };
  const crowdLaunch = (S) => {   // somewhere in the plaza (or behind it), a lantern goes up
    const r = R(), cx = S.camX, inTown = (x) => Math.min(x, EDGEX - 2 - R() * 5), up = (x0, x) => Math.max(0, x0 - x - 14) * 0.5;   // only from the town: out on the road they are already high
    if (r < 0.45) { const x0 = cx + rnd(-16, 18), x = inTown(x0); launch('SLM', x, g(x) + rnd(1.3, 2.2) + up(x0, x), -4.4); }
    else if (r < 0.75) { const x0 = cx + rnd(-24, 24), x = inTown(x0); launch('SLF', x, g(x) + rnd(0.5, 3) + up(x0, x), -12.1, { h: rnd(0.85, 1.15) }); }
    else { const x0 = cx + rnd(-12, 14), x = inTown(x0); launch('SLN', x, g(x) + rnd(1.5, 2.1) + up(x0, x), -1.2); }
  };
  W.interact({ x: FINX, r: 2.2, hint: 'light yours from grandpa’s lantern', when: () => FIN.st === 0, onAct: (S) => { FIN.st = 1; FIN.t = 0; } });
  const fireworks = (S, dt) => {
    FIN.fwT -= dt;
    if (FIN.fwT < 0) { FIN.fwT = rnd(0.9, 2.4); const f = fws.find((q) => q.t > 3.2); if (f) { f.t = 0; f.x = S.camX + rnd(-55, 55); f.y = rnd(14, 34); f.s = rnd(13, 22); f.n = 'fw' + ((R() * 6) | 0); FW.s.frame(f.i, W.F(f.n), R() < 0.5); later(rnd(0.35, 0.7), () => SND.boom(1 + R() * 0.6)); } }
  };
  W.ticks.push((S, dt, T) => {
    S0 = S; SND.init();
    for (let i = timers.length - 1; i >= 0; i--) { timers[i].t -= dt; if (timers[i].t <= 0) timers.splice(i, 1)[0].f(); }
    if (hintT > 0) { hintT -= dt; if (hintT <= 0) hintEl().style.opacity = 0; }
    // walked past without lighting one: the camper lights it anyway
    if (FIN.st === 0 && S.px > FINX + 4.5 && !(RH.st >= 1 && RH.st < 4) && !(S.pet > 0)) { FIN.st = 1; FIN.t = 0; FIN.auto = true; }
    if (FIN.st === 1) {
      FIN.t += dt;
      if (PRESS.v && FIN.t > 0.2 && FIN.t < 3.15) { FIN.t = 3.15; FIN.free = true; letGo(S); if (!FIN.wh) { FIN.wh = true; SND.whoosh(); } }   // walking on: it is lit and let go at once
      const t = FIN.t, [hx, hy] = handAt(S);
      if (t < 0.1) { touch(S, S.px + 0.5 * S.facing, { busy: 3.4, reach: 3.2, alert: 0 }); }
      if (t > 0.3) S.lantern = true;
      const lx = hx + 0.04 * S.facing, ly = hy - 0.03;   // its open bottom ring rests in his hand, right over Grandpa's lantern hanging from the same hand
      HANDG.s.move(MY.i, lx, ly, 0.2); HANDG.s.move(MY.j, lx, ly, 0.2); HANDG.s.move(MY.g, lx, ly + 0.3, 0.2);
      const lit = sstep(1.1, 2.0, t); HANDG.s.look(MY.i, sstep(0.2, 0.6, t) * (1 - lit)); HANDG.s.look(MY.j, lit); HANDG.s.look(MY.g, lit * (0.24 + 0.05 * sin(T * 9)));
      if (t > 1.2 && !FIN.wh) { FIN.wh = true; SND.whoosh(); }
      if (t > 3.2) { FIN.st = 2; FIN.t = 0; HANDG.s.look(MY.i, 0); HANDG.s.look(MY.j, 0); HANDG.s.look(MY.g, 0); const s = launch('SLN', lx, ly, 0.2, { h: 0.66, vy: 0.5, zv: 0.35 }); if (s) s.mine = true; S.dogJump = true; notice(S, lx, 4, 0); later(4.5, () => say('I lit ours from Grandpa’s lantern and let it go with all the others.', 9)); }
    }
    if (FIN.st === 2) {
      FIN.t += dt; ST.fin = Math.min(1, ST.fin + dt / 3);
      HOLD.forEach((h, k) => { if (FIN.t > 0.6 + k * 0.45 && h.tgt === 0) { h.set(1); const n = h.ids[0][0]; launch(h.x < S.px ? 'SLN' : 'SLN', h.x + (h.o.flip ? -0.35 : 0.35) * (k % 2 ? -1 : 1), h.y + 1.25, -1.2, { h: 0.62 }); } });
      FIN.next -= dt; if (FIN.next < 0 && FIN.n < 120) { FIN.next = FIN.t < 8 ? rnd(0.12, 0.35) : rnd(0.5, 1.2); FIN.n++; crowdLaunch(S); }
      if (FIN.t > 2) fireworks(S, dt);
      if (FIN.t > 0.5 && !FIN.cheer) { FIN.cheer = true; SND.claps(24, 2.6, 0.8); audio.sfx('fi_cheer', { g: 0.45, rev: 0.12 }); audio.setFiesta(0.7); }
      if (S.px > EDGEX + 6) ST.fin = Math.max(0.6, ST.fin);
    }
    // lanterns rising: slowly up and away, drifting on the evening air, flickering
    for (let k = lanterns.length - 1; k >= 0; k--) {
      const s = lanterns[k]; s.t += dt; s.y += s.vy * dt * (0.8 + 0.2 * sin(s.t * 0.7 + s.ph)); s.x += (s.vx + 0.1 * sin(s.t * 0.5 + s.ph)) * dt; s.z -= s.zv * dt * clamp(s.t / 4, 0, 1);
      s.vy = Math.min(s.vy * (1 + dt * 0.05), 1.6);
      const fade = clamp((70 - s.y) / 20, 0, 1) * clamp(s.t / 0.6, 0, 1), fl = 0.85 + 0.15 * sin(T * 9 + s.ph * 3) * sin(T * 3.7 + s.ph);
      s.L.s.move(s.i, s.x, s.y, s.z); s.L.s.rot(s.i, 0.05 * sin(s.t * 0.9 + s.ph)); s.L.s.look(s.i, fade, 1.1 * fl);
      s.L.s.move(s.g, s.x, s.y + s.h * 0.35, s.z); s.L.s.size(s.g, s.h * 2.6, s.h * 2.6); s.L.s.look(s.g, fade * 0.32 * fl);
      if (fade <= 0 && s.t > 2) { s.L.s.look(s.i, 0); s.L.s.look(s.g, 0); s.L.s.move(s.i, 0, -999); s.L.s.move(s.g, 0, -999); lanterns.splice(k, 1); freeL[s.key].push(s); }
    }
    // fireworks blooming and drooping away
    for (const f of fws) { if (f.t > 3.2) continue; f.t += dt; const t = f.t, gr = 0.3 + 0.7 * (1 - Math.exp(-t * 5)), a = clamp(t / 0.08, 0, 1) * Math.exp(-Math.max(0, t - 0.25) * 2.0) * clamp((3.2 - t) / 1.2, 0, 1);   // (fades out for good: a slow tail hung in the sky as a dim ghost)
      FW.s.move(f.i, f.x, f.y - t * t * 0.6); FW.s.size(f.i, f.s * gr * W.F(f.n).aspect, f.s * gr); FW.s.look(f.i, a * 1.1); FW.s.move(f.f, f.x, f.y); FW.s.size(f.f, f.s * 2.2, f.s * 2.2); FW.s.look(f.f, Math.exp(-t * 6) * 0.5); }
    // the town's own glow on the ground as night comes (a little warm fill from the lamps everywhere along the street)
    S.dogWind = 0;
  });
  // ---------------- the crowd's small motions: breathing, the sitters' little moments, strollers and running children
  W.ticks.push((S, dt, T) => {
    const cx = S.camX;
    for (const b of breathers) { if (abs(b.L.s.aPos[b.i * 3] - cx) > 30) continue; const k = 1 + 0.009 * sin(T * 1.6 + b.ph); b.L.s.size(b.i, b.w * (2 - k), b.h * k); }
    for (const q of sitters) { const k = sin(T * 6.283 / q.per + q.ph) > 0.55 ? 1 : 0; if (k !== q.k) { q.k = k; SIT.s.look(q.i, 1 - k); SIT.s.look(q.j, k); } }
    for (const w of walkers) {
      w.x += w.dir * w.sp * dt; w.odo += w.sp * dt; if (w.x > w.x1) w.dir = -1; else if (w.x < w.x0) w.dir = 1;
      const n = w.frames[Math.floor(w.odo / w.stride) % w.frames.length], m = W.man.meta[n], h = H(W, n), fl = w.dir < 0, bob = w.bob ? 0.025 * abs(sin(w.odo / w.stride * Math.PI)) : 0;
      w.L.s.frame(w.i, W.F(n), fl); w.L.s.size(w.i, h * asp(n), h); w.L.s.aSize[w.i * 4 + 2] = fl ? 1 - m.foot : m.foot; w.L.s.move(w.i, w.x, g(w.x) - 0.02 + bob); w.L.s.move(w.sh, w.x, g(w.x) + 0.02);
    }
    for (const r of runners) {   // across the frame and gone, then again a while later from the other side
      if (r.wait > 0) { r.wait -= dt; if (r.wait <= 0) { r.x = cx - 15; if (r.x > EDGEX - 6) r.wait = 1; } continue; }   // the children keep to the town's street
      r.x += r.sp * dt; r.odo += r.sp * dt; if (r.x > cx + 16 || r.x > EDGEX - 1) { r.wait = rnd(5, 12); KR.s.look(r.i, 0); KR.s.look(r.sh, 0); continue; }
      if (r.x < cx - 18) r.x = cx - 15;
      const n = r.frames[Math.floor(r.odo / 0.42) % 2], m = W.man.meta[n], h = H(W, n), y = g(r.x) + 0.05 * abs(sin(r.odo / 0.42 * Math.PI));
      KR.s.frame(r.i, W.F(n), false); KR.s.size(r.i, h * asp(n), h); KR.s.aSize[r.i * 4 + 2] = m.foot; KR.s.move(r.i, r.x, y); KR.s.look(r.i, 1); KR.s.move(r.sh, r.x, g(r.x) + 0.02); KR.s.look(r.sh, 0.4);
      if (r.spark && R() < dt * 30) { const w = h * asp(n); SPK.emit(r.x + (0.78 - m.foot) * w, y + 0.86 * h, { n: 1, spread: 0.08, up: 0.6, vs: 1.6, grav: -2.2, size: 0.03, life: 0.45, alpha: 0.95, drag: 1 }); }
    }
    for (const L of [KR, WK]) L.s.at[1].needsUpdate = true;
    // the woman on the balcony waves now and then
    const wv = sin(T * 2.4) > 0.2 && sin(T * 0.37) > -0.3 ? 1 : 0; BW.s.look(bwA, 1 - wv); BW.s.look(bwB, wv);
  });
  // ---------------- the night market's sound (recordings, art/sfx): the crowd, food sizzling at the stalls, the fountain, an old
  // guitarist's bolero up the street (his own guitar: it stops when his string snaps and plays again once he has a new one), voices.
  // The band at the bandstand is the music itself: down the street it is heard from afar (audio.setMusicFar), and the guitar gives way
  // to it as the plaza opens out, so the two never play over each other at full; nothing here touches the music's clock.
  const AMB = { beds: null, t: 0, ev: null, gtr: 1 };
  const FOOD = [TAMX + 0.4, 58.5, 134.5], VEND = [[TAMX + 1.2, ['fi_vend1', 'fi_vend2']], [58.5, ['fi_vend3', 'fi_vend4']], [115.5, ['fi_vend4', 'fi_vend3']], [134.5, ['fi_vend3']]];
  const near = (x, px, r) => 1 / (1 + ((x - px) / r) * ((x - px) / r));
  const voice = (name, x, g, px, o = {}) => { const d = abs(x - px), k = near(x, px, o.r || 7); if (k * g < 0.015) return; audio.sfx(name, { g: 0.8 * g * k, pan: clamp((x - px) / 10, -0.8, 0.8), lp: d > 12 ? 2600 : undefined, rate: o.rate || (0.95 + R() * 0.1), rev: 0.12 }); };
  W.ticks.push((S, dt) => {
    if (!audio.ready || S.state !== 'play') return;
    if (!AMB.beds) {
      const c = audio.bed('fi_crowd', { rev: 0.1 }), z = audio.bed('fi_sizzle', { rev: 0.04 }), f = audio.bed('fi_fountain', { rev: 0.12 }), gt = audio.bed('fi_guitar', { rev: 0.18, from0: true });
      if (!c || !z || !f || !gt) return;
      AMB.beds = { c, z, f, gt }; W.keep({ dispose: () => { for (const b of [c, z, f, gt]) b.stop(0.8); audio.setMusicFar(0); } });
      audio.sfxLoad(['fi_laugh1', 'fi_laugh2', 'fi_kids', 'fi_cheer', 'fi_vend1', 'fi_vend2', 'fi_vend3', 'fi_vend4']);
      AMB.ev = { laugh: 3, kids: 6, vend: 4 };
    }
    AMB.t += dt;
    const px = S.px, B = AMB.beds, playing = RH.st >= 2 && RH.st < 4, fin = FIN.st >= 2;
    // the crowd: thin at the town's edge, fuller down the street, fullest in the plaza; it hushes a little while the camper plays
    const crowd = (0.42 + 0.33 * sstep(4, 16, px) + 0.25 * sstep(PLZ0 - 12, PLZ0, px) * (1 - sstep(PLZ1 + 8, EDGEX + 2, px))) * (1 - 0.85 * sstep(EDGEX, EDGEX + 16, px)) * (playing ? 0.72 : 1) * (fin ? 1.12 : 1);
    B.c.set(0.68 * crowd, 0, 0, 0.8);   // (levels set against recorded takes: the plaza's crowd sits some 5 dB under the band)
    let zk = 0, zx = px; for (const x of FOOD) { const k = near(x, px, 3.2); if (k > zk) { zk = k; zx = x; } }
    B.z.set(0.6 * zk, clamp((zx - px) / 6, -0.7, 0.7), zk < 0.25 ? 3000 : 12000, 0.4);
    const fk = near(FOUNTX, px, 4.5); B.f.set(0.8 * fk * (playing ? 0.6 : 1), clamp((FOUNTX - px) / 7, -0.7, 0.7), fk < 0.2 ? 2500 : 14000, 0.4);
    // the guitarist (x OLDX): heard softly all down the street, nearer as they come; quiet while his string is broken; gone into the band
    const want = GT.st >= 1 && GT.st < 6 ? 0 : 1; AMB.gtr = lerp(AMB.gtr, want, ease(dt, want ? 0.6 : 6));
    const street = sstep(1, 10, px) * (1 - sstep(BANDX - 26, BANDX - 13, px)), gk = street * (0.5 + 0.5 * Math.exp(-abs(px - OLDX) / 16)) * AMB.gtr * (playing ? 0 : 1);
    B.gt.set(0.95 * gk, clamp((OLDX - px) / 14, -0.65, 0.65), abs(px - OLDX) > 30 ? 4500 : 16000, 0.5);
    // the band, heard from down the street
    audio.setMusicFar(0.6 * (1 - sstep(OLDX - 4, BANDX - 10, px)) * (1 - sstep(PLZ1, PLZ1 + 4, px)));
    // voices: laughter somewhere near, children, the stall-keepers calling (fewer while the camper plays)
    const E = AMB.ev, quiet = playing ? 0.5 : 1;
    if (AMB.t > E.laugh) { E.laugh = AMB.t + 5 + R() * 7; if (px < EDGEX) voice(R() < 0.5 ? 'fi_laugh1' : 'fi_laugh2', px + (R() < 0.5 ? -1 : 1) * rnd(4, 15), 0.5 * crowd * quiet, px); }
    if (AMB.t > E.kids) { E.kids = AMB.t + 9 + R() * 10; if (px < EDGEX - 4) voice('fi_kids', (abs(px - PINX) < 14 ? PINX + 1.9 : px + rnd(-14, 14)), 0.42 * quiet, px, { r: 9 }); }
    if (AMB.t > E.vend) { E.vend = AMB.t + 6 + R() * 8; let best = null; for (const v of VEND) { const d = abs(v[0] - px); if (d < 22 && (!best || d < abs(best[0] - px)) && R() < 0.8) best = v; } if (best && !playing) voice(best[1][(R() * best[1].length) | 0], best[0], 0.55, px, { r: 8 }); }
  });
  W.fi = { TM, BLN, GL, PIN, GT, RH, FIN, TD, D, ST, AMB };   // for tests
}
