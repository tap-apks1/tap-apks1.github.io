// The camper and Moss the dog: jointed 2D puppets redrawn every frame onto small canvases.
import { THREE } from './gfx.js';
const TAU = Math.PI * 2;
const lerp = (a, b, t) => a + (b - a) * t;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

function ik(ax, ay, bx, by, l1, l2, bend) {
  let dx = bx - ax, dy = by - ay, d = Math.hypot(dx, dy) || 1e-4; const max = l1 + l2 - 1e-3;
  if (d > max) { dx *= max / d; dy *= max / d; d = max; }
  const a = (l1 * l1 - l2 * l2 + d * d) / (2 * d), hh = Math.sqrt(Math.max(0, l1 * l1 - a * a));
  return [ax + dx * a / d + (-dy / d) * hh * bend, ay + dy * a / d + (dx / d) * hh * bend, ax + dx, ay + dy];
}
function seg(c, x0, y0, x1, y1, w, col) { c.strokeStyle = col; c.lineWidth = w; c.lineCap = 'round'; c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke(); }
function dot(c, x, y, r, col) { c.fillStyle = col; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); }
function smooth(c, pts) {
  const n = pts.length; c.beginPath(); const l = pts[n - 1], f = pts[0]; c.moveTo((l[0] + f[0]) / 2, (l[1] + f[1]) / 2);
  for (let i = 0; i < n; i++) { const a = pts[i], b = pts[(i + 1) % n]; c.quadraticCurveTo(a[0], a[1], (a[0] + b[0]) / 2, (a[1] + b[1]) / 2); }
  c.closePath();
}
function makeTex(canvas) { const t = new THREE.CanvasTexture(canvas); t.premultiplyAlpha = true; t.generateMipmaps = false; t.minFilter = t.magFilter = THREE.LinearFilter; return t; }

// ------------------------------------------------------------------ painted parts
// a: where the part hinges (fraction of its image), b: the far end of its bone
export const PARTS = {
  h_head: { a: [0.42, 0.93], b: [0.40, 0.04] }, h_torso: { a: [0.44, 0.80], b: [0.40, 0.09] }, h_pack: { a: [0.86, 0.78], b: [0.86, 0.32] },
  h_uarm: { a: [0.5, 0.07], b: [0.5, 0.9] }, h_farm: { a: [0.42, 0.05], b: [0.6, 0.84] }, h_thigh: { a: [0.5, 0.06], b: [0.5, 0.93] }, h_shin: { a: [0.36, 0.03], b: [0.36, 0.8] },
  d_head: { a: [0.42, 0.56], b: [0.95, 0.56] }, d_body: { a: [0.12, 0.62], b: [0.7, 0.62] }, d_tail: { a: [0.78, 0.8], b: [0.35, 0.12] },
  d_fup: { a: [0.5, 0.05], b: [0.5, 0.9] }, d_hthigh: { a: [0.5, 0.1], b: [0.45, 0.95] }, d_low: { a: [0.35, 0.05], b: [0.45, 0.9] },
};
export const ART = { ready: false };
export async function loadCharArt() {
  const names = Object.keys(PARTS);
  await Promise.all(names.map((n) => new Promise((res) => { const im = new Image(); im.onload = () => { PARTS[n].im = im; res(); }; im.onerror = () => res(); im.src = 'art/chars/' + n + '.webp'; })));
  ART.ready = names.every((n) => PARTS[n].im);
  return ART.ready;
}
function partDraw(c, S, OX, OY, name, x0, y0, x1, y1, dark, len) {
  const d = PARTS[name], im = d.im; if (!im) return;
  const X0 = OX + x0 * S, Y0 = OY - y0 * S, X1 = OX + x1 * S, Y1 = OY - y1 * S;
  const ax = d.a[0] * im.width, ay = d.a[1] * im.height, bx = d.b[0] * im.width, by = d.b[1] * im.height;
  const li = Math.hypot(bx - ax, by - ay), k = (len ? len * S : Math.hypot(X1 - X0, Y1 - Y0)) / li;
  const ang = Math.atan2(Y1 - Y0, X1 - X0) - Math.atan2(by - ay, bx - ax), cs = Math.cos(ang) * k, sn = Math.sin(ang) * k;
  c.setTransform(cs, sn, -sn, cs, X0, Y0);
  if (dark) c.filter = `brightness(${(1 - dark).toFixed(2)})`;
  c.drawImage(im, -ax, -ay);
  if (dark) c.filter = 'none';
}

// ------------------------------------------------------------------ camper
export class Camper {
  constructor(boatImg) {
    this.boat = !!boatImg; this.boatImg = boatImg;
    // a passenger (the gondola: someone else rows): no paddle, hands in the lap; a long hull gets a frame wide enough for all of it
    this.passenger = !!(boatImg && boatImg.passenger); this.seatDX = (boatImg && boatImg.seatDX) || 0; this.seatDY = (boatImg && boatImg.seatDY) || 0;
    this.S = 160; this.W = this.boat ? Math.max(1024, Math.ceil(((boatImg.w || 4.9) / 2 + Math.abs(boatImg.dx || 0) + 0.3) * 320 / 64) * 64) : 512; this.H = 512; this.OX = this.W / 2; this.OY = 440;
    this.canvas = document.createElement('canvas'); this.canvas.width = this.W; this.canvas.height = this.H;
    this.ctx = this.canvas.getContext('2d'); this.tex = makeTex(this.canvas);
    this.frame = { u0: 0, v0: 0, u1: 1, v1: 1, aspect: this.W / this.H };
    this.wM = this.W / this.S; this.hM = this.H / this.S; this.ay = (this.H - this.OY) / this.H;
    this.phase = 0; this.gait = 0; this.sit = 0; this.kneel = 0; this.t = 0; this.lantern = 0; this.pad = 0; this.padPh = 0.6; this.look = 0;
    this.lanternPos = [0, 1]; this.blade = [0, 0]; this.bladeWet = false; this.stepped = 0; this.light = '#fff0c8'; this.shade = '#14223a';
    this.cold = 0; this.pullFrac = 0.5; this.padRate = 0.62;
  }
  // s: {dt, speed (m/s along facing, >= 0), sit, kneel, lantern, paddling}
  update(s) {
    const dt = s.dt; this.t += dt;
    const k = 1 - Math.exp(-dt * 8);
    if (this.boat) {
      this.pad = lerp(this.pad, s.paddling && !this.passenger ? 1 : 0, 1 - Math.exp(-dt * 4));
      const prev = this.padPh;
      // a press starts with a pull: a recovery that was resting is hurried through to the catch
      if (s.paddling && !this.wasPaddling && (this.padPh % 1) > 0.5) this.hurry = true;
      this.wasPaddling = !!s.paddling;
      if (!this.passenger && (s.paddling || (this.padPh % 1) < 0.58)) this.padPh += dt * 0.62 * (this.hurry ? 3.2 : 1);
      if (this.hurry && (this.padPh % 1) < 0.5) this.hurry = false;
      this.strokeHit = (prev % 1) > 0.9 && (this.padPh % 1) < 0.2;
    } else {
      this.gait = lerp(this.gait, clamp(s.speed / 2.4, 0, 1.25), k);
      const prev = this.phase;
      this.phase += dt * s.speed / 1.36;
      if (this.gait < 0.05) this.phase = lerp(this.phase, Math.round(this.phase * 2) / 2 + 0.29, 1 - Math.exp(-dt * 3));
      const a = Math.floor(prev * 2), b = Math.floor(this.phase * 2);
      this.stepped = b !== a && this.gait > 0.3 ? 1 : 0;
    }
    this.sit = lerp(this.sit, s.sit ? 1 : 0, 1 - Math.exp(-dt * 3));
    this.kneel = lerp(this.kneel, s.kneel ? 1 : 0, 1 - Math.exp(-dt * 5));
    this.lantern = lerp(this.lantern, s.lantern ? 1 : 0, 1 - Math.exp(-dt * 2));
    this.look = lerp(this.look, s.lookUp ? 1 : 0, 1 - Math.exp(-dt * 1.5));
    this.draw();
  }
  drawArt() {
    const c = this.ctx, S = this.S, t = this.t, OX = this.OX, OY = this.OY;
    c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, this.W, this.H); c.filter = 'none';
    const sp = this.gait, sit = this.sit, kn = this.kneel, ph = this.phase, boat = this.boat, pad = this.pad;
    const breath = Math.sin(t * 1.6) * 0.008;
    let bx = 0, hipY = 0.86 + Math.cos(ph * TAU * 2) * 0.022 * sp + breath, hipX = 0, lean = 0.04 + 0.08 * sp;
    hipY = lerp(hipY, 0.26, sit); hipX = lerp(hipX, -0.1, sit); lean = lerp(lean, -0.06, sit);
    hipY = lerp(hipY, 0.5, kn); lean = lerp(lean, 0.5, kn); hipX = lerp(hipX, 0.05, kn);
    let G = null, B = null;
    if (boat) {
      bx = -1.25 + this.seatDX; hipX = bx; hipY = 0.5 + this.seatDY;
      const p = this.padPh % 1; let gx, gy, tx, ty;
      if (p < 0.5) { const u = p / 0.5, e = u * u * (3 - 2 * u); tx = lerp(0.95, -0.3, e); ty = lerp(-0.12, -0.16, Math.sin(u * Math.PI)); gx = lerp(0.42, 0.02, e); gy = lerp(1.22, 1.16, e); lean = lerp(0.3, -0.04, e); }
      else { const u = (p - 0.5) / 0.5, e = u * u * (3 - 2 * u); tx = lerp(-0.3, 0.95, e); ty = -0.12 + Math.sin(u * Math.PI) * 0.5; gx = lerp(0.02, 0.42, e); gy = lerp(1.16, 1.22, e) + Math.sin(u * Math.PI) * 0.08; lean = lerp(-0.04, 0.3, e); }
      tx = lerp(1.0, tx, pad); ty = lerp(0.72, ty, pad); gx = lerp(-0.25, gx, pad); gy = lerp(0.92, gy, pad); lean = lerp(0.03 + breath, lean, pad);
      const sd = this.boatImg && this.boatImg.full ? 1 : 0;   // seated down inside the canoe: its near side (boatImg) covers him to the waist
      hipY -= 0.22 * sd; G = [bx + gx, gy - 0.14 * sd]; B = [bx + tx, ty - 0.06 * sd];
      if (this.passenger) G = [bx + 0.3, hipY - 0.04];
      this.blade = [B[0], B[1]]; this.bladeWet = pad > 0.5 && p < 0.5;
    }
    const cl = Math.cos(lean), sl = Math.sin(lean);
    const L = (x, y) => [hipX + x * cl + y * sl, hipY - x * sl + y * cl];
    const foot = (p, off) => {
      p = ((p % 1) + 1) % 1; const duty = 0.58, a = 0.3 * sp; let x, y;
      if (p < duty) { x = lerp(a, -a, p / duty); y = 0; }
      else { const u = (p - duty) / (1 - duty), e = u * u * (3 - 2 * u); x = lerp(-a, a, e); y = Math.sin(u * Math.PI) * 0.12 * sp; }
      return [x + off, y];
    };
    let fN = foot(ph, 0.03), fF = foot(ph + 0.5, -0.03);
    fN = [lerp(fN[0], 0.5, sit), fN[1] * (1 - sit)]; fF = [lerp(fF[0], 0.4, sit), fF[1] * (1 - sit)];
    fN = [lerp(fN[0], 0.32, kn), fN[1]]; fF = [lerp(fF[0], -0.42, kn), lerp(fF[1], 0.02, kn)];
    const P = (name, x0, y0, x1, y1, dark, len) => partDraw(c, S, OX, OY, name, x0, y0, x1, y1, dark, len);
    const leg = (f, dark) => { const k = ik(hipX, hipY - 0.02, f[0], f[1] + 0.1, 0.41, 0.41, 1); P('h_thigh', hipX, hipY + 0.04, k[0], k[1], dark, 0.45); P('h_shin', k[0], k[1] + 0.03, k[2], k[3], dark, 0.42); return k; };
    const sh = L(-0.035, 0.41);
    const swing = -Math.cos(ph * TAU) * 0.46 * sp;
    const arm = (sw, hand, dark, bend = -1) => {
      let hx, hy; if (hand) { hx = hand[0]; hy = hand[1]; } else { const a = sw + 0.04; hx = sh[0] + Math.sin(a) * 0.5; hy = sh[1] - Math.cos(a) * 0.5; }
      const k = ik(sh[0], sh[1], hx, hy, 0.265, 0.255, bend);
      P('h_uarm', sh[0], sh[1] + 0.02, k[0], k[1], dark, 0.29); P('h_farm', k[0], k[1] + 0.01, k[2], k[3], dark, 0.27);
      return [k[2], k[3]];
    };
    let kneeN = null;
    // far side
    if (boat) arm(0, G, 0.3, -1); else arm(-swing * (1 - sit) * (1 - kn) + sit * 0.9, null, 0.3);
    if (!boat) leg(fF, 0.3);
    // backpack
    const bob = Math.sin(ph * TAU * 2 + 0.6) * 0.012 * sp, pa = L(-0.1, 0.03 + bob), pb = L(-0.1, 0.46 + bob);
    P('h_pack', pa[0], pa[1], pb[0], pb[1], 0, 0.43);
    if (!boat) kneeN = leg(fN, 0);
    // coat, head
    const nk = L(0, 0.5), hp = L(0, 0);
    P('h_torso', hp[0], hp[1], nk[0], nk[1], 0, 0.52);
    const tilt = lean * 0.5 - this.look * 0.4 + Math.sin(t * 0.5) * 0.03, hb = L(0.0, 0.47);
    P('h_head', hb[0], hb[1], hb[0] + Math.sin(tilt) * 0.42, hb[1] + Math.cos(tilt) * 0.42, 0, 0.42);
    // hull over the legs, then the near arm and paddle in front of it
    c.setTransform(1, 0, 0, 1, 0, 0);
    if (boat && this.boatImg) { const bw = (this.boatImg.w || 4.9) * S, bh = bw * this.boatImg.height / this.boatImg.width; c.drawImage(this.boatImg, OX - bw / 2 + (this.boatImg.dx || 0) * S, OY - (this.boatImg.top || 0.62) * S, bw, bh); }
    let hand;
    if (boat && this.passenger) hand = arm(0, [hipX + 0.38, hipY - 0.02], 0, -1);
    else if (boat) {
      const m = [lerp(G[0], B[0], 0.48), lerp(G[1], B[1], 0.48)], dx = B[0] - G[0], dy = B[1] - G[1], l = Math.hypot(dx, dy), ux = dx / l, uy = dy / l;
      c.setTransform(S, 0, 0, -S, OX, OY);
      seg(c, G[0], G[1], B[0] - ux * 0.3, B[1] - uy * 0.3, 0.035, '#b98d58');
      c.save(); c.beginPath(); c.rect(-9, 0.03, 18, 9); c.clip();
      c.save(); c.translate(B[0], B[1]); c.rotate(Math.atan2(uy, ux)); c.fillStyle = '#a04a34'; c.beginPath(); c.roundRect(-0.36, -0.065, 0.36, 0.13, 0.05); c.fill(); c.fillStyle = '#e6d9bd'; c.fillRect(-0.12, -0.065, 0.05, 0.13); c.restore();
      c.restore();
      hand = arm(0, m, 0, -1);
    } else {
      const lan = this.lantern; let target = null;
      if (sit > 0.02 || kn > 0.02 || lan > 0.02) {
        const a = swing * (1 - lan * 0.75) + 0.05; let tx = sh[0] + Math.sin(a) * 0.5, ty = sh[1] - Math.cos(a) * 0.5;
        tx = lerp(tx, sh[0] + 0.3, lan); ty = lerp(ty, sh[1] - 0.3, lan);
        if (kneeN) { tx = lerp(tx, kneeN[0] + 0.02, sit); ty = lerp(ty, kneeN[1] + 0.07, sit); }
        tx = lerp(tx, hipX + 0.62, kn); ty = lerp(ty, 0.5 + Math.sin(t * 9) * 0.03, kn);
        target = [tx, ty];
      }
      hand = arm(swing, target, 0);
      if (lan > 0.02) {
        const sw = Math.sin(ph * TAU * 2 + 0.5) * 0.25 * sp + Math.sin(t * 1.9) * 0.05;
        c.setTransform(S, 0, 0, -S, OX, OY);
        c.save(); c.translate(hand[0], hand[1]); c.rotate(sw); c.globalAlpha = Math.min(1, lan * 2);
        c.strokeStyle = '#1e1c1a'; c.lineWidth = 0.014; c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -0.07); c.stroke();
        c.fillStyle = '#26221e'; c.beginPath(); c.roundRect(-0.06, -0.26, 0.12, 0.19, 0.02); c.fill(); c.fillRect(-0.035, -0.09, 0.07, 0.03);
        c.fillStyle = '#ffd27a'; c.beginPath(); c.roundRect(-0.043, -0.235, 0.086, 0.14, 0.015); c.fill();
        c.fillStyle = '#fff6da'; c.beginPath(); c.ellipse(0, -0.17, 0.022, 0.04, 0, 0, TAU); c.fill();
        c.restore();
        this.lanternPos = [hand[0] + Math.sin(sw) * 0.17, hand[1] - Math.cos(sw) * 0.17];
      }
    }
    this.hand = hand;
    c.setTransform(1, 0, 0, 1, 0, 0);
    if (boat) c.clearRect(0, OY + (((this.boatImg && this.boatImg.lift) || 0) - 0.02) * S, this.W, this.H);
    c.globalCompositeOperation = 'source-atop';
    const cx = OX + hipX * S, g = c.createLinearGradient(cx + 0.5 * S, 0, cx - 0.55 * S, 0);
    g.addColorStop(0, this.light + '40'); g.addColorStop(0.4, this.light + '00'); g.addColorStop(0.62, this.shade + '00'); g.addColorStop(1, this.shade + '4c');
    c.fillStyle = g; c.fillRect(0, 0, this.W, this.H);
    c.globalCompositeOperation = 'source-over';
    this.tex.needsUpdate = true;
  }
  draw() {
    if (ART.ready) return this.drawArt();
    const c = this.ctx, S = this.S, t = this.t;
    c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, this.W, this.H);
    c.setTransform(S, 0, 0, -S, this.OX, this.OY);
    const J = { coat: '#e3a62c', coatD: '#b97d1c', coatL: '#f6c95a', leg: '#2f3644', legD: '#232936', boot: '#5a3826', bootD: '#412819', skin: '#ecc09a', pack: '#3f6152', packD: '#2c463b', roll: '#b9553a', hat: '#c9442f', hatD: '#9a3020', scarf: '#f1e6cf' };
    const sp = this.gait, sit = this.sit, kn = this.kneel, ph = this.phase, boat = this.boat, pad = this.pad;
    const breath = Math.sin(t * 1.6) * 0.008;
    let bx = 0, hipY = 0.86 + Math.cos(ph * TAU * 2) * 0.022 * sp + breath, hipX = 0, lean = 0.04 + 0.08 * sp;
    hipY = lerp(hipY, 0.24, sit); hipX = lerp(hipX, -0.1, sit); lean = lerp(lean, -0.06, sit);
    hipY = lerp(hipY, 0.5, kn); lean = lerp(lean, 0.5, kn); hipX = lerp(hipX, 0.05, kn);
    // paddle stroke
    let G = null, B = null;
    if (boat) {
      bx = -1.25 + this.seatDX; hipX = bx; hipY = 0.5 + this.seatDY;
      const p = this.padPh % 1;
      let gx, gy, tx, ty;
      if (p < 0.5) { const u = p / 0.5, e = u * u * (3 - 2 * u); tx = lerp(0.95, -0.3, e); ty = lerp(-0.12, -0.16, Math.sin(u * Math.PI)); gx = lerp(0.42, 0.02, e); gy = lerp(1.22, 1.16, e); lean = lerp(0.3, -0.04, e); }
      else { const u = (p - 0.5) / 0.5, e = u * u * (3 - 2 * u); tx = lerp(-0.3, 0.95, e); ty = -0.12 + Math.sin(u * Math.PI) * 0.5; gx = lerp(0.02, 0.42, e); gy = lerp(1.16, 1.22, e) + Math.sin(u * Math.PI) * 0.08; lean = lerp(-0.04, 0.3, e); }
      // resting: paddle across the lap
      tx = lerp(1.0, tx, pad); ty = lerp(0.72, ty, pad); gx = lerp(-0.25, gx, pad); gy = lerp(0.92, gy, pad); lean = lerp(0.03 + breath, lean, pad);
      const sd = this.boatImg && this.boatImg.full ? 1 : 0;   // seated down inside the canoe: its near side (boatImg) covers him to the waist
      hipY -= 0.22 * sd; G = [bx + gx, gy - 0.14 * sd]; B = [bx + tx, ty - 0.06 * sd];
      if (this.passenger) G = [bx + 0.3, hipY - 0.04];
      this.blade = [B[0], B[1]]; this.bladeWet = pad > 0.5 && p < 0.5;
    }
    const cl = Math.cos(lean), sl = Math.sin(lean);
    const L = (x, y) => [hipX + x * cl + y * sl, hipY - x * sl + y * cl];   // torso-local to model
    const foot = (p, off) => {
      p = ((p % 1) + 1) % 1; const duty = 0.58, a = 0.3 * sp; let x, y, ang = 0;
      if (p < duty) { x = lerp(a, -a, p / duty); y = 0; }
      else { const u = (p - duty) / (1 - duty), e = u * u * (3 - 2 * u); x = lerp(-a, a, e); y = Math.sin(u * Math.PI) * 0.12 * sp; ang = lerp(-0.55, 0.3, u) * sp; }
      return [x + off, y, ang];
    };
    let fN = foot(ph, 0.03), fF = foot(ph + 0.5, -0.03);
    fN = [lerp(fN[0], 0.5, sit), fN[1] * (1 - sit), fN[2] * (1 - sit)]; fF = [lerp(fF[0], 0.4, sit), fF[1] * (1 - sit), fF[2] * (1 - sit)];
    fN = [lerp(fN[0], 0.32, kn), fN[1], fN[2]]; fF = [lerp(fF[0], -0.42, kn), lerp(fF[1], 0.02, kn), lerp(fF[2], -1.1, kn)];
    if (boat) { fN = [bx + 0.55, 0.36, 0]; fF = [bx + 0.48, 0.36, 0]; }
    const leg = (f, col, colB) => {
      const ax = f[0], ay = f[1] + 0.085;
      const k = ik(hipX, hipY - 0.02, ax, ay, 0.41, 0.41, 1);
      seg(c, hipX, hipY - 0.02, k[0], k[1], 0.155, col); seg(c, k[0], k[1], k[2], k[3], 0.125, col);
      c.save(); c.translate(k[2], k[3] - 0.085); c.rotate(-f[2]); c.fillStyle = colB; c.beginPath(); c.roundRect(-0.075, 0, 0.25, 0.1, [0.03, 0.05, 0.02, 0.02]); c.fill(); c.fillRect(-0.075, 0.06, 0.13, 0.1); c.restore();
      return k;
    };
    const sh = L(0.01, 0.44);
    const swing = -Math.cos(ph * TAU) * 0.46 * sp;
    const arm = (sw, hand, col, bend = -1) => {
      let hx, hy;
      if (hand) { hx = hand[0]; hy = hand[1]; } else { const a = sw + 0.04; hx = sh[0] + Math.sin(a) * 0.525; hy = sh[1] - Math.cos(a) * 0.525; }
      const k = ik(sh[0], sh[1], hx, hy, 0.275, 0.265, bend);
      seg(c, sh[0], sh[1], k[0], k[1], 0.1, col); seg(c, k[0], k[1], k[2], k[3], 0.085, col); dot(c, k[2], k[3], 0.045, J.skin);
      return [k[2], k[3]];
    };
    // ---- far side
    let kneeF, kneeN;
    const farHand = boat ? G : (sit > 0.5 ? null : null);
    if (!boat) kneeF = leg(fF, J.legD, J.bootD);
    // far arm (drawn before the body)
    if (boat) arm(0, G, J.coatD, -1);
    else arm(-swing * (1 - sit) * (1 - kn) + sit * 0.9, null, J.coatD);
    // ---- backpack
    c.save(); c.translate(hipX, hipY); c.rotate(-lean);
    const packBob = Math.sin(ph * TAU * 2 + 0.6) * 0.012 * sp;
    c.fillStyle = J.packD; c.beginPath(); c.roundRect(-0.36, 0.02 + packBob, 0.3, 0.5, 0.07); c.fill();
    c.fillStyle = J.pack; c.beginPath(); c.roundRect(-0.36, 0.1 + packBob, 0.26, 0.42, 0.07); c.fill();
    c.fillStyle = J.packD; c.beginPath(); c.roundRect(-0.39, 0.08 + packBob, 0.1, 0.2, 0.03); c.fill();
    c.fillStyle = J.roll; c.beginPath(); c.roundRect(-0.4, 0.5 + packBob, 0.36, 0.14, 0.07); c.fill();
    c.strokeStyle = '#7d3524'; c.lineWidth = 0.012; c.beginPath(); c.arc(-0.33, 0.57 + packBob, 0.04, 0, TAU); c.stroke();
    c.strokeStyle = '#2a2a2a'; c.lineWidth = 0.014; c.beginPath(); c.moveTo(-0.28, 0.5 + packBob); c.lineTo(-0.28, 0.64 + packBob); c.moveTo(-0.14, 0.5 + packBob); c.lineTo(-0.14, 0.64 + packBob); c.stroke();
    // tin cup swinging off the pack
    const cupA = Math.sin(ph * TAU * 2) * 0.35 * sp + Math.sin(t * 1.3) * 0.04;
    c.save(); c.translate(-0.37, 0.1 + packBob); c.rotate(cupA); c.strokeStyle = '#2a2a2a'; c.lineWidth = 0.01; c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -0.07); c.stroke(); c.fillStyle = '#c9d2d6'; c.fillRect(-0.035, -0.15, 0.07, 0.08); c.fillStyle = '#8d999e'; c.fillRect(-0.035, -0.15, 0.025, 0.08); c.restore();
    c.restore();
    // ---- near leg
    if (!boat) kneeN = leg(fN, J.leg, J.boot);
    // ---- coat
    c.save(); c.translate(hipX, hipY); c.rotate(-lean);
    const hem = Math.sin(ph * TAU * 2 + 1) * 0.02 * sp;
    c.fillStyle = J.coat; c.beginPath(); c.moveTo(-0.17 - hem, -0.12); c.quadraticCurveTo(0, -0.16, 0.17 + hem, -0.1); c.lineTo(0.15, 0.28); c.quadraticCurveTo(0.14, 0.5, 0.06, 0.53); c.lineTo(-0.1, 0.53); c.quadraticCurveTo(-0.17, 0.45, -0.16, 0.25); c.closePath(); c.fill();
    c.fillStyle = J.coatD; c.beginPath(); c.moveTo(-0.17 - hem, -0.12); c.lineTo(-0.16, 0.25); c.quadraticCurveTo(-0.17, 0.45, -0.1, 0.53); c.lineTo(-0.05, 0.53); c.quadraticCurveTo(-0.1, 0.3, -0.07 - hem, -0.13); c.closePath(); c.fill();
    c.fillStyle = J.coatL; c.beginPath(); c.moveTo(0.17 + hem, -0.1); c.lineTo(0.15, 0.28); c.quadraticCurveTo(0.14, 0.46, 0.09, 0.5); c.quadraticCurveTo(0.11, 0.2, 0.12 + hem, -0.11); c.closePath(); c.fill();
    c.fillStyle = J.coatD; c.beginPath(); c.moveTo(-0.17 - hem, -0.12); c.quadraticCurveTo(0, -0.16, 0.17 + hem, -0.1); c.lineTo(0.17 + hem, -0.06); c.quadraticCurveTo(0, -0.12, -0.17 - hem, -0.08); c.fill();
    // strap
    c.strokeStyle = J.packD; c.lineWidth = 0.035; c.beginPath(); c.moveTo(-0.08, 0.5); c.quadraticCurveTo(0.08, 0.36, -0.1, 0.16); c.stroke();
    // hood
    c.fillStyle = J.coatD; c.beginPath(); c.ellipse(-0.1, 0.5, 0.1, 0.075, 0.5, 0, TAU); c.fill();
    // scarf tail
    const str = clamp(sp * 0.9 + 0.12 + (boat ? pad * 0.5 + 0.2 : 0), 0, 1);
    c.strokeStyle = J.scarf; c.lineWidth = 0.055; c.lineCap = 'round'; c.lineJoin = 'round'; c.beginPath(); c.moveTo(-0.05, 0.54);
    for (let i = 1; i <= 7; i++) { const u = i / 7; c.lineTo(-0.05 - u * 0.36 * str - 0.03 * u, 0.54 - u * 0.3 * (1 - str) - u * 0.02 + Math.sin(t * 7 - i * 0.95) * 0.022 * u * (0.4 + str)); }
    c.stroke();
    // head
    const hx = 0.03, hy = 0.67 + this.look * 0.01, tilt = -this.look * 0.35 + Math.sin(t * 0.5) * 0.03;
    c.save(); c.translate(hx, hy); c.rotate(-tilt);
    dot(c, 0, 0, 0.115, J.skin);
    c.fillStyle = J.skin; c.beginPath(); c.moveTo(0.09, 0.03); c.lineTo(0.14, -0.015); c.lineTo(0.09, -0.04); c.fill();
    c.fillStyle = '#5a3a2a'; c.beginPath(); c.ellipse(-0.07, -0.02, 0.07, 0.09, 0.2, 0, TAU); c.fill();
    c.fillStyle = J.hat; c.beginPath(); c.arc(0, 0.015, 0.123, Math.PI * 0.02, Math.PI * 1.06); c.quadraticCurveTo(-0.02, 0.03, 0.123, 0.02); c.fill();
    c.fillStyle = J.hatD; c.beginPath(); c.roundRect(-0.125, -0.012, 0.25, 0.05, 0.02); c.fill();
    dot(c, -0.04, 0.15, 0.04, J.scarf);
    dot(c, 0.062, 0.002 - 0.02, 0.012, '#2a1c16');
    c.restore();
    // scarf wrap
    c.fillStyle = J.scarf; c.beginPath(); c.ellipse(0.0, 0.535, 0.115, 0.05, -0.1, 0, TAU); c.fill();
    c.restore();
    // ---- hull over the legs, then the near arm and paddle in front of it
    if (boat && this.boatImg) { c.save(); c.setTransform(1, 0, 0, 1, 0, 0); const bw = (this.boatImg.w || 4.9) * S, bh = bw * this.boatImg.height / this.boatImg.width; c.drawImage(this.boatImg, this.OX - bw / 2 + (this.boatImg.dx || 0) * S, this.OY - (this.boatImg.top || 0.62) * S, bw, bh); c.restore(); }
    // ---- near arm
    let hand;
    if (boat && this.passenger) hand = arm(0, [hipX + 0.38, hipY - 0.02], J.coat, -1);
    else if (boat) {
      const m = [lerp(G[0], B[0], 0.48), lerp(G[1], B[1], 0.48)];
      const dx = B[0] - G[0], dy = B[1] - G[1], l = Math.hypot(dx, dy), ux = dx / l, uy = dy / l;
      seg(c, G[0], G[1], B[0] - ux * 0.3, B[1] - uy * 0.3, 0.035, '#c9a06a');
      c.save(); c.beginPath(); c.rect(-9, 0.03, 18, 9); c.clip();
      c.save(); c.translate(B[0], B[1]); c.rotate(Math.atan2(uy, ux)); c.fillStyle = '#b5523a'; c.beginPath(); c.roundRect(-0.36, -0.065, 0.36, 0.13, 0.05); c.fill(); c.fillStyle = '#e6d9bd'; c.fillRect(-0.12, -0.065, 0.05, 0.13); c.restore();
      c.restore();
      dot(c, G[0], G[1], 0.04, '#8a6a44');
      hand = arm(0, m, J.coat, -1);
    } else {
      const lan = this.lantern;
      let target = null;
      if (sit > 0.02 || kn > 0.02 || lan > 0.02) {
        const a = swing * (1 - lan * 0.75) + 0.05; let tx = sh[0] + Math.sin(a) * 0.5, ty = sh[1] - Math.cos(a) * 0.5;
        tx = lerp(tx, sh[0] + 0.3, lan); ty = lerp(ty, sh[1] - 0.3, lan);
        if (kneeN) { tx = lerp(tx, kneeN[0] + 0.02, sit); ty = lerp(ty, kneeN[1] + 0.07, sit); }
        tx = lerp(tx, hipX + 0.62, kn); ty = lerp(ty, 0.5 + Math.sin(t * 9) * 0.03, kn);
        target = [tx, ty];
      }
      hand = arm(swing, target, J.coat);
      if (lan > 0.02) {
        const sw = Math.sin(ph * TAU * 2 + 0.5) * 0.25 * sp + Math.sin(t * 1.9) * 0.05;
        c.save(); c.translate(hand[0], hand[1]); c.rotate(sw); c.globalAlpha = Math.min(1, lan * 2);
        c.strokeStyle = '#1e1c1a'; c.lineWidth = 0.014; c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -0.07); c.stroke();
        c.fillStyle = '#26221e'; c.beginPath(); c.roundRect(-0.06, -0.26, 0.12, 0.19, 0.02); c.fill(); c.fillRect(-0.035, -0.09, 0.07, 0.03);
        c.fillStyle = '#ffd27a'; c.beginPath(); c.roundRect(-0.043, -0.235, 0.086, 0.14, 0.015); c.fill();
        c.fillStyle = '#fff6da'; c.beginPath(); c.ellipse(0, -0.17, 0.022, 0.04, 0, 0, TAU); c.fill();
        c.restore();
        this.lanternPos = [hand[0] + Math.sin(sw) * 0.17, hand[1] - Math.cos(sw) * 0.17];
      }
    }
    this.hand = hand;
    // ---- one-sided light over the whole figure
    c.setTransform(1, 0, 0, 1, 0, 0);
    if (boat) c.clearRect(0, this.OY - 0.02 * S, this.W, this.H);
    c.globalCompositeOperation = 'source-atop';
    const cx = this.OX + hipX * S, g = c.createLinearGradient(cx + 0.45 * S, 0, cx - 0.5 * S, 0);
    g.addColorStop(0, this.light + '66'); g.addColorStop(0.42, this.light + '00'); g.addColorStop(0.6, this.shade + '00'); g.addColorStop(1, this.shade + '70');
    c.fillStyle = g; c.fillRect(0, 0, this.W, this.H);
    c.globalCompositeOperation = 'source-over';
    this.tex.needsUpdate = true;
  }
}

// ------------------------------------------------------------------ dog
export class Dog {
  constructor() {
    this.S = 192; this.W = 448; this.H = 288; this.OX = 224; this.OY = 244;
    this.canvas = document.createElement('canvas'); this.canvas.width = this.W; this.canvas.height = this.H;
    this.ctx = this.canvas.getContext('2d'); this.tex = makeTex(this.canvas);
    this.frame = { u0: 0, v0: 0, u1: 1, v1: 1, aspect: this.W / this.H };
    this.wM = this.W / this.S; this.hM = this.H / this.S; this.ay = (this.H - this.OY) / this.H;
    this.phase = 0; this.gait = 0; this.run = 0; this.sit = 0; this.sniff = 0; this.t = 0; this.wag = 0.3; this.bark = 0; this.pant = 0; this.alert = 0; this.lie = 0;
    this.light = '#fff0c8'; this.shade = '#14223a'; this.stepped = 0; this.wind = 0;
  }
  // s: {dt, speed, sit, sniff, wag (0..1), bark (trigger), alert, lie, wind}
  update(s) {
    const dt = s.dt; this.t += dt; const k = (r) => 1 - Math.exp(-dt * r);
    this.gait = lerp(this.gait, clamp(s.speed / 1.6, 0, 1), k(9));
    this.run = lerp(this.run, clamp((s.speed - 2.6) / 2, 0, 1), k(6));
    const prev = this.phase;
    this.phase += dt * s.speed / lerp(0.62, 1.25, this.run);
    this.stepped = Math.floor(prev * 2) !== Math.floor(this.phase * 2) && this.gait > 0.3 ? 1 : 0;
    this.sit = lerp(this.sit, s.sit ? 1 : 0, k(6)); this.sniff = lerp(this.sniff, s.sniff ? 1 : 0, k(5));
    this.lie = lerp(this.lie, s.lie ? 1 : 0, k(3));
    this.alert = lerp(this.alert, s.alert ? 1 : 0, k(6)); this.wag = lerp(this.wag, s.wag !== undefined ? s.wag : 0.3, k(4));
    this.pant = lerp(this.pant, s.pant ? 1 : 0, k(3)); this.wind = s.wind || 0;
    if (s.bark) this.bark = 1; this.bark = Math.max(0, this.bark - dt * 3.2);
    this.draw();
  }
  drawArt() {
    const c = this.ctx, S = this.S, t = this.t, OX = this.OX, OY = this.OY;
    c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, this.W, this.H); c.filter = 'none';
    const g = this.gait, run = this.run, sit = Math.max(this.sit, this.lie), lie = this.lie, ph = this.phase, sn = this.sniff, bark = this.bark;
    const bob = Math.sin(ph * TAU * 2) * 0.012 * g * (1 - run), pitch = Math.sin(ph * TAU) * 0.06 * run;
    let chest = [0.2, 0.43 + bob + pitch], rump = [-0.23, 0.43 - bob - pitch + Math.abs(Math.sin(ph * TAU)) * 0.03 * run];
    rump = [lerp(rump[0], -0.17, sit), lerp(rump[1], 0.21, sit)]; chest = [lerp(chest[0], 0.17, sit), lerp(chest[1], 0.46, sit)];
    chest[1] = lerp(chest[1], 0.2, lie); chest[0] = lerp(chest[0], 0.2, lie); rump[1] = lerp(rump[1], 0.18, lie);
    chest[1] -= sn * 0.14;
    const fh = [chest[0] - 0.01, chest[1] - 0.04], hh = [rump[0] + 0.05, rump[1] - 0.0];
    const paw = (p, hip, front) => {
      p = ((p % 1) + 1) % 1; const duty = lerp(0.55, 0.4, run), a = lerp(0.12, 0.3, run) * g; let x, y;
      if (p < duty) { x = lerp(a, -a, p / duty); y = 0; }
      else { const u = (p - duty) / (1 - duty), e = u * u * (3 - 2 * u); x = lerp(-a, a, e); y = Math.sin(u * Math.PI) * lerp(0.06, 0.15, run) * g; }
      let tx = hip[0] + x + (front ? 0.02 : -0.03) + (front ? 0.08 : -0.06) * run, ty = y + 0.03;
      if (front) { tx = lerp(tx, hip[0] + 0.03, this.sit * (1 - lie)); tx = lerp(tx, hip[0] + 0.3, lie); ty = lerp(ty, 0.035, sit); }
      else { tx = lerp(tx, hip[0] + 0.2, sit); ty = lerp(ty, 0.03, sit); }
      return [tx, ty];
    };
    const P = (name, x0, y0, x1, y1, dark, len) => partDraw(c, S, OX, OY, name, x0, y0, x1, y1, dark, len);
    const legs = (far) => {
      const o = far ? 0.5 : 0, dk = far ? 0.26 : 0, dx = far ? 0.04 : 0;
      const pf = paw(ph + o + lerp(0, 0.06, run), fh, true), phd = paw(ph + o + lerp(0.5, 0.45, run), hh, false);
      const kf = ik(fh[0] + dx, fh[1], pf[0] + dx, pf[1] + 0.02, 0.2, 0.2, -1);
      P('d_fup', fh[0] + dx, fh[1] + 0.03, kf[0], kf[1], dk, 0.25); P('d_low', kf[0], kf[1] + 0.02, kf[2], kf[3] - 0.02, dk, 0.24);
      const kh = ik(hh[0] + dx, hh[1], phd[0] + dx, phd[1] + 0.02, 0.22, 0.22, sit > 0.5 ? 1 : -1);
      P('d_hthigh', hh[0] + dx, hh[1] + 0.05, kh[0], kh[1], dk, 0.3); P('d_low', kh[0], kh[1] + 0.02, kh[2], kh[3] - 0.02, dk, 0.25);
    };
    legs(true);
    const wag = Math.sin(t * (7 + this.wag * 9)) * (0.05 + 0.16 * this.wag), tb = [rump[0] - 0.04, rump[1] + 0.06];
    const tailUp = 1 - lie * 0.8 - sn * 0.3;
    P('d_tail', tb[0], tb[1], tb[0] - 0.16 + wag * 0.9, tb[1] + 0.06 + 0.22 * tailUp, 0, 0.3);
    P('d_body', rump[0], rump[1], chest[0], chest[1], 0);
    legs(false);
    const hb = Math.sin(ph * TAU * 2 + 1) * 0.012 * g;
    const ba = Math.atan2(chest[1] - rump[1], chest[0] - rump[0]), nx = 0.085, ny = 0.3 + this.alert * 0.02;
    let head = [chest[0] + nx * Math.cos(ba) - ny * Math.sin(ba), chest[1] + nx * Math.sin(ba) + ny * Math.cos(ba) + hb];
    head[1] += bark * 0.03;
    const tiltH = ba * 0.5 - sn * 0.95 + bark * 0.35 + this.alert * 0.1 - lie * 0.35 + Math.sin(t * 0.7) * 0.03;
    P('d_head', head[0], head[1], head[0] + Math.cos(tiltH) * 0.18, head[1] + Math.sin(tiltH) * 0.18, 0, 0.18);
    c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = 'source-atop';
    const gr = c.createLinearGradient(OX + 0.5 * S, 0, OX - 0.45 * S, 0);
    gr.addColorStop(0, this.light + '3c'); gr.addColorStop(0.4, this.light + '00'); gr.addColorStop(0.6, this.shade + '00'); gr.addColorStop(1, this.shade + '48');
    c.fillStyle = gr; c.fillRect(0, 0, this.W, this.H);
    c.globalCompositeOperation = 'source-over';
    this.tex.needsUpdate = true;
  }
  draw() {
    if (ART.ready) return this.drawArt();
    const c = this.ctx, S = this.S, t = this.t;
    c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, this.W, this.H);
    c.setTransform(S, 0, 0, -S, this.OX, this.OY);
    const C = { fur: '#cf7436', furD: '#a85628', furL: '#e89a55', cream: '#f6e7cc', creamD: '#dcc7a4', dark: '#2a1c16', ban: '#2f8f86', banD: '#1f6c66', pink: '#e98a8a' };
    const g = this.gait, run = this.run, sit = Math.max(this.sit, this.lie), lie = this.lie, ph = this.phase, sn = this.sniff, bark = this.bark;
    const bob = Math.sin(ph * TAU * 2) * 0.012 * g * (1 - run), pitch = Math.sin(ph * TAU) * 0.06 * run;
    let chest = [0.2, 0.43 + bob + pitch], rump = [-0.23, 0.43 - bob - pitch + Math.abs(Math.sin(ph * TAU)) * 0.03 * run];
    rump = [lerp(rump[0], -0.17, sit), lerp(rump[1], 0.19, sit)]; chest = [lerp(chest[0], 0.17, sit), lerp(chest[1], 0.46, sit)];
    chest[1] = lerp(chest[1], 0.2, lie); chest[0] = lerp(chest[0], 0.2, lie); rump[1] = lerp(rump[1], 0.17, lie);
    chest[1] -= sn * 0.05;
    const fh = [chest[0] - 0.02, chest[1] - 0.07], hh = [rump[0] + 0.03, rump[1] - 0.05];
    const paw = (p, hip, front) => {
      p = ((p % 1) + 1) % 1; const duty = lerp(0.55, 0.4, run), a = lerp(0.12, 0.3, run) * g; let x, y;
      if (p < duty) { x = lerp(a, -a, p / duty); y = 0; }
      else { const u = (p - duty) / (1 - duty), e = u * u * (3 - 2 * u); x = lerp(-a, a, e); y = Math.sin(u * Math.PI) * lerp(0.06, 0.15, run) * g; }
      let tx = hip[0] + x + (front ? 0.02 : -0.03) + (front ? 0.08 : -0.06) * run, ty = y + 0.03;
      if (front) { tx = lerp(tx, hip[0] + 0.03, this.sit * (1 - lie)); tx = lerp(tx, hip[0] + 0.3, lie); ty = lerp(ty, 0.035, sit); }
      else { tx = lerp(tx, hip[0] + 0.2, sit); ty = lerp(ty, 0.03, sit); }
      return [tx, ty];
    };
    const legs = (far) => {
      const o = far ? 0.5 : 0, col = far ? C.furD : C.fur, sock = far ? C.creamD : C.cream, dx = far ? 0.035 : 0;
      const pf = paw(ph + o + lerp(0, 0.06, run), fh, true), phd = paw(ph + o + lerp(0.5, 0.45, run), hh, false);
      const kf = ik(fh[0] + dx, fh[1], pf[0] + dx, pf[1], 0.2, 0.2, -1);
      seg(c, fh[0] + dx, fh[1], kf[0], kf[1], 0.085, col); seg(c, kf[0], kf[1], kf[2], kf[3], 0.06, sock); c.fillStyle = sock; c.beginPath(); c.ellipse(kf[2] + 0.02, kf[3] - 0.005, 0.045, 0.03, 0, 0, TAU); c.fill();
      const kh = ik(hh[0] + dx, hh[1], phd[0] + dx, phd[1], 0.21, 0.21, sit > 0.5 ? 1 : -1);
      seg(c, hh[0] + dx, hh[1], kh[0], kh[1], 0.11, col); seg(c, kh[0], kh[1], kh[2], kh[3], 0.06, sit > 0.5 ? col : sock); c.fillStyle = sock; c.beginPath(); c.ellipse(kh[2] + 0.02, kh[3] - 0.005, 0.048, 0.03, 0, 0, TAU); c.fill();
    };
    legs(true);
    // tail: curls over the back, wags
    const wag = Math.sin(t * (7 + this.wag * 9)) * (0.05 + 0.16 * this.wag), tb = [rump[0] - 0.09, rump[1] + 0.07];
    const tailUp = 1 - lie * 0.8 - sn * 0.3;
    const tp = [tb[0] - 0.1 + wag * 0.9 + 0.12 * tailUp, tb[1] + 0.06 + 0.24 * tailUp], tc = [tb[0] - 0.22 + wag * 0.5, tb[1] + 0.2 * tailUp + 0.02];
    c.lineCap = 'round'; c.strokeStyle = C.fur; c.lineWidth = 0.085; c.beginPath(); c.moveTo(tb[0], tb[1]); c.quadraticCurveTo(tc[0], tc[1], tp[0], tp[1]); c.stroke();
    c.strokeStyle = C.cream; c.lineWidth = 0.045; c.beginPath(); c.moveTo(lerp(tb[0], tc[0], 0.5) - 0.01, lerp(tb[1], tc[1], 0.5) - 0.01); c.quadraticCurveTo(tc[0] - 0.012, tc[1] - 0.005, tp[0] - 0.01, tp[1]); c.stroke();
    // body
    const mx = (chest[0] + rump[0]) / 2, my = (chest[1] + rump[1]) / 2;
    const body = [[chest[0] + 0.14, chest[1] + 0.03], [chest[0] + 0.02, chest[1] + 0.15], [mx, my + 0.12], [rump[0] - 0.02, rump[1] + 0.13], [rump[0] - 0.15, rump[1] + 0.02], [rump[0] - 0.06, rump[1] - 0.13], [mx, my - 0.1], [chest[0] + 0.03, chest[1] - 0.16]];
    smooth(c, body); c.fillStyle = C.fur; c.fill();
    c.save(); smooth(c, body); c.clip();
    c.fillStyle = C.furD; c.beginPath(); c.ellipse(mx - 0.04, my + 0.15, 0.3, 0.07, Math.atan2(chest[1] - rump[1], chest[0] - rump[0]), 0, TAU); c.fill();
    c.fillStyle = C.cream; c.beginPath(); c.ellipse(chest[0] + 0.08, chest[1] - 0.1, 0.12, 0.11, 0.4, 0, TAU); c.fill();
    c.beginPath(); c.ellipse(mx, my - 0.13, 0.26, 0.05, Math.atan2(chest[1] - rump[1], chest[0] - rump[0]), 0, TAU); c.fill();
    c.restore();
    legs(false);
    // neck + head
    const hb = Math.sin(ph * TAU * 2 + 1) * 0.012 * g;
    let head = [chest[0] + 0.19, chest[1] + 0.2 + hb + this.alert * 0.035];
    head = [lerp(head[0], chest[0] + 0.27, sn), lerp(head[1], 0.1 + Math.sin(t * 9) * 0.008, sn)];
    head = [lerp(head[0], chest[0] + 0.3, lie), lerp(head[1], 0.13, lie)];
    head[1] += bark * 0.04;
    const tiltH = -sn * 0.75 + bark * 0.35 + this.alert * 0.1 - lie * 0.15;
    seg(c, chest[0] + 0.05, chest[1] + 0.05, head[0] - 0.03, head[1] - 0.03, 0.17, C.fur);
    seg(c, chest[0] + 0.1, chest[1] - 0.02, head[0] + 0.0, head[1] - 0.075, 0.09, C.cream);
    // bandana
    const bn = [lerp(chest[0] + 0.07, head[0], 0.3), lerp(chest[1] + 0.05, head[1], 0.3)];
    c.fillStyle = C.ban; c.beginPath(); c.moveTo(bn[0] - 0.09, bn[1] + 0.07); c.lineTo(bn[0] + 0.09, bn[1] - 0.03); c.lineTo(bn[0] + 0.07, bn[1] - 0.17 + Math.sin(t * 5) * 0.01 * (g + this.wind)); c.closePath(); c.fill();
    c.strokeStyle = C.banD; c.lineWidth = 0.035; c.beginPath(); c.moveTo(bn[0] - 0.09, bn[1] + 0.07); c.lineTo(bn[0] + 0.09, bn[1] - 0.03); c.stroke();
    c.save(); c.translate(head[0], head[1]); c.rotate(tiltH);
    const earF = Math.sin(t * 2.1) * 0.04 + this.wind * Math.sin(t * 11) * 0.12 - this.alert * 0.1;
    // far ear
    c.fillStyle = C.furD; c.beginPath(); c.moveTo(-0.02, 0.06); c.lineTo(0.0 - earF * 0.3, 0.2); c.lineTo(0.07, 0.07); c.fill();
    dot(c, 0, 0, 0.098, C.fur);
    // snout
    const open = bark * 0.07 + this.pant * (0.03 + Math.sin(t * 13) * 0.008);
    c.fillStyle = C.fur; c.beginPath(); c.moveTo(0.04, 0.075); c.quadraticCurveTo(0.14, 0.05, 0.2, 0.0); c.lineTo(0.2, -0.035); c.lineTo(0.03, -0.07); c.fill();
    c.fillStyle = C.cream; c.beginPath(); c.moveTo(0.06, 0.005); c.quadraticCurveTo(0.15, 0.0, 0.2, -0.012); c.lineTo(0.195, -0.045); c.quadraticCurveTo(0.1, -0.07, 0.0, -0.085); c.quadraticCurveTo(-0.03, -0.03, 0.06, 0.005); c.fill();
    if (open > 0.004) { c.fillStyle = C.dark; c.beginPath(); c.moveTo(0.07, -0.05); c.lineTo(0.185, -0.045); c.lineTo(0.17, -0.05 - open); c.lineTo(0.08, -0.06 - open * 0.6); c.fill(); c.fillStyle = C.pink; c.beginPath(); c.ellipse(0.14, -0.055 - open * 0.7, 0.035, 0.014 + open * 0.25, -0.2, 0, TAU); c.fill(); c.fillStyle = C.cream; c.beginPath(); c.moveTo(0.06, -0.06 - open * 0.5); c.lineTo(0.17, -0.055 - open); c.lineTo(0.16, -0.075 - open); c.lineTo(0.05, -0.085 - open * 0.3); c.fill(); }
    dot(c, 0.2, -0.008, 0.022, C.dark);
    c.fillStyle = C.dark; c.beginPath(); c.ellipse(0.065, 0.03, 0.014, lie > 0.7 ? 0.004 : 0.016, 0, 0, TAU); c.fill();
    c.fillStyle = C.cream; c.beginPath(); c.ellipse(0.075, 0.062, 0.02, 0.008, -0.3, 0, TAU); c.fill();
    // near ear
    c.fillStyle = C.fur; c.beginPath(); c.moveTo(-0.075, 0.05); c.lineTo(-0.06 - earF * 0.35, 0.215); c.lineTo(0.02, 0.085); c.fill();
    c.fillStyle = C.furD; c.beginPath(); c.moveTo(-0.05, 0.075); c.lineTo(-0.052 - earF * 0.3, 0.175); c.lineTo(-0.005, 0.09); c.fill();
    c.restore();
    c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = 'source-atop';
    const gr = c.createLinearGradient(this.OX + 0.5 * S, 0, this.OX - 0.45 * S, 0);
    gr.addColorStop(0, this.light + '5c'); gr.addColorStop(0.4, this.light + '00'); gr.addColorStop(0.6, this.shade + '00'); gr.addColorStop(1, this.shade + '66');
    c.fillStyle = gr; c.fillRect(0, 0, this.W, this.H);
    c.globalCompositeOperation = 'source-over';
    this.tex.needsUpdate = true;
  }
}
