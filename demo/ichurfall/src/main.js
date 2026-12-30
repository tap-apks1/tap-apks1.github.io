// Ichorfall: boot, screens and the game loop.

import { faceAcross } from './faces.js';
import { view } from './view.js';
import { createInput, VERSUS_KEYS } from './input.js';
import { createPadNav } from './padnav.js';
import { loadSave, writeSave } from './storage.js';
import { CHAPTERS, GODS } from './catalog.js';
import { CHARACTERS, playable, loadModels } from './characters.js';
import { loadTitans, TITANS } from './titans.js';
import { createStage } from './stage.js';
import { createBattle } from './battle.js';
import { arenaById } from './arenas.js';
import { createShowcase } from './showcase.js';
import { createTitleScene } from './titlescene.js';
import { createSelect } from './select.js';
import { createVenue } from './venue.js';
import { createSettings } from './settings.js';
import { createEmbers } from './embers.js';
import { ICONS } from './icons.js';
import { usePaintedIcons } from './painted.js';
import { unlockAudio, setMusic, sfxClick, sfxCoins, sfxResult } from './audio.js';
import { createStory } from './story.js';

const STEP = 1 / 60;
const stage = createStage(document.getElementById('stage'));
const input = createInput(window);
input.attachMouse(stage.overlay);
let save = loadSave();
stage.setArena(save.settings.arena);
let battle = null;
let paused = false;
let loading = false;
let lastGod = save.unlocked.includes(save.last) ? save.last : 'zeus';
// Versus: two players on one keyboard (or two controllers). They pick in turn.
let mode = 'story', picking = 1, rivalGod = null, rivals = null;
const versusInputs = VERSUS_KEYS.map((keys, i) => createInput(window, { keys, pad: i }));
for (const v of versusInputs) v.setEnabled(false);
const showcase = createShowcase(stage);
const titleScene = createTitleScene(stage);
const embers = createEmbers(document.getElementById('embers'));
const local = ['localhost', '127.0.0.1'].includes(location.hostname); // the testing shortcuts work only on our own machine
const query = new URLSearchParams(local ? location.search : '');
const testing = ['duel', 'debug', 'champion'].some((k) => query.has(k)); // testing: every fighter and chapter is open
const MOD_KEY = 'ichorfall.mod';
const DEFAULT_MOD = { godMode: false, oneKill: false, unlockAll: false, unlimitedMoney: false, speed: 1 };
let modState = { ...DEFAULT_MOD };
try {
  const rawMod = localStorage.getItem(MOD_KEY);
  if (rawMod) modState = { ...DEFAULT_MOD, ...JSON.parse(rawMod) };
} catch {}
window.__ichorfallModState = modState;

const opened = () => (testing || modState.unlockAll ? CHAPTERS.length : save.chapter); // how many chapters can be played
let chapterNo = Math.min(opened(), CHAPTERS.length, +(query.get('chapter') ?? save.chapter)) - 1;

for (const el of document.querySelectorAll('[data-icon]')) el.insertAdjacentHTML('afterbegin', ICONS[el.dataset.icon]);
usePaintedIcons(document.body);

// --- Screens -------------------------------------------------------------

const screens = Object.fromEntries([...document.querySelectorAll('[data-screen]')].map((el) => [el.dataset.screen, el]));
let current = null, cameFrom = 'title';
// Screens fade into each other rather than cut: the new one rises in while the
// old one fades out (and takes no clicks). When the 3D picture behind changes
// too (the title, the fighter, the ground, a battle), it comes up out of the dark.
const dip = document.getElementById('dip');
let backdrop = null;
const backdropOf = (name) => (battle ? (name === 'story' ? 'story' : 'battle') : ['select', 'venue', 'story'].includes(name) ? name : 'title');
function swap(name) {
  for (const [n, el] of Object.entries(screens)) {
    if (n === name) {
      clearTimeout(el.gone);
      el.classList.remove('leaving');
      if (el.hidden) { el.hidden = false; el.classList.remove('arriving'); void el.offsetWidth; el.classList.add('arriving'); }
    } else if (!el.hidden && !el.classList.contains('leaving')) {
      el.classList.remove('arriving');
      el.classList.add('leaving');
      el.gone = setTimeout(() => { el.hidden = true; el.classList.remove('leaving'); }, 220);
    }
  }
  const now = name === null && !battle ? backdrop : backdropOf(name);
  if (backdrop !== null && now !== backdrop) { dip.classList.remove('on'); void dip.offsetWidth; dip.classList.add('on'); }
  backdrop = now;
}
function show(name) {
  if (name === 'result' || name === 'pause') {
    battle?.clearBanner?.();
    document.querySelectorAll('.hud-banner').forEach((el) => { el.classList.remove('on'); el.textContent = ''; });
  }
  const from = current;
  current = name;
  swap(name);
  if (name === 'settings' || name === 'controls') {
    if (from !== 'settings' && from !== 'controls') cameFrom = from;
    (name === 'settings' ? settings.options : settings.controls)();
  }
  const menu = !battle;
  if (name === 'title') requestAnimationFrame(() => { if (current === 'title') titleScene.enter(lastGod); }); else if (name !== 'settings' && name !== 'controls' || !menu) titleScene.leave();
  if (name === 'select') { selectTitle(); select.open(mode === 'versus' && picking === 2 ? rivalGod ?? lastGod : lastGod); } else showcase.leave();
  if (name === 'venue') { venue.open(); screens.venue.classList.toggle('versus', mode === 'versus'); }
  embers.on = menu && !!name;
  const first = name && !['select', 'venue'].includes(name) && (screens[name]?.querySelector('.cta:not([hidden]):not(:disabled)') ?? screens[name]?.querySelector('button:not(:disabled)'));
  if (first) first.focus({ preventScroll: true });
  else if (!name) document.activeElement?.blur(); // keys go to the game, not a hidden button
  input.setEnabled(!name && !rivals);
  for (const v of versusInputs) v.setEnabled(!name && !!rivals);
  updateCoins();
  if (name !== 'story') setMusic(name === 'result' ? null : battle ? 'battle' : 'menu');
}
function selectTitle() {
  const h = screens.select.querySelector('.top .echo'), t = mode === 'versus' ? `Player ${picking}: choose your fighter` : 'Choose your fighter';
  h.textContent = t;
  h.dataset.echo = t;
}
function updateCoins() {
  if (modState.unlimitedMoney) save.coins = 999999999;
  for (const el of document.querySelectorAll('[data-coins]')) el.textContent = save.coins.toLocaleString();
}

const settings = createSettings({ save: () => save, write: () => writeSave(save), input, changed: () => { stage.steady = !save.settings.shake; stage.refresh(); quick(); } });
settings.apply();
stage.steady = !save.settings.shake;
function quick() {
  const b = document.querySelector('[data-quick=mute]');
  b.classList.remove('has-painted');
  b.innerHTML = save.settings.muted ? ICONS.mute : ICONS.sound;
  b.setAttribute('aria-pressed', !save.settings.muted);
}
quick();

document.addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (!b) return;
  try { unlockAudio(); } catch {}
  try { sfxClick(); } catch {}
  const { go, action, quick: q } = b.dataset;
  if (go === 'select' && b.closest('[data-screen=title]')) mode = 'story';
  if (action === 'versus') { mode = 'versus'; picking = 1; show('select'); }
  if (go === 'select' && !save.seenStory && !testing) playStory('select'); // the first time: the story, then the choice
  else if (go) show(go);
  if (action === 'resume') resume();
  if (action === 'quit') { const vs = !!rivals; endBattle(); if (vs) { picking = 1; } show(vs ? 'title' : 'select'); }
  if (action === 'again') { if (rivals) startVersus(); else startBattle(lastGod); }
  if (action === 'next') { chapterNo = Math.min(chapterNo + 1, CHAPTERS.length - 1); startBattle(lastGod); }
  if (action === 'fight') { venue.commit(); if (mode === 'versus') startVersus(); else startBattle(lastGod); }
  if (action === 'settings') show('settings');
  if (action === 'story') playStory('title');
  if (action === 'skip-story') story.skip();
  if (action === 'to-controls') show('controls');
  if (action === 'reset-keys') settings.resetKeys();
  if (action === 'done') leaveSettings();
  if (q === 'mute') { save.settings.muted = !save.settings.muted; writeSave(save); settings.apply(); quick(); }
  if (q === 'full') { if (document.fullscreenElement) document.exitFullscreen(); else document.documentElement.requestFullscreen?.().catch(() => {}); }
});
function leaveSettings() { settings.stop(); show(cameFrom ?? 'title'); }

// --- Story ---------------------------------------------------------------

const story = createStory(stage, {
  root: screens.story,
  flash() { const f = screens.story.querySelector('[data-flash]'); f.classList.remove('on'); void f.offsetWidth; f.classList.add('on'); },
});
if (local) window.__story = story; // testing: __story.seek(shot, seconds)
async function playStory(then) {
  if (story.open) return;
  show('story');
  embers.on = false;
  try { await story.play(); } finally {
    story.finish(); // in case it stopped some other way
    if (!save.seenStory) { save.seenStory = true; writeSave(save); }
    stage.setArena(save.settings.arena);
    show(then);
  }
}

const select = createSelect(screens.select, {
  showcase,
  save: () => save,
  owned: (id) => modState.unlockAll || save.unlocked.includes(id) || testing,
  keys: () => settings.keys(),
  buy(g) {
    if (!modState.unlimitedMoney) {
      if (save.coins < g.price) return;
      save.coins -= g.price;
    } else {
      save.coins = 999999999;
    }
    if (!save.unlocked.includes(g.id)) save.unlocked.push(g.id);
    sfxCoins();
    writeSave(save);
    updateCoins();
  },
  choose(id) {
    if (mode === 'versus' && picking === 1) { lastGod = id; picking = 2; show('select'); return; }
    if (mode === 'versus') { rivalGod = id; show('venue'); return; }
    lastGod = id; save.last = id; writeSave(save); show('venue');
  },
  back: () => { if (mode === 'versus' && picking === 2) { picking = 1; show('select'); } else show('title'); },
});

const venue = createVenue(screens.venue, {
  arena: () => save.settings.arena,
  setArena(id) { if (save.settings.arena !== id) { save.settings.arena = id; writeSave(save); } stage.setArena(id); },
  chapters: () => CHAPTERS.map((c, i) => ({ name: c.name, boss: CHARACTERS[c.boss].name, faces: [c.boss, c.champion?.id].filter(Boolean), foes: `${c.waves.length} waves, then ${c.champion ? `${CHARACTERS[c.champion.id].name} and ` : ''}${CHARACTERS[c.boss].name}`, open: i < opened(), picked: i === chapterNo })),
  setChapter(i) { if (i >= 0 && i < opened()) chapterNo = i; },
  fight() { venue.commit(); if (mode === 'versus') startVersus(); else startBattle(lastGod); },
  back: () => show('select'),
});

// --- Battle --------------------------------------------------------------

async function startBattle(godId) {
  if (loading) return;
  loading = true;
  lastGod = godId;
  endBattle();
  const load = document.getElementById('loading');
  const slow = setTimeout(() => { load.hidden = false; }, 140); // only if there is something to wait for
  const spec = playable(godId), chapter = CHAPTERS[chapterNo], last = chapterNo === CHAPTERS.length - 1;
  // Everyone to be fought is loaded up front, so nothing stalls later.
  const boss = CHARACTERS[chapter.boss], champion = chapter.champion && { ...CHARACTERS[chapter.champion.id], ...chapter.champion };
  let models;
  try { [models] = await Promise.all([loadModels([spec, boss, champion].filter(Boolean)), loadTitans(Object.values(TITANS)), stage.ready]); } finally { loading = false; }
  showcase.leave();
  titleScene.leave();
  const wonNow = [];
  battle = createBattle({
    stage, spec, models, chapter, input, place: arenaById(stage.arena).name, options: save.settings,
    boss: boss ? { spec: boss } : null, champion: champion ? { spec: champion } : null,
    onBeaten(id) {
      if (save.unlocked.includes(id) || !GODS.some((g) => g.id === id && g.earned)) return;
      save.unlocked.push(id);
      wonNow.push(CHARACTERS[id].name);
      writeSave(save);
    },
    onEnd: ({ won, coins, wave, boss: name, bossId, time, health }) => {
      save.coins += coins;
      if (won && !last && save.chapter < chapterNo + 2) save.chapter = chapterNo + 2;
      writeSave(save);
      const q = (s) => screens.result.querySelector(s);
      q('[data-result-kind]').textContent = won ? 'Victory' : 'Defeat';
      sfxResult(won);
      q('[data-result-title]').textContent = won ? `${name ?? 'The line'} falls` : `${spec.name} has fallen`;
      q('[data-result-text]').textContent = won
        ? last ? 'Every realm that answered has been sent home. The way up the mountain is clear, for now.' : chapter.after ?? `${CHARACTERS[CHAPTERS[chapterNo + 1].boss].name} waits higher up the mountain.`
        : name ? `${name} held the ground.` : `You reached wave ${wave} of ${chapter.waves.length}.`;
      q('[data-result-tally]').innerHTML = [['Coins', coins.toLocaleString()], ['Time', `${Math.floor(time / 60)}:${String(Math.floor(time % 60)).padStart(2, '0')}`], won ? ['Ichor kept', `${Math.round(health * 100)}%`] : null].filter(Boolean).map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('');
      q('[data-result-won]').hidden = !wonNow.length;
      q('[data-result-won]').textContent = wonNow.length ? `${wonNow.join(' and ')} will now fight for you.` : '';
      const shown = won ? spec.id : bossId ?? spec.id;
      Object.assign(q('.result-face').style, { backgroundImage: `url(assets/cards/${shown}.webp)`, backgroundPositionX: faceAcross(shown) });
      const next = q('[data-action=next]'), again = q('[data-action=again]');
      next.hidden = !won || last;
      again.className = next.hidden ? 'cta' : 'ghost';
      show('result');
    },
  });
  clearTimeout(slow);
  load.hidden = true;
  // Developer shortcuts (index.html?duel, ?champion or ?debug) expose the battle for testing.
  if (testing) window.__game = { battle, stage, input, get b() { return battle.battle; }, step: (n = 1) => { for (let k = 0; k < n; k++) tick(); }, hold(v) { held = v; } };
  paused = false;
  show(null);
}

// Two gods, two players: a battle each, side by side on one field (see battle.js).
async function startVersus() {
  if (loading) return;
  loading = true;
  endBattle();
  const load = document.getElementById('loading');
  const slow = setTimeout(() => { load.hidden = false; }, 140);
  const one = playable(lastGod), two = playable(rivalGod);
  let models;
  try { [models] = await Promise.all([loadModels([one, two]), stage.ready]); } finally { loading = false; }
  showcase.leave();
  titleScene.leave();
  const place = arenaById(stage.arena).name, none = { name: 'Versus', waves: [] };
  const host = createBattle({ stage, spec: one, models, chapter: none, input: versusInputs[0], place, options: save.settings, versus: { foe: { spec: two, keys: VERSUS_KEYS[1] } }, onEnd: ({ won, time }) => versusOver(won, won ? one : two, time) });
  const guest = createBattle({ stage, spec: two, models, chapter: none, input: versusInputs[1], place, options: save.settings, versus: { guest: host }, onEnd() {} });
  host.face(guest.battle.player);
  guest.face(host.battle.player);
  host.battle.hud.banner(`${one.name}  ·  ${two.name}\n${place}`, 2.4);
  rivals = { host, guest };
  battle = {
    update(dt) {
      host.update(dt);
      guest.update(dt);
      const f = Math.max(host.battle.freeze, guest.battle.freeze); // a hit stops both clocks alike
      host.battle.freeze = guest.battle.freeze = f;
    },
    draw: () => host.draw(),
    destroy() { guest.destroy(); host.destroy(); },
    clearBanner() { host.clearBanner?.(); },
    get battle() { return host.battle; },
  };
  clearTimeout(slow);
  load.hidden = true;
  if (testing) window.__game = { battle, stage, input, rivals, get b() { return host.battle; }, step: (n = 1) => { for (let k = 0; k < n; k++) tick(); }, hold(v) { held = v; } };
  paused = false;
  show(null);
}
function versusOver(first, winner, time) {
  const q = (s) => screens.result.querySelector(s);
  q('[data-result-kind]').textContent = 'Versus';
  sfxResult(true);
  q('[data-result-title]').textContent = `${first ? 'Player 1' : 'Player 2'} wins`;
  q('[data-result-text]').textContent = `${winner.name} holds the ground.`;
  q('[data-result-tally]').innerHTML = `<div><dt>Time</dt><dd>${Math.floor(time / 60)}:${String(Math.floor(time % 60)).padStart(2, '0')}</dd></div>`;
  q('[data-result-won]').hidden = true;
  Object.assign(q('.result-face').style, { backgroundImage: `url(assets/cards/${winner.id}.webp)`, backgroundPositionX: faceAcross(winner.id) });
  q('[data-action=next]').hidden = true;
  q('[data-action=again]').className = 'cta';
  q('[data-action=again] span').textContent = 'Rematch';
  show('result');
}

function endBattle() {
  rivals = null;
  const again = screens.result.querySelector('[data-action=again] span');
  if (again) again.textContent = 'Fight again';
  battle?.destroy();
  if (battle) stage.sharpen();
  battle = null;
}

function pause() { if (battle && !paused && current !== 'result') { paused = true; show('pause'); } }
let resumedAt = 0;
function resume() { paused = false; resumedAt = performance.now(); show(null); }

window.addEventListener('keydown', (e) => {
  unlockAudio();
  if (current === 'story') { if (['Escape', 'Enter', 'Space'].includes(e.code)) { e.preventDefault(); story.skip(); } return; }
  if (settings.waiting) return;
  if (current === 'settings' || current === 'controls') { if (e.code === 'Escape') { e.preventDefault(); leaveSettings(); } return; }
  if ((e.code === 'Escape' || (rivals ? e.code === 'KeyP' : settings.keys().pause.includes(e.code))) && battle) {
    if (paused) resume(); else pause();
  }
});
window.addEventListener('blur', pause);
window.addEventListener('pointerdown', () => { try { unlockAudio(); } catch {} }, { passive: true });
window.addEventListener('touchstart', () => { try { unlockAudio(); } catch {} }, { passive: true });
window.__ichorfall = { hasBattle: () => !!battle, screen: () => current, pause, resume };
function persistMod() {
  window.__ichorfallModState = modState;
  try { localStorage.setItem(MOD_KEY, JSON.stringify(modState)); } catch {}
}
function applyUnlockAll() {
  const allIds = new Set(save.unlocked);
  for (const g of GODS) allIds.add(g.id);
  for (const id of Object.keys(CHARACTERS)) allIds.add(id);
  save.unlocked = [...allIds];
  save.chapter = CHAPTERS.length;
  save.seenStory = true;
  writeSave(save);
  chapterNo = Math.min(chapterNo, CHAPTERS.length - 1);
  if (current === 'select' || current === 'venue') show(current);
}
window.__ichorfallMod = {
  get: () => ({ ...modState }),
  set(next = {}) {
    const prevUnlock = modState.unlockAll;
    const prevMoney = modState.unlimitedMoney;
    modState = {
      godMode: !!next.godMode,
      oneKill: !!next.oneKill,
      unlockAll: !!next.unlockAll,
      unlimitedMoney: !!next.unlimitedMoney,
      speed: Math.max(0.5, Math.min(4, Number(next.speed) || 1)),
    };
    persistMod();
    if (modState.unlockAll && !prevUnlock) applyUnlockAll();
    if (modState.unlimitedMoney && !prevMoney) {
      save.coins = 999999999;
      writeSave(save);
      updateCoins();
    } else if (modState.unlimitedMoney) {
      updateCoins();
    }
    if ((modState.unlockAll !== prevUnlock || modState.unlimitedMoney !== prevMoney) && (current === 'select' || current === 'venue')) {
      show(current);
    }
  },
  unlockAll: () => { modState.unlockAll = true; persistMod(); applyUnlockAll(); },
  addMoney: () => { save.coins = 999999999; writeSave(save); updateCoins(); },
};
if (modState.unlockAll) applyUnlockAll();
if (modState.unlimitedMoney) { save.coins = 999999999; writeSave(save); }

if (testing) window.__start = (id) => startBattle(id.toLowerCase().replace('sun ', ''));
if (testing) window.__chapter = (n) => { chapterNo = n; };
if (testing) window.__stage = stage; // testing: look at the scene outside a battle

// --- Loop ----------------------------------------------------------------

let acc = 0, last = performance.now(), held = false;
function tick() {
  input.update();
  for (const v of versusInputs) v.update();
  if (!battle || paused) return;
  const calm = performance.now() - resumedAt > 300; // the press that resumed is not a new pause
  if (calm && (rivals ? versusInputs.some((v) => v.pressed('pause')) : input.pressed('pause'))) { pause(); return; }
  battle.update(STEP);
}
function frame(now) {
  requestAnimationFrame(frame);
  const ms = now - last, began = performance.now();
  last = now;
  if (held || document.hidden) return; // pause GPU work when app is backgrounded
  padNav.update(ms / 1000);
  const speed = Math.max(0.5, Math.min(4, Number(modState.speed) || 1));
  if (!battle) {
    const dt = Math.min(ms / 1000, 1 / 20) * speed;
    if (story.open) story.update(dt);
    else if (showcase.open) showcase.update(dt);
    else if (titleScene.open) titleScene.update(dt);
    else stage.titleFrame(dt, now / 1000);
    embers.update(dt, now / 1000);
  }
  // The fight keeps real time down to 4 frames a second: a slow machine sees fewer
  // pictures, not slow motion. Only if the steps themselves can't keep up is time let go.
  acc = Math.min(acc + (ms * speed) / 1000, 0.25 * speed);
  let steps = 0;
  const maxSteps = Math.max(4, Math.ceil(6 * speed));
  while (acc >= STEP && steps < maxSteps) {
    acc -= STEP;
    steps++;
    if (performance.now() - began > 120) acc = Math.min(acc, STEP * 0.99);
    view.unseen = acc >= STEP && steps < maxSteps;
    tick();
  }
  view.unseen = false;
  stage.render();
  battle?.draw();
  if (!document.hidden && (!battle || !paused)) stage.pace(ms, performance.now() - began, !battle);
}
const padNav = createPadNav({ current: () => current, screens, skip: () => story.skip(), turn: (d) => showcase.turn(d * Math.PI / 4) });
requestAnimationFrame(frame);

show('title');
requestAnimationFrame(() => window.dispatchEvent(new Event('resize')));
try { window.IchorfallHost?.onReady?.(); } catch {}
