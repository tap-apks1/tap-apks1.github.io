;(function(){try{if(typeof window==='undefined')return;window.__nexoraSrc=window.__nexoraSrc||{q:[],reg:function(c,g,s,n){this.q.push(['reg',c,g,s,n]);},regObj:function(g,n){this.q.push(['obj',g,n]);},block:function(){return false;}};window.__nexoraSrcBlock=function(c){try{return !!(window.__nexoraSrc&&window.__nexoraSrc.block&&window.__nexoraSrc.block(c));}catch(e){return false;}};window.__nexoraSpeedMul=window.__nexoraSpeedMul||function(v){try{if(window.__nexoraSrcBlock('speed')&&typeof v==='number'&&isFinite(v)&&v>0&&v<1000){window.__nexoraSpeedMulAt=Date.now();return v*((window.__NEXORA_MOD_CONFIG__||{}).speedMultiplier||1.5);}}catch(e){}return v;};}catch(e){}})();
// Getting there: game loop, input, camera, dog brain, story beats and chapter transitions.
import { Gfx, U, LOWMEM } from './gfx.js';
import { World, CAMZ } from './world.js';
import { LEVELS, XMAS } from './levels.js';
import { audio } from './audio.js';
import { loadCharArt } from './chars.js';
import { prompt } from './interact.js';
import * as HUD from './hud.js';   // the small corner HUD: chapter, road, moments found
import * as DP from './dogplay.js';   // chapters played as Moss (def.dogPlay)
import * as CP from './cartplay.js';  // chapters ridden in a mine cart (def.cart)

const $ = (id) => document.getElementById(id);
const lerp = (a, b, t) => a + (b - a) * t;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const ease = (dt, r) => 1 - Math.exp(-dt * r);
const frac = (x) => x - Math.floor(x);
const Q = new URLSearchParams(location.search);
const FIXED = Q.get('fixed') === '1';
const TOUCH = typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches;
// the chapter a player reached is kept in their browser, so the next visit continues there; after the end it starts again at I (TES-6272)
const SAVE_KEY = 'gtChapter';
// kept by chapter id, not number, so a build with chapters added in between still continues at the same place
function savedChapter() { try { const i = LEVELS.findIndex((l) => l.id === localStorage.getItem(SAVE_KEY)); return i > 0 ? i : 0; } catch (x) { return 0; } }
function saveChapter(i) { try { if (i > 0) localStorage.setItem(SAVE_KEY, LEVELS[i].id); else localStorage.removeItem(SAVE_KEY); } catch (x) {} }
const WALK = 1.6, RUN = 3.2, PADDLE = 2.4;   // m/s (PADDLE: the canoe's cruising speed)

// No WebGL (graphics acceleration off, a blocked driver): the title says so, with help and RELOAD, and nothing else runs.
// The same words as Body Cam's. ?gfxfail=1 acts as if WebGL couldn't start; window.__gfx() tells (TES-8422).
const NO3D = "YOUR BROWSER COULDN'T START 3D GRAPHICS";
const NO3D_HELP = "Turn on graphics acceleration in your browser's settings, restart the browser, then reload this page. Or try another browser.";
let gfxErr = '';
function noWebgl(err) {
  gfxErr = String((err && err.message) || err).replace(/\s+/g, ' ').slice(0, 80);
  try { const t = window.Tesana; if (t && typeof t.track === 'function') t.track('gfx', { reason: 'no_webgl', error: gfxErr }); } catch (x) { /* never let a measurement break the page */ }
  const ti = $('title'), go = $('go');
  ti.style.paddingBottom = '0';
  go.textContent = NO3D;
  go.style.cssText = 'animation:none;opacity:1;line-height:1.9;max-width:92vw;';
  const help = document.createElement('p');
  help.textContent = NO3D_HELP;
  help.style.cssText = 'max-width:min(440px,88vw);margin:.9em 0 0;font-size:clamp(14px,1.2vw,17px);line-height:1.6;opacity:.85;';
  const b = document.createElement('button');
  b.type = 'button'; b.textContent = 'RELOAD';
  b.style.cssText = 'margin-top:1.6em;padding:11px 28px;background:rgba(8,8,14,.35);color:#fff;border:1px solid rgba(255,255,255,.6);border-radius:2px;font:inherit;font-size:13px;letter-spacing:.34em;cursor:pointer;pointer-events:auto;';
  b.addEventListener('click', () => location.reload());
  ti.append(help, b);
}
let gfx = null;
try {
  if (Q.get('gfxfail') === '1') throw new Error('gfxfail=1: WebGL treated as unavailable');
  gfx = new Gfx($('c'));
} catch (err) { console.warn('no WebGL', err); noWebgl(err); }
window.__gfx = () => (gfx ? { failed: false } : { failed: true, error: gfxErr });
// boot_stage events (TES-7942): when each boot step was reached, in ms from page start, so the field shows what holds the start.
// stages: start (the game's code is running), title_art (the title painting is fully up), chars (character art loaded),
// chapter (the first chapter is built), ready (the game's own canvas draws: "press any key"). Once each; measurement only.
const bootSent = new Set();
function bootStage(stage, more) {
  if (bootSent.has(stage)) return; bootSent.add(stage);
  try { const t = window.Tesana; if (t && typeof t.track === 'function') t.track('boot_stage', { stage, ms: Math.round(performance.now()), ...more }); } catch (x) { /* never let a measurement break the page */ }
}
// The title painting is an <img>, which Tesana's player doesn't count as a picture: copy it, small, into the hidden #gt-boot-frame
// (index.html) and keep animation frames coming so the player reads it. Nothing on screen changes.
function bootFrame(im) {
  const c = $('gt-boot-frame'); if (!c) return;
  try { c.width = 64; c.height = 36; c.getContext('2d').drawImage(im, 0, 0, 64, 36); } catch (x) { return; }
  const tick = () => { if ($('gt-boot-frame')) requestAnimationFrame(tick); }; requestAnimationFrame(tick);
}
let W = null;
const S = {
  state: 'boot', li: 0, px: 0, py: 0, vel: 0, facing: 1, t: 0, idle: 0, camX: 0, camGY: 0, zoom: 1, lead: 2.3, leadT: 2.3,
  dog: { x: 0, y: 0, z: 0.5, facing: 1, speed: 0, mode: 'heel', timer: 2, tx: 0, sit: false, sniff: false, wag: 0.3, bark: false, alert: false, lie: false, pant: false, idle: 0, tz: 0.5 },
  input: { l: false, r: false, run: false, act: false },
  fade: 1, fadeTo: 1, fadeRate: 0.5, storyI: 0, storyT: 0, ending: 0, endT: 0, pet: 0, moved: 0, walked: 0, lantern: false, sitting: false, auto: 0, palP: undefined,
};
const keys = {};
// ---- (X1 frame) the Christmas Side Adventure: LV is the chapter list being played, LEVELS (the journey) or XMAS (its own
// chapters, numbered I-IV in their story order, with their own menu section and hand-overs, back to the title after the last).
// With LV === LEVELS everything below behaves as before.
let LV = LEVELS;
const XORD = ['xreindeer', 'xpalace', 'xworkshop', 'xsleigh', 'xworld'], XNUM = ['I', 'II', 'III', 'IV', 'V', 'VI'];
XMAS.sort((a, b) => (XORD.indexOf(a.id) + 1 || 99) - (XORD.indexOf(b.id) + 1 || 99));
XMAS.forEach((l, i) => { const k = XORD.indexOf(l.id); l.num = XNUM[k >= 0 ? k : i]; });
const listOf = (id) => (LEVELS.some((l) => l.id === id) ? LEVELS : XMAS.some((l) => l.id === id) ? XMAS : null);
// the first real gesture starts the audio (browsers only allow it after one), whichever way the game was started
let audioOn = false;
function wakeAudio() { if (audioOn) return; audioOn = true; audio.init(); if (W) audio.setBiome(W.d.audio); xmasTheme(); }
// (X1) the side adventure's own title theme, while its title shows (?adventure=christmas, and after chapter IV); chapter I's own music takes over when it starts
function xmasTheme() { if (S.state === 'title' && LV === XMAS && XMAS.length) audio.setBiome(Math.max(0, audio.biomeNames.indexOf('Folded Page (produced)'))); }
function keyDown(code) {
  wakeAudio();
  if (S.state === 'title') { if (code === 'KeyR' && againOn() && LV === LEVELS) startOver(); else if (code === 'KeyX' && XMAS.length && LV === LEVELS) xmasStart(); else anyKey(); return; }   // the key that leaves the title does nothing else (X: the Christmas side adventure)
  if (S.state === 'end') { if ((code === 'KeyR' || code === 'Space' || code === 'Enter') && S.t - (S.endShown || 0) > 2) restart(); return; }
  if (code === 'Space' || code === 'KeyE' || code === 'Enter') S.input.act = true;
  if (code === 'KeyM') toggleMute();
  if (code === 'KeyC') setChars(!World.use3D);
  if (W && W.d.dogPlay && S.state === 'play') { if (code === 'ArrowUp' || code === 'KeyW') S.input.jump = true; if (code === 'KeyB' || code === 'KeyX') DP.bark(S, W); }   // playing as Moss
  if (W && W.d.cart && S.state === 'play') { if (code === 'ArrowUp' || code === 'KeyW') CP.press(S, W, 1); if (code === 'ArrowDown' || code === 'KeyS') CP.press(S, W, -1); }   // the mine cart: hop / duck / switch
}
// ------------------------------------------------------------------ chapter menu (Esc): jump to any chapter, mainly for playtesting
let menuOpen = false, menuSel = 0;
const menuEl = $('menu'), mlist = $('mlist');
function menuDraw() { const bs = mlist.querySelectorAll('button'); bs.forEach((b, i) => { b.classList.toggle('sel', i === menuSel); b.classList.toggle('cur', b._list === LV && b._i === S.li && S.state !== 'title'); }); const b = bs[menuSel]; if (b) b.scrollIntoView({ block: 'nearest' }); }
function openMenu() {
  if (!W || ['loading', 'out', 'restarting'].includes(S.state)) return;
  if (!mlist.children.length) LEVELS.forEach((l, i) => { const b = document.createElement('button'); b.innerHTML = `<span class="n">${l.num}</span><span class="t">${l.title}</span><span class="s">${l.sub || ''}</span>`; b.onclick = () => jumpTo(i); b.onpointerenter = () => { menuSel = i; menuDraw(); }; b._list = LEVELS; b._i = i; mlist.appendChild(b); });
  // (X1) the Christmas Side Adventure's own section under the journey, only when it has chapters
  if (XMAS.length && !mlist.querySelector('.xh')) { const h = document.createElement('div'); h.className = 'xh'; h.textContent = 'Christmas Special'; mlist.appendChild(h);
    XMAS.forEach((l, i) => { const b = document.createElement('button'); const k = LEVELS.length + i; b.className = 'xb'; b.innerHTML = `<span class="n">${l.num}</span><span class="t">${l.title}</span><span class="s">${l.sub || ''}</span>`; b.onclick = () => jumpTo(i, XMAS); b.onpointerenter = () => { menuSel = k; menuDraw(); }; b._list = XMAS; b._i = i; mlist.appendChild(b); }); }
  xSpecialBtn();   // (12-25) the Christmas Special button at the top of the chapter select
  for (const k in keys) keys[k] = false; ptr = 0; ptrDown = null;
  { const c = $('card'); c.style.transition = 'none'; c.style.opacity = 0; void c.offsetWidth; c.style.transition = ''; S.cardT = 0; }
  menuOpen = true; menuSel = S.li + (LV === XMAS ? LEVELS.length : 0); xView = LV === XMAS && XMAS.length > 0; xApply(); menuEl.classList.add('on'); menuDraw();
}
function closeMenu() { menuOpen = false; menuEl.classList.remove('on'); }
// (12-25 owner: "a christmas special button" in the chapter select) a festive button pinned above the list switches the screen to the
// five Christmas chapters only (X does the same from the keyboard); there it reads "back to the journey"
let xsEl = null, xView = false;
function xSpecialBtn() {
  if (!XMAS.length || xsEl) return;
  const st = document.createElement('style');
  st.textContent = `#menu .xsp { display: flex; align-items: center; justify-content: center; gap: .6em; width: 100%; margin: 0 0 10px; padding: 11px 14px; border-radius: 11px; cursor: pointer; font: inherit; color: #fff4e2; text-align: center;
      background: linear-gradient(135deg, #8f1d22 0%, #b8352c 48%, #7a1619 100%); border: 1px solid rgba(255, 214, 150, .55); box-shadow: inset 0 1px 0 rgba(255, 235, 200, .25), 0 4px 16px rgba(0, 0, 0, .35); }
    #menu .xsp .xs1 { font-size: 17px; letter-spacing: .14em; text-transform: uppercase; }
    #menu .xsp .xs2 { font-size: 12px; font-style: italic; opacity: .8; }
    #menu .xsp .xf { font-size: 14px; color: #ffe0a8; }
    #menu .xsp.back { background: rgba(255, 240, 215, .06); border-color: rgba(255, 240, 215, .16); box-shadow: none; }
    #menu .xsp.back .xs1 { font-size: 13px; letter-spacing: .2em; opacity: .8; }
    #menu .xsp:hover, #menu .xsp:focus-visible { filter: brightness(1.12); outline: none; }
    #menu .xh { display: none; }
    #menu.xv .mt { color: #ffd9a8; opacity: .9; }`;
  document.head.appendChild(st);
  xsEl = document.createElement('button'); xsEl.className = 'xsp';
  xsEl.addEventListener('click', (e) => { e.stopPropagation(); xSpecialGo(); });
  mlist.parentNode.insertBefore(xsEl, mlist);
}
// show one list: the journey, or the Christmas Special
function xApply() {
  if (!xsEl) return;
  mlist.querySelectorAll('button').forEach((b) => { b.style.display = (b._list === XMAS) === xView ? '' : 'none'; });
  menuEl.classList.toggle('xv', xView);
  const mt = menuEl.querySelector('.mt'); if (mt) mt.textContent = xView ? 'Christmas Special' : 'Chapters';
  xsEl.classList.toggle('back', xView);
  xsEl.innerHTML = xView ? '<span class="xs1">← back to the journey</span>'
    : `<span class="xf">❄</span><span><span class="xs1">Christmas Special</span><br><span class="xs2">${XMAS.length} winter chapters</span></span><span class="xf">❄</span>`;
  const mh = menuEl.querySelector('.mh'); if (mh) mh.textContent = '↑ ↓ choose · enter go · X ' + (xView ? 'the journey' : 'christmas') + ' · esc close';
  const box = menuEl.querySelector('.mbox'); if (box) box.scrollTop = 0;
}
function xSpecialGo() {
  if (!XMAS.length || !xsEl) return;
  xView = !xView; menuSel = xView ? LEVELS.length : 0; xApply(); menuDraw();
}

async function jumpTo(i, list = LEVELS) {
  closeMenu(); if (['loading', 'out', 'restarting'].includes(S.state)) return;
  LV = list; xmasTitle(false); dots();   // (X1c) the right list's dots before the card comes up
  wakeAudio(); $('title').style.display = 'none'; $('end').style.opacity = 0; $('dots').style.opacity = 0.8;
  { const h = $('hint'); h.style.transition = 'none'; h.style.opacity = 0; void h.offsetWidth; h.style.transition = ''; } hintT = 0;
  S.state = 'loading'; S.fadeTo = 1; S.fadeRate = 3;   // a quick dip, never a cut
  const art = cardImg(i);
  if (art && !art.ok) await Promise.race([art.p, new Promise((r) => setTimeout(r, 1500))]);   // the painting is small: worth a moment's wait
  const painted = !!(art && art.ok) && artIn(i, 0.4);
  if (painted) card(LV[i], true);
  await new Promise((r) => setTimeout(r, painted ? 420 : 340));   // (real time: the menu may have been opened over a still game)
  S.fade = 1;
  const t0 = performance.now();
  await load(i, { hard: true });
  if (painted) { await new Promise((r) => setTimeout(r, Math.max(200, 1800 - (performance.now() - t0)))); handoverIn(LV[i].fade, LV[i]); }
  else { card(LV[i]); S.state = 'play'; S.fadeTo = 0; S.fadeRate = 0.6; S.cardT = 2.8; const d = LV[i]; if (d.boat || d.dogPlay || d.cart || d.flight) showHint(controlsHint(), 0, true); }
}
function menuKey(code) {
  const n = LEVELS.length + XMAS.length;
  const lo = xsEl ? (xView ? LEVELS.length : 0) : 0, m = xsEl ? (xView ? XMAS.length : LEVELS.length) : n;   // (12-25) up/down stay inside the list on show
  if (code === 'Escape') closeMenu();
  else if (code === 'ArrowUp' || code === 'KeyW') { menuSel = lo + (menuSel - lo + m - 1) % m; menuDraw(); }
  else if (code === 'ArrowDown' || code === 'KeyS') { menuSel = lo + (menuSel - lo + 1) % m; menuDraw(); }
  else if (code === 'Enter' || code === 'Space') { if (menuSel >= LEVELS.length) jumpTo(menuSel - LEVELS.length, XMAS); else jumpTo(menuSel); }
  else if (code === 'KeyX') xSpecialGo();
}
menuEl.addEventListener('pointerdown', (e) => { if (e.target === menuEl) closeMenu(); });
addEventListener('keydown', (e) => {
  if (!gfx) return;   // no WebGL: no game, only the message (TES-8422)
  if (['Space', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.code)) e.preventDefault();
  if (e.code === 'Escape' && !menuOpen) { if (!e.repeat) { if (canCancel()) cancelLock(); else if (!(W && W.onEsc && S.state === 'play' && W.onEsc(S))) openMenu(); } return; }   // Esc first lets go of a long touch, a pet or the walk to a seat
  if (menuOpen) { menuKey(e.code); return; }
  if (e.repeat) return;
  keys[e.code] = true; keyDown(e.code);
});
addEventListener('keyup', (e) => { keys[e.code] = false; });
addEventListener('blur', () => { for (const k in keys) keys[k] = false; ptr = 0; ptrDown = null; });
// touch and mouse: hold on the right (or left) to walk; a short tap acts (pets Moss, rings the bell...)
let ptr = 0, ptrDown = null;
const cv = $('c');
cv.addEventListener('pointerdown', (e) => {
  if (!gfx) return;
  wakeAudio();
  if (S.state === 'title') { anyKey(); return; }
  if (S.state === 'end') { if (S.t - (S.endShown || 0) > 2) restart(); return; }
  if (ptrDown && W && W.d.dogPlay && S.state === 'play') { if (ptr) S.input.jump = true; else DP.bark(S, W); return; }   // playing as Moss: a second finger jumps while the first runs (TES-7288), else barks
  if (ptrDown) return;                                        // one finger drives; a second one is ignored
  ptrDown = { id: e.pointerId, t: performance.now(), x: e.clientX, y: e.clientY, dir: e.clientX > innerWidth * 0.4 ? 1 : -1, moved: false };
});
cv.addEventListener('pointermove', (e) => {
  if (!ptrDown || e.pointerId !== ptrDown.id) return;
  if (Math.hypot(e.clientX - ptrDown.x, e.clientY - ptrDown.y) > 14) ptrDown.moved = true;
  ptrDown.dir = e.clientX > innerWidth * 0.4 ? 1 : -1; if (ptr) ptr = ptrDown.dir;
  ptrDown.cy = e.clientY;   // where the finger is now (the flight chapter steers by dragging up and down)
  if (W && W.d.cart && S.state === 'play' && !ptrDown.sw) { const dy = e.clientY - ptrDown.y; if (Math.abs(dy) > 36 && Math.abs(dy) > Math.abs(e.clientX - ptrDown.x) * 1.2) { ptrDown.sw = true; CP.press(S, W, dy < 0 ? 1 : -1); ptrDown.dir = 1; if (ptr) ptr = 1; } }   // the mine cart: swipe up to hop, down to duck
});
const ptrUp = (e) => {
  if (!ptrDown || (e && e.pointerId !== undefined && e.pointerId !== ptrDown.id)) return;
  if (!ptr && !ptrDown.moved && performance.now() - ptrDown.t < 260) S.input.act = true;
  ptr = 0; ptrDown = null;
};
addEventListener('pointerup', ptrUp); addEventListener('pointercancel', ptrUp);
addEventListener('resize', () => { if (gfx) gfx.resize(); slow = fastN = 0; });
let muted = false, hostMuted = false;   // the game's own sound button, and the Tesana player's sound controls around the game
function toggleMute() { muted = !muted; audio.setMuted(muted || hostMuted); $('mute').textContent = muted ? 'sound off' : 'sound on'; }
// The player page (tesana.com and the app) posts set-muted {muted} and set-volume {volume 0..1} to the game frame (TES-4754).
addEventListener('message', (e) => {
  const d = e.data; if (e.source !== parent || !d || typeof d !== 'object') return;
  if (d.type === 'set-muted') { hostMuted = !!d.muted; audio.setMuted(muted || hostMuted); }
  // With the Tesana shell loaded (TES-6633), every AudioContext already runs through the shell's master gain, which applies
  // the player's volume v as it is. Our own stage squares what it gets, so it gets sqrt(v): the shell's v times our
  // (sqrt v)^2 is v * v, the same loudness as before the shell.
  else if (d.type === 'set-volume' && Number.isFinite(d.volume)) { const v = Math.min(1, Math.max(0, d.volume)); audio.setVolume(window.__TESANA_BRIDGE__ ? Math.sqrt(v) : v); }
});
$('mute').addEventListener('click', toggleMute);
if (TOUCH) { const g = $('end').querySelector('.go'); if (g) g.textContent = 'tap to walk again'; }

function controlsHint() {
  if (W && W.d.dogPlay) return DP.controls(TOUCH);
  if (W && W.d.flight) return W.d.flight.controls(TOUCH);
  if (W && W.d.cart) return CP.controls(TOUCH);
  if (W && W.d.boat) return W.d.boatHint ? W.d.boatHint(TOUCH) : TOUCH ? 'hold right to paddle' : 'hold  →  or  D  to paddle';
  // (lavender) a chapter ridden on land gives its own controls while riding (def.rideHint returns nothing once on foot)
  if (W && W.d.rideHint) { const rh = W.d.rideHint(TOUCH); if (rh) return rh; }
  return TOUCH ? 'hold right to walk   ·   tap to pet Moss' : 'hold  →  or  D  to walk   ·   space to pet Moss';
}
function anyKey() {
  if (S.state !== 'title') return;
  // (X1c lead) ?adventure=christmas: leave the title the same way as its X entry (painted card I, no subtitle flip while the title fades)
  if (LV === XMAS && XMAS.length) { if (xEl) { xEl.style.transition = 'none'; xEl.style.opacity = 0; void xEl.offsetWidth; xEl.style.transition = ''; } $('title').style.opacity = 0; jumpTo(S.li, XMAS); return; }
  wakeAudio(); audio.setBiome(LV[S.li].audio); xmasTitle(false);
  S.state = 'play'; $('title').style.opacity = 0; $('dots').style.opacity = 0.8; { const a = $('again'); if (a) a.style.display = 'none'; }
  S.input.act = false;
  setTimeout(() => { if (S.state === 'play') { showHint(controlsHint(), 0, true); card(LV[S.li]); S.cardT = 3.6; } }, 1500);   // after the title has faded: the two never overlap
}
// the title's 'start from the beginning' (only when there is a chapter to continue from)
function addAgain() {
  const b = document.createElement('button'); b.id = 'again';
  b.textContent = TOUCH ? 'start from the beginning' : 'start from the beginning  ·  R';
  b.style.cssText = 'pointer-events:auto;margin-top:1.3em;background:none;border:0;color:#fff;font:inherit;font-size:clamp(11px,.9vw,13px);letter-spacing:.24em;text-transform:uppercase;opacity:.62;cursor:pointer;padding:8px 12px;text-shadow:0 1px 3px rgba(0,0,0,.8),0 0 16px rgba(0,0,0,.6)';
  b.addEventListener('pointerdown', (e) => e.stopPropagation());
  b.addEventListener('click', (e) => { e.stopPropagation(); startOver(); });
  $('title').appendChild(b);
}
function startOver() {
  if (S.state !== 'title') return;
  saveChapter(0); const a = $('again'); if (a) a.style.display = 'none';
  jumpTo(0);
}
const againOn = () => { const a = $('again'); return !!a && a.style.display !== 'none'; };
// the title's line for the chapter it stands on: begin, or continue at the saved one (and then 'start from the beginning' under it)
function titleGo(at) {
  if (at && LV === LEVELS) { $('go').textContent = `${TOUCH ? 'tap to continue' : 'press any key to continue'}  ·  ${LEVELS[at].num}  ${LEVELS[at].title}`; const a = $('again'); if (a) a.style.display = ''; else addAgain(); }
  else { $('go').textContent = TOUCH ? 'tap to begin' : 'press any key to begin'; const a = $('again'); if (a) a.style.display = 'none'; }
}
let hintT = 0, hintCtrl = false;
// C switches the camper and the dog between the painted 2D puppets and the 3D models (kept quiet: no on-screen mention)
let charsBusy = false;
async function setChars(on) {
  if (charsBusy) return; charsBusy = true;
  try {
    if (on && !World.C3D) {
      passingHint('loading 3D characters…', 60);
      const m = await import('./chars3d.js');
      if (await m.loadChars3D(gfx.r)) World.C3D = m;
      if (World.C3D && World.C3D.setOutfit) await World.C3D.setOutfit(Q.get('outfit') || (W && W.d.outfit));   // (X1) the chapter's outfit
    }
    World.use3D = !!on && !!World.C3D;
    try { localStorage.setItem('lrChars', World.use3D ? '3d' : '2d'); } catch (x) {}
    // while a chapter is loading, load() puts the new world in step once it is swapped in
    if (W && S.state !== 'loading' && W.is3D !== World.use3D) W.swapChars();
    passingHint(World.use3D ? '3D characters' : on ? '3D characters could not load' : 'painted characters', 3);
  } catch (err) { console.warn('3D characters unavailable', err); World.use3D = false; passingHint('3D characters could not load', 3); }
  charsBusy = false;
}
// hints: time-based, except the controls hint, which stays until the walker has gone about 10 m
function showHint(txt, dur, ctrl = false) {
  $('hint').textContent = txt; $('hint').style.opacity = 0.85; hintT = dur; hintCtrl = ctrl; hintTxt = txt; if (ctrl) S.walked = 0;
}
let hintTxt = '', hintBack = null;
// a brief hint over a lasting one (the C toggle): the lasting one comes back afterwards
function passingHint(txt, dur) {
  if (!hintBack && (hintCtrl || hintT > dur)) hintBack = { txt: hintTxt, ctrl: hintCtrl, t: hintT };
  $('hint').textContent = txt; $('hint').style.opacity = 0.85; hintT = dur; hintCtrl = false;
}
function say(txt, dur = 6.5) { const el = $('story'); el.textContent = txt; el.style.opacity = 1; S.storyT = Math.max(8, dur); S.storyX = S.px; audio.chime(); }
function card(def, art = false) {
  const c = $('card'); c.querySelector('.num').textContent = def.num; c.querySelector('.name').textContent = def.title; c.querySelector('.sub').textContent = def.sub;
  // ink that reads on whatever colour the screen has faded to: deep brown on a pale dawn fade, warm white on a dark one
  const f = gfx.post.uFadeC.value, lum = art ? 0 : f.x * 0.3 + f.y * 0.59 + f.z * 0.11, light = art ? CARDS[def.id][0] === 'brown' : def.cardInk ? def.cardInk === 'brown' : lum > 0.5;   // art: the ink painted for that card
  // def.cardInk 'white' or 'brown' overrides it for a chapter whose scene is darker or paler than its fade
  { const st = $('story'); st.style.transition = 'none'; st.style.opacity = 0; void st.offsetWidth; st.style.transition = ''; } S.storyT = 0;   // a caption never lingers over a chapter card, not even while fading
  c.style.color = light ? '#3a2a1a' : '#fff6e8';
  // (white ink over a pale fade, until the darker scene comes up under it, gets a deeper shadow: r8 adv13-6)
  const deep = !light && lum > 0.5;
  c.style.textShadow = light ? '0 0 22px rgba(255,240,215,.7), 0 1px 2px rgba(255,245,230,.6)' : deep ? '0 0 26px rgba(20,12,8,.8), 0 0 8px rgba(20,12,8,.55), 0 1px 3px rgba(0,0,0,.75)' : '0 0 24px rgba(0,0,0,.55), 0 1px 3px rgba(0,0,0,.6)';
  c.style.opacity = 1; S.cardT = 999;            // update() fades it when S.cardT runs out
}
function dots() { const el = $('dots'); while (el.children.length < LV.length) el.appendChild(document.createElement('i')); while (el.children.length > LV.length) el.removeChild(el.lastChild); [...el.children].forEach((d, i) => d.classList.toggle('on', i <= S.li)); }

// ------------------------------------------------------------------ camera framing
// visible half-width at the characters' depth (z = 0), for a camera distance multiplier
const halfW = (zoom) => CAMZ * zoom * Math.tan(gfx.cam.fov * Math.PI / 360) * gfx.cam.aspect;
// narrow (portrait) screens pull the camera back rather than crop: at least ~9 m across at z = 0
const narrowZoom = () => Math.max(1, 4.5 / halfW(1));
// how far ahead of the walker the camera may sit: never more than 0.45 of the half-width, so nobody leaves the frame
const clampLead = (lead, zoom) => { const m = 0.45 * halfW(zoom); return clamp(lead, -m, m); };
const c0 = () => (W && W.camper) || {};
function fireNear(x) { let best = null, bd = 6; for (const l of W.lights) { const d = Math.abs(l.x - x); if (d < bd && l.z < 0 && l.z > -2) { bd = d; best = l; } } return best; }

// the eight newest chapters are only names in the list until they are needed (levels.js): their code comes with the prefetch, or here
async function need(list, i) {
  const d = list[i]; if (!d || !d.lazy) return d;
  for (let k = 0; ; k++) {
    try { const full = await d.lazy(k); if (list[i] === d) { full.num = d.num; list[i] = full; } return list[i]; }
    catch (e) { if (k >= 6) throw e; await new Promise((r) => setTimeout(r, 300 * (k + 1))); }
  }
}
async function load(i, opts = {}) {
  S.state = 'loading'; if (opts.hard) waits.length = 0;
  // (lead r13, critA6) each chapter starts its shader clock at 0: sprite drift (p.x += drift * uTime) and every other
  // time-based motion used to carry the time of all earlier chapters, so a player arriving after 40 minutes found
  // drifting clouds and mists slid far out of place (direct chapter loads hid it)
  U.uTime.value = 0;
  const def = await need(LV, i);
  if (W) W.release();   // the chapter being left draws from the GPU until the swap; its canvases go before the new one is built
  // (X1) outfit 'xmas': the Christmas sweater and Moss's Santa hat; none: the usual look (?outfit=xmas forces it, for tests only)
  if (World.C3D && World.C3D.setOutfit) await World.C3D.setOutfit(Q.get('outfit') || def.outfit);
  const nw = new World(gfx, def);
  await def.build(nw);
  await gfx.shaders(nw);
  const old = W; W = nw; if (old && old !== nw) old.dispose();      // the world that is current now, not the one when the load began
  if (W.camper && W.is3D !== !!(World.use3D && World.C3D)) W.swapChars();
  S.li = i; if (LV === LEVELS) saveChapter(i); S.px = opts.x !== undefined ? opts.x : def.start; S.vel = 0; S.facing = 1; S.py = W.ground(S.px);
  S.busy = S.reachT = S.kneelT = S.lookT = S.dogPlayT = S.trail = S.pet = 0; S.busyX = 0; S.busyStart = S.petStart = S.lockLen = S.lockT = S.cancelT = 0; S.preT = 0; S.seatTo = undefined; S.seatT = 0; S.leaving = false; S.contHint = false; S.fireX = undefined; S.promptAgo = 9; S.reach = 0; S.dogShake = S.dogJump = false; S.moved = 0; S.walked = 0;
  S.lead = S.leadT = def.boat ? (def.boatLead !== undefined ? def.boatLead : 3.2) : 2.2;
  S.camX = S.px + clampLead(S.lead, narrowZoom()); S.camGY = W.ground(S.camX); S.storyI = 0; S.ending = 0; S.endT = 0; S.sitting = false; S.lantern = !!def.lantern && def.lantern <= 0; S.auto = 0; S.palP = undefined; S.zoom = 1; S.zoomT = undefined; S.liftT = undefined; S.push = 0; S.brace = false; S.camAdj = 0;
  while (S.storyI < def.story.length && def.story[S.storyI].x < S.px - 1) S.storyI++;
  Object.assign(S.dog, { x: S.px + 1.3, z: 0.5, tz: 0.5, facing: 1, speed: 0, mode: 'heel', timer: 3, sit: false, sniff: false, lie: false, alert: false, idle: 0 });
  DP.reset(S, def, W);
  CP.reset(S, def, W);
  if (def.flight) def.flight.reset(S, W);   // the flight chapter: the plane waits on the airstrip
  if (!S.xmasClose) audio.setBiome(def.audio); dots();   // (X1) S.xmasClose: the return to the title after chapter IV keeps the closing theme playing
  gfx.post.uFadeC.value.set(...hexv(def.fadeIn || '#0b0d12'));
}
const hexv = (c) => [parseInt(c.slice(1, 3), 16) / 255, parseInt(c.slice(3, 5), 16) / 255, parseInt(c.slice(5, 7), 16) / 255];

async function nextLevel() {
  S.state = 'out';
  const def = LV[S.li];
  gfx.post.uFadeC.value.set(...hexv(def.fade || '#0b0d12')); S.fadeTo = 1;
  if (S.li + 1 >= LV.length) { S.fadeRate = 0.42; if (LV === XMAS) xmasEnd(); return; }   // (X1) after the side adventure's last chapter: back to the title
  const ni = S.li + 1, t0 = S.t; let nd = LV[ni];
  // the next chapter's painting comes up over the scene (it was fetched while this chapter was played); without it, the old fade to colour
  const art = cardImg(ni), painted = !!(art && art.ok);
  S.fadeRate = painted ? 1.0 : 0.8;
  { const st = $('story'); if (parseFloat(st.style.opacity || '0') > 0) st.style.opacity = 0; S.storyT = -99; }   // a last line leaves with the scene, never alone on the hand-over
  // a lasting controls hint leaves with the scene too, never shown over the hand-over
  $('hint').style.opacity = 0; hintT = 0; hintCtrl = false; hintBack = null;
  if (painted) artIn(ni, 0.9);
  await wait(painted ? 350 : 1000);
  if (S.state !== 'out') return;
  card(nd, painted);
  // the heavy part starts: a painting goes on coming up smoothly over it (a CSS fade, off the main thread) while the scene under it
  // stops; without one, the scene has faded first
  if (!painted) await wait(350);
  const tc = S.t;
  if (!painted && art) art.p.then(() => { if (S.state === 'loading' && S.li !== ni && art.ok) { artIn(ni, 0.8); card(nd, true); } });   // a late painting still comes up over the load
  // (lead r13, critS2-14) the old scene is swapped out only under a fully opaque painting: a quick load used to cut it away
  // while the painting was still a third see-through (capped wait)
  if (painted) { for (let k = 0; k < 50 && parseFloat(getComputedStyle(artEl).opacity || '1') < 0.98; k++) await wait(30); }
  if (S.state !== 'out') return;
  await load(ni); nd = LV[ni];
  // the card stays long enough to be read, and a few frames of the new chapter are drawn (textures sent to the GPU) under the cover first
  await wait(Math.max(180, (2.2 - (S.t - tc)) * 1000));
  handoverIn(def.fade, nd);
  console.info(`hand-over ${def.id} -> ${nd.id}: ${(S.t - t0).toFixed(1)} s game time`);
}
// the new chapter comes up: from under its painting (a dissolve, walking works at once), or from the fade colour
function handoverIn(fade, nd) {
  S.state = 'play';
  if (artUp) { S.fade = S.fadeTo = 0; S.cardT = 0.35; if (FIXED) artOut(1.4); else { artHold = 3; artHoldT = performance.now(); } }   // (real time: the painting starts to dissolve only once the new chapter draws smoothly, see loop)
  else { gfx.post.uFadeC.value.set(...hexv(fade || '#0b0d12')); S.fadeTo = 0; S.fadeRate = 0.7; S.cardT = 1.8; }
  // the controls hint waits until the chapter card has faded, never over the hand-over
  if (nd.boat || nd.dogPlay || nd.cart || nd.flight || nd.rideHint) { const li = S.li; wait(2600).then(() => { if (S.li === li && S.state === 'play') showHint(controlsHint(), 0, true); }); }
}
// ------------------------------------------------------------------ chapter cards: a painting per chapter (art/cards/<id>.jpg)
// [ink for the lettering over it, where its subject sits across the picture (0..1: a portrait screen crops around it)]
const CARDS = { forest: ['brown', 0.55], meadow: ['brown', 0.47], balloon: ['brown', 0.77], lake: ['white', 0.5], cove: ['white', 0.36], storm: ['white', 0.53],
  train: ['brown', 0.7], fiesta: ['white', 0.5], canyon: ['white', 0.46], moss: ['white', 0.5], mine: ['white', 0.3], thaw: ['brown', 0.5], aurora: ['white', 0.53], flight: ['brown', 0.6] };
CARDS.venice = ['brown', 0.45];
CARDS.autumn = ['brown', 0.45];
CARDS.kyoto = ['white', 0.48];
CARDS.dunes = ['white', 0.35];
CARDS.monarch = ['brown', 0.5];
CARDS.market = ['white', 0.42];
CARDS.karst = ['brown', 0.45];
CARDS.lavender = ['brown', 0.36];
CARDS.clock = ['white', 0.6];
CARDS.clouds = ['brown', 0.36];
CARDS.rio = ['white', 0.55];
CARDS.china = ['brown', 0.3];
CARDS.machu = ['brown', 0.4];
CARDS.india = ['brown', 0.55];
CARDS.egypt = ['brown', 0.4];
CARDS.santorini = ['brown', 0.3];
CARDS.safari = ['brown', 0.26];
CARDS.lanterns = ['white', 0.3];
CARDS.xreindeer = ['brown', 0.3];   // (X1c) portrait shows the camper and Moss in the pulk (x1c3: 0.27 -> 0.3 for the re-composed card)
CARDS.xpalace = ['white', 0.5];
CARDS.xworkshop = ['white', 0.5];
CARDS.xsleigh = ['white', 0.5];
CARDS.xworld = ['white', 0.775];   // (X1c) portrait shows the pair (card IV repainted in round 3)
const cardImgs = {};   // id -> {im, ok, p}: decoded once, kept, so showing it is instant
function cardImg(i) {
  const d = LV[i]; if (!d || !CARDS[d.id]) return null;
  let c = cardImgs[d.id];
  if (!c) { const im = new Image(); im.decoding = 'async'; im.alt = ''; c = cardImgs[d.id] = { im, ok: false }; im.src = 'art/cards/' + d.id + '.jpg'; c.p = im.decode().then(() => { c.ok = true; }, () => {}); }
  return c;
}
let artUp = false;
const artEl = $('cardart');
function artFit() { const im = artEl.firstChild; if (!im || !artEl.dataset.fx) return; const k = Math.min(1, (innerWidth / innerHeight) / (16 / 9)), fx = +artEl.dataset.fx; im.style.objectPosition = `${k >= 0.999 ? 50 : clamp((fx - k / 2) / (1 - k), 0, 1) * 100}% 50%`; }
addEventListener('resize', artFit);
// sec: how long it takes to come up; o.title: behind the game's title (no veil for card lettering)
function artIn(i, sec, o = {}) {
  const c = cardImg(i); if (!c) return false;
  const id = LV[i].id;
  if (artEl.firstChild !== c.im) artEl.replaceChildren(c.im);
  artEl.dataset.fx = CARDS[id][1]; artFit();
  artEl.className = o.title ? 'title' : CARDS[id][0] === 'brown' ? 'light' : 'dark';
  artFade = null;
  artEl.style.transition = `opacity ${sec}s ease`; artEl.style.opacity = 1; artUp = true;
  return true;
}
let artFade = null;   // the painting going: {k: 1..0, sec}. Stepped by the frames drawn, so a stall pauses the dissolve instead of skipping it
// (lead r13, critM2-13) real time when a dissolving painting reads under ~0.3: until then walking waits, so the painted
// camper and Moss never ghost over the live ones
let artGoneAt = 0;
function artHasten() {
  const now = performance.now(); artGoneAt = Math.min(artGoneAt, now + 260);
  if (artFade && artFade.sec > 0.4) artFade.sec = 0.4;
  if (FIXED && parseFloat(artEl.style.opacity || '0') === 0) { const o = parseFloat(getComputedStyle(artEl).opacity || '0'); artEl.style.transition = 'none'; artEl.style.opacity = o; void artEl.offsetWidth; artEl.style.transition = 'opacity 0.4s ease'; artEl.style.opacity = 0; }
}
function artOut(sec) {
  artUp = false; artGoneAt = performance.now() + sec * 620;
  if (FIXED) { artEl.style.transition = `opacity ${sec}s ease`; artEl.style.opacity = 0; return; }
  const o = parseFloat(getComputedStyle(artEl).opacity || '1');
  artEl.style.transition = 'none'; artEl.style.opacity = o; artFade = { k: 1, sec, o };
}
function artStep(dt) {
  if (!artFade) return;
  artFade.k = Math.max(0, artFade.k - Math.min(dt, 0.034) / artFade.sec);
  const k = artFade.k; artEl.style.opacity = artFade.o * k * k * (3 - 2 * k);
  if (k <= 0) artFade = null;
}
// ------------------------------------------------------------------ the next chapter's paintings, fetched and decoded in the background
// while this one is played (one at a time, at low priority), so its load finds them in the browser's memory: only its own
// assembly is left for the hand-over
const pre = { i: -1, keep: [], tok: null };
async function prefetch(i) {
  if (i < 0 || i >= LV.length || pre.i === i) return;
  const tok = {}; pre.i = i; pre.tok = tok; pre.keep = []; pre.done = false;
  const c = cardImg(i); if (c) await c.p;    // its card first: small, and the hand-over needs it
  need(LV, i).catch(() => {});   // (a chapter whose code is still to come)
  const ch = LV[i].id; let man;
  try { const r = await fetch(`art/${ch}/manifest.json`, { cache: 'no-cache' }); if (!r.ok) return; man = await r.json(); } catch (e) { return; }
  const dir = `art/${ch}/`;
  const urls = [...Object.keys(man.sprites || {}).map((n) => dir + n + '.webp'), ...Object.values(man.tex || {}).map((f) => dir + f), ...Object.keys(man.back || {}).map((n) => dir + n + '.jpg')];
  const one = async (u) => { const im = new Image(); im.decoding = 'async'; try { im.fetchPriority = 'low'; } catch (e) {} im.src = u; try { await im.decode(); } catch (e) {} if (pre.tok === tok) pre.keep.push(im); };
  // phones and tablets: into the browser's cache only, not decoded and held beside the chapter being played (TES-4534)
  const fetchOnly = async (u) => { try { const r = await fetch(u, { priority: 'low' }); await r.blob(); } catch (e) {} if (pre.tok === tok) pre.keep.push(u); };
  for (let k = 0; k < urls.length && pre.tok === tok; k++) {
    await (LOWMEM ? fetchOnly : one)(urls[k]);
    await new Promise((r) => (window.requestIdleCallback ? requestIdleCallback(r, { timeout: 150 }) : setTimeout(r, 16)));   // one at a time, and the frame comes first
  }
  if (pre.tok === tok) pre.done = true;
}
// waits in game time so manual ticking (tests) also advances it
const waits = [];
function wait(ms) { return new Promise((r) => waits.push({ t: ms / 1000, r })); }

let restarting = false;
async function restart() {
  if (restarting || S.state !== 'end') return;
  restarting = true; S.state = 'restarting'; LV = LEVELS;
  $('end').style.opacity = 0; S.fadeTo = 1; S.fadeRate = 0.6;
  const fc = gfx.post.uFadeC.value.clone();   // the restart fades back in from the colour it went out on (no brown-to-black pop), and
  const art = cardImg(0);
  await wait(1800);
  const painted = !!(art && art.ok) && artIn(0, 0.8);
  if (painted) { await wait(500); for (let k = 0; k < 30 && parseFloat(getComputedStyle($('end')).opacity) > 0.04; k++) await wait(100); card(LEVELS[0], true); }   // the end card's lettering is gone before the first card's comes
  const tc = S.t;
  await load(0); gfx.post.uFadeC.value.copy(fc);   // the end card is fully gone before the first card comes (r4 adv3-18, adv2-24)
  for (let k = 0; k < 30 && parseFloat(getComputedStyle($('end')).opacity) > 0.02; k++) await wait(100);
  if (painted) { await wait(Math.max(180, (2.1 - (S.t - tc)) * 1000)); S.state = 'play'; S.fade = S.fadeTo = 0; artOut(1.4); S.cardT = 0.35; showHint(controlsHint(), 0, true); }
  else { card(LEVELS[0]); S.state = 'play'; S.fadeTo = 0; S.cardT = 3.6; showHint(controlsHint(), 0, true); }
  // the progress dots come back with the first chapter, as from the title (r8 adv13-5)
  dots(); $('dots').style.opacity = 0.8;
  restarting = false;
}

// ------------------------------------------------------------------ dog brain
const LEASH = new Set(['fiesta', 'venice']);
function dogAI(dt) {
  const d = S.dog, def = W.d, R = Math.random, dm = W.dog;
  d.bark = false;
  if (def.boat) {
    const pitch = W.camper.boatPitch || 0;
    const bi = W.boatImg || {}; d.x = S.px + (bi.dogX !== undefined ? bi.dogX : 1.3); d.y = (bi.full ? (bi.dogY !== undefined ? bi.dogY : 0.07) : 0.34) + S.py + 1.3 * pitch; d.z = W.boatImg && W.boatImg.full ? -0.01 : 0; d.facing = 1; d.speed=(window.__nexoraSpeedMul?__nexoraSpeedMul(d.animSpeed = 0):(d.animSpeed = 0)); d.sit = true; d.lie = false; d.sniff = false; d.wag = 0.25 + (S.vel > 1 ? 0.2 : 0);
    d.alert = S.dogAlert > 0; d.pant = S.vel > 2;
    if (S.dogBark) { d.bark = true; audio.bark(); S.dogBark = false; }
    return;
  }
  // a chapter can take Moss over for a scripted moment (W.dogCtl(S, d, dt) returns true while it drives him)
  // ... but never holds him while the walker leaves: past 6 m and still going away from him, he lets the moment be and follows as usual,
  // until they are back near that place or a new touch begins (open walking chapters only)
  if (LEASH.has(def.id) && W.dogCtl) {
    const gap = S.px - d.x;
    if (!d.leash) {
      const away = Math.abs(S.vel) > 0.4 && Math.sign(S.vel) === Math.sign(gap);
      d.leashT = d.ctl && !(S.busy > 0) && (Math.abs(gap) > 8 || (away && Math.abs(gap) > 5)) ? (d.leashT || 0) + dt : 0;
      if (d.leashT > 0.35) { d.leash = true; d.leashX = d.x; d.mode = 'heel'; d.timer = 4; }
    } else if (Math.abs(S.px - d.leashX) < 4.5 || S.busy > 0 || S.pet > 0) { d.leash = false; d.leashT = 0; }
  } else d.leash = false;
  d.ctl = !!(W.dogCtl && !d.leash && W.dogCtl(S, d, dt));
  if (d.ctl) { if (S.dogBark) { d.bark = true; audio.bark(); S.dogBark = false; } return; }
  const moving = Math.abs(S.vel) > 0.4;
  d.timer -= dt;
  if (S.sitting || S.seatTo !== undefined) { d.mode = 'rest'; }
  else if (S.pet > 0) { d.mode = 'pet'; }
  else if (d.mode === 'rest' || d.mode === 'pet') { d.mode = 'heel'; d.timer = 2; }
  // never left behind: a spot to sniff or run to is dropped once the walker has gone on past it (or away from it), and he comes back to heel
  if (d.mode === 'sniff' && (Math.abs(S.px - d.spot) > 8.5 || ((S.px - d.spot) * S.facing > 2.2 && moving))) { d.mode = 'heel'; d.timer = 2.5; }
  if (d.mode === 'zoom' && (S.px - d.x) * S.facing > 3 && moving) { d.mode = 'heel'; d.timer = 2.5; }
  if (d.timer <= 0 && d.mode !== 'rest' && d.mode !== 'pet') {
    const r = R();
    if (!moving) { d.mode = 'heel'; d.timer = 2 + R() * 2; }
    else if (r < 0.34) { d.mode = 'lead'; d.timer = 3 + R() * 3; d.off = 2.6 + R() * 1.8; }
    else if (r < 0.6) { d.mode = 'heel'; d.timer = 2.5 + R() * 3; }
    else if (r < 0.86) { d.mode = 'sniff'; d.timer = 7; d.spot = S.px + S.facing * (4 + R() * 3.5); d.sn = 0; }
    else { d.mode = 'zoom'; d.timer = 3.2; d.spot = S.px + S.facing * (7 + R() * 3); if (R() < 0.6) { d.bark = true; audio.bark(); } }
    d.tz = (R() < 0.5 ? -1 : 1) * (0.35 + R() * 0.3);
  }
  let tx = S.px + S.facing * 1.0, sniff = false;
  if (d.mode === 'lead') tx = S.px + S.facing * d.off;
  else if (d.mode === 'sniff') {
    tx = d.spot;
    if (Math.abs(d.x - d.spot) < 0.25) { d.sn += dt; sniff = d.sn < 2.2; if (Math.abs(S.px - d.x) < 1.4 || d.sn > 4.5) d.timer = 0; }
  } else if (d.mode === 'zoom') { tx = d.timer > 1.5 ? d.spot : S.px + S.facing * 0.9; }
  else if (d.mode === 'rest') tx = S.px + (S.pet > 0 ? 0.72 : def.restGap || 0.66) * (S.fireX !== undefined && S.fireX < S.px ? 1 : -1);   // on the walker's far side from the fire, facing it past him (between them he lay half in the fire ring)
  else if (d.mode === 'pet') tx = S.px + S.facing * 0.82;
  if (S.busy > 0 && d.mode !== 'rest' && d.mode !== 'pet') tx = S.busyX + (d.x > S.busyX ? 1.5 : -1.5);   // the walker is busy with something on the roadside: Moss keeps to his side of it, out of the way
  tx = clamp(tx, 2, W.len - 1.5);
  const dx = tx - d.x, ad = Math.abs(dx);
  let sp = 0;
  if (ad > 0.12) sp = d.mode === 'zoom' ? 6 : ad > 3.6 ? 5.4 + clamp((ad - 4.5) * 0.8, 0, 2.2) : Math.min(3.1, 0.9 + ad * 1.7);
  // the walker coming up from behind: rather than turning round for a few centimetres, slow and let them come alongside
  const hold = moving && Math.sign(dx) !== S.facing && ad < 1.2 && d.facing === S.facing;
  if (hold) sp = Math.max(0, Math.abs(S.vel) - 0.6);
  else if (d.mode === 'heel' && moving && ad < 0.6) sp = Math.abs(S.vel) * (1 + 0.3 * clamp(dx * S.facing, -0.6, 0.6));   // settle about 1 m ahead
  else sp = Math.min(sp, Math.sqrt(2 * 2.5 * Math.max(0, ad - 0.05)));     // brake into the stop instead of trotting on the spot
  d.speed=(window.__nexoraSpeedMul?__nexoraSpeedMul(lerp(d.speed, sp, ease(dt, 7))):(lerp(d.speed, sp, ease(dt, 7))));
  // moving: always face the way it goes (never slide backwards); while a turn is under way the body holds its place
  const turnK = dm && dm.turning ? (dm.turnPend ? 0 : 0.3 + 0.7 * sstep(0.35, 1, dm.turnU)) : 1;
  const mdir = hold ? S.facing : Math.sign(dx);
  if (d.speed > 0.1 && !hold) { const dir = ad > 0.02 ? mdir : (moving ? S.facing : d.facing); if (dir) d.facing = dir; }
  if (d.speed > 0.05 && ad > 0.02) d.x += mdir * Math.min(hold ? 9 : ad, d.speed * dt * turnK);
  d.animSpeed=(window.__nexoraSpeedMul?__nexoraSpeedMul(d.speed * turnK):(d.speed * turnK));
  d.z = lerp(d.z, S.pet > 0 && d.mode === 'pet' ? -0.3 : d.mode === 'pet' || d.mode === 'rest' ? 0.45 : d.tz, ease(dt, 2));   // being petted: just behind the walker, so the hand lies over his face
  d.y = W.ground(d.x);
  const still = d.speed < 0.25;
  d.idle = still ? d.idle + dt : 0;
  // stopped with the walker behind: look back over the shoulder; turn the body round only after a long wait (or to be petted)
  d.lookBack = false;
  if (still && !sniff && d.mode !== 'rest' && Math.abs(S.px - d.x) > 0.3) {
    const toward = Math.sign(S.px - d.x);
    if (toward !== d.facing) { if (d.mode === 'pet' || d.idle > 6) d.facing = toward; else d.lookBack = true; }
  }
  if (d.mode === 'rest' && still) d.facing = Math.sign(S.px - d.x) || -1;
  d.sniff = sniff;
  d.sit = still && !sniff && (d.mode === 'pet' || (d.mode === 'rest' && S.pet > 0) || (d.idle > 2.6 && !moving));
  d.lie = d.mode === 'rest' && still && S.sitting && S.seatT > 1.5 && S.pet <= 0;
  d.wag = d.mode === 'pet' || (d.mode === 'rest' && S.pet > 0) ? 1 : still ? (Math.abs(S.px - d.x) < 2.2 ? 0.7 : 0.35) : 0.25;
  d.alert = S.dogAlert > 0 || (d.mode === 'lead' && still);
  d.pant = d.mode === 'zoom' || d.speed > 4;
  // a turn waits for the dog to stand: stand, turn, then sit or lie again
  if (dm && dm.turnPend) { d.sit = false; d.lie = false; }
  if (S.dogBark) { d.bark = true; audio.bark(); S.dogBark = false; }
}

// ------------------------------------------------------------------ long touches, pets and seats can be cut short
// A touch (life.js touch(): reach, kneel) of 1.2 s or more, a pet, or the walk to a seat by the fire: a fresh press of → / ←
// (or Esc) eases out of it at once; the thing touched carries on by itself. Short touches and the chapters' own scripted holds
// (which set S.busy again every frame, in small amounts) are left alone.
function canCancel() {
  if (S.state !== 'play' || S.leaving) return false;
  return (S.busy > 0.05 && S.lockLen >= 1.2) || S.pet > 0.25 || seatWalk();
}
// the last steps to a seat by a campfire on the way (not past the chapter's end, where the seat is the only way on)
function seatWalk() { return S.seatTo !== undefined && !S.sitting && !!W && W.d.endKind === 'fire' && S.px < W.d.end - 0.05;
}
function cancelLock() {
  if (S.seatTo !== undefined && !S.sitting) { S.seatTo = undefined; S.ending = 0; S.endT = 0; S.fireX = undefined; S.idle = -1.5; }   // not sitting down after all (and not straight back to it)
  S.busy = 0; S.reachT = 0; S.kneelT = 0; S.lookT = Math.min(S.lookT || 0, 0.25); S.pet = 0; S.lockLen = 0; S.cancelT = 3;
  S.dog.timer = Math.min(S.dog.timer, 0.4);
}
// at the end of a frame: a lock set during it (by a touch, a pet, a chapter's timer)? how long it was set for, and whether a
// direction was already held when it began (that press does not cancel it)
function lockSet(dt, inp) {
  const dir = inp.r || inp.l;
  if (S.seatTo !== undefined && !S.sitting && S.seatLock !== S.seatTo) { S.seatLock = S.seatTo; S.lockT = 0; S.lockFree = !dir; }
  if (S.seatTo === undefined) S.seatLock = undefined;
  if (!(S.busy > (S.busyStart || 0) - dt + 0.05 || S.pet > (S.petStart || 0) - dt + 0.05)) return;
  // just after a cancel, a lock a chapter sets on a timer (a pat after a touch) is dropped while the walker is walking on
  if (S.cancelT > 0 && dir && S.t - (S.actT || -9) > 0.3) { S.busy = 0; S.reachT = 0; S.kneelT = 0; S.pet = 0; }
  else { S.lockLen = Math.max(S.busy, S.pet); S.lockT = 0; S.lockFree = !dir; }
}
function locks(dt, inp, def) {
  const dir = inp.r || inp.l;
  S.lockT = (S.lockT || 0) + dt; S.cancelT = Math.max(0, (S.cancelT || 0) - dt);
  if (!dir) S.lockFree = true;
  if (S.lockFree && dir && S.lockT > 0.25 && canCancel()) {
    // on the way to the seat, → means keep going (on to the next chapter) and ← means not stopping here after all
    if (seatWalk() && inp.r && !inp.l && !(S.busy > 0.05 && S.lockLen >= 1.2) && !(S.pet > 0.25)) { S.leaving = true; $('hint').style.opacity = 0; hintT = 0; nextLevel(); }
    else cancelLock();
  }
  // in the canoe, trailing a hand in the water: paddling again (a new press) takes it out
  if (def.boat && S.reachT > 0.3 && S.trail > 0 && inp.r && S.boatFree) { S.reachT = 0; S.trail = 0; }
  S.boatFree = !inp.r || (S.boatFree && !(S.reachT > 0));
  S.busyStart = S.busy; S.petStart = S.pet;
}
// ------------------------------------------------------------------ update
function update(dt) {
  S.t += dt; U.uTime.value += dt;
  for (let i = waits.length - 1; i >= 0; i--) { waits[i].t -= dt; if (waits[i].t <= 0) { const w = waits.splice(i, 1)[0]; w.r(); } }
  if (!W) return;
  HUD.update(S, W, LV === XMAS || XMAS.includes(W.d) ? 'x:' + W.d.id : S.li, dt);   // (X1) in the side adventure the HUD is keyed by the world actually loaded (the list switches a few frames before the world does)
  if (W.ctlHint) { W.ctlHint = false; showHint(controlsHint(), 0, true); }   // a chapter whose controls change midway (boarding a boat) asks for the hint again
  const def = W.d, inp = S.input;
  if (ptrDown && !ptr && (ptrDown.moved || performance.now() - ptrDown.t > 180)) ptr = ptrDown.dir;   // held (or dragged), not tapped: walk
  inp.r = keys.ArrowRight || keys.KeyD || ptr > 0; inp.l = keys.ArrowLeft || keys.KeyA || ptr < 0; inp.run = keys.ShiftLeft || keys.ShiftRight;
  // (lead r13) a chapter painting still over the scene: a step hastens its dissolve, and walking starts once it has cleared
  if (S.state === 'play' && (inp.r || inp.l) && (artUp || performance.now() < artGoneAt)) { if (!artUp) artHasten(); inp.r = inp.l = false; }
  if (def.dogPlay) { inp.down = keys.ArrowDown || keys.KeyS || !!(ptrDown && ptrDown.y > innerHeight * 0.74); inp.jumpHeld = keys.ArrowUp || keys.KeyW || keys.Space; }   // Moss: hold low to sniff
  // once this chapter has been running smoothly for a few seconds, the next one's paintings are fetched and decoded behind it
  if ((S.state === 'play' || S.state === 'title') && S.fade < 0.05) { S.preT = (S.preT || 0) + dt; if (S.preT > 3 && pre.i !== S.li + 1 && S.li + 1 < LV.length) prefetch(S.li + 1); }
  locks(dt, inp, def);
  let want = 0;
  const playing = S.state === 'play' && !S.ending;
  if (def.flight) { flightFrame(dt, def, inp, playing); return; }   // the flight chapter flies the plane instead of walking
  if (playing) { want = (inp.r ? 1 : 0) - (inp.l ? 1 : 0); if (S.pet > 0 || S.busy > 0) want = 0; }
  if (W.routeWant && playing) want = W.routeWant(S, want, inp, keys);   // a chapter whose path doubles back (stairs): the keys mean along the path, not left/right
  if (S.auto) want = S.auto;
  const lo = def.min || 3, hi = def.len - 2;
  if (def.dogPlay) DP.move(S, W, dt, want, inp);   // playing as Moss: his own speeds, and ledges too tall to step up stop him
  else if (def.cart) { inp.down = keys.ArrowDown || keys.KeyS; CP.move(S, W, dt, want, inp); }   // the mine cart: gravity, momentum, pump and brake
  else if (W.drive && W.drive(S, W, dt, want, inp)) { S.riding = true; }   // a chapter's own vehicle on land (lavender: the bicycle) sets S.vel while it returns true
  else if (def.boat && def.boatDrive) def.boatDrive(S, W, dt, want);   // a boat the chapter drives itself (the gondola: its oarsman's strokes)
  else if (def.boat) {
    // the canoe surges on each pull of the paddle (about +-20 % of its speed) and glides between pulls; let go at speed and
    // the paddle is held in the water as a brace, which slows it over a couple of metres
    const c = W.camper, pf = c.pullFrac || 0.5, p = frac(c.padPh || 0), stroking = want > 0 && !(S.reachT > 0);
    if (stroking && p < pf) {
      const rate = c.padRate || 0.62, I = 0.3 * PADDLE / rate + 1.5 * Math.max(0, 1 - S.vel / PADDLE), Tp = pf / rate;
      S.vel += I * (Math.PI / (2 * Tp)) * Math.sin(Math.PI * p / pf) * dt;
    }
    if (want < 0) S.vel = lerp(S.vel, -1.2, ease(dt, 0.9));
    S.brace = !stroking && S.vel > 1.5 ? true : !stroking && S.brace && S.vel > 0.6;
    S.vel -= S.vel * (stroking ? 0.3 : 1.2) * dt;
    if (W.acts.cur && S.vel > 1.6) S.vel = lerp(S.vel, 1.6, ease(dt, 2));   // something to touch in reach: ease down so it can be reached
  } else if (S.seatTo !== undefined && !S.sitting) {
    // the last steps to the seat by the fire, slowing in
    const dd = S.seatTo - S.px, ad = Math.abs(dd), v = Math.sign(dd) * Math.min(WALK, Math.sqrt(2 * 1.5 * ad));
    S.vel = Math.abs(v) < Math.abs(S.vel) ? v : lerp(S.vel, v, ease(dt, 7));      // brakes on the curve, never creeps past
    if (ad > 0.15) S.facing = Math.sign(dd);
  } else {
    const top = (inp.run ? RUN : WALK) * (W.speedK ? W.speedK(S) : 1) * (1 - 0.8 * clamp(((W.camper && W.camper.kneel) || 0) + ((W.camper && W.camper.sit) || 0), 0, 1)), acc = want ? 7 : 3.8;   // speedK: a chapter's own pace (stairs, a headwind); getting up from a kneel or a seat, the first steps wait for the legs
    S.vel = lerp(S.vel, want * top, ease(dt, acc));
  }
  // (lead 2026-11-29) a vehicle's first push from rest is smaller than this cutoff at 60/120 fps (egypt felucca stalled), so the
  // cutoff only stops a vehicle the player is not driving forward
  if (Math.abs(S.vel) < 0.02 && !(want > 0 && (def.boat || def.cart || S.riding))) S.vel = 0;
  if (want && !def.boat) S.facing = want;
  if (def.boat || def.cart) S.facing = 1;
  if (W.drive && S.riding) { S.facing = 1; S.riding = false; }   // (a ridden vehicle never turns round)
  let nx = clamp(S.px + S.vel * dt, lo, hi);
  if (W.bar) nx = W.bar(S, nx);   // a chapter's own obstacle (thin ice, a frozen wall): returns where the walker may go
  if (S.seatTo !== undefined && !S.sitting && (S.seatTo - S.px) * (S.seatTo - nx) <= 0) { nx = S.seatTo; S.vel = 0; }   // the seat is never overshot
  if (nx !== S.px + S.vel * dt) S.vel = 0;                                  // at the edge of the chapter: stop, don't walk on the spot
  S.walked += Math.abs(nx - S.px); S.px = nx;
  S.py = def.dogPlay ? DP.fall(S, W, dt, inp) : def.cart ? CP.fall(S, W, dt, inp) : def.boat ? (def.boatY ? def.boatY(S.px, S.t) : Math.sin(S.t * 1.1) * 0.025) : W.ground(S.px);
  if (Math.abs(S.vel) > 0.3) { S.moved += dt; S.idle = 0; } else S.idle += dt;
  if (hintCtrl) { if (S.walked > 10 || S.ending) { $('hint').style.opacity = 0; hintCtrl = false; } }
  else if (hintT > 0) { hintT -= dt; if (hintT <= 0) { const b = hintBack; hintBack = null;
    if (b && (b.ctrl ? !S.ending && S.walked < 10 : b.t > 3)) { const w = S.walked; showHint(b.txt, Math.max(0, b.t - 3), b.ctrl); S.walked = w; } else $('hint').style.opacity = 0; } }
  // interact: whatever along the road is within reach, else pet the dog (also from the seat by a fire)
  const clear = S.fade < 0.05;
  W.acts.update(S, dt, playing && S.pet <= 0 && clear);
  S.promptAgo = W.acts.cur ? 0 : (S.promptAgo || 0) + dt;
  if (inp.act) {
    inp.act = false; S.actT = S.t;
    if (S.state !== 'play' || S.leaving) { /* fading, loading, restarting: the press is dropped */ }
    else if (S.busy > 0) { /* kneeling at something: nothing else until it is done */ }
    else if (playing && S.pet <= 0 && W.acts.act(S)) { /* the thing itself answers */ }
    else if (def.dogPlay) { if (playing) inp.jump = true; }                 // Moss: nothing to nose at, so the press is a jump
    else if (def.cart) { if (playing) CP.act(S, W); }                       // in the mine cart: Moss barks and the tunnel answers
    else if (S.promptAgo < 0.6) { /* a prompt was just showing: the press was meant for it */ }
    else if (playing && !def.boat && S.pet <= 0 && Math.abs(S.vel) < 0.5) { S.pet = 2.6; S.dogJump = true; audio.pant(); }
    else if (S.sitting && !def.boat && S.pet <= 0) { S.pet = 3.2; audio.pant(); }
    else if (playing && def.boat) { S.dogBark = true; S.trail = 1.8; S.reachT = 1.6; }
  }
  prompt(playing && clear ? W.acts.cur : null, gfx, W.ground, def.dogPlay ? 1.15 : undefined);
  // short-lived cues the chapters set for the puppets: a reach, a kneel, a glance, the dog's shake / jump / play bow
  for (const k of ['busy', 'reachT', 'kneelT', 'lookT', 'dogPlayT', 'trail']) if (S[k] > 0) S[k] = Math.max(0, S[k] - dt);
  S.reach = lerp(S.reach || 0, S.reachT > 0 ? 1 : 0, ease(dt, S.reachT > 0 ? 9 : 5));
  if (S.pet > 0) { S.pet -= dt; if (!S.sitting && S.pet > 2.3) { if (S.dog.x < S.px && S.facing > 0) S.facing = -1; else if (S.dog.x > S.px && S.facing < 0) S.facing = 1; } }
  // story beats
  if (S.storyT > -30) { S.storyT -= dt; if (S.storyT <= 0 && (Math.abs(S.px - (S.storyX || 0)) > 4 || S.storyT < -18 || S.state !== 'play')) { $('story').style.opacity = 0; S.storyT = -99; } }
  if (S.cardT > 0) { S.cardT -= dt; if (S.cardT <= 0) $('card').style.opacity = 0; }
  if (playing && !(S.cardT > 0) && S.storyI < def.story.length && S.px >= def.story[S.storyI].x && parseFloat(getComputedStyle($('card')).opacity) < 0.04) { say(def.story[S.storyI].text, def.story[S.storyI].dur); S.storyI++; }
  if (def.lantern && S.px > def.lantern) S.lantern = true;
  // end of the level
  const nearFire = def.endKind !== 'walk' && def.end - S.px < 4 && S.idle > 1.2 && S.pet <= 0 && !(S.busy > 0) && want === 0;
  if (S.state === 'play' && !S.ending && (S.px >= def.end || nearFire)) {
    S.ending = 1; S.endT = 0;
    if (def.endKind === 'walk') { S.auto = 1; nextLevel(); }
    else { const f = fireNear(S.px); S.fireX = f ? f.x : (def.fireAt !== undefined ? def.fireAt : S.px + 1.6); S.seatTo = S.fireX - 1.05 * (S.fireX >= S.px ? 1 : -1); S.auto = 0; }
  }
  if (S.ending) S.endT += dt;
  if (S.seatTo !== undefined && !S.sitting) {
    // walk the last steps to the seat (slowing in), then sit once the stride has settled
    const ad = Math.abs(S.seatTo - S.px);
    if (ad < 0.06 && Math.abs(S.vel) < 0.3 && !(c0().amp > 0.25)) {
      S.sitting = true; S.seatT = 0; S.vel = 0; S.rFresh = false; audio.campRest();
      if (def.endKind === 'summit' && LV[S.li + 1]) summitOn();   // the summit leads on to the next chapter
      else if (def.endKind !== 'fire') { if (LV === XMAS) xmasRest(); else finale(); }   // (X1) a side-adventure chapter that ends seated hands on instead of ending the game
    }
  }
  if (S.sitting) {
    S.seatT += dt; S.facing = S.fireX !== undefined ? (S.fireX >= S.px ? 1 : -1) : S.facing;
    if (def.endKind === 'summit' && !S.leaving && LV[S.li + 1]) {
      if (!inp.r) S.rFresh = true;
      if (S.seatT > 2.5 && inp.r && S.rFresh) { S.leaving = true; $('story').style.opacity = 0; S.storyT = -99; $('hint').style.opacity = 0; hintT = 0; nextLevel(); }   // the dawn can be skipped: on to the airstrip
    }
    if (def.endKind === 'fire' && !S.leaving) {
      // at a campfire on the way: rest as long as wanted, carry on with a step right (or after a while on its own)
      if (S.seatT > 4 && !S.contHint) { S.contHint = true; showHint(TOUCH ? 'hold right when you’re ready' : '→  when you’re ready', 60); }
      if (!inp.r) S.rFresh = true;                           // only a new press counts, not the one held on the way in
      // a held → also counts once the hint has been up a while
      if ((S.seatT > 0.6 && inp.r && (S.rFresh || (S.contHint && S.seatT > 6.5))) || S.seatT > 16) { S.leaving = true; $('hint').style.opacity = 0; hintT = 0; nextLevel(); }
    }
  }
  S.dogAlert = Math.max(0, (S.dogAlert || 0) - dt);
  if (def.dogPlay) DP.dog(S, W, dt); else if (def.cart) CP.dog(S, W, dt); else dogAI(dt);
  // puppets (the 2D ones ignore the inputs they do not know)
  const c = W.camper, d = W.dog;
  const lookOn = S.lookT > 0 && !S.sitting;
  const dogLook = lookOn ? S.lookX - S.dog.x : S.dog.lookBack ? S.px - S.dog.x : undefined;
  const petting = S.pet > 0 && !def.boat && (S.sitting || Math.abs(S.dog.x - S.px) < 1.2);
  let pet;
  if (petting && d.petPts) { const P = d.petPts, f = S.dog.facing; pet = { neck: [S.dog.x + P.neck[0] * f - S.px, S.dog.y + P.neck[1] - S.py], back: [S.dog.x + P.back[0] * f - S.px, S.dog.y + P.back[1] - S.py] };
    if (d.mouth) { const m = d.mouth, k = 0.3; pet.face = [S.dog.x + (m[0] + (P.neck[0] - m[0]) * k) * f - S.px, S.dog.y + m[1] + (P.neck[1] - 0.1 - m[1]) * k + 0.075 - S.py]; } }   // face: the brow above the muzzle, where the hand lands
  c.update(def.dogPlay ? DP.camper(S, W, dt, c, d) : def.cart ? CP.camper(S, W, dt, c, d) : { dt, speed: Math.abs(S.vel), face: S.facing, sit: S.sitting && !def.boat, kneel: (petting && !S.sitting) || (S.kneelT > 0 && !def.boat), lantern: S.lantern, paddling: def.boat && want > 0 && !(S.reachT > 0), lookUp: S.sitting && S.seatT > 3 && S.pet <= 0, brace: def.boat && !!S.brace, trail: def.boat && S.trail > 0 && S.reachT > 0.2, ground: def.boatPitch ? def.boatPitch(S.px) : 0,
    reach: S.reach, lookAt: lookOn ? S.lookX - S.px : undefined, pet, wind: def.train ? (S.camWind || 0) : 0, ...(W.camIn || null) });   // camIn: a chapter's extra inputs (stairs, lean, wind)
  d.update({ dt, speed: S.dog.animSpeed !== undefined ? S.dog.animSpeed : S.dog.speed, face: S.dog.facing, sit: S.dog.sit, sniff: S.dog.sniff, wag: S.dog.wag, bark: S.dog.bark, alert: S.dog.alert, lie: S.dog.lie, pant: S.dog.pant, wind: def.boat ? clamp(S.vel / 3, 0, 1) : def.train ? (S.dogWind || 0) : 0,
    shake: !!S.dogShake, jump: !!S.dogJump, play: S.dogPlayT > 0, lookAt: dogLook,
    stroke: petting && c.petW > 0.1 ? c.strokePh : undefined, tilt: def.boat ? (c.boatPitch || 0) : 0, ...(def.dogPlay || def.cart ? S.dogIn : null), ...(W.dogIn || null) });
  S.dogShake = S.dogJump = false;
  if (d.bellRing !== undefined && d.bellRing !== S.bellR) { if (S.bellR !== undefined && S.t - (S.bellT || -9) > 0.75) { audio.jingle(0.12 + 0.1 * Math.min(1, S.dog.speed / 4)); S.bellT = S.t; } S.bellR = d.bellRing; }   // (X1) Moss's collar bell (outfit 'xmas' only), never more than one shake in 0.75 s
  if (c.stepped && Math.abs(S.vel) > 0.05) audio.footstep(def.surfaceAt ? def.surfaceAt(S.px) : def.surface);
  if (def.boat && c.strokeHit) { audio.footstep('sand'); S.splash = true; }
  U.uActA.value.set(S.px, 0, def.boat ? 0 : 1); U.uActB.value.set(S.dog.x, S.dog.z, def.boat ? 0 : 0.8);
  // camera: the lead swings round only while actually walking (never for a pet, a roadside stop or a seat), is smoothed on
  // its own, and is held inside the frame on narrow screens; narrow screens also pull the camera back to see ~9 m across
  const walking = !def.boat && want !== 0 && Math.abs(S.vel) > 0.3 && S.pet <= 0 && !(S.busy > 0) && !S.sitting;
  if (def.boat) S.leadT = def.boatLead !== undefined ? def.boatLead : 3.2; else if (walking) S.leadT = S.facing * 2.3;
  S.lead = lerp(S.lead, S.leadT, ease(dt, 0.9));
  const cz = def.cam ? def.cam(S.px) : null;
  let zt = cz ? cz.zoom : 1, frameX = null;
  let push = 0, span = 0;
  if (S.ending && S.fireX !== undefined) {
    // at the fire: frame the camper, Moss and the flames, and draw in until the pair fill about a quarter of the frame
    const lo2 = Math.min(S.px, S.dog.x, S.fireX) - 0.45, hi2 = Math.max(S.px, S.dog.x, S.fireX) + 0.45;
    frameX = (lo2 + hi2) / 2; span = hi2 - lo2;
    push = S.sitting ? (def.endKind === 'summit' ? sstep(6, 16, S.seatT) : sstep(0.5, 9, S.seatT)) : 0;
    zt = lerp(zt, def.endKind === 'summit' ? 0.8 : 0.62, push);   // the summit keeps its sky: the aurora and the dawn are the payoff
  }
  // two cascaded eases: a zone change starts the zoom from rest instead of at full speed (no lurch at a camera zone edge)
  S.zoomT = lerp(S.zoomT === undefined ? zt : S.zoomT, zt, ease(dt, 2.2));
  S.zoom = lerp(S.zoom, S.zoomT, ease(dt, S.ending ? 1.3 : 0.95));
  S.push = lerp(S.push || 0, push, ease(dt, 1.2));
  // narrow screens: pulled back for play, but at the fire only as far as it takes to keep the three of them in frame
  let zoomF = S.zoom * lerp(narrowZoom(), 1, S.push);
  if (span) zoomF = Math.max(zoomF, (span / 2 + 0.35) / halfW(1));
  let leadC = clampLead(S.lead, zoomF);
  if (def.boat && gfx.cam.aspect < 1) leadC = clamp(leadC, -1, Math.max(0, halfW(zoomF) - 3.3));   // portrait canoe: the stern (2.45 m behind) stays inside the frame
  // cz.dx: a chapter's own sideways shift of the frame for a moment (karst: the fisherman beside the raft)
  const camTo = frameX !== null ? frameX : S.px + leadC + ((cz && cz.dx) || 0);
  if (def.boat && S.aspL !== gfx.cam.aspect) { if (S.aspL !== undefined) S.camX = camTo; S.aspL = gfx.cam.aspect; }   // canoe: a turned or resized screen frames the boat at once (easing over, the stern sat cut by the edge)
  S.camX = lerp(S.camX, camTo, ease(dt, S.sitting ? 0.9 : 1.5));
  // the last climb: past its foot the camera rises more slowly than the ground, so the path visibly tilts upward
  let gT = def.boat && !def.boatCamG ? 0 : W.ground(S.camX); if (def.climb && S.camX > def.climb[0]) gT -= (gT - W.ground(def.climb[0])) * def.climb[1];
  S.camGY = lerp(S.camGY, gT, ease(dt, 2));
  const lift = (cz && cz.lift) || 0;
  S.liftT = lerp(S.liftT === undefined ? lift : S.liftT, lift, ease(dt, 2.2));
  S.lift = lerp(S.lift || 0, S.liftT, ease(dt, 0.95));
  const pw = S.push || 0, liftE = S.lift * (1 - pw);
  const sky = def.endKind === 'summit' ? 1 : 0, gFire = S.fireX !== undefined ? W.ground(S.fireX) : S.camGY;
  const cy = lerp(S.camGY + 3.05 + liftE, gFire + 1.35 + sky * 1.1, pw) + Math.sin(S.t * 0.6) * 0.03, ly = lerp(cy - 0.45 + liftE * 0.35, gFire + 0.72 + sky * 1.35, pw);
  const cam = gfx.cam, adj = S.camAdj || 0, pl = def.pushLift ? def.pushLift(cam.aspect) * pw : 0;   // pushLift: a chapter's own rise at its seated push-in (aurora, portrait)
  cam.position.set(S.camX + Math.sin(S.t * 0.37) * 0.05, cy + adj + pl, CAMZ * zoomF);
  cam.lookAt(cam.position.x, ly + adj + pl, 0);
  cam.updateMatrixWorld();
  // portrait pull-back: hold the path about 72 % down the screen (instead of a band of under-ground at the bottom)
  const nwt = clamp((narrowZoom() - 1) / 0.3, 0, 1) * (1 - pw);
  if (nwt > 0.001) { const pp = gfx.project(S.px, S.py, 0), visH = 2 * CAMZ * zoomF * Math.tan(cam.fov * Math.PI / 360); S.camAdj = adj + (pp[1] - (def.portraitY ? def.portraitY(S.px) : 0.28)) * visH * nwt * ease(dt, 5); }
  // (def.portraitY, gated: only l19_market.js sets it: where on a portrait screen the path is held, from the bottom, for a chapter that
  // frames a wide subject there, so less empty snow shows under it)
  else S.camAdj = lerp(adj, 0, ease(dt, 3));
  if (def.dogPlay) DP.camera(S, W, gfx, dt);       // Moss's own camera: low and close
  else if (def.cart) CP.camera(S, W, gfx, dt);     // the mine cart's camera: leads with the speed, shakes on a bump
  else if (def.camRock) def.camRock(S, W, gfx, dt); // the train: the carriage rocks and jolts on the rails
  W.placeActors(S);
  W.tick(S, dt);
  audio.update(dt, { speed: Math.abs(S.vel), water: def.waterAt ? def.waterAt(S.px) : 0, fire: def.fireAt ? clamp(1 - Math.abs(S.px - def.fireAt) / 14, 0, 1) : 0, wind: def.windAmt || 0.3 });
  S.fade = Math.abs(S.fadeTo - S.fade) < 0.002 ? S.fadeTo : S.fade + Math.sign(S.fadeTo - S.fade) * Math.min(Math.abs(S.fadeTo - S.fade), dt * S.fadeRate);
  gfx.post.uFade.value = S.fade * S.fade * (3 - 2 * S.fade);
  lockSet(dt, inp);
}
function sstep(a, b, x) { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }
// the end of the journey; lines: [[text, seconds shown, ms waited before it], ...] (the flight chapter brings its own)
async function finale(lines, o = {}) {   // o (the flight chapter only): {fadeC: [r, g, b], fadeTo} for the scene under the end card
  for (const [txt, dur, before] of lines || [['He was right. Some lights you have to walk to.', 7, 5000], ['Moss, we made it.', 5, 9000]]) { await wait(before); say(txt, dur); }
  await wait(6000);
  $('story').style.opacity = 0; S.storyT = -99;               // the last line fades before the end card comes
  await wait(2000);
  gfx.post.uFadeC.value.set(...(o.fadeC || [0.02, 0.03, 0.07])); S.fadeTo = o.fadeTo !== undefined ? o.fadeTo : 0.55; S.fadeRate = 0.12;
  const e = $('end'); e.style.justifyContent = 'flex-start'; e.style.paddingTop = '9vh';     // above the pair and the fire
  e.style.background = 'radial-gradient(ellipse 85% 34% at 50% 18%, rgba(8,8,14,.5) 0%, rgba(8,8,14,.24) 55%, rgba(8,8,14,0) 100%)';   // the veil follows the lettering to the top (centred, it smeared down the sky on phones)
  e.style.opacity = 1; S.state = 'end'; S.endShown = S.t; saveChapter(0);
}
// Lantern Peak when the flight home follows it: the line about Grandpa, a long look at the dawn, then on to the airstrip
async function summitOn() {
  const li = S.li;
  await wait(5000); if (S.leaving || S.li !== li) return; say('He was right. Some lights you have to walk to.', 7);
  await wait(11000);
  if (S.state === 'play' && W && W.d.endKind === 'summit' && !S.leaving) { S.leaving = true; $('story').style.opacity = 0; S.storyT = -99; nextLevel(); }
}
// a chapter that flies (def.flight): the chapter's own controls, physics, plane and camera; story beats, cards, hints,
// the action key, sound and fades work as everywhere else
function flightFrame(dt, def, inp, playing) {
  const F = def.flight, clear = S.fade < 0.05;
  W.acts.update(S, dt, playing && clear);
  F.step(S, W, dt, { keys, ptr: ptrDown, playing, touch: TOUCH, gfx, say, finale, act: false, next: nextLevel, hint: passingHint });   // next / hint: the balloon chapter lands and hands on
  if (inp.act) { inp.act = false; if (playing && !W.acts.act(S)) F.act(S, W); }
  prompt(playing && clear ? W.acts.cur : null, gfx, () => -1e9, 0);
  if (hintCtrl) { if (S.walked > 10 || S.ending) { $('hint').style.opacity = 0; hintCtrl = false; } }
  else if (hintT > 0) { hintT -= dt; if (hintT <= 0) { hintBack = null; $('hint').style.opacity = 0; } }
  if (S.storyT > -30) { S.storyT -= dt; if (S.storyT <= 0 && (Math.abs(S.px - (S.storyX || 0)) > 60 || S.storyT < -18 || S.state !== 'play')) { $('story').style.opacity = 0; S.storyT = -99; } }
  if (S.cardT > 0) { S.cardT -= dt; if (S.cardT <= 0) $('card').style.opacity = 0; }
  if (playing && !(S.cardT > 0) && S.storyI < def.story.length && S.px >= def.story[S.storyI].x && parseFloat(getComputedStyle($('card')).opacity) < 0.04) { say(def.story[S.storyI].text, def.story[S.storyI].dur); S.storyI++; }
  if (S.ending) S.endT += dt;
  W.tick(S, dt);
  audio.update(dt, { speed: 0, water: 0, fire: 0, wind: F.wind ? F.wind(S) : def.windAmt || 0.2 });
  S.fade = Math.abs(S.fadeTo - S.fade) < 0.002 ? S.fadeTo : S.fade + Math.sign(S.fadeTo - S.fade) * Math.min(Math.abs(S.fadeTo - S.fade), dt * S.fadeRate);
  gfx.post.uFade.value = S.fade * S.fade * (3 - 2 * S.fade);
}
function frame() { gfx.render(W); }

// ------------------------------------------------------------------ (X1) the Christmas Side Adventure: title entry, start, end
let xEl = null;
// the title's second entry (only on the journey's title and only when XMAS has chapters); on=false hides it
function xmasTitle(on) {
  if (!XMAS.length) return;
  if (!xEl) {
    const st = document.createElement('style');
    st.textContent = `#xmasgo { position: fixed; left: 0; right: 0; bottom: 15vh; margin: 0 auto; width: fit-content; max-width: 92vw; pointer-events: auto; cursor: pointer; background: none; border: 0; color: #fff6e8; font: inherit; text-align: center; padding: 10px 18px; opacity: 0; transition: opacity 1.6s ease; text-shadow: 0 1px 3px rgba(0,0,0,.8), 0 0 16px rgba(0,0,0,.6); z-index: 6; }
    #xmasgo .xt { display: block; font-style: italic; font-size: clamp(16px, 1.8vw, 24px); letter-spacing: .04em; }
    #xmasgo .xt::before, #xmasgo .xt::after { content: '❄'; font-style: normal; font-size: .7em; opacity: .8; margin: 0 .7em; vertical-align: .12em; }
    #xmasgo .xk { display: block; margin-top: .55em; font-size: clamp(11px, 1vw, 14px); letter-spacing: .3em; text-transform: uppercase; opacity: .75; }
    #xmasgo:hover .xt { color: #ffe2b0; }
    #menu .xh { margin: 14px 12px 4px; padding-top: 12px; border-top: 1px solid rgba(255,240,215,.16); text-align: center; letter-spacing: .26em; text-transform: uppercase; font-size: 12px; opacity: .7; color: #ffd9a8; }
    #menu button.xb .n { color: #ffd9a8; }
    #title.xt .go { background: rgba(14,10,20,.46); padding: .6em 1.3em; border-radius: 999px; opacity: 1; }`;
    document.head.appendChild(st);
    xEl = document.createElement('button'); xEl.id = 'xmasgo'; xEl.className = 'ui';
    xEl.innerHTML = `<span class="xt">Christmas Special</span><span class="xk">${TOUCH ? 'tap here' : 'press X'}</span>`;
    xEl.addEventListener('pointerdown', (e) => { e.stopPropagation(); });
    xEl.addEventListener('click', (e) => { e.stopPropagation(); wakeAudio(); if (S.state === 'title' && LV === LEVELS) xmasStart(); });
    document.body.appendChild(xEl);
  }
  const show = on && LV === LEVELS && S.state === 'title';
  xEl.style.opacity = show ? 1 : 0; xEl.style.pointerEvents = show ? 'auto' : 'none';
  // on the side adventure's own title (?adventure=christmas) the subtitle says so
  const p = $('title').querySelector('p:not(.go)'); if (p) { if (!p.dataset.j) p.dataset.j = p.textContent; p.textContent = on && LV === XMAS && S.state === 'title' ? 'a Christmas side adventure' : p.dataset.j; }
  $('title').classList.toggle('xt', on && LV === XMAS && S.state === 'title');   // (X1c) the side adventure's title: 'press any key' on a soft dark pill, readable over the snowy birches
}
// from the title (X, the entry, __g.xmas()): chapter I on its painted card, as a menu jump does
function xmasStart() { if (!XMAS.length) return; if (xEl) { xEl.style.transition = 'none'; xEl.style.opacity = 0; void xEl.offsetWidth; xEl.style.transition = ''; } xmasTitle(false); $('title').style.opacity = 0; jumpTo(0, XMAS); }
// a side-adventure chapter that ends seated (not by a fire, not walking off): a moment's rest, then the hand-over
async function xmasRest() { const li = S.li; await wait(6000); if (LV === XMAS && S.li === li && S.state === 'play' && !S.leaving) { S.leaving = true; $('story').style.opacity = 0; S.storyT = -99; nextLevel(); } }
// after the last Christmas chapter: the scene fades out, then the game's title comes back over the journey's first chapter
async function xmasEnd() {
  S.fadeRate = 0.5;
  audio.setBiome(Math.max(0, audio.biomeNames.indexOf('Folded Page (produced)')));   // the closing theme crossfades in under IV's last bars (no gap), and plays on over the title
  { const st = $('story'); if (parseFloat(st.style.opacity || '0') > 0) st.style.opacity = 0; S.storyT = -99; } $('hint').style.opacity = 0; hintT = 0; hintCtrl = false; hintBack = null;
  await wait(2600);
  if (S.state !== 'out' || LV !== XMAS) return;
  LV = LEVELS;
  // (X1c lead) the journey's title painting may never have been fetched (the adventure started from ?adventure=christmas): wait for it briefly, as jumpTo does, so the end dissolves instead of cutting to black
  const at = savedChapter();
  { const c0 = cardImg(at); if (c0 && !c0.ok) await Promise.race([c0.p, new Promise((r) => setTimeout(r, 2500))]); }
  const art = cardImg(at), painted = !!(art && art.ok) && artIn(at, 1.0, { title: true });
  if (painted) { for (let k = 0; k < 50 && parseFloat(getComputedStyle(artEl).opacity || '1') < 0.98; k++) await wait(30); }
  S.xmasClose = true; await load(at, { hard: true }); S.xmasClose = false; titleGo(at);
  $('dots').style.opacity = 0; $('card').style.opacity = 0; S.cardT = 0;
  const t = $('title'); t.style.display = ''; t.style.opacity = 0; void t.offsetWidth; t.style.opacity = 1;   // (X1c) it fades in (its own 2.2 s transition), never pops
  S.state = 'title'; S.fadeTo = 0; S.fadeRate = 0.5; xmasTitle(true); xmasTheme();
  if (artUp) { S.fade = 0; artOut(2.4); }
}

// ------------------------------------------------------------------ boot
let last = performance.now();
// (TES-11342) the picture's scale follows how long frames take, judged every 2.5 s of play (5 frames at least) by the share of slow ones, so it also acts at
// 2 to 4 frames a second, where counting frames never got anywhere; single long frames (a texture, another program) don't tip it. It starts from what the
// screen can show (at most 1.5), goes straight down two steps under 10 fps, under 15 fps as far as half, and the next load starts where this one ended.
// A step that brings nothing (a battery saver's 30 fps, a busy processor) is taken back; it tries again after 1, 3, 9 and then every 15 minutes. Not under
// 10 fps: there a few frames say too little (on a slow Windows machine it cost a minute), and a softer picture is the smaller loss.
const PR = { t: [], sum: 0, upAt: 0, hold: 20000, was: null, off: 60000, offTo: 0, top: () => Math.min(1.5, window.devicePixelRatio || 1), cap: () => Math.min(gfx.prCap || 1.5, PR.top()) };
function setScale(c) {
  gfx.prCap = c; gfx.resize();
  try { if (c < PR.top()) localStorage.setItem('gtScale', JSON.stringify({ c, d: Date.now() })); else localStorage.removeItem('gtScale'); } catch (x) { /* private mode */ }
}
function savedScale() {
  try { const v = JSON.parse(localStorage.getItem('gtScale') || 'null'); if (v && v.c >= 0.5 && v.c < PR.top() && Date.now() - v.d < 7 * 864e5) { gfx.prCap = v.c; gfx.resize(); } } catch (x) { /* private mode */ }
}
function pace(raw, now) {
  PR.t.push(raw); PR.sum += raw;
  if (PR.sum < 2.5 || PR.t.length < 5) return;
  const t = PR.t.sort((x, y) => x - y), mid = t[t.length >> 1], slow = t.filter((v) => v > 0.024).length / t.length, cap = PR.cap();
  const was = PR.was; PR.was = null;
  if (was && slow > 0.6 && mid < 0.1 && mid > was.mid * 0.9) { setScale(was.cap); PR.offTo = now + PR.off; PR.off = Math.min(PR.off * 3, 9e5); }
  else if (slow > 0.6 && now > PR.offTo) {
    const to = Math.max(mid > 0.066 ? 0.5 : 0.75, cap - (mid > 0.1 ? 0.5 : 0.25));
    if (to < cap) { setScale(to); PR.was = { cap, mid }; PR.upAt = now + PR.hold; PR.hold = Math.min(PR.hold * 2, 320000); }   // each time it has to go down it waits longer before it tries up again
  } else if (slow < 0.05 && cap < PR.top() && now > PR.upAt) setScale(Math.min(PR.top(), cap + 0.25));
  PR.t = []; PR.sum = 0;
}
// one line for the fleet, once per load: about 60 s into play, or when the player leaves after 15 s or more (the slowest computers leave first).
// fps_start is the first 2.5 s of play, before any step
const PF = { t: 0, n: 0, sent: false, from: 0, f0: 0 };
function perfNote(raw) {
  if (PF.sent) return;
  if (!PF.n) PF.from = PR.cap();
  PF.t += raw; PF.n++;
  if (!PF.f0 && PF.t >= 2.5) PF.f0 = PF.n / PF.t;
  if (PF.t >= 60) perfSend(false);
}
function perfSend(left) {
  if (PF.sent || PF.t < 15) return;
  PF.sent = true;
  try {
    const t = window.Tesana, gl = gfx.r.getContext(), d = gl.getExtension('WEBGL_debug_renderer_info'), r1 = (v) => Math.round(v * 10) / 10;
    if (t && typeof t.track === 'function') t.track('perf', { fps: r1(PF.n / PF.t), fps_start: r1(PF.f0), scale: PR.cap(), scale_start: PF.from, secs: Math.round(PF.t), left, w: gfx.w, h: gfx.h, chapter: LV[S.li] ? LV[S.li].id : '', gpu: String(gl.getParameter(d ? d.UNMASKED_RENDERER_WEBGL : gl.RENDERER) || '').slice(0, 90) });
  } catch (x) { /* never let a measurement break the page */ }
}
addEventListener('pagehide', () => perfSend(true));
let away = true, warm = 0, warmN = 0;   // (the very first frame's time is the loading before it)
document.addEventListener('visibilitychange', () => { if (document.hidden) { away = true; perfSend(true); } });
let artHold = 0, artHoldT = 0;
function loop(now) {
  const raw = (now - last) / 1000, dt = Math.min(0.05, raw); last = now;
  // the painted card's dissolve into the new chapter waits for three smooth frames in a row (at most 1.5 s): its first frames can stall
  // the main thread for most of a second (textures, shaders), and a dissolve started before that stall was skipped in one frame
  if (artHold > 0) { artHold = raw < 0.045 ? artHold - 1 : 3; if (artHold <= 0 || now - artHoldT > 1500) { artHold = 0; if (artUp && S.state === 'play') artOut(1.4); } }
  // if the machine cannot hold the frame rate, render fewer pixels rather than stutter; when it is comfortably fast again, step back up
  // (the first frame after the tab was hidden, or the computer asleep, says nothing about its speed)
  // and the first second of play is left out: the first pictures of a chapter always stall, on a fast computer too
  if (away || raw > 30) { away = false; PR.t.length = 0; PR.sum = 0; }
  else if (S.state !== 'play') { warm = 0; warmN = 0; PR.t.length = 0; PR.sum = 0; PR.was = null; }
  else if (warm < 1 || warmN < 2) { warm += Math.min(raw, 0.5); warmN++; }
  else { pace(raw, now); perfNote(raw); }
  artStep(raw);
  if (!menuOpen) update(dt); if (W) frame();   // the chapter menu pauses the world
  requestAnimationFrame(loop);
}
(async function boot() {
  if (!gfx) return;   // no WebGL: the title shows the message instead (TES-8422)
  savedScale();
  bootStage('start');
  // (X1) ?adventure=christmas starts the side adventure; ?level=<id> of a Christmas chapter loads it in its own list
  { const lq = Q.get('level'), xl = lq && listOf(lq); if (xl === XMAS || (Q.get('adventure') === 'christmas' && XMAS.length)) LV = XMAS; }
  const resumeAt = LV === LEVELS && Q.get('level') == null && Q.get('play') !== '1' ? savedChapter() : 0;
  const lq0 = Q.get('level') || String(resumeAt), lid0 = LV.findIndex((l) => l.id === lq0), li0 = lid0 >= 0 ? lid0 : clamp(parseInt(lq0, 10) || 0, 0, LV.length - 1);
  // the first chapter's painting behind the title while the chapter is put together (its art itself is left to load(): a small
  // local server copes badly with more requests in parallel)
  if (Q.get('play') !== '1') { const c = cardImg(li0); if (c) c.p.then(() => { if (S.state === 'boot' && c.ok && artIn(li0, 1.2, { title: true })) setTimeout(() => { if (artUp) { bootFrame(c.im); bootStage('title_art'); } }, 1200); }); }
  await loadCharArt();
  {
    let want = Q.get('chars'); try { want = want || localStorage.getItem('lrChars'); } catch (x) {}
    if (want !== '2d') {
      try { const m = await import('./chars3d.js'); if (await m.loadChars3D(gfx.r)) { World.C3D = m; World.use3D = true; } }
      catch (err) { console.warn('3D characters unavailable', err); }
    }
  }
  bootStage('chars');
  const lq = Q.get('level') || String(resumeAt), lid = LV.findIndex((l) => l.id === lq);   // ?level=2 or ?level=<chapter id>
  const li = lid >= 0 ? lid : clamp(parseInt(lq, 10) || 0, 0, LV.length - 1);
  await load(li, Q.get('x') ? { x: parseFloat(Q.get('x')) } : {});
  bootStage('chapter');
  titleGo(resumeAt);
  S.state = 'title'; S.fadeTo = 0; S.fadeRate = 0.5; xmasTitle(true); xmasTheme();
  if (artUp) { S.fade = 0; for (let k = 0; k < 3; k++) { update(0); frame(); } artOut(2.4); }   // the painting dissolves into the living scene
  if (Q.get('play') === '1') { S.state = 'play'; xmasTitle(false); $('title').style.display = 'none'; S.fade = 0; showHint(controlsHint(), 0, true); if (artUp) artOut(0.3); }
  const bf = $('gt-boot-frame'); if (bf) bf.remove();   // the game's own canvas draws from here
  bootStage('ready', { pack: gfx.r.__packer ? gfx.r.__packer.way : '', shaders: gfx.shaderMs });   // pack: bc7 | astc | plain: why (texpack.js); shaders: ms waited for them
  if (!FIXED) requestAnimationFrame(loop);
  else { update(0.016); frame(); }
  window.__ready = true;
})().catch((e) => { console.error(e); window.__err = String(e.stack || e); });

// test hooks
window.__g = { menu: () => (menuOpen ? closeMenu() : openMenu()), jump: jumpTo, chars: setChars,
  S, get W() { return W; }, gfx, audio, get pre() { return { i: pre.i, n: pre.keep.length, done: !!pre.done }; }, prefetch,
  tick(dt = 1 / 30, n = 1) { for (let i = 0; i < n; i++) update(dt); if (W) frame(); return { px: +S.px.toFixed(2), state: S.state, li: S.li }; },
  go(x) { S.sitting = false; S.ending = 0; S.leaving = false; S.contHint = false; S.seatTo = undefined; S.fireX = undefined; S.push = 0; S.auto = 0; S.seatT = 0; S.px = x; S.camX = x + 2.3; S.camGY = W.ground(S.camX); S.dog.x = x + 1.2; while (S.storyI < W.d.story.length && W.d.story[S.storyI].x < x) S.storyI++; if (S.dp) { S.dp.y = W.ground(x); S.dp.air = false; S.dp.vy = 0; S.dCamInit = null; } },
  async load(i, x) { if (typeof i === 'string') { LV = listOf(i) || LEVELS; i = LV.findIndex((l) => l.id === i); } await load(i, x !== undefined ? { x, hard: true } : { hard: true }); S.state = 'play'; S.fade = 0; S.fadeTo = 0; $('title').style.display = 'none'; },
  walk(dir) { S.auto = dir; },
  next() { if (S.state === 'play') nextLevel(); },   // the chapter's hand-over, as at its end
  async cardShow(i) { if (typeof i === 'string') { LV = listOf(i) || LEVELS; i = LV.findIndex((l) => l.id === i); } const c = cardImg(i); if (c) await c.p; artIn(i, 0); card(LV[i], true); },
  get list() { return LV === XMAS ? 'xmas' : 'journey'; }, xmas: () => xmasStart(), jumpX: (i) => jumpTo(i, XMAS), get xn() { return XMAS.length; },   // (X1) which list is playing; start the side adventure as from the title; jump to a Christmas chapter   // a chapter's card on its painting (art checks)
  // a key press as the game sees it (also leaves the title, restarts at the end)
  key(code, down) { if (down) { if (!keys[code]) { keys[code] = true; keyDown(code); } } else keys[code] = false; },
  tap() { wakeAudio(); if (S.state === 'title') anyKey(); else if (S.state === 'end') { if (S.t - (S.endShown || 0) > 2) restart(); } else S.input.act = true; },
};
DP.hook({ say, next: nextLevel, hint: (t, d) => passingHint(t, d), wait });   // what a chapter played as Moss may call for its scenes
CP.hook({ say, hint: (t, d) => passingHint(t, d), wait });
