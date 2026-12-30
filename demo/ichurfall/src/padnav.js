// Menus with a controller. Any pad can drive them: the stick or D-pad moves
// (on the fighter and arena screens it turns their rings, as the arrow keys do;
// elsewhere it moves between buttons), A chooses, B goes back, Start chooses or
// resumes, and the bumpers turn the fighter. In a battle the pads belong to the
// fighters (input.js), so nothing here happens until a screen is up again.
import { pads } from './input.js';

const A = 0, B = 1, LB = 4, RB = 5, START = 9, UP = 12, DOWN = 13, LEFT = 14, RIGHT = 15;
const STICK = 0.5, FIRST = 0.42, REPEAT = 0.15;
const KEYS = { up: 'ArrowUp', down: 'ArrowDown', left: 'ArrowLeft', right: 'ArrowRight' };
const RINGS = new Set(['select', 'venue']); // screens that read the arrow keys themselves

const key = (code) => window.dispatchEvent(new KeyboardEvent('keydown', { code, key: code, bubbles: true, cancelable: true }));
const shown = (el) => { const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(el).visibility !== 'hidden'; };

/** hooks: { current() name of the screen up, or null; screens; skip() the story; turn(dir) the fighter } */
export function createPadNav(hooks) {
  let was = new Set(), dir = null, holdT = 0;
  const off = () => document.body.classList.remove('pad');
  addEventListener('mousemove', off);
  addEventListener('keydown', (e) => { if (e.isTrusted) off(); });

  function focusables(root) {
    return [...root.querySelectorAll('button, input[type=range], summary')].filter((el) => !el.disabled && !el.closest('[hidden]') && shown(el));
  }
  function first(root) {
    return root.querySelector('.cta:not([hidden]):not(:disabled)') ?? focusables(root)[0];
  }
  // The nearest control that way, favouring ones straight ahead.
  function move(root, way) {
    const all = focusables(root), at = document.activeElement;
    if (!root.contains(at) || !all.includes(at)) { first(root)?.focus(); return; }
    if (at.type === 'range' && (way === 'left' || way === 'right')) {
      at.stepUp ? (way === 'right' ? at.stepUp(5) : at.stepDown(5)) : 0;
      at.dispatchEvent(new Event('input', { bubbles: true }));
      at.dispatchEvent(new Event('change', { bubbles: true }));
      return;
    }
    const r = at.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    const [dx, dy] = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] }[way];
    let best = null, score = Infinity;
    for (const el of all) {
      if (el === at) continue;
      const q = el.getBoundingClientRect(), x = q.left + q.width / 2 - cx, y = q.top + q.height / 2 - cy;
      const ahead = x * dx + y * dy, side = Math.abs(x * dy) + Math.abs(y * dx);
      if (ahead <= 4) continue;
      const s = ahead + side * 2.2;
      if (s < score) { score = s; best = el; }
    }
    best?.focus({ preventScroll: false });
  }

  function choose(name, root) {
    if (name === 'story') { hooks.skip(); return; }
    const at = document.activeElement;
    if (root.contains(at) && at.matches('button, summary')) at.click();
    else first(root)?.focus();
  }

  return {
    update(dt) {
      const list = pads(), now = new Set();
      let sx = 0, sy = 0;
      for (const p of list) {
        p.buttons.forEach((btn, i) => { if (btn.pressed) now.add(i); });
        if (Math.abs(p.axes[0] ?? 0) > Math.abs(sx)) sx = p.axes[0];
        if (Math.abs(p.axes[1] ?? 0) > Math.abs(sy)) sy = p.axes[1];
      }
      const want = now.has(UP) || sy < -STICK ? 'up' : now.has(DOWN) || sy > STICK ? 'down' : now.has(LEFT) || sx < -STICK ? 'left' : now.has(RIGHT) || sx > STICK ? 'right' : null;
      const before = was, fresh = (i) => now.has(i) && !before.has(i);
      const name = hooks.current(), root = name && hooks.screens[name];
      let step = false;
      if (want !== dir) { dir = want; holdT = 0; step = !!want; } else if (want) { holdT += dt; if (holdT > FIRST) { holdT -= REPEAT; step = true; } }
      was = now;
      if (!root || !list.length) return;
      const any = step || [A, B, START, LB, RB].some(fresh);
      if (any) document.body.classList.add('pad');
      if (step && name !== 'story') { if (RINGS.has(name)) key(KEYS[dir]); else move(root, dir); }
      if (fresh(A)) choose(name, root);
      if (fresh(START)) { if (name === 'pause') key('Escape'); else choose(name, root); }
      if (fresh(B)) key('Escape');
      if (name === 'select' && fresh(LB)) hooks.turn(-1);
      if (name === 'select' && fresh(RB)) hooks.turn(1);
    },
  };
}
