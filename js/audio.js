'use strict';
// ============================================================
//  Sound: synthesized SFX + tiny music sequencer (no files)
// ============================================================
const N = m => 440 * Math.pow(2, (m - 69) / 12); // midi -> Hz

const TRACKS = {
  title: {
    bpm: 72, wave: 'triangle',
    chords: [[64, 67, 71], [60, 64, 67], [55, 59, 62, 67], [62, 66, 69]],
    arp: [0, null, 2, null, 4, null, 3, null, 1, null, 3, null, 5, null, 4, null],
    bass: ['r', null, null, null, null, null, null, null, '5', null, null, null, null, null, null, null],
    pad: true,
    lead: [[0, 83, 6], [8, 79, 8], [16, 76, 6], [24, 79, 8], [32, 74, 10], [44, 76, 4], [48, 78, 12]],
    leadWave: 'sine', leadVol: 0.05,
  },
  field: {
    bpm: 86, wave: 'triangle',
    chords: [[62, 66, 69], [59, 62, 66], [55, 59, 62], [57, 61, 64], [54, 57, 61], [55, 59, 62], [52, 55, 59], [57, 61, 64]],
    arp: [0, null, 1, null, 2, null, 3, null, 4, null, 3, null, 2, null, 1, null],
    bass: ['r', null, null, null, null, null, null, null, 'r', null, null, null, '5', null, null, null],
    pad: true,
    lead: [[0, 78, 6], [6, 76, 2], [8, 74, 8], [16, 73, 4], [20, 74, 4], [24, 71, 8], [32, 74, 6], [38, 76, 2], [40, 79, 8], [48, 78, 4], [52, 76, 4], [56, 73, 8],
      [64, 73, 6], [70, 74, 2], [72, 76, 8], [80, 74, 4], [84, 71, 4], [88, 67, 8], [96, 71, 6], [102, 74, 2], [104, 76, 8], [112, 73, 8], [120, 69, 8]],
    leadWave: 'triangle', leadVol: 0.055,
  },
  world: {
    bpm: 112, wave: 'triangle',
    chords: [[65, 69, 72], [60, 64, 67], [62, 65, 69], [58, 62, 65], [65, 69, 72], [60, 64, 67], [58, 62, 65], [60, 64, 67]],
    arp: [0, null, 2, null, 1, null, 2, null, 0, null, 2, null, 3, null, 2, null],
    bass: ['r', null, null, null, '5', null, null, null, 'r', null, null, null, 'o', null, '5', null],
    pad: true, kick: 'x.......x.......', hat: '....x.......x...',
    lead: [[0, 77, 4], [4, 76, 2], [6, 74, 2], [8, 72, 6], [14, 74, 2], [16, 76, 6], [22, 77, 2], [24, 79, 8], [32, 81, 4], [36, 79, 2], [38, 77, 2], [40, 74, 8], [48, 72, 4], [52, 74, 4], [56, 76, 8],
      [64, 77, 4], [68, 81, 4], [72, 84, 8], [80, 79, 4], [84, 76, 4], [88, 72, 8], [96, 74, 4], [100, 77, 4], [104, 81, 6], [110, 79, 2], [112, 76, 8], [120, 72, 8]],
    leadWave: 'square', leadVol: 0.028,
  },
  forest: {
    bpm: 80, wave: 'sine',
    chords: [[64, 67, 71], [60, 64, 67], [62, 66, 69], [59, 62, 66]],
    arp: [0, 2, 4, 2, 1, 3, 5, 3, 0, 2, 4, 2, 1, 3, 5, 3],
    arpVol: 0.03,
    bass: ['r', null, null, null, null, null, null, null, '5', null, null, null, null, null, null, null],
    pad: true,
    lead: [[0, 83, 6], [8, 81, 4], [12, 79, 4], [16, 76, 8], [28, 79, 4], [32, 78, 6], [40, 74, 6], [48, 71, 12]],
    leadWave: 'sine', leadVol: 0.05,
  },
  cave: {
    bpm: 70, wave: 'sine',
    chords: [[62, 65, 69], [58, 62, 65], [60, 64, 67], [57, 61, 64]],
    arp: [0, null, null, 2, null, null, 1, null, null, 4, null, null, 3, null, null, null],
    bass: ['r', null, null, null, null, null, null, null, null, null, null, null, null, null, null, null],
    pad: true,
    lead: [[0, 81, 4], [24, 77, 4], [40, 79, 6], [56, 76, 8]],
    leadWave: 'sine', leadVol: 0.045,
  },
  battle: {
    bpm: 148, wave: 'square',
    chords: [[57, 60, 64], [53, 57, 60], [55, 59, 62], [52, 56, 59], [57, 60, 64], [53, 57, 60], [55, 59, 62], [52, 56, 59]],
    arp: [0, 1, 2, 3, 2, 1, 0, 1, 0, 1, 2, 3, 4, 3, 2, 1],
    arpVol: 0.022,
    bass: ['r', null, 'r', null, 'o', null, 'r', null, 'r', null, 'o', null, 'r', '5', 'o', null],
    bassWave: 'sawtooth',
    kick: 'x.......x.x.....', snare: '....x.......x...', hat: '..x...x...x...x.',
    lead: [[64, 76, 3], [67, 76, 1], [68, 77, 2], [70, 79, 2], [72, 81, 6], [78, 79, 2], [80, 77, 4], [84, 76, 2], [86, 74, 2], [88, 72, 8],
      [96, 74, 3], [99, 74, 1], [100, 76, 2], [102, 77, 2], [104, 79, 6], [110, 77, 2], [112, 76, 4], [116, 74, 4], [120, 71, 4], [124, 68, 4]],
    leadWave: 'square', leadVol: 0.03,
  },
  boss: {
    bpm: 158, wave: 'square',
    chords: [[60, 63, 67], [56, 60, 63], [58, 62, 65], [55, 59, 62]],
    arp: [0, 2, 1, 3, 0, 2, 4, 3, 0, 2, 1, 3, 5, 4, 3, 2],
    arpVol: 0.02,
    bass: ['r', 'r', 'o', 'r', 'r', 'r', 'o', 'r', 'r', 'r', 'o', 'r', '5', '5', 'o', '5'],
    bassWave: 'sawtooth',
    kick: 'x...x...x...x.x.', snare: '....x.......x..x', hat: 'x.x.x.x.x.x.x.x.',
    lead: [[0, 72, 2], [2, 75, 2], [4, 79, 4], [8, 78, 2], [10, 79, 2], [12, 82, 4], [16, 80, 6], [22, 79, 2], [24, 75, 8],
      [32, 77, 2], [34, 79, 2], [36, 82, 4], [40, 84, 4], [44, 82, 4], [48, 79, 8], [56, 74, 4], [60, 71, 4]],
    leadWave: 'sawtooth', leadVol: 0.028,
  },
  victory: {
    bpm: 132, wave: 'triangle', once: true,
    chords: [[60, 64, 67], [60, 64, 67], [67, 71, 74], [72, 76, 79]],
    arp: [null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null],
    bass: ['r', null, null, null, null, null, null, null, null, null, null, null, null, null, null, null],
    pad: true,
    lead: [[0, 67, 2], [2, 72, 2], [4, 76, 2], [6, 79, 6], [12, 77, 2], [14, 79, 2], [16, 84, 6], [22, 83, 2], [24, 81, 2], [26, 79, 6], [32, 81, 2], [34, 83, 2], [36, 84, 12]],
    leadWave: 'square', leadVol: 0.05,
  },
};

const Sound = {
  ac: null, master: null, sfxBus: null, musicBus: null, noiseBuf: null,
  muted: false, cur: null, seq: null, pending: null,
  init() {
    try { this.muted = localStorage.getItem('shardlight_muted') === '1'; } catch (e) { }
  },
  unlock() {
    if (!this.ac) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ac = new AC();
      this.master = this.ac.createGain(); this.master.gain.value = this.muted ? 0 : 0.9;
      const comp = this.ac.createDynamicsCompressor();
      this.master.connect(comp); comp.connect(this.ac.destination);
      this.sfxBus = this.ac.createGain(); this.sfxBus.gain.value = 0.7; this.sfxBus.connect(this.master);
      this.musicBus = this.ac.createGain(); this.musicBus.gain.value = 0.55; this.musicBus.connect(this.master);
      const len = this.ac.sampleRate * 1.5;
      this.noiseBuf = this.ac.createBuffer(1, len, this.ac.sampleRate);
      const d = this.noiseBuf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
      setInterval(() => this.schedule(), 30);
    }
    if (this.ac.state === 'suspended') this.ac.resume();
    if (this.pending !== null) { const m = this.pending; this.pending = null; this.cur = null; this.music(m); }
  },
  setMuted(m) {
    this.muted = m;
    try { localStorage.setItem('shardlight_muted', m ? '1' : '0'); } catch (e) { }
    if (this.master) this.master.gain.setTargetAtTime(m ? 0 : 0.9, this.ac.currentTime, 0.05);
  },
  tone(f, t0, dur, o = {}) {
    const ac = this.ac;
    const osc = ac.createOscillator();
    osc.type = o.type || 'sine';
    osc.frequency.setValueAtTime(f, t0);
    if (o.slide) osc.frequency.exponentialRampToValueAtTime(Math.max(20, o.slide), t0 + dur);
    if (o.detune) osc.detune.value = o.detune;
    const g = ac.createGain();
    const v = o.vol ?? 0.2, a = o.a ?? 0.005, r = o.r ?? dur;
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, v), t0 + a);
    if (o.hold) g.gain.setValueAtTime(v, t0 + a + o.hold);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + a + (o.hold || 0) + r);
    let node = osc;
    if (o.lp) { const fl = ac.createBiquadFilter(); fl.type = 'lowpass'; fl.frequency.value = o.lp; fl.Q.value = o.q || 0.7; node.connect(fl); node = fl; }
    node.connect(g); g.connect(o.dest || this.sfxBus);
    osc.start(t0); osc.stop(t0 + a + (o.hold || 0) + r + 0.05);
  },
  noise(t0, dur, o = {}) {
    const ac = this.ac;
    const src = ac.createBufferSource(); src.buffer = this.noiseBuf;
    const fl = ac.createBiquadFilter(); fl.type = o.filter || 'lowpass';
    fl.frequency.setValueAtTime(o.freq || 2000, t0);
    if (o.sweep) fl.frequency.exponentialRampToValueAtTime(o.sweep, t0 + dur);
    fl.Q.value = o.q || 1;
    const g = ac.createGain();
    const v = o.vol ?? 0.2, a = o.a ?? 0.003;
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(v, t0 + a);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(fl); fl.connect(g); g.connect(o.dest || this.sfxBus);
    src.start(t0, Math.random() * 0.5); src.stop(t0 + dur + 0.05);
  },
  sfx(name, p = 0) {
    if (!this.ac || this.muted) return;
    const t = this.ac.currentTime + 0.005;
    switch (name) {
      case 'cursor': this.tone(1200, t, 0.04, { type: 'square', vol: 0.03, lp: 3000 }); break;
      case 'select': this.tone(880, t, 0.05, { type: 'triangle', vol: 0.12 }); this.tone(1320, t + 0.05, 0.08, { type: 'triangle', vol: 0.1 }); break;
      case 'cancel': this.tone(520, t, 0.06, { type: 'triangle', vol: 0.1 }); this.tone(390, t + 0.06, 0.08, { type: 'triangle', vol: 0.08 }); break;
      case 'talk': this.tone(rand(700, 760), t, 0.03, { type: 'square', vol: 0.025, lp: 2400 }); break;
      case 'hit':
        this.noise(t, 0.14, { freq: 2200, sweep: 500, vol: 0.35 });
        this.tone(160, t, 0.16, { type: 'sine', slide: 50, vol: 0.4 }); break;
      case 'slash':
        this.noise(t, 0.16, { filter: 'bandpass', freq: 5000, sweep: 1500, q: 2, vol: 0.3 });
        this.tone(220, t + 0.03, 0.14, { type: 'triangle', slide: 70, vol: 0.3 }); break;
      case 'crit':
        this.noise(t, 0.22, { freq: 5000, sweep: 400, vol: 0.45 });
        this.tone(1800, t, 0.12, { type: 'square', slide: 400, vol: 0.08 });
        this.tone(120, t, 0.25, { type: 'sine', slide: 40, vol: 0.5 }); break;
      case 'miss': this.noise(t, 0.2, { filter: 'bandpass', freq: 1200, sweep: 3000, q: 1.5, vol: 0.15 }); break;
      case 'flame':
        this.noise(t, 0.7, { freq: 400, sweep: 3500, vol: 0.35 });
        this.tone(110, t, 0.6, { type: 'sawtooth', slide: 330, vol: 0.12, lp: 900 }); break;
      case 'frost':
        for (let i = 0; i < 6; i++) this.tone(rand(1800, 3600), t + i * 0.05, 0.25, { type: 'sine', vol: 0.06 });
        this.noise(t, 0.5, { filter: 'highpass', freq: 4000, vol: 0.12 }); break;
      case 'spark':
        for (let i = 0; i < 5; i++) this.tone(rand(90, 260), t + i * 0.035, 0.06, { type: 'square', vol: 0.12, lp: 2500 });
        this.noise(t, 0.35, { freq: 7000, sweep: 800, vol: 0.4 }); break;
      case 'heal':
        [72, 76, 79, 84, 88].forEach((m, i) => this.tone(N(m), t + i * 0.06, 0.4, { type: 'sine', vol: 0.09 })); break;
      case 'charge':
        this.tone(200, t, 0.45, { type: 'sine', slide: 700, vol: 0.12, a: 0.2 }); break;
      case 'draw':
        this.tone(300, t, 0.7, { type: 'sine', slide: 1400, vol: 0.12, a: 0.1 });
        this.tone(450, t + 0.1, 0.6, { type: 'triangle', slide: 1800, vol: 0.06, a: 0.1 }); break;
      case 'gain': [79, 84, 91].forEach((m, i) => this.tone(N(m), t + i * 0.07, 0.3, { type: 'triangle', vol: 0.09 })); break;
      case 'summon':
        this.tone(55, t, 1.6, { type: 'sawtooth', vol: 0.18, a: 0.6, lp: 600 });
        [48, 55, 60, 64].forEach(m => this.tone(N(m), t + 0.3, 1.6, { type: 'triangle', vol: 0.06, a: 0.5 }));
        this.noise(t, 1.4, { freq: 300, sweep: 4000, vol: 0.18 }); break;
      case 'boost': this.tone(N(60 + Math.min(30, p)), t, 0.07, { type: 'square', vol: 0.06, lp: 3000 }); break;
      case 'blast':
        this.noise(t, 1.0, { freq: 3000, sweep: 200, vol: 0.55 });
        this.tone(90, t, 0.9, { type: 'sine', slide: 30, vol: 0.6 }); break;
      case 'weak': this.tone(1568, t, 0.12, { type: 'triangle', vol: 0.12 }); this.tone(2093, t + 0.08, 0.2, { type: 'triangle', vol: 0.1 }); break;
      case 'die':
        this.noise(t, 0.6, { freq: 3000, sweep: 150, vol: 0.3 });
        this.tone(400, t, 0.5, { type: 'square', slide: 60, vol: 0.06, lp: 1500 }); break;
      case 'levelup': [67, 72, 76, 79, 84].forEach((m, i) => this.tone(N(m), t + i * 0.08, 0.35, { type: 'square', vol: 0.05, lp: 3000 })); break;
      case 'chest': [76, 79, 83, 88].forEach((m, i) => this.tone(N(m), t + i * 0.07, 0.45, { type: 'triangle', vol: 0.1 })); break;
      case 'save': [64, 71, 76, 83].forEach((m, i) => this.tone(N(m), t + i * 0.1, 1.2, { type: 'sine', vol: 0.08, a: 0.05 })); break;
      case 'limit':
        [45, 52, 57].forEach(m => this.tone(N(m), t, 0.6, { type: 'sawtooth', vol: 0.09, lp: 1400 }));
        this.noise(t, 0.4, { freq: 800, sweep: 6000, vol: 0.2 }); break;
      case 'perfect': this.tone(1760, t, 0.08, { type: 'square', vol: 0.06, lp: 4000 }); this.tone(2637, t + 0.05, 0.15, { type: 'triangle', vol: 0.08 }); break;
      case 'star': this.tone(N(84 + (p % 12)), t, 0.25, { type: 'sine', vol: 0.1 }); break;
      case 'encounter':
        this.noise(t, 0.9, { freq: 300, sweep: 8000, vol: 0.3 });
        this.tone(220, t, 0.9, { type: 'sawtooth', slide: 880, vol: 0.08, lp: 2000 }); break;
      case 'step': this.noise(t, 0.05, { freq: 600, vol: 0.03 }); break;
      case 'door': this.noise(t, 0.4, { freq: 500, sweep: 2000, vol: 0.1 }); break;
    }
  },
  // ---------- music ----------
  music(name) {
    if (!this.ac) { this.pending = name; return; }
    if (this.cur === name) return;
    this.cur = name;
    if (this.seq) {
      const old = this.seq.bus;
      old.gain.setTargetAtTime(0.0001, this.ac.currentTime, 0.25);
      setTimeout(() => { try { old.disconnect(); } catch (e) { } }, 1500);
      this.seq = null;
    }
    if (!name || !TRACKS[name]) return;
    const bus = this.ac.createGain(); bus.gain.value = 0.0001; bus.connect(this.musicBus);
    bus.gain.setTargetAtTime(1, this.ac.currentTime + 0.05, 0.3);
    this.seq = { tr: TRACKS[name], step: 0, next: this.ac.currentTime + 0.12, bus };
  },
  schedule() {
    const s = this.seq; if (!s || !this.ac) return;
    const tr = s.tr, stepDur = 60 / tr.bpm / 4, total = tr.chords.length * 16;
    while (s.next < this.ac.currentTime + 0.15) {
      if (tr.once && s.step >= total) { this.seq = null; this.cur = null; return; }
      this.playStep(tr, s.step % total, s.next, stepDur, s.bus);
      s.next += stepDur; s.step++;
    }
  },
  playStep(tr, step, t, sd, bus) {
    const bar = Math.floor(step / 16), st = step % 16;
    const chord = tr.chords[bar];
    const tones = [...chord, ...chord.map(n => n + 12), ...chord.map(n => n + 24)];
    if (tr.pad && st === 0) {
      chord.forEach(n => {
        this.tone(N(n), t, sd * 16, { type: 'triangle', vol: 0.022, a: sd * 4, r: sd * 12, dest: bus });
        this.tone(N(n), t, sd * 16, { type: 'sawtooth', vol: 0.008, a: sd * 5, r: sd * 11, lp: 700, detune: 7, dest: bus });
      });
    }
    const ai = tr.arp[st];
    if (ai !== null && ai !== undefined) this.tone(N(tones[ai % tones.length] + 12), t, sd * 2, { type: tr.wave, vol: tr.arpVol || 0.035, r: sd * 2.5, lp: 3200, dest: bus });
    const b = tr.bass[st];
    if (b) {
      const root = chord[0] - 24;
      const m = b === 'r' ? root : b === 'o' ? root + 12 : root + 7;
      this.tone(N(m), t, sd * (tr.bassWave ? 1.6 : 6), { type: tr.bassWave || 'triangle', vol: tr.bassWave ? 0.07 : 0.11, lp: tr.bassWave ? 520 : 1200, r: sd * (tr.bassWave ? 1.6 : 7), dest: bus });
    }
    if (tr.kick && tr.kick[st] === 'x') this.tone(150, t, 0.16, { type: 'sine', slide: 42, vol: 0.32, dest: bus });
    if (tr.snare && tr.snare[st] === 'x') { this.noise(t, 0.13, { filter: 'bandpass', freq: 1900, q: 0.8, vol: 0.14, dest: bus }); this.tone(190, t, 0.08, { type: 'triangle', vol: 0.05, dest: bus }); }
    if (tr.hat && tr.hat[st] === 'x') this.noise(t, 0.035, { filter: 'highpass', freq: 7500, vol: 0.035, dest: bus });
    if (tr.lead) {
      for (const [s0, m, d] of tr.lead) {
        if (s0 === step) this.tone(N(m), t, sd * d, { type: tr.leadWave || 'triangle', vol: tr.leadVol || 0.04, a: 0.01, hold: sd * d * 0.6, r: sd * d * 0.6, lp: 2600, dest: bus });
      }
    }
  },
};
Sound.init();
