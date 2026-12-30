// Every drawn sign in the menus and the HUD, as small inline pictures.
const svg = (d, box = 48) => `<svg viewBox="0 0 ${box} ${box}" aria-hidden="true">${d}</svg>`;

import { GAME_ICONS } from './gameicons.js';

export const ICONS = {
  // Powers.
  bolt: svg('<path d="M28 3 10 27h11l-5 18 22-26H26z"/>'),
  storm: svg('<path d="M12 4 5 18h5l-3 11 10-14h-6l5-11zM27 8l-8 17h6l-4 18 15-23h-8l5-12zM40 4l-5 11h4l-2 9 8-12h-5l3-8z"/>'),
  wave: svg('<path d="M3 38c8 0 9-5 10-12C14 15 21 7 31 8c8 1 12 8 9 14-2 5-9 6-11 1 3 2 6 0 6-3 0-4-5-6-9-3-5 4-3 14 3 18 4 3 9 3 16 3v5H3z"/>'),
  surge: svg('<path d="M2 42V26c5-9 11-9 14-4 2-11 10-15 16-11 8 5 7 15-1 15-4 0-5-5-2-7-6 0-7 8-3 12 5 5 13 4 20 1v10z"/><path d="M8 18c2-5 6-8 11-8-5-4-12-1-11 8z"/>'),
  aegis: svg('<path fill-rule="evenodd" d="M24 3a21 21 0 1 1 0 42 21 21 0 0 1 0-42zm0 5a16 16 0 1 0 0 32 16 16 0 0 0 0-32zm0 4 3 6 6-2-2 6 6 3-6 3 2 6-6-2-3 6-3-6-6 2 2-6-6-3 6-3-2-6 6 2z"/>'),
  spears: svg('<path d="m12 3 4 10h-3v32h-2V13H8zM24 1l4 11h-3v33h-2V12h-3zM36 3l4 10h-3v32h-2V13h-3z"/>'),
  stone: svg('<path d="M30 20c8 3 12 10 9 17-3 6-11 9-19 7S6 34 10 27c3-6 12-10 20-7z"/><path d="M27 17 34 3l-2 8 8-5-6 8 10-1-12 6zM20 17l1-10 4 9z"/>'),
  breath: svg('<path d="M3 24c10-2 12-9 22-10-3 3-4 5-2 7 5-8 14-9 22-7-7 2-8 6-5 10 2 4 4 6 5 10-8 2-16 1-22-7-2 2-1 4 2 7-10-1-12-8-22-10z"/>'),
  hammer: svg('<path d="m26 4 18 11-7 12-18-11zM22 22l5 3-17 21-5-3z"/><path d="M6 12c3-6 9-9 15-8-5 1-9 5-10 10z"/>'),
  quake: svg('<path d="M24 2 14 18h7l-5 9h16l-5-9h7z"/><path d="M2 34h15l3 5 4-8 4 9 3-6h15v4H33l-5 8-4-8-4 6-5-6H2z"/>'),
  staff: svg('<path d="m4 40 4 4 34-34 2-6-6 2z"/><path d="m5 37 6 6-3 3-6-6zM37 5l6 6 3-3-6-6z"/>'),
  clones: svg('<circle cx="24" cy="12" r="7"/><path d="M12 45c0-14 4-23 12-23s12 9 12 23z"/><circle cx="8" cy="18" r="4.5"/><path d="M1 42c0-9 2-17 7-17 2 0 3 1 4 3-3 4-4 9-4 14z"/><circle cx="40" cy="18" r="4.5"/><path d="M47 42c0-9-2-17-7-17-2 0-3 1-4 3 3 4 4 9 4 14z"/>'),
  beam: svg('<circle cx="11" cy="24" r="7"/><path d="M18 21 46 18v12L18 27z"/><path d="M11 4v8M11 36v8M1 14l5 4M1 34l5-4" stroke="currentColor" stroke-width="3"/>'),
  flare: svg('<circle cx="24" cy="24" r="9"/><path d="m24 1 3 11h-6zM24 47l-3-11h6zM1 24l11-3v6zM47 24l-11 3v-6zM8 8l9 6-3 3zM40 40l-9-6 3-3zM40 8l-6 9-3-3zM8 40l6-9 3 3z"/>'),
  ridge: svg('<path d="M2 40 9 22l5 10 6-22 6 18 5-12 6 16 4-8 5 16z"/><path d="M2 42h44v3H2z"/>'),
  sky: svg('<circle cx="24" cy="20" r="13"/><path d="M3 24c8 7 34 7 42 0-4 12-38 12-42 0z"/><path d="m12 38 2 4 4 1-3 3 1 2-4-2-4 2 1-4-3-2 4-1zM35 36l2 4 4 1-3 3 1 4-4-2-4 2 1-4-3-3 4-1z"/>'),
  pierce: svg('<path d="M1 22h27v4H1z"/><path d="m26 14 21 10-21 10 5-10z"/><path d="M4 14h14v2H4zM4 32h14v2H4z"/>'),
  harvest: svg('<path d="M2 11h24V8l10 5-10 5v-3H2zM12 22h24v-3l10 5-10 5v-3H12zM2 33h24v-3l10 5-10 5v-3H2z"/>'),
  // Plain blows.
  finisher: svg('<path d="M20 4h14l4 9-6 9H20l-6-6 2-8z"/><path d="M21 24h10l-2 8-8 1z"/><path d="M4 38h11l4-5 4 9 5-8 4 4h12v5H30l-3-3-5 8-5-9-2 4H4z"/>'),
  launcher: svg('<path d="M24 2 36 17h-7v14H19V17h-7z"/><path d="M8 36c8 6 24 6 32 0l2 5c-10 7-26 7-36 0z"/>'),
  // Peoples.
  Greek: svg('<path d="M24 3 45 14v4H3v-4zM6 20h6v18H6zM16 20h6v18h-6zM26 20h6v18h-6zM36 20h6v18h-6zM3 40h42v5H3z"/>'),
  African: svg('<ellipse cx="24" cy="8" rx="16" ry="5.5"/><path d="M8 11c3 5 29 5 32 0 0 8-8 12-9 18l3 14c-4 3-16 3-20 0l3-14C16 23 8 19 8 11z"/><path d="M12 15l7 12M18 17l3 10M24 18v9M30 17l-3 10M36 15l-7 12" fill="none" stroke="#1a0c04" stroke-width="1.6"/>'),
  Norse: svg('<path d="M8 5h32v13l-5 4h-8v5l-3 18-3-18v-5h-8l-5-4z"/>'),
  Asian: svg('<path d="M24 4c6 7 8 14 7 22-2 5-4 8-7 10-3-2-5-5-7-10-1-8 1-15 7-22z"/><path d="M11 11c5 3 6 6 5 9-1 7 1 12 5 17-7-2-12-7-13-14-1-5 1-9 3-12zM37 11c-5 3-6 6-5 9 1 7-1 12-5 17 7-2 12-7 13-14 1-5-1-9-3-12z"/><path d="M2 22c3 1 4 3 5 6 2 6 6 9 11 10-8 2-14-1-16-7-1-3-1-6 0-9zM46 22c-3 1-4 3-5 6-2 6-6 9-11 10 8 2 14-1 16-7 1-3 1-6 0-9z"/><path d="M8 41c10 4 22 4 32 0-2 5-30 5-32 0z"/>'),
  Egyptian: svg('<path d="M5 11C14 5 34 5 43 9v4C34 9 14 9 5 15z"/><path fill-rule="evenodd" d="M3 22C11 13 33 12 45 21 34 31 13 31 3 22zm8 0c5 4 21 5 27-1-6-4-21-4-27 1z"/><circle cx="24" cy="21.5" r="5"/><path d="M19 28l-4 15h4l4-14zM29 28c8 3 9 10 5 13-3 2-7 0-6-3 1 2 4 2 5 0 1-3-1-6-7-8z"/>'),
  Titan: svg('<path d="M11 4c0 9 4 13 8 14-5 3-8 9-8 15 0 4 2 8 5 11h16c3-3 5-7 5-11 0-6-3-12-8-15 4-1 8-5 8-14-4 6-8 8-13 8S15 10 11 4zm7 25 5 3-5 3zm12 0v6l-5-3z"/>'),
  // Statistics.
  power: svg('<path d="M8 4 24 20 40 4l4 4-16 16 8 8 4-4 3 3-5 5 6 6-3 3-6-6-5 5-3-3 4-4-7-7-7 7 4 4-3 3-5-5-6 6-3-3 6-6-5-5 3-3 4 4 8-8L4 8z"/>'),
  speed: svg('<path d="m4 8 16 16L4 40h10l16-16L14 8zM22 8l16 16-16 16h8l16-16L30 8z"/>'),
  defence: svg('<path d="M24 3 42 9v14c0 11-8 18-18 22C14 41 6 34 6 23V9z"/>'),
  reach: svg('<path d="M3 22h32l-7-7 4-4 13 13-13 13-4-4 7-7H3z"/>'),
  life: svg('<path d="M24 3c8 12 14 18 14 27a14 14 0 0 1-28 0C10 21 16 15 24 3z"/>'),
  weapon: svg('<path d="M44 3 40 16 20 34l-6-6L32 8zM10 27l11 11-4 4-4-4-6 7-4-4 7-6-4-4z"/>'),
  // Furniture.
  back: svg('<path d="M30 6 12 24l18 18 5-5-13-13 13-13z"/>'),
  left: svg('<path d="M30 8 14 24l16 16 4-4-12-12 12-12z"/>'),
  right: svg('<path d="m18 8 16 16-16 16-4-4 12-12-12-12z"/>'),
  lock: svg('<path fill-rule="evenodd" d="M14 20v-6a10 10 0 0 1 20 0v6h4v24H10V20zm5 0h10v-6a5 5 0 0 0-10 0z"/>'),
  gear: svg('<path fill-rule="evenodd" d="m21 3 6 0 1 6 5 2 5-3 5 5-3 5 2 5 6 1v6l-6 1-2 5 3 5-5 5-5-3-5 2-1 6h-6l-1-6-5-2-5 3-5-5 3-5-2-5-6-1v-6l6-1 2-5-3-5 5-5 5 3 5-2zm3 15a6 6 0 1 0 0 12 6 6 0 0 0 0-12z" transform="translate(1.5 0) scale(.94)"/>'),
  sound: svg('<path d="M4 18h9l11-9v30l-11-9H4z"/><path d="M30 16c5 4 5 12 0 16M35 10c9 8 9 20 0 28" fill="none" stroke="currentColor" stroke-width="4"/>'),
  mute: svg('<path d="M4 18h9l11-9v30l-11-9H4z"/><path d="m30 18 12 12M42 18 30 30" stroke="currentColor" stroke-width="4"/>'),
  full: svg('<path d="M5 5h14v5H10v9H5zM29 5h14v14h-5v-9h-9zM5 29h5v9h9v5H5zM38 29h5v14H29v-5h9z"/>'),
  keys: svg('<path fill-rule="evenodd" d="M4 12h40v26H4zm4 4v4h4v-4zm8 0v4h4v-4zm8 0v4h4v-4zm8 0v4h8v-4zM8 24v4h6v-4zm10 0v4h4v-4zm8 0v4h4v-4zm8 0v4h6v-4zM14 31v3h20v-3z"/>'),
  coin: svg('<circle cx="24" cy="24" r="20" fill="#f4b01a"/><circle cx="24" cy="24" r="15" fill="none" stroke="#8a5208" stroke-width="2.5"/><path d="M24 12c5 7 8 10 8 15a8 8 0 0 1-16 0c0-5 3-8 8-15z" fill="#8a5208"/>'),
};

// The game-icons.net drawings take the place of the hand-drawn ones of the same name.
for (const [k, d] of Object.entries(GAME_ICONS)) ICONS[k] = svg(d, 512);
