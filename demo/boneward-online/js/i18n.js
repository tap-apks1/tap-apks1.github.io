'use strict';
// =====================================================================
//  Strings: Traditional Chinese (zh) / English (en)
// =====================================================================
const STR = {
  zh: {
    title_sub: '第一人稱  殭屍地城射擊', press: '按 ENTER 或點擊開始',
    m_continue: '繼續遊戲', m_new: '新遊戲', m_seed: '指定種子', m_settings: '設定', m_records: '紀錄', m_howto: '玩法說明', m_credits: '製作名單', m_back: '返回',
    cont_info: '第 {0} 層 · 種子 {1}', confirm_new: '已有進行中的存檔，開始新遊戲會覆蓋它。確定？', yes: '確定', no: '取消',
    seed_title: '輸入地圖種子', seed_hint: '英數字 1–12 碼。相同種子 = 相同地圖配置。', seed_go: '出發',
    s_lang: '語言 Language', s_sens: '滑鼠靈敏度', s_fov: '視野 FOV', s_master: '主音量', s_music: '音樂', s_sfx: '音效', s_shake: '畫面震動', s_pixel: '畫面濾鏡', s_invert: 'Y 軸反轉', s_dmg: '傷害數字', s_tut: '重新顯示新手教學', on: '開', off: '關', px_ps2: 'PS2 (360p)', px_hd: '清晰 (540p)', px_off: '原生解析度', done: '完成',
    r_runs: '遊玩次數', r_wins: '通關次數', r_best: '最深樓層', r_kills: '總擊殺', r_heads: '總爆頭', r_myth: '神話鍛造', r_time: '最快通關', r_reset: '清除紀錄', r_reset_q: '確定清除所有紀錄與存檔？',
    floor_1: '維修隧道', floor_2: '隔離病房', floor_3: '冷凍停屍間', floor_4: '灰燼鑄造廠', floor_5: '骸骨聖堂',
    floor_n: '第 {0} 層', seed: '種子', click_begin: '點擊畫面開始', loading: '生成中…',
    pause: '暫停', resume: '繼續', quit: '回到標題', quit_note: '進度保存在本層開始時。',
    hp: '生命', pts: '點數', wave2: '第二波！', enemies_left: '剩餘 {0}', rooms_cleared: '已清除 {0}/{1}',
    room_locked: '房門鎖上了 — 殺光牠們！', room_clear: '房間清除 +{0}', lift_ready: '升降機已啟動 — 前往出口！', boss_warn: '腐冠巨像 甦醒了', boss_name: '腐冠巨像', boss_summon: '巨像召喚了屍群！',
    room_armory: '軍械庫：用點數購買槍枝', room_bench: '工作台：升級手上的武器', room_merchant: '黑市商人', room_shrine: '神話祭壇：將滿級武器神話化', merchant_hello: '「骨幣帶夠了嗎？我這兒有好貨。」',
    pick_hp: '+{0} 生命', pick_ammo: '補充彈藥', no_ammo: '彈藥耗盡！', empty_hint: '沒子彈了 — 用小刀 [Q] 殺殭屍取得彈藥包', second_wind: '第二口氣！你撐住了',
    p_buy: '[E] 購買 {0}  ◆{1}', p_replace: '（將替換 {0}）', p_refill: '[E] 補滿 {0} 彈藥  ◆{1}', p_upgrade: '[E] 升級 {0} 至 Lv{1}  ◆{2}', p_maxlv: '{0} 已達最高等級',
    p_mythic: '[E] 神話化 {0}  ◆{1}', p_need_lv3: '{0} 需要先升到 Lv3 才能神話化', p_already_myth: '{0} 已是神話武器', p_trade: '[E] 交易', p_lift: '[E] 搭升降機前往第 {0} 層', p_lift_locked: '升降機未啟動：先清除此房',
    no_points: '點數不足', ammo_full: '彈藥已滿', refilled: '彈藥已補滿', upgraded: '{0} 升級到 Lv{1}', mythic_done: '神話鍛造完成：{0}', got_weapon: '取得 {0}', already_own: '你已經有這把槍了',
    lbl_ammo: '彈藥', lbl_bench: '工作台', lbl_shrine: '神話祭壇', lbl_merchant: '黑市商人', lbl_lift_on: '▲ 升降機 啟動', lbl_lift_off: '升降機 鎖定',
    knife: '戰術小刀', perk_title: '選擇一項強化', perk_hint: '點擊或按 1 / 2 / 3', perk_got: '獲得強化：{0}', stacks: '層數 {0}/{1}',
    shop_title: '黑市商人', shop_close: '離開 [E/Esc]', shop_sold: '售完', shop_left: '剩 {0}', shop_medkit: '急救包', shop_medkit_d: '回復 {0} 生命', shop_ammo: '彈藥箱', shop_ammo_d: '所有槍枝備彈補滿', shop_perk: '強化代幣', shop_perk_d: '立即從 3 項強化中選 1',
    res_dead: '你倒下了', res_win: '你活著離開了骸域', res_floor: '到達樓層', res_rooms: '清除房間', res_kills: '擊殺', res_heads: '爆頭', res_knife: '小刀擊殺', res_myth: '神話鍛造', res_pts: '獲得點數', res_time: '時間', res_acc: '命中率', res_seed: '種子', new_best: '新紀錄！',
    retry: '同種子再挑戰', new_run: '新遊戲', to_title: '回到標題',
    tut_0: '移動：WASD　衝刺：Shift　跳躍：Space（先點擊畫面鎖定滑鼠）', tut_1: '射擊：滑鼠左鍵　瞄準：右鍵（對牆開 3 槍試試）', tut_2: '換彈：R', tut_3: '切換小刀：Q 或 3　快速揮刀：V　（另有 F 踢擊、G 手榴彈、C 閃避）',
    tut_4: '互動：E（站在工作台、軍械庫、商人前）。Tab 看地圖，M 可快速移動到已清除的房間。走進有紅燈的房間開始戰鬥', tut_5: '清光房內殭屍即可開門，並從 3 項強化中選 1', tut_done: '教學完成，祝你好運！', tut_skip: '（Enter 跳過教學）',
    howto: `<h3>目標</h3><p>穿越 5 層隨機生成的地下設施，在最後一層擊敗「腐冠巨像」。</p>
<h3>核心循環</h3><p>進入紅燈房間 → 房門鎖上、殭屍分兩波出現 → 全滅開門，獲得點數與強化三選一 → 用點數在<b>軍械庫</b>買槍、在<b>工作台</b>升級、在<b>神話祭壇</b>神話化、在<b>黑市商人</b>買稀有槍 → 清除出口房，搭升降機下樓。</p>
<h3>門燈顏色（顯示門後房間）</h3><p><span style="color:#d23a2a">紅</span> 未清除戰鬥房　<span style="color:#4fbf5a">綠</span> 已清除　<span style="color:#38c8e8">青</span> 軍械庫　<span style="color:#ff9a2e">橙</span> 工作台　<span style="color:#b46cff">紫</span> 商人　<span style="color:#ffcc33">金</span> 神話祭壇　<span style="color:#ff4040">深紅</span>/<span style="color:#7dff7a">亮綠</span> 出口（未/已啟動）</p>
<h3>彈藥與補血</h3><p>子彈有限。殭屍死亡時有機率掉落彈藥包或急救包，每清除一間房也會掉落補給。沒子彈時用小刀（Q）。</p>
<h3>操作</h3><p>WASD 移動｜滑鼠 視角｜左鍵 射擊｜右鍵 瞄準｜R 換彈｜1/2 槍枝｜Q/3 小刀｜V 快速揮刀｜F 踢擊｜G 手榴彈｜C 或連按兩下方向鍵 閃避｜E 互動｜Shift 衝刺｜Space 跳｜Tab 按住看地圖｜M 地圖快速移動｜Esc 暫停</p>
<h3>存檔</h3><p>每進入新樓層自動存檔。中途離開會從該層開頭繼續。死亡會刪除本局存檔（紀錄保留）。</p>`,
    credits: `<p><b>BONEWARD 骸域</b> v${GAME_VERSION}</p><p>原創設計、程式、美術與音效：全部以程式即時生成，無任何外部素材。</p><p>渲染：自製 WebGL 引擎（PS2 風格低解析、抖色、頂點抖動）</p><p>音效／音樂：WebAudio 即時合成</p><p>感謝遊玩！</p>`,
  },
  en: {
    title_sub: 'A first-person zombie dungeon shooter', press: 'Press ENTER or click to start',
    m_continue: 'Continue', m_new: 'New Run', m_seed: 'Seeded Run', m_settings: 'Settings', m_records: 'Records', m_howto: 'How to Play', m_credits: 'Credits', m_back: 'Back',
    cont_info: 'Floor {0} · Seed {1}', confirm_new: 'A run in progress will be overwritten. Start a new run?', yes: 'Yes', no: 'Cancel',
    seed_title: 'Enter a map seed', seed_hint: '1–12 letters/digits. Same seed = same map layout.', seed_go: 'Descend',
    s_lang: 'Language 語言', s_sens: 'Mouse sensitivity', s_fov: 'Field of view', s_master: 'Master volume', s_music: 'Music', s_sfx: 'Sound effects', s_shake: 'Screen shake', s_pixel: 'Screen filter', s_invert: 'Invert Y', s_dmg: 'Damage numbers', s_tut: 'Replay tutorial', on: 'On', off: 'Off', px_ps2: 'PS2 (360p)', px_hd: 'Crisp (540p)', px_off: 'Native', done: 'Done',
    r_runs: 'Runs', r_wins: 'Victories', r_best: 'Deepest floor', r_kills: 'Total kills', r_heads: 'Total headshots', r_myth: 'Mythics forged', r_time: 'Fastest victory', r_reset: 'Reset records', r_reset_q: 'Erase all records and the saved run?',
    floor_1: 'Maintenance Tunnels', floor_2: 'Isolation Ward', floor_3: 'Cold Morgue', floor_4: 'Ash Foundry', floor_5: 'Bone Cathedral',
    floor_n: 'FLOOR {0}', seed: 'Seed', click_begin: 'Click to begin', loading: 'Generating…',
    pause: 'Paused', resume: 'Resume', quit: 'Quit to Title', quit_note: 'Progress is saved at the start of this floor.',
    hp: 'HP', pts: 'Points', wave2: 'Second wave!', enemies_left: '{0} left', rooms_cleared: 'Cleared {0}/{1}',
    room_locked: 'The doors seal shut — kill them all!', room_clear: 'Room cleared +{0}', lift_ready: 'Lift online — head for the exit!', boss_warn: 'The Rotcrown Colossus awakens', boss_name: 'Rotcrown Colossus', boss_summon: 'The Colossus calls the horde!',
    room_armory: 'Armory: buy guns with points', room_bench: 'Workbench: upgrade the weapon in hand', room_merchant: 'Black-market Merchant', room_shrine: 'Mythic Shrine: ascend a max-level weapon', merchant_hello: '"Brought enough bone-coin? I\'ve got the good iron."',
    pick_hp: '+{0} HP', pick_ammo: 'Ammo restocked', no_ammo: 'Out of ammo!', empty_hint: 'No bullets — use the knife [Q] and kill zombies for ammo packs', second_wind: 'Second Wind! You held on',
    p_buy: '[E] Buy {0}  ◆{1}', p_replace: ' (replaces {0})', p_refill: '[E] Refill {0} ammo  ◆{1}', p_upgrade: '[E] Upgrade {0} to Lv{1}  ◆{2}', p_maxlv: '{0} is max level',
    p_mythic: '[E] Make {0} MYTHIC  ◆{1}', p_need_lv3: '{0} must reach Lv3 before it can become Mythic', p_already_myth: '{0} is already Mythic', p_trade: '[E] Trade', p_lift: '[E] Ride the lift to floor {0}', p_lift_locked: 'Lift offline: clear this room first',
    no_points: 'Not enough points', ammo_full: 'Ammo already full', refilled: 'Ammo refilled', upgraded: '{0} upgraded to Lv{1}', mythic_done: 'Mythic forged: {0}', got_weapon: 'Got {0}', already_own: 'You already own this gun',
    lbl_ammo: 'ammo', lbl_bench: 'WORKBENCH', lbl_shrine: 'MYTHIC SHRINE', lbl_merchant: 'MERCHANT', lbl_lift_on: '▲ LIFT ONLINE', lbl_lift_off: 'LIFT LOCKED',
    knife: 'Combat Knife', perk_title: 'Choose an upgrade', perk_hint: 'Click or press 1 / 2 / 3', perk_got: 'Upgrade: {0}', stacks: 'Stack {0}/{1}',
    shop_title: 'Black-market Merchant', shop_close: 'Leave [E/Esc]', shop_sold: 'SOLD', shop_left: '{0} left', shop_medkit: 'Med Kit', shop_medkit_d: 'Restore {0} HP', shop_ammo: 'Ammo Crate', shop_ammo_d: 'Fill reserve ammo of all guns', shop_perk: 'Upgrade Token', shop_perk_d: 'Pick 1 of 3 upgrades now',
    res_dead: 'YOU FELL', res_win: 'YOU ESCAPED THE BONEWARD', res_floor: 'Floor reached', res_rooms: 'Rooms cleared', res_kills: 'Kills', res_heads: 'Headshots', res_knife: 'Knife kills', res_myth: 'Mythics forged', res_pts: 'Points earned', res_time: 'Time', res_acc: 'Accuracy', res_seed: 'Seed', new_best: 'NEW RECORD!',
    retry: 'Retry same seed', new_run: 'New Run', to_title: 'Title',
    tut_0: 'Move: WASD   Sprint: Shift   Jump: Space (click the screen to capture the mouse)', tut_1: 'Shoot: Left mouse   Aim: Right mouse (fire 3 shots at a wall)', tut_2: 'Reload: R', tut_3: 'Knife: Q or 3   Quick slash: V   (also: F kick, G grenade, C dodge)',
    tut_4: 'Interact: E (at the workbench, armory or merchant). Tab shows the map, M fast-travels to cleared rooms. Enter a room with a RED door lamp to fight', tut_5: 'Kill every zombie inside to unlock the doors and pick 1 of 3 upgrades', tut_done: 'Tutorial complete. Good luck!', tut_skip: '(Enter skips the tutorial)',
    howto: `<h3>Goal</h3><p>Descend through 5 randomly generated floors and destroy the Rotcrown Colossus on the last one.</p>
<h3>Core loop</h3><p>Enter a red-lamp room → doors lock, zombies rise in two waves → wipe them out for points and a 1-of-3 upgrade → spend points at the <b>Armory</b> (guns), <b>Workbench</b> (levels), <b>Mythic Shrine</b> (ascension) and <b>Merchant</b> (rare guns) → clear the exit room and ride the lift down.</p>
<h3>Door lamp colours (show the room behind the door)</h3><p><span style="color:#d23a2a">Red</span> uncleared fight · <span style="color:#4fbf5a">Green</span> cleared · <span style="color:#38c8e8">Cyan</span> Armory · <span style="color:#ff9a2e">Orange</span> Workbench · <span style="color:#b46cff">Purple</span> Merchant · <span style="color:#ffcc33">Gold</span> Shrine · <span style="color:#ff4040">Crimson</span>/<span style="color:#7dff7a">Bright green</span> Exit (locked/online)</p>
<h3>Ammo & health</h3><p>Bullets are limited. Zombies may drop ammo packs or med packs, and every cleared room drops supplies. Out of bullets? Knife them (Q).</p>
<h3>Controls</h3><p>WASD move | Mouse look | LMB fire | RMB aim | R reload | 1/2 guns | Q/3 knife | V quick slash | F kick | G grenade | C or double-tap a direction: dodge | E interact | Shift sprint | Space jump | Tab (hold) map | M fast travel | Esc pause</p>
<h3>Saving</h3><p>The game autosaves when you arrive on a new floor. Quitting mid-floor resumes from that floor's start. Dying deletes the run save (records are kept).</p>`,
    credits: `<p><b>BONEWARD</b> v${GAME_VERSION}</p><p>Original design, code, art and audio — everything is generated procedurally at runtime; no external assets.</p><p>Rendering: custom WebGL engine (PS2-style low resolution, dithering, vertex jitter)</p><p>Audio & music: synthesized live with WebAudio</p><p>Thanks for playing!</p>`,
  },
};

const WNAME = {
  p9:      ['P9 勤務手槍', 'P9 Service Pistol'], bulldog: ['鬥牛犬 左輪', 'Bulldog Revolver'], vx: ['VX 衝鋒槍', 'VX-9 SMG'], scatter: ['散彈泵動槍', 'Scattergun'],
  kestrel: ['紅隼 突擊步槍', 'Kestrel AR'], longbow: ['長弓 精確步槍', 'Longbow DMR'], thumper: ['重鎚 自動散彈', 'Thumper Auto-Shotgun'], hammer: ['鐵鎚 輕機槍', 'Hammer LMG'],
  arc: ['電弧投射器', 'Arc Caster'], vipers: ['雙蝰蛇', 'Twin Vipers'], grave: ['墓穴榴彈砲', 'Grave Launcher'], rail: ['軌道尖樁', 'Railspike'],
};
const MNAME = {
  p9: ['聖光', 'Halo'], bulldog: ['審判', 'Judgement'], vx: ['黃蜂', 'Hornet'], scatter: ['龍息', "Dragon's Breath"], kestrel: ['喚雷者', 'Stormcaller'], longbow: ['天譴', 'Wrath'],
  thumper: ['掘墓人', 'Gravedigger'], hammer: ['利維坦', 'Leviathan'], arc: ['雷神', 'Thunderlord'], vipers: ['九頭蛇', 'Hydra'], grave: ['天災', 'Cataclysm'], rail: ['神之樁', 'Godspike'], knife: ['幽魂之刃', 'Wraith Edge'],
};
const MDESC = {
  p9: ['彈匣每秒自動回復 3 發（停火 0.6 秒後）＋穿透 1', 'Mag regenerates 3 rounds/s after 0.6s without firing + pierce 1'],
  bulldog: ['命中處爆炸（半徑 2.5m，60% 傷害）', 'Hits explode (2.5m radius, 60% damage)'],
  vx: ['燃燒：每秒 20 傷害，持續 3 秒', 'Burn: 20 dmg/s for 3s'],
  scatter: ['彈丸 10→14，附加燃燒每秒 25（3 秒）', 'Pellets 10→14 + burn 25 dmg/s (3s)'],
  kestrel: ['連鎖閃電跳 2 個目標（50% 傷害，6m）', 'Chain lightning to 2 targets (50% dmg, 6m)'],
  longbow: ['無限穿透，爆頭倍率 ×3', 'Infinite pierce, headshot multiplier ×3'],
  thumper: ['每顆彈丸小爆炸（1.5m，35% 傷害）', 'Every pellet bursts (1.5m, 35% dmg)'],
  hammer: ['彈匣容量 ×2，燃燒每秒 15（2 秒）', 'Magazine ×2, burn 15 dmg/s (2s)'],
  arc: ['連鎖 5 個目標（80% 傷害，9m）', 'Chains to 5 targets (80% dmg, 9m)'],
  vipers: ['連鎖 1 個目標（50%）＋穿透 1', 'Chains to 1 target (50%) + pierce 1'],
  grave: ['爆炸後散出 3 顆子母彈（2.5m，50% 傷害）', 'Explosion releases 3 bomblets (2.5m, 50% dmg)'],
  rail: ['沿途命中點爆炸（3m，50% 傷害）', 'Every hit explodes (3m, 50% dmg)'],
  knife: ['距離 +0.8m、可同時砍 5 隻、擊殺回 5 生命、揮砍放出 6m 刀氣（50%）', '+0.8m reach, hits 5 targets, kills heal 5 HP, slash wave 6m (50%)'],
};
const PERKTXT = {
  hollow: [['空尖彈', '槍枝傷害 +10%'], ['Hollow Points', '+10% gun damage']],
  quick: [['快手', '換彈速度 +15%'], ['Quick Hands', '+15% reload speed']],
  pockets: [['深口袋', '最大備彈 +20%'], ['Deep Pockets', '+20% max reserve ammo']],
  hide: [['鐵皮', '最大生命 +20 並回復 20'], ['Iron Hide', '+20 max HP and heal 20']],
  fleet: [['疾行', '移動速度 +8%'], ['Fleet Foot', '+8% move speed']],
  leech: [['吸血彈', '爆頭擊殺回復 2 生命'], ['Leech Rounds', 'Headshot kills heal 2 HP']],
  scav: [['拾荒者', '彈藥包掉落率 +4%'], ['Scavenger', '+4% ammo pack drop chance']],
  medic: [['軍醫', '急救包掉落率 +3%'], ['Medic', '+3% med pack drop chance']],
  edge: [['利刃', '小刀傷害 +25%'], ['Keen Edge', '+25% knife damage']],
  wide: [['橫掃', '小刀範圍與角度 +20%'], ['Wide Swing', '+20% knife reach and arc']],
  blood: [['血刃', '小刀擊殺回復 4 生命'], ['Blood Blade', 'Knife kills heal 4 HP']],
  bounty: [['賞金', '獲得點數 +15%'], ['Bounty', '+15% points earned']],
  steady: [['穩定', '後座力與擴散 ×0.8'], ['Steady Aim', 'Recoil and spread ×0.8']],
  trigger: [['扳機狂', '射速 +10%'], ['Trigger Happy', '+10% fire rate']],
  second: [['第二口氣', '每層一次：致命傷改為保留 1 生命並無敵 2 秒'], ['Second Wind', 'Once per floor: survive a lethal hit at 1 HP + 2s invulnerable']],
  head: [['獵頭', '爆頭傷害 +25%'], ['Headhunter', '+25% headshot damage']],
  plate: [['護甲板', '受到傷害 -8%'], ['Armor Plates', '-8% damage taken']],
};

// ---- v1.1: endless mode & permanent upgrades ----
Object.assign(STR.zh, {
  m_endless: '無盡模式', endless_sub: '樓層無限延續，每 5 層一隻頭目', best_endless: '最高紀錄：第 {0} 層', mode_endless: '∞ 無盡模式',
  endless_boss_floor: '⚠ 頭目樓層', boss_down: '頭目倒下！額外點數入袋',
  m_upgrades: '永久升級', shards: '骨晶', up_hint: '每局結束（死亡或通關）都會依表現獲得骨晶，用來永久強化之後的每一局。',
  up_max: '已滿級', up_refund: '全部重置（退還骨晶）', up_refund_q: '重置所有永久升級並全額退還骨晶？', up_refunded: '已退還 ◇{0}', up_bought: '永久升級：{0}',
  up_vital: '強韌', upd_vital: '最大生命 +10 / 級',
  up_funds: '啟動資金', upd_funds: '每局開始時 +150 點數 / 級',
  up_belt: '彈藥帶', upd_belt: '最大備彈與初始備彈 +10% / 級',
  up_smith: '槍匠人脈', upd_smith: '工作台與神話祭壇費用 −8% / 級',
  up_scrounge: '拾荒本能', upd_scrounge: '彈藥包掉落率 +2% / 級',
  up_medkit: '戰地醫療', upd_medkit: '急救包回復量 +5 / 級',
  up_veteran: '老兵', upd_veteran: '所有槍枝與小刀傷害 +4% / 級',
  up_lucky: '幸運星', upd_lucky: '強化選擇由 3 選 1 變成 4 選 1',
  up_swift: '輕裝', upd_swift: '移動速度 +4% / 級',
  up_hands: '快手', upd_hands: '換彈速度 +8% / 級',
  up_guard: '護甲內襯', upd_guard: '受到的傷害 −5% / 級',
  up_lungs: '肺活量', upd_lungs: '衝刺耐力消耗 −12% / 級',
  up_nader: '爆破手', upd_nader: '手榴彈充能時間 −10% / 級',
  up_greed: '貪婪', upd_greed: '獲得的所有點數 +5% / 級',
  up_scholar: '骨學者', upd_scholar: '每局獲得的骨晶 +10% / 級',
  up_arsenal: '私藏軍火', upd_arsenal: '每局開始時多帶一把槍（鬥牛犬 / VX / 散彈槍，依種子決定）',
  up_kit: '行囊', upd_kit: '每局開始時隨機獲得 1 個強化（依種子決定）',
  up_phoenix: '不死鳥', upd_phoenix: '每局一次：死亡時改為以 40% 生命站起，並無敵 3 秒',
  phoenix_up: '🔥 不死鳥！你從死亡中站了起來',
  demo_tag: '試玩版：第 1–5 層、8 種永久升級', demo_full: '完整版：15 層、三種頭目、無盡模式、18 種永久升級、Windows 下載版', demo_win: '你打完試玩版了！完整版還有第 6–15 層、雙生屍王與爆蝕巨像、無盡模式和 18 種永久升級。', start_gifts: '開局獲得：{0}',
  res_endless: '無盡之旅結束', res_mode: '模式', res_bosses: '擊敗頭目', res_shards: '獲得骨晶 ◇{0}　（持有 ◇{1}）', new_best_endless: '無盡模式新紀錄！',
  r_endless: '無盡最高樓層', r_shards: '累計骨晶', perk_hint: '點擊或按數字鍵選擇',
});
Object.assign(STR.en, {
  m_endless: 'Endless Mode', endless_sub: 'Floors never end. A boss every 5 floors', best_endless: 'Best: floor {0}', mode_endless: '∞ Endless',
  endless_boss_floor: '⚠ BOSS FLOOR', boss_down: 'Boss down! Bonus points earned',
  m_upgrades: 'Upgrades', shards: 'Bone Shards', up_hint: 'Every run (win or lose) pays out Bone Shards based on how you did. Spend them on permanent upgrades for all future runs.',
  up_max: 'MAX', up_refund: 'Reset all (refund shards)', up_refund_q: 'Reset every permanent upgrade and refund all shards?', up_refunded: 'Refunded ◇{0}', up_bought: 'Upgrade bought: {0}',
  up_vital: 'Vitality', upd_vital: '+10 max HP per level',
  up_funds: 'Seed Money', upd_funds: 'Start every run with +150 points per level',
  up_belt: 'Bandolier', upd_belt: '+10% max and starting reserve ammo per level',
  up_smith: 'Gunsmith Contacts', upd_smith: 'Workbench and Shrine costs −8% per level',
  up_scrounge: 'Scrounger', upd_scrounge: '+2% ammo pack drop chance per level',
  up_medkit: 'Field Medic', upd_medkit: 'Med packs heal +5 per level',
  up_veteran: 'Veteran', upd_veteran: '+4% damage for all guns and the knife per level',
  up_lucky: 'Lucky Star', upd_lucky: 'Upgrade picks offer 4 choices instead of 3',
  up_swift: 'Light Kit', upd_swift: '+4% move speed per level',
  up_hands: 'Quick Hands', upd_hands: '+8% reload speed per level',
  up_guard: 'Padded Vest', upd_guard: '−5% damage taken per level',
  up_lungs: 'Iron Lungs', upd_lungs: '−12% sprint stamina drain per level',
  up_nader: 'Demolitionist', upd_nader: '−10% grenade recharge time per level',
  up_greed: 'Greed', upd_greed: '+5% to all points earned per level',
  up_scholar: 'Bone Scholar', upd_scholar: '+10% Bone Shards from every run per level',
  up_arsenal: 'Hidden Stash', upd_arsenal: 'Start every run with a second gun (Bulldog / VX-9 / Scattergun, set by the seed)',
  up_kit: 'Field Pack', upd_kit: 'Start every run with 1 random upgrade (set by the seed)',
  up_phoenix: 'Phoenix', upd_phoenix: 'Once per run: instead of dying, get back up with 40% HP and 3s of invulnerability',
  phoenix_up: '🔥 PHOENIX! You rise from death',
  demo_tag: 'DEMO: floors 1–5, 8 permanent upgrades', demo_full: 'Full game: 15 floors, three bosses, Endless mode, 18 permanent upgrades, Windows download', demo_win: 'You beat the demo! The full game adds floors 6–15, the Twin Kings and the Blastborn Colossus, Endless mode and 18 permanent upgrades.', start_gifts: 'Starting gear: {0}',
  res_endless: 'THE DESCENT ENDS', res_mode: 'Mode', res_bosses: 'Bosses slain', res_shards: 'Bone Shards earned ◇{0}   (you have ◇{1})', new_best_endless: 'NEW ENDLESS RECORD!',
  r_endless: 'Endless best floor', r_shards: 'Total shards earned', perk_hint: 'Click or press a number key',
});
STR.zh.howto += `<h3>無盡模式</h3><p>樓層沒有盡頭：主題每 5 層循環，敵人每層持續變強，第 5、10、15… 層的出口是頭目（每 5 層更強）。擊敗頭目後可繼續往下。直到倒下為止，挑戰最深樓層。</p>
<h3>永久升級</h3><p>每局結束都會獲得「骨晶」：每 140 點數 1 顆、每深入一層 10 顆、通關 50 顆、無盡模式每擊敗一隻頭目 25 顆。在標題畫面的「永久升級」用骨晶購買永久強化，可隨時全額退還重配。</p>`;
STR.en.howto += `<h3>Endless mode</h3><p>The floors never end: themes cycle every 5 floors, zombies keep getting tougher, and the exits of floors 5, 10, 15… hold a boss that grows stronger each time. Beat it and keep descending — how deep can you go?</p>
<h3>Permanent upgrades</h3><p>Every run pays out Bone Shards: 1 per 140 points, 10 per floor descended, 50 for a victory and 25 per endless boss. Spend them under "Upgrades" on the title screen. You can reset and get a full refund at any time.</p>`;

// ---- v1.2: performance settings, pacing, new moves ----
Object.assign(STR.zh, {
  s_rscale: '渲染比例', s_light: '光照', li_vertex: 'PS2 頂點光（快）', li_pixel: '細緻像素光', s_fps: '顯示 FPS',
  kit_gren: '手榴彈', kit_kick: '踢擊', kit_dodge: '閃避', combo_n: '{0} 連殺', combo_pts: '點數',
  travel_tip: '點擊已清除的房間快速移動　（M / Esc 關閉）', travel_combat: '戰鬥中無法快速移動', travel_done: '已移動到：{0}',
  rt_start: '起點', rt_combat: '戰鬥房', rt_exit: '出口', rt_armory: '軍械庫', rt_bench: '工作台', rt_merchant: '黑市商人', rt_shrine: '神話祭壇',
  res_combo: '最高連殺',
});
Object.assign(STR.en, {
  s_rscale: 'Render scale', s_light: 'Lighting', li_vertex: 'PS2 vertex (fast)', li_pixel: 'Detailed per-pixel', s_fps: 'Show FPS',
  kit_gren: 'Grenade', kit_kick: 'Kick', kit_dodge: 'Dodge', combo_n: '{0} CHAIN', combo_pts: 'points',
  travel_tip: 'Click a cleared room to fast-travel   (M / Esc to close)', travel_combat: "Can't fast-travel during a fight", travel_done: 'Travelled to: {0}',
  rt_start: 'Start', rt_combat: 'Fight room', rt_exit: 'Exit', rt_armory: 'Armory', rt_bench: 'Workbench', rt_merchant: 'Merchant', rt_shrine: 'Mythic Shrine',
  res_combo: 'Best chain',
});
PERKTXT.demo = [['爆破專家', '手榴彈傷害 +30%，充能時間 −15%'], ['Demolitions', '+30% grenade damage, −15% recharge time']];
STR.zh.howto += `<h3>v1.2 新動作</h3><p><b>手榴彈 G</b>：最多 2 顆，每 12 秒充能 1 顆。會反彈，1.6 秒後或碰到殭屍時爆炸（半徑 4.5m，傷害隨樓層提高，不會炸傷自己）。<br>
<b>踢擊 F</b>：前方 2.2m 扇形，打斷殭屍攻擊並踢退、硬直 0.6 秒；踢撞到牆再多 40 傷害。頭目只受少量傷害、不會被踢退。冷卻 1.2 秒。<br>
<b>閃避 C 或連按兩下方向鍵</b>：0.22 秒衝刺並無敵，消耗 25 耐力，冷卻 2.5 秒。（不用 Ctrl，因為 Ctrl+W 會關閉瀏覽器分頁。）<br>
<b>打腳</b>：腿部累積受到最大生命 35%（巨漢 50%）的傷害，殭屍會倒地爬行，速度只剩 45%。<br>
<b>弱點</b>：吐酸者脖子上的酸囊、自爆者身上的發光膿包受到 ×2.5 傷害；打破自爆者的膿包會讓牠當場引爆。<br>
<b>連殺</b>：3 秒內接連擊殺可累積連殺，點數倍率 +0.1/次，最高 ×2。<br>
<b>快速移動 M</b>：非戰鬥時開啟地圖，點擊去過且已清除的房間即可傳送。</p>`;
STR.en.howto += `<h3>New in v1.2</h3><p><b>Grenade (G)</b>: hold up to 2, one recharges every 12 s. Bounces, explodes after 1.6 s or on touching a zombie (4.5 m radius, damage grows each floor, never hurts you).<br>
<b>Kick (F)</b>: 2.2 m cone in front. Interrupts attacks, knocks zombies back and staggers them for 0.6 s; slam one into a wall for +40 damage. Bosses take only a little damage and don't move. 1.2 s cooldown.<br>
<b>Dodge (C or double-tap a direction)</b>: 0.22 s invulnerable dash, costs 25 stamina, 2.5 s cooldown. (Not on Ctrl, because Ctrl+W closes the browser tab.)<br>
<b>Leg shots</b>: once a zombie's legs take 35% of its max HP (brutes 50%), it drops and crawls at 45% speed.<br>
<b>Weak spots</b>: the spitter's acid sac and the bomber's glowing pustules take ×2.5 damage; popping a bomber's pustule sets it off on the spot.<br>
<b>Chains</b>: kills less than 3 s apart build a chain worth +0.1× points each, up to ×2.<br>
<b>Fast travel (M)</b>: out of combat, open the map and click any visited, cleared room to go there.</p>`;

// ---- v1.3: performance, new enemies, elites, room variants, legendary perks ----
Object.assign(STR.zh, {
  li_vertex: 'PS2 頂點光（最快）', li_hybrid: '混合光（推薦）', li_pixel: '細緻像素光（高階顯卡）', s_dynres: '動態解析度', px_off: '原生（上限 1080p）',
  new_leaper: '新敵人：跳躍者 — 蹲低後會從遠處撲過來。看到牠蹲下就橫向閃避，或在半空中踢牠！',
  new_shield: '新敵人：盾甲巨屍 — 正面的鋼門擋得住子彈。繞到側面或背後打，或用踢擊把門踢開！',
  new_screamer: '新敵人：尖嘯者 — 尖叫會讓附近殭屍加速。優先擊殺！',
  new_burrower: '新敵人：潛地者 — 鑽進地下追你。地面隆起震動時快閃開！爆炸能把牠震出來。',
  new_elite: '菁英殭屍 — 身上發光、頭頂有晶體的殭屍帶有特殊詞綴，點數 ×2.5 並必定掉落補給。',
  var_blackout: '停電', var_toxic: '毒霧', var_defend: '防守發電機', var_hunt: '獵殺目標', var_hazards: '場景陷阱',
  vard_blackout: '只剩手電筒照明。清除點數 ×1.5', vard_toxic: '地上的綠色毒池會傷害你（殭屍不受影響）。清除點數 ×1.3',
  vard_defend: '撐過 45 秒並保住發電機，時間到電湧會清場。成功點數 ×2', vard_hunt: '一隻背寶箱的殭屍在逃跑，25 秒內殺掉牠拿寶箱！',
  vard_hazards: '射擊紅色油桶會爆炸，射擊黃色電箱可啟動電擊地板',
  var_power: '電力恢復', var_gen_lost: '發電機被摧毀！清光剩下的殭屍', var_gen_low: '發電機快撐不住了！', var_surge: '⚡ 電湧！房間清場',
  var_hunt_lost: '目標鑽進地底逃走了…', var_hunt_drop: '寶箱掉落了！去撿起來', var_chest: '寶箱：+{0} 點數、彈藥補滿、+{1} 生命',
  hud_defend: '⛨ 撐住 {0}s · 發電機 {1}%', hud_gen_lost: '⛨ 發電機已毀 · 剩餘 {0}', hud_hunt: '◎ 獵殺 {0}s · 剩餘 {1}',
  lbl_trap: '⚡ 射擊電箱啟動', lbl_gen: '⛨ 發電機', legend_tag: '傳說', res_elites: '菁英擊殺', r_elites: '菁英擊殺',
  perk_hint_legend: '出口房獎勵：傳說強化（每種限一次）',
});
Object.assign(STR.en, {
  li_vertex: 'PS2 vertex (fastest)', li_hybrid: 'Hybrid (recommended)', li_pixel: 'Detailed per-pixel (high-end GPU)', s_dynres: 'Dynamic resolution', px_off: 'Native (max 1080p)',
  new_leaper: 'NEW: Leaper — it crouches, then pounces from far away. Dodge sideways when it crouches, or kick it out of the air!',
  new_shield: 'NEW: Bulwark — its steel door stops bullets from the front. Flank it, or kick the door aside!',
  new_screamer: 'NEW: Screamer — its scream speeds up every zombie nearby. Kill it first!',
  new_burrower: 'NEW: Burrower — it tunnels toward you. When the ground shakes, move! Explosions dig it out.',
  new_elite: 'ELITES — glowing zombies with crystals over their heads carry an affix. ×2.5 points and a guaranteed drop.',
  var_blackout: 'Blackout', var_toxic: 'Toxic', var_defend: 'Defend', var_hunt: 'Hunt', var_hazards: 'Hazards',
  vard_blackout: 'Only your flashlight. Clear points ×1.5', vard_toxic: 'Green gas pools hurt you (zombies don\'t care). Clear points ×1.3',
  vard_defend: 'Survive 45 s and keep the generator alive; the power surge then wipes the room. Success: points ×2', vard_hunt: 'A zombie is running off with a chest. Kill it within 25 s!',
  vard_hazards: 'Shoot red barrels to blow them up, shoot yellow fuse boxes to electrify the floor',
  var_power: 'Power restored', var_gen_lost: 'Generator destroyed! Kill the rest', var_gen_low: 'The generator is failing!', var_surge: '⚡ POWER SURGE! Room wiped',
  var_hunt_lost: 'The target burrowed away…', var_hunt_drop: 'It dropped the chest! Grab it', var_chest: 'Chest: +{0} points, ammo full, +{1} HP',
  hud_defend: '⛨ Hold {0}s · Generator {1}%', hud_gen_lost: '⛨ Generator lost · {0} left', hud_hunt: '◎ Hunt {0}s · {1} left',
  lbl_trap: '⚡ Shoot the fuse box', lbl_gen: '⛨ GENERATOR', legend_tag: 'LEGENDARY', res_elites: 'Elites slain', r_elites: 'Elites slain',
  perk_hint_legend: 'Exit room reward: legendary upgrades (one of each per run)',
});
Object.assign(PERKTXT, {
  boomhead: [['爆頭爆炸', '槍枝爆頭擊殺會爆炸（半徑 2.5m，傷害隨樓層提高）'], ['Headpopper', 'Gun headshot kills explode (2.5 m, damage grows each floor)']],
  shockreload: [['換彈震波', '開始換彈時放出震波：4m 內殭屍被擊退並硬直'], ['Shock Reload', 'Starting a reload sends out a shockwave: zombies within 4 m are knocked back and staggered']],
  dashammo: [['衝刺返彈', '衝刺或閃避中（及結束後 0.8 秒內）擊殺，返還 25% 彈匣的子彈'], ['Momentum', 'Kills while sprinting or dodging (or 0.8 s after) refund 25% of a magazine']],
  ricochet: [['跳彈', '打中牆壁的子彈會彈向 8m 內最近的殭屍（50% 傷害）'], ['Ricochet', 'Bullets that hit a wall bounce to the nearest zombie within 8 m (50% damage)']],
  kickblast: [['爆裂踢', '踢擊冷卻減半，每一踢都在前方引爆（半徑 2.5m）'], ['Blast Kick', 'Half kick cooldown, and every kick explodes in front of you (2.5 m)']],
  executioner: [['處決者', '用小刀或踢擊打倒地爬行的殭屍＝直接處決，點數 ×2'], ['Executioner', 'Knife or kick a crawling zombie to execute it instantly, ×2 points']],
  clusternade: [['集束手雷', '手榴彈 +1 顆，爆炸後再散出 4 顆子雷'], ['Cluster Grenades', '+1 grenade, and each one scatters 4 bomblets']],
});
STR.zh.howto += `<h3>v1.3 新內容</h3><p><b>新敵人</b>：跳躍者（蹲下後飛撲，落地會僵直；半空中可以踢下來）、盾甲巨屍（正面擋子彈，繞側面或踢開鋼門）、尖嘯者（尖叫讓周圍殭屍加速，優先擊殺）、潛地者（鑽地追你，地面震動就快閃；爆炸能把牠震出來）。<br>
<b>菁英殭屍</b>：第 2 層起出現，身上發光、頭頂有晶體。詞綴：迅捷（快）、裝甲（較耐打，爆頭不受影響）、自爆（死亡時爆炸）、再生（2 秒沒受傷就回血）、分裂（死亡分成兩隻小的）。點數 ×2.5 並必定掉落補給。<br>
<b>房間變異</b>：門燈旁會顯示規則：⚡停電、☣毒霧、⛨防守發電機（撐 45 秒）、◎獵殺目標（25 秒內殺掉背寶箱的殭屍）、✸場景陷阱（射爆油桶、射電箱啟動電擊地板）。<br>
<b>傳說強化</b>：清除出口房（或無盡模式的頭目）時，三選一中會出現 2 張傳說強化，每種一局限拿一次。</p>`;
STR.en.howto += `<h3>New in v1.3</h3><p><b>New zombies</b>: Leaper (crouches then pounces, stunned on landing; kick it out of the air), Bulwark (its door stops bullets from the front; flank it or kick the door aside), Screamer (its scream speeds up nearby zombies; kill it first), Burrower (tunnels to you; move when the ground shakes; explosions dig it out).<br>
<b>Elites</b>: from floor 2, glowing zombies with crystals over their heads. Affixes: Swift, Armored (tougher, except to headshots), Volatile (explodes on death), Regen (heals after 2 s untouched), Split (splits in two on death). ×2.5 points and a guaranteed drop.<br>
<b>Room variants</b>: a sign beside the door lamp shows the rule: ⚡ Blackout, ☣ Toxic, ⛨ Defend (hold 45 s), ◎ Hunt (kill the chest carrier within 25 s), ✸ Hazards (shoot barrels and fuse boxes).<br>
<b>Legendary upgrades</b>: clearing the exit room (or an endless boss) offers 2 legendary cards in the pick; each can be taken once per run.</p>`;

// ---- v1.4 ----
PERKTXT.dash = [['疾影', '閃避次數 +1（最多連續 3 次）'], ['Shadowstep', '+1 dodge charge (up to 3 in a row)']];
Object.assign(STR.zh, { p_maxlv: '{0} 已達 Lv3：到神話祭壇神話化後，可以在這裡繼續升級', endless_nocap: '無盡模式：此強化沒有上限' });
Object.assign(STR.en, { p_maxlv: '{0} is Lv3: make it Mythic at the Shrine to keep upgrading it here', endless_nocap: 'Endless: no stack limit' });
STR.zh.howto += `<h3>v1.4</h3><p><b>紅點鏡</b>：所有槍都裝上紅點鏡，右鍵瞄準時從鏡框中間看出去，紅點就是落點。<br>
<b>神話後繼續升級</b>：神話武器（含小刀）可以在工作台無限升級：每級傷害 +20%、彈匣 +10%。<br>
<b>疾影</b>：新強化，閃避次數 +1（最多 3 次），每次 2.5 秒回充 1 次。<br>
<b>無盡模式</b>：傷害、生命、點數、爆頭、吸血、彈藥量、小刀等強化沒有層數上限，可以一直疊上去。</p>`;
STR.en.howto += `<h3>v1.4</h3><p><b>Red dots</b>: every gun now has a red-dot sight; aim (RMB) and the dot is where you hit.<br>
<b>Past Mythic</b>: Mythic weapons (knife too) keep upgrading at the Workbench with no cap: +20% damage and +10% magazine per level.<br>
<b>Shadowstep</b>: new perk, +1 dodge charge (up to 3); each charge refills in 2.5 s.<br>
<b>Endless</b>: damage, health, points, headshot, leech, ammo and knife perks have no stack limit.</p>`;
// ---- v1.5 ----
Object.assign(STR.zh, { p_maxlv_n: '{0} 已達一般模式上限 Lv5（無盡模式可繼續升級）', shop_reroll: '重新進貨', shop_reroll_d: '換一批稀有槍，並補滿急救包、彈藥箱、強化代幣（每次重抽價格 ×1.5）', shop_rerolled: '商人換了一批新貨' });
Object.assign(STR.en, { p_maxlv_n: '{0} is at the normal-mode cap, Lv5 (Endless keeps going)', shop_reroll: 'Restock', shop_reroll_d: 'New rare guns, and refill med kits, ammo crates and upgrade tokens (price ×1.5 each time)', shop_rerolled: 'The merchant brought out new stock' });
STR.zh.howto += `<h3>v1.5 平衡</h3><p>一般模式的神話武器最高升到 Lv5，無盡模式沒有上限；神話後的升級費用每級 ×1.1。無盡模式中超過原上限的強化，效果減半。無盡模式第 10 層後敵人成長更快、菁英更多。商人新增「重新進貨」：花點數換一批稀有槍並補貨。</p>`;
STR.en.howto += `<h3>v1.5 balance</h3><p>Mythic weapons stop at Lv5 in normal mode (no cap in Endless); each level past 3 costs ×1.1 more. In Endless, perk stacks past their normal max give half the effect. Endless floors past 10 scale faster and spawn more elites. The merchant can Restock: spend points for new rare guns and a refill.</p>`;
// ---- v1.6: three rotating bosses, 15-floor normal mode ----
Object.assign(STR.zh, {
  bname_brood: '屍巢之母', bname_twin: '雙生屍王', bname_blast: '爆蝕巨像',
  bintro_brood: '屍巢之母 甦醒了 — 先清光她的子嗣，她才會受傷！',
  bintro_twin: '雙生屍王 甦醒了 — 擊倒一隻後 3 秒內要解決另一隻！',
  bintro_blast: '爆蝕巨像 甦醒了 — 只有爆炸能傷害牠！手榴彈充能加速',
  boss_warn_k: '⚠ {0} 甦醒了', boss_floor_k: '⚠ 頭目樓層：{0}',
  brood_open: '屏障破裂！{0} 秒內全力輸出！', brood_wave: '屍巢之母召喚了 {0} 隻子嗣！',
  brood_shield: '🛡 無敵 — 剩 {0} 隻子嗣', brood_calling: '正在召喚…', brood_open_s: '⚡ 屏障破裂 {0}s',
  twin_down: '一隻屍王倒下了！{0} 秒內擊倒另一隻！', twin_down_s: '⏳ 倒下的屍王 {0}s 後復活', twin_hint: '兩隻要在 3 秒內接連擊倒',
  twin_revive: '屍王復活了！', blast_hint: '💥 只受爆炸傷害（手榴彈、爆炸武器、油桶、自爆者）',
});
Object.assign(STR.en, {
  bname_brood: 'Brood Mother', bname_twin: 'The Twin Kings', bname_blast: 'Blastborn Colossus',
  bintro_brood: 'The Brood Mother awakens. Kill her spawn first, or she cannot be hurt!',
  bintro_twin: 'The Twin Kings awaken. Drop one, then finish the other within 3 s!',
  bintro_blast: 'The Blastborn Colossus awakens. Only explosions hurt it! Grenades recharge faster',
  boss_warn_k: '⚠ {0} awakens', boss_floor_k: '⚠ BOSS FLOOR: {0}',
  brood_open: 'Her barrier breaks! {0} s to hit her hard!', brood_wave: 'The Brood Mother calls {0} spawn!',
  brood_shield: '🛡 Invulnerable: {0} spawn left', brood_calling: 'Summoning…', brood_open_s: '⚡ Barrier down {0}s',
  twin_down: 'One king is down! Kill the other within {0} s!', twin_down_s: '⏳ Revives in {0}s', twin_hint: 'Drop both within 3 s of each other',
  twin_revive: 'The king rises again!', blast_hint: '💥 Explosions only (grenades, explosive guns, barrels, bombers)',
});
STR.zh.howto = STR.zh.howto.replace('穿越 5 層隨機生成的地下設施，在最後一層擊敗「腐冠巨像」。', '穿越 15 層隨機生成的地下設施。第 5、10、15 層的出口房有頭目，擊敗第 15 層的頭目即通關。');
STR.en.howto = STR.en.howto.replace('Descend through 5 randomly generated floors and destroy the Rotcrown Colossus on the last one.', 'Descend through 15 randomly generated floors. The exits of floors 5, 10 and 15 hold a boss; kill the one on floor 15 to win.');
STR.zh.howto += `<h3>v1.6 三種頭目（輪流出現）</h3><p><b>第 5 層　屍巢之母</b>：不斷召喚子嗣，場上還有子嗣時她無敵。清光後屏障破裂 8 秒，趁這時輸出。<br>
<b>第 10 層　雙生屍王</b>：兩隻同時出現。擊倒一隻後，3 秒內沒解決另一隻，倒下的那隻會以一半生命復活。把兩隻的血量一起壓低再收尾。<br>
<b>第 15 層　爆蝕巨像</b>：只受爆炸傷害（手榴彈、爆炸類武器、油桶、自爆者的爆炸），並會不斷召喚自爆者。牠活著時手榴彈充能速度 ×2。<br>
無盡模式依 屍巢之母 → 雙生屍王 → 爆蝕巨像 的順序循環，且越深越強。</p>`;
STR.en.howto += `<h3>v1.6: three bosses, in rotation</h3><p><b>Floor 5, Brood Mother</b>: keeps summoning spawn and is invulnerable while any are alive. Clear them and her barrier breaks for 8 s.<br>
<b>Floor 10, The Twin Kings</b>: two at once. Drop one and you have 3 s to drop the other, or the first rises again at half health. Wear both down, then finish them together.<br>
<b>Floor 15, Blastborn Colossus</b>: only explosions hurt it (grenades, explosive guns, barrels, bomber blasts), and it keeps calling bombers. Grenades recharge twice as fast while it lives.<br>
Endless cycles Brood Mother → Twin Kings → Blastborn, getting stronger every time.</p>`;
// ---- v1.7: desktop build ----
Object.assign(STR.zh, { m_quitapp: '離開遊戲' });
Object.assign(STR.en, { m_quitapp: 'Quit Game' });
STR.zh.howto += `<h3>v1.7 效能</h3><p>畫面更順：不再每幀產生大量暫存資料、房間模型在載入時就全部送進顯示卡、筆電優先使用獨立顯卡、滑鼠改用原始輸入（不受 Windows 指標加速影響）。動態解析度只在「原生解析度」模式運作，切出視窗回來也不會變模糊。<br><b>下載版</b>：F11 或 Alt+Enter 切換全螢幕，標題畫面可「離開遊戲」。</p>`;
STR.en.howto += `<h3>v1.7 performance</h3><p>Smoother frames: far less garbage per frame, every room is sent to the GPU while the floor loads, laptops prefer the dedicated GPU, and the mouse uses raw input (no Windows pointer acceleration). Dynamic resolution now only works in Native mode and no longer blurs the picture after you alt-tab.<br><b>Download version</b>: F11 or Alt+Enter toggles fullscreen; quit from the title screen.</p>`;
function L_() { return SET.lang === 'en' ? 1 : 0; }
function t(k, ...a) {
  let s;
  s = (STR[SET.lang] && STR[SET.lang][k]) || STR.en[k];
  if (s === undefined && k.startsWith('perk_')) { const p = PERKTXT[k.slice(5)]; s = p ? p[L_()][0] : k; }
  else if (s === undefined && k.startsWith('perkd_')) { const p = PERKTXT[k.slice(6)]; s = p ? p[L_()][1] : k; }
  if (s === undefined) s = k;
  return s.replace(/\{(\d)\}/g, (m, i) => a[i] !== undefined ? a[i] : m);
}
function wname(id) { return WNAME[id] ? WNAME[id][L_()] : id; }
function mythName(id) { return MNAME[id] ? MNAME[id][L_()] : id; }
function mythDesc(id) { return MDESC[id] ? MDESC[id][L_()] : ''; }
