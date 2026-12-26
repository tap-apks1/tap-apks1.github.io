// Getting there: the eight chapters. Each build() stacks painted panes from the far sky to the lens.
import * as PT from './paint.js';
import { forestBuild } from './l1_forest.js';
import { meadowBuild, MEADOW_CAM } from './l2_meadow.js';
import { lakeBuild } from './l3_lake.js';
import { canyonBuild } from './l4_canyon.js';
import { ridgeBuild } from './l5_aurora.js';
import { coveBuild } from './l6_cove.js';
import { mossBuild, mossGround, MOSS_AUDIO } from './l7_moss.js';
import { thawBuild, thawGround, thawCam, thawSurface } from './l8_thaw.js';
import { trainBuild, trainGround, trainCam, trainRock, TRAIN } from './l9_train.js';
import { mineBuild, mineGround, MINE_AUDIO } from './l10_mine.js';
import { flightDef } from './l11_flight.js';
import { balloonDef } from './l12_balloon.js';
import { stormDef } from './l13_storm.js';
import { fiestaBuild, fiestaGround, fiestaCam, FIESTA } from './l14_fiesta.js';
import { audio as thawAudio } from './audio.js';
import { veniceDef } from './l15_venice.js';
import { autumnDef } from './l16_autumn.js';
import { dunesBuild, dunesGround, dunesCam, DUNES } from './l17_dunes.js';
import { kyotoBuild, kyotoGround, kyotoCam, kyotoPan, kyotoSurface, KYOTO } from './l18_kyoto.js';
import { marketDef } from './l19_market.js';
import { karstDef } from './l20_karst.js';
import { lavenderDef } from './l21_lavender.js';
import { cloudsDef } from './l22_clouds.js';
import { clockDef } from './l23_clock.js';
import { monarchDef } from './l24_monarch.js';
import { indiaDef } from './l25_india.js';
import { egyptDef } from './l26_egypt.js';
import { machuDef } from './l27_machu.js';
import { rioDef } from './l28_rio.js';
import { chinaDef } from './l29_china.js';
// (TES-11225) the newest chapters: their names here, their code when the chapter is needed (main.js need), so nothing is added before the title
const safariDef = { id: 'safari', title: 'The Long Grass', sub: 'by jeep, to the water at sunset', cardInk: 'brown', lazy: (k) => import(`./l30_safari.js${k ? '?r=' + k : ''}`).then((m) => m.safariDef) };
const santoriniDef = { id: 'santorini', title: 'The White Steps', sub: 'a caique into the caldera, the sunset at the top', cardInk: 'brown', lazy: (k) => import(`./l31_santorini.js${k ? '?r=' + k : ''}`).then((m) => m.santoriniDef) };
const lanternsDef = { id: 'lanterns', title: 'A Sky Full of Lanterns', sub: 'a long-tail boat at dusk, the night of lanterns', cardInk: 'white', lazy: (k) => import(`./l32_lanterns.js${k ? '?r=' + k : ''}`).then((m) => m.lanternsDef) };
// ---- Christmas Side Adventure (round X1): its own chapter list, XMAS, below
const xreindeerDef = { id: 'xreindeer', title: 'The Reindeer Road', sub: 'by reindeer sled, to the herders’ camp', cardInk: 'brown', lazy: (k) => import(`./l33_xreindeer.js${k ? '?r=' + k : ''}`).then((m) => m.xreindeerDef) };
const xpalaceDef = { id: 'xpalace', title: 'The Ice Palace', sub: 'by the Christmas Express', cardInk: 'white', lazy: (k) => import(`./l37_xpalace.js${k ? '?r=' + k : ''}`).then((m) => m.xpalaceDef) };
const xworkshopDef = { id: 'xworkshop', title: 'Santa’s Workshop', sub: 'the North Pole, at blue hour', cardInk: 'white', lazy: (k) => import(`./l34_xworkshop.js${k ? '?r=' + k : ''}`).then((m) => m.xworkshopDef) };
const xsleighDef = { id: 'xsleigh', title: 'The Night Flight', sub: 'across the moon', cardInk: 'white', lazy: (k) => import(`./l35_xsleigh.js${k ? '?r=' + k : ''}`).then((m) => m.xsleighDef) };
const xworldDef = { id: 'xworld', title: 'Around the World', sub: 'in one night', cardInk: 'white', lazy: (k) => import(`./l36_xworld.js${k ? '?r=' + k : ''}`).then((m) => m.xworldDef) };
const sin = Math.sin;

export const LEVELS = [
  {
    id: 'forest', num: 'I', title: 'Hollow Pines', sub: 'first light', len: 150, start: 9, end: 145, endKind: 'walk', audio: 0, surface: 'dirt', seed: 11, look: { sunZ: -0.55, key: 0.2, rim: 0.55, rays: 0.5, dof: 0, cir: 0, con: 1.06, cook: 0.85, cookS: 0.045, cookV: [0.006, 0.002], cookC: [0.16, 0.13, 0.05] }, fade: '#fff1cf', windAmt: 0.25,
    ground: (x) => 0.45 * sin(x * 0.045) + 0.2 * sin(x * 0.11 + 1),
    waterAt: (x) => Math.max(0, 1 - Math.abs(x - 79) / 30), cam: (x) => (x > 62 && x < 94 ? { zoom: 1.24, lift: 1.3 } : { zoom: 1, lift: 0 }),
    P: { light: '#ffe9b4', shade: '#0f2438', dir: 1,
      pine: ['#11302f', '#1c4a40', '#3f7f58', '#8abb6c'], leaf: ['#1b3d2b', '#2e6338', '#5f9c48', '#b6d86c'], trunk: ['#231d1b', '#7a5c41'],
      rock: ['#2a3338', '#48564e', '#7f9078'], grass: ['#2c5c36', '#4f8f42', '#a2cc5c'], moss: '#75a043', snow: ['#7f9fc5', '#c5d8ea', '#f6faff'], cloud: ['#fff6e0', '#b9c4c8'] },
    keys: [
      { at: 0, top: '#4f8fa6', mid: '#b4cfc2', bot: '#fbd9a2', sun: [0.74, 0.56], sunC: '#ffd89a', discC: '#fff6dc', sunR: 0.0, glow: 0.0, fog: '#eadcc6', amb: [0.92, 0.96, 0.98], bloom: 0.9, sat: 1.04, tint: [1, 1, 1] },
      { at: 1, top: '#5aa6c8', mid: '#bfe2d2', bot: '#ffeaac', sun: [0.76, 0.66], sunC: '#ffe0a4', discC: '#fffbe8', sunR: 0.0, glow: 0.0, fog: '#f2e2c4', amb: [1.04, 1.02, 0.96], bloom: 1.0, sat: 1.08, tint: [1.02, 1, 0.98] },
    ],
    story: [
      { x: 12, text: 'We left before the birds were awake.' },
      { x: 34, text: 'Five days to Lantern Peak. Grandpa always says some lights you have to walk to.' },
      { x: 62, text: 'Moss ran ahead, like always. Then waited, like always.' },
      { x: 96, text: 'His map calls this place Hollow Pines. It hasn’t changed.' },
      { x: 128, text: 'We followed his pencil marks toward the light.' },
    ],
    build: forestBuild,
  },
  {
    id: 'meadow', num: 'II', title: 'Goldmeadow', sub: 'the long afternoon', len: 160, start: 6, end: 154, endKind: 'walk', audio: 1, surface: 'grass', seed: 23, look: { sunZ: -0.3, key: 0.3, rim: 0.5, rays: 0.5, dof: 0, cir: 0, con: 1.06, cook: 0.7, cookS: 0.011, cookV: [0.012, 0.002], cookC: [0.08, 0.07, 0.02] }, fade: '#ffd9a0', windAmt: 0.5,
    ground: (x) => 1.0 * sin(x * 0.03 + 0.4) + 0.35 * sin(x * 0.075),
    cam: (x) => (MEADOW_CAM.lunch ? { zoom: MEADOW_CAM.zoom, lift: MEADOW_CAM.lift } : (x > 52 && x < 80) || (x > 104 && x < 128) ? { zoom: 1.2, lift: 1.0 } : { zoom: 1, lift: 0 }),
    P: { light: '#fff0c0', shade: '#1b3350', dir: 1,
      pine: ['#234d3a', '#2f6b47', '#5c9a58', '#a5cf78'], leaf: ['#2b5a2a', '#4a8c34', '#88bf48', '#d6e870'], trunk: ['#3a2c22', '#8a6a48'],
      rock: ['#56606a', '#8a949a', '#c8cec6'], grass: ['#4f9038', '#82bc48', '#d2e06a'], moss: '#86b24a', snow: ['#9fb8d8', '#d8e6f2', '#ffffff'], cloud: ['#ffffff', '#9fb6cf'] },
    keys: [
      { at: 0, top: '#3c8bd0', mid: '#8ccaea', bot: '#e2f1e4', sun: [0.8, 0.9], discC: '#ffffff', sunR: 0.0001, glow: 0, sat: 1.02, tint: [1.02, 1, 0.96], sunC: '#fff0c8', fog: '#e6e6d8', amb: [1.03, 1, 0.95], bloom: 0.8, wind: 1.3, backMix: 0.18, rays: 0.25, rim: 0.4 },
      { at: 0.3, top: '#3c8bd0', mid: '#8ccaea', bot: '#e2f1e4', sun: [0.8, 0.9], discC: '#ffffff', sunR: 0.0001, glow: 0, sat: 1.02, tint: [1.04, 1, 0.92], sunC: '#ffe4a8', fog: '#eedcb8', amb: [1.07, 0.99, 0.9], bloom: 0.9, wind: 1.2, backMix: 0.62, rays: 0.5, rim: 0.6 },
      { at: 0.7, top: '#3c8bd0', mid: '#8ccaea', bot: '#e2f1e4', sun: [0.8, 0.9], discC: '#ffffff', sunR: 0.0001, glow: 0, sat: 1.06, tint: [1, 1, 1], sunC: '#ffd890', fog: '#f3d7a6', amb: [1.1, 0.97, 0.84], bloom: 1.0, wind: 1.1, backMix: 1, rays: 0.8, rim: 0.85 },
      { at: 1, top: '#3c8bd0', mid: '#8ccaea', bot: '#e2f1e4', sun: [0.8, 0.9], discC: '#ffffff', sunR: 0.0001, glow: 0, sat: 1.06, tint: [1, 1, 1], sunC: '#ffd890', fog: '#f3d7a6', amb: [1.1, 0.97, 0.84], bloom: 1.0, wind: 1.1, backMix: 1, rays: 0.8, rim: 0.85 },
    ],
    story: [
      { x: 10, text: 'Past the pines the valley opens like a held breath let go.' },
      { x: 104, text: 'The windmill still turns. Nobody remembers who built it.' },
      { x: 140, text: 'Past the last hill, the map ends at the water. The rest, Grandpa drew from memory.' },
    ],
    build: meadowBuild,
  },
  {
    id: 'lake', cardInk: 'white', num: 'III', title: 'Mirror Lake', sub: 'by canoe, at sundown', len: 200, start: 10, min: 8, end: 190, endKind: 'walk', audio: 3, surface: 'wood', seed: 37, look: { sunZ: -0.7, key: 0.15, rim: 0.9, rays: 0.8, dof: 0, cir: 0, con: 1.06 }, shoreV: 0.463, fade: '#1c1a3a', fadeIn: '#ffd9a0', boat: true, windAmt: 0.2,
    waterAt: () => 0.6, ground: () => 0,
    P: { light: '#ffc98a', shade: '#241a4a', dir: 1,
      pine: ['#1c2440', '#2a3558', '#51557a', '#8a7a8c'], leaf: ['#22304a', '#34506a', '#5c8a78', '#b9c47c'], trunk: ['#1e1a2a', '#6a4c48'],
      rock: ['#2c2a4a', '#55506e', '#a08a8e'], grass: ['#2f4a4a', '#4f7a5a', '#a9b86a'], moss: '#5f8a5a', snow: ['#9fb8d8', '#d8e6f2', '#ffffff'], cloud: ['#ffb07a', '#5a4a7e'] },
    keys: [
      { at: 0, top: '#3c8bd0', mid: '#8ccaea', bot: '#e2f1e4', sun: [0.8, 0.9], discC: '#ffffff', sunR: 0.0001, glow: 0, sat: 1.06, tint: [1, 1, 1], sunC: '#ffb060', fog: '#e09a80', amb: [1, 1, 1], bloom: 1.1, wind: 0.7, backMix: 0, rays: 0.8, rim: 0.9 },
      { at: 0.3, top: '#3c8bd0', mid: '#8ccaea', bot: '#e2f1e4', sun: [0.8, 0.9], discC: '#ffffff', sunR: 0.0001, glow: 0, sat: 1.06, tint: [1, 1, 1], sunC: '#ffa060', fog: '#d48c80', amb: [0.98, 0.96, 0.98], bloom: 1.1, wind: 0.7, backMix: 0.05, rays: 0.8, rim: 0.9 },
      { at: 1, top: '#3c8bd0', mid: '#8ccaea', bot: '#e2f1e4', sun: [0.8, 0.9], discC: '#ffffff', sunR: 0.0001, glow: 0, sat: 1.06, tint: [1, 1, 1], sunC: '#c8708a', fog: '#4a4480', amb: [0.6, 0.6, 0.86], bloom: 1.25, wind: 0.5, backMix: 1, rays: 0.12, rim: 0.3 },
    ],
    story: [
      { x: 16, text: 'The lake was so still we were paddling through the sky.' },
      { x: 46, text: 'Moss kept watch at the bow. Mostly for herons.' },
      { x: 124, text: 'Somewhere out here, the evening forgot to end.' },
      { x: 146, text: 'Lanterns on the water. Someone still lights them for travellers.' },
    ],
    build: lakeBuild,
  },
  {
    id: 'canyon', num: 'IV', title: 'Ember Canyon', sub: 'into the night', len: 160, start: 6, end: 149.2, endKind: 'fire', audio: 2, surface: 'sand', seed: 41, look: { sunZ: -0.45, key: 0.15, rim: 0.5, rays: 0.3, dof: 0, cir: 0, con: 1.06 }, fade: '#05060e', fadeIn: '#1c1a3a', lantern: 0, fireAt: 151, windAmt: 0.45,
    ground: (x) => 0.5 * sin(x * 0.04 + 2) + 0.22 * sin(x * 0.1),
    P: { light: '#ffc490', shade: '#1a1440', dir: 1,
      pine: ['#3a2c3a', '#5a4048', '#8a6050', '#c08a60'], leaf: ['#4a4a48', '#6f7458', '#a0a070', '#d0c890'], trunk: ['#2a1c22', '#8a5a48'],
      rock: ['#5c2a30', '#b0553c', '#e89058'], grass: ['#6a5a48', '#a08458', '#d8b878'], moss: '#8a8a58', snow: ['#9fb8d8', '#d8e6f2', '#ffffff'], cloud: ['#e08a8a', '#4a3a6e'] },
    keys: [
      { at: 0, top: '#3c8bd0', mid: '#8ccaea', bot: '#e2f1e4', sun: [0.8, 0.9], discC: '#ffffff', sunR: 0.0001, glow: 0, sat: 1.06, tint: [1, 1, 1], sunC: '#ff9a60', fog: '#a86a86', amb: [0.86, 0.76, 0.92], bloom: 1.0, backMix: 0, rays: 0.25, rim: 0.5 },
      { at: 0.15, top: '#3c8bd0', mid: '#8ccaea', bot: '#e2f1e4', sun: [0.8, 0.9], discC: '#ffffff', sunR: 0.0001, glow: 0, sat: 1.06, tint: [1, 1, 1], sunC: '#ff9a60', fog: '#946484', amb: [0.8, 0.72, 0.9], bloom: 1.0, backMix: 0, rays: 0.25, rim: 0.5 },
      { at: 0.6, top: '#3c8bd0', mid: '#8ccaea', bot: '#e2f1e4', sun: [0.8, 0.9], discC: '#ffffff', sunR: 0.0001, glow: 0, sat: 1.06, tint: [1, 1, 1], sunC: '#aebcf0', fog: '#26305a', amb: [0.42, 0.47, 0.84], bloom: 1.2, backMix: 1, rays: 0.35, rim: 0.45 },
      { at: 1, top: '#3c8bd0', mid: '#8ccaea', bot: '#e2f1e4', sun: [0.8, 0.9], discC: '#ffffff', sunR: 0.0001, glow: 0, sat: 1.06, tint: [1, 1, 1], sunC: '#aebcf0', fog: '#26305a', amb: [0.42, 0.47, 0.84], bloom: 1.2, backMix: 1, rays: 0.35, rim: 0.45 },
    ],
    story: [
      { x: 10, text: 'By the time we reached the canyon, the sun had gone on ahead.' },
      { x: 63, text: 'When the dark came down I lit Grandpa’s lantern again. Moss came back to its light.' },
      { x: 104, text: 'He wrote: the desert keeps the day’s warmth like a secret.' },
      { x: 146.5, text: 'We slept under more stars than I knew how to count.', dur: 7 },
    ],
    build: canyonBuild,
  },
  {
    id: 'aurora', num: 'V', title: 'Lantern Peak', sub: 'the last climb', climb: [98, 0.5], len: 170, start: 6, end: 160.5, endKind: 'summit', audio: 4, surface: 'snow', seed: 53, look: { sunZ: -0.5, key: 0.2, rim: 0.5, rays: 0, dof: 0, cir: 0, lightK: 0.7, cook: 0.5, cookS: 0.018, cookV: [0.012, 0.004], cookC: [0.04, 0.15, 0.1] }, skyOverlay: true, fade: '#05060e', fadeIn: '#05060e', lantern: -1, fireAt: 162.5, windAmt: 0.6,
    ground: (x) => (x < 40 ? x * 0.05 : x < 98 ? 2 + (x - 40) * 0.018 : 3.04 + (x - 98) * 0.075 - Math.max(0, x - 156) * 0.075) + 0.35 * sin(x * 0.05 + 1) * Math.min(1, Math.abs(x - 160) / 12) + 0.15 * sin(x * 0.13) * Math.min(1, Math.abs(x - 160) / 12),
    cam: (x) => (x > 150 ? { zoom: 1.16, lift: 0.9 } : { zoom: 1, lift: 0 }),
    P: { light: '#bfe8ff', shade: '#0c1436', dir: 1,
      pine: ['#0f2430', '#1a3a44', '#2f5a5c', '#5a8a84'], leaf: ['#1a2c3a', '#2a4654', '#4a6c74', '#8ab0b0'], trunk: ['#1a1620', '#5a4a50'],
      rock: ['#2a3350', '#55648a', '#9fb0cc'], grass: ['#5a7a9a', '#9ab8d4', '#e8f2fc'], moss: '#e8f2fc', snow: ['#6f8fc0', '#bcd2ea', '#f6faff'], cloud: ['#8aa4c8', '#2a3a66'] },
    keys: [
      { at: 0, top: '#000000', mid: '#000000', bot: '#000000', sun: [0.3, 1.5], discC: '#000000', sunR: 0.0001, glow: 0, sat: 1.05, tint: [1, 1, 1.02], sunC: '#7fe0c0', stars: 0, milky: 0, fog: '#20405c', amb: [0.7, 0.75, 0.92], bloom: 1.0, aurora: 0.6, key: 0.12 },
      { at: 0.6, top: '#000000', mid: '#000000', bot: '#000000', sun: [0.3, 1.5], discC: '#000000', sunR: 0.0001, glow: 0, sat: 1.05, tint: [1, 1, 1.02], sunC: '#7fe0c0', stars: 0, milky: 0, fog: '#24486a', amb: [0.72, 0.78, 0.95], bloom: 1.05, aurora: 0.85, key: 0.12 },
      { at: 0.86, top: '#000000', mid: '#000000', bot: '#000000', sun: [0.8, 0.5], discC: '#000000', sunR: 0.0001, glow: 0.35, sat: 1.05, tint: [1, 1, 1.02], sunC: '#7fe0c0', stars: 0, milky: 0, fog: '#2a5474', amb: [0.76, 0.8, 0.96], bloom: 1.05, aurora: 1.05, key: 0.12 },
      { at: 1, top: '#000000', mid: '#000000', bot: '#000000', sun: [0.8, 0.5], discC: '#000000', sunR: 0.0001, glow: 1.15, sat: 1.06, tint: [1.03, 1, 1], sunC: '#ffb27a', stars: 0, milky: 0, fog: '#4a5876', amb: [0.86, 0.82, 0.9], bloom: 1.1, aurora: 0.8, key: 0.22 },
    ],
    story: [
      { x: 10, text: 'The last morning, we started in the dark.' },
      { x: 56, text: 'The lake had frozen mid-ripple. The sky was already moving.' },
      { x: 112, text: 'The ranger’s cabin. Grandpa’s name is still carved by the door.' },
      { x: 152, text: 'Lantern Peak.', dur: 5 },
    ],
    build: ridgeBuild,
  },
  {
    // after Mirror Lake's sundown the lake's river carries them down to the sea; Ember Canyon follows the next evening
    id: 'cove', num: 'VI', title: 'Glowtide Cove', sub: 'by canoe, after dark', len: 240, start: 10, min: 8, end: 225.5, endKind: 'walk', audio: 7, surface: 'wood', seed: 61,
    look: { sunZ: -0.6, key: 0.2, rim: 0.85, rays: 0.3, dof: 0, cir: 0, con: 1.06, vig: 0.38 }, shoreV: 0.458, fade: '#1c1a3a', fadeIn: '#1c1a3a', boat: true, windAmt: 0.22,
    waterAt: () => 0.75, ground: () => 0, backPan: (x) => 0.45 + 0.55 * Math.min(1, Math.max(0, x / 236)),   // the moon stays in the right third the whole way
    boatY: (x, t) => { const k = Math.min(1, Math.max(0, (x - 220.6) / 3.8)), s = k * k * (3 - 2 * k); return Math.sin(t * 1.1) * 0.025 * (1 - s) + 0.16 * s; },   // the hull rides up onto the sand
    boatPitch: (x) => { const k = Math.min(1, Math.max(0, (x - 221.2) / 3.4)); return 0.075 * k * k * (3 - 2 * k); },   // bow up as it grounds
    cam: (x) => (x < 30 ? { zoom: 1.2, lift: 0.55 } : x > 100 && x < 126 ? { zoom: 1.1, lift: 1.1 } : x > 140 && x < 176 ? { zoom: 1.12, lift: 0.55 } : x > 220 ? { zoom: 1.12, lift: 0.6 } : { zoom: 1, lift: 0.2 }),
    P: { light: '#cfe0ff', shade: '#0b1330', dir: 1,
      pine: ['#141f3a', '#22325a', '#40537e', '#7d8fb4'], leaf: ['#16233c', '#253a5a', '#3f6074', '#86a8b0'], trunk: ['#161826', '#4a4a5c'],
      rock: ['#1c2440', '#3b4a6e', '#8a9cc0'], grass: ['#2a3c52', '#4c6a7a', '#9fb4c0'], moss: '#4e6a6e', snow: ['#9fb8d8', '#d8e6f2', '#ffffff'], cloud: ['#9fb4e0', '#2a3466'] },
    keys: [
      { at: 0, top: '#000000', mid: '#1a2a58', bot: '#000000', sun: [0.76, 0.7], discC: '#000000', sunR: 0.0001, glow: 0, sat: 1.08, tint: [0.97, 1, 1.04], sunC: '#b4c8f4', fog: '#1a2850', amb: [0.6, 0.68, 0.98], bloom: 1.25, wind: 0.5, rays: 0.3, rim: 0.85, key: 0.2 },
      { at: 0.5, top: '#000000', mid: '#1a2a58', bot: '#000000', sun: [0.76, 0.7], discC: '#000000', sunR: 0.0001, glow: 0, sat: 1.1, tint: [0.96, 1, 1.05], sunC: '#aac2f2', fog: '#162448', amb: [0.56, 0.64, 0.95], bloom: 1.3, wind: 0.45, rays: 0.25, rim: 0.85, key: 0.2 },
      { at: 1, top: '#000000', mid: '#1a2a58', bot: '#000000', sun: [0.76, 0.7], discC: '#000000', sunR: 0.0001, glow: 0, sat: 1.08, tint: [0.98, 1, 1.03], sunC: '#c0d2f6', fog: '#1c2a52', amb: [0.64, 0.7, 0.98], bloom: 1.25, wind: 0.5, rays: 0.3, rim: 0.9, key: 0.24 },
    ],
    story: [
      { x: 14, text: 'The lake let us go after sundown. Its river carried us all the way down to the sea.' },
      { x: 42, text: 'Every stroke lit the water. Grandpa’s stories said this sea would glow. I never quite believed him.' },
      { x: 171, text: 'Far out, something breathed, and the whole cove lit up around it.' },
      { x: 214, text: 'We let the glow carry us in to the sand, and slept where the canoe stopped.', dur: 9 },
    ],
    build: coveBuild,
  },
  {
    // played as Moss (dogplay.js): the morning after Ember Canyon, while the camper sleeps by the grey embers
    id: 'moss', num: 'VI', title: 'The Hidden Spring', sub: 'while you slept', len: 200, start: 6.95, min: 2.5, end: 999, endKind: 'dog', dogPlay: true, audio: MOSS_AUDIO, surface: 'sand', seed: 61,
    look: { sunZ: -0.5, key: 0.24, rim: 0.6, rays: 0.4, dof: 2.4, cir: 0, con: 1.06, vig: 0.34, cook: 0.55, cookS: 0.07, cookV: [0.012, 0.004], cookC: [0.14, 0.08, 0.03] }, fade: '#fbe8c8', fadeIn: '#05060e', windAmt: 0.22,
    dogCam: { zoom: 0.4, h: 0.72, look: 0.86, lead: 1.15 },
    ground: mossGround,
    waterAt: (x) => Math.max(0, 1 - Math.abs(x - 122) / 16, 1 - Math.abs(x - 170) / 12),
    P: { light: '#ffd8a6', shade: '#3a1a34', dir: 1,
      pine: ['#3a2c3a', '#5a4048', '#8a6050', '#c08a60'], leaf: ['#24402c', '#3f6e38', '#7aa84c', '#c6d878'], trunk: ['#2a1c22', '#8a5a48'],
      rock: ['#5c2a30', '#b0553c', '#e89058'], grass: ['#4a6a38', '#7a9a48', '#c8c878'], moss: '#7aa04a', snow: ['#9fb8d8', '#d8e6f2', '#ffffff'], cloud: ['#ffd0b0', '#c08aa0'] },
    keys: [
      { at: 0, top: '#3c8bd0', mid: '#8ccaea', bot: '#e2f1e4', sun: [0.9, 0.62], discC: '#ffffff', sunR: 0.0001, glow: 0, sat: 1.04, tint: [1.02, 1, 0.98], sunC: '#ffd09c', fog: '#ecc8ae', amb: [1.0, 0.93, 0.88], bloom: 0.95, backMix: 0, rays: 0.45, rim: 0.65, key: 0.28 },
      { at: 0.14, top: '#3c8bd0', mid: '#8ccaea', bot: '#e2f1e4', sun: [0.9, 0.62], discC: '#ffffff', sunR: 0.0001, glow: 0, sat: 1.04, tint: [1.02, 1, 0.98], sunC: '#ffcc94', fog: '#e8bea4', amb: [0.98, 0.9, 0.86], bloom: 0.95, backMix: 0, rays: 0.45, rim: 0.65, key: 0.26 },
      { at: 0.26, top: '#3c8bd0', mid: '#8ccaea', bot: '#e2f1e4', sun: [0.5, 0.95], discC: '#ffffff', sunR: 0.0001, glow: 0, sat: 1.06, tint: [1.03, 0.99, 0.96], sunC: '#ffb47c', fog: '#c98674', amb: [0.94, 0.8, 0.8], bloom: 1.05, backMix: 1, rays: 0.55, rim: 0.7, key: 0.2 },
      { at: 0.6, top: '#3c8bd0', mid: '#8ccaea', bot: '#e2f1e4', sun: [0.5, 0.95], discC: '#ffffff', sunR: 0.0001, glow: 0, sat: 1.06, tint: [1.02, 1, 0.98], sunC: '#ffbc88', fog: '#c48a7e', amb: [0.92, 0.82, 0.82], bloom: 1.05, backMix: 1, rays: 0.6, rim: 0.7, key: 0.2 },
      { at: 0.85, top: '#3c8bd0', mid: '#8ccaea', bot: '#e2f1e4', sun: [0.55, 0.95], discC: '#ffffff', sunR: 0.0001, glow: 0, sat: 1.08, tint: [1.03, 1, 0.96], sunC: '#ffd29c', fog: '#dca282', amb: [1.0, 0.9, 0.84], bloom: 1.15, backMix: 1, rays: 0.75, rim: 0.8, key: 0.24 },
      { at: 1, top: '#3c8bd0', mid: '#8ccaea', bot: '#e2f1e4', sun: [0.55, 0.95], discC: '#ffffff', sunR: 0.0001, glow: 0, sat: 1.08, tint: [1.03, 1, 0.96], sunC: '#ffd29c', fog: '#dca282', amb: [1.0, 0.9, 0.84], bloom: 1.15, backMix: 1, rays: 0.75, rim: 0.8, key: 0.24 },
    ],
    story: [
      { x: 6.9, text: 'Moss never told me how he found it. I like to think it went like this.', dur: 7 },
      { x: 14, text: 'At first light the wind took Grandpa’s map. Moss was the only one awake to see it go.' },
      { x: 64, text: 'Down there every smell is a story. Only one of them smelled like Grandpa’s pocket.' },
    ],
    build: mossBuild,
  },
  {
    id: 'thaw', num: 'V', title: 'Winterglass', sub: 'the lantern remembers summer', len: 164, start: 5, end: 150, endKind: 'fire', fireAt: 152, audio: Math.max(0, thawAudio.biomeNames.indexOf('Winterglass')), surface: 'snow', surfaceAt: thawSurface, seed: 61,
    look: { sunZ: -0.5, key: 0.32, rim: 0.55, rays: 0.3, dof: 0, cir: 0, con: 1.05, lightK: 0.9, cook: 0.3, cookS: 0.02, cookV: [0.01, 0.003], cookC: [0.04, 0.04, 0.05] }, fade: '#1c1830', fadeIn: '#e8eef6', windAmt: 0.3,
    ground: thawGround, waterAt: (x) => Math.max(0, 1 - Math.abs(x - 30) / 9, x > 66 && x < 108 ? 0.55 : 0), cam: thawCam,
    P: { light: '#fff4e0', shade: '#1a2850', dir: 1,
      pine: ['#1a3040', '#2c4a5c', '#6c8ca4', '#d8e6f2'], leaf: ['#22384a', '#3c5a6c', '#8aa8bc', '#e4eef8'], trunk: ['#2a2430', '#6a5a60'],
      rock: ['#3a4660', '#7488a8', '#c4d2e6'], grass: ['#6a86a8', '#a8c0dc', '#eef4fc'], moss: '#d8e6f2', snow: ['#7f9fc5', '#c5d8ea', '#f6faff'], cloud: ['#ffffff', '#a8bcd8'] },
    keys: [
      { at: 0, top: '#5d8fc8', mid: '#b8d4ee', bot: '#eef4fa', sun: [0.9, 0.95], discC: '#ffffff', sunR: 0.0001, glow: 0, sat: 1.02, tint: [0.99, 1, 1.03], sunC: '#fff2dc', fog: '#e2eaf6', amb: [1.0, 1.02, 1.08], bloom: 0.85, wind: 0.6, backMix: 0, rays: 0.3, rim: 0.55, key: 0.32 },
      { at: 0.62, top: '#5d8fc8', mid: '#b8d4ee', bot: '#eef4fa', sun: [0.9, 0.95], discC: '#ffffff', sunR: 0.0001, glow: 0, sat: 1.03, tint: [1, 1, 1.02], sunC: '#ffe6c4', fog: '#e6e2ee', amb: [1.0, 0.99, 1.04], bloom: 0.9, wind: 0.6, backMix: 0.08, rays: 0.35, rim: 0.6, key: 0.3 },
      { at: 0.84, top: '#5d8fc8', mid: '#b8d4ee', bot: '#eef4fa', sun: [0.9, 0.95], discC: '#ffffff', sunR: 0.0001, glow: 0, sat: 1.05, tint: [1.02, 0.99, 1], sunC: '#ffbe94', fog: '#c8b8d6', amb: [0.88, 0.85, 0.98], bloom: 1.0, wind: 0.5, backMix: 0.75, rays: 0.25, rim: 0.6, key: 0.24 },
      { at: 1, top: '#5d8fc8', mid: '#b8d4ee', bot: '#eef4fa', sun: [0.9, 0.95], discC: '#ffffff', sunR: 0.0001, glow: 0, sat: 1.06, tint: [1.02, 0.98, 1], sunC: '#ff9c86', fog: '#9c8cbc', amb: [0.72, 0.7, 0.9], bloom: 1.1, wind: 0.45, backMix: 1, rays: 0.15, rim: 0.5, key: 0.16 },
    ],
    story: [
      { x: 8, text: 'The high pass was silent. Every blade of grass had turned to glass.' },
      { x: 21, text: 'Grandpa says his lantern remembers summer. Up here, I finally saw what he meant.', dur: 9 },
      { x: 143, text: 'By dusk we reached the old shelter, one day short of the peak.' },
    ],
    build: thawBuild,
  },
  {
    // the afternoon after Glowtide Cove: a little steam train carries them inland, from the sea to the desert; Ember Canyon follows that evening
    id: 'train', num: 'V', title: 'The Coast Line', sub: 'an afternoon by train', len: TRAIN.PX0 + 34, start: 0.8, min: 0.45, end: TRAIN.PX0 + 26, endKind: 'walk', train: true,
    audio: Math.max(0, thawAudio.biomeNames.indexOf('Coast Line')), surface: 'wood', seed: 71,
    look: { sunZ: -0.5, key: 0.22, rim: 0.45, rays: 0.12, dof: 0, cir: 0, con: 1.05, vig: 0.36, cook: 0.32, cookS: 0.07, cookV: [0.77, 0], cookC: [0.1, 0.07, 0.02] }, fade: '#3a2440', fadeIn: '#1c1a3a', windAmt: 0.1,
    ground: trainGround, cam: trainCam, camRock: trainRock,
    P: { light: '#ffe6bc', shade: '#2a1c30', dir: 1,
      pine: ['#1c3a30', '#2c5a40', '#5a8a58', '#a8c878'], leaf: ['#2b5a2a', '#4a8c34', '#88bf48', '#d6e870'], trunk: ['#3a2c22', '#8a6a48'],
      rock: ['#56606a', '#8a949a', '#c8cec6'], grass: ['#4f9038', '#82bc48', '#d2e06a'], moss: '#86b24a', snow: ['#9fb8d8', '#d8e6f2', '#ffffff'], cloud: ['#ffffff', '#9fb6cf'] },
    // the palette follows the journey's places (S.palP, set by the chapter): afternoon by the sea, warmer over the farms and the gorge, gold in the desert, dusk at the halt
    keys: [
      { at: 0, top: '#4f93d0', mid: '#9cc8e6', bot: '#e6eef0', sun: [0.82, 0.86], discC: '#ffffff', sunR: 0.0001, glow: 0, sat: 1.04, tint: [1, 1, 1], sunC: '#fff2d8', fog: '#d8e6ee', amb: [1.0, 0.99, 0.96], bloom: 0.8, wind: 0.8, key: 0.24 },
      { at: 0.2, top: '#7aa6d0', mid: '#e2dcc4', bot: '#f4e2bc', sun: [0.82, 0.8], discC: '#ffffff', sunR: 0.0001, glow: 0, sat: 1.05, tint: [1.01, 1, 0.97], sunC: '#ffe8c0', fog: '#ecdcc0', amb: [1.02, 0.98, 0.92], bloom: 0.85, wind: 0.8, key: 0.24 },
      { at: 0.4, top: '#c49a70', mid: '#f0cc98', bot: '#f8dcae', sun: [0.8, 0.75], discC: '#ffffff', sunR: 0.0001, glow: 0, sat: 1.06, tint: [1.02, 0.99, 0.95], sunC: '#ffd8a0', fog: '#e8c8a0', amb: [1.03, 0.95, 0.86], bloom: 0.9, wind: 0.7, key: 0.22 },
      { at: 0.7, top: '#d89a6a', mid: '#f2c08c', bot: '#f8d4a4', sun: [0.85, 0.62], discC: '#ffffff', sunR: 0.0001, glow: 0, sat: 1.08, tint: [1.03, 0.98, 0.93], sunC: '#ffc488', fog: '#eab894', amb: [1.04, 0.92, 0.82], bloom: 0.95, wind: 0.6, key: 0.2 },
      { at: 0.88, top: '#36386a', mid: '#a06a8a', bot: '#f0a080', sun: [0.85, 0.5], discC: '#ffffff', sunR: 0.0001, glow: 0.2, sat: 1.06, tint: [1.0, 0.96, 1.0], sunC: '#ffa88a', fog: '#8a6a8e', amb: [0.8, 0.72, 0.84], bloom: 1.05, wind: 0.5, key: 0.14 },
      { at: 1, top: '#2a2c58', mid: '#80587e', bot: '#e08c7a', sun: [0.85, 0.48], discC: '#ffffff', sunR: 0.0001, glow: 0.25, sat: 1.05, tint: [0.99, 0.95, 1.0], sunC: '#ff9a84', fog: '#6a5480', amb: [0.68, 0.62, 0.78], bloom: 1.1, wind: 0.4, key: 0.12 },
    ],
    story: [
      { x: 5, text: 'Grandpa rode the Coast Line once, the summer he was nineteen. Today it was our turn.', dur: 8 },
    ],
    build: trainBuild,
  },
  {
    // ridden in Grandpa's old ore cart (cartplay.js): after the Hidden Spring, the long way under the mountain to Winterglass's high pass
    id: 'mine', num: 'VIII', title: 'Glowworm Deep', sub: 'the long way under the mountain', len: 470, start: 7, min: 3, end: 455, endKind: 'walk', cart: true, audio: MINE_AUDIO, surface: 'rock', seed: 71,
    look: { sunZ: -0.5, key: 0.2, rim: 0.4, rays: 0, dof: 0.6, cir: 0, con: 1.08, vig: 0.46, lightK: 1 }, fade: '#f4f7fb', fadeIn: '#fbe8c8', windAmt: 0.05,
    ground: mineGround, waterAt: (x) => Math.max(0, 1 - Math.abs(x - 342) / 16),
    P: { light: '#ffd8a0', shade: '#1a1630', dir: 1,
      pine: ['#1c2a30', '#2a4040', '#4f6a5a', '#8aa080'], leaf: ['#22302a', '#3a5038', '#6a8048', '#b0c070'], trunk: ['#241c1c', '#6a5040'],
      rock: ['#2a2830', '#4a4650', '#8a8090'], grass: ['#4a4a38', '#7a7448', '#c0b070'], moss: '#6a7a48', snow: ['#7f9fc5', '#c5d8ea', '#f6faff'], cloud: ['#fff0e0', '#b0a8c0'] },
    keys: [
      { at: 0, top: '#5d8fc8', mid: '#c8d8e0', bot: '#f8dcb4', sun: [0.86, 0.62], discC: '#ffffff', sunR: 0.0001, glow: 0, sat: 1.05, tint: [1.02, 1, 0.97], sunC: '#ffd8a8', fog: '#e4c8b4', amb: [1.0, 0.94, 0.9], bloom: 0.9, wind: 0.5, backMix: 0, rays: 0.35, rim: 0.55, key: 0.3 },
      { at: 0.2, top: '#000000', mid: '#000000', bot: '#000000', sun: [0.86, 0.62], discC: '#000000', sunR: 0.0001, glow: 0, sat: 1.06, tint: [1.02, 0.99, 0.97], sunC: '#6a5a50', fog: '#07070c', amb: [0.27, 0.245, 0.3], bloom: 1.2, wind: 0.1, backMix: 0.5, rays: 0, rim: 0.05, key: 0 },
      { at: 0.4, top: '#000000', mid: '#000000', bot: '#000000', sun: [0.86, 0.62], discC: '#000000', sunR: 0.0001, glow: 0, sat: 1.1, tint: [0.96, 1.01, 1.04], sunC: '#3a6a68', fog: '#040a0e', amb: [0.13, 0.2, 0.24], bloom: 1.55, wind: 0.05, backMix: 0.5, rays: 0, rim: 0.05, key: 0 },
      { at: 0.6, top: '#000000', mid: '#000000', bot: '#000000', sun: [0.86, 0.62], discC: '#000000', sunR: 0.0001, glow: 0, sat: 1.08, tint: [1, 0.99, 1.04], sunC: '#6a5a80', fog: '#0a0812', amb: [0.24, 0.21, 0.32], bloom: 1.4, wind: 0.05, backMix: 0.5, rays: 0, rim: 0.05, key: 0 },
      { at: 1, top: '#5d8fc8', mid: '#b8d4ee', bot: '#eef4fa', sun: [0.9, 0.95], discC: '#ffffff', sunR: 0.0001, glow: 0, sat: 1.03, tint: [0.99, 1, 1.03], sunC: '#fff2dc', fog: '#e2eaf6', amb: [1.04, 1.05, 1.1], bloom: 1.0, wind: 0.6, backMix: 1, rays: 0.3, rim: 0.55, key: 0.32 },
    ],
    story: [
      { x: 14, text: 'Grandpa’s map marked his old silver mine as the way under the mountain. His ore cart was still waiting at the mouth.', dur: 9 },
      { x: 128, text: 'Under the mountain, the ceiling was full of stars. For once, Moss forgot to bark.' },
      { x: 284, text: 'His old lamp station. He says a lamp left burning down here means someone is waiting for you.', dur: 9 },
      { x: 430, text: 'Then the mountain let go of us, all at once: snow, and sky, and the high pass.' },
    ],
    build: mineBuild,
  },
  flightDef,   // XI The Way Home (l11_flight.js): flown, not walked
  balloonDef,   // Over the Hills (l12_balloon.js): flown by balloon between Goldmeadow and Mirror Lake
  stormDef,   // Storm Light (l13_storm.js): the lighthouse, climbed floor by floor
  {
    // the evening the train leaves them at the desert halt: the little adobe town by the line is having its lantern festival, and they
    // walk through it on the way to Ember Canyon. The tambourine at the bandstand (l14_fiesta.js) plays along with this biome's beat.
    id: 'fiesta', num: 'VIII', title: 'Night of Lanterns', sub: 'the desert town’s festival', len: FIESTA.LEN, start: 5, end: 160, endKind: 'walk', fiesta: true,
    audio: Math.max(0, thawAudio.biomeNames.indexOf('Night of Lanterns')), surface: 'dirt', seed: 83,
    look: { sunZ: -0.5, key: 0.16, rim: 0.42, rays: 0, dof: 0, cir: 0, con: 1.05, vig: 0.42, lightK: 1.05 }, fade: '#1c1a3a', fadeIn: '#3a2440', windAmt: 0.15,
    ground: fiestaGround, cam: fiestaCam,
    P: { light: '#ffd9a8', shade: '#1c1a3a', dir: 1,
      pine: ['#2a2c44', '#3c3c58', '#6a5a6a', '#a08070'], leaf: ['#24302c', '#3a5038', '#6a8048', '#b0c070'], trunk: ['#2a1c22', '#7a5a48'],
      rock: ['#4a3040', '#8a5a4c', '#c08a68'], grass: ['#5a5040', '#8a7a58', '#c8b080'], moss: '#7a7a50', snow: ['#9fb8d8', '#d8e6f2', '#ffffff'], cloud: ['#e8a888', '#3a3466'] },
    // blue hour into night: the backdrop crossfades from dusk to stars, the street stays warm in its own lamplight
    keys: [
      { at: 0, top: '#2c3a78', mid: '#6a6aa0', bot: '#e8a080', sun: [0.9, 0.56], discC: '#000000', sunR: 0.0001, glow: 0, sat: 1.06, tint: [1.02, 0.99, 0.98], sunC: '#ffb27a', fog: '#4a4878', amb: [0.86, 0.8, 0.92], bloom: 1.1, wind: 0.5, backMix: 0, key: 0.18, rim: 0.42 },
      { at: 0.4, top: '#22306a', mid: '#4a5090', bot: '#b07888', sun: [0.9, 0.56], discC: '#000000', sunR: 0.0001, glow: 0, sat: 1.07, tint: [1.02, 0.99, 0.99], sunC: '#ffa870', fog: '#3a3c6c', amb: [0.8, 0.75, 0.9], bloom: 1.18, wind: 0.45, backMix: 0.4, key: 0.17, rim: 0.4 },
      { at: 0.68, top: '#141c48', mid: '#2a3468', bot: '#504870', sun: [0.9, 0.56], discC: '#000000', sunR: 0.0001, glow: 0, sat: 1.08, tint: [1.03, 0.99, 0.98], sunC: '#ffa060', fog: '#2a2e5c', amb: [0.72, 0.69, 0.88], bloom: 1.26, wind: 0.4, backMix: 0.92, key: 0.16, rim: 0.38 },
      { at: 1, top: '#0e1438', mid: '#1e2858', bot: '#3a3a64', sun: [0.9, 0.56], discC: '#000000', sunR: 0.0001, glow: 0, sat: 1.08, tint: [1.03, 0.99, 0.98], sunC: '#ff9c5c', fog: '#242a54', amb: [0.68, 0.66, 0.86], bloom: 1.3, wind: 0.4, backMix: 1, key: 0.15, rim: 0.36 },
    ],
    story: [
      { x: 12, text: 'Grandpa’s map has a little lantern drawn beside this town. He came to its festival once, long ago.', dur: 9 },
      { x: 151, text: 'We slept at the edge of town under a sky full of lanterns. The canyon could wait one more day.', dur: 9 },
    ],
    build: fiestaBuild,
  },
  veniceDef,   // The Water City (l15_venice.js): walked, then glided by gondola
  autumnDef,   // Emberleaf Falls (l16_autumn.js): walked through a river gorge in autumn, behind the falls, out to an orchard
  {
    // Starfall Dunes: open sand dunes on foot under every star, a caravan, a palm oasis that mirrors the sky (l17_dunes.js); dawn while seated by the old man's fire
    id: 'dunes', num: 'XVII', title: 'Starfall Dunes', sub: 'a night under every star', len: DUNES.LEN, start: 4, min: 2.5, end: DUNES.END, endKind: 'fire', fireAt: DUNES.FX,
    audio: Math.max(0, thawAudio.biomeNames.indexOf('Starfall Dunes')), surface: 'sand', seed: 97, cardInk: 'white',
    look: { sunZ: -0.5, key: 0.2, rim: 0.6, rays: 0, dof: 0, cir: 0, con: 1.06, vig: 0.4, lightK: 1.05, cook: 0.25, cookS: 0.02, cookV: [0.02, 0.003], cookC: [0.03, 0.04, 0.07] }, fade: '#e8b4a8', fadeIn: '#0b1236', windAmt: 0.4,
    ground: dunesGround, cam: dunesCam, pushLift: (asp) => (asp > 1 ? 0.85 : 0.25), restGap: 1.05, waterAt: (x) => Math.max(0, 1 - Math.abs(x - 121) / 26) * 0.4,
    P: { light: '#c8d8ff', shade: '#0e1638', dir: 1,
      pine: ['#1a2440', '#2a3a5a', '#4a5a7e', '#8a9ab8'], leaf: ['#1a2a3a', '#2a4454', '#4a6c74', '#8ab0b0'], trunk: ['#1a1620', '#5a4a50'],
      rock: ['#2a3350', '#55648a', '#9fb0cc'], grass: ['#3a4a6a', '#6a7aa0', '#b8c4dc'], moss: '#6a7aa0', snow: ['#6f8fc0', '#bcd2ea', '#f6faff'], cloud: ['#8aa4c8', '#2a3a66'] },
    // moonlight the whole night through; the dawn comes only once we sit down by the fire (S.palP, driven by the chapter)
    keys: [
      { at: 0, top: '#000000', mid: '#1a2a58', bot: '#000000', sun: [0.16, 0.98], discC: '#000000', sunR: 0.0001, glow: 0, sat: 1.08, tint: [0.97, 0.99, 1.05], sunC: '#b8c8f2', fog: '#1e2a58', amb: [0.64, 0.7, 0.98], bloom: 1.2, wind: 0.9, backMix: 0, key: 0.24, rim: 0.65 },
      { at: 0.6, top: '#000000', mid: '#1a2a58', bot: '#000000', sun: [0.16, 0.98], discC: '#000000', sunR: 0.0001, glow: 0, sat: 1.1, tint: [0.97, 0.99, 1.05], sunC: '#b4c4f0', fog: '#1a2652', amb: [0.6, 0.66, 0.96], bloom: 1.28, wind: 0.6, backMix: 0, key: 0.22, rim: 0.65 },
      { at: 0.93, top: '#000000', mid: '#1a2a58', bot: '#000000', sun: [0.16, 0.98], discC: '#000000', sunR: 0.0001, glow: 0, sat: 1.1, tint: [0.97, 0.99, 1.05], sunC: '#b4c4f0', fog: '#1a2652', amb: [0.6, 0.66, 0.96], bloom: 1.28, wind: 0.5, backMix: 0, key: 0.22, rim: 0.65 },
      { at: 1, top: '#000000', mid: '#7a86b8', bot: '#000000', sun: [0.72, 0.36], discC: '#000000', sunR: 0.0001, glow: 0, sat: 1.2, tint: [1.04, 0.98, 0.96], sunC: '#ffa05a', fog: '#3e4278', amb: [0.74, 0.76, 0.94], bloom: 0.88, wind: 0.5, backMix: 1, key: 0.8, rim: 1.2 },   // dawn: low gold sun on the crests, the shadows staying cool blue (never a milky lilac wash)
    ],
    story: [
      { x: 5, text: 'Grandpa crossed these dunes once, with nothing but the stars to steer by.' },
      { x: 44, text: 'He always says: if you’re ever lost, find the brightest star and walk toward it.' },
      { x: 116, text: 'We weren’t lost. But the brightest star hung over the water, so that’s where we walked.' },
      { x: 149.5, text: 'An old man at the oasis had tea waiting, as if he’d known we were coming. We stayed until the stars ran out.', dur: 9 },
    ],
    build: dunesBuild,
  },
  {
    // The Thousand Gates (l18_kyoto.js): a bamboo grove in the morning mist, the mountain path through a tunnel of vermilion gates in the
    // afternoon, a hilltop shrine at dusk over the old city
    id: 'kyoto', num: 'XVIII', title: 'The Thousand Gates', sub: 'bamboo, and vermilion', len: KYOTO.LEN, start: 5, end: KYOTO.END, endKind: 'walk',
    audio: Math.max(0, thawAudio.biomeNames.indexOf('Thousand Gates')), surface: 'dirt', surfaceAt: kyotoSurface, seed: 97,
    look: { sunZ: -0.55, key: 0.24, rim: 0.6, rays: 0.6, dof: 0, cir: 0, con: 1.05, vig: 0.34, cook: 0.6, cookS: 0.05, cookV: [0.008, 0.002], cookC: [0.1, 0.1, 0.04] }, fade: '#3a2c48', fadeIn: '#22342a', windAmt: 0.3,
    ground: kyotoGround, cam: kyotoCam, backPan: kyotoPan,
    P: { light: '#fff0c8', shade: '#1e2c3a', dir: 1,
      pine: ['#1c3a30', '#2c5a40', '#5a8a58', '#a8c878'], leaf: ['#24402c', '#3f6e38', '#7aa84c', '#c6d878'], trunk: ['#3a2c22', '#8a6a48'],
      rock: ['#4a5050', '#7a8278', '#b8c0b0'], grass: ['#3f6a38', '#6a9a48', '#b8d070'], moss: '#7aa04a', snow: ['#9fb8d8', '#d8e6f2', '#ffffff'], cloud: ['#fff6e0', '#b9c4c8'] },
    // misty morning in the grove, warm afternoon on the climb, dusk with the lanterns lit on the hilltop
    keys: [
      { at: 0, top: '#9fc2bc', mid: '#d6e6d6', bot: '#f2ead0', sun: [0.8, 0.62], discC: '#fffbe8', sunR: 0.0001, glow: 0, sat: 1.02, tint: [0.98, 1.01, 1], sunC: '#fff0cc', fog: '#cddccf', amb: [0.9, 0.98, 0.97], bloom: 0.95, wind: 1.0, backMix: 0, backTint: [0.96, 1, 1], rays: 0.75, rim: 0.5, key: 0.22 },
      { at: 0.3, top: '#9fc2bc', mid: '#d6e6d6', bot: '#f2ead0', sun: [0.8, 0.62], discC: '#fffbe8', sunR: 0.0001, glow: 0, sat: 1.03, tint: [0.99, 1.01, 0.99], sunC: '#fff0c8', fog: '#dde2c8', amb: [0.97, 1.0, 0.95], bloom: 0.95, wind: 1.0, backMix: 0, backTint: [1, 1, 0.97], rays: 0.7, rim: 0.55, key: 0.24 },
      { at: 0.39, top: '#7aaed0', mid: '#e6d8b0', bot: '#f6dcae', sun: [0.8, 0.62], discC: '#fffbe8', sunR: 0.0001, glow: 0, sat: 1.08, tint: [1.03, 1, 0.95], sunC: '#ffd690', fog: '#f0dcae', amb: [1.07, 1.0, 0.88], bloom: 1.05, wind: 0.6, backMix: 0, backTint: [1.08, 1.0, 0.86], rays: 0.6, rim: 0.95, key: 0.34 },
      { at: 0.7, top: '#7aaed0', mid: '#e6d0a0', bot: '#f6d09a', sun: [0.8, 0.62], discC: '#fffbe8', sunR: 0.0001, glow: 0, sat: 1.08, tint: [1.04, 0.99, 0.94], sunC: '#ffc272', fog: '#efc896', amb: [1.08, 0.96, 0.85], bloom: 1.08, wind: 0.55, backMix: 0.15, backTint: [1.1, 0.96, 0.82], rays: 0.55, rim: 0.95, key: 0.32 },
      { at: 0.78, top: '#3c4a7a', mid: '#c08a8a', bot: '#f0a878', sun: [0.62, 0.6], discC: '#fff0d8', sunR: 0.0001, glow: 0, sat: 1.07, tint: [1.02, 0.97, 0.97], sunC: '#ffa070', fog: '#c89080', amb: [0.92, 0.8, 0.84], bloom: 1.15, wind: 0.45, backMix: 1, backTint: [1, 1, 1], rays: 0.3, rim: 0.7, key: 0.18 },
      { at: 1, top: '#2a3466', mid: '#9a6a84', bot: '#e89070', sun: [0.62, 0.6], discC: '#fff0d8', sunR: 0.0001, glow: 0, sat: 1.07, tint: [1.01, 0.97, 0.99], sunC: '#ff9468', fog: '#7a6488', amb: [0.78, 0.7, 0.88], bloom: 1.22, wind: 0.4, backMix: 1, backTint: [1, 0.98, 1], rays: 0.25, rim: 0.55, key: 0.12 },
    ],
    story: [
      { x: 9, text: 'The last page of Grandpa’s map is a bamboo grove and a mountain of red gates. Beside it he wrote: go early, while it whispers.', dur: 9 },
      { x: 88, text: 'A thousand gates up the mountain. Each one was given by somebody who was grateful for something.', dur: 8 },
      { x: 140, text: 'Grandpa keeps a little wooden plaque from up here in his desk drawer. He has never said what he wished for.', dur: 9 },
      { x: 193, text: 'From the top the whole old city was turning gold. Somewhere past it, the road home.', dur: 9 },
    ],
    build: kyotoBuild,
  },
  marketDef,   // Snow Market (l19_market.js): a sleigh through the snowy firs down to a lit alpine village, then its Christmas market and pond on foot
  karstDef,   // The Karst River (l20_karst.js): poled down the river on a bamboo raft, then walked up through a stilt-house village
  lavenderDef,   // Lavender Hills (l21_lavender.js): by bicycle through lavender and sunflowers, Moss in the basket; then the hilltop fair on foot
  cloudsDef,   // Above the Clouds (l22_clouds.js): a red cable car up through the cloud into the sunrise, then a ridge walk to a hut with prayer flags
  clockDef,   // The Clock Tower (l23_clock.js): a twilight square, then up inside the tower to the clock face as the hour strikes
  monarchDef,   // The Butterfly Mountain (l24_monarch.js): on foot up a misty trail into the monarch firs; at sunrise the whole mountain takes off
  indiaDef,   // Tuk-tuk to the Taj (l25_india.js): by tuk-tuk through the old city's market lanes, then on foot through the great gate to the Taj at sunrise
  egyptDef,   // The Nile and the Pyramids (l26_egypt.js): a felucca on the Nile at dawn, the desert to the Sphinx, inside the Great Pyramid by lantern, out into the sunset
  machuDef,   // The Lost City (l27_machu.js): by donkey up the Inca trail with a pan-flute guide, the clouds part on the city; then the terraces on foot
  rioDef,   // Up the Mountain (l28_rio.js): a rack train up through the parrot jungle to the statue, then a hang glider down to the beach at sunset
  chinaDef,   // The Great Wall (l29_china.js): by chairlift up the autumn hills, the Wall at sunset with its lanterns, the toboggan down to the pandas
  safariDef,   // The Long Grass (l30_safari.js): by jeep across the golden savanna past giraffe, lions and herds; a herding village; the watering hole at sunset under Kilimanjaro
  santoriniDef,   // The White Steps (l31_santorini.js): a caique into the caldera, up the white steps of Oia to the windmill at sunset
  lanternsDef,   // A Sky Full of Lanterns (l32_lanterns.js): a long-tail boat through a floating market at dusk, a temple at blue hour, the sky-lantern night
];
// the journey's order (chapters are written above in the order they were made)
const ORDER = ['forest', 'meadow', 'autumn', 'balloon', 'lake', 'cove', 'storm', 'train', 'venice', 'dunes', 'kyoto', 'fiesta', 'canyon', 'moss', 'mine', 'thaw', 'aurora', 'market', 'karst', 'lavender', 'clouds', 'clock', 'monarch', 'india', 'egypt', 'machu', 'rio', 'china', 'safari', 'santorini', 'lanterns', 'flight'];
LEVELS.sort((a, b) => ORDER.indexOf(a.id) - ORDER.indexOf(b.id));
LEVELS.forEach((l, i) => { l.num = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII', 'XIII', 'XIV', 'XV', 'XVI', 'XVII', 'XVIII', 'XIX', 'XX', 'XXI', 'XXII', 'XXIII', 'XXIV', 'XXV', 'XXVI', 'XXVII', 'XXVIII', 'XXIX', 'XXX', 'XXXI', 'XXXII', 'XXXIII'][i]; });
// ---- Christmas Side Adventure: a separate chapter list (its own numbering, its own menu section); main.js plays it
// when the player picks it. Each chapter's def sets outfit: 'xmas' (the Christmas sweater and Moss's Santa hat).
export const XMAS = [
  xreindeerDef,   // The Reindeer Road (l33_xreindeer.js): by reindeer sled through the birches, the caravan across the frozen lake under the low sun, the herders' camp and the first aurora
  xpalaceDef,   // The Ice Palace (l37_xpalace.js + l37_hall.js): the Christmas Express over the great bridge under the moon, then into the palace and its ball
  xworkshopDef,   // Santa's Workshop (l34_xworkshop.js): the elves' village at blue hour, the great hall of toys, the stable yard with the sleigh and the team
  xsleighDef,   // The Night Flight (l35_xsleigh.js): the sleigh from the lantern runway at the top of the world, over the forest and a sleeping village, across the moon, to a hilltop above a snowy town
  xworldDef,   // Around the World in One Night (l36_xworld.js): Santa's sleigh to the snowy rooftops of Tokyo and an old European town, presents down the chimneys, then California at dawn and the team rising across the sun
];
export { PT };
