// The battle HUD, in HTML over the 3D scene.
import { faceStyle } from './faces.js';
import { ICHOR_MAX } from './fighter.js';
import { GODS } from './catalog.js';
import { ICONS } from './icons.js';
import { keyLabel } from './input.js';

const HINTS = [['move', null, 'Move'], ['run', 'right', 'Run (hold)'], ['jump', 'jump', 'Jump'], ['light', 'light', 'Light'], ['heavy', 'heavy', 'Heavy'], ['block', 'block', 'Block'], ['dodge', 'dodge', 'Dodge']];

/** keys: the key bindings in force. foe: in versus, { spec, keys } of player two. */
export function createHud(spec, keys, hints = true, foe = null) {
  const g = GODS.find((x) => x.id === spec.id), label = (a) => keyLabel(keys[a][0]);
  const moveKeys = ['up', 'left', 'down', 'right'].map(label).join('');
  const el = document.createElement('div');
  el.className = foe ? 'hud duel versus' : 'hud';
  el.innerHTML = `
    <div class="hud-side hud-left">
      <div class="gauge hp"><em></em><i></i></div><div class="gauge ich"><i></i></div>
      <div class="face"><img src="assets/cards/${spec.id}.webp" style="${faceStyle(spec.id)}" alt=""></div>
      <div class="hud-name">${spec.name}</div>
    </div>
    <div class="hud-mid"><div class="pips" role="img"></div><div class="hud-place"></div></div>
    <div class="hud-side hud-right">
      <div class="gauge hp"><em></em><i></i></div>${foe ? '<div class="gauge ich"><i></i></div>' : ''}
      <div class="face"><img alt=""></div>
      <div class="hud-name"></div>
    </div>
    <div class="hud-coins">${ICONS.coin}<span></span></div>
    <div class="hud-skills">
      <div class="disc" data-disc="power" title="${spec.power.name}">${ICONS[g?.power[0] ?? 'bolt']}<span class="shade"></span><b></b><kbd>${label('power')}</kbd></div>
      <div class="disc" data-disc="ultimate" title="${spec.ultimate.name}">${ICONS[g?.ultimate[0] ?? 'storm']}<span class="shade"></span><kbd>${label('ultimate')}</kbd></div>
    </div>
    ${foe ? (() => { const g2 = GODS.find((x) => x.id === foe.spec.id), l2 = (a) => keyLabel(foe.keys[a][0]); return `<div class="hud-skills hud-skills-2">
      <div class="disc" data-disc2="ultimate" title="${foe.spec.ultimate.name}">${ICONS[g2?.ultimate[0] ?? 'storm']}<span class="shade"></span><kbd>${l2('ultimate')}</kbd></div>
      <div class="disc" data-disc2="power" title="${foe.spec.power.name}">${ICONS[g2?.power[0] ?? 'bolt']}<span class="shade"></span><b></b><kbd>${l2('power')}</kbd></div>
    </div>`; })() : ''}
    <div class="hud-banner" aria-live="polite"></div>
    <div class="hud-tip" aria-live="polite"></div>
    <div class="hud-hints">${HINTS.map(([k, a, name]) => `<span data-hint="${k}"><kbd>${a ? label(a) : moveKeys}</kbd> ${name}</span>`).join('')}</div>`;
  document.getElementById('stage').after(el);
  const q = (s) => el.querySelector(s);
  const left = q('.hud-left'), right = q('.hud-right');
  const parts = { hp: left.querySelector('.hp i'), hpLag: left.querySelector('.hp em'), ichor: left.querySelector('.ich i'), bossHp: right.querySelector('.hp i'), bossLag: right.querySelector('.hp em'), bossName: right.querySelector('.hud-name'), bossFace: right.querySelector('img'), pips: q('.pips'), place: q('.hud-place'), coins: q('.hud-coins span'), banner: q('.hud-banner'), tip: q('.hud-tip'), hints: q('.hud-hints'), power: q('[data-disc=power]'), powerShade: q('[data-disc=power] .shade'), powerNum: q('[data-disc=power] b'), ult: q('[data-disc=ultimate]'), ultShade: q('[data-disc=ultimate] .shade') };
  const two = foe && { ichor: right.querySelector('.ich i'), power: q('[data-disc2=power]'), powerShade: q('[data-disc2=power] .shade'), powerNum: q('[data-disc2=power] b'), ult: q('[data-disc2=ultimate]'), ultShade: q('[data-disc2=ultimate] .shade') };
  if (foe) { left.querySelector('.hud-name').insertAdjacentHTML('afterbegin', '<small>P1</small>'); }
  const hintEls = Object.fromEntries([...el.querySelectorAll('[data-hint]')].map((h) => [h.dataset.hint, h]));

  // Only touch the page when a value changes.
  const last = new Map();
  const set = (key, value, fn) => { if (last.get(key) !== value) { last.set(key, value); fn(value); } };
  const text = (node, key, value) => set(key, value, (v) => { node.textContent = v; });
  const width = (node, key, k) => set(key, Math.round(Math.max(0, Math.min(1, k)) * 400) / 400, (v) => { node.style.transform = `scaleX(${v})`; });
  const shade = (node, key, k) => set(key, Math.round(Math.max(0, Math.min(1, k)) * 60) / 60, (v) => { node.style.setProperty('--k', v); });

  let bannerT = 0, lastWave = -1, hintsT = 0, resultShown = false;
  const banner = (msg, time = 2) => {
    const [first, ...rest] = msg.split('\n');
    parts.banner.textContent = first;
    if (rest.length) { const s = document.createElement('small'); s.textContent = rest.join(' '); parts.banner.append(s); }
    bannerT = time;
  };

  let tipT = 0;
  const clearBanner = () => {
    bannerT = 0;
    parts.banner.classList.remove('on');
    parts.banner.textContent = '';
    last.set('banner', false);
  };
  return {
    banner,
    clearBanner,
    tip(msg, time = 5) { parts.tip.textContent = msg; tipT = time; },
    destroy() { el.remove(); },
    update(b, chapter, dt) {
      const p = b.player;
      width(parts.hp, 'hp', p.hp / p.maxHp);
      width(parts.hpLag, 'hpLag', p.hp / p.maxHp);
      set('low', p.hp / p.maxHp < 0.25 && p.hp > 0, (v) => left.classList.toggle('low', v));
      width(parts.ichor, 'ichor', p.ichor / ICHOR_MAX);
      const full = p.ichor >= ICHOR_MAX, cool = p.powerCd / (p.moves.power.cooldown || 1);
      shade(parts.powerShade, 'cool', cool);
      text(parts.powerNum, 'coolN', p.powerCd > 0.05 ? Math.ceil(p.powerCd) : '');
      set('off', p.powerCd > 0.05, (v) => parts.power.classList.toggle('off', v));
      shade(parts.ultShade, 'ultShade', 1 - p.ichor / ICHOR_MAX);
      set('full', full, (v) => { parts.ult.classList.toggle('ready', v); parts.ult.classList.toggle('off', !v); });
      if (two && b.boss) {
        const o = b.boss, cool2 = o.powerCd / (o.moves.power.cooldown || 1);
        width(two.ichor, 'ichor2', o.ichor / ICHOR_MAX);
        shade(two.powerShade, 'cool2', cool2);
        text(two.powerNum, 'coolN2', o.powerCd > 0.05 ? Math.ceil(o.powerCd) : '');
        set('off2', o.powerCd > 0.05, (v) => two.power.classList.toggle('off', v));
        shade(two.ultShade, 'ultShade2', 1 - o.ichor / ICHOR_MAX);
        set('full2', o.ichor >= ICHOR_MAX, (v) => { two.ult.classList.toggle('ready', v); two.ult.classList.toggle('off', !v); });
      }
      const stops = chapter.waves.length + (chapter.champion ? 1 : 0) + (chapter.boss ? 1 : 0);
      const now = b.phase === 'waves' ? b.wave : b.phase === 'champion' || b.firstDuel ? chapter.waves.length : stops - 1;
      set('pips', `${now}/${stops}${b.result ?? ''}`, () => { parts.pips.innerHTML = Array.from({ length: stops }, (_, i) => `<i class="${i < now || b.result === 'victory' ? 'done' : i === now ? 'now' : ''}"></i>`).join(''); parts.pips.setAttribute('aria-label', `Stage ${now + 1} of ${stops}`); });
      if (b.boss) {
        text(parts.place, 'place', foe ? (b.place ?? 'Versus') : b.boss.spec.title ?? '');
        set('boss', b.boss.spec.id, (id) => { parts.bossName.textContent = b.boss.spec.name; if (foe) parts.bossName.insertAdjacentHTML('beforeend', '<small>P2</small>'); parts.bossFace.src = `assets/cards/${id}.webp`; parts.bossFace.style.cssText = faceStyle(id); last.delete('bossHp'); last.delete('bossLag'); });
        width(parts.bossHp, 'bossHp', b.boss.hp / b.boss.maxHp);
        width(parts.bossLag, 'bossLag', b.boss.hp / b.boss.maxHp);
      } else {
        text(parts.place, 'place', `Wave ${b.wave + 1} of ${chapter.waves.length}`);
      }
      set('duel', !!b.boss, (v) => el.classList.toggle('duel', v));
      text(parts.coins, 'coins', `+${b.coins}`);

      if (lastWave !== b.wave && !b.boss) { lastWave = b.wave; banner(b.wave === 0 ? `The titans advance${b.place ? `\n${b.place}` : ''}` : `Wave ${b.wave + 1}`); }
      if (b.result && !resultShown) {
        resultShown = true;
        if (foe) banner(`${b.result === 'victory' ? 'Player 1' : 'Player 2'} wins\n${(b.result === 'victory' ? p : b.boss).spec.name}`, 3); else banner(b.result === 'victory' ? (b.boss ? `${b.boss.spec.name} falls` : 'The line holds') : `${p.spec.name} has fallen`, 3);
      }
      tipT = Math.max(0, tipT - dt);
      set('tip', tipT > 0, (v) => parts.tip.classList.toggle('on', v));
      bannerT = Math.max(0, bannerT - dt);
      set('banner', bannerT > 0, (v) => parts.banner.classList.toggle('on', v));

      // Key hints fade once each has been used, and all fade after 40 seconds.
      hintsT += dt;
      set('hints', hints && hintsT < 40, (v) => parts.hints.classList.toggle('gone', !v));
      for (const k of p.used) if (hintEls[k]) set('hint' + k, true, () => hintEls[k].classList.add('used'));
    },
  };
}
