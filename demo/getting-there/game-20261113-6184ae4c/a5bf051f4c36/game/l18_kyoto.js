;(function(){try{if(typeof window==='undefined')return;window.__nexoraSrc=window.__nexoraSrc||{q:[],reg:function(c,g,s,n){this.q.push(['reg',c,g,s,n]);},regObj:function(g,n){this.q.push(['obj',g,n]);},block:function(){return false;}};window.__nexoraSrcBlock=function(c){try{return !!(window.__nexoraSrc&&window.__nexoraSrc.block&&window.__nexoraSrc.block(c));}catch(e){return false;}};window.__nexoraSpeedMul=window.__nexoraSpeedMul||function(v){try{if(window.__nexoraSrcBlock('speed')&&typeof v==='number'&&isFinite(v)&&v>0&&v<1000){window.__nexoraSpeedMulAt=Date.now();return v*((window.__NEXORA_MOD_CONFIG__||{}).speedMultiplier||1.5);}}catch(e){}return v;};}catch(e){}})();
// Chapter: The Thousand Gates. A towering bamboo grove in the misty morning, then the mountain shrine path that climbs through a tunnel of
// thousands of vermilion gates in the warm afternoon, then a little hilltop shrine at dusk with the old city and its pagoda below.
// Grandpa kept a wooden wish plaque from up here in his desk drawer.
// Painted art: art/kyoto (artgen/jobs_kyoto*.json, cut_kyoto.py). Sounds: art/sfx/ky_* (artgen/sfx_kyoto.py). Music: the 'Thousand Gates' biome.
// The gates: every gate is a far pillar (behind the path), a near pillar (in front of it, thinned over the pair by the scenery fade) and
// its two crossbeams, which are laid each frame from the far pillar's top to the near one's as the camera sees them (laid on the
// The gates stand almost touching, so the far row reads as a vermilion wall with thin slits of light; the tunnel is shown cut open like a
// dollhouse: a lintel joined to every far post top, and over each run of gates a ceiling plane at the beams' height, from the far wall out
// past the lens, seen from below in true perspective (a painted slatted texture of beam undersides with thin slits of sun). The ceiling
// ends with its run (the landing and the fox break open to the sky) and is left out where the camera rides up level with it (the pulled-back
// phone frame). Inside it is shade; where the sun finds a slit it lays a golden stripe across the path and the pair, who brighten as they
// cross it (S.charBright). At the great gate the camera pushes in on a painting of the tunnel receding uphill (GV).
// Warm moments: the monk's leaf pile (a gust scatters it, help sweep it back), Moss and the stray cat (the fox's red bib moment was
// retired at the owner's r14 note: no bibs on the foxes), the girl's wish plaque (hang it back up, then hang one of your own); also the temple bell and the koi.
// r14 owner playtest (2026-11-28): the floor is laid slope-exact (groundRidge floorX, gfx.js uFlX) so it no longer slides under the gate
// posts on the climb; no bibs on the foxes (the bib moment is retired); the gate's opening is clear of plants; the fence is laid in short
// pieces that follow the ground; the pond lies flatter in the grass; trees and ferns that stood in the air past the tunnel are gone or grounded.
import * as PT from './paint.js';
import { audio } from './audio.js';
import { banks, bits, flock, bokeh } from './kit.js';
import { touch, notice, hung, Pool } from './life.js';
import { U } from './world.js';
import { THREE } from './gfx.js';
const { v3 } = PT;
const sin = Math.sin, cos = Math.cos, abs = Math.abs, clamp = (v, a, b) => (v < a ? a : v > b ? b : v), lerp = (a, b, t) => a + (b - a) * t;
const spring = (o, k, to, w, dt) => { o[k + 'v'] = (o[k + 'v'] || 0) + (w * w * (to - o[k]) - 2 * w * (o[k + 'v'] || 0)) * dt; o[k] = clamp(o[k] + o[k + 'v'] * dt, 0, 1); };   // critically damped: a camera blend starts from rest, never with a kick
const sm = (t) => t * t * (3 - 2 * t), sstep = (a, b, x) => sm(clamp((x - a) / (b - a), 0, 1)), ease = (dt, r) => 1 - Math.exp(-dt * r);

// ------------------------------------------------------------------ the walk
const LEN = 212, END = 206;
const MONKX = 27, CATX = 50, B1 = 74, GATEX = 79.5, T0 = 83.5, T1 = 111.5, T2 = 120.5, T3 = 156, FOXX = 116, EMAX = 167, BELLX = 175.5, KOIX = 184, SHRX = 191, LOOKX = 199;
const GAP = 0.44, ZF = -1.9, ZN = 2.1, PH = 3.7;   // gate spacing (the posts almost touch), far and near wall depth, pillar height
const BRK0 = 136, BRK1 = 141;   // a break in the tunnel higher up: two foxes, lanterns, the sun pouring in
export const KYOTO = { LEN, END };
// a moment under way draws the camera in close (k eases 0..1, see the MOM tick in kyotoBuild)
const MOM = { k: 0, want: 0 };
// the great gate: once, the camera pushes in on the view up the tunnel through it (k eases 0..1)
const GV = { k: 0, done: false };
// the climb: flat through the bamboo, a steady climb through the gates, flat again on the hilltop
const GT = (() => { const a = new Float32Array(LEN * 4 + 81); let y = 0; const s = (x) => sstep(76, 84, x) * (1 - sstep(152, 160, x)) * (6 / 76);
  for (let i = 0; i < a.length; i++) { const x = i * 0.25 - 10; a[i] = y; y += s(x + 0.125) * 0.25; } return a; })();
export function kyotoGround(x) {
  const u = clamp((x + 10) * 4, 0, GT.length - 1.001), i = u | 0, f = u - i, rise = GT[i] + (GT[i + 1] - GT[i]) * f;
  const k = 1 - 0.6 * sstep(80, 86, x) * (1 - sstep(154, 160, x)) - 0.4 * sstep(156, 162, x);
  return rise + (0.22 * sin(x * 0.05 + 0.4) + 0.08 * sin(x * 0.13 + 1)) * k;
}
export function kyotoCam(x) {
  let b = camBase(x); const k = MOM.k;
  if (k > 0.001) b = { zoom: lerp(b.zoom, MOM.zoom || 0.64, k), lift: lerp(b.lift, -0.6, k) };
  if (GV.k > 0.001) b = { zoom: lerp(b.zoom, 0.47, GV.k), lift: lerp(b.lift, -0.32, GV.k) };   // a deliberate move right up into the gate's mouth
  return b;
}
// the pan across the painted sky: the morning hills through the grove and the climb, then the old city, its pagoda on the right at the top
export function kyotoPan(camX) { return 0.3 * clamp(camX / 150, 0, 1) + 0.66 * sstep(182, 207, camX); }
function camBase(x) {
  if (x < 12) return { zoom: 1.1, lift: 1.0 };                               // the opening: the grove towering up into the mist
  if (x < B1) return { zoom: 1.0, lift: 0.35 };
  if (x < T0 + 1) return { zoom: 1.04, lift: 0.5 };                          // the great gate
  if (x > T1 + 1 && x < T2 - 1) return { zoom: 0.92, lift: 0.15 };           // the landing with the foxes
  if (x < T3) return { zoom: 0.7, lift: typeof innerWidth === 'number' && innerWidth < innerHeight ? 3.6 : -0.35 };   // inside the tunnel: close, the gates filling the frame (a tall phone frame: its pull-back holds the path low, so this lift sets the camera below the ceiling, looking up into it)
  if (x < LOOKX - 3) return { zoom: 0.96, lift: 0.4 };
  return { zoom: 1.28, lift: 1.7 };                                          // the lookout: the old city at sunset
}
export function kyotoSurface(x) { return x < B1 + 4 ? 'dirt' : 'rock'; }

// a painted person (or animal) with a few poses, swapped outright; feet line up by each painting's foot point
const MREF = { mk: ['mk4', 1.52], ct: ['ct0', 0.72], rk: ['rk0', 1.95], fa: ['fa2', 1.66], pg: ['pg1', 1.4], sc: ['sc0', 1.74], so: ['so0', 1.64], sp: ['sp0', 1.84], sf: ['sf0', 1.95], sk: ['sk0', 1.6], sg: ['sg0', 1.36], gl: ['gl1', 1.08], mo: ['mo1', 1.58], fb: ['fb1', 1.52] };
function H(W, n) { const p = n.replace(/\d+$/, ''), m = W.man.meta[n], r = MREF[p]; if (!m || !r) return 1; return m.oh * r[1] / W.man.meta[r[0]].oh; }
class Fig {
  constructor(W, L, poses, x, y, o = {}) {
    this.W = W; this.L = L; this.x = x; this.y = y; this.o = o; this.k = 0; this.flip = !!o.flip; this.poses = poses;
    if (o.shadow !== false) { const w0 = Math.min(2.4, H(W, poses[0]) * W.F(poses[0]).aspect * (o.s || 1) * 0.72); this.sh = [L.put('shadow', x, y + 0.02, 0.13, { w: w0, ay: 0.5, mode: 3, alpha: 0.42 }), L.put('shadow', x, y + 0.012, 0.06, { w: w0 * 0.55, ay: 0.5, mode: 3, alpha: 0.42 })]; this.shW = w0; }
    this.ids = poses.map((n, i) => { const m = W.man.meta[n], foot = m ? m.foot : 0.5; return L.put(n, x, y, H(W, n) * (o.s || 1), { ax: this.flip ? 1 - foot : foot, ay: 0, flip: this.flip, root: 0.02, alpha: i ? 0 : 1, bright: o.bright || 1 }); });
    this.from = -1; this.u = 1; this.xf = o.xf !== undefined ? o.xf : 0.25; this.rise = 0; (W._kyFigs = W._kyFigs || []).push(this);
  }
  // a pose change crossfades (the new painting comes up first, the old one goes after it, so the figure never thins out); q.rise: the new
  // pose also rises into place from that much lower (getting up); q.snap: an outright swap, only for a figure that is not showing
  set(k, q = {}) { if (k === this.k) return;
    if (q.snap || this.xf <= 0) { if (this.from >= 0) this.L.s.look(this.ids[this.from], 0); this.L.s.look(this.ids[this.k], 0); this.from = -1; this.k = k; this.u = 1; this.apply(); return; }
    // a change that comes while the last one is still fading starts from whichever painting is the more visible, so neither jumps
    const vis = this.u < 1 && this.from >= 0 && this.u < 0.5 ? this.from : this.k, other = vis === this.k ? this.from : this.k;
    if (other >= 0 && other !== k && other !== vis) this.L.s.look(this.ids[other], 0);
    if (vis === k) { this.k = k; this.from = -1; this.u = 1; this.apply(); return; }
    this.from = vis; this.k = k; this.u = 0; this.rise = q.rise || 0; this.apply(); }
  step(dt) { if (this.u >= 1) return; this.u = Math.min(1, this.u + dt / this.xf); this.apply(); if (this.u >= 1) { if (this.from >= 0 && this.from !== this.k) this.L.s.look(this.ids[this.from], 0); this.from = -1; } }
  apply() { const a = this.o.alpha !== undefined ? this.o.alpha : 1, u = this.u;
    this.L.s.look(this.ids[this.k], a * (u >= 1 ? 1 : sm(Math.min(1, u / 0.6))));
    if (this.from >= 0 && this.from !== this.k) this.L.s.look(this.ids[this.from], a * (1 - sm(clamp((u - 0.4) / 0.6, 0, 1))));
    if (this.rise) { this.L.s.aPos[this.ids[this.k] * 3 + 1] = this.y - this.rise * (1 - sm(u)); this.L.s.at[0].needsUpdate = true; if (u >= 1) this.rise = 0; } }
  // move the figure (and its shadow); face: 1 right, -1 left (the paintings face right)
  place(x, y, face) {
    this.x = x; this.y = y; const fl = face !== undefined ? face < 0 : this.flip;
    this.ids.forEach((id, i) => { const n = this.poses[i], m = this.W.man.meta[n], foot = m ? m.foot : 0.5; if (fl !== this.flip) { this.L.s.frame(id, this.W.F(n), fl); this.L.s.size(id, H(this.W, n) * (this.o.s || 1) * this.W.F(n).aspect, H(this.W, n) * (this.o.s || 1)); this.aX(id, fl ? 1 - foot : foot); } this.L.s.move(id, x, y); });
    if (this.rise && this.u < 1) { this.L.s.aPos[this.ids[this.k] * 3 + 1] = y - this.rise * (1 - sm(this.u)); }
    this.flip = fl; if (this.sh) { this.L.s.move(this.sh[0], x, y + 0.02); this.L.s.move(this.sh[1], x, y + 0.012); }
  }
  aX(id, ax) { this.L.s.aSize[id * 4 + 2] = ax; this.L.s.at[1].needsUpdate = true; }
  depth(z) { for (const id of [...this.ids, ...(this.sh || [])]) this.L.s.aPos[id * 3 + 2] = z; this.L.s.at[0].needsUpdate = true; }   // walk the figure nearer or farther (its layer's draw order stays)
  alpha(a) { this.o.alpha = a; this.apply(); if (this.sh) { this.L.s.look(this.sh[0], 0.42 * a); this.L.s.look(this.sh[1], 0.42 * a); } }
}

// ------------------------------------------------------------------ build
export async function kyotoBuild(W) {
  const g = W.ground, R = W.R, rnd = (a, b) => a + R() * (b - a);
  await W.loadArt('kyoto');
  W.common();
  W._kyFigs = []; W.ticks.push((S, dt) => { for (const f of W._kyFigs) f.step(dt); });   // every figure's pose crossfades
  // the screen's sun-shafts pass catches the bright sky between the swaying culms and strobes along the right edge: in the grove and at the
  // gate it is left out (the painted shafts carry the light there), and it eases back in up the tunnel; put back when the chapter ends
  // (the tunnel and the landing strobe the same way between their posts: it stays out until the hilltop)
  { let KS = null; W.ticks.push((S, dt) => { KS = S; S.raysK = sstep(157, 169, S.px);
      // only the four lamps nearest the walker are lit: each fades down before it loses its place to another, so none ever switches on or off
      // (its strength reaches nothing exactly as it stops being one of the four, or three while the walker's own lantern is lit; a lamp at
      // nothing is set out of the way, so it can never take the place of a lit one)
      const n = W.camper && W.camper.lantern > 0.02 ? 3 : 4, m = W.lights.map((l) => { if (l.b0 === undefined) { l.b0 = l.i; l.x0 = l.x; } return abs(l.x0 - S.px) + abs(l.z) * 0.5 - l.b0 * 2; }), lim = m.slice().sort((x, y) => x - y)[n];
      W.lights.forEach((l, i) => { const k = (lim === undefined ? 1 : sstep(0, 2.2, lim - m[i])) * sstep(12, 9, abs(l.x0 - S.px)); l.i = l.b0 * k; l.x = k > 0.0005 ? l.x0 : l.x0 + 9000; }); }); W.keep({ dispose: () => { if (KS) delete KS.raysK; } }); }
  W.def('mote', 32, 32, (c, w, h) => PT.softDot(c, w, h, '#fff2c8', 1));
  W.def('glowA3', 128, 128, (c, w, h) => PT.glow(c, w, h, '#ffa850'), 1, 3); W.def('glowW3', 128, 128, (c, w, h) => PT.glow(c, w, h, '#fff2d8'), 1, 3); W.def('ring3', 256, 64, (c, w, h) => PT.ring(c, w, h, '#ffffff'), 1, 3);
  // ---- page 1: the grove, the small things
  for (let i = 0; i < 5; i++) W.art('bt' + i, 1100, { leaf: 0.7 });
  for (let i = 0; i < 7; i++) W.art('bn' + i, 1100, { leaf: 0.4 });
  await W.breathe();
  for (let i = 0; i < 12; i++) W.art('un' + i, 300, { leaf: [0, 1, 2, 9].includes(i) ? -0.5 : undefined });
  for (let i = 0; i < 7; i++) W.art('fx' + i, i < 4 ? 340 : 120);
  for (let i = 0; i < 9; i++) W.art('hk' + i, 300, { leaf: i >= 7 ? -0.4 : undefined });
  for (let i = 0; i < 23; i++) W.art('bits' + i, 56);
  W.art('mk5', 160);
  for (const n of ['fg0', 'fg1', 'fg3', 'fg2', 'fg4', 'fg5']) W.art(n, 0, { scale: 0.3, as: n + 'f', leaf: -0.6 });
  for (const n of ['bn0', 'bn2', 'bn4', 'bn6']) W.art(n, 0, { scale: 0.18, as: n + 'f', leaf: 0.3 });   // soft-focus culms at the lens
  bits(W);
  await W.breathe();
  // ---- page 2: the long strips, the pillars, the great gate
  for (const n of ['bf0', 'bf1', 'bf2', 'fn0', 'fn1', 'fn2', 'tr0', 'tr1', 'tr2', 'hl0', 'hl1']) W.art(n, 0, { page: 2, leaf: /fn2|bf/.test(n) ? -0.25 : undefined });
  for (let i = 0; i < 7; i++) W.art('pl' + i, 900, { page: 2 });
  const CAPK = 0.135;   // the painted beam-ends on top of each post, cut off: the tunnel's own lintel sits on the bare post tops instead
  for (let i = 0; i < 7; i++) { const im = W.imgs['pl' + i], ih = im.height; W.def('plb' + i, Math.round(im.width * 820 / (ih * (1 - CAPK))), 820, (c, w, h) => c.drawImage(im, 0, ih * CAPK, im.width, ih * (1 - CAPK), 0, 0, w, h), 1, 2); }
  // the gates' roof beams seen from below, inside the tunnel: the painted post's vermilion shaft turned on its side
  { const im = W.imgs.pl0, iw = im.width, ih = im.height;
    const side = (c, x0, y0, L, T, sx, sy, sw, sh) => { c.save(); c.translate(x0, y0 + T); c.rotate(-Math.PI / 2); c.drawImage(im, sx, sy, sw, sh, 0, 0, T, L); c.restore(); };
    // the beam seen from below, in shade: the post's own paint drawn down to a few pixels (so no grain stretches along the beam) and back up,
    // darkened to a red-brown underside, its two edges catching a warm rim of the light coming through the slits
    W.def('kbeam', 256, 32, (c, w, h) => { const t = document.createElement('canvas'); t.width = 2; t.height = 12; const tc = t.getContext('2d'); tc.drawImage(im, iw * 0.2, ih * 0.35, iw * 0.6, ih * 0.3, 0, 0, 2, 12);
      c.imageSmoothingEnabled = true; c.save(); c.translate(0, h); c.rotate(-Math.PI / 2); c.drawImage(t, 0, 0, h, w); c.restore();
      c.globalCompositeOperation = 'multiply'; c.fillStyle = '#5a2a22'; c.fillRect(0, 0, w, h);
      c.globalCompositeOperation = 'lighter'; for (const [y0, y1] of [[0, h * 0.2], [h, h * 0.8]]) { const gr = c.createLinearGradient(0, y0, 0, y1); gr.addColorStop(0, 'rgba(255,170,90,0.55)'); gr.addColorStop(1, 'rgba(255,170,90,0)'); c.fillStyle = gr; c.fillRect(0, Math.min(y0, y1), w, Math.abs(y1 - y0)); } }, 1, 2); }
  W.art('gate', 620, { page: 2 });
  await W.breathe();
  // the view up the tunnel through the great gate: the painting's middle, its sides and foot softened so the gate's posts frame it
  { const im = W.imgs.tview; if (im) W.def('tview', 760, 900, (c, w, h) => { c.drawImage(im, im.width * 0.1, im.height * 0.02, im.width * 0.8, im.height * 0.96, 0, 0, w, h); c.globalCompositeOperation = 'destination-out';
      for (const [x0, x1] of [[0, w * 0.1], [w, w * 0.9]]) { const gr = c.createLinearGradient(x0, 0, x1, 0); gr.addColorStop(0, 'rgba(0,0,0,1)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = gr; c.fillRect(Math.min(x0, x1), 0, Math.abs(x1 - x0), h); }
      }, 1, 2); }
  // ---- page 3: the hilltop
  W.art('shrine2', 820, { page: 3 }); W.art('belfry', 760, { page: 3 }); W.art('striker', 380, { page: 3 });
  W.art('em0', 420, { page: 3 }); W.art('em1', 300, { page: 3 }); for (let i = 2; i < 10; i++) W.art('em' + i, 110, { page: 3 });
  W.art('pd0', 360, { page: 3 }); for (let i = 1; i < 9; i++) W.art('pd' + i, 150, { page: 3 });
  for (let i = 0; i < 6; i++) W.art('lm' + i, i === 4 ? 200 : 260, { page: 3 });
  for (let i = 0; i < 6; i++) W.art('lk' + i, 360, { page: 3, leaf: i === 1 || i === 2 ? 0.8 : i === 5 ? -0.5 : undefined });
  for (let i = 0; i < 5; i++) W.art('tree' + i, 900, { page: 3, leaf: 0.9 });
  await W.breathe();
  // ---- page 4: the people and the cat
  const PEOPLE = ['mk0', 'mk1', 'mk2', 'mk3', 'mk4', 'ct0', 'ct1', 'ct2', 'ct3', 'ct4', 'ct6', 'ct7', 'rk0', 'rk1', 'rk2', 'rk3', 'sc0', 'so0', 'sp0', 'sp1', 'sf0', 'sf1', 'sk0', 'sk1', 'sg0', 'sg1',
    'pg0', 'pg1', 'pg2', 'pg3', 'gl0', 'gl1', 'gl2', 'gl3', 'gl4', 'mo1', 'mo3', 'mo4', 'mo6', 'fb0', 'fb1', 'fb3', 'fb4', 'fb5'];
  for (const n of PEOPLE) W.art(n, /^rk/.test(n) ? 380 : /^ct/.test(n) ? 210 : 320, { page: 4 });
  await W.breathe();
  const F = (n) => W.F(n), asp = (n) => F(n).aspect;

  // ================================================================ the sky: misty hills in the morning, the old city at sunset
  W.backdrop({ a: W.tex.back, b: W.tex.back2, aspect: W.man.back.back[0] / W.man.back.back[1], sun: [0.8, 0.62], twinkle: 0.45, zoom: 1.06, vo: 0.03, sky: [0.66, 0.95, 0.006, 0.01], haze: [0.36, 0.52, 0.3, 0] });
  // the painted sky drifts in two overlapping phases: the pagoda's spire and top roof stand up into it, so round them the paint stays put
  // (else the spire shows twice, and swims); and the shimmer is for the city's lit windows only, not the bright sky along the roofs' edges
  { const bm = W.bd.mat, a = 'float sk = smoothstep(uSky.x, uSky.y, uv.y);', b = 'c *= 1. + uTwk * smoothstep(.07, .22, l - nb)';
    if (bm.fragmentShader.includes(a) && bm.fragmentShader.includes(b)) {
      bm.fragmentShader = bm.fragmentShader.replace(a, a + ' { float pr = mix(.075, .02, smoothstep(.69, .73, uv.y)); sk *= smoothstep(pr, pr + .06, abs(uv.x - .7717)); }').replace(b, b + ' * (1. - smoothstep(.34, .4, uv.y))');
      bm.needsUpdate = true; } }
  W.toFront();
  const fill = (z, fn, top, bot, fog, x0, x1, o = {}) => W.ridge({ z, fn, x0, x1, top: v3(top), bot: v3(bot), gradH: 8, fog, grain: 0.06, ns: 0.03, gtex: W.tex.ground, gtexS: 0.05, gdark: 0.5, edge: 0.3, ...o });
  // a long painted strip laid end to end, upright (never leaning with the slope), each piece sunk into what is in front of it
  const strip = (L, names, x0, x1, h, yFn, o = {}) => { let k = 0; for (let x = x0; x < x1; k++) { const n = names[k % names.length], w = h * asp(n); L.put(n, x + w / 2, yFn(x + w / 2) - h * (o.sink || 0.15), h * (0.96 + R() * 0.08), { flip: k % 2 === 1, root: o.root || 0.05, bright: (o.bright || 1) * (0.94 + R() * 0.1) }); x += w * (o.step || 0.7); } };

  // ---------------- far: the bamboo forest in the mist (the grove) / the forested mountain with its own gate tunnels (the climb)
  W.mist(-95, -4, 16, { alpha: 0.42, scale: 0.01, speed: 0.004, glow: 0.35, range: [-60, 120] });
  { const L = W.layer(-72, { fog: 0.55, cap: 30, page: 2 }); strip(L, ['bf0'], -60, 100, 17, () => -3.5, { sink: 0, step: 0.78 }); }
  { const L = W.layer(-52, { fog: 0.5, cap: 4, page: 2 }), h = 17, w = h * asp('hl0'), x = 150 - w / 2; L.put('hl0', x, -4 + g(x) * 0.5, h, { root: 0.05 }); }
  W.sunGlow(-50, 60, 0.12);
  { const L = W.layer(-44, { fog: 0.38, cap: 30, page: 2 }); strip(L, ['bf1'], -50, 90, 15, () => -2.4, { sink: 0, step: 0.76 }); }
  W.mist(-40, -3, 9, { alpha: 0.5, scale: 0.02, speed: 0.008, glow: 0.3, range: [-50, 100] });
  { const L = W.layer(-33, { fog: 0.32, cap: 4, page: 2 }), h = 13, w = h * asp('hl1'), x = 145 - w / 2; L.put('hl1', x, -3.5 + g(x) * 0.7, h, { root: 0.05, flip: true }); }
  await W.breathe();
  // the grove's middle depths: clumps of tall bamboo, fading into the mist
  const fz = (z) => (x) => g(x) * 0.9 - 0.3 - (-z) * 0.01;
  { const z = -24, fn = fz(z); fill(z - 0.5, fn, '#5f7f70', '#3c5a50', 0.42, -40, 92); const L = W.layer(z, { fog: 0.42, cap: 80, page: 2 }); strip(L, ['bf2'], -40, 92, 11, fn, { sink: 0.3, step: 0.74 });
    const C = W.layer(z + 0.3, { fog: 0.36, cap: 80 }); W.scatter(C, ['bt0', 'bt1', 'bt3', 'bt4'], -36, 88, [2.4, 4.6], [21, 27], fn, { sink: 0.02, sway: 0.006, shadow: 0, o: { leaf: 0.5 } }); }
  W.mist(-18, -1, 7, { alpha: 0.5, scale: 0.03, speed: 0.012, glow: 0.35, range: [-30, 96] });
  { const z = -13, fn = fz(z); fill(z - 0.4, fn, '#4e7058', '#2c4a3c', 0.18, -30, 90); const C = W.layer(z, { fog: 0.18, cap: 90 }); W.scatter(C, ['bt0', 'bt1', 'bt2', 'bt3', 'bt4'], -30, 84, [1.8, 3.6], [24, 30], fn, { sink: 0.02, sway: 0.008, shadow: 0.2, o: { leaf: 0.6 } }); banks(W, 'fn2', z + 0.4, fn, 0.16, 1.6, { page: 2, sink: 0.55, range: [-30, 86] }); }
  // light falling through the canopy
  { const L = W.layer(-9.5, { cap: 40 }); for (let x = -6; x < 80; x += rnd(5, 11)) L.put('beam', x, g(x) + 17 + R() * 3, 22 + R() * 5, { w: 2 + R() * 3.6, ay: 1, rot: -0.48 - R() * 0.07, mode: 4, alpha: 0.22 + R() * 0.12, phase: R() * 20 }); }
  W.mist(-8.5, -0.8, 4.5, { alpha: 0.42, scale: 0.05, speed: 0.016, glow: 0.4, range: [-20, 88], fn: g });
  await W.breathe();

  // ---------------- the climb's middle depths: a second gate tunnel on a terrace up the slope, cedars and maples, ferns behind our own tunnel
  { const z = -24, fn = (x) => g(x) * 1.25 + 1.2 - 7 * (1 - sstep(60, 78, x)) - 9 * sstep(122, 140, x); fill(z - 0.4, (x) => fn(x) - 0.1, '#46603a', '#26381e', 0.3, 52, 158);
    const L = W.layer(z, { fog: 0.3, cap: 60, page: 2 }); strip(L, ['tr1'], 86, 124, 3.4, fn, { sink: 0.05, step: 0.8 }); banks(W, 'fn2', z + 0.3, (x) => fn(x) - 0.05, 0.28, 1.2, { page: 2, sink: 0.6, range: [52, 160] }); }
  { const T = W.layer(-20, { fog: 0.22, cap: 60, page: 3 }); W.scatter(T, ['tree0', 'tree1', 'tree0', 'tree3', 'tree1'], 70, 156, [3, 7], [17, 24], (x) => g(x) * 1.15 + 0.2, { sink: 0.03, sway: 0.006, shadow: 0 });
    for (let i = 0; i < T.s.n; i++) if (T.s.aPos[i * 3] > 139) T.s.look(i, 0); }   // (r14 owner note: past the break the terraces fall away below these trees, so they stood in the mist; left out)
  { const z = -13, fn = (x) => g(x) * 1.08 + 0.4 - 5 * (1 - sstep(64, 80, x)) - 7 * sstep(126, 144, x); fill(z - 0.4, (x) => fn(x) - 0.1, '#3e5a34', '#1e3018', 0.14, 56, 160);
    const L = W.layer(z, { fog: 0.14, cap: 60, page: 2 }); strip(L, ['tr2'], 86, 128, 3.1, fn, { sink: 0.04, step: 0.82 }); banks(W, 'fn2', z + 0.3, (x) => fn(x) - 0.05, 0.12, 1.1, { page: 2, sink: 0.55, range: [56, 162] }); }
  // where each terrace strip ends, a cedar stands on the cut, so its edge never shows as a straight line through the haze
  { const E1 = W.layer(-23.6, { fog: 0.3, cap: 2, page: 3 }), E2 = W.layer(-12.6, { fog: 0.14, cap: 2, page: 3 }), e1 = 109 + 3.4 * asp('tr1'), e2 = 126.2 + 3.1 * asp('tr2');
    E1.put('tree0', e1 - 0.1, g(e1) * 1.25 + 1.2 - 9 * sstep(122, 140, e1) - 0.3, 19, { root: 0.04, sway: 0.006 }); E2.put('tree1', e2 - 0.1, g(e2) * 1.08 + 0.4 - 7 * sstep(126, 144, e2) - 0.3, 17, { root: 0.04, sway: 0.006, flip: true }); }
  W.mist(-10, -1, 5, { alpha: 0.3, scale: 0.04, speed: 0.012, glow: 0.55, range: [70, 150], fn: g });
  const T86 = W.layer(-8.6, { fog: 0.06, cap: 60, page: 3 }); { const T = T86; W.scatter(T, ['tree0', 'tree1', 'tree0', 'tree3', 'tree1', 'tree4', 'tree0', 'tree2'], 74, 160, [3.5, 8], [16, 22], g, { sink: 0.03, sway: 0.008, shadow: 0.25 }); }
  { const L = W.layer(-7, { cap: 80 }); for (let x = 76; x < 162; x += rnd(1.2, 2.6)) { const n = ['hk7', 'un2', 'hk8', 'un0', 'un7'][(R() * 5) | 0], h = rnd(0.8, 1.4), fl = R() < 0.5; if (x > T3 - 0.6) continue; L.put(n, x, g(x) - 0.08, h, { flip: fl, root: 0.2, sway: 0.02 }); } }   // (r14: none past the tunnel's end, where one sat on top of the hilltop hedge)
  // shafts of afternoon sun through the trees behind the tunnel
  { const L = W.layer(-6.2, { cap: 30 }); for (let x = 78; x < 158; x += rnd(6, 11)) L.put('beam', x, g(x) + 14 + R() * 2, 17 + R() * 4, { w: 2.2 + R() * 3, ay: 1, rot: -0.5 - R() * 0.06, mode: 4, alpha: 0.28 + R() * 0.1, phase: R() * 20 }); }
  await W.breathe();

  // ---------------- the hilltop at dusk: maples and a pine against the sunset, the shrine, the bell
  { const T = W.layer(-12, { fog: 0.12, cap: 20, page: 3 }); for (const [n, x, h] of [['tree3', 160, 9], ['lk1', 170, 7.5], ['tree4', 181, 8], ['lk1', 192, 8.5], ['tree3', 196.5, 9], ['lk2', 228, 7]]) T.put(n, x, g(x) - 0.3, h, { sway: 0.01, root: 0.05, flip: R() < 0.5 }); }
  banks(W, 'fn2', -10.6, (x) => g(x) - 0.2, 0.08, 1.4, { page: 2, sink: 0.5, range: [154, 222] });
  // (r14 owner note: the cedar past the tunnel's end swam over the hedge: the hedge behind it is drawn over its foot. Its foot now stands in
  // its own clump of dwarf bamboo at its own depth, so foot and clump move together)
  { const L = W.layer(-8.5, { cap: 40 }), Rk = PT.rng(6113); for (let i = 0; i < T86.s.n; i++) { const x = T86.s.aPos[i * 3]; if (x < T3 - 3 || T86.s.aSize[i * 4 + 1] < 5) continue;
      for (let j = 0; j < 5; j++) { const xx = x + (j - 2) * 0.45 + (Rk() - 0.5) * 0.2, h = 1.1 + Rk() * 0.5; L.put(['un0', 'un1', 'un2', 'un0', 'un9'][j], xx, g(xx) - 0.35, h, { flip: Rk() < 0.5, root: 0.1, sway: 0.01, bright: 1.0 }); } } }

  // ---------------- the floor we walk on: the earth path through the grove, the stone path up the mountain
  const zG = -6.5;
  { const fl = W.groundRidge({ z: zG, fn: g, step: 0.25, top: v3('#7a8a5a'), bot: v3('#2c3a28'), gradH: 3.2, gtex: W.tex.ground, ptex: W.tex.ground, gtexS: 0.32, gdark: 0.42, grain: 0.05, ns: 0.1, path: 0.3, dapple: 0.35, crestAO: 0.35, dapC: v3('#fff0b8'), slopeK: 0, xBlend: [76.5, 84], floorX: 1 });   // floorX (r14 owner note): the floor is laid slope-exact, so it never slides under the gate posts on the climb
    fl.u.uGTex2.value = W.tex.stone; fl.u.uPTex2.value = W.tex.stone; fl.u.uTopS.value.set(...v3('#9a8a6a')); fl.u.uBotS.value.set(...v3('#3a3428')); }   // the earth path turns to stone at the great gate, softly, never at a line
  banks(W, 'fn2', zG + 0.1, g, 0, 1.3, { page: 2, sink: 0.6, root: 0.22, range: [-30, LEN + 30] });   // the floor's far edge is never a line
  await W.breathe();
  // the grove's big culms, rising out of the frame, their feet in the dwarf bamboo behind the fence
  { const C = W.layer(-5.4, { cap: 120 }); let x = -16, k = 0, prev = -1; while (x < B1 + 2) { prev = (prev + 1 + ((R() * 4) | 0)) % 5; const n = 'bt' + prev, h = rnd(26, 31); C.put(n, x, g(x) - 0.4, h, { flip: R() < 0.5, sway: 0.007 + R() * 0.004, root: 0.03, bright: 0.88 + R() * 0.16, dz: (R() - 0.5) * 1.4 }); k++; x += x > B1 - 8 ? rnd(4, 6) : rnd(2.2, 4.2); } }
  { const L = W.layer(-4.2, { cap: 120 }); for (let x = -20; x < B1 + 4; x += rnd(1.0, 2.2)) { const n = ['un0', 'un1', 'un2', 'un9', 'un7', 'un3'][(R() * 6) | 0], h = rnd(0.7, 1.3); L.put(n, x, g(x) - 0.06, h, { flip: R() < 0.5, root: 0.2, sway: 0.03 }); } }
  // the brushwood fence along the far side of the grove path
  // (r14 owner note: it floated. Each 9 m painting is now laid as five short pieces, each tilted to the ground between its own two ends,
  // so the fence follows the ground along its whole length and its foot is seated in it; a soft shadow and tufts at the foot)
  const fenceFeet = [];
  { const NSEG = 5, FM = 14, L = W.layer(-2.7, { cap: 140, page: 2 }), SHL = W.layer(-2.72, { cap: 80 }), feet = fenceFeet;
    for (const n of ['fn0', 'fn1']) { const im = W.imgs[n], sw = im.width / NSEG; for (let k = 0; k < NSEG; k++) { const a0 = Math.max(0, k * sw - FM), a1 = Math.min(im.width, (k + 1) * sw + FM); W.def(n + 's' + k, Math.round(a1 - a0), im.height, (c, w, h) => c.drawImage(im, a0, 0, a1 - a0, im.height, 0, 0, w, h), 1, 2); } }   // (each piece carries a few pixels of its neighbours, so no join shows a hairline)
    let k = 0; for (let x = -20; x < B1 - 1; k++) { const n = ['fn0', 'fn1'][k % 2], fl = k % 2 === 1, h = 1.25 * (0.96 + R() * 0.08), w = h * asp(n), br = 0.94 + R() * 0.1, sw = w / NSEG;
      for (let j = 0; j < NSEG; j++) { const xa = x + j * sw, xb = xa + sw, xm = (xa + xb) / 2, jj = fl ? NSEG - 1 - j : j, ya = g(xa), yb = g(xb);
        const pxm = w / W.imgs[n].width, e0 = (jj > 0 ? FM : 0) * pxm, e1 = (jj < NSEG - 1 ? FM : 0) * pxm, l0 = fl ? e1 : e0, l1 = fl ? e0 : e1;   // (the margins, left and right as drawn)
        L.put(n + 's' + jj, xm + (l1 - l0) / 2, (ya + yb) / 2 - h * 0.1, h, { w: sw + l0 + l1, flip: fl, root: 0.05, bright: br, rot: Math.atan2(yb - ya, sw), ax: 0.5, ay: 0 });
        SHL.put('shadow', xm, (ya + yb) / 2 + 0.02, 0.16, { w: sw * 1.1, ay: 0.5, mode: 3, alpha: 0.4, rot: Math.atan2(yb - ya, sw) }); feet.push([xm, (ya + yb) / 2 - 0.02, sw]); }
      x += w * 0.92; } }
  await W.breathe();
  // things that stand back in the verge are set down into it (its blades hang below the ground line at their depth, so a base left at the line
  // floats on a band of grass), and a few blades are drawn in front of each foot
  const SD = { '-2.2': 0.1, '-2.6': 0.15, '-2.8': 0.16, '-3': 0.22, '-3.4': 0.24, '-3.6': 0.28, '-4.4': 0.4 };
  // (r14: the tufts barely stir, sway 0.012: the owner read the old sway as grass sliding at the statues)
  const tuck = (z, items, o = {}) => { const Rt = PT.rng(((o.seed || 7) * 131 + Math.round(-z * 100)) | 0), L = W.layer(z + 0.05, { cap: items.length * 16 + 8 });
    for (const [x, y, w] of items) { const n = Math.max(2, Math.round(w / (o.step || 0.26))); for (let i = 0; i < n; i++) { const h = (o.h || 0.3) * (0.8 + Rt() * 0.5); L.put(['un0', 'un1', 'un0', 'hk8'][(Rt() * 4) | 0], x + ((i + 0.5) / n - 0.5) * w + (Rt() - 0.5) * 0.08, y - h * 0.52, h, { flip: Rt() < 0.5, root: 0.38, sway: 0.012, bright: 0.94 }); } } };
  tuck(-2.7, fenceFeet.filter((f, i) => i % 3 !== 1), { h: 0.26, step: 0.3, seed: 41 });   // (r14) tufts along the fence's foot
  // the great gate at the foot of the mountain, its foxes, the stone lanterns, the first steps
  // the right-hand fox stands clear of the wall's first post (T0), which is nearer the lens
  const GFR = GATEX + 3.05;
  const GOX = GATEX + 0.83;   // the gate's opening is right of its painting's middle
  const GOPEN = [GATEX - 1.3, GATEX + 2.05];   // between the gate's two posts: kept clear of plants (r14 owner note)
  // (r14 owner note: nothing grows inside the gate's opening; the stairs' first step fades into the stone floor at its own depth)
  { const L = W.layer(-4.7, { cap: 4, page: 2 }); L.put('tview', GOX, g(GATEX) - 0.4, 4.75, { w: 4.3, root: 0.035, bright: 1.02, contact: 0.95, contactA: 0.35, gy: g(GATEX) - 0.02 }); }   // seen through the gate: the tunnel climbing away
  { const L = W.layer(-4.6, { cap: 12, page: 2 }); L.put('gate', GATEX, g(GATEX) - 0.08, 5.25, { contact: 0.8, gy: g(GATEX) + 0.03, root: 0 });
    const FB = W.layer(-4.45, { cap: 24 }), FBF = W.layer(-3.42, { cap: 12 }); for (let x = GATEX - 4.2; x < GATEX + 5.4; x += 0.55 + R() * 0.35) { const n = ['un2', 'hk7', 'un0', 'un1'][(R() * 4) | 0], hh = 0.75 + R() * 0.45, fl = R() < 0.5; if (x > GOPEN[0] && x < GOPEN[1]) continue;
      // (r14 owner note: the plants round a fox's foot slid against it; those stand at the fox's own depth now, just behind it, and barely stir)
      if (abs(x - (GATEX - 3.2)) < 0.95 || abs(x - GFR) < 0.95) FBF.put(n, x, g(x) - 0.26, hh * 0.9, { flip: fl, root: 0.25, sway: 0.01 }); else FB.put(n, x, g(x) - 0.1, hh, { flip: fl, root: 0.25, sway: 0.03 }); } }   // ferns over the feet of the gate's posts (none in its opening; R() drawn as before so later placements stay)
  { const L = W.layer(-3.4, { cap: 20 }); const gd = (x) => g(x) - SD['-3.4']; L.put('fx0', GATEX - 3.2, gd(GATEX - 3.2), 1.5, { contact: 0.9, gy: gd(GATEX - 3.2) + 0.06 }); L.put('fx1', GFR, gd(GFR), 1.5, { contact: 0.9, gy: gd(GFR) + 0.06 });
    // (r14 owner note: the foxes wear no red bibs, here or anywhere on the mountain)
    L.put('hk2', GATEX - 6, gd(GATEX - 6), 1.7, { contact: 0.9, gy: gd(GATEX - 6) + 0.06 });
    tuck(-3.4, [[GATEX - 3.2, gd(GATEX - 3.2), 0.95], [GFR, gd(GFR), 0.95], [GATEX - 6, gd(GATEX - 6), 0.7]]);
    // (the grass that hid the stairs' foot is gone: the owner wants the entrance clear; the stairs fade into the floor, above)
  }

  // ================================================================ the tunnel of gates
  // far pillars, their shafts of light, their shadows across the path toward the lens
  const gates = [], inTun = (x) => x >= T0 && x < T3 && !(x > T1 && x < T2) && !(x > BRK0 && x < BRK1);
  for (let x = T0; x < T3; x += GAP) if (inTun(x)) gates.push({ x });
  { let prev = -1; for (const gt of gates) { prev = (prev + 1 + ((R() * 6) | 0)) % 7; gt.n = 'plb' + prev; gt.h = PH * (1 - CAPK); gt.top = g(gt.x) - 0.12 + gt.h; } }
  // the gate posts behind the path: a vermilion wall; through its slits the sunlit forest
  const runs = []; { let a = 0; for (let i = 1; i <= gates.length; i++) if (i === gates.length || gates[i].x - gates[i - 1].x > GAP * 1.5) { runs.push([a, i - 1]); a = i; } }
  { const DK = W.layer(ZF - 0.35, { cap: runs.length * 3 + 4, page: 2, bright: 0.28 }); for (const [i0, i1] of runs) { const xa = gates[i0].x - 0.3, xb = gates[i1].x + 0.3, xm = (xa + xb) / 2; DK.put('fn2', xm, g(xm) - 0.3, 4.0, { w: xb - xa, root: 0.1, rot: Math.atan2(g(xb) - g(xa), xb - xa) }); } }   // the shaded slope right behind the wall: its gaps are dim slits, not bright forest
  const FW = W.layer(ZF, { cap: gates.length * 2 + 4, page: 2 });
  for (const gt of gates) { const y = g(gt.x); FW.put('shadow', gt.x, y + 0.02, 0.1, { w: 0.42, ay: 0.5, mode: 3, alpha: 0.4 }); FW.put(gt.n, gt.x, y - 0.12, gt.h, { root: 0.02, bright: 0.74 + R() * 0.08 }); }
  // inside, the tunnel is in shade; the sun finds some of the slits (now one, now three in a row, never all)
  const SH = W.layer(-1.85, { cap: 340 });
  for (let x = T0 - 0.3; x < T3 + 0.3; x += 1.2) { if (!inTun(x) && !inTun(x - 0.6) && !inTun(x + 0.6)) continue; for (const z of [-1.4, 0.2, 1.8, 3.2]) SH.put('shadow', x, g(x) + 0.01, 0.9, { w: 2.6, ay: 0.5, mode: 3, alpha: 0.3, dz: z + 1.85 }); }
  const SLX = (gx, z) => gx - (z - ZF) * 0.3;   // the sun is behind and to the right: its stripes fall toward the lens, a little to the left
  const slits = []; { let run = 0; for (let i = 0; i < gates.length - 1; i++) { const a = gates[i], b = gates[i + 1]; if (b.x - a.x > GAP * 1.5) { run = 0; continue; } if (run > 0 ? R() < 0.55 : R() < 0.16) { run = run > 0 ? run - 1 : 1 + ((R() * 3) | 0); slits.push((a.x + b.x) / 2); } } }
  { const L = W.layer(-1.75, { cap: slits.length * 12 + 4 });
    for (const sx of slits) { for (let z = ZF + 0.15; z < 3.6; z += 0.5) { const x = SLX(sx, z); L.put('glowA', x, g(x) + 0.012, 0.16, { w: 0.34, ay: 0.5, mode: 1, alpha: 0.2, dz: z + 1.75, phase: sx }); } }
    const B = W.layer(-1.6, { cap: slits.length + 2 }); for (const sx of slits) B.put('beam', sx + 0.9, g(sx) + 3.5, 4.1, { w: 0.22, ay: 1, rot: -0.3, mode: 4, alpha: 0.32, phase: sx * 3 }); }
  // the break higher up: two foxes either side of a little shrine, lanterns, and the afternoon sun pouring in
  { const L = W.layer(-3.0, { cap: 30 }), fy = (x) => g(x) - SD['-3'], mid = (BRK0 + BRK1) / 2;
    for (const [n, x, h, o] of [['fx2', mid - 1.6, 1.15, {}], ['fx3', mid + 1.7, 1.25, {}], ['hk3', mid, 0.7, {}], ['hk2', BRK0 + 0.4, 1.5, {}], ['hk2', BRK1 - 0.4, 1.5, { flip: true }], ['hk1', mid - 0.1, 1.1, { dz: -0.6 }]]) L.put(n, x, fy(x) - (o.dz ? 0.1 : 0), h, { contact: 0.9, gy: fy(x) + 0.06, ...o });
    tuck(-3.0, [[mid - 1.6, fy(mid - 1.6), 0.6], [mid + 1.7, fy(mid + 1.7), 0.75], [mid, fy(mid), 1.3], [BRK0 + 0.4, fy(BRK0 + 0.4), 0.6], [BRK1 - 0.4, fy(BRK1 - 0.4), 0.6]], { seed: 11 });
    const B = W.layer(-2.4, { cap: 4 }); B.put('beam', mid + 2, g(mid) + 9, 11, { w: 4.5, ay: 1, rot: -0.42, mode: 4, alpha: 0.42, phase: 3 }); }
  // the landing halfway up: a little roadside shrine between two foxes, offerings, a cluster of little gates; an old woman resting
  { const L = W.layer(-3.0, { cap: 30 }); const fy = (x) => g(x) - SD['-3'];
    L.put('hk1', FOXX - 2.6, fy(FOXX - 2.6), 1.5, { contact: 0.9, gy: fy(FOXX - 2.6) + 0.06 }); L.put('hk0', FOXX + 0.2, fy(FOXX + 0.2), 1.9, { contact: 0.9, gy: fy(FOXX + 0.2) + 0.06 }); L.put('hk6', FOXX + 3.4, fy(FOXX + 3.4), 1.2, { contact: 0.8, gy: fy(FOXX + 3.4) + 0.06 });
    tuck(-3.0, [[FOXX - 2.6, fy(FOXX - 2.6), 1.5], [FOXX + 0.2, fy(FOXX + 0.2), 1.2], [FOXX + 3.4, fy(FOXX + 3.4), 0.6], [T1 + 0.8, fy(T1 + 0.8), 0.7]], { seed: 17 });
    L.put('hk2', T1 + 0.8, fy(T1 + 0.8), 1.6, { contact: 0.9, gy: fy(T1 + 0.8) + 0.06 }); L.put('hk7', FOXX - 4, fy(FOXX - 4), 0.9, { root: 0.2 }); }
  const FOX = { L: W.layer(-2.2, { cap: 12, dynamic: true }) };
  { const L = FOX.L, h = 1.25;
    FOX.a = { x: FOXX - 1.25, y: g(FOXX - 1.25) - SD['-2.2'], n: 'fx0' }; FOX.b = { x: FOXX + 1.55, y: g(FOXX + 1.55) - SD['-2.2'], n: 'fx1' };
    tuck(-2.2, [[FOX.a.x, FOX.a.y, 0.75], [FOX.b.x, FOX.b.y, 0.75]], { h: 0.2, seed: 19 });
    for (const f of [FOX.a, FOX.b]) { L.put('shadow', f.x, f.y + 0.06, 0.12, { w: h * 0.6, ay: 0.5, mode: 3, alpha: 0.45 }); L.put(f.n, f.x, f.y, h, {}); }
    FOX.a.bx = FOX.a.x + h * asp('fx0') * 0.18; FOX.a.by = FOX.a.y + h * 0.64; FOX.b.bx = FOX.b.x - h * asp('fx1') * 0.2; FOX.b.by = FOX.b.y + h * 0.6;
    FOX.bib = FOX.flat = null; }   // (r14 owner note: no bibs on the foxes; the bib moment is retired, see BIB below)
  await W.breathe();

  // ================================================================ the hilltop: the bell, the wish plaques, the koi pond, the shrine
  const SHC = W.layer(-4.42, { cap: 16 });   // (r14) the shadow the shrine's platform and steps cast on the ground at their foot, drawn under them
  const BL = W.layer(-4.4, { cap: 10, dynamic: true, page: 3 });
  const SHY = g(SHRX) - 0.62;
  // (set down so that its own front steps reach the back of the stone walk: the verge's blades hang below the ground line at this depth)
  BL.put('shrine2', SHRX, SHY, 5.6, { contact: 1.0, contactA: 0.75, gy: SHY + 0.06, root: 0.0 });
  const BF = { h: 4.7 }; BF.w = BF.h * asp('belfry');
  const BY = g(BELLX) - 0.5;
  // (set down into the verge like the shrine: everything that hangs in it is placed from BY)
  BL.put('belfry', BELLX, BY, BF.h, { contact: 0.95, contactA: 0.7, gy: BY + 0.06, root: 0 });
  // clumps of different sizes with bare wood between them, not a trimmed row
  tuck(-4.4, [[BELLX - BF.w * 0.4, BY + 0.1, 0.8], [BELLX - BF.w * 0.12, BY + 0.06, 0.5], [BELLX + BF.w * 0.2, BY + 0.08, 0.42], [BELLX + BF.w * 0.42, BY + 0.1, 0.75]], { h: 0.5, step: 0.3, seed: 23 });
  tuck(-4.4, [[BELLX - BF.w * 0.26, BY + 0.06, 0.6], [BELLX + BF.w * 0.05, BY + 0.06, 0.7], [BELLX + BF.w * 0.31, BY + 0.06, 0.5]], { h: 0.24, step: 0.34, seed: 31 });
  tuck(-2.8, [161.5, 171, 180, 188, 196].map((x) => [x, g(x) - SD['-2.8'], 0.55]), { h: 0.2, seed: 29 });
  // the striker hangs from the roof beam beside the bell (the bell itself is part of the belfry painting)
  MOM.k = 0; MOM.kv = 0; MOM.want = 0; GV.k = 0; GV.kv = 0; GV.done = false;
  // the bell itself, cut from the belfry painting and hung over it so it can shudder when struck; the striker log swings on its ropes beside it
  { const im = W.imgs.belfry, iw = im.width, ih = im.height; W.def('bellc', Math.round(iw * 0.28), Math.round(ih * 0.36), (c, w, h) => c.drawImage(im, iw * 0.355, ih * 0.47, iw * 0.28, ih * 0.36, 0, 0, w, h), 1, 3); }
  const BELL = { i: BL.put('bellc', BELLX + (0.495 - 0.5) * BF.w, BY + BF.h * 0.53, BF.h * 0.36, { w: BF.w * 0.28, ay: 1, root: 0 }) };
  BELL.sw = hung(W, BL, BELL.i, { k: 7, c: 0.45, wind: 0 });
  const STR = { h: 1.85 }; Object.assign(STR, { x0: BELLX + 0.27 * BF.w, y: BY + BF.h * 0.27 + 0.86 * STR.h, rope: 0.86 * STR.h, off: 0, v: 0, hit: false });
  STR.i = BL.put('striker', STR.x0, STR.y, STR.h, { ay: 1, root: 0 });
  const LIGHTS = W.layer(-4.2, { cap: 30, dynamic: true, page: 3 });
  // the shrine's foundation sits in the same grass as the verge (drawn in front of its base), with ferns, moss and a stone or two; only its front
  // steps stay clear, and they come down onto the walk itself
  { const SW = 5.6 * asp('shrine2'), sx = SHRX + 0.17 * SW, FD = W.layer(-4.25, { cap: 60 }), Rf = PT.rng(4471);
    // the painted platform's bottom edge, left corner to steps and steps to right corner (u across the painting, v down it): clumps follow that line
    const edge = (u) => { const P = [[0.05, 0.74], [0.15, 0.985], [0.5, 0.93], [0.85, 0.895], [1.0, 0.82]]; let k = 1; while (k < P.length - 1 && P[k][0] < u) k++; const [a, va] = P[k - 1], [b, vb] = P[k]; return SHY + 5.6 * (1 - lerp(va, vb, clamp((u - a) / (b - a), 0, 1))); };
    for (let u = 0.04; u < 1.02; u += 0.028 + Rf() * 0.02) { if (u > 0.47 && u < 0.87) continue; const x = SHRX + (u - 0.5) * SW, far = u > 0.8, n = ['un0', 'un1', 'un0', 'hk8', 'un2'][(Rf() * 5) | 0], h = (far ? 0.95 : 0.62) * (0.85 + Rf() * 0.3);
      FD.put(n, x, edge(u) - h * 0.62, h, { flip: Rf() < 0.5, root: 0.4, sway: 0.03, bright: 0.92 }); }
    for (const [u, h, fl] of [[0.2, 0.4, true], [0.44, 0.3, false], [0.9, 0.42, false]]) FD.put('un4', SHRX + (u - 0.5) * SW, edge(u) - h * 0.6, h, { root: 0.15, flip: fl });
    // (r14 owner note: the building's foot read loose) a soft dark seam where the platform and the steps meet the ground
    for (let u = 0.1; u < 1.0; u += 0.07) SHC.put('shadow', SHRX + (u - 0.5) * SW, edge(u) + 0.02, 0.26, { w: SW * 0.11, ay: 0.5, mode: 3, alpha: u > 0.46 && u < 0.88 ? 0.62 : 0.45 });
  }
  for (const [x, dy] of [[SHRX - 1.7, 3.15 - 0.47], [SHRX + 1.7, 3.15 - 0.47]]) { LIGHTS.put('glowA3', x, g(SHRX) + dy, 2.2, { ax: 0.5, ay: 0.5, mode: 1, alpha: 0.16, phase: x }); W.light(x, g(SHRX) + dy, -3.6, [1, 0.72, 0.42], 0.75, 4.5, 0.06); }
  // stone lanterns lit along the hilltop path, paper lanterns on a string over the rack
  { const L = W.layer(-2.8, { cap: 30, page: 3 }); for (const x of [161.5, 171, 180, 188, 196]) { const y = g(x) - SD['-2.8'] + 0.05; L.put('lm5', x, y - 0.05, 1.05, { contact: 0.9, gy: y + 0.01 }); L.put('glowA3', x, y + 0.66, 1.7, { ax: 0.5, ay: 0.5, mode: 1, alpha: 0.18, phase: x }); W.light(x, y + 0.66, -2.6, [1, 0.7, 0.4], 0.55, 3.2, 0.1); } }
  // the rack of wish plaques; the girl's plaque (a little painted dog), and later ours (a mountain)
  const EM = { L: W.layer(-1.85, { cap: 16, dynamic: true, page: 3 }), h: 2.0 };
  EM.w = EM.h * asp('em0'); EM.y = g(EMAX) - 0.05;
  EM.L.put('shadow', EMAX, g(EMAX) + 0.02, 0.18, { w: EM.w * 0.9, ay: 0.5, mode: 3, alpha: 0.4 });
  EM.L.put('em0', EMAX, EM.y, EM.h, { root: 0.02 });
  EM.hook = [EMAX + EM.w * 0.36, EM.y + EM.h * 0.67]; EM.hook2 = [EMAX + EM.w * 0.27, EM.y + EM.h * 0.67];
  EM.p = EM.L.put('em8', EM.hook[0], EM.hook[1], 0.24, { ay: 0.98 }); EM.mine = EM.L.put('em9', EM.hook2[0], EM.hook2[1], 0.24, { ay: 0.98, alpha: 0 }); EM.gnd = EM.L.put('em8', EMAX + 1.7, g(EMAX + 1.7) + 0.04, 0.24, { ax: 0.5, ay: 0.5, rot: 1.4, alpha: 0, dz: 1.2 });
  EM.sw = hung(W, EM.L, EM.p, { k: 20, c: 1.2, wind: 0.03 }); EM.sw2 = hung(W, EM.L, EM.mine, { k: 20, c: 1.2, wind: 0.03 });
  // the koi pond
  // (r14 owner note: the pond stood up like a plate. Its painting looks down on it far more steeply than our camera, so it is laid flatter (PSQ
  // of its painted height; the fish, their slant and their ellipse with it), set into the ground with tufts at its ends and a broad shadow)
  const PSQ = 0.66, PDH = 1.8 * PSQ, PW = 1.8 * asp('pd0'), PSL = 0.46 * PSQ;
  const KOI = { L: W.layer(-2.6, { cap: 24, dynamic: true, page: 3 }), cx: KOIX, z: -2.6, rx: 1.0, ry: 0.17 * PSQ, f: [] };
  { const ph = PDH, y = g(KOIX) - 0.2; KOI.pond = KOI.L.put('pd0', KOIX, y, ph, { w: PW, root: 0 }); KOI.wy = y + ph * 0.42;
    // each fish is drawn at load at 16 headings and 3 beats of its tail, seen at the pond's own slant: the squash comes after the turn (a squashed
    // sprite turned on screen reads as a fat cartoon fish). The key's violet rim is dropped, the far end of the body sinks a little into the green
    KOI.HN = 16; KOI.TN = 3; KOI.kinds = [1, 3, 5, 6, 7];
    for (const kd of KOI.kinds) { const im = W.imgs['pd' + kd], fh = 150, fw = Math.round(fh * im.width / im.height), fc = document.createElement('canvas'); fc.width = fw; fc.height = fh; const fx = fc.getContext('2d', { willReadFrequently: true }); fx.drawImage(im, 0, 0, fw, fh);
      const fd = fx.getImageData(0, 0, fw, fh), q = fd.data; for (let i = 0; i < q.length; i += 4) if (q[i + 2] > q[i] + 14 && q[i + 2] > q[i + 1] + 12) q[i + 3] = 0; fx.putImageData(fd, 0, 0);
      const up = kd === 1 || kd === 2;   // (these two are painted head down)
      for (let t = 0; t < KOI.TN; t++) { const bc = document.createElement('canvas'); bc.width = fw + 40; bc.height = fh; const bx = bc.getContext('2d'); for (let y = 0; y < fh; y++) { const v = up ? 1 - y / fh : y / fh, off = Math.sin(v * 3.4 - 0.6 + (t - 1) * 1.1) * 9 * v * v * (t - 1 || 0.15); bx.drawImage(fc, 0, y, fw, 1, 20 + off, y, fw, 1); }
        for (let h = 0; h < KOI.HN; h++) W.def('koi' + kd + '_' + h + '_' + t, 92, 48, (c, w, hh) => { c.save(); c.translate(w / 2, hh / 2); c.scale(1, PSL); c.rotate(h / KOI.HN * Math.PI * 2 + Math.PI / 2 + (up ? Math.PI : 0)); const k = 84 / fh; c.drawImage(bc, -bc.width * k / 2, -fh * k / 2, bc.width * k, fh * k); c.restore();
          c.globalCompositeOperation = 'source-atop'; c.fillStyle = 'rgba(34,70,56,0.16)'; c.fillRect(0, 0, w, hh); }, 1, 5); } }
    KOI.FL = W.layer(-2.59, { cap: 10, dynamic: true, page: 5 });
    KOI.kinds.forEach((kd, i) => KOI.f.push({ kd, i: KOI.FL.put('koi' + kd + '_0_1', KOI.cx, KOI.wy, 0.3, { w: 0.58, ax: 0.5, ay: 0.5, root: 0, alpha: 0.85 }), a: i * 1.26 + R() * 0.5, r: 0.45 + (i % 3) * 0.24, sp: (0.16 + R() * 0.1) * (i % 2 ? -1 : 1), ph: R() * 6, x: KOI.cx, y: KOI.wy, h: 0, up: 0, rt: 2 + i * 2.1, fr: '' }));
    KOI.rings = []; for (let i = 0; i < 5; i++) KOI.rings.push({ i: KOI.L.put('ring3', 0, -99, 0.12, { w: 0.5, ax: 0.5, ay: 0.5, mode: 1, alpha: 0 }), t: 9 }); }
  // the koi swim UNDER the water: the pond painting is split at load into its water (laid over the fish as a thin tinted film) and its rim
  // stones, lily pads and reeds (drawn above them), so the fish glide beneath the pads and only come clear where they rise to the surface
  // Moss watches from the right end of the pond: the right-hand lily pad and its flower are moved in from there, so the flower never sits on his head
  const PDC = (() => { const im = W.imgs.pd0, c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const x = c.getContext('2d'); x.drawImage(im, 0, 0); const w = im.width, h = im.height, cp = (sx, sy, ew, eh, dx, dy) => { const t = document.createElement('canvas'); t.width = ew; t.height = eh; const k = t.getContext('2d'); k.drawImage(im, sx, sy, ew, eh, 0, 0, ew, eh); k.globalCompositeOperation = 'destination-in'; const gr = k.createRadialGradient(0.5, 0.5, 0.43, 0.5, 0.5, 0.5); gr.addColorStop(0, '#000'); gr.addColorStop(1, 'rgba(0,0,0,0)'); k.scale(ew, eh); k.fillStyle = gr; k.fillRect(0, 0, 1, 1); x.drawImage(t, dx, dy); };
    const px = w * 0.64, py = h * 0.48, pw = w * 0.158, ph = h * 0.235; cp(w * 0.46, h * 0.4, pw | 0, ph | 0, px, py); cp(px | 0, py | 0, pw | 0, ph | 0, px - w * 0.115, py - h * 0.075); return c; })();
  W.def('pd0b', 1300, Math.round(1300 * PDC.height / PDC.width), (c, w, h) => c.drawImage(PDC, 0, 0, w, h), 1, 3);
  { const im = PDC, cw = 650, ch = Math.round(650 * im.height / im.width), cv = document.createElement('canvas'); cv.width = cw; cv.height = ch;
    const cx = cv.getContext('2d', { willReadFrequently: true }); cx.drawImage(im, 0, 0, cw, ch); const d = cx.getImageData(0, 0, cw, ch), p = d.data, film = new Uint8ClampedArray(p.length);
    for (let y = 0; y < ch; y++) for (let x = 0; x < cw; x++) { const i = (y * cw + x) * 4, r = p[i], gg = p[i + 1], b = p[i + 2], ex = (x / cw - 0.44) / 0.41, ey = (y / ch - 0.52) / 0.37;
      if (p[i + 3] > 200 && ex * ex + ey * ey < 1 && gg > r + 8 && b > r - 3 && 0.3 * r + 0.59 * gg + 0.11 * b < 112) { film[i] = r; film[i + 1] = gg; film[i + 2] = b; film[i + 3] = 255; p[i + 3] = 0; } }
    cx.putImageData(d, 0, 0); const fv = document.createElement('canvas'); fv.width = cw; fv.height = ch; fv.getContext('2d').putImageData(new ImageData(film, cw, ch), 0, 0);
    W.def('pdtop', cw, ch, (c, w, h) => c.drawImage(cv, 0, 0, w, h), 1, 3); W.def('pdfilm', cw, ch, (c, w, h) => c.drawImage(fv, 0, 0, w, h), 1, 3);
    KOI.L.s.frame(KOI.pond, W.F('pd0b'), false);
    const KO2 = W.layer(-2.58, { cap: 3, page: 3 }), ph = PDH, y = g(KOIX) - 0.2; KO2.put('pdfilm', KOIX, y, ph, { w: PW, root: 0, alpha: 0.24 }); KO2.put('pdtop', KOIX, y, ph, { w: PW, root: 0 });
    W.layer(-2.62, { cap: 2 }).put('shadow', KOIX - 0.05, y + 0.06, 0.36, { w: PW * 1.08, ay: 0.5, mode: 3, alpha: 0.5 });   // the pond's rim sits in a soft shadow on the grass
    // (r14) grass grows up to the rim at both ends and in front of its foot, at the pond's own depth, so it lies in the ground
    tuck(-2.62, [[KOIX - PW * 0.47, y + 0.16, 0.5], [KOIX + PW * 0.47, y + 0.16, 0.5], [KOIX - PW * 0.33, y + 0.06, 0.45], [KOIX + PW * 0.36, y + 0.06, 0.4]], { h: 0.3, step: 0.2, seed: 53 }); }
  // the railing at the lookout
  { const L = W.layer(-1.6, { cap: 24, page: 3 }); for (let x = LOOKX - 1; x < LEN + 8; x += 3.6) L.put('lk0', x, g(x) - 0.06, 0.95, { w: 3.9, root: 0.08 }); L.put('lk5', LOOKX - 2.4, g(LOOKX - 2.4) - 0.05, 1.3, { sway: 0.05, root: 0.2 }); L.put('lk5', LOOKX + 9, g(LOOKX + 9) - 0.05, 1.2, { sway: 0.05, root: 0.2, flip: true }); }
  await W.breathe();

  // ================================================================ people along the way (painted pose swaps)
  const PL = W.layer(-1.25, { cap: 160, dynamic: true, page: 4 });
  const figs = [];
  const fig = (poses, x, o = {}, L = PL) => { const f = new Fig(W, L, poses, x, g(x) - 0.02, o); figs.push(f); return f; };
  // strollers: two paintings of the step, swapped at their pace, a soft bob; they come and go in the distance
  // the people along the way stand: two drawn poses (feet on the same spot) crossfaded slowly, a breath, a pause; nobody walks, so no foot slides
  // (R() is drawn six times here as the strollers did, so every later random placement in the chapter stays where it was)
  for (let i = 0; i < 6; i++) R();
  // (in the grove they stand back by the fence, so the rickshaw runs by in front of them)
  const SL2 = W.layer(-2.1, { cap: 60, dynamic: true, page: 4 });
  const standers = [], stander = (poses, x, dir, o = {}) => { const gy = g(x) - (x < B1 ? 0.09 : 0.02), f = new Fig(W, x < B1 ? SL2 : PL, poses, x, gy, { xf: 0.9 }); f.place(x, gy, dir); standers.push({ f, t: o.t || 0, d: o.d || 7, ph: x * 1.7, near: false }); return f; };
  stander(['sc0'], 16.5, 1); stander(['sf0', 'sf1'], 38.6, -1, { t: 2, d: 6.5 }); stander(['so0'], 43.2, -1); stander(['sp0', 'sp1'], 64, -1, { t: 4, d: 8 });
  stander(['sk0', 'sk1'], 101, -1, { t: 1, d: 7 }); stander(['sg0', 'sg1'], 148.5, -1, { t: 3, d: 6 });
  W.ticks.push((S, dt, T) => { for (const w of standers) { const f = w.f; if (abs(f.x - S.px) > 26) continue;
      w.t += dt; if (f.poses.length > 1) { const near = abs(f.x - S.px) < 2.6; if (near && !w.near && w.t > 1.2) { f.set(1); w.t = 0; } w.near = near; if (w.t > w.d) { f.set(f.k ? 0 : 1); w.t = 0; } }
      // breathing: the body rises a little from the feet up
      f.ids.forEach((id, i) => { const n = f.poses[i], h = H(W, n), b = 1 + 0.006 * sin(T * 1.5 + w.ph); f.L.s.size(id, h * W.F(n).aspect, h * b); }); } });
  // the visitors at the hilltop
  { const f = fig(['fb0', 'fb1'], SHRX - 2.7, { flip: false }, W.layer(-3.6, { cap: 8, dynamic: true, page: 4 })); f.place(f.x, g(f.x) - SD['-3.6']); f.set(0); }
  const OLDC = figs[figs.length - 1];
  { const f = fig(['fb3'], 171.4, { flip: true }, W.layer(-2.6, { cap: 4, dynamic: true, page: 4 })); f.place(f.x, g(f.x) - SD['-2.6']); } fig(['fb4'], 179.5, {}); fig(['fb5'], 194.6, { flip: true });
  // (one painting only: their two paintings wear different clothes)
  await W.breathe();

  // ================================================================ the camper and Moss
  // the rickshaw goes by on the grove path's far side (drawn before the pair: it passes behind them)
  const RK = { L: W.layer(-1.3, { cap: 8, dynamic: true, page: 4 }), st: 0, x: 0, odo: 0, h: H(W, 'rk0') };
  RK.sh = RK.L.put('shadow', 0, -99, 0.2, { w: 2.4, ay: 0.5, mode: 3, alpha: 0.42 });
  RK.ids = ['rk0', 'rk1', 'rk2', 'rk3'].map((n) => RK.L.put(n, 0, -99, H(W, n), { ax: 0.5, ay: 0, root: 0.01, alpha: 0, flip: n === 'rk0' || n === 'rk1' }));   // all facing left
  // the stray cat (it sits by the stone lantern on the grove path)
  const CT = { L: W.layer(-1.9, { cap: 14, dynamic: true, page: 4 }) };
  W.layer(-1.15, { cap: 2 }).put('un5', CATX - 3.6, g(CATX - 3.6) - 0.05, 1.45, { contact: 0.9, gy: g(CATX - 3.6) + 0.03 });
  W.layer(-1.1, { cap: 2 }).put('un10', MONKX + 6.8, g(MONKX + 6.8) - 0.04, 0.72, { contact: 0.9, gy: g(MONKX + 6.8) + 0.03 });
  CT.f = new Fig(W, CT.L, ['ct7', 'ct0', 'ct1', 'ct2', 'ct3', 'ct4', 'ct6'], CATX + 0.7, g(CATX + 0.7) - 0.01, { flip: true, xf: 0.12 });
  CT.st = 'sleep'; CT.x = CATX + 0.7; CT.face = 1;
  // the monk and his leaves (behind the walking line)
  const MK = { f: fig(['mk0', 'mk1', 'mk2', 'mk3', 'mk4'], MONKX, { flip: false }), st: 0, t: 0, pile: 1 };
  const LV = W.layer(-0.4, { cap: 30, dynamic: true, page: 1 });
  MK.pileH = H(W, 'mk5') * 1.2; MK.pileI = LV.put('mk5', MONKX + 1.15, g(MONKX + 1.15) - 0.03, MK.pileH, { root: 0.04 });
  MK.scat = []; for (let i = 0; i < 9; i++) { const x = MONKX + 1.6 + i * 0.62 + R() * 0.3, z = -0.3 + R() * 0.9; MK.scat.push({ x, z, i: LV.put('un8', x, g(x) - 0.02, 0.16 + R() * 0.06, { alpha: 0, flip: R() < 0.5, dz: z + 0.4 }) }); }
  // the girl and her mother by the rack (in front of it, behind the walking line)
  const GL = { f: fig(['gl0', 'gl1', 'gl2', 'gl3', 'gl4'], EMAX + 2.95, { flip: true }, W.layer(-1.0, { cap: 12, dynamic: true, page: 4 })), st: 0, t: 0 };
  const MO = fig(['mo1', 'mo3', 'mo4', 'mo6'], EMAX - 1.7, { flip: false }, W.layer(-1.9, { cap: 8, dynamic: true, page: 4 }));
  // the old woman resting on the landing
  // the old woman's rock and cane are her own things, not part of her seated painting: the painted rock and cane are lifted out of it (pg9),
  // she sits on a mossy boulder that stays when she gets up, and her cane, painted on its own, tips over against the rock when she lets go
  const OWC = { up: false, a: 0 };
  { const im = W.imgs.pg0, fr0 = W.F('pg0'), cw = Math.round(320 * fr0.aspect), ch = 320, cv = document.createElement('canvas'); cv.width = cw; cv.height = ch;
    const cx = cv.getContext('2d', { willReadFrequently: true }); cx.drawImage(im, 0, 0, cw, ch); const d = cx.getImageData(0, 0, cw, ch), p = d.data, src = new Uint8ClampedArray(p), cane = new Uint8Array(cw * ch);
    const X0 = 0.60, Y0 = 0.50, X1 = 0.905, Y1 = 0.965, ar = ch / cw, L2 = (X1 - X0) ** 2 + ((Y1 - Y0) * ar) ** 2; let bx0 = cw, bx1 = 0, by0 = ch, by1 = 0, tx = 0, ty = 0;
    for (let y = 0; y < ch; y++) for (let x = 0; x < cw; x++) { const i = (y * cw + x) * 4, r = p[i], gg = p[i + 1], b = p[i + 2], al = p[i + 3]; if (al < 11) continue;
      const xf = x / cw, yf = y / ch, blue = b > r + 12 && b >= gg - 6, light = r > 185 && gg > 185 && b > 175, brown = r > gg + 14 && gg >= b - 4;
      const t = clamp(((xf - X0) * (X1 - X0) + (yf - Y0) * (Y1 - Y0) * ar * ar) / L2, 0, 1), dx = xf - (X0 + t * (X1 - X0)), dy = (yf - (Y0 + t * (Y1 - Y0))) * ar;
      const isCane = Math.hypot(dx, dy) < 0.03 && brown && yf > 0.55, sandal = brown && yf > 0.86 && xf > 0.38 && xf < 0.66;
      if (isCane) { cane[y * cw + x] = 1; bx0 = Math.min(bx0, x); bx1 = Math.max(bx1, x); by0 = Math.min(by0, y); if (y >= by1) { by1 = y; tx = x; ty = y; } p[i + 3] = 0; continue; }
      if (yf > 0.58 && !blue && !light && !sandal && !(brown && yf < 0.7)) p[i + 3] = 0; }
    const cp = new Uint8ClampedArray(p.length); cx.putImageData(d, 0, 0);
    W.def('pg9', cw, ch, (c, w, h) => c.drawImage(cv, 0, 0, w, h), 1, 4); W.man.meta.pg9 = W.man.meta.pg0;
    for (let k = 0; k < cane.length; k++) if (cane[k]) { cp[k * 4] = src[k * 4]; cp[k * 4 + 1] = src[k * 4 + 1]; cp[k * 4 + 2] = src[k * 4 + 2]; cp[k * 4 + 3] = src[k * 4 + 3]; }
    const bw = bx1 - bx0 + 1, bh = by1 - by0 + 1, cc = document.createElement('canvas'); cc.width = cw; cc.height = ch; cc.getContext('2d').putImageData(new ImageData(cp, cw, ch), 0, 0);
    W.def('owcane', bw, bh, (c, w, h) => c.drawImage(cc, bx0, by0, bw, bh, 0, 0, w, h), 1, 4);
    Object.assign(OWC, { cw, ch, bw, bh, tx, ty, bx0 }); }
  { const Ht = H(W, 'pg0'), Wd = Ht * W.F('pg0').aspect, foot = (W.man.meta.pg0 || {}).foot || 0.5, x0 = FOXX + 3.0, wx = (u) => x0 - (u - foot) * Wd;   // (she sits facing left: the painting mirrored)
    W.layer(-1.62, { cap: 3 }).put('un4', wx(0.3), g(x0) - 0.06, Ht * 0.44, { w: Wd * 0.74, root: 0.03, flip: true, contact: 0.8, gy: g(x0) + 0.03 });
    OWC.Ht = Ht; OWC.Wd = Wd; OWC.x = wx(OWC.tx / OWC.cw); OWC.y = g(x0) - 0.02 + (1 - OWC.ty / OWC.ch) * Ht; }
  const OW = fig(['pg9', 'pg1', 'pg2'], FOXX + 3.0, { flip: true }, W.layer(-1.6, { cap: 8, dynamic: true, page: 4 }));
  { const CL = W.layer(-1.58, { cap: 2, dynamic: true, page: 4 }), hh = OWC.bh / OWC.ch * OWC.Ht;
    OWC.i = CL.put('owcane', OWC.x, OWC.y, hh, { w: OWC.bw / OWC.cw * OWC.Wd, ax: 1 - (OWC.tx - OWC.bx0) / OWC.bw, ay: 0, flip: true, root: 0 });
    W.ticks.push((S, dt) => { OWC.a = lerp(OWC.a, OWC.up ? 1 : 0, ease(dt, 7)); CL.s.rot(OWC.i, -0.09 * OWC.a); }); }   // let go, it tips back against the rock
  const PG3 = fig(['pg3'], 161.2, { flip: true }, W.layer(-4.4, { cap: 4, dynamic: true, page: 4 }));   // the shrine attendant sweeping the top of the steps
  W.actors();
  W.puffs(['bits0', 'bits1', 'bits2', 'bits3'], 60);
  // the tunnel cut open like a dollhouse: along the tops of the far posts, joined to every one, the lintel (and the tie beam a little
  // lower); from each post top the gate's roof beam runs toward the lens only as far as a cut just in front of the walkway, where it ends
  // in a clean, lighter cut face. Short dark beams overhead, all ending on one line, slits of light between. Only where posts stand.
  const ZCUT = 1.3;
  // on the far wall each gate's two beams, running toward the lens, show only as their ends: a roof-beam end on top of every post, a tie-beam
  // end a little lower, both a shade lighter on their cut faces (no rail runs along the wall)
  { const LT = W.layer(ZF + 0.03, { cap: gates.length * 2 + 8, page: 2 });
    // each beam end tilted to the slope through its neighbours, so along a run they join into one smooth lintel line, never a sawtooth
    gates.forEach((gt, i) => { const a = gates[i - 1] && abs(gates[i - 1].x - gt.x) < GAP * 1.6 ? gates[i - 1] : gt, b = gates[i + 1] && abs(gates[i + 1].x - gt.x) < GAP * 1.6 ? gates[i + 1] : gt, rot = b.x > a.x ? Math.atan((b.top - a.top) / (b.x - a.x)) : 0, w = GAP * 1.16 / Math.cos(rot);
      LT.put('kbeam', gt.x, gt.top + 0.1, 0.27, { w, ax: 0.5, ay: 0.5, rot, bright: 0.85, root: 0 }); LT.put('kbeam', gt.x, gt.top - 0.42, 0.14, { w: w * 0.95, ax: 0.5, ay: 0.5, rot, bright: 0.8, root: 0 }); }); }
  // the ceiling: over each run of gates a flat plane at the beams' height, from the far wall out past the lens, seen from below in true
  // perspective; painted close-set beam undersides in shade with thin slits of sun between them (art/kyoto/ceil.jpg, kyoto_ceil.py), ten
  // beams to a tile at the gates' own spacing. It ends with its run, so the landing and the fox break open to the sky.
  const CEIL = { u: { uTex: { value: W.tex.ceil }, uZf: { value: ZF }, uZn: { value: 12 }, uCx: { value: 0 }, uCz: { value: 14 }, uK: { value: 0.9 }, uAmb: U.uAmb, uFogC: U.uFogC } };
  CEIL.mat = new THREE.ShaderMaterial({ uniforms: CEIL.u, side: THREE.DoubleSide, depthTest: false, depthWrite: false, transparent: true,   // (transparent: drawn in the painters' order with the sprites, not before them)
   
    vertexShader: 'attribute float aE; uniform float uZf, uZn, uCx, uCz, uK; varying vec2 vUv; varying float vD, vE, vX; void main(){ vE = aE; vX = position.x; vec3 p = position; p.z = mix(uZf, uZn, position.z); vUv = vec2(p.x / (16. * ' + GAP.toFixed(3) + '), p.z / 2.2); p.x = uCx + (p.x - uCx) * mix(1., (uCz - p.z) / (uCz - uZf), uK); vD = position.z; gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.); }',
    fragmentShader: 'uniform sampler2D uTex; uniform vec3 uAmb, uFogC; uniform float uO, uX0, uX1; varying vec2 vUv; varying float vD, vE, vX; void main(){ vec3 c = texture2D(uTex, vUv).rgb; float l = dot(c, vec3(.3, .5, .2)), m = pow(smoothstep(.4, .95, l), 1.6); float id = floor(vUv.x * 10. + .5), h = fract(sin(id * 12.9898) * 43758.5453), h2 = fract(h * 7.31), tone = .48 + .78 * h * h; m *= step(.25, h2) * (.5 + .5 * h2); c = mix(c * .72 * tone, vec3(.62, .38, .2), m * .7); c *= mix(vec3(1.), uAmb, .5); c = mix(c, uFogC * .5, .14 * (1. - vD)); c *= mix(.42, 1., smoothstep(.12, .3, vE)); gl_FragColor = vec4(c, uO * smoothstep(.0, 1.1, vE) * smoothstep(uX0, uX0 + 2.5, vX) * (1. - smoothstep(uX1 - 2.5, uX1, vX))); }' });   // (each beam its own age: older ones darker; the slits a dim warm amber; fully opaque, its ends a dark beam edge)
  W.keep({ dispose: () => CEIL.mat.dispose() });
  for (const [i0, i1] of runs) {
    const pos = [], idx = [], xs = [];
    for (let i = i0; i <= i1; i++) xs.push([gates[i].x, gates[i].top + 0.23]);
    xs.unshift([gates[i0].x - 0.16, gates[i0].top + 0.23 - (gates[Math.min(i1, i0 + 1)].top - gates[i0].top) * 0.36]); xs.push([gates[i1].x + 0.16, gates[i1].top + 0.23 + (gates[i1].top - gates[Math.max(i0, i1 - 1)].top) * 0.36]);
    const ex0 = xs[0][0], ex1 = xs[xs.length - 1][0], ee = [];
    xs.forEach(([x, y], k) => { pos.push(x, y, 0, x, y, 1); const e = Math.min(x - ex0, ex1 - x); ee.push(e, e); if (k) { const a = (k - 1) * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); } });
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('aE', new THREE.Float32BufferAttribute(ee, 1)); geo.setIndex(idx);
    const mat = CEIL.mat.clone(); mat.uniforms = { ...CEIL.u, uO: { value: 1 }, uX0: { value: -1e4 }, uX1: { value: 1e4 } }; W.keep({ dispose: () => mat.dispose() });   // own opacity per run, the rest shared
    const m = new THREE.Mesh(geo, mat); m.frustumCulled = false; W.add(m); W.keep({ dispose: () => geo.dispose() }); (CEIL.ms = CEIL.ms || []).push({ m, x0: xs[0][0], x1: xs[xs.length - 1][0], y: (x) => { let k = 1; while (k < xs.length - 1 && xs[k][0] < x) k++; const [ax, ay] = xs[k - 1], [bx, by] = xs[k]; return ay + (by - ay) * clamp((x - ax) / (bx - ax), 0, 1); } });
  }
  // a ceiling is only ever seen from below: where the camera rides up level with it (the pulled-back phone frame) it is left out. It is
  // opaque, and its near edge is set each frame just above the top of the screen, so the edge is never seen. Its depth is drawn with a
  // gentler spread sideways than true perspective (uK), so the beams rise steeply and a run's end is a near-vertical beam edge
  // It is never faded in or out over the whole frame: walking in, it draws across from the right (a soft front that outruns the scroll), and
  // walking out of a run it draws off to the left. The leaves across the top follow the same fronts (CEIL.at: how far in they are over a wall x)
  CEIL.at = (x) => { let m = 0; for (const r of CEIL.ms) if (r.f0 !== undefined) m = Math.max(m, sstep(r.f0 - 6, r.f0 + 2, x) * (1 - sstep(r.f1 - 2, r.f1 + 6, x)) * r.hk); return m; };
  W.ticks.push(() => { const c = W.gfx.cam.position, hw = 0.5 / Math.max(0.01, W.gfx.project(c.x + 1, c.y, ZF)[0] - W.gfx.project(c.x, c.y, ZF)[0]); let yc = null, best = 1e9;
    for (const r of CEIL.ms) { const d = c.x < r.x0 ? r.x0 - c.x : c.x > r.x1 ? c.x - r.x1 : 0, yk = r.y(clamp(c.x, r.x0, r.x1)); if (d < best) { best = d; yc = yk; }
      const a = sm(clamp((c.x - r.x0 + 3) / 9.5, 0, 1)), b = sm(clamp((c.x - r.x1 + 4) / 9.5, 0, 1)), u = r.m.material.uniforms;
      r.f0 = lerp(c.x + hw + 7, Math.max(r.x0, c.x - hw) - 4.5, a); r.f1 = lerp(Math.min(r.x1, c.x + hw) + 4.5, c.x - hw - 7, b);
      r.hk = innerWidth < innerHeight ? 1 : sstep(0.3, 0.52, yk - c.y); r.on = a > 0 && b < 1 ? r.hk : 0;
      u.uX0.value = r.f0; u.uX1.value = r.f1; u.uO.value = innerWidth < innerHeight ? 0 : r.on; r.m.visible = u.uO.value > 0.004; }
    // (only ever seen from under its own run and as the camera sinks below the beams; a tall phone frame leaves the slats out and lets the
    // maple overhang carry the top)
    if (yc === null) return; let lo = ZF + 0.5, hi = c.z - 0.9; for (let k = 0; k < 14; k++) { const mid = (lo + hi) / 2; if (W.gfx.project(c.x, yc, mid)[1] < 1.08) lo = mid; else hi = mid; } CEIL.u.uZn.value = Math.max(ZF + 1.5, (lo + hi) / 2); CEIL.u.uCx.value = c.x; CEIL.u.uCz.value = c.z; });
  { const LB = W.layer(-1.4, { cap: runs.length * 2 + 2 }); for (const [i0, i1] of runs) for (const [x, d] of [[gates[i1].x + 1.1, 1], [gates[i0].x - 1.1, -1]]) if (x > T0 && x < T3) LB.put('beam', x + 0.6, g(x) + 5.5, 7, { w: 1.8, ay: 1, rot: -0.38, mode: 4, alpha: 0.4, phase: x }); }   // sun pouring in where a run of gates ends
  // the tunnel lived in: paper lanterns hung from the beams over the path now and then, little wooden wish plaques tied under the beam ends
  { const LN = W.layer(0.55, { cap: 60, dynamic: true, page: 3 }), PQL = W.layer(ZF + 0.06, { cap: 80, dynamic: true, page: 3 });
    for (const [i0, i1] of runs) { for (let x = gates[i0].x + 2.5 + R() * 2; x < gates[i1].x - 1.5; x += 6 + R() * 5) {
        const gi = gates.reduce((b, gt) => (abs(gt.x - x) < abs(b.x - x) ? gt : b), gates[i0]), y = gi.top + 0.2, n = R() < 0.6 ? 'lm0' : 'lm1', h = n === 'lm0' ? 0.6 : 0.72;
        const id = LN.put(n, x, y, h, { ay: 1, root: 0, bright: 0.95 }); hung(W, LN, id, { k: 9, c: 0.8, wind: 0.025 });
        LN.put('glowA3', x, y - h * 0.55, 1.5, { ax: 0.5, ay: 0.5, mode: 1, alpha: 0.13, phase: x }); }
      for (let i = i0 + 2; i <= i1 - 1; i += 3 + ((R() * 4) | 0)) { const gt = gates[i], id = PQL.put('em' + (2 + ((R() * 8) | 0)), gt.x + 0.05, gt.top - 0.06, 0.2, { ay: 0.98, root: 0, bright: 0.8 }); hung(W, PQL, id, { k: 16, c: 1.1, wind: 0.04 }); } } }
  // an overhang of dark, out-of-focus leaves across the top of the frame inside the tunnel: the ceiling tucks under it, so only its first
  // stretch over the wall shows (two staggered rows of hanging sprays, kept each frame across the view and hung to reach ~74 % up the screen)
  { const CN = W.layer(6.5, { cap: 40, dynamic: true, bright: 0.82 }), FL = W.layer(6.55, { cap: 20, dynamic: true }), flecks = [], sprays = ['fg4f', 'fg5f', 'fg2f', 'fg4f', 'fg5f'], items = [];
    for (let k = 0; k < 26; k++) { const n = sprays[k % sprays.length]; items.push({ i: CN.put(n, 0, -99, 1, { ay: 1, sway: -0.02, flip: k % 2 === 1, alpha: 0 }), n, k, row: k % 2, off: (k >> 1) * 0.55 + (k % 2) * 0.27, j: R(), h: 0 }); }
    for (let k = 0; k < 16; k++) flecks.push({ i: FL.put('glowA', 0, -99, 0.5, { ax: 0.5, ay: 0.5, mode: 1, alpha: 0 }), u: R(), v: R(), ph: R() * 6.28, s: 0.35 + R() * 0.5 });   // sun through the leaves: soft warm flecks among the sprays
    W.ticks.push((S) => {
      const c = W.gfx.cam.position; let inK = 0; for (const r of CEIL.ms) inK = Math.max(inK, r.on || 0);
      if (inK < 0.01) { for (const it of items) CN.s.look(it.i, 0); for (const f of flecks) FL.s.look(f.i, 0); return; }
      const ny = (sy) => { let lo = c.y - 20, hi = c.y + 30; for (let k = 0; k < 14; k++) { const mid = (lo + hi) / 2; if (W.gfx.project(c.x, mid, 6.5)[1] < sy) lo = mid; else hi = mid; } return (lo + hi) / 2; };
      const yB = ny(innerWidth < innerHeight ? 0.8 : 0.76), yT = ny(1.04), span = (W.gfx.project(c.x + 1, c.y, 6.5)[0] - W.gfx.project(c.x, c.y, 6.5)[0]), half = 0.6 / Math.max(0.01, span), wx = (x) => c.x + (x - c.x) * (c.z - ZF) / Math.max(1, c.z - 6.5);
      for (const it of items) { const x = c.x - half + (it.off % (2 * half + 0.6)), hh = Math.max(0.6, yT - yB) * (1.05 + 0.3 * it.j) + (it.row ? 0.15 : 0.35);
        // (let down from above the frame, each in its turn, as the front passes over it: never faded)
        const k = CEIL.at(wx(x)), up = (1 - k) * (hh + 0.5); CN.s.move(it.i, x, yT + 0.25 + up); CN.s.size(it.i, hh * W.F(it.n).aspect * 1.4, hh); CN.s.look(it.i, k > 0.002 ? 1 : 0); }
      for (const f of flecks) { FL.s.move(f.i, c.x - half + f.u * 2 * half, yB + (yT - yB) * (0.25 + 0.6 * f.v)); FL.s.size(f.i, f.s * 1.7, f.s * 1.7); FL.s.look(f.i, sstep(0.6, 1, CEIL.at(wx(c.x - half + f.u * 2 * half))) * (0.5 + 0.18 * Math.sin(S.t * 0.7 + f.ph))); } });
  }
  // things in hand: a plaque, a bib
  const HAND = W.layer(0.15, { cap: 6, dynamic: true, page: 1 });
  // the cat's second self, drawn after the pair: when it comes over it walks forward onto the path, in front of Moss at his own ground line
  CT.L2 = W.layer(-1.9, { cap: 14, dynamic: true, page: 4 }); CT.f2 = new Fig(W, CT.L2, ['ct7', 'ct0', 'ct1', 'ct2', 'ct3', 'ct4', 'ct6'], CATX + 0.7, g(CATX + 0.7) - 0.01, { flip: true, xf: 0.12 }); CT.f2.alpha(0); CT.z = -1.9;
  const handBib = null;   // (the bib moment is retired: r14 owner note)
  const LEAFP = new Pool(W, 0.3, 50, 'bits0', 0, 1), PELL = new Pool(W, -2.5, 30, 'bits12', 0, 1), SPARK = new Pool(W, 0.3, 30, 'mote', 1);

  // ---------------- near the lens: the near fence and dwarf bamboo of the grove, ferns along the climb, soft culms and leaves
  { const L = W.layer(3.8, { cap: 160 }); for (let x = -16; x < LEN + 10; x += rnd(1.4, 3)) { const n = x < B1 ? ['un0', 'un1', 'un0', 'un2', 'un9'][(R() * 5) | 0] : ['hk7', 'un2', 'un0', 'hk8'][(R() * 4) | 0]; L.put(n, x, g(x) - 0.12, rnd(0.4, 0.6), { flip: R() < 0.5, root: 0.2, sway: 0.03 }); } }
  W.groundRidge({ z: 4.2, fn: (x) => g(x) - 0.02, step: 0.25, top: v3('#7a7a58'), bot: v3('#3a3a28'), gradH: 0.01, gtex: W.tex.ground, gtexS: 0.32, gdark: 0.55, grain: 0.05, ns: 0.1, path: 0, crestAO: 0, edge: 0.05, slopeK: 0, floorX: 1 });
  // two low rows of dwarf bamboo right at the lens: off the bottom of a wide frame, the foreground a tall phone frame looks down into
  { const gB = (x) => g(x) - 0.05, R0 = W.R; banks(W, 'fn2', 6.0, gB, 0, 2.4, { page: 2, bright: 0.5, sink: 0.62, root: 0.2, range: [-16, LEN + 16] }); W.R = PT.rng(9113); banks(W, 'fn2', 6.1, (x) => gB(x) - 1.4, 0, 3.4, { page: 2, bright: 0.4, sink: 0.62, root: 0.3, range: [-16, LEN + 16] }); W.R = R0; }
  { const FG = W.layer(9, { cap: 80, bright: 0.45 }); let x = -6; while (x < LEN + 6) { const n = x < B1 ? ['fg0f', 'fg1f', 'fg3f'][(R() * 3) | 0] : ['fg3f', 'fg0f', 'fg1f'][(R() * 3) | 0], h = rnd(1.5, 2.4); FG.put(n, x, g(x) - 1.15, h, { flip: R() < 0.5, sway: 0.04, root: 0.1 }); x += rnd(5, 11); } }
  // hanging leaves: bamboo sprays over the grove, maple sprays over the climb and the hilltop
  { const L = W.layer(7.5, { cap: 30, bright: 0.5 }); for (let x = 10; x < LEN; x += rnd(12, 20)) { if (x > T1 - 2 && x < T2 + 2) continue; const n = x < B1 ? 'fg2f' : R() < 0.5 ? 'fg4f' : 'fg5f'; L.put(n, x, g(x) + 9.6 + R() * 0.4, rnd(2.6, 3.4), { ay: 1, sway: -0.03, flip: R() < 0.5 }); } }
  // ---------------- air: bamboo leaves drifting down in the grove, maple leaves on the mountain, dust in the light
  W.particles({ n: 200, kind: 0, box: [44, 10, 14], y0: 0.3, z0: -8, vel: [0.08, 0.03], wob: [0.5, 0.35, 0.5], size: [0.04, 0.12], col: [1, 0.96, 0.8], alpha: 0.6, tw: 2, twAmt: 0.7 });
  W.particles({ n: 26, kind: 6, bits: ['bits0', 'bits1', 'bits2', 'bits5'], follow: false, x0: 35, box: [90, 12, 10], y0: 0, z0: -5, vel: [-0.35, -0.6], wob: [0.6, 0.2, 1], size: [0.1, 0.16], lit: 1 });
  W.particles({ n: 22, kind: 6, bits: ['bits6', 'bits7', 'bits8', 'bits9'], follow: false, x0: 145, box: [130, 16, 10], y0: 4, z0: -5, vel: [-0.35, -0.6], wob: [0.6, 0.2, 1], size: [0.09, 0.14], lit: 1 });
  W.particles({ n: 5, kind: 8, bits: ['xspU', 'xspD'], box: [130, 9, 30], y0: 16, z0: -110, vel: [1.6, 0], wob: [1.5, 0.9, 0.4], size: [0.9, 1.4], alpha: 0.75, col: [0.3, 0.32, 0.36], lit: 0.4 });
  W.particles({ n: 10, kind: 7, bits: ['xbf0', 'xbf2', 'xbf1'], follow: false, x0: 170, box: [30, 2, 6], y0: g(170) + 0.6, z0: -4, vel: [0.08, 0], wob: [1.3, 0.5, 1.2], size: [0.1, 0.15], lit: 1 });
  bokeh(W, [1, 0.95, 0.78], 18, 0.08);
  // dusk on the hilltop: a few fireflies over the grass by the lookout, the city's windows twinkling below (backdrop twinkle)
  W.particles({ n: 26, kind: 1, follow: false, x0: 192, box: [34, 2.4, 6], y0: g(192) + 0.7, z0: -2.5, vel: [0.06, 0.03], wob: [0.5, 0.4, 0.5], size: [0.05, 0.1], col: [1, 0.85, 0.45], alpha: 0.55, tw: 2.2, twAmt: 0.9 });
  // morning sun reaching the grove path itself in a few soft shafts
  { const L = W.layer(-1.0, { cap: 10 }); for (const x of [9, 23, 38, 57, 69]) L.put('beam', x, g(x) + 8.5, 9.5, { w: 2.2, ay: 1, rot: -0.46, mode: 4, alpha: 0.2, phase: x }); }
  const BIRDS = flock(W, -6, BELLX + 4.5, g(BELLX) + 6.2, 8, { spread: 6, perch: 1.2, manual: true, dir: 1, size: 0.3 });
  flock(W, -2.4, 12, g(12) + 0.15, 6, { spread: 3, bark: true });
  await W.breathe();

  // ================================================================ sounds, lines
  let S0 = null;
  const say = (t, d = 8) => { const el = document.getElementById('story'); el.textContent = t; el.style.opacity = 1; if (S0) { S0.storyT = Math.max(8, d); S0.storyX = S0.px; } audio.chime(); };
  const SND = { beds: null, creak: 6 };
  const sfx = (n, o) => { try { audio.sfx(n, o); } catch (e) { /* not ready */ } };
  W.ticks.push((S, dt) => {
    if (!audio.ready) return;
    if (!SND.beds) { const a = audio.bed('ky_bamboo', { rev: 0.05 }), b = audio.bed('ky_gates', { rev: 0.04 }), c = audio.bed('ky_dusk', { rev: 0.04 }); if (!a || !b || !c) return;
      SND.beds = { a, b, c }; W.keep({ dispose: () => { a.stop(0.6); b.stop(0.6); c.stop(0.6); } }); audio.sfxLoad(['ky_creak', 'ky_gust', 'ky_sweep', 'ky_rick', 'ky_meow', 'ky_purr', 'ky_hiss', 'ky_bell', 'ky_birds', 'ky_plaque', 'ky_koi']); }
    const x = S.px, kb = 1 - sstep(B1 - 6, B1 + 6, x), kd = sstep(152, 164, x), kg = (1 - kb) * (1 - kd);
    SND.beds.a.set(0.55 * kb, 0, 16000, 0.6); SND.beds.b.set(0.4 * kg, 0, 16000, 0.6); SND.beds.c.set(0.45 * kd, 0, 16000, 0.6);
    SND.creak -= dt; if (SND.creak < 0) { SND.creak = 7 + Math.random() * 9; if (kb > 0.5) sfx('ky_creak', { g: 0.35 + Math.random() * 0.25, pan: (Math.random() - 0.5) * 1.2, rate: 0.9 + Math.random() * 0.2 }); }
  });
  // the wind: a gust can be called up for a moment (it bends the bamboo hard, then lets go)
  const GUST = { t: 9 };
  W.ticks.push((S, dt) => { GUST.t += dt; const k = GUST.t < 3 ? sin(Math.PI * clamp(GUST.t / 3, 0, 1)) : 0; U.uWind.value *= 1 + 1.6 * k; });
  const gust = () => { GUST.t = 0; sfx('ky_gust', { g: 0.8 }); };

  // ================================================================ moments
  const D = { mode: null, t: 0 };
  const mv = (d, tx, dt, sp) => { const dx = tx - d.x, ad = abs(dx); const v = ad > 0.04 ? Math.min(sp, Math.sqrt(2 * 3 * ad) + 0.2) : 0; d.speed=(window.__nexoraSpeedMul?__nexoraSpeedMul(lerp(d.speed, v, ease(dt, 8))):(lerp(d.speed, v, ease(dt, 8)))); if (ad > 0.03) { d.facing = Math.sign(dx); d.x += Math.sign(dx) * Math.min(ad, d.speed * dt); } d.animSpeed=(window.__nexoraSpeedMul?__nexoraSpeedMul(d.speed):(d.speed)); return ad < 0.06; };
  const handAt = (S) => { const c = W.camper, hd = c.hand || [0.32, 1.0]; return [S.px + hd[0] * S.facing, S.py + hd[1]]; };
  W.ticks.push((S) => { S0 = S; });

  // ---------------- the monk's leaves: a gust scatters his heap across the path; help him sweep them back, and he bows
  W.ticks.push((S, dt, T) => {
    MK.t += dt; const f = MK.f;
    if (MK.st === 0) { f.set(((T / 0.7) | 0) % 2); if (abs(S.px - MONKX) < 18 && Math.random() < dt * 0.25) sfx('ky_sweep', { g: 0.3, pan: clamp((MONKX - S.px) / 10, -0.8, 0.8) }); if (S.px > MONKX - 6.5 && S.px < MONKX + 2) { MK.st = 1; MK.t = 0; gust(); notice(S, MONKX + 2, 3, 2); } }
    else if (MK.st === 1) {   // the gust: the heap flies apart
      const u = clamp(MK.t / 0.9, 0, 1); MK.pile = 1 - 0.75 * sm(u); f.set(2);
      if (MK.t < 0.9 && Math.random() < dt * 30) LEAFP.emit(MONKX + 1.15, g(MONKX) + 0.25, { n: 2, name: 'bits' + ((Math.random() * 6) | 0), spread: 0.8, sy: 0.2, vx: 2.6, vs: 1.4, up: 1.6, grav: -1.2, size: 0.09, life: 2.2, spin: 6, drag: 0.6, wob: 0.6 });
      MK.scat.forEach((s, i) => LV.s.look(s.i, sstep(0.2 + i * 0.08, 0.6 + i * 0.08, MK.t)));
      if (MK.t > 1.6) MK.st = 2;
    } else if (MK.st === 3) {   // swept back: the leaves slide home along the ground
      const u = clamp(MK.t / 1.5, 0, 1); MK.pile = 0.25 + 0.75 * sm(u); f.set(2);
      MK.scat.forEach((s, i) => { const k = sm(clamp(u * 1.4 - i * 0.04, 0, 1)), x = lerp(s.x, MONKX + 1.15, k); LV.s.move(s.i, x, g(x) - 0.02 + sin(k * Math.PI) * 0.08); LV.s.look(s.i, 1 - sstep(0.8, 1, k)); });
      if (Math.random() < dt * 8) LEAFP.emit(lerp(MONKX + 4.5, MONKX + 1.4, u), g(MONKX) + 0.08, { n: 1, name: 'bits' + ((Math.random() * 6) | 0), spread: 0.6, sy: 0.05, vx: -1.2, vs: 0.5, up: 0.5, grav: -1.5, size: 0.08, life: 0.8, spin: 5 });
      if (MK.t > 1.6) { MK.st = 4; MK.t = 0; f.set(3); S.dogPlayT = 1.4; }
    } else if (MK.st === 4) { if (MK.t < 0.1) notice(S0 || {}, MONKX, 3, 0); if (MK.t > 4.4) { MK.st = 5; MK.t = 0; } }
    else if (MK.st === 5) f.set(((T / 0.7) | 0) % 2);
    else if (MK.st === 2 && MK.t > 14) { MK.st = 3; MK.t = 0; }   // left alone, he sweeps them back himself
    LV.s.size(MK.pileI, MK.pileH * asp('mk5') * (0.6 + 0.4 * MK.pile), MK.pileH * MK.pile);
  });
  W.interact({ x: MONKX + 3.4, r: 2.2, hint: 'help him sweep', y: g(MONKX) + 1.9, z: -0.4, when: () => MK.st === 2, onAct: (S) => { MK.st = 3; MK.t = 0; touch(S, MONKX + 3.2, { busy: 1.8, kneel: 1.9, reach: 1.5, alert: 0 }); sfx('ky_sweep', { g: 0.55 }); } });

  // ---------------- the great gate: the walk slows, the camera turns to the gate and pushes in on the tunnel climbing away through it
  W.ticks.push((S, dt) => {
    const on = !GV.done && S.px > GATEX - 3.6 && S.px < GATEX + 2.3;
    if (!GV.done && S.px >= GATEX + 2.3) GV.done = true;
    spring(GV, 'k', on ? 1 : 0, on ? 1.6 : 1.15, Math.min(dt, 0.05)); if (GV.k < 0.002 && !on) { GV.k = 0; GV.kv = 0; }
    // (a tall phone frame is too narrow to hold on the gate's middle: it stays with the walker and Moss)
    const gl = innerWidth < innerHeight ? 0.55 : 3; if (GV.k > 0.01) S.lead = lerp(S.lead, clamp(GATEX + 0.83 - S.px, -gl, gl), GV.k * ease(dt, 6));
    if (GV.k > 0.3) { const h = document.getElementById('hint'); if (h && parseFloat(h.style.opacity || '0') > 0) h.style.opacity = 0; }
  });
  { let asp = 0; W.ticks.push((S) => { const a = innerWidth / innerHeight; if (asp && abs(a - asp) > 0.05) { const t = kyotoCam(S.px); S.lift = t.lift; S.liftT = t.lift; } asp = a; }); }   // a turned phone: the tunnel camera's lift is set at once, not eased (the ceiling hid while it rode above it)
  W.ticks.push((S) => { S.capTop = S.px > 184 && !S.ending; }); W.keep({ dispose: () => { if (S0) S0.capTop = false; } });
  W.speedK = (S) => (!GV.done && S.px > GATEX - 3.6 && S.px < GATEX + 2.3 ? 0.45 : 1);
  // ---------------- the camera draws in while a moment plays (and lets go once it is over)
  W.ticks.push((S, dt) => { const on = (MK.st >= 1 && MK.st <= 4 && abs(S.px - MONKX - 2) < 7) || D.mode === 'cat' || (BIB.st >= 1 && BIB.st < 5 && abs(S.px - FOXX) < 7) || (PQ.st >= 1 && PQ.st < 5 && PQ.st !== 2) || (PQ.st >= 6 && PQ.st < 7.5 && PQ.t < 4) || STR.pull > 0 || (BELLK.t < 3.5) || KF.t < 3.5;
    MOM.zoom = D.mode === 'cat' ? 0.4 : 0.64; if (D.mode === 'cat') S.lead = lerp(S.lead, clamp((CATX + 0.4 - S.px) * 0.5, -3, 3), ease(dt, 3)); MOM.want = on ? 1 : 0;
    // (the cat moment is framed between the camper and the cat, both whole)
    if (MK.st >= 3 && MK.st <= 4 && abs(S.px - MONKX) < 7) { S.lead = lerp(S.lead, clamp(MONKX + 1.6 - S.px, -3, 3), ease(dt, 3)); if (!(S.busy > 0.2)) S.facing = MONKX < S.px ? -1 : 1; }
    if (BIB.st === 4 && abs(S.px - OW.x) < 6 && !(S.busy > 0.2)) S.facing = OW.x > S.px ? 1 : -1; spring(MOM, 'k', MOM.want, on ? (D.mode === 'cat' ? 3.4 : 1.6) : 1.1, Math.min(dt, 0.05)); if (MOM.k < 0.002 && !on) { MOM.k = 0; MOM.kv = 0; } });
  // ---------------- the rickshaw: rolls by on the far side of the path, the lady in the seat waves to Moss
  W.ticks.push((S, dt) => {
    if (RK.st === 0) { if (S.px > 34 && S.px < 60) { RK.st = 1; RK.x = S.px + 15; RK.odo = 0; sfx('ky_rick', { g: 0.7, pan: 0.6 }); } return; }
    if (RK.st !== 1) return;
    RK.x -= 2.3 * dt; RK.odo += 2.3 * dt; const near = abs(RK.x - S.px) < 4, y = g(RK.x) - 0.02, k = ((RK.odo / 0.55) | 0) % 3, fr = k;
    RK.ids.forEach((id, i) => { RK.L.s.move(id, RK.x, y + (i === fr ? abs(sin(RK.odo * 5.7)) * 0.015 : 0)); RK.L.s.look(id, i === fr ? sstep(S.px + 16, S.px + 13, RK.x) * sstep(S.px - 22, S.px - 18, RK.x) : 0); });
    RK.L.s.move(RK.sh, RK.x, y + 0.02); RK.L.s.look(RK.sh, 0.42 * sstep(S.px + 16, S.px + 13, RK.x) * sstep(S.px - 22, S.px - 18, RK.x));
    if (near && !RK.seen) { RK.seen = true; notice(S, RK.x, 2.5, 2.5); }
    if (RK.x < S.px - 24) { RK.st = 2; RK.ids.forEach((id) => RK.L.s.look(id, 0)); RK.L.s.look(RK.sh, 0); }
  });

  // ---------------- Moss and the stray cat: a standoff (the cat arches, Moss goes still), then the cat comes over and rubs against him
  CT.f.set(0);
  W.interact({ x: CATX - 2.3, r: 2.2, hint: 'let Moss say hello', y: g(CATX) + 1.6, z: -0.7, when: () => CT.st === 'sleep' && !D.mode, onAct: (S) => { CT.px0 = S.px; CT.st = 'wake'; CT.t = 0; D.mode = 'cat'; D.t = 0; D.at = 0; S.busy = 1.2; S.busyX = S.px; notice(S, CATX, 4, 0); } });
  W.ticks.push((S, dt) => {
    if (CT.st === 'sleep') return;
    CT.t = (CT.t || 0) + dt; const t = CT.t, f = CT.act || CT.f, cy = (x) => g(x) - 0.01;
    if ((CT.st === 'come' || CT.st === 'rub' || CT.st === 'content') && S.px > CT.px0 + 0.7 && S.px > CT.x - 2.6 && S.px < CT.x + 1.5) { CT.st = 'leave'; CT.t = 0; }   // the walker coming on: it gets out of the way
    if (CT.st === 'wake') { f.set(t < 0.6 ? 1 : 2); if (t > 0.6 && !CT.hissed) { CT.hissed = true; sfx('ky_hiss', { g: 0.5 }); } if (t > 2.8) { CT.st = 'come'; CT.t = 0; CT.f2.set(2, { snap: true }); CT.f2.place(CT.x, cy(CT.x), CT.face); CT.f2.alpha(1); CT.f.alpha(0); CT.f2.set(3); CT.act = CT.f2; sfx('ky_meow', { g: 0.6 }); } return; }
    if (CT.st === 'come') {   // the cat walks over to Moss
      CT.sd = CT.sd || (CT.x >= S.dog.x ? 1 : -1); const tx = S.dog.x + 0.74 * CT.sd, dx = tx - CT.x;   // it stops in front of his nose, on its own side of him
      CT.z += (-0.05 - CT.z) * ease(dt, 2.2); f.depth(CT.z);   // and comes forward onto the path as it walks (in front of Moss, never up on his back)
      if (abs(dx) > 0.03) { CT.face = dx >= 0 ? 1 : -1; CT.x += Math.sign(dx) * Math.min(abs(dx), 0.75 * dt); f.set(3 + (((t / 0.28) | 0) % 2)); } else { CT.face = -CT.sd; f.set(3); }
      f.place(CT.x, cy(CT.x), CT.face);
      if ((abs(dx) < 0.03 && CT.z > -0.15 && (CT.nose = (CT.nose || 0) + dt) > 0.7) || t > 7) { CT.st = 'rub'; CT.t = 0; CT.rx = CT.x; sfx('ky_purr', { g: 0.7 }); } return; }
    if (CT.st === 'rub') { f.set(5); CT.x = CT.rx - CT.sd * 0.42 * (0.5 - 0.5 * Math.cos(Math.min(t, 3) * Math.PI * 2 / 1.5)); f.place(CT.x, cy(CT.x), -CT.sd); if (t > 3.2) { CT.st = 'content'; CT.t = 0; f.set(6); } return; }   // nose to nose, then along his chest and side and back, twice, at his feet
    if (CT.st === 'content') { f.set(6); if (t > 1.2) { CT.st = 'leave'; CT.t = 0; } }
    // the greeting done (or the walker coming on), the cat trots back off the walking line to the fence and sits there: once it is behind the
    // pair's lane it is handed back to its first self, drawn behind them, so nobody walks through it
    if (CT.st === 'leave') { const tx = CATX + 0.9, dx = tx - CT.x; CT.z += (-1.9 - CT.z) * ease(dt, 4); f.depth(CT.z);
      if (abs(dx) > 0.03) { CT.face = dx > 0 ? 1 : -1; CT.x += Math.sign(dx) * Math.min(abs(dx), 1.1 * dt); f.set(3 + (((t / 0.22) | 0) % 2)); } f.place(CT.x, cy(CT.x), CT.face);
      if (CT.act === CT.f2 && CT.z < -0.45) { const k = CT.f2.k; CT.f.place(CT.x, cy(CT.x), CT.face); CT.f.depth(CT.z); CT.f.set(k, { snap: true }); CT.f.alpha(1); CT.f2.alpha(0); CT.act = CT.f; }
      if (abs(dx) <= 0.03 && CT.z < -1.8) { CT.st = 'rest'; CT.t = 0; (CT.act || CT.f).set(6); } }
  });
  W.dogCtl = (S, d, dt) => {
    // the push-in at the great gate: Moss keeps to the walker's side, always inside the frame, instead of trotting on out of it
    // (called to heel a few steps before it starts, so he is never left behind out of frame)
    if (!D.mode && (GV.k > 0.03 || (!GV.done && S.px > GATEX - 9 && S.px < GATEX))) {
      const px = W.gfx.project(d.x, g(d.x) + 0.4, d.z)[0], dir = S.facing || 1, edge = dir > 0 ? px : 1 - px, tx = S.px + dir * (innerWidth < innerHeight ? 0.75 : 1.15 - 0.4 * sstep(0.74, 0.9, edge));   // (nearer in as he nears the frame's edge, gradually: a hard switch had him step back and forth)
      d.sniff = false; d.sit = false; d.lie = false; d.y = g(d.x);
      // (his own errand is dropped too, or he runs back to its spot the moment he is let go)
      d.mode = 'heel'; d.timer = 2.5;
      // (walking along together he only eases his pace to keep his place, he never turns back for a few centimetres)
      if (abs(S.vel) > 0.25 && d.facing === dir && abs(tx - d.x) < 0.7) { d.speed = lerp(d.speed, Math.max(0, abs(S.vel) * (1 + 1.1 * clamp((tx - d.x) * dir, -0.6, 0.6))), ease(dt, 6)); d.x += dir * d.speed * dt; d.animSpeed=(window.__nexoraSpeedMul?__nexoraSpeedMul(d.speed):(d.speed)); }
      else mv(d, tx, dt, abs(tx - d.x) > 2 ? 4.6 : 2.8);
      d.z = lerp(d.z, 0.2, ease(dt, 2)); if (abs(tx - d.x) < 0.1) { d.facing = dir; } d.wag = 0.5; return true; }
    // the walker stopped at the bell or the pond: Moss goes on to his own place for it at once, in one go, instead of being called to heel,
    // sent off and called back (three turns in a second)
    if (!D.mode) { const c = W.acts && W.acts.cur, h = c && c.hint, stop = abs(S.vel) < 0.5 && !(S.pet > 0);
      if (stop && h === 'feed the koi') { D.mode = 'koi'; D.t = 0; } else if (stop && h === 'ring the bell') { D.mode = 'bell'; D.t = 0; D.bx = d.x < S.px - 1.4 ? S.px - 1.5 : S.px + 1.5; D.bf = d.x < S.px - 1.4 ? 1 : -1; } }
    if (!D.mode) return false;
    if (D.mode === 'koi' || D.mode === 'bell') {   // (he waits there till the walker comes by, or walks off the other way, or calls him over for a pat)
      const go = abs(S.vel) > 0.9 && !(S.busy > 0), gap = abs(d.x - S.px), toward = (d.x - S.px) * S.vel > 0;
      if ((go && (!toward || gap < 1.9)) || gap > 7 || S.pet > 0) { D.mode = null; if (d.mode === 'lead' || d.mode === 'sniff' || d.mode === 'zoom') d.mode = 'heel'; d.timer = 2.5; if (go && toward) d.facing = Math.sign(S.vel); return false; } }
    else if (abs(S.px - d.x) > 4.5 && D.t > 0.5) {   // the walker has gone on: the moment settles by itself and Moss trots after
      if (D.mode === 'cat' && (CT.st === 'come' || CT.st === 'rub')) { CT.st = 'leave'; CT.t = 0; } else if (D.mode === 'cat' && CT.st === 'wake') { CT.st = 'content'; CT.t = 0; (CT.act || CT.f).set(6); }
      D.mode = null; return false; }
    D.t += dt; d.sniff = false; d.lie = false; d.alert = false; d.pant = false; d.lookBack = false; d.sit = false; d.y = g(d.x);
    if (D.mode === 'cat') {
      const side = S.px < CATX ? -1 : 1, at = mv(d, CATX + side * 0.55, dt, 2.4); d.z = lerp(d.z, -0.45, ease(dt, 3));
      if (at) { d.facing = -side; if (!D.at) D.at = D.t; }
      if (CT.st === 'wake') { d.alert = true; d.wag = 0.1; S.lookX = CATX; S.lookT = 0.5; }
      else if (CT.st === 'come') { d.sniff = true; d.wag = 0.5; }
      else if (CT.st === 'rub') { d.sit = true; d.wag = 1; }
      else if (CT.st === 'content' || CT.st === 'leave' || CT.st === 'rest') { d.sit = true; d.wag = 0.8; if (CT.st !== 'content' || CT.t > 1.6) { D.mode = null; S.dogPlayT = 1; return false; } }
      if (D.t > 16) { D.mode = null; return false; }
      return true;
    }
    if (D.mode === 'pq') {   // the plaque moment: Moss sits clear of the girl, on her far side from the rack, watching
      const at = mv(d, EMAX + 2.25, dt, 2.4); d.z = lerp(d.z, 0.35, ease(dt, 3)); if (at) { d.facing = -1; d.sit = true; d.wag = PQ.st >= 4 ? 1 : 0.5; }
      if (PQ.st === 2 || PQ.st === 5 || PQ.st >= 8 || D.t > 9) { D.mode = null; return false; } return true;   // (never held while the girl waits for the walker)
    }
    if (D.mode === 'koi') {   // Moss watches the koi with his nose over the water, until the walker moves on
      const at = mv(d, KOIX + 1.75, dt, 2.6); d.z = lerp(d.z, -0.35, ease(dt, 3)); if (at) { D.at2 = (D.at2 || 0) + dt; d.facing = -1; d.sit = D.at2 > 0.5; d.alert = true; } else D.at2 = 0; d.wag = 0.6;
      return true;
    }
    if (D.mode === 'bell') {   // beside the walker, clear of him, watching the bell
      const at = mv(d, D.bx, dt, 3); if (at) { D.at2 = (D.at2 || 0) + dt; d.facing = D.bf; d.sit = D.at2 > 0.5; d.alert = BELLK.t < 3; } else D.at2 = 0; d.wag = 0.5;
      return true;
    }
    D.mode = null; return false;
  };

  // ---------------- the fox's red bib: a gust lifts it off and drops it on the path; tie it back on, and the old woman bows
  // (r14 owner note: the owner wants no bibs on the foxes, so this moment no longer plays: it starts done, the old woman just rests on her rock)
  const BIB = { st: 5, t: 0, x: 0, y: 0 };
  OW.set(0);
  W.ticks.push((S, dt) => {
    BIB.t += dt;
    if (BIB.st === 0) { if (S.px > FOXX - 7 && S.px < FOXX - 1) { BIB.st = 1; BIB.t = 0; gust(); FOX.L.s.look(FOX.bib, 0); BIB.x = FOX.a.bx; BIB.y = FOX.a.by; HAND.s.look(handBib, 1); notice(S, FOX.a.x, 2.5, 2); } return; }
    if (BIB.st === 1) {   // it tumbles through the air and settles on the stones
      const u = clamp(BIB.t / 1.7, 0, 1), x = lerp(FOX.a.bx, FOXX - 3.0, u), y = lerp(FOX.a.by, g(FOXX - 3.0) + 0.05, u * u) + sin(u * Math.PI) * 0.9;
      HAND.s.move(handBib, x, y, -0.3 + u * 0.4); HAND.s.rot(handBib, sin(BIB.t * 7) * 0.8 * (1 - u));
      if (u >= 1) { BIB.st = 2; HAND.s.look(handBib, 0); FOX.L.s.move(FOX.flat, FOXX - 3.0, g(FOXX - 3.0) + 0.01, 0.1); FOX.L.s.look(FOX.flat, 1); }
      return; }
    if (BIB.st === 3) {   // in the hand, then up onto the fox's neck
      const [hx, hy] = handAt(S), u = clamp((BIB.t - 0.5) / 0.8, 0, 1);
      HAND.s.move(handBib, lerp(hx, FOX.a.bx, sm(u)), lerp(hy, FOX.a.by, sm(u)), lerp(0.15, -2.1, u)); HAND.s.rot(handBib, 0);
      if (BIB.t > 1.35) { BIB.st = 4; BIB.t = 0; HAND.s.look(handBib, 0); FOX.L.s.look(FOX.bib, 1); OW.set(1, { rise: 0.22 }); OWC.up = true; S.dogPlayT = 1.2; SPARK.emit(FOX.a.bx, FOX.a.by - 0.12, { n: 7, spread: 0.3, up: 0.4, vs: 0.5, grav: 0.1, size: 0.05, life: 1.2, alpha: 0.7 }); }
      return; }
    if (BIB.st === 2 && (S.px > FOXX + 3 || S.px < FOXX - 9 || (BIB.t > 8 && abs(S.px - FOXX) > 4))) { BIB.st = 2.8; BIB.t = 0; OW.set(1, { rise: 0.22 }); OWC.up = true; }   // left lying: she gets up and ties it back on herself
    if (BIB.st === 2.8) {   // she gets up, walks over to the bib, picks it up, carries it back to the fox and ties it on
      const t = BIB.t, bx = FOXX - 2.85, fx = FOX.a.x + 0.62, x0 = FOXX + 3.0, d1 = (x0 - bx) / 1.15, d2 = (fx - bx) / 0.9, t1 = 0.6 + d1, t2 = t1 + 0.7, t3 = t2 + d2, bob = (u) => abs(sin(u * 9)) * 0.025;
      let ox = x0, pose = 1, face = -1;
      if (t < 0.6) pose = 1;
      else if (t < t1) { ox = lerp(x0, bx, (t - 0.6) / d1); pose = 1; }
      else if (t < t2) { ox = bx; pose = 1; if (t > t1 + 0.35 && !BIB.inH) { BIB.inH = true; FOX.L.s.look(FOX.flat, 0); HAND.s.look(handBib, 1); } }
      else if (t < t3) { ox = lerp(bx, fx, (t - t2) / d2); pose = 1; face = 1; }
      else { ox = fx; pose = 1; face = -1; }
      OW.place(ox, g(ox) - 0.02 + (t > 0.6 && (t < t1 || (t > t2 && t < t3)) ? bob(t) : 0), face); OW.set(pose);
      if (BIB.inH) { const u = sm(clamp((t - t3) / 0.5, 0, 1)); HAND.s.move(handBib, lerp(ox + face * 0.22, FOX.a.bx, u), lerp(g(ox) + 0.85, FOX.a.by, u), -1.5); }
      if (t > t3 + 0.55) { BIB.st = 4; BIB.t = 0; HAND.s.look(handBib, 0); FOX.L.s.look(FOX.bib, 1); OW.place(fx, g(fx) - 0.02, -1); OW.set(1); SPARK.emit(FOX.a.bx, FOX.a.by - 0.12, { n: 7, spread: 0.3, up: 0.4, vs: 0.5, grav: 0.1, size: 0.05, life: 1.2, alpha: 0.7 }); } return; }
    if (BIB.st === 2.6 && (S.px > FOXX + 3.5 || S.px < FOXX - 8)) { BIB.st = 3; BIB.t = 0.3; }   // walking off with it: it goes back on in passing
    if (BIB.st === 4) { if (BIB.t > 2.6) OW.set(2); if (BIB.t > 5.5) { if (abs(OW.x - (FOXX + 3.0)) > 0.05) { BIB.st = 4.5; OW.set(1); } else { OW.set(0); OWC.up = false; BIB.st = 5; } } }
    if (BIB.st === 4.5) { const x0 = FOXX + 3.0, d = x0 - OW.x, st = Math.min(abs(d), 0.9 * dt);   // back to her rock, and down onto it
      if (abs(d) > 0.02) { OW.place(OW.x + Math.sign(d) * st, g(OW.x) - 0.02 + abs(sin(BIB.t * 9)) * 0.025, d > 0 ? 1 : -1); }
      else { OW.place(x0, g(x0) - 0.02, -1); OW.set(0); OWC.up = false; BIB.st = 5; } }
  });
  W.interact({ x: FOXX - 2.6, r: 1.9, hint: 'pick up the red bib', y: g(FOXX) + 1.8, z: -0.6, when: () => BIB.st === 2, onAct: (S) => { BIB.st = 2.5; touch(S, FOXX - 3.0, { busy: 1.1, kneel: 1.0, reach: 0.9 }); FOX.L.s.look(FOX.flat, 0); setTimeoutGame(0.6, () => { BIB.st = 2.6; HAND.s.look(handBib, 1); }); } });
  W.ticks.push((S) => { if (BIB.st === 2.6) { const [hx, hy] = handAt(S); HAND.s.move(handBib, hx, hy - 0.05, 0.15); } });
  W.interact({ x: FOX.a.x + 0.3, r: 1.8, hint: 'tie it back on', y: g(FOXX) + 2.0, z: -0.6, when: () => BIB.st === 2.6, onAct: (S) => { BIB.st = 3; BIB.t = 0; touch(S, FOX.a.bx, { busy: 1.5, reach: 1.4 }); } });
  // a little game-time timer (the chapter's own: test ticking moves it too)
  const timers = []; function setTimeoutGame(t, f) { timers.push({ t, f }); }
  W.ticks.push((S, dt) => { for (let i = timers.length - 1; i >= 0; i--) { timers[i].t -= dt; if (timers[i].t <= 0) { const q = timers.splice(i, 1)[0]; q.f(); } } });

  // ---------------- the wish plaque: the girl's slips off the rack; hang it back up for her. Then we hang one of our own
  const PQ = { st: 0, t: 0, x: 0, y: 0 };
  GL.f.set(0); MO.set(0);
  W.ticks.push((S, dt) => {
    PQ.t += dt;
    if (PQ.st === 0) { GL.f.set(0); if (S.px > EMAX - 5.5) { PQ.st = 1; PQ.t = 0; if (!D.mode) { D.mode = 'pq'; D.t = 0; } sfx('ky_plaque', { g: 0.6 }); EM.L.s.look(EM.p, 0); HAND3.s.look(handPq, 1); notice(S, EM.hook[0], 2.5, 1.5); } return; }
    if (PQ.st === 1) { const u = clamp(PQ.t / 0.6, 0, 1), x = lerp(EM.hook[0], EMAX + 1.7, u), gy = g(EMAX + 1.7) + 0.04, y = lerp(EM.hook[1] - 0.02, gy, u * u);
      HAND3.s.move(handPq, x, u < 1 ? y : gy + abs(sin(PQ.t * 9)) * 0.06 * Math.max(0, 1 - (PQ.t - 0.6) * 2), lerp(-1.85, -1.4, u)); HAND3.s.rot(handPq, u * 1.4);
      if (PQ.t > 0.8) GL.f.set(1); if (PQ.t > 1.4) { PQ.st = 2; PQ.t = 0; } return; }   // (the same plaque lies where it fell: no swap to another sprite)
    if (PQ.st === 2 && (S.px > EMAX + 6 || S.px < EMAX - 7 || (PQ.t > 7 && abs(S.px - EMAX) > 3))) { PQ.st = 2.8; PQ.t = 0; GL.f.set(0); }   // left lying: the girl picks it up and hangs it herself
    if (PQ.st === 2.8) { const u = sm(clamp((PQ.t - 0.5) / 1.1, 0, 1)), x = lerp(EMAX + 1.7, EM.hook[0], u), y = lerp(g(EMAX + 1.7) + 0.04, EM.hook[1] - 0.02, u);
      if (PQ.t > 0.5) { HAND3.s.move(handPq, x, y, lerp(-1.4, -1.85, u)); HAND3.s.rot(handPq, (1 - u) * 1.4); }
      if (PQ.t > 1.7) { PQ.st = 4; PQ.t = 0; HAND3.s.look(handPq, 0); EM.L.s.look(EM.p, 1); EM.sw.kick(1.2); sfx('ky_plaque', { g: 0.4 }); GL.f.set(2); } return; }
    if (PQ.st === 2.6 && (S.px > EMAX + 4.5 || S.px < EMAX - 6)) { PQ.st = 2.9; PQ.t = 0; notice(S, GL.f.x, 2, 0); }   // walking off with it: it goes back to her in passing
    if (PQ.st === 2.9) { const [hx, hy] = handAt(S), u = sm(clamp(PQ.t / 1.1, 0, 1)); HAND3.s.move(handPq, lerp(hx, EM.hook[0], u), lerp(hy, EM.hook[1] - 0.02, u) + sin(u * Math.PI) * 0.5, lerp(0.15, -1.85, u));
      if (PQ.t > 1.15) { PQ.st = 4; PQ.t = 0; HAND3.s.look(handPq, 0); EM.L.s.look(EM.p, 1); EM.sw.kick(1.2); sfx('ky_plaque', { g: 0.4 }); GL.f.set(2); } return; }
    if (PQ.st === 2.6) { const [hx, hy] = handAt(S), u = sm(Math.min(1, PQ.t / 0.25)); HAND3.s.move(handPq, lerp(EMAX + 1.7, hx, u), lerp(g(EMAX + 1.7) + 0.04, hy - 0.05, u), lerp(-1.4, 0.15, u)); HAND3.s.rot(handPq, 1.4 * (1 - u)); return; }   // lifted from the ground into the hand
    if (PQ.st === 3) { const [hx, hy] = handAt(S), u = sm(clamp((PQ.t - 0.4) / 0.8, 0, 1));
      HAND3.s.move(handPq, lerp(hx, EM.hook[0], u), lerp(hy, EM.hook[1] - 0.02, u), lerp(0.15, -1.85, u));
      if (PQ.t > 1.3) { PQ.st = 4; PQ.t = 0; HAND3.s.look(handPq, 0); EM.L.s.look(EM.p, 1); EM.sw.kick(1.2); sfx('ky_plaque', { g: 0.4 }); GL.f.set(2); S.dogPlayT = 1.3; } return; }
    if (PQ.st === 4) { if (PQ.t > 1.8) GL.f.set(3); if (PQ.t > 2.0) MO.set(1); if (PQ.t > 4.2) { GL.f.set(4); MO.set(2); } if (PQ.t > 7) { GL.f.set(0); MO.set(0); PQ.st = 5; } return; }
    if (PQ.st === 7 && PQ.t > 5) PQ.st = 8;
    if (PQ.st === 6) { const [hx, hy] = handAt(S), u = sm(clamp((PQ.t - 0.3) / 0.8, 0, 1)); HAND3.s.look(handMine, 1); HAND3.s.move(handMine, lerp(hx, EM.hook2[0], u), lerp(hy - 0.05, EM.hook2[1] - 0.02, u), lerp(0.15, -1.85, u));   // our own plaque goes from the hand up onto its hook
      if (PQ.t > 1.2) { PQ.st = 7; PQ.t = 0; HAND3.s.look(handMine, 0); EM.L.s.look(EM.mine, 1); hungMine.kick(1); sfx('ky_plaque', { g: 0.4 }); say('We wrote one of our own and hung it beside hers. Moss watched me write it. I’m not telling either.', 9); MO.set(3); } return; }
  });
  const HAND3 = W.layer(0.16, { cap: 2, dynamic: true, page: 3 }), handPq = HAND3.put('em8', 0, -99, 0.24, { ax: 0.5, ay: 0.9, alpha: 0 }), handMine = HAND3.put('em9', 0, -99, 0.24, { ax: 0.5, ay: 0.9, alpha: 0 }), hungMine = EM.sw2;
  W.interact({ x: EMAX + 1.55, r: 1.6, hint: 'pick up her plaque', y: g(EMAX) + 1.9, z: -1, when: () => PQ.st === 2, onAct: (S) => { PQ.st = 2.5; touch(S, EMAX + 1.7, { busy: 1.1, kneel: 1.0, reach: 0.9 }); setTimeoutGame(0.6, () => { PQ.st = 2.6; PQ.t = 0; }); } });
  W.interact({ x: EMAX + 1.85, r: 0.75, hint: 'hang it back up', y: g(EMAX) + 2.3, z: -1, when: () => PQ.st === 2.6, onAct: (S) => { PQ.st = 3; PQ.t = 0; if (!D.mode) { D.mode = 'pq'; D.t = 0; } touch(S, EM.hook[0], { busy: 1.5, reach: 1.4 }); } });
  W.interact({ x: EMAX + 0.9, r: 1.9, hint: 'hang a plaque of our own', y: g(EMAX) + 2.3, z: -1, when: () => PQ.st === 5 || (PQ.st === 4 && PQ.t > 2.5), onAct: (S) => { if (PQ.st === 4) { GL.f.set(0); MO.set(0); } PQ.st = 6; PQ.t = 0; if (!D.mode) { D.mode = 'pq'; D.t = 0; } touch(S, EM.hook2[0], { busy: 1.4, reach: 1.3 }); } });

  // ---------------- the bell: the striker swings back and booms into it, and the birds lift out of the maples
  W.ticks.push((S, dt) => {
    const st = Math.min(dt, 0.033); STR.v += (-14 * STR.off - 1.6 * STR.v) * st; STR.off += STR.v * st;
    if (STR.pull > 0) { STR.pull -= dt; STR.off = lerp(STR.off, 0.95, ease(dt, 3.2)); STR.v = 0; if (STR.pull <= 0) STR.v = -7.5; }   // drawn far back on its ropes, then let go
    if (STR.off < -0.04 && STR.v < 0 && !STR.hit && STR.armed) { STR.hit = true; STR.armed = false; STR.v = 1.6; STR.off = -0.04; BELL.sw.kick(-0.16); BELLK.shake = 1; sfx('ky_bell', { g: 0.7, rev: 0.4 }); BIRDS.go = true; setTimeoutGame(0.25, () => sfx('ky_birds', { g: 0.5, pan: 0.4 })); S.dogAlert = 3; S.lookX = BELLX + 3; S.lookT = 3.5; BELLK.t = 0; }
    BL.s.rot(STR.i, Math.atan(STR.off / STR.rope)); BELLK.shake = Math.max(0, (BELLK.shake || 0) - dt * 0.7); BL.s.move(BELL.i, BELLX + (0.495 - 0.5) * BF.w + Math.sin(BELLK.t * 47) * 0.028 * BELLK.shake, BY + BF.h * 0.53);   // the log swings about its ropes' top; the bell shudders and sways
    BELLK.t += dt; LIGHTS.s.look(BELLK.i, 0.22 * Math.exp(-BELLK.t * 0.6) * (BELLK.t < 9 ? 1 : 0));
  });
  const BELLK = { t: 99, i: LIGHTS.put('glowW3', BELLX - BF.w * 0.02, BY + 0.08 + BF.h * 0.45, 3.4, { ax: 0.5, ay: 0.5, mode: 1, alpha: 0 }) };
  W.interact({ x: BELLX + 0.27 * BF.w + 0.9, r: 2.0, hint: 'ring the bell', y: g(BELLX) + 2.0, z: -2, once: false, again: 9, onAct: (S) => { { const st = document.getElementById('story'); st.style.opacity = 0; S.storyT = -99; } STR.pull = 1.3; STR.hit = false; STR.armed = true; touch(S, STR.x0 + 0.45, { busy: 1.8, reach: 1.7 }); } });

  // ---------------- the koi: they idle round the pond; a pinch of food and they all come crowding to it
  const KF = { t: 99, x: 0 };
  W.ticks.push((S, dt, T) => {
    KF.t += dt; const feeding = KF.t < 7;
    for (const k of KOI.f) {
      let tx, ty;
      if (feeding) { const q = KOI.f.indexOf(k) * 1.257 + sin(T * 0.5 + k.ph) * 0.4; tx = KF.x + cos(q) * 0.46; ty = KOI.wy - 0.04 * PSQ + sin(q) * 0.11 * PSQ; }
      else { k.a += k.sp * dt; tx = KOI.cx + cos(k.a) * KOI.rx * k.r; ty = KOI.wy - 0.05 * PSQ + sin(k.a) * KOI.ry * k.r; }
      const dx = tx - k.x, dy = (ty - k.y) / PSL, d = Math.hypot(dx, dy), v = Math.min(feeding ? 0.55 : 0.26, d * 1.6);   // it turns toward where it is going and glides along its own heading
      if (d > 0.01) { let dh = Math.atan2(-dy, dx) - k.h; dh = Math.atan2(sin(dh), cos(dh)); k.h += clamp(dh, -1, 1) * ease(dt, feeding ? 3 : 1.6); }
      k.x += cos(k.h) * v * dt; k.y += -sin(k.h) * v * dt * PSL;
      const ex = (k.x - KOI.cx) / 1.12, ey = (k.y - KOI.wy + 0.04 * PSQ) / (0.24 * PSQ), e = Math.hypot(ex, ey); if (e > 1) { k.x = KOI.cx + ex / e * 1.12; k.y = KOI.wy - 0.04 * PSQ + ey / e * 0.24 * PSQ; }
      k.rt -= dt; if (k.rt < 0 && !feeding) { k.rt = 5 + Math.random() * 7; k.upT = 1.8; const r = KOI.rings[(Math.random() * 5) | 0]; r.t = 0; KOI.L.s.move(r.i, k.x, k.y, KOI.z + 0.04); }
      k.upT = Math.max(0, (k.upT || 0) - dt); k.up = lerp(k.up, feeding || k.upT > 0 ? 1 : 0, ease(dt, 2.5));
      const hd = ((Math.round(k.h / (Math.PI * 2) * KOI.HN) % KOI.HN) + KOI.HN) % KOI.HN, tb = [0, 1, 2, 1][((T * (1.2 + v * 5) + k.ph) | 0) % 4], nm = 'koi' + k.kd + '_' + hd + '_' + tb;
      if (nm !== k.fr) { k.fr = nm; KOI.FL.s.frame(k.i, W.F(nm), false); }
      KOI.FL.s.move(k.i, k.x, k.y, KOI.z + 0.01); KOI.FL.s.look(k.i, 0.86 + 0.14 * k.up, 1.14 + 0.16 * k.up);
    }
    for (const r of KOI.rings) { r.t += dt; const u = clamp(r.t / 1.6, 0, 1); KOI.L.s.size(r.i, 0.2 + u * 0.7, (0.2 + u * 0.7) * 0.22 * PSQ); KOI.L.s.look(r.i, u < 1 ? 0.35 * (1 - u) : 0); }
    if (feeding && Math.random() < dt * 3) { const r = KOI.rings[(Math.random() * 5) | 0]; r.t = 0; KOI.L.s.move(r.i, KF.x + (Math.random() - 0.5) * 0.6, KOI.wy - 0.05 * PSQ + (Math.random() - 0.5) * 0.06 * PSQ, KOI.z + 0.04); }
  });
  W.interact({ x: KOIX - 1.5, r: 1.8, hint: 'feed the koi', y: g(KOIX) + 1.7, z: -2, once: false, again: 8, onAct: (S) => {
    touch(S, KOIX - 0.6, { busy: 2.2, kneel: 2.4, reach: 1.6 }); KF.x = KOIX + 0.15; if (!D.mode) { D.mode = 'koi'; D.t = 0; }
    setTimeoutGame(0.5, () => { KF.t = 0; sfx('ky_koi', { g: 0.6 }); setTimeoutGame(1.4, () => sfx('ky_koi', { g: 0.45, rate: 1.1 })); PELL.emit(KF.x, KOI.wy + 0.6, { n: 8, name: 'bits12', spread: 0.3, up: 0.3, vs: 0.6, grav: -2.6, size: 0.04, life: 0.45, drag: 0.4 }); });
  } });

  // ---------------- the attendant sweeping at the top of the steps
  W.ticks.push((S, dt, T) => { PG3.place(161.2 + sin(T * 0.9) * 0.05, g(161.2) - SD['-4.4']); });

  // ---------------- the tunnel's light on the pair: shade inside, a flick of sun as they cross each lit slit's stripe
  W.ticks.push((S, dt) => {
    const inside = inTun(S.px) || inTun(S.px - 0.6) || inTun(S.px + 0.6);
    let m = 0; if (inside) for (const sx of slits) { const d = abs(SLX(sx, 0.2) - S.px); if (d < 0.4) m = Math.max(m, 1 - sstep(0.06, 0.3, d)); }
    const want = inside ? 0.86 + 0.3 * m : 1; S.kyLit = lerp(S.kyLit || 1, want, ease(dt, m > 0.01 ? 22 : 6));
    S.charBright = abs(S.kyLit - 1) < 0.004 && !inside ? undefined : S.kyLit;
  });
  // Moss passes the walker clearly in front of him or clearly behind him, never at his own depth through his legs (not while he is being petted)
  { let side = 0; W.ticks.push((S, dt) => { const d = S.dog, ax = abs(d.x - S.px), want = sstep(1.7, 0.75, ax); if (S.pet > 0 || d.mode === 'pet' || S.sitting || ax > 1.9) { side = 0; return; }
      // (in front no nearer than 0.53: the engine thins out anything nearer than that where it covers the walker)
      if (!side) side = d.z > 0.12 ? 1 : -1; const zt = side > 0 ? 0.53 : -0.85, z0 = side > 0 ? Math.max(d.z, zt * want) : Math.min(d.z, zt * want); d.z += clamp(z0 - d.z, -3 * dt, 3 * dt); }); }
  W.ticks.push((S) => { if (!W._kyRef) W._kyRef = { RK, CT, MK, BIB, PQ, STR, KF, gates, slits, GV, runs, CEIL }; });
}
