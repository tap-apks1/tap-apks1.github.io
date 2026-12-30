// The painted medallion icons (art/ui-refs/icons): watches the page and swaps
// each flat sign that has a painted medallion for its picture.
import { ICONS } from './icons.js';

// Each flat sign is known by its first drawing command.
const firstPath = (html) => /\sd="([^"]{0,60})/.exec(html)?.[1];
const NAMES = new Map(Object.entries(ICONS).map(([name, html]) => [firstPath(html), name]));

// Every sign that has a painting in assets/icons.
const PAINTED = new Set(['bolt', 'storm', 'wave', 'surge', 'aegis', 'spears', 'scroll', 'coin', 'gear',
  'souls', 'gates', 'pierce', 'life', 'flare', 'stone', 'breath', 'hammer', 'quake',
  'launcher', 'finisher', 'staff', 'clones', 'beam', 'ridge', 'sky', 'harvest', 'eye',
  'dive', 'Greek', 'African', 'Norse', 'Asian', 'Egyptian', 'Titan', 'lock', 'back',
  'power', 'speed', 'defence', 'reach', 'weapon', 'keys', 'sound', 'mute', 'full']);

// The places a sign is shown as a medallion; anywhere else it stays a flat drawing.
const SLOTS = '.purse i, .hud-coins, .corner, .key, .round, .dock-btn, .tab, .orb, .stat .gem, .disc';
// Signs drawn with another's painting: the chapter arrows use the back arrow, one of them turned round.
const SAME = { left: 'back', right: 'back' };

function paint(svg) {
  if (svg.dataset.seen) return;
  svg.dataset.seen = '1';
  const host = svg.parentElement;
  if (!host?.matches(SLOTS)) return;
  // A people's tab is named by its people: some share a drawing with a skill.
  const sign = host.dataset.people ?? NAMES.get(firstPath(svg.outerHTML));
  const name = SAME[sign] ?? sign;
  if (!PAINTED.has(name)) return;
  const img = new Image();
  img.alt = '';
  img.draggable = false;
  img.className = sign === 'right' ? 'painted turned' : 'painted';
  const apply = () => {
    if (!svg.isConnected || !(img.naturalWidth > 0)) return;
    host.classList.add('has-painted');
    svg.replaceWith(img);
  };
  img.onload = apply;
  img.onerror = () => { /* keep crisp inline SVG fallback */ };
  img.src = `assets/icons/${name}.webp`;
  if (img.complete && img.naturalWidth > 0) apply();
}

export function usePaintedIcons(root) {
  const sweep = (el) => el.querySelectorAll?.('svg:not([data-seen])').forEach(paint);
  sweep(root);
  new MutationObserver((list) => {
    for (const m of list) for (const n of m.addedNodes) { if (n.nodeType === 1) { if (n.matches('svg')) paint(n); else sweep(n); } }
  }).observe(root, { childList: true, subtree: true });
}
