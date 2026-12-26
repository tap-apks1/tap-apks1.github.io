'use strict';
// =====================================================================
//  DOM UI: menus, HUD, modals, floating labels
// =====================================================================
const $ = (id) => document.getElementById(id);
const UI = {
  cur: null, focus: 0, cache: {}, nums: [], toastsN: 0, prevScreen: null,
  init() {
    document.addEventListener('click', (e) => {
      const a = e.target.closest('[data-act]'); if (!a) return;
      AU.init(); this.act(a.dataset.act, a.dataset.arg, a);
    });
    document.addEventListener('mousemove', (e) => {
      const m = e.target.closest && e.target.closest('.mi'); if (!m || !this.cur) return;
      const list = this.items(); const i = list.indexOf(m); if (i >= 0 && i !== this.focus) { this.focus = i; this.paintFocus(); }
    });
    for (let i = 0; i < 24; i++) { const d = document.createElement('div'); d.className = 'dn'; $('dmgnums').appendChild(d); this.nums.push({ el: d, life: 0 }); }
  },
  // ---------------- screens ----------------
  show(name, arg) {
    const S = $('screen'); this.cur = name; this.focus = 0;
    if (!name) { S.className = 'hidden'; S.innerHTML = ''; return; }
    S.className = 'scr scr-' + name; S.innerHTML = this['scr_' + name](arg);
    if (name === 'seed') setTimeout(() => { const i = $('seedIn'); if (i) i.focus(); }, 30);
    this.paintFocus();
  },
  items() { return Array.from($('screen').querySelectorAll('.mi')); },
  paintFocus() { this.items().forEach((m, i) => m.classList.toggle('sel', i === this.focus)); },
  menuKey(e) {
    const list = this.items(); if (!list.length) return false;
    if (e.code === 'ArrowDown' || e.code === 'KeyS') { this.focus = (this.focus + 1) % list.length; this.paintFocus(); AU.uiMove(); return true; }
    if (e.code === 'ArrowUp' || e.code === 'KeyW') { this.focus = (this.focus - 1 + list.length) % list.length; this.paintFocus(); AU.uiMove(); return true; }
    const m = list[this.focus];
    if ((e.code === 'ArrowLeft' || e.code === 'ArrowRight' || e.code === 'KeyA' || e.code === 'KeyD') && m && m.dataset.set) { this.adjust(m.dataset.set, (e.code === 'ArrowLeft' || e.code === 'KeyA') ? -1 : 1); return true; }
    if ((e.code === 'Enter' || e.code === 'Space') && m) { if (document.activeElement && document.activeElement.id === 'seedIn' && e.code === 'Space') return false; AU.init(); const a = m.dataset.act ? m : m.querySelector('[data-act]'); if (a) this.act(a.dataset.act, a.dataset.arg, a); else if (m.dataset.set) this.adjust(m.dataset.set, 1); return true; }
    if (e.code === 'Escape' || e.code === 'Backspace') { if (document.activeElement && document.activeElement.id === 'seedIn' && e.code === 'Backspace') return false; const b = $('screen').querySelector('[data-back]'); if (b) { this.act(b.dataset.act, b.dataset.arg, b); return true; } }
    return false;
  },
  act(a, arg) {
    AU.uiOk();
    switch (a) {
      case 'continue': this.show(null); continueRun(); break;
      case 'new': if (SAVE.hasRun()) this.confirm(t('confirm_new'), () => { this.show(null); startRun(); }, () => this.show('title')); else { this.show(null); startRun(); } break;
      case 'seed': this.show('seed'); break;
      case 'seedgo': { const v = ($('seedIn').value || '').trim(); const go = () => { this.show(null); startRun(v); }; if (SAVE.hasRun()) this.confirm(t('confirm_new'), go, () => this.show('title')); else go(); break; }
      case 'settings': this.prevScreen = this.cur; this.show('settings'); break;
      case 'records': this.show('records'); break;
      case 'howto': this.show('howto'); break;
      case 'credits': this.show('credits'); break;
      case 'quitapp': if (window.BW_DESKTOP) window.BW_DESKTOP.quit(); break;
      case 'title': this.show('title'); break;
      case 'setback': SAVE.saveSettings(); this.show(this.prevScreen === 'pause' ? 'pause' : 'title'); break;
      case 'set': this.adjust(arg, 1); break;
      case 'setl': this.adjust(arg, -1); break;
      case 'lang': SET.lang = SET.lang === 'zh' ? 'en' : 'zh'; SAVE.saveSettings(); this.show(this.cur); break;
      case 'reset': this.confirm(t('r_reset_q'), () => { META = freshMeta(); SAVE.saveMeta(); SAVE.clearRun(); this.show('records'); }, () => this.show('records')); break;
      case 'yes': this._yes && this._yes(); break;
      case 'no': this._no && this._no(); break;
      case 'begin': this.show(null); beginPlay(); break;
      case 'resume': resumeGame(); break;
      case 'quit': quitToTitle(); break;
      case 'perk': this.show(null); applyPerk(arg); break;
      case 'buy': { const ok = merchantBuy(this.shopS, arg); if (ok && this.cur === 'shop') this.show('shop', this.shopS); break; }
      case 'shopclose': this.closeShop(); break;
      case 'retry': { const s = G.run.seed, m = G.run.mode; this.show(null); startRun(s, m); break; }
      case 'newrun': { const m = G.run.mode; this.show(null); startRun(null, m); break; }
      case 'endless': { const go = () => { this.show(null); startRun(null, 'endless'); }; if (SAVE.hasRun()) this.confirm(t('confirm_new'), go, () => this.show('title')); else go(); break; }
      case 'upgrades': this.upFrom = this.cur; this.show('upgrades'); break;
      case 'upbuy': { const f = this.focus; if (buyUpgrade(arg)) this.toast(t('up_bought', t('up_' + arg)), 'gold', 1.6); this.show('upgrades'); this.focus = f; this.paintFocus(); break; }
      case 'uprefund': this.confirm(t('up_refund_q'), () => { const n = refundUpgrades(); this.toast(t('up_refunded', n), 'good', 2); this.show('upgrades'); }, () => this.show('upgrades')); break;
      case 'upback': if (this.upFrom === 'results' && this.lastRes) this.show('results', this.lastRes); else this.show('title'); break;
    }
  },
  confirm(text, yes, no) { this._yes = yes; this._no = no; this.show('confirm', text); },
  adjust(k, d) {
    const steps = {
      sens: [0.25, 0.4, 0.55, 0.7, 0.85, 1, 1.2, 1.4, 1.7, 2, 2.5, 3], fov: [60, 65, 70, 75, 80, 85, 90, 95, 100, 105, 110],
      vMaster: [0, 0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 1], vMusic: [0, 0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 1], vSfx: [0, 0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 1],
      pixel: ['ps2', 'hd', 'off'], rscale: [0.5, 0.75, 1],
    };
    if (k === 'light') { const L = ['vertex', 'hybrid', 'pixel']; let i = L.indexOf(SET.light); if (i < 0) i = 0; SET.light = L[(i + (d > 0 ? 1 : 2)) % 3]; }
    else if (k === 'lang') SET.lang = SET.lang === 'zh' ? 'en' : 'zh';
    else if (k === 'tut') { META.tutorialDone = false; SAVE.saveMeta(); }
    else if (steps[k]) { const a = steps[k]; let i = a.indexOf(SET[k]); if (i < 0) i = a.findIndex(v => v >= SET[k]); if (i < 0) i = 0; i = clamp(i + d, 0, a.length - 1); if (k === 'pixel') i = (a.indexOf(SET[k]) + (d > 0 ? 1 : 2)) % 3; SET[k] = a[i]; }
    else SET[k] = !SET[k];
    AU.uiMove(); applySettings(); SAVE.saveSettings();
    const f = this.focus; this.show('settings'); this.focus = f; this.paintFocus();
  },
  logo() { return `<div class="logo"><div class="l1">BONEWARD</div><div class="l2">骸 域</div><div class="l3">${t('title_sub')}</div></div>`; },
  langBtn() { return `<div class="langsw" data-act="lang"><span class="${SET.lang === 'zh' ? 'on' : ''}">中文</span> | <span class="${SET.lang === 'en' ? 'on' : ''}">EN</span></div>`; },
  scr_title() {
    const r = SAVE.loadRun();
    const items = [];
    if (r) items.push(`<div class="mi" data-act="continue">${t('m_continue')}<small>${r.mode === 'endless' ? t('mode_endless') + ' · ' : ''}${t('cont_info', r.floor, r.seed)}</small></div>`);
    items.push(`<div class="mi" data-act="new">${t('m_new')}</div>`);
    if (!IS_DEMO) items.push(`<div class="mi" data-act="endless">${t('m_endless')}<small>${META.bestEndless ? t('best_endless', META.bestEndless) : t('endless_sub')}</small></div>`);
    items.push(
      `<div class="mi" data-act="upgrades">${t('m_upgrades')}<small>◇ ${META.shards}</small></div>`, `<div class="mi" data-act="seed">${t('m_seed')}</div>`, `<div class="mi" data-act="settings">${t('m_settings')}</div>`,
      `<div class="mi" data-act="records">${t('m_records')}</div>`, `<div class="mi" data-act="howto">${t('m_howto')}</div>`, `<div class="mi" data-act="credits">${t('m_credits')}</div>`);
    if (window.BW_DESKTOP) items.push(`<div class="mi" data-act="quitapp">${t('m_quitapp')}</div>`);   // v1.7: desktop build only
    return `${this.langBtn()}${this.logo()}<div class="menu">${items.join('')}</div>${IS_DEMO ? `<div class="demonote">${t('demo_tag')}</div>` : ''}<div class="foot">v${GAME_VERSION}${IS_DEMO ? ' DEMO' : ''} · ↑↓ / Enter · ${t('press')}</div>`;
  },
  scr_confirm(text) { return `<div class="panel small"><p>${text}</p><div class="row"><div class="mi btn" data-act="yes">${t('yes')}</div><div class="mi btn" data-act="no" data-back>${t('no')}</div></div></div>`; },
  scr_seed() {
    return `<div class="panel small"><h2>${t('seed_title')}</h2><input id="seedIn" maxlength="12" value="${randomSeed()}" spellcheck="false" autocomplete="off"><p class="hint">${t('seed_hint')}</p>
      <div class="row"><div class="mi btn" data-act="seedgo">${t('seed_go')}</div><div class="mi btn" data-act="title" data-back>${t('m_back')}</div></div></div>`;
  },
  scr_settings() {
    const pct = v => Math.round(v * 100) + '%';
    const row = (k, label, val) => `<div class="mi set" data-set="${k}"><span>${label}</span><span class="val"><b data-act="setl" data-arg="${k}">◀</b> ${val} <b data-act="set" data-arg="${k}">▶</b></span></div>`;
    return `<div class="panel"><h2>${t('m_settings')}</h2>
      ${row('lang', t('s_lang'), SET.lang === 'zh' ? '繁體中文' : 'English')}
      ${row('sens', t('s_sens'), SET.sens.toFixed(2))}${row('fov', t('s_fov'), SET.fov + '°')}
      ${row('vMaster', t('s_master'), pct(SET.vMaster))}${row('vMusic', t('s_music'), pct(SET.vMusic))}${row('vSfx', t('s_sfx'), pct(SET.vSfx))}
      ${row('pixel', t('s_pixel'), t('px_' + SET.pixel))}${row('rscale', t('s_rscale'), pct(SET.rscale || 1))}
      ${row('light', t('s_light'), t('li_' + (['pixel', 'hybrid'].includes(SET.light) ? SET.light : 'vertex')))}${row('dynres', t('s_dynres'), SET.dynres ? t('on') : t('off'))}${row('fps', t('s_fps'), SET.fps ? t('on') : t('off'))}
      ${row('shake', t('s_shake'), SET.shake ? t('on') : t('off'))}
      ${row('invertY', t('s_invert'), SET.invertY ? t('on') : t('off'))}${row('dmgNums', t('s_dmg'), SET.dmgNums ? t('on') : t('off'))}
      ${row('tut', t('s_tut'), META.tutorialDone ? t('off') : t('on'))}
      <div class="mi btn" data-act="setback" data-back>${t('done')}</div></div>`;
  },
  scr_records() {
    const tm = META.bestTime ? fmtTime(META.bestTime) : '—';
    const r = (k, v) => `<div class="stat"><span>${t(k)}</span><b>${v}</b></div>`;
    return `<div class="panel"><h2>${t('m_records')}</h2>${r('r_runs', META.runs)}${r('r_wins', META.wins)}${r('r_best', META.bestFloor)}${r('r_kills', META.kills)}${r('r_heads', META.heads)}${r('r_myth', META.mythics)}${r('r_time', tm)}${IS_DEMO ? '' : r('r_endless', META.bestEndless || '—')}${r('r_elites', META.elites || 0)}${r('r_shards', META.shardsTotal)}
      <div class="row"><div class="mi btn" data-act="title" data-back>${t('m_back')}</div><div class="mi btn danger" data-act="reset">${t('r_reset')}</div></div></div>`;
  },
  scr_howto() { return `<div class="panel wide scroll"><h2>${t('m_howto')}</h2>${IS_DEMO ? `<div class="demonote">${t('demo_tag')}<br>${t('demo_full')}</div>` : ''}${t('howto')}<div class="mi btn" data-act="title" data-back>${t('m_back')}</div></div>`; },
  scr_credits() { return `<div class="panel small"><h2>${t('m_credits')}</h2>${t('credits')}<div class="mi btn" data-act="title" data-back>${t('m_back')}</div></div>`; },
  scr_intro(n) {
    const boss = G.L && G.L.bossFloor ? `<div class="fseed boss">${t('boss_floor_k', t('bname_' + bossKindFor(n)))}</div>` : '';
    return `<div class="intro" data-act="begin">${isEndless() ? `<div class="fseed">${t('mode_endless')}</div>` : ''}<div class="fn">${t('floor_n', n)}</div><div class="fname">${floorName(n)}</div><div class="fseed">${t('seed')}: ${G.run.seed}</div>${boss}
      <div class="mi blink" data-act="begin">${t('click_begin')}</div></div>`;
  },
  scr_pause() {
    return `<div class="panel small"><h2>${t('pause')}</h2><div class="mi btn" data-act="resume" data-back>${t('resume')}</div><div class="mi btn" data-act="settings">${t('m_settings')}</div>
      <div class="mi btn" data-act="quit">${t('quit')}</div><p class="hint">${t('quit_note')}</p><p class="hint">${t('cont_info', G.run.floor, G.run.seed)}</p></div>`;
  },
  scr_perk(ids) {
    const P = G.P;
    const cards = ids.map((id, i) => { const p = PERKS.find(q => q.id === id); return `<div class="mi card ${p.legend ? 'legend' : ''}" data-act="perk" data-arg="${id}"><div class="k">${i + 1}${p.legend ? ' · ' + t('legend_tag') : ''}</div><div class="ic">${p.icon}</div><div class="nm">${t('perk_' + id)}</div><div class="ds">${t('perkd_' + id)}</div><div class="st">${p.legend ? t('legend_tag') : (perkMax(p) === Infinity ? t('stacks', (P.perks[id] || 0) + 1, '∞') : t('stacks', (P.perks[id] || 0) + 1, p.max))}</div></div>`; }).join('');
    const leg = ids.some(id => PERKS.find(q => q.id === id).legend);
    return `<div class="perkwrap"><h2>${t('perk_title')}</h2><div class="cards">${cards}</div><p class="hint">${leg ? t('perk_hint_legend') + ' · ' : ''}${t('perk_hint')}</p></div>`;
  },
  scr_shop(s) {
    const P = G.P;
    const rows = [];
    for (const it of s.stock) {
      const D = WEAPONS[it.id], own = P.weapons.find(w => w && w.id === it.id);
      rows.push(`<div class="mi shoprow ${it.sold ? 'dis' : ''}" data-act="buy" data-arg="w:${it.id}"><div><b>${wname(it.id)}</b><small>${t('dmg_line', D.dmg, D.pellets, D.rpm, D.mag)}</small><small class="myth">${t('mythic_lbl')}「${mythName(it.id)}」: ${mythDesc(it.id)}</small></div><div class="pr">${it.sold ? t('shop_sold') : own ? t('already_own') : '◆' + D.price}</div></div>`);
    }
    rows.push(`<div class="mi shoprow ${s.medkit ? '' : 'dis'}" data-act="buy" data-arg="medkit"><div><b>${t('shop_medkit')}</b><small>${t('shop_medkit_d', CFG.merchant.medkitHp)} · ${t('shop_left', s.medkit)}</small></div><div class="pr">◆${CFG.merchant.medkit}</div></div>`);
    rows.push(`<div class="mi shoprow ${s.ammo ? '' : 'dis'}" data-act="buy" data-arg="ammo"><div><b>${t('shop_ammo')}</b><small>${t('shop_ammo_d')} · ${t('shop_left', s.ammo)}</small></div><div class="pr">◆${CFG.merchant.ammo}</div></div>`);
    rows.push(`<div class="mi shoprow ${s.perk ? '' : 'dis'}" data-act="buy" data-arg="perk"><div><b>${t('shop_perk')}</b><small>${t('shop_perk_d')} · ${t('shop_left', s.perk)}</small></div><div class="pr">◆${CFG.merchant.perk}</div></div>`);
    rows.push(`<div class="mi shoprow reroll" data-act="buy" data-arg="reroll"><div><b>⟳ ${t('shop_reroll')}</b><small>${t('shop_reroll_d')}</small></div><div class="pr">◆${rerollCost(s)}</div></div>`);
    return `<div class="panel shop"><h2>${t('shop_title')}</h2><div class="pts">◆ ${P.points}  ·  HP ${Math.ceil(P.hp)}/${P.maxHp}</div>${rows.join('')}<div class="mi btn" data-act="shopclose" data-back>${t('shop_close')}</div></div>`;
  },
  scr_results(o) {
    const st = G.run.stats, acc = st.shots ? Math.round(st.hits / st.shots * 100) + '%' : '—', end = isEndless();
    const r = (k, v) => `<div class="stat"><span>${t(k)}</span><b>${v}</b></div>`;
    const title = end ? t('res_endless') : o.win ? t('res_win') : t('res_dead');
    const nb = o.newBest ? `<div class="newbest">${end ? t('new_best_endless') : t('new_best')}</div>` : '';
    return `<div class="panel results ${o.win ? 'win' : 'lose'}"><h1>${title}</h1>${nb}
      ${end ? r('res_mode', t('mode_endless')) : ''}${r('res_floor', G.run.floor + ' · ' + floorName(G.run.floor))}${end ? r('res_bosses', st.bosses || 0) : ''}${r('res_rooms', st.rooms)}${r('res_kills', st.kills)}${r('res_heads', st.heads + (st.kills ? ' (' + Math.round(st.heads / st.kills * 100) + '%)' : ''))}
      ${r('res_knife', st.knifeKills)}${r('res_myth', st.mythics)}${r('res_pts', st.pts)}${r('res_combo', st.bestCombo || 0)}${r('res_elites', st.elites || 0)}${r('res_acc', acc)}${r('res_time', fmtTime(st.time))}${r('res_seed', G.run.seed)}
      <div class="shardgain">${t('res_shards', o.shards || 0, META.shards)}</div>${IS_DEMO ? `<div class="demonote">${t(o.win ? 'demo_win' : 'demo_full')}</div>` : ''}
      <div class="row"><div class="mi btn" data-act="retry">${t('retry')}</div><div class="mi btn" data-act="upgrades">${t('m_upgrades')}</div><div class="mi btn" data-act="newrun">${t('new_run')}</div><div class="mi btn" data-act="title">${t('to_title')}</div></div></div>`;
  },
  scr_upgrades() {
    const rows = UPGRADES.map(u => {
      const lv = META.up[u.id] || 0, maxed = lv >= u.max, c = maxed ? 0 : upCost(u, lv);
      const pips = Array.from({ length: u.max }, (_, i) => `<i class="${i < lv ? 'on' : ''}"></i>`).join('');
      return `<div class="mi shoprow uprow ${maxed ? 'dis' : c > META.shards ? 'poor' : ''}" data-act="upbuy" data-arg="${u.id}"><div><b>${t('up_' + u.id)}</b><small>${t('upd_' + u.id)}</small><span class="pips">${pips}</span></div><div class="pr">${maxed ? t('up_max') : '◇' + c}</div></div>`;
    }).join('');
    return `<div class="panel shop up"><h2>${t('m_upgrades')}</h2><div class="pts">◇ ${META.shards} ${t('shards')}</div><p class="hint">${t('up_hint')}</p><div class="upgrid">${rows}</div>
      <div class="row"><div class="mi btn" data-act="upback" data-back>${t('m_back')}</div><div class="mi btn danger" data-act="uprefund">${t('up_refund')}</div></div></div>`;
  },
  floorIntro(n) { G.fx.fade = 1; this.showHUD(false); this.show('intro', n); },
  results(win, newBest, shards) { this.lastRes = { win, newBest, shards }; this.show('results', this.lastRes); },
  showPerks(ids) { this.perkIds = ids; this.show('perk', ids); },
  openShop(s) { this.shopS = s; G.state = 'shop'; this.show('shop', s); },
  closeShop() { if (G.state === 'shop') { this.show(null); G.state = 'playing'; closeModal(); } },
  // ---------------- HUD ----------------
  showHUD(on) { $('hud').classList.toggle('hidden', !on); $('labels').innerHTML = ''; if (!on) { $('bigmap').style.display = 'none'; this.bossBar(null); this.tutorial(-1); } },
  set(id, v, prop) { const k = id + (prop || ''); if (this.cache[k] === v) return; this.cache[k] = v; const el = $(id); if (!el) return; if (prop === 'w') el.style.width = v; else if (prop === 'c') el.className = v; else if (prop === 'h') el.innerHTML = v; else el.textContent = v; },
  updateHUD(dt) {
    this.updateNums(dt);
    if (!G.P || !G.run || G.state === 'title' || G.state === 'boot') return;
    const P = G.P, W = G.W;
    this.set('hp-fill', clamp(P.hp / P.maxHp * 100, 0, 100) + '%', 'w');
    this.set('hp-txt', Math.ceil(P.hp) + ' / ' + P.maxHp);
    this.set('hp-box', 'hudbox' + (P.hp / P.maxHp < 0.3 ? ' low' : ''), 'c');
    this.set('st-fill', (P.stam / CFG.player.stamMax * 100) + '%', 'w');
    this.set('pts', String(P.points));
    const w = curGun();
    if (P.cur === 2 || !w) {
      this.set('wpn-name', P.knife.mythic ? `${t('knife')} · ${mythName('knife')}` : t('knife'));
      this.set('wpn-lv', P.knife.mythic ? 'MYTHIC' + (P.knife.lv > CFG.maxLv ? ' Lv' + P.knife.lv : '') : 'Lv' + P.knife.lv); this.set('wpn-lv', 'lv' + (P.knife.mythic ? ' myth' : ' l' + P.knife.lv), 'c');
      this.set('mag', '∞'); this.set('res', '—'); this.set('ammo', '', 'c');
    } else {
      const st = wstat(w);
      this.set('wpn-name', w.mythic ? `${wname(w.id)} · ${mythName(w.id)}` : wname(w.id));
      this.set('wpn-lv', w.mythic ? 'MYTHIC' + (w.lv > CFG.maxLv ? ' Lv' + w.lv : '') : 'Lv' + w.lv); this.set('wpn-lv', 'lv' + (w.mythic ? ' myth' : ' l' + w.lv), 'c');
      this.set('mag', String(w.mag)); this.set('res', String(w.reserve));
      this.set('ammo', w.mag === 0 ? 'empty' : w.mag <= Math.ceil(st.mag * 0.25) ? 'low' : '', 'c');
    }
    const rl = W.reloadT > 0 ? (1 - W.reloadT / W.reloadTotal) * 100 : 0;
    this.set('reload-fill', rl + '%', 'w'); this.set('reload-bar', W.reloadT > 0 ? 'on' : '', 'c');
    const sl = [0, 1, 2].map(i => { const ww = i < 2 ? P.weapons[i] : null; const nm = i === 2 ? t('knife') : ww ? wname(ww.id) : '—'; const k = i === 2 ? 'Q' : String(i + 1); return `<div class="slot ${P.cur === i ? 'on' : ''} ${ww && ww.mythic || (i === 2 && P.knife.mythic) ? 'myth' : ''}"><i>${k}</i>${nm}</div>`; }).join('');
    this.set('slots', sl, 'h');
    // floor / room
    const r = G.curRoom, L = G.L;
    this.set('floor-lbl', `${isEndless() ? '∞ ' : ''}${t('floor_n', G.run.floor)} · ${floorName(G.run.floor)}`);
    const cleared = L.rooms.filter(q => (q.type === 'combat' || q.type === 'exit') && q.state === 'cleared').length, totalC = L.rooms.filter(q => q.type === 'combat' || q.type === 'exit').length;
    const c = G.combatRoom;
    let rlb = t('rooms_cleared', cleared, totalC);
    if (c) {
      const left = (c.total - c.spawned) + aliveInRoom();
      if (c.gen && c.defCap && c.gen.hp > 0) rlb = t('hud_defend', Math.ceil(Math.max(0, c.defT)), Math.ceil(c.gen.hp / c.gen.maxHp * 100));
      else if (c.gen && c.gen.hp <= 0) rlb = t('hud_gen_lost', aliveInRoom());
      else if (c.courier && !c.courier.dead) rlb = t('hud_hunt', Math.ceil(Math.max(0, c.huntT)), left);
      else rlb = (c.variant ? VAR_ICON[c.variant] + ' ' + t('var_' + c.variant) + ' · ' : '') + t('enemies_left', left);
    }
    this.set('room-lbl', rlb);
    this.set('room-lbl', c ? 'combat' : '', 'c');
    // crosshair
    let gap = 6;
    if (w && P.cur !== 2) { const st = wstat(w); gap = 4 + (st.spread + W.bloom) * (W.ads > 0.5 ? 0.25 : 1) * 4 * (Math.hypot(P.vx, P.vz) > 1.5 ? 1.4 : 1); }
    gap = Math.round(clamp(gap, 3, 60));
    if (this.cache.gap !== gap) { this.cache.gap = gap; $('xhair').style.setProperty('--g', gap + 'px'); }
    const xo = 1; // Nexora: crosshair tetap tampil saat ADS (titik merah + crosshair rapat) if (this.cache.xo !== xo) { this.cache.xo = xo; $('xhair').style.opacity = xo; }   // v1.4: the red dot replaces the crosshair while aiming
    // prompt
    let pr = '';
    if (G.state === 'playing') { const s = findStation(); if (s) { const p = stationPrompt(s); if (p) pr = `<span class="${p.cost > P.points ? 'no' : ''}">${p.text}</span>`; } }
    this.set('prompt', pr, 'h');
    // perks
    const pk = Object.keys(P.perks).map(id => { const p = PERKS.find(q => q.id === id); return p.legend ? `<span class="lg" title="${t('perk_' + id)}">${p.icon}</span>` : `<span title="${t('perk_' + id)}">${p.icon}<sup>${P.perks[id]}</sup></span>`; }).join('');
    this.set('perk-icons', pk, 'h');
    // minimap
    this.mapT = (this.mapT || 0) - dt; if (this.mapT <= 0) { this.mapT = 0.1; this.drawMap($('minimap'), 150, false); if ($('bigmap').style.display === 'block') this.drawMap($('bigmap'), 520, true); }
    // v1.2 kit: grenades / kick / dodge readiness
    const gm = grenadeMax(), gn = P.gren == null ? gm : P.gren;
    let pips = ''; for (let i = 0; i < gm; i++) pips += `<i class="${i < gn ? 'on' : ''}"></i>`;
    const gT = gn < gm && P.grenT > 0 ? ` ${Math.ceil(P.grenT)}s` : '';
    this.set('k-gren', `<b>G</b>${t('kit_gren')}<span class="pips2">${pips}</span>${gT}`, 'h'); this.set('k-gren', gn > 0 ? 'rdy' : '', 'c');
    this.set('k-kick', `<b>F</b>${t('kit_kick')}`, 'h'); this.set('k-kick', W.kickCd > 0 ? '' : 'rdy', 'c');
    const dm = dodgeMax(), dn = P.dodgeN == null ? dm : P.dodgeN;
    let dp = ''; if (dm > 1) { dp = '<span class="pips2">'; for (let i = 0; i < dm; i++) dp += `<i class="${i < dn ? 'on' : ''}"></i>`; dp += '</span>'; }
    this.set('k-dodge', `<b>C</b>${t('kit_dodge')}${dp}`, 'h'); this.set('k-dodge', dn <= 0 || P.stam < CFG.dodge.stam ? '' : 'rdy', 'c');
    // combo
    const cb = G.combo, cbOn = cb && cb.t > 0 && cb.n >= 2;
    if (cbOn) {
      const el = $('combo'); el.style.display = 'block'; el.className = comboMult() >= CFG.combo.max ? 'hot' : '';
      el.querySelector('.n').textContent = t('combo_n', cb.n); el.querySelector('.m').textContent = '×' + comboMult().toFixed(1) + ' ' + t('combo_pts');
      el.querySelector('.cb i').style.width = (cb.t / CFG.combo.window * 100) + '%';
    } else if (this.cache.combo !== 0) $('combo').style.display = 'none';
    this.cache.combo = cbOn ? 1 : 0;
    // boss
    if (this.bossE) {
      const bs = bossStatus();
      if (bs) { $('boss-fill').style.width = clamp(bs.frac * 100, 0, 100) + '%'; this.set('boss-nm', bs.name); this.set('boss-st', bs.st); $('boss').classList.toggle('shield', bs.shield); }
      else if (this.bossE.dead) this.bossBar(null);
    }
  },
  drawMap(cv, size, big) {
    const g = cv.getContext('2d'), L = G.L, N = CFG.gridN, cs = size / N, P = G.P;
    g.clearRect(0, 0, size, size); g.fillStyle = 'rgba(5,8,8,0.72)'; g.fillRect(0, 0, size, size);
    const known = new Set(); for (const r of L.rooms) if (r.visited) { known.add(r.id); for (const o of r.links) known.add(o); }
    // links
    g.strokeStyle = '#6a6a5a'; g.lineWidth = big ? 6 : 3;
    for (const d of L.doors) { const a = L.rooms[d.a], b = L.rooms[d.b]; if (!known.has(a.id) || !known.has(b.id)) continue; g.beginPath(); g.moveTo((a.gx + 0.5) * cs, (a.gy + 0.5) * cs); g.lineTo((b.gx + 0.5) * cs, (b.gy + 0.5) * cs); g.stroke(); }
    for (const r of L.rooms) {
      if (!known.has(r.id)) continue;
      const x = r.gx * cs + cs * 0.14, y = r.gy * cs + cs * 0.14, s = cs * 0.72;
      g.fillStyle = r.visited ? '#1c2422' : '#0e1312'; g.fillRect(x, y, s, s);
      if (big && G.state === 'travel' && canTravelTo(r)) { g.fillStyle = r.id === G.travelHover ? 'rgba(56,200,232,0.55)' : 'rgba(56,200,232,0.16)'; g.fillRect(x, y, s, s); }
      g.strokeStyle = roomColorHex(r); g.lineWidth = big ? 3 : 2; g.strokeRect(x, y, s, s);
      const ic = { armory: 'A', bench: 'W', merchant: '$', shrine: '★', exit: '▼', start: 'S' }[r.type];
      if (ic) { g.fillStyle = roomColorHex(r); g.font = `bold ${Math.round(cs * 0.36)}px sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(ic, x + s / 2, y + s / 2); }
      if (r.variant && r.state !== 'cleared') { g.fillStyle = '#ffd65a'; g.font = `bold ${Math.round(cs * (big ? 0.26 : 0.3))}px sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(VAR_ICON[r.variant], x + s * 0.78, y + s * 0.24); }
    }
    // player
    const px = P.x / CFG.cell * cs, py = P.z / CFG.cell * cs, a = -P.yaw - Math.PI / 2 + Math.PI;
    g.save(); g.translate(px, py); g.rotate(Math.atan2(-Math.cos(P.yaw), -Math.sin(P.yaw)));
    g.fillStyle = '#fff'; g.beginPath(); const k = big ? 11 : 6; g.moveTo(k, 0); g.lineTo(-k * 0.7, k * 0.6); g.lineTo(-k * 0.7, -k * 0.6); g.closePath(); g.fill(); g.restore();
    if (big) { g.fillStyle = '#ccc'; g.font = 'bold 16px sans-serif'; g.textAlign = 'left'; g.fillText(`${isEndless() ? '∞ ' : ''}${t('floor_n', G.run.floor)} · ${floorName(G.run.floor)} · ${t('seed')} ${G.run.seed}`, 10, size - 12); }
  },
  labels(arr) {
    const box = $('labels');
    while (box.children.length < arr.length) { const d = document.createElement('div'); box.appendChild(d); }
    for (let i = 0; i < box.children.length; i++) {
      const el = box.children[i], a = arr[i];
      if (!a) { if (el.style.display !== 'none') el.style.display = 'none'; continue; }
      if (el.style.display !== 'block') el.style.display = 'block'; const cl = 'wl ' + a.cls; if (el.className !== cl) el.className = cl;
      el.style.transform = 'translate(' + a.x.toFixed(2) + 'vw,' + a.y.toFixed(2) + 'vh) translate(-50%,-50%)'; el.style.opacity = a.o.toFixed(2);   // v1.7: transform = no page layout
      if (el.textContent !== a.text) el.textContent = a.text;
    }
  },
  toast(msg, cls, dur) {
    const box = $('toasts'); const d = document.createElement('div'); d.className = 'toast ' + (cls || ''); d.textContent = msg; box.appendChild(d);
    while (box.children.length > 4) box.removeChild(box.firstChild);
    setTimeout(() => { d.classList.add('out'); setTimeout(() => d.remove(), 400); }, (dur || 2) * 1000);
  },
  hitmark(kind) { const h = $('hitm'); h.className = ''; void h.offsetWidth; h.className = kind; },
  pointsPop(n) { const p = $('pts-pop'); p.textContent = '+' + n; p.className = ''; void p.offsetWidth; p.className = 'go'; },
  dirHit(a) {
    const d = document.createElement('div'); d.className = 'dh'; d.style.transform = `translate(-50%,-50%) rotate(${-a}rad)`; $('dirhit').appendChild(d);
    setTimeout(() => d.remove(), 900);
  },
  bossBar(e) {
    this.bossE = e; const b = $('boss');
    if (!e) { b.style.display = 'none'; return; }
    b.style.display = 'block'; const bs = bossStatus(); b.querySelector('.nm').textContent = bs ? bs.name : t('boss_name');
  },
  tutorial(step) {
    const el = $('tut');
    if (step < 0) { el.style.display = 'none'; return; }
    el.style.display = 'block'; el.innerHTML = `<b>${step + 1}/6</b> ${t('tut_' + step)}<small>${t('tut_skip')}</small>`;
  },
  dmgNum(x, y, z, v, head) {
    const n = this.nums.find(q => q.life <= 0) || this.nums[0];
    n.life = 0.7; n.x = x + rnd(-0.15, 0.15); n.y = y; n.z = z + rnd(-0.15, 0.15); n.el.textContent = Math.round(v); n.el.className = 'dn ' + (head ? 'head' : '');
  },
  updateNums(dt) {
    for (const n of this.nums) {
      if (n.life <= 0) { if (n.el.style.display !== 'none') n.el.style.display = 'none'; continue; }
      n.life -= dt; n.y += dt * 0.8;
      if (!SCN.view) continue;
      const v = mulVec4(SCN.view, n.x, n.y, n.z), c = mulVec4(SCN.proj, v[0], v[1], v[2]);
      if (c[3] <= 0.1) { n.el.style.display = 'none'; continue; }
      if (n.el.style.display !== 'block') n.el.style.display = 'block';
      n.el.style.transform = 'translate(' + ((c[0] / c[3] * 0.5 + 0.5) * 100).toFixed(2) + 'vw,' + ((0.5 - c[1] / c[3] * 0.5) * 100).toFixed(2) + 'vh) translate(-50%,-50%)'; n.el.style.opacity = Math.min(1, n.life * 3).toFixed(2);
    }
  },
};
function fmtTime(s) { s = Math.floor(s); const m = Math.floor(s / 60), r = s % 60; return m + ':' + String(r).padStart(2, '0'); }
STR.zh.dmg_line = '傷害 {0}×{1}　射速 {2}　彈匣 {3}'; STR.en.dmg_line = 'DMG {0}×{1}  RPM {2}  MAG {3}';
STR.zh.mythic_lbl = '神話'; STR.en.mythic_lbl = 'Mythic';
