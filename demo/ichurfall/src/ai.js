// Boss AI. It drives a fighter through the same interface as the player's
// input (down / pressed / axisX / axisY), so bosses use exactly the moves,
// physics and rules the gods do. It reads the distance to its foe and what the
// foe is doing, then queues timed button presses: approach, keep range, mix
// punches, kicks and sweeps, jump in, block, and use its powers.

const rand = (a, b) => a + Math.random() * (b - a);
const chance = (p) => Math.random() < p;

/**
 * @param self  the boss fighter
 * @param foe   the player's fighter
 * @param style { aggression 0..1, blockRate 0..1, reaction s }
 */
export function createAI(self, foe, style = {}) {
  const S = { aggression: 0.6, blockRate: 0.35, reaction: 0.22, range: 1, ...style }; // range: longer arms, longer reach
  const held = new Set();
  let pressedNow = new Set();
  const queue = []; // { at, action, hold } — presses scheduled on the AI clock
  let clock = 0;
  let think = 0.6;    // seconds until the next decision
  let blockUntil = 0;
  let lastFoeMove = null;
  let enabled = true;
  let moveDir = 0;    // -1 / 0 / 1 held direction
  let moveUntil = 0;
  let zDir = 0;       // with depth: following the foe from lane to lane

  const press = (action, delay = 0, hold = 0.06) => queue.push({ at: clock + delay, action, hold });

  function decide() {
    const d = foe.x - self.x;
    const dist = Math.abs(d);
    const toward = Math.sign(d) || 1;
    const facing = self.facing;
    const r = Math.random();
    // Out of line: step across first; a wide sweep doesn't mind.
    if (S.depth && Math.abs(foe.z - self.z) > 40) {
      if (dist < 420 * S.range && r < 0.3) { if (chance(0.5)) press('heavy'); else { held.add('down'); press('heavy'); setTimeout0(() => held.delete('down'), 0.1); } think = 1.0; return; }
      if (dist > 420) { moveDir = toward; moveUntil = clock + 0.3; }
      think = 0.2;
      return;
    }

    if (dist > 760 * S.range) {
      // Far: run in, or throw the sun beam if it's ready.
      if (self.powerCd === 0 && r < 0.45) { press('power'); think = 1.0; return; }
      self.forceRun = true; moveDir = toward; moveUntil = clock + rand(0.5, 0.9); think = 0.5; return;
    }
    if (dist > 420 * S.range) {
      if (self.powerCd === 0 && r < 0.3) { press('power'); think = 0.9; return; }
      if (dist < 640 * S.range && r > 0.86) { self.forceRun = true; moveDir = toward; moveUntil = clock + 0.3; press(chance(0.6) ? 'light' : 'heavy', 0.2); think = 1.0; return; } // a rush, or a slide
      if (r < 0.2) { moveDir = toward; press('jump', 0); think = 1.1; press('heavy', 0.45); return; } // flip in, flying kick
      moveDir = toward; moveUntil = clock + rand(0.3, 0.6); think = 0.35; return;
    }
    if (dist > 230 * S.range) {
      if (r < S.aggression * 0.5) { moveDir = toward; moveUntil = clock + 0.25; think = 0.25; return; }
      if (r < S.aggression * 0.5 + 0.12) { // front push kick from mid range
        moveDir = facing; moveUntil = clock + 0.12; press('heavy', 0.02); think = 0.7; return;
      }
      moveDir = 0; think = rand(0.15, 0.35); return;
    }
    // A long weapon wants room: roll clear, then strike down the lane.
    if (S.spacer && self.powerCd === 0 && r < 0.3) { moveDir = -toward; moveUntil = clock + 0.5; press('dodge', 0.02); press('power', 0.7); think = 1.4; return; }
    if (S.spacer && r < 0.42) { moveDir = -toward; moveUntil = clock + rand(0.4, 0.7); think = 0.6; return; }
    // He hides behind his guard: seize him.
    if (foe.state === 'block' && dist < 190 * S.range && r < 0.55) { blockUntil = clock + 0.14; press('light', 0.05); think = 1.1; return; }
    // Close: attack, or step back out.
    if (r < 0.32) { // punch chain: jab, cross, palm
      press('light'); press('light', 0.2); if (chance(0.6)) { press('light', 0.42); if (chance(0.4)) press('light', 0.66); }
      think = 0.95; return;
    }
    if (r < 0.52) { press('heavy'); think = 0.8; return; } // roundhouse
    if (r < 0.66) { held.add('down'); press('heavy'); setTimeout0(() => held.delete('down'), 0.1); think = 0.8; return; } // sweep
    if (r < 0.74) { press('light'); press('light', 0.2); press('heavy', 0.42); think = 1.0; return; } // J J K finisher
    if (r < 0.82 && self.ichor >= 100) { press('ultimate'); think = 1.8; return; }
    // Back off a step to reset spacing.
    moveDir = -toward; moveUntil = clock + rand(0.25, 0.5); think = 0.45;
  }

  // Tiny scheduler on the AI clock for releasing held directions.
  const later = [];
  function setTimeout0(fn, delay) { later.push({ at: clock + delay, fn }); }

  return {
    update(dt = 1 / 60) {
      clock += dt;
      pressedNow = new Set();
      for (let i = later.length - 1; i >= 0; i--) if (later[i].at <= clock) { later[i].fn(); later.splice(i, 1); }
      if (!enabled || self.state === 'dead' || foe.state === 'dead') { held.clear(); queue.length = 0; return; }

      // Block a fresh attack from the foe when it comes in close.
      const dist = Math.abs(foe.x - self.x);
      if (foe.state === 'attack' && foe.move !== lastFoeMove && dist < 330 && self.state === 'move' && chance(S.blockRate)) {
        blockUntil = clock + S.reaction + 0.45;
      }
      lastFoeMove = foe.state === 'attack' ? foe.move : null;
      if (clock < blockUntil) held.add('block'); else held.delete('block');

      // Directions.
      held.delete('left'); held.delete('right');
      if (moveDir && clock < moveUntil) held.add(moveDir < 0 ? 'left' : 'right');
      else { moveDir = 0; self.forceRun = false; }

      // Lanes: toward the foe's, unhurried.
      const dz = foe.z - self.z;
      zDir = S.depth && Math.abs(dz) > 14 ? Math.sign(dz) : 0;

      // Scheduled presses.
      for (let i = queue.length - 1; i >= 0; i--) {
        const q = queue[i];
        if (q.at <= clock) {
          pressedNow.add(q.action);
          queue.splice(i, 1);
        }
      }
      // Ultimate whenever the meter fills and the foe is in reach.
      if (self.ichor >= 100 && dist < 900 && self.state === 'move' && chance(0.02)) pressedNow.add('ultimate');

      think -= dt;
      if (think <= 0 && self.state === 'move' && clock >= blockUntil && queue.length === 0) decide();
    },
    down: (a) => enabled && held.has(a),
    pressed: (a) => enabled && pressedNow.has(a),
    axisX() { return (held.has('right') ? 1 : 0) - (held.has('left') ? 1 : 0); },
    axisY() { if (S.depth) return zDir; return (held.has('down') ? 1 : 0) - (held.has('up') ? 1 : 0); },
    setEnabled(v) { enabled = v; if (!v) { held.clear(); queue.length = 0; } },
  };
}
