// Effects drawn in code: lightning, impact sparks and screen shake, on a 2D
// canvas over the 3D scene, in a 1080-tall space that matches the screen.
// Glows use additive blending so overlapping light brightens instead of muddying.

export function createFx(canvas) {
  return { canvas, ctx: canvas.getContext('2d'), scale: 1, dirty: false, bolts: [], sparks: [], flashes: [], rings: [], glyphs: [], bars: [], shake: 0, flash: 0, white: 0, night: 0 };
}

const css = (c, a) => `rgba(${c >> 16},${(c >> 8) & 255},${c & 255},${a.toFixed(3)})`;

/** A jagged path between two points by midpoint displacement. */
function jagged(a, b, roughness, depth = 5) {
  let pts = [a, b];
  let off = Math.hypot(b.x - a.x, b.y - a.y) * roughness;
  for (let d = 0; d < depth; d++) {
    const next = [pts[0]];
    for (let i = 0; i < pts.length - 1; i++) {
      const p = pts[i], q = pts[i + 1];
      const dx = q.x - p.x, dy = q.y - p.y, len = Math.hypot(dx, dy) || 1;
      const m = { x: (p.x + q.x) / 2 + (-dy / len) * (Math.random() - 0.5) * off, y: (p.y + q.y) / 2 + (dx / len) * (Math.random() - 0.5) * off };
      next.push(m, q);
    }
    pts = next;
    off *= 0.55;
  }
  return pts;
}

export function addBolt(fx, a, b, { life = 0.22, width = 5, color = 0xcfe8ff, branches = 2, rough = 0.22 } = {}) {
  // rough 0 draws a straight shaft (a beam of light) instead of lightning.
  const paths = [jagged(a, b, rough)];
  for (let i = 0; i < branches; i++) {
    const from = paths[0][Math.floor(paths[0].length * (0.3 + Math.random() * 0.4))];
    const ang = Math.atan2(b.y - a.y, b.x - a.x) + (Math.random() - 0.5) * 1.6;
    const len = Math.hypot(b.x - a.x, b.y - a.y) * (0.2 + Math.random() * 0.25);
    paths.push(jagged(from, { x: from.x + Math.cos(ang) * len, y: from.y + Math.sin(ang) * len }, 0.3, 4));
  }
  fx.bolts.push({ paths, life, max: life, width, color, rough });
}

export function addSparks(fx, x, y, n = 10, color = 0xfff1c0, speed = 600) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2;
    const v = speed * (0.3 + Math.random() * 0.7);
    fx.sparks.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 200, life: 0.25 + Math.random() * 0.2, color });
  }
}

export function addFlash(fx, x, y, r = 90, color = 0xffffff) {
  fx.flashes.push({ x, y, r, color, life: 0.12, max: 0.12 });
}

/** Sparks thrown in a cone: `angle` is the way they go, in radians (0 right, -PI/2 up). */
export function addSpray(fx, x, y, n, color, speed, angle, spread = 0.9, life = 0.3) {
  for (let i = 0; i < n; i++) {
    const a = angle + (Math.random() - 0.5) * spread * 2, v = speed * (0.25 + Math.random() * 0.75);
    fx.sparks.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: life * (0.6 + Math.random() * 0.8), color, w: 2 + Math.random() * 3 });
  }
}

/** A drawn sign (an icon's path, 512 units square) that swells and fades: the Eye of Horus. */
export function addGlyph(fx, x, y, size, d, color = 0xffffff, life = 0.6) {
  fx.glyphs.push({ x, y, size, path: new Path2D(d), color, life, max: life });
}

/** A shock ring that bursts outward and thins away. */
export function addRing(fx, x, y, r, color = 0xffffff, life = 0.28, squash = 1) {
  fx.rings.push({ x, y, r, color, life, max: life, squash });
}

export function updateFx(fx, dt) {
  fx.shake = Math.max(0, fx.shake - dt * 40);
  fx.flash = Math.max(0, fx.flash - dt * 3);
  for (const b of fx.bolts) {
    b.life -= dt;
    // Re-jitter now and then so the bolt crackles while it lives.
    if (b.rough > 0 && Math.random() < 0.35) b.paths = b.paths.map((p) => jagged(p[0], p[p.length - 1], 0.22, 5));
  }
  fx.bolts = fx.bolts.filter((b) => b.life > 0);
  for (const s of fx.sparks) {
    s.life -= dt;
    s.vy += 1400 * dt;
    s.x += s.vx * dt;
    s.y += s.vy * dt;
  }
  fx.sparks = fx.sparks.filter((s) => s.life > 0);
  for (const f of fx.flashes) f.life -= dt;
  for (const r of fx.rings) r.life -= dt;
  fx.rings = fx.rings.filter((r) => r.life > 0);
  for (const g of fx.glyphs) g.life -= dt;
  fx.glyphs = fx.glyphs.filter((g) => g.life > 0);
  fx.flashes = fx.flashes.filter((f) => f.life > 0);
}

/** Draw once a frame. `bars` are small health bars: {x, y, w, k}. */
export function drawFx(fx) {
  const { ctx, canvas } = fx;
  const any = fx.bolts.length || fx.sparks.length || fx.flashes.length || fx.rings.length || fx.glyphs.length || fx.bars.length || fx.flash > 0 || fx.white > 0;
  if (!any && !fx.dirty) return;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  fx.dirty = !!any;
  if (!any) return;
  ctx.setTransform(fx.scale, 0, 0, fx.scale, 0, 0);
  ctx.lineCap = ctx.lineJoin = 'round';

  for (const b of fx.bars) {
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    ctx.fillRect(b.x - b.w / 2, b.y, b.w, 8);
    ctx.fillStyle = '#d0533f';
    ctx.fillRect(b.x - b.w / 2 + 1, b.y + 1, (b.w - 2) * b.k, 6);
  }

  ctx.globalCompositeOperation = 'lighter';
  for (const f of fx.flashes) {
    const k = Math.max(0, f.life / f.max), r = f.r * (1.6 - 0.4 * k);
    const g = ctx.createRadialGradient(f.x, f.y, 0, f.x, f.y, r);
    g.addColorStop(0, css(f.color, 0.9 * k));
    g.addColorStop(0.4, css(f.color, 0.4 * k));
    g.addColorStop(1, css(f.color, 0));
    ctx.fillStyle = g;
    ctx.fillRect(f.x - r, f.y - r, r * 2, r * 2);
  }
  for (const b of fx.bolts) {
    const k = Math.max(0, b.life / b.max);
    b.paths.forEach((p, i) => {
      const w = (i === 0 ? b.width : b.width * 0.5) * (0.6 + 0.4 * k);
      ctx.beginPath();
      ctx.moveTo(p[0].x, p[0].y);
      for (let q = 1; q < p.length; q++) ctx.lineTo(p[q].x, p[q].y);
      // Two wide faint strokes stand in for a blur.
      for (const [m, a] of [[7, 0.14], [3.4, 0.3]]) { ctx.lineWidth = w * m; ctx.strokeStyle = css(b.color, a * k); ctx.stroke(); }
      ctx.lineWidth = w;
      ctx.strokeStyle = `rgba(255,255,255,${k.toFixed(3)})`;
      ctx.stroke();
    });
  }
  for (const r of fx.rings) {
    const k = r.life / r.max, out = 1 - k * k;
    ctx.beginPath();
    ctx.ellipse(r.x, r.y, r.r * (0.2 + 0.8 * out), r.r * (0.2 + 0.8 * out) * r.squash, 0, 0, 6.2832);
    for (const [w, a] of [[26, 0.12], [10, 0.35], [3, 0.9]]) { ctx.lineWidth = w * (0.2 + 0.8 * k); ctx.strokeStyle = css(r.color, a * k); ctx.stroke(); }
  }
  for (const g of fx.glyphs) {
    const k = g.life / g.max, grow = 1 - k, s = (g.size * (0.75 + 0.35 * Math.sqrt(grow))) / 512, a = Math.min(1, k * 2.2) * Math.min(1, grow * 8);
    ctx.save();
    ctx.translate(g.x - 256 * s, g.y - 256 * s);
    ctx.scale(s, s);
    for (const [w, al] of [[34, 0.16], [14, 0.35]]) { ctx.lineWidth = w; ctx.strokeStyle = css(g.color, al * a); ctx.stroke(g.path); }
    ctx.fillStyle = css(g.color, 0.95 * a);
    ctx.fill(g.path);
    ctx.restore();
  }
  for (const s of fx.sparks) {
    ctx.lineWidth = s.w ?? 3;
    ctx.strokeStyle = css(s.color, Math.min(1, s.life * 5));
    ctx.beginPath();
    ctx.moveTo(s.x, s.y);
    ctx.lineTo(s.x - s.vx * 0.02, s.y - s.vy * 0.02);
    ctx.stroke();
  }
  ctx.globalCompositeOperation = 'source-over';
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  if (fx.flash > 0) { ctx.fillStyle = `rgba(223,239,255,${Math.min(0.8, fx.flash * 0.45)})`; ctx.fillRect(0, 0, canvas.width, canvas.height); }
  if (fx.white > 0) { ctx.fillStyle = `rgba(255,246,216,${Math.min(0.92, fx.white)})`; ctx.fillRect(0, 0, canvas.width, canvas.height); }
}

export function shakeOffset(fx) {
  const s = fx.shake;
  return { x: (Math.random() - 0.5) * s, y: (Math.random() - 0.5) * s };
}
