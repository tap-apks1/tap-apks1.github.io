/* =========================================================================
   Saltline Offline — Floating MOD Menu (Editable)
   ========================================================================= */
(function () {
  const STORAGE_KEY = "saltline.modmenu.v1";
  const POS_KEY = "saltline.modmenu.pos.v1";

  const DEFAULT_STATE = {
    godMode: false,
    unlimitedAmmo: false,
    oneHitKill: false,
    noRecoil: false,
    rapidFire: false,
    aimAssist: false,
    speedBoost: false,
    highJump: false,
    slowEnemies: false,
  };

  window.__SL_MOD = Object.assign({}, DEFAULT_STATE);
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "null");
    if (saved && typeof saved === "object") {
      for (const k of Object.keys(DEFAULT_STATE)) {
        if (typeof saved[k] === "boolean") window.__SL_MOD[k] = saved[k];
      }
    }
  } catch (e) {}

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(window.__SL_MOD));
    } catch (e) {}
  }

  function applyLiveToEngine() {
    if (typeof window.__SL_APPLY_MOD_TUNING === "function") {
      window.__SL_APPLY_MOD_TUNING();
    }
    const g = window.__G;
    if (g && g.player && window.__SL_MOD.godMode) {
      g.player.health = g.player.maxHealth;
    }
    if (g && g.weapon && g.weapon.slots && window.__SL_MOD.unlimitedAmmo) {
      for (const s of g.weapon.slots) {
        s.ammo = s.magSize;
        if (Number.isFinite(s.reserve)) s.reserve = Math.max(s.reserve, 999);
      }
    }
  }

  const FEATURES = [
    { key: "godMode",       name: "God Mode / Kebal",        desc: "Tidak bisa mati & kebal serangan musuh" },
    { key: "unlimitedAmmo", name: "Peluru Tak Terbatas",     desc: "Peluru tidak habis & tanpa reload" },
    { key: "oneHitKill",    name: "1-Hit Kill (Damage 50x)", desc: "Semua musuh hancur dalam 1 tembakan" },
    { key: "noRecoil",      name: "No Recoil & Laser Aim",   desc: "Senjata stabil tanpa hentakan & akurasi 100%" },
    { key: "rapidFire",     name: "Rapid Fire & Full-Auto",  desc: "Pistol jadi otomatis & tembak 1.85x lebih cepat" },
    { key: "aimAssist",     name: "Smart Aim Assist",        desc: "Bidik otomatis ke musuh terdekat saat menembak/ADS" },
    { key: "speedBoost",    name: "Speed Boost (1.65x)",     desc: "Gerakan jalan & lari jauh lebih cepat" },
    { key: "highJump",      name: "High Jump (2.6x)",        desc: "Lompat tinggi melewati rintangan kontainer" },
    { key: "slowEnemies",   name: "Musuh Slow-Mo (0.35x)",   desc: "Gerakan & tembakan musuh diperlambat" },
  ];

  function buildUI() {
    if (document.getElementById("sl-mod-fab")) return;

    const fab = document.createElement("button");
    fab.id = "sl-mod-fab";
    fab.type = "button";
    fab.setAttribute("aria-label", "Open Mod Menu");
    fab.innerHTML = '<img src="img/mod_icon.png" alt="MOD"><span id="sl-mod-badge">0</span>';

    const panel = document.createElement("div");
    panel.id = "sl-mod-panel";
    panel.innerHTML = `
      <div class="sl-mod-head" id="sl-mod-drag-head">
        <img src="img/mod_icon.png" alt="MOD">
        <div class="sl-mod-title-wrap">
          <div class="sl-mod-title">SALTLINE MOD</div>
          <div class="sl-mod-sub" id="sl-mod-status">0 aktif · Ketuk opsi untuk ON/OFF</div>
        </div>
        <button class="sl-mod-close" id="sl-mod-close" type="button" aria-label="Tutup">×</button>
      </div>
      <div class="sl-mod-body" id="sl-mod-list"></div>
      <div class="sl-mod-foot">
        <span>Geser ikon untuk pindah</span>
        <span>assets/saltline/js/mod_menu.js</span>
      </div>
    `;

    document.body.appendChild(fab);
    document.body.appendChild(panel);

    const listEl = document.getElementById("sl-mod-list");
    const badgeEl = document.getElementById("sl-mod-badge");
    const statusEl = document.getElementById("sl-mod-status");
    const rowEls = {};

    for (const f of FEATURES) {
      const row = document.createElement("div");
      row.className = "sl-mod-row" + (window.__SL_MOD[f.key] ? " on" : "");
      row.innerHTML = `
        <div class="sl-mod-row-text">
          <span class="sl-mod-name">${f.name}</span>
          <span class="sl-mod-desc">${f.desc}</span>
        </div>
        <div class="sl-mod-switch"></div>
      `;
      row.addEventListener("click", (e) => {
        e.stopPropagation();
        window.__SL_MOD[f.key] = !window.__SL_MOD[f.key];
        saveState();
        applyLiveToEngine();
        syncUI();
      });
      rowEls[f.key] = row;
      listEl.appendChild(row);
    }

    const actions = document.createElement("div");
    actions.className = "sl-mod-actions";
    actions.innerHTML = `
      <button class="sl-mod-act-btn" id="sl-act-heal" type="button">+ Full HP</button>
      <button class="sl-mod-act-btn" id="sl-act-ammo" type="button">Isi Peluru</button>
      <button class="sl-mod-act-btn warn" id="sl-act-kill" type="button">Sapukan Musuh</button>
      <button class="sl-mod-act-btn warn" id="sl-act-reset" type="button">Reset MOD</button>
    `;
    listEl.appendChild(actions);

    document.getElementById("sl-act-heal").addEventListener("click", (e) => {
      e.stopPropagation();
      const g = window.__G;
      if (g && g.player && g.player.alive) {
        g.player.heal(9999);
        g.player.health = g.player.maxHealth;
      }
    });

    document.getElementById("sl-act-ammo").addEventListener("click", (e) => {
      e.stopPropagation();
      const g = window.__G;
      if (g && g.weapon && g.weapon.slots) {
        for (const s of g.weapon.slots) {
          s.ammo = s.magSize;
          if (Number.isFinite(s.reserve)) s.reserve = Math.max(s.reserve, 300);
        }
      }
    });

    document.getElementById("sl-act-kill").addEventListener("click", (e) => {
      e.stopPropagation();
      const g = window.__G;
      if (g && g.enemies && Array.isArray(g.enemies.list)) {
        for (const en of g.enemies.list) {
          if (en && en.alive && typeof en.damage === "function") {
            try { en.damage(99999, en.pos, null, "weak"); } catch (err) {}
          }
        }
      }
    });

    document.getElementById("sl-act-reset").addEventListener("click", (e) => {
      e.stopPropagation();
      Object.assign(window.__SL_MOD, DEFAULT_STATE);
      saveState();
      applyLiveToEngine();
      syncUI();
    });

    function syncUI() {
      let activeCount = 0;
      for (const f of FEATURES) {
        const on = !!window.__SL_MOD[f.key];
        if (on) activeCount++;
        rowEls[f.key].classList.toggle("on", on);
      }
      badgeEl.textContent = String(activeCount);
      badgeEl.classList.toggle("show", activeCount > 0);
      fab.classList.toggle("has-active", activeCount > 0);
      statusEl.textContent = activeCount > 0
        ? `${activeCount} mod aktif · Tap untuk ubah`
        : "0 aktif · Ketuk opsi untuk ON/OFF";
    }

    function clampFabPos(x, y) {
      const w = fab.offsetWidth || 54;
      const h = fab.offsetHeight || 54;
      return {
        x: Math.max(8, Math.min(window.innerWidth - w - 8, x)),
        y: Math.max(8, Math.min(window.innerHeight - h - 8, y)),
      };
    }

    function restoreFabPos() {
      try {
        const p = JSON.parse(localStorage.getItem(POS_KEY) || "null");
        if (p && Number.isFinite(p.x) && Number.isFinite(p.y)) {
          const c = clampFabPos(p.x, p.y);
          fab.style.left = c.x + "px";
          fab.style.top = c.y + "px";
        }
      } catch (e) {}
    }
    restoreFabPos();

    window.addEventListener("resize", () => {
      const rect = fab.getBoundingClientRect();
      const c = clampFabPos(rect.left, rect.top);
      fab.style.left = c.x + "px";
      fab.style.top = c.y + "px";
    });

    function togglePanel(open) {
      const isOpen = open !== undefined ? open : !panel.classList.contains("open");
      if (isOpen) {
        // Position panel neatly near FAB without overflowing screen
        const rect = fab.getBoundingClientRect();
        const pw = Math.min(332, window.innerWidth - 24);
        let px = rect.left;
        if (px + pw > window.innerWidth - 12) px = window.innerWidth - pw - 12;
        px = Math.max(12, px);
        panel.style.left = px + "px";
        panel.style.top = "12px";
      }
      panel.classList.toggle("open", isOpen);
    }

    document.getElementById("sl-mod-close").addEventListener("click", (e) => {
      e.stopPropagation();
      togglePanel(false);
    });

    // Block touch/mouse leak from panel onto game canvas
    for (const ev of ["touchstart", "touchmove", "touchend", "mousedown", "pointerdown"]) {
      panel.addEventListener(ev, (e) => e.stopPropagation(), { passive: true });
    }

    // Draggable FAB (supports touch + mouse without triggering game stick/aim)
    let dragId = null, startX = 0, startY = 0, origX = 0, origY = 0, moved = false;

    fab.addEventListener("touchstart", (e) => {
      e.preventDefault();
      e.stopPropagation();
      const t = e.changedTouches[0];
      dragId = t.identifier;
      startX = t.clientX;
      startY = t.clientY;
      const r = fab.getBoundingClientRect();
      origX = r.left;
      origY = r.top;
      moved = false;
    }, { passive: false });

    fab.addEventListener("touchmove", (e) => {
      e.preventDefault();
      e.stopPropagation();
      for (const t of e.changedTouches) {
        if (t.identifier !== dragId) continue;
        const dx = t.clientX - startX;
        const dy = t.clientY - startY;
        if (Math.hypot(dx, dy) > 8) moved = true;
        if (moved) {
          const c = clampFabPos(origX + dx, origY + dy);
          fab.style.left = c.x + "px";
          fab.style.top = c.y + "px";
        }
      }
    }, { passive: false });

    fab.addEventListener("touchend", (e) => {
      e.preventDefault();
      e.stopPropagation();
      for (const t of e.changedTouches) {
        if (t.identifier !== dragId) continue;
        dragId = null;
        if (moved) {
          const r = fab.getBoundingClientRect();
          try { localStorage.setItem(POS_KEY, JSON.stringify({ x: r.left, y: r.top })); } catch (err) {}
        } else {
          togglePanel();
        }
      }
    }, { passive: false });

    // Mouse drag fallback for desktop / pointer devices
    let mouseDown = false;
    fab.addEventListener("mousedown", (e) => {
      e.stopPropagation();
      mouseDown = true;
      moved = false;
      startX = e.clientX;
      startY = e.clientY;
      const r = fab.getBoundingClientRect();
      origX = r.left;
      origY = r.top;
    });
    window.addEventListener("mousemove", (e) => {
      if (!mouseDown) return;
      const dx = e.clientX - startX;
      const dy = e.clientY - startY;
      if (Math.hypot(dx, dy) > 6) moved = true;
      if (moved) {
        const c = clampFabPos(origX + dx, origY + dy);
        fab.style.left = c.x + "px";
        fab.style.top = c.y + "px";
      }
    });
    window.addEventListener("mouseup", () => {
      if (!mouseDown) return;
      mouseDown = false;
      if (moved) {
        const r = fab.getBoundingClientRect();
        try { localStorage.setItem(POS_KEY, JSON.stringify({ x: r.left, y: r.top })); } catch (err) {}
      } else {
        togglePanel();
      }
    });

    syncUI();
    applyLiveToEngine();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", buildUI);
  } else {
    buildUI();
  }
})();
