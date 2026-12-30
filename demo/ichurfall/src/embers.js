// Sparks drifting up across the menus. A small canvas, drawn at a third size.
export function createEmbers(canvas) {
  const ctx = canvas.getContext('2d');
  const list = Array.from({ length: 38 }, (_, i) => { const r = (k) => { const s = Math.sin(i * 91.7 + k * 37.3) * 43758.5453; return s - Math.floor(s); }; return { x: r(1), y: r(2), v: 0.03 + r(3) * 0.07, s: 0.6 + r(4) ** 2 * 1.9, p: r(5) * 6.28, d: 0.4 + r(6) }; });
  let on = false, w = 0, h = 0;
  const fit = () => { w = canvas.width = Math.round(innerWidth / 2); h = canvas.height = Math.round(innerHeight / 2); };
  addEventListener('resize', fit);
  fit();
  return {
    set on(v) { on = v; canvas.hidden = !v; },
    update(dt, t) {
      if (!on) return;
      ctx.clearRect(0, 0, w, h);
      for (const e of list) {
        e.y -= e.v * dt;
        if (e.y < -0.04) { e.y = 1.04; e.x = (e.x + 0.37) % 1; }
        const x = (e.x + Math.sin(t * e.d + e.p) * 0.02) * w, y = e.y * h, a = (0.35 + 0.65 * Math.abs(Math.sin(t * 2.2 * e.d + e.p))) * Math.min(1, e.y * 3) * Math.min(1, (1.04 - e.y) * 6);
        ctx.fillStyle = `rgba(255,170,70,${(a * 0.16).toFixed(3)})`;
        ctx.beginPath(); ctx.arc(x, y, e.s * 3.2, 0, 7); ctx.fill();
        ctx.fillStyle = `rgba(255,222,160,${a.toFixed(3)})`;
        ctx.beginPath(); ctx.ellipse(x, y, e.s * 0.7, e.s * 1.2, 0.5, 0, 7); ctx.fill();
      }
    },
  };
}
