;(function(){try{if(typeof window==='undefined')return;window.__nexoraSrc=window.__nexoraSrc||{q:[],reg:function(c,g,s,n){this.q.push(['reg',c,g,s,n]);},regObj:function(g,n){this.q.push(['obj',g,n]);},block:function(){return false;}};window.__nexoraSrcBlock=function(c){try{return !!(window.__nexoraSrc&&window.__nexoraSrc.block&&window.__nexoraSrc.block(c));}catch(e){return false;}};window.__nexoraSpeedMul=window.__nexoraSpeedMul||function(v){try{if(window.__nexoraSrcBlock('speed')&&typeof v==='number'&&isFinite(v)&&v>0&&v<1000){window.__nexoraSpeedMulAt=Date.now();return v*((window.__NEXORA_MOD_CONFIG__||{}).speedMultiplier||1.5);}}catch(e){}return v;};}catch(e){}})();
'use strict';
// =====================================================================
//  Scene rendering: world, zombies/ragdolls, effects, first-person view
// =====================================================================
const VM_SCALE = 0.78;
const COL = {
  m: [0.46, 0.47, 0.5], p: [0.24, 0.24, 0.26], w: [0.46, 0.27, 0.13], s: [0.78, 0.8, 0.84], h: [0.2, 0.17, 0.14], c: [0.24, 0.27, 0.21], b: [0.8, 0.6, 0.25],
};
const TILEK = { m: TX.gunmetal, p: TX.gunmetal, w: TX.wood, s: TX.white, h: TX.cloth, c: TX.cloth, b: TX.gold, g: TX.glow, a: TX.white };
// parts: [x,y,z, hx,hy,hz, colourKey]   (gun-local: x right, y up, z forward)
let GUNS;try{__nexoraSrc.regObj(function(){return GUNS;},'GUNS');}catch(e){}GUNS={
  pistol: { glow: [1, 0.6, 0.2], sight: 0.095, muzzle: [0, 0.055, 0.24], hands: [[0, -0.065, -0.01], [-0.035, -0.07, 0.03]],
    parts: [[0, 0.055, 0.1, 0.028, 0.032, 0.13, 'm'], [0, 0.012, 0.08, 0.026, 0.02, 0.11, 'p'], [0, -0.06, -0.005, 0.024, 0.065, 0.032, 'p'], [0, 0.093, 0.2, 0.004, 0.008, 0.006, 'm'], [0, -0.02, 0.07, 0.02, 0.012, 0.03, 'p'], [0, 0.03, 0.0, 0.03, 0.006, 0.02, 'a']] },
  revolver: { glow: [1, 0.6, 0.2], sight: 0.09, muzzle: [0, 0.06, 0.34], hands: [[0, -0.06, -0.045], [-0.035, -0.065, -0.01]],
    parts: [[0, 0.06, 0.2, 0.02, 0.022, 0.13, 'm'], [0, 0.045, 0.04, 0.038, 0.038, 0.05, 'm'], [0, 0.03, 0.0, 0.024, 0.042, 0.06, 'm'], [0, -0.06, -0.045, 0.024, 0.065, 0.032, 'w'], [0, 0.09, -0.04, 0.008, 0.015, 0.015, 'm'], [0, 0.088, 0.32, 0.004, 0.008, 0.006, 'm'], [0, 0.045, 0.095, 0.04, 0.008, 0.006, 'a']] },
  smg: { glow: [1, 0.6, 0.2], sight: 0.11, muzzle: [0, 0.05, 0.37], hands: [[0, -0.065, -0.03], [0, -0.09, 0.13]],
    parts: [[0, 0.03, 0.08, 0.032, 0.05, 0.18, 'p'], [0, 0.05, 0.3, 0.014, 0.014, 0.06, 'm'], [0, -0.1, 0.13, 0.018, 0.08, 0.024, 'm'], [0, -0.07, -0.03, 0.024, 0.06, 0.03, 'p'], [0, 0.03, -0.17, 0.018, 0.035, 0.07, 'p'], [0, 0.095, 0.05, 0.008, 0.016, 0.03, 'm'], [0, 0.03, 0.2, 0.034, 0.02, 0.01, 'a']] },
  shotgun: { glow: [1, 0.6, 0.2], sight: 0.09, muzzle: [0, 0.06, 0.58], hands: [[0, -0.05, -0.12], [0, -0.01, 0.28]],
    parts: [[0, 0.06, 0.25, 0.022, 0.022, 0.32, 'm'], [0, 0.02, 0.22, 0.02, 0.018, 0.26, 'm'], [0, 0.018, 0.28, 0.034, 0.032, 0.09, 'w'], [0, 0.04, -0.05, 0.032, 0.05, 0.1, 'm'], [0, 0.0, -0.3, 0.028, 0.06, 0.15, 'w'], [0, 0.085, 0.55, 0.005, 0.006, 0.005, 's'], [0, -0.04, -0.12, 0.022, 0.05, 0.03, 'w'], [0, 0.04, 0.05, 0.034, 0.03, 0.008, 'a']] },
  rifle: { glow: [1, 0.6, 0.2], sight: 0.13, muzzle: [0, 0.06, 0.5], hands: [[0, -0.065, -0.04], [0, 0.0, 0.25]],
    parts: [[0, 0.04, 0.04, 0.032, 0.055, 0.17, 'p'], [0, 0.06, 0.36, 0.013, 0.013, 0.13, 'm'], [0, 0.05, 0.25, 0.03, 0.034, 0.1, 'p'], [0, -0.08, 0.1, 0.02, 0.08, 0.035, 'm'], [0, 0.02, -0.23, 0.026, 0.05, 0.11, 'p'], [0, 0.115, 0.04, 0.012, 0.016, 0.05, 'm'], [0, -0.065, -0.04, 0.022, 0.06, 0.028, 'p'], [0, 0.04, 0.17, 0.034, 0.03, 0.008, 'a']] },
  dmr: { glow: [0.3, 0.6, 1], sight: 0.13, muzzle: [0, 0.055, 0.63], hands: [[0, -0.06, -0.05], [0, 0.0, 0.26]],
    parts: [[0, 0.04, 0.02, 0.03, 0.05, 0.18, 'm'], [0, 0.055, 0.42, 0.014, 0.014, 0.2, 'm'], [0, 0.035, 0.25, 0.034, 0.04, 0.12, 'w'], [0, 0.01, -0.27, 0.03, 0.06, 0.15, 'w'], [0, 0.13, 0.04, 0.024, 0.024, 0.13, 'p'], [0, 0.13, 0.175, 0.02, 0.02, 0.004, 'g'], [0, -0.06, 0.06, 0.018, 0.05, 0.03, 'm'], [0, -0.06, -0.05, 0.022, 0.06, 0.028, 'w'], [0, 0.04, 0.16, 0.032, 0.026, 0.008, 'a']] },
  autoshot: { glow: [1, 0.6, 0.2], sight: 0.13, muzzle: [0, 0.07, 0.46], hands: [[0, -0.07, -0.04], [0, -0.01, 0.26]],
    parts: [[0, 0.04, 0.05, 0.04, 0.06, 0.2, 'p'], [0, 0.07, 0.33, 0.02, 0.02, 0.12, 'm'], [0, -0.09, 0.12, 0.05, 0.07, 0.06, 'm'], [0, 0.02, -0.22, 0.03, 0.05, 0.1, 'p'], [0, -0.07, -0.04, 0.024, 0.06, 0.03, 'p'], [0, 0.115, 0.05, 0.01, 0.014, 0.04, 'm'], [0, 0.04, 0.2, 0.042, 0.03, 0.008, 'a']] },
  lmg: { glow: [1, 0.6, 0.2], sight: 0.14, muzzle: [0, 0.06, 0.56], hands: [[0, -0.07, -0.06], [-0.07, -0.08, 0.08]],
    parts: [[0, 0.045, 0.05, 0.045, 0.065, 0.2, 'm'], [0, 0.06, 0.33, 0.035, 0.035, 0.14, 'p'], [0, 0.06, 0.5, 0.014, 0.014, 0.05, 'm'], [-0.07, -0.04, 0.08, 0.035, 0.06, 0.06, 'm'], [-0.035, 0.02, 0.08, 0.012, 0.03, 0.03, 'b'], [0, 0.02, -0.24, 0.032, 0.055, 0.12, 'p'], [0, 0.13, 0.15, 0.012, 0.02, 0.06, 'p'], [0, -0.07, -0.06, 0.024, 0.06, 0.03, 'p'], [0, 0.045, 0.21, 0.047, 0.03, 0.008, 'a']] },
  arc: { glow: [0.35, 0.65, 1], sight: 0.12, muzzle: [0, 0.05, 0.42], hands: [[0, -0.07, -0.04], [0, -0.03, 0.2]],
    parts: [[0, 0.04, 0.06, 0.04, 0.05, 0.16, 'p'], [0, 0.05, 0.14, 0.034, 0.034, 0.01, 'g'], [0, 0.05, 0.2, 0.034, 0.034, 0.01, 'g'], [0, 0.05, 0.26, 0.034, 0.034, 0.01, 'g'], [0.022, 0.05, 0.36, 0.006, 0.006, 0.06, 's'], [-0.022, 0.05, 0.36, 0.006, 0.006, 0.06, 's'], [0, 0.11, -0.04, 0.022, 0.022, 0.07, 'g'], [0, 0.05, 0.2, 0.02, 0.02, 0.12, 'm'], [0, -0.07, -0.04, 0.024, 0.06, 0.03, 'p'], [0, 0.0, -0.18, 0.026, 0.04, 0.08, 'p']] },
  dual: { glow: [1, 0.6, 0.2], sight: 0.1, muzzle: [0, 0.04, 0.27], muzzleL: [-0.38, 0.04, 0.27], hands: [[0, -0.06, -0.01], [-0.38, -0.06, -0.01]],
    parts: [[0, 0.03, 0.07, 0.026, 0.04, 0.13, 'p'], [0, -0.07, 0.03, 0.016, 0.07, 0.02, 'm'], [0, 0.04, 0.22, 0.012, 0.012, 0.04, 'm'], [0, 0.072, 0.06, 0.006, 0.01, 0.03, 'm'], [0, 0.03, 0.14, 0.028, 0.02, 0.008, 'a'],
      [-0.38, 0.03, 0.07, 0.026, 0.04, 0.13, 'p'], [-0.38, -0.07, 0.03, 0.016, 0.07, 0.02, 'm'], [-0.38, 0.04, 0.22, 0.012, 0.012, 0.04, 'm'], [-0.38, 0.03, 0.14, 0.028, 0.02, 0.008, 'a']] },
  launcher: { glow: [1, 0.6, 0.2], sight: 0.14, muzzle: [0, 0.05, 0.42], hands: [[0, -0.07, -0.06], [0, -0.03, 0.22]],
    parts: [[0, 0.05, 0.18, 0.06, 0.06, 0.22, 'm'], [0, 0.05, 0.4, 0.066, 0.066, 0.015, 'a'], [0, 0.03, 0.0, 0.07, 0.07, 0.06, 'm'], [0, 0.0, -0.2, 0.03, 0.05, 0.12, 'w'], [0, -0.07, -0.06, 0.024, 0.06, 0.03, 'p'], [0, 0.13, 0.1, 0.006, 0.03, 0.006, 'm'], [0, 0.05, 0.401, 0.05, 0.05, 0.001, 'p']] },
  rail: { glow: [0.35, 1, 0.85], sight: 0.13, muzzle: [0, 0.05, 0.6], hands: [[0, -0.07, -0.08], [0, -0.04, 0.16]],
    parts: [[0.032, 0.05, 0.3, 0.012, 0.014, 0.3, 'm'], [-0.032, 0.05, 0.3, 0.012, 0.014, 0.3, 'm'], [0, 0.05, 0.25, 0.012, 0.012, 0.26, 'g'], [0, 0.04, -0.02, 0.045, 0.06, 0.13, 'p'], [0, 0.02, -0.22, 0.03, 0.05, 0.1, 'p'], [0, -0.04, 0.12, 0.02, 0.04, 0.05, 'g'], [0, -0.07, -0.08, 0.024, 0.06, 0.03, 'p'], [0, 0.04, 0.1, 0.047, 0.03, 0.008, 'a']] },
  knife: { glow: [1, 1, 1], sight: 0, muzzle: [0, 0, 0.28], hands: [[0, 0, -0.005]],
    parts: [[0, 0, 0, 0.018, 0.022, 0.06, 'p'], [0, 0, 0.065, 0.03, 0.026, 0.008, 'm'], [0, 0.005, 0.17, 0.005, 0.024, 0.1, 's'], [0, 0.0, 0.28, 0.004, 0.012, 0.02, 's'], [0, 0.017, 0.15, 0.006, 0.006, 0.08, 'm']] },
};
// v1.4: every gun wears an open red-dot sight on top. The sight sits above every other part of
// the gun, and aiming lines the eye up with the centre of its window, so the gun never blocks the view.
COL.k = [0.09, 0.09, 0.1]; TILEK.k = TX.gunmetal; TILEK.r = TX.glow;
const RDOT = { hw: 0.024, hh: 0.019, bar: 0.0035, base: 0.006, len: 0.045, dot: 0.0028 };
(function addRedDots() {
  // the old DMR scope tube sat right on the line of sight: the red dot replaces it
  GUNS.dmr.parts = GUNS.dmr.parts.filter(p => !(p[1] === 0.13 && (p[6] === 'p' || p[6] === 'g')));
  for (const k in GUNS) {
    if (k === 'knife') continue;
    const g = GUNS[k], main = g.parts.filter(p => Math.abs(p[0]) < 0.06);
    const top = Math.max(...main.map(p => p[1] + p[4]));
    // mount over the receiver: the part right under the highest point, else z = 0
    const z = k === 'pistol' || k === 'revolver' || k === 'dual' ? 0.06 : k === 'shotgun' ? 0.02 : 0.04;
    const R = RDOT, y0 = top + 0.002, cy = y0 + R.base + R.hh + R.bar;
    g.parts.push(
      [0, y0 + R.base / 2, z, 0.014, R.base / 2, R.len / 2, 'k'],                               // mount base
      [-(R.hw + R.bar), cy, z + R.len / 2 - 0.006, R.bar, R.hh + R.bar, 0.006, 'k'],             // left post
      [(R.hw + R.bar), cy, z + R.len / 2 - 0.006, R.bar, R.hh + R.bar, 0.006, 'k'],              // right post
      [0, cy + R.hh + R.bar, z + R.len / 2 - 0.006, R.hw + 2 * R.bar, R.bar, 0.006, 'k'],        // top bar
      [0, cy - R.hh - R.bar, z + R.len / 2 - 0.006, R.hw + 2 * R.bar, R.bar, 0.006, 'k'],        // bottom bar
      [0, cy, z + R.len / 2 - 0.006, R.dot, R.dot, 0.001, 'r']);                                  // the dot
    g.sight = cy;
  }
})();
const LV_COL = [null, null, [0.3, 0.6, 1], [1, 0.5, 0.1]];
const MYTH_COL = [1, 0.78, 0.3];

function partColors(model, w) {
  const myth = w && w.mythic, lv = w ? w.lv : 1;
  return (k) => {
    if (k === 'g') return [myth ? MYTH_COL : GUNS[model].glow, 0.75];
    if (k === 'r') return [[1, 0.12, 0.08], 1];
    if (k === 'k') return [COL.k, 0];
    if (k === 'a') { if (myth) return [[0.8, 0.4, 1], 1]; const c = LV_COL[Math.min(lv, 3)]; return c ? [c, 0.8] : [COL.m, 0]; }
    if (myth && k === 'm') return [[0.9, 0.7, 0.28], 0.12];
    if (myth && k === 'p') return [[0.28, 0.14, 0.32], 0.05];
    if (myth && k === 's') return [[1, 0.9, 0.6], 0.35];
    return [COL[k], 0];
  };
}

// ---------------- viewmodel transform ----------------
function makeXform(B, eye, off, rx, ry, rz, scale) {
  const cx = Math.cos(rx), sx = Math.sin(rx), cy = Math.cos(ry), sy = Math.sin(ry), cz = Math.cos(rz), sz = Math.sin(rz), k = scale || 1;
  const rot = (v) => {
    const x1 = v[0] * cz - v[1] * sz, y1 = v[0] * sz + v[1] * cz, z1 = v[2];
    const y2 = y1 * cx + z1 * sx, z2 = -y1 * sx + z1 * cx;
    return [x1 * cy + z2 * sy, y2, -x1 * sy + z2 * cy];
  };
  const tw = (v) => [B.R[0] * v[0] + B.U[0] * v[1] + B.F[0] * v[2], B.R[1] * v[0] + B.U[1] * v[1] + B.F[1] * v[2], B.R[2] * v[0] + B.U[2] * v[1] + B.F[2] * v[2]];
  return {
    pt(p) { const r = rot([p[0] * k, p[1] * k, p[2] * k]); const w = tw([r[0] + off[0], r[1] + off[1], r[2] + off[2]]); return [eye[0] + w[0], eye[1] + w[1], eye[2] + w[2]]; },
    vec(v) { return tw(rot([v[0] * k, v[1] * k, v[2] * k])); },
  };
}
function drawParts(Bt, X, parts, colf) {
  for (const p of parts) {
    const c = X.pt(p), [col, e] = colf(p[6]);
    Bt.box(c[0], c[1], c[2], X.vec([p[3], 0, 0]), X.vec([0, p[4], 0]), X.vec([0, 0, p[5]]), col[0], col[1], col[2], e, TILEK[p[6]], 0);
  }
}
function drawHands(Bt, X, hands) {
  hands.forEach((h, i) => {
    const c = X.pt(h); Bt.box(c[0], c[1], c[2], X.vec([0.038, 0, 0]), X.vec([0, 0.045, 0]), X.vec([0, 0, 0.05]), COL.h[0], COL.h[1], COL.h[2], 0, TX.cloth, 0);
    const a = X.pt([h[0], h[1] - 0.03, h[2] - 0.03]), b = X.pt([h[0] + (h[0] < -0.2 ? -0.1 : i === 0 ? 0.1 : -0.12), h[1] - 0.42, h[2] - 0.22]);
    Bt.beam(a, b, 0.042, COL.c, 0, TX.cloth);
  });
}

function vmState() {
  const P = G.P, W = G.W, ads = W.ads;
  const knife = P.cur === 2 || W.knifeT > 0;
  const w = curGun(), model = knife ? 'knife' : (w ? WEAPONS[w.id].model : 'pistol');
  const M = GUNS[model];
  let off, rx = 0, ry = 0, rz = 0;
  if (knife) {
    off = [0.22, -0.22, 0.34]; rx = 0.25; rz = -0.15;
    if (W.knifeT > 0) {
      const p = 1 - W.knifeT / KNIFE.swing, e = p < 0.35 ? p / 0.35 : 1, back = p > 0.6 ? (p - 0.6) / 0.4 : 0;
      const s = e * (1 - back);
      off = [lerp(0.3, -0.18, s), lerp(-0.12, -0.26, s), lerp(0.3, 0.42, Math.sin(s * Math.PI))];
      ry = lerp(0.9, -0.8, s); rz = lerp(-1.1, 0.5, s); rx = lerp(0.6, -0.1, s);
    }
  } else {
    off = [lerp(0.17, 0, ads), lerp(-0.175, -M.sight * VM_SCALE, ads), lerp(0.36, 0.3, ads)];
    rx = W.kickR * 0.12; off[2] -= W.kick * 0.05;
    if (W.reloadT > 0) { const p = 1 - W.reloadT / W.reloadTotal, d = Math.sin(p * Math.PI); off[1] -= 0.12 * d; rx -= 0.6 * d; rz += 0.5 * d; }
    if (P.sprinting) { rx -= 0.3; ry += 0.55; off[0] += 0.03; off[1] -= 0.04; }
  }
  if (W.switchT > 0) { const s = W.switchT / CFG.switchTime; off[1] -= 0.35 * s; rx -= 0.8 * s; }
  const amp = 1 - ads * 0.85;
  off[0] += Math.sin(P.bob) * 0.012 * P.moving * amp + W.swayX * 0.03 * amp;
  off[1] += -Math.abs(Math.cos(P.bob)) * 0.014 * P.moving * amp + W.swayY * 0.03 * amp + Math.sin(G.time * 1.6) * 0.003;
  return { model, M, off, rx, ry, rz, knife, w };
}
function muzzleWorld(B, eye) {
  const v = vmState(), X = makeXform(B, eye, v.off, v.rx, v.ry, v.rz, VM_SCALE);
  const m = v.model === 'dual' && G.W.dual ? v.M.muzzleL : v.M.muzzle; return X.pt(m);
}
function vmWorld(B, eye, local) { const v = vmState(), X = makeXform(B, eye, v.off, v.rx, v.ry, v.rz, VM_SCALE); return X.pt(local); }

// ---------------- zombie bodies ----------------
function drawBody(Bt, p, type, def, s, o) {
  const fl = o.flash > 0, burnK = o.burn ? 0.5 + 0.5 * Math.sin(G.time * 20 + s * 10) : 0;
  const pulse = 0.5 + 0.5 * Math.sin(G.time * 6 + s * 7);
  const glow = o.aff || (o.haste ? [1, 0.15, 0.1] : null), gk = o.aff ? 0.32 : 0.22 * pulse;
  const tint0 = (c) => glow ? [lerp(c[0], glow[0], gk), lerp(c[1], glow[1], gk), lerp(c[2], glow[2], gk)] : c;
  const tint = (c) => { c = tint0(c); return fl ? [lerp(c[0], 1, 0.65), lerp(c[1], 0.95, 0.65), lerp(c[2], 0.9, 0.65)] : o.burn ? [lerp(c[0], 1, 0.4 * burnK), lerp(c[1], 0.45, 0.4 * burnK), c[2] * 0.6] : c; };
  const em = fl ? 0.45 : o.burn ? 0.3 * burnK : glow ? (o.aff ? 0.16 + 0.12 * pulse : 0.2 * pulse) : 0;
  const big = type === 'brute' || type === 'boss' || type === 'shield';
  const player = type === 'player'; // Nexora: badan pemain asli (model+tekstur game), bukan zombie
  const C = def.col, skin = tint(C.skin), shirt = tint(C.shirt), pants = tint(C.pants);
  // v1.7: everything below works on plain numbers and box9/beam6, so drawing a body creates no garbage
  if (!BODY_HANDS) initBodyLists();
  const LH = J.LHIP * 3, RH = J.RHIP * 3, NK = J.NECK * 3, LS = J.LSH * 3, RS = J.RSH * 3, HD = J.HEAD * 3;
  const nk0 = p[NK], nk1 = p[NK + 1], nk2 = p[NK + 2];
  const mh0 = (p[LH] + p[RH]) / 2, mh1 = (p[LH + 1] + p[RH + 1]) / 2, mh2 = (p[LH + 2] + p[RH + 2]) / 2;
  const up0 = (nk0 - mh0) / 2, up1 = (nk1 - mh1) / 2, up2 = (nk2 - mh2) / 2;
  let l = Math.hypot(up0, up1, up2) || 1; const un0 = up0 / l, un1 = up1 / l, un2 = up2 / l;
  let r0 = p[RS] - p[LS], r1 = p[RS + 1] - p[LS + 1], r2 = p[RS + 2] - p[LS + 2];
  const dd = r0 * un0 + r1 * un1 + r2 * un2; r0 -= un0 * dd; r1 -= un1 * dd; r2 -= un2 * dd;
  l = Math.hypot(r0, r1, r2) || 1; const rt0 = r0 / l, rt1 = r1 / l, rt2 = r2 / l;
  const fw0 = rt1 * un2 - rt2 * un1, fw1 = rt2 * un0 - rt0 * un2, fw2 = rt0 * un1 - rt1 * un0;
  const FW = BODY_FW; FW[0] = fw0; FW[1] = fw1; FW[2] = fw2;
  const tw = (big ? 0.25 : type === 'screamer' ? 0.17 : 0.2) * s, td = (type === 'bomber' ? 0.21 : type === 'brute' ? 0.15 : 0.12) * s;
  // box in the body frame: half sizes a, b, c along rt, un, fw
  const bb = (x, y, z, a, b, c, cr, cg, cb, e, tile) => Bt.box9(x, y, z, rt0 * a, rt1 * a, rt2 * a, un0 * b, un1 * b, un2 * b, fw0 * c, fw1 * c, fw2 * c, cr, cg, cb, e, tile, 0);
  const c0 = mh0 + up0, c1 = mh1 + up1, c2 = mh2 + up2;
  Bt.box9(c0, c1, c2, rt0 * tw, rt1 * tw, rt2 * tw, up0 * 1.08, up1 * 1.08, up2 * 1.08, fw0 * td, fw1 * td, fw2 * td, shirt[0], shirt[1], shirt[2], em, TX.cloth, 0);
  bb(mh0, mh1, mh2, 0.16 * s, 0.09 * s, 0.11 * s, pants[0], pants[1], pants[2], em, TX.cloth);
  if (player) {
    // rompi taktis pemain asli: panel depan gelap + tali + kantong + aksen skin (tekstur cloth asli)
    const vest = tint(def.col.vest || [0.16, 0.17, 0.15]), acc = tint(def.col.accent || shirt);
    bb(c0 + fw0 * (td + 0.012 * s), c1 + fw1 * (td + 0.012 * s), c2 + fw2 * (td + 0.012 * s), tw * 0.82, 0.20 * s, 0.018 * s, vest[0], vest[1], vest[2], em, TX.cloth);
    for (let k = -1; k <= 1; k += 2) bb(c0 + fw0 * (td + 0.035 * s) + rt0 * k * 0.09 * s, c1 + fw1 * (td + 0.035 * s) + un1 * 0.02 * s, c2 + fw2 * (td + 0.035 * s) + rt2 * k * 0.09 * s, 0.055 * s, 0.075 * s, 0.02 * s, vest[0] * 1.35, vest[1] * 1.35, vest[2] * 1.35, em, TX.cloth);
    bb(c0 + fw0 * (td + 0.04 * s), c1 + fw1 * (td + 0.04 * s) + un1 * 0.17 * s, c2 + fw2 * (td + 0.04 * s), tw * 0.82, 0.022 * s, 0.012 * s, acc[0], acc[1], acc[2], 0.35, TX.cloth);
    bb(c0 - fw0 * (td + 0.012 * s), c1 - fw1 * (td + 0.012 * s), c2 - fw2 * (td + 0.012 * s), tw * 0.78, 0.19 * s, 0.018 * s, vest[0], vest[1], vest[2], em, TX.cloth); // ransel belakang
  } else {
    // ribs / wound detail (musuh saja)
    bb(c0 + fw0 * td * 1.01 + rt0 * 0.06 * s, c1 + fw1 * td + un1 * 0.04 * s, c2 + fw2 * td * 1.01 + rt2 * 0.06 * s, 0.06 * s, 0.07 * s, 0.01 * s, 0.45, 0.06, 0.05, em, TX.blood);
  }
  if (!o.headless) {
    let h0 = p[HD] - nk0, h1 = p[HD + 1] - nk1, h2 = p[HD + 2] - nk2; l = Math.hypot(h0, h1, h2) || 1; const hu0 = h0 / l, hu1 = h1 / l, hu2 = h2 / l;
    const d2 = rt0 * hu0 + rt1 * hu1 + rt2 * hu2; let q0 = rt0 - hu0 * d2, q1 = rt1 - hu1 * d2, q2 = rt2 - hu2 * d2; l = Math.hypot(q0, q1, q2) || 1;
    const hr0 = q0 / l, hr1 = q1 / l, hr2 = q2 / l;
    const hf0 = hr1 * hu2 - hr2 * hu1, hf1 = hr2 * hu0 - hr0 * hu2, hf2 = hr0 * hu1 - hr1 * hu0, hs = type === 'boss' ? 0.9 : 1;
    // box in the head frame
    const hb = (x, y, z, a, b, c, cr, cg, cb, e, tile) => Bt.box9(x, y, z, hr0 * a, hr1 * a, hr2 * a, hu0 * b, hu1 * b, hu2 * b, hf0 * c, hf1 * c, hf2 * c, cr, cg, cb, e, tile, 0);
    const k0 = p[HD] + hu0 * 0.02 * s, k1 = p[HD + 1] + hu1 * 0.02 * s, k2 = p[HD + 2] + hu2 * 0.02 * s;
    hb(k0, k1, k2, 0.12 * s * hs, 0.14 * s * hs, 0.13 * s * hs, skin[0], skin[1], skin[2], em, TX.skin);
    if (player) {
      // rambut asli + mata manusia (putih + pupil gelap + alis), bukan mata menyala zombie
      const hair = tint(def.col.hair || [0.16, 0.11, 0.07]);
      hb(k0 + hu0 * 0.115 * s - hf0 * 0.015 * s, k1 + hu1 * 0.115 * s - hf1 * 0.015 * s, k2 + hu2 * 0.115 * s - hf2 * 0.015 * s, 0.125 * s, 0.045 * s, 0.135 * s, hair[0], hair[1], hair[2], em, TX.cloth);
      hb(k0 - hf0 * 0.115 * s, k1 - hf1 * 0.115 * s, k2 - hf2 * 0.115 * s, 0.125 * s, 0.12 * s, 0.025 * s, hair[0], hair[1], hair[2], em, TX.cloth);
      for (let k = -1; k <= 1; k += 2) {
        hb(k0 + hf0 * 0.132 * s + hr0 * k * 0.05 * s + hu0 * 0.03 * s, k1 + hf1 * 0.132 * s + hr1 * k * 0.05 * s + hu1 * 0.03 * s, k2 + hf2 * 0.132 * s + hr2 * k * 0.05 * s + hu2 * 0.03 * s,
          0.024 * s, 0.015 * s, 0.008 * s, 0.92, 0.92, 0.9, 0, TX.white);
        hb(k0 + hf0 * 0.14 * s + hr0 * k * 0.05 * s + hu0 * 0.03 * s, k1 + hf1 * 0.14 * s + hr1 * k * 0.05 * s + hu1 * 0.03 * s, k2 + hf2 * 0.14 * s + hr2 * k * 0.05 * s + hu2 * 0.03 * s,
          0.009 * s, 0.009 * s, 0.006 * s, 0.05, 0.04, 0.04, 0, TX.white);
        hb(k0 + hf0 * 0.135 * s + hr0 * k * 0.052 * s + hu0 * 0.062 * s, k1 + hf1 * 0.135 * s + hr1 * k * 0.052 * s + hu1 * 0.062 * s, k2 + hf2 * 0.135 * s + hr2 * k * 0.052 * s + hu2 * 0.062 * s,
          0.028 * s, 0.007 * s, 0.008 * s, hair[0], hair[1], hair[2], 0, TX.cloth);
      }
    } else {
    const ec = o.haste ? HASTE_EYE : o.aff || def.col.eye, eo = o.dead ? 0.15 : 1;
    for (let k = -1; k <= 1; k += 2)
      hb(k0 + hf0 * 0.13 * s + hr0 * k * 0.05 * s + hu0 * 0.03 * s, k1 + hf1 * 0.13 * s + hr1 * k * 0.05 * s + hu1 * 0.03 * s, k2 + hf2 * 0.13 * s + hr2 * k * 0.05 * s + hu2 * 0.03 * s,
        0.022 * s, 0.016 * s, 0.01 * s, ec[0] * eo, ec[1] * eo, ec[2] * eo, o.dead ? 0 : 1, TX.white);
    }
    hb(k0 - hu0 * 0.11 * s + hf0 * 0.04 * s, k1 - hu1 * 0.11 * s + hf1 * 0.04 * s, k2 - hu2 * 0.11 * s + hf2 * 0.04 * s, 0.085 * s, 0.035 * s, 0.09 * s, skin[0] * 0.7, skin[1] * 0.65, skin[2] * 0.6, em, TX.skin);
    const m0 = k0 - hu0 * 0.07 * s + hf0 * 0.125 * s, m1 = k1 - hu1 * 0.07 * s + hf1 * 0.125 * s, m2 = k2 - hu2 * 0.07 * s + hf2 * 0.125 * s;
    if (type === 'screamer' && !o.dead) { const k = o.scream || 0; hb(m0, m1 - hu1 * 0.02 * s * k, m2, (0.05 + 0.02 * k) * s, (0.025 + 0.05 * k) * s, 0.012 * s, 0.6 + 0.4 * k, 0.12, 0.1, 0.3 + 0.7 * k, TX.glow); }
    else if (player) hb(m0, m1, m2, 0.038 * s, 0.008 * s, 0.008 * s, 0.42, 0.24, 0.2, 0, TX.skin);
    else hb(m0, m1, m2, 0.05 * s, 0.02 * s, 0.01 * s, 0.12, 0.02, 0.02, 0, TX.blood);
    if (type === 'boss') {
      const HF = BODY_HF; HF[0] = hf0; HF[1] = hf1; HF[2] = hf2;
      for (let i = -2; i <= 2; i++) {
        const b0 = k0 + hu0 * 0.13 * s + hr0 * i * 0.045 * s, b1 = k1 + hu1 * 0.13 * s + hr1 * i * 0.045 * s, b2 = k2 + hu2 * 0.13 * s + hr2 * i * 0.045 * s, tl = (0.12 + (2 - Math.abs(i)) * 0.06) * s;
        Bt.beam6(b0, b1, b2, b0 + hu0 * tl, b1 + hu1 * tl, b2 + hu2 * tl, 0.014 * s, 0.014 * s, CROWN_COL, 0.5, TX.bone, HF);
      }
    }
  } else {
    bb(nk0, nk1 + 0.03 * s, nk2, 0.07 * s, 0.04 * s, 0.07 * s, 0.5, 0.03, 0.03, 0.1, TX.blood);
  }
  const lk = s * (big ? 1.35 : type === 'screamer' ? 0.8 : 1);
  for (let i = 0; i < LIMBS.length; i++) {
    const L = LIMBS[i], a = L[0] * 3, b = L[1] * 3, c = L[3] === 'skin' ? skin : L[3] === 'shirt' ? shirt : pants, t = L[2] * lk;
    Bt.beam6(p[a], p[a + 1], p[a + 2], p[b], p[b + 1], p[b + 2], t, t, c, em, L[3] === 'skin' ? TX.skin : TX.cloth, FW);
  }
  for (const j of BODY_HANDS) { const h = j * 3; const gc = player ? tint(def.col.glove || COL.h) : skin; bb(p[h], p[h + 1], p[h + 2], 0.05 * s, 0.06 * s, 0.05 * s, gc[0], gc[1], gc[2], em, player ? TX.cloth : TX.skin); }
  for (const j of BODY_FEET) { const f = j * 3, k = 0.11 * s;
    Bt.box9(p[f] + fw0 * 0.05 * s, p[f + 1], p[f + 2] + fw2 * 0.05 * s, rt0 * 0.06 * s, rt1 * 0.06 * s, rt2 * 0.06 * s, 0, 0.04 * s, 0, fw0 * k, 0, fw2 * k, player ? (def.col.boot || [0.18,0.15,0.12])[0] : 0.15, player ? (def.col.boot || [0.18,0.15,0.12])[1] : 0.13, player ? (def.col.boot || [0.18,0.15,0.12])[2] : 0.11, em, TX.cloth, 0); }
  // archetype extras
  if (type === 'courier') { // the chest strapped to its back
    const x = c0 - fw0 * (td + 0.15 * s), y = c1 + 0.02 * s, z = c2 - fw2 * (td + 0.15 * s);
    bb(x, y, z, 0.2 * s, 0.17 * s, 0.14 * s, 0.6, 0.4, 0.2, 0.05, TX.wood);
    bb(x + un0 * 0.13 * s, y + un1 * 0.13 * s, z + un2 * 0.13 * s, 0.21 * s, 0.03 * s, 0.15 * s, 1, 0.8, 0.35, 0.7, TX.gold);
  }
  if (big) for (const sh of BODY_SHOULDERS) { const q = sh * 3; bb(p[q] + un0 * 0.05 * s, p[q + 1] + 0.05 * s, p[q + 2] + un2 * 0.05 * s, 0.11 * s, 0.06 * s, 0.12 * s, 0.4, 0.33, 0.28, em, TX.metal); }
  if (type === 'spitter' && !o.headless) { const sacG = o.dead ? 0.2 : 0.8 + 0.2 * Math.sin(G.time * 6); bb(nk0 + fw0 * 0.1 * s, nk1 - 0.04 * s, nk2 + fw2 * 0.1 * s, 0.1 * s, 0.08 * s, 0.08 * s, 0.55, 0.9, 0.2, sacG, TX.skin); }
  if (type === 'bomber') {
    const blink = o.fuse > 0 && Math.sin(G.time * 40) > 0;
    for (const q of BOMBER_PUS)
      bb(c0 + rt0 * q[0] * s + un0 * q[1] * s + fw0 * td * 1.05, c1 + un1 * q[1] * s + fw1 * td, c2 + rt2 * q[0] * s + un2 * q[1] * s + fw2 * td * 1.05,
        0.05 * s, 0.05 * s, 0.04 * s, 1, blink ? 1 : 0.55, blink ? 0.9 : 0.1, o.dead ? 0.1 : 0.9, TX.glow);
  }
}
const BODY_FW = [0, 0, 1], BODY_HF = [0, 0, 1], HASTE_EYE = [1, 0.12, 0.08], CROWN_COL = [1, 0.85, 0.75];
let BODY_HANDS, BODY_FEET, BODY_SHOULDERS;   // filled in once J exists (see initBodyLists)
function initBodyLists() { BODY_HANDS = [J.LHA, J.RHA]; BODY_FEET = [J.LFT, J.RFT]; BODY_SHOULDERS = [J.LSH, J.RSH]; }

// a living zombie: body + v1.3 extras (bulwark door, elite ring and crystals, tunnelling mound)
function drawEnemy(D, e) {
  if ((e.sub || 0) > 0.92) { // underground: only a moving mound of dirt shows
    if (e.dig === 'under' || e.dig === 'warn') {
      const k = e.dig === 'warn' ? 1.3 + 0.2 * Math.sin(G.time * 30) : 1;
      D.ybox(e.x, 0.06 * k, e.z, 0.4 * k, 0.07 * k, 0.55 * k, e.face, [0.36, 0.28, 0.19], 0, TX.dirt);
      D.ybox(e.x, 0.025, e.z, 0.6 * k, 0.025, 0.75 * k, e.face, [0.28, 0.22, 0.15], 0, TX.dirt);
    }
    return;
  }
  const ac = e.aff ? AFF_COL[e.aff[0]] : null;
  drawBody(D, e.J, e.type, e.def, e.scale, { flash: e.flash, burn: e.burnT > 0, fuse: e.fuse, aff: ac, haste: e.hasteT > 0, scream: e.scrW > 0 ? 1 - e.scrW / e.def.scream.wind : 0 });
  if (e.type === 'shield' && !e.crawl) drawShield(D, e);
  if (e.aff) {
    const s = e.scale, h = e.J, pulse = 0.6 + 0.4 * Math.sin(G.time * 5 + e.seed);
    D.ybox(e.x, 0.03, e.z, 0.62 * s, 0.01, 0.62 * s, G.time * 1.5, ac, 0.8 * pulse, TX.glow);
    e.aff.forEach((a, i) => D.ybox(h[0] + (i - (e.aff.length - 1) / 2) * 0.24 * s, h[1] + 0.4 * s + Math.sin(G.time * 3 + i) * 0.04, h[2], 0.06 * s, 0.1 * s, 0.06 * s, G.time * 3, AFF_COL[a], 1, TX.glow));
  }
}
function drawShield(D, e) {
  const s = e.scale; let S = shieldBox(e);
  if (!S) { // knocked aside: hangs off to the right, turned edge-on
    const a = e.face + 1.25, f = [Math.sin(a), 0, Math.cos(a)], r = [Math.cos(a), 0, -Math.sin(a)], o = e.face + 1.1;
    S = { c: [e.x + Math.sin(o) * 0.75 * s, 0.95 * s, e.z + Math.cos(o) * 0.75 * s], f, r, h: [0.5 * s, 0.8 * s, 0.05 * s] };
  }
  const { c, f, r, h } = S, sc = (v, k) => [v[0] * k, v[1] * k, v[2] * k];
  D.box(c[0], c[1], c[2], sc(r, h[0]), [0, h[1], 0], sc(f, h[2]), 0.42, 0.44, 0.46, 0, TX.metal, 0);
  const fr = h[2] + 0.004;
  D.box(c[0] + f[0] * fr, c[1] - 0.55 * s, c[2] + f[2] * fr, sc(r, h[0] * 0.92), [0, 0.07 * s, 0], sc(f, 0.004), 0.9, 0.75, 0.2, 0.1, TX.hazard, 0);
  D.box(c[0] + f[0] * fr, c[1] + 0.5 * s, c[2] + f[2] * fr, sc(r, 0.2 * s), [0, 0.035 * s, 0], sc(f, 0.004), 0.05, 0.04, 0.04, 0, TX.white, 0);   // view slit
}

// ---------------- main render ----------------
const SCN = { lights: [], view: null, proj: null, vp: null };
function render(dt) {
  const P = G.P, L = G.L; if (!P || !L) return;
  const th = L.theme;
  const B = camBasis(P), eye = eyePos(P);
  if (G.fx.shake > 0.001) { const s = G.fx.shake * 0.06; eye[0] += rnd(-s, s); eye[1] += rnd(-s, s); eye[2] += rnd(-s, s); }
  let F = B.F;
  if (P.dead) { const k = Math.min(1, P.deadT); F = norm3([F[0], F[1] - 0.5 * k, F[2]]); }
  const W = G.W, w = G.state === 'title' ? null : curGun();
  let zoom = 1; if (w && W.ads > 0) { const m = WEAPONS[w.id].model; zoom = lerp(1, m === 'dmr' || m === 'rail' ? 0.42 : 0.62, W.ads); } // Nexora: ADS zoom 80->~50 FOV
  const fov = (SET.fov * zoom + G.fx.fovKick) * Math.PI / 180;
  const aspect = R.lw / R.lh;
  const proj = mat4Persp(fov, aspect, 0.05, 120), view = mat4View(eye, F);
  SCN.proj = proj; SCN.view = view;
  // lights
  // only rooms that can be seen from here are drawn, and only their lamps are used
  const vis = visibleRooms(L, eye[0], eye[2]); G.visRooms = vis;
  const Ls = [];
  for (const l of G.dlights.slice(-3)) { const k = Math.min(1, Math.max(0, l.life / l.max)); Ls.push({ x: l.x, y: l.y, z: l.z, r: Math.min(l.r, 1) * k, g: Math.min(l.g, 1) * k, b: Math.min(l.b, 1) * k, rad: Math.min(l.rad, 7), d: -1 }); } // Nexora cap dynamic lights
  for (const l of G.lights) {
    if (vis && !vis.has(l.room)) continue;
    if (l.bo != null && L.rooms[l.bo].state !== 'cleared') continue;   // Blackout room: power is off until it is cleared
    const d = Math.hypot(l.x - eye[0], l.z - eye[2]); if (d < 40 + l.rad * 0.5) Ls.push(Object.assign({ d: d - l.rad * 0.5 }, l));
  }
  Ls.sort((a, b) => a.d - b.d);
  const flc = G.state === 'title' ? [0, 0, 0] : [0.95, 0.88, 0.7];
  const cr = G.curRoom, dark = cr && cr.variant === 'blackout' && cr.state !== 'cleared' && G.state !== 'title';
  G.ambK = lerp(G.ambK == null ? 1 : G.ambK, dark ? CFG.variant.blackout.amb : 1, Math.min(1, dt * 3));
  const amb = [th.amb[0] * G.ambK, th.amb[1] * G.ambK, th.amb[2] * G.ambK];
  R.begin({ eye, view, proj, fogC: th.fog, fogD: th.fogD, amb, lights: Ls.slice(0, 8), flDir: F, flC: flc });
  drawLevel(G.mesh, vis);
  // ---- dynamic world ----
  const D = G.dyn; D.reset();
  drawDoors(D);
  drawStations(D);
  drawVariants(D); drawBossFx(D);
  for (const e of G.enemies) drawEnemy(D, e);
  for (const c of G.corpses) drawBody(D, c.p, c.type, c.def, c.scale, { headless: c.headless, burn: c.burn > 0, dead: true });
  for (const k of G.pickups) {
    const blink = k.life - k.t < 5 && Math.sin(G.time * 18) > 0; if (blink) continue;
    const y = k.by + Math.sin(G.time * 3 + k.x) * 0.06, a = G.time * 2;
    if (k.kind === 'chest') {
      D.ybox(k.x, y + 0.05, k.z, 0.32, 0.2, 0.22, a * 0.4, [0.75, 0.5, 0.25], 0.15, TX.wood);
      D.ybox(k.x, y + 0.27, k.z, 0.34, 0.04, 0.24, a * 0.4, [1, 0.8, 0.35], 0.6, TX.gold);
      D.ybox(k.x, 0.02, k.z, 0.55, 0.01, 0.55, a * 0.5, [1, 0.8, 0.3], 0.9, TX.glow);
      continue;
    }
    if (k.kind === 'ammo') D.ybox(k.x, y, k.z, 0.22, 0.14, 0.16, a, [1, 1, 1], 0.25, TX.ammo);
    else D.ybox(k.x, y, k.z, 0.18, 0.18, 0.18, a, [1, 1, 1], 0.35, TX.health);
    D.ybox(k.x, 0.02, k.z, 0.35, 0.01, 0.35, a * 0.5, k.kind === 'ammo' ? [1, 0.85, 0.2] : [1, 0.25, 0.25], 0.8, TX.glow);
  }
  for (const p of G.parts) { const s = p.s * (p.e ? Math.max(0.2, p.life / p.max) : 1); D.cube(p.x, p.y, p.z, s, s, s, p.c, p.e, p.e ? TX.glow : TX.white); }
  for (const c of G.casings) D.ybox(c.x, c.y, c.z, c.sh ? 0.012 : 0.008, c.sh ? 0.012 : 0.008, c.sh ? 0.03 : 0.018, c.life * 9, c.sh ? [0.7, 0.1, 0.1] : [0.85, 0.65, 0.25], 0.2, TX.gold);
  for (const h of G.holes) { const t = h.n; D.box(h.x, h.y, h.z, t[0] ? [0.004, 0, 0] : [0.05, 0, 0], t[1] ? [0, 0.004, 0] : [0, 0.05, 0], t[2] ? [0, 0, 0.004] : [0, 0, 0.05], 0.05, 0.05, 0.05, 0, TX.white, 0); }
  for (const d of G.decals) D.box(d.x, 0.006 + (d.s * 0.001), d.z, [d.s, 0, 0], [0, 0.002, 0], [0, 0, d.s * 0.8], d.c[0], d.c[1], d.c[2], 0, TX.blood, 0);
  for (const t of G.tracers) { const k = t.life / t.max; D.beam(t.a, t.b, t.w * (0.5 + k), t.c, 1, TX.glow); }
  for (const p of G.projs) {
    if (p.kind === 'hgren') {
      D.ybox(p.x, p.y, p.z, 0.07, 0.09, 0.07, p.spin, [0.3, 0.36, 0.24], 0.05, TX.metal);
      const blink = Math.sin(G.time * (p.fuse < 0.6 ? 40 : 14)) > 0;
      D.cube(p.x, p.y + 0.1, p.z, 0.025, 0.02, 0.025, blink ? [1, 0.25, 0.1] : [0.3, 0.05, 0.05], blink ? 1 : 0.2, TX.glow);
    } else if (p.kind === 'acid') D.cube(p.x, p.y, p.z, p.big ? 0.16 : 0.1, p.big ? 0.16 : 0.1, p.big ? 0.16 : 0.1, [0.5, 1, 0.25], 1, TX.glow);
    else D.ybox(p.x, p.y, p.z, 0.06, 0.06, 0.1, Math.atan2(p.vx, p.vz), [0.35, 0.4, 0.3], 0.1, TX.metal);
  }
  R.draw(D, true);
  // ---- first-person view model ----
  if (G.state !== 'title' && !P.dead && G.state !== 'lift') {
    const V = G.vmB; V.reset();
    const v = vmState(), X = makeXform(B, eye, v.off, v.rx, v.ry, v.rz, VM_SCALE);
    const colf = partColors(v.model, v.knife ? P.knife : v.w);
    drawParts(V, X, v.M.parts, colf);
    drawHands(V, X, v.M.hands);
    if (v.model === 'dual') drawHands(V, X, [v.M.hands[1]]);
    if (v.knife && P.knife.mythic) { const c = X.pt([0, 0.005, 0.17]); V.box(c[0], c[1], c[2], X.vec([0.008, 0, 0]), X.vec([0, 0.03, 0]), X.vec([0, 0, 0.11]), 0.75, 0.45, 1, 1, TX.glow, 0); }
    if (W.flashT > 0 && !v.knife) {
      const m = v.model === 'dual' && W.dual ? v.M.muzzleL : v.M.muzzle;
      const myth = v.w && v.w.mythic; const fc = myth ? [1, 0.85, 0.4] : v.model === 'arc' ? [0.5, 0.8, 1] : v.model === 'rail' ? [0.5, 1, 0.9] : [1, 0.78, 0.35];
      const k = Math.min(1.35, 1 + (WEAPONS[v.w.id].pellets > 1 ? 0.35 : 0) + (WEAPONS[v.w.id].recoil > 4 ? 0.2 : 0));
      for (let i = 0; i < 3; i++) {
        const X2 = makeXform(B, eye, v.off, v.rx, v.ry, v.rz + Math.random() * 3, VM_SCALE);
        const c = X2.pt([m[0], m[1], m[2] + 0.05 * k]);
        const sz = rnd(0.6, 1.1) * k;
        V.box(c[0], c[1], c[2], X2.vec([0.05 * sz, 0, 0]), X2.vec([0, 0.012 * sz, 0]), X2.vec([0, 0, 0.07 * sz]), fc[0], fc[1], fc[2], 1, TX.glow, 0);
      }
    }
    // kick: a boot swings up into view from below; throw: a grenade in the off hand
    if (W.kickAnim > 0) {
      const k = 1 - W.kickAnim / 0.32, out = Math.sin(Math.min(1, k * 1.6) * Math.PI);
      const BX = { pt: (q) => [eye[0] + B.R[0] * q[0] + B.U[0] * q[1] + B.F[0] * q[2], eye[1] + B.R[1] * q[0] + B.U[1] * q[1] + B.F[1] * q[2], eye[2] + B.R[2] * q[0] + B.U[2] * q[1] + B.F[2] * q[2]],
        vec: (q) => [B.R[0] * q[0] + B.U[0] * q[1] + B.F[0] * q[2], B.R[1] * q[0] + B.U[1] * q[1] + B.F[1] * q[2], B.R[2] * q[0] + B.U[2] * q[1] + B.F[2] * q[2]] };
      const c = BX.pt([0.04, -0.75 + out * 0.42, 0.25 + out * 0.4]);
      V.box(c[0], c[1], c[2], BX.vec([0.08, 0, 0]), BX.vec([0, 0.07, 0]), BX.vec([0, 0, 0.17]), 0.18, 0.15, 0.12, 0, TX.cloth, 0);
      const s2 = BX.pt([0.04, -0.95 + out * 0.3, 0.05 + out * 0.2]);
      V.beam(s2, c, 0.07, [0.22, 0.22, 0.25], 0, TX.cloth, B.F);
    }
    if (W.throwAnim > 0) {
      const k = 1 - W.throwAnim / 0.35, X3 = makeXform(B, eye, [-0.2, -0.18 + Math.sin(k * Math.PI) * 0.12, 0.35 + k * 0.2], -k * 1.2, 0, 0, VM_SCALE);
      if (k < 0.55) { const c = X3.pt([0, 0, 0]); V.box(c[0], c[1], c[2], X3.vec([0.035, 0, 0]), X3.vec([0, 0.045, 0]), X3.vec([0, 0, 0.035]), 0.3, 0.36, 0.24, 0, TX.metal, 0); }
      drawHands(V, X3, [[0, -0.03, -0.03]]);
    }
    R.clearDepth(); R.setProj(mat4Persp(58 * Math.PI / 180 * lerp(1, 0.82, W.ads), aspect, 0.01, 10)); R.fogOn(false);
    R.gl.uniform3fv(R.u.uAmb, [th.amb[0] * 1.5 + 0.22, th.amb[1] * 1.5 + 0.21, th.amb[2] * 1.5 + 0.2]);
    R.draw(V, false);
  }
  R.end({ dmg: G.fx.dmg, fade: G.fx.fade, flash: G.fx.flash, flashC: G.fx.flashC });
  // world-space labels (DOM)
  buildLabels(eye, proj, view);
}

function roomColorHex(r) {
  if (r.type === 'combat') return r.state === 'cleared' ? ROOM_COL.cleared : ROOM_COL.combat;
  if (r.type === 'exit') return r.state === 'cleared' ? ROOM_COL.exitOpen : ROOM_COL.exit;
  return ROOM_COL[r.type];
}
function hex2rgb(h) { const n = parseInt(h.slice(1), 16); return [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255]; }
function drawDoors(D) {
  const L = G.L;
  for (const d of L.doors) {
    const A = L.rooms[d.a], Bm = L.rooms[d.b];
    // lamps: on A's wall face shows B's colour and vice versa
    const ca = hex2rgb(roomColorHex(Bm)), cb = hex2rgb(roomColorHex(A));
    if (d.horiz) { D.cube(d.bx - 1.06, 3.45, d.bz, 0.03, 0.09, 0.35, ca, 1, TX.glow); D.cube(d.bx + 1.06, 3.45, d.bz, 0.03, 0.09, 0.35, cb, 1, TX.glow); }
    else { D.cube(d.bx, 3.45, d.bz - 1.06, 0.35, 0.09, 0.03, ca, 1, TX.glow); D.cube(d.bx, 3.45, d.bz + 1.06, 0.35, 0.09, 0.03, cb, 1, TX.glow); }
    if (d.closed < 0.01) continue;
    const yo = -(1 - d.closed) * 3.05;
    for (let i = 0; i < 7; i++) {
      const o = -1.8 + i * 0.6;
      if (d.horiz) D.cube(d.bx, 1.5 + yo, d.bz + o, 0.05, 1.5, 0.05, [0.35, 0.33, 0.32], 0, TX.metal);
      else D.cube(d.bx + o, 1.5 + yo, d.bz, 0.05, 1.5, 0.05, [0.35, 0.33, 0.32], 0, TX.metal);
    }
    for (const y of [0.5, 2.6]) { if (d.horiz) D.cube(d.bx, y + yo, d.bz, 0.07, 0.06, 2.0, [0.6, 0.12, 0.08], 0.5, TX.metal); else D.cube(d.bx, y + yo, d.bz, 2.0, 0.06, 0.07, [0.6, 0.12, 0.08], 0.5, TX.metal); }
  }
}
function drawGunWorld(D, id, x, y, z, a, scale, w) {
  const model = WEAPONS[id].model, M = GUNS[model];
  const c = Math.cos(a), s = Math.sin(a);
  const B = { R: [c, 0, -s], U: [0, 1, 0], F: [s, 0, c] };
  const X = makeXform(B, [x, y, z], [0, 0, 0], 0, 0, 0, scale);
  drawParts(D, X, M.parts, partColors(model, w || { lv: 1, mythic: false }));
}
function drawStations(D) {
  const L = G.L, P = G.P;
  for (const r of L.rooms) {
    if (Math.abs(r.cx - P.x) > 34 || Math.abs(r.cz - P.z) > 34 || (G.visRooms && !G.visRooms.has(r.id))) continue;
    for (const s of r.stations) {
      if (s.kind === 'ped') drawGunWorld(D, s.wid, s.x, 1.5 + Math.sin(G.time * 2 + s.x) * 0.05, s.z, G.time * 0.9 + s.x, 2.2);
      else if (s.kind === 'bench') { const g = 0.6 + 0.4 * Math.sin(G.time * 3); D.cube(s.x + 0.4, 1.38, s.z - 0.1, 0.12, 0.02, 0.04, [1, 0.45, 0.1], g, TX.glow); }
      else if (s.kind === 'shrine') {
        const y = 1.75 + Math.sin(G.time * 1.5) * 0.12, a = G.time * 0.8;
        D.ybox(s.x, y, s.z, 0.2, 0.36, 0.2, a, [0.9, 0.7, 0.3], 0.45, TX.gold);
        D.ybox(s.x, y, s.z, 0.16, 0.5, 0.16, -a * 1.3 + 0.7, [0.75, 0.45, 1], 1, TX.glow);
        for (let i = 0; i < 6; i++) { const b = G.time * 1.2 + i * Math.PI / 3; D.cube(s.x + Math.cos(b) * 0.9, y + Math.sin(b * 2) * 0.2, s.z + Math.sin(b) * 0.9, 0.04, 0.04, 0.04, [1, 0.85, 0.4], 1, TX.glow); }
        if (Math.random() < 0.15) G.parts.push(mkPart(s.x + rnd(-0.8, 0.8), 1.0, s.z + rnd(-0.8, 0.8), 0, rnd(0.5, 1.2), 0, 1.2, 0.025, [1, 0.8, 0.3], 1, -0.2));
      } else if (s.kind === 'merchant') drawMerchant(D, s);
      else if (s.kind === 'lift') {
        const open = L.rooms[L.exitId].state === 'cleared', k = 0.5 + 0.5 * Math.sin(G.time * 4);
        const c = open ? [0.4, 1, 0.45] : [1, 0.2, 0.15];
        for (const q of [[-1.9, 0, 0.05, 1.9], [1.9, 0, 0.05, 1.9], [0, -1.9, 1.9, 0.05], [0, 1.9, 1.9, 0.05]]) D.cube(s.x + q[0], 0.1, s.z + q[1], q[2], 0.02, q[3], c, open ? 0.6 + 0.4 * k : 0.5, TX.glow);
      }
    }
  }
}
function drawMerchant(D, s) {
  const P = G.P, x = s.x, z = s.z - 1.3, a = Math.atan2(P.x - x, P.z - z), sway = Math.sin(G.time * 1.3) * 0.03;
  const c = Math.cos(a), sn = Math.sin(a), fw = [sn, 0, c], rt = [c, 0, -sn];
  D.ybox(x, 0.8, z, 0.32, 0.8, 0.26, a, [0.42, 0.36, 0.3], 0, TX.cloth);              // robe
  D.ybox(x + sway, 1.72, z, 0.2, 0.2, 0.2, a, [0.34, 0.28, 0.24], 0, TX.cloth);       // hood
  D.ybox(x + fw[0] * 0.12 + sway, 1.68, z + fw[2] * 0.12, 0.13, 0.13, 0.1, a, [0.03, 0.02, 0.03], 0, TX.white); // face shadow
  for (const k of [-1, 1]) D.cube(x + fw[0] * 0.23 + rt[0] * k * 0.05 + sway, 1.71, z + fw[2] * 0.23 + rt[2] * k * 0.05, 0.022, 0.014, 0.01, [0.8, 0.5, 1], 1, TX.white);
  D.ybox(x + rt[0] * 0.38, 1.0, z + rt[2] * 0.38, 0.06, 0.3, 0.06, a, [0.42, 0.36, 0.3], 0, TX.cloth);    // arm
  const lx = x + rt[0] * 0.4 + fw[0] * 0.15, lz = z + rt[2] * 0.4 + fw[2] * 0.15, ly = 0.75 + Math.sin(G.time * 2) * 0.02;
  D.cube(lx, ly, lz, 0.07, 0.1, 0.07, [1, 0.75, 0.3], 0.9, TX.glow);                     // lantern
  D.cube(lx, ly + 0.13, lz, 0.05, 0.02, 0.05, [0.2, 0.2, 0.2], 0, TX.metal);
  // goods on the counter
  for (let i = 0; i < s.stock.length; i++) if (!s.stock[i].sold) drawGunWorld(D, s.stock[i].id, s.x - 0.9 + i * 1.8, 1.2, s.z, Math.PI / 2 + Math.sin(G.time + i) * 0.2, 1.6);
}

function buildLabels(eye, proj, view) {
  const out = [];
  if (G.state === 'playing' || G.state === 'paused' || G.state === 'shot') {
    const L = G.L, P = G.P, cr = G.curRoom;
    if (cr) for (const s of cr.stations) {
      const d = Math.hypot(s.x - P.x, s.z - P.z); if (d > 9) continue;
      let text = '', cls = '', y = 2.2;
      if (s.kind === 'ped') { const own = P.weapons.find(w => w && w.id === s.wid); text = wname(s.wid) + '  ◆' + (own ? refillCost(s.wid) + ' ' + t('lbl_ammo') : WEAPONS[s.wid].price); cls = 'ped'; y = 2.1; }
      else if (s.kind === 'bench') { text = t('lbl_bench'); cls = 'bench'; y = 2.0; }
      else if (s.kind === 'shrine') { text = t('lbl_shrine'); cls = 'shrine'; y = 2.6; }
      else if (s.kind === 'merchant') { text = t('lbl_merchant'); cls = 'merchant'; y = 2.3; s.z2 = s.z - 1.3; }
      else if (s.kind === 'lift') { text = L.rooms[L.exitId].state === 'cleared' ? t('lbl_lift_on') : t('lbl_lift_off'); cls = 'lift'; y = 1.2; }
      const pz = s.kind === 'merchant' ? s.z - 1.3 : s.z;
      const v = mulVec4(view, s.x, y, pz), c = mulVec4(proj, v[0], v[1], v[2]);
      if (c[3] <= 0.1) continue;
      out.push({ x: (c[0] / c[3] * 0.5 + 0.5) * 100, y: (0.5 - c[1] / c[3] * 0.5) * 100, text, cls, o: clamp(1.4 - d / 7, 0, 1) });
    }
    varLabels(out, view, proj);
  }
  UI.labels(out);
}
