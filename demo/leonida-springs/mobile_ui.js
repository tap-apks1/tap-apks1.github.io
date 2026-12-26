(function () {
  const PRESETS = {
    ultra_low: { label: 'KENTANG', scale: 0.58, maxDpr: 1.0, msaa: 0, shadow: 0, refl: 0, reflEvery: 99, bloom: 0, impSize: 192 },
    low:       { label: 'LOW',     scale: 0.72, maxDpr: 1.0, msaa: 0, shadow: 512, refl: 0.25, reflEvery: 3, bloom: 2, impSize: 256 },
    medium:    { label: 'MEDIUM',  scale: 0.85, maxDpr: 1.25, msaa: 0, shadow: 1024, refl: 0.35, reflEvery: 2, bloom: 3, impSize: 320 },
    high:      { label: 'HIGH',    scale: 1.0,  maxDpr: 1.5, msaa: 0, shadow: 2048, refl: 0.5, reflEvery: 1, bloom: 6, impSize: 384 }
  };
  const STORAGE_KEY = 'leonida.gfx';
  const SOCIALS = [
    {
      key: 'tiktok',
      label: 'TikTok',
      url: 'https://tiktok.com/@nexora_games2026',
      svg: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-2.88 2.5 2.89 2.89 0 0 1-2.89-2.89 2.89 2.89 0 0 1 2.89-2.89c.34 0 .66.06.96.16V9.01a6.34 6.34 0 0 0-.96-.08A6.33 6.33 0 0 0 3.16 15.27 6.33 6.33 0 0 0 9.49 21.6a6.33 6.33 0 0 0 6.33-6.33V8.78a8.26 8.26 0 0 0 4.84 1.55V6.89a4.82 4.82 0 0 1-1.07-.2z"/></svg>'
    },
    {
      key: 'youtube',
      label: 'YouTube',
      url: 'https://youtube.com/@nexora_games2026?si=MjnMaoLTFLcc9uOz',
      svg: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M23.5 6.2a3.02 3.02 0 0 0-2.12-2.14C19.5 3.55 12 3.55 12 3.55s-7.5 0-9.38.51A3.02 3.02 0 0 0 .5 6.2 31.4 31.4 0 0 0 0 12a31.4 31.4 0 0 0 .5 5.8 3.02 3.02 0 0 0 2.12 2.14c1.88.51 9.38.51 9.38.51s7.5 0 9.38-.51a3.02 3.02 0 0 0 2.12-2.14A31.4 31.4 0 0 0 24 12a31.4 31.4 0 0 0-.5-5.8zM9.6 15.55V8.45L15.85 12 9.6 15.55z"/></svg>'
    },
    {
      key: 'telegram',
      label: 'Telegram',
      url: 'https://t.me/nexora_games2026',
      svg: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M21.93 4.18a1.4 1.4 0 0 0-1.56-.24L2.94 10.78a1.26 1.26 0 0 0 .06 2.38l4.47 1.47 1.72 5.41a.9.9 0 0 0 1.49.38l2.53-2.34 4.65 3.43a1.35 1.35 0 0 0 2.13-.83L22.5 5.5a1.4 1.4 0 0 0-.57-1.32zM9.42 14.37l8.24-5.14-6.37 6.32-.25 2.71-1.62-3.89z"/></svg>'
    },
    {
      key: 'web',
      label: 'Website',
      url: 'https://tap-apks1.github.io/',
      svg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9.5"/><path d="M2.5 12h19"/><path d="M12 2.5a14.5 14.5 0 0 1 0 19 14.5 14.5 0 0 1 0-19z"/></svg>'
    }
  ];

  const DRONE_SPEEDS = [
    { val: 0.4, label: 'SLOW' },
    { val: 1.0, label: '1.0x' },
    { val: 2.2, label: 'FAST' }
  ];

  function detectDefaultPreset() {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved && PRESETS[saved]) return saved;
    } catch (_) {}
    const mem = navigator.deviceMemory || 4;
    const cores = navigator.hardwareConcurrency || 4;
    if (mem <= 3 || cores <= 4) return 'low';
    return 'medium';
  }

  let currentKey = detectDefaultPreset();
  let camMode = 'chase';
  let hudHidden = false;
  let speedIdx = 1;

  window.__LS_GFX = Object.assign({}, PRESETS[currentKey]);
  window.__LS_TOUCH = { throttle: 0, steer: 0, boost: false };
  window.__LS_POV = {
    active: false, _on: false,
    yaw: 0, pitch: 0.08, fov: 58,
    targetYaw: 0, targetPitch: 0.08, targetFov: 58
  };
  window.__LS_DRONE = {
    active: false, _held: false,
    x: 0, y: 6, z: 0,
    yaw: 0, pitch: 0.25, fov: 44,
    targetYaw: 0, targetPitch: 0.25, targetFov: 44,
    vx: 0, vy: 0, vz: 0,
    moveX: 0, moveZ: 0, moveY: 0,
    speed: 1.0
  };
  window.__LS_DIAG = {
    errs: 0, lastErr: '',
    err(e) {
      this.errs++;
      this.lastErr = String((e && e.message) || e || 'err').slice(0, 80);
    }
  };
  window.addEventListener('error', (ev) => window.__LS_DIAG.err(ev && ev.message));
  window.addEventListener('unhandledrejection', (ev) => window.__LS_DIAG.err((ev && ev.reason && ev.reason.message) || (ev && ev.reason)));

  const ICONS = {
    cam: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/></svg>',
    drone: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="7" width="13" height="10" rx="2"/><path d="m16 10 5-3v10l-5-3z"/><circle cx="9.5" cy="12" r="2"/></svg>',
    gfx: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="4" y1="21" x2="4" y2="14"/><line x1="4" y1="10" x2="4" y2="3"/><line x1="12" y1="21" x2="12" y2="12"/><line x1="12" y1="8" x2="12" y2="3"/><line x1="20" y1="21" x2="20" y2="16"/><line x1="20" y1="12" x2="20" y2="3"/><line x1="1" y1="14" x2="7" y2="14"/><line x1="9" y1="8" x2="15" y2="8"/><line x1="17" y1="16" x2="23" y2="16"/></svg>',
    left: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="m13 17-5-5 5-5"/><path d="m18 17-5-5 5-5" opacity=".55"/></svg>',
    right: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="m11 17 5-5-5-5"/><path d="m6 17 5-5-5-5" opacity=".55"/></svg>',
    wheel: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="2.2"/><path d="M12 14.2V20M4.5 10l5.4 1.3M19.5 10l-5.4 1.3"/></svg>',
    gas: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="m7 13 5-5 5 5"/><path d="m7 19 5-5 5 5" opacity=".58"/></svg>',
    rev: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="m7 10 5 5 5-5"/></svg>',
    boost: '<svg viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" stroke-width="1" stroke-linejoin="round"><path d="M13 2 4 14h6l-1 8 9-12h-6z"/></svg>',
    up: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="m18 15-6-6-6 6"/></svg>',
    down: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="m6 9 6 6 6-6"/></svg>',
    move: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v18M3 12h18M9 6l3-3 3 3M9 18l3 3 3-3M6 9l-3 3 3 3M18 9l3 3-3 3"/></svg>',
    speed: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 14l4-4"/><path d="M3.34 19a10 10 0 1 1 17.32 0"/></svg>',
    eye: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7z"/><circle cx="12" cy="12" r="3"/></svg>',
    eyeOff: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17.94 17.94A10.94 10.94 0 0 1 12 19c-6.5 0-10-7-10-7a18.5 18.5 0 0 1 5.06-5.94"/><path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c6.5 0 10 7 10 7a18.5 18.5 0 0 1-2.16 3.19"/><line x1="1" y1="1" x2="23" y2="23"/></svg>'
  };

  function haptic() {
    try { if (navigator.vibrate) navigator.vibrate(8); } catch (_) {}
  }

  function takeControl() {
    if (typeof window.__LS_CANCEL_DEMO === 'function') window.__LS_CANCEL_DEMO();
    const g = window.__game;
    if (g && g.sound && typeof g.sound.start === 'function') g.sound.start();
    if (g && g.state && !g.state.started && typeof g.start === 'function') g.start();
  }

  function setHudHidden(hidden) {
    hudHidden = !!hidden;
    document.body.classList.toggle('hud-hidden', hudHidden);
    const panel = document.getElementById('ls-gfx-panel');
    if (hudHidden && panel) panel.classList.remove('open');
  }

  const CAM_ORDER = ['chase', 'pov', 'drone'];
  function setCamMode(mode) {
    camMode = CAM_ORDER.indexOf(mode) >= 0 ? mode : 'chase';
    const isDrone = camMode === 'drone';
    const isPov = camMode === 'pov';
    if (isDrone || isPov) {
      takeControl();
    } else {
      setHudHidden(false);
    }
    document.body.classList.toggle('drone', isDrone);
    document.body.classList.toggle('pov', isPov);
    const camBtn = document.getElementById('ls-cam-btn');
    if (camBtn) {
      camBtn.classList.toggle('on', isDrone);
      camBtn.classList.toggle('pov', isPov);
      const ic = isDrone ? ICONS.drone : (isPov ? ICONS.eye : ICONS.cam);
      const lbl = isDrone ? 'DRONE' : (isPov ? 'POV' : 'CHASE');
      camBtn.innerHTML = ic + '<span>' + lbl + '</span>';
    }
    const g = window.__game;
    if (g && g.cam && typeof g.cam.setMode === 'function') {
      g.cam.setMode(camMode);
    } else {
      window.__LS_DRONE.active = isDrone;
      window.__LS_POV.active = isPov;
    }
  }
  function setFreeCam(on) { setCamMode(on ? 'drone' : 'chase'); }

  function buildUI() {
    // Top-right pill bar: CAM + GFX
    const topbar = document.createElement('div');
    topbar.id = 'ls-topbar';

    const camBtn = document.createElement('button');
    camBtn.id = 'ls-cam-btn';
    camBtn.type = 'button';
    camBtn.className = 'ls-pill';
    camBtn.innerHTML = ICONS.cam + '<span>CHASE</span>';
    camBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      haptic();
      const next = CAM_ORDER[(CAM_ORDER.indexOf(camMode) + 1) % CAM_ORDER.length];
      setCamMode(next);
    });

    const gfxBtn = document.createElement('button');
    gfxBtn.id = 'ls-gfx-btn';
    gfxBtn.type = 'button';
    gfxBtn.className = 'ls-pill';
    gfxBtn.innerHTML = ICONS.gfx + '<span>' + PRESETS[currentKey].label + '</span>';

    topbar.appendChild(camBtn);
    topbar.appendChild(gfxBtn);

    // Floating Eye Restore Button (for HUD-hidden cinematic mode)
    const eyeRestore = document.createElement('button');
    eyeRestore.id = 'ls-eye-restore';
    eyeRestore.type = 'button';
    eyeRestore.setAttribute('aria-label', 'Show HUD');
    eyeRestore.innerHTML = ICONS.eye;
    eyeRestore.addEventListener('click', (e) => {
      e.stopPropagation();
      haptic();
      setHudHidden(false);
    });

    // Subtle Creator Watermark (bottom-center, visible even when HUD is hidden!)
    const wm = document.createElement('div');
    wm.id = 'ls-watermark';
    wm.innerHTML = '<span class="wm-dot"></span><span>@nexora_games2026</span>';

    // Subtle Cinema Viewfinder Corner Brackets
    const vf = document.createElement('div');
    vf.id = 'ls-viewfinder';
    vf.innerHTML = '<i class="tl"></i><i class="tr"></i><i class="bl"></i><i class="br"></i>';

    // Cinema Mode Top Telemetry Badge (tap to reset FOV to 44°)
    const cinemaBadge = document.createElement('button');
    cinemaBadge.id = 'ls-cinema-badge';
    cinemaBadge.type = 'button';
    cinemaBadge.innerHTML = '<span class="rec-dot"></span><span id="ls-cinema-txt">FREE CAM · 44°</span>';
    cinemaBadge.addEventListener('click', (e) => {
      e.stopPropagation();
      haptic();
      window.__LS_DRONE.targetFov = 44;
    });

    // POV First-Person Top Pill (tap to re-center look & FOV)
    const povBadge = document.createElement('button');
    povBadge.id = 'ls-pov-badge';
    povBadge.type = 'button';
    povBadge.innerHTML = '<span class="pov-dot"></span><span id="ls-pov-txt">POV · 58°</span>';
    povBadge.addEventListener('click', (e) => {
      e.stopPropagation();
      haptic();
      window.__LS_POV.targetYaw = 0;
      window.__LS_POV.targetPitch = 0.08;
      window.__LS_POV.targetFov = 58;
    });

    // Pulsing Autopilot banner (only visible during Demo)
    const autoBadge = document.createElement('button');
    autoBadge.id = 'ls-auto-badge';
    autoBadge.type = 'button';
    autoBadge.innerHTML = '<span class="dot"></span><span>AUTO · TAP UNTUK SETIR</span>';
    autoBadge.addEventListener('click', (e) => {
      e.stopPropagation();
      haptic();
      takeControl();
    });

    // Compact GFX Drawer + Premium Nexora Social Media Card
    const panel = document.createElement('div');
    panel.id = 'ls-gfx-panel';
    panel.innerHTML = '<div class="ls-head"><span>Grafik &amp; Performa</span><span id="ls-fps">-- FPS</span></div>';

    const grid = document.createElement('div');
    grid.className = 'ls-grid';
    const chips = {};
    Object.keys(PRESETS).forEach((k) => {
      const c = document.createElement('button');
      c.type = 'button';
      c.className = 'ls-chip' + (k === currentKey ? ' on' : '');
      c.textContent = PRESETS[k].label;
      c.addEventListener('click', (e) => {
        e.stopPropagation();
        haptic();
        currentKey = k;
        try { localStorage.setItem(STORAGE_KEY, k); } catch (_) {}
        window.__LS_GFX = Object.assign({}, PRESETS[k]);
        Object.keys(chips).forEach((ck) => chips[ck].classList.toggle('on', ck === k));
        gfxBtn.innerHTML = ICONS.gfx + '<span>' + PRESETS[k].label + '</span>';
        if (window.__game && typeof window.__game.applyGfx === 'function') {
          window.__game.applyGfx(window.__LS_GFX);
        }
      });
      chips[k] = c;
      grid.appendChild(c);
    });
    panel.appendChild(grid);

    const acts = document.createElement('div');
    acts.className = 'ls-acts';
    const addAct = (label, fn) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'ls-act';
      b.textContent = label;
      b.addEventListener('click', (e) => { e.stopPropagation(); haptic(); fn(); });
      acts.appendChild(b);
    };
    const sendKey = (code) => {
      window.dispatchEvent(new KeyboardEvent('keydown', { code, bubbles: true }));
      setTimeout(() => window.dispatchEvent(new KeyboardEvent('keyup', { code, bubbles: true })), 60);
    };
    addAct('DEMO', () => {
      setFreeCam(false);
      if (typeof window.__LS_START_DEMO === 'function') window.__LS_START_DEMO();
      else sendKey('KeyT');
      panel.classList.remove('open');
    });
    addAct('RESET', () => {
      setFreeCam(false);
      if (typeof window.__LS_RESTART === 'function') window.__LS_RESTART();
      else sendKey('KeyR');
      panel.classList.remove('open');
    });
    addAct('TIME', () => sendKey('KeyL'));
    addAct('MUTE', () => sendKey('KeyM'));
    const hudBtn = document.createElement('button');
    hudBtn.type = 'button';
    hudBtn.className = 'ls-act';
    hudBtn.style.width = '100%';
    hudBtn.textContent = 'SEMBUNYIKAN HUD (REKAM)';
    hudBtn.addEventListener('click', (e) => { e.stopPropagation(); haptic(); setHudHidden(true); });
    panel.appendChild(acts);
    panel.appendChild(hudBtn);

    const stat = document.createElement('div');
    stat.className = 'ls-stat';
    stat.textContent = 'Menunggu renderer...';
    panel.appendChild(stat);

    const note = document.createElement('div');
    note.className = 'ls-note';
    note.textContent = 'CAM: CHASE · POV (mata player) · DRONE (kamera bebas). Geser layar putar, cubit 2 jari zoom.';
    panel.appendChild(note);

    // Premium Creator / Social Links Card
    const creator = document.createElement('div');
    creator.className = 'ls-creator';
    creator.innerHTML = '<div class="ls-creator-head"><span>Nexora Games</span><span class="ls-creator-tag">@nexora_games2026</span></div>';
    const socGrid = document.createElement('div');
    socGrid.className = 'ls-socials';
    SOCIALS.forEach((s) => {
      const a = document.createElement('a');
      a.className = 'ls-soc ' + s.key;
      a.href = s.url;
      a.setAttribute('aria-label', s.label);
      a.innerHTML = s.svg + '<span>' + s.label + '</span>';
      a.addEventListener('click', (e) => {
        e.stopPropagation();
        haptic();
      });
      socGrid.appendChild(a);
    });
    creator.appendChild(socGrid);
    panel.appendChild(creator);

    gfxBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      haptic();
      panel.classList.toggle('open');
    });

    // === BOAT DRIVING CONTROLS (hidden in DRONE mode) ===
    const ctrls = document.createElement('div');
    ctrls.id = 'ls-controls';

    const steerPad = document.createElement('div');
    steerPad.id = 'ls-steer-pad';
    steerPad.innerHTML =
      '<div class="ls-steer-half ls-steer-left">' + ICONS.left + '</div>' +
      '<div id="ls-steer-knob">' + ICONS.wheel + '</div>' +
      '<div class="ls-steer-half ls-steer-right">' + ICONS.right + '</div>';
    const knob = steerPad.querySelector('#ls-steer-knob');
    let steerPid = null;

    function updateSteerFromX(clientX) {
      const rect = steerPad.getBoundingClientRect();
      const mid = rect.left + rect.width * 0.5;
      const maxOff = Math.max(24, rect.width * 0.5 - 26);
      const dx = Math.max(-maxOff, Math.min(maxOff, clientX - mid));
      const norm = dx / maxOff;
      const val = Math.abs(norm) < 0.08 ? 0 : norm;
      window.__LS_TOUCH.steer = -val;
      knob.style.transform = 'translateX(' + dx.toFixed(1) + 'px) rotate(' + (val * 42).toFixed(1) + 'deg)';
      steerPad.classList.toggle('left', val < -0.1);
      steerPad.classList.toggle('right', val > 0.1);
    }
    function resetSteer() {
      steerPid = null;
      window.__LS_TOUCH.steer = 0;
      knob.style.transform = 'translateX(0px) rotate(0deg)';
      steerPad.classList.remove('active', 'left', 'right');
    }
    steerPad.addEventListener('pointerdown', (e) => {
      e.preventDefault(); e.stopPropagation();
      takeControl(); haptic();
      steerPid = e.pointerId;
      steerPad.classList.add('active');
      try { steerPad.setPointerCapture(e.pointerId); } catch (_) {}
      updateSteerFromX(e.clientX);
    });
    steerPad.addEventListener('pointermove', (e) => {
      if (e.pointerId !== steerPid) return;
      e.preventDefault(); e.stopPropagation();
      updateSteerFromX(e.clientX);
    });
    steerPad.addEventListener('pointerup', (e) => {
      if (e.pointerId !== steerPid) return;
      e.preventDefault(); e.stopPropagation();
      resetSteer();
    });
    steerPad.addEventListener('pointercancel', (e) => {
      if (e.pointerId !== steerPid) return;
      resetSteer();
    });

    const throttlePad = document.createElement('div');
    throttlePad.id = 'ls-throttle-pad';
    const stateMap = { gas: false, rev: false, boost: false };
    function syncThrottle() {
      if (stateMap.boost) {
        window.__LS_TOUCH.throttle = 1;
        window.__LS_TOUCH.boost = true;
      } else if (stateMap.gas) {
        window.__LS_TOUCH.throttle = 1;
        window.__LS_TOUCH.boost = false;
      } else if (stateMap.rev) {
        window.__LS_TOUCH.throttle = -1;
        window.__LS_TOUCH.boost = false;
      } else {
        window.__LS_TOUCH.throttle = 0;
        window.__LS_TOUCH.boost = false;
      }
    }
    function makeHoldBtn(key, label, iconSvg, cls) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'ls-btn ' + cls;
      b.innerHTML = iconSvg + '<span>' + label + '</span>';
      const pids = new Set();
      const apply = () => {
        const on = pids.size > 0;
        stateMap[key] = on;
        b.classList.toggle('active', on);
        syncThrottle();
      };
      b.addEventListener('pointerdown', (e) => {
        e.preventDefault(); e.stopPropagation();
        takeControl(); haptic();
        pids.add(e.pointerId);
        try { b.setPointerCapture(e.pointerId); } catch (_) {}
        apply();
      });
      const rel = (e) => {
        e.preventDefault(); e.stopPropagation();
        pids.delete(e.pointerId);
        apply();
      };
      b.addEventListener('pointerup', rel);
      b.addEventListener('pointercancel', rel);
      return b;
    }
    throttlePad.appendChild(makeHoldBtn('rev', 'REV', ICONS.rev, 'rev'));
    throttlePad.appendChild(makeHoldBtn('boost', 'TURBO', ICONS.boost, 'boost'));
    throttlePad.appendChild(makeHoldBtn('gas', 'GAS', ICONS.gas, 'gas'));
    ctrls.appendChild(steerPad);
    ctrls.appendChild(throttlePad);

    // === CINEMATIC DRONE FREE-CAM CONTROLS (only visible in DRONE mode) ===
    const droneCtrls = document.createElement('div');
    droneCtrls.id = 'ls-drone-controls';

    const joy = document.createElement('div');
    joy.id = 'ls-drone-joy';
    joy.innerHTML = '<span class="ls-joy-lbl n">FLY</span><div id="ls-drone-puck">' + ICONS.move + '</div>';
    const puck = joy.querySelector('#ls-drone-puck');
    let joyPid = null;

    function updateJoy(cx, cy) {
      const r = joy.getBoundingClientRect();
      const mx = r.left + r.width * 0.5;
      const my = r.top + r.height * 0.5;
      const maxR = Math.max(24, r.width * 0.36);
      let dx = cx - mx;
      let dy = cy - my;
      const dist = Math.hypot(dx, dy);
      if (dist > maxR) {
        dx = (dx / dist) * maxR;
        dy = (dy / dist) * maxR;
      }
      const nx = dx / maxR; // -1 left, +1 right
      const ny = dy / maxR; // -1 up (forward), +1 down (back)
      window.__LS_DRONE.moveX = Math.abs(nx) < 0.08 ? 0 : nx;
      window.__LS_DRONE.moveZ = Math.abs(ny) < 0.08 ? 0 : -ny;
      puck.style.transform = 'translate(' + dx.toFixed(1) + 'px,' + dy.toFixed(1) + 'px)';
    }
    function resetJoy() {
      joyPid = null;
      window.__LS_DRONE.moveX = 0;
      window.__LS_DRONE.moveZ = 0;
      puck.style.transform = 'translate(0px,0px)';
      joy.classList.remove('active');
    }
    joy.addEventListener('pointerdown', (e) => {
      e.preventDefault(); e.stopPropagation();
      haptic();
      joyPid = e.pointerId;
      joy.classList.add('active');
      try { joy.setPointerCapture(e.pointerId); } catch (_) {}
      updateJoy(e.clientX, e.clientY);
    });
    joy.addEventListener('pointermove', (e) => {
      if (e.pointerId !== joyPid) return;
      e.preventDefault(); e.stopPropagation();
      updateJoy(e.clientX, e.clientY);
    });
    joy.addEventListener('pointerup', (e) => {
      if (e.pointerId !== joyPid) return;
      e.preventDefault(); e.stopPropagation();
      resetJoy();
    });
    joy.addEventListener('pointercancel', (e) => {
      if (e.pointerId !== joyPid) return;
      resetJoy();
    });

    const dpad = document.createElement('div');
    dpad.id = 'ls-drone-pad';

    // Hide HUD button for clean cinematic recording
    const eyeBtn = document.createElement('button');
    eyeBtn.type = 'button';
    eyeBtn.className = 'ls-dbtn sm alt';
    eyeBtn.innerHTML = ICONS.eyeOff + '<span>HUD</span>';
    eyeBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      haptic();
      setHudHidden(true);
    });

    // Speed cycle button (SLOW / 1.0x / FAST)
    const spdBtn = document.createElement('button');
    spdBtn.type = 'button';
    spdBtn.className = 'ls-dbtn sm alt';
    spdBtn.innerHTML = ICONS.speed + '<span>' + DRONE_SPEEDS[speedIdx].label + '</span>';
    spdBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      haptic();
      speedIdx = (speedIdx + 1) % DRONE_SPEEDS.length;
      window.__LS_DRONE.speed = DRONE_SPEEDS[speedIdx].val;
      spdBtn.innerHTML = ICONS.speed + '<span>' + DRONE_SPEEDS[speedIdx].label + '</span>';
    });

    // UP / DOWN elevation column
    const elevCol = document.createElement('div');
    elevCol.className = 'ls-dcol';
    const elevState = { up: false, down: false };
    function syncElev() {
      window.__LS_DRONE.moveY = (elevState.up ? 1 : 0) - (elevState.down ? 1 : 0);
    }
    function makeElevBtn(key, label, iconSvg) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'ls-dbtn';
      b.innerHTML = iconSvg + '<span>' + label + '</span>';
      const pids = new Set();
      const apply = () => {
        const on = pids.size > 0;
        elevState[key] = on;
        b.classList.toggle('active', on);
        syncElev();
      };
      b.addEventListener('pointerdown', (e) => {
        e.preventDefault(); e.stopPropagation();
        haptic();
        pids.add(e.pointerId);
        try { b.setPointerCapture(e.pointerId); } catch (_) {}
        apply();
      });
      const rel = (e) => {
        e.preventDefault(); e.stopPropagation();
        pids.delete(e.pointerId);
        apply();
      };
      b.addEventListener('pointerup', rel);
      b.addEventListener('pointercancel', rel);
      return b;
    }
    elevCol.appendChild(makeElevBtn('up', 'UP', ICONS.up));
    elevCol.appendChild(makeElevBtn('down', 'DN', ICONS.down));

    dpad.appendChild(eyeBtn);
    dpad.appendChild(spdBtn);
    dpad.appendChild(elevCol);

    droneCtrls.appendChild(joy);
    droneCtrls.appendChild(dpad);

    document.body.appendChild(vf);
    document.body.appendChild(wm);
    document.body.appendChild(ctrls);
    document.body.appendChild(droneCtrls);
    document.body.appendChild(topbar);
    document.body.appendChild(eyeRestore);
    document.body.appendChild(autoBadge);
    document.body.appendChild(cinemaBadge);
    document.body.appendChild(povBadge);
    document.body.appendChild(panel);

    setInterval(() => {
      const g = window.__game;
      const d = window.__LS_DIAG;
      const isDemo = typeof window.__LS_IS_DEMO === 'function' && window.__LS_IS_DEMO();
      autoBadge.classList.toggle('show', isDemo && camMode === 'chase');

      if (camMode === 'drone') {
        const ct = document.getElementById('ls-cinema-txt');
        if (ct) {
          ct.textContent = 'DRONE · ' + Math.round(window.__LS_DRONE.fov || 44) + '° · ' + Math.round(window.__LS_DRONE.y || 0) + 'M';
        }
      } else if (camMode === 'pov') {
        const pt = document.getElementById('ls-pov-txt');
        if (pt) {
          pt.textContent = 'POV · ' + Math.round(window.__LS_POV.fov || 58) + '°';
        }
      }

      const fpsEl = document.getElementById('ls-fps');
      if (g && g.state && fpsEl) {
        fpsEl.textContent = (g.state.fps ? Math.round(g.state.fps) : '--') + ' FPS';
      }
      if (!panel.classList.contains('open')) return;
      const info = g && typeof g.info === 'function' ? g.info() : null;
      const rt = window.__LS_RTTYPE === 1009 ? 'RGBA8' : 'FP16';
      stat.textContent = (info ? info.w + 'x' + info.h + ' · ' : '') + rt + (d.errs ? ' · E' + d.errs : ' · OK');
      stat.classList.toggle('bad', d.errs > 0);
      if (d.lastErr) stat.title = d.lastErr;
    }, 250);
  }

  if (document.body) buildUI();
  else document.addEventListener('DOMContentLoaded', buildUI);
})();
