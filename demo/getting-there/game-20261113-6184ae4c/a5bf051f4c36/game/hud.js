// A small, quiet HUD in the top-left corner: Grandpa's lantern, the chapter's numeral and name, the road through the chapter
// (Moss's paw walks along it toward the map), and a row of little lanterns, one lit for each moment found along the way
// (each different thing you stopped to do: put a cap back, pet Moss, light a lantern...). Only moments found are shown, never
// a total, so a chapter never looks unfinished. Bright at a chapter's start and when a lantern is lit, dim the rest of the
// time; hidden on the title, chapter cards, the chapter menu, the seated endings and the end card.
const ICON = (n) => 'art/hud/' + n + '.webp';
let el = null, nameEl, fillEl, pawEl, foundEl, nextEl, chap = -1, found = 0, seen = null, prog = 0, freshT = 0, shown = -1, vis = false;
const ROAD = 180, MAPW = 18, PAWW = 14;

function build() {
  const css = document.createElement('style');
  css.textContent = `
  #hud { position: fixed; left: 22px; top: 18px; transform-origin: 0 0; transform: scale(var(--hs, 1)); display: flex; gap: 12px; align-items: flex-start; pointer-events: none; opacity: 0; transition: opacity .8s ease; z-index: 5; }
  #hud::before { content: ''; position: absolute; left: -40px; top: -34px; width: 340px; height: 140px; z-index: -1;
    background: radial-gradient(ellipse 60% 55% at 32% 45%, rgba(10,9,16,.34), rgba(10,9,16,.16) 55%, rgba(10,9,16,0) 100%); }
  #hud img { display: block; filter: drop-shadow(0 1px 2px rgba(0,0,0,.55)); }
  #hud .lamp { height: 56px; margin-top: -2px; }
  #hud .col { display: flex; flex-direction: column; gap: 7px; padding-top: 2px; }
  #hud .name { font-size: 14px; letter-spacing: .26em; text-transform: uppercase; color: #fff6e6; white-space: nowrap;
    text-shadow: 0 1px 3px rgba(0,0,0,.75), 0 0 12px rgba(0,0,0,.45); }
  #hud .name b { font-weight: normal; opacity: .72; margin-right: .55em; }
  #hud .road { position: relative; width: ${ROAD}px; height: 16px; }
  #hud .track, #hud .fill { position: absolute; left: 0; top: 7px; height: 2px; border-radius: 2px; }
  #hud .track { right: ${MAPW + 2}px; background: rgba(255,246,230,.38); box-shadow: 0 1px 2px rgba(0,0,0,.35); }
  #hud .fill { width: 0; background: linear-gradient(90deg, rgba(255,205,130,.55), #ffd690); box-shadow: 0 0 6px rgba(255,190,100,.55); }
  #hud .paw { position: absolute; top: 1px; height: 13px; left: 0; }
  #hud .map { position: absolute; right: 0; top: -2px; height: 18px; }
  #hud .found { display: flex; gap: 3px; height: 26px; align-items: flex-end; }
  #hud .found img { height: 26px; }
  #hud .found .next { opacity: .45; filter: grayscale(.4) drop-shadow(0 1px 2px rgba(0,0,0,.55)); }
  #hud .found .pop { animation: hudpop 1.1s ease-out; }
  @keyframes hudpop { 0% { transform: translateY(6px) scale(.3); filter: brightness(2.4) drop-shadow(0 0 6px #ffcf7a); }
    55% { transform: translateY(-2px) scale(1.35); filter: brightness(1.6) drop-shadow(0 0 8px #ffcf7a); } 100% { transform: none; } }
  @media (max-width: 640px) {
    #hud { left: 12px; top: 10px; gap: 8px; transform: none; }
    #hud::before { left: -30px; top: -26px; width: 230px; height: 100px; }
    #hud .lamp { height: 36px; }
    #hud .col { gap: 5px; padding-top: 1px; }
    #hud .name { font-size: 11px; letter-spacing: .2em; }
    /* (lead r13) a long chapter title wraps before it reaches the "sound on" button instead of running under it */
    #hud .name { white-space: normal; max-width: calc(100vw - 190px); line-height: 1.45; }
    #hud .road { display: none; }
    #hud .found { height: 16px; } #hud .found img { height: 16px; }
  }`;
  document.head.appendChild(css);
  el = document.createElement('div'); el.id = 'hud'; el.className = 'ui'; el.setAttribute('aria-hidden', 'true');
  el.innerHTML = `<img class="lamp" alt="" src="${ICON('hud0')}"><div class="col"><div class="name"></div>
    <div class="road"><div class="track"></div><div class="fill"></div><img class="paw" alt="" src="${ICON('hud2')}"><img class="map" alt="" src="${ICON('hud3')}"></div>
    <div class="found"></div></div>`;
  document.body.appendChild(el);
  // a little larger on big screens (1x at 1280 px wide, up to 1.5x)
  const fit = () => el.style.setProperty('--hs', Math.min(1.5, Math.max(1, innerWidth / 1280)).toFixed(3));
  fit(); addEventListener('resize', fit);
  nameEl = el.querySelector('.name'); fillEl = el.querySelector('.fill'); pawEl = el.querySelector('.paw'); foundEl = el.querySelector('.found');
  nextEl = document.createElement('img'); nextEl.className = 'next'; nextEl.alt = ''; nextEl.src = ICON('hud1');
}

function lamps(n, pop) {
  while (foundEl.children.length) foundEl.removeChild(foundEl.lastChild);
  for (let k = 0; k < Math.min(n, 10); k++) {
    const im = document.createElement('img'); im.alt = ''; im.src = ICON('hud0');
    if (pop && k === n - 1) im.className = 'pop';
    foundEl.appendChild(im);
  }
  if (n < 10) foundEl.appendChild(nextEl);   // the next one, still dark
}

// every frame (game time): S the game state, W the world, li the chapter index
export function update(S, W, li, dt) {
  if (!el) build();
  const def = W.d;
  if (li !== chap) {   // a new chapter: its name, an empty road, no lanterns yet
    chap = li; found = 0; seen = new Set(); prog = 0; freshT = 6;
    nameEl.innerHTML = `<b>${def.num || ''}</b>${def.title || ''}`;
    lamps(0, false);
  }
  // the moments found: each different thing done (not walked through), counted once
  let n = 0;
  for (const it of W.acts.list) if (it.used && !it.auto && it.hint) { if (!seen.has(it.hint)) seen.add(it.hint); }
  n = seen.size;
  if (n > found) { found = n; lamps(found, true); freshT = 4; }
  // how far along the road (never back: some chapters loop home at their end)
  const x0 = def.start || 0, x1 = def.end && def.end < 900 ? def.end : def.len || x0 + 1;
  prog = Math.max(prog, Math.min(1, Math.max(0, (S.px - x0) / Math.max(1, x1 - x0))));
  const span = ROAD - MAPW - 2;
  fillEl.style.width = (prog * span).toFixed(1) + 'px';
  pawEl.style.left = (prog * (span - PAWW)).toFixed(1) + 'px';
  // shown while walking, never over a card, the title, the menu, a seated ending or the end card
  const card = document.getElementById('card'), menu = document.getElementById('menu');
  const carded = card && parseFloat(getComputedStyle(card).opacity) > 0.3;
  const on = S.state === 'play' && !carded && !(menu && menu.classList.contains('on')) && !S.sitting && !S.ending;
  if (on) freshT = Math.max(0, freshT - dt);
  const want = on ? (freshT > 0 ? 0.95 : 0.6) : 0;
  if (want !== shown) { shown = want; el.style.opacity = want; }
  vis = on;
}
export const visible = () => vis;
