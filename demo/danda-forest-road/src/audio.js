// Self-contained Web Audio. Pitch is derived from firing intervals and wheel speed.
const TAU = 2 * Math.PI;
const random = () => Math.random() * 2 - 1;
const clamp = x => Math.max(0, Math.min(1, x));
const bike = { cylinders: 1, idle: 1540, base: 4200, redline: 8600, ratios: [1010, 690, 510, 387, 312] };
const truck = { cylinders: 4, idle: 815, base: 2100, redline: 4250, ratios: [580, 355, 235, 165, 128] };

const lc = { cylinders: 4, idle: 730, base: 1800, redline: 4300, ratios: [495, 318, 222, 169, 137, 108, 89, 73] };
const crf = { cylinders: 1, idle: 1450, base: 4600, redline: 9600, ratios: [1130, 735, 540, 422, 348, 291] };
const engines = {lc, crf, bike, truck,
  lc300:{cylinders:6,idle:690,base:2020,redline:4500,ratios:[512,340,250,188,149,123,105,89,78,69]},
  ranger:{cylinders:6,idle:835,base:2800,redline:6350,ratios:[512,345,266,214,179,143,121,106,91,79]},
  defender:{cylinders:6,idle:745,base:1990,redline:4900,ratios:[478,326,230,184,143,116,98,82]},
  gs:{cylinders:2,idle:1170,base:3600,redline:9000,ratios:[905,623,474,391,341,302]}
};

function gain(ctx, dest, value = 0) {
  const g = ctx.createGain();
  g.gain.value = value;
  g.connect(dest);
  return g;
}

function filter(ctx, dest, type, freq, q = 0) {
  const f = ctx.createBiquadFilter();
  f.type = type;
  f.frequency.value = freq;
  f.Q.value = q;
  f.connect(dest);
  return f;
}

function loop(ctx, dest, buffer, rate = 1) {
  const source = ctx.createBufferSource();
  source.buffer = buffer;
  source.loop = true;
  source.playbackRate.value = rate;
  source.connect(dest);
  source.start();
  return source;
}

// A four-stroke cylinder fires once every two turns. Wrap each pulse tail back
// into the loop, including the slight variation in timing between cylinders.
function exhaust(ctx, spec) {
  const single = spec.cylinders === 1;
  const count = single ? 52 : 104;
  const length = Math.round(ctx.sampleRate * count * 120 / (spec.cylinders * spec.base));
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  const gap = length / count;
  for (let n = 0; n < count; n++) {
    const offset = Math.round(gap * (n + 0.04 + random() * (single ? 0.024 : 0.009)));
    const level = 0.85 + 0.08 * random() - 0.07 * (n % spec.cylinders);
    for (let j = 0; j < 2 * gap; j++) {
      const t = j / gap, a = t * TAU;
      const body = Math.sin(a * (single ? 2.45 : 1.08)) * Math.exp(-3.1 * t);
      const pipe = Math.sin(a * (single ? 5.15 : 2.6)) * Math.exp(-5.3 * t);
      const crackle = (Math.sin(a * (single ? 10.4 : 4.9)) + 0.72 * random()) * Math.exp(-11 * t);
      data[(offset + j) % length] += level * (0.63 * body + 0.44 * pipe + 0.27 * crackle);
    }
  }
  return buffer;
}

// A broadband bed plus small, irregular stone transients in each tyre channel.
function noise(ctx, stones) {
  const buffer = ctx.createBuffer(2, Math.round(3.83 * ctx.sampleRate), ctx.sampleRate);
  for (let ch = 0; ch < 2; ch++) {
    const data = buffer.getChannelData(ch);
    let envelope = 0;
    const decay = Math.exp(-1 / (ctx.sampleRate * 0.003));
    for (let j = 0; j < data.length; j++) {
      if (stones && Math.random() < 60 / ctx.sampleRate) envelope = 0.65 * Math.random() ** 2;
      data[j] = random() * (stones ? 0.085 + envelope : 1);
      envelope *= decay;
    }
  }
  return buffer;
}

function bird(ctx, dest) {
  const pan = ctx.createStereoPanner();
  pan.pan.value = 0.74 * random();
  pan.connect(dest);
  const pitch = 2400 + 500 * random();
  const notes = 2 + Math.floor(Math.random() * 3);
  let at = ctx.currentTime;
  for (let i = 0; i < notes; i++) {
    const tone = ctx.createOscillator(), note = gain(ctx, pan);
    const len = 0.115 + random() * 0.035;
    const hz = pitch * (1 + random() * 0.08);
    tone.frequency.setValueAtTime(hz * 0.82, at);
    tone.frequency.exponentialRampToValueAtTime(hz, at + len * 0.32);
    tone.frequency.exponentialRampToValueAtTime(hz * (i % 2 ? 0.72 : 0.88), at + len);
    note.gain.setValueAtTime(0, at);
    note.gain.linearRampToValueAtTime(0.006 + 0.002 * random(), at + 0.025);
    note.gain.exponentialRampToValueAtTime(0.00001, at + len);
    tone.connect(note);
    tone.start(at);
    tone.stop(at + len + 0.01);
    at += len + 0.08 + 0.04 * random();
  }
}

export class Sound {
  constructor() {
    this.enabled = false;
    this.playing = false;
    this.lastHit = -1;
    this.nextBird = 4 + 2 * Math.random();
  }

  enable(on) {
    if (on && !this.ctx) {
      const Context = window.AudioContext || window.webkitAudioContext;
      if (!Context) return false;
      try {
        this.ctx = new Context();
      } catch {
        return false;
      }
    }
    const ctx = this.ctx;
    if (!ctx) return false;
    this.enabled = !!on;
    clearTimeout(this.suspendTimer);
    if (on) {
      // Resume within the user gesture, before doing any synthesis work.
      ctx.resume().catch(() => {});
      if (!this.main) this.init(ctx);
    } else if (this.main) {
      this.main.gain.setTargetAtTime(0, ctx.currentTime, 0.025);
      this.playing = false;
      this.suspendTimer = setTimeout(() => {
        if (!this.enabled) ctx.suspend().catch(() => {});
      }, 180);
    }
    return this.enabled;
  }

  init(ctx) {
    this.main = gain(ctx, ctx.destination);
    const out = filter(ctx, this.main, 'highpass', 32);
    this.exhaustFilter = filter(ctx, out, 'lowpass', 900);
    this.voices = Object.values(engines).map(spec => {
      const level = gain(ctx, this.exhaustFilter);
      const source = loop(ctx, level, exhaust(ctx, spec), spec.idle / spec.base);
      return { level, source, spec };
    });
    this.air = noise(ctx, false);
    this.wind = gain(ctx, out);
    this.trees = filter(ctx, this.wind, 'bandpass', 370, 0.6);
    loop(ctx, this.trees, this.air, 0.81);
    this.road = gain(ctx, out);
    this.dirt = filter(ctx, this.road, 'lowpass', 2400);
    this.tyres = loop(ctx, this.dirt, noise(ctx, true));
    this.rain = gain(ctx, out);
    this.splash = gain(ctx, out);
    this.current = gain(ctx, out);
    loop(ctx, filter(ctx, this.current, 'lowpass', 1600, .42), this.air, .87);
    loop(ctx, filter(ctx, this.current, 'bandpass', 380, .65), this.air, .71);
    loop(ctx, filter(ctx, this.rain, 'bandpass', 4200, 0.47), this.air, .69);
    this.spray = filter(ctx, this.splash, 'bandpass', 1300, 0.31);
    loop(ctx, this.spray, this.air, 1.21);
    this.thud = filter(ctx, out, 'lowpass', 510);
  }

  update({ type, speed = 0, throttle = 0, brake = 0, offroad = 0, weather = {}, river=0, water=0, mud=0, dt = 1 / 60, active }) {
    if (!this.enabled) return;
    const ctx = this.ctx, now = ctx.currentTime;
    if (this.playing !== !!active) {
      this.playing = !!active;
      this.main.gain.setTargetAtTime(active ? 0.8 : 0, now, 0.035);
    }
    if (!active) return;
    const voice = this.voices.find(v => v.spec === engines[type]);
    if (voice !== this.voice) {
      if (this.voice) this.voice.level.gain.setTargetAtTime(0, now, 0.045);
      this.voice = voice;
      this.gear = 0;
      this.shift = 0;
    }
    const { spec, source, level } = voice;
    const v = Math.abs(speed), gas = clamp(throttle), rough = clamp(offroad);
    const motion = clamp(v / 20);
    const shiftAt = spec.redline * (0.74 + 0.13 * gas);
    const lastGear = this.gear;
    if (speed < 0) this.gear = 0;
    else {
      while (this.gear < spec.ratios.length - 1 && v * spec.ratios[this.gear] > shiftAt) this.gear++;
      while (this.gear > 0 && v * spec.ratios[this.gear - 1] < 0.61 * spec.redline) this.gear--;
    }
    if (this.gear > lastGear) this.shift = 1;
    this.shift *= Math.exp(-dt / 0.10);
    const wheelRPM = v * spec.ratios[this.gear];
    const clutchRPM = spec.idle * (1 + gas * (spec.cylinders === 1 ? 1.14 : 0.82));
    const rpm = Math.min(spec.redline, Math.max(clutchRPM, wheelRPM) + gas * 0.038 * spec.redline);
    const rev = rpm / spec.redline;
    const drift = 1 + (0.013 + rough * 0.007) * Math.sin(now * 11) + 0.007 * Math.sin(now * 19.1);
    source.playbackRate.setTargetAtTime(rpm / spec.base * drift, now, 0.078);
    level.gain.setTargetAtTime((0.31 + 0.20 * rev + 0.34 * gas) * (1 - 0.47 * this.shift), now, 0.042);
    this.exhaustFilter.frequency.setTargetAtTime(570 + rev * 990 + gas * 1360, now, 0.06);

    const gust = 0.5 + 0.32 * Math.sin(now * 0.62) + 0.18 * Math.sin(now * 1.79);
    this.trees.frequency.setTargetAtTime(260 + 150 * gust + 340 * motion, now, 0.26);
    this.wind.gain.setTargetAtTime(0.036 + 0.024 * gust + 0.043 * motion ** 2, now, 0.18);
    const rolling = Math.sqrt(clamp(v / 11));
    const skid = clamp(+brake) * clamp(v / 6);
    this.current.gain.setTargetAtTime(river*(.16+.03*gust), now, .18);
    this.rain.gain.setTargetAtTime((weather.rain||0)*.13, now, .16);
    this.splash.gain.setTargetAtTime(rolling*(water*.46 + mud*.083 + .036*(weather.wet||0)), now, .043);
    this.spray.frequency.setTargetAtTime(410 + 1900*water + 840*motion, now, .04);
    this.road.gain.setTargetAtTime((1-.73*mud) * rolling * (0.27 + 0.20 * rough + 0.23 * skid), now, 0.046);
    this.dirt.frequency.setTargetAtTime(1250 + 2300 * motion + 1400 * skid, now, 0.085);
    this.tyres.playbackRate.setTargetAtTime(0.49 + 0.94 * motion, now, 0.068);

    this.nextBird -= dt;
    if (this.nextBird <= 0 && v < 8 && gas < 0.45 && !(weather.rain > .2)) {
      if (ctx.createStereoPanner) bird(ctx, this.main);
      this.nextBird = 12 + 18 * Math.random();
    }
  }

  hit() {
    if (!this.enabled || !this.playing) return;
    const ctx = this.ctx, now = ctx.currentTime;
    if (now - this.lastHit < 0.22) return;
    this.lastHit = now;
    const knock = ctx.createOscillator(), clack = ctx.createBufferSource();
    const shape = gain(ctx, this.thud);
    knock.frequency.setValueAtTime(132, now);
    knock.frequency.exponentialRampToValueAtTime(43, now + 0.14);
    knock.connect(shape);
    clack.buffer = this.air;
    clack.connect(shape);
    shape.gain.setValueAtTime(0, now);
    shape.gain.linearRampToValueAtTime(0.35, now + 0.004);
    shape.gain.exponentialRampToValueAtTime(0.0001, now + 0.31);
    knock.start(now);
    clack.start(now, Math.random() * 3);
    knock.stop(now + 0.32);
    clack.stop(now + 0.32);
  }
}
