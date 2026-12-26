// Santa's Workshop (l34_xworkshop.js): shared helper for the chapter's painted zones. Each zone is its own module with its own art folder
// and atlas page, so several painters can work on the Workshop at once:
//   l34_hallw.js  the hall's west half  (x 128..178)   art/xw_hallw   page 10
//   l34_halle.js  the hall's east half  (x 178..232)   art/xw_halle   page 11
//   l34_out.js    the village and yard  (x -20..90, 296..340)   art/xw_out   page 12
// A module exports: load(W, Z) (async: its art into its atlas page) and build(W, Z) (its layers, figures and ticks).
// Draw order is creation order in this engine (world.js add()), and the zones are built last: ALWAYS make layers with Z.layer(), which slots
// them in by depth among the chapter's own layers of that place. Never call W.R in a zone (it would shift the chapter's seeded layout): use Z.R.
import * as PT from './paint.js';

export function makeZones(W, V, env) {
  const known = [];   // the chapter's own layers: {place, z, mesh}; filled by note()
  let n = 0;
  const Z0 = {
    ...env, V,
    note(place, L) { const m = L && L.s && L.s.mesh; if (m && L.z !== undefined) known.push({ place, z: L.z, mesh: m }); },
    // a layer at depth z in place 'vil' | 'hall' | 'yard', drawn after every layer of that place that is farther away or as far
    layer(place, z, o = {}) {
      const L = (env.rawLayer || W.layer.bind(W))(z, o), m = L.s.mesh;
      let under = -Infinity, over = Infinity;
      for (const k of known) { if (k.place !== place) continue; const r = k.mesh.renderOrder; if (k.z <= z) under = Math.max(under, r); }
      for (const k of known) { if (k.place !== place) continue; const r = k.mesh.renderOrder; if (k.z > z && r > under) over = Math.min(over, r); }
      if (under > -Infinity) m.renderOrder = under + Math.min(0.5, (over - under) * 0.5) * (1 - 1 / (2 + n++));
      known.push({ place, z, mesh: m });
      env.lists[place].push(m);
      return L;
    },
    // any other mesh (particles) of a place: shown and hidden with it
    own(place, mesh) { env.lists[place].push(mesh); return mesh; },
    here(place) { return V.ph === place; },
  };
  return {
    note: Z0.note,
    zone(dir, page, seed) {
      const meta = {}, imgs = {};
      return Object.assign(Object.create(null), Z0, {
        dir, page, meta, imgs, R: PT.rng(seed),
        // manifest: { sprites: { name: { h: atlas height px, m: real height in metres, foot: 0..1 (feet as a share of the width), ... } } };
        // files are art/<dir>/<name>.png (keep every name prefixed, e.g. wa_sewer0). A missing folder just leaves the zone empty.
        async art() {
          let man; try { const r = await fetch(`art/${dir}/manifest.json`, { cache: 'no-cache' }); if (!r.ok) return false; man = await r.json(); } catch (e) { return false; }
          const names = Object.keys(man.sprites || {});
          const load = (nm, tries = 4) => new Promise((res) => { const im = new Image(); im.onload = () => { imgs[nm] = im; res(); }; im.onerror = () => { if (tries > 1) setTimeout(() => load(nm, tries - 1).then(res), 250); else { console.warn('zone art missing', dir, nm); res(); } }; im.src = `art/${dir}/` + nm + '.webp'; });
          for (let i = 0; i < names.length; i += 8) await Promise.all(names.slice(i, i + 8).map((nm) => load(nm)));
          for (const nm of names) { const im = imgs[nm], q = man.sprites[nm]; if (!im) continue; meta[nm] = q;
            const ph = Math.min(q.h || im.height, im.height), pw = Math.max(2, Math.round(im.width * ph / im.height));
            W.page(page).def(nm, pw, ph, (c, w, h) => c.drawImage(im, 0, 0, w, h), 1); }
          await W.breathe();
          return true;
        },
        has(nm) { return !!meta[nm]; },
        m(nm) { return (meta[nm] && meta[nm].m) || 1; },
        foot(nm) { return meta[nm] && meta[nm].foot !== undefined ? meta[nm].foot : 0.5; },
      });
    },
  };
}

// ticks added since index n0: one that throws is reported once and switched off, instead of stopping the game every frame
export function guardTicks(W, n0, name) {
  for (let i = n0; i < W.ticks.length; i++) { const f = W.ticks[i]; let off = false; W.ticks[i] = (S, dt, T) => { if (off) return; try { return f(S, dt, T); } catch (e) { off = true; console.warn('magic tick off:', name, e && e.message); } }; }
}
// One extra painted module on top of a whole chapter (reindeer, sleigh, world): in the chapter's def, build: withMagic(build, MODULE, {...}).
// Every layer the chapter makes is noted, so Z.layer('all', z, o) slots the module's layers in by depth. env: anything the module needs (g, ...).
export function withMagic(base, mod, env) {
  return async (W) => {
    const raw = W.layer.bind(W), V = { ph: 'all' }, zn = makeZones(W, V, { lists: { all: [] }, rawLayer: raw, ...env });
    W.layer = (z, o) => { const L = raw(z, o); zn.note('all', L); return L; };
    try { await base(W); } finally { W.layer = raw; }
    const Z = zn.zone(env.dir, env.page, env.seed || 7);
    // the added magic must never keep a chapter from starting: if its art or its build fails (a picture lost on a bad connection), the chapter
    // runs without it, and its ticks that throw are dropped
    const n0 = W.ticks.length;
    try { await mod.load(W, Z); mod.build(W, Z); } catch (e) { console.warn('magic left out:', env.dir, e && e.message); W.ticks.length = n0; return; }
    guardTicks(W, n0, env.dir);
  };
}
