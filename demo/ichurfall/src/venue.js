// Choosing the ground: the arenas as panes of glass in a ring, and the chapter
// to fight in the pill beneath.
import { faceStyle } from './faces.js';
import { ARENAS } from './arenas.js';
import { ICONS } from './icons.js';

/** hooks: { arena(), setArena(id), chapters(), setChapter(i), fight(), back() } */
export function createVenue(root, hooks) {
  const flow = root.querySelector('.flow'), pill = root.querySelector('.pill'), dots = root.querySelector('.dots');
  let at = 0, settle = 0;

  function build() {
    flow.replaceChildren(...ARENAS.map((a, i) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'pane rim';
      b.setAttribute('role', 'option');
      b.innerHTML = `<img src="assets/places/${a.id}.webp" alt="" draggable="false"><span class="cap"><span class="count">${i + 1} / ${ARENAS.length}</span><h3>${a.name}</h3><small>${a.place}</small><p>${a.about}</p></span>`;
      b.addEventListener('click', () => (i === at ? hooks.fight() : go(i)));
      return b;
    }));
    dots.replaceChildren(...ARENAS.map(() => document.createElement('i')));
  }

  function place() {
    const n = ARENAS.length;
    [...flow.children].forEach((b, i) => {
      const d = ((i - at + n + Math.floor(n / 2)) % n) - Math.floor(n / 2), s = Math.sign(d), far = Math.abs(d);
      b.style.cssText = `--x:${s * (far === 1 ? 428 : far === 2 ? 706 : 0)};--z:${-far * 190};--r:${-s * (far === 1 ? 34 : 42)};--n:${9 - far};--o:${far > 2 ? 0 : 1}`;
      b.setAttribute('aria-selected', d === 0);
      b.tabIndex = d === 0 ? 0 : -1;
    });
    [...dots.children].forEach((d, i) => d.classList.toggle('on', i === at));
  }
  function go(i) {
    at = (i + ARENAS.length) % ARENAS.length;
    place();
    // The place itself changes behind the glass once the choice rests.
    clearTimeout(settle);
    settle = setTimeout(() => hooks.setArena(ARENAS[at].id), 420);
  }

  function chapters() {
    const list = hooks.chapters(), i = list.findIndex((c) => c.picked), c = list[i];
    pill.innerHTML = `<button type="button" class="round" data-step="-1" aria-label="Chapter before" ${i ? '' : 'disabled'}>${ICONS.left}</button>
      <span class="who">${c.faces.map((f) => `<span><img src="assets/cards/${f}.webp" style="${faceStyle(f)}" alt=""></span>`).join('')}</span>
      <span class="say"><b>Chapter ${['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII'][i]}: ${c.name}</b><span>${c.foes}</span></span>
      <button type="button" class="round" data-step="1" aria-label="${list[i + 1] && !list[i + 1].open ? `Defeat ${c.boss} to open the next chapter` : 'Next chapter'}" ${list[i + 1]?.open ? '' : 'disabled'} title="${list[i + 1] && !list[i + 1].open ? `Defeat ${c.boss} to open it` : ''}">${list[i + 1] && !list[i + 1].open ? ICONS.lock : ICONS.right}</button>`;
    for (const b of pill.querySelectorAll('[data-step]')) b.addEventListener('click', () => { hooks.setChapter(i + +b.dataset.step); chapters(); });
  }

  // Keys: left and right among arenas, up and down among chapters.
  addEventListener('keydown', (e) => {
    if (root.hidden) return;
    const d = { ArrowRight: 1, KeyD: 1, ArrowLeft: -1, KeyA: -1 }[e.code], c = { ArrowUp: 1, KeyW: 1, ArrowDown: -1, KeyS: -1 }[e.code];
    if (d) { e.preventDefault(); go(at + d); }
    else if (c) { e.preventDefault(); pill.querySelector(`[data-step="${c}"]:not(:disabled)`)?.click(); }
    else if (e.code === 'Escape') hooks.back();
  });
  // A swipe or a drag turns the ring; so does the wheel.
  let x0 = null;
  flow.addEventListener('pointerdown', (e) => { x0 = e.clientX; });
  flow.addEventListener('pointerup', (e) => { if (x0 !== null && Math.abs(e.clientX - x0) > 60) go(at + (e.clientX < x0 ? 1 : -1)); x0 = null; });
  let wheelAt = 0;
  flow.addEventListener('wheel', (e) => { const t = performance.now(); if (t - wheelAt < 350) return; wheelAt = t; go(at + Math.sign(e.deltaY || e.deltaX)); }, { passive: true });

  return {
    open() {
      if (!flow.children.length) build();
      at = Math.max(0, ARENAS.findIndex((a) => a.id === hooks.arena()));
      place();
      chapters();
      root.querySelector('[data-action="fight"]').focus({ preventScroll: true });
    },
    /** Make sure the chosen ground is the one that will be fought on. */
    commit() { clearTimeout(settle); hooks.setArena(ARENAS[at].id); },
  };
}
