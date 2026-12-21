/*
  Arkeol v0.3.5 · Copyright (C) 2026 JP Hakoluoto
  Free software under the GNU GPL v3 or later, with an attribution term (see LICENSE and NOTICE).
*/
'use strict';
/* =========================================================== audio */
let audioContext = null,
  muted = false;
let musicVol = 0.7,
  sfxVol = 1,
  shakeOn = true;
try {
  const st = JSON.parse(localStorage.getItem('arkeol-settings') || 'null');
  if (st) {
    musicVol = st.music ?? 0.7;
    sfxVol = st.sfx ?? 1;
    shakeOn = st.shake ?? true;
  }
} catch (error) {
  console.warn('Arkeol: could not read settings, using the defaults.', error);
}
// The volume sliders save on every move, so a blocked storage is reported only once.
let settingsWarningShown = false;
function saveSettings() {
  try {
    localStorage.setItem('arkeol-settings', JSON.stringify({ music: musicVol, sfx: sfxVol, shake: shakeOn }));
  } catch (error) {
    if (!settingsWarningShown) console.warn('Arkeol: could not save settings.', error);
    settingsWarningShown = true;
  }
}
/* a tunnel echo every sound effect passes through */
const Echo = {
  in: null,
  init() {
    if (this.in || !audioContext) return;
    this.in = audioContext.createGain();
    this.in.gain.value = 0.4;
    const mk2 = (dt, fb, cut) => {
      const d = audioContext.createDelay(1);
      d.delayTime.value = dt;
      const gain = audioContext.createGain();
      gain.gain.value = fb;
      const filter = audioContext.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = cut;
      d.connect(filter).connect(gain).connect(d);
      this.in.connect(d);
      const o = audioContext.createGain();
      o.gain.value = 0.55;
      filter.connect(o).connect(audioContext.destination);
      return o;
    };
    mk2(0.19, 0.36, 1700);
    mk2(0.31, 0.28, 1100);
  },
  wet(v) {
    if (this.in) this.in.gain.setTargetAtTime(v, audioContext.currentTime, 0.5);
  },
};
function ensureAudio() {
  if (!audioContext) {
    try {
      audioContext = new (window.AudioContext || window.webkitAudioContext)();
    } catch (e) {
      audioContext = null;
    }
  }
  if (audioContext && audioContext.state === 'suspended') audioContext.resume().catch(() => {});
  if (audioContext) {
    Music.init();
    Ambient.init();
    Echo.init();
  }
}
function tone(frequency, duration, type, vol, slide) {
  if (!audioContext || muted) return;
  const t = audioContext.currentTime,
    oscillator = audioContext.createOscillator(),
    gain = audioContext.createGain();
  oscillator.type = type || 'square';
  oscillator.frequency.setValueAtTime(frequency, t);
  if (slide) oscillator.frequency.linearRampToValueAtTime(Math.max(30, frequency + slide), t + duration);
  gain.gain.setValueAtTime(Math.max(0.0001, (vol || 0.05) * sfxVol), t);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + duration);
  oscillator.connect(gain).connect(audioContext.destination);
  oscillator.start(t);
  oscillator.stop(t + duration + 0.02);
}
let cachedNoiseBuffer = null;
function noiseBuf() {
  if (!cachedNoiseBuffer) {
    cachedNoiseBuffer = audioContext.createBuffer(1, audioContext.sampleRate * 2, audioContext.sampleRate);
    const a = cachedNoiseBuffer.getChannelData(0);
    for (let i = 0; i < a.length; i++) a[i] = Math.random() * 2 - 1;
  }
  return cachedNoiseBuffer;
}
function noise(duration, vol, freq, type) {
  if (!audioContext || muted) return;
  const t = audioContext.currentTime,
    source = audioContext.createBufferSource(),
    filter = audioContext.createBiquadFilter(),
    gain = audioContext.createGain();
  source.buffer = noiseBuf();
  filter.type = type || 'lowpass';
  filter.frequency.value = freq || 1200;
  gain.gain.setValueAtTime(Math.max(0.0001, vol * sfxVol), t);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + duration);
  source.connect(filter).connect(gain).connect(audioContext.destination);
  if (Echo.in) gain.connect(Echo.in);
  source.start(t, Math.random() * 1.5);
  source.stop(t + duration + 0.02);
}
const sfx = {
  jump: () => tone(420, 0.09, 'square', 0.035, 260),
  dig: () => noise(0.06, 0.12, 1600),
  brk: () => {
    noise(0.14, 0.16, 800);
    tone(110, 0.1, 'triangle', 0.05, -40);
  },
  gold: () => {
    tone(988, 0.06, 'triangle', 0.06);
    setTimeout(() => tone(1319, 0.1, 'triangle', 0.06), 55);
  },
  gem: () => {
    tone(1319, 0.07, 'triangle', 0.07);
    setTimeout(() => tone(1760, 0.08, 'triangle', 0.06), 60);
    setTimeout(() => tone(2637, 0.14, 'sine', 0.05), 120);
  },
  relic: () => {
    [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => tone(f, 0.35, 'triangle', 0.06), i * 110));
  },
  page: () => {
    noise(0.25, 0.06, 3500, 'highpass');
    setTimeout(() => noise(0.15, 0.04, 4000, 'highpass'), 120);
  },
  hurt: () => {
    tone(200, 0.22, 'sawtooth', 0.08, -130);
    noise(0.1, 0.1, 600);
  },
  boom: () => {
    noise(0.8, 0.45, 380);
    tone(70, 0.5, 'sine', 0.2, -40);
  },
  spit: () => tone(330, 0.14, 'sawtooth', 0.03, -220),
  hiss: () => noise(0.25, 0.05, 3000),
  arrow: () => {
    tone(1500, 0.03, 'square', 0.04);
    noise(0.12, 0.08, 4000);
  },
  thunk: () => noise(0.05, 0.1, 700),
  rope: () => tone(220, 0.18, 'triangle', 0.05, 220),
  door: () => {
    tone(330, 0.12, 'triangle', 0.06);
    setTimeout(() => tone(494, 0.12, 'triangle', 0.06), 110);
    setTimeout(() => tone(659, 0.2, 'triangle', 0.06), 220);
  },
  drill: () => noise(0.05, 0.05, 2600),
  crate: () => {
    tone(523, 0.07, 'square', 0.04);
    setTimeout(() => tone(784, 0.1, 'square', 0.04), 70);
  },
  squish: () => {
    noise(0.12, 0.1, 900);
    tone(160, 0.12, 'square', 0.04, -80);
  },
  fuse: () => noise(0.02, 0.02, 5000),
  click: () => tone(1800, 0.03, 'square', 0.035),
  bow: () => {
    tone(220, 0.12, 'triangle', 0.05, -120);
    noise(0.06, 0.06, 3000, 'highpass');
  },
  xbow: () => {
    tone(140, 0.08, 'square', 0.05, -60);
    noise(0.1, 0.1, 2500);
  },
  pistol: () => {
    noise(0.18, 0.28, 2000);
    tone(160, 0.1, 'square', 0.06, -90);
  },
  plop: () => tone(300, 0.12, 'sine', 0.07, -180),
  cast: () => {
    noise(0.15, 0.05, 5000, 'highpass');
    tone(900, 0.12, 'sine', 0.02, -500);
  },
  reel: () => {
    for (let i = 0; i < 4; i++) setTimeout(() => tone(1200, 0.02, 'square', 0.02), i * 45);
  },
  talk: () => {
    tone(520, 0.06, 'triangle', 0.03);
    setTimeout(() => tone(440, 0.08, 'triangle', 0.03), 70);
  },
  pot: () => {
    noise(0.18, 0.14, 2200);
    tone(700, 0.05, 'square', 0.03, -300);
  },
  cut: () => noise(0.08, 0.06, 5000, 'highpass'),
  whip: () => {
    noise(0.07, 0.12, 5000, 'highpass');
    tone(1200, 0.05, 'square', 0.02, -800);
  },
  shot: () => {
    noise(0.35, 0.35, 1400);
    tone(90, 0.2, 'square', 0.08, -50);
  },
  splash: () => noise(0.3, 0.09, 1100, 'bandpass'),
  buy: () => {
    tone(784, 0.08, 'triangle', 0.06);
    setTimeout(() => tone(1175, 0.16, 'triangle', 0.06), 80);
  },
  nope: () => tone(160, 0.15, 'square', 0.04),
  ach: () => {
    [659, 880, 1175].forEach((f, i) => setTimeout(() => tone(f, 0.22, 'triangle', 0.05), i * 90));
  },
  growl: () => {
    tone(90, 0.35, 'sawtooth', 0.06, 30);
    noise(0.3, 0.05, 500);
  },
  bubble: () => tone(600 + Math.random() * 400, 0.06, 'sine', 0.02, 300),
  land: () => {
    noise(0.18, 0.14, 500);
    tone(80, 0.12, 'sine', 0.08, -30);
  },
  howl: () => {
    if (!audioContext || muted) return;
    const t = audioContext.currentTime,
      oscillator = audioContext.createOscillator(),
      v = audioContext.createOscillator(),
      gain = audioContext.createGain(),
      g = audioContext.createGain();
    oscillator.type = 'sine';
    oscillator.frequency.setValueAtTime(360, t);
    oscillator.frequency.linearRampToValueAtTime(620, t + 0.5);
    oscillator.frequency.linearRampToValueAtTime(540, t + 1.3);
    oscillator.frequency.linearRampToValueAtTime(420, t + 1.7);
    v.frequency.value = 6;
    gain.gain.value = 9;
    v.connect(gain).connect(oscillator.frequency);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(0.05 * sfxVol + 0.0001, t + 0.3);
    g.gain.linearRampToValueAtTime(0.0001, t + 1.8);
    oscillator.connect(g).connect(audioContext.destination);
    if (Music.rev) g.connect(Music.rev);
    oscillator.start(t);
    v.start(t);
    oscillator.stop(t + 1.9);
    v.stop(t + 1.9);
  },
  groan: (vv = 1) => {
    if (!audioContext || muted) return;
    const t0 = audioContext.currentTime,
      gain = audioContext.createGain(),
      filter = audioContext.createBiquadFilter();
    filter.type = 'bandpass';
    filter.Q.value = 4;
    filter.frequency.setValueAtTime(380, t0);
    filter.frequency.linearRampToValueAtTime(720, t0 + 0.6);
    filter.frequency.linearRampToValueAtTime(280, t0 + 1.6);
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.linearRampToValueAtTime(0.14 * vv * sfxVol + 0.0001, t0 + 0.25);
    gain.gain.linearRampToValueAtTime(0.0001, t0 + 1.8);
    filter.connect(gain);
    gain.connect(audioContext.destination);
    if (Music.rev) gain.connect(Music.rev);
    for (const [fr, d] of [
      [68, 0],
      [71, 8],
      [102, -6],
    ]) {
      const oscillator = audioContext.createOscillator();
      oscillator.type = 'sawtooth';
      oscillator.frequency.setValueAtTime(fr, t0);
      oscillator.frequency.linearRampToValueAtTime(fr * 0.8, t0 + 1.7);
      oscillator.detune.value = d;
      const lfo = audioContext.createOscillator(),
        lg = audioContext.createGain();
      lfo.frequency.value = 7;
      lg.gain.value = 22;
      lfo.connect(lg).connect(oscillator.detune);
      oscillator.connect(filter);
      oscillator.start(t0);
      lfo.start(t0);
      oscillator.stop(t0 + 1.9);
      lfo.stop(t0 + 1.9);
    }
    const source = audioContext.createBufferSource();
    source.buffer = noiseBuf();
    const nf = audioContext.createBiquadFilter();
    nf.type = 'bandpass';
    nf.frequency.value = 900;
    const ng = audioContext.createGain();
    ng.gain.setValueAtTime(0.05 * vv * sfxVol + 0.0001, t0);
    ng.gain.linearRampToValueAtTime(0.0001, t0 + 1.6);
    source.connect(nf).connect(ng).connect(audioContext.destination);
    source.start(t0);
    source.stop(t0 + 1.7);
  },
  snakeHiss: () => {
    noise(0.7, 0.09, 5200, 'highpass');
    noise(0.5, 0.04, 2600, 'bandpass');
  },
  whoosh: () => {
    noise(0.25, 0.07, 900, 'bandpass');
    tone(180, 0.2, 'triangle', 0.03, 140);
  },
  step: ft => {
    if (!audioContext || muted) return;
    const t0 = audioContext.currentTime,
      source = audioContext.createBufferSource(),
      filter = audioContext.createBiquadFilter(),
      gain = audioContext.createGain();
    source.buffer = noiseBuf();
    filter.type = 'bandpass';
    const soft = ft === DIRT,
      ice = ft === ICE,
      brick = ft === BRICK || ft === GLYPH || ft === SHOP_WALL;
    filter.frequency.value = (ice ? 3200 : soft ? 520 : brick ? 1500 : 1100) * (0.9 + Math.random() * 0.2);
    filter.Q.value = soft ? 0.8 : 1.7;
    gain.gain.setValueAtTime((soft ? 0.09 : 0.12) * sfxVol + 0.0001, t0);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + (soft ? 0.09 : 0.06));
    source.connect(filter).connect(gain);
    gain.connect(audioContext.destination);
    if (Echo.in) gain.connect(Echo.in);
    source.start(t0, Math.random() * 1.5);
    source.stop(t0 + 0.12);
    const oscillator = audioContext.createOscillator(),
      og = audioContext.createGain();
    oscillator.type = 'sine';
    oscillator.frequency.setValueAtTime(soft ? 90 : 150, t0);
    oscillator.frequency.exponentialRampToValueAtTime(48, t0 + 0.07);
    og.gain.setValueAtTime(0.05 * sfxVol + 0.0001, t0);
    og.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.08);
    oscillator.connect(og);
    og.connect(audioContext.destination);
    if (Echo.in) og.connect(Echo.in);
    oscillator.start(t0);
    oscillator.stop(t0 + 0.1);
  },
  spiderCharge: () => {
    tone(420, 0.55, 'sawtooth', 0.014, 520);
    for (let i = 0; i < 5; i++) setTimeout(() => noise(0.02, 0.03, 4200, 'highpass'), i * 90);
  },
  heartbeat: () => {
    tone(62, 0.16, 'sine', 0.16, -14);
    setTimeout(() => tone(56, 0.2, 'sine', 0.12, -12), 170);
  },
  ambDrip: () => {
    const n = 1 + ((Math.random() * 3) | 0);
    for (let i = 0; i < n; i++)
      setTimeout(
        () => tone(1500 + Math.random() * 500, 0.09, 'sine', 0.03, -700),
        i * (600 + Math.random() * 700)
      );
  },
  ambRumble: () => {
    noise(2.6, 0.09, 120);
    noise(1.8, 0.04, 260);
    shake = Math.max(shake, 2.5);
    if (player)
      for (let k = 0; k < 10; k++)
        parts.push({
          x: cam.x + Math.random() * viewWidth,
          y: cam.y + rand(0, viewHeight * 0.3),
          vx: 0,
          vy: rand(0.2, 0.6),
          life: 80,
          max: 80,
          col: '#8a7a6a',
          g: 0.04,
          sz: 1,
        });
  },
  ambPebbles: () => {
    const n = 4 + ((Math.random() * 5) | 0);
    let tt = 0;
    for (let i = 0; i < n; i++) {
      tt += 40 + Math.random() * 120;
      setTimeout(() => tone(500 + Math.random() * 700, 0.03, 'square', 0.012, -200), tt);
    }
  },
  ambGust: () => {
    if (!audioContext || muted) return;
    const t0 = audioContext.currentTime,
      source = audioContext.createBufferSource(),
      filter = audioContext.createBiquadFilter(),
      gain = audioContext.createGain();
    source.buffer = noiseBuf();
    source.loop = true;
    filter.type = 'bandpass';
    filter.Q.value = 6;
    filter.frequency.setValueAtTime(260, t0);
    filter.frequency.linearRampToValueAtTime(620, t0 + 1.4);
    filter.frequency.linearRampToValueAtTime(300, t0 + 3);
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.linearRampToValueAtTime(0.06 * sfxVol + 0.0001, t0 + 1.2);
    gain.gain.linearRampToValueAtTime(0.0001, t0 + 3.1);
    source.connect(filter).connect(gain).connect(audioContext.destination);
    if (Echo.in) gain.connect(Echo.in);
    source.start(t0);
    source.stop(t0 + 3.2);
  },
  ambWhisper: () => {
    if (!audioContext || muted) return;
    const t0 = audioContext.currentTime;
    for (let i = 0; i < 3; i++) {
      const source = audioContext.createBufferSource(),
        filter = audioContext.createBiquadFilter(),
        gain = audioContext.createGain();
      source.buffer = noiseBuf();
      filter.type = 'bandpass';
      filter.Q.value = 9;
      const st = t0 + i * 0.35;
      filter.frequency.setValueAtTime(900 + Math.random() * 1200, st);
      filter.frequency.linearRampToValueAtTime(600 + Math.random() * 900, st + 0.3);
      gain.gain.setValueAtTime(0.0001, st);
      gain.gain.linearRampToValueAtTime(0.05 * sfxVol + 0.0001, st + 0.08);
      gain.gain.linearRampToValueAtTime(0.0001, st + 0.34);
      source.connect(filter).connect(gain).connect(audioContext.destination);
      if (Echo.in) gain.connect(Echo.in);
      source.start(st, Math.random());
      source.stop(st + 0.4);
    }
  },
  ambLava: () => {
    for (let i = 0; i < 4; i++)
      setTimeout(
        () => tone(90 + Math.random() * 60, 0.12, 'sine', 0.05, 60),
        i * (120 + Math.random() * 160)
      );
  },
  ambIce: () => {
    noise(0.08, 0.1, 6000, 'highpass');
    tone(2400, 0.15, 'triangle', 0.02, -1600);
    setTimeout(() => noise(0.4, 0.03, 3000, 'highpass'), 90);
  },
  eat: () => {
    tone(300, 0.08, 'square', 0.03, -80);
    setTimeout(() => tone(260, 0.08, 'square', 0.03, -60), 90);
  },
  buzz: () => {
    tone(210, 0.5, 'sawtooth', 0.006, 15);
  },
  sandLand: () => noise(0.12, 0.03, 900),
  creak: () => {
    tone(85, 0.45, 'sawtooth', 0.035, 35);
    noise(0.35, 0.05, 700);
  },
  crash: () => {
    noise(0.35, 0.2, 1500);
    tone(140, 0.15, 'triangle', 0.06, -60);
  },
  pickup: () => {
    tone(520, 0.05, 'square', 0.035);
    setTimeout(() => tone(700, 0.05, 'square', 0.03), 40);
  },
  throwS: () => noise(0.08, 0.07, 3500, 'highpass'),
  knock: () => {
    tone(260, 0.05, 'square', 0.04, -120);
    noise(0.05, 0.08, 1200);
  },
  sizzle: () => noise(0.4, 0.08, 2400, 'highpass'),
};

/* =========================================================== music: four generative pieces
   theme    – title screen: an original heroic march (brass-like lead, strings, timpani, snare)
   cave     – A minor ambient: pads, sparse pentatonic plucks through delay
   desert   – D hijaz: drone, oud-like plucks and a frame-drum groove
   campfire – D major lullaby: music-box arpeggios and soft bass
   In-game tracks add a heartbeat layer when enemies are close. */
const midiToFrequency = midiNote => 440 * Math.pow(2, (midiNote - 69) / 12);
const TRACKS = {
  theme: {
    bpm: 72,
    step(t, b, M) {
      const eighth = M.eighth;
      // D minor, two bars per chord: Dm · Bb · Gm · A
      const CH = [
        [50, 57, 62, 65],
        [46, 53, 58, 62],
        [43, 50, 55, 58],
        [45, 52, 57, 61],
      ];
      const ci = Math.floor(b / 16) % 4,
        pos = b % 16;
      if (pos === 0) {
        M.pad(t, CH[ci], eighth * 16, 'sawtooth', 0.009, 900);
        M.pad(
          t,
          CH[ci].slice(1).map(n => n + 12),
          eighth * 16,
          'sine',
          0.012,
          2200
        );
        M.bassN(t, CH[ci][0] - 12, eighth * 16, 0.06, true);
      }
      if (b % 64 === 0) M.bassN(t, 26, eighth * 64, 0.04, true);
      if (b % 64 === 56) for (let k = 0; k < 8; k++) M.timp(t + (k * eighth) / 2, 38, 0.02 + k * 0.012);
      if (pos === 0 && ci === 0) M.timp(t, 38, 0.14);
      const arp = [0, 1, 2, 3, 2, 3, 1, 2];
      if (Math.random() < 0.55) M.harp(t, CH[ci][arp[b % 8]] + 12 + (b % 16 >= 8 ? 12 : 0));
      if (b % 32 === 0) M.wind(t, eighth * 30);
      // the ocarina melody plays every other pass, leaving room for the harp to breathe
      const MEL = [
        [62, 4],
        [65, 2],
        [69, 2],
        [70, 6],
        [69, 2],
        [67, 4],
        [65, 2],
        [64, 2],
        [62, 8],
        [0, 4],
        [57, 2],
        [60, 2],
        [62, 4],
        [65, 4],
        [64, 6],
        [60, 2],
        [62, 8],
      ];
      if (Math.floor(b / 64) % 2 === 0) {
        let acc = 0;
        for (const [n, d] of MEL) {
          if (b % 64 === acc && n) M.flute(t, n + (Math.floor(b / 128) % 2 ? 0 : 12), eighth * d * 0.96);
          acc += d;
        }
      }
      if (Math.random() < 0.015) M.bell(t, pickRandom([86, 89, 93]));
    },
    tension: false,
  },
  cave: {
    bpm: 68,
    step(t, b, M) {
      const eighth = M.eighth;
      const CH = [
          [57, 64, 71, 72, 76],
          [53, 60, 67, 69, 76],
          [50, 57, 65, 69, 72],
          [52, 59, 67, 71, 74],
        ],
        BASS = [33, 29, 26, 28];
      if (b % 32 === 0) {
        const ci = (b / 32) % 4;
        M.pad(t, CH[ci].slice(1), eighth * 32, 'triangle', 0.022, 900 + M.tension * 1400);
        M.bassN(t, BASS[ci] + 12, eighth * 32, 0.06, true);
      }
      if (b % 2 === 0 && Math.random() < 0.28 + M.tension * 0.4)
        M.pluck(t, [69, 72, 74, 76, 79, 81, 84], 'triangle', 0.045, 1.5);
      if (Math.random() < 0.02) M.bell(t, pickRandom([81, 84, 88]));
    },
    tension: true,
  },
  desert: {
    bpm: 84,
    step(t, b, M) {
      const eighth = M.eighth;
      const CH = [
        [50, 54, 57, 62],
        [51, 55, 58, 63],
        [50, 54, 57, 62],
        [48, 51, 55, 60],
      ];
      if (b % 32 === 0) {
        const ci = (b / 32) % 4;
        M.pad(t, CH[ci], eighth * 32, 'triangle', 0.016, 800 + M.tension * 1000);
        M.bassN(t, 38, eighth * 32, 0.05, true);
      }
      const p = b % 8;
      if (p === 0 || p === 5) M.doum(t, 0.16);
      if (p === 3 || p === 6 || (p === 7 && Math.random() < 0.5)) M.tek(t, 0.05);
      const HJ = [62, 63, 66, 67, 69, 70, 72, 74, 75, 78];
      if (b % 16 === 0) {
        M.motif = [];
        let i = 2 + ((Math.random() * 3) | 0);
        for (let k = 0; k < 8; k++) {
          i = clamp(i + ((Math.random() * 5) | 0) - 2, 0, HJ.length - 1);
          M.motif.push(Math.random() < 0.7 ? HJ[i] : 0);
        }
      }
      if (b % 2 === 0 && M.motif) {
        const n = M.motif[(b % 16) / 2];
        if (n && Math.random() < 0.7 + M.tension * 0.2) M.oud(t, n);
      }
    },
    tension: true,
  },
  frost: {
    bpm: 56,
    step(t, b, M) {
      const eighth = M.eighth;
      const CH = [
        [52, 59, 64, 66, 71],
        [48, 55, 60, 64, 67],
        [50, 57, 62, 66, 69],
        [47, 54, 59, 62, 66],
      ];
      if (b % 32 === 0) {
        const ci = (b / 32) % 4;
        M.pad(
          t,
          CH[ci].slice(1).map(n => n + 12),
          eighth * 32,
          'sine',
          0.018,
          2400
        );
        M.bassN(t, CH[ci][0], eighth * 32, 0.05, true);
      }
      if (b % 2 === 0 && Math.random() < 0.22 + M.tension * 0.4)
        M.pluck(t, [76, 79, 81, 83, 86, 88, 91], 'sine', 0.035, 2.2);
      if (Math.random() < 0.05) M.bell(t, pickRandom([88, 91, 93, 95]));
    },
    tension: true,
  },
  grove: {
    bpm: 64,
    step(t, b, M) {
      const eighth = M.eighth;
      const CH = [
        [52, 59, 62, 66, 71],
        [45, 52, 57, 61, 64],
        [52, 59, 62, 66, 69],
        [50, 57, 62, 66, 69],
      ];
      if (b % 32 === 0) {
        const ci = (b / 32) % 4;
        M.pad(t, CH[ci].slice(1), eighth * 32, 'triangle', 0.018, 1100);
        M.bassN(t, CH[ci][0], eighth * 32, 0.05, true);
      }
      if (b % 2 === 0 && Math.random() < 0.3 + M.tension * 0.35)
        M.pluck(t, [64, 66, 67, 69, 71, 73, 74, 76], 'triangle', 0.04, 1.3);
      if (b % 8 === 4 && Math.random() < 0.4) M.harp(t, pickRandom([76, 78, 81, 83]));
    },
    tension: true,
  },
  spore: {
    bpm: 54,
    step(t, b, M) {
      const eighth = M.eighth;
      const CH = [
        [53, 60, 64, 69, 71],
        [50, 57, 62, 64, 69],
        [55, 62, 66, 69, 74],
        [52, 59, 64, 67, 71],
      ];
      if (b % 32 === 0) {
        const ci = (b / 32) % 4;
        M.pad(
          t,
          CH[ci].slice(1).map(n => n + 12),
          eighth * 32,
          'sine',
          0.02,
          1800
        );
        M.bassN(t, CH[ci][0], eighth * 32, 0.045, true);
      }
      if (b % 2 === 0 && Math.random() < 0.32 + M.tension * 0.3)
        M.box(t, pickRandom([77, 79, 81, 83, 84, 86, 88]));
      if (Math.random() < 0.03) M.bell(t, pickRandom([89, 91, 95]));
    },
    tension: true,
  },
  // ---- run start: an original heroic march, played once (~17 s) before the level music
  // ---- run start: a short drum call (~9 s) – taiko-like toms building into a snare roll and one brass hit
  hero: {
    bpm: 126,
    len: 35,
    step(t, b, M) {
      const eighth = M.eighth;
      if (b >= 35) return;
      const bar = b >> 3,
        p = b % 8;
      if (bar < 4) {
        if (p === 0 || p === 3 || p === 6) M.tom(t, 52, bar === 0 ? 0.16 : 0.22);
        if (bar >= 1 && (p === 5 || p === 7)) M.tom(t, 88, 0.11);
        if (bar >= 2 && (p === 2 || p === 6)) M.snare(t, 0.075);
        if (bar >= 2 && p % 2 === 1) M.snare(t + eighth / 2, 0.03);
        if (bar === 3) {
          M.snare(t, 0.03 + p * 0.012);
          M.snare(t + eighth / 2, 0.035 + p * 0.012);
          if (p >= 4) M.tom(t + eighth / 4, [150, 124, 102, 80][p - 4], 0.15);
        }
        if (p === 0) M.timp(t, 38, 0.05 + bar * 0.035);
        if (b === 0) M.cymbal(t, 0.025);
        if (b === 24) M.cymbal(t, 0.04);
      }
      if (b === 32) {
        M.tom(t, 46, 0.32);
        M.timp(t, 38, 0.2);
        M.cymbal(t, 0.09);
      }
    },
    tension: false,
  },
  // ---- title screen: a warm campfire song in G, 6/8 – picked guitar, flute, crickets and the fire
  camp: {
    bpm: 96,
    step(t, b, M) {
      const eighth = M.eighth;
      const CH = [
        [43, 55, 59, 62, 67],
        [40, 52, 55, 59, 64],
        [36, 48, 52, 55, 60],
        [38, 50, 54, 57, 62],
        [43, 55, 59, 62, 67],
        [40, 52, 55, 59, 64],
        [45, 52, 57, 60, 64],
        [38, 50, 54, 57, 62],
      ];
      const L = 96,
        lb = b % L,
        bar = Math.floor(lb / 6),
        p = lb % 6,
        c = CH[bar >> 1];
      const up = [2, 3, 4, 3, 2, 3][p] + (bar % 2 && p === 3 ? -2 : 0);
      if (p === 0) {
        M.guitar(t, c[0], 0.05);
        if (bar % 2 === 0) M.pad(t, c.slice(1), eighth * 12, 'sine', 0.007, 1300);
        if (bar % 2 === 0) M.doum(t, 0.05);
      } else M.guitar(t, c[clamp(up, 1, 4)], 0.028);
      if (p === 3 && Math.random() < 0.4) M.guitar(t + eighth / 2, c[4] + 12, 0.012);
      if (p === 2 || p === 5) M.tek(t, 0.012);
      const loop = Math.floor(b / L);
      if (!M.campMel) {
        let acc = 0;
        M.campMel = [
          [71, 3],
          [74, 3],
          [79, 4],
          [78, 1],
          [76, 1],
          [74, 3],
          [71, 3],
          [76, 6],
          [76, 3],
          [79, 2],
          [81, 1],
          [79, 3],
          [76, 3],
          [78, 4],
          [76, 1],
          [74, 1],
          [69, 6],
          [71, 3],
          [74, 3],
          [79, 4],
          [81, 1],
          [83, 1],
          [83, 4],
          [81, 1],
          [79, 1],
          [76, 6],
          [72, 3],
          [76, 3],
          [81, 4],
          [79, 1],
          [76, 1],
          [78, 4],
          [76, 1],
          [78, 1],
          [74, 6],
        ].map(([n, d]) => {
          const o = { n, d, at: acc };
          acc += d;
          return o;
        });
      }
      if (loop % 3 !== 2) {
        for (const m of M.campMel)
          if (m.at === lb) M.flute(t, m.n + (loop % 3 === 1 ? 0 : 0), eighth * m.d * 0.95);
      } else {
        if (p % 2 === 0 && Math.random() < 0.5) M.harp(t, c[1 + ((Math.random() * 4) | 0)] + 24);
        M.fmel(t, b, [67, 69, 71, 74, 76, 79, 81], 0.35);
      }
      if (Math.random() < 0.035) M.cricket(t);
      if (Math.random() < 0.04) M.crackle(t);
    },
    tension: false,
  },
  // ---- alternative level pieces so a run does not always sound the same
  cave2: {
    bpm: 76,
    step(t, b, M) {
      const eighth = M.eighth; // E dorian, walking bass and a marimba-like figure
      const CH = [
          [52, 59, 62, 67],
          [45, 57, 61, 64],
          [50, 57, 62, 66],
          [47, 55, 59, 62],
        ],
        ci = Math.floor(b / 32) % 4;
      if (b % 32 === 0) M.pad(t, CH[ci].slice(1), eighth * 32, 'triangle', 0.016, 900 + M.tension * 1200);
      if (b % 4 === 0) {
        const w = [0, 2, 3, 5, 7, 5, 3, 2][(b / 4) % 8];
        M.bassN(t, CH[ci][0] - 12 + w, eighth * 3.6, 0.055, false);
      }
      if (b % 2 === 0 && Math.random() < 0.45 + M.tension * 0.3) {
        const sc = [64, 66, 67, 69, 71, 74, 76];
        M.box(t, sc[(b / 2 + ci * 2) % sc.length] - 12);
      }
      if (Math.random() < 0.012) M.bell(t, pickRandom([83, 86, 88]));
    },
    tension: true,
  },
  cave3: {
    bpm: 58,
    step(t, b, M) {
      const eighth = M.eighth; // F lydian, slow flute phrases over a warm drone
      const CH = [
          [53, 60, 64, 67, 71],
          [55, 62, 67, 71, 74],
          [50, 57, 62, 65, 69],
          [48, 55, 60, 64, 67],
        ],
        ci = Math.floor(b / 32) % 4;
      if (b % 32 === 0) {
        M.pad(t, CH[ci].slice(1), eighth * 32, 'sine', 0.02, 1400);
        M.bassN(t, CH[ci][0] - 12, eighth * 32, 0.05, true);
      }
      M.fmel(t, b, [65, 67, 69, 71, 72, 74, 76, 77], 0.5 + M.tension * 0.3);
      if (b % 8 === 6 && Math.random() < 0.3) M.harp(t, pickRandom([77, 79, 81, 84]));
    },
    tension: true,
  },
  desert2: {
    bpm: 98,
    step(t, b, M) {
      const eighth = M.eighth; // A phrygian dominant, faster groove and a ney-like flute
      if (b % 32 === 0) {
        M.pad(t, [45, 52, 57, 61], eighth * 32, 'triangle', 0.013, 900 + M.tension * 900);
        M.bassN(t, 33, eighth * 32, 0.05, true);
      }
      const p = b % 8;
      if (p === 0 || p === 3 || p === 6) M.doum(t, 0.14);
      if (p === 2 || p === 5 || (p === 7 && Math.random() < 0.6)) M.tek(t, 0.045);
      if (p === 4 && Math.random() < 0.5) M.tek(t, 0.03);
      M.fmel(t, b, [69, 70, 73, 74, 76, 77, 79, 81, 82], 0.55 + M.tension * 0.3);
      if (b % 16 === 12 && Math.random() < 0.5) M.oud(t, pickRandom([57, 58, 61, 64]));
    },
    tension: true,
  },
  frost2: {
    bpm: 50,
    step(t, b, M) {
      const eighth = M.eighth; // C# minor, glassy bells and a high music box
      const CH = [
          [49, 56, 61, 64, 68],
          [45, 52, 57, 61, 64],
          [42, 54, 57, 61, 66],
          [44, 56, 59, 63, 68],
        ],
        ci = Math.floor(b / 32) % 4;
      if (b % 32 === 0) {
        M.pad(
          t,
          CH[ci].slice(1).map(n => n + 12),
          eighth * 32,
          'sine',
          0.017,
          2600
        );
        M.bassN(t, CH[ci][0], eighth * 32, 0.045, true);
      }
      if (b % 4 === 0 && Math.random() < 0.5) M.box(t, CH[ci][1 + ((b / 4) % 4)] + 24);
      if (Math.random() < 0.07) M.bell(t, pickRandom([85, 88, 92, 97]));
    },
    tension: true,
  },
  grove2: {
    bpm: 72,
    step(t, b, M) {
      const eighth = M.eighth; // G mixolydian, rolling harp and a pastoral flute
      const CH = [
          [43, 55, 59, 62, 67],
          [41, 53, 57, 60, 65],
          [48, 55, 60, 64, 67],
          [43, 55, 59, 62, 65],
        ],
        ci = Math.floor(b / 32) % 4;
      if (b % 32 === 0) {
        M.pad(t, CH[ci].slice(1), eighth * 32, 'triangle', 0.015, 1200);
        M.bassN(t, CH[ci][0], eighth * 32, 0.05, true);
      }
      const arp = [1, 2, 3, 4, 3, 2];
      if (Math.random() < 0.7) M.harp(t, CH[ci][arp[b % 6]] + 12);
      M.fmel(t, b, [67, 69, 71, 72, 74, 76, 77, 79], 0.4 + M.tension * 0.3);
    },
    tension: true,
  },
  spore2: {
    bpm: 56,
    step(t, b, M) {
      const eighth = M.eighth; // whole-tone dream with drifting bells
      const WT = [60, 62, 64, 66, 68, 70, 72, 74, 76, 78];
      if (b % 32 === 0) {
        const r = pickRandom([0, 2, 4]);
        M.pad(t, [48 + r, 60 + r, 64 + r, 68 + r], eighth * 32, 'sine', 0.018, 1600);
        M.bassN(t, 36 + r, eighth * 32, 0.04, true);
      }
      if (b % 2 === 0 && Math.random() < 0.35 + M.tension * 0.3) M.box(t, pickRandom(WT) + 12);
      if (b % 16 === 8 && Math.random() < 0.5) M.flute(t, pickRandom(WT), eighth * 6);
      if (Math.random() < 0.03) M.bell(t, pickRandom([86, 90, 94]));
    },
    tension: true,
  },
  // ---- inside Sabu's shop: a low drone, a far-off bell and something whispering
  crypt: {
    bpm: 50,
    step(t, b, M) {
      const eighth = M.eighth;
      if (b % 32 === 0) {
        M.pad(t, [38, 45, 50], eighth * 32, 'sawtooth', 0.006, 380);
        M.pad(t, [62, 63], eighth * 32, 'sine', 0.006, 900);
        M.bassN(t, 26, eighth * 32, 0.05, true);
      }
      if (b % 16 === 8 && Math.random() < 0.6) M.bell(t, pickRandom([74, 75, 79]));
      if (Math.random() < 0.05) M.wind(t, eighth * 6);
      if (b % 32 === 20 && Math.random() < 0.5) M.oud(t, pickRandom([50, 51, 55]));
    },
    tension: false,
  },
  campfire: {
    bpm: 62,
    step(t, b, M) {
      const eighth = M.eighth;
      const CH = [
        [50, 57, 61, 66],
        [55, 59, 62, 66],
        [47, 54, 57, 62],
        [45, 52, 57, 61],
      ];
      const ci = Math.floor(b / 16) % 4;
      if (b % 16 === 0) {
        M.pad(t, CH[ci], eighth * 16, 'sine', 0.02, 1200);
        M.bassN(t, CH[ci][0] - 12, eighth * 16, 0.05, true);
      }
      const arp = [0, 1, 2, 3, 2, 1, 3, 2];
      if (Math.random() < 0.78) M.box(t, CH[ci][arp[b % 8]] + 12 + (b % 16 >= 8 && b % 8 === 3 ? 12 : 0));
      if (Math.random() < 0.05) M.crackle(t);
    },
    tension: true,
  },
};
const Music = {
  enabled: true,
  started: false,
  tension: 0,
  target: 0,
  next: 0,
  beat: 0,
  last: 3,
  track: 'camp',
  want: 'camp',
  bus: null,
  eighth: 0.3,
  init() {
    if (this.started || !audioContext) return;
    this.started = true;
    const m = (this.master = audioContext.createGain());
    m.gain.value = 0;
    m.connect(audioContext.destination);
    m.gain.setTargetAtTime(this.enabled ? 0.7 * musicVol : 0, audioContext.currentTime + 0.1, 1.5);
    const len = (audioContext.sampleRate * 3.4) | 0,
      ir = audioContext.createBuffer(2, len, audioContext.sampleRate);
    for (let c = 0; c < 2; c++) {
      const d = ir.getChannelData(c);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.8);
    }
    const rv = (this.rev = audioContext.createConvolver());
    rv.buffer = ir;
    const gain = audioContext.createGain();
    gain.gain.value = 0.55;
    rv.connect(gain).connect(m);
    const dl = (this.delay = audioContext.createDelay(2));
    dl.delayTime.value = 0.66;
    const fb = audioContext.createGain();
    fb.gain.value = 0.36;
    const dlf = audioContext.createBiquadFilter();
    dlf.type = 'lowpass';
    dlf.frequency.value = 2000;
    dl.connect(dlf).connect(fb).connect(dl);
    const dg = audioContext.createGain();
    dg.gain.value = 0.4;
    dlf.connect(dg);
    dg.connect(m);
    dg.connect(rv);
    this.tb = audioContext.createGain();
    this.tb.gain.value = 1;
    this.tb.connect(m);
    this.switchTo(this.want, true);
    setInterval(() => this.tick(), 90);
  },
  lockUntil: 0,
  play(name) {
    this.want = name;
    if (this.started && audioContext && audioContext.currentTime < this.lockUntil) return;
    if (this.started && name !== this.track) this.switchTo(name);
  },
  hero(after) {
    this.want = after;
    if (!this.started) {
      this.want = 'hero';
      this.afterHero = after;
      return;
    }
    this.switchTo('hero');
    this.lockUntil = audioContext.currentTime + TRACKS.hero.len * this.eighth + 0.3;
  },
  switchTo(name, first) {
    const old = this.bus;
    if (old) {
      old.gain.setTargetAtTime(0, audioContext.currentTime, 0.7);
      setTimeout(() => {
        try {
          old.disconnect();
        } catch (error) {
          // already disconnected (the audio context was closed or reset): nothing left to clean up
        }
      }, 5000);
    }
    const bus = audioContext.createGain();
    bus.gain.value = first ? 1 : 0;
    bus.connect(this.master);
    if (!first) bus.gain.setTargetAtTime(1, audioContext.currentTime + 0.4, 0.8);
    this.bus = bus;
    this.track = name;
    this.beat = 0;
    this.resting = false;
    this.fRest = 0;
    this.heroMel = null;
    this.campMel = null;
    this.mi = null;
    this.motif = null;
    this.eighth = 60 / TRACKS[name].bpm / 2;
    this.delay.delayTime.setTargetAtTime(this.eighth * 3, audioContext.currentTime, 0.1);
    this.next = audioContext.currentTime + 0.25;
  },
  setEnabled(v) {
    this.enabled = v;
    this.applyVol();
  },
  applyVol() {
    if (this.master)
      this.master.gain.setTargetAtTime(this.enabled ? 0.7 * musicVol : 0, audioContext.currentTime, 0.3);
  },
  restAt: 0,
  restUntil: 0,
  resting: false,
  tick() {
    if (!audioContext || !this.started) return;
    {
      const now = audioContext.currentTime,
        lvl = TRACKS[this.track] && TRACKS[this.track].tension && state === 'play';
      if (!this.restAt) this.restAt = now + 80 + Math.random() * 70;
      if (!this.resting && lvl && now > this.restAt && this.tension < 0.3) {
        this.resting = true;
        this.restUntil = now + 18 + Math.random() * 24;
        if (this.bus) this.bus.gain.setTargetAtTime(0, now, 2.2);
      } else if (this.resting && (now > this.restUntil || !lvl || this.tension > 0.5)) {
        this.resting = false;
        this.restAt = now + 90 + Math.random() * 80;
        if (this.bus) this.bus.gain.setTargetAtTime(1, now, 2.5);
      }
    }
    if (this.lockUntil && audioContext.currentTime >= this.lockUntil) {
      this.lockUntil = 0;
      if (this.want !== this.track) this.switchTo(this.want);
    }
    if (this.afterHero && this.track === 'hero' && !this.lockUntil) {
      this.lockUntil = audioContext.currentTime + TRACKS.hero.len * this.eighth;
      this.want = this.afterHero;
      this.afterHero = null;
    }
    if (this.next < audioContext.currentTime - 1) this.next = audioContext.currentTime + 0.05;
    while (this.next < audioContext.currentTime + 0.35) {
      if (this.enabled && !this.resting) {
        const tr = TRACKS[this.track];
        tr.step(this.next, this.beat, this);
        if (tr.tension && this.tension > 0.1) {
          const b = this.beat;
          if (b % 4 === 0 || b % 8 === 3) this.thump(this.next, this.tension);
          if (b % 2 === 1) this.hat(this.next, this.tension);
        }
      }
      this.next += this.eighth;
      this.beat++;
    }
  },
  env(t, peak, att, dur, rel) {
    const gain = audioContext.createGain();
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.linearRampToValueAtTime(peak, t + att);
    gain.gain.setValueAtTime(peak, t + Math.max(att, dur - 0.05));
    gain.gain.linearRampToValueAtTime(0.0001, t + dur + rel);
    return gain;
  },
  pad(t, notes, dur, type, vol, cut) {
    const filter = audioContext.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = cut;
    const g = this.env(t, vol, Math.min(2.4, dur * 0.3), dur, 2.5);
    filter.connect(g);
    g.connect(this.bus);
    g.connect(this.rev);
    for (const note of notes)
      for (const d of [-7, 7]) {
        const oscillator = audioContext.createOscillator();
        oscillator.type = type;
        oscillator.frequency.value = midiToFrequency(note);
        oscillator.detune.value = d;
        oscillator.connect(filter);
        oscillator.start(t);
        oscillator.stop(t + dur + 2.7);
      }
  },
  bassN(t, n, dur, vol, slow) {
    const oscillator = audioContext.createOscillator(),
      g = this.env(t, vol, slow ? 1.2 : 0.02, dur, slow ? 1 : 0.15);
    oscillator.type = 'sine';
    oscillator.frequency.value = midiToFrequency(n);
    oscillator.connect(g).connect(this.bus);
    oscillator.start(t);
    oscillator.stop(t + dur + 1.2);
  },
  pluck(t, scale, type, vol, dec) {
    this.last = clamp(this.last + Math.floor(Math.random() * 5) - 2, 0, scale.length - 1);
    const oscillator = audioContext.createOscillator(),
      gain = audioContext.createGain();
    oscillator.type = type;
    oscillator.frequency.value = midiToFrequency(scale[this.last]);
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.linearRampToValueAtTime(vol, t + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dec);
    oscillator.connect(gain);
    gain.connect(this.bus);
    gain.connect(this.delay);
    gain.connect(this.rev);
    oscillator.start(t);
    oscillator.stop(t + dec + 0.1);
  },
  bell(t, n) {
    const f = midiToFrequency(n);
    for (const [m, v] of [
      [1, 0.03],
      [2.76, 0.012],
      [5.4, 0.006],
    ]) {
      const oscillator = audioContext.createOscillator(),
        gain = audioContext.createGain();
      oscillator.type = 'sine';
      oscillator.frequency.value = f * m;
      gain.gain.setValueAtTime(v, t);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 3.5);
      oscillator.connect(gain);
      gain.connect(this.rev);
      gain.connect(this.bus);
      oscillator.start(t);
      oscillator.stop(t + 3.6);
    }
  },
  brass(t, n, dur) {
    const filter = audioContext.createBiquadFilter();
    filter.type = 'lowpass';
    filter.Q.value = 2;
    filter.frequency.setValueAtTime(420, t);
    filter.frequency.linearRampToValueAtTime(1900, t + 0.07);
    filter.frequency.linearRampToValueAtTime(1100, t + 0.35);
    const g = this.env(t, 0.042, 0.05, dur, 0.22);
    filter.connect(g);
    g.connect(this.bus);
    g.connect(this.rev);
    for (const d of [-6, 0, 6]) {
      const oscillator = audioContext.createOscillator();
      oscillator.type = 'sawtooth';
      oscillator.frequency.value = midiToFrequency(n);
      oscillator.detune.value = d;
      const vib = audioContext.createOscillator(),
        gain = audioContext.createGain();
      vib.frequency.value = 5.5;
      gain.gain.value = dur > 0.6 ? 4 : 0;
      vib.connect(gain).connect(oscillator.detune);
      oscillator.connect(filter);
      oscillator.start(t);
      vib.start(t);
      oscillator.stop(t + dur + 0.25);
      vib.stop(t + dur + 0.25);
    }
  },
  timp(t, n, vol) {
    const oscillator = audioContext.createOscillator(),
      gain = audioContext.createGain();
    oscillator.type = 'sine';
    oscillator.frequency.setValueAtTime(midiToFrequency(n) * 1.05, t);
    oscillator.frequency.exponentialRampToValueAtTime(midiToFrequency(n), t + 0.1);
    gain.gain.setValueAtTime(vol, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 1.2);
    oscillator.connect(gain);
    gain.connect(this.bus);
    gain.connect(this.rev);
    oscillator.start(t);
    oscillator.stop(t + 1.25);
  },
  snare(t, vol) {
    const source = audioContext.createBufferSource(),
      filter = audioContext.createBiquadFilter(),
      gain = audioContext.createGain();
    source.buffer = noiseBuf();
    filter.type = 'bandpass';
    filter.frequency.value = 2200;
    filter.Q.value = 0.8;
    gain.gain.setValueAtTime(vol, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.12);
    source.connect(filter).connect(gain);
    gain.connect(this.bus);
    gain.connect(this.rev);
    source.start(t, Math.random());
    source.stop(t + 0.14);
  },
  doum(t, vol) {
    const oscillator = audioContext.createOscillator(),
      gain = audioContext.createGain();
    oscillator.type = 'sine';
    oscillator.frequency.setValueAtTime(110, t);
    oscillator.frequency.exponentialRampToValueAtTime(52, t + 0.25);
    gain.gain.setValueAtTime(vol, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.4);
    oscillator.connect(gain);
    gain.connect(this.bus);
    oscillator.start(t);
    oscillator.stop(t + 0.45);
  },
  tek(t, vol) {
    const source = audioContext.createBufferSource(),
      filter = audioContext.createBiquadFilter(),
      gain = audioContext.createGain();
    source.buffer = noiseBuf();
    filter.type = 'bandpass';
    filter.frequency.value = 3200;
    filter.Q.value = 3;
    gain.gain.setValueAtTime(vol, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.06);
    source.connect(filter).connect(gain);
    gain.connect(this.bus);
    gain.connect(this.rev);
    source.start(t, Math.random());
    source.stop(t + 0.08);
  },
  oud(t, n) {
    const filter = audioContext.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(2400, t);
    filter.frequency.exponentialRampToValueAtTime(700, t + 0.4);
    const gain = audioContext.createGain();
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.linearRampToValueAtTime(0.05, t + 0.005);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.9);
    filter.connect(gain);
    gain.connect(this.bus);
    gain.connect(this.delay);
    gain.connect(this.rev);
    for (const m of [1, 2]) {
      const oscillator = audioContext.createOscillator();
      oscillator.type = m === 1 ? 'sawtooth' : 'triangle';
      oscillator.frequency.setValueAtTime(midiToFrequency(n) * m * 1.012, t);
      oscillator.frequency.exponentialRampToValueAtTime(midiToFrequency(n) * m, t + 0.05);
      oscillator.connect(filter);
      oscillator.start(t);
      oscillator.stop(t + 1);
    }
  },
  flute(t, n, dur) {
    const f = midiToFrequency(n),
      g = this.env(t, 0.042, 0.09, dur, 0.35);
    g.connect(this.bus);
    g.connect(this.rev);
    g.connect(this.delay);
    const oscillator = audioContext.createOscillator(),
      o2 = audioContext.createOscillator(),
      vib = audioContext.createOscillator(),
      gain = audioContext.createGain(),
      g2 = audioContext.createGain();
    oscillator.type = 'sine';
    o2.type = 'triangle';
    oscillator.frequency.value = f;
    o2.frequency.value = f * 2;
    g2.gain.value = 0.18;
    vib.frequency.value = 5.2;
    gain.gain.setValueAtTime(0, t);
    gain.gain.linearRampToValueAtTime(dur > 0.6 ? 9 : 2, t + Math.min(0.5, dur * 0.6));
    vib.connect(gain);
    gain.connect(oscillator.detune);
    gain.connect(o2.detune);
    oscillator.connect(g);
    o2.connect(g2).connect(g);
    oscillator.start(t);
    o2.start(t);
    vib.start(t);
    oscillator.stop(t + dur + 0.4);
    o2.stop(t + dur + 0.4);
    vib.stop(t + dur + 0.4);
    const source = audioContext.createBufferSource(),
      filter = audioContext.createBiquadFilter(),
      bg = audioContext.createGain();
    source.buffer = noiseBuf();
    filter.type = 'bandpass';
    filter.frequency.value = f * 2;
    filter.Q.value = 2;
    bg.gain.setValueAtTime(0.012, t);
    bg.gain.exponentialRampToValueAtTime(0.0001, t + 0.25);
    source.connect(filter).connect(bg).connect(this.bus);
    source.start(t, Math.random());
    source.stop(t + 0.3);
  },
  harp(t, n) {
    for (const [m, ty, v] of [
      [1, 'triangle', 0.022],
      [2, 'sine', 0.006],
    ]) {
      const oscillator = audioContext.createOscillator(),
        gain = audioContext.createGain();
      oscillator.type = ty;
      oscillator.frequency.value = midiToFrequency(n) * m;
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.linearRampToValueAtTime(v, t + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 2.2);
      oscillator.connect(gain);
      gain.connect(this.bus);
      gain.connect(this.rev);
      oscillator.start(t);
      oscillator.stop(t + 2.3);
    }
  },
  wind(t, dur) {
    const source = audioContext.createBufferSource(),
      filter = audioContext.createBiquadFilter(),
      g = this.env(t, 0.02, dur * 0.4, dur * 0.6, dur * 0.4);
    source.buffer = noiseBuf();
    source.loop = true;
    filter.type = 'bandpass';
    filter.Q.value = 1.2;
    filter.frequency.setValueAtTime(300, t);
    filter.frequency.linearRampToValueAtTime(700, t + dur * 0.5);
    filter.frequency.linearRampToValueAtTime(350, t + dur);
    source.connect(filter).connect(g);
    g.connect(this.bus);
    g.connect(this.rev);
    source.start(t);
    source.stop(t + dur + 0.1);
  },
  box(t, n) {
    for (const [m, v] of [
      [1, 0.03],
      [4, 0.006],
    ]) {
      const oscillator = audioContext.createOscillator(),
        gain = audioContext.createGain();
      oscillator.type = 'sine';
      oscillator.frequency.value = midiToFrequency(n) * m;
      gain.gain.setValueAtTime(v, t);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + (m === 1 ? 1.6 : 0.3));
      oscillator.connect(gain);
      gain.connect(this.bus);
      gain.connect(this.rev);
      oscillator.start(t);
      oscillator.stop(t + 1.7);
    }
  },
  crackle(t) {
    for (let i = 0; i < 3; i++) {
      const source = audioContext.createBufferSource(),
        filter = audioContext.createBiquadFilter(),
        gain = audioContext.createGain();
      source.buffer = noiseBuf();
      filter.type = 'highpass';
      filter.frequency.value = 3000;
      const tt = t + i * 0.05 * Math.random();
      gain.gain.setValueAtTime(0.02, tt);
      gain.gain.exponentialRampToValueAtTime(0.0001, tt + 0.02);
      source.connect(filter).connect(gain).connect(this.bus);
      source.start(tt, Math.random());
      source.stop(tt + 0.03);
    }
  },
  tom(t, f0, vol) {
    const oscillator = audioContext.createOscillator(),
      gain = audioContext.createGain();
    oscillator.type = 'sine';
    oscillator.frequency.setValueAtTime(f0 * 1.7, t);
    oscillator.frequency.exponentialRampToValueAtTime(f0, t + 0.09);
    gain.gain.setValueAtTime(vol, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.55);
    oscillator.connect(gain);
    gain.connect(this.bus);
    gain.connect(this.rev);
    oscillator.start(t);
    oscillator.stop(t + 0.6);
    const source = audioContext.createBufferSource(),
      filter = audioContext.createBiquadFilter(),
      ng = audioContext.createGain();
    source.buffer = noiseBuf();
    filter.type = 'lowpass';
    filter.frequency.value = 900;
    ng.gain.setValueAtTime(vol * 0.35, t);
    ng.gain.exponentialRampToValueAtTime(0.0001, t + 0.08);
    source.connect(filter).connect(ng).connect(this.bus);
    source.start(t, Math.random());
    source.stop(t + 0.1);
  },
  guitar(t, n, vol) {
    const filter = audioContext.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(3400, t);
    filter.frequency.exponentialRampToValueAtTime(700, t + 0.5);
    const gain = audioContext.createGain();
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.linearRampToValueAtTime(vol, t + 0.004);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 1.9);
    filter.connect(gain);
    gain.connect(this.bus);
    gain.connect(this.rev);
    for (const [ty, m, v] of [
      ['sawtooth', 1, 0.45],
      ['triangle', 2, 0.3],
      ['sine', 1, 1],
    ]) {
      const oscillator = audioContext.createOscillator(),
        og = audioContext.createGain();
      oscillator.type = ty;
      oscillator.frequency.value = midiToFrequency(n) * m;
      oscillator.detune.value = (Math.random() - 0.5) * 7;
      og.gain.value = v;
      oscillator.connect(og).connect(filter);
      oscillator.start(t);
      oscillator.stop(t + 2);
    }
  },
  cricket(t) {
    const f = 4200 + Math.random() * 700;
    for (let k = 0; k < 3; k++) {
      const oscillator = audioContext.createOscillator(),
        gain = audioContext.createGain(),
        tt = t + k * 0.055;
      oscillator.type = 'sine';
      oscillator.frequency.value = f;
      gain.gain.setValueAtTime(0.0001, tt);
      gain.gain.linearRampToValueAtTime(0.005, tt + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.0001, tt + 0.035);
      oscillator.connect(gain);
      gain.connect(this.bus);
      oscillator.start(tt);
      oscillator.stop(tt + 0.04);
    }
  },
  cymbal(t, vol) {
    const source = audioContext.createBufferSource(),
      filter = audioContext.createBiquadFilter(),
      gain = audioContext.createGain();
    source.buffer = noiseBuf();
    filter.type = 'highpass';
    filter.frequency.value = 5000;
    gain.gain.setValueAtTime(vol, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 1.6);
    source.connect(filter).connect(gain);
    gain.connect(this.bus);
    gain.connect(this.rev);
    source.start(t, Math.random());
    source.stop(t + 1.7);
  },
  fmel(t, b, scale, prob) {
    if (this.fRest > b) return;
    if (Math.random() > prob * 0.35) {
      this.fRest = b + 1;
      return;
    }
    this.fi = clamp((this.fi ?? 3) + pickRandom([-2, -1, -1, 1, 1, 2, 0]), 0, scale.length - 1);
    const d = pickRandom([2, 2, 3, 4, 6]);
    this.flute(t, scale[this.fi], this.eighth * d * 0.95);
    this.fRest = b + d + (Math.random() < 0.3 ? 4 : 0);
  },
  thump(t, ten) {
    const oscillator = audioContext.createOscillator(),
      gain = audioContext.createGain();
    oscillator.type = 'sine';
    oscillator.frequency.setValueAtTime(95, t);
    oscillator.frequency.exponentialRampToValueAtTime(42, t + 0.3);
    gain.gain.setValueAtTime(0.2 * ten, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.35);
    oscillator.connect(gain).connect(this.tb);
    oscillator.start(t);
    oscillator.stop(t + 0.4);
  },
  hat(t, ten) {
    const source = audioContext.createBufferSource(),
      filter = audioContext.createBiquadFilter(),
      gain = audioContext.createGain();
    source.buffer = noiseBuf();
    filter.type = 'highpass';
    filter.frequency.value = 7000;
    gain.gain.setValueAtTime(0.025 * ten, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.05);
    source.connect(filter).connect(gain).connect(this.tb);
    source.start(t, Math.random());
    source.stop(t + 0.06);
  },
};
const Ambient = {
  g: null,
  init() {
    if (this.g || !audioContext) return;
    const source = audioContext.createBufferSource();
    source.buffer = noiseBuf();
    source.loop = true;
    const filter = audioContext.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 900;
    filter.Q.value = 0.5;
    this.g = audioContext.createGain();
    this.g.gain.value = 0;
    source.connect(filter).connect(this.g).connect(audioContext.destination);
    source.start();
  },
  set(v) {
    if (this.g) this.g.gain.setTargetAtTime(muted ? 0 : v * sfxVol, audioContext.currentTime, 0.25);
  },
};
const TRACKSETS = {
  normal: ['cave', 'cave2', 'cave3'],
  hot: ['desert', 'desert2'],
  cold: ['frost', 'frost2'],
  moss: ['grove', 'grove2'],
  shroom: ['spore', 'spore2'],
};
let levelMusic = null,
  lastLevelMusic = null;
function pickLevelMusic() {
  const L = TRACKSETS[biome] || TRACKSETS.normal,
    opts = L.filter(n => n !== lastLevelMusic);
  levelMusic = pickRandom(opts.length ? opts : L);
  lastLevelMusic = levelMusic;
}
const levelTrack = () => levelMusic || (TRACKSETS[biome] || TRACKSETS.normal)[0];
