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
// From the second layer to the one before the last, a layer sometimes opens up to the sky, never two
// in a row. Each kind takes the share of the roll up to its value.
const DOMAIN_FIRST_LAYER = 2;
const DOMAIN_MIN_GAP = 2;
const DOMAIN_SHARES = [
  ['philo', 0.11],
  ['fisher', 0.22],
  ['traveler', 0.29],
];
function pickDomain(layer) {
  if (inVoid) return null;
  if (debugOptions && debugOptions.domain) return debugOptions.domain;
  if (debugOptions) return null;
  if (layer < DOMAIN_FIRST_LAYER || layer >= LAST_LAYER || layer - lastDomainLv < DOMAIN_MIN_GAP) return null;
  return pickByShare(DOMAIN_SHARES, Math.random(), null);
}
// Domain ground: gentle hills around this row, with flat spots for the arrival and the exit door.
const DOMAIN_GROUND_ROW = 26;
const DOMAIN_ARRIVAL_X = 5;
// The exit door stands this many columns from the right edge; the fisher's pond and the traveler's
// camp sit on ground levelled CLEARING_HALF_WIDTH columns each way from the middle.
const DOMAIN_EXIT_FROM_EDGE = 7;
const CLEARING_HALF_WIDTH = 8;
const POND_HALF_WIDTH = 5;
const POND_DEPTH = 3;
const DOMAIN_CLOUDS = 8;
// Below the ground: this many rows of dirt, then stone down to STONE_DEPTH, then granite.
const DOMAIN_DIRT_DEPTH = 3;
const DOMAIN_STONE_DEPTH = 10;

function buildDomain(kind) {
  lastDomainLv = level;
  const phase = Math.random() * 9;
  createTileArrays(AIR, true);
  clearPlacedThings();
  // The cave generated before this replaced it left its old ropes waiting for buildLevel(); the
  // open meadow has none.
  pendingRopes = [];
  biome = kind === 'traveler' ? 'desert' : 'normal';
  era = null;
  const exitX = MAP_WIDTH - DOMAIN_EXIT_FROM_EDGE,
    centerX = Math.floor(MAP_WIDTH / 2);
  const top = shapeDomainGround(phase, exitX);
  let pond = null;
  if (kind === 'fisher') {
    const pondRow = flattenGround(top, centerX, CLEARING_HALF_WIDTH);
    pond = { x0: centerX - POND_HALF_WIDTH, x1: centerX + POND_HALF_WIDTH, y: pondRow };
  }
  fillDomainTiles(top);
  if (pond) fillPond(pond);
  surface = { top, ground: Math.max(...top) };
  clouds = makeClouds(DOMAIN_CLOUDS, Math.random);
  shaft = { x: -20, y0: 0, y1: 0 };
  door = { x: exitX * TILE_SIZE, y: top[exitX] * TILE_SIZE - 24, w: 16, h: 24 };
  plantDomainMeadow(kind, top, exitX, centerX, pond);
  if (kind === 'traveler') placeTravelerCamp(top, centerX);
  else if (kind === 'philo') placePhilosopher(top, centerX);
  else placeFisher(top, pond);
  decorateAllNpcs();
  domain = {
    kind,
    px: DOMAIN_ARRIVAL_X * TILE_SIZE + 2,
    py: top[DOMAIN_ARRIVAL_X] * TILE_SIZE,
    lastWx: frame,
  };
  return { sx: DOMAIN_ARRIVAL_X };
}
// The ground row of each column, with flat ground at the exit door and where the player arrives.
function shapeDomainGround(phase, exitX) {
  const top = new Int16Array(MAP_WIDTH);
  for (let x = 0; x < MAP_WIDTH; x++)
    top[x] =
      DOMAIN_GROUND_ROW + Math.round(Math.sin(x * 0.13 + phase) * 2 + Math.sin(x * 0.29 + phase * 2) * 1);
  for (const x of [exitX - 1, exitX, exitX + 1, 4, 5, 6]) top[x] = top[exitX];
  for (let x = 4; x <= 6; x++) top[x] = top[5];
  return top;
}
// Levels the ground to the height at centerX for `halfWidth` columns each way; returns that row.
function flattenGround(top, centerX, halfWidth) {
  const row = top[centerX];
  for (let x = centerX - halfWidth; x <= centerX + halfWidth; x++) top[x] = row;
  return row;
}
// Open sky above the ground, then dirt, stone and granite, inside a bedrock frame.
function fillDomainTiles(top) {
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
      grid[i] = y < top[x] + DOMAIN_DIRT_DEPTH ? DIRT : y < top[x] + DOMAIN_STONE_DEPTH ? STONE : GRANITE;
    }
}
// Rows of water with the bottom corners left as shore.
function fillPond(pond) {
  const bottomRow = pond.y + POND_DEPTH - 1;
  for (let y = pond.y; y <= bottomRow; y++)
    for (let x = pond.x0; x <= pond.x1; x++) {
      if (y === bottomRow && (x === pond.x0 || x === pond.x1)) continue;
      grid[tileIndex(x, y)] = WATER;
    }
}
// Trees, flowers and sprouts, or cactuses in the desert, away from the door, the arrival, the pond and
// the traveler's camp. Which column gets what comes from a hash: every n-th column by kind.
const MEADOW_CLEAR_LEFT = 8;
const MEADOW_DOOR_CLEARANCE = 3;
const MEADOW_POND_CLEARANCE = 2;
const DESERT_CAMP_CLEARANCE = 9;
const CACTUS_EVERY = 9;
const DESERT_SPROUT_EVERY = 5;
const MEADOW_TREE_EVERY = 7;
const MEADOW_FLOWERS_EVERY = 3;
const MEADOW_SPROUT_EVERY = 4;
function plantDomainMeadow(kind, top, exitX, centerX, pond) {
  const plant = (x, plantKind, variant) =>
    decos.push({ tx: x, ty: top[x] - 1, k: plantKind, sx: 0, sy: 1, v: variant });
  for (let x = 2; x < MAP_WIDTH - 2; x++) {
    if (
      Math.abs(x - exitX) < MEADOW_DOOR_CLEARANCE ||
      x < MEADOW_CLEAR_LEFT ||
      (pond && x >= pond.x0 - MEADOW_POND_CLEARANCE && x <= pond.x1 + MEADOW_POND_CLEARANCE)
    )
      continue;
    const hashed = hash(x, 91 + level);
    if (kind === 'traveler') {
      if (Math.abs(x - centerX) < DESERT_CAMP_CLEARANCE) continue;
      if (hashed % CACTUS_EVERY === 0) plant(x, 'cactus', (hashed >> 8) & 3);
      else if (hashed % DESERT_SPROUT_EVERY === 0) plant(x, 'sprout', (hashed >> 8) & 3);
      continue;
    }
    if (hashed % MEADOW_TREE_EVERY === 0) plant(x, 'tree', (hashed >> 8) & 3);
    else if (hashed % MEADOW_FLOWERS_EVERY === 0) plant(x, 'flowers', (hashed >> 4) & 3);
    else if (hashed % MEADOW_SPROUT_EVERY === 1) plant(x, 'sprout', (hashed >> 8) & 3);
  }
}
// The host of a domain stands facing the arrival; fields the kinds differ in come in `fields`.
function addDomainHost(type, tileX, groundRow, fields) {
  npcs.push({
    type,
    name: '',
    x: tileX * TILE_SIZE + 8,
    y: groundRow * TILE_SIZE,
    face: -1,
    gift: false,
    li: 0,
    anim: 0,
    wx: 0,
    wy: 0,
    domain: true,
    ...fields,
  });
}
// The traveler's caravan camp on flat ground in the middle.
function placeTravelerCamp(top, centerX) {
  const groundRow = flattenGround(top, centerX, CLEARING_HALF_WIDTH);
  for (let x = centerX - CLEARING_HALF_WIDTH; x <= centerX + CLEARING_HALF_WIDTH; x++)
    for (let y = 0; y < MAP_HEIGHT - 1; y++) {
      const i = tileIndex(x, y);
      if (y < groundRow) {
        grid[i] = AIR;
        openSkyTiles[i] = 1;
      } else grid[i] = y < groundRow + DOMAIN_DIRT_DEPTH ? DIRT : STONE;
    }
  for (const [offsetX, propKind] of [
    [-6, 'caravan'],
    [-2, 'campfire'],
    [5, 'camel'],
    [-1, 'rug'],
    [3, 'lanternpost'],
    [-8, 'suitcase'],
  ])
    decos.push({ tx: centerX + offsetX, ty: groundRow - 1, k: propKind, sx: 0, sy: 1 });
  addDomainHost('traveler', centerX + 1, groundRow, { decorated: true });
}
function placePhilosopher(top, centerX) {
  const hostX = centerX + 2;
  const type = Math.random() < 0.5 ? 'hippie' : 'stoic';
  addDomainHost(type, hostX, top[hostX], { anim: Math.random() * 99 });
}
// The fisher stands at the pond's edge with the line in the water, among reeds.
function placeFisher(top, pond) {
  const hostX = pond.x1 + 1;
  addDomainHost('fisher', hostX, top[hostX], {
    wx: (pond.x1 - 1) * TILE_SIZE + 8,
    wy: pond.y * TILE_SIZE + 3,
  });
  for (const x of [pond.x0 - 1, pond.x0 - 2]) decos.push({ tx: x, ty: top[x] - 1, k: 'reeds', sx: 0, sy: 1 });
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
// The weather and the season keep turning in the fisher's domain.
const FISHER_SKY_CHANGE_STEPS = 2400;
function updateDomain() {
  if (domain && domain.kind === 'fisher' && frame - domain.lastWx > FISHER_SKY_CHANGE_STEPS) {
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
  const doorX = Math.round(door.x / TILE_SIZE),
    doorY = Math.round((door.y + 24) / TILE_SIZE) - 1;
  door = { x: -999, y: -999, w: 0, h: 0 };
  for (let y = doorY + 1; y < MAP_HEIGHT; y++) {
    grid[tileIndex(doorX, y)] = AIR;
    protectedTiles[tileIndex(doorX, y)] = 1;
    for (const x of [doorX - 1, doorX + 1]) grid[tileIndex(x, y)] = GRANITE;
  }
  for (let x = doorX - 2; x <= doorX + 2; x++) {
    if (!isSolid(x, doorY + 1) && x !== doorX) grid[tileIndex(x, doorY + 1)] = GRANITE;
  }
  decos = decos.filter(deco => Math.abs(deco.tx - doorX) > 1 || deco.ty < doorY);
  decos.push({ tx: doorX - 1, ty: doorY, k: 'goldhole', sx: 0, sy: 1 });
  bottom = {
    tx: doorX,
    cx: doorX * TILE_SIZE + 8,
    y0: (doorY + 1) * TILE_SIZE,
    ybot: MAP_HEIGHT * TILE_SIZE,
  };
}
function drawGoldHole(deco) {
  if (!bottom) return;
  const x = bottom.cx,
    y0 = bottom.y0,
    y1 = bottom.ybot,
    pulse = 0.7 + 0.3 * Math.sin(frame * 0.05);
  const gradient = ctx.createLinearGradient(0, y0, 0, y1);
  gradient.addColorStop(0, 'rgba(255,220,120,0)');
  gradient.addColorStop(0.6, `rgba(255,215,110,${0.35 * pulse})`);
  gradient.addColorStop(1, `rgba(255,245,200,${0.85 * pulse})`);
  ctx.fillStyle = gradient;
  ctx.fillRect(x - 8, y0, 16, y1 - y0);
  const holeGlow = ctx.createRadialGradient(x, y0, 0, x, y0, 14);
  holeGlow.addColorStop(0, `rgba(255,235,160,${0.5 * pulse})`);
  holeGlow.addColorStop(1, 'rgba(255,220,120,0)');
  ctx.fillStyle = holeGlow;
  ctx.fillRect(x - 14, y0 - 14, 28, 28);
  for (let k = 0; k < 6; k++) {
    const sparkX = x + Math.sin(frame * 0.03 + k * 1.7) * 5,
      sparkY = y1 - ((frame * 0.6 + k * 40) % (y1 - y0));
    if ((frame + k * 7) % 30 < 20) {
      ctx.fillStyle = 'rgba(255,250,220,.9)';
      ctx.fillRect(sparkX, sparkY, 1, 1);
      ctx.fillRect(sparkX - 1, sparkY, 3, 0.5);
    }
  }
}
Object.assign(DECO_DRAWERS, { goldhole: drawGoldHole });
function bottomLight(hole, glows) {
  if (!bottom) return;
  for (let y = bottom.y0; y < bottom.ybot; y += 2 * TILE_SIZE) {
    const share = (y - bottom.y0) / (bottom.ybot - bottom.y0);
    hole(bottom.cx, y, (2 + share * 3) * TILE_SIZE, 0.5 + share * 0.4);
    glows.push([bottom.cx, y, (1.5 + share * 2) * TILE_SIZE, `rgba(255,210,110,${0.1 + share * 0.2})`]);
  }
  hole(bottom.cx, bottom.y0 - TILE_SIZE, 4 * TILE_SIZE, 0.6);
  glows.push([bottom.cx, bottom.y0, 3 * TILE_SIZE, 'rgba(255,220,130,.25)']);
}

/* ------------------------------------------------ the end */
TRACKS.ending = {
  bpm: 92,
  step(time, beat, music) {
    const eighth = music.eighth;
    const chords = [
      [60, 64, 67, 72],
      [57, 60, 64, 69],
      [53, 57, 60, 65],
      [55, 59, 62, 67],
    ];
    const chordIndex = Math.floor(beat / 8) % 4;
    if (beat % 8 === 0) {
      music.pad(time, chords[chordIndex], eighth * 8, 'triangle', 0.02, 1600);
      music.bassN(time, chords[chordIndex][0] - 12, eighth * 8, 0.05, true);
    }
    music.box(time, chords[chordIndex][[0, 1, 2, 3, 2, 1, 2, 3][beat % 8]] + 12);
    if (beat % 4 === 2) music.harp(time, chords[chordIndex][3] + 12);
    if (beat % 16 === 0) music.harp(time, chords[chordIndex][0] + 24);
  },
  tension: false,
};
// The credits fade in from black and start rolling after this many milliseconds.
const ENDING_ROLL_DELAY_MS = 3500;
// Everyone met on the way down, in the order the credits name them.
const ENDING_CAST = [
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
];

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
  // reading the width restarts the CSS fade, which would not run again otherwise
  void element.offsetWidth;
  element.classList.add('black');
  playEndingMusic();
  $('endRoll').innerHTML = endingCreditsHtml();
  setTimeout(() => {
    element.classList.add('roll');
  }, ENDING_ROLL_DELAY_MS);
  $('endBack').addEventListener('click', () => leaveEnding(element));
}
function playEndingMusic() {
  try {
    Music.play('ending');
  } catch (error) {
    // the ending must roll even without sound
    console.warn('Arkeol: could not start the ending music.', error);
  }
}
function endingCreditsHtml() {
  const line = (text, className) => `<p class="${className || ''}">${escapeHtml(text)}</p>`;
  return [
    line('ARKEOL', 'eTitle'),
    line('Arkeol by JP Hakoluoto', 'eBy'),
    '<br>',
    line(inLanguage('You reached the bottom of the world.', 'Pääsit maailman pohjalle.')),
    line(
      inLanguage(
        'It was warm down there. It smelled of summer and coffee.',
        'Siellä oli lämmintä. Tuoksui kesältä ja kahvilta.'
      )
    ),
    '<br>',
    line(inLanguage('With', 'Mukana'), 'eHead'),
    ...ENDING_CAST.map(type => line(tr(NPC_TITLE[type]))),
    line(inLanguage('The merchant', 'Kauppias')),
    line(inLanguage('The junk dealer', 'Romukauppias')),
    '<br>',
    line(inLanguage('Expedition', 'Retkikunta'), 'eHead'),
    line(inLanguage('Money: ', 'Rahaa: ') + formatMoney(player.money)),
    line(inLanguage('Relics found: ', 'Reliikkejä: ') + relicsRun),
    line(inLanguage('Layers: ', 'Kerroksia: ') + LAST_LAYER),
    '<br>',
    line(inLanguage('and you.', 'ja sinä.'), 'eYou'),
    '<br>',
    '<br>',
    `<button type="button" class="btn" id="endBack">${escapeHtml(inLanguage('Back to the surface', 'Takaisin pinnalle'))}</button>`,
  ].join('');
}
// "Back to the surface": the run is recorded and the game returns to the menu.
function leaveEnding(element) {
  element.hidden = true;
  element.classList.remove('roll', 'black');
  ending = null;
  bottom = null;
  unlock('theend');
  recordRun();
  toMenu();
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
