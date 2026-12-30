// Mobile touch controller for Ichorfall.
// Strict non-duplication rule:
// - The game's ORIGINAL skill medallions (.hud-skills .disc[data-disc=power|ultimate])
//   are made directly tappable instead of creating duplicate skill buttons.
// - Only the missing controls required to play on a touchscreen (movement thumbstick,
//   Light, Heavy, Jump, Block, Dodge, and a Pause button) are added.
// - Auto-hides when using a physical keyboard or gamepad, and outside active combat.

const IS_TOUCH_DEVICE =
  /Android|iPhone|iPad|iPod/i.test(navigator.userAgent) ||
  'ontouchstart' in window ||
  (navigator.maxTouchPoints || 0) > 0;

if (IS_TOUCH_DEVICE) {
  document.body.classList.add('touch-active');
}

const DEFAULT_ACTION_CODE = {
  left: 'KeyA',
  right: 'KeyD',
  up: 'KeyW',
  down: 'KeyS',
  jump: 'Space',
  light: 'KeyJ',
  heavy: 'KeyK',
  power: 'KeyL',
  ultimate: 'KeyI',
  block: 'KeyU',
  dodge: 'KeyO',
  pause: 'Escape',
};

// Resolve the user's current keybinding for an action so virtual controls
// stay in sync even if they rebind keys in the game's Controls screen.
function codeFor(action) {
  try {
    const raw = localStorage.getItem('ichorfall.save');
    if (raw) {
      const parsed = JSON.parse(raw);
      const custom = parsed?.settings?.keys?.[action]?.[0];
      if (custom) return custom;
    }
  } catch { /* ignore storage errors */ }
  return DEFAULT_ACTION_CODE[action];
}

const heldCodes = new Map(); // code -> refCount
function sendKey(type, code) {
  if (!code) return;
  window.dispatchEvent(new KeyboardEvent(type, {
    code,
    key: code,
    bubbles: true,
    cancelable: true,
  }));
}

function pressAction(action) {
  const code = codeFor(action);
  const count = heldCodes.get(code) || 0;
  heldCodes.set(code, count + 1);
  if (count === 0) sendKey('keydown', code);
}

function releaseAction(action) {
  const code = codeFor(action);
  const count = heldCodes.get(code) || 0;
  if (count <= 1) {
    heldCodes.delete(code);
    sendKey('keyup', code);
  } else {
    heldCodes.set(code, count - 1);
  }
}

function releaseAll() {
  for (const code of [...heldCodes.keys()]) {
    sendKey('keyup', code);
  }
  heldCodes.clear();
  document.querySelectorAll('.mc-btn.pressed, .mc-pause.pressed, .disc.touch-pressed')
    .forEach((el) => el.classList.remove('pressed', 'touch-pressed'));
  resetStickVisual();
}

function haptic() {
  try { navigator.vibrate?.(8); } catch { /* unsupported */ }
}

// --- Build only the missing on-screen controls -----------------------------
const root = document.createElement('div');
root.id = 'mobile-controls';
root.setAttribute('aria-label', 'Touch controls');
root.innerHTML = `
  <button type="button" class="mc-pause" data-mc-pause aria-label="Pause">
    <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="6" y="5" width="4" height="14" rx="1"/><rect x="14" y="5" width="4" height="14" rx="1"/></svg>
  </button>

  <div class="mc-stick" data-mc-stick aria-label="Move">
    <div class="mc-stick-arrows" aria-hidden="true"></div>
    <div class="mc-knob" data-mc-knob aria-hidden="true"></div>
  </div>

  <div class="mc-actions">
    <button type="button" class="mc-btn mc-jump" data-mc-action="jump" aria-label="Jump">
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 19V6m0 0l-5 5m5-5l5 5"/></svg>
      <span>Jump</span>
    </button>
    <button type="button" class="mc-btn mc-heavy" data-mc-action="heavy" aria-label="Heavy attack">
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14.5 4.5l5 5L8 21H3v-5L14.5 4.5z"/><path d="M12 7l5 5"/></svg>
      <span>Heavy</span>
    </button>
    <button type="button" class="mc-btn mc-light" data-mc-action="light" aria-label="Light attack">
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 19L19 5m0 0h-6m6 0v6"/><path d="M7 13l4 4"/></svg>
      <span>Light</span>
    </button>
    <button type="button" class="mc-btn mc-block" data-mc-action="block" aria-label="Block">
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6l8-3z"/></svg>
      <span>Block</span>
    </button>
    <button type="button" class="mc-btn mc-dodge" data-mc-action="dodge" aria-label="Dodge">
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12h12m0 0l-4-4m4 4l-4 4"/><path d="M19 6v12"/></svg>
      <span>Dodge</span>
    </button>
  </div>
`;
document.body.appendChild(root);

const stickEl = root.querySelector('[data-mc-stick]');
const knobEl = root.querySelector('[data-mc-knob]');
const pauseBtn = root.querySelector('[data-mc-pause]');

// --- Multi-touch virtual thumbstick (WASD / Arrow movement) ----------------
let stickPointerId = null;
const stickDirs = { left: false, right: false, up: false, down: false };

function setStickDir(dir, on) {
  if (stickDirs[dir] === on) return;
  stickDirs[dir] = on;
  if (on) pressAction(dir);
  else releaseAction(dir);
}

function resetStickVisual() {
  stickPointerId = null;
  knobEl.style.transform = 'translate3d(0px, 0px, 0px)';
  setStickDir('left', false);
  setStickDir('right', false);
  setStickDir('up', false);
  setStickDir('down', false);
}

function updateStick(clientX, clientY) {
  const rect = stickEl.getBoundingClientRect();
  const cx = rect.left + rect.width / 2;
  const cy = rect.top + rect.height / 2;
  const maxR = rect.width * 0.34;
  let dx = clientX - cx;
  let dy = clientY - cy;
  const dist = Math.hypot(dx, dy);
  if (dist > maxR) {
    dx = (dx / dist) * maxR;
    dy = (dy / dist) * maxR;
  }
  knobEl.style.transform = `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, 0px)`;
  const nx = dx / maxR;
  const ny = dy / maxR;
  const dead = 0.28;
  setStickDir('left', nx < -dead);
  setStickDir('right', nx > dead);
  setStickDir('up', ny < -dead);
  setStickDir('down', ny > dead);
}

stickEl.addEventListener('pointerdown', (e) => {
  e.preventDefault();
  e.stopPropagation();
  showTouchMode();
  if (stickPointerId !== null) return;
  stickPointerId = e.pointerId;
  stickEl.setPointerCapture?.(e.pointerId);
  updateStick(e.clientX, e.clientY);
});

stickEl.addEventListener('pointermove', (e) => {
  if (e.pointerId !== stickPointerId) return;
  e.preventDefault();
  updateStick(e.clientX, e.clientY);
});

const endStick = (e) => {
  if (e.pointerId !== stickPointerId) return;
  resetStickVisual();
};
stickEl.addEventListener('pointerup', endStick);
stickEl.addEventListener('pointercancel', endStick);
stickEl.addEventListener('lostpointercapture', endStick);

// --- Action buttons (multi-touch safe) -------------------------------------
for (const btn of root.querySelectorAll('[data-mc-action]')) {
  const action = btn.dataset.mcAction;
  const activePointers = new Set();

  btn.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    e.stopPropagation();
    showTouchMode();
    if (!activePointers.size) {
      btn.classList.add('pressed');
      haptic();
      pressAction(action);
    }
    activePointers.add(e.pointerId);
    btn.setPointerCapture?.(e.pointerId);
  });

  const release = (e) => {
    if (!activePointers.has(e.pointerId)) return;
    activePointers.delete(e.pointerId);
    if (!activePointers.size) {
      btn.classList.remove('pressed');
      releaseAction(action);
    }
  };
  btn.addEventListener('pointerup', release);
  btn.addEventListener('pointercancel', release);
  btn.addEventListener('lostpointercapture', release);
}

// --- Pause button ----------------------------------------------------------
pauseBtn.addEventListener('pointerdown', (e) => {
  e.preventDefault();
  e.stopPropagation();
  haptic();
  pauseBtn.classList.add('pressed');
  if (window.__ichorfall?.pause) window.__ichorfall.pause();
  else {
    sendKey('keydown', 'Escape');
    setTimeout(() => sendKey('keyup', 'Escape'), 40);
  }
});
pauseBtn.addEventListener('pointerup', () => pauseBtn.classList.remove('pressed'));
pauseBtn.addEventListener('pointercancel', () => pauseBtn.classList.remove('pressed'));

// --- Wire the game's ORIGINAL skill medallions (.hud-skills .disc) ---------
// No duplicate Power or Ultimate buttons are created!
function bindOriginalDisc(disc) {
  if (!disc || disc.dataset.touchBound === '1') return;
  const action = disc.dataset.disc; // 'power' or 'ultimate'
  if (!action) return;
  disc.dataset.touchBound = '1';
  const pointers = new Set();

  disc.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    e.stopPropagation();
    showTouchMode();
    if (!pointers.size) {
      disc.classList.add('touch-pressed');
      haptic();
      pressAction(action);
    }
    pointers.add(e.pointerId);
    disc.setPointerCapture?.(e.pointerId);
  });

  const release = (e) => {
    if (!pointers.has(e.pointerId)) return;
    pointers.delete(e.pointerId);
    if (!pointers.size) {
      disc.classList.remove('touch-pressed');
      releaseAction(action);
    }
  };
  disc.addEventListener('pointerup', release);
  disc.addEventListener('pointercancel', release);
  disc.addEventListener('lostpointercapture', release);
}

function scanHudDiscs() {
  document.querySelectorAll('.hud-skills:not(.hud-skills-2) .disc[data-disc]')
    .forEach(bindOriginalDisc);
}

// --- Battle-state & physical controller visibility tracking ----------------
let touchHiddenForPad = false;
function showTouchMode() {
  touchHiddenForPad = false;
  document.body.classList.add('touch-active');
}

function syncVisibility() {
  const hud = document.querySelector('.hud');
  if (hud) scanHudDiscs();
  const loading = document.getElementById('loading');
  const loadingVisible = loading && !loading.hidden;
  const screenOpen = !!document.querySelector('.screen:not([hidden])');
  const live = !!hud && !loadingVisible && !screenOpen && !touchHiddenForPad;
  const hasLive = document.body.classList.contains('battle-live');
  if (live && !hasLive) {
    document.body.classList.add('battle-live');
  } else if (!live && hasLive) {
    releaseAll();
    document.body.classList.remove('battle-live');
  }
}

let syncQueued = false;
function scheduleSync() {
  if (syncQueued) return;
  syncQueued = true;
  requestAnimationFrame(() => {
    syncQueued = false;
    syncVisibility();
  });
}

const observer = new MutationObserver((records) => {
  for (const r of records) {
    if (r.type === 'attributes' && r.target === document.body) continue;
    scheduleSync();
    return;
  }
});
observer.observe(document.body, {
  childList: true,
  subtree: true,
  attributes: true,
  attributeFilter: ['hidden'],
});

// Hide touch overlay cleanly if a real Bluetooth gamepad connects and is used
window.addEventListener('gamepadconnected', () => {
  touchHiddenForPad = true;
  releaseAll();
  syncVisibility();
});

// Re-enable on any real touch interaction
window.addEventListener('touchstart', () => {
  if (touchHiddenForPad) {
    showTouchMode();
    syncVisibility();
  }
}, { passive: true });

// Safety: never keep keys stuck on app background/blur
window.addEventListener('blur', releaseAll);
document.addEventListener('visibilitychange', () => {
  if (document.hidden) releaseAll();
});

// Also check for touch device fallback on non-touch preview emulators that still support mouse clicks
syncVisibility();
