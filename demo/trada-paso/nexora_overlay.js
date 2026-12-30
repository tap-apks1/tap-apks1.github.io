(function () {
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

  const ICONS = {
    nx: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="12 2 2 7 12 12 22 7 12 2"/><polyline points="2 17 12 22 22 17"/><polyline points="2 12 12 17 22 12"/></svg>',
    drone: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="7" width="13" height="10" rx="2"/><path d="m16 10 5-3v10l-5-3z"/><circle cx="9.5" cy="12" r="2"/></svg>',
    move: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v18M3 12h18M9 6l3-3 3 3M9 18l3 3 3-3M6 9l-3 3 3 3M18 9l3 3-3 3"/></svg>',
    up: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="m18 15-6-6-6 6"/></svg>',
    down: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="m6 9 6 6 6-6"/></svg>',
    speed: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 14l4-4"/><path d="M3.34 19a10 10 0 1 1 17.32 0"/></svg>',
    eye: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7z"/><circle cx="12" cy="12" r="3"/></svg>',
    eyeOff: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17.94 17.94A10.94 10.94 0 0 1 12 19c-6.5 0-10-7-10-7a18.5 18.5 0 0 1 5.06-5.94"/><path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c6.5 0 10 7 10 7a18.5 18.5 0 0 1-2.16 3.19"/><line x1="1" y1="1" x2="23" y2="23"/></svg>'
  };

  const CAMS = ['Chase', 'Wide', 'Hood', 'Bumper', 'Cockpit'];
  const QUALS = ['Auto', 'Low', 'Med', 'High', 'Ultra'];
  const SPEEDS = [
    { val: 0.4, label: 'SLOW' },
    { val: 1.0, label: '1.0x' },
    { val: 2.2, label: 'FAST' }
  ];

  let droneOn = false;
  let hudHidden = false;
  let speedIdx = 1;

  window.__STRADA_DRONE = {
    active: false, _init: false, _dt: 0.016,
    x: 0, y: 10, z: 0,
    yaw: 0, pitch: 0.2, fov: 54,
    targetYaw: 0, targetPitch: 0.2, targetFov: 54,
    vx: 0, vy: 0, vz: 0,
    moveX: 0, moveZ: 0, moveY: 0,
    speed: 1.0
  };

  function haptic() {
    try { if (navigator.vibrate) navigator.vibrate(8); } catch (_) {}
  }

  function setHudHidden(hidden) {
    hudHidden = !!hidden;
    document.body.classList.toggle('nx-hud-hidden', hudHidden);
    const panel = document.getElementById('nx-panel');
    if (hudHidden && panel) panel.classList.remove('open');
  }

  function setDrone(on) {
    const app = window.__stradaApp;
    droneOn = !!on;
    if (droneOn && app && app.menu && app.menu.page) {
      try { app.menu.close?.(); } catch (_) {}
    }
    const d = window.__STRADA_DRONE;
    d.active = droneOn;
    if (!droneOn) {
      d._init = false;
      d.moveX = 0; d.moveZ = 0; d.moveY = 0;
      d.vx = 0; d.vy = 0; d.vz = 0;
      setHudHidden(false);
    }
    document.body.classList.toggle('nx-drone', droneOn);
    const btn = document.getElementById('nx-drone-btn');
    if (btn) {
      btn.classList.toggle('on', droneOn);
      btn.innerHTML = ICONS.drone + '<span>' + (droneOn ? 'EXIT' : 'DRONE') + '</span>';
    }
    if (app) {
      try { app.invalidate?.(); } catch (_) {}
    }
  }

  function buildUI() {
    document.body.classList.add('nx-loading');

    // Top-center ultra-compact pill bar
    const bar = document.createElement('div');
    bar.id = 'nx-bar';

    const nxBtn = document.createElement('button');
    nxBtn.type = 'button';
    nxBtn.className = 'nx-pill';
    nxBtn.innerHTML = ICONS.nx + '<span>NX</span>';

    const droneBtn = document.createElement('button');
    droneBtn.id = 'nx-drone-btn';
    droneBtn.type = 'button';
    droneBtn.className = 'nx-pill';
    droneBtn.innerHTML = ICONS.drone + '<span>DRONE</span>';
    droneBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      haptic();
      setDrone(!droneOn);
    });

    bar.appendChild(nxBtn);
    bar.appendChild(droneBtn);

    // Subtle always-on watermark
    const wm = document.createElement('div');
    wm.id = 'nx-watermark';
    wm.innerHTML = '<span class="wm-dot"></span><span>@nexora_games2026</span>';

    // Floating eye restore button (when HUD is hidden)
    const eyeRestore = document.createElement('button');
    eyeRestore.id = 'nx-eye-restore';
    eyeRestore.type = 'button';
    eyeRestore.setAttribute('aria-label', 'Show HUD');
    eyeRestore.innerHTML = ICONS.eye;
    eyeRestore.addEventListener('click', (e) => {
      e.stopPropagation();
      haptic();
      setHudHidden(false);
    });

    // Cinema viewfinder brackets
    const vf = document.createElement('div');
    vf.id = 'nx-viewfinder';
    vf.innerHTML = '<i class="tl"></i><i class="tr"></i><i class="bl"></i><i class="br"></i>';

    const droneBadge = document.createElement('button');
    droneBadge.id = 'nx-drone-badge';
    droneBadge.type = 'button';
    droneBadge.innerHTML = '<span class="rec-dot"></span><span id="nx-drone-txt">DRONE · 54°</span>';
    droneBadge.addEventListener('click', (e) => {
      e.stopPropagation();
      haptic();
      window.__STRADA_DRONE.targetFov = 54;
    });

    // Compact Nexora drawer
    const panel = document.createElement('div');
    panel.id = 'nx-panel';
    panel.innerHTML = '<div class="nx-head"><span>Nexora Control</span><span class="nx-fps" id="nx-fps">-- FPS</span></div>';

    // Camera strip
    const camLbl = document.createElement('div');
    camLbl.className = 'nx-sub';
    camLbl.textContent = 'Kamera';
    panel.appendChild(camLbl);
    const camRow = document.createElement('div');
    camRow.className = 'nx-row-5';
    const camChips = [];
    CAMS.forEach((name, idx) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'nx-chip';
      b.textContent = name === 'Cockpit' ? 'POV' : name;
      b.addEventListener('click', (e) => {
        e.stopPropagation();
        haptic();
        setDrone(false);
        const app = window.__stradaApp;
        if (app && app.prefs) {
          app.prefs.camera = idx;
          app.applyPrefs?.();
          app.save?.();
          app.invalidate?.();
        }
        panel.classList.remove('open');
      });
      camChips.push(b);
      camRow.appendChild(b);
    });
    panel.appendChild(camRow);

    // Quality strip
    const qLbl = document.createElement('div');
    qLbl.className = 'nx-sub';
    qLbl.textContent = 'Grafik';
    panel.appendChild(qLbl);
    const qRow = document.createElement('div');
    qRow.className = 'nx-row-5';
    const qChips = [];
    QUALS.forEach((name, idx) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'nx-chip';
      b.textContent = name;
      b.addEventListener('click', (e) => {
        e.stopPropagation();
        haptic();
        const app = window.__stradaApp;
        if (app && app.prefs) {
          app.prefs.quality = idx;
          app.quality?.();
          app.applyPrefs?.();
          app.save?.();
          app.invalidate?.();
        }
      });
      qChips.push(b);
      qRow.appendChild(b);
    });
    panel.appendChild(qRow);

    // Quick cinematic actions
    const actRow = document.createElement('div');
    actRow.className = 'nx-row-4';
    const addAct = (label, fn) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'nx-chip';
      b.textContent = label;
      b.addEventListener('click', (e) => { e.stopPropagation(); haptic(); fn(); });
      actRow.appendChild(b);
    };
    addAct('PHOTO', () => {
      setDrone(false);
      panel.classList.remove('open');
      window.__stradaApp?.action?.('photo');
    });
    addAct('HIDE HUD', () => setHudHidden(true));
    addAct('MUSIC', () => window.__stradaApp?.action?.('next'));
    addAct('MUTE', () => window.__stradaApp?.action?.('sound'));
    panel.appendChild(actRow);

    // Premium Nexora Social Media Card
    const creator = document.createElement('div');
    creator.className = 'nx-creator';
    creator.innerHTML = '<div class="nx-creator-head"><span>Nexora Games</span><span class="nx-creator-tag">@nexora_games2026</span></div>';
    const socGrid = document.createElement('div');
    socGrid.className = 'nx-socials';
    SOCIALS.forEach((s) => {
      const a = document.createElement('a');
      a.className = 'nx-soc ' + s.key;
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

    nxBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      haptic();
      panel.classList.toggle('open');
    });

    // === Full-screen Drag-to-Look & 2-Finger Pinch FOV layer for Drone Mode ===
    const lookLayer = document.createElement('div');
    lookLayer.id = 'nx-drone-look';
    const pts = new Map();
    let dragId = null, lx = 0, ly = 0, pinchD = 0;
    const endPtr = (e) => {
      pts.delete(e.pointerId);
      if (dragId === e.pointerId) {
        dragId = null;
        if (pts.size === 1) {
          const first = pts.entries().next().value;
          dragId = first[0]; lx = first[1].x; ly = first[1].y;
        }
      }
      if (pts.size < 2) pinchD = 0;
    };
    lookLayer.addEventListener('pointerdown', (e) => {
      e.preventDefault(); e.stopPropagation();
      pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (pts.size === 1) { dragId = e.pointerId; lx = e.clientX; ly = e.clientY; }
      else if (pts.size === 2) {
        const vals = Array.from(pts.values());
        pinchD = Math.hypot(vals[1].x - vals[0].x, vals[1].y - vals[0].y) || 1;
      }
      try { lookLayer.setPointerCapture(e.pointerId); } catch (_) {}
    });
    lookLayer.addEventListener('pointermove', (e) => {
      if (!pts.has(e.pointerId)) return;
      e.preventDefault(); e.stopPropagation();
      pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
      const d = window.__STRADA_DRONE;
      if (pts.size === 2) {
        const vals = Array.from(pts.values());
        const dist = Math.hypot(vals[1].x - vals[0].x, vals[1].y - vals[0].y) || 1;
        if (pinchD > 0) d.targetFov = Math.max(24, Math.min(82, (d.targetFov || 54) * (pinchD / dist)));
        pinchD = dist;
        return;
      }
      if (dragId !== e.pointerId) return;
      const dx = e.clientX - lx, dy = e.clientY - ly;
      lx = e.clientX; ly = e.clientY;
      if (Math.abs(dx) > 120 || Math.abs(dy) > 120) return;
      d.targetYaw -= dx * 0.0052;
      d.targetPitch = Math.max(-1.25, Math.min(1.38, d.targetPitch + dy * 0.0046));
    });
    lookLayer.addEventListener('pointerup', endPtr);
    lookLayer.addEventListener('pointercancel', endPtr);

    // === Drone Controls ===
    const dCtrls = document.createElement('div');
    dCtrls.id = 'nx-drone-controls';

    const joy = document.createElement('div');
    joy.id = 'nx-drone-joy';
    joy.innerHTML = '<span class="nx-joy-lbl">FLY</span><div id="nx-drone-puck">' + ICONS.move + '</div>';
    const puck = joy.querySelector('#nx-drone-puck');
    let joyPid = null;
    const updJoy = (cx, cy) => {
      const r = joy.getBoundingClientRect();
      const mx = r.left + r.width * 0.5, my = r.top + r.height * 0.5;
      const maxR = Math.max(22, r.width * 0.36);
      let dx = cx - mx, dy = cy - my;
      const dist = Math.hypot(dx, dy);
      if (dist > maxR) { dx = (dx / dist) * maxR; dy = (dy / dist) * maxR; }
      const nx = dx / maxR, ny = dy / maxR;
      window.__STRADA_DRONE.moveX = Math.abs(nx) < 0.08 ? 0 : nx;
      window.__STRADA_DRONE.moveZ = Math.abs(ny) < 0.08 ? 0 : -ny;
      puck.style.transform = 'translate(' + dx.toFixed(1) + 'px,' + dy.toFixed(1) + 'px)';
    };
    const rstJoy = () => {
      joyPid = null;
      window.__STRADA_DRONE.moveX = 0;
      window.__STRADA_DRONE.moveZ = 0;
      puck.style.transform = 'translate(0px,0px)';
    };
    joy.addEventListener('pointerdown', (e) => {
      e.preventDefault(); e.stopPropagation(); haptic();
      joyPid = e.pointerId;
      try { joy.setPointerCapture(e.pointerId); } catch (_) {}
      updJoy(e.clientX, e.clientY);
    });
    joy.addEventListener('pointermove', (e) => {
      if (e.pointerId !== joyPid) return;
      e.preventDefault(); e.stopPropagation();
      updJoy(e.clientX, e.clientY);
    });
    joy.addEventListener('pointerup', (e) => { if (e.pointerId === joyPid) rstJoy(); });
    joy.addEventListener('pointercancel', (e) => { if (e.pointerId === joyPid) rstJoy(); });

    const dpad = document.createElement('div');
    dpad.id = 'nx-drone-pad';

    const eyeBtn = document.createElement('button');
    eyeBtn.type = 'button';
    eyeBtn.className = 'nx-dbtn sm';
    eyeBtn.innerHTML = ICONS.eyeOff + '<span>HUD</span>';
    eyeBtn.addEventListener('click', (e) => { e.stopPropagation(); haptic(); setHudHidden(true); });

    const spdBtn = document.createElement('button');
    spdBtn.type = 'button';
    spdBtn.className = 'nx-dbtn sm';
    spdBtn.innerHTML = ICONS.speed + '<span>' + SPEEDS[speedIdx].label + '</span>';
    spdBtn.addEventListener('click', (e) => {
      e.stopPropagation(); haptic();
      speedIdx = (speedIdx + 1) % SPEEDS.length;
      window.__STRADA_DRONE.speed = SPEEDS[speedIdx].val;
      spdBtn.innerHTML = ICONS.speed + '<span>' + SPEEDS[speedIdx].label + '</span>';
    });

    const col = document.createElement('div');
    col.className = 'nx-dcol';
    const elState = { up: false, down: false };
    const makeElev = (key, label, svg) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'nx-dbtn';
      b.innerHTML = svg + '<span>' + label + '</span>';
      const pids = new Set();
      const apply = () => {
        elState[key] = pids.size > 0;
        b.classList.toggle('active', elState[key]);
        window.__STRADA_DRONE.moveY = (elState.up ? 1 : 0) - (elState.down ? 1 : 0);
      };
      b.addEventListener('pointerdown', (e) => {
        e.preventDefault(); e.stopPropagation(); haptic();
        pids.add(e.pointerId);
        try { b.setPointerCapture(e.pointerId); } catch (_) {}
        apply();
      });
      const rel = (e) => { pids.delete(e.pointerId); apply(); };
      b.addEventListener('pointerup', rel);
      b.addEventListener('pointercancel', rel);
      return b;
    };
    col.appendChild(makeElev('up', 'UP', ICONS.up));
    col.appendChild(makeElev('down', 'DN', ICONS.down));

    dpad.appendChild(eyeBtn);
    dpad.appendChild(spdBtn);
    dpad.appendChild(col);
    dCtrls.appendChild(joy);
    dCtrls.appendChild(dpad);

    document.body.appendChild(vf);
    document.body.appendChild(wm);
    document.body.appendChild(lookLayer);
    document.body.appendChild(dCtrls);
    document.body.appendChild(bar);
    document.body.appendChild(eyeRestore);
    document.body.appendChild(droneBadge);
    document.body.appendChild(panel);

    // Sync active state & loading visibility
    setInterval(() => {
      const load = document.getElementById('load');
      const loading = load && !load.hidden && !load.classList.contains('done');
      document.body.classList.toggle('nx-loading', !!loading);

      const app = window.__stradaApp;
      if (droneOn) {
        const dt = document.getElementById('nx-drone-txt');
        if (dt) dt.textContent = 'DRONE · ' + Math.round(window.__STRADA_DRONE.fov || 54) + '°';
      }
      if (app) {
        const fpsEl = document.getElementById('nx-fps');
        if (fpsEl) fpsEl.textContent = (app.fps ? Math.round(app.fps) : '--') + ' FPS';
        if (panel.classList.contains('open') && app.prefs) {
          camChips.forEach((c, i) => c.classList.toggle('on', !droneOn && app.prefs.camera === i));
          qChips.forEach((c, i) => c.classList.toggle('on', app.prefs.quality === i));
        }
      }
    }, 280);
  }

  if (document.body) buildUI();
  else document.addEventListener('DOMContentLoaded', buildUI);
})();
