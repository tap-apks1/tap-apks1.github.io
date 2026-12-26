'use strict';
// =====================================================================
//  File audio: SEMUA suara + musik dari file MP3 di folder audio/
//  (editable via MT Manager: ganti file, nama harus sama persis).
//  Daftar lengkap: audio/EDIT-AUDIO.txt
// =====================================================================
const AU = {
  ctx: null, master: null, musicBus: null, sfxBus: null, verb: null, mode: 'none',
  vol: { master: 0.8, music: 0.5, sfx: 0.8 },
  buf: {}, loading: {}, musicSrc: {}, musicGain: {}, musicEpoch: {}, musicSync: null,
  FILES: ['anvil','boss-roar','bounce','burrow','buy','chest','clank','clear','combo','crawl','deny','dodge','door-close','door-open','dry-fire','elite','emerge','escape','explosion','footstep','footstep-run','fuse','gas-tick','gen-down','gen-hit','gen-hum','headshot','heartbeat','hit','hurt','kick','kick-hit','jump','kill','knife','knife-hit','land','leap','leap-warn','legend','lift','music-boss','music-calm','music-combat','music-title','mythic','perk','pickup-ammo','pickup-hp','pin','power-on','refund','reload-a','reload-b','ricochet','rumble','scream','scream-wind','shield-hit','shock','shot-arc','shot-dmr','shot-launcher','shot-lmg','shot-mythic','shot-pistol','shot-rail','shot-revolver','shot-rifle','shot-shotgun','shot-smg','slam','splat','split','sting-lose','sting-win','surge','swap','ui-move','ui-ok','vent','zap','zombie-attack','zombie-groan','zombie-rise','zombie-spit'],
  init() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    const c = this.ctx = new AC();
    this.master = c.createGain();
    // Mastering premium: EQ + limiter, anti pecah saat banyak suara bareng
    try { const eq1=c.createBiquadFilter(); eq1.type='lowshelf'; eq1.frequency.value=110; eq1.gain.value=2.2;
      const eq2=c.createBiquadFilter(); eq2.type='peaking'; eq2.frequency.value=340; eq2.Q.value=0.8; eq2.gain.value=-1.6;
      const eq3=c.createBiquadFilter(); eq3.type='highshelf'; eq3.frequency.value=7500; eq3.gain.value=2.0;
      const lim=c.createDynamicsCompressor(); lim.threshold.value=-3; lim.knee.value=0; lim.ratio.value=20; lim.attack.value=0.002; lim.release.value=0.12;
      this.master.connect(eq1); eq1.connect(eq2); eq2.connect(eq3); eq3.connect(lim); lim.connect(c.destination);
    } catch(e){ this.master.connect(c.destination); }
    const comp = c.createDynamicsCompressor(); comp.threshold.value = -16; comp.knee.value=18; comp.ratio.value = 3.5; comp.attack.value=0.004; comp.release.value=0.18; comp.connect(this.master);
    this.sfxBus = c.createGain(); this.sfxBus.connect(comp);
    this.musicBus = c.createGain(); this.musicBus.connect(comp);
    // Ruang horor: convolution reverb stereo (IR dibuat saat runtime)
    try {
      const irLen = Math.floor(c.sampleRate * 1.7), ir = c.createBuffer(2, irLen, c.sampleRate);
      for (let ch = 0; ch < 2; ch++) { const d = ir.getChannelData(ch); let lp = 0;
        for (let i = 0; i < irLen; i++) { const w = (Math.random() * 2 - 1) * Math.exp(-i / irLen * 4.2); lp += 0.22 * (w - lp); d[i] = lp * 1.6; } }
      this.verb = c.createConvolver(); this.verb.buffer = ir;
      const vg = c.createGain(); vg.gain.value = 0.24;
      this.verb.connect(vg); vg.connect(comp);
      // Early reflection stereo: pantulan dinding ruangan horor
      try { const dl=c.createDelay(0.2); dl.delayTime.value=0.037; const fb=c.createGain(); fb.gain.value=0.28;
        const wet=c.createGain(); wet.gain.value=0.12; const lp=c.createBiquadFilter(); lp.type='lowpass'; lp.frequency.value=3800;
        this.echo=c.createGain(); this.echo.connect(dl); dl.connect(lp); lp.connect(fb); fb.connect(dl); lp.connect(wet); wet.connect(comp);
      } catch(e){ this.echo=null; }
    } catch (e) { this.verb = null; }
    this.applyVol();
    for (const n of this.FILES) if (!n.startsWith('music-')) this.load(n); // musik 160dtk dimuat saat mode aktif saja, anti OOM
    if (this.mode !== 'none') this.setMode(this.mode, true);
  },
  load(name) {
    if (this.buf[name] || this.loading[name]) return this.loading[name];
    const p = fetch('audio/' + name + '.mp3')
      .then(r => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); })
      .then(b => this.ctx.decodeAudioData(b))
      .then(buf => { this.buf[name] = buf; if (name === 'music-' + this.mode) { if (this.musicSync && this.musicSync.mode===this.mode) this.syncMode(this.musicSync.mode,this.musicSync.epoch,true); else this.setMode(this.mode, true); } })
      .catch(() => {});
    this.loading[name] = p; return p;
  },
  applyVol() {
    if (!this.ctx) return;
    this.master.gain.value = this.vol.master; this.musicBus.gain.value = this.vol.music * 0.9; this.sfxBus.gain.value = this.vol.sfx;
  },
  ok() { return this.ctx && this.ctx.state === 'running'; },
  play(name, vol, rate, pan, lpFreq) {
    if (!this.ok()) return;
    const buf = this.buf[name];
    if (!buf) { this.load(name); return; }
    const c = this.ctx, s = c.createBufferSource(); s.buffer = buf;
    s.playbackRate.value = rate || (0.94 + Math.random() * 0.12);
    const g = c.createGain(); g.gain.value = Math.max(0, Math.min(1.5, vol == null ? 1 : vol));
    let out = g;
    if (lpFreq && c.createBiquadFilter) { const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = lpFreq; f.Q.value = 0.4; g.connect(f); out = f; }
    if (pan != null && c.createPanner) { // Spatial 3D HRTF: kiri/kanan + depan/belakang terasa di headset
      try { const p=c.createPanner(); p.panningModel='HRTF'; p.distanceModel='inverse'; p.refDistance=1.6; p.maxDistance=60; p.rolloffFactor=0.7;
        const px=Math.max(-0.95,Math.min(0.95,pan))*4, pz=-Math.sqrt(Math.max(0.4,16-px*px));
        if(p.positionX){p.positionX.value=px;p.positionY.value=0;p.positionZ.value=pz;} else p.setPosition(px,0,pz);
        out.connect(p); out=p;
      } catch(e){ if(c.createStereoPanner){const p=c.createStereoPanner();p.pan.value=Math.max(-0.9,Math.min(0.9,pan));out.connect(p);out=p;} }
    } else if (pan != null && c.createStereoPanner) { const p = c.createStereoPanner(); p.pan.value = Math.max(-0.9, Math.min(0.9, pan)); out.connect(p); out = p; }
    s.connect(g); out.connect(this.sfxBus);
    if (this.verb) { const send = c.createGain(); send.gain.value = pan!=null?0.42:0.30; out.connect(send); send.connect(this.verb); }
    if (this.echo) { const es = c.createGain(); es.gain.value = 0.35; out.connect(es); es.connect(this.echo); }
    // Ducking: musik turun sesaat saat tembakan/ledakan/boss, SFX tetap jelas
    if (/^(shot-|explosion|boss-roar|scream)/.test(name) && this.musicBus) { try{ const t=c.currentTime, mg=this.musicBus.gain;
      mg.cancelScheduledValues(t); mg.setTargetAtTime(this.vol.music*0.45,t,0.015); mg.setTargetAtTime(this.vol.music*0.9,t+0.22,0.28); }catch(e){} }
    s.start();
  },
  // Posisi suara di dunia -> pan stereo relatif arah hadap pemain
  panAt(x, z) {
    try { const P = G.P, dx = x - P.x, dz = z - P.z, d = Math.hypot(dx, dz) || 1;
      return Math.max(-0.9, Math.min(0.9, (dx * Math.cos(P.yaw) - dz * Math.sin(P.yaw)) / d)); }
    catch (e) { return 0; }
  },
  // ---------------- weapons ----------------
  shot(kind, mythic) { this.play('shot-' + kind, 1); if (mythic) this.play('shot-mythic', 0.7); },
  dryFire() { this.play('dry-fire'); },
  reloadA() { this.play('reload-a'); },
  reloadB() { this.play('reload-b'); },
  swap() { this.play('swap'); },
  knife() { this.play('knife'); },
  knifeHit() { this.play('knife-hit'); },
  clank() { this.play('clank'); },
  // ---------------- impacts ----------------
  hit() { this.play('hit'); },
  headshot() { this.play('headshot'); },
  kill() { this.play('kill'); },
  ricochet() { this.play('ricochet'); },
  explosion(near, pan, lp) { this.play('explosion', 0.3 + 0.7 * (near == null ? 1 : near), null, pan, lp); },
  // Suara posisi dunia generik (teman online): volume+pan kiri/kanan+redaman jarak
  at(name, x, z, scale, maxD, fall) { try { const P = G.P, d = Math.hypot(x - P.x, z - P.z); if (d > (maxD || 26)) return;
    const vol = Math.min(1.25, (scale || 1) / (1 + d * (fall || 0.3))); if (vol < 0.025) return;
    this.play(name, vol, 0.92 + Math.random() * 0.16, this.panAt(x, z), Math.max(500, 10000 / (1 + d * 0.45))); } catch (e) {} },
  shotAt(kind, mythic, x, z) { this.at('shot-' + kind, x, z, 1.2, 44, 0.15); if (mythic) this.at('shot-mythic', x, z, 0.85, 44, 0.15); },
  doorAt(close, x, z) { this.at(close ? 'door-close' : 'door-open', x, z, 1.0, 34, 0.20); },
  kickAt(x, z, hit) { this.at('kick', x, z, 0.95, 24, 0.28); if (hit) this.at('kick-hit', x, z, 1.0, 24, 0.28); },
  knifeAt(x, z) { this.at('knife', x, z, 0.8, 20, 0.32); },
  reloadAt(stage, x, z) { this.at(stage === 'b' ? 'reload-b' : 'reload-a', x, z, 0.85, 22, 0.30); },
  pinAt(x, z) { this.at('pin', x, z, 0.9, 24, 0.28); },
  bounceAt(x, z, impact) { this.at('bounce', x, z, Math.min(1, 0.45 + (impact || 2) * 0.14), 26, 0.30); },
  // ---------------- zombies ----------------
  groan(vol, pitch, pan) { if (vol >= 0.03) this.play('zombie-groan', Math.min(1, vol), (pitch || 1) * (0.85 + Math.random() * 0.35), pan); },
  zAttack(vol, pan) { this.play('zombie-attack', Math.min(1, vol == null ? 1 : vol), null, pan); },
  spit(vol, pan) { this.play('zombie-spit', Math.min(1, vol == null ? 1 : vol), null, pan); },
  splat() { this.play('splat'); },
  rise(vol, pan) { if (vol >= 0.03) this.play('zombie-rise', Math.min(1, vol), null, pan); },
  fuse() { this.play('fuse'); },
  bossRoar() { this.play('boss-roar'); },
  // ---------------- player / ui ----------------
  hurt() { this.play('hurt'); },
  pickup(kind) { this.play(kind === 'hp' ? 'pickup-hp' : 'pickup-ammo'); },
  buy() { this.play('buy'); },
  deny() { this.play('deny'); },
  anvil() { this.play('anvil'); },
  mythic() { this.play('mythic'); },
  perk() { this.play('perk'); },
  door(close) { this.play(close ? 'door-close' : 'door-open'); },
  clear() { this.play('clear'); },
  uiMove() { this.play('ui-move'); },
  uiOk() { this.play('ui-ok'); },
  lift() { this.play('lift'); },
  kick() { this.play('kick'); },
  kickHit() { this.play('kick-hit'); },
  slam() { this.play('slam'); },
  dodge() { this.play('dodge'); },
  pin() { this.play('pin'); },
  bounce() { this.play('bounce'); },
  combo(n) { this.play('combo', 0.8, Math.pow(2, Math.min(10, n || 0) / 12)); },
  shieldHit() { this.play('shield-hit'); },
  elite() { this.play('elite'); },
  leapWarn(v, pan) { this.play('leap-warn', Math.min(1, v == null ? 1 : v), null, pan); },
  leap(pan) { this.play('leap', 1, null, pan); },
  land(v) { this.play('land', Math.min(1, v == null ? 1 : v)); },
  jump(v) { this.play('jump', Math.min(1, v == null ? 0.85 : v)); },
  // Jump/landing posisi dunia (teman online + enemy): volume+pan+redaman jarak
  jumpAt(x, z, scale) { try { const P = G.P, d = Math.hypot(x - P.x, z - P.z); if (d > 24) return;
    const vol = Math.min(1, (scale || 0.9) / (1 + d * 0.34)); if (vol < 0.03) return;
    this.play('jump', vol, 0.9 + Math.random() * 0.2, this.panAt(x, z), Math.max(600, 9000 / (1 + d * 0.5))); } catch (e) {} },
  landAt(x, z, scale) { try { const P = G.P, d = Math.hypot(x - P.x, z - P.z); if (d > 26) return;
    const vol = Math.min(1, (scale || 1) / (1 + d * 0.30)); if (vol < 0.03) return;
    this.play('land', vol, 0.88 + Math.random() * 0.2, this.panAt(x, z), Math.max(500, 9000 / (1 + d * 0.5))); } catch (e) {} },
  screamWind(v, pan) { this.play('scream-wind', Math.min(1, v == null ? 1 : v), null, pan); },
  scream(v, pan) { this.play('scream', Math.min(1, v == null ? 1 : v), null, pan); },
  burrow(v, pan) { this.play('burrow', Math.min(1, v == null ? 1 : v), null, pan); },
  rumble() { this.play('rumble'); },
  emerge() { this.play('emerge'); },
  refund() { this.play('refund'); },
  genHum() { this.play('gen-hum'); },
  genHit() { this.play('gen-hit'); },
  genDown() { this.play('gen-down'); },
  surge() { this.play('surge'); },
  zap() { this.play('zap'); },
  escape() { this.play('escape'); },
  chest() { this.play('chest'); },
  vent() { this.play('vent'); },
  powerOn() { this.play('power-on'); },
  gasTick() { this.play('gas-tick'); },
  split() { this.play('split'); },
  shock() { this.play('shock'); },
  legend() { this.play('legend'); },
  crawl() { this.play('crawl'); },
  heartbeat() { this.play('heartbeat'); },
  footstep(run) { this._stepSide = -(this._stepSide || 0.12); this.play(run ? 'footstep-run' : 'footstep', run ? 0.8 : 0.55, null, this._stepSide); },
  // Langkah musuh/zombie: volume + redaman + pan menurut jarak & arah
  footstepAt(x, z, run, scale) {
    try { const P = G.P, d = Math.hypot(x - P.x, z - P.z); if (d > 26) return;
      const vol = Math.min(1, (scale || 1) / (1 + d * 0.38));
      if (vol < 0.025) return;
      const lp = Math.max(500, 9000 / (1 + d * 0.55));
      this.play(run ? 'footstep-run' : 'footstep', vol, 0.82 + Math.random() * 0.22, this.panAt(x, z), lp);
    } catch (e) {}
  },
  sting(win) { this.play(win ? 'sting-win' : 'sting-lose'); },
  // ---------------- music (file loop, crossfade per mode) ----------------
  setMode(m, force) {
    if (!force && this.mode === m) return;
    this.mode = m;
    if (!this.ctx) return;
    const c = this.ctx, t = c.currentTime;
    for (const mode of ['title', 'calm', 'combat', 'boss']) {
      const name = 'music-' + mode;
      if (mode === m) {
        if (!this.musicSrc[mode] && this.buf[name]) {
          const s = c.createBufferSource(); s.buffer = this.buf[name]; s.loop = true;
          const g = c.createGain(); g.gain.value = 0; s.connect(g); g.connect(this.musicBus); s.start();
          s._ctxStart=c.currentTime; s._offset=0; this.musicEpoch[mode]=Date.now();
          this.musicSrc[mode] = s; this.musicGain[mode] = g;
        }
        if (this.musicGain[mode]) { this.musicGain[mode].gain.cancelScheduledValues(t); this.musicGain[mode].gain.setTargetAtTime(1, t, 0.8); }
        else this.load(name);
      } else if (this.musicGain[mode]) {
        this.musicGain[mode].gain.cancelScheduledValues(t); this.musicGain[mode].gain.setTargetAtTime(0, t, 0.8);
      }
    }
  },
  // Sinkron musik co-op: host kirim mode + epoch mulai track; guest restart
  // di offset yang sama bila mode beda / drift >0,45 dtk (cek berkala).
  syncMode(m, epoch, force) {
    if (!m || m==='none') { this.musicSync=null; this.setMode('none',true); return; }
    this.musicSync={mode:m,epoch:epoch||Date.now()};
    if (!this.ctx) { this.mode=m; return; }
    const name='music-'+m, buf=this.buf[name];
    if (!buf) { this.mode=m; this.load(name); return; }
    const c=this.ctx, dur=buf.duration||1;
    const want=(((Date.now()-(epoch||Date.now()))/1000)%dur+dur)%dur;
    const cur=this.musicSrc[m];
    let drift=999;
    if (cur) { const have=(((c.currentTime-(cur._ctxStart||c.currentTime))+(cur._offset||0))%dur+dur)%dur;
      drift=Math.abs(have-want); drift=Math.min(drift,dur-drift); }
    if (!force && this.mode===m && cur && drift<=0.45) return;
    this.mode=m;
    for (const mode of ['title','calm','combat','boss']) {
      if (mode!==m && this.musicGain[mode]) { const g=this.musicGain[mode]; g.gain.cancelScheduledValues(c.currentTime); g.gain.setTargetAtTime(0,c.currentTime,0.35); }
    }
    if (cur) { try{cur.stop();}catch(e){} }
    const src=c.createBufferSource(); src.buffer=buf; src.loop=true;
    const g=this.musicGain[m]||c.createGain(); if(!this.musicGain[m]) g.connect(this.musicBus);
    g.gain.cancelScheduledValues(c.currentTime); g.gain.setTargetAtTime(1,c.currentTime,0.35);
    src.connect(g); src._ctxStart=c.currentTime; src._offset=want; src.start(0,want);
    this.musicSrc[m]=src; this.musicGain[m]=g; this.musicEpoch[m]=epoch||Date.now();
  },
};
