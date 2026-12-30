// Player input: keyboard (two hands), mouse and keyboard, and an optional
// controller, all mapped to the same actions. Both keyboard schemes are live at
// once because they don't share any keys. Bindings live in one table so a
// Controls screen can change them later.

export const ACTIONS = ['left', 'right', 'up', 'down', 'jump', 'light', 'heavy', 'power', 'ultimate', 'block', 'dodge', 'pause'];

export const DEFAULT_KEYS = {
  left: ['KeyA', 'ArrowLeft'],
  right: ['KeyD', 'ArrowRight'],
  up: ['KeyW', 'ArrowUp'],
  down: ['KeyS', 'ArrowDown'],
  jump: ['Space'],
  light: ['KeyJ'],
  heavy: ['KeyK'],
  power: ['KeyL', 'KeyQ'],
  ultimate: ['KeyI', 'KeyE'],
  block: ['KeyU', 'KeyF'],
  dodge: ['KeyO', 'ShiftLeft', 'ShiftRight'],
  pause: ['Escape', 'KeyP'],
};
// Two players on one keyboard: one on the left half, one on the right (or the numpad).
// The same shape on each side: three blows on the home row, three powers above.
export const VERSUS_KEYS = [
  { left: ['KeyA'], right: ['KeyD'], up: ['KeyW'], down: ['KeyS'], jump: ['Space'], light: ['KeyF'], heavy: ['KeyG'], dodge: ['KeyH'], block: ['KeyR'], power: ['KeyT'], ultimate: ['KeyY'], pause: ['Escape'] },
  { left: ['ArrowLeft'], right: ['ArrowRight'], up: ['ArrowUp'], down: ['ArrowDown'], jump: ['Slash', 'Numpad0'], light: ['KeyK', 'Numpad1'], heavy: ['KeyL', 'Numpad2'], dodge: ['Semicolon', 'Numpad3'], block: ['KeyO', 'Numpad4'], power: ['KeyI', 'Numpad5'], ultimate: ['BracketLeft', 'Numpad6'], pause: [] },
];
export const MOUSE_BUTTONS = { 0: 'light', 2: 'heavy' };

// Standard gamepad mapping (https://w3c.github.io/gamepad/#remapping).
const PAD_BUTTONS = { 0: 'jump', 1: 'power', 2: 'light', 3: 'heavy', 5: 'dodge', 6: 'block', 7: 'ultimate', 9: 'pause', 12: 'up', 13: 'down', 14: 'left', 15: 'right' };
const STICK_DEADZONE = 0.35;

// Keys the game owns: stop the page scrolling or the browser acting on them.
const BLOCK_DEFAULT = new Set(['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Tab', 'Slash', 'Quote']);

/** Gamepads in the order they were plugged in. Asked for once a picture, not once a step: asking is slow. */
let padList = [], padAt = -1;
export function pads() {
  const now = performance.now();
  if (now - padAt > 8) { padAt = now; padList = [...(navigator.getGamepads ? navigator.getGamepads() : [])].filter((p) => p && p.connected); }
  return padList;
}

/** opts.keys: fixed bindings (versus); opts.pad: which controller, 0 or 1 (default: whichever is plugged in). */
export function createInput(target = window, opts = {}) {
  const keyToAction = new Map();
  let bound = DEFAULT_KEYS;
  const setBindings = (keys) => {
    bound = keys;
    keyToAction.clear();
    for (const [action, codes] of Object.entries(keys)) for (const c of codes) keyToAction.set(c, action);
  };
  setBindings(opts.keys ?? DEFAULT_KEYS);

  const held = new Set();      // actions held by keyboard or mouse
  const padHeld = new Set();   // actions held on the controller this frame
  const pressedQueue = new Set();
  let pressedNow = new Set();
  let lastDevice = 'keyboard';
  let enabled = true;

  const press = (action) => { if (!held.has(action)) pressedQueue.add(action); held.add(action); };

  target.addEventListener('keydown', (e) => {
    if (BLOCK_DEFAULT.has(e.code) && enabled) e.preventDefault();
    const a = keyToAction.get(e.code);
    if (!a || e.repeat) return;
    lastDevice = 'keyboard';
    press(a);
  });
  target.addEventListener('keyup', (e) => {
    const a = keyToAction.get(e.code);
    if (a) held.delete(a);
  });
  target.addEventListener('blur', () => held.clear());

  const canvasMouse = (el) => {
    el.addEventListener('mousedown', (e) => {
      const a = MOUSE_BUTTONS[e.button];
      if (!a || !enabled) return;
      lastDevice = 'keyboard';
      press(a);
    });
    el.addEventListener('mouseup', (e) => { const a = MOUSE_BUTTONS[e.button]; if (a) held.delete(a); });
    el.addEventListener('contextmenu', (e) => e.preventDefault());
  };

  function pollPad() {
    const pad = pads()[opts.pad ?? 0];
    const now = new Set();
    if (pad) {
      for (const [i, a] of Object.entries(PAD_BUTTONS)) if (pad.buttons[i]?.pressed) now.add(a);
      const [x = 0, y = 0] = pad.axes;
      if (x < -STICK_DEADZONE) now.add('left');
      if (x > STICK_DEADZONE) now.add('right');
      if (y < -STICK_DEADZONE) now.add('up');
      if (y > STICK_DEADZONE) now.add('down');
      for (const a of now) if (!padHeld.has(a)) { pressedQueue.add(a); lastDevice = 'controller'; }
    }
    padHeld.clear();
    for (const a of now) padHeld.add(a);
  }

  return {
    attachMouse: canvasMouse,
    setBindings,
    get keys() { return bound; },
    /** Call once per fixed update, before reading. */
    update() {
      pollPad();
      pressedNow = new Set(pressedQueue);
      pressedQueue.clear();
    },
    down: (a) => enabled && (held.has(a) || padHeld.has(a)),
    pressed: (a) => enabled && pressedNow.has(a),
    axisX() { return (this.down('right') ? 1 : 0) - (this.down('left') ? 1 : 0); },
    axisY() { return (this.down('down') ? 1 : 0) - (this.down('up') ? 1 : 0); },
    get device() { return lastDevice; },
    setEnabled(v) { enabled = v; if (!v) { held.clear(); pressedQueue.clear(); } },
  };
}

/** Readable key names for the Controls screen. */
export function keyLabel(code) {
  if (code.startsWith('Key')) return code.slice(3);
  if (code.startsWith('Digit')) return code.slice(5);
  if (code.startsWith('Numpad')) return 'Num ' + code.slice(6);
  return { Space: 'Space', Escape: 'Esc', ShiftLeft: 'Shift', ShiftRight: 'Right Shift', ArrowLeft: '←', ArrowRight: '→', ArrowUp: '↑', ArrowDown: '↓', ControlLeft: 'Ctrl', ControlRight: 'Right Ctrl', AltLeft: 'Alt', AltRight: 'Right Alt', Semicolon: ';', Quote: "'", Comma: ',', Period: '.', Slash: '/', BracketLeft: '[', BracketRight: ']', Minus: '-', Equal: '=', Backquote: '`', Backslash: '\\' }[code] ?? code;
}
