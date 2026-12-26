// World: builds one level's stack of painted panes and drives its palette over the walk.
import { THREE, U, Packer, Atlas, Sprites, Ridge, Grass, Particles, Fire, Water, Sky, Fall, Backdrop, freeCanvas, LOWMEM } from './gfx.js';
import * as PT from './paint.js';
import { Camper, Dog } from './chars.js';
import { Mist, Cascade, Spray, Warp } from './vfx.js';
import { Interact } from './interact.js';

const lerp = (a, b, t) => a + (b - a) * t;
const hashS = (s) => { let h = 7; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0; return h; };
export const CAMZ = 20;
// Phones and tablets keep atlas pages at half size (gfx.js LOWMEM), so for art that reaches the screen only through art() and
// the chapter's textures they load half-size copies (<dir>half/<file>) instead of shrinking full-size ones: the first chapter's
// and the shared critters', about 6 MB less before a phone can start (TES-7942). art() sizes a frame by the full size, so every
// sprite keeps its place and size. A chapter that reads its images' pixels directly keeps its full-size art. ?mem=full: full art.
const HALF_ART = new Set(LOWMEM ? ['art/forest/', 'art/common/'] : []);

// the near side of the painted canoe: everything above its near gunwale (the far gunwale, the thwarts, the inside) is cut away.
// The gunwale line was traced on art/lake/canoe.png (1400 x 289, pixels from the top); the upturned ends stay whole.
const GUNWALE = [[0, 0], [70, 0], [130, 50], [190, 88], [250, 109], [310, 122], [370, 131], [430, 139], [490, 144], [550, 146], [610, 148], [670, 147], [730, 147], [790, 146], [850, 145], [910, 142], [970, 137], [1030, 130], [1090, 118], [1150, 106], [1210, 85], [1270, 46], [1330, 0], [1400, 0]];
// The canoe painting may carry its upswept bow and stern above that old top edge (artgen/cove_canoe_tips.py): the extra rows are
// whatever the image is taller than 289/1400 of its width. n.top: how far the image's top stands above the waterline, in metres.
function nearHull(cv) {
  const n = document.createElement('canvas'); n.width = cv.width; n.height = cv.height; const c = n.getContext('2d'), k = cv.width / 1400, ex = Math.max(0, cv.height - 289 * k);
  c.drawImage(cv, 0, 0);
  c.globalCompositeOperation = 'destination-out'; c.filter = `blur(${(1.2 * k).toFixed(1)}px)`; c.beginPath(); c.moveTo(0, -10);
  for (const [x, y] of GUNWALE) c.lineTo(x * k, y === 0 ? -10 : (y - 3) * k + ex);   // the ends (y 0) stay whole, tips and all
  c.lineTo(cv.width, -10); c.closePath(); c.fill();
  n.full = cv; n.extra = ex; n.top = 0.62 + ex * 4.9 / cv.width; cv.top = n.top; return n;
}
export class World {
  constructor(gfx, def) {
    this.gfx = gfx; this.d = def; this.len = def.len; this.P = def.P; this.ground = def.ground;
    this.back = new THREE.Scene(); this.front = new THREE.Scene(); this.target = this.back;
    Atlas.pk = Packer.for(gfx.r); this.order = 0; this.atlas = new Atlas(4096); this.trash = [this.atlas];
    this.sky = new Sky(); this.back.add(this.sky.mesh); this.trash.push(this.sky);
    if (def.skyOverlay) { this.sky.mat.blending = THREE.AdditiveBlending; this.sky.mat.transparent = true; this.sky.mesh.renderOrder = -5e4; }
    this.R = PT.rng(def.seed || 1); this.water = null; this.ticks = []; this.parts = []; this.lastYield = performance.now();
    this.groundRidges = []; this.T = 0; this.lights = []; this.pf = []; this.look = def.look || {};
    this.acts = new Interact();
  }
  // something along the road the walker can touch: {x, r, onAct(S), auto, once, hint, y, z} (see interact.js)
  interact(o) { return this.acts.add(o); }
  // extra atlas pages (2, 3, ...) for the large painted pieces
  page(k) { if (k === 1 || !k) return this.atlas; this.pages = this.pages || {}; if (!this.pages[k]) { this.pages[k] = new Atlas(4096); this.trash.push(this.pages[k]); } return this.pages[k]; }
  get atlas2() { return this.page(2); }
  // page 9: a small atlas for the shared animals and props, so a chapter's own page 1 never overflows
  lifePage() { this.pages = this.pages || {}; if (!this.pages[9]) { this.pages[9] = new Atlas(2048); this.trash.push(this.pages[9]); } return 9; }
  F(name) { if (this.atlas.frames[name]) return this.atlas.frames[name]; for (const k in (this.pages || {})) if (this.pages[k].frames[name]) return this.pages[k].frames[name]; return undefined; }
  // ---- painted art: load a chapter's images, then place them in the atlas at a chosen pixel height
  async loadArt(ch) {
    // the small local server drops requests now and then: every fetch here retries with a short backoff
    const getJSON = async (url) => { for (let k = 0; ; k++) { try { const r = await fetch(url, { cache: 'no-cache' }); if (!r.ok) throw new Error(r.status); return await r.json(); } catch (e) { if (k >= 6) throw e; await new Promise((res) => setTimeout(res, 300 * (k + 1))); } } };
    const base = `art/${ch}/`, man = await getJSON(base + 'manifest.json');
    this.artBase = base; this.imgs = {}; this.man = man;
    const load = (name, file, tries = 4, dir = base) => new Promise((res) => { const im = new Image(), half = HALF_ART.has(dir); im.onload = () => { if (half) { im.fullW = im.naturalWidth * 2; im.fullH = im.naturalHeight * 2; } this.imgs[name] = im; res(); }; im.onerror = () => { if (tries > 1) setTimeout(() => load(name, file, tries - 1, dir).then(res), 250); else { console.warn('art missing', file); res(); } }; im.src = dir + (half ? 'half/' : '') + file + (tries < 4 ? '?r=' + tries : ''); });
    // a few at a time, so a small local server is never flooded
    const names = Object.keys(man.sprites);
    for (let i = 0; i < names.length; i += 8) await Promise.all(names.slice(i, i + 8).map((n) => load(n, n + '.webp')));
    // painted bits shared by every chapter: leaves, petals, butterflies, birds
    const cm = await getJSON('art/common/manifest.json'), cn = Object.keys(cm.sprites);
    for (let i = 0; i < cn.length; i += 8) await Promise.all(cn.slice(i, i + 8).map((n) => load(n, n + '.webp', 4, 'art/common/')));
    const tl = new THREE.TextureLoader(); this.tex = {};
    const tload = (url, ok, tries = 6) => new Promise((res) => tl.load(url + (tries < 6 ? '?r=' + tries : ''), (t) => { ok(t); res(); }, undefined, () => { if (tries > 1) setTimeout(() => tload(url, ok, tries - 1).then(res), 300); else { console.warn('texture missing', url); res(); } }));
    if (!U.uFlame.value) await tload(HALF_ART.has('art/common/') ? 'art/common/half/flames.webp' : 'art/common/flames.webp', (t) => { t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; U.uFlame.value = t; });
    const lt = (name, file, rep) => tload(base + (HALF_ART.has(base) ? 'half/' : '') + file, (t) => { if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; } else { t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; } this.tex[name] = t; this.trash.push(t); });
    await Promise.all([...Object.keys(man.tex).map((n) => lt(n, man.tex[n], true)), ...Object.keys(man.back).map((n) => lt(n, n + '.jpg', false))]);
  }
  // name: sprite file; h: pixel height in the atlas (default: as painted); o: {page, scale (soft focus), as}
  art(name, h, o = {}) {
    const im = this.imgs[name]; if (!im) { console.warn('no art', name); return null; }
    const iw = im.fullW || im.width, ih = im.fullH || im.height;   // a half-size copy is placed as its full-size painting
    const ph = Math.min(h || ih, ih), pw = Math.max(2, Math.round(iw * ph / ih));
    const f = this.page(o.page).def(o.as || name, pw, ph, (c, w, hh) => c.drawImage(im, 0, 0, w, hh), o.scale || 1);
    if (o.leaf !== undefined) { f.leaf = Math.abs(o.leaf); f.leafAll = o.leaf < 0; }
    if (o.root !== undefined) f.root = o.root;   // how much its foliage stirs in the wind (negative: the whole sprite is foliage)
    return o.as || name;
  }
  // which atlas page holds a frame
  pageOf(name) { if (this.atlas.frames[name]) return this.atlas; for (const k in (this.pages || {})) if (this.pages[k].frames[name]) return this.pages[k]; return this.atlas; }
  // a sheet of drifting mist at depth z, from y0 up to y1
  mist(z, y0, y1, o = {}) { const [a, b] = o.range || this.span(z); const m = this.keep(new Mist({ x0: a, x1: b, y0, y1, z, ...o })); this.add(m.mesh); return m; }
  // make the painted water inside a placed sprite fall. Call right after putting the sprite (same x, y, h)
  cascade(name, x, y, z, h, o) { const f = this.F(name), w = h * f.aspect; const c = this.keep(new Cascade(this.pageOf(name).tex, f, { x0: x - w * 0.5, y0: y, w, h, z }, o)); this.add(c.mesh); return c; }
  spray(x, y, z, w, h, o) { const sp = this.keep(new Spray(x, y, z, w, h, o)); this.add(sp.mesh); return sp; }
  // a painted creature that bends at a few soft joints
  warp(name, o) { const pg = this.pageOf(name); const w = this.keep(new Warp(pg.tex, pg.ntex, this.F(name), o)); this.add(w.mesh); return w; }
  backdrop(o) { const b = new Backdrop(o); this.back.add(b.mesh); this.bd = b; this.trash.push({ dispose: () => { b.mesh.geometry.dispose(); b.mat.dispose(); } }); return b; }
  // painted tufts and flowers strewn over a depth band of the ground, far to near
  tufts(names, x0, x1, zr, n, hr, o = {}) {
    const R = this.R, L = this.layer((zr[0] + zr[1]) / 2, { cap: n + 4, page: o.page }), arr = [];
    for (let i = 0; i < n; i++) { const x = x0 + R() * (x1 - x0), z = zr[0] + R() * (zr[1] - zr[0]); if (o.dens && R() > o.dens(x, z)) continue; arr.push([x, z, names[(R() * names.length) | 0], hr[0] + R() * R() * (hr[1] - hr[0])]); }
    arr.sort((a, b) => a[1] - b[1]);
    const yf = o.yFn || this.ground;
    for (const [x, z, nm, h] of arr) L.s.add(this.F(nm), x, yf(x) - h * 0.06, z, h, { flip: R() < 0.5, sway: o.sway !== undefined ? o.sway : 0.07, bright: (o.bright || 1) * (0.86 + R() * 0.24), fog: o.fog || 0, root: o.root !== undefined ? o.root : 0.3 });
    return L;
  }
  // (engX) everything the chapter draws goes to the graphics card now, under its card, instead of in the middle of play when a place first
  // shows; the atlas pages and the painted skies are packed on the way (texpack.js), which leaves a fifth of the texture memory
  settle() {
    if (this.settled) return; this.settled = true; const t0 = performance.now();
    const g = this.gfx, pk = Packer.for(g.r), lite = Packer.lite;
    for (const a of [this.atlas, ...Object.values(this.pages || {})]) a.settle(pk, lite);
    // the skies: packed too where only the backdrop and sprite shaders draw them (both know a texture padded to whole blocks); every other picture goes up plain
    const odd = new Set(); for (const s of [this.back, this.front]) s.traverse((m) => { const u = m.material && m.material.uniforms; if (u && !u.uVS && !u.uVA) for (const k in u) if (u[k] && u[k].value && u[k].value.isTexture) odd.add(u[k].value); });
    const sky = (this.man && this.man.back) || {};
    for (const n in this.tex || {}) { const t = this.tex[n], im = t && t.image; if (!im || !im.width) continue;
      if (sky[n] && !odd.has(t) && !t.generateMipmaps && im.width * im.height > 1 << 20 && pk.pack(t, im.width, im.height)) this.trash.push({ dispose: () => pk.free(t) }); else { if (pk.dirty) { g.r.resetState(); pk.dirty = false; } g.r.initTexture(t); } }
    pk.endBatch(); const t1 = performance.now(); this.warm(); pk.ms = { init: pk.msInit, pack: t1 - t0, warm: performance.now() - t1 };
  }
  // phones only: a page whose layers have all been hidden for two seconds (the place is not showing) leaves the graphics card, and comes back
  // from its packed copy: in slices from the moment the screen starts to fade (places change under a fade), or at once if one of them shows before that
  park(now) {
    const pk = Packer.for(this.gfx.r), soon = now - (this.wakeT || -1e9) < 1500; let left = true;
    for (const a of [this.atlas, ...Object.values(this.pages || {})]) { if (!a.packed || a.whole || !a.meshes) continue;
      let on = false; for (const m of a.meshes) if (m.visible && m.geometry.instanceCount !== 0) { on = true; break; }
      if (on) { a.seen = now; if (a.parked) { pk.wake([a._tex, a.ntex], Infinity); a.parked = false; } } else if (a.parked) { if (soon && left) { left = false; if (pk.wake([a._tex, a.ntex], 2 << 20)) { a.parked = false; a.seen = now; } } } else if (!soon && now - (a.seen || 0) > 2000 && pk.park(a._tex, a.ntex)) a.parked = true; }
  }
  // places that are still hidden are drawn once too small to matter, so their shaders and geometry are ready before they are shown
  warm() {
    const g = this.gfx, r = g.r, hid = [], none = THREE.Object3D.prototype.onBeforeRender;
    for (const s of [this.back, this.front]) s.traverse((m) => { if (!m.visible && m.onBeforeRender === none) hid.push(m); });
    if (!hid.length) return; const rt = new THREE.WebGLRenderTarget(16, 16, { depthBuffer: false });
    for (const m of hid) m.visible = true;
    try { if (this.water) this.water.u.uBack.value = g.rtBack.texture; r.setRenderTarget(rt); r.render(this.back, g.cam); r.render(this.front, g.cam); } catch (e) { console.info('warm', e); }
    for (const m of hid) m.visible = false; r.setRenderTarget(null); rt.dispose();
  }
  async breathe() {
    if (performance.now() - this.lastYield > 40) { await new Promise((r) => { const ch = new MessageChannel(); ch.port1.onmessage = () => r(); ch.port2.postMessage(0); }); this.lastYield = performance.now(); }
  }
  span(z, pad = 16) { const k = (30 - z) * 0.66; return [-k - pad, this.len + k + pad]; }
  toFront() { this.target = this.front; }
  add(mesh) { mesh.renderOrder = this.order++; this.target.add(mesh); return mesh; }
  keep(o) { this.trash.push(o); return o; }
  ridge(o) {
    const [x0, x1] = this.span(o.z);
    const r = this.keep(new Ridge({ x0, x1, step: Math.max(0.2, (30 - o.z) * 0.01), bottom: -30 - (30 - o.z) * 0.7, ...o }));
    this.add(r.mesh); return r;
  }
  def(name, w, h, fn, scale, page) { return this.page(page).def(name, w, h, fn, scale); }
  vars(name, n, w, h, fn, scale, page) {
    const out = [];
    for (let i = 0; i < n; i++) { const R = PT.rng((this.d.seed || 1) * 977 + hashS(name) + i * 131); this.def(name + i, w, h, (c, W, H) => fn(c, W, H, this.P, R, i), scale, page); out.push(name + i); }
    return out;
  }
  layer(z, o = {}) {
    const at = this.page(o.page);
    const s = this.keep(new Sprites(o.tex || at._tex, o.cap || 400, !!o.dynamic, o.tex ? null : at.ntex)); this.add(s.mesh);
    if (!o.tex) (at.meshes || (at.meshes = [])).push(s.mesh);
    const L = { s, z, fog: o.fog || 0, bright: o.bright !== undefined ? o.bright : 1 };
    const fr = (n) => at.frames[n] || (n === 'shadow' && !o.tex ? at.def('shadow', 128, 48, (c, w, h) => PT.shadowBlob(c, w, h), 1, true) : this.F(n));   // a frame must come from the layer's own page
    // contact: a soft shadow pooled under the thing's foot, drawn first, so nothing stands on the ground like a sticker
    L.put = (name, x, y, h, q = {}) => {
      // (lead r13) a missing frame skips its contact shadow; Sprites.set then hides and reports it, so the chapter still loads
      if (q.contact && this.F(name)) { const f = this.F(name), w =(q.w || h * f.aspect) * 0.86 * q.contact, gy = q.gy !== undefined ? q.gy : y + 0.05; s.add(fr('shadow'), x + (q.cdx || 0), gy, z + (q.dz || 0) - 0.002, Math.min(0.55, w * 0.16), { w, ay: 0.5, mode: 3, alpha: q.contactA || 0.5, fog: L.fog }); }
      return s.add(fr(name), x, y, z + (q.dz || 0), h, { fog: L.fog, bright: L.bright, root: 0.04, ...q });
    };
    L.fr = fr;
    return L;
  }
  scatter(L, names, x0, x1, gap, hr, yFn, q = {}) {
    const R = this.R; let x = x0 + R() * gap[0];
    while (x < x1) {
      const skip = (q.avoid && q.avoid.some(([a, b]) => x > a && x < b)) || (q.cluster && Math.sin(x * q.cluster + 1.7) * Math.sin(x * q.cluster * 0.37 + 0.5) < 0.08);
      if (!skip && (!q.prob || R() < q.prob)) {
        const h = hr[0] + R() * (hr[1] - hr[0]);
        const nm = names[(R() * names.length) | 0], fw = h * ((this.F(nm) || {}).aspect || 1);
        const shA = q.shadow !== undefined ? q.shadow : 0.24;   // every standing thing gets a soft contact shadow unless asked not to
        if (shA > 0) { const sw = q.shadowW ? h * q.shadowW : fw * 0.8; L.put('shadow', x, yFn(x) + (q.yOff || 0) + 0.02, Math.min(0.6, sw * 0.12), { w: sw, ay: 0.5, mode: 3, alpha: shA, fog: 0, root: 0 }); }
        L.put(nm, x, yFn(x) + (q.yOff || 0) - h * (q.sink || 0), h,
          { flip: R() < 0.5, sway: q.sway || 0, dz: (R() - 0.5) * (q.zj || 0), bright: L.bright * (1 - (q.vary || 0) * R()), ...(q.o || {}) });
      }
      x += gap[0] + R() * (gap[1] - gap[0]);
    }
  }
  // blades over a depth band. cols: tip colours (hex), base: root colour (hex)
  grass(x0, x1, zr, dens, hr, cols, base, o = {}) {
    const R = this.R, n = Math.round((x1 - x0) * dens), bl = [], cv = cols.map(PT.v3);
    for (let i = 0; i < n; i++) {
      const x = x0 + R() * (x1 - x0), z = zr[0] + R() * (zr[1] - zr[0]);
      if (o.avoid && o.avoid.some(([a, b]) => x > a && x < b)) continue;
      const patch = 0.5 + 0.5 * Math.sin(x * 0.31 + z * 1.7) * Math.sin(x * 0.073 + 1.3);
      if (R() > 0.35 + patch * 0.9) continue;
      const k = Math.min(cv.length - 1.001, Math.max(0, (patch * 0.7 + R() * 0.5) * (cv.length - 1)));
      const a = cv[Math.floor(k)], b = cv[Math.floor(k) + 1], f = k - Math.floor(k);
      const tall = o.tall ? (0.6 + 0.8 * patch) : 1;
      const h = (hr[0] + R() * R() * (hr[1] - hr[0])) * tall;
      const y = (o.yFn || this.ground)(x) - 0.04;
      bl.push([x, y, z, h, (0.035 + R() * 0.035) * (o.wide || 1), (R() - 0.5) * 0.5, R() * 6.283, lerp(a[0], b[0], f), lerp(a[1], b[1], f), lerp(a[2], b[2], f)]);
    }
    bl.sort((p, q) => p[2] - q[2]);
    const g = this.keep(new Grass(bl, PT.v3(base), o.fog || 0)); this.add(g.mesh); return g;
  }
  particles(o) { if (o.bits) { o = { ...o, frames: o.bits.map((n) => this.F(n)), tex: this.pageOf(o.bits[0]).tex, col: o.col || [1, 1, 1] }; } const p = this.keep(new Particles(o)); p.follow = o.follow !== false; p.y0 = o.y0 || 0; if (!p.follow) p.u.uOrigin.value.x = o.x0 || 0; this.add(p.mesh); this.parts.push(p); return p; }
  fire(x, y, z, w, h) { const f = this.keep(new Fire(x, y, z, w, h)); this.add(f.mesh); return f; }
  // soft additive bloom pinned to the sun's place on screen, at depth z (light spilling between the trunks)
  sunGlow(z, size, alpha, name = 'glow') {
    const L = this.layer(z, { cap: 1, dynamic: true }); const i = L.put(name, 0, 0, size, { ax: 0.5, ay: 0.5, mode: 1, alpha, phase: 0 });
    const v = new THREE.Vector3();
    this.ticks.push(() => { const cam = this.gfx.cam, s = this.sky.u.uSun.value; v.set(s.x * 2 - 1, s.y * 2 - 1, 0.5).unproject(cam); const k = (z - cam.position.z) / (v.z - cam.position.z); L.s.move(i, cam.position.x + (v.x - cam.position.x) * k, cam.position.y + (v.y - cam.position.y) * k); });
    return { L, i };
  }
  groundRidge(o) { const r = this.ridge({ crestAO: 0.3, ...o }); r.z0 = o.z; this.groundRidges.push(r); return r; }
  fall(x, y0, y1, z, w, col, fog) { const f = this.keep(new Fall(x, y0, y1, z, w, col, fog)); this.add(f.mesh); return f; }
  // a light that really lights nearby sprites, grass and ground. r,g,b colour; i intensity; rad reach in metres
  light(x, y, z, col, i, rad, flick = 0) { const l = { x, y, z, col, i, k: 1 / (rad * rad), flick, ph: this.lights.length * 2.3 }; this.lights.push(l); return l; }
  // pooled soft puffs: dust, snow, petals, spray. Call after actors() so they draw in front
  puffs(names, cap = 90) {
    this.puffL = this.layer(0.6, { cap, dynamic: true }); this.puffN = names;
    for (let i = 0; i < cap; i++) this.pf.push({ i: this.puffL.put(names[0], 0, -99, 0.1, { ax: 0.5, ay: 0.5, alpha: 0 }), life: 1, max: 1 });
    this.pk = 0;
  }
  // o: {n, name, spread, vx, vy, up, size, grow, life, alpha, grav, z, mode}
  puff(x, y, o = {}) {
    if (!this.puffL) return;
    const n = o.n || 4;
    for (let k = 0; k < n; k++) {
      const p = this.pf[this.pk++ % this.pf.length], sp = o.spread !== undefined ? o.spread : 0.5;
      p.x = x + (Math.random() - 0.5) * sp * 0.6; p.y = y + Math.random() * 0.1; p.z = (o.z || 0.4) + (Math.random() - 0.5) * 0.5;
      p.vx = (o.vx || 0) + (Math.random() - 0.5) * sp * 2; p.vy = (o.up !== undefined ? o.up : 0.6) * (0.5 + Math.random()); p.grav = o.grav !== undefined ? o.grav : -0.6;
      p.size = (o.size || 0.25) * (0.6 + Math.random() * 0.8); p.grow = o.grow !== undefined ? o.grow : 1.5; p.max = (o.life || 1.1) * (0.7 + Math.random() * 0.6); p.life = 0; p.a = o.alpha !== undefined ? o.alpha : 0.5; p.rot = Math.random() * 6; p.spin = (Math.random() - 0.5) * (o.spin || 0);
      this.puffL.s.frame(p.i, this.F(o.name || this.puffN[(Math.random() * this.puffN.length) | 0]), Math.random() < 0.5);
    }
  }
  makeWater(o) { const w = this.keep(new Water(o, null)); this.add(w.mesh); this.water = w; return w; }
  common() {
    this.def('glow', 128, 128, (c, w, h) => PT.glow(c, w, h, '#ffd9a0'));
    this.def('glowW', 128, 128, (c, w, h) => PT.glow(c, w, h, '#ffffff'));
    this.def('glowA', 128, 128, (c, w, h) => PT.glow(c, w, h, '#ffa850'));   // amber, for lanterns
    this.def('beam', 96, 384, (c, w, h) => PT.beam(c, w, h, this.P.light));
    this.def('shadow', 128, 48, (c, w, h) => PT.shadowBlob(c, w, h));
    this.def('ring', 256, 64, (c, w, h) => PT.ring(c, w, h, '#ffffff'));
    for (let i = 0; i < 3; i++) this.def('fog' + i, 512, 160, (c, w, h) => PT.fogPuff(c, w, h, PT.rng(40 + i)));
  }
  // camper + dog + their shadows, at the current place in the draw order
  actors(o = {}) {
    let boatImg = null;
    if (o.boat) boatImg = nearHull(this.atlas.frames.canoe.canvas);   // the characters draw only the near side of the hull over themselves
    // the canoe floats this high: its painted waterline row stands lift metres over the water, so a band of the hull's belly shows
    // (at 0 it sat level with the water). Camper3D reads boatImg.lift: his frame keeps the hull where it was, the cut moves down
    this.boatLift = o.boat ? (this.d.boatLift !== undefined ? this.d.boatLift : World.BOAT_LIFT) : 0; if (boatImg) boatImg.lift = this.boatLift;
    this.boatImg = boatImg; this.makeChars();
    this.shadows = this.layer(0, { cap: 4, dynamic: true });
    this.shadows.put('shadow', 0, 0, 0.3, { w: 1.2, ay: 0.5, alpha: o.boat ? 0 : 0.8, mode: 3 });
    this.shadows.put('shadow', 0, 0, 0.22, { w: 1.0, ay: 0.5, alpha: o.boat ? 0 : 0.7, mode: 3 });
    this.charB = [];
    const mk = (tex) => { const s = this.keep(new Sprites(tex, 1, true, null)); this.add(s.mesh); this.charB.push([s, tex === this.camper.tex ? 'camper' : 'dog']); return s; };
    if (o.boat) { this.dogR = mk(this.dog.tex); this.dogR.add(this.dog.frame, 0, 0, 0, -this.dog.hM, { ay: this.dog.ay, mode: 2, alpha: 0.36 }); }   // the dog's reflection, drawn first so the canoe's covers its paws
    if (o.boat) { this.camperR = mk(this.camper.tex); this.camperR.add(this.camper.frame, 0, 0, 0, -this.camper.hM, { ay: this.camper.ay, mode: 2, alpha: 0.42 }); }
    if (o.boat) {   // the whole painted canoe (above the water) behind both of them: Moss (drawn next) sits inside it, and the camper's near hull covers his legs
      const cv = this.atlas.frames.canoe.canvas, top = boatImg.top, hm = top + 0.02 + this.boatLift, hc = Math.round(cv.width * hm / 4.9);   // down to just under the waterline
      this.def('canoeBack', cv.width, hc, (c2, w, h) => c2.drawImage(cv, 0, 0, w, hc, 0, 0, w, h), 1, this.lifePage());
      // the hull's own reflection, upside down from the waterline: drawn after the riders' reflections, so it covers the part of them the hull hides
      this.def('canoeNearR', Math.round(cv.width / 2), Math.round(hc / 2), (c2, w, h) => c2.drawImage(boatImg, 0, 0, cv.width, hc, 0, 0, w, h), 1, this.lifePage());   // only the near side of the hull (the mirror never shows the inside)
      this.hullR = this.layer(0, { cap: 1, dynamic: true, page: 9 }); this.hullR.put('canoeNearR', 0, -9, -hm * 0.85, { w: 4.9, ay: 0, root: 0.06, mode: 2, alpha: 0.55, bright: 0.78 });
      this.hullB = this.layer(0, { cap: 1, dynamic: true, page: 9 }); this.hullB.put('canoeBack', 0, -9, hm, { w: 4.9, ay: 0, root: 0.07 });
    }
    this.dogBack = mk(this.dog.tex); this.camperS = mk(this.camper.tex); this.dogFront = mk(this.dog.tex);
    this.dogBack.add(this.dog.frame, 0, 0, 0, this.dog.hM, { ay: this.dog.ay }); this.dogFront.add(this.dog.frame, 0, 0, 0, this.dog.hM, { ay: this.dog.ay });
    this.camperS.add(this.camper.frame, 0, 0, 0, this.camper.hM, { ay: this.camper.ay });
    this.trash.push({ dispose: () => { for (const c of [this.camper, this.dog]) { if (c.dispose) c.dispose(); else c.tex.dispose(); } } });
    this.glowL = this.layer(0.2, { cap: 6, dynamic: true });
    this.glowL.s.mesh.renderOrder = this.camperS.mesh.renderOrder + 0.4;   // the lantern's glow belongs to the camper: Moss in front of him is drawn over it
    this.lanternGlow = this.glowL.put('glowA', 0, 0, 4.2, { ax: 0.5, ay: 0.5, mode: 1, alpha: 0 });   // amber, so the lantern's halo never reads as a white disc
    this.lanternCore = this.glowL.put('glow', 0, 0, 0.7, { ax: 0.5, ay: 0.5, mode: 1, alpha: 0 });
  }
  // the two looks for the camper and the dog: painted 2D puppets, or the 3D models rendered to a texture each frame
  makeChars() {
    const C = World.use3D && World.C3D ? World.C3D : null;
    this.camper = C ? new C.Camper3D(this.boatImg) : new Camper(this.boatImg); this.dog = C ? new C.Dog3D() : new Dog(); this.is3D = !!C;
    this.camper.light = this.dog.light = this.P.light; this.camper.shade = this.dog.shade = this.P.shade;
  }
  // switch looks in place, mid-walk
  swapChars() {
    if (!this.camper) return;
    const oc = this.camper, od = this.dog; this.makeChars();
    for (const k of ['phase', 'gait', 'sit', 'kneel', 'lantern', 'look', 'pad', 'padPh', 't']) if (oc[k] !== undefined) this.camper[k] = oc[k];
    for (const k of ['phase', 'gait', 'run', 'sit', 'sniff', 'lie', 'wag', 't']) if (od[k] !== undefined) this.dog[k] = od[k];
    for (const [b, who] of this.charB) b.mat.uniforms.uTex.value = who === 'camper' ? this.camper.tex : this.dog.tex;
    for (const c of [oc, od]) { if (c.dispose) c.dispose(); else c.tex.dispose(); }
  }
  // A chapter that walks first and boards a boat halfway (the water city: def.boatFrom). boatPrep(H), during the build: the hull's
  // pieces from its painting. toBoat(), at the boarding: the riders become boat-mode characters (seated, Moss at the bow) with their
  // reflections and the hull, drawn just under them in the draw order, as actors({boat}) makes them for a canoe chapter.
  // H: {name (atlas frame of the painted boat), w (m, its painted width), top (m its top edge stands over the waterline), line ([[u, v]...]:
  // the near gunwale traced on the painting, fractions; v 0 keeps the column whole), dx (m: the hull's centre ahead of the camper's
  // place), lift, passenger (true: the camper rides, someone else rows), seatDX/seatDY (m), dogX/dogY (m: Moss's place in it)}
  boatPrep(H) {
    const f = this.F(H.name), cv = f && f.canvas; if (!cv) { console.warn('no hull art', H.name); return; }
    const n = document.createElement('canvas'); n.width = cv.width; n.height = cv.height; const c = n.getContext('2d'), k = cv.width / H.w;
    c.drawImage(cv, 0, 0); c.globalCompositeOperation = 'destination-out'; c.filter = `blur(${Math.max(1, cv.width / 1400).toFixed(1)}px)`; c.beginPath(); c.moveTo(0, -10);
    for (const [u, v] of H.line) c.lineTo(u * cv.width, v <= 0 ? -10 : v * cv.height);
    c.lineTo(cv.width, -10); c.closePath(); c.fill();
    const lift = H.lift !== undefined ? H.lift : 0;
    Object.assign(n, { full: cv, top: H.top, w: H.w, dx: H.dx || 0, lift, passenger: !!H.passenger, seatDX: H.seatDX || 0, seatDY: H.seatDY || 0, dogX: H.dogX, dogY: H.dogY }); cv.top = H.top;
    const hc = Math.min(cv.height, Math.round(k * (H.top + 0.02 + lift))), hm = hc / k, pg = this.lifePage();
    this.def(H.name + 'Back', cv.width, hc, (c2, w, h) => c2.drawImage(cv, 0, 0, cv.width, hc, 0, 0, w, h), 1, pg);
    // (reflPad: clear margin left and right of the mirror image, a fraction of its width: the water's wavering moves the paint sideways, and
    // without a margin the hull's tips were cut off straight at the sprite's edge)
    const rp = H.reflPad || 0;
    this.def(H.name + 'NearR', Math.round(cv.width / 2 * (1 + 2 * rp)), Math.round(hc / 2), (c2, w, h) => c2.drawImage(n, 0, 0, cv.width, hc, w * rp / (1 + 2 * rp), 0, w / (1 + 2 * rp), h), 1, pg);
    this.hullDef = { ...H, img: n, lift, hm };
  }
  toBoat() {
    const H = this.hullDef; if (!H || this.boatImg || !this.camper) return false;
    this.boatImg = H.img; this.boatLift = H.lift; this.hullDx = H.dx || 0;
    const oc = this.camper, od = this.dog; this.makeChars();
    for (const k of ['lantern', 'look', 't']) if (oc[k] !== undefined) this.camper[k] = oc[k];
    for (const k of ['wag', 't']) if (od[k] !== undefined) this.dog[k] = od[k];
    for (const [b, who] of this.charB) b.mat.uniforms.uTex.value = who === 'camper' ? this.camper.tex : this.dog.tex;
    for (const c of [oc, od]) { if (c.dispose) c.dispose(); else c.tex.dispose(); }
    // just under the riders: Moss's mirror image, the camper's, the hull's near side mirrored, the whole hull
    const base = this.dogBack.mesh.renderOrder, at = (m, k) => { m.renderOrder = base - k; };
    const mk = (tex, who, k) => { const s = this.keep(new Sprites(tex, 1, true, null)); this.add(s.mesh); at(s.mesh, k); this.charB.push([s, who]); return s; };
    this.dogR = mk(this.dog.tex, 'dog', 0.8); this.dogR.add(this.dog.frame, 0, 0, 0, -this.dog.hM, { ay: this.dog.ay, mode: 2, alpha: 0.36 });
    this.camperR = mk(this.camper.tex, 'camper', 0.6); this.camperR.add(this.camper.frame, 0, 0, 0, -this.camper.hM, { ay: this.camper.ay, mode: 2, alpha: 0.42 });
    this.hullR = this.layer(0, { cap: 1, dynamic: true, page: 9 }); at(this.hullR.s.mesh, 0.4); this.hullR.put(H.name + 'NearR', 0, -9, -H.hm * 0.85, { w: H.w * (1 + 2 * (H.reflPad || 0)), ay: 0, root: 0.03, mode: 2, alpha: 0.6, bright: 0.55 });
    this.hullB = this.layer(0, { cap: 1, dynamic: true, page: 9 }); at(this.hullB.s.mesh, 0.2); this.hullB.put(H.name + 'Back', 0, -9, H.hm, { w: H.w, ay: 0, root: H.root !== undefined ? H.root : 0.07 });
    for (let i = 0; i < 2; i++) this.shadows.s.look(i, 0);   // afloat: no shadows on the ground
    return true;
  }
  placeActors(S0) {
    // a chapter played as Moss (dogplay.js): S.px is the dog, and the camper sits where the chapter put him (S.campX), or nowhere
    const S = this.d.dogPlay ? Object.create(S0, { px: { value: S0.campX !== undefined ? S0.campX : -999 }, py: { value: this.ground(S0.campX !== undefined ? S0.campX : 0) }, facing: { value: S0.campF || 1 } }) : S0;
    const c = this.camper, d = this.dog, fw = S.py, lift = this.boatLift || 0, fy = fw + lift, cm = this.is3D ? 3 : 0;   // fw: the water under the canoe; fy: where the riders' frame stands (lifted with the hull)
    if (c.setWorld) { c.setWorld(S.px, fy, 0, S.facing); d.setWorld(S.dog.x, S.dog.y, S.dog.z, S.dog.facing); }
    // where the two of them are on screen, so foreground things can thin out over them
    { const g = this.gfx, bo = this.d.boat ? [(-1.2 + ((this.boatImg && this.boatImg.seatDX) || 0)) * S.facing, -0.4 + ((this.boatImg && this.boatImg.seatDY) || 0)] : [0, 0], a0 = g.project(S.px + bo[0], fy + 0.9 + bo[1], 0), a1 = g.project(S.px + bo[0] + 0.45, fy + 1.85 + bo[1], 0), b0 = g.project(S.dog.x, S.dog.y + 0.32, S.dog.z), b1 = g.project(S.dog.x + 0.55, S.dog.y + 0.75, S.dog.z);   // (bo: in the canoe the camper sits at the stern)
      U.uOccA.value.set(a0[0], a0[1], Math.max(0.005, a1[0] - a0[0]), Math.max(0.005, a1[1] - a0[1])); U.uOccB.value.set(b0[0], b0[1], Math.max(0.005, b1[0] - b0[0]), Math.max(0.005, b1[1] - b0[1])); }
    this.camperS.set(0, c.frame, S.px, fy, 0, c.hM, { ay: c.ay, flip: S.facing < 0, bright: S.charBright || 1, mode: cm, rot: S.camRot || 0 });   // camRot / dogRot: a mine cart leans them with it
    if (this.camperR) this.camperR.set(0, c.frame, S.px, fw - 0.02 - 0.85 * lift, 0, -c.hM * 0.85, { ay: c.ay, mode: 2, alpha: 0.4, bright: 0.8, root: 0.3 });
    if (this.hullB) { this.hullB.s.move(0, S.px + (this.hullDx || 0), fw - 0.02, 0); this.hullB.s.rot(0, c.boatPitch || 0); }
    if (this.hullR) { const gk = this.d.boatPitch ? Math.min(1, this.d.boatPitch(S.px) / 0.05) : 0; this.hullR.s.move(0, S.px + (this.hullDx || 0), fw + 0.017, 0); this.hullR.s.rot(0, -(c.boatPitch || 0)); this.hullR.s.look(0, 0.55 * (1 - gk)); }
    if (this.dogR) this.dogR.set(0, d.frame, S.dog.x, 2 * fw - (S.dog.y + lift) - 0.04, S.dog.z, -d.hM * 0.85, { ay: d.ay, flip: S.dog.facing < 0, mode: 2, alpha: 0.36, bright: 0.8, root: 0.5 });   // (root: what the hull hides of him stays out of the mirror too)
    // (X1c lead) S.dogBright: a chapter may light Moss apart from the camper (his orange fur blew out under the workshop hall's lamps); unset = as before
    const dz = S.dog.z, back = dz < 0;
    const dy = S.dog.y + lift;   // (in the canoe Moss rides up with the hull)
    this.dogBack.set(0, d.frame, S.dog.x, dy, dz, d.hM, { ay: d.ay, flip: S.dog.facing < 0, alpha: back ? 1 : 0, bright: S.dogBright || S.charBright || 1, mode: cm, rot: S.dogRot || 0 });
    this.dogFront.set(0, d.frame, S.dog.x, dy, dz, d.hM, { ay: d.ay, flip: S.dog.facing < 0, alpha: back ? 0 : 1, bright: S.dogBright || S.charBright || 1, mode: cm, rot: S.dogRot || 0 });
    if (!this.d.boat) {
      this.shadows.s.move(0, S.px, fy + 0.0, 0); this.shadows.s.move(1, S.dog.x, dy, dz);
    }
    const lan = c.lantern;
    if (lan > 0.01) {
      const lx = S.px + c.lanternPos[0] * S.facing, ly = fy + c.lanternPos[1];
      const fl = 0.9 + 0.1 * Math.sin(this.T * 11) * Math.sin(this.T * 4.3);
      this.glowL.s.move(this.lanternGlow, lx, ly); this.glowL.s.look(this.lanternGlow, lan * 0.15 * fl, 1);
      this.glowL.s.move(this.lanternCore, lx, ly); this.glowL.s.look(this.lanternCore, lan * 0.42 * fl, 1);
    } else { this.glowL.s.look(this.lanternGlow, 0); this.glowL.s.look(this.lanternCore, 0); }
  }
  // palette at progress p
  pal(p) {
    const K = this.d.keys; let a = K[0], b = K[K.length - 1];
    for (let i = 0; i < K.length - 1; i++) if (p >= K[i].at && p <= K[i + 1].at) { a = K[i]; b = K[i + 1]; break; }
    const t = b.at > a.at ? Math.min(1, Math.max(0, (p - a.at) / (b.at - a.at))) : 0, s = t * t * (3 - 2 * t), o = {};
    for (const k in a) {
      const va = a[k], vb = b[k] !== undefined ? b[k] : va;
      if (typeof va === 'string') { const x = PT.v3(va), y = PT.v3(vb); o[k] = [lerp(x[0], y[0], s), lerp(x[1], y[1], s), lerp(x[2], y[2], s)]; }
      else if (Array.isArray(va)) o[k] = va.map((v, i) => lerp(v, vb[i], s));
      else o[k] = lerp(va, vb, s);
    }
    return o;
  }
  tick(S, dt) {
    this.T += dt; if (S.fadeTo >= 1) this.wakeT = performance.now();   // (engX, phones: see park)
    const p = Math.min(1, Math.max(0, S.px / this.len)), q = this.pal(S.palP !== undefined ? S.palP : p), su = this.sky.u, cam = this.gfx.cam;
    this.q = q;
    su.uTop.value.set(...q.top); su.uMid.value.set(...q.mid); su.uBot.value.set(...q.bot); su.uSunC.value.set(...q.sunC); su.uDiscC.value.set(...q.discC);
    const sx0 = q.sun[0] - (p - 0.5) * 0.08;
    su.uSun.value.set(sx0, q.sun[1]); su.uSunR.value = q.sunR; su.uGlow.value = q.glow; su.uStars.value = q.stars || 0; su.uAurora.value = (q.aurora || 0) * (S.auroraBoost || 1);
    su.uMoon.value = q.moon || 0; su.uMilky.value = q.milky || 0; su.uScroll.value = cam.position.x * 0.004;
    su.uHor.value = this.gfx.project(cam.position.x, cam.position.y, -1e5)[1];
    let sx = sx0, sy = q.sun[1];
    if (this.bd && this.water && this.d.shoreV !== undefined) { const ly = this.gfx.project(cam.position.x, this.water.o.y, this.water.o.zFar)[1]; this.bd.o.vo = this.d.shoreV - 0.5 - (ly - 0.5) * this.bd.u.uVs.value; this.bd.u.uVo.value = this.bd.o.vo; }
    if (this.bd) { const s = this.bd.update(this.d.backPan ? this.d.backPan(S.camX) : (S.camX - 6) / (this.len - 8), this.gfx.w / this.gfx.h); sx = s[0]; sy = s[1]; if (q.backMix !== undefined) this.bd.u.uMix.value = q.backMix; if (q.backTint) this.bd.u.uTint.value.set(...q.backTint); su.uSun.value.set(sx, sy); }
    if (this.d.skyOverlay && q.glow > 0) su.uSun.value.set(q.sun[0], q.sun[1]);   // the summit's dawn glow sits low on the right, where the key says
    U.uFogC.value.set(...q.fog); U.uAmb.value.set(...q.amb); U.uSunScr.value.set(sx, sy); U.uSunC.value.set(...q.sunC); U.uWind.value = q.wind !== undefined ? q.wind : 1;
    // light direction, rim and key strength, shafts, focus
    const lk = this.look, asp = this.gfx.w / this.gfx.h;
    U.uSunDir.value.set((sx - 0.5) * 2 * asp * 0.7, (sy - 0.45) * 1.6 + 0.2, lk.sunZ !== undefined ? lk.sunZ : -0.5).normalize();
    U.uSunK.value = q.key !== undefined ? q.key : (lk.key !== undefined ? lk.key : 0.3); U.uRimK.value = q.rim !== undefined ? q.rim : (lk.rim !== undefined ? lk.rim : 0.6);
    su.uCir.value = q.cir !== undefined ? q.cir : (lk.cir || 0); if (q.cirC) su.uCirC.value.set(...q.cirC); else if (lk.cirC) su.uCirC.value.set(...lk.cirC);
    U.uCook.value.set(q.cook !== undefined ? q.cook : (lk.cook || 0), lk.cookS || 0.06, lk.cookV ? lk.cookV[0] : 0.004, lk.cookV ? lk.cookV[1] : 0.0012); U.uCookC.value.set(...(q.cookC || lk.cookC || [0, 0, 0]));
    this.gfx.dof = lk.dof || 0; this.gfx.paint = lk.paint || 0;
    this.gfx.post.uRays.value = (q.rays !== undefined ? q.rays : (lk.rays || 0)) * (S.raysK !== undefined ? S.raysK : 1);
    // the four lights nearest the camera
    const cand = this.lights.slice();
    if (this.camper && this.camper.lantern > 0.02) cand.push({ x: S.px + this.camper.lanternPos[0] * S.facing, y: S.py + (this.boatLift || 0) + this.camper.lanternPos[1], z: 0.25, col: [1, 0.72, 0.36], i: this.camper.lantern * 1.15, k: 1 / (4.2 * 4.2), flick: 0.12, ph: 0 });
    const lw = (a) => Math.abs(a.x - S.px) + Math.abs(a.z) * 0.5 - a.i * 2;
    cand.sort((a, b) => lw(a) - lw(b));
    for (let i = 0; i < 4; i++) {
      const l = cand[i], P = U.uLP.value[i], C = U.uLC.value[i];
      if (l) { const fl = 1 - l.flick * (0.5 + 0.5 * Math.sin(this.T * 9.7 + l.ph) * Math.sin(this.T * 4.1 + l.ph * 1.7)); P.set(l.x, l.y, l.z, l.k); C.set(l.col[0], l.col[1], l.col[2], l.i * fl * (lk.lightK !== undefined ? lk.lightK : 1)); }
      else { P.set(0, -999, 0, 1); C.set(0, 0, 0, 0); }
    }
    for (const p of this.pf) {
      if (p.life >= p.max) continue;
      p.life += dt; const u = Math.min(1, p.life / p.max);
      p.vy += p.grav * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= 1 - dt * 1.5; p.rot += p.spin * dt;
      const sz = p.size * (1 + p.grow * u), ps = this.puffL.s;
      ps.move(p.i, p.x, p.y, p.z); ps.size(p.i, sz, sz); ps.rot(p.i, p.rot); ps.look(p.i, u >= 1 ? 0 : p.a * Math.sin(Math.min(1, u * 4) * 1.57) * (1 - u));
    }
    const post = this.gfx.post; post.uBloom.value = q.bloom !== undefined ? q.bloom : 0.9; post.uCon.value = lk.con || 1.06; post.uVig.value = lk.vig !== undefined ? lk.vig : 0.32; post.uSat.value = q.sat !== undefined ? q.sat : 1.06; post.uTint.value.set(...(q.tint || [1, 1, 1]));
    for (const pt of this.parts) if (pt.follow) { pt.u.uOrigin.value.x = cam.position.x; pt.u.uOrigin.value.y = pt.y0 + (S.camGY || 0); }
    if (this.water) { this.water.u.uLineY.value = this.gfx.project(cam.position.x, this.water.o.y, this.water.o.zFar)[1]; this.water.u.uSkyC.value.set(...q.mid); }
    const hc = cam.position.y - this.ground(cam.position.x);
    for (const r of this.groundRidges) { r.u.uPath.value.x = hc * (-r.z0 / cam.position.z) * 1.0; r.u.uGk.value = cam.position.z / Math.max(0.5, hc); }
    // at the fires, captions rise above the seated pair; the move waits until no caption is showing, so one never jumps from bottom to top
    // (S.capTop: a chapter may ask for the top line too, where its camera stands the pair on the caption line)
    { const want = (!!S.ending && this.d.endKind !== 'walk') || !!S.capTop, st = document.getElementById('story');
      if (want !== document.body.classList.contains('seated') && !(st && parseFloat(getComputedStyle(st).opacity || '0') > 0.02)) { document.body.classList.toggle('seated', want); if (want && st && st.style.bottom) st.style.bottom = ''; } }
    for (const f of this.ticks) f(S, dt, this.T);
  }
  // the next chapter is being built: this one's atlas canvases go now (its pages stay on the GPU while it is still drawn)
  release() { for (const a of [this.atlas, ...Object.values(this.pages || {})]) a.release(); }
  // (its pictures too: an edited picture is a canvas, and anything still holding this world would otherwise hold them all)
  dispose() { for (const t of this.trash) t.dispose && t.dispose(); for (const k in this.imgs || {}) if (this.imgs[k] instanceof HTMLCanvasElement) freeCanvas(this.imgs[k]); this.imgs = {}; }
}
// how high the canoe floats (metres its painted waterline stands over the water); a chapter may set def.boatLift
World.BOAT_LIFT = 0.1;
export { PT, Fire, Fall, U };
