// Blows, swings, falls, breaking stone and the gods' powers (thunder, quakes,
// waves, fire, lifting, chimes) are recorded clips made with ElevenLabs
// (art/elevenlabs/prompts.md), several takes of each so no two sound alike.
// Until they load, the sound is synthesized here.
// Browsers only allow sound after the player interacts, so audio starts on
// the first key press or click.

let ctx = null;
let master = null;
let muted = false;
let volume = 0.8;

export function unlockAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = volume * 0.62;
  master.connect(ctx.destination);
  loadSamples();
  if (wanted) setMusic(wanted);
}

// --- Music --------------------------------------------------------------------
// Two looping tracks made with ElevenLabs Music: one for the menus, one for
// fights. They stream through <audio> elements and crossfade.
const MUSIC_LEVEL = 0.32;
const tracks = {};
let wanted = null;
function track(name) {
  if (!tracks[name]) {
    const el = new Audio(`assets/audio/music-${name}.mp3`);
    el.loop = true;
    el.preload = 'auto';
    const g = ctx.createGain();
    g.gain.value = 0;
    ctx.createMediaElementSource(el).connect(g).connect(master);
    tracks[name] = { el, g, stop: 0 };
  }
  return tracks[name];
}
/** Fade to the 'menu' or 'battle' theme, or to silence with null. The battle theme starts from the top each fight. */
export function setMusic(name) {
  const fresh = name !== wanted;
  wanted = name;
  if (!ctx) return;
  const t = ctx.currentTime;
  for (const n of ['menu', 'battle']) {
    if (n !== name && !tracks[n]) continue;
    const tr = track(n), on = n === name;
    tr.g.gain.cancelScheduledValues(t);
    tr.g.gain.setValueAtTime(tr.g.gain.value, t);
    tr.g.gain.linearRampToValueAtTime(on ? MUSIC_LEVEL : 0, t + (on ? 1.2 : 0.8));
    clearTimeout(tr.stop);
    if (on) {
      if (fresh && n === 'battle') tr.el.currentTime = 0;
      if (tr.el.paused) tr.el.play().catch(() => {});
    } else {
      tr.stop = setTimeout(() => tr.el.pause(), 900);
    }
  }
}

// --- Story voices -------------------------------------------------------------
// The story's spoken lines, recorded with ElevenLabs voices designed for each
// god (art/elevenlabs/voices.md). The music dips while one speaks.
const voices = {};  // name -> AudioBuffer
let voiceSrc = null, voiceGain = null, voicesOn = true;
const DUCK = 0.35;
/** Load and decode the named lines; resolves when all have loaded or failed. */
export function loadVoices(names) {
  if (!ctx) return Promise.resolve();
  return Promise.all(names.filter((n) => !voices[n]).map((n) => fetch(`assets/voice/${n}.mp3`)
    .then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(r.status)))
    .then((data) => ctx.decodeAudioData(data)).then((buf) => { voices[n] = buf; shapes[n] = mouthShapes(buf); }).catch(() => {})));
}
/** What a mouth does through a line, sixty times a second: how loud the voice is, and
 *  how dark. A hiss (s, f) is all high sound and nearly shuts the lips; a deep, dark
 *  sound (o, u) rounds them. */
const shapes = {};
function mouthShapes(buf) {
  const d = buf.getChannelData(0), hop = Math.max(1, Math.round(buf.sampleRate / 60)), n = Math.ceil(d.length / hop);
  const loud = new Float32Array(n), high = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    let sum = 0, cross = 0;
    const from = i * hop, to = Math.min(d.length, from + hop);
    for (let j = from; j < to; j++) { sum += d[j] * d[j]; if (j > from && (d[j] > 0) !== (d[j - 1] > 0)) cross++; }
    loud[i] = Math.sqrt(sum / Math.max(1, to - from));
    high[i] = (cross / Math.max(1, to - from)) * buf.sampleRate / 2; // about the pitch of its strongest sound, in Hz
  }
  const full = [...loud].sort((a, b) => a - b)[Math.floor(n * 0.93)] || 1;
  const open = new Float32Array(n), round = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const v = Math.min(1, Math.max(0, loud[i] / full - 0.07) * 1.08), hiss = Math.min(1, Math.max(0, (high[i] - 2200) / 2200));
    open[i] = v ** 0.8 * (1 - 0.8 * hiss);
    round[i] = v > 0.12 ? Math.min(1, Math.max(0, (620 - high[i]) / 380)) : 0;
  }
  return { open, round };
}
let voiceAt = 0, voiceName = null;
/** The mouth of whoever is speaking, as it is heard now: [open, round], or null if no voice is running. */
export function voiceMouth() {
  const s = voiceSrc && shapes[voiceName];
  if (!s) return null;
  const i = Math.floor((ctx.currentTime - voiceAt - (ctx.outputLatency || ctx.baseLatency || 0)) * 60);
  return [s.open[i] ?? 0, s.round[i] ?? 0];
}
/** How long a line runs in seconds, or 0 if it can't be heard (not loaded, voices off, muted). */
export function voiceLength(name) { return voicesOn && !muted && voices[name] ? voices[name].duration : 0; }
export function setVoices(on) { voicesOn = on; if (!on) stopVoice(); }
function duck(on) {
  const tr = ctx && wanted && tracks[wanted];
  if (!tr) return;
  const t = ctx.currentTime;
  tr.g.gain.cancelScheduledValues(t);
  tr.g.gain.setValueAtTime(tr.g.gain.value, t);
  tr.g.gain.linearRampToValueAtTime(MUSIC_LEVEL * (on ? DUCK : 1), t + (on ? 0.25 : 0.8));
}
/** Speak a line, cutting off any line still speaking. */
export function playVoice(name) {
  stopVoice(true);
  if (!voiceLength(name)) return;
  voiceSrc = ctx.createBufferSource();
  voiceGain = ctx.createGain();
  voiceSrc.buffer = voices[name];
  voiceGain.gain.value = 1.15;
  voiceSrc.connect(voiceGain).connect(master);
  const me = voiceSrc;
  me.onended = () => { if (voiceSrc === me) { voiceSrc = null; duck(false); } };
  duck(true);
  me.start();
  voiceAt = ctx.currentTime;
  voiceName = name;
}
export function stopVoice(keepDuck = false) {
  if (!voiceSrc) return;
  const s = voiceSrc, g = voiceGain, t = ctx.currentTime;
  voiceSrc = null;
  g.gain.setValueAtTime(g.gain.value, t);
  g.gain.linearRampToValueAtTime(0.0001, t + 0.12);
  s.stop(t + 0.14);
  if (!keepDuck) duck(false);
}

// --- Fight voices -------------------------------------------------------------
// Grunts on effort, cries when hurt, screams when knocked down or killed, and a
// battle cry with each ultimate (art/elevenlabs/fighter-voices.md). Nine voices
// were recorded; gods without their own share one, set apart by pitch.
const FIGHT_VOICE = {
  ares: 'warrior', odin: 'warrior', ogun: 'warrior', tyr: 'warrior', anubis: 'warrior', amadioha: 'warrior',
  ikenga: 'warrior', babaluaye: 'warrior', erlang: 'warrior',
  apollo: 'horus', ochosi: 'horus', loki: 'wukong', nezha: 'wukong', anansi: 'wukong',
  artemis: 'athena', freya: 'athena', oya: 'athena', oshun: 'athena', sekhmet: 'athena', medusa: 'athena',
  iapetus: 'hades', hyperion: 'hades', atlas: 'hades', kronos: 'hades',
  earthborn: 'warrior', cinderspawn: 'warrior', stoneshield: 'warrior', fury: 'athena',
  crius: 'hades', oceanus: 'hades', surtr: 'hades', set: 'warrior', chiyou: 'warrior', sasabonsam: 'wukong',
};
const FIGHT_PITCH = {
  ares: 0.94, odin: 0.9, ogun: 0.88, anubis: 0.96, amadioha: 0.93, ikenga: 1.03, babaluaye: 0.98, erlang: 1.06,
  apollo: 1.07, ochosi: 0.96, loki: 1.05, nezha: 1.12,
  artemis: 1.07, freya: 1.02, oya: 0.97, oshun: 1.1, sekhmet: 0.92, medusa: 0.9,
  iapetus: 0.8, hyperion: 0.78, atlas: 0.72, kronos: 0.7,
  earthborn: 0.62, cinderspawn: 0.7, stoneshield: 0.56, fury: 1.28,
  crius: 0.76, oceanus: 0.73, surtr: 0.66, set: 1.02, chiyou: 0.84, sasabonsam: 0.82,
};
const FIGHT_SET = { effort: 4, hurt: 4, down: 2, death: 1 };
const WORDLESS = new Set(['earthborn', 'cinderspawn', 'stoneshield', 'fury']); // the waves' titans roar for a battle cry
const cryOf = (id) => (WORDLESS.has(id) ? 'titan-roar' : `${id}-cry`);
const fightClips = {}; // 'zeus-hurt' -> [AudioBuffer], 'ares-cry' -> [AudioBuffer]
const fightVoiceOf = (id) => FIGHT_VOICE[id] ?? id;
function loadFight(name, n) {
  if (fightClips[name]) return;
  fightClips[name] = [];
  for (let k = 1; k <= n; k++) {
    const file = n > 1 ? `${name}-${k}` : name;
    fetch(`assets/voice/fight/${file}.mp3`).then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(r.status)))
      .then((data) => ctx.decodeAudioData(data)).then((buf) => fightClips[name].push(buf)).catch(() => {});
  }
}
/** Load the fight voices for these fighter or titan ids (call once audio is unlocked). */
export function loadFightVoices(ids) {
  if (!ctx) return;
  for (const id of ids) {
    const v = fightVoiceOf(id);
    for (const [kind, n] of Object.entries(FIGHT_SET)) loadFight(`${v}-${kind}`, n);
    loadFight(cryOf(id), WORDLESS.has(id) ? 2 : 1);
  }
}
let fightEnds = []; // when each voice now sounding will stop (performance clock)
/**
 * A fighter cries out: kind is 'effort', 'hurt', 'down', 'death' or 'cry'.
 * Follows the Voices setting. `gain` lowers the voices of the crowd.
 */
export function fightVoice(id, kind, gain = 1) {
  if (!ctx || muted || !voicesOn) return false;
  const name = kind === 'cry' ? cryOf(id) : `${fightVoiceOf(id)}-${kind}`;
  const takes = fightClips[name];
  const now = performance.now() / 1000;
  fightEnds = fightEnds.filter((t) => t > now);
  if (!takes?.length || fightEnds.length >= 3) return false;
  let k = Math.floor(Math.random() * takes.length);
  if (takes.length > 1 && k === lastTake[name]) k = (k + 1) % takes.length;
  lastTake[name] = k;
  const src = ctx.createBufferSource(), g = ctx.createGain();
  src.buffer = takes[k];
  src.playbackRate.value = (FIGHT_PITCH[id] ?? 1) * (1 + (Math.random() * 2 - 1) * 0.03);
  g.gain.value = gain * (kind === 'cry' ? 1.2 : 0.95);
  src.connect(g).connect(master);
  fightEnds.push(now + takes[k].duration / src.playbackRate.value);
  src.start();
  return true;
}

// --- Recorded clips ---------------------------------------------------------
const TAKES = {
  hit: 4, 'hit-heavy': 4, swing: 4, block: 4, stone: 4, shatter: 4, fall: 4,
  thunder: 4, 'thunder-big': 4, quake: 4, lift: 4, wave: 3, fire: 4, chime: 3,
  'titan-roar': 4, coins: 4, victory: 4, defeat: 4, click: 4,
};
const clips = {};   // name -> [AudioBuffer]
const lastTake = {};
function loadSamples() {
  for (const [name, n] of Object.entries(TAKES)) {
    clips[name] = [];
    for (let k = 1; k <= n; k++) {
      fetch(`assets/audio/${name}-${k}.mp3`).then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(r.status)))
        .then((data) => ctx.decodeAudioData(data)).then((buf) => clips[name].push(buf)).catch(() => {});
    }
  }
}
/**
 * Play a random take of a clip (never the same one twice running), cut off
 * with a fade after `len` seconds if given. False if none has loaded.
 */
function play(name, gain = 1, spread = 0.05, len = 0) {
  const takes = clips[name];
  if (!ctx || muted || !takes?.length) return false;
  let k = Math.floor(Math.random() * takes.length);
  if (takes.length > 1 && k === lastTake[name]) k = (k + 1) % takes.length;
  lastTake[name] = k;
  const src = ctx.createBufferSource(), g = ctx.createGain();
  src.buffer = takes[k];
  src.playbackRate.value = 1 + (Math.random() * 2 - 1) * spread;
  g.gain.value = gain;
  src.connect(g).connect(master);
  src.start();
  if (len > 0 && len < takes[k].duration) {
    const t = ctx.currentTime, fade = Math.min(0.4, len * 0.4);
    g.gain.setValueAtTime(gain, t + len - fade);
    g.gain.linearRampToValueAtTime(0.0001, t + len);
    src.stop(t + len + 0.02);
  }
  return true;
}

/** Titans arriving: a wave climbing onto the field, or a titan lord stepping in. */
export function sfxRoar() { play('titan-roar', 0.8, 0.06); }
/** A menu button pressed. */
export function sfxClick() { play('click', 0.35, 0.04); }
/** Coins spent on a god. */
export function sfxCoins() { play('coins', 0.6, 0.03); }
/** The end of a fight: a fanfare or a dark sting. */
export function sfxResult(won) { play(won ? 'victory' : 'defeat', 0.75, 0); }

/** A blow turned aside by a shield or guard. */
export function sfxBlock() {
  if (!play('block', 0.7)) sfxHit(0.4);
}

/** A body hitting the floor; `k` is how hard (0 to 1). */
export function sfxFall(k = 0.5) {
  if (!play('fall', 0.35 + 0.45 * Math.min(1, k), 0.07)) sfxHit(0.3 + 0.35 * k);
}

/** 0 to 1; nothing at all is played at 0. */
export function setVolume(v) { volume = v; muted = v <= 0; if (master) master.gain.value = v * 0.62; if (muted) stopVoice(); }

function noise(duration) {
  const len = Math.floor(ctx.sampleRate * duration);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
  const src = ctx.createBufferSource();
  src.buffer = buf;
  return src;
}

function env(node, t, attack, hold, release, peak) {
  node.gain.setValueAtTime(0, t);
  node.gain.linearRampToValueAtTime(peak, t + attack);
  node.gain.setValueAtTime(peak, t + attack + hold);
  node.gain.exponentialRampToValueAtTime(0.0001, t + attack + hold + release);
}

/** Body blow: a low thump with a short crunch. */
export function sfxHit(strength = 1) {
  if (!ctx || muted) return;
  if (strength >= 1 ? play('hit-heavy', 1) : strength >= 0.6 ? play('hit', 0.6 + 0.4 * strength) : play('block', 0.6)) return;
  const t = ctx.currentTime;
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = 'sine';
  o.frequency.setValueAtTime(140, t);
  o.frequency.exponentialRampToValueAtTime(45, t + 0.18);
  env(g, t, 0.002, 0.02, 0.2, 0.7 * strength);
  o.connect(g).connect(master);
  o.start(t); o.stop(t + 0.3);
  const n = noise(0.12);
  const f = ctx.createBiquadFilter();
  f.type = 'bandpass'; f.frequency.value = 1800; f.Q.value = 0.8;
  const ng = ctx.createGain();
  env(ng, t, 0.001, 0.01, 0.08, 0.35 * strength);
  n.connect(f).connect(ng).connect(master);
  n.start(t);
}

/** A blow ringing off stone: a hard knock with no body to it. */
export function sfxClank() {
  if (!ctx || muted) return;
  if (play('stone', 0.75)) return;
  const t = ctx.currentTime;
  for (const [hz, peak, rel] of [[620, 0.3, 0.07], [1370, 0.16, 0.05]]) {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = 'triangle';
    o.frequency.setValueAtTime(hz * (0.95 + Math.random() * 0.1), t);
    o.frequency.exponentialRampToValueAtTime(hz * 0.6, t + rel);
    env(g, t, 0.001, 0.004, rel, peak);
    o.connect(g).connect(master);
    o.start(t); o.stop(t + 0.2);
  }
  const n = noise(0.06), f = ctx.createBiquadFilter(), g = ctx.createGain();
  f.type = 'highpass'; f.frequency.value = 2400;
  env(g, t, 0.001, 0.005, 0.04, 0.25);
  n.connect(f).connect(g).connect(master);
  n.start(t);
}

/** Stone breaking: a crack, then pieces falling. */
export function sfxShatter() {
  if (!ctx || muted) return;
  if (play('shatter', 0.9, 0.03)) return;
  sfxHit(1);
  const t = ctx.currentTime;
  for (let i = 0; i < 9; i++) {
    const at = t + (i === 0 ? 0 : 0.04 + Math.random() * 0.7), n = noise(0.14), f = ctx.createBiquadFilter(), g = ctx.createGain();
    f.type = 'bandpass'; f.Q.value = 1.2; f.frequency.value = i === 0 ? 900 : 500 + Math.random() * 1500;
    env(g, at, 0.001, 0.01, i === 0 ? 0.3 : 0.09, i === 0 ? 0.7 : 0.28 * Math.random() + 0.06);
    n.connect(f).connect(g).connect(master);
    n.start(at);
  }
}

/** Swing whoosh. */
export function sfxSwing() {
  if (!ctx || muted) return;
  if (play('swing', 0.45, 0.08)) return;
  const t = ctx.currentTime;
  const n = noise(0.2);
  const f = ctx.createBiquadFilter();
  f.type = 'bandpass'; f.Q.value = 2;
  f.frequency.setValueAtTime(500, t);
  f.frequency.exponentialRampToValueAtTime(2200, t + 0.15);
  const g = ctx.createGain();
  env(g, t, 0.03, 0.03, 0.12, 0.18);
  n.connect(f).connect(g).connect(master);
  n.start(t);
}

/** Thunder: a sharp crack that rolls off into a low rumble. */
export function sfxThunder(big = false) {
  if (!ctx || muted) return;
  if (big ? play('thunder-big', 0.95, 0.04) : play('thunder', 0.7, 0.06, 1.6)) return;
  const t = ctx.currentTime;
  const dur = big ? 1.6 : 0.7;
  const n = noise(dur);
  const f = ctx.createBiquadFilter();
  f.type = 'lowpass';
  f.frequency.setValueAtTime(6000, t);
  f.frequency.exponentialRampToValueAtTime(big ? 120 : 260, t + dur);
  const g = ctx.createGain();
  env(g, t, 0.002, 0.03, dur, big ? 0.9 : 0.55);
  n.connect(f).connect(g).connect(master);
  n.start(t);
}

/** The ground struck: a deep thump, then stone rumbling. */
export function sfxQuake(strength = 1) {
  if (!ctx || muted) return;
  if (play('quake', 0.55 + 0.35 * Math.min(1, strength), 0.05, 0.8 + 1.2 * strength)) return;
  const t = ctx.currentTime, dur = 0.5 + 0.7 * strength;
  const o = ctx.createOscillator(), og = ctx.createGain();
  o.frequency.setValueAtTime(96, t);
  o.frequency.exponentialRampToValueAtTime(30, t + 0.35);
  env(og, t, 0.004, 0.06, 0.4, Math.min(1, 0.8 * strength));
  o.connect(og).connect(master);
  o.start(t);
  o.stop(t + 0.6);
  const n = noise(dur);
  const f = ctx.createBiquadFilter();
  f.type = 'lowpass';
  f.frequency.setValueAtTime(900, t);
  f.frequency.exponentialRampToValueAtTime(90, t + dur);
  const g = ctx.createGain();
  env(g, t, 0.006, 0.08, dur, Math.min(0.9, 0.55 * strength));
  n.connect(f).connect(g).connect(master);
  n.start(t);
}

/** The sky lifted: a low chord that swells. */
export function sfxLift() {
  if (!ctx || muted) return;
  if (play('lift', 0.8, 0.03)) return;
  const t = ctx.currentTime;
  for (const [hz, v] of [[55, 0.3], [82.5, 0.2], [110, 0.16], [165, 0.08]]) {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = 'triangle';
    o.frequency.setValueAtTime(hz * 0.92, t);
    o.frequency.linearRampToValueAtTime(hz, t + 1.2);
    env(g, t, 0.9, 0.3, 0.5, v);
    o.connect(g).connect(master);
    o.start(t);
    o.stop(t + 2);
  }
}

/** A wave: a rush of water that swells and breaks. */
export function sfxWave(big = false) {
  if (!ctx || muted) return;
  if (big ? play('wave', 0.85, 0.04) : play('wave', 0.55, 0.08, 1.3)) return;
  const t = ctx.currentTime, dur = big ? 2.2 : 0.9;
  const n = noise(dur);
  const f = ctx.createBiquadFilter();
  f.type = 'lowpass';
  f.frequency.setValueAtTime(250, t);
  f.frequency.exponentialRampToValueAtTime(big ? 2600 : 1900, t + dur * 0.35);
  f.frequency.exponentialRampToValueAtTime(300, t + dur);
  const g = ctx.createGain();
  env(g, t, dur * 0.25, dur * 0.15, dur * 0.6, big ? 0.85 : 0.5);
  n.connect(f).connect(g).connect(master);
  n.start(t);
}

/** Fire: a roar with a ragged edge. */
export function sfxFire(dur = 1) {
  if (!ctx || muted) return;
  if (play('fire', 0.5 + 0.25 * Math.min(1, dur), 0.06, dur + 0.35)) return;
  const t = ctx.currentTime;
  const n = noise(dur);
  const f = ctx.createBiquadFilter();
  f.type = 'bandpass';
  f.Q.value = 0.5;
  f.frequency.setValueAtTime(280, t);
  f.frequency.linearRampToValueAtTime(900, t + dur * 0.15);
  f.frequency.linearRampToValueAtTime(320, t + dur);
  const g = ctx.createGain();
  env(g, t, 0.06, dur * 0.5, dur * 0.4, 0.8);
  const flutter = ctx.createOscillator(), depth = ctx.createGain();
  flutter.frequency.value = 17;
  depth.gain.value = 180;
  flutter.connect(depth).connect(f.frequency);
  flutter.start(t);
  flutter.stop(t + dur);
  n.connect(f).connect(g).connect(master);
  n.start(t);
}

/** Bright chime for a parry or a full Ichor meter. */
export function sfxChime() {
  if (!ctx || muted) return;
  if (play('chime', 0.45, 0.03)) return;
  const t = ctx.currentTime;
  for (const [freq, delay] of [[880, 0], [1320, 0.05]]) {
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = 'triangle'; o.frequency.value = freq;
    env(g, t + delay, 0.005, 0.05, 0.5, 0.18);
    o.connect(g).connect(master);
    o.start(t + delay); o.stop(t + delay + 0.7);
  }
}
