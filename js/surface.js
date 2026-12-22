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
// Hours a visit to the surface can start at.
const SKY_START_HOURS = [5.6, 6.5, 8, 11, 13.5, 16, 18.4, 19.4, 21.5, 23.5, 1.5];
// The weather on arrival, per season: the first entry whose share the roll is below, else clear.
const SEASON_WEATHER = {
  winter: [
    ['snow', 0.45],
    ['fog', 0.6],
    ['cloudy', 0.75],
  ],
  autumn: [
    ['rain', 0.3],
    ['storm', 0.42],
    ['fog', 0.55],
    ['snow', 0.62],
    ['cloudy', 0.8],
  ],
  spring: [
    ['rain', 0.3],
    ['cloudy', 0.45],
    ['fog', 0.55],
  ],
  summer: [
    ['rain', 0.18],
    ['storm', 0.3],
    ['cloudy', 0.4],
  ],
};
// The first change of weather comes after WEATHER_FIRST_CHANGE plus up to the spread; later ones
// after WEATHER_CHANGE plus up to the spread. When it is not clear, a change clears the sky with
// WEATHER_CLEAR_CHANCE.
const WEATHER_FIRST_CHANGE = 3600;
const WEATHER_CHANGE = 4800;
const WEATHER_CHANGE_SPREAD = 7200;
const WEATHER_CLEAR_CHANCE = 0.55;
// Weather fades in and out by this share of the remaining way each step.
const WEATHER_FADE = 0.004;
const WEATHER_GONE = 0.02;
function rollSky() {
  const season = pickRandom(SEASONS);
  skyState.season = season;
  skyState.hour = pickRandom(SKY_START_HOURS);
  skyState.weather = pickByShare(SEASON_WEATHER[season], Math.random(), 'clear');
  skyState.wint = skyState.target = skyState.weather === 'clear' ? 0 : 1;
  skyState.drops = [];
  skyState.nextWx = frame + WEATHER_FIRST_CHANGE + Math.random() * WEATHER_CHANGE_SPREAD;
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
const mixRgb = (from, to, share) => from.map((channel, i) => Math.round(channel + (to[i] - channel) * share)),
  rgbString = rgb => `rgb(${rgb.join(',')})`;
const mixHexColors = (fromHex, toHex, share) => rgbString(mixRgb(hexToRgb(fromHex), hexToRgb(toHex), share));
function skyNow() {
  const hour = skyState.hour;
  let i = 0;
  while (i < SKY_KEYFRAMES.length - 2 && SKY_KEYFRAMES[i + 1][0] <= hour) i++;
  const before = SKY_KEYFRAMES[i],
    after = SKY_KEYFRAMES[i + 1],
    share = (hour - before[0]) / (after[0] - before[0]);
  const sky = {
    top: mixHexColors(before[1], after[1], share),
    mid: mixHexColors(before[2], after[2], share),
    bot: mixHexColors(before[3], after[3], share),
    dl: before[4] + (after[4] - before[4]) * share,
    far: mixHexColors(before[5], after[5], share),
    near: mixHexColors(before[6], after[6], share),
    cloudA: mixRgb(hexToRgb(before[7]), hexToRgb(after[7]), share),
  };
  const weatherStrength = skyState.wint,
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
  sky.gray = weatherStrength * heavy;
  sky.dl = Math.min(1, sky.dl * (1 - 0.28 * sky.gray) + (skyState.flash > 0 ? 0.7 : 0));
  return sky;
}
const skyDL = () => (surface ? skyNow().dl : 1);
const onSurface = () =>
  surface && (state === 'menu' || (player && player.y < (surface.ground + 3) * TILE_SIZE));

function drawSky() {
  const skyHeight = (surface.ground + 1) * TILE_SIZE,
    skyWidth = MAP_WIDTH * TILE_SIZE,
    sky = skyNow(),
    hour = skyState.hour;
  drawSkyGradient(sky, skyWidth, skyHeight);
  drawStars(sky, skyWidth, skyHeight);
  if (hour > 5.6 && hour < 19.4) drawSun(sky, hour, skyWidth, skyHeight);
  else drawMoon(sky, hour, skyWidth, skyHeight);
  drawWeatherGrey(sky, skyWidth, skyHeight);
  drawHills(sky, skyWidth, skyHeight);
  drawClouds(sky);
  drawFogBands(skyWidth, skyHeight);
}
// the sky's colour from top to horizon
function drawSkyGradient(sky, skyWidth, skyHeight) {
  const gradient = ctx.createLinearGradient(0, 0, 0, skyHeight);
  gradient.addColorStop(0, sky.top);
  gradient.addColorStop(0.55, sky.mid);
  gradient.addColorStop(1, sky.bot);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, skyWidth, skyHeight);
}
// twinkling stars, fading in as the day darkens and hidden by grey weather
function drawStars(sky, skyWidth, skyHeight) {
  const night = clamp(1 - sky.dl * 1.6, 0, 1) * (1 - sky.gray);
  if (night <= 0.02) return;
  for (const star of skyState.stars) {
    const alpha = night * (0.5 + 0.5 * Math.sin(frame * 0.03 + star.p)) * (0.4 + star.s * 0.6);
    ctx.fillStyle = `rgba(255,255,240,${alpha.toFixed(2)})`;
    ctx.fillRect(
      Math.round(star.x * skyWidth),
      Math.round(star.y * (skyHeight - 50)),
      star.s > 0.85 ? 2 : 1,
      star.s > 0.85 ? 2 : 1
    );
  }
}
// the sun's glow on its day arc; it reddens near the horizon
function drawSun(sky, hour, skyWidth, skyHeight) {
  const arc = (hour - 5.6) / 13.8,
    x = skyWidth * (0.08 + 0.84 * arc),
    y = skyHeight - 26 - Math.sin(Math.PI * arc) * (skyHeight - 60),
    low = 1 - Math.sin(Math.PI * arc);
  const sunGlow = ctx.createRadialGradient(x, y, 2, x, y, 90);
  sunGlow.addColorStop(0, `rgba(255,${(240 - low * 40) | 0},${(200 - low * 80) | 0},${1 - sky.gray * 0.8})`);
  sunGlow.addColorStop(
    0.12,
    `rgba(255,${(220 - low * 50) | 0},${(150 - low * 60) | 0},${0.9 - sky.gray * 0.7})`
  );
  sunGlow.addColorStop(1, 'rgba(255,190,120,0)');
  ctx.fillStyle = sunGlow;
  ctx.fillRect(x - 90, y - 90, 180, 180);
}
// the moon with its glow and craters on the night arc, which wraps past midnight
function drawMoon(sky, hour, skyWidth, skyHeight) {
  const nightHour = hour < 12 ? hour + 24 : hour,
    arc = (nightHour - 19.4) / 10.2,
    x = skyWidth * (0.12 + 0.76 * arc),
    y = skyHeight - 30 - Math.sin(Math.PI * arc) * (skyHeight - 70);
  ctx.globalAlpha = 1 - sky.gray * 0.85;
  const moonGlow = ctx.createRadialGradient(x, y, 4, x, y, 40);
  moonGlow.addColorStop(0, 'rgba(220,230,255,.35)');
  moonGlow.addColorStop(1, 'rgba(220,230,255,0)');
  ctx.fillStyle = moonGlow;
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
// a grey veil over the sky in bad weather, paler in fog
function drawWeatherGrey(sky, skyWidth, skyHeight) {
  if (sky.gray <= 0) return;
  ctx.fillStyle = `rgba(${skyState.weather === 'fog' ? '170,176,184' : '60,66,76'},${(sky.gray * (skyState.weather === 'fog' ? 0.45 : 0.55)).toFixed(2)})`;
  ctx.fillRect(0, 0, skyWidth, skyHeight);
}
// far and near hills; in winter the snow is a band from the far hills' ridge down to 6 px below it
function drawHills(sky, skyWidth, skyHeight) {
  const farHillTop = x => skyHeight - 30 - Math.sin(x * 0.013) * 14 - Math.sin(x * 0.041) * 6;
  const SNOW_DEPTH = 6;
  ctx.fillStyle = sky.far;
  ctx.beginPath();
  ctx.moveTo(0, skyHeight);
  for (let x = 0; x <= skyWidth; x += 24) ctx.lineTo(x, farHillTop(x));
  ctx.lineTo(skyWidth, skyHeight);
  ctx.fill();
  if (skyState.season === 'winter') {
    ctx.fillStyle = 'rgba(235,240,250,.35)';
    ctx.beginPath();
    ctx.moveTo(0, skyHeight);
    for (let x = 0; x <= skyWidth; x += 24) ctx.lineTo(x, farHillTop(x));
    for (let x = skyWidth; x >= 0; x -= 24) ctx.lineTo(x, farHillTop(x) + SNOW_DEPTH);
    ctx.fill();
  }
  ctx.fillStyle = sky.near;
  ctx.beginPath();
  ctx.moveTo(0, skyHeight);
  for (let x = 0; x <= skyWidth; x += 20) ctx.lineTo(x, skyHeight - 16 - Math.sin(x * 0.021 + 2) * 9);
  ctx.lineTo(skyWidth, skyHeight);
  ctx.fill();
}
// the drifting clouds: bigger, more opaque and darker in bad weather
function drawClouds(sky) {
  const cloudColor =
    skyState.weather === 'storm'
      ? '#4a4e58'
      : skyState.weather === 'rain' || skyState.weather === 'snow'
        ? '#8a909a'
        : null;
  const cloudC = rgbString(cloudColor ? mixRgb(sky.cloudA, hexToRgb(cloudColor), skyState.wint) : sky.cloudA);
  for (const cloud of clouds) {
    ctx.fillStyle = cloudC;
    ctx.globalAlpha = 0.55 + sky.gray * 0.35;
    ctx.beginPath();
    ctx.ellipse(cloud.x, cloud.y, cloud.w * (1 + sky.gray * 0.5), 7 + sky.gray * 4, 0, 0, 7);
    ctx.ellipse(cloud.x + cloud.w * 0.3, cloud.y - 5, cloud.w * 0.45, 7 + sky.gray * 3, 0, 0, 7);
    ctx.fill();
    ctx.globalAlpha = 1;
  }
}
// slow mist bands over the hills in fog
function drawFogBands(skyWidth, skyHeight) {
  if (skyState.weather !== 'fog' || skyState.wint <= 0) return;
  for (let i = 0; i < 3; i++) {
    ctx.fillStyle = `rgba(210,214,220,${(0.12 * skyState.wint).toFixed(2)})`;
    ctx.fillRect(0, skyHeight - 40 - i * 14 + Math.sin(frame * 0.004 + i) * 4, skyWidth, 26);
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
  const sky = skyNow(),
    lit = 0.35 + 0.65 * sky.dl;
  for (const drop of skyState.drops) {
    if (drop.snow) {
      ctx.fillStyle = `rgba(255,255,255,${(0.85 * lit).toFixed(2)})`;
      ctx.fillRect(Math.round(drop.x), Math.round(drop.y), drop.s, drop.s);
    } else {
      ctx.strokeStyle = `rgba(180,200,230,${(0.55 * lit).toFixed(2)})`;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(drop.x, drop.y);
      ctx.lineTo(drop.x - drop.vx * 1.6, drop.y - drop.vy * 1.6);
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
  const makeNoiseLoop = (frequency, type, resonance) => {
    const source = audioContext.createBufferSource();
    source.buffer = noiseBuf();
    source.loop = true;
    const filter = audioContext.createBiquadFilter();
    filter.type = type;
    filter.frequency.value = frequency;
    filter.Q.value = resonance;
    const gain = audioContext.createGain();
    gain.gain.value = 0;
    source.connect(filter).connect(gain).connect(audioContext.destination);
    source.start(audioContext.currentTime + Math.random());
    return gain;
  };
  rainG = makeNoiseLoop(2200, 'bandpass', 0.6);
  windG = makeNoiseLoop(380, 'lowpass', 0.7);
}
function setWeatherAudio() {
  if (!audioContext) return;
  weatherAudio();
  const audible = onSurface() && !muted ? 1 : 0,
    weatherVolume = skyState.wint * audible * sfxVol;
  rainG.gain.setTargetAtTime(
    (skyState.weather === 'rain' ? 0.05 : skyState.weather === 'storm' ? 0.08 : 0) * weatherVolume,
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
      (audible ? 1 : 0) *
      sfxVol *
      (skyState.weather === 'clear' ? 0.6 : 1),
    audioContext.currentTime,
    0.8
  );
}
Object.assign(sfx, {
  thunder: delay => {
    setTimeout(() => {
      noise(2.2, 0.22, 160);
      noise(1.4, 0.1, 420);
    }, delay);
  },
  bird: () => {
    const baseFrequency = 2400 + Math.random() * 1200;
    tone(baseFrequency, 0.06, 'sine', 0.02, 600);
    setTimeout(() => tone(baseFrequency * 1.2, 0.05, 'sine', 0.018, -500), 80);
    setTimeout(() => tone(baseFrequency, 0.07, 'sine', 0.016, 700), 170);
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
  if (skyState.weather === 'storm' && skyState.wint > STORM_LIGHTNING_STRENGTH && frame > skyState.nextFlash)
    strikeLightning();
  addPrecipitation();
  moveSkyDrops();
  if (onSurface() && frame > skyState.nextAmb) playSurfaceAmbience();
  if (frame % 20 === 0) setWeatherAudio();
}
// Every 80 to 200 seconds the weather either starts to clear or turns into something the season allows.
function changeWeather() {
  skyState.nextWx = frame + WEATHER_CHANGE + Math.random() * WEATHER_CHANGE_SPREAD;
  const oldWeather = skyState.weather;
  // drawn every time, so the order of random numbers stays the same
  const clearChance = Math.random();
  if (skyState.wint > 0.5 && clearChance < WEATHER_CLEAR_CHANCE) {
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
  skyState.wint += (skyState.target - skyState.wint) * WEATHER_FADE;
  if (skyState.target === 0 && skyState.wint < WEATHER_GONE) {
    skyState.wint = 0;
    skyState.weather = 'clear';
  }
}
// In a strong storm lightning strikes every LIGHTNING_PAUSE steps plus up to the spread, and the
// thunder follows after a delay.
const LIGHTNING_PAUSE = 240;
const LIGHTNING_PAUSE_SPREAD = 420;
const LIGHTNING_FLASH_STEPS = 10;
const STORM_LIGHTNING_STRENGTH = 0.6;
const THUNDER_MIN_DELAY_MS = 400;
const THUNDER_DELAY_SPREAD_MS = 1400;
function strikeLightning() {
  skyState.nextFlash = frame + LIGHTNING_PAUSE + Math.random() * LIGHTNING_PAUSE_SPREAD;
  skyState.flash = LIGHTNING_FLASH_STEPS;
  if (onSurface()) sfx.thunder(THUNDER_MIN_DELAY_MS + Math.random() * THUNDER_DELAY_SPREAD_MS);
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
  const timeOfDay =
    skyState.hour < 5.5 || skyState.hour >= 21
      ? 'night'
      : skyState.hour < 9
        ? 'morning'
        : skyState.hour < 17
          ? 'day'
          : 'evening';
  const seasonName = t('sky_' + skyState.season),
    timeName = t('tod_' + timeOfDay),
    name =
      LANG === 'fi'
        ? seasonName + (seasonName.slice(-1) === timeName[0] ? '-' : '') + timeName
        : seasonName + ' ' + timeName;
  return name + (skyState.weather !== 'clear' ? ' · ' + t('wx_' + skyState.weather) : '');
}
rollSky();
