// Versioned save in localStorage, with an in-memory fallback when storage is
// blocked (private windows, embedded players). The game works either way.

const KEY = 'ichorfall.save';
const VERSION = 1;

const DEFAULTS = () => ({ version: VERSION, coins: 0, unlocked: ['zeus', 'poseidon', 'athena'], chapter: 1, best: {}, settings: { muted: false, volume: 0.8, shake: true, ichor: true, hints: true, arena: 'olympus', hq: !(/Android|iPhone|iPad|iPod/i.test(navigator.userAgent)) } });

let memory = null;

function read() {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return null;
    return JSON.parse(raw);
  } catch {
    return memory;
  }
}

function migrate(data) {
  if (!data || typeof data !== 'object') return DEFAULTS();
  const out = { ...DEFAULTS(), ...data };
  out.version = VERSION;
  out.settings = { ...DEFAULTS().settings, ...(data.settings ?? {}) };
  if (!Array.isArray(out.unlocked)) out.unlocked = DEFAULTS().unlocked;
  out.chapter = Math.max(1, Math.floor(Number(out.chapter) || 1)); // chapters reached
  if (out.chapter > 1 && !out.unlocked.includes('hyperion')) out.unlocked = [...out.unlocked, 'hyperion']; // beaten before titans could be won
  out.coins = Math.max(0, Math.floor(Number(out.coins) || 0));
  return out;
}

export function loadSave() {
  return migrate(read() ?? memory);
}

export function writeSave(data) {
  memory = data;
  try {
    localStorage.setItem(KEY, JSON.stringify(data));
  } catch {
    // Storage blocked: keep the in-memory copy for this session.
  }
}
