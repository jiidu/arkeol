/*
  Arkeol v0.3.5 · Copyright (C) 2026 JP Hakoluoto
  Free software under the GNU GPL v3 or later, with an attribution term (see LICENSE and NOTICE).
  surface.js – the world above: seasons, a turning clock, sun and moon, stars, rain, snow, fog and storms
*/
'use strict';
const skyState = {
  season: 'summer',
  hour: 18.5,
  weather: 'clear',
  wint: 0,
  target: 0,
  flash: 0,
  nextFlash: 0,
  nextWx: 0,
  nextAmb: 0,
  drops: [],
  stars: [],
};
for (let i = 0; i < 70; i++)
  skyState.stars.push({ x: Math.random(), y: Math.random() * 0.8, s: Math.random(), p: Math.random() * 7 });
const SEASONS = ['spring', 'summer', 'autumn', 'winter'];
function rollSky() {
  const s = pickRandom(SEASONS);
  skyState.season = s;
  skyState.hour = pickRandom([5.6, 6.5, 8, 11, 13.5, 16, 18.4, 19.4, 21.5, 23.5, 1.5]);
  const q = Math.random();
  skyState.weather =
    s === 'winter'
      ? q < 0.45
        ? 'snow'
        : q < 0.6
          ? 'fog'
          : q < 0.75
            ? 'cloudy'
            : 'clear'
      : s === 'autumn'
        ? q < 0.3
          ? 'rain'
          : q < 0.42
            ? 'storm'
            : q < 0.55
              ? 'fog'
              : q < 0.62
                ? 'snow'
                : q < 0.8
                  ? 'cloudy'
                  : 'clear'
        : s === 'spring'
          ? q < 0.3
            ? 'rain'
            : q < 0.45
              ? 'cloudy'
              : q < 0.55
                ? 'fog'
                : 'clear'
          : q < 0.18
            ? 'rain'
            : q < 0.3
              ? 'storm'
              : q < 0.4
                ? 'cloudy'
                : 'clear';
  skyState.wint = skyState.target = skyState.weather === 'clear' ? 0 : 1;
  skyState.drops = [];
  skyState.nextWx = frame + 3600 + Math.random() * 7200;
}
/* sky colour keyframes through the day: hour, top, middle, horizon, daylight, far hills, near hills, clouds */
const SKY_KEYFRAMES = [
  [0, '#04060e', '#0c1428', '#18223c', 0.18, '#1a1e2e', '#11141f', '#3a4058'],
  [5, '#0a1022', '#2a2a4a', '#4a3a5a', 0.26, '#2a2638', '#1a1626', '#4a4660'],
  [6.5, '#3a4a7a', '#e89a8a', '#ffd2a0', 0.75, '#6a5a7a', '#4a3a56', '#ffd8cc'],
  [9, '#4a7ac0', '#9ac0e0', '#e8eef0', 0.95, '#6a7a9a', '#4a5a72', '#ffffff'],
  [13, '#3a78d0', '#7ab8e8', '#d0e8f4', 1, '#5a7a9a', '#3a5a6a', '#ffffff'],
  [17, '#4a6aa0', '#c8a080', '#f0d0a0', 0.9, '#6a5a6a', '#4a3a4a', '#ffecd2'],
  [18.8, '#3a4a74', '#c88a6a', '#f4c27a', 0.75, '#6a4a5a', '#4a3446', '#ffe2c8'],
  [20.5, '#141c38', '#3a2a48', '#5a3a4a', 0.32, '#2a2236', '#1a1626', '#787090'],
  [24, '#04060e', '#0c1428', '#18223c', 0.18, '#1a1e2e', '#11141f', '#3a4058'],
];
const hexToRgb = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const mixRgb = (A, B, k) => A.map((v, i) => Math.round(v + (B[i] - v) * k)),
  rgbString = a => `rgb(${a.join(',')})`;
const mixHexColors = (a, b, k) => rgbString(mixRgb(hexToRgb(a), hexToRgb(b), k));
function skyNow() {
  const h = skyState.hour;
  let i = 0;
  while (i < SKY_KEYFRAMES.length - 2 && SKY_KEYFRAMES[i + 1][0] <= h) i++;
  const a = SKY_KEYFRAMES[i],
    b = SKY_KEYFRAMES[i + 1],
    k = (h - a[0]) / (b[0] - a[0]);
  const o = {
    top: mixHexColors(a[1], b[1], k),
    mid: mixHexColors(a[2], b[2], k),
    bot: mixHexColors(a[3], b[3], k),
    dl: a[4] + (b[4] - a[4]) * k,
    far: mixHexColors(a[5], b[5], k),
    near: mixHexColors(a[6], b[6], k),
    cloudA: mixRgb(hexToRgb(a[7]), hexToRgb(b[7]), k),
  };
  const w = skyState.wint,
    heavy =
      skyState.weather === 'storm'
        ? 1
        : skyState.weather === 'rain' || skyState.weather === 'snow'
          ? 0.75
          : skyState.weather === 'fog'
            ? 0.5
            : skyState.weather === 'cloudy'
              ? 0.45
              : 0;
  o.gray = w * heavy;
  o.dl = Math.min(1, o.dl * (1 - 0.28 * o.gray) + (skyState.flash > 0 ? 0.7 : 0));
  return o;
}
const skyDL = () => (surface ? skyNow().dl : 1);
const onSurface = () =>
  surface && (state === 'menu' || (player && player.y < (surface.ground + 3) * TILE_SIZE));

function drawSky() {
  const sh = (surface.ground + 1) * TILE_SIZE,
    W = MAP_WIDTH * TILE_SIZE,
    o = skyNow(),
    h = skyState.hour;
  const gradient = ctx.createLinearGradient(0, 0, 0, sh);
  gradient.addColorStop(0, o.top);
  gradient.addColorStop(0.55, o.mid);
  gradient.addColorStop(1, o.bot);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, W, sh);
  // stars
  const night = clamp(1 - o.dl * 1.6, 0, 1) * (1 - o.gray);
  if (night > 0.02)
    for (const s of skyState.stars) {
      const a = night * (0.5 + 0.5 * Math.sin(frame * 0.03 + s.p)) * (0.4 + s.s * 0.6);
      ctx.fillStyle = `rgba(255,255,240,${a.toFixed(2)})`;
      ctx.fillRect(Math.round(s.x * W), Math.round(s.y * (sh - 50)), s.s > 0.85 ? 2 : 1, s.s > 0.85 ? 2 : 1);
    }
  // sun or moon on an arc
  if (h > 5.6 && h < 19.4) {
    const p = (h - 5.6) / 13.8,
      x = W * (0.08 + 0.84 * p),
      y = sh - 26 - Math.sin(Math.PI * p) * (sh - 60),
      low = 1 - Math.sin(Math.PI * p);
    const sg = ctx.createRadialGradient(x, y, 2, x, y, 90);
    sg.addColorStop(0, `rgba(255,${(240 - low * 40) | 0},${(200 - low * 80) | 0},${1 - o.gray * 0.8})`);
    sg.addColorStop(0.12, `rgba(255,${(220 - low * 50) | 0},${(150 - low * 60) | 0},${0.9 - o.gray * 0.7})`);
    sg.addColorStop(1, 'rgba(255,190,120,0)');
    ctx.fillStyle = sg;
    ctx.fillRect(x - 90, y - 90, 180, 180);
  } else {
    const hh = h < 12 ? h + 24 : h,
      p = (hh - 19.4) / 10.2,
      x = W * (0.12 + 0.76 * p),
      y = sh - 30 - Math.sin(Math.PI * p) * (sh - 70);
    ctx.globalAlpha = 1 - o.gray * 0.85;
    const mg = ctx.createRadialGradient(x, y, 4, x, y, 40);
    mg.addColorStop(0, 'rgba(220,230,255,.35)');
    mg.addColorStop(1, 'rgba(220,230,255,0)');
    ctx.fillStyle = mg;
    ctx.fillRect(x - 40, y - 40, 80, 80);
    ctx.fillStyle = '#e8ecf4';
    ctx.beginPath();
    ctx.arc(x, y, 7, 0, 7);
    ctx.fill();
    ctx.fillStyle = '#c8ccd8';
    ctx.fillRect(x - 3, y - 2, 2, 2);
    ctx.fillRect(x + 2, y + 2, 3, 2);
    ctx.fillRect(x - 1, y + 4, 1, 1);
    ctx.globalAlpha = 1;
  }
  // weather greys the sky
  if (o.gray > 0) {
    ctx.fillStyle = `rgba(${skyState.weather === 'fog' ? '170,176,184' : '60,66,76'},${(o.gray * (skyState.weather === 'fog' ? 0.45 : 0.55)).toFixed(2)})`;
    ctx.fillRect(0, 0, W, sh);
  }
  // hills (snowy in winter): the snow is a band from the far hills' ridge down to 6 px below it
  const farHillTop = x => sh - 30 - Math.sin(x * 0.013) * 14 - Math.sin(x * 0.041) * 6;
  const SNOW_DEPTH = 6;
  ctx.fillStyle = o.far;
  ctx.beginPath();
  ctx.moveTo(0, sh);
  for (let x = 0; x <= W; x += 24) ctx.lineTo(x, farHillTop(x));
  ctx.lineTo(W, sh);
  ctx.fill();
  if (skyState.season === 'winter') {
    ctx.fillStyle = 'rgba(235,240,250,.35)';
    ctx.beginPath();
    ctx.moveTo(0, sh);
    for (let x = 0; x <= W; x += 24) ctx.lineTo(x, farHillTop(x));
    for (let x = W; x >= 0; x -= 24) ctx.lineTo(x, farHillTop(x) + SNOW_DEPTH);
    ctx.fill();
  }
  ctx.fillStyle = o.near;
  ctx.beginPath();
  ctx.moveTo(0, sh);
  for (let x = 0; x <= W; x += 20) ctx.lineTo(x, sh - 16 - Math.sin(x * 0.021 + 2) * 9);
  ctx.lineTo(W, sh);
  ctx.fill();
  // clouds: more and darker in bad weather
  const cc =
    skyState.weather === 'storm'
      ? '#4a4e58'
      : skyState.weather === 'rain' || skyState.weather === 'snow'
        ? '#8a909a'
        : null;
  const cloudC = rgbString(cc ? mixRgb(o.cloudA, hexToRgb(cc), skyState.wint) : o.cloudA);
  for (const cloud of clouds) {
    ctx.fillStyle = cloudC;
    ctx.globalAlpha = 0.55 + o.gray * 0.35;
    ctx.beginPath();
    ctx.ellipse(cloud.x, cloud.y, cloud.w * (1 + o.gray * 0.5), 7 + o.gray * 4, 0, 0, 7);
    ctx.ellipse(cloud.x + cloud.w * 0.3, cloud.y - 5, cloud.w * 0.45, 7 + o.gray * 3, 0, 0, 7);
    ctx.fill();
    ctx.globalAlpha = 1;
  }
  if (skyState.weather === 'fog' && skyState.wint > 0) {
    for (let i = 0; i < 3; i++) {
      ctx.fillStyle = `rgba(210,214,220,${(0.12 * skyState.wint).toFixed(2)})`;
      ctx.fillRect(0, sh - 40 - i * 14 + Math.sin(frame * 0.004 + i) * 4, W, 26);
    }
  }
}

/* things drawn over the finished world: snow on the ground, rain, snowflakes, mist, lightning */
function drawSurfaceFx(x0, x1, y0, y1) {
  if (!surface) return;
  if (skyState.season === 'winter') {
    ctx.fillStyle = '#eef2fa';
    for (let x = x0; x <= x1; x++) {
      const ty = surface.top[x];
      if (ty === undefined || ty < y0 - 1 || ty > y1 + 1) continue;
      if (!isSolid(x, ty) || isSolid(x, ty - 1)) continue;
      fillRect(x * TILE_SIZE, ty * TILE_SIZE - 1, TILE_SIZE, 3, '#eef2fa');
      if (hash(x, ty) & 1)
        fillRect(x * TILE_SIZE + 3 + (hash(x, 9) % 8), ty * TILE_SIZE - 2, 4, 1, '#ffffff');
    }
  }
  const o = skyNow(),
    lit = 0.35 + 0.65 * o.dl;
  for (const d of skyState.drops) {
    if (d.snow) {
      ctx.fillStyle = `rgba(255,255,255,${(0.85 * lit).toFixed(2)})`;
      ctx.fillRect(Math.round(d.x), Math.round(d.y), d.s, d.s);
    } else {
      ctx.strokeStyle = `rgba(180,200,230,${(0.55 * lit).toFixed(2)})`;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(d.x, d.y);
      ctx.lineTo(d.x - d.vx * 1.6, d.y - d.vy * 1.6);
      ctx.stroke();
    }
  }
  if (skyState.weather === 'fog' && skyState.wint > 0 && onSurface()) {
    ctx.fillStyle = `rgba(200,206,214,${(0.16 * skyState.wint).toFixed(2)})`;
    ctx.fillRect(x0 * TILE_SIZE, 0, (x1 - x0 + 1) * TILE_SIZE, (surface.ground + 2) * TILE_SIZE);
  }
}
function drawFlash() {
  if (skyState.flash > 0 && surface && onSurface()) {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = `rgba(230,235,255,${((skyState.flash / 10) * 0.55).toFixed(2)})`;
    ctx.fillRect(0, 0, gameCanvas.width, gameCanvas.height);
  }
}

/* ------------------------------------------------ sounds of the weather */
let rainG = null,
  windG = null;
function weatherAudio() {
  if (!audioContext || rainG) return;
  const mk = (f, type, q) => {
    const source = audioContext.createBufferSource();
    source.buffer = noiseBuf();
    source.loop = true;
    const filter = audioContext.createBiquadFilter();
    filter.type = type;
    filter.frequency.value = f;
    filter.Q.value = q;
    const gain = audioContext.createGain();
    gain.gain.value = 0;
    source.connect(filter).connect(gain).connect(audioContext.destination);
    source.start(audioContext.currentTime + Math.random());
    return gain;
  };
  rainG = mk(2200, 'bandpass', 0.6);
  windG = mk(380, 'lowpass', 0.7);
}
function setWeatherAudio() {
  if (!audioContext) return;
  weatherAudio();
  const on = onSurface() && !muted ? 1 : 0,
    w = skyState.wint * on * sfxVol;
  rainG.gain.setTargetAtTime(
    (skyState.weather === 'rain' ? 0.05 : skyState.weather === 'storm' ? 0.08 : 0) * w,
    audioContext.currentTime,
    0.6
  );
  windG.gain.setTargetAtTime(
    (skyState.weather === 'snow'
      ? 0.05
      : skyState.weather === 'storm'
        ? 0.06
        : skyState.season === 'winter'
          ? 0.02
          : 0.012) *
      (on ? 1 : 0) *
      sfxVol *
      (skyState.weather === 'clear' ? 0.6 : 1),
    audioContext.currentTime,
    0.8
  );
}
Object.assign(sfx, {
  thunder: d => {
    setTimeout(() => {
      noise(2.2, 0.22, 160);
      noise(1.4, 0.1, 420);
    }, d);
  },
  bird: () => {
    const b = 2400 + Math.random() * 1200;
    tone(b, 0.06, 'sine', 0.02, 600);
    setTimeout(() => tone(b * 1.2, 0.05, 'sine', 0.018, -500), 80);
    setTimeout(() => tone(b, 0.07, 'sine', 0.016, 700), 170);
  },
  owl: () => {
    tone(420, 0.35, 'sine', 0.02, -30);
    setTimeout(() => tone(400, 0.5, 'sine', 0.02, -40), 450);
  },
  chirp: () => {
    for (let k = 0; k < 3; k++) setTimeout(() => tone(4400, 0.03, 'sine', 0.008, 0), k * 55);
  },
});

/* ------------------------------------------------ update: clock, weather, precipitation */
// A game hour passes every 25 s on the menu and every 40 s in play (60 steps a second).
const MENU_HOUR_STEPS = 60 * 25;
const PLAY_HOUR_STEPS = 60 * 40;
// The rain and snow drops kept at most, oldest dropped first.
const MAX_SKY_DROPS = 500;

function updateSurface() {
  if (!surface) return;
  skyState.hour = (skyState.hour + 1 / (state === 'menu' ? MENU_HOUR_STEPS : PLAY_HOUR_STEPS)) % 24;
  if (frame > skyState.nextWx) changeWeather();
  fadeWeather();
  if (skyState.flash > 0) skyState.flash--;
  if (skyState.weather === 'storm' && skyState.wint > 0.6 && frame > skyState.nextFlash) strikeLightning();
  addPrecipitation();
  moveSkyDrops();
  if (onSurface() && frame > skyState.nextAmb) playSurfaceAmbience();
  if (frame % 20 === 0) setWeatherAudio();
}
// Every 80 to 200 seconds the weather either starts to clear or turns into something the season allows.
function changeWeather() {
  skyState.nextWx = frame + 4800 + Math.random() * 7200;
  const oldWeather = skyState.weather;
  // drawn every time, so the order of random numbers stays the same
  const clearChance = Math.random();
  if (skyState.wint > 0.5 && clearChance < 0.55) {
    skyState.target = 0;
    return;
  }
  skyState.weather =
    skyState.season === 'winter'
      ? pickRandom(['snow', 'snow', 'fog', 'cloudy'])
      : pickRandom(skyState.season === 'summer' ? ['rain', 'storm', 'cloudy'] : ['rain', 'cloudy', 'fog']);
  if (oldWeather !== skyState.weather) skyState.wint = 0;
  skyState.target = 1;
}
// The weather's strength eases towards its target; faded right out, it is clear.
function fadeWeather() {
  skyState.wint += (skyState.target - skyState.wint) * 0.004;
  if (skyState.target === 0 && skyState.wint < 0.02) {
    skyState.wint = 0;
    skyState.weather = 'clear';
  }
}
function strikeLightning() {
  skyState.nextFlash = frame + 240 + Math.random() * 420;
  skyState.flash = 10;
  if (onSurface()) sfx.thunder(400 + Math.random() * 1400);
}
// New rain or snow just above the visible part of the sky.
function addPrecipitation() {
  const rain = skyState.weather === 'rain' || skyState.weather === 'storm',
    snow = skyState.weather === 'snow';
  if (!(rain || snow) || skyState.wint <= 0.05 || !onSurface()) return;
  const dropCount = Math.round((rain ? (skyState.weather === 'storm' ? 7 : 4) : 2) * skyState.wint);
  for (let i = 0; i < dropCount; i++) {
    const x = cam.x + Math.random() * (viewWidth + 80) - 40,
      y = cam.y - 10;
    if (rain)
      skyState.drops.push({
        x,
        y,
        vx: skyState.weather === 'storm' ? -2.2 : -0.8,
        vy: 7 + Math.random() * 2,
        snow: false,
      });
    else
      skyState.drops.push({
        x,
        y,
        vx: 0,
        vy: 0.5 + Math.random() * 0.5,
        snow: true,
        s: Math.random() < 0.3 ? 2 : 1,
        p: Math.random() * 7,
      });
  }
}
// Drops fall until they hit the ground, water or a roof, or leave the view; rain splashes.
function moveSkyDrops() {
  for (const drop of skyState.drops) {
    if (drop.snow) {
      drop.x += Math.sin(frame * 0.03 + drop.p) * 0.35 + (skyState.weather === 'storm' ? -0.6 : -0.1);
      drop.y += drop.vy;
    } else {
      drop.x += drop.vx;
      drop.y += drop.vy;
    }
    const tileX = Math.floor(drop.x / TILE_SIZE),
      tileY = Math.floor(drop.y / TILE_SIZE);
    if (
      tileY >= 0 &&
      tileY < MAP_HEIGHT &&
      tileX >= 0 &&
      tileX < MAP_WIDTH &&
      (isSolid(tileX, tileY) || isWater(tileX, tileY) || !openSkyTiles[tileIndex(tileX, tileY)])
    ) {
      drop.dead = true;
      if (!drop.snow && Math.random() < 0.35) addRainSplash(drop.x, tileY * TILE_SIZE - 1);
    }
    if (drop.y > cam.y + viewHeight + 20 || drop.x < cam.x - 60) drop.dead = true;
  }
  skyState.drops = skyState.drops.filter(drop => !drop.dead);
  if (skyState.drops.length > MAX_SKY_DROPS) skyState.drops.splice(0, skyState.drops.length - MAX_SKY_DROPS);
}
function addRainSplash(x, y) {
  parts.push({
    x,
    y,
    vx: rand(-0.4, 0.4),
    vy: -rand(0.3, 0.8),
    life: 10,
    max: 10,
    col: 'rgba(190,210,235,.7)',
    g: 0.08,
    sz: 1,
  });
}
// The living surface in fair weather: birds by day, crickets and owls by night.
function playSurfaceAmbience() {
  skyState.nextAmb = frame + 300 + Math.random() * 700;
  const daylight = skyNow().dl;
  if (skyState.weather !== 'clear' && skyState.weather !== 'cloudy') return;
  if (daylight > 0.7 && skyState.season !== 'winter') sfx.bird();
  else if (daylight < 0.4) {
    if (skyState.season === 'summer' || skyState.season === 'autumn') sfx.chirp();
    if (Math.random() < 0.3) sfx.owl();
  }
}
function skyLabel() {
  const tod =
    skyState.hour < 5.5 || skyState.hour >= 21
      ? 'night'
      : skyState.hour < 9
        ? 'morning'
        : skyState.hour < 17
          ? 'day'
          : 'evening';
  const S = t('sky_' + skyState.season),
    Td = t('tod_' + tod),
    name = LANG === 'fi' ? S + (S.slice(-1) === Td[0] ? '-' : '') + Td : S + ' ' + Td;
  return name + (skyState.weather !== 'clear' ? ' · ' + t('wx_' + skyState.weather) : '');
}
rollSky();
