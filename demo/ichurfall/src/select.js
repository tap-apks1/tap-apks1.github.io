// Choosing a fighter: the peoples down the left, a story cloth, the fighter in
// a ring of light with the skills around, and what they are made of on the right.
import { GODS } from './catalog.js';
import { CHARACTERS, playable, loadModels } from './characters.js';
import { ICONS } from './icons.js';
import { keyLabel } from './input.js';

const STATS = [['power', 'Power'], ['speed', 'Speed'], ['defence', 'Defence'], ['reach', 'Reach']];
export const PEOPLES = [['Greek', 'Greek'], ['African', 'African'], ['Norse', 'Norse'], ['Asian', 'Asian'], ['Egyptian', 'Egyptian'], ['Titan', 'The Fallen']];
/** The tab a god is shown under: the bosses from other realms sit with the titans, under The Fallen. */
const tabOf = (g) => (g.boss ? 'Titan' : g.pantheon);
// Where the orbs sit about the fighter's feet, in 1080ths from the middle of the screen.
const SPOTS = [[-405, 40], [-345, 235], [345, 235], [405, 40]];

/** hooks: { save(), owned(id), buy(g), choose(id), back(), showcase, keys() } */
export function createSelect(root, hooks) {
  const q = (s) => root.querySelector(s);
  const rail = q('.rail'), sheet = q('.sheet'), story = q('.story'), orbs = q('.orbs'), cta = q('[data-action="choose"]'), note = q('.note');
  let picked = 'zeus', confirming = false, skill = 0;

  const god = () => GODS.find((g) => g.id === picked);
  const people = (p) => GODS.filter((g) => tabOf(g) === p);
  const shown = () => PEOPLES.filter(([p]) => people(p).some((g) => g.ready)); // a people gets its tab once one of its gods can fight

  function tabs() {
    rail.replaceChildren(...shown().map(([p, label]) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'tab';
      b.dataset.people = p;
      b.innerHTML = `${ICONS[p]}<span>${label}</span>`;
      b.addEventListener('click', () => { const list = people(p); pick((list.find((g) => g.id === picked) ?? list.find((g) => g.ready)).id); });
      return b;
    }));
  }

  const key = (action) => keyLabel(hooks.keys()[action][0]);
  function skills() {
    const g = god(), spec = playable(g.id);
    return [
      { icon: g.power[0], name: spec.power.name, text: g.power[1], keys: [key('power')], tag: 'Power' },
      { icon: g.ultimate[0], name: spec.ultimate.name, text: `${g.ultimate[1]} Needs a full ichor bar.`, keys: [key('ultimate')], tag: 'Ultimate' },
      { icon: 'launcher', steel: true, name: 'Launcher', text: 'Throws a foe into the air, open to whatever comes next.', keys: [key('up'), key('heavy')], tag: 'Launcher' },
      { icon: 'finisher', steel: true, name: 'Finisher', text: 'Two light blows, then a heavy one that breaks guards.', keys: [key('light'), key('light'), key('heavy')], tag: 'Finisher' },
    ];
  }
  function drawOrbs() {
    orbs.replaceChildren();
    skills().forEach((s, i) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = `orb${s.steel ? ' steel' : ''}`;
      b.style.left = `calc(${SPOTS[i][0]} * var(--u))`;
      b.style.top = `calc(${SPOTS[i][1]} * var(--u))`;
      b.setAttribute('aria-pressed', i === skill);
      b.setAttribute('aria-label', s.name);
      b.innerHTML = `${ICONS[s.icon]}<span class="tag" data-label="${s.tag}">${s.tag}</span>`;
      const on = () => { skill = i; showSkill(); };
      b.addEventListener('click', on);
      b.addEventListener('pointerenter', on);
      b.addEventListener('focus', on);
      orbs.append(b);
    });
  }
  function showSkill() {
    const s = skills()[skill];
    [...orbs.querySelectorAll('.orb')].forEach((b, i) => b.setAttribute('aria-pressed', i === skill));
    const el = sheet.querySelector('.skill');
    if (el) el.innerHTML = `<h4>${s.name} <span>${s.keys.map((k) => `<kbd>${k}</kbd>`).join(' ')}</span></h4><p>${s.text}</p>`;
  }

  function details() {
    const g = god(), spec = playable(g.id), hp = spec.hp ?? 1000;
    story.querySelector('p').textContent = g.story;
    story.querySelector('.emblem').innerHTML = ICONS[g.pantheon];
    const bar = (icon, label, k, num) => `<div class="stat"><span class="gem">${ICONS[icon]}</span><span>${label}</span><span class="track" role="img" aria-label="${num}" style="--k:${k}"><i></i><u></u></span><b>${num}</b></div>`;
    sheet.innerHTML = `
      <div class="plate" data-echo="${g.name}"><h2>${g.name}</h2><p>${g.epithet} <span aria-hidden="true">/</span> ${g.weapon}</p></div>
      <div class="block"><h3 class="sec">Strengths</h3><div class="stats">${STATS.map(([k, label]) => bar(k, label, g.stats[k] / 5, g.stats[k])).join('')}${bar('life', 'Health', Math.min(1, hp / 1400), hp.toLocaleString())}</div></div>
      <div class="block"><h3 class="sec">Skill</h3><div class="skill"></div></div>
      <div class="block" style="flex:1;display:flex;flex-direction:column;min-height:0"><h3 class="sec">${PEOPLES.find(([p]) => p === tabOf(g))[1]}</h3><div class="fan"></div></div>`;
    fan();
    drawOrbs();
    showSkill();
  }

  // The people's fighters, fanned: the chosen one to the front.
  function fan() {
    const el = sheet.querySelector('.fan'), list = people(tabOf(god())), at = list.indexOf(god());
    for (const [i, g] of list.entries()) {
      const owned = hooks.owned(g.id), state = !g.ready ? 'soon' : owned ? 'owned' : 'locked';
      const d = i - at, b = document.createElement('button');
      b.type = 'button';
      b.className = 'card';
      b.dataset.god = g.id;
      b.dataset.state = state;
      b.disabled = state === 'soon';
      b.setAttribute('aria-pressed', d === 0);
      // Around the chosen one, wrapping so there is always one on each side.
      const n = list.length, w = n > 2 ? ((d + n + Math.floor(n / 2)) % n) - Math.floor(n / 2) : d, s = Math.sign(w), far = Math.abs(w);
      b.style.cssText = `--x:${s * (far ? 118 + far * 52 : 0)};--z:${-far * 70};--r:${-s * Math.min(34, far * 22)};--s:${far ? 0.84 : 1};--n:${10 - far};--b:${far ? 0.55 : 1}`;
      b.innerHTML = `${g.ready ? `<img src="assets/cards/${g.id}.webp" alt="" draggable="false">` : `<span class="void">${ICONS[g.pantheon]}</span>`}${state === 'locked' ? `<span class="key">${ICONS.lock}</span>` : ''}<span class="name">${g.name}${state === 'soon' ? '<span class="state">Coming soon</span>' : state === 'locked' ? `<span class="state">${g.earned ? 'Defeat to win' : `${g.price.toLocaleString()} coins`}</span>` : ''}</span>`;
      b.addEventListener('click', () => (d === 0 ? hooks.showcase.flourish() : pick(g.id)));
      b.addEventListener('dblclick', () => { if (hooks.owned(g.id)) hooks.choose(g.id); });
      el.append(b);
    }
  }

  function button() {
    const g = god(), owned = hooks.owned(g.id), coins = hooks.save().coins;
    cta.disabled = !owned && (!!g.earned || coins < g.price);
    cta.firstElementChild.textContent = owned ? 'Choose' : g.earned ? 'Locked' : confirming ? `Spend ${g.price.toLocaleString()}?` : 'Unlock';
    note.textContent = owned ? '' : g.earned ? `Defeat ${g.name} in battle to win ${g.name}'s strength.` : coins < g.price ? `${g.price.toLocaleString()} coins. ${(g.price - coins).toLocaleString()} more to go.` : `${g.price.toLocaleString()} coins`;
    for (const t of rail.children) t.setAttribute('aria-selected', t.dataset.people === tabOf(g));
  }

  function pick(id) {
    if (!GODS.find((g) => g.id === id)?.ready) return;
    const again = id === picked;
    picked = id;
    confirming = false;
    skill = 0;
    details();
    button();
    root.classList.remove('in');
    void root.offsetWidth; // restart the entrance
    root.classList.add('in');
    if (again && hooks.showcase.god === id) hooks.showcase.flourish();
    else hooks.showcase.show(id);
  }

  cta.addEventListener('click', () => {
    const g = god();
    if (hooks.owned(g.id)) { hooks.choose(g.id); return; }
    if (!confirming) { confirming = true; button(); return; }
    confirming = false;
    hooks.buy(g);
    details();
    button();
    hooks.showcase.flourish();
  });

  // Drag anywhere that isn't a control to turn the fighter.
  let dragX = null;
  root.addEventListener('pointerdown', (e) => { if (e.target.closest('button, .sheet, .top')) return; dragX = e.clientX; root.setPointerCapture(e.pointerId); root.classList.add('dragging'); });
  root.addEventListener('pointermove', (e) => { if (dragX === null) return; hooks.showcase.turn((e.clientX - dragX) * 0.011); dragX = e.clientX; });
  const drop = () => { dragX = null; root.classList.remove('dragging'); };
  root.addEventListener('pointerup', drop);
  root.addEventListener('pointercancel', drop);
  for (const b of root.querySelectorAll('[data-turn]')) b.addEventListener('click', () => hooks.showcase.turn(+b.dataset.turn * Math.PI / 4));

  // Keys: left and right among fighters, up and down among peoples, Q and E
  // turn, Enter chooses, Escape goes back.
  addEventListener('keydown', (e) => {
    if (root.hidden) return;
    const open = PEOPLES.flatMap(([p]) => people(p)).filter((g) => g.ready), i = open.findIndex((g) => g.id === picked);
    const along = { ArrowRight: 1, KeyD: 1, ArrowLeft: -1, KeyA: -1 }[e.code], up = { ArrowDown: 1, KeyS: 1, ArrowUp: -1, KeyW: -1 }[e.code];
    if (along) { e.preventDefault(); pick(open[(i + along + open.length) % open.length].id); cta.focus({ preventScroll: true }); }
    else if (up) { e.preventDefault(); const n = shown().length, k = shown().findIndex(([p]) => p === tabOf(god())); rail.children[(k + up + n) % n].click(); cta.focus({ preventScroll: true }); }
    else if (e.code === 'KeyQ') hooks.showcase.turn(-Math.PI / 4);
    else if (e.code === 'KeyE') hooks.showcase.turn(Math.PI / 4);
    else if (e.code === 'Escape') hooks.back();
  });

  return {
    get picked() { return picked; },
    open(id) {
      picked = id ?? picked;
      confirming = false;
      tabs();
      details();
      button();
      root.classList.add('in');
      hooks.showcase.enter(picked);
      cta.focus({ preventScroll: true });
      // Fetch the rest quietly, so browsing is instant.
      const rest = GODS.filter((g) => g.ready && g.id !== picked).map((g) => CHARACTERS[g.id]);
      setTimeout(async () => { for (const s of rest) { if (root.hidden) return; await loadModels([s]).catch(() => {}); } }, 900);
    },
  };
}
