// Realistic Procedural Foley & Cozy Festive Sound Engine (Web Audio API)
// Every room object & event has its own distinct, realistic sound — zero recycled chimes!

export class SoundEngine {
  constructor() {
    this.ctx = null;
    this.enabled = true;
    this.noiseBuffer = null;
    this.fireplaceNodes = null;
    this.crackleTimer = null;
    this.playingMelody = false;
    this.melodyTimers = [];
    this.introPlaying = false;
    this.introTimers = [];
    this.introMasterGain = null;
  }

  isEnabled() {
    return this.enabled;
  }

  isContextRunning() {
    return !!this.ctx && this.ctx.state === 'running';
  }

  setEnabled(val) {
    this.enabled = !!val;
    if (!this.enabled) {
      this.stopFireplaceAmbience();
      this.stopMusicBox();
      this.stopIntroJingleBells(0.18);
    }
  }

  _ensureCtx() {
    if (!this.enabled) return null;
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      this.ctx = new AC();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    if (!this.noiseBuffer && this.ctx) {
      const len = this.ctx.sampleRate * 2;
      const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
      this.noiseBuffer = buf;
    }
    return this.ctx;
  }

  // ---------- 1. REALISTIC FIREWORK / FIRECRACKER (Whistle + Deep Boom + Crisp Crackle!) ----------
  playFireworkPop() {
    const ctx = this._ensureCtx();
    if (!ctx || !this.noiseBuffer) return;
    const now = ctx.currentTime;

    // A. Brief rising firework shell whistle
    const whistle = ctx.createOscillator();
    const wGain = ctx.createGain();
    whistle.type = 'sine';
    whistle.frequency.setValueAtTime(620 + Math.random() * 240, now);
    whistle.frequency.exponentialRampToValueAtTime(1480 + Math.random() * 350, now + 0.16);
    wGain.gain.setValueAtTime(0.0001, now);
    wGain.gain.linearRampToValueAtTime(0.025, now + 0.04);
    wGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.17);
    whistle.connect(wGain).connect(ctx.destination);
    whistle.start(now);
    whistle.stop(now + 0.18);

    // B. Deep explosive firework shell BOOM
    const boomTime = now + 0.14;
    const sub = ctx.createOscillator();
    const subGain = ctx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(118, boomTime);
    sub.frequency.exponentialRampToValueAtTime(34, boomTime + 0.28);
    subGain.gain.setValueAtTime(0.24, boomTime);
    subGain.gain.exponentialRampToValueAtTime(0.0001, boomTime + 0.34);
    sub.connect(subGain).connect(ctx.destination);
    sub.start(boomTime);
    sub.stop(boomTime + 0.36);

    // Filtered noise detonation blast
    const blast = ctx.createBufferSource();
    blast.buffer = this.noiseBuffer;
    const blastFilter = ctx.createBiquadFilter();
    blastFilter.type = 'lowpass';
    blastFilter.frequency.setValueAtTime(1850, boomTime);
    blastFilter.frequency.exponentialRampToValueAtTime(240, boomTime + 0.42);
    const blastGain = ctx.createGain();
    blastGain.gain.setValueAtTime(0.22, boomTime);
    blastGain.gain.exponentialRampToValueAtTime(0.0001, boomTime + 0.45);
    blast.connect(blastFilter).connect(blastGain).connect(ctx.destination);
    blast.start(boomTime);
    blast.stop(boomTime + 0.48);

    // C. Rapid firecracker snap-crackle sparklers tail (8 crisp micro-pops)
    for (let i = 0; i < 8; i++) {
      const snapT = boomTime + 0.14 + Math.random() * 0.48;
      const snap = ctx.createBufferSource();
      snap.buffer = this.noiseBuffer;
      const hp = ctx.createBiquadFilter();
      hp.type = 'bandpass';
      hp.frequency.setValueAtTime(2800 + Math.random() * 2800, snapT);
      hp.Q.setValueAtTime(2.4, snapT);
      const sg = ctx.createGain();
      sg.gain.setValueAtTime(0.07 + Math.random() * 0.06, snapT);
      sg.gain.exponentialRampToValueAtTime(0.0001, snapT + 0.028);
      snap.connect(hp).connect(sg).connect(ctx.destination);
      snap.start(snapT, Math.random() * 1.2, 0.032);
    }
  }

  // ---------- 2. REALISTIC LAMP / CHANDELIER MECHANICAL SWITCH CLICK ----------
  playLightSwitch(isOn = true) {
    const ctx = this._ensureCtx();
    if (!ctx || !this.noiseBuffer) return;
    const now = ctx.currentTime;

    // Crisp mechanical toggle click impulse
    const click = ctx.createBufferSource();
    click.buffer = this.noiseBuffer;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(isOn ? 3200 : 2100, now);
    bp.Q.setValueAtTime(3.2, now);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.22, now);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.018);
    click.connect(bp).connect(g).connect(ctx.destination);
    click.start(now, Math.random(), 0.022);

    // Secondary plastic housing clack 10ms later
    const osc = ctx.createOscillator();
    const og = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(isOn ? 920 : 620, now + 0.008);
    osc.frequency.exponentialRampToValueAtTime(isOn ? 420 : 280, now + 0.024);
    og.gain.setValueAtTime(0.08, now + 0.008);
    og.gain.exponentialRampToValueAtTime(0.0001, now + 0.026);
    osc.connect(og).connect(ctx.destination);
    osc.start(now + 0.008);
    osc.stop(now + 0.03);
  }

  // ---------- 3. REALISTIC HEARTH STOKE & KINDLING LOG THUD + FLAME WHOOSH + CRACKLES ----------
  playFireStoke(isKindling = false) {
    const ctx = this._ensureCtx();
    if (!ctx || !this.noiseBuffer) return;
    const now = ctx.currentTime;

    // Woody log/stick thud if tossing kindling
    if (isKindling) {
      const thud = ctx.createOscillator();
      const tg = ctx.createGain();
      thud.type = 'triangle';
      thud.frequency.setValueAtTime(165, now);
      thud.frequency.exponentialRampToValueAtTime(58, now + 0.09);
      tg.gain.setValueAtTime(0.20, now);
      tg.gain.exponentialRampToValueAtTime(0.0001, now + 0.11);
      thud.connect(tg).connect(ctx.destination);
      thud.start(now);
      thud.stop(now + 0.12);
    }

    // Warm rushing flame surge whoosh
    const whoosh = ctx.createBufferSource();
    whoosh.buffer = this.noiseBuffer;
    const lp = ctx.createBiquadFilter();
    lp.type = 'bandpass';
    lp.frequency.setValueAtTime(180, now);
    lp.frequency.exponentialRampToValueAtTime(580, now + 0.22);
    lp.frequency.exponentialRampToValueAtTime(150, now + 0.82);
    lp.Q.setValueAtTime(1.1, now);
    const wg = ctx.createGain();
    wg.gain.setValueAtTime(0.001, now);
    wg.gain.linearRampToValueAtTime(0.18, now + 0.16);
    wg.gain.exponentialRampToValueAtTime(0.0001, now + 0.85);
    whoosh.connect(lp).connect(wg).connect(ctx.destination);
    whoosh.start(now);
    whoosh.stop(now + 0.88);

    // Burst of 6 sharp wood-ember snaps
    for (let i = 0; i < 6; i++) {
      this._triggerSingleCrackle(now + 0.08 + i * 0.085 + Math.random() * 0.06, 0.11);
    }
  }

  // ---------- 4. REALISTIC CANDLE MATCH-LIGHT vs SOFT BLOW-OUT PUFF ----------
  playCandleSound(isLit = true) {
    const ctx = this._ensureCtx();
    if (!ctx || !this.noiseBuffer) return;
    const now = ctx.currentTime;

    if (isLit) {
      // Crisp match scratch + gentle flame ignite whoosh
      const scratch = ctx.createBufferSource();
      scratch.buffer = this.noiseBuffer;
      const bp = ctx.createBiquadFilter();
      bp.type = 'highpass';
      bp.frequency.setValueAtTime(2400, now);
      const sg = ctx.createGain();
      sg.gain.setValueAtTime(0.11, now);
      sg.gain.exponentialRampToValueAtTime(0.0001, now + 0.09);
      scratch.connect(bp).connect(sg).connect(ctx.destination);
      scratch.start(now, 0.2, 0.1);

      const ignite = ctx.createBufferSource();
      ignite.buffer = this.noiseBuffer;
      const lp = ctx.createBiquadFilter();
      lp.type = 'bandpass';
      lp.frequency.setValueAtTime(420, now + 0.06);
      lp.frequency.exponentialRampToValueAtTime(190, now + 0.34);
      const ig = ctx.createGain();
      ig.gain.setValueAtTime(0.001, now + 0.06);
      ig.gain.linearRampToValueAtTime(0.13, now + 0.12);
      ig.gain.exponentialRampToValueAtTime(0.0001, now + 0.38);
      ignite.connect(lp).connect(ig).connect(ctx.destination);
      ignite.start(now + 0.06, 0.4, 0.35);
    } else {
      // Soft breath puff blowing out candles
      const puff = ctx.createBufferSource();
      puff.buffer = this.noiseBuffer;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(920, now);
      bp.frequency.exponentialRampToValueAtTime(420, now + 0.28);
      bp.Q.setValueAtTime(1.5, now);
      const pg = ctx.createGain();
      pg.gain.setValueAtTime(0.001, now);
      pg.gain.linearRampToValueAtTime(0.12, now + 0.05);
      pg.gain.exponentialRampToValueAtTime(0.0001, now + 0.30);
      puff.connect(bp).connect(pg).connect(ctx.destination);
      puff.start(now, 0.1, 0.32);
    }
  }

  // ---------- 5. REALISTIC SLEIGH-BELL STOCKING JINGLE ----------
  playStockingJingle() {
    const ctx = this._ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const partials = [3120, 3890, 4650, 5820, 6710];
    for (let burst = 0; burst < 3; burst++) {
      const bt = now + burst * 0.11;
      partials.forEach((freq) => {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq + (Math.random() - 0.5) * 140, bt);
        g.gain.setValueAtTime(0.0001, bt);
        g.gain.linearRampToValueAtTime(0.024, bt + 0.006);
        g.gain.exponentialRampToValueAtTime(0.0001, bt + 0.16);
        osc.connect(g).connect(ctx.destination);
        osc.start(bt);
        osc.stop(bt + 0.18);
      });
    }
  }

  // ---------- 6. REALISTIC WRAPPING PAPER RUSTLE ----------
  playGiftRustle() {
    const ctx = this._ensureCtx();
    if (!ctx || !this.noiseBuffer) return;
    const now = ctx.currentTime;
    for (let i = 0; i < 4; i++) {
      const t = now + i * 0.055;
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const hp = ctx.createBiquadFilter();
      hp.type = 'bandpass';
      hp.frequency.setValueAtTime(3400 + i * 450, t);
      hp.Q.setValueAtTime(1.8, t);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(0.10, t + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.075);
      src.connect(hp).connect(g).connect(ctx.destination);
      src.start(t, Math.random(), 0.085);
    }
  }

  // ---------- 7. REALISTIC COCOA MUG CERAMIC CLINK + STEAM HISS ----------
  playCocoaSip() {
    const ctx = this._ensureCtx();
    if (!ctx || !this.noiseBuffer) return;
    const now = ctx.currentTime;

    // Warm ceramic saucer clink
    const clink = ctx.createOscillator();
    const cg = ctx.createGain();
    clink.type = 'sine';
    clink.frequency.setValueAtTime(2180, now);
    cg.gain.setValueAtTime(0.06, now);
    cg.gain.exponentialRampToValueAtTime(0.0001, now + 0.09);
    clink.connect(cg).connect(ctx.destination);
    clink.start(now);
    clink.stop(now + 0.1);

    // Gentle airy rising steam hiss
    const steam = ctx.createBufferSource();
    steam.buffer = this.noiseBuffer;
    const hp = ctx.createBiquadFilter();
    hp.type = 'bandpass';
    hp.frequency.setValueAtTime(1800, now + 0.05);
    hp.Q.setValueAtTime(2.0, now + 0.05);
    const sg = ctx.createGain();
    sg.gain.setValueAtTime(0.001, now + 0.05);
    sg.gain.linearRampToValueAtTime(0.045, now + 0.18);
    sg.gain.exponentialRampToValueAtTime(0.0001, now + 0.65);
    steam.connect(hp).connect(sg).connect(ctx.destination);
    steam.start(now + 0.05, 0.3, 0.65);
  }

  // ---------- 8. REALISTIC WINTER WIND GUST OUTSIDE WINDOW ----------
  playWinterWind() {
    const ctx = this._ensureCtx();
    if (!ctx || !this.noiseBuffer) return;
    const now = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(340, now);
    bp.frequency.exponentialRampToValueAtTime(780, now + 0.45);
    bp.frequency.exponentialRampToValueAtTime(280, now + 1.25);
    bp.Q.setValueAtTime(4.5, now);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.10, now + 0.35);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 1.3);
    src.connect(bp).connect(g).connect(ctx.destination);
    src.start(now, 0, 1.35);
  }

  // ---------- 9. REALISTIC GINGERBREAD COOKIE CRUNCH ----------
  playCookieCrunch() {
    const ctx = this._ensureCtx();
    if (!ctx || !this.noiseBuffer) return;
    const now = ctx.currentTime;
    for (let i = 0; i < 5; i++) {
      const t = now + i * 0.032 + Math.random() * 0.015;
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(1600 + Math.random() * 1800, t);
      bp.Q.setValueAtTime(1.4, t);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.11, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.035);
      src.connect(bp).connect(g).connect(ctx.destination);
      src.start(t, Math.random(), 0.04);
    }
  }

  // ---------- 10. CONTINUOUS SUBTLE CRACKLING FIREPLACE AMBIENCE ----------
  startFireplaceAmbience() {
    const ctx = this._ensureCtx();
    if (!ctx || !this.noiseBuffer || this.fireplaceNodes) return;

    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    src.loop = true;

    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(135, ctx.currentTime);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, ctx.currentTime);
    gain.gain.linearRampToValueAtTime(0.042, ctx.currentTime + 1.2);

    src.connect(lp).connect(gain).connect(ctx.destination);
    src.start();
    this.fireplaceNodes = { src, gain };

    const scheduleCrackle = () => {
      if (!this.fireplaceNodes || !this.enabled) return;
      const delay = 420 + Math.random() * 1450;
      this.crackleTimer = window.setTimeout(() => {
        if (this.ctx && this.enabled && this.fireplaceNodes) {
          this._triggerSingleCrackle(this.ctx.currentTime, 0.035 + Math.random() * 0.035);
        }
        scheduleCrackle();
      }, delay);
    };
    scheduleCrackle();
  }

  stopFireplaceAmbience() {
    if (this.crackleTimer) {
      window.clearTimeout(this.crackleTimer);
      this.crackleTimer = null;
    }
    if (this.fireplaceNodes) {
      try {
        this.fireplaceNodes.src.stop();
        this.fireplaceNodes.src.disconnect();
      } catch { /* ignore */ }
      this.fireplaceNodes = null;
    }
  }

  _triggerSingleCrackle(time, vol = 0.05) {
    if (!this.ctx || !this.noiseBuffer) return;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const hp = this.ctx.createBiquadFilter();
    hp.type = 'bandpass';
    hp.frequency.setValueAtTime(2200 + Math.random() * 2600, time);
    hp.Q.setValueAtTime(2.6, time);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(vol, time);
    g.gain.exponentialRampToValueAtTime(0.0001, time + 0.022);
    src.connect(hp).connect(g).connect(this.ctx.destination);
    src.start(time, Math.random() * 1.4, 0.028);
  }

  // ---------- 11. ORNAMENT GLASS BELLS & BIG STAR FINALE ----------
  playOrnamentChime(progress01 = 0.5) {
    const ctx = this._ensureCtx();
    if (!ctx) return;
    const scale = [
      261.63, 293.66, 329.63, 392.0, 440.0,
      523.25, 587.33, 659.25, 783.99, 880.0,
      1046.5, 1174.66
    ];
    const idx = Math.min(scale.length - 1, Math.max(0, Math.round(progress01 * (scale.length - 1))));
    const baseFreq = scale[idx];
    const now = ctx.currentTime;
    this._bellNote(ctx, baseFreq, now, 0.55, 0.11);
    this._bellNote(ctx, baseFreq * 1.5, now + 0.055, 0.42, 0.055);
  }

  playStarChord() {
    const ctx = this._ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, i) => {
      this._bellNote(ctx, f, now + i * 0.075, 1.15, 0.11);
    });
  }

  playSparkle() {
    const ctx = this._ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    this._bellNote(ctx, 1046.5, now, 0.22, 0.05);
    this._bellNote(ctx, 1318.5, now + 0.045, 0.26, 0.045);
  }

  _bellNote(ctx, freq, startTime, duration, volume) {
    const osc = ctx.createOscillator();
    const overtone = ctx.createOscillator();
    const gain = ctx.createGain();
    const overGain = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, startTime);
    overtone.type = 'triangle';
    overtone.frequency.setValueAtTime(freq * 2, startTime);
    overGain.gain.setValueAtTime(0.18, startTime);

    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.exponentialRampToValueAtTime(volume, startTime + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

    osc.connect(gain);
    overtone.connect(overGain).connect(gain);
    gain.connect(ctx.destination);

    osc.start(startTime);
    overtone.start(startTime);
    osc.stop(startTime + duration + 0.04);
    overtone.stop(startTime + duration + 0.04);
  }

  toggleMusicBox(onStateChange) {
    if (this.playingMelody) {
      this.stopMusicBox();
      onStateChange?.(false);
      return;
    }
    const ctx = this._ensureCtx();
    if (!ctx) return;

    this.playingMelody = true;
    onStateChange?.(true);

    const N = {
      G4: 392.0, A4: 440.0, B4: 493.88,
      C5: 523.25, D5: 587.33, E5: 659.25, F5: 698.46, G5: 783.99,
    };
    const melody = [
      [N.G4, 1], [N.C5, 1], [N.C5, 0.5], [N.D5, 0.5], [N.C5, 0.5], [N.B4, 0.5],
      [N.A4, 1], [N.A4, 1], [N.A4, 1],
      [N.D5, 1], [N.D5, 0.5], [N.E5, 0.5], [N.D5, 0.5], [N.C5, 0.5],
      [N.B4, 1], [N.G4, 1], [N.G4, 1],
      [N.E5, 1], [N.E5, 0.5], [N.F5, 0.5], [N.E5, 0.5], [N.D5, 0.5],
      [N.C5, 1], [N.A4, 1], [N.G4, 0.5], [N.G4, 0.5],
      [N.A4, 1], [N.D5, 1], [N.B4, 1], [N.C5, 2.2],
    ];

    const beatMs = 310;
    let offsetMs = 0;
    melody.forEach(([freq, beats]) => {
      const id = window.setTimeout(() => {
        if (!this.playingMelody || !this.enabled) return;
        const c = this._ensureCtx();
        if (!c) return;
        const now = c.currentTime;
        this._bellNote(c, freq, now, (beats * beatMs) / 1000 + 0.35, 0.11);
        this._bellNote(c, freq * 0.5, now, (beats * beatMs) / 1000 + 0.25, 0.04);
      }, offsetMs);
      this.melodyTimers.push(id);
      offsetMs += beats * beatMs;
    });

    const endId = window.setTimeout(() => {
      this.playingMelody = false;
      onStateChange?.(false);
    }, offsetMs + 450);
    this.melodyTimers.push(endId);
  }

  stopMusicBox() {
    this.playingMelody = false;
    this.melodyTimers.forEach((id) => window.clearTimeout(id));
    this.melodyTimers = [];
  }

  // ---------- 12. FESTIVE INTRO SCORE: "JINGLE BELLS" (Celesta + Warm Harmony + Sleigh Bells) ----------
  async startIntroJingleBells() {
    if (!this.enabled) return false;
    if (this.introPlaying) return this.isContextRunning();

    const ctx = this._ensureCtx();
    if (!ctx) return false;

    if (ctx.state === 'suspended') {
      // Race resume() with a short timeout because Chromium keeps resume() pending until a user gesture
      await Promise.race([
        ctx.resume().catch(() => {}),
        new Promise((resolve) => window.setTimeout(resolve, 120)),
      ]);
    }

    if (ctx.state !== 'running' || !this.enabled) {
      return false;
    }

    this.introPlaying = true;

    const master = ctx.createGain();
    master.gain.setValueAtTime(0.0001, ctx.currentTime);
    master.gain.linearRampToValueAtTime(0.95, ctx.currentTime + 0.14);
    master.connect(ctx.destination);
    this.introMasterGain = master;

    // Iconic "Jingle Bells" chorus in C major (celesta melody + warm bass pad)
    const N = {
      G2: 98.0, C3: 130.81, D3: 146.83, F3: 174.61, G3: 196.0, C4: 261.63,
      C5: 523.25, D5: 587.33, E5: 659.25, F5: 698.46, G5: 783.99,
    };

    // [melodyFreq, beats, optionalBassFreq]
    const score = [
      // "Jin-gle bells,"
      [N.E5, 1, N.C3], [N.E5, 1, null], [N.E5, 2, N.G3],
      // "jin-gle bells,"
      [N.E5, 1, N.C3], [N.E5, 1, null], [N.E5, 2, N.G3],
      // "jin-gle all the way!"
      [N.E5, 1, N.C3], [N.G5, 1, null], [N.C5, 1.5, N.G3], [N.D5, 0.5, null],
      [N.E5, 4, N.C3],
      // "Oh what fun it is to ride..." (plays gently if intro is still transitioning)
      [N.F5, 1, N.F3], [N.F5, 1, null], [N.F5, 1.5, N.C4], [N.F5, 0.5, null],
      [N.F5, 1, N.C3], [N.E5, 1, null], [N.E5, 1, N.G3], [N.E5, 0.5, null], [N.E5, 0.5, null],
      [N.E5, 1, N.G2], [N.D5, 1, null], [N.D5, 1, N.D3], [N.E5, 1, null],
      [N.D5, 2, N.G3], [N.G5, 2, N.G3],
    ];

    const beatSec = 0.295; // ~203 BPM crisp holiday bounce (~4.7s for "Jingle bells... all the way!")
    const beatMs = beatSec * 1000;
    let offsetBeats = 0;

    // Schedule melody & warm harmony notes
    score.forEach(([freq, beats, bass]) => {
      const delayMs = Math.round(offsetBeats * beatMs);
      const id = window.setTimeout(() => {
        if (!this.introPlaying || !this.enabled || !this.ctx || !this.introMasterGain) return;
        const now = this.ctx.currentTime;
        const dur = beats * beatSec + 0.36;
        this._celestaNote(this.ctx, this.introMasterGain, freq, now, dur, 0.125);
        // Gentle octave shimmer on accented long notes
        if (beats >= 2) {
          this._celestaNote(this.ctx, this.introMasterGain, freq * 2, now + 0.02, dur * 0.75, 0.032);
        }
        if (bass) {
          this._warmPadNote(this.ctx, this.introMasterGain, bass, now, Math.max(0.75, beats * beatSec * 1.4), 0.055);
          this._warmPadNote(this.ctx, this.introMasterGain, bass * 1.5, now, Math.max(0.65, beats * beatSec * 1.25), 0.032);
        }
      }, delayMs);
      this.introTimers.push(id);
      offsetBeats += beats;
    });

    // Schedule crisp rhythmic sleigh bells on every beat (strong-light-medium-light feel!)
    const totalBeats = Math.ceil(offsetBeats);
    for (let b = 0; b < totalBeats; b++) {
      const delayMs = Math.round(b * beatMs);
      const accent = b % 2 === 0 ? 1.0 : 0.62;
      const id = window.setTimeout(() => {
        if (!this.introPlaying || !this.enabled || !this.ctx || !this.introMasterGain) return;
        this._sleighBellShake(this.ctx, this.introMasterGain, this.ctx.currentTime, 0.022 * accent);
      }, delayMs);
      this.introTimers.push(id);
    }

    // Auto-clean once the full phrase completes
    const endId = window.setTimeout(() => {
      this.stopIntroJingleBells(0.6);
    }, Math.round(offsetBeats * beatMs) + 700);
    this.introTimers.push(endId);

    return true;
  }

  stopIntroJingleBells(fadeSec = 0.65) {
    this.introPlaying = false;
    this.introTimers.forEach((id) => window.clearTimeout(id));
    this.introTimers = [];

    const master = this.introMasterGain;
    this.introMasterGain = null;
    if (master && this.ctx) {
      try {
        const now = this.ctx.currentTime;
        master.gain.cancelScheduledValues(now);
        master.gain.setValueAtTime(Math.max(0.0001, master.gain.value), now);
        master.gain.exponentialRampToValueAtTime(0.0001, now + Math.max(0.05, fadeSec));
        window.setTimeout(() => {
          try { master.disconnect(); } catch { /* ignore */ }
        }, Math.round(fadeSec * 1000) + 120);
      } catch {
        try { master.disconnect(); } catch { /* ignore */ }
      }
    }
  }

  _celestaNote(ctx, dest, freq, startTime, duration, volume) {
    const osc = ctx.createOscillator();
    const overtone = ctx.createOscillator();
    const shimmer = ctx.createOscillator();
    const gain = ctx.createGain();
    const overGain = ctx.createGain();
    const shimmerGain = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, startTime);

    overtone.type = 'triangle';
    overtone.frequency.setValueAtTime(freq * 2, startTime);
    overGain.gain.setValueAtTime(0.16, startTime);

    shimmer.type = 'sine';
    shimmer.frequency.setValueAtTime(freq * 3, startTime);
    shimmerGain.gain.setValueAtTime(0.05, startTime);

    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.linearRampToValueAtTime(volume, startTime + 0.008);
    gain.gain.exponentialRampToValueAtTime(volume * 0.42, startTime + Math.min(0.18, duration * 0.35));
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

    osc.connect(gain);
    overtone.connect(overGain).connect(gain);
    shimmer.connect(shimmerGain).connect(gain);
    gain.connect(dest);

    osc.start(startTime);
    overtone.start(startTime);
    shimmer.start(startTime);
    osc.stop(startTime + duration + 0.04);
    overtone.stop(startTime + duration + 0.04);
    shimmer.stop(startTime + duration + 0.04);
  }

  _warmPadNote(ctx, dest, freq, startTime, duration, volume) {
    const osc = ctx.createOscillator();
    const lp = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, startTime);
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(620, startTime);

    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.linearRampToValueAtTime(volume, startTime + 0.06);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

    osc.connect(lp).connect(gain).connect(dest);
    osc.start(startTime);
    osc.stop(startTime + duration + 0.04);
  }

  _sleighBellShake(ctx, dest, startTime, volume = 0.02) {
    const partials = [3420, 4280, 5190, 6340, 7250];
    partials.forEach((freq) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq + (Math.random() - 0.5) * 160, startTime);
      g.gain.setValueAtTime(0.0001, startTime);
      g.gain.linearRampToValueAtTime(volume * 0.55, startTime + 0.005);
      g.gain.exponentialRampToValueAtTime(0.0001, startTime + 0.13);
      osc.connect(g).connect(dest);
      osc.start(startTime);
      osc.stop(startTime + 0.15);
    });

    if (this.noiseBuffer) {
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(6400, startTime);
      bp.Q.setValueAtTime(2.6, startTime);
      const ng = ctx.createGain();
      ng.gain.setValueAtTime(0.0001, startTime);
      ng.gain.linearRampToValueAtTime(volume * 1.15, startTime + 0.008);
      ng.gain.exponentialRampToValueAtTime(0.0001, startTime + 0.09);
      src.connect(bp).connect(ng).connect(dest);
      src.start(startTime, Math.random() * 1.2, 0.1);
    }
  }
}

export const soundEngine = new SoundEngine();
