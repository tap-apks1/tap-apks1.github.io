;(function(){try{if(typeof window==='undefined')return;window.__nexoraSrc=window.__nexoraSrc||{q:[],reg:function(c,g,s,n){this.q.push(['reg',c,g,s,n]);},regObj:function(g,n){this.q.push(['obj',g,n]);},block:function(){return false;}};window.__nexoraSrcBlock=function(c){try{return !!(window.__nexoraSrc&&window.__nexoraSrc.block&&window.__nexoraSrc.block(c));}catch(e){return false;}};window.__nexoraSpeedMul=window.__nexoraSpeedMul||function(v){try{if(window.__nexoraSrcBlock('speed')&&typeof v==='number'&&isFinite(v)&&v>0&&v<1000){window.__nexoraSpeedMulAt=Date.now();return v*((window.__NEXORA_MOD_CONFIG__||{}).speedMultiplier||1.5);}}catch(e){}return v;};}catch(e){}})();
// Embertrail audio: generative-but-composed music, ambience and SFX.
// Everything is synthesized in real time with the Web Audio API.
// No audio files, no libraries, no network.

// ---------------------------------------------------------------- state
let ctx = null;
const G = {};                 // graph nodes
let isReady = false;
let muted = false;
let volume = 1;
let wantBiome = 0;            // remembered when setBiome() is called before init()
let curBiome = -1;
let cur = null;               // current music track
let timer = null;
let voices = 0;               // live synth voices (for the polyphony cap)
let noiseBuf = null;
let wPluck = null;
let lastErr = null;
const st = { speed: 0, water: 0, fire: 0, wind: 0.3 };

const CAP = 64;               // accompaniment stops adding voices above this
const CAP_HI = 96;            // melody / sfx hard cap

const rnd = Math.random;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const mtof = (m) => 440 * Math.pow(2, (m - 69) / 12);
const pick = (a) => a[Math.floor(rnd() * a.length)];

// ---------------------------------------------------------------- note parsing
const NOTE = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
function nm(s) {
  const m = /^([A-G])([#b]?)(-?\d)$/.exec(s);
  if (!m) throw new Error('bad note ' + s);
  return NOTE[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0) + (parseInt(m[3], 10) + 1) * 12;
}
const notes = (s) => s.trim().split(/\s+/).map(nm);
// "D2 / A3 D4 E4 F#4"  or with a half-bar change  "A2 / A3 D4 E4 ; A3 C#4 E4"
function chord(s) {
  const [b, rest] = s.split('/');
  const [v, v2] = rest.split(';');
  return { bass: nm(b.trim()), v: notes(v), v2: v2 ? notes(v2) : null };
}
// "F#4:1.5 A4:.5 -:2 | ..."  -> [{ u: start, m: midi, d: dur }]  ('|' is only for reading)
function mel(s) {
  const out = [];
  let u = 0;
  for (const tok of s.replace(/\|/g, ' ').trim().split(/\s+/)) {
    const [n, d] = tok.split(':');
    const dur = parseFloat(d);
    if (n !== '-') out.push({ u, m: nm(n), d: dur });
    u += dur;
  }
  out.len = u;
  return out;
}

// ---------------------------------------------------------------- small node helpers
function gain(v) { const g = ctx.createGain(); g.gain.value = v; return g; }
function biquad(type, f, q) {
  const b = ctx.createBiquadFilter();
  b.type = type; b.frequency.value = f; if (q != null) b.Q.value = q;
  return b;
}
function osc(type, f, t, det) {
  const o = ctx.createOscillator();
  if (typeof type === 'string') o.type = type; else o.setPeriodicWave(type);
  o.frequency.value = f;
  if (det) o.detune.value = det;
  o.start(t);
  return o;
}
function noise(t, rate) {
  const s = ctx.createBufferSource();
  s.buffer = noiseBuf; s.loop = true;
  if (rate) s.playbackRate.value = rate;
  s.start(t, rnd() * 1.9);
  return s;
}
function toBus(node, bus, pan, nodes) {
  if (pan && ctx.createStereoPanner) {
    const p = ctx.createStereoPanner();
    p.pan.value = clamp(pan, -1, 1);
    node.connect(p); p.connect(bus); nodes.push(p);
  } else node.connect(bus);
}
// Stop every source at tStop and disconnect the whole voice when it ends.
function finish(srcs, nodes, tStop) {
  voices++;
  for (const s of srcs) s.stop(tStop);
  srcs[0].onended = () => {
    voices--;
    for (const s of srcs) { try { s.disconnect(); } catch (e) { /* gone */ } }
    for (const n of nodes) { try { n.disconnect(); } catch (e) { /* gone */ } }
  };
}

// ---------------------------------------------------------------- graph
function softClipCurve() {
  const n = 4097, c = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const x = (i / (n - 1)) * 2 - 1, a = Math.abs(x);
    const y = a < 0.7 ? a : 0.7 + 0.25 * Math.tanh((a - 0.7) / 0.25);
    c[i] = x < 0 ? -y : y;
  }
  return c;
}
function makeIR(sec) {
  const sr = ctx.sampleRate, n = Math.floor(sr * sec), buf = ctx.createBuffer(2, n, sr);
  const pre = Math.floor(sr * 0.012);
  for (let ch = 0; ch < 2; ch++) {
    const d = buf.getChannelData(ch);
    let lp = 0;
    for (let i = pre; i < n; i++) {
      const tt = i / sr;
      const env = Math.pow(10, (-3 * tt) / (sec * 0.92));          // -60 dB near the end
      const a = 0.25 + 0.62 * Math.min(1, tt / (sec * 0.6));        // tail gets darker
      lp += (1 - a) * (rnd() * 2 - 1 - lp);
      d[i] = lp * env * Math.min(1, (i - pre) / (sr * 0.03));
    }
    for (let k = 0; k < 9; k++) {                                   // a few early reflections
      const idx = pre + Math.floor(rnd() * sr * 0.07);
      d[idx] += (rnd() * 2 - 1) * 0.45;
    }
  }
  return buf;
}
function buildGraph() {
  G.master = gain(1);
  G.comp = ctx.createDynamicsCompressor();
  G.comp.threshold.value = -22; G.comp.knee.value = 16; G.comp.ratio.value = 2.5;
  G.comp.attack.value = 0.015; G.comp.release.value = 0.3;
  G.lim = ctx.createDynamicsCompressor();
  G.lim.threshold.value = -7; G.lim.knee.value = 3; G.lim.ratio.value = 18;
  G.lim.attack.value = 0.002; G.lim.release.value = 0.12;
  G.clip = ctx.createWaveShaper(); G.clip.curve = softClipCurve();
  G.vol = gain(muted ? 0 : volume * volume);
  G.trim = gain(TRIM);                                              // undo the compressors' auto make-up gain
  G.master.connect(G.comp); G.comp.connect(G.lim); G.lim.connect(G.trim); G.trim.connect(G.clip);
  G.clip.connect(G.vol); G.vol.connect(ctx.destination);

  // music -> a distance filter (setMusicFar: a band heard from down the street) -> master
  G.music = gain(MUSIC_GAIN); G.musFar = biquad('lowpass', 20000, 0.7071); G.musFarG = gain(1); G.music.connect(G.musFar); G.musFar.connect(G.musFarG); G.musFarG.connect(G.master);
  G.amb = gain(AMB_GAIN); G.amb.connect(G.master);
  G.sfx = gain(SFX_GAIN); G.sfx.connect(G.master);

  G.revIn = gain(1);
  G.rev = ctx.createConvolver(); G.rev.buffer = makeIR(3.6);
  G.revHP = biquad('highpass', 170, 0.5);
  G.revOut = gain(REV_GAIN);
  G.revIn.connect(G.rev); G.rev.connect(G.revHP); G.revHP.connect(G.revOut); G.revOut.connect(G.master);
  G.sfxRev = gain(0.16); G.sfx.connect(G.sfxRev); G.sfxRev.connect(G.revIn);
  G.ambRev = gain(1); G.ambRev.connect(G.revIn);                    // birds etc. send here

  // shared white noise
  const n = Math.floor(ctx.sampleRate * 2);
  noiseBuf = ctx.createBuffer(1, n, ctx.sampleRate);
  const d = noiseBuf.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = rnd() * 2 - 1;

  // plucked-string spectrum (pluck point about 1/5 along the string)
  const H = 28, re = new Float32Array(H + 1), im = new Float32Array(H + 1);
  for (let k = 1; k <= H; k++) im[k] = Math.sin(k * Math.PI * 0.21) / Math.pow(k, 1.15);
  wPluck = ctx.createPeriodicWave(re, im);
}
const MUSIC_GAIN = 0.72, AMB_GAIN = 0.9, SFX_GAIN = 0.65, REV_GAIN = 1.1, TRIM = 0.42;

// ---------------------------------------------------------------- instruments
// Generic additive voice. o.parts = [type, ratio, detuneCents, gain, ownDecayTc?]
function tone(bus, t, f, dur, pk, pan, o) {
  if (voices >= (o.pri ? CAP_HI : CAP)) return;
  const att = o.att || 0.005, rel = o.rel || 0.15, sus = o.sus || 0, dec = o.dec || 0.5;
  const tOff = Math.max(t + dur, t + att + 0.01), tEnd = tOff + rel * 6 + 0.03;
  const amp = ctx.createGain(), nodes = [amp], srcs = [];
  let head = amp;
  if (o.lp0) {
    const lp = biquad('lowpass', Math.min(o.lp0, 16000), o.q || 0.5);
    lp.frequency.setValueAtTime(Math.min(o.lp0, 16000), t);
    if (o.lp1) lp.frequency.setTargetAtTime(o.lp1, t + (o.lpD || 0), o.lpT || 0.3);
    lp.connect(amp); nodes.push(lp); head = lp;
  }
  let vibG = null;
  if (o.vib) {                                    // [rateHz, cents, onsetDelay]
    const l = osc('sine', o.vib[0] * (0.94 + rnd() * 0.12), t);
    vibG = ctx.createGain();
    vibG.gain.setValueAtTime(0, t);
    vibG.gain.setTargetAtTime(o.vib[1], t + (o.vib[2] || 0.2), 0.25);
    l.connect(vibG); srcs.push(l); nodes.push(vibG);
  }
  for (const p of o.parts) {
    const s = osc(p[0], f * p[1], t, p[2]);
    const g = ctx.createGain();
    if (p[4]) { g.gain.setValueAtTime(p[3], t); g.gain.setTargetAtTime(0, t, p[4]); }
    else g.gain.value = p[3];
    s.connect(g); g.connect(head);
    if (vibG) vibG.connect(s.detune);
    srcs.push(s); nodes.push(g);
  }
  if (o.breath) {                                 // [level, freqRatio]
    const ns = noise(t), bp = biquad('bandpass', Math.min(f * o.breath[1], 9000), 1.6), bg = ctx.createGain();
    bg.gain.setValueAtTime(0, t);
    bg.gain.linearRampToValueAtTime(o.breath[0], t + 0.03);
    bg.gain.setTargetAtTime(o.breath[0] * 0.3, t + 0.03, 0.09);
    ns.connect(bp); bp.connect(bg); bg.connect(head);
    srcs.push(ns); nodes.push(bp, bg);
  }
  amp.gain.setValueAtTime(0, t);
  amp.gain.linearRampToValueAtTime(pk, t + att);
  amp.gain.setTargetAtTime(pk * sus, t + att, dec);
  amp.gain.setTargetAtTime(0, tOff, rel);
  toBus(amp, bus, pan, nodes);
  finish(srcs, nodes, tEnd);
}

const I = {
  // soft felt piano
  piano(bus, t, m, dur, vel, pan) {
    const f = mtof(m);
    tone(bus, t, f, dur, vel * 0.2, pan, {
      pri: 1, att: 0.012, sus: 0, dec: clamp(1.5 * Math.pow(261.6 / f, 0.45), 0.5, 2.6), rel: 0.2,
      lp0: 900 + f * (3 + 5 * vel), lp1: 500 + f * 1.6, lpT: 0.35, q: 0.3,
      parts: [['triangle', 1, -3, 0.55], ['sine', 1, 4, 0.5], ['sine', 2, 1, 0.2], ['sine', 3, -2, 0.07]],
    });
  },
  // plucked string: guitar / harp. o = { bright, ring, pri }
  pluck(bus, t, m, vel, pan, o) {
    o = o || {};
    const f = mtof(m), ring = o.ring || 1, br = o.bright || 1;
    const tc = clamp(0.8 * Math.pow(196 / f, 0.4), 0.28, 1.5) * ring;
    tone(bus, t, f, tc * 3.2, vel * 0.3, pan, {
      pri: o.pri, att: 0.003, sus: 0, dec: tc, rel: 0.12,
      lp0: 1200 + f * 7 * br, lp1: 250 + f * 1.6, lpT: 0.1 * ring + 0.05, q: 0.6,
      parts: [[wPluck, 1, -4, 0.5], [wPluck, 1, 5, 0.5]],
    });
  },
  kalimba(bus, t, m, vel, pan) {
    const f = mtof(m);
    tone(bus, t, f, 0.9, vel * 0.22, pan, {
      att: 0.002, sus: 0, dec: 0.32, rel: 0.2,
      parts: [['sine', 1, 0, 1], ['sine', 2, 3, 0.14, 0.18], ['sine', 5.4, 0, 0.16, 0.03]],
    });
  },
  // warm string pad. o = { att, rel, cut, type, det }
  strings(bus, t, m, dur, vel, pan, o) {
    o = o || {};
    const f = mtof(m), att = o.att || 0.9, cut = o.cut || 1300;
    tone(bus, t, f, dur, vel * 0.1, pan, {
      att, sus: 1, dec: 1, rel: (o.rel || 1.3) / 3,
      lp0: cut * 0.45, lp1: cut, lpT: att * 0.8, q: 0.4,
      parts: [[o.type || 'sawtooth', 1, -(o.det || 8), 0.5], [o.type || 'sawtooth', 1, o.det || 8, 0.5]],
    });
  },
  // airy choir pad: detuned saws through vowel formants
  choir(bus, t, m, dur, vel, pan) {
    if (voices >= CAP) return;
    const f = mtof(m), att = 1.7, rel = 0.7, tOff = t + dur, tEnd = tOff + rel * 6;
    const o1 = osc('sawtooth', f, t, -9), o2 = osc('sawtooth', f, t, 9);
    const lfo = osc('sine', 4.4 + rnd() * 0.8, t), lg = gain(5);
    lfo.connect(lg); lg.connect(o1.detune); lg.connect(o2.detune);
    const pre = gain(0.5), amp = ctx.createGain();
    o1.connect(pre); o2.connect(pre);
    const nodes = [pre, amp, lg];
    for (const [ff, q, g] of [[540, 4, 1], [980, 5, 0.6], [2700, 6, 0.14]]) {
      const bp = biquad('bandpass', ff, q), bg = gain(g);
      pre.connect(bp); bp.connect(bg); bg.connect(amp); nodes.push(bp, bg);
    }
    const body = biquad('lowpass', 420, 0.4), bodyG = gain(0.16);   // a little fundamental
    pre.connect(body); body.connect(bodyG); bodyG.connect(amp); nodes.push(body, bodyG);
    amp.gain.setValueAtTime(0, t);
    amp.gain.linearRampToValueAtTime(vel * 0.5, t + att);
    amp.gain.setTargetAtTime(0, tOff, rel);
    toBus(amp, bus, pan, nodes);
    finish([o1, o2, lfo], nodes, tEnd);
  },
  // FM electric piano
  epiano(bus, t, m, dur, vel, pan, pri) {
    if (voices >= (pri ? CAP_HI : CAP)) return;
    const f = mtof(m), tOff = Math.max(t + dur, t + 0.04);
    const c1 = osc('sine', f, t, -3), c2 = osc('sine', f, t, 4);
    const mod = osc('sine', f, t), mg = ctx.createGain();
    mg.gain.setValueAtTime(f * (0.5 + 1.5 * vel), t);
    mg.gain.setTargetAtTime(f * 0.22, t, 0.4);
    const tine = osc('sine', f * 14, t), tg = ctx.createGain();
    tg.gain.setValueAtTime(f * 0.8 * vel, t);
    tg.gain.setTargetAtTime(0, t, 0.05);
    mod.connect(mg); mg.connect(c1.frequency); mg.connect(c2.frequency);
    tine.connect(tg); tg.connect(c1.frequency);
    const lp = biquad('lowpass', 3400, 0.4), amp = ctx.createGain();
    c1.connect(lp); c2.connect(lp); lp.connect(amp);
    const pk = vel * 0.085;
    amp.gain.setValueAtTime(0, t);
    amp.gain.linearRampToValueAtTime(pk, t + 0.006);
    amp.gain.setTargetAtTime(0, t + 0.006, clamp(2.2 * Math.pow(220 / f, 0.35), 0.8, 3));
    amp.gain.setTargetAtTime(0, tOff, 0.12);
    const nodes = [mg, tg, lp, amp];
    toBus(amp, bus, pan, nodes);
    finish([c1, c2, mod, tine], nodes, tOff + 0.8);
  },
  flute(bus, t, m, dur, vel, pan) {
    const f = mtof(m);
    tone(bus, t, f, dur, vel * 0.145, pan, {
      pri: 1, att: 0.055, sus: 0.82, dec: 0.5, rel: 0.07,
      lp0: 4200, vib: [5.2, 13, 0.22], breath: [0.22, 2],
      parts: [['sine', 1, 0, 1], ['triangle', 1, 2, 0.22], ['sine', 2, 0, 0.1], ['sine', 3, 0, 0.03]],
    });
  },
  // mellow rounded lead (soft whistle / muted synth)
  mellow(bus, t, m, dur, vel, pan) {
    const f = mtof(m);
    tone(bus, t, f, dur, vel * 0.19, pan, {
      pri: 1, att: 0.03, sus: 0.6, dec: 0.9, rel: 0.11,
      lp0: 700 + f * 3.2, lp1: 400 + f * 1.8, lpT: 0.5, vib: [4.8, 9, 0.35],
      parts: [['triangle', 1, -3, 0.7], ['sine', 1, 4, 0.6], ['sine', 2, 0, 0.08]],
    });
  },
  // glassy bell (inharmonic partials, each with its own decay)
  bell(bus, t, m, vel, pan, pri) {
    const f = mtof(m), d = clamp(1.5 * Math.pow(880 / f, 0.4), 0.7, 2.4);
    tone(bus, t, f, d * 3, vel * 0.13, pan, {
      pri, att: 0.003, sus: 1, dec: 1, rel: 0.15,
      parts: [['sine', 1, 0, 1, d], ['sine', 2.0, 4, 0.3, d * 0.7], ['sine', 2.76, 0, 0.24, d * 0.5],
        ['sine', 5.4, 0, 0.12, d * 0.25], ['sine', 8.93, 0, 0.05, d * 0.12]],
    });
  },
  celesta(bus, t, m, vel, pan, pri) {
    const f = mtof(m), d = clamp(0.8 * Math.pow(880 / f, 0.4), 0.4, 1.4);
    tone(bus, t, f, d * 3, vel * 0.15, pan, {
      pri, att: 0.003, sus: 1, dec: 1, rel: 0.2,
      parts: [['sine', 1, 0, 1, d], ['sine', 2, 3, 0.25, d * 0.5], ['sine', 4.02, 0, 0.14, 0.09], ['sine', 6.3, 0, 0.05, 0.04]],
    });
  },
  // sustained high glass tones with slow beating
  shimmer(bus, t, m, dur, vel, pan) {
    tone(bus, t, mtof(m), dur, vel * 0.1, pan, {
      att: 2.2, sus: 1, dec: 1, rel: 0.5,
      parts: [['sine', 1, -6, 0.5], ['sine', 1, 7, 0.5], ['sine', 2, 0, 0.1]],
    });
  },
  bass(bus, t, m, dur, vel, o) {
    o = o || {};
    tone(bus, t, mtof(m), dur, vel * 0.15, 0, {
      att: o.att || 0.02, sus: o.sus == null ? 0.65 : o.sus, dec: 0.45, rel: o.rel || 0.12,
      lp0: o.lp || 650, q: 0.4,
      parts: [['sine', 1, 0, 1], ['triangle', 1, 0, 0.4], ['sine', 2, 0, 0.22, 0.9]],
    });
  },
  // soft breathy air for the choir
  air(bus, t, dur, vel) {
    if (voices >= CAP) return;
    const ns = noise(t), bp = biquad('bandpass', 1900, 0.9), g = ctx.createGain();
    ns.connect(bp); bp.connect(g); g.connect(bus);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(vel * 0.03, t + 1.6);
    g.gain.setTargetAtTime(0, t + dur, 0.6);
    finish([ns], [bp, g], t + dur + 3.6);
  },
  shaker(bus, t, vel, pan) {
    if (voices >= CAP) return;
    const ns = noise(t, 0.9 + rnd() * 0.2), hp = biquad('highpass', 5200, 0.7), g = ctx.createGain();
    ns.connect(hp); hp.connect(g);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(vel * 0.09, t + 0.006);
    g.gain.setTargetAtTime(0, t + 0.006, 0.022);
    const nodes = [hp, g];
    toBus(g, bus, pan, nodes);
    finish([ns], nodes, t + 0.2);
  },
  // soft frame drum: low 'dum' or lighter 'tak'
  drum(bus, t, vel, tak) {
    if (voices >= CAP) return;
    const f0 = tak ? 210 : 98, o = osc('sine', f0, t), g = ctx.createGain();
    o.frequency.setValueAtTime(f0 * 1.25, t);
    o.frequency.exponentialRampToValueAtTime(f0 * 0.7, t + 0.14);
    const ns = noise(t), nf = biquad(tak ? 'bandpass' : 'lowpass', tak ? 950 : 320, 1.4), ng = ctx.createGain();
    ng.gain.setValueAtTime(tak ? 0.5 : 0.35, t);
    ng.gain.setTargetAtTime(0, t, tak ? 0.03 : 0.02);
    ns.connect(nf); nf.connect(ng); ng.connect(g);
    o.connect(g);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(vel * (tak ? 0.16 : 0.34), t + 0.004);
    g.gain.setTargetAtTime(0, t + 0.004, tak ? 0.05 : 0.13);
    g.connect(bus);
    finish([o, ns], [nf, ng, g], t + (tak ? 0.4 : 0.9));
  },
};

// ---------------------------------------------------------------- compositions
// Each biome: a written 16-bar progression (voice-led voicings), four 4-bar
// slots with several written melody phrases each (call in bars 1-2, answer in
// bars 3-4), and an arrangement function that writes the accompaniment per bar.
// c = { ch, bi, intro, bis (bar in slot), slot, pass, fl: { arp, perc, rest } }
const spread = (i, n) => (n > 1 ? (i / (n - 1) - 0.5) * 0.7 : 0);
const halves = (c, bu) => (c.ch.v2 ? [[0, bu / 2, c.ch.v], [bu / 2, bu / 2, c.ch.v2]] : [[0, bu, c.ch.v]]);
const hv = (v) => v * (0.88 + rnd() * 0.24);

// ---------------------------------------------------------------- (X1 music) the Christmas Side Adventure's own instruments
// Used only by the five Christmas biomes at the end of BIOMES ('Folded Page' .. 'Around the World'); nothing else calls them.
const xslot = (tr) => Math.floor((((tr.bar % 16) + 16) % 16) / 4);
const xcol = (slot) => (st.xstop >= 0 && st.xstop <= 3 ? st.xstop : slot);   // Around the World: the stop's colour (setXmasStop), else by slot
const xch = (c, u, bu) => (c.ch.v2 && u >= bu / 2 ? c.ch.v2 : c.ch.v);       // the chord sounding at unit u of the bar
const XI = {
  // sleigh bells: one shake = a cluster of small jingles (inharmonic, very high) and a bright sizzle. far 0..1 rolls the top off
  sleigh(bus, t, vel, pan, far) {
    if (voices >= CAP) return;
    const amp = ctx.createGain(), lp = biquad('lowpass', 16000 * Math.pow(0.22, far || 0), 0.5), nodes = [amp, lp], srcs = [];
    lp.connect(amp);
    const ns = noise(t, 1.1), hp = biquad('highpass', 5500, 0.7), ng = ctx.createGain();
    ng.gain.setValueAtTime(0, t); ng.gain.linearRampToValueAtTime(0.5, t + 0.004); ng.gain.setTargetAtTime(0, t + 0.004, 0.045);
    ns.connect(hp); hp.connect(ng); ng.connect(lp); srcs.push(ns); nodes.push(hp, ng);
    for (let k = 0; k < 6; k++) {
      const tk = t + rnd() * 0.04, f = 3000 + rnd() * 4500, d = 0.05 + rnd() * 0.09;
      for (const [r, a] of [[1, 0.22], [1.53, 0.1]]) {
        const s = osc('sine', f * r, tk), g = ctx.createGain();
        g.gain.setValueAtTime(0, t); g.gain.setValueAtTime(0, tk); g.gain.linearRampToValueAtTime(a, tk + 0.002); g.gain.setTargetAtTime(0, tk + 0.002, d);
        s.connect(g); g.connect(lp); srcs.push(s); nodes.push(g);
      }
    }
    amp.gain.value = vel * 0.32;
    toBus(amp, bus, pan, nodes);
    finish(srcs, nodes, t + 0.6);
  },
  // a woodblock / coconut-shell 'clip-clop' (hi: the higher of the pair)
  block(bus, t, vel, pan, hi) {
    if (voices >= CAP) return;
    const f = hi ? 1180 : 860, o = osc('sine', f * 1.08, t), o2 = osc('sine', f * 2.7, t), g = ctx.createGain(), g2 = gain(0.25);
    o.frequency.setTargetAtTime(f, t, 0.008);
    const ns = noise(t), bp = biquad('bandpass', f * 2.2, 2), ng = ctx.createGain();
    ng.gain.setValueAtTime(0.35, t); ng.gain.setTargetAtTime(0, t, 0.006);
    ns.connect(bp); bp.connect(ng); ng.connect(g); o.connect(g); o2.connect(g2); g2.connect(g);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vel * 0.3, t + 0.002); g.gain.setTargetAtTime(0, t + 0.002, hi ? 0.03 : 0.04);
    const nodes = [g, g2, bp, ng];
    toBus(g, bus, pan, nodes);
    finish([o, o2, ns], nodes, t + 0.35);
  },
  // glockenspiel: a bright struck bar
  glock(bus, t, m, vel, pan, pri) {
    const f = mtof(m), d = clamp(1.1 * Math.pow(1046 / f, 0.35), 0.5, 1.6);
    tone(bus, t, f, d * 3, vel * 0.15, pan, {
      pri, att: 0.002, sus: 1, dec: 1, rel: 0.2,
      parts: [['sine', 1, 0, 1, d], ['triangle', 1, 2, 0.12, d * 0.5], ['sine', 2.76, 0, 0.32, d * 0.35], ['sine', 5.4, 0, 0.16, d * 0.12], ['sine', 8.93, 0, 0.08, 0.02]],
    });
  },
  // music box: a plucked steel tine, a slow beat between two close partials
  musicbox(bus, t, m, vel, pan, pri) {
    const f = mtof(m), d = clamp(1.3 * Math.pow(880 / f, 0.45), 0.6, 2.2);
    tone(bus, t, f, d * 3, vel * 0.16, pan, {
      pri, att: 0.002, sus: 1, dec: 1, rel: 0.25,
      parts: [['sine', 1, 0, 0.8, d], ['sine', 1, 5, 0.25, d], ['sine', 3.0, 3, 0.14, d * 0.3], ['sine', 5.95, 0, 0.1, 0.06], ['sine', 8.4, 0, 0.05, 0.015]],
    });
  },
  // a little hammer on a tiny anvil (the workshop's march)
  tink(bus, t, m, vel, pan) {
    tone(bus, t, mtof(m), 0.3, vel * 0.1, pan, {
      att: 0.001, sus: 1, dec: 1, rel: 0.05,
      parts: [['sine', 1, 0, 1, 0.07], ['sine', 2.42, 0, 0.5, 0.04], ['sine', 3.9, 0, 0.35, 0.025], ['sine', 5.8, 0, 0.2, 0.012]],
    });
  },
  // toy snare: a short bright rattle
  snare(bus, t, vel, pan) {
    if (voices >= CAP) return;
    const ns = noise(t), bp = biquad('bandpass', 3400, 0.8), ng = ctx.createGain();
    ng.gain.setValueAtTime(0, t); ng.gain.linearRampToValueAtTime(vel * 0.16, t + 0.002); ng.gain.setTargetAtTime(0, t + 0.002, 0.05);
    const o = osc('triangle', 300, t), og = ctx.createGain();
    o.frequency.setTargetAtTime(200, t, 0.03);
    og.gain.setValueAtTime(0, t); og.gain.linearRampToValueAtTime(vel * 0.12, t + 0.002); og.gain.setTargetAtTime(0, t + 0.002, 0.03);
    const out = gain(1);
    ns.connect(bp); bp.connect(ng); ng.connect(out); o.connect(og); og.connect(out);
    const nodes = [bp, ng, og, out];
    toBus(out, bus, pan, nodes);
    finish([ns, o], nodes, t + 0.4);
  },
  // a warm choir on 'ooh' (rounder vowel than I.choir's 'ah')
  ooh(bus, t, m, dur, vel, pan) {
    if (voices >= CAP) return;
    const f = mtof(m), att = 1.5, rel = 0.8, tOff = t + dur, tEnd = tOff + rel * 6;
    const o1 = osc('sawtooth', f, t, -8), o2 = osc('sawtooth', f, t, 8), o3 = osc('triangle', f, t, 0);
    const lfo = osc('sine', 4.6 + rnd() * 0.8, t), lg = gain(4);
    lfo.connect(lg); lg.connect(o1.detune); lg.connect(o2.detune); lg.connect(o3.detune);
    const pre = gain(0.5), amp = ctx.createGain(), tri = gain(0.35);
    o1.connect(pre); o2.connect(pre); o3.connect(tri); tri.connect(amp);
    const nodes = [pre, amp, lg, tri];
    for (const [ff, q, g] of [[330, 3, 1], [800, 5, 0.32], [2400, 7, 0.05]]) {
      const bp = biquad('bandpass', ff, q), bg = gain(g);
      pre.connect(bp); bp.connect(bg); bg.connect(amp); nodes.push(bp, bg);
    }
    amp.gain.setValueAtTime(0, t);
    amp.gain.linearRampToValueAtTime(vel * 0.5, t + att);
    amp.gain.setTargetAtTime(0, tOff, rel);
    toBus(amp, bus, pan, nodes);
    finish([o1, o2, o3, lfo], nodes, tEnd);
  },
  // a gentle French-horn swell. o = { att, rel, pri }
  horn(bus, t, m, dur, vel, pan, o) {
    o = o || {};
    const f = mtof(m), att = o.att || 0.22;
    tone(bus, t, f, dur, vel * 0.085, pan, {
      pri: o.pri, att, sus: 0.85, dec: 0.9, rel: o.rel || 0.28,
      lp0: 250 + f * 0.6, lp1: 500 + f * (1.4 + 1.6 * vel), lpT: att * 0.7 + 0.1, q: 0.7, vib: [4.6, 5, 0.6],
      parts: [['sawtooth', 1, -4, 0.45], ['sawtooth', 1, 5, 0.45], ['sine', 1, 0, 0.4]],
    });
  },
  // the string section singing the tune (a bowed lead, with vibrato)
  violin(bus, t, m, dur, vel, pan) {
    const f = mtof(m);
    tone(bus, t, f, dur, vel * 0.1, pan, {
      pri: 1, att: 0.12, sus: 0.85, dec: 0.6, rel: 0.25,
      lp0: 900 + f * 1.5, lp1: 1400 + f * 2.5, lpT: 0.3, q: 0.6, vib: [5.4, 12, 0.3],
      parts: [['sawtooth', 1, -6, 0.35], ['sawtooth', 1, 7, 0.35], ['sawtooth', 1, 0, 0.2], ['sawtooth', 2, 3, 0.05]],
    });
  },
  // koto: a bright plucked silk string; bend (semitones) slides up into the note
  koto(bus, t, m, vel, pan, bend) {
    if (voices >= CAP_HI) return;
    const f = mtof(m), tc = clamp(0.7 * Math.pow(196 / f, 0.4), 0.25, 1.2);
    const o1 = osc(wPluck, f, t, -3), o2 = osc(wPluck, f, t, 4);
    if (bend) for (const o of [o1, o2]) { o.frequency.setValueAtTime(f * Math.pow(2, -bend / 12), t); o.frequency.setTargetAtTime(f, t + 0.05, 0.05); }
    const lp = biquad('lowpass', Math.min(2000 + f * 9, 16000), 0.9), amp = ctx.createGain(), g1 = gain(0.5), g2 = gain(0.5);
    lp.frequency.setTargetAtTime(300 + f * 2, t, 0.12);
    o1.connect(g1); o2.connect(g2); g1.connect(lp); g2.connect(lp); lp.connect(amp);
    amp.gain.setValueAtTime(0, t); amp.gain.linearRampToValueAtTime(vel * 0.3, t + 0.002); amp.gain.setTargetAtTime(0, t + 0.002, tc);
    const nodes = [lp, amp, g1, g2];
    toBus(amp, bus, pan, nodes);
    finish([o1, o2], nodes, t + tc * 6);
  },
  // a strum: the notes one after another (up: high to low), gap seconds apart
  strum(bus, t, ms, vel, pan, o, gap, up) {
    const a = up ? ms.slice().reverse() : ms;
    a.forEach((m, i) => I.pluck(bus, t + i * gap, m, vel * (1 - i * 0.06), pan + (i - a.length / 2) * 0.06, o));
  },
};

// (X1 music) route B: a produced song (art/music/loop/<file>.mp3, made on fal, see artgen/music_xmas.py and qa/x1_music/bake.mjs) as a
// biome. It has no written music: the sequencer idles and xFile plays the file into the track. loop = [start, end] s inside the file
const xprod = (name, file, loop, tonic, amb, lvl, next, from) => ({
  name, next, from, file: 'art/music/loop/' + file + '.mp3', loop, lvl, unit: 1, bu: 4, intro: 0, wet: 0, dly: [0.5, 0, 0],
  restP: 1, altP: 0, arpRest: 0, arpPlay: 0, percP: 0, tonic, chords: ['D2 / D3'], phr: [['-:4']], lead() {}, arr() {}, amb,
});
const BIOMES = [
  // ------------------------------------------------ 0 Birchwood: D major, lydian colour, 72 bpm
  {
    name: 'Birchwood', lvl: 1.55, unit: 60 / 72, bu: 4, intro: 2, wet: 0.36, dly: [0.625, 0.28, 0.16],
    restP: 0.2, altP: 0.3, arpRest: 0.9, arpPlay: 0.3, percP: 0, tonic: 50,
    chords: [
      'D2 / A3 D4 E4 F#4', 'D2 / G#3 B3 E4 G#4', 'B2 / A3 D4 F#4', 'G2 / B3 D4 F#4 A4',
      'F#2 / A3 C#4 E4', 'G2 / B3 D4 F#4', 'E2 / G3 B3 D4 F#4', 'A2 / A3 D4 E4 ; A3 C#4 E4',
      'G2 / B3 D4 F#4', 'G2 / A3 C#4 E4', 'F#2 / A3 C#4 E4', 'B2 / A3 C#4 D4 F#4',
      'E2 / G3 B3 D4', 'G#2 / B3 D4 E4', 'A2 / B3 D4 E4', 'A2 / A3 C#4 E4',
    ],
    phr: [
      ['-:1 F#4:.5 A4:.5 E5:1.5 D5:.5 | B4:1.5 G#4:.5 B4:2 | -:1 D5:.5 C#5:.5 A4:1.5 F#4:.5 | A4:1 B4:2 -:1',
        'A4:1 F#4:1 E4:1 F#4:.5 A4:.5 | G#4:3 -:1 | F#4:1 A4:1 D5:1.5 C#5:.5 | B4:2 -:2',
        '-:2 A4:1 D5:1 | E5:2 G#4:1 B4:1 | A4:3 -:1 | -:1 D5:1 B4:2'],
      ['-:1 A4:.5 C#5:.5 E5:1.5 C#5:.5 | D5:1.5 B4:.5 D5:2 | -:1 G4:.5 B4:.5 F#5:1.5 E5:.5 | D5:2 C#5:2',
        'C#5:1 A4:1 E4:2 | F#4:1 B4:1 D5:2 | B4:1.5 G4:.5 E4:2 | D4:1 E4:1 A4:2',
        '-:2 E5:1 C#5:1 | D5:3 B4:1 | G4:1 B4:1 D5:1 F#5:1 | E5:2 -:2'],
      ['B4:1 D5:1 F#5:2 | E5:1.5 C#5:.5 A4:2 | -:1 A4:.5 C#5:.5 E5:1 C#5:1 | D5:1 B4:2 -:1',
        '-:1 D5:1 B4:1 G4:1 | A4:1 C#5:1 E5:2 | F#5:1.5 E5:.5 C#5:2 | -:1 B4:1 D5:1 F#5:1'],
      ['E5:1 D5:1 B4:1 G4:1 | G#4:1 B4:1 D5:1 E5:1 | E5:1.5 D5:.5 B4:2 | C#5:1 A4:2 -:1',
        '-:1 B4:1 G4:1 E4:1 | -:1 D5:1 B4:1 G#4:1 | A4:2 B4:1 D5:1 | E5:3 -:1'],
    ],
    lead(tr, t, m, d, vel, alt) {
      if (alt) I.pluck(tr.B.lead, t, m, vel * 0.95, 0.15, { bright: 0.8, ring: 1.5, pri: 1 });
      else I.piano(tr.B.lead, t, m, d + 0.2, vel, -0.1);
    },
    arr(tr, c, add) {
      const B = tr.B, ch = c.ch, s = this.unit;
      for (const [u, len, v] of halves(c, 4)) {
        v.forEach((n, i) => add(u, (t) => I.strings(B.mid, t, n, len * s + 0.4, c.intro ? 0.5 : 0.42, spread(i, v.length)), 0));
      }
      if (c.bi >= -1) {
        add(0, (t) => I.bass(B.dry, t, ch.bass, 3.4 * s, 0.5));
        if (!c.intro && rnd() < 0.3) add(3, (t) => I.bass(B.dry, t, ch.v[0] - 12, 0.9 * s, 0.3));
      }
      if (c.fl.arp) {                                   // harp arpeggio in eighths
        const pat = c.bis % 2 ? [0, 2, 3, 4, 5, 4, 3, 2] : [0, 1, 2, 3, 4, 3, 2, 1];
        for (let k = 0; k < 8; k++) {
          const v = (k >= 4 && ch.v2) || ch.v, pool = v.concat(v.map((x) => x + 12));
          const n = pool[pat[k] % pool.length];
          add(k * 0.5, (t) => I.pluck(B.mid, t, n, hv(k % 4 ? 0.26 : 0.34), spread(pat[k], 6) * 0.8, { bright: 0.7, ring: 1.4 }));
        }
      } else if (!c.intro) {                            // sparse inner piano notes
        if (rnd() < 0.5) add(2, (t) => I.piano(B.mid, t, ch.v[0], 1.6 * s, hv(0.3), -0.25));
        if (rnd() < 0.3) add(3, (t) => I.piano(B.mid, t, ch.v[2], 1 * s, hv(0.24), 0.2));
      }
    },
  },
  // ------------------------------------------------ 1 Poppy Meadow: G major pentatonic, 12/8, dotted quarter = 96
  {
    name: 'Poppy Meadow', lvl: 1.5, unit: 60 / 96 / 3, bu: 12, intro: 2, wet: 0.24, dly: [0.625, 0.2, 0.12],
    restP: 0.16, altP: 0.22, arpRest: 1, arpPlay: 0.35, percP: 0.75, tonic: 55,
    chords: [
      'G2 / G3 A3 B3 D4', 'E2 / G3 B3 D4 E4', 'C3 / G3 C4 D4 E4', 'D3 / A3 D4 G4 ; A3 D4 F#4',
      'B2 / G3 B3 D4 G4', 'C3 / G3 A3 D4 E4', 'A2 / G3 A3 C4 E4', 'D3 / A3 D4 G4 ; A3 D4 F#4',
      'E2 / G3 B3 D4 E4', 'C3 / G3 C4 D4 E4', 'D3 / G3 B3 D4 G4', 'D3 / A3 D4 F#4 A4',
      'C3 / G3 C4 D4 E4', 'B2 / G3 B3 D4', 'A2 / G3 C4 E4', 'D3 / A3 C4 D4 G4',
    ],
    phr: [
      ['D5:2 E5:1 G5:3 E5:2 D5:1 B4:3 | D5:2 B4:1 A4:3 B4:2 D5:1 E5:3 | G5:3 E5:2 D5:1 E5:6 | D5:2 E5:1 D5:3 A4:3 -:3',
        '-:3 B4:2 D5:1 G5:2 A5:1 G5:3 | E5:3 D5:2 B4:1 D5:6 | -:3 E5:2 G5:1 A5:2 G5:1 E5:3 | D5:6 -:6',
        'G5:6 D5:3 E5:3 | B4:6 -:6 | E5:3 G5:3 D5:6 | -:3 A4:2 B4:1 D5:6'],
      ['B5:2 A5:1 G5:3 E5:2 G5:1 D5:3 | E5:3 G5:2 E5:1 D5:3 -:3 | E5:2 G5:1 A5:3 G5:2 E5:1 G5:3 | G5:3 E5:3 D5:6',
        '-:3 D5:2 G5:1 B5:3 G5:3 | A5:2 G5:1 E5:3 G5:6 | -:3 E5:2 D5:1 E5:3 A4:3 | B4:2 D5:1 E5:3 D5:6'],
      ['E5:3 G5:3 B5:3 A5:2 G5:1 | E5:6 D5:2 E5:1 G5:3 | B5:2 A5:1 G5:3 D5:2 E5:1 G5:3 | A5:6 -:6',
        '-:6 B4:2 D5:1 E5:3 | G5:3 E5:3 D5:6 | -:6 D5:2 G5:1 B5:3 | A5:3 F#5:3 D5:6'],
      ['G5:2 E5:1 D5:3 E5:2 G5:1 A5:3 | B5:3 G5:3 D5:6 | E5:2 D5:1 E5:3 G5:3 E5:3 | D5:9 -:3',
        '-:3 E5:3 G5:3 E5:3 | D5:2 B4:1 D5:3 G5:6 | A5:3 G5:2 E5:1 D5:2 E5:1 G5:3 | A5:6 -:6'],
    ],
    lead(tr, t, m, d, vel, alt) {
      if (alt) I.kalimba(tr.B.lead, t, m, vel * 1.1, -0.2);
      else I.flute(tr.B.lead, t, m, d * 0.93, vel, 0.12);
    },
    arr(tr, c, add) {
      const B = tr.B, ch = c.ch, s = this.unit;
      for (const [u, len, v] of halves(c, 12)) {
        v.forEach((n, i) => add(u, (t) => I.strings(B.mid, t, n, len * s + 0.3, 0.2, spread(i, v.length), { att: 0.6, cut: 1100 }), 0));
      }
      // nylon-guitar arpeggio, lilting "1 . 3 4 . 6"
      const PA = [[0, 0, 0.5], [2, 2, 0.3], [3, 3, 0.36], [5, 2, 0.28], [6, 1, 0.42], [8, 3, 0.3], [9, 4, 0.36], [11, 2, 0.26]];
      const PB = [[0, 0, 0.5], [3, 2, 0.34], [5, 3, 0.3], [6, 1, 0.4], [9, 3, 0.34], [11, 4, 0.28]];
      const PC = [[0, 0, 0.5], [2, 1, 0.3], [3, 2, 0.34], [5, 3, 0.3], [6, 4, 0.4], [8, 3, 0.3], [9, 2, 0.34], [11, 1, 0.26]];
      const pat = c.intro ? PB : c.fl.arp ? [PA, PC, PA, PC][c.bis] : [PB, PA, PB, PC][c.bis];
      for (const [u, pi, vel] of pat) {
        const v = (u >= 6 && ch.v2) || ch.v;
        const pool = [ch.bass + 12].concat(v, v.map((x) => x + 12));
        add(u, (t) => I.pluck(B.mid, t, pool[pi], hv(vel * 1.4), -0.3 + pi * 0.1, { bright: 1, ring: 1 }));
      }
      if (c.fl.arp && c.bis % 2) {                      // kalimba answers when the flute rests
        const v = ch.v;
        add(8, (t) => I.kalimba(B.lead, t, v[v.length - 1] + 12, hv(0.4), 0.3));
        add(9, (t) => I.kalimba(B.lead, t, v[v.length - 2] + 12, hv(0.34), 0.3));
        add(11, (t) => I.kalimba(B.lead, t, v[v.length - 1] + 12, hv(0.3), 0.3));
      }
      if (c.bi >= -1) {
        add(0, (t) => I.bass(B.dry, t, ch.bass, 5 * s, 0.5));
        if (!c.intro) add(6, (t) => I.bass(B.dry, t, c.bis % 2 ? ch.v[0] - 12 : ch.bass, 4 * s, 0.34));
      }
      if (c.fl.perc) {
        const sv = [0.5, 0, 0.2, 0.32, 0, 0.2, 0.45, 0, 0.2, 0.32, 0, 0.24];
        sv.forEach((v, u) => { if (v) add(u, (t) => I.shaker(B.dry, t, hv(v), 0.35)); });
        add(0, (t) => I.drum(B.dry, t, 0.34));
        add(6, (t) => I.drum(B.dry, t, 0.2));
        add(9, (t) => I.drum(B.dry, t, 0.3, true));
      }
    },
  },
  // ------------------------------------------------ 2 Amber Canyon: A mixolydian / dorian, 66 bpm
  {
    name: 'Amber Canyon', lvl: 2.2, unit: 60 / 66, bu: 4, intro: 2, wet: 0.5, dly: [0.682, 0.4, 0.3],
    restP: 0.3, altP: 0.25, arpRest: 0.85, arpPlay: 0, percP: 0.5, tonic: 57,
    chords: [
      'A1 / A3 B3 E4', 'A1 / A3 B3 E4', 'G2 / A3 B3 D4', 'F#2 / A3 D4 E4',
      'A1 / G3 D4 E4', 'A1 / G3 D4 E4 ; G3 C#4 E4', 'E2 / G3 B3 D4', 'G2 / F#3 B3 D4',
      'A1 / G3 B3 C4 E4', 'A1 / F#3 A3 D4', 'A1 / G3 C4 E4', 'E2 / G3 B3 D4',
      'C2 / G3 B3 E4', 'G2 / G3 B3 D4 E4', 'D2 / A3 D4 E4', 'E2 / A3 B3 E4',
    ],
    phr: [
      ['E4:1.5 A4:.5 B4:2 | -:1 C#5:1 B4:.5 A4:.5 E4:1 | D5:1.5 B4:.5 A4:2 | -:1 F#4:1 A4:2',
        '-:2 A4:1 B4:1 | E5:2.5 D5:.5 C#5:1 | B4:3 -:1 | A4:1 D5:1 E5:2',
        'A3:1 E4:1 A4:1 B4:1 | E5:3 -:1 | -:1 D5:1 B4:1 G4:1 | A4:3 -:1'],
      ['G4:1 A4:1 D5:2 | E5:1.5 D5:.5 C#5:2 | B4:1 G4:1 E4:2 | -:1 F#4:1 B4:1 D5:1',
        '-:1 D5:1 E5:1 G5:1 | E5:2 C#5:2 | D5:1.5 B4:.5 G4:2 | F#4:1 G4:1 B4:2'],
      ['E5:2 C5:1 B4:1 | A4:1.5 F#4:.5 A4:2 | -:1 C5:1 E5:1 G5:1 | E5:1 D5:1 B4:2',
        '-:2 C5:1 E5:1 | F#5:2 D5:1 A4:1 | C5:2 A4:1 G4:1 | B4:3 -:1'],
      ['G4:1 B4:1 E5:2 | D5:1.5 E5:.5 B4:2 | A4:1 D5:1 E5:2 | B4:2 A4:2',
        '-:1 E5:1 B4:1 G4:1 | -:1 D5:1 B4:1 G4:1 | -:1 E5:1 D5:1 A4:1 | B4:1 E4:2 -:1'],
    ],
    lead(tr, t, m, d, vel, alt) {
      I.pluck(tr.B.lead, t, m, vel, -0.15, { bright: 1.25, ring: 1.8, pri: 1 });
      if (alt) I.pluck(tr.B.lead, t + 0.012, m + 12, vel * 0.35, 0.2, { bright: 1, ring: 1.4, pri: 1 });
    },
    arr(tr, c, add) {
      const B = tr.B, ch = c.ch, s = this.unit;
      // low drone (root + octave) and a slow bowed swell of the voicing
      add(0, (t) => I.strings(B.mid, t, ch.bass, 4 * s + 0.8, 0.75, 0, { att: 1.2, cut: 300, det: 5, rel: 2 }), 0);
      add(0, (t) => I.strings(B.mid, t, ch.bass + 12, 4 * s + 0.8, 0.4, 0, { att: 1.5, cut: 420, det: 6, rel: 2 }), 0);
      for (const [u, len, v] of halves(c, 4)) {
        v.forEach((n, i) => add(u, (t) => I.strings(B.mid, t, n, len * s + 0.3, 0.3, spread(i, v.length), { att: Math.min(1.9, len * s * 0.55), cut: 1500, rel: 1.8 }), 0));
      }
      if (!c.intro) {
        add(0, (t) => I.pluck(B.lead, t, ch.bass + 12, hv(0.42), 0.1, { bright: 0.9, ring: 2 }));
        if (c.fl.arp) {
          const pool = [ch.v[0], ch.v[1], ch.v[2], ch.v[1] + 12];
          for (let k = 1; k < 4; k++) add(k, (t) => I.pluck(B.lead, t, pool[k], hv(0.3), 0.25, { bright: 1, ring: 1.6 }));
        } else if (rnd() < 0.35) add(2.5, (t) => I.pluck(B.mid, t, ch.v[1], hv(0.24), 0.3, { bright: 0.8, ring: 1.5 }));
      }
      if (c.fl.perc) {
        add(0, (t) => I.drum(B.mid, t, 0.5));
        add(1.5, (t) => I.drum(B.mid, t, 0.3, true));
        add(2.5, (t) => I.drum(B.mid, t, 0.3));
        if (c.bis === 3) add(3.5, (t) => I.drum(B.mid, t, 0.28, true));
      }
    },
  },
  // ------------------------------------------------ 3 Saltwind Shore: F major, maj7/9 chords, 80 bpm
  {
    name: 'Saltwind Shore', lvl: 1.5, unit: 60 / 80, bu: 4, intro: 2, wet: 0.3, dly: [0.5625, 0.3, 0.18],
    restP: 0.2, altP: 0.22, arpRest: 0, arpPlay: 0, percP: 0.7, tonic: 53,
    chords: [
      'F2 / A3 C4 E4 G4', 'D3 / F3 A3 C4 E4', 'Bb2 / A3 C4 D4 F4', 'C3 / Bb3 D4 F4',
      'A2 / G3 C4 E4', 'D3 / F3 A3 C4 E4', 'G2 / F3 A3 Bb3 D4', 'C3 / Bb3 D4 F4 ; Bb3 E4 G4',
      'Bb2 / A3 D4 F4', 'Bb2 / G3 Bb3 Db4 F4', 'A2 / G3 C4 E4', 'D3 / F#3 A3 C4 E4',
      'G2 / F3 A3 Bb3 D4', 'C3 / Bb3 D4 F4', 'F2 / A3 C4 E4 G4', 'C3 / G3 Bb3 D4 F4',
    ],
    phr: [
      ['-:1 A4:1 C5:1 E5:1 | F5:1.5 E5:.5 C5:2 | -:1 A4:1 C5:1 D5:1 | F5:1.5 D5:.5 C5:2',
        'C5:1.5 A4:.5 G4:2 | A4:1.5 F4:.5 E4:2 | D5:1.5 C5:.5 A4:2 | G4:1 Bb4:1 C5:2',
        'E5:3 C5:1 | A4:3 -:1 | -:1 F5:1 D5:1 A4:1 | Bb4:2 G4:2'],
      ['-:1 C5:1 E5:1 G5:1 | F5:1.5 E5:.5 D5:1 A4:1 | Bb4:1.5 A4:.5 F4:2 | D5:2 E5:1 C5:1',
        'E5:2 C5:1 G4:1 | A4:2 -:1 D5:1 | F5:2 D5:1 Bb4:1 | A4:1 G4:2 -:1'],
      ['D5:1 F5:1 A5:2 | G5:1.5 F5:.5 Db5:2 | C5:1 E5:1 G5:2 | F#5:1.5 E5:.5 D5:1 C5:1',
        '-:1 F4:1 A4:1 D5:1 | Db5:2 Bb4:1 G4:1 | -:1 E4:1 G4:1 C5:1 | C5:1 A4:1 F#4:2'],
      ['Bb4:1 D5:1 F5:1 A5:1 | G5:2 F5:1 D5:1 | E5:1.5 C5:.5 A4:2 | -:1 G4:1 Bb4:1 D5:1',
        'A4:2 Bb4:1 D5:1 | F5:2.5 D5:.5 Bb4:1 | A4:1 C5:1 G5:2 | F5:1 D5:1 C5:2'],
    ],
    lead(tr, t, m, d, vel, alt) {
      if (alt) I.epiano(tr.B.lead, t, m + 12, d + 0.3, vel * 0.8, -0.15, true);
      else I.mellow(tr.B.lead, t, m, d * 0.96, vel, 0.1);
    },
    arr(tr, c, add) {
      const B = tr.B, ch = c.ch, s = this.unit;
      for (const [u, len, v] of halves(c, 4)) {
        v.forEach((n, i) => add(u, (t) => I.strings(B.mid, t, n, len * s + 0.3, 0.2, spread(i, v.length), { att: 0.7, cut: 1000 }), 0));
      }
      // electric piano: gentle sway  "1 . . & . . (4)"
      const ep = (u, v, from, len, vel) => v.slice(from).forEach((n, i) => add(u + i * 0.02, (t) => I.epiano(B.mid, t, n, len * s, hv(vel), spread(i + from, v.length) * 0.8)));
      ep(0, ch.v, 0, 1.4, c.intro ? 0.36 : 0.46);
      if (ch.v2) ep(2, ch.v2, 0, 1.6, 0.4);
      else {
        ep(1.5, ch.v, 1, 1.3, 0.34);
        if (!c.intro && rnd() < 0.55) ep(3, ch.v, ch.v.length - 2, 0.9, 0.28);
      }
      if (c.bi >= -1) {
        const R = ch.bass, F = R >= 48 ? R - 5 : R + 7;   // root and the nearest fifth
        if (c.intro) add(0, (t) => I.bass(B.dry, t, R, 3.5 * s, 0.5));
        else if (c.bis % 2 === 0) {
          add(0, (t) => I.bass(B.dry, t, R, 1.4 * s, 0.56));
          add(1.5, (t) => I.bass(B.dry, t, R, 0.9 * s, 0.38));
          add(3, (t) => I.bass(B.dry, t, F, 0.9 * s, 0.4));
        } else {
          add(0, (t) => I.bass(B.dry, t, R, 2.2 * s, 0.56));
          add(2.5, (t) => I.bass(B.dry, t, F, 0.5 * s, 0.34));
          add(3, (t) => I.bass(B.dry, t, R, 0.9 * s, 0.4));
        }
      }
      if (c.fl.perc) {
        add(1, (t) => I.shaker(B.dry, t, 0.34, -0.3));
        add(3, (t) => I.shaker(B.dry, t, 0.4, -0.3));
        add(2.5, (t) => I.shaker(B.dry, t, 0.16, -0.3));
      }
    },
  },
  // ------------------------------------------------ 4 Aurora Ridge: E minor / C lydian, 60 bpm
  {
    name: 'Aurora Ridge', lvl: 1.5, unit: 1, bu: 4, intro: 2, wet: 0.58, dly: [0.75, 0.45, 0.3],
    restP: 0.25, altP: 0.25, arpRest: 0.9, arpPlay: 0.15, percP: 0, tonic: 55,
    chords: [
      'E2 / G3 B3 F#4', 'C2 / G3 B3 E4 F#4', 'B1 / G3 A3 D4', 'D2 / A3 D4 E4',
      'E2 / G3 B3 D4 F#4', 'C2 / E3 B3 D4 F#4', 'A2 / G3 B3 C4 E4', 'B1 / A3 D4 E4 F#4',
      'C2 / G3 B3 E4', 'C2 / F#3 A3 D4', 'E2 / G3 B3 D4 E4', 'G2 / F#3 B3 D4',
      'C2 / G3 B3 D4 E4', 'A2 / G3 C4 E4', 'C2 / E3 G3 B3 F#4', 'B1 / A3 B3 E4 F#4',
    ],
    phr: [
      ['B5:2 G5:1 F#5:1 | E5:2 -:1 F#5:1 | G5:1 A5:1 D6:2 | A5:3 -:1',
        '-:2 E5:1 F#5:1 | G5:1 B5:1 E6:2 | D6:1.5 B5:.5 A5:2 | -:1 D5:1 E5:1 A5:1',
        'E6:2 B5:2 | F#5:3 -:1 | -:2 B5:1 D6:1 | E6:2 D6:1 A5:1'],
      ['-:1 G5:1 B5:1 D6:1 | E6:1.5 D6:.5 B5:2 | C6:1 B5:1 G5:2 | F#5:1 A5:1 B5:2',
        'F#5:2 G5:1 B5:1 | D6:3 B5:1 | C6:2 E6:2 | D6:1 B5:1 F#5:2'],
      ['E5:1 G5:1 B5:2 | A5:1 D6:1 F#6:2 | E6:1.5 D6:.5 B5:2 | -:1 D6:1 B5:1 F#5:1',
        '-:2 B5:1 C6:1 | D6:2 A5:1 F#5:1 | G5:2 -:1 E5:1 | F#5:1 B5:1 D6:2'],
      ['G5:1 D6:1 E6:2 | C6:1.5 B5:.5 G5:1 E5:1 | F#5:2 G5:1 B5:1 | E6:2 B5:2',
        '-:1 E6:1 D6:1 B5:1 | -:1 C6:1 B5:1 G5:1 | -:1 B5:1 G5:1 F#5:1 | E5:3 -:1'],
    ],
    lead(tr, t, m, d, vel, alt) {
      const pan = (rnd() - 0.5) * 0.5;
      if (alt) I.celesta(tr.B.lead, t, m, vel * 1.05, pan, 1);
      else I.bell(tr.B.lead, t, m, vel, pan, 1);
    },
    arr(tr, c, add) {
      const B = tr.B, ch = c.ch, v = ch.v, n = v.length;
      v.forEach((m, i) => add(0, (t) => I.choir(B.mid, t, m, 4.3, c.intro ? 0.46 : 0.4, spread(i, n)), 0));
      add(0, (t) => I.air(B.mid, t, 4, 1), 0);
      if (c.bi >= -1) add(0, (t) => I.bass(B.dry, t, ch.bass, 3.7, 0.42, { att: 0.5, sus: 0.9, rel: 0.5, lp: 380 }), 0);
      if (c.bis % 2 === 0) {                            // shimmering high sustained tones
        add(0.5, (t) => I.shimmer(B.lead, t, v[n - 1] + 24, 6.5, 0.5, 0.45), 0);
        add(1.5, (t) => I.shimmer(B.lead, t, v[n - 2] + 24, 5.5, 0.4, -0.45), 0);
      }
      if (c.fl.arp && !c.intro) {                       // quiet celesta arpeggio answers
        const pool = [v[0] + 12, v[1] + 12, v[n - 1] + 12, v[1] + 24];
        const ord = c.bis % 2 ? [3, 2, 1, 2] : [0, 1, 2, 3];
        for (let k = 0; k < 4; k++) add(k, (t) => I.celesta(B.lead, t, pool[ord[k]], hv(0.3), spread(ord[k], 4)));
      }
    },
  },
  // ------------------------------------------------ Winterglass: A lydian, 66 bpm. Glass and harp in the cold; the flute answers like summer
  {
    name: 'Winterglass', lvl: 1.5, unit: 60 / 66, bu: 4, intro: 2, wet: 0.5, dly: [0.682, 0.38, 0.24],
    restP: 0.24, altP: 0.3, arpRest: 0.9, arpPlay: 0.4, percP: 0, tonic: 57,
    chords: [
      'A2 / E3 B3 C#4 G#4', 'F#2 / A3 C#4 E4 G#4', 'D2 / A3 C#4 F#4', 'E2 / B3 D#4 G#4',
      'A2 / C#4 E4 G#4 B4', 'B2 / A3 D#4 F#4', 'C#3 / G#3 B3 E4', 'D2 / F#3 A3 C#4 E4 ; F#3 A3 B3 D#4',
      'F#2 / E3 A3 C#4', 'D2 / A3 C#4 E4 F#4', 'B2 / D#4 F#4 A4', 'E2 / G#3 B3 E4',
      'C#2 / G#3 B3 E4', 'F#2 / A3 C#4 E4', 'D2 / A3 B3 D#4 F#4', 'E2 / G#3 B3 D4 E4',
    ],
    phr: [
      ['E5:1 C#5:1 B4:2 | -:1 G#4:.5 A4:.5 C#5:2 | D#5:1.5 C#5:.5 B4:2 | -:2 E5:1 G#5:1',
        'C#5:2 E5:1 G#5:1 | F#5:3 -:1 | -:1 A4:1 C#5:1 F#5:1 | E5:2 D#5:2'],
      ['B4:1 D#5:1 F#5:2 | E5:1.5 D#5:.5 B4:2 | -:1 A4:1 C#5:1 E5:1 | G#5:3 -:1',
        '-:2 C#5:1 B4:1 | A4:2 F#4:2 | B4:1 C#5:1 D#5:2 | E5:3 -:1'],
      ['F#5:2 E5:1 C#5:1 | A4:3 -:1 | -:1 B4:1 D#5:1 F#5:1 | E5:2 C#5:2',
        'A4:1 C#5:1 E5:2 | D#5:1.5 C#5:.5 B4:2 | G#4:1 B4:1 E5:2 | -:2 E5:1 F#5:1'],
      ['G#5:2 F#5:1 E5:1 | C#5:2 -:1 B4:1 | A4:1 B4:1 D#5:1 F#5:1 | E5:3 -:1',
        '-:1 E5:1 C#5:1 A4:1 | B4:2 D#5:2 | C#5:1 E5:1 A5:2 | G#5:2 E5:2'],
    ],
    lead(tr, t, m, d, vel, alt) {
      if (alt) I.flute(tr.B.lead, t, m, d * 0.95, vel * 0.9, 0.12);
      else I.celesta(tr.B.lead, t, m, vel, (rnd() - 0.5) * 0.4, 1);
    },
    arr(tr, c, add) {
      const B = tr.B, ch = c.ch, s = this.unit, v = ch.v, n = v.length;
      for (const [u, len, vv] of halves(c, 4)) vv.forEach((m, i) => add(u, (t) => I.strings(B.mid, t, m, len * s + 0.5, c.intro ? 0.34 : 0.28, spread(i, vv.length), { att: 1.1, cut: 1400, rel: 1.8 }), 0));
      if (c.bi >= -1) add(0, (t) => I.bass(B.dry, t, ch.bass, 3.6 * s, 0.4, { att: 0.4, sus: 0.85, rel: 0.6, lp: 420 }), 0);
      if (c.bis % 2 === 0) add(0.5, (t) => I.shimmer(B.lead, t, v[n - 1] + 24, 6, 0.4, 0.4), 0);
      if (c.fl.arp && !c.intro) {                       // a harp turning over the chord, like water under ice
        const pool = v.concat(v.map((x) => x + 12)), pat = c.bis % 2 ? [0, 2, 4, 5, 3, 1, 2, 4] : [0, 1, 2, 3, 5, 3, 2, 1];
        for (let k = 0; k < 8; k++) add(k * 0.5, (t) => I.pluck(B.mid, t, pool[pat[k] % pool.length], hv(k % 4 ? 0.22 : 0.3), spread(pat[k], 6) * 0.8, { bright: 0.75, ring: 1.6 }));
      } else if (!c.intro && rnd() < 0.5) add(2, (t) => I.celesta(B.lead, t, v[1] + 24, hv(0.26), 0.3));
    },
    // ambience: still, glassy cold; inside the lantern's summer (audio.setSummer) birdsong, a brook and leaves come back
    // (no high hiss on the frozen side; running water only where there is water to hear: stream and fall are scaled by the chapter's waterAt)
    amb: { wind: 0.06, windF: 460, q: 0.9, rustle: 0, rustleF: 3000, stream: 0, fall: 0, sea: 0, bee: 0, birds: null,
      summer: { wind: 0.035, windF: 440, q: 0.8, rustle: 0.03, rustleF: 3400, stream: 0.16, fall: 0.2, bee: 0.025, birds: 'birch' } },
  },
  // ------------------------------------------------ Hidden Spring: Bb major, 84 bpm. Moss's chapter: kalimba on tiptoe over a plucked walking bass
  {
    name: 'Hidden Spring', lvl: 1.45, unit: 60 / 84, bu: 4, intro: 2, wet: 0.42, dly: [0.536, 0.3, 0.2],
    restP: 0.22, altP: 0.35, arpRest: 0.6, arpPlay: 0.35, percP: 0.6, tonic: 58,
    chords: [
      'Bb2 / F3 A3 D4', 'G2 / F3 Bb3 D4', 'Eb2 / G3 Bb3 D4', 'F2 / A3 C4 Eb4',
      'Bb2 / F3 A3 D4', 'D2 / F#3 A3 C4', 'G2 / F3 Bb3 D4', 'C2 / G3 Bb3 E4',
      'Eb2 / G3 Bb3 D4', 'C2 / G3 Bb3 Eb4', 'F2 / A3 C4 Eb4', 'Bb2 / F3 A3 D4',
      'G2 / F3 Bb3 D4', 'Eb2 / G3 Bb3 D4', 'C2 / G3 Bb3 Eb4', 'F2 / A3 C4 Eb4 ; G3 C4 F4',
    ],
    phr: [
      ['D5:.5 F5:.5 -:.5 D5:.5 C5:1 Bb4:1 | G4:1.5 Bb4:.5 D5:2 | Eb5:.5 D5:.5 Bb4:1 G4:1 Bb4:1 | C5:3 -:1',
        '-:1 F4:.5 Bb4:.5 D5:1 F5:1 | D5:1 Bb4:1 G4:2 | -:1 G4:.5 Bb4:.5 Eb5:1 D5:1 | C5:1 A4:1 F4:2'],
      ['F5:1 D5:.5 Bb4:.5 C5:1 D5:1 | F#4:1.5 A4:.5 C5:2 | Bb4:.5 A4:.5 G4:1 D5:1 Bb4:1 | E5:2 C5:1 -:1',
        '-:.5 Bb4:.5 D5:.5 F5:.5 A5:2 | -:1 A4:1 F#4:1 D4:1 | G4:1 Bb4:1 D5:1 F5:1 | E5:1.5 D5:.5 C5:2'],
      ['G5:1 F5:.5 Eb5:.5 D5:1 Bb4:1 | C5:1 Eb5:1 G5:2 | F5:1 Eb5:.5 C5:.5 A4:1 C5:1 | D5:3 -:1',
        '-:1 Bb4:1 D5:1 G5:1 | G5:1.5 F5:.5 Eb5:2 | -:1 A4:.5 C5:.5 Eb5:1 C5:1 | Bb4:2 -:2'],
      ['D5:1 Bb4:.5 G4:.5 Bb4:1 D5:1 | Eb5:1.5 D5:.5 Bb4:2 | C5:1 Eb5:1 G5:1 F5:.5 Eb5:.5 | F5:2 C5:2',
        '-:1 G4:1 Bb4:1 D5:1 | G5:2 F5:1 D5:1 | Eb5:1 C5:1 G4:1 Bb4:1 | A4:2 C5:1 F5:1'],
    ],
    lead(tr, t, m, d, vel, alt) {
      if (alt) I.pluck(tr.B.lead, t, m, vel * 0.9, 0.18, { bright: 0.9, ring: 1.3, pri: 1 });
      else I.kalimba(tr.B.lead, t, m, vel * 1.05, -0.12);
    },
    arr(tr, c, add) {
      const B = tr.B, ch = c.ch, s = this.unit, v = ch.v;
      for (const [u, len, vv] of halves(c, 4)) vv.forEach((n, i) => add(u, (t) => I.strings(B.mid, t, n, len * s + 0.3, c.intro ? 0.3 : 0.22, spread(i, vv.length), { att: 0.8, cut: 1200, rel: 1.4 }), 0));
      if (c.bi >= -1) {                                 // a plucked walking bass on tiptoe: root, fifth, octave, approach
        const R = ch.bass, F = R + 7, steps = c.intro ? [[0, R, 0.5]] : [[0, R, 0.52], [1, F, 0.36], [2, R + 12, 0.32], [3, F + (c.bis % 2 ? 2 : -2), 0.3]];
        for (const [u, n, g] of steps) add(u, (t) => I.pluck(B.dry, t, n, hv(g), -0.05, { bright: 0.55, ring: 0.9 }));
      }
      if (c.fl.arp && !c.intro) {                       // a little celesta answer, like dew dropping
        const pool = [v[0] + 12, v[1] + 12, v[2] + 12, v[1] + 24];
        add(2.5, (t) => I.celesta(B.lead, t, pool[(c.bis + 1) % 4], hv(0.22), 0.3));
        add(3.5, (t) => I.celesta(B.lead, t, pool[(c.bis + 3) % 4], hv(0.18), -0.3));
      }
      if (c.fl.perc) { add(1.5, (t) => I.shaker(B.dry, t, 0.22, 0.3)); add(3.5, (t) => I.shaker(B.dry, t, 0.26, 0.3)); }
    },
    amb: { wind: 0.035, windF: 520, q: 0.9, rustle: 0.035, rustleF: 3600, stream: 0.24, fall: 0.05, sea: 0, bee: 0.018, birds: 'canyon' },
  },
  // ------------------------------------------------ Glowtide: D dorian / Bb lydian, 6 beats to the bar at 64 bpm. A sea lullaby: harp ripples, glass bells for the plankton
  {
    name: 'Glowtide', lvl: 1.45, unit: 60 / 64, bu: 4, intro: 2, wet: 0.62, dly: [0.703, 0.42, 0.28],
    restP: 0.3, altP: 0.3, arpRest: 0.85, arpPlay: 0.3, percP: 0, tonic: 50,
    chords: [
      'D2 / A3 C4 E4 F4', 'Bb1 / F3 A3 D4 E4', 'F2 / A3 C4 E4 G4', 'C2 / G3 Bb3 D4 E4',
      'D2 / A3 C4 E4 F4', 'G2 / F3 A3 B3 E4', 'Bb1 / F3 A3 C4 E4', 'A1 / G3 C#4 E4',
      'D2 / F3 A3 C4 E4', 'Bb1 / F3 A3 D4 E4', 'G2 / F3 Bb3 D4', 'A2 / G3 C4 E4',
      'F2 / A3 C4 E4 G4', 'C2 / G3 Bb3 E4', 'Bb1 / F3 A3 C4 E4', 'A1 / G3 C#4 E4 ; G3 Bb3 D4 F4',
    ],
    phr: [
      ['A5:2 F5:1 E5:1 | D5:2 -:1 E5:1 | F5:1 A5:1 C6:2 | G5:3 -:1',
        '-:2 D5:1 E5:1 | F5:1 A5:1 D6:2 | C6:1.5 A5:.5 G5:2 | -:1 E5:1 F5:1 G5:1'],
      ['-:1 F5:1 A5:1 C6:1 | D6:1.5 C6:.5 A5:2 | B5:1 A5:1 F5:2 | E5:1 G5:1 C#5:2',
        'D6:2 A5:2 | F5:3 -:1 | -:2 A5:1 C6:1 | B5:2 A5:1 E5:1'],
      ['F5:1 A5:1 D6:2 | E6:1 D6:1 A5:2 | -:1 G5:1 Bb5:1 D6:1 | C6:3 -:1',
        '-:2 A5:1 C6:1 | D6:2 A5:1 F5:1 | G5:2 -:1 D5:1 | E5:1 A5:1 C#6:2'],
      ['A5:1 C6:1 E6:2 | D6:1.5 C6:.5 G5:2 | E5:2 F5:1 A5:1 | C#6:2 E6:2',
        '-:1 E6:1 D6:1 A5:1 | -:1 C6:1 A5:1 F5:1 | -:1 A5:1 F5:1 E5:1 | D5:3 -:1'],
    ],
    lead(tr, t, m, d, vel, alt) {
      const pan = (rnd() - 0.5) * 0.4;
      if (alt) I.celesta(tr.B.lead, t, m, vel * 0.95, pan, 1);
      else I.flute(tr.B.lead, t, m - 12, d * 0.95, vel * 0.8, pan);
    },
    arr(tr, c, add) {
      const B = tr.B, ch = c.ch, s = this.unit, v = ch.v, n = v.length;
      for (const [u, len, vv] of halves(c, 4)) vv.forEach((m, i) => add(u, (t) => I.strings(B.mid, t, m, len * s + 0.5, c.intro ? 0.3 : 0.24, spread(i, vv.length), { att: 1.2, cut: 900, rel: 2 }), 0));
      if (c.bi >= -1) add(0, (t) => I.bass(B.dry, t, ch.bass, 3.6 * s, 0.4, { att: 0.4, sus: 0.85, rel: 0.6, lp: 360 }), 0);
      // harp ripples rising like a swell, every bar; and a falling answer on the off bars
      const rip = [v[0], v[1], v[2], v[n - 1], v[1] + 12, v[2] + 12];
      rip.forEach((m, i) => add(i * 0.33, (t) => I.pluck(B.mid, t, m, hv(c.intro ? 0.2 : 0.26) * (1 - i * 0.06), spread(i, rip.length) * 0.7, { bright: 0.7, ring: 1.6 })));
      if (c.bis % 2 && !c.intro) [v[n - 1] + 12, v[2] + 12, v[1] + 12].forEach((m, i) => add(2.5 + i * 0.33, (t) => I.pluck(B.mid, t, m, hv(0.18), -spread(i, 3) * 0.6, { bright: 0.6, ring: 1.8 })));
      if (c.fl.arp && !c.intro) {                       // glass bells: the plankton answering the paddle
        const pool = [v[1] + 24, v[n - 1] + 12, v[2] + 24, v[0] + 24];
        add(1.75, (t) => I.celesta(B.lead, t, pool[c.bis % 4], hv(0.2), 0.35));
        add(3.25, (t) => I.shimmer(B.lead, t, pool[(c.bis + 2) % 4], 4, 0.3, -0.35));
      }
    },
    amb: { wind: 0.035, windF: 420, q: 0.8, rustle: 0.012, rustleF: 3000, stream: 0, fall: 0, sea: 0.45, bee: 0, birds: null },
  },
  // ------------------------------------------------ Skyward: Eb major with a lydian lift, 70 bpm. The flight home: a flute soaring over swelling strings, a harp sweeping upward every bar
  {
    name: 'Skyward', lvl: 1.45, unit: 60 / 70, bu: 4, intro: 2, wet: 0.5, dly: [0.643, 0.36, 0.24],
    restP: 0.2, altP: 0.25, arpRest: 0.8, arpPlay: 0.5, percP: 0.35, tonic: 51,
    chords: [
      'Eb2 / Bb3 D4 F4 G4', 'C3 / Bb3 D4 Eb4 G4', 'Ab2 / G3 C4 Eb4 F4', 'Bb2 / Ab3 C4 D4 F4 ; Bb3 D4 F4',
      'Eb2 / G3 Bb3 D4 F4', 'F2 / A3 C4 Eb4 G4', 'G2 / F3 Bb3 D4', 'Ab2 / G3 C4 Eb4 ; F3 Bb3 D4',
      'C3 / G3 Bb3 Eb4 F4', 'Ab2 / G3 Bb3 C4 Eb4', 'Eb2 / Bb3 Eb4 F4 G4', 'Bb2 / Ab3 D4 F4',
      'Ab2 / C4 Eb4 G4 Bb4', 'G2 / F3 Bb3 D4 G4', 'Ab2 / G3 C4 Eb4 F4', 'Bb2 / Ab3 C4 D4 F4 ; Ab3 Bb3 D4 F4',
    ],
    phr: [
      ['Bb4:1 Eb5:1 F5:1 G5:1 | Bb5:3 G5:1 | C6:1.5 Bb5:.5 G5:1 Eb5:1 | F5:3 -:1',
        '-:1 G5:1 Bb5:1 D6:1 | Eb6:2 D6:1 Bb5:1 | C6:2 Eb6:1 C6:1 | Bb5:2 F5:2',
        'G5:2 F5:1 Eb5:1 | D5:1 Eb5:1 G5:2 | Ab5:1 G5:1 Eb5:1 C5:1 | D5:3 -:1'],
      ['Eb5:1 G5:1 Bb5:2 | A5:1.5 G5:.5 F5:2 | D5:1 F5:1 Bb5:2 | C6:2 D6:2',
        '-:2 Bb5:1 D6:1 | C6:2 A5:1 F5:1 | G5:1.5 F5:.5 D5:2 | Eb5:1 G5:1 D5:2'],
      ['G5:1 F5:1 Eb5:1 C5:1 | Eb5:1.5 F5:.5 G5:2 | Bb5:2 G5:1 F5:1 | D5:2 Ab5:2',
        '-:1 C6:1 Bb5:1 G5:1 | Eb6:2 C6:2 | G5:1 Bb5:1 Eb6:1 F6:1 | D6:3 -:1'],
      ['C6:1 Bb5:1 G5:1 Eb5:1 | D5:1 F5:1 Bb5:2 | C6:1.5 Bb5:.5 G5:1 F5:1 | F5:2 D5:2',
        '-:2 Eb5:1 G5:1 | Bb5:2 D6:1 Bb5:1 | Ab5:1 C6:1 Eb6:2 | D6:2 Bb5:2'],
    ],
    lead(tr, t, m, d, vel, alt) {
      if (alt) I.celesta(tr.B.lead, t, m, vel * 0.95, (rnd() - 0.5) * 0.4, 1);
      else I.flute(tr.B.lead, t, m, d * 0.96, vel, 0.1);
    },
    arr(tr, c, add) {
      const B = tr.B, ch = c.ch, s = this.unit, v = ch.v, n = v.length;
      for (const [u, len, vv] of halves(c, 4)) vv.forEach((m, i) => add(u, (t) => I.strings(B.mid, t, m, len * s + 0.6, c.intro ? 0.32 : 0.26, spread(i, vv.length), { att: 0.9, cut: 1600, rel: 1.8 }), 0));
      if (c.bi >= -1) add(0, (t) => I.bass(B.dry, t, ch.bass, 3.6 * s, 0.42, { att: 0.3, sus: 0.85, rel: 0.6, lp: 400 }), 0);
      const pool = v.concat(v.map((x) => x + 12));   // a harp sweeping upward, every bar, like a climb
      if (!c.intro) (c.bis % 2 ? [0, 1, 2, 3, 4, 5, 6, 7] : [0, 2, 1, 3, 2, 4, 5, 7]).forEach((k, j) => add(j * 0.5, (t) => I.pluck(B.mid, t, pool[k % pool.length], hv(0.18 + j * 0.016), spread(k, 8) * 0.8, { bright: 0.8, ring: 1.5 })));
      else v.forEach((m, j) => add(j * 0.33, (t) => I.pluck(B.mid, t, m + 12, hv(0.2), spread(j, n) * 0.7, { bright: 0.7, ring: 1.6 })));
      if (c.bis % 2 === 0) add(0.5, (t) => I.shimmer(B.lead, t, v[n - 1] + 24, 6, 0.35, 0.4), 0);
      if (c.fl.perc && c.bis === 3) { add(3, (t) => I.drum(B.dry, t, 0.26)); add(3.5, (t) => I.drum(B.dry, t, 0.34)); }   // a soft swell into the next phrase
    },
    amb: { wind: 0.03, windF: 380, q: 0.7, rustle: 0, rustleF: 3000, stream: 0, fall: 0, sea: 0, bee: 0, birds: null },
  },
  // ------------------------------------------------ Glowworm Deep: E dorian, 76 bpm. Under the mountain: glass notes ringing off the rock, a low drone,
  // and the rails' clack-clack ... clack-clack under it all
  {
    name: 'Glowworm Deep', lvl: 1.5, unit: 60 / 76, bu: 4, intro: 2, wet: 0.66, dly: [0.789, 0.44, 0.3],
    restP: 0.28, altP: 0.3, arpRest: 0.8, arpPlay: 0.35, percP: 0.85, tonic: 52,
    chords: [
      'E2 / B3 D4 F#4 G4', 'E2 / A3 C#4 F#4', 'C3 / B3 E4 G4', 'D3 / A3 D4 F#4',
      'E2 / G3 B3 D4 F#4', 'A2 / G3 C#4 E4', 'G2 / F#3 B3 D4', 'B1 / F#3 A3 D4 ; F#3 A3 C#4',
      'C3 / G3 B3 E4', 'D3 / F#3 A3 C#4 E4', 'E2 / G3 B3 F#4', 'A2 / G3 C#4 E4 F#4',
      'C3 / G3 B3 D4 E4', 'G2 / F#3 B3 D4', 'D3 / A3 C#4 F#4', 'B1 / F#3 A3 B3 D4 ; F#3 A3 C#4 E4',
    ],
    phr: [
      ['B4:1 E5:1 F#5:2 | -:1 G5:.5 F#5:.5 E5:2 | D5:1.5 B4:.5 A4:2 | -:1 F#4:1 A4:2',
        '-:2 E5:1 B4:1 | C#5:2 E5:1 F#5:1 | G5:3 -:1 | -:1 F#5:1 D5:1 A4:1'],
      ['E5:1 G5:1 B5:2 | A5:1.5 F#5:.5 E5:2 | -:1 D5:1 F#5:1 B5:1 | A5:3 -:1',
        '-:1 B4:1 D5:1 E5:1 | C#5:2 A4:2 | F#4:1 A4:1 D5:2 | C#5:3 -:1'],
      ['G5:2 E5:1 B4:1 | D5:2 -:1 C#5:1 | E5:1 G5:1 B5:2 | A5:1 F#5:1 E5:2',
        '-:2 B4:1 E5:1 | F#5:1.5 E5:.5 C#5:2 | -:1 E5:1 G5:1 B5:1 | A5:2 F#5:2'],
      ['E5:1 B4:1 G4:2 | A4:1 B4:1 D5:2 | C#5:1.5 A4:.5 F#4:2 | -:1 B4:1 D5:1 F#5:1',
        'G5:2 F#5:1 E5:1 | D5:2 B4:2 | -:1 C#5:1 E5:1 A5:1 | F#5:3 -:1'],
    ],
    lead(tr, t, m, d, vel, alt) {
      const pan = (rnd() - 0.5) * 0.5;
      if (alt) I.kalimba(tr.B.lead, t, m, vel * 1.05, pan);
      else I.celesta(tr.B.lead, t, m, vel, pan, 1);
    },
    arr(tr, c, add) {
      const B = tr.B, ch = c.ch, s = this.unit, v = ch.v, n = v.length;
      // a low bowed drone on the root, and the chord held softly, like air moving in a tunnel
      add(0, (t) => I.strings(B.mid, t, ch.bass, 4 * s + 0.8, 0.6, 0, { att: 1.4, cut: 280, det: 5, rel: 2.2 }), 0);
      for (const [u, len, vv] of halves(c, 4)) vv.forEach((m, i) => add(u, (t) => I.strings(B.mid, t, m, len * s + 0.5, c.intro ? 0.26 : 0.2, spread(i, vv.length), { att: 1.3, cut: 1000, rel: 2 }), 0));
      if (c.bi >= -1) add(0, (t) => I.bass(B.dry, t, ch.bass, 3.5 * s, 0.42, { att: 0.3, sus: 0.8, rel: 0.6, lp: 360 }), 0);
      if (c.fl.arp && !c.intro) {                       // drips of glass falling through the chord
        const pool = [v[0] + 12, v[2] + 12, v[n - 1] + 12, v[1] + 24];
        add(1.5, (t) => I.celesta(B.lead, t, pool[c.bis % 4], hv(0.2), 0.35));
        add(3.5, (t) => I.celesta(B.lead, t, pool[(c.bis + 2) % 4], hv(0.16), -0.35));
      }
      if (c.fl.perc) {                                  // the rails: clack-clack ... clack-clack, felt more than heard
        for (const u of [0, 0.25, 2, 2.25]) add(u, (t) => I.drum(B.dry, t, u % 1 ? 0.16 : 0.22, true));
        add(0, (t) => I.drum(B.dry, t, 0.22));
        if (c.bis % 2) add(3.5, (t) => I.shaker(B.dry, t, 0.2, 0.3));
      }
    },
    amb: { wind: 0.025, windF: 300, q: 0.8, rustle: 0, rustleF: 3000, stream: 0.12, fall: 0.22, sea: 0, bee: 0, birds: null },
  },
  // ------------------------------------------------ The Coast Line: G major, 100 bpm. An afternoon by train: a guitar that rocks like the
  // carriage (bass note, chord, chord), a walking bass, brushes on the off-beats, a whistle-like flute looking out of the window
  {
    name: 'Coast Line', lvl: 1.45, unit: 60 / 100, bu: 4, intro: 2, wet: 0.3, dly: [0.6, 0.26, 0.16],
    restP: 0.2, altP: 0.3, arpRest: 0.5, arpPlay: 0.3, percP: 0.75, tonic: 55,
    chords: [
      'G2 / B3 D4 F#4 A4', 'E2 / G3 B3 D4 F#4', 'C3 / G3 B3 E4', 'D3 / F#3 A3 C4 E4',
      'G2 / B3 D4 G4', 'B2 / A3 D#4 F#4', 'E2 / G3 B3 D4', 'A2 / G3 C#4 E4 ; F#3 A3 C4 D4',
      'C3 / E3 G3 B3 D4', 'B2 / D#4 F#4 A4', 'E2 / G3 B3 D4 F#4', 'C3 / G3 B3 E4 F#4',
      'A2 / G3 C4 E4', 'D3 / F#3 A3 C4 E4', 'G2 / B3 D4 F#4', 'D3 / A3 C4 F#4 ; A3 B3 D4 G4',
    ],
    phr: [
      ['D5:1 B4:.5 G4:.5 A4:1 B4:1 | G4:1.5 E4:.5 B4:2 | C5:1 B4:.5 A4:.5 G4:1 E4:1 | F#4:3 -:1',
        '-:1 G4:.5 A4:.5 B4:1 D5:1 | E5:2 D5:1 B4:1 | C5:1.5 B4:.5 A4:1 G4:1 | A4:2 -:2'],
      ['B4:1 D5:1 G5:1 F#5:.5 E5:.5 | D#5:2 F#5:1 B4:1 | E5:1.5 D5:.5 B4:1 G4:1 | A4:1 C#5:1 E5:2',
        '-:1 D5:.5 E5:.5 D5:1 B4:1 | A4:1 B4:1 D#5:2 | G5:1 F#5:.5 E5:.5 B4:2 | C#5:1 E5:1 -:2'],
      ['E5:1 G5:1 E5:1 D5:1 | D#5:1.5 C5:.5 B4:2 | B4:1 G4:.5 A4:.5 B4:1 D5:1 | E5:3 -:1',
        'G4:1 C5:1 E5:1 G5:1 | F#5:2 D#5:2 | E5:1 B4:1 G4:1 B4:1 | A4:2 G4:2'],
      ['C5:1 E5:1 A5:1 G5:1 | F#5:1.5 E5:.5 D5:2 | B4:1 D5:1 G5:1.5 F#5:.5 | E5:1 D5:1 A4:2',
        '-:1 A4:1 C5:1 E5:1 | D5:2 F#5:2 | G5:1 D5:1 B4:1 G4:1 | A4:3 -:1'],
    ],
    lead(tr, t, m, d, vel, alt) {
      if (alt) I.epiano(tr.B.lead, t, m, d + 0.3, vel * 0.85, -0.15, true);
      else I.flute(tr.B.lead, t, m, d * 0.95, vel * 0.9, 0.12);
    },
    arr(tr, c, add) {
      const B = tr.B, ch = c.ch, s = this.unit, v = ch.v, n = v.length;
      for (const [u, len, vv] of halves(c, 4)) vv.forEach((m, i) => add(u, (t) => I.strings(B.mid, t, m, len * s + 0.3, c.intro ? 0.22 : 0.16, spread(i, vv.length), { att: 0.8, cut: 1100, rel: 1.4 }), 0));
      // the guitar rocks like the carriage: bass note, then the chord twice, in eighths
      const lo = v.slice(0, 3), hi = v.slice(1);
      [[0, [v[0]]], [0.5, lo], [1, hi], [1.5, [v[n - 1]]], [2, [v[0]]], [2.5, lo], [3, hi], [3.5, [v[1]]]].forEach(([u, ns]) => ns.forEach((m, i) => add(u + i * 0.015, (t) => I.pluck(B.mid, t, m, hv(u % 1 ? 0.13 : 0.17) * (c.intro ? 0.8 : 1), spread(i, ns.length) * 0.6 - 0.1, { bright: 0.7, ring: 0.7 }))));
      if (c.bi >= -1) {                                 // walking bass: root, fifth, root, an approach to the next
        const R = ch.bass, F = R + 7, steps = c.intro ? [[0, R, 0.5], [2, F, 0.36]] : [[0, R, 0.52], [1, F, 0.34], [2, R + 12, 0.32], [3, F + (c.bis % 2 ? 2 : -2), 0.3]];
        for (const [u, m, g] of steps) add(u, (t) => I.bass(B.dry, t, m, 0.9 * s, g, { att: 0.01, sus: 0.4, lp: 520 }));
      }
      if (c.fl.perc) { for (const u of [1, 3]) add(u, (t) => I.shaker(B.dry, t, 0.3, 0.25)); for (const u of [0.5, 1.5, 2.5, 3.5]) add(u, (t) => I.shaker(B.dry, t, 0.14, 0.25)); }
      if (c.fl.arp && !c.intro) add(2.5, (t) => I.celesta(B.lead, t, v[n - 1] + 12, hv(0.18), 0.3));
    },
    amb: { wind: 0.012, windF: 520, q: 0.8, rustle: 0, rustleF: 3000, stream: 0, fall: 0, sea: 0, bee: 0, birds: null },
  },
  // ------------------------------------------------ Night of Lanterns: D major, 116 bpm. A desert town's festival band: a guitarrón on
  // the beats, a strummed guitar between them (oom-pah), a violin-like lead with a bright requinto answering. st.fiesta (0..1, set by
  // the chapter's tambourine game) brings in claps, upstrokes, a second fiddle line and a fuller drum as the plaza joins in.
  {
    name: 'Night of Lanterns', lvl: 1.4, unit: 60 / 116, bu: 4, intro: 2, wet: 0.32, dly: [0.517, 0.22, 0.12],
    restP: 0.15, altP: 0.35, arpRest: 0.6, arpPlay: 0.35, percP: 0.7, tonic: 50,
    chords: [
      'D2 / A3 D4 F#4', 'D2 / A3 D4 F#4', 'A2 / A3 C#4 E4 G4', 'A2 / A3 C#4 E4 G4',
      'A2 / A3 C#4 E4', 'A2 / G3 C#4 E4', 'D2 / A3 D4 F#4', 'D2 / A3 D4 F#4',
      'G2 / G3 B3 D4', 'G2 / G3 B3 D4', 'D2 / F#3 A3 D4', 'B2 / F#3 B3 D4',
      'E2 / G3 B3 E4', 'A2 / G3 C#4 E4', 'D2 / F#3 A3 D4', 'A2 / A3 C#4 E4 ; G3 C#4 E4',
    ],
    phr: [
      ['A4:1 F#4:.5 A4:.5 D5:1 F#5:1 | E5:1.5 D5:.5 C#5:1 A4:1 | G4:1 A4:.5 C#5:.5 E5:1 G5:1 | E5:2 C#5:1 -:1',
        '-:1 D5:.5 E5:.5 F#5:1 A5:1 | F#5:1 D5:1 A4:2 | -:1 C#5:.5 D5:.5 E5:1 G5:1 | E5:3 -:1'],
      ['C#5:1 E5:.5 C#5:.5 A4:1 E4:1 | G4:1.5 A4:.5 C#5:1 E5:1 | D5:1 F#5:.5 E5:.5 D5:1 A4:1 | F#4:1 A4:1 D5:2',
        'E5:1 E5:.5 E5:.5 G5:1 E5:1 | C#5:1 A4:1 E5:2 | F#5:1 F#5:.5 F#5:.5 A5:1 F#5:1 | D5:2 -:2'],
      ['B4:1 D5:.5 B4:.5 G4:1 B4:1 | D5:1.5 E5:.5 D5:1 B4:1 | A4:1 D5:.5 F#5:.5 A5:1 F#5:1 | F#5:1.5 D5:.5 B4:2',
        '-:1 G5:.5 F#5:.5 E5:1 D5:1 | B4:2 D5:1 G5:1 | F#5:1 E5:.5 D5:.5 A4:1 D5:1 | D5:1 B4:1 F#4:2'],
      ['G4:1 B4:.5 E5:.5 G5:1 E5:1 | E5:1 C#5:1 A4:1 G4:1 | F#4:1 A4:.5 D5:.5 F#5:1 A5:1 | G5:1 E5:1 C#5:1 A4:1',
        '-:1 E5:1 G5:1 B5:1 | A5:1.5 G5:.5 E5:2 | F#5:1 D5:1 A4:1 F#5:1 | E5:2 -:2'],
    ],
    lead(tr, t, m, d, vel, alt) {
      const k = 0.85 + 0.25 * clamp(st.fiesta || 0, 0, 1);
      if (alt) { I.pluck(tr.B.lead, t, m, vel * 1.05 * k, 0.15, { bright: 1.35, ring: 1.1, pri: 1 }); I.pluck(tr.B.lead, t + 0.01, m - 12, vel * 0.4 * k, -0.1, { bright: 1, ring: 1 }); }
      else { I.flute(tr.B.lead, t, m, d * 0.92, vel * 0.95 * k, -0.12); if ((st.fiesta || 0) > 0.6) I.flute(tr.B.lead, t + 0.008, m - (([4, 9, 11].includes(((m - 50) % 12 + 12) % 12)) ? 4 : 3), d * 0.9, vel * 0.5, 0.2); }   // a second fiddle in thirds once the plaza is dancing
    },
    arr(tr, c, add) {
      const B = tr.B, ch = c.ch, s = this.unit, v = ch.v, n = v.length, fz = clamp(st.fiesta || 0, 0, 1);
      const clap = (t, g, pan) => {   // a few hands together: three short noise bursts, a hair apart
        if (voices >= CAP) return;
        for (let k = 0; k < 3; k++) { const tt = t + k * 0.009 + rnd() * 0.004, ns = noise(tt, 0.9 + rnd() * 0.3), bp = biquad('bandpass', 1100 + rnd() * 500, 1.1), gg = ctx.createGain();
          gg.gain.setValueAtTime(0, tt); gg.gain.linearRampToValueAtTime(g * 0.11, tt + 0.003); gg.gain.setTargetAtTime(0, tt + 0.003, 0.03);
          ns.connect(bp); bp.connect(gg); const nodes = [bp, gg]; toBus(gg, B.dry, pan, nodes); finish([ns], nodes, tt + 0.25); }
      };
      // the guitarron on the beats (root, then the fifth), the guitar strums the chord between them
      if (c.bi >= -1) for (const [u, m, g] of [[0, ch.bass, 0.5], [2, ch.bass + 7, 0.4]]) { add(u, (t) => I.bass(B.dry, t, m, 0.8 * s, g, { att: 0.006, sus: 0.3, lp: 700 })); add(u, (t) => I.pluck(B.mid, t, m + 12, hv(0.3), -0.2, { bright: 0.7, ring: 0.8 })); }
      const strum = (u, g, up) => (up ? v.slice().reverse() : v).forEach((m, i) => add(u + i * 0.012, (t) => I.pluck(B.mid, t, m, hv(g), spread(i, n) * 0.7 + 0.1, { bright: 1.05, ring: 0.55 })));
      const vol = c.intro ? 0.7 : 1;
      strum(1, 0.2 * vol, false); strum(3, 0.2 * vol, false);
      if (fz > 0.35 || c.fl.arp) { strum(1.5, 0.12 * vol, true); strum(3.5, 0.12 * vol, true); }
      if (fz > 0.05 || c.fl.perc) {
        add(0, (t) => I.drum(B.dry, t, 0.34 + 0.16 * fz)); add(2, (t) => I.drum(B.dry, t, 0.26 + 0.14 * fz));
        for (const u of [0.5, 1, 1.5, 2.5, 3, 3.5]) add(u, (t) => I.shaker(B.dry, t, (u % 1 ? 0.14 : 0.22) * (0.8 + 0.4 * fz), 0.3));
      }
      if (fz > 0.15) { add(1, (t) => clap(t, 0.5 + 0.5 * fz, -0.3)); add(3, (t) => clap(t, 0.5 + 0.5 * fz, 0.3)); if (fz > 0.7) add(3.5, (t) => clap(t, 0.4, 0)); }
      if (fz > 0.5 && !c.intro) for (const [u, len, vv] of halves(c, 4)) vv.slice(-2).forEach((m, i) => add(u, (t) => I.strings(B.mid, t, m + 12, len * s + 0.2, 0.14 * fz, spread(i, 2), { att: 0.25, cut: 2000, rel: 0.9 }), 0));
      if (c.fl.arp && !c.intro && c.bis % 2) add(2.5, (t) => I.pluck(B.lead, t, v[n - 1] + 12, hv(0.22), 0.3, { bright: 1.3, ring: 0.9 }));
    },
    amb: { wind: 0.01, windF: 420, q: 0.8, rustle: 0, rustleF: 3000, stream: 0, fall: 0, sea: 0, bee: 0, birds: null },
  },
  // ------------------------------------------------ Storm Light: D minor, 72 bpm. The lighthouse before dawn. st.storm (0..1, set by the chapter with
  // audio.setStorm) turns it from brooding (a low bowed drone, a felt piano down low, distant timpani) to triumphant once the lamp is lit
  // (bright strings an octave up, a harp climbing every bar, bells, the flute taking the tune, drums on the beats)
  {
    name: 'Storm Light', lvl: 1.5, unit: 60 / 72, bu: 4, intro: 2, wet: 0.55, dly: [0.625, 0.36, 0.22],
    restP: 0.25, altP: 0.25, arpRest: 0.7, arpPlay: 0.4, percP: 0.6, tonic: 50,
    chords: [
      'D2 / A3 D4 F4', 'Bb1 / F3 Bb3 D4', 'G2 / G3 Bb3 D4', 'A1 / E3 A3 C#4 ; G3 A3 C#4 E4',
      'D2 / A3 D4 F4', 'F2 / A3 C4 F4', 'C2 / G3 C4 E4', 'A1 / E3 A3 C#4 ; G3 A3 C#4 E4',
      'Bb1 / F3 Bb3 D4', 'F2 / F3 A3 C4', 'G2 / G3 Bb3 D4', 'D2 / F3 A3 D4',
      'Bb1 / F3 Bb3 D4 F4', 'C2 / G3 C4 E4', 'A1 / E3 A3 C#4 E4', 'D2 / F#3 A3 D4 ; A3 D4 F#4',
    ],
    phr: [
      ['A4:2 D5:1 E5:1 | F5:2 D5:1 Bb4:1 | G4:1.5 Bb4:.5 D5:2 | C#5:3 -:1',
        '-:1 D5:1 F5:1 A5:1 | Bb5:2 A5:1 F5:1 | G5:1 F5:1 D5:1 Bb4:1 | A4:3 -:1'],
      ['D5:1 F5:1 A5:2 | C6:1.5 A5:.5 F5:2 | E5:1 G5:1 C5:2 | C#5:2 E5:2',
        '-:2 A4:1 D5:1 | F5:2 E5:1 C5:1 | G5:2 E5:1 C5:1 | E5:3 -:1'],
      ['D5:1 F5:1 Bb5:2 | A5:1.5 F5:.5 C5:2 | Bb4:1 D5:1 G5:2 | F5:2 A4:2',
        'F5:2 D5:1 Bb4:1 | C5:1 F5:1 A5:2 | G5:1 Bb5:1 D6:2 | A5:3 -:1'],
      ['Bb4:1 D5:1 F5:1 Bb5:1 | G5:1.5 E5:.5 C5:2 | C#5:1 E5:1 A5:2 | F#5:3 -:1',
        '-:1 F5:1 Bb5:1 D6:1 | C6:2 G5:2 | A5:1 E5:1 C#5:1 E5:1 | D5:2 F#5:2'],
    ],
    lead(tr, t, m, d, vel, alt) {
      const k = clamp(st.storm || 0, 0, 1);
      if (k > 0.55) { I.flute(tr.B.lead, t, m, d * 0.95, vel * (0.8 + 0.25 * k), 0.1); if (alt) I.celesta(tr.B.lead, t, m + 12, vel * 0.5, -0.25, 1); }
      else if (alt) I.mellow(tr.B.lead, t, m - 12, d * 0.9, vel * 0.85, -0.1);
      else I.piano(tr.B.lead, t, m - 12, d + 0.4, vel * 0.9, 0.08);
    },
    arr(tr, c, add) {
      const B = tr.B, ch = c.ch, s = this.unit, v = ch.v, n = v.length, k = clamp(st.storm || 0, 0, 1), dk = 1 - k;
      // brooding: a low bowed drone under the chord, felt more than heard
      if (dk > 0.05) add(0, (t) => I.strings(B.mid, t, ch.bass + 12, 4 * s + 0.8, 0.5 * dk, 0, { att: 1.6, cut: 320, det: 6, rel: 2.4 }), 0);
      for (const [u, len, vv] of halves(c, 4)) vv.forEach((m, i) => add(u, (t) => I.strings(B.mid, t, m + (k > 0.55 ? 12 : 0), len * s + 0.5, (c.intro ? 0.26 : 0.2) * (0.8 + 0.5 * k), spread(i, vv.length), { att: k > 0.55 ? 0.7 : 1.4, cut: 700 + 1500 * k, rel: 1.8 }), 0));
      if (c.bi >= -1) add(0, (t) => I.bass(B.dry, t, ch.bass, 3.6 * s, 0.42, { att: 0.25, sus: 0.85, rel: 0.6, lp: 340 + 160 * k }), 0);
      if (dk > 0.4) {
        if (c.fl.perc && c.bis === 3 && !c.intro) [3, 3.25, 3.5, 3.75].forEach((u, j) => add(u, (t) => I.drum(B.dry, t, (0.14 + j * 0.05) * dk)));   // distant timpani swelling into the next phrase
        if (c.fl.arp && !c.intro) add(2, (t) => I.piano(B.mid, t, v[n - 1] - 12, 2.2, 0.32 * dk, -0.2));
      } else {
        // the lamp is lit: a harp climbing through the chord every bar, bells at the phrase starts, drums on the beats
        const pool = v.concat(v.map((x) => x + 12));
        [0, 1, 2, 3, 4, 5, 6, 7].forEach((kk, j) => add(j * 0.5, (t) => I.pluck(B.mid, t, pool[kk % pool.length] + 12, hv(0.16 + j * 0.014) * k, spread(kk, 8) * 0.8, { bright: 0.9, ring: 1.5 })));
        if (c.bis === 0) add(0, (t) => I.bell(B.lead, t, v[n - 1] + 24, 0.4 * k, 0.3, 1), 0);
        if (c.fl.perc && !c.intro) { add(0, (t) => I.drum(B.dry, t, 0.3 * k)); add(2, (t) => I.drum(B.dry, t, 0.24 * k)); add(2.5, (t) => I.drum(B.dry, t, 0.16 * k, true)); }
        if (c.fl.arp && !c.intro) add(1.5, (t) => I.shimmer(B.lead, t, v[1] + 24, 4, 0.3 * k, -0.3));
      }
    },
    amb: { wind: 0.05, windF: 380, q: 0.9, rustle: 0.012, rustleF: 2600, stream: 0, fall: 0, sea: 0.4, bee: 0, birds: null },
  },
  // ------------------------------------------------ Over the Hills: F major waltz, quarter = 138. By balloon in the late afternoon:
  // a lilting oom-pah-pah of plucked strings, a flute that floats over it, a music-box answer, a soft tambourine shiver
  {
    name: 'Over the Hills', lvl: 1.45, unit: 60 / 138, bu: 3, intro: 2, wet: 0.36, dly: [0.652, 0.26, 0.16],
    restP: 0.18, altP: 0.3, arpRest: 0.85, arpPlay: 0.35, percP: 0.55, tonic: 53,
    chords: [
      'F2 / A3 C4 F4', 'D2 / A3 D4 F4', 'Bb1 / Bb3 D4 F4', 'C2 / G3 C4 E4',
      'F2 / A3 C4 F4', 'A1 / A3 C#4 E4', 'D2 / A3 D4 F4', 'C2 / G3 Bb3 E4',
      'Bb1 / Bb3 D4 F4', 'F2 / A3 C4 F4', 'G2 / Bb3 D4 G4', 'C2 / Bb3 C4 E4',
      'D2 / A3 D4 F4', 'Bb1 / Bb3 D4 G4', 'C2 / G3 C4 E4 ; Bb3 C4 E4', 'F2 / A3 C4 F4',
    ],
    phr: [
      ['C5:1 F5:1 A5:1 | A5:2 G5:.5 F5:.5 | F5:1 D5:1 Bb5:1 | G5:3',
        'A5:1.5 G5:.5 F5:1 | D5:2 F5:1 | Bb5:1 A5:1 G5:1 | E5:2 -:1',
        '-:1 C6:1 A5:1 | F5:2 A5:1 | D6:1.5 C6:.5 Bb5:1 | G5:2 C5:1'],
      ['A5:1 C6:1 A5:1 | C#5:2 E5:1 | F5:1 A5:1 D6:1 | C6:2 Bb5:1',
        'F5:1.5 A5:.5 C6:1 | E5:1 C#5:1 E5:1 | D5:2 F5:1 | E5:1 G5:1 Bb5:1'],
      ['D6:1 Bb5:1 F5:1 | A5:2 C6:1 | Bb5:1 G5:1 D5:1 | E5:2 G5:1',
        '-:1 F5:1 Bb5:1 | C6:1.5 A5:.5 F5:1 | G5:1 Bb5:1 D6:1 | C6:3'],
      ['F5:1 A5:1 D6:1 | D6:1.5 C6:.5 Bb5:1 | G5:1 E5:1 C5:1 | F5:3',
        'A5:1 F5:1 D5:1 | G5:2 Bb5:1 | C6:1 Bb5:1 E5:1 | F5:2 -:1'],
    ],
    lead(tr, t, m, d, vel, alt) {
      if (alt) I.celesta(tr.B.lead, t, m, vel * 0.95, (rnd() - 0.5) * 0.4, 1);
      else I.flute(tr.B.lead, t, m, d * 0.92, vel * 0.95, 0.12);
    },
    arr(tr, c, add) {
      const B = tr.B, ch = c.ch, s = this.unit, v = ch.v, n = v.length;
      for (const [u, len, vv] of halves(c, 3)) vv.forEach((m, i) => add(u, (t) => I.strings(B.mid, t, m, len * s + 0.4, c.intro ? 0.2 : 0.14, spread(i, vv.length), { att: 0.5, cut: 1200, rel: 1.2 }), 0));
      // oom-pah-pah: the bass on one, the chord plucked lightly on two and three
      if (c.bi >= -1) add(0, (t) => I.bass(B.dry, t, c.bis % 2 && !c.intro ? ch.bass + 7 : ch.bass, 0.95 * s, 0.46, { att: 0.01, sus: 0.45, lp: 560 }));
      const up = v.slice(n - 3);
      for (const u of [1, 2]) up.forEach((m, i) => add(u + i * 0.012, (t) => I.pluck(B.mid, t, m, hv(u === 1 ? 0.2 : 0.16) * (c.intro ? 0.8 : 1), spread(i, 3) * 0.6 + 0.1, { bright: 0.75, ring: 0.8 })));
      if (c.fl.arp && !c.intro) {                       // a music box turning over the top
        const pool = v.map((x) => x + 12);
        [[0, pool[n - 1]], [1.5, pool[1]], [2, pool[n - 2]]].forEach(([u, m], k) => add(u, (t) => I.kalimba(B.lead, t, m + (k === 1 ? 12 : 0), hv(0.22), 0.3 - k * 0.2)));
      }
      if (c.fl.perc) { add(0, (t) => I.drum(B.dry, t, 0.16)); for (const u of [1, 2]) add(u, (t) => I.shaker(B.dry, t, 0.22, 0.3)); }
    },
    amb: { wind: 0.025, windF: 460, q: 0.8, rustle: 0.008, rustleF: 3200, stream: 0, fall: 0, sea: 0, bee: 0, birds: 'meadow' },
  },
  // ------------------------------------------------ The Water City (venice): a barcarolle in Bb, 6/8 at a gentle rowing lilt. Golden hour
  // into dusk on the canals: a reedy accordion-like lead, a mandolin-ish pluck rocking on the off-beats, warm strings, a bass on one and four
  {
    name: 'Water City', lvl: 1.15, unit: 60 / 150, bu: 6, intro: 2, wet: 0.4, dly: [0.6, 0.24, 0.14],
    restP: 0.2, altP: 0.28, arpRest: 0.85, arpPlay: 0.3, percP: 0.25, tonic: 46,
    chords: [
      'Bb1 / F3 Bb3 D4', 'Bb1 / F3 Bb3 D4', 'Eb2 / G3 Bb3 Eb4', 'Bb1 / F3 Bb3 D4',
      'G1 / G3 Bb3 D4', 'C2 / G3 Bb3 E4', 'F2 / A3 C4 F4', 'F2 / A3 C4 Eb4',
      'Bb1 / F3 Bb3 D4', 'D2 / F#3 A3 D4', 'G1 / G3 Bb3 D4', 'Eb2 / G3 Bb3 Eb4',
      'C2 / G3 Bb3 Eb4', 'F2 / A3 C4 Eb4', 'Bb1 / F3 Bb3 D4', 'F2 / A3 C4 F4',
    ],
    phr: [
      ['F5:2 G5:1 F5:2 D5:1 | Bb4:3 -:1 D5:1 F5:1 | Eb5:2 G5:1 Bb5:2 G5:1 | F5:5 -:1',
        'D5:2 F5:1 Bb5:2 A5:1 | G5:3 F5:2 D5:1 | Eb5:2 F5:1 G5:2 Eb5:1 | D5:5 -:1'],
      ['G5:2 A5:1 Bb5:2 G5:1 | E5:3 G5:2 C5:1 | F5:2 A5:1 C6:2 A5:1 | Eb5:5 -:1',
        'D5:2 G5:1 Bb5:2 D6:1 | C6:3 Bb5:2 G5:1 | A5:2 F5:1 C5:2 F5:1 | A5:5 -:1'],
      ['D6:2 C6:1 Bb5:2 F5:1 | F#5:3 A5:2 D6:1 | D6:2 Bb5:1 G5:2 D5:1 | Eb5:3 G5:2 Bb5:1',
        'Bb5:2 A5:1 Bb5:2 D5:1 | A5:3 F#5:2 D5:1 | G5:2 A5:1 Bb5:2 D6:1 | Bb5:3 G5:2 Eb5:1'],
      ['C6:2 Bb5:1 G5:2 Eb5:1 | C5:3 Eb5:2 A5:1 | Bb5:2 F5:1 D5:2 F5:1 | Bb4:5 -:1',
        'Eb5:2 G5:1 C6:2 G5:1 | F5:3 A5:2 C6:1 | D6:2 C6:1 Bb5:2 F5:1 | Bb5:5 -:1'],
    ],
    lead(tr, t, m, d, vel, alt) {
      if (alt) I.flute(tr.B.lead, t, m, d * 0.9, vel * 0.85, -0.1);
      else I.mellow(tr.B.lead, t, m, d * 0.95, vel * 0.95, 0.12);
    },
    arr(tr, c, add) {
      const B = tr.B, ch = c.ch, s = this.unit, v = ch.v, n = v.length;
      for (const [u, len, vv] of halves(c, 6)) vv.forEach((m, i) => add(u, (t) => I.strings(B.mid, t, m, len * s + 0.5, c.intro ? 0.18 : 0.12, spread(i, vv.length), { att: 0.7, cut: 1100, rel: 1.4 }), 0));
      // the boat's rock: bass on one and four, the chord plucked on the eighths between
      if (c.bi >= -1) { add(0, (t) => I.bass(B.dry, t, ch.bass, 2.6 * s, 0.44, { att: 0.02, sus: 0.5, lp: 520 })); add(3, (t) => I.bass(B.dry, t, c.bis % 2 && !c.intro ? ch.bass + 7 : ch.bass, 2.6 * s, 0.36, { att: 0.02, sus: 0.45, lp: 520 })); }
      const up = v.slice(n - 3);
      [[1, 0], [2, 1], [4, 2], [5, 1]].forEach(([u, k]) => add(u, (t) => I.pluck(B.mid, t, up[k], hv(u === 1 || u === 4 ? 0.18 : 0.13) * (c.intro ? 0.8 : 1), spread(k, 3) * 0.5 + 0.12, { bright: 0.7, ring: 0.7 })));
      if (c.fl.arp && !c.intro) [[0, v[n - 1] + 12], [1.5, v[1] + 12], [3, v[n - 2] + 12]].forEach(([u, m]) => add(u, (t) => I.celesta(B.lead, t, m, hv(0.16), 0.3)));
      if (c.fl.perc) { for (const u of [0, 3]) add(u, (t) => I.shaker(B.dry, t, 0.14, -0.2)); }
    },
    amb: { wind: 0.02, windF: 420, q: 0.8, rustle: 0.004, rustleF: 3000, stream: 0, fall: 0, sea: 0.22, bee: 0, birds: 'shore' },
  },
  // ------------------------------------------------ The Thousand Gates (kyoto chapter): D yo pentatonic (D E G A B), 60 bpm. A bamboo grove in the
  // morning, the vermilion gates in the afternoon, a hilltop shrine at dusk: a koto (bright plucked string with a grace note a step below), a breathy
  // bamboo flute with a slow vibrato, open-fifth strings, a soft low frame drum now and then, a high wind chime
  {
    name: 'Thousand Gates', lvl: 1.5, unit: 1, bu: 4, intro: 2, wet: 0.5, dly: [0.75, 0.34, 0.22],
    restP: 0.25, altP: 0.45, arpRest: 0.75, arpPlay: 0.45, percP: 0.35, tonic: 50,
    chords: [
      'D2 / A3 D4 E4', 'G2 / B3 D4 E4', 'E2 / B3 D4 E4', 'A2 / A3 D4 E4',
      'D2 / A3 D4 E4', 'B1 / B3 D4 E4', 'G2 / G3 B3 D4', 'A2 / A3 B3 E4',
      'G2 / B3 D4 E4', 'E2 / G3 B3 D4', 'A2 / A3 D4 E4', 'D2 / A3 D4 E4',
      'B1 / B3 D4 E4', 'G2 / G3 B3 E4', 'A2 / A3 B3 E4 ; A3 D4 E4', 'D2 / A3 D4 E4',
    ],
    phr: [
      ['A4:1.5 B4:.5 D5:2 | E5:1 D5:.5 B4:.5 A4:2 | -:1 G4:.5 A4:.5 B4:1 D5:1 | A4:3 -:1',
        '-:2 D5:1 E5:1 | G5:2 E5:1 D5:1 | B4:1.5 A4:.5 G4:1 E4:1 | D4:3 -:1'],
      ['E5:2 D5:1 B4:1 | A4:1.5 G4:.5 A4:2 | -:1 B4:.5 D5:.5 E5:1 G5:1 | E5:3 -:1',
        'D5:1 E5:1 A5:2 | G5:1 E5:1 D5:2 | B4:1 A4:.5 B4:.5 D5:1 B4:1 | A4:2 -:2'],
      ['B4:1 D5:1 E5:2 | D5:1.5 B4:.5 A4:2 | G4:1 A4:1 B4:1 D5:1 | E5:3 -:1',
        '-:1 A4:1 B4:1 D5:1 | E5:2 G5:1 E5:1 | D5:1.5 E5:.5 D5:1 B4:1 | A4:3 -:1'],
      ['G4:1 A4:1 B4:2 | D5:1 B4:1 A4:2 | E4:1 G4:1 A4:1 B4:1 | A4:2 D4:2',
        '-:2 E5:1 D5:1 | B4:2 A4:1 G4:1 | A4:1.5 B4:.5 A4:1 E4:1 | D4:3 -:1'],
    ],
    lead(tr, t, m, d, vel, alt) {
      if (alt) {   // the koto: a quick grace note from a step below, then the note itself, bright and ringing
        if (d >= 1 && rnd() < 0.5) I.pluck(tr.B.lead, t - 0.07, m - 2, vel * 0.45, 0.2, { bright: 1.5, ring: 0.6 });
        I.pluck(tr.B.lead, t, m, vel * 1.05, 0.2, { bright: 1.45, ring: 1.6, pri: 1 });
      } else {   // the bamboo flute: breathy, a slow late vibrato, softly filtered
        tone(tr.B.lead, t, mtof(m), d * 0.94, vel * 0.13, -0.12, { pri: 1, att: 0.09, sus: 0.8, dec: 0.6, rel: 0.12, lp0: 2600, vib: [4.4, 18, 0.45], breath: [0.5, 1.6],
          parts: [['sine', 1, 0, 1], ['triangle', 1, 3, 0.18], ['sine', 2, 0, 0.06]] });
      }
    },
    arr(tr, c, add) {
      const B = tr.B, ch = c.ch, s = this.unit, v = ch.v, n = v.length;
      for (const [u, len, vv] of halves(c, 4)) vv.forEach((m, i) => add(u, (t) => I.strings(B.mid, t, m, len * s + 0.6, c.intro ? 0.24 : 0.17, spread(i, vv.length), { att: 1.3, cut: 1000, rel: 1.6 }), 0));
      if (c.bi >= -1) add(0, (t) => I.bass(B.dry, t, ch.bass, 3.6 * s, 0.36, { att: 0.15, sus: 0.7, rel: 0.6, lp: 380 }), 0);
      if (c.fl.arp) {   // the koto rolling up through the chord and back, in eighths
        const pool = v.concat(v.map((x) => x + 12)), pat = c.bis % 2 ? [0, 2, 4, 5, 3, 1, 2, 4] : [0, 1, 3, 4, 5, 4, 2, 1];
        pat.forEach((k, j) => add(j * 0.5, (t) => I.pluck(B.mid, t, pool[k % pool.length], hv(j % 4 ? 0.22 : 0.3), spread(k, 6) * 0.8, { bright: 1.25, ring: 1.3 })));
      } else if (!c.intro && rnd() < 0.55) add(2, (t) => I.pluck(B.mid, t, v[n - 1] + 12, hv(0.24), 0.3, { bright: 1.3, ring: 1.5 }));
      if (c.fl.perc && !c.intro) { add(0, (t) => I.drum(B.dry, t, 0.22)); if (c.bis === 3) { add(3, (t) => I.drum(B.dry, t, 0.14, true)); add(3.5, (t) => I.drum(B.dry, t, 0.18)); } }
      if (c.bis === 0 && rnd() < 0.6) [0, 0.18, 0.31].forEach((u, k) => add(1 + u, (t) => I.bell(B.lead, t, v[(k + 1) % n] + 24, 0.16, 0.4 - k * 0.3, 0), 0));   // a wind chime
    },
    amb: { wind: 0.03, windF: 420, q: 0.8, rustle: 0.02, rustleF: 3000, stream: 0, fall: 0, sea: 0, bee: 0, birds: 'birch' },
  },
  // ------------------------------------------------ Starfall Dunes: D minor with a flat second, 64 bpm. A desert night on foot:
  // a low drone, a reedy flute line over it, an oud-like pluck walking the chord, a soft frame drum like a camel's step
  {
    name: 'Starfall Dunes', lvl: 1.9, unit: 60 / 64, bu: 4, intro: 2, wet: 0.55, dly: [0.703, 0.38, 0.26],
    restP: 0.25, altP: 0.3, arpRest: 0.8, arpPlay: 0.4, percP: 0.45, tonic: 50,
    chords: [
      'D2 / A3 D4 F4', 'D2 / A3 D4 F4', 'Eb2 / G3 Bb3 Eb4', 'D2 / F#3 A3 D4',
      'G1 / G3 Bb3 D4', 'G1 / G3 C4 D4', 'D2 / A3 D4 F4', 'D2 / F#3 A3 C4',
      'Bb1 / F3 Bb3 D4', 'C2 / G3 C4 E4', 'D2 / A3 D4 F4', 'A1 / A3 C#4 E4',
      'G1 / Bb3 D4 G4', 'Eb2 / G3 Bb3 Eb4', 'D2 / F#3 A3 D4 ; F#3 A3 C4', 'D2 / A3 D4 F4',
    ],
    phr: [
      ['A4:1.5 Bb4:.5 A4:2 | -:1 F4:1 G4:.5 A4:.5 Bb4:1 | G4:2 Eb5:1 D5:1 | D5:1 C5:.5 A4:.5 F#4:2',
        '-:2 D5:1 Eb5:1 | D5:2 A4:1 F4:1 | G4:1.5 Bb4:.5 Eb5:2 | D5:3 -:1'],
      ['Bb4:1 D5:1 G5:2 | F5:1 D5:1 C5:2 | A4:1.5 F4:.5 D4:2 | -:1 F#4:1 A4:1 C5:1',
        'G4:2 Bb4:1 D5:1 | C5:2 D5:1 G4:1 | F4:1 A4:1 D5:2 | C5:2 A4:2'],
      ['F5:2 D5:1 Bb4:1 | G5:1.5 E5:.5 C5:2 | D5:1 F5:1 A5:2 | E5:2 C#5:2',
        '-:1 Bb4:1 D5:1 F5:1 | E5:2 G5:1 E5:1 | F5:1 D5:1 A4:2 | C#5:3 -:1'],
      ['D5:1 Bb4:1 G4:2 | Eb5:1.5 D5:.5 Bb4:2 | A4:1 F#4:1 A4:1 C5:1 | D5:3 -:1',
        'G5:2 F5:1 D5:1 | Bb4:2 G4:1 Eb5:1 | D5:2 C5:1 A4:1 | D5:2 -:2'],
    ],
    lead(tr, t, m, d, vel, alt) {
      if (alt) I.pluck(tr.B.lead, t, m, vel * 0.9, -0.2, { bright: 1.1, ring: 1.6, pri: 1 });
      else I.flute(tr.B.lead, t, m, d * 0.95, vel * 0.72, 0.1);
    },
    arr(tr, c, add) {
      const B = tr.B, ch = c.ch, s = this.unit, v = ch.v, n = v.length;
      add(0, (t) => I.strings(B.mid, t, ch.bass, 4 * s + 0.8, 0.6, 0, { att: 1.4, cut: 280, det: 5, rel: 2.2 }), 0);
      for (const [u, len, vv] of halves(c, 4)) vv.forEach((m, i) => add(u, (t) => I.strings(B.mid, t, m, len * s + 0.4, c.intro ? 0.22 : 0.15, spread(i, vv.length), { att: 1.6, cut: 1100, rel: 1.8 }), 0));
      if (!c.intro) {
        add(0, (t) => I.pluck(B.mid, t, ch.bass + 12, hv(0.34), 0.1, { bright: 0.85, ring: 1.8 }));
        if (c.fl.arp) [[1, v[0]], [1.5, v[1]], [2.5, v[n - 1]], [3, v[1]]].forEach(([u, m]) => add(u, (t) => I.pluck(B.mid, t, m, hv(0.24), 0.25, { bright: 1.05, ring: 1.4 })));
      }
      if (c.fl.perc && !c.intro) { add(0, (t) => I.drum(B.dry, t, 0.2)); add(1.5, (t) => I.drum(B.dry, t, 0.11, true)); add(2, (t) => I.drum(B.dry, t, 0.15)); if (c.bis === 3) add(3.5, (t) => I.drum(B.dry, t, 0.1, true)); }
      if (c.bis === 0 && rnd() < 0.5) [0, 0.22].forEach((u, k) => add(2 + u, (t) => I.bell(B.lead, t, v[k + 1] + 24, 0.12, 0.3 - k * 0.5, 0), 0));   // a far bell on a camel's neck
    },
    amb: { wind: 0.04, windF: 330, q: 0.8, rustle: 0.008, rustleF: 4200, stream: 0, fall: 0, sea: 0, bee: 0, birds: null },
  },
  // ------------------------------------------------ Emberleaf (autumn, l16_autumn.js): A major, 78 bpm. A walk through a gorge of falling leaves:
  // a fingerpicked guitar turning over gently, a warm mellow reed for the tune with the felt piano answering, soft strings, a bass on one and three
  {
    name: 'Emberleaf', lvl: 1.5, unit: 60 / 78, bu: 4, intro: 2, wet: 0.4, dly: [0.577, 0.28, 0.16],
    restP: 0.22, altP: 0.35, arpRest: 1, arpPlay: 0.85, percP: 0, tonic: 57,
    chords: [
      'A2 / E3 A3 C#4 E4', 'F#2 / E3 A3 C#4 F#4', 'D2 / F#3 A3 D4 E4', 'E2 / G#3 B3 D4 E4',
      'A2 / E3 A3 C#4 E4', 'C#2 / G#3 C#4 E4', 'F#2 / A3 C#4 E4 F#4', 'D2 / A3 D4 F#4 ; A3 C#4 E4',
      'B1 / A3 B3 D4 F#4', 'E2 / G#3 B3 E4', 'C#2 / G#3 B3 E4', 'F#2 / A3 C#4 F#4',
      'D2 / F#3 A3 C#4', 'B1 / F#3 B3 D4', 'E2 / B3 D4 E4 ; G#3 B3 E4', 'A2 / E3 A3 C#4 E4',
    ],
    phr: [
      ['E4:1 A4:1 C#5:1.5 B4:.5 | A4:2 F#4:1 A4:1 | D5:1.5 C#5:.5 A4:1 F#4:1 | E4:3 -:1',
        '-:1 C#5:.5 B4:.5 A4:1 E4:1 | F#4:1.5 A4:.5 C#5:2 | B4:1 A4:1 F#4:1 D5:1 | B4:2 G#4:1 -:1'],
      ['A4:1 C#5:1 E5:1.5 D5:.5 | C#5:2 G#4:2 | A4:1 C#5:1 F#5:1.5 E5:.5 | D5:1 C#5:1 A4:2',
        '-:1 E5:1 C#5:1 A4:1 | G#4:1.5 B4:.5 C#5:2 | F#4:1 A4:1 C#5:1 E5:1 | D5:2 C#5:2'],
      ['D5:1 C#5:1 B4:1.5 A4:.5 | G#4:2 B4:1 E5:1 | E5:1.5 D5:.5 B4:1 G#4:1 | A4:3 -:1',
        'F#4:1 A4:1 B4:2 | B4:1 G#4:1 E4:2 | -:1 G#4:1 B4:1 E5:1 | C#5:2 A4:1 -:1'],
      ['A4:1 F#4:1 A4:1 C#5:1 | D5:2 B4:1 F#4:1 | G#4:1 B4:1 D5:1.5 C#5:.5 | A4:3 -:1',
        '-:1 C#5:1 A4:1 F#4:1 | F#4:1.5 D4:.5 B3:2 | E4:1 G#4:1 B4:1 D5:1 | C#5:2 -:2'],
    ],
    lead(tr, t, m, d, vel, alt) {
      if (alt) I.piano(tr.B.lead, t, m, d + 0.3, vel * 0.95, 0.15);
      else I.mellow(tr.B.lead, t, m, d * 0.95, vel * 0.9, -0.1);
    },
    arr(tr, c, add) {
      const B = tr.B, ch = c.ch, s = this.unit;
      for (const [u, len, v] of halves(c, 4)) v.forEach((n, i) => add(u, (t) => I.strings(B.mid, t, n, len * s + 0.5, c.intro ? 0.34 : 0.24, spread(i, v.length), { att: 0.9, cut: 1300, rel: 1.6 }), 0));
      if (c.bi >= -1) { add(0, (t) => I.bass(B.dry, t, ch.bass, 1.8 * s, 0.46)); if (!c.intro) add(2, (t) => I.bass(B.dry, t, c.bis % 2 ? ch.bass + 7 : ch.bass, 1.6 * s, 0.34)); }
      // the guitar: a travis-picked pattern in eighths, thumb on the bass, fingers on the top strings
      const pat = c.bis % 2 ? [0, 3, 1, 4, 0, 3, 2, 4] : [0, 2, 1, 3, 0, 2, 1, 4];
      for (let k = 0; k < 8; k++) {
        const v = (k >= 4 && ch.v2) || ch.v, top = v.slice(-3), m = pat[k] === 0 ? ch.bass + 12 : top[(pat[k] - 1) % top.length] + (pat[k] === 4 ? 12 : 0);
        add(k * 0.5, (t) => I.pluck(B.mid, t, m, hv(k % 2 ? 0.2 : 0.27) * (c.intro ? 0.85 : 1), spread(pat[k], 5) * 0.7, { bright: 0.75, ring: 1.3 }));
      }
      if (c.fl.arp && !c.intro && c.bis === 2) [[3, ch.v[ch.v.length - 1] + 24], [3.5, ch.v[1] + 24]].forEach(([u, m], k) => add(u, (t) => I.celesta(B.lead, t, m, hv(0.16), 0.3 - k * 0.5, 0)));   // a leaf-fall of celesta now and then
    },
    amb: { wind: 0.045, windF: 420, q: 0.8, rustle: 0.05, rustleF: 3000, stream: 0.06, fall: 0.08, sea: 0, bee: 0, birds: 'birch' },
  },
  // ------------------------------------------------ The Karst River (karst, l20_karst.js): G major pentatonic (G A B D E), 66 bpm. A bamboo raft
  // drifting between misty peaks into a golden dusk: a zither rolling like water in eighths, a bowed two-string fiddle with a wide slow vibrato
  // for the tune, soft open strings, a low drum now and then like the pole going in, a far wooden chime
  {
    name: 'Karst River', lvl: 1.5, unit: 60 / 66, bu: 4, intro: 2, wet: 0.52, dly: [0.682, 0.34, 0.22],
    restP: 0.25, altP: 0.35, arpRest: 1, arpPlay: 0.7, percP: 0.3, tonic: 55,
    chords: [
      'G2 / D3 G3 B3 D4', 'E2 / B2 E3 G3 B3', 'C2 / G3 C4 D4 E4', 'D2 / A3 D4 E4',
      'G2 / D3 G3 B3 D4', 'B1 / F#3 B3 D4', 'E2 / G3 B3 D4 E4', 'A1 / A3 D4 E4 ; G3 B3 D4',
      'C2 / G3 C4 E4', 'G2 / B3 D4 G4', 'E2 / B3 D4 E4', 'D2 / A3 D4 F#4',
      'C2 / E3 G3 C4 D4', 'A1 / E3 A3 D4', 'D2 / A3 D4 E4 ; F#3 A3 D4', 'G2 / D3 G3 B3 D4',
    ],
    phr: [
      ['D5:1.5 E5:.5 D5:1 B4:1 | A4:2 G4:1 A4:1 | B4:1 D5:1 E5:1.5 D5:.5 | B4:3 -:1',
        '-:1 G4:.5 A4:.5 B4:1 D5:1 | E5:2 D5:1 B4:1 | A4:1.5 G4:.5 E4:1 G4:1 | A4:3 -:1'],
      ['E5:2 G5:1 E5:1 | D5:1.5 B4:.5 A4:2 | G4:1 A4:1 B4:1 D5:1 | E5:3 -:1',
        'G5:1 E5:1 D5:1.5 B4:.5 | A4:2 B4:1 D5:1 | E5:1 D5:.5 B4:.5 A4:1 G4:1 | A4:2 -:2'],
      ['B4:1 A4:1 G4:2 | E4:1 G4:1 A4:2 | B4:1.5 D5:.5 E5:1 G5:1 | E5:2 D5:2',
        '-:1 D5:1 E5:1 G5:1 | A5:2 G5:1 E5:1 | D5:1 B4:1 A4:1 B4:1 | D5:3 -:1'],
      ['G4:1 A4:1 B4:1 D5:1 | E5:1.5 D5:.5 B4:2 | A4:1 B4:.5 A4:.5 G4:1 E4:1 | G4:3 -:1',
        '-:2 B4:1 D5:1 | E5:2 D5:1 B4:1 | A4:1.5 B4:.5 D5:1 A4:1 | G4:3 -:1'],
    ],
    lead(tr, t, m, d, vel, alt) {
      if (alt) {   // the zither: a slide up into the note from a step below, bright and ringing
        if (d >= 1 && rnd() < 0.45) I.pluck(tr.B.lead, t - 0.08, m - 2, vel * 0.4, 0.2, { bright: 1.35, ring: 0.6 });
        I.pluck(tr.B.lead, t, m, vel * 1.0, 0.2, { bright: 1.35, ring: 1.8, pri: 1 });
      } else {   // the bowed fiddle: a reedy bowed tone, a wide slow vibrato that comes in late
        tone(tr.B.lead, t, mtof(m), d * 0.96, vel * 0.11, -0.12, { pri: 1, att: 0.14, sus: 0.85, dec: 0.5, rel: 0.18, lp0: 2300, vib: [5.2, 26, 0.5], breath: [0.25, 1.2],
          parts: [['sawtooth', 1, 0, 0.55], ['triangle', 1, 4, 0.5], ['sine', 2, 0, 0.12]] });
      }
    },
    arr(tr, c, add) {
      const B = tr.B, ch = c.ch, s = this.unit, v = ch.v, n = v.length;
      for (const [u, len, vv] of halves(c, 4)) vv.forEach((m, i) => add(u, (t) => I.strings(B.mid, t, m, len * s + 0.6, c.intro ? 0.26 : 0.18, spread(i, vv.length), { att: 1.4, cut: 1050, rel: 1.8 }), 0));
      if (c.bi >= -1) add(0, (t) => I.bass(B.dry, t, ch.bass, 3.6 * s, 0.38, { att: 0.12, sus: 0.7, rel: 0.7, lp: 360 }), 0);
      if (c.fl.arp) {   // the zither rolling like water, up and down the chord in eighths
        const pool = v.concat(v.map((x) => x + 12)), pat = c.bis % 2 ? [0, 2, 4, 6, 5, 3, 4, 2] : [0, 1, 3, 5, 6, 4, 3, 1];
        pat.forEach((k, j) => add(j * 0.5, (t) => I.pluck(B.mid, t, pool[k % pool.length], hv(j % 2 ? 0.17 : 0.24) * (c.intro ? 0.85 : 1), spread(k, 7) * 0.8, { bright: 1.15, ring: 1.4 })));
      }
      if (c.fl.perc && !c.intro) { add(0, (t) => I.drum(B.dry, t, 0.2)); if (c.bis === 3) add(2.5, (t) => I.drum(B.dry, t, 0.12, true)); }
      if (c.bis === 0 && rnd() < 0.5) [0, 0.24].forEach((u, k) => add(2 + u, (t) => I.bell(B.lead, t, v[(k + 2) % n] + 24, 0.12, 0.3 - k * 0.5, 0), 0));   // a far wooden chime
    },
    amb: { wind: 0.025, windF: 400, q: 0.8, rustle: 0.02, rustleF: 3000, stream: 0.05, fall: 0, sea: 0, bee: 0, birds: 'birch' },
  },
  // ------------------------------------------------ Snow Market (market, l19_market.js): a slow G major waltz, quarter = 116. A sleigh
  // through the snowy firs at dusk and a Christmas market: a celesta tune with a soft reed answering, a music box turning over the top,
  // oom-pah-pah of bass and plucked strings, a shiver of sleigh bells on two and three
  {
    name: 'Snow Market', lvl: 1.45, unit: 60 / 116, bu: 3, intro: 2, wet: 0.48, dly: [0.776, 0.3, 0.2],
    restP: 0.2, altP: 0.4, arpRest: 0.85, arpPlay: 0.4, percP: 0.45, tonic: 55,
    chords: [
      'G2 / B3 D4 G4', 'E2 / B3 E4 G4', 'C2 / C4 E4 G4', 'D2 / A3 D4 F#4',
      'G2 / B3 D4 G4', 'B1 / B3 D#4 F#4', 'E2 / B3 E4 G4', 'D2 / A3 C4 F#4',
      'C2 / C4 E4 G4', 'G2 / B3 D4 G4', 'A2 / A3 C4 E4', 'D2 / A3 C4 F#4',
      'E2 / B3 E4 G4', 'C2 / C4 E4 A4', 'D2 / A3 D4 F#4 ; A3 C4 F#4', 'G2 / B3 D4 G4',
    ],
    phr: [
      ['D5:1 G5:1 B5:1 | B5:2 A5:1 | G5:1 E5:1 G5:1 | C6:2 B5:1',
        'A5:1.5 G5:.5 F#5:1 | G5:2 D5:1 | E5:1 G5:1 C6:1 | A5:3'],
      ['B5:1 D6:1 B5:1 | D#5:2 F#5:1 | G5:1 B5:1 E6:1 | D6:2 C6:1',
        'G5:1.5 B5:.5 D6:1 | F#5:1 D#5:1 F#5:1 | E5:2 G5:1 | F#5:1 A5:1 C6:1'],
      ['E6:1 C6:1 G5:1 | B5:2 D6:1 | C6:1 A5:1 E5:1 | F#5:2 A5:1',
        '-:1 G5:1 C6:1 | D6:1.5 B5:.5 G5:1 | A5:1 C6:1 E6:1 | D6:3'],
      ['G5:1 B5:1 E6:1 | E6:1.5 D6:.5 C6:1 | A5:1 F#5:1 D5:1 | G5:3',
        'B5:1 G5:1 E5:1 | A5:2 C6:1 | D6:1 C6:1 F#5:1 | G5:2 -:1'],
    ],
    lead(tr, t, m, d, vel, alt) {
      if (alt) I.mellow(tr.B.lead, t, m - 12, d * 0.95, vel * 0.85, -0.12);
      else I.celesta(tr.B.lead, t, m, vel * 0.95, (rnd() - 0.5) * 0.3, 1);
    },
    arr(tr, c, add) {
      const B = tr.B, ch = c.ch, s = this.unit, v = ch.v, n = v.length;
      for (const [u, len, vv] of halves(c, 3)) vv.forEach((m, i) => add(u, (t) => I.strings(B.mid, t, m, len * s + 0.5, c.intro ? 0.22 : 0.15, spread(i, vv.length), { att: 0.7, cut: 1100, rel: 1.5 }), 0));
      if (c.bi >= -1) add(0, (t) => I.bass(B.dry, t, c.bis % 2 && !c.intro ? ch.bass + 7 : ch.bass, 0.95 * s, 0.42, { att: 0.01, sus: 0.45, lp: 520 }));
      const up = v.slice(n - 3);
      for (const u of [1, 2]) up.forEach((m, i) => add(u + i * 0.012, (t) => I.pluck(B.mid, t, m, hv(u === 1 ? 0.18 : 0.14) * (c.intro ? 0.8 : 1), spread(i, 3) * 0.6 + 0.1, { bright: 0.7, ring: 0.9 })));
      if (c.fl.arp && !c.intro) {   // a music box turning over the top
        const pool = v.map((x) => x + 12);
        [[0, pool[n - 1]], [1, pool[1]], [2, pool[n - 2]]].forEach(([u, m], k) => add(u, (t) => I.kalimba(B.lead, t, m + (k === 1 ? 12 : 0), hv(0.18), 0.3 - k * 0.2)));
      }
      if (c.fl.perc && !c.intro) { for (const u of [1, 2]) add(u, (t) => I.shaker(B.dry, t, 0.14, 0.35)); if (c.bis === 3) [0, 0.18].forEach((q, k) => add(2 + q, (t) => I.bell(B.lead, t, v[(k + 1) % n] + 24, 0.1, 0.3 - k * 0.4, 0), 0)); }
    },
    amb: { wind: 0.04, windF: 360, q: 0.8, rustle: 0.006, rustleF: 3600, stream: 0, fall: 0, sea: 0, bee: 0, birds: null },
  },
  // ------------------------------------------------ The Butterfly Mountain (monarch, l24_monarch.js): E major, 72 bpm. Up a misty mountain at the
  // blue hour to the sunrise: a nylon guitar fingerpicked softly, a wooden flute for the tune with the felt piano answering, hushed strings,
  // a kalimba fluttering up high now and then like wings
  {
    name: 'Butterfly Mountain', lvl: 1.5, unit: 60 / 72, bu: 4, intro: 2, wet: 0.46, dly: [0.625, 0.3, 0.18],
    restP: 0.22, altP: 0.35, arpRest: 1, arpPlay: 0.8, percP: 0, tonic: 52,
    chords: [
      'E2 / G#3 B3 E4', 'C#2 / G#3 C#4 E4', 'A2 / A3 C#4 E4', 'B1 / F#3 B3 D#4',
      'E2 / G#3 B3 F#4', 'G#1 / G#3 B3 D#4', 'C#2 / E3 G#3 C#4', 'A2 / E3 A3 C#4 ; F#3 B3 D#4',
      'F#2 / F#3 A3 C#4', 'B1 / F#3 B3 D#4', 'G#1 / G#3 B3 D#4', 'C#2 / E3 G#3 C#4',
      'A2 / A3 C#4 E4', 'F#2 / F#3 A3 C#4', 'B1 / F#3 A3 D#4', 'E2 / G#3 B3 E4',
    ],
    phr: [
      ['B4:1 E5:1 G#5:1.5 F#5:.5 | E5:2 C#5:1 E5:1 | A5:1.5 G#5:.5 E5:1 C#5:1 | B4:3 -:1',
        '-:1 G#5:.5 F#5:.5 E5:1 B4:1 | C#5:1.5 E5:.5 G#5:2 | F#5:1 E5:1 C#5:1 A5:1 | F#5:2 D#5:1 -:1'],
      ['E5:1 G#5:1 B5:1.5 A5:.5 | G#5:2 D#5:2 | E5:1 G#5:1 C#6:1.5 B5:.5 | A5:1 G#5:1 E5:2',
        '-:1 B5:1 G#5:1 E5:1 | D#5:1.5 F#5:.5 G#5:2 | C#5:1 E5:1 G#5:1 B5:1 | A5:2 G#5:2'],
      ['A5:1 G#5:1 F#5:1.5 E5:.5 | D#5:2 F#5:1 B5:1 | B5:1.5 A5:.5 F#5:1 D#5:1 | E5:3 -:1',
        'C#5:1 F#5:1 A5:2 | F#5:1 D#5:1 B4:2 | -:1 D#5:1 F#5:1 B5:1 | G#5:2 E5:1 -:1'],
      ['E5:1 C#5:1 E5:1 A5:1 | A5:2 F#5:1 C#5:1 | D#5:1 F#5:1 A5:1.5 G#5:.5 | E5:3 -:1',
        '-:1 C#6:1 A5:1 E5:1 | F#5:1.5 A5:.5 C#6:2 | B5:1 A5:1 F#5:1 D#5:1 | E5:2 -:2'],
    ],
    lead(tr, t, m, d, vel, alt) {
      if (alt) I.piano(tr.B.lead, t, m, d + 0.3, vel * 0.9, 0.15);
      else I.flute(tr.B.lead, t, m, d * 0.95, vel * 0.85, -0.1);
    },
    arr(tr, c, add) {
      const B = tr.B, ch = c.ch, s = this.unit;
      for (const [u, len, v] of halves(c, 4)) v.forEach((n, i) => add(u, (t) => I.strings(B.mid, t, n, len * s + 0.6, c.intro ? 0.3 : 0.2, spread(i, v.length), { att: 1.2, cut: 1200, rel: 1.8 }), 0));
      if (c.bi >= -1) { add(0, (t) => I.bass(B.dry, t, ch.bass, 1.8 * s, 0.42)); if (!c.intro) add(2, (t) => I.bass(B.dry, t, c.bis % 2 ? ch.bass + 7 : ch.bass, 1.6 * s, 0.3)); }
      // the guitar: fingerpicked eighths, thumb on the bass, fingers on the top strings
      const pat = c.bis % 2 ? [0, 3, 1, 4, 0, 3, 2, 4] : [0, 2, 1, 3, 0, 2, 1, 4];
      for (let k = 0; k < 8; k++) {
        const v = (k >= 4 && ch.v2) || ch.v, top = v.slice(-3), m = pat[k] === 0 ? ch.bass + 12 : top[(pat[k] - 1) % top.length] + (pat[k] === 4 ? 12 : 0);
        add(k * 0.5, (t) => I.pluck(B.mid, t, m, hv(k % 2 ? 0.17 : 0.23) * (c.intro ? 0.8 : 1), spread(pat[k], 5) * 0.7, { bright: 0.7, ring: 1.4 }));
      }
      // a flutter of wings, high up
      if (c.fl.arp && !c.intro && c.bis === 2) [[3, 0], [3.25, 1], [3.5, 2]].forEach(([u, j]) => add(u, (t) => I.kalimba(B.lead, t, ch.v[(ch.v.length - 1 - j + ch.v.length) % ch.v.length] + 24, hv(0.14), 0.35 - j * 0.3)));
    },
    amb: { wind: 0.03, windF: 380, q: 0.8, rustle: 0.025, rustleF: 3200, stream: 0, fall: 0, sea: 0, bee: 0, birds: 'birch' },
  },
  // ------------------------------------------------ Lavender Hills (lavender, l21_lavender.js): F major, 112 bpm, a light two-step. An old bicycle
  // through the lavender and sunflowers in the afternoon sun, then a hilltop fair: a wooden flute for the tune with a reedy answer, a
  // guitar bouncing on the off-beats like the wheels on the road, a bass on one and three, warm strings, a little bell now and then
  {
    name: 'Lavender Hills', lvl: 1.4, unit: 60 / 112, bu: 4, intro: 2, wet: 0.36, dly: [0.536, 0.24, 0.14],
    restP: 0.2, altP: 0.3, arpRest: 0.85, arpPlay: 0.45, percP: 0.4, tonic: 53,
    chords: [
      'F2 / A3 C4 F4', 'C2 / G3 C4 E4', 'D2 / A3 D4 F4', 'Bb1 / F3 Bb3 D4',
      'F2 / A3 C4 F4', 'G2 / G3 Bb3 D4', 'C2 / G3 Bb3 E4', 'F2 / A3 C4 F4 ; G3 C4 E4',
      'Bb1 / F3 Bb3 D4', 'F2 / A3 C4 F4', 'D2 / F#3 A3 D4', 'G2 / G3 Bb3 D4',
      'Bb1 / F3 Bb3 D4', 'C2 / G3 C4 E4', 'A1 / A3 C#4 E4 ; G3 Bb3 E4', 'F2 / A3 C4 F4',
    ],
    phr: [
      ['C5:1 F5:1 A5:1.5 G5:.5 | G5:2 E5:1 C5:1 | D5:1 F5:1 A5:1 D6:1 | Bb5:2 A5:1 -:1',
        '-:1 A5:.5 Bb5:.5 C6:1 A5:1 | G5:1.5 F5:.5 E5:2 | F5:1 A5:1 D6:1.5 C6:.5 | Bb5:3 -:1'],
      ['A5:1 C6:1 A5:1 F5:1 | Bb5:2 G5:1 D5:1 | E5:1 G5:1 C6:1.5 Bb5:.5 | A5:3 -:1',
        'F5:1 A5:.5 C6:.5 F6:1 C6:1 | D6:1.5 Bb5:.5 G5:2 | Bb5:1 G5:1 E5:1 C5:1 | F5:2 -:2'],
      ['D6:1 C6:1 Bb5:1 F5:1 | A5:2 F5:1 C5:1 | F#5:1 A5:1 D6:1.5 C6:.5 | Bb5:2 G5:1 -:1',
        'F5:1 Bb5:1 D6:1 Bb5:1 | C6:1.5 A5:.5 F5:2 | A5:1 F#5:1 D5:1 A5:1 | G5:3 -:1'],
      ['Bb5:1 D6:1 F6:1.5 D6:.5 | E6:2 C6:1 G5:1 | E5:1 G5:1 C#6:1 E6:1 | F6:3 -:1',
        'D6:1 Bb5:1 F5:1 Bb5:1 | C6:1 G5:.5 A5:.5 Bb5:1 E5:1 | G5:1.5 E5:.5 C#5:1 E5:1 | F5:3 -:1'],
    ],
    lead(tr, t, m, d, vel, alt) {
      if (alt) I.mellow(tr.B.lead, t, m - 12, d * 0.92, vel * 0.8, 0.14);
      else I.flute(tr.B.lead, t, m, d * 0.92, vel * 0.9, -0.1);
    },
    arr(tr, c, add) {
      const B = tr.B, ch = c.ch, s = this.unit, v = ch.v, n = v.length;
      for (const [u, len, vv] of halves(c, 4)) vv.forEach((m, i) => add(u, (t) => I.strings(B.mid, t, m, len * s + 0.5, c.intro ? 0.2 : 0.13, spread(i, vv.length), { att: 0.8, cut: 1150, rel: 1.4 }), 0));
      // the bass on one and three, walking up to the next chord at the end of the bar now and then
      if (c.bi >= -1) { add(0, (t) => I.bass(B.dry, t, ch.bass, 1.7 * s, 0.42, { att: 0.02, sus: 0.5, lp: 540 })); if (!c.intro) add(2, (t) => I.bass(B.dry, t, c.bis % 2 ? ch.bass + 7 : ch.bass, 1.5 * s, 0.34, { att: 0.02, sus: 0.45, lp: 540 })); }
      // the guitar on the off-beats, a bounce like the wheels on a country road
      const up = v.slice(n - 3);
      for (const u of [0.5, 1.5, 2.5, 3.5]) up.forEach((m, i) => add(u + i * 0.012, (t) => I.pluck(B.mid, t, m, hv(u === 1.5 || u === 3.5 ? 0.16 : 0.12) * (c.intro ? 0.8 : 1), spread(i, 3) * 0.5 + 0.1, { bright: 0.85, ring: 0.6 })));
      if (c.fl.arp && !c.intro) [[0, v[n - 1] + 12], [1, v[1] + 12], [2, v[n - 2] + 12], [3, v[0] + 12]].forEach(([u, m], k) => add(u, (t) => I.kalimba(B.lead, t, m + 12, hv(0.13), 0.3 - k * 0.15)));
      if (c.fl.perc && !c.intro) { for (const u of [1, 3]) add(u, (t) => I.shaker(B.dry, t, 0.12, -0.25)); if (c.bis === 3 && rnd() < 0.5) [0, 0.16].forEach((q, k) => add(3.5 + q, (t) => I.bell(B.lead, t, v[(k + 1) % n] + 24, 0.08, 0.35 - k * 0.5, 0), 0)); }
    },
    amb: { wind: 0.03, windF: 420, q: 0.8, rustle: 0.02, rustleF: 3200, stream: 0, fall: 0, sea: 0, bee: 0.02, birds: 'meadow' },
  },
  // ------------------------------------------------ The Clock Tower (clock, l23_clock.js): D minor into F, 72 bpm. A city square at blue
  // twilight and up inside the clock tower: a felt piano for the tune with a reed answering, a pizzicato tick-tock on every beat (high,
  // low, like the escapement), hushed strings, a music box turning over the top now and then, a soft bell at the end of a phrase
  {
    name: 'Clock Tower', lvl: 2.6, unit: 60 / 72, bu: 4, intro: 2, wet: 0.5, dly: [0.625, 0.3, 0.18],
    restP: 0.22, altP: 0.35, arpRest: 0.9, arpPlay: 0.45, percP: 0.5, tonic: 50,
    chords: [
      'D2 / A3 D4 F4', 'Bb1 / F3 Bb3 D4', 'F2 / A3 C4 F4', 'C2 / G3 C4 E4',
      'D2 / A3 D4 F4', 'G1 / G3 Bb3 D4', 'A1 / A3 C#4 E4', 'D2 / A3 D4 F4 ; A3 C#4 E4',
      'F2 / A3 C4 F4', 'C2 / G3 C4 E4', 'Bb1 / F3 Bb3 D4', 'F2 / A3 C4 F4',
      'G1 / G3 Bb3 D4', 'D2 / A3 D4 F4', 'E2 / G3 Bb3 E4 ; A3 C#4 E4', 'D2 / A3 D4 F4',
    ],
    phr: [
      ['A4:1 D5:1 F5:1.5 E5:.5 | D5:2 F5:1 Bb5:1 | A5:1.5 G5:.5 F5:1 C5:1 | E5:3 -:1',
        '-:1 F5:1 A5:1 D6:1 | C6:1.5 Bb5:.5 A5:2 | G5:1 Bb5:1 D6:1 G5:1 | C#5:2 E5:1 -:1'],
      ['F5:1 A5:1 D6:1.5 C6:.5 | Bb5:2 G5:1 D5:1 | E5:1 G5:1 C#6:1.5 Bb5:.5 | A5:3 -:1',
        'D6:1 C6:.5 Bb5:.5 A5:1 F5:1 | G5:1.5 Bb5:.5 D6:2 | C#6:1 E6:1 A5:1 G5:1 | F5:2 E5:1 -:1'],
      ['C6:1 A5:1 F5:1.5 G5:.5 | E5:2 G5:1 C6:1 | D6:1 Bb5:1 F5:1.5 D5:.5 | A5:3 -:1',
        '-:1 C6:1 F6:1 C6:1 | E6:1.5 D6:.5 C6:2 | Bb5:1 D6:1 F6:1 D6:1 | C6:2 A5:1 -:1'],
      ['Bb5:1 G5:1 D5:1 G5:1 | F5:2 A5:1 D6:1 | E6:1 D6:1 Bb5:1.5 G5:.5 | A5:3 -:1',
        'D5:1 F5:1 A5:1 D6:1 | C6:1.5 A5:.5 F5:2 | G5:1 E5:1 C#5:1 E5:1 | D5:3 -:1'],
    ],
    lead(tr, t, m, d, vel, alt) {
      if (alt) I.mellow(tr.B.lead, t, m - 12, d * 0.92, vel * 0.8, -0.14);
      else I.piano(tr.B.lead, t, m, d + 0.35, vel * 0.92, 0.12);
    },
    arr(tr, c, add) {
      const B = tr.B, ch = c.ch, s = this.unit, v = ch.v, n = v.length;
      for (const [u, len, vv] of halves(c, 4)) vv.forEach((m, i) => add(u, (t) => I.strings(B.mid, t, m, len * s + 0.6, c.intro ? 0.2 : 0.13, spread(i, vv.length), { att: 1.0, cut: 1100, rel: 1.6 }), 0));
      if (c.bi >= -1) { add(0, (t) => I.bass(B.dry, t, ch.bass, 1.8 * s, 0.4, { att: 0.02, sus: 0.5, lp: 520 })); if (!c.intro) add(2, (t) => I.bass(B.dry, t, c.bis % 2 ? ch.bass + 7 : ch.bass, 1.6 * s, 0.3, { att: 0.02, sus: 0.45, lp: 520 })); }
      // the escapement: a dry pizzicato tick on every beat, high then low
      const top = v[n - 1] + 12, low = v[n - 3] + 12;
      for (const u of [0, 1, 2, 3]) add(u, (t) => I.pluck(B.mid, t, u % 2 ? low : top, hv(u % 2 ? 0.1 : 0.12) * (c.intro ? 0.7 : 1), u % 2 ? -0.35 : 0.35, { bright: 0.95, ring: 0.18 }));
      if (c.fl.arp && !c.intro) [[0.5, v[n - 1] + 24], [1.5, v[1] + 24], [2.5, v[n - 2] + 24], [3.5, v[0] + 24]].forEach(([u, m], k) => add(u, (t) => I.kalimba(B.lead, t, m, hv(0.12), 0.3 - k * 0.15)));
      if (c.fl.perc && !c.intro && c.bis === 3) [0, 0.2].forEach((q, k) => add(3 + q, (t) => I.bell(B.lead, t, v[(k + 1) % n] + 12, 0.08, 0.2 - k * 0.4, 0), 0));
    },
    amb: { wind: 0.02, windF: 380, q: 0.8, rustle: 0.004, rustleF: 3000, stream: 0, fall: 0, sea: 0, bee: 0, birds: null },
  },
  // ------------------------------------------------ Above the Clouds (clouds, l22_clouds.js): D major (lydian colour), 66 bpm. A cable car up
  // through the cloud into the sunrise: a harp-like pluck rolling up the chord, a wooden flute for the tune with the felt piano answering,
  // a soft choir and high glass tones for the white and the cloud sea, a little kalimba like the bell on the ridge
  {
    name: 'Above the Clouds', lvl: 1.45, unit: 60 / 66, bu: 4, intro: 2, wet: 0.56, dly: [0.682, 0.34, 0.22],
    restP: 0.24, altP: 0.35, arpRest: 1, arpPlay: 0.8, percP: 0, tonic: 50,
    chords: [
      'D2 / A3 D4 F#4', 'G2 / B3 D4 G4', 'E2 / G#3 B3 D4', 'A1 / A3 C#4 E4',
      'D2 / F#3 A3 D4', 'B1 / F#3 B3 D4', 'G2 / B3 D4 F#4', 'A1 / A3 D4 E4 ; G3 C#4 E4',
      'B1 / D4 F#4 B4', 'G2 / D4 G4 B4', 'E2 / B3 E4 G#4', 'A1 / C#4 E4 A4',
      'G2 / B3 D4 F#4', 'D2 / A3 D4 F#4', 'E2 / G#3 B3 E4 ; A3 C#4 E4', 'D2 / A3 D4 F#4',
    ],
    phr: [
      ['A4:1 D5:1 F#5:1.5 E5:.5 | D5:2 B4:1 D5:1 | G#5:1.5 F#5:.5 E5:1 B4:1 | A4:3 -:1',
        '-:1 F#5:.5 E5:.5 D5:1 A4:1 | B4:1.5 D5:.5 F#5:2 | E5:1 D5:1 B4:1 G5:1 | E5:2 C#5:1 -:1'],
      ['D5:1 F#5:1 A5:1.5 G5:.5 | F#5:2 D5:2 | E5:1 G#5:1 B5:1.5 A5:.5 | A5:2 E5:2',
        '-:1 A5:1 F#5:1 D5:1 | D5:1.5 F#5:.5 B5:2 | B5:1 G5:1 D5:1 F#5:1 | E5:2 -:2'],
      ['F#5:1 B5:1 A5:1.5 F#5:.5 | G5:2 D5:1 B4:1 | G#5:1.5 E5:.5 B4:1 E5:1 | C#5:3 -:1',
        'B4:1 D5:1 F#5:2 | A5:1 F#5:1 D5:2 | -:1 G#5:1 B5:1 E5:1 | D5:2 A4:1 -:1'],
      ['A4:1 B4:1 D5:1 F#5:1 | A5:2 F#5:1 D5:1 | E5:1 G#5:1 B5:1.5 A5:.5 | F#5:3 -:1',
        '-:1 D6:1 A5:1 F#5:1 | G5:1.5 B5:.5 D6:2 | C#6:1 B5:1 G#5:1 E5:1 | D5:2 -:2'],
    ],
    lead(tr, t, m, d, vel, alt) {
      if (alt) I.piano(tr.B.lead, t, m, d + 0.3, vel * 0.9, 0.15);
      else I.flute(tr.B.lead, t, m, d * 0.95, vel * 0.85, -0.1);
    },
    arr(tr, c, add) {
      const B = tr.B, ch = c.ch, s = this.unit, v = ch.v, n = v.length;
      for (const [u, len, vv] of halves(c, 4)) vv.forEach((m, i) => add(u, (t) => I.strings(B.mid, t, m, len * s + 0.6, c.intro ? 0.24 : 0.16, spread(i, vv.length), { att: 1.4, cut: 1150, rel: 1.9 }), 0));
      if (c.bi >= -1) add(0, (t) => I.bass(B.dry, t, ch.bass, 3.4 * s, 0.36, { att: 0.1, sus: 0.7, rel: 0.7, lp: 380 }), 0);
      // the harp: up the chord in eighths, ringing
      if (c.fl.arp) { const pool = v.concat(v.map((x) => x + 12)); [0, 1, 2, 3, 4, 5, 4, 2].forEach((k, j) => add(j * 0.5, (t) => I.pluck(B.mid, t, pool[k % pool.length], hv(j % 2 ? 0.15 : 0.21) * (c.intro ? 0.85 : 1), spread(k, 6) * 0.8, { bright: 1.1, ring: 1.7 }))); }
      // the choir and the glass, softly, every other bar
      if (c.bis % 2 === 0 && !c.intro) { add(0, (t) => I.choir(B.mid, t, v[n - 1], 3.6 * s, 0.1, -0.2), 0); add(0, (t) => I.shimmer(B.lead, t, v[n - 2] + 24, 3.8 * s, 0.45, 0.25), 0); }
      if (c.fl.arp && !c.intro && c.bis === 3) [[3, 0], [3.5, 1]].forEach(([u, j]) => add(u, (t) => I.kalimba(B.lead, t, v[(n - 1 - j + n) % n] + 24, hv(0.13), 0.3 - j * 0.4)));
    },
    amb: { wind: 0.05, windF: 360, q: 0.8, rustle: 0.008, rustleF: 3000, stream: 0, fall: 0, sea: 0, bee: 0, birds: null },
  },
  // ------------------------------------------------ The Great Wall (l29_china.js): G major pentatonic, 70 bpm. Autumn hills, the Wall at sunset,
  // pandas in the bamboo: a bowed two-string fiddle sings the tune with slides into its notes, a zither ripples up the chord, soft strings
  // under it, a temple bell now and then
  {
    name: 'Great Wall', lvl: 1.5, unit: 60 / 70, bu: 4, intro: 2, wet: 0.5, dly: [0.643, 0.32, 0.2],
    restP: 0.25, altP: 0.4, arpRest: 0.7, arpPlay: 0.45, percP: 0.25, tonic: 55,
    chords: [
      'G2 / B3 D4 E4', 'E2 / B3 D4 G4', 'C3 / G3 C4 E4', 'D2 / A3 D4 E4',
      'G2 / B3 D4 G4', 'A2 / A3 C4 E4', 'C3 / G3 B3 E4', 'D2 / A3 D4 E4',
      'E2 / G3 B3 D4', 'C3 / G3 C4 E4', 'G2 / B3 D4 E4', 'D2 / A3 B3 D4',
      'C3 / G3 C4 E4', 'A2 / A3 D4 E4', 'D2 / A3 D4 E4 ; A3 B3 D4', 'G2 / B3 D4 G4',
    ],
    phr: [
      ['D5:1.5 E5:.5 G5:2 | E5:1 D5:.5 B4:.5 A4:2 | -:1 B4:.5 D5:.5 E5:1 D5:1 | B4:3 -:1',
        '-:2 G4:1 A4:1 | B4:2 D5:1 B4:1 | A4:1.5 G4:.5 E4:1 D4:1 | G4:3 -:1'],
      ['B4:2 A4:1 G4:1 | E4:1.5 D4:.5 E4:2 | -:1 G4:.5 A4:.5 B4:1 D5:1 | E5:3 -:1',
        'G5:1 E5:1 D5:2 | B4:1 D5:1 E5:2 | D5:1 B4:.5 A4:.5 G4:1 E4:1 | D4:2 -:2'],
      ['E5:1 G5:1 A5:2 | G5:1.5 E5:.5 D5:2 | B4:1 D5:1 E5:1 G5:1 | E5:3 -:1',
        '-:1 D5:1 E5:1 G5:1 | A5:2 G5:1 E5:1 | D5:1.5 E5:.5 D5:1 B4:1 | G4:3 -:1'],
      ['G4:1 A4:1 B4:2 | D5:1 B4:1 A4:2 | E4:1 G4:1 A4:1 B4:1 | A4:2 D4:2',
        '-:2 B4:1 A4:1 | G4:2 E4:1 D4:1 | E4:1.5 G4:.5 A4:1 B4:1 | G4:3 -:1'],
    ],
    lead(tr, t, m, d, vel, alt) {
      if (alt) {   // the zither: a grace note from a step below, then the note, bright and ringing
        if (d >= 1 && rnd() < 0.55) I.pluck(tr.B.lead, t - 0.08, m - 2, vel * 0.42, 0.15, { bright: 1.4, ring: 0.6 });
        I.pluck(tr.B.lead, t, m, vel * 1.0, 0.15, { bright: 1.35, ring: 1.8, pri: 1 });
      } else {   // the bowed fiddle: a nasal singing tone, a slow wide vibrato that grows into the note, softly filtered
        tone(tr.B.lead, t, mtof(m), d * 0.95, vel * 0.11, 0.1, { pri: 1, att: 0.12, sus: 0.85, dec: 0.5, rel: 0.16, lp0: 2300, vib: [5.2, 26, 0.35], breath: [0.25, 2.4],
          parts: [['sawtooth', 1, 0, 0.5], ['triangle', 1, 4, 0.5], ['sine', 2, 0, 0.1]] });
      }
    },
    arr(tr, c, add) {
      const B = tr.B, ch = c.ch, s = this.unit, v = ch.v, n = v.length;
      for (const [u, len, vv] of halves(c, 4)) vv.forEach((m, i) => add(u, (t) => I.strings(B.mid, t, m, len * s + 0.6, c.intro ? 0.23 : 0.16, spread(i, vv.length), { att: 1.3, cut: 1050, rel: 1.7 }), 0));
      if (c.bi >= -1) add(0, (t) => I.bass(B.dry, t, ch.bass, 3.6 * s, 0.34, { att: 0.15, sus: 0.7, rel: 0.6, lp: 380 }), 0);
      if (c.fl.arp) {   // the zither rippling up through the chord and back, in eighths
        const pool = v.concat(v.map((x) => x + 12)), pat = c.bis % 2 ? [0, 1, 2, 4, 5, 4, 2, 1] : [0, 2, 3, 5, 4, 3, 1, 2];
        pat.forEach((k, j) => add(j * 0.5, (t) => I.pluck(B.mid, t, pool[k % pool.length], hv(j % 4 ? 0.2 : 0.28), spread(k, 6) * 0.8, { bright: 1.2, ring: 1.4 })));
      } else if (!c.intro && rnd() < 0.5) add(2, (t) => I.pluck(B.mid, t, v[n - 1] + 12, hv(0.22), 0.3, { bright: 1.25, ring: 1.6 }));
      if (c.fl.perc && !c.intro) add(0, (t) => I.drum(B.dry, t, 0.16));
      if (c.bis === 0 && rnd() < 0.45) add(0, (t) => I.bell(B.lead, t, v[0] + 12, 0.14, -0.3, 0), 0);   // a temple bell, far off
    },
    amb: { wind: 0.035, windF: 420, q: 0.8, rustle: 0.018, rustleF: 3000, stream: 0, fall: 0, sea: 0, bee: 0, birds: 'birch' },
  },
  // ------------------------------------------------ Up the Mountain (rio, l28_rio.js): D major, 96 bpm, a gentle bossa. A little red train up
  // through the rainforest, the statue over the bay, then the glide down to the beach at sunset: a soft flute for the tune with a mellow
  // reed answering, a nylon guitar comping in the syncopated bossa pattern, a bass on one and the and of two, a shaker in eighths, a low
  // drum on the backbeat, now and then a bright little run on the kalimba like a bird
  {
    name: 'Up the Mountain', lvl: 1.45, unit: 60 / 96, bu: 4, intro: 2, wet: 0.42, dly: [0.625, 0.26, 0.16],
    restP: 0.22, altP: 0.32, arpRest: 0.8, arpPlay: 0.4, percP: 0.55, tonic: 50,
    chords: [
      'D2 / F#3 A3 C#4 E4', 'B1 / F#3 A3 D4', 'E2 / G#3 B3 D4', 'A1 / G3 C#4 E4',
      'D2 / F#3 A3 C#4', 'G2 / F#3 B3 D4', 'E2 / G3 B3 D4', 'A1 / G3 C#4 E4 ; F#3 A3 C#4',
      'G2 / F#3 B3 D4', 'F#2 / E3 A#3 C#4', 'B1 / F#3 A3 D4', 'E2 / G#3 B3 D4',
      'G2 / F#3 A3 D4', 'A1 / G3 C#4 E4', 'F#2 / E3 A#3 C#4 ; E3 G3 B3', 'D2 / F#3 A3 C#4',
    ],
    phr: [
      ['A5:1 F#5:.5 E5:.5 F#5:2 | D6:1 B5:.5 A5:.5 F#5:2 | -:.5 B5:.5 G#5:1 E5:1 D5:1 | C#5:3 -:1',
        '-:1 E5:.5 F#5:.5 A5:1 C#6:1 | B5:1.5 A5:.5 F#5:2 | G5:1 B5:1 D6:1.5 C#6:.5 | A5:3 -:1'],
      ['F#5:1.5 A5:.5 C#6:2 | B5:1 F#5:1 D5:2 | -:.5 E5:.5 G5:1 B5:1 D6:1 | C#6:2 A5:1 -:1',
        'D6:1 C#6:.5 B5:.5 A5:2 | F#5:1 A5:1 B5:2 | G5:1.5 E5:.5 B4:1 D5:1 | E5:3 -:1'],
      ['B5:1 A5:1 F#5:1.5 E5:.5 | F#5:2 D5:2 | -:.5 C#5:.5 E5:1 G#5:1 B5:1 | A5:3 -:1',
        'A5:.5 B5:.5 D6:1 C#6:1 A5:1 | B5:1.5 G5:.5 E5:2 | C#5:1 E5:1 A5:1 C#6:1 | A#5:3 -:1'],
      ['D6:1 B5:1 A5:1.5 F#5:.5 | E5:2 C#5:1 A4:1 | -:.5 D5:.5 F#5:1 A5:1 C#6:1 | B5:3 -:1',
        'A5:1 F#5:.5 G5:.5 A5:1 D6:1 | C#6:1.5 B5:.5 A5:2 | E5:1 G5:1 A#5:1 C#6:1 | D6:3 -:1'],
    ],
    lead(tr, t, m, d, vel, alt) {
      if (alt) I.mellow(tr.B.lead, t, m - 12, d * 0.9, vel * 0.78, 0.12);
      else I.flute(tr.B.lead, t, m, d * 0.9, vel * 0.85, -0.12);
    },
    arr(tr, c, add) {
      const B = tr.B, ch = c.ch, s = this.unit, v = ch.v, n = v.length;
      for (const [u, len, vv] of halves(c, 4)) vv.forEach((m, i) => add(u, (t) => I.strings(B.mid, t, m, len * s + 0.5, c.intro ? 0.17 : 0.1, spread(i, vv.length), { att: 0.9, cut: 1100, rel: 1.4 }), 0));
      // the bass: one, the and of two, three (the bossa's lope)
      if (c.bi >= -1) { add(0, (t) => I.bass(B.dry, t, ch.bass, 1.4 * s, 0.4, { att: 0.02, sus: 0.5, lp: 520 })); if (!c.intro) { add(1.5, (t) => I.bass(B.dry, t, ch.bass + 7, 0.45 * s, 0.3, { att: 0.02, sus: 0.4, lp: 520 })); add(2, (t) => I.bass(B.dry, t, ch.bass + 7, 1.6 * s, 0.34, { att: 0.02, sus: 0.45, lp: 520 })); } }
      // the nylon guitar in the bossa pattern (1, 2&, 3&, 4&... syncopated), the chord's upper notes
      const up = v.slice(Math.max(0, n - 3));
      for (const u of [0, 1.5, 2.5, 3.0, 3.5]) up.forEach((m, i) => add(u + i * 0.014, (t) => I.pluck(B.mid, t, m, hv(u === 0 ? 0.15 : 0.11) * (c.intro ? 0.8 : 1), spread(i, 3) * 0.5 - 0.1, { bright: 0.75, ring: 0.55 })));
      if (c.fl.perc && !c.intro) { for (let k = 0; k < 8; k++) add(k * 0.5, (t) => I.shaker(B.dry, t, k % 2 ? 0.07 : 0.1, 0.3)); for (const u of [1, 3]) add(u, (t) => I.drum(B.dry, t, 0.1)); }
      if (c.fl.arp && !c.intro && c.bis % 2 === 1) [[3, 0], [3.25, 1], [3.5, 2]].forEach(([u, j]) => add(u, (t) => I.kalimba(B.lead, t, v[(n - 1 - j + n) % n] + 24, hv(0.12), 0.35 - j * 0.3)));
    },
    amb: { wind: 0.03, windF: 420, q: 0.8, rustle: 0.02, rustleF: 3000, stream: 0, fall: 0, sea: 0, bee: 0, birds: 'meadow' },
  },
  // ------------------------------------------------ Inca Trail (machu, l27_machu.js): A minor, 92 bpm, a slow huayno lilt. A donkey up the old stone
  // trail at dawn behind a guide with a pan flute: the flute (breathy, a little vibrato) carries the tune and a soft reedy answer comes back,
  // a charango strums the off-beats, a bass and a muffled bombo on one and the and of two, warm strings under it all
  {
    name: 'Inca Trail', lvl: 1.45, unit: 60 / 92, bu: 4, intro: 2, wet: 0.48, dly: [0.652, 0.32, 0.2],
    restP: 0.24, altP: 0.3, arpRest: 0.8, arpPlay: 0.4, percP: 0.5, tonic: 57,
    chords: [
      'A1 / A3 C4 E4', 'C2 / G3 C4 E4', 'G1 / G3 B3 D4', 'A1 / A3 C4 E4',
      'F2 / F3 A3 C4', 'C2 / G3 C4 E4', 'E2 / G#3 B3 E4', 'A1 / A3 C4 E4 ; G3 B3 D4',
      'D2 / F3 A3 D4', 'A1 / A3 C4 E4', 'G1 / G3 B3 D4', 'C2 / G3 C4 E4',
      'F2 / F3 A3 C4', 'G1 / G3 B3 D4', 'E2 / G#3 B3 D4', 'A1 / A3 C4 E4',
    ],
    phr: [
      ['E5:1 A5:.5 G5:.5 E5:2 | D5:1 E5:.5 G5:.5 A5:2 | C6:1 B5:.5 A5:.5 G5:1 E5:1 | A5:3 -:1',
        '-:1 A5:.5 C6:.5 D6:1 C6:1 | B5:1.5 A5:.5 G5:2 | E5:1 G5:1 A5:1.5 G5:.5 | E5:3 -:1'],
      ['A5:1.5 G5:.5 E5:1 D5:1 | C5:2 E5:1 G5:1 | A5:1 C6:1 B5:1 G5:1 | A5:3 -:1',
        'E5:.5 G5:.5 A5:1 C6:1 A5:1 | G5:1.5 E5:.5 D5:2 | E5:1 D5:1 C5:1 B4:1 | A4:3 -:1'],
      ['C6:1 B5:.5 A5:.5 G5:2 | A5:1 G5:1 E5:2 | -:.5 D5:.5 E5:1 G5:1 B5:1 | A5:3 -:1',
        'E6:1 D6:.5 C6:.5 A5:2 | B5:1 G5:1 E5:2 | D5:1 E5:1 G5:1.5 B5:.5 | A5:3 -:1'],
      ['A5:1 E5:1 A5:1 C6:1 | B5:2 G5:1 E5:1 | F5:1 A5:1 C6:1.5 B5:.5 | A5:3 -:1',
        '-:1 C6:1 B5:1 A5:1 | G5:1.5 A5:.5 B5:2 | G#5:1 B5:1 E6:1 D6:1 | C6:2 A5:2'],
    ],
    lead(tr, t, m, d, vel, alt) {
      if (alt) I.mellow(tr.B.lead, t, m - 12, d * 0.9, vel * 0.72, 0.14);
      else I.flute(tr.B.lead, t, m, d * 0.92, vel * 0.9, -0.1);
    },
    arr(tr, c, add) {
      const B = tr.B, ch = c.ch, s = this.unit, v = ch.v, n = v.length;
      for (const [u, len, vv] of halves(c, 4)) vv.forEach((m, i) => add(u, (t) => I.strings(B.mid, t, m, len * s + 0.6, c.intro ? 0.18 : 0.11, spread(i, vv.length), { att: 1.0, cut: 1100, rel: 1.6 }), 0));
      // the bass and the bombo: one, the and of two (the huayno's limp), three
      if (c.bi >= -1) { add(0, (t) => I.bass(B.dry, t, ch.bass, 1.2 * s, 0.4, { att: 0.02, sus: 0.5, lp: 480 })); if (!c.intro) { add(1.5, (t) => I.bass(B.dry, t, ch.bass + 7, 0.45 * s, 0.28, { att: 0.02, sus: 0.4, lp: 480 })); add(2, (t) => I.bass(B.dry, t, ch.bass, 1.5 * s, 0.32, { att: 0.02, sus: 0.45, lp: 480 })); } }
      if (c.fl.perc && !c.intro) for (const u of [0, 1.5, 2]) add(u, (t) => I.drum(B.dry, t, u === 0 ? 0.13 : 0.09));
      // the charango: quick bright strums on the off-beats, the chord's upper notes
      const up = v.slice(Math.max(0, n - 3));
      for (const u of [0.5, 1, 1.5, 2.5, 3, 3.5]) up.forEach((m, i) => add(u + i * 0.012, (t) => I.pluck(B.mid, t, m + 12, hv(u % 1 ? 0.07 : 0.1) * (c.intro ? 0.7 : 1), spread(i, 3) * 0.6 + 0.1, { bright: 0.9, ring: 0.35 })));
      // (round 15, owner: no bell-like ring while the donkey walks: the kalimba answer is gone)
    },
    amb: { wind: 0.035, windF: 400, q: 0.8, rustle: 0.02, rustleF: 3000, stream: 0, fall: 0, sea: 0, bee: 0, birds: 'birch' },
  },
  // ------------------------------------------------ Agra Dawn (l25_india.js): a morning raga's colours (D with a flat second and sixth, a sharp
  // seventh), 72 bpm. A drone of D and A under everything like a tanpura, a bamboo flute singing the tune, a bright plucked string answering
  // and rippling up the chord, a soft hand drum, a far temple bell now and then
  {
    name: 'Agra Dawn', lvl: 1.5, unit: 60 / 72, bu: 4, intro: 2, wet: 0.5, dly: [0.625, 0.3, 0.18],
    restP: 0.25, altP: 0.35, arpRest: 0.75, arpPlay: 0.45, percP: 0.4, tonic: 50,
    chords: [
      'D2 / A3 D4 F#4', 'D2 / A3 D4 F#4', 'Eb2 / G3 Bb3 Eb4', 'D2 / F#3 A3 D4',
      'G1 / G3 Bb3 D4', 'D2 / A3 C#4 F#4', 'Eb2 / G3 Bb3 D4', 'D2 / F#3 A3 D4',
      'Bb1 / F3 Bb3 D4', 'G1 / G3 Bb3 Eb4', 'D2 / A3 D4 F#4', 'A1 / A3 C#4 E4',
      'G1 / Bb3 D4 G4', 'Eb2 / G3 Bb3 Eb4', 'D2 / F#3 A3 C#4 ; F#3 A3 D4', 'D2 / A3 D4 F#4',
    ],
    phr: [
      ['A4:1.5 Bb4:.5 A4:2 | -:1 F#4:1 G4:.5 A4:.5 Bb4:1 | A4:2 G4:1 F#4:1 | Eb4:1 F#4:1 D4:2',
        '-:2 D5:1 C#5:1 | D5:2 A4:1 Bb4:1 | G4:1.5 F#4:.5 Eb4:2 | D4:3 -:1'],
      ['Bb4:1 A4:1 G4:2 | F#4:1.5 G4:.5 A4:2 | -:1 D5:1 C#5:1 Bb4:1 | A4:3 -:1',
        'F#4:2 G4:1 A4:1 | Bb4:2 A4:1 G4:1 | F#4:1 Eb4:1 D4:2 | -:4'],
      ['D5:2 Eb5:1 D5:1 | C#5:1.5 Bb4:.5 A4:2 | Bb4:1 A4:1 G4:1 F#4:1 | A4:3 -:1',
        '-:1 A4:1 Bb4:1 C#5:1 | D5:2 C#5:1 Bb4:1 | A4:1.5 G4:.5 F#4:1 Eb4:1 | D4:3 -:1'],
      ['G4:1 Bb4:1 A4:2 | F#4:1 G4:1 Eb4:2 | D4:1 F#4:1 A4:1 Bb4:1 | A4:2 -:2',
        'A4:2 Bb4:1 A4:1 | G4:2 F#4:1 Eb4:1 | F#4:1.5 G4:.5 A4:1 C#5:1 | D5:3 -:1'],
    ],
    lead(tr, t, m, d, vel, alt) {
      if (alt) {   // the plucked string: a slide up from a step below into the note, bright and ringing
        if (d >= 1 && rnd() < 0.5) I.pluck(tr.B.lead, t - 0.07, m - 1, vel * 0.4, 0.15, { bright: 1.35, ring: 0.6 });
        I.pluck(tr.B.lead, t, m, vel * 0.95, 0.15, { bright: 1.3, ring: 1.9, pri: 1 });
      } else I.flute(tr.B.lead, t, m, d * 0.95, vel * 0.78, 0.1);
    },
    arr(tr, c, add) {
      const B = tr.B, ch = c.ch, s = this.unit, v = ch.v, n = v.length;
      // the drone: the tonic and its fifth, held under every chord
      add(0, (t) => I.strings(B.mid, t, 38, 4 * s + 0.9, 0.5, -0.1, { att: 1.5, cut: 300, det: 4, rel: 2.2 }), 0);
      add(0, (t) => I.strings(B.mid, t, 45, 4 * s + 0.9, 0.28, 0.15, { att: 1.8, cut: 420, det: 3, rel: 2.2 }), 0);
      for (const [u, len, vv] of halves(c, 4)) vv.forEach((m, i) => add(u, (t) => I.strings(B.mid, t, m, len * s + 0.5, c.intro ? 0.2 : 0.13, spread(i, vv.length), { att: 1.5, cut: 1000, rel: 1.8 }), 0));
      if (c.fl.arp && !c.intro) {   // the string rippling up the chord, in eighths
        const pool = v.concat(v.map((x) => x + 12)), pat = c.bis % 2 ? [0, 1, 2, 3, 4, 3, 2, 1] : [0, 2, 1, 3, 2, 4, 3, 5];
        pat.forEach((k, j) => add(j * 0.5, (t) => I.pluck(B.mid, t, pool[k % pool.length], hv(j % 4 ? 0.17 : 0.24), spread(k, 6) * 0.7, { bright: 1.2, ring: 1.5 })));
      }
      if (c.fl.perc && !c.intro) { add(0, (t) => I.drum(B.dry, t, 0.2)); add(1.5, (t) => I.drum(B.dry, t, 0.1, true)); add(2.5, (t) => I.drum(B.dry, t, 0.12, true)); add(3, (t) => I.drum(B.dry, t, 0.14)); }
      if (c.bis === 0 && rnd() < 0.45) add(1, (t) => I.bell(B.lead, t, v[0] + 24, 0.13, -0.3, 0), 0);   // a temple bell, far off
    },
    amb: { wind: 0.025, windF: 420, q: 0.8, rustle: 0.012, rustleF: 3200, stream: 0, fall: 0, sea: 0, bee: 0, birds: 'birch' },
  },
  // ------------------------------------------------ Nile Felucca (l26_egypt.js): E with a flat second and a raised third (the Hijaz colour),
  // quarter = 66. A felucca on the Nile at dawn, the desert, the pyramid by lantern: an oud leading with little slides and turns, a ney
  // answering, a held drone of E and B, a soft darbuka (doum on one, taks after), a far frame-drum on the turn of each phrase
  {
    name: 'Nile Felucca', lvl: 1.5, unit: 60 / 66, bu: 4, intro: 2, wet: 0.52, dly: [0.682, 0.34, 0.22],
    restP: 0.25, altP: 0.4, arpRest: 0.7, arpPlay: 0.45, percP: 0.45, tonic: 52,
    chords: [
      'E2 / B3 E4 G#4', 'E2 / B3 E4 G#4', 'F2 / A3 C4 F4', 'E2 / G#3 B3 E4',
      'D2 / A3 D4 F4', 'E2 / B3 E4 G#4', 'A1 / A3 C4 E4', 'E2 / G#3 B3 D4',
      'D2 / F3 A3 D4', 'F2 / A3 C4 F4', 'G2 / B3 D4 G4', 'F2 / A3 C4 F4 ; G#3 B3 E4',
      'A1 / C4 E4 A4', 'D2 / A3 D4 F4', 'F2 / A3 C4 F4 ; G#3 B3 D4', 'E2 / B3 E4 G#4',
    ],
    phr: [
      ['B4:1.5 C5:.5 B4:1 G#4:1 | A4:2 G#4:1 F4:1 | E4:1 F4:.5 G#4:.5 A4:1 B4:1 | G#4:3 -:1',
        '-:1 E4:.5 F4:.5 G#4:1 B4:1 | C5:2 B4:1 A4:1 | G#4:1.5 F4:.5 E4:2 | E4:3 -:1'],
      ['E5:2 D5:1 C5:1 | B4:1.5 C5:.5 A4:2 | G#4:1 A4:1 B4:1 C5:1 | B4:3 -:1',
        'C5:1 B4:1 A4:1.5 G#4:.5 | F4:2 G#4:1 A4:1 | G#4:1 F4:.5 E4:.5 F4:1 G#4:1 | E4:2 -:2'],
      ['G#4:1 A4:1 B4:2 | C5:1 B4:1 A4:2 | G#4:1.5 F4:.5 E4:1 F4:1 | G#4:2 E4:2',
        '-:1 B4:1 C5:1 D5:1 | E5:2 D5:1 C5:1 | B4:1 A4:1 G#4:1 A4:1 | B4:3 -:1'],
      ['E4:1 F4:1 G#4:1 A4:1 | B4:1.5 C5:.5 B4:2 | A4:1 G#4:.5 A4:.5 F4:1 E4:1 | F4:3 -:1',
        '-:2 G#4:1 A4:1 | B4:2 A4:1 G#4:1 | F4:1.5 G#4:.5 F4:1 E4:1 | E4:3 -:1'],
    ],
    lead(tr, t, m, d, vel, alt) {
      if (alt) I.flute(tr.B.lead, t, m, d * 0.95, vel * 0.72, -0.12);   // the ney, breathy, answering
      else {   // the oud: a little turn into the longer notes, then the plucked note itself, warm and short
        if (d >= 1.5 && rnd() < 0.4) { I.pluck(tr.B.lead, t - 0.12, m + 1, vel * 0.35, 0.1, { bright: 0.9, ring: 0.4 }); I.pluck(tr.B.lead, t - 0.06, m - 1, vel * 0.35, 0.1, { bright: 0.9, ring: 0.4 }); }
        I.pluck(tr.B.lead, t, m, vel * 0.95, 0.1, { bright: 0.95, ring: 1.3, pri: 1 });
        if (d >= 2 && rnd() < 0.5) I.pluck(tr.B.lead, t + d * 0.5 * this.unit, m, vel * 0.45, 0.1, { bright: 0.85, ring: 0.9 });   // the tremolo pick of a held note
      }
    },
    arr(tr, c, add) {
      const B = tr.B, ch = c.ch, s = this.unit, v = ch.v;
      add(0, (t) => I.strings(B.mid, t, 40, 4 * s + 0.9, 0.46, -0.1, { att: 1.6, cut: 320, det: 4, rel: 2.2 }), 0);
      add(0, (t) => I.strings(B.mid, t, 47, 4 * s + 0.9, 0.24, 0.15, { att: 1.9, cut: 440, det: 3, rel: 2.2 }), 0);
      for (const [u, len, vv] of halves(c, 4)) vv.forEach((m, i) => add(u, (t) => I.strings(B.mid, t, m, len * s + 0.5, c.intro ? 0.18 : 0.11, spread(i, vv.length), { att: 1.6, cut: 950, rel: 1.8 }), 0));
      if (c.fl.arp && !c.intro) {   // the qanun rippling down and up the chord
        const pool = v.concat(v.map((x) => x + 12)), pat = c.bis % 2 ? [5, 4, 3, 2, 1, 2, 3, 4] : [0, 2, 4, 3, 1, 3, 5, 4];
        pat.forEach((k, j) => add(j * 0.5, (t) => I.pluck(B.mid, t, pool[k % pool.length], hv(j % 4 ? 0.15 : 0.22), spread(k, 6) * 0.7, { bright: 1.25, ring: 1.6 })));
      }
      if (c.fl.perc && !c.intro) { add(0, (t) => I.drum(B.dry, t, 0.22)); add(1.5, (t) => I.drum(B.dry, t, 0.1, true)); add(2, (t) => I.drum(B.dry, t, 0.16)); add(3, (t) => I.drum(B.dry, t, 0.1, true)); add(3.5, (t) => I.drum(B.dry, t, 0.08, true)); }
      if (c.bis === 3 && rnd() < 0.5) add(3, (t) => I.drum(B.dry, t, 0.14), 0);   // the frame drum at the turn of the phrase
    },
    amb: { wind: 0.03, windF: 380, q: 0.8, rustle: 0.012, rustleF: 3000, stream: 0.03, fall: 0, sea: 0, bee: 0, birds: 'birch' },
  },
  // ------------------------------------------------ Long Grass (l30_safari.js): G major with a pentatonic heart, quarter = 80. The savanna in the
  // late gold and the watering hole at sunset: a kalimba leading in bright little notes, a marimba answering and rippling up the chord,
  // warm hummed strings under it, a soft shaker and a hand drum, and a low held drone of G
  {
    name: 'Long Grass', lvl: 1.5, unit: 60 / 80, bu: 4, intro: 2, wet: 0.48, dly: [0.563, 0.28, 0.17],
    restP: 0.22, altP: 0.35, arpRest: 0.7, arpPlay: 0.5, percP: 0.5, tonic: 43,
    chords: [
      'G2 / B3 D4 G4', 'G2 / B3 D4 G4', 'C3 / C4 E4 G4', 'G2 / B3 D4 G4',
      'E2 / B3 E4 G4', 'C3 / C4 E4 A4', 'D2 / A3 D4 F#4', 'G2 / B3 D4 G4',
      'C3 / E4 G4 C5', 'G2 / D4 G4 B4', 'E2 / E4 G4 B4', 'D2 / D4 F#4 A4',
      'C3 / C4 E4 G4', 'G2 / B3 D4 G4', 'D2 / A3 D4 F#4 ; C4 D4 F#4', 'G2 / B3 D4 G4',
    ],
    phr: [
      ['D5:1 B4:1 G4:1 A4:1 | B4:2 D5:1 B4:1 | A4:1.5 G4:.5 E4:1 G4:1 | D4:3 -:1',
        '-:1 G4:1 A4:1 B4:1 | D5:2 E5:1 D5:1 | B4:1 A4:1 G4:1 A4:1 | G4:3 -:1'],
      ['E5:1.5 D5:.5 B4:2 | A4:1 B4:1 D5:2 | E5:1 G5:1 E5:1 D5:1 | B4:3 -:1',
        'G4:1 A4:1 B4:1 D5:1 | E5:2 D5:1 B4:1 | A4:1.5 B4:.5 A4:1 G4:1 | E4:3 -:1'],
      ['B4:1 D5:1 E5:2 | D5:1 B4:1 A4:2 | G4:1 A4:1 B4:1 D5:1 | A4:3 -:1',
        '-:2 D5:1 E5:1 | G5:2 E5:1 D5:1 | B4:1 D5:.5 B4:.5 A4:1 G4:1 | G4:3 -:1'],
      ['G4:1.5 A4:.5 B4:2 | D5:1 E5:1 D5:2 | B4:1 A4:1 G4:1 E4:1 | D4:2 -:2',
        'D5:2 B4:1 D5:1 | E5:1.5 D5:.5 B4:2 | A4:1 G4:1 A4:1 B4:1 | G4:3 -:1'],
    ],
    lead(tr, t, m, d, vel, alt) {
      if (alt) I.pluck(tr.B.lead, t, m - 12, vel * 0.8, -0.15, { bright: 0.85, ring: 1.1, pri: 1 });   // the marimba, rounder, an octave down
      else {   // the kalimba: a bright little tine, ringing; a grace note above now and then
        if (d >= 1 && rnd() < 0.3) I.pluck(tr.B.lead, t - 0.06, m + 2, vel * 0.3, 0.12, { bright: 1.5, ring: 0.5 });
        I.pluck(tr.B.lead, t, m, vel * 0.9, 0.12, { bright: 1.55, ring: 1.4, pri: 1 });
      }
    },
    arr(tr, c, add) {
      const B = tr.B, ch = c.ch, s = this.unit, v = ch.v;
      add(0, (t) => I.strings(B.mid, t, 31, 4 * s + 0.9, 0.42, -0.1, { att: 1.6, cut: 300, det: 4, rel: 2.2 }), 0);
      for (const [u, len, vv] of halves(c, 4)) vv.forEach((m, i) => add(u, (t) => I.strings(B.mid, t, m, len * s + 0.5, c.intro ? 0.19 : 0.12, spread(i, vv.length), { att: 1.4, cut: 900, rel: 1.8 }), 0));
      if (c.fl.arp && !c.intro) {   // the marimba rippling up and down the chord in eighths
        const pool = v.concat(v.map((x) => x + 12)), pat = c.bis % 2 ? [0, 2, 1, 3, 2, 4, 3, 5] : [5, 3, 4, 2, 3, 1, 2, 0];
        pat.forEach((k, j) => add(j * 0.5, (t) => I.pluck(B.mid, t, pool[k % pool.length], hv(j % 4 ? 0.14 : 0.2), spread(k, 6) * 0.7, { bright: 0.9, ring: 1.0 })));
      }
      if (c.fl.perc && !c.intro) {   // the hand drum and a shaker on the offbeats
        add(0, (t) => I.drum(B.dry, t, 0.2)); add(1.5, (t) => I.drum(B.dry, t, 0.1, true)); add(2, (t) => I.drum(B.dry, t, 0.14)); add(3.5, (t) => I.drum(B.dry, t, 0.09, true));
        for (const u of [0.5, 1, 2.5, 3]) add(u, (t) => I.drum(B.dry, t, 0.05, true));
      }
    },
    amb: { wind: 0.03, windF: 400, q: 0.8, rustle: 0.014, rustleF: 3000, stream: 0, fall: 0, sea: 0, bee: 0, birds: 'birch' },
  },
  // ------------------------------------------------ Lantern Night (l32_lanterns.js): F major pentatonic (F G A C D), quarter = 62. A long-tail boat
  // through a floating market at dusk and the night the sky fills with lanterns: a hammered dulcimer rippling softly, a breathy bamboo flute
  // for the tune, warm low strings, a temple bell far off now and then
  {
    name: 'Lantern Night', lvl: 1.45, unit: 60 / 62, bu: 4, intro: 2, wet: 0.56, dly: [0.726, 0.34, 0.22],
    restP: 0.3, altP: 0.3, arpRest: 1, arpPlay: 0.65, percP: 0.15, tonic: 53,
    chords: [
      'F2 / C3 F3 A3 C4', 'D2 / A2 D3 F3 A3', 'A#1 / F3 A#3 C4 D4', 'C2 / G3 C4 D4',
      'F2 / C3 F3 A3 C4', 'A1 / E3 A3 C4', 'D2 / F3 A3 C4 D4', 'G1 / G3 C4 D4 ; F3 A3 C4',
      'A#1 / F3 A#3 D4', 'F2 / A3 C4 F4', 'D2 / A3 C4 D4', 'C2 / G3 C4 E4',
      'A#1 / D3 F3 A#3 C4', 'G1 / D3 G3 C4', 'C2 / G3 C4 D4 ; E3 G3 C4', 'F2 / C3 F3 A3 C4',
    ],
    phr: [
      ['C5:1.5 D5:.5 C5:1 A4:1 | G4:2 F4:1 G4:1 | A4:1 C5:1 D5:1.5 C5:.5 | A4:3 -:1',
        '-:1 F4:.5 G4:.5 A4:1 C5:1 | D5:2 C5:1 A4:1 | G4:1.5 F4:.5 D4:1 F4:1 | G4:3 -:1'],
      ['D5:2 F5:1 D5:1 | C5:1.5 A4:.5 G4:2 | F4:1 G4:1 A4:1 C5:1 | D5:3 -:1',
        'F5:1 D5:1 C5:1.5 A4:.5 | G4:2 A4:1 C5:1 | D5:1 C5:.5 A4:.5 G4:1 F4:1 | G4:2 -:2'],
      ['A4:1 G4:1 F4:2 | D4:1 F4:1 G4:2 | A4:1.5 C5:.5 D5:1 F5:1 | D5:2 C5:2',
        '-:1 C5:1 D5:1 F5:1 | G5:2 F5:1 D5:1 | C5:1 A4:1 G4:1 A4:1 | C5:3 -:1'],
      ['F4:1 G4:1 A4:1 C5:1 | D5:1.5 C5:.5 A4:2 | G4:1 A4:.5 G4:.5 F4:1 D4:1 | F4:3 -:1',
        '-:2 A4:1 C5:1 | D5:2 C5:1 A4:1 | G4:1.5 A4:.5 C5:1 G4:1 | F4:3 -:1'],
    ],
    lead(tr, t, m, d, vel, alt) {
      if (alt) {   // the dulcimer: a soft double strike, ringing
        if (d >= 1 && rnd() < 0.35) I.pluck(tr.B.lead, t - 0.06, m, vel * 0.35, 0.15, { bright: 1.2, ring: 0.6 });
        I.pluck(tr.B.lead, t, m, vel * 0.95, 0.15, { bright: 1.25, ring: 1.9, pri: 1 });
      } else I.flute(tr.B.lead, t, m, d * 0.95, vel * 0.8, -0.1);   // the bamboo flute, breathy
    },
    arr(tr, c, add) {
      const B = tr.B, ch = c.ch, s = this.unit, v = ch.v, n = v.length;
      for (const [u, len, vv] of halves(c, 4)) vv.forEach((m, i) => add(u, (t) => I.strings(B.mid, t, m, len * s + 0.7, c.intro ? 0.24 : 0.16, spread(i, vv.length), { att: 1.6, cut: 950, rel: 2.0 }), 0));
      if (c.bi >= -1) add(0, (t) => I.bass(B.dry, t, ch.bass, 3.6 * s, 0.34, { att: 0.15, sus: 0.7, rel: 0.8, lp: 340 }), 0);
      if (c.fl.arp) {   // the dulcimer rippling up and down the chord, like light on water
        const pool = v.concat(v.map((x) => x + 12)), pat = c.bis % 2 ? [0, 2, 4, 6, 5, 3, 4, 2] : [0, 1, 3, 5, 6, 4, 3, 1];
        pat.forEach((k, j) => add(j * 0.5, (t) => I.pluck(B.mid, t, pool[k % pool.length], hv(j % 2 ? 0.14 : 0.2) * (c.intro ? 0.85 : 1), spread(k, 7) * 0.8, { bright: 1.1, ring: 1.5 })));
      }
      if (c.fl.perc && !c.intro) add(0, (t) => I.drum(B.dry, t, 0.14));
      if (c.bis === 0 && rnd() < 0.5) add(2, (t) => I.bell(B.lead, t, v[2 % n] + 24, 0.12, 0.25, 0), 0);   // a temple bell, far off
    },
    amb: { wind: 0.02, windF: 380, q: 0.8, rustle: 0.012, rustleF: 3000, stream: 0.03, fall: 0, sea: 0, bee: 0, birds: 'birch' },
  },
  // ================================================ (X1 music) the Christmas Side Adventure. Five songs, all original except the
  // public-domain carol phrases named below; they play only where a chapter (or the side adventure's title) asks for them by name.
  // ------------------------------------------------ Folded Page (the side adventure's title and menu): D major waltz, 84 bpm. A music box
  // turning over a harp waltz, soft strings, a warm 'ooh' choir from bar 9, sleigh bells far off. Its tune is the adventure's own
  // motif (F#-A-B, it comes home at the end of chapter IV); the last line is "We Wish You a Merry Christmas" (traditional)
  {
    name: 'Folded Page', lvl: 1.1, unit: 60 / 84, bu: 3, intro: 2, wet: 0.5, dly: [0.536, 0.3, 0.2],
    restP: 0.12, altP: 0.3, arpRest: 1, arpPlay: 0.45, percP: 0.55, tonic: 50,
    chords: [
      'D2 / A3 D4 F#4', 'B1 / B3 D4 F#4', 'G2 / B3 D4 G4', 'A2 / A3 C#4 E4',
      'D2 / A3 D4 F#4', 'F#2 / A3 C#4 F#4', 'G2 / B3 D4 G4', 'A2 / G3 C#4 E4',
      'B1 / B3 D4 F#4', 'G2 / B3 D4 G4', 'F#2 / A3 D4 F#4', 'E2 / G#3 D4 E4 ; G3 C#4 E4',
      'D2 / A3 D4 F#4', 'B1 / B3 D4 F#4 ; G3 B3 D4', 'E2 / G#3 B3 D4 ; A3 C#4 E4', 'D2 / A3 D4 F#4',
    ],
    phr: [
      ['F#5:2 A5:1 | B5:1.5 A5:.5 F#5:1 | G5:1 B5:1 D6:1 | C#6:2 -:1',
        'D5:1 F#5:1 A5:1 | B5:2 F#5:1 | G5:1.5 A5:.5 B5:1 | E5:3'],
      ['F#5:2 A5:1 | C#6:1.5 B5:.5 A5:1 | B5:1 D6:1 B5:1 | A5:2 -:1',
        'A5:1 F#5:1 D5:1 | C#5:2 F#5:1 | B4:1 D5:1 G5:1 | E5:2 -:1'],
      ['D6:2 B5:1 | B5:1.5 A5:.5 G5:1 | A5:1 F#5:1 D5:1 | E5:1.5 G5:1.5',
        '-:1 F#5:1 B5:1 | D6:2 B5:1 | A5:1.5 F#5:.5 D5:1 | E5:1 G#5:.5 B5:.5 A5:1'],
      // "We wish you a merry Christmas and a happy new year" (traditional English carol)
      ['F#5:1 F#5:.5 G5:.5 F#5:.5 E5:.5 | D5:1 B4:1 A4:.5 A4:.5 | B4:1 E5:1 C#5:1 | D5:3',
        'A5:1.5 F#5:.5 D5:1 | D6:1.5 B5:1.5 | B5:1 G#5:.5 B5:.5 A5:1 | D6:3'],
    ],
    lead(tr, t, m, d, vel, alt) {
      if (alt) I.celesta(tr.B.lead, t, m - 12, vel * 0.9, -0.15, 1);
      else XI.musicbox(tr.B.lead, t, m, vel, 0.12, 1);
    },
    arr(tr, c, add) {
      const B = tr.B, ch = c.ch, s = this.unit, v = ch.v, n = v.length;
      for (const [u, len, vv] of halves(c, 3)) vv.forEach((m, i) => add(u, (t) => I.strings(B.mid, t, m, len * s + 0.6, c.intro ? 0.2 : 0.14, spread(i, vv.length), { att: 1.1, cut: 1000, rel: 1.8 }), 0));
      if (c.bi >= -1) add(0, (t) => I.bass(B.dry, t, ch.bass, 2.6 * s, 0.36, { att: 0.04, sus: 0.5, rel: 0.5, lp: 420 }), 0);
      if (c.fl.arp) {   // the harp rippling up (down on odd bars) through the chord
        for (let j = 0; j < 6; j++) {
          const vv = xch(c, j * 0.5, 3), pool = vv.concat(vv.map((x) => x + 12)), k = c.bis % 2 ? pool.length - 1 - j : j;
          add(j * 0.5, (t) => I.pluck(B.mid, t, pool[k % pool.length] + 12, hv(j ? 0.13 : 0.17) * (c.intro ? 0.85 : 1), spread(k % pool.length, pool.length) * 0.8, { bright: 0.9, ring: 1.4 }));
        }
      } else if (!c.intro) {   // the harp's waltz: two soft chords after the bass
        for (const [u, k] of [[1, 0.13], [2, 0.1]]) xch(c, u, 3).slice(-3).forEach((m, i) => add(u + i * 0.03, (t) => I.pluck(B.mid, t, m + 12, hv(k), spread(i, 3) * 0.6 - 0.1, { bright: 0.8, ring: 1.3 })));
      }
      if (c.slot >= 2 && !c.intro) xch(c, 0, 3).slice(-2).forEach((m, i) => add(0, (t) => XI.ooh(B.mid, t, m, 3 * s + 0.4, 0.2, i ? 0.3 : -0.3), 0));
      if (c.fl.perc && !c.intro) [[0, 0.45], [1, 0.22], [2, 0.22]].forEach(([u, g]) => add(u, (t) => XI.sleigh(B.mid, t, g, 0.4, 0.5)));
      if (c.slot === 3 && c.bis === 3 && !c.intro) [0, 1, 2].forEach((k) => add(1 + k * 0.33, (t) => XI.glock(B.lead, t, v[k % n] + 24, 0.14, 0.3 - k * 0.2), 0));
    },
    amb: { wind: 0.02, windF: 380, q: 0.8, rustle: 0.004, rustleF: 3600, stream: 0, fall: 0, sea: 0, bee: 0, birds: null },
  },
  // ------------------------------------------------ Reindeer Road (l33_xreindeer.js, chapter I): D Dorian, 80 bpm. Lapland: the caravan on
  // the frozen lake under the low pink sun, then the aurora. Open fifths in the low strings, a kantele (bright plucked zither) for the
  // tune, woodblock clip-clop for the reindeer's walk, sleigh bells far off; the 'ooh' choir and a shimmer come in for the aurora (bars
  // 9-16). Bars 9-12 are the opening of "God Rest Ye Merry Gentlemen" (traditional), in the Dorian mode
  {
    name: 'Reindeer Road', lvl: 1.5, unit: 60 / 80, bu: 4, intro: 2, wet: 0.55, dly: [0.5625, 0.32, 0.2],
    restP: 0.2, altP: 0.35, arpRest: 1, arpPlay: 0.55, percP: 0.6, tonic: 50,
    chords: [
      'D2 / D3 A3 E4', 'D2 / D3 A3 D4', 'C2 / C3 G3 D4', 'D2 / D3 A3 E4',
      'G2 / D3 G3 B3 D4', 'A2 / E3 A3 E4', 'C2 / C3 G3 E4', 'D2 / D3 A3 D4 ; C3 G3 D4',
      'F2 / F3 C4 G4', 'C2 / C3 G3 E4', 'G2 / D3 G3 B3', 'D2 / D3 A3 F4',
      'F2 / F3 C4 A4', 'C2 / C3 G3 E4', 'A1 / E3 A3 D4 ; E3 A3 C#4', 'D2 / D3 A3 D4',
    ],
    phr: [
      ['A4:1.5 D5:.5 E5:2 | F5:1 E5:1 D5:1 A4:1 | G4:1.5 A4:.5 C5:1 E5:1 | D5:3 -:1',
        'D5:1 E5:1 A5:2 | G5:1 F5:.5 E5:.5 D5:2 | C5:1 D5:1 E5:1 G5:1 | A5:3 -:1'],
      ['B4:1 D5:1 G5:1.5 F5:.5 | E5:2 A4:2 | C5:1.5 D5:.5 E5:1 G5:1 | D5:2 -:2',
        '-:1 G4:1 B4:1 D5:1 | E5:1.5 D5:.5 B4:1 A4:1 | G4:1 E4:1 G4:1 C5:1 | A4:3 -:1'],
      // "God rest ye merry gentlemen, let nothing you dismay" (traditional English carol), opening phrase
      ['A4:1 A4:1 E5:1 E5:1 | D5:1 C5:1 B4:1 A4:1 | G4:1 A4:1 B4:1 C5:1 | D5:2 A4:2',
        'A4:1 C5:1 F5:1.5 E5:.5 | E5:2 G5:2 | D5:1 B4:1 G4:1 B4:1 | A4:3 -:1'],
      ['C5:1 A4:1 F5:2 | E5:1.5 D5:.5 C5:2 | D5:1 E5:1 C#5:2 | D5:3 -:1',
        'F5:2 A5:1 G5:1 | E5:2 C5:1 E5:1 | D5:1.5 E5:.5 C#5:1 E5:1 | D5:4'],
    ],
    lead(tr, t, m, d, vel, alt) {
      if (alt) {   // the answer on harp and a far celesta
        I.pluck(tr.B.lead, t, m - 12, vel * 0.7, -0.2, { bright: 0.85, ring: 1.6, pri: 1 });
        I.celesta(tr.B.lead, t, m + 12, vel * 0.4, 0.25, 1);
      } else {   // the kantele: bright, ringing, a faint octave below
        I.pluck(tr.B.lead, t, m, vel * 0.95, 0.1, { bright: 1.35, ring: 1.8, pri: 1 });
        I.pluck(tr.B.lead, t + 0.012, m - 12, vel * 0.25, -0.1, { bright: 0.9, ring: 1.2 });
      }
    },
    arr(tr, c, add) {
      const B = tr.B, ch = c.ch, s = this.unit, v = ch.v, n = v.length;
      // open fifths in the low strings, under everything
      [[ch.bass + 12, 0.3, -0.15, 420], [ch.bass + 19, 0.22, 0.15, 520]].forEach(([m, g, p, cut]) => add(0, (t) => I.strings(B.mid, t, m, 4 * s + 0.9, g, p, { att: 1.6, cut, det: 4, rel: 2.4 }), 0));
      for (const [u, len, vv] of halves(c, 4)) vv.forEach((m, i) => add(u, (t) => I.strings(B.mid, t, m, len * s + 0.7, c.intro ? 0.18 : 0.11, spread(i, vv.length), { att: 1.4, cut: 900, rel: 2 }), 0));
      if (c.bi >= -1) add(0, (t) => I.bass(B.dry, t, ch.bass, 3.5 * s, 0.3, { att: 0.1, sus: 0.6, rel: 0.8, lp: 360 }), 0);
      if (c.fl.arp) {   // the kantele rippling up and down the open chord
        const pat = c.bis % 2 ? [0, 2, 1, 3, 2, 4, 3, 5] : [5, 3, 4, 2, 3, 1, 2, 0];
        pat.forEach((k, j) => { const vv = xch(c, j * 0.5, 4), pool = vv.concat(vv.map((x) => x + 12)); add(j * 0.5, (t) => I.pluck(B.mid, t, pool[k % pool.length] + 12, hv(j % 4 ? 0.12 : 0.17) * (c.intro ? 0.85 : 1), spread(k, 6) * 0.7, { bright: 1.2, ring: 1.6 })); });
      } else if (!c.intro) v.forEach((m, i) => add(i * 0.06, (t) => I.pluck(B.mid, t, m + 12, hv(0.11), spread(i, n) * 0.6, { bright: 1.1, ring: 1.6 })));   // one slow strum
      if (!c.intro) {   // the reindeer walking: clip-clop on every beat, a little knee-click now and then
        for (let b = 0; b < 4; b++) {
          add(b, (t) => XI.block(B.dry, t, hv(0.4), -0.25, true));
          add(b + 0.42, (t) => XI.block(B.dry, t, hv(0.3), -0.15, false));
        }
        if (rnd() < 0.4) add(2.75, (t) => XI.block(B.dry, t, 0.1, -0.2, true));
      }
      if (!c.intro && (c.bis % 2 === 0 || c.fl.perc)) [[0, 0.4], [2, 0.26]].forEach(([u, g]) => add(u, (t) => XI.sleigh(B.mid, t, g, 0.6, 0.7)));   // bells far off down the caravan
      if (c.bis === 0 && rnd() < 0.5) add(2, (t) => I.bell(B.lead, t, ch.bass + 36, 0.1, -0.4, 0), 0);
      if (c.slot >= 2 && !c.intro) {   // the aurora: a warm 'ooh' choir and a high shimmer
        xch(c, 0, 4).slice(-2).forEach((m, i) => add(0, (t) => XI.ooh(B.mid, t, m, 4 * s + 0.5, 0.18, i ? 0.35 : -0.35), 0));
        if (c.slot === 3 && c.bis % 2 === 0) add(0, (t) => I.shimmer(B.mid, t, v[n - 1] + 24, 8 * s, 0.55, 0.2), 0);
      }
    },
    amb: { wind: 0.05, windF: 360, q: 0.9, rustle: 0.004, rustleF: 3600, stream: 0, fall: 0, sea: 0, bee: 0, birds: null },
  },
  // ------------------------------------------------ Toy Workshop (l34_xworkshop.js, chapter II): G major march, 116 bpm. Elves at work: a
  // glockenspiel tune over an oom-pah of bass and pizzicato, little hammers tinking on the off-beats, a toy snare, a woodblock tick-tock,
  // sleigh bells. Bars 5-8 are "Deck the Halls" (traditional Welsh), bars 9-12 "Jingle Bells" (Pierpont, 1857), both public domain
  {
    name: 'Toy Workshop', lvl: 1.0, unit: 60 / 116, bu: 4, intro: 2, wet: 0.34, dly: [0.388, 0.22, 0.12],
    restP: 0.12, altP: 0.4, arpRest: 0.8, arpPlay: 0.45, percP: 0.8, tonic: 55,
    chords: [
      'G2 / B3 D4 G4', 'D2 / A3 C4 F#4', 'G2 / B3 D4 G4', 'A2 / A3 C#4 E4 ; A3 C4 F#4',
      'G2 / B3 D4 G4', 'E2 / B3 E4 G4', 'C2 / A3 C4 E4 ; B3 D4 G4', 'D2 / A3 C4 F#4 ; B3 D4 G4',
      'G2 / B3 D4 G4', 'E2 / B3 E4 G4', 'D2 / B3 D4 G4 ; A3 C4 F#4', 'G2 / B3 D4 G4',
      'C2 / C4 E4 G4', 'G2 / B3 D4 G4', 'D2 / A3 D4 F#4 ; A3 C4 F#4', 'G2 / B3 D4 G4',
    ],
    phr: [
      ['D5:.5 G5:.5 B5:.5 G5:.5 D5:.5 G5:.5 B5:1 | C6:.5 B5:.5 A5:.5 F#5:.5 D5:1 -:1 | B4:.5 D5:.5 G5:.5 B5:.5 D6:1 B5:1 | C#6:1 E6:1 D6:1 -:1',
        'G5:1 G5:.5 A5:.5 B5:1 G5:1 | A5:1 F#5:.5 E5:.5 D5:2 | G5:.5 F#5:.5 G5:.5 A5:.5 B5:1 D6:1 | E6:1.5 C#6:.5 D6:1 -:1'],
      // "Deck the halls with boughs of holly, fa la la la la, la la la la" (traditional Welsh)
      ['D6:1.5 C6:.5 B5:1 A5:1 | G5:1 A5:1 B5:1 G5:1 | A5:.5 B5:.5 C6:.5 A5:.5 B5:1.5 A5:.5 | G5:1 F#5:1 G5:2',
        'B5:1 G5:.5 B5:.5 D6:1 B5:1 | G5:.5 A5:.5 B5:.5 G5:.5 D5:2 | E5:.5 F#5:.5 G5:.5 A5:.5 B5:1 G5:1 | A5:1 C6:1 B5:2'],
      // "Jingle bells, jingle bells, jingle all the way" (James Lord Pierpont, 1857)
      ['B5:1 B5:1 B5:2 | B5:1 B5:1 B5:2 | B5:1 D6:1 G5:1.5 A5:.5 | B5:4',
        'D6:.5 B5:.5 G5:.5 B5:.5 D6:1 G6:1 | E6:.5 D6:.5 B5:.5 G5:.5 E5:2 | D5:.5 G5:.5 B5:.5 D6:.5 C6:1 A5:1 | G5:2 -:2'],
      ['E6:1 C6:.5 E6:.5 G6:1 E6:1 | D6:.5 C6:.5 B5:.5 A5:.5 G5:2 | F#5:.5 G5:.5 A5:.5 B5:.5 C6:1 A5:1 | G5:2 D5:.5 G5:.5 -:1',
        // "Oh what fun it is to ride in a one-horse open sleigh" (Jingle Bells)
        'C6:1 C6:1 C6:1.5 C6:.5 | C6:1 B5:1 B5:1 B5:.5 B5:.5 | B5:1 A5:1 A5:1 B5:1 | A5:2 D6:2'],
    ],
    lead(tr, t, m, d, vel, alt) {
      if (alt) {   // the answer on a toy piano: pizzicato and celesta
        I.pluck(tr.B.lead, t, m - 12, vel * 0.85, -0.2, { bright: 1.0, ring: 0.45, pri: 1 });
        I.celesta(tr.B.lead, t, m, vel * 0.6, 0.15, 1);
      } else XI.glock(tr.B.lead, t, m, vel, 0.12, 1);
    },
    arr(tr, c, add) {
      const B = tr.B, ch = c.ch, s = this.unit, v = ch.v, n = v.length;
      for (const [u, len, vv] of halves(c, 4)) vv.forEach((m, i) => add(u, (t) => I.strings(B.mid, t, m, len * s + 0.4, c.intro ? 0.12 : 0.07, spread(i, vv.length), { att: 0.5, cut: 1200, rel: 1 }), 0));
      // oom-pah: bass on 1 and 3 (root, then fifth), pizzicato chords on 2 and 4
      if (c.bi >= -1) [[0, ch.bass], [2, ch.bass + 7]].forEach(([u, m]) => add(u, (t) => I.bass(B.dry, t, m, 0.5 * s, 0.4, { att: 0.01, sus: 0.3, rel: 0.08, lp: 600 })));
      for (const u of [1, 3]) xch(c, u, 4).slice(-3).forEach((m, i) => add(u + i * 0.012, (t) => I.pluck(B.mid, t, m, hv(0.13), spread(i, 3) * 0.6, { bright: 0.9, ring: 0.35 })));
      if (!c.intro) [0.5, 1.5, 2.5, 3.5].forEach((u, k) => { const vv = xch(c, u, 4); add(u, (t) => XI.tink(B.mid, t, vv[vv.length - 1 - (k % 2)] + 24, hv(0.5), k % 2 ? 0.35 : -0.35)); });   // little hammers
      if (c.fl.perc && !c.intro) {
        for (const u of [1, 3]) add(u, (t) => XI.snare(B.dry, t, 0.5, 0.15));
        if (c.bis === 3) [3.25, 3.5, 3.75].forEach((u, k) => add(u, (t) => XI.snare(B.dry, t, 0.25 + k * 0.1, 0.15)));
      }
      if (c.fl.arp || c.intro) {   // the workshop clock: tick-tock, and a celesta ripple on odd bars
        for (let u = 0; u < 4; u++) add(u, (t) => XI.block(B.dry, t, 0.22, -0.35, u % 2 === 0));
        if (c.bis % 2 && !c.intro) [3, 3.25, 3.5, 3.75].forEach((u, k) => add(u, (t) => I.celesta(B.lead, t, v[k % n] + 24, hv(0.4), 0.3 - k * 0.15)));
      }
      if (!c.intro && (c.slot === 2 || (c.pass > 0 && c.fl.perc))) for (let u = 0; u < 4; u++) add(u, (t) => XI.sleigh(B.mid, t, u === 0 ? 0.5 : 0.34, 0.3, 0.2));
    },
    amb: { wind: 0.01, windF: 380, q: 0.8, rustle: 0, rustleF: 3600, stream: 0, fall: 0, sea: 0, bee: 0, birds: null },
  },
  // ------------------------------------------------ Night Flight (l35_xsleigh.js, chapter III): E-flat major waltz, 92 bpm. Santa's sleigh
  // across the full moon: a harp in running eighths, driving sleigh bells, the strings singing the tune with a celesta above. It builds
  // through every 16 bars (bars 9-16 add the 'ooh' choir and timpani, bars 13-16 hand the tune to the horns, ending on the B-major and
  // D-flat-major lift into E-flat), and fuller again on later passes. audio.setXmasLift(1) holds it at its biggest (the moon shot)
  {
    name: 'Night Flight', lvl: 1.45, unit: 60 / 92, bu: 3, intro: 2, wet: 0.55, dly: [0.489, 0.3, 0.2],
    restP: 0.08, altP: 0.3, arpRest: 1, arpPlay: 1, percP: 1, tonic: 51,
    chords: [
      'Eb2 / G3 Bb3 Eb4', 'C2 / G3 C4 Eb4', 'Ab1 / Ab3 C4 Eb4', 'Bb1 / F3 Bb3 D4',
      'Eb2 / G3 Bb3 Eb4', 'G1 / G3 B3 D4', 'C2 / G3 C4 Eb4', 'Ab1 / Ab3 C4 F4 ; Bb3 D4 F4',
      'Ab1 / Ab3 C4 Eb4', 'Bb1 / Bb3 D4 F4', 'G1 / G3 Bb3 D4', 'C2 / G3 C4 E4',
      'F2 / F3 Ab3 C4', 'Ab1 / Ab3 C4 Eb4 ; Bb3 D4 F4', 'B1 / B3 D#4 F#4 ; C#4 F4 G#4', 'Eb2 / G3 Bb3 Eb4',
    ],
    phr: [
      ['Bb4:2 Eb5:1 | G5:2 F5:1 | Eb5:1.5 C5:.5 Ab4:1 | Bb4:3',
        'G4:1 Bb4:1 Eb5:1 | Eb5:1.5 D5:.5 C5:1 | C5:1 Eb5:1 Ab5:1 | F5:3'],
      ['Bb4:2 Eb5:1 | D5:2 B4:1 | C5:1 Eb5:1 G5:1 | F5:1.5 D5:1.5',
        'Eb5:1 G5:1 Bb5:1 | B5:2 G5:1 | G5:1.5 F5:.5 Eb5:1 | C5:1.5 D5:1.5'],
      ['C5:2 Eb5:1 | D5:1.5 F5:.5 Bb5:1 | Bb5:2 D5:1 | E5:1 G5:1 C6:1',
        'Eb5:1 Ab5:1 C6:1 | Bb5:2 F5:1 | G5:1 D5:1 Bb4:1 | C5:1 E5:1 G5:1'],
      ['C6:2 Ab5:1 | Eb6:1.5 D6:1.5 | Eb6:1.5 F6:1.5 | Eb6:3',
        'Ab5:1 C6:1 F6:1 | Eb6:1.5 D6:1.5 | D#6:1 F#6:.5 D#6:.5 F6:1 | G6:1 Eb6:2'],
    ],
    lead(tr, t, m, d, vel, alt) {
      const sl = xslot(tr), big = sl === 3 || (sl === 2 && tr.bar >= 16) || (st.xlift || 0) > 0.5;
      if (alt && !big) I.flute(tr.B.lead, t, m, d * 0.95, vel * 0.8, -0.1);
      else XI.violin(tr.B.lead, t, m, d * 0.98, vel * (big ? 1 : 0.85), -0.05);
      if (big) XI.horn(tr.B.lead, t, m - 12, d * 0.98, vel * 0.9, 0.15, { pri: 1 });
      else I.celesta(tr.B.lead, t, m + 12 <= 96 ? m + 12 : m, vel * 0.45, 0.25, 1);
    },
    arr(tr, c, add) {
      const B = tr.B, ch = c.ch, s = this.unit, v = ch.v, n = v.length;
      const k = Math.max(st.xlift || 0, c.intro ? 0 : Math.min(1, (c.slot + (c.pass > 0 ? 1 : 0)) / 3));   // how far the flight has built
      for (const [u, len, vv] of halves(c, 3)) vv.forEach((m, i) => add(u, (t) => I.strings(B.mid, t, m, len * s + 0.5, (c.intro ? 0.18 : 0.12) + 0.06 * k, spread(i, vv.length), { att: 1.0, cut: 1000 + 500 * k, rel: 1.6 }), 0));
      if (c.bi >= -1) add(0, (t) => I.bass(B.dry, t, ch.bass, 2.8 * s, 0.36 + 0.1 * k, { att: 0.05, sus: 0.6, rel: 0.6, lp: 420 }), 0);
      for (let j = 0; j < 6; j++) {   // the harp running up the chord in eighths, every bar
        const vv = xch(c, j * 0.5, 3), pool = vv.concat(vv.map((x) => x + 12));
        add(j * 0.5, (t) => I.pluck(B.mid, t, pool[j % pool.length] + 12, hv(j ? 0.12 : 0.16) * (c.intro ? 0.85 : 1), spread(j, 6) * 0.8, { bright: 1.0, ring: 1.3 }));
      }
      if (!c.intro) {   // sleigh bells driving on the beat, and on the off-beats once it has built
        for (let u = 0; u < 3; u++) add(u, (t) => XI.sleigh(B.mid, t, (u ? 0.3 : 0.48) * (0.6 + 0.4 * k), 0.3, 0.25));
        if (k > 0.5) for (const u of [0.5, 1.5, 2.5]) add(u, (t) => XI.sleigh(B.mid, t, 0.18, -0.3, 0.3));
      }
      if (k >= 0.5) {   // the 'ooh' choir and a timpani stroke
        xch(c, 0, 3).slice(-2).forEach((m, i) => add(0, (t) => XI.ooh(B.mid, t, m + 12, 3 * s + 0.4, 0.14 + 0.08 * k, i ? 0.35 : -0.35), 0));
        if (c.bis === 0) add(0, (t) => I.drum(B.dry, t, 0.3));
      }
      if (k >= 0.9) {   // horns swelling under the tune, and a timpani roll into the turn
        if (c.bis % 2 === 0) xch(c, 0, 3).slice(0, 2).forEach((m, i) => add(0, (t) => XI.horn(B.mid, t, m, 6 * s, 0.4, i ? 0.25 : -0.25, { att: 0.9, rel: 0.6 }), 0));
        if (c.slot === 3 && c.bis === 3) [0, 0.5, 1, 1.5, 2, 2.5].forEach((u, q) => add(u, (t) => I.drum(B.dry, t, 0.12 + q * 0.04)));
      }
      if (!c.intro && rnd() < 0.22) [0, 0.25, 0.5, 0.75].forEach((q, j) => add(2 + q, (t) => XI.glock(B.lead, t, v[(n - 1 - j + 4 * n) % n] + 24, 0.1 - j * 0.015, 0.4 - j * 0.25)));   // a shooting star
    },
    amb: { wind: 0.07, windF: 520, q: 0.8, rustle: 0, rustleF: 3600, stream: 0, fall: 0, sea: 0, bee: 0, birds: null },
  },
  // ------------------------------------------------ Around the World (l36_xworld.js, chapter IV): D major, 100 bpm. Delivering all night:
  // each 4-bar slot has a stop's colour. 1-4 the sky (glockenspiel tune, driving sleigh bells, harp); 5-8 the snowy European town (music
  // box, church bell, pizzicato); 9-12 Tokyo in the snow (a koto in the 'yo' pentatonic, soft drum, shimmer); 13-16 California at dawn
  // (nylon guitar and ukulele strum, shaker), whose last bars bring back the title's motif and come home to D.
  // audio.setXmasStop(0..3) holds one colour for a whole stop (0 sky, 1 Europe, 2 Tokyo, 3 California); -1 goes back to cycling
  {
    name: 'Around the World', lvl: 1.1, unit: 60 / 100, bu: 4, intro: 2, wet: 0.42, dly: [0.45, 0.26, 0.15],
    restP: 0.12, altP: 0.3, arpRest: 1, arpPlay: 0.7, percP: 0.8, tonic: 50,
    chords: [
      'D2 / A3 D4 F#4', 'A2 / A3 C#4 E4', 'B1 / B3 D4 F#4', 'G2 / B3 D4 G4 ; A3 C#4 E4',
      'D2 / A3 D4 F#4', 'G2 / B3 D4 G4', 'E2 / G#3 B3 D4', 'A2 / A3 C#4 E4 ; G3 C#4 E4',
      'B1 / B3 D4 F#4', 'G2 / B3 D4 G4', 'E2 / B3 E4 G4', 'A2 / A3 D4 E4',
      'G2 / B3 D4 G4', 'D2 / A3 D4 F#4', 'E2 / G3 B3 D4 ; G3 C#4 E4', 'D2 / A3 D4 F#4',
    ],
    phr: [
      ['A4:.5 D5:.5 F#5:.5 A5:.5 A5:1 F#5:1 | E5:.5 C#5:.5 E5:.5 A5:.5 A5:2 | B5:1 A5:.5 F#5:.5 D5:1 F#5:1 | G5:1 B5:1 A5:1 C#6:1',
        'D6:1.5 A5:.5 F#5:1 A5:1 | C#6:1.5 A5:.5 E5:2 | D5:.5 F#5:.5 B5:1 A5:1 F#5:1 | G5:2 E5:2'],
      ['F#5:1 A5:1 D6:1 A5:1 | B5:1.5 A5:.5 G5:2 | G#5:1 B5:1 E6:1 D6:1 | C#6:2 -:1 A5:1',
        'A5:2 F#5:1 D5:1 | D5:1 G5:1 B5:2 | B5:1 G#5:1 E5:1 G#5:1 | A5:2 G5:2'],
      ['B5:1.5 A5:.5 G5:1 E5:1 | D5:1 E5:1 G5:2 | A5:1 G5:.5 E5:.5 D5:1 B4:1 | E5:3 -:1',
        'D6:1 B5:1 A5:1.5 G5:.5 | B5:2 D6:1 E6:1 | D6:1 B5:.5 A5:.5 G5:1 E5:1 | A5:3 -:1'],
      ['B5:1.5 A5:.5 G5:1 D5:1 | F#5:2 A5:1 B5:1 | B5:1.5 A5:.5 G5:1 E5:1 | D5:4',
        'D6:2 B5:1 G5:1 | A5:1.5 F#5:.5 D5:2 | E5:1 G5:1 C#6:1 E6:1 | D6:4'],
    ],
    lead(tr, t, m, d, vel, alt) {
      const B = tr.B, col = xcol(xslot(tr));
      if (col === 0) { XI.glock(B.lead, t, m, vel * 0.95, 0.1, 1); if (alt) I.pluck(B.lead, t, m - 12, vel * 0.6, -0.2, { bright: 0.9, ring: 1.3, pri: 1 }); }
      else if (col === 1) { if (alt) I.celesta(B.lead, t, m - 12, vel * 0.9, -0.15, 1); else XI.musicbox(B.lead, t, m, vel, 0.1, 1); }
      else if (col === 2) XI.koto(B.lead, t, m - 12, vel, 0.1, d >= 1 ? 1 : 0);
      else {   // California: a nylon guitar, the ukulele doubling the answer; the last bar home on the music box
        I.pluck(B.lead, t, m - 12, vel * 0.95, 0.1, { bright: 0.75, ring: 1.4, pri: 1 });
        if (alt) I.pluck(B.lead, t + 0.01, m, vel * 0.4, -0.15, { bright: 1.4, ring: 0.5 });
        if (((tr.bar % 16) + 16) % 16 === 15) XI.musicbox(B.lead, t, m + 12, vel * 0.7, 0.2, 1);
      }
    },
    arr(tr, c, add) {
      const B = tr.B, ch = c.ch, s = this.unit, v = ch.v, n = v.length, col = c.intro ? 0 : xcol(c.slot);
      for (const [u, len, vv] of halves(c, 4)) vv.forEach((m, i) => add(u, (t) => I.strings(B.mid, t, m, len * s + 0.5, c.intro ? 0.16 : 0.1, spread(i, vv.length), { att: 0.9, cut: 1100, rel: 1.4 }), 0));
      if (c.bi >= -1) [[0, ch.bass], [2, ch.bass + 7]].forEach(([u, m]) => add(u, (t) => I.bass(B.dry, t, m, 1.6 * s, 0.38, { att: 0.02, sus: 0.5, rel: 0.15, lp: 520 })));
      if (c.intro) {   // a music box winding up
        if (c.bi === -1) [0, 1, 2, 3].forEach((u) => add(u, (t) => XI.musicbox(B.lead, t, v[u % n] + 24, 0.4, 0.2 - u * 0.1)));
        return;
      }
      if (col === 0) {   // the sky: sleigh bells in eighths, the harp running up
        for (let j = 0; j < 8; j++) add(j * 0.5, (t) => XI.sleigh(B.mid, t, j % 2 ? 0.22 : 0.4, 0.25, 0.15));
        if (c.fl.arp) for (let j = 0; j < 8; j++) { const vv = xch(c, j * 0.5, 4), pool = vv.concat(vv.map((x) => x + 12)); add(j * 0.5, (t) => I.pluck(B.mid, t, pool[j % pool.length] + 12, hv(j % 4 ? 0.11 : 0.15), spread(j % pool.length, pool.length) * 0.8, { bright: 1.0, ring: 1.2 })); }
      } else if (col === 1) {   // the snowy town: a church bell, pizzicato, bells far off, a celesta ripple
        if (c.bis % 2 === 0) add(0, (t) => I.bell(B.lead, t, ch.bass + 24, 0.2, -0.3, 0), 0);
        for (const u of [1, 3]) xch(c, u, 4).slice(-3).forEach((m, i) => add(u + i * 0.012, (t) => I.pluck(B.mid, t, m, hv(0.12), spread(i, 3) * 0.6, { bright: 0.9, ring: 0.4 })));
        for (const u of [0, 2]) add(u, (t) => XI.sleigh(B.mid, t, 0.3, 0.45, 0.6));
        if (c.fl.arp) [2, 2.25, 2.5, 2.75].forEach((u, k) => add(u, (t) => I.celesta(B.lead, t, xch(c, u, 4)[k % n] + 24, hv(0.35), 0.3 - k * 0.15)));
      } else if (col === 2) {   // Tokyo: the koto rippling the chord (a slide on the first note), a soft drum, a shimmer
        const pat = c.bis % 2 ? [0, 1, 2, 3, 2, 1, 2, 3] : [3, 2, 1, 2, 0, 1, 2, 1];
        pat.forEach((k, j) => { const vv = xch(c, j * 0.5, 4); add(j * 0.5, (t) => XI.koto(B.mid, t, vv[k % vv.length] + 12, hv(j % 4 ? 0.22 : 0.3), spread(k, 4) * 0.7, j === 0 ? 1 : 0)); });
        add(0, (t) => I.drum(B.dry, t, 0.26)); add(2.5, (t) => I.drum(B.dry, t, 0.1, true)); add(3, (t) => I.drum(B.dry, t, 0.14));
        if (c.bis === 0) add(0, (t) => I.shimmer(B.mid, t, v[n - 1] + 12, 16 * s, 0.5, 0.2), 0);
        add(0, (t) => XI.sleigh(B.mid, t, 0.22, 0.4, 0.7));
      } else {   // California at dawn: guitar down-strums, the ukulele's island strum, a shaker
        for (const u of [0, 2]) add(u, (t) => XI.strum(B.mid, t, xch(c, u, 4), 0.15, 0, { bright: 0.7, ring: 1.2 }, 0.018, false));
        [[1, false], [1.5, true], [2.5, true], [3, false], [3.5, true]].forEach(([u, up]) => add(u, (t) => XI.strum(B.mid, t, xch(c, u, 4).map((x) => x + 12), up ? 0.08 : 0.11, 0.25, { bright: 1.3, ring: 0.45 }, 0.012, up)));
        for (let j = 0; j < 8; j++) add(j * 0.5, (t) => I.shaker(B.dry, t, j % 2 ? 0.16 : 0.1, 0.35));
        for (const u of [0, 2]) add(u, (t) => XI.sleigh(B.mid, t, 0.22, -0.3, 0.4));
        if (c.bis === 3) {   // home: the title's music box and a last shake of bells
          [2, 2.33, 2.67, 3].forEach((u, k) => add(u, (t) => XI.musicbox(B.lead, t, v[k % n] + 24, 0.45, 0.3 - k * 0.15)));
          add(3.5, (t) => XI.sleigh(B.mid, t, 0.45, 0, 0.1));
        }
      }
    },
    amb: { wind: 0.03, windF: 420, q: 0.8, rustle: 0, rustleF: 3600, stream: 0, fall: 0, sea: 0, bee: 0, birds: null },
  },
  // ------------------------------------------------ (X1 music) route B, the produced versions of the five songs above: the side adventure
  // plays these (owner's pick 2026-12-10, take a). Take b is kept in qa/x1_music/takes/loop_b/. Same names with ' (produced)'; 'next'
  // is the following chapter's song, decoded ahead for the hand-over. Night Flight's moon shot: audio.musicSwell()
  xprod('Folded Page (produced)', 'xmas_title_a', [30.046621, 66.475646], 50, { wind: 0.02, windF: 380, q: 0.8, rustle: 0.004, rustleF: 3600, stream: 0, fall: 0, sea: 0, bee: 0, birds: null }, 1.03, 'Reindeer Road (produced)', 0.25),
  xprod('Reindeer Road (produced)', 'xmas_reindeer_a', [38.614785, 99.362676], 50, { wind: 0.05, windF: 360, q: 0.9, rustle: 0.004, rustleF: 3600, stream: 0, fall: 0, sea: 0, bee: 0, birds: null }, 1.23, 'Toy Workshop (produced)', 0),
  xprod('Toy Workshop (produced)', 'xmas_workshop_a', [34.330703, 83.983946], 55, { wind: 0.01, windF: 380, q: 0.8, rustle: 0, rustleF: 3600, stream: 0, fall: 0, sea: 0, bee: 0, birds: null }, 0.73, 'Night Flight (produced)', 0),
  xprod('Night Flight (produced)', 'xmas_flight_a', [33.390295, 95.990204], 51, { wind: 0.07, windF: 520, q: 0.8, rustle: 0, rustleF: 3600, stream: 0, fall: 0, sea: 0, bee: 0, birds: null }, 0.97, 'Around the World (produced)', 3.6),
  xprod('Around the World (produced)', 'xmas_world_a', [17.670385, 91.463311], 50, { wind: 0.03, windF: 420, q: 0.8, rustle: 0, rustleF: 3600, stream: 0, fall: 0, sea: 0, bee: 0, birds: null }, 0.75, 'Folded Page (produced)', 1.6),
];

for (const b of BIOMES) {
  b.chords = b.chords.map(chord);
  b.phr = b.phr.map((slot) => slot.map(mel));
  b.beat = b.bu === 12 ? 3 : 1;
}

// ---------------------------------------------------------------- sequencer
function makeTrack(i, when) {
  const def = BIOMES[i];
  const out = gain(0), rv = gain(0);
  out.connect(G.music); rv.connect(G.revIn);
  const B = { dry: gain(1), mid: gain(1), lead: gain(1) };
  const nodes = [out, rv, B.dry, B.mid, B.lead];
  for (const [b, k] of [[B.dry, 0.25], [B.mid, 1], [B.lead, 1.3]]) {
    b.connect(out);
    const s = gain(def.wet * k);
    b.connect(s); s.connect(rv); nodes.push(s);
  }
  // subtle ping-pong delay on the lead bus
  const [dt, fb, send] = def.dly;
  const dS = gain(send), dLP = biquad('lowpass', 2600, 0.4);
  const dL = ctx.createDelay(1.5), dR = ctx.createDelay(1.5), f1 = gain(fb), f2 = gain(fb), dRv = gain(def.wet * 0.6);
  dL.delayTime.value = dt; dR.delayTime.value = dt;
  B.lead.connect(dS); dS.connect(dLP); dLP.connect(dL);
  dL.connect(f1); f1.connect(dR); dR.connect(f2); f2.connect(dL);
  nodes.push(dS, dLP, dL, dR, f1, f2, dRv);
  if (ctx.createStereoPanner) {
    const pL = ctx.createStereoPanner(), pR = ctx.createStereoPanner();
    pL.pan.value = -0.55; pR.pan.value = 0.55;
    dL.connect(pL); dR.connect(pR); pL.connect(out); pR.connect(out); pL.connect(dRv); pR.connect(dRv);
    nodes.push(pL, pR);
  } else { dL.connect(out); dR.connect(out); dL.connect(dRv); }
  dRv.connect(rv);
  for (const g of [out.gain, rv.gain]) {
    g.setValueAtTime(0, when);
    g.linearRampToValueAtTime(def.lvl, when + 2.5);
  }
  const barDur = def.bu * def.unit;
  const tr = {
    i, def, out, rv, B, nodes, barDur,
    bar: -def.intro - 1, barTime: when - barDur, events: [], evi: 0,
    lastVar: [-1, -1, -1, -1], lastRest: true, plan: null, fl: { arp: false, perc: false, rest: true },
  };
  if (def.file) xFile(tr, when);   // (X1 music) a produced song (only the Christmas biomes that name a file)
  return tr;
}
// (X1 music) a produced song: an mp3 in art/music looping over def.loop = [start, end] s, played into the track's own output, so
// setBiome's fade-in and fade-out, musicDuck and setMusicFar work on it as on any biome. Paths are relative to index.html
const XFILE = new Map();
function xLoad(file) {
  let p = XFILE.get(file);
  if (!p) {
    p = fetch(file).then((r) => { if (!r.ok) throw new Error(file + ' ' + r.status); return r.arrayBuffer(); })
      .then((ab) => new Promise((res, rej) => { const q = ctx.decodeAudioData(ab, res, rej); if (q && q.catch) q.catch(rej); }));
    p.catch((e) => { lastErr = e; XFILE.delete(file); });
    XFILE.set(file, p);
  }
  return p;
}
function xFile(tr, when) {
  const def = tr.def, nx = def.next && BIOMES.find((b) => b.name === def.next);
  // keep only this song and the next chapter's decoded (each is ~35 MB of PCM)
  for (const k of [...XFILE.keys()]) if (k !== def.file && !(nx && k === nx.file)) XFILE.delete(k);
  xLoad(def.file).then((b) => {
    if (tr.dead) return;
    // a hand-over: start 1 s before the sequencer's slot, so the new song fades in (2.5 s) while the old one fades out (3 s), with
    // no dip between; one that loaded late fades in from its own start instead of entering at full level
    const s = ctx.createBufferSource(), t0 = Math.max(ctx.currentTime + 0.05, when - 1);
    s.buffer = b; s.loop = true;
    s.loopStart = Math.min(def.loop[0], b.duration); s.loopEnd = Math.min(def.loop[1], b.duration);
    const g = tr.out.gain;
    g.cancelScheduledValues(t0); g.setValueAtTime(0, t0); g.linearRampToValueAtTime(def.lvl, t0 + 2.5);
    s.connect(tr.out); s.start(t0, def.from || 0);   // from: past the recording's near-silent first seconds
    tr.src = s;
    if (nx && nx.file) setTimeout(() => { if (!tr.dead) xLoad(nx.file); }, 4000);   // the next chapter's song, ready for the hand-over
  }).catch(() => {});
}
function fadeOutTrack(tr) {
  const now = ctx.currentTime;
  tr.dead = true; if (tr.src) { try { tr.src.stop(now + 3.3); } catch (e) { /* gone */ } }   // (X1 music) a produced song stops after its fade
  for (const g of [tr.out.gain, tr.rv.gain]) {
    const v = g.value;
    g.cancelScheduledValues(now);
    g.setValueAtTime(v, now);
    g.linearRampToValueAtTime(0, now + 3);
  }
  setTimeout(() => {
    for (const n of tr.nodes) { try { n.disconnect(); } catch (e) { /* gone */ } }
  }, 3700);
}
function startMusic(i) {
  if (!ctx) return;
  const had = !!cur;
  if (cur) fadeOutTrack(cur);
  cur = makeTrack(i, ctx.currentTime + (had ? 1.3 : 0.2));
}

function planSlot(tr, slot, pass) {
  const def = tr.def, vars = def.phr[slot];
  const rest = !(pass === 0 && slot === 0) && !tr.lastRest && rnd() < def.restP;
  let vi = 0;
  if (!rest) {
    // the first pass states the main theme; later passes pick a different written phrase each time
    if (pass > 0 && vars.length > 1) { do { vi = Math.floor(rnd() * vars.length); } while (vi === tr.lastVar[slot]); }
    tr.lastVar[slot] = vi;
  }
  tr.lastRest = rest;
  tr.plan = rest ? null : { ph: vars[vi], alt: pass > 0 && rnd() < def.altP };
  tr.fl = {
    rest,
    arp: rnd() < (rest ? def.arpRest : def.arpPlay),
    perc: (pass > 0 || slot >= 2) && rnd() < def.percP,
  };
}
function genBar(tr) {
  const def = tr.def, n = def.chords.length, bi = tr.bar, intro = bi < 0;
  const idx = intro ? 0 : bi % n, bis = ((bi % 4) + 4) % 4;
  const slot = Math.floor(idx / 4), pass = intro ? 0 : Math.floor(bi / n);
  if (intro) { tr.plan = null; tr.fl = { rest: true, arp: bi === -1 && def.arpRest > 0, perc: false }; }
  else if (bis === 0) planSlot(tr, slot, pass);
  const ev = [];
  const add = (u, f, h) => ev.push({ u, f, h: h == null ? 0.008 : h });
  def.arr(tr, { ch: def.chords[idx], bi, intro, bis, slot, pass, fl: tr.fl }, add);
  if (tr.plan) {
    const ph = tr.plan.ph, u0 = bis * def.bu, u1 = u0 + def.bu;
    for (let k = 0; k < ph.length; k++) {
      const nt = ph[k];
      if (nt.u < u0 || nt.u >= u1) continue;
      const alt = tr.plan.alt && nt.u >= 2 * def.bu;      // the answer half may change instrument
      let vel = 0.62 + (nt.u === u0 ? 0.07 : 0) + (nt.u % def.beat === 0 ? 0.03 : -0.05) + (nt.m - 74) * 0.004;
      if (k === ph.length - 1) vel -= 0.06;
      if (bis >= 2) vel -= 0.03;
      vel *= 0.93 + rnd() * 0.14;
      add(nt.u - u0, (t) => def.lead(tr, t, nt.m, nt.d * def.unit, vel, alt), 0.012);
    }
  }
  ev.sort((a, b) => a.u - b.u);
  tr.events = ev; tr.evi = 0;
}

function tick() {
  if (!ctx || ctx.state !== 'running') return;
  const now = ctx.currentTime;
  const tr = cur;
  if (tr) {
    const hidden = typeof document !== 'undefined' && document.hidden;
    const horizon = now + (hidden ? 1.5 : 0.45);
    const unit = tr.def.unit;
    // If the timer stalled (hidden tab, long frame) slide the timeline forward
    // instead of firing a burst of late notes.
    const nextT = tr.evi < tr.events.length ? tr.barTime + tr.events[tr.evi].u * unit : tr.barTime + tr.barDur;
    if (nextT < now - 0.08) tr.barTime += now + 0.06 - nextT;
    for (let guard = 0; guard < 300; guard++) {
      if (tr.evi < tr.events.length) {
        const ev = tr.events[tr.evi];
        const t = tr.barTime + ev.u * unit;
        if (t >= horizon) break;
        tr.evi++;
        try { ev.f(Math.max(now + 0.012, t + (rnd() * 2 - 1) * ev.h)); } catch (e) { lastErr = e; }
      } else {
        if (tr.barTime + tr.barDur >= horizon) break;
        tr.barTime += tr.barDur; tr.bar++;
        try { genBar(tr); } catch (e) { lastErr = e; tr.events = []; tr.evi = 0; }
      }
    }
  }
  try { ambTick(now); } catch (e) { lastErr = e; }
}

// ---------------------------------------------------------------- ambience
// Shared continuous layers (noise through filters) whose targets depend on the
// biome and on update() state, plus sparse scheduled events (birds, waves).
const AMB = [
  { wind: 0.05, windF: 430, q: 0.8, rustle: 0.05, rustleF: 3800, stream: 0.3, fall: 0, sea: 0, bee: 0, birds: 'birch' },
  { wind: 0.045, windF: 520, q: 0.8, rustle: 0.065, rustleF: 3000, stream: 0.15, fall: 0, sea: 0, bee: 0.03, birds: 'meadow' },
  { wind: 0.11, windF: 330, q: 1.3, rustle: 0.02, rustleF: 2200, stream: 0, fall: 0.3, sea: 0, bee: 0, birds: 'canyon' },
  { wind: 0.04, windF: 480, q: 0.8, rustle: 0.015, rustleF: 3500, stream: 0, fall: 0, sea: 0.5, bee: 0, birds: 'shore' },
  { wind: 0.13, windF: 640, q: 2.2, rustle: 0.04, rustleF: 5000, stream: 0, fall: 0, sea: 0, bee: 0, birds: null },
];
const A = {};
const pTargets = new Map();
let gust = 0.5, gustNext = 0, beeLvl = 0, beeNext = 0, nextBird = 0, nextWave = 0;

function setP(p, v, tc) {
  const last = pTargets.get(p);
  if (last !== undefined && Math.abs(last - v) <= Math.abs(last) * 0.01 + 1e-5) return;
  pTargets.set(p, v);
  p.setTargetAtTime(v, ctx.currentTime, tc);
}
function panned(node, pan, dest) {
  if (!ctx.createStereoPanner) { node.connect(dest); return null; }
  const p = ctx.createStereoPanner();
  p.pan.value = pan; node.connect(p); p.connect(dest);
  return p;
}
function makeFire() {
  const sr = ctx.sampleRate, n = Math.floor(sr * 7), buf = ctx.createBuffer(2, n, sr);
  for (let ch = 0; ch < 2; ch++) {
    const d = buf.getChannelData(ch);
    let b = 0;
    for (let i = 0; i < n; i++) { b = (b + 0.02 * (rnd() * 2 - 1)) / 1.02; d[i] = b; }
    const drift = d[n - 1] - d[0];                               // make the rumble loop cleanly
    const ph = rnd() * 6.28;
    for (let i = 0; i < n; i++) {
      const tt = i / sr;
      const flutter = 0.7 + 0.3 * Math.sin(6.283 * (9 / 7) * tt + ph) * Math.sin(6.283 * (2 / 7) * tt);
      d[i] = (d[i] - drift * (i / n)) * 1.8 * flutter + (rnd() * 2 - 1) * 0.012;
    }
    const pops = 75;
    for (let k = 0; k < pops; k++) {
      const pos = Math.floor(rnd() * (n - sr * 0.05));
      const amp = Math.pow(rnd(), 3) * 0.55 + 0.04;
      const len = Math.floor(sr * (0.002 + rnd() * 0.012));
      const tick = 1500 + rnd() * 3000, tw = (6.283 * tick) / sr;
      let lp = 0;
      for (let j = 0; j < len * 4; j++) {
        const e = Math.exp(-j / len);
        lp += 0.45 * (rnd() * 2 - 1 - lp);
        if (pos + j < n) d[pos + j] += amp * e * (lp * 1.3 + (amp > 0.25 ? 0.5 * Math.sin(j * tw) : 0));
      }
    }
  }
  return buf;
}
function initAmb() {
  const t = ctx.currentTime;
  const nA = noise(t, 1), nB = noise(t, 0.83), nC = noise(t, 1.21);
  // wind + leaf / grass / snow rustle
  A.windBP = biquad('bandpass', 450, 0.8); A.windG = gain(0);
  nA.connect(A.windBP); A.windBP.connect(A.windG);
  const wp = panned(A.windG, 0, G.amb);
  A.rustleHP = biquad('highpass', 3500, 0.5); A.rustleG = gain(0);
  const rLP = biquad('lowpass', 8500, 0.5);
  nB.connect(A.rustleHP); A.rustleHP.connect(rLP); rLP.connect(A.rustleG);
  const rp = panned(A.rustleG, 0, G.amb);
  const panLfo = osc('sine', 0.07, t), plg = gain(0.5), plg2 = gain(-0.4);
  panLfo.connect(plg); panLfo.connect(plg2);
  if (wp) plg.connect(wp.pan);
  if (rp) plg2.connect(rp.pan);
  // stream (babbling band-passed noise)
  const sb1 = biquad('bandpass', 1500, 0.8), sb2 = biquad('bandpass', 3300, 1.4), sb2g = gain(0.5), bab = gain(0.7);
  nC.connect(sb1); sb1.connect(bab); nB.connect(sb2); sb2.connect(sb2g); sb2g.connect(bab);
  const l1 = osc('sine', 6.3, t), l1g = gain(0.22), l2 = osc('sine', 9.7, t), l2g = gain(0.15), l3 = osc('sine', 0.37, t), l3g = gain(350);
  l1.connect(l1g); l1g.connect(bab.gain); l2.connect(l2g); l2g.connect(bab.gain); l3.connect(l3g); l3g.connect(sb1.frequency);
  A.streamG = gain(0); bab.connect(A.streamG); panned(A.streamG, -0.25, G.amb);
  // waterfall
  const fLP = biquad('lowpass', 2400, 0.5), fHP = biquad('highpass', 160, 0.5);
  A.fallG = gain(0); nA.connect(fLP); fLP.connect(fHP); fHP.connect(A.fallG); panned(A.fallG, 0.2, G.amb);
  // sea: swell + foam, shaped per wave by wave()
  A.seaLP = biquad('lowpass', 600, 0.4); A.seaG = gain(0.12); A.seaM = gain(0);
  nB.connect(A.seaLP); A.seaLP.connect(A.seaG); panned(A.seaG, -0.2, A.seaM);
  let foHP;try{__nexoraSrc.reg('god',function(){return foHP;},function(v){foHP=/*nexora*/v;},'foHP');}catch(e){}foHP=biquad('highpass', 3200, 0.5); A.foamG = gain(0.02);
  nC.connect(foHP); foHP.connect(A.foamG); panned(A.foamG, 0.25, A.seaM);
  A.seaM.connect(G.amb);
  // campfire
  const fire = ctx.createBufferSource(); fire.buffer = makeFire(); fire.loop = true; fire.start(t);
  A.fireG = gain(0); fire.connect(A.fireG); A.fireG.connect(G.amb);
  // one lazy bee
  const b1 = osc('sawtooth', 172, t), b2 = osc('sawtooth', 177, t), bLP = biquad('lowpass', 1100, 0.6);
  const bw = osc('sine', 0.31, t), bwg = gain(14), bp = osc('sine', 0.13, t), bpg = gain(0.7);
  bw.connect(bwg); bwg.connect(b1.frequency); bwg.connect(b2.frequency);
  A.beeG = gain(0); b1.connect(bLP); b2.connect(bLP); bLP.connect(A.beeG);
  const beeP = panned(A.beeG, 0, G.amb);
  bp.connect(bpg); if (beeP) bpg.connect(beeP.pan);
}

// One bird = one oscillator with scheduled pitch / amplitude syllables.
function song(t, syl, o) {
  if (voices >= CAP_HI) return;
  const s = ctx.createOscillator(); s.type = o.type || 'sine';
  const g = gain(0), nodes = [g];
  if (o.bp) { const bp = biquad('bandpass', o.bp, o.q || 1.5); s.connect(bp); bp.connect(g); nodes.push(bp); } else s.connect(g);
  let end = t;
  for (const y of syl) {
    const a = t + y.t, b = a + y.d, pk = y.a * o.gain;
    s.frequency.setValueAtTime(y.f0, a);
    if (y.fm) s.frequency.linearRampToValueAtTime(y.fm, a + y.d * 0.3);
    s.frequency.linearRampToValueAtTime(y.f1, b);
    g.gain.setValueAtTime(0, a);
    g.gain.linearRampToValueAtTime(pk, a + Math.min(0.02, y.d * 0.3));
    if (y.s) g.gain.setValueAtTime(pk, b - Math.min(0.07, y.d * 0.3));
    g.gain.linearRampToValueAtTime(0, b);
    end = b;
  }
  s.start(t);
  const send = gain(o.rev || 0.4);
  g.connect(send); send.connect(G.ambRev); nodes.push(send);
  toBus(g, G.amb, o.pan, nodes);
  finish([s], nodes, end + 0.05);
}
const BIRD = {
  chirp(t, pan, g) {
    const n = 2 + Math.floor(rnd() * 4), f = 3600 + rnd() * 1600, k = rnd() < 0.5 ? 1.28 : 0.72;
    const d = 0.05 + rnd() * 0.04, gap = 0.07 + rnd() * 0.07, syl = [];
    for (let i = 0, u = 0; i < n; i++, u += d + gap) syl.push({ t: u, d, f0: f, f1: f * k, a: 0.7 + rnd() * 0.3 });
    song(t, syl, { pan, gain: g * 0.05, rev: 0.5 });
  },
  warble(t, pan, g) {
    const n = 6 + Math.floor(rnd() * 6), base = 2600 + rnd() * 1200, syl = [];
    for (let i = 0, u = 0; i < n; i++) {
      const d = 0.05 + rnd() * 0.1, f0 = base * (0.8 + rnd() * 0.7);
      syl.push({ t: u, d, f0, f1: f0 * (0.78 + rnd() * 0.5), a: 0.5 + rnd() * 0.5 });
      u += d + 0.02 + rnd() * 0.07;
    }
    song(t, syl, { pan, gain: g * 0.045, rev: 0.5 });
  },
  cuckoo(t, pan, g) {
    const f = 640 + rnd() * 60;
    song(t, [{ t: 0, d: 0.24, f0: f, f1: f * 0.985, a: 1, s: 1 }, { t: 0.36, d: 0.3, f0: f * 0.8, f1: f * 0.79, a: 0.9, s: 1 }],
      { pan, gain: g * 0.05, rev: 0.8 });
  },
  lark(t, pan, g) {
    const n = 26 + Math.floor(rnd() * 30), syl = [];
    let u = 0;
    while (syl.length < n) {
      if (rnd() < 0.25) {
        const r = 3 + Math.floor(rnd() * 4), d = 0.035 + rnd() * 0.02, f0 = 3200 + rnd() * 2600, k = 0.8 + rnd() * 0.5;
        for (let j = 0; j < r; j++) { syl.push({ t: u, d, f0, f1: f0 * k, a: 0.8 }); u += d + 0.02; }
      } else {
        const d = 0.04 + rnd() * 0.07, f0 = 3000 + rnd() * 3000;
        syl.push({ t: u, d, f0, f1: f0 * (0.75 + rnd() * 0.6), a: 0.5 + rnd() * 0.5 });
        u += d + 0.012 + rnd() * 0.035;
      }
    }
    song(t, syl, { pan, gain: g * 0.032, rev: 0.35 });
  },
  hawk(t, pan, g) {
    const d = 1.1 + rnd() * 0.4, f = 2300 + rnd() * 300;
    song(t, [{ t: 0, d, f0: f * 0.92, fm: f * 1.06, f1: f * 0.74, a: 1, s: 1 }],
      { type: 'sawtooth', bp: f, q: 1.6, pan, gain: g * 0.05, rev: 1.3 });
  },
  gull(t, pan, g) {
    const n = 3 + Math.floor(rnd() * 4), f = 900 + rnd() * 200, syl = [];
    for (let i = 0, u = 0; i < n; i++) {
      const d = i === 0 && rnd() < 0.4 ? 0.5 : 0.2 + rnd() * 0.1;
      syl.push({ t: u, d, f0: f, fm: f * 1.5, f1: f * 1.1, a: 1 - i * 0.08, s: 1 });
      u += d + 0.07 + rnd() * 0.06;
    }
    song(t, syl, { type: 'sawtooth', bp: 1500, q: 1.2, pan, gain: g * 0.045, rev: 0.7 });
  },
};
// plays one bird event and returns the seconds to wait before the next
function birdEvent(kind, t) {
  const pan = rnd() * 1.6 - 0.8, g = 0.35 + rnd() * 0.65, r = rnd();
  if (kind === 'birch') {
    if (r < 0.45) { BIRD.chirp(t, pan, g); return 1.5 + rnd() * 3.5; }
    if (r < 0.87) { BIRD.warble(t, pan, g); return 2 + rnd() * 4; }
    BIRD.cuckoo(t, pan, g); return 3 + rnd() * 4;
  }
  if (kind === 'meadow') {
    if (r < 0.6) { BIRD.lark(t, pan, g); return 4 + rnd() * 6; }
    BIRD.chirp(t, pan, g); return 2 + rnd() * 4;
  }
  if (kind === 'canyon') { BIRD.hawk(t, pan, g); return 18 + rnd() * 24; }
  if (kind === 'shore') { BIRD.gull(t, pan, g); return 9 + rnd() * 14; }
  return 10;
}
function wave(now) {
  const t0 = now + 0.05, rise = 2.4 + rnd() * 1.2, fall = 3.5 + rnd() * 2, pk = 0.6 + rnd() * 0.4;
  A.seaG.gain.setTargetAtTime(pk, t0, rise / 3);
  A.seaG.gain.setTargetAtTime(0.12, t0 + rise, fall / 3);
  A.seaLP.frequency.setTargetAtTime(2400, t0, rise / 2.5);
  A.seaLP.frequency.setTargetAtTime(520, t0 + rise, fall / 3);
  A.foamG.gain.setTargetAtTime(0.3 * pk, t0 + rise * 0.8, 0.25);
  A.foamG.gain.setTargetAtTime(0.02, t0 + rise + 0.5, fall / 2.5);
  nextWave = t0 + rise + fall * 0.8 + rnd() * 2.5;
}
function ambTick(now) {
  if (!A.windG) return;
  let a = (BIOMES[curBiome] && BIOMES[curBiome].amb) || AMB[curBiome] || AMB[0];
  if (a.summer) { const k = clamp(st.summer || 0, 0, 1), m = {}; for (const key in a) m[key] = typeof a[key] === 'number' && typeof a.summer[key] === 'number' ? a[key] + (a.summer[key] - a[key]) * k : a[key]; m.birds = k > 0.5 ? a.summer.birds : a.birds; a = m; }   // a chapter's crossfade to summer
  if (now >= gustNext) { gust = clamp(gust + (rnd() - 0.5) * 0.9, 0.05, 1); gustNext = now + 1.2 + rnd() * 2.8; }
  const w = clamp(st.wind + st.speed * 0.02, 0, 1);
  setP(A.windG.gain, a.wind * (0.3 + 0.7 * w) * (0.4 + 1.2 * gust), 1.1);
  setP(A.windBP.frequency, a.windF * (0.8 + 0.5 * gust), 1.4);
  setP(A.windBP.Q, a.q, 1);
  setP(A.rustleG.gain, a.rustle * (0.3 + 0.7 * w) * (0.45 + 1.1 * gust), 0.9);
  setP(A.rustleHP.frequency, a.rustleF, 1);
  setP(A.streamG.gain, a.stream * st.water, 0.7);
  setP(A.fallG.gain, a.fall * st.water, 0.7);
  setP(A.seaM.gain, a.sea * (0.3 + 0.7 * st.water), 0.9);
  setP(A.fireG.gain, 0.36 * Math.pow(st.fire, 1.3), 0.35);
  if (now >= beeNext) { beeLvl = rnd() < 0.6 ? rnd() : 0; beeNext = now + 3 + rnd() * 5; }
  setP(A.beeG.gain, a.bee * beeLvl, 1.5);
  if (a.sea && now >= nextWave) wave(now);
  if (a.birds && now >= nextBird) nextBird = now + birdEvent(a.birds, now + 0.05);
}

// ---------------------------------------------------------------- sfx
const STEP = {
  grass: { type: 'bandpass', f: 1100, q: 0.7, n: 0.12, att: 0.012, dec: 0.045, th: 0.08, tf: 95, td: 0.04, g2: 0.6, g2t: 0.05 },
  dirt: { type: 'lowpass', f: 800, q: 0.6, n: 0.2, att: 0.004, dec: 0.035, th: 0.14, tf: 105, td: 0.045 },
  sand: { type: 'bandpass', f: 2600, q: 0.5, n: 0.15, att: 0.025, dec: 0.075 },
  snow: { type: 'bandpass', f: 1300, q: 3.5, n: 0.38, att: 0.008, dec: 0.05, sweep: 1.7, g2: 0.8, g2t: 0.045, th: 0.05, tf: 85, td: 0.04 },
  wood: { type: 'bandpass', f: 420, q: 4, n: 0.25, att: 0.002, dec: 0.03, th: 0.2, tf: 190, td: 0.05 },
  rock: { type: 'bandpass', f: 1900, q: 1.6, n: 0.16, att: 0.002, dec: 0.016, th: 0.07, tf: 150, td: 0.025 },
};
const live = () => isReady && ctx.state === 'running' && voices < CAP_HI;

function footstep(surface) {
  const S = STEP[surface] || STEP.grass;
  const t = ctx.currentTime + 0.005, r = 0.88 + rnd() * 0.24, vol = 0.8 + rnd() * 0.4;
  const out = gain(1), nodes = [out], srcs = [];
  const ns = noise(t, r), f = biquad(S.type, S.f * r, S.q), g = ctx.createGain();
  if (S.sweep) {
    f.frequency.setValueAtTime(S.f * r, t);
    f.frequency.exponentialRampToValueAtTime(S.f * r * S.sweep, t + S.dec * 2.5);
  }
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(S.n * vol, t + S.att);
  g.gain.setTargetAtTime(0, t + S.att, S.dec);
  if (S.g2) {                                             // second grain: crunch / swish
    g.gain.setTargetAtTime(S.n * vol * S.g2, t + S.g2t, 0.004);
    g.gain.setTargetAtTime(0, t + S.g2t + 0.014, S.dec);
  }
  ns.connect(f); f.connect(g); g.connect(out); srcs.push(ns); nodes.push(f, g);
  if (S.th) {
    const o = osc('sine', S.tf * r, t), tg = ctx.createGain();
    o.frequency.exponentialRampToValueAtTime(S.tf * r * 0.65, t + 0.08);
    tg.gain.setValueAtTime(0, t);
    tg.gain.linearRampToValueAtTime(S.th * vol, t + 0.004);
    tg.gain.setTargetAtTime(0, t + 0.004, S.td);
    o.connect(tg); tg.connect(out); srcs.push(o); nodes.push(tg);
  }
  toBus(out, G.sfx, (rnd() - 0.5) * 0.3, nodes);
  finish(srcs, nodes, t + 0.6);
}
function bark(e) {   // e (optional): {at: delay in s, g: gain 0..1, lp: lowpass Hz}, e.g. an echo off canyon walls
  e = e || {};
  const t = ctx.currentTime + 0.01 + (e.at || 0), k = 0.86 + rnd() * 0.3, f0 = 410 * k;
  const o = osc('sawtooth', f0, t);
  o.frequency.setValueAtTime(f0 * 0.75, t);
  o.frequency.linearRampToValueAtTime(f0 * 1.2, t + 0.03);
  o.frequency.exponentialRampToValueAtTime(f0 * 0.58, t + 0.18);
  const ns = noise(t), nbp = biquad('bandpass', 1300 * k, 0.8), ng = gain(0.3), pre = gain(1);
  o.connect(pre); ns.connect(nbp); nbp.connect(ng); ng.connect(pre);
  const lp = biquad('lowpass', e.lp || 2800, 0.5), amp = ctx.createGain(), nodes = [nbp, ng, pre, lp, amp];
  for (const [ff, q, g] of [[720 * k, 3, 1], [1500 * k, 4, 0.5]]) {
    const bp = biquad('bandpass', ff, q), bg = gain(g);
    pre.connect(bp); bp.connect(bg); bg.connect(lp); nodes.push(bp, bg);
  }
  lp.connect(amp);
  amp.gain.setValueAtTime(0, t);
  amp.gain.linearRampToValueAtTime(0.42 * (e.g !== undefined ? e.g : 1), t + 0.012);
  amp.gain.setTargetAtTime(0, t + 0.055, 0.035);
  toBus(amp, G.sfx, (rnd() - 0.5) * 0.3, nodes);
  finish([o, ns], nodes, t + 0.4);
}
function pant() {
  const t = ctx.currentTime + 0.01, k = 0.9 + rnd() * 0.2;
  const ns = noise(t), bp = biquad('bandpass', 1600, 1.2), g = ctx.createGain();
  g.gain.setValueAtTime(0, t);
  for (let i = 0; i < 3; i++) {                           // three quick happy breaths
    const a = t + i * 0.15;
    bp.frequency.setValueAtTime(i % 2 ? 1250 : 1750, a);
    g.gain.setTargetAtTime(0.19, a, 0.014);
    g.gain.setTargetAtTime(0, a + 0.06, 0.02);
  }
  ns.connect(bp); bp.connect(g); g.connect(G.sfx);
  const srcs = [ns], nodes = [bp, g];
  if (rnd() < 0.7) {                                      // and a tiny rising whine
    const a = t + 0.42, o = osc('sine', 760 * k, a), o2 = osc('triangle', 760 * k, a), wg = ctx.createGain();
    for (const s of [o, o2]) {
      s.frequency.setValueAtTime(760 * k, a);
      s.frequency.linearRampToValueAtTime(1050 * k, a + 0.11);
      s.frequency.linearRampToValueAtTime(900 * k, a + 0.24);
    }
    wg.gain.setValueAtTime(0, a);
    wg.gain.linearRampToValueAtTime(0.085, a + 0.04);
    wg.gain.setTargetAtTime(0, a + 0.14, 0.04);
    const o2g = gain(0.3);
    o.connect(wg); o2.connect(o2g); o2g.connect(wg); wg.connect(G.sfx);
    srcs.push(o, o2); nodes.push(wg, o2g);
  }
  finish(srcs, nodes, t + 0.95);
}
const tonicOf = () => BIOMES[curBiome >= 0 ? curBiome : wantBiome].tonic;
function chime() {
  const t = ctx.currentTime + 0.01, R = tonicOf() + 24;
  const pat = rnd() < 0.5 ? [0, 7, 12] : [7, 12, 14];      // open fifths: safe in every mode
  pat.forEach((iv, i) => I.celesta(G.sting, t + i * 0.09, R + iv, 0.5 + i * 0.05, (i - 1) * 0.3, 1));
  I.bell(G.sting, t + 0.27, R + pat[2], 0.3, 0, 1);
}
// a hand bell rung on a post (TES-4518): three strikes, each softer, in the biome's key. o.pan: -1..1
function ringBell(o) {
  const t = ctx.currentTime + 0.01, R = tonicOf() + 24, pan = o && typeof o.pan === 'number' ? clamp(o.pan, -1, 1) : 0;
  I.bell(G.sting, t, R + 7, 0.9, pan, 1);
  I.bell(G.sting, t + 0.42, R + 12, 0.65, pan, 1);
  I.bell(G.sting, t + 0.86, R + 7, 0.4, pan, 1);
}
// warm plagal cadence (IV add9 -> I add9) in the biome's key, about 4 s
function campRest() {
  const now = ctx.currentTime, t = now + 0.05, T = tonicOf(), S = G.sting;
  G.music.gain.setTargetAtTime(MUSIC_GAIN * 0.35, now, 0.25);          // duck the score under it
  G.music.gain.setTargetAtTime(MUSIC_GAIN, now + 3.4, 0.9);
  const pad = (tt, m, d, v, p) => I.strings(S, tt, m, d, v, p, { att: 0.5, cut: 1500, rel: 1.6 });
  [5, 9, 12, 19].forEach((iv, i) => pad(t, T + iv, 0.9, 0.45, spread(i, 4)));
  [0, 7, 12, 16].forEach((iv, i) => pad(t + 0.9, T + iv, 2.1, 0.5, spread(i, 4)));
  I.bass(S, t, T - 7, 0.85, 0.8);
  I.bass(S, t + 0.9, T - 12, 2.4, 0.85);
  [-7, 0, 5, 7, 9, 12].forEach((iv, i) => I.pluck(S, t + i * 0.11, T + iv, 0.4 + i * 0.02, spread(i, 6), { bright: 0.8, ring: 1.4, pri: 1 }));
  [-5, 0, 4, 7, 12, 14, 16, 19, 24].forEach((iv, i) => I.pluck(S, t + 0.9 + i * 0.1, T + iv, 0.42 + i * 0.02, spread(i, 9), { bright: 0.9, ring: 1.6, pri: 1 }));
  I.piano(S, t + 0.9, T + 12, 2, 0.45, -0.1);
  I.piano(S, t + 0.92, T + 16, 2, 0.4, 0.1);
  I.celesta(S, t + 1.95, T + 28, 0.5, -0.2, 1);
  I.celesta(S, t + 2.1, T + 31, 0.45, 0.2, 1);
  I.bell(S, t + 2.3, T + 36, 0.4, 0, 1);
}

// ---------------------------------------------------------------- recorded ambience (art/sfx/*.mp3, made on fal; see art/sfx/sfx.json)
// Paths are relative to index.html, so they work from the dev folder and from the shipped build alike (ship.py copies .mp3 as is).
// A bed is a looping recording on the ambience bus with its own level, pan and lowpass; the loop runs over [loop[0], loop[1]] of
// the file, a seamless window (make_sfx.py folds the tail onto the head and pads both ends, so the mp3 encoder delay never shows).
const SFX = { man: null, manP: null, bufs: new Map(), ready: new Map(), beds: new Set() };
function sfxMan() {
  if (!SFX.manP) SFX.manP = fetch('art/sfx/sfx.json').then((r) => (r.ok ? r.json() : {})).then((m) => (SFX.man = m || {})).catch((e) => { lastErr = e; return (SFX.man = {}); });
  return SFX.manP;
}
function sfxBuf(name) {
  let p = SFX.bufs.get(name);
  if (!p) {
    p = sfxMan().then(() => fetch('art/sfx/' + name + '.mp3')).then((r) => { if (!r.ok) throw new Error('sfx ' + name + ' ' + r.status); return r.arrayBuffer(); })
      .then((ab) => new Promise((res, rej) => { const q = ctx.decodeAudioData(ab, res, rej); if (q && q.catch) q.catch(rej); }))
      .then((b) => { SFX.ready.set(name, b); return b; });
    p.catch((e) => { lastErr = e; });
    SFX.bufs.set(name, p);
  }
  return p;
}
function makeBed(name, o = {}) {
  const out = gain(0), lp = biquad('lowpass', o.lp || 18000, 0.6), nodes = [out, lp];
  let pan = null;
  lp.connect(out);
  if (ctx.createStereoPanner) { pan = ctx.createStereoPanner(); pan.pan.value = o.pan || 0; out.connect(pan); pan.connect(G.amb); nodes.push(pan); } else out.connect(G.amb);
  let send = null;
  if (o.rev) { send = gain(o.rev); out.connect(send); send.connect(G.ambRev); nodes.push(send); }
  const bed = { name, src: null, live: true, level: 0,
    // level 0..(any), pan -1..1, lp Hz; tc: seconds to get there
    set(level, p, f, tc = 0.35) {
      if (!this.live) return; this.level = level;
      setP(out.gain, Math.max(0, level), tc);
      if (pan && p !== undefined && p !== null) setP(pan.pan, clamp(p, -1, 1), tc);
      if (f) setP(lp.frequency, clamp(f, 60, 20000), tc);
    },
    rate(r, tc = 0.5) { if (this.src) setP(this.src.playbackRate, r, tc); },
    stop(fade = 0.6) {
      if (!this.live) return; this.live = false; SFX.beds.delete(this);
      const t = ctx.currentTime; out.gain.cancelScheduledValues(t); out.gain.setValueAtTime(out.gain.value, t); out.gain.linearRampToValueAtTime(0, t + fade);
      const s = this.src; setTimeout(() => { try { if (s) s.stop(); } catch (e) { /* gone */ } for (const n of nodes) { try { n.disconnect(); } catch (e) { /* gone */ } } }, (fade + 0.2) * 1000);
    },
  };
  SFX.beds.add(bed);
  sfxBuf(name).then((b) => {
    if (!bed.live) return;
    const m = (SFX.man && SFX.man[name]) || {}, s = ctx.createBufferSource();
    s.buffer = b; s.loop = true;
    let a = 0, z = b.duration;
    if (m.loop && m.loop[1] <= b.duration + 0.01) { a = m.loop[0]; z = Math.min(m.loop[1], b.duration); s.loopStart = a; s.loopEnd = z; }
    if (o.rate) s.playbackRate.value = o.rate;
    s.connect(lp); s.start(ctx.currentTime + 0.02, a + rnd() * (z - a) * (o.from0 ? 0 : 1));
    bed.src = s;
  }).catch(() => {});
  return bed;
}
// a one-shot recording: o = { g: gain, pan, rate, lp (Hz), at (delay s), rev (send) }; silently skipped until it has loaded
function playSfx(name, o = {}) {
  const b = SFX.ready.get(name);
  if (!b) { sfxBuf(name); return false; }
  if (voices >= CAP_HI) return false;
  const t = ctx.currentTime + 0.01 + (o.at || 0), s = ctx.createBufferSource(), g = gain(o.g == null ? 1 : o.g), nodes = [g];
  s.buffer = b; if (o.rate) s.playbackRate.value = o.rate;
  let head = g;
  if (o.lp) { const f = biquad('lowpass', o.lp, 0.6); f.connect(g); nodes.push(f); head = f; }
  s.connect(head);
  if (o.rev) { const r = gain(o.rev); g.connect(r); r.connect(G.ambRev); nodes.push(r); }
  toBus(g, G.amb, o.pan, nodes);
  s.start(t);
  finish([s], nodes, t + b.duration / (o.rate || 1) + 0.05);
  return true;
}

// ---------------------------------------------------------------- public API
function resume() {
  if (ctx && ctx.state === 'suspended') { const p = ctx.resume(); if (p && p.catch) p.catch(() => {}); }
}
const num = (v, prev, a, b) => (typeof v === 'number' && v === v ? clamp(v, a, b) : prev);
const guard = (fn) => (arg) => {
  if (!live()) return;
  try { fn(arg); } catch (e) { lastErr = e; }
};
let lastUpd = 0;

export const audio = {
  init() {
    try {
      if (!ctx) {
        const AC = typeof window !== 'undefined' && (window.AudioContext || window.webkitAudioContext);
        if (!AC) return;
        ctx = new AC();
        buildGraph();
        G.sting = gain(0.72); G.sting.connect(G.master);
        const sr = gain(0.4); G.sting.connect(sr); sr.connect(G.revIn);
        initAmb();
        isReady = true;
        curBiome = wantBiome;
        startMusic(curBiome);
        nextBird = ctx.currentTime + 2;
        timer = setInterval(tick, 100);
        window.addEventListener('pointerdown', resume, { passive: true });
        window.addEventListener('keydown', resume, { passive: true });
        document.addEventListener('visibilitychange', () => { if (!document.hidden) resume(); });
      }
      resume();
    } catch (e) { lastErr = e; }
  },
  setBiome(index) {
    const i = clamp(Math.round(Number(index) || 0), 0, BIOMES.length - 1);
    wantBiome = i;
    if (!isReady || i === curBiome) return;
    try {
      curBiome = i;
      if (st.musFar) this.setMusicFar(0);
      startMusic(i);
      nextBird = ctx.currentTime + 2.5;
      nextWave = ctx.currentTime + 1;
    } catch (e) { lastErr = e; }
  },
  update(dt, s) {
    if (s) {
      st.speed=(window.__nexoraSpeedMul?__nexoraSpeedMul(num(s.speed, st.speed, 0, 10)):(num(s.speed, st.speed, 0, 10)));
      st.water = num(s.water, st.water, 0, 1);
      st.fire = num(s.fire, st.fire, 0, 1);
      st.wind = num(s.wind, st.wind, 0, 1);
    }
    if (!isReady || ctx.state !== 'running') return;
    const now = ctx.currentTime;
    if (now - lastUpd < 0.05) return;
    lastUpd = now;
    try { ambTick(now); } catch (e) { lastErr = e; }
  },
  footstep: guard(footstep),
  setSummer(v) { st.summer = num(v, st.summer || 0, 0, 1); },   // Winterglass: 0 winter stillness .. 1 summer birdsong and water
  setFiesta(v) { st.fiesta = num(v, st.fiesta || 0, 0, 1); },   // Night of Lanterns: how far the plaza has joined the band (claps, upstrokes, second fiddle)
  setStorm(v) { st.storm = num(v, st.storm || 0, 0, 1); },      // Storm Light: 0 brooding (the lamp is out) .. 1 triumphant (the beam is turning)
  setXmasLift(v) { st.xlift = num(v, st.xlift || 0, 0, 1); },  // (X1) Night Flight: 0 builds by itself .. 1 held at its biggest (the moon shot)
  setXmasStop(i) { st.xstop = Math.round(num(i, -1, -1, 3)); },  // (X1) Around the World: -1 cycles the stops' colours by bar, 0 sky 1 Europe 2 Tokyo 3 California holds one
  // the music heard from a distance: 0 as written .. 1 far off (quieter, the top rolled off). Reset by setBiome.
  setMusicFar(v) {
    st.musFar = num(v, st.musFar || 0, 0, 1);
    if (!isReady) return;
    const k = st.musFar;
    setP(G.musFarG.gain, 1 - 0.62 * k, 0.4);
    setP(G.musFar.frequency, 20000 * Math.pow(1500 / 20000, k), 0.4);
  },
  // recorded ambience (art/sfx): preload, a looping bed (returns {set(level, pan, lpHz, tc), rate(r), stop(fade)}), a one-shot
  sfxLoad(names) { if (!isReady) return; for (const n of names) sfxBuf(n); },
  bed(name, o) { if (!isReady) return null; try { return makeBed(name, o); } catch (e) { lastErr = e; return null; } },
  sfx(name, o) { if (!live()) return false; try { return playSfx(name, o); } catch (e) { lastErr = e; return false; } },
  bark: guard(bark),
  pant: guard(pant),
  chime: guard(chime),
  // (X1 costume, opt-in: only the Christmas outfit calls it) Moss's little collar bell: a soft single shake of the sleigh-bell voice
  jingle: guard((v) => XI.sleigh(G.sfx, ctx.currentTime + 0.01, Math.min(0.5, (v || 0.25)), 0, 0.45)),
  ringBell: guard(ringBell),
  campRest: guard(campRest),
  // (lead r13, opt-in) a chapter's big moment: the score dips to k (0..1 of its level) for hold seconds, then comes back.
  // Only chapters that call it are affected; setBiome and campRest keep working as before
  // (X1 music, opt-in) the opposite of musicDuck: the score swells to k (>1) of its level over rise s, holds, then settles back.
  // Night Flight's moon shot calls it; the compressor eases while it holds so the swell is heard, the limiter still guards the peaks
  musicSwell(k = 1.5, hold = 6, rise = 1.5) {
    if (!isReady) return;
    try {
      const now = ctx.currentTime, g = G.music.gain, h = num(hold, 6, 0.5, 30), r = num(rise, 1.5, 0.1, 6);
      g.cancelScheduledValues(now); g.setValueAtTime(g.value, now);
      g.setTargetAtTime(MUSIC_GAIN * num(k, 1.5, 1, 2.5), now, r / 3);
      g.setTargetAtTime(MUSIC_GAIN, now + r + h, 1.2);
      const th = G.comp.threshold;
      th.cancelScheduledValues(now); th.setValueAtTime(th.value, now);
      th.setTargetAtTime(-14, now, 0.3);
      th.setTargetAtTime(-22, now + r + h, 1.2);
    } catch (e) { lastErr = e; }
  },
  musicDuck(k = 0.4, hold = 3) {
    if (!isReady) return;
    try {
      const now = ctx.currentTime, g = G.music.gain;
      g.cancelScheduledValues(now); g.setValueAtTime(g.value, now);
      g.setTargetAtTime(MUSIC_GAIN * num(k, 0.4, 0, 1), now, 0.25);
      g.setTargetAtTime(MUSIC_GAIN, now + num(hold, 3, 0.2, 30), 0.9);
      // (lead r13) the master bus compresses 2.5:1 above -22 dB, which flattened every moment's lift to ~2-3 LU in
      // several chapters: while a duck holds, the compressor eases (threshold -14) so the moment's sound can stand out,
      // then it returns. The limiter after it still guards the peaks
      const th = G.comp.threshold, h = num(hold, 3, 0.2, 30);
      th.cancelScheduledValues(now); th.setValueAtTime(th.value, now);
      th.setTargetAtTime(-14, now, 0.12);
      th.setTargetAtTime(-22, now + h, 0.9);
    } catch (e) { lastErr = e; }
  },
  setMuted(m) {
    muted = !!m;
    if (isReady) G.vol.gain.setTargetAtTime(muted ? 0 : volume * volume, ctx.currentTime, 0.04);
  },
  setVolume(v) {
    volume = num(Number(v), volume, 0, 1);
    if (isReady && !muted) G.vol.gain.setTargetAtTime(volume * volume, ctx.currentTime, 0.04);
  },
  get ready() { return isReady; },
  // extras (not required by the game): for the audition page and debugging
  get context() { return ctx; },
  get outputNode() { return isReady ? G.vol : null; },
  get biomeNames() { return BIOMES.map((b) => b.name); },
  debug() {
    return { voices, biome: curBiome, bar: cur ? cur.bar : null, state: ctx ? ctx.state : 'none', error: lastErr ? String(lastErr.stack || lastErr) : null, buses: G, track: cur, sfx: { loaded: [...SFX.ready.keys()], beds: [...SFX.beds].map((b) => b.name + ':' + b.level.toFixed(3)) } };
  },
};

