/*
  Arkeol v0.3.5 · Copyright (C) 2026 JP Hakoluoto
  Free software under the GNU GPL v3 or later, with an attribution term (see LICENSE and NOTICE).
  domains.js – open-sky layers to rest in (the philosopher's and the fisher's domains),
               the very last layer with its golden hole, and the ending
*/
'use strict';
const LAST_LAYER = 15;
let domain = null,
  lastDomainLv = -9,
  bottom = null,
  ending = null;

/* ------------------------------------------------ which layers open up to the sky */
function pickDomain(layer) {
  if (inVoid) return null;
  if (debugOptions && debugOptions.domain) return debugOptions.domain;
  if (debugOptions) return null;
  if (layer < 2 || layer >= LAST_LAYER || layer - lastDomainLv < 2) return null;
  const q = Math.random();
  return q < 0.11 ? 'philo' : q < 0.22 ? 'fisher' : q < 0.29 ? 'traveler' : null;
}
function buildDomain(kind) {
  lastDomainLv = level;
  const ph = Math.random() * 9;
  grid = new Uint8Array(MAP_WIDTH * MAP_HEIGHT);
  tileDamage = new Float32Array(MAP_WIDTH * MAP_HEIGHT);
  tileWebs = new Uint8Array(MAP_WIDTH * MAP_HEIGHT);
  seen = new Uint8Array(MAP_WIDTH * MAP_HEIGHT).fill(1);
  protectedTiles = new Uint8Array(MAP_WIDTH * MAP_HEIGHT).fill(1);
  openSkyTiles = new Uint8Array(MAP_WIDTH * MAP_HEIGHT);
  corruptedTiles = new Uint8Array(MAP_WIDTH * MAP_HEIGHT);
  decos = [];
  springs = [];
  foes = [];
  crates = [];
  pots = [];
  pickups = [];
  links = [];
  shop = null;
  junk = null;
  npcs = [];
  foods = [];
  gnats = [];
  drips = [];
  rocks = [];
  terms = [];
  vaults = [];
  fishes = [];
  biome = 'normal';
  era = null;
  const top = new Int16Array(MAP_WIDTH);
  for (let x = 0; x < MAP_WIDTH; x++)
    top[x] = 26 + Math.round(Math.sin(x * 0.13 + ph) * 2 + Math.sin(x * 0.29 + ph * 2) * 1);
  const ex = MAP_WIDTH - 7,
    cx = Math.floor(MAP_WIDTH / 2);
  for (const x of [ex - 1, ex, ex + 1, 4, 5, 6]) top[x] = top[ex];
  for (let x = 4; x <= 6; x++) top[x] = top[5];
  if (kind === 'traveler') biome = 'desert';
  let pond = null;
  if (kind === 'fisher') {
    const h = top[cx];
    for (let x = cx - 8; x <= cx + 8; x++) top[x] = h;
    pond = { x0: cx - 5, x1: cx + 5, y: h };
  }
  for (let y = 0; y < MAP_HEIGHT; y++)
    for (let x = 0; x < MAP_WIDTH; x++) {
      const i = tileIndex(x, y);
      if (x === 0 || x === MAP_WIDTH - 1 || y === MAP_HEIGHT - 1) {
        grid[i] = BEDROCK;
        if (y < top[x]) openSkyTiles[i] = 1;
        continue;
      }
      if (y < top[x]) {
        grid[i] = AIR;
        openSkyTiles[i] = 1;
        continue;
      }
      grid[i] = y < top[x] + 3 ? DIRT : y < top[x] + 10 ? STONE : GRANITE;
    }
  if (pond)
    for (let y = pond.y; y < pond.y + 3; y++)
      for (let x = pond.x0; x <= pond.x1; x++) {
        if (y === pond.y + 2 && (x === pond.x0 || x === pond.x1)) continue;
        grid[tileIndex(x, y)] = WATER;
      }
  const ground = Math.max(...top);
  surface = { top, ground };
  clouds = [];
  for (let i = 0; i < 8; i++)
    clouds.push({
      x: Math.random() * MAP_WIDTH * TILE_SIZE,
      y: Math.random() * 60 + 10,
      w: 30 + Math.random() * 50,
      s: 0.05 + Math.random() * 0.12,
    });
  shaft = { x: -20, y0: 0, y1: 0 };
  door = { x: ex * TILE_SIZE, y: top[ex] * TILE_SIZE - 24, w: 16, h: 24 };
  // meadow: trees, flowers and sprouts
  for (let x = 2; x < MAP_WIDTH - 2; x++) {
    if (Math.abs(x - ex) < 3 || x < 8 || (pond && x >= pond.x0 - 2 && x <= pond.x1 + 2)) continue;
    const h = hash(x, 91 + level);
    if (kind === 'traveler') {
      if (Math.abs(x - cx) < 9) continue;
      if (h % 9 === 0) decos.push({ tx: x, ty: top[x] - 1, k: 'cactus', sx: 0, sy: 1, v: (h >> 8) & 3 });
      else if (h % 5 === 0) decos.push({ tx: x, ty: top[x] - 1, k: 'sprout', sx: 0, sy: 1, v: (h >> 8) & 3 });
      continue;
    }
    if (h % 7 === 0) decos.push({ tx: x, ty: top[x] - 1, k: 'tree', sx: 0, sy: 1, v: (h >> 8) & 3 });
    else if (h % 3 === 0) decos.push({ tx: x, ty: top[x] - 1, k: 'flowers', sx: 0, sy: 1, v: (h >> 4) & 3 });
    else if (h % 4 === 1) decos.push({ tx: x, ty: top[x] - 1, k: 'sprout', sx: 0, sy: 1, v: (h >> 8) & 3 });
  }
  // the host
  if (kind === 'traveler') {
    const h = top[cx];
    for (let x = cx - 8; x <= cx + 8; x++) {
      top[x] = h;
      for (let y = 0; y < MAP_HEIGHT - 1; y++) {
        const i = tileIndex(x, y);
        if (y < h) {
          grid[i] = AIR;
          openSkyTiles[i] = 1;
        } else grid[i] = y < h + 3 ? DIRT : STONE;
      }
    }
    decos.push(
      { tx: cx - 6, ty: h - 1, k: 'caravan', sx: 0, sy: 1 },
      { tx: cx - 2, ty: h - 1, k: 'campfire', sx: 0, sy: 1 },
      { tx: cx + 5, ty: h - 1, k: 'camel', sx: 0, sy: 1 },
      { tx: cx - 1, ty: h - 1, k: 'rug', sx: 0, sy: 1 },
      { tx: cx + 3, ty: h - 1, k: 'lanternpost', sx: 0, sy: 1 },
      { tx: cx - 8, ty: h - 1, k: 'suitcase', sx: 0, sy: 1 }
    );
    npcs.push({
      type: 'traveler',
      name: '',
      x: (cx + 1) * TILE_SIZE + 8,
      y: h * TILE_SIZE,
      face: -1,
      gift: false,
      li: 0,
      anim: 0,
      wx: 0,
      wy: 0,
      domain: true,
      decorated: true,
    });
  } else if (kind === 'philo') {
    const nx = cx + 2;
    npcs.push({
      type: Math.random() < 0.5 ? 'hippie' : 'stoic',
      name: '',
      x: nx * TILE_SIZE + 8,
      y: top[nx] * TILE_SIZE,
      face: -1,
      gift: false,
      li: 0,
      anim: Math.random() * 99,
      wx: 0,
      wy: 0,
      domain: true,
    });
  } else {
    const nx = pond.x1 + 1;
    npcs.push({
      type: 'fisher',
      name: '',
      x: nx * TILE_SIZE + 8,
      y: top[nx] * TILE_SIZE,
      face: -1,
      gift: false,
      li: 0,
      anim: 0,
      wx: (pond.x1 - 1) * TILE_SIZE + 8,
      wy: pond.y * TILE_SIZE + 3,
      domain: true,
    });
    for (const x of [pond.x0 - 1, pond.x0 - 2])
      decos.push({ tx: x, ty: top[x] - 1, k: 'reeds', sx: 0, sy: 1 });
  }
  decorateAllNpcs();
  domain = { kind, px: 5 * TILE_SIZE + 2, py: top[5] * TILE_SIZE, lastWx: frame };
  return { sx: 5 };
}
function domainArrive() {
  if (!domain) return;
  player.x = domain.px;
  player.y = domain.py - player.h - 0.01;
  player.vx = 0;
  player.vy = 0;
  player.peak = player.y;
  player.safeFall = true;
  player.hp = Math.max(player.hp, player.maxHp);
  player.poison = 0;
  cam.x = player.x - viewWidth / 2;
  cam.y = player.y - viewHeight / 2;
  clampCam();
  rollSky();
  if (domain.kind === 'traveler') {
    skyState.season = 'summer';
    skyState.weather = 'clear';
    skyState.wint = skyState.target = 0;
  }
  showToast(
    domain.kind === 'philo'
      ? inLanguage("The philosopher's domain", 'Filosofin domaini')
      : domain.kind === 'traveler'
        ? inLanguage("The traveller's domain", 'Matkailijan domaini')
        : inLanguage("The fisher's domain", 'Kalastajan domaini'),
    inLanguage('Open sky. Rest as long as you like.', 'Avoin taivas. Lepää niin kauan kuin haluat.'),
    inLanguage('Layer ', 'Kerros ') + level
  );
  levelMusic = 'camp';
  Music.play('camp');
}
/* the weather and the season keep turning in the fisher's domain */
function updateDomain() {
  if (domain && domain.kind === 'fisher' && frame - domain.lastWx > 2400) {
    domain.lastWx = frame;
    rollSky();
  }
  if (bottom && state === 'play' && !player.dead) {
    if (frame % 3 === 0)
      parts.push({
        x: bottom.cx + rand(-5, 5),
        y: bottom.ybot - rand(0, 30),
        vx: rand(-0.15, 0.15),
        vy: -rand(0.4, 1.1),
        life: 90,
        max: 90,
        col: pickRandom(['#ffe08a', '#fff3c0', '#f2c84b']),
        g: -0.002,
        sz: 1,
      });
  }
}

/* ------------------------------------------------ the bottom of the world */
function buildBottom() {
  const ex = Math.round(door.x / TILE_SIZE),
    ey = Math.round((door.y + 24) / TILE_SIZE) - 1;
  door = { x: -999, y: -999, w: 0, h: 0 };
  for (let y = ey + 1; y < MAP_HEIGHT; y++) {
    grid[tileIndex(ex, y)] = AIR;
    protectedTiles[tileIndex(ex, y)] = 1;
    for (const x of [ex - 1, ex + 1]) grid[tileIndex(x, y)] = GRANITE;
  }
  for (let x = ex - 2; x <= ex + 2; x++) {
    if (!isSolid(x, ey + 1) && x !== ex) grid[tileIndex(x, ey + 1)] = GRANITE;
  }
  decos = decos.filter(deco => Math.abs(deco.tx - ex) > 1 || deco.ty < ey);
  decos.push({ tx: ex - 1, ty: ey, k: 'goldhole', sx: 0, sy: 1 });
  bottom = { tx: ex, cx: ex * TILE_SIZE + 8, y0: (ey + 1) * TILE_SIZE, ybot: MAP_HEIGHT * TILE_SIZE };
}
function drawGoldHole(deco) {
  if (!bottom) return true;
  const x = bottom.cx,
    y0 = bottom.y0,
    y1 = bottom.ybot,
    p = 0.7 + 0.3 * Math.sin(frame * 0.05);
  const gradient = ctx.createLinearGradient(0, y0, 0, y1);
  gradient.addColorStop(0, 'rgba(255,220,120,0)');
  gradient.addColorStop(0.6, `rgba(255,215,110,${0.35 * p})`);
  gradient.addColorStop(1, `rgba(255,245,200,${0.85 * p})`);
  ctx.fillStyle = gradient;
  ctx.fillRect(x - 8, y0, 16, y1 - y0);
  const hg = ctx.createRadialGradient(x, y0, 0, x, y0, 14);
  hg.addColorStop(0, `rgba(255,235,160,${0.5 * p})`);
  hg.addColorStop(1, 'rgba(255,220,120,0)');
  ctx.fillStyle = hg;
  ctx.fillRect(x - 14, y0 - 14, 28, 28);
  for (let k = 0; k < 6; k++) {
    const sx = x + Math.sin(frame * 0.03 + k * 1.7) * 5,
      sy = y1 - ((frame * 0.6 + k * 40) % (y1 - y0));
    if ((frame + k * 7) % 30 < 20) {
      ctx.fillStyle = 'rgba(255,250,220,.9)';
      ctx.fillRect(sx, sy, 1, 1);
      ctx.fillRect(sx - 1, sy, 3, 0.5);
    }
  }
  return true;
}
function bottomLight(hole, glows) {
  if (!bottom) return;
  for (let y = bottom.y0; y < bottom.ybot; y += 2 * TILE_SIZE) {
    const k = (y - bottom.y0) / (bottom.ybot - bottom.y0);
    hole(bottom.cx, y, (2 + k * 3) * TILE_SIZE, 0.5 + k * 0.4);
    glows.push([bottom.cx, y, (1.5 + k * 2) * TILE_SIZE, `rgba(255,210,110,${0.1 + k * 0.2})`]);
  }
  hole(bottom.cx, bottom.y0 - TILE_SIZE, 4 * TILE_SIZE, 0.6);
  glows.push([bottom.cx, bottom.y0, 3 * TILE_SIZE, 'rgba(255,220,130,.25)']);
}

/* ------------------------------------------------ the end */
TRACKS.ending = {
  bpm: 92,
  step(t, b, M) {
    const eighth = M.eighth;
    const CH = [
      [60, 64, 67, 72],
      [57, 60, 64, 69],
      [53, 57, 60, 65],
      [55, 59, 62, 67],
    ];
    const ci = Math.floor(b / 8) % 4;
    if (b % 8 === 0) {
      M.pad(t, CH[ci], eighth * 8, 'triangle', 0.02, 1600);
      M.bassN(t, CH[ci][0] - 12, eighth * 8, 0.05, true);
    }
    M.box(t, CH[ci][[0, 1, 2, 3, 2, 1, 2, 3][b % 8]] + 12);
    if (b % 4 === 2) M.harp(t, CH[ci][3] + 12);
    if (b % 16 === 0) M.harp(t, CH[ci][0] + 24);
  },
  tension: false,
};
function startEnding() {
  if (ending || state !== 'play') return;
  ending = { t: 0 };
  state = 'ending';
  sfx.relic();
  releaseAll();
  store.endings = (store.endings || 0) + 1;
  save();
  const element = $('ending');
  element.hidden = false;
  element.classList.remove('roll');
  void element.offsetWidth;
  element.classList.add('black');
  try {
    Music.play('ending');
  } catch (error) {
    // the ending must roll even without sound
    console.warn('Arkeol: could not start the ending music.', error);
  }
  const C = (a, b) => `<p class="${b || ''}">${escapeHtml(a)}</p>`;
  $('endRoll').innerHTML = [
    C('ARKEOL', 'eTitle'),
    C('Arkeol by JP Hakoluoto', 'eBy'),
    '<br>',
    C(inLanguage('You reached the bottom of the world.', 'Pääsit maailman pohjalle.')),
    C(
      inLanguage(
        'It was warm down there. It smelled of summer and coffee.',
        'Siellä oli lämmintä. Tuoksui kesältä ja kahvilta.'
      )
    ),
    '<br>',
    C(inLanguage('With', 'Mukana'), 'eHead'),
    ...[
      'coffee',
      'fisher',
      'harmonica',
      'knitter',
      'reader',
      'stoic',
      'hippie',
      'soldier',
      'traveler',
      'alien',
      'baker',
    ].map(k => C(tr(NPC_TITLE[k]))),
    C(inLanguage('The merchant', 'Kauppias')),
    C(inLanguage('The junk dealer', 'Romukauppias')),
    '<br>',
    C(inLanguage('Expedition', 'Retkikunta'), 'eHead'),
    C(inLanguage('Money: ', 'Rahaa: ') + formatMoney(player.money)),
    C(inLanguage('Relics found: ', 'Reliikkejä: ') + relicsRun),
    C(inLanguage('Layers: ', 'Kerroksia: ') + LAST_LAYER),
    '<br>',
    C(inLanguage('and you.', 'ja sinä.'), 'eYou'),
    '<br>',
    '<br>',
    `<button type="button" class="btn" id="endBack">${escapeHtml(inLanguage('Back to the surface', 'Takaisin pinnalle'))}</button>`,
  ].join('');
  setTimeout(() => {
    element.classList.add('roll');
  }, 3500);
  $('endBack').addEventListener('click', () => {
    element.hidden = true;
    element.classList.remove('roll', 'black');
    ending = null;
    bottom = null;
    if (typeof unlock === 'function') unlock('theend');
    recordRun();
    toMenu();
  });
}
if (typeof ACHIEVEMENTS !== 'undefined')
  ACHIEVEMENTS.push({
    id: 'theend',
    n: { en: 'Bottom of the World', fi: 'Maailman pohja' },
    d: { en: 'Find what waits at the very bottom.', fi: 'Löydä se, mikä odottaa aivan pohjalla.' },
  });
(function () {
  const element = document.createElement('div');
  element.id = 'ending';
  element.hidden = true;
  element.innerHTML = '<div id="endRoll"></div>';
  document.body.appendChild(element);
})();
