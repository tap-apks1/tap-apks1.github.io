// The settings and controls screens. What they change is kept in save.settings
// and put in force at once.
import { DEFAULT_KEYS, keyLabel } from './input.js';
import { setVolume, setVoices } from './audio.js';
import { setQuality } from './characters.js';

const ROWS = [['up', 'Up the field'], ['down', 'Down the field'], ['left', 'Left'], ['right', 'Right'], ['jump', 'Jump'], ['light', 'Light attack'], ['heavy', 'Heavy attack'], ['power', 'Power'], ['ultimate', 'Ultimate'], ['block', 'Block (hold)'], ['dodge', 'Dodge'], ['pause', 'Pause']];

// What the keys do together. Words are shown as they are; actions as their keys.
const MOVES = [
  ['Run', ['Hold', 'left', 'or', 'right']],
  ['Rushing blow', ['Run, then', 'light']],
  ['Slide', ['Run, then', 'heavy']],
  ['Finisher', ['light', 'light', 'heavy']],
  ['Spinning kick', ['light', 'light', 'light', 'light']],
  ['Throw (beats a guard)', ['Hold', 'block', ', press', 'light']],
  ['Launcher', ['up', '+', 'heavy']],
  ['Long launcher', ['light', 'light', 'light', 'heavy']],
  ['Follow into the air', ['Launcher, then', 'jump', 'light', 'light', 'heavy']],
  ['Plunge', ['In the air,', 'down', '+', 'heavy']],
  ['Leg sweep', ['down', '+', 'heavy']],
  ['Rising blow', ['Out of a roll,', 'light']],
  ['Riposte', ['Block just in time, then', 'heavy']],
  ['Style combo (all but the titans)', ['heavy', 'heavy', 'heavy']],
  ['Break away', ['After a blow lands,', 'dodge', 'or', 'block']],
];

/** hooks: { save(), write(), input } */
export function createSettings(hooks) {
  const table = document.getElementById('controls-table'), list = document.getElementById('settings-list');
  const settings = () => hooks.save().settings;
  let waiting = null; // { action, slot, button }

  const keys = () => Object.fromEntries(Object.entries(DEFAULT_KEYS).map(([a, d]) => [a, settings().keys?.[a] ?? d]));
  function apply() {
    hooks.input.setBindings(keys());
    setVolume(settings().muted ? 0 : settings().volume);
    setQuality(settings().hq !== false);
    setVoices(settings().voices !== false);
  }

  function controls() {
    const k = keys();
    table.replaceChildren(...ROWS.map(([action, label]) => {
      const row = document.createElement('div');
      row.className = 'bind';
      row.innerHTML = `${label}<span></span>`;
      for (const slot of [0, 1]) {
        const code = k[action][slot], b = document.createElement('button');
        b.type = 'button';
        b.className = 'key-cap';
        b.textContent = code ? keyLabel(code) : '+';
        b.setAttribute('aria-label', `${label}, key ${slot + 1}: ${code ? keyLabel(code) : 'none'}`);
        b.addEventListener('click', () => { stop(); waiting = { action, slot, button: b }; b.classList.add('wait'); b.textContent = 'Press a key'; });
        row.lastElementChild.append(b);
      }
      return row;
    }));
    document.getElementById('moves-table').innerHTML = MOVES.map(([name, how]) => `<div class="move"><b>${name}</b><span>${how.map((p) => (k[p] ? `<kbd>${keyLabel(k[p][0])}</kbd>` : `<i>${p}</i>`)).join('')}</span></div>`).join('');
  }
  function stop() { if (!waiting) return; waiting = null; controls(); }
  // Caught before the game sees it, so a key being chosen does nothing else.
  addEventListener('keydown', (e) => {
    if (!waiting) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    const { action, slot } = waiting;
    if (e.code !== 'Escape' || action === 'pause') {
      const k = keys(), old = k[action][slot];
      for (const a of Object.keys(k)) k[a] = k[a].filter((c) => c !== e.code); // one key, one job
      k[action] = [...k[action]];
      k[action][slot] = e.code;
      k[action] = k[action].filter(Boolean);
      // An action left with no key takes the one just freed, so the two swap.
      for (const a of Object.keys(k)) if (!k[a].length && old) k[a] = [old];
      settings().keys = k;
      hooks.write();
      apply();
    }
    waiting = null;
    controls();
    const i = ROWS.findIndex(([a]) => a === action);
    table.children[i]?.querySelectorAll('.key-cap')[slot]?.focus();
  }, true);

  function options() {
    const s = settings();
    list.innerHTML = `
      <label class="opt"><span>Volume</span><input type="range" min="0" max="100" value="${Math.round(s.volume * 100)}" data-set="volume"></label>
      ${[['sound', 'Sound', '', !s.muted], ['voices', 'Voices', 'The gods and the narrator speak in the story. Subtitles stay either way.', s.voices !== false], ['hq', 'High quality', 'Finer skin, cloth and metal. Turn off if battles run slowly; it takes effect from the next battle.', s.hq !== false], ['shake', 'Screen shake', 'The camera jolts when blows land.', s.shake], ['ichor', 'Ichor and blood', 'Splashes, stains and pools.', s.ichor], ['hints', 'Key hints', 'Shown at the start of a battle.', s.hints]]
        .map(([id, label, text, on]) => `<div class="opt"><span id="opt-${id}">${label}${text ? `<small>${text}</small>` : ''}</span><button type="button" class="switch" role="switch" aria-checked="${!!on}" aria-labelledby="opt-${id}" data-set="${id}"></button></div>`).join('')}`;
    list.querySelector('[data-set=volume]').addEventListener('input', (e) => { s.volume = e.target.value / 100; hooks.write(); apply(); });
    for (const b of list.querySelectorAll('.switch')) b.addEventListener('click', () => {
      const id = b.dataset.set, on = b.getAttribute('aria-checked') !== 'true';
      b.setAttribute('aria-checked', on);
      if (id === 'sound') s.muted = !on; else s[id] = on;
      hooks.write();
      apply();
      hooks.changed?.();
    });
  }

  return {
    keys, apply, controls, options, stop,
    get waiting() { return !!waiting; },
    resetKeys() { delete settings().keys; hooks.write(); apply(); controls(); },
  };
}
