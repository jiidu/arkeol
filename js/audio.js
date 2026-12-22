/*
  Arkeol v0.3.5 · Copyright (C) 2026 JP Hakoluoto
  Free software under the GNU GPL v3 or later, with an attribution term (see LICENSE and NOTICE).
*/
'use strict';
/* =========================================================== audio */
let audioContext = null,
  muted = false;
// The default volumes; the music sits well under the sound effects so they carry.
const DEFAULT_MUSIC_VOLUME = 0.45;
const DEFAULT_SFX_VOLUME = 1;
let musicVol = DEFAULT_MUSIC_VOLUME,
  sfxVol = DEFAULT_SFX_VOLUME,
  shakeOn = true;
try {
  const savedSettings = JSON.parse(localStorage.getItem('arkeol-settings') || 'null');
  if (savedSettings) {
    musicVol = savedSettings.music ?? DEFAULT_MUSIC_VOLUME;
    sfxVol = savedSettings.sfx ?? DEFAULT_SFX_VOLUME;
    shakeOn = savedSettings.shake ?? true;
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
    const addEchoTap = (delaySeconds, feedback, cutoff) => {
      const delay = audioContext.createDelay(1);
      delay.delayTime.value = delaySeconds;
      const gain = audioContext.createGain();
      gain.gain.value = feedback;
      const filter = audioContext.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = cutoff;
      delay.connect(filter).connect(gain).connect(delay);
      this.in.connect(delay);
      const output = audioContext.createGain();
      output.gain.value = 0.55;
      filter.connect(output).connect(sfxDestination());
      return output;
    };
    addEchoTap(0.19, 0.36, 1700);
    addEchoTap(0.31, 0.28, 1100);
  },
  wet(level) {
    if (this.in) this.in.gain.setTargetAtTime(level, audioContext.currentTime, 0.5);
  },
};
// Every sound effect (and its echo) plays through one gain node that lifts them all by
// SFX_LOUDNESS: their own levels were set quiet, and they were lost under the music.
const SFX_LOUDNESS = 1.6;
let sfxOutput = null;
function sfxDestination() {
  if (!sfxOutput) {
    sfxOutput = audioContext.createGain();
    sfxOutput.gain.value = SFX_LOUDNESS;
    sfxOutput.connect(audioContext.destination);
  }
  return sfxOutput;
}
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
function tone(frequency, duration, type, volume, slide) {
  if (!audioContext || muted) return;
  const now = audioContext.currentTime,
    oscillator = audioContext.createOscillator(),
    gain = audioContext.createGain();
  oscillator.type = type || 'square';
  oscillator.frequency.setValueAtTime(frequency, now);
  if (slide) oscillator.frequency.linearRampToValueAtTime(Math.max(30, frequency + slide), now + duration);
  gain.gain.setValueAtTime(Math.max(0.0001, (volume || 0.05) * sfxVol), now);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
  oscillator.connect(gain).connect(sfxDestination());
  oscillator.start(now);
  oscillator.stop(now + duration + 0.02);
}
let cachedNoiseBuffer = null;
function noiseBuf() {
  if (!cachedNoiseBuffer) {
    cachedNoiseBuffer = audioContext.createBuffer(1, audioContext.sampleRate * 2, audioContext.sampleRate);
    const samples = cachedNoiseBuffer.getChannelData(0);
    for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
  }
  return cachedNoiseBuffer;
}
function noise(duration, volume, freq, type) {
  if (!audioContext || muted) return;
  const now = audioContext.currentTime,
    source = audioContext.createBufferSource(),
    filter = audioContext.createBiquadFilter(),
    gain = audioContext.createGain();
  source.buffer = noiseBuf();
  filter.type = type || 'lowpass';
  filter.frequency.value = freq || 1200;
  gain.gain.setValueAtTime(Math.max(0.0001, volume * sfxVol), now);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
  source.connect(filter).connect(gain).connect(sfxDestination());
  if (Echo.in) gain.connect(Echo.in);
  source.start(now, Math.random() * 1.5);
  source.stop(now + duration + 0.02);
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
    [523, 659, 784, 1047].forEach((frequency, i) =>
      setTimeout(() => tone(frequency, 0.35, 'triangle', 0.06), i * 110)
    );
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
    [659, 880, 1175].forEach((frequency, i) =>
      setTimeout(() => tone(frequency, 0.22, 'triangle', 0.05), i * 90)
    );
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
    const now = audioContext.currentTime,
      oscillator = audioContext.createOscillator(),
      vibrato = audioContext.createOscillator(),
      gain = audioContext.createGain(),
      howlGain = audioContext.createGain();
    oscillator.type = 'sine';
    oscillator.frequency.setValueAtTime(360, now);
    oscillator.frequency.linearRampToValueAtTime(620, now + 0.5);
    oscillator.frequency.linearRampToValueAtTime(540, now + 1.3);
    oscillator.frequency.linearRampToValueAtTime(420, now + 1.7);
    vibrato.frequency.value = 6;
    gain.gain.value = 9;
    vibrato.connect(gain).connect(oscillator.frequency);
    howlGain.gain.setValueAtTime(0.0001, now);
    howlGain.gain.linearRampToValueAtTime(0.05 * sfxVol + 0.0001, now + 0.3);
    howlGain.gain.linearRampToValueAtTime(0.0001, now + 1.8);
    oscillator.connect(howlGain).connect(sfxDestination());
    if (Music.rev) howlGain.connect(Music.rev);
    oscillator.start(now);
    vibrato.start(now);
    oscillator.stop(now + 1.9);
    vibrato.stop(now + 1.9);
  },
  groan: (loudness = 1) => {
    if (!audioContext || muted) return;
    const now = audioContext.currentTime,
      gain = audioContext.createGain(),
      filter = audioContext.createBiquadFilter();
    filter.type = 'bandpass';
    filter.Q.value = 4;
    filter.frequency.setValueAtTime(380, now);
    filter.frequency.linearRampToValueAtTime(720, now + 0.6);
    filter.frequency.linearRampToValueAtTime(280, now + 1.6);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.14 * loudness * sfxVol + 0.0001, now + 0.25);
    gain.gain.linearRampToValueAtTime(0.0001, now + 1.8);
    filter.connect(gain);
    gain.connect(sfxDestination());
    if (Music.rev) gain.connect(Music.rev);
    for (const [frequency, detune] of [
      [68, 0],
      [71, 8],
      [102, -6],
    ]) {
      const oscillator = audioContext.createOscillator();
      oscillator.type = 'sawtooth';
      oscillator.frequency.setValueAtTime(frequency, now);
      oscillator.frequency.linearRampToValueAtTime(frequency * 0.8, now + 1.7);
      oscillator.detune.value = detune;
      const lfo = audioContext.createOscillator(),
        lfoGain = audioContext.createGain();
      lfo.frequency.value = 7;
      lfoGain.gain.value = 22;
      lfo.connect(lfoGain).connect(oscillator.detune);
      oscillator.connect(filter);
      oscillator.start(now);
      lfo.start(now);
      oscillator.stop(now + 1.9);
      lfo.stop(now + 1.9);
    }
    const source = audioContext.createBufferSource();
    source.buffer = noiseBuf();
    const hissFilter = audioContext.createBiquadFilter();
    hissFilter.type = 'bandpass';
    hissFilter.frequency.value = 900;
    const hissGain = audioContext.createGain();
    hissGain.gain.setValueAtTime(0.05 * loudness * sfxVol + 0.0001, now);
    hissGain.gain.linearRampToValueAtTime(0.0001, now + 1.6);
    source.connect(hissFilter).connect(hissGain).connect(sfxDestination());
    source.start(now);
    source.stop(now + 1.7);
  },
  snakeHiss: () => {
    noise(0.7, 0.09, 5200, 'highpass');
    noise(0.5, 0.04, 2600, 'bandpass');
  },
  whoosh: () => {
    noise(0.25, 0.07, 900, 'bandpass');
    tone(180, 0.2, 'triangle', 0.03, 140);
  },
  step: floorTile => {
    if (!audioContext || muted) return;
    const now = audioContext.currentTime,
      source = audioContext.createBufferSource(),
      filter = audioContext.createBiquadFilter(),
      gain = audioContext.createGain();
    source.buffer = noiseBuf();
    filter.type = 'bandpass';
    const soft = floorTile === DIRT,
      ice = floorTile === ICE,
      brick = floorTile === BRICK || floorTile === GLYPH || floorTile === SHOP_WALL;
    filter.frequency.value = (ice ? 3200 : soft ? 520 : brick ? 1500 : 1100) * (0.9 + Math.random() * 0.2);
    filter.Q.value = soft ? 0.8 : 1.7;
    gain.gain.setValueAtTime((soft ? 0.09 : 0.12) * sfxVol + 0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + (soft ? 0.09 : 0.06));
    source.connect(filter).connect(gain);
    gain.connect(sfxDestination());
    if (Echo.in) gain.connect(Echo.in);
    source.start(now, Math.random() * 1.5);
    source.stop(now + 0.12);
    const oscillator = audioContext.createOscillator(),
      thudGain = audioContext.createGain();
    oscillator.type = 'sine';
    oscillator.frequency.setValueAtTime(soft ? 90 : 150, now);
    oscillator.frequency.exponentialRampToValueAtTime(48, now + 0.07);
    thudGain.gain.setValueAtTime(0.05 * sfxVol + 0.0001, now);
    thudGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.08);
    oscillator.connect(thudGain);
    thudGain.connect(sfxDestination());
    if (Echo.in) thudGain.connect(Echo.in);
    oscillator.start(now);
    oscillator.stop(now + 0.1);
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
    const dropCount = 1 + ((Math.random() * 3) | 0);
    for (let i = 0; i < dropCount; i++)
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
      for (let speck = 0; speck < 10; speck++)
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
    const pebbleCount = 4 + ((Math.random() * 5) | 0);
    let delayMs = 0;
    for (let i = 0; i < pebbleCount; i++) {
      delayMs += 40 + Math.random() * 120;
      setTimeout(() => tone(500 + Math.random() * 700, 0.03, 'square', 0.012, -200), delayMs);
    }
  },
  ambGust: () => {
    if (!audioContext || muted) return;
    const now = audioContext.currentTime,
      source = audioContext.createBufferSource(),
      filter = audioContext.createBiquadFilter(),
      gain = audioContext.createGain();
    source.buffer = noiseBuf();
    source.loop = true;
    filter.type = 'bandpass';
    filter.Q.value = 6;
    filter.frequency.setValueAtTime(260, now);
    filter.frequency.linearRampToValueAtTime(620, now + 1.4);
    filter.frequency.linearRampToValueAtTime(300, now + 3);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.06 * sfxVol + 0.0001, now + 1.2);
    gain.gain.linearRampToValueAtTime(0.0001, now + 3.1);
    source.connect(filter).connect(gain).connect(sfxDestination());
    if (Echo.in) gain.connect(Echo.in);
    source.start(now);
    source.stop(now + 3.2);
  },
  ambWhisper: () => {
    if (!audioContext || muted) return;
    const now = audioContext.currentTime;
    for (let i = 0; i < 3; i++) {
      const source = audioContext.createBufferSource(),
        filter = audioContext.createBiquadFilter(),
        gain = audioContext.createGain();
      source.buffer = noiseBuf();
      filter.type = 'bandpass';
      filter.Q.value = 9;
      const whisperStart = now + i * 0.35;
      filter.frequency.setValueAtTime(900 + Math.random() * 1200, whisperStart);
      filter.frequency.linearRampToValueAtTime(600 + Math.random() * 900, whisperStart + 0.3);
      gain.gain.setValueAtTime(0.0001, whisperStart);
      gain.gain.linearRampToValueAtTime(0.05 * sfxVol + 0.0001, whisperStart + 0.08);
      gain.gain.linearRampToValueAtTime(0.0001, whisperStart + 0.34);
      source.connect(filter).connect(gain).connect(sfxDestination());
      if (Echo.in) gain.connect(Echo.in);
      source.start(whisperStart, Math.random());
      source.stop(whisperStart + 0.4);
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
    step(time, beat, music) {
      const eighth = music.eighth;
      // D minor, two bars per chord: Dm · Bb · Gm · A
      const chords = [
        [50, 57, 62, 65],
        [46, 53, 58, 62],
        [43, 50, 55, 58],
        [45, 52, 57, 61],
      ];
      const chordIndex = Math.floor(beat / 16) % 4,
        pos = beat % 16;
      if (pos === 0) {
        music.pad(time, chords[chordIndex], eighth * 16, 'sawtooth', 0.009, 900);
        music.pad(
          time,
          chords[chordIndex].slice(1).map(note => note + 12),
          eighth * 16,
          'sine',
          0.012,
          2200
        );
        music.bassN(time, chords[chordIndex][0] - 12, eighth * 16, 0.06, true);
      }
      if (beat % 64 === 0) music.bassN(time, 26, eighth * 64, 0.04, true);
      if (beat % 64 === 56)
        for (let roll = 0; roll < 8; roll++) music.timp(time + (roll * eighth) / 2, 38, 0.02 + roll * 0.012);
      if (pos === 0 && chordIndex === 0) music.timp(time, 38, 0.14);
      const arpeggio = [0, 1, 2, 3, 2, 3, 1, 2];
      if (Math.random() < 0.55)
        music.harp(time, chords[chordIndex][arpeggio[beat % 8]] + 12 + (beat % 16 >= 8 ? 12 : 0));
      if (beat % 32 === 0) music.wind(time, eighth * 30);
      // the ocarina melody plays every other pass, leaving room for the harp to breathe
      const melody = [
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
      if (Math.floor(beat / 64) % 2 === 0) {
        let beatOffset = 0;
        for (const [note, length] of melody) {
          if (beat % 64 === beatOffset && note)
            music.flute(time, note + (Math.floor(beat / 128) % 2 ? 0 : 12), eighth * length * 0.96);
          beatOffset += length;
        }
      }
      if (Math.random() < 0.015) music.bell(time, pickRandom([86, 89, 93]));
    },
    tension: false,
  },
  cave: {
    bpm: 68,
    step(time, beat, music) {
      const eighth = music.eighth;
      const chords = [
          [57, 64, 71, 72, 76],
          [53, 60, 67, 69, 76],
          [50, 57, 65, 69, 72],
          [52, 59, 67, 71, 74],
        ],
        BASS = [33, 29, 26, 28];
      if (beat % 32 === 0) {
        const chordIndex = (beat / 32) % 4;
        music.pad(
          time,
          chords[chordIndex].slice(1),
          eighth * 32,
          'triangle',
          0.022,
          900 + music.tension * 1400
        );
        music.bassN(time, BASS[chordIndex] + 12, eighth * 32, 0.06, true);
      }
      if (beat % 2 === 0 && Math.random() < 0.28 + music.tension * 0.4)
        music.pluck(time, [69, 72, 74, 76, 79, 81, 84], 'triangle', 0.045, 1.5);
      if (Math.random() < 0.02) music.bell(time, pickRandom([81, 84, 88]));
    },
    tension: true,
  },
  desert: {
    bpm: 84,
    step(time, beat, music) {
      const eighth = music.eighth;
      const chords = [
        [50, 54, 57, 62],
        [51, 55, 58, 63],
        [50, 54, 57, 62],
        [48, 51, 55, 60],
      ];
      if (beat % 32 === 0) {
        const chordIndex = (beat / 32) % 4;
        music.pad(time, chords[chordIndex], eighth * 32, 'triangle', 0.016, 800 + music.tension * 1000);
        music.bassN(time, 38, eighth * 32, 0.05, true);
      }
      const eighthInBar = beat % 8;
      if (eighthInBar === 0 || eighthInBar === 5) music.doum(time, 0.16);
      if (eighthInBar === 3 || eighthInBar === 6 || (eighthInBar === 7 && Math.random() < 0.5))
        music.tek(time, 0.05);
      const hijazScale = [62, 63, 66, 67, 69, 70, 72, 74, 75, 78];
      if (beat % 16 === 0) {
        music.motif = [];
        let i = 2 + ((Math.random() * 3) | 0);
        for (let motifStep = 0; motifStep < 8; motifStep++) {
          i = clamp(i + ((Math.random() * 5) | 0) - 2, 0, hijazScale.length - 1);
          music.motif.push(Math.random() < 0.7 ? hijazScale[i] : 0);
        }
      }
      if (beat % 2 === 0 && music.motif) {
        const note = music.motif[(beat % 16) / 2];
        if (note && Math.random() < 0.7 + music.tension * 0.2) music.oud(time, note);
      }
    },
    tension: true,
  },
  frost: {
    bpm: 56,
    step(time, beat, music) {
      const eighth = music.eighth;
      const chords = [
        [52, 59, 64, 66, 71],
        [48, 55, 60, 64, 67],
        [50, 57, 62, 66, 69],
        [47, 54, 59, 62, 66],
      ];
      if (beat % 32 === 0) {
        const chordIndex = (beat / 32) % 4;
        music.pad(
          time,
          chords[chordIndex].slice(1).map(note => note + 12),
          eighth * 32,
          'sine',
          0.018,
          2400
        );
        music.bassN(time, chords[chordIndex][0], eighth * 32, 0.05, true);
      }
      if (beat % 2 === 0 && Math.random() < 0.22 + music.tension * 0.4)
        music.pluck(time, [76, 79, 81, 83, 86, 88, 91], 'sine', 0.035, 2.2);
      if (Math.random() < 0.05) music.bell(time, pickRandom([88, 91, 93, 95]));
    },
    tension: true,
  },
  grove: {
    bpm: 64,
    step(time, beat, music) {
      const eighth = music.eighth;
      const chords = [
        [52, 59, 62, 66, 71],
        [45, 52, 57, 61, 64],
        [52, 59, 62, 66, 69],
        [50, 57, 62, 66, 69],
      ];
      if (beat % 32 === 0) {
        const chordIndex = (beat / 32) % 4;
        music.pad(time, chords[chordIndex].slice(1), eighth * 32, 'triangle', 0.018, 1100);
        music.bassN(time, chords[chordIndex][0], eighth * 32, 0.05, true);
      }
      if (beat % 2 === 0 && Math.random() < 0.3 + music.tension * 0.35)
        music.pluck(time, [64, 66, 67, 69, 71, 73, 74, 76], 'triangle', 0.04, 1.3);
      if (beat % 8 === 4 && Math.random() < 0.4) music.harp(time, pickRandom([76, 78, 81, 83]));
    },
    tension: true,
  },
  spore: {
    bpm: 54,
    step(time, beat, music) {
      const eighth = music.eighth;
      const chords = [
        [53, 60, 64, 69, 71],
        [50, 57, 62, 64, 69],
        [55, 62, 66, 69, 74],
        [52, 59, 64, 67, 71],
      ];
      if (beat % 32 === 0) {
        const chordIndex = (beat / 32) % 4;
        music.pad(
          time,
          chords[chordIndex].slice(1).map(note => note + 12),
          eighth * 32,
          'sine',
          0.02,
          1800
        );
        music.bassN(time, chords[chordIndex][0], eighth * 32, 0.045, true);
      }
      if (beat % 2 === 0 && Math.random() < 0.32 + music.tension * 0.3)
        music.box(time, pickRandom([77, 79, 81, 83, 84, 86, 88]));
      if (Math.random() < 0.03) music.bell(time, pickRandom([89, 91, 95]));
    },
    tension: true,
  },
  // ---- run start: an original heroic march, played once (~17 s) before the level music
  // ---- run start: a short drum call (~9 s) – taiko-like toms building into a snare roll and one brass hit
  hero: {
    bpm: 126,
    len: 35,
    step(time, beat, music) {
      const eighth = music.eighth;
      if (beat >= 35) return;
      const bar = beat >> 3,
        eighthInBar = beat % 8;
      if (bar < 4) {
        if (eighthInBar === 0 || eighthInBar === 3 || eighthInBar === 6)
          music.tom(time, 52, bar === 0 ? 0.16 : 0.22);
        if (bar >= 1 && (eighthInBar === 5 || eighthInBar === 7)) music.tom(time, 88, 0.11);
        if (bar >= 2 && (eighthInBar === 2 || eighthInBar === 6)) music.snare(time, 0.075);
        if (bar >= 2 && eighthInBar % 2 === 1) music.snare(time + eighth / 2, 0.03);
        if (bar === 3) {
          music.snare(time, 0.03 + eighthInBar * 0.012);
          music.snare(time + eighth / 2, 0.035 + eighthInBar * 0.012);
          if (eighthInBar >= 4) music.tom(time + eighth / 4, [150, 124, 102, 80][eighthInBar - 4], 0.15);
        }
        if (eighthInBar === 0) music.timp(time, 38, 0.05 + bar * 0.035);
        if (beat === 0) music.cymbal(time, 0.025);
        if (beat === 24) music.cymbal(time, 0.04);
      }
      if (beat === 32) {
        music.tom(time, 46, 0.32);
        music.timp(time, 38, 0.2);
        music.cymbal(time, 0.09);
      }
    },
    tension: false,
  },
  // ---- title screen: a warm campfire song in G, 6/8 – picked guitar, flute, crickets and the fire
  camp: {
    bpm: 96,
    step(time, beat, music) {
      const eighth = music.eighth;
      const chords = [
        [43, 55, 59, 62, 67],
        [40, 52, 55, 59, 64],
        [36, 48, 52, 55, 60],
        [38, 50, 54, 57, 62],
        [43, 55, 59, 62, 67],
        [40, 52, 55, 59, 64],
        [45, 52, 57, 60, 64],
        [38, 50, 54, 57, 62],
      ];
      const loopLength = 96,
        beatInLoop = beat % loopLength,
        bar = Math.floor(beatInLoop / 6),
        eighthInBar = beatInLoop % 6,
        chord = chords[bar >> 1];
      const chordTone = [2, 3, 4, 3, 2, 3][eighthInBar] + (bar % 2 && eighthInBar === 3 ? -2 : 0);
      if (eighthInBar === 0) {
        music.guitar(time, chord[0], 0.05);
        if (bar % 2 === 0) music.pad(time, chord.slice(1), eighth * 12, 'sine', 0.007, 1300);
        if (bar % 2 === 0) music.doum(time, 0.05);
      } else music.guitar(time, chord[clamp(chordTone, 1, 4)], 0.028);
      if (eighthInBar === 3 && Math.random() < 0.4) music.guitar(time + eighth / 2, chord[4] + 12, 0.012);
      if (eighthInBar === 2 || eighthInBar === 5) music.tek(time, 0.012);
      const loop = Math.floor(beat / loopLength);
      if (!music.campMel) {
        let beatOffset = 0;
        music.campMel = [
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
        ].map(([note, length]) => {
          const melodyNote = { n: note, d: length, at: beatOffset };
          beatOffset += length;
          return melodyNote;
        });
      }
      if (loop % 3 !== 2) {
        for (const melodyNote of music.campMel)
          if (melodyNote.at === beatInLoop)
            music.flute(time, melodyNote.n + (loop % 3 === 1 ? 0 : 0), eighth * melodyNote.d * 0.95);
      } else {
        if (eighthInBar % 2 === 0 && Math.random() < 0.5)
          music.harp(time, chord[1 + ((Math.random() * 4) | 0)] + 24);
        music.fmel(time, beat, [67, 69, 71, 74, 76, 79, 81], 0.35);
      }
      if (Math.random() < 0.035) music.cricket(time);
      if (Math.random() < 0.04) music.crackle(time);
    },
    tension: false,
  },
  // ---- alternative level pieces so a run does not always sound the same
  cave2: {
    bpm: 76,
    step(time, beat, music) {
      const eighth = music.eighth; // E dorian, walking bass and a marimba-like figure
      const chords = [
          [52, 59, 62, 67],
          [45, 57, 61, 64],
          [50, 57, 62, 66],
          [47, 55, 59, 62],
        ],
        chordIndex = Math.floor(beat / 32) % 4;
      if (beat % 32 === 0)
        music.pad(
          time,
          chords[chordIndex].slice(1),
          eighth * 32,
          'triangle',
          0.016,
          900 + music.tension * 1200
        );
      if (beat % 4 === 0) {
        const interval = [0, 2, 3, 5, 7, 5, 3, 2][(beat / 4) % 8];
        music.bassN(time, chords[chordIndex][0] - 12 + interval, eighth * 3.6, 0.055, false);
      }
      if (beat % 2 === 0 && Math.random() < 0.45 + music.tension * 0.3) {
        const scale = [64, 66, 67, 69, 71, 74, 76];
        music.box(time, scale[(beat / 2 + chordIndex * 2) % scale.length] - 12);
      }
      if (Math.random() < 0.012) music.bell(time, pickRandom([83, 86, 88]));
    },
    tension: true,
  },
  cave3: {
    bpm: 58,
    step(time, beat, music) {
      const eighth = music.eighth; // F lydian, slow flute phrases over a warm drone
      const chords = [
          [53, 60, 64, 67, 71],
          [55, 62, 67, 71, 74],
          [50, 57, 62, 65, 69],
          [48, 55, 60, 64, 67],
        ],
        chordIndex = Math.floor(beat / 32) % 4;
      if (beat % 32 === 0) {
        music.pad(time, chords[chordIndex].slice(1), eighth * 32, 'sine', 0.02, 1400);
        music.bassN(time, chords[chordIndex][0] - 12, eighth * 32, 0.05, true);
      }
      music.fmel(time, beat, [65, 67, 69, 71, 72, 74, 76, 77], 0.5 + music.tension * 0.3);
      if (beat % 8 === 6 && Math.random() < 0.3) music.harp(time, pickRandom([77, 79, 81, 84]));
    },
    tension: true,
  },
  desert2: {
    bpm: 98,
    step(time, beat, music) {
      const eighth = music.eighth; // A phrygian dominant, faster groove and a ney-like flute
      if (beat % 32 === 0) {
        music.pad(time, [45, 52, 57, 61], eighth * 32, 'triangle', 0.013, 900 + music.tension * 900);
        music.bassN(time, 33, eighth * 32, 0.05, true);
      }
      const eighthInBar = beat % 8;
      if (eighthInBar === 0 || eighthInBar === 3 || eighthInBar === 6) music.doum(time, 0.14);
      if (eighthInBar === 2 || eighthInBar === 5 || (eighthInBar === 7 && Math.random() < 0.6))
        music.tek(time, 0.045);
      if (eighthInBar === 4 && Math.random() < 0.5) music.tek(time, 0.03);
      music.fmel(time, beat, [69, 70, 73, 74, 76, 77, 79, 81, 82], 0.55 + music.tension * 0.3);
      if (beat % 16 === 12 && Math.random() < 0.5) music.oud(time, pickRandom([57, 58, 61, 64]));
    },
    tension: true,
  },
  frost2: {
    bpm: 50,
    step(time, beat, music) {
      const eighth = music.eighth; // C# minor, glassy bells and a high music box
      const chords = [
          [49, 56, 61, 64, 68],
          [45, 52, 57, 61, 64],
          [42, 54, 57, 61, 66],
          [44, 56, 59, 63, 68],
        ],
        chordIndex = Math.floor(beat / 32) % 4;
      if (beat % 32 === 0) {
        music.pad(
          time,
          chords[chordIndex].slice(1).map(note => note + 12),
          eighth * 32,
          'sine',
          0.017,
          2600
        );
        music.bassN(time, chords[chordIndex][0], eighth * 32, 0.045, true);
      }
      if (beat % 4 === 0 && Math.random() < 0.5)
        music.box(time, chords[chordIndex][1 + ((beat / 4) % 4)] + 24);
      if (Math.random() < 0.07) music.bell(time, pickRandom([85, 88, 92, 97]));
    },
    tension: true,
  },
  grove2: {
    bpm: 72,
    step(time, beat, music) {
      const eighth = music.eighth; // G mixolydian, rolling harp and a pastoral flute
      const chords = [
          [43, 55, 59, 62, 67],
          [41, 53, 57, 60, 65],
          [48, 55, 60, 64, 67],
          [43, 55, 59, 62, 65],
        ],
        chordIndex = Math.floor(beat / 32) % 4;
      if (beat % 32 === 0) {
        music.pad(time, chords[chordIndex].slice(1), eighth * 32, 'triangle', 0.015, 1200);
        music.bassN(time, chords[chordIndex][0], eighth * 32, 0.05, true);
      }
      const arpeggio = [1, 2, 3, 4, 3, 2];
      if (Math.random() < 0.7) music.harp(time, chords[chordIndex][arpeggio[beat % 6]] + 12);
      music.fmel(time, beat, [67, 69, 71, 72, 74, 76, 77, 79], 0.4 + music.tension * 0.3);
    },
    tension: true,
  },
  spore2: {
    bpm: 56,
    step(time, beat, music) {
      const eighth = music.eighth; // whole-tone dream with drifting bells
      const wholeTone = [60, 62, 64, 66, 68, 70, 72, 74, 76, 78];
      if (beat % 32 === 0) {
        const rootShift = pickRandom([0, 2, 4]);
        music.pad(
          time,
          [48 + rootShift, 60 + rootShift, 64 + rootShift, 68 + rootShift],
          eighth * 32,
          'sine',
          0.018,
          1600
        );
        music.bassN(time, 36 + rootShift, eighth * 32, 0.04, true);
      }
      if (beat % 2 === 0 && Math.random() < 0.35 + music.tension * 0.3)
        music.box(time, pickRandom(wholeTone) + 12);
      if (beat % 16 === 8 && Math.random() < 0.5) music.flute(time, pickRandom(wholeTone), eighth * 6);
      if (Math.random() < 0.03) music.bell(time, pickRandom([86, 90, 94]));
    },
    tension: true,
  },
  // ---- inside Sabu's shop: a low drone, a far-off bell and something whispering
  crypt: {
    bpm: 50,
    step(time, beat, music) {
      const eighth = music.eighth;
      if (beat % 32 === 0) {
        music.pad(time, [38, 45, 50], eighth * 32, 'sawtooth', 0.006, 380);
        music.pad(time, [62, 63], eighth * 32, 'sine', 0.006, 900);
        music.bassN(time, 26, eighth * 32, 0.05, true);
      }
      if (beat % 16 === 8 && Math.random() < 0.6) music.bell(time, pickRandom([74, 75, 79]));
      if (Math.random() < 0.05) music.wind(time, eighth * 6);
      if (beat % 32 === 20 && Math.random() < 0.5) music.oud(time, pickRandom([50, 51, 55]));
    },
    tension: false,
  },
  campfire: {
    bpm: 62,
    step(time, beat, music) {
      const eighth = music.eighth;
      const chords = [
        [50, 57, 61, 66],
        [55, 59, 62, 66],
        [47, 54, 57, 62],
        [45, 52, 57, 61],
      ];
      const chordIndex = Math.floor(beat / 16) % 4;
      if (beat % 16 === 0) {
        music.pad(time, chords[chordIndex], eighth * 16, 'sine', 0.02, 1200);
        music.bassN(time, chords[chordIndex][0] - 12, eighth * 16, 0.05, true);
      }
      const arpeggio = [0, 1, 2, 3, 2, 1, 3, 2];
      if (Math.random() < 0.78)
        music.box(
          time,
          chords[chordIndex][arpeggio[beat % 8]] + 12 + (beat % 16 >= 8 && beat % 8 === 3 ? 12 : 0)
        );
      if (Math.random() < 0.05) music.crackle(time);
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
    const master = (this.master = audioContext.createGain());
    master.gain.value = 0;
    master.connect(audioContext.destination);
    master.gain.setTargetAtTime(this.enabled ? 0.7 * musicVol : 0, audioContext.currentTime + 0.1, 1.5);
    const len = (audioContext.sampleRate * 3.4) | 0,
      impulse = audioContext.createBuffer(2, len, audioContext.sampleRate);
    for (let channel = 0; channel < 2; channel++) {
      const samples = impulse.getChannelData(channel);
      for (let i = 0; i < len; i++) samples[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.8);
    }
    const reverb = (this.rev = audioContext.createConvolver());
    reverb.buffer = impulse;
    const gain = audioContext.createGain();
    gain.gain.value = 0.55;
    reverb.connect(gain).connect(master);
    const delay = (this.delay = audioContext.createDelay(2));
    delay.delayTime.value = 0.66;
    const feedback = audioContext.createGain();
    feedback.gain.value = 0.36;
    const delayFilter = audioContext.createBiquadFilter();
    delayFilter.type = 'lowpass';
    delayFilter.frequency.value = 2000;
    delay.connect(delayFilter).connect(feedback).connect(delay);
    const delayOut = audioContext.createGain();
    delayOut.gain.value = 0.4;
    delayFilter.connect(delayOut);
    delayOut.connect(master);
    delayOut.connect(reverb);
    this.tb = audioContext.createGain();
    this.tb.gain.value = 1;
    this.tb.connect(master);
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
  setEnabled(enabled) {
    this.enabled = enabled;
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
        tense = TRACKS[this.track] && TRACKS[this.track].tension && state === 'play';
      if (!this.restAt) this.restAt = now + 80 + Math.random() * 70;
      if (!this.resting && tense && now > this.restAt && this.tension < 0.3) {
        this.resting = true;
        this.restUntil = now + 18 + Math.random() * 24;
        if (this.bus) this.bus.gain.setTargetAtTime(0, now, 2.2);
      } else if (this.resting && (now > this.restUntil || !tense || this.tension > 0.5)) {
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
        const track = TRACKS[this.track];
        track.step(this.next, this.beat, this);
        if (track.tension && this.tension > 0.1) {
          const beat = this.beat;
          if (beat % 4 === 0 || beat % 8 === 3) this.thump(this.next, this.tension);
          if (beat % 2 === 1) this.hat(this.next, this.tension);
        }
      }
      this.next += this.eighth;
      this.beat++;
    }
  },
  env(time, peak, attack, dur, relic) {
    const gain = audioContext.createGain();
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(peak, time + attack);
    gain.gain.setValueAtTime(peak, time + Math.max(attack, dur - 0.05));
    gain.gain.linearRampToValueAtTime(0.0001, time + dur + relic);
    return gain;
  },
  pad(time, notes, dur, type, volume, cutoff) {
    const filter = audioContext.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = cutoff;
    const envelope = this.env(time, volume, Math.min(2.4, dur * 0.3), dur, 2.5);
    filter.connect(envelope);
    envelope.connect(this.bus);
    envelope.connect(this.rev);
    for (const note of notes)
      for (const detune of [-7, 7]) {
        const oscillator = audioContext.createOscillator();
        oscillator.type = type;
        oscillator.frequency.value = midiToFrequency(note);
        oscillator.detune.value = detune;
        oscillator.connect(filter);
        oscillator.start(time);
        oscillator.stop(time + dur + 2.7);
      }
  },
  bassN(time, note, dur, volume, slow) {
    const oscillator = audioContext.createOscillator(),
      envelope = this.env(time, volume, slow ? 1.2 : 0.02, dur, slow ? 1 : 0.15);
    oscillator.type = 'sine';
    oscillator.frequency.value = midiToFrequency(note);
    oscillator.connect(envelope).connect(this.bus);
    oscillator.start(time);
    oscillator.stop(time + dur + 1.2);
  },
  pluck(time, scale, type, volume, decay) {
    this.last = clamp(this.last + Math.floor(Math.random() * 5) - 2, 0, scale.length - 1);
    const oscillator = audioContext.createOscillator(),
      gain = audioContext.createGain();
    oscillator.type = type;
    oscillator.frequency.value = midiToFrequency(scale[this.last]);
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(volume, time + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + decay);
    oscillator.connect(gain);
    gain.connect(this.bus);
    gain.connect(this.delay);
    gain.connect(this.rev);
    oscillator.start(time);
    oscillator.stop(time + decay + 0.1);
  },
  bell(time, note) {
    const frequency = midiToFrequency(note);
    for (const [harmonic, level] of [
      [1, 0.03],
      [2.76, 0.012],
      [5.4, 0.006],
    ]) {
      const oscillator = audioContext.createOscillator(),
        gain = audioContext.createGain();
      oscillator.type = 'sine';
      oscillator.frequency.value = frequency * harmonic;
      gain.gain.setValueAtTime(level, time);
      gain.gain.exponentialRampToValueAtTime(0.0001, time + 3.5);
      oscillator.connect(gain);
      gain.connect(this.rev);
      gain.connect(this.bus);
      oscillator.start(time);
      oscillator.stop(time + 3.6);
    }
  },
  brass(time, note, dur) {
    const filter = audioContext.createBiquadFilter();
    filter.type = 'lowpass';
    filter.Q.value = 2;
    filter.frequency.setValueAtTime(420, time);
    filter.frequency.linearRampToValueAtTime(1900, time + 0.07);
    filter.frequency.linearRampToValueAtTime(1100, time + 0.35);
    const envelope = this.env(time, 0.042, 0.05, dur, 0.22);
    filter.connect(envelope);
    envelope.connect(this.bus);
    envelope.connect(this.rev);
    for (const detune of [-6, 0, 6]) {
      const oscillator = audioContext.createOscillator();
      oscillator.type = 'sawtooth';
      oscillator.frequency.value = midiToFrequency(note);
      oscillator.detune.value = detune;
      const vibrato = audioContext.createOscillator(),
        gain = audioContext.createGain();
      vibrato.frequency.value = 5.5;
      gain.gain.value = dur > 0.6 ? 4 : 0;
      vibrato.connect(gain).connect(oscillator.detune);
      oscillator.connect(filter);
      oscillator.start(time);
      vibrato.start(time);
      oscillator.stop(time + dur + 0.25);
      vibrato.stop(time + dur + 0.25);
    }
  },
  timp(time, note, volume) {
    const oscillator = audioContext.createOscillator(),
      gain = audioContext.createGain();
    oscillator.type = 'sine';
    oscillator.frequency.setValueAtTime(midiToFrequency(note) * 1.05, time);
    oscillator.frequency.exponentialRampToValueAtTime(midiToFrequency(note), time + 0.1);
    gain.gain.setValueAtTime(volume, time);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + 1.2);
    oscillator.connect(gain);
    gain.connect(this.bus);
    gain.connect(this.rev);
    oscillator.start(time);
    oscillator.stop(time + 1.25);
  },
  snare(time, volume) {
    const source = audioContext.createBufferSource(),
      filter = audioContext.createBiquadFilter(),
      gain = audioContext.createGain();
    source.buffer = noiseBuf();
    filter.type = 'bandpass';
    filter.frequency.value = 2200;
    filter.Q.value = 0.8;
    gain.gain.setValueAtTime(volume, time);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.12);
    source.connect(filter).connect(gain);
    gain.connect(this.bus);
    gain.connect(this.rev);
    source.start(time, Math.random());
    source.stop(time + 0.14);
  },
  doum(time, volume) {
    const oscillator = audioContext.createOscillator(),
      gain = audioContext.createGain();
    oscillator.type = 'sine';
    oscillator.frequency.setValueAtTime(110, time);
    oscillator.frequency.exponentialRampToValueAtTime(52, time + 0.25);
    gain.gain.setValueAtTime(volume, time);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.4);
    oscillator.connect(gain);
    gain.connect(this.bus);
    oscillator.start(time);
    oscillator.stop(time + 0.45);
  },
  tek(time, volume) {
    const source = audioContext.createBufferSource(),
      filter = audioContext.createBiquadFilter(),
      gain = audioContext.createGain();
    source.buffer = noiseBuf();
    filter.type = 'bandpass';
    filter.frequency.value = 3200;
    filter.Q.value = 3;
    gain.gain.setValueAtTime(volume, time);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.06);
    source.connect(filter).connect(gain);
    gain.connect(this.bus);
    gain.connect(this.rev);
    source.start(time, Math.random());
    source.stop(time + 0.08);
  },
  oud(time, note) {
    const filter = audioContext.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(2400, time);
    filter.frequency.exponentialRampToValueAtTime(700, time + 0.4);
    const gain = audioContext.createGain();
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(0.05, time + 0.005);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.9);
    filter.connect(gain);
    gain.connect(this.bus);
    gain.connect(this.delay);
    gain.connect(this.rev);
    for (const harmonic of [1, 2]) {
      const oscillator = audioContext.createOscillator();
      oscillator.type = harmonic === 1 ? 'sawtooth' : 'triangle';
      oscillator.frequency.setValueAtTime(midiToFrequency(note) * harmonic * 1.012, time);
      oscillator.frequency.exponentialRampToValueAtTime(midiToFrequency(note) * harmonic, time + 0.05);
      oscillator.connect(filter);
      oscillator.start(time);
      oscillator.stop(time + 1);
    }
  },
  flute(time, note, dur) {
    const frequency = midiToFrequency(note),
      envelope = this.env(time, 0.042, 0.09, dur, 0.35);
    envelope.connect(this.bus);
    envelope.connect(this.rev);
    envelope.connect(this.delay);
    const oscillator = audioContext.createOscillator(),
      overtone = audioContext.createOscillator(),
      vibrato = audioContext.createOscillator(),
      gain = audioContext.createGain(),
      overtoneGain = audioContext.createGain();
    oscillator.type = 'sine';
    overtone.type = 'triangle';
    oscillator.frequency.value = frequency;
    overtone.frequency.value = frequency * 2;
    overtoneGain.gain.value = 0.18;
    vibrato.frequency.value = 5.2;
    gain.gain.setValueAtTime(0, time);
    gain.gain.linearRampToValueAtTime(dur > 0.6 ? 9 : 2, time + Math.min(0.5, dur * 0.6));
    vibrato.connect(gain);
    gain.connect(oscillator.detune);
    gain.connect(overtone.detune);
    oscillator.connect(envelope);
    overtone.connect(overtoneGain).connect(envelope);
    oscillator.start(time);
    overtone.start(time);
    vibrato.start(time);
    oscillator.stop(time + dur + 0.4);
    overtone.stop(time + dur + 0.4);
    vibrato.stop(time + dur + 0.4);
    const source = audioContext.createBufferSource(),
      filter = audioContext.createBiquadFilter(),
      breathGain = audioContext.createGain();
    source.buffer = noiseBuf();
    filter.type = 'bandpass';
    filter.frequency.value = frequency * 2;
    filter.Q.value = 2;
    breathGain.gain.setValueAtTime(0.012, time);
    breathGain.gain.exponentialRampToValueAtTime(0.0001, time + 0.25);
    source.connect(filter).connect(breathGain).connect(this.bus);
    source.start(time, Math.random());
    source.stop(time + 0.3);
  },
  harp(time, note) {
    for (const [harmonic, waveType, level] of [
      [1, 'triangle', 0.022],
      [2, 'sine', 0.006],
    ]) {
      const oscillator = audioContext.createOscillator(),
        gain = audioContext.createGain();
      oscillator.type = waveType;
      oscillator.frequency.value = midiToFrequency(note) * harmonic;
      gain.gain.setValueAtTime(0.0001, time);
      gain.gain.linearRampToValueAtTime(level, time + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.0001, time + 2.2);
      oscillator.connect(gain);
      gain.connect(this.bus);
      gain.connect(this.rev);
      oscillator.start(time);
      oscillator.stop(time + 2.3);
    }
  },
  wind(time, dur) {
    const source = audioContext.createBufferSource(),
      filter = audioContext.createBiquadFilter(),
      envelope = this.env(time, 0.02, dur * 0.4, dur * 0.6, dur * 0.4);
    source.buffer = noiseBuf();
    source.loop = true;
    filter.type = 'bandpass';
    filter.Q.value = 1.2;
    filter.frequency.setValueAtTime(300, time);
    filter.frequency.linearRampToValueAtTime(700, time + dur * 0.5);
    filter.frequency.linearRampToValueAtTime(350, time + dur);
    source.connect(filter).connect(envelope);
    envelope.connect(this.bus);
    envelope.connect(this.rev);
    source.start(time);
    source.stop(time + dur + 0.1);
  },
  box(time, note) {
    for (const [harmonic, level] of [
      [1, 0.03],
      [4, 0.006],
    ]) {
      const oscillator = audioContext.createOscillator(),
        gain = audioContext.createGain();
      oscillator.type = 'sine';
      oscillator.frequency.value = midiToFrequency(note) * harmonic;
      gain.gain.setValueAtTime(level, time);
      gain.gain.exponentialRampToValueAtTime(0.0001, time + (harmonic === 1 ? 1.6 : 0.3));
      oscillator.connect(gain);
      gain.connect(this.bus);
      gain.connect(this.rev);
      oscillator.start(time);
      oscillator.stop(time + 1.7);
    }
  },
  crackle(time) {
    for (let i = 0; i < 3; i++) {
      const source = audioContext.createBufferSource(),
        filter = audioContext.createBiquadFilter(),
        gain = audioContext.createGain();
      source.buffer = noiseBuf();
      filter.type = 'highpass';
      filter.frequency.value = 3000;
      const snapTime = time + i * 0.05 * Math.random();
      gain.gain.setValueAtTime(0.02, snapTime);
      gain.gain.exponentialRampToValueAtTime(0.0001, snapTime + 0.02);
      source.connect(filter).connect(gain).connect(this.bus);
      source.start(snapTime, Math.random());
      source.stop(snapTime + 0.03);
    }
  },
  tom(time, startFrequency, volume) {
    const oscillator = audioContext.createOscillator(),
      gain = audioContext.createGain();
    oscillator.type = 'sine';
    oscillator.frequency.setValueAtTime(startFrequency * 1.7, time);
    oscillator.frequency.exponentialRampToValueAtTime(startFrequency, time + 0.09);
    gain.gain.setValueAtTime(volume, time);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.55);
    oscillator.connect(gain);
    gain.connect(this.bus);
    gain.connect(this.rev);
    oscillator.start(time);
    oscillator.stop(time + 0.6);
    const source = audioContext.createBufferSource(),
      filter = audioContext.createBiquadFilter(),
      noiseGain = audioContext.createGain();
    source.buffer = noiseBuf();
    filter.type = 'lowpass';
    filter.frequency.value = 900;
    noiseGain.gain.setValueAtTime(volume * 0.35, time);
    noiseGain.gain.exponentialRampToValueAtTime(0.0001, time + 0.08);
    source.connect(filter).connect(noiseGain).connect(this.bus);
    source.start(time, Math.random());
    source.stop(time + 0.1);
  },
  guitar(time, note, volume) {
    const filter = audioContext.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(3400, time);
    filter.frequency.exponentialRampToValueAtTime(700, time + 0.5);
    const gain = audioContext.createGain();
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(volume, time + 0.004);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + 1.9);
    filter.connect(gain);
    gain.connect(this.bus);
    gain.connect(this.rev);
    for (const [waveType, harmonic, level] of [
      ['sawtooth', 1, 0.45],
      ['triangle', 2, 0.3],
      ['sine', 1, 1],
    ]) {
      const oscillator = audioContext.createOscillator(),
        partialGain = audioContext.createGain();
      oscillator.type = waveType;
      oscillator.frequency.value = midiToFrequency(note) * harmonic;
      oscillator.detune.value = (Math.random() - 0.5) * 7;
      partialGain.gain.value = level;
      oscillator.connect(partialGain).connect(filter);
      oscillator.start(time);
      oscillator.stop(time + 2);
    }
  },
  cricket(time) {
    const frequency = 4200 + Math.random() * 700;
    for (let chirp = 0; chirp < 3; chirp++) {
      const oscillator = audioContext.createOscillator(),
        gain = audioContext.createGain(),
        chirpTime = time + chirp * 0.055;
      oscillator.type = 'sine';
      oscillator.frequency.value = frequency;
      gain.gain.setValueAtTime(0.0001, chirpTime);
      gain.gain.linearRampToValueAtTime(0.005, chirpTime + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.0001, chirpTime + 0.035);
      oscillator.connect(gain);
      gain.connect(this.bus);
      oscillator.start(chirpTime);
      oscillator.stop(chirpTime + 0.04);
    }
  },
  cymbal(time, volume) {
    const source = audioContext.createBufferSource(),
      filter = audioContext.createBiquadFilter(),
      gain = audioContext.createGain();
    source.buffer = noiseBuf();
    filter.type = 'highpass';
    filter.frequency.value = 5000;
    gain.gain.setValueAtTime(volume, time);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + 1.6);
    source.connect(filter).connect(gain);
    gain.connect(this.bus);
    gain.connect(this.rev);
    source.start(time, Math.random());
    source.stop(time + 1.7);
  },
  fmel(time, beat, scale, prob) {
    if (this.fRest > beat) return;
    if (Math.random() > prob * 0.35) {
      this.fRest = beat + 1;
      return;
    }
    this.fi = clamp((this.fi ?? 3) + pickRandom([-2, -1, -1, 1, 1, 2, 0]), 0, scale.length - 1);
    const length = pickRandom([2, 2, 3, 4, 6]);
    this.flute(time, scale[this.fi], this.eighth * length * 0.95);
    this.fRest = beat + length + (Math.random() < 0.3 ? 4 : 0);
  },
  thump(time, tension) {
    const oscillator = audioContext.createOscillator(),
      gain = audioContext.createGain();
    oscillator.type = 'sine';
    oscillator.frequency.setValueAtTime(95, time);
    oscillator.frequency.exponentialRampToValueAtTime(42, time + 0.3);
    gain.gain.setValueAtTime(0.2 * tension, time);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.35);
    oscillator.connect(gain).connect(this.tb);
    oscillator.start(time);
    oscillator.stop(time + 0.4);
  },
  hat(time, tension) {
    const source = audioContext.createBufferSource(),
      filter = audioContext.createBiquadFilter(),
      gain = audioContext.createGain();
    source.buffer = noiseBuf();
    filter.type = 'highpass';
    filter.frequency.value = 7000;
    gain.gain.setValueAtTime(0.025 * tension, time);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.05);
    source.connect(filter).connect(gain).connect(this.tb);
    source.start(time, Math.random());
    source.stop(time + 0.06);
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
  set(level) {
    if (this.g) this.g.gain.setTargetAtTime(muted ? 0 : level * sfxVol, audioContext.currentTime, 0.25);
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
  const trackSet = TRACKSETS[biome] || TRACKSETS.normal,
    opts = trackSet.filter(note => note !== lastLevelMusic);
  levelMusic = pickRandom(opts.length ? opts : trackSet);
  lastLevelMusic = levelMusic;
}
const levelTrack = () => levelMusic || (TRACKSETS[biome] || TRACKSETS.normal)[0];
