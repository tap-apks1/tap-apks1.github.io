// Things along the road the walker can touch. A chapter registers them with W.interact({...}):
//   x      where it is (a number, or a function for things that move)
//   r      reach in metres (default 1.5)
//   onAct  (S, it) => {}: what happens
//   auto   fires by walking through instead of by pressing space (dog: true lets Moss set it off too)
//   once   false: it can be used again after `again` seconds (default: one use)
//   hint   the verb shown beside it, e.g. 'ring'; y, z: where the prompt floats (world)
//   when   (S) => bool: only offered while this holds
export class Interact {
  constructor() { this.list = []; this.cur = null; }
  add(o) { const it = { r: 1.5, z: 0, once: true, again: 2.5, used: false, cool: 0, ...o }; this.list.push(it); return it; }
  // every frame: fire the walk-through ones, and pick the nearest one in reach for the action key
  update(S, dt, live) {
    let best = null, bd = 1e9;
    for (let k = 0; k < this.list.length; k++) {
      const it = this.list[k];
      if (it.cool > 0) it.cool -= dt;
      if ((it.used && it.once) || it.cool > 0 || !live) continue;
      const x = typeof it.x === 'function' ? it.x() : it.x; let d = Math.abs(S.px - x);
      if (it.dog && Math.abs(S.dog.x - x) < d) d = Math.abs(S.dog.x - x);
      if (d > it.r || (it.when && !it.when(S))) continue;
      if (it.auto) { this.fire(it, S); continue; }
      if (d < bd) { bd = d; best = it; }
    }
    this.cur = best;
  }
  // the action key: true if something along the road took it
  act(S) { if (!this.cur) return false; this.fire(this.cur, S); this.cur = null; return true; }
  fire(it, S) { it.used = true; it.cool = it.again; it.onAct(S, it); }
}

// the quiet prompt that floats beside whatever is in reach: a few spaced letters, no box
let el = null, shown = null, vis = 0;
const coarse = typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches;   // touch devices are told to tap
export function prompt(it, gfx, ground, lift) {   // lift: metres above the ground (default: over the camper's head)
  // the caption never sits on the controls hint: when the hint wraps onto more lines (phones) the caption rises above it
  { const st = document.getElementById('story'), hi = document.getElementById('hint');
    if (st && hi && !document.body.classList.contains('seated')) {
      const hv = parseFloat(hi.style.opacity || '0') > 0.05 && hi.textContent, r = hv ? hi.getBoundingClientRect() : null;
      const want = r && r.height ? Math.max(0, innerHeight - r.top + 10) : 0;
      if (want > 0 && st.getBoundingClientRect().bottom > r.top - 6) st.style.bottom = want + 'px'; else if (!want && st.style.bottom) st.style.bottom = '';
    }
    // (lead r13) captions at the top: a lift left over from the bottom position would pin the box between top and bottom, so it
    // stretched down the screen and its dark backing thinned to nothing (seen on the Mac, where the webfont wraps the hint)
    else if (st && st.style.bottom && document.body.classList.contains('seated')) st.style.bottom = '';
  }
  if (!el) {
    el = document.createElement('div'); el.className = 'ui'; el.id = 'reach';
    el.style.cssText = 'left:0;top:0;font-size:clamp(14px,1.25vw,18px);letter-spacing:.24em;padding:.45em 1.1em .4em 1.3em;border-radius:999px;background:rgba(14,12,20,.74);backdrop-filter:blur(3px);-webkit-backdrop-filter:blur(3px);color:#fff8ec;text-shadow:0 1px 2px rgba(0,0,0,.5);text-transform:uppercase;white-space:normal;max-width:calc(100vw - 32px);box-sizing:border-box;text-align:center;opacity:0;transition:opacity .7s ease;will-change:transform,opacity';
    document.body.appendChild(el);
  }
  const card = document.getElementById('card');   // never over a chapter's title card
  const tt = document.getElementById('title');
  // nor over the game title while it fades out
  const titled = (card && parseFloat(getComputedStyle(card).opacity) > 0.05) || (tt && tt.style.display !== 'none' && parseFloat(getComputedStyle(tt).opacity) > 0.02);
  { const hi = document.getElementById('hint'); if (hi) hi.style.visibility = titled ? 'hidden' : ''; }   // the controls hint waits for the title card too
  const want = it && !(it.used && it.once) && !(it.cool > 0) && it.hint && !titled ? it : null;
  if (want && want !== shown) { shown = want; el.textContent = (coarse ? 'tap' : 'space') + '  ·  ' + want.hint; }
  const v = want ? 1 : 0;
  if (v !== vis) { vis = v; el.style.opacity = v ? 0.9 : 0; }
  if (want) {
    const x = typeof want.x === 'function' ? want.x() : want.x, hy = ground(x) + (lift !== undefined ? lift : 2.35), y = want.y !== undefined ? Math.max(want.y, hy) : hy;   // always above the camper's head, never behind it
    const p = gfx.project(x, y, want.z || 0);
    const hw = el.offsetWidth / 2 + 16, px = Math.min(innerWidth - hw, Math.max(hw, p[0] * innerWidth));   // never off the side of the screen
    let py = (1 - p[1]) * innerHeight; const hh = el.offsetHeight / 2 + 8;
    // never sit on the controls hint either
    { const hi = document.getElementById('hint'); if (hi && hi.textContent && hi.style.visibility !== 'hidden' && parseFloat(getComputedStyle(hi).opacity) > 0.05) { const r = hi.getBoundingClientRect(); if (r.height && py + hh > r.top - 4 && py - hh < r.bottom) py = r.top - 4 - hh; } }
    const st = document.getElementById('story');   // never sit on top of a caption: lift the pill just above it
    if (st && parseFloat(st.style.opacity || '0') > 0.05 && st.textContent) { const r = st.getBoundingClientRect(); if (r.height && py + hh > r.top && py - hh < r.bottom) py = r.top - hh; }
    py = Math.max(hh, py);
    const mu = document.getElementById('mute');   // and never under the sound button in the corner
    if (mu) { const r = mu.getBoundingClientRect(); if (r.width && py - hh < r.bottom + 4 && px + hw - 12 > r.left - 6) py = r.bottom + hh + 8; }
    el.style.transform = `translate(-50%,-50%) translate(${px.toFixed(1)}px,${py.toFixed(1)}px)`;
  }
}
